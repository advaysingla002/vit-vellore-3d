import * as THREE from 'three';
import { createBrickPaverTexture, createSignTexture } from '../core/textures.js';
import { createDoubleDoorGate } from '../core/doors.js';
import { createDetailedWindowBatch } from '../core/architectureHelpers.js';

/**
 * Builds the CDMM Building (Centre for Disaster Mitigation and Management)
 * to the left (West) of Dr. M.G.R Block across Chandra Avenue, North of Parking (P).
 */
export function buildCDMMBuilding(collisionManager) {
  const group = new THREE.Group();
  group.name = 'CDMMBuilding';

  const cx = -92;
  const cz = -30;
  const width = 36;
  const height = 12.6;
  const depth = 11.5;

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe3dfd5, roughness: 0.78 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xcbc4b5, roughness: 0.72 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x182736,
    roughness: 0.18,
    metalness: 0.65,
  });

  // 1. Main 3-Story Building Body
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), wallMat);
  body.position.set(cx, height / 2, cz);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);
  collisionManager.addObject(body, 'exterior', 'CDMM Building');

  // Roof parapet
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(width + 0.6, 0.7, depth + 0.6), trimMat);
  parapet.position.set(cx, height + 0.35, cz);
  group.add(parapet);

  // Rounded corner turret accents on North-West & North-East corners (from OSM footprint)
  [-width / 2 + 1.4, width / 2 - 1.4].forEach((dx) => {
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, height + 0.5, 14), trimMat);
    turret.position.set(cx + dx, (height + 0.5) / 2, cz - depth / 2 + 0.6);
    turret.castShadow = true;
    group.add(turret);
  });

  // 3 Floors of 3D Recessed Architectural Windows (Front & Back)
  const cdmmWins = [];
  [2.4, 6.2, 10.0].forEach((wy, flIdx) => {
    for (let wx = cx - 14.5; wx <= cx + 14.5; wx += 3.2) {
      if (!(flIdx === 0 && Math.abs(wx - cx) < 3.4)) {
        cdmmWins.push({ x: wx, y: wy, z: cz + depth / 2 + 0.01, ry: 0, w: 2.1, h: 1.8 });
      }
      cdmmWins.push({ x: wx, y: wy, z: cz - depth / 2 - 0.01, ry: Math.PI, w: 2.1, h: 1.8 });
    }
  });
  createDetailedWindowBatch(group, cdmmWins, 0xcbc4b5);
  void glassMat;

  // Vertical Pilasters
  for (let p = -5; p <= 5; p++) {
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.45, height, 0.35), trimMat);
    pilaster.position.set(cx + p * 3.2, height / 2, cz + depth / 2 + 0.1);
    group.add(pilaster);
  }

  // Front Entrance Canopy + Double Doors + "CDMM BUILDING" Sign
  const cdmmGate = createDoubleDoorGate({ width: 4.4, height: 3.4, style: 'glass-silver' });
  cdmmGate.position.set(cx, 0, cz + depth / 2 + 0.14);
  group.add(cdmmGate);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.85, 3.6), trimMat);
  canopy.position.set(cx, 3.8, cz + depth / 2 + 1.8);
  canopy.castShadow = true;
  group.add(canopy);

  [-3.8, 3.8].forEach((dx) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 3.5, 8), trimMat);
    col.position.set(cx + dx, 1.75, cz + depth / 2 + 3.1);
    col.castShadow = true;
    group.add(col);
    collisionManager.addObject(col, 'exterior', 'CDMM Canopy Pillar');
  });

  const signTex = createSignTexture('CDMM BUILDING', {
    width: 512,
    height: 96,
    bgColor: '#cbc4b5',
    textColor: '#1f2937',
    font: 'bold 44px Georgia, serif',
  });
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 0.85),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  sign.position.set(cx, 3.82, cz + depth / 2 + 3.62);
  group.add(sign);

  // Red-brick walkway connecting CDMM entrance directly to Chandra Avenue (x = -68)
  const brickTex = createBrickPaverTexture(8, 2);
  const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.85 });
  const walkway = new THREE.Mesh(new THREE.PlaneGeometry(28, 3.8), brickMat);
  walkway.rotation.x = -Math.PI / 2;
  walkway.position.set(-82, 0.024, cz + depth / 2 + 3.5);
  walkway.receiveShadow = true;
  const doorApron = new THREE.Mesh(new THREE.PlaneGeometry(10, 3.8), brickMat);
  doorApron.rotation.x = -Math.PI / 2;
  doorApron.position.set(cx, 0.024, cz + depth / 2 + 1.8);
  doorApron.receiveShadow = true;
  group.add(walkway, doorApron);

  // Green "CAR PARK" & "KING ROAD" Street Signs at Chandra Avenue corner
  _addStreetSign(group, -69.5, -5.5, ['CAR', 'PARK'], '#15803d');
  _addStreetSign(group, -67.0, -7.2, ['KING ROAD'], '#15803d');

  // Interactive CDMM Entrance Pad
  const cdmmPad = new THREE.Mesh(
    new THREE.RingGeometry(1.0, 1.4, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  cdmmPad.rotation.x = -Math.PI / 2;
  cdmmPad.position.set(cx, 0.04, cz + depth / 2 + 2.2);
  group.add(cdmmPad);

  return {
    group,
    cdmmTrigger: {
      id: 'cdmm-enter',
      position: new THREE.Vector3(cx, 0, cz + depth / 2 + 2.2),
      radius: 3.0,
      label: 'Enter CDMM Building (Disaster Research & Labs)',
      action: 'enter-interior',
      targetInterior: 'cdmmBlock',
      returnSpawn: new THREE.Vector3(cx, 0, cz + depth / 2 + 4.8),
    },
    landmark: {
      name: 'CDMM Building',
      x: cx,
      z: cz,
      w: width,
      d: depth,
      color: '#cbc4b5',
    },
  };
}

function _addStreetSign(group, x, z, lines, bgColor) {
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6),
    new THREE.MeshStandardMaterial({ color: 0x1e293b })
  );
  post.position.set(x, 1.2, z);
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.75, 0.08),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(lines, {
        width: 256, height: 128, bgColor, textColor: '#ffffff', font: 'bold 36px sans-serif',
      }),
    })
  );
  board.position.set(x, 2.2, z);
  group.add(post, board);
}
