# The Great War · 1914
### A WW1-Themed Doom-Style Raycaster

A browser-based 3D raycaster built with vanilla JavaScript and HTML5 Canvas, set in the trenches of the Western Front. No build step, no dependencies — open `index.html` and play.

---

## Gameplay

Navigate a 24×24 WW1 trench map, hunt down 8 German soldiers, and make it out alive. Enemies patrol the trenches, alert nearby allies when they spot you, and close in to attack.

- **Kill all 8 enemies** → Victory
- **Run out of health** → Fallen in the trenches

---

## Controls

| Key / Input | Action |
|-------------|--------|
| `W A S D` | Move |
| `Mouse` | Look (click canvas to lock cursor) |
| `Left Click` / `Space` | Fire (hold for Tommy gun auto-fire) |
| `1` | Equip Lee-Enfield rifle |
| `2` | Equip Tommy gun |
| `G` | Throw grenade (3 second fuse) |
| `Q` / `E` | Rotate left / right |
| `M` | Toggle minimap |
| `R` | Restart |

---

## How to Run

```bash
git clone https://github.com/Daniel-afk/Doom-style-raycaster-
cd Doom-style-raycaster-
# Open index.html in your browser — no server needed
open index.html        # macOS
xdg-open index.html    # Linux
start index.html       # Windows
```

---

## Technical Overview

| Module | Description |
|--------|-------------|
| `src/raycaster.js` | DDA raycasting engine — per-column wall strips, fisheye correction, z-buffer |
| `src/map.js` | 24×24 grid map with mud, wood plank, sandbag, and barbed wire tiles |
| `src/textures.js` | Procedural 64×64 textures generated at startup (no external images) |
| `src/player.js` | Movement, pointer-lock mouse look, collision, dual-weapon system |
| `src/enemies.js` | Enemy FSM: patrol → chase → attack → dead, with line-of-sight checks |
| `src/grenades.js` | Grenade physics, 3s fuse, AoE explosion, world-space sprite rendering |
| `src/sprites.js` | Sprite depth-sorting and z-buffer-clipped billboard rendering |
| `src/hud.js` | Health bar, ammo, weapon sprites (rifle + Tommy gun), grenade counter |
| `src/audio.js` | Web Audio: rifle shot, Tommy fire, grenade throw, explosion, footsteps |
| `src/game.js` | Game loop, state machine (title / playing / dead / victory) |

### Engine Details
- **Algorithm:** Digital Differential Analysis (DDA), the same technique used in Wolfenstein 3D
- **Resolution:** 480×320 internal, displayed at 2× scale via CSS
- **Textures:** Fully procedural — seeded noise for mud, horizontal bands for wood planks, stacked ellipses for sandbags
- **Fog:** Linear distance darkening from 1.5 to ~14 units
- **Audio:** All sounds synthesised with Web Audio API oscillators and noise buffers — no audio files

### Map Layout
```
Allied trenches (top) ←→ No Man's Land (centre) ←→ German bunkers (bottom)

Tile types:
  0 = open trench floor
  1 = mud/earth wall
  2 = wooden plank wall
  3 = sandbag bunker wall
  4 = barbed wire (blocks movement, visible as sprite)
```

---

## WW1 Theme

| Element | Implementation |
|---------|---------------|
| **Palette** | Muddy browns, khaki, overcast grays |
| **Ceiling** | Dark gradient simulating an overcast Western Front sky |
| **Walls** | Three procedural textures: mud, wood duckboards, sandbags |
| **Weapon** | Lee-Enfield bolt-action silhouette with muzzle flash |
| **Enemies** | Stahlhelm-wearing soldier sprites with greatcoats |
| **Sound** | Sharp rifle crack + low thump; mud footsteps; wind ambience |
| **UI** | Sepia serif typography, stencil-style ammo counter |

---

## Screenshots

> Open `index.html` in your browser to see it in action.

---

## License

MIT
