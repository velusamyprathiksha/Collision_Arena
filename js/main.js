import { APP_SCREEN, ARENA_CONFIG, GAME_STATUS } from './core/config.js';
import { SoundEngine } from './audio/soundEngine.js';
import { GameLoop } from './core/gameLoop.js';
import { getLevelById, getNextLevel, markLevelCompleted } from './core/levels.js';
import { ScoringSystem } from './core/scoring.js';
import { saveSettings } from './core/settings.js';
import { createInitialState, isLevelComplete } from './core/state.js';
import { Arena } from './engine/arena.js';
import { PhysicsWorld, stepPhysics } from './engine/physics.js';
import { Renderer } from './engine/renderer.js';
import { resetEntityIds } from './entities/entity.js';
import { createGoalZonesForLevel, updateGoalZones } from './entities/goalZone.js';
import { createObstaclesForLevel } from './entities/obstacle.js';
import { Player } from './entities/player.js';
import { createTargetsForLevel } from './entities/target.js';
import { InputHandler } from './input/inputHandler.js';
import { HUD } from './ui/hud.js';
import { Menu } from './ui/menu.js';
import { StateOverlay } from './ui/stateOverlay.js';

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

  const scoring = new ScoringSystem();
  const sound = new SoundEngine();
  let state = createInitialState({ bestScore: scoring.bestScore });
  sound.applySettings(state.settings);
  const physics = new PhysicsWorld();
  let ambientNodes = [];
  let ambientRafId = null;
  let lastAmbientTime = 0;
  let arenaTime = 0;
  let impactRings = [];
  let particles = [];
  let scorePopups = [];
  const wallFlashes = { top: 0, right: 0, bottom: 0, left: 0 };

  const resetEffectsState = () => {
    wallFlashes.top = 0;
    wallFlashes.right = 0;
    wallFlashes.bottom = 0;
    wallFlashes.left = 0;
    impactRings = [];
    particles = [];
    scorePopups = [];
    physics.reset();
  };

  const spawnParticles = (x, y, color, count = 8, baseSpeed = 140) => {
    if (state.settings.reducedEffects) return;
    for (let i = 0; i < count; i += 1) {
      if (particles.length >= 90) particles.shift();
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.55;
      const speed = baseSpeed * (0.55 + Math.random() * 0.75);
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 2 + Math.random() * 2.2,
        alpha: 0.95,
        color,
      });
    }
  };

  const spawnScorePopup = (x, y, text, color, subtext = '') => {
    if (scorePopups.length >= 16) scorePopups.shift();
    scorePopups.push({
      x,
      y,
      text,
      subtext,
      color,
      alpha: 1,
    });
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
    const isBeginnerLevel = level.id === 'vector-drift';
    const playerStartX = isBeginnerLevel
      ? Math.max(bounds.left + 68, bounds.left + bounds.width * 0.22)
      : bounds.centerX;
    const player = new Player({
      x: playerStartX,
      y: bounds.centerY,
      color: level.accent,
    });
    if (isBeginnerLevel) {
      player.facingAngle = 0;
    }
    const targets = createTargetsForLevel(bounds, level.id, player);
    const obstacles = createObstaclesForLevel(bounds, level.id, level.accent);
    const goalZones = createGoalZonesForLevel(bounds, targets, player, level.accent);
    state.player = player;
    state.targets = targets;
    state.obstacles = obstacles;
    state.goalZones = goalZones;
    state.goalsPlaced = 0;
    state.entities = [player, ...obstacles, ...targets];
  };

  const clampEntitiesToBounds = () => {
    const bounds = arena.getBounds();
    for (const entity of state.entities) {
      entity.x = Math.min(
        bounds.right - entity.radius,
        Math.max(bounds.left + entity.radius, entity.x)
      );
      entity.y = Math.min(
        bounds.bottom - entity.radius,
        Math.max(bounds.top + entity.radius, entity.y)
      );
    }
    for (const zone of state.goalZones) {
      zone.x = Math.min(
        bounds.right - zone.radius - 6,
        Math.max(bounds.left + zone.radius + 6, zone.x)
      );
      zone.y = Math.min(
        bounds.bottom - zone.radius - 6,
        Math.max(bounds.top + zone.radius + 6, zone.y)
      );
    }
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
      particles,
      scorePopups,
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
    } else {
      clampEntitiesToBounds();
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

      // Animate & expire collision particles.
      const particleDrag = Math.exp(-4.2 * dt);
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= particleDrag;
        p.vy *= particleDrag;
        p.radius *= 1 - Math.min(0.5, dt * 1.4);
        p.alpha -= dt * 2.1;
        if (p.alpha <= 0.03 || p.radius <= 0.5) {
          particles.splice(i, 1);
        }
      }

      // Animate & expire floating score popups.
      for (let i = scorePopups.length - 1; i >= 0; i -= 1) {
        const popup = scorePopups[i];
        popup.y -= dt * 36;
        popup.alpha -= dt * 0.9;
        if (popup.alpha <= 0.02) {
          scorePopups.splice(i, 1);
        }
      }

      const prevCombo = state.combo;
      scoring.update(dt);
      let hudDirty = false;
      if (scoring.combo !== prevCombo) {
        state.combo = scoring.combo;
        hudDirty = true;
      }

      if (!state.roundComplete && state.status === GAME_STATUS.PLAYING) {
        const prevSec = Math.ceil(state.timeRemaining);
        state.elapsedTime += dt;
        state.timeRemaining = Math.max(0, state.timeLimit - state.elapsedTime);
        if (Math.ceil(state.timeRemaining) !== prevSec) {
          hudDirty = true;
        }
      }

      const level = getLevelById(state.selectedLevelId);
      if (state.player) {
        const moveDir = input.getMovementVector();
        state.player.applyMovement(moveDir, dt, level.speedFactor);
      }

      for (const obstacle of state.obstacles) {
        obstacle.update?.(dt);
      }

      for (const target of state.targets) {
        target.update(dt);
      }

      const collisions = physics.step(state.entities, arena.getBounds(), dt, {
        onWallHit: (side, x, y, impactSpeed) => {
          const intensity = Math.min(1, Math.max(0.2, impactSpeed / 260));
          wallFlashes[side] = Math.max(wallFlashes[side], intensity);
          spawnImpactRing(x, y, impactSpeed, level.accent);
          if (impactSpeed > 65) {
            spawnParticles(x, y, level.accent, 6, Math.min(180, impactSpeed * 0.55));
          }
          sound.playWallHit(impactSpeed);
        },
        onCollision: (a, b, impactSpeed, x, y) => {
          if (a.isPlayer && b.isTarget) {
            b.markPushed(0.45);
          } else if (b.isPlayer && a.isTarget) {
            a.markPushed(0.45);
          } else if (a.isTarget && b.isTarget) {
            if (a.pushedTimer > 0) b.markPushed(0.3);
            if (b.pushedTimer > 0) a.markPushed(0.3);
          }

          const ringColor = a.isPlayer || b.isPlayer ? '#e0f2fe' : a.color;
          spawnImpactRing(x, y, impactSpeed, ringColor);
          if (impactSpeed > 50) {
            spawnParticles(x, y, ringColor, 9, Math.min(220, impactSpeed * 0.65));
          }
          sound.playCollision(impactSpeed, Boolean(a.isPlayer || b.isPlayer));
        },
      });

      if (state.player) {
        state.player.recordTrail(Boolean(state.settings.reducedEffects));
      }

      const goalResult = updateGoalZones(state.goalZones, state.targets, dt);
      if (collisions > 0) {
        state.collisionCount += collisions;
        hudDirty = true;
      }

      if (goalResult.lockedCount !== state.goalsPlaced) {
        state.goalsPlaced = goalResult.lockedCount;
        hudDirty = true;
      }

      for (const { zone, target } of goalResult.justLocked) {
        spawnImpactRing(zone.x, zone.y, 280, '#fef9c3');
        spawnImpactRing(zone.x, zone.y, 200, zone.color);
        spawnParticles(zone.x, zone.y, zone.color, 14, 190);
        sound.playGoalLock();

        const award = scoring.awardZoneLock(zone, target, state.selectedLevelId);
        if (award) {
          state.score = scoring.score;
          state.bestScore = scoring.bestScore;
          state.combo = scoring.combo;
          const subtext = award.combo > 1 ? `COMBO x${award.combo.toFixed(1)}` : '';
          spawnScorePopup(zone.x, zone.y - zone.radius - 10, `+${award.points}`, zone.color, subtext);
          hudDirty = true;
        }
      }

      if (goalResult.allLocked || isLevelComplete(state)) {
        state.roundComplete = true;
        state.status = GAME_STATUS.COMPLETED;
        markLevelCompleted(state.selectedLevelId);

        const bonus = scoring.awardSectorBonus(
          state.selectedLevelId,
          state.timeRemaining
        );
        if (bonus) {
          state.score = scoring.score;
          state.bestScore = scoring.bestScore;
          state.lastTimeBonus = bonus.timeBonus;
          const bounds = arena.getBounds();
          spawnScorePopup(
            bounds.centerX,
            bounds.centerY - 24,
            `+${bonus.points}`,
            '#4ade80',
            bonus.timeBonus > 0 ? `TIME BONUS +${bonus.timeBonus}` : 'SECTOR BONUS'
          );
        }

        loop.stop();
        sound.stopMusic();
        sound.playLevelComplete();
        syncUI();
        renderFrame();
        return;
      }

      if (state.timeRemaining <= 0) {
        state.status = GAME_STATUS.GAME_OVER;
        loop.stop();
        sound.stopMusic();
        sound.playGameOver();
        syncUI();
        renderFrame();
        return;
      }

      if (hudDirty) {
        syncUI();
      }
    },
    onRender: renderFrame,
    onFps: (fps) => {
      state.fps = fps;
      hud.update(state);
    },
  });

  const syncUI = () => {
    hud.update(state);
    stateOverlay.update(state);
  };

  const startRound = (levelId = state.selectedLevelId) => {
    loop.stop();
    stopAmbientLoop();
    resetEffectsState();
    resetEntityIds();
    scoring.resetRound();
    arenaTime = 0;

    state = createInitialState({
      screen: APP_SCREEN.ARENA,
      selectedLevelId: levelId,
      settings: state.settings,
      bestScore: scoring.bestScore,
    });
    state.status = GAME_STATUS.PLAYING;

    appRoot.classList.remove('is-menu-open');
    menu.close();
    arena.resize();
    populateArena();
    syncUI();
    loop.start();
    sound.startMusic();
    renderFrame();
  };

  const enterArena = () => startRound(state.selectedLevelId);

  const openMenu = () => {
    loop.stop();
    sound.stopMusic();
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
    syncUI();
    startAmbientLoop();
  };

  const toggleSimulation = () => {
    if (state.screen !== APP_SCREEN.ARENA) return;
    if (
      state.status === GAME_STATUS.COMPLETED ||
      state.status === GAME_STATUS.GAME_OVER
    ) {
      startRound(state.selectedLevelId);
      return;
    }

    if (state.status === GAME_STATUS.PLAYING) {
      state.status = GAME_STATUS.PAUSED;
      loop.stop();
      sound.stopMusic();
    } else {
      state.status = GAME_STATUS.PLAYING;
      physics.reset();
      loop.start();
      sound.startMusic();
    }
    syncUI();
    renderFrame();
  };

  const resetSimulation = () => {
    if (state.screen !== APP_SCREEN.ARENA) return;
    startRound(state.selectedLevelId);
  };

  const goToNextLevel = () => {
    const next = getNextLevel(state.selectedLevelId);
    startRound(next.id);
  };

  const hud = new HUD({
    onToggle: toggleSimulation,
    onReset: resetSimulation,
    onNextLevel: goToNextLevel,
    onMenu: openMenu,
  });

  const stateOverlay = new StateOverlay({
    onResume: toggleSimulation,
    onRestart: resetSimulation,
    onNextLevel: goToNextLevel,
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
      sound.applySettings(nextSettings);
      if (state.screen === APP_SCREEN.MENU) {
        startAmbientLoop();
      } else {
        if (nextSettings.reducedEffects) {
          impactRings = [];
          particles = [];
        }
        if (state.status === GAME_STATUS.PLAYING && nextSettings.soundEnabled) {
          sound.startMusic();
        }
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

  // Play UI click sound for all buttons across menu, HUD, and overlays.
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (target instanceof Element && target.closest('button')) {
      sound.playButtonClick();
    }
  });

  openMenu();
}

window.addEventListener('DOMContentLoaded', initApp);
