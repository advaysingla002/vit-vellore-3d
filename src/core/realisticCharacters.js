import * as THREE from 'three';
import { createCharacterHead } from './characterFaces.js';
import { createDenimTexture, createFabricNormalTexture, createPlaidShirtTexture } from './textures.js';

// Shared anatomically proportioned realistic human geometries (~1.76m tall, 1:7.5 head ratio)
const BODY_GEO = {
  torsoCylinder: new THREE.CylinderGeometry(0.155, 0.128, 0.48, 14),
  chestCap: new THREE.SphereGeometry(0.15, 12, 10),
  jacketPanel: new THREE.CapsuleGeometry(0.068, 0.34, 6, 10),
  collarRing: new THREE.TorusGeometry(0.068, 0.015, 6, 14),
  pelvis: new THREE.SphereGeometry(0.132, 12, 10),
  thigh: new THREE.CylinderGeometry(0.068, 0.054, 0.42, 12),
  calf: new THREE.CylinderGeometry(0.054, 0.042, 0.4, 12),
  kneeCap: new THREE.SphereGeometry(0.053, 8, 8),
  upperArm: new THREE.CylinderGeometry(0.048, 0.04, 0.28, 10),
  forearm: new THREE.CylinderGeometry(0.04, 0.032, 0.26, 10),
  shoulderCap: new THREE.SphereGeometry(0.052, 10, 8),
  handPalm: new THREE.SphereGeometry(0.038, 8, 8),
  shoeUpper: new THREE.CapsuleGeometry(0.05, 0.125, 6, 10),
  shoeSole: new THREE.CapsuleGeometry(0.054, 0.135, 4, 10),
  backpack: new THREE.CapsuleGeometry(0.115, 0.24, 6, 10),
  binder: new THREE.BoxGeometry(0.038, 0.26, 0.2),
  seatedThigh: new THREE.CylinderGeometry(0.066, 0.052, 0.36, 10),
  seatedCalf: new THREE.CylinderGeometry(0.052, 0.04, 0.38, 10),
};

const fabricNorm = createFabricNormalTexture(3, 3);
const M_BLACK_JEANS = new THREE.MeshStandardMaterial({
  map: createDenimTexture('#181c24'),
  normalMap: fabricNorm,
  normalScale: new THREE.Vector2(0.35, 0.35),
  roughness: 0.78,
});
const M_NAVY_JEANS = new THREE.MeshStandardMaterial({
  map: createDenimTexture('#1e324a'),
  normalMap: fabricNorm,
  normalScale: new THREE.Vector2(0.35, 0.35),
  roughness: 0.76,
});
const M_WHITE_SHOE = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42 });
const M_DARK_SHOE = new THREE.MeshStandardMaterial({ color: 0x262e3d, roughness: 0.52 });
const M_SOLE = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 });
const M_WHITE = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
const M_PACK = new THREE.MeshStandardMaterial({
  color: 0x334155,
  normalMap: fabricNorm,
  normalScale: new THREE.Vector2(0.3, 0.3),
  roughness: 0.74,
});
const M_BINDER = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.55 });

let _plaidRedMat = null;
function getPlaidRedMat() {
  if (!_plaidRedMat) {
    _plaidRedMat = new THREE.MeshStandardMaterial({
      map: createPlaidShirtTexture('#9e1f2c', '#1e293b', '#f8fafc'),
      normalMap: fabricNorm,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.72,
    });
  }
  return _plaidRedMat;
}

const BOY_STYLES = [
  {
    shirtHex: 0x5c3a2b,
    jacketHex: 0x22364d,
    hairStyle: 'short-parted',
    hairColor: 0x221610,
    skinHex: 0xe6b898,
    hasBackpack: true,
  },
  {
    shirtHex: 0x2f6b2f,
    hasWhiteCollar: true,
    hairStyle: 'messy-fringe',
    hairColor: 0x1d130e,
    skinHex: 0xdcae8e,
    hasBackpack: true,
  },
  {
    shirtHex: 0x4b3832,
    hairStyle: 'short-parted',
    hairColor: 0x291911,
    skinHex: 0xc99672,
    hasBackpack: false,
  },
];

const GIRL_STYLES = [
  {
    shirtHex: 0x2d7a64,
    hairStyle: 'bun',
    hairColor: 0x2b1b13,
    skinHex: 0xe8bc9e,
    hasBinder: true,
  },
  {
    shirtHex: 0x2e6f40,
    hairStyle: 'bob',
    hairColor: 0x2e1b11,
    skinHex: 0xebc2a6,
    hasBackpack: true,
  },
  {
    shirtHex: 0x1f5c3a,
    hasPlaidOvershirt: true,
    hairStyle: 'ponytail',
    hairColor: 0x3b2416,
    skinHex: 0xdab090,
    hasBinder: false,
  },
];

const _npcSkinCache = new Map();
const _npcShirtCache = new Map();
function getCachedNpcMat(cache, hex, factory) {
  let m = cache.get(hex);
  if (!m) {
    m = factory();
    cache.set(hex, m);
  }
  return m;
}

/**
 * Builds an anatomically proportioned realistic College Student (~1.76m adult height,
 * normal-mapped denim & cotton clothing, articulated leg/arm pivots grounded at y = 0).
 */
export function createCollegeStudent(isGirl = false, variant = 0, { includePivots = true } = {}) {
  const root = new THREE.Group();
  const styles = isGirl ? GIRL_STYLES : BOY_STYLES;
  const st = styles[Math.abs(variant) % styles.length];

  const skinMat = getCachedNpcMat(_npcSkinCache, st.skinHex, () =>
    new THREE.MeshStandardMaterial({ color: st.skinHex, roughness: 0.56 })
  );
  const shirtMat = getCachedNpcMat(_npcShirtCache, st.shirtHex, () =>
    new THREE.MeshStandardMaterial({
      color: st.shirtHex,
      normalMap: fabricNorm,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughness: 0.74,
    })
  );
  const pantsMat = isGirl ? M_NAVY_JEANS : M_BLACK_JEANS;
  const shoeMat = isGirl ? M_WHITE_SHOE : M_DARK_SHOE;

  // Pelvis / Hips at y = 0.88
  const pelvis = new THREE.Mesh(BODY_GEO.pelvis, pantsMat);
  pelvis.scale.set(isGirl ? 0.96 : 1.0, 0.85, 0.76);
  pelvis.position.y = 0.88;
  root.add(pelvis);

  // Tapered Athletic Torso (y = 0.94..1.42)
  const torso = new THREE.Mesh(BODY_GEO.torsoCylinder, shirtMat);
  torso.scale.set(isGirl ? 0.86 : 1.04, 1.0, isGirl ? 0.74 : 0.82);
  torso.position.y = 1.16;
  torso.castShadow = true;
  const chest = new THREE.Mesh(BODY_GEO.chestCap, shirtMat);
  chest.scale.set(isGirl ? 0.86 : 1.06, 0.72, isGirl ? 0.76 : 0.84);
  chest.position.y = 1.32;
  root.add(torso, chest);

  if (st.jacketHex || st.hasPlaidOvershirt) {
    const jacketMat = st.hasPlaidOvershirt
      ? getPlaidRedMat()
      : new THREE.MeshStandardMaterial({
          color: st.jacketHex,
          normalMap: fabricNorm,
          normalScale: new THREE.Vector2(0.32, 0.32),
          roughness: 0.74,
        });
    [-0.088, 0.088].forEach((ox) => {
      const panel = new THREE.Mesh(BODY_GEO.jacketPanel, jacketMat);
      panel.position.set(ox, 1.15, 0.015);
      panel.castShadow = true;
      root.add(panel);
    });
  }

  if (st.hasWhiteCollar) {
    const collar = new THREE.Mesh(BODY_GEO.collarRing, M_WHITE);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 1.42, 0);
    root.add(collar);
  }

  if (st.hasBackpack) {
    const pack = new THREE.Mesh(BODY_GEO.backpack, M_PACK);
    pack.scale.set(1.0, 1.0, 0.62);
    pack.position.set(0, 1.18, -0.14);
    pack.castShadow = true;
    root.add(pack);
  }

  // Anatomically Scaled Human Head (~0.23m tall centered at y = 1.62)
  const head = createCharacterHead(isGirl, st.skinHex, {
    hairStyle: st.hairStyle,
    hairColor: st.hairColor,
  });
  head.position.set(0, 1.61, 0.01);
  root.add(head);

  // Articulated Legs + Grounded Sneakers (sole at y = 0.00)
  const hipX = isGirl ? 0.082 : 0.09;
  const legPivots = [];
  [-hipX, hipX].forEach((lx) => {
    const piv = new THREE.Group();
    piv.position.set(lx, 0.88, 0);

    const thigh = new THREE.Mesh(BODY_GEO.thigh, pantsMat);
    thigh.scale.set(isGirl ? 0.92 : 1.0, 1.0, isGirl ? 0.92 : 1.0);
    thigh.position.y = -0.21;
    thigh.castShadow = true;

    const knee = new THREE.Mesh(BODY_GEO.kneeCap, pantsMat);
    knee.position.y = -0.42;

    const calf = new THREE.Mesh(BODY_GEO.calf, pantsMat);
    calf.scale.set(isGirl ? 0.92 : 1.0, 1.0, isGirl ? 0.92 : 1.0);
    calf.position.y = -0.62;
    calf.castShadow = true;

    const shoe = new THREE.Mesh(BODY_GEO.shoeUpper, shoeMat);
    shoe.rotation.x = Math.PI / 2;
    shoe.scale.set(0.95, 1.0, 0.72);
    shoe.position.set(0, -0.825, 0.042);

    const sole = new THREE.Mesh(BODY_GEO.shoeSole, M_SOLE);
    sole.rotation.x = Math.PI / 2;
    sole.scale.set(1.0, 1.02, 0.35);
    sole.position.set(0, -0.862, 0.045);

    piv.add(thigh, knee, calf, shoe, sole);
    root.add(piv);
    legPivots.push(piv);
  });

  // Articulated Arms + Tapered Forearms & Hands
  const shX = isGirl ? 0.178 : 0.205;
  const sleeveMat = st.hasPlaidOvershirt
    ? getPlaidRedMat()
    : st.jacketHex
      ? new THREE.MeshStandardMaterial({
          color: st.jacketHex,
          normalMap: fabricNorm,
          normalScale: new THREE.Vector2(0.32, 0.32),
          roughness: 0.74,
        })
      : shirtMat;

  const armPivots = [];
  [-shX, shX].forEach((ax, idx) => {
    const piv = new THREE.Group();
    piv.position.set(ax, 1.35, 0);

    const hasLongSleeve = Boolean(st.jacketHex || st.hasPlaidOvershirt);
    const shCap = new THREE.Mesh(BODY_GEO.shoulderCap, hasLongSleeve ? sleeveMat : shirtMat);
    piv.add(shCap);

    const upper = new THREE.Mesh(BODY_GEO.upperArm, hasLongSleeve ? sleeveMat : shirtMat);
    upper.scale.set(isGirl ? 0.88 : 1.0, 1.0, isGirl ? 0.88 : 1.0);
    upper.position.y = -0.14;
    upper.castShadow = true;

    const fore = new THREE.Mesh(BODY_GEO.forearm, hasLongSleeve ? sleeveMat : skinMat);
    fore.scale.set(isGirl ? 0.88 : 1.0, 1.0, isGirl ? 0.88 : 1.0);
    fore.position.y = -0.4;

    const hand = new THREE.Mesh(BODY_GEO.handPalm, skinMat);
    hand.scale.set(0.85, 1.15, 0.7);
    hand.position.y = -0.55;

    piv.add(upper, fore, hand);

    if (idx === 0 && st.hasBinder) {
      const binder = new THREE.Mesh(BODY_GEO.binder, M_BINDER);
      binder.position.set(-0.04, -0.35, 0.06);
      binder.rotation.x = 0.22;
      piv.add(binder);
    }

    root.add(piv);
    armPivots.push(piv);
  });

  if (!includePivots) return root;
  return {
    root,
    leftLeg: legPivots[0],
    rightLeg: legPivots[1],
    leftArm: armPivots[0],
    rightArm: armPivots[1],
  };
}

/**
 * Creates an anatomically proportioned sculpted seated NPC (benches, dining, cafes, boats).
 */
export function createSeatedPerson(
  isGirl = false,
  variant = 0,
  { pose = 'eating', customShirtHex = null } = {}
) {
  const styles = isGirl ? GIRL_STYLES : BOY_STYLES;
  const st = styles[Math.abs(variant) % styles.length];

  const root = new THREE.Group();
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: st.skinHex,
    roughness: 0.46,
    sheen: 0.42,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(0xffb499),
  });
  const topMat = new THREE.MeshStandardMaterial({
    color: customShirtHex ?? st.shirtHex,
    normalMap: fabricNorm,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.74,
  });
  const pantsMat = isGirl ? M_NAVY_JEANS : M_BLACK_JEANS;
  const shoeMat = isGirl ? M_WHITE_SHOE : M_DARK_SHOE;

  const hips = new THREE.Mesh(BODY_GEO.pelvis, pantsMat);
  hips.scale.set(0.94, 0.78, 0.78);
  hips.position.set(0, 0.06, 0);
  root.add(hips);

  [-0.085, 0.085].forEach((lx) => {
    const thigh = new THREE.Mesh(BODY_GEO.seatedThigh, pantsMat);
    thigh.rotation.x = Math.PI / 2;
    thigh.position.set(lx, 0.06, 0.16);
    const knee = new THREE.Mesh(BODY_GEO.kneeCap, pantsMat);
    knee.position.set(lx, 0.06, 0.33);
    const calf = new THREE.Mesh(BODY_GEO.seatedCalf, pantsMat);
    calf.position.set(lx, -0.14, 0.33);
    const shoe = new THREE.Mesh(BODY_GEO.shoeUpper, shoeMat);
    shoe.rotation.x = Math.PI / 2;
    shoe.scale.set(0.92, 0.96, 0.7);
    shoe.position.set(lx, -0.34, 0.36);
    root.add(thigh, knee, calf, shoe);
  });

  const torso = new THREE.Mesh(BODY_GEO.torsoCylinder, topMat);
  torso.scale.set(isGirl ? 0.85 : 0.98, 0.94, isGirl ? 0.74 : 0.8);
  torso.position.set(0, 0.31, 0);
  if (pose === 'leaning' || pose === 'kissing') {
    torso.rotation.x = 0.2;
  }
  root.add(torso);

  const armZ = pose === 'talking' ? 0.14 : 0.18;
  [-0.185, 0.185].forEach((ax, idx) => {
    const sh = new THREE.Mesh(BODY_GEO.shoulderCap, topMat);
    sh.position.set(ax, 0.48, 0);
    const arm = new THREE.Mesh(BODY_GEO.upperArm, topMat);
    arm.position.set(ax, 0.38, 0.04);
    arm.rotation.x = -0.35;
    const fore = new THREE.Mesh(BODY_GEO.forearm, skinMat);
    fore.rotation.x = Math.PI / 2 - (pose === 'talking' && idx === 0 ? 0.4 : 0.1);
    fore.position.set(ax, pose === 'talking' && idx === 0 ? 0.34 : 0.28, armZ);
    const hand = new THREE.Mesh(BODY_GEO.handPalm, skinMat);
    hand.position.set(ax, pose === 'talking' && idx === 0 ? 0.4 : 0.28, armZ + 0.13);
    root.add(sh, arm, fore, hand);
  });

  const head = createCharacterHead(isGirl, st.skinHex, {
    hairStyle: st.hairStyle,
    hairColor: st.hairColor,
  });
  head.position.set(0, 0.71, pose === 'leaning' || pose === 'kissing' ? 0.1 : 0.01);
  if (pose === 'leaning' || pose === 'kissing') head.rotation.x = 0.14;
  root.add(head);

  return root;
}
