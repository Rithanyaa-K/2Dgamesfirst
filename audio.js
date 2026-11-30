/**
 * Procedural Web Audio API soundscape for Enchanted Forest.
 * Generates forest breeze ambience, gentle generative chimes,
 * footsteps, obstacle bumps, magical light chords, and shrine fanfare.
 */
class EnchantedAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.ambienceGain = null;
    this.muted = false;
    this.initialized = false;
    this.musicTimer = null;
    this.lastBumpTime = 0;
    this.lastStepTime = 0;

    // D Dorian / Pentatonic frequencies for mystical forest harmony
    this.melodyNotes = [293.66, 349.23, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
  }

  unlock() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.65;
      this.masterGain.connect(this.ctx.destination);

      this.ambienceGain = this.ctx.createGain();
      this.ambienceGain.gain.value = 0.22;
      this.ambienceGain.connect(this.masterGain);

      this.initialized = true;
      this._startAmbience();
      this._startGenerativeMusic();
    } catch (_) {
      // Fail silently if browser blocks or lacks Web Audio support
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.65, now, 0.06);
    }
  }

  toggleMute() {
    this.unlock();
    this.setMuted(!this.muted);
    return this.muted;
  }

  _startAmbience() {
    if (!this.ctx) return;

    // 1. Soft forest wind / leaf rustle (filtered noise)
    const bufferSize = this.ctx.sampleRate * 3;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.035 * white) / 1.035;
      data[i] = lastOut * 2.2;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 380;
    windFilter.Q.value = 0.85;

    // Slow LFO modulates wind filter frequency for natural breathing breeze
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 160;
    lfo.connect(lfoGain);
    lfoGain.connect(windFilter.frequency);
    lfo.start();

    const windGain = this.ctx.createGain();
    windGain.gain.value = 0.18;

    noise.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(this.ambienceGain);
    noise.start();

    // 2. Warm ethereal forest pad (D3 + A3)
    const padFreqs = [146.83, 220.0];
    padFreqs.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? "sine" : "triangle";
      osc.frequency.value = freq;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 420;

      const gain = this.ctx.createGain();
      gain.gain.value = idx === 0 ? 0.16 : 0.08;

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ambienceGain);
      osc.start();
    });
  }

  _startGenerativeMusic() {
    if (!this.ctx) return;

    const scheduleNext = () => {
      if (this.initialized && !this.muted && this.ctx.state === "running") {
        const freq = this.melodyNotes[Math.floor(Math.random() * this.melodyNotes.length)];
        this._playBellTone(freq, 0.09, 2.4, "sine");
        if (Math.random() < 0.35) {
          setTimeout(() => {
            if (!this.muted && this.ctx && this.ctx.state === "running") {
              this._playBellTone(freq * 1.5, 0.045, 1.8, "triangle");
            }
          }, 260);
        }
      }
      const nextDelay = 1900 + Math.random() * 2400;
      this.musicTimer = setTimeout(scheduleNext, nextDelay);
    };

    this.musicTimer = setTimeout(scheduleNext, 900);
  }

  _playBellTone(freq, peakGain, duration, type = "sine", delay = 0) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime + delay;

    const osc = this.ctx.createOscillator();
    const oscOver = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    oscOver.type = "sine";
    oscOver.frequency.setValueAtTime(freq * 2, now);

    const overGain = this.ctx.createGain();
    overGain.gain.setValueAtTime(0.22, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    oscOver.connect(overGain);
    overGain.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    oscOver.start(now);
    osc.stop(now + duration + 0.05);
    oscOver.stop(now + duration + 0.05);
  }

  playStep() {
    if (!this.ctx || this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this.lastStepTime < 250) return;
    this.lastStepTime = nowMs;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(110 + Math.random() * 25, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.055);

    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  playBump() {
    if (!this.ctx || this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this.lastBumpTime < 320) return;
    this.lastBumpTime = nowMs;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.11);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playLightCollect(index, total) {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const baseIdx = Math.min(index, this.melodyNotes.length - 1);
    const root = this.melodyNotes[baseIdx];
    this._playBellTone(root, 0.22, 1.3, "sine", 0);
    this._playBellTone(root * 1.25, 0.16, 1.4, "triangle", 0.08);
    this._playBellTone(root * 1.5, 0.14, 1.6, "sine", 0.16);
    if (index === total - 1) {
      this._playBellTone(root * 2, 0.15, 2.0, "sine", 0.24);
    }
  }

  playGuidePulse() {
    this.unlock();
    if (!this.ctx || this.muted) return;
    this._playBellTone(587.33, 0.12, 0.85, "sine", 0);
    this._playBellTone(880.0, 0.09, 1.0, "sine", 0.09);
  }

  playShrineAwaken() {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const chord = [293.66, 440.0, 523.25, 659.25, 880.0];
    chord.forEach((f, i) => {
      this._playBellTone(f, 0.15, 2.6, i % 2 === 0 ? "sine" : "triangle", i * 0.09);
    });
  }

  playVictory() {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const arpeggio = [293.66, 349.23, 440.0, 587.33, 659.25, 880.0, 1174.66];
    arpeggio.forEach((f, i) => {
      this._playBellTone(f, 0.17, 3.0, "sine", i * 0.11);
    });
  }
}

window.EnchantedAudio = EnchantedAudio;
