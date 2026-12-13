/**
 * Controls Pause, Level Completion, Final Victory, Game Over, and Confirmation modals.
 */
export class ModalController {
  constructor() {
    this.modals = {
      pause: document.getElementById('modal-pause'),
      complete: document.getElementById('modal-level-complete'),
      victory: document.getElementById('modal-victory'),
      gameover: document.getElementById('modal-game-over'),
      confirm: document.getElementById('modal-confirm')
    };

    this.confirmResolve = null;
  }

  bindActions(handlers) {
    // Pause modal
    document.getElementById('btn-pause-resume')?.addEventListener('click', handlers.onResume);
    document.getElementById('btn-pause-restart')?.addEventListener('click', handlers.onRestart);
    document.getElementById('btn-pause-settings')?.addEventListener('click', handlers.onOpenSettings);
    document.getElementById('btn-pause-menu')?.addEventListener('click', handlers.onQuitToMenu);

    // Level complete modal
    document.getElementById('btn-complete-next')?.addEventListener('click', handlers.onNextLevel);
    document.getElementById('btn-complete-replay')?.addEventListener('click', handlers.onRestart);
    document.getElementById('btn-complete-menu')?.addEventListener('click', handlers.onQuitToMenu);

    // Victory modal
    document.getElementById('btn-victory-replay')?.addEventListener('click', handlers.onRestartCampaign);
    document.getElementById('btn-victory-levels')?.addEventListener('click', handlers.onOpenLevelSelect);
    document.getElementById('btn-victory-menu')?.addEventListener('click', handlers.onQuitToMenu);

    // Game over modal
    document.getElementById('btn-gameover-retry')?.addEventListener('click', handlers.onRestart);
    document.getElementById('btn-gameover-levels')?.addEventListener('click', handlers.onOpenLevelSelect);
    document.getElementById('btn-gameover-menu')?.addEventListener('click', handlers.onQuitToMenu);

    // Confirm modal
    document.getElementById('btn-confirm-yes')?.addEventListener('click', () => {
      this.hideAll();
      this.confirmResolve?.(true);
      this.confirmResolve = null;
    });
    document.getElementById('btn-confirm-no')?.addEventListener('click', () => {
      this.hideAll();
      this.confirmResolve?.(false);
      this.confirmResolve = null;
    });
  }

  hideAll() {
    Object.values(this.modals).forEach((el) => el?.classList.add('hidden'));
  }

  showPause(levelConfig) {
    this.hideAll();
    const sub = document.getElementById('pause-level-subtitle');
    if (sub && levelConfig) {
      sub.textContent = `Level ${levelConfig.id} — ${levelConfig.name}`;
    }
    this.modals.pause?.classList.remove('hidden');
  }

  showLevelComplete({ levelConfig, breakdown, isNewHighScore }) {
    this.hideAll();
    document.getElementById('complete-subtitle').textContent = `Level ${levelConfig.id}: ${levelConfig.name} Cleared!`;
    document.getElementById('score-targets').textContent = `+${breakdown.targetPoints}`;
    document.getElementById('score-accuracy').textContent = `+${breakdown.accuracyBonus}`;
    document.getElementById('score-completion').textContent = `+${breakdown.completionBonus}`;
    document.getElementById('score-timer').textContent = `+${breakdown.timerBonus}`;
    document.getElementById('score-total').textContent = String(breakdown.totalScore);

    const badge = document.getElementById('complete-highscore-badge');
    badge?.classList.toggle('hidden', !isNewHighScore);

    this.modals.complete?.classList.remove('hidden');
  }

  showVictory({ levelScore, campaignScore }) {
    this.hideAll();
    document.getElementById('victory-level-score').textContent = String(levelScore);
    document.getElementById('victory-campaign-score').textContent = String(campaignScore);
    this.modals.victory?.classList.remove('hidden');
  }

  showGameOver({ reason, completed, total, score }) {
    this.hideAll();
    document.getElementById('gameover-reason').textContent = reason;
    document.getElementById('gameover-targets').textContent = `${completed} / ${total}`;
    document.getElementById('gameover-score').textContent = String(score);
    this.modals.gameover?.classList.remove('hidden');
  }

  askConfirmation(title, message) {
    this.hideAll();
    document.getElementById('confirm-title').textContent = title;
    document.getElementById('confirm-message').textContent = message;
    this.modals.confirm?.classList.remove('hidden');
    return new Promise((resolve) => {
      this.confirmResolve = resolve;
    });
  }
}
