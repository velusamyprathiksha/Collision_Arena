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
  /** Fixed simulation sub-step in seconds (120 Hz for crisp, tunnel-free bounces). */
  fixedStep: 1 / 120,
  /** Safety cap on physics sub-steps per rendered frame. */
  maxSubSteps: 6,
  /** Default entity-to-entity coefficient of restitution (0 = sticky, 1 = elastic). */
  restitution: 0.9,
  /** Arena boundary wall coefficient of restitution. */
  wallRestitution: 0.86,
  /** Viscous air/surface linear damping per second for non-player discs. */
  surfaceFriction: 0.14,
  /** Constant rolling resistance deceleration (px/s^2) so discs come cleanly to rest. */
  rollingFriction: 10,
  /** Coulomb tangential friction coefficient during contact (0 = frictionless). */
  contactFriction: 0.25,
  /** Positional correction slop (px) to prevent jitter on resting contacts. */
  slop: 0.4,
  /** Fraction of penetration resolved per sub-step (Baumgarte correction). */
  positionCorrectionPercent: 0.8,
  /** Impact normal speed (px/s) below which bounce restitution is suppressed. */
  minBounceSpeed: 28,
  /** Linear speed (px/s) below which velocity snaps cleanly to zero. */
  sleepSpeed: 3,
  /** Global safety cap for entity linear speed (px/s). */
  maxEntitySpeed: 900,
  /** Default damping applied per second (1.0 = no damping). */
  damping: 1.0,
});

export const PLAYER_CONFIG = Object.freeze({
  radius: 18,
  mass: 2.6,
  maxSpeed: 370,
  acceleration: 2700,
  drag: 7.5,
  restitution: 0.42,
  contactFriction: 0.22,
  trailLength: 12,
  color: '#38bdf8',
  coreColor: '#e0f2fe',
});

export const TARGET_PRESETS = Object.freeze({
  light: Object.freeze({
    kind: 'light',
    label: 'Light',
    radius: 15,
    mass: 1.0,
    restitution: 0.72,
    friction: 1.35,
    contactFriction: 0.34,
    color: '#2dd4bf',
    pips: 1,
  }),
  standard: Object.freeze({
    kind: 'standard',
    label: 'Standard',
    radius: 20,
    mass: 1.9,
    restitution: 0.58,
    friction: 1.85,
    contactFriction: 0.42,
    color: '#f59e0b',
    pips: 2,
  }),
  heavy: Object.freeze({
    kind: 'heavy',
    label: 'Heavy',
    radius: 26,
    mass: 3.4,
    restitution: 0.46,
    friction: 2.4,
    contactFriction: 0.5,
    color: '#fb7185',
    pips: 3,
  }),
});

export const GAME_STATUS = Object.freeze({
  READY: 'ready',
  PLAYING: 'playing',
  PAUSED: 'paused',
  COMPLETED: 'completed',
  GAME_OVER: 'game-over',
});

export const APP_SCREEN = Object.freeze({
  MENU: 'menu',
  ARENA: 'arena',
});
