import { LEVELS } from '../data/levels.js';
import { Player } from '../gameplay/Player.js';
import { Target } from '../gameplay/Target.js';
import { ScoringZone } from '../gameplay/ScoringZone.js';
import { ObstacleManager } from '../gameplay/ObstacleManager.js';

/**
 * Loads level configurations, instantiates active gameplay entities,
 * and tracks countdown timer and interactive tutorial progression.
 */
export class LevelManager {
  constructor() {
    this.levels = LEVELS;
    this.currentLevelConfig = null;
    this.player = null;
    this.targets = [];
    this.zones = [];
    this.obstacleManager = null;
    this.timeRemaining = 0;
    this.tutorialState = {
      moved: false,
      collided: false,
      scored: false
    };
  }

  getAllLevels() {
    return this.levels;
  }

  getLevelConfig(levelId) {
    return this.levels.find((lvl) => lvl.id === levelId) || null;
  }

  /**
   * Initializes all entities for the specified level ID.
   * @param {number} levelId
   * @returns {object} Loaded level config
   */
  loadLevel(levelId) {
    const config = this.getLevelConfig(levelId);
    if (!config) {
      throw new Error(`Unknown level ID: ${levelId}`);
    }

    this.currentLevelConfig = config;
    this.player = new Player(config.player);
    this.targets = config.targets.map((t) => new Target(t));
    this.zones = config.zones.map((z) => new ScoringZone(z));
    this.obstacleManager = new ObstacleManager(config.obstacles);
    this.timeRemaining = config.timeLimit;
    this.tutorialState = {
      moved: false,
      collided: false,
      scored: false
    };

    return config;
  }

  /**
   * Decrements level timer and returns whether time has expired.
   * @param {number} dt
   * @returns {boolean} True if timer reached zero
   */
  tickTimer(dt) {
    this.timeRemaining = Math.max(0, this.timeRemaining - dt);
    return this.timeRemaining <= 0;
  }

  /**
   * Updates interactive tutorial progress for Level 1 and returns prompt string.
   * @param {{ x: number, y: number }} inputVector
   * @param {Array<object>} events
   * @param {number} completedCount
   * @returns {string | null}
   */
  updateTutorial(inputVector, events, completedCount) {
    if (!this.currentLevelConfig?.hasTutorial) {
      return null;
    }

    if (Math.hypot(inputVector.x, inputVector.y) > 0.1) {
      this.tutorialState.moved = true;
    }

    if (events.some((ev) => ev.type === 'player-target')) {
      this.tutorialState.collided = true;
    }

    if (completedCount > 0) {
      this.tutorialState.scored = true;
    }

    if (!this.tutorialState.moved) {
      return 'Step 1: Use WASD or Arrow Keys (or Touch D-Pad) to accelerate your cyan striker.';
    }
    if (!this.tutorialState.collided) {
      return 'Step 2: Bump into target T1 or T2 to transfer momentum and set it sliding.';
    }
    if (!this.tutorialState.scored) {
      return 'Step 3: Guide T1 into Z1 and T2 into Z2 at controlled speed to lock them in!';
    }
    return 'Great control! Secure the remaining target to clear the Training Arena.';
  }

  allTargetsCompleted() {
    return this.targets.length > 0 && this.targets.every((t) => t.completed);
  }
}
