import * as THREE from 'three';
import {
  createBrickPaverTexture,
  createDirtGritBumpTexture,
  createDirtGritTexture,
  createGraniteTexture,
  createGrassNormalTexture,
  createGrassTexture,
  createPlasterBumpTexture,
  createPlasterNormalTexture,
  createRoadLaneTexture,
  createSignTexture,
  createWaterNormalTexture,
  createWoodTexture,
} from '../core/textures.js';
import { createDoubleDoorGate } from '../core/doors.js';
import { createDetailedWindowBatch } from '../core/architectureHelpers.js';
import { createCricketOutfieldTexture } from '../core/sportsTextures.js';
import { createCollegeStudent, createSeatedPerson } from '../core/realisticCharacters.js';
import { addInstancedForest } from '../world/realisticTrees.js';

function createDominosTileTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 512);
  // Top Red half (1 dot)
  ctx.fillStyle = '#e31837';
  ctx.fillRect(14, 14, 228, 232);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(128, 130, 32, 0, Math.PI * 2);
  ctx.fill();
  // Bottom Blue half (2 dots)
  ctx.fillStyle = '#006491';
  ctx.fillRect(14, 266, 228, 232);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(78, 332, 30, 0, Math.PI * 2);
  ctx.arc(178, 432, 30, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

function createCorrugatedRoofTexture(baseHex = '#8c7061', grooveHex = '#654f43') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 16) {
    ctx.fillStyle = grooveHex;
    ctx.fillRect(x, 0, 5, 512);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x + 5, 0, 4, 512);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.anisotropy = 16;
  return tex;
}

function createPizzaOpenBoxTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, 256, 256);
  // Golden pizza base
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, Math.PI * 2);
  ctx.fill();
  // Melted cheese
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(128, 128, 92, 0, Math.PI * 2);
  ctx.fill();
  // Slice lines
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(128 - Math.cos(a) * 95, 128 - Math.sin(a) * 95);
    ctx.lineTo(128 + Math.cos(a) * 95, 128 + Math.sin(a) * 95);
    ctx.stroke();
  }
  // Pepperoni & veggie toppings
  const spots = [
    [92, 84, '#dc2626'], [158, 92, '#dc2626'], [115, 152, '#dc2626'],
    [166, 156, '#dc2626'], [82, 134, '#16a34a'], [138, 118, '#16a34a'],
  ];
  spots.forEach(([sx, sy, col]) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(sx, sy, 10, 0, Math.PI * 2);
    ctx.fill();
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLassiBadgeTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 512);
  // Rounded red triangle badge (matching Lassi House logo!)
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 24;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(95, 95);
  ctx.lineTo(425, 210);
  ctx.lineTo(165, 435);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.fillStyle = '#dc2626';
  ctx.font = 'bold 72px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LASSI', 240, 240);
  ctx.fillText('HOUSE', 240, 320);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

function createLassiMenuTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d');
  const panels = [
    ['#1e40af', 'MANGO LASSI', 'STRAWBERRY'],
    ['#15803d', 'COLD COFFEE', 'OREO SHAKE'],
    ['#be185d', 'FALOODA', 'DRY FRUIT'],
    ['#6d28d9', 'BELGIAN CHOC', 'KITKAT SHAKE'],
    ['#ca8a04', 'FRESH JUICE', 'ICE CREAM'],
  ];
  const pw = 1024 / panels.length;
  panels.forEach(([bg, l1, l2], idx) => {
    ctx.fillStyle = bg;
    ctx.fillRect(idx * pw + 4, 8, pw - 8, 240);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(l1, idx * pw + pw / 2, 108);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(l2, idx * pw + pw / 2, 152);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

/**
 * Builds VIT's iconic 8-Floor Silver Jubilee Tower (SJT) and its surrounding
 * East Campus map zone:
 * - Shifted slightly backside (860, -172) to create a lush small front garden
 * - Glitch-free crisp SILVER JUBILEE TOWER header frieze above Floor 7 windows
 * - 4K 2-sided Domino's pavilion with benches, picnic tables & seated diners eating pizza
 * - 4K Lassi House pavilion right beside Domino's
 * - Nescafe, SJT Annex, SJT Powerhouse, SJT Foodys, HS Foodys, Foodys & SJT Ground
 */
export function buildSilverJubileeTower(collisionManager, waterSystem = null) {
  const group = new THREE.Group();
  group.name = 'SilverJubileeTowerZone';

  // === 1. CONNECTING ROADS ===
  const dirtVergeMat = new THREE.MeshStandardMaterial({
    map: createDirtGritTexture(8, 2),
    bumpMap: createDirtGritBumpTexture(8, 2),
    bumpScale: 0.16,
    roughness: 0.94,
  });

  function addRoad(w, len, x, z, eastWest = false, rotY = null) {
    const tex = createRoadLaneTexture(Math.max(1, Math.round(len / 10)));
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, len),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86 })
    );
    mesh.rotation.order = 'YXZ';
    mesh.rotation.x = -Math.PI / 2;
    if (rotY !== null) {
      mesh.rotation.y = rotY;
    } else if (eastWest) {
      mesh.rotation.y = Math.PI / 2;
    }
    mesh.position.set(x, eastWest ? 0.0175 : 0.0195, z);
    mesh.receiveShadow = true;

    const verge = new THREE.Mesh(new THREE.PlaneGeometry(w + 2.2, len + 0.5), dirtVergeMat);
    verge.rotation.order = 'YXZ';
    verge.rotation.x = -Math.PI / 2;
    if (rotY !== null) {
      verge.rotation.y = rotY;
    } else if (eastWest) {
      verge.rotation.y = Math.PI / 2;
    }
    verge.position.set(x, 0.009, z);
    verge.receiveShadow = true;
    group.add(verge, mesh);
  }

  // Jimmy Carter Road East Extension (x: 772..1152, z = -226 past S1 & future PRP)
  addRoad(7.0, 380, 962, -226, true);
  // West SJT Road (x = 758, z = -170 to -40)
  addRoad(6.5, 134, 758, -105, false);
  // SJT South Road (z = -128, separating SJT/Annex from SJT Ground)
  addRoad(6.5, 198, 855, -128, true);
  // SJT East Road (split cleanly around the open-cut South Portal Ramp of S1 Tunnel at z: -174..-132)
  addRoad(7.0, 56, 950, -201.5, false); // Over-tunnel section from Jimmy Carter Rd (-229.5) to -173.5
  addRoad(9.4, 95, 948.5, -84.5, false); // South section (-132..-37) meeting South Portal flush
  // SJT Ground South Road (z = -40, x = 758..955)
  addRoad(6.5, 198, 855, -40, true);
  // Diagonal SJT Forecourt Access Road from NW junction toward SJT portico
  addRoad(7.5, 42, 804, -206, false, -Math.PI / 4);

  // === 2. SILVER JUBILEE TOWER (SJT) — SHIFTED BACKSIDE FOR FRONT GARDEN ===
  const sjtX = 860;
  const sjtZ = -172;
  const sjtRotY = (-3 * Math.PI) / 4; // Front (+Z local) faces NW toward front garden & Domino's/Lassi House

  const sjtRoot = new THREE.Group();
  sjtRoot.position.set(sjtX, 0, sjtZ);
  sjtRoot.rotation.y = sjtRotY;
  group.add(sjtRoot);

  const W = 58;
  const D = 48;
  const numFloors = 8;
  const floorH = 3.8;
  const totalH = numFloors * floorH; // 30.4m
  const wingDepth = 15;

  const plasterNorm = createPlasterNormalTexture(8, 3);
  const plasterBump = createPlasterBumpTexture(8, 3);

  const creamWallMat = new THREE.MeshStandardMaterial({
    color: 0xe6d7b9,
    normalMap: plasterNorm,
    normalScale: new THREE.Vector2(0.36, 0.36),
    bumpMap: plasterBump,
    bumpScale: 0.016,
    roughness: 0.78,
  });
  const lightGreyBayMat = new THREE.MeshStandardMaterial({
    color: 0xbac0c7,
    map: createGraniteTexture(4, 4),
    normalMap: plasterNorm,
    normalScale: new THREE.Vector2(0.3, 0.3),
    roughness: 0.62,
  });
  const darkCharcoalMat = new THREE.MeshStandardMaterial({
    color: 0x343941,
    roughness: 0.48,
    metalness: 0.25,
  });
  const pergolaMat = new THREE.MeshStandardMaterial({
    color: 0xd8cdb8,
    roughness: 0.65,
  });

  // Ground plinth
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(W + 1.4, 0.5, D + 1.4),
    darkCharcoalMat
  );
  plinth.position.set(0, 0.25, 0);
  plinth.receiveShadow = true;
  sjtRoot.add(plinth);

  // Build 4 courtyard wings
  const frontWing = new THREE.Mesh(new THREE.BoxGeometry(W, totalH, wingDepth), creamWallMat);
  frontWing.position.set(0, totalH / 2 + 0.5, D / 2 - wingDepth / 2);
  frontWing.castShadow = true;
  frontWing.receiveShadow = true;

  const backWing = new THREE.Mesh(new THREE.BoxGeometry(W, totalH, wingDepth), creamWallMat);
  backWing.position.set(0, totalH / 2 + 0.5, -D / 2 + wingDepth / 2);
  backWing.castShadow = true;
  backWing.receiveShadow = true;

  const sideLen = D - wingDepth * 2; // 18m
  const leftWing = new THREE.Mesh(new THREE.BoxGeometry(wingDepth, totalH, sideLen), creamWallMat);
  leftWing.position.set(-W / 2 + wingDepth / 2, totalH / 2 + 0.5, 0);
  leftWing.castShadow = true;
  leftWing.receiveShadow = true;

  const rightWing = new THREE.Mesh(new THREE.BoxGeometry(wingDepth, totalH, sideLen), creamWallMat);
  rightWing.position.set(W / 2 - wingDepth / 2, totalH / 2 + 0.5, 0);
  rightWing.castShadow = true;
  rightWing.receiveShadow = true;

  const courtFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(W - wingDepth * 2 + 1, sideLen + 1),
    new THREE.MeshStandardMaterial({ color: 0xc9c2b6, roughness: 0.85 })
  );
  courtFloor.rotation.x = -Math.PI / 2;
  courtFloor.position.set(0, 0.04, 0);
  courtFloor.receiveShadow = true;

  sjtRoot.add(frontWing, backWing, leftWing, rightWing, courtFloor);

  // Horizontal subtle floor cornice bands
  for (let f = 1; f <= numFloors; f++) {
    const bandY = 0.5 + f * floorH;
    const stripFB = new THREE.BoxGeometry(W + 0.35, 0.22, 0.28);
    const stripLR = new THREE.BoxGeometry(0.28, 0.22, D + 0.35);
    const bF = new THREE.Mesh(stripFB, pergolaMat);
    bF.position.set(0, bandY, D / 2 + 0.08);
    const bB = new THREE.Mesh(stripFB, pergolaMat);
    bB.position.set(0, bandY, -D / 2 - 0.08);
    const bL = new THREE.Mesh(stripLR, pergolaMat);
    bL.position.set(-W / 2 - 0.08, bandY, 0);
    const bR = new THREE.Mesh(stripLR, pergolaMat);
    bR.position.set(W / 2 + 0.08, bandY, 0);
    sjtRoot.add(bF, bB, bL, bR);
  }

  // Central Light-Grey Stepped Bay & Dark Charcoal Inverted-U Portal Frame
  const greyBayW = 21;
  const greyBayH = 6 * floorH;
  const greyBay = new THREE.Mesh(
    new THREE.BoxGeometry(greyBayW, greyBayH, 0.8),
    lightGreyBayMat
  );
  greyBay.position.set(0, 0.5 + greyBayH / 2, D / 2 + 0.25);
  greyBay.castShadow = true;
  greyBay.receiveShadow = true;
  sjtRoot.add(greyBay);

  const uFrameW = 11.4;
  const uFrameH = 5 * floorH;
  const uPillarW = 1.65;
  const uL = new THREE.Mesh(new THREE.BoxGeometry(uPillarW, uFrameH, 1.2), darkCharcoalMat);
  uL.position.set(-uFrameW / 2 + uPillarW / 2, 0.5 + uFrameH / 2, D / 2 + 0.55);
  const uR = new THREE.Mesh(new THREE.BoxGeometry(uPillarW, uFrameH, 1.2), darkCharcoalMat);
  uR.position.set(uFrameW / 2 - uPillarW / 2, 0.5 + uFrameH / 2, D / 2 + 0.55);
  const uTop = new THREE.Mesh(new THREE.BoxGeometry(uFrameW, 1.65, 1.25), darkCharcoalMat);
  uTop.position.set(0, 0.5 + uFrameH - 0.825, D / 2 + 0.55);
  sjtRoot.add(uL, uR, uTop);

  // Clean Solid Cream Signage Frieze Plaque on Top Floor Center (ZERO windows behind it!)
  const signBacking = new THREE.Mesh(
    new THREE.BoxGeometry(23.5, 3.3, 0.45),
    creamWallMat
  );
  signBacking.position.set(0, 0.5 + 7.5 * floorH, D / 2 + 0.2);
  sjtRoot.add(signBacking);

  const sjtSign = new THREE.Mesh(
    new THREE.PlaneGeometry(21.5, 2.5),
    new THREE.MeshBasicMaterial({
      map: createSignTexture('SILVER JUBILEE TOWER', {
        width: 2048,
        height: 256,
        bgColor: '#e6d7b9',
        textColor: '#242930',
        font: 'bold 116px Georgia, serif',
      }),
    })
  );
  sjtSign.position.set(0, 0.5 + 7.5 * floorH, D / 2 + 0.44);
  sjtRoot.add(sjtSign);

  // Detailed Window Batches (note `ry` property required by createDetailedWindowBatch!)
  const windowSpecs = [];
  for (let f = 0; f < numFloors; f++) {
    const wy = 0.5 + f * floorH + floorH * 0.52;
    for (let wx = -24; wx <= 24; wx += 4.8) {
      if (f === 0 && Math.abs(wx) < 6.5) continue; // Entrance lobby gap
      const isCentralGrey = f < 6 && Math.abs(wx) <= 10;
      const fz = D / 2 + (isCentralGrey ? 0.68 : 0.08);
      // Skip central front windows on top signage frieze floor (f === 7) so text never clips!
      if (!(f === 7 && Math.abs(wx) <= 10.5)) {
        windowSpecs.push({ x: wx, y: wy, z: fz, w: 3.1, h: 1.85, ry: 0 });
      }
      windowSpecs.push({ x: wx, y: wy, z: -D / 2 - 0.08, w: 3.1, h: 1.85, ry: Math.PI });
    }
    for (let wz = -19.2; wz <= 19.2; wz += 4.8) {
      windowSpecs.push({ x: -W / 2 - 0.08, y: wy, z: wz, w: 3.1, h: 1.85, ry: -Math.PI / 2 });
      windowSpecs.push({ x: W / 2 + 0.08, y: wy, z: wz, w: 3.1, h: 1.85, ry: Math.PI / 2 });
    }
  }
  createDetailedWindowBatch(sjtRoot, windowSpecs, '#3a3f47');

  // === 3. SIGNATURE ROOF PERGOLAS ===
  function buildRoofPergola(cx, cy, cz, pw, pd, numLouvers) {
    const pGroup = new THREE.Group();
    pGroup.position.set(cx, cy, cz);

    const frontBeam = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.35, 0.4), pergolaMat);
    frontBeam.position.set(0, 0, pd / 2);
    const backBeam = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.35, 0.4), pergolaMat);
    backBeam.position.set(0, 0, -pd / 2);
    pGroup.add(frontBeam, backBeam);

    const step = pw / numLouvers;
    for (let i = 0; i <= numLouvers; i++) {
      const lx = -pw / 2 + i * step;
      const louver = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.32, pd), pergolaMat);
      louver.position.set(lx, 0, 0);
      louver.castShadow = true;
      pGroup.add(louver);
    }
    for (let sx = -pw / 2 + 0.4; sx <= pw / 2 - 0.3; sx += pw / 3) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.2, 0.45), creamWallMat);
      col.position.set(sx, -1.1, pd / 2 - 0.2);
      pGroup.add(col);
    }
    sjtRoot.add(pGroup);
  }

  buildRoofPergola(0, totalH + 2.5, D / 2 - 1.2, 24, 5.2, 16);
  buildRoofPergola(-19.5, totalH + 1.5, D / 2 - 1.2, 14, 4.6, 10);
  buildRoofPergola(19.5, totalH + 1.5, D / 2 - 1.2, 14, 4.6, 10);
  buildRoofPergola(0, totalH + 1.5, -D / 2 + 1.2, 26, 4.4, 16);

  // === 4. MAIN ENTRANCE PORTICO ===
  const porticoW = 20;
  const porticoD = 11;
  const porticoY = 5.4;
  const porticoRoof = new THREE.Mesh(
    new THREE.BoxGeometry(porticoW, 1.35, porticoD),
    darkCharcoalMat
  );
  porticoRoof.position.set(0, porticoY, D / 2 + porticoD / 2);
  porticoRoof.castShadow = true;
  porticoRoof.receiveShadow = true;
  sjtRoot.add(porticoRoof);

  const soffit = new THREE.Mesh(
    new THREE.PlaneGeometry(porticoW - 1.6, porticoD - 1.6),
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xd97706,
      emissiveIntensity: 0.22,
      roughness: 0.6,
    })
  );
  soffit.rotation.x = Math.PI / 2;
  soffit.position.set(0, porticoY - 0.69, D / 2 + porticoD / 2);
  sjtRoot.add(soffit);

  [
    [-porticoW / 2 + 1.0, D / 2 + porticoD - 1.0],
    [porticoW / 2 - 1.0, D / 2 + porticoD - 1.0],
    [-porticoW / 2 + 1.0, D / 2 + 1.2],
    [porticoW / 2 - 1.0, D / 2 + 1.2],
  ].forEach(([px, pz]) => {
    const pillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, porticoY - 0.5, 0.95),
      darkCharcoalMat
    );
    pillar.position.set(px, (porticoY - 0.5) / 2, pz);
    pillar.castShadow = true;
    sjtRoot.add(pillar);
  });

  const doorGate = createDoubleDoorGate({
    width: 6.4,
    height: 3.6,
    frameColor: '#27272a',
    glassColor: '#1e3a5f',
  });
  doorGate.position.set(0, 0.5, D / 2 + 0.15);
  sjtRoot.add(doorGate);

  // === 5. EXPANDED FORECOURT & SMALL LANDSCAPED GARDEN IN FRONT OF SJT ===
  const driveway = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 36),
    new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.88 })
  );
  driveway.rotation.x = -Math.PI / 2;
  driveway.position.set(0, 0.025, D / 2 + 18);
  driveway.receiveShadow = true;
  sjtRoot.add(driveway);

  const brickWalkMat = new THREE.MeshStandardMaterial({
    map: createBrickPaverTexture(3, 14),
    roughness: 0.84,
  });
  const brickWalk = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.08, 36), brickWalkMat);
  brickWalk.position.set(-12.5, 0.04, D / 2 + 18);
  brickWalk.receiveShadow = true;
  sjtRoot.add(brickWalk);

  // Small Landscaped Garden Island in front of SJT (with stone curbs, lawn, pond, flowers & benches)
  const lawnMat = new THREE.MeshStandardMaterial({
    map: createGrassTexture(8, 8),
    normalMap: createGrassNormalTexture(8, 8),
    color: 0x4ca638,
    roughness: 0.9,
  });
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.72 });

  // Main Right Garden Lawn + Left Pocket Garden Bed
  const frontGardenCurb = new THREE.Mesh(new THREE.BoxGeometry(26.8, 0.24, 30.8), curbMat);
  frontGardenCurb.position.set(22.5, 0.12, D / 2 + 18);
  const frontLawn = new THREE.Mesh(new THREE.BoxGeometry(25.8, 0.28, 29.8), lawnMat);
  frontLawn.position.set(22.5, 0.14, D / 2 + 18);
  frontLawn.receiveShadow = true;
  sjtRoot.add(frontGardenCurb, frontLawn);

  // Left-side pocket flower garden beside brick walkway
  const leftGardenCurb = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.22, 22.6), curbMat);
  leftGardenCurb.position.set(-22.5, 0.11, D / 2 + 20);
  const leftGardenLawn = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.26, 21.8), lawnMat);
  leftGardenLawn.position.set(-22.5, 0.13, D / 2 + 20);
  sjtRoot.add(leftGardenCurb, leftGardenLawn);

  // Flowering shrubs & ornamental bushes across both front garden beds
  const flowerColors = [0xf43f5e, 0xfacc15, 0xa855f7, 0xf97316];
  [
    [15, D / 2 + 10], [28, D / 2 + 10], [16, D / 2 + 25], [29, D / 2 + 26],
    [-22, D / 2 + 13], [-24, D / 2 + 22], [-20, D / 2 + 28],
  ].forEach(([fx, fz], idx) => {
    const bush = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.88 })
    );
    bush.scale.set(1.2, 0.78, 1.2);
    bush.position.set(fx, 0.55, fz);
    const bloom = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 8, 6),
      new THREE.MeshStandardMaterial({ color: flowerColors[idx % flowerColors.length], roughness: 0.7 })
    );
    bloom.position.set(fx + 0.25, 0.95, fz);
    sjtRoot.add(bush, bloom);
  });

  // Curved Brick Garden Footpath & Stone Benches in Front Garden
  const gardenPath = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 24), brickWalkMat);
  gardenPath.position.set(12.2, 0.29, D / 2 + 18);
  sjtRoot.add(gardenPath);

  const woodMat = new THREE.MeshStandardMaterial({ map: createWoodTexture(2, 1), roughness: 0.68 });
  [D / 2 + 12, D / 2 + 23].forEach((bz) => {
    const bSeat = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 0.65), woodMat);
    bSeat.position.set(14.5, 0.62, bz);
    bSeat.rotation.y = Math.PI / 2;
    const bLeg1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.4, 0.55), darkCharcoalMat);
    bLeg1.position.set(14.5, 0.38, bz - 0.9);
    const bLeg2 = bLeg1.clone();
    bLeg2.position.z = bz + 0.9;
    sjtRoot.add(bSeat, bLeg1, bLeg2);
  });

  // Shallow Reflecting Pond on Front Garden Lawn
  const pondRim = new THREE.Mesh(
    new THREE.RingGeometry(4.0, 4.6, 28),
    curbMat
  );
  pondRim.rotation.x = -Math.PI / 2;
  pondRim.scale.set(1.35, 0.72, 1);
  pondRim.position.set(23.5, 0.3, D / 2 + 18);
  sjtRoot.add(pondRim);

  const pondWater = new THREE.Mesh(
    new THREE.CircleGeometry(4.0, 28),
    new THREE.MeshPhysicalMaterial({
      color: 0x2dd4bf,
      normalMap: createWaterNormalTexture(),
      roughness: 0.08,
      metalness: 0.15,
      transparent: true,
      opacity: 0.8,
    })
  );
  pondWater.rotation.x = -Math.PI / 2;
  pondWater.scale.set(1.35, 0.72, 1);
  pondWater.position.set(23.5, 0.31, D / 2 + 18);
  sjtRoot.add(pondWater);

  // Granite VIT Silver Jubilee Monument Plinth
  const plinthBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.6, 1.4), curbMat);
  plinthBase.position.set(13.5, 0.5, D / 2 + 29);
  const plinthSlab = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 0.5), darkCharcoalMat);
  plinthSlab.position.set(13.5, 1.9, D / 2 + 29);
  const plinthSign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.25, 1.6),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['VIT', 'SILVER JUBILEE', 'TOWER'], {
        width: 256,
        height: 320,
        bgColor: '#27272a',
        textColor: '#f8fafc',
        font: 'bold 34px Georgia, serif',
      }),
    })
  );
  plinthSign.position.set(13.5, 1.9, D / 2 + 29.27);
  sjtRoot.add(plinthBase, plinthSlab, plinthSign);

  // Large Black LED Digital Display Board
  const ledPole = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.2, 0.65), darkCharcoalMat);
  ledPole.position.set(-16, 1.1, D / 2 + 29);
  const ledBoard = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 3.8, 0.35),
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.35, metalness: 0.4 })
  );
  ledBoard.position.set(-16, 4.1, D / 2 + 29);
  ledBoard.castShadow = true;
  sjtRoot.add(ledPole, ledBoard);

  // Blue-and-White Floor Directory Sign
  const dirSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 2.6, 0.16),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['SJT FLOOR GUIDE', 'F1-F6: CLASSROOMS', 'F7-F8: CSE LABS'], {
        width: 256,
        height: 384,
        bgColor: '#1e3a8a',
        textColor: '#ffffff',
        font: 'bold 24px sans-serif',
      }),
    })
  );
  dirSign.position.set(31, 1.4, D / 2 + 28);
  sjtRoot.add(dirSign);

  // Rotated-Footprint AABB Collision Boxes for SJT
  const cosR = Math.cos(sjtRotY);
  const sinR = Math.sin(sjtRotY);
  function addSjtLocalCollider(lx, lz, w, d, label) {
    const boxSize = Math.min(w, d) * 0.92;
    const steps = Math.max(1, Math.round(Math.max(w, d) / boxSize));
    const alongX = w >= d;
    for (let i = 0; i < steps; i++) {
      const offset = -Math.max(w, d) / 2 + (i + 0.5) * (Math.max(w, d) / steps);
      const sx = lx + (alongX ? offset : 0);
      const sz = lz + (alongX ? 0 : offset);
      const swx = sjtX + sx * cosR + sz * sinR;
      const swz = sjtZ - sx * sinR + sz * cosR;
      collisionManager.addCenteredBox(swx, totalH / 2, swz, boxSize, totalH, boxSize, 'exterior', label);
    }
  }
  addSjtLocalCollider(0, D / 2 - wingDepth / 2, W, wingDepth, 'SJT Front Wing');
  addSjtLocalCollider(0, -D / 2 + wingDepth / 2, W, wingDepth, 'SJT Back Wing');
  addSjtLocalCollider(-W / 2 + wingDepth / 2, 0, wingDepth, sideLen, 'SJT Left Wing');
  addSjtLocalCollider(W / 2 - wingDepth / 2, 0, wingDepth, sideLen, 'SJT Right Wing');

  const triggerLocalZ = D / 2 + 2.6;
  const returnLocalZ = D / 2 + 5.8;
  const triggerPos = new THREE.Vector3(
    sjtX + triggerLocalZ * sinR,
    0,
    sjtZ + triggerLocalZ * cosR
  );
  const returnSpawn = new THREE.Vector3(
    sjtX + returnLocalZ * sinR,
    0,
    sjtZ + returnLocalZ * cosR
  );

  // === 6. 4K 2-SIDED DOMINO'S PAVILION WITH BENCHES & PEOPLE EATING ===
  const dominosPos = { x: 785, z: -204, ry: (5 * Math.PI) / 4 };
  _buildDominosPavilion(group, collisionManager, dominosPos.x, dominosPos.z, dominosPos.ry);

  // === 7. 4K LASSI HOUSE RIGHT BESIDE DOMINO'S ===
  const lassiPos = { x: 794, z: -214.2, ry: (7 * Math.PI) / 6 };
  _buildLassiHouse(group, collisionManager, lassiPos.x, lassiPos.z, lassiPos.ry);

  // === 7b. 4K NESCAFÉ 2-SIDED CORNER KIOSK (Near SJT Garden & Domino's) ===
  const nescafePos = { x: 770, z: -214.5, ry: (5 * Math.PI) / 4 };
  _buildNescafeKiosk(group, collisionManager, nescafePos.x, nescafePos.z, nescafePos.ry);

  // === 8. OTHER MAP SURROUNDINGS ===
  function addKiosk(x, z, w, h, d, wallHex, roofHex, signLines, signBg, signText, rotY = 0) {
    const kGroup = new THREE.Group();
    kGroup.position.set(x, 0, z);
    kGroup.rotation.y = rotY;

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.75 })
    );
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.8, 0.35, d + 0.8),
      new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.55 })
    );
    roof.position.y = h + 0.175;
    roof.castShadow = true;

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.min(w * 0.85, 6.2), 1.05),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(signLines, {
          width: 512,
          height: 128,
          bgColor: signBg,
          textColor: signText,
          font: 'bold 40px sans-serif',
        }),
      })
    );
    sign.position.set(0, h - 0.65, d / 2 + 0.04);

    kGroup.add(body, roof, sign);
    group.add(kGroup);
    collisionManager.addCenteredBox(x, h / 2, z, w, h, d, 'exterior', Array.isArray(signLines) ? signLines[0] : signLines);
  }

  // Open 4K VIT Cycle Stand (no enclosed shop walls!) + Neighboring Campus Shop & Parcel Pickup Point
  _buildOpenCycleStand(group, collisionManager, 796, -236.5);
  addKiosk(835, -236, 8.0, 3.2, 5.5, 0xfef3c7, 0xb45309, ['CAMPUS SHOP'], '#92400e', '#ffffff', 0);
  addKiosk(878, -236, 10.0, 3.4, 5.5, 0xe0f2fe, 0x0369a1, ['PARCEL PICKUP', 'POINT'], '#0369a1', '#ffffff', 0);

  // SJT Powerhouse (SW of SJT)
  addKiosk(772, -148, 14, 5.2, 12, 0xcbd5e1, 0x475569, ['SJT POWERHOUSE'], '#334155', '#f8fafc', 0);

  // SJT Annex (3-Story Academic Building SW of SJT, beside Powerhouse)
  const annexW = 24;
  const annexH = 11.4;
  const annexD = 14;
  const annexX = 796;
  const annexZ = -148;
  const annexBody = new THREE.Mesh(new THREE.BoxGeometry(annexW, annexH, annexD), creamWallMat);
  annexBody.position.set(annexX, annexH / 2, annexZ);
  annexBody.castShadow = true;
  annexBody.receiveShadow = true;
  const annexRoof = new THREE.Mesh(
    new THREE.BoxGeometry(annexW + 0.6, 0.4, annexD + 0.6),
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.7 })
  );
  annexRoof.position.set(annexX, annexH + 0.2, annexZ);
  const annexSign = new THREE.Mesh(
    new THREE.PlaneGeometry(8.0, 1.4),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['SJT ANNEX', 'ACADEMIC BLOCK'], {
        width: 512,
        height: 128,
        bgColor: '#78350f',
        textColor: '#fef3c7',
        font: 'bold 36px Georgia, serif',
      }),
    })
  );
  annexSign.position.set(annexX, annexH - 1.2, annexZ + annexD / 2 + 0.05);
  group.add(annexBody, annexRoof, annexSign);
  collisionManager.addCenteredBox(annexX, annexH / 2, annexZ, annexW, annexH, annexD, 'exterior', 'SJT Annex');
  const annexWinSpecs = [];
  for (let fy = 2.0; fy <= 9.6; fy += 3.6) {
    for (let wx = -9; wx <= 9; wx += 4.5) {
      annexWinSpecs.push({ x: annexX + wx, y: fy, z: annexZ + annexD / 2 + 0.04, w: 2.6, h: 1.5, ry: 0 });
      annexWinSpecs.push({ x: annexX + wx, y: fy, z: annexZ - annexD / 2 - 0.04, w: 2.6, h: 1.5, ry: Math.PI });
    }
  }
  createDetailedWindowBatch(group, annexWinSpecs, '#78350f');

  // SJT Foodys, HS Foodys & Foodys (East of SJT)
  addKiosk(920, -162, 11.0, 4.0, 7.0, 0xfee2e2, 0xb91c1c, ['SJT FOODYS'], '#b91c1c', '#ffffff', -Math.PI / 4);
  addKiosk(936, -148, 8.5, 3.6, 6.0, 0xe0e7ff, 0x4338ca, ['HS FOODYS'], '#4338ca', '#ffffff', 0);
  addKiosk(918, -94, 24.0, 5.2, 18.0, 0xfef2f2, 0x991b1b, ['FOODYS', 'EAST CAMPUS'], '#991b1b', '#ffffff', 0);

  // === 9. SJT GROUND ===
  const groundX = 834;
  const groundZ = -84;
  const groundW = 136;
  const groundD = 70;

  const groundTurf = new THREE.Mesh(
    new THREE.PlaneGeometry(groundW, groundD),
    new THREE.MeshStandardMaterial({
      map: createCricketOutfieldTexture(),
      roughness: 0.9,
    })
  );
  groundTurf.rotation.x = -Math.PI / 2;
  groundTurf.position.set(groundX, 0.03, groundZ);
  groundTurf.receiveShadow = true;
  group.add(groundTurf);

  const trackBorder = new THREE.Mesh(
    new THREE.PlaneGeometry(groundW + 8, groundD + 8),
    brickWalkMat
  );
  trackBorder.rotation.x = -Math.PI / 2;
  trackBorder.position.set(groundX, 0.015, groundZ);
  trackBorder.receiveShadow = true;
  group.add(trackBorder);

  const pitchStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 3.4),
    new THREE.MeshStandardMaterial({ color: 0xd6c49f, roughness: 0.92 })
  );
  pitchStrip.rotation.x = -Math.PI / 2;
  pitchStrip.position.set(groundX, 0.04, groundZ);
  group.add(pitchStrip);

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.4 });
  const lampHeadMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 0.6,
  });
  [
    [groundX - groundW / 2 - 2, groundZ - groundD / 2 - 2],
    [groundX + groundW / 2 + 2, groundZ - groundD / 2 - 2],
    [groundX - groundW / 2 - 2, groundZ + groundD / 2 + 2],
    [groundX + groundW / 2 + 2, groundZ + groundD / 2 + 2],
  ].forEach(([px, pz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 18, 8), poleMat);
    pole.position.set(px, 9, pz);
    const head = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.0, 0.8), lampHeadMat);
    head.position.set(px, 18.2, pz);
    head.lookAt(groundX, 0, groundZ);
    group.add(pole, head);
    collisionManager.addCenteredBox(px, 9, pz, 0.8, 18, 0.8, 'exterior', 'SJT Ground Floodlight');
  });

  // === 10. LUSH CAMPUS TREES ===
  const treePlacements = [
    { x: 812, z: -196, scale: 1.05 },
    { x: 822, z: -214, scale: 0.95 },
    { x: 852, z: -216, scale: 1.1 },
    { x: 882, z: -216, scale: 1.0 },
    { x: 904, z: -182, scale: 1.05 },
    { x: 838, z: -138, scale: 1.0 },
    { x: 874, z: -138, scale: 1.05 },
    { x: 766, z: -175, scale: 0.95 },
    { x: 766, z: -120, scale: 1.0 },
    { x: 766, z: -55, scale: 1.05 },
    { x: 938, z: -120, scale: 1.0 },
    { x: 938, z: -55, scale: 1.05 },
  ];
  addInstancedForest(group, collisionManager, treePlacements, {
    addCollider: true,
    label: 'SJT Campus Tree',
  });

  return {
    group,
    sjtTrigger: {
      id: 'sjt-enter',
      position: triggerPos,
      radius: 4.5,
      label: 'Enter Silver Jubilee Tower (SJT — 8 Floors)',
      targetInterior: 'silverJubileeTower',
      returnSpawn,
    },
    landmarks: [
      { name: 'SJT (Silver Jubilee Tower)', x: sjtX, z: sjtZ, w: W, d: D, color: '#d99b66', rotation: sjtRotY },
      { name: 'SJT Ground', x: groundX, z: groundZ, w: groundW, d: groundD, color: '#22c55e' },
      { name: 'SJT Annex', x: annexX, z: annexZ, w: annexW, d: annexD, color: '#c27858' },
      { name: 'SJT Foodys', x: 920, z: -162, w: 12, d: 8, color: '#dc2626' },
      { name: "Domino's", x: dominosPos.x, z: dominosPos.z, w: 11, d: 9, color: '#006491' },
      { name: 'Lassi House', x: lassiPos.x, z: lassiPos.z, w: 9, d: 7, color: '#dc2626' },
      { name: 'Nescafé', x: nescafePos.x, z: nescafePos.z, w: 8, d: 7, color: '#18181b' },
    ],
  };
}

/**
 * Builds the 4K 2-Sided Domino's Pizza Pavilion matching VIT's real Domino's outlet:
 * - Reddish-brown tiled outdoor plaza floor
 * - Corrugated hipped roof with overhanging eaves and maroon fascia trim
 * - 2-sided open serving counters (+Z and -X sides) with backlit menus & staff
 * - Dual roof-eave Domino's logo tiles & bilingual signage + maroon brick corner walls
 * - Twin stainless "Use Me" dustbins & Pepsi/Domino's standee
 * - Perimeter brick ledge benches + outdoor eating benches with people eating Domino's pizza!
 */
function _buildDominosPavilion(parent, collisionManager, x, z, ry) {
  const dom = new THREE.Group();
  dom.position.set(x, 0, z);
  dom.rotation.y = ry;

  const w = 9.2;
  const d = 7.4;
  const h = 3.35;

  const plazaFloorMat = new THREE.MeshStandardMaterial({
    map: createBrickPaverTexture(6, 5),
    color: 0x9c5548,
    roughness: 0.78,
  });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xeae5db, roughness: 0.72 });
  const maroonBrickMat = new THREE.MeshStandardMaterial({ color: 0x6b1d1d, roughness: 0.78 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.75 });
  const roofMat = new THREE.MeshStandardMaterial({
    map: createCorrugatedRoofTexture('#8c7061', '#654f43'),
    roughness: 0.65,
    metalness: 0.18,
  });
  const fasciaMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.55 });
  const domTileMat = new THREE.MeshBasicMaterial({ map: createDominosTileTexture() });
  const pizzaTex = createPizzaOpenBoxTexture();
  const woodMat = new THREE.MeshStandardMaterial({ map: createWoodTexture(2, 1), roughness: 0.65 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.5, metalness: 0.4 });

  // Outdoor Tiled Plaza Base
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(16.5, 0.08, 14.5), plazaFloorMat);
  plaza.position.set(-0.6, 0.04, 1.2);
  plaza.receiveShadow = true;
  dom.add(plaza);

  // Dark interior kitchen core & glowing menu screens
  const kitchenFloor = new THREE.Mesh(
    new THREE.BoxGeometry(w - 0.5, 0.14, d - 0.5),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 })
  );
  kitchenFloor.position.set(0, 0.1, 0);
  dom.add(kitchenFloor);

  // Back (+Z opposite = -Z) and Right (+X) Enclosed Walls (leaving Front +Z and Left -X open for 2-sided service!)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.3), creamMat);
  backWall.position.set(0, h / 2 + 0.08, -d / 2 + 0.15);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, h, d), creamMat);
  rightWall.position.set(w / 2 - 0.15, h / 2 + 0.08, 0);

  // Maroon Accent Cladding on Front-Right Corner Wall (matching Photo 2!)
  const frontMaroonCorner = new THREE.Mesh(new THREE.BoxGeometry(3.4, h, 0.36), maroonBrickMat);
  frontMaroonCorner.position.set(w / 2 - 1.7, h / 2 + 0.08, d / 2 - 0.18);
  const frontWhitePier = new THREE.Mesh(new THREE.BoxGeometry(0.85, h, 0.4), creamMat);
  frontWhitePier.position.set(0.85, h / 2 + 0.08, d / 2 - 0.2);

  // Tilted Domino's emblem on maroon corner wall
  const wallLogo = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.44, 0.08), domTileMat);
  wallLogo.position.set(w / 2 - 1.7, 1.95, d / 2 + 0.04);
  wallLogo.rotation.z = -Math.PI / 4;

  // Front (+Z) Open Serving Counter (left half of front face)
  const frontCounter = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.05, 0.65), creamMat);
  frontCounter.position.set(-1.9, 0.6, d / 2 - 0.35);
  const frontTop = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.1, 0.82), steelMat);
  frontTop.position.set(-1.9, 1.15, d / 2 - 0.35);

  // Left (-X) Second Open Serving Counter / Entry Window (2-sided entry/service!)
  const leftCornerPier = new THREE.Mesh(new THREE.BoxGeometry(0.8, h, 1.2), creamMat);
  leftCornerPier.position.set(-w / 2 + 0.4, h / 2 + 0.08, d / 2 - 0.6);
  const leftCounter = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.05, 4.8), creamMat);
  leftCounter.position.set(-w / 2 + 0.35, 0.6, -0.6);
  const leftTop = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.1, 5.0), steelMat);
  leftTop.position.set(-w / 2 + 0.35, 1.15, -0.6);

  dom.add(
    backWall, rightWall, frontMaroonCorner, frontWhitePier, wallLogo,
    frontCounter, frontTop, leftCornerPier, leftCounter, leftTop
  );

  // Inside Backlit Menu Boards & Domino's Staff
  const menuMat = new THREE.MeshBasicMaterial({
    map: createSignTexture(["DOMINO'S MENU", 'MARGHERITA • PEPPY PANEER • GARLIC BREAD'], {
      width: 512, height: 128, bgColor: '#0f172a', textColor: '#f8fafc', font: 'bold 22px sans-serif',
    }),
  });
  const menu1 = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.9), menuMat);
  menu1.position.set(-1.5, 2.25, -0.4);
  const menu2 = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.9), menuMat);
  menu2.position.set(-1.8, 2.25, -0.4);
  menu2.rotation.y = Math.PI / 2;
  dom.add(menu1, menu2);

  const staff1 = createCollegeStudent(false, 2, { includePivots: false });
  staff1.position.set(-1.9, 0.12, d / 2 - 1.35);
  const staff2 = createCollegeStudent(true, 1, { includePivots: false });
  staff2.position.set(-w / 2 + 1.35, 0.12, -0.6);
  staff2.rotation.y = -Math.PI / 2;
  dom.add(staff1, staff2);

  // Corrugated Hipped/Pyramidal Roof with Wide Overhanging Eaves & Maroon Fascia
  const roofH = 2.05;
  const hipRoof = new THREE.Mesh(new THREE.ConeGeometry(7.9, roofH, 4), roofMat);
  hipRoof.position.set(0, h + roofH / 2 + 0.08, 0);
  hipRoof.rotation.y = Math.PI / 4;
  hipRoof.scale.set(1.12, 1.0, 0.94);
  hipRoof.castShadow = true;

  const eaveFascia = new THREE.Mesh(new THREE.BoxGeometry(w + 2.4, 0.24, d + 2.4), fasciaMat);
  eaveFascia.position.set(0, h + 0.08, 0);
  dom.add(hipRoof, eaveFascia);

  // Dual Eave Signboards + Tilted Domino Tiles on BOTH Open Sides (+Z and -X)
  const domSignFront = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 0.95),
    new THREE.MeshBasicMaterial({
      map: createSignTexture("Domino's", {
        width: 512, height: 128, bgColor: '#006491', textColor: '#ffffff', font: 'bold 68px sans-serif',
      }),
    })
  );
  domSignFront.position.set(-0.4, h + 0.45, d / 2 + 1.24);
  const domTileFront = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.3, 0.1), domTileMat);
  domTileFront.position.set(-3.1, h + 0.48, d / 2 + 1.25);
  domTileFront.rotation.z = -Math.PI / 4;

  const domSignLeft = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 0.95),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(["Domino's", 'PIZZA'], {
        width: 512, height: 128, bgColor: '#e31837', textColor: '#ffffff', font: 'bold 46px sans-serif',
      }),
    })
  );
  domSignLeft.position.set(-w / 2 - 1.24, h + 0.45, -0.4);
  domSignLeft.rotation.y = -Math.PI / 2;
  const domTileLeft = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.3, 0.65), domTileMat);
  domTileLeft.position.set(-w / 2 - 1.25, h + 0.48, 2.2);
  domTileLeft.rotation.x = Math.PI / 4;
  dom.add(domSignFront, domTileFront, domSignLeft, domTileLeft);

  // Twin Stainless-Steel "Use Me" Dustbins & Pepsi Standee (matching Photo 2!)
  [1.7, 2.55].forEach((bx) => {
    const bin = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.15, 0.65), steelMat);
    bin.position.set(bx, 0.65, d / 2 + 0.35);
    bin.castShadow = true;
    dom.add(bin);
  });

  const standee = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 1.75, 0.12),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(["Domino's", 'PEPSI', 'VIT CAMPUS'], {
        width: 256, height: 384, bgColor: '#b91c1c', textColor: '#ffffff', font: 'bold 34px sans-serif',
      }),
    })
  );
  standee.position.set(-0.2, 0.96, d / 2 + 1.45);
  dom.add(standee);

  // Built-in Brick Ledge Bench on Left Side (-X) + 4 Outdoor Eating Benches & Tables on Plaza
  const ledgeBench = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.48, 4.4), maroonBrickMat);
  ledgeBench.position.set(-w / 2 - 1.4, 0.32, 0.2);
  dom.add(ledgeBench);

  // Helper to spawn a wooden/steel picnic table + 2 benches + seated diners + Domino's pizza boxes & Pepsi!
  function addEatingBenchSet(bx, bz, rotY = 0, diners = []) {
    const set = new THREE.Group();
    set.position.set(bx, 0.08, bz);
    set.rotation.y = rotY;

    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.92), woodMat);
    tableTop.position.set(0, 0.74, 0);
    tableTop.castShadow = true;
    const tLeg1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.72, 0.78), darkMetalMat);
    tLeg1.position.set(-0.75, 0.36, 0);
    const tLeg2 = tLeg1.clone();
    tLeg2.position.x = 0.75;

    [-0.78, 0.78].forEach((sz) => {
      const benchTop = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.07, 0.38), woodMat);
      benchTop.position.set(0, 0.44, sz);
      const bLeg1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.32), darkMetalMat);
      bLeg1.position.set(-0.72, 0.21, sz);
      const bLeg2 = bLeg1.clone();
      bLeg2.position.x = 0.72;
      set.add(benchTop, bLeg1, bLeg2);
    });
    set.add(tableTop, tLeg1, tLeg2);

    // Open Domino's Pizza Box + Closed Box + Pepsi Bottles on Table!
    const openBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.04, 0.42),
      new THREE.MeshBasicMaterial({ map: pizzaTex })
    );
    openBox.position.set(-0.32, 0.8, 0.05);
    const closedBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.06, 0.4),
      new THREE.MeshBasicMaterial({ map: createDominosTileTexture() })
    );
    closedBox.position.set(0.35, 0.81, -0.08);
    set.add(openBox, closedBox);

    [-0.1, 0.55].forEach((px) => {
      const bottle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.05, 0.22, 8),
        new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.25 })
      );
      bottle.position.set(px, 0.89, 0.22);
      set.add(bottle);
    });

    // Seated Students Eating Domino's on the Benches!
    diners.forEach((dCfg) => {
      const person = createSeatedPerson(dCfg.girl, dCfg.variant, { pose: 'eating' });
      person.position.set(dCfg.dx, 0.04, dCfg.side * 0.78);
      person.rotation.y = dCfg.side > 0 ? Math.PI : 0;
      set.add(person);
    });

    dom.add(set);
  }

  addEatingBenchSet(-2.8, d / 2 + 4.0, 0, [
    { girl: false, variant: 0, dx: -0.45, side: 1 },
    { girl: true, variant: 1, dx: 0.45, side: -1 },
  ]);
  addEatingBenchSet(2.6, d / 2 + 4.0, 0, [
    { girl: true, variant: 0, dx: -0.35, side: 1 },
    { girl: false, variant: 3, dx: 0.4, side: 1 },
  ]);
  addEatingBenchSet(-w / 2 - 4.2, -1.2, Math.PI / 2, [
    { girl: false, variant: 1, dx: -0.4, side: -1 },
    { girl: true, variant: 2, dx: 0.4, side: 1 },
  ]);
  addEatingBenchSet(-w / 2 - 4.2, 2.8, Math.PI / 2, [
    { girl: true, variant: 3, dx: 0, side: 1 },
  ]);

  // Seated students on the built-in brick ledge bench too
  const ledgeSitter1 = createSeatedPerson(false, 4, { pose: 'eating' });
  ledgeSitter1.position.set(-w / 2 - 1.4, 0.14, -0.6);
  ledgeSitter1.rotation.y = -Math.PI / 2;
  const ledgeSitter2 = createSeatedPerson(true, 4, { pose: 'eating' });
  ledgeSitter2.position.set(-w / 2 - 1.4, 0.14, 0.9);
  ledgeSitter2.rotation.y = -Math.PI / 2;
  dom.add(ledgeSitter1, ledgeSitter2);

  parent.add(dom);
  collisionManager.addCenteredBox(x, h / 2, z, w, h, d, 'exterior', "Domino's Pizza");
}

/**
 * Builds the 4K Lassi House pavilion right beside Domino's, faithful to Photo 4:
 * - Steel-post corrugated roof canopy + red-carpet entry mat
 * - Bright white kiosk body with iconic red rounded-triangle "LASSI HOUSE" emblem
 * - 5 colorful backlit menu panels inside + 3 rounded-triangle food medallions below counter
 * - Vendor inside + outdoor bench seating
 */
function _buildLassiHouse(parent, collisionManager, x, z, ry) {
  const lh = new THREE.Group();
  lh.position.set(x, 0, z);
  lh.rotation.y = ry;

  const w = 6.8;
  const d = 4.8;
  const h = 3.5;

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.6 });
  const roofMat = new THREE.MeshStandardMaterial({
    map: createCorrugatedRoofTexture('#94a3b8', '#64748b'),
    roughness: 0.45,
    metalness: 0.4,
  });
  const carpetMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.88 });

  // Paved apron + Red Carpet Entrance Mat (Photo 4)
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(9.5, 0.08, 9.2),
    new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.78 })
  );
  apron.position.set(0, 0.04, 1.4);
  apron.receiveShadow = true;
  const redCarpet = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.09, 4.4), carpetMat);
  redCarpet.position.set(0, 0.05, d / 2 + 2.2);
  lh.add(apron, redCarpet);

  // Kiosk White Back, Left, Right, Lower Front & Upper Front Fascia
  const backW = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.25), whiteMat);
  backW.position.set(0, h / 2 + 0.08, -d / 2 + 0.125);
  const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.25, h, d), whiteMat);
  leftW.position.set(-w / 2 + 0.125, h / 2 + 0.08, 0);
  const rightW = leftW.clone();
  rightW.position.x = w / 2 - 0.125;
  const lowerFront = new THREE.Mesh(new THREE.BoxGeometry(w, 1.15, 0.25), whiteMat);
  lowerFront.position.set(0, 0.65, d / 2 - 0.125);
  const upperFront = new THREE.Mesh(new THREE.BoxGeometry(w, 1.05, 0.25), whiteMat);
  upperFront.position.set(0, h - 0.44, d / 2 - 0.125);
  lh.add(backW, leftW, rightW, lowerFront, upperFront);

  // Iconic Red Rounded-Triangle LASSI HOUSE Logo Badge on Upper White Fascia
  const badge = new THREE.Mesh(
    new THREE.PlaneGeometry(1.55, 1.55),
    new THREE.MeshBasicMaterial({ map: createLassiBadgeTexture() })
  );
  badge.position.set(0, h - 0.35, d / 2 + 0.03);
  lh.add(badge);

  // 3 Rounded-Triangle Food Medallions across the Lower White Counter Front
  [-1.9, 0, 1.9].forEach((mx) => {
    const med = new THREE.Mesh(
      new THREE.CircleGeometry(0.42, 3),
      new THREE.MeshBasicMaterial({ color: 0xb91c1c })
    );
    med.position.set(mx, 0.65, d / 2 + 0.02);
    med.rotation.z = -Math.PI / 6;
    const inner = new THREE.Mesh(
      new THREE.CircleGeometry(0.32, 3),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    inner.position.set(mx, 0.65, d / 2 + 0.03);
    inner.rotation.z = -Math.PI / 6;
    lh.add(med, inner);
  });

  // 5 Colorful Backlit Menu Panels inside serving window
  const menuPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(w - 1.2, 0.95),
    new THREE.MeshBasicMaterial({ map: createLassiMenuTexture() })
  );
  menuPanel.position.set(0, 2.2, d / 2 - 1.35);
  lh.add(menuPanel);

  // Serving Counter Shelf + Staff Member
  const counterShelf = new THREE.Mesh(
    new THREE.BoxGeometry(w - 0.8, 0.12, 0.65),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 })
  );
  counterShelf.position.set(0, 1.22, d / 2 + 0.1);
  const staff = createCollegeStudent(false, 3, { includePivots: false });
  staff.position.set(0, 0.08, d / 2 - 1.0);
  lh.add(counterShelf, staff);

  // Steel-Post Corrugated Metal Canopy Roof (extending forward over entrance)
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(w + 1.6, 0.22, d + 3.4), roofMat);
  canopy.position.set(0, h + 0.35, 1.1);
  canopy.rotation.x = 0.06;
  canopy.castShadow = true;
  lh.add(canopy);

  [-w / 2 - 0.5, w / 2 + 0.5].forEach((px) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, h + 0.35, 0.18), darkSteelMat);
    post.position.set(px, (h + 0.35) / 2, d / 2 + 2.4);
    post.castShadow = true;
    lh.add(post);
  });

  parent.add(lh);
  collisionManager.addCenteredBox(x, h / 2, z, w, h, d, 'exterior', 'Lassi House');
}

/**
 * Builds the 4K 2-Sided Nescafé Corner Kiosk near SJT Garden & Domino's,
 * faithful to the real VIT Nescafé photos:
 * - Reddish-terracotta plinth base & landscaped hedge shrubs
 * - Matte charcoal-black 2-sided corner kiosk with cream central menu pillar
 * - Dual pitched black gable roofs with NESCAFÉ branding + iconic red rooftop swoosh fin
 * - Flat white-underside overhanging canopy on slim black steel pipe posts
 * - Red-rimmed circular coffee medallions on lower counter walls, espresso machines,
 *   barista inside, blue-shirt customer at counter & red cylindrical dustbin
 */
function _buildNescafeKiosk(parent, collisionManager, x, z, ry) {
  const nes = new THREE.Group();
  nes.position.set(x, 0, z);
  nes.rotation.y = ry;

  const w = 5.8;
  const d = 5.2;
  const h = 3.1;

  const blackMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.65 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf1ede4, roughness: 0.68 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const plinthMat = new THREE.MeshStandardMaterial({
    map: createBrickPaverTexture(4, 4),
    color: 0xb45345,
    roughness: 0.8,
  });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.35, metalness: 0.7 });
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x3b842e, roughness: 0.88 });

  // Reddish-terracotta Plinth Base & Concrete Surround
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 0.06, 9.6),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.82 })
  );
  apron.position.set(-0.3, 0.03, 0.3);
  apron.receiveShadow = true;

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, 0.16, d + 1.4), plinthMat);
  plinth.position.set(0, 0.08, 0);
  plinth.receiveShadow = true;
  nes.add(apron, plinth);

  // Back (-Z) and Right (+X) Enclosed Charcoal-Black Walls
  const backW = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.24), blackMat);
  backW.position.set(0, h / 2 + 0.16, -d / 2 + 0.12);
  backW.castShadow = true;
  const rightW = new THREE.Mesh(new THREE.BoxGeometry(0.24, h, d), blackMat);
  rightW.position.set(w / 2 - 0.12, h / 2 + 0.16, 0);
  rightW.castShadow = true;

  // Large Side Feature Poster on Right Wall (matching Photo 2!)
  const sidePoster = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.9),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['NESCAFÉ', 'RED MUG', 'EXPERIENCE'], {
        width: 512, height: 384, bgColor: '#27272a', textColor: '#fca5a5', font: 'bold 42px sans-serif',
      }),
    })
  );
  sidePoster.position.set(w / 2 + 0.02, 1.8, 0);
  sidePoster.rotation.y = Math.PI / 2;

  // Central Cream Corner Pillar at Front-Left (-w/2, +d/2) where the two open counters meet!
  const cornerPillar = new THREE.Mesh(new THREE.BoxGeometry(1.15, h, 1.15), creamMat);
  cornerPillar.position.set(-w / 2 + 0.58, h / 2 + 0.16, d / 2 - 0.58);

  // Two Vertical Black Menu Boards on the Central Cream Pillar (Photo 3)
  const nesMenuMat = new THREE.MeshBasicMaterial({
    map: createSignTexture(['NESCAFÉ', 'CAPPUCCINO', 'COLD COFFEE', 'MAGGI'], {
      width: 256, height: 512, bgColor: '#18181b', textColor: '#f8fafc', font: 'bold 28px sans-serif',
    }),
  });
  const menuFront = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.35), nesMenuMat);
  menuFront.position.set(-w / 2 + 0.58, 2.05, d / 2 + 0.02);
  const menuLeft = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.35), nesMenuMat);
  menuLeft.position.set(-w / 2 - 0.02, 2.05, d / 2 - 0.58);
  menuLeft.rotation.y = -Math.PI / 2;

  // Two Open Serving Counters: Front (+Z) & Left (-X)
  const frontCounterWall = new THREE.Mesh(new THREE.BoxGeometry(w - 1.15, 1.08, 0.24), blackMat);
  frontCounterWall.position.set(0.57, 0.7, d / 2 - 0.12);
  const frontCounterTop = new THREE.Mesh(new THREE.BoxGeometry(w - 1.0, 0.09, 0.52), whiteMat);
  frontCounterTop.position.set(0.57, 1.28, d / 2 + 0.02);

  const leftCounterWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.08, d - 1.15), blackMat);
  leftCounterWall.position.set(-w / 2 + 0.12, 0.7, -0.57);
  const leftCounterTop = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.09, d - 1.0), whiteMat);
  leftCounterTop.position.set(-w / 2 - 0.02, 1.28, -0.57);

  nes.add(
    backW, rightW, sidePoster, cornerPillar, menuFront, menuLeft,
    frontCounterWall, frontCounterTop, leftCounterWall, leftCounterTop
  );

  // Red-Rimmed Circular Coffee Medallions along BOTH Lower Counter Walls (Photo 2 & 3)
  [
    [-0.5, 0.7, d / 2 + 0.02, 0],
    [1.3, 0.7, d / 2 + 0.02, 0],
    [-w / 2 - 0.02, 0.7, -1.6, -Math.PI / 2],
    [-w / 2 - 0.02, 0.7, 0.2, -Math.PI / 2],
  ].forEach(([mx, my, mz, mry]) => {
    const ring = new THREE.Mesh(new THREE.CircleGeometry(0.36, 18), redMat);
    ring.position.set(mx, my, mz);
    ring.rotation.y = mry;
    const inner = new THREE.Mesh(
      new THREE.CircleGeometry(0.29, 18),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.4 })
    );
    inner.position.set(
      mx + (mry === 0 ? 0 : -0.01),
      my,
      mz + (mry === 0 ? 0.01 : 0)
    );
    inner.rotation.y = mry;
    nes.add(ring, inner);
  });

  // Flat White-Underside Canopy Overhang + Slim Black Steel Corner Posts
  const canopyW = w + 2.4;
  const canopyD = d + 2.4;
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(canopyW, 0.14, canopyD), whiteMat);
  canopy.position.set(-0.6, h + 0.12, 0.6);
  canopy.castShadow = true;
  nes.add(canopy);

  [
    [-w / 2 - 1.55, d / 2 + 1.55],
    [w / 2 + 0.4, d / 2 + 1.55],
    [-w / 2 - 1.55, -d / 2 - 0.4],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, h + 0.12, 8), steelMat);
    post.position.set(px, (h + 0.12) / 2, pz);
    post.castShadow = true;
    nes.add(post);
  });

  // Dual Pitched Black Gable Roofs with Crisp White NESCAFÉ Signage + Iconic Red Roof Swoosh Fin
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-w / 2 - 0.4, 0);
  gableShape.lineTo(w / 2 + 0.4, 0);
  gableShape.lineTo(0, 1.35);
  gableShape.closePath();

  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: d + 0.8, bevelEnabled: false });
  const gableRoof = new THREE.Mesh(gableGeo, blackMat);
  gableRoof.position.set(0, h + 0.18, -d / 2 - 0.4);
  gableRoof.castShadow = true;
  nes.add(gableRoof);

  const nesSignTex = createSignTexture('NESCAFÉ', {
    width: 512, height: 128, bgColor: '#18181b', textColor: '#ffffff', font: 'bold 76px sans-serif',
  });
  const frontGableSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 0.72),
    new THREE.MeshBasicMaterial({ map: nesSignTex })
  );
  frontGableSign.position.set(0, h + 0.72, d / 2 + 0.44);
  nes.add(frontGableSign);

  // Iconic Red Curved Coffee-Aroma Fin rising from the roof peak!
  const redFin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 1.1), redMat);
  redFin.position.set(0, h + 1.95, 0.4);
  redFin.rotation.x = -0.25;
  nes.add(redFin);

  // Inside Espresso Machine, Barista & Standing Customer at Counter (Photo 3)
  const espresso = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.72, 0.55), steelMat);
  espresso.position.set(1.2, 1.65, 0.2);
  const barista = createCollegeStudent(false, 4, { includePivots: false });
  barista.position.set(0.4, 0.16, d / 2 - 1.1);
  const customer = createCollegeStudent(false, 1, { includePivots: false });
  customer.position.set(-w / 2 - 0.65, 0.08, -0.5);
  customer.rotation.y = Math.PI / 2;
  nes.add(espresso, barista, customer);

  // Red Cylindrical Nescafé Dustbin & Garden Shrubs beside Plinth
  const redBin = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.82, 12), redMat);
  redBin.position.set(w / 2 + 1.0, 0.45, d / 2 - 0.3);
  const binLid = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), redMat);
  binLid.position.set(w / 2 + 1.0, 0.86, d / 2 - 0.3);
  nes.add(redBin, binLid);

  [
    [w / 2 + 1.2, -1.2],
    [w / 2 + 1.2, 0.8],
    [1.6, d / 2 + 1.4],
  ].forEach(([bx, bz]) => {
    const shrub = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), bushMat);
    shrub.scale.set(1.15, 0.75, 1.15);
    shrub.position.set(bx, 0.38, bz);
    nes.add(shrub);
  });

  parent.add(nes);
  collisionManager.addCenteredBox(x, h / 2, z, w, h, d, 'exterior', 'Nescafé Kiosk');
}

function createCorrugatedSheetTexture(repeatX = 10, repeatY = 2) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  for (let x = 0; x < 512; x += 32) {
    const g = ctx.createLinearGradient(x, 0, x + 32, 0);
    g.addColorStop(0.0, '#1f292b');
    g.addColorStop(0.35, '#3b4a4e');
    g.addColorStop(0.55, '#4b5c60');
    g.addColorStop(0.85, '#253134');
    g.addColorStop(1.0, '#1f292b');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 32, 512);
  }
  ctx.fillStyle = 'rgba(20, 26, 28, 0.28)';
  for (let y = 0; y < 512; y += 128) {
    ctx.fillRect(0, y, 512, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 16;
  return tex;
}

function _createSharedBicycleGeos() {
  return {
    tireGeo: new THREE.TorusGeometry(0.33, 0.029, 10, 24),
    rimGeo: new THREE.TorusGeometry(0.285, 0.013, 8, 24),
    hubGeo: new THREE.CylinderGeometry(0.025, 0.025, 0.08, 8),
    spokeGeo: new THREE.CylinderGeometry(0.004, 0.004, 0.56, 4),
    reflectorGeo: new THREE.BoxGeometry(0.024, 0.065, 0.014),
    fenderGeo: new THREE.TorusGeometry(0.36, 0.024, 6, 16, Math.PI * 0.72),
    tubeGeo: new THREE.CylinderGeometry(0.018, 0.018, 1, 8),
    forkLegGeo: new THREE.CylinderGeometry(0.014, 0.012, 0.44, 6),
    barGeo: new THREE.CylinderGeometry(0.013, 0.013, 0.54, 6),
    gripGeo: new THREE.CylinderGeometry(0.018, 0.018, 0.11, 8),
    seatGeo: new THREE.BoxGeometry(0.14, 0.06, 0.25),
    seatTrimGeo: new THREE.BoxGeometry(0.144, 0.024, 0.11),
    pouchGeo: new THREE.BoxGeometry(0.12, 0.13, 0.06),
    tailLightGeo: new THREE.BoxGeometry(0.045, 0.045, 0.025),
    sprocketGeo: new THREE.CylinderGeometry(0.095, 0.095, 0.014, 14),
    pedalArmGeo: new THREE.BoxGeometry(0.016, 0.14, 0.02),
    pedalPadGeo: new THREE.BoxGeometry(0.085, 0.024, 0.07),
    kickstandGeo: new THREE.CylinderGeometry(0.008, 0.006, 0.38, 6),
    carrierTopGeo: new THREE.BoxGeometry(0.14, 0.018, 0.36),
    carrierStayGeo: new THREE.CylinderGeometry(0.008, 0.008, 0.38, 6),
    basketGeo: new THREE.BoxGeometry(0.24, 0.16, 0.18),
  };
}

function _connectTube(mesh, p1, p2) {
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = dir.length();
  mesh.scale.set(1, len, 1);
  mesh.position.copy(p1).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
}

function _createDetailedBicycle(geos, mats, frameMat, opts = {}) {
  const {
    hasCarrier = false,
    hasPouch = false,
    hasBasket = false,
    steerAngle = 0,
    isVitYellow = false,
  } = opts;

  const bike = new THREE.Group();
  const frontZ = 0.54;
  const rearZ = -0.52;
  const wheelY = 0.34;

  const addWheel = (parent, zPos, isFront) => {
    const wg = new THREE.Group();
    wg.position.set(0, wheelY, zPos);

    const tire = new THREE.Mesh(geos.tireGeo, mats.tireMat);
    tire.rotation.y = Math.PI / 2;
    tire.castShadow = true;

    const rim = new THREE.Mesh(geos.rimGeo, mats.alloyMat);
    rim.rotation.y = Math.PI / 2;

    const hub = new THREE.Mesh(geos.hubGeo, mats.alloyMat);
    hub.rotation.z = Math.PI / 2;

    wg.add(tire, rim, hub);
    for (let s = 0; s < 6; s++) {
      const spoke = new THREE.Mesh(geos.spokeGeo, mats.steelMat);
      spoke.rotation.x = (s / 6) * Math.PI;
      wg.add(spoke);
    }

    const refl = new THREE.Mesh(geos.reflectorGeo, mats.amberMat);
    refl.position.set(0, 0.16, isFront ? 0.03 : -0.03);
    wg.add(refl);

    const fender = new THREE.Mesh(geos.fenderGeo, mats.fenderMat);
    fender.rotation.y = Math.PI / 2;
    fender.rotation.z = Math.PI * 0.14;
    wg.add(fender);

    parent.add(wg);
  };

  addWheel(bike, rearZ, false);

  // Steerable front fork + front wheel + handlebar assembly
  const frontPivot = new THREE.Group();
  frontPivot.position.set(0, 0, frontZ);
  frontPivot.rotation.y = steerAngle;
  addWheel(frontPivot, 0, true);

  for (const fx of [-0.048, 0.048]) {
    const fork = new THREE.Mesh(geos.forkLegGeo, frameMat);
    fork.position.set(fx, 0.56, -0.03);
    fork.rotation.x = -0.22;
    frontPivot.add(fork);
  }
  const stem = new THREE.Mesh(geos.forkLegGeo, mats.steelMat);
  stem.scale.set(0.85, 0.6, 0.85);
  stem.position.set(0, 0.86, -0.07);
  stem.rotation.x = -0.18;
  const bar = new THREE.Mesh(geos.barGeo, mats.darkMetalMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 0.96, -0.08);
  frontPivot.add(stem, bar);

  for (const gx of [-0.23, 0.23]) {
    const grip = new THREE.Mesh(geos.gripGeo, mats.tireMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(gx, 0.96, -0.08);
    frontPivot.add(grip);
  }
  if (hasBasket) {
    const basket = new THREE.Mesh(geos.basketGeo, mats.darkMetalMat);
    basket.position.set(0, 0.83, 0.09);
    frontPivot.add(basket);
  }
  bike.add(frontPivot);

  // Diamond / Charger frame geometry
  const pBB = new THREE.Vector3(0, 0.34, -0.06);
  const pSeatTop = new THREE.Vector3(0, 0.77, -0.22);
  const pHeadTop = new THREE.Vector3(0, 0.82, frontZ - 0.12);
  const pHeadBot = new THREE.Vector3(0, 0.70, frontZ - 0.08);

  const framePairs = [
    [pBB, pSeatTop],
    [pSeatTop, pHeadTop],
    [pBB, pHeadBot],
    [pHeadBot, pHeadTop],
  ];
  framePairs.forEach(([a, b]) => {
    const seg = new THREE.Mesh(geos.tubeGeo, frameMat);
    _connectTube(seg, a, b);
    seg.castShadow = true;
    bike.add(seg);
  });

  for (const sx of [-0.045, 0.045]) {
    const chainStay = new THREE.Mesh(geos.tubeGeo, frameMat);
    chainStay.scale.set(0.7, 1, 0.7);
    _connectTube(chainStay, new THREE.Vector3(sx * 0.45, 0.34, -0.06), new THREE.Vector3(sx, 0.34, rearZ));
    const seatStay = new THREE.Mesh(geos.tubeGeo, frameMat);
    seatStay.scale.set(0.68, 1, 0.68);
    _connectTube(seatStay, new THREE.Vector3(sx * 0.4, 0.73, -0.20), new THREE.Vector3(sx, 0.34, rearZ));
    bike.add(chainStay, seatStay);
  }

  // Seatpost + cushioned saddle + VIT blue trim/pouch + red rear reflector
  const seatPost = new THREE.Mesh(geos.tubeGeo, mats.alloyMat);
  seatPost.scale.set(0.75, 1, 0.75);
  _connectTube(seatPost, pSeatTop, new THREE.Vector3(0, 0.90, -0.26));
  const saddle = new THREE.Mesh(geos.seatGeo, mats.tireMat);
  saddle.position.set(0, 0.91, -0.26);
  const tailLight = new THREE.Mesh(geos.tailLightGeo, mats.redReflectMat);
  tailLight.position.set(0, 0.87, -0.39);
  bike.add(seatPost, saddle, tailLight);

  if (isVitYellow) {
    const blueTrim = new THREE.Mesh(geos.seatTrimGeo, mats.vitCyanMat);
    blueTrim.position.set(0, 0.92, -0.31);
    bike.add(blueTrim);
  }
  if (hasPouch) {
    const pouch = new THREE.Mesh(geos.pouchGeo, mats.pouchMat);
    pouch.position.set(0, 0.82, -0.14);
    pouch.rotation.x = 0.24;
    bike.add(pouch);
  }

  // Drivetrain crankset + pedals + kickstand
  const sprocket = new THREE.Mesh(geos.sprocketGeo, mats.darkMetalMat);
  sprocket.rotation.z = Math.PI / 2;
  sprocket.position.set(0.045, 0.34, -0.06);
  bike.add(sprocket);

  for (const [sideX, signY] of [
    [-0.07, -1],
    [0.07, 1],
  ]) {
    const arm = new THREE.Mesh(geos.pedalArmGeo, mats.alloyMat);
    arm.position.set(sideX, 0.34 + signY * 0.065, -0.06);
    const pad = new THREE.Mesh(geos.pedalPadGeo, mats.tireMat);
    pad.position.set(sideX + Math.sign(sideX) * 0.035, 0.34 + signY * 0.13, -0.06);
    bike.add(arm, pad);
  }

  const kickstand = new THREE.Mesh(geos.kickstandGeo, mats.darkMetalMat);
  kickstand.position.set(-0.11, 0.19, rearZ + 0.06);
  kickstand.rotation.z = 0.36;
  bike.add(kickstand);

  // Rear heavy luggage carrier (Charger commuter look)
  if (hasCarrier) {
    const deck = new THREE.Mesh(geos.carrierTopGeo, frameMat);
    deck.position.set(0, 0.72, rearZ + 0.02);
    bike.add(deck);
    for (const sx of [-0.06, 0.06]) {
      const cStay = new THREE.Mesh(geos.carrierStayGeo, frameMat);
      cStay.position.set(sx, 0.53, rearZ);
      bike.add(cStay);
    }
  }

  return bike;
}

function _buildOpenCycleStand(group, collisionManager, cx, cz) {
  const stand = new THREE.Group();
  stand.position.set(cx, 0, cz);

  const standW = 18.8;
  const standD = 7.6;

  const concretePaverMat = new THREE.MeshStandardMaterial({
    map: createGraniteTexture(7, 3),
    bumpMap: createDirtGritBumpTexture(6, 3),
    bumpScale: 0.025,
    color: 0xb6bcc2,
    roughness: 0.88,
  });
  const trussSteelMat = new THREE.MeshStandardMaterial({
    color: 0x3b444b,
    metalness: 0.65,
    roughness: 0.42,
  });
  const roofSheetMat = new THREE.MeshStandardMaterial({
    map: createCorrugatedSheetTexture(12, 2),
    metalness: 0.48,
    roughness: 0.48,
    side: THREE.DoubleSide,
  });
  const galvanizedMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.78,
    roughness: 0.28,
  });
  const yellowLineMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 });
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
  const ledTubeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xf8fafc),
    emissiveIntensity: 1.65,
    roughness: 0.2,
  });

  // 1. Open-air Paved Floor Platform & Smooth Curb Ramp facing Jimmy Carter Road (+Z)
  const pad = new THREE.Mesh(new THREE.BoxGeometry(standW, 0.08, standD), concretePaverMat);
  pad.position.set(0, 0.04, 0);
  pad.receiveShadow = true;
  stand.add(pad);

  const roadApron = new THREE.Mesh(new THREE.BoxGeometry(standW, 0.04, 2.7), concretePaverMat);
  roadApron.position.set(0, 0.02, standD / 2 + 1.3);
  roadApron.receiveShadow = true;
  stand.add(roadApron);

  // Yellow parking bay lines
  for (const lz of [standD / 2 - 0.15, -standD / 2 + 0.15]) {
    const yStrip = new THREE.Mesh(new THREE.BoxGeometry(standW - 0.6, 0.015, 0.12), yellowLineMat);
    yStrip.position.set(0, 0.088, lz);
    stand.add(yStrip);
  }
  const centerAisleStrip = new THREE.Mesh(new THREE.BoxGeometry(standW - 1.2, 0.015, 0.10), yellowLineMat);
  centerAisleStrip.position.set(0, 0.088, -0.05);
  stand.add(centerAisleStrip);

  // 2. Open Steel Truss Columns & Sloped Corrugated Roof (zero solid shop walls!)
  const trussXs = [-8.4, -4.2, 0, 4.2, 8.4];
  const backZ = -2.95;
  const midZ = -0.35;
  const postHeightBack = 2.88;
  const roofPitch = 0.095; // slopes upward toward front (+Z) matching Image 1 overhang

  const trussTubeGeo = new THREE.BoxGeometry(0.085, postHeightBack, 0.085);
  const plinthGeo = new THREE.BoxGeometry(0.42, 0.24, 0.68);
  const crossRungGeo = new THREE.BoxGeometry(0.05, 0.05, 0.44);
  const diagGeo = new THREE.BoxGeometry(0.045, 0.045, 0.62);

  trussXs.forEach((tx) => {
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.set(tx, 0.14, backZ);
    plinth.castShadow = true;
    stand.add(plinth);

    // Welded dual-post steel lattice truss column (matches left foreground of reference photo 1)
    for (const pzOff of [-0.20, 0.20]) {
      const col = new THREE.Mesh(trussTubeGeo, trussSteelMat);
      col.position.set(tx, postHeightBack / 2 + 0.08, backZ + pzOff);
      col.castShadow = true;
      stand.add(col);
    }
    for (let h = 0.65; h <= postHeightBack - 0.15; h += 0.56) {
      const rung = new THREE.Mesh(crossRungGeo, trussSteelMat);
      rung.position.set(tx, h, backZ);
      const brace = new THREE.Mesh(diagGeo, trussSteelMat);
      brace.position.set(tx, h + 0.26, backZ);
      brace.rotation.x = 0.72;
      stand.add(rung, brace);
    }

    // Center support stanchions (slim steel pipe columns leaving aisles wide open!)
    const midColH = postHeightBack + (midZ - backZ) * roofPitch + 0.05;
    const midCol = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, midColH, 10), trussSteelMat);
    midCol.position.set(tx, midColH / 2 + 0.06, midZ);
    midCol.castShadow = true;
    stand.add(midCol);

    // Cantilevered steel truss rafter spanning front-to-back
    const rafterLen = 8.4;
    const rafterMidZ = 0.3;
    const rafterMidY = postHeightBack + (rafterMidZ - backZ) * roofPitch + 0.12;
    const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, rafterLen), trussSteelMat);
    rafter.position.set(tx, rafterMidY, rafterMidZ);
    rafter.rotation.x = -roofPitch;
    rafter.castShadow = true;
    stand.add(rafter);

    // Angled knee strut under front cantilever
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, 1.55), trussSteelMat);
    strut.position.set(tx, midColH - 0.25, midZ + 0.68);
    strut.rotation.x = -0.58;
    stand.add(strut);

    if (collisionManager) {
      collisionManager.addCenteredBox(cx + tx, 1.4, cz + backZ, 0.42, 2.8, 0.68, 'exterior', 'Cycle Stand Truss Column');
      collisionManager.addCenteredBox(cx + tx, 1.4, cz + midZ, 0.22, 2.8, 0.22, 'exterior', 'Cycle Stand Post');
    }
  });

  // Longitudinal steel purlins under the corrugated metal sheet
  const roofW = standW + 0.8;
  const roofD = 8.7;
  const roofCenterZ = 0.3;
  const roofCenterY = postHeightBack + (roofCenterZ - backZ) * roofPitch + 0.22;

  [-3.2, -1.7, -0.2, 1.3, 2.8, 4.1].forEach((pz) => {
    const purlin = new THREE.Mesh(new THREE.BoxGeometry(roofW - 0.2, 0.075, 0.075), trussSteelMat);
    purlin.position.set(0, roofCenterY - 0.06 - (pz - roofCenterZ) * roofPitch, pz);
    stand.add(purlin);
  });

  // Corrugated Dark Metal Sheet Roof + Front/Back Gutter Trim & Downspouts
  const roofSheet = new THREE.Mesh(new THREE.BoxGeometry(roofW, 0.065, roofD), roofSheetMat);
  roofSheet.position.set(0, roofCenterY + 0.02, roofCenterZ);
  roofSheet.rotation.x = -roofPitch;
  roofSheet.castShadow = true;
  roofSheet.receiveShadow = true;
  stand.add(roofSheet);

  const frontFascia = new THREE.Mesh(new THREE.BoxGeometry(roofW + 0.08, 0.16, 0.09), trussSteelMat);
  frontFascia.position.set(0, roofCenterY + roofD * 0.5 * roofPitch, roofCenterZ + roofD / 2);
  const backGutter = new THREE.Mesh(new THREE.BoxGeometry(roofW + 0.08, 0.14, 0.16), trussSteelMat);
  backGutter.position.set(0, roofCenterY - roofD * 0.5 * roofPitch - 0.03, roofCenterZ - roofD / 2);
  stand.add(frontFascia, backGutter);

  // Under-roof hanging LED tube lights & subtle lighting
  [-5.5, 0, 5.5].forEach((lx) => {
    const fixture = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.12), ledTubeMat);
    fixture.position.set(lx, roofCenterY - 0.16, 1.35);
    stand.add(fixture);
  });
  const shedLight = new THREE.PointLight(0xfffbeb, 1.25, 20, 1.6);
  shedLight.position.set(0, 2.9, 1.2);
  stand.add(shedLight);

  // Hanging Front Steel Signboard below roof beam (matches VIT open cycle stand look)
  const standSignTex = createSignTexture(['VIT CYCLE STAND', 'CAMPUS BICYCLE PARKING & RENT'], {
    width: 1024,
    height: 160,
    bgColor: '#0f2544',
    textColor: '#f8fafc',
    font: 'bold 42px sans-serif',
    borderColor: '#facc15',
  });
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.85, 0.08),
    [
      trussSteelMat, trussSteelMat, trussSteelMat, trussSteelMat,
      new THREE.MeshBasicMaterial({ map: standSignTex }),
      new THREE.MeshBasicMaterial({ map: standSignTex }),
    ]
  );
  signBoard.position.set(0, roofCenterY + roofD * 0.5 * roofPitch - 0.52, roofCenterZ + roofD / 2 - 0.35);
  for (const hx of [-2.4, 2.4]) {
    const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.52, 6), galvanizedMat);
    hanger.position.set(hx, signBoard.position.y + 0.36, signBoard.position.z);
    stand.add(hanger);
  }
  stand.add(signBoard);

  // Rear low pipe safety guardrail along back edge (keeps stand open-air, NOT a wall!)
  const rearGuard = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, standW - 0.8, 8), galvanizedMat);
  rearGuard.rotation.z = Math.PI / 2;
  rearGuard.position.set(0, 0.72, backZ - 0.35);
  stand.add(rearGuard);

  // 3. Compact Open-Front Corner Attendant Desk + Floor Air Pump (back-left corner under roof)
  const boothX = -7.6;
  const boothZ = -2.25;
  const deskBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.96, 1.05),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 })
  );
  deskBase.position.set(boothX, 0.56, boothZ);
  deskBase.castShadow = true;
  const deskTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, 0.08, 1.15),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.58 })
  );
  deskTop.position.set(boothX, 1.06, boothZ);
  const ledger = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.04, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 })
  );
  ledger.position.set(boothX + 0.18, 1.12, boothZ + 0.14);

  // Red vertical bicycle floor air pump + hose right beside attendant desk
  const pumpBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.18), trussSteelMat);
  pumpBase.position.set(boothX + 1.12, 0.1, boothZ + 0.25);
  const pumpCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.58, 8),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 })
  );
  pumpCyl.position.set(boothX + 1.12, 0.41, boothZ + 0.25);
  const pumpHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.24, 6), trussSteelMat);
  pumpHandle.rotation.z = Math.PI / 2;
  pumpHandle.position.set(boothX + 1.12, 0.71, boothZ + 0.25);
  stand.add(deskBase, deskTop, ledger, pumpBase, pumpCyl, pumpHandle);

  if (collisionManager) {
    collisionManager.addCenteredBox(cx + boothX, 0.65, cz + boothZ, 1.65, 1.2, 1.18, 'exterior', 'Cycle Stand Attendant Desk');
  }

  // 4. Two Steel Bicycle Wheel-Slot Racks + Heavy Chain Locks + 22 Detailed 4K Bicycles
  const geos = _createSharedBicycleGeos();
  const mats = {
    tireMat: new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.88 }),
    alloyMat: new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.82, roughness: 0.25 }),
    steelMat: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 }),
    darkMetalMat: new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.65, roughness: 0.42 }),
    fenderMat: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.52 }),
    amberMat: new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: new THREE.Color(0x92400e), emissiveIntensity: 0.35 }),
    redReflectMat: new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: new THREE.Color(0x991b1b), emissiveIntensity: 0.4 }),
    vitCyanMat: new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.5 }),
    pouchMat: new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.75 }),
  };

  const paintMats = {
    yellow: new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.35, roughness: 0.34 }),
    red: new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.4, roughness: 0.32 }),
    blue: new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.4, roughness: 0.32 }),
    black: new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.42, roughness: 0.36 }),
    green: new THREE.MeshStandardMaterial({ color: 0x15803d, metalness: 0.38, roughness: 0.35 }),
    orange: new THREE.MeshStandardMaterial({ color: 0xea580c, metalness: 0.38, roughness: 0.34 }),
  };

  const buildWheelRack = (rx, rz, rackWidth, slotSpacing) => {
    const railGeo = new THREE.CylinderGeometry(0.022, 0.022, rackWidth, 8);
    for (const roff of [-0.22, 0.22]) {
      const rail = new THREE.Mesh(railGeo, galvanizedMat);
      rail.rotation.z = Math.PI / 2;
      rail.position.set(rx, 0.11, rz + roff);
      stand.add(rail);
    }
    const loopGeo = new THREE.TorusGeometry(0.24, 0.018, 6, 12, Math.PI);
    for (let sx = rx - rackWidth / 2 + 0.35; sx <= rx + rackWidth / 2 - 0.25; sx += slotSpacing) {
      const hoop = new THREE.Mesh(loopGeo, galvanizedMat);
      hoop.position.set(sx, 0.11, rz);
      hoop.rotation.y = Math.PI / 2;
      stand.add(hoop);
    }
  };

  // Front Row: 11 iconic Yellow VIT Campus Cycles locked along tubular rack (Image 3 look!)
  const frontRowZ = 2.05;
  buildWheelRack(0.3, frontRowZ - 0.36, 14.2, 1.25);
  const chainCableMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.8 });
  const chainCable = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 13.4, 8), chainCableMat);
  chainCable.rotation.z = Math.PI / 2;
  chainCable.position.set(0.3, 0.56, frontRowZ + 0.08);
  stand.add(chainCable);

  for (let i = 0; i < 11; i++) {
    const bx = -6.0 + i * 1.24;
    const isVit = true;
    const bike = _createDetailedBicycle(geos, mats, paintMats.yellow, {
      isVitYellow: isVit,
      hasPouch: i % 2 === 0,
      hasCarrier: false,
      hasBasket: i % 4 === 1,
      steerAngle: ((i % 3) - 1) * 0.14,
    });
    bike.position.set(bx, 0.08, frontRowZ);
    bike.rotation.y = Math.PI * (0.94 + (i % 4) * 0.035);
    bike.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.04;
    stand.add(bike);
  }

  // Rear Row: 9 Charger Red, Cobalt Blue, Matte Black, Green & Orange cycles (Image 1 look!)
  const rearRowZ = -1.65;
  buildWheelRack(1.3, rearRowZ - 0.32, 12.0, 1.35);
  const rearPalette = ['red', 'black', 'blue', 'red', 'green', 'yellow', 'orange', 'black', 'blue'];
  rearPalette.forEach((key, idx) => {
    const bx = -4.2 + idx * 1.38;
    const bike = _createDetailedBicycle(geos, mats, paintMats[key], {
      isVitYellow: key === 'yellow',
      hasCarrier: key === 'red' || idx % 2 === 0,
      hasPouch: idx % 3 === 0,
      hasBasket: idx === 2 || idx === 6,
      steerAngle: ((idx % 3) - 1) * 0.18,
    });
    bike.position.set(bx, 0.08, rearRowZ);
    bike.rotation.y = Math.PI * (0.96 + (idx % 3) * 0.03);
    bike.rotation.z = (idx % 2 === 0 ? -1 : 1) * 0.035;
    stand.add(bike);
  });

  // 2 Additional Cycles parked casually near the open East entrance & 2 students picking up bikes!
  [
    { x: 8.15, z: 2.35, color: 'red', ry: -0.52, carrier: true },
    { x: 8.65, z: 1.05, color: 'yellow', ry: -1.15, carrier: false },
  ].forEach((b) => {
    const extraBike = _createDetailedBicycle(geos, mats, paintMats[b.color], {
      isVitYellow: b.color === 'yellow',
      hasCarrier: b.carrier,
      hasPouch: true,
      steerAngle: 0.22,
    });
    extraBike.position.set(b.x, 0.08, b.z);
    extraBike.rotation.y = b.ry;
    extraBike.rotation.z = 0.05;
    stand.add(extraBike);
  });

  const riderA = createCollegeStudent(false, 2, { includePivots: false });
  riderA.position.set(7.45, 0.08, 2.65);
  riderA.rotation.y = 0.7;
  const studentB = createCollegeStudent(true, 4, { includePivots: false });
  studentB.position.set(-5.8, 0.08, 3.25);
  studentB.rotation.y = 0.25;
  stand.add(riderA, studentB);

  // Low walk-around colliders for the two bicycle rack rows (center walking aisle stays wide open!)
  if (collisionManager) {
    collisionManager.addCenteredBox(cx + 0.3, 0.55, cz + frontRowZ, 13.8, 1.05, 1.35, 'exterior', 'Cycle Stand Front Row');
    collisionManager.addCenteredBox(cx + 1.3, 0.55, cz + rearRowZ, 11.6, 1.05, 1.35, 'exterior', 'Cycle Stand Rear Row');
  }

  group.add(stand);
}
