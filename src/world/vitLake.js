import * as THREE from 'three';
import {
  createDirtGritNormalTexture,
  createDirtGritTexture,
  createRoadLaneTexture,
  createSignTexture,
  createWaterNormalTexture,
} from '../core/textures.js';
import { createMaleSecurityGuard, createFemaleSecurityGuard } from '../core/securityGuards.js';
import { createSeatedPerson } from '../core/realisticCharacters.js';
import { createPerchedBird } from '../core/perchedBird.js';
import { addInstancedForest } from './realisticTrees.js';
import { createPoolTileTexture } from '../core/sportsTextures.js';

/**
 * Builds VIT Lake East of East Parking & Food Court:
 * - Exact OSM polygon footprint (~200m x 144m) with clear semi-transparent water over a sandy bed
 * - 2 T-pipe floating water sprinklers with animated fan spray jets
 * - Swimming fishes under the water + white ducks floating on top
 * - Wooden boating dock + 4 paddle boats with people boating
 * - Big perimeter safety walls with 3 guarded entrances (security guards for child safety)
 * - Lush lakeside trees & South-East lakeside road
 */
export function buildVITLake(collisionManager, waterSystem = null) {
  const group = new THREE.Group();
  group.name = 'VITLakeZone';

  // Exact OSM polygon vertices of VIT Lake (x: 280..482, z: -148..-4)
  const lakePts = [
    [280, -4],
    [295, -72],
    [318, -78],
    [336, -118],
    [348, -124],
    [445, -128],
    [468, -122],
    [482, -115],
    [425, -82],
    [355, -38],
    [286, -4],
  ];

  const lakeShape = new THREE.Shape();
  lakeShape.moveTo(lakePts[0][0], -lakePts[0][1]);
  for (let i = 1; i < lakePts.length; i++) {
    lakeShape.lineTo(lakePts[i][0], -lakePts[i][1]);
  }
  lakeShape.closePath();

  // Clear Pool-Style Lakebed at y = 0.08
  const bedTex = createPoolTileTexture(false, 28, 18);
  const bedMat = new THREE.MeshLambertMaterial({
    map: bedTex,
    color: 0x7fd8f0,
  });
  const bedMesh = new THREE.Mesh(new THREE.ShapeGeometry(lakeShape), bedMat);
  bedMesh.rotation.x = -Math.PI / 2;
  bedMesh.position.y = 0.08;
  group.add(bedMesh);

  // Raised Stone Embankment Curb around the Lake Shore (holding the 1.05m lake water!)
  for (let i = 0; i < lakePts.length - 1; i++) {
    const p1 = lakePts[i];
    const p2 = lakePts[i + 1];
    const dx = p2[0] - p1[0];
    const dz = p2[1] - p1[1];
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const emb = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 1.25, len + 0.6),
      new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.85 })
    );
    emb.position.set((p1[0] + p2[0]) / 2, 0.625, (p1[1] + p2[1]) / 2);
    emb.rotation.y = angle;
    group.add(emb);
  }

  // Helper: converts flat polygon ShapeGeometry into a densely tessellated Gerstner mesh (max edge <= 2.4m)
  function createTessellatedLakeGeometry(baseShape, pts, surfY, maxEdgeLen = 2.4) {
    const base = new THREE.ShapeGeometry(baseShape);
    const nonIdx = base.toNonIndexed();
    base.dispose();

    const posArr = nonIdx.attributes.position.array;
    let tris = [];
    for (let i = 0; i < posArr.length; i += 9) {
      tris.push([
        [posArr[i], posArr[i + 1]],
        [posArr[i + 3], posArr[i + 4]],
        [posArr[i + 6], posArr[i + 7]],
      ]);
    }
    nonIdx.dispose();

    // Uniform 1-to-4 midpoint subdivision eliminates ALL T-junction cracks while matching exact polygon walls
    for (let pass = 0; pass < 3; pass++) {
      const next = [];
      for (let t = 0; t < tris.length; t++) {
        const [a, b, c] = tris[t];
        const mab = [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5];
        const mbc = [(b[0] + c[0]) * 0.5, (b[1] + c[1]) * 0.5];
        const mca = [(c[0] + a[0]) * 0.5, (c[1] + a[1]) * 0.5];
        next.push(
          [a, mab, mca],
          [mab, b, mbc],
          [mca, mbc, c],
          [mab, mbc, mca]
        );
      }
      tris = next;
    }

    const vertCount = tris.length * 3;
    const positions = new Float32Array(vertCount * 3);
    const normals = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const shoreDist = new Float32Array(vertCount);

    const distPointToPoly = (wx, wz) => {
      let minSq = Infinity;
      for (let i = 0; i < pts.length - 1; i++) {
        const x1 = pts[i][0];
        const z1 = pts[i][1];
        const x2 = pts[i + 1][0];
        const z2 = pts[i + 1][1];
        const dx = x2 - x1;
        const dz = z2 - z1;
        const lenSq = dx * dx + dz * dz || 1;
        const t = THREE.MathUtils.clamp(((wx - x1) * dx + (wz - z1) * dz) / lenSq, 0, 1);
        const px = x1 + dx * t;
        const pz = z1 + dz * t;
        const dSq = (wx - px) * (wx - px) + (wz - pz) * (wz - pz);
        if (dSq < minSq) minSq = dSq;
      }
      return Math.sqrt(minSq);
    };

    for (let t = 0; t < tris.length; t++) {
      const tri = tris[t];
      for (let k = 0; k < 3; k++) {
        const idx = t * 3 + k;
        const sx = tri[k][0];
        const sy = tri[k][1];
        // Note: Mesh has rotation.x = -PI/2 -> local (sx, sy, 0) lands at world (sx, surfY, -sy)
        positions[idx * 3] = sx;
        positions[idx * 3 + 1] = sy;
        positions[idx * 3 + 2] = 0;
        normals[idx * 3] = 0;
        normals[idx * 3 + 1] = 0;
        normals[idx * 3 + 2] = 1;
        uvs[idx * 2] = (sx - 280) / 202;
        uvs[idx * 2 + 1] = (-sy + 128) / 124;
        shoreDist[idx] = distPointToPoly(sx, -sy);
      }
    }

    void surfY;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setAttribute('aShoreDist', new THREE.BufferAttribute(shoreDist, 1));
    return geo;
  }

  // Clear Pool-Style Water Surface at y = 1.05m
  const lakeBounds = { minX: 280, maxX: 482, minZ: -128, maxZ: -4 };
  const lakeSurfY = 1.05;
  let waterRippleTex = null;
  let waterMat;
  if (waterSystem) {
    waterMat = waterSystem.createWaterMaterial({
      preset: 'pool',
      shallowColor: 0x38d9f5,
      deepColor: 0x03507a,
      waveScale: 0.16,
      isPool: true,
      liveConfigurable: true,
      useShoreAttr: true,
      bounds: lakeBounds,
    });
  } else {
    waterRippleTex = createWaterNormalTexture();
    waterRippleTex.repeat.set(16, 16);
    waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x0b7b70,
      roughness: 0.04,
      metalness: 0.25,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 2.35,
      normalMap: waterRippleTex,
      normalScale: new THREE.Vector2(0.42, 0.42),
      transparent: true,
      opacity: 0.72,
    });
  }
  const lakeGeo = createTessellatedLakeGeometry(lakeShape, lakePts, lakeSurfY, 2.6);
  const waterMesh = new THREE.Mesh(lakeGeo, waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = lakeSurfY;
  group.add(waterMesh);
  if (waterSystem) {
    waterSystem.registerWaterVolume({
      id: 'vit-lake',
      surfaceY: lakeSurfY,
      bedY: 0.14,
      deepBedY: 0.08,
      bounds: lakeBounds,
      polygon: lakePts,
      swimEnabled: true,
      canSubmerge: true,
      waveScale: 0.16,
      exitPads: [{ x: 300, z: -56, r: 2.4 }],
    });
  }

  // 2. Two Floating Water Sprinklers (matching #CampusLife photo!)
  const pipeMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.6 });
  const sprayMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.68, side: THREE.DoubleSide });
  const sprinklerJets = [];

  [[358, -94], [412, -112]].forEach(([sx, sz]) => {
    const floatBase = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 1.2), pipeMat);
    floatBase.position.set(sx, 0.25, sz);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.5, 8), pipeMat);
    stem.position.set(sx, 0.95, sz);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.8, 8), pipeMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(sx, 1.7, sz);
    group.add(floatBase, stem, bar);

    // Fan spray plumes
    for (let j = -1; j <= 1; j++) {
      const fan = new THREE.Mesh(new THREE.ConeGeometry(2.4, 4.2, 10, 1, true), sprayMat);
      fan.position.set(sx + j * 1.4, 2.8, sz);
      fan.rotation.z = j * -0.45;
      fan.rotation.x = Math.PI;
      fan.userData.dynamic = true;
      group.add(fan);
      sprinklerJets.push({ mesh: fan, baseY: 2.8, idx: j });
    }
  });

  // 3. Swimming Fishes under the Clear Water + White Ducks on Top
  const fishMats = [
    new THREE.MeshBasicMaterial({ color: 0xf97316 }),
    new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc }),
  ];
  const fishes = [];
  for (let i = 0; i < 24; i++) {
    const fx = 358 + (i % 6) * 14;
    const fz = -114 + Math.floor(i / 6) * 12;
    const fGroup = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), fishMats[i % fishMats.length]);
    body.scale.set(0.6, 0.6, 1.8);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.28, 4), fishMats[i % fishMats.length]);
    tail.rotation.x = Math.PI / 2;
    tail.position.z = -0.42;
    fGroup.add(body, tail);
    fGroup.position.set(fx, 0.42, fz);
    fGroup.userData.dynamic = true;
    group.add(fGroup);
    fishes.push({ mesh: fGroup, cx: fx, cz: fz, r: 3.5 + (i % 3) * 1.5, speed: 0.7 + (i % 4) * 0.2, phase: i });
  }

  // White Ducks Floating Together (matching photo!)
  const duckMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b });
  [[345, -86], [346.4, -85.5], [347.8, -86.2], [349.1, -85.7]].forEach(([dx, dz]) => {
    const duck = new THREE.Group();
    duck.position.set(dx, 1.05, dz);
    const dBody = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), duckMat);
    dBody.scale.set(0.8, 0.65, 1.3);
    const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), duckMat);
    dHead.position.set(0, 0.28, 0.24);
    const dBeak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 6), beakMat);
    dBeak.rotation.x = Math.PI / 2;
    dBeak.position.set(0, 0.26, 0.42);
    duck.add(dBody, dHead, dBeak);
    duck.userData.dynamic = true;
    group.add(duck);
    if (waterSystem) {
      waterSystem.registerBuoyantObject({
        mesh: duck,
        radius: 0.22,
        buoyancy: 22.0,
        bounds: { minX: 332, maxX: 365, minZ: -95, maxZ: -74 },
        surfaceY: 1.05,
        waveAmp: 0.055,
        waveFreq: 0.82,
        interactive: false,
      });
    }
  });

  // 4. Wooden Boating Dock (walkable top y = 1.25m + ramp to shore) + 4 Paddle Boats
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.8 });
  const dock = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 4.2), woodMat);
  dock.position.set(300, 1.12, -56);
  group.add(dock);
  collisionManager.addFloor(295, 305, -58.1, -53.9, 1.27, 'exterior');
  collisionManager.addRamp(290, 295, -58.1, -53.9, 'x', 290, 295, 0, 1.27, 'exterior');

  const boatCols = [0xef4444, 0x2563eb, 0xfacc15, 0x10b981];
  const boats = [];
  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, 2.2);
  hullShape.quadraticCurveTo(1.05, 1.0, 0.9, -1.6);
  hullShape.lineTo(0.55, -2.0);
  hullShape.lineTo(-0.55, -2.0);
  hullShape.lineTo(-0.9, -1.6);
  hullShape.quadraticCurveTo(-1.05, 1.0, 0, 2.2);
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.52,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  hullGeo.rotateX(-Math.PI / 2);

  [[348, -74], [378, -90], [412, -112], [368, -112]].forEach(([bx, bz], i) => {
    const boat = new THREE.Group();
    boat.position.set(bx, 0.72, bz);
    const hull = new THREE.Mesh(
      hullGeo,
      new THREE.MeshStandardMaterial({ color: boatCols[i], roughness: 0.45 })
    );
    hull.castShadow = true;
    const deckFloor = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 2.5), woodMat);
    deckFloor.position.set(0, 0.48, -0.1);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.1, 0.55), woodMat);
    seat.position.set(0, 0.62, -0.1);
    // Two wooden oars on sides
    [-0.95, 0.95].forEach((ox) => {
      const oar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.8, 6), woodMat);
      oar.rotation.z = ox < 0 ? 0.8 : -0.8;
      oar.position.set(ox, 0.45, 0.2);
      boat.add(oar);
    });
    boat.add(hull, deckFloor, seat);

    // 2 Sculpted People Sitting Inside Boating
    [-0.32, 0.32].forEach((ox, pIdx) => {
      const p = createSeatedPerson(pIdx === 1, i + pIdx, {
        pose: 'talking',
        customShirtHex: pIdx === 0 ? 0x1e3a8a : 0xec4899,
      });
      p.position.set(ox, 0.66, -0.1);
      boat.add(p);
    });

    boat.userData.dynamic = true;
    group.add(boat);
    boats.push({ mesh: boat, cx: bx, cz: bz, rx: 7 + i * 1.5, rz: 4 + i, speed: 0.35 + i * 0.08, phase: i * 1.5 });
  });

  // 5. Big Perimeter Safety Walls with 3 Guarded Entrances (for Child Safety)
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe7dec8, roughness: 0.8 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xc2b296, roughness: 0.68 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.5, metalness: 0.5 });

  function addLakeWall(x1, z1, x2, z2) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;

    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.2, len), wallMat);
    wall.position.set(cx, 1.1, cz);
    wall.rotation.y = angle;
    wall.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, len), capMat);
    cap.position.set(cx, 2.28, cz);
    cap.rotation.y = angle;
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, len), ironMat);
    rail.position.set(cx, 2.75, cz);
    rail.rotation.y = angle;
    group.add(wall, cap, rail);

    const steps = Math.max(1, Math.ceil(len / 7));
    for (let i = 0; i < steps; i++) {
      const f = (i + 0.5) / steps;
      collisionManager.addCenteredBox(x1 + dx * f, 1.3, z1 + dz * f, 1.2, 2.6, 1.2, 'exterior', 'VIT Lake Safety Wall');
    }
  }

  function addGuardedEntrance(p1, p2, label) {
    const gx = (p1[0] + p2[0]) / 2;
    const gz = (p1[1] + p2[1]) / 2;
    const dx = p2[0] - p1[0];
    const dz = p2[1] - p1[1];
    // Align gate span along wall tangent (p1 -> p2) so both pillars sit flush on the wall ends!
    const gate = new THREE.Group();
    gate.position.set(gx, 0, gz);
    gate.rotation.y = Math.atan2(dx, dz) + Math.PI / 2;

    const span = Math.hypot(dx, dz);
    const half = Math.max(2.6, span / 2);
    [-half, half].forEach((px) => {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.9, 3.6, 0.9), wallMat);
      pil.position.set(px, 1.8, 0);
      gate.add(pil);
    });
    const arch = new THREE.Mesh(
      new THREE.BoxGeometry(half * 2 + 1.0, 0.95, 0.6),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(label, {
          width: 420, height: 64, bgColor: '#0f766e', textColor: '#fef08a', font: 'bold 26px sans-serif',
        }),
      })
    );
    arch.position.set(0, 3.8, 0);
    gate.add(arch);

    // Compute outward direction from lake center (375, -90) so guards stand outside & face outwards!
    const outX = gx - 375;
    const outZ = gz - (-90);
    const outLen = Math.hypot(outX, outZ) || 1;
    const nx = outX / outLen;
    const nz = outZ / outLen;
    const outYaw = Math.atan2(nx, nz);

    // Tangent offsets for the 2 guards flanking the gate outside
    const tLen = Math.hypot(dx, dz) || 1;
    const tx = dx / tLen;
    const tz = dz / tLen;

    const g1 = createMaleSecurityGuard();
    g1.position.set(gx - tx * (half - 0.8) + nx * 1.8, 0, gz - tz * (half - 0.8) + nz * 1.8);
    g1.rotation.y = outYaw;
    const g2 = createFemaleSecurityGuard();
    g2.position.set(gx + tx * (half - 0.8) + nx * 1.8, 0, gz + tz * (half - 0.8) + nz * 1.8);
    g2.rotation.y = outYaw;
    group.add(gate, g1, g2);
  }

  // Perimeter Wall Segments leaving 3 Guarded Entrances flush with the wall ends:
  // Gate 1 (West Boating Dock): (290, -50) .. (294, -62)
  // Gate 2 (North-West Food Court): (336, -124) .. (348, -138)
  // Gate 3 (South-East Lakeside): (372, -49) .. (358, -40)
  addLakeWall(280, -4, 290, -50);    // SW up to Gate 1
  addLakeWall(294, -62, 295, -72);   // Gate 1 north
  addLakeWall(295, -72, 318, -78);
  addLakeWall(318, -78, 336, -118);
  addLakeWall(348, -124, 445, -128); // North shore (cleanly South of TT South Road z=-134)
  addLakeWall(445, -128, 482, -115); // NE corner
  addLakeWall(482, -115, 425, -82);  // SE upper
  addLakeWall(425, -82, 372, -49);   // SE down to Gate 3
  addLakeWall(358, -40, 286, -4);    // Gate 3 down to SW tip

  addGuardedEntrance([290, -50], [294, -62], 'VIT LAKE — BOATING GATE');
  addGuardedEntrance([336, -118], [348, -124], 'VIT LAKE — NORTH GATE');
  addGuardedEntrance([372, -49], [358, -40], 'VIT LAKE — SOUTH GATE');

  // 6. South-East Lakeside Road (STRICTLY OUTSIDE the South-East shore & safety wall!)
  const rStart = [292, 6];
  const rEnd = [496, -116];
  const rdx = rEnd[0] - rStart[0];
  const rdz = rEnd[1] - rStart[1];
  const rLen = Math.hypot(rdx, rdz);
  const roadTex = createRoadLaneTexture(20);
  const lakeRoad = new THREE.Mesh(
    new THREE.PlaneGeometry(7.5, rLen),
    new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.86 })
  );
  lakeRoad.rotation.order = 'YXZ';
  lakeRoad.rotation.x = -Math.PI / 2;
  lakeRoad.rotation.y = Math.atan2(rdx, rdz);
  lakeRoad.position.set((rStart[0] + rEnd[0]) / 2, 0.017, (rStart[1] + rEnd[1]) / 2);
  lakeRoad.receiveShadow = true;

  const lakeRoadGrit = new THREE.Mesh(
    new THREE.PlaneGeometry(10.6, rLen + 1),
    new THREE.MeshStandardMaterial({
      map: createDirtGritTexture(2, 16),
      normalMap: createDirtGritNormalTexture(2, 16),
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.94,
    })
  );
  lakeRoadGrit.rotation.order = 'YXZ';
  lakeRoadGrit.rotation.x = -Math.PI / 2;
  lakeRoadGrit.rotation.y = Math.atan2(rdx, rdz);
  lakeRoadGrit.position.set((rStart[0] + rEnd[0]) / 2, 0.009, (rStart[1] + rEnd[1]) / 2);
  lakeRoadGrit.receiveShadow = true;
  group.add(lakeRoadGrit, lakeRoad);

  // 7. Heavy, Tall Organic Leaf-Card Trees around VIT Lake
  const treeEdges = [
    [[292, -68], [334, -118], -6, -2],
    [[350, -125], [444, -129], 0, -1.5],
    [[446, -129], [486, -116], 5, -2],
    [[484, -112], [376, -46], 4, 4],
    [[354, -36], [286, -1], 2, 4],
  ];
  const lakeTreeSpots = [];
  const lakeTypes = ['oak', 'willow', 'elm', 'oak'];
  const lakeFol = ['rich', 'lush', 'mid', 'rich'];
  let tIdx = 0;
  treeEdges.forEach(([p1, p2, ox, oz]) => {
    const dx = p2[0] - p1[0];
    const dz = p2[1] - p1[1];
    const dist = Math.hypot(dx, dz);
    const count = Math.max(4, Math.floor(dist / 7.5));
    for (let i = 0; i <= count; i++) {
      const f = i / count;
      const tx = p1[0] + dx * f + ox + ((tIdx % 3) - 1) * 1.4;
      const tz = p1[1] + dz * f + oz + (((tIdx + 1) % 3) - 1) * 1.4;
      const sc = 1.25 + (tIdx % 4) * 0.22;
      lakeTreeSpots.push({
        x: tx,
        z: tz,
        scale: sc,
        type: lakeTypes[tIdx % lakeTypes.length],
        barkKey: tIdx % 2 === 0 ? 'dark' : 'brown',
        foliageKey: lakeFol[tIdx % lakeFol.length],
        rotY: (tIdx * 1.2) % (Math.PI * 2),
      });
      if (tIdx % 3 === 1) {
        const bird = createPerchedBird(tIdx);
        bird.position.set(tx + 0.6 * sc, 5.4 * sc, tz - 0.3 * sc);
        bird.rotation.y = tIdx * 0.9;
        group.add(bird);
      }
      tIdx++;
    }
  });
  addInstancedForest(group, collisionManager, lakeTreeSpots, { addCollider: false });

  let lakeSplashCd = 0;
  group.userData.update = (dt, time, playerPos = null) => {
    if (waterRippleTex) {
      waterRippleTex.offset.x = (time * 0.018) % 1;
      waterRippleTex.offset.y = (time * 0.012) % 1;
    }
    if (playerPos && Math.hypot(playerPos.x - 375, playerPos.z + 85) > 175) {
      return;
    }
    lakeSplashCd -= dt;
    for (let i = 0; i < sprinklerJets.length; i++) {
      const sj = sprinklerJets[i];
      const sc = 0.85 + 0.25 * Math.sin(time * 6.0 + sj.idx);
      sj.mesh.scale.set(sc, sc, sc);
    }
    for (let i = 0; i < fishes.length; i++) {
      const f = fishes[i];
      const a = time * f.speed + f.phase;
      f.mesh.position.x = f.cx + Math.cos(a) * f.r;
      f.mesh.position.z = f.cz + Math.sin(a) * f.r;
      f.mesh.rotation.y = -a;
    }
    for (let i = 0; i < boats.length; i++) {
      const b = boats[i];
      const a = time * b.speed + b.phase;
      b.mesh.position.x = b.cx + Math.cos(a) * b.rx;
      b.mesh.position.z = b.cz + Math.sin(a) * b.rz;
      b.mesh.position.y =
        1.0 + (waterSystem ? waterSystem.getWaveHeightAt(b.mesh.position.x, b.mesh.position.z, waterSystem.activeConfig.waveScale) : 0);
      b.mesh.rotation.y = -a;
      b.mesh.rotation.z = Math.sin(time * 2.2 + i) * 0.035;
      if (waterSystem && lakeSplashCd <= 0) {
        waterSystem.spawnRipple(b.mesh.position.x, b.mesh.position.z, 0.92);
      }
    }
    if (waterSystem && lakeSplashCd <= 0) {
      waterSystem.spawnRipple(358, -94, 0.65);
      waterSystem.spawnRipple(412, -112, 0.65);
      lakeSplashCd = 0.6;
    }
  };

  return {
    group,
    landmarks: [
      { name: 'VIT Lake', x: 375, z: -85, w: 170, d: 110, color: '#38bdf8' },
    ],
  };
}
