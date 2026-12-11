import * as THREE from 'three';
import { createSignTexture, createMarbleFloorTexture, createWoodTexture } from '../core/textures.js';
import { createCollegeStudent } from '../core/realisticCharacters.js';
import { buildStairFlightWithRailings } from '../core/stairs.js';
import { createHingedDoor } from '../core/doors.js';
import {
  addCorridorWaterDispenser,
  addHostelTVAndRecLounge,
  addMessKitchenStation,
  addOfficeChair,
  addSpinningCeilingFan,
  addWashroomPolish,
} from './labBuilder.js';

/**
 * ULTRA DELUXE 5-Floor Mother Teresa Block (Girls Hostel) Interior:
 * - Floor 1: Grand Marble Chandelier Lobby, Warden Reception, Velvet Lounge,
 *   Deluxe Dining Mess Hall, Study Lounge, and Open Courtyard Garden with Swings!
 * - Floors 2–5: Luxury Pastel & Wood Corridors with 16 Deluxe Girls Rooms per floor
 *   (beds, colorful quilts, study desks, lamps, wardrobes, AC units).
 * - Central Glass & Gold Elevator connecting all 5 floors.
 */
export function buildMotherTeresaInterior(collisionManager) {
  const groupId = 'motherTeresaHostel';
  const group = new THREE.Group();
  group.name = 'MotherTeresaHostelInterior';
  group.visible = false;

  const W = 64;
  const D = 46;
  const floors = 5;
  const floorH = 4.2;
  const totalH = floors * floorH;

  const marbleMat = new THREE.MeshStandardMaterial({ map: createMarbleFloorTexture(8, 6), color: 0xe6dfd6, roughness: 0.28, metalness: 0.08 });
  const warmFloorMat = new THREE.MeshStandardMaterial({ map: createWoodTexture(10, 8), roughness: 0.38 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe8dfd5, roughness: 0.72 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3, metalness: 0.6 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.5 });
  const velvetMat = new THREE.MeshStandardMaterial({ color: 0xbe185d, roughness: 0.7 });
  const tealMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.65 });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.9 });

  group.add(new THREE.AmbientLight(0xfff4e0, 0.14));
  const sunLight = new THREE.DirectionalLight(0xfff5e4, 0.28);
  sunLight.position.set(10, totalH + 6, 10);
  group.add(sunLight);

  function addBox(w, h, d, x, y, z, mat, collide = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    group.add(m);
    if (collide) collisionManager.addCenteredBox(x, y, z, w, h, d, groupId, 'MT Wall');
    return m;
  }

  function addWalkableSlab(minX, maxX, minZ, maxZ, yCenter, mat) {
    const w = maxX - minX;
    const d = maxZ - minZ;
    addBox(w, 0.24, d, (minX + maxX) / 2, yCenter, (minZ + maxZ) / 2, mat, false);
    collisionManager.addFloor(minX, maxX, minZ, maxZ, yCenter + 0.12, groupId);
  }

  function addStairFlight(xMin, xMax, zStart, zEnd, yStart, yEnd) {
    buildStairFlightWithRailings(group, collisionManager, xMin, xMax, zStart, zEnd, yStart, yEnd, groupId, 12);
  }

  // Outer perimeter shell
  addBox(W, totalH, 0.5, 0, totalH / 2, -D / 2, wallMat);
  addBox(W, totalH, 0.5, 0, totalH / 2, D / 2, wallMat);
  addBox(0.5, totalH, D, -W / 2, totalH / 2, 0, wallMat);
  addBox(0.5, totalH, D, W / 2, totalH / 2, 0, wallMat);

  // Central Glass & Gold Elevator Shaft (x = 24, z = 0)
  const liftX = 24;
  const liftZ = 0;
  const liftGlassMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.35, roughness: 0.1 });
  const liftShaft = new THREE.Mesh(new THREE.BoxGeometry(3.4, totalH, 3.4), liftGlassMat);
  liftShaft.position.set(liftX, totalH / 2, liftZ);
  group.add(liftShaft);

  const liftTriggers = [];
  const swingPivots = [];
  const fanSpinners = [];
  const winGlassMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, roughness: 0.1, metalness: 0.25 });
  const curtainMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.82 });
  const roomLedMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff8eb, emissiveIntensity: 0.9 });
  const socketMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  const porcelainMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.14, metalness: 0.9 });
  const mirrorMat = new THREE.MeshStandardMaterial({ color: 0xcbe6f7, roughness: 0.06, metalness: 0.92, envMapIntensity: 1.9 });
  const stallMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.55 });

  for (let f = 0; f < floors; f++) {
    const y = f * floorH;
    // Floor slab with registered walkable collision floors
    if (f === 0) {
      addBox(W, 0.12, D, 0, 0.06, 0, marbleMat, false);
      collisionManager.addFloor(-W / 2, W / 2, -D / 2, D / 2, 0.12, groupId);
    } else {
      // North & South wings + West wing + East wing around central lightwell & stairwell (x: 12..20.5, z: -9..9)
      addWalkableSlab(-W / 2, W / 2, -D / 2, -10, y, warmFloorMat);
      addWalkableSlab(-W / 2, W / 2, 10, D / 2, y, warmFloorMat);
      addWalkableSlab(-W / 2, -16, -10, 10, y, warmFloorMat);
      addWalkableSlab(10, 12, -10, 10, y, warmFloorMat);
      addWalkableSlab(20.5, W / 2, -10, 10, y, warmFloorMat);
      addWalkableSlab(12, 20.5, 8.2, 10, y, warmFloorMat);
      addWalkableSlab(12, 20.5, -10, -8.2, y, warmFloorMat);
      // Gold atrium railings around central lightwell (x: -16..10, z: -10..10)
      addBox(26, 1.0, 0.15, -3, y + 0.6, -10, goldMat, true);
      addBox(26, 1.0, 0.15, -3, y + 0.6, 10, goldMat, true);
      addBox(0.15, 1.0, 20, -16, y + 0.6, 0, goldMat, true);
      addBox(0.15, 1.0, 20, 10, y + 0.6, 0, goldMat, true);
    }

    // Grand Double-Flight Marble Staircase connecting Floor f to Floor f + 1 (x: 12.2..20.3, z: -8..8)
    if (f < floors - 1) {
      const yTop = (f + 1) * floorH + 0.12;
      const yBase = y + 0.12;
      const yMid = (yBase + yTop) / 2;
      addStairFlight(12.4, 15.8, 8.0, -2.0, yBase, yMid, marbleMat);
      addWalkableSlab(12.2, 20.3, -8.0, -2.0, yMid - 0.12, marbleMat);
      addStairFlight(16.6, 20.1, -2.0, 8.0, yMid, yTop, marbleMat);
    }

    // Warm chandelier & corridor lighting per floor (physical falloff without washing out floors)
    [-16, 14].forEach((lx) => {
      const flLight = new THREE.PointLight(0xfff2dc, 18, 32, 1.35);
      flLight.position.set(lx, y + 3.6, 0);
      group.add(flLight);
    });

    // Lift trigger pad on each floor (cycle up, top goes back to Ground)
    const nextF = (f + 1) % floors;
    const pad = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.15, 20),
      new THREE.MeshBasicMaterial({ color: 0xeab308, side: THREE.DoubleSide })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(liftX - 2.6, y + 0.14, liftZ);
    group.add(pad);

    liftTriggers.push({
      id: `mt-lift-${f}`,
      position: new THREE.Vector3(liftX - 2.6, y + 0.12, liftZ),
      radius: 2.2,
      label: `Mother Teresa Lift: Floor ${f + 1} → Floor ${nextF + 1}`,
      action: 'use-lift',
      targetPos: new THREE.Vector3(liftX - 2.6, nextF * floorH + 0.15, liftZ + 2.4),
    });

    if (f === 0) {
      // === FLOOR 1: GRAND LOBBY, MESS HALL, STUDY LOUNGE & COURTYARD SWINGS ===
      const welcomeSign = new THREE.Mesh(
        new THREE.PlaneGeometry(10, 1.6),
        new THREE.MeshBasicMaterial({
          map: createSignTexture(['MOTHER TERESA BLOCK', 'DELUXE GIRLS HOSTEL'], {
            width: 512,
            height: 112,
            bgColor: '#7c2d12',
            textColor: '#fef08a',
            font: 'bold 28px Georgia, serif',
          }),
        })
      );
      welcomeSign.position.set(0, 3.2, -D / 2 + 0.35);
      group.add(welcomeSign);

      // Sculpted Crystal & Gold Chandelier in Grand Lobby (z = 16)
      const chand = new THREE.Group();
      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.06, 8, 24), goldMat);
      ring1.rotation.x = Math.PI / 2;
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.05, 8, 18), goldMat);
      ring2.rotation.x = Math.PI / 2;
      ring2.position.y = -0.35;
      const coreGlow = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      coreGlow.position.y = -0.2;
      chand.add(ring1, ring2, coreGlow);
      chand.position.set(0, 3.7, 16);
      group.add(chand);

      // Warden Reception Desk (x = 14, z = 16)
      addBox(5.2, 1.05, 1.2, 14, 0.52, 16, woodMat, true);
      const { root: warden } = createCollegeStudent(true, 0);
      warden.position.set(14, 0, 14.8);
      group.add(warden);

      // Velvet Lounge Sofas
      for (const sx of [-12, -5]) {
        addBox(3.4, 0.55, 1.1, sx, 0.28, 16, velvetMat, true);
        addBox(3.4, 0.5, 0.25, sx, 0.72, 16.45, velvetMat, false);
      }

      // Open Courtyard Garden in Center (x: -15..9, z: -9..9) with Grass, Flowers & Swings!
      const cGrass = new THREE.Mesh(new THREE.BoxGeometry(24, 0.14, 18), grassMat);
      cGrass.position.set(-3, 0.1, 0);
      group.add(cGrass);
      for (const sx of [-9, 2]) {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 8), goldMat);
        bar.rotation.z = Math.PI / 2;
        bar.position.set(sx, 2.7, 0);
        group.add(bar);
        for (const lx of [sx - 1.5, sx + 1.5]) {
          for (const a of [-0.24, 0.24]) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.8, 8), goldMat);
            leg.position.set(lx, 1.35, Math.sin(a) * 1.2);
            leg.rotation.x = a;
            group.add(leg);
          }
        }
        const piv = new THREE.Group();
        piv.position.set(sx, 2.7, 0);
        for (const rx of [-0.5, 0.5]) {
          const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.9, 6), woodMat);
          rope.position.set(rx, -0.95, 0);
          piv.add(rope);
        }
        const seat = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.42), woodMat);
        seat.position.set(0, -1.9, 0);
        piv.add(seat);
        piv.userData.phase = sx;
        swingPivots.push(piv);
        group.add(piv);
      }

      // Deluxe Girls Dining Mess Hall (North-West wing) + Commercial Kitchen Station & Water Dispenser
      addMessKitchenStation(group, collisionManager, -15, 0.12, -21.2, 0, groupId);
      addCorridorWaterDispenser(group, collisionManager, 21.5, 0.12, 13.5, groupId);
      for (let mx = -24; mx <= -6; mx += 6) {
        addBox(3.6, 0.75, 1.3, mx, 0.4, -17, woodMat, true);
        [-1.1, 0, 1.1].forEach((dx) => {
          addBox(0.46, 0.06, 0.46, mx + dx, 0.52, -18.2, tealMat, false);
          addBox(0.44, 0.42, 0.06, mx + dx, 0.74, -18.42, tealMat, false);
          addBox(0.46, 0.06, 0.46, mx + dx, 0.52, -15.8, tealMat, false);
          addBox(0.44, 0.42, 0.06, mx + dx, 0.74, -15.58, tealMat, false);
          const trayN = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.03, 10), chromeMat);
          trayN.position.set(mx + dx, 0.8, -17.36);
          const trayS = trayN.clone();
          trayS.position.z = -16.64;
          group.add(trayN, trayS);
        });
      }
      addHostelTVAndRecLounge(group, collisionManager, -23.0, 0.12, 16.0, groupId);
    } else {
      // === FLOORS 2–5: DELUXE GIRLS HOSTEL ROOMS (16 Rooms per Floor) + WEST WASHROOM SUITE ===
      const quiltColors = [0xf43f5e, 0xa855f7, 0x14b8a6, 0xf59e0b];
      const quiltMats = quiltColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }));

      for (let i = 0; i < 8; i++) {
        const rx = -28 + i * 7.2;
        for (const [rz, side] of [[-17.5, 1], [17.5, -1]]) {
          // Room partition walls
          addBox(0.2, floorH - 0.3, 9.5, rx - 3.5, y + floorH / 2, rz, wallMat, true);
          // 2 Cozy Beds with colorful quilts & pillows
          for (const bxOff of [-1.8, 1.4]) {
            addBox(1.1, 0.45, 2.1, rx + bxOff, y + 0.35, rz - side * 2.2, woodMat, true);
            addBox(1.0, 0.14, 1.6, rx + bxOff, y + 0.62, rz - side * 2.0, quiltMats[(i + f) % quiltMats.length], false);
            addBox(0.75, 0.14, 0.45, rx + bxOff, y + 0.66, rz - side * 2.9, marbleMat, false);
          }
          // Study Desk, Ergonomic Chair, Bookshelf, Wardrobe, Curtained Window, Socket, Light & Fan
          addBox(1.6, 0.75, 0.75, rx, y + 0.48, rz + side * 2.5, woodMat, true);
          addOfficeChair(group, rx, y + 0.12, rz + side * 1.7, side > 0 ? 0 : Math.PI);
          addBox(1.1, 0.8, 0.3, rx, y + 1.55, rz + side * 2.65, woodMat, false);
          addBox(1.1, 2.2, 0.65, rx + 2.4, y + 1.2, rz + side * 2.5, woodMat, true);
          addBox(0.18, 0.12, 0.04, rx - 1.1, y + 1.0, rz + side * 2.85, socketMat, false);
          addBox(1.1, 0.08, 0.12, rx, y + 2.85, rz + side * 3.8, roomLedMat, false);
          const winZ = rz - side * 5.1;
          const pane = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.35), winGlassMat);
          pane.position.set(rx, y + 2.25, winZ);
          if (side < 0) pane.rotation.y = Math.PI;
          const cL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.55, 0.08), curtainMat);
          cL.position.set(rx - 1.25, y + 2.2, winZ + side * 0.05);
          const cR = cL.clone();
          cR.position.x = rx + 1.25;
          group.add(pane, cL, cR);
          if (i % 2 === 0) {
            fanSpinners.push(addSpinningCeilingFan(group, rx, y + floorH - 0.14, rz, 0.55));
          }
        }
      }

      // End-of-Hallway Girls Washroom & Shower Wing (West End on solid slab x = -31.8..-24.5, z = -9.2..9.2)
      addBox(7.2, floorH - 0.25, 0.18, -28.2, y + floorH / 2, -9.2, wallMat, true);
      addBox(7.2, floorH - 0.25, 0.18, -28.2, y + floorH / 2, 9.2, wallMat, true);
      addBox(0.85, 0.85, 6.4, -26.5, y + 0.55, 0, porcelainMat, true);
      const mtMirror = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 1.05), mirrorMat);
      mtMirror.rotation.y = -Math.PI / 2;
      mtMirror.position.set(-26.05, y + 1.65, 0);
      group.add(mtMirror);
      [-2.0, 0, 2.0].forEach((sz) => {
        const sink = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.1, 12), porcelainMat);
        sink.position.set(-26.5, y + 1.0, sz);
        const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.2, 8), chromeMat);
        tap.position.set(-26.25, y + 1.08, sz);
        group.add(sink, tap);
      });
      [-6.8, -4.0].forEach((tz, tIdx) => {
        addBox(2.4, 1.9, 0.1, -30.5, y + 1.05, tz - 1.2, stallMat, true);
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.38, 12), porcelainMat);
        bowl.position.set(-30.9, y + 0.31, tz);
        const cDoor = createHingedDoor({
          width: 1.0, height: 1.85, wallThick: 0.08, style: 'steel', hasVisionGlass: false,
          swingAngle: tIdx === 0 ? 1.25 : 0.48, groupId, worldX: -29.3, worldY: y + 0.12, worldZ: tz,
        });
        cDoor.root.rotation.y = Math.PI / 2;
        cDoor.root.position.set(-29.3, y + 0.12, tz);
        group.add(bowl, cDoor.root);
      });
      [4.5, 7.2].forEach((sz) => {
        addBox(2.2, 2.1, 0.1, -30.6, y + 1.15, sz - 1.2, stallMat, true);
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 8), chromeMat);
        pipe.position.set(-31.3, y + 1.5, sz);
        const head = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.05, 0.06, 10), chromeMat);
        head.position.set(-31.0, y + 2.2, sz);
        head.rotation.z = -0.5;
        group.add(pipe, head);
      });
      addWashroomPolish(group, -24.7, y + 0.12, -2.5, Math.PI / 2, -28.0, 0);
      addCorridorWaterDispenser(group, collisionManager, 21.5, y + 0.12, 0, groupId);
    }
  }

  // Architectural ceiling over corridor wings + warm timber skylight pergola over central lightwell
  const skylightMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.28,
    roughness: 0.14,
  });
  addBox(W, 0.3, D / 2 - 10, 0, totalH, -D / 2 + (D / 2 - 10) / 2, wallMat, false);
  addBox(W, 0.3, D / 2 - 10, 0, totalH, D / 2 - (D / 2 - 10) / 2, wallMat, false);
  addBox(W / 2 - 16, 0.3, 20, -W / 2 + (W / 2 - 16) / 2, totalH, 0, wallMat, false);
  addBox(W / 2 - 10, 0.3, 20, 10 + (W / 2 - 10) / 2, totalH, 0, wallMat, false);
  const skyPanel = new THREE.Mesh(new THREE.BoxGeometry(26, 0.08, 20), skylightMat);
  skyPanel.position.set(-3, totalH, 0);
  group.add(skyPanel);
  for (let rx = -14; rx <= 8; rx += 4.4) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 20.2), woodMat);
    beam.position.set(rx, totalH - 0.1, 0);
    group.add(beam);
  }

  // Exit Pad at South Entrance (facing Mother Teresa Portico)
  const exitPad = new THREE.Mesh(
    new THREE.RingGeometry(1.0, 1.35, 24),
    new THREE.MeshBasicMaterial({ color: 0xeab308, side: THREE.DoubleSide })
  );
  exitPad.rotation.x = -Math.PI / 2;
  exitPad.position.set(0, 0.14, D / 2 - 1.8);
  group.add(exitPad);

  return {
    group,
    spawnPoint: new THREE.Vector3(0, 0.15, D / 2 - 3.8),
    spawnYaw: Math.PI,
    bounds: { minX: -W / 2 + 0.8, maxX: W / 2 - 0.8, minZ: -D / 2 + 0.8, maxZ: D / 2 - 0.8 },
    cameraBounds: { minX: -W / 2 + 0.6, maxX: W / 2 - 0.6, minY: 0.6, maxY: totalH - 0.4, minZ: -D / 2 + 0.6, maxZ: D / 2 - 0.6 },
    exitTrigger: {
      id: 'mother-teresa-exit',
      position: new THREE.Vector3(0, 0.15, D / 2 - 1.8),
      radius: 2.4,
      label: 'Exit Mother Teresa Block to Campus',
      action: 'exit-interior',
    },
    liftTriggers,
    update(dt, elapsed) {
      for (let i = 0; i < swingPivots.length; i++) {
        swingPivots[i].rotation.x = Math.sin(elapsed * 2.1 + swingPivots[i].userData.phase) * 0.34;
      }
      for (let i = 0; i < fanSpinners.length; i++) {
        fanSpinners[i].rotation.y += dt * 7.0;
      }
    },
  };
}
