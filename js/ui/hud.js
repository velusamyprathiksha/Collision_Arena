import { GAME_STATUS } from '../core/config.js';
import { getLevelById } from '../core/levels.js';

/**
 * Binds DOM controls and HUD metric elements to application state.
 */
export class HUD {
  /**
   * @param {{
   *   onToggle: () => void,
   *   onReset: () => void,
   *   onMenu: () => void,
   * }} actions
   */
  constructor({ onToggle, onReset, onMenu }) {
    this.statusBadge = document.getElementById('status-badge');
    this.btnToggle = document.getElementById('btn-toggle');
    this.btnReset = document.getElementById('btn-reset');
    this.btnMenu = document.getElementById('btn-menu');
    this.levelEl = document.getElementById('hud-level');
    this.scoreEl = document.getElementById('hud-score');
    this.comboEl = document.getElementById('hud-combo');
    this.bestEl = document.getElementById('hud-best');
    this.goalsEl = document.getElementById('hud-goals');
    this.targetsEl = document.getElementById('hud-targets');
    this.entitiesEl = document.getElementById('hud-entities');
    this.collisionsEl = document.getElementById('hud-collisions');
    this.fpsEl = document.getElementById('hud-fps');

    this._onToggle = onToggle;
    this._onReset = onReset;
    this._onMenu = onMenu;
  }

  init() {
    this.btnToggle?.addEventListener('click', this._onToggle);
    this.btnReset?.addEventListener('click', this._onReset);
    this.btnMenu?.addEventListener('click', this._onMenu);
  }

  /**
   * @param {ReturnType<import('../core/state.js').createInitialState>} state
   */
  update(state) {
    if (this.statusBadge) {
      this.statusBadge.dataset.state = state.status;
      this.statusBadge.textContent =
        state.status.charAt(0).toUpperCase() + state.status.slice(1);
    }

    if (this.btnToggle) {
      if (state.status === GAME_STATUS.RUNNING) {
        this.btnToggle.textContent = 'Pause';
      } else if (state.status === GAME_STATUS.PAUSED) {
        this.btnToggle.textContent = 'Resume';
      } else {
        this.btnToggle.textContent = 'Start';
      }
    }

    if (this.levelEl) {
      this.levelEl.textContent = getLevelById(state.selectedLevelId).name;
    }

    if (this.scoreEl) {
      this.scoreEl.textContent = String(state.score ?? 0);
    }

    if (this.comboEl) {
      const combo = state.combo ?? 1;
      this.comboEl.hidden = combo <= 1;
      this.comboEl.textContent = `x${combo.toFixed(1)}`;
    }

    if (this.bestEl) {
      this.bestEl.textContent = String(state.bestScore ?? 0);
    }

    if (this.goalsEl) {
      const total = state.goalZones?.length ?? 0;
      const placed = state.goalsPlaced ?? 0;
      this.goalsEl.textContent = `${placed} / ${total}`;
      this.goalsEl.classList.toggle('hud-value--complete', total > 0 && placed === total);
    }

    if (this.targetsEl) {
      this.targetsEl.textContent = String(state.targets?.length ?? 0);
    }

    if (this.entitiesEl) {
      this.entitiesEl.textContent = String(state.entities.length);
    }

    if (this.collisionsEl) {
      this.collisionsEl.textContent = String(state.collisionCount);
    }

    if (this.fpsEl) {
      this.fpsEl.textContent = String(state.fps);
    }
  }

  destroy() {
    this.btnToggle?.removeEventListener('click', this._onToggle);
    this.btnReset?.removeEventListener('click', this._onReset);
    this.btnMenu?.removeEventListener('click', this._onMenu);
  }
}
