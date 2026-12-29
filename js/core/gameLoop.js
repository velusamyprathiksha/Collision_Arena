import { PHYSICS_CONFIG } from './config.js';

/**
 * Manages the requestAnimationFrame loop with clamped delta time and FPS tracking.
 */
export class GameLoop {
  /**
   * @param {{
   *   onUpdate: (dt: number) => void,
   *   onRender: () => void,
   *   onFps?: (fps: number) => void,
   * }} callbacks
   */
  constructor({ onUpdate, onRender, onFps }) {
    this.onUpdate = onUpdate;
    this.onRender = onRender;
    this.onFps = onFps ?? null;

    this._rafId = null;
    this._running = false;
    this._lastTime = 0;
    this._fpsFrames = 0;
    this._fpsElapsed = 0;

    this._tick = this._tick.bind(this);
  }

  get isRunning() {
    return this._running;
  }

  start() {
    if (this._running) return;
    this._running = true;
    this._lastTime = performance.now();
    this._fpsFrames = 0;
    this._fpsElapsed = 0;
    this._rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    if (!this._running) return;
    this._running = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  /** @param {number} now */
  _tick(now) {
    if (!this._running) return;

    const rawDt = (now - this._lastTime) / 1000;
    this._lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0), PHYSICS_CONFIG.maxDeltaTime);

    this.onUpdate(dt);
    this.onRender();

    this._fpsFrames += 1;
    this._fpsElapsed += rawDt;
    if (this._fpsElapsed >= 0.5) {
      const fps = Math.round(this._fpsFrames / this._fpsElapsed);
      this.onFps?.(fps);
      this._fpsFrames = 0;
      this._fpsElapsed = 0;
    }

    this._rafId = requestAnimationFrame(this._tick);
  }
}
