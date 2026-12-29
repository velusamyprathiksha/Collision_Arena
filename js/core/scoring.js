import { getLevelById } from './levels.js';

const STORAGE_KEY = 'collision-arena:scores:v1';

export const SCORE_VALUES = Object.freeze({
  light: 100,
  standard: 175,
  heavy: 300,
  sectorBonus: 500,
  comboWindowSeconds: 6.0,
  comboStep: 0.5,
  maxCombo: 3.0,
});

/**
 * Loads best scores from localStorage with safe fallbacks.
 * @returns {{ overall: number, byLevel: Record<string, number> }}
 */
export function loadBestScores() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { overall: 0, byLevel: {} };
    const parsed = JSON.parse(raw);
    return {
      overall: typeof parsed.overall === 'number' && Number.isFinite(parsed.overall)
        ? Math.max(0, Math.floor(parsed.overall))
        : 0,
      byLevel:
        parsed.byLevel && typeof parsed.byLevel === 'object' ? { ...parsed.byLevel } : {},
    };
  } catch {
    return { overall: 0, byLevel: {} };
  }
}

/**
 * Persists best scores to localStorage.
 * @param {{ overall: number, byLevel: Record<string, number> }} bestScores
 */
export function saveBestScores(bestScores) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bestScores));
  } catch {
    // Ignore storage errors (private browsing, quota limits, etc.).
  }
}

/**
 * Manages points awarded when targets lock into their matching goal zones.
 * Prevents duplicate farming per zone within a round and tracks combos & best scores.
 */
export class ScoringSystem {
  constructor() {
    this.score = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.sectorBonusAwarded = false;
    /** @type {Set<object>} */
    this._scoredZones = new Set();
    this._best = loadBestScores();
  }

  /** @returns {number} */
  get bestScore() {
    return this._best.overall;
  }

  /** @param {string} levelId */
  getLevelBest(levelId) {
    return Math.max(0, Math.floor(this._best.byLevel[levelId] ?? 0));
  }

  /** Resets round-scoped score and combo while preserving saved best scores. */
  resetRound() {
    this.score = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.sectorBonusAwarded = false;
    this._scoredZones.clear();
  }

  /**
   * Decays the active combo timer.
   * @param {number} dt
   */
  update(dt) {
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0) {
        this.combo = 1;
      }
    }
  }

  /**
   * Awards points when a matching target locks into a goal zone for the first time this round.
   * Returns award metadata, or null if the zone was already scored this round.
   *
   * @param {import('../entities/goalZone.js').GoalZone} zone
   * @param {import('../entities/target.js').Target} target
   * @param {string} levelId
   * @returns {{ points: number, basePoints: number, combo: number, totalScore: number, isNewBest: boolean } | null}
   */
  awardZoneLock(zone, target, levelId) {
    if (this._scoredZones.has(zone)) return null;
    if (!zone.accepts(target)) return null;

    this._scoredZones.add(zone);

    // Increase combo if locking another zone within the active window.
    if (this.comboTimer > 0) {
      this.combo = Math.min(
        SCORE_VALUES.maxCombo,
        Number((this.combo + SCORE_VALUES.comboStep).toFixed(2))
      );
    } else {
      this.combo = 1;
    }
    this.comboTimer = SCORE_VALUES.comboWindowSeconds;

    const level = getLevelById(levelId);
    const basePoints = SCORE_VALUES[target.kind] ?? SCORE_VALUES.standard;
    const points = Math.round(basePoints * level.speedFactor * this.combo);

    this.score += points;
    const isNewBest = this._recordBest(levelId);

    return {
      points,
      basePoints,
      combo: this.combo,
      totalScore: this.score,
      isNewBest,
    };
  }

  /**
   * Awards the one-time bonus when every goal zone in a sector is locked.
   * Optionally grants a time bonus based on remaining countdown seconds.
   * @param {string} levelId
   * @param {number=} timeRemaining
   * @returns {{ points: number, sectorBonus: number, timeBonus: number, totalScore: number, isNewBest: boolean } | null}
   */
  awardSectorBonus(levelId, timeRemaining = 0) {
    if (this.sectorBonusAwarded) return null;
    this.sectorBonusAwarded = true;

    const level = getLevelById(levelId);
    const sectorBonus = Math.round(SCORE_VALUES.sectorBonus * level.speedFactor);
    const timeBonus = Math.max(
      0,
      Math.round(Math.max(0, timeRemaining) * 10 * level.speedFactor)
    );
    const points = sectorBonus + timeBonus;
    this.score += points;
    const isNewBest = this._recordBest(levelId);

    return {
      points,
      sectorBonus,
      timeBonus,
      totalScore: this.score,
      isNewBest,
    };
  }

  /** @param {string} levelId */
  _recordBest(levelId) {
    let updated = false;
    const currentLevelBest = this._best.byLevel[levelId] ?? 0;

    if (this.score > currentLevelBest) {
      this._best.byLevel[levelId] = this.score;
      updated = true;
    }

    if (this.score > this._best.overall) {
      this._best.overall = this.score;
      updated = true;
    }

    if (updated) {
      saveBestScores(this._best);
    }

    return updated;
  }
}
