let nextEntityId = 1;

/**
 * Base circular rigid-body entity for the Collision Arena.
 */
export class Entity {
  /**
   * @param {{
   *   x: number,
   *   y: number,
   *   vx?: number,
   *   vy?: number,
   *   radius?: number,
   *   mass?: number,
   *   restitution?: number | null,
   *   friction?: number | null,
   *   contactFriction?: number | null,
   *   angle?: number,
   *   angularVelocity?: number,
   *   useCustomDrag?: boolean,
   *   color?: string,
   * }} options
   */
  constructor({
    x,
    y,
    vx = 0,
    vy = 0,
    radius = 18,
    mass = null,
    restitution = null,
    friction = null,
    contactFriction = null,
    angle = 0,
    angularVelocity = 0,
    useCustomDrag = false,
    color = '#38bdf8',
  }) {
    this.id = nextEntityId++;
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.radius = radius;

    // Derive mass from disc area when not explicitly specified.
    const computedMass = Math.max(0.25, (radius * radius) / 256);
    this.mass = mass ?? computedMass;
    this.isStatic = !Number.isFinite(this.mass) || this.mass <= 0;
    this.invMass = this.isStatic ? 0 : 1 / this.mass;

    // Moment of inertia for a solid 2D disc: I = 0.5 * m * r^2
    this.inertia = this.isStatic ? Infinity : 0.5 * this.mass * radius * radius;
    this.invInertia = this.isStatic ? 0 : 1 / this.inertia;

    /** Optional per-entity overrides (null falls back to PHYSICS_CONFIG). */
    this.restitution = restitution;
    this.friction = friction;
    this.contactFriction = contactFriction;
    this.useCustomDrag = useCustomDrag;

    // Rotational state for realistic glancing collisions
    this.angle = angle;
    this.angularVelocity = angularVelocity;

    // Accumulated force for the current physics sub-step
    this.fx = 0;
    this.fy = 0;

    // Visual feedback intensity (0..1) decayed by the physics engine
    this.hitFlash = 0;

    this.color = color;
  }

  /**
   * Accumulates a force vector (Newtons-equivalent in px·mass/s²) for the next step.
   * @param {number} fx
   * @param {number} fy
   */
  applyForce(fx, fy) {
    if (this.isStatic) return;
    this.fx += fx;
    this.fy += fy;
  }

  /** Clears accumulated forces after integration. */
  clearForces() {
    this.fx = 0;
    this.fy = 0;
  }
}

export function resetEntityIds() {
  nextEntityId = 1;
}
