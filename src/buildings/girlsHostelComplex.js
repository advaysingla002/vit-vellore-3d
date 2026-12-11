import * as THREE from 'three';
import {
  createPlasterBumpTexture,
  createRoadLaneTexture,
  createSignTexture,
  createWindowGlassTexture,
} from '../core/textures.js';
import { createDoubleDoorGate } from '../core/doors.js';
import { createDetailedWindowBatch } from '../core/architectureHelpers.js';
import { createMaleSecurityGuard, createFemaleSecurityGuard } from '../core/securityGuards.js';

/**
 * Builds the 12-Floor Luxury Girls Hostel Complex (A Block & B Block) East of
 * Kalpana Chawla Ground / South of King Road (in front of SMV Block),
 * complete with courtyard swimming pools, lady security guards at the entry gate,
 * connecting roads (including Naipaul Avenue), and Gate 3A (VIT Vellore Exit).
 */
export function buildGirlsHostelComplex(collisionManager, waterSystem = null) {
  const group = new THREE.Group();
  group.name = 'GirlsHostelComplex';

  // 1. Connecting Roads around A Block, B Block & Naipaul Avenue (matching OSM map)
  function addRoad(w, len, x, z, eastWest = false) {
    const tex = createRoadLaneTexture(Math.max(1, Math.round(len / 10)));
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86 });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, len), mat);
    mesh.rotation.order = 'YXZ';
    mesh.rotation.x = -Math.PI / 2;
    if (eastWest) mesh.rotation.y = Math.PI / 2;
    mesh.position.set(x, 0.017, z);
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Diagonal entry spur from King Road (in front of SMV) to Hostel North Road
  const spurTex = createRoadLaneTexture(2);
  const spur = new THREE.Mesh(
    new THREE.PlaneGeometry(7.5, 22),
    new THREE.MeshStandardMaterial({ map: spurTex, roughness: 0.86 })
  );
  spur.rotation.order = 'YXZ';
  spur.rotation.x = -Math.PI / 2;
  spur.rotation.y = -0.68;
  spur.position.set(164, 0.017, -6);
  spur.receiveShadow = true;
  group.add(spur);

  // Hostel North Road (z = -2, x: 170..248)
  addRoad(7.0, 78, 209, -2, true);
  // Hostel West Road (x = 176, z: -2..68)
  addRoad(6.5, 72, 176, 33, false);
  // Hostel South Road (z = 68, x: 176..252)
  addRoad(6.5, 78, 214, 68, true);
  // Naipaul Avenue along East side (x = 252, z: -12..74)
  addRoad(7.5, 86, 252, 31, false);

  // 2. Hostel Entry Gate in front of SMV (with Lady Security Guards & Barrier)
  const gateGroup = new THREE.Group();
  gateGroup.position.set(182, 0, -2);

  // Landscaped median island & Green Directional Signboard (from Street View)
  const island = new THREE.Mesh(
    new THREE.BoxGeometry(5.5, 0.25, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x3b8236, roughness: 0.9 })
  );
  island.position.set(-7.5, 0.12, 0);
  gateGroup.add(island);

  const dirSign = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 1.3, 0.12),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['GIRLS HOSTEL', 'A & B BLOCK →'], {
        width: 256, height: 128, bgColor: '#15803d', textColor: '#ffffff', font: 'bold 28px sans-serif', borderColor: '#ffffff',
      }),
    })
  );
  dirSign.position.set(-7.5, 1.8, 0);
  dirSign.rotation.y = -Math.PI / 2;
  gateGroup.add(dirSign);

  // Maroon-roofed Security Booth + Yellow/Black Boom Barrier
  const boothMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
  const boothRoofMat = new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.65 });
  const booth = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.6, 2.2), boothMat);
  booth.position.set(0, 1.3, -4.4);
  const boothRoof = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.22, 2.7), boothRoofMat);
  boothRoof.position.set(0, 2.7, -4.4);
  gateGroup.add(booth, boothRoof);
  collisionManager.addCenteredBox(182, 1.3, -6.4, 2.4, 2.6, 2.2, 'exterior', 'Hostel Security Booth');

  const barPost = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, 1.1, 0.35),
    new THREE.MeshStandardMaterial({ color: 0xfacc15 })
  );
  barPost.position.set(0, 0.55, -2.8);
  const barArm = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.12, 3.6),
    new THREE.MeshStandardMaterial({ color: 0xfacc15 })
  );
  barArm.position.set(0, 1.05, -1.0);
  barArm.rotation.x = 0.28; // slightly raised for entry
  gateGroup.add(barPost, barArm);

  // 2 Lady Security Guards standing at the Girls Hostel Entry Gate
  _addLadyGuard(gateGroup, -1.2, -3.1, -Math.PI / 2);
  _addLadyGuard(gateGroup, -1.2, 3.2, -Math.PI / 2);
  group.add(gateGroup);

  // 3. Luxurious 12-Floor Girls Hostel Buildings: A Block (North) & B Block (South)
  const stuccoBump = createPlasterBumpTexture(8, 8);
  const ivoryMat = new THREE.MeshStandardMaterial({
    color: 0xf5efe6,
    bumpMap: stuccoBump,
    bumpScale: 0.025,
    roughness: 0.66,
  });
  const champagneMat = new THREE.MeshStandardMaterial({ color: 0xd6bfa3, roughness: 0.52 });
  const roseGoldMat = new THREE.MeshStandardMaterial({ color: 0xb47b65, roughness: 0.38, metalness: 0.35 });
  const metalRailMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.3, metalness: 0.75 });
  const acUnitMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.25 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    map: createWindowGlassTexture('#132539'),
    roughness: 0.08,
    metalness: 0.74,
    envMapIntensity: 2.1,
  });
  const balconyGlassMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    roughness: 0.08,
    metalness: 0.2,
    envMapIntensity: 2.1,
    transparent: true,
    opacity: 0.48,
  });

  const numFloors = 12;
  const floorH = 3.8;
  const totalH = numFloors * floorH; // 45.6m tall luxury towers!

  function buildLuxuryWing(x, z, w, d, label) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, totalH, d), ivoryMat);
    body.position.set(x, totalH / 2, z);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);
    collisionManager.addObject(body, 'exterior', label);

    const wingWinSpecs = [];
    // 12 Floors of Champagne Slab Bands, Brushed Metal Balustrades, Glass Balconies & 3D Recessed Windows
    for (let fl = 0; fl < numFloors; fl++) {
      const fy = fl * floorH;
      const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.58, 0.28, d + 0.58), champagneMat);
      band.position.set(x, fy + 0.14, z);
      group.add(band);

      if (fl > 0) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(w + 0.48, 0.92, d + 0.48), balconyGlassMat);
        rail.position.set(x, fy + 0.72, z);
        const topHandrail = new THREE.Mesh(new THREE.BoxGeometry(w + 0.56, 0.07, d + 0.56), metalRailMat);
        topHandrail.position.set(x, fy + 1.18, z);
        group.add(rail, topHandrail);
      }

      const alongX = w > d;
      if (alongX) {
        for (let wx = x - w / 2 + 2.5; wx <= x + w / 2 - 2.5; wx += 4.2) {
          wingWinSpecs.push({ x: wx, y: fy + 2.1, z: z - d / 2 - 0.01, ry: Math.PI, w: 2.2, h: 1.95 });
          wingWinSpecs.push({ x: wx, y: fy + 2.1, z: z + d / 2 + 0.01, ry: 0, w: 2.2, h: 1.95 });

          if (fl > 0 && fl % 2 === 1 && Math.round(wx) % 2 === 0) {
            const ac = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.45, 0.28), acUnitMat);
            ac.position.set(wx + 1.25, fy + 0.58, z - d / 2 - 0.16);
            group.add(ac);
          }
        }
      } else {
        for (let wz = z - d / 2 + 2.5; wz <= z + d / 2 - 2.5; wz += 4.2) {
          wingWinSpecs.push({ x: x - w / 2 - 0.01, y: fy + 2.1, z: wz, ry: -Math.PI / 2, w: 2.2, h: 1.95 });
          wingWinSpecs.push({ x: x + w / 2 + 0.01, y: fy + 2.1, z: wz, ry: Math.PI / 2, w: 2.2, h: 1.95 });
        }
      }
    }
    createDetailedWindowBatch(group, wingWinSpecs, 0xb47b65);

    // Rooftop Rose-Gold Penthouse Crown
    const crown = new THREE.Mesh(new THREE.BoxGeometry(w + 0.9, 0.85, d + 0.9), roseGoldMat);
    crown.position.set(x, totalH + 0.42, z);
    group.add(crown);
  }

  // A Block (North Complex: x: 184..242, z: 4..32)
  buildLuxuryWing(213, 7, 56, 6.5, 'Girls Hostel A Block');   // North wing
  buildLuxuryWing(187, 18, 6.5, 22, 'Girls Hostel A Block');  // West wing
  buildLuxuryWing(239, 18, 6.5, 22, 'Girls Hostel A Block');  // East wing
  buildLuxuryWing(213, 30, 56, 6.5, 'Girls Hostel A Block');  // Shared Central Spine

  // B Block (South Complex: x: 184..242, z: 32..62)
  buildLuxuryWing(187, 46, 6.5, 28, 'Girls Hostel B Block');  // West wing
  buildLuxuryWing(239, 46, 6.5, 28, 'Girls Hostel B Block');  // East wing
  buildLuxuryWing(213, 59, 56, 6.5, 'Girls Hostel B Block');  // South wing

  // A Block & B Block Signboards (clear of balcony glass, full unclipped width)
  const aSign = new THREE.Mesh(
    new THREE.PlaneGeometry(12.2, 1.5),
    new THREE.MeshBasicMaterial({
      map: createSignTexture('GIRLS HOSTEL — A BLOCK (12 FLOORS)', {
        width: 680, height: 80, bgColor: '#881337', textColor: '#fef08a', font: 'bold 25px Georgia, serif',
      }),
    })
  );
  aSign.rotation.y = Math.PI;
  aSign.position.set(213, 5.2, 3.32);
  group.add(aSign);

  const bSign = new THREE.Mesh(
    new THREE.PlaneGeometry(12.2, 1.5),
    new THREE.MeshBasicMaterial({
      map: createSignTexture('GIRLS HOSTEL — B BLOCK (12 FLOORS)', {
        width: 680, height: 80, bgColor: '#881337', textColor: '#fef08a', font: 'bold 25px Georgia, serif',
      }),
    })
  );
  bSign.position.set(213, 5.2, 62.68);
  group.add(bSign);

  // Luxury Lobby Entrance Door, Face Scanners & 2 Female Security Guards on A Block North Facade
  const lobbyDoor = createDoubleDoorGate({ width: 5.0, height: 3.4, style: 'glass-brass' });
  lobbyDoor.position.set(213, 0, 3.7);
  group.add(lobbyDoor);

  _addLadyGuard(group, 209.4, 2.4, Math.PI);
  _addLadyGuard(group, 216.6, 2.4, Math.PI);
  _addFaceScanner(group, 210.4, 3.1, Math.PI);
  _addFaceScanner(group, 215.6, 3.1, Math.PI);

  const hostelPad = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.5, 24),
    new THREE.MeshBasicMaterial({ color: 0xf43f5e, side: THREE.DoubleSide })
  );
  hostelPad.rotation.x = -Math.PI / 2;
  hostelPad.position.set(213, 0.04, 1.8);
  group.add(hostelPad);

  // Courtyard Swimming Pools (matching OSM cyan rectangles with dynamic water shader!)
  _addCourtyardPool(group, 200, 18, 6.5, 11, waterSystem); // A Block West Pool
  _addCourtyardPool(group, 209, 18, 6.5, 11, waterSystem); // A Block East Pool
  _addCourtyardPool(group, 213, 46, 22, 13, waterSystem);  // B Block Grand Luxury Pool

  // 4. Gate 3A (VIT Vellore Exit Gate at South-East corner: x = 252, z = 70)
  const gate3A = new THREE.Group();
  gate3A.position.set(252, 0, 70);
  const gPillarMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
  const gArchMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.5 });

  [-5.2, 5.2].forEach((px) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.1, 5.2, 1.1), gPillarMat);
    p.position.set(px, 2.6, 0);
    p.castShadow = true;
    gate3A.add(p);
    collisionManager.addCenteredBox(252 + px, 2.6, 70, 1.1, 5.2, 1.1, 'exterior', 'Gate 3A Pillar');
  });
  const arch = new THREE.Mesh(new THREE.BoxGeometry(11.8, 1.4, 1.3), gArchMat);
  arch.position.set(0, 5.4, 0);
  gate3A.add(arch);

  const g3aSign = new THREE.Mesh(
    new THREE.PlaneGeometry(10.2, 1.1),
    new THREE.MeshBasicMaterial({
      map: createSignTexture('GATE 3A — VIT VELLORE EXIT', {
        width: 512, height: 64, bgColor: '#1e3a8a', textColor: '#fef08a', font: 'bold 34px sans-serif',
      }),
    })
  );
  g3aSign.rotation.y = Math.PI;
  g3aSign.position.set(0, 5.4, -0.68);
  const g3aSignFront = g3aSign.clone();
  g3aSignFront.rotation.y = 0;
  g3aSignFront.position.z = 0.68;
  gate3A.add(g3aSign, g3aSignFront);

  // Security Guard Booth, 2 Security Guards & 2 Face Scanner Machines at Gate 3A Exit
  const g3Booth = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.6, 2.2), boothMat);
  g3Booth.position.set(7.4, 1.3, 0);
  const g3Roof = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.22, 2.6), gArchMat);
  g3Roof.position.set(7.4, 2.7, 0);
  gate3A.add(g3Booth, g3Roof);
  collisionManager.addCenteredBox(259.4, 1.3, 70, 2.4, 2.6, 2.2, 'exterior', 'Gate 3A Security Booth');

  _addLadyGuard(gate3A, -4.1, -1.1, Math.PI);
  const maleG3A = createMaleSecurityGuard();
  maleG3A.position.set(4.1, 0, -1.1);
  maleG3A.rotation.y = Math.PI;
  gate3A.add(maleG3A);
  _addFaceScanner(gate3A, -3.4, 0.1, Math.PI);
  _addFaceScanner(gate3A, 3.4, 0.1, Math.PI);

  group.add(gate3A);

  return {
    group,
    hostelTrigger: {
      id: 'girls-hostel-entrance',
      position: new THREE.Vector3(213, 0, 1.8),
      radius: 3.0,
      label: 'Enter Luxury Girls Hostel (A & B Block)',
      action: 'enter-interior',
      targetInterior: 'girlsHostel',
      returnSpawn: new THREE.Vector3(213, 0, -1.2),
    },
    landmarks: [
      { name: 'Girls Hostel A Block', x: 213, z: 18, w: 56, d: 28, color: '#d6bfa3' },
      { name: 'Girls Hostel B Block', x: 213, z: 46, w: 56, d: 28, color: '#c4a484' },
      { name: 'Gate 3A (Exit)', x: 252, z: 70, w: 12, d: 4, color: '#1e3a8a' },
    ],
  };
}

function _addLadyGuard(parent, x, z, yaw) {
  const g = createFemaleSecurityGuard();
  g.position.set(x, 0, z);
  g.rotation.y = yaw;
  parent.add(g);
}

function _addFaceScanner(parent, x, z, yaw) {
  const sc = new THREE.Group();
  sc.position.set(x, 0, z);
  sc.rotation.y = yaw;

  const metal = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.65 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.25, 0.35), metal);
  body.position.y = 0.625;
  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.28, 0.06),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  screen.position.set(0, 1.38, 0.05);
  screen.rotation.x = -0.35;
  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  led.position.set(0, 1.56, 0.05);
  sc.add(body, screen, led);
  parent.add(sc);
}

function _addCourtyardPool(group, x, z, w, d, waterSystem = null) {
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(w + 2.4, 0.16, d + 2.4),
    new THREE.MeshStandardMaterial({ color: 0xd6b88d, roughness: 0.75 })
  );
  deck.position.set(x, 0.08, z);
  const pBounds = { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 };
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d, 16, 12),
    waterSystem
      ? waterSystem.createWaterMaterial({
          shallowColor: 0x38d9f5,
          deepColor: 0x0b7b9e,
          waveAmp: 0.024,
          waveFreq: 1.4,
          isPool: true,
          bounds: pBounds,
        })
      : new THREE.MeshStandardMaterial({ color: 0x2dd4bf, roughness: 0.15, metalness: 0.2 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(x, 0.19, z);
  group.add(deck, water);
}
