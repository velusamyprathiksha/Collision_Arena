import { clamp } from '../utils/helpers.js';

/**
 * Pure geometric collision detection routines for circles and axis-aligned rectangles.
 */
export class CollisionDetector {
  /**
   * Detects overlap between two circles.
   * Normal points from circle A toward circle B.
   * @param {{ x: number, y: number, radius: number }} a
   * @param {{ x: number, y: number, radius: number }} b
   * @returns {{ nx: number, ny: number, penetration: number, contactX: number, contactY: number } | null}
   */
  static circleToCircle(a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const minDist = a.radius + b.radius;
    const distSq = dx * dx + dy * dy;

    if (distSq >= minDist * minDist) {
      return null;
    }

    const dist = Math.sqrt(distSq);
    let nx = 1;
    let ny = 0;

    if (dist > 1e-6) {
      nx = dx / dist;
      ny = dy / dist;
    }

    const penetration = minDist - dist;
    const contactX = a.x + nx * (a.radius - penetration * 0.5);
    const contactY = a.y + ny * (a.radius - penetration * 0.5);

    return { nx, ny, penetration, contactX, contactY };
  }

  /**
   * Detects overlap between a circle and an axis-aligned rectangle.
   * Normal points from the rectangle surface outward toward the circle center.
   * @param {{ x: number, y: number, radius: number }} circle
   * @param {{ x: number, y: number, width: number, height: number }} rect
   * @returns {{ nx: number, ny: number, penetration: number, contactX: number, contactY: number } | null}
   */
  static circleToRect(circle, rect) {
    const closestX = clamp(circle.x, rect.x, rect.x + rect.width);
    const closestY = clamp(circle.y, rect.y, rect.y + rect.height);

    const dx = circle.x - closestX;
    const dy = circle.y - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq > circle.radius * circle.radius) {
      return null;
    }

    const dist = Math.sqrt(distSq);

    // Circle center is outside the rectangle
    if (dist > 1e-6) {
      return {
        nx: dx / dist,
        ny: dy / dist,
        penetration: circle.radius - dist,
        contactX: closestX,
        contactY: closestY
      };
    }

    // Circle center is inside the rectangle: find minimum escape axis
    const leftDist = circle.x - rect.x;
    const rightDist = rect.x + rect.width - circle.x;
    const topDist = circle.y - rect.y;
    const bottomDist = rect.y + rect.height - circle.y;
    const minEdge = Math.min(leftDist, rightDist, topDist, bottomDist);

    let nx = 0;
    let ny = 0;
    if (minEdge === leftDist) nx = -1;
    else if (minEdge === rightDist) nx = 1;
    else if (minEdge === topDist) ny = -1;
    else ny = 1;

    return {
      nx,
      ny,
      penetration: circle.radius + minEdge,
      contactX: closestX,
      contactY: closestY
    };
  }
}
