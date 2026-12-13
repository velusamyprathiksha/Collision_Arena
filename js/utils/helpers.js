/**
 * Clamps a numeric value between min and max.
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/**
 * Linearly interpolates between a and b by t in [0, 1].
 * @param {number} a
 * @param {number} b
 * @param {number} t
 * @returns {number}
 */
export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Computes Euclidean distance between two 2D points.
 * @param {number} x1
 * @param {number} y1
 * @param {number} x2
 * @param {number} y2
 * @returns {number}
 */
export function distance(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

/**
 * Computes magnitude of a 2D vector.
 * @param {number} vx
 * @param {number} vy
 * @returns {number}
 */
export function magnitude(vx, vy) {
  return Math.hypot(vx, vy);
}

/**
 * Normalizes a 2D vector, returning { x: 0, y: 0 } for near-zero vectors.
 * @param {number} x
 * @param {number} y
 * @returns {{ x: number, y: number }}
 */
export function normalize(x, y) {
  const len = Math.hypot(x, y);
  if (len < 1e-8) {
    return { x: 0, y: 0 };
  }
  return { x: x / len, y: y / len };
}

/**
 * Formats remaining seconds as MM:SS.
 * @param {number} seconds
 * @returns {string}
 */
export function formatTime(seconds) {
  const safe = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Color palette pairs for targets and their matching scoring zones.
 */
export const TARGET_PALETTE = [
  { id: 1, fill: '#3b82f6', glow: '#60a5fa', ring: '#93c5fd' },
  { id: 2, fill: '#a855f7', glow: '#c084fc', ring: '#e9d5ff' },
  { id: 3, fill: '#10b981', glow: '#34d399', ring: '#a7f3d0' },
  { id: 4, fill: '#f59e0b', glow: '#fbbf24', ring: '#fde68a' },
  { id: 5, fill: '#ec4899', glow: '#f472b6', ring: '#fbcfe8' }
];
