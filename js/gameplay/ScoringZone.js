import { distance, TARGET_PALETTE } from '../utils/helpers.js';

/**
 * Glowing circular scoring zone that accepts its matching target orb
 * when positioned accurately at a controlled speed.
 */
export class ScoringZone {
  /**
   * @param {object} config
   * @param {number} config.id
   * @param {number} config.x
   * @param {number} config.y
   * @param {number} [config.radius]
   * @param {number} [config.captureSpeedLimit]
   * @param {number} [config.settleDuration]
   */
  constructor({ id, x, y, radius = 34, captureSpeedLimit = 220, settleDuration = 0.12 }) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.captureSpeedLimit = captureSpeedLimit;
    this.settleDuration = settleDuration;
    this.occupied = false;
    this.pulsePhase = id * 0.9;
    this.palette = TARGET_PALETTE[(id - 1) % TARGET_PALETTE.length];
  }

  /**
   * Checks if a target center lies inside the zone's capture radius.
   * @param {object} target
   * @returns {boolean}
   */
  containsTarget(target) {
    return distance(this.x, this.y, target.x, target.y) <= this.radius;
  }

  /**
   * Computes normalized center accuracy in [0, 1] (1 = dead center).
   * @param {object} target
   * @returns {number}
   */
  computeAccuracy(target) {
    const dist = distance(this.x, this.y, target.x, target.y);
    return Math.max(0, Math.min(1, 1 - dist / this.radius));
  }

  /**
   * Evaluates all targets against this zone and returns any newly captured target + accuracy.
   * @param {Array<object>} targets
   * @param {number} dt
   * @returns {{ target: object, accuracy: number } | null}
   */
  evaluate(targets, dt) {
    this.pulsePhase += dt * 3;
    if (this.occupied) return null;

    for (const target of targets) {
      if (target.completed) continue;

      if (this.containsTarget(target)) {
        if (target.assignedZoneId !== this.id) {
          target.inWrongZone = true;
          continue;
        }

        const speed = Math.hypot(target.vx, target.vy);
        if (speed <= this.captureSpeedLimit) {
          target.dockTimer += dt;
          if (target.dockTimer >= this.settleDuration) {
            const accuracy = this.computeAccuracy(target);
            this.occupied = true;
            target.markCompleted(this);
            return { target, accuracy };
          }
        } else {
          target.dockTimer = Math.max(0, target.dockTimer - dt * 2);
        }
      } else if (target.assignedZoneId === this.id) {
        target.dockTimer = 0;
      }
    }

    return null;
  }
}
