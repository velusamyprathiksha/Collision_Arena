import { getTotalHighScore, loadProgress, resetCampaignProgress, updateSettings } from '../utils/storage.js';
import { formatTime } from '../utils/helpers.js';

/**
 * Manages screen routing, main menu stats, level selection cards, and settings UI.
 */
export class MenuController {
  /**
   * @param {object} deps
   * @param {import('../core/LevelManager.js').LevelManager} deps.levelManager
   * @param {import('../utils/audioManager.js').AudioManager} deps.audioManager
   * @param {import('./ModalController.js').ModalController} deps.modalController
   */
  constructor({ levelManager, audioManager, modalController }) {
    this.levelManager = levelManager;
    this.audioManager = audioManager;
    this.modalController = modalController;

    this.screens = {
      loading: document.getElementById('screen-loading'),
      menu: document.getElementById('screen-main-menu'),
      levels: document.getElementById('screen-level-select'),
      instructions: document.getElementById('screen-instructions'),
      settings: document.getElementById('screen-settings'),
      gameplay: document.getElementById('screen-gameplay')
    };

    this.settingsReturnTarget = 'menu';
    this.onStartLevel = null;
    this.onSettingsChanged = null;
    this.onReturnToPause = null;
  }

  init({ onStartLevel, onSettingsChanged, onReturnToPause }) {
    this.onStartLevel = onStartLevel;
    this.onSettingsChanged = onSettingsChanged;
    this.onReturnToPause = onReturnToPause;

    // Main Menu navigation
    document.getElementById('btn-play')?.addEventListener('click', () => {
      this.audioManager.playClick();
      const progress = loadProgress();
      const targetLevel = Math.min(4, progress.unlockedLevel || 1);
      this.onStartLevel?.(targetLevel);
    });

    document.getElementById('btn-select-level')?.addEventListener('click', () => {
      this.audioManager.playClick();
      this.renderLevelCards();
      this.showScreen('levels');
    });

    document.getElementById('btn-instructions')?.addEventListener('click', () => {
      this.audioManager.playClick();
      this.showScreen('instructions');
    });

    document.getElementById('btn-settings')?.addEventListener('click', () => {
      this.audioManager.playClick();
      this.openSettings('menu');
    });

    document.getElementById('btn-sound-toggle')?.addEventListener('click', () => {
      this.audioManager.unlock();
      const muted = this.audioManager.toggleMute();
      this.syncSoundButton(muted);
      if (!muted) this.audioManager.playClick();
    });

    // Sub-screen Back buttons
    document.getElementById('btn-level-back')?.addEventListener('click', () => {
      this.audioManager.playClick();
      this.refreshMenuStats();
      this.showScreen('menu');
    });

    document.getElementById('btn-instructions-back')?.addEventListener('click', () => {
      this.audioManager.playClick();
      this.showScreen('menu');
    });

    document.getElementById('btn-settings-back')?.addEventListener('click', () => {
      this.audioManager.playClick();
      if (this.settingsReturnTarget === 'pause') {
        this.showScreen('gameplay');
        this.onReturnToPause?.();
      } else {
        this.refreshMenuStats();
        this.showScreen('menu');
      }
    });

    this._bindSettingsControls();
    this.syncSettingsUI();
    this.refreshMenuStats();
  }

  /**
   * Animates the initial loading screen and reveals the main menu.
   * @returns {Promise<void>}
   */
  runLoadingSequence() {
    const fill = document.getElementById('loading-bar-fill');
    const status = document.getElementById('loading-status');
    const track = document.querySelector('.progress-track');

    const stages = [
      { pct: 35, text: 'Loading physics & collision solvers...' },
      { pct: 70, text: 'Generating 4 tactical arena levels...' },
      { pct: 100, text: 'Ready for launch!' }
    ];

    return new Promise((resolve) => {
      let idx = 0;
      const step = () => {
        const current = stages[idx];
        if (fill) fill.style.width = `${current.pct}%`;
        if (status) status.textContent = current.text;
        track?.setAttribute('aria-valuenow', String(current.pct));
        idx += 1;
        if (idx < stages.length) {
          setTimeout(step, 160);
        } else {
          setTimeout(() => {
            this.showScreen('menu');
            resolve();
          }, 200);
        }
      };
      setTimeout(step, 100);
    });
  }

  showScreen(name) {
    Object.entries(this.screens).forEach(([key, el]) => {
      if (!el) return;
      el.classList.toggle('screen--active', key === name);
    });
    if (typeof document !== 'undefined') {
      document.body.classList.toggle('gameplay-active', name === 'gameplay');
    }
  }

  openSettings(returnTarget = 'menu') {
    this.settingsReturnTarget = returnTarget;
    this.syncSettingsUI();
    this.showScreen('settings');
  }

  refreshMenuStats() {
    const state = loadProgress();
    const totalEl = document.getElementById('menu-total-highscore');
    const clearedEl = document.getElementById('menu-levels-cleared');

    if (totalEl) {
      totalEl.textContent = String(getTotalHighScore(state));
    }
    if (clearedEl) {
      const clearedCount = Object.values(state.completedLevels).filter(Boolean).length;
      clearedEl.textContent = `${clearedCount} / 4`;
    }
  }

  syncSoundButton(isMuted) {
    const btn = document.getElementById('btn-sound-toggle');
    const label = document.getElementById('btn-sound-label');
    if (btn) btn.setAttribute('aria-pressed', String(!isMuted));
    if (label) label.textContent = isMuted ? 'Sound: OFF' : 'Sound: ON';
  }

  renderLevelCards() {
    const grid = document.getElementById('level-cards-grid');
    if (!grid) return;

    const progress = loadProgress();
    const levels = this.levelManager.getAllLevels();
    grid.innerHTML = '';

    for (const lvl of levels) {
      const unlocked = lvl.id <= progress.unlockedLevel;
      const completed = Boolean(progress.completedLevels[lvl.id]);
      const highScore = progress.highScores[lvl.id] || 0;
      const bestTime = progress.bestTimes[lvl.id];

      const card = document.createElement('article');
      card.className = `level-card ${unlocked ? '' : 'level-card--locked'}`;

      let statusBadge = '<span class="badge badge--purple">LOCKED</span>';
      if (completed) {
        statusBadge = '<span class="badge badge--green">CLEARED</span>';
      } else if (unlocked) {
        statusBadge = '<span class="badge badge--cyan">UNLOCKED</span>';
      }

      const bestTimeText = bestTime !== null ? `Best Left: ${formatTime(bestTime)}` : `Time: ${formatTime(lvl.timeLimit)}`;

      card.innerHTML = `
        <div class="level-card-top">
          <span class="badge badge--purple">LEVEL ${lvl.id} &bull; ${lvl.difficulty}</span>
          ${statusBadge}
        </div>
        <h3 class="level-card-title">${lvl.name}</h3>
        <p class="level-card-desc">${lvl.description}</p>
        <div class="level-card-meta">
          <span>Targets: ${lvl.targets.length}</span>
          <span>${bestTimeText}</span>
          ${lvl.requiredScore > 0 ? `<span>Min Score: ${lvl.requiredScore}</span>` : ''}
        </div>
        <div class="level-card-actions">
          <span class="level-highscore">Best: ${highScore}</span>
          <button class="btn ${unlocked ? 'btn--primary' : 'btn--ghost'} btn--sm" type="button" ${unlocked ? '' : 'disabled'}>
            ${unlocked ? 'Launch Arena' : 'Locked'}
          </button>
        </div>
      `;

      const playBtn = card.querySelector('button');
      if (unlocked && playBtn) {
        playBtn.addEventListener('click', () => {
          this.audioManager.playClick();
          this.onStartLevel?.(lvl.id);
        });
      }

      grid.appendChild(card);
    }
  }

  _bindSettingsControls() {
    const volSlider = document.getElementById('setting-master-volume');
    const volLabel = document.getElementById('setting-master-volume-val');
    const sfxToggle = document.getElementById('setting-sfx');
    const musicToggle = document.getElementById('setting-music');
    const reducedMotionToggle = document.getElementById('setting-reduced-motion');
    const resetBtn = document.getElementById('btn-reset-progress');

    volSlider?.addEventListener('input', () => {
      const val = Number(volSlider.value) / 100;
      if (volLabel) volLabel.textContent = `${volSlider.value}%`;
      const state = updateSettings({ masterVolume: val });
      this.onSettingsChanged?.(state.settings);
    });

    sfxToggle?.addEventListener('change', () => {
      const state = updateSettings({ sfxEnabled: sfxToggle.checked });
      this.onSettingsChanged?.(state.settings);
      this.audioManager.playClick();
    });

    musicToggle?.addEventListener('change', () => {
      const state = updateSettings({ musicEnabled: musicToggle.checked });
      this.onSettingsChanged?.(state.settings);
    });

    reducedMotionToggle?.addEventListener('change', () => {
      const state = updateSettings({ reducedMotion: reducedMotionToggle.checked });
      this.onSettingsChanged?.(state.settings);
    });

    resetBtn?.addEventListener('click', async () => {
      this.audioManager.playClick();
      const confirmed = await this.modalController.askConfirmation(
        'Reset Progress?',
        'This will reset all unlocked levels, high scores, and best times.'
      );
      if (confirmed) {
        resetCampaignProgress();
        this.refreshMenuStats();
        this.renderLevelCards();
      }
    });
  }

  syncSettingsUI() {
    const { settings } = loadProgress();
    const volSlider = document.getElementById('setting-master-volume');
    const volLabel = document.getElementById('setting-master-volume-val');
    const sfxToggle = document.getElementById('setting-sfx');
    const musicToggle = document.getElementById('setting-music');
    const reducedMotionToggle = document.getElementById('setting-reduced-motion');

    const pct = Math.round((settings.masterVolume ?? 0.8) * 100);
    if (volSlider) volSlider.value = String(pct);
    if (volLabel) volLabel.textContent = `${pct}%`;
    if (sfxToggle) sfxToggle.checked = Boolean(settings.sfxEnabled);
    if (musicToggle) musicToggle.checked = Boolean(settings.musicEnabled);
    if (reducedMotionToggle) reducedMotionToggle.checked = Boolean(settings.reducedMotion);

    this.onSettingsChanged?.(settings);
  }
}
