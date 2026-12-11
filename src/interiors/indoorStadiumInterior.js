import * as THREE from 'three';
import { buildStairFlightWithRailings } from '../core/stairs.js';
import {
  createFloorTileTexture,
  createMarbleFloorTexture,
  createSignTexture,
  createWoodTexture,
} from '../core/textures.js';
import {
  createBadmintonCourtTexture,
  createBasketballCourtTexture,
  createFootballPitchTexture,
  createGymRubberTexture,
  createTennisCourtTexture,
  createVolleyballCourtTexture,
} from '../core/sportsTextures.js';
import { createHingedDoor } from '../core/doors.js';
import { createMaleSecurityGuard } from '../core/securityGuards.js';
import {
  addCorridorWaterDispenser,
  addOfficeChair,
  addSpinningCeilingFan,
  addWashroomPolish,
} from './labBuilder.js';

const FLOOR_HEIGHT = 4.6;
const NUM_FLOORS = 4;

const FLOOR_SPORTS = [
  [
    { title: 'BADMINTON ARENA', kind: 'badminton' },
    { title: 'INDOOR BASKETBALL', kind: 'basketball' },
    { title: 'TABLE TENNIS HALL', kind: 'tabletennis' },
    { title: 'SQUASH COURTS', kind: 'squash' },
  ],
  [
    { title: 'INDOOR VOLLEYBALL', kind: 'volleyball' },
    { title: 'INDOOR FUTSAL TURF', kind: 'futsal' },
    { title: 'BOXING & MARTIAL ARTS', kind: 'boxing' },
    { title: 'GYMNASTICS & FENCING', kind: 'gymnastics' },
  ],
  [
    { title: 'FITNESS & WEIGHTS GYM', kind: 'gym' },
    { title: 'BILLIARDS & SNOOKER', kind: 'billiards' },
    { title: 'CHESS & CARROM CLUB', kind: 'chess' },
    { title: 'ARCHERY & SHOOTING', kind: 'archery' },
  ],
  [
    { title: 'INDOOR TENNIS & PICKLEBALL', kind: 'tennis' },
    { title: 'YOGA & AEROBICS STUDIO', kind: 'yoga' },
    { title: 'CLIMBING & BOULDERING', kind: 'climbing' },
    { title: 'E-SPORTS & ANALYTICS', kind: 'esports' },
  ],
];

/**
 * Builds the 4-Floor VIT Men's Hostel Indoor Stadium interior:
 * - 4 distinct indoor sports rooms on EACH of the 4 floors (16 unique indoor sports total!)
 * - Central lobby, reception desk, stairs across all 4 floors, working elevator (`use-lift`),
 *   water coolers, and changing/washroom suites on every floor.
 */
export function buildIndoorStadiumInterior(collisionManager) {
  const G = 'indoorStadium';
  const group = new THREE.Group();
  group.name = 'IndoorStadiumInterior';

  const W = 66;
  const D = 38;
  const totalH = NUM_FLOORS * FLOOR_HEIGHT; // 18.4m

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 });
  const accentWallMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.6 });
  const floorMat = new THREE.MeshStandardMaterial({ map: createFloorTileTexture(18, 10), roughness: 0.45 });
  const marbleMat = new THREE.MeshStandardMaterial({ map: createMarbleFloorTexture(10, 6), roughness: 0.25 });
  const woodMat = new THREE.MeshStandardMaterial({ map: createWoodTexture(4, 3), roughness: 0.45 });
  const rubberMat = new THREE.MeshStandardMaterial({ map: createGymRubberTexture(), roughness: 0.8 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.65 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.16, metalness: 0.9 });
  const mirrorMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.06, metalness: 0.92 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.35, roughness: 0.08 });
  const ledStripMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe0f2fe, emissiveIntensity: 0.7 });

  function addWall(w, h, d, x, y, z, mat = wallMat, collide = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    group.add(m);
    if (collide) collisionManager.addCenteredBox(x, y, z, w, h, d, G, 'Indoor Stadium Wall');
    return m;
  }

  function addSlab(xMin, xMax, zMin, zMax, y, mat = floorMat) {
    const sw = xMax - xMin;
    const sd = zMax - zMin;
    const m = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.24, sd), mat);
    m.position.set((xMin + xMax) / 2, y - 0.12, (zMin + zMax) / 2);
    m.receiveShadow = true;
    group.add(m);
    collisionManager.addFloor(xMin, xMax, zMin, zMax, y, G);
  }

  // Outer Perimeter Walls & Roof
  addWall(W, totalH, 0.4, 0, totalH / 2, -D / 2, wallMat, true);
  addWall(W, totalH, 0.4, 0, totalH / 2, D / 2, wallMat, true);
  addWall(0.4, totalH, D, -W / 2, totalH / 2, 0, wallMat, true);
  addWall(0.4, totalH, D, W / 2, totalH / 2, 0, wallMat, true);
  addWall(W, 0.35, D, 0, totalH + 0.175, 0, accentWallMat, false);

  const fans = [];
  const liftTriggers = [];

  for (let fl = 0; fl < NUM_FLOORS; fl++) {
    const y = fl * FLOOR_HEIGHT;
    const floorNum = fl + 1;

    // Floor Slab (leave central stairwell opening x: 1.5..5.8, z: -3.5..3.5 on upper floors)
    if (fl === 0) {
      addSlab(-W / 2, W / 2, -D / 2, D / 2, 0, marbleMat);
    } else {
      addSlab(-W / 2, 1.5, -D / 2, D / 2, y, floorMat);
      addSlab(5.8, W / 2, -D / 2, D / 2, y, floorMat);
      addSlab(1.5, 5.8, -D / 2, -3.5, y, floorMat);
      addSlab(1.5, 5.8, 3.5, D / 2, y, floorMat);
    }

    if (fl < NUM_FLOORS - 1) {
      buildStairFlightWithRailings(group, collisionManager, 1.8, 5.4, -3.2, 3.2, y, y + FLOOR_HEIGHT, G, 14);
    }

    // Working Elevator (x = -4.5, z = 0)
    const liftCab = new THREE.Mesh(new THREE.BoxGeometry(2.6, FLOOR_HEIGHT - 0.3, 2.2), steelMat);
    liftCab.position.set(-4.8, y + (FLOOR_HEIGHT - 0.3) / 2, 0);
    group.add(liftCab);
    collisionManager.addCenteredBox(-4.8, y + 1.8, 0, 2.6, 3.6, 2.2, G, 'Stadium Lift');
    const liftDoor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.6, 1.8), chromeMat);
    liftDoor.position.set(-3.45, y + 1.3, 0);
    group.add(liftDoor);

    const nextFloor = (fl + 1) % NUM_FLOORS;
    const liftPad = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.15, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
    );
    liftPad.rotation.x = -Math.PI / 2;
    liftPad.position.set(-1.8, y + 0.03, 0);
    group.add(liftPad);

    liftTriggers.push({
      id: `stadium-lift-f${floorNum}`,
      position: new THREE.Vector3(-1.8, y, 0),
      radius: 2.2,
      label: `Indoor Stadium Lift (Floor ${floorNum} -> Floor ${nextFloor + 1})`,
      action: 'use-lift',
      targetY: nextFloor * FLOOR_HEIGHT,
      targetPos: new THREE.Vector3(-1.2, nextFloor * FLOOR_HEIGHT, 0),
    });

    // Hallway Lighting, Floor Directory & Water Dispenser
    [-22, -10, 0, 10, 22].forEach((lx) => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.45), ledStripMat);
      strip.position.set(lx, y + FLOOR_HEIGHT - 0.14, 0);
      group.add(strip);
    });
    addCorridorWaterDispenser(group, collisionManager, -7.2, y, 3.2, G);

    const flSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 0.72),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(`INDOOR STADIUM — FLOOR ${floorNum} (4 SPORTS ARENAS)`, {
          width: 640, height: 80, bgColor: '#991b1b', textColor: '#fef08a', font: 'bold 25px sans-serif',
        }),
      })
    );
    flSign.position.set(0, y + 3.4, -3.8);
    group.add(flSign);

    if (fl === 0) {
      addWall(4.2, 1.05, 0.9, -4.5, 0.525, 13.5, accentWallMat, true);
      const guard = createMaleSecurityGuard();
      guard.position.set(-4.5, 0, 15.0);
      group.add(guard);
    }

    // Washroom & Locker Alcove on East End of Corridor (x: 28..32.5, z: -3.2..3.2)
    addWashroomPolish(group, 28.5, y, 0, Math.PI / 2, 30.5, 0);

    // 4 Sports Rooms on this Floor (NW, NE, SW, SE quadrants opening onto central corridor z = -4.5..4.5)
    const quadrants = [
      { xMin: -32.2, xMax: -7.5, zMin: -18.5, zMax: -4.8, doorSide: 'south' },
      { xMin: 7.5, xMax: 32.2, zMin: -18.5, zMax: -4.8, doorSide: 'south' },
      { xMin: -32.2, xMax: -7.5, zMin: 4.8, zMax: 18.5, doorSide: 'north' },
      { xMin: 7.5, xMax: 32.2, zMin: 4.8, zMax: 18.5, doorSide: 'north' },
    ];

    FLOOR_SPORTS[fl].forEach((sp, idx) => {
      _buildSportsRoom(group, collisionManager, {
        ...quadrants[idx],
        ...sp,
        y,
        wallMat,
        woodMat,
        rubberMat,
        steelMat,
        chromeMat,
        mirrorMat,
        glassMat,
        accentWallMat,
        addWall,
        fans,
        G,
      });
    });
  }

  // Exit Pad at South Entrance (x = 0, z = 16.5)
  const exitPad = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.3, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  exitPad.rotation.x = -Math.PI / 2;
  exitPad.position.set(0, 0.04, D / 2 - 2.0);
  group.add(exitPad);

  return {
    group,
    spawnPoint: new THREE.Vector3(0, 0, D / 2 - 4.2),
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
      id: 'stadium-exit',
      position: new THREE.Vector3(0, 0, D / 2 - 2.0),
      radius: 2.5,
      label: 'Exit VIT Indoor Stadium',
      action: 'exit-interior',
    },
    liftTriggers,
    update(dt) {
      for (let i = 0; i < fans.length; i++) fans[i].rotation.y += dt * 7.5;
    },
  };
}

function _buildSportsRoom(group, collisionManager, cfg) {
  const {
    title, kind, xMin, xMax, zMin, zMax, y, doorSide,
    wallMat, woodMat, rubberMat, steelMat, chromeMat, mirrorMat, glassMat, accentWallMat,
    addWall, fans, G,
  } = cfg;

  const cx = (xMin + xMax) / 2;
  const cz = (zMin + zMax) / 2;
  const w = xMax - xMin;
  const d = zMax - zMin;
  const wallH = FLOOR_HEIGHT - 0.25;
  const backZ = doorSide === 'south' ? zMin : zMax;
  const doorZ = doorSide === 'south' ? zMax : zMin;

  addWall(0.22, wallH, d, xMin, y + wallH / 2, cz, wallMat, true);
  addWall(0.22, wallH, d, xMax, y + wallH / 2, cz, wallMat, true);
  addWall(w, wallH, 0.22, cx, y + wallH / 2, backZ, wallMat, true);

  const segW = (w - 2.4) / 2;
  addWall(segW, wallH, 0.22, xMin + segW / 2, y + wallH / 2, doorZ, wallMat, true);
  addWall(segW, wallH, 0.22, xMax - segW / 2, y + wallH / 2, doorZ, wallMat, true);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.5, 0.22), wallMat);
  lintel.position.set(cx, y + 3.6, doorZ);
  group.add(lintel);

  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 0.56),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(title, {
        width: 448, height: 80, bgColor: '#0f172a', textColor: '#38bdf8', font: 'bold 26px sans-serif',
      }),
    })
  );
  plaque.position.set(cx, y + 3.15, doorZ + (doorSide === 'south' ? 0.14 : -0.14));
  if (doorSide === 'north') plaque.rotation.y = Math.PI;
  group.add(plaque);

  const hd = createHingedDoor({
    width: 2.2,
    height: 2.75,
    wallThick: 0.22,
    style: 'oak',
    swingAngle: doorSide === 'south' ? -1.35 : 1.35,
    groupId: G,
    worldX: cx,
    worldY: y,
    worldZ: doorZ,
  });
  hd.root.position.set(cx, y, doorZ);
  group.add(hd.root);

  fans.push(addSpinningCeilingFan(group, cx - 5, y + FLOOR_HEIGHT - 0.2, cz));
  fans.push(addSpinningCeilingFan(group, cx + 5, y + FLOOR_HEIGHT - 0.2, cz));

  const addCourtPad = (tex, cw = w - 2.6, cd = d - 2.2) => {
    const pad = new THREE.Mesh(
      new THREE.PlaneGeometry(cw, cd),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72 })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(cx, y + 0.025, cz);
    group.add(pad);
  };

  if (kind === 'badminton') {
    addCourtPad(createBadmintonCourtTexture());
    [-4.5, 4.5].forEach((dx) => {
      const net = new THREE.Mesh(
        new THREE.PlaneGeometry(6.2, 0.85),
        new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
      );
      net.position.set(cx + dx, y + 1.4, cz);
      group.add(net);
    });
  } else if (kind === 'basketball') {
    addCourtPad(createBasketballCourtTexture(true));
    [-w / 2 + 1.2, w / 2 - 1.2].forEach((bx, idx) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.4, 8), steelMat);
      pole.position.set(cx + bx, y + 1.7, cz);
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.1, 1.8), glassMat);
      board.position.set(cx + bx + (idx === 0 ? 0.5 : -0.5), y + 3.05, cz);
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.03, 8, 16),
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 })
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.set(cx + bx + (idx === 0 ? 0.85 : -0.85), y + 2.7, cz);
      group.add(pole, board, rim);
    });
  } else if (kind === 'tabletennis') {
    addCourtPad(createFloorTileTexture(10, 6));
    const tableMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.35 });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    [-6.5, 0, 6.5].forEach((dx) => {
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.06, 2.74), tableMat);
      top.position.set(cx + dx, y + 0.76, cz);
      const legs = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.72, 1.8), steelMat);
      legs.position.set(cx + dx, y + 0.36, cz);
      const net = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.16, 0.03), whiteMat);
      net.position.set(cx + dx, y + 0.86, cz);
      group.add(top, legs, net);
    });
  } else if (kind === 'squash') {
    const sqFloor = new THREE.Mesh(new THREE.PlaneGeometry(w - 1.6, d - 1.6), woodMat);
    sqFloor.rotation.x = -Math.PI / 2;
    sqFloor.position.set(cx, y + 0.025, cz);
    group.add(sqFloor);
    [-3.5, 3.5].forEach((dx) => {
      const div = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.4, d - 2.4), wallMat);
      div.position.set(cx + dx, y + 1.7, cz);
      const glassB = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.6, 0.08), glassMat);
      glassB.position.set(cx + dx - 3.5, y + 1.3, cz + (doorSide === 'south' ? -3.0 : 3.0));
      group.add(div, glassB);
    });
  } else if (kind === 'volleyball') {
    addCourtPad(createVolleyballCourtTexture(true));
    const net = new THREE.Mesh(
      new THREE.PlaneGeometry(9.5, 1.0),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
    );
    net.position.set(cx, y + 2.1, cz);
    net.rotation.y = Math.PI / 2;
    group.add(net);
  } else if (kind === 'futsal') {
    addCourtPad(createFootballPitchTexture());
    [-w / 2 + 1.3, w / 2 - 1.3].forEach((gx) => {
      const goal = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 2.0, 3.2),
        new THREE.MeshBasicMaterial({ color: 0xf8fafc, wireframe: true })
      );
      goal.position.set(cx + gx, y + 1.0, cz);
      group.add(goal);
    });
  } else if (kind === 'boxing') {
    const matPad = new THREE.Mesh(new THREE.BoxGeometry(w - 2.0, 0.08, d - 2.0), rubberMat);
    matPad.position.set(cx, y + 0.04, cz);
    const ring = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.75, 6.2), new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.7 }));
    ring.position.set(cx - 4.0, y + 0.375, cz);
    group.add(matPad, ring);
    [[-3, -3], [3, -3], [-3, 3], [3, 3]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.3, 8), accentWallMat);
      post.position.set(cx - 4.0 + px, y + 1.4, cz + pz);
      group.add(post);
    });
    // Hanging Heavy Punching Bags
    [2.5, 5.5, 8.5].forEach((dx) => {
      const bag = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.35, 12), accentWallMat);
      bag.position.set(cx + dx, y + 2.1, cz);
      group.add(bag);
    });
  } else if (kind === 'gymnastics') {
    const matFloor = new THREE.Mesh(new THREE.BoxGeometry(w - 2.2, 0.12, d - 2.2), new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.75 }));
    matFloor.position.set(cx, y + 0.06, cz);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.18, 0.22), woodMat);
    beam.position.set(cx - 3.5, y + 1.25, cz - 2.0);
    const horse = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 0.5), accentWallMat);
    horse.position.set(cx + 4.5, y + 1.15, cz + 1.5);
    group.add(matFloor, beam, horse);
  } else if (kind === 'gym') {
    const gymFloor = new THREE.Mesh(new THREE.BoxGeometry(w - 1.4, 0.06, d - 1.4), rubberMat);
    gymFloor.position.set(cx, y + 0.03, cz);
    const mirror = new THREE.Mesh(new THREE.PlaneGeometry(w - 4, 2.2), mirrorMat);
    mirror.position.set(cx, y + 1.6, backZ + (doorSide === 'south' ? 0.18 : -0.18));
    if (doorSide === 'north') mirror.rotation.y = Math.PI;
    group.add(gymFloor, mirror);
    // Treadmills & Squat Racks / Benches
    [-8, -4.5, -1].forEach((dx) => {
      const tm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.25, 1.85), steelMat);
      tm.position.set(cx + dx, y + 0.65, cz - 2.5);
      group.add(tm);
    });
    [3.5, 7.5].forEach((dx) => {
      const rack = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.1, 1.2), steelMat);
      rack.position.set(cx + dx, y + 1.05, cz + 1.5);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 8), chromeMat);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(cx + dx, y + 1.4, cz + 1.5);
      group.add(rack, bar);
    });
  } else if (kind === 'billiards') {
    const feltMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 });
    [-6.5, 0, 6.5].forEach((dx) => {
      const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.14, 2.9), woodMat);
      tbl.position.set(cx + dx, y + 0.82, cz);
      const felt = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.04, 2.7), feltMat);
      felt.position.set(cx + dx, y + 0.9, cz);
      const legs = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.76, 2.2), steelMat);
      legs.position.set(cx + dx, y + 0.38, cz);
      group.add(tbl, felt, legs);
    });
  } else if (kind === 'chess') {
    [-6, -2, 2, 6].forEach((dx) => {
      [-2.2, 2.2].forEach((dz) => {
        const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.74, 1.0), woodMat);
        tbl.position.set(cx + dx, y + 0.37, cz + dz);
        const brd = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.04, 0.55),
          new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 })
        );
        brd.position.set(cx + dx, y + 0.76, cz + dz);
        addOfficeChair(group, cx + dx - 0.75, y, cz + dz, Math.PI / 2);
        addOfficeChair(group, cx + dx + 0.75, y, cz + dz, -Math.PI / 2);
        group.add(tbl, brd);
      });
    });
  } else if (kind === 'archery') {
    const tgtMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
    [-6, -2, 2, 6].forEach((dx) => {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.18, 16), tgtMat);
      stand.rotation.x = Math.PI / 2;
      stand.position.set(cx + dx, y + 1.4, backZ + (doorSide === 'south' ? 0.6 : -0.6));
      const bull = new THREE.Mesh(new THREE.CircleGeometry(0.25, 16), ringMat);
      bull.position.set(cx + dx, y + 1.4, backZ + (doorSide === 'south' ? 0.72 : -0.72));
      if (doorSide === 'north') bull.rotation.y = Math.PI;
      const bench = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, 0.65), woodMat);
      bench.position.set(cx + dx, y + 0.4, cz + (doorSide === 'south' ? 2.5 : -2.5));
      group.add(stand, bull, bench);
    });
  } else if (kind === 'tennis') {
    addCourtPad(createTennisCourtTexture());
    const net = new THREE.Mesh(
      new THREE.PlaneGeometry(9.5, 0.9),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
    );
    net.position.set(cx, y + 1.0, cz);
    net.rotation.y = Math.PI / 2;
    group.add(net);
  } else if (kind === 'yoga') {
    const yFloor = new THREE.Mesh(new THREE.PlaneGeometry(w - 1.6, d - 1.6), woodMat);
    yFloor.rotation.x = -Math.PI / 2;
    yFloor.position.set(cx, y + 0.025, cz);
    const mirror = new THREE.Mesh(new THREE.PlaneGeometry(w - 4, 2.2), mirrorMat);
    mirror.position.set(cx, y + 1.6, backZ + (doorSide === 'south' ? 0.18 : -0.18));
    if (doorSide === 'north') mirror.rotation.y = Math.PI;
    group.add(yFloor, mirror);
    const matCols = [0x9333ea, 0x0ea5e9, 0x10b981, 0xf43f5e];
    [-6, -2, 2, 6].forEach((dx, i) => {
      [-2.0, 2.0].forEach((dz) => {
        const yMat = new THREE.Mesh(
          new THREE.BoxGeometry(0.75, 0.03, 1.85),
          new THREE.MeshStandardMaterial({ color: matCols[i % matCols.length], roughness: 0.8 })
        );
        yMat.position.set(cx + dx, y + 0.04, cz + dz);
        group.add(yMat);
      });
    });
  } else if (kind === 'climbing') {
    const crash = new THREE.Mesh(new THREE.BoxGeometry(w - 3.0, 0.35, 3.6), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.85 }));
    crash.position.set(cx, y + 0.175, backZ + (doorSide === 'south' ? 2.0 : -2.0));
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w - 3.0, 3.8, 0.4), woodMat);
    wall.position.set(cx, y + 2.0, backZ + (doorSide === 'south' ? 0.5 : -0.5));
    wall.rotation.x = doorSide === 'south' ? 0.14 : -0.14;
    group.add(crash, wall);
    const holdCols = [0xef4444, 0xfacc15, 0x22c55e, 0xf97316, 0x3b82f6];
    for (let hx = -8; hx <= 8; hx += 2.0) {
      for (let hy = 0.8; hy <= 3.2; hy += 0.8) {
        const hold = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 8, 6),
          new THREE.MeshStandardMaterial({ color: holdCols[Math.abs(Math.round(hx + hy * 3)) % holdCols.length] })
        );
        hold.position.set(cx + hx, y + hy, backZ + (doorSide === 'south' ? 0.8 : -0.8));
        group.add(hold);
      }
    }
  } else {
    // E-Sports & Analytics Arena
    const scrMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    [-6, -3, 0, 3, 6].forEach((dx) => {
      const desk = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.74, 0.68), steelMat);
      desk.position.set(cx + dx, y + 0.37, cz);
      const mon = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.46, 0.04), scrMat);
      mon.position.set(cx + dx, y + 1.0, cz - 0.15);
      addOfficeChair(group, cx + dx, y, cz + 0.65, Math.PI);
      group.add(desk, mon);
    });
  }
}
