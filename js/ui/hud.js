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

const STATUS_LABELS = Object.freeze({
  [GAME_STATUS.READY]: 'Ready',
  [GAME_STATUS.PLAYING]: 'Playing',
  [GAME_STATUS.PAUSED]: 'Paused',
  [GAME_STATUS.COMPLETED]: 'Completed',
  [GAME_STATUS.GAME_OVER]: 'Game Over',
});

/**
 * Binds DOM controls and Game HUD elements (score, timer, level, target progress).
 */
export class HUD {
  /**
   * @param {{
   *   onToggle: () => void,
   *   onReset: () => void,
   *   onNextLevel: () => void,
   *   onMenu: () => void,
   * }} actions
   */
  constructor({ onToggle, onReset, onNextLevel, onMenu }) {
    this.hudBar = document.getElementById('hud-bar');
    this.statusBadge = document.getElementById('status-badge');
    this.btnNextLevel = document.getElementById('btn-next-level');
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
    this._onNextLevel = onNextLevel;
    this._onMenu = onMenu;
  }

  init() {
    this.btnNextLevel?.addEventListener('click', this._onNextLevel);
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
      this.statusBadge.dataset.state = state.status;
      this.statusBadge.textContent = STATUS_LABELS[state.status] ?? state.status;
    }

    if (this.btnNextLevel) {
      this.btnNextLevel.hidden = state.status !== GAME_STATUS.COMPLETED;
    }

    if (this.btnToggle) {
      if (state.status === GAME_STATUS.PLAYING) {
        this.btnToggle.textContent = 'Pause';
      } else if (state.status === GAME_STATUS.PAUSED) {
        this.btnToggle.textContent = 'Resume';
      } else if (
        state.status === GAME_STATUS.COMPLETED ||
        state.status === GAME_STATUS.GAME_OVER
      ) {
        this.btnToggle.textContent = 'Replay';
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
      const remaining = state.timeRemaining ?? 0;
      const isCompleted = state.status === GAME_STATUS.COMPLETED;
      const isGameOver = state.status === GAME_STATUS.GAME_OVER;
      this.timerEl.textContent = formatTime(remaining);
      this.timerEl.classList.toggle('hud-value--complete', isCompleted);
      this.timerEl.classList.toggle(
        'hud-value--warning',
        !isCompleted && !isGameOver && remaining <= 15 && remaining > 8
      );
      this.timerEl.classList.toggle(
        'hud-value--danger',
        isGameOver || (!isCompleted && remaining <= 8)
      );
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
    this.btnNextLevel?.removeEventListener('click', this._onNextLevel);
    this.btnToggle?.removeEventListener('click', this._onToggle);
    this.btnReset?.removeEventListener('click', this._onReset);
    this.btnMenu?.removeEventListener('click', this._onMenu);
  }
}
