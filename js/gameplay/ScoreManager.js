/**
 * Tracks level score breakdown, prevents duplicate target scoring,
 * and computes completion, accuracy, and timer bonuses.
 */
export class ScoreManager {
  constructor() {
    this.reset(0, 1);
  }

  /**
   * Resets scoring state for a fresh level attempt.
   * @param {number} totalTargets
   * @param {number} levelId
   * @param {number} [requiredScore]
   */
  reset(totalTargets, levelId = 1, requiredScore = 0) {
    this.levelId = levelId;
    this.totalTargets = totalTargets;
    this.requiredScore = requiredScore;
    this.scoredTargetIds = new Set();
    this.targetPoints = 0;
    this.accuracyBonus = 0;
    this.completionBonus = 0;
    this.timerBonus = 0;
  }

  /**
   * Awards placement + accuracy points for a target at most once.
   * @param {number} targetId
   * @param {number} accuracyRatio Normalized accuracy in [0, 1]
   * @returns {{ awarded: boolean, pointsAdded: number, accuracyPts: number }}
   */
  awardTarget(targetId, accuracyRatio = 0.5) {
    if (this.scoredTargetIds.has(targetId)) {
      return { awarded: false, pointsAdded: 0, accuracyPts: 0 };
    }

    this.scoredTargetIds.add(targetId);
    const basePts = 250;
    const clampedAcc = Math.max(0, Math.min(1, accuracyRatio));
    const accuracyPts = Math.round(clampedAcc * 150);

    this.targetPoints += basePts;
    this.accuracyBonus += accuracyPts;

    return {
      awarded: true,
      pointsAdded: basePts + accuracyPts,
      accuracyPts
    };
  }

  /**
   * Finalizes completion and remaining-time bonuses when all targets are secured.
   * @param {number} timeRemaining Seconds left on the countdown
   * @returns {{ targetPoints: number, accuracyBonus: number, completionBonus: number, timerBonus: number, totalScore: number, meetsRequirement: boolean }}
   */
  finalizeLevel(timeRemaining) {
    if (this.completionBonus === 0) {
      this.completionBonus = 500 * this.levelId;
      this.timerBonus = Math.max(0, Math.round(timeRemaining) * 15);
    }

    const totalScore = this.getTotalScore();
    return {
      targetPoints: this.targetPoints,
      accuracyBonus: this.accuracyBonus,
      completionBonus: this.completionBonus,
      timerBonus: this.timerBonus,
      totalScore,
      meetsRequirement: totalScore >= this.requiredScore
    };
  }

  getCompletedCount() {
    return this.scoredTargetIds.size;
  }

  getRemainingCount() {
    return Math.max(0, this.totalTargets - this.scoredTargetIds.size);
  }

  getTotalScore() {
    return this.targetPoints + this.accuracyBonus + this.completionBonus + this.timerBonus;
  }
}
