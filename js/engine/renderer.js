import { APP_SCREEN, ARENA_CONFIG, GAME_STATUS } from '../core/config.js';
import { getLevelById } from '../core/levels.js';

/**
 * Converts a 6-digit hex color to an rgba() string.
 * @param {string} hex
 * @param {number} alpha
 */
function hexToRgba(hex, alpha) {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(56, 189, 248, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Renders the multi-layered 2D Collision Arena, boundaries, dual-scale grid,
 * ambient menu nodes, entities, and compact state overlays.
 */
export class Renderer {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {import('./arena.js').Arena} arena
   */
  constructor(canvas, arena) {
    this.canvas = canvas;
    this.arena = arena;
    this.ctx = canvas.getContext('2d');
  }

  /**
   * @param {ReturnType<import('../core/state.js').createInitialState>} state
   * @param {{
   *   ambientNodes?: Array<{ x: number, y: number, radius: number, color: string }>,
   *   time?: number,
   *   wallFlashes?: { top: number, right: number, bottom: number, left: number },
   *   impactRings?: Array<{ x: number, y: number, radius: number, maxRadius: number, alpha: number, color: string }>,
   *   particles?: Array<{ x: number, y: number, radius: number, alpha: number, color: string }>,
   *   scorePopups?: Array<{ x: number, y: number, text: string, subtext?: string, alpha: number, color: string }>,
   * }=} extras
   */
  render(state, extras = {}) {
    const ctx = this.ctx;
    if (!ctx) return;

    const { width, height, dpr } = this.arena;
    const showGrid = state.settings?.showGrid ?? true;
    const reducedEffects = state.settings?.reducedEffects ?? false;
    const level = getLevelById(state.selectedLevelId);
    const ambientNodes = extras.ambientNodes ?? [];
    const time = extras.time ?? 0;
    const impactRings = extras.impactRings ?? [];
    const particles = extras.particles ?? [];
    const scorePopups = extras.scorePopups ?? [];
    const wallFlashes = extras.wallFlashes ?? {
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    };

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Full-screen menu backdrop mode
    if (state.screen === APP_SCREEN.MENU) {
      this._drawOuterBackdrop(ctx, width, height, level.accent);
      if (showGrid) {
        this._drawGrid(
          ctx,
          { left: 0, top: 0, right: width, bottom: height, width, height, centerX: width / 2, centerY: height / 2 },
          level.accent,
          false
        );
      }
      this._drawAmbientNodes(ctx, ambientNodes, level.accent, reducedEffects);
      ctx.restore();
      return;
    }

    // Active Arena Mode
    const bounds = this.arena.getBounds();

    this._drawOuterBackdrop(ctx, width, height, level.accent);
    this._drawArenaFloor(ctx, bounds, level.accent);

    if (showGrid) {
      this._drawGrid(ctx, bounds, level.accent, true);
    }

    this._drawFloorMarkings(ctx, bounds, level.accent, time, reducedEffects);
    this._drawObstacleTracks(ctx, state.obstacles ?? [], reducedEffects);
    if (
      state.goalZones?.length === 1 &&
      state.targets?.length === 1 &&
      !state.goalZones[0].locked
    ) {
      this._drawGuideLane(
        ctx,
        state.targets[0],
        state.goalZones[0],
        time,
        reducedEffects
      );
    }
    this._drawGoalZones(ctx, state.goalZones ?? [], time, reducedEffects);
    this._drawBoundaries(ctx, bounds, level.accent, wallFlashes, reducedEffects);
    this._drawOuterTelemetry(ctx, bounds, level);

    this._drawEntities(ctx, state.entities, reducedEffects, time);
    if (!reducedEffects && impactRings.length > 0) {
      this._drawImpactRings(ctx, impactRings);
    }
    if (!reducedEffects && particles.length > 0) {
      this._drawParticles(ctx, particles);
    }
    if (scorePopups.length > 0) {
      this._drawScorePopups(ctx, scorePopups, reducedEffects);
    }

    if (state.status === GAME_STATUS.READY || state.entities.length === 0) {
      this._drawOverlay(ctx, bounds, state, level);
    }

    ctx.restore();
  }

  _drawOuterBackdrop(ctx, width, height, accent) {
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.12,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    grad.addColorStop(0, '#0d172a');
    grad.addColorStop(0.65, ARENA_CONFIG.backgroundColor);
    grad.addColorStop(1, '#03060d');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle accent wash from top edge
    const topGlow = ctx.createRadialGradient(
      width * 0.5,
      0,
      0,
      width * 0.5,
      0,
      width * 0.55
    );
    topGlow.addColorStop(0, hexToRgba(accent, 0.11));
    topGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, width, height);
  }

  _drawArenaFloor(ctx, bounds, accent) {
    const grad = ctx.createRadialGradient(
      bounds.centerX,
      bounds.centerY,
      Math.min(bounds.width, bounds.height) * 0.05,
      bounds.centerX,
      bounds.centerY,
      Math.max(bounds.width, bounds.height) * 0.65
    );
    grad.addColorStop(0, ARENA_CONFIG.floorColorInner);
    grad.addColorStop(0.6, '#0c1628');
    grad.addColorStop(1, ARENA_CONFIG.floorColorOuter);

    ctx.fillStyle = grad;
    ctx.fillRect(bounds.left, bounds.top, bounds.width, bounds.height);

    // Very soft center tint tied to selected level
    const centerTint = ctx.createRadialGradient(
      bounds.centerX,
      bounds.centerY,
      0,
      bounds.centerX,
      bounds.centerY,
      Math.min(bounds.width, bounds.height) * 0.42
    );
    centerTint.addColorStop(0, hexToRgba(accent, 0.09));
    centerTint.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = centerTint;
    ctx.fillRect(bounds.left, bounds.top, bounds.width, bounds.height);
  }

  _drawGrid(ctx, bounds, accent, centered) {
    const minor = ARENA_CONFIG.gridSize;
    const major = minor * ARENA_CONFIG.majorGridStep;

    ctx.save();
    ctx.beginPath();
    ctx.rect(bounds.left, bounds.top, bounds.width, bounds.height);
    ctx.clip();

    const originX = centered ? bounds.centerX : 0;
    const originY = centered ? bounds.centerY : 0;

    // Minor grid lines
    ctx.strokeStyle = ARENA_CONFIG.gridColor;
    ctx.lineWidth = 1;
    ctx.beginPath();

    const startX = originX - Math.ceil((originX - bounds.left) / minor) * minor;
    for (let x = startX; x <= bounds.right; x += minor) {
      const px = Math.round(x) + 0.5;
      ctx.moveTo(px, bounds.top);
      ctx.lineTo(px, bounds.bottom);
    }

    const startY = originY - Math.ceil((originY - bounds.top) / minor) * minor;
    for (let y = startY; y <= bounds.bottom; y += minor) {
      const py = Math.round(y) + 0.5;
      ctx.moveTo(bounds.left, py);
      ctx.lineTo(bounds.right, py);
    }
    ctx.stroke();

    // Major grid lines
    const startMajorX =
      originX - Math.ceil((originX - bounds.left) / major) * major;
    const startMajorY =
      originY - Math.ceil((originY - bounds.top) / major) * major;

    ctx.strokeStyle = ARENA_CONFIG.majorGridColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = startMajorX; x <= bounds.right; x += major) {
      const px = Math.round(x) + 0.5;
      ctx.moveTo(px, bounds.top);
      ctx.lineTo(px, bounds.bottom);
    }
    for (let y = startMajorY; y <= bounds.bottom; y += major) {
      const py = Math.round(y) + 0.5;
      ctx.moveTo(bounds.left, py);
      ctx.lineTo(bounds.right, py);
    }
    ctx.stroke();

    // Precision crosshair markers at major intersections
    ctx.strokeStyle = hexToRgba(accent, 0.28);
    ctx.lineWidth = 1;
    ctx.beginPath();
    const tick = 4;
    for (let x = startMajorX; x <= bounds.right; x += major) {
      for (let y = startMajorY; y <= bounds.bottom; y += major) {
        ctx.moveTo(x - tick, y + 0.5);
        ctx.lineTo(x + tick + 1, y + 0.5);
        ctx.moveTo(x + 0.5, y - tick);
        ctx.lineTo(x + 0.5, y + tick + 1);
      }
    }
    ctx.stroke();

    ctx.restore();
  }

  _drawFloorMarkings(ctx, bounds, accent, time, reducedEffects) {
    const { centerX, centerY, left, top, right, bottom, width, height } = bounds;
    const minDim = Math.min(width, height);
    const outerRadius = minDim * 0.28;
    const innerRadius = minDim * 0.14;

    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, width, height);
    ctx.clip();

    // Subtle mid-arena cross axes
    ctx.strokeStyle = hexToRgba(accent, 0.14);
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.moveTo(left + 18, centerY);
    ctx.lineTo(centerX - outerRadius - 12, centerY);
    ctx.moveTo(centerX + outerRadius + 12, centerY);
    ctx.lineTo(right - 18, centerY);
    ctx.moveTo(centerX, top + 18);
    ctx.lineTo(centerX, centerY - outerRadius - 12);
    ctx.moveTo(centerX, centerY + outerRadius + 12);
    ctx.lineTo(centerX, bottom - 18);
    ctx.stroke();
    ctx.setLineDash([]);

    // Outer center ring
    ctx.strokeStyle = hexToRgba(accent, 0.24);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(centerX, centerY, outerRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Animated rotating segmented arc ring
    const spin = reducedEffects ? 0 : time * 0.35;
    ctx.strokeStyle = hexToRgba(accent, 0.38);
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) {
      const start = spin + (i * Math.PI) / 2 + 0.18;
      const end = start + Math.PI / 2 - 0.36;
      ctx.beginPath();
      ctx.arc(centerX, centerY, outerRadius - 8, start, end);
      ctx.stroke();
    }

    // Inner target ring
    ctx.strokeStyle = hexToRgba(accent, 0.2);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(centerX, centerY, innerRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Soft pulsing radar wave
    if (!reducedEffects) {
      const pulse = (time * 0.32) % 1;
      const pulseR = innerRadius + (outerRadius - innerRadius) * pulse;
      ctx.strokeStyle = hexToRgba(accent, (1 - pulse) * 0.22);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(centerX, centerY, pulseR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Tiny center reticle
    ctx.strokeStyle = hexToRgba(accent, 0.45);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(centerX - 8, centerY);
    ctx.lineTo(centerX + 8, centerY);
    ctx.moveTo(centerX, centerY - 8);
    ctx.lineTo(centerX, centerY + 8);
    ctx.stroke();

    // Diagonal corner containment hazard accents
    const cornerZone = Math.min(44, minDim * 0.12);
    ctx.strokeStyle = hexToRgba(accent, 0.16);
    ctx.lineWidth = 1;
    ctx.beginPath();
    // Top-left
    ctx.moveTo(left + cornerZone, top);
    ctx.lineTo(left, top + cornerZone);
    // Top-right
    ctx.moveTo(right - cornerZone, top);
    ctx.lineTo(right, top + cornerZone);
    // Bottom-left
    ctx.moveTo(left + cornerZone, bottom);
    ctx.lineTo(left, bottom - cornerZone);
    // Bottom-right
    ctx.moveTo(right - cornerZone, bottom);
    ctx.lineTo(right, bottom - cornerZone);
    ctx.stroke();

    ctx.restore();
  }

  _drawGuideLane(ctx, target, zone, time, reducedEffects) {
    const dx = zone.x - target.x;
    const dy = zone.y - target.y;
    const dist = Math.hypot(dx, dy);
    const minVisible = target.radius + zone.radius + 14;
    if (dist <= minVisible) return;

    const nx = dx / dist;
    const ny = dy / dist;
    const startX = target.x + nx * (target.radius + 10);
    const startY = target.y + ny * (target.radius + 10);
    const endX = zone.x - nx * (zone.radius + 10);
    const endY = zone.y - ny * (zone.radius + 10);
    const angle = Math.atan2(dy, dx);

    ctx.save();
    ctx.strokeStyle = hexToRgba(zone.color, 0.28);
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 10]);
    if (!reducedEffects) {
      ctx.lineDashOffset = -time * 32;
    }
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Animated directional chevron ticks guiding the push toward the goal zone
    const chevronCount = Math.max(1, Math.floor((dist - minVisible) / 56));
    const flow = reducedEffects ? 0.5 : (time * 0.65) % 1;
    ctx.strokeStyle = hexToRgba(zone.color, 0.55);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let i = 0; i < chevronCount; i += 1) {
      const t = (i + flow) / chevronCount;
      const cx = startX + (endX - startX) * t;
      const cy = startY + (endY - startY) * t;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(-5, -6);
      ctx.lineTo(4, 0);
      ctx.lineTo(-5, 6);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  _drawGoalZones(ctx, zones, time, reducedEffects) {
    if (!zones.length) return;

    for (const zone of zones) {
      const { x, y, radius, color, pips, charge, locked, pulseOffset } = zone;
      const pulse = reducedEffects ? 0.5 : 0.5 + 0.5 * Math.sin(time * 2.6 + pulseOffset);
      const energy = Math.min(1, 0.25 + charge * 0.75);

      ctx.save();
      ctx.translate(x, y);

      // Soft glowing destination floor pool
      const poolRadius = radius * (locked ? 1.45 : 1.32);
      const poolGrad = ctx.createRadialGradient(0, 0, radius * 0.12, 0, 0, poolRadius);
      poolGrad.addColorStop(0, hexToRgba(color, locked ? 0.34 : 0.14 + pulse * 0.08 + charge * 0.14));
      poolGrad.addColorStop(0.68, hexToRgba(color, locked ? 0.16 : 0.06 + charge * 0.08));
      poolGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = poolGrad;
      ctx.beginPath();
      ctx.arc(0, 0, poolRadius, 0, Math.PI * 2);
      ctx.fill();

      // Subtle dashed rotating outer dock ring
      if (!reducedEffects) {
        ctx.shadowColor = color;
        ctx.shadowBlur = locked ? 18 : 8 + pulse * 6;
      }

      ctx.save();
      ctx.rotate(reducedEffects ? 0 : time * (locked ? -0.35 : 0.45) + pulseOffset);
      ctx.strokeStyle = hexToRgba(color, locked ? 0.92 : 0.42 + pulse * 0.2);
      ctx.lineWidth = locked ? 2.2 : 1.5;
      ctx.setLineDash(locked ? [] : [8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Four inward docking brackets (landing-bay feel)
      const bracketInner = radius - 6;
      const bracketOuter = radius + 4;
      ctx.strokeStyle = hexToRgba(locked ? '#f8fafc' : color, locked ? 0.95 : 0.55 + pulse * 0.2);
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 4; i += 1) {
        const a = (Math.PI / 2) * i + Math.PI / 4;
        ctx.moveTo(Math.cos(a) * bracketInner, Math.sin(a) * bracketInner);
        ctx.lineTo(Math.cos(a) * bracketOuter, Math.sin(a) * bracketOuter);
      }
      ctx.stroke();

      // Charge / lock-in progress arc sweeping cleanly around the dock
      if (charge > 0.02) {
        ctx.strokeStyle = locked ? '#fef9c3' : '#f8fafc';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, radius - 3.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * charge);
        ctx.stroke();
      }

      // Inner target match ring & weight-class pips
      ctx.shadowBlur = 0;
      ctx.strokeStyle = hexToRgba(color, 0.28 + energy * 0.35);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.52, 0, Math.PI * 2);
      ctx.stroke();

      if (pips > 0) {
        ctx.fillStyle = hexToRgba(locked ? '#fef9c3' : color, locked ? 0.95 : 0.52 + pulse * 0.25);
        const pipR = 2.4;
        if (pips === 1) {
          ctx.beginPath();
          ctx.arc(0, 0, pipR * 1.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          for (let i = 0; i < pips; i += 1) {
            const a = (Math.PI * 2 * i) / pips - Math.PI / 2;
            const d = 6.2;
            ctx.beginPath();
            ctx.arc(Math.cos(a) * d, Math.sin(a) * d, pipR, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      ctx.restore();
    }
  }

  _drawAllGoalsBanner(ctx, bounds, level, state) {
    const pillW = Math.min(bounds.width - 48, 390);
    const pillH = 54;
    const pillX = bounds.centerX - pillW / 2;
    const pillY = bounds.top + 14;

    ctx.save();
    ctx.fillStyle = 'rgba(6, 11, 22, 0.86)';
    ctx.strokeStyle = hexToRgba('#22c55e', 0.78);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#4ade80';
    ctx.font = '700 12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.fillText(
      `ALL ${level.code} ZONES SECURED`,
      bounds.centerX,
      pillY + 19
    );
    ctx.fillStyle = 'rgba(241, 245, 249, 0.9)';
    ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    const secs = Math.max(0, Math.floor(state.elapsedTime ?? 0));
    const timeStr = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
    ctx.fillText(
      `SCORE ${state.score} · TIME ${timeStr} · BEST ${state.bestScore}`,
      bounds.centerX,
      pillY + 37
    );
    ctx.restore();
  }

  _drawBoundaries(ctx, bounds, accent, wallFlashes, reducedEffects) {
    const { left, top, right, bottom, width, height } = bounds;
    const corner = Math.min(
      ARENA_CONFIG.cornerSize,
      Math.min(width, height) * 0.12
    );

    ctx.save();

    // Outer recessed frame halo
    ctx.strokeStyle = hexToRgba(accent, 0.14);
    ctx.lineWidth = 6;
    ctx.strokeRect(left - 2, top - 2, width + 4, height + 4);

    // Primary boundary perimeter
    if (!reducedEffects) {
      ctx.shadowColor = accent;
      ctx.shadowBlur = 14;
    }
    ctx.strokeStyle = hexToRgba(accent, 0.58);
    ctx.lineWidth = 2;
    ctx.strokeRect(left, top, width, height);
    ctx.shadowBlur = 0;

    // Individual wall energy rails (brighten on impact)
    this._drawRailSegment(ctx, left + corner, top, right - corner, top, accent, wallFlashes.top, reducedEffects);
    this._drawRailSegment(ctx, left + corner, bottom, right - corner, bottom, accent, wallFlashes.bottom, reducedEffects);
    this._drawRailSegment(ctx, left, top + corner, left, bottom - corner, accent, wallFlashes.left, reducedEffects);
    this._drawRailSegment(ctx, right, top + corner, right, bottom - corner, accent, wallFlashes.right, reducedEffects);

    // Reinforced corner brackets (pylons)
    const bracketColor = hexToRgba(accent, 0.95);
    ctx.strokeStyle = bracketColor;
    ctx.lineWidth = 3;
    ctx.lineCap = 'square';
    if (!reducedEffects) {
      ctx.shadowColor = accent;
      ctx.shadowBlur = 12;
    }

    ctx.beginPath();
    // Top-left
    ctx.moveTo(left - 2, top + corner);
    ctx.lineTo(left - 2, top - 2);
    ctx.lineTo(left + corner, top - 2);
    // Top-right
    ctx.moveTo(right - corner, top - 2);
    ctx.lineTo(right + 2, top - 2);
    ctx.lineTo(right + 2, top + corner);
    // Bottom-right
    ctx.moveTo(right + 2, bottom - corner);
    ctx.lineTo(right + 2, bottom + 2);
    ctx.lineTo(right - corner, bottom + 2);
    // Bottom-left
    ctx.moveTo(left + corner, bottom + 2);
    ctx.lineTo(left - 2, bottom + 2);
    ctx.lineTo(left - 2, bottom - corner);
    ctx.stroke();

    // Glowing corner anchor nodes
    ctx.fillStyle = '#e0f2fe';
    const corners = [
      [left - 2, top - 2],
      [right + 2, top - 2],
      [right + 2, bottom + 2],
      [left - 2, bottom + 2],
    ];
    for (const [cx, cy] of corners) {
      ctx.beginPath();
      ctx.arc(cx, cy, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawRailSegment(ctx, x1, y1, x2, y2, accent, flash, reducedEffects) {
    if (flash <= 0.01) return;
    ctx.save();
    if (!reducedEffects) {
      ctx.shadowColor = accent;
      ctx.shadowBlur = 18 * flash;
    }
    ctx.strokeStyle = `rgba(224, 242, 254, ${Math.min(1, 0.3 + flash * 0.7)})`;
    ctx.lineWidth = 2 + flash * 2.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  _drawOuterTelemetry(ctx, bounds, level) {
    if (bounds.top < 18) return;

    ctx.save();
    ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.fillStyle = hexToRgba(level.accent, 0.72);
    ctx.textBaseline = 'middle';

    // Top-left sector identifier
    ctx.textAlign = 'left';
    ctx.fillText(`${level.code} // ${level.name.toUpperCase()}`, bounds.left + 2, bounds.top / 2);

    // Top-right containment dimensions
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.6)';
    ctx.fillText(
      `BOUNDS ${Math.round(bounds.width)}x${Math.round(bounds.height)}`,
      bounds.right - 2,
      bounds.top / 2
    );

    // Bottom edge subtle status ticks
    const tickY = bounds.bottom + (this.arena.height - bounds.bottom) / 2;
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.fillText('CONTAINMENT FIELD: ACTIVE', bounds.left + 2, tickY);

    ctx.textAlign = 'right';
    ctx.fillText(`VECTOR ${level.speedFactor.toFixed(2)}X`, bounds.right - 2, tickY);

    ctx.restore();
  }

  _drawAmbientNodes(ctx, nodes, accent, reducedEffects) {
    if (!nodes.length) return;

    const maxLinkDist = 175;
    ctx.lineWidth = 1;
    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const dx = nodes[j].x - nodes[i].x;
        const dy = nodes[j].y - nodes[i].y;
        const dist = Math.hypot(dx, dy);
        if (dist < maxLinkDist) {
          const alpha = (1 - dist / maxLinkDist) * 0.24;
          ctx.strokeStyle = hexToRgba(accent, alpha);
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.stroke();
        }
      }
    }

    for (const node of nodes) {
      ctx.save();
      if (!reducedEffects) {
        ctx.shadowColor = node.color;
        ctx.shadowBlur = 16;
      }
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
      ctx.fillStyle = node.color;
      ctx.fill();
      ctx.restore();
    }
  }

  _drawEntities(ctx, entities, reducedEffects, time = 0) {
    for (const entity of entities) {
      if (entity.isPlayer) {
        this._drawPlayer(ctx, entity, reducedEffects);
        continue;
      }

      if (entity.isTarget) {
        this._drawTarget(ctx, entity, reducedEffects, time);
        continue;
      }

      if (entity.isMovingObstacle) {
        this._drawMovingObstacle(ctx, entity, reducedEffects);
        continue;
      }

      if (entity.isObstacle) {
        this._drawObstacle(ctx, entity, reducedEffects);
        continue;
      }

      ctx.save();
      if (!reducedEffects) {
        ctx.shadowColor = entity.hitFlash > 0.2 ? '#f8fafc' : entity.color;
        ctx.shadowBlur = 14 + (entity.hitFlash ?? 0) * 14;
      }

      const grad = ctx.createRadialGradient(
        entity.x - entity.radius * 0.3,
        entity.y - entity.radius * 0.3,
        entity.radius * 0.12,
        entity.x,
        entity.y,
        entity.radius
      );
      grad.addColorStop(0, '#f8fafc');
      grad.addColorStop(0.32, entity.color);
      grad.addColorStop(1, hexToRgba(entity.color, 0.72));

      ctx.beginPath();
      ctx.arc(entity.x, entity.y, entity.radius, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      // Subtle rotation marker so angular spin from glancing friction is visible
      if (typeof entity.angle === 'number') {
        ctx.save();
        ctx.translate(entity.x, entity.y);
        ctx.rotate(entity.angle);
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.45)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(entity.radius * 0.22, 0);
        ctx.lineTo(entity.radius * 0.78, 0);
        ctx.stroke();
        ctx.restore();
      }

      ctx.shadowBlur = 0;
      const flashAlpha = 0.5 + (entity.hitFlash ?? 0) * 0.5;
      ctx.strokeStyle = `rgba(248, 250, 252, ${flashAlpha.toFixed(3)})`;
      ctx.lineWidth = 1.2 + (entity.hitFlash ?? 0) * 1.4;
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawTarget(ctx, target, reducedEffects, time = 0) {
    const {
      x,
      y,
      radius,
      color,
      angle = 0,
      pips = 2,
      hitFlash = 0,
      pushedTimer = 0,
      inGoal = false,
    } = target;

    const pushIntensity = Math.min(1, pushedTimer / 0.45);
    const activeGlow = Math.max(hitFlash, pushIntensity * 0.75, inGoal ? 0.65 : 0);
    const auraPulse = reducedEffects ? 0.5 : 0.5 + 0.5 * Math.sin(time * 3.4 + (target.id ?? 0));

    ctx.save();
    ctx.translate(x, y);

    // Soft glowing outer aura around movable targets
    if (!reducedEffects) {
      const auraR = radius * (1.55 + auraPulse * 0.2 + activeGlow * 0.25);
      const auraGrad = ctx.createRadialGradient(0, 0, radius * 0.4, 0, 0, auraR);
      auraGrad.addColorStop(0, hexToRgba(color, 0.22 + activeGlow * 0.22));
      auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle grounded contact shadow beneath movable target
    ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
    ctx.beginPath();
    ctx.arc(0, 4, radius + 1, 0, Math.PI * 2);
    ctx.fill();

    // Locked-in-goal crisp highlight ring
    if (inGoal) {
      ctx.strokeStyle = 'rgba(254, 249, 195, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, radius + 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Push-activated outer pulse halo
    if (pushIntensity > 0.02) {
      ctx.strokeStyle = hexToRgba(color, pushIntensity * 0.75);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, radius + 5 + (1 - pushIntensity) * 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.rotate(angle);

    // Outer beveled octagonal containment shell (rotates with spin!)
    if (!reducedEffects) {
      ctx.shadowColor = activeGlow > 0.25 ? '#fef3c7' : color;
      ctx.shadowBlur = 12 + activeGlow * 14;
    }

    const sides = 8;
    ctx.beginPath();
    for (let i = 0; i < sides; i += 1) {
      const a = (Math.PI * 2 * i) / sides + Math.PI / sides;
      const px = Math.cos(a) * radius;
      const py = Math.sin(a) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    const grad = ctx.createRadialGradient(-radius * 0.25, -radius * 0.25, 2, 0, 0, radius);
    grad.addColorStop(0, '#334155');
    grad.addColorStop(0.65, '#132036');
    grad.addColorStop(1, '#09111f');
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = activeGlow > 0.35 ? '#fef9c3' : hexToRgba(color, 0.92);
    ctx.lineWidth = 2 + activeGlow * 1.1;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Inner glowing energy ring
    const coreRadius = radius * 0.56;
    ctx.strokeStyle = hexToRgba(color, 0.72 + activeGlow * 0.28);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, coreRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Cross-grip notches so rolling/spinning is visibly clear
    ctx.strokeStyle = hexToRgba(color, 0.55);
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i += 1) {
      const a = (Math.PI / 2) * i;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (coreRadius + 1), Math.sin(a) * (coreRadius + 1));
      ctx.lineTo(Math.cos(a) * (radius - 2.5), Math.sin(a) * (radius - 2.5));
      ctx.stroke();
    }

    // Weight class indicator pips (1 = light, 2 = standard, 3 = heavy)
    ctx.fillStyle = activeGlow > 0.3 ? '#fef9c3' : color;
    const pipRadius = Math.max(1.8, radius * 0.095);
    if (pips === 1) {
      ctx.beginPath();
      ctx.arc(0, 0, pipRadius * 1.25, 0, Math.PI * 2);
      ctx.fill();
    } else {
      for (let i = 0; i < pips; i += 1) {
        const a = (Math.PI * 2 * i) / pips;
        const dist = pipRadius * 2.15;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * dist, Math.sin(a) * dist, pipRadius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  _drawObstacleTracks(ctx, obstacles, reducedEffects) {
    for (const obs of obstacles) {
      if (!obs.isMovingObstacle) continue;

      ctx.save();
      ctx.strokeStyle = hexToRgba(obs.color, 0.28);
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(obs.startX, obs.startY);
      ctx.lineTo(obs.endX, obs.endY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Endpoint anchor nodes
      ctx.fillStyle = hexToRgba(obs.color, reducedEffects ? 0.5 : 0.72);
      for (const [ex, ey] of [
        [obs.startX, obs.startY],
        [obs.endX, obs.endY],
      ]) {
        ctx.beginPath();
        ctx.arc(ex, ey, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _drawMovingObstacle(ctx, obstacle, reducedEffects) {
    const { x, y, radius, color, hitFlash = 0 } = obstacle;

    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = 'rgba(2, 6, 23, 0.5)';
    ctx.beginPath();
    ctx.arc(0, 4, radius + 2, 0, Math.PI * 2);
    ctx.fill();

    if (!reducedEffects) {
      ctx.shadowColor = hitFlash > 0.25 ? '#f8fafc' : color;
      ctx.shadowBlur = 14 + hitFlash * 12;
    }

    const grad = ctx.createRadialGradient(-radius * 0.25, -radius * 0.25, 2, 0, 0, radius);
    grad.addColorStop(0, '#f3e8ff');
    grad.addColorStop(0.35, color);
    grad.addColorStop(1, '#1e1b4b');

    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = hitFlash > 0.25 ? '#ffffff' : '#e9d5ff';
    ctx.lineWidth = 2 + hitFlash * 1.2;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Inner kinetic ring
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.45, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  _drawObstacle(ctx, obstacle, reducedEffects) {
    const { x, y, radius, color, hitFlash = 0 } = obstacle;

    ctx.save();
    ctx.translate(x, y);

    // Grounded shadow beneath fixed pylon
    ctx.fillStyle = 'rgba(2, 6, 23, 0.52)';
    ctx.beginPath();
    ctx.arc(0, 4, radius + 2, 0, Math.PI * 2);
    ctx.fill();

    if (!reducedEffects && hitFlash > 0.05) {
      ctx.shadowColor = color;
      ctx.shadowBlur = 16 * hitFlash;
    }

    // Armored metallic body
    const grad = ctx.createRadialGradient(-radius * 0.25, -radius * 0.25, 2, 0, 0, radius);
    grad.addColorStop(0, '#475569');
    grad.addColorStop(0.55, '#1e293b');
    grad.addColorStop(1, '#090f1d');

    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // Outer containment rim (brightens on impact)
    ctx.strokeStyle = hitFlash > 0.25 ? '#e0f2fe' : hexToRgba(color, 0.72);
    ctx.lineWidth = 2.4 + hitFlash * 1.4;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Inner hexagonal bolt / pylon core
    const innerR = radius * 0.46;
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (Math.PI * 2 * i) / 6;
      const px = Math.cos(a) * innerR;
      const py = Math.sin(a) * innerR;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = hexToRgba(color, 0.55);
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Cross-bracing spokes
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-radius * 0.72, 0);
    ctx.lineTo(-innerR, 0);
    ctx.moveTo(innerR, 0);
    ctx.lineTo(radius * 0.72, 0);
    ctx.moveTo(0, -radius * 0.72);
    ctx.lineTo(0, -innerR);
    ctx.moveTo(0, innerR);
    ctx.lineTo(0, radius * 0.72);
    ctx.stroke();

    ctx.restore();
  }

  _drawImpactRings(ctx, rings) {
    ctx.save();
    for (const ring of rings) {
      ctx.strokeStyle = hexToRgba(ring.color, ring.alpha * 0.75);
      ctx.lineWidth = 1.5 + ring.alpha * 1.5;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawParticles(ctx, particles) {
    ctx.save();
    for (const p of particles) {
      const alpha = Math.max(0, Math.min(1, p.alpha));
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.fillStyle = hexToRgba(p.color, alpha);
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.8, p.radius), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawScorePopups(ctx, popups, reducedEffects) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (const popup of popups) {
      const alpha = Math.max(0, Math.min(1, popup.alpha));
      if (!reducedEffects) {
        ctx.shadowColor = popup.color;
        ctx.shadowBlur = 10;
      }

      ctx.fillStyle = hexToRgba(popup.color, alpha);
      ctx.font = '800 16px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillText(popup.text, popup.x, popup.y);

      if (popup.subtext) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = `rgba(254, 249, 195, ${(alpha * 0.92).toFixed(3)})`;
        ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        ctx.fillText(popup.subtext, popup.x, popup.y + 15);
      }
    }

    ctx.restore();
  }

  _drawPlayer(ctx, player, reducedEffects) {
    const { x, y, radius, color, facingAngle = -Math.PI / 2, thrusting, trail = [] } = player;

    // Motion trail behind the player
    if (!reducedEffects && trail.length > 1) {
      for (let i = 0; i < trail.length; i += 1) {
        const pt = trail[i];
        const t = (i + 1) / trail.length;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, radius * (0.28 + t * 0.42), 0, Math.PI * 2);
        ctx.fillStyle = hexToRgba(color, t * 0.24);
        ctx.fill();
      }
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(facingAngle);

    // Subtle outer energy shield ring
    ctx.strokeStyle = hexToRgba(color, 0.38);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 6, 0, Math.PI * 2);
    ctx.stroke();

    // Rear thruster plume when moving
    if (thrusting && !reducedEffects) {
      ctx.save();
      ctx.fillStyle = hexToRgba('#f8fafc', 0.85);
      ctx.shadowColor = color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(-radius * 0.85, -5);
      ctx.lineTo(-radius - 13, 0);
      ctx.lineTo(-radius * 0.85, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Core spherical body
    if (!reducedEffects) {
      ctx.shadowColor = color;
      ctx.shadowBlur = 18;
    }

    const grad = ctx.createRadialGradient(-3, -3, radius * 0.1, 0, 0, radius);
    grad.addColorStop(0, '#f8fafc');
    grad.addColorStop(0.38, color);
    grad.addColorStop(1, hexToRgba(color, 0.78));

    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Forward directional chevron indicator
    ctx.fillStyle = '#061224';
    ctx.beginPath();
    ctx.moveTo(radius * 0.62, 0);
    ctx.lineTo(-radius * 0.18, -radius * 0.38);
    ctx.lineTo(-radius * 0.02, 0);
    ctx.lineTo(-radius * 0.18, radius * 0.38);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(radius * 0.15, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawOverlay(ctx, bounds, state, level) {
    if (
      state.status === GAME_STATUS.PLAYING &&
      state.entities.length > 0
    ) {
      return;
    }

    let message = `${level.code} · ${level.name.toUpperCase()}`;
    let subtitle = 'Press Start or Space to activate simulation';

    if (state.status === GAME_STATUS.PLAYING && state.entities.length === 0) {
      message = 'ARENA ONLINE';
      subtitle = 'Containment grid ready · No entities spawned';
    } else if (state.status !== GAME_STATUS.READY) {
      return;
    }

    // Compact translucent status pill (offset below center when entities exist so player stays visible)
    const hasEntities = state.entities.length > 0;
    const pillW = Math.min(bounds.width - 48, 360);
    const pillH = 68;
    const pillX = bounds.centerX - pillW / 2;
    const pillCenterY = hasEntities
      ? Math.min(bounds.bottom - 58, bounds.centerY + bounds.height * 0.28)
      : bounds.centerY;
    const pillY = pillCenterY - pillH / 2;

    ctx.save();
    ctx.fillStyle = 'rgba(6, 11, 22, 0.78)';
    ctx.strokeStyle = hexToRgba(level.accent, 0.38);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 8);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = 'rgba(241, 245, 249, 0.95)';
    ctx.font = '700 15px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.fillText(message, bounds.centerX, pillCenterY - 11);

    ctx.fillStyle = 'rgba(148, 163, 184, 0.88)';
    ctx.font = '400 12px system-ui, -apple-system, sans-serif';
    ctx.fillText(subtitle, bounds.centerX, pillCenterY + 13);
    ctx.restore();
  }
}
