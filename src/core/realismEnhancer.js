import * as THREE from 'three';
import {
  createAsphaltNormalTexture,
  createAsphaltRoughnessTexture,
  createBrickNormalTexture,
  createPlasterNormalTexture,
  createWindowGlassTexture,
} from './textures.js';

function isDarkAsphaltTexture(tex) {
  if (tex?.userData?.texKind === 'asphalt') return true;
  if (tex?.userData?.texKind) return false;
  const img = tex?.image;
  if (!img || typeof img.getContext !== 'function') return false;
  try {
    const ctx = img.getContext('2d');
    const data = ctx.getImageData(
      Math.floor(img.width * 0.25),
      Math.floor(img.height * 0.25),
      1,
      1
    ).data;
    const avg = (data[0] + data[1] + data[2]) / 3;
    const spread = Math.max(data[0], data[1], data[2]) - Math.min(data[0], data[1], data[2]);
    return avg < 88 && spread < 22;
  } catch {
    return false;
  }
}

function isBrickTexture(tex) {
  if (tex?.userData?.texKind === 'brick') return true;
  if (tex?.userData?.texKind) return false;
  const img = tex?.image;
  if (!img || typeof img.getContext !== 'function') return false;
  try {
    const ctx = img.getContext('2d');
    const data = ctx.getImageData(
      Math.floor(img.width * 0.12),
      Math.floor(img.height * 0.12),
      1,
      1
    ).data;
    return data[0] > data[1] + 22 && data[0] > data[2] + 28 && data[0] < 190;
  } catch {
    return false;
  }
}

/**
 * Adds subtle world-space ground ambient occlusion darkening & architectural weathering
 * to exterior walls/pillars so buildings ground realistically onto terrain.
 */
function applyArchitecturalWeathering(mat) {
  if (mat.userData.hasWeathering) return;
  mat.userData.hasWeathering = true;
  mat.customProgramCacheKey = () => 'aaa-wall-weathering-v1';
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vWorldPos;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vWorldPos;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float groundAO = smoothstep(-0.1, 1.55, vWorldPos.y);
         float macroVar = sin(vWorldPos.x * 0.17) * cos(vWorldPos.z * 0.19) * 0.045;
         diffuseColor.rgb *= mix(0.78, 1.0, groundAO) + macroVar;`
      );
  };
}

/**
 * Traverses the loaded scene once to upgrade flat materials across buildings,
 * hostels, walkways, roads, lamps, and glass into consistent normal-mapped PBR
 * finishes with subtle ambient occlusion weathering and weather reactivity.
 */
let _cachedRealismTextures = null;
function getSharedRealismTextures() {
  if (_cachedRealismTextures) return _cachedRealismTextures;
  _cachedRealismTextures = {
    plasterNorm: createPlasterNormalTexture(4, 4),
    brickNorm: createBrickNormalTexture(10, 10),
    glassTex: createWindowGlassTexture('#11253a'),
    sharedAsphaltNorm: createAsphaltNormalTexture(2, 6),
    sharedAsphaltRough: createAsphaltRoughnessTexture(2, 6),
  };
  return _cachedRealismTextures;
}

export function enhanceSceneRealism(scene, weather) {
  const {
    plasterNorm,
    brickNorm,
    glassTex,
    sharedAsphaltNorm,
    sharedAsphaltRough,
  } = getSharedRealismTextures();

  const visitedMats = new Set();

  scene.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];

    for (let i = 0; i < mats.length; i++) {
      const m = mats[i];
      if (!m || visitedMats.has(m) || m.isShaderMaterial) continue;
      visitedMats.add(m);

      // 0. Streetlamp warm ground light-pool decals
      if (m.userData?.isLampHalo) {
        weather.registerLampHalo(m);
        continue;
      }

      // 1. Register luminous bulbs & signs for Golden Hour / Night intensity boost
      if (m.emissive && m.emissiveIntensity >= 0.35) {
        weather.registerLampMaterial(m);
      }

      if (!m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial) continue;

      // 2. Road & Parking Asphalt Detection -> true tangent-space normal map + rain wetness
      if (m.map && isDarkAsphaltTexture(m.map) && m.roughness >= 0.72) {
        if (!m.normalMap) {
          m.normalMap = sharedAsphaltNorm;
          m.normalScale = new THREE.Vector2(0.75, 0.75);
        }
        m.bumpMap = null;
        if (!m.roughnessMap) {
          m.roughnessMap = sharedAsphaltRough;
        }
        m.envMapIntensity = 0.42;
        m.needsUpdate = true;
        weather.registerRoadMaterial(m);
        continue;
      }

      // 3. Brick Sidewalks -> crisp 3D brick mortar normal map
      if (m.map && isBrickTexture(m.map) && !m.normalMap) {
        m.normalMap = brickNorm;
        m.normalScale = new THREE.Vector2(0.85, 0.85);
        m.envMapIntensity = 0.40;
        m.needsUpdate = true;
      }

      // 4. Architectural Window Glass & Transparent Glazing
      const isArchitecturalGlass = !m.transparent && m.roughness <= 0.26 && m.metalness >= 0.4;
      const isTranslucentGlass = m.transparent && m.opacity < 0.78 && m.roughness <= 0.26;
      if (isArchitecturalGlass || isTranslucentGlass) {
        const hex = m.color ? m.color.getHex() : 0;
        if (hex === 0x0b7b70 || hex === 0x0e8578 || hex === 0x2692b8 || hex === 0x2a88a8) {
          weather.registerWaterMaterial(m);
          continue;
        }
        m.envMapIntensity = Math.max(m.envMapIntensity || 1.0, 2.0);
        if (isArchitecturalGlass && !m.map) {
          m.map = glassTex;
        }
        m.needsUpdate = true;
        weather.registerGlassMaterial(m);
        continue;
      }

      // 5. Flat Concrete / Stucco / Hostel Masonry -> true NormalMap + Ground AO Weathering
      if (!m.transparent && !m.map && !m.normalMap && m.roughness >= 0.55 && m.metalness < 0.25) {
        m.normalMap = plasterNorm;
        m.normalScale = new THREE.Vector2(0.45, 0.45);
        m.bumpMap = null;
        m.envMapIntensity = 0.36;
        applyArchitecturalWeathering(m);
        m.needsUpdate = true;
      } else if (!m.transparent && m.metalness < 0.28 && m.roughness >= 0.22) {
        // Textured floors, marble slabs, wood, and painted surfaces keep low diffuse IBL so colors stay rich
        m.envMapIntensity = Math.min(m.envMapIntensity ?? 1.0, 0.45);
      }
    }
  });
}
