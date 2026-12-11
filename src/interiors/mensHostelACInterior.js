import * as THREE from 'three';
import { buildStairFlightWithRailings } from '../core/stairs.js';
import {
  createFloorTileTexture,
  createMarbleFloorTexture,
  createSignTexture,
  createWoodTexture,
} from '../core/textures.js';
import { createHingedDoor } from '../core/doors.js';
import { createMaleSecurityGuard } from '../core/securityGuards.js';
import {
  addCorridorWaterDispenser,
  addHostelTVAndRecLounge,
  addMessKitchenStation,
  addOfficeChair,
  addSpinningCeilingFan,
  addWashroomPolish,
} from './labBuilder.js';

const FLOOR_HEIGHT = 4.0;
const NUM_FLOORS = 4; // Ground (Mess & Lobby) + Floors 1, 2, 3 (2-Bed, 3-Bed, 4-Bed, 6-Bed Rooms)

/**
 * Builds the 4K enterable 4-floor interior for Men's Hostel A Block / C Block:
 * - Ground Floor: Marble Lobby, Warden Desk, Veg Mess & Non-Veg Mess, Washroom, Stairs & Lift
 * - Floors 1, 2, 3: 2-Bed, 3-Bed, 4-Bed, and 6-Bed AC Hostel Rooms with beds, study tables,
 *   chairs, desk lamps, tall almirahs, wall-mounted split AC units, and spinning ceiling fans,
 *   plus Common Washrooms & Shower Suites on every floor.
 */
export function buildMensHostelACInterior(collisionManager, blockId = 'mhABlock') {
  const BLOCK_META = {
    mhABlock: { name: 'MH A Block', prefix: 'A', color: 0x0f766e },
    mhCBlock: { name: 'MH C Block', prefix: 'C', color: 0x1d4ed8 },
    mhDBlock: { name: 'MH D Block', prefix: 'D', color: 0x9333ea },
    mhDAnnex: { name: 'MH D Annex', prefix: 'DA', color: 0xb45309 },
    mhEBlock: { name: 'MH E Block', prefix: 'E', color: 0x15803d },
    mhGBlock: { name: 'MH G Block', prefix: 'G', color: 0xb91c1c },
    mhHBlock: { name: 'MH H Block', prefix: 'H', color: 0x0369a1 },
    mhJBlock: { name: 'MH J Block', prefix: 'J', color: 0x4338ca },
    mhFBlock: { name: 'MH F Block', prefix: 'F', color: 0x0f766e },
    mhBBlock: { name: 'MH B Block', prefix: 'B', color: 0x1d4ed8 },
    mhBAnnex: { name: 'MH B Annexe', prefix: 'BA', color: 0x15803d },
    mhKBlock: { name: 'MH K Block', prefix: 'K', color: 0x0f766e },
    mhLBlock: { name: 'MH L Block', prefix: 'L', color: 0x1d4ed8 },
    mhMBlock: { name: 'MH M Block', prefix: 'M', color: 0x9333ea },
    mhMAnnex: { name: 'MH M Annex', prefix: 'MA', color: 0xb45309 },
    mhRBlock: { name: 'MH R Block', prefix: 'R', color: 0x0369a1 },
    mhQBlock: { name: 'MH Q Block (Dr. Ambedkar)', prefix: 'Q', color: 0x7c342b },
    mhPBlock: { name: 'MH P Block', prefix: 'P', color: 0x4338ca },
    mhNBlock: { name: 'MH N Block', prefix: 'N', color: 0x15803d },
    mhNAnnex: { name: 'MH N Annex', prefix: 'NA', color: 0x0e7490 },
    mhTBlock: { name: 'MH T Block', prefix: 'T', color: 0xb91c1c },
    lhSBlock: { name: 'LH S Block (Ladies Hostel)', prefix: 'S', color: 0xca8a04 },
  };
  const meta = BLOCK_META[blockId] || BLOCK_META.mhABlock;
  const blockName = meta.name;
  const prefix = meta.prefix;
  const G = blockId;

  const group = new THREE.Group();
  group.name = `${blockName.replaceAll(' ', '')}Interior`;

  const W = 62;
  const D = 32;
  const totalH = NUM_FLOORS * FLOOR_HEIGHT; // 16.0m

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.78 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xd5c097, roughness: 0.65 });
  const floorMat = new THREE.MeshStandardMaterial({
    map: createFloorTileTexture(16, 10),
    roughness: 0.48,
  });
  const marbleMat = new THREE.MeshStandardMaterial({
    map: createMarbleFloorTexture(10, 6),
    roughness: 0.25,
    metalness: 0.08,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: createWoodTexture(2, 1),
    roughness: 0.62,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.6 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.65 });
  const almirahMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.38, metalness: 0.52 });
  const mattressMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
  const blanketMat = new THREE.MeshStandardMaterial({
    color: meta.color,
    roughness: 0.82,
  });
  const acMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32 });
  const acLedMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const porcelainMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22 });
  const mirrorMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.06, metalness: 0.92 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.16, metalness: 0.9 });
  const ledStripMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 0.65,
    roughness: 0.2,
  });

  function addWall(w, h, d, x, y, z, mat = wallMat, collide = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    group.add(m);
    if (collide) collisionManager.addCenteredBox(x, y, z, w, h, d, G, `${blockName} Wall`);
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

  // Outer Perimeter Walls & Roof Slab
  addWall(W, totalH, 0.4, 0, totalH / 2, -D / 2, wallMat, true);
  addWall(W, totalH, 0.4, 0, totalH / 2, D / 2, wallMat, true);
  addWall(0.4, totalH, D, -W / 2, totalH / 2, 0, wallMat, true);
  addWall(0.4, totalH, D, W / 2, totalH / 2, 0, wallMat, true);
  addWall(W, 0.35, D, 0, totalH + 0.175, 0, trimMat, false);

  const fans = [];
  const liftTriggers = [];

  for (let fl = 0; fl < NUM_FLOORS; fl++) {
    const y = fl * FLOOR_HEIGHT;
    const isGround = fl === 0;

    // Floor Slab (leave stairwell opening x: 2.5..6.8, z: -4.0..4.0 on upper floors)
    if (isGround) {
      addSlab(-W / 2, W / 2, -D / 2, D / 2, 0, marbleMat);
    } else {
      addSlab(-W / 2, 2.5, -D / 2, D / 2, y, floorMat);
      addSlab(6.8, W / 2, -D / 2, D / 2, y, floorMat);
      addSlab(2.5, 6.8, -D / 2, -4.0, y, floorMat);
      addSlab(2.5, 6.8, 4.0, D / 2, y, floorMat);
    }

    // Staircase up to next floor
    if (fl < NUM_FLOORS - 1) {
      buildStairFlightWithRailings(
        group,
        collisionManager,
        2.8,
        6.4,
        -3.6,
        3.6,
        y,
        y + FLOOR_HEIGHT,
        G,
        14
      );
    }

    // Working Elevator (Central Core x = -4.5, z = 0)
    const liftCab = new THREE.Mesh(new THREE.BoxGeometry(2.8, FLOOR_HEIGHT - 0.3, 2.2), steelMat);
    liftCab.position.set(-5.8, y + (FLOOR_HEIGHT - 0.3) / 2, 0);
    group.add(liftCab);
    collisionManager.addCenteredBox(-5.8, y + 1.8, 0, 2.8, 3.6, 2.2, G, `${blockName} Lift`);

    const liftDoor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.5, 1.8), almirahMat);
    liftDoor.position.set(-4.35, y + 1.25, 0);
    group.add(liftDoor);

    const nextFloor = (fl + 1) % NUM_FLOORS;
    const nextName = nextFloor === 0 ? 'Ground (Mess)' : `Floor ${nextFloor}`;
    const liftPad = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.15, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
    );
    liftPad.rotation.x = -Math.PI / 2;
    liftPad.position.set(-2.6, y + 0.03, 0);
    group.add(liftPad);

    liftTriggers.push({
      id: `${blockId}-lift-f${fl}`,
      position: new THREE.Vector3(-2.6, y, 0),
      radius: 2.2,
      label: `${blockName} Lift (-> ${nextName})`,
      action: 'use-lift',
      targetY: nextFloor * FLOOR_HEIGHT,
      targetPos: new THREE.Vector3(-2.0, nextFloor * FLOOR_HEIGHT, 0),
    });

    // Hallway Ceiling LED Troffers & Water Cooler
    [-20, -10, 0, 10, 20].forEach((lx) => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.4), ledStripMat);
      strip.position.set(lx, y + FLOOR_HEIGHT - 0.14, 0);
      group.add(strip);
    });
    addCorridorWaterDispenser(group, collisionManager, -7.8, y, 4.6, G);

    // Floor Directory Sign
    const flLabel = isGround ? `${blockName.toUpperCase()} — GROUND (MESS & LOBBY)` : `${blockName.toUpperCase()} — FLOOR ${fl} (2/3/4/6-BED ROOMS)`;
    const flSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 0.72),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(flLabel, {
          width: 640, height: 80, bgColor: '#1e3a5f', textColor: '#fef08a', font: 'bold 26px sans-serif',
        }),
      })
    );
    flSign.position.set(0, y + 3.1, -4.6);
    group.add(flSign);

    // Common Washroom & Bathing Suite on EVERY floor (SW Corner x: -30.5..-21.5, z: 6.5..15.5)
    _buildHostelWashroom(group, collisionManager, {
      label: isGround ? 'GROUND WASHROOM' : `FLOOR ${fl} WASHROOM`,
      xMin: -30.5,
      xMax: -21.5,
      zMin: 6.5,
      zMax: 15.5,
      y,
      wallMat,
      porcelainMat,
      mirrorMat,
      chromeMat,
      addWall,
      G,
    });

    if (isGround) {
      // === GROUND FLOOR: LOBBY + VEG MESS (WEST) + NON-VEG MESS (EAST) ===
      // Warden / Security Desk in Center Lobby
      addWall(4.4, 1.05, 0.95, -5.2, 0.525, 10.2, darkWoodMat, true);
      const guard = createMaleSecurityGuard();
      guard.position.set(-5.2, 0, 11.4);
      const lobbySign = new THREE.Mesh(
        new THREE.PlaneGeometry(5.8, 1.15),
        new THREE.MeshBasicMaterial({
          map: createSignTexture([`VIT ${blockName.toUpperCase()}`, 'WARDEN OFFICE & MESS'], {
            width: 512, height: 112, bgColor: '#7c2d25', textColor: '#fff7ed', font: 'bold 30px Georgia, serif',
          }),
        })
      );
      lobbySign.position.set(0, 2.7, 5.2);
      group.add(guard, lobbySign);

      // VEG MESS (West Wing: x -30..-9, z -15.5..-3.5)
      addMessKitchenStation(group, collisionManager, -21.0, 0.05, -13.8, 0, G);
      addWall(14.5, 1.05, 0.85, -19.5, 0.525, -10.8, steelMat, true); // Serving counter
      const vegSign = new THREE.Mesh(
        new THREE.PlaneGeometry(6.8, 0.8),
        new THREE.MeshBasicMaterial({
          map: createSignTexture('VEG MESS • IDLI • DOSA • PANEER THALI', {
            width: 640, height: 80, bgColor: '#14532d', textColor: '#fef08a', font: 'bold 26px sans-serif',
          }),
        })
      );
      vegSign.position.set(-19.5, 2.8, -10.7);
      group.add(vegSign);

      // NON-VEG / SPECIAL MESS (East Wing: x 9..30, z -15.5..15.5)
      addMessKitchenStation(group, collisionManager, 20.5, 0.05, -13.8, 0, G);
      addWall(14.5, 1.05, 0.85, 20.0, 0.525, -10.8, steelMat, true);
      const nvSign = new THREE.Mesh(
        new THREE.PlaneGeometry(7.2, 0.8),
        new THREE.MeshBasicMaterial({
          map: createSignTexture('NON-VEG & SPECIAL MESS • BIRYANI • PARATHA', {
            width: 640, height: 80, bgColor: '#7f1d1d', textColor: '#fef08a', font: 'bold 25px sans-serif',
          }),
        })
      );
      nvSign.position.set(20.0, 2.8, -10.7);
      group.add(nvSign);

      // Mess Dining Tables & Benches in BOTH Mess Wings
      const messPositions = [
        [-25, -5.5], [-15, -5.5], [-25, 0.5], [-15, 0.5],
        [14, -5.5], [24, -5.5], [14, 1.5], [24, 1.5], [14, 9.5], [24, 9.5],
      ];
      messPositions.forEach(([tx, tz]) => {
        const tTop = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 1.05), steelMat);
        tTop.position.set(tx, 0.76, tz);
        const tLeg = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.72, 0.4), steelMat);
        tLeg.position.set(tx, 0.36, tz);
        const b1 = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.07, 0.42), steelMat);
        b1.position.set(tx, 0.44, tz - 0.85);
        const b2 = b1.clone();
        b2.position.z = tz + 0.85;
        group.add(tTop, tLeg, b1, b2);
        collisionManager.addCenteredBox(tx, 0.45, tz, 3.2, 0.9, 1.8, G, 'Mess Dining Table');
      });

      fans.push(addSpinningCeilingFan(group, -20, FLOOR_HEIGHT - 0.25, -3));
      fans.push(addSpinningCeilingFan(group, 20, FLOOR_HEIGHT - 0.25, -3));
      fans.push(addSpinningCeilingFan(group, 20, FLOOR_HEIGHT - 0.25, 9));
      addHostelTVAndRecLounge(group, collisionManager, -14.0, 0.05, 11.0, G);
    } else {
      // === FLOORS 1, 2, 3: 2-BED, 3-BED, 4-BED, AND 6-BED AC HOSTEL ROOMS ===
      const roomSpecs = [
        { code: `${prefix}-${fl}01`, beds: 2, xMin: -30.5, xMax: -20.5, zMin: -15.6, zMax: -5.2, doorSide: 'south' },
        { code: `${prefix}-${fl}02`, beds: 3, xMin: -20.5, xMax: -9.5, zMin: -15.6, zMax: -5.2, doorSide: 'south' },
        { code: `${prefix}-${fl}03`, beds: 4, xMin: -9.5, xMax: 2.2, zMin: -15.6, zMax: -5.2, doorSide: 'south' },
        { code: `${prefix}-${fl}04`, beds: 4, xMin: 8.5, xMax: 19.5, zMin: -15.6, zMax: -5.2, doorSide: 'south' },
        { code: `${prefix}-${fl}05`, beds: 6, xMin: 19.5, xMax: 30.5, zMin: -15.6, zMax: -5.2, doorSide: 'south' },
        { code: `${prefix}-${fl}06`, beds: 6, xMin: 14.5, xMax: 30.5, zMin: 5.2, zMax: 15.6, doorSide: 'north' },
      ];

      roomSpecs.forEach((rm) => {
        _buildHostelRoom(group, collisionManager, {
          ...rm,
          y,
          wallMat,
          woodMat,
          darkWoodMat,
          almirahMat,
          mattressMat,
          blanketMat,
          acMat,
          acLedMat,
          steelMat,
          addWall,
          fans,
          G,
        });
      });

      // Floor TV & Study Lounge on South-Central Wing (x: -18..-8, z: 7..15)
      addHostelTVAndRecLounge(group, collisionManager, -13.5, y + 0.05, 11.0, G);
    }
  }

  // Exit Pad & Sign at South Lobby Door
  const exitPad = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.3, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  exitPad.rotation.x = -Math.PI / 2;
  exitPad.position.set(0, 0.04, D / 2 - 1.8);
  group.add(exitPad);

  return {
    group,
    spawnPoint: new THREE.Vector3(0, 0, D / 2 - 3.8),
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
      id: `${blockId}-exit`,
      position: new THREE.Vector3(0, 0, D / 2 - 1.8),
      radius: 2.5,
      label: `Exit ${blockName}`,
      action: 'exit-interior',
    },
    liftTriggers,
    update(dt) {
      for (let i = 0; i < fans.length; i++) fans[i].rotation.y += dt * 7.5;
    },
  };
}

function _buildHostelRoom(group, collisionManager, cfg) {
  const {
    code, beds, xMin, xMax, zMin, zMax, y, doorSide,
    wallMat, woodMat, darkWoodMat, almirahMat, mattressMat, blanketMat,
    acMat, acLedMat, steelMat, addWall, fans, G,
  } = cfg;

  const cx = (xMin + xMax) / 2;
  const cz = (zMin + zMax) / 2;
  const w = xMax - xMin;
  const d = zMax - zMin;
  const wallH = FLOOR_HEIGHT - 0.25;

  // Enclosed side & back walls
  addWall(0.2, wallH, d, xMin, y + wallH / 2, cz, wallMat, true);
  addWall(0.2, wallH, d, xMax, y + wallH / 2, cz, wallMat, true);
  const backZ = doorSide === 'south' ? zMin : zMax;
  const doorZ = doorSide === 'south' ? zMax : zMin;
  addWall(w, wallH, 0.2, cx, y + wallH / 2, backZ, wallMat, true);

  // Door wall with 2.0m doorway gap & hinged oak door
  const sideSegW = (w - 2.0) / 2;
  addWall(sideSegW, wallH, 0.2, xMin + sideSegW / 2, y + wallH / 2, doorZ, wallMat, true);
  addWall(sideSegW, wallH, 0.2, xMax - sideSegW / 2, y + wallH / 2, doorZ, wallMat, true);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.2, 0.2), wallMat);
  lintel.position.set(cx, y + 3.25, doorZ);
  group.add(lintel);

  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 0.42),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(`${code} • ${beds} BED AC`, {
        width: 288, height: 64, bgColor: '#1e293b', textColor: '#fef08a', font: 'bold 24px sans-serif',
      }),
    })
  );
  plaque.position.set(cx, y + 2.85, doorZ + (doorSide === 'south' ? 0.14 : -0.14));
  if (doorSide === 'north') plaque.rotation.y = Math.PI;
  group.add(plaque);

  const hd = createHingedDoor({
    width: 1.9,
    height: 2.55,
    wallThick: 0.2,
    style: 'oak',
    swingAngle: doorSide === 'south' ? -1.35 : 1.35,
    groupId: G,
    worldX: cx,
    worldY: y,
    worldZ: doorZ,
  });
  hd.root.position.set(cx, y, doorZ);
  group.add(hd.root);

  // Wall-mounted Split AC Unit(s)
  const acOffsets = beds === 6 ? [-2.2, 2.2] : [0];
  acOffsets.forEach((axOff) => {
    const acBody = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.34, 0.26), acMat);
    acBody.position.set(cx + axOff, y + 3.05, backZ + (doorSide === 'south' ? 0.22 : -0.22));
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.02), acLedMat);
    led.position.set(cx + axOff + 0.4, y + 3.0, backZ + (doorSide === 'south' ? 0.36 : -0.36));
    group.add(acBody, led);
  });

  // Spinning Ceiling Fan(s)
  if (beds >= 4) {
    fans.push(addSpinningCeilingFan(group, cx - w * 0.22, y + FLOOR_HEIGHT - 0.18, cz));
    fans.push(addSpinningCeilingFan(group, cx + w * 0.22, y + FLOOR_HEIGHT - 0.18, cz));
  } else {
    fans.push(addSpinningCeilingFan(group, cx, y + FLOOR_HEIGHT - 0.18, cz));
  }

  // Helpers to place a Hostel Bed (single or bunk), Study Table + Chair, and Tall Almirah
  function addSingleBed(bx, bz, rotY = 0) {
    const bed = new THREE.Group();
    bed.position.set(bx, y, bz);
    bed.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.36, 1.95), darkWoodMat);
    frame.position.y = 0.22;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 0.08), darkWoodMat);
    head.position.set(0, 0.52, -0.94);
    const matt = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.14, 1.85), mattressMat);
    matt.position.y = 0.47;
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.1, 0.34), mattressMat);
    pillow.position.set(0, 0.58, -0.68);
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.89, 0.06, 1.1), blanketMat);
    blanket.position.set(0, 0.55, 0.28);
    bed.add(frame, head, matt, pillow, blanket);
    group.add(bed);
  }

  function addBunkBed(bx, bz, rotY = 0) {
    addSingleBed(bx, bz, rotY);
    const upper = new THREE.Group();
    upper.position.set(bx, y + 1.35, bz);
    upper.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 1.95), steelMat);
    frame.position.y = 0.22;
    const matt = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.14, 1.85), mattressMat);
    matt.position.y = 0.35;
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.1, 0.34), mattressMat);
    pillow.position.set(0, 0.45, -0.68);
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.89, 0.06, 1.1), blanketMat);
    blanket.position.set(0, 0.42, 0.28);
    // 4 Bunk corner posts + ladder
    [[-0.44, -0.92], [0.44, -0.92], [-0.44, 0.92], [0.44, 0.92]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.95, 0.06), steelMat);
      post.position.set(px, -0.4, pz);
      upper.add(post);
    });
    upper.add(frame, matt, pillow, blanket);
    group.add(upper);
  }

  function addStudyDeskAndAlmirah(sx, sz, rotY = 0, ax, az) {
    const desk = new THREE.Group();
    desk.position.set(sx, y, sz);
    desk.rotation.y = rotY;
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.58), woodMat);
    top.position.y = 0.74;
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.52), steelMat);
    legL.position.set(-0.48, 0.36, 0);
    const legR = legL.clone();
    legR.position.x = 0.48;
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.26, 8), steelMat);
    lamp.position.set(0.32, 0.9, -0.14);
    desk.add(top, legL, legR, lamp);
    group.add(desk);
    addOfficeChair(group, sx, y, sz + (rotY === 0 ? 0.52 : -0.52), rotY === 0 ? Math.PI : 0);

    // Tall Steel Hostel Almirah (Wardrobe)
    const alm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.95, 0.54), almirahMat);
    alm.position.set(ax, y + 0.975, az);
    alm.rotation.y = rotY;
    group.add(alm);
  }

  // Arrange exact count of Beds, Study Tables, and Almirahs cleanly per Room Type!
  if (beds === 2) {
    addSingleBed(xMin + 1.4, cz - 2.4, 0);
    addSingleBed(xMax - 1.4, cz - 2.4, 0);
    addStudyDeskAndAlmirah(xMin + 1.6, cz + 1.6, 0, xMin + 0.75, cz + 0.2);
    addStudyDeskAndAlmirah(xMax - 1.6, cz + 1.6, 0, xMax - 0.75, cz + 0.2);
  } else if (beds === 3) {
    addSingleBed(xMin + 1.3, cz - 2.4, 0);
    addSingleBed(cx, cz - 2.4, 0);
    addSingleBed(xMax - 1.3, cz - 2.4, 0);
    addStudyDeskAndAlmirah(xMin + 1.5, cz + 1.7, 0, xMin + 0.75, cz + 0.1);
    addStudyDeskAndAlmirah(cx, cz + 1.7, 0, cx + 1.3, cz + 0.1);
    addStudyDeskAndAlmirah(xMax - 1.5, cz + 1.7, 0, xMax - 0.75, cz + 0.1);
  } else if (beds === 4) {
    addSingleBed(xMin + 1.3, cz - 2.4, 0);
    addSingleBed(xMin + 3.2, cz - 2.4, 0);
    addSingleBed(xMax - 3.2, cz - 2.4, 0);
    addSingleBed(xMax - 1.3, cz - 2.4, 0);
    [-3.6, -1.2, 1.2, 3.6].forEach((dx, idx) => {
      addStudyDeskAndAlmirah(cx + dx, cz + 1.8, 0, cx + dx, cz + 0.1 + (idx % 2) * 0.1);
    });
  } else {
    // 6-Bed Room: 3 Bunk Beds (or 6 sleeping berths) + 6 Study Desks + 6 Tall Almirahs!
    if (w > 12) {
      // Wide South-East 6-Bed Room: 6 single beds in two neat rows + 6 desks + 6 almirahs
      [-4.8, -1.6, 1.6].forEach((dx) => addSingleBed(cx + dx, cz - 2.5, 0));
      [-4.8, -1.6, 1.6].forEach((dx) => addSingleBed(cx + dx, cz + 2.5, Math.PI));
      [-5.2, -3.1, -1.0, 1.1, 3.2, 5.2].forEach((dx, idx) => {
        addStudyDeskAndAlmirah(cx + dx, cz, idx < 3 ? 0 : Math.PI, xMin + 0.7 + idx * 1.1, backZ + (doorSide === 'north' ? -0.45 : 0.45));
      });
    } else {
      // 3 Double-Deck Bunk Beds (= 6 beds) + 6 Study Desks + 6 Tall Almirahs!
      addBunkBed(xMin + 1.5, cz - 2.4, 0);
      addBunkBed(cx, cz - 2.4, 0);
      addBunkBed(xMax - 1.5, cz - 2.4, 0);
      [-4.2, -2.5, -0.8, 0.9, 2.6, 4.3].forEach((dx, idx) => {
        addStudyDeskAndAlmirah(cx + dx, cz + 1.8, 0, cx + dx, cz + 0.15 + (idx % 2) * 0.05);
      });
    }
  }
}

function _buildHostelWashroom(group, collisionManager, cfg) {
  const { label, xMin, xMax, zMin, zMax, y, wallMat, porcelainMat, mirrorMat, chromeMat, addWall, G } = cfg;
  const cx = (xMin + xMax) / 2;
  const cz = (zMin + zMax) / 2;
  const w = xMax - xMin;
  const d = zMax - zMin;
  const wallH = FLOOR_HEIGHT - 0.25;

  addWall(0.2, wallH, d, xMin, y + wallH / 2, cz, wallMat, true);
  addWall(0.2, wallH, d, xMax, y + wallH / 2, cz, wallMat, true);
  addWall(w, wallH, 0.2, cx, y + wallH / 2, zMax, wallMat, true);

  const segW = (w - 2.0) / 2;
  addWall(segW, wallH, 0.2, xMin + segW / 2, y + wallH / 2, zMin, wallMat, true);
  addWall(segW, wallH, 0.2, xMax - segW / 2, y + wallH / 2, zMin, wallMat, true);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.2, 0.2), wallMat);
  lintel.position.set(cx, y + 3.25, zMin);
  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 0.42),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(label, {
        width: 288, height: 64, bgColor: '#0f172a', textColor: '#38bdf8', font: 'bold 22px sans-serif',
      }),
    })
  );
  plaque.position.set(cx, y + 2.85, zMin - 0.14);
  plaque.rotation.y = Math.PI;
  group.add(lintel, plaque);

  const hd = createHingedDoor({
    width: 1.85,
    height: 2.55,
    wallThick: 0.2,
    style: 'oak',
    swingAngle: 1.35,
    groupId: G,
    worldX: cx,
    worldY: y,
    worldZ: zMin,
  });
  hd.root.position.set(cx, y, zMin);
  group.add(hd.root);

  const vanity = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.85, 0.72), porcelainMat);
  vanity.position.set(cx, y + 0.425, zMax - 0.5);
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.05), mirrorMat);
  mirror.position.set(cx, y + 1.58, zMax - 0.16);
  mirror.rotation.y = Math.PI;
  group.add(vanity, mirror);

  [-1.2, 0, 1.2].forEach((dx) => {
    const sink = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.08, 10), porcelainMat);
    sink.position.set(cx + dx, y + 0.88, zMax - 0.5);
    const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 8), chromeMat);
    tap.position.set(cx + dx, y + 0.96, zMax - 0.26);
    const wc = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.38, 10), porcelainMat);
    wc.position.set(cx + dx * 1.4, y + 0.2, cz + 0.4);
    group.add(sink, tap, wc);
  });

  addWashroomPolish(group, xMin + 0.2, y, cz, Math.PI / 2, cx, cz);
}
