/**
 * Represents the player-controlled striker orb in the arena.
 */
export class Player {
  /**
   * @param {object} config
   * @param {number} config.x
   * @param {number} config.y
   * @param {number} [config.radius]
   * @param {number} [config.mass]
   */
  constructor({ x, y, radius = 22, mass = 2.2 }) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = radius;
    this.mass = mass;
    this.acceleration = 1480;
    this.deceleration = 4.6;
    this.friction = 1.6;
    this.maxSpeed = 460;
    this.restitution = 0.86;
    this.trail = [];
  }

  /**
   * Records recent positions for rendering a crisp motion trail.
   */
  recordTrail() {
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > 45) {
      this.trail.push({ x: this.x, y: this.y });
      if (this.trail.length > 10) {
        this.trail.shift();
      }
    } else if (this.trail.length > 0) {
      this.trail.shift();
    }
  }
}
