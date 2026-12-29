const MOVEMENT_KEYS = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
]);

/**
 * Centralizes keyboard and pointer input bindings with clean teardown.
 */
export class InputHandler {
  /**
   * @param {HTMLElement} target
   * @param {{
   *   onToggle?: () => void,
   *   onReset?: () => void,
   *   onEscape?: () => void,
   *   onPointerDown?: (pos: { x: number, y: number }) => void,
   *   shouldHandleGameplayKeys?: () => boolean,
   * }} handlers
   */
  constructor(target, handlers = {}) {
    this.target = target;
    this.handlers = handlers;
    this.keysDown = new Set();

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onBlur = this._onBlur.bind(this);
    this._onPointerDown = this._onPointerDown.bind(this);
  }

  init() {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    this.target.addEventListener('pointerdown', this._onPointerDown);
  }

  /** @param {KeyboardEvent} event */
  _onKeyDown(event) {
    if (event.code === 'Escape') {
      if (!event.repeat) this.handlers.onEscape?.();
      return;
    }

    const canHandleGameplay = this.handlers.shouldHandleGameplayKeys?.() ?? true;
    if (!canHandleGameplay) return;

    if (MOVEMENT_KEYS.has(event.code)) {
      if (event.code.startsWith('Arrow')) {
        event.preventDefault();
      }
      this.keysDown.add(event.code);
      return;
    }

    if (event.repeat) return;

    this.keysDown.add(event.code);

    if (event.code === 'Space') {
      event.preventDefault();
      this.handlers.onToggle?.();
    } else if (event.code === 'KeyR') {
      this.handlers.onReset?.();
    }
  }

  /** @param {KeyboardEvent} event */
  _onKeyUp(event) {
    this.keysDown.delete(event.code);
  }

  _onBlur() {
    this.keysDown.clear();
  }

  /** @param {PointerEvent} event */
  _onPointerDown(event) {
    const rect = this.target.getBoundingClientRect();
    this.handlers.onPointerDown?.({
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    });
  }

  /**
   * Returns a normalized 2D directional vector from WASD and arrow keys.
   * @returns {{ x: number, y: number }}
   */
  getMovementVector() {
    let x = 0;
    let y = 0;

    if (this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft')) x -= 1;
    if (this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight')) x += 1;
    if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) y -= 1;
    if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) y += 1;

    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.SQRT2;
      x *= inv;
      y *= inv;
    }

    return { x, y };
  }

  isKeyDown(code) {
    return this.keysDown.has(code);
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
    this.target.removeEventListener('pointerdown', this._onPointerDown);
    this.keysDown.clear();
  }
}
