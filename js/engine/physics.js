import { PHYSICS_CONFIG } from '../core/config.js';

/**
 * Fixed-timestep 2D rigid-disc physics engine supporting:
 * - Symplectic Euler integration with force accumulation
 * - Surface damping, rolling resistance, and angular spin damping
 * - Sweep-and-prune broad-phase + exact circle-circle narrow-phase detection
 * - Baumgarte positional correction (prevents sinking & resting jitter)
 * - Combined restitution bouncing with micro-bounce suppression
 * - Coulomb tangential friction impulse & spin exchange (wall + disc-disc)
 */
export class PhysicsWorld {
  constructor(config = PHYSICS_CONFIG) {
    this.config = config;
    this._accumulator = 0;
  }

  /** Resets the fixed-timestep accumulator (call on pause/reset). */
  reset() {
    this._accumulator = 0;
  }

  /**
   * Steps the simulation using fixed-size sub-steps for stable, tunnel-free physics.
   * Returns total collision count resolved during this frame.
   *
   * @param {Array<any>} entities
   * @param {{ left: number, top: number, right: number, bottom: number }} bounds
   * @param {number} dt
   * @param {{
   *   enableFriction?: boolean,
   *   onWallHit?: (side: 'left' | 'right' | 'top' | 'bottom', x: number, y: number, impactSpeed: number) => void,
   *   onCollision?: (a: any, b: any, impactSpeed: number, x: number, y: number) => void,
   * }=} options
   * @returns {number}
   */
  step(entities, bounds, dt, options = {}) {
    const fixedStep = this.config.fixedStep;
    const maxSubSteps = this.config.maxSubSteps;

    this._accumulator += Math.min(Math.max(dt, 0), this.config.maxDeltaTime);

    let steps = 0;
    let totalCollisions = 0;

    while (this._accumulator >= fixedStep && steps < maxSubSteps) {
      totalCollisions += stepPhysics(entities, bounds, fixedStep, options, this.config);
      this._accumulator -= fixedStep;
      steps += 1;
    }

    // Prevent spiral of death if the tab stuttered heavily.
    if (steps === maxSubSteps && this._accumulator > fixedStep) {
      this._accumulator = 0;
    }

    return totalCollisions;
  }
}

/**
 * Executes a single physics step on an array of circular entities.
 * Kept exported for direct calls (such as ambient menu nodes).
 *
 * @param {Array<any>} entities
 * @param {{ left: number, top: number, right: number, bottom: number }} bounds
 * @param {number} dt
 * @param {{
 *   enableFriction?: boolean,
 *   restitutionOverride?: number,
 *   onWallHit?: (side: 'left' | 'right' | 'top' | 'bottom', x: number, y: number, impactSpeed: number) => void,
 *   onCollision?: (a: any, b: any, impactSpeed: number, x: number, y: number) => void,
 * }=} options
 * @param {typeof PHYSICS_CONFIG=} config
 * @returns {number}
 */
export function stepPhysics(
  entities,
  bounds,
  dt,
  options = {},
  config = PHYSICS_CONFIG
) {
  if (!entities.length || dt <= 0) return 0;

  const enableFriction = options.enableFriction ?? true;
  let collisions = 0;

  // 1. Integrate forces, friction, velocity, position, and angular spin.
  for (const entity of entities) {
    integrateEntity(entity, dt, enableFriction, config);
    collisions += resolveWallCollision(entity, bounds, options, config);
  }

  // 2. Sweep-and-prune broad-phase sorted by min X edge.
  if (entities.length > 1) {
    const sorted = entities.slice().sort((a, b) => a.x - a.radius - (b.x - b.radius));

    for (let i = 0; i < sorted.length; i += 1) {
      const a = sorted[i];
      const maxAx = a.x + a.radius;

      for (let j = i + 1; j < sorted.length; j += 1) {
        const b = sorted[j];
        // Once b's left edge passes a's right edge, no further pairs can overlap a.
        if (b.x - b.radius > maxAx) break;

        if (resolveEntityCollision(a, b, options, config)) {
          collisions += 1;
        }
      }
    }
  }

  return collisions;
}

function getInvMass(entity) {
  if (typeof entity.invMass === 'number') return entity.invMass;
  if (!Number.isFinite(entity.mass) || entity.mass <= 0) return 0;
  return 1 / entity.mass;
}

function getInvInertia(entity) {
  if (typeof entity.invInertia === 'number') return entity.invInertia;
  const invMass = getInvMass(entity);
  if (invMass === 0 || !entity.radius) return 0;
  return (2 * invMass) / (entity.radius * entity.radius);
}

function integrateEntity(entity, dt, enableFriction, config) {
  if (typeof entity.hitFlash === 'number' && entity.hitFlash > 0) {
    entity.hitFlash = Math.max(0, entity.hitFlash - 4.5 * dt);
  }

  const invMass = getInvMass(entity);
  if (invMass === 0) {
    entity.clearForces?.();
    return;
  }

  // Apply accumulated external forces.
  if (entity.fx || entity.fy) {
    entity.vx += entity.fx * invMass * dt;
    entity.vy += entity.fy * invMass * dt;
    entity.clearForces?.();
  }

  // Realistic linear friction & rolling resistance (skip custom-drag player).
  if (enableFriction && !entity.useCustomDrag) {
    const dragCoeff = entity.friction ?? config.surfaceFriction;
    const linearFactor = Math.exp(-dragCoeff * dt);
    entity.vx *= linearFactor;
    entity.vy *= linearFactor;

    const speed = Math.hypot(entity.vx, entity.vy);
    if (speed > 0) {
      const decel = config.rollingFriction * dt;
      if (speed <= decel || speed < config.sleepSpeed) {
        entity.vx = 0;
        entity.vy = 0;
      } else {
        const scale = (speed - decel) / speed;
        entity.vx *= scale;
        entity.vy *= scale;
      }
    }

    if (typeof entity.angularVelocity === 'number' && entity.angularVelocity !== 0) {
      entity.angularVelocity *= Math.exp(-1.8 * dt);
      if (Math.abs(entity.angularVelocity) < 0.02) {
        entity.angularVelocity = 0;
      }
    }
  }

  // Global speed ceiling for numerical stability.
  const currentSpeed = Math.hypot(entity.vx, entity.vy);
  if (currentSpeed > config.maxEntitySpeed) {
    const clampScale = config.maxEntitySpeed / currentSpeed;
    entity.vx *= clampScale;
    entity.vy *= clampScale;
  }

  // Semi-implicit Euler position & rotation update.
  entity.x += entity.vx * dt;
  entity.y += entity.vy * dt;

  if (typeof entity.angle === 'number' && typeof entity.angularVelocity === 'number') {
    entity.angle += entity.angularVelocity * dt;
  }
}

function resolveWallCollision(entity, bounds, options, config) {
  const invMass = getInvMass(entity);
  if (invMass === 0) return 0;

  const baseRestitution =
    options.restitutionOverride ??
    entity.restitution ??
    config.restitution;
  const wallRestitution =
    options.restitutionOverride !== undefined
      ? options.restitutionOverride
      : Math.min(baseRestitution, config.wallRestitution);
  const mu = options.enableFriction === false
    ? 0
    : (entity.contactFriction ?? config.contactFriction);

  let hits = 0;

  // Helper to apply normal bounce + tangential wall friction & spin coupling.
  const bounceWall = (side, nx, ny, contactX, contactY) => {
    const vDotN = entity.vx * nx + entity.vy * ny;
    if (vDotN >= 0) return;

    const impactSpeed = -vDotN;
    const e = impactSpeed < config.minBounceSpeed ? 0 : wallRestitution;

    // Normal impulse (wall has infinite mass).
    const jn = -(1 + e) * vDotN / invMass;
    entity.vx += jn * invMass * nx;
    entity.vy += jn * invMass * ny;

    // Tangential Coulomb friction along wall surface.
    if (mu > 0) {
      const tx = -ny;
      const ty = nx;
      const angular = entity.angularVelocity ?? 0;
      const vt = entity.vx * tx + entity.vy * ty - angular * entity.radius;
      const invInertia = getInvInertia(entity);
      const effectiveMassInv = invMass + entity.radius * entity.radius * invInertia;

      let jt = -vt / effectiveMassInv;
      const maxFriction = mu * jn;
      jt = Math.max(-maxFriction, Math.min(maxFriction, jt));

      entity.vx += jt * invMass * tx;
      entity.vy += jt * invMass * ty;
      if (typeof entity.angularVelocity === 'number') {
        entity.angularVelocity -= entity.radius * jt * invInertia;
      }
    }

    if (typeof entity.hitFlash === 'number' && impactSpeed > 35) {
      entity.hitFlash = Math.max(entity.hitFlash, Math.min(1, impactSpeed / 320));
    }

    hits += 1;
    options.onWallHit?.(side, contactX, contactY, impactSpeed);
  };

  if (entity.x - entity.radius < bounds.left) {
    entity.x = bounds.left + entity.radius;
    bounceWall('left', 1, 0, bounds.left, entity.y);
  } else if (entity.x + entity.radius > bounds.right) {
    entity.x = bounds.right - entity.radius;
    bounceWall('right', -1, 0, bounds.right, entity.y);
  }

  if (entity.y - entity.radius < bounds.top) {
    entity.y = bounds.top + entity.radius;
    bounceWall('top', 0, 1, entity.x, bounds.top);
  } else if (entity.y + entity.radius > bounds.bottom) {
    entity.y = bounds.bottom - entity.radius;
    bounceWall('bottom', 0, -1, entity.x, bounds.bottom);
  }

  return hits;
}

function resolveEntityCollision(a, b, options, config) {
  const invMassA = getInvMass(a);
  const invMassB = getInvMass(b);
  const invMassSum = invMassA + invMassB;
  if (invMassSum === 0) return false;

  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const minDist = a.radius + b.radius;
  const distSq = dx * dx + dy * dy;

  if (distSq >= minDist * minDist) return false;

  // Handle exact center overlap gracefully with a deterministic normal.
  const dist = Math.sqrt(distSq);
  const nx = dist > 1e-6 ? dx / dist : 1;
  const ny = dist > 1e-6 ? dy / dist : 0;
  const penetration = minDist - dist;

  // Contact point on the line between centers.
  const contactX = a.x + nx * (a.radius - penetration * 0.5);
  const contactY = a.y + ny * (a.radius - penetration * 0.5);

  // Positional correction (Baumgarte slop) to remove overlap without jitter.
  const correctionMag =
    (Math.max(penetration - config.slop, 0) / invMassSum) *
    config.positionCorrectionPercent;
  const corrX = correctionMag * nx;
  const corrY = correctionMag * ny;

  a.x -= corrX * invMassA;
  a.y -= corrY * invMassA;
  b.x += corrX * invMassB;
  b.y += corrY * invMassB;

  // Relative velocity along the contact normal.
  const rvx = b.vx - a.vx;
  const rvy = b.vy - a.vy;
  const velAlongNormal = rvx * nx + rvy * ny;

  if (velAlongNormal > 0) return true;

  const impactSpeed = -velAlongNormal;
  const eA = options.restitutionOverride ?? a.restitution ?? config.restitution;
  const eB = options.restitutionOverride ?? b.restitution ?? config.restitution;
  const e = impactSpeed < config.minBounceSpeed ? 0 : Math.min(eA, eB);

  // Normal bounce impulse.
  const jn = (-(1 + e) * velAlongNormal) / invMassSum;
  const impulseX = jn * nx;
  const impulseY = jn * ny;

  a.vx -= impulseX * invMassA;
  a.vy -= impulseY * invMassA;
  b.vx += impulseX * invMassB;
  b.vy += impulseY * invMassB;

  // Coulomb tangential friction impulse with rotational spin coupling.
  const enableFriction = options.enableFriction ?? true;
  if (enableFriction) {
    const muA = a.contactFriction ?? config.contactFriction;
    const muB = b.contactFriction ?? config.contactFriction;
    const mu = Math.sqrt(muA * muB);

    if (mu > 0) {
      const tx = -ny;
      const ty = nx;

      const angA = a.angularVelocity ?? 0;
      const angB = b.angularVelocity ?? 0;
      const invIA = getInvInertia(a);
      const invIB = getInvInertia(b);

      // Tangential relative velocity at the contact point including disc spin.
      const vt =
        (b.vx - a.vx) * tx +
        (b.vy - a.vy) * ty -
        (angB * b.radius + angA * a.radius);

      const denom =
        invMassSum +
        a.radius * a.radius * invIA +
        b.radius * b.radius * invIB;

      if (denom > 0) {
        let jt = -vt / denom;
        const maxFriction = mu * jn;
        jt = Math.max(-maxFriction, Math.min(maxFriction, jt));

        a.vx -= jt * invMassA * tx;
        a.vy -= jt * invMassA * ty;
        b.vx += jt * invMassB * tx;
        b.vy += jt * invMassB * ty;

        if (typeof a.angularVelocity === 'number') {
          a.angularVelocity -= a.radius * jt * invIA;
        }
        if (typeof b.angularVelocity === 'number') {
          b.angularVelocity -= b.radius * jt * invIB;
        }
      }
    }
  }

  // Trigger brief visual impact flash on fast hits.
  if (impactSpeed > 30) {
    const flash = Math.min(1, impactSpeed / 280);
    if (typeof a.hitFlash === 'number') a.hitFlash = Math.max(a.hitFlash, flash);
    if (typeof b.hitFlash === 'number') b.hitFlash = Math.max(b.hitFlash, flash);
  }

  options.onCollision?.(a, b, impactSpeed, contactX, contactY);
  return true;
}
