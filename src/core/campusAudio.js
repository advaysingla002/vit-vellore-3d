/**
 * Procedural Web Audio Manager for:
 * 1. Distinct vehicle engine sounds (bike, scooter, car, bus) modulated by speed
 * 2. Spatial ambient bird chirps near Technology Tower, VIT Lake, and Campus Gardens
 */

const BIRD_ZONES = [
  { x: 338, z: -216, radius: 75 }, // TT Fountain Garden
  { x: 338, z: -168, radius: 70 }, // Technology Tower
  { x: 360, z: -85, radius: 95 },  // VIT Lake West/Center
  { x: 430, z: -110, radius: 90 }, // VIT Lake East
  { x: 0, z: 10, radius: 55 },     // Main Gate Fountain Garden
  { x: 95, z: -24, radius: 50 },   // Periyar Library Garden
  { x: 144, z: -190, radius: 65 }, // Woodys Garden
  { x: 502, z: -185, radius: 55 }, // Mother Teresa Courtyard Garden
];

export class CampusAudioManager {
  constructor() {
    this.ctx = null;
    this.vehicleNodes = null;
    this.activeVehicleType = null;
    this._birdTimer = 0.8;
    this._scooterAudio = new Audio('/audio/scooter.mp3');
    this._scooterAudio.loop = true;
    this._scooterAudio.preload = 'auto';
    this._boundUnlock = () => this._unlock();
    window.addEventListener('keydown', this._boundUnlock, { passive: true });
    window.addEventListener('pointerdown', this._boundUnlock, { passive: true });
  }

  _unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  startVehicleSound(type) {
    this._unlock();
    if (type === 'scooter') {
      if (this.activeVehicleType === 'scooter') return;
      this.stopVehicleSound();
      this.activeVehicleType = 'scooter';
      this._scooterAudio.currentTime = 0;
      this._scooterAudio.volume = 0.45;
      this._scooterAudio.playbackRate = 1.0;
      this._scooterAudio.play().catch(() => {});
      return;
    }
    if (!this.ctx) return;
    if (this.activeVehicleType === type && this.vehicleNodes) return;
    this.stopVehicleSound();

    const ctx = this.ctx;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
    masterGain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + 0.15);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const g1 = ctx.createGain();
    const g2 = ctx.createGain();

    let lfo = null;
    let lfoGain = null;

    if (type === 'bike') {
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.value = 68;
      osc2.frequency.value = 136;
      filter.frequency.value = 520;
      filter.Q.value = 3.2;
      g1.gain.value = 0.65;
      g2.gain.value = 0.45;
    } else if (type === 'supercar' || type === 'racing') {
      // Italian V8 / Track GT3: crisp harmonic bark
      osc1.type = 'sawtooth';
      osc2.type = 'sawtooth';
      osc1.frequency.value = 64;
      osc2.frequency.value = 96; // perfect 5th harmonic richness!
      filter.frequency.value = 420;
      filter.Q.value = 2.8;
      g1.gain.value = 0.6;
      g2.gain.value = 0.48;
    } else if (type === 'hypercar') {
      // V10/V12 Hypercar wail
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.value = 74;
      osc2.frequency.value = 148;
      filter.frequency.value = 540;
      filter.Q.value = 3.6;
      g1.gain.value = 0.62;
      g2.gain.value = 0.52;
    } else if (type === 'ev') {
      // Luxury EV / Utility EV: futuristic dual-tone inverter hum
      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.value = 130;
      osc2.frequency.value = 390;
      filter.frequency.value = 950;
      filter.Q.value = 1.2;
      g1.gain.value = 0.48;
      g2.gain.value = 0.22;
    } else if (type === 'classic') {
      // Classic carbureted V8 cam lope
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.value = 38;
      osc2.frequency.value = 76;
      filter.frequency.value = 260;
      filter.Q.value = 2.4;
      g1.gain.value = 0.68;
      g2.gain.value = 0.4;
      lfo = ctx.createOscillator();
      lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = 6.5;
      lfoGain.gain.value = 0.035;
      lfo.connect(lfoGain);
      lfoGain.connect(masterGain.gain);
      lfo.start();
    } else if (type === 'bus') {
      // VIT Yellow Campus Bus: deep diesel coach rumble with air-chug LFO
      osc1.type = 'sawtooth';
      osc2.type = 'square';
      osc1.frequency.value = 29;
      osc2.frequency.value = 14.5;
      filter.frequency.value = 180;
      filter.Q.value = 2.0;
      g1.gain.value = 0.72;
      g2.gain.value = 0.42;

      lfo = ctx.createOscillator();
      lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = 9;
      lfoGain.gain.value = 0.04;
      lfo.connect(lfoGain);
      lfoGain.connect(masterGain.gain);
      lfo.start();
    } else {
      // Car / SUV / Hatchback
      osc1.type = 'sawtooth';
      osc2.type = 'sine';
      osc1.frequency.value = type === 'suv' ? 40 : 48;
      osc2.frequency.value = type === 'suv' ? 80 : 96;
      filter.frequency.value = type === 'hatchback' ? 320 : 260;
      filter.Q.value = 1.8;
      g1.gain.value = 0.56;
      g2.gain.value = 0.42;
    }

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(filter);
    g2.connect(filter);
    osc1.start();
    osc2.start();

    this.activeVehicleType = type;
    this.vehicleNodes = { masterGain, filter, osc1, osc2, lfo };
  }

  updateVehicleSound(type, speedRatio) {
    const r = Math.max(0, Math.min(1, speedRatio));
    if (type === 'scooter') {
      if (this.activeVehicleType !== 'scooter') {
        this.startVehicleSound('scooter');
      }
      this._scooterAudio.playbackRate = 0.9 + r * 0.55;
      this._scooterAudio.volume = 0.4 + r * 0.45;
      return;
    }
    if (!this.ctx || this.ctx.state !== 'running') return;
    if (!this.vehicleNodes || this.activeVehicleType !== type) {
      this.startVehicleSound(type);
      if (!this.vehicleNodes) return;
    }

    const t = this.ctx.currentTime;
    const { osc1, osc2, filter, masterGain, lfo } = this.vehicleNodes;

    if (type === 'bike') {
      const f1 = 68 + r * 165;
      osc1.frequency.setTargetAtTime(f1, t, 0.06);
      osc2.frequency.setTargetAtTime(f1 * 2.0, t, 0.06);
      filter.frequency.setTargetAtTime(480 + r * 1750, t, 0.06);
      masterGain.gain.setTargetAtTime(0.08 + r * 0.11, t, 0.08);
    } else if (type === 'supercar' || type === 'racing') {
      const f1 = 64 + r * 185;
      osc1.frequency.setTargetAtTime(f1, t, 0.05);
      osc2.frequency.setTargetAtTime(f1 * 1.5, t, 0.05);
      filter.frequency.setTargetAtTime(380 + r * 2200, t, 0.05);
      masterGain.gain.setTargetAtTime(0.09 + r * 0.12, t, 0.06);
    } else if (type === 'hypercar') {
      const f1 = 74 + r * 220;
      osc1.frequency.setTargetAtTime(f1, t, 0.045);
      osc2.frequency.setTargetAtTime(f1 * 2.0, t, 0.045);
      filter.frequency.setTargetAtTime(520 + r * 2600, t, 0.045);
      masterGain.gain.setTargetAtTime(0.095 + r * 0.12, t, 0.06);
    } else if (type === 'ev') {
      const f1 = 130 + r * 280;
      osc1.frequency.setTargetAtTime(f1, t, 0.07);
      osc2.frequency.setTargetAtTime(f1 * 3.0, t, 0.07);
      filter.frequency.setTargetAtTime(750 + r * 1850, t, 0.07);
      masterGain.gain.setTargetAtTime(0.04 + r * 0.08, t, 0.08);
    } else if (type === 'classic') {
      const f1 = 38 + r * 105;
      osc1.frequency.setTargetAtTime(f1, t, 0.07);
      osc2.frequency.setTargetAtTime(f1 * 2.0, t, 0.07);
      filter.frequency.setTargetAtTime(240 + r * 780, t, 0.07);
      if (lfo) lfo.frequency.setTargetAtTime(6.5 + r * 12, t, 0.08);
      masterGain.gain.setTargetAtTime(0.085 + r * 0.1, t, 0.08);
    } else if (type === 'bus') {
      const f1 = 29 + r * 48;
      osc1.frequency.setTargetAtTime(f1, t, 0.08);
      osc2.frequency.setTargetAtTime(f1 * 0.5, t, 0.08);
      filter.frequency.setTargetAtTime(160 + r * 280, t, 0.08);
      if (lfo) lfo.frequency.setTargetAtTime(8 + r * 14, t, 0.08);
      masterGain.gain.setTargetAtTime(0.11 + r * 0.09, t, 0.08);
    } else {
      const base = type === 'suv' ? 40 : 48;
      const f1 = base + r * 98;
      osc1.frequency.setTargetAtTime(f1, t, 0.07);
      osc2.frequency.setTargetAtTime(f1 * 2.0, t, 0.07);
      filter.frequency.setTargetAtTime(240 + r * 680, t, 0.07);
      masterGain.gain.setTargetAtTime(0.07 + r * 0.09, t, 0.08);
    }
  }

  playHorn(profile = 'car') {
    this._unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dur = profile === 'bus' ? 0.55 : 0.28;
    const freqs =
      profile === 'bus'
        ? [215, 272]
        : profile === 'bike' || profile === 'scooter'
        ? [510]
        : [405, 508];

    freqs.forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = profile === 'bus' ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(profile === 'bus' ? 0.14 : 0.1, now + 0.03);
      gain.gain.setValueAtTime(profile === 'bus' ? 0.13 : 0.09, now + dur - 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    });
  }

  playIgnition(profile = 'car') {
    this._unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    if (profile === 'ev') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.18);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(42, now);
      osc.frequency.exponentialRampToValueAtTime(profile === 'supercar' || profile === 'hypercar' ? 145 : 95, now + 0.16);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.34);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.1, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  stopVehicleSound() {
    if (this.activeVehicleType === 'scooter') {
      try {
        this._scooterAudio.pause();
        this._scooterAudio.currentTime = 0;
      } catch {
        // ignore
      }
      this.activeVehicleType = null;
    }
    if (!this.vehicleNodes) return;
    const { osc1, osc2, lfo, masterGain } = this.vehicleNodes;
    try {
      if (this.ctx) {
        masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.04);
      }
      setTimeout(() => {
        try {
          osc1.stop();
          osc2.stop();
          if (lfo) lfo.stop();
        } catch {
          // ignore already-stopped
        }
      }, 90);
    } catch {
      // ignore
    }
    this.vehicleNodes = null;
    this.activeVehicleType = null;
  }

  updateBirdAmbience(dt, playerPos, isExterior) {
    if (!isExterior || !this.ctx || this.ctx.state !== 'running') return;

    let maxIntensity = 0;
    for (let i = 0; i < BIRD_ZONES.length; i++) {
      const z = BIRD_ZONES[i];
      const d = Math.hypot(playerPos.x - z.x, playerPos.z - z.z);
      if (d < z.radius) {
        const intensity = 1 - d / z.radius;
        if (intensity > maxIntensity) maxIntensity = intensity;
      }
    }
    if (maxIntensity <= 0.04) return;

    this._birdTimer -= dt;
    if (this._birdTimer <= 0) {
      this._birdTimer = 0.75 + Math.random() * 1.9;
      this._playBirdChirp(maxIntensity);
    }
  }

  _playBirdChirp(intensity) {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const chirps = Math.random() < 0.5 ? 2 : 3;

    for (let i = 0; i < chirps; i++) {
      const start = now + i * (0.09 + Math.random() * 0.06);
      const dur = 0.065 + Math.random() * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      const baseFreq = 2100 + Math.random() * 1500;
      const endFreq = baseFreq + (Math.random() > 0.35 ? 900 : -650);
      osc.frequency.setValueAtTime(baseFreq, start);
      osc.frequency.exponentialRampToValueAtTime(Math.max(900, endFreq), start + dur);

      const peak = (0.035 + Math.random() * 0.035) * intensity;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(peak, start + dur * 0.25);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    }
  }
}
