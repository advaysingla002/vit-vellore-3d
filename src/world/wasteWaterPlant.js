import * as THREE from 'three';
import {
  createBrickPaverTexture,
  createDirtGritBumpTexture,
  createDirtGritTexture,
  createPlasterBumpTexture,
  createPlasterNormalTexture,
  createRoadLaneTexture,
  createSignTexture,
  createWindowGlassTexture,
} from '../core/textures.js';
import { createDoubleDoorGate } from '../core/doors.js';
import { createDetailedWindowBatch } from '../core/architectureHelpers.js';
import { createCollegeStudent } from '../core/realisticCharacters.js';

function createSolarPanelTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0f2347';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 128);
    ctx.stroke();
  }
  for (let y = 0; y <= 128; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCorrugatedIndustrialTex(c1, c2, rx = 8, ry = 2) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  for (let x = 0; x < 256; x += 8) {
    ctx.fillStyle = (x / 8) % 2 === 0 ? c1 : c2;
    ctx.fillRect(x, 0, 8, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHazardStripeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#18181b';
  for (let i = -64; i < 320; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 64);
    ctx.lineTo(i + 16, 64);
    ctx.lineTo(i + 48, 0);
    ctx.lineTo(i + 32, 0);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWaterSurfaceTexture(hexBase, hexHighlight) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = hexBase;
  ctx.fillRect(0, 0, 256, 256);
  let seed = 4192;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = hexHighlight;
    ctx.globalAlpha = 0.08 + rand() * 0.14;
    ctx.beginPath();
    ctx.ellipse(rand() * 256, rand() * 256, 10 + rand() * 26, 4 + rand() * 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the powered 2-floor VIT Sewage Treatment (STP) & Solid Waste Management Complex
 * covering the large compound West of x = 480 (S2 Road) and East of relocated MH Office
 * (x: 412..472, z: -342..-260).
 */
export function buildWasteWaterManagementPlant(collisionManager) {
  const group = new THREE.Group();
  group.name = 'WasteWaterManagementPlant';

  const animatedScrapers = [];
  const animatedAerators = [];
  const statusBeacons = [];
  const waterTexList = [];
  let simTime = 0;

  const minX = 412;
  const maxX = 472;
  const minZ = -342;
  const maxZ = -260;
  const compW = maxX - minX; // 60m
  const compD = maxZ - minZ; // 82m
  const compCX = (minX + maxX) / 2; // 442
  const compCZ = (minZ + maxZ) / 2; // -301

  // Shared 4K Industrial Materials
  const plasterNorm = createPlasterNormalTexture(8, 4);
  const plasterBump = createPlasterBumpTexture(8, 4);
  const concreteYardMat = new THREE.MeshStandardMaterial({
    map: createDirtGritTexture(10, 8),
    bumpMap: createDirtGritBumpTexture(10, 8),
    bumpScale: 0.08,
    color: 0x9ca3af,
    roughness: 0.88,
  });
  const concreteTankMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    normalMap: plasterNorm,
    normalScale: new THREE.Vector2(0.4, 0.4),
    roughness: 0.78,
  });
  const wallWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    normalMap: plasterNorm,
    normalScale: new THREE.Vector2(0.32, 0.32),
    bumpMap: plasterBump,
    bumpScale: 0.015,
    roughness: 0.72,
  });
  const accentTealMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.52, metalness: 0.18 });
  const steelFrameMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.36 });
  const safetyYellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45, metalness: 0.25 });
  const hazardMat = new THREE.MeshStandardMaterial({ map: createHazardStripeTexture(), roughness: 0.6 });
  const walkwayMat = new THREE.MeshStandardMaterial({ map: createBrickPaverTexture(8, 4), roughness: 0.8 });
  const roofSheetMat = new THREE.MeshStandardMaterial({
    map: createCorrugatedIndustrialTex('#334155', '#475569', 10, 2),
    metalness: 0.45,
    roughness: 0.45,
    side: THREE.DoubleSide,
  });
  const solarMat = new THREE.MeshPhysicalMaterial({
    map: createSolarPanelTexture(),
    roughness: 0.12,
    metalness: 0.65,
    clearcoat: 1.0,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x163a5f,
    map: createWindowGlassTexture('#16324f'),
    roughness: 0.06,
    metalness: 0.72,
    clearcoat: 1.0,
    envMapIntensity: 2.2,
  });

  // Pipe color codes (STP standard)
  const pipeRawMat = new THREE.MeshStandardMaterial({ color: 0x78350f, metalness: 0.35, roughness: 0.5 });
  const pipeTreatedMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.4, roughness: 0.42 });
  const pipeBiogasMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.35, roughness: 0.45 });
  const pipeReclaimMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, metalness: 0.35, roughness: 0.45 });

  // === 1. HEAVY-DUTY PAVED COMPOUND YARD, PERIMETER WALL & GATE OFF S2 ROAD (x = 480) ===
  const yardSlab = new THREE.Mesh(new THREE.BoxGeometry(compW, 0.1, compD), concreteYardMat);
  yardSlab.position.set(compCX, 0.05, compCZ);
  yardSlab.receiveShadow = true;
  group.add(yardSlab);

  // Asphalt Service Apron Linking Compound (x=472) seamlessly down to S2 Road (x=476.5) & Interior Maneuvering Lane
  const s2Approach = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 11.5),
    new THREE.MeshStandardMaterial({ map: createRoadLaneTexture(1), roughness: 0.84 })
  );
  s2Approach.rotation.x = -Math.PI / 2;
  s2Approach.position.set(474.4, 0.022, -296.5);
  s2Approach.receiveShadow = true;
  group.add(s2Approach);

  const gateRoad = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 10.5),
    new THREE.MeshStandardMaterial({ map: createRoadLaneTexture(2), roughness: 0.84 })
  );
  gateRoad.rotation.x = -Math.PI / 2;
  gateRoad.position.set(463, 0.115, -296.5);
  gateRoad.receiveShadow = true;
  group.add(gateRoad);

  const internalRoad = new THREE.Mesh(
    new THREE.PlaneGeometry(54, 8.0),
    new THREE.MeshStandardMaterial({ map: createRoadLaneTexture(6), roughness: 0.85 })
  );
  internalRoad.rotation.x = -Math.PI / 2;
  internalRoad.position.set(442, 0.112, -303);
  internalRoad.receiveShadow = true;
  group.add(internalRoad);

  // Perimeter Security Wall with Wide Open Vehicle Gate at East Edge (z: -304..-290)
  const addBoundaryWall = (x1, z1, x2, z2) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const ang = Math.atan2(x2 - x1, z2 - z1);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.75, len), concreteTankMat);
    wall.position.set(cx, 0.875, cz);
    wall.rotation.y = ang;
    wall.castShadow = true;
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, len), safetyYellowMat);
    rail.position.set(cx, 1.85, cz);
    rail.rotation.y = ang;
    group.add(wall, rail);
    if (collisionManager) {
      if (Math.abs(x2 - x1) > Math.abs(z2 - z1)) {
        collisionManager.addCenteredBox(cx, 0.9, cz, len, 1.8, 0.5, 'exterior', 'STP Boundary Wall');
      } else {
        collisionManager.addCenteredBox(cx, 0.9, cz, 0.5, 1.8, len, 'exterior', 'STP Boundary Wall');
      }
    }
  };
  addBoundaryWall(minX, minZ, maxX, minZ); // North
  addBoundaryWall(minX, maxZ, maxX, maxZ); // South
  addBoundaryWall(minX, minZ, minX, maxZ); // West
  addBoundaryWall(maxX, minZ, maxX, -304); // East North-of-Gate
  addBoundaryWall(maxX, -289, maxX, maxZ); // East South-of-Gate

  // Gate Portal Gantry & Security / Weighbridge Booth at (469, -296.5)
  for (const gz of [-304.2, -288.8]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.75, 5.2, 0.75), accentTealMat);
    post.position.set(maxX, 2.6, gz);
    post.castShadow = true;
    group.add(post);
  }
  const gateHeader = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.45, 16.5), steelFrameMat);
  gateHeader.position.set(maxX, 5.1, -296.5);
  gateHeader.castShadow = true;
  group.add(gateHeader);
  const gateSign = new THREE.Mesh(
    new THREE.PlaneGeometry(14.8, 1.15),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['VIT WATER, GARBAGE WASTE & SEWAGE TREATMENT PLANT', '2-FLOOR BIOGAS & SOLAR POWERED STP • 1.5 MLD ZERO-DISCHARGE'], {
        width: 1024,
        height: 112,
        bgColor: '#0f172a',
        textColor: '#facc15',
        font: 'bold 26px sans-serif',
        borderColor: '#38bdf8',
      }),
    })
  );
  gateSign.position.set(maxX + 0.58, 5.1, -296.5);
  gateSign.rotation.y = Math.PI / 2;
  group.add(gateSign);

  const secBooth = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.8, 3.2), wallWhiteMat);
  secBooth.position.set(468.5, 1.4, -286.2);
  secBooth.castShadow = true;
  const boothWin = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.2, 2.2), glassMat);
  boothWin.position.set(470.25, 1.75, -286.2);
  group.add(secBooth, boothWin);
  if (collisionManager) collisionManager.addCenteredBox(468.5, 1.4, -286.2, 3.4, 2.8, 3.2, 'exterior', 'STP Weighbridge Booth');

  // === 2. MAIN 2-FLOOR GARBAGE SORTING, BIO-COMPOST & SCADA POWER BUILDING (x=431, z=-327, 34m x 18m, 2 Floors) ===
  const bX = 431;
  const bZ = -327;
  const bW = 34;
  const bD = 18;
  const floor1H = 5.4;
  const floor2H = 4.8;
  const totalBH = floor1H + floor2H; // 10.2m

  const bGroup = new THREE.Group();
  bGroup.position.set(bX, 0.1, bZ);
  group.add(bGroup);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(bW + 1.2, 0.35, bD + 1.2), concreteTankMat);
  plinth.position.y = 0.175;
  const apron = new THREE.Mesh(new THREE.BoxGeometry(bW + 2, 0.08, 6.5), walkwayMat);
  apron.position.set(0, 0.04, bD / 2 + 3.25);
  bGroup.add(plinth, apron);

  // Floor 1 Solid Shell + Recessed Industrial Loading Bays Facing South (+Z)
  const f1Main = new THREE.Mesh(new THREE.BoxGeometry(bW, floor1H, bD), wallWhiteMat);
  f1Main.position.set(0, floor1H / 2 + 0.35, 0);
  f1Main.castShadow = true;
  f1Main.receiveShadow = true;
  bGroup.add(f1Main);

  // 3 Wide Garbage & Recycling Sorting Bay Shutters (Ground Floor South Face)
  const bayMat = new THREE.MeshStandardMaterial({
    map: createCorrugatedIndustrialTex('#334155', '#1e293b', 4, 2),
    metalness: 0.55,
    roughness: 0.4,
  });
  [-11.5, -3.5, 4.5].forEach((bx, idx) => {
    const shutter = new THREE.Mesh(new THREE.BoxGeometry(6.0, 4.1, 0.2), bayMat);
    shutter.position.set(bx, 2.4, bD / 2 + 0.06);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.32, 0.45), hazardMat);
    frame.position.set(bx, 4.6, bD / 2 + 0.16);
    const baySign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.4, 0.55),
      new THREE.MeshBasicMaterial({
        map: createSignTexture([
          ['BAY 1: ORGANIC & BIO-WASTE', 'BAY 2: PLASTIC & RECYCLING', 'BAY 3: BALER & E-WASTE'][idx],
        ], { width: 512, height: 64, bgColor: ['#14532d', '#1e3a8a', '#78350f'][idx], textColor: '#ffffff', font: 'bold 24px sans-serif' }),
      })
    );
    baySign.position.set(bx, 5.15, bD / 2 + 0.25);
    bGroup.add(shutter, frame, baySign);
  });

  // East Wing Ground Floor SCADA Lobby Double Door
  const lobbyDoor = createDoubleDoorGate({ width: 3.4, height: 3.2, style: 'glass-brass' });
  lobbyDoor.position.set(12.2, 0.35, bD / 2 + 0.08);
  bGroup.add(lobbyDoor);

  // Floor 2 Slab Band + Upper SCADA Control Room & Laboratories (5.75m .. 10.55m)
  const slabMid = new THREE.Mesh(new THREE.BoxGeometry(bW + 1.0, 0.42, bD + 3.2), accentTealMat);
  slabMid.position.set(0, floor1H + 0.35, 1.0);
  slabMid.castShadow = true;
  const f2Body = new THREE.Mesh(new THREE.BoxGeometry(bW - 0.6, floor2H, bD - 0.6), wallWhiteMat);
  f2Body.position.set(0, floor1H + floor2H / 2 + 0.56, 0);
  f2Body.castShadow = true;
  f2Body.receiveShadow = true;
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(bW + 0.8, 0.45, bD + 0.8), accentTealMat);
  roofCap.position.set(0, totalBH + 0.56, 0);
  bGroup.add(slabMid, f2Body, roofCap);

  // Floor 2 Exterior Inspection Balcony Catwalk + Yellow Safety Railings & External Steel Staircase
  const catwalkRailF = new THREE.Mesh(new THREE.BoxGeometry(bW + 0.6, 0.08, 0.08), safetyYellowMat);
  catwalkRailF.position.set(0, floor1H + 1.45, bD / 2 + 2.45);
  bGroup.add(catwalkRailF);
  for (let rx = -bW / 2; rx <= bW / 2; rx += 3.5) {
    const rPost = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.1, 0.08), safetyYellowMat);
    rPost.position.set(rx, floor1H + 0.9, bD / 2 + 2.45);
    bGroup.add(rPost);
  }
  // Exterior Steel Staircase climbing from Ground to Floor 2 Balcony (East End)
  for (let st = 0; st < 14; st++) {
    const tread = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 0.42), steelFrameMat);
    tread.position.set(bW / 2 + 1.0, 0.5 + st * 0.38, bD / 2 - 4.5 + st * 0.48);
    bGroup.add(tread);
  }
  const stairStringer = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.25, 8.6), safetyYellowMat);
  stairStringer.position.set(bW / 2 + 1.8, 3.0, bD / 2 - 1.2);
  stairStringer.rotation.x = -0.68;
  bGroup.add(stairStringer);

  // 2nd Floor Continuous SCADA Observation Windows (all 4 sides)
  const winSpecs = [];
  for (let wx = -bW / 2 + 3; wx <= bW / 2 - 3; wx += 4.2) {
    winSpecs.push({ x: bX + wx, y: floor1H + 3.0, z: bZ + bD / 2 - 0.28, ry: 0, w: 3.1, h: 2.3 });
    winSpecs.push({ x: bX + wx, y: floor1H + 3.0, z: bZ - bD / 2 + 0.28, ry: Math.PI, w: 3.1, h: 2.3 });
  }
  for (let wz = -bD / 2 + 3; wz <= bD / 2 - 3; wz += 4.2) {
    winSpecs.push({ x: bX - bW / 2 + 0.28, y: floor1H + 3.0, z: bZ + wz, ry: -Math.PI / 2, w: 2.8, h: 2.3 });
    winSpecs.push({ x: bX + bW / 2 - 0.28, y: floor1H + 3.0, z: bZ + wz, ry: Math.PI / 2, w: 2.8, h: 2.3 });
  }
  createDetailedWindowBatch(group, winSpecs, 0x0f172a);

  // Roof Solar PV Farm (12 Tilted Panels) + Rooftop Signage + Chillers
  for (let sx = -13; sx <= 13; sx += 5.2) {
    for (const sz of [-4.6, 1.6]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.1, 4.2), solarMat);
      panel.position.set(sx, totalBH + 1.3, sz);
      panel.rotation.x = 0.28;
      panel.castShadow = true;
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.75, 0.18), steelFrameMat);
      strut.position.set(sx, totalBH + 0.95, sz);
      bGroup.add(panel, strut);
    }
  }
  const mainPlantSign = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 2.2),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['VIT SOLID WASTE, BIOGAS & SEWAGE TREATMENT PLANT', 'SCADA WATER LAB • COMPOSTING • SOLAR + BIOGAS POWERED'], {
        width: 1024,
        height: 128,
        bgColor: '#0f766e',
        textColor: '#fef08a',
        font: 'bold 28px sans-serif',
        borderColor: '#ffffff',
      }),
    })
  );
  mainPlantSign.position.set(0, totalBH + 2.1, bD / 2 + 0.35);
  bGroup.add(mainPlantSign);

  // Color-Coded Garbage Segregation Dumpsters & Hydraulic Baler Hopper outside Floor 1 Bays
  [
    { x: -13.0, col: 0x16a34a, lbl: 'ORGANIC / BIO' },
    { x: -7.5, col: 0x2563eb, lbl: 'PLASTIC / DRY' },
    { x: -1.5, col: 0xeab308, lbl: 'METAL / E-WASTE' },
    { x: 4.5, col: 0x475569, lbl: 'INERT REJECT' },
  ].forEach((bin) => {
    const skip = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.45, 2.0), new THREE.MeshStandardMaterial({ color: bin.col, roughness: 0.5 }));
    skip.position.set(bin.x, 0.75, bD / 2 + 2.0);
    skip.castShadow = true;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.14, 2.15), steelFrameMat);
    lid.position.set(bin.x, 1.5, bD / 2 + 2.0);
    bGroup.add(skip, lid);
  });

  if (collisionManager) {
    collisionManager.addCenteredBox(bX, totalBH / 2, bZ, bW, totalBH, bD, 'exterior', 'VIT Waste & STP Main Building');
  }

  // === 3. BIOGAS DIGESTER & POWER CHP GENSET YARD (x=451..470, z=-340..-315) ===
  // 3A. Anaerobic Biogas Digester Dome Tank
  const digX = 460;
  const digZ = -333;
  const digTank = new THREE.Mesh(new THREE.CylinderGeometry(5.0, 5.0, 5.0, 24), concreteTankMat);
  digTank.position.set(digX, 2.6, digZ);
  digTank.castShadow = true;
  const digDome = new THREE.Mesh(
    new THREE.SphereGeometry(5.05, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.42, metalness: 0.2 })
  );
  digDome.position.set(digX, 5.1, digZ);
  digDome.scale.set(1, 0.55, 1);
  digDome.castShadow = true;
  group.add(digTank, digDome);
  if (collisionManager) collisionManager.addCenteredBox(digX, 3.8, digZ, 10.2, 7.6, 10.2, 'exterior', 'Biogas Digester');

  // 3B. Dual Powered Biogas CHP Generator Skids + Transformer Yard
  [456, 464.5].forEach((gx, idx) => {
    const genPad = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.25, 7.2), concreteTankMat);
    genPad.position.set(gx, 0.22, -320);
    const genset = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 2.6, 5.6),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.4, metalness: 0.45 })
    );
    genset.position.set(gx, 1.65, -320);
    genset.castShadow = true;
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 3.4, 12), steelFrameMat);
    stack.position.set(gx, 4.4, -321.5);
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0x22c55e })
    );
    beacon.position.set(gx + 1.6, 3.15, -317.6);
    beacon.userData.dynamic = true;
    statusBeacons.push(beacon);
    group.add(genPad, genset, stack, beacon);
    if (collisionManager) collisionManager.addCenteredBox(gx, 1.6, -320, 4.8, 3.2, 6.2, 'exterior', `Biogas Generator ${idx + 1}`);
  });
  const powerSign = new THREE.Mesh(
    new THREE.PlaneGeometry(11.5, 1.1),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['BIOGAS CHP & SOLAR POWER HOUSE', '450 kW WASTE-TO-ENERGY GRID'], {
        width: 768, height: 96, bgColor: '#14532d', textColor: '#fef08a', font: 'bold 26px sans-serif', borderColor: '#facc15',
      }),
    })
  );
  powerSign.position.set(460.2, 3.8, -316.0);
  group.add(powerSign);

  // === 4. FULL SEWAGE WATER TREATMENT PLANT (STP) TANK FARM (z = -296..-265) ===
  function buildCircularClarifier(cx, cz, rad, labelText) {
    const tank = new THREE.Group();
    tank.position.set(cx, 0.1, cz);
    const wallH = 2.4;
    const outerWall = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad + 0.25, wallH, 32, 1, true), concreteTankMat);
    outerWall.position.y = wallH / 2;
    outerWall.castShadow = true;
    outerWall.receiveShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.26, 8, 32), concreteTankMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = wallH;

    const wTex = createWaterSurfaceTexture('#0e7490', '#67e8f9');
    waterTexList.push(wTex);
    const waterDisc = new THREE.Mesh(
      new THREE.CircleGeometry(rad - 0.2, 32),
      new THREE.MeshPhysicalMaterial({ map: wTex, roughness: 0.12, metalness: 0.2, clearcoat: 0.9 })
    );
    waterDisc.rotation.x = -Math.PI / 2;
    waterDisc.position.y = wallH - 0.35;

    const centerPier = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.3, wallH + 0.9, 16), concreteTankMat);
    centerPier.position.y = (wallH + 0.9) / 2;

    // Animated Rotating Clarifier Scraper Truss Bridge
    const bridge = new THREE.Group();
    bridge.position.y = wallH + 0.35;
    bridge.userData.dynamic = true;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(rad * 1.92, 0.22, 1.15), steelFrameMat);
    beam.castShadow = true;
    const driveMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.85, 12), accentTealMat);
    driveMotor.position.y = 0.55;
    for (const rZ of [-0.52, 0.52]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(rad * 1.9, 0.06, 0.06), safetyYellowMat);
      rail.position.set(0, 0.95, rZ);
      bridge.add(rail);
    }
    bridge.add(beam, driveMotor);
    animatedScrapers.push(bridge);

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 0.72),
      new THREE.MeshBasicMaterial({
        map: createSignTexture([labelText], { width: 512, height: 80, bgColor: '#0c4a6e', textColor: '#e0f2fe', font: 'bold 26px sans-serif' }),
      })
    );
    sign.position.set(0, wallH + 0.65, rad + 0.35);

    tank.add(outerWall, rim, waterDisc, centerPier, bridge, sign);
    group.add(tank);
    if (collisionManager) collisionManager.addCenteredBox(cx, wallH / 2, cz, rad * 1.95, wallH + 0.8, rad * 1.95, 'exterior', labelText);
  }

  // Primary & Secondary Clarifiers (x=422, z=-273 and x=461.5, z=-273)
  buildCircularClarifier(461.5, -273, 7.6, 'SECONDARY CLARIFIER TANK');
  buildCircularClarifier(422.0, -273, 7.0, 'PRIMARY CLARIFIER & GRIT');

  // Central Multi-Cell MBBR Biological Aeration Basin (x=441.5, z=-273, 22m x 14m)
  const aerX = 441.5;
  const aerZ = -273;
  const aerW = 22;
  const aerD = 14;
  const aerH = 2.45;
  const aerGroup = new THREE.Group();
  aerGroup.position.set(aerX, 0.1, aerZ);
  group.add(aerGroup);

  const basinOuter = new THREE.Mesh(new THREE.BoxGeometry(aerW, aerH, aerD), concreteTankMat);
  basinOuter.position.y = aerH / 2;
  basinOuter.castShadow = true;
  basinOuter.receiveShadow = true;
  aerGroup.add(basinOuter);

  const aerWaterTex = createWaterSurfaceTexture('#0891b2', '#ecfeff');
  waterTexList.push(aerWaterTex);
  const aerWaterMat = new THREE.MeshPhysicalMaterial({ map: aerWaterTex, roughness: 0.18, clearcoat: 0.85 });

  // 3 Interconnected Aerated Treatment Cells with Spinning Surface Aerators + Inspection Bridges
  [-6.8, 0, 6.8].forEach((cxOff, idx) => {
    const cellWater = new THREE.Mesh(new THREE.PlaneGeometry(5.6, aerD - 1.4), aerWaterMat);
    cellWater.rotation.x = -Math.PI / 2;
    cellWater.position.set(cxOff, aerH + 0.03, 0);
    aerGroup.add(cellWater);

    for (const az of [-3.4, 3.4]) {
      const aerRotor = new THREE.Group();
      aerRotor.position.set(cxOff, aerH + 0.15, az);
      aerRotor.userData.dynamic = true;
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.45, 10), accentTealMat);
      for (let b = 0; b < 4; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 0.25), safetyYellowMat);
        blade.rotation.y = (b * Math.PI) / 4;
        aerRotor.add(blade);
      }
      const foam = new THREE.Mesh(
        new THREE.RingGeometry(0.6, 1.5, 18),
        new THREE.MeshBasicMaterial({ color: 0xf0f9ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
      );
      foam.rotation.x = -Math.PI / 2;
      foam.position.y = -0.08;
      aerRotor.add(hub, foam);
      animatedAerators.push(aerRotor);
      aerGroup.add(aerRotor);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.2, aerD + 0.6), steelFrameMat);
    bridge.position.set(cxOff, aerH + 0.42, 0);
    aerGroup.add(bridge);

    if (idx === 1) {
      const aerSign = new THREE.Mesh(
        new THREE.PlaneGeometry(11.0, 1.0),
        new THREE.MeshBasicMaterial({
          map: createSignTexture(['AERATION & MBBR BIOLOGICAL REACTOR', 'OXYGENATION • MICROBIAL TREATMENT'], {
            width: 768, height: 96, bgColor: '#0e7490', textColor: '#ffffff', font: 'bold 26px sans-serif',
          }),
        })
      );
      aerSign.position.set(0, aerH + 1.1, aerD / 2 + 0.15);
      aerGroup.add(aerSign);
    }
  });
  if (collisionManager) collisionManager.addCenteredBox(aerX, aerH / 2, aerZ, aerW, aerH + 0.8, aerD, 'exterior', 'STP Aeration Tank');

  // === 5. PRESSURE FILTRATION VESSELS, SLUDGE FILTER PRESS & TREATED WATER OVERHEAD TANK ===
  const filtX = 442;
  const filtZ = -293;
  for (let i = 0; i < 3; i++) {
    const vessel = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.1, 4.4, 18),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.45, roughness: 0.35 })
    );
    vessel.position.set(filtX + i * 3.2, 2.3, filtZ);
    vessel.castShadow = true;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1.1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), pipeTreatedMat);
    cap.position.set(filtX + i * 3.2, 4.5, filtZ);
    group.add(vessel, cap);
  }
  // Overhead Color-Coded Pipe Manifold Connecting Clarifiers, Aeration & Building
  for (const [pz, py, pMat, len] of [
    [-285.0, 4.2, pipeRawMat, 48],
    [-285.7, 4.2, pipeTreatedMat, 48],
    [-316.0, 4.4, pipeBiogasMat, 26],
    [-286.4, 4.2, pipeReclaimMat, 48],
  ]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, len, 10), pMat);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(pz < -300 ? 446 : 442, py, pz);
    group.add(pipe);
  }
  for (const px of [422, 438, 454, 464]) {
    const stanchion = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.5, 1.8), steelFrameMat);
    stanchion.position.set(px, 2.25, -285.7);
    group.add(stanchion);
  }

  // === 6. MUNICIPAL GARBAGE COMPACTOR TRUCK & VACUUM SLUDGE TANKER ===
  function addUtilityTruck(tx, tz, ry, cabHex, bodyHex, label) {
    const tr = new THREE.Group();
    tr.position.set(tx, 0.1, tz);
    tr.rotation.y = ry;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.3, 2.1), new THREE.MeshStandardMaterial({ color: cabHex, roughness: 0.4 }));
    cab.position.set(0, 1.45, 2.3);
    cab.castShadow = true;
    const wind = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.9, 0.12), glassMat);
    wind.position.set(0, 1.9, 3.35);
    const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.5, 5.0), new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.5 }));
    cargo.position.set(0, 1.65, -1.3);
    cargo.castShadow = true;
    const wGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.34, 14);
    const wMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });
    for (const wx of [-1.1, 1.1]) {
      for (const wz of [-2.8, -0.8, 2.2]) {
        const wheel = new THREE.Mesh(wGeo, wMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.46, wz);
        tr.add(wheel);
      }
    }
    const tSign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 0.72),
      new THREE.MeshBasicMaterial({ map: createSignTexture([label], { width: 512, height: 80, bgColor: '#0f172a', textColor: '#facc15', font: 'bold 26px sans-serif' }) })
    );
    tSign.position.set(1.22, 1.85, -1.3);
    tSign.rotation.y = Math.PI / 2;
    tr.add(cab, wind, cargo, tSign);
    group.add(tr);
    if (collisionManager) collisionManager.addCenteredBox(tx, 1.5, tz, 3.0, 2.8, 7.2, 'exterior', label);
  }
  addUtilityTruck(422, -304, Math.PI, 0xfacc15, 0x15803d, 'VIT SOLID WASTE COMPACTOR');
  addUtilityTruck(458, -303, -Math.PI / 2, 0xe2e8f0, 0x0284c7, 'VIT STP VACUUM TANKER');

  // Plant Operators / Engineers Inspecting Facility
  [
    [434, -309, 0.4],
    [445, -287, -1.6],
    [458, -295, 2.2],
  ].forEach(([px, pz, ry], i) => {
    const { root: op } = createCollegeStudent(false, i + 40);
    op.position.set(px, 0.1, pz);
    op.rotation.y = ry;
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      safetyYellowMat
    );
    helmet.position.set(0, 1.66, 0);
    op.add(helmet);
    group.add(op);
  });

  const landmarks = [
    { name: 'Waste & STP Plant', x: compCX, z: compCZ, w: compW, d: compD, color: '#0284c7', type: 'utility' },
  ];

  return {
    group,
    landmarks,
    update(dt) {
      simTime += dt;
      for (let i = 0; i < animatedScrapers.length; i++) {
        animatedScrapers[i].rotation.y += dt * 0.22;
      }
      for (let i = 0; i < animatedAerators.length; i++) {
        animatedAerators[i].rotation.y += dt * 3.8 * (i % 2 === 0 ? 1 : -1);
      }
      for (let i = 0; i < waterTexList.length; i++) {
        waterTexList[i].offset.x = (simTime * 0.03) % 1;
      }
      for (let i = 0; i < statusBeacons.length; i++) {
        statusBeacons[i].visible = Math.sin(simTime * 4.5 + i) > -0.3;
      }
    },
  };
}
