// Whack-a-m-Oli core rules. Run: node --test 'whackamoli/test/*.test.js'
// There are no holes: moles pop out of the grass, walk to a food and eat it. Five foods eaten = game over.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGame } = require('../game.js');
const { seeded, run } = require('../../tests/helpers.js');

function started(seed = 1) {
  const g = createGame({ rand: seeded(seed) });
  g.start();
  return g;
}
const nextMole = (g, state = 'away') => {
  run(g, 30, () => ({}), 1 / 60, (g) => g.moles.some((m) => m.state === state));
  return g.moles.find((m) => m.state === state);
};
// A hammer right on top of a mole, about to land.
const dropOn = (g, m) => g.hammers.push({ x: m.x, y: g.CONST.GRASS_Y - 10, vx: 0, vy: 0, angle: 0, dir: 1, landX: m.x });

test('a thrown hammer that lands on a mole scores MOLE_POINTS and bonks it', () => {
  const g = started(1);
  const m = nextMole(g);
  m.speed = 0;
  m.x = g.markerX; // stand still right where the next throw lands
  const events = run(g, 2, (g, t) => ({ throw: t === 0 }), 1 / 60, (g) => g.score > 0);
  assert.equal(g.score, g.CONST.MOLE_POINTS);
  assert.equal(m.state, 'bonk');
  assert.deepEqual(events.filter((e) => e.type === 'throw' || e.type === 'hit').map((e) => e.type), ['throw', 'hit']);
});

test('a hammer that lands on empty grass scores nothing', () => {
  const g = started(2);
  assert.equal(g.moles.length, 0, 'no mole before the first spawn');
  const events = run(g, 0.9, (g, t) => ({ throw: t === 0 }), 1 / 60);
  assert.ok(events.some((e) => e.type === 'ground'));
  assert.ok(!events.some((e) => e.type === 'hit'));
  assert.equal(g.score, 0);
});

test('a mole still popping out of the grass cannot be hit', () => {
  const g = started(3);
  const m = nextMole(g, 'emerge');
  dropOn(g, m);
  g.update(1 / 60, {});
  assert.equal(g.score, 0);
  assert.notEqual(m.state, 'bonk');
});

test('a mole that is not whacked eats a food; five eaten foods end the game', () => {
  const g = started(4);
  const events = run(g, 600, () => ({}), 1 / 60, (g) => g.state === 'gameover');
  const eats = events.filter((e) => e.type === 'eat').length;
  assert.equal(eats, 5);
  assert.equal(g.foodLeft, 0);
  assert.equal(g.state, 'gameover');
  assert.equal(events.at(-1).type, 'gameover');
});

test('ten hits reach level 2: moles come more often', () => {
  const g = started(5);
  const interval1 = g.spawnInterval;
  const ups = [];
  for (let i = 0; i < 10; i++) {
    const m = nextMole(g);
    dropOn(g, m);
    g.update(1 / 60, {});
    ups.push(...g.events.filter((e) => e.type === 'levelUp'));
    assert.equal(g.score, (i + 1) * g.CONST.MOLE_POINTS);
  }
  assert.equal(g.level, 2);
  assert.deepEqual(ups.map((e) => e.level), [2]);
  assert.ok(g.spawnInterval < interval1);
});

test('a mole pops out well away from the food it heads for', () => {
  const g = started(6);
  const W = g.world.W;
  const seen = new Set();
  run(g, 120, (g) => {
    for (const m of g.moles) if (!seen.has(m.id)) {
      seen.add(m.id);
      assert.ok(Math.abs(m.x - m.food.x) >= 0.25 * W - 1e-9, `mole ${m.id} at ${m.x}, food at ${m.food.x}`);
    }
    return {};
  }, 1 / 60, (g) => g.state === 'gameover');
  assert.ok(seen.size >= 5);
});

test('best never decreases; a better score sets it and flags newBest', () => {
  const g = createGame({ rand: seeded(7), best: 1e9 });
  g.start();
  run(g, 600, () => ({}), 1 / 60, (g) => g.state === 'gameover');
  assert.equal(g.best, 1e9);
  assert.equal(g.newBest, false);

  const h = started(7);
  dropOn(h, nextMole(h));
  run(h, 600, () => ({}), 1 / 60, (g) => g.state === 'gameover');
  assert.equal(h.best, h.CONST.MOLE_POINTS);
  assert.equal(h.newBest, true);
});
