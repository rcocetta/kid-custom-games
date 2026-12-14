# Tests

Three layers, all local, no test framework beyond Node's built-in `node:test` (Node 22).

| Layer | What it checks | Speed | Runs in |
|---|---|---|---|
| **Lint** (`tests/lint.mjs`) | the repo rules in `CLAUDE.md`: no network, relative paths, home buttons, covers, storage keys… | < 1 s | `./test.sh`, pre-commit hook, CI |
| **Logic tests** (`<game>/test/*.test.js`) | each game's rules, headless (no DOM): scoring, collisions, speed-ups, AI | ~1 s | `./test.sh`, pre-commit hook, CI |
| **Browser smoke tests** (`tests/browser/smoke.mjs`) | every game in real Chromium, phone landscape + desktop: splash, start, game-over card, the way home | ~1 min | `./test.sh --browser`, **local only** |

## Running them

```bash
./test.sh                              # lint + logic tests
./test.sh --browser                    # + builds docs/ and runs the browser smoke tests
SLOW=1 ./test.sh                       # + the long Taekwondo CPU balance simulations (minutes)
git config core.hooksPath .githooks    # one-time: lint + logic tests before every commit
```

Narrower runs:

```bash
node tests/lint.mjs                                # lint only
node --test 'jumpnduck/test/*.test.js'             # one game's logic tests
node --test --test-name-pattern='seagull' '*/test/*.test.js'   # tests whose name matches
cd tests/browser && npm ci && node smoke.mjs flappyoli wizardbattoli   # smoke-test some games (run ./build.sh first)
```

### Browser smoke tests: setup

- `tests/browser/` has its own `package.json` with one dev dependency, `playwright-core`, which
  downloads **no** browser. `./test.sh --browser` runs `npm ci` there for you.
- It uses a Chromium already on the machine: `CHROMIUM_PATH`, then `/usr/bin/google-chrome`,
  `/usr/bin/chromium`, `/usr/bin/chromium-browser`, then any `~/.cache/ms-playwright/chromium_headless_shell-*`.
  If none is found: `CHROMIUM_PATH=/path/to/chrome ./test.sh --browser`.
- It serves the built `docs/` on 127.0.0.1, so it tests what will actually be published.
- Screenshots of every screen and a contact sheet go to `tests/browser/out/` (git-ignored): look at them.
- Output: one line per game and viewport, `PASS`, `FAIL` or `KNOWN` (an expected failure listed in
  `tests/browser/known.json`, with the reason). Only `FAIL` makes the run fail. When a known gap is
  fixed, the run says so: remove its entry from `known.json`.

## Layout

```
test.sh                     entry point (lint, logic tests, optional --browser)
.githooks/pre-commit        lint + logic tests before each commit
tests/
  lint.mjs                  repo-rule checks L1..L14 (listed in the main README)
  lint-known.json           known lint gaps, each with a reason
  helpers.js                shared helpers for logic tests: seeded(), run(), loadBrowserGlobal()
  browser/
    smoke.mjs               the browser smoke runner
    known.json              known smoke failures, each with a reason
    package.json            playwright-core only
    out/                    screenshots (git-ignored)
<game>/test/
  *.test.js                 the game's logic tests (node:test)
  smoke.cjs                 the game's settings for the smoke runner
```

`test/` folders and `.md` files are never copied into `docs/`, so nothing here gets published.

## Writing tests

### Logic tests (`<game>/test/<topic>.test.js`)

The game's rules live in a DOM-free core in `game.js` that exports itself for Node
(`if (typeof module !== 'undefined' && module.exports) module.exports = api;`). Tests require it directly:

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createGame } = require('../game.js');
const { seeded, run, loadBrowserGlobal } = require('../../tests/helpers.js');

const assets = loadBrowserGlobal(require.resolve('../assets.js'), 'GameAssets');

test('score grows while riding', () => {
  const g = createGame({ assets, rand: seeded(1) });   // seeded: same run every time
  g.start();
  const before = g.score;
  run(g, 1, (game) => { game.obstacles.length = 0; return {}; });   // 1 s, no obstacles
  assert.ok(g.score > before);
});
```

- `seeded(n)`: a deterministic random generator, so a test never flakes.
- `run(game, seconds, inputFn, dt, until)`: steps a core at a fixed frame rate and returns its events.
- `loadBrowserGlobal(file, name)`: loads a browser-only script (like `assets.js`) and returns its `window.<name>`.
- Name a bug-fix test after the bug (`'seagull no longer hits a ducking kid'`), so the history explains it.
- Long simulations: `{ skip: !process.env.SLOW }`, so they only run with `SLOW=1`.

### Smoke settings (`<game>/test/smoke.cjs`)

```js
// Browser smoke test settings for tests/browser/smoke.mjs (functions run inside the page).
module.exports = {
  screens: { splash: '#splash', over: '#over', start: '#playBtn', again: '#againBtn' },
  startKey: 'Space',                          // key that starts the game on desktop
  phase: () => window.MyGame.shell.phase,     // current screen: 'splash', 'play', 'over'…
  gameOver: () => window.MyGame.shell.gameOver(),
  // optional:
  // begin: async (page) => { ... },          // when starting takes several clicks (menus)
  // extra: async (page) => { ... },          // game-specific checks after the standard ones
};
```

`phase` and `gameOver()` are the game's test hook, on its own `window` namespace: every game ships one.
