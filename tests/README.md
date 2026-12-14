# Tests

Three layers, all local, no test framework beyond Node's built-in `node:test` (Node 22).

| Layer | What it checks | Speed | Runs in |
|---|---|---|---|
| **Lint** (`tests/lint.mjs`) | the repo rules in `CLAUDE.md`: no network, relative paths, home buttons, covers, storage keys… | < 1 s | `./test.sh`, pre-commit hook, CI |
| **Logic tests** (`<game>/test/*.test.js`) | each game's rules, headless (no DOM): scoring, collisions, speed-ups, AI | ~1 s | `./test.sh`, pre-commit hook, CI |
| **Browser smoke tests** (`tests/browser/smoke.mjs`) | every game in real Chromium, phone landscape + desktop: splash, start, game-over card, the way home | ~1 min | `./test.sh --browser`, **local only** |

## How the tests are organised

Each test answers one question at one level. To add something, find the level first, then copy
the nearest existing test.

### 1. The whole repo: lint

Rules that hold for **every** game and page (CLAUDE.md §1–4) live once in `tests/lint.mjs`, never
copied per game. A new game is covered as soon as its folder has an `index.html`. A new repo-wide
rule becomes a new `Lxx` check there, plus a line in the main README's list. If a game doesn't meet
it yet, add an entry with a reason to `lint-known.json` rather than weakening the check.

### 2. Per game: the rules (logic tests)

Each game is split in two:

- **core**: the rules, with no DOM, in `game.js` (`createGame`, `createDuel`, …). It takes `rand`
  and `dt` as inputs and reports what happened through state and events, so Node can step it frame
  by frame;
- **shell**: drawing, input, sound and screens, around the core.

Logic tests cover **only the core**, in `<game>/test/`. Split them into one file per topic once a
game has a lot of rules (`taekwondo/test/fight.test.js` for the rules, `cpu.test.js` for the AI).
Each test is **one rule a kid would notice**, named as a sentence in game words:

| Game | Typical tests |
|---|---|
| jumpnduck | jumping clears a low obstacle; ducking clears a bird; score freezes once it is over |
| flappyoli | a hit costs one heart; short invulnerability after a hit; food/book points |
| whackamoli | a hammer on a mole scores; a mole still popping out can't be hit; five eaten foods end it |
| taekwondo | damage per move; blocks and dodges by height; rounds, KO, timer, best of 3; CPU gets harder |
| wizardbattoli | spell damage and shield; spell combos; knock-out ends the duel once; CPU gets harder |

Most games also have a shared test: *best never decreases; a better score sets it and flags newBest*.
Copy it to any game that keeps a best score.

What to test in a game's core: scoring, lives/energy and how a run or match ends, collisions and
what dodges them, difficulty rising over time or by level, CPU behaviour (with `seeded()`, so
"wins more at higher belts" is measured, not guessed), and anything that once broke (a `regression:` test).
Don't test drawing, exact pixel positions, timings that only matter for looks, or the DOM.

### 3. Per page: the screens (browser smoke tests)

A "page" is one of the site's HTML pages: the **home page** (`docs/index.html`, written by
`build.sh`) and **one page per game**. Inside a game page, the shell switches between **screens**:
splash → play → game over → (play again | home). `smoke.mjs` runs **the same checks on every game
page**, in phone landscape (844×390, 667×320) and on desktop (1280×800):

| Page / screen | Checked |
|---|---|
| home page | one card per game; every cover image loads |
| game: splash | shown once the game has loaded; title, home button and start button fit without overlapping |
| game: play | starting hides the splash; no home button and no game-over card while playing |
| game: game over | `gameOver()` shows the card; it has a home button; "again" and home fit |
| game: way home | the house button reaches the home page without restarting the game first |
| any page | no page errors or `console.error`; no request outside the local server (CLAUDE.md §1) |
| game, storage blocked | splash → play → game over still works when `localStorage` throws (desktop) |

So a game doesn't write its own screen tests: its `smoke.cjs` tells the runner **where** things
are (selectors, start key, test hook). It only adds code when its screens differ:

- `begin(page)`: the clicks to get from the splash into play when there's a menu in between
  (taekwondo: Tournament → pick Oli → Fight!; wizardbattoli likewise);
- `extra(page)`: checks for a screen only that game has (a character picker, a level select,
  a settings panel), run after the standard ones.

A check every game should pass (say, "sound toggle is on the splash") goes in `smoke.mjs` for all
games, not in one game's `extra`. A gap in a game that's already known goes in `known.json`, with a reason.

### Where does my test go?

| I'm adding… | Test |
|---|---|
| a new rule, obstacle, power-up, move, spell, level, scoring change | logic test in `<game>/test/*.test.js` |
| a fix for a gameplay bug | logic test named after the bug (`regression: …`) |
| a new screen or menu step before play | `begin` in `<game>/test/smoke.cjs` |
| a screen or control only this game has | `extra` in `<game>/test/smoke.cjs` |
| a change to splash / game-over layout | nothing new: run `./test.sh --browser` and look at `out/` |
| a new game | test hook (`window.<Game>.shell.phase` + `gameOver()`), `test/smoke.cjs`, ≥1 logic test |
| a change to the home page or `build.sh` | home-page checks in `smoke.mjs`, or lint L13 for build output |
| a rule for every game | a new lint check in `tests/lint.mjs` or a new step in `smoke.mjs` |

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
