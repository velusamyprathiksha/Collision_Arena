import { ARENA_CONFIG } from '../core/config.js';

/**
 * Manages the arena canvas dimensions and device pixel ratio scaling.
 */
export class Arena {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {HTMLElement} container
   * @param {(() => void)=} onResize
   */
  constructor(canvas, container, onResize) {
    this.canvas = canvas;
    this.container = container;
    this.onResize = onResize ?? null;
    this.width = 0;
    this.height = 0;
    this.dpr = 1;

    this._handleResize = () => {
      this.resize();
      this.onResize?.();
    };
    this._resizeObserver = null;
  }

  init() {
    this.resize();
    if (typeof ResizeObserver !== 'undefined') {
      this._resizeObserver = new ResizeObserver(this._handleResize);
      this._resizeObserver.observe(this.container);
    } else {
      window.addEventListener('resize', this._handleResize);
    }
  }

  resize() {
    const rect = this.container.getBoundingClientRect();
    const width = Math.max(1, Math.floor(rect.width));
    const height = Math.max(1, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, ARENA_CONFIG.maxDevicePixelRatio);

    this.width = width;
    this.height = height;
    this.dpr = dpr;

    this.canvas.width = Math.floor(width * dpr);
    this.canvas.height = Math.floor(height * dpr);
  }

  getBounds() {
    return {
      left: 0,
      top: 0,
      right: this.width,
      bottom: this.height,
    };
  }

  destroy() {
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    } else {
      window.removeEventListener('resize', this._handleResize);
    }
  }
}
