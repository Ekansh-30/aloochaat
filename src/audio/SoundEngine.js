/**
 * Procedural Web Audio 8-bit/16-bit Retro Arcade Sound Synthesizer.
 * Generates all game SFX locally with zero external audio files.
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.volume = 0.35;
    this.lastMoveTick = 0;
  }

  ensureContext() {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, vol));
  }

  playTone({
    freq = 440,
    endFreq = null,
    type = 'square',
    duration = 0.1,
    gain = 0.25,
    delay = 0,
  }) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const startTime = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), startTime + duration);
    }

    const peak = Math.max(0.001, gain * this.volume);
    amp.gain.setValueAtTime(0.0001, startTime);
    amp.gain.linearRampToValueAtTime(peak, startTime + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(amp);
    amp.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  playNoise({ duration = 0.14, gain = 0.25, filterFreq = 600, delay = 0 }) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const sampleCount = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const startTime = ctx.currentTime + delay;
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, startTime);

    const amp = ctx.createGain();
    const peak = Math.max(0.001, gain * this.volume);
    amp.gain.setValueAtTime(peak, startTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    source.connect(filter);
    filter.connect(amp);
    amp.connect(ctx.destination);

    source.start(startTime);
    source.stop(startTime + duration + 0.01);
  }

  playClick() {
    this.playTone({ freq: 520, endFreq: 780, type: 'square', duration: 0.055, gain: 0.18 });
  }

  playSelect() {
    this.playTone({ freq: 440, type: 'square', duration: 0.06, gain: 0.2 });
    this.playTone({ freq: 660, type: 'square', duration: 0.08, gain: 0.2, delay: 0.055 });
  }

  playMissionStart() {
    const notes = [330, 440, 554, 659];
    notes.forEach((n, idx) => {
      this.playTone({
        freq: n,
        type: 'square',
        duration: 0.11,
        gain: 0.22,
        delay: idx * 0.075,
      });
    });
  }

  playDig() {
    // Earthy crunch + rising arcade scoop blip
    this.playNoise({ duration: 0.16, gain: 0.35, filterFreq: 480 });
    this.playTone({ freq: 180, endFreq: 320, type: 'sawtooth', duration: 0.11, gain: 0.18 });
    this.playTone({ freq: 520, endFreq: 720, type: 'square', duration: 0.08, gain: 0.16, delay: 0.06 });
  }

  playBucketFull() {
    this.playTone({ freq: 587, type: 'square', duration: 0.08, gain: 0.2 });
    this.playTone({ freq: 880, type: 'square', duration: 0.14, gain: 0.22, delay: 0.08 });
  }

  playUnload(accurate = false) {
    this.playNoise({ duration: 0.22, gain: 0.32, filterFreq: 360 });
    this.playTone({ freq: 392, type: 'square', duration: 0.09, gain: 0.22, delay: 0.03 });
    this.playTone({ freq: 523, type: 'square', duration: 0.1, gain: 0.22, delay: 0.11 });
    if (accurate) {
      this.playTone({ freq: 784, type: 'square', duration: 0.14, gain: 0.24, delay: 0.19 });
    }
  }

  playSpill() {
    this.playNoise({ duration: 0.15, gain: 0.25, filterFreq: 700 });
    this.playTone({ freq: 320, endFreq: 130, type: 'sawtooth', duration: 0.22, gain: 0.22 });
  }

  playObstacleHit() {
    this.playTone({ freq: 150, endFreq: 75, type: 'sawtooth', duration: 0.18, gain: 0.35 });
    this.playNoise({ duration: 0.1, gain: 0.28, filterFreq: 900 });
  }

  playMovePulse(intensity = 0.5) {
    const now = performance.now();
    if (now - this.lastMoveTick < 150) return;
    this.lastMoveTick = now;
    this.playTone({
      freq: 78 + intensity * 36,
      endFreq: 68 + intensity * 28,
      type: 'triangle',
      duration: 0.08,
      gain: 0.07,
    });
  }

  playMissionComplete() {
    const fanfare = [
      { f: 523, d: 0.1, t: 0 },
      { f: 659, d: 0.1, t: 0.1 },
      { f: 784, d: 0.1, t: 0.2 },
      { f: 1046, d: 0.28, t: 0.31 },
    ];
    fanfare.forEach((n) => {
      this.playTone({ freq: n.f, type: 'square', duration: n.d, gain: 0.24, delay: n.t });
    });
  }

  playHorn() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Punchy dual-tone JCB construction air horn (two short blasts or rich brass chord)
    const now = ctx.currentTime;
    const blasts = [
      { start: 0, dur: 0.22 },
      { start: 0.27, dur: 0.34 },
    ];
    const freqs = [311.13, 392.0, 314.0]; // Eb4 + G4 slight detune for authentic heavy vehicle horn

    blasts.forEach(({ start, dur }) => {
      const t0 = now + start;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1450, t0);
      filter.Q.setValueAtTime(2.2, t0);

      const master = ctx.createGain();
      const peak = Math.max(0.01, 0.42 * this.volume);
      master.gain.setValueAtTime(0.0001, t0);
      master.gain.linearRampToValueAtTime(peak, t0 + 0.025);
      master.gain.setValueAtTime(peak * 0.92, t0 + Math.max(0.04, dur - 0.05));
      master.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      filter.connect(master);
      master.connect(ctx.destination);

      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx === 1 ? 'sawtooth' : 'square';
        osc.frequency.setValueAtTime(f * 0.985, t0);
        osc.frequency.linearRampToValueAtTime(f, t0 + 0.03);

        const g = ctx.createGain();
        g.gain.setValueAtTime(idx === 2 ? 0.22 : 0.35, t0);
        osc.connect(g);
        g.connect(filter);

        osc.start(t0);
        osc.stop(t0 + dur + 0.03);
      });
    });
  }
}

export const soundEngine = new SoundEngine();
