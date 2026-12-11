import * as THREE from 'three';
import { WEATHER_PRESETS } from './weatherSystem.js';
import {
  DEFAULT_WAVE_PARAMETERS,
  WATER_STYLE_PRESETS,
  compileWaveUniformArrays,
  evaluateGerstnerWaveHeight,
} from './waterConfig.js';

const MAX_RIPPLES = 8;

function pointInPolygon(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const zi = poly[i][1];
    const xj = poly[j][0];
    const zj = poly[j][1];
    const intersect = zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

const WATER_VERTEX_SHADER = /* glsl */ `
  attribute float aShoreDist;

  uniform float uTime;
  uniform float uWaveScale;
  uniform float uUseShoreAttr;
  uniform vec4 uWaveA[6]; // dirX, dirZ, k, amplitude
  uniform vec4 uWaveB[6]; // omega, steepness, phase, speed
  uniform vec4 uBounds;   // minX, maxX, minZ, maxZ
  uniform vec4 uRipples[${MAX_RIPPLES}];

  varying vec3 vWorldPos;
  varying vec3 vGeomNormal;
  varying vec4 vCrestData; // height, crestSum, jacobianComp, edgeDist
  varying vec2 vFlowVec;
  varying vec2 vUv;

  #include <fog_pars_vertex>

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vec2 p0 = wp.xz;

    float edgeX = min(p0.x - uBounds.x, uBounds.y - p0.x);
    float edgeZ = min(p0.y - uBounds.z, uBounds.w - p0.y);
    float rectEdgeDist = max(0.0, min(edgeX, edgeZ));
    float edgeDist = mix(rectEdgeDist, max(0.0, aShoreDist), uUseShoreAttr);
    float boundDamp = smoothstep(0.0, 2.4, edgeDist);

    vec3 disp = vec3(0.0);
    vec3 tangent = vec3(1.0, 0.0, 0.0);
    vec3 binormal = vec3(0.0, 0.0, 1.0);
    float crestAccum = 0.0;
    float jacobianComp = 0.0;

    // 6-Wave True 3D Multi-Directional Gerstner Simulation
    for (int i = 0; i < 6; i++) {
      vec2 d = uWaveA[i].xy;
      float k = uWaveA[i].z;
      float amp = uWaveA[i].w * uWaveScale * mix(0.22, 1.0, boundDamp);
      float omega = uWaveB[i].x;
      float Q = uWaveB[i].y;
      float phase = uWaveB[i].z;

      float arg = k * dot(d, p0) - omega * uTime + phase;
      float s = sin(arg);
      float c = cos(arg);

      float qa = Q * amp;
      float kA = k * amp;
      float qkAs = Q * kA * s;

      disp.x += d.x * qa * c;
      disp.z += d.y * qa * c;
      disp.y += amp * s;

      tangent += vec3(-d.x * d.x * qkAs, d.x * kA * c, -d.x * d.y * qkAs);
      binormal += vec3(-d.x * d.y * qkAs, d.y * kA * c, -d.y * d.y * qkAs);

      crestAccum += max(0.0, s) * (amp / max(0.01, uWaveA[i].w * uWaveScale + 0.001));
      jacobianComp += max(0.0, qkAs);
    }

    // Localized splash / swimming / boat-wake radial displacement
    float ripH = 0.0;
    for (int i = 0; i < ${MAX_RIPPLES}; i++) {
      vec4 rp = uRipples[i];
      if (rp.w > 0.001) {
        float age = uTime - rp.z;
        if (age >= 0.0 && age < 4.5) {
          float dist = length(p0 - rp.xy);
          float radius = age * 4.8;
          float band = exp(-pow((dist - radius) * 0.65, 2.0));
          float fade = exp(-age * 0.72) * exp(-dist * 0.10);
          ripH += sin((dist - radius) * 4.4) * band * fade * rp.w * 0.11;
        }
      }
    }

    wp.xyz += disp;
    wp.y += ripH;

    vWorldPos = wp.xyz;
    vGeomNormal = normalize(cross(binormal, tangent));
    vCrestData = vec4(disp.y + ripH, crestAccum * 0.25, jacobianComp, edgeDist);
    vFlowVec = disp.xz;

    vec4 mvPosition = viewMatrix * wp;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const WATER_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uWaveScale;
  uniform float uNightFactor;
  uniform float uIsPool;
  uniform float uSlopeDirZ;
  uniform float uClarity;

  // Foam & wave appearance uniforms (user-controllable per preset / live sliders)
  uniform float uFoamCoverage;
  uniform float uFoamBrightness;
  uniform float uFoamOpacity;
  uniform float uFoamDensity;
  uniform float uBubbleSize;
  uniform float uPatternScale;
  uniform float uFoamSpeed;
  uniform float uDissipationRate;
  uniform float uFormationIntensity;
  uniform float uTurbulenceIntensity;

  uniform vec4 uWaveA[6];
  uniform vec4 uWaveB[6];
  uniform vec3 uCamPos;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uSkyTop;
  uniform vec3 uSkyHorizon;
  uniform vec3 uShallowColor;
  uniform vec3 uDeepColor;
  uniform vec4 uBounds;
  uniform vec4 uRipples[${MAX_RIPPLES}];

  varying vec3 vWorldPos;
  varying vec3 vGeomNormal;
  varying vec4 vCrestData;
  varying vec2 vFlowVec;
  varying vec2 vUv;

  #include <fog_pars_fragment>

  vec2 hash22(vec2 p) {
    p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
    return fract(sin(p) * 43758.5453123);
  }

  float noise2D(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash22(i).x;
    float b = hash22(i + vec2(1.0, 0.0)).x;
    float c = hash22(i + vec2(0.0, 1.0)).x;
    float d = hash22(i + vec2(1.0, 1.0)).x;
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm3(vec2 p) {
    float v = 0.0;
    float a = 0.62;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 2; i++) {
      v += a * noise2D(p);
      p = rot * p * 2.04 + vec2(3.1, 7.4);
      a *= 0.38;
    }
    return v;
  }

  // Cellular Voronoi returning vec2(F1 nearest center dist, F2 - F1 web edge dist)
  vec2 voronoiWeb(vec2 p, float t) {
    vec2 n = floor(p);
    vec2 f = fract(p);
    float d1 = 8.0;
    float d2 = 8.0;
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(float(i), float(j));
        vec2 o = hash22(n + g);
        vec2 anim = 0.5 + 0.42 * sin(t + 6.2831 * o);
        vec2 r = g + anim - f;
        float d = dot(r, r);
        if (d < d1) {
          d2 = d1;
          d1 = d;
        } else if (d < d2) {
          d2 = d;
        }
      }
    }
    return vec2(sqrt(d1), sqrt(d2) - sqrt(d1));
  }

  // Single-pass analytical micro-capillary & ripple normal (eliminates 3x finite-difference loops!)
  vec3 computeAnalyticalSurfaceNormal(vec2 p, float t, float distCam) {
    vec2 grad = vec2(0.0);
    for (int i = 2; i < 6; i++) {
      vec2 d = uWaveA[i].xy;
      float k = uWaveA[i].z;
      float amp = uWaveA[i].w * uWaveScale;
      float omega = uWaveB[i].x;
      float phase = uWaveB[i].z;
      float c = cos(k * dot(d, p) - omega * t + phase) * (k * amp);
      grad += d * c;
    }
    if (distCam < 55.0) {
      grad.x += cos(p.x * 4.7 + p.y * 3.1 + t * 3.4) * 0.052 - sin(p.x * 6.3 - p.y * 5.2 - t * 2.9) * 0.05;
      grad.y += cos(p.x * 4.7 + p.y * 3.1 + t * 3.4) * 0.034 + sin(p.x * 6.3 - p.y * 5.2 - t * 2.9) * 0.042;

      for (int i = 0; i < ${MAX_RIPPLES}; i++) {
        vec4 rp = uRipples[i];
        if (rp.w > 0.001) {
          float age = t - rp.z;
          if (age >= 0.0 && age < 4.5) {
            vec2 dv = p - rp.xy;
            float dist = length(dv);
            if (dist > 0.01 && dist < 18.0) {
              float radius = age * 4.8;
              float band = exp(-pow((dist - radius) * 0.72, 2.0));
              float fade = exp(-age * 0.72) * exp(-dist * 0.10);
              float dWave = cos((dist - radius) * 4.6) * 4.6 * band * fade * rp.w * 0.095;
              grad += (dv / dist) * dWave;
            }
          }
        }
      }
    }
    return normalize(vec3(-grad.x * 1.45, 1.0, -grad.y * 1.45));
  }

  float causticPattern(vec2 p, float t) {
    vec2 uv1 = p * 1.05 + vec2(t * 0.24, -t * 0.18);
    vec2 uv2 = p * 1.35 - vec2(t * 0.19, t * 0.26);
    float a = sin(uv1.x * 2.1 + cos(uv1.y * 1.9 + t * 0.8)) * cos(uv1.y * 2.2 - sin(uv1.x * 1.7));
    float b = sin((uv2.x - uv2.y) * 1.8) * cos((uv2.x + uv2.y) * 1.6);
    float v = 1.0 - abs(a + b * 0.65);
    return pow(clamp(v, 0.0, 1.0), 3.0);
  }

  // Fast single-pass procedural sea-foam evaluator with early skip on low-foam presets
  float evaluateFoamField(vec2 p, float waveActivity, float rippleBoost, float edgeDist, float distCam, out vec2 foamGrad) {
    foamGrad = vec2(0.0);
    if (uFoamCoverage <= 0.08 && rippleBoost <= 0.02 && edgeDist > 1.2) {
      return 0.0;
    }
    float ft = uTime * uFoamSpeed * 0.28;
    vec2 advectUv = (p + vFlowVec * 1.55) * 0.24 * uPatternScale;

    vec2 warp1 = vec2(
      fbm3(advectUv * 1.15 + vec2(ft * 0.52, -ft * 0.34)),
      fbm3(advectUv * 1.15 + vec2(-ft * 0.41, ft * 0.48) + vec2(5.2, 1.3))
    );
    vec2 warpUv = advectUv + (warp1 - 0.5) * (1.25 + uTurbulenceIntensity * 0.5);

    float macroNoise = fbm3(warpUv * 0.9 + vec2(ft * 0.18, -ft * 0.12));
    float finePatch = noise2D(warpUv * 3.6 + vec2(-ft * 0.2, ft * 0.25));
    float dissWave = noise2D(advectUv * 0.7 - vec2(ft * 0.42 * uDissipationRate));

    float combinedMacro = macroNoise * 0.72 + finePatch * 0.28 - dissWave * 0.15 * uDissipationRate;
    combinedMacro += waveActivity * uFormationIntensity * 0.14;

    float warpedEdge = edgeDist + (warp1.x - 0.5) * 1.1;
    float edgeAccum = (1.0 - smoothstep(0.0, uIsPool > 0.5 ? 0.38 : 0.95, warpedEdge)) * (uIsPool > 0.5 ? 0.14 : 0.24);
    float envDrive = combinedMacro + edgeAccum * 0.45 + rippleBoost * 0.95;

    float thresh = mix(0.88, 0.44, clamp(uFoamCoverage, 0.0, 1.0));
    float envelope = smoothstep(thresh - 0.11, thresh + 0.16, envDrive);

    if (envelope <= 0.02 && rippleBoost <= 0.02) {
      return 0.0;
    }

    vec2 cellCoord1 = warpUv * (7.2 * uBubbleSize);
    vec2 v1 = voronoiWeb(cellCoord1, ft * 2.2);
    float webStrands = 1.0 - smoothstep(0.02, 0.22, v1.y);
    float cellInterior = smoothstep(0.28, 0.72, v1.x);
    float poreMask = mix(cellInterior, 1.0, webStrands * 0.82);

    float microFizz = smoothstep(0.35, 0.78, finePatch);
    if (distCam < 28.0) {
      vec2 v2 = voronoiWeb(warpUv * (18.0 * uBubbleSize), -ft * 2.8);
      microFizz = smoothstep(0.22, 0.62, v2.x) * 0.35 + (1.0 - smoothstep(0.02, 0.16, v2.y)) * 0.65;
    }

    float laceWeight = mix(poreMask * 0.75 + microFizz * 0.25, 1.0, smoothstep(0.75, 1.0, envelope) * 0.65);
    foamGrad = (warp1 - 0.5) * 2.0 + vec2(finePatch - 0.5);
    return clamp(envelope * laceWeight * uFoamDensity + rippleBoost * 0.65, 0.0, 1.05);
  }

  void main() {
    vec2 p = vWorldPos.xz;
    float edgeDist = vCrestData.w;
    float distCam = length(uCamPos - vWorldPos);

    vec3 microN = computeAnalyticalSurfaceNormal(p, uTime, distCam);
    vec3 N = normalize(vGeomNormal * vec3(1.15, 1.0, 1.15) + vec3(microN.x, 0.0, microN.z) * 0.85);

    vec3 V = normalize(uCamPos - vWorldPos);
    vec3 L = normalize(uSunDir);
    float ndotv = max(dot(N, V), 0.03);

    float depthFactor = clamp(edgeDist * 0.14, 0.0, 1.0);
    if (uIsPool > 0.5) {
      float spanZ = max(1.0, uBounds.w - uBounds.z);
      float zNorm = clamp((p.y - uBounds.z) / spanZ, 0.0, 1.0);
      if (uSlopeDirZ < 0.0) zNorm = 1.0 - zNorm;
      depthFactor = clamp(0.18 + 0.82 * zNorm, 0.0, 1.0);
    }

    vec3 waterBody = mix(uShallowColor, uDeepColor, depthFactor * (0.42 + 0.58 * depthFactor));
    float sunFactor = clamp(1.0 - uNightFactor * 0.72, 0.22, 1.0);

    if (uClarity > 0.2 && distCam < 135.0) {
      vec2 refrUv = p * (uIsPool > 0.5 ? 0.52 : 0.36) + N.xz * 0.75;
      float caus = causticPattern(refrUv, uTime);
      float causFade = 1.0 - smoothstep(85.0, 135.0, distCam);
      waterBody += vec3(0.16, 0.42, 0.48) * caus * (0.55 - depthFactor * 0.22) * sunFactor * uClarity * causFade;
    }

    vec3 R = reflect(-V, N);
    float f1 = 1.0 - ndotv;
    float f2 = f1 * f1;
    float fresnel = 0.045 + 0.955 * (f2 * f2);
    float skyGrad = clamp(R.y * 1.18, 0.0, 1.0);
    vec3 reflSky = mix(uSkyHorizon, uSkyTop, sqrt(skyGrad));

    float rdl = max(dot(R, L), 0.0);
    float r2 = rdl * rdl;
    float r4 = r2 * r2;
    float r16 = r4 * r4 * r4 * r4;
    float sunTight = rdl > 0.9 ? pow(rdl, 180.0) * (1.28 - uNightFactor * 0.65) : 0.0;
    float sunBroad = r16 * r4 * 0.22 * (1.0 - uNightFactor * 0.55);
    vec3 specCol = uSunColor * (sunTight + sunBroad);

    vec3 waterCol = mix(waterBody, reflSky, clamp(fresnel * 0.85, 0.06, 0.92)) + specCol;

    float rippleFoam = 0.0;
    if (distCam < 45.0) {
      for (int i = 0; i < ${MAX_RIPPLES}; i++) {
        vec4 rp = uRipples[i];
        if (rp.w > 0.12) {
          float age = uTime - rp.z;
          if (age >= 0.0 && age < 2.6) {
            float d = length(p - rp.xy);
            float rad = age * 4.2;
            float diff = (d - rad) * 2.1;
            rippleFoam += exp(-(diff * diff)) * exp(-age * 1.25 * uDissipationRate) * rp.w * 0.55;
          }
        }
      }
    }

    float waveSteepness = clamp(length(N.xz) * 1.9, 0.0, 1.0);
    float waveActivity = clamp(
      vCrestData.y * 0.72 + vCrestData.z * 0.95 + waveSteepness * 0.65,
      0.0,
      1.5
    );

    vec2 foamGrad = vec2(0.0);
    float foam = distCam < 72.0 ? evaluateFoamField(p, waveActivity, rippleFoam, edgeDist, distCam, foamGrad) : 0.0;

    vec3 finalCol = waterCol;
    float foamAlpha = 0.0;
    if (foam > 0.02) {
      vec3 foamNormal = normalize(vec3(foamGrad.x * 0.85, 1.0, foamGrad.y * 0.85));
      float foamLit = clamp(dot(foamNormal, L) * 0.5 + 0.5, 0.28, 1.0);
      float foamThickness = smoothstep(0.28, 0.95, foam);

      vec3 shadowTint = vec3(0.42, 0.49, 0.54) * (1.0 - uNightFactor * 0.55);
      vec3 offWhite = vec3(0.84, 0.87, 0.89) * uFoamBrightness;
      vec3 crispWhite = vec3(0.96, 0.98, 0.99) * uFoamBrightness;
      vec3 foamBase = mix(shadowTint, mix(offWhite, crispWhite, foamLit * foamThickness), clamp(foamLit * 1.15, 0.2, 1.0));
      foamBase *= mix(vec3(1.0), uSunColor * 0.92 + vec3(0.18), 0.35) * mix(1.0, 0.36, uNightFactor);

      foamAlpha = clamp(smoothstep(0.06, 0.82, foam) * uFoamOpacity, 0.0, 0.98);
      finalCol = mix(waterCol, foamBase, foamAlpha);
    }

    float baseWaterAlpha = uIsPool > 0.5
      ? mix(0.42, 0.74, depthFactor)
      : mix(1.0 - uClarity * 0.45, 0.96, depthFactor);
    float alpha = clamp(max(baseWaterAlpha, foamAlpha) + fresnel * 0.24, 0.42, 0.985);

    gl_FragColor = vec4(finalCol, alpha);
    #include <fog_fragment>
  }
`;

export function applyUnderwaterCaustics(material, uniformsRef, maxWaterY = 2.4) {
  material.customProgramCacheKey = () => `water-caustics-${maxWaterY.toFixed(2)}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCausticTime = uniformsRef.uTime;
    shader.uniforms.uWaterCeiling = { value: maxWaterY };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vCaustWorldPos;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vCaustWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uCausticTime;
         uniform float uWaterCeiling;
         varying vec3 vCaustWorldPos;
         float sampleCaustNet(vec2 p, float t) {
           float a = sin(p.x * 2.1 + t * 1.8) * cos(p.y * 2.3 - t * 1.4);
           float b = sin((p.x - p.y) * 2.9 - t * 2.1) * cos((p.x + p.y) * 1.7 + t * 1.3);
           float v = 1.0 - abs(a + b) * 0.62;
           return pow(clamp(v, 0.0, 1.0), 4.2);
         }`
      )
      .replace(
        '#include <dithering_fragment>',
        `if (vCaustWorldPos.y < uWaterCeiling) {
           float c1 = sampleCaustNet(vCaustWorldPos.xz * 0.85, uCausticTime);
           float c2 = sampleCaustNet(vCaustWorldPos.xz * 1.25 + 4.2, -uCausticTime * 0.78);
           float glow = clamp((c1 + c2) * 0.55, 0.0, 1.0);
           gl_FragColor.rgb = gl_FragColor.rgb * vec3(0.86, 0.96, 1.0) + vec3(0.10, 0.28, 0.34) * glow;
         }
         #include <dithering_fragment>`
      );
  };
  return material;
}

/**
 * Unified Multi-Directional Gerstner Water Simulation, Procedural Foam Engine,
 * Interactive Ripple Ring, Splash Particle, Rigid-Body Buoyancy & Underwater Effect System.
 */
export class CampusWaterSystem {
  constructor(scene, weather = null) {
    this.scene = scene;
    this.weather = weather;
    this.volumes = [];
    this.buoyantObjects = [];
    this.waterMaterials = [];
    this.elapsed = 0;

    const { waveA, waveB } = compileWaveUniformArrays(DEFAULT_WAVE_PARAMETERS);

    this.sharedUniforms = {
      uTime: { value: 0 },
      uNightFactor: { value: 0 },
      uCamPos: { value: new THREE.Vector3() },
      uSunDir: { value: new THREE.Vector3(0.6, 0.7, 0.4).normalize() },
      uSunColor: { value: new THREE.Color(0xfff0d4) },
      uSkyTop: { value: new THREE.Color(0x1552b3) },
      uSkyHorizon: { value: new THREE.Color(0xaed4f7) },
      uWaveA: { value: waveA },
      uWaveB: { value: waveB },
      uRipples: {
        value: Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector4(0, 0, -99, 0)),
      },
    };
    this._rippleCursor = 0;
    this._underwaterActive = false;
    this._savedFog = null;
    this._savedBg = null;
    this._bubbleElapsed = 0;

    // Live adjustable parameters bound to primary lake / ocean showcase material
    this.oceanMaterials = [];
    this.activeConfig = { ...WATER_STYLE_PRESETS.pool };

    this._initParticles();
  }

  _initParticles() {
    this.maxDrops = 220;
    this._drops = [];
    for (let i = 0; i < this.maxDrops; i++) {
      this._drops.push({ active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.65, size: 1 });
    }
    const dropGeo = new THREE.SphereGeometry(0.065, 6, 5);
    const dropMat = new THREE.MeshBasicMaterial({
      color: 0xe6f8ff,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    this._dropInst = new THREE.InstancedMesh(dropGeo, dropMat, this.maxDrops);
    this._dropInst.frustumCulled = false;
    this._dropInst.count = 0;
    this.scene.add(this._dropInst);

    this.maxFoamRings = 32;
    this._foamRings = [];
    for (let i = 0; i < this.maxFoamRings; i++) {
      this._foamRings.push({ active: false, x: 0, y: 0, z: 0, age: 0, maxAge: 1.1, maxRadius: 2.2 });
    }
    const ringGeo = new THREE.RingGeometry(0.32, 0.44, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf0fbff,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this._foamInst = new THREE.InstancedMesh(ringGeo, ringMat, this.maxFoamRings);
    this._foamInst.frustumCulled = false;
    this._foamInst.count = 0;
    this.scene.add(this._foamInst);

    this.bubbleCount = 48;
    const bubGeo = new THREE.SphereGeometry(0.032, 6, 5);
    const bubMat = new THREE.MeshBasicMaterial({ color: 0xbff4ff, transparent: true, opacity: 0.65, depthWrite: false });
    this._bubbleInst = new THREE.InstancedMesh(bubGeo, bubMat, this.bubbleCount);
    this._bubbleInst.frustumCulled = false;
    this._bubbleInst.visible = false;
    this._bubbleOffsets = Array.from({ length: this.bubbleCount }, (_, i) => ({
      dx: ((i * 73) % 100) / 14 - 3.5,
      dy: ((i * 41) % 100) / 25 - 2.0,
      dz: ((i * 29) % 100) / 14 - 3.5,
      sp: 0.7 + (i % 5) * 0.25,
    }));
    this.scene.add(this._bubbleInst);

    this._dummy = new THREE.Object3D();
    this._dropCursor = 0;
    this._foamCursor = 0;
  }

  /**
   * Builds a custom GLSL water shader supporting Pool, Natural Water, or Ocean Foam presets.
   */
  createWaterMaterial(opts = {}) {
    const presetName = opts.preset || (opts.isPool ? 'pool' : 'natural');
    const preset = WATER_STYLE_PRESETS[presetName] || WATER_STYLE_PRESETS.natural;

    const shallowColor = opts.shallowColor ?? preset.shallowColor;
    const deepColor = opts.deepColor ?? preset.deepColor;
    const waveScale =
      opts.waveScale ??
      (opts.waveAmp !== undefined ? Math.min(preset.waveScale, opts.waveAmp * 5.0) : preset.waveScale);
    const isPool = opts.isPool ?? presetName === 'pool';
    const slopeDirZ = opts.slopeDirZ ?? 1.0;
    const bounds = opts.bounds ?? { minX: -10, maxX: 10, minZ: -10, maxZ: 10 };

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: true,
      vertexShader: WATER_VERTEX_SHADER,
      fragmentShader: WATER_FRAGMENT_SHADER,
      uniforms: THREE.UniformsUtils.merge([
        THREE.UniformsLib.fog,
        {
          uTime: this.sharedUniforms.uTime,
          uNightFactor: this.sharedUniforms.uNightFactor,
          uCamPos: this.sharedUniforms.uCamPos,
          uSunDir: this.sharedUniforms.uSunDir,
          uSunColor: this.sharedUniforms.uSunColor,
          uSkyTop: this.sharedUniforms.uSkyTop,
          uSkyHorizon: this.sharedUniforms.uSkyHorizon,
          uWaveA: this.sharedUniforms.uWaveA,
          uWaveB: this.sharedUniforms.uWaveB,
          uRipples: this.sharedUniforms.uRipples,
          uWaveScale: { value: waveScale },
          uUseShoreAttr: { value: opts.useShoreAttr ? 1.0 : 0.0 },
          uIsPool: { value: isPool ? 1.0 : 0.0 },
          uSlopeDirZ: { value: slopeDirZ },
          uClarity: { value: opts.clarity ?? preset.clarity },
          uFoamCoverage: { value: opts.foamCoverage ?? preset.foamCoverage },
          uFoamBrightness: { value: opts.foamBrightness ?? preset.foamBrightness },
          uFoamOpacity: { value: opts.foamOpacity ?? preset.foamOpacity },
          uFoamDensity: { value: opts.foamDensity ?? preset.foamDensity },
          uBubbleSize: { value: opts.bubbleSize ?? preset.bubbleSize },
          uPatternScale: { value: opts.patternScale ?? preset.patternScale },
          uFoamSpeed: { value: opts.foamSpeed ?? preset.foamSpeed },
          uDissipationRate: { value: opts.dissipationRate ?? preset.dissipationRate },
          uFormationIntensity: { value: opts.formationIntensity ?? preset.formationIntensity },
          uTurbulenceIntensity: { value: opts.turbulenceIntensity ?? preset.turbulenceIntensity },
          uShallowColor: { value: new THREE.Color(shallowColor) },
          uDeepColor: { value: new THREE.Color(deepColor) },
          uBounds: {
            value: new THREE.Vector4(bounds.minX, bounds.maxX, bounds.minZ, bounds.maxZ),
          },
        },
      ]),
    });

    mat.userData.presetId = presetName;
    this.waterMaterials.push(mat);
    if (opts.liveConfigurable || presetName === 'ocean') {
      this.oceanMaterials.push(mat);
    }
    return mat;
  }

  /**
   * Applies a water preset ('pool' | 'natural' | 'ocean') or parameter tweaks to live showcase basins.
   */
  applyOceanPreset(presetId) {
    const p = WATER_STYLE_PRESETS[presetId] || WATER_STYLE_PRESETS.ocean;
    this.activeConfig = { ...p };
    this._syncConfigurableMaterials(p);
    // Sync matching lake water volume waveScale so buoyancy tracks shader amplitude!
    this.volumes.forEach((v) => {
      if (v.id === 'vit-lake') v.waveScale = p.waveScale;
    });
    return this.activeConfig;
  }

  updateOceanParams(partial = {}) {
    Object.assign(this.activeConfig, partial);
    this._syncConfigurableMaterials(this.activeConfig);
    if (partial.waveScale !== undefined) {
      this.volumes.forEach((v) => {
        if (v.id === 'vit-lake') v.waveScale = partial.waveScale;
      });
    }
    return this.activeConfig;
  }

  _syncConfigurableMaterials(cfg) {
    const targetList = this.oceanMaterials.length > 0 ? this.oceanMaterials : this.waterMaterials;
    targetList.forEach((m) => {
      const u = m.uniforms;
      if (!u) return;
      if (cfg.waveScale !== undefined) u.uWaveScale.value = cfg.waveScale;
      if (cfg.foamCoverage !== undefined) u.uFoamCoverage.value = cfg.foamCoverage;
      if (cfg.foamBrightness !== undefined) u.uFoamBrightness.value = cfg.foamBrightness;
      if (cfg.foamOpacity !== undefined) u.uFoamOpacity.value = cfg.foamOpacity;
      if (cfg.foamDensity !== undefined) u.uFoamDensity.value = cfg.foamDensity;
      if (cfg.bubbleSize !== undefined) u.uBubbleSize.value = cfg.bubbleSize;
      if (cfg.patternScale !== undefined) u.uPatternScale.value = cfg.patternScale;
      if (cfg.foamSpeed !== undefined) u.uFoamSpeed.value = cfg.foamSpeed;
      if (cfg.dissipationRate !== undefined) u.uDissipationRate.value = cfg.dissipationRate;
      if (cfg.formationIntensity !== undefined) u.uFormationIntensity.value = cfg.formationIntensity;
      if (cfg.turbulenceIntensity !== undefined) u.uTurbulenceIntensity.value = cfg.turbulenceIntensity;
      if (cfg.clarity !== undefined) u.uClarity.value = cfg.clarity;
      if (cfg.shallowColor !== undefined) u.uShallowColor.value.setHex(cfg.shallowColor);
      if (cfg.deepColor !== undefined) u.uDeepColor.value.setHex(cfg.deepColor);
    });
  }

  registerWaterVolume(vol) {
    const entry = {
      id: vol.id || `water-${this.volumes.length}`,
      surfaceY: vol.surfaceY ?? 0.5,
      bedY: vol.bedY ?? 0.0,
      deepBedY: vol.deepBedY ?? vol.bedY ?? 0.0,
      slopeDirZ: vol.slopeDirZ ?? 1,
      bounds: vol.bounds,
      polygon: vol.polygon || null,
      swimEnabled: vol.swimEnabled ?? true,
      canSubmerge: vol.canSubmerge ?? true,
      waveScale: vol.waveScale ?? (vol.waveAmp ? vol.waveAmp * 5.0 : 0.2),
      interiorId: vol.interiorId || null,
      exitPads: vol.exitPads || [],
    };
    this.volumes.push(entry);
    return entry;
  }

  registerBuoyantObject(cfg) {
    const obj = {
      mesh: cfg.mesh,
      x: cfg.mesh.position.x,
      y: cfg.mesh.position.y,
      z: cfg.mesh.position.z,
      vx: cfg.vx || 0,
      vy: cfg.vy || 0,
      vz: cfg.vz || 0,
      radius: cfg.radius ?? 0.28,
      buoyancy: cfg.buoyancy ?? 18.0,
      driftX: cfg.driftX ?? 0,
      driftZ: cfg.driftZ ?? 0,
      bounds: cfg.bounds,
      surfaceY: cfg.surfaceY,
      waveScale: cfg.waveScale ?? (cfg.waveAmp ? cfg.waveAmp * 5.0 : 0.25),
      interactive: cfg.interactive !== false,
      splashTimer: 0,
    };
    this.buoyantObjects.push(obj);
    return obj;
  }

  spawnRipple(x, z, strength = 1.0) {
    const slot = this.sharedUniforms.uRipples.value[this._rippleCursor];
    slot.set(x, z, this.elapsed, Math.min(2.2, Math.max(0.15, strength)));
    this._rippleCursor = (this._rippleCursor + 1) % MAX_RIPPLES;
  }

  spawnSplash(x, y, z, count = 14, upSpeed = 4.2, spread = 1.9, spawnRing = true) {
    for (let i = 0; i < count; i++) {
      const d = this._drops[this._dropCursor];
      this._dropCursor = (this._dropCursor + 1) % this.maxDrops;
      const a = (i / Math.max(1, count)) * Math.PI * 2 + (i % 3) * 0.4;
      const radial = (0.35 + ((i * 37) % 10) * 0.065) * spread;
      d.active = true;
      d.x = x + Math.cos(a) * 0.16;
      d.y = y + 0.04;
      d.z = z + Math.sin(a) * 0.16;
      d.vx = Math.cos(a) * radial;
      d.vy = upSpeed * (0.55 + ((i * 19) % 10) * 0.065);
      d.vz = Math.sin(a) * radial;
      d.life = 0;
      d.maxLife = 0.42 + ((i * 13) % 7) * 0.055;
      d.size = 0.75 + ((i * 7) % 5) * 0.16;
    }

    if (spawnRing) {
      const fr = this._foamRings[this._foamCursor];
      this._foamCursor = (this._foamCursor + 1) % this.maxFoamRings;
      fr.active = true;
      fr.x = x;
      fr.y = y + 0.025;
      fr.z = z;
      fr.age = 0;
      fr.maxAge = 0.95;
      fr.maxRadius = 1.2 + Math.min(2.6, spread * 1.1);
    }
  }

  getWaveHeightAt(x, z, waveScale = 0.25) {
    return evaluateGerstnerWaveHeight(x, z, this.elapsed, waveScale, DEFAULT_WAVE_PARAMETERS);
  }

  sampleAt(x, z, activeInteriorId = null) {
    for (let i = 0; i < this.volumes.length; i++) {
      const v = this.volumes[i];
      if ((v.interiorId || null) !== (activeInteriorId || null)) continue;
      const b = v.bounds;
      if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) continue;
      if (v.polygon && !pointInPolygon(x, z, v.polygon)) continue;

      const spanZ = Math.max(1, b.maxZ - b.minZ);
      let tZ = THREE.MathUtils.clamp((z - b.minZ) / spanZ, 0, 1);
      if (v.slopeDirZ < 0) tZ = 1 - tZ;
      const bedY = THREE.MathUtils.lerp(v.bedY, v.deepBedY, tZ);
      const waveY = this.getWaveHeightAt(x, z, v.waveScale);
      const surfaceY = v.surfaceY + waveY;

      let nearLadder = false;
      for (let e = 0; e < v.exitPads.length; e++) {
        const ep = v.exitPads[e];
        if (Math.hypot(x - ep.x, z - ep.z) <= (ep.r || 1.15)) {
          nearLadder = true;
          break;
        }
      }

      return {
        volume: v,
        surfaceY,
        restSurfaceY: v.surfaceY,
        bedY,
        depth: Math.max(0, surfaceY - bedY),
        swimEnabled: v.swimEnabled,
        canSubmerge: v.canSubmerge,
        nearLadder,
      };
    }
    return null;
  }

  update(dt, camera, playerPos = null, activeInteriorId = null) {
    this.elapsed += dt;
    this.sharedUniforms.uTime.value = this.elapsed;
    if (camera) {
      this.sharedUniforms.uCamPos.value.copy(camera.position);
    }

    if (this.weather && !activeInteriorId) {
      const anchor = this.weather.sunAnchor || new THREE.Vector3(48, 56, 38);
      this.sharedUniforms.uSunDir.value.copy(anchor).normalize();
      if (this.weather.skyUniforms) {
        this.sharedUniforms.uSkyTop.value.copy(this.weather.skyUniforms.uTopColor.value);
        this.sharedUniforms.uSkyHorizon.value.copy(this.weather.skyUniforms.uHorizonColor.value);
      }
      if (this.weather.engine?.sunLight) {
        this.sharedUniforms.uSunColor.value.copy(this.weather.engine.sunLight.color);
      }
      const nightVal = this.weather.currentNightFactor ?? (this.weather.currentPresetId === 'night' ? 1.0 : 0.0);
      this.sharedUniforms.uNightFactor.value = nightVal;

      if ((this.weather.currentPresetId === 'monsoon' || (this.weather.currentRainIntensity ?? 0) > 0.4) && playerPos && Math.random() < 0.35) {
        const rx = playerPos.x + (Math.random() - 0.5) * 28;
        const rz = playerPos.z + (Math.random() - 0.5) * 28;
        if (this.sampleAt(rx, rz, null)) {
          this.spawnRipple(rx, rz, 0.35);
        }
      }
    }

    const refPos = playerPos || camera?.position;
    for (let i = 0; i < this.buoyantObjects.length; i++) {
      const obj = this.buoyantObjects[i];
      if (!obj.mesh.visible) continue;
      if (refPos && Math.hypot(obj.x - refPos.x, obj.z - refPos.z) > 165) continue;

      const wave = this.getWaveHeightAt(obj.x, obj.z, obj.waveScale);
      const waterLevel = obj.surfaceY + wave;
      const submerged = THREE.MathUtils.clamp((waterLevel - (obj.y - obj.radius)) / (obj.radius * 2), 0, 1);

      const grav = -9.8;
      const lift = obj.buoyancy * submerged;
      obj.vy += (grav + lift) * dt;
      obj.vy *= Math.exp(-3.6 * dt);
      obj.vx = (obj.vx + obj.driftX * dt) * Math.exp(-1.55 * dt);
      obj.vz = (obj.vz + obj.driftZ * dt) * Math.exp(-1.55 * dt);

      const prevVy = obj.vy;
      obj.y += obj.vy * dt;
      obj.x += obj.vx * dt;
      obj.z += obj.vz * dt;

      if (obj.bounds) {
        const pad = obj.radius + 0.15;
        if (obj.x < obj.bounds.minX + pad) {
          obj.x = obj.bounds.minX + pad;
          obj.vx = Math.abs(obj.vx) * 0.65;
        } else if (obj.x > obj.bounds.maxX - pad) {
          obj.x = obj.bounds.maxX - pad;
          obj.vx = -Math.abs(obj.vx) * 0.65;
        }
        if (obj.z < obj.bounds.minZ + pad) {
          obj.z = obj.bounds.minZ + pad;
          obj.vz = Math.abs(obj.vz) * 0.65;
        } else if (obj.z > obj.bounds.maxZ - pad) {
          obj.z = obj.bounds.maxZ - pad;
          obj.vz = -Math.abs(obj.vz) * 0.65;
        }
      }

      obj.splashTimer = Math.max(0, obj.splashTimer - dt);
      if (obj.interactive && playerPos) {
        const dx = obj.x - playerPos.x;
        const dz = obj.z - playerPos.z;
        const dy = Math.abs(obj.y - (playerPos.y + 0.85));
        const dist = Math.hypot(dx, dz);
        const minD = obj.radius + 0.48;
        if (dist < minD && dy < 1.35) {
          const nx = dist > 0.01 ? dx / dist : 1;
          const nz = dist > 0.01 ? dz / dist : 0;
          const overlap = minD - dist;
          obj.x += nx * overlap;
          obj.z += nz * overlap;
          obj.vx += nx * 3.8;
          obj.vz += nz * 3.8;
          obj.vy += 1.4;
          if (obj.splashTimer <= 0) {
            this.spawnRipple(obj.x, obj.z, 0.92);
            this.spawnSplash(obj.x, waterLevel, obj.z, 8, 2.8, 1.3, true);
            obj.splashTimer = 0.25;
          }
        }
      }

      if (prevVy < -1.2 && submerged > 0.35 && obj.splashTimer <= 0) {
        this.spawnRipple(obj.x, obj.z, 0.72);
        this.spawnSplash(obj.x, waterLevel, obj.z, 6, 2.2, 1.0, false);
        obj.splashTimer = 0.35;
      }

      const hSpeed = Math.hypot(obj.vx, obj.vz);
      if (hSpeed > 0.45 && obj.splashTimer <= 0) {
        this.spawnRipple(obj.x, obj.z, Math.min(1.1, 0.32 + hSpeed * 0.22));
        obj.splashTimer = 0.26;
      }

      obj.mesh.position.set(obj.x, obj.y, obj.z);
      const slopeX = (this.getWaveHeightAt(obj.x - 0.4, obj.z, obj.waveScale) - this.getWaveHeightAt(obj.x + 0.4, obj.z, obj.waveScale)) * 0.65;
      const slopeZ = (this.getWaveHeightAt(obj.x, obj.z - 0.4, obj.waveScale) - this.getWaveHeightAt(obj.x, obj.z + 0.4, obj.waveScale)) * 0.65;
      obj.mesh.rotation.x += (obj.vz * 0.75 + slopeZ * 0.32) * dt;
      obj.mesh.rotation.z += (-obj.vx * 0.75 + slopeX * 0.32) * dt;
    }

    let activeDropCount = 0;
    for (let i = 0; i < this.maxDrops; i++) {
      const d = this._drops[i];
      if (!d.active) continue;
      d.life += dt;
      if (d.life >= d.maxLife) {
        d.active = false;
        continue;
      }
      d.vy -= 14.5 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      const s = d.size * (1 - d.life / d.maxLife);
      this._dummy.position.set(d.x, d.y, d.z);
      this._dummy.rotation.set(0, 0, 0);
      this._dummy.scale.set(s, s * 1.25, s);
      this._dummy.updateMatrix();
      this._dropInst.setMatrixAt(activeDropCount++, this._dummy.matrix);
    }
    this._dropInst.count = activeDropCount;
    if (activeDropCount > 0) this._dropInst.instanceMatrix.needsUpdate = true;

    let activeFoamCount = 0;
    for (let i = 0; i < this.maxFoamRings; i++) {
      const fr = this._foamRings[i];
      if (!fr.active) continue;
      fr.age += dt;
      if (fr.age >= fr.maxAge) {
        fr.active = false;
        continue;
      }
      const p = fr.age / fr.maxAge;
      const sc = THREE.MathUtils.lerp(0.6, fr.maxRadius * 2.1, Math.pow(p, 0.72));
      const thin = Math.max(0.05, 1.0 - p);
      this._dummy.position.set(fr.x, fr.y, fr.z);
      this._dummy.rotation.set(0, p * 0.5, 0);
      this._dummy.scale.set(sc, thin, sc);
      this._dummy.updateMatrix();
      this._foamInst.setMatrixAt(activeFoamCount++, this._dummy.matrix);
    }
    this._foamInst.count = activeFoamCount;
    if (activeFoamCount > 0) this._foamInst.instanceMatrix.needsUpdate = true;

    this._updateUnderwaterVisuals(dt, camera, activeInteriorId);
  }

  _updateUnderwaterVisuals(dt, camera, activeInteriorId) {
    if (!camera || activeInteriorId) {
      if (this._underwaterActive) this._exitUnderwaterVisuals();
      return;
    }
    const camHit = this.sampleAt(camera.position.x, camera.position.z, null);
    const isSubmerged = !!(camHit && camHit.canSubmerge && camera.position.y < camHit.surfaceY - 0.04);

    if (isSubmerged) {
      if (!this._underwaterActive) {
        this._underwaterActive = true;
        this._savedFog = this.scene.fog;
        this._savedBg = this.scene.background ? this.scene.background.clone() : null;
        this.scene.fog = new THREE.FogExp2(0x09607a, 0.068);
        this.scene.background = new THREE.Color(0x0b6c88);
        this._bubbleInst.visible = true;
      }
      this._bubbleElapsed += dt;
      for (let i = 0; i < this.bubbleCount; i++) {
        const b = this._bubbleOffsets[i];
        const rise = ((this._bubbleElapsed * b.sp + i * 0.17) % 3.2) - 1.5;
        this._dummy.position.set(
          camera.position.x + b.dx + Math.sin(this._bubbleElapsed * 2.5 + i) * 0.18,
          Math.min(camHit.surfaceY - 0.06, camera.position.y + rise),
          camera.position.z + b.dz + Math.cos(this._bubbleElapsed * 2.1 + i) * 0.18
        );
        const s = 0.65 + (i % 4) * 0.25;
        this._dummy.scale.set(s, s, s);
        this._dummy.updateMatrix();
        this._bubbleInst.setMatrixAt(i, this._dummy.matrix);
      }
      this._bubbleInst.instanceMatrix.needsUpdate = true;
    } else if (this._underwaterActive) {
      this._exitUnderwaterVisuals();
    }
  }

  _exitUnderwaterVisuals() {
    this._underwaterActive = false;
    this._bubbleInst.visible = false;
    if (this.weather && !this.weather.isInterior) {
      const preset = WEATHER_PRESETS[this.weather.currentPresetId];
      if (preset) {
        this.scene.fog =
          this.weather.engine?._envMode === 'courtyard'
            ? null
            : new THREE.FogExp2(preset.fogColor, preset.fogDensity);
        this.scene.background = new THREE.Color(preset.skyHorizon);
        return;
      }
    }
    if (this._savedFog !== null) this.scene.fog = this._savedFog;
    if (this._savedBg) this.scene.background = this._savedBg;
  }
}
