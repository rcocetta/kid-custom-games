// Wizard Batt-Oli duel rules (createDuel in game.js). Run: node --test 'wizardbattoli/test/*.test.js'
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createDuel } = require('../game.js');
const { seeded, loadBrowserGlobal } = require('../../tests/helpers.js');

const win = {};
const assets = loadBrowserGlobal(require.resolve('../assets.js'), 'WizAssets', win);
const spells = loadBrowserGlobal(require.resolve('../spells.js'), 'WizSpells', win);
const arena = loadBrowserGlobal(require.resolve('../arena.js'), 'WizArena', win);
const SPELL = Object.fromEntries(spells.SPELLS.map((s) => [s.key, s]));
const DT = 1 / 60, IDLE = { dir: 0, duck: false, jump: false };

// A duel past its intro. passive: the CPU wizard never casts, reacts or walks, so each test controls both sides.
function duel({ level = 0, seed = 1, passive = true } = {}) {
  const log = [];
  const on = {};
  for (const k of ['sfx', 'avatar', 'card', 'shake', 'ended', 'later']) on[k] = (...a) => log.push([k, ...a]);
  const E = createDuel({ assets, spells, arena, level, foeLook: assets.randomOpponent(assets.levels[level].key), rand: seeded(seed), on });
  if (passive) Object.assign(E.D.cpu, { castT: 1e9, react: 0, combo: 0, walk: 0 });
  while (E.D.state === 'intro') E.tick(DT, IDLE);
  return { E, D: E.D, hero: E.D.hero, foe: E.D.foe, log };
}
const run = (E, seconds, each) => { for (let i = 0; i < Math.round(seconds / DT); i++) { if (each) each(i * DT); E.tick(DT, IDLE); } };
const bolts = (D) => D.fx.filter((e) => e.kind === 'bolt' && !e.offhand);

test('regression: a blocked Fulminatrix stops on the front of the Defendo shield', () => {
  const { E, D, hero, foe } = duel();
  assert.ok(E.cast(hero, 'fulminatrix'));
  let shielded = false, bolt = null;
  run(E, 1, () => {
    if (!shielded && hero.actT > 0.1) shielded = E.cast(foe, 'defendo');
    bolt = bolt || bolts(D).find((b) => b.hit);
  });
  assert.ok(shielded && bolt, 'the shield went up and the bolt hit it');
  assert.equal(bolt.endX, foe.x + foe.facing * 160, 'ends on the shield, not on the wizard');
  assert.equal(foe.hp, 100 - Math.round(SPELL.fulminatrix.damage * SPELL.defendo.takes));
  assert.ok(D.labels.some((l) => l.text.startsWith('BLOCKED!')));
});

test('regression: up close, a blocked bolt still ends in front of the caster\'s wand', () => {
  const { E, D, hero, foe } = duel();
  hero.x = foe.x - 140; // closer than the shield's 160
  assert.ok(E.cast(hero, 'fulminatrix'));
  let shielded = false, bolt = null;
  run(E, 1, () => {
    if (!shielded && hero.actT > 0.1) shielded = E.cast(foe, 'defendo');
    bolt = bolt || bolts(D).find((b) => b.hit);
  });
  assert.ok(shielded && bolt);
  assert.ok((bolt.endX - hero.x) * bolt.dir >= 70, `bolt ends at ${bolt.endX}, caster at ${hero.x}`);
});

test('Fulminatrix: 6 damage, the bolt ends on the wizard', () => {
  const { E, D, hero, foe } = duel();
  E.cast(hero, 'fulminatrix');
  let bolt = null;
  run(E, 1.2, () => { bolt = bolt || bolts(D).find((b) => b.hit); });
  assert.equal(foe.hp, 100 - SPELL.fulminatrix.damage);
  assert.equal(bolt.endX, foe.x, 'not blocked: the bolt ends on the wizard');
  assert.equal(hero.hp, 100);
});

test('Vortex: 8 damage when it reaches the wizard; only 2 get through Defendo, and it vanishes', () => {
  const a = duel();
  a.E.cast(a.hero, 'vortex');
  run(a.E, 2.5);
  assert.equal(a.foe.hp, 100 - SPELL.vortex.damage);

  const b = duel();
  b.E.cast(b.hero, 'vortex');
  let shielded = false;
  run(b.E, 2.5, () => {
    const tw = b.D.fx.find((e) => e.kind === 'tornado' && !e.gone);
    if (!shielded && tw && Math.abs(tw.x - (b.foe.x + b.foe.facing * 115)) < 120) shielded = b.E.cast(b.foe, 'defendo');
  });
  assert.ok(shielded);
  assert.equal(b.foe.hp, 100 - Math.round(SPELL.vortex.damage * SPELL.defendo.takes));
  assert.ok(!b.D.fx.some((e) => e.kind === 'tornado' && !e.gone));
});

test('a Fulminatrix into your own flying Vortex charges it: +2 damage', () => {
  const { E, D, hero, foe } = duel();
  E.cast(hero, 'vortex');
  let charged = false;
  run(E, 2.5, () => {
    const tw = D.fx.find((e) => e.kind === 'tornado' && !e.gone);
    if (!charged && tw && (foe.x - tw.x) < 160) charged = E.cast(hero, 'fulminatrix');
  });
  assert.ok(charged);
  assert.equal(foe.hp, 100 - SPELL.vortex.damage - 2);
});

test('Lumi: 4 damage and 5 s of blindness; then 8 s before the next Lumi', () => {
  const { E, hero, foe } = duel();
  assert.ok(E.cast(hero, 'lumi'));
  run(E, 0.6);
  assert.equal(foe.hp, 100 - SPELL.lumi.damage);
  assert.ok(foe.blindT > SPELL.lumi.blind - 0.2 && foe.blindT <= SPELL.lumi.blind);
  run(E, 1);
  assert.equal(E.cast(hero, 'lumi'), false, 'cooling down');
  run(E, 7);
  assert.ok(E.cast(hero, 'lumi'), 'ready again after 8 s');
});

test('a knock-out ends the duel once, with the winner and the end-of-duel effects', () => {
  const { E, D, hero, foe, log } = duel();
  E.hit(foe, 100, '#fff', hero, 'zap');
  assert.equal(D.state, 'end');
  assert.equal(D.winner, hero);
  assert.ok(foe.ko && hero.won);
  assert.equal(log.filter(([k]) => k === 'ended').length, 1);
  assert.ok(log.some(([k, text]) => k === 'card' && text === 'Oli wins!'));
  E.hit(foe, 10, '#fff', hero, 'zap');
  assert.equal(log.filter(([k]) => k === 'ended').length, 1, 'no second knock-out');
});

test('the CPU wizard gets harder level by level', () => {
  const cpus = assets.levels.map((_, level) => duel({ level, passive: false }).D.cpu);
  for (let i = 1; i < cpus.length; i++) {
    assert.ok(cpus[i].gap < cpus[i - 1].gap, `level ${i + 1} casts more often`);
    assert.ok(cpus[i].react > cpus[i - 1].react && cpus[i].smart > cpus[i - 1].smart && cpus[i].walk > cpus[i - 1].walk);
  }
  assert.equal(cpus[0].gap, 3.6);
  assert.ok(Math.abs(cpus.at(-1).gap - 1.3) < 1e-9);
  assert.equal(cpus[0].lumi, 0, 'no Lumi at level 1');
  assert.equal(cpus[1].combo, 0, 'no Vortex combo before level 3');
  assert.ok(cpus[2].combo > 0);
});

test('a CPU duel is deterministic with a seeded rand', () => {
  const play = (seed) => {
    const { E, hero, foe } = duel({ level: 6, seed, passive: false });
    run(E, 30);
    return [hero.hp, foe.hp, E.D.state];
  };
  assert.deepEqual(play(7), play(7));
  const r = play(7);
  assert.ok(r[0] < 100, 'the CPU hurts an idle Oli');
});
