import * as THREE from 'three';
import { buildStairFlightWithRailings } from '../core/stairs.js';
import {
  createBrickPaverTexture,
  createFloorTileTexture,
  createGrassTexture,
  createSignTexture,
  createWoodTexture,
} from '../core/textures.js';
import { createDoubleDoorGate, createHingedDoor } from '../core/doors.js';
import { addAcademicRoomTech, addOfficeChair, addSpinningCeilingFan, populateLaboratoryRoom } from './labBuilder.js';
import { addInstancedForest } from '../world/realisticTrees.js';

const FLOOR_HEIGHT = 4.2;
const NUM_FLOORS = 3;

/**
 * Builds the interconnected 3-floor G.D. Naidu Block + VIT Health Centre (Hospital)
 * interior:
 * - South-West Wing (Ground Floor): VIT Health Centre (reception, hospital beds, doctor room, pharmacy)
 *   interconnected via an open corridor directly into G.D. Naidu Block
 * - G.D. Naidu Block (3 Floors): Open-top courtyard gardens, Ganga Xerox / NSS Office / Little Shop,
 *   staircases with clean Floor 2 & 3 openings, and furnished classrooms (109, 110, 209, 309, etc.)
 */
export function buildGDNAndHospitalInterior(collisionManager) {
  const group = new THREE.Group();
  group.name = 'GDNaiduBlockInterior';
  group.visible = false;

  const G = 'gdnBlock';
  const tileTex = createFloorTileTexture(18, 18);
  const woodTex = createWoodTexture(1, 1);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1eadb, roughness: 0.84 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xd6c3a5, roughness: 0.72 });
  const floorMat = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.68 });
  const hospWallMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.75 });
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.7 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x353c45, roughness: 0.5 });
  const whiteboardMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });

  const deskTopGeo = new THREE.BoxGeometry(2.6, 0.09, 0.48);
  const benchSeatGeo = new THREE.BoxGeometry(2.6, 0.08, 0.36);
  const legGeo = new THREE.BoxGeometry(0.08, 0.7, 0.42);
  const fanBlades = [];

  // 1. Base Open-Top Courtyard Grass (at y = -0.02 so tiled floors at y = 0 cover wings cleanly)
  _buildCourtyardGardens(group, collisionManager, G);

  // 2. Outer Perimeter Walls (56m x 56m, 3 floors tall = 12.6m)
  const totalH = NUM_FLOORS * FLOOR_HEIGHT;
  // North wall
  _addWall(group, collisionManager, 0, totalH / 2, -28, 56.4, totalH, 0.45, wallMat, G);
  // West wall
  _addWall(group, collisionManager, -28, totalH / 2, 0, 0.45, totalH, 56.4, wallMat, G);
  // East wall (with 5.2m GDN entrance doorway gap at z = -2.6..2.6)
  _addWall(group, collisionManager, 28, totalH / 2, -15.3, 0.45, totalH, 25.4, wallMat, G);
  _addWall(group, collisionManager, 28, totalH / 2, 15.3, 0.45, totalH, 25.4, wallMat, G);
  _addWall(group, collisionManager, 28, 8.3, 0, 0.45, totalH - 4.0, 5.4, wallMat, G);
  // South wall (with 4.4m Health Centre doorway gap at x = -20.2..-15.8)
  _addWall(group, collisionManager, -24.1, totalH / 2, 28, 7.8, totalH, 0.45, hospWallMat, G);
  _addWall(group, collisionManager, 6.1, totalH / 2, 28, 43.8, totalH, 0.45, wallMat, G);
  _addWall(group, collisionManager, -18, 8.3, 28, 4.6, totalH - 4.0, 0.45, hospWallMat, G);

  // 3. Build 3 Walkable Floors + Working 3-Floor Elevator
  const liftTriggers = [];
  const elevMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.36, roughness: 0.1 });
  for (let f = 0; f < NUM_FLOORS; f++) {
    const y = f * FLOOR_HEIGHT;
    const floorNum = f + 1;

    const elevCab = new THREE.Mesh(new THREE.BoxGeometry(2.6, FLOOR_HEIGHT - 0.3, 2.6), elevMat);
    elevCab.position.set(-20.2, y + (FLOOR_HEIGHT - 0.3) / 2, 0);
    group.add(elevCab);
    collisionManager.addCenteredBox(-20.2, y + 1.8, 0, 2.6, 3.6, 2.6, G, 'GDN Elevator');
    const lPad = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.15, 20),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
    );
    lPad.rotation.x = -Math.PI / 2;
    lPad.position.set(-17.4, y + 0.04, 0);
    group.add(lPad);
    const nextFloor = (f + 1) % NUM_FLOORS;
    liftTriggers.push({
      id: `gdn-lift-f${floorNum}`,
      position: new THREE.Vector3(-17.4, y, 0),
      radius: 2.2,
      label: `GDN Elevator: Floor ${floorNum} → Floor ${nextFloor + 1}`,
      action: 'use-lift',
      targetPos: new THREE.Vector3(-17.4, nextFloor * FLOOR_HEIGHT, 2.2),
    });

    // West Wing (x: -28..-16, z: -28..28)
    _addSlab(group, collisionManager, -28, -16, -28, 28, y, floorMat, G);
    // East Wing (x: 16..28, z: -28..28)
    _addSlab(group, collisionManager, 16, 28, -28, 28, y, floorMat, G);
    // North Wing (x: -16..16, z: -28..-18)
    _addSlab(group, collisionManager, -16, 16, -28, -18, y, floorMat, G);
    // South Wing (x: -16..16, z: 16..28)
    _addSlab(group, collisionManager, -16, 16, 16, 28, y, floorMat, G);

    // Central Spine (x: -16..16, z: -5..5) — staggered stairwells (never stair over stair) with solid top/bottom landings!
    if (f === 0) {
      _addSlab(group, collisionManager, -16, 16, -5, 5, y, floorMat, G);
    } else if (f === 1) {
      // Floor 2: East stairwell opening (x: 8..14, z: -3.5..3.5) with solid landings at z: -5..-3.5 and 3.5..5
      _addSlab(group, collisionManager, -16, 8, -5, 5, y, floorMat, G);
      _addSlab(group, collisionManager, 14, 16, -5, 5, y, floorMat, G);
      _addSlab(group, collisionManager, 8, 14, -5, -3.5, y, floorMat, G);
      _addSlab(group, collisionManager, 8, 14, 3.5, 5, y, floorMat, G);
    } else {
      // Floor 3: West stairwell opening (x: -14..-8, z: -3.5..3.5) with solid landings at z: -5..-3.5 and 3.5..5
      _addSlab(group, collisionManager, -16, -14, -5, 5, y, floorMat, G);
      _addSlab(group, collisionManager, -8, 16, -5, 5, y, floorMat, G);
      _addSlab(group, collisionManager, -14, -8, -5, -3.5, y, floorMat, G);
      _addSlab(group, collisionManager, -14, -8, 3.5, 5, y, floorMat, G);
    }

    // Upper-Floor Safety Parapets overlooking North & South Courtyard Gardens
    if (f > 0) {
      _addWall(group, collisionManager, 0, y + 0.55, -18.1, 32.2, 1.1, 0.22, trimMat, G);
      _addWall(group, collisionManager, 0, y + 0.55, -5.1, 32.2, 1.1, 0.22, trimMat, G);
      _addWall(group, collisionManager, 0, y + 0.55, 5.1, 32.2, 1.1, 0.22, trimMat, G);
      _addWall(group, collisionManager, 0, y + 0.55, 18.1, 32.2, 1.1, 0.22, trimMat, G);
    }

    // Staggered Staircases (Floor 1->2 on East x: 8..14, Floor 2->3 on West x: -14..-8)
    if (f === 0) {
      _buildStairFlight(group, collisionManager, 8.0, 14.0, 3.5, -3.5, y, y + FLOOR_HEIGHT, trimMat, G);
    } else if (f === 1) {
      _buildStairFlight(group, collisionManager, -14.0, -8.0, 3.5, -3.5, y, y + FLOOR_HEIGHT, trimMat, G);
    }

    if (f === 0) {
      // === GROUND FLOOR: GDN SHOPS + CLASSROOMS ===
      // Ganga Xerox, NSS Office & Little Shop along East Corridor
      [
        { name: 'GANGA XEROX', z: -12, col: 0x7e22ce },
        { name: 'NSS OFFICE', z: 8, col: 0x1d4ed8 },
        { name: 'LITTLE SHOP', z: 16, col: 0xbe185d },
      ].forEach((k) => {
        const counter = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.0, 3.6), woodMat);
        counter.position.set(25.5, 0.5, k.z);
        group.add(counter);
        collisionManager.addCenteredBox(25.5, 0.5, k.z, 2.2, 1.0, 3.6, G, k.name);

        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(3.2, 0.65),
          new THREE.MeshBasicMaterial({
            map: createSignTexture(k.name, {
              width: 256, height: 64, bgColor: '#1e293b', textColor: '#facc15', font: 'bold 26px sans-serif',
            }),
          })
        );
        sign.rotation.y = -Math.PI / 2;
        sign.position.set(27.6, 2.8, k.z);
        group.add(sign);
      });
    }

    // Classrooms on North Wing & West/East Wings on all 3 floors (109, 110, 209, 210, 309, 310)
    const rooms = [
      { code: `${floorNum}09`, xMin: -14, xMax: -4, zMin: -27.5, zMax: -20.5, doorSide: 'south' },
      { code: `${floorNum}10`, xMin: 4, xMax: 14, zMin: -27.5, zMax: -20.5, doorSide: 'south' },
      { code: `${floorNum}11`, xMin: -27.5, xMax: -20.5, zMin: -16, zMax: -6, doorSide: 'east' },
    ];
    rooms.forEach((rm) => {
      _buildClassroom(group, collisionManager, {
        ...rm,
        y,
        wallMat,
        woodMat,
        metalMat,
        whiteboardMat,
        deskTopGeo,
        benchSeatGeo,
        legGeo,
        fanBlades,
        G,
      });
    });

    // Floor & Department Banner
    const GDN_DEPTS = [
      'SCHOOL OF MECHANICAL ENG (SMEC) & HEALTH CENTRE',
      'THERMAL, FLUIDS, PHYSICS & CHEMISTRY LABS',
      'ADVANCED MANUFACTURING & RESEARCH LABS',
    ];
    const flSign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 0.55),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(`G.D. NAIDU BLOCK — FLOOR ${floorNum}`, {
          width: 384, height: 64, bgColor: '#1e3a5f', textColor: '#facc15', font: 'bold 24px sans-serif',
        }),
      })
    );
    flSign.position.set(0, y + 3.2, 4.8);
    flSign.rotation.y = Math.PI;
    const deptSign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 0.54),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(GDN_DEPTS[f], {
          width: 448, height: 64, bgColor: '#0f172a', textColor: '#fef08a', font: 'bold 18px sans-serif', borderColor: '#facc15',
        }),
      })
    );
    deptSign.position.set(0, y + 3.55, -4.8);
    group.add(flSign, deptSign);
  }

  // Roof over Wings & Spine (leaving North & South courtyard gardens OPEN-TOP!)
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xd9cdb8, roughness: 0.85 });
  const rW = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.4, 56.4), roofMat);
  rW.position.set(-22, totalH + 0.2, 0);
  const rE = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.4, 56.4), roofMat);
  rE.position.set(22, totalH + 0.2, 0);
  const rN = new THREE.Mesh(new THREE.BoxGeometry(33, 0.4, 10.5), roofMat);
  rN.position.set(0, totalH + 0.2, -23);
  const rS = new THREE.Mesh(new THREE.BoxGeometry(33, 0.4, 12.5), roofMat);
  rS.position.set(0, totalH + 0.2, 22);
  const rMid = new THREE.Mesh(new THREE.BoxGeometry(33, 0.4, 10.5), roofMat);
  rMid.position.set(0, totalH + 0.2, 0);
  group.add(rW, rE, rN, rS, rMid);

  // 4. GDN East Exit (Chandra Ave)
  const gdnExitGate = createDoubleDoorGate({ width: 5.2, height: 3.6, style: 'glass-brass' });
  gdnExitGate.rotation.y = Math.PI / 2;
  gdnExitGate.position.set(27.8, 0, 0);
  group.add(gdnExitGate);

  const gdnExitPad = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.5, 24),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide })
  );
  gdnExitPad.rotation.x = -Math.PI / 2;
  gdnExitPad.position.set(25.2, 0.04, 0);
  group.add(gdnExitPad);

  return {
    group,
    spawnPoint: new THREE.Vector3(22.2, 0, 0),
    spawnYaw: Math.PI / 2,
    bounds: { minX: -27.4, maxX: 27.4, minZ: -27.4, maxZ: 27.4 },
    cameraBounds: { minX: -27.0, maxX: 27.0, minY: 0.6, maxY: 11.9, minZ: -27.0, maxZ: 27.0 },
    exitTrigger: {
      id: 'gdn-exit',
      position: new THREE.Vector3(25.2, 0, 0),
      radius: 2.6,
      label: 'Exit to Chandra Avenue',
      action: 'exit-interior',
      exitSide: 'gdn',
    },
    liftTriggers,
    update(dt) {
      for (let i = 0; i < fanBlades.length; i++) {
        fanBlades[i].rotation.y += dt * 7.5;
      }
    },
  };
}

function _buildHealthCentreWing(group, collisionManager, wallMat, woodMat, metalMat, G) {
  // Partition wall separating Hospital from South Courtyard (with open connecting doorway at x = -12)
  _addWall(group, collisionManager, -10, 2.0, 16, 8, 4.0, 0.24, wallMat, G);
  // Hospital Reception Counter
  const rec = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.05, 1.0), woodMat);
  rec.position.set(-22, 0.525, 22);
  group.add(rec);
  collisionManager.addCenteredBox(-22, 0.55, 22, 4.2, 1.1, 1.0, G, 'Hospital Reception');

  const recSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 0.65),
    new THREE.MeshBasicMaterial({
      map: createSignTexture('VIT HEALTH CENTRE', {
        width: 384, height: 72, bgColor: '#dc2626', textColor: '#ffffff', font: 'bold 28px sans-serif',
      }),
    })
  );
  recSign.position.set(-22, 2.8, 27.6);
  recSign.rotation.y = Math.PI;
  group.add(recSign);

  // 3 Hospital Beds with Blue Blankets & White Pillows
  const bedMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.7 });
  const pillowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  [-12, -7, -2].forEach((bx) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 2.4), metalMat);
    frame.position.set(bx, 0.25, 25.5);
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.2, 2.2), bedMat);
    mattress.position.set(bx, 0.58, 25.5);
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.14, 0.5), pillowMat);
    pillow.position.set(bx, 0.72, 26.3);
    group.add(frame, mattress, pillow);
    collisionManager.addCenteredBox(bx, 0.4, 25.5, 1.4, 0.8, 2.4, G, 'Hospital Bed');
  });
}

function _buildCourtyardGardens(group, collisionManager, G) {
  const grassTex = createGrassTexture(14);
  const lawn = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.9 })
  );
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(0, -0.02, 0);
  lawn.receiveShadow = true;
  group.add(lawn);

  const brickTex = createBrickPaverTexture(4, 4);
  const pathMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.85 });
  const pathN = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 12), pathMat);
  pathN.rotation.x = -Math.PI / 2;
  pathN.position.set(0, 0.02, -11.5);
  const pathS = pathN.clone();
  pathS.position.set(0, 0.02, 11.5);
  group.add(pathN, pathS);

  addInstancedForest(
    group,
    collisionManager,
    [[-9, -11.5], [9, -11.5], [-9, 11.5], [9, 11.5]].map(([tx, tz], i) => ({
      x: tx,
      z: tz,
      scale: 0.8,
      kind: i % 2 === 0 ? 'broadleaf' : 'palm',
    })),
    G
  );
}

function _buildClassroom(group, collisionManager, cfg) {
  const {
    code, xMin, xMax, zMin, zMax, y, doorSide,
    wallMat, woodMat, metalMat, whiteboardMat,
    deskTopGeo, benchSeatGeo, legGeo, fanBlades, G,
  } = cfg;

  const cx = (xMin + xMax) / 2;
  const cz = (zMin + zMax) / 2;
  const wallH = FLOOR_HEIGHT - 0.25;
  const w = xMax - xMin;
  const d = zMax - zMin;

  if (doorSide === 'east') {
    _addWall(group, collisionManager, cx, y + wallH / 2, zMin, w, wallH, 0.22, wallMat, G);
    _addWall(group, collisionManager, cx, y + wallH / 2, zMax, w, wallH, 0.22, wallMat, G);
    _addWall(group, collisionManager, xMin, y + wallH / 2, cz, 0.22, wallH, d, wallMat, G);
    _addWall(group, collisionManager, xMax, y + wallH / 2, cz - 3.05, 0.24, wallH, 3.9, wallMat, G);
    _addWall(group, collisionManager, xMax, y + wallH / 2, cz + 3.05, 0.24, wallH, 3.9, wallMat, G);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.35, 2.2), wallMat);
    lintel.position.set(xMax, y + 3.3, cz);
    group.add(lintel);

    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(1.0, 0.36),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(code, { width: 128, height: 64, bgColor: '#f1f5f9', textColor: '#1e293b', font: 'bold 38px Georgia, serif' }),
      })
    );
    plaque.position.set(xMax + 0.15, y + 2.95, cz);
    plaque.rotation.y = Math.PI / 2;
    group.add(plaque);

    const hd = createHingedDoor({
      width: 2.0,
      height: 2.55,
      wallThick: 0.24,
      style: 'oak',
      swingAngle: 1.4,
      groupId: G,
      worldX: xMax,
      worldY: y,
      worldZ: cz,
    });
    hd.root.rotation.y = Math.PI / 2;
    hd.root.position.set(xMax, y, cz);
    group.add(hd.root);
  } else {
    _addWall(group, collisionManager, xMin, y + wallH / 2, cz, 0.22, wallH, d, wallMat, G);
    _addWall(group, collisionManager, xMax, y + wallH / 2, cz, 0.22, wallH, d, wallMat, G);
    _addWall(group, collisionManager, cx, y + wallH / 2, zMin, w, wallH, 0.22, wallMat, G);
    _addWall(group, collisionManager, cx - 3.05, y + wallH / 2, zMax, 3.9, wallH, 0.24, wallMat, G);
    _addWall(group, collisionManager, cx + 3.05, y + wallH / 2, zMax, 3.9, wallH, 0.24, wallMat, G);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.35, 0.24), wallMat);
    lintel.position.set(cx, y + 3.3, zMax);
    group.add(lintel);

    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(1.0, 0.36),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(code, { width: 128, height: 64, bgColor: '#f1f5f9', textColor: '#1e293b', font: 'bold 38px Georgia, serif' }),
      })
    );
    plaque.position.set(cx, y + 2.95, zMax + 0.15);
    group.add(plaque);

    const hd = createHingedDoor({
      width: 2.0,
      height: 2.55,
      wallThick: 0.24,
      style: 'oak',
      swingAngle: -1.4,
      groupId: G,
      worldX: cx,
      worldY: y,
      worldZ: zMax,
    });
    hd.root.position.set(cx, y, zMax);
    group.add(hd.root);
  }

  // Specialized Engineering Labs across GDN Block (Mechanical Workshop, Physics, Chemistry & Research)
  const gdnLabs = {
    '111': 'mechanical',
    '209': 'physics',
    '210': 'chemistry',
    '310': 'research',
    '311': 'research',
  };
  if (gdnLabs[code]) {
    populateLaboratoryRoom(group, collisionManager, {
      type: gdnLabs[code],
      xMin,
      xMax,
      zMin,
      zMax,
      y,
      doorSide,
      floorH: FLOOR_HEIGHT,
      G,
    });
    return;
  }

  // Dais, Whiteboard, Smartboard, Wall Clock, AC, Noticeboard, Projector & Chair
  const dais = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.2, 1.4), woodMat);
  dais.position.set(cx, y + 0.1, zMin + 1.0);
  const wb = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 0.08), whiteboardMat);
  wb.position.set(cx, y + 1.9, zMin + 0.24);
  const bin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.15, 0.55, 8),
    new THREE.MeshStandardMaterial({ color: 0xdc2626 })
  );
  bin.position.set(cx + 2.4, y + 0.28, zMin + 0.8);
  group.add(dais, wb, bin);
  addAcademicRoomTech(group, {
    frontWallX: cx,
    frontWallY: y + 2.0,
    frontWallZ: zMin + 0.25,
    facingRotY: 0,
    sideWallX: xMin + 0.22,
    sideWallZ: cz,
    sideRotY: Math.PI / 2,
    roomCenterX: cx,
    roomCenterZ: cz,
    ceilY: y + FLOOR_HEIGHT - 0.2,
    boardTitle: `GDN ${code} • VIT LECTURE ROOM`,
    boardLines: ['Thermodynamics & Solid Mechanics', 'Manufacturing & Systems'],
  });
  addOfficeChair(group, cx, y + 0.2, zMin + 1.4, 0);

  [-0.3, 1.8].forEach((dz) => {
    [-1.4, 1.4].forEach((dx) => {
      const rx = cx + dx;
      const rz = cz + dz;
      const top = new THREE.Mesh(deskTopGeo, woodMat);
      top.position.set(rx, y + 0.74, rz - 0.2);
      const seat = new THREE.Mesh(benchSeatGeo, woodMat);
      seat.position.set(rx, y + 0.44, rz + 0.2);
      const legL = new THREE.Mesh(legGeo, metalMat);
      legL.position.set(rx - 1.1, y + 0.35, rz);
      const legR = new THREE.Mesh(legGeo, metalMat);
      legR.position.set(rx + 1.1, y + 0.35, rz);
      group.add(top, seat, legL, legR);
      collisionManager.addCenteredBox(rx, y + 0.45, rz, 2.6, 0.9, 0.9, G, 'GDN Desk');
    });
  });

  const fan = addSpinningCeilingFan(group, cx, y + FLOOR_HEIGHT - 0.14, cz, 0.66);
  fanBlades.push(fan);
}

function _addSlab(group, collisionManager, xMin, xMax, zMin, zMax, y, mat, G) {
  const w = xMax - xMin;
  const d = zMax - zMin;
  const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.25, d), mat);
  slab.position.set((xMin + xMax) / 2, y - 0.125, (zMin + zMax) / 2);
  slab.receiveShadow = true;
  group.add(slab);
  collisionManager.addFloor(xMin, xMax, zMin, zMax, y, G);
}

function _addWall(group, collisionManager, x, y, z, w, h, d, mat, G) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  group.add(mesh);
  collisionManager.addCenteredBox(x, y, z, w, h, d, G, 'GDN Wall');
}

function _buildStairFlight(group, collisionManager, xMin, xMax, zStart, zEnd, yStart, yEnd, mat, G) {
  buildStairFlightWithRailings(group, collisionManager, xMin, xMax, zStart, zEnd, yStart, yEnd, G, 14);
}
