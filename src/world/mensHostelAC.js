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
  createWoodTexture,
} from '../core/textures.js';
import { createDoubleDoorGate } from '../core/doors.js';
import { createDetailedWindowBatch } from '../core/architectureHelpers.js';
import { createCollegeStudent } from '../core/realisticCharacters.js';
import { addInstancedForest } from './realisticTrees.js';

function createCorrugatedRoofTex(baseHex = '#64748b', grooveHex = '#475569') {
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
    ctx.fillRect(x + 5, 0, 3, 512);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.anisotropy = 16;
  return tex;
}

function createBarberPoleTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 128, 256);
  for (let y = -128; y < 384; y += 48) {
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y + 64);
    ctx.lineTo(128, y + 80);
    ctx.lineTo(0, y + 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.moveTo(0, y + 24);
    ctx.lineTo(128, y + 88);
    ctx.lineTo(128, y + 104);
    ctx.lineTo(0, y + 40);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createGroceryShelfTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 512, 512);
  const colors = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#ec4899', '#eab308', '#f97316', '#f8fafc'];
  for (let row = 0; row < 5; row++) {
    const sy = 20 + row * 98;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(8, sy + 76, 496, 8);
    for (let x = 16; x < 480; x += 28) {
      ctx.fillStyle = colors[(row * 7 + x) % colors.length];
      const h = 44 + ((row + x) % 24);
      ctx.fillRect(x, sy + 76 - h, 22, h);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

/**
 * Builds the Northern Men's Hostel A & C Zone + Map Shops:
 * - MH A Block & MH C Block (4-floor cream/ochre quadrangle hostels matching real VIT photo)
 * - Generator Room (NW of MH A Block)
 * - RG Mart / R Mart (North of MH C Block, walk-in supermarket with stocked aisles)
 * - One Food World / US Pizzeria (West of MH H Block across road, white slanted-glass pavilion)
 * - Hair Salon (North edge of MH H Block yard, glass storefront with mirrors & salon chairs)
 * - Medical Shop (NE edge near MH J Block / MH C Block road, green-cross pharmacy)
 */
export function buildMensHostelACZone(collisionManager) {
  const group = new THREE.Group();
  group.name = 'MensHostelACZone';

  // === 1. NORTHERN HOSTEL ROAD NETWORK ===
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

  addRoad(6.5, 212, 41, -360, false);   // West Hostel Road separating One Food World & MH A/H
  addRoad(7.0, 96, 130, -418, false);   // Center Divider Road between MH A & MH C / Gen Room & RG Mart
  addRoad(6.5, 96, 236, -418, false);   // East Hostel Perimeter Road (east of MH C & RG Mart)
  addRoad(6.5, 198, 138.5, -430, true); // E-W Road between MH A/C and Gen Room/RG Mart
  addRoad(6.5, 198, 138.5, -465, true); // Far-North Perimeter Road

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
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.5 });
  const acBoxMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 });
  const acFanMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
  const brickMat = new THREE.MeshStandardMaterial({
    map: createBrickPaverTexture(5, 4),
    roughness: 0.84,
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

  // === 2. MEN'S HOSTEL A BLOCK & C BLOCK (Exact 4-Floor Quadrangle Shape & Colour) ===
  function buildHostelBlock(cx, cz, blockCode, targetInterior) {
    const bGroup = new THREE.Group();
    bGroup.position.set(cx, 0, cz);
    group.add(bGroup);

    const W = 64;
    const D = 32;
    const wingD = 10.5;
    const floors = 4; // Ground + 3 upper floors (matching Photo 2!)
    const floorH = 3.7;
    const totalH = floors * floorH; // 14.8m
    const sideLen = D - wingD * 2; // 11m

    // Plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, 0.4, D + 0.8), bandMat);
    plinth.position.set(0, 0.2, 0);
    bGroup.add(plinth);

    // 4 Enclosed Quadrangle Wings (Front +Z, Back -Z, Left -X, Right +X)
    const frontWing = new THREE.Mesh(new THREE.BoxGeometry(W, totalH, wingD), hostelWallMat);
    frontWing.position.set(0, totalH / 2 + 0.4, D / 2 - wingD / 2);
    frontWing.castShadow = true;
    frontWing.receiveShadow = true;

    const backWing = new THREE.Mesh(new THREE.BoxGeometry(W, totalH, wingD), hostelWallMat);
    backWing.position.set(0, totalH / 2 + 0.4, -D / 2 + wingD / 2);
    backWing.castShadow = true;
    backWing.receiveShadow = true;

    const leftWing = new THREE.Mesh(new THREE.BoxGeometry(wingD, totalH, sideLen), hostelWallMat);
    leftWing.position.set(-W / 2 + wingD / 2, totalH / 2 + 0.4, 0);
    leftWing.castShadow = true;
    leftWing.receiveShadow = true;

    const rightWing = new THREE.Mesh(new THREE.BoxGeometry(wingD, totalH, sideLen), hostelWallMat);
    rightWing.position.set(W / 2 - wingD / 2, totalH / 2 + 0.4, 0);
    rightWing.castShadow = true;
    rightWing.receiveShadow = true;

    const courtLawn = new THREE.Mesh(new THREE.PlaneGeometry(W - wingD * 2 + 1, sideLen + 1), lawnMat);
    courtLawn.rotation.x = -Math.PI / 2;
    courtLawn.position.set(0, 0.04, 0);
    bGroup.add(frontWing, backWing, leftWing, rightWing, courtLawn);

    // Horizontal Cornice Bands & Top Parapet Frieze
    for (let f = 1; f <= floors; f++) {
      const by = 0.4 + f * floorH;
      const stripFB = new THREE.BoxGeometry(W + 0.3, 0.2, 0.24);
      const stripLR = new THREE.BoxGeometry(0.24, 0.2, D + 0.3);
      const bF = new THREE.Mesh(stripFB, bandMat);
      bF.position.set(0, by, D / 2 + 0.06);
      const bB = new THREE.Mesh(stripFB, bandMat);
      bB.position.set(0, by, -D / 2 - 0.06);
      const bL = new THREE.Mesh(stripLR, bandMat);
      bL.position.set(-W / 2 - 0.06, by, 0);
      const bR = new THREE.Mesh(stripLR, bandMat);
      bR.position.set(W / 2 + 0.06, by, 0);
      bGroup.add(bF, bB, bL, bR);
    }

    // Parapet Frieze & "VELLORE INSTITUTE OF TECHNOLOGY" + Block Sign
    const parapetH = 1.45;
    const pF = new THREE.Mesh(new THREE.BoxGeometry(W, parapetH, 0.4), hostelWallMat);
    pF.position.set(0, totalH + 0.4 + parapetH / 2, D / 2 - 0.2);
    const pB = pF.clone();
    pB.position.z = -D / 2 + 0.2;
    const pL = new THREE.Mesh(new THREE.BoxGeometry(0.4, parapetH, D), hostelWallMat);
    pL.position.set(-W / 2 + 0.2, totalH + 0.4 + parapetH / 2, 0);
    const pR = pL.clone();
    pR.position.x = W / 2 - 0.2;
    bGroup.add(pF, pB, pL, pR);

    const roofSign = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 1.15),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(`VELLORE INSTITUTE OF TECHNOLOGY • ${blockCode}`, {
          width: 1024,
          height: 96,
          bgColor: '#e8d5b0',
          textColor: '#6b5335',
          font: 'bold 34px Georgia, serif',
        }),
      })
    );
    roofSign.position.set(0, totalH + 1.12, D / 2 + 0.02);
    bGroup.add(roofSign);

    // Double Window Bays + Pilasters + Exterior Split-AC Outdoor Units (matching Photo 2!)
    const winSpecs = [];
    const acList = [];
    for (let f = 0; f < floors; f++) {
      const wy = 0.4 + f * floorH + floorH * 0.56;
      for (let bx = -27; bx <= 27; bx += 6.0) {
        if (f === 0 && Math.abs(bx) <= 3.5) continue; // Portico entrance gap
        // Paired double windows per bay
        [-1.15, 1.15].forEach((dx) => {
          winSpecs.push({ x: bx + dx, y: wy, z: D / 2 + 0.02, ry: 0, w: 1.9, h: 1.75 });
          winSpecs.push({ x: bx + dx, y: wy, z: -D / 2 - 0.02, ry: Math.PI, w: 1.9, h: 1.75 });
        });
        if (f > 0) {
          acList.push({ x: bx, y: wy - 1.28, z: D / 2 + 0.22 });
        }
      }
      for (let bz = -11; bz <= 11; bz += 5.5) {
        winSpecs.push({ x: -W / 2 - 0.02, y: wy, z: bz, ry: -Math.PI / 2, w: 2.2, h: 1.75 });
        winSpecs.push({ x: W / 2 + 0.02, y: wy, z: bz, ry: Math.PI / 2, w: 2.2, h: 1.75 });
      }
    }
    createDetailedWindowBatch(bGroup, winSpecs, '#6b5335');

    // Vertical structural pilasters between window bays on front & back
    for (let px = -30; px <= 30; px += 6.0) {
      const pilF = new THREE.Mesh(new THREE.BoxGeometry(0.42, totalH + 0.4, 0.36), bandMat);
      pilF.position.set(px, totalH / 2 + 0.4, D / 2 + 0.06);
      const pilB = pilF.clone();
      pilB.position.z = -D / 2 - 0.06;
      bGroup.add(pilF, pilB);
    }

    // Exterior Split-AC Condenser Units (visible under upper-floor windows in Photo 2!)
    const acGeo = new THREE.BoxGeometry(0.85, 0.56, 0.36);
    const acFanGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.04, 12);
    acList.forEach(({ x: ax, y: ay, z: az }) => {
      const unit = new THREE.Mesh(acGeo, acBoxMat);
      unit.position.set(ax, ay, az);
      const grill = new THREE.Mesh(acFanGeo, acFanMat);
      grill.rotation.x = Math.PI / 2;
      grill.position.set(ax - 0.14, ay, az + 0.19);
      bGroup.add(unit, grill);
    });

    // Two-Pillar Cream Entrance Portico & Semi-Circular Front Garden Island (Photo 2!)
    const portZ = D / 2;
    const porticoRoof = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.8, 4.4), hostelWallMat);
    porticoRoof.position.set(0, 4.1, portZ + 2.2);
    porticoRoof.castShadow = true;
    bGroup.add(porticoRoof);

    [-4.6, 4.6].forEach((px) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.68, 4.1, 0.68), hostelWallMat);
      col.position.set(px, 2.05, portZ + 3.8);
      col.castShadow = true;
      bGroup.add(col);
    });

    const doorGate = createDoubleDoorGate({ width: 5.2, height: 3.4, style: 'glass-brass' });
    doorGate.position.set(0, 0.4, portZ + 0.15);
    bGroup.add(doorGate);

    const blockSign = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 0.85),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(blockCode, {
          width: 512,
          height: 96,
          bgColor: '#7c2d25',
          textColor: '#fff7ed',
          font: 'bold 42px Georgia, serif',
        }),
      })
    );
    blockSign.position.set(0, 4.15, portZ + 4.43);
    bGroup.add(blockSign);

    // Brick-paver entry apron & semi-circular curbed garden island in front
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(16, 13), brickMat);
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(0, 0.025, portZ + 6.5);
    bGroup.add(apron);

    const islandCurb = new THREE.Mesh(new THREE.CylinderGeometry(7.8, 8.0, 0.24, 24), curbMat);
    islandCurb.scale.set(1.3, 1, 0.65);
    islandCurb.position.set(-1.5, 0.12, portZ + 10.2);
    const islandGrass = new THREE.Mesh(new THREE.CylinderGeometry(7.3, 7.3, 0.28, 24), lawnMat);
    islandGrass.scale.set(1.3, 1, 0.65);
    islandGrass.position.set(-1.5, 0.14, portZ + 10.2);
    bGroup.add(islandCurb, islandGrass);

    // Glowing Entrance Pad
    const pad = new THREE.Mesh(
      new THREE.RingGeometry(1.0, 1.35, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(0, 0.04, portZ + 3.2);
    bGroup.add(pad);

    // Colliders for the 4 quadrangle wings (leaving front doorway approachable)
    collisionManager.addCenteredBox(cx - 17, totalH / 2, cz + D / 2 - wingD / 2, 30, totalH, wingD, 'exterior', `${blockCode} Front Left`);
    collisionManager.addCenteredBox(cx + 17, totalH / 2, cz + D / 2 - wingD / 2, 30, totalH, wingD, 'exterior', `${blockCode} Front Right`);
    collisionManager.addCenteredBox(cx, totalH / 2, cz - D / 2 + wingD / 2, W, totalH, wingD, 'exterior', `${blockCode} Back`);
    collisionManager.addCenteredBox(cx - W / 2 + wingD / 2, totalH / 2, cz, wingD, totalH, sideLen, 'exterior', `${blockCode} West`);
    collisionManager.addCenteredBox(cx + W / 2 - wingD / 2, totalH / 2, cz, wingD, totalH, sideLen, 'exterior', `${blockCode} East`);

    triggers.push({
      id: `${targetInterior}-enter`,
      position: new THREE.Vector3(cx, 0, cz + portZ + 3.2),
      radius: 3.4,
      label: `Enter ${blockCode} (Mess & 2/3/4/6-Bed Rooms)`,
      action: 'enter-interior',
      targetInterior,
      returnSpawn: new THREE.Vector3(cx, 0, cz + portZ + 5.6),
    });

    landmarks.push({ name: blockCode, x: cx, z: cz, w: W, d: D, color: '#86efac' });
  }

  buildHostelBlock(85, -402, 'MH A Block', 'mhABlock');
  buildHostelBlock(186, -402, 'MH C Block', 'mhCBlock');

  // === 3. GENERATOR ROOM (North-West of MH A Block) ===
  const genX = 70;
  const genZ = -447;
  const genBody = new THREE.Mesh(
    new THREE.BoxGeometry(18, 4.8, 11),
    new THREE.MeshStandardMaterial({ color: 0xc28a58, roughness: 0.82 })
  );
  genBody.position.set(genX, 2.4, genZ);
  genBody.castShadow = true;
  const genRoof = new THREE.Mesh(
    new THREE.BoxGeometry(18.6, 0.35, 11.6),
    new THREE.MeshStandardMaterial({ map: createCorrugatedRoofTex('#475569', '#334155'), roughness: 0.6 })
  );
  genRoof.position.set(genX, 4.95, genZ);
  const genSign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 1.1),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['GENERATOR ROOM', 'VIT POWER PLANT'], {
        width: 512, height: 112, bgColor: '#78350f', textColor: '#fef08a', font: 'bold 34px sans-serif',
      }),
    })
  );
  genSign.position.set(genX, 3.6, genZ + 5.55);
  group.add(genBody, genRoof, genSign);
  [-4.5, 4.5].forEach((dx) => {
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 2.6, 10), darkMetalMat);
    stack.position.set(genX + dx, 6.2, genZ - 2.0);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 0.2), darkMetalMat);
    grille.position.set(genX + dx, 2.0, genZ + 5.52);
    group.add(stack, grille);
  });
  collisionManager.addCenteredBox(genX, 2.4, genZ, 18, 4.8, 11, 'exterior', 'Generator Room');
  landmarks.push({ name: 'Generator Room', x: genX, z: genZ, w: 18, d: 11, color: '#d97706' });

  // === 4. RG MART / R MART (Walk-in Supermarket North of MH C Block, Photo 4) ===
  const rgX = 188;
  const rgZ = -447;
  _buildRGMart(group, collisionManager, rgX, rgZ);
  landmarks.push({ name: 'RG Mart', x: rgX, z: rgZ, w: 22, d: 15, color: '#db2777' });

  // === 5. ONE FOOD WORLD / US PIZZERIA (NE corner of plot beside x=41 & z=-370 junction, Photo 3) ===
  const ofwX = 27;
  const ofwZ = -356;
  _buildOneFoodWorld(group, collisionManager, ofwX, ofwZ);
  landmarks.push({ name: 'One Food World', x: ofwX, z: ofwZ, w: 13, d: 10, color: '#ec4899' });

  // === 6. HAIR SALON (North-West V-notch of MH H Block Yard, Photo 5) ===
  const salonX = 90;
  const salonZ = -361;
  _buildHairSalon(group, collisionManager, salonX, salonZ);
  landmarks.push({ name: 'Hair Salon', x: salonX, z: salonZ, w: 10, d: 6, color: '#0f172a' });

  // === 7. MEDICAL SHOP (NE corner near MH J Block & MH C Block) ===
  const medX = 228;
  const medZ = -361;
  _buildMedicalShop(group, collisionManager, medX, medZ);
  landmarks.push({ name: 'Medical Shop', x: medX, z: medZ, w: 10, d: 6, color: '#16a34a' });

  // === 8. LUSH PALMS & TREES AROUND MH A & C BLOCKS ===
  addInstancedForest(
    group,
    collisionManager,
    [
      { x: 78, z: -376, scale: 0.9, type: 'palm' },
      { x: 92, z: -376, scale: 0.9, type: 'palm' },
      { x: 179, z: -376, scale: 0.9, type: 'palm' },
      { x: 193, z: -376, scale: 0.9, type: 'palm' },
      { x: 48, z: -402, scale: 1.05 },
      { x: 122, z: -402, scale: 1.0 },
      { x: 144, z: -402, scale: 1.0 },
      { x: 228, z: -402, scale: 1.05 },
      { x: 48, z: -446, scale: 1.0 },
      { x: 226, z: -446, scale: 1.0 },
    ],
    {
      addCollider: true,
      label: 'MH North Landscape Tree',
    }
  );

  return { group, triggers, landmarks };
}

/**
 * 4K Walk-in RG Mart Supermarket (matching Photo 4 + pink map footprint).
 */
function _buildRGMart(parent, collisionManager, x, z) {
  const rg = new THREE.Group();
  rg.position.set(x, 0, z);
  const W = 22;
  const D = 15;
  const H = 4.6;

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
  const fasciaMat = new THREE.MeshStandardMaterial({ color: 0xbe185d, roughness: 0.45 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.15 });
  const shelfTex = createGroceryShelfTexture();
  const shelfMat = new THREE.MeshStandardMaterial({ map: shelfTex, roughness: 0.55 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd, transparent: true, opacity: 0.35, roughness: 0.08,
  });

  // Floor slab & roof
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.14, D), floorMat);
  floor.position.y = 0.07;
  floor.receiveShadow = true;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.35, D + 0.6), wallMat);
  roof.position.y = H + 0.175;
  roof.castShadow = true;
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(W + 0.7, 1.0, D + 0.7), fasciaMat);
  fascia.position.y = H - 0.35;
  rg.add(floor, roof, fascia);

  // Enclosed Back, Left, Right walls + Front walls with wide 5.6m open entrance
  const backW = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.28), wallMat);
  backW.position.set(0, H / 2, -D / 2 + 0.14);
  const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.28, H, D), wallMat);
  leftW.position.set(-W / 2 + 0.14, H / 2, 0);
  const rightW = leftW.clone();
  rightW.position.x = W / 2 - 0.14;
  const frontL = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.1, 0.24), wallMat);
  frontL.position.set(-6.9, 0.55, D / 2 - 0.12);
  const frontR = frontL.clone();
  frontR.position.x = 6.9;
  const glassL = new THREE.Mesh(new THREE.BoxGeometry(8.0, 2.7, 0.08), glassMat);
  glassL.position.set(-6.9, 2.45, D / 2 - 0.12);
  const glassR = glassL.clone();
  glassR.position.x = 6.9;
  rg.add(backW, leftW, rightW, frontL, frontR, glassL, glassR);

  // Prominent RG MART Signboard on Front Fascia
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(12.5, 1.0),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['RG MART', 'CAMPUS SUPERMARKET & GROCERIES'], {
        width: 1024, height: 128, bgColor: '#9d174d', textColor: '#ffffff', font: 'bold 42px sans-serif',
      }),
    })
  );
  sign.position.set(0, H - 0.35, D / 2 + 0.38);
  rg.add(sign);

  // Bright Ceiling Fluorescent Light Strips Inside
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  [-5, 0, 5].forEach((lx) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, D - 2.4), ledMat);
    strip.position.set(lx, H - 0.1, 0);
    rg.add(strip);
  });

  // Back Wall Stocked Shelves + 3 Double-Sided Grocery Gondola Aisles (matching Photo 4!)
  const backShelves = new THREE.Mesh(new THREE.BoxGeometry(W - 1.6, 2.7, 0.8), shelfMat);
  backShelves.position.set(0, 1.45, -D / 2 + 0.72);
  rg.add(backShelves);

  [-5.2, 0, 5.2].forEach((ax) => {
    const aisle = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.1, 8.2), shelfMat);
    aisle.position.set(ax, 1.15, -0.5);
    aisle.castShadow = true;
    rg.add(aisle);
    collisionManager.addCenteredBox(x + ax, 1.15, z - 0.5, 1.15, 2.1, 8.2, 'exterior', 'RG Mart Grocery Aisle');
  });

  // Checkout Counter & Red Shopping Baskets + Cashier
  const checkout = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 1.0, 1.0),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
  );
  checkout.position.set(-6.5, 0.55, D / 2 - 2.0);
  const baskets = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.75, 0.55),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 })
  );
  baskets.position.set(3.8, 0.45, D / 2 - 1.4);
  const cashier = createCollegeStudent(false, 2, { includePivots: false });
  cashier.position.set(-6.5, 0.14, D / 2 - 3.0);
  rg.add(checkout, baskets, cashier);

  parent.add(rg);
  // Perimeter wall colliders leaving front doorway open so player can walk inside RG Mart!
  collisionManager.addCenteredBox(x, H / 2, z - D / 2 + 0.15, W, H, 0.4, 'exterior', 'RG Mart Back');
  collisionManager.addCenteredBox(x - W / 2 + 0.15, H / 2, z, 0.4, H, D, 'exterior', 'RG Mart Left');
  collisionManager.addCenteredBox(x + W / 2 - 0.15, H / 2, z, 0.4, H, D, 'exterior', 'RG Mart Right');
  collisionManager.addCenteredBox(x - 6.9, H / 2, z + D / 2 - 0.15, 8.2, H, 0.4, 'exterior', 'RG Mart Front Left');
  collisionManager.addCenteredBox(x + 6.9, H / 2, z + D / 2 - 0.15, 8.2, H, 0.4, 'exterior', 'RG Mart Front Right');
}

/**
 * 4K One Food World / US Pizzeria Pavilion (West of MH H Block, matching Photo 3).
 */
function _buildOneFoodWorld(parent, collisionManager, x, z) {
  const ofw = new THREE.Group();
  ofw.position.set(x, 0, z);
  ofw.rotation.y = Math.PI / 2; // Faces East toward road & MH H Block

  const W = 12.5;
  const D = 9.0;
  const H = 4.0;

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.58 });
  const roofMat = new THREE.MeshStandardMaterial({
    map: createCorrugatedRoofTex('#475569', '#334155'),
    roughness: 0.55,
    metalness: 0.35,
  });
  const tileFloorMat = new THREE.MeshStandardMaterial({
    map: createBrickPaverTexture(5, 4),
    color: 0xcbd5e1,
    roughness: 0.78,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe, transparent: true, opacity: 0.28, roughness: 0.06,
  });

  // Paved Brick Apron + Red Entrance Mat + Interior Floor
  const apron = new THREE.Mesh(new THREE.BoxGeometry(W + 4.5, 0.08, D + 5.5), tileFloorMat);
  apron.position.set(0, 0.04, 1.2);
  apron.receiveShadow = true;
  const redMat = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.09, 1.1),
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.85 })
  );
  redMat.position.set(0, 0.05, D / 2 + 0.8);
  ofw.add(apron, redMat);

  // White Back, Left, Right Walls + Angled Sloped Roof
  const backW = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.28), whiteMat);
  backW.position.set(0, H / 2, -D / 2 + 0.14);
  const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.28, H, D), whiteMat);
  leftW.position.set(-W / 2 + 0.14, H / 2, 0);
  const rightW = leftW.clone();
  rightW.position.x = W / 2 - 0.14;

  const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 1.2, 0.24, D + 1.6), roofMat);
  roof.position.set(0, H + 0.32, 0.1);
  roof.rotation.x = -0.05; // Front eave sits cleanly high above piers & signboard!
  roof.castShadow = true;

  // Front White Frame Piers (creating the signature geometric open storefront in Photo 3!)
  const pierL = new THREE.Mesh(new THREE.BoxGeometry(1.6, H, 0.45), whiteMat);
  pierL.position.set(-W / 2 + 0.8, H / 2, D / 2 - 0.2);
  const pierC = new THREE.Mesh(new THREE.BoxGeometry(1.1, H, 0.45), whiteMat);
  pierC.position.set(-1.4, H / 2, D / 2 - 0.2);
  const pierR = new THREE.Mesh(new THREE.BoxGeometry(2.4, H, 0.45), whiteMat);
  pierR.position.set(W / 2 - 1.2, H / 2, D / 2 - 0.2);
  // Diagonal slanted corner accent pier matching Photo 3 (trimmed cleanly under roof!)
  const slantPier = new THREE.Mesh(new THREE.BoxGeometry(0.65, H - 0.15, 0.45), whiteMat);
  slantPier.position.set(W / 2 - 2.65, (H - 0.15) / 2, D / 2 - 0.2);
  slantPier.rotation.z = 0.22;

  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(4.4, H - 0.6, 0.08), glassMat);
  frontGlass.position.set(-4.0, H / 2, D / 2 - 0.2);

  ofw.add(backW, leftW, rightW, roof, pierL, pierC, pierR, slantPier, frontGlass);

  // Signage: ONE FOOD WORLD • US PIZZERIA (mounted cleanly below front roof eave!)
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 0.92),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['ONE FOOD WORLD', 'US PIZZERIA • VIT'], {
        width: 768, height: 128, bgColor: '#0f172a', textColor: '#f8fafc', font: 'bold 34px sans-serif',
      }),
    })
  );
  sign.position.set(-0.5, H - 0.42, D / 2 + 0.08);
  ofw.add(sign);

  // Interior Glass Pastry/Pizza Display Counter + Tiled Back Wall + Dining Tables
  const displayCase = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.25, 0.9), glassMat);
  displayCase.position.set(1.2, 0.72, -1.2);
  const counterBase = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.55, 0.9),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 })
  );
  counterBase.position.set(1.2, 0.35, -1.2);
  const worker = createCollegeStudent(false, 1, { includePivots: false });
  worker.position.set(1.2, 0.08, -2.5);
  ofw.add(displayCase, counterBase, worker);

  // Outside Potted Plant & Kwality Wall's Red Freezer Bin (Photo 3!)
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.22, 0.45, 10),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 })
  );
  pot.position.set(-2.2, 0.3, D / 2 + 0.45);
  const freezer = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.85, 0.7),
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45 })
  );
  freezer.position.set(W / 2 + 1.2, 0.5, D / 2 + 1.2);
  ofw.add(pot, freezer);

  parent.add(ofw);
  // Leave east front open so player can walk inside One Food World!
  collisionManager.addCenteredBox(x - D / 2 + 0.2, H / 2, z, 0.5, H, W, 'exterior', 'One Food World Back');
  collisionManager.addCenteredBox(x, H / 2, z - W / 2 + 0.2, D, H, 0.5, 'exterior', 'One Food World North');
  collisionManager.addCenteredBox(x, H / 2, z + W / 2 - 0.2, D, H, 0.5, 'exterior', 'One Food World South');
}

/**
 * 4K Hair Salon (North edge of MH H Block Yard, matching Photo 5).
 */
function _buildHairSalon(parent, collisionManager, x, z) {
  const hs = new THREE.Group();
  hs.position.set(x, 0, z);
  hs.rotation.y = Math.PI; // Faces North onto z = -370 road

  const W = 9.5;
  const D = 5.4;
  const H = 3.6;

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.35, metalness: 0.3 });
  const mirrorMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.05, metalness: 0.94 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.16, metalness: 0.9 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe, transparent: true, opacity: 0.24, roughness: 0.05,
  });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.12, D), whiteMat);
  floor.position.y = 0.06;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.32, D + 0.6), blackMat);
  roof.position.y = H + 0.16;
  roof.castShadow = true;
  const backW = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.22), whiteMat);
  backW.position.set(0, H / 2, -D / 2 + 0.11);
  const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.22, H, D), whiteMat);
  leftW.position.set(-W / 2 + 0.11, H / 2, 0);
  const rightW = leftW.clone();
  rightW.position.x = W / 2 - 0.11;
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(W - 2.6, H - 0.4, 0.08), glassMat);
  frontGlass.position.set(1.0, H / 2, D / 2 - 0.1);
  hs.add(floor, roof, backW, leftW, rightW, frontGlass);

  // Signboard & Classic Red-White-Blue Barber Pole
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 0.82),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['HAIR SALON', "VIT MEN'S GROOMING"], {
        width: 512, height: 96, bgColor: '#0f172a', textColor: '#f8fafc', font: 'bold 34px sans-serif',
      }),
    })
  );
  sign.position.set(0, H + 0.55, D / 2 + 0.1);
  const barberPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 1.15, 16),
    new THREE.MeshStandardMaterial({ map: createBarberPoleTexture(), roughness: 0.25 })
  );
  barberPole.position.set(-W / 2 + 0.4, 2.0, D / 2 + 0.22);
  hs.add(sign, barberPole);

  // 4 Tall Black-Framed Mirrors + Hydraulic Leather Salon Chairs + Tool Trolleys (Photo 5!)
  [-3.2, -1.1, 1.1, 3.2].forEach((sx) => {
    const mFrame = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.25, 0.1), blackMat);
    mFrame.position.set(sx, 1.55, -D / 2 + 0.26);
    const mFace = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 2.05), mirrorMat);
    mFace.position.set(sx, 1.55, -D / 2 + 0.32);

    // Hydraulic Chair
    const cBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.12, 12), chromeMat);
    cBase.position.set(sx, 0.14, -D / 2 + 1.55);
    const cSeat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.52), blackMat);
    cSeat.position.set(sx, 0.58, -D / 2 + 1.55);
    const cBack = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.52, 0.1), blackMat);
    cBack.position.set(sx, 0.88, -D / 2 + 1.8);

    // Rolling Tool Trolley beside chair
    const trolley = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.82, 0.36), blackMat);
    trolley.position.set(sx + 0.62, 0.48, -D / 2 + 1.45);
    hs.add(mFrame, mFace, cBase, cSeat, cBack, trolley);
  });

  parent.add(hs);
  collisionManager.addCenteredBox(x, H / 2, z + 0.4, W, H, D - 0.8, 'exterior', 'Hair Salon');
}

/**
 * 4K Medical Shop / VIT Pharmacy (NE edge along z = -370 road).
 */
function _buildMedicalShop(parent, collisionManager, x, z) {
  const med = new THREE.Group();
  med.position.set(x, 0, z);
  med.rotation.y = Math.PI; // Faces North onto z = -370 road

  const W = 9.2;
  const D = 5.4;
  const H = 3.6;

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.42 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd1fae5, transparent: true, opacity: 0.3, roughness: 0.08,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D - 0.4), whiteMat);
  body.position.set(0, H / 2, -0.2);
  body.castShadow = true;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 0.5, 0.35, D + 0.5), greenMat);
  roof.position.y = H + 0.175;
  const glassFront = new THREE.Mesh(new THREE.BoxGeometry(W - 0.8, 2.4, 0.08), glassMat);
  glassFront.position.set(0, 1.7, D / 2 - 0.15);

  // Glowing Green Cross Emblem + PHARMACY Signboard
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.05, 0.12), greenMat);
  crossV.position.set(-W / 2 + 1.1, H + 0.65, D / 2);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.35, 0.12), greenMat);
  crossH.position.set(-W / 2 + 1.1, H + 0.65, D / 2);

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(6.2, 0.85),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['MEDICAL SHOP', 'VIT 24x7 PHARMACY'], {
        width: 512, height: 112, bgColor: '#15803d', textColor: '#ffffff', font: 'bold 34px sans-serif',
      }),
    })
  );
  sign.position.set(0.6, H - 0.45, D / 2 + 0.02);

  const pharmacist = createCollegeStudent(true, 0, { includePivots: false });
  pharmacist.position.set(0, 0.1, 0.5);

  med.add(body, roof, glassFront, crossV, crossH, sign, pharmacist);
  parent.add(med);
  collisionManager.addCenteredBox(x, H / 2, z, W, H, D, 'exterior', 'Medical Shop');
}
