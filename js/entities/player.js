import { PLAYER_CONFIG } from '../core/config.js';
import { Entity } from './entity.js';

/**
 * User-controlled arena player with smooth acceleration, drag, facing angle,
 * and a lightweight motion trail.
 */
export class Player extends Entity {
  /**
   * @param {{
   *   x: number,
   *   y: number,
   *   color?: string,
   * }} options
   */
  constructor({ x, y, color = PLAYER_CONFIG.color }) {
    super({
      x,
      y,
      vx: 0,
      vy: 0,
      radius: PLAYER_CONFIG.radius,
      mass: PLAYER_CONFIG.mass,
      restitution: PLAYER_CONFIG.restitution,
      contactFriction: PLAYER_CONFIG.contactFriction,
      useCustomDrag: true,
      color,
    });

    this.isPlayer = true;
    this.facingAngle = -Math.PI / 2;
    this.thrusting = false;
    /** @type {Array<{ x: number, y: number }>} */
    this.trail = [];
  }

  /**
   * Updates velocity based on a normalized input vector and frame delta.
   * @param {{ x: number, y: number }} inputDir
   * @param {number} dt
   * @param {number=} speedMultiplier
   */
  applyMovement(inputDir, dt, speedMultiplier = 1) {
    const maxSpeed = PLAYER_CONFIG.maxSpeed * speedMultiplier;
    const isMoving = inputDir.x !== 0 || inputDir.y !== 0;
    this.thrusting = isMoving;

    if (isMoving) {
      const accel = PLAYER_CONFIG.acceleration * speedMultiplier;
      this.vx += inputDir.x * accel * dt;
      this.vy += inputDir.y * accel * dt;

      // Apply light perpendicular damping for snappy direction changes.
      const turnDrag = Math.exp(-3.5 * dt);
      const targetSpeed = Math.hypot(this.vx, this.vy);
      if (targetSpeed > maxSpeed) {
        const scale = maxSpeed / targetSpeed;
        this.vx *= scale;
        this.vy *= scale;
      } else {
        // Gentle blend toward input direction so reversals feel crisp.
        const desiredVx = inputDir.x * targetSpeed;
        const desiredVy = inputDir.y * targetSpeed;
        this.vx = this.vx * turnDrag + desiredVx * (1 - turnDrag);
        this.vy = this.vy * turnDrag + desiredVy * (1 - turnDrag);
      }

      this.facingAngle = Math.atan2(inputDir.y, inputDir.x);
    } else {
      const damping = Math.exp(-PLAYER_CONFIG.drag * dt);
      this.vx *= damping;
      this.vy *= damping;

      if (Math.hypot(this.vx, this.vy) < 4) {
        this.vx = 0;
        this.vy = 0;
      }
    }
  }

  /**
   * Stores the current position for the thruster trail.
   * @param {boolean} reducedEffects
   */
  recordTrail(reducedEffects) {
    if (reducedEffects) {
      if (this.trail.length > 0) this.trail.length = 0;
      return;
    }

    const speed = Math.hypot(this.vx, this.vy);
    if (speed < 12) {
      if (this.trail.length > 0) this.trail.shift();
      return;
    }

    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > PLAYER_CONFIG.trailLength) {
      this.trail.shift();
    }
  }
}
