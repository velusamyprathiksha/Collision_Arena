import { magnitude } from '../utils/helpers.js';

/**
 * Handles acceleration, deceleration, exponential friction, velocity limits,
 * and delta-time integration for movable circular bodies.
 */
export class MovementSystem {
  /**
   * Applies directional acceleration or passive deceleration to an entity,
   * clamps velocity to maxSpeed, and integrates position over dt.
   * @param {object} entity
   * @param {{ x: number, y: number }} inputVec
   * @param {number} dt
   */
  static updatePlayer(entity, inputVec, dt) {
    const hasInput = Math.abs(inputVec.x) > 0.001 || Math.abs(inputVec.y) > 0.001;

    if (hasInput) {
      entity.vx += inputVec.x * entity.acceleration * dt;
      entity.vy += inputVec.y * entity.acceleration * dt;
    } else {
      const decelFactor = Math.exp(-entity.deceleration * dt);
      entity.vx *= decelFactor;
      entity.vy *= decelFactor;
    }

    // Apply ambient surface friction
    const frictionFactor = Math.exp(-entity.friction * dt);
    entity.vx *= frictionFactor;
    entity.vy *= frictionFactor;

    MovementSystem.clampVelocity(entity);
    entity.x += entity.vx * dt;
    entity.y += entity.vy * dt;
  }

  /**
   * Updates passive bodies (such as targets) with friction, velocity limit, and position integration.
   * @param {object} entity
   * @param {number} dt
   */
  static updateBody(entity, dt) {
    const friction = entity.friction ?? 2.2;
    const damping = Math.exp(-friction * dt);
    entity.vx *= damping;
    entity.vy *= damping;

    if (Math.hypot(entity.vx, entity.vy) < 2.5) {
      entity.vx = 0;
      entity.vy = 0;
    }

    MovementSystem.clampVelocity(entity);
    entity.x += entity.vx * dt;
    entity.y += entity.vy * dt;
  }

  /**
   * Enforces maximum speed on an entity.
   * @param {object} entity
   */
  static clampVelocity(entity) {
    const maxSpeed = entity.maxSpeed ?? 520;
    const speed = magnitude(entity.vx, entity.vy);
    if (speed > maxSpeed) {
      const scale = maxSpeed / speed;
      entity.vx *= scale;
      entity.vy *= scale;
    }
  }
}
