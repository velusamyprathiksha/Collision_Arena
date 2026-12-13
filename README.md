# Collision Arena (G0414)

**Collision Arena (G0414)** is a tactical 2D HTML5 Canvas physics puzzle game built with Vanilla JavaScript (ES6+ modules), HTML5, and CSS3. Pilot an electric-cyan striker orb inside closed neon arenas, harness momentum transfer and surface friction, navigate static, moving, and shifting obstacles, and guide color-coded targets into their matching scoring zones before time expires.

Live Demo (GitHub Pages): [https://velusamyprathiksha.github.io/Collision_Arena/](https://velusamyprathiksha.github.io/Collision_Arena/)

---

## Objective

- Control the movable **Cyan Striker** inside a closed arena.
- Use impact angle, speed, and momentum transfer to push each numbered **Target (`T1`–`T5`)** into its matching glowing **Scoring Zone (`Z1`–`Z5`)**.
- Approach zones at a controlled speed—high-speed shots overshoot, while accurate, settled placements earn maximum accuracy bonuses.
- Complete all targets before the countdown timer reaches zero (and meet the target score requirement in the final arena).

---

## Technologies Used

- **HTML5** — Semantic screen architecture and `<canvas>` surface
- **CSS3** — Modular dark-navy neon arcade styling, responsive layouts, and reduced-motion accessibility
- **Vanilla JavaScript (ES6+)** — Native ES modules with clean separation across `core`, `physics`, `gameplay`, `ui`, `data`, and `utils`
- **HTML5 Canvas API** — 60 FPS rendering with particle effects, motion trails, and glowing scoring zones
- **Web Audio API** — Synthesized collision SFX and ambient background synth loop
- **LocalStorage API** — Persistent campaign progression, level unlocks, high scores, and settings
- **Node.js Test Runner (`node:test`)** — Automated unit & integration tests
- **GitHub Actions & GitHub Pages** — Automated static deployment from `main`

---

## Four Playable Levels

| Level | Arena Name | Difficulty | Targets | Time Limit | Mechanics & Challenge |
| --- | --- | --- | --- | --- | --- |
| **1** | **Training Arena** | Easy | 2 | 03:00 | Spacious rectangular arena, no moving obstacles, interactive 3-step tutorial guiding movement, collision, and scoring. |
| **2** | **Obstacle Arena** | Medium | 3 | 01:50 | Static barriers, narrow corridors, and strategic target placement requiring angled bank shots. |
| **3** | **Shifting Arena** | Medium-Hard | 4 | 01:35 | Oscillating moving barriers, shifting stage gates that open/close passages, and reduced countdown time. |
| **4** | **Ultimate Collision Arena** | Hard | 5 | 01:30 | Multiple moving obstacles, shifting corridor dividers, tighter zone capture tolerances, and a **3,750-point** score requirement. |

---

## Physics & Scoring Mechanics

### Physics Engine (`js/physics/`)
- **Sub-stepped Solver (`PhysicsEngine.js`)**: Runs 4 physics sub-steps per frame with iterative collision passes to prevent high-speed tunneling through walls or obstacles.
- **Collision Detection (`CollisionDetector.js`)**: Exact circle-to-circle and circle-to-rectangle contact manifolds with nearest-edge escape normals.
- **Collision Response (`CollisionResponse.js`)**: Positional separation plus mass-weighted impulse momentum transfer, including velocity transfer from moving/shifting obstacles.
- **Movement & Friction (`MovementSystem.js`)**: Delta-time (`dt`) integration, directional acceleration, passive deceleration, exponential friction damping, and `maxSpeed` clamping.
- **Arena Boundaries (`BoundarySystem.js`)**: Closed arena wall clamping and elastic restitution bounce.

### Scoring System (`js/gameplay/ScoreManager.js`)
- **Target Placement**: `+250` points awarded **once** per target (duplicate scoring prevented by target ID tracking).
- **Accuracy Bonus**: Up to `+150` points based on distance to the scoring zone center upon docking.
- **Completion Bonus**: `+500 × Level ID` upon securing all targets.
- **Timer Bonus**: `+15` points per remaining second on the countdown clock.

---

## Controls

| Input | Action |
| --- | --- |
| `W` / `Up Arrow` | Accelerate Up |
| `S` / `Down Arrow` | Accelerate Down |
| `A` / `Left Arrow` | Accelerate Left |
| `D` / `Right Arrow` | Accelerate Right |
| `R` | Quick Restart Level |
| `ESC` | Pause / Resume |
| **Mouse / Pointer** | Navigate menus, select levels, adjust settings |
| **Mobile Touch** | On-screen slideable directional D-pad, Restart & Pause buttons (page scrolling disabled during play) |

---

## Installation & Local Execution

Because the project uses native ES6 modules (`<script type="module">`), serve the directory over a local HTTP server rather than opening `index.html` via `file://`:

```bash
git clone https://github.com/velusamyprathiksha/Collision_Arena.git
cd Collision_Arena
```

Run using any static HTTP server (for example Python or Node):

```bash
# Option 1: Python
python -m http.server 8080

# Option 2: Node.js (npx)
npx serve .
```

Then open `http://localhost:8080` in your browser.

### Running Automated Tests

```bash
node --test tests/physics.test.js tests/levels.test.js
```

---

## Project Structure

```text
Collision_Arena/
├── index.html
├── README.md
├── LICENSE
├── .gitignore
├── css/
│   ├── style.css
│   ├── menu.css
│   ├── gameplay.css
│   ├── animations.css
│   └── responsive.css
├── js/
│   ├── main.js
│   ├── core/
│   │   ├── GameManager.js
│   │   ├── LevelManager.js
│   │   ├── InputManager.js
│   │   └── CanvasRenderer.js
│   ├── physics/
│   │   ├── PhysicsEngine.js
│   │   ├── CollisionDetector.js
│   │   ├── CollisionResponse.js
│   │   ├── MovementSystem.js
│   │   └── BoundarySystem.js
│   ├── gameplay/
│   │   ├── Player.js
│   │   ├── Target.js
│   │   ├── ScoringZone.js
│   │   ├── ObstacleManager.js
│   │   └── ScoreManager.js
│   ├── ui/
│   │   ├── MenuController.js
│   │   ├── HUDController.js
│   │   └── ModalController.js
│   ├── data/
│   │   └── levels.js
│   └── utils/
│       ├── helpers.js
│       ├── storage.js
│       └── audioManager.js
├── assets/
│   ├── icons/
│   │   └── favicon.svg
│   └── images/
│       └── arena-emblem.svg
├── tests/
│   ├── physics.test.js
│   └── levels.test.js
├── screenshots/
│   ├── 01-main-menu.png
│   ├── 02-level-select.png
│   ├── 03-level1-training.png
│   ├── 04-level2-obstacles.png
│   ├── 05-level3-shifting.png
│   ├── 06-level4-ultimate.png
│   └── 07-mobile-responsive.png
└── .github/
    └── workflows/
        └── deploy.yml
```

---

## Screenshots

### Main Menu & Level Selection
![Main Menu](./screenshots/01-main-menu.png)
![Level Selection](./screenshots/02-level-select.png)

### Four Playable Arenas
![Level 1 Training Arena](./screenshots/03-level1-training.png)
![Level 2 Obstacle Arena](./screenshots/04-level2-obstacles.png)
![Level 3 Shifting Arena](./screenshots/05-level3-shifting.png)
![Level 4 Ultimate Collision Arena](./screenshots/06-level4-ultimate.png)

### Responsive Mobile Layout
![Mobile Responsive Controls](./screenshots/07-mobile-responsive.png)

---

## Testing Results

- **Automated Test Suite (`node --test tests/physics.test.js tests/levels.test.js`)**: **12 / 12 tests passing** covering circle-circle & circle-rectangle collision detection, impulse momentum transfer, friction & velocity limits, arena boundary bounce, sub-stepped obstacle containment, all 4 level configurations, moving/shifting obstacle updates, controlled-speed zone capture, duplicate-score prevention, Level 4 score threshold validation, and LocalStorage persistence.
- **Headless Browser Verification**: Verified Loading -> Main Menu -> Instructions -> Settings -> Level Selection -> Levels 1–4, keyboard controls (`W/A/S/D`, `ESC`, `R`), mobile touch viewport (`390x844`), **0 console errors**, **0 uncaught exceptions**, and **0 failed asset/HTTP requests**.

---

## Deployment Instructions (GitHub Pages)

This repository includes `.github/workflows/deploy.yml` to automatically deploy the root static site to GitHub Pages whenever commits are pushed to `main`:

1. Ensure GitHub Pages is configured in **Repository Settings -> Pages -> Source: GitHub Actions**.
2. Push changes to `main`.
3. GitHub Actions uploads the site artifact and deploys to `https://velusamyprathiksha.github.io/Collision_Arena/`.

---

## Future Improvements

- Replay ghost trail and move-count efficiency medals per level.
- Custom sandbox level editor with shareable JSON level codes.
- Gamepad API controller support alongside keyboard and touch controls.
