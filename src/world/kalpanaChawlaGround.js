import * as THREE from 'three';
import {
  createBrickNormalTexture,
  createBrickPaverTexture,
  createDirtGritNormalTexture,
  createDirtGritTexture,
  createGrassNormalTexture,
  createGrassTexture,
  createLeafCanopyTexture,
  createSignTexture,
} from '../core/textures.js';
import { addInstancedForest } from './realisticTrees.js';
import { addInstancedGrassField } from './campusEnvironment.js';
import { createSeatedPerson } from '../core/realisticCharacters.js';

/**
 * Builds Kalpana Chawla Ground (South of King Road, East of Main Gate Fountain):
 * a large landscaped park with walkways, trees, colorful flower beds,
 * park benches, and a functioning animated central water fountain.
 */
export function buildKalpanaChawlaGround(collisionManager, waterSystem = null) {
  const group = new THREE.Group();
  group.name = 'KalpanaChawlaGround';

  const gx = 104;
  const gz = 24;
  const w = 128;
  const d = 52;

  // 1. Lush Park Lawn (RGB Normal Map relief) & Red-Brick / Earthen Grit Trails
  const grassTex = createGrassTexture(22);
  const grassNorm = createGrassNormalTexture(22);
  const lawn = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshStandardMaterial({
      map: grassTex,
      normalMap: grassNorm,
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughness: 0.9,
    })
  );
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(gx, 0.02, gz);
  lawn.receiveShadow = true;
  group.add(lawn);

  const dirtVergeMat = new THREE.MeshStandardMaterial({
    map: createDirtGritTexture(16, 2),
    normalMap: createDirtGritNormalTexture(16, 2),
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.94,
  });
  [[gx, gz - d / 2 + 1.4, w - 2, 2.2], [gx, gz + d / 2 - 1.4, w - 2, 2.2]].forEach(([dx, dz, dw, dd]) => {
    const dStrip = new THREE.Mesh(new THREE.PlaneGeometry(dw, dd), dirtVergeMat);
    dStrip.rotation.x = -Math.PI / 2;
    dStrip.position.set(dx, 0.024, dz);
    dStrip.receiveShadow = true;
    group.add(dStrip);
  });

  const brickTex = createBrickPaverTexture(14, 3);
  const pathMat = new THREE.MeshStandardMaterial({
    map: brickTex,
    normalMap: createBrickNormalTexture(14, 3),
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.85,
  });

  // Cross walkways & central circular plaza around fountain
  const pathEW = new THREE.Mesh(new THREE.PlaneGeometry(w - 4, 3.8), pathMat);
  pathEW.rotation.x = -Math.PI / 2;
  pathEW.position.set(gx, 0.028, gz);
  const pathNS = new THREE.Mesh(new THREE.PlaneGeometry(3.8, d - 2), pathMat);
  pathNS.rotation.x = -Math.PI / 2;
  pathNS.position.set(gx, 0.03, gz);
  const centerPlaza = new THREE.Mesh(new THREE.CircleGeometry(8.2, 32), pathMat);
  centerPlaza.rotation.x = -Math.PI / 2;
  centerPlaza.position.set(gx, 0.032, gz);
  group.add(pathEW, pathNS, centerPlaza);

  // Park Entrance Signboard facing King Road
  const signPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.1, 2.8, 8),
    new THREE.MeshStandardMaterial({ color: 0x334155 })
  );
  signPost.position.set(gx - 4, 1.4, gz - d / 2 + 1.5);
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 1.3, 0.18),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['KALPANA CHAWLA', 'GROUND'], {
        width: 448, height: 112, bgColor: '#15803d', textColor: '#fef08a',
        font: 'bold 34px Georgia, serif', borderColor: '#ffffff',
      }),
    })
  );
  signBoard.position.set(gx - 4, 2.6, gz - d / 2 + 1.5);
  signBoard.rotation.y = Math.PI;
  group.add(signPost, signBoard);

  // 2. Animated Water Fountain in the Center
  const fountainUpdater = _buildParkFountain(group, collisionManager, gx, gz, waterSystem);
  const grassWindUniform = addInstancedGrassField(group, [
    { xMin: gx - 61, xMax: gx - 2.6, zMin: gz - 22, zMax: gz - 10, count: 2000 },
    { xMin: gx + 2.6, xMax: gx + 61, zMin: gz - 22, zMax: gz - 10, count: 2000 },
    { xMin: gx - 61, xMax: gx - 2.6, zMin: gz + 10, zMax: gz + 22, count: 2000 },
    { xMin: gx + 2.6, xMax: gx + 61, zMin: gz + 10, zMax: gz + 22, count: 2000 },
  ], 0.036, 98231);

  // 3. Organic Multi-Branch Park Trees
  const treeCoords = [
    [gx - 48, gz - 16], [gx - 30, gz - 14], [gx - 14, gz - 18], [gx + 14, gz - 18],
    [gx + 32, gz - 14], [gx + 48, gz - 16],
    [gx - 46, gz + 15], [gx - 26, gz + 16], [gx - 12, gz + 12], [gx + 14, gz + 14],
    [gx + 34, gz + 16], [gx + 50, gz + 14],
  ];
  const kcSpots = treeCoords.map(([tx, tz], i) => ({
    x: tx,
    z: tz,
    scale: 0.9 + (i % 3) * 0.14,
    type: i % 3 === 0 ? 'elm' : i % 3 === 1 ? 'oak' : 'willow',
    barkKey: i % 2 === 0 ? 'brown' : 'dark',
    foliageKey: i % 2 === 0 ? 'rich' : 'mid',
    rotY: i * 1.1,
  }));
  addInstancedForest(group, collisionManager, kcSpots, { addCollider: true, label: 'Park Tree' });
  const dummy = new THREE.Object3D();

  // 4. Colorful Flower Beds (around Fountain & along Walkways)
  const flowerColors = [0xef4444, 0xfacc15, 0xec4899, 0xf97316, 0xa855f7];
  const flowerSpecs = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    flowerSpecs.push({ x: gx + Math.cos(a) * 6.8, z: gz + Math.sin(a) * 6.8, col: flowerColors[i % flowerColors.length] });
  }
  for (let dx = -44; dx <= 44; dx += 11) {
    if (Math.abs(dx) < 10) continue;
    flowerSpecs.push({ x: gx + dx, z: gz - 3.2, col: flowerColors[Math.abs(dx) % flowerColors.length] });
    flowerSpecs.push({ x: gx + dx, z: gz + 3.2, col: flowerColors[Math.abs(dx + 2) % flowerColors.length] });
  }

  const bushInst = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.55, 1),
    new THREE.MeshStandardMaterial({ map: createLeafCanopyTexture('#2e7d32'), roughness: 0.88 }),
    flowerSpecs.length
  );
  const bloomInst = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.28, 1),
    new THREE.MeshStandardMaterial({ roughness: 0.55 }),
    flowerSpecs.length
  );
  const cTmp = new THREE.Color();
  flowerSpecs.forEach((f, i) => {
    dummy.position.set(f.x, 0.25, f.z);
    dummy.scale.set(1.2, 0.7, 1.2);
    dummy.updateMatrix();
    bushInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(f.x, 0.55, f.z);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bloomInst.setMatrixAt(i, dummy.matrix);
    bloomInst.setColorAt(i, cTmp.setHex(f.col));
  });
  group.add(bushInst, bloomInst);

  // 5. Park Benches
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8a5832, roughness: 0.75 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
  const benchSpecs = [
    { x: gx - 24, z: gz - 2.6, ry: 0, sitter: { girl: true, v: 2, rx: -0.35 } },
    { x: gx + 24, z: gz - 2.6, ry: 0, sitter: null },
    { x: gx - 24, z: gz + 2.6, ry: Math.PI, sitter: null },
    { x: gx + 24, z: gz + 2.6, ry: Math.PI, sitter: { girl: false, v: 5, rx: 0.3 } },
    { x: gx - 6.8, z: gz, ry: Math.PI / 2, sitter: null },
    { x: gx + 6.8, z: gz, ry: -Math.PI / 2, sitter: null },
  ];
  benchSpecs.forEach(({ x, z, ry, sitter }) => {
    const bench = new THREE.Group();
    bench.position.set(x, 0, z);
    bench.rotation.y = ry;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 0.6), woodMat);
    seat.position.y = 0.48;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.5, 0.08), woodMat);
    back.position.set(0, 0.76, -0.26);
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.54), legMat);
    legL.position.set(-0.9, 0.24, 0);
    const legR = legL.clone();
    legR.position.x = 0.9;
    bench.add(seat, back, legL, legR);
    if (sitter) {
      const npc = createSeatedPerson(sitter.girl, sitter.v, { pose: 'talking' });
      npc.position.set(sitter.rx, 0.47, 0.04);
      bench.add(npc);
    }
    group.add(bench);
    collisionManager.addObject(bench, 'exterior', 'Park Bench');
  });

  // 6. Wooden Perimeter Fence (single entry opening on North side at x: 100.5..107.5, z = -2)
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.85 });
  const xMin = gx - w / 2; // 40
  const xMax = gx + w / 2; // 168
  const zMin = gz - d / 2; // -2
  const zMax = gz + d / 2; // 50
  const gateMinX = gx - 3.5; // 100.5
  const gateMaxX = gx + 3.5; // 107.5

  function addFenceRun(x1, z1, x2, z2) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;

    // Top & bottom horizontal wooden rails
    [0.52, 1.02].forEach((ry) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, len), fenceMat);
      rail.position.set(cx, ry, cz);
      rail.rotation.y = angle;
      rail.castShadow = true;
      group.add(rail);
    });

    // Vertical wooden posts every ~4m
    const count = Math.max(2, Math.round(len / 4) + 1);
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.3, 0.18), fenceMat);
      post.position.set(x1 + dx * t, 0.65, z1 + dz * t);
      post.castShadow = true;
      group.add(post);
    }

    // Solid collision box along the fence run
    const isAlongX = Math.abs(dx) > Math.abs(dz);
    collisionManager.addCenteredBox(
      cx,
      0.7,
      cz,
      isAlongX ? len : 0.45,
      1.4,
      isAlongX ? 0.45 : len,
      'exterior',
      'Park Wooden Fence'
    );
  }

  addFenceRun(xMin, zMin, gateMinX, zMin); // North-West segment
  addFenceRun(gateMaxX, zMin, xMax, zMin); // North-East segment
  addFenceRun(xMin, zMax, xMax, zMax);     // South segment
  addFenceRun(xMin, zMin, xMin, zMax);     // West segment
  addFenceRun(xMax, zMin, xMax, zMax);     // East segment

  // Taller wooden gate posts flanking the single entry point
  [gateMinX, gateMaxX].forEach((px) => {
    const gatePost = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.8, 0.32), fenceMat);
    gatePost.position.set(px, 0.9, zMin);
    gatePost.castShadow = true;
    group.add(gatePost);
  });

  group.userData.update = (dt, time = performance.now() * 0.001) => {
    grassWindUniform.value = time;
    if (fountainUpdater) fountainUpdater(dt, time);
  };

  return {
    group,
    landmark: {
      name: 'Kalpana Chawla Ground',
      x: gx,
      z: gz,
      w,
      d,
      color: '#458e36',
    },
  };
}

function _buildParkFountain(group, collisionManager, fx, fz, waterSystem = null) {
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.3, 10, 32), stoneMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(fx, 0.35, fz);

  const kcBounds = { minX: fx - 3.3, maxX: fx + 3.3, minZ: fz - 3.3, maxZ: fz + 3.3 };
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(3.3, 28),
    waterSystem
      ? waterSystem.createWaterMaterial({
          shallowColor: 0x38d9f5,
          deepColor: 0x0b7b9e,
          waveAmp: 0.02,
          waveFreq: 1.6,
          bounds: kcBounds,
        })
      : new THREE.MeshStandardMaterial({ color: 0x2692b8, roughness: 0.12, metalness: 0.4 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(fx, 0.4, fz);
  if (waterSystem) {
    waterSystem.registerWaterVolume({
      id: 'kalpana-chawla-fountain',
      surfaceY: 0.4,
      bedY: 0.15,
      deepBedY: 0.15,
      bounds: kcBounds,
      swimEnabled: false,
      canSubmerge: false,
      waveAmp: 0.02,
      waveFreq: 1.6,
    });
  }

  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 1.5, 12), stoneMat);
  ped.position.set(fx, 0.95, fz);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.35, 0.32, 16), stoneMat);
  bowl.position.set(fx, 1.65, fz);
  group.add(rim, water, ped, bowl);
  collisionManager.addCenteredBox(fx, 0.9, fz, 7.0, 1.8, 7.0, 'exterior', 'Park Fountain');

  const dropCount = 32;
  const drops = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.09, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0xdcf4ff, transparent: true, opacity: 0.85 }),
    dropCount
  );
  drops.userData.dynamic = true;
  group.add(drops);

  const dummy = new THREE.Object3D();
  let t = 0;
  return (dt) => {
    t += dt * 1.4;
    for (let i = 0; i < dropCount; i++) {
      const phase = (t + i / dropCount) % 1;
      const jetIdx = i % 8;
      const angle = (jetIdx / 8) * Math.PI * 2;
      const r = i < 10 ? phase * 0.6 : 0.4 + phase * 2.4;
      const y = i < 10
        ? 1.75 + Math.sin(phase * Math.PI) * 1.9
        : 1.55 + Math.sin(phase * Math.PI) * 1.1 - phase * 0.9;
      dummy.position.set(fx + Math.cos(angle) * r, y, fz + Math.sin(angle) * r);
      const s = 1 - phase * 0.4;
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      drops.setMatrixAt(i, dummy.matrix);
    }
    drops.instanceMatrix.needsUpdate = true;
  };
}
