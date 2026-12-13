import { PhysicsEngine } from '../physics/PhysicsEngine.js';
import { ScoreManager } from '../gameplay/ScoreManager.js';
import { getTotalHighScore, loadProgress, recordLevelCompletion } from '../utils/storage.js';

/**
 * Central orchestrator for game state, main animation loop, collision feedback,
 * win/loss evaluation, and UI controller synchronization.
 */
export class GameManager {
  constructor({
    inputManager,
    levelManager,
    renderer,
    audioManager,
    hudController,
    modalController,
    menuController
  }) {
    this.input = inputManager;
    this.levels = levelManager;
    this.renderer = renderer;
    this.audio = audioManager;
    this.hud = hudController;
    this.modals = modalController;
    this.menu = menuController;

    this.physics = new PhysicsEngine(4);
    this.score = new ScoreManager();

    this.state = 'menu'; // 'menu' | 'playing' | 'paused' | 'ended'
    this.currentLevelId = 1;
    this.rafId = null;
    this.lastTimestamp = 0;
    this.lastCollisionSoundAt = 0;
  }

  async init() {
    this.input.init({
      pause: () => this.togglePause(),
      restart: () => this.restartLevel()
    });

    this.hud.bindActions({
      onPause: () => this.togglePause(),
      onRestart: () => this.restartLevel(),
      onToggleMute: () => this.toggleMute()
    });

    this.modals.bindActions({
      onResume: () => this.resumeGame(),
      onRestart: () => this.restartLevel(),
      onOpenSettings: () => this.openSettingsFromPause(),
      onQuitToMenu: () => this.quitToMenu(),
      onNextLevel: () => this.startNextLevel(),
      onRestartCampaign: () => this.startLevel(1),
      onOpenLevelSelect: () => this.openLevelSelectFromEnd()
    });

    this.menu.init({
      onStartLevel: (levelId) => this.startLevel(levelId),
      onSettingsChanged: (settings) => this.applySettings(settings),
      onReturnToPause: () => this.returnToPauseModal()
    });

    const progress = loadProgress();
    this.applySettings(progress.settings);
    this.hud.updateMuteIcon(this.audio.muted);

    await this.menu.runLoadingSequence();
  }

  applySettings(settings) {
    this.audio.applySettings(settings);
    this.renderer.setReducedMotion(settings.reducedMotion);
    if (typeof document !== 'undefined') {
      document.body.classList.toggle('reduced-motion', Boolean(settings.reducedMotion));
    }
    if (this.state === 'playing' && settings.musicEnabled && !this.audio.muted) {
      this.audio.startMusic();
    }
  }

  toggleMute() {
    this.audio.unlock();
    const muted = this.audio.toggleMute();
    this.hud.updateMuteIcon(muted);
    this.menu.syncSoundButton(muted);
    if (!muted && this.state === 'playing') {
      this.audio.startMusic();
    }
  }

  startLevel(levelId) {
    this.audio.unlock();
    this.modals.hideAll();
    this.renderer.clearEffects();

    this.currentLevelId = levelId;
    const config = this.levels.loadLevel(levelId);
    this.score.reset(config.targets.length, config.id, config.requiredScore || 0);

    this.hud.updateLevelHeader(config);
    this.hud.updateMuteIcon(this.audio.muted);
    this.hud.updateStats({
      score: 0,
      timeRemaining: this.levels.timeRemaining,
      completed: 0,
      remaining: config.targets.length
    });
    this.hud.updateTutorial(config.hasTutorial ? 'Step 1: Use WASD or Arrow Keys to accelerate your cyan striker.' : null);

    this.menu.showScreen('gameplay');
    this.input.setGameplayActive(true);
    this.state = 'playing';

    if (this.audio.musicEnabled && !this.audio.muted) {
      this.audio.startMusic();
    }

    this._renderFrame();
    this._startLoop();
  }

  restartLevel() {
    if (this.state === 'menu') return;
    this.audio.playClick();
    this.startLevel(this.currentLevelId);
  }

  startNextLevel() {
    this.audio.playClick();
    const nextId = this.currentLevelId + 1;
    if (nextId <= 4) {
      this.startLevel(nextId);
    } else {
      this.quitToMenu();
    }
  }

  togglePause() {
    if (this.state === 'playing') {
      this.pauseGame();
    } else if (this.state === 'paused') {
      this.resumeGame();
    }
  }

  pauseGame() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.input.setGameplayActive(false);
    this._stopLoop();
    this.audio.stopMusic();
    this.modals.showPause(this.levels.currentLevelConfig);
  }

  resumeGame() {
    if (this.state !== 'paused') return;
    this.audio.playClick();
    this.modals.hideAll();
    this.state = 'playing';
    this.input.setGameplayActive(true);
    if (this.audio.musicEnabled && !this.audio.muted) {
      this.audio.startMusic();
    }
    this._startLoop();
  }

  openSettingsFromPause() {
    this.audio.playClick();
    this.modals.hideAll();
    this.menu.openSettings('pause');
  }

  returnToPauseModal() {
    if (this.state === 'paused') {
      this.modals.showPause(this.levels.currentLevelConfig);
    }
  }

  quitToMenu() {
    this.audio.playClick();
    this._stopLoop();
    this.audio.stopMusic();
    this.input.setGameplayActive(false);
    this.modals.hideAll();
    this.state = 'menu';
    this.menu.refreshMenuStats();
    this.menu.showScreen('menu');
  }

  openLevelSelectFromEnd() {
    this.audio.playClick();
    this._stopLoop();
    this.audio.stopMusic();
    this.input.setGameplayActive(false);
    this.modals.hideAll();
    this.state = 'menu';
    this.menu.renderLevelCards();
    this.menu.showScreen('levels');
  }

  _startLoop() {
    this._stopLoop();
    this.lastTimestamp = performance.now();
    const tick = (now) => {
      if (this.state !== 'playing') return;
      const dt = Math.min((now - this.lastTimestamp) / 1000, 0.05);
      this.lastTimestamp = now;

      this._update(dt, now);
      this._renderFrame();

      if (this.state === 'playing') {
        this.rafId = requestAnimationFrame(tick);
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  _stopLoop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _update(dt, nowMs) {
    const config = this.levels.currentLevelConfig;
    const inputVector = this.input.getMovementVector();

    const events = this.physics.step({
      player: this.levels.player,
      targets: this.levels.targets,
      obstacles: this.levels.obstacleManager.getObstacles(),
      bounds: config.bounds,
      inputVector,
      dt,
      onObstacleStep: (subDt) => this.levels.obstacleManager.update(subDt)
    });

    this.levels.player.recordTrail();
    this._processCollisionEvents(events, nowMs);

    // Evaluate scoring zones
    for (const zone of this.levels.zones) {
      const capture = zone.evaluate(this.levels.targets, dt);
      if (capture) {
        const result = this.score.awardTarget(capture.target.id, capture.accuracy);
        if (result.awarded) {
          this.audio.playTargetScored();
          this.renderer.spawnParticles(zone.x, zone.y, '#34d399', 18, 175);
          this.renderer.spawnFloatingText(zone.x, zone.y - 24, `+${result.pointsAdded}`, '#34d399');
          this.hud.showToast(`Target T${capture.target.id} Secured! (+${result.pointsAdded})`);
        }
      }
    }

    this.renderer.updateEffects(dt);

    // Update tutorial prompt for Level 1
    if (config.hasTutorial) {
      const prompt = this.levels.updateTutorial(inputVector, events, this.score.getCompletedCount());
      this.hud.updateTutorial(prompt);
    }

    // Check win state
    if (this.levels.allTargetsCompleted()) {
      this._handleWin();
      return;
    }

    // Tick timer & check expiration
    const expired = this.levels.tickTimer(dt);
    this.hud.updateStats({
      score: this.score.getTotalScore(),
      timeRemaining: this.levels.timeRemaining,
      completed: this.score.getCompletedCount(),
      remaining: this.score.getRemainingCount()
    });

    if (expired) {
      this._handleGameOver('Time expired before all targets were secured.');
    }
  }

  _processCollisionEvents(events, nowMs) {
    if (!events.length) return;
    let strongest = null;
    for (const ev of events) {
      if (!strongest || ev.speed > strongest.speed) {
        strongest = ev;
      }
      if (ev.speed > 110) {
        const color = ev.type === 'wall' || ev.type === 'obstacle' ? '#60a5fa' : '#00f0ff';
        this.renderer.spawnParticles(ev.x, ev.y, color, 6, 95);
      }
    }

    if (strongest && nowMs - this.lastCollisionSoundAt > 55) {
      this.lastCollisionSoundAt = nowMs;
      const isWall = strongest.type === 'wall' || strongest.type === 'obstacle';
      this.audio.playCollision(strongest.speed, isWall);
      if (strongest.speed > 260) {
        this.renderer.triggerShake(3.5, 0.11);
      }
    }
  }

  _handleWin() {
    this.state = 'ended';
    this._stopLoop();
    this.audio.stopMusic();
    this.input.setGameplayActive(false);

    const config = this.levels.currentLevelConfig;
    const breakdown = this.score.finalizeLevel(this.levels.timeRemaining);

    this.hud.updateStats({
      score: breakdown.totalScore,
      timeRemaining: this.levels.timeRemaining,
      completed: this.score.getCompletedCount(),
      remaining: 0
    });

    if (!breakdown.meetsRequirement) {
      this._handleGameOver(
        `All targets placed, but score (${breakdown.totalScore}) was below the required ${config.requiredScore}.`
      );
      return;
    }

    this.audio.playLevelComplete();
    const { state, isNewHighScore } = recordLevelCompletion(
      config.id,
      breakdown.totalScore,
      this.levels.timeRemaining
    );

    if (config.id === 4) {
      this.modals.showVictory({
        levelScore: breakdown.totalScore,
        campaignScore: getTotalHighScore(state)
      });
    } else {
      this.modals.showLevelComplete({
        levelConfig: config,
        breakdown,
        isNewHighScore
      });
    }
  }

  _handleGameOver(reason) {
    this.state = 'ended';
    this._stopLoop();
    this.audio.stopMusic();
    this.input.setGameplayActive(false);
    this.audio.playGameOver();

    this.modals.showGameOver({
      reason,
      completed: this.score.getCompletedCount(),
      total: this.levels.targets.length,
      score: this.score.getTotalScore()
    });
  }

  _renderFrame() {
    if (!this.levels.currentLevelConfig) return;
    this.renderer.render({
      bounds: this.levels.currentLevelConfig.bounds,
      player: this.levels.player,
      targets: this.levels.targets,
      zones: this.levels.zones,
      obstacles: this.levels.obstacleManager.getObstacles()
    });
  }
}
