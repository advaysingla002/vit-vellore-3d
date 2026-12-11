import * as THREE from 'three';
import { createBrickPaverTexture, createSignTexture } from '../core/textures.js';
import { createDoubleDoorGate } from '../core/doors.js';
import { createDetailedWindowBatch } from '../core/architectureHelpers.js';

/**
 * Builds the massive Anna Auditorium (+ CS Hall annex) behind Dr. M.G.R Block
 * across Fleming Road, with the main entrance gates on the East side facing
 * the Fleming Road Roundabout.
 */
export function buildAnnaAuditorium(collisionManager) {
  const group = new THREE.Group();
  group.name = 'AnnaAuditoriumExterior';

  const ax = -16;
  const az = -126;
  const width = 46;
  const height = 12.2;
  const depth = 50;

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xeae2ce, roughness: 0.8 });
  const fasciaMat = new THREE.MeshStandardMaterial({ color: 0xf1ece0, roughness: 0.72 });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.65 });
  const stepMat = new THREE.MeshStandardMaterial({ color: 0xc2c6cc, roughness: 0.75 });

  // 1. Massive Main Auditorium Volume
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), wallMat);
  mainBody.position.set(ax, height / 2, az);
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  group.add(mainBody);
  collisionManager.addObject(mainBody, 'exterior', 'Anna Auditorium');

  // Rear CS Hall Annex (North end)
  const csHall = new THREE.Mesh(new THREE.BoxGeometry(width, 10.2, 14), wallMat);
  csHall.position.set(ax, 5.1, az - depth / 2 - 7);
  csHall.castShadow = true;
  group.add(csHall);
  collisionManager.addObject(csHall, 'exterior', 'CS Hall');

  // 2. East-Side Entrance Facade (facing Fleming Road Roundabout)
  const eastX = ax + width / 2;

  // Overhanging Roof Fascia on East Entrance Facade
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.2, depth + 1.4), fasciaMat);
  fascia.position.set(eastX + 1.4, height - 0.6, az);
  fascia.castShadow = true;
  group.add(fascia);

  // "ANNA AUDITORIUM" Signboard on East Fascia
  const signTex = createSignTexture(['ANNA AUDITORIUM', 'அண்ணா அரங்கம்'], {
    width: 768,
    height: 128,
    bgColor: '#f1ece0',
    textColor: '#1f2937',
    font: 'bold 44px Georgia, serif',
  });
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 1.8),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  sign.rotation.y = Math.PI / 2;
  sign.position.set(eastX + 3.22, height - 0.6, az);
  group.add(sign);

  // Vertical Pilasters along East Entrance Facade
  for (let p = -6; p <= 6; p++) {
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.7, height - 1.5, 0.65), fasciaMat);
    pilaster.position.set(eastX + 0.35, (height - 1.5) / 2, az + p * 3.6);
    pilaster.castShadow = true;
    group.add(pilaster);
  }

  // Architectural Cornices, Pilasters, Recessed Acoustic Glass Panels & Potted Flowers on South, West & North walls
  const panelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.3 });
  [4.2, 8.4, height - 0.3].forEach((cy) => {
    const band = new THREE.Mesh(new THREE.BoxGeometry(width + 0.6, 0.32, depth + 0.6), fasciaMat);
    band.position.set(ax, cy, az);
    group.add(band);
  });
  [4.2, 9.9].forEach((cy) => {
    const csBand = new THREE.Mesh(new THREE.BoxGeometry(width + 0.6, 0.3, 14.5), fasciaMat);
    csBand.position.set(ax, cy, az - depth / 2 - 7);
    group.add(csBand);
  });

  // South & North (CS Hall) pilasters + 3D recessed glazed acoustic bays
  const annaWins = [];
  for (let x = ax - width / 2 + 3.5; x <= ax + width / 2 - 3.5; x += 6.5) {
    const pilS = new THREE.Mesh(new THREE.BoxGeometry(0.75, height, 0.45), fasciaMat);
    pilS.position.set(x, height / 2, az + depth / 2 + 0.18);
    const pilN = new THREE.Mesh(new THREE.BoxGeometry(0.75, 10.2, 0.45), fasciaMat);
    pilN.position.set(x, 5.1, az - depth / 2 - 14.18);
    group.add(pilS, pilN);
    if (x + 3.25 < ax + width / 2 - 1.8) {
      annaWins.push({ x: x + 3.25, y: 6.2, z: az + depth / 2 + 0.02, ry: 0, w: 3.1, h: 2.2 });
      annaWins.push({ x: x + 3.25, y: 6.2, z: az - depth / 2 - 14.02, ry: Math.PI, w: 3.1, h: 2.0 });
    }
  }
  createDetailedWindowBatch(group, annaWins, 0xf1ece0);

  // West Wall pilasters + recessed panels
  const westX = ax - width / 2;
  for (let z = az - depth / 2 + 3.5; z <= az + depth / 2 - 3.5; z += 7.0) {
    const pilW = new THREE.Mesh(new THREE.BoxGeometry(0.45, height, 0.75), fasciaMat);
    pilW.position.set(westX - 0.18, height / 2, z);
    const panW = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.2, 3.6), panelMat);
    panW.position.set(westX - 0.08, 6.2, z + 3.5);
    group.add(pilW, panW);
  }

  // Potted Flowering Plants around South, West & North outer walls (shared geometries & materials)
  const potMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.85 });
  const flowerMats = [0xef4444, 0xfacc15, 0xec4899, 0xf97316, 0xa855f7].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 })
  );
  const potGeo = new THREE.CylinderGeometry(0.34, 0.25, 0.46, 7);
  const bushGeo = new THREE.DodecahedronGeometry(0.45, 0);
  const bloomGeo = new THREE.DodecahedronGeometry(0.24, 0);
  let pIdx = 0;
  function addFlowerPot(px, pz) {
    const pot = new THREE.Mesh(potGeo, potMat);
    pot.position.set(px, 0.23, pz);
    const bush = new THREE.Mesh(bushGeo, leafMat);
    bush.position.set(px, 0.64, pz);
    const bloom = new THREE.Mesh(bloomGeo, flowerMats[pIdx++ % flowerMats.length]);
    bloom.position.set(px, 0.92, pz);
    group.add(pot, bush, bloom);
  }
  for (let x = ax - width / 2 + 2; x <= ax + width / 2 - 2; x += 6.0) {
    addFlowerPot(x, az + depth / 2 + 0.8);
    addFlowerPot(x, az - depth / 2 - 14.8);
  }
  for (let z = az - depth / 2 - 10; z <= az + depth / 2 - 2; z += 6.5) {
    addFlowerPot(westX - 0.8, z);
  }

  // 3 Double Wooden Side Entrance Doors + Steps along East Facade
  [-15, 0, 15].forEach((dz) => {
    const gate = createDoubleDoorGate({ width: 3.6, height: 3.4, style: 'wood' });
    gate.rotation.y = Math.PI / 2;
    gate.position.set(eastX + 0.14, 0, az + dz);
    const steps = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.4, 4.4), stepMat);
    steps.position.set(eastX + 0.9, 0.2, az + dz);
    group.add(gate, steps);
  });

  // Landscaped East Forecourt: Red-Brick Walkways & Planter Beds
  const brickTex = createBrickPaverTexture(4, 10);
  const plaza = new THREE.Mesh(
    new THREE.PlaneGeometry(14, depth + 4),
    new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.85 })
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(eastX + 7.5, 0.02, az);
  plaza.receiveShadow = true;
  group.add(plaza);

  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x357a2c, roughness: 0.88 });
  [-10, 10].forEach((dz) => {
    const planter = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.7, 9), hedgeMat);
    planter.position.set(eastX + 9.5, 0.35, az + dz);
    planter.castShadow = true;
    group.add(planter);
    collisionManager.addObject(planter, 'exterior', 'Auditorium Hedge');
  });

  // Glowing Entrance Pad at East Center Side Gate
  const pad = new THREE.Mesh(
    new THREE.RingGeometry(1.2, 1.6, 24),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide })
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(eastX + 3.2, 0.04, az);
  group.add(pad);

  const entranceTrigger = {
    id: 'anna-entrance',
    position: new THREE.Vector3(eastX + 3.2, 0, az),
    radius: 3.0,
    label: 'Enter Anna Auditorium (2500 Capacity)',
    action: 'enter-interior',
    targetInterior: 'annaAuditorium',
    returnSpawn: new THREE.Vector3(eastX + 7.0, 0, az),
  };

  return {
    group,
    entranceTrigger,
    exteriorSpawn: new THREE.Vector3(eastX + 7.0, 0, az),
    landmark: {
      name: 'Anna Auditorium',
      x: ax,
      z: az,
      w: width,
      d: depth,
      color: '#d8ceb8',
    },
  };
}
