/**
 * Enforces closed arena boundary collisions on circular entities.
 */
export class BoundarySystem {
  /**
   * Clamps a circular body within arena bounds and reflects velocity on wall contact.
   * @param {object} body
   * @param {{ x: number, y: number, width: number, height: number }} bounds
   * @param {number} [restitution]
   * @returns {{ hit: boolean, impactSpeed: number, contactX: number, contactY: number }}
   */
  static constrainCircle(body, bounds, restitution = 0.72) {
    const minX = bounds.x + body.radius;
    const maxX = bounds.x + bounds.width - body.radius;
    const minY = bounds.y + body.radius;
    const maxY = bounds.y + bounds.height - body.radius;

    let hit = false;
    let impactSpeed = 0;
    let contactX = body.x;
    let contactY = body.y;

    if (body.x < minX) {
      body.x = minX;
      if (body.vx < 0) {
        impactSpeed = Math.max(impactSpeed, Math.abs(body.vx));
        body.vx = -body.vx * restitution;
        hit = true;
        contactX = bounds.x;
        contactY = body.y;
      }
    } else if (body.x > maxX) {
      body.x = maxX;
      if (body.vx > 0) {
        impactSpeed = Math.max(impactSpeed, Math.abs(body.vx));
        body.vx = -body.vx * restitution;
        hit = true;
        contactX = bounds.x + bounds.width;
        contactY = body.y;
      }
    }

    if (body.y < minY) {
      body.y = minY;
      if (body.vy < 0) {
        impactSpeed = Math.max(impactSpeed, Math.abs(body.vy));
        body.vy = -body.vy * restitution;
        hit = true;
        contactX = body.x;
        contactY = bounds.y;
      }
    } else if (body.y > maxY) {
      body.y = maxY;
      if (body.vy > 0) {
        impactSpeed = Math.max(impactSpeed, Math.abs(body.vy));
        body.vy = -body.vy * restitution;
        hit = true;
        contactX = body.x;
        contactY = bounds.y + bounds.height;
      }
    }

    return { hit, impactSpeed, contactX, contactY };
  }
}
