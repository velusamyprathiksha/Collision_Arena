/**
 * Resolves overlapping bodies using positional separation and impulse-based momentum transfer.
 */
export class CollisionResponse {
  /**
   * Resolves a collision between two movable circles using inverse-mass weighting.
   * Normal points from A to B.
   * @param {object} a
   * @param {object} b
   * @param {{ nx: number, ny: number, penetration: number }} contact
   * @param {number} [restitution]
   * @returns {number} Impact speed along normal
   */
  static resolveCircleToCircle(a, b, contact, restitution = 0.86) {
    const invMassA = a.mass > 0 ? 1 / a.mass : 0;
    const invMassB = b.mass > 0 ? 1 / b.mass : 0;
    const invMassSum = invMassA + invMassB;

    if (invMassSum <= 0) return 0;

    // Positional separation (prevent overlap & jitter)
    const slop = 0.01;
    const percent = 0.92;
    const correctionMag = Math.max(contact.penetration - slop, 0) / invMassSum * percent;
    a.x -= contact.nx * correctionMag * invMassA;
    a.y -= contact.ny * correctionMag * invMassA;
    b.x += contact.nx * correctionMag * invMassB;
    b.y += contact.ny * correctionMag * invMassB;

    // Relative velocity along normal
    const rvx = b.vx - a.vx;
    const rvy = b.vy - a.vy;
    const velAlongNormal = rvx * contact.nx + rvy * contact.ny;

    // Already separating
    if (velAlongNormal > 0) {
      return 0;
    }

    const e = Math.min(a.restitution ?? restitution, b.restitution ?? restitution);
    const impulseScalar = -(1 + e) * velAlongNormal / invMassSum;

    const impulseX = impulseScalar * contact.nx;
    const impulseY = impulseScalar * contact.ny;

    a.vx -= impulseX * invMassA;
    a.vy -= impulseY * invMassA;
    b.vx += impulseX * invMassB;
    b.vy += impulseY * invMassB;

    return Math.abs(velAlongNormal);
  }

  /**
   * Resolves a collision between a circle and a static or kinematic moving rectangle.
   * Normal points outward from the rectangle toward the circle.
   * @param {object} circle
   * @param {object} rect
   * @param {{ nx: number, ny: number, penetration: number }} contact
   * @param {number} [restitution]
   * @returns {number} Impact speed along normal
   */
  static resolveCircleToRect(circle, rect, contact, restitution = 0.72) {
    // Push circle cleanly outside the rectangle
    circle.x += contact.nx * contact.penetration;
    circle.y += contact.ny * contact.penetration;

    const rectVx = rect.vx || 0;
    const rectVy = rect.vy || 0;

    const rvx = circle.vx - rectVx;
    const rvy = circle.vy - rectVy;
    const velAlongNormal = rvx * contact.nx + rvy * contact.ny;

    if (velAlongNormal >= 0) {
      return 0;
    }

    const e = rect.restitution ?? restitution;
    const j = -(1 + e) * velAlongNormal;

    circle.vx += j * contact.nx;
    circle.vy += j * contact.ny;

    return Math.abs(velAlongNormal);
  }
}
