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
import {
  addAcademicRoomTech,
  addInteriorWindow,
  addOfficeChair,
  addSpinningCeilingFan,
  addWashroomPolish,
  populateLaboratoryRoom,
} from './labBuilder.js';
import { addInstancedForest } from '../world/realisticTrees.js';

const FLOOR_HEIGHT = 4.4;
const NUM_FLOORS = 4;

/**
 * Builds the massive (~112m x 54m) non-rectangular double-courtyard 4-floor
 * Dr. M.G.R Block interior:
 * - Non-rectangular angled SW/SE/NW/NE wings matching the real OSM footprint
 * - Two massive open-top courtyard gardens (West & East)
 * - Floor 1: Luxurious marble atrium, carpet runners, brass pillars & executive
 *   offices (Chairman, Chancellor, Vice-Chancellor, Director, Registrar, Deans, Board Room) + 4 Washrooms
 * - Floors 2-4: 12 Classrooms per floor (36 classrooms total, including 310 A) + 4 Washrooms per floor
 */
export function buildMGRBlockInterior(collisionManager) {
  const group = new THREE.Group();
  group.name = 'MGRBlockInterior';
  group.visible = false;

  const G = 'mgrBlock';
  const tileTex = createFloorTileTexture(24, 16);
  const woodTex = createWoodTexture(1, 1);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1eadb, roughness: 0.84 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xd6c3a5, roughness: 0.72 });
  const floorMat = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.68 });
  const marbleFloorMat = new THREE.MeshStandardMaterial({ color: 0xf7f2e7, roughness: 0.25, metalness: 0.1 });
  const carpetMat = new THREE.MeshStandardMaterial({ color: 0x7a1c24, roughness: 0.92 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a442, roughness: 0.3, metalness: 0.78 });
  const mahoganyMat = new THREE.MeshStandardMaterial({ color: 0x4e2718, roughness: 0.45 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x2a1d17, roughness: 0.55 });
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.7 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x353c45, roughness: 0.5 });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x6b4326, roughness: 0.68 });
  const whiteboardMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x9bd2f5, roughness: 0.22, metalness: 0.25 });
  const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.3 });

  const deskTopGeo = new THREE.BoxGeometry(3.0, 0.09, 0.52);
  const benchSeatGeo = new THREE.BoxGeometry(3.0, 0.08, 0.4);
  const legGeo = new THREE.BoxGeometry(0.08, 0.72, 0.46);
  const fanBlades = [];

  // 1. Two Massive Open-Top Courtyard Gardens: West (-41..-7) & East (7..41)
  _buildCourtyardGarden(group, collisionManager, -24, 0, 34, 22, G);
  _buildCourtyardGarden(group, collisionManager, 24, 0, 34, 22, G);

  // 2. Outer Perimeter Walls (112m x 54m, angled non-rectangular wings + end chevrons)
  const totalH = NUM_FLOORS * FLOOR_HEIGHT;
  // Center North wall with 6m back-entrance doorway gap (x: -3..3)
  _addWall(group, collisionManager, -5.5, totalH / 2, -27, 5, totalH, 0.45, wallMat, G);
  _addWall(group, collisionManager, 5.5, totalH / 2, -27, 5, totalH, 0.45, wallMat, G);
  _addWall(group, collisionManager, 0, 10.8, -27, 6.2, totalH - 4.0, 0.45, wallMat, G);
  // South entrance wall with 6m doorway gap
  _addWall(group, collisionManager, -5.5, totalH / 2, 27, 5, totalH, 0.45, wallMat, G);
  _addWall(group, collisionManager, 5.5, totalH / 2, 27, 5, totalH, 0.45, wallMat, G);
  _addWall(group, collisionManager, 0, 10.8, 27, 6.2, totalH - 4.0, 0.45, wallMat, G);

  // Angled SW, SE, NW, NE outer walls (segmented so AABBs stay thin with zero invisible walls!)
  [-1, 1].forEach((dir) => {
    _addSegmentedAngledWall(group, collisionManager, dir * 8, dir * 56, 26.8, 20.8, totalH, wallMat, G);
    _addSegmentedAngledWall(group, collisionManager, dir * 8, dir * 56, -26.8, -20.8, totalH, wallMat, G);
    // West & East outer end walls
    _addWall(group, collisionManager, dir * 56, totalH / 2, 0, 0.45, totalH, 42, wallMat, G);
  });

  // 3. Build All 4 Floors
  const liftTriggers = [];
  for (let f = 0; f < NUM_FLOORS; f++) {
    const y = f * FLOOR_HEIGHT;
    const floorNum = f + 1;
    const activeFloorMat = f === 0 ? marbleFloorMat : floorMat;

    // Working 4-Floor Brass & Glass Atrium Elevator (x = -4.6, z = -9.6)
    const nextF = (f + 1) % NUM_FLOORS;
    const liftCab = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, FLOOR_HEIGHT - 0.3, 2.2),
      new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.38, roughness: 0.1 })
    );
    liftCab.position.set(-4.8, y + (FLOOR_HEIGHT - 0.3) / 2, -9.6);
    group.add(liftCab);
    collisionManager.addCenteredBox(-4.8, y + 1.8, -9.6, 2.6, 3.6, 2.2, G, 'MGR Elevator Shaft');
    const lPad = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.15, 20),
      new THREE.MeshBasicMaterial({ color: 0xd4a442, side: THREE.DoubleSide })
    );
    lPad.rotation.x = -Math.PI / 2;
    lPad.position.set(-2.0, y + 0.04, -9.6);
    group.add(lPad);
    liftTriggers.push({
      id: `mgr-lift-f${floorNum}`,
      position: new THREE.Vector3(-2.0, y, -9.6),
      radius: 2.2,
      label: `MGR Block Elevator: Floor ${floorNum} → Floor ${nextF + 1}`,
      action: 'use-lift',
      targetPos: new THREE.Vector3(-2.0, nextF * FLOOR_HEIGHT, -7.8),
    });

    // Walkable Floor Slabs around both massive courtyards
    _addSlab(group, collisionManager, -56, 56, -27, -11, y, activeFloorMat, G); // North wing
    _addSlab(group, collisionManager, -56, 56, 11, 27, y, activeFloorMat, G);   // South wing
    _addSlab(group, collisionManager, -56, -41, -11, 11, y, activeFloorMat, G); // West end wing
    _addSlab(group, collisionManager, 41, 56, -11, 11, y, activeFloorMat, G);   // East end wing

    // Central Spine (x: -7..7, z: -11..11) — staggered stairwells (never stair over stair) with solid landings
    if (f === 0) {
      _addSlab(group, collisionManager, -7, 7, -11, 11, y, activeFloorMat, G);
    } else if (f === 1) {
      // Floor 2: East stairwell opening (x: 2.4..6.6, z: -5..5)
      _addSlab(group, collisionManager, -7, 2.4, -11, 11, y, activeFloorMat, G);
      _addSlab(group, collisionManager, 6.6, 7, -11, 11, y, activeFloorMat, G);
      _addSlab(group, collisionManager, 2.4, 6.6, -11, -5, y, activeFloorMat, G);
      _addSlab(group, collisionManager, 2.4, 6.6, 5, 11, y, activeFloorMat, G);
    } else if (f === 2) {
      // Floor 3: West stairwell opening (x: -6.6..-2.4, z: -5..5)
      _addSlab(group, collisionManager, -7, -6.6, -11, 11, y, activeFloorMat, G);
      _addSlab(group, collisionManager, -2.4, 7, -11, 11, y, activeFloorMat, G);
      _addSlab(group, collisionManager, -6.6, -2.4, -11, -5, y, activeFloorMat, G);
      _addSlab(group, collisionManager, -6.6, -2.4, 5, 11, y, activeFloorMat, G);
    } else {
      // Floor 4: Center stairwell opening (x: -2.1..2.1, z: -5..5)
      _addSlab(group, collisionManager, -7, -2.1, -11, 11, y, activeFloorMat, G);
      _addSlab(group, collisionManager, 2.1, 7, -11, 11, y, activeFloorMat, G);
      _addSlab(group, collisionManager, -2.1, 2.1, -11, -5, y, activeFloorMat, G);
      _addSlab(group, collisionManager, -2.1, 2.1, 5, 11, y, activeFloorMat, G);
    }

    // Courtyard Parapets on Floors 2-4
    if (f > 0) {
      [-24, 24].forEach((cx) => {
        _addWall(group, collisionManager, cx, y + 0.55, -11.1, 34.2, 1.1, 0.22, trimMat, G);
        _addWall(group, collisionManager, cx, y + 0.55, 11.1, 34.2, 1.1, 0.22, trimMat, G);
      });
      [-41.1, -7.1, 7.1, 41.1].forEach((px) => {
        _addWall(group, collisionManager, px, y + 0.55, 0, 0.22, 1.1, 22.2, trimMat, G);
      });
    }

    // Courtyard Colonnade Columns
    for (let cx = -41; cx <= 41; cx += 8.5) {
      if (Math.abs(cx) > 6 && Math.abs(cx) < 42) {
        _addColumn(group, cx, y, -11.1, f === 0 ? brassMat : trimMat);
        _addColumn(group, cx, y, 11.1, f === 0 ? brassMat : trimMat);
      }
    }

    // 4 Washrooms on EVERY floor (2 West End + 2 East End)
    _buildWashroomUnit(group, collisionManager, {
      label: "WEST MEN'S WASHROOM",
      xMin: -55.6, xMax: -44.5, zMin: -10.5, zMax: -0.5, y, doorSide: 'east',
      wallMat, ceramicMat, doorMat, G,
    });
    _buildWashroomUnit(group, collisionManager, {
      label: "WEST WOMEN'S WASHROOM",
      xMin: -55.6, xMax: -44.5, zMin: 0.5, zMax: 10.5, y, doorSide: 'east',
      wallMat, ceramicMat, doorMat, G,
    });
    _buildWashroomUnit(group, collisionManager, {
      label: "EAST MEN'S WASHROOM",
      xMin: 44.5, xMax: 55.6, zMin: -10.5, zMax: -0.5, y, doorSide: 'west',
      wallMat, ceramicMat, doorMat, G,
    });
    _buildWashroomUnit(group, collisionManager, {
      label: "EAST WOMEN'S WASHROOM",
      xMin: 44.5, xMax: 55.6, zMin: 0.5, zMax: 10.5, y, doorSide: 'west',
      wallMat, ceramicMat, doorMat, G,
    });

    if (f === 0) {
      // === FLOOR 1: LUXURIOUS EXECUTIVE OFFICES & OFFICIALS WING (NO CLASSROOMS!) ===
      _buildLuxuriousFirstFloor(group, collisionManager, {
        wallMat, carpetMat, brassMat, mahoganyMat, leatherMat, glassMat, G,
      });
    } else {
      // === FLOORS 2, 3, 4: 12 CLASSROOMS PER FLOOR ===
      // 3 South-West + 3 South-East + 3 North-West + 3 North-East = 12 classrooms!
      const swCenters = [-36, -25, -14];
      const seCenters = [14, 25, 36];

      swCenters.forEach((cx, i) => {
        _buildClassroomUnit(group, collisionManager, {
          code: `${floorNum}0${i + 1} A`,
          xMin: cx - 5.2, xMax: cx + 5.2, zMin: 14.5, zMax: 24.5, y, doorSide: 'north',
          wallMat, woodMat, metalMat, doorMat, whiteboardMat, glassMat,
          deskTopGeo, benchSeatGeo, legGeo, fanBlades, G,
        });
      });

      seCenters.forEach((cx, i) => {
        _buildClassroomUnit(group, collisionManager, {
          code: `${floorNum}0${i + 4} A`,
          xMin: cx - 5.2, xMax: cx + 5.2, zMin: 14.5, zMax: 24.5, y, doorSide: 'north',
          wallMat, woodMat, metalMat, doorMat, whiteboardMat, glassMat,
          deskTopGeo, benchSeatGeo, legGeo, fanBlades, G,
        });
      });

      swCenters.forEach((cx, i) => {
        _buildClassroomUnit(group, collisionManager, {
          code: `${floorNum}0${i + 7} A`,
          xMin: cx - 5.2, xMax: cx + 5.2, zMin: -24.5, zMax: -14.5, y, doorSide: 'south',
          wallMat, woodMat, metalMat, doorMat, whiteboardMat, glassMat,
          deskTopGeo, benchSeatGeo, legGeo, fanBlades, G,
        });
      });

      seCenters.forEach((cx, i) => {
        const num = i + 10;
        const code = `${floorNum}${num} A`; // Includes 310 A, 311 A, 312 A on Floor 3!
        _buildClassroomUnit(group, collisionManager, {
          code,
          xMin: cx - 5.2, xMax: cx + 5.2, zMin: -24.5, zMax: -14.5, y, doorSide: 'south',
          wallMat, woodMat, metalMat, doorMat, whiteboardMat, glassMat,
          deskTopGeo, benchSeatGeo, legGeo, fanBlades, G,
        });
      });
    }

    // Staggered Central Staircases (F1->F2 East, F2->F3 West, F3->F4 Center)
    if (f === 0) {
      _buildStairFlight(group, collisionManager, 2.4, 6.6, 5.0, -5.0, y, y + FLOOR_HEIGHT, brassMat, G);
    } else if (f === 1) {
      _buildStairFlight(group, collisionManager, -6.6, -2.4, 5.0, -5.0, y, y + FLOOR_HEIGHT, trimMat, G);
    } else if (f === 2) {
      _buildStairFlight(group, collisionManager, -2.1, 2.1, 5.0, -5.0, y, y + FLOOR_HEIGHT, trimMat, G);
    }

    // Floor Directory & Department Signboard in Central Spine
    const MGR_DEPTS = [
      'CHANCELLORATE & ADMINISTRATION • BOARD ROOM',
      'SCHOOL OF COMPUTER SCIENCE & ENG (SCOPE)',
      'SCHOOL OF ELECTRONICS ENG (SENSE) • SELECT',
      'SCHOOL OF MECHANICAL (SMEC) & RESEARCH LAB',
    ];
    const flLabel = f === 0 ? 'FLOOR 1 — EXECUTIVE OFFICES' : `FLOOR ${floorNum} — CLASSROOMS`;
    const flSign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 0.65),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(flLabel, {
          width: 384, height: 72, bgColor: f === 0 ? '#5c1820' : '#1e3a5f',
          textColor: f === 0 ? '#f6d887' : '#ffffff', font: 'bold 26px Georgia, serif',
        }),
      })
    );
    flSign.position.set(0, y + 3.2, 11.2);
    flSign.rotation.y = Math.PI;
    group.add(flSign);

    const deptSign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 0.62),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(MGR_DEPTS[f], {
          width: 512, height: 72, bgColor: '#0f172a',
          textColor: '#fde68a', font: 'bold 20px sans-serif', borderColor: '#d4a442',
        }),
      })
    );
    deptSign.position.set(-4.8, y + 3.35, -8.45);
    group.add(deptSign);

    // Sunlit Glazed Windows at East/West Corridor Ends & Floors 2-4 Central Atrium Ends
    [-1, 1].forEach((dir) => {
      addInteriorWindow(group, dir * 55.72, y + 2.1, -12.6, dir > 0 ? -Math.PI / 2 : Math.PI / 2, 2.8, 1.75);
      addInteriorWindow(group, dir * 55.72, y + 2.1, 12.6, dir > 0 ? -Math.PI / 2 : Math.PI / 2, 2.8, 1.75);
      if (f > 0) {
        addInteriorWindow(group, dir * 5.5, y + 2.2, 26.72, Math.PI, 3.2, 1.85);
        addInteriorWindow(group, dir * 5.5, y + 2.2, -26.72, 0, 3.2, 1.85);
      }
    });
  }

  // Top Roof over Wings & Central Spine (leaving BOTH West & East Courtyards OPEN-TOP to the sky!)
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xd9cdb8, roughness: 0.85 });
  const roofN = new THREE.Mesh(new THREE.BoxGeometry(112, 0.4, 16.5), roofMat);
  roofN.position.set(0, totalH + 0.2, -19.2);
  const roofS = new THREE.Mesh(new THREE.BoxGeometry(112, 0.4, 16.5), roofMat);
  roofS.position.set(0, totalH + 0.2, 19.2);
  const roofW = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.4, 22.5), roofMat);
  roofW.position.set(-48.5, totalH + 0.2, 0);
  const roofE = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.4, 22.5), roofMat);
  roofE.position.set(48.5, totalH + 0.2, 0);
  const roofSpine = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.4, 22.5), roofMat);
  roofSpine.position.set(0, totalH + 0.2, 0);
  group.add(roofN, roofS, roofW, roofE, roofSpine);

  // Main Exit Gate & Pad at Ground Floor South Atrium
  const southDoorGate = createDoubleDoorGate({ width: 6.0, height: 4.0, style: 'glass-brass' });
  southDoorGate.position.set(0, 0, 26.85);
  group.add(southDoorGate);

  const exitPad = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.5, 24),
    new THREE.MeshBasicMaterial({ color: 0xf5b942, side: THREE.DoubleSide })
  );
  exitPad.rotation.x = -Math.PI / 2;
  exitPad.position.set(0, 0.04, 24.4);
  group.add(exitPad);

  const exitSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 0.65),
    new THREE.MeshBasicMaterial({
      map: createSignTexture('EXIT TO CAMPUS', {
        width: 320, height: 96, bgColor: '#1b6e35', textColor: '#ffffff', font: 'bold 34px sans-serif',
      }),
    })
  );
  exitSign.rotation.y = Math.PI;
  exitSign.position.set(0, 3.4, 26.7);
  group.add(exitSign);

  const exitTrigger = {
    id: 'mgr-exit',
    position: new THREE.Vector3(0, 0, 24.4),
    radius: 2.6,
    label: 'Exit to Campus Plaza (King Road)',
    action: 'exit-interior',
    exitSide: 'front',
  };

  // Back (North) Exit Gate, Pad & Trigger -> Fleming Road Roundabout
  const northDoorGate = createDoubleDoorGate({ width: 6.0, height: 4.0, style: 'glass-brass' });
  northDoorGate.position.set(0, 0, -26.85);
  group.add(northDoorGate);

  const backExitPad = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.5, 24),
    new THREE.MeshBasicMaterial({ color: 0xf5b942, side: THREE.DoubleSide })
  );
  backExitPad.rotation.x = -Math.PI / 2;
  backExitPad.position.set(0, 0.04, -24.4);
  group.add(backExitPad);

  const backExitSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 0.65),
    new THREE.MeshBasicMaterial({
      map: createSignTexture('EXIT TO FLEMING ROAD', {
        width: 384, height: 96, bgColor: '#1b6e35', textColor: '#ffffff', font: 'bold 30px sans-serif',
      }),
    })
  );
  backExitSign.position.set(0, 3.4, -26.7);
  group.add(backExitSign);

  const backExitTrigger = {
    id: 'mgr-back-exit',
    position: new THREE.Vector3(0, 0, -24.4),
    radius: 2.6,
    label: 'Exit to Fleming Road Fountain',
    action: 'exit-interior',
    exitSide: 'back',
  };

  return {
    group,
    spawnPoint: new THREE.Vector3(0, 0, 21.0),
    spawnYaw: Math.PI,
    backSpawnPoint: new THREE.Vector3(0, 0, -21.0),
    backSpawnYaw: 0,
    bounds: { minX: -55.4, maxX: 55.4, minZ: -26.4, maxZ: 26.4 },
    cameraBounds: { minX: -54.8, maxX: 54.8, minY: 0.6, maxY: 24.0, minZ: -26.0, maxZ: 26.0 },
    exitTrigger,
    backExitTrigger,
    liftTriggers,
    update(dt) {
      for (let i = 0; i < fanBlades.length; i++) {
        fanBlades[i].rotation.y += dt * 7.5;
      }
    },
  };
}

function _buildLuxuriousFirstFloor(group, collisionManager, mats) {
  const { wallMat, carpetMat, brassMat, mahoganyMat, leatherMat, glassMat, G } = mats;

  // Plush Red-Burgundy Velvet Carpet Runners through Atrium & Corridors
  const mainRunner = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 46), carpetMat);
  mainRunner.rotation.x = -Math.PI / 2;
  mainRunner.position.set(0, 0.025, 0);
  group.add(mainRunner);

  const southRunner = new THREE.Mesh(new THREE.PlaneGeometry(84, 2.4), carpetMat);
  southRunner.rotation.x = -Math.PI / 2;
  southRunner.position.set(0, 0.024, 12.8);
  const northRunner = southRunner.clone();
  northRunner.position.z = -12.8;
  group.add(southRunner, northRunner);

  // Grand Reception Desk in Central Atrium
  const reception = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.15, 1.3), mahoganyMat);
  reception.position.set(-2.2, 0.575, 16.5);
  reception.castShadow = true;
  group.add(reception);
  collisionManager.addCenteredBox(-2.2, 0.6, 16.5, 5.2, 1.2, 1.3, G, 'Reception Desk');

  const recSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 0.45),
    new THREE.MeshBasicMaterial({
      map: createSignTexture('EXECUTIVE RECEPTION', {
        width: 384, height: 64, bgColor: '#4e2718', textColor: '#f6d887', font: 'bold 26px Georgia, serif',
      }),
    })
  );
  recSign.position.set(-2.2, 0.85, 17.18);
  group.add(recSign);

  // Warm Chandelier Accents along Central Atrium
  [-12, 0, 12, 19].forEach((cz) => {
    const chand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.9, 0.35, 12),
      new THREE.MeshBasicMaterial({ color: 0xffe7a8 })
    );
    chand.position.set(-1.5, FLOOR_HEIGHT - 0.35, cz);
    group.add(chand);
  });

  // Luxurious Executive Suites on Floor 1 (South-West, South-East, North-West, North-East)
  const offices = [
    { title: "CHAIRMAN'S OFFICE", x: -36, zMin: 14.5, zMax: 24.5, doorSide: 'north' },
    { title: "CHANCELLOR'S OFFICE", x: -25, zMin: 14.5, zMax: 24.5, doorSide: 'north' },
    { title: "DIRECTOR'S OFFICE", x: -14, zMin: 14.5, zMax: 24.5, doorSide: 'north' },
    { title: "VICE-CHANCELLOR", x: 14, zMin: 14.5, zMax: 24.5, doorSide: 'north' },
    { title: "REGISTRAR'S OFFICE", x: 25, zMin: 14.5, zMax: 24.5, doorSide: 'north' },
    { title: "DEAN OF ACADEMICS", x: 36, zMin: 14.5, zMax: 24.5, doorSide: 'north' },
    { title: "EXECUTIVE BOARD ROOM", x: -36, zMin: -24.5, zMax: -14.5, doorSide: 'south', isBoardRoom: true },
    { title: "PRO-VICE CHANCELLOR", x: -25, zMin: -24.5, zMax: -14.5, doorSide: 'south' },
    { title: "FINANCE & ACCOUNTS", x: -14, zMin: -24.5, zMax: -14.5, doorSide: 'south' },
    { title: "ADMISSIONS OFFICE", x: 14, zMin: -24.5, zMax: -14.5, doorSide: 'south' },
    { title: "HR & ADMINISTRATION", x: 25, zMin: -24.5, zMax: -14.5, doorSide: 'south' },
    { title: "ESTATE & PLANNING", x: 36, zMin: -24.5, zMax: -14.5, doorSide: 'south' },
  ];

  offices.forEach((off) => {
    const xMin = off.x - 5.2;
    const xMax = off.x + 5.2;
    const cz = (off.zMin + off.zMax) / 2;
    const wallH = FLOOR_HEIGHT - 0.25;

    // Partition walls
    _addWall(group, collisionManager, xMin, wallH / 2, cz, 0.22, wallH, 10, wallMat, G);
    _addWall(group, collisionManager, xMax, wallH / 2, cz, 0.22, wallH, 10, wallMat, G);

    // Corridor wall with interactive mahogany doorway
    const doorZ = off.doorSide === 'north' ? off.zMin : off.zMax;
    _addWall(group, collisionManager, off.x - 3.2, wallH / 2, doorZ, 4.0, wallH, 0.24, wallMat, G);
    _addWall(group, collisionManager, off.x + 3.2, wallH / 2, doorZ, 4.0, wallH, 0.24, wallMat, G);
    const execDoor = createHingedDoor({
      width: 2.2,
      height: 2.75,
      wallThick: 0.24,
      style: 'oak',
      swingAngle: off.doorSide === 'north' ? 1.38 : -1.38,
      groupId: G,
      worldX: off.x,
      worldY: 0,
      worldZ: doorZ,
    });
    execDoor.root.position.set(off.x, 0, doorZ);
    group.add(execDoor.root);

    // Gold-on-Mahogany Executive Nameplate
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 0.46),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(off.title, {
          width: 384, height: 64, bgColor: '#4e2718', textColor: '#f6d887',
          font: 'bold 24px Georgia, serif', borderColor: '#d4a442',
        }),
      })
    );
    plaque.position.set(off.x, 3.0, doorZ + (off.doorSide === 'north' ? -0.16 : 0.16));
    if (off.doorSide === 'north') plaque.rotation.y = Math.PI;
    group.add(plaque);

    // Luxury Carpet inside Office
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 6.4), carpetMat);
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(off.x, 0.025, cz);
    group.add(rug);

    if (off.isBoardRoom) {
      // Long Conference Table + Executive Chairs
      const table = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.82, 2.2), mahoganyMat);
      table.position.set(off.x, 0.41, cz);
      table.castShadow = true;
      group.add(table);
      collisionManager.addCenteredBox(off.x, 0.45, cz, 6.4, 0.9, 2.2, G, 'Conference Table');
    } else {
      // Executive Mahogany Desk + Leather Armchair + Visitor Sofa
      const desk = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.82, 1.2), mahoganyMat);
      desk.position.set(off.x, 0.41, cz + (off.doorSide === 'north' ? 1.8 : -1.8));
      desk.castShadow = true;
      const chair = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.15, 0.85), leatherMat);
      chair.position.set(off.x, 0.58, cz + (off.doorSide === 'north' ? 2.9 : -2.9));
      const sofa = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.78, 0.95), leatherMat);
      sofa.position.set(off.x - 2.8, 0.39, cz);
      group.add(desk, chair, sofa);
      collisionManager.addCenteredBox(off.x, 0.45, desk.position.z, 2.6, 0.9, 1.2, G, 'Executive Desk');
      collisionManager.addCenteredBox(off.x - 2.8, 0.45, cz, 2.4, 0.9, 0.95, G, 'Executive Sofa');
    }

    // Brass Accent Lamp
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.5, 8), brassMat);
    lamp.position.set(off.x + 3.2, 0.25, cz);
    group.add(lamp);
    void glassMat;
  });
}

function _buildCourtyardGarden(group, collisionManager, cx, cz, w, d, G) {
  const grassTex = createGrassTexture(8);
  const lawn = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.9 })
  );
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(cx, 0.02, cz);
  lawn.receiveShadow = true;
  group.add(lawn);

  const brickTex = createBrickPaverTexture(5, 4);
  const pathMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.85 });
  const pathNS = new THREE.Mesh(new THREE.PlaneGeometry(2.4, d), pathMat);
  pathNS.rotation.x = -Math.PI / 2;
  pathNS.position.set(cx, 0.03, cz);
  const pathEW = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.4), pathMat);
  pathEW.rotation.x = -Math.PI / 2;
  pathEW.position.set(cx, 0.032, cz);
  group.add(pathNS, pathEW);

  const treeCoords = [[-9, -5.5], [9, -5.5], [-9, 5.5], [9, 5.5]];
  addInstancedForest(
    group,
    collisionManager,
    treeCoords.map(([dx, dz], idx) => ({
      x: cx + dx,
      z: cz + dz,
      scale: 0.85,
      kind: idx % 2 === 0 ? 'broadleaf' : 'palm',
    })),
    G
  );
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
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  collisionManager.addCenteredBox(x, y, z, w, h, d, G, 'Interior Wall');
}

function _addSegmentedAngledWall(group, collisionManager, x1, x2, z1, z2, totalH, mat, G) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const angle = Math.atan2(dz, dx);

  // Visual continuous angled wall
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, totalH, 0.45), mat);
  mesh.position.set((x1 + x2) / 2, totalH / 2, (z1 + z2) / 2);
  mesh.rotation.y = -angle;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  // Thin segmented AABBs along the wall (no oversized bounding box!)
  const segments = 10;
  for (let i = 0; i < segments; i++) {
    const t = (i + 0.5) / segments;
    const sx = x1 + dx * t;
    const sz = z1 + dz * t;
    collisionManager.addCenteredBox(sx, totalH / 2, sz, Math.abs(dx / segments) + 0.4, totalH, 1.0, G, 'Perimeter Wall');
  }
}

function _addColumn(group, x, y, z, mat) {
  const col = new THREE.Mesh(new THREE.BoxGeometry(0.42, FLOOR_HEIGHT, 0.42), mat);
  col.position.set(x, y + FLOOR_HEIGHT / 2, z);
  col.castShadow = true;
  group.add(col);
}

function _buildClassroomUnit(group, collisionManager, cfg) {
  const {
    code, xMin, xMax, zMin, zMax, y, doorSide,
    wallMat, woodMat, metalMat, doorMat, whiteboardMat, glassMat,
    deskTopGeo, benchSeatGeo, legGeo, fanBlades, G,
  } = cfg;

  const cx = (xMin + xMax) / 2;
  const cz = (zMin + zMax) / 2;
  const wallH = FLOOR_HEIGHT - 0.25;

  // Side partition walls (West & East)
  _addWall(group, collisionManager, xMin, y + wallH / 2, cz, 0.22, wallH, zMax - zMin, wallMat, G);
  _addWall(group, collisionManager, xMax, y + wallH / 2, cz, 0.22, wallH, zMax - zMin, wallMat, G);

  // Corridor-side wall (North or South) with 2.2m doorway
  const doorZ = doorSide === 'north' ? zMin : zMax;
  _addWall(group, collisionManager, cx - 3.15, y + wallH / 2, doorZ, 4.1, wallH, 0.24, wallMat, G);
  _addWall(group, collisionManager, cx + 3.15, y + wallH / 2, doorZ, 4.1, wallH, 0.24, wallMat, G);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.35, 0.24), wallMat);
  lintel.position.set(cx, y + 3.3, doorZ);
  group.add(lintel);

  const plaqueTex = createSignTexture(code, {
    width: 192, height: 64, bgColor: '#f1f5f9', textColor: '#1e293b',
    font: 'bold 38px Georgia, serif', borderColor: '#94a3b8',
  });
  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 0.36),
    new THREE.MeshBasicMaterial({ map: plaqueTex })
  );
  plaque.position.set(cx, y + 3.05, doorZ + (doorSide === 'north' ? -0.16 : 0.16));
  if (doorSide === 'north') plaque.rotation.y = Math.PI;
  group.add(plaque);

  const inwardDir = doorSide === 'north' ? 1 : -1;
  const hDoor = createHingedDoor({
    width: 2.15,
    height: 2.6,
    wallThick: 0.24,
    style: 'oak',
    swingAngle: inwardDir * 1.4,
    groupId: G,
    worldX: cx,
    worldY: y,
    worldZ: doorZ,
  });
  hDoor.root.position.set(cx, y, doorZ);
  group.add(hDoor.root);

  if (code === '412 A') {
    populateLaboratoryRoom(group, collisionManager, {
      type: 'research',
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

  // Raised Wooden Teacher Dais, Dual Whiteboards, Smartboard + Wall Clock + AC + Projector + Noticeboard
  const dais = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.22, 6.0), woodMat);
  dais.position.set(xMin + 1.0, y + 0.11, cz);
  group.add(dais);
  addAcademicRoomTech(group, {
    frontWallX: xMin + 0.18,
    frontWallY: y + 2.0,
    frontWallZ: cz + 1.4,
    facingRotY: Math.PI / 2,
    sideWallX: cx,
    sideWallZ: doorSide === 'north' ? zMax - 0.16 : zMin + 0.16,
    sideRotY: doorSide === 'north' ? Math.PI : 0,
    roomCenterX: cx,
    roomCenterZ: cz,
    ceilY: y + FLOOR_HEIGHT - 0.2,
    boardTitle: `MGR ${code} • LECTURE HALL`,
    boardLines: ['Distributed Systems & AI', 'Core Engineering Design'],
  });
  addOfficeChair(group, xMin + 1.15, y + 0.22, cz - 1.5, Math.PI / 2);

  [-1.6, 1.4].forEach((bz) => {
    const wb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.3, 2.5), whiteboardMat);
    wb.position.set(xMin + 0.18, y + 1.95, cz + bz);
    group.add(wb);
  });

  const bin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.16, 0.58, 10),
    new THREE.MeshStandardMaterial({ color: 0x1d6fe8, roughness: 0.5 })
  );
  bin.position.set(xMin + 0.7, y + 0.29, cz + 3.4);
  group.add(bin);

  // Varied Classroom Seating (Tiered Lecture Hall for even rooms, Standard Desks for odd)
  const isTiered = parseInt(code, 10) % 2 === 0;
  [-0.8, 1.2, 3.2].forEach((dx, rowIdx) => {
    const tierOffset = isTiered ? rowIdx * 0.12 : 0;
    [-2.0, 2.0].forEach((dz) => {
      const rx = cx + dx;
      const rz = cz + dz;
      const top = new THREE.Mesh(deskTopGeo, woodMat);
      top.rotation.y = Math.PI / 2;
      top.position.set(rx - 0.22, y + 0.75 + tierOffset, rz);
      const seat = new THREE.Mesh(benchSeatGeo, woodMat);
      seat.rotation.y = Math.PI / 2;
      seat.position.set(rx + 0.22, y + 0.44 + tierOffset, rz);
      const legL = new THREE.Mesh(legGeo, metalMat);
      legL.rotation.y = Math.PI / 2;
      legL.position.set(rx, y + 0.36 + tierOffset / 2, rz - 1.25);
      const legR = new THREE.Mesh(legGeo, metalMat);
      legR.rotation.y = Math.PI / 2;
      legR.position.set(rx, y + 0.36 + tierOffset / 2, rz + 1.25);
      group.add(top, seat, legL, legR);
      collisionManager.addCenteredBox(rx, y + 0.45, rz, 0.95, 0.9, 3.0, G, 'Classroom Desk');
    });
  });

  // Ceiling Fan (downrod, motor housing & 3 angled aerodynamic blades)
  const fan = addSpinningCeilingFan(group, cx, y + FLOOR_HEIGHT - 0.12, cz, 0.72);
  fanBlades.push(fan);
  void metalMat;
  void glassMat;
}

function _buildWashroomUnit(group, collisionManager, cfg) {
  const { label, xMin, xMax, zMin, zMax, y, doorSide, wallMat, ceramicMat, doorMat, G } = cfg;
  const cx = (xMin + xMax) / 2;
  const cz = (zMin + zMax) / 2;
  const wallH = FLOOR_HEIGHT - 0.25;

  _addWall(group, collisionManager, cx, y + wallH / 2, zMin, xMax - xMin, wallH, 0.22, wallMat, G);
  _addWall(group, collisionManager, cx, y + wallH / 2, zMax, xMax - xMin, wallH, 0.22, wallMat, G);

  const doorX = doorSide === 'east' ? xMax : xMin;
  _addWall(group, collisionManager, doorX, y + wallH / 2, cz - 3.0, 0.24, wallH, 4.0, wallMat, G);
  _addWall(group, collisionManager, doorX, y + wallH / 2, cz + 3.0, 0.24, wallH, 4.0, wallMat, G);

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 0.42),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(label, {
        width: 360, height: 64, bgColor: '#1e3a5f', textColor: '#ffffff', font: 'bold 24px sans-serif',
      }),
    })
  );
  sign.position.set(doorX + (doorSide === 'east' ? 0.16 : -0.16), y + 3.0, cz);
  sign.rotation.y = doorSide === 'east' ? Math.PI / 2 : -Math.PI / 2;
  group.add(sign);

  // Granite/Porcelain Vanity Counter, Recessed Washbasins, Chrome Faucets, Backlit Mirror & Soap Dispensers
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.14, metalness: 0.9 });
  const mirrorMat = new THREE.MeshStandardMaterial({ color: 0xcbe6f7, roughness: 0.05, metalness: 0.94, envMapIntensity: 2.0 });
  const counterX = doorSide === 'east' ? xMax - 1.2 : xMin + 1.2;
  const fDir = doorSide === 'east' ? -1 : 1;
  const counter = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 5.4), ceramicMat);
  counter.position.set(counterX, y + 0.425, cz);
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 1.15), mirrorMat);
  mirror.position.set(counterX - fDir * 0.46, y + 1.65, cz);
  mirror.rotation.y = fDir < 0 ? -Math.PI / 2 : Math.PI / 2;
  group.add(counter, mirror);
  collisionManager.addCenteredBox(counterX, y + 0.45, cz, 0.95, 0.9, 5.4, G, 'Washroom Sink');

  [-1.8, 0, 1.8].forEach((sz) => {
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.1, 12), ceramicMat);
    basin.position.set(counterX, y + 0.88, cz + sz);
    const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.18, 8), chromeMat);
    tap.position.set(counterX - fDir * 0.24, y + 0.96, cz + sz);
    const soap = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.14, 8), chromeMat);
    soap.position.set(counterX - fDir * 0.24, y + 0.94, cz + sz + 0.3);
    group.add(basin, tap, soap);
  });

  // 3 Partitioned Toilet Stalls with Western Porcelain Toilets & Interactive Hinged Doors
  const stallX = doorSide === 'east' ? xMin + 1.6 : xMax - 1.6;
  [-3.0, 0, 3.0].forEach((sz, idx) => {
    _addWall(group, collisionManager, stallX, y + 1.1, cz + sz - 1.2, 2.8, 2.2, 0.12, doorMat, G);
    const sDoor = createHingedDoor({
      width: 1.0,
      height: 1.9,
      wallThick: 0.08,
      style: 'steel',
      hasVisionGlass: false,
      swingAngle: fDir * (idx === 1 ? 0.55 : 1.35),
      groupId: G,
      worldX: stallX + (doorSide === 'east' ? 1.4 : -1.4),
      worldY: y,
      worldZ: cz + sz,
    });
    sDoor.root.rotation.y = Math.PI / 2;
    sDoor.root.position.set(stallX + (doorSide === 'east' ? 1.4 : -1.4), y, cz + sz);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.38, 12), ceramicMat);
    bowl.position.set(stallX - fDir * 0.5, y + 0.2, cz + sz);
    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.38, 0.42), ceramicMat);
    tank.position.set(stallX - fDir * 0.8, y + 0.6, cz + sz);
    group.add(sDoor.root, bowl, tank);
  });

  addWashroomPolish(group, doorX - fDir * 0.2, y, cz + 2.5, fDir > 0 ? Math.PI / 2 : -Math.PI / 2, cx, cz);
}

function _buildStairFlight(group, collisionManager, xMin, xMax, zStart, zEnd, yStart, yEnd, mat, G) {
  buildStairFlightWithRailings(group, collisionManager, xMin, xMax, zStart, zEnd, yStart, yEnd, G, 15);
}
