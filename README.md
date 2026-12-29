# Emergency Drone

A single-screen 2D emergency rescue game built from scratch using **HTML**, **CSS**, **JavaScript**, and **HTML5 Canvas** (no external assets or frameworks).

## How to Play
Open `index.html` in any modern web browser and click **Launch Mission**.

1. **Fly** through hazardous skies to locate stranded civilians waving beneath amber **SOS** beacons.
2. **Scan** them by flying within your drone's radar detection circle (`SCAN_RADIUS = 135`). Detected survivors lock on with emerald brackets and award **`+50`** points.
3. **Winch** them aboard by hovering closely over a **`FOUND`** survivor until the circular/bar rescue progress fills to `100%` (**`+100`** points).
4. **Deliver** each survivor to the green **`H BASE`** helipad to complete their rescue (**`+250`** points, **`+8%`** hull repair), recharge your battery, and advance the mission progress bar.
5. **Avoid Hazards**: Wind gusts, timed fire vents, live power lines, patrol drones, and falling debris damage your hull.
6. **Beat the Timer**: Rescue every survivor before the level countdown hits `00:00`.

## Controls
| Key | Action |
| :--- | :--- |
| `WASD` / `Arrow Keys` | Fly the drone |
| `Space` / `Shift` | Turbo boost (uses battery) |
| `R` | Restart current level |
| `P` / `Esc` | Pause / Resume |
| HUD **🔊** | Toggle synthesized sound effects |
| HUD **↻** | Restart current level |
| HUD **⏸** | Pause game |

## Levels
| Level | Sector | Survivors | Hazards & Environment | Time Limit |
| :--- | :--- | :---: | :--- | :---: |
| **1** | Rooftop Evac *(Tutorial)* | 3 | Guided 4-step tutorial, calm dusk skies | `01:00` |
| **2** | Crosswind Canyon | 4 | Moderate wind, 2 alternating fire vents, 1 wire, 1 patrol | `01:20` |
| **3** | Night Blackout | 5 | Darkness with drone spotlight, 3 wires, 1 fire vent, 1 patrol | `01:45` |
| **4** | Blazing High-Rise | 6 | Skybridge ledges, 4 fire vents, 1 wire, 2 patrols | `01:55` |
| **5** | Stormfront Harbour | 6 | Rain & lightning, 3 fire vents, 3 wires, 2 patrols, light debris | `02:10` |
| **6** | Megaquake Rescue *(Bonus)* | 6 | Falling debris, 4 fire vents, 2 wires, 2 patrols | `02:00` |

## Scoring
- **Locate Survivor (`FOUND!`)**: `+50`
- **Winch Aboard (`WINCHED!`)**: `+100`
- **Deliver to Base (`DELIVERED!`)**: `+250`
- **Level Clear Bonuses**: Remaining hull (`hull × 5`) + time bonus based on sector par time
- **Star Ratings**: 1–3 stars saved locally in `localStorage`

## Win & Lose States
- **Sector Complete**: All survivors delivered to `H BASE` — shows stars, time, hull, total score, and auto-advances after 3 seconds.
- **Victory**: All sectors cleared — displays total score and replay options.
- **Mission Failed / Drone Down**: Triggered if the countdown timer expires, hull reaches `0%`, or battery depletes.

## Project Files
- `index.html` — Game shell, HUD, canvas, and screen overlays.
- `style.css` — Responsive layout, start screen, HUD meters, and animations.
- `game.js` — Physics, radar scanner, timed winch rescue, levels, collisions, Web Audio SFX, and rendering.
