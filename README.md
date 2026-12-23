# lantern-bay-gp

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/eager-gecko-93-8975/lantern-bay-gp/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/eager-gecko-93-8975/lantern-bay-gp/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

Lantern Bay GP is a complete, original kart racer: a pseudo-3D
behind-the-kart sprint around a sunset coastal circuit — gradient sky,
sea glitter, cliffs, palms, glowing lanterns, grandstands, and a
checkered finish gantry carrying the title banner. Eight karts, three
laps, item boxes, coins, drifting, and a signed dirt shortcut through
the big right-hander. Built for the make.fun bounty "Make the best
kart racer game".

## Run it

```sh
# play: open game/index.html in a desktop browser (offline, no build step)
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # Node 22+: writes out/game, out/screenshots, out/dossier.json
```

## How to play

You launch from the back of the grid against seven rivals (Momo, Kite,
Pesto, Vega, Bram, Suki, Noor) over 3 laps. The circuit climbs off the
bay, dives through a lighthouse hairpin, flicks through an S-curve,
crests a hill over the sea, and sweeps home past the grandstands.
Watch for the **SHORTCUT →** sign on the big right-hander: the dirt
cut under the lantern arch is genuinely shorter and faster, but bumpy
enough to fight your steering. Grass slows you down and rattles the
kart; drifting through a bend and releasing charges a mini-boost.
The HUD shows lap, race time, best lap, position, a live minimap with
every kart as a dot, your held item, coins, and a speedometer.

| Control | Action |
| --- | --- |
| `W A S D` / arrows | Drive |
| Hold mouse | Steer toward the pointer (and accelerate) |
| `Shift` + steer | Drift; release for a mini-boost |
| `Space` | Use item |
| `P` | Pause |
| `M` | Mute |
| `R` | Restart |
| `Enter` | Skip countdown / race again |

## Items & systems

- **Chili Boost** — flame-trailed top speed with speed lines.
- **Bubble Shield** — a visible bubble that blocks one hit; bump a
  rival while shielded and *they* spin instead.
- **Ink Splat** — a homing shot at the rival ahead; a hit covers them
  in ink and spins them once (their shield can block it).
- **Coin Magnet** — vacuums nearby coins in; coins give a small speed
  nudge.
- Item boxes respawn and favour karts further back, so comebacks are
  always on. AI rivals brake for bends, hold racing lines, fire their
  own boosts and shields, bump for position, and rubber-band gently
  so the pack stays a race. Countdown start, lap/best-lap timing,
  confetti finish, and a results podium with full standings.

## Tech notes

- **Zero network requests, zero dependencies.** Canvas 2D vector art
  (segmented pseudo-3D road with curves and hills, detailed rear-view
  karts, parallax sunset backdrop) and WebAudio-synthesised engine,
  countdown, pickups and fanfare after first input. No external fonts
  or images — it plays identically offline from `file://`.
- Source is split into classic scripts under `game/src/`, one clear
  job each: `track.js` (circuit, shortcut, minimap outline),
  `karts.js` (grid + rival AI), `items.js` (item boxes and effects),
  `render-road.js` (backdrop + road projection), `render-sprites.js`
  (karts, scenery, gantry), `hud.js` (HUD, minimap, podium),
  `race.js` (state machine and driving model), `input.js`,
  `audio.js`, and `main.js` (boot + fixed-step loop). Plain
  `<script src>` tags, no modules, so `file://` just works.
- `main.ts` runs directly under Node 22 type-stripping and writes
  `game/`, `screenshots/` and `dossier.json` (via `buildDossier` from
  `vendor/makefun-game.ts`) to `$MAKEFUN_OUTPUT_DIR` or `/output`.
- A small `window.__race` test hook exposes race state and can stage
  genuine race moments (grid launch, chili boost, shortcut drift,
  finish) for the automated acceptance pass and screenshots; it does
  not affect play.

## Screenshots

`screenshots/` holds four real 1280×800 renders captured with
Playwright: the grid launch under the gantry, a chili-boost chase,
drifting toward the signed shortcut with shield up, and the lap-3
confetti finish in 1st.

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=nv4htddw&utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
