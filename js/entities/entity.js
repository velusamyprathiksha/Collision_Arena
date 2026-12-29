let nextEntityId = 1;

/**
 * Base circular entity for the Collision Arena.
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
   *   color?: string,
   * }} options
   */
  constructor({ x, y, vx = 0, vy = 0, radius = 18, mass = 1, color = '#38bdf8' }) {
    this.id = nextEntityId++;
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.radius = radius;
    this.mass = mass;
    this.color = color;
  }
}

export function resetEntityIds() {
  nextEntityId = 1;
}
