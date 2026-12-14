// Oli's Scooter Dash (jumpnduck) core rules. Run: node --test 'jumpnduck/test/*.test.js'
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGame } = require('../game.js');
const { seeded, run, loadBrowserGlobal } = require('../../tests/helpers.js');

const assets = loadBrowserGlobal(require.resolve('../assets.js'), 'GameAssets');

function started(seed = 1) {
  const g = createGame({ assets, rand: seeded(seed) });
  g.start();
  return g;
}

// One hand-placed obstacle just right of the screen; every other one is removed each frame.
const BIRD_H = 63;
function place(g, kind) {
  const x = g.world.W + 40;
  const o = kind === 'rock'
    ? { bird: false, key: 'rock_big', x, w: 60, h: 56, y: g.GROUND_Y + 2 - 56, ix: 0.15, iyt: 0.10, iyb: 0 }
    : { bird: true, sp: 'seagull', duck: true, t: 0, x, w: 84, h: BIRD_H, y: g.BIRD_DUCK_BOTTOM - BIRD_H, ix: 0.18, iyt: 0.25, iyb: 0.25 };
  return o;
}
function only(g, o) {
  const list = g.obstacles;
  for (let i = list.length - 1; i >= 0; i--) if (list[i] !== o) list.splice(i, 1);
  if (!list.includes(o) && o.x + o.w > -30) list.push(o);
}
// Ride until the obstacle has gone past the kid (or he crashed).
function ride(g, o, act) {
  let passed = false;
  run(g, 10, (g) => {
    only(g, o);
    return act(g, o);
  }, 1 / 60, (g) => g.state === 'over' || (passed = g.obstacleRect(o).x + g.obstacleRect(o).w < g.kid.hit.x - 10));
  return passed;
}
const ahead = (g, o) => g.obstacleRect(o).x - (g.kid.hit.x + g.kid.hit.w);

test('jumping clears a low obstacle', () => {
  const g = started(1);
  const o = place(g, 'rock');
  const passed = ride(g, o, (g, o) => ({ jump: ahead(g, o) < g.speed * 0.12 }));
  assert.equal(g.state, 'playing');
  assert.ok(passed);
});

test('ducking clears a high (bird) obstacle', () => {
  const g = started(2);
  const o = place(g, 'bird');
  const passed = ride(g, o, () => ({ duck: true }));
  assert.equal(g.state, 'playing');
  assert.ok(passed);
});

for (const kind of ['rock', 'bird']) {
  test(`doing nothing crashes into a ${kind}, and the game is over`, () => {
    const g = started(3);
    const o = place(g, kind);
    const passed = ride(g, o, () => ({}));
    assert.equal(passed, false);
    assert.equal(g.state, 'over');
  });
}

test('score grows while riding and freezes once it is over', () => {
  const g = started(4);
  let last = g.score;
  for (let s = 0; s < 5; s++) {
    run(g, 1, (g) => { g.obstacles.length = 0; return {}; });
    assert.ok(g.score > last, `score ${g.score} > ${last}`);
    last = g.score;
  }
  const o = place(g, 'rock');
  ride(g, o, () => ({}));
  assert.equal(g.state, 'over');
  const final = g.score;
  run(g, 2, () => ({ jump: true }));
  assert.equal(g.state, 'over');
  assert.equal(g.score, final);
});

test('best never decreases; a better score sets it and flags newBest', () => {
  const g = started(5);
  g.best = 1e9;
  ride(g, place(g, 'rock'), () => ({}));
  assert.equal(g.best, 1e9);
  assert.equal(g.newBest, false);

  const h = started(5);
  run(h, 3, (g) => { g.obstacles.length = 0; return {}; });
  ride(h, place(h, 'rock'), () => ({}));
  assert.equal(h.best, h.score);
  assert.equal(h.newBest, true);
});
