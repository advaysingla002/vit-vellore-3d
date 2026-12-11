import * as THREE from 'three';
import { buildStairFlightWithRailings } from '../core/stairs.js';
import {
  createBrickPaverTexture,
  createFloorTileTexture,
  createGrassTexture,
  createMarbleFloorTexture,
  createSignTexture,
  createWoodTexture,
} from '../core/textures.js';
import { createDoubleDoorGate, createHingedDoor } from '../core/doors.js';
import { createMaleSecurityGuard } from '../core/securityGuards.js';
import {
  addAcademicRoomTech,
  addCorridorWaterDispenser,
  addOfficeChair,
  addSpinningCeilingFan,
  addWashroomPolish,
  populateLaboratoryRoom,
} from './labBuilder.js';
import { addInstancedForest } from '../world/realisticTrees.js';

const FLOOR_HEIGHT = 4.2;
const NUM_FLOORS = 3;

/**
 * Builds the 3-floor Hexagonal Sir M. Visvesvaraya Block (SMV) interior:
 * - Clean stairwell openings on Floors 2 & 3 (no solid slab blocking stairs!)
 * - Gap-free enclosed classrooms along West, East, and North wings
 * - Working Lift (Elevator) in the central hub cycling Floors 1 -> 2 -> 3
 * - Open-top courtyard gardens inside with zero floor voids or classroom grass
 */
export function buildSMVInterior(collisionManager) {
  const group = new THREE.Group();
  group.name = 'SMVBlockInterior';
  group.visible = false;

  const G = 'smvBlock';
  const tileTex = createFloorTileTexture(20, 20);
  const marbleTex = createMarbleFloorTexture(10, 10);
  const woodTex = createWoodTexture(1, 1);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.78 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xdce0e6, roughness: 0.65 });
  const floorMat = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.55 });
  const lobbyFloorMat = new THREE.MeshStandardMaterial({ map: marbleTex, roughness: 0.25, metalness: 0.08 });
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.7 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x353c45, roughness: 0.5 });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.25, metalness: 0.75 });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x6b4326, roughness: 0.68 });
  const whiteboardMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  const porcelainMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22, metalness: 0.08 });
  const mirrorMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.08, metalness: 0.92 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.16, metalness: 0.9 });
  const ledStripMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 0.7,
    roughness: 0.2,
  });

  const deskTopGeo = new THREE.BoxGeometry(2.6, 0.09, 0.48);
  const benchSeatGeo = new THREE.BoxGeometry(2.6, 0.08, 0.36);
  const legGeo = new THREE.BoxGeometry(0.08, 0.7, 0.42);
  const fanBlades = [];

  // 1. Open-Top Courtyard Gardens (at y = -0.02 so tiled floors at y = 0 cover wings cleanly)
  _buildHexGarden(group, collisionManager, G);

  // 2. Hexagonal Outer Perimeter Walls (apothem = 31m, 3 floors tall = 12.6m)
  const totalH = NUM_FLOORS * FLOOR_HEIGHT;
  const apothem = 31.0;
  const sideLen = 36.4;

  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    const wx = Math.sin(angle) * apothem;
    const wz = Math.cos(angle) * apothem;

    if (i === 0) {
      // South entrance wall with 5.8m doorway gap
      _addWall(group, collisionManager, -10.5, totalH / 2, apothem, 15.2, totalH, 0.45, wallMat, G);
      _addWall(group, collisionManager, 10.5, totalH / 2, apothem, 15.2, totalH, 0.45, wallMat, G);
      _addWall(group, collisionManager, 0, 8.3, apothem, 6.0, totalH - 4.0, 0.45, wallMat, G);
    } else {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(sideLen, totalH, 0.45), wallMat);
      wall.position.set(wx, totalH / 2, wz);
      wall.rotation.y = angle;
      wall.receiveShadow = true;
      group.add(wall);

      for (let s = 0; s < 6; s++) {
        const lx = -15.0 + s * 6.0;
        const cx = wx + Math.cos(angle) * lx;
        const cz = wz - Math.sin(angle) * lx;
        collisionManager.addCenteredBox(cx, totalH / 2, cz, 6.2, totalH, 1.2, G, 'SMV Outer Wall');
      }
    }
  }

  // 3. Build 3 Walkable Floors
  const liftTriggers = [];

  for (let f = 0; f < NUM_FLOORS; f++) {
    const y = f * FLOOR_HEIGHT;
    const floorNum = f + 1;

    // South Wing (z: 18..31) — staggered stairwells (never stair over stair) with solid top & bottom landings!
    if (f === 0) {
      _addSlab(group, collisionManager, -31, 31, 18, 31, y, floorMat, G);
    } else if (f === 1) {
      // Floor 2: East stairwell opening (x: 10..14, z: 20..29) with solid landings at z: 18..20 and 29..31
      _addSlab(group, collisionManager, -31, 10, 18, 31, y, floorMat, G);
      _addSlab(group, collisionManager, 14, 31, 18, 31, y, floorMat, G);
      _addSlab(group, collisionManager, 10, 14, 18, 20, y, floorMat, G);
      _addSlab(group, collisionManager, 10, 14, 29, 31, y, floorMat, G);
    } else {
      // Floor 3: West stairwell opening (x: -14..-10, z: 20..29) with solid landings at z: 18..20 and 29..31
      _addSlab(group, collisionManager, -31, -14, 18, 31, y, floorMat, G);
      _addSlab(group, collisionManager, -10, 31, 18, 31, y, floorMat, G);
      _addSlab(group, collisionManager, -14, -10, 18, 20, y, floorMat, G);
      _addSlab(group, collisionManager, -14, -10, 29, 31, y, floorMat, G);
    }

    // North, West, East Wings + Central Radial Bridges
    _addSlab(group, collisionManager, -31, 31, -31, -18, y, floorMat, G);
    _addSlab(group, collisionManager, -31, -18, -18, 18, y, floorMat, G);
    _addSlab(group, collisionManager, 18, 31, -18, 18, y, floorMat, G);
    _addSlab(group, collisionManager, -4.5, 4.5, -18, 18, y, floorMat, G);
    _addSlab(group, collisionManager, -18, 18, -4.5, 4.5, y, floorMat, G);

    // Upper-floor safety parapets overlooking courtyard gardens
    if (f > 0) {
      [-18.1, 18.1].forEach((px) => {
        _addWall(group, collisionManager, px, y + 0.55, 11.2, 0.22, 1.1, 13.5, trimMat, G);
        _addWall(group, collisionManager, px, y + 0.55, -11.2, 0.22, 1.1, 13.5, trimMat, G);
      });
      [-18.1, 18.1].forEach((pz) => {
        _addWall(group, collisionManager, -11.2, y + 0.55, pz, 13.5, 1.1, 0.22, trimMat, G);
        _addWall(group, collisionManager, 11.2, y + 0.55, pz, 13.5, 1.1, 0.22, trimMat, G);
      });
    }

    // Staggered Staircases (Floor 1->2 on East x: 10..14, Floor 2->3 on West x: -14..-10)
    if (f === 0) {
      _buildStairFlight(group, collisionManager, 10.0, 14.0, 29.0, 20.0, y, y + FLOOR_HEIGHT, trimMat, G);
    } else if (f === 1) {
      _buildStairFlight(group, collisionManager, -14.0, -10.0, 29.0, 20.0, y, y + FLOOR_HEIGHT, trimMat, G);
    }

    // Working Lift (Elevator) in Central Hub (x = 0, z = -12)
    const liftCab = new THREE.Mesh(new THREE.BoxGeometry(3.2, FLOOR_HEIGHT - 0.3, 2.4), silverMat);
    liftCab.position.set(0, y + (FLOOR_HEIGHT - 0.3) / 2, -13.2);
    group.add(liftCab);
    collisionManager.addCenteredBox(0, y + 1.8, -13.2, 3.2, 3.6, 2.4, G, 'SMV Lift Shaft');

    const liftDoor = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.6, 0.1), metalMat);
    liftDoor.position.set(0, y + 1.3, -11.95);
    group.add(liftDoor);

    const liftSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 0.55),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(`LIFT — FLOOR ${floorNum}`, {
          width: 256, height: 64, bgColor: '#0f172a', textColor: '#38bdf8', font: 'bold 26px sans-serif',
        }),
      })
    );
    liftSign.position.set(0, y + 3.1, -11.92);
    group.add(liftSign);

    const liftPad = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.25, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
    );
    liftPad.rotation.x = -Math.PI / 2;
    liftPad.position.set(0, y + 0.04, -10.2);
    group.add(liftPad);

    const nextFloor = (f + 1) % NUM_FLOORS;
    liftTriggers.push({
      id: `smv-lift-f${floorNum}`,
      position: new THREE.Vector3(0, y, -10.2),
      radius: 2.3,
      label: `Take Lift to Floor ${nextFloor + 1}`,
      action: 'use-lift',
      targetY: nextFloor * FLOOR_HEIGHT,
      targetPos: new THREE.Vector3(0, nextFloor * FLOOR_HEIGHT, -9.8),
    });

    // Enclosed Gap-Free Classrooms (4 fully sealed sides inside the safe wing bounds!)
    const rooms = [
      { code: `SMV ${floorNum}01`, xMin: -28.0, xMax: -21.5, zMin: -12, zMax: -2, doorSide: 'east' },
      { code: `SMV ${floorNum}02`, xMin: -28.0, xMax: -21.5, zMin: 2, zMax: 12, doorSide: 'east' },
      { code: `SMV ${floorNum}03`, xMin: 21.5, xMax: 28.0, zMin: -12, zMax: -2, doorSide: 'west' },
      { code: `SMV ${floorNum}04`, xMin: 21.5, xMax: 28.0, zMin: 2, zMax: 12, doorSide: 'west' },
      { code: `SMV ${floorNum}05`, xMin: -16.0, xMax: -6.0, zMin: -28.0, zMax: -21.5, doorSide: 'south' },
      { code: `SMV ${floorNum}06`, xMin: 6.0, xMax: 16.0, zMin: -28.0, zMax: -21.5, doorSide: 'south' },
    ];

    rooms.forEach((rm) => {
      _buildSMVClassroom(group, collisionManager, {
        ...rm,
        y,
        wallMat,
        woodMat,
        metalMat,
        doorMat,
        whiteboardMat,
        deskTopGeo,
        benchSeatGeo,
        legGeo,
        fanBlades,
        G,
      });
    });

    // Floor & Department Banner
    const SMV_DEPTS = [
      'SCHOOL OF BIO SCIENCES & TECH (SBST) • COMPUTER LABS',
      'SCHOOL OF ELECTRONICS (SENSE) • VLSI & COMPUTER LABS',
      'DEPARTMENT OF CHEMISTRY & APPLIED PHYSICS (SAS)',
    ];
    const flSign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.55),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(`SMV HEXAGON — FLOOR ${floorNum}`, {
          width: 360, height: 64, bgColor: '#1e3a5f', textColor: '#facc15', font: 'bold 26px sans-serif',
        }),
      })
    );
    flSign.position.set(0, y + 3.2, 18.2);
    flSign.rotation.y = Math.PI;
    const deptSign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 0.54),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(SMV_DEPTS[f], {
          width: 448, height: 64, bgColor: '#0f172a', textColor: '#fef08a', font: 'bold 18px sans-serif', borderColor: '#facc15',
        }),
      })
    );
    deptSign.position.set(0, y + 3.6, -18.2);
    group.add(flSign, deptSign);

    // Corridor Water Dispenser & Ceiling LED Light Troffers on every floor
    addCorridorWaterDispenser(group, collisionManager, -16.8, y, -16.2, G);
    [-18, -6, 6, 18].forEach((lx) => {
      const trofferS = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.45), ledStripMat);
      trofferS.position.set(lx, y + FLOOR_HEIGHT - 0.16, 22.0);
      const trofferN = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.45), ledStripMat);
      trofferN.position.set(lx, y + FLOOR_HEIGHT - 0.16, -20.0);
      group.add(trofferS, trofferN);
    });

    // Ground Floor Marble Lobby Reception & Security Guard
    if (f === 0) {
      const lobbyCarpet = new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.03, 8.0), lobbyFloorMat);
      lobbyCarpet.position.set(0, 0.015, 24.0);
      const recDesk = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.05, 1.0), woodMat);
      recDesk.position.set(-6.5, 0.525, 24.5);
      collisionManager.addCenteredBox(-6.5, 0.525, 24.5, 4.2, 1.05, 1.0, G, 'SMV Reception Desk');
      const guard = createMaleSecurityGuard();
      guard.position.set(4.5, 0, 26.5);
      group.add(lobbyCarpet, recDesk, guard);
    }

    // Boys Washroom (SW Wing Corner: x -28.5..-21.5, z 20.5..29.5) & Girls Washroom (SE Wing Corner: x 21.5..28.5, z 20.5..29.5)
    _buildSMVWashroom(group, collisionManager, {
      label: 'BOYS WASHROOM',
      xMin: -28.5,
      xMax: -21.5,
      zMin: 20.5,
      zMax: 29.5,
      y,
      wallMat,
      porcelainMat,
      mirrorMat,
      chromeMat,
      G,
    });
    _buildSMVWashroom(group, collisionManager, {
      label: 'GIRLS WASHROOM',
      xMin: 21.5,
      xMax: 28.5,
      zMin: 20.5,
      zMax: 29.5,
      y,
      wallMat,
      porcelainMat,
      mirrorMat,
      chromeMat,
      G,
    });
  }

  // Top Roof Ring + Royal-Blue North Skylight + Central Bridges Roof (leaving only courtyard gardens open-top!)
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.78 });
  const blueRoofMat = new THREE.MeshStandardMaterial({ color: 0x1e5aa8, roughness: 0.45, metalness: 0.25 });
  const roofN = new THREE.Mesh(new THREE.BoxGeometry(64, 0.4, 14), blueRoofMat);
  roofN.position.set(0, totalH + 0.2, -25);
  const roofS = new THREE.Mesh(new THREE.BoxGeometry(64, 0.4, 14), roofMat);
  roofS.position.set(0, totalH + 0.2, 25);
  const roofW = new THREE.Mesh(new THREE.BoxGeometry(14, 0.4, 38), roofMat);
  roofW.position.set(-25, totalH + 0.2, 0);
  const roofE = new THREE.Mesh(new THREE.BoxGeometry(14, 0.4, 38), roofMat);
  roofE.position.set(25, totalH + 0.2, 0);
  const roofBridgeNS = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.4, 36), roofMat);
  roofBridgeNS.position.set(0, totalH + 0.2, 0);
  const roofBridgeEW = new THREE.Mesh(new THREE.BoxGeometry(36, 0.4, 9.4), roofMat);
  roofBridgeEW.position.set(0, totalH + 0.2, 0);
  group.add(roofN, roofS, roofW, roofE, roofBridgeNS, roofBridgeEW);

  // South Exit Gate & Pad
  const exitGate = createDoubleDoorGate({ width: 5.8, height: 4.0, style: 'glass-brass' });
  exitGate.position.set(0, 0, 30.85);
  group.add(exitGate);

  const exitPad = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.5, 24),
    new THREE.MeshBasicMaterial({ color: 0xf5b942, side: THREE.DoubleSide })
  );
  exitPad.rotation.x = -Math.PI / 2;
  exitPad.position.set(0, 0.04, 28.4);
  group.add(exitPad);

  const exitSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 0.65),
    new THREE.MeshBasicMaterial({
      map: createSignTexture('EXIT TO KING ROAD', {
        width: 360, height: 80, bgColor: '#1b6e35', textColor: '#ffffff', font: 'bold 30px sans-serif',
      }),
    })
  );
  exitSign.rotation.y = Math.PI;
  exitSign.position.set(0, 3.6, 30.6);
  group.add(exitSign);

  const exitTrigger = {
    id: 'smv-exit',
    position: new THREE.Vector3(0, 0, 28.4),
    radius: 2.6,
    label: 'Exit to King Road',
    action: 'exit-interior',
  };

  return {
    group,
    spawnPoint: new THREE.Vector3(0, 0, 25.0),
    spawnYaw: Math.PI,
    bounds: { minX: -27.5, maxX: 27.5, minZ: -27.5, maxZ: 30.2 },
    cameraBounds: { minX: -27.0, maxX: 27.0, minY: 0.6, maxY: 11.9, minZ: -27.0, maxZ: 29.8 },
    exitTrigger,
    liftTriggers,
    update(dt) {
      for (let i = 0; i < fanBlades.length; i++) {
        fanBlades[i].rotation.y += dt * 7.5;
      }
    },
  };
}

function _buildHexGarden(group, collisionManager, G) {
  const grassTex = createGrassTexture(16);
  const lawn = new THREE.Mesh(
    new THREE.PlaneGeometry(72, 72),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.9 })
  );
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(0, -0.02, 0);
  lawn.receiveShadow = true;
  group.add(lawn);

  const brickTex = createBrickPaverTexture(5, 5);
  const pathMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.85 });
  const pathNS = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 36), pathMat);
  pathNS.rotation.x = -Math.PI / 2;
  pathNS.position.set(0, 0.03, 0);
  const pathEW = new THREE.Mesh(new THREE.PlaneGeometry(36, 3.2), pathMat);
  pathEW.rotation.x = -Math.PI / 2;
  pathEW.position.set(0, 0.032, 0);
  group.add(pathNS, pathEW);

  addInstancedForest(
    group,
    collisionManager,
    [[-10, -10], [10, -10], [-10, 10], [10, 10]].map(([tx, tz], i) => ({
      x: tx,
      z: tz,
      scale: 0.85,
      kind: i % 2 === 0 ? 'broadleaf' : 'palm',
    })),
    G
  );
}

function _buildSMVClassroom(group, collisionManager, cfg) {
  const {
    code, xMin, xMax, zMin, zMax, y, doorSide,
    wallMat, woodMat, metalMat, doorMat, whiteboardMat,
    deskTopGeo, benchSeatGeo, legGeo, fanBlades, G,
  } = cfg;

  const cx = (xMin + xMax) / 2;
  const cz = (zMin + zMax) / 2;
  const wallH = FLOOR_HEIGHT - 0.25;
  const w = xMax - xMin;
  const d = zMax - zMin;

  // Fully enclose all 4 walls of the classroom (with 2.2m doorway gap + lintel!)
  if (doorSide === 'east' || doorSide === 'west') {
    _addWall(group, collisionManager, cx, y + wallH / 2, zMin, w, wallH, 0.22, wallMat, G);
    _addWall(group, collisionManager, cx, y + wallH / 2, zMax, w, wallH, 0.22, wallMat, G);
    const backX = doorSide === 'east' ? xMin : xMax;
    _addWall(group, collisionManager, backX, y + wallH / 2, cz, 0.22, wallH, d, wallMat, G);

    const doorX = doorSide === 'east' ? xMax : xMin;
    _addWall(group, collisionManager, doorX, y + wallH / 2, cz - 3.05, 0.24, wallH, 3.9, wallMat, G);
    _addWall(group, collisionManager, doorX, y + wallH / 2, cz + 3.05, 0.24, wallH, 3.9, wallMat, G);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.35, 2.2), wallMat);
    lintel.position.set(doorX, y + 3.3, cz);
    group.add(lintel);

    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 0.36),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(code, {
          width: 192, height: 64, bgColor: '#f1f5f9', textColor: '#1e293b', font: 'bold 34px Georgia, serif',
        }),
      })
    );
    plaque.position.set(doorX + (doorSide === 'east' ? 0.15 : -0.15), y + 2.95, cz);
    plaque.rotation.y = doorSide === 'east' ? Math.PI / 2 : -Math.PI / 2;
    group.add(plaque);

    const hd = createHingedDoor({
      width: 2.0,
      height: 2.55,
      wallThick: 0.24,
      style: 'oak',
      swingAngle: doorSide === 'east' ? 1.4 : -1.4,
      groupId: G,
      worldX: doorX,
      worldY: y,
      worldZ: cz,
    });
    hd.root.rotation.y = Math.PI / 2;
    hd.root.position.set(doorX, y, cz);
    group.add(hd.root);
  } else {
    _addWall(group, collisionManager, xMin, y + wallH / 2, cz, 0.22, wallH, d, wallMat, G);
    _addWall(group, collisionManager, xMax, y + wallH / 2, cz, 0.22, wallH, d, wallMat, G);
    _addWall(group, collisionManager, cx, y + wallH / 2, zMin, w, wallH, 0.22, wallMat, G);

    const doorZ = zMax;
    _addWall(group, collisionManager, cx - 3.05, y + wallH / 2, doorZ, 3.9, wallH, 0.24, wallMat, G);
    _addWall(group, collisionManager, cx + 3.05, y + wallH / 2, doorZ, 3.9, wallH, 0.24, wallMat, G);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.35, 0.24), wallMat);
    lintel.position.set(cx, y + 3.3, doorZ);
    group.add(lintel);

    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 0.36),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(code, {
          width: 192, height: 64, bgColor: '#f1f5f9', textColor: '#1e293b', font: 'bold 34px Georgia, serif',
        }),
      })
    );
    plaque.position.set(cx, y + 2.95, doorZ + 0.15);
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
      worldZ: doorZ,
    });
    hd.root.position.set(cx, y, doorZ);
    group.add(hd.root);
  }

  // Specialized SMV Computer Labs & Engineering Laboratories across Floors 1, 2 & 3!
  const labTypes = {
    'SMV 105': 'computer',
    'SMV 106': 'computer',
    'SMV 203': 'electronics',
    'SMV 204': 'electronics',
    'SMV 205': 'computer',
    'SMV 206': 'computer',
    'SMV 303': 'physics',
    'SMV 304': 'physics',
    'SMV 305': 'chemistry',
    'SMV 306': 'chemistry',
  };
  if (labTypes[code]) {
    populateLaboratoryRoom(group, collisionManager, {
      type: labTypes[code],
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

  // Raised dais, Smartboard, Wall Clock, Split AC, Noticeboard & Projector
  const dais = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.2, 1.4), woodMat);
  dais.position.set(cx, y + 0.1, zMin + 1.0);
  const wb = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 0.08), whiteboardMat);
  wb.position.set(cx, y + 1.9, zMin + 0.24);
  group.add(dais, wb);
  addAcademicRoomTech(group, {
    frontWallX: cx,
    frontWallY: y + 2.1,
    frontWallZ: zMin + 0.25,
    facingRotY: 0,
    sideWallX: xMin + 0.22,
    sideWallZ: cz,
    sideRotY: Math.PI / 2,
    roomCenterX: cx,
    roomCenterZ: cz,
    ceilY: y + FLOOR_HEIGHT - 0.2,
    boardTitle: `${code} • VIT SMV BLOCK`,
    boardLines: ['VLSI Design & Embedded Systems', 'Applied Physics & Chemistry'],
  });
  addOfficeChair(group, cx, y + 0.2, zMin + 1.4, 0);

  // 2 Rows of Student Desks & Benches
  [-0.5, 1.8].forEach((dz) => {
    [-1.45, 1.45].forEach((dx) => {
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
      collisionManager.addCenteredBox(rx, y + 0.45, rz, 2.6, 0.9, 0.9, G, 'SMV Desk');
    });
  });

  // Ceiling Fan (downrod, motor & 3 angled aerodynamic blades)
  const fan = addSpinningCeilingFan(group, cx, y + FLOOR_HEIGHT - 0.14, cz, 0.66);
  fanBlades.push(fan);
  void doorMat;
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
  collisionManager.addCenteredBox(x, y, z, w, h, d, G, 'SMV Wall');
}

function _buildStairFlight(group, collisionManager, xMin, xMax, zStart, zEnd, yStart, yEnd, mat, G) {
  buildStairFlightWithRailings(group, collisionManager, xMin, xMax, zStart, zEnd, yStart, yEnd, G, 14);
}

function _buildSMVWashroom(group, collisionManager, cfg) {
  const { label, xMin, xMax, zMin, zMax, y, wallMat, porcelainMat, mirrorMat, chromeMat, G } = cfg;
  const cx = (xMin + xMax) / 2;
  const cz = (zMin + zMax) / 2;
  const w = xMax - xMin;
  const d = zMax - zMin;
  const wallH = FLOOR_HEIGHT - 0.25;

  // Enclosed outer walls with North doorway gap at zMin
  _addWall(group, collisionManager, xMin, y + wallH / 2, cz, 0.22, wallH, d, wallMat, G);
  _addWall(group, collisionManager, xMax, y + wallH / 2, cz, 0.22, wallH, d, wallMat, G);
  _addWall(group, collisionManager, cx, y + wallH / 2, zMax, w, wallH, 0.22, wallMat, G);
  _addWall(group, collisionManager, cx - 2.25, y + wallH / 2, zMin, 2.5, wallH, 0.22, wallMat, G);
  _addWall(group, collisionManager, cx + 2.25, y + wallH / 2, zMin, 2.5, wallH, 0.22, wallMat, G);

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.3, 0.22), wallMat);
  lintel.position.set(cx, y + 3.3, zMin);
  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 0.42),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(label, {
        width: 256,
        height: 64,
        bgColor: '#0f172a',
        textColor: '#38bdf8',
        font: 'bold 24px sans-serif',
      }),
    })
  );
  plaque.position.set(cx, y + 2.95, zMin - 0.14);
  plaque.rotation.y = Math.PI;
  group.add(lintel, plaque);

  const hd = createHingedDoor({
    width: 1.8,
    height: 2.55,
    wallThick: 0.22,
    style: 'oak',
    swingAngle: 1.35,
    groupId: G,
    worldX: cx,
    worldY: y,
    worldZ: zMin,
  });
  hd.root.position.set(cx, y, zMin);
  group.add(hd.root);

  // Vanity counter, mirrors, twin ceramic sinks, chrome taps & 2 WC cubicles
  const vanity = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.85, 0.72), porcelainMat);
  vanity.position.set(cx, y + 0.425, zMax - 0.5);
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 1.05), mirrorMat);
  mirror.position.set(cx, y + 1.58, zMax - 0.16);
  mirror.rotation.y = Math.PI;
  group.add(vanity, mirror);

  [-0.85, 0.85].forEach((dx) => {
    const sink = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.08, 10), porcelainMat);
    sink.position.set(cx + dx, y + 0.88, zMax - 0.5);
    const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 8), chromeMat);
    tap.position.set(cx + dx, y + 0.96, zMax - 0.26);
    const wc = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.38, 10), porcelainMat);
    wc.position.set(cx + dx * 1.8, y + 0.2, cz + 0.6);
    group.add(sink, tap, wc);
  });

  addWashroomPolish(group, xMin + 0.2, y, cz, Math.PI / 2, cx, cz);
}
