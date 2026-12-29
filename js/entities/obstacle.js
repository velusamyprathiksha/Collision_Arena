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
 * Creates fixed obstacles for levels that include them.
 * Level 2 ('orbital-pulse') places 3 tactical pillars creating rebound lanes
 * while keeping clear spacing from the player, targets, and goal zones.
 *
 * @param {{ left: number, top: number, right: number, bottom: number, width: number, height: number, centerX: number, centerY: number }} bounds
 * @param {string} levelId
 * @param {string=} accentColor
 * @returns {Obstacle[]}
 */
export function createObstaclesForLevel(bounds, levelId, accentColor = '#818cf8') {
  if (levelId !== 'orbital-pulse') {
    return [];
  }

  const pillarRadius = Math.max(18, Math.min(26, Math.round(Math.min(bounds.width, bounds.height) * 0.048)));
  const offsetX = Math.max(85, bounds.width * 0.19);
  const offsetY = Math.max(68, bounds.height * 0.23);

  return [
    // Upper-left tactical bumper
    new Obstacle({
      x: bounds.centerX - offsetX,
      y: bounds.centerY - offsetY,
      radius: pillarRadius,
      color: accentColor,
    }),
    // Lower-right tactical bumper
    new Obstacle({
      x: bounds.centerX + offsetX,
      y: bounds.centerY + offsetY,
      radius: pillarRadius,
      color: accentColor,
    }),
    // Center-top / center-bottom divider posts? Keep center clear for player spawn,
    // place a third smaller bumper on the lower-left / upper-right diagonal or center-top.
    new Obstacle({
      x: bounds.centerX,
      y: bounds.top + Math.max(pillarRadius + 36, bounds.height * 0.2),
      radius: Math.max(16, pillarRadius - 4),
      color: accentColor,
    }),
  ];
}
