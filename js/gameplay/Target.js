import { TARGET_PALETTE } from '../utils/helpers.js';

/**
 * Represents a movable physics target orb linked to a specific scoring zone.
 */
export class Target {
  /**
   * @param {object} config
   * @param {number} config.id
   * @param {number} config.x
   * @param {number} config.y
   * @param {number} [config.radius]
   * @param {number} [config.mass]
   * @param {number} config.assignedZoneId
   */
  constructor({ id, x, y, radius = 19, mass = 1.4, assignedZoneId }) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = radius;
    this.mass = mass;
    this.friction = 2.05;
    this.maxSpeed = 520;
    this.restitution = 0.85;
    this.assignedZoneId = assignedZoneId;
    this.completed = false;
    this.dockTimer = 0;
    this.inWrongZone = false;
    this.palette = TARGET_PALETTE[(id - 1) % TARGET_PALETTE.length];
  }

  /**
   * Locks the target cleanly into its assigned scoring zone.
   * @param {{ x: number, y: number }} zone
   */
  markCompleted(zone) {
    this.completed = true;
    this.vx = 0;
    this.vy = 0;
    this.x = zone.x;
    this.y = zone.y;
    this.dockTimer = 1;
    this.inWrongZone = false;
  }
}
