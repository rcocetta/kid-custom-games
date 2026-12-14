# Automated testing: execution plan

This file is a work order for a coding agent. It was started by ChatGPT (tasks
1.0–1.5) and is now carried on by **Claude Code**. It is self-contained:
everything needed is here or in the repository. Work through it **top to
bottom**, one task at a time, and keep the **Progress** section at the bottom up
to date. That section is your memory between sessions.

### Notes for Claude Code

- `CLAUDE.md` loads automatically and its rules apply; this file adds to them.
  Your own memory notes for this repo apply too (never merge, Chromium only,
  no personal details in commits).
- If your context gets summarized mid-session, trust this file and `git log`
  over the summary: re-read **Current position** and the **Progress log**.
- If the owner is present in the session, ask them directly instead of only
  writing under **Questions for the owner**, then record the answer there.
- Do the work yourself, inline. Do not spawn subagents for these tasks.
- Commit message attribution: follow your harness's instructions as usual.
- Local browser for Phase 3: Playwright's Chromium is already installed in the
  playwright cache folder of the owner's home directory, as
  `chromium_headless_shell-<rev>/chrome-headless-shell-linux64/chrome-headless-shell`.
  Pass it via `executablePath` (the runner's lookup in 3.4 finds it). Never
  run `npx playwright install`. If launching fails with a protocol/version
  error, pin the `playwright-core` version whose `browsers.json` lists that
  same `chromium-headless-shell` revision, instead of downloading a browser.
- Look at screenshots yourself (read the PNGs) when checking layout in Phase 3,
  and show a few to the owner, but never commit them.

---

## 0. Read this first: stopping and resuming

You may run out of credits or context at any moment. The plan is built so that
this costs at most one task.

**Golden rule: one task = one commit.** After finishing a task:

1. run the checks the task names,
2. tick its box in this file (`- [ ]` → `- [x]`) and add one line to the
   **Progress log** (date, task id, what you did, anything surprising),
3. commit the work **and** this file together, then `git push`.

Never start a second task with uncommitted changes from the first.

**If you feel you are running low** (long session, many tool calls, credits
warning): do not start a new task. Finish or revert the current one, commit,
push, update **Current position**, and stop with a short message saying where
you stopped.

**When you (re)start a session:**

1. `git fetch origin`
2. Read **Current position** and the last ~10 lines of the **Progress log**
   at the bottom of this file. If the copy in your working tree looks older
   than the one on the branch named there, check out that branch first.
3. `git checkout <branch from Current position>` and `git status`.
4. If there are uncommitted changes, nobody committed them: read the diff. If
   they clearly belong to the next unticked task and look finished and correct,
   finish and commit them as that task. Otherwise `git stash` them (mention the
   stash in the log) and redo the task cleanly.
5. Continue with the **first unticked task**. Do not redo ticked tasks.

**When you must stop and wait for the owner** (see "Stop conditions"), write
the question under **Questions for the owner**, commit, push, and stop. On the
next session, if the question has no answer written under it, stop again
without doing anything else.

---

## 0b. Handover review (2026-12-14, before Claude took over)

The ChatGPT work was checked before handover:

- ChatGPT's commits on `automated-tests` (pushed): `a7ad75b` plan, `d7b5316`
  lint L1–L5/L12, `b052286` L6–L11/L13, `5df5441` `tests/lint-known.json`,
  `238dd91` slow Taekwondo tests opt-in. They match tasks 1.0–1.4.
- Task 1.5 (`test.sh`) was left staged by ChatGPT; it was checked and committed
  as `1c1a9fb`, together with this handover commit. **These two commits are
  local only, not pushed** (the owner asked for that). Push them with your
  first push (`git push`); nothing else is needed.
- `./test.sh` passes in ~0.7 s: lint exits 0 with the three expected KNOWN L9
  entries; 25 tests pass, the 2 slow ones are skipped.
- The lint was checked against a throwaway copy with planted violations:
  L1, L3, L4, L5, L8, L9, L11 and L12 were all caught. Good.
- Two small lint flaws, fixed in the new task **1.5b**.

---

## 1. Rules (non-negotiable)

These come from the repo's `CLAUDE.md` (read it once; `AGENTS.md` points to it)
and from the owner.

- **Never merge anything into `main`, and never push to `main`.** The owner
  merges.
- **One branch, one PR for everything:** all work happens on the branch
  `automated-tests` (created from `origin/main` in task 1.0). Push it after
  every commit (that is your backup and lets a new session resume). Pushing a
  branch without a PR does not start CI. Open **one PR, only at the very end**
  (task 6.3). If `gh` is not available or not logged in, push the branch and
  write the PR title/body into the Progress log; the owner will open it.
- **Keep the branch green locally:** `./test.sh` (from task 1.5 on) must pass
  before every commit; the pre-commit hook enforces it from task 1.6 on. If it
  fails, fixing it is the next task, before anything else.
- **Do not rebase or force-push.** If `main` moves and the PR shows conflicts,
  merge `origin/main` into the branch (`git merge origin/main`), resolve, run
  `./test.sh`, commit and push. Never merge in the other direction.
- **Games ship no test code and no dependencies.** Game folders keep plain
  HTML/CSS/JS with no build step. Test code goes in the root `tests/` folder or
  in a game's `test/` folder (`build.sh` already excludes `test/` from `docs/`).
  The only npm package allowed is `playwright-core`, in `tests/browser/` only.
- **Do not change how any game plays.** The only game-code changes allowed are
  (a) the small test hooks in Phase 3 and (b) the Wizard Batt-Oli refactor in
  Phase 5, both with zero behaviour change. If a test reveals a real bug in a
  game, do **not** fix it: mark the test `{ todo: 'bug: …' }`, note it in the
  log, and carry on.
- **No network code** (`fetch`, XHR, WebSocket, beacons, analytics) anywhere in
  the games. Tests may only talk to a local server they start themselves.
- **Never commit `docs/`** (generated, git-ignored), `node_modules/`, or
  screenshots.
- **Browsers: Chromium only.** Never install Firefox or WebKit, and do not run
  `npx playwright install` for other browsers.
- **Privacy:** the repo is public. Put no personal details in committed files
  or PR text: no family facts or anecdotes, no emails, no absolute local paths
  (`/home/...`, `C:\Users\...`). Use relative paths and `os.homedir()` in code.
- **Use relative paths in anything the site serves** (`../index.html`, not `/...`).
- **Commit messages** follow the repo style: `Tests: <what>` (e.g.
  `Tests: repo rules lint`). Small, focused commits.
- **Node:** use Node 22 (CI pins 22). Zero-dependency test code uses only
  `node:` built-ins.

### Stop conditions (write a question, commit, push, stop)

- A task's instructions do not fit what the code actually does and the fix is
  not obvious.
- You would need to change game behaviour, add a dependency not listed here,
  or touch `main`.
- CI is red for a reason you cannot fix within the current phase.

---

## 2. Background (what exists today)

- Games: `flappyoli`, `jumpnduck`, `taekwondo`, `whackamoli`, `wizardbattoli`.
  A "game" is a top-level folder containing `index.html` (same rule as
  `build.sh`). `site/` holds PWA files; `pr-28/` is just images (not a game).
- `build.sh` copies each game into `docs/<game>/` (minus `*.md`, dotfiles and
  `test/`), copies `site/*` (minus `*.md`, `*.py`) to `docs/`, and writes
  `docs/index.html` with one `<a class="card">` per game.
- CI: `.github/workflows/pages.yml` runs `./build.sh` on PRs and deploys on
  `main`. Nothing is tested yet. Leave `claude.yml` and
  `claude-code-review.yml` alone.
- Existing tests: `taekwondo/test/fight.test.js` (fast) and
  `taekwondo/test/cpu.test.js`. In the latter, three tests are fast
  ("interface shape", "deterministic with a seeded rand", "attack keys are
  single-frame edges") and two are slow balance simulations with
  `{ timeout: 300000 }` and `{ timeout: 600000 }`.
- Cores that already load in Node with `require('./<game>/game.js')`:
  `flappyoli` → `{ createGame, loadImages, CONST }`,
  `jumpnduck` → `{ createGame, loadImages, prepareSprites }`,
  `whackamoli` → `{ createGame }`,
  `taekwondo` → `{ createFight, Moves, tuning }` (and `taekwondo/cpu.js` →
  `{ belts, createCpu }`). `wizardbattoli/game.js` does **not** export a core yet.
- Existing browser test hooks: `window.FlappyOli.shell` (`{ game, phase }`)
  and `window.TKD.shell`. The others have none.
- Storage keys are prefixed per game, e.g. `flappyoli:best`,
  `wizardbattoli:level`.
- Every `cover.svg` starts with a comment beginning `<!-- ARTWORK: (c)` and has
  `viewBox="0 0 400 260"`.
- Known state on `main` at the time of writing: `jumpnduck`, `taekwondo` and
  `whackamoli` do **not** yet have the inline house button
  (`.home-btn.inline`) on their game-over card (another branch is adding it).
  The lint will flag this; that is expected (see task 1.3).

---

## 3. Phases and tasks

### Phase 1: repo rules lint + fast tests in CI

- [x] **1.0 Setup.** `git fetch origin && git checkout -b automated-tests origin/main`.
  Copy this file into the repo root as `test-plan.md` if it is not there,
  commit it (`Tests: add execution plan`), push with `-u`. Do not open a PR.

- [x] **1.1 `tests/lint.mjs`, file and path rules.** A zero-dependency Node ESM
  script. It discovers games like `build.sh` (top-level dirs, not hidden, not
  `docs`, `tests`, containing `index.html`). For every failure it prints
  `path:line: Lxx message` and at the end exits 1 if anything failed that is not
  in the known-failures list (task 1.3). Rules for this task:
  - **L1 no network APIs:** in every `*.js` and inline `<script>` of every
    game, fail on `fetch(`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`,
    `EventSource`, `import(` of an `http`/`//` URL. `site/sw.js` is allowed
    (same-origin offline cache).
  - **L2 no hotlinks:** no `src=`, `<link href=`, `url(` or `@import` pointing
    at `http:`, `https:` or `//`. Plain `<a href="https://…">` links are fine.
  - **L3 relative only:** no `src="/`, `href="/`, `url(/`.
  - **L4 referenced files exist with exact case:** resolve every local
    `src`/`href`/`url()` in each game's `index.html` (and CSS within it) and
    check the file exists, comparing names with `fs.readdirSync` (so case
    mismatches fail even on case-insensitive disks). Ignore `#…`, `data:`,
    `mailto:` and `../index.html`.
  - **L5 storage keys prefixed:** string literals used as `localStorage`
    keys, or assigned to a constant named like `KEY`/`*_KEY`, must start with
    `<game>:`. Check how the five games actually store keys before writing the
    regex.
  - **L12 JS parses:** `node --check` on every `*.js` in game folders, `site/`
    and `tests/`.
  - A false positive can be silenced with a comment `lint-ok: Lxx <reason>` on
    the same line. Use this sparingly and log each use.
  Check: `node tests/lint.mjs` runs and reports something sensible.

- [x] **1.2 `tests/lint.mjs`, game-shell rules.**
  - **L6 storage guarded (heuristic):** each line using `localStorage` is
    inside a function body that contains `try` (a simple brace-depth scan is
    enough).
  - **L7 reset control:** if a game uses `localStorage`, its `index.html` has
    an element whose `id` or text matches `/reset/i`.
  - **L8 house button on the splash:** `index.html` has an `<a>` with class
    `home-btn`, `href="../index.html"` and `aria-label="All games"` inside the
    splash/title element (`#splash` or `#title`; find each game's actual id).
  - **L9 house button on the game-over card:** an `.home-btn.inline` link with
    the same `href`/`aria-label` inside the game-over element (`#over`, or the
    card that shows it), plus a CSS rule `.home-btn.inline` with
    `position: static`.
  - **L10 outlined title:** the CSS of the splash `h1` includes
    `-webkit-text-stroke` and `paint-order: stroke fill`.
  - **L11 cover:** `<game>/cover.svg` exists, its first line starts with
    `<!-- ARTWORK: (c)`, it contains `viewBox="0 0 400 260"`, and it has no
    external `href`.
  - **L13 build output:** run `./build.sh` (it only writes git-ignored `docs/`),
    then check `docs/index.html` has exactly one `<a class="card" href="<game>/index.html">`
    per game, `docs/` has no `*.md`, no `test/` dirs and no dotfiles except
    `docs/.nojekyll`, and every file named in the `CORE` array of `site/sw.js`
    exists in `docs/` (`./` means `index.html`).
  Read each game's `index.html` before writing the selectors; games differ.
  Check: `node tests/lint.mjs`.

- [x] **1.3 Known failures.** Run the lint on `main`'s code. For every failure
  that is a **real** gap in a game (expected: L9 for `jumpnduck`, `taekwondo`,
  `whackamoli`), add an entry to `tests/lint-known.json`
  (`[{ "rule": "L9", "game": "jumpnduck", "why": "house button on the game-over card not merged yet" }]`).
  Known failures are printed as `KNOWN` and do not fail the run. When a known
  failure stops happening, print a note saying the entry can be removed. Fix
  every false positive in the lint itself. Do **not** edit games. Check:
  `node tests/lint.mjs` exits 0.

- [x] **1.4 Slow Taekwondo tests opt-in.** In `taekwondo/test/cpu.test.js`, add
  `skip: !process.env.SLOW` to the options of the two slow tests (keep their
  timeouts). Nothing else changes. Check: `node --test 'taekwondo/test/*.test.js'`
  finishes in a few seconds with 2 skipped; `SLOW=1 node --test taekwondo/test/cpu.test.js`
  still starts the slow ones (you may stop it after confirming they start).

- [x] **1.5 `test.sh`.** At the repo root, executable (`chmod +x` and
  `git update-index --chmod=+x test.sh`):
  ```bash
  #!/usr/bin/env bash
  # Run the checks. Usage: ./test.sh [--browser]   (SLOW=1 ./test.sh for the long CPU tests)
  set -euo pipefail
  cd "$(dirname "$0")"
  node tests/lint.mjs
  node --test '*/test/*.test.js'
  if [[ " $* " == *" --browser "* ]]; then
    ./build.sh >/dev/null
    (cd tests/browser && npm ci --silent && node smoke.mjs)
  fi
  ```
  The quoted glob matters: it keeps `node --test` from picking up non-test
  files in `test/` folders. (The `--browser` branch will fail until Phase 3;
  that is fine.) Check: `./test.sh` passes.

- [x] **1.5b Two lint fixes** (found in the handover review).
  (a) L12 prints only the first line of `node --check`'s stderr, which is the
  absolute file path, so the actual error is lost and a local path shows in CI
  logs. Report the repo-relative path and the `SyntaxError: …` line instead.
  (b) Inline `<script>` blocks are checked twice: `checkText(index, html, game)`
  already scans the whole page, and the loop over `<script>` blocks after it
  scans them again, so any inline violation is reported twice. Remove that
  loop. Check: in a throwaway copy outside the repo (`git archive HEAD | tar -x -C <tmp>`),
  plant a syntax error in a `.js` file and a `fetch(` in an inline script; each
  is reported once, with a readable message. `./test.sh` passes on the real
  repo.

- [x] **1.6 Pre-commit hook.** `.githooks/pre-commit` (executable, also via
  `git update-index --chmod=+x`) that runs `node tests/lint.mjs` and
  `node --test '*/test/*.test.js'` and exits non-zero on failure. Check: enable
  it with `git config core.hooksPath .githooks`, then make a commit and see it
  run.

- [x] **1.7 CI.** In `.github/workflows/pages.yml` add a `test` job before
  `build` and make `build` `needs: [test]`:
  ```yaml
  test:
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - name: Repo rules lint
        run: node tests/lint.mjs
      - name: Logic tests
        run: node --test '*/test/*.test.js'
  ```
  Keep everything else in the file unchanged (the PR-only build and the
  main-only deploy). Add `tests/browser/node_modules/` and `tests/browser/out/`
  to `.gitignore`.

- [x] **1.8 Docs.** Replace the "Tests" section of `README.md` with: `./test.sh`
  (fast, also run by the pre-commit hook and CI), `git config core.hooksPath .githooks`
  (one-time), `SLOW=1 ./test.sh` (CPU balance, minutes), and one line per lint
  rule id (L1–L13). Keep it short.

- [x] **1.9 Local CI dry run.** Run exactly the commands of the new CI job
  (`node tests/lint.mjs` and `node --test '*/test/*.test.js'`) from a clean
  checkout of the branch (`git stash -u` first if needed, or a fresh
  `git worktree`); both pass.

### Phase 2: logic tests for three games

Before each test file, **read that game's core** (`createGame` and what it
returns) and write tests against its real API. The test ideas below are
targets, not exact names. Drop or adapt any that the core cannot express, and
log what you changed. Every test is deterministic: seeded random, fixed `dt`,
no timers or sleeps. The whole fast suite must stay under ~5 s.

- [x] **2.1 `tests/helpers.js`** (CommonJS): `seeded(seed)` (copy the
  mulberry32-style function from `taekwondo/test/cpu.test.js`) and
  `run(game, seconds, inputFn, dt = 1/60)`, which steps the game's update
  function. Look at how the three cores step before fixing its signature.
- [x] **2.2 `flappyoli/test/game.test.js`:** a flap gives upward velocity;
  with no input the run ends; passing an obstacle adds exactly 1 point; speed
  never passes the ceiling in `CONST` (the ceiling is 800) even after a long
  autopilot run; a hit costs a heart and the game ends at 0; best never
  decreases.
- [x] **2.3 `jumpnduck/test/game.test.js`:** jumping clears a low obstacle;
  ducking clears a high one; doing nothing collides; score grows over time;
  the game is over after a collision.
- [x] **2.4 `whackamoli/test/game.test.js`:** hitting an up mole scores;
  hitting an empty hole does not; a missed mole costs a life; the level rises
  after enough hits; never two moles in one hole at the same time.
- [x] **2.5 Check.** `./test.sh` passes; the fast suite takes under ~5 s.

### Phase 3: browser smoke tests, local only

Design: **each game keeps its own hook** under its own name (no shared global),
and **each game has its own small test script** `<game>/test/smoke.cjs`. One
shared runner, `tests/browser/smoke.mjs`, loads those scripts.

- [x] **3.1 Hooks in games (one commit per game is fine, but tick only when all
  five are done).** In each game's browser shell, expose a hook under that
  game's own namespace with at least `phase` (current screen as a string) and
  `gameOver()` (go straight to the game-over card as if the player lost, using
  the game's existing end-of-game function). Flappy Oli and Taekwondo already
  have `.shell`; extend them only if `gameOver()` is missing. For the other
  three, add the hook in the same style, next to where the game already exposes
  its API on `window`. **A few lines each; no other changes.** Check: `./test.sh`
  still passes; open each game and call the hook from the console of a local
  Chromium if you can.
- [x] **3.2 `<game>/test/smoke.cjs` for all five:**
  ```js
  module.exports = {
    screens: { splash: '#splash', over: '#over', start: '#playBtn', again: '#againBtn' }, // this game's real ids
    startKey: 'Space',                                  // key that starts the game on desktop
    phase: () => window.FlappyOli.shell.phase,          // runs inside the page
    gameOver: () => window.FlappyOli.shell.gameOver(),
    extra: async (page) => {},                          // optional game-specific steps
  };
  ```
  Taekwondo and Wizard Batt-Oli start through more screens (title, character
  pick/ladder); put those steps in a `begin: async (page) => {…}` function that
  the runner uses instead of clicking `start`.
- [x] **3.3 `tests/browser/package.json`** with `"private": true`,
  `"type": "module"` and a pinned `playwright-core` devDependency (exact
  version, no `^`), plus `package-lock.json` from `npm install`. Only
  `playwright-core`: it does not download browsers.
- [x] **3.4 `tests/browser/smoke.mjs`.** Plain Node + `playwright-core` library
  API (not Playwright Test). It:
  - serves `docs/` with a tiny `node:http` static server on `127.0.0.1` and a
    random port (correct MIME types for html/js/css/svg/png/ttf/webmanifest);
  - finds Chromium: `CHROMIUM_PATH` env var, else `/usr/bin/google-chrome`,
    `/usr/bin/chromium`, `/usr/bin/chromium-browser`, else the newest
    `~/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell`
    (use `os.homedir()`). If none is found, print how to set `CHROMIUM_PATH`
    and exit 2;
  - in every context: `reducedMotion: 'reduce'`, and `context.route('**')`
    aborts and **records as a failure** any request not to the local server;
    any `pageerror` or `console.error` is a failure;
  - checks the home page: one card per game, every cover `<img>` has
    `naturalWidth > 0`;
  - for each game that has `test/smoke.cjs`, at viewports 844×390 and 667×320
    (`isMobile: true, hasTouch: true`) and 1280×800 (desktop):
    1. open `<game>/index.html`; the splash is visible;
    2. the title (`h1` in the splash), the `.home-btn` and the start button are
       inside the viewport and their bounding boxes do not overlap;
    3. start (tap on touch, `startKey` on desktop, or `begin`); the splash is
       hidden and no `.home-btn` is visible;
    4. let it run ~2 s; call `gameOver()`; the over card is visible, its
       "play again" button and `.home-btn` are inside the viewport and do not
       overlap;
    5. click the over card's `.home-btn`: the page navigates to the home page
       and the game did not restart;
    6. run `extra` if present;
  - repeats steps 1–4 once per game (one viewport is enough) with
    `localStorage` made to throw (`addInitScript` that redefines
    `window.localStorage` with a getter that throws): no uncaught errors;
  - uses `click(selector, { force: true })` (pulsing buttons never count as
    "stable");
  - saves PNGs of each splash and over card to `tests/browser/out/` and writes
    `tests/browser/out/index.html`, a contact sheet of them;
  - prints one line per game × viewport (PASS/FAIL + reason), exits 1 on any
    failure. A game without `test/smoke.cjs` is printed as `NOT COVERED`.
  Check: `./test.sh --browser` passes. A failure that is a real game problem (for
  example the missing over-card house button from 1.3) goes into a
  `tests/browser/known.json` list, the same way as `lint-known.json`, and is
  logged. Do not fix it in the game.
- [x] **3.5 Lint addition:** L14, a game without `test/smoke.cjs` is a warning
  (printed, not failing).
- [x] **3.6 Record the run.** Paste the PASS/FAIL/KNOWN lines of a local
  `./test.sh --browser` run into the Progress log (they go into the PR
  description in 6.3). Do **not** commit screenshots.

### Phase 4: browser tests in CI (not part of this work)

The owner wants the browser tests local-only for now. Do not add them to CI.
Skip to Phase 5.

### Phase 5: Wizard Batt-Oli core + tests

The owner agreed to a small refactor so the duel rules load in Node.

- [x] **5.0 Baseline.** Run `./test.sh --browser` and keep its output in the
  log as the "before" baseline.
- [x] **5.1 Refactor.** Read `wizardbattoli/game.js`, `spells.js`, `arena.js`
  and `STATE.md`. Move the pure duel rules (state, spells' effects on health,
  shield/blocking, opponent level progression, trophies) into a core factory in
  `game.js` that does not touch `document`/`window`/canvas. Export it the same
  way the other games do: `if (typeof module !== 'undefined' && module.exports) module.exports = api;`
  and also `window.<existing namespace>` in the browser. The browser shell
  calls the core. **No behaviour change**: same numbers, same timings, same
  storage keys. If the rules are too entangled to move safely, stop and ask
  (Stop conditions). Update `wizardbattoli/STATE.md` with the new structure.
  Check: `./test.sh --browser` gives the same result as the baseline.
- [x] **5.2 `wizardbattoli/test/duel.test.js`.** First a regression test for
  the fixed bug "a blocked Fulminatrix stops on the Defendo shield" (see commit
  `f0e5caf`). Then: each spell's effect matches the values in the code/STATE.md;
  level progression and trophy count. Seeded and deterministic.
- [x] **5.3 Check.** `./test.sh` passes and `./test.sh --browser` matches the
  5.0 baseline.

### Phase 6: make it a ground rule, then hand over

- [x] **6.1** Add a short section `## 5. Testing` to `CLAUDE.md`: run
  `./test.sh` before every commit (the hook does it); run `./test.sh --browser`
  before a PR that changes a game's screens, and play it on a phone-sized screen
  when controls, sound or layout change; a game-logic bug fix comes with a test
  named after the bug; **every new game ships** its own test hook
  (`phase`, `gameOver()`), a `test/smoke.cjs`, and at least one logic test, the
  same way it ships a cover and a home button. Keep the existing sections
  unchanged.
- [x] **6.2** Add this "healthy PR" checklist to `README.md` (contributing
  part): lint + logic tests green in Actions and `./build.sh` succeeds; logic
  bug fixes come with a test; nothing test-related ends up in `docs/`; UI
  changes: `./test.sh --browser` green; controls/sound/layout changes:
  hand-played on a phone-sized screen.
- [x] **6.3 Open the PR and hand over.** Run `./test.sh` once more, push,
  then open the single PR:
  `gh pr create --base main --head automated-tests --title "Automated tests: lint, logic and browser smoke tests" --body-file <file>`.
  Write the body so the owner can review it in one read:
  1. a summary per phase (what was added, which files);
  2. how to use it: `./test.sh`, `git config core.hooksPath .githooks`,
     `./test.sh --browser`, `SLOW=1`;
  3. the only game-code changes: the hooks (3.1) and the Wizard Batt-Oli
     refactor (5.1), with the before/after browser runs showing no change;
  4. known failures (`lint-known.json`, `tests/browser/known.json`) and any
     `todo` tests for real bugs found;
  5. any `lint-ok` silences and why.
  CI now runs once on the PR (`gh pr checks --watch`). If it is red, fix,
  commit, push and wait again. When green, write "ALL PHASES DONE, PR #NN ready
  for review" in Current position, commit, push, and stop. Leave `test-plan.md` in the
  branch; the owner decides whether to keep it.

---

## 4. Current position

<!-- Update this whenever you commit. One or two lines. -->
Branch: automated-tests
PR: #33
ALL PHASES DONE, PR #33 ready for review

## 5. Questions for the owner

<!-- Write questions here, then stop. The owner answers below each question. -->
- 2026-12-14, task 5.1: the duel rules call sound/avatar/banner/page helpers throughout and use the asset skeleton for hit spans. Full refactor into createDuel(deps) with injected callbacks, tests only via the browser hook, or stop?
  **Answer (owner, in session): do the full refactor.**

## 6. Progress log

<!-- One line per finished task, newest at the bottom:
YYYY-MM-DD · task id · what was done · notes (surprises, lint-ok uses, known failures) -->
2026-12-14 · 1.0 · created automated-tests from origin/main; committed and pushed the execution plan · existing untracked scratch files left untouched
2026-12-14 · 1.1 · added zero-dependency lint for L1-L5 and L12 · initial KEY heuristic also matched ordinary `key`/`*_KEYS`; narrowed it to KEY and *_KEY, then lint passed
2026-12-14 · 1.2 · added shell, cover and build-output rules L6-L11/L13 · lint reports the three expected L9 gaps for jumpnduck, taekwondo and whackamoli
2026-12-14 · 1.3 · added tests/lint-known.json for the three existing L9 game-over home-link gaps · lint exits 0 and prints all three as KNOWN
2026-12-14 · 1.4 · made both Taekwondo balance simulations opt-in with SLOW · direct run reports 2 skipped; the requested glob command passes quickly but Node 22 summarizes each file as a suite; SLOW=1 starts the first balance test
2026-12-14 · 1.5 · added executable root test.sh and verified ./test.sh · git add will record the mode change from chmod +x
2026-12-14 · handover · ChatGPT stopped; work reviewed (see 0b); committed its staged 1.5 work as 1c1a9fb; added task 1.5b and Claude Code notes; not pushed, at the owner's request
2026-12-14 · 1.5b · L12 now reports repo-relative path, the real line number and the SyntaxError line; removed the duplicate inline-<script> scan; the L12 loops merged into one · checked on a throwaway copy: planted syntax error and inline fetch( each reported once; no game has an inline <script> today, so a block was planted for the check
2026-12-14 · 1.6 · added .githooks/pre-commit (lint + logic tests; test output hidden unless it fails) and enabled it locally with core.hooksPath · this commit itself went through the hook
2026-12-14 · 1.7 · pages.yml: new test job (lint + logic tests, Node 22), build needs it; PR-only build and main-only deploy unchanged; .gitignore gets tests/browser/node_modules/ and tests/browser/out/ · not run in CI yet (no PR until 6.3)
2026-12-14 · 1.8 · README Tests section rewritten: test.sh, hooksPath, SLOW=1, one line per lint rule L1-L13 · repo layout block still lists old folders; left as is (outside this task)
2026-12-14 · 1.9 · ran the CI job commands in a fresh detached worktree of c32fd52: lint exit 0 (3 KNOWN L9), 25 pass / 2 skipped · worktree removed afterwards
2026-12-14 · 2.1 · tests/helpers.js: seeded(), run(game, seconds, inputFn(game, t), dt, until) returning the drained events, and loadBrowserGlobal() (vm) because jumpnduck's createGame needs window.GameAssets from its browser-only assets.js · all three cores step with update(dt, input) and drain an events getter
2026-12-14 · 2.2 · flappyoli/test/game.test.js, 6 tests · adapted: score is distance + food bonus, not +1 per obstacle, so the test checks score ~ distance and food/book add exactly FOOD_POINTS/BOOK_POINTS (food placed on Oli's head); SPEED_MAX is not in CONST, so 800 is a constant in the test; the long-run speed test clears obstacles each frame instead of an autopilot; added an invulnerability-after-hit test
2026-12-14 · 2.3 · jumpnduck/test/game.test.js, 6 tests: jump clears a hand-placed rock, duck clears a duck-height bird, doing nothing crashes into either, score grows then freezes after the crash, best/newBest · spawning cannot be seeded to a known obstacle, so tests place one and remove the rest each frame
2026-12-14 · 2.4 · whackamoli/test/game.test.js, 7 tests · adapted: the game has no holes or lives (moles walk to food; 5 eaten foods = game over), so: a thrown hammer on a mole scores 100 and bonks it; a throw on empty grass scores 0; an emerging mole cannot be hit; unwhacked moles eat 5 foods -> gameover; 10 hits -> level 2 and a shorter spawn interval; "never two moles in one hole" became "a mole spawns at least 25% of the width from its food"; best/newBest. Tests pin a mole under the marker or drop a hammer on it
2026-12-14 · 2.5 · ./test.sh passes: 44 pass, 2 skipped (slow CPU), whole run 0.8 s including lint and build
2026-12-14 · 3.1 · test hooks: FlappyOli.shell + gameOver(); new JumpNDuck.shell and WhackAMOli.shell ({ game, phase, gameOver }); TKD.shell + phase/gameOver (CPU wins: fight.winner=1, matchOver, showOver); WizGame + phase/gameOver (foe KOs Oli via the real hit(); card follows END_WAIT 2.6 s later) · Flappy/JnD/Whack call the shell's own end function (onOver/onCrash/showOver); their core keeps simulating behind the card, harmless for tests. whackamoli's old window.__wam kept as is. Checked all five in Chromium (scratch script): phase splash/title -> playing/fight -> over, over card visible, no page errors. playwright-core 1.65.2 matches the installed chromium_headless_shell-1255
2026-12-14 · 3.2 · test/smoke.cjs for all five games · whackamoli starts on Enter (it checks e.key); taekwondo begin = Tournament -> Oli -> Fight, wizardbattoli begin = Play -> Duel; their splash is #title and "play again" is #overMain
2026-12-14 · 3.3 · tests/browser/package.json (private, module) + lock, devDependency playwright-core 1.65.2 exactly: its browsers.json lists chromium-headless-shell revision 1255, the one already installed (1.66.0 wants 1259)
2026-12-14 · 3.4 · tests/browser/smoke.mjs + known.json (over-home for jumpnduck, taekwondo, whackamoli, same gap as lint L9) · ./test.sh --browser exit 0 in ~1.6 min · surprises: (1) Playwright's isVisible() counts opacity:0 as visible (Flappy hides its over card that way), so the runner uses its own "seen" check (display, visibility, opacity up the tree), and also checks the over card is NOT seen during play; (2) a pagehide console.log and a route() that evaluates in the leaving page both failed to read the phase at exit, so a click listener writes it to sessionStorage and the home page reads it back; verified by planting a restart-on-home-tap bug in docs/ (caught), then rebuilding. Extras: serviceWorkers blocked in contexts; `node smoke.mjs <game>...` runs only those games
2026-12-14 · 3.5 · lint L14: a game without test/smoke.cjs prints `WARN L14`, exit code unchanged; README rule list updated · checked on a throwaway copy with whackamoli/test/smoke.cjs removed: warning printed, exit 0
2026-12-14 · 3.6 · local `./test.sh --browser` run (exit 0, ~1.6 min), for the PR description:
    PASS  home page
    PASS  flappyoli 844x390 / 667x320 / 1280x800 / storage-blocked
    KNOWN jumpnduck 844x390 / 667x320 / 1280x800  over-home: game-over card has no .home-btn
    PASS  jumpnduck storage-blocked
    KNOWN taekwondo 844x390 / 667x320 / 1280x800  over-home: game-over card has no .home-btn
    PASS  taekwondo storage-blocked
    KNOWN whackamoli 844x390 / 667x320 / 1280x800  over-home: game-over card has no .home-btn
    PASS  whackamoli storage-blocked
    PASS  wizardbattoli 844x390 / 667x320 / 1280x800 / storage-blocked
2026-12-14 · 5.0 · baseline = the 3.6 run (no game code changed since 1439823): wizardbattoli PASS at 844x390, 667x320, 1280x800 and storage-blocked; the other games as listed under 3.6
2026-12-14 · 5.1 · wizardbattoli/game.js: the duel engine block is now createDuel(cfg) (re-indented, so review with `git diff -w`: +79/-41); numeric tuning moved to the top so Node can export before the browser-only code; page effects via cfg.on (sfx, avatar, card, shake, ended, later), Math.random -> cfg.rand (18 places; the shell passes nothing, so it is still Math.random); new tick(dt, input) holds the per-frame rule steps that were in step(); heroInput() now returns { dir, duck, jump } and tick applies it in the same order; the shell keeps thin cast/jump/turn/live/poseOf/opts/sustaining wrappers; WizGame also exposes createDuel. STATE.md updated · check: ./test.sh --browser identical to the 5.0 baseline; plus a scratch Chromium run of a full level-7 duel through WizGame.step (all five effect kinds, KO, over card, no errors)
2026-12-14 · 5.2 · wizardbattoli/test/duel.test.js, 9 tests: two regression tests for f0e5caf (blocked bolt ends on the shield front; up close it still ends >= 70 px in front of the caster), each shown to fail when its line of the fix is removed (scratch copy); Fulminatrix 6, Vortex 8 / 2 through Defendo and vanishes, charged Vortex +2, Lumi 4 + 5 s blind + 8 s cooldown, KO ends the duel once, CPU harder per level (gap 3.6 -> 1.3 s, no Lumi at level 1, no combo before level 3), seeded CPU duel deterministic. tests/helpers.js loadBrowserGlobal takes an optional shared window · adapted: "trophy count" is not tested, the level/trophy bookkeeping (G.level++, G.trophies++ with storage) stays in the shell's showOver/goTrophy screen flow, not in createDuel
2026-12-14 · 5.3 · ./test.sh: 53 pass, 2 skipped (slow CPU); ./test.sh --browser exit 0, same 21 lines as the 5.0 baseline (12 PASS game rows + home, 9 KNOWN over-home)
2026-12-14 · 6.1 · CLAUDE.md: new "## 5. Testing" section appended; sections 1-4 unchanged
2026-12-14 · 6.2 · README: healthy-PR checklist under the publish/PR workflow paragraph (the README has no separate contributing section); that paragraph now says CI runs lint + logic tests before build.sh
2026-12-14 · 6.3 · ./test.sh green; opened PR #33 (automated-tests -> main); CI on the PR: test pass (7 s), build pass, deploy skipped (PR) · not merged: the owner merges
