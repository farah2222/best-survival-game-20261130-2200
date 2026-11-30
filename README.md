# Emberfall Wilds

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/farah2222/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/farah2222/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**Emberfall Wilds** is an original 2D survival game that runs entirely offline in a desktop browser. You are the last ember-keeper of a wild valley: gather wood, stone and berries by day, build a campfire before dusk, and survive the shadow wolves that hunt at night — including the Ember Alpha, which comes for you from the third night on.

## How it plays

- **Gather** — chop pine and ember-oak trees for wood, mine boulders for stone, pick berry bushes for food. Every swing pays out instantly with a popup and a sound.
- **Survive the cycle** — one day lasts 150 seconds. Days are for gathering; at dusk the light falls and the pack comes out. Hunger drains over time, and starving drains health.
- **Craft** — press `C` for the workbench: campfire (heals you nearby, cooks meat, keeps wolves back), wooden spear (longer reach, 22 damage), torch (a wide pool of light), bramble wall (wolves must walk around it — or chew through it), berry bandage (+30 HP).
- **Fight** — wolves chase you, glow-eyed in the dark, and attack up close. Slain wolves drop raw meat, which you cook at a campfire into filling meals.
- **Progress** — days survived, wolves slain, items crafted and resources gathered all feed your score. A new dawn regrows some of the trees and bushes you felled.

## Feel

Screen shake on hits, floating damage numbers, pickup sparkles, campfire embers, drifting leaves and rain, fireflies and twinkling stars at night, a day/night lighting system with warm pools of firelight, and a quiet generative music loop — all sound is synthesized live with WebAudio, no audio files.

## Controls

| Input | Action |
| --- | --- |
| WASD / Arrow keys | Move |
| Click / Space | Gather & fight (hold to keep swinging) |
| E | Cook raw meat at a campfire |
| C | Open / close crafting |
| 1 / 2 / 3 | Eat berries / eat cooked meat / use bandage |
| 4 | Light or stow the torch |
| P / Esc | Pause |
| M | Mute |
| R | Restart after game over |

## How to run it

No build step, no network. Serve `game/` with any static server and open it in desktop Chrome:

```sh
cd game
python3 -m http.server 8080
```

Then open http://localhost:8080 — click to begin.

## Layout

- `game/index.html` — the page; `game/src/style.css` — page chrome
- `game/src/main.js` — boot, game loop, camera, state machine
- `game/src/world.js` — terrain, trees, rocks, bushes, pond
- `game/src/daynight.js` — day/night cycle, lighting, stars
- `game/src/player.js` — movement, health, hunger, eating
- `game/src/enemies.js` — shadow wolves and the Ember Alpha
- `game/src/gather.js` — resource payouts
- `game/src/crafting.js` — recipes, structures, workbench menu
- `game/src/hud.js` — health/hunger bars, day clock, hotbar, menus
- `game/src/audio.js` — synthesized WebAudio SFX and music
- `game/src/particles.js` — sparks, embers, leaves, rain, fireflies
- `game/src/input.js` — keyboard and mouse
- `game/src/util.js` — small shared helpers
- `main.ts` — the entry program (copies `game/` + `screenshots/` to the output directory and writes `dossier.json`)
- `screenshots/` — real renders of the game running in Chromium

<sub>Entered on [make.fun](https://make.fun/?ref=03swhpzc&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
