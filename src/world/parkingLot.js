import * as THREE from 'three';
import { createAsphaltTexture, createSignTexture } from '../core/textures.js';

function createWheel(radius, width, rimColor = 0xd1d5db) {
  const wheel = new THREE.Group();
  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, width, 16),
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 })
  );
  tire.rotation.z = Math.PI / 2;
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.58, radius * 0.58, width + 0.02, 12),
    new THREE.MeshStandardMaterial({ color: rimColor, roughness: 0.3, metalness: 0.75 })
  );
  rim.rotation.z = Math.PI / 2;
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.2, radius * 0.2, width + 0.04, 8),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8 })
  );
  hub.rotation.z = Math.PI / 2;
  wheel.add(tire, rim, hub);
  return wheel;
}

/**
 * Builds the Campus Vehicle Parking Lot (West of Chandra Avenue) with realistic
 * VIT College Buses, private cars, motorbikes, and scooters — including
 * drivable vehicles that the player can enter with F.
 */
export function buildParkingLot(collisionManager) {
  const group = new THREE.Group();
  group.name = 'CampusParkingLot';

  const px = -90;
  const pz = 14;
  const lotW = 42;
  const lotD = 36;

  // 1. Paved Asphalt Lot & Painted Parking Lines
  const asphaltTex = createAsphaltTexture(6, 6);
  const lotMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(lotW, lotD),
    new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.88 })
  );
  lotMesh.rotation.x = -Math.PI / 2;
  lotMesh.position.set(px, 0.018, pz);
  lotMesh.receiveShadow = true;
  group.add(lotMesh);

  // Concrete perimeter curbs
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xb8bec7, roughness: 0.8 });
  const westCurb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.22, lotD), curbMat);
  westCurb.position.set(px - lotW / 2, 0.11, pz);
  const northCurb = new THREE.Mesh(new THREE.BoxGeometry(lotW, 0.22, 0.5), curbMat);
  northCurb.position.set(px, 0.11, pz - lotD / 2);
  const southCurb = new THREE.Mesh(new THREE.BoxGeometry(lotW, 0.22, 0.5), curbMat);
  southCurb.position.set(px, 0.11, pz + lotD / 2);
  group.add(westCurb, northCurb, southCurb);

  // White painted parking bay lines
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9 });
  for (let i = 0; i <= 3; i++) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 10.5), lineMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(px - 16 + i * 7.5, 0.025, pz - 11.5);
    group.add(line);
  }
  for (let i = 0; i <= 7; i++) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 5.2), lineMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(px - 17.5 + i * 4.2, 0.025, pz + 1.5);
    group.add(line);
  }
  for (let i = 0; i <= 10; i++) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 3.0), lineMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(px - 17.5 + i * 2.2, 0.025, pz + 12.5);
    group.add(line);
  }

  // Blue "P" Parking Signboard at Entrance
  const signPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 3.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x475569 })
  );
  signPost.position.set(px + lotW / 2 - 0.5, 1.6, pz - 6.5);
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 1.3, 1.3),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['P', 'PARKING'], {
        width: 192, height: 192, bgColor: '#1d4ed8', textColor: '#ffffff',
        font: 'bold 42px sans-serif', borderColor: '#ffffff',
      }),
    })
  );
  signBoard.position.set(px + lotW / 2 - 0.5, 3.2, pz - 6.5);
  group.add(signPost, signBoard);

  const drivableSpawns = [];

  // 2. VIT College Buses (North Row — rightmost bus is drivable!)
  const busPositions = [px - 12.2, px - 4.7, px + 2.8];
  busPositions.forEach((bx, idx) => {
    const built = createRealisticVITBus();
    if (idx === 2) {
      drivableSpawns.push({
        type: 'bus',
        name: 'VIT College Bus',
        x: bx,
        z: pz - 11.5,
        ry: 0,
        built,
      });
    } else {
      built.root.position.set(bx, 0, pz - 11.5);
      group.add(built.root);
      collisionManager.addCenteredBox(bx, 1.6, pz - 11.5, 2.7, 3.2, 9.2, 'exterior', 'VIT College Bus');
    }
  });

  // 3. Private Cars (Middle Row — 2 cars are drivable!)
  const carSpecs = [
    { x: px - 15.4, color: 0xdc2626, ry: 0, drivable: true, name: 'Red Sports Sedan' },
    { x: px - 11.2, color: 0xe2e8f0, ry: Math.PI, drivable: false },
    { x: px - 7.0, color: 0x1e3a8a, ry: 0, drivable: false },
    { x: px - 2.8, color: 0x475569, ry: 0, drivable: false },
    { x: px + 1.4, color: 0x0f766e, ry: Math.PI, drivable: false },
    { x: px + 5.6, color: 0x2563eb, ry: 0, drivable: true, name: 'Blue Coupe' },
  ];
  carSpecs.forEach(({ x, color, ry, drivable, name }) => {
    const built = createRealisticCar(color);
    if (drivable) {
      drivableSpawns.push({
        type: 'car',
        name,
        x,
        z: pz + 1.5,
        ry,
        built,
      });
    } else {
      built.root.position.set(x, 0, pz + 1.5);
      built.root.rotation.y = ry;
      group.add(built.root);
      collisionManager.addCenteredBox(x, 0.85, pz + 1.5, 2.0, 1.7, 4.4, 'exterior', 'Parked Car');
    }
  });

  // 4. Motorbikes & Scooters (South Two-Wheeler Zone — 1 motorbike & 1 scooter drivable!)
  const bikeColors = [0x111827, 0xb91c1c, 0x1d4ed8, 0x374151, 0x047857];
  for (let i = 0; i < 5; i++) {
    const bx = px - 16.4 + i * 2.2;
    const built = createRealisticMotorbike(bikeColors[i]);
    if (i === 4) {
      drivableSpawns.push({
        type: 'bike',
        name: 'Sport Motorbike',
        x: bx,
        z: pz + 12.5,
        ry: 0,
        built,
      });
    } else {
      built.root.position.set(bx, 0, pz + 12.5);
      group.add(built.root);
      collisionManager.addCenteredBox(bx, 0.6, pz + 12.5, 0.8, 1.2, 2.1, 'exterior', 'Motorbike');
    }
  }

  const scooterColors = [0xf8fafc, 0x38bdf8, 0xfbbf24, 0xf43f5e, 0x94a3b8];
  for (let i = 0; i < 5; i++) {
    const sx = px - 5.4 + i * 2.2;
    const built = createRealisticScooter(scooterColors[i]);
    if (i === 4) {
      drivableSpawns.push({
        type: 'scooter',
        name: 'Campus Scooter',
        x: sx,
        z: pz + 12.5,
        ry: 0,
        built,
      });
    } else {
      built.root.position.set(sx, 0, pz + 12.5);
      group.add(built.root);
      collisionManager.addCenteredBox(sx, 0.55, pz + 12.5, 0.75, 1.1, 1.85, 'exterior', 'Scooter');
    }
  }

  return {
    group,
    drivableSpawns,
    landmark: {
      name: 'Parking (P)',
      x: px,
      z: pz,
      w: lotW,
      d: lotD,
      color: '#525c6a',
    },
  };
}

export function createRealisticVITBus() {
  const root = new THREE.Group();
  const tiltGroup = new THREE.Group();
  root.add(tiltGroup);

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.1 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.45 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x132232, roughness: 0.12, metalness: 0.75 });
  const bumperMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.65 });
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfff7cc });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  // Main coach body + AC roof unit
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.55, 2.45, 8.8), bodyMat);
  chassis.position.y = 1.62;
  chassis.castShadow = true;
  const acUnit = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.25, 3.8), bodyMat);
  acUnit.position.set(0, 2.95, -0.4);
  tiltGroup.add(chassis, acUnit);

  // Blue & Gold Livery
  const blueStripe = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.48, 8.84), stripeMat);
  blueStripe.position.y = 1.05;
  const goldStripe = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.16, 8.84), yellowMat);
  goldStripe.position.y = 1.38;
  tiltGroup.add(blueStripe, goldStripe);

  // Side windows + pillars + front windshield
  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.92, 7.6), glassMat);
  sideGlass.position.y = 2.15;
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.25, 0.12), glassMat);
  frontGlass.position.set(0, 2.02, 4.41);
  frontGlass.rotation.x = -0.06;
  tiltGroup.add(sideGlass, frontGlass);

  // Front & Rear Bumpers + Headlights + Taillights + Mirrors
  const fBumper = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.34, 0.25), bumperMat);
  fBumper.position.set(0, 0.55, 4.45);
  const rBumper = fBumper.clone();
  rBumper.position.z = -4.45;
  tiltGroup.add(fBumper, rBumper);

  [-0.95, 0.95].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.08), headMat);
    hl.position.set(lx, 0.85, 4.42);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.08), tailMat);
    tl.position.set(lx, 0.95, -4.42);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.12), bumperMat);
    mirror.position.set(lx * 1.45, 2.0, 4.35);
    tiltGroup.add(hl, tl, mirror);
  });

  // Destination Board
  const signTex = createSignTexture('VIT VELLORE', {
    width: 256, height: 64, bgColor: '#1e40af', textColor: '#ffffff', font: 'bold 34px sans-serif',
  });
  const frontSign = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.38), new THREE.MeshBasicMaterial({ map: signTex }));
  frontSign.position.set(0, 2.75, 4.42);
  tiltGroup.add(frontSign);

  // Wheels (front steerable pivots + rear)
  const wheels = [];
  const frontPivots = [];
  [[-1.18, 2.7, true], [1.18, 2.7, true], [-1.18, -2.7, false], [1.18, -2.7, false]].forEach(([wx, wz, isFront]) => {
    const pivot = new THREE.Group();
    pivot.position.set(wx, 0.46, wz);
    const w = createWheel(0.46, 0.32);
    pivot.add(w);
    root.add(pivot);
    wheels.push(w);
    if (isFront) frontPivots.push(pivot);
  });

  return { root, tiltGroup, wheels, frontPivots };
}

export function createRealisticCar(color) {
  const root = new THREE.Group();
  const tiltGroup = new THREE.Group();
  root.add(tiltGroup);

  const paintMat = new THREE.MeshStandardMaterial({ color, roughness: 0.24, metalness: 0.45 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x131d29, roughness: 0.1, metalness: 0.8 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfff8d6 });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  // Lower body + sloped hood + trunk
  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.56, 4.3), paintMat);
  lower.position.y = 0.56;
  lower.castShadow = true;

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.5, 2.05), paintMat);
  cabin.position.set(0, 1.08, -0.2);
  cabin.castShadow = true;

  // Sloped front & rear windshields + side glass
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.48, 0.08), glassMat);
  windshield.position.set(0, 1.06, 0.92);
  windshield.rotation.x = -0.52;

  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.44, 0.08), glassMat);
  rearGlass.position.set(0, 1.05, -1.28);
  rearGlass.rotation.x = 0.55;

  const sideWin = new THREE.Mesh(new THREE.BoxGeometry(1.59, 0.36, 1.75), glassMat);
  sideWin.position.set(0, 1.08, -0.2);

  // Front grille + bumpers + side mirrors
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.08), trimMat);
  grille.position.set(0, 0.5, 2.16);
  const fBumper = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.2, 0.14), trimMat);
  fBumper.position.set(0, 0.34, 2.15);
  const rBumper = fBumper.clone();
  rBumper.position.z = -2.15;

  tiltGroup.add(lower, cabin, windshield, rearGlass, sideWin, grille, fBumper, rBumper);

  [-0.68, 0.68].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.08), headMat);
    hl.position.set(lx, 0.62, 2.15);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.08), tailMat);
    tl.position.set(lx, 0.66, -2.15);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.14), paintMat);
    mirror.position.set(lx * 1.35, 0.92, 0.58);
    tiltGroup.add(hl, tl, mirror);
  });

  const wheels = [];
  const frontPivots = [];
  [[-0.92, 1.32, true], [0.92, 1.32, true], [-0.92, -1.32, false], [0.92, -1.32, false]].forEach(([wx, wz, isFront]) => {
    const pivot = new THREE.Group();
    pivot.position.set(wx, 0.32, wz);
    const w = createWheel(0.32, 0.22);
    pivot.add(w);
    root.add(pivot);
    wheels.push(w);
    if (isFront) frontPivots.push(pivot);
  });

  return { root, tiltGroup, wheels, frontPivots };
}

export function createRealisticMotorbike(color) {
  const root = new THREE.Group();
  const tiltGroup = new THREE.Group();
  root.add(tiltGroup);

  const paintMat = new THREE.MeshStandardMaterial({ color, roughness: 0.32, metalness: 0.35 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.65 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.25, metalness: 0.85 });

  // Engine block + chassis
  const engine = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.36, 0.5), chromeMat);
  engine.position.set(0, 0.48, 0.02);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 1.2), darkMat);
  frame.position.set(0, 0.62, -0.05);

  // Sculpted fuel tank + stepped seat + exhaust
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.56), paintMat);
  tank.position.set(0, 0.84, 0.26);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.68), darkMat);
  seat.position.set(0, 0.78, -0.32);
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.95, 8), chromeMat);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(0.2, 0.35, -0.42);

  // Angled Front Fork, Headlight & Handlebars
  const fork = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.68, 0.1), chromeMat);
  fork.position.set(0, 0.68, 0.58);
  fork.rotation.x = -0.32;
  const headlight = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.12, 10),
    new THREE.MeshBasicMaterial({ color: 0xfff8d6 })
  );
  headlight.rotation.x = Math.PI / 2;
  headlight.position.set(0, 0.92, 0.72);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.06, 0.08), darkMat);
  bar.position.set(0, 1.02, 0.55);

  tiltGroup.add(engine, frame, tank, seat, exhaust, fork, headlight, bar);

  const wheels = [];
  const frontPivots = [];
  [[0.68, true], [-0.66, false]].forEach(([wz, isFront]) => {
    const pivot = new THREE.Group();
    pivot.position.set(0, 0.31, wz);
    const w = createWheel(0.31, 0.13);
    pivot.add(w);
    root.add(pivot);
    wheels.push(w);
    if (isFront) frontPivots.push(pivot);
  });

  return { root, tiltGroup, wheels, frontPivots };
}

export function createRealisticScooter(color) {
  const root = new THREE.Group();
  const tiltGroup = new THREE.Group();
  root.add(tiltGroup);

  const paintMat = new THREE.MeshStandardMaterial({ color, roughness: 0.35 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.75 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.8 });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.85), darkMat);
  deck.position.set(0, 0.3, 0);
  const rearBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.72), paintMat);
  rearBody.position.set(0, 0.54, -0.36);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.62), darkMat);
  seat.position.set(0, 0.82, -0.32);
  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.7, 0.24), paintMat);
  apron.position.set(0, 0.64, 0.44);
  apron.rotation.x = -0.15;
  const handlebar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.12), paintMat);
  handlebar.position.set(0, 1.02, 0.42);
  const headlight = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.12, 0.08),
    new THREE.MeshBasicMaterial({ color: 0xfff8d6 })
  );
  headlight.position.set(0, 0.84, 0.56);
  const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.55, 8), chromeMat);
  muffler.rotation.x = Math.PI / 2;
  muffler.position.set(0.24, 0.28, -0.45);

  tiltGroup.add(deck, rearBody, seat, apron, handlebar, headlight, muffler);

  const wheels = [];
  const frontPivots = [];
  [[0.52, true], [-0.5, false]].forEach(([wz, isFront]) => {
    const pivot = new THREE.Group();
    pivot.position.set(0, 0.22, wz);
    const w = createWheel(0.22, 0.12);
    pivot.add(w);
    root.add(pivot);
    wheels.push(w);
    if (isFront) frontPivots.push(pivot);
  });

  return { root, tiltGroup, wheels, frontPivots };
}
