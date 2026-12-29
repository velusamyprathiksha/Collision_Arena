import { TARGET_PRESETS } from '../core/config.js';

/**
 * Glowing destination zone where a matching movable target can be placed.
 */
export class GoalZone {
  /**
   * @param {{
   *   x: number,
   *   y: number,
   *   kind?: 'light' | 'standard' | 'heavy' | 'any',
   *   radius?: number,
   *   color?: string,
   *   pulseOffset?: number,
   * }} options
   */
  constructor({ x, y, kind = 'any', radius, color, pulseOffset = 0 }) {
    const preset = kind !== 'any' ? TARGET_PRESETS[kind] : null;

    this.x = x;
    this.y = y;
    this.kind = kind;
    this.pips = preset ? preset.pips : 0;
    this.color = color ?? (preset ? preset.color : '#38bdf8');
    this.radius = radius ?? (preset ? preset.radius + 14 : 32);
    this.pulseOffset = pulseOffset;

    this.occupied = false;
    this.occupantId = null;
    /** Smooth 0..1 lock-in glow progress while a matching target is inside. */
    this.charge = 0;
    this.locked = false;
  }

  /**
   * Checks whether a given target is allowed to fill this zone.
   * @param {import('./target.js').Target} target
   */
  accepts(target) {
    return this.kind === 'any' || target.kind === this.kind;
  }
}

/**
 * Creates one non-overlapping goal zone per target, placed cleanly inside the
 * arena bounds and away from the player and target spawn positions.
 *
 * @param {{ left: number, top: number, right: number, bottom: number, width: number, height: number, centerX: number, centerY: number }} bounds
 * @param {Array<import('./target.js').Target>} targets
 * @param {{ x: number, y: number, radius: number }} player
 * @param {string=} fallbackAccent
 * @returns {GoalZone[]}
 */
export function createGoalZonesForLevel(bounds, targets, player, fallbackAccent = '#38bdf8') {
  /** @type {GoalZone[]} */
  const zones = [];
  const count = targets.length;
  if (count === 0) return zones;

  // Beginner single-target layout: align the goal zone directly across from the target.
  if (count === 1) {
    const target = targets[0];
    const preset = TARGET_PRESETS[target.kind];
    const radius = (preset ? preset.radius : target.radius) + 16;
    const goalOffset = Math.max(radius + 38, bounds.width * 0.16);
    const gx = Math.min(bounds.right - radius - 18, Math.max(target.x + radius + target.radius + 48, bounds.right - goalOffset));
    const gy = bounds.centerY;

    zones.push(
      new GoalZone({
        x: gx,
        y: gy,
        kind: target.kind,
        radius,
        color: preset ? preset.color : fallbackAccent,
        pulseOffset: 0,
      })
    );
    return zones;
  }

  // Two-target layout (Level 2): place two matching goal zones in opposite corners.
  if (count === 2) {
    const cornerMarginX = Math.max(66, Math.min(96, bounds.width * 0.12));
    const cornerMarginY = Math.max(62, Math.min(84, bounds.height * 0.16));
    const slots = [
      { x: bounds.right - cornerMarginX, y: bounds.top + cornerMarginY },
      { x: bounds.left + cornerMarginX, y: bounds.bottom - cornerMarginY },
    ];

    for (let i = 0; i < 2; i += 1) {
      const target = targets[i];
      const preset = TARGET_PRESETS[target.kind];
      const radius = (preset ? preset.radius : target.radius) + 14;
      const gx = Math.min(
        bounds.right - radius - 14,
        Math.max(bounds.left + radius + 14, slots[i].x)
      );
      const gy = Math.min(
        bounds.bottom - radius - 14,
        Math.max(bounds.top + radius + 14, slots[i].y)
      );

      zones.push(
        new GoalZone({
          x: gx,
          y: gy,
          kind: target.kind,
          radius,
          color: preset ? preset.color : fallbackAccent,
          pulseOffset: i * 1.4,
        })
      );
    }
    return zones;
  }

  // Build candidate anchor points around the arena perimeter (corners & edges).
  const marginX = Math.max(66, Math.min(92, bounds.width * 0.1));
  const marginY = Math.max(62, Math.min(82, bounds.height * 0.14));
  const leftX = bounds.left + marginX;
  const rightX = bounds.right - marginX;
  const topY = bounds.top + marginY;
  const bottomY = bounds.bottom - marginY;
  const midX = bounds.centerX;
  const midY = bounds.centerY;

  const anchorCandidates = [
    { x: leftX, y: topY },
    { x: rightX, y: topY },
    { x: rightX, y: bottomY },
    { x: leftX, y: bottomY },
    { x: midX, y: topY },
    { x: midX, y: bottomY },
    { x: leftX, y: midY },
    { x: rightX, y: midY },
    { x: bounds.left + bounds.width * 0.28, y: topY },
    { x: bounds.left + bounds.width * 0.72, y: bottomY },
    { x: bounds.left + bounds.width * 0.72, y: topY },
    { x: bounds.left + bounds.width * 0.28, y: bottomY },
  ];

  for (let i = 0; i < count; i += 1) {
    const target = targets[i];
    const preset = TARGET_PRESETS[target.kind];
    const radius = (preset ? preset.radius : target.radius) + 14;
    const minX = bounds.left + radius + 14;
    const maxX = bounds.right - radius - 14;
    const minY = bounds.top + radius + 14;
    const maxY = bounds.bottom - radius - 14;

    // Pick the best anchor that doesn't overlap existing zones, player, or targets.
    let best = null;
    let bestScore = -Infinity;

    for (let c = 0; c < anchorCandidates.length; c += 1) {
      const cand = anchorCandidates[(i + c) % anchorCandidates.length];
      const cx = Math.min(maxX, Math.max(minX, cand.x));
      const cy = Math.min(maxY, Math.max(minY, cand.y));

      const overlapsZone = zones.some(
        (z) => Math.hypot(cx - z.x, cy - z.y) < z.radius + radius + 18
      );
      if (overlapsZone) continue;

      const playerDist = Math.hypot(cx - player.x, cy - player.y);
      const minTargetDist = targets.reduce(
        (min, t) => Math.min(min, Math.hypot(cx - t.x, cy - t.y) - t.radius - radius),
        Infinity
      );
      const ownTargetDist = Math.hypot(cx - target.x, cy - target.y);

      // Favor spots clear of targets/player and reasonably separated from own target.
      const clearancePenalty = minTargetDist < 12 ? -1000 + minTargetDist * 10 : 0;
      const playerPenalty = playerDist < player.radius + radius + 40 ? -800 : 0;
      const score = clearancePenalty + playerPenalty + ownTargetDist * 0.4 + Math.min(minTargetDist, 120);

      if (score > bestScore) {
        bestScore = score;
        best = { x: cx, y: cy };
      }
    }

    // Fallback ring placement if viewport is very small.
    if (!best) {
      const angle = (Math.PI * 2 * i) / count + Math.PI / 4;
      best = {
        x: Math.min(maxX, Math.max(minX, bounds.centerX + Math.cos(angle) * bounds.width * 0.36)),
        y: Math.min(maxY, Math.max(minY, bounds.centerY + Math.sin(angle) * bounds.height * 0.34)),
      };
    }

    zones.push(
      new GoalZone({
        x: best.x,
        y: best.y,
        kind: target.kind,
        radius,
        color: preset ? preset.color : fallbackAccent,
        pulseOffset: i * 1.15,
      })
    );
  }

  return zones;
}

/**
 * Evaluates which targets occupy matching goal zones and updates charge/lock states.
 *
 * @param {GoalZone[]} zones
 * @param {Array<import('./target.js').Target>} targets
 * @param {number} dt
 */
export function updateGoalZones(zones, targets, dt) {
  for (const target of targets) {
    target.inGoal = false;
  }

  /** @type {Set<number>} */
  const claimedTargets = new Set();
  /** @type {Array<{ zone: GoalZone, target: import('./target.js').Target }>} */
  const justLocked = [];
  let lockedCount = 0;

  for (const zone of zones) {
    let matched = null;
    let bestDist = Infinity;

    for (const target of targets) {
      if (claimedTargets.has(target.id) || !zone.accepts(target)) continue;
      const dist = Math.hypot(target.x - zone.x, target.y - zone.y);
      // Generous capture radius: target center well inside the glowing zone.
      const captureDist = zone.radius - target.radius * 0.25;
      if (dist <= captureDist && dist < bestDist) {
        bestDist = dist;
        matched = target;
      }
    }

    const wasLocked = zone.locked;

    if (matched) {
      claimedTargets.add(matched.id);
      zone.occupied = true;
      zone.occupantId = matched.id;

      // Gentle magnetic dock assist so fast-pushed targets settle cleanly into the zone.
      const toCenterX = zone.x - matched.x;
      const toCenterY = zone.y - matched.y;
      const dockDamp = Math.exp(-5.0 * dt);
      matched.vx = matched.vx * dockDamp + toCenterX * 3.8 * dt;
      matched.vy = matched.vy * dockDamp + toCenterY * 3.8 * dt;

      zone.charge = Math.min(1, zone.charge + dt * 4.0);
      matched.inGoal = zone.charge > 0.25;

      // Mark locked once charge reaches full.
      if (zone.charge >= 1) {
        zone.locked = true;
        if (!wasLocked) {
          justLocked.push({ zone, target: matched });
        }
      }
    } else {
      zone.occupied = false;
      zone.occupantId = null;
      zone.charge = Math.max(0, zone.charge - dt * 2.4);
      if (zone.charge < 0.95) {
        zone.locked = false;
      }
    }

    if (zone.locked) lockedCount += 1;
  }

  return {
    lockedCount,
    totalCount: zones.length,
    allLocked: zones.length > 0 && lockedCount === zones.length,
    justLocked,
  };
}
