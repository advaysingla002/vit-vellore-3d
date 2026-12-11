import * as THREE from 'three';
import {
  createDirtGritBumpTexture,
  createDirtGritTexture,
  createPlasterBumpTexture,
  createRoadLaneTexture,
  createSignTexture,
  createWindowGlassTexture,
} from '../core/textures.js';
import { createDoubleDoorGate } from '../core/doors.js';
import { createDetailedWindowBatch } from '../core/architectureHelpers.js';
import { createFemaleSecurityGuard } from '../core/securityGuards.js';
import { buildEastHostelsExtension } from './eastHostelsExtension.js';
import { createTennisCourtTexture, createVolleyballCourtTexture, createPoolTileTexture } from '../core/sportsTextures.js';
import { applyUnderwaterCaustics } from '../core/waterSystem.js';

function createStripedAwningTexture(colorA, colorB) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const stripes = 8;
  const w = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
    ctx.fillRect(i * w, 0, w, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the East Campus Zone beside Technology Tower:
 * - Jimmy Carter Road, Hostel Loop Roads & Pedestrian Paths
 * - TT Annexe (Teacher's Cabins)
 * - Balaji Book Stores (Big Stationery & Book Store)
 * - Mother Teresa Block (5-Floor Girls Hostel with non-square U/turret plan,
 *   open Courtyard Garden with swings, security barriers & female guards)
 * - VIT Women's Indoor Sports Complex (4 Floors)
 */
export function buildEastCampusZone(collisionManager, waterSystem = null) {
  const group = new THREE.Group();
  group.name = 'EastCampusZone';

  // === 1. ROADS & PEDESTRIAN PATHS ===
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

  const pathMat = new THREE.MeshStandardMaterial({ color: 0xc27858, roughness: 0.88 });
  function addWalkway(w, d, x, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), pathMat);
    m.position.set(x, 0.025, z);
    m.receiveShadow = true;
    group.add(m);
  }

  // Jimmy Carter Road (North E-W avenue extending from TT North Road past Jhansi Rani Block)
  addRoad(7.0, 210, 510, -226, true); // x: 405..615
  // Extend East TT Road North to meet Jimmy Carter Road
  addRoad(7.0, 28, 410, -214, false);
  // Hostel Loop Roads (Mother Teresa + Jhansi Rani Block)
  addRoad(6.0, 44, 439, -195, false);  // MT West loop arm
  addRoad(6.0, 160, 517, -214, true);  // North loop arm spanning MT + Jhansi Rani (x: 437..597)
  addRoad(6.0, 160, 517, -176, true);  // South loop arm spanning MT + Jhansi Rani (x: 437..597)
  addRoad(6.0, 56, 520, -200, false);  // Center divider road between MT & Jhansi Rani
  addRoad(6.0, 44, 594, -195, false);  // Jhansi Rani East loop arm

  // Pedestrian walkways along Jimmy Carter Road & Sports Complex
  addWalkway(86, 2.2, 451, -221.5);
  addWalkway(86, 2.2, 569, -221.5);
  addWalkway(72, 2.2, 482, -170.8);
  addWalkway(72, 2.2, 482, -153.5);

  // Green garden strip between Hostel South Loop & Women's Indoor Sports Complex
  const stripLawn = new THREE.Mesh(
    new THREE.BoxGeometry(44, 0.12, 3.8),
    new THREE.MeshStandardMaterial({ color: 0x458e36, roughness: 0.9 })
  );
  stripLawn.position.set(473, 0.06, -171.2);
  group.add(stripLawn);

  // === 2. TT ANNEXE (Teacher's Cabins beside TT) ===
  const ttAnnexeX = 423;
  const ttAnnexeZ = -173;
  const annexeWallMat = new THREE.MeshStandardMaterial({ color: 0xe7dfd3, roughness: 0.78 });
  const annexeTrimMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.7 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e3a5f,
    map: createWindowGlassTexture('#16314c'),
    roughness: 0.05,
    metalness: 0.72,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.35,
  });

  // Main 2-story TT Annexe block
  const annexeMain = new THREE.Mesh(new THREE.BoxGeometry(12, 7.6, 24), annexeWallMat);
  annexeMain.position.set(ttAnnexeX, 3.8, ttAnnexeZ);
  annexeMain.castShadow = true;
  annexeMain.receiveShadow = true;
  group.add(annexeMain);
  collisionManager.addCenteredBox(ttAnnexeX, 3.8, ttAnnexeZ, 12, 7.6, 24, 'exterior', 'TT Annexe');

  // South Annexe wing
  const annexeSouth = new THREE.Mesh(new THREE.BoxGeometry(9, 7.2, 14), annexeWallMat);
  annexeSouth.position.set(ttAnnexeX + 1.5, 3.6, -151);
  annexeSouth.castShadow = true;
  group.add(annexeSouth);
  collisionManager.addCenteredBox(ttAnnexeX + 1.5, 3.6, -151, 9, 7.2, 14, 'exterior', 'TT Annexe South');

  // Windows & Trim on TT Annexe
  for (let fy = 1.9; fy <= 5.6; fy += 3.6) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.25, 24.2), annexeTrimMat);
    band.position.set(ttAnnexeX, fy + 1.6, ttAnnexeZ);
    group.add(band);
    for (let wz = -9; wz <= 9; wz += 4.5) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.5, 2.2), glassMat);
      win.position.set(ttAnnexeX - 6.02, fy, ttAnnexeZ + wz);
      group.add(win);
    }
  }
  const annexeSign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.0, 1.4),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['TT ANNEXE', "TEACHER'S CABINS"], {
        width: 512,
        height: 128,
        bgColor: '#78350f',
        textColor: '#fef3c7',
        font: 'bold 34px Georgia, serif',
      }),
    })
  );
  annexeSign.position.set(ttAnnexeX - 6.08, 6.2, ttAnnexeZ);
  annexeSign.rotation.y = -Math.PI / 2;
  group.add(annexeSign);

  const annexeDoor = createDoubleDoorGate({ width: 2.6, height: 2.8 });
  annexeDoor.position.set(ttAnnexeX - 6.05, 0, ttAnnexeZ);
  annexeDoor.rotation.y = -Math.PI / 2;
  group.add(annexeDoor);

  const annexePad = new THREE.Mesh(
    new THREE.RingGeometry(1.0, 1.35, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  annexePad.rotation.x = -Math.PI / 2;
  annexePad.position.set(ttAnnexeX - 7.6, 0.04, ttAnnexeZ);
  group.add(annexePad);

  // === 3. BALAJI BOOK STORES (Big Stationery & Book Shop) ===
  const bx = 423;
  const bz = -191.5; // Aligns the back wall with the TT Annexe.
  const shopWallMat = new THREE.MeshStandardMaterial({ color: 0xf5e6d3, roughness: 0.72 });
  const shopTrimMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.65 });
  const shopBody = new THREE.Mesh(new THREE.BoxGeometry(15, 6.2, 13), shopWallMat);
  shopBody.position.set(bx, 3.1, bz);
  shopBody.castShadow = true;
  shopBody.receiveShadow = true;
  group.add(shopBody);
  collisionManager.addCenteredBox(bx, 3.1, bz, 15, 6.2, 13, 'exterior', 'Balaji Book Stores');

  const shopRoofTrim = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.6, 13.4), shopTrimMat);
  shopRoofTrim.position.set(bx, 6.3, bz);
  group.add(shopRoofTrim);

  // Red & White Striped Awning (matching reference image)
  const redAwning = new THREE.Mesh(
    new THREE.BoxGeometry(12.6, 0.16, 2.4),
    new THREE.MeshStandardMaterial({ map: createStripedAwningTexture('#dc2626', '#ffffff'), roughness: 0.5 })
  );
  redAwning.position.set(bx, 3.55, bz - 7.3);
  redAwning.rotation.x = -0.28;
  group.add(redAwning);

  // Big Signboard on top
  const balajiSignBack = new THREE.Mesh(
    new THREE.BoxGeometry(11.4, 2.3, 0.35),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 })
  );
  balajiSignBack.position.set(bx, 7.6, bz - 6.2);
  group.add(balajiSignBack);
  const balajiSign = new THREE.Mesh(
    new THREE.PlaneGeometry(10.8, 1.9),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['BALAJI BOOK STORES', 'BOOKS & STATIONERY'], {
        width: 512,
        height: 128,
        bgColor: '#ffffff',
        textColor: '#b91c1c',
        font: 'bold 34px Georgia, serif',
      }),
    })
  );
  balajiSign.position.set(bx, 7.6, bz - 6.39);
  balajiSign.rotation.y = Math.PI;
  group.add(balajiSign);

  // Display window & bench outside Balaji Book Store
  const shopWin = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.1, 0.16), glassMat);
  shopWin.position.set(bx - 2.6, 1.85, bz - 6.52);
  group.add(shopWin);
  const benchWood = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.7 });
  const sBench = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 0.7), benchWood);
  sBench.position.set(bx - 2.6, 0.5, bz - 7.4);
  group.add(sBench);

  // Side entrance faces the approach from TT Front Garden, not the north-facing storefront.
  const balajiSideX = bx - 7.5;
  const balajiDoor = createDoubleDoorGate({ width: 2.6, height: 2.8 });
  balajiDoor.position.set(balajiSideX, 0, bz);
  balajiDoor.rotation.y = -Math.PI / 2;
  group.add(balajiDoor);

  const sideAwning = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.18, 4.2), shopTrimMat);
  sideAwning.position.set(balajiSideX - 0.82, 3.35, bz);
  group.add(sideAwning);
  const awningPostMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.62 });
  [-1.65, 1.65].forEach((offset) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 3.05, 8), awningPostMat);
    post.position.set(balajiSideX - 1.58, 1.63, bz + offset);
    post.castShadow = true;
    group.add(post);
  });

  const sideSignMat = new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.6 });
  const addSideSign = (width, height, y, z, lines, options, boardDepth = 0.12) => {
    const board = new THREE.Mesh(new THREE.BoxGeometry(boardDepth, height, width), sideSignMat);
    board.position.set(balajiSideX - boardDepth / 2, y, z);
    group.add(board);

    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(width - 0.16, height - 0.14),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(lines, options),
        side: THREE.DoubleSide,
      })
    );
    face.rotation.y = -Math.PI / 2;
    face.position.set(balajiSideX - boardDepth - 0.015, y, z);
    group.add(face);
  };

  addSideSign(
    7.6,
    0.82,
    5.15,
    bz,
    ['CLASSMATE NOTEBOOKS', 'A fresh page for every idea'],
    { width: 768, height: 144, bgColor: '#14532d', textColor: '#f0fdf4', font: 'bold 28px sans-serif', borderColor: '#86efac' }
  );
  addSideSign(
    2.8,
    0.62,
    3.38,
    bz,
    ['PLEASE KEEP BAGS OUTSIDE', 'BEFORE ENTERING'],
    { width: 640, height: 144, bgColor: '#7f1d1d', textColor: '#fff7ed', font: 'bold 23px sans-serif', borderColor: '#fbbf24' }
  );
  [-4.3, 4.3].forEach((offset, index) => {
    addSideSign(
      2.0,
      2.45,
      2.55,
      bz + offset,
      index === 0
        ? ['CLASSMATE', 'NOTEBOOKS', 'WRITE YOUR STORY']
        : ['CLASSMATE', 'NOTEBOOKS', 'QUALITY PAPER'],
      { width: 384, height: 512, bgColor: '#f0fdf4', textColor: '#166534', font: 'bold 30px sans-serif', borderColor: '#16a34a' }
    );
  });

  const balajiPad = new THREE.Mesh(
    new THREE.RingGeometry(1.0, 1.35, 24),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide })
  );
  balajiPad.rotation.x = -Math.PI / 2;
  balajiPad.position.set(balajiSideX - 2.0, 0.04, bz);
  group.add(balajiPad);

  // === 4. MOTHER TERESA BLOCK (5-Floor Non-Square E/U-Shaped Girls Hostel + Courtyard Swings) ===
  const mtX = 480;
  const mtZ = -195;
  const mtFloors = 5;
  const mtFloorH = 3.8;
  const mtTotalH = mtFloors * mtFloorH; // 19m

  const hostelBump = createPlasterBumpTexture(6, 6);
  const mtCreamMat = new THREE.MeshStandardMaterial({ color: 0xf2ebe1, bumpMap: hostelBump, bumpScale: 0.025, roughness: 0.72 });
  const mtTerraMat = new THREE.MeshStandardMaterial({ color: 0xa64b3b, roughness: 0.76 });
  const mtYellowMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.42 });
  const mtAtriumMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    map: createWindowGlassTexture('#1b496e'),
    roughness: 0.05,
    metalness: 0.72,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 2.4,
  });

  // Non-square articulated footprint matching the exact OSM map silhouette:
  const addMTWing = (cx, cz, w, d, mat = mtCreamMat) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(w, mtTotalH, d), mat);
    wing.position.set(cx, mtTotalH / 2, cz);
    wing.castShadow = true;
    wing.receiveShadow = true;
    group.add(wing);
    collisionManager.addCenteredBox(cx, mtTotalH / 2, cz, w, mtTotalH, d, 'exterior', 'Mother Teresa Block');

    const wingSpecs = [];
    for (let f = 0; f < mtFloors; f++) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.38, 0.35, d + 0.38), mtTerraMat);
      band.position.set(cx, (f + 1) * mtFloorH, cz);
      group.add(band);

      const fy = f * mtFloorH + 2.0;
      const numWinX = Math.max(1, Math.floor((w - 3) / 4.2));
      for (let i = 0; i < numWinX; i++) {
        const wx = cx - ((numWinX - 1) * 4.0) / 2 + i * 4.0;
        if (Math.abs(wx - 478) < 4.6) continue;
        wingSpecs.push({ x: wx, y: fy, z: cz - d / 2 - 0.01, ry: Math.PI, w: 2.1, h: 1.55 });
        wingSpecs.push({ x: wx, y: fy, z: cz + d / 2 + 0.01, ry: 0, w: 2.1, h: 1.55 });
      }
      const numWinZ = Math.max(1, Math.floor((d - 3) / 4.2));
      for (let j = 0; j < numWinZ; j++) {
        const wz = cz - ((numWinZ - 1) * 4.0) / 2 + j * 4.0;
        wingSpecs.push({ x: cx - w / 2 - 0.01, y: fy, z: wz, ry: -Math.PI / 2, w: 2.1, h: 1.55 });
        wingSpecs.push({ x: cx + w / 2 + 0.01, y: fy, z: wz, ry: Math.PI / 2, w: 2.1, h: 1.55 });
      }
    }
    createDetailedWindowBatch(group, wingSpecs, 0xa64b3b);
  };

  // Articulated non-square wings matching the map:
  addMTWing(460, -201.5, 14, 7.5);   // Recessed NW bay
  addMTWing(478, -203.5, 22, 8.5);   // Stepped-out Center-North pavilion
  addMTWing(498, -201.5, 16, 7.5);   // Recessed NE bay
  addMTWing(452, -190.5, 9.5, 20);   // Projecting West Wing
  addMTWing(476, -187.5, 34, 8.0);   // Center-South Wing (creating inner courtyard + SE garden)
  addMTWing(455, -182.0, 12, 6.5);   // SW stepped leg

  // Two signature rounded corner turrets (NW and NE turrets seen on map!)
  for (const [tcx, tcz] of [[449.5, -200.5], [508.5, -200.5]]) {
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(5.0, 5.0, mtTotalH + 1.2, 20), mtCreamMat);
    turret.position.set(tcx, (mtTotalH + 1.2) / 2, tcz);
    turret.castShadow = true;
    group.add(turret);
    collisionManager.addCenteredBox(tcx, mtTotalH / 2, tcz, 10.0, mtTotalH, 10.0, 'exterior', 'MT Turret');
    for (let f = 0; f < mtFloors; f++) {
      const tBand = new THREE.Mesh(new THREE.CylinderGeometry(5.18, 5.18, 0.32, 20), mtTerraMat);
      tBand.position.set(tcx, (f + 1) * mtFloorH, tcz);
      group.add(tBand);
    }
  }

  // Iconic Bright Yellow-Framed Tall Glass Atrium Tower & Entrance Canopy on the North side (-Z)
  const atriumX = 478;
  const atriumZ = -208.2;
  const yellowFrame = new THREE.Mesh(new THREE.BoxGeometry(8.8, mtTotalH + 1.6, 2.2), mtYellowMat);
  yellowFrame.position.set(atriumX, (mtTotalH + 1.6) / 2, atriumZ);
  yellowFrame.castShadow = true;
  group.add(yellowFrame);

  const atriumGlass = new THREE.Mesh(new THREE.BoxGeometry(7.2, mtTotalH + 0.4, 2.35), mtAtriumMat);
  atriumGlass.position.set(atriumX, mtTotalH / 2 + 0.5, atriumZ);
  group.add(atriumGlass);

  // Cantilevered Entrance Portico Canopy facing North (-Z)
  const portico = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.65, 6.0), mtCreamMat);
  portico.position.set(atriumX, 4.2, atriumZ - 3.2);
  portico.castShadow = true;
  group.add(portico);
  for (const px of [atriumX - 4.4, atriumX + 4.4]) {
    const pCol = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 4.2, 10), mtYellowMat);
    pCol.position.set(px, 2.1, atriumZ - 5.6);
    group.add(pCol);
  }

  const mtSign = new THREE.Mesh(
    new THREE.PlaneGeometry(9.6, 1.4),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['MOTHER TERESA BLOCK', "WOMEN'S HOSTEL (5 FLOORS)"], {
        width: 512,
        height: 128,
        bgColor: '#7c2d12',
        textColor: '#fef08a',
        font: 'bold 30px Georgia, serif',
      }),
    })
  );
  mtSign.position.set(atriumX, 5.2, atriumZ - 6.25);
  mtSign.rotation.y = Math.PI;
  group.add(mtSign);

  const mtDoor = createDoubleDoorGate({ width: 3.0, height: 3.0 });
  mtDoor.position.set(atriumX, 0, atriumZ - 1.2);
  mtDoor.rotation.y = Math.PI;
  group.add(mtDoor);

  const mtPad = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.5, 24),
    new THREE.MeshBasicMaterial({ color: 0xeab308, side: THREE.DoubleSide })
  );
  mtPad.rotation.x = -Math.PI / 2;
  mtPad.position.set(atriumX, 0.04, atriumZ - 3.8);
  group.add(mtPad);

  // Little Open Courtyard Garden (the green/yellow patch in the map!) with Swings for the Girls
  const gardenX = 502;
  const gardenZ = -185;
  const mtGardenLawn = new THREE.Mesh(
    new THREE.BoxGeometry(18, 0.14, 11),
    new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.88 })
  );
  mtGardenLawn.position.set(gardenX, 0.07, gardenZ);
  group.add(mtGardenLawn);

  // Build 2 Swing Sets with animated swinging seats
  const swingPivots = [];
  const swingFrameMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45, metalness: 0.4 });
  const swingSeatMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
  for (const sx of [gardenX - 4.2, gardenX + 4.2]) {
    const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 8), swingFrameMat);
    topBar.rotation.z = Math.PI / 2;
    topBar.position.set(sx, 2.8, gardenZ);
    group.add(topBar);
    for (const lx of [sx - 1.7, sx + 1.7]) {
      for (const ang of [-0.24, 0.24]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.95, 8), swingFrameMat);
        leg.position.set(lx, 1.4, gardenZ + Math.sin(ang) * 1.4);
        leg.rotation.x = ang;
        group.add(leg);
      }
    }
    const pivot = new THREE.Group();
    pivot.position.set(sx, 2.8, gardenZ);
    for (const rx of [-0.55, 0.55]) {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.0, 6), ropeMat);
      rope.position.set(rx, -1.0, 0);
      pivot.add(rope);
    }
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.45), swingSeatMat);
    seat.position.set(0, -2.0, 0);
    pivot.add(seat);
    pivot.userData.dynamic = true;
    pivot.userData.phase = sx;
    swingPivots.push(pivot);
    group.add(pivot);
  }

  // Security Barriers & Fence around Mother Teresa Girls Hostel + Female Security Guards
  const barrierPostMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
  const barrierRailMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.45 });
  const addHostelFence = (x1, z1, x2, z2) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const ang = Math.atan2(dx, dz);
    const fGrp = new THREE.Group();
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, len), barrierRailMat);
    r1.position.y = 1.1;
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, len), barrierPostMat);
    r2.position.y = 0.6;
    fGrp.add(r1, r2);
    const cnt = Math.max(2, Math.floor(len / 3.5) + 1);
    for (let i = 0; i < cnt; i++) {
      const t = (i / (cnt - 1) - 0.5) * len;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.3, 0.16), barrierPostMat);
      post.position.set(0, 0.65, t);
      fGrp.add(post);
    }
    fGrp.position.set(cx, 0, cz);
    fGrp.rotation.y = ang;
    group.add(fGrp);
    if (Math.abs(dx) > Math.abs(dz)) collisionManager.addCenteredBox(cx, 0.7, cz, len, 1.4, 0.4, 'exterior', 'Hostel Barrier');
    else collisionManager.addCenteredBox(cx, 0.7, cz, 0.4, 1.4, len, 'exterior', 'Hostel Barrier');
  };

  // Perimeter barriers around Mother Teresa Block (z: -210..-179, x: 443..516) with North entrance opening at x: 473.5..482.5
  addHostelFence(443, -210, 473.5, -210);
  addHostelFence(482.5, -210, 516, -210);
  addHostelFence(443, -210, 443, -179);
  addHostelFence(516, -210, 516, -179);
  addHostelFence(443, -179, 516, -179);

  // Female Security Guards at the North Hostel Entrance (facing -Z toward Jimmy Carter Road)
  for (const [gx, gz, ry] of [
    [474.2, -210.6, Math.PI - 0.15],
    [481.8, -210.6, Math.PI + 0.15],
    [492.0, -210.6, Math.PI],
  ]) {
    const fGuard = createFemaleSecurityGuard();
    fGuard.position.set(gx, 0, gz);
    fGuard.rotation.y = ry;
    group.add(fGuard);
    collisionManager.addCenteredBox(gx, 0.9, gz, 0.7, 1.8, 0.7, 'exterior', 'Female Security Guard');
  }

  // === 5. VIT WOMEN'S INDOOR SPORTS COMPLEX (4 Floors — completely North of VIT Lake) ===
  const wsX = 483;
  const wsZ = -161.5;
  const wsW = 64;
  const wsD = 13;
  const wsH = 16.0; // 4 floors * 4m
  const wsWallMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.62 });
  const wsAccentMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45 });

  const wsBody = new THREE.Mesh(new THREE.BoxGeometry(wsW, wsH, wsD), wsWallMat);
  wsBody.position.set(wsX, wsH / 2, wsZ);
  wsBody.castShadow = true;
  wsBody.receiveShadow = true;
  group.add(wsBody);
  collisionManager.addCenteredBox(wsX, wsH / 2, wsZ, wsW, wsH, wsD, 'exterior', "Women's Indoor Sports Complex");

  for (let f = 0; f < 4; f++) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(wsW + 0.4, 0.4, wsD + 0.4), wsAccentMat);
    band.position.set(wsX, (f + 1) * 4.0, wsZ);
    group.add(band);
    const winStrip = new THREE.Mesh(new THREE.BoxGeometry(wsW - 6, 1.8, wsD + 0.12), glassMat);
    winStrip.position.set(wsX, f * 4.0 + 2.0, wsZ);
    group.add(winStrip);
  }

  const wsSign = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 1.8),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(["VIT WOMEN'S INDOOR SPORTS COMPLEX", '4 FLOORS • BADMINTON • TT • TAEKWONDO • GAMES'], {
        width: 512,
        height: 112,
        bgColor: '#115e59',
        textColor: '#ffffff',
        font: 'bold 20px sans-serif',
      }),
    })
  );
  wsSign.position.set(wsX, 4.9, wsZ - wsD / 2 - 0.12);
  wsSign.rotation.y = Math.PI;
  group.add(wsSign);

  const wsDoor = createDoubleDoorGate({ width: 3.2, height: 3.0 });
  wsDoor.position.set(wsX, 0, wsZ - wsD / 2 - 0.05);
  wsDoor.rotation.y = Math.PI;
  group.add(wsDoor);

  const wsPad = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.5, 24),
    new THREE.MeshBasicMaterial({ color: 0x14b8a6, side: THREE.DoubleSide })
  );
  wsPad.rotation.x = -Math.PI / 2;
  wsPad.position.set(wsX, 0.04, wsZ - wsD / 2 - 2.2);
  group.add(wsPad);

  // Female Security Guard at Women's Sports Complex Entrance
  const wsGuard = createFemaleSecurityGuard();
  wsGuard.position.set(wsX - 2.6, 0, wsZ - wsD / 2 - 1.5);
  wsGuard.rotation.y = Math.PI;
  group.add(wsGuard);
  collisionManager.addCenteredBox(wsX - 2.6, 0.9, wsZ - wsD / 2 - 1.5, 0.7, 1.8, 0.7, 'exterior', 'Female Guard');

  // === 6. JHANSI RANI BLOCK (7-Floor Luxury Women's Hostel — Ground Veg/Non-Veg Mess + 6 Residential Floors) ===
  const jrX = 557;
  const jrZ = -195;
  const jrFloors = 7;
  const jrFloorH = 3.8;
  const jrTotalH = jrFloors * jrFloorH; // 26.6m
  const jrIvoryMat = new THREE.MeshStandardMaterial({ color: 0xfbf6ee, bumpMap: hostelBump, bumpScale: 0.025, roughness: 0.68 });
  const jrRoyalMat = new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.62 });
  const jrGoldMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35, metalness: 0.55 });
  const jrAcMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.25 });

  const addJRWing = (cx, cz, w, d) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(w, jrTotalH, d), jrIvoryMat);
    wing.position.set(cx, jrTotalH / 2, cz);
    wing.castShadow = true;
    wing.receiveShadow = true;
    group.add(wing);
    collisionManager.addCenteredBox(cx, jrTotalH / 2, cz, w, jrTotalH, d, 'exterior', 'Jhansi Rani Block');

    const jrSpecs = [];
    for (let f = 0; f < jrFloors; f++) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.38, 0.32, d + 0.38), jrRoyalMat);
      band.position.set(cx, (f + 1) * jrFloorH, cz);
      group.add(band);

      const fy = f * jrFloorH + 2.0;
      const numWinX = Math.max(1, Math.floor((w - 3) / 4.2));
      for (let i = 0; i < numWinX; i++) {
        const wx = cx - ((numWinX - 1) * 4.0) / 2 + i * 4.0;
        if (Math.abs(wx - 557) < 4.6) continue;
        jrSpecs.push({ x: wx, y: fy, z: cz - d / 2 - 0.01, ry: Math.PI, w: 2.1, h: 1.55 });
        jrSpecs.push({ x: wx, y: fy, z: cz + d / 2 + 0.01, ry: 0, w: 2.1, h: 1.55 });

        if (f > 0 && f % 2 === 1 && i % 2 === 0) {
          const ac = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.45, 0.28), jrAcMat);
          ac.position.set(wx + 1.25, fy - 1.15, cz - d / 2 - 0.16);
          group.add(ac);
        }
      }
      const numWinZ = Math.max(1, Math.floor((d - 3) / 4.2));
      for (let j = 0; j < numWinZ; j++) {
        const wz = cz - ((numWinZ - 1) * 4.0) / 2 + j * 4.0;
        jrSpecs.push({ x: cx - w / 2 - 0.01, y: fy, z: wz, ry: -Math.PI / 2, w: 2.1, h: 1.55 });
        jrSpecs.push({ x: cx + w / 2 + 0.01, y: fy, z: wz, ry: Math.PI / 2, w: 2.1, h: 1.55 });
      }
    }
    createDetailedWindowBatch(group, jrSpecs, 0xd97706);
  };

  // Articulated non-square map silhouette enclosing a central courtyard
  addJRWing(533, -193.5, 11, 20);  // West wing
  addJRWing(557, -203.5, 40, 9.5); // Center-North stepped pavilion
  addJRWing(581, -192.0, 11, 21);  // East wing
  addJRWing(558, -184.5, 56, 8.5); // South wing

  // Signature Rounded North-East Turrets (matching map!)
  for (const [tcx, tcz] of [[575.5, -203.0], [583.5, -199.5], [534.5, -201.5]]) {
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, jrTotalH + 1.0, 20), jrIvoryMat);
    turret.position.set(tcx, (jrTotalH + 1.0) / 2, tcz);
    turret.castShadow = true;
    group.add(turret);
    collisionManager.addCenteredBox(tcx, jrTotalH / 2, tcz, 9.2, jrTotalH, 9.2, 'exterior', 'JR Turret');
    for (let f = 0; f < jrFloors; f++) {
      const tBand = new THREE.Mesh(new THREE.CylinderGeometry(4.78, 4.78, 0.3, 20), jrRoyalMat);
      tBand.position.set(tcx, (f + 1) * jrFloorH, tcz);
      group.add(tBand);
    }
  }

  // Grand Gold-Framed Glass Atrium & Portico facing North (-Z toward Hostel Loop / Jimmy Carter Rd)
  const jrAtriumX = 557;
  const jrAtriumZ = -208.2;
  const jrFrame = new THREE.Mesh(new THREE.BoxGeometry(9.0, jrTotalH + 1.6, 2.2), jrGoldMat);
  jrFrame.position.set(jrAtriumX, (jrTotalH + 1.6) / 2, jrAtriumZ);
  jrFrame.castShadow = true;
  const jrGlass = new THREE.Mesh(new THREE.BoxGeometry(7.2, jrTotalH + 0.4, 2.35), mtAtriumMat);
  jrGlass.position.set(jrAtriumX, jrTotalH / 2 + 0.5, jrAtriumZ);
  group.add(jrFrame, jrGlass);

  const jrPortico = new THREE.Mesh(new THREE.BoxGeometry(11, 0.65, 5.8), jrIvoryMat);
  jrPortico.position.set(jrAtriumX, 4.2, jrAtriumZ - 3.0);
  jrPortico.castShadow = true;
  group.add(jrPortico);
  for (const px of [jrAtriumX - 4.5, jrAtriumX + 4.5]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 4.2, 10), jrGoldMat);
    col.position.set(px, 2.1, jrAtriumZ - 5.4);
    group.add(col);
  }

  const jrSign = new THREE.Mesh(
    new THREE.PlaneGeometry(10.2, 1.45),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['JHANSI RANI BLOCK', "LUXURY WOMEN'S HOSTEL (7 FLOORS)"], {
        width: 512,
        height: 128,
        bgColor: '#881337',
        textColor: '#fef08a',
        font: 'bold 28px Georgia, serif',
      }),
    })
  );
  jrSign.position.set(jrAtriumX, 5.2, jrAtriumZ - 6.0);
  jrSign.rotation.y = Math.PI;
  group.add(jrSign);

  const jrDoor = createDoubleDoorGate({ width: 3.0, height: 3.0 });
  jrDoor.position.set(jrAtriumX, 0, jrAtriumZ - 1.2);
  jrDoor.rotation.y = Math.PI;
  group.add(jrDoor);

  const jrPad = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.5, 24),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide })
  );
  jrPad.rotation.x = -Math.PI / 2;
  jrPad.position.set(jrAtriumX, 0.04, jrAtriumZ - 3.8);
  group.add(jrPad);

  // Perimeter Security Barriers & Female Security Guards at Jhansi Rani Block Entrance
  addHostelFence(524, -210, 552.5, -210);
  addHostelFence(561.5, -210, 590, -210);
  addHostelFence(524, -210, 524, -179);
  addHostelFence(590, -210, 590, -179);
  addHostelFence(524, -179, 590, -179);

  for (const [gx, gz, ry] of [
    [553.2, -210.6, Math.PI - 0.15],
    [560.8, -210.6, Math.PI + 0.15],
    [570.0, -210.6, Math.PI],
  ]) {
    const fGuard = createFemaleSecurityGuard();
    fGuard.position.set(gx, 0, gz);
    fGuard.rotation.y = ry;
    group.add(fGuard);
    collisionManager.addCenteredBox(gx, 0.9, gz, 0.7, 1.8, 0.7, 'exterior', 'Female Security Guard');
  }

  const eastExt = buildEastHostelsExtension(collisionManager);
  group.add(eastExt.group);

  // === 7. EAST HOSTELS OUTDOOR COURTS & L-SHAPED SWIMMING POOL (x: 522..594, z: -168..-138, matching OSM map) ===
  const eastCourtPlinth = new THREE.Mesh(
    new THREE.BoxGeometry(28, 0.14, 24),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.75 })
  );
  eastCourtPlinth.position.set(540, 0.07, -153);
  const eastCourtSurf = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 18),
    new THREE.MeshStandardMaterial({ map: createTennisCourtTexture(), roughness: 0.7 })
  );
  eastCourtSurf.rotation.x = -Math.PI / 2;
  eastCourtSurf.position.set(540, 0.15, -153);
  const ecNet = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.95, 11.4),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.75 })
  );
  ecNet.position.set(540, 0.62, -153);
  const eastVolleySurf = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 8),
    new THREE.MeshStandardMaterial({ map: createVolleyballCourtTexture(false), roughness: 0.85 })
  );
  eastVolleySurf.rotation.x = -Math.PI / 2;
  eastVolleySurf.position.set(540, 0.15, -140.5);
  group.add(eastCourtPlinth, eastCourtSurf, ecNet, eastVolleySurf);

  // Elevated L-Shaped Outdoor Hostel Swimming Pool (x: 562..594, z: -165..-138; Deck y=1.40, Surface y=1.32, Floor y=0.16 -> 1.16m depth!)
  const ePoolDeckY = 1.40;
  const ePoolSurfY = 1.32;
  const eDeckMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.62 });
  const addEPDeck = (x1, x2, z1, z2) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1, ePoolDeckY, z2 - z1), eDeckMat);
    m.position.set((x1 + x2) / 2, ePoolDeckY / 2, (z1 + z2) / 2);
    group.add(m);
    collisionManager.addFloor(x1, x2, z1, z2, ePoolDeckY, 'exterior');
  };
  // Basin spans x: 566..590, z: -161..-142; deck rings outside + steps on West side (562..566, -158..-146)
  addEPDeck(562, 566, -165, -138);
  addEPDeck(590, 594, -165, -138);
  addEPDeck(566, 590, -165, -161);
  addEPDeck(566, 590, -142, -138);
  collisionManager.addRamp(557, 562, -156, -146, 'x', 557, 562, 0, ePoolDeckY, 'exterior');
  for (let s = 0; s < 5; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.0, (s + 1) * (ePoolDeckY / 5), 10), eDeckMat);
    step.position.set(557.5 + s, ((s + 1) * (ePoolDeckY / 5)) / 2, -151);
    group.add(step);
  }
  const eBedMat = new THREE.MeshStandardMaterial({ map: createPoolTileTexture(false, 6, 5), roughness: 0.35 });
  if (waterSystem) applyUnderwaterCaustics(eBedMat, waterSystem.sharedUniforms, ePoolSurfY);
  const eBed = new THREE.Mesh(new THREE.PlaneGeometry(24, 19), eBedMat);
  eBed.rotation.x = -Math.PI / 2;
  eBed.position.set(578, 0.16, -151.5);
  group.add(eBed);
  collisionManager.addFloor(566, 590, -161, -142, 0.16, 'exterior');

  const eBounds = { minX: 566, maxX: 590, minZ: -161, maxZ: -142 };
  const eWaterMat = waterSystem
    ? waterSystem.createWaterMaterial({
        shallowColor: 0x38d9f5,
        deepColor: 0x03507a,
        waveAmp: 0.032,
        waveFreq: 1.2,
        isPool: true,
        bounds: eBounds,
      })
    : new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 });
  const eWater = new THREE.Mesh(new THREE.PlaneGeometry(24, 19, 24, 18), eWaterMat);
  eWater.rotation.x = -Math.PI / 2;
  eWater.position.set(578, ePoolSurfY, -151.5);
  group.add(eWater);

  if (waterSystem) {
    waterSystem.registerWaterVolume({
      id: 'east-hostels-pool',
      surfaceY: ePoolSurfY,
      bedY: 0.16,
      deepBedY: 0.16,
      bounds: eBounds,
      swimEnabled: true,
      canSubmerge: true,
      waveAmp: 0.032,
      waveFreq: 1.2,
      exitPads: [{ x: 566.5, z: -151.5, r: 1.4 }],
    });
    const fRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.12, 10, 18),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.35 })
    );
    fRing.rotation.x = Math.PI / 2;
    fRing.position.set(576, ePoolSurfY + 0.1, -150);
    fRing.userData.dynamic = true;
    group.add(fRing);
    waterSystem.registerBuoyantObject({
      mesh: fRing,
      radius: 0.38,
      buoyancy: 22.0,
      bounds: eBounds,
      surfaceY: ePoolSurfY,
      waveAmp: 0.032,
      waveFreq: 1.2,
    });
  }

  // Animate Mother Teresa Courtyard Swings
  group.userData.update = (dt, elapsed) => {
    for (let i = 0; i < swingPivots.length; i++) {
      swingPivots[i].rotation.x = Math.sin(elapsed * 2.1 + swingPivots[i].userData.phase) * 0.34;
    }
  };

  return {
    group,
    triggers: [
      {
        id: 'tt-annexe-enter',
        position: new THREE.Vector3(ttAnnexeX - 7.6, 0, ttAnnexeZ),
        radius: 3.0,
        label: "Enter TT Annexe (Teacher's Cabins)",
        action: 'enter-interior',
        targetInterior: 'ttAnnexe',
        returnSpawn: new THREE.Vector3(ttAnnexeX - 9.2, 0, ttAnnexeZ),
      },
      {
        id: 'balaji-bookstore-enter',
        position: new THREE.Vector3(balajiSideX - 1.6, 0, bz),
        radius: 3.0,
        label: 'Enter Balaji Book Stores (Stationery & Books)',
        action: 'enter-interior',
        targetInterior: 'balajiBookStore',
        returnSpawn: new THREE.Vector3(balajiSideX - 3.2, 0, bz),
      },
      {
        id: 'mother-teresa-enter',
        position: new THREE.Vector3(atriumX, 0, atriumZ - 3.8),
        radius: 3.2,
        label: 'Enter Mother Teresa Block (5-Floor Girls Hostel)',
        action: 'enter-interior',
        targetInterior: 'motherTeresaHostel',
        returnSpawn: new THREE.Vector3(atriumX, 0, atriumZ - 7.2),
      },
      {
        id: 'women-sports-enter',
        position: new THREE.Vector3(wsX, 0, wsZ - wsD / 2 - 2.2),
        radius: 3.2,
        label: "Enter VIT Women's Indoor Sports Complex (4 Floors)",
        action: 'enter-interior',
        targetInterior: 'womenSportsComplex',
        returnSpawn: new THREE.Vector3(wsX, 0, wsZ - wsD / 2 - 4.0),
      },
      {
        id: 'jhansi-rani-enter',
        position: new THREE.Vector3(jrAtriumX, 0, jrAtriumZ - 3.8),
        radius: 3.2,
        label: 'Enter Jhansi Rani Block (7-Floor Luxury Women Hostel)',
        action: 'enter-interior',
        targetInterior: 'jhansiRaniHostel',
        returnSpawn: new THREE.Vector3(jrAtriumX, 0, jrAtriumZ - 7.2),
      },
      ...eastExt.triggers,
    ],
    landmarks: [
      { name: 'TT Annexe', x: ttAnnexeX, z: ttAnnexeZ, w: 12, d: 24, color: '#e7dfd3' },
      { name: 'Balaji Book Stores', x: bx, z: bz, w: 15, d: 13, color: '#dc2626' },
      { name: 'Mother Teresa Block', x: mtX, z: mtZ, w: 64, d: 28, color: '#eab308' },
      { name: 'Jhansi Rani Block', x: jrX, z: jrZ, w: 62, d: 28, color: '#be123c' },
      { name: "Women's Indoor Sports", x: wsX, z: wsZ, w: wsW, d: wsD, color: '#14b8a6' },
      { name: 'Hostel Courts & Pool', x: 564, z: -152, w: 62, d: 28, color: '#0ea5e9' },
      ...eastExt.landmarks,
    ],
  };
}
