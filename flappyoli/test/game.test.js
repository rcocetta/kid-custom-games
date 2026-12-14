// Flappy Oli core rules. Run: node --test 'flappyoli/test/*.test.js'
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGame, CONST } = require('../game.js');
const { seeded, run } = require('../../tests/helpers.js');

const SPEED_MAX = 800; // game.js SPEED_MAX (not in CONST)

function playing(seed = 1, best = 0) {
  const g = createGame({ rand: seeded(seed), best });
  g.ready();
  g.update(1 / 60, { flap: true }); // the first flap starts the run
  g.events; // drain
  return g;
}
const untilOver = (g) => g.state === 'over';

test('a flap starts the run and sends Oli upward', () => {
  const g = createGame({ rand: seeded(1) });
  g.ready();
  assert.equal(g.state, 'ready');
  g.update(1 / 60, { flap: true });
  assert.equal(g.state, 'playing');
  assert.ok(g.oli.vy < 0, `vy ${g.oli.vy} should be negative (up)`);
  g.update(0.2, {});
  const y = g.oli.y;
  g.update(1 / 60, { flap: true });
  assert.ok(g.oli.vy < 0, 'a flap mid-air sends him up again');
  g.update(1 / 60, {});
  assert.ok(g.oli.y < y);
});

test('with no input the run ends: each hit costs one heart, at 0 he falls and it is over', () => {
  const g = playing(2);
  const events = run(g, 120, () => ({}), 1 / 60, untilOver);
  assert.equal(g.state, 'over');
  const hits = events.filter((e) => e.type === 'hit').map((e) => e.hearts);
  assert.deepEqual(hits, Array.from({ length: CONST.HEARTS }, (_, i) => CONST.HEARTS - 1 - i));
  const types = events.map((e) => e.type);
  assert.ok(types.indexOf('out') > types.lastIndexOf('hit'), 'out comes after the last hit');
  assert.equal(types.at(-1), 'over');
  assert.equal(g.hearts, 0);
});

test('a hit is followed by a short invulnerability: no second heart lost right away', () => {
  const g = playing(3);
  const events = run(g, 60, () => ({}), 1 / 60, (g) => g.hearts < CONST.HEARTS);
  assert.equal(events.filter((e) => e.type === 'hit').length, 1);
  const hearts = g.hearts;
  run(g, 1.0, () => ({}));
  assert.equal(g.hearts, hearts);
});

test('score follows distance; food adds exactly FOOD_POINTS and a book BOOK_POINTS', () => {
  const g = playing(4);
  const cam0 = g.camX - g.speed / 60; // the start frame already scrolled one step
  run(g, 2, (g) => { g.obstacles.length = 0; g.foods.length = 0; return {}; });
  const base = Math.floor((g.camX - cam0) * 0.05);
  assert.ok(Math.abs(g.score - base) <= 1, `score ${g.score} ~ distance score ${base}`);

  for (const [kind, points, type] of [['carrot', CONST.FOOD_POINTS, 'food'], ['book', CONST.BOOK_POINTS, 'book']]) {
    g.obstacles.length = 0; g.foods.length = 0;
    const before = g.score;
    const [hx, hy] = g.oliCircles()[0];
    g.foods.push({ x: hx, y: hy + 12, kind, phase: 0 });
    g.update(1e-6, {}); // no distance: only the food counts
    const ev = g.events.map((e) => e.type);
    assert.ok(ev.includes(type), `${kind} gives a ${type} event`);
    assert.equal(g.score - before, points);
  }
});

test(`speed ramps up but never passes ${SPEED_MAX}`, () => {
  const g = playing(5);
  let max = 0;
  // keep the course clear so the run lasts well past the time the ceiling is reached (~6 min)
  run(g, 420, (g) => { g.obstacles.length = 0; max = Math.max(max, g.speed); return { flap: g.oli.y > 250 }; }, 1 / 30);
  assert.equal(g.state, 'playing');
  assert.ok(max <= SPEED_MAX, `max speed ${max}`);
  assert.equal(g.speed, SPEED_MAX);
});

test('best never decreases; a better score sets it and flags newBest', () => {
  const low = playing(6, 1e9);
  run(low, 120, () => ({}), 1 / 60, untilOver);
  assert.equal(low.best, 1e9);
  assert.equal(low.newBest, false);

  const high = playing(6, 0);
  run(high, 120, () => ({}), 1 / 60, untilOver);
  assert.ok(high.score > 0);
  assert.equal(high.best, high.score);
  assert.equal(high.newBest, true);
});
