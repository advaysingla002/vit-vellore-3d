import * as THREE from 'three';
import {
  createBrickPaverTexture,
  createDirtGritBumpTexture,
  createDirtGritTexture,
  createGrassNormalTexture,
  createGrassTexture,
  createPlasterBumpTexture,
  createPlasterNormalTexture,
  createRoadLaneTexture,
  createSignTexture,
} from '../core/textures.js';
import { createDoubleDoorGate } from '../core/doors.js';
import { createDetailedWindowBatch } from '../core/architectureHelpers.js';
import { createCollegeStudent } from '../core/realisticCharacters.js';
import { addSpinningCeilingFan } from '../interiors/labBuilder.js';
import { addInstancedForest } from './realisticTrees.js';
import { buildWasteWaterManagementPlant } from './wasteWaterPlant.js';

function createChotaDhobiSignTex() {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0c354c';
  ctx.fillRect(0, 0, 768, 256);
  // Mascot circle + white turban + folded clothes
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.arc(118, 128, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.ellipse(118, 72, 62, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(162, 112, 54, 42);
  // "chota dhobi" sky-blue lettering
  ctx.fillStyle = '#7dd3fc';
  ctx.font = 'bold 84px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('chota', 250, 115);
  ctx.fillText('dhobi', 250, 200);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

function createGroceryShelfTex() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(0, 0, 512, 512);
  const cols = ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#ec4899', '#f97316', '#f8fafc'];
  for (let row = 0; row < 5; row++) {
    const sy = 16 + row * 98;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(8, sy + 76, 496, 8);
    for (let x = 14; x < 484; x += 26) {
      ctx.fillStyle = cols[(row * 5 + x) % cols.length];
      const h = 42 + ((row + x) % 26);
      ctx.fillRect(x, sy + 76 - h, 20, h);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

function createCorrugatedTex(baseHex = '#64748b', grooveHex = '#475569') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 16) {
    ctx.fillStyle = grooveHex;
    ctx.fillRect(x, 0, 5, 512);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  return tex;
}

/**
 * Builds the Eastern Men's Hostel Zone & Sports/Utility Complex matching the campus map:
 * - MH D Block, MH D Annex, MH E Block, MH G Block (4-floor hostels with enterable interiors)
 * - Just Bake (south of MH D Block facing z = -370 road)
 * - Enzo & Chota Dhobi (west edge of MH Office / Indoor Stadium block along x = 274 road)
 * - Paid Laundry & MH Office (north/center of block)
 * - 4-Floor VIT Indoor Stadium (south side of block, enterable -> 16 sports rooms!)
 * - Proper connecting roads & S2 tunnel link road (x = 480)
 */
export function buildMensHostelEastZone(collisionManager) {
  const group = new THREE.Group();
  group.name = 'MensHostelEastZone';

  // === 1. CONNECTING ROADS ===
  const dirtVergeMat = new THREE.MeshStandardMaterial({
    map: createDirtGritTexture(8, 2),
    bumpMap: createDirtGritBumpTexture(8, 2),
    bumpScale: 0.16,
    roughness: 0.94,
  });

  function addRoad(w, len, x, z, eastWest = false) {
    const tex = createRoadLaneTexture(Math.max(1, Math.round(len / 10)));
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, len),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86 })
    );
    mesh.rotation.order = 'YXZ';
    mesh.rotation.x = -Math.PI / 2;
    if (eastWest) mesh.rotation.y = Math.PI / 2;
    mesh.position.set(x, eastWest ? 0.0175 : 0.0195, z);
    mesh.receiveShadow = true;

    const verge = new THREE.Mesh(new THREE.PlaneGeometry(w + 2.2, len + 0.5), dirtVergeMat);
    verge.rotation.order = 'YXZ';
    verge.rotation.x = -Math.PI / 2;
    if (eastWest) verge.rotation.y = Math.PI / 2;
    verge.position.set(x, 0.009, z);
    verge.receiveShadow = true;
    group.add(verge, mesh);
  }

  addRoad(6.5, 248, 358, -430, true);  // E-W Road between D/E and D-Annex/G (x: 234..482)
  addRoad(6.5, 248, 358, -465, true);  // Far-North Perimeter Road (x: 234..482)
  addRoad(6.5, 96, 344, -418, false);  // Center N-S Road between MH D/Just Bake & MH E/G
  addRoad(7.0, 244, 480, -345, false); // East N-S Road straight down to S2 Underpass (z: -467..-223)

  const plasterNorm = createPlasterNormalTexture(8, 3);
  const plasterBump = createPlasterBumpTexture(8, 3);
  const hostelWallMat = new THREE.MeshStandardMaterial({
    color: 0xe8d5b0,
    normalMap: plasterNorm,
    normalScale: new THREE.Vector2(0.36, 0.36),
    bumpMap: plasterBump,
    bumpScale: 0.016,
    roughness: 0.76,
  });
  const bandMat = new THREE.MeshStandardMaterial({ color: 0xd5c097, roughness: 0.72 });
  const acBoxMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 });
  const brickMat = new THREE.MeshStandardMaterial({
    map: createBrickPaverTexture(6, 5),
    roughness: 0.82,
  });
  const lawnMat = new THREE.MeshStandardMaterial({
    map: createGrassTexture(8, 8),
    normalMap: createGrassNormalTexture(8, 8),
    color: 0x459936,
    roughness: 0.9,
  });
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.72 });

  const triggers = [];
  const landmarks = [];
  const fans = [];

  // === 2. MH D, D ANNEX, E & G HOSTEL BLOCKS ===
  function buildHostelRect(cx, cz, W, D, blockCode, targetInterior) {
    const bGroup = new THREE.Group();
    bGroup.position.set(cx, 0, cz);
    group.add(bGroup);

    const wingD = 9.0;
    const floors = 4;
    const floorH = 3.7;
    const totalH = floors * floorH; // 14.8m
    const sideLen = Math.max(4, D - wingD * 2);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, 0.4, D + 0.8), bandMat);
    plinth.position.set(0, 0.2, 0);
    bGroup.add(plinth);

    const frontW = new THREE.Mesh(new THREE.BoxGeometry(W, totalH, wingD), hostelWallMat);
    frontW.position.set(0, totalH / 2 + 0.4, D / 2 - wingD / 2);
    frontW.castShadow = true;
    const backW = new THREE.Mesh(new THREE.BoxGeometry(W, totalH, wingD), hostelWallMat);
    backW.position.set(0, totalH / 2 + 0.4, -D / 2 + wingD / 2);
    backW.castShadow = true;
    const leftW = new THREE.Mesh(new THREE.BoxGeometry(wingD, totalH, sideLen), hostelWallMat);
    leftW.position.set(-W / 2 + wingD / 2, totalH / 2 + 0.4, 0);
    leftW.castShadow = true;
    const rightW = leftW.clone();
    rightW.position.x = W / 2 - wingD / 2;

    const courtLawn = new THREE.Mesh(new THREE.PlaneGeometry(W - wingD * 2 + 1, sideLen + 1), lawnMat);
    courtLawn.rotation.x = -Math.PI / 2;
    courtLawn.position.set(0, 0.04, 0);
    bGroup.add(frontW, backW, leftW, rightW, courtLawn);

    for (let f = 1; f <= floors; f++) {
      const by = 0.4 + f * floorH;
      const strip = new THREE.Mesh(new THREE.BoxGeometry(W + 0.25, 0.2, 0.24), bandMat);
      strip.position.set(0, by, D / 2 + 0.06);
      const stripB = strip.clone();
      stripB.position.z = -D / 2 - 0.06;
      bGroup.add(strip, stripB);
    }

    const parapetSign = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.min(W * 0.7, 24), 1.1),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(`VELLORE INSTITUTE OF TECHNOLOGY • ${blockCode.toUpperCase()}`, {
          width: 1024, height: 96, bgColor: '#e8d5b0', textColor: '#6b5335', font: 'bold 34px Georgia, serif',
        }),
      })
    );
    parapetSign.position.set(0, totalH + 0.9, D / 2 + 0.04);
    bGroup.add(parapetSign);

    const winSpecs = [];
    for (let f = 0; f < floors; f++) {
      const wy = 0.4 + f * floorH + floorH * 0.56;
      for (let bx = -W / 2 + 4; bx <= W / 2 - 4; bx += 6.0) {
        if (f === 0 && Math.abs(bx) <= 3.5) continue;
        [-1.1, 1.1].forEach((dx) => {
          winSpecs.push({ x: bx + dx, y: wy, z: D / 2 + 0.02, ry: 0, w: 1.85, h: 1.7 });
          winSpecs.push({ x: bx + dx, y: wy, z: -D / 2 - 0.02, ry: Math.PI, w: 1.85, h: 1.7 });
        });
        if (f > 0) {
          const ac = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.52, 0.34), acBoxMat);
          ac.position.set(bx, wy - 1.25, D / 2 + 0.2);
          bGroup.add(ac);
        }
      }
      for (let bz = -D / 2 + 4; bz <= D / 2 - 4; bz += 5.5) {
        winSpecs.push({ x: -W / 2 - 0.02, y: wy, z: bz, ry: -Math.PI / 2, w: 2.1, h: 1.7 });
        winSpecs.push({ x: W / 2 + 0.02, y: wy, z: bz, ry: Math.PI / 2, w: 2.1, h: 1.7 });
      }
    }
    createDetailedWindowBatch(bGroup, winSpecs, '#6b5335');

    // Portico facing South
    const portZ = D / 2;
    const portico = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.75, 4.0), hostelWallMat);
    portico.position.set(0, 4.0, portZ + 2.0);
    [-4.2, 4.2].forEach((px) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.62, 4.0, 0.62), hostelWallMat);
      col.position.set(px, 2.0, portZ + 3.5);
      bGroup.add(col);
    });
    const doorGate = createDoubleDoorGate({ width: 5.0, height: 3.3, style: 'glass-brass' });
    doorGate.position.set(0, 0.4, portZ + 0.15);
    const blkSign = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 0.82),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(blockCode.toUpperCase(), {
          width: 512, height: 96, bgColor: '#7c2d25', textColor: '#fff7ed', font: 'bold 42px Georgia, serif',
        }),
      })
    );
    blkSign.position.set(0, 4.05, portZ + 4.03);
    const pad = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.3, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(0, 0.04, portZ + 2.8);
    bGroup.add(portico, doorGate, blkSign, pad);

    collisionManager.addCenteredBox(cx - W / 4 - 2, totalH / 2, cz + D / 2 - wingD / 2, W / 2 - 4, totalH, wingD, 'exterior', `${blockCode} FL`);
    collisionManager.addCenteredBox(cx + W / 4 + 2, totalH / 2, cz + D / 2 - wingD / 2, W / 2 - 4, totalH, wingD, 'exterior', `${blockCode} FR`);
    collisionManager.addCenteredBox(cx, totalH / 2, cz - D / 2 + wingD / 2, W, totalH, wingD, 'exterior', `${blockCode} Back`);
    collisionManager.addCenteredBox(cx - W / 2 + wingD / 2, totalH / 2, cz, wingD, totalH, sideLen, 'exterior', `${blockCode} West`);
    collisionManager.addCenteredBox(cx + W / 2 - wingD / 2, totalH / 2, cz, wingD, totalH, sideLen, 'exterior', `${blockCode} East`);

    triggers.push({
      id: `${targetInterior}-enter`,
      position: new THREE.Vector3(cx, 0, cz + portZ + 2.8),
      radius: 3.4,
      label: `Enter ${blockCode} (Mess & 2/3/4/6-Bed Rooms)`,
      action: 'enter-interior',
      targetInterior,
      returnSpawn: new THREE.Vector3(cx, 0, cz + portZ + 5.2),
    });
    landmarks.push({ name: blockCode, x: cx, z: cz, w: W, d: D, color: '#86efac' });
  }

  buildHostelRect(288, -402, 56, 26, 'MH D Block', 'mhDBlock');
  buildHostelRect(288, -447, 52, 22, 'MH D Annex', 'mhDAnnex');
  buildHostelRect(412, -402, 72, 26, 'MH E Block', 'mhEBlock');
  buildHostelRect(412, -447, 72, 22, 'MH G Block', 'mhGBlock');

  // === 3. JUST BAKE (SE Corner of MH D Block facing z=-370 & x=344 junction diagonally, Photos 5-7) ===
  const jbX = 329;
  const jbZ = -381;
  _buildJustBake(group, collisionManager, jbX, jbZ, Math.PI / 4);
  landmarks.push({ name: 'Just Bake', x: jbX, z: jbZ, w: 11, d: 8.5, color: '#1e40af', rotation: Math.PI / 4 });

  // === 4. ENZO (Open North + West facing z=-370 & x=274) & CHOTA DHOBI ===
  const enzoX = 292;
  const enzoZ = -354;
  _buildEnzoStore(group, collisionManager, enzoX, enzoZ, fans);
  landmarks.push({ name: 'Enzo', x: enzoX, z: enzoZ, w: 15, d: 11, color: '#ec4899' });

  const cdX = 292;
  const cdZ = -332;
  _buildChotaDhobi(group, collisionManager, cdX, cdZ);
  landmarks.push({ name: 'Chota Dhobi', x: cdX, z: cdZ, w: 15, d: 10, color: '#0284c7' });

  // === 5. MEN'S HOSTEL OFFICE (Shifted East beside Indoor Stadium) & PAID LAUNDRY ===
  const mhoX = 392;
  const mhoZ = -296;
  _buildMHOffice(group, collisionManager, mhoX, mhoZ);
  landmarks.push({ name: 'MH Office', x: mhoX, z: mhoZ, w: 28, d: 15, color: '#ea580c' });

  const plX = 386;
  const plZ = -352;
  _buildPaidLaundry(group, collisionManager, plX, plZ);
  landmarks.push({ name: 'Paid Laundry', x: plX, z: plZ, w: 24, d: 12, color: '#c2410c' });

  // === 6. 4-FLOOR VIT INDOOR STADIUM (4 Sports Rooms per Floor!) ===
  const stadX = 342;
  const stadZ = -296;
  const sW = 54;
  const sD = 34;
  const sH = 18.4; // 4 floors x 4.6m
  const stadGroup = new THREE.Group();
  stadGroup.position.set(stadX, 0, stadZ);
  group.add(stadGroup);

  const stadWallMat = new THREE.MeshStandardMaterial({ color: 0xb94a38, roughness: 0.68 });
  const stadTrimMat = new THREE.MeshStandardMaterial({ color: 0xf1ede4, roughness: 0.65 });
  const stadRoofMat = new THREE.MeshStandardMaterial({
    map: createCorrugatedTex('#991b1b', '#7f1d1d'),
    roughness: 0.45,
    metalness: 0.35,
  });

  const sBody = new THREE.Mesh(new THREE.BoxGeometry(sW, sH, sD), stadWallMat);
  sBody.position.set(0, sH / 2, 0);
  sBody.castShadow = true;
  sBody.receiveShadow = true;
  stadGroup.add(sBody);

  // Curved Arched Barrel-Vault Stadium Roof
  const archRoof = new THREE.Mesh(
    new THREE.CylinderGeometry(sD / 2 + 1.0, sD / 2 + 1.0, sW + 1.6, 20, 1, false, 0, Math.PI),
    stadRoofMat
  );
  archRoof.rotation.z = Math.PI / 2;
  archRoof.rotation.y = Math.PI / 2;
  archRoof.scale.set(1, 0.28, 1);
  archRoof.position.set(0, sH - 0.1, 0);
  archRoof.castShadow = true;
  stadGroup.add(archRoof);

  // 4 Floors of Window Bays & Horizontal Cream Fascia Bands
  const stadWins = [];
  for (let f = 0; f < 4; f++) {
    const wy = 2.4 + f * 4.5;
    const band = new THREE.Mesh(new THREE.BoxGeometry(sW + 0.5, 0.35, sD + 0.5), stadTrimMat);
    band.position.set(0, wy - 1.4, 0);
    stadGroup.add(band);

    for (let bx = -22; bx <= 22; bx += 5.5) {
      if (f === 0 && Math.abs(bx) <= 5) continue;
      stadWins.push({ x: bx, y: wy, z: sD / 2 + 0.04, ry: 0, w: 3.6, h: 1.9 });
      stadWins.push({ x: bx, y: wy, z: -sD / 2 - 0.04, ry: Math.PI, w: 3.6, h: 1.9 });
    }
    for (let bz = -12; bz <= 12; bz += 6.0) {
      stadWins.push({ x: -sW / 2 - 0.04, y: wy, z: bz, ry: -Math.PI / 2, w: 3.6, h: 1.9 });
      stadWins.push({ x: sW / 2 + 0.04, y: wy, z: bz, ry: Math.PI / 2, w: 3.6, h: 1.9 });
    }
  }
  createDetailedWindowBatch(stadGroup, stadWins, '#f1ede4');

  // Grand North-West / North Portico & Signboard facing MH Office & Chota Dhobi (at -Z side, facing z = -313)
  const sPortico = new THREE.Mesh(new THREE.BoxGeometry(14, 1.1, 5.5), stadTrimMat);
  sPortico.position.set(0, 4.8, -sD / 2 - 2.75);
  [-6.0, 6.0].forEach((px) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.85, 4.8, 0.85), stadTrimMat);
    col.position.set(px, 2.4, -sD / 2 - 4.8);
    stadGroup.add(col);
  });
  const sDoor = createDoubleDoorGate({ width: 6.4, height: 3.8, style: 'glass-brass' });
  sDoor.position.set(0, 0.4, -sD / 2 - 0.15);
  sDoor.rotation.y = Math.PI;
  const sSign = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 1.6),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['VIT INDOOR STADIUM', '4 FLOORS • 16 INDOOR SPORTS ARENAS'], {
        width: 1024, height: 144, bgColor: '#991b1b', textColor: '#fef08a', font: 'bold 38px sans-serif',
      }),
    })
  );
  sSign.position.set(0, sH - 1.5, -sD / 2 - 0.15);
  sSign.rotation.y = Math.PI;
  const sPad = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.5, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  sPad.rotation.x = -Math.PI / 2;
  sPad.position.set(0, 0.04, -sD / 2 - 3.6);
  const sPlaza = new THREE.Mesh(new THREE.PlaneGeometry(34, 14), brickMat);
  sPlaza.rotation.x = -Math.PI / 2;
  sPlaza.position.set(0, 0.02, -sD / 2 - 7.0);
  stadGroup.add(sPortico, sDoor, sSign, sPad, sPlaza);

  // Split colliders around North entrance doorway
  collisionManager.addCenteredBox(stadX - 15.5, sH / 2, stadZ, 23, sH, sD, 'exterior', 'Indoor Stadium West');
  collisionManager.addCenteredBox(stadX + 15.5, sH / 2, stadZ, 23, sH, sD, 'exterior', 'Indoor Stadium East');
  collisionManager.addCenteredBox(stadX, sH / 2, stadZ + 4, 10, sH, sD - 8, 'exterior', 'Indoor Stadium Core');

  triggers.push({
    id: 'indoor-stadium-enter',
    position: new THREE.Vector3(stadX, 0, stadZ - sD / 2 - 3.6),
    radius: 3.8,
    label: 'Enter VIT Indoor Stadium (4 Floors • 16 Sports)',
    action: 'enter-interior',
    targetInterior: 'indoorStadium',
    returnSpawn: new THREE.Vector3(stadX, 0, stadZ - sD / 2 - 6.8),
  });
  landmarks.push({ name: 'Indoor Stadium', x: stadX, z: stadZ, w: sW, d: sD, color: '#dc2626' });

  // Landscaping Trees
  // === 7. VIT POWERED SEWAGE TREATMENT (STP) & SOLID WASTE MANAGEMENT COMPLEX ===
  const stp = buildWasteWaterManagementPlant(collisionManager);
  group.add(stp.group);
  landmarks.push(...stp.landmarks);

  addInstancedForest(
    group,
    collisionManager,
    [
      { x: 256, z: -402, scale: 1.0 },
      { x: 325, z: -402, scale: 1.0 },
      { x: 365, z: -402, scale: 1.0 },
      { x: 460, z: -402, scale: 1.05 },
    ],
    {
      addCollider: true,
      label: 'MH East Landscape Tree',
    }
  );

  return {
    group,
    triggers,
    landmarks,
    update(dt) {
      for (let i = 0; i < fans.length; i++) fans[i].rotation.y += dt * 7.5;
      stp.update(dt);
    },
  };
}

/**
 * 4K Just Bake Pavilion (Diagonal corner entry facing z=-370 & x=344 junction, Photos 5-7).
 */
function _buildJustBake(parent, collisionManager, x, z, ry = Math.PI / 4) {
  const jb = new THREE.Group();
  jb.position.set(x, 0, z);
  jb.rotation.y = ry;

  const W = 11;
  const D = 8.5;
  const H = 3.9;

  const taupeMat = new THREE.MeshStandardMaterial({ color: 0xc2b8aa, roughness: 0.68 });
  const roofMat = new THREE.MeshStandardMaterial({
    map: createCorrugatedTex('#7c3f34', '#582920'),
    roughness: 0.62,
  });
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.45 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8b5a34, roughness: 0.6 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.6 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.25, roughness: 0.06 });

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(W + 3.6, 0.12, D + 3.6),
    new THREE.MeshStandardMaterial({ map: createBrickPaverTexture(5, 4), color: 0x9ca3af, roughness: 0.8 })
  );
  floor.position.set(0, 0.06, 0.8);
  floor.receiveShadow = true;

  const backW = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.28), taupeMat);
  backW.position.set(0, H / 2 + 0.06, -D / 2 + 0.14);
  backW.castShadow = true;
  const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.28, H, D), taupeMat);
  leftW.position.set(-W / 2 + 0.14, H / 2 + 0.06, 0);
  leftW.castShadow = true;
  const rightW = leftW.clone();
  rightW.position.x = W / 2 - 0.14;

  // Front structural piers + signature slanted diagonal doorway pier (Photos 5 & 7!)
  const fPierL = new THREE.Mesh(new THREE.BoxGeometry(2.0, H, 0.4), taupeMat);
  fPierL.position.set(-W / 2 + 1.0, H / 2 + 0.06, D / 2 - 0.2);
  const fPierC = new THREE.Mesh(new THREE.BoxGeometry(1.1, H, 0.4), taupeMat);
  fPierC.position.set(0.2, H / 2 + 0.06, D / 2 - 0.2);
  const fPierR = new THREE.Mesh(new THREE.BoxGeometry(1.4, H, 0.4), taupeMat);
  fPierR.position.set(W / 2 - 0.7, H / 2 + 0.06, D / 2 - 0.2);
  const slantR = new THREE.Mesh(new THREE.BoxGeometry(0.55, H + 0.3, 0.4), taupeMat);
  slantR.position.set(W / 2 - 1.85, H / 2 + 0.06, D / 2 - 0.2);
  slantR.rotation.z = -0.22;
  const slantL = new THREE.Mesh(new THREE.BoxGeometry(0.55, H + 0.3, 0.4), taupeMat);
  slantL.position.set(-W / 2 + 2.15, H / 2 + 0.06, D / 2 - 0.2);
  slantL.rotation.z = 0.18;

  // 2-Tier Stepped Clay-Tile Hipped Roof + Upper Cupola Cap (Photos 5 & 7!)
  const roof = new THREE.Mesh(new THREE.ConeGeometry(8.8, 1.55, 4), roofMat);
  roof.position.set(0, H + 0.84, 0);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.24, 1, 0.98);
  roof.castShadow = true;
  const cupola = new THREE.Mesh(new THREE.ConeGeometry(2.6, 0.65, 4), roofMat);
  cupola.position.set(0, H + 1.65, 0);
  cupola.rotation.y = Math.PI / 4;

  // Illuminated Royal-Blue JUST BAKE Header Sign + Circular Side Logo Medallion (Photos 5, 6, 7!)
  const jbSign = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.88, 0.2),
    new THREE.MeshBasicMaterial({
      map: createSignTexture('JUST BAKE', {
        width: 512, height: 112, bgColor: '#1e40af', textColor: '#ffffff', font: 'bold 64px sans-serif',
      }),
    })
  );
  jbSign.position.set(-1.5, H - 0.48, D / 2 + 0.1);

  const sideMedallion = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.68, 0.1, 20),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['JUST', 'BAKE'], {
        width: 256, height: 256, bgColor: '#ffffff', textColor: '#1e293b', font: 'bold 48px sans-serif',
      }),
    })
  );
  sideMedallion.rotation.x = Math.PI / 2;
  sideMedallion.position.set(W / 2 - 0.7, 2.05, D / 2 + 0.08);

  // Rich Visible Interior: Blue Accent Wall, Cake & Pastry Display Case, Hanging Pendant Lamps, Bistro Tables & Staff!
  const blueWall = new THREE.Mesh(new THREE.BoxGeometry(W - 1.0, 2.6, 0.12), blueMat);
  blueWall.position.set(0, 2.2, -D / 2 + 0.36);
  const pastryCase = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.25, 0.85), glassMat);
  pastryCase.position.set(-1.5, 0.78, -1.2);
  const pastryBase = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.55, 0.85), taupeMat);
  pastryBase.position.set(-1.5, 0.35, -1.2);

  // Colorful cakes inside glass showcase
  [0xf43f5e, 0xfacc15, 0x78350f, 0xec4899].forEach((cHex, i) => {
    const cake = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.18, 12),
      new THREE.MeshStandardMaterial({ color: cHex, roughness: 0.4 })
    );
    cake.position.set(-3.0 + i * 0.95, 0.8, -1.2);
    jb.add(cake);
  });

  // Bistro table & chairs inside + hanging pendant lamps
  const bTable = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 12), woodMat);
  bTable.position.set(2.2, 0.82, 0.6);
  const bLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.18, 0.74, 8), steelMat);
  bLeg.position.set(2.2, 0.42, 0.6);
  const pendant = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  pendant.position.set(2.2, 2.5, 0.6);

  const staff = createCollegeStudent(false, 0, { includePivots: false });
  staff.position.set(-1.5, 0.12, -2.5);

  // Twin outdoor blue/black dustbins beside entrance (Photo 7!)
  [0x1d4ed8, 0x18181b].forEach((bHex, idx) => {
    const bin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.18, 0.65, 10),
      new THREE.MeshStandardMaterial({ color: bHex, roughness: 0.5 })
    );
    bin.position.set(W / 2 - 0.9 + idx * 0.55, 0.44, D / 2 + 0.55);
    jb.add(bin);
  });

  jb.add(
    floor, backW, leftW, rightW, fPierL, fPierC, fPierR, slantR, slantL,
    roof, cupola, jbSign, sideMedallion, blueWall, pastryCase, pastryBase,
    bTable, bLeg, pendant, staff
  );

  parent.add(jb);
  collisionManager.addCenteredBox(x, H / 2, z, 8.2, H, 8.2, 'exterior', 'Just Bake');
}

/**
 * 4K 2-Sided Open Enzo General & Snack Store (open North onto z=-370 & West onto x=274, Photo 4).
 */
function _buildEnzoStore(parent, collisionManager, x, z, fans) {
  const ez = new THREE.Group();
  ez.position.set(x, 0, z);
  // Local +Z faces North (z = -370 road), local +X faces West (x = 274 road) when ry = Math.PI!
  ez.rotation.y = Math.PI;

  const W = 13.5;
  const D = 10.5;
  const H = 4.1;

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.62 });
  const fasciaMat = new THREE.MeshStandardMaterial({ color: 0xbe185d, roughness: 0.42 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.38, metalness: 0.6 });
  const shelfMat = new THREE.MeshStandardMaterial({ map: createGroceryShelfTex(), roughness: 0.52 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.3, roughness: 0.08 });
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const tileApronMat = new THREE.MeshStandardMaterial({
    map: createBrickPaverTexture(5, 4),
    color: 0xd6d3d1,
    roughness: 0.78,
  });

  // Paved Brick Apron + Tiled Floor
  const apron = new THREE.Mesh(new THREE.BoxGeometry(W + 4.0, 0.08, D + 4.0), tileApronMat);
  apron.position.set(1.0, 0.04, 1.0);
  apron.receiveShadow = true;
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.12, D), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 }));
  floor.position.y = 0.08;

  // Enclosed South (-Z local) and East (-X local) Walls — leaving North (+Z) and West (+X) OPEN!
  const backW = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.28), wallMat);
  backW.position.set(0, H / 2 + 0.08, -D / 2 + 0.14);
  backW.castShadow = true;
  const sideW = new THREE.Mesh(new THREE.BoxGeometry(0.28, H, D), wallMat);
  sideW.position.set(-W / 2 + 0.14, H / 2 + 0.08, 0);
  sideW.castShadow = true;

  // Steel Canopy Columns at the open North & West corners + Corrugated Overhang Roof
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(W + 2.4, 0.24, D + 2.4),
    new THREE.MeshStandardMaterial({ map: createCorrugatedTex('#64748b', '#475569'), roughness: 0.5 })
  );
  roof.position.set(0.7, H + 0.2, 0.7);
  roof.castShadow = true;
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(W + 2.5, 0.85, D + 2.5), fasciaMat);
  fascia.position.set(0.7, H - 0.2, 0.7);

  [
    [W / 2 + 1.5, D / 2 + 1.5],
    [-W / 2 + 0.2, D / 2 + 1.5],
    [W / 2 + 1.5, -D / 2 + 0.2],
  ].forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, H, 8), steelMat);
    col.position.set(px, H / 2 + 0.08, pz);
    col.castShadow = true;
    ez.add(col);
  });

  // Dual ENZO Illuminated Signs on BOTH Open Sides (North & West!)
  const signTex = createSignTexture(['ENZO', 'SNACKS • BEVERAGES • GENERAL STORE'], {
    width: 768, height: 112, bgColor: '#9d174d', textColor: '#ffffff', font: 'bold 34px sans-serif',
  });
  const signNorth = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 0.85), new THREE.MeshBasicMaterial({ map: signTex }));
  signNorth.position.set(0.6, H - 0.2, D / 2 + 1.98);
  const signWest = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 0.85), new THREE.MeshBasicMaterial({ map: signTex }));
  signWest.position.set(W / 2 + 1.98, H - 0.2, 0.6);
  signWest.rotation.y = Math.PI / 2;

  // 4K Interior: Stocked Snack Shelves along BOTH back walls, Blue Pepsi Fridge, Glass Hot-Food Counter, CCTV Monitor, Customers & Fans!
  const wallShelfN = new THREE.Mesh(new THREE.BoxGeometry(W - 1.4, 2.6, 0.65), shelfMat);
  wallShelfN.position.set(0, 1.4, -D / 2 + 0.62);
  const wallShelfE = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.6, D - 2.6), shelfMat);
  wallShelfE.position.set(-W / 2 + 0.62, 1.4, 0.6);

  const pepsiFridge = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 2.25, 0.9),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.28 })
  );
  pepsiFridge.position.set(W / 2 - 1.3, 1.25, -D / 2 + 1.1);

  const foodCounter = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.2, 1.0), glassMat);
  foodCounter.position.set(-0.6, 0.74, 1.6);
  const counterBase = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.55, 1.0),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5 })
  );
  counterBase.position.set(-0.6, 0.36, 1.6);

  // Wall-Mounted CCTV Monitor Screen (matching Photo 4!)
  const cctv = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.85, 0.08),
    new THREE.MeshBasicMaterial({ color: 0x0ea5e9 })
  );
  cctv.position.set(3.2, 3.1, -D / 2 + 0.4);

  const worker = createCollegeStudent(false, 2, { includePivots: false });
  worker.position.set(-0.6, 0.14, 0.4);
  const cust1 = createCollegeStudent(false, 0, { includePivots: false });
  cust1.position.set(-1.4, 0.14, 2.9);
  cust1.rotation.y = Math.PI;
  const cust2 = createCollegeStudent(false, 3, { includePivots: false });
  cust2.position.set(0.4, 0.14, 3.0);
  cust2.rotation.y = Math.PI;

  [-3.2, 3.2].forEach((lx) => {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 1.2), ledMat);
    panel.position.set(lx, H - 0.05, 0);
    ez.add(panel);
  });
  fans.push(addSpinningCeilingFan(ez, -2.5, H - 0.12, 0));
  fans.push(addSpinningCeilingFan(ez, 2.5, H - 0.12, 0));

  ez.add(
    apron, floor, backW, sideW, roof, fascia, signNorth, signWest,
    wallShelfN, wallShelfE, pepsiFridge, foodCounter, counterBase, cctv, worker, cust1, cust2
  );
  parent.add(ez);
  // Colliders only on back/east enclosed walls so player can walk right in from North or West!
  collisionManager.addCenteredBox(x, H / 2, z + D / 2 - 0.2, W, H, 0.5, 'exterior', 'Enzo South Wall');
  collisionManager.addCenteredBox(x + W / 2 - 0.2, H / 2, z, 0.5, H, D, 'exterior', 'Enzo East Wall');
}

/**
 * 4K Men's Hostel Office (Real multi-bay VIT Administrative Building facing North onto z=-370).
 */
function _buildMHOffice(parent, collisionManager, x, z) {
  const mho = new THREE.Group();
  mho.position.set(x, 0, z);
  mho.rotation.y = Math.PI; // Portico & front facade (+Z local) face North onto z = -370 road

  const W = 28;
  const D = 15;
  const H = 6.2;

  const creamMat = new THREE.MeshStandardMaterial({ color: 0xefe3c8, roughness: 0.72 });
  const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xb4533c, roughness: 0.65 });
  const graniteMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55 });
  const brickMat = new THREE.MeshStandardMaterial({ map: createBrickPaverTexture(6, 3), roughness: 0.82 });

  // Granite Base Plinth & Brick Forecourt Plaza
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, 0.45, D + 0.8), graniteMat);
  plinth.position.set(0, 0.225, 0);
  const forecourt = new THREE.Mesh(new THREE.PlaneGeometry(W + 4, 8.5), brickMat);
  forecourt.rotation.x = -Math.PI / 2;
  forecourt.position.set(0, 0.02, D / 2 + 4.25);

  // Main Building Body + Terracotta Cornice & Roof Parapet
  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), creamMat);
  body.position.set(0, H / 2 + 0.45, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(W + 0.7, 0.55, D + 0.7), terracottaMat);
  cornice.position.set(0, H + 0.7, 0);
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(W + 0.3, 0.85, D + 0.3), creamMat);
  parapet.position.set(0, H + 1.35, 0);
  mho.add(plinth, forecourt, body, cornice, parapet);

  // Vertical Pilasters & Detailed 3D Recessed Window Bays across all 4 facades
  const wins = [];
  for (let wx = -11.2; wx <= 11.2; wx += 3.2) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.4, H, 0.32), terracottaMat);
    pil.position.set(wx - 1.6, H / 2 + 0.45, D / 2 + 0.05);
    mho.add(pil);
    if (Math.abs(wx) > 2.5) {
      wins.push({ x: wx, y: 2.5, z: D / 2 + 0.03, ry: 0, w: 2.1, h: 1.8 });
    }
    wins.push({ x: wx, y: 4.9, z: D / 2 + 0.03, ry: 0, w: 2.1, h: 1.5 });
    wins.push({ x: wx, y: 3.3, z: -D / 2 - 0.03, ry: Math.PI, w: 2.2, h: 1.9 });
  }
  for (let wz = -4.5; wz <= 4.5; wz += 4.5) {
    wins.push({ x: -W / 2 - 0.03, y: 3.3, z: wz, ry: -Math.PI / 2, w: 2.4, h: 1.9 });
    wins.push({ x: W / 2 + 0.03, y: 3.3, z: wz, ry: Math.PI / 2, w: 2.4, h: 1.9 });
  }
  createDetailedWindowBatch(mho, wins, '#7c2d25');

  // Cantilevered North Entrance Portico + Twin Columns + Double Glass Doors + Pediment Sign
  const portico = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.75, 4.4), creamMat);
  portico.position.set(0, 4.2, D / 2 + 2.2);
  portico.castShadow = true;
  const porticoTrim = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.25, 4.6), terracottaMat);
  porticoTrim.position.set(0, 4.65, D / 2 + 2.2);
  [-4.1, 4.1].forEach((px) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.2, 0.65), creamMat);
    col.position.set(px, 2.1, D / 2 + 3.8);
    col.castShadow = true;
    mho.add(col);
  });
  const doorGate = createDoubleDoorGate({ width: 4.8, height: 3.3, style: 'glass-brass' });
  doorGate.position.set(0, 0.45, D / 2 + 0.15);
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(11.5, 1.15),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(["MEN'S HOSTEL OFFICE", 'CHIEF WARDEN • VIT VELLORE'], {
        width: 768, height: 128, bgColor: '#7c2d25', textColor: '#fff7ed', font: 'bold 34px Georgia, serif',
      }),
    })
  );
  sign.position.set(0, H + 0.15, D / 2 + 0.36);

  // Rooftop AC Units + Noticeboard outside
  [-8, 8].forEach((ax) => {
    const ac = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 1.2), graniteMat);
    ac.position.set(ax, H + 1.5, 0);
    mho.add(ac);
  });

  mho.add(portico, porticoTrim, doorGate, sign);
  parent.add(mho);
  collisionManager.addCenteredBox(x, H / 2, z, W, H, D, 'exterior', 'MH Office');
}

/**
 * 4K Walk-in Paid Laundry Hall (East of MH Office / Left side when looking South from z=-370).
 */
function _buildPaidLaundry(parent, collisionManager, x, z) {
  const pl = new THREE.Group();
  pl.position.set(x, 0, z);
  pl.rotation.y = Math.PI; // Open glass storefront faces North onto z = -370 road

  const W = 24;
  const D = 12;
  const H = 4.6;

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.7 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.55 });
  const roofMat = new THREE.MeshStandardMaterial({ map: createCorrugatedTex('#78716c', '#57534e'), roughness: 0.5 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.45 });
  const washerMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.28, metalness: 0.6 });
  const drumMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.5 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.25, roughness: 0.06 });
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.16, D), floorMat);
  floor.position.y = 0.08;
  const apron = new THREE.Mesh(
    new THREE.PlaneGeometry(W + 2, 5.5),
    new THREE.MeshStandardMaterial({ map: createBrickPaverTexture(6, 2), roughness: 0.82 })
  );
  apron.rotation.x = -Math.PI / 2;
  apron.position.set(0, 0.02, D / 2 + 2.75);

  const backW = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.28), wallMat);
  backW.position.set(0, H / 2 + 0.1, -D / 2 + 0.14);
  backW.castShadow = true;
  const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.28, H, D), wallMat);
  leftW.position.set(-W / 2 + 0.14, H / 2 + 0.1, 0);
  const rightW = leftW.clone();
  rightW.position.x = W / 2 - 0.14;

  // Front glass-and-frame bay leaving central 5.4m doorway open to walk inside!
  const frontL = new THREE.Mesh(new THREE.BoxGeometry(9.0, 1.0, 0.24), wallMat);
  frontL.position.set(-7.5, 0.6, D / 2 - 0.12);
  const frontR = frontL.clone();
  frontR.position.x = 7.5;
  const glassL = new THREE.Mesh(new THREE.BoxGeometry(8.8, 2.8, 0.08), glassMat);
  glassL.position.set(-7.5, 2.5, D / 2 - 0.12);
  const glassR = glassL.clone();
  glassR.position.x = 7.5;

  // Sloped Corrugated Roof with Overhanging Canopy & Orange Fascia
  const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 1.4, 0.26, D + 3.0), roofMat);
  roof.position.set(0, H + 0.25, 0.7);
  roof.rotation.x = 0.05;
  roof.castShadow = true;
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(W + 1.5, 0.65, 0.25), trimMat);
  fascia.position.set(0, H - 0.05, D / 2 + 2.15);

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(10.5, 1.05),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['PAID LAUNDRY', "VIT MEN'S HOSTEL SERVICE"], {
        width: 640, height: 112, bgColor: '#9a3412', textColor: '#fef08a', font: 'bold 36px sans-serif',
      }),
    })
  );
  sign.position.set(0, H - 0.05, D / 2 + 2.3);

  // Inside 4K Equipment: Double Row of Commercial Washing Machines, Dryers, Folding Counter & LED Strips!
  for (let wx = -9.5; wx <= 9.5; wx += 1.5) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.45, 1.05), washerMat);
    m.position.set(wx, 0.85, -D / 2 + 1.0);
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 14), drumMat);
    d.rotation.x = Math.PI / 2;
    d.position.set(wx, 0.82, -D / 2 + 1.55);
    pl.add(m, d);
  }
  const counter = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.95, 1.15), trimMat);
  counter.position.set(0, 0.58, 0.6);
  const attendant = createCollegeStudent(false, 4, { includePivots: false });
  attendant.position.set(0, 0.16, -0.4);

  [-6, 0, 6].forEach((lx) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, D - 2.4), ledMat);
    strip.position.set(lx, H - 0.05, 0);
    pl.add(strip);
  });

  pl.add(
    floor, apron, backW, leftW, rightW, frontL, frontR, glassL, glassR,
    roof, fascia, sign, counter, attendant
  );
  parent.add(pl);
  // Colliders leaving front entrance open so player can walk inside Paid Laundry!
  collisionManager.addCenteredBox(x, H / 2, z + D / 2 - 0.2, W, H, 0.5, 'exterior', 'Paid Laundry Back');
  collisionManager.addCenteredBox(x - W / 2 + 0.2, H / 2, z, 0.5, H, D, 'exterior', 'Paid Laundry West');
  collisionManager.addCenteredBox(x + W / 2 - 0.2, H / 2, z, 0.5, H, D, 'exterior', 'Paid Laundry East');
  collisionManager.addCenteredBox(x - 7.5, H / 2, z - D / 2 + 0.2, 9.0, H, 0.5, 'exterior', 'Paid Laundry Front E');
  collisionManager.addCenteredBox(x + 7.5, H / 2, z - D / 2 + 0.2, 9.0, H, 0.5, 'exterior', 'Paid Laundry Front W');
}

/**
 * 4K Walk-in Chota Dhobi Laundry Hall (Photos 2 & 3).
 */
function _buildChotaDhobi(parent, collisionManager, x, z) {
  const cd = new THREE.Group();
  cd.position.set(x, 0, z);
  cd.rotation.y = -Math.PI / 2; // Open front faces West onto x = 274 road

  const W = 11;
  const D = 14;
  const H = 4.2;

  const hallFloorMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.6 });
  const roofMat = new THREE.MeshStandardMaterial({ map: createCorrugatedTex('#94a3b8', '#64748b'), roughness: 0.5 });
  const washerMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.65 });
  const drumDoorMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.5 });
  const blueBagMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.72 });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.12, D), hallFloorMat);
  floor.position.y = 0.06;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, 0.24, D + 0.8), roofMat);
  roof.position.y = H + 0.12;
  roof.castShadow = true;

  const backW = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.24), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7 }));
  backW.position.set(0, H / 2, -D / 2 + 0.12);
  const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.24, H, D), backW.material);
  leftW.position.set(-W / 2 + 0.12, H / 2, 0);
  const rightW = leftW.clone();
  rightW.position.x = W / 2 - 0.12;

  // Signature CHOTA DHOBI Signboard with Cartoon Mascot (Photo 3!)
  const cdSign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 1.8),
    new THREE.MeshBasicMaterial({ map: createChotaDhobiSignTex() })
  );
  cdSign.position.set(0, H - 0.75, D / 2 + 0.1);

  // Row of Commercial Silver Washing Machines & White Dryers inside (Photo 2!)
  for (let wx = -4.0; wx <= 4.0; wx += 1.35) {
    const machine = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.35, 1.05), washerMat);
    machine.position.set(wx, 0.75, -D / 2 + 1.0);
    const door = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 14), drumDoorMat);
    door.rotation.x = Math.PI / 2;
    door.position.set(wx, 0.72, -D / 2 + 1.54);
    cd.add(machine, door);
  }

  // Sorting Counter & Royal-Blue "chota dhobi" Laundry Bags (Photo 2!)
  const table = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.9, 1.2), steelMat);
  table.position.set(-1.5, 0.5, 1.2);
  [-3.0, -1.6, -0.2, 2.2].forEach((bx) => {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.58, 0.42), blueBagMat);
    bag.position.set(bx, 1.24, 1.2);
    cd.add(bag);
  });

  cd.add(floor, roof, backW, leftW, rightW, cdSign, table);
  parent.add(cd);
  collisionManager.addCenteredBox(x + D / 2 - 0.3, H / 2, z, 0.6, H, W, 'exterior', 'Chota Dhobi Back');
  collisionManager.addCenteredBox(x, H / 2, z - W / 2 + 0.3, D, H, 0.6, 'exterior', 'Chota Dhobi North');
  collisionManager.addCenteredBox(x, H / 2, z + W / 2 - 0.3, D, H, 0.6, 'exterior', 'Chota Dhobi South');
}
