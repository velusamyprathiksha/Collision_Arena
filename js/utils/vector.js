/**
 * Pure 2D vector math helpers.
 */

/**
 * @typedef {{ x: number, y: number }} Vec2
 */

export function vec(x = 0, y = 0) {
  return { x, y };
}

export function add(a, b) {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function sub(a, b) {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function scale(v, scalar) {
  return { x: v.x * scalar, y: v.y * scalar };
}

export function dot(a, b) {
  return a.x * b.x + a.y * b.y;
}

export function length(v) {
  return Math.hypot(v.x, v.y);
}

export function normalize(v) {
  const len = length(v);
  return len === 0 ? { x: 0, y: 0 } : { x: v.x / len, y: v.y / len };
}

export function distance(a, b) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}
