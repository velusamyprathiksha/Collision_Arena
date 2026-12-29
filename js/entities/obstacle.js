import { Entity } from './entity.js';

/**
 * Fixed (immovable) arena obstacle that deflects the player and movable targets.
 */
export class Obstacle extends Entity {
  /**
   * @param {{
   *   x: number,
   *   y: number,
   *   radius?: number,
   *   restitution?: number,
   *   color?: string,
   * }} options
   */
  constructor({
    x,
    y,
    radius = 24,
    restitution = 0.85,
    color = '#64748b',
  }) {
    super({
      x,
      y,
      vx: 0,
      vy: 0,
      radius,
      mass: Infinity,
      restitution,
      contactFriction: 0.3,
      color,
    });

    this.isObstacle = true;
  }
}

/**
 * Shifting (kinematic) arena barrier that patrols smoothly along a linear track.
 * Has infinite mass so it cannot be pushed, while imparting its velocity on impact.
 */
export class MovingObstacle extends Obstacle {
  /**
   * @param {{
   *   startX: number,
   *   startY: number,
   *   endX: number,
   *   endY: number,
   *   radius?: number,
   *   speed?: number,
   *   phase?: number,
   *   color?: string,
   * }} options
   */
  constructor({
    startX,
    startY,
    endX,
    endY,
    radius = 18,
    speed = 1.4,
    phase = 0,
    color = '#a855f7',
  }) {
    const initialT = 0.5 + 0.5 * Math.sin(phase);
    super({
      x: startX + (endX - startX) * initialT,
      y: startY + (endY - startY) * initialT,
      radius,
      restitution: 0.92,
      color,
    });

    this.isMovingObstacle = true;
    this.startX = startX;
    this.startY = startY;
    this.endX = endX;
    this.endY = endY;
    this.speed = speed;
    this.phase = phase;
    this._time = 0;
  }

  /**
   * Advances the barrier along its patrol track and updates instantaneous velocity.
   * @param {number} dt
   */
  update(dt) {
    if (dt <= 0) return;
    this._time += dt;

    const prevX = this.x;
    const prevY = this.y;
    const t = 0.5 + 0.5 * Math.sin(this._time * this.speed + this.phase);

    this.x = this.startX + (this.endX - this.startX) * t;
    this.y = this.startY + (this.endY - this.startY) * t;
    this.vx = (this.x - prevX) / dt;
    this.vy = (this.y - prevY) / dt;
  }
}

/**
 * Creates fixed and shifting obstacles for levels that include them.
 * Level 2 ('orbital-pulse') places 2 fixed pillars and 2 shifting barriers
 * creating dynamic timing lanes without blocking spawns.
 *
 * @param {{ left: number, top: number, right: number, bottom: number, width: number, height: number, centerX: number, centerY: number }} bounds
 * @param {string} levelId
 * @param {string=} accentColor
 * @returns {Array<Obstacle | MovingObstacle>}
 */
export function createObstaclesForLevel(bounds, levelId, accentColor = '#818cf8') {
  if (levelId === 'kinetic-core') {
    const shiftRadius = Math.max(
      14,
      Math.min(20, Math.round(Math.min(bounds.width, bounds.height) * 0.038))
    );
    const laneX = Math.max(70, bounds.width * 0.16);
    const spanY = Math.max(46, bounds.height * 0.25);
    const spanX = Math.max(68, bounds.width * 0.22);
    const laneY = Math.max(48, bounds.height * 0.2);

    return [
      // Left vertical sweeper
      new MovingObstacle({
        startX: bounds.centerX - laneX,
        startY: bounds.centerY - spanY,
        endX: bounds.centerX - laneX,
        endY: bounds.centerY + spanY,
        radius: shiftRadius,
        speed: 1.85,
        phase: 0,
        color: accentColor,
      }),
      // Right vertical sweeper (anti-phase)
      new MovingObstacle({
        startX: bounds.centerX + laneX,
        startY: bounds.centerY - spanY,
        endX: bounds.centerX + laneX,
        endY: bounds.centerY + spanY,
        radius: shiftRadius,
        speed: 1.85,
        phase: Math.PI,
        color: accentColor,
      }),
      // Upper horizontal sweeper
      new MovingObstacle({
        startX: bounds.centerX - spanX,
        startY: bounds.centerY - laneY,
        endX: bounds.centerX + spanX,
        endY: bounds.centerY - laneY,
        radius: shiftRadius,
        speed: 1.65,
        phase: Math.PI / 2,
        color: '#f472b6',
      }),
      // Lower horizontal sweeper (anti-phase)
      new MovingObstacle({
        startX: bounds.centerX - spanX,
        startY: bounds.centerY + laneY,
        endX: bounds.centerX + spanX,
        endY: bounds.centerY + laneY,
        radius: shiftRadius,
        speed: 1.65,
        phase: (Math.PI * 3) / 2,
        color: '#f472b6',
      }),
    ];
  }

  if (levelId !== 'orbital-pulse') {
    return [];
  }

  const pillarRadius = Math.max(
    18,
    Math.min(24, Math.round(Math.min(bounds.width, bounds.height) * 0.045))
  );
  const offsetX = Math.max(85, bounds.width * 0.22);
  const offsetY = Math.max(68, bounds.height * 0.24);

  const shiftRadius = Math.max(15, pillarRadius - 4);
  const laneSpanY = Math.max(48, bounds.height * 0.22);

  return [
    // Fixed upper-left tactical pillar
    new Obstacle({
      x: bounds.centerX - offsetX,
      y: bounds.centerY - offsetY,
      radius: pillarRadius,
      color: accentColor,
    }),
    // Fixed lower-right tactical pillar
    new Obstacle({
      x: bounds.centerX + offsetX,
      y: bounds.centerY + offsetY,
      radius: pillarRadius,
      color: accentColor,
    }),
    // Shifting barrier patrolling the left-mid vertical lane
    new MovingObstacle({
      startX: bounds.centerX - Math.max(58, bounds.width * 0.13),
      startY: bounds.centerY - laneSpanY,
      endX: bounds.centerX - Math.max(58, bounds.width * 0.13),
      endY: bounds.centerY + laneSpanY,
      radius: shiftRadius,
      speed: 1.55,
      phase: 0,
      color: '#c084fc',
    }),
    // Shifting barrier patrolling the right-mid vertical lane (anti-phase)
    new MovingObstacle({
      startX: bounds.centerX + Math.max(58, bounds.width * 0.13),
      startY: bounds.centerY - laneSpanY,
      endX: bounds.centerX + Math.max(58, bounds.width * 0.13),
      endY: bounds.centerY + laneSpanY,
      radius: shiftRadius,
      speed: 1.55,
      phase: Math.PI,
      color: '#c084fc',
    }),
  ];
}
