import { PHYSICS_CONFIG } from '../core/config.js';
import { dot, length, sub } from '../utils/vector.js';

/**
 * Advances entity positions and resolves wall and entity-to-entity collisions.
 * Returns the number of collisions resolved during this step.
 *
 * @param {Array<import('../entities/entity.js').Entity>} entities
 * @param {{ left: number, top: number, right: number, bottom: number }} bounds
 * @param {number} dt
 * @param {{
 *   onWallHit?: (side: 'left' | 'right' | 'top' | 'bottom', x: number, y: number) => void,
 * }=} options
 * @returns {number}
 */
export function stepPhysics(entities, bounds, dt, options = {}) {
  let collisions = 0;

  for (const entity of entities) {
    entity.x += entity.vx * dt;
    entity.y += entity.vy * dt;

    collisions += resolveWallCollision(entity, bounds, options.onWallHit);
  }

  for (let i = 0; i < entities.length; i += 1) {
    for (let j = i + 1; j < entities.length; j += 1) {
      if (resolveEntityCollision(entities[i], entities[j])) {
        collisions += 1;
      }
    }
  }

  return collisions;
}

/**
 * @param {import('../entities/entity.js').Entity} entity
 * @param {{ left: number, top: number, right: number, bottom: number }} bounds
 * @param {((side: 'left' | 'right' | 'top' | 'bottom', x: number, y: number) => void)=} onWallHit
 * @returns {number}
 */
function resolveWallCollision(entity, bounds, onWallHit) {
  const e = entity.restitution ?? PHYSICS_CONFIG.restitution;
  let hits = 0;

  if (entity.x - entity.radius < bounds.left) {
    entity.x = bounds.left + entity.radius;
    entity.vx = Math.abs(entity.vx) * e;
    hits += 1;
    onWallHit?.('left', bounds.left, entity.y);
  } else if (entity.x + entity.radius > bounds.right) {
    entity.x = bounds.right - entity.radius;
    entity.vx = -Math.abs(entity.vx) * e;
    hits += 1;
    onWallHit?.('right', bounds.right, entity.y);
  }

  if (entity.y - entity.radius < bounds.top) {
    entity.y = bounds.top + entity.radius;
    entity.vy = Math.abs(entity.vy) * e;
    hits += 1;
    onWallHit?.('top', entity.x, bounds.top);
  } else if (entity.y + entity.radius > bounds.bottom) {
    entity.y = bounds.bottom - entity.radius;
    entity.vy = -Math.abs(entity.vy) * e;
    hits += 1;
    onWallHit?.('bottom', entity.x, bounds.bottom);
  }

  return hits;
}

/**
 * @param {import('../entities/entity.js').Entity} a
 * @param {import('../entities/entity.js').Entity} b
 * @returns {boolean}
 */
function resolveEntityCollision(a, b) {
  const delta = sub(b, a);
  const dist = length(delta);
  const minDist = a.radius + b.radius;

  if (dist === 0 || dist >= minDist) return false;

  const normal = { x: delta.x / dist, y: delta.y / dist };
  const overlap = minDist - dist;
  const totalMass = a.mass + b.mass;

  // Separate overlapping entities proportionally by mass.
  a.x -= normal.x * overlap * (b.mass / totalMass);
  a.y -= normal.y * overlap * (b.mass / totalMass);
  b.x += normal.x * overlap * (a.mass / totalMass);
  b.y += normal.y * overlap * (a.mass / totalMass);

  const relVel = { x: b.vx - a.vx, y: b.vy - a.vy };
  const velAlongNormal = dot(relVel, normal);
  if (velAlongNormal > 0) return true;

  const e = PHYSICS_CONFIG.restitution;
  const impulse = (-(1 + e) * velAlongNormal) / (1 / a.mass + 1 / b.mass);

  a.vx -= (impulse / a.mass) * normal.x;
  a.vy -= (impulse / a.mass) * normal.y;
  b.vx += (impulse / b.mass) * normal.x;
  b.vy += (impulse / b.mass) * normal.y;

  return true;
}
