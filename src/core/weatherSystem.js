import * as THREE from 'three';

function createVolumetricCloudTexture(variant = 'cumulus') {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  let seed = variant === 'cumulus' ? 194827 : 773159;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  if (variant === 'cumulus') {
    // Multi-lobe billowing cumulus puff texture: radiant white upper crown + soft azure-silver shaded base
    const puffs = [
      [0.50, 0.56, 0.25, 0.90],
      [0.34, 0.57, 0.20, 0.84],
      [0.66, 0.57, 0.21, 0.85],
      [0.42, 0.43, 0.19, 0.92],
      [0.57, 0.44, 0.18, 0.90],
      [0.24, 0.61, 0.14, 0.72],
      [0.76, 0.60, 0.15, 0.74],
      [0.50, 0.36, 0.15, 0.82],
    ];
    puffs.forEach(([px, py, rad, alpha]) => {
      const cx = px * size;
      const cy = py * size;
      const r = rad * size;
      const grad = ctx.createRadialGradient(cx, cy - r * 0.22, r * 0.08, cx, cy, r);
      grad.addColorStop(0.0, `rgba(255, 255, 255, ${alpha})`);
      grad.addColorStop(0.45, `rgba(246, 250, 255, ${alpha * 0.76})`);
      grad.addColorStop(0.76, `rgba(218, 232, 248, ${alpha * 0.34})`);
      grad.addColorStop(1.0, 'rgba(205, 224, 245, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    });
    for (let i = 0; i < 28; i++) {
      const cx = (0.2 + rnd() * 0.6) * size;
      const cy = (0.34 + rnd() * 0.36) * size;
      const r = (0.05 + rnd() * 0.11) * size;
      const grad = ctx.createRadialGradient(cx, cy, r * 0.05, cx, cy, r);
      grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.26)');
      grad.addColorStop(0.65, 'rgba(242, 248, 255, 0.12)');
      grad.addColorStop(1.0, 'rgba(220, 234, 248, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Soft feathered wispy high-altitude cirrus/altocumulus streak veil (Photo 2!)
    for (let i = 0; i < 38; i++) {
      const cx = (0.16 + rnd() * 0.68) * size;
      const cy = (0.30 + rnd() * 0.40) * size;
      const rx = (0.10 + rnd() * 0.18) * size;
      const ry = rx * (0.28 + rnd() * 0.24);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((rnd() - 0.5) * 0.38);
      ctx.scale(1, ry / rx);
      const grad = ctx.createRadialGradient(0, 0, rx * 0.05, 0, 0, rx);
      grad.addColorStop(0.0, 'rgba(255, 252, 250, 0.38)');
      grad.addColorStop(0.5, 'rgba(252, 240, 242, 0.20)');
      grad.addColorStop(1.0, 'rgba(235, 232, 245, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createLensFlareTexture(isRing = false) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (isRing) {
    const g = ctx.createRadialGradient(128, 128, 48, 128, 128, 126);
    g.addColorStop(0, 'rgba(255, 235, 190, 0)');
    g.addColorStop(0.65, 'rgba(255, 225, 175, 0.28)');
    g.addColorStop(0.85, 'rgba(180, 220, 255, 0.14)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
  } else {
    const g = ctx.createRadialGradient(128, 128, 2, 128, 128, 128);
    g.addColorStop(0, 'rgba(255, 255, 248, 0.92)');
    g.addColorStop(0.22, 'rgba(255, 238, 195, 0.45)');
    g.addColorStop(0.55, 'rgba(255, 210, 150, 0.12)');
    g.addColorStop(1, 'rgba(255, 200, 140, 0)');
    ctx.fillStyle = g;
  }
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const WEATHER_PRESETS = {
  morning: {
    id: 'morning',
    label: 'Morning',
    timeText: '07:45 AM',
    sunOffset: new THREE.Vector3(74, 24, 34),
    sunColor: 0xffe2ba,
    sunIntensity: 1.55,
    hemiSky: 0x9ecaff,
    hemiGround: 0x2c3624,
    hemiIntensity: 0.48,
    fogColor: 0xc2d9ed,
    fogDensity: 0.00145,
    skyTop: 0x4b87d1,
    skyHorizon: 0xe6eff8,
    cloudLight: 0xfff5ec,
    cloudShadow: 0x99adc6,
    cloudWarm: 0xffc8c6,
    cloudWarmMix: 0.38,
    cloudCover: 0.52,
    windSpeed: 0.85,
    exposure: 0.88,
    bloomStrength: 0.14,
    bloomThreshold: 1.5,
    nightFactor: 0.02,
    rainIntensity: 0.0,
    lampIntensity: 0.55,
    windowEmissive: 0.12,
    envTop: [0.18, 0.38, 0.72],
    envHorizon: [0.68, 0.76, 0.84],
    envGround: [0.16, 0.2, 0.14],
  },
  sunny: {
    id: 'sunny',
    label: 'Sunny Day',
    timeText: '01:30 PM',
    sunOffset: new THREE.Vector3(58, 42, 40),
    sunColor: 0xfff0d4,
    sunIntensity: 1.82,
    hemiSky: 0x8cc2ff,
    hemiGround: 0x26311d,
    hemiIntensity: 0.42,
    fogColor: 0xb7d9f4,
    fogDensity: 0.00088,
    skyTop: 0x3b84d8,
    skyHorizon: 0xd9eeff,
    cloudLight: 0xffffff,
    cloudShadow: 0x8eb1d4,
    cloudWarm: 0xffdfd4,
    cloudWarmMix: 0.14,
    cloudCover: 0.58,
    windSpeed: 1.0,
    exposure: 0.86,
    bloomStrength: 0.10,
    bloomThreshold: 1.65,
    nightFactor: 0.0,
    rainIntensity: 0.0,
    lampIntensity: 0.3,
    windowEmissive: 0.04,
    envTop: [0.18, 0.42, 0.78],
    envHorizon: [0.64, 0.80, 0.94],
    envGround: [0.14, 0.18, 0.12],
  },
  cloudy: {
    id: 'cloudy',
    label: 'Overcast',
    timeText: '04:15 PM',
    sunOffset: new THREE.Vector3(30, 56, 26),
    sunColor: 0xdbe4ef,
    sunIntensity: 1.05,
    hemiSky: 0xaab9cc,
    hemiGround: 0x2c342e,
    hemiIntensity: 0.62,
    fogColor: 0x9eb0c4,
    fogDensity: 0.0021,
    skyTop: 0x566980,
    skyHorizon: 0xb5c2d0,
    cloudLight: 0xe6edf5,
    cloudShadow: 0x67788d,
    cloudWarm: 0xd6dde8,
    cloudWarmMix: 0.05,
    cloudCover: 0.80,
    windSpeed: 1.75,
    exposure: 0.88,
    bloomStrength: 0.11,
    bloomThreshold: 1.55,
    nightFactor: 0.05,
    rainIntensity: 0.0,
    lampIntensity: 0.75,
    windowEmissive: 0.22,
    envTop: [0.34, 0.42, 0.52],
    envHorizon: [0.64, 0.7, 0.78],
    envGround: [0.14, 0.16, 0.15],
  },
  golden: {
    id: 'golden',
    label: 'Golden Hour',
    timeText: '05:50 PM',
    sunOffset: new THREE.Vector3(-76, 22, -48),
    sunColor: 0xffb366,
    sunIntensity: 1.95,
    hemiSky: 0xffd2a6,
    hemiGround: 0x362a20,
    hemiIntensity: 0.40,
    fogColor: 0xe3b89a,
    fogDensity: 0.0016,
    skyTop: 0x5c7eb8,
    skyHorizon: 0xf6d8c4,
    cloudLight: 0xffe4d6,
    cloudShadow: 0x7b789c,
    cloudWarm: 0xffa6b4,
    cloudWarmMix: 0.62,
    cloudCover: 0.60,
    windSpeed: 1.25,
    exposure: 0.90,
    bloomStrength: 0.20,
    bloomThreshold: 1.45,
    nightFactor: 0.08,
    rainIntensity: 0.0,
    lampIntensity: 1.25,
    windowEmissive: 0.35,
    envTop: [0.26, 0.38, 0.64],
    envHorizon: [0.90, 0.72, 0.64],
    envGround: [0.16, 0.13, 0.10],
  },
  monsoon: {
    id: 'monsoon',
    label: 'Monsoon Rain',
    timeText: '03:40 PM',
    sunOffset: new THREE.Vector3(24, 62, 22),
    sunColor: 0xc5d5e8,
    sunIntensity: 0.78,
    hemiSky: 0x8ea4bc,
    hemiGround: 0x222b25,
    hemiIntensity: 0.56,
    fogColor: 0x7a8ca0,
    fogDensity: 0.0044,
    skyTop: 0x334459,
    skyHorizon: 0x8092a6,
    cloudLight: 0xb2c0d0,
    cloudShadow: 0x414f5e,
    cloudWarm: 0x8b99aa,
    cloudWarmMix: 0.0,
    cloudCover: 0.86,
    windSpeed: 2.8,
    exposure: 0.88,
    bloomStrength: 0.14,
    bloomThreshold: 1.38,
    nightFactor: 0.12,
    rainIntensity: 1.0,
    lampIntensity: 1.55,
    windowEmissive: 0.48,
    envTop: [0.22, 0.30, 0.42],
    envHorizon: [0.48, 0.56, 0.65],
    envGround: [0.12, 0.15, 0.15],
  },
  night: {
    id: 'night',
    label: 'Campus Night',
    timeText: '09:30 PM',
    sunOffset: new THREE.Vector3(-42, 64, 40),
    sunColor: 0x9ebef2,
    sunIntensity: 0.40,
    hemiSky: 0x223456,
    hemiGround: 0x0e1420,
    hemiIntensity: 0.40,
    fogColor: 0x0b1324,
    fogDensity: 0.0032,
    skyTop: 0x040914,
    skyHorizon: 0x162542,
    cloudLight: 0x3b4d6d,
    cloudShadow: 0x0f172a,
    cloudWarm: 0x3b4d6d,
    cloudWarmMix: 0.0,
    cloudCover: 0.38,
    windSpeed: 0.7,
    exposure: 1.00,
    bloomStrength: 0.28,
    bloomThreshold: 1.15,
    nightFactor: 1.0,
    rainIntensity: 0.0,
    lampIntensity: 2.35,
    windowEmissive: 0.85,
    envTop: [0.03, 0.06, 0.14],
    envHorizon: [0.12, 0.20, 0.36],
    envGround: [0.06, 0.07, 0.09],
  },
};

export const WEATHER_ORDER = ['morning', 'sunny', 'cloudy', 'golden', 'monsoon', 'night', 'auto'];

/**
 * Manages photorealistic physical sky dome, solar Lensflare, drifting FBM clouds,
 * dynamic sun/moon & auto day-night cycle, GPU 3D monsoon rain streaks,
 * wet road specular response, streetlamp ground pools, and night window illumination.
 */
export class WeatherSystem {
  constructor(engine) {
    this.engine = engine;
    this.currentPresetId = 'sunny';
    this.autoCycle = false;
    this._cyclePhase = 0.22; // Start near bright sunlit afternoon
    this._lastIBLTime = -10;
    this.isInterior = false;
    this.roadMaterials = [];
    this.glassMaterials = [];
    this.lampMaterials = [];
    this.lampHalos = [];
    this.waterMaterials = [];
    this.windUniform = { value: 0 };

    this.currentNightFactor = 0.0;
    this.currentRainIntensity = 0.0;

    this.sunAnchor = new THREE.Vector3(0, 0, 0);
    this.skyMesh = this._createSkyMesh();
    this.cloudCanopy = this._create3DCloudCanopy();
    this.rainMesh = this._createRainSystem();
    this.puddleSystem = this._createPuddleSystem();
    this.sunFlareGroup = this._createSolarLensflare();
    this.engine.scene.add(this.skyMesh);
    this.engine.scene.add(this.cloudCanopy.group);
    this.engine.scene.add(this.rainMesh);
    this.engine.scene.add(this.puddleSystem.group);
    this.engine.scene.add(this.sunFlareGroup);

    this.applyPreset('sunny', true);
  }

  _create3DCloudCanopy() {
    const group = new THREE.Group();
    group.name = 'CampusSkyCloudCanopy';

    const cumulusTex = createVolumetricCloudTexture('cumulus');
    const wispyTex = createVolumetricCloudTexture('wispy');

    const cumulusMat = new THREE.MeshBasicMaterial({
      map: cumulusTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      fog: false,
      side: THREE.DoubleSide,
    });
    const wispyMat = new THREE.MeshBasicMaterial({
      map: wispyTex,
      color: 0xfff0ec,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      fog: false,
      side: THREE.DoubleSide,
    });

    // Crossed billboard/dome geometry so cumulus clouds look plush both from ground horizon and high overhead
    const cumGeo = new THREE.PlaneGeometry(1, 0.56);
    const wispGeo = new THREE.PlaneGeometry(1, 0.62);
    wispGeo.rotateX(-Math.PI / 2);

    const cumCount = 86;
    const wispCount = 52;
    const cumMesh = new THREE.InstancedMesh(cumGeo, cumulusMat, cumCount);
    const wispMesh = new THREE.InstancedMesh(wispGeo, wispyMat, wispCount);
    cumMesh.frustumCulled = false;
    wispMesh.frustumCulled = false;
    cumMesh.renderOrder = -2;
    wispMesh.renderOrder = -3;

    let seed = 314159;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const cumData = [];
    const span = 500; // Tile grid [-250..+250] around camera inside camera.far=360!
    for (let i = 0; i < cumCount; i++) {
      cumData.push({
        baseX: (rnd() - 0.5) * span,
        y: 68 + rnd() * 54,
        baseZ: (rnd() - 0.5) * span,
        scaleW: 48 + rnd() * 68,
        scaleH: 38 + rnd() * 52,
        speedMul: 0.65 + rnd() * 0.7,
        rotOffset: (rnd() - 0.5) * 0.35,
      });
    }

    const wispData = [];
    for (let i = 0; i < wispCount; i++) {
      wispData.push({
        baseX: (rnd() - 0.5) * span,
        y: 112 + rnd() * 44,
        baseZ: (rnd() - 0.5) * span,
        scaleW: 85 + rnd() * 95,
        scaleD: 56 + rnd() * 64,
        rotY: (rnd() - 0.5) * 1.4,
        speedMul: 0.45 + rnd() * 0.45,
      });
    }

    group.add(wispMesh, cumMesh);
    return {
      group,
      cumMesh,
      wispMesh,
      cumulusMat,
      wispyMat,
      cumData,
      wispData,
      span,
      dummy: new THREE.Object3D(),
    };
  }

  _createPuddleSystem() {
    const spots = [
      [-1.5, 32, 3.2, 2.1], [2.4, 18, 2.8, 1.9], [-28, -11.5, 4.2, 2.4], [14, -12.5, 3.8, 2.2],
      [64, -12, 4.0, 2.5], [118, -11, 3.6, 2.2], [176, -12.2, 4.4, 2.5], [238, -11.5, 3.9, 2.3],
      [-63.5, 6, 3.4, 2.0], [-64.2, -46, 3.6, 2.4], [-63.8, -108, 3.5, 2.1], [-64.5, -182, 4.0, 2.4],
      [-86, 8, 3.8, 2.4], [-94, 20, 3.2, 1.8], [268, -42, 3.5, 2.2], [252, -72, 3.4, 2.2],
      [252, -148, 3.8, 2.4], [252, -210, 3.6, 2.3], [16, -86, 3.8, 2.1], [86, -86, 4.2, 2.3],
      [154, -86, 3.5, 2.0], [18, -226, 4.5, 2.6], [134, -226, 4.1, 2.3], [274, -226, 3.9, 2.4],
      [408, -226, 3.8, 2.2], [492, -226, 4.0, 2.3], [462, -226, 3.8, 2.1], [568, -226, 3.9, 2.2],
      [656, -226, 4.2, 2.4], [728, -226, 3.5, 2.0], [510, -176, 3.4, 2.0], [642, -172, 3.8, 2.2],
    ];
    const group = new THREE.Group();
    const puddleMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f1d2c,
      roughness: 0.035,
      metalness: 0.86,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 2.3,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const puddleGeo = new THREE.CircleGeometry(1, 20);
    puddleGeo.rotateX(-Math.PI / 2);
    const mesh = new THREE.InstancedMesh(puddleGeo, puddleMat, spots.length);
    const dummy = new THREE.Object3D();
    spots.forEach(([x, z, rx, rz], idx) => {
      dummy.position.set(x, 0.026, z);
      dummy.rotation.set(0, (idx * 0.7) % Math.PI, 0);
      dummy.scale.set(rx, 1, rz);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.visible = false;
    group.add(mesh);

    // Subtle animated raindrop surface ripple rings on nearby puddles
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const ringGeo = new THREE.RingGeometry(0.18, 0.24, 18);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMesh = new THREE.InstancedMesh(ringGeo, ringMat, 16);
    ringMesh.visible = false;
    group.add(ringMesh);

    return { group, mesh, puddleMat, ringMesh, ringMat, spots };
  }

  getFormattedTimeAndLabel() {
    if (this.autoCycle) {
      // Map _cyclePhase (0..1 -> 06:00 .. next 06:00)
      const totalMins = Math.round(((this._cyclePhase * 24 + 6) % 24) * 60);
      const hh24 = Math.floor(totalMins / 60);
      const mm = String(totalMins % 60).padStart(2, '0');
      const ampm = hh24 >= 12 ? 'PM' : 'AM';
      const hh12 = ((hh24 + 11) % 12) + 1;
      const phase =
        this.currentNightFactor > 0.55
          ? 'Campus Night'
          : hh24 < 10
          ? 'Morning'
          : hh24 >= 17
          ? 'Golden Sunset'
          : 'Daylight';
      return `${String(hh12).padStart(2, '0')}:${mm} ${ampm} · ${phase}`;
    }
    const p = WEATHER_PRESETS[this.currentPresetId] || WEATHER_PRESETS.sunny;
    return `${p.timeText} · ${p.label}`;
  }

  _createSolarLensflare() {
    const holder = new THREE.Object3D();
    const glowTex = createLensFlareTexture(false);
    const ringTex = createLensFlareTexture(true);

    const coreMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xfff1cc,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const core = new THREE.Sprite(coreMat);
    core.scale.set(42, 42, 1);

    const haloMat = new THREE.SpriteMaterial({
      map: ringTex,
      color: 0xffd7a8,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(78, 78, 1);

    holder.add(core, halo);
    return holder;
  }

  _createSkyMesh() {
    const skyGeo = new THREE.SphereGeometry(285, 24, 16);
    this.skyUniforms = {
      uSunDir: { value: new THREE.Vector3(0.55, 0.65, 0.45).normalize() },
      uTopColor: { value: new THREE.Color(0x1d61c7) },
      uHorizonColor: { value: new THREE.Color(0xc5e3ff) },
      uSunColor: { value: new THREE.Color(0xfff4de) },
      uCloudLight: { value: new THREE.Color(0xffffff) },
      uCloudShadow: { value: new THREE.Color(0x8eb1d4) },
      uCloudWarm: { value: new THREE.Color(0xffdfd4) },
      uCloudWarmMix: { value: 0.14 },
      uCloudCover: { value: 0.58 },
      uWindSpeed: { value: 1.0 },
      uNightFactor: { value: 0.0 },
      uRainFactor: { value: 0.0 },
      uTime: { value: 0.0 },
    };

    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: this.skyUniforms,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uSunDir;
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunColor;
        uniform vec3 uCloudLight;
        uniform vec3 uCloudShadow;
        uniform vec3 uCloudWarm;
        uniform float uCloudWarmMix;
        uniform float uCloudCover;
        uniform float uWindSpeed;
        uniform float uNightFactor;
        uniform float uRainFactor;
        uniform float uTime;
        varying vec3 vDir;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float noise2D(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float amp = 0.52;
          mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
          for (int i = 0; i < 5; i++) {
            v += amp * noise2D(p);
            p = rot * p * 2.04 + vec2(1.7, 9.2);
            amp *= 0.5;
          }
          return v;
        }

        float hash31(vec3 p) {
          p = fract(p * 0.1031);
          p += dot(p, p.yzx + 33.33);
          return fract((p.x + p.y) * p.z);
        }

        void main() {
          vec3 dir = normalize(vDir);
          float yClamped = max(dir.y, 0.0);

          // Airy Rayleigh vertical atmospheric gradient + soft white horizon glow
          vec3 col = mix(uHorizonColor, uTopColor, pow(yClamped, 0.56));
          float sunDot = max(dot(dir, uSunDir), 0.0);

          // Atmospheric Mie warm scattering near solar azimuth
          float mieWide = pow(sunDot, 4.5) * (1.0 - uRainFactor * 0.72);
          col += uSunColor * mieWide * (0.26 + uNightFactor * -0.18);

          // Crisp solar disc + optical corona
          float sunHalo = pow(sunDot, 72.0) * 0.62 * (1.0 - uRainFactor * 0.85);
          float sunDisc = smoothstep(0.9990, 0.9997, sunDot) * 2.4 * (1.0 - uRainFactor * 0.92);
          col += uSunColor * (sunHalo + sunDisc) * (1.0 - uNightFactor * 0.75);

          // Night starfield above horizon
          if (uNightFactor > 0.05 && dir.y > 0.04) {
            vec3 starCell = floor(dir * 290.0);
            float sVal = hash31(starCell);
            float starMask = smoothstep(0.9955, 0.9995, sVal) * smoothstep(0.04, 0.3, dir.y);
            float twinkle = 0.7 + 0.3 * sin(uTime * 2.5 + sVal * 62.0);
            col += vec3(0.85, 0.92, 1.0) * starMask * twinkle * uNightFactor * 1.4;
          }

          // Multi-Layer 4K Cloud Sky:
          // 1) High-altitude windswept wispy cirrus / altocumulus veils (Photo 2!)
          if (dir.y > 0.008) {
            vec2 highUv = dir.xz / (dir.y + 0.18) * 0.42;
            vec2 warp = vec2(fbm(highUv * 0.65), fbm(highUv * 0.65 + vec2(5.2, 1.3)));
            vec2 cirrusUv = vec2(highUv.x * 1.4 + highUv.y * 0.7, highUv.y * 0.42) + warp * 0.48;
            vec2 drift = vec2(uTime * 0.011, uTime * 0.005) * uWindSpeed;
            float cirrusNoise = fbm(cirrusUv + drift);
            float cirrusMask = smoothstep(0.46 - uCloudCover * 0.16, 0.82, cirrusNoise);
            float cirrusFade = smoothstep(0.008, 0.11, dir.y) * (0.62 - uNightFactor * 0.32);

            float warmFactor = clamp(uCloudWarmMix * (0.45 + 0.55 * pow(sunDot, 1.8) + (1.0 - yClamped) * 0.35), 0.0, 0.88);
            vec3 cirrusCol = mix(uCloudLight, uCloudWarm, warmFactor);
            cirrusCol = mix(uCloudShadow, cirrusCol, 0.42 + 0.58 * smoothstep(0.48, 0.78, cirrusNoise));
            col = mix(col, cirrusCol, cirrusMask * cirrusFade);
          }

          // 2) Billowing 5-octave Cumulus Deck reaching near the horizon behind campus silhouettes (Photo 1!)
          if (dir.y > 0.005) {
            vec2 cloudUv = dir.xz / (dir.y + 0.13) * 0.58;
            vec2 drift = vec2(uTime * 0.014, uTime * 0.007) * uWindSpeed;
            vec2 warpCum = vec2(noise2D(cloudUv * 0.85 + drift * 0.4), noise2D(cloudUv * 0.85 - drift * 0.3));
            float n = fbm(cloudUv + drift + warpCum * 0.25);
            float detail = noise2D(cloudUv * 3.1 - drift * 0.7);
            float cloudRaw = n * 0.76 + detail * 0.24;

            float threshold = 0.72 - uCloudCover * 0.42;
            float cloudAlpha = smoothstep(threshold, threshold + 0.26, cloudRaw);
            // Smooth horizon fade starting near y=0.005 so lush cumulus banks appear all along the skyline!
            float horizonFade = smoothstep(0.005, 0.075, dir.y);
            cloudAlpha *= horizonFade * (0.94 - uNightFactor * 0.38);

            // Sunlit upper puffs + soft sky-blue undersides + warm sunset/morning scattering
            float nLight = noise2D(cloudUv + drift + uSunDir.xz * 0.08);
            float litFactor = clamp((cloudRaw - nLight) * 2.3 + 0.56 + pow(sunDot, 3.0) * 0.38, 0.0, 1.0);
            vec3 litTarget = mix(uCloudLight, uCloudWarm, uCloudWarmMix * 0.65);
            vec3 cloudCol = mix(uCloudShadow, litTarget, litFactor);
            cloudCol += uSunColor * pow(sunDot, 9.0) * (1.0 - cloudAlpha * 0.45) * 0.28 * (1.0 - uRainFactor * 0.7);

            col = mix(col, cloudCol, cloudAlpha * 0.94);
          }

          // Below-horizon bounce fill
          if (dir.y < 0.0) {
            col = mix(uHorizonColor, uHorizonColor * 0.62, clamp(-dir.y * 3.0, 0.0, 1.0));
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    return new THREE.Mesh(skyGeo, skyMat);
  }

  _createRainSystem() {
    const count = 1500;
    const positions = new Float32Array(count * 6);
    const seeds = new Float32Array(count * 2);

    for (let i = 0; i < count; i++) {
      const rx = (Math.random() - 0.5) * 38;
      const ry = Math.random() * 22;
      const rz = (Math.random() - 0.5) * 38;
      const len = 0.55 + Math.random() * 0.45;
      const slant = 0.09;

      const idx = i * 6;
      positions[idx] = rx;
      positions[idx + 1] = ry;
      positions[idx + 2] = rz;

      positions[idx + 3] = rx + slant;
      positions[idx + 4] = ry - len;
      positions[idx + 5] = rz + slant * 0.6;

      seeds[i * 2] = 1.0;
      seeds[i * 2 + 1] = 1.0;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    this.rainUniforms = {
      uTime: { value: 0 },
      uOrigin: { value: new THREE.Vector3() },
      uOpacity: { value: 0 },
    };

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: this.rainUniforms,
      vertexShader: `
        uniform float uTime;
        uniform vec3 uOrigin;
        varying float vAlpha;
        void main() {
          vec3 span = vec3(38.0, 22.0, 38.0);
          vec3 fall = vec3(uTime * 1.4, -uTime * 22.0, uTime * 0.8);
          vec3 rel = mod(position + fall - uOrigin + span * 0.5, span) - span * 0.5;
          vec3 worldPos = rel + uOrigin;
          float heightFade = smoothstep(-2.0, 1.5, rel.y) * (1.0 - smoothstep(7.0, 11.0, rel.y));
          vAlpha = heightFade * (1.0 - clamp(length(rel.xz) / 19.0, 0.0, 1.0));
          gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        varying float vAlpha;
        void main() {
          if (uOpacity <= 0.01 || vAlpha <= 0.02) discard;
          gl_FragColor = vec4(0.82, 0.90, 0.98, uOpacity * vAlpha * 0.48);
        }
      `,
    });

    const lines = new THREE.LineSegments(geo, mat);
    lines.frustumCulled = false;
    lines.visible = false;
    return lines;
  }

  registerRoadMaterial(mat) {
    if (!mat || this.roadMaterials.includes(mat)) return;
    mat.userData.dryRoughness = mat.roughness ?? 0.86;
    mat.userData.dryMetalness = mat.metalness ?? 0.02;
    mat.userData.dryColorHex = mat.color ? mat.color.getHex() : 0xffffff;
    this.roadMaterials.push(mat);
    this._syncRoadWetness(WEATHER_PRESETS[this.currentPresetId]);
  }

  registerGlassMaterial(mat, baseEmissive = null) {
    if (!mat || this.glassMaterials.includes(mat)) return;
    mat.userData.baseEmissive = baseEmissive ? new THREE.Color(baseEmissive) : new THREE.Color(0xffe4b5);
    this.glassMaterials.push(mat);
    this._syncGlassGlow(WEATHER_PRESETS[this.currentPresetId]);
  }

  registerLampMaterial(mat) {
    if (!mat || this.lampMaterials.includes(mat)) return;
    this.lampMaterials.push(mat);
    this._syncLampGlow(WEATHER_PRESETS[this.currentPresetId] || WEATHER_PRESETS.sunny);
  }

  registerLampHalo(mat) {
    if (!mat || this.lampHalos.includes(mat)) return;
    this.lampHalos.push(mat);
    this._syncLampGlow(WEATHER_PRESETS[this.currentPresetId] || WEATHER_PRESETS.sunny);
  }

  registerWaterMaterial(mat) {
    if (!mat || this.waterMaterials.includes(mat)) return;
    this.waterMaterials.push(mat);
  }

  _syncRoadWetness(p) {
    const wet = p.rainIntensity;
    for (let i = 0; i < this.roadMaterials.length; i++) {
      const m = this.roadMaterials[i];
      const dryR = m.userData.dryRoughness ?? 0.86;
      const dryM = m.userData.dryMetalness ?? 0.02;
      m.roughness = THREE.MathUtils.lerp(dryR, 0.14, wet);
      m.metalness = THREE.MathUtils.lerp(dryM, 0.28, wet);
      m.envMapIntensity = THREE.MathUtils.lerp(0.42, 1.85, wet);
      if (m.color && m.userData.dryColorHex !== undefined) {
        const dryCol = new THREE.Color(m.userData.dryColorHex);
        const wetCol = dryCol.clone().multiplyScalar(0.68);
        m.color.lerpColors(dryCol, wetCol, wet);
      }
      m.needsUpdate = true;
    }
  }

  _syncGlassGlow(p) {
    for (let i = 0; i < this.glassMaterials.length; i++) {
      const m = this.glassMaterials[i];
      if (!m.emissive) continue;
      if (p.windowEmissive > 0.08 && !m.transparent) {
        m.emissive.copy(m.userData.baseEmissive);
        m.emissiveIntensity = p.windowEmissive * 0.42;
      } else {
        m.emissiveIntensity = 0;
      }
    }
  }

  _syncLampGlow(p) {
    for (let i = 0; i < this.lampMaterials.length; i++) {
      const m = this.lampMaterials[i];
      if (m.emissive) {
        m.emissiveIntensity = p.lampIntensity;
      }
    }
    const haloOp = THREE.MathUtils.clamp((p.lampIntensity - 0.5) * 0.26, 0, 0.42);
    for (let i = 0; i < this.lampHalos.length; i++) {
      this.lampHalos[i].opacity = haloOp;
    }
  }

  setInteriorMode(isInterior) {
    this.isInterior = isInterior;
    const p = WEATHER_PRESETS[this.currentPresetId] || WEATHER_PRESETS.sunny;
    if (isInterior) {
      this.skyMesh.visible = false;
      if (this.cloudCanopy) this.cloudCanopy.group.visible = false;
      this.rainMesh.visible = false;
      if (this.puddleSystem) this.puddleSystem.group.visible = false;
      if (this.sunFlareGroup) this.sunFlareGroup.visible = false;
    } else {
      if (this.cloudCanopy) this.cloudCanopy.group.visible = true;
      if (this.puddleSystem) this.puddleSystem.group.visible = true;
      this.applyEnvironmentState(p, false);
    }
  }

  applyEnvironmentState(p, rebuildIBL = false) {
    const sunDir = p.sunOffset.clone().normalize();
    this.sunAnchor.copy(p.sunOffset);
    this.currentNightFactor = p.nightFactor ?? 0;
    this.currentRainIntensity = p.rainIntensity ?? 0;

    this.skyUniforms.uSunDir.value.copy(sunDir);
    this.skyUniforms.uTopColor.value.setHex(p.skyTop);
    this.skyUniforms.uHorizonColor.value.setHex(p.skyHorizon);
    this.skyUniforms.uSunColor.value.setHex(p.sunColor);
    this.skyUniforms.uCloudLight.value.setHex(p.cloudLight);
    this.skyUniforms.uCloudShadow.value.setHex(p.cloudShadow);
    this.skyUniforms.uCloudWarm.value.setHex(p.cloudWarm ?? p.cloudLight);
    this.skyUniforms.uCloudWarmMix.value = p.cloudWarmMix ?? 0.14;
    this.skyUniforms.uCloudCover.value = p.cloudCover;
    this.skyUniforms.uWindSpeed.value = p.windSpeed;
    this.skyUniforms.uNightFactor.value = p.nightFactor;
    this.skyUniforms.uRainFactor.value = p.rainIntensity;

    if (this.cloudCanopy) {
      const cWarmMix = p.cloudWarmMix ?? 0.14;
      const baseLight = new THREE.Color(p.cloudLight);
      const warmTint = new THREE.Color(p.cloudWarm ?? p.cloudLight);
      this.cloudCanopy.cumulusMat.color.copy(baseLight).lerp(warmTint, cWarmMix * 0.45);
      this.cloudCanopy.wispyMat.color.copy(baseLight).lerp(warmTint, cWarmMix * 0.85);
      this.cloudCanopy.cumulusMat.opacity = THREE.MathUtils.clamp(0.45 + p.cloudCover * 0.45 - this.currentNightFactor * 0.38, 0.18, 0.85);
      this.cloudCanopy.wispyMat.opacity = THREE.MathUtils.clamp(0.40 + p.cloudCover * 0.30 - this.currentNightFactor * 0.35, 0.12, 0.68);
      this.cloudCanopy.group.visible = !this.isInterior;
    }

    this.rainUniforms.uOpacity.value = p.rainIntensity;
    this.rainMesh.visible = !this.isInterior && p.rainIntensity > 0.02;
    if (this.puddleSystem) {
      const puddleVis = !this.isInterior && p.rainIntensity > 0.1;
      this.puddleSystem.mesh.visible = puddleVis;
      this.puddleSystem.ringMesh.visible = puddleVis;
      this.puddleSystem.puddleMat.opacity = puddleVis ? 0.72 * p.rainIntensity : 0;
      this.puddleSystem.ringMat.opacity = puddleVis ? 0.42 * p.rainIntensity : 0;
    }
    if (this.sunFlareGroup) {
      this.sunFlareGroup.visible = !this.isInterior && p.rainIntensity < 0.3 && p.nightFactor < 0.6;
    }

    if (!this.isInterior) {
      this.skyMesh.visible = true;
      this.engine.scene.background.setHex(p.skyHorizon);
      this.engine.scene.fog =
        this.engine._envMode === 'courtyard'
          ? null
          : new THREE.FogExp2(p.fogColor, p.fogDensity);
      this.engine.hemiLight.color.setHex(p.hemiSky);
      this.engine.hemiLight.groundColor.setHex(p.hemiGround);
      this.engine.hemiLight.intensity = p.hemiIntensity;
      this.engine.sunLight.color.setHex(p.sunColor);
      this.engine.sunLight.intensity = p.sunIntensity;
    }

    this.engine.renderer.toneMappingExposure = this.isInterior ? 0.90 : p.exposure;
    if (this.engine.bloomPass) {
      this.engine.bloomPass.strength = this.isInterior ? 0.09 : p.bloomStrength;
      this.engine.bloomPass.threshold = this.isInterior ? 1.65 : (p.bloomThreshold ?? 1.55);
    }

    if (rebuildIBL) {
      this.engine.rebuildEnvironment(p);
    }
  }

  applyPreset(presetId, rebuildIBL = true) {
    if (presetId === 'auto') {
      this.currentPresetId = 'auto';
      this.autoCycle = true;
      this._cyclePhase = 0.25;
      return { id: 'auto', label: 'Day/Night Cycle' };
    }
    this.autoCycle = false;
    const p = WEATHER_PRESETS[presetId] || WEATHER_PRESETS.sunny;
    this.currentPresetId = p.id;
    this.applyEnvironmentState(p, rebuildIBL);
    this._syncRoadWetness(p);
    this._syncGlassGlow(p);
    this._syncLampGlow(p);
    return p;
  }

  cyclePreset() {
    const idx = WEATHER_ORDER.indexOf(this.currentPresetId);
    const nextId = WEATHER_ORDER[(idx + 1) % WEATHER_ORDER.length];
    return this.applyPreset(nextId, true);
  }

  _updateAutoCycle(dt, elapsed) {
    // 90-second full Day -> Golden Sunset -> Night -> Dawn cycle
    this._cyclePhase = (this._cyclePhase + dt / 90) % 1;
    const a = this._cyclePhase * Math.PI * 2;
    const elev = Math.sin(a); // > 0 day, ~0 sunset/dawn, < 0 night
    const isNight = elev < -0.08;
    const sunsetBlend = Math.exp(-Math.pow(elev * 3.5, 2));
    const dayBlend = THREE.MathUtils.clamp((elev - 0.05) * 2.0, 0, 1);

    const sunA = WEATHER_PRESETS.sunny;
    const goldB = WEATHER_PRESETS.golden;
    const nightC = WEATHER_PRESETS.night;

    const cTop = new THREE.Color(nightC.skyTop).lerp(new THREE.Color(sunA.skyTop), dayBlend).lerp(new THREE.Color(goldB.skyTop), sunsetBlend * 0.65);
    const cHor = new THREE.Color(nightC.skyHorizon).lerp(new THREE.Color(sunA.skyHorizon), dayBlend).lerp(new THREE.Color(goldB.skyHorizon), sunsetBlend * 0.85);
    const cSun = new THREE.Color(sunA.sunColor).lerp(new THREE.Color(goldB.sunColor), sunsetBlend);

    const dynSunOffset = new THREE.Vector3(
      Math.cos(a) * 78,
      Math.max(10, Math.abs(elev) * 68 + 8),
      -34
    );
    const live = {
      id: 'auto',
      sunOffset: dynSunOffset,
      sunColor: isNight ? nightC.sunColor : cSun.getHex(),
      sunIntensity: isNight ? nightC.sunIntensity : THREE.MathUtils.lerp(1.4, 1.85, dayBlend),
      hemiSky: isNight ? nightC.hemiSky : cHor.clone().lerp(new THREE.Color(sunA.hemiSky), dayBlend).getHex(),
      hemiGround: isNight ? nightC.hemiGround : 0x26311d,
      hemiIntensity: isNight ? 0.40 : 0.42,
      fogColor: cHor.getHex(),
      fogDensity: THREE.MathUtils.lerp(0.0028, 0.00095, dayBlend),
      skyTop: cTop.getHex(),
      skyHorizon: cHor.getHex(),
      cloudLight: isNight ? nightC.cloudLight : new THREE.Color(0xffffff).lerp(new THREE.Color(goldB.cloudLight), sunsetBlend).getHex(),
      cloudShadow: isNight ? nightC.cloudShadow : new THREE.Color(0x8eb1d4).lerp(new THREE.Color(goldB.cloudShadow), sunsetBlend).getHex(),
      cloudWarm: isNight ? nightC.cloudWarm : new THREE.Color(0xffdfd4).lerp(new THREE.Color(goldB.cloudWarm), sunsetBlend).getHex(),
      cloudWarmMix: isNight ? 0.0 : THREE.MathUtils.lerp(0.14, 0.65, sunsetBlend),
      cloudCover: 0.56,
      windSpeed: 1.15,
      exposure: isNight ? 1.00 : 0.87,
      bloomStrength: isNight ? 0.28 : THREE.MathUtils.lerp(0.20, 0.10, dayBlend),
      bloomThreshold: isNight ? 1.15 : THREE.MathUtils.lerp(1.45, 1.65, dayBlend),
      nightFactor: isNight ? THREE.MathUtils.clamp((-elev - 0.08) * 3.0, 0, 1) : 0,
      rainIntensity: 0,
      lampIntensity: isNight ? 2.3 : THREE.MathUtils.lerp(1.4, 0.3, dayBlend),
      windowEmissive: isNight ? 0.85 : sunsetBlend * 0.4,
      envTop: [cTop.r, cTop.g, cTop.b],
      envHorizon: [cHor.r, cHor.g, cHor.b],
      envGround: [0.18, 0.22, 0.16],
    };

    const doIBL = elapsed - this._lastIBLTime > 3.0;
    if (doIBL) this._lastIBLTime = elapsed;
    this.applyEnvironmentState(live, doIBL);
    this._syncGlassGlow(live);
    this._syncLampGlow(live);
  }

  update(dt, elapsed) {
    this.skyUniforms.uTime.value = elapsed;
    this.rainUniforms.uTime.value = elapsed;
    this.windUniform.value = elapsed;

    if (this.autoCycle && !this.isInterior) {
      this._updateAutoCycle(dt, elapsed);
    }

    const camPos = this.engine.camera.position;
    this.skyMesh.position.set(camPos.x, 0, camPos.z);

    if (this.cloudCanopy && this.cloudCanopy.group.visible) {
      const { cumMesh, wispMesh, cumData, wispData, span, dummy } = this.cloudCanopy;
      const halfSpan = span * 0.5;
      const driftX = elapsed * 2.2 * (this.skyUniforms.uWindSpeed.value || 1.0);
      const driftZ = elapsed * 1.1 * (this.skyUniforms.uWindSpeed.value || 1.0);

      const wrapRel = (v, c) => {
        const d = ((v - c + halfSpan) % span + span) % span - halfSpan;
        return c + d;
      };

      for (let i = 0; i < cumData.length; i++) {
        const cd = cumData[i];
        const wx = wrapRel(cd.baseX + driftX * cd.speedMul, camPos.x);
        const wz = wrapRel(cd.baseZ + driftZ * cd.speedMul, camPos.z);
        dummy.position.set(wx, cd.y, wz);
        dummy.rotation.set(0, Math.atan2(camPos.x - wx, camPos.z - wz) + cd.rotOffset, 0);
        dummy.scale.set(cd.scaleW, cd.scaleH, 1);
        dummy.updateMatrix();
        cumMesh.setMatrixAt(i, dummy.matrix);
      }
      cumMesh.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < wispData.length; i++) {
        const wd = wispData[i];
        const wx = wrapRel(wd.baseX + driftX * wd.speedMul, camPos.x);
        const wz = wrapRel(wd.baseZ + driftZ * wd.speedMul, camPos.z);
        dummy.position.set(wx, wd.y, wz);
        dummy.rotation.set(0, wd.rotY, 0);
        dummy.scale.set(wd.scaleW, 1, wd.scaleD);
        dummy.updateMatrix();
        wispMesh.setMatrixAt(i, dummy.matrix);
      }
      wispMesh.instanceMatrix.needsUpdate = true;
    }

    if (this.sunFlareGroup && this.sunFlareGroup.visible) {
      const sunDir = this.skyUniforms.uSunDir.value;
      this.sunFlareGroup.position.set(
        camPos.x + sunDir.x * 220,
        sunDir.y * 220,
        camPos.z + sunDir.z * 220
      );
    }

    if (this.rainMesh.visible) {
      this.rainUniforms.uOrigin.value.set(camPos.x, Math.max(camPos.y, 4.0), camPos.z);
    }
    if (this.puddleSystem && this.puddleSystem.ringMesh.visible) {
      if (!this._puddleDummy) this._puddleDummy = new THREE.Object3D();
      const dummy = this._puddleDummy;
      const spots = this.puddleSystem.spots;
      for (let i = 0; i < 16; i++) {
        const sp = spots[i % spots.length];
        const phase = (elapsed * 1.65 + i * 0.37) % 1;
        const sc = 0.4 + phase * 3.1;
        dummy.position.set(
          sp[0] + Math.sin(i * 4.1) * 1.1,
          0.031,
          sp[1] + Math.cos(i * 3.3) * 0.7
        );
        dummy.scale.set(sc * (1 - phase * 0.15), 1, sc * (1 - phase * 0.15));
        dummy.updateMatrix();
        this.puddleSystem.ringMesh.setMatrixAt(i, dummy.matrix);
      }
      this.puddleSystem.ringMesh.instanceMatrix.needsUpdate = true;
    }
  }
}
