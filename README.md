[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/3578689709-droid/granite-and-ice-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/3578689709-droid/granite-and-ice-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

# GRANITE & ICE — Championship Curling

An original, offline-ready desktop browser curling game featuring realistic 2D curl and sweeping physics, momentum-based granite collisions, an adaptive simulation-backed AI opponent, procedural ice textures and 3D-shaded stones, and synthesized WebAudio sound effects with zero external dependencies.

## Features

- **Authentic Top-Down Sheet & Visuals**: Pre-baked pebbled ice texture, stadium overhead lighting, under-ice Olympic cobalt-blue / white / crimson-red House rings, official hog / tee / back / center lines, rubber delivery hacks, and 3D-shaded speckled granite stones with rotating handles and soft shadows.
- **Physics & Sweeping**: Sub-stepped 2D sliding friction with low-speed ice bite, velocity-dependent lateral curl (In-Turn CW & Out-Turn CCW), dynamic broom sweeping that lowers ice friction by 24% and straightens curl by 45% while leaving shimmering swept frost trails and ice particles, and semi-elastic stone-to-stone collisions with momentum & tangential roll transfer.
- **Full Curling Rules**: Alternating turns, hog-line / back-line / sideboard out-of-play enforcement, real-time Shot Rock measurement & scoring highlights, official Hammer (last-rock advantage) rotation including Blank End retention, configurable multi-end matches (4 / 6 / 8 ends; 4 / 6 / 8 stones per team), and sudden-death Extra Ends on ties.
- **Adaptive AI & Local 2P**: Play **1P vs AI** across *Casual*, *Club Pro*, and *Olympic* difficulties—where the AI evaluates draw, guard, and takeout candidates via physics rollouts and dynamically sweeps short draws—or play **2P Local** pass-and-play.
- **Procedural WebAudio SFX**: Velocity-modulated granite glide rumble, rhythmic broom brushing, impact-scaled granite clacks, end score chimes, and victory fanfare with instant mute toggle (`M`).
- **100% Static & Offline**: No build toolchain, no network requests, no external CDN fonts or audio assets. Works directly via `file://` or any static HTTP server.

## Quick Start

### 1. Generate `game/` (Node 22+)
```bash
node main.ts
```
This writes the complete static game bundle into `game/` and ensures `screenshots/` exists.

### 2. Play in a Desktop Browser
Open `game/index.html` directly in Chrome, Edge, Firefox, or Safari, or serve `game/` with any local static file server.

## Controls

| Action | Mouse | Keyboard |
|---|---|---|
| Aim direction & weight | Move cursor over ice sheet | `↑`/`↓` or `W`/`S` (angle), `←`/`→` or `A`/`D` (weight) |
| Switch Curl (CW / CCW) | Right-Click, Scroll Wheel, or bottom HUD toggle | `Q` (CCW Out-Turn) / `E` (CW In-Turn) |
| Deliver Stone | Left-Click (or press, fine-tune, release) | `Space` or `Enter` |
| Sweep Ice (past near hog line) | Hold Left Mouse Button | Hold `Space` (or `W` / `↑`) |
| Mute / Unmute Audio | Top-right speaker button | `M` |
| Rules & Controls Help | Top-right `?` button | `H` or `?` |
| Pause Menu | Top-right pause button | `P` or `Esc` |

## Project Structure

```text
.
├── main.ts            # Node 22+ TypeScript generator that writes game/
├── game/
│   ├── index.html     # Broadcast HUD, canvas viewport, and overlays
│   ├── style.css      # Arena glassmorphic UI styling
│   ├── config.js      # Rink geometry, physics constants, and presets
│   ├── audio.js       # Procedural WebAudio sound synthesizer
│   ├── physics.js     # Sub-stepped 2D curling physics & house evaluation
│   ├── ai.js          # Physics-rollout curling AI opponent
│   ├── renderer.js    # Canvas 2D ice sheet, sweep trails, broom & 3D stones
│   └── game.js        # Match flow, Hammer rules, input & HUD controller
├── screenshots/       # Empty directory reserved for user screenshots
├── README.md
├── LICENSE            # MIT License
└── codex-report.md    # Delivery & verification report
```

## License

MIT — see [LICENSE](./LICENSE).
