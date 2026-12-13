/**
 * Web Audio API sound effects and ambient synth music controller.
 * Safely degrades to no-op in headless or unsupported environments.
 */
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterVolume = 0.8;
    this.sfxEnabled = true;
    this.musicEnabled = true;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  /**
   * Initializes AudioContext on user gesture.
   */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
  }

  /**
   * Applies saved audio settings.
   * @param {{ masterVolume?: number, sfxEnabled?: boolean, musicEnabled?: boolean }} settings
   */
  applySettings(settings) {
    if (typeof settings.masterVolume === 'number') {
      this.masterVolume = Math.max(0, Math.min(1, settings.masterVolume));
    }
    if (typeof settings.sfxEnabled === 'boolean') {
      this.sfxEnabled = settings.sfxEnabled;
    }
    if (typeof settings.musicEnabled === 'boolean') {
      this.musicEnabled = settings.musicEnabled;
      if (!this.musicEnabled) {
        this.stopMusic();
      }
    }
  }

  /**
   * Toggles global mute state.
   * @returns {boolean} New mute state
   */
  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopMusic();
    }
    return this.muted;
  }

  isSoundActive() {
    return !this.muted && this.masterVolume > 0.01;
  }

  playTone(freq, duration, type = 'sine', volume = 0.2, slideTo = null) {
    if (!this.isSoundActive() || !this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }

    const level = Math.max(0.001, volume * this.masterVolume);
    gain.gain.setValueAtTime(level, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.playTone(540, 0.055, 'triangle', 0.14, 720);
  }

  /**
   * Plays collision impact sound scaled by impact speed.
   * @param {number} impactSpeed
   * @param {boolean} isWall
   */
  playCollision(impactSpeed = 180, isWall = false) {
    const intensity = Math.min(1, Math.max(0.15, impactSpeed / 480));
    if (isWall) {
      this.playTone(135 + intensity * 65, 0.08, 'triangle', 0.16 * intensity, 75);
    } else {
      this.playTone(210 + intensity * 190, 0.1, 'sine', 0.24 * intensity, 110);
    }
  }

  playTargetScored() {
    if (!this.isSoundActive() || !this.sfxEnabled) return;
    this.playTone(523.25, 0.12, 'triangle', 0.22, 659.25);
    setTimeout(() => this.playTone(783.99, 0.2, 'sine', 0.22, 1046.5), 80);
  }

  playLevelComplete() {
    if (!this.isSoundActive() || !this.sfxEnabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.18, 'triangle', 0.22), idx * 95);
    });
  }

  playGameOver() {
    if (!this.isSoundActive() || !this.sfxEnabled) return;
    const notes = [349.23, 293.66, 220.0];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.24, 'sawtooth', 0.12, n * 0.85), idx * 140);
    });
  }

  /**
   * Starts subtle ambient arpeggio music during active gameplay.
   */
  startMusic() {
    if (!this.isSoundActive() || !this.musicEnabled || this.musicTimer) return;
    this.unlock();
    const scale = [130.81, 164.81, 196.0, 246.94, 196.0, 164.81, 146.83, 196.0];
    this.musicTimer = setInterval(() => {
      if (!this.isSoundActive() || !this.musicEnabled || !this.ctx) return;
      const freq = scale[this.musicStep % scale.length];
      this.musicStep += 1;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      const vol = 0.05 * this.masterVolume;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    }, 420);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
