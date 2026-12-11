import * as THREE from 'three';
import {
  createPlasterBumpTexture,
  createSignTexture,
  createWindowGlassTexture,
} from '../core/textures.js';
import {
  createBasketballCourtTexture,
  createTennisCourtTexture,
  createVolleyballCourtTexture,
} from '../core/sportsTextures.js';
import { addInstancedForest } from './realisticTrees.js';

const HOSTEL_CENTERS = [
  { x: 90, name: 'MH H Block' },
  { x: 195, name: 'MH J Block' },
];
const HOSTEL_Z = -336;

function addInstances(parent, geometry, material, transforms) {
  if (!transforms.length) return;
  const mesh = new THREE.InstancedMesh(geometry, material, transforms.length);
  const dummy = new THREE.Object3D();
  transforms.forEach((transform, index) => {
    dummy.position.set(transform.x, transform.y, transform.z);
    dummy.rotation.set(0, transform.ry || 0, 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
}

function createCourtSign(group, x, z, title, background) {
  const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.38 });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 2.1, 8), postMat);
  post.position.set(x, 1.05, z);
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 0.95),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(title, {
        width: 512,
        height: 112,
        bgColor: background,
        textColor: '#ffffff',
        font: 'bold 28px sans-serif',
      }),
    })
  );
  board.position.set(x, 2.2, z);
  group.add(post, board);
}

/**
 * Builds the exterior-only MH H/J hostel blocks, adjacent outdoor courts and
 * the planted landscape shown north of the railway.
 */
export function buildMensHostelComplex(collisionManager) {
  const group = new THREE.Group();
  group.name = 'MensHostelComplex';

  const plaster = createPlasterBumpTexture(10, 10);
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xe7e1d7,
    bumpMap: plaster,
    bumpScale: 0.022,
    roughness: 0.74,
  });
  const slabMat = new THREE.MeshStandardMaterial({ color: 0xd0c8bc, roughness: 0.76 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x9b624c, roughness: 0.58 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xb9b1a6, roughness: 0.78 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x755b4c, roughness: 0.52 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x20384a,
    map: createWindowGlassTexture('#20384a'),
    roughness: 0.12,
    metalness: 0.46,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.55,
  });
  const balconyMat = new THREE.MeshPhysicalMaterial({
    color: 0xa9c3cf,
    roughness: 0.12,
    metalness: 0.18,
    transparent: true,
    opacity: 0.48,
    clearcoat: 0.8,
  });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.72, roughness: 0.32 });
  const entranceGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x173047,
    roughness: 0.12,
    metalness: 0.38,
    clearcoat: 0.9,
  });

  const wingLength = 51;
  const wingWidth = 13;
  const floors = 7;
  const floorHeight = 3.25;
  const buildingHeight = floors * floorHeight;
  const bodyGeometry = new THREE.BoxGeometry(wingLength, buildingHeight, wingWidth);
  const bandGeometry = new THREE.BoxGeometry(wingLength + 0.48, 0.18, wingWidth + 0.42);
  const windowFrameGeometry = new THREE.BoxGeometry(2.46, 1.92, 0.18);
  const windowGlassGeometry = new THREE.BoxGeometry(2.12, 1.58, 0.085);
  const sillGeometry = new THREE.BoxGeometry(2.62, 0.13, 0.34);
  const balconyGeometry = new THREE.BoxGeometry(3.08, 0.2, 0.96);
  const balconyRailGeometry = new THREE.BoxGeometry(3.08, 0.78, 0.075);
  const balconySideGeometry = new THREE.BoxGeometry(0.075, 0.78, 0.92);
  const handrailGeometry = new THREE.BoxGeometry(3.12, 0.065, 0.09);

  HOSTEL_CENTERS.forEach(({ x, name }) => {
    const block = new THREE.Group();
    block.name = name.replaceAll(' ', '');
    block.position.set(x, 0, HOSTEL_Z);
    group.add(block);

    [-Math.PI / 4, Math.PI / 4].forEach((angle) => {
      const wing = new THREE.Group();
      wing.rotation.y = angle;
      block.add(wing);

      const body = new THREE.Mesh(bodyGeometry, wallMat);
      body.position.y = buildingHeight / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      wing.add(body);

      const bands = [];
      const frames = [];
      const windows = [];
      const sills = [];
      const balconies = [];
      const balconyRails = [];
      const balconySides = [];
      const handrails = [];

      for (let floor = 0; floor < floors; floor++) {
        const floorY = floor * floorHeight;
        bands.push({ x: 0, y: floorY + 0.12, z: 0 });

        for (let wx = -22.5; wx <= 22.5; wx += 4.5) {
          if (Math.abs(wx) < 8.5) continue;
          [-1, 1].forEach((side) => {
            const facadeZ = side * (wingWidth / 2 + 0.035);
            const windowY = floorY + 2.02;
            frames.push({ x: wx, y: windowY, z: facadeZ });
            windows.push({ x: wx, y: windowY, z: side * (wingWidth / 2 + 0.145) });
            sills.push({ x: wx, y: windowY - 0.98, z: side * (wingWidth / 2 + 0.22) });

            if (floor > 0) {
              const balconyZ = side * (wingWidth / 2 + 0.49);
              balconies.push({ x: wx, y: floorY + 0.34, z: balconyZ });
              balconyRails.push({ x: wx, y: floorY + 0.92, z: side * (wingWidth / 2 + 0.98) });
              balconySides.push({ x: wx - 1.5, y: floorY + 0.92, z: balconyZ });
              balconySides.push({ x: wx + 1.5, y: floorY + 0.92, z: balconyZ });
              handrails.push({ x: wx, y: floorY + 1.34, z: side * (wingWidth / 2 + 0.98) });
            }
          });
        }

        [-1, 1].forEach((side) => {
          [-4.5, 0, 4.5].forEach((endZ) => {
            const rotation = side * Math.PI / 2;
            const windowY = floorY + 2.02;
            frames.push({ x: side * (wingLength / 2 + 0.035), y: windowY, z: endZ, ry: rotation });
            windows.push({ x: side * (wingLength / 2 + 0.145), y: windowY, z: endZ, ry: rotation });
            sills.push({ x: side * (wingLength / 2 + 0.22), y: windowY - 0.98, z: endZ, ry: rotation });

            if (floor > 0) {
              const balconyX = side * (wingLength / 2 + 0.49);
              balconyRails.push({
                x: side * (wingLength / 2 + 0.98),
                y: floorY + 0.92,
                z: endZ,
                ry: rotation,
              });
              balconies.push({ x: balconyX, y: floorY + 0.34, z: endZ, ry: rotation });
              balconySides.push({ x: balconyX, y: floorY + 0.92, z: endZ - 1.5, ry: rotation });
              balconySides.push({ x: balconyX, y: floorY + 0.92, z: endZ + 1.5, ry: rotation });
              handrails.push({
                x: side * (wingLength / 2 + 0.98),
                y: floorY + 1.34,
                z: endZ,
                ry: rotation,
              });
            }
          });
        });
      }

      addInstances(wing, bandGeometry, slabMat, bands);
      addInstances(wing, windowFrameGeometry, frameMat, frames);
      addInstances(wing, windowGlassGeometry, glassMat, windows);
      addInstances(wing, sillGeometry, slabMat, sills);
      addInstances(wing, balconyGeometry, slabMat, balconies);
      addInstances(wing, balconyRailGeometry, balconyMat, balconyRails);
      addInstances(wing, balconySideGeometry, balconyMat, balconySides);
      addInstances(wing, handrailGeometry, railMat, handrails);

      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(wingLength + 0.55, 0.32, wingWidth + 0.5),
        roofMat
      );
      roof.position.y = buildingHeight + 0.1;
      wing.add(roof);

      const parapets = [
        { x: 0, y: buildingHeight + 0.76, z: -wingWidth / 2, w: wingLength + 0.5, d: 0.28 },
        { x: 0, y: buildingHeight + 0.76, z: wingWidth / 2, w: wingLength + 0.5, d: 0.28 },
        { x: -wingLength / 2, y: buildingHeight + 0.76, z: 0, w: 0.28, d: wingWidth },
        { x: wingLength / 2, y: buildingHeight + 0.76, z: 0, w: 0.28, d: wingWidth },
      ];
      parapets.forEach(({ x: px, y, z, w, d }) => {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 1.12, d), wallMat);
        wall.position.set(px, y, z);
        wing.add(wall);
      });
    });

    const coreHeight = buildingHeight + 3.2;
    const core = new THREE.Mesh(new THREE.BoxGeometry(15.5, coreHeight, 15.5), wallMat);
    core.position.y = coreHeight / 2;
    core.castShadow = true;
    core.receiveShadow = true;
    block.add(core);

    const coreBandMat = new THREE.MeshStandardMaterial({ color: 0xc3b7a8, roughness: 0.7 });
    for (let floor = 0; floor <= floors; floor++) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(15.9, 0.2, 15.9), coreBandMat);
      band.position.y = floor * floorHeight + 0.1;
      block.add(band);
    }

    const coreWindows = [];
    for (let floor = 0; floor < floors; floor++) {
      const y = floor * floorHeight + 2.0;
      [-1, 1].forEach((side) => {
        coreWindows.push({ x: -4.25, y, z: side * 7.82 });
        coreWindows.push({ x: 0, y, z: side * 7.82 });
        coreWindows.push({ x: 4.25, y, z: side * 7.82 });
      });
    }
    addInstances(block, new THREE.BoxGeometry(2.25, 1.7, 0.08), glassMat, coreWindows);

    const lobby = new THREE.Mesh(new THREE.BoxGeometry(14, 3.35, 6), wallMat);
    lobby.position.set(0, 1.68, 11.6);
    lobby.castShadow = true;
    lobby.receiveShadow = true;
    block.add(lobby);

    const door = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.45, 0.12), entranceGlassMat);
    door.position.set(0, 1.28, 14.66);
    block.add(door);
    [-4.3, 4.3].forEach((dx) => {
      const sideWindow = new THREE.Mesh(new THREE.BoxGeometry(3.3, 2.0, 0.1), glassMat);
      sideWindow.position.set(dx, 1.55, 14.66);
      block.add(sideWindow);
    });

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.48, 4.2), accentMat);
    canopy.position.set(0, 3.55, 13.45);
    block.add(canopy);
    [-6.7, 6.7].forEach((dx) => {
      const column = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.2, 0.32), slabMat);
      column.position.set(dx, 1.6, 14.8);
      block.add(column);
    });

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(7.5, 1.15),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(name.toUpperCase(), {
          width: 768,
          height: 128,
          bgColor: '#7c2d25',
          textColor: '#fff7ed',
          font: 'bold 42px sans-serif',
          borderColor: '#f1d6b7',
        }),
      })
    );
    sign.position.set(0, 4.23, 14.73);
    block.add(sign);

    const lampMat = new THREE.MeshBasicMaterial({ color: 0xffe6a3 });
    [-3.6, 3.6].forEach((dx) => {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.1), lampMat);
      lamp.position.set(dx, 3.16, 14.78);
      block.add(lamp);
    });

    const stairTower = new THREE.Mesh(
      new THREE.BoxGeometry(11.5, 3.0, 11.5),
      new THREE.MeshStandardMaterial({ color: 0xb96c50, roughness: 0.62 })
    );
    stairTower.position.set(0, buildingHeight + 1.7, 0);
    block.add(stairTower);
    collisionManager.addCenteredBox(x, (buildingHeight + 3.2) / 2, HOSTEL_Z, 49, buildingHeight + 3.2, 49, 'exterior', name);

    const entryWalk = new THREE.Mesh(
      new THREE.BoxGeometry(10, 0.08, 13.5),
      new THREE.MeshStandardMaterial({ color: 0xb7b2aa, roughness: 0.86 })
    );
    entryWalk.position.set(x, 0.045, HOSTEL_Z + 21.75);
    entryWalk.receiveShadow = true;
    group.add(entryWalk);

    const pad = new THREE.Mesh(
      new THREE.RingGeometry(1.0, 1.35, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(x, 0.09, HOSTEL_Z + 26.2);
    group.add(pad);
  });

  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const sportsSteel = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.64, roughness: 0.4 });

  function addCourtBase(x, z, width, depth, texture, color = '#d7d0c4') {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(width, 0.16, depth),
      new THREE.MeshStandardMaterial({ map: texture, color, roughness: 0.82 })
    );
    base.position.set(x, 0.08, z);
    base.receiveShadow = true;
    group.add(base);
  }

  function addCourtOutline(x, z, width, depth, lineWidth = 0.16) {
    const y = 0.17;
    [
      [x, y, z - depth / 2, width, lineWidth],
      [x, y, z + depth / 2, width, lineWidth],
    ].forEach(([lx, ly, lz, w, d]) => {
      const line = new THREE.Mesh(new THREE.BoxGeometry(w, 0.025, d), whiteMat);
      line.position.set(lx, ly, lz);
      group.add(line);
    });
    [-1, 1].forEach((side) => {
      const line = new THREE.Mesh(new THREE.BoxGeometry(lineWidth, 0.025, depth), whiteMat);
      line.position.set(x + side * width / 2, y, z);
      group.add(line);
    });
  }

  const volleyball = { x: 15, z: -280, w: 28, d: 20 };
  addCourtBase(volleyball.x, volleyball.z, volleyball.w, volleyball.d, createVolleyballCourtTexture(false));
  addCourtOutline(volleyball.x, volleyball.z, 24, 16);
  [-12.6, 12.6].forEach((dx) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.55, 8), sportsSteel);
    pole.position.set(volleyball.x + dx, 1.35, volleyball.z);
    group.add(pole);
  });
  const net = new THREE.Mesh(
    new THREE.PlaneGeometry(25.2, 1.05),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
  );
  net.position.set(volleyball.x, 1.98, volleyball.z);
  group.add(net);
  createCourtSign(group, volleyball.x, volleyball.z + 12.5, 'VOLLEYBALL COURT', '#9a3412');

  const basketball = { x: 55, z: -280, w: 27, d: 17 };
  addCourtBase(basketball.x, basketball.z, basketball.w, basketball.d, createBasketballCourtTexture(false));
  addCourtOutline(basketball.x, basketball.z, 24, 14);
  [-1, 1].forEach((side) => {
    const hoopZ = basketball.z + side * 7.1;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 3.65, 8), sportsSteel);
    pole.position.set(basketball.x, 1.83, hoopZ);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(1.85, 1.12, 0.09),
      new THREE.MeshPhysicalMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.58, roughness: 0.1 })
    );
    board.position.set(basketball.x, 3.2, hoopZ - side * 0.45);
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.035, 8, 18),
      new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.32, roughness: 0.42 })
    );
    rim.rotation.x = -Math.PI / 2;
    rim.position.set(basketball.x, 2.78, hoopZ - side * 0.9);
    group.add(pole, board, rim);
  });
  createCourtSign(group, basketball.x, basketball.z + 11.5, 'BASKETBALL COURT', '#1d4ed8');

  const gym = { x: 90, z: -280, w: 26, d: 18 };
  const gymBase = new THREE.Mesh(
    new THREE.BoxGeometry(gym.w, 0.16, gym.d),
    new THREE.MeshStandardMaterial({ color: 0x8c7660, roughness: 0.9 })
  );
  gymBase.position.set(gym.x, 0.08, gym.z);
  gymBase.receiveShadow = true;
  group.add(gymBase);
  addCourtOutline(gym.x, gym.z, gym.w - 2, gym.d - 2, 0.12);

  function addGymFrame(x, z, width, height) {
    const legGeometry = new THREE.BoxGeometry(0.13, height, 0.13);
    [-1, 1].forEach((side) => {
      const leg = new THREE.Mesh(legGeometry, sportsSteel);
      leg.position.set(x + side * width / 2, height / 2 + 0.2, z);
      group.add(leg);
    });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(width, 0.13, 0.13), sportsSteel);
    bar.position.set(x, height + 0.2, z);
    group.add(bar);
  }
  addGymFrame(gym.x - 7, gym.z - 4.6, 4.2, 2.6);
  addGymFrame(gym.x + 7, gym.z - 4.6, 4.2, 2.1);
  addGymFrame(gym.x - 7, gym.z + 4.7, 3.2, 1.1);
  const bench = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.18, 1.1), accentMat);
  bench.position.set(gym.x + 6, 0.75, gym.z + 4.5);
  bench.rotation.x = -0.15;
  group.add(bench);
  createCourtSign(group, gym.x, gym.z + 10.5, 'OPEN GYM', '#166534');

  const tennis = { x: 190, z: -280, w: 36, d: 22 };
  addCourtBase(tennis.x, tennis.z, tennis.w, tennis.d, createTennisCourtTexture(false));
  addCourtOutline(tennis.x, tennis.z, 34, 20, 0.14);
  const tennisNet = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 0.85),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.8, side: THREE.DoubleSide })
  );
  tennisNet.position.set(tennis.x, 1.0, tennis.z);
  group.add(tennisNet);

  const fenceHeight = 2.6;
  const fenceMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.68,
    roughness: 0.42,
    transparent: true,
    opacity: 0.58,
  });
  const fenceSides = [
    { x: tennis.x - tennis.w / 2, z: tennis.z, w: 0.12, d: tennis.d, posts: 8 },
    { x: tennis.x + tennis.w / 2, z: tennis.z, w: 0.12, d: tennis.d, posts: 8 },
    { x: tennis.x, z: tennis.z - tennis.d / 2, w: tennis.w, d: 0.12, posts: 12 },
    { x: tennis.x, z: tennis.z + tennis.d / 2, w: tennis.w, d: 0.12, posts: 12 },
  ];
  fenceSides.forEach(({ x: fx, z: fz, w, d, posts }) => {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(w, fenceHeight, d), fenceMat);
    panel.position.set(fx, fenceHeight / 2, fz);
    group.add(panel);
    for (let i = 0; i <= posts; i++) {
      const t = i / posts - 0.5;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, fenceHeight + 0.12, 0.1), sportsSteel);
      post.position.set(fx + t * (w > d ? w : 0), fenceHeight / 2, fz + t * (d >= w ? d : 0));
      group.add(post);
    }
  });
  createCourtSign(group, tennis.x, tennis.z + 13.5, 'TENNIS COURT', '#166534');

  const treeSpots = [];
  function addTree(x, z, index) {
    const varieties = ['oak', 'elm', 'poplar'];
    treeSpots.push({
      x,
      z,
      scale: 1.02 + (index % 3) * 0.08,
      type: varieties[index % varieties.length],
      foliageKey: index % 4 === 0 ? 'lush' : 'rich',
    });
  }

  let treeIndex = 0;
  for (let x = 52; x <= 232; x += 15) {
    if (Math.abs(x - 130) < 10) continue;
    addTree(x, -362, treeIndex++);
  }
  [-354, -340, -326].forEach((z) => {
    addTree(47, z, treeIndex++);
    addTree(240, z, treeIndex++);
  });
  [-355, -339, -323].forEach((z) => {
    addTree(119, z, treeIndex++);
    addTree(141, z, treeIndex++);
  });
  [52, 72, 112, 166, 218, 238].forEach((x) => addTree(x, -311, treeIndex++));
  [-292, -278, -264].forEach((z) => {
    addTree(-51, z, treeIndex++);
    addTree(245, z, treeIndex++);
  });
  for (let x = -46; x <= 236; x += 18) {
    if (Math.abs(x - 130) < 12 || Math.abs(x - 274) < 12) continue;
    addTree(x, -262, treeIndex++);
  }

  addInstancedForest(group, collisionManager, treeSpots, { addCollider: true, label: 'MH H/J Landscape Tree' });

  return {
    group,
    triggers: HOSTEL_CENTERS.map(({ x, name }) => ({
      id: `${name === 'MH H Block' ? 'mhHBlock' : 'mhJBlock'}-enter`,
      position: new THREE.Vector3(x, 0, HOSTEL_Z + 26.2),
      radius: 3.4,
      label: `Enter ${name} (Mess & 2/3/4/6-Bed Rooms)`,
      action: 'enter-interior',
      targetInterior: name === 'MH H Block' ? 'mhHBlock' : 'mhJBlock',
      returnSpawn: new THREE.Vector3(x, 0, HOSTEL_Z + 28.5),
    })),
    landmarks: [
      { name: 'MH H Block', x: HOSTEL_CENTERS[0].x, z: HOSTEL_Z, w: 49, d: 49, color: '#c6b8a6' },
      { name: 'MH J Block', x: HOSTEL_CENTERS[1].x, z: HOSTEL_Z, w: 49, d: 49, color: '#c6b8a6' },
      { name: 'Volleyball Court', x: volleyball.x, z: volleyball.z, w: volleyball.w, d: volleyball.d, color: '#ba805b' },
      { name: 'Basketball Court', x: basketball.x, z: basketball.z, w: basketball.w, d: basketball.d, color: '#426484' },
      { name: 'Open Gym', x: gym.x, z: gym.z, w: gym.w, d: gym.d, color: '#588c54' },
      { name: 'Tennis Court', x: tennis.x, z: tennis.z, w: tennis.w, d: tennis.d, color: '#34834c' },
    ],
  };
}
