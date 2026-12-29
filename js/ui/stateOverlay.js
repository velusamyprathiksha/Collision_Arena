import { GAME_STATUS } from '../core/config.js';
import { getLevelById, getLevelNumber, getNextLevel } from '../core/levels.js';
import { formatTime } from './hud.js';

/**
 * Manages the in-arena state overlay for Paused, Completed, and Game Over states.
 */
export class StateOverlay {
  /**
   * @param {{
   *   onResume: () => void,
   *   onRestart: () => void,
   *   onNextLevel: () => void,
   *   onMenu: () => void,
   * }} actions
   */
  constructor({ onResume, onRestart, onNextLevel, onMenu }) {
    this.root = document.getElementById('state-overlay');
    this.card = document.getElementById('state-card');
    this.badge = document.getElementById('state-badge');
    this.title = document.getElementById('state-title');
    this.subtitle = document.getElementById('state-subtitle');
    this.stats = document.getElementById('state-stats');
    this.actions = document.getElementById('state-actions');

    this._onResume = onResume;
    this._onRestart = onRestart;
    this._onNextLevel = onNextLevel;
    this._onMenu = onMenu;

    this._lastStatus = null;
  }

  /**
   * Synchronizes the overlay with the current game state.
   * @param {ReturnType<import('../core/state.js').createInitialState>} state
   */
  update(state) {
    if (!this.root || !this.card) return;

    const showOverlay =
      state.status === GAME_STATUS.PAUSED ||
      state.status === GAME_STATUS.COMPLETED ||
      state.status === GAME_STATUS.GAME_OVER;

    this.root.hidden = !showOverlay;
    if (!showOverlay) {
      this._lastStatus = state.status;
      return;
    }

    // Skip rebuilding DOM if the status hasn't changed.
    if (this._lastStatus === state.status) return;
    this._lastStatus = state.status;

    const level = getLevelById(state.selectedLevelId);
    const totalZones = state.goalZones?.length ?? 0;
    const placedZones = state.goalsPlaced ?? 0;

    this.card.dataset.variant = state.status;

    if (state.status === GAME_STATUS.PAUSED) {
      if (this.badge) this.badge.textContent = 'Paused';
      if (this.title) this.title.textContent = 'Simulation Paused';
      if (this.subtitle) {
        this.subtitle.textContent = `${level.code} · ${level.name} — Press Space to resume`;
      }
      this._renderStats([
        { label: 'Score', value: String(state.score), tone: 'accent' },
        { label: 'Time Left', value: formatTime(state.timeRemaining) },
        { label: 'Progress', value: `${placedZones} / ${totalZones}` },
        { label: 'Best', value: String(state.bestScore) },
      ]);
      this._renderActions([
        { label: 'Resume', primary: true, onClick: this._onResume },
        { label: 'Restart', onClick: this._onRestart },
        { label: 'Menu', onClick: this._onMenu },
      ]);
    } else if (state.status === GAME_STATUS.COMPLETED) {
      const levelNumber = getLevelNumber(state.selectedLevelId);
      const nextLevel = getNextLevel(state.selectedLevelId);
      const isFinalVictory = nextLevel.id === 'vector-drift';

      if (this.badge) {
        this.badge.textContent = isFinalVictory ? 'Victory' : `Level ${levelNumber} Complete`;
      }
      if (this.title) {
        this.title.textContent = isFinalVictory ? 'Arena Conquered' : 'Sector Secured';
      }
      if (this.subtitle) {
        if (isFinalVictory) {
          this.subtitle.textContent = `All 3 sectors cleared! Final ${level.code} · ${level.name} complete.`;
        } else {
          this.subtitle.textContent =
            totalZones === 1
              ? `Target locked in ${level.code} · ${level.name}`
              : `All ${totalZones} targets locked in ${level.code} · ${level.name}`;
        }
      }
      this._renderStats([
        { label: 'Final Score', value: String(state.score), tone: 'success' },
        { label: 'Time Bonus', value: `+${state.lastTimeBonus}`, tone: 'accent' },
        { label: 'Clear Time', value: formatTime(state.elapsedTime) },
        { label: 'Best', value: String(state.bestScore) },
      ]);
      this._renderActions([
        {
          label: isFinalVictory ? 'Play Again (SEC-01)' : `Next Level → ${nextLevel.code}`,
          primary: true,
          onClick: this._onNextLevel,
        },
        { label: 'Replay', onClick: this._onRestart },
        { label: 'Menu', onClick: this._onMenu },
      ]);
    } else if (state.status === GAME_STATUS.GAME_OVER) {
      if (this.badge) this.badge.textContent = 'Game Over';
      if (this.title) this.title.textContent = 'Time Expired';
      if (this.subtitle) {
        this.subtitle.textContent = `${placedZones} of ${totalZones} target zones secured before timeout`;
      }
      this._renderStats([
        { label: 'Score', value: String(state.score), tone: 'accent' },
        { label: 'Placed', value: `${placedZones} / ${totalZones}` },
        { label: 'Hits', value: String(state.collisionCount) },
        { label: 'Best', value: String(state.bestScore) },
      ]);
      this._renderActions([
        { label: 'Retry', primary: true, onClick: this._onRestart },
        { label: 'Menu', onClick: this._onMenu },
      ]);
    }

    const firstBtn = this.actions?.querySelector('button');
    if (firstBtn instanceof HTMLElement) {
      requestAnimationFrame(() => firstBtn.focus({ preventScroll: true }));
    }
  }

  /** @param {Array<{ label: string, value: string, tone?: 'accent' | 'success' }>} items */
  _renderStats(items) {
    if (!this.stats) return;
    this.stats.innerHTML = '';

    for (const item of items) {
      const box = document.createElement('div');
      box.className = 'state-stat';

      const label = document.createElement('span');
      label.className = 'state-stat-label';
      label.textContent = item.label;

      const value = document.createElement('span');
      value.className = 'state-stat-value';
      if (item.tone === 'accent') value.classList.add('state-stat-value--accent');
      if (item.tone === 'success') value.classList.add('state-stat-value--success');
      value.textContent = item.value;

      box.append(label, value);
      this.stats.appendChild(box);
    }
  }

  /** @param {Array<{ label: string, primary?: boolean, onClick: () => void }>} buttons */
  _renderActions(buttons) {
    if (!this.actions) return;
    this.actions.innerHTML = '';

    for (const def of buttons) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = def.primary ? 'btn-cyber btn-cyber--accent' : 'btn-cyber';
      btn.textContent = def.label;
      btn.addEventListener('click', def.onClick);
      this.actions.appendChild(btn);
    }
  }
}
