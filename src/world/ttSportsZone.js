import * as THREE from 'three';
import { createRoadLaneTexture, createSignTexture } from '../core/textures.js';
import { createBasketballCourtTexture, createVolleyballCourtTexture } from '../core/sportsTextures.js';
import { createCollegeStudent } from '../core/realisticCharacters.js';

/**
 * Builds the East Campus Zone between Amrtya Sen Avenue (x = 204) and Naipaul Avenue (x = 252),
 * North of Fleming Road (z = -86):
 * - Naipaul Avenue North extension & Fleming Road East extension + roundabout
 * - Raised paved border walkway around the TT Sports Zone
 * - TT Volleyball Court (dirt ground, net, players)
 * - TT Basketball Court (concrete ground, hoops, players) + adjacent green warmup strip
 * - Kamdar Opticians (hexagonal optical shop with shopkeeper)
 */
export function buildTTSportsZone(collisionManager) {
  const group = new THREE.Group();
  group.name = 'TTSportsZone';

  // 1. Naipaul Avenue North Extension (x = 252, z: -222..-12) & Fleming Road East (z = -86, x: 204..252)
  function addRoad(w, len, x, z, eastWest = false) {
    const tex = createRoadLaneTexture(Math.max(1, Math.round(len / 10)));
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, len),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86 })
    );
    mesh.rotation.order = 'YXZ';
    mesh.rotation.x = -Math.PI / 2;
    if (eastWest) mesh.rotation.y = Math.PI / 2;
    mesh.position.set(x, 0.017, z);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  addRoad(7.5, 210, 252, -117, false); // Naipaul Avenue North
  addRoad(8.0, 48, 228, -86, true);    // Fleming Road East from Roundabout (204) to Naipaul Ave (252)

  // Fleming Road East Roundabout at (204, -86)
  const rMat = new THREE.MeshStandardMaterial({ color: 0x3b414a, roughness: 0.88 });
  const rRing = new THREE.Mesh(new THREE.RingGeometry(3.8, 8.8, 28), rMat);
  rRing.rotation.x = -Math.PI / 2;
  rRing.position.set(204, 0.022, -86);
  const rIsland = new THREE.Mesh(
    new THREE.CylinderGeometry(3.7, 3.8, 0.35, 24),
    new THREE.MeshStandardMaterial({ color: 0x3b8236, roughness: 0.9 })
  );
  rIsland.position.set(204, 0.175, -86);
  group.add(rRing, rIsland);

  // 2. Paved Walkway Border along Amrtya Sen Ave & Fleming Road
  const walkMat = new THREE.MeshStandardMaterial({ color: 0xc2bcb0, roughness: 0.85 });
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.75 });
  const walkSegments = [
    [[211, -175], [211, -96]],   // West walkway along Amrtya Sen Ave
    [[211, -96], [244, -96]],    // South walkway along Fleming Rd
    [[211, -175], [220, -216]],  // North-West angled walkway
  ];
  walkSegments.forEach(([p1, p2]) => {
    const dx = p2[0] - p1[0];
    const dz = p2[1] - p1[1];
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const cx = (p1[0] + p2[0]) / 2;
    const cz = (p1[1] + p2[1]) / 2;
    const wMesh = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, len + 2.2), walkMat);
    wMesh.position.set(cx, 0.04, cz);
    wMesh.rotation.y = angle;
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, len + 2.2), curbMat);
    curb.position.set(cx - 1.2, 0.1, cz);
    curb.rotation.y = angle;
    group.add(wMesh, curb);
  });

  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.6 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf2c6a6, roughness: 0.65 });
  const shortMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const animatedBalls = [];

  let ttPlayerIdx = 0;
  function addPlayer(px, pz, yaw, jerseyHex, isGirl = false) {
    const idx = ttPlayerIdx++;
    const { root: p, leftArm, rightArm } = createCollegeStudent(isGirl, idx);
    p.position.set(px, 0, pz);
    p.rotation.y = yaw;
    leftArm.rotation.x = -0.4;
    rightArm.rotation.x = -0.45;
    group.add(p);
  }

  function addCourtSign(cx, cz, title, bg) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 6), poleMat);
    post.position.set(cx, 1.1, cz);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(4.0, 0.8, 0.12),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(title, {
          width: 360, height: 72, bgColor: bg, textColor: '#ffffff', font: 'bold 26px sans-serif',
        }),
      })
    );
    board.position.set(cx, 2.2, cz);
    group.add(post, board);
  }

  // 3. TT Volleyball Court (Painted Grit Ground, x = 230, z = -120, 18m x 28m)
  const vx = 230;
  const vz = -120;
  const dirtMat = new THREE.MeshStandardMaterial({ map: createVolleyballCourtTexture(false), roughness: 0.92 });
  const vDirt = new THREE.Mesh(new THREE.BoxGeometry(18, 0.12, 28), dirtMat);
  vDirt.position.set(vx, 0.06, vz);
  vDirt.receiveShadow = true;
  group.add(vDirt);

  // White court lines + Net
  [[-7, 0, 0.16, 22], [7, 0, 0.16, 22], [0, -11, 14, 0.16], [0, 11, 14, 0.16]].forEach(([dx, dz, lw, ld]) => {
    const ln = new THREE.Mesh(new THREE.PlaneGeometry(lw, ld), whiteMat);
    ln.rotation.x = -Math.PI / 2;
    ln.position.set(vx + dx, 0.13, vz + dz);
    group.add(ln);
  });
  [-7.5, 7.5].forEach((dx) => {
    const np = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 8), poleMat);
    np.position.set(vx + dx, 1.25, vz);
    group.add(np);
  });
  const vNet = new THREE.Mesh(
    new THREE.PlaneGeometry(15.0, 1.0),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
  );
  vNet.position.set(vx, 2.0, vz);
  group.add(vNet);

  addPlayer(vx - 3.5, vz - 4, 0, 0xef4444, false);
  addPlayer(vx + 3.5, vz - 5, 0, 0xef4444, true);
  addPlayer(vx, vz - 2.5, 0, 0xef4444, false);
  addPlayer(vx - 3.5, vz + 4, Math.PI, 0x2563eb, true);
  addPlayer(vx + 3.5, vz + 5, Math.PI, 0x2563eb, false);
  addPlayer(vx, vz + 2.5, Math.PI, 0x2563eb, true);

  const vBall = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), new THREE.MeshStandardMaterial({ color: 0xfef08a }));
  vBall.position.set(vx, 2.8, vz);
  vBall.userData.dynamic = true;
  group.add(vBall);
  animatedBalls.push({ mesh: vBall, cx: vx, cz: vz, baseY: 2.6, ampZ: 3.5, speed: 3.1 });
  addCourtSign(vx, vz + 14.5, 'TT VOLLEYBALL COURT', '#9a3412');

  // 4. TT Basketball Court (Painted Court + Glass Backboards, x = 230, z = -164, 18m x 28m) + Green Warmup Strip
  const bx = 230;
  const bz = -164;
  const concMat = new THREE.MeshStandardMaterial({ color: 0x3b526b, roughness: 0.72 });
  const bSlab = new THREE.Mesh(new THREE.BoxGeometry(18, 0.12, 28), concMat);
  bSlab.position.set(bx, 0.06, bz);
  bSlab.receiveShadow = true;
  const bPainted = new THREE.Mesh(
    new THREE.PlaneGeometry(28, 18),
    new THREE.MeshStandardMaterial({ map: createBasketballCourtTexture(false), roughness: 0.72 })
  );
  bPainted.rotation.x = -Math.PI / 2;
  bPainted.rotation.z = Math.PI / 2;
  bPainted.position.set(bx, 0.14, bz);
  bPainted.receiveShadow = true;
  group.add(bSlab, bPainted);

  const glassBoardMat = new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.45, roughness: 0.08 });
  const netHoopMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.65, side: THREE.DoubleSide });
  [-1, 1].forEach((dir) => {
    const hz = bz + dir * 12.8;
    const hp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.6, 8), poleMat);
    hp.position.set(bx, 1.8, hz);
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 0.06), glassBoardMat);
    board.position.set(bx, 3.3, hz - dir * 0.4);
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.035, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0xf97316 })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.set(bx, 2.95, hz - dir * 0.75);
    const net = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.15, 0.42, 12, 1, true), netHoopMat);
    net.position.set(bx, 2.74, hz - dir * 0.75);
    group.add(hp, board, rim, net);
    collisionManager.addCenteredBox(bx, 1.8, hz, 0.5, 3.6, 0.5, 'exterior', 'TT Basketball Hoop');
  });

  addPlayer(bx - 2.5, bz - 4, 0.2, 0xfacc15, false);
  addPlayer(bx + 2.5, bz - 2, -0.3, 0xfacc15, true);
  addPlayer(bx - 2.0, bz + 3, Math.PI, 0xdc2626, false);
  addPlayer(bx + 2.2, bz + 4, Math.PI - 0.3, 0xdc2626, true);

  const bBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.6 })
  );
  bBall.position.set(bx, 1.2, bz);
  bBall.userData.dynamic = true;
  group.add(bBall);
  animatedBalls.push({ mesh: bBall, cx: bx, cz: bz, baseY: 0.9, ampZ: 4.5, speed: 2.7 });
  addCourtSign(bx, bz + 14.5, 'TT BASKETBALL COURT', '#1e3a8a');

  // Adjacent Green Warmup / Fitness Turf Strip (West of TT Basketball Court)
  const turf = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.12, 24),
    new THREE.MeshStandardMaterial({ color: 0x4ca638, roughness: 0.88 })
  );
  turf.position.set(217, 0.06, bz);
  group.add(turf);

  // 5. Kamdar Opticians (Walk-In Hexagonal Optical Shop at North-East: x = 235, z = -208)
  const kx = 235;
  const kz = -208;
  const shop = new THREE.Group();
  shop.position.set(kx, 0, kz);
  const kWallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
  const kRoofMat = new THREE.MeshStandardMaterial({ color: 0x7e22ce, roughness: 0.55 });
  const kWoodMat = new THREE.MeshStandardMaterial({ color: 0x6f4525, roughness: 0.72 });

  // Tiled floor & rotated hexagonal roof (flat face toward +Z)
  const kFloor = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 0.12, 6), kWoodMat);
  kFloor.rotation.y = Math.PI / 6;
  kFloor.position.y = 0.06;
  const kRoof = new THREE.Mesh(new THREE.CylinderGeometry(3.9, 3.9, 0.35, 6), kRoofMat);
  kRoof.rotation.y = Math.PI / 6;
  kRoof.position.y = 3.38;
  shop.add(kFloor, kRoof);

  // 5 solid hexagonal side/back walls + 1 front South wall with 2.2m open doorway
  const rApothem = 3.05;
  const sideLen = 3.52;
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3; // i = 0 is +Z front face!
    const wx = Math.sin(a) * rApothem;
    const wz = Math.cos(a) * rApothem;
    if (i === 0) {
      // Front South wall split around 2.0m doorway
      [-1.35, 1.35].forEach((ox) => {
        const fw = new THREE.Mesh(new THREE.BoxGeometry(0.9, 3.2, 0.22), kWallMat);
        fw.position.set(ox, 1.6, wz);
        shop.add(fw);
        collisionManager.addCenteredBox(kx + ox, 1.6, kz + wz, 0.9, 3.2, 0.3, 'exterior', 'Kamdar Opticians');
      });
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.7, 0.22), kWallMat);
      lintel.position.set(0, 2.85, wz);
      shop.add(lintel);
    } else {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(sideLen, 3.2, 0.22), kWallMat);
      sw.position.set(wx, 1.6, wz);
      sw.rotation.y = a;
      shop.add(sw);
      collisionManager.addCenteredBox(kx + wx, 1.6, kz + wz, 1.8, 3.2, 1.8, 'exterior', 'Kamdar Opticians');
    }
  }

  // Optical Counter & Cute Shopkeeper inside Kamdar Opticians
  const kCounter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.95, 0.7), kWoodMat);
  kCounter.position.set(0, 0.48, -1.2);
  shop.add(kCounter);
  addPlayer(0, -1.9, 0, 0x7e22ce, true);
  // Move that last added player into shop's local space? addPlayer adds to group at world coords:
  // Remove & re-position: let's add shopkeeper directly at world (kx, kz - 1.9) above or fix coordinates:
  group.children[group.children.length - 1].position.set(kx, 0, kz - 1.9);

  const kSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.85, 0.1),
    new THREE.MeshBasicMaterial({
      map: createSignTexture('KAMDAR OPTICIANS', {
        width: 384, height: 80, bgColor: '#7e22ce', textColor: '#ffffff', font: 'bold 30px sans-serif',
      }),
    })
  );
  kSign.position.set(0, 3.05, 3.22);
  shop.add(kSign);
  group.add(shop);

  group.userData.update = (dt, time) => {
    for (let i = 0; i < animatedBalls.length; i++) {
      const b = animatedBalls[i];
      const s = Math.sin(time * b.speed + i);
      b.mesh.position.y = b.baseY + Math.abs(Math.cos(time * b.speed + i)) * 1.4;
      b.mesh.position.z = b.cz + s * b.ampZ;
    }
  };

  return {
    group,
    landmarks: [
      { name: 'TT Volleyball Court', x: vx, z: vz, w: 18, d: 28, color: '#c28e5c' },
      { name: 'TT Basketball Court', x: bx, z: bz, w: 18, d: 28, color: '#3b526b' },
      { name: 'Kamdar Opticians', x: kx, z: kz, w: 7, d: 7, color: '#7e22ce', isHex: true },
    ],
  };
}
