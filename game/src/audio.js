// Pocket Strikers — sound effects, synthesised with WebAudio.
// One clear job: every sound the game makes, generated from nothing
// but oscillators and filtered noise. No audio files are loaded.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.crowdGain = null;
    this.crowdLevel = 0;
  }

  /** Must be called from a user gesture at least once. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.ctx = new AudioContext();
      this._startCrowdBed();
    } catch {
      // Headless or blocked audio: the game plays on silently.
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx) void this.ctx.resume();
    return this.muted;
  }

  _noiseBuffer(seconds) {
    const ctx = this.ctx;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  _startCrowdBed() {
    const ctx = this.ctx;
    const source = ctx.createBufferSource();
    source.buffer = this._noiseBuffer(2);
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 700;
    filter.Q.value = 0.4;
    this.crowdGain = ctx.createGain();
    this.crowdGain.gain.value = 0.0;
    source.connect(filter).connect(this.crowdGain).connect(ctx.destination);
    source.start();
  }

  /** Crowd murmur follows the excitement, 0..1. Call every frame. */
  setCrowd(excitement) {
    if (!this.ctx || !this.crowdGain) return;
    this.crowdLevel += (excitement - this.crowdLevel) * 0.06;
    const target = this.muted ? 0 : 0.02 + this.crowdLevel * 0.1;
    this.crowdGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.2);
  }

  _tone(freq, seconds, type, volume, slideTo) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  }

  _thump(volume) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const source = ctx.createBufferSource();
    source.buffer = this._noiseBuffer(0.09);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
  }

  kick(power) {
    this._thump(0.25 + 0.5 * power);
    this._tone(120, 0.08, 'sine', 0.3, 55);
  }

  whistle(long) {
    this._tone(2350, long ? 0.55 : 0.22, 'square', 0.12);
    this._tone(2380, long ? 0.55 : 0.22, 'square', 0.08);
  }

  click() {
    this._tone(660, 0.06, 'triangle', 0.15, 880);
  }

  goalCheer() {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const source = ctx.createBufferSource();
    source.buffer = this._noiseBuffer(1.6);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.3;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.5, ctx.currentTime + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.6);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
    [523, 659, 784, 1047].forEach((freq, i) => {
      setTimeout(() => this._tone(freq, 0.22, 'triangle', 0.16), i * 110);
    });
  }
}
