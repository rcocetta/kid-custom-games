# Flappy Oli — working state

Flappy-style game (genre: tap to flap through gaps) with our own original drawings: Oli flies over the
Antibes seafront with strapped-on feathery wings, avoiding parasol pines / mountains (bottom) and icicles (top).

**Status (2026-12-12):** assets step. `assets.js` + `Assets.html` (review page with a small playable preview)
are done and waiting for review. No `index.html` yet, so `build.sh` does not publish the folder.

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

## Asset notes

- `oli(pose)`: `up`/`mid`/`down` flap frames (arms flap with the wings), `hurt`, `gameover`; `{strong: true}` for flap frames.
  Shared viewBox `oliViewBox` (-40 -16 216 252), body centre ~(100,120). Rotate on the canvas by vertical speed.
- Obstacles are generated at an exact height `h` (`pine(h)` = parasol pine, `mountain(h)`, `icicle(h)`); bottom of the
  viewBox = ground for ground obstacles, top = top of the screen for icicles. Cache images per rounded height.
- `heart(full)`, `ouch()`, `feather()`, `cloud()` are new; everything else matches the jumpnduck style.
