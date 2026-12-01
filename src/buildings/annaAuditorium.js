import * as THREE from 'three';
import { createBrickPaverTexture, createSignTexture } from '../core/textures.js';
import { createDoubleDoorGate } from '../core/doors.js';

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
