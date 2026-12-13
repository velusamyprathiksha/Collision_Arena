/**
 * Renders the 960x600 Collision Arena, glowing scoring zones, obstacles,
 * player striker, target orbs, particles, and floating score popups.
 */
export class CanvasRenderer {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = canvas.width;
    this.height = canvas.height;
    this.particles = [];
    this.floatingTexts = [];
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.reducedMotion = false;
  }

  setReducedMotion(enabled) {
    this.reducedMotion = Boolean(enabled);
    if (this.reducedMotion) {
      this.shakeTime = 0;
      this.particles = [];
    }
  }

  clearEffects() {
    this.particles = [];
    this.floatingTexts = [];
    this.shakeTime = 0;
    this.shakeIntensity = 0;
  }

  /**
   * Spawns impact or scoring particles.
   * @param {number} x
   * @param {number} y
   * @param {string} color
   * @param {number} [count]
   * @param {number} [speed]
   */
  spawnParticles(x, y, color = '#00f0ff', count = 10, speed = 130) {
    if (this.reducedMotion) return;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.45;
      const mag = speed * (0.4 + Math.random() * 0.75);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        radius: 2 + Math.random() * 2.5,
        color
      });
    }
  }

  /**
   * Spawns floating score/status text in arena coordinates.
   * @param {number} x
   * @param {number} y
   * @param {string} text
   * @param {string} [color]
   */
  spawnFloatingText(x, y, text, color = '#00f0ff') {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 1.0,
      maxLife: 1.0
    });
  }

  triggerShake(intensity = 4, duration = 0.14) {
    if (this.reducedMotion) return;
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  updateEffects(dt) {
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.shakeTime === 0) this.shakeIntensity = 0;
    }

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i -= 1) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y -= 32 * dt;
    }
  }

  /**
   * Renders a full frame of the arena.
   * @param {object} scene
   */
  render({ bounds, player, targets, zones, obstacles }) {
    const ctx = this.ctx;
    ctx.save();

    // Background fill
    ctx.fillStyle = '#060c1e';
    ctx.fillRect(0, 0, this.width, this.height);

    // Optional impact screen shake
    if (this.shakeTime > 0 && !this.reducedMotion) {
      const ox = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      const oy = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      ctx.translate(ox, oy);
    }

    this._drawArenaFloor(ctx, bounds);
    this._drawZones(ctx, zones);
    this._drawMatchingHints(ctx, targets, zones);
    this._drawObstacles(ctx, obstacles);
    this._drawTargets(ctx, targets);
    this._drawPlayer(ctx, player);
    this._drawParticles(ctx);
    this._drawFloatingTexts(ctx);

    ctx.restore();
  }

  _drawArenaFloor(ctx, bounds) {
    // Inner playfield surface
    const grad = ctx.createLinearGradient(bounds.x, bounds.y, bounds.x + bounds.width, bounds.y + bounds.height);
    grad.addColorStop(0, '#09132c');
    grad.addColorStop(1, '#0d1838');
    ctx.fillStyle = grad;
    ctx.fillRect(bounds.x, bounds.y, bounds.width, bounds.height);

    // Grid lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1;
    const step = 48;
    ctx.beginPath();
    for (let gx = bounds.x + step; gx < bounds.x + bounds.width; gx += step) {
      ctx.moveTo(gx, bounds.y);
      ctx.lineTo(gx, bounds.y + bounds.height);
    }
    for (let gy = bounds.y + step; gy < bounds.y + bounds.height; gy += step) {
      ctx.moveTo(bounds.x, gy);
      ctx.lineTo(bounds.x + bounds.width, gy);
    }
    ctx.stroke();

    // Glowing arena boundary wall
    ctx.save();
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 3;
    ctx.shadowColor = 'rgba(0, 240, 255, 0.6)';
    ctx.shadowBlur = 14;
    ctx.strokeRect(bounds.x, bounds.y, bounds.width, bounds.height);

    // Subtle corner accent nodes
    ctx.fillStyle = '#00f0ff';
    const corners = [
      [bounds.x, bounds.y],
      [bounds.x + bounds.width, bounds.y],
      [bounds.x, bounds.y + bounds.height],
      [bounds.x + bounds.width, bounds.y + bounds.height]
    ];
    for (const [cx, cy] of corners) {
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawZones(ctx, zones) {
    for (const zone of zones) {
      const pulse = this.reducedMotion ? 0 : Math.sin(zone.pulsePhase) * 3;
      ctx.save();

      // Outer aura
      const aura = ctx.createRadialGradient(zone.x, zone.y, 4, zone.x, zone.y, zone.radius + 12 + pulse);
      aura.addColorStop(0, `${zone.palette.fill}44`);
      aura.addColorStop(0.7, `${zone.palette.fill}18`);
      aura.addColorStop(1, 'transparent');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(zone.x, zone.y, zone.radius + 12 + pulse, 0, Math.PI * 2);
      ctx.fill();

      // Zone ring
      ctx.strokeStyle = zone.occupied ? '#34d399' : zone.palette.glow;
      ctx.lineWidth = zone.occupied ? 3.5 : 2.5;
      ctx.setLineDash(zone.occupied ? [] : [7, 5]);
      ctx.shadowColor = zone.occupied ? '#34d399' : zone.palette.glow;
      ctx.shadowBlur = zone.occupied ? 18 : 10;
      ctx.beginPath();
      ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Accuracy bullseye inner ring
      ctx.strokeStyle = `${zone.palette.ring}55`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(zone.x, zone.y, zone.radius * 0.42, 0, Math.PI * 2);
      ctx.stroke();

      // Zone label
      ctx.fillStyle = zone.occupied ? '#6ee7b7' : zone.palette.ring;
      ctx.font = '700 12px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`Z${zone.id}`, zone.x, zone.y + zone.radius + 14);

      ctx.restore();
    }
  }

  _drawMatchingHints(ctx, targets, zones) {
    ctx.save();
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 8]);
    for (const target of targets) {
      if (target.completed) continue;
      const zone = zones.find((z) => z.id === target.assignedZoneId);
      if (!zone) continue;
      ctx.strokeStyle = `${target.palette.glow}28`;
      ctx.beginPath();
      ctx.moveTo(target.x, target.y);
      ctx.lineTo(zone.x, zone.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawObstacles(ctx, obstacles) {
    for (const obs of obstacles) {
      ctx.save();

      let fill = '#162447';
      let stroke = '#38bdf8';
      let glow = 'rgba(56, 189, 248, 0.35)';

      if (obs.kind === 'moving') {
        fill = '#2a1c4a';
        stroke = '#f59e0b';
        glow = 'rgba(245, 158, 11, 0.45)';
      } else if (obs.kind === 'shifting') {
        fill = '#2e1646';
        stroke = '#c084fc';
        glow = 'rgba(192, 132, 252, 0.5)';
      }

      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.shadowColor = glow;
      ctx.shadowBlur = 10;

      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(obs.x, obs.y, obs.width, obs.height, 6);
      } else {
        ctx.rect(obs.x, obs.y, obs.width, obs.height);
      }
      ctx.fill();
      ctx.stroke();

      // Subtle inner stripe for moving/shifting clarity
      if (obs.kind !== 'static') {
        ctx.strokeStyle = `${stroke}55`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(obs.x + 6, obs.y + obs.height * 0.5);
        ctx.lineTo(obs.x + obs.width - 6, obs.y + obs.height * 0.5);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  _drawTargets(ctx, targets) {
    for (const target of targets) {
      ctx.save();

      const grad = ctx.createRadialGradient(
        target.x - target.radius * 0.3,
        target.y - target.radius * 0.3,
        3,
        target.x,
        target.y,
        target.radius
      );
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, target.palette.glow);
      grad.addColorStop(1, target.palette.fill);

      ctx.shadowColor = target.completed ? '#34d399' : target.palette.glow;
      ctx.shadowBlur = target.completed ? 20 : 12;

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(target.x, target.y, target.radius, 0, Math.PI * 2);
      ctx.fill();

      // Outer border
      ctx.strokeStyle = target.completed
        ? '#6ee7b7'
        : target.inWrongZone
          ? '#ef4444'
          : target.palette.ring;
      ctx.lineWidth = target.completed ? 3 : 2;
      ctx.stroke();

      // Docking progress ring while settling inside matching zone
      if (!target.completed && target.dockTimer > 0) {
        const progress = Math.min(1, target.dockTimer / 0.16);
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(target.x, target.y, target.radius + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
        ctx.stroke();
      }

      // Target ID badge
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#030712';
      ctx.font = '800 12px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(target.completed ? 'OK' : `T${target.id}`, target.x, target.y + 0.5);

      if (target.inWrongZone && !target.completed) {
        ctx.fillStyle = '#f87171';
        ctx.font = '700 10px "Cascadia Code", Consolas, monospace';
        ctx.fillText('WRONG ZONE', target.x, target.y - target.radius - 10);
      }

      // Reset transient flag for next physics evaluation
      target.inWrongZone = false;
      ctx.restore();
    }
  }

  _drawPlayer(ctx, player) {
    // Motion trail
    if (!this.reducedMotion && player.trail.length > 1) {
      for (let i = 0; i < player.trail.length; i += 1) {
        const pt = player.trail[i];
        const alpha = ((i + 1) / player.trail.length) * 0.28;
        const r = player.radius * ((i + 1) / player.trail.length) * 0.72;
        ctx.fillStyle = `rgba(0, 240, 255, ${alpha})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.save();
    const grad = ctx.createRadialGradient(
      player.x - player.radius * 0.3,
      player.y - player.radius * 0.3,
      4,
      player.x,
      player.y,
      player.radius
    );
    grad.addColorStop(0, '#ecfeff');
    grad.addColorStop(0.45, '#00f0ff');
    grad.addColorStop(1, '#0284c7');

    ctx.shadowColor = 'rgba(0, 240, 255, 0.75)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Inner core ring
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius * 0.45, 0, Math.PI * 2);
    ctx.stroke();

    // Velocity vector indicator
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > 25) {
      const nx = player.vx / speed;
      const ny = player.vy / speed;
      const tipX = player.x + nx * (player.radius + 10);
      const tipY = player.y + ny * (player.radius + 10);
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(player.x + nx * (player.radius + 2), player.y + ny * (player.radius + 2));
      ctx.lineTo(tipX, tipY);
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawParticles(ctx) {
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawFloatingTexts(ctx) {
    for (const ft of this.floatingTexts) {
      const alpha = Math.max(0, ft.life / ft.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = ft.color;
      ctx.font = '800 15px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }
}
