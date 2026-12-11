import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  createBarkNormalTexture,
  createBarkTexture,
  createBotanicalLeafClusterTexture,
  createContactShadowTexture,
  createDirtGritNormalTexture,
  createDirtGritTexture,
  createPalmFrondTexture,
} from '../core/textures.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function addVertexAOColors(geo, centerY, radius, minShade = 0.45) {
  const pos = geo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i) - centerY;
    const z = pos.getZ(i);
    const dist = Math.min(1, Math.hypot(x, y * 0.85, z) / Math.max(0.5, radius));
    const topBias = THREE.MathUtils.clamp((y / Math.max(0.5, radius)) * 0.35 + 0.65, 0.35, 1.1);
    const shade = THREE.MathUtils.clamp(THREE.MathUtils.lerp(minShade, 1.05, dist) * topBias, minShade, 1.08);
    cols[i * 3] = shade;
    cols[i * 3 + 1] = shade;
    cols[i * 3 + 2] = shade;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
}

function makeBranchSegment(rBot, rTop, len, rx, ry, rz, px, py, pz) {
  const g = new THREE.CylinderGeometry(rTop, rBot, len, 7, 1);
  g.rotateX(rx);
  g.rotateZ(rz);
  g.rotateY(ry);
  g.translate(px, py, pz);
  return g;
}

function buildLeafCardPatch(sizeW, sizeH, bend = 0.16) {
  const g = new THREE.PlaneGeometry(sizeW, sizeH, 2, 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / (sizeW * 0.5);
    const y = p.getY(i) / (sizeH * 0.5);
    p.setZ(i, -(x * x + y * y) * bend);
  }
  g.computeVertexNormals();
  return g;
}

function buildDeciduousArchetype(seed, cfg) {
  const rand = mulberry32(seed);
  const { trunkH, trunkR, spread, crownY, crownH, tiers, cardSize, droop = 0 } = cfg;

  const barkParts = [];
  // Flared trunk base + main trunk + natural bend
  barkParts.push(makeBranchSegment(trunkR * 1.45, trunkR * 0.92, trunkH * 0.35, 0, 0, 0, 0, trunkH * 0.175, 0));
  barkParts.push(makeBranchSegment(trunkR * 0.92, trunkR * 0.52, trunkH * 0.72, 0.04, 0.4, -0.03, 0.04, trunkH * 0.65, 0));

  const leafParts = [];
  const branchCount = 5;
  for (let b = 0; b < branchCount; b++) {
    const a = (b / branchCount) * Math.PI * 2 + rand() * 0.4;
    const tilt = 0.52 + rand() * 0.3;
    const bLen = spread * (0.78 + rand() * 0.25);
    const bx = Math.cos(a) * bLen * 0.42;
    const bz = Math.sin(a) * bLen * 0.42;
    const by = trunkH * 0.78 + bLen * Math.cos(tilt) * 0.45;
    barkParts.push(
      makeBranchSegment(trunkR * 0.44, trunkR * 0.14, bLen, 0, -a, -tilt, bx, by, bz)
    );

    // Tertiary twig splits + lush multi-angle leaf spray cards around each branch tip
    const tipX = Math.cos(a) * bLen * 0.85;
    const tipZ = Math.sin(a) * bLen * 0.85;
    const tipY = trunkH * 0.82 + bLen * Math.cos(tilt) * 0.85;

    for (let k = 0; k < 5; k++) {
      const lx = tipX + (rand() - 0.5) * spread * 0.65;
      const ly = tipY + (rand() - 0.35) * crownH * 0.55 - droop * rand() * 0.8;
      const lz = tipZ + (rand() - 0.5) * spread * 0.65;
      const s = cardSize * (0.8 + rand() * 0.45);
      const card = buildLeafCardPatch(s, s, 0.22);
      card.rotateX((rand() - 0.5) * 1.4);
      card.rotateY(rand() * Math.PI * 2);
      card.rotateZ((rand() - 0.5) * 1.1);
      card.translate(lx, ly, lz);
      leafParts.push(card);
    }
  }

  // Upper crown leaf clusters completing natural rounded/sculpted silhouette
  for (let i = 0; i < tiers; i++) {
    const phi = rand() * Math.PI * 2;
    const r = Math.pow(rand(), 0.6) * spread * 0.82;
    const lx = Math.cos(phi) * r;
    const lz = Math.sin(phi) * r;
    const ly = crownY + (rand() - 0.35) * crownH;
    const s = cardSize * (0.85 + rand() * 0.5);
    const card = buildLeafCardPatch(s, s, 0.24);
    card.rotateX((rand() - 0.5) * 1.5);
    card.rotateY(rand() * Math.PI * 2);
    card.rotateZ((rand() - 0.5) * 1.2);
    card.translate(lx, ly, lz);
    leafParts.push(card);
  }

  const trunkGeo = mergeGeometries(barkParts, false);
  barkParts.forEach((p) => p.dispose());
  const leafGeo = mergeGeometries(leafParts, false);
  leafParts.forEach((p) => p.dispose());
  addVertexAOColors(leafGeo, crownY, spread * 1.15, 0.42);

  return { trunkGeo, leafGeo };
}

function buildConiferArchetype(seed) {
  const rand = mulberry32(seed);
  const barkParts = [
    makeBranchSegment(0.28, 0.2, 1.8, 0, 0, 0, 0, 0.9, 0),
    makeBranchSegment(0.2, 0.08, 4.6, 0, 0, 0, 0, 4.1, 0),
  ];
  const leafParts = [];
  for (let tier = 0; tier < 7; tier++) {
    const t = tier / 6;
    const yBase = 2.0 + t * 4.2;
    const tierR = (1.0 - t * 0.72) * 1.65;
    const numArms = Math.max(4, Math.round(7 - t * 3));
    for (let j = 0; j < numArms; j++) {
      const a = (j / numArms) * Math.PI * 2 + tier * 0.55;
      const card = buildLeafCardPatch(tierR * 1.15, tierR * 1.25, 0.25);
      card.rotateX(-Math.PI * 0.32);
      card.rotateY(-a + Math.PI / 2);
      card.translate(Math.cos(a) * tierR * 0.45, yBase, Math.sin(a) * tierR * 0.45);
      leafParts.push(card);
    }
  }
  const trunkGeo = mergeGeometries(barkParts, false);
  barkParts.forEach((p) => p.dispose());
  const leafGeo = mergeGeometries(leafParts, false);
  leafParts.forEach((p) => p.dispose());
  addVertexAOColors(leafGeo, 4.0, 2.2, 0.4);
  return { trunkGeo, leafGeo };
}

function buildPalmArchetype() {
  // Curved ringed trunk built from stacked slight-curve segments
  const barkParts = [];
  let cx = 0;
  let cy = 0;
  const segs = 6;
  const segH = 1.05;
  for (let i = 0; i < segs; i++) {
    const t = i / segs;
    const tilt = 0.045 * (1 - t * 0.5);
    const rBot = 0.24 - t * 0.09;
    const rTop = 0.22 - t * 0.09;
    barkParts.push(makeBranchSegment(rBot, rTop, segH + 0.05, 0, 0, -tilt, cx, cy + segH * 0.5, 0));
    cx += Math.sin(tilt) * segH;
    cy += Math.cos(tilt) * segH;
  }

  // Arched feather palm fronds radiating from crown (cx, cy)
  const leafParts = [];
  const fronds = 11;
  for (let f = 0; f < fronds; f++) {
    const angle = (f / fronds) * Math.PI * 2 + (f % 2) * 0.14;
    const pitchLift = f % 3 === 0 ? 0.45 : f % 3 === 1 ? 0.15 : -0.18;
    const frondLen = 2.95 + (f % 2) * 0.35;
    const g = new THREE.PlaneGeometry(1.18, frondLen, 2, 7);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i);
      const v = (pos.getY(i) + frondLen * 0.5) / frondLen; // 0 at stem, 1 at tip
      const archY = Math.sin(v * Math.PI * 0.85) * 0.55 - v * v * (0.95 - pitchLift);
      const leafV = Math.abs(u) * 0.18;
      pos.setY(i, archY - leafV);
      pos.setZ(i, v * frondLen);
    }
    g.computeVertexNormals();
    g.rotateY(angle);
    g.translate(cx, cy - 0.08, 0);
    leafParts.push(g);
  }

  const trunkGeo = mergeGeometries(barkParts, false);
  barkParts.forEach((p) => p.dispose());
  const leafGeo = mergeGeometries(leafParts, false);
  leafParts.forEach((p) => p.dispose());
  addVertexAOColors(leafGeo, cy, 3.2, 0.58);
  return { trunkGeo, leafGeo };
}

let _library = null;

/**
 * Shared singleton tree archetype geometry + PBR material + wind-rustle shader library.
 * Keeps hundreds of branching organic leaf-card trees down to a handful of draw calls.
 */
export function getRealisticTreeLibrary() {
  if (_library) return _library;

  const barkTex = createBarkTexture('#5b3f28');
  const barkDarkTex = createBarkTexture('#442d1b');
  const barkBirchTex = createBarkTexture('#d5d9df');
  const barkNorm = createBarkNormalTexture();

  const makeBarkMat = (mapTex) =>
    new THREE.MeshStandardMaterial({
      map: mapTex,
      normalMap: barkNorm,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.9,
      metalness: 0.02,
    });

  const windTimeUniform = { value: 0 };
  const makeFoliageMat = (tex, isPalm = false) => {
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      alphaTest: 0.38,
      side: THREE.DoubleSide,
      vertexColors: true,
      roughness: isPalm ? 0.62 : 0.72,
      metalness: 0.02,
      envMapIntensity: 0.9,
    });
    mat.customProgramCacheKey = () => 'aaa-tree-foliage-wind-v1';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = windTimeUniform;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform float uWindTime;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           float hMask = clamp((position.y - 2.0) * 0.25, 0.0, 1.0);
           #ifdef USE_INSTANCING
             vec3 tBase = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
           #else
             vec3 tBase = vec3(modelMatrix[3][0], modelMatrix[3][1], modelMatrix[3][2]);
           #endif
           float flutter = sin(uWindTime * 1.9 + tBase.x * 0.4 + position.x * 1.4 + position.z * 1.2) * 0.065 * hMask;
           transformed.x += flutter;
           transformed.y += flutter * 0.35;`
        );
    };
    return mat;
  };

  _library = {
    windTimeUniform,
    archetypes: {
      oak: buildDeciduousArchetype(101, { trunkH: 2.8, trunkR: 0.34, spread: 2.35, crownY: 4.1, crownH: 2.2, tiers: 22, cardSize: 2.15 }),
      elm: buildDeciduousArchetype(202, { trunkH: 3.1, trunkR: 0.28, spread: 2.05, crownY: 4.5, crownH: 2.3, tiers: 20, cardSize: 1.95 }),
      poplar: buildDeciduousArchetype(303, { trunkH: 3.4, trunkR: 0.24, spread: 1.45, crownY: 5.0, crownH: 2.8, tiers: 18, cardSize: 1.75 }),
      willow: buildDeciduousArchetype(404, { trunkH: 2.7, trunkR: 0.3, spread: 2.15, crownY: 3.8, crownH: 2.3, tiers: 22, cardSize: 2.05, droop: 0.9 }),
      conifer: buildConiferArchetype(505),
      palm: buildPalmArchetype(),
    },
    barkMats: {
      brown: makeBarkMat(barkTex),
      dark: makeBarkMat(barkDarkTex),
      birch: makeBarkMat(barkBirchTex),
    },
    foliageMats: {
      rich: makeFoliageMat(createBotanicalLeafClusterTexture('#367e2c', 'broadleaf')),
      mid: makeFoliageMat(createBotanicalLeafClusterTexture('#499438', 'broadleaf')),
      lush: makeFoliageMat(createBotanicalLeafClusterTexture('#296625', 'broadleaf')),
      lime: makeFoliageMat(createBotanicalLeafClusterTexture('#6aa63c', 'broadleaf')),
      conifer: makeFoliageMat(createBotanicalLeafClusterTexture('#22582c', 'conifer')),
      palm: makeFoliageMat(createPalmFrondTexture(), true),
    },
    soilGeo: new THREE.CircleGeometry(1.15, 14),
    soilMat: new THREE.MeshStandardMaterial({
      map: createDirtGritTexture(1, 1),
      normalMap: createDirtGritNormalTexture(1, 1),
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughness: 0.94,
    }),
    aoGeo: new THREE.PlaneGeometry(5.6, 5.6),
    aoMat: new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    }),
  };

  return _library;
}

/**
 * Instantiates batches of organic trees efficiently across any coordinate list.
 * Each spot: { x, z, scale, type, barkKey, foliageKey }
 */
export function addInstancedForest(group, collisionManager, spots, { addCollider = true, label = 'Tree' } = {}) {
  const lib = getRealisticTreeLibrary();
  const buckets = new Map();

  for (let i = 0; i < spots.length; i++) {
    const sp = spots[i];
    const type = sp.type || 'oak';
    const barkKey = sp.barkKey || 'brown';
    const foliageKey = sp.foliageKey || (type === 'palm' ? 'palm' : type === 'conifer' ? 'conifer' : 'rich');
    const key = `${type}|${barkKey}|${foliageKey}`;
    if (!buckets.has(key)) buckets.set(key, { type, barkKey, foliageKey, items: [] });
    buckets.get(key).items.push(sp);
  }

  const dummy = new THREE.Object3D();
  const soilAll = [];
  const aoAll = [];

  buckets.forEach((b) => {
    const arch = lib.archetypes[b.type] || lib.archetypes.oak;
    const count = b.items.length;
    const tInst = new THREE.InstancedMesh(arch.trunkGeo, lib.barkMats[b.barkKey] || lib.barkMats.brown, count);
    const lInst = new THREE.InstancedMesh(arch.leafGeo, lib.foliageMats[b.foliageKey] || lib.foliageMats.rich, count);
    tInst.castShadow = true;
    tInst.receiveShadow = true;
    lInst.castShadow = false;
    lInst.receiveShadow = false;

    b.items.forEach((sp, i) => {
      const sc = sp.scale ?? 1.0;
      const rot = sp.rotY ?? ((sp.x * 1.7 + sp.z * 0.9) % (Math.PI * 2));
      dummy.position.set(sp.x, 0, sp.z);
      dummy.rotation.set(0, rot, 0);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      tInst.setMatrixAt(i, dummy.matrix);
      lInst.setMatrixAt(i, dummy.matrix);

      soilAll.push({ x: sp.x, z: sp.z, sc, rot });
      aoAll.push({ x: sp.x, z: sp.z, sc: b.type === 'palm' ? sc * 0.8 : sc * 1.15 });
      if (addCollider) {
        collisionManager.addCenteredBox(sp.x, 1.5, sp.z, 0.8 * sc, 3.0, 0.8 * sc, 'exterior', label);
      }
    });
    group.add(tInst, lInst);
  });

  if (soilAll.length > 0) {
    const sInst = new THREE.InstancedMesh(lib.soilGeo, lib.soilMat, soilAll.length);
    const aInst = new THREE.InstancedMesh(lib.aoGeo, lib.aoMat, aoAll.length);
    soilAll.forEach((s, i) => {
      dummy.position.set(s.x, 0.011, s.z);
      dummy.rotation.set(-Math.PI / 2, 0, s.rot);
      dummy.scale.set(s.sc, s.sc, 1);
      dummy.updateMatrix();
      sInst.setMatrixAt(i, dummy.matrix);

      const a = aoAll[i];
      dummy.position.set(a.x, 0.013, a.z);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(a.sc, a.sc, 1);
      dummy.updateMatrix();
      aInst.setMatrixAt(i, dummy.matrix);
    });
    sInst.receiveShadow = true;
    group.add(aInst, sInst);
  }
}
