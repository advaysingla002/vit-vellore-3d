import * as THREE from 'three';
import {
  createBrickNormalTexture,
  createBrickPaverTexture,
  createDirtGritBumpTexture,
  createDirtGritTexture,
  createGraniteTexture,
  createPlasterBumpTexture,
  createPlasterNormalTexture,
  createRoadLaneTexture,
  createSignTexture,
  createWindowGlassTexture,
} from '../core/textures.js';
import { createDoubleDoorGate } from '../core/doors.js';
import { createCollegeStudent, createSeatedPerson } from '../core/realisticCharacters.js';
import { addInstancedForest } from '../world/realisticTrees.js';

function createClockFaceTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(256, 256, 248, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 14;
  ctx.stroke();

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(256, 256, 212, 0, Math.PI * 2);
  ctx.stroke();

  // 12 crisp hour markers
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    ctx.save();
    ctx.translate(256, 256);
    ctx.rotate(a);
    ctx.fillStyle = i % 3 === 0 ? '#facc15' : '#e2e8f0';
    ctx.fillRect(-5, -206, 10, i % 3 === 0 ? 30 : 20);
    ctx.restore();
  }

  // Classic VIT clock hands (10:10)
  ctx.save();
  ctx.translate(256, 256);
  ctx.rotate(-0.95);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(-8, -118, 16, 125);
  ctx.restore();

  ctx.save();
  ctx.translate(256, 256);
  ctx.rotate(1.05);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(-6, -162, 12, 168);
  ctx.restore();

  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(256, 256, 14, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPRPRibbonWindowTexture(cols = 6) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#182b3e';
  ctx.fillRect(0, 0, 512, 128);

  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#27435e');
  g.addColorStop(0.5, '#193047');
  g.addColorStop(1, '#0f1e2e');
  ctx.fillStyle = g;
  ctx.fillRect(8, 8, 496, 112);

  // Subtle horizontal venetian louver sheen & crisp aluminum mullions
  ctx.fillStyle = 'rgba(203, 213, 225, 0.14)';
  for (let y = 14; y < 118; y += 12) {
    ctx.fillRect(10, y, 492, 2);
  }
  ctx.fillStyle = '#cbd5e1';
  for (let i = 0; i <= cols; i++) {
    const x = 6 + (i / cols) * 494;
    ctx.fillRect(x, 4, 8, 120);
  }
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 0, 512, 7);
  ctx.fillRect(0, 121, 512, 7);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Adds a Y-rotated OBB collision approximation for angled PRP blocks.
 */
function addRotatedCollider(cm, cx, cy, cz, w, h, d, ry, label) {
  if (!cm) return;
  if (Math.abs(ry) < 0.03) {
    cm.addCenteredBox(cx, cy, cz, w, h, d, 'exterior', label);
    return;
  }
  const cos = Math.cos(ry);
  const sin = Math.sin(ry);
  const steps = Math.max(2, Math.ceil(Math.max(w, d) / 14));
  const segLen = w / steps;
  const boxW = Math.abs(segLen * cos) + Math.abs(d * sin) * 0.85;
  const boxD = Math.abs(segLen * sin) + Math.abs(d * cos) * 0.85;
  for (let i = 0; i < steps; i++) {
    const lx = -w / 2 + (i + 0.5) * segLen;
    cm.addCenteredBox(cx + lx * cos, cy, cz - lx * sin, boxW, h, boxD, 'exterior', label);
  }
}

/**
 * Builds the 4K East Academic & Amenity Complex (exteriors only, zero interiors):
 * - Pearl Research Park (PRP): 6-wing U-shaped slate & cream concrete complex with grand 8-pillar portico & central clock crown
 * - PRP Courtyard Garden: hexagonal landscaped lawns, central octagonal/hexagonal water plaza, stone paths & benches
 * - Madras Coffee House (Madras Cafe): copper-roofed South-Indian filter coffee pavilion with outdoor seating
 * - PRP Annex (Student Welfare / SW Office): 5-floor slate & cream research annex East of PRP
 * - Mahatma Gandhi Block (M.G.B): 5-floor sandstone & cream courtyard academic block + perimeter roads & blue loop
 */
export function buildPRPAndMGBZone(collisionManager) {
  const group = new THREE.Group();
  group.name = 'PRPAndMGBZone';

  const landmarks = [];
  let fountainWaterMesh = null;
  let simTime = 0;

  // Shared 4K Architectural Materials
  const plasterNorm = createPlasterNormalTexture(8, 3);
  const plasterBump = createPlasterBumpTexture(8, 3);
  const prpCreamMat = new THREE.MeshStandardMaterial({
    color: 0xebe6dc,
    normalMap: plasterNorm,
    normalScale: new THREE.Vector2(0.32, 0.32),
    bumpMap: plasterBump,
    bumpScale: 0.015,
    roughness: 0.72,
  });
  const prpSlateMat = new THREE.MeshStandardMaterial({
    color: 0x3b4754,
    normalMap: plasterNorm,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.62,
    metalness: 0.08,
  });
  const prpPlinthMat = new THREE.MeshStandardMaterial({
    map: createGraniteTexture(6, 2),
    color: 0x64748b,
    roughness: 0.72,
  });
  const prpTerraceGreenMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.9 });
  const ribbonWinMat = new THREE.MeshPhysicalMaterial({
    map: createPRPRibbonWindowTexture(6),
    roughness: 0.08,
    metalness: 0.58,
    clearcoat: 1.0,
    envMapIntensity: 2.0,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x18324d,
    map: createWindowGlassTexture('#16314c'),
    roughness: 0.06,
    metalness: 0.68,
    clearcoat: 1.0,
    envMapIntensity: 2.2,
  });
  const brickWalkMat = new THREE.MeshStandardMaterial({
    map: createBrickPaverTexture(10, 4),
    normalMap: createBrickNormalTexture(10, 4),
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.82,
  });
  const lightBrickMat = new THREE.MeshStandardMaterial({
    map: createBrickPaverTexture(8, 8),
    color: 0xd9cbb8,
    roughness: 0.78,
  });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.35 });
  const dirtVergeMat = new THREE.MeshStandardMaterial({
    map: createDirtGritTexture(8, 2),
    bumpMap: createDirtGritBumpTexture(8, 2),
    bumpScale: 0.14,
    roughness: 0.94,
  });

  function addRoad(w, len, x, z, eastWest = false, customRotY = null) {
    const tex = createRoadLaneTexture(Math.max(1, Math.round(len / 10)));
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, len),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86 })
    );
    mesh.rotation.order = 'YXZ';
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.y = customRotY !== null ? customRotY : (eastWest ? Math.PI / 2 : 0);
    mesh.position.set(x, eastWest || customRotY !== null ? 0.0175 : 0.0195, z);
    mesh.receiveShadow = true;

    const verge = new THREE.Mesh(new THREE.PlaneGeometry(w + 2.2, len + 0.5), dirtVergeMat);
    verge.rotation.order = 'YXZ';
    verge.rotation.x = -Math.PI / 2;
    verge.rotation.y = mesh.rotation.y;
    verge.position.set(x, 0.009, z);
    verge.receiveShadow = true;
    group.add(verge, mesh);
  }

  // === 1. ROAD NETWORK AROUND PRP, MADRAS COFFEE HOUSE, PRP ANNEX & M.G.B ===
  // N-S Avenue between PRP (West) and Madras Coffee / PRP Annex (East)
  addRoad(6.6, 184, 1144, -136, false);
  // Blue Perimeter South Road along bottom of PRP (connects SJT East Rd x=950 to x=1144 at z = -46)
  addRoad(6.5, 200, 1047, -46, true);
  // Blue Shuttle Marker Strip along PRP West & South Loop (Photo 4 Map)
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.62 });
  const southBlue = new THREE.Mesh(new THREE.BoxGeometry(194, 0.045, 2.2), blueMat);
  southBlue.position.set(1047, 0.024, -41.5);
  const westBlue = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.045, 178), blueMat);
  westBlue.position.set(955.5, 0.024, -135);
  group.add(southBlue, westBlue);

  // Road looping North & East around Madras Coffee House and M.G.B (Gate 5 East Loop)
  addRoad(6.5, 108, 1196, -214, true, Math.PI / 2 - 0.14); // Angled NE perimeter North of MGB
  addRoad(6.2, 66, 1236, -184, false);                     // East road behind MGB (toward VIT Gate 5)
  addRoad(6.2, 96, 1192, -156, true);                      // E-W divider between MGB & PRP Annex/East Woods

  // === 2. PEARL RESEARCH PARK (PRP) — 6-WING U-CLUSTER WITH CLOCK PORTICO & HEXAGONAL GARDEN (EXTERIOR ONLY) ===
  function buildPRPWing({ cx, cz, w, d, floors = 6, ry = 0, name, hasSkyBalcony = false, frontFaceZ = 1 }) {
    const floorH = 3.55;
    const totalH = floors * floorH; // 21.3m
    const wg = new THREE.Group();
    wg.position.set(cx, 0, cz);
    wg.rotation.y = ry;
    group.add(wg);

    // Granite plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 1.0, 0.45, d + 1.0), prpPlinthMat);
    plinth.position.y = 0.225;
    plinth.receiveShadow = true;
    wg.add(plinth);

    // Alternating Cream Concrete & Charcoal-Slate Recessed Facade Massing (Photos 1 & 2!)
    const core = new THREE.Mesh(new THREE.BoxGeometry(w, totalH, d), prpCreamMat);
    core.position.y = totalH / 2 + 0.45;
    core.castShadow = true;
    core.receiveShadow = true;
    wg.add(core);

    // Signature Charcoal-Slate Inset Center Bays on Long Facades + Green Terrace Roof Rim (Photos 1-3!)
    const slatePanelW = w * 0.56;
    const slateBox = new THREE.Mesh(new THREE.BoxGeometry(slatePanelW, totalH * 0.72, d + 0.22), prpSlateMat);
    slateBox.position.set(0, totalH * 0.56 + 0.45, 0);
    slateBox.castShadow = true;
    wg.add(slateBox);

    // Stepped Upper Charcoal Penthouse + Green Roof Lawn Strip (Photo 3!)
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.45, 0.55, d + 0.45), prpCreamMat);
    roofCap.position.y = totalH + 0.7;
    const greenRoof = new THREE.Mesh(new THREE.BoxGeometry(w - 2.4, 0.14, d - 2.4), prpTerraceGreenMat);
    greenRoof.position.y = totalH + 1.02;
    wg.add(roofCap, greenRoof);

    // Floor Slab Expression Lines & Continuous Ribbon Windows per Floor
    for (let f = 0; f < floors; f++) {
      const fy = 0.45 + f * floorH;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.24, d + 0.35), prpCreamMat);
      slab.position.y = fy + floorH - 0.12;
      wg.add(slab);

      const wy = fy + floorH * 0.52;
      const winH = 1.65;
      if (!(hasSkyBalcony && f === 2)) {
        const winFront = new THREE.Mesh(new THREE.BoxGeometry(w - 3.0, winH, 0.14), ribbonWinMat);
        winFront.position.set(0, wy, (d / 2 + 0.14) * frontFaceZ);
        const winBack = new THREE.Mesh(new THREE.BoxGeometry(w - 3.0, winH, 0.14), ribbonWinMat);
        winBack.position.set(0, wy, -(d / 2 + 0.14) * frontFaceZ);
        wg.add(winFront, winBack);
      } else {
        // Photo 1 Signature 3rd-Floor Recessed Open Terrace Balcony with Guardrail
        const balc = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, floorH * 0.85, 2.4), prpSlateMat);
        balc.position.set(0, wy, d / 2 - 0.8);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, 0.9, 0.08), steelMat);
        rail.position.set(0, fy + 0.5, d / 2 + 0.18);
        wg.add(balc, rail);
      }
      for (const sx of [-1, 1]) {
        const winSide = new THREE.Mesh(new THREE.BoxGeometry(0.14, winH, d - 3.2), ribbonWinMat);
        winSide.position.set(sx * (w / 2 + 0.1), wy, 0);
        wg.add(winSide);
      }
    }

    addRotatedCollider(collisionManager, cx, totalH / 2, cz, w, totalH, d, ry, name);
  }

  // Exact 6 Faceted Wings of Pearl Research Park (Map Photo 4 layout)
  buildPRPWing({ cx: 996, cz: -164, w: 28, d: 52, floors: 6, ry: -0.14, name: 'PRP Wing E', hasSkyBalcony: true });
  buildPRPWing({ cx: 1006, cz: -108, w: 30, d: 28, floors: 6, ry: 0.48, name: 'PRP Wing D' });
  buildPRPWing({ cx: 1030, cz: -90, w: 28, d: 26, floors: 6, ry: 0.24, name: 'PRP Wing C West' });
  buildPRPWing({ cx: 1054, cz: -82, w: 42, d: 28, floors: 7, ry: 0, name: 'PRP Wing F Center', hasSkyBalcony: false });
  buildPRPWing({ cx: 1078, cz: -90, w: 28, d: 26, floors: 6, ry: -0.24, name: 'PRP Wing C East' });
  buildPRPWing({ cx: 1102, cz: -108, w: 30, d: 28, floors: 6, ry: -0.48, name: 'PRP Wing B' });
  buildPRPWing({ cx: 1110, cz: -166, w: 28, d: 56, floors: 6, ry: 0.1, name: 'PRP Wing A', hasSkyBalcony: true });

  // Grand Center Entrance Portico, 8 Tall Circular Columns & Circular Clock Crown (Photos 1 & 2!)
  const porticoGroup = new THREE.Group();
  porticoGroup.position.set(1054, 0, -96); // North front of Center Wing F (-Z facing Garden!)
  group.add(porticoGroup);

  // Crown Wall Rising Above Center Atrium With Circular Clock & "Pearl Research Park"
  const crownWall = new THREE.Mesh(new THREE.BoxGeometry(19.5, 8.2, 2.2), prpCreamMat);
  crownWall.position.set(0, 23.0, 2.4);
  crownWall.castShadow = true;
  const clockDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(2.35, 2.35, 0.28, 32),
    new THREE.MeshBasicMaterial({ map: createClockFaceTexture() })
  );
  clockDisc.rotation.x = -Math.PI / 2;
  clockDisc.position.set(0, 23.2, 1.25);

  const prpCrownSign = new THREE.Mesh(
    new THREE.PlaneGeometry(11.5, 1.45),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['PEARL RESEARCH PARK (PRP)', 'CENTRE FOR CLEAN RESEARCH & INNOVATION'], {
        width: 1024,
        height: 140,
        bgColor: '#ebe6dc',
        textColor: '#1e293b',
        font: 'bold 34px Georgia, serif',
      }),
    })
  );
  prpCrownSign.position.set(0, 26.2, 1.24);
  prpCrownSign.rotation.y = Math.PI;
  porticoGroup.add(crownWall, clockDisc, prpCrownSign);

  // Louvered Recessed Atrium Frame Beneath Clock
  for (let ly = 10.5; ly <= 18.5; ly += 2.2) {
    const louver = new THREE.Mesh(new THREE.BoxGeometry(16, 0.35, 1.8), prpCreamMat);
    louver.position.set(0, ly, 2.2);
    porticoGroup.add(louver);
  }

  // Grand White Slab Portico Overhang + 8 Monumental Circular Columns (Photos 1 & 2!)
  const porticoDeck = new THREE.Mesh(new THREE.BoxGeometry(30.0, 0.85, 11.5), prpCreamMat);
  porticoDeck.position.set(0, 8.2, -5.2);
  porticoDeck.castShadow = true;
  porticoDeck.receiveShadow = true;
  porticoGroup.add(porticoDeck);

  for (const cx of [-13.2, -8.8, -4.4, 4.4, 8.8, 13.2]) {
    for (const cz of [-9.8, -4.5]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 8.0, 14), prpCreamMat);
      col.position.set(cx, 4.0, cz);
      col.castShadow = true;
      porticoGroup.add(col);
      if (collisionManager && cz < -8) {
        collisionManager.addCenteredBox(1054 + cx, 4.0, -96 + cz, 0.9, 8.0, 0.9, 'exterior', 'PRP Portico Pillar');
      }
    }
  }

  const prpPortalSign = new THREE.Mesh(
    new THREE.PlaneGeometry(14.5, 1.45),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['PEARL RESEARCH PARK', 'VIT VELLORE'], {
        width: 1024,
        height: 128,
        bgColor: '#1e293b',
        textColor: '#facc15',
        font: 'bold 40px Georgia, serif',
        borderColor: '#ffffff',
      }),
    })
  );
  prpPortalSign.position.set(0, 8.25, -11.0);
  prpPortalSign.rotation.y = Math.PI;
  const prpDoors = createDoubleDoorGate({ width: 5.8, height: 3.8, style: 'glass-brass' });
  prpDoors.position.set(0, 0.45, 0.1);
  prpDoors.rotation.y = Math.PI;
  porticoGroup.add(prpPortalSign, prpDoors);

  // === 3. PRP CENTRAL HEXAGONAL COURTYARD GARDEN, FOUNTAIN & WALKING PATHS (Photos 3 & 4!) ===
  const gardenBase = new THREE.Mesh(new THREE.BoxGeometry(74, 0.08, 108), lightBrickMat);
  gardenBase.position.set(1054, 0.04, -158);
  gardenBase.receiveShadow = true;
  group.add(gardenBase);

  // Paved Forecourt Roadways Connecting Jimmy Carter Rd (z=-222) Down to Portico Plaza
  const entryDrive = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.09, 106), brickWalkMat);
  entryDrive.position.set(1054, 0.055, -162);
  entryDrive.receiveShadow = true;
  group.add(entryDrive);

  // Signature Brick-Coping Hexagonal Garden Lawns Flanking Central Axis (Photo 3!)
  const hexCurbMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.72 });
  [
    [1036, -184, 11.5],
    [1072, -184, 11.5],
    [1034, -154, 12.0],
    [1074, -154, 12.0],
    [1036, -124, 11.0],
    [1072, -124, 11.0],
  ].forEach(([hx, hz, rad]) => {
    const curb = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad + 0.3, 0.34, 6), hexCurbMat);
    curb.position.set(hx, 0.17, hz);
    curb.castShadow = true;
    curb.receiveShadow = true;
    const turf = new THREE.Mesh(new THREE.CylinderGeometry(rad - 0.45, rad - 0.45, 0.38, 6), prpTerraceGreenMat);
    turf.position.set(hx, 0.19, hz);
    turf.receiveShadow = true;
    group.add(curb, turf);
  });

  // Central Hexagonal Fountain & Reflecting Plaza at (1054, -152) (Photo 3 & 4!)
  const fPoolWall = new THREE.Mesh(new THREE.CylinderGeometry(9.6, 10.0, 0.55, 6), prpCreamMat);
  fPoolWall.position.set(1054, 0.275, -152);
  const fPoolInner = new THREE.Mesh(
    new THREE.CylinderGeometry(8.9, 8.9, 0.44, 6),
    new THREE.MeshPhysicalMaterial({ color: 0x0284c7, roughness: 0.08, clearcoat: 1.0, transparent: true, opacity: 0.85 })
  );
  fPoolInner.position.set(1054, 0.26, -152);
  fountainWaterMesh = fPoolInner;
  const fCenterPlinth = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 0.85, 6), prpCreamMat);
  fCenterPlinth.position.set(1054, 0.44, -152);
  const fSpray = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.8, 1.6, 12),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.65 })
  );
  fSpray.position.set(1054, 1.5, -152);
  group.add(fPoolWall, fPoolInner, fCenterPlinth, fSpray);
  if (collisionManager) collisionManager.addCenteredBox(1054, 0.4, -152, 16, 1.0, 16, 'exterior', 'PRP Fountain Pool');

  // Garden Monument Entrance Signboard facing Jimmy Carter Rd (z = -216)
  const prpEntryGateSign = new THREE.Mesh(
    new THREE.BoxGeometry(9.5, 1.65, 0.55),
    prpSlateMat
  );
  prpEntryGateSign.position.set(1041, 0.88, -216);
  const prpGateFace = new THREE.Mesh(
    new THREE.PlaneGeometry(9.0, 1.35),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['PEARL RESEARCH PARK (PRP)', 'VIT RESEARCH & ACADEMIC COMPLEX'], {
        width: 768, height: 128, bgColor: '#0f172a', textColor: '#facc15', font: 'bold 30px sans-serif', borderColor: '#f8fafc',
      }),
    })
  );
  prpGateFace.position.set(1041, 0.92, -216.3);
  prpGateFace.rotation.y = Math.PI;
  group.add(prpEntryGateSign, prpGateFace);

  // === 4. MADRAS COFFEE HOUSE ("Madras Cafe" on Map, (1164, -206)) ===
  const mcX = 1164;
  const mcZ = -206;
  const mcW = 14;
  const mcD = 12;
  const mcGrp = new THREE.Group();
  mcGrp.position.set(mcX, 0, mcZ);
  group.add(mcGrp);

  const mcPad = new THREE.Mesh(new THREE.BoxGeometry(mcW + 5, 0.14, mcD + 5), brickWalkMat);
  mcPad.position.y = 0.07;
  mcPad.receiveShadow = true;
  const mcBody = new THREE.Mesh(
    new THREE.BoxGeometry(mcW, 4.1, mcD),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 })
  );
  mcBody.position.y = 2.15;
  mcBody.castShadow = true;
  const mcTrim = new THREE.Mesh(
    new THREE.BoxGeometry(mcW + 0.5, 0.45, mcD + 0.5),
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.55 })
  );
  mcTrim.position.y = 4.35;
  const mcRoof = new THREE.Mesh(
    new THREE.ConeGeometry(10.2, 2.2, 4),
    new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.62 })
  );
  mcRoof.rotation.y = Math.PI / 4;
  mcRoof.position.y = 5.55;
  mcRoof.castShadow = true;

  // Service Counters & Brass/Green Signage Facing West (-X toward PRP) & North (-Z toward Jimmy Carter Rd)
  const mcCounter = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.05, 7.6), prpPlinthMat);
  mcCounter.position.set(-mcW / 2 - 0.4, 0.58, 0);
  const mcWin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.75, 7.2), glassMat);
  mcWin.position.set(-mcW / 2 - 0.06, 2.25, 0);

  const mcSignW = new THREE.Mesh(
    new THREE.PlaneGeometry(9.6, 1.25),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['MADRAS COFFEE HOUSE', 'FILTER COFFEE • DOSA • SNACKS'], {
        width: 768, height: 120, bgColor: '#14532d', textColor: '#fef08a', font: 'bold 30px Georgia, serif', borderColor: '#facc15',
      }),
    })
  );
  mcSignW.position.set(-mcW / 2 - 0.28, 3.65, 0);
  mcSignW.rotation.y = -Math.PI / 2;

  const mcSignN = mcSignW.clone();
  mcSignN.position.set(0, 3.65, -mcD / 2 - 0.28);
  mcSignN.rotation.y = Math.PI;
  mcGrp.add(mcPad, mcBody, mcTrim, mcRoof, mcCounter, mcWin, mcSignW, mcSignN);

  // Outdoor Cafe Tables & Seated Students Outside Madras Coffee House
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.68 });
  [[-mcW / 2 - 2.2, -3.5], [-mcW / 2 - 2.2, 3.5]].forEach(([tx, tz], idx) => {
    const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.08, 12), woodMat);
    tbl.position.set(tx, 0.78, tz);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.74, 8), steelMat);
    leg.position.set(tx, 0.4, tz);
    const diner = createSeatedPerson(idx === 0, idx + 15, { pose: 'eating' });
    diner.position.set(tx - 0.85, 0.14, tz);
    diner.rotation.y = Math.PI / 2;
    mcGrp.add(tbl, leg, diner);
  });
  if (collisionManager) collisionManager.addCenteredBox(mcX, 2.2, mcZ, mcW, 4.4, mcD, 'exterior', 'Madras Coffee House');
  landmarks.push({ name: 'Madras Coffee House', x: mcX, z: mcZ, w: mcW, d: mcD, color: '#9a3412', type: 'food' });

  // === 5. PRP ANNEX — STUDENT WELFARE (SW OFFICE) (1164, -110, 5 Floors) ===
  const anX = 1164;
  const anZ = -110;
  const anW = 16;
  const anD = 88;
  const anFloors = 5;
  const anFloorH = 3.6;
  const anH = anFloors * anFloorH; // 18m

  const anGrp = new THREE.Group();
  anGrp.position.set(anX, 0, anZ);
  group.add(anGrp);

  const anPlinth = new THREE.Mesh(new THREE.BoxGeometry(anW + 1.2, 0.42, anD + 1.2), prpPlinthMat);
  anPlinth.position.y = 0.21;
  const anBody = new THREE.Mesh(new THREE.BoxGeometry(anW, anH, anD), prpCreamMat);
  anBody.position.y = anH / 2 + 0.42;
  anBody.castShadow = true;
  anBody.receiveShadow = true;
  const anSlateBand = new THREE.Mesh(new THREE.BoxGeometry(anW + 0.2, anH * 0.65, 36), prpSlateMat);
  anSlateBand.position.set(0, anH * 0.58 + 0.42, 0);
  const anRoof = new THREE.Mesh(new THREE.BoxGeometry(anW + 0.6, 0.5, anD + 0.6), prpCreamMat);
  anRoof.position.y = anH + 0.67;
  anGrp.add(anPlinth, anBody, anSlateBand, anRoof);

  for (let f = 0; f < anFloors; f++) {
    const wy = 0.42 + f * anFloorH + 1.9;
    const winW = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.7, anD - 6), ribbonWinMat);
    winW.position.set(-anW / 2 - 0.1, wy, 0);
    const winE = winW.clone();
    winE.position.x = anW / 2 + 0.1;
    anGrp.add(winW, winE);
  }
  const anCanopy = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.45, 11.5), prpCreamMat);
  anCanopy.position.set(-anW / 2 - 2.4, 4.3, 0);
  anCanopy.castShadow = true;
  const anDoor = createDoubleDoorGate({ width: 4.2, height: 3.3, style: 'glass-brass' });
  anDoor.position.set(-anW / 2 - 0.08, 0.42, 0);
  anDoor.rotation.y = -Math.PI / 2;
  const anSign = new THREE.Mesh(
    new THREE.PlaneGeometry(11.0, 1.4),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['PRP ANNEX • SW OFFICE', 'OFFICE OF STUDENTS WELFARE • VIT'], {
        width: 1024, height: 140, bgColor: '#991b1b', textColor: '#fef08a', font: 'bold 30px sans-serif', borderColor: '#ffffff',
      }),
    })
  );
  anSign.position.set(-anW / 2 - 0.25, 5.5, 0);
  anSign.rotation.y = -Math.PI / 2;
  anGrp.add(anCanopy, anDoor, anSign);
  if (collisionManager) collisionManager.addCenteredBox(anX, anH / 2, anZ, anW, anH, anD, 'exterior', 'PRP Annex (SW Office)');
  landmarks.push({ name: 'PRP Annex', x: anX, z: anZ, w: anW, d: anD, color: '#ea580c', type: 'academic' });

  // === 6. MAHATMA GANDHI BLOCK (M.G.B) — 5-FLOOR SANDSTONE ACADEMIC COMPLEX (1206, -182) ===
  const mgbX = 1206;
  const mgbZ = -182;
  const mgbW = 46;
  const mgbD = 26;
  const mgbFloors = 5;
  const mgbFloorH = 3.7;
  const mgbH = mgbFloors * mgbFloorH; // 18.5m

  const mgbWallMat = new THREE.MeshStandardMaterial({
    color: 0xd99b66,
    normalMap: plasterNorm,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.72,
  });
  const mgbBandMat = new THREE.MeshStandardMaterial({ color: 0xf1ece1, roughness: 0.65 });

  const mgbGrp = new THREE.Group();
  mgbGrp.position.set(mgbX, 0, mgbZ);
  group.add(mgbGrp);

  const mgbPlinth = new THREE.Mesh(new THREE.BoxGeometry(mgbW + 1.4, 0.45, mgbD + 1.4), prpPlinthMat);
  mgbPlinth.position.y = 0.225;
  // Articulated H-Plan Wings (West Wing + East Wing + Central Spine)
  const wWing = new THREE.Mesh(new THREE.BoxGeometry(13.5, mgbH, mgbD), mgbWallMat);
  wWing.position.set(-16.25, mgbH / 2 + 0.45, 0);
  wWing.castShadow = true;
  wWing.receiveShadow = true;
  const eWing = wWing.clone();
  eWing.position.x = 16.25;
  const cSpine = new THREE.Mesh(new THREE.BoxGeometry(20, mgbH, 14), mgbWallMat);
  cSpine.position.set(0, mgbH / 2 + 0.45, 0);
  cSpine.castShadow = true;
  mgbGrp.add(mgbPlinth, wWing, eWing, cSpine);

  for (let f = 0; f < mgbFloors; f++) {
    const bandY = 0.45 + (f + 1) * mgbFloorH;
    const bW = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.28, mgbD + 0.3), mgbBandMat);
    bW.position.set(-16.25, bandY, 0);
    const bE = bW.clone();
    bE.position.x = 16.25;
    const bC = new THREE.Mesh(new THREE.BoxGeometry(20.2, 0.28, 14.3), mgbBandMat);
    bC.position.set(0, bandY, 0);

    const wy = 0.45 + f * mgbFloorH + 1.95;
    const winC = new THREE.Mesh(new THREE.BoxGeometry(17.5, 1.6, 14.2), glassMat);
    winC.position.set(0, wy, 0);
    const winSideW = new THREE.Mesh(new THREE.BoxGeometry(13.7, 1.6, mgbD - 5), glassMat);
    winSideW.position.set(-16.25, wy, 0);
    const winSideE = winSideW.clone();
    winSideE.position.x = 16.25;
    mgbGrp.add(bW, bE, bC, winC, winSideW, winSideE);
  }

  // M.G.B. North Grand Entrance Portico facing Gate 5 Perimeter Road
  const mgbPortico = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.65, 5.2), mgbBandMat);
  mgbPortico.position.set(0, 4.4, -9.6);
  mgbPortico.castShadow = true;
  for (const px of [-4.6, 4.6]) {
    const pCol = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 4.4, 12), mgbBandMat);
    pCol.position.set(px, 2.2, -11.6);
    mgbGrp.add(pCol);
  }
  const mgbDoors = createDoubleDoorGate({ width: 4.4, height: 3.3, style: 'glass-brass' });
  mgbDoors.position.set(0, 0.45, -7.1);
  mgbDoors.rotation.y = Math.PI;
  const mgbSign = new THREE.Mesh(
    new THREE.PlaneGeometry(13.5, 1.55),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['MAHATMA GANDHI BLOCK (M.G.B)', 'SCHOOL OF CIVIL & CHEMICAL SCIENCES • VIT'], {
        width: 1024, height: 140, bgColor: '#7c2d12', textColor: '#fef08a', font: 'bold 30px Georgia, serif', borderColor: '#ffffff',
      }),
    })
  );
  mgbSign.position.set(0, 5.65, -12.25);
  mgbSign.rotation.y = Math.PI;
  mgbGrp.add(mgbPortico, mgbDoors, mgbSign);

  if (collisionManager) {
    collisionManager.addCenteredBox(mgbX - 16.25, mgbH / 2, mgbZ, 13.5, mgbH, mgbD, 'exterior', 'MGB West Wing');
    collisionManager.addCenteredBox(mgbX + 16.25, mgbH / 2, mgbZ, 13.5, mgbH, mgbD, 'exterior', 'MGB East Wing');
    collisionManager.addCenteredBox(mgbX, mgbH / 2, mgbZ, 20, mgbH, 14, 'exterior', 'MGB Center Block');
  }

  // Register Landmarks for Minimap & Radar
  landmarks.push({ name: 'PRP (Pearl Research)', x: 1054, z: -135, w: 145, d: 135, color: '#d97706', type: 'academic' });
  landmarks.push({ name: 'M.G.B', x: mgbX, z: mgbZ, w: mgbW, d: mgbD, color: '#c2410c', type: 'academic' });

  // Strolling Students Outside PRP Garden & Annex
  [
    [1046, -110, 0.2],
    [1062, -114, -2.5],
    [1152, -130, 1.4],
    [1156, -206, 0.8],
  ].forEach(([sx, sz, sry], i) => {
    const { root: stu } = createCollegeStudent(i % 2 === 1, i + 120);
    stu.position.set(sx, 0.08, sz);
    stu.rotation.y = sry;
    group.add(stu);
  });

  // Shade & Palm Trees Lining PRP Courtyard Perimeter & MGB Front
  addInstancedForest(
    group,
    collisionManager,
    [
      { x: 1022, z: -196, type: 'palm', scale: 1.05 },
      { x: 1086, z: -196, type: 'palm', scale: 1.08 },
      { x: 1022, z: -140, type: 'oak', scale: 0.92 },
      { x: 1086, z: -140, type: 'elm', scale: 0.94 },
      { x: 1178, z: -214, type: 'palm', scale: 1.0 },
      { x: 1232, z: -210, type: 'oak', scale: 1.05 },
      { x: 1190, z: -144, type: 'elm', scale: 0.98 },
      { x: 1226, z: -144, type: 'palm', scale: 1.02 },
    ],
    { addCollider: false, label: 'PRP & MGB Landscape Tree' }
  );

  return {
    group,
    landmarks,
    triggers: [], // Strictly exterior only (no interiors)
    update(dt) {
      simTime += dt;
      if (fountainWaterMesh) {
        fountainWaterMesh.position.y = 0.26 + Math.sin(simTime * 2.4) * 0.015;
      }
    },
  };
}
