import * as THREE from 'three';

/**
 * Multi-directional Gerstner wave spectrum starting parameters.
 * 6 independent waves across large swells, medium chop, and capillary surface ripples.
 */
export const DEFAULT_WAVE_PARAMETERS = [
  { amplitude: 0.22, wavelength: 8.0, direction: 0, speed: 0.8, steepness: 0.20, phase: 0.0 },
  { amplitude: 0.13, wavelength: 5.0, direction: 55, speed: 1.1, steepness: 0.18, phase: 1.1 },
  { amplitude: 0.09, wavelength: 3.0, direction: 125, speed: 1.4, steepness: 0.15, phase: 2.3 },
  { amplitude: 0.045, wavelength: 1.8, direction: 210, speed: 1.8, steepness: 0.12, phase: 0.7 },
  { amplitude: 0.025, wavelength: 0.9, direction: 290, speed: 2.2, steepness: 0.10, phase: 3.4 },
  { amplitude: 0.015, wavelength: 0.5, direction: 160, speed: 2.8, steepness: 0.08, phase: 4.9 },
];

export const WATER_STYLE_PRESETS = {
  pool: {
    id: 'pool',
    label: 'Swimming Pool',
    waveScale: 0.16,
    shallowColor: 0x35d4ef,
    deepColor: 0x054f7a,
    foamCoverage: 0.06,
    foamBrightness: 0.92,
    foamOpacity: 0.48,
    foamDensity: 0.55,
    bubbleSize: 1.15,
    patternScale: 1.45,
    foamSpeed: 0.65,
    dissipationRate: 1.45,
    formationIntensity: 0.35,
    turbulenceIntensity: 0.28,
    clarity: 0.9,
  },
  natural: {
    id: 'natural',
    label: 'Blue Lake',
    waveScale: 0.34,
    shallowColor: 0x5b9fe6,
    deepColor: 0x255587,
    foamCoverage: 0.06,
    foamBrightness: 0.94,
    foamOpacity: 0.42,
    foamDensity: 0.58,
    bubbleSize: 1.15,
    patternScale: 1.1,
    foamSpeed: 0.72,
    dissipationRate: 1.25,
    formationIntensity: 0.36,
    turbulenceIntensity: 0.38,
    clarity: 0.18,
  },
  ocean: {
    id: 'ocean',
    label: 'Ocean Foam',
    waveScale: 0.82,
    shallowColor: 0x10333b,
    deepColor: 0x061116,
    foamCoverage: 0.44,
    foamBrightness: 0.96,
    foamOpacity: 0.88,
    foamDensity: 0.95,
    bubbleSize: 1.25,
    patternScale: 1.05,
    foamSpeed: 1.15,
    dissipationRate: 0.85,
    formationIntensity: 0.85,
    turbulenceIntensity: 0.95,
    clarity: 0.16,
  },
};

/**
 * Converts a degree-based wave list into GPU-friendly vec4 uniform arrays:
 * waveA[i] = (dirX, dirZ, k, amplitude)
 * waveB[i] = (omega, steepness, phase, speed)
 */
export function compileWaveUniformArrays(waves = DEFAULT_WAVE_PARAMETERS) {
  const waveA = [];
  const waveB = [];
  for (let i = 0; i < 6; i++) {
    const w = waves[i] || DEFAULT_WAVE_PARAMETERS[i];
    const rad = (w.direction * Math.PI) / 180;
    const dx = Math.cos(rad);
    const dz = Math.sin(rad);
    const k = (Math.PI * 2) / Math.max(0.25, w.wavelength);
    const omega = k * w.speed;
    waveA.push(new THREE.Vector4(dx, dz, k, w.amplitude));
    waveB.push(new THREE.Vector4(omega, w.steepness, w.phase ?? i * 1.13, w.speed));
  }
  return { waveA, waveB };
}

/**
 * Exact CPU evaluation of the 6-wave Gerstner summation for buoyancy & swimmer alignment.
 */
export function evaluateGerstnerWaveHeight(x, z, t, waveScale = 1.0, waves = DEFAULT_WAVE_PARAMETERS) {
  let h = 0;
  for (let i = 0; i < waves.length; i++) {
    const w = waves[i];
    const rad = (w.direction * Math.PI) / 180;
    const dx = Math.cos(rad);
    const dz = Math.sin(rad);
    const k = (Math.PI * 2) / Math.max(0.25, w.wavelength);
    const omega = k * w.speed;
    const arg = k * (dx * x + dz * z) - omega * t + (w.phase ?? i * 1.13);
    h += w.amplitude * waveScale * Math.sin(arg);
  }
  return h;
}
