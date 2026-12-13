import { normalize } from '../utils/helpers.js';

/**
 * Manages keyboard and mobile touch directional input plus action hotkeys.
 */
export class InputManager {
  constructor() {
    this.keys = new Set();
    this.touchDirections = new Set();
    this.actionHandlers = {
      pause: null,
      restart: null
    };
    this.gameplayActive = false;

    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onKeyUp = this._handleKeyUp.bind(this);
    this._onBlur = this.clear.bind(this);
  }

  /**
   * Registers global keyboard listeners and optional touch D-pad element.
   * @param {{ pause?: () => void, restart?: () => void }} handlers
   */
  init(handlers = {}) {
    this.actionHandlers = { ...this.actionHandlers, ...handlers };
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
      window.addEventListener('blur', this._onBlur);
    }
    this._bindTouchControls();
  }

  destroy() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this._onKeyDown);
      window.removeEventListener('keyup', this._onKeyUp);
      window.removeEventListener('blur', this._onBlur);
    }
  }

  setGameplayActive(active) {
    this.gameplayActive = active;
    if (!active) {
      this.clear();
    }
  }

  clear() {
    this.keys.clear();
    this.touchDirections.clear();
    if (typeof document !== 'undefined') {
      document.querySelectorAll('.dpad-btn.is-pressed').forEach((btn) => {
        btn.classList.remove('is-pressed');
      });
    }
  }

  _handleKeyDown(event) {
    const code = event.code;
    const movementCodes = [
      'KeyW', 'KeyA', 'KeyS', 'KeyD',
      'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'
    ];

    if (this.gameplayActive && movementCodes.includes(code)) {
      event.preventDefault();
    }

    if (code === 'Escape' && !event.repeat) {
      this.actionHandlers.pause?.();
      return;
    }

    if (code === 'KeyR' && !event.repeat && this.gameplayActive) {
      this.actionHandlers.restart?.();
      return;
    }

    this.keys.add(code);
  }

  _handleKeyUp(event) {
    this.keys.delete(event.code);
  }

  _bindTouchControls() {
    if (typeof document === 'undefined') return;
    const gameplayScreen = document.getElementById('screen-gameplay');
    gameplayScreen?.addEventListener('touchmove', (e) => {
      if (this.gameplayActive) {
        e.preventDefault();
      }
    }, { passive: false });

    const dpad = document.querySelector('.dpad');
    const buttons = Array.from(document.querySelectorAll('.dpad-btn[data-dir]'));

    const updateFromPoint = (clientX, clientY) => {
      const target = document.elementFromPoint(clientX, clientY);
      const activeBtn = target?.closest?.('.dpad-btn[data-dir]');
      this.touchDirections.clear();
      buttons.forEach((b) => b.classList.remove('is-pressed'));
      if (activeBtn) {
        this.touchDirections.add(activeBtn.dataset.dir);
        activeBtn.classList.add('is-pressed');
      }
    };

    if (dpad) {
      let dragging = false;
      dpad.addEventListener('pointerdown', (e) => {
        if (!e.target.closest('.dpad-btn[data-dir]')) return;
        e.preventDefault();
        dragging = true;
        dpad.setPointerCapture?.(e.pointerId);
        updateFromPoint(e.clientX, e.clientY);
      });

      dpad.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        e.preventDefault();
        updateFromPoint(e.clientX, e.clientY);
      });

      const stopDrag = (e) => {
        if (!dragging) return;
        e.preventDefault();
        dragging = false;
        this.touchDirections.clear();
        buttons.forEach((b) => b.classList.remove('is-pressed'));
      };

      dpad.addEventListener('pointerup', stopDrag);
      dpad.addEventListener('pointercancel', stopDrag);
    }
  }

  /**
   * Returns normalized 2D movement vector { x, y } from active inputs.
   * @returns {{ x: number, y: number }}
   */
  getMovementVector() {
    let x = 0;
    let y = 0;

    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.touchDirections.has('left')) {
      x -= 1;
    }
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.touchDirections.has('right')) {
      x += 1;
    }
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.touchDirections.has('up')) {
      y -= 1;
    }
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.touchDirections.has('down')) {
      y += 1;
    }

    return normalize(x, y);
  }
}
