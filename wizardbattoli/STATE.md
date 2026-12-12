# Wizard Batt-Oli — working state

1-player vs CPU side-view wizard duel (like Taekwondo Master, but with spells). Oli is a wizard in a black robe
with a blue lining; he beats 7 enemy wizards one after the other (robe colour = level) and wins a golden fox trophy.

**Status (2026-12-12):** assets + review page (`Assets.html`) done, waiting for review. No game yet (no `index.html`,
so `build.sh` doesn't publish it). Checked in headless Chromium (review page, duel preview of every spell; no errors).

## The brief (from the designer)

- Oli: black and blue robe, black shirt and trousers. Enemies are dressed the same, robe colour by level:
  1 red, 2 green, 3 blue, 4 black, 5 orange, 6 brown, final golden.
- Spells (cast with the wand):
  - **Fulminatrix**: lightning, dark blue + bright yellow, **6 damage**, strikes fast (quick wind-up, instant bolt).
  - **Vortex**: tornado, grey + white, **8 damage**, slow: travels across the floor 30% slower than the first draft (392 px/s in the 1200-wide scene).
  - (Damages swapped and speeds set by family rule, 2026-12-12.)
  - **Defendo**: light blue shield when the enemy attacks: you only take 20% of the damage.
  - **Lumi**: dash of white light, 4 damage, enemy blind for 5 seconds.
- Arena: indoors, round; grey floor, short wall red / yellow / blue, spectators in green robes behind.
- Trophy: golden fox statue.

## Decisions so far (asked 2026-12-12)

- Robe: black with a blue lining / trim. Everyone wears a **pointy hat** in the robe colour (designer's choice).
- Title **Wizard Batt-Oli**, folder `wizardbattoli/`.
- Spectators: mostly green robes (~60%), the rest in bright colours; colourful hats, scarves and flags (Oli asked for more colour).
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
| `Assets.html` | Review page: playable duel preview (keyboard: ← → walk, ↑/Space jump, ↓ turn round, A/S/Z/X spells; spell buttons; health bars; "Enemy attacks" toggle to test blocking; enemy level picker; "Oli wins!"), Oli's poses, the 7 enemies, faces, spells, arena, trophy, level ladder. |
| `fonts/` | Fredoka (copied from taekwondo). |

## Asset notes

- Rig additions: pose key `wand` (wand angle relative to the front forearm, − = tip up); `armFront: 1` draws the near
  arm over the head (blinded: hand over the eyes); `skeleton().wandTip` = where spells start. Expression `blind`.
- Poses (`WizAssets.poses`): `stance`, `idle[3]`, `walkFwd[3]`, `walkBack[3]`, `windup`, `cast`, `shield`, `lumi`,
  `hurt`, `blind`, `ko`, `win`, `bow`, `jump` / `fall` / `land`. Turning round = animate `turn` 0 → 90, flip `facing`, 90 → 0 (seamless at the front view). Facing right; mirror with `opts.facing = -1`.
- Robe colours: `WizAssets.robes` (the golden robe and hat have white twinkles). The level-4 enemy's black robe has a
  grey lining so it doesn't look like Oli's.
