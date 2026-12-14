// Shared helpers for the games' logic tests (node --test). Zero dependencies.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Small seeded PRNG (mulberry32), same as taekwondo/test/cpu.test.js.
function seeded(seed) {
  let s = seed >>> 0;
  return function () { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Step a core (flappyoli, jumpnduck, whackamoli: all have update(dt, input) and an
// events getter that drains the queue) for `seconds` of game time with a fixed dt.
// inputFn(game, t) returns the input for that frame. Stops early when until(game) is true.
// Returns every event emitted, in order.
function run(game, seconds, inputFn = () => ({}), dt = 1 / 60, until = null) {
  const events = [];
  const frames = Math.round(seconds / dt);
  for (let i = 0; i < frames; i++) {
    game.update(dt, inputFn(game, i * dt));
    events.push(...game.events);
    if (until && until(game)) break;
  }
  return events;
}

// Load a browser-only script (an assets.js that sets window.<name>) and return that global.
// Pass the same `window` object to load several scripts that see each other.
function loadBrowserGlobal(file, name, window = {}) {
  vm.runInNewContext(fs.readFileSync(path.resolve(file), 'utf8'), { window, encodeURIComponent }, { filename: file });
  return window[name];
}

module.exports = { seeded, run, loadBrowserGlobal };
