import * as THREE from 'three';
import { createSignTexture } from '../core/textures.js';
import { createDoubleDoorGate, createHingedDoor } from '../core/doors.js';
import { createGymRubberTexture } from '../core/sportsTextures.js';
import { addCorridorWaterDispenser, addWashroomPolish } from './labBuilder.js';

/**
 * Builds the 44m x 28m VIT University Modern Gymnasium & Fitness Club Interior:
 * - Speckled EPDM Shock-Absorbing Rubber Flooring + Sled Sprint Turf Track
 * - Floor-to-Ceiling Framed Mirrors with Warm Backlit LED Lighting
 * - Reception Check-In Desk, Locker Suite (16 Steel Lockers), Benches & Changing Restroom
 * - 6 Commercial Treadmills & 5 Spin Exercise Bicycles
 * - 2 Two-Tier Hexagonal Dumbbell Racks, 4 Weight Benches & 2 Power Racks w/ Bumper Plates
 * - Dual-Stack Cable Crossover Tower, Lat Pulldown & 45° Leg Press Machine
 * - Chilled Hydration Water Stations
 */
export function buildVITGymInterior(collisionManager) {
  const G = 'vitGym';
  const group = new THREE.Group();
  group.name = 'VITGymnasiumInterior';
  group.visible = false;

  const W = 44;
  const D = 28;
  const H = 6.2;

  const floorMat = new THREE.MeshStandardMaterial({
    map: createGymRubberTexture(),
    roughness: 0.68,
    metalness: 0.08,
  });
  const turfMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 });
  const accentWallMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x262d38, metalness: 0.72, roughness: 0.34 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.14 });
  const mirrorMat = new THREE.MeshPhysicalMaterial({
    color: 0xd6eefc,
    roughness: 0.04,
    metalness: 0.94,
    clearcoat: 1.0,
    envMapIntensity: 2.1,
  });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45 });
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.4 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8a5832, roughness: 0.55 });
  const ledMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff8eb, emissiveIntensity: 0.95 });

  function addBox(w, h, d, x, y, z, mat = wallMat, collide = true, label = 'Gym Equipment') {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    group.add(m);
    if (collide) collisionManager.addCenteredBox(x, y, z, w, h, d, G, label);
    return m;
  }

  // Walkable Gym Floor + Sled Sprint Turf Strip down the middle (x: -2.2..2.2)
  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(W, 0.24, D), floorMat);
  floorMesh.position.set(0, -0.12, 0);
  floorMesh.receiveShadow = true;
  group.add(floorMesh);
  collisionManager.addFloor(-W / 2, W / 2, -D / 2, D / 2, 0, G);

  const sledTurf = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 22), turfMat);
  sledTurf.rotation.x = -Math.PI / 2;
  sledTurf.position.set(0, 0.015, -1.0);
  group.add(sledTurf);

  // Outer Perimeter Walls + Exposed Ceiling Beams & Overhead Studio Lighting
  addBox(W, H, 0.45, 0, H / 2, -D / 2, accentWallMat);
  addBox(0.45, H, D, -W / 2, H / 2, 0, wallMat);
  addBox(0.45, H, D, W / 2, H / 2, 0, accentWallMat);
  addBox((W - 4.4) / 2, H, 0.45, -W / 4 - 1.1, H / 2, D / 2, accentWallMat);
  addBox((W - 4.4) / 2, H, 0.45, W / 4 + 1.1, H / 2, D / 2, accentWallMat);
  addBox(4.4, H - 3.4, 0.45, 0, 3.4 + (H - 3.4) / 2, D / 2, accentWallMat);
  addBox(W, 0.35, D, 0, H + 0.12, 0, accentWallMat, false);

  for (let bx = -16; bx <= 16; bx += 8) {
    addBox(0.28, 0.32, D, bx, H - 0.28, 0, steelMat, false);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.36), ledMat);
    bar.position.set(bx, H - 0.48, 0);
    group.add(bar);
    const pt = new THREE.PointLight(0xfff7ec, 28, 28, 1.3);
    pt.position.set(bx, H - 0.9, 0);
    group.add(pt);
  }
  group.add(new THREE.AmbientLight(0xe2e8f0, 0.22));

  // Wall-to-Wall Frameless Gym Mirrors along North Weight Wall
  const northMirror = new THREE.Mesh(new THREE.PlaneGeometry(25.0, 2.7), mirrorMat);
  northMirror.position.set(7.5, 1.85, -D / 2 + 0.28);
  group.add(northMirror);

  // Gym Banner Sign
  const gymSign = new THREE.Mesh(
    new THREE.PlaneGeometry(8.5, 1.2),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['VIT FITNESS & GYMNASIUM', 'STRENGTH • CARDIO • FREE WEIGHTS'], {
        width: 640, height: 96, bgColor: '#0f172a', textColor: '#fb923c', font: 'bold 24px sans-serif', borderColor: '#f97316',
      }),
    })
  );
  gymSign.position.set(7.5, 4.35, -D / 2 + 0.28);
  group.add(gymSign);

  // === 1. RECEPTION DESK, HYDRATION STATION & LOCKER ROOM (West Wing x: -21..-9) ===
  addBox(3.8, 1.05, 0.95, -6.5, 0.525, 9.8, accentWallMat, true, 'Gym Reception');
  addBox(4.0, 0.06, 1.05, -6.5, 1.08, 9.8, chromeMat, false);
  addCorridorWaterDispenser(group, collisionManager, -10.5, 0, 2.5, G);
  addCorridorWaterDispenser(group, collisionManager, 21.0, 0, 2.5, G);

  // Locker Room Enclosure + 12 Steel Lockers + Bench + Changing Washroom
  addBox(0.22, 3.8, 18.0, -11.5, 1.9, -4.5, wallMat, true, 'Locker Partition');
  const lockDoor = createHingedDoor({
    width: 1.8, height: 2.55, wallThick: 0.22, style: 'steel', swingAngle: 1.35,
    groupId: G, worldX: -11.5, worldY: 0, worldZ: 6.5,
  });
  lockDoor.root.rotation.y = Math.PI / 2;
  lockDoor.root.position.set(-11.5, 0, 6.5);
  group.add(lockDoor.root);

  for (let i = 0; i < 8; i++) {
    addBox(0.65, 2.05, 0.85, -21.0, 1.025, -10.5 + i * 2.2, steelMat, true, 'Gym Locker');
  }
  addBox(0.65, 0.44, 6.2, -16.5, 0.22, -2.5, woodMat, true, 'Locker Bench');
  addWashroomPolish(group, -11.7, 0, -9.5, -Math.PI / 2, -16.5, -9.5);

  // === 2. DETAILED 3D TREADMILLS (6 UNITS ALONG SOUTH-EAST CARDIO DECK) ===
  function addTreadmill(x, z, rotY) {
    const tm = new THREE.Group();
    tm.position.set(x, 0, z);
    tm.rotation.y = rotY;
    // Inclined Running Deck + Belt + Foot Rails
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.14, 1.95), steelMat);
    deck.position.set(0, 0.16, 0);
    deck.rotation.x = -0.04;
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.15, 1.84), leatherMat);
    belt.position.set(0, 0.165, 0);
    belt.rotation.x = -0.04;
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.24, 0.42), orangeMat);
    hood.position.set(0, 0.26, -0.82);
    // Twin Angled Chrome Uprights + Handlebars + Digital LED Console
    [-0.38, 0.38].forEach((ux) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 1.15, 8), steelMat);
      post.position.set(ux, 0.8, -0.78);
      post.rotation.x = 0.18;
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.44, 8), chromeMat);
      grip.rotation.x = Math.PI / 2;
      grip.position.set(ux, 1.18, -0.48);
      tm.add(post, grip);
    });
    const consoleHousing = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.36, 0.16), steelMat);
    consoleHousing.position.set(0, 1.38, -0.66);
    consoleHousing.rotation.x = -0.52;
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, 0.22),
      new THREE.MeshBasicMaterial({ color: 0x0ea5e9 })
    );
    screen.position.set(0, 1.39, -0.575);
    screen.rotation.x = -0.52;
    tm.add(deck, belt, hood, consoleHousing, screen);
    group.add(tm);
    collisionManager.addCenteredBox(x, 0.7, z, 0.95, 1.45, 2.0, G, 'Treadmill');
  }

  for (let i = 0; i < 6; i++) {
    addTreadmill(5.0 + i * 2.7, 9.8, Math.PI);
  }

  // === 3. DETAILED 3D EXERCISE BICYCLES (5 SPIN BIKES) ===
  function addSpinBike(x, z, rotY) {
    const sb = new THREE.Group();
    sb.position.set(x, 0, z);
    sb.rotation.y = rotY;
    const baseBar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 1.18), steelMat);
    baseBar.position.y = 0.04;
    const flywheel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.09, 16), chromeMat);
    flywheel.rotation.z = Math.PI / 2;
    flywheel.position.set(0, 0.36, -0.34);
    const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 0.56), orangeMat);
    shroud.position.set(0, 0.38, -0.22);
    const seatPost = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.78, 8), chromeMat);
    seatPost.position.set(0, 0.52, 0.28);
    seatPost.rotation.x = 0.14;
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.28), leatherMat);
    saddle.position.set(0, 0.92, 0.34);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.78, 8), chromeMat);
    stem.position.set(0, 0.72, -0.32);
    stem.rotation.x = -0.16;
    const bars = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.52, 8), blackOrChromeMat());
    bars.rotation.z = Math.PI / 2;
    bars.position.set(0, 1.1, -0.36);
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.05), steelMat);
    pod.position.set(0, 1.16, -0.36);
    sb.add(baseBar, flywheel, shroud, seatPost, saddle, stem, bars, pod);
    group.add(sb);
    collisionManager.addCenteredBox(x, 0.6, z, 0.65, 1.2, 1.25, G, 'Exercise Bike');
  }
  function blackOrChromeMat() {
    return leatherMat;
  }
  for (let i = 0; i < 5; i++) {
    addSpinBike(5.8 + i * 3.1, 4.4, Math.PI);
  }

  // === 4. DUMBBELL RACKS, ADJUSTABLE WEIGHT BENCHES & POWER RACKS W/ BUMPER PLATES ===
  const plateMats = [
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 }),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45 }),
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.45 }),
  ];

  function addDumbbellRack(x, z) {
    addBox(3.4, 0.85, 0.58, x, 0.425, z, steelMat, true, 'Dumbbell Rack');
    for (let tier = 0; tier < 2; tier++) {
      for (let d = 0; d < 6; d++) {
        const dx = x - 1.25 + d * 0.5;
        const dy = 0.52 + tier * 0.36;
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 8), chromeMat);
        handle.rotation.x = Math.PI / 2;
        handle.position.set(dx, dy, z);
        const h1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08 + d * 0.008, 0.08 + d * 0.008, 0.07, 6), leatherMat);
        h1.rotation.x = Math.PI / 2;
        h1.position.set(dx, dy, z - 0.11);
        const h2 = h1.clone();
        h2.position.z = z + 0.11;
        group.add(handle, h1, h2);
      }
    }
  }
  addDumbbellRack(1.5, -12.6);
  addDumbbellRack(10.0, -12.6);

  function addWeightBenchAndBarbell(x, z, hasRack = false) {
    // Adjustable bench pad + steel frame
    addBox(0.38, 0.12, 1.28, x, 0.44, z, leatherMat, true, 'Weight Bench');
    addBox(0.18, 0.42, 0.9, x, 0.21, z, steelMat, false);
    if (hasRack) {
      [-0.65, 0.65].forEach((ux) => {
        addBox(0.1, 2.15, 0.1, x + ux, 1.075, z - 0.55, steelMat, true, 'Squat Rack');
        addBox(0.1, 2.15, 0.1, x + ux, 1.075, z + 0.35, steelMat, true, 'Squat Rack');
      });
      addBox(1.4, 0.1, 0.1, x, 2.15, z - 0.55, steelMat, false);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.2, 10), chromeMat);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(x, 1.35, z - 0.48);
      group.add(bar);
      [-0.86, 0.86].forEach((side) => {
        plateMats.forEach((pMat, pi) => {
          const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.22 - pi * 0.02, 0.22 - pi * 0.02, 0.045, 16), pMat);
          pl.rotation.z = Math.PI / 2;
          pl.position.set(x + side + Math.sign(side) * pi * 0.06, 1.35, z - 0.48);
          group.add(pl);
        });
      });
    }
  }
  addWeightBenchAndBarbell(0.5, -9.2, false);
  addWeightBenchAndBarbell(4.0, -9.2, false);
  addWeightBenchAndBarbell(8.5, -9.2, true);
  addWeightBenchAndBarbell(12.8, -9.2, true);

  // === 5. CABLE CROSSOVER TOWER & LAT PULLDOWN / LEG PRESS MACHINES (Center-East Wing) ===
  function addCableMachine(x, z) {
    const cg = new THREE.Group();
    cg.position.set(x, 0, z);
    // Twin vertical weight stack towers + arched bridge beam + guide rods
    [-1.65, 1.65].forEach((tx) => {
      const upright = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.45, 0.14), steelMat);
      upright.position.set(tx, 1.225, 0);
      const stack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.15, 0.24), leatherMat);
      stack.position.set(tx * 0.88, 0.65, -0.2);
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.2, 8), chromeMat);
      rail.position.set(tx * 0.88, 1.2, -0.2);
      cg.add(upright, stack, rail);
    });
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.14, 0.16), orangeMat);
    topBeam.position.set(0, 2.42, 0);
    cg.add(topBeam);
    group.add(cg);
    collisionManager.addCenteredBox(x, 1.2, z, 3.6, 2.4, 0.8, G, 'Cable Crossover Machine');
  }
  addCableMachine(11.0, -2.5);
  addCableMachine(17.5, -2.5);

  // Leg Press Machine at Far North-East
  addBox(1.5, 0.6, 2.1, 18.2, 0.3, -10.5, steelMat, true, 'Leg Press Machine');
  const lpPlate = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 0.12), orangeMat);
  lpPlate.position.set(18.2, 1.2, -10.0);
  lpPlate.rotation.x = 0.55;
  group.add(lpPlate);

  // South Main Entrance Door & Exit Trigger
  const exitGate = createDoubleDoorGate({ width: 4.2, height: 3.2, style: 'glass-brass' });
  exitGate.position.set(0, 0, D / 2 - 0.15);
  group.add(exitGate);

  const exitPad = new THREE.Mesh(
    new THREE.RingGeometry(1.0, 1.35, 24),
    new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide })
  );
  exitPad.rotation.x = -Math.PI / 2;
  exitPad.position.set(0, 0.04, D / 2 - 1.8);
  group.add(exitPad);

  return {
    group,
    spawnPoint: new THREE.Vector3(0, 0, D / 2 - 4.0),
    spawnYaw: Math.PI,
    bounds: { minX: -W / 2 + 0.8, maxX: W / 2 - 0.8, minZ: -D / 2 + 0.8, maxZ: D / 2 - 0.8 },
    cameraBounds: { minX: -W / 2 + 0.6, maxX: W / 2 - 0.6, minY: 0.6, maxY: H - 0.5, minZ: -D / 2 + 0.6, maxZ: D / 2 - 0.6 },
    exitTrigger: {
      id: 'vit-gym-exit',
      position: new THREE.Vector3(0, 0, D / 2 - 1.8),
      radius: 2.5,
      label: 'Exit VIT University Gymnasium',
      action: 'exit-interior',
    },
    liftTriggers: [],
    update() {},
  };
}
