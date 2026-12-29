import { APP_SCREEN, ARENA_CONFIG, GAME_STATUS } from '../core/config.js';
import { getLevelById } from '../core/levels.js';

/**
 * Renders the arena background, grid, ambient menu visuals, entities, and overlays.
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
   * @param {Array<{ x: number, y: number, radius: number, color: string }>=} ambientNodes
   */
  render(state, ambientNodes = []) {
    const ctx = this.ctx;
    if (!ctx) return;

    const { width, height, dpr } = this.arena;
    const showGrid = state.settings?.showGrid ?? true;
    const reducedEffects = state.settings?.reducedEffects ?? false;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this._drawBackground(ctx, width, height);
    if (showGrid) {
      this._drawGrid(ctx, width, height, state.screen === APP_SCREEN.ARENA);
    } else if (state.screen === APP_SCREEN.ARENA) {
      this._drawBorder(ctx, width, height);
    }

    if (state.screen === APP_SCREEN.MENU) {
      this._drawAmbientNodes(ctx, ambientNodes, reducedEffects);
      ctx.restore();
      return;
    }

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

  _drawGrid(ctx, width, height, drawBorder) {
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

    if (drawBorder) {
      this._drawBorder(ctx, width, height);
    }
  }

  _drawBorder(ctx, width, height) {
    ctx.strokeStyle = ARENA_CONFIG.borderColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, width - 2, height - 2);
  }

  _drawAmbientNodes(ctx, nodes, reducedEffects) {
    if (!nodes.length) return;

    const maxLinkDist = 170;
    ctx.lineWidth = 1;
    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const dx = nodes[j].x - nodes[i].x;
        const dy = nodes[j].y - nodes[i].y;
        const dist = Math.hypot(dx, dy);
        if (dist < maxLinkDist) {
          const alpha = (1 - dist / maxLinkDist) * 0.22;
          ctx.strokeStyle = `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.stroke();
        }
      }
    }

    for (const node of nodes) {
      ctx.save();
      if (!reducedEffects) {
        ctx.shadowColor = node.color;
        ctx.shadowBlur = 16;
      }
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
      ctx.fillStyle = node.color;
      ctx.fill();
      ctx.restore();
    }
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

    const level = getLevelById(state.selectedLevelId);
    let message = `${level.code} · ${level.name}`;
    let subtitle = 'Press Start or Space to run the simulation loop';

    if (state.status === GAME_STATUS.RUNNING && state.entities.length === 0) {
      message = `${level.name} Active`;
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
