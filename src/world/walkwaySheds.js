import * as THREE from 'three';
import { createCollegeStudent } from '../core/realisticCharacters.js';
import { setSubtreeCastShadow } from '../core/optimizer.js';

function createWalkwayTileTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#9b968e';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#78736c';
  ctx.lineWidth = 2;
  for (let y = 0; y < 128; y += 32) {
    const offset = (y / 32) % 2 === 0 ? 0 : 16;
    for (let x = -16; x < 128; x += 32) {
      ctx.strokeRect(x + offset, y, 32, 32);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCorrugatedRoofTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  for (let x = 0; x < 256; x += 8) {
    ctx.fillStyle = (x / 8) % 2 === 0 ? '#6b2737' : '#843547';
    ctx.fillRect(x, 0, 8, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds VIT Vellore's covered pedestrian walkway sheds using instanced posts/tie-beams
 * and shared textures/materials for high performance, plus animated walking students.
 */
export function buildWalkwaySheds() {
  const group = new THREE.Group();
  group.name = 'CampusWalkwaySheds';

  const poleMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.35 });
  const beamMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4, metalness: 0.4 });
  const tileMat = new THREE.MeshStandardMaterial({ map: createWalkwayTileTexture(), roughness: 0.88 });
  const roofMat = new THREE.MeshStandardMaterial({
    map: createCorrugatedRoofTexture(),
    roughness: 0.55,
    metalness: 0.25,
    side: THREE.DoubleSide,
  });

  const walkers = [];
  const poleTransforms = [];
  const beamTransforms = [];

  function addWalkingStudent(x1, z1, x2, z2, seed) {
    const isFemale = seed % 2 === 0;
    const { root: stu, leftLeg: legL, rightLeg: legR, leftArm: armL, rightArm: armR } =
      createCollegeStudent(isFemale, seed);

    stu.userData.dynamic = true;
    group.add(stu);
    walkers.push({
      mesh: stu,
      legL,
      legR,
      armL,
      armR,
      x1,
      z1,
      x2,
      z2,
      t: (seed * 0.23) % 1,
      dir: seed % 3 === 0 ? -1 : 1,
      speed: 1.35 + (seed % 4) * 0.18,
      stridePhase: seed * 1.4,
    });
  }

  function addShedSegment(x1, z1, x2, z2, studentCount = 0, seedOffset = 0) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 2) return;

    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const yaw = Math.atan2(dx, dz);
    const width = 2.25;
    const eaveY = 3.1;

    const shed = new THREE.Group();
    shed.position.set(cx, 0, cz);
    shed.rotation.y = yaw;

    // 1. Brick-tiled pedestrian path
    const pathMesh = new THREE.Mesh(new THREE.BoxGeometry(width, 0.05, len), tileMat);
    pathMesh.position.y = 0.028;
    pathMesh.receiveShadow = true;
    shed.add(pathMesh);

    // 2. Pitched Corrugated Gable Roof
    const slopeW = 1.48;
    for (const side of [-1, 1]) {
      const slope = new THREE.Mesh(new THREE.BoxGeometry(slopeW, 0.06, len + 0.4), roofMat);
      slope.position.set(side * 0.68, eaveY + 0.22, 0);
      slope.rotation.z = -side * 0.3;
      shed.add(slope);
    }

    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, len + 0.45), beamMat);
    ridge.position.set(0, eaveY + 0.44, 0);
    shed.add(ridge);

    // 3. Collect instanced post & tie-beam world transforms (every 5.5m)
    const bayCount = Math.max(2, Math.round(len / 5.5));
    const sinY = Math.sin(yaw);
    const cosY = Math.cos(yaw);
    const halfOff = width / 2 - 0.1;

    for (let i = 0; i <= bayCount; i++) {
      const bz = -len / 2 + (i / bayCount) * len;
      for (const side of [-1, 1]) {
        const lx = side * halfOff;
        const wx = cx + lx * cosY + bz * sinY;
        const wz = cz - lx * sinY + bz * cosY;
        poleTransforms.push({ x: wx, y: eaveY / 2, z: wz, yaw });
      }
      const bwx = cx + bz * sinY;
      const bwz = cz + bz * cosY;
      beamTransforms.push({ x: bwx, y: eaveY - 0.02, z: bwz, yaw });
    }

    group.add(shed);

    for (let s = 0; s < studentCount; s++) {
      addWalkingStudent(x1, z1, x2, z2, seedOffset + s * 7);
    }
  }

  // === ALL RED-MARKED WALKWAY SHEDS (CLEANLY CLEAR OF ALL ROADS, WALKWAYS & PORTICOS) ===
  const segments = [
    // 1. GDN North Road (South sidewalk, clear of GDN flowerpots & Chandra Ave)
    { x1: -126, z1: -113.8, x2: -80, z2: -113.8, students: 2 },
    // 2. Health Centre / CDMM Lane
    { x1: -124, z1: -41.5, x2: -69.5, z2: -41.5, students: 2 },
    // 3. Chandra Avenue West edge (stops cleanly North of CDMM entrance brick walkway at z=-22.5)
    { x1: -69.5, z1: -41.5, x2: -69.5, z2: -23.5, students: 1 },
    // 4. Chandra Avenue East edge (South of King Road) + King Rd South sidewalk
    { x1: -58.5, z1: -5.2, x2: -58.5, z2: 8.0, students: 1 },
    { x1: -58.5, z1: -5.2, x2: -46.0, z2: -5.2, students: 1 },
    // 5. Chandra Ave North & MGR North edge
    { x1: -58.5, z1: -91.5, x2: -58.5, z2: -115.0, students: 2 },
    { x1: -58.5, z1: -80.5, x2: -32.0, z2: -80.5, students: 1 },
    // 6. King Road South sidewalk (In front of MGR / Library)
    { x1: -8.0, z1: -5.2, x2: 26.0, z2: -5.2, students: 2 },
    // 7. King Road South sidewalk (SMV & Foodys, split around Girls Hostel entry spur x=158..171)
    { x1: 129.0, z1: -5.2, x2: 155.0, z2: -5.2, students: 2 },
    { x1: 173.0, z1: -5.2, x2: 246.0, z2: -5.2, students: 2 },
    // 8. Fleming Road South sidewalk (split cleanly around x=64 road and x=124 Khorana Ave)
    { x1: 42.0, z1: -80.5, x2: 59.0, z2: -80.5, students: 1 },
    { x1: 69.0, z1: -80.5, x2: 119.0, z2: -80.5, students: 2 },
    { x1: 129.0, z1: -80.5, x2: 146.0, z2: -80.5, students: 1 },
    // 9. Fleming Road North edge (South of Woodys toward Roundabout)
    { x1: 152.0, z1: -91.5, x2: 193.0, z2: -91.5, students: 2 },
    // 10. Fleming Road East (clear of diagUpper spur x=211 and Naipaul Ave x=248)
    { x1: 215.0, z1: -80.5, x2: 246.5, z2: -80.5, students: 2 },
    // 11. Amrtya Sen Avenue (cleanly between Woodys Garden Fence and road West edge)
    { x1: 199.1, z1: -214.0, x2: 199.1, z2: -96.0, students: 3 },
    // 12. Naipaul Avenue South (Foodys & Girls Hostel, South of Hostel North Rd)
    { x1: 246.8, z1: 2.5, x2: 246.8, z2: 36.0, students: 2 },
    // 13. Around Technology Tower (TT): West, North (split cleanly around TT Portico!), South & East
    { x1: 257.2, z1: -197.5, x2: 257.2, z2: -140.0, students: 2 },
    { x1: 259.0, z1: -197.2, x2: 327.0, z2: -197.2, students: 2 },
    { x1: 349.0, z1: -197.2, x2: 390.0, z2: -197.2, students: 2 },
    { x1: 280.0, z1: -139.0, x2: 403.0, z2: -139.0, students: 3 },
    { x1: 405.0, z1: -195.0, x2: 405.0, z2: -140.0, students: 2 },
    // 14. Jimmy Carter Rd / North Hostel Loop Green Median Sheds (with clean breaks at hostel gates, buildings & crossroads)
    { x1: 415.0, z1: -218.7, x2: 434.5, z2: -218.7, students: 1 }, // Balaji Book Stores front (break @ 434.5..443.5 MT West Rd)
    { x1: 443.5, z1: -218.7, x2: 471.0, z2: -218.7, students: 2 }, // Mother Teresa West Wing (break @ 471..486 MT Gate & S2 Subway)
    { x1: 486.0, z1: -218.7, x2: 515.5, z2: -218.7, students: 2 }, // Mother Teresa East Wing (break @ 515.5..524.5 MT/JR Divider Rd)
    { x1: 524.5, z1: -218.7, x2: 550.0, z2: -218.7, students: 2 }, // Jhansi Rani West Wing (break @ 550..564 Jhansi Rani Gate)
    { x1: 564.0, z1: -218.7, x2: 589.5, z2: -218.7, students: 2 }, // Jhansi Rani East Wing (break @ 589.5..598.5 JR East Loop Rd)
    { x1: 598.5, z1: -218.7, x2: 624.5, z2: -218.7, students: 2 }, // Oriana Haven / Ida Scudder West (break @ 624.5..641.5 Gate)
    { x1: 641.5, z1: -218.7, x2: 671.5, z2: -218.7, students: 2 }, // Oriana Haven / Ida Scudder East (break @ 671.5..680.5 Garden Spur)
    { x1: 680.5, z1: -218.7, x2: 706.5, z2: -218.7, students: 2 }, // Aurora Hall / Suu Kyi West (break @ 706.5..725.5 Gate & Atrium)
    { x1: 725.5, z1: -218.7, x2: 753.5, z2: -218.7, students: 2 }, // Aurora Hall East Wing (break @ 753.5..822 SJT West/Nescafe/Lassi/Diag Rd)
    { x1: 822.0, z1: -220.4, x2: 874.0, z2: -220.4, students: 2 }, // SJT North-West Verge (break @ 874..888 Parcel Pickup / Lawn Path)
    { x1: 888.0, z1: -220.4, x2: 944.0, z2: -220.4, students: 2 }, // SJT North-East Verge stopping before SJT East Rd / S1 (x=950)
  ];

  segments.forEach((seg, idx) => {
    addShedSegment(seg.x1, seg.z1, seg.x2, seg.z2, seg.students, idx * 11);
  });

  // Living Campus Plaza & Lawn Strollers (brick sidewalks & promenade paths)
  [
    [-8.6, 14, -8.6, 46, 301],
    [8.6, 46, 8.6, 14, 304],
    [-34, -15.5, 34, -15.5, 307],
    [76, -2.5, 114, -2.5, 310],
    [54, 24, 92, 24, 313],
    [116, 24, 152, 24, 316],
    [224, -44, 244, -44, 319],
  ].forEach(([x1, z1, x2, z2, seed]) => addWalkingStudent(x1, z1, x2, z2, seed));

  // Batch all poles and tie-beams into 2 InstancedMeshes for minimal WebGL draw calls
  const dummy = new THREE.Object3D();
  const poleInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.048, 3.1, 6), poleMat, poleTransforms.length);
  poleTransforms.forEach((p, i) => {
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(0, p.yaw, 0);
    dummy.updateMatrix();
    poleInst.setMatrixAt(i, dummy.matrix);
  });
  group.add(poleInst);

  const beamInst = new THREE.InstancedMesh(new THREE.BoxGeometry(2.11, 0.06, 0.06), beamMat, beamTransforms.length);
  beamTransforms.forEach((b, i) => {
    dummy.position.set(b.x, b.y, b.z);
    dummy.rotation.set(0, b.yaw, 0);
    dummy.updateMatrix();
    beamInst.setMatrixAt(i, dummy.matrix);
  });
  group.add(beamInst);

  let tickCount = 0;
  group.userData.update = (dt, playerPos = null) => {
    tickCount++;
    const safeDt = Math.min(dt, 0.05);
    for (let i = 0; i < walkers.length; i++) {
      const w = walkers[i];
      const len = Math.hypot(w.x2 - w.x1, w.z2 - w.z1);
      w.t += (w.dir * w.speed * safeDt) / len;
      if (w.t >= 0.96) {
        w.t = 0.96;
        w.dir = -1;
      } else if (w.t <= 0.04) {
        w.t = 0.04;
        w.dir = 1;
      }
      const px = w.x1 + (w.x2 - w.x1) * w.t;
      const pz = w.z1 + (w.z2 - w.z1) * w.t;

      let dist = 20;
      if (playerPos) {
        dist = Math.hypot(px - playerPos.x, pz - playerPos.z);
        if (dist > 78) {
          w.mesh.visible = false;
          continue;
        }
        w.mesh.visible = true;
        const wantShadow = dist < 24;
        if (w.castShadowActive !== wantShadow) {
          w.castShadowActive = wantShadow;
          if (!w._shadowCasters) {
            w._shadowCasters = [];
            w.mesh.traverse((o) => {
              if (o.isMesh && o.castShadow) w._shadowCasters.push(o);
            });
          }
          for (let c = 0; c < w._shadowCasters.length; c++) {
            w._shadowCasters[c].castShadow = wantShadow;
          }
        }
      }

      w.mesh.position.set(px, 0.05, pz);
      w.mesh.rotation.y = Math.atan2((w.x2 - w.x1) * w.dir, (w.z2 - w.z1) * w.dir);

      if (dist > 36 && (tickCount + i) % 2 !== 0) continue;
      w.stridePhase += safeDt * (dist > 36 ? 15.0 : 7.5);
      const swing = Math.sin(w.stridePhase) * 0.55;
      w.legL.rotation.x = swing;
      w.legR.rotation.x = -swing;
      w.armL.rotation.x = -swing * 0.7;
      w.armR.rotation.x = swing * 0.7;
    }
  };

  return group;
}
