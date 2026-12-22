# lantern-bay-gp

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/eager-gecko-93-8975/lantern-bay-gp/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/eager-gecko-93-8975/lantern-bay-gp/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

Lantern Bay GP is a complete, original kart racer in a single static file:
eight karts on a sunset coastal circuit, the whole track on screen at once —
starting grid, glowing item crates, coin lines, a lap counter, live
standings, and a checkered finish line under a grandstand. Built for the
make.fun bounty "Make the best kart racer game".

## Run it

```sh
# play: open game/index.html in a desktop browser (offline, no build step)
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # Node 22+: writes out/game, out/screenshots, out/dossier.json
```

## How to play

You start on pole against seven rivals (Momo, Kite, Pesto, Vega, Bram, Suki,
Noor) over 3 laps. The circuit is a closed Catmull-Rom spline — a fast bottom
straight past the grandstand, a hairpin by the lighthouse, an S-curve around
the infield lake, and a sweeping top straight. Grass and sand slow you down;
the racing line does not.

| Control | Action |
| --- | --- |
| `W A S D` / arrows | Drive |
| Hold mouse | Steer toward the pointer (and accelerate) |
| `Shift` | Drift through corners |
| `Space` | Use item |
| `P` | Pause |
| `M` | Mute |
| `R` | Restart |
| `Enter` | Start / race again |

## Items & systems

- **🌶️ Chili Boost** — two seconds of flame-trailed top speed.
- **🫧 Bubble Shield** — blocks one ink puddle.
- **🦑 Ink Puddle** — dropped behind you; whoever hits it spins out.
- **🧲 Coin Magnet** — pulls nearby coins in; coins give a small speed nudge.
- Item crates respawn, better items go to karts further back, AI rivals
  brake for bends, pick up and use items, bump for position, and rubber-band
  gently so the pack stays a race. Wrong-way warning, lap/best-lap timing,
  countdown start, confetti finish with final position.

## Tech notes

- **Single file, zero network requests.** Canvas 2D art (pre-rendered sunset
  scenery: bay, lighthouse, lanterns, grandstand crowd, infield lake with
  flamingos), DOM HUD, WebAudio-synthesised engine, countdown, pickups and
  fanfare after first input.
- No runtime dependencies, no CDN, no external fonts or images — it plays
  identically offline from `file://`.
- `main.ts` runs directly under Node 22 type-stripping, refuses to build if
  the game ever gains a network call, and writes `game/`, `screenshots/` and
  `dossier.json` (via `buildDossier` from `vendor/makefun-game.ts`) to
  `$MAKEFUN_OUTPUT_DIR` or `/output`.
- A small `window.__kart` test hook exposes state for the automated
  acceptance pass; it does not affect play.

## Screenshots

`screenshots/` holds four real 1280×800 renders captured with Playwright:
the starting grid, a chili-boost chase, the final-lap pack, and the
confetti finish.

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=nv4htddw&utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
