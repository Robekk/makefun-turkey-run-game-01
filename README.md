# The Pardon Run — a turkey escape game

[![Bounty](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![Rank](https://make.fun/badge/turkey-run-game-01/Robekk/makefun-turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![Reward](https://make.fun/badge/turkey-run-game-01/Robekk/makefun-turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

An entry for make.fun's [Make the best turkey escape game](https://make.fun/bounty/turkey-run-game-01) bounty.

## The game

Thanksgiving Eve at Harvest Moon Farm. You are **Reginald**, the farm's finest
turkey — and tonight you're on the menu. The farmer and Biscuit the dog patrol
the farm with visible eyesight cones. Sneak, crouch, hide in the bushes and the
corn, and gather the **3 golden Pardon Feathers**. With all three, the Freedom
Gate in the north fence swings open. Get caught and it's over — and mind the
kitchen yard: the brick oven's glow is lethal, and the great carving knives
slam down on their chopping blocks on a timer.

A 3D stealth-escape game in the browser: patrol / investigate / chase AI with
suspicion meters, hearing (sprinting is loud), stamina, a score that rewards
distance, feathers and clean getaways, and a farm that gets faster every time
you take a feather.

## How to play

Serve the folder and open `game/index.html` in desktop Chrome — or just open
the file. No build step, no network: everything (including the Three.js
library) is vendored under `game/`.

- **WASD / arrows** — run · **hold the mouse** — run toward the pointer
- **Drag the mouse** — swing the camera (left/right and up/down) · **mouse wheel** — zoom · **Q / E** — turn the camera; it eases back behind Reginald after a few seconds hands-off
- **SHIFT** — sprint (fast, but the dog hears it) · **C** — crouch
- Bushes and tall corn hide you; yellow cones are eyesight, red means run
- Score: +250 a feather, points for distance, +50 for losing a chase, +500 for escaping

Touch controls (virtual stick + buttons) appear on touch screens.

## Layout

- `main.ts` — the entry program: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` with the vendored library
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `game/index.html` — the page: canvas, HUD, title / caught / freedom screens
- `game/src/world.js` — Harvest Moon Farm: fences, barn, farmhouse, corn,
  the Freedom Gate, the feathers, the oven and the carving knives
- `game/src/actors.js` — Reginald, the farmer and Biscuit, built from
  primitives with procedural animation
- `game/src/enemies.js` — patrol / investigate / chase AI, vision cones,
  suspicion and hearing
- `game/src/input.js` — keyboard, mouse and touch input
- `game/src/hud.js` — feathers, score, clock, alert and stamina display
- `game/src/audio.js` — all-synthesised WebAudio: gobbles, stings, fanfares
- `game/src/main.js` — the game loop and state machine
- `screenshots/` — real renders of the game: the chase, the title screen,
  the kitchen hazards, and the freedom ending

## License

MIT — see `LICENSE`. Three.js (in `game/vendor/`) is MIT, © its authors.
