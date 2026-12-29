import { ARENA_CONFIG, GAME_STATUS } from '../core/config.js';

/**
 * Renders the arena background, grid, entities, and state overlay onto a 2D canvas.
 */
export class Renderer {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {import('./arena.js').Arena} arena
   */
  constructor(canvas, arena) {
    this.canvas = canvas;
    this.arena = arena;
    this.ctx = canvas.getContext('2d');
  }

  /**
   * @param {ReturnType<import('../core/state.js').createInitialState>} state
   */
  render(state) {
    const ctx = this.ctx;
    if (!ctx) return;

    const { width, height, dpr } = this.arena;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this._drawBackground(ctx, width, height);
    this._drawGrid(ctx, width, height);
    this._drawEntities(ctx, state.entities);

    if (state.entities.length === 0 || state.status !== GAME_STATUS.RUNNING) {
      this._drawOverlay(ctx, width, height, state);
    }

    ctx.restore();
  }

  _drawBackground(ctx, width, height) {
    ctx.fillStyle = ARENA_CONFIG.backgroundColor;
    ctx.fillRect(0, 0, width, height);
  }

  _drawGrid(ctx, width, height) {
    const step = ARENA_CONFIG.gridSize;
    ctx.strokeStyle = ARENA_CONFIG.gridColor;
    ctx.lineWidth = 1;
    ctx.beginPath();

    for (let x = step; x < width; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
    }

    for (let y = step; y < height; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
    }

    ctx.stroke();

    ctx.strokeStyle = ARENA_CONFIG.borderColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, width - 2, height - 2);
  }

  _drawEntities(ctx, entities) {
    for (const entity of entities) {
      ctx.beginPath();
      ctx.arc(entity.x, entity.y, entity.radius, 0, Math.PI * 2);
      ctx.fillStyle = entity.color;
      ctx.fill();
    }
  }

  _drawOverlay(ctx, width, height, state) {
    if (state.status === GAME_STATUS.RUNNING && state.entities.length > 0) {
      return;
    }

    let message = 'Collision Arena Ready';
    let subtitle = 'Press Start or Space to run the simulation loop';

    if (state.status === GAME_STATUS.RUNNING && state.entities.length === 0) {
      message = 'Arena Running';
      subtitle = 'Add entities in js/main.js to populate the arena';
    } else if (state.status === GAME_STATUS.PAUSED) {
      message = 'Paused';
      subtitle = 'Press Resume or Space to continue';
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = 'rgba(241, 245, 249, 0.9)';
    ctx.font = '600 20px system-ui, -apple-system, sans-serif';
    ctx.fillText(message, width / 2, height / 2 - 12);

    ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
    ctx.font = '400 14px system-ui, -apple-system, sans-serif';
    ctx.fillText(subtitle, width / 2, height / 2 + 16);
  }
}
