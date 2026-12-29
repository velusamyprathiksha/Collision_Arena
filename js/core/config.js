/**
 * Centralized configuration constants for Collision Arena.
 */
export const ARENA_CONFIG = Object.freeze({
  padding: 28,
  minPadding: 14,
  gridSize: 32,
  majorGridStep: 4,
  cornerSize: 22,
  wallFlashDecay: 3.2,
  backgroundColor: '#060b16',
  floorColorInner: '#101d35',
  floorColorOuter: '#0a1222',
  gridColor: 'rgba(148, 163, 184, 0.08)',
  majorGridColor: 'rgba(148, 163, 184, 0.16)',
  borderColor: 'rgba(56, 189, 248, 0.55)',
  maxDevicePixelRatio: 2,
});

export const PHYSICS_CONFIG = Object.freeze({
  /** Maximum frame delta in seconds to keep physics stable across tab switches. */
  maxDeltaTime: 0.05,
  /** Coefficient of restitution (1.0 = perfectly elastic). */
  restitution: 1.0,
  /** Default damping applied per second (1.0 = no damping). */
  damping: 1.0,
});

export const PLAYER_CONFIG = Object.freeze({
  radius: 18,
  mass: 2,
  maxSpeed: 340,
  acceleration: 2400,
  drag: 9.5,
  restitution: 0.28,
  trailLength: 12,
  color: '#38bdf8',
  coreColor: '#e0f2fe',
});

export const GAME_STATUS = Object.freeze({
  READY: 'ready',
  RUNNING: 'running',
  PAUSED: 'paused',
});

export const APP_SCREEN = Object.freeze({
  MENU: 'menu',
  ARENA: 'arena',
});
