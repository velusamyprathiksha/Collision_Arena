import { APP_SCREEN, ARENA_CONFIG, GAME_STATUS } from './core/config.js';
import { GameLoop } from './core/gameLoop.js';
import { getLevelById } from './core/levels.js';
import { saveSettings } from './core/settings.js';
import { createInitialState } from './core/state.js';
import { Arena } from './engine/arena.js';
import { PhysicsWorld, stepPhysics } from './engine/physics.js';
import { Renderer } from './engine/renderer.js';
import { Entity, resetEntityIds } from './entities/entity.js';
import { Player } from './entities/player.js';
import { InputHandler } from './input/inputHandler.js';
import { HUD } from './ui/hud.js';
import { Menu } from './ui/menu.js';

const LEVEL_DISC_COUNTS = Object.freeze({
  'vector-drift': 5,
  'orbital-pulse': 7,
  'kinetic-core': 9,
  'hyper-nexus': 12,
});

/**
 * Generates decorative drifting nodes shown behind the main menu.
 * @param {number} width
 * @param {number} height
 * @param {string} accentColor
 */
function createAmbientNodes(width, height, accentColor) {
  const palette = [accentColor, '#38bdf8', '#818cf8', '#c084fc'];
  const count = 14;
  const nodes = [];

  for (let i = 0; i < count; i += 1) {
    const radius = 4 + (i % 4) * 3;
    const speed = 18 + (i % 5) * 9;
    const angle = (Math.PI * 2 * i) / count + 0.4;
    nodes.push({
      x: ((i * 137) % Math.max(width, 200)) * 0.9 + 20,
      y: ((i * 97) % Math.max(height, 200)) * 0.9 + 20,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius,
      mass: radius,
      color: palette[i % palette.length],
    });
  }

  return nodes;
}

/**
 * Spawns arena physics discs distributed safely around the player.
 * @param {ReturnType<Arena['getBounds']>} bounds
 * @param {ReturnType<typeof getLevelById>} level
 * @returns {Entity[]}
 */
function createArenaDiscs(bounds, level) {
  const count = LEVEL_DISC_COUNTS[level.id] ?? 6;
  const palette = [level.accent, '#818cf8', '#c084fc', '#f472b6', '#2dd4bf'];
  const orbitRx = Math.max(60, bounds.width * 0.34);
  const orbitRy = Math.max(50, bounds.height * 0.32);
  const discs = [];

  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + 0.3;
    const radius = 12 + (i % 3) * 5;
    const x = bounds.centerX + Math.cos(angle) * orbitRx;
    const y = bounds.centerY + Math.sin(angle) * orbitRy;
    const speed = (120 + (i % 4) * 35) * level.speedFactor;
    const velAngle = angle + Math.PI * 0.72 + (i % 2 === 0 ? 0.3 : -0.25);

    discs.push(
      new Entity({
        x: Math.min(bounds.right - radius - 4, Math.max(bounds.left + radius + 4, x)),
        y: Math.min(bounds.bottom - radius - 4, Math.max(bounds.top + radius + 4, y)),
        vx: Math.cos(velAngle) * speed,
        vy: Math.sin(velAngle) * speed,
        radius,
        restitution: 0.92,
        friction: 0.08,
        contactFriction: 0.28,
        angularVelocity: (i % 2 === 0 ? 1 : -1) * 1.4,
        color: palette[i % palette.length],
      })
    );
  }

  return discs;
}

/**
 * Application bootstrapper for Collision Arena.
 */
function initApp() {
  const appRoot = document.getElementById('arena-app');
  const canvas = /** @type {HTMLCanvasElement | null} */ (
    document.getElementById('arena-canvas')
  );
  const stage = document.getElementById('canvas-stage');

  if (!appRoot || !canvas || !stage) {
    throw new Error(
      'Required arena DOM elements (#arena-app, #arena-canvas, #canvas-stage) are missing.'
    );
  }

  let state = createInitialState();
  const physics = new PhysicsWorld();
  let ambientNodes = [];
  let ambientRafId = null;
  let lastAmbientTime = 0;
  let arenaTime = 0;
  let impactRings = [];
  const wallFlashes = { top: 0, right: 0, bottom: 0, left: 0 };

  const resetEffectsState = () => {
    wallFlashes.top = 0;
    wallFlashes.right = 0;
    wallFlashes.bottom = 0;
    wallFlashes.left = 0;
    impactRings = [];
    physics.reset();
  };

  const spawnImpactRing = (x, y, impactSpeed, color) => {
    if (state.settings.reducedEffects || impactSpeed < 55) return;
    if (impactRings.length >= 24) impactRings.shift();
    const strength = Math.min(1, impactSpeed / 320);
    impactRings.push({
      x,
      y,
      radius: 6,
      maxRadius: 18 + strength * 30,
      alpha: 0.45 + strength * 0.55,
      color,
    });
  };

  const populateArena = () => {
    const bounds = arena.getBounds();
    const level = getLevelById(state.selectedLevelId);
    const player = new Player({
      x: bounds.centerX,
      y: bounds.centerY,
      color: level.accent,
    });
    const discs = createArenaDiscs(bounds, level);
    state.player = player;
    state.entities = [player, ...discs];
  };

  const applyVisualSettings = (settings) => {
    document.documentElement.dataset.reducedEffects = String(
      Boolean(settings.reducedEffects)
    );
  };

  const renderFrame = () => {
    renderer.render(state, {
      ambientNodes: state.screen === APP_SCREEN.MENU ? ambientNodes : [],
      time: arenaTime,
      wallFlashes,
      impactRings,
    });
  };

  const arena = new Arena(canvas, stage, () => {
    if (state.screen === APP_SCREEN.MENU) {
      const level = getLevelById(state.selectedLevelId);
      const canvasBounds = arena.getCanvasBounds();
      ambientNodes = createAmbientNodes(
        canvasBounds.width,
        canvasBounds.height,
        level.accent
      );
    }
    renderFrame();
  });
  const renderer = new Renderer(canvas, arena);

  const stopAmbientLoop = () => {
    if (ambientRafId !== null) {
      cancelAnimationFrame(ambientRafId);
      ambientRafId = null;
    }
  };

  const startAmbientLoop = () => {
    stopAmbientLoop();
    if (state.screen !== APP_SCREEN.MENU) return;

    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (state.settings.reducedEffects || prefersReduced) {
      renderFrame();
      return;
    }

    lastAmbientTime = performance.now();
    const tickAmbient = (now) => {
      if (state.screen !== APP_SCREEN.MENU) {
        ambientRafId = null;
        return;
      }

      const dt = Math.min((now - lastAmbientTime) / 1000, 0.05);
      lastAmbientTime = now;
      stepPhysics(ambientNodes, arena.getCanvasBounds(), dt, {
        enableFriction: false,
        restitutionOverride: 1.0,
      });
      renderFrame();
      ambientRafId = requestAnimationFrame(tickAmbient);
    };

    ambientRafId = requestAnimationFrame(tickAmbient);
  };

  const loop = new GameLoop({
    onUpdate: (dt) => {
      arenaTime += dt;

      const decay = ARENA_CONFIG.wallFlashDecay * dt;
      wallFlashes.top = Math.max(0, wallFlashes.top - decay);
      wallFlashes.right = Math.max(0, wallFlashes.right - decay);
      wallFlashes.bottom = Math.max(0, wallFlashes.bottom - decay);
      wallFlashes.left = Math.max(0, wallFlashes.left - decay);

      // Animate & expire contact shockwave rings.
      for (let i = impactRings.length - 1; i >= 0; i -= 1) {
        const ring = impactRings[i];
        ring.radius += (ring.maxRadius - ring.radius) * Math.min(1, dt * 10);
        ring.alpha -= dt * 2.4;
        if (ring.alpha <= 0.02) {
          impactRings.splice(i, 1);
        }
      }

      const level = getLevelById(state.selectedLevelId);
      if (state.player) {
        const moveDir = input.getMovementVector();
        state.player.applyMovement(moveDir, dt, level.speedFactor);
      }

      const collisions = physics.step(state.entities, arena.getBounds(), dt, {
        onWallHit: (side, x, y, impactSpeed) => {
          const intensity = Math.min(1, Math.max(0.2, impactSpeed / 260));
          wallFlashes[side] = Math.max(wallFlashes[side], intensity);
          spawnImpactRing(x, y, impactSpeed, level.accent);
        },
        onCollision: (a, b, impactSpeed, x, y) => {
          const ringColor = a.isPlayer || b.isPlayer ? '#e0f2fe' : a.color;
          spawnImpactRing(x, y, impactSpeed, ringColor);
        },
      });

      if (state.player) {
        state.player.recordTrail(Boolean(state.settings.reducedEffects));
      }

      if (collisions > 0) {
        state.collisionCount += collisions;
        hud.update(state);
      }
    },
    onRender: renderFrame,
    onFps: (fps) => {
      state.fps = fps;
      hud.update(state);
    },
  });

  const enterArena = () => {
    stopAmbientLoop();
    resetEffectsState();
    resetEntityIds();
    arenaTime = 0;
    state.screen = APP_SCREEN.ARENA;
    state.status = GAME_STATUS.RUNNING;
    state.collisionCount = 0;
    appRoot.classList.remove('is-menu-open');
    menu.close();
    arena.resize();
    populateArena();
    hud.update(state);
    loop.start();
    renderFrame();
  };

  const openMenu = () => {
    loop.stop();
    resetEffectsState();
    state.screen = APP_SCREEN.MENU;
    state.status = GAME_STATUS.READY;
    appRoot.classList.add('is-menu-open');
    arena.resize();
    const level = getLevelById(state.selectedLevelId);
    const canvasBounds = arena.getCanvasBounds();
    ambientNodes = createAmbientNodes(
      canvasBounds.width,
      canvasBounds.height,
      level.accent
    );
    menu.syncState(state.selectedLevelId, state.settings);
    menu.open('home');
    hud.update(state);
    startAmbientLoop();
  };

  const toggleSimulation = () => {
    if (state.screen !== APP_SCREEN.ARENA) return;
    if (state.status === GAME_STATUS.RUNNING) {
      state.status = GAME_STATUS.PAUSED;
      loop.stop();
    } else {
      state.status = GAME_STATUS.RUNNING;
      physics.reset();
      loop.start();
    }
    hud.update(state);
    renderFrame();
  };

  const resetSimulation = () => {
    if (state.screen !== APP_SCREEN.ARENA) return;
    loop.stop();
    resetEntityIds();
    resetEffectsState();
    arenaTime = 0;
    state = createInitialState({
      screen: APP_SCREEN.ARENA,
      selectedLevelId: state.selectedLevelId,
      settings: state.settings,
    });
    populateArena();
    hud.update(state);
    renderFrame();
  };

  const hud = new HUD({
    onToggle: toggleSimulation,
    onReset: resetSimulation,
    onMenu: openMenu,
  });

  const menu = new Menu({
    onPlay: enterArena,
    onSelectLevel: (levelId) => {
      state.selectedLevelId = levelId;
      const level = getLevelById(levelId);
      const canvasBounds = arena.getCanvasBounds();
      ambientNodes = createAmbientNodes(
        canvasBounds.width,
        canvasBounds.height,
        level.accent
      );
      hud.update(state);
      renderFrame();
    },
    onSettingsChange: (nextSettings) => {
      state.settings = nextSettings;
      saveSettings(nextSettings);
      applyVisualSettings(nextSettings);
      if (state.screen === APP_SCREEN.MENU) {
        startAmbientLoop();
      } else {
        if (nextSettings.reducedEffects) impactRings = [];
        renderFrame();
      }
    },
  });

  const input = new InputHandler(canvas, {
    shouldHandleGameplayKeys: () => state.screen === APP_SCREEN.ARENA,
    onToggle: toggleSimulation,
    onReset: resetSimulation,
    onEscape: () => {
      if (state.screen === APP_SCREEN.MENU) {
        menu.handleEscape();
      } else {
        openMenu();
      }
    },
  });

  applyVisualSettings(state.settings);
  arena.init();
  hud.init();
  menu.init(state.selectedLevelId, state.settings);
  input.init();

  openMenu();
}

window.addEventListener('DOMContentLoaded', initApp);
