import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  createAsphaltNormalTexture,
  createAsphaltTexture,
  createContactShadowTexture,
  createSignTexture,
} from '../core/textures.js';
import { VEHICLE_CATALOG } from '../vehicles/vehicleCatalog.js';
import {
  createDetailedCarArchetype,
  createUtilityCartEV,
  createVITYellowBus,
} from '../vehicles/vehicleModels.js';

function addVehicleShadow(parent, w, d) {
  const ao = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  ao.rotation.x = -Math.PI / 2;
  ao.position.y = 0.015;
  parent.add(ao);
}

function createWheel(radius, width, rimColor = 0xd1d5db, isMotorcycle = false) {
  const wheel = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.78 });
  const rimMat = new THREE.MeshStandardMaterial({ color: rimColor, roughness: 0.2, metalness: 0.88 });
  const rotorMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.9 });
  const darkHubMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.75 });

  // Rounded tire tread + curved sidewalls
  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.94, radius * 0.94, width * 0.92, 24),
    tireMat
  );
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;

  const sidewall = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.79, Math.min(width * 0.44, radius * 0.22), 10, 24),
    tireMat
  );
  sidewall.rotation.y = Math.PI / 2;

  // Outer alloy rim barrel + 5 sculpted spokes (no solid disk cylinders)
  const outerRim = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.61, radius * 0.055, 8, 24),
    rimMat
  );
  outerRim.rotation.y = Math.PI / 2;

  const spokeGeo = new THREE.BoxGeometry(width * 0.72, radius * 0.56, radius * 0.075);
  for (let i = 0; i < 5; i++) {
    const spoke = new THREE.Mesh(spokeGeo, rimMat);
    const angle = (i / 5) * Math.PI * 2;
    spoke.position.set(0, Math.cos(angle) * radius * 0.3, Math.sin(angle) * radius * 0.3);
    spoke.rotation.x = angle;
    wheel.add(spoke);
  }

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.19, radius * 0.19, width + 0.03, 14),
    darkHubMat
  );
  hub.rotation.z = Math.PI / 2;

  // Drilled stainless brake disc rotor on left side
  const rotor = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.46, radius * 0.46, 0.018, 18),
    rotorMat
  );
  rotor.rotation.z = Math.PI / 2;
  rotor.position.x = isMotorcycle ? width * 0.45 : -width * 0.32;

  wheel.add(tire, sidewall, outerRim, hub, rotor);
  return wheel;
}

/**
 * Builds the Campus Vehicle Parking Lot (West of Chandra Avenue) with realistic
 * VIT College Buses, cars, AAA motorcycles, and scooters.
 */
export function buildParkingLot(collisionManager) {
  const group = new THREE.Group();
  group.name = 'CampusParkingLot';

  const px = -90;
  const pz = 14;
  const lotW = 42;
  const lotD = 36;

  const asphaltTex = createAsphaltTexture(6, 6);
  const lotMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(lotW, lotD),
    new THREE.MeshStandardMaterial({
      map: asphaltTex,
      normalMap: createAsphaltNormalTexture(6, 6),
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: 0.88,
    })
  );
  lotMesh.rotation.x = -Math.PI / 2;
  lotMesh.position.set(px, 0.018, pz);
  lotMesh.receiveShadow = true;
  group.add(lotMesh);

  const curbMat = new THREE.MeshStandardMaterial({ color: 0xb8bec7, roughness: 0.8 });
  const westCurb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.22, lotD), curbMat);
  westCurb.position.set(px - lotW / 2, 0.11, pz);
  const northCurb = new THREE.Mesh(new THREE.BoxGeometry(lotW, 0.22, 0.5), curbMat);
  northCurb.position.set(px, 0.11, pz - lotD / 2);
  const southCurb = new THREE.Mesh(new THREE.BoxGeometry(lotW, 0.22, 0.5), curbMat);
  southCurb.position.set(px, 0.11, pz + lotD / 2);
  group.add(westCurb, northCurb, southCurb);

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

  const signPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 3.2, 10),
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6 })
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

  const busNumbers = ['VIT-06', 'VIT-07', 'VIT-05'];
  const busPositions = [px - 12.2, px - 4.7, px + 2.8];
  busPositions.forEach((bx, idx) => {
    const built = createVITYellowBus({
      fleetNo: busNumbers[idx],
      routeText: idx === 2 ? 'PLAYER DRIVE • CAMPUS SHUTTLE' : 'MAIN GATE • TT • HOSTELS',
    });
    if (idx === 2) {
      drivableSpawns.push({
        type: 'bus',
        archetype: 'bus',
        name: 'VIT Yellow Campus Bus',
        x: bx,
        z: pz - 11.5,
        ry: 0,
        built,
      });
    } else {
      built.root.position.set(bx, 0, pz - 11.5);
      group.add(built.root);
      collisionManager.addCenteredBox(bx, 1.55, pz - 11.5, 2.75, 3.1, 9.5, 'exterior', 'VIT Yellow Bus');
    }
  });

  // Showcase Row: 7 Distinct Supercars, Hypercar, GT3 Coupe, EV, SUV, Classic GT & Sedan + Hatch + Utility EV
  const parkingLineup = [
    { archetype: 'supercar_italian', color: VEHICLE_CATALOG.supercar_italian.colors[0].hex },
    { archetype: 'racing_coupe', color: VEHICLE_CATALOG.racing_coupe.colors[0].hex },
    { archetype: 'hypercar', color: VEHICLE_CATALOG.hypercar.colors[1].hex },
    { archetype: 'luxury_ev', color: VEHICLE_CATALOG.luxury_ev.colors[1].hex },
    { archetype: 'premium_suv', color: VEHICLE_CATALOG.premium_suv.colors[0].hex },
    { archetype: 'classic_sports', color: VEHICLE_CATALOG.classic_sports.colors[0].hex },
    { archetype: 'sports_sedan', color: VEHICLE_CATALOG.sports_sedan.colors[0].hex },
  ];
  parkingLineup.forEach((item, i) => {
    const cx = px - 15.4 + i * 4.2;
    const p = VEHICLE_CATALOG[item.archetype];
    const built = createDetailedCarArchetype(item.archetype, item.color);
    drivableSpawns.push({
      type: item.archetype,
      archetype: item.archetype,
      name: p.name,
      x: cx,
      z: pz + 1.5,
      ry: 0,
      built,
    });
  });

  // 8th Car Archetype: Spark RS Modern Hatchback in East Wing of Car Row
  drivableSpawns.push({
    type: 'modern_hatch',
    archetype: 'modern_hatch',
    name: VEHICLE_CATALOG.modern_hatch.name,
    x: px + 14.2,
    z: pz + 1.5,
    ry: 0,
    built: createDetailedCarArchetype('modern_hatch', VEHICLE_CATALOG.modern_hatch.colors[0].hex),
  });

  // Campus Utility Patrol EV cleanly parked at East End of Two-Wheeler Row
  drivableSpawns.push({
    type: 'utility',
    archetype: 'utility',
    name: VEHICLE_CATALOG.utility.name,
    x: px + 14.5,
    z: pz + 11.8,
    ry: 0,
    built: createUtilityCartEV(VEHICLE_CATALOG.utility.colors[0].hex),
  });

  const bikeColors = [0xdc2626, 0x0ea5e9, 0x16a34a, 0x111827, 0xf97316];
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
  addVehicleShadow(root, 3.6, 9.6);

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.25,
    metalness: 0.15,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
  });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.42 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0c1926,
    roughness: 0.04,
    metalness: 0.75,
    clearcoat: 1.0,
    envMapIntensity: 2.35,
  });
  const bumperMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.65 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfff7cc, emissive: 0xfef08a, emissiveIntensity: 0.8 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xef4444, emissiveIntensity: 0.7 });

  const chassis = new THREE.Mesh(new RoundedBoxGeometry(2.55, 2.45, 8.8, 3, 0.16), bodyMat);
  chassis.position.y = 1.62;
  chassis.castShadow = true;
  const acUnit = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.26, 3.8, 2, 0.08), bodyMat);
  acUnit.position.set(0, 2.95, -0.4);
  tiltGroup.add(chassis, acUnit);

  const blueStripe = new THREE.Mesh(new THREE.BoxGeometry(2.57, 0.46, 8.76), stripeMat);
  blueStripe.position.y = 1.05;
  const goldStripe = new THREE.Mesh(new THREE.BoxGeometry(2.57, 0.16, 8.76), yellowMat);
  goldStripe.position.y = 1.38;
  tiltGroup.add(blueStripe, goldStripe);

  const sideGlass = new THREE.Mesh(new RoundedBoxGeometry(2.58, 0.92, 7.6, 2, 0.04), glassMat);
  sideGlass.position.y = 2.15;
  const frontGlass = new THREE.Mesh(new RoundedBoxGeometry(2.3, 1.25, 0.14, 2, 0.04), glassMat);
  frontGlass.position.set(0, 2.02, 4.38);
  frontGlass.rotation.x = -0.06;
  tiltGroup.add(sideGlass, frontGlass);

  const frontBumper = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.36, 0.22, 2, 0.06), bumperMat);
  frontBumper.position.set(0, 0.56, 4.38);
  const rearBumper = frontBumper.clone();
  rearBumper.position.z = -4.38;
  tiltGroup.add(frontBumper, rearBumper);

  const brakeLights = [];
  [-0.95, 0.95].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.08), headMat);
    hl.position.set(lx, 0.85, 4.41);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.08), tailMat.clone());
    tl.position.set(lx, 0.9, -4.41);
    brakeLights.push(tl);
    tiltGroup.add(hl, tl);
  });
  tiltGroup.userData.brakeLights = brakeLights;

  const wheels = [];
  const frontPivots = [];
  [[-1.24, 2.8, true], [1.24, 2.8, true], [-1.24, -2.8, false], [1.24, -2.8, false]].forEach(([wx, wz, isFront]) => {
    const pivot = new THREE.Group();
    pivot.position.set(wx, 0.46, wz);
    const w = createWheel(0.46, 0.3, 0xe2e8f0);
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
  addVehicleShadow(root, 2.4, 4.9);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.14,
    metalness: 0.58,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 2.35,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1622,
    roughness: 0.04,
    metalness: 0.72,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.5,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.18 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfff8d6, emissive: 0xfef08a, emissiveIntensity: 0.85 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, emissive: 0xef4444, emissiveIntensity: 0.65 });

  // Sculpted beveled lower chassis + curved greenhouse cabin
  const lower = new THREE.Mesh(new RoundedBoxGeometry(1.88, 0.58, 4.3, 4, 0.14), paintMat);
  lower.position.y = 0.56;
  lower.castShadow = true;

  const cabin = new THREE.Mesh(new RoundedBoxGeometry(1.56, 0.52, 2.08, 4, 0.16), paintMat);
  cabin.position.set(0, 1.06, -0.2);
  cabin.castShadow = true;

  const windshield = new THREE.Mesh(new RoundedBoxGeometry(1.48, 0.48, 0.08, 2, 0.02), glassMat);
  windshield.position.set(0, 1.04, 0.92);
  windshield.rotation.x = -0.54;

  const rearGlass = new THREE.Mesh(new RoundedBoxGeometry(1.46, 0.44, 0.08, 2, 0.02), glassMat);
  rearGlass.position.set(0, 1.03, -1.28);
  rearGlass.rotation.x = 0.56;

  const sideWin = new THREE.Mesh(new RoundedBoxGeometry(1.59, 0.36, 1.72, 2, 0.04), glassMat);
  sideWin.position.set(0, 1.06, -0.2);

  const grille = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.24, 0.08, 2, 0.03), chromeMat);
  grille.position.set(0, 0.5, 2.15);
  const fBumper = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.22, 0.16, 2, 0.05), trimMat);
  fBumper.position.set(0, 0.34, 2.14);
  const rBumper = fBumper.clone();
  rBumper.position.z = -2.14;
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.2, 10), chromeMat);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(-0.56, 0.26, -2.18);

  tiltGroup.add(lower, cabin, windshield, rearGlass, sideWin, grille, fBumper, rBumper, exhaust);

  const brakeLights = [];
  [-0.68, 0.68].forEach((lx) => {
    const hl = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.15, 0.08, 2, 0.03), headMat);
    hl.position.set(lx, 0.62, 2.14);
    const tl = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.15, 0.08, 2, 0.03), tailMat.clone());
    tl.position.set(lx, 0.66, -2.14);
    brakeLights.push(tl);
    const mirror = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.11, 0.14, 2, 0.03), paintMat);
    mirror.position.set(lx * 1.35, 0.92, 0.58);
    tiltGroup.add(hl, tl, mirror);
  });
  tiltGroup.userData.brakeLights = brakeLights;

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

/**
 * Builds an AAA realistic Street/Sport Motorcycle (zero boxy primitives):
 * tubular trellis chassis, curved sculpted fuel tank, ribbed engine & curved
 * chrome exhaust header + muffler, USD forks, arched mudguard fenders, mirrors,
 * stepped saddle, coiled monoshock, 5-spoke wheels with brake rotors, & LED optics.
 */
export function createRealisticMotorbike(color) {
  const root = new THREE.Group();
  const tiltGroup = new THREE.Group();
  root.add(tiltGroup);
  addVehicleShadow(root, 1.15, 2.35);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.14,
    metalness: 0.6,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 2.3,
  });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x181e27, roughness: 0.35, metalness: 0.72 });
  const engineMat = new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.45, metalness: 0.65 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.14, metalness: 0.94 });
  const goldForkMat = new THREE.MeshStandardMaterial({ color: 0xd4a438, roughness: 0.22, metalness: 0.85 });
  const seatLeatherMat = new THREE.MeshStandardMaterial({ color: 0x1a1d24, roughness: 0.78 });
  const lensGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 0.95,
    roughness: 0.08,
    clearcoat: 1.0,
  });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, emissive: 0xef4444, emissiveIntensity: 0.7 });
  const shockRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.4 });

  // 1. Ribbed Engine Block & Brushed Crankcase
  const engineCore = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.34, 0.42, 3, 0.06), engineMat);
  engineCore.position.set(0, 0.46, 0.04);
  engineCore.castShadow = true;
  const clutchCover = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.32, 16), chromeMat);
  clutchCover.rotation.z = Math.PI / 2;
  clutchCover.position.set(0, 0.38, -0.02);
  tiltGroup.add(engineCore, clutchCover);

  // 2. Tubular Trellis Frame Struts + Swingarm + Rear Monoshock Coil Spring
  const trussSpecs = [
    [-0.1, 0.66, 0.1, 0.45, 0.1, 0.025, 0.62],
    [0.1, 0.66, 0.1, 0.45, -0.1, 0.025, 0.62],
    [-0.1, 0.56, 0.0, -0.5, 0.08, 0.024, 0.58],
    [0.1, 0.56, 0.0, -0.5, -0.08, 0.024, 0.58],
    [-0.1, 0.36, -0.35, 1.38, 0.0, 0.03, 0.66], // left swingarm
    [0.1, 0.36, -0.35, 1.38, 0.0, 0.03, 0.66],  // right swingarm
  ];
  trussSpecs.forEach(([x, y, z, rx, rz, r, len]) => {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), frameMat);
    tube.position.set(x, y, z);
    tube.rotation.set(rx, 0, rz);
    tiltGroup.add(tube);
  });

  // Rear Coil-Over Shock Absorber
  const shockShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.28, 8), chromeMat);
  shockShaft.position.set(0, 0.52, -0.26);
  shockShaft.rotation.x = 0.55;
  tiltGroup.add(shockShaft);
  for (let i = 0; i < 4; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.008, 6, 14), shockRedMat);
    coil.rotation.x = Math.PI / 2 + 0.55;
    coil.position.set(0, 0.46 + i * 0.035, -0.3 + i * 0.025);
    tiltGroup.add(coil);
  }

  // 3. Sculpted Curved Metallic Fuel Tank + Shrouds + Filler Cap + Tail Fairing
  const tankGeo = new RoundedBoxGeometry(0.36, 0.24, 0.54, 4, 0.09);
  const tank = new THREE.Mesh(tankGeo, paintMat);
  tank.position.set(0, 0.86, 0.2);
  tank.rotation.x = 0.14;
  tank.castShadow = true;

  const tankCap = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.044, 0.018, 12), chromeMat);
  tankCap.position.set(0, 0.985, 0.24);
  tankCap.rotation.x = 0.14;

  // Radiator Side Shrouds
  [-0.17, 0.17].forEach((sx) => {
    const shroud = new THREE.Mesh(new RoundedBoxGeometry(0.045, 0.2, 0.28, 2, 0.02), paintMat);
    shroud.position.set(sx, 0.72, 0.34);
    shroud.rotation.set(0.28, sx > 0 ? -0.15 : 0.15, 0);
    tiltGroup.add(shroud);
  });

  // Contoured Dual-Level Leather Seat + Sleek Rear Tail Section
  const riderSeat = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.11, 0.4, 3, 0.045), seatLeatherMat);
  riderSeat.position.set(0, 0.77, -0.18);
  const pillionSeat = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.1, 0.3, 3, 0.04), seatLeatherMat);
  pillionSeat.position.set(0, 0.85, -0.49);
  pillionSeat.rotation.x = 0.12;
  const tailCowl = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.12, 0.34, 3, 0.04), paintMat);
  tailCowl.position.set(0, 0.82, -0.58);
  tailCowl.rotation.x = 0.16;

  // Rear Fender Hugger & Tail/Brake Light + Plate
  const rearFender = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.15, 16, 1, true, Math.PI * 0.15, Math.PI * 0.45),
    frameMat
  );
  rearFender.rotation.z = Math.PI / 2;
  rearFender.position.set(0, 0.32, -0.66);
  rearFender.material.side = THREE.DoubleSide;

  const tailLamp = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.045, 0.05, 2, 0.015), tailMat.clone());
  tailLamp.position.set(0, 0.83, -0.76);
  const rearPlateBracket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.016), chromeMat);
  rearPlateBracket.position.set(0, 0.72, -0.78);
  rearPlateBracket.rotation.x = 0.45;
  tiltGroup.userData.brakeLights = [tailLamp];

  // Curved Chrome Exhaust Header Pipe (TubeGeometry) & Tapered Sports Muffler
  const exhaustCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.08, 0.56, 0.24),
    new THREE.Vector3(0.16, 0.34, 0.18),
    new THREE.Vector3(0.18, 0.24, -0.12),
    new THREE.Vector3(0.18, 0.28, -0.35),
  ]);
  const headerPipe = new THREE.Mesh(new THREE.TubeGeometry(exhaustCurve, 18, 0.026, 10, false), chromeMat);
  const mufflerCan = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.044, 0.44, 14), chromeMat);
  mufflerCan.rotation.x = Math.PI / 2 - 0.22;
  mufflerCan.position.set(0.19, 0.36, -0.55);
  const mufflerTip = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.036, 0.07, 14), frameMat);
  mufflerTip.rotation.x = Math.PI / 2 - 0.22;
  mufflerTip.position.set(0.19, 0.41, -0.77);

  tiltGroup.add(tank, tankCap, riderSeat, pillionSeat, tailCowl, rearFender, tailLamp, rearPlateBracket, headerPipe, mufflerCan, mufflerTip);

  // 4. Turning Front Assembly (USD Forks + Arched Fender + Projector Headlight + Mirrors + Handlebar)
  const frontSteeringPivot = new THREE.Group();
  frontSteeringPivot.position.set(0, 0.72, 0.54);
  tiltGroup.add(frontSteeringPivot);

  // Twin Inverted Telescopic Fork Tubes
  [-0.085, 0.085].forEach((fx) => {
    const outerTube = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 10), goldForkMat);
    outerTube.position.set(fx, 0.08, 0.02);
    outerTube.rotation.x = -0.36;
    const innerStanchion = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.38, 10), chromeMat);
    innerStanchion.position.set(fx, -0.18, 0.11);
    innerStanchion.rotation.x = -0.36;
    frontSteeringPivot.add(outerTube, innerStanchion);
  });

  // Sculpted Front Fender Hugging Front Tire
  const frontFender = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.35, 0.145, 16, 1, true, -Math.PI * 0.22, Math.PI * 0.44),
    paintMat
  );
  frontFender.rotation.z = Math.PI / 2;
  frontFender.rotation.y = Math.PI / 2;
  frontFender.position.set(0, -0.39, 0.14);
  frontFender.material.side = THREE.DoubleSide;
  frontSteeringPivot.add(frontFender);

  // Round LED Projector Headlight Housing + Digital Instrument Gauge
  const headBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.088, 0.11, 16), frameMat);
  headBezel.rotation.x = Math.PI / 2;
  headBezel.position.set(0, 0.19, 0.16);
  const headLens = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.02, 16), lensGlassMat);
  headLens.rotation.x = Math.PI / 2;
  headLens.position.set(0, 0.19, 0.21);
  const dashScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.065, 0.025),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x0ea5e9, emissiveIntensity: 0.7 })
  );
  dashScreen.position.set(0, 0.28, 0.09);
  dashScreen.rotation.x = -0.6;
  frontSteeringPivot.add(headBezel, headLens, dashScreen);

  // Tapered Handlebar, Rubber Grips, Brake/Clutch Levers & Twin Chrome Stalk Mirrors
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.72, 10), frameMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 0.31, -0.02);
  frontSteeringPivot.add(bar);
  [-0.31, 0.31].forEach((gx) => {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.13, 10), seatLeatherMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(gx, 0.31, -0.02);
    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.012, 0.018), chromeMat);
    lever.position.set(gx * 0.85, 0.3, 0.03);
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 6), chromeMat);
    stalk.position.set(gx * 0.72, 0.38, 0.0);
    stalk.rotation.z = gx > 0 ? -0.35 : 0.35;
    const mirror = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.065, 0.02, 2, 0.01), frameMat);
    mirror.position.set(gx * 0.85, 0.46, 0.0);
    frontSteeringPivot.add(grip, lever, stalk, mirror);
  });

  // Wheels + Brake Calipers
  const wheels = [];
  const frontPivots = [frontSteeringPivot];
  const caliperMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.35, metalness: 0.5 });

  [[0.68, true], [-0.66, false]].forEach(([wz, isFront]) => {
    const pivot = new THREE.Group();
    pivot.position.set(0, 0.31, wz);
    const w = createWheel(0.31, 0.135, 0xd1d5db, true);
    pivot.add(w);
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.09, 0.065), caliperMat);
    caliper.position.set(0.05, 0.14, -0.1);
    pivot.add(caliper);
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
  addVehicleShadow(root, 0.95, 1.95);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.18,
    metalness: 0.38,
    clearcoat: 0.9,
    clearcoatRoughness: 0.06,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.7 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.88, roughness: 0.2 });

  const deck = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.11, 0.82, 2, 0.03), darkMat);
  deck.position.set(0, 0.28, 0);
  const rearBody = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.42, 0.72, 3, 0.12), paintMat);
  rearBody.position.set(0, 0.54, -0.36);
  rearBody.castShadow = true;
  const seat = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.13, 0.62, 3, 0.05), darkMat);
  seat.position.set(0, 0.81, -0.32);
  const apron = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.72, 0.22, 3, 0.08), paintMat);
  apron.position.set(0, 0.64, 0.44);
  apron.rotation.x = -0.16;
  const handlebar = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.075, 0.12, 2, 0.03), paintMat);
  handlebar.position.set(0, 1.02, 0.42);
  const headlight = new THREE.Mesh(
    new RoundedBoxGeometry(0.18, 0.11, 0.06, 2, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xfff8d6, emissive: 0xfef08a, emissiveIntensity: 0.85 })
  );
  headlight.position.set(0, 0.84, 0.55);
  const tailLight = new THREE.Mesh(
    new RoundedBoxGeometry(0.18, 0.08, 0.04, 2, 0.015),
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, emissive: 0xef4444, emissiveIntensity: 0.65 })
  );
  tailLight.position.set(0, 0.64, -0.73);
  tiltGroup.userData.brakeLights = [tailLight];

  const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.55, 10), chromeMat);
  muffler.rotation.x = Math.PI / 2;
  muffler.position.set(0.24, 0.28, -0.45);

  [-0.22, 0.22].forEach((mx) => {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 6), chromeMat);
    stalk.position.set(mx, 1.1, 0.42);
    const m = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.055, 0.02, 2, 0.01), darkMat);
    m.position.set(mx * 1.15, 1.18, 0.42);
    tiltGroup.add(stalk, m);
  });

  tiltGroup.add(deck, rearBody, seat, apron, handlebar, headlight, tailLight, muffler);

  const wheels = [];
  const frontPivots = [];
  [[0.52, true], [-0.52, false]].forEach(([wz, isFront]) => {
    const pivot = new THREE.Group();
    pivot.position.set(0, 0.22, wz);
    const w = createWheel(0.22, 0.11, 0xe2e8f0, true);
    pivot.add(w);
    root.add(pivot);
    wheels.push(w);
    if (isFront) frontPivots.push(pivot);
  });

  return { root, tiltGroup, wheels, frontPivots };
}
