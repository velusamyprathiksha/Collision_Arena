import {
  getLevelById,
  LEVELS,
  loadCompletedLevels,
  loadUnlockedLevels,
  unlockAllLevels,
} from '../core/levels.js';
import { DEFAULT_SETTINGS } from '../core/settings.js';

/**
 * Controls the futuristic main menu and its Level, Instructions, and Settings views.
 */
export class Menu {
  /**
   * @param {{
   *   onPlay: () => void,
   *   onSelectLevel: (levelId: string) => void,
   *   onSettingsChange: (settings: import('../core/settings.js').ArenaSettings) => void,
   * }} callbacks
   */
  constructor({ onPlay, onSelectLevel, onSettingsChange }) {
    this.onPlay = onPlay;
    this.onSelectLevel = onSelectLevel;
    this.onSettingsChange = onSettingsChange;

    this.root = document.getElementById('main-menu');
    this.views = Array.from(document.querySelectorAll('.menu-view'));
    this.backButtons = Array.from(document.querySelectorAll('[data-menu-back]'));

    this.btnPlay = document.getElementById('menu-btn-play');
    this.btnLevel = document.getElementById('menu-btn-level');
    this.btnInstructions = document.getElementById('menu-btn-instructions');
    this.btnSettings = document.getElementById('menu-btn-settings');

    this.btnLevelLaunch = document.getElementById('level-btn-launch');
    this.btnUnlockAll = document.getElementById('level-btn-unlock-all');
    this.btnInstructionsPlay = document.getElementById('instructions-btn-play');
    this.btnSettingsReset = document.getElementById('settings-btn-reset');

    this.levelGrid = document.getElementById('level-grid');
    this.selectedLevelEl = document.getElementById('menu-selected-level');
    this.footerDifficultyEl = document.getElementById('menu-footer-difficulty');

    this.settingSound = /** @type {HTMLInputElement | null} */ (
      document.getElementById('setting-sound')
    );
    this.settingVolume = /** @type {HTMLInputElement | null} */ (
      document.getElementById('setting-volume')
    );
    this.settingVolumeValue = document.getElementById('setting-volume-value');
    this.settingGrid = /** @type {HTMLInputElement | null} */ (
      document.getElementById('setting-grid')
    );
    this.settingReducedEffects = /** @type {HTMLInputElement | null} */ (
      document.getElementById('setting-reduced-effects')
    );
    this.settingDifficulty = /** @type {HTMLSelectElement | null} */ (
      document.getElementById('setting-difficulty')
    );

    this.currentView = 'home';
    this.isOpen = true;
    this._selectedLevelId = LEVELS[0].id;
    this._settings = { ...DEFAULT_SETTINGS };

    this._onKeyPlay = () => this.onPlay();
    this._onOpenLevel = () => this.showView('level');
    this._onOpenInstructions = () => this.showView('instructions');
    this._onOpenSettings = () => this.showView('settings');
    this._onBack = () => this.showView('home');
    this._onSettingsInput = this._handleSettingsInput.bind(this);
    this._onResetSettings = this._handleResetSettings.bind(this);
    this._onLevelClick = this._handleLevelClick.bind(this);
    this._onUnlockAll = this._handleUnlockAll.bind(this);
  }

  /**
   * Initializes event bindings and renders level cards.
   * @param {string} selectedLevelId
   * @param {import('../core/settings.js').ArenaSettings} settings
   */
  init(selectedLevelId, settings) {
    this._selectedLevelId = selectedLevelId;
    this._settings = { ...settings };

    this._renderLevelCards();
    this.syncState(selectedLevelId, settings);
    this.showView('home');

    this.btnPlay?.addEventListener('click', this._onKeyPlay);
    this.btnLevel?.addEventListener('click', this._onOpenLevel);
    this.btnInstructions?.addEventListener('click', this._onOpenInstructions);
    this.btnSettings?.addEventListener('click', this._onOpenSettings);

    this.btnLevelLaunch?.addEventListener('click', this._onKeyPlay);
    this.btnUnlockAll?.addEventListener('click', this._onUnlockAll);
    this.btnInstructionsPlay?.addEventListener('click', this._onKeyPlay);
    this.btnSettingsReset?.addEventListener('click', this._onResetSettings);

    for (const btn of this.backButtons) {
      btn.addEventListener('click', this._onBack);
    }

    this.levelGrid?.addEventListener('click', this._onLevelClick);

    this.settingSound?.addEventListener('change', this._onSettingsInput);
    this.settingVolume?.addEventListener('input', this._onSettingsInput);
    this.settingGrid?.addEventListener('change', this._onSettingsInput);
    this.settingReducedEffects?.addEventListener('change', this._onSettingsInput);
    this.settingDifficulty?.addEventListener('change', this._onSettingsInput);
  }

  open(view = 'home') {
    this.isOpen = true;
    this.root?.classList.remove('is-hidden');
    this.root?.setAttribute('aria-hidden', 'false');
    this.showView(view);
  }

  close() {
    this.isOpen = false;
    this.root?.classList.add('is-hidden');
    this.root?.setAttribute('aria-hidden', 'true');
  }

  /**
   * Switches between 'home', 'level', 'instructions', and 'settings'.
   * @param {'home' | 'level' | 'instructions' | 'settings'} viewName
   */
  showView(viewName) {
    this.currentView = viewName;
    for (const view of this.views) {
      view.hidden = view.dataset.view !== viewName;
    }

    if (this.isOpen) {
      const target = this.root?.querySelector(
        `.menu-view[data-view="${viewName}"] button, .menu-view[data-view="${viewName}"] input`
      );
      if (target instanceof HTMLElement) {
        requestAnimationFrame(() => target.focus({ preventScroll: true }));
      }
    }
  }

  /**
   * Returns true if Escape navigated back from a sub-panel to Home.
   * @returns {boolean}
   */
  handleEscape() {
    if (!this.isOpen) return false;
    if (this.currentView !== 'home') {
      this.showView('home');
      return true;
    }
    return false;
  }

  /**
   * Updates menu display to match external state.
   * @param {string} selectedLevelId
   * @param {import('../core/settings.js').ArenaSettings} settings
   */
  syncState(selectedLevelId, settings) {
    this._selectedLevelId = selectedLevelId;
    this._settings = { ...settings };

    const activeLevel = getLevelById(selectedLevelId);
    if (this.selectedLevelEl) {
      this.selectedLevelEl.textContent = `${activeLevel.code} · ${activeLevel.name}`;
    }

    if (this.footerDifficultyEl) {
      const mode =
        settings.difficulty.charAt(0).toUpperCase() + settings.difficulty.slice(1);
      this.footerDifficultyEl.textContent = `Mode: ${mode}`;
    }

    const completedLevels = loadCompletedLevels();
    const unlockedLevels = loadUnlockedLevels();
    const cards = this.levelGrid?.querySelectorAll('.level-card') ?? [];
    for (const card of cards) {
      const levelId = card.getAttribute('data-level-id');
      const isSelected = levelId === selectedLevelId;
      const isCleared = Boolean(levelId && completedLevels.has(levelId));
      const isUnlocked = Boolean(levelId && unlockedLevels.has(levelId));

      card.classList.toggle('is-selected', isSelected);
      card.classList.toggle('is-cleared', isCleared);
      card.classList.toggle('is-locked', !isUnlocked);
      card.setAttribute('aria-checked', String(isSelected));
      card.setAttribute('aria-disabled', String(!isUnlocked));

      const clearedTag = card.querySelector('.level-cleared-tag');
      if (clearedTag instanceof HTMLElement) {
        clearedTag.hidden = !isCleared;
      }
      const lockedTag = card.querySelector('.level-locked-tag');
      if (lockedTag instanceof HTMLElement) {
        lockedTag.hidden = isUnlocked;
      }
    }

    if (this.btnUnlockAll) {
      const allUnlocked = unlockedLevels.size >= LEVELS.length;
      this.btnUnlockAll.hidden = allUnlocked;
    }

    if (this.settingSound) this.settingSound.checked = settings.soundEnabled;
    if (this.settingVolume) {
      this.settingVolume.value = String(settings.volume);
      this.settingVolume.disabled = !settings.soundEnabled;
    }
    if (this.settingVolumeValue) {
      this.settingVolumeValue.textContent = `${settings.volume}%`;
    }
    if (this.settingGrid) this.settingGrid.checked = settings.showGrid;
    if (this.settingReducedEffects) {
      this.settingReducedEffects.checked = settings.reducedEffects;
    }
    if (this.settingDifficulty) {
      this.settingDifficulty.value = settings.difficulty;
    }
  }

  _renderLevelCards() {
    if (!this.levelGrid) return;
    this.levelGrid.innerHTML = '';

    for (const level of LEVELS) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'level-card';
      button.setAttribute('role', 'radio');
      button.setAttribute('data-level-id', level.id);
      button.style.setProperty('--level-accent', level.accent);

      button.innerHTML = `
        <div class="level-card-top">
          <span class="level-code">${level.code}</span>
          <div class="level-badges">
            <span class="level-locked-tag" hidden>&#128274; Locked</span>
            <span class="level-cleared-tag" hidden>&#10003; Cleared</span>
            <span class="level-badge">${level.difficulty}</span>
          </div>
        </div>
        <span class="level-name">${level.name}</span>
        <span class="level-desc">${level.description}</span>
        <div class="level-stats">
          <span>Speed <strong>${level.speedFactor.toFixed(2)}x</strong></span>
          <span>${level.density}</span>
        </div>
      `;

      this.levelGrid.appendChild(button);
    }
  }

  /** @param {MouseEvent} event */
  _handleLevelClick(event) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const card = target.closest('.level-card');
    if (!card) return;
    if (card.classList.contains('is-locked')) return;
    const levelId = card.getAttribute('data-level-id');
    if (!levelId) return;

    this._selectedLevelId = levelId;
    this.syncState(levelId, this._settings);
    this.onSelectLevel(levelId);
  }

  _handleUnlockAll() {
    unlockAllLevels();
    this.syncState(this._selectedLevelId, this._settings);
  }

  _handleSettingsInput() {
    const nextSettings = {
      soundEnabled: this.settingSound?.checked ?? DEFAULT_SETTINGS.soundEnabled,
      volume: Number(this.settingVolume?.value ?? DEFAULT_SETTINGS.volume),
      showGrid: this.settingGrid?.checked ?? DEFAULT_SETTINGS.showGrid,
      reducedEffects:
        this.settingReducedEffects?.checked ?? DEFAULT_SETTINGS.reducedEffects,
      difficulty: /** @type {import('../core/settings.js').ArenaSettings['difficulty']} */ (
        this.settingDifficulty?.value ?? DEFAULT_SETTINGS.difficulty
      ),
    };

    this.syncState(this._selectedLevelId, nextSettings);
    this.onSettingsChange(nextSettings);
  }

  _handleResetSettings() {
    const defaults = { ...DEFAULT_SETTINGS };
    this.syncState(this._selectedLevelId, defaults);
    this.onSettingsChange(defaults);
  }

  destroy() {
    this.btnPlay?.removeEventListener('click', this._onKeyPlay);
    this.btnLevel?.removeEventListener('click', this._onOpenLevel);
    this.btnInstructions?.removeEventListener('click', this._onOpenInstructions);
    this.btnSettings?.removeEventListener('click', this._onOpenSettings);

    this.btnLevelLaunch?.removeEventListener('click', this._onKeyPlay);
    this.btnUnlockAll?.removeEventListener('click', this._onUnlockAll);
    this.btnInstructionsPlay?.removeEventListener('click', this._onKeyPlay);
    this.btnSettingsReset?.removeEventListener('click', this._onResetSettings);

    for (const btn of this.backButtons) {
      btn.removeEventListener('click', this._onBack);
    }

    this.levelGrid?.removeEventListener('click', this._onLevelClick);

    this.settingSound?.removeEventListener('change', this._onSettingsInput);
    this.settingVolume?.removeEventListener('input', this._onSettingsInput);
    this.settingGrid?.removeEventListener('change', this._onSettingsInput);
    this.settingReducedEffects?.removeEventListener('change', this._onSettingsInput);
    this.settingDifficulty?.removeEventListener('change', this._onSettingsInput);
  }
}
