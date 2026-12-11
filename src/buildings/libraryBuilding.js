import * as THREE from 'three';
import {
  createBarkTexture,
  createBrickPaverTexture,
  createGraniteTexture,
  createLeafBumpTexture,
  createLeafCanopyTexture,
  createSignTexture,
} from '../core/textures.js';
import { createDoubleDoorGate } from '../core/doors.js';
import { createDetailedWindowBatch } from '../core/architectureHelpers.js';

/**
 * Builds VIT Vellore's Periyar EVR Central Library (to the right/East of Dr. M.G.R Block)
 * and its signature front landscaped garden with sunken reflecting pool.
 */
export function buildLibraryBuilding(collisionManager) {
  const group = new THREE.Group();
  group.name = 'PeriyarLibraryExterior';

  const lx = 92;
  const lz = -48;

  const stoneTex = createGraniteTexture(3, 3);
  const wallMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    color: 0xe6e3dc,
    roughness: 0.85,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x15232e,
    roughness: 0.15,
    metalness: 0.72,
  });

  // 1. Main Stepped Library Volume (3-story + ground = ~15.2m tall)
  const centerBody = new THREE.Mesh(new THREE.BoxGeometry(20, 15.2, 24), wallMat);
  centerBody.position.set(lx, 7.6, lz);
  centerBody.castShadow = true;
  centerBody.receiveShadow = true;
  group.add(centerBody);
  collisionManager.addObject(centerBody, 'exterior', 'Library Main Body');

  // Stepped side wings (matching the cross/octagonal OSM footprint)
  [-13.5, 13.5].forEach((dx) => {
    const sideBay = new THREE.Mesh(new THREE.BoxGeometry(7, 14.4, 18), wallMat);
    sideBay.position.set(lx + dx, 7.2, lz - 1.5);
    sideBay.castShadow = true;
    sideBay.receiveShadow = true;
    group.add(sideBay);
    collisionManager.addObject(sideBay, 'exterior', 'Library Side Wing');

    // Outer dark glass corner bay
    const cornerGlass = new THREE.Mesh(new THREE.BoxGeometry(4.2, 13.4, 0.3), glassMat);
    cornerGlass.position.set(lx + dx * 1.15, 6.8, lz + 7.55);
    group.add(cornerGlass);
  });

  // 3 Wide Horizontal 3D Framed Curtain-Wall Bands on Central Facade + Side Wing Vertical Recessed Slits
  const libWinSpecs = [];
  [-13.5, 13.5].forEach((dx) => {
    for (let fl = 0; fl < 4; fl++) {
      const fy = 2.0 + fl * 3.4;
      [-0.85, 0, 0.85].forEach((sx) => {
        libWinSpecs.push({ x: lx + (dx > 0 ? 11.4 : -11.4) + sx, y: fy, z: lz + 7.51, ry: 0, w: 0.65, h: 1.85 });
      });
    }
  });
  [4.8, 8.4, 12.0].forEach((wy) => {
    [-6.0, 0, 6.0].forEach((wxOff) => {
      libWinSpecs.push({ x: lx + wxOff, y: wy, z: lz + 12.01, ry: 0, w: 5.4, h: 2.65 });
      libWinSpecs.push({ x: lx + wxOff, y: wy, z: lz - 12.01, ry: Math.PI, w: 5.4, h: 2.4 });
    });
  });
  createDetailedWindowBatch(group, libWinSpecs, 0xd4c3a4);

  // Ground floor entrance glass & framed automatic entrance doors
  const lobbyGlass = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.2, 0.3), glassMat);
  lobbyGlass.position.set(lx, 1.6, lz + 12.02);
  group.add(lobbyGlass);

  const libDoorGate = createDoubleDoorGate({ width: 4.6, height: 3.3, style: 'glass-silver' });
  libDoorGate.position.set(lx, 0, lz + 12.18);
  group.add(libDoorGate);

  [-8.5, 8.5].forEach((wx) => {
    const lowWall = new THREE.Mesh(new THREE.BoxGeometry(7.5, 2.3, 0.6), wallMat);
    lowWall.position.set(lx + wx, 1.15, lz + 12.8);
    lowWall.castShadow = true;
    group.add(lowWall);
    collisionManager.addObject(lowWall, 'exterior', 'Library Entry Wall');
  });

  // Cantilevered Entrance Canopy ("PERIYAR EVR CENTRAL LIBRARY")
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(14.5, 1.15, 5.4), wallMat);
  canopy.position.set(lx, 3.9, lz + 14.4);
  canopy.castShadow = true;
  group.add(canopy);

  [-5.2, 5.2].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.6, 0.65), wallMat);
    pillar.position.set(lx + px, 1.8, lz + 16.4);
    pillar.castShadow = true;
    group.add(pillar);
    collisionManager.addObject(pillar, 'exterior', 'Library Canopy Pillar');
  });

  const libSignTex = createSignTexture('PERIYAR EVR CENTRAL LIBRARY', {
    width: 896,
    height: 128,
    bgColor: '#e2dfd7',
    textColor: '#232629',
    font: 'bold 46px Georgia, serif',
  });
  const libSign = new THREE.Mesh(
    new THREE.PlaneGeometry(12.2, 1.0),
    new THREE.MeshBasicMaterial({ map: libSignTex })
  );
  libSign.position.set(lx, 3.9, lz + 17.13);
  group.add(libSign);

  // Glowing Entrance Pad
  const pad = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.5, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(lx, 0.04, lz + 15.0);
  group.add(pad);

  // Side Entry Walkway from the East edge of the road (x = 68 -> Library portico)
  const sideWalkway = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 5.2),
    new THREE.MeshStandardMaterial({ map: stoneTex, color: 0xd9d6ce, roughness: 0.82 })
  );
  sideWalkway.rotation.x = -Math.PI / 2;
  sideWalkway.position.set(78, 0.026, lz + 15.0);
  sideWalkway.receiveShadow = true;
  group.add(sideWalkway);

  // Decorative Stone Planter Pillars flanking the Library side entry off the road (x = 69.2)
  [-3.2, 3.2].forEach((dz) => {
    const planter = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.1, 1.2), wallMat);
    planter.position.set(69.2, 0.55, lz + 15.0 + dz);
    planter.castShadow = true;
    const bush = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.65, 2),
      new THREE.MeshStandardMaterial({
        map: createLeafCanopyTexture('#3e8232'),
        bumpMap: createLeafBumpTexture(),
        bumpScale: 0.12,
        roughness: 0.85,
      })
    );
    bush.position.set(69.2, 1.35, lz + 15.0 + dz);
    group.add(planter, bush);
    collisionManager.addCenteredBox(69.2, 0.6, lz + 15.0 + dz, 1.2, 1.2, 1.2, 'exterior', 'Library Planter');
  });

  // 2. Beautiful Front Landscaped Garden with Sunken Reflecting Pool
  _buildLibraryGarden(group, collisionManager, lx, lz + 25.5);

  const entranceTrigger = {
    id: 'library-entrance',
    position: new THREE.Vector3(lx, 0, lz + 15.0),
    radius: 2.8,
    label: 'Enter Periyar EVR Central Library',
    action: 'enter-interior',
    targetInterior: 'library',
    returnSpawn: new THREE.Vector3(lx, 0, lz + 19.5),
  };

  return {
    group,
    entranceTrigger,
    exteriorSpawn: new THREE.Vector3(lx, 0, lz + 19.5),
    landmark: {
      name: 'EV Periyar Library',
      x: lx,
      z: lz,
      w: 34,
      d: 26,
      color: '#d8d4cb',
    },
    gardenLandmark: {
      name: 'Library Garden',
      x: lx,
      z: lz + 26,
      w: 36,
      d: 14,
      color: '#468c3a',
    },
  };
}

function _buildLibraryGarden(group, collisionManager, gx, gz) {
  const brickTex = createBrickPaverTexture(8, 4);
  const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.85 });
  const lawnMat = new THREE.MeshStandardMaterial({ color: 0x459238, roughness: 0.9 });
  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x2f6e27, roughness: 0.85 });
  const poolRimMat = new THREE.MeshStandardMaterial({ color: 0xe8e5dc, roughness: 0.6 });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x2a88a8,
    roughness: 0.12,
    metalness: 0.35,
  });

  // Red-brick garden surround walkway
  const brickBase = new THREE.Mesh(new THREE.PlaneGeometry(38, 15), brickMat);
  brickBase.rotation.x = -Math.PI / 2;
  brickBase.position.set(gx, 0.02, gz);
  brickBase.receiveShadow = true;
  group.add(brickBase);

  // Lush inner grass lawn
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(32, 11.5), lawnMat);
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(gx, 0.03, gz);
  lawn.receiveShadow = true;
  group.add(lawn);

  // Sunken Reflecting Fountain Pool
  const poolRim = new THREE.Mesh(new THREE.BoxGeometry(14, 0.35, 6.8), poolRimMat);
  poolRim.position.set(gx + 3, 0.17, gz);
  poolRim.receiveShadow = true;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(12.8, 5.6), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(gx + 3, 0.36, gz);
  group.add(poolRim, water);
  collisionManager.addCenteredBox(gx + 3, 0.3, gz, 14, 0.6, 6.8, 'exterior', 'Library Fountain Pool');

  // Trimmed hedges & ornamental topiary shrubs
  [[-12, -4.5], [-12, 4.5], [14, -4.5], [14, 4.5]].forEach(([dx, dz]) => {
    const hedge = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.75, 1.1), hedgeMat);
    hedge.position.set(gx + dx, 0.375, gz + dz);
    hedge.castShadow = true;
    group.add(hedge);
    collisionManager.addObject(hedge, 'exterior', 'Garden Hedge');
  });

  [-7.5, 12.5].forEach((dx) => {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.2, 1.6, 10),
      new THREE.MeshStandardMaterial({ map: createBarkTexture('#6b4b32'), roughness: 0.88 })
    );
    trunk.position.set(gx + dx, 0.8, gz - 4.2);
    const topiary = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.15, 2),
      new THREE.MeshStandardMaterial({
        map: createLeafCanopyTexture('#6ba649'),
        bumpMap: createLeafBumpTexture(),
        bumpScale: 0.12,
        roughness: 0.84,
      })
    );
    topiary.position.set(gx + dx, 2.1, gz - 4.2);
    topiary.castShadow = true;
    group.add(trunk, topiary);
  });
}
