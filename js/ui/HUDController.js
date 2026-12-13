import { formatTime } from '../utils/helpers.js';

/**
 * Controls the live gameplay HUD, tutorial prompt banner, and toast notifications.
 */
export class HUDController {
  constructor() {
    this.elLevel = document.getElementById('hud-level');
    this.elScore = document.getElementById('hud-score');
    this.elRequiredScore = document.getElementById('hud-required-score');
    this.elTimer = document.getElementById('hud-timer');
    this.elTimerPill = this.elTimer?.closest('.hud-pill--timer');
    this.elCompleted = document.getElementById('hud-completed');
    this.elRemaining = document.getElementById('hud-remaining');
    this.elMuteBtn = document.getElementById('hud-mute');
    this.elRestartBtn = document.getElementById('hud-restart');
    this.elPauseBtn = document.getElementById('hud-pause');
    this.elTouchRestart = document.getElementById('touch-restart');
    this.elTouchPause = document.getElementById('touch-pause');
    this.elTutorialBanner = document.getElementById('tutorial-banner');
    this.elTutorialText = document.getElementById('tutorial-text');
    this.elToast = document.getElementById('game-toast');
    this.toastTimer = null;
  }

  bindActions({ onPause, onRestart, onToggleMute }) {
    this.elPauseBtn?.addEventListener('click', onPause);
    this.elTouchPause?.addEventListener('click', onPause);
    this.elRestartBtn?.addEventListener('click', onRestart);
    this.elTouchRestart?.addEventListener('click', onRestart);
    this.elMuteBtn?.addEventListener('click', onToggleMute);
  }

  updateLevelHeader(levelConfig) {
    if (this.elLevel) {
      this.elLevel.textContent = `${levelConfig.id} — ${levelConfig.name}`;
    }
    if (this.elRequiredScore) {
      if (levelConfig.requiredScore > 0) {
        this.elRequiredScore.textContent = `/ ${levelConfig.requiredScore}`;
        this.elRequiredScore.classList.remove('hidden');
      } else {
        this.elRequiredScore.classList.add('hidden');
      }
    }
  }

  updateStats({ score, timeRemaining, completed, remaining }) {
    if (this.elScore) this.elScore.textContent = String(score);
    if (this.elCompleted) this.elCompleted.textContent = String(completed);
    if (this.elRemaining) this.elRemaining.textContent = String(remaining);

    if (this.elTimer) {
      this.elTimer.textContent = formatTime(timeRemaining);
      const isLow = timeRemaining <= 15;
      this.elTimer.classList.toggle('hud-val--danger', isLow);
      this.elTimerPill?.classList.toggle('is-warning', isLow);
    }
  }

  updateTutorial(message) {
    if (!this.elTutorialBanner || !this.elTutorialText) return;
    if (message) {
      this.elTutorialBanner.classList.remove('hidden');
      this.elTutorialText.textContent = message;
    } else {
      this.elTutorialBanner.classList.add('hidden');
    }
  }

  updateMuteIcon(isMuted) {
    if (this.elMuteBtn) {
      this.elMuteBtn.innerHTML = isMuted ? '&#128263;' : '&#128266;';
      this.elMuteBtn.setAttribute('aria-pressed', String(isMuted));
      this.elMuteBtn.setAttribute('aria-label', isMuted ? 'Unmute Sound' : 'Mute Sound');
      this.elMuteBtn.setAttribute('title', isMuted ? 'Unmute Sound' : 'Mute Sound');
    }
  }

  showToast(message, durationMs = 1500) {
    if (!this.elToast) return;
    this.elToast.textContent = message;
    this.elToast.classList.remove('hidden');
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }
    this.toastTimer = setTimeout(() => {
      this.elToast.classList.add('hidden');
    }, durationMs);
  }
}
