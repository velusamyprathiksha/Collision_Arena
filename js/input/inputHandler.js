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
    this._onPointerDown = this._onPointerDown.bind(this);
  }

  init() {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    this.target.addEventListener('pointerdown', this._onPointerDown);
  }

  /** @param {KeyboardEvent} event */
  _onKeyDown(event) {
    if (event.repeat) return;

    this.keysDown.add(event.code);

    if (event.code === 'Escape') {
      this.handlers.onEscape?.();
      return;
    }

    const canHandleGameplay = this.handlers.shouldHandleGameplayKeys?.() ?? true;
    if (!canHandleGameplay) return;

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

  /** @param {PointerEvent} event */
  _onPointerDown(event) {
    const rect = this.target.getBoundingClientRect();
    this.handlers.onPointerDown?.({
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    });
  }

  isKeyDown(code) {
    return this.keysDown.has(code);
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.target.removeEventListener('pointerdown', this._onPointerDown);
    this.keysDown.clear();
  }
}
