import { APP_SCREEN, ARENA_CONFIG, GAME_STATUS } from './core/config.js';
import { GameLoop } from './core/gameLoop.js';
import { getLevelById } from './core/levels.js';
import { saveSettings } from './core/settings.js';
import { createInitialState } from './core/state.js';
import { Arena } from './engine/arena.js';
import { stepPhysics } from './engine/physics.js';
import { Renderer } from './engine/renderer.js';
import { resetEntityIds } from './entities/entity.js';
import { Player } from './entities/player.js';
import { InputHandler } from './input/inputHandler.js';
import { HUD } from './ui/hud.js';
import { Menu } from './ui/menu.js';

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
  let ambientNodes = [];
  let ambientRafId = null;
  let lastAmbientTime = 0;
  let arenaTime = 0;
  const wallFlashes = { top: 0, right: 0, bottom: 0, left: 0 };

  const resetWallFlashes = () => {
    wallFlashes.top = 0;
    wallFlashes.right = 0;
    wallFlashes.bottom = 0;
    wallFlashes.left = 0;
  };

  const spawnPlayer = () => {
    const bounds = arena.getBounds();
    const level = getLevelById(state.selectedLevelId);
    const player = new Player({
      x: bounds.centerX,
      y: bounds.centerY,
      color: level.accent,
    });
    state.player = player;
    state.entities = [player];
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
      stepPhysics(ambientNodes, arena.getCanvasBounds(), dt);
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

      if (state.player) {
        const level = getLevelById(state.selectedLevelId);
        const moveDir = input.getMovementVector();
        state.player.applyMovement(moveDir, dt, level.speedFactor);
      }

      const collisions = stepPhysics(state.entities, arena.getBounds(), dt, {
        onWallHit: (side) => {
          wallFlashes[side] = 1;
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
    resetWallFlashes();
    resetEntityIds();
    arenaTime = 0;
    state.screen = APP_SCREEN.ARENA;
    state.status = GAME_STATUS.RUNNING;
    state.collisionCount = 0;
    appRoot.classList.remove('is-menu-open');
    menu.close();
    arena.resize();
    spawnPlayer();
    hud.update(state);
    loop.start();
    renderFrame();
  };

  const openMenu = () => {
    loop.stop();
    resetWallFlashes();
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
      loop.start();
    }
    hud.update(state);
    renderFrame();
  };

  const resetSimulation = () => {
    if (state.screen !== APP_SCREEN.ARENA) return;
    loop.stop();
    resetEntityIds();
    resetWallFlashes();
    arenaTime = 0;
    state = createInitialState({
      screen: APP_SCREEN.ARENA,
      selectedLevelId: state.selectedLevelId,
      settings: state.settings,
    });
    spawnPlayer();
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
