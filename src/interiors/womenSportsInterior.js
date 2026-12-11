import * as THREE from 'three';
import { createSignTexture } from '../core/textures.js';
import { createCharacterHead } from '../core/characterFaces.js';
import { buildStairFlightWithRailings } from '../core/stairs.js';
import { createBadmintonCourtTexture, createTennisCourtTexture } from '../core/sportsTextures.js';

/**
 * ULTRA DELUXE 4-Floor VIT Women's Indoor Sports Complex:
 * - Floor 1: Grand Reception + 2 Badminton Courts + Indoor Tennis Court
 * - Floor 2: 4 Table Tennis Tables + 2 Pickleball Courts
 * - Floor 3: Taekwondo & Martial Arts Dojo (red/blue foam mats, punching bags, mirrors)
 * - Floor 4: Deluxe Board Games & Café Lounge (Chess, Ludo, Carrom Boards + Juice Bar)
 */
export function buildWomenSportsInterior(collisionManager) {
  const groupId = 'womenSportsComplex';
  const group = new THREE.Group();
  group.name = 'WomenSportsComplexInterior';
  group.visible = false;

  const W = 56;
  const D = 30;
  const floors = 4;
  const floorH = 4.4;
  const totalH = floors * floorH;

  const mapleMat = new THREE.MeshStandardMaterial({ color: 0xd9a773, roughness: 0.38 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe4e9f0, roughness: 0.72 });
  const tealMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xe8edf2, roughness: 0.45 });
  const netMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.65, side: THREE.DoubleSide });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.55 });

  group.add(new THREE.AmbientLight(0xf8fafc, 0.14));
  const dir = new THREE.DirectionalLight(0xfff5e4, 0.28);
  dir.position.set(12, totalH + 6, 8);
  group.add(dir);

  function addBox(w, h, d, x, y, z, mat, collide = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    group.add(m);
    if (collide) collisionManager.addCenteredBox(x, y, z, w, h, d, groupId, 'Sports Wall');
    return m;
  }

  function addWalkableSlab(minX, maxX, minZ, maxZ, yCenter, mat) {
    const w = maxX - minX;
    const d = maxZ - minZ;
    addBox(w, 0.22, d, (minX + maxX) / 2, yCenter, (minZ + maxZ) / 2, mat, false);
    collisionManager.addFloor(minX, maxX, minZ, maxZ, yCenter + 0.11, groupId);
  }

  function addStairFlight(xMin, xMax, zStart, zEnd, yStart, yEnd) {
    buildStairFlightWithRailings(group, collisionManager, xMin, xMax, zStart, zEnd, yStart, yEnd, groupId, 12);
  }

  // Outer perimeter shell
  addBox(W, totalH, 0.5, 0, totalH / 2, -D / 2, wallMat);
  addBox(W, totalH, 0.5, 0, totalH / 2, D / 2, wallMat);
  addBox(0.5, totalH, D, -W / 2, totalH / 2, 0, wallMat);
  addBox(0.5, totalH, D, W / 2, totalH / 2, 0, wallMat);

  // Central Glass Elevator (x = 22, z = 0)
  const liftX = 22;
  const liftZ = 0;
  const liftGlassMat = new THREE.MeshStandardMaterial({ color: 0x99f6e4, transparent: true, opacity: 0.35 });
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(3.2, totalH, 3.2), liftGlassMat);
  shaft.position.set(liftX, totalH / 2, liftZ);
  group.add(shaft);

  const liftTriggers = [];
  const floorTitles = [
    'FLOOR 1 • BADMINTON & INDOOR TENNIS',
    'FLOOR 2 • TABLE TENNIS & PICKLEBALL',
    'FLOOR 3 • TAEKWONDO DOJO',
    'FLOOR 4 • CHESS, LUDO, CARROM & CAFE',
  ];

  for (let f = 0; f < floors; f++) {
    const y = f * floorH;
    if (f === 0) {
      addWalkableSlab(-W / 2, W / 2, -D / 2, D / 2, 0, mapleMat);
    } else {
      // Split floor around West stairwell opening (x: -27.5..-22.0, z: -8..8)
      addWalkableSlab(-22.0, W / 2, -D / 2, D / 2, y, mapleMat);
      addWalkableSlab(-W / 2, -22.0, -D / 2, -8.0, y, mapleMat);
      addWalkableSlab(-W / 2, -22.0, 8.0, D / 2, y, mapleMat);
      // Safety railing along stairwell edge
      addBox(0.15, 1.0, 16, -22.0, y + 0.6, 0, tealMat, true);
    }

    // Wide Athletic Double-Flight Staircase (x: -27.4..-22.1, z: -7.5..8.0)
    if (f < floors - 1) {
      const yBase = y + 0.11;
      const yTop = (f + 1) * floorH + 0.11;
      const yMid = (yBase + yTop) / 2;
      addStairFlight(-27.3, -24.9, 8.0, -1.5, yBase, yMid, tealMat);
      addWalkableSlab(-27.5, -22.1, -7.5, -1.5, yMid - 0.11, mapleMat);
      addStairFlight(-24.6, -22.2, -1.5, 8.0, yMid, yTop, tealMat);
    }

    // Bright stadium lighting on every floor
    for (const lx of [-14, 0, 14]) {
      const pt = new THREE.PointLight(0xfffcf5, 22, 30, 1.4);
      pt.position.set(lx, y + 3.8, 0);
      group.add(pt);
    }

    // Floor directory sign
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 1.3),
      new THREE.MeshBasicMaterial({
        map: createSignTexture([floorTitles[f]], {
          width: 640,
          height: 88,
          bgColor: '#115e59',
          textColor: '#ffffff',
          font: 'bold 26px sans-serif',
        }),
      })
    );
    sign.position.set(0, y + 3.2, -D / 2 + 0.35);
    group.add(sign);

    // Elevator trigger pad
    const nextF = (f + 1) % floors;
    const pad = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.15, 20),
      new THREE.MeshBasicMaterial({ color: 0x14b8a6, side: THREE.DoubleSide })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(liftX - 2.4, y + 0.14, liftZ);
    group.add(pad);

    liftTriggers.push({
      id: `ws-lift-${f}`,
      position: new THREE.Vector3(liftX - 2.4, y + 0.11, liftZ),
      radius: 2.2,
      label: `Sports Complex Lift: Floor ${f + 1} → Floor ${nextF + 1}`,
      action: 'use-lift',
      targetPos: new THREE.Vector3(liftX - 2.4, nextF * floorH + 0.14, liftZ + 2.2),
    });

    if (f === 0) {
      // === FLOOR 1: 2 BADMINTON COURTS + 1 INDOOR TENNIS COURT WITH RACKETS & SHUTTLECOCKS ===
      const badmMat = new THREE.MeshStandardMaterial({ map: createBadmintonCourtTexture(), roughness: 0.62 });
      const rackRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.5, roughness: 0.3 });
      for (const cx of [-16, -2]) {
        const bCourt = new THREE.Mesh(new THREE.PlaneGeometry(11, 18), badmMat);
        bCourt.rotation.x = -Math.PI / 2;
        bCourt.position.set(cx, y + 0.135, -1);
        bCourt.receiveShadow = true;
        group.add(bCourt);
        // Net & tape
        const net = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 0.9), netMat);
        net.position.set(cx, y + 1.25, -1);
        group.add(net);
        for (const px of [cx - 5.4, cx + 5.4]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.65, 8), tealMat);
          post.position.set(px, y + 0.9, -1);
          group.add(post);
        }
        // Bench with Badminton Rackets & Shuttlecock
        addBox(0.55, 0.42, 2.6, cx - 5.9, y + 0.32, 3.0, woodMat, true);
        const rHead = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 6, 16), rackRedMat);
        rHead.position.set(cx - 5.85, y + 0.58, 3.4);
        rHead.rotation.x = Math.PI / 2;
        const shuttle = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.08, 8), whiteMat);
        shuttle.position.set(cx - 5.85, y + 0.58, 2.7);
        group.add(rHead, shuttle);
      }
      // Indoor Tennis Court (East-Center) + Seating Bench
      const tennisMat = new THREE.MeshStandardMaterial({ map: createTennisCourtTexture(), roughness: 0.62 });
      const tCourt = new THREE.Mesh(new THREE.PlaneGeometry(20, 12), tennisMat);
      tCourt.rotation.x = -Math.PI / 2;
      tCourt.rotation.z = Math.PI / 2;
      tCourt.position.set(12, y + 0.135, -1);
      tCourt.receiveShadow = true;
      const tNet = new THREE.Mesh(new THREE.PlaneGeometry(11.8, 1.0), netMat);
      tNet.position.set(12, y + 0.65, -1);
      addBox(8.5, 0.44, 0.75, 4, y + 0.33, 12.0, tealMat, true);
      group.add(tCourt, tNet);
    } else if (f === 1) {
      // === FLOOR 2: 4 TABLE TENNIS TABLES (NETS, PADDLES, BALLS) + 2 PICKLEBALL COURTS ===
      const ttBlueMat = new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.35 });
      const padRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
      const pingMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.28 });
      for (const [tx, tz] of [[-18, -5], [-9, -5], [-18, 5], [-9, 5]]) {
        addBox(2.74, 0.08, 1.52, tx, y + 0.88, tz, ttBlueMat, true);
        addBox(2.5, 0.75, 1.2, tx, y + 0.48, tz, tealMat, false);
        const ttNet = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.16), whiteMat);
        ttNet.rotation.y = Math.PI / 2;
        ttNet.position.set(tx, y + 1.0, tz);
        const pad1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.015, 12), padRedMat);
        pad1.position.set(tx - 0.7, y + 0.93, tz + 0.3);
        const pBall = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), pingMat);
        pBall.position.set(tx, y + 1.02, tz - 0.15);
        group.add(ttNet, pad1, pBall);
      }
      // 2 Pickleball Courts
      const pbMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.65 });
      for (const px of [4, 14]) {
        addBox(7.5, 0.04, 15, px, y + 0.13, 0, pbMat, false);
        const pNet = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 0.88), netMat);
        pNet.position.set(px, y + 0.58, 0);
        group.add(pNet);
      }
    } else if (f === 2) {
      // === FLOOR 3: TAEKWONDO & MARTIAL ARTS DOJO ===
      const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.72 });
      const blueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.72 });
      for (let mx = -20; mx <= 12; mx += 4) {
        for (let mz = -10; mz <= 10; mz += 4) {
          const isRed = (Math.round(mx / 4) + Math.round(mz / 4)) % 2 === 0;
          addBox(3.9, 0.08, 3.9, mx, y + 0.14, mz, isRed ? redMat : blueMat, false);
        }
      }
      // Hanging Punching Bags
      for (const bx of [-16, -10, -4]) {
        const bag = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.6, 12), redMat);
        bag.position.set(bx, y + 2.4, -10.5);
        group.add(bag);
      }
      // Taekwondo Athletes in Sculpted White Dobok
      const beltMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
      const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.5 });
      const dobokTorsoGeo = new THREE.CapsuleGeometry(0.16, 0.42, 8, 14);
      const dobokLegGeo = new THREE.CapsuleGeometry(0.075, 0.54, 6, 12);
      const dobokArmGeo = new THREE.CapsuleGeometry(0.055, 0.34, 6, 10);
      const handFootGeo = new THREE.SphereGeometry(0.065, 10, 10);
      const beltRingGeo = new THREE.TorusGeometry(0.17, 0.032, 8, 20);
      const lapelGeo = new THREE.CylinderGeometry(0.11, 0.09, 0.14, 10);
      for (const [ax, az, rot] of [[-6, 0, Math.PI / 2], [-2, 0, -Math.PI / 2], [4, -4, 0]]) {
        const ath = new THREE.Group();
        const torso = new THREE.Mesh(dobokTorsoGeo, whiteMat);
        torso.position.y = 0.96;
        torso.scale.set(1.1, 1.0, 0.72);
        const vNeck = new THREE.Mesh(lapelGeo, beltMat);
        vNeck.position.set(0, 1.24, 0.05);
        vNeck.scale.set(1.0, 1.0, 0.55);
        const belt = new THREE.Mesh(beltRingGeo, beltMat);
        belt.rotation.x = Math.PI / 2;
        belt.position.y = 0.82;
        belt.scale.set(1.08, 0.76, 1.0);
        for (const sx of [-0.11, 0.11]) {
          const leg = new THREE.Mesh(dobokLegGeo, whiteMat);
          leg.position.set(sx, 0.40, 0);
          const foot = new THREE.Mesh(handFootGeo, skinMat);
          foot.position.set(sx, 0.05, 0.04);
          foot.scale.set(0.85, 0.55, 1.35);
          ath.add(leg, foot);
        }
        for (const [sx, rz, rx] of [[-0.24, 0.2, -0.35], [0.24, -0.2, -0.35]]) {
          const arm = new THREE.Mesh(dobokArmGeo, whiteMat);
          arm.position.set(sx, 1.02, 0.12);
          arm.rotation.set(rx, 0, rz);
          const fist = new THREE.Mesh(handFootGeo, skinMat);
          fist.position.set(sx * 1.1, 0.88, 0.26);
          ath.add(arm, fist);
        }
        const head = createCharacterHead('female', 0xf1c27d, { hairStyle: 'ponytail' });
        head.position.y = 1.44;
        ath.add(torso, vNeck, belt, head);
        ath.position.set(ax, y + 0.14, az);
        ath.rotation.y = rot;
        group.add(ath);
      }
    } else {
      // === FLOOR 4: DELUXE BOARD GAMES (CHESS, LUDO, CARROM) & JUICE BAR ===
      const ludoColors = [0xef4444, 0x22c55e, 0x3b82f6, 0xeab308];
      // 3 Chess Tables (West)
      for (const cz of [-7, 0, 7]) {
        addBox(1.5, 0.75, 1.5, -16, y + 0.48, cz, woodMat, true);
        addBox(0.95, 0.06, 0.95, -16, y + 0.88, cz, whiteMat, false);
        for (let r = 0; r < 4; r++) {
          for (let c = 0; c < 4; c++) {
            if ((r + c) % 2 === 0) {
              addBox(0.2, 0.07, 0.2, -16.3 + c * 0.2, y + 0.89, cz - 0.3 + r * 0.2, tealMat, false);
            }
          }
        }
      }
      // 3 Ludo Tables (Center-West)
      for (const lz of [-7, 0, 7]) {
        addBox(1.5, 0.75, 1.5, -6, y + 0.48, lz, woodMat, true);
        const ludoBase = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.95), whiteMat);
        ludoBase.position.set(-6, y + 0.88, lz);
        group.add(ludoBase);
        [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]].forEach(([ox, oz], idx) => {
          const quad = new THREE.Mesh(
            new THREE.BoxGeometry(0.36, 0.07, 0.36),
            new THREE.MeshStandardMaterial({ color: ludoColors[idx] })
          );
          quad.position.set(-6 + ox, y + 0.89, lz + oz);
          group.add(quad);
        });
      }
      // 3 Carrom Boards (Center-East)
      for (const kz of [-7, 0, 7]) {
        addBox(1.5, 0.75, 1.5, 4, y + 0.48, kz, woodMat, true);
        addBox(1.1, 0.08, 1.1, 4, y + 0.88, kz, woodMat, false);
        addBox(0.92, 0.09, 0.92, 4, y + 0.89, kz, new THREE.MeshStandardMaterial({ color: 0xfef3c7 }), false);
      }
      // Deluxe Juice & Snack Bar (East)
      addBox(2.2, 1.05, 10, 14, y + 0.62, 0, tealMat, true);
      addBox(2.4, 0.1, 10.2, 14, y + 1.15, 0, whiteMat, false);
    }
  }

  // Finished ceiling roof slab
  addBox(W, 0.3, D, 0, totalH, 0, wallMat, false);

  // Exit Pad at North Entrance
  const exitPad = new THREE.Mesh(
    new THREE.RingGeometry(1.0, 1.35, 24),
    new THREE.MeshBasicMaterial({ color: 0x14b8a6, side: THREE.DoubleSide })
  );
  exitPad.rotation.x = -Math.PI / 2;
  exitPad.position.set(0, 0.14, -D / 2 + 1.8);
  group.add(exitPad);

  return {
    group,
    spawnPoint: new THREE.Vector3(0, 0.15, -D / 2 + 3.6),
    spawnYaw: 0,
    bounds: { minX: -W / 2 + 0.8, maxX: W / 2 - 0.8, minZ: -D / 2 + 0.8, maxZ: D / 2 - 0.8 },
    cameraBounds: { minX: -W / 2 + 0.6, maxX: W / 2 - 0.6, minY: 0.6, maxY: totalH - 0.4, minZ: -D / 2 + 0.6, maxZ: D / 2 - 0.6 },
    exitTrigger: {
      id: 'women-sports-exit',
      position: new THREE.Vector3(0, 0.15, -D / 2 + 1.8),
      radius: 2.4,
      label: "Exit VIT Women's Indoor Sports Complex",
      action: 'exit-interior',
    },
    liftTriggers,
    update() {},
  };
}
