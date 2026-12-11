import * as THREE from 'three';
import { createRoadLaneTexture, createSignTexture } from '../core/textures.js';
import { createBasketballCourtTexture, createTennisCourtTexture, createVolleyballCourtTexture } from '../core/sportsTextures.js';
import { createDoubleDoorGate } from '../core/doors.js';
import { createCollegeStudent } from '../core/realisticCharacters.js';

/**
 * Builds the Sports Grounds & Buildings North/East of Anna Auditorium (from OSM map):
 * - Yunus Avenue + Chandra Avenue North extension
 * - VIT Univ Estates Office & CTS
 * - Anna Audi Volleyball Court (dirt ground, net, players)
 * - Anna Audi Basketball Court 1 & Court 2 (concrete ground, hoops, players)
 * - Anna Audi Tennis Court (acrylic concrete court, net, fence, players)
 */
export function buildAnnaAudiSportsComplex(collisionManager) {
  const group = new THREE.Group();
  group.name = 'AnnaAudiSportsComplex';

  // 1. Yunus Avenue (x = 58, z: -158..-86) & Chandra Avenue North Extension (x = -64, z: -220..-140)
  function addRoad(w, len, x, z) {
    const tex = createRoadLaneTexture(Math.max(1, Math.round(len / 10)));
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, len),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86 })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.017, z);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  addRoad(6.5, 74, 58, -122);    // Yunus Avenue
  addRoad(8.0, 82, -64, -180);   // Chandra Avenue North extension

  // 2. VIT Univ Estates Office & CTS (x = 52, z = -162)
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xeae2ce, roughness: 0.78 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xd4c3a4, roughness: 0.7 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1a2733, roughness: 0.18, metalness: 0.65 });

  const estW = 46;
  const estH = 8.4;
  const estD = 10;
  const estates = new THREE.Mesh(new THREE.BoxGeometry(estW, estH, estD), wallMat);
  estates.position.set(52, estH / 2, -162);
  estates.castShadow = true;
  estates.receiveShadow = true;
  group.add(estates);
  collisionManager.addObject(estates, 'exterior', 'VIT Univ Estates Office & CTS');

  [4.2, 8.3].forEach((cy) => {
    const band = new THREE.Mesh(new THREE.BoxGeometry(estW + 0.5, 0.28, estD + 0.5), trimMat);
    band.position.set(52, cy, -162);
    group.add(band);
  });
  for (let fl = 0; fl < 2; fl++) {
    const wy = 2.1 + fl * 3.8;
    for (let wx = 32; wx <= 72; wx += 4.5) {
      if (fl === 0 && Math.abs(wx - 52) < 3.5) continue;
      const wS = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.6, 0.2), glassMat);
      wS.position.set(wx, wy, -156.95);
      const wN = wS.clone();
      wN.position.z = -167.05;
      group.add(wS, wN);
    }
  }
  const estDoor = createDoubleDoorGate({ width: 4.0, height: 3.0, style: 'glass-brass' });
  estDoor.position.set(52, 0, -156.95);
  const estSign = new THREE.Mesh(
    new THREE.PlaneGeometry(11.5, 1.15),
    new THREE.MeshBasicMaterial({
      map: createSignTexture('VIT UNIV ESTATES OFFICE & CTS', {
        width: 576, height: 64, bgColor: '#1e3a8a', textColor: '#fef08a', font: 'bold 30px sans-serif',
      }),
    })
  );
  estSign.position.set(52, 3.52, -156.82);
  group.add(estDoor, estSign);

  // Shared Player Builder + Animated Balls
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd69e72, roughness: 0.75 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
  const shortMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.6 });
  const animatedBalls = [];

  let playerIdx = 0;
  function addPlayer(px, pz, yaw, jerseyColor, hasRacket = false) {
    const idx = playerIdx++;
    const { root: p, leftArm, rightArm } = createCollegeStudent(idx % 3 === 1, idx);
    p.position.set(px, 0, pz);
    p.rotation.y = yaw;
    leftArm.rotation.x = -0.35;
    rightArm.rotation.x = -0.45;
    if (hasRacket) {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 8), poleMat);
      handle.position.set(0.02, -0.42, 0.14);
      handle.rotation.x = 1.1;
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.15, 0.018, 8, 16),
        new THREE.MeshStandardMaterial({ color: jerseyColor, roughness: 0.5 })
      );
      rim.position.set(0.02, -0.44, 0.38);
      rightArm.add(handle, rim);
    }
    group.add(p);
  }

  function addCourtFloodlights(cx, cz, hw, hd) {
    [[-hw - 0.8, -hd / 2], [hw + 0.8, hd / 2]].forEach(([dx, dz]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 7.5, 8), poleMat);
      pole.position.set(cx + dx, 3.75, cz + dz);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.35, 0.25), whiteMat);
      lamp.position.set(cx + dx, 7.5, cz + dz);
      group.add(pole, lamp);
    });
  }

  function addCourtSign(cx, cz, title, bg) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 6), poleMat);
    post.position.set(cx, 1.1, cz);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.85, 0.12),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(title, {
          width: 384, height: 80, bgColor: bg, textColor: '#ffffff', font: 'bold 26px sans-serif',
        }),
      })
    );
    board.position.set(cx, 2.2, cz);
    group.add(post, board);
  }

  // 3. Anna Audi Volleyball Court (Painted Grit Ground, x = -26, z = -196, 34m x 30m)
  const vx = -26;
  const vz = -196;
  const dirtMat = new THREE.MeshStandardMaterial({ map: createVolleyballCourtTexture(false), roughness: 0.92 });
  const dirtBase = new THREE.Mesh(new THREE.BoxGeometry(34, 0.12, 30), dirtMat);
  dirtBase.position.set(vx, 0.06, vz);
  dirtBase.receiveShadow = true;
  group.add(dirtBase);

  // White boundary lines on dirt court
  const vLineN = new THREE.Mesh(new THREE.PlaneGeometry(24, 0.18), whiteMat);
  vLineN.rotation.x = -Math.PI / 2;
  vLineN.position.set(vx, 0.13, vz - 9);
  const vLineS = vLineN.clone();
  vLineS.position.z = vz + 9;
  const vLineW = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 18), whiteMat);
  vLineW.rotation.x = -Math.PI / 2;
  vLineW.position.set(vx - 12, 0.13, vz);
  const vLineE = vLineW.clone();
  vLineE.position.x = vx + 12;
  group.add(vLineN, vLineS, vLineW, vLineE);

  // Volleyball Net & Poles
  [-12.6, 12.6].forEach((dx) => {
    const np = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 8), poleMat);
    np.position.set(vx + dx, 1.3, vz);
    group.add(np);
  });
  const vNet = new THREE.Mesh(
    new THREE.PlaneGeometry(25.2, 1.0),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
  );
  vNet.position.set(vx, 2.0, vz);
  group.add(vNet);

  // 6 Volleyball Players (3 vs 3) + Animated Volleyball
  addPlayer(vx - 5, vz - 4, 0, 0xef4444);
  addPlayer(vx, vz - 3, 0, 0xef4444);
  addPlayer(vx + 5, vz - 5, 0, 0xef4444);
  addPlayer(vx - 5, vz + 4, Math.PI, 0x2563eb);
  addPlayer(vx, vz + 3, Math.PI, 0x2563eb);
  addPlayer(vx + 5, vz + 5, Math.PI, 0x2563eb);

  const vBall = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), new THREE.MeshStandardMaterial({ color: 0xfef08a }));
  vBall.position.set(vx, 2.8, vz);
  vBall.userData.dynamic = true;
  group.add(vBall);
  animatedBalls.push({ mesh: vBall, cx: vx, cz: vz, baseY: 2.7, ampZ: 3.5, speed: 3.2 });

  addCourtFloodlights(vx, vz, 17, 15);
  addCourtSign(vx, vz + 15.5, 'ANNA AUDI VOLLEYBALL COURT', '#9a3412');

  // 4. Concrete Basketball Courts (Court 1 at x = 34, z = -124; Court 2 at x = 12, z = -196)
  function buildBasketballCourt(bx, bz, w, d, title) {
    const bbTex = createBasketballCourtTexture(false);
    const slabMat = new THREE.MeshStandardMaterial({ map: bbTex, roughness: 0.72 });
    const slab = new THREE.Mesh(new THREE.PlaneGeometry(d, w), slabMat);
    slab.rotation.x = -Math.PI / 2;
    slab.rotation.z = Math.PI / 2;
    slab.position.set(bx, 0.14, bz);
    slab.receiveShadow = true;
    const basePlinth = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.13, d),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 })
    );
    basePlinth.position.set(bx, 0.065, bz);
    group.add(basePlinth, slab);

    const glassBoardMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.45,
      roughness: 0.08,
    });
    const hoopNetMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.65, side: THREE.DoubleSide });
    [-1, 1].forEach((dir) => {
      // Basketball Hoop Pole, Glass Backboard, Orange Rim & Net Cone
      const hz = bz + dir * (d / 2 - 1.2);
      const hp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.6, 8), poleMat);
      hp.position.set(bx, 1.8, hz);
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 0.06), glassBoardMat);
      board.position.set(bx, 3.3, hz - dir * 0.4);
      const bBorder = new THREE.Mesh(new THREE.BoxGeometry(1.86, 1.16, 0.03), whiteMat);
      bBorder.position.set(bx, 3.3, hz - dir * 0.37);
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.28, 0.035, 8, 16),
        new THREE.MeshStandardMaterial({ color: 0xf97316 })
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.set(bx, 2.95, hz - dir * 0.75);
      const net = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.15, 0.42, 12, 1, true), hoopNetMat);
      net.position.set(bx, 2.74, hz - dir * 0.75);
      group.add(hp, bBorder, board, rim, net);
      collisionManager.addCenteredBox(bx, 1.8, hz, 0.5, 3.6, 0.5, 'exterior', 'Basketball Hoop');
    });

    // 4 Basketball Players + Animated Ball
    addPlayer(bx - 2.5, bz - 4, 0.2, 0xfacc15);
    addPlayer(bx + 2.5, bz - 2, -0.3, 0xfacc15);
    addPlayer(bx - 2.0, bz + 3, Math.PI, 0xdc2626);
    addPlayer(bx + 2.2, bz + 4, Math.PI - 0.3, 0xdc2626);

    const bBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.6 })
    );
    bBall.position.set(bx, 1.2, bz);
    bBall.userData.dynamic = true;
    group.add(bBall);
    animatedBalls.push({ mesh: bBall, cx: bx, cz: bz, baseY: 0.9, ampZ: 5.0, speed: 2.6 });

    addCourtFloodlights(bx, bz, w / 2, d / 2);
    addCourtSign(bx, bz + d / 2 + 0.6, title, '#1e3a8a');
  }

  buildBasketballCourt(34, -124, 18, 30, 'BASKETBALL COURT 1');
  buildBasketballCourt(12, -196, 22, 32, 'BASKETBALL COURT 2');

  // 5. Anna Audi Tennis Court (Acrylic Hard Court w/ Lines & Fencing, x = 54, z = -196, 36m x 30m)
  const tx = 54;
  const tz = -196;
  const tOuter = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 30),
    new THREE.MeshStandardMaterial({ map: createTennisCourtTexture(), roughness: 0.7 })
  );
  tOuter.rotation.x = -Math.PI / 2;
  tOuter.position.set(tx, 0.14, tz);
  tOuter.receiveShadow = true;
  const tBase = new THREE.Mesh(
    new THREE.BoxGeometry(36, 0.13, 30),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 })
  );
  tBase.position.set(tx, 0.065, tz);
  group.add(tBase, tOuter);

  // Tennis Net & Poles
  [-6.8, 6.8].forEach((dz) => {
    const tp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 8), poleMat);
    tp.position.set(tx, 0.6, tz + dz);
    group.add(tp);
  });
  const tNet = new THREE.Mesh(
    new THREE.PlaneGeometry(0.08, 13.6),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })
  );
  tNet.rotation.y = Math.PI / 2;
  tNet.position.set(tx, 0.75, tz);
  // Actually net spans along Z (13.6m) at x = tx
  const tNetMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.95, 13.6),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.75 })
  );
  tNetMesh.position.set(tx, 0.65, tz);
  group.add(tNetMesh);

  // 4 Tennis Players with Rackets + Animated Tennis Ball
  addPlayer(tx - 7, tz - 3, Math.PI / 2, 0xffffff, true);
  addPlayer(tx - 7, tz + 3, Math.PI / 2, 0x38bdf8, true);
  addPlayer(tx + 7, tz - 3, -Math.PI / 2, 0xfacc15, true);
  addPlayer(tx + 7, tz + 3, -Math.PI / 2, 0xf43f5e, true);

  const tBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xa3e635 })
  );
  tBall.position.set(tx, 1.4, tz);
  tBall.userData.dynamic = true;
  group.add(tBall);
  animatedBalls.push({ mesh: tBall, cx: tx, cz: tz, baseY: 1.3, ampZ: 0, ampX: 6.5, speed: 4.0 });

  addCourtFloodlights(tx, tz, 18, 15);
  addCourtSign(tx, tz + 15.5, 'ANNA AUDI TENNIS COURT', '#0f766e');

  group.userData.update = (dt, time) => {
    for (let i = 0; i < animatedBalls.length; i++) {
      const b = animatedBalls[i];
      const s = Math.sin(time * b.speed + i);
      b.mesh.position.y = b.baseY + Math.abs(Math.cos(time * b.speed + i)) * 1.4;
      b.mesh.position.z = b.cz + s * (b.ampZ || 0);
      b.mesh.position.x = b.cx + s * (b.ampX || 0);
    }
  };

  return {
    group,
    landmarks: [
      { name: 'Volleyball Court', x: vx, z: vz, w: 34, d: 30, color: '#c28e5c' },
      { name: 'Basketball Court 2', x: 12, z: -196, w: 22, d: 32, color: '#3b526b' },
      { name: 'Tennis Court', x: tx, z: tz, w: 36, d: 30, color: '#15803d' },
      { name: 'Basketball Court 1', x: 34, z: -124, w: 18, d: 30, color: '#3b526b' },
      { name: 'Estates Office & CTS', x: 52, z: -162, w: 46, d: 10, color: '#dfd5c3' },
    ],
  };
}
