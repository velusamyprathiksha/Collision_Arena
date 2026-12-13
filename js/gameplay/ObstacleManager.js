/**
 * Manages static barriers, oscillating moving obstacles, and shifting stage geometry.
 */
export class ObstacleManager {
  /**
   * @param {Array<object>} configs
   */
  constructor(configs = []) {
    this.elapsed = 0;
    this.obstacles = configs.map((cfg, index) => ({
      id: cfg.id || `obs-${index + 1}`,
      kind: cfg.kind || 'static',
      baseX: cfg.x,
      baseY: cfg.y,
      baseWidth: cfg.width,
      baseHeight: cfg.height,
      x: cfg.x,
      y: cfg.y,
      width: cfg.width,
      height: cfg.height,
      vx: 0,
      vy: 0,
      rangeX: cfg.rangeX || 0,
      rangeY: cfg.rangeY || 0,
      shiftWidth: cfg.shiftWidth || 0,
      shiftHeight: cfg.shiftHeight || 0,
      speed: cfg.speed || 1.4,
      phase: cfg.phase || 0,
      restitution: cfg.restitution ?? 0.78
    }));
  }

  /**
   * Advances moving obstacles and shifting geometry by dt seconds.
   * Computes instantaneous velocity for accurate collision momentum transfer.
   * @param {number} dt
   */
  update(dt) {
    if (dt <= 0) return;
    this.elapsed += dt;

    for (const obs of this.obstacles) {
      if (obs.kind === 'moving') {
        const prevX = obs.x;
        const prevY = obs.y;
        const factor = 0.5 - 0.5 * Math.cos(this.elapsed * obs.speed + obs.phase);
        obs.x = obs.baseX + obs.rangeX * factor;
        obs.y = obs.baseY + obs.rangeY * factor;
        obs.vx = (obs.x - prevX) / dt;
        obs.vy = (obs.y - prevY) / dt;
      } else if (obs.kind === 'shifting') {
        const prevX = obs.x;
        const prevY = obs.y;
        const factor = 0.5 - 0.5 * Math.cos(this.elapsed * obs.speed + obs.phase);
        obs.x = obs.baseX + obs.rangeX * factor;
        obs.y = obs.baseY + obs.rangeY * factor;
        obs.width = Math.max(12, obs.baseWidth + obs.shiftWidth * factor);
        obs.height = Math.max(12, obs.baseHeight + obs.shiftHeight * factor);
        obs.vx = (obs.x - prevX) / dt;
        obs.vy = (obs.y - prevY) / dt;
      } else {
        obs.vx = 0;
        obs.vy = 0;
      }
    }
  }

  getObstacles() {
    return this.obstacles;
  }
}
