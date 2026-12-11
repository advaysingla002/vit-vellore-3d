import * as THREE from 'three';
import { batchGroupStaticMeshes } from './optimizer.js';

// Shared anatomically proportioned realistic human head geometries (~0.23m head height for ~1.78m adult)
const G = {
  cranium: new THREE.SphereGeometry(0.105, 18, 16),
  jaw: new THREE.SphereGeometry(0.082, 14, 12),
  neck: new THREE.CylinderGeometry(0.046, 0.056, 0.11, 12),
  ear: new THREE.SphereGeometry(0.024, 10, 8),
  sclera: new THREE.SphereGeometry(0.016, 10, 10),
  iris: new THREE.SphereGeometry(0.011, 10, 10),
  pupil: new THREE.SphereGeometry(0.0065, 8, 8),
  glint: new THREE.SphereGeometry(0.003, 6, 6),
  brow: new THREE.CapsuleGeometry(0.0055, 0.028, 4, 8),
  lid: new THREE.CapsuleGeometry(0.004, 0.025, 4, 8),
  noseBridge: new THREE.CapsuleGeometry(0.008, 0.026, 4, 8),
  noseTip: new THREE.SphereGeometry(0.011, 8, 8),
  lipArc: new THREE.TorusGeometry(0.02, 0.0045, 6, 12, Math.PI * 0.72),
  roundGlassRim: new THREE.TorusGeometry(0.024, 0.0036, 8, 20),
  glassBridge: new THREE.CylinderGeometry(0.003, 0.003, 0.018, 6),
  glassTemple: new THREE.CylinderGeometry(0.0026, 0.0026, 0.105, 6),
  aviatorLens: new THREE.SphereGeometry(0.024, 10, 8),
  hairCap: new THREE.SphereGeometry(0.11, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
  hairBack: new THREE.SphereGeometry(0.106, 16, 12),
  hairStrand: new THREE.CapsuleGeometry(0.019, 0.075, 6, 8),
  hairLock: new THREE.CapsuleGeometry(0.022, 0.11, 6, 10),
  hairBun: new THREE.SphereGeometry(0.048, 12, 10),
  ponytailMain: new THREE.CapsuleGeometry(0.03, 0.16, 6, 10),
  capCrown: new THREE.CylinderGeometry(0.108, 0.114, 0.075, 16),
  capTop: new THREE.SphereGeometry(0.109, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.45),
  capVisor: new THREE.CylinderGeometry(0.112, 0.125, 0.012, 14, 1, false, -Math.PI * 0.42, Math.PI * 0.84),
};

const M_WHITE = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
const M_PUPIL = new THREE.MeshBasicMaterial({ color: 0x0f172a });
const M_FRAME = new THREE.MeshStandardMaterial({ color: 0x1e242b, roughness: 0.25, metalness: 0.55 });
const M_OPTICAL_LENS = new THREE.MeshStandardMaterial({
  color: 0xe0f2fe,
  roughness: 0.08,
  metalness: 0.15,
  transparent: true,
  opacity: 0.28,
});
const M_SUN_LENS = new THREE.MeshStandardMaterial({
  color: 0x0f172a,
  roughness: 0.08,
  metalness: 0.85,
});

const _skinMatCache = new Map();
const _lipMatCache = new Map();
const _irisMatCache = new Map();
const _hairMatCache = new Map();
let _capMat = null;
let _badgeMat = null;

function getCachedStandardMat(cache, key, factory) {
  let m = cache.get(key);
  if (!m) {
    m = factory();
    cache.set(key, m);
  }
  return m;
}

/**
 * Creates an anatomically proportioned realistic human head (1:7.5 adult head-to-height ratio)
 * with cached materials and batched static meshes to keep draw calls minimal.
 */
export function createCharacterHead(isGirlOrRole = false, skinHex = 0xe8b998, options = {}) {
  const isFemale =
    isGirlOrRole === true ||
    isGirlOrRole === 'female' ||
    options.hairStyle === 'bob' ||
    options.hairStyle === 'bun' ||
    options.hairStyle === 'ponytail' ||
    options.hairStyle === 'female-guard';

  const skinColor = options.skinColor ?? skinHex;
  const hairStyle = options.hairStyle || (isFemale ? 'bob' : 'short-parted');
  const hairHex =
    options.hairColor ??
    (hairStyle === 'spiky-red'
      ? 0xb84a24
      : isFemale
        ? 0x2c1b13
        : 0x21150f);

  const skinMat = getCachedStandardMat(_skinMatCache, skinColor, () =>
    new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.56 })
  );
  const lipHex = isFemale ? 0xc4636e : 0xb36962;
  const lipMat = getCachedStandardMat(_lipMatCache, lipHex, () =>
    new THREE.MeshStandardMaterial({ color: lipHex, roughness: 0.45 })
  );
  const irisHex = options.irisColor ?? (isFemale ? 0x3b2416 : 0x452b18);
  const irisMat = getCachedStandardMat(_irisMatCache, irisHex, () =>
    new THREE.MeshStandardMaterial({ color: irisHex, roughness: 0.18 })
  );
  const hairMat = getCachedStandardMat(_hairMatCache, hairHex, () =>
    new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.52, metalness: 0.05 })
  );

  const headGroup = new THREE.Group();

  // 1. Neck, Cranium & Sculpted Jawline
  const neck = new THREE.Mesh(G.neck, skinMat);
  neck.position.set(0, -0.115, -0.008);
  headGroup.add(neck);

  const cranium = new THREE.Mesh(G.cranium, skinMat);
  cranium.scale.set(isFemale ? 0.9 : 0.94, 1.06, 1.0);
  headGroup.add(cranium);

  const jaw = new THREE.Mesh(G.jaw, skinMat);
  jaw.scale.set(isFemale ? 0.88 : 0.96, 0.95, 0.94);
  jaw.position.set(0, -0.044, 0.022);
  headGroup.add(jaw);

  // Subtle Natural Ears
  [-0.098, 0.098].forEach((ex) => {
    const ear = new THREE.Mesh(G.ear, skinMat);
    ear.scale.set(0.55, 1.15, 0.85);
    ear.position.set(ex, -0.008, -0.01);
    headGroup.add(ear);
  });

  // 2. Proportioned Human Eyes & Eyebrows
  [-0.032, 0.032].forEach((ex) => {
    const sclera = new THREE.Mesh(G.sclera, M_WHITE);
    sclera.scale.set(1.1, 0.88, 0.55);
    sclera.position.set(ex, 0.012, 0.09);

    const iris = new THREE.Mesh(G.iris, irisMat);
    iris.scale.set(1.0, 1.0, 0.6);
    iris.position.set(ex, 0.012, 0.094);

    const pupil = new THREE.Mesh(G.pupil, M_PUPIL);
    pupil.scale.set(1.0, 1.0, 0.65);
    pupil.position.set(ex, 0.012, 0.098);

    const glint = new THREE.Mesh(G.glint, M_WHITE);
    glint.position.set(ex + 0.004, 0.016, 0.101);

    const brow = new THREE.Mesh(G.brow, hairMat);
    brow.rotation.z = Math.PI / 2 + (ex < 0 ? 0.08 : -0.08);
    brow.position.set(ex, 0.036, 0.096);

    const lid = new THREE.Mesh(G.lid, skinMat);
    lid.rotation.z = Math.PI / 2;
    lid.position.set(ex, 0.022, 0.095);

    headGroup.add(sclera, iris, pupil, glint, brow, lid);
  });

  // 3. Sculpted Nose Bridge & Natural Mouth
  const noseBridge = new THREE.Mesh(G.noseBridge, skinMat);
  noseBridge.rotation.x = -0.32;
  noseBridge.position.set(0, -0.004, 0.103);

  const noseTip = new THREE.Mesh(G.noseTip, skinMat);
  noseTip.scale.set(0.95, 0.82, 1.1);
  noseTip.position.set(0, -0.022, 0.108);

  const lips = new THREE.Mesh(G.lipArc, lipMat);
  lips.position.set(0, -0.056, 0.092);
  lips.rotation.x = 0.2;
  lips.rotation.z = Math.PI + 0.36;
  headGroup.add(noseBridge, noseTip, lips);

  // 4. Thin Realistic Optical Glasses or Aviator Sunglasses
  if (options.glasses || hairStyle === 'spiky-red') {
    const bridge = new THREE.Mesh(G.glassBridge, M_FRAME);
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.014, 0.114);
    headGroup.add(bridge);

    [-0.033, 0.033].forEach((gx) => {
      const rim = new THREE.Mesh(G.roundGlassRim, M_FRAME);
      rim.position.set(gx, 0.012, 0.112);
      const lens = new THREE.Mesh(G.aviatorLens, M_OPTICAL_LENS);
      lens.scale.set(0.96, 0.96, 0.16);
      lens.position.set(gx, 0.012, 0.111);
      const temple = new THREE.Mesh(G.glassTemple, M_FRAME);
      temple.rotation.x = Math.PI / 2;
      temple.position.set(gx < 0 ? -0.068 : 0.068, 0.014, 0.062);
      headGroup.add(rim, lens, temple);
    });
  } else if (options.sunglasses || hairStyle === 'guard-cap') {
    const bridge = new THREE.Mesh(G.glassBridge, M_FRAME);
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.016, 0.114);
    headGroup.add(bridge);
    [-0.032, 0.032].forEach((gx) => {
      const lens = new THREE.Mesh(G.aviatorLens, M_SUN_LENS);
      lens.scale.set(1.05, 0.8, 0.28);
      lens.position.set(gx, 0.014, 0.108);
      headGroup.add(lens);
    });
  }

  // 5. Realistic Layered Hairstyles with Complete Nape & Temple Coverage
  const hairCap = new THREE.Mesh(G.hairCap, hairMat);
  hairCap.position.set(0, 0.014, -0.008);
  headGroup.add(hairCap);

  if (hairStyle === 'spiky-red') {
    // Natural layered textured auburn tousled hair (no cartoon cone spikes)
    const backFull = new THREE.Mesh(G.hairBack, hairMat);
    backFull.scale.set(0.95, 1.02, 0.78);
    backFull.position.set(0, -0.008, -0.036);
    const crownVolume = new THREE.Mesh(G.hairCap, hairMat);
    crownVolume.scale.set(1.04, 0.95, 1.04);
    crownVolume.position.set(0, 0.026, -0.005);
    headGroup.add(backFull, crownVolume);

    const strands = [
      { px: 0.0, py: 0.112, pz: 0.022, rx: -0.65, ry: 0.25, rz: 0.18, sy: 1.05 },
      { px: -0.042, py: 0.104, pz: 0.015, rx: -0.5, ry: 0.15, rz: 0.35, sy: 0.95 },
      { px: 0.044, py: 0.106, pz: 0.015, rx: -0.55, ry: -0.2, rz: -0.32, sy: 1.0 },
      { px: 0.015, py: 0.118, pz: -0.028, rx: -0.95, ry: 0.1, rz: -0.1, sy: 1.1 },
      { px: -0.055, py: 0.088, pz: -0.035, rx: -0.75, ry: 0.35, rz: 0.4, sy: 0.95 },
      { px: 0.055, py: 0.088, pz: -0.035, rx: -0.75, ry: -0.35, rz: -0.4, sy: 0.95 },
      { px: -0.088, py: 0.03, pz: 0.015, rx: 0.1, ry: 0.0, rz: 0.12, sy: 0.7 },
      { px: 0.088, py: 0.03, pz: 0.015, rx: 0.1, ry: 0.0, rz: -0.12, sy: 0.7 },
    ];
    strands.forEach((st) => {
      const sMesh = new THREE.Mesh(G.hairStrand, hairMat);
      sMesh.scale.set(1.1, st.sy, 0.9);
      sMesh.position.set(st.px, st.py, st.pz);
      sMesh.rotation.set(st.rx, st.ry, st.rz);
      headGroup.add(sMesh);
    });
  } else if (hairStyle === 'bob') {
    const backBob = new THREE.Mesh(G.hairBack, hairMat);
    backBob.scale.set(1.04, 1.2, 0.76);
    backBob.position.set(0, -0.028, -0.048);
    headGroup.add(backBob);
    [-0.094, 0.094].forEach((sx) => {
      const lock = new THREE.Mesh(G.hairLock, hairMat);
      lock.position.set(sx, -0.025, 0.015);
      lock.rotation.z = sx < 0 ? 0.1 : -0.1;
      headGroup.add(lock);
    });
  } else if (hairStyle === 'bun') {
    const backSleek = new THREE.Mesh(G.hairBack, hairMat);
    backSleek.scale.set(0.96, 0.9, 0.68);
    backSleek.position.set(0, 0.01, -0.04);
    const bun = new THREE.Mesh(G.hairBun, hairMat);
    bun.position.set(0, 0.135, -0.042);
    headGroup.add(backSleek, bun);
  } else if (hairStyle === 'ponytail' || hairStyle === 'female-guard') {
    const backSleek = new THREE.Mesh(G.hairBack, hairMat);
    backSleek.scale.set(0.96, 0.92, 0.68);
    backSleek.position.set(0, 0.01, -0.04);
    const tailTop = new THREE.Mesh(G.hairBun, hairMat);
    tailTop.scale.set(0.65, 0.65, 0.65);
    tailTop.position.set(0, 0.075, -0.11);
    const tail = new THREE.Mesh(G.ponytailMain, hairMat);
    tail.position.set(0, -0.035, -0.135);
    tail.rotation.x = 0.28;
    headGroup.add(backSleek, tailTop, tail);
  } else if (hairStyle === 'messy-fringe') {
    const backSleek = new THREE.Mesh(G.hairBack, hairMat);
    backSleek.scale.set(0.96, 0.9, 0.68);
    backSleek.position.set(0, 0.012, -0.042);
    const fringe = new THREE.Mesh(G.hairLock, hairMat);
    fringe.rotation.z = Math.PI / 2 - 0.15;
    fringe.position.set(0, 0.092, 0.075);
    headGroup.add(backSleek, fringe);
  } else if (hairStyle === 'guard-cap') {
    if (!_capMat) _capMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
    if (!_badgeMat) _badgeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.25 });
    const crown = new THREE.Mesh(G.capCrown, _capMat);
    crown.position.set(0, 0.09, 0);
    const top = new THREE.Mesh(G.capTop, _capMat);
    top.position.set(0, 0.12, 0);
    const visor = new THREE.Mesh(G.capVisor, _capMat);
    visor.position.set(0, 0.06, 0.058);
    const emblem = new THREE.Mesh(new THREE.CircleGeometry(0.02, 10), _badgeMat);
    emblem.position.set(0, 0.098, 0.112);
    headGroup.add(crown, top, visor, emblem);
  } else {
    const backSleek = new THREE.Mesh(G.hairBack, hairMat);
    backSleek.scale.set(0.95, 0.88, 0.66);
    backSleek.position.set(0, 0.012, -0.042);
    const sweep = new THREE.Mesh(G.hairLock, hairMat);
    sweep.rotation.z = Math.PI / 2 - 0.1;
    sweep.rotation.y = 0.22;
    sweep.position.set(0.012, 0.098, 0.072);
    headGroup.add(backSleek, sweep);
  }

  batchGroupStaticMeshes(headGroup, { cellSize: 200 });
  return headGroup;
}
