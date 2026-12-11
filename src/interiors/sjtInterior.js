import * as THREE from 'three';
import { buildStairFlightWithRailings } from '../core/stairs.js';
import { createFloorTileTexture, createMarbleFloorTexture, createSignTexture } from '../core/textures.js';
import { createMaleSecurityGuard } from '../core/securityGuards.js';
import {
  addAcademicRoomTech,
  addSpinningCeilingFan,
  populateLaboratoryRoom,
} from './labBuilder.js';

const FLOOR_HEIGHT = 4.2;
const NUM_FLOORS = 8;

/**
 * Builds the enterable 8-floor Silver Jubilee Tower (SJT) interior:
 * - Grand ground-floor marble lobby, reception desk, and security desk
 * - Central stairwell + 8-floor elevator bank (liftTriggers)
 * - Classrooms on Floors 1-6, CSE/IT Computer Labs & Seminar Hall on Floors 7-8
 */
export function buildSJTInterior(collisionManager) {
  const group = new THREE.Group();
  group.name = 'SilverJubileeTowerInterior';
  const G = 'silverJubileeTower';

  const W = 54;
  const D = 32;
  const totalH = NUM_FLOORS * FLOOR_HEIGHT;

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1ece2, roughness: 0.8 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x3a3f47, roughness: 0.55 });
  const marbleMat = new THREE.MeshStandardMaterial({
    map: createMarbleFloorTexture(8, 5),
    roughness: 0.25,
    metalness: 0.08,
  });
  const tileMat = new THREE.MeshStandardMaterial({
    map: createFloorTileTexture(10, 6),
    roughness: 0.45,
  });

  function addWall(w, h, d, x, y, z, mat = wallMat, collide = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    group.add(m);
    if (collide) collisionManager.addCenteredBox(x, y, z, w, h, d, G, 'SJT Wall');
    return m;
  }

  // Outer Perimeter Walls
  addWall(W, totalH, 0.4, 0, totalH / 2, -D / 2, wallMat, true);
  addWall(W, totalH, 0.4, 0, totalH / 2, D / 2, wallMat, true);
  addWall(0.4, totalH, D, -W / 2, totalH / 2, 0, wallMat, true);
  addWall(0.4, totalH, D, W / 2, totalH / 2, 0, wallMat, true);

  // Roof ceiling slab
  addWall(W, 0.4, D, 0, totalH + 0.2, 0, wallMat, false);

  const fans = [];
  const liftTriggers = [];

  for (let fl = 0; fl < NUM_FLOORS; fl++) {
    const y = fl * FLOOR_HEIGHT;
    const isGround = fl === 0;
    const floorMat = isGround ? marbleMat : tileMat;

    // Floor Slab (leave stairwell opening x: 2..8, z: -4..4 on upper floors)
    if (isGround) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(W, 0.24, D), floorMat);
      slab.position.set(0, -0.12, 0);
      slab.receiveShadow = true;
      group.add(slab);
      collisionManager.addFloor(-W / 2, W / 2, -D / 2, D / 2, 0, G);
    } else {
      // Split floor slab around stairwell opening (x: 2..9, z: -4.5..4.5)
      const addSlabPart = (minX, maxX, minZ, maxZ) => {
        const sw = maxX - minX;
        const sd = maxZ - minZ;
        const m = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.24, sd), floorMat);
        m.position.set((minX + maxX) / 2, y - 0.12, (minZ + maxZ) / 2);
        m.receiveShadow = true;
        group.add(m);
        collisionManager.addFloor(minX, maxX, minZ, maxZ, y, G);
      };
      addSlabPart(-W / 2, 2, -D / 2, D / 2);
      addSlabPart(9, W / 2, -D / 2, D / 2);
      addSlabPart(2, 9, -D / 2, -4.5);
      addSlabPart(2, 9, 4.5, D / 2);
    }

    // Staircase flight up to next floor
    if (fl < NUM_FLOORS - 1) {
      buildStairFlightWithRailings(
        group,
        collisionManager,
        3.2,
        6.8,
        -3.2,
        3.2,
        y,
        y + FLOOR_HEIGHT,
        G,
        14
      );
    }

    // Elevator Bank on West Core (x = -5.5, z = 0)
    const liftDoor = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.5, 2.2), trimMat);
    liftDoor.position.set(-5.5, y + 1.25, 0);
    group.add(liftDoor);

    const nextFloor = (fl + 1) % NUM_FLOORS;
    liftTriggers.push({
      id: `sjt-lift-f${fl + 1}`,
      position: new THREE.Vector3(-4.2, y, 0),
      radius: 2.2,
      label: `SJT Lift (Floor ${fl + 1} -> Floor ${nextFloor + 1})`,
      action: 'use-lift',
      targetY: nextFloor * FLOOR_HEIGHT,
      targetPos: new THREE.Vector3(-3.2, nextFloor * FLOOR_HEIGHT, 0),
    });

    // Floor directory sign
    const flSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 0.8),
      new THREE.MeshBasicMaterial({
        map: createSignTexture([`SJT — FLOOR ${fl + 1}`, fl >= 6 ? 'CSE / IT LABS' : 'CLASSROOMS'], {
          width: 384,
          height: 128,
          bgColor: '#1e3a8a',
          textColor: '#ffffff',
          font: 'bold 28px sans-serif',
        }),
      })
    );
    flSign.position.set(0, y + 2.6, -4.2);
    group.add(flSign);

    if (isGround) {
      // Grand Lobby Reception Desk & Crest
      addWall(6.0, 1.1, 1.2, 0, 0.55, 2.5, trimMat, true);
      const crest = new THREE.Mesh(
        new THREE.PlaneGeometry(6.5, 1.4),
        new THREE.MeshBasicMaterial({
          map: createSignTexture(['SILVER JUBILEE TOWER', 'VIT VELLORE'], {
            width: 512,
            height: 128,
            bgColor: '#27272a',
            textColor: '#fef3c7',
            font: 'bold 34px Georgia, serif',
          }),
        })
      );
      crest.position.set(0, 2.8, -15.75);
      group.add(crest);

      const guard = createMaleSecurityGuard();
      guard.position.set(-4.2, 0, D / 2 - 3.5);
      group.add(guard);
    }

    // North & South Wing Classrooms / Labs
    const roomCenters = [-18, 18];
    roomCenters.forEach((rx) => {
      // North Room (z: -15.5..-5.5)
      addWall(14, FLOOR_HEIGHT - 0.3, 0.2, rx, y + 1.9, -5.5, wallMat, true);
      if (fl >= 6) {
        populateLaboratoryRoom(group, collisionManager, {
          type: fl === 6 ? 'computer' : 'research',
          xMin: rx - 6.5,
          xMax: rx + 6.5,
          zMin: -15.5,
          zMax: -5.8,
          y,
          doorSide: 'south',
          floorH: FLOOR_HEIGHT,
          G,
        });
      } else {
        addAcademicRoomTech(group, {
          frontWallX: rx,
          frontWallY: y + 2.0,
          frontWallZ: -15.4,
          facingRotY: 0,
          sideWallX: rx - 6.5,
          sideWallZ: -10.5,
          sideRotY: Math.PI / 2,
          roomCenterX: rx,
          roomCenterZ: -10.5,
          ceilY: y + FLOOR_HEIGHT - 0.2,
          boardTitle: `SJT ${fl + 1}01 • LECTURE HALL`,
          boardLines: ['Data Structures & Algorithms', 'Software Engineering & Cloud'],
        });
      }
      fans.push(addSpinningCeilingFan(group, rx, y + FLOOR_HEIGHT - 0.45, -10.5));

      // South Room (z: 5.5..15.5) — skip center lobby on ground floor
      if (!isGround || Math.abs(rx) > 10) {
        addWall(14, FLOOR_HEIGHT - 0.3, 0.2, rx, y + 1.9, 5.5, wallMat, true);
        addAcademicRoomTech(group, {
          frontWallX: rx,
          frontWallY: y + 2.0,
          frontWallZ: 15.4,
          facingRotY: Math.PI,
          sideWallX: rx - 6.5,
          sideWallZ: 10.5,
          sideRotY: Math.PI / 2,
          roomCenterX: rx,
          roomCenterZ: 10.5,
          ceilY: y + FLOOR_HEIGHT - 0.2,
          boardTitle: `SJT ${fl + 1}02 • SEMINAR ROOM`,
          boardLines: ['Computer Architecture', 'AI & Machine Learning'],
        });
        fans.push(addSpinningCeilingFan(group, rx, y + FLOOR_HEIGHT - 0.45, 10.5));
      }
    });
  }

  // Exit Pad at South Lobby Door
  const exitPad = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.3, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  exitPad.rotation.x = -Math.PI / 2;
  exitPad.position.set(0, 0.04, D / 2 - 1.8);
  group.add(exitPad);

  return {
    group,
    spawnPoint: new THREE.Vector3(0, 0, D / 2 - 4.0),
    spawnYaw: Math.PI,
    bounds: { minX: -W / 2 + 0.8, maxX: W / 2 - 0.8, minZ: -D / 2 + 0.8, maxZ: D / 2 - 0.8 },
    cameraBounds: {
      minX: -W / 2 + 0.6,
      maxX: W / 2 - 0.6,
      minY: 0.6,
      maxY: totalH - 0.4,
      minZ: -D / 2 + 0.6,
      maxZ: D / 2 - 0.6,
    },
    exitTrigger: {
      id: 'sjt-exit',
      position: new THREE.Vector3(0, 0, D / 2 - 1.8),
      radius: 2.5,
      label: 'Exit Silver Jubilee Tower (SJT)',
      action: 'exit-interior',
    },
    liftTriggers,
    update(dt) {
      for (let i = 0; i < fans.length; i++) fans[i].rotation.y += dt * 7.5;
    },
  };
}
