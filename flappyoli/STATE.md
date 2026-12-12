# Flappy Oli — working state

Flappy-style game (genre: tap to flap through gaps) with our own original drawings: Oli flies over the
Antibes seafront with strapped-on feathery wings, avoiding parasol pines / mountains (bottom) and icicles (top).

**Status (2026-12-12):** assets approved; game built (`index.html` + `game.js`) and checked in headless Chrome
(splash at 844×390, 667×320 and desktop; play; game over) plus Node tests of the rules. Not yet tried on a real phone.

## Agreed rules (for the game step)

- Space / ↑ / tap = flap. Background: Antibes like Jump n Duck, **without mountains** (sea, old town, boat, sun, clouds, promenade).
- Obstacles: parasol pines (not pointy firs, user's choice) and mountains from the ground, icicles hanging from the top.
  Start **staggered** (one obstacle at a time, top or bottom) so it's easy, then **pairs** with a gap,
  then pairs closer and closer together. Plenty of easy play time before it gets hard.
- Bumping an obstacle: hurt look, a heart is lost, short blink (can't be hurt again), no death.
  5 hearts in total; at 0 the game is over.
- Score = distance. Food (chicken, broccoli, carrot, steak) every 3–4 screen widths, +100.
  The book also appears (+200, "LEARN!"). Strong look after food: only if it doesn't get in the way (to try).
- Title "Flappy Oli", folder `flappyoli/`. Usual shell: cover.svg, outlined title, home button.

## Files

| File | What it is |
|---|---|
| `assets.js` | All sprites as SVG strings on `window.FlappyAssets` (API list at the top of the file). Oli's head/body, food, book, popup, kidFace and background are copied from `jumpnduck/assets.js`. |
| `Assets.html` | Review page: playable preview (canvas) + a card for every asset + palette. |
| `fonts/` | Fredoka (copied from jumpnduck). |
| `index.html` | Page: canvas, HUD (score pill + 5 hearts), splash, game-over card, rotate notice. Inline CSS. |
| `game.js` | DOM-free core `createGame` + browser shell. `window.FlappyOli = { createGame, loadImages, CONST }`, test hook `FlappyOli.shell`. |
| `cover.svg` | Home-page card picture, composed from `assets.js` drawings. |

## Asset notes

- `oli(pose)`: `up`/`mid`/`down` flap frames (arms flap with the wings), `rollA`/`rollB` (skating strides on the ground, `skateFrames`), `hurt`, `gameover`;
  `{strong: true}` for flap and skate frames. Roller skates on every pose (`skate()`: shoe on a plate, two orange wheels).
  Shared viewBox `oliViewBox` (-40 -16 216 252), body centre ~(100,120). Rotate on the canvas by vertical speed.
- Obstacles are generated at an exact height `h` (`pine(h)` = parasol pine, `mountain(h)`, `icicle(h)`); bottom of the
  viewBox = ground for ground obstacles, top = top of the screen for icicles. Cache images per rounded height.
- `mountain(h)` ends in a sharp point (the rounded summit looked wrong); its hit shape in `shapesFor` follows it.
- `heart(full)`, `ouch()`, `feather()`, `cloud()` are new; everything else matches the jumpnduck style.

## Game

- **Flow:** splash (attract scene scrolling behind a frosted card; tap / Space / Enter = Play) -> *ready*: Oli hovers,
  "Tap or press Space to flap!", nothing moves toward him until the first flap -> playing -> out of hearts: Oli tumbles
  to the ground -> game-over card (700 ms restart lockout; tap or Space restarts straight into *ready*;
  the card's house button goes back to the games list).
  Portrait shows a rotate notice and pauses; also paused when the tab is hidden. No pause button, no sound (yet).
- **Controls:** Space / ↑ / W / Enter, or a tap anywhere (the home button and "Reset best score" are ignored).
- **Physics:** `GRAVITY 1250`, `FLAP_V -400`, `MAX_FALL 560`. Top of the screen: he just stops. Ground: he wears
  **roller skates** (user's idea) and skates along the promenade, alternating the `rollA`/`rollB` stride frames (`FLOOR_Y`), **no heart lost**.
- **Speed:** 150 units/s, +1.8/s, max 800. Score = distance × 0.05 + food 100 + book 200 (every 5th collectible).
- **Difficulty by obstacle slot k** (made harder sooner on 2026-12-12: the start was too long and too easy):
  k < 6 (`EASY_SLOTS`): one obstacle at a time, 60–170 tall and growing (sky is 352), top or bottom, the first one
  always at the bottom. k < 16 (`STAGGER_SLOTS`): icicle + pine/mountain staggered (horizontal offset 200 -> 90,
  gap 220 -> 190). Then pairs: gap 190 -> 150 and spacing 320 -> 220 over 30 slots (`PAIR_RAMP`), 25% still a
  little staggered. The gap centre wanders at most ±120 per slot. Pairs start at ~50 s of play (was ~70 s).
- **Bumps:** hit shapes are polygons per obstacle (`shapesFor`) vs two circles on Oli (head + body; legs and wings
  don't count). A bump: heart lost, hurt pose 0.5 s, small knock-up, OUCH + feathers, then 1.6 s blinking (can pass
  through). 5 hearts.
- **Food:** every 3–4 screen widths, floating in the middle of a gap. Strong look 3 s after food (`STRONG_TIME`,
  visual only; set to 0 to turn off) — the user wanted to see whether it gets in the way.
- **Storage:** `flappyoli:best` (try/catch), "Reset best score" on the splash.
- **Rendering:** obstacle images are pre-rasterised for every height 50..300 in steps of 10 (`snap`).
  Nomade and the ferris wheel are not used in the game (they would look like obstacles on the promenade).
- **Tests** (scratchpad scripts, not in the repo): `require('./game.js')` in Node with a seeded rand; checked early
  obstacles are single and ≤170 tall, food spacing, 5 hits -> over, ≥1.6 s between hits, both top and bottom after
  the easy start, and a gap-aiming bot gets through 90 s on 8 seeds with no bumps.
