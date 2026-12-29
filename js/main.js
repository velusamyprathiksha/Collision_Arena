import { GAME_STATUS } from './core/config.js';
import { GameLoop } from './core/gameLoop.js';
import { createInitialState } from './core/state.js';
import { Arena } from './engine/arena.js';
import { stepPhysics } from './engine/physics.js';
import { Renderer } from './engine/renderer.js';
import { resetEntityIds } from './entities/entity.js';
import { InputHandler } from './input/inputHandler.js';
import { HUD } from './ui/hud.js';

/**
 * Application bootstrapper for Collision Arena.
 */
function initApp() {
  const canvas = /** @type {HTMLCanvasElement | null} */ (
    document.getElementById('arena-canvas')
  );
  const stage = document.getElementById('canvas-stage');

  if (!canvas || !stage) {
    throw new Error('Required arena DOM elements (#arena-canvas, #canvas-stage) are missing.');
  }

  let state = createInitialState();

  const renderFrame = () => {
    renderer.render(state);
  };

  const arena = new Arena(canvas, stage, renderFrame);
  const renderer = new Renderer(canvas, arena);

  const loop = new GameLoop({
    onUpdate: (dt) => {
      const collisions = stepPhysics(state.entities, arena.getBounds(), dt);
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

  const toggleSimulation = () => {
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
    loop.stop();
    resetEntityIds();
    state = createInitialState();
    hud.update(state);
    renderFrame();
  };

  const hud = new HUD({
    onToggle: toggleSimulation,
    onReset: resetSimulation,
  });

  const input = new InputHandler(canvas, {
    onToggle: toggleSimulation,
    onReset: resetSimulation,
  });

  arena.init();
  hud.init();
  input.init();

  hud.update(state);
  renderFrame();
}

window.addEventListener('DOMContentLoaded', initApp);
