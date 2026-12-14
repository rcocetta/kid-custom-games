# Wizard Batt-Oli — working state

1-player vs CPU side-view wizard duel (like Taekwondo Master, but with spells). Oli is a wizard in a black robe
with a blue lining; he beats 7 enemy wizards one after the other (robe colour = level) and wins a golden fox trophy.

**Status (2026-12-12):** game **built** (`index.html` + `game.js` + `audio.js` + `cover.svg`), on branch `wizard-battoli`
with a PR open. Checked in headless Chromium only (phone landscape 844×390 / 667×320 with touch, desktop 1280×720; scripted
win / lose / trophy / reset / pause flows; simulated duels at every level; no errors). **Not yet tried on a real phone.**

## How the game works

- Title (outlined title, `.home-btn`, Play / Continue, New game, sound toggle, reset) → level ladder (7 hats, Oli vs the
  level's wizard, a new random face per level) → duel → "Next level" / "Try again" (the duel-over card also has a house button
  back to the games list, and "Menu") → after level 7 the golden fox.
- One duel per level, no timer, 100 health each. Intro: both bow, "Level N", then "Duel!".
- Controls: keyboard ← → walk, ↑/Space jump, ↓ duck (hold), T turn, A/S/Z/X (or 1-4) spells, P/Esc pause.
  Keys go by **position** (`event.code`), so on AZERTY it's Q/S/W/X with the same fingers; the letters shown on the
  title, pause screen and spell bar follow the keyboard layout (`navigator.keyboard.getLayoutMap`, or learnt from the
  first key presses).
  Touch: joystick (walk / jump / duck) + 2×2 spell pad (`WizSpells.icon`). On desktop the 4 spell icons sit in a bar at
  the bottom with their key letters (clickable).
- A spell pressed while busy is remembered for 0.25 s.
- **Jump** is higher than in the prototype (peak ≈ 233 px, about twice a ground Vortex's height).
- **Vortex rules (2026-12-12):** while his Vortex flies, the caster keeps his wand held out to it (a wavy stream of wind
  joins them) until it hits, is stopped or vanishes at the arena wall. One Vortex each: casting a new one makes the
  old one **poof**. A Vortex that runs into **Defendo** poofs (the defender still takes 20%). Two Vortexes that meet at
  the same height both poof (a floating one passes over a rolling one). While holding a Vortex: **S again** = the old one
  poofs at once and a new one starts; **A** = a Fulminatrix leaps **at once from the other hand** into the Vortex and
  **charges** it (yellow crackles) for 0.5 s: a charged hit does 8 + 2 = 10. Once per Vortex (a second A while holding
  the same Vortex does nothing), so it can't stay charged all the way. A when not holding a Vortex = normal Fulminatrix.
  The CPU tries this combo from level 3 on.
- Electrified hair: the spikes are drawn instead of the hair cap (`frizzCap` in `assets.js`), so no old hair outline shows.
- **Lumi has an 8 s cooldown** (shown as a dark sweep on its button), otherwise a wizard could keep the other blind forever.
- **A blocked Lumi doesn't blind** (Defendo stops the light; 20% of the damage still goes through, as for all spells).
- **A blocked Fulminatrix stops on the shield**: the bolt ends at the front of the Defendo bubble instead of reaching the wizard.
- Electrified wizards (zap, first 0.5 s) can't cast either.
- The two wizards can't stand inside each other (you can still jump over).
- CPU (`cpuFor(level)` in `game.js`): from level 1 to the final level it casts more often (every ~3.6 s → ~1.3 s),
  answers more of Oli's spells (12% → 72%: Defendo, or duck / jump), reacts faster, picks the right dodge height more
  often, casts low or Vortex-in-a-jump more, uses Lumi from level 2 on, walks faster. Same health at every level.
  Simulated against a bot that never blocks or dodges: wins level 1 every time, ~40% at levels 3-4, ~0% at 6-7.
- Saved (`localStorage`, all optional): `wizardbattoli:level` (next level), `wizardbattoli:trophies`, `wizardbattoli:mute`.
  "Reset progress" clears level + trophies. Leaving to the menu keeps the level ("Continue: Level N").
- `window.WizGame` exposes the state + `step` for headless checks.

**Ideas / to check next:** try it on a real phone; tune the CPU numbers in `cpuFor` if a level is too hard or
too easy; maybe a practice mode (pick any level).

## The brief (from the designer)

- Oli: black and blue robe, black shirt and trousers. Enemies are dressed the same, robe colour by level:
  1 red, 2 green, 3 blue, 4 black, 5 orange, 6 brown, final golden.
- Spells (cast with the wand):
  - **Fulminatrix**: lightning, dark blue + bright yellow, **6 damage**, strikes fast (quick wind-up, instant bolt).
  - **Vortex**: tornado, grey + white, **8 damage**, slow: travels across the floor 30% slower than the first draft (392 px/s in the 1200-wide scene).
  - (Damages and speeds rebalanced 2026-12-12.)
  - **Defendo**: light blue shield when the enemy attacks: you only take 20% of the damage.
  - **Lumi**: dash of white light, 4 damage, enemy blind for 5 seconds.
- Arena: indoors, round; grey floor, short wall red / yellow / blue, spectators in green robes behind.
- Trophy: golden fox statue.

## Decisions so far (asked 2026-12-12)

- Robe: black with a blue lining / trim. Everyone wears a **pointy hat** in the robe colour (designer's choice).
- Title **Wizard Batt-Oli**, folder `wizardbattoli/`.
- Spectators: mostly green robes (~60%), the rest in bright colours; colourful hats, scarves and flags.
- Oli's wand is **frozen grey and bent 30° in the middle** (enemies: plain wooden wands).

## Game rules agreed (2026-12-12, for the game step)

- Health **100** for everyone, at every level.
- **Defendo is a block**: pressed as the enemy attacks, you take only 20% of that spell's damage.
- **Blind** (Lumi): for 5 s the blinded wizard can't cast and stumbles around.
- Enemies get tougher by level (same health): they cast better and block more/better.

## Height rules (2026-12-12)

- **Duck** (hold ↓) and **jump** (↑). Spells fly at the height they were cast:
  standing = head height (duck under it), ducking = low (jump over it), jumping = high.
- **Fulminatrix**: instant bolt, hits whoever is in front at that height during its first 0.25 s (±14 px band).
- **Vortex**: two heights. Cast on the ground (standing or ducking): starts at floor height and rolls along the
  floor, ~100 tall, jump over it. Cast in a jump: floats at standing head height (floor − 134 up to − 258), duck under it.
- Hit test = the body span from the top of the head (skeleton head − radius, hat ignored) to the feet.
  Standing top ≈ floor − 180 px, ducking top ≈ floor − 125 px (scale 0.6).
- **Electrified** (hit by Fulminatrix, not blocked): 0.5 s stiff + shaking, flickering between normal and an x-ray
  skeleton (`WizAssets.xray`), then 1 s of spiky frizzy hair with the hat lifted (`opts.frizz`) and little sparks.
- Turning round by hand moved to **T** (↓ is duck now); wizards still turn automatically after a jump-over.

## Files

| File | What it is |
|---|---|
| `assets.js` | `window.WizAssets`: the fighter rig copied from `taekwondo/assets.js` (same pose format, same Oli face), re-dressed: robe + skirt, bell sleeves, black clothes + shoes, pointy hat, wand in the front hand. Looks, opponents, portraits, level hat badges, wizard poses. |
| `spells.js` | `window.WizSpells`: spell data + effects as primitives (`lightning`, `tornado`, `shield`, `flash`, `blinded`, `sparks`) and round spell button icons. |
| `arena.js` | `window.WizArena`: round indoor arena (layers `hall`, `stands`, `floor`; `floorY` 446 in a 1200×520 scene), spectators, `trophy()` (golden fox). |
| `index.html`, `game.js` | The game. `game.js` part 1 is `createDuel(cfg)`: the duel rules with no DOM (fighters, spells, Defendo blocking, hits, CPU, and the poses the hit checks measure), lifted from the `Assets.html` prototype. Page effects go through `cfg.on` (`sfx`, `avatar`, `card`, `shake`, `ended`, `later`) and `cfg.rand` replaces `Math.random`, so it loads in Node (`module.exports = { createDuel }`, with `assets.js`, `spells.js`, `arena.js` run in a `vm`). Part 2 is the browser shell (screens, HUD, touch controls, rendering, storage, sound), which makes one `createDuel()` per duel and calls its `tick(dt, input)` every frame. |
| `test/` | `smoke.cjs` (browser smoke test settings, see `tests/browser/`) and Node tests of `createDuel()`. Not copied to `docs/`. |
| `audio.js` | `window.WizAudio`: synthesised sounds (zap, wind, shield, lumi, hit, block, ko, bell, win, lose, trophy), adapted from `taekwondo/audio.js`. |
| `cover.svg` | Home-page card: Oli zapping a green-robe wizard in the arena (made from the game's drawings with a throwaway script). |
| `Assets.html` | Review page (its duel preview is the older prototype: the game is now the reference): playable duel preview (keyboard: ← → walk, ↑/Space jump, ↓ turn round, A/S/Z/X spells; spell buttons; health bars; "Enemy attacks" toggle to test blocking; enemy level picker; "Oli wins!"), Oli's poses, the 7 enemies, faces, spells, arena, trophy, level ladder. |
| `fonts/` | Fredoka (copied from taekwondo). |

## Asset notes

- Rig additions: pose key `wand` (wand angle relative to the front forearm, − = tip up); `armFront: 1` draws the near
  arm over the head (blinded: hand over the eyes); `skeleton().wandTip` = where spells start. Expression `blind`.
- Poses (`WizAssets.poses`): `stance`, `idle[3]`, `walkFwd[3]`, `walkBack[3]`, `windup`, `cast`, `shield`, `lumi`,
  `hurt`, `blind`, `ko`, `win`, `bow`, `jump` / `fall` / `land`. Turning round = animate `turn` 0 → 90, flip `facing`, 90 → 0 (seamless at the front view). Facing right; mirror with `opts.facing = -1`.
- Robe colours: `WizAssets.robes` (the golden robe and hat have white twinkles). The level-4 enemy's black robe has a
  grey lining so it doesn't look like Oli's.
