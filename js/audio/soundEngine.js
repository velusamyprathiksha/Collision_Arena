/**
 * Procedural Web Audio API sound effects and ambient background music engine.
 * Respects user settings (soundEnabled, volume) and safely no-ops if Web Audio is unavailable.
 */
export class SoundEngine {
  constructor() {
    this.enabled = true;
    this.volume = 0.7;

    /** @type {AudioContext | null} */
    this._ctx = null;
    /** @type {GainNode | null} */
    this._masterGain = null;
    /** @type {GainNode | null} */
    this._musicGain = null;

    this._musicPlaying = false;
    this._musicTimer = null;
    this._stepIndex = 0;
    this._lastWallSoundAt = 0;
    this._lastHitSoundAt = 0;
  }

  /**
   * Applies user audio settings.
   * @param {{ soundEnabled?: boolean, volume?: number }} settings
   */
  applySettings(settings) {
    this.enabled = settings.soundEnabled ?? true;
    const vol = typeof settings.volume === 'number' ? settings.volume : 70;
    this.volume = Math.min(1, Math.max(0, vol / 100));

    if (this._masterGain && this._ctx) {
      const target = this.enabled ? this.volume : 0;
      this._masterGain.gain.setTargetAtTime(target, this._ctx.currentTime, 0.03);
    }

    if (!this.enabled) {
      this.stopMusic();
    }
  }

  /** Lazily initializes and resumes the AudioContext on user gesture. */
  unlock() {
    if (!this.enabled) return false;
    if (!this._ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;

      this._ctx = new AudioCtx();
      this._masterGain = this._ctx.createGain();
      this._masterGain.gain.value = this.enabled ? this.volume : 0;
      this._masterGain.connect(this._ctx.destination);

      this._musicGain = this._ctx.createGain();
      this._musicGain.gain.value = 0.16;
      this._musicGain.connect(this._masterGain);
    }

    if (this._ctx.state === 'suspended') {
      this._ctx.resume().catch(() => {});
    }

    return true;
  }

  /** Crisp futuristic UI button click. */
  playButtonClick() {
    if (!this.enabled || !this.unlock() || !this._ctx || !this._masterGain) return;
    const now = this._ctx.currentTime;

    const osc = this._ctx.createOscillator();
    const gain = this._ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(1020, now + 0.045);

    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(gain);
    gain.connect(this._masterGain);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  /**
   * Low-mid synth thud for arena wall rebounds.
   * @param {number} impactSpeed
   */
  playWallHit(impactSpeed) {
    if (!this.enabled || impactSpeed < 35) return;
    if (!this.unlock() || !this._ctx || !this._masterGain) return;

    const now = this._ctx.currentTime;
    if (now - this._lastWallSoundAt < 0.045) return;
    this._lastWallSoundAt = now;

    const strength = Math.min(1, impactSpeed / 360);
    const osc = this._ctx.createOscillator();
    const gain = this._ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(150 + strength * 80, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.09);

    gain.gain.setValueAtTime(0.08 + strength * 0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(this._masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  /**
   * Kinetic ping for player/target/obstacle collisions.
   * @param {number} impactSpeed
   * @param {boolean=} isPlayer
   */
  playCollision(impactSpeed, isPlayer = false) {
    if (!this.enabled || impactSpeed < 25) return;
    if (!this.unlock() || !this._ctx || !this._masterGain) return;

    const now = this._ctx.currentTime;
    if (now - this._lastHitSoundAt < 0.04) return;
    this._lastHitSoundAt = now;

    const strength = Math.min(1, impactSpeed / 340);
    const baseFreq = isPlayer ? 320 : 420;
    const pitchJitter = 0.94 + Math.random() * 0.12;

    const osc = this._ctx.createOscillator();
    const gain = this._ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime((baseFreq + strength * 220) * pitchJitter, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.085);

    gain.gain.setValueAtTime(0.07 + strength * 0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

    osc.connect(gain);
    gain.connect(this._masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  /** Harmonic chime when a target locks into its goal zone. */
  playGoalLock() {
    if (!this.enabled || !this.unlock() || !this._ctx || !this._masterGain) return;
    const now = this._ctx.currentTime;

    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      if (!this._ctx || !this._masterGain) return;
      const start = now + idx * 0.055;
      const osc = this._ctx.createOscillator();
      const gain = this._ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.14, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24);

      osc.connect(gain);
      gain.connect(this._masterGain);
      osc.start(start);
      osc.stop(start + 0.25);
    });
  }

  /** Ascending fanfare on level completion. */
  playLevelComplete() {
    if (!this.enabled || !this.unlock() || !this._ctx || !this._masterGain) return;
    const now = this._ctx.currentTime;

    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      if (!this._ctx || !this._masterGain) return;
      const start = now + idx * 0.08;
      const osc = this._ctx.createOscillator();
      const gain = this._ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.16, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34);

      osc.connect(gain);
      gain.connect(this._masterGain);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  }

  /** Descending power-down tone on game over. */
  playGameOver() {
    if (!this.enabled || !this.unlock() || !this._ctx || !this._masterGain) return;
    const now = this._ctx.currentTime;

    const osc = this._ctx.createOscillator();
    const gain = this._ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.45);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

    osc.connect(gain);
    gain.connect(this._masterGain);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  /** Starts a subtle looping futuristic synth arpeggio. */
  startMusic() {
    if (!this.enabled || this._musicPlaying) return;
    if (!this.unlock() || !this._ctx || !this._musicGain) return;

    this._musicPlaying = true;
    const pattern = [130.81, 164.81, 196.0, 246.94, 196.0, 164.81, 146.83, 196.0];

    const scheduleStep = () => {
      if (!this._musicPlaying || !this.enabled || !this._ctx || !this._musicGain) {
        return;
      }

      const now = this._ctx.currentTime;
      const freq = pattern[this._stepIndex % pattern.length];
      this._stepIndex += 1;

      const osc = this._ctx.createOscillator();
      const filter = this._ctx.createBiquadFilter();
      const gain = this._ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this._musicGain);

      osc.start(now);
      osc.stop(now + 0.36);

      this._musicTimer = window.setTimeout(scheduleStep, 360);
    };

    scheduleStep();
  }

  /** Stops the background music loop. */
  stopMusic() {
    this._musicPlaying = false;
    if (this._musicTimer !== null) {
      clearTimeout(this._musicTimer);
      this._musicTimer = null;
    }
  }
}
