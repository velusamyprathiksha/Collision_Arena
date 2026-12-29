import { TARGET_PRESETS } from '../core/config.js';
import { Entity } from './entity.js';

/**
 * Movable target object that the player can push through collisions.
 * Comes in three mass classes: 'light', 'standard', and 'heavy'.
 */
export class Target extends Entity {
  /**
   * @param {{
   *   x: number,
   *   y: number,
   *   kind?: 'light' | 'standard' | 'heavy',
   *   vx?: number,
   *   vy?: number,
   *   color?: string,
   * }} options
   */
  constructor({ x, y, kind = 'standard', vx = 0, vy = 0, color }) {
    const preset = TARGET_PRESETS[kind] ?? TARGET_PRESETS.standard;

    super({
      x,
      y,
      vx,
      vy,
      radius: preset.radius,
      mass: preset.mass,
      restitution: preset.restitution,
      friction: preset.friction,
      contactFriction: preset.contactFriction,
      color: color ?? preset.color,
    });

    this.isTarget = true;
    this.kind = preset.kind;
    this.pips = preset.pips;
    this.pushedTimer = 0;
    this.inGoal = false;
  }

  /**
   * Marks the target as recently pushed by the player or a chain collision.
   * @param {number=} duration
   */
  markPushed(duration = 0.45) {
    this.pushedTimer = Math.max(this.pushedTimer, duration);
  }

  /**
   * Decays visual push state over time.
   * @param {number} dt
   */
  update(dt) {
    if (this.pushedTimer > 0) {
      this.pushedTimer = Math.max(0, this.pushedTimer - dt);
    }
  }
}

const LEVEL_TARGET_LAYOUTS = Object.freeze({
  'vector-drift': ['standard'],
  'orbital-pulse': ['light', 'standard'],
  'kinetic-core': ['light', 'standard', 'heavy'],
  'hyper-nexus': [
    'heavy',
    'light',
    'standard',
    'heavy',
    'light',
    'standard',
    'heavy',
    'light',
    'standard',
    'light',
  ],
});

/**
 * Generates non-overlapping movable target objects distributed around the arena.
 * Keeps clear spawn spacing away from the player and arena boundaries.
 *
 * @param {{ left: number, top: number, right: number, bottom: number, width: number, height: number, centerX: number, centerY: number }} bounds
 * @param {string} levelId
 * @param {{ x: number, y: number, radius: number }} player
 * @returns {Target[]}
 */
export function createTargetsForLevel(bounds, levelId, player) {
  const kinds = LEVEL_TARGET_LAYOUTS[levelId] ?? LEVEL_TARGET_LAYOUTS['vector-drift'];
  /** @type {Target[]} */
  const targets = [];

  // Beginner Level 1: single target placed cleanly on the center lane ahead of the player.
  if (kinds.length === 1) {
    const kind = kinds[0];
    const preset = TARGET_PRESETS[kind] ?? TARGET_PRESETS.standard;
    const x = Math.min(
      bounds.right - preset.radius - 120,
      Math.max(player.x + player.radius + preset.radius + 72, bounds.centerX)
    );
    const y = bounds.centerY;
    targets.push(new Target({ x, y, kind }));
    return targets;
  }

  // Level 3: three targets (light, standard, heavy) arranged in a triangle around the player.
  if (kinds.length === 3) {
    const rx = Math.max(90, bounds.width * 0.24);
    const ry = Math.max(60, bounds.height * 0.24);
    const positions = [
      { x: bounds.centerX - rx, y: bounds.centerY - ry * 0.65 },
      { x: bounds.centerX + rx, y: bounds.centerY - ry * 0.65 },
      { x: bounds.centerX, y: bounds.centerY + ry },
    ];

    for (let i = 0; i < 3; i += 1) {
      const kind = kinds[i];
      const preset = TARGET_PRESETS[kind] ?? TARGET_PRESETS.standard;
      const x = Math.min(
        bounds.right - preset.radius - 20,
        Math.max(bounds.left + preset.radius + 20, positions[i].x)
      );
      const y = Math.min(
        bounds.bottom - preset.radius - 20,
        Math.max(bounds.top + preset.radius + 20, positions[i].y)
      );
      targets.push(new Target({ x, y, kind }));
    }
    return targets;
  }
  if (kinds.length === 2) {
    const spreadX = Math.max(85, bounds.width * 0.22);
    const spreadY = Math.max(48, bounds.height * 0.16);
    const positions = [
      { x: bounds.centerX - spreadX, y: bounds.centerY + spreadY },
      { x: bounds.centerX + spreadX, y: bounds.centerY - spreadY },
    ];

    for (let i = 0; i < 2; i += 1) {
      const kind = kinds[i];
      const preset = TARGET_PRESETS[kind] ?? TARGET_PRESETS.standard;
      const x = Math.min(
        bounds.right - preset.radius - 20,
        Math.max(bounds.left + preset.radius + 20, positions[i].x)
      );
      const y = Math.min(
        bounds.bottom - preset.radius - 20,
        Math.max(bounds.top + preset.radius + 20, positions[i].y)
      );
      targets.push(new Target({ x, y, kind }));
    }
    return targets;
  }

  const minPlayerClearance = player.radius + 78;
  const rx = Math.max(85, bounds.width * 0.3);
  const ry = Math.max(70, bounds.height * 0.28);

  for (let i = 0; i < kinds.length; i += 1) {
    const kind = kinds[i];
    const preset = TARGET_PRESETS[kind] ?? TARGET_PRESETS.standard;
    const baseAngle = (Math.PI * 2 * i) / kinds.length - Math.PI / 2;
    const ringFactor = i % 2 === 0 ? 1.0 : 0.72;

    let x = bounds.centerX + Math.cos(baseAngle) * rx * ringFactor;
    let y = bounds.centerY + Math.sin(baseAngle) * ry * ringFactor;

    const minX = bounds.left + preset.radius + 16;
    const maxX = bounds.right - preset.radius - 16;
    const minY = bounds.top + preset.radius + 16;
    const maxY = bounds.bottom - preset.radius - 16;

    // Resolve any overlap with player or previously placed targets.
    for (let attempt = 0; attempt < 24; attempt += 1) {
      x = Math.min(maxX, Math.max(minX, x));
      y = Math.min(maxY, Math.max(minY, y));

      const distToPlayer = Math.hypot(x - player.x, y - player.y);
      const overlapsPlayer = distToPlayer < minPlayerClearance + preset.radius;
      const overlapsTarget = targets.some(
        (t) => Math.hypot(x - t.x, y - t.y) < t.radius + preset.radius + 12
      );

      if (!overlapsPlayer && !overlapsTarget) break;

      const nudgeAngle = baseAngle + attempt * 0.45;
      const nudgeRadius = Math.min(bounds.width, bounds.height) * (0.28 + (attempt % 3) * 0.08);
      x = bounds.centerX + Math.cos(nudgeAngle) * nudgeRadius;
      y = bounds.centerY + Math.sin(nudgeAngle) * nudgeRadius;
    }

    targets.push(new Target({ x, y, kind }));
  }

  return targets;
}
