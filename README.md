[![turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Tianchen0012/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Tianchen0012/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

# Turkey's Great Escape

A side-scrolling escape runner: a turkey flees the farmer across three
stages — **The Farmyard → The Kitchen → The Forest Edge** — jumping fences,
hay bales and ovens, ducking swinging carving knives, and grabbing corn
(+10) and golden corn (+50). Escape at 1500 m for a +500 bonus. Three lives,
a farmer-gap meter (stumbles let him close in), progressive speed, and an
escape-or-caught ending with restart.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server — `node serve.ts`, then http://localhost:8080). No network, no build
step, no libraries — plain vanilla JS + canvas 2D, all art drawn in code,
all sound synthesised live in WebAudio.

| Control | Action |
| --- | --- |
| Space / ↑ / W or click | Jump |
| ↓ / S | Duck (dodge the carving knives) |
| P | Pause |
| M | Mute |
| R | Restart after caught / escaped |
| Mouse / touch | On-screen buttons work too |

HUD shows score, distance, best, stage + escape progress bar, hearts and
the farmer meter. Title screen runs a live demo behind the panel.

## Files

- `game/index.html` — the page
- `game/src/main.js` — boot / game loop
- `game/src/world.js` — simulation (obstacles, farmer, pickups, stages)
- `game/src/render.js` — all art, HUD, title / end screens
- `game/src/config.js` — tuning / palette
- `game/src/random.js` — seeded RNG
- `game/src/audio.js` — synthesised sounds (gobble, jump, pickup, hit, fanfare)
- `game/src/input.js` — keyboard / mouse / touch
- `game/src/shots.js` — screenshot staging + autopilot
- `screenshots/` — 4 real renders (title, farmyard run, kitchen stage, caught end screen)
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `serve.ts` — tiny static server for local use (`node serve.ts`)

All art, names and sounds are original.
