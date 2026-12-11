import * as THREE from 'three';
import { buildStairFlightWithRailings } from '../core/stairs.js';
import { createFloorTileTexture, createMarbleFloorTexture, createSignTexture, createWoodTexture } from '../core/textures.js';
import { createDoubleDoorGate, createHingedDoor } from '../core/doors.js';
import {
  addAcademicRoomTech,
  addIndividualDeskRow,
  addInteriorWindow,
  addOfficeChair,
  addSpinningCeilingFan,
  addWashroomPolish,
  populateLaboratoryRoom,
  addCorridorWaterDispenser,
} from './labBuilder.js';

const FLOOR_HEIGHT = 4.2;
const NUM_FLOORS = 3;

/**
 * Builds the 3-Floor enterable CDMM Building interior (Centre for Disaster Mitigation & Management):
 * - Ground Floor: Marble Lobby, Department Signboard, Reception, Seminar Classrooms & Washrooms
 * - Floor 2: Disaster Mechanics & Structural Simulation Labs + Hydrology Chemistry Lab + GIS PC Lab
 * - Floor 3: Remote Sensing, Drone & AI Research Lab + Classrooms
 * - Working 3-Floor Glass Elevator + Staggered Staircases + Hinged Interactive Doors
 */
export function buildCDMMInterior(collisionManager) {
  const group = new THREE.Group();
  group.name = 'CDMMInterior';
  group.visible = false;

  const G = 'cdmmBlock';
  const W = 40;
  const D = 24;
  const totalH = NUM_FLOORS * FLOOR_HEIGHT;

  const marbleMat = new THREE.MeshStandardMaterial({ map: createMarbleFloorTexture(8, 5), color: 0xe6dfd6, roughness: 0.28 });
  const floorMat = new THREE.MeshStandardMaterial({ map: createFloorTileTexture(10, 6), color: 0xe6e0d4, roughness: 0.45 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xebe4d6, roughness: 0.76 });
  const woodMat = new THREE.MeshStandardMaterial({ map: createWoodTexture(1, 1), roughness: 0.6 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
  const porcelainMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.22 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.14, metalness: 0.9 });
  const mirrorMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.05, metalness: 0.94, envMapIntensity: 2.0 });
  const elevMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.36, roughness: 0.1 });

  const fans = [];
  const liftTriggers = [];

  function addBox(w, h, d, x, y, z, mat = wallMat, collide = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    group.add(m);
    if (collide) collisionManager.addCenteredBox(x, y, z, w, h, d, G, 'CDMM Wall');
    return m;
  }

  function addSlab(xMin, xMax, zMin, zMax, y, mat = floorMat) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(xMax - xMin, 0.24, zMax - zMin), mat);
    m.position.set((xMin + xMax) / 2, y - 0.12, (zMin + zMax) / 2);
    m.receiveShadow = true;
    group.add(m);
    collisionManager.addFloor(xMin, xMax, zMin, zMax, y, G);
  }

  // Outer Perimeter & Roof
  addBox(W, totalH, 0.45, 0, totalH / 2, -D / 2);
  addBox(0.45, totalH, D, -W / 2, totalH / 2, 0);
  addBox(0.45, totalH, D, W / 2, totalH / 2, 0);
  addBox((W - 5.2) / 2, totalH, 0.45, -(W + 5.2) / 4, totalH / 2, D / 2);
  addBox((W - 5.2) / 2, totalH, 0.45, (W + 5.2) / 4, totalH / 2, D / 2);
  addBox(5.4, totalH - 3.6, 0.45, 0, 3.6 + (totalH - 3.6) / 2, D / 2);
  addBox(W, 0.35, D, 0, totalH + 0.18, 0, wallMat, false);

  const exitDoor = createDoubleDoorGate({ width: 5.0, height: 3.4, style: 'glass-silver' });
  exitDoor.position.set(0, 0, D / 2 - 0.18);
  group.add(exitDoor);

  for (let f = 0; f < NUM_FLOORS; f++) {
    const y = f * FLOOR_HEIGHT;
    const fl = f + 1;

    if (f === 0) {
      addSlab(-W / 2, W / 2, -D / 2, D / 2, y, marbleMat);
    } else if (f === 1) {
      addSlab(-W / 2, 11.0, -D / 2, D / 2, y, floorMat);
      addSlab(15.5, W / 2, -D / 2, D / 2, y, floorMat);
      addSlab(11.0, 15.5, -D / 2, -4.0, y, floorMat);
      addSlab(11.0, 15.5, 4.0, D / 2, y, floorMat);
    } else {
      addSlab(-W / 2, -15.5, -D / 2, D / 2, y, floorMat);
      addSlab(-11.0, W / 2, -D / 2, D / 2, y, floorMat);
      addSlab(-15.5, -11.0, -D / 2, -4.0, y, floorMat);
      addSlab(-15.5, -11.0, 4.0, D / 2, y, floorMat);
    }

    if (f === 0) {
      buildStairFlightWithRailings(group, collisionManager, 11.2, 15.3, 4.0, -4.0, y, y + FLOOR_HEIGHT, trimMat, G, 12);
    } else if (f === 1) {
      buildStairFlightWithRailings(group, collisionManager, -15.3, -11.2, 4.0, -4.0, y, y + FLOOR_HEIGHT, trimMat, G, 12);
    }

    // Working 3-Floor Elevator at (-18.0, z = 0) -> trigger (-15.5, 0) (keep on South spine z = 5.5 on F3 to avoid F3 stair)
    const nextF = (f + 1) % NUM_FLOORS;
    const elev = new THREE.Mesh(new THREE.BoxGeometry(2.4, FLOOR_HEIGHT - 0.3, 2.4), elevMat);
    elev.position.set(-18.2, y + (FLOOR_HEIGHT - 0.3) / 2, 7.2);
    group.add(elev);
    collisionManager.addCenteredBox(-18.2, y + 1.8, 7.2, 2.4, 3.6, 2.4, G, 'CDMM Elevator');
    const lPad = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.1, 20), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide }));
    lPad.rotation.x = -Math.PI / 2;
    lPad.position.set(-15.6, y + 0.04, 7.2);
    group.add(lPad);
    liftTriggers.push({
      id: `cdmm-lift-f${fl}`,
      position: new THREE.Vector3(-15.6, y, 7.2),
      radius: 2.2,
      label: `CDMM Lift: Floor ${fl} → Floor ${nextF + 1}`,
      action: 'use-lift',
      targetPos: new THREE.Vector3(-13.8, nextF * FLOOR_HEIGHT, 7.2),
    });

    // Corridor Lights, Water Dispenser & Floor Indicator Plaque
    [-10, 0, 10].forEach((lx) => {
      const pt = new THREE.PointLight(0xfff5e4, 18, 26, 1.4);
      pt.position.set(lx, y + 3.6, 0);
      group.add(pt);
    });
    addCorridorWaterDispenser(group, collisionManager, 9.0, y, 3.8, G);

    const flSign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 0.7),
      new THREE.MeshBasicMaterial({
        map: createSignTexture([`CDMM BUILDING • FLOOR ${fl}`, fl === 1 ? 'LOBBY & LECTURE HALLS' : fl === 2 ? 'MECHANICAL & GIS LABS' : 'RESEARCH & SIMULATION'], {
          width: 448, height: 80, bgColor: '#1e3a5f', textColor: '#fef08a', font: 'bold 18px sans-serif',
        }),
      })
    );
    flSign.position.set(0, y + 3.1, -3.5);
    group.add(flSign);

    // North Academic Wing Rooms (`z: -11.5 .. -3.8`, `W`: `[-18..-6]` West Room, `[-4..8]` Center Room)
    [
      { rxMin: -18, rxMax: -6, code: `CDMM-${fl}01` },
      { rxMin: -4, rxMax: 8, code: `CDMM-${fl}02` },
    ].forEach(({ rxMin, rxMax, code }) => {
      const cx = (rxMin + rxMax) / 2;
      const cz = -7.6;
      const wh = FLOOR_HEIGHT - 0.25;
      addBox(0.2, wh, 7.6, rxMin, y + wh / 2, cz);
      addBox(0.2, wh, 7.6, rxMax, y + wh / 2, cz);
      addBox(4.8, wh, 0.2, cx - 3.6, y + wh / 2, -3.8);
      addBox(4.8, wh, 0.2, cx + 3.6, y + wh / 2, -3.8);
      addBox(2.4, 1.1, 0.2, cx, y + wh - 0.55, -3.8);
      const hd = createHingedDoor({ width: 2.2, height: 2.55, wallThick: 0.2, style: 'oak', swingAngle: -1.4, groupId: G, worldX: cx, worldY: y, worldZ: -3.8 });
      hd.root.position.set(cx, y, -3.8);
      group.add(hd.root);
      addInteriorWindow(group, cx, y + 2.1, -11.7, 0, 2.8, 1.5);

      if (f === 1 && code === 'CDMM-201') {
        populateLaboratoryRoom(group, collisionManager, { type: 'mechanical', xMin: rxMin + 0.2, xMax: rxMax - 0.2, zMin: -11.5, zMax: -3.9, y, doorSide: 'south', floorH: FLOOR_HEIGHT, G });
      } else if (f === 1 && code === 'CDMM-202') {
        populateLaboratoryRoom(group, collisionManager, { type: 'computer', xMin: rxMin + 0.2, xMax: rxMax - 0.2, zMin: -11.5, zMax: -3.9, y, doorSide: 'south', floorH: FLOOR_HEIGHT, G });
      } else if (f === 2) {
        populateLaboratoryRoom(group, collisionManager, { type: code === 'CDMM-301' ? 'physics' : 'research', xMin: rxMin + 0.2, xMax: rxMax - 0.2, zMin: -11.5, zMax: -3.9, y, doorSide: 'south', floorH: FLOOR_HEIGHT, G });
      } else {
        addBox(4.0, 0.18, 1.4, cx, y + 0.09, -10.5, woodMat, true);
        addOfficeChair(group, cx - 1.2, y + 0.18, -10.2, 0);
        addAcademicRoomTech(group, { frontWallX: cx + 1.0, frontWallY: y + 2.0, frontWallZ: -11.6, facingRotY: 0, sideWallX: rxMin + 0.22, sideWallZ: cz, sideRotY: Math.PI / 2, roomCenterX: cx, roomCenterZ: cz, ceilY: y + FLOOR_HEIGHT - 0.2, boardTitle: `${code} • CDMM SEMINAR HALL` });
        addIndividualDeskRow(group, collisionManager, cx - 1.8, y, -7.8, 0, 3, G);
        addIndividualDeskRow(group, collisionManager, cx + 1.8, y, -7.8, 0, 3, G);
        fans.push(addSpinningCeilingFan(group, cx, y + FLOOR_HEIGHT - 0.5, cz));
      }
    });

    // East End Restroom Suite on every floor (`x: 15.8..19.7, z: -11.5..-4.5`)
    addBox(4.0, FLOOR_HEIGHT - 0.25, 0.2, 17.8, y + 1.9, -4.5);
    const vanity = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.85, 0.7), porcelainMat);
    vanity.position.set(17.8, y + 0.43, -11.2);
    const mir = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.0), mirrorMat);
    mir.position.set(17.8, y + 1.6, -11.68);
    const sink = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.08, 10), porcelainMat);
    sink.position.set(17.8, y + 0.88, -11.2);
    const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 8), chromeMat);
    tap.position.set(17.8, y + 0.96, -11.44);
    const wc = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.38, 10), porcelainMat);
    wc.position.set(18.6, y + 0.2, -6.5);
    group.add(vanity, mir, sink, tap, wc);
    addWashroomPolish(group, 16.0, y, -8.5, Math.PI / 2, 17.8, -8.0);
  }

  const exitPad = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.3, 24), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide }));
  exitPad.rotation.x = -Math.PI / 2;
  exitPad.position.set(0, 0.04, D / 2 - 1.8);
  group.add(exitPad);

  return {
    group,
    spawnPoint: new THREE.Vector3(0, 0, D / 2 - 3.8),
    spawnYaw: Math.PI,
    bounds: { minX: -W / 2 + 0.8, maxX: W / 2 - 0.8, minZ: -D / 2 + 0.8, maxZ: D / 2 - 0.8 },
    cameraBounds: { minX: -W / 2 + 0.6, maxX: W / 2 - 0.6, minY: 0.6, maxY: totalH - 0.4, minZ: -D / 2 + 0.6, maxZ: D / 2 - 0.6 },
    exitTrigger: {
      id: 'cdmm-exit',
      position: new THREE.Vector3(0, 0, D / 2 - 1.8),
      radius: 2.4,
      label: 'Exit CDMM Building to Chandra Avenue',
      action: 'exit-interior',
    },
    liftTriggers,
    update(dt) {
      for (let i = 0; i < fans.length; i++) fans[i].rotation.y += dt * 7.5;
    },
  };
}
