import { GAME_STATUS } from '../core/config.js';
import { getLevelById } from '../core/levels.js';

/**
 * Formats elapsed seconds as MM:SS (e.g., "01:42").
 * @param {number} seconds
 * @returns {string}
 */
export function formatTime(seconds) {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Binds DOM controls and Game HUD elements (score, timer, level, target progress).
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
    this.hudBar = document.getElementById('hud-bar');
    this.statusBadge = document.getElementById('status-badge');
    this.btnToggle = document.getElementById('btn-toggle');
    this.btnReset = document.getElementById('btn-reset');
    this.btnMenu = document.getElementById('btn-menu');

    this.levelEl = document.getElementById('hud-level');
    this.scoreEl = document.getElementById('hud-score');
    this.comboEl = document.getElementById('hud-combo');
    this.bestEl = document.getElementById('hud-best');
    this.timerEl = document.getElementById('hud-timer');
    this.goalsEl = document.getElementById('hud-goals');
    this.progressTrackEl = document.getElementById('hud-progress-track');
    this.progressFillEl = document.getElementById('hud-progress-fill');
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
    const level = getLevelById(state.selectedLevelId);
    const total = state.goalZones?.length ?? 0;
    const placed = state.goalsPlaced ?? 0;
    const isComplete = total > 0 && placed === total;
    const pct = total > 0 ? Math.round((placed / total) * 100) : 0;

    if (this.hudBar) {
      this.hudBar.style.setProperty('--hud-accent', level.accent);
    }

    if (this.statusBadge) {
      const displayStatus =
        isComplete && state.status === GAME_STATUS.RUNNING ? 'secured' : state.status;
      this.statusBadge.dataset.state = displayStatus;
      this.statusBadge.textContent =
        displayStatus.charAt(0).toUpperCase() + displayStatus.slice(1);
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
      this.levelEl.textContent = `${level.code} · ${level.name}`;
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

    if (this.timerEl) {
      this.timerEl.textContent = formatTime(state.elapsedTime ?? 0);
      this.timerEl.classList.toggle('hud-value--complete', isComplete);
    }

    if (this.goalsEl) {
      this.goalsEl.textContent = `${placed} / ${total}`;
      this.goalsEl.classList.toggle('hud-value--complete', isComplete);
    }

    if (this.progressTrackEl) {
      this.progressTrackEl.setAttribute('aria-valuenow', String(pct));
    }

    if (this.progressFillEl) {
      this.progressFillEl.style.width = `${pct}%`;
      this.progressFillEl.classList.toggle('is-complete', isComplete);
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
