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
 * ULTRA-LUXURIOUS 7-Floor Jhansi Rani Block (Women's Hostel) Interior:
 * - Ground Floor (Floor 1): Grand Marble Chandelier Lobby, Warden Reception,
 *   VEG MESS (West Wing), and NON-VEG MESS (East Wing) with buffet counters & seated students.
 * - Floors 2–7 (6 Residential Floors above Ground):
 *   Luxury Girls Rooms + End-of-Hallway Suites on EVERY floor:
 *   - Common Washroom (WC cubicles)
 *   - Bathroom (tiled shower stalls)
 *   - Washbasin Room (granite vanity, 4 sinks & full mirror)
 *   - Clothes Washing Room (washing machines, laundry sinks & drying racks)
 * - Central Glass & Gold Elevator + Brown Staircase with Stainless-Steel Railings.
 */
export function buildJhansiRaniInterior(collisionManager) {
  const groupId = 'jhansiRaniHostel';
  const group = new THREE.Group();
  group.name = 'JhansiRaniHostelInterior';
  group.visible = false;

  const W = 74;
  const D = 46;
  const floors = 7; // Ground + 6 floors above
  const floorH = 4.2;
  const totalH = floors * floorH;

  const marbleMat = new THREE.MeshStandardMaterial({ map: createMarbleFloorTexture(10, 8), color: 0xe5ded5, roughness: 0.26, metalness: 0.1 });
  const warmFloorMat = new THREE.MeshStandardMaterial({ map: createWoodTexture(12, 8), roughness: 0.38 });
  const tileMat = new THREE.MeshStandardMaterial({ color: 0xcbe0f5, roughness: 0.28 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xeae2d6, roughness: 0.68 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.28, metalness: 0.65 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.5 });
  const vegGreenMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.55 });
  const nonVegRedMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.55 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.85 });
  const whiteCeramicMat = new THREE.MeshStandardMaterial({ color: 0xe8ecf2, roughness: 0.26 });
  const mirrorMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.08, metalness: 0.9 });

  group.add(new THREE.AmbientLight(0xfff4e0, 0.12));
  const sun = new THREE.DirectionalLight(0xfff5e4, 0.26);
  sun.position.set(14, totalH + 8, 12);
  group.add(sun);

  function addBox(w, h, d, x, y, z, mat, collide = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    group.add(m);
    if (collide) collisionManager.addCenteredBox(x, y, z, w, h, d, groupId, 'JR Wall');
    return m;
  }

  function addWalkableSlab(minX, maxX, minZ, maxZ, yCenter, mat) {
    const w = maxX - minX;
    const d = maxZ - minZ;
    addBox(w, 0.24, d, (minX + maxX) / 2, yCenter, (minZ + maxZ) / 2, mat, false);
    collisionManager.addFloor(minX, maxX, minZ, maxZ, yCenter + 0.12, groupId);
  }

  function addLabelSign(text, x, y, z, rotY = 0, bg = '#7c2d12', fg = '#fef08a', w = 4.6) {
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(w, 0.9),
      new THREE.MeshBasicMaterial({
        map: createSignTexture([text], {
          width: 480,
          height: 88,
          bgColor: bg,
          textColor: fg,
          font: 'bold 26px sans-serif',
        }),
      })
    );
    sign.position.set(x, y, z);
    sign.rotation.y = rotY;
    group.add(sign);
  }

  // Outer perimeter shell
  addBox(W, totalH, 0.5, 0, totalH / 2, -D / 2, wallMat);
  addBox(W, totalH, 0.5, 0, totalH / 2, D / 2, wallMat);
  addBox(0.5, totalH, D, -W / 2, totalH / 2, 0, wallMat);
  addBox(0.5, totalH, D, W / 2, totalH / 2, 0, wallMat);

  // Central Glass & Gold Elevator Shaft (x = 8, z = 0)
  const liftX = 8;
  const liftZ = 0;
  const liftGlassMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, transparent: true, opacity: 0.3, roughness: 0.1 });
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(3.4, totalH, 3.4), liftGlassMat);
  shaft.position.set(liftX, totalH / 2, liftZ);
  group.add(shaft);

  const liftTriggers = [];
  const fanSpinners = [];
  const quiltColors = [0xf43f5e, 0xa855f7, 0x0d9488, 0xf59e0b, 0xec4899, 0x3b82f6];
  const quiltMats = quiltColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.68 }));

  for (let f = 0; f < floors; f++) {
    const y = f * floorH;

    // Walkable slabs split cleanly around central stairwell (x: -4..4.5, z: -8.5..8.5)
    if (f === 0) {
      addBox(W, 0.12, D, 0, 0.06, 0, marbleMat, false);
      collisionManager.addFloor(-W / 2, W / 2, -D / 2, D / 2, 0.12, groupId);
    } else {
      addWalkableSlab(-W / 2, W / 2, -D / 2, -8.5, y, warmFloorMat);
      addWalkableSlab(-W / 2, W / 2, 8.5, D / 2, y, warmFloorMat);
      addWalkableSlab(-W / 2, -4.0, -8.5, 8.5, y, warmFloorMat);
      addWalkableSlab(4.5, W / 2, -8.5, 8.5, y, warmFloorMat);
      // Gold safety railing along West stairwell side
      addBox(0.15, 1.0, 17, -4.0, y + 0.6, 0, goldMat, true);
    }

    // Brown Staircase with Stainless-Steel Railings connecting Floor f to Floor f+1 (x: -3.8..4.3, z: -8..8)
    if (f < floors - 1) {
      const yBase = y + 0.12;
      const yTop = (f + 1) * floorH + 0.12;
      const yMid = (yBase + yTop) / 2;
      buildStairFlightWithRailings(group, collisionManager, -3.7, -0.2, 8.0, -2.0, yBase, yMid, groupId, 12);
      addWalkableSlab(-3.8, 4.3, -8.0, -2.0, yMid - 0.12, woodMat);
      buildStairFlightWithRailings(group, collisionManager, 0.6, 4.2, -2.0, 8.0, yMid, yTop, groupId, 12);
    }

    // Luxury Lighting per floor
    for (const lx of [-24, 0, 24]) {
      const pt = new THREE.PointLight(0xfff2dc, 18, 30, 1.4);
      pt.position.set(lx, y + 3.6, 0);
      group.add(pt);
    }

    // Elevator trigger pad on every floor
    const nextF = (f + 1) % floors;
    const pad = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.15, 20),
      new THREE.MeshBasicMaterial({ color: 0xeab308, side: THREE.DoubleSide })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(liftX + 2.6, y + 0.14, liftZ);
    group.add(pad);

    liftTriggers.push({
      id: `jr-lift-${f}`,
      position: new THREE.Vector3(liftX + 2.6, y + 0.12, liftZ),
      radius: 2.2,
      label: `Jhansi Rani Lift: Floor ${f + 1} → Floor ${nextF + 1}`,
      action: 'use-lift',
      targetPos: new THREE.Vector3(liftX + 2.6, nextF * floorH + 0.15, liftZ + 2.4),
    });

    if (f === 0) {
      // === GROUND FLOOR: GRAND CHANDELIER LOBBY + VEG MESS (WEST) + NON-VEG MESS (EAST) ===
      addLabelSign('JHANSI RANI BLOCK • LUXURY WOMEN HOSTEL', 0, 3.25, -D / 2 + 0.35, 0, '#7c2d12', '#fef08a', 12);
      addLabelSign('GROUND FLOOR: VEG & NON-VEG MESS • 6 FLOORS ABOVE', 0, 2.25, -D / 2 + 0.35, 0, '#1e293b', '#f8fafc', 12);

      // Sculpted Gold & Crystal Chandelier + Warden Reception Desk (Center)
      const chand = new THREE.Group();
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.06, 8, 24), goldMat);
      r1.rotation.x = Math.PI / 2;
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.05, 8, 18), goldMat);
      r2.rotation.x = Math.PI / 2;
      r2.position.y = -0.36;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      bulb.position.y = -0.22;
      chand.add(r1, r2, bulb);
      chand.position.set(0, 3.7, -15);
      group.add(chand);
      addBox(5.6, 1.05, 1.2, 0, 0.52, -13, woodMat, true);
      const { root: warden } = createCollegeStudent(true, 1);
      warden.position.set(0, 0, -14.2);
      group.add(warden);

      // Commercial Kitchen Fridge/Stove/Wash Stations behind Veg & Non-Veg Serving Counters
      addMessKitchenStation(group, collisionManager, -23.0, 0.12, -19.5, 0, groupId);
      addMessKitchenStation(group, collisionManager, 23.0, 0.12, -19.5, 0, groupId);
      addLabelSign("TODAY'S MENU: DOSA • IDLI • PANEER THALI • CURD RICE", -23, 2.2, -14.5, 0, '#14532d', '#fef08a', 9.2);
      addLabelSign("TODAY'S MENU: CHICKEN BIRYANI • EGG CURRY • PARATHA", 23, 2.2, -14.5, 0, '#7f1d1d', '#fef08a', 9.2);

      // --- WEST WING: PURE VEG MESS ---
      addBox(24, 0.14, 34, -23, 0.08, 2, new THREE.MeshStandardMaterial({ color: 0xecfdf5, roughness: 0.3 }), false);
      addLabelSign('VEG MESS • PURE VEGETARIAN', -23, 3.3, -14.5, 0, '#15803d', '#ffffff', 9.5);
      // Veg Buffet Serving Counter with Stainless Steel Chafing Dishes
      addBox(16, 1.0, 1.4, -23, 0.55, -11, vegGreenMat, true);
      addBox(16.2, 0.08, 1.5, -23, 1.08, -11, marbleMat, false);
      for (let bx = -29; bx <= -17; bx += 2.2) {
        addBox(1.1, 0.22, 0.65, bx, 1.22, -11, chromeMat, false);
      }
      // Veg Dining Tables, Individual Chairs, Meal Trays & Smooth Sculpted Dining Students
      const plateMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.65 });
      const ledMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff8eb, emissiveIntensity: 0.9 });
      const socketMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
      for (const tz of [-4, 4, 12]) {
        for (const tx of [-29, -18]) {
          addBox(4.2, 0.76, 1.4, tx, 0.44, tz, woodMat, true);
          for (const dxOff of [-1.2, 0, 1.2]) {
            addBox(0.46, 0.06, 0.46, tx + dxOff, 0.52, tz - 1.05, vegGreenMat, false);
            addBox(0.44, 0.42, 0.06, tx + dxOff, 0.74, tz - 1.25, vegGreenMat, false);
            addBox(0.46, 0.06, 0.46, tx + dxOff, 0.52, tz + 1.05, vegGreenMat, false);
            addBox(0.44, 0.42, 0.06, tx + dxOff, 0.74, tz + 1.25, vegGreenMat, false);
            const trayN = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.03, 12), plateMat);
            trayN.position.set(tx + dxOff, 0.84, tz - 0.36);
            const trayS = trayN.clone();
            trayS.position.z = tz + 0.36;
            group.add(trayN, trayS);
          }
          const { root: stu, leftLeg, rightLeg } = createCollegeStudent(true, Math.abs(tx + tz));
          leftLeg.rotation.x = -Math.PI / 2;
          rightLeg.rotation.x = -Math.PI / 2;
          stu.position.set(tx - 0.7, -0.22, tz - 1.08);
          group.add(stu);
        }
      }

      // --- EAST WING: NON-VEG MESS ---
      addBox(24, 0.14, 34, 23, 0.08, 2, new THREE.MeshStandardMaterial({ color: 0xfef2f2, roughness: 0.3 }), false);
      addLabelSign('NON-VEG MESS • GRILL & SPECIALS', 23, 3.3, -14.5, 0, '#991b1b', '#fef08a', 9.5);
      // Non-Veg Buffet Serving Counter
      addBox(16, 1.0, 1.4, 23, 0.55, -11, nonVegRedMat, true);
      addBox(16.2, 0.08, 1.5, 23, 1.08, -11, marbleMat, false);
      for (let bx = 17; bx <= 29; bx += 2.2) {
        addBox(1.1, 0.22, 0.65, bx, 1.22, -11, chromeMat, false);
      }
      // Non-Veg Dining Tables, Individual Chairs, Meal Trays & Smooth Sculpted Dining Students
      for (const tz of [-4, 4, 12]) {
        for (const tx of [18, 29]) {
          addBox(4.2, 0.76, 1.4, tx, 0.44, tz, woodMat, true);
          for (const dxOff of [-1.2, 0, 1.2]) {
            addBox(0.46, 0.06, 0.46, tx + dxOff, 0.52, tz - 1.05, nonVegRedMat, false);
            addBox(0.44, 0.42, 0.06, tx + dxOff, 0.74, tz - 1.25, nonVegRedMat, false);
            addBox(0.46, 0.06, 0.46, tx + dxOff, 0.52, tz + 1.05, nonVegRedMat, false);
            addBox(0.44, 0.42, 0.06, tx + dxOff, 0.74, tz + 1.25, nonVegRedMat, false);
            const trayN = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.03, 12), plateMat);
            trayN.position.set(tx + dxOff, 0.84, tz - 0.36);
            const trayS = trayN.clone();
            trayS.position.z = tz + 0.36;
            group.add(trayN, trayS);
          }
          const { root: stu, leftLeg, rightLeg } = createCollegeStudent(true, Math.abs(tx + tz) + 1);
          leftLeg.rotation.x = -Math.PI / 2;
          rightLeg.rotation.x = -Math.PI / 2;
          stu.position.set(tx + 0.7, -0.22, tz + 1.08);
          stu.rotation.y = Math.PI;
          group.add(stu);
        }
      }
      void ledMat;
      void socketMat;
    } else {
      // === FLOORS 2–7 (6 RESIDENTIAL FLOORS): LUXURY ROOMS + END-OF-HALLWAY UTILITY SUITES ===
      addLabelSign(`JHANSI RANI BLOCK • FLOOR ${f + 1}`, 0, y + 3.2, -D / 2 + 0.35, 0, '#7c2d12', '#fef08a', 8);

      // 1. Luxury Student Rooms (Middle 6 bays on North & South corridors: x = -22..22)
      const roomLightMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff8eb, emissiveIntensity: 0.9 });
      const roomSockMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
      for (let i = 0; i < 6; i++) {
        const rx = -18 + i * 7.2;
        for (const [rz, side] of [[-17.2, 1], [17.2, -1]]) {
          addBox(0.18, floorH - 0.3, 10, rx - 3.5, y + floorH / 2, rz, wallMat, true);
          // 2 Luxury Beds with quilted bedding
          for (const bxOff of [-1.7, 1.3]) {
            addBox(1.15, 0.45, 2.1, rx + bxOff, y + 0.35, rz - side * 2.2, woodMat, true);
            addBox(1.05, 0.14, 1.6, rx + bxOff, y + 0.62, rz - side * 2.0, quiltMats[(i + f) % quiltMats.length], false);
            addBox(0.75, 0.14, 0.45, rx + bxOff, y + 0.66, rz - side * 2.9, whiteCeramicMat, false);
          }
          // Study desk, chair, bookshelf, wardrobe, socket, wall lamp & spinning ceiling fan
          addBox(1.6, 0.75, 0.75, rx, y + 0.48, rz + side * 2.4, woodMat, true);
          addOfficeChair(group, rx, y + 0.12, rz + side * 1.6, side > 0 ? 0 : Math.PI);
          addBox(1.1, 0.85, 0.32, rx, y + 1.55, rz + side * 2.6, woodMat, false);
          addBox(1.1, 2.2, 0.65, rx + 2.3, y + 1.2, rz + side * 2.4, woodMat, true);
          addBox(0.18, 0.12, 0.04, rx - 1.1, y + 1.0, rz + side * 2.75, roomSockMat, false);
          addBox(1.1, 0.08, 0.14, rx, y + 2.75, rz - side * 3.8, roomLightMat, false);
          if (i % 2 === 0) {
            fanSpinners.push(addSpinningCeilingFan(group, rx, y + floorH - 0.14, rz, 0.55));
          }
        }
      }
      addCorridorWaterDispenser(group, collisionManager, -18.5, y + 0.12, 8.2, groupId);
      addHostelTVAndRecLounge(group, collisionManager, 14.0, y + 0.12, 0, groupId);
      addWashroomPolish(group, -23.0, y + 0.12, -11.5, -Math.PI / 2, -29.5, -15.5);
      addWashroomPolish(group, 23.0, y + 0.12, -11.5, Math.PI / 2, 29.5, -15.5);

      // 2. END-OF-HALLWAY SUITES ON EVERY FLOOR (West End x = -36..-23, East End x = 23..36)

      // --- A. COMMON WASHROOM (West-North End: x = -36..-23, z = -22..-10) ---
      addWalkableSlab(-36.5, -22.5, -22.5, -9.5, y + 0.02, tileMat);
      addLabelSign('COMMON WASHROOM', -29.5, y + 3.1, -9.6, 0, '#0369a1', '#ffffff', 5.2);
      for (let c = 0; c < 4; c++) {
        const cx = -34.2 + c * 3.0;
        addBox(0.14, 2.4, 3.8, cx - 1.4, y + 1.32, -19.5, wallMat, true);
        // Sculpted Rounded Ceramic Toilet Bowl, Torus Seat, Porcelain Cistern & Chrome Flush
        const bowlBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 14), whiteCeramicMat);
        bowlBase.position.set(cx, y + 0.34, -20.75);
        const seatRing = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 8, 16), whiteCeramicMat);
        seatRing.rotation.x = Math.PI / 2;
        seatRing.position.set(cx, y + 0.56, -20.75);
        const cistern = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.26, 6, 12), whiteCeramicMat);
        cistern.scale.set(1.25, 1.0, 0.65);
        cistern.position.set(cx, y + 0.85, -21.2);
        const flush = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.08, 8), chromeMat);
        flush.position.set(cx, y + 1.16, -21.2);
        group.add(bowlBase, seatRing, cistern, flush);
      }

      // --- B. BATHROOM / SHOWER SUITES (West-South End: x = -36..-23, z = 10..22) ---
      addWalkableSlab(-36.5, -22.5, 9.5, 22.5, y + 0.02, tileMat);
      addLabelSign('BATHROOM / SHOWERS', -29.5, y + 3.1, 9.6, Math.PI, '#0f766e', '#ffffff', 5.2);
      for (let b = 0; b < 4; b++) {
        const bx = -34.2 + b * 3.0;
        addBox(0.14, 2.4, 3.8, bx - 1.4, y + 1.32, 19.5, wallMat, true);
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.1, 8), chromeMat);
        pipe.position.set(bx, y + 1.25, 21.5);
        const mixer = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 10), chromeMat);
        mixer.rotation.x = Math.PI / 2;
        mixer.position.set(bx, y + 1.1, 21.46);
        const head = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.06, 0.1, 14), chromeMat);
        head.position.set(bx, y + 2.25, 21.18);
        head.rotation.x = 0.45;
        group.add(pipe, mixer, head);
      }

      // --- C. WASHBASIN ROOM (East-North End: x = 23..36, z = -22..-10) ---
      addWalkableSlab(22.5, 36.5, -22.5, -9.5, y + 0.02, tileMat);
      addLabelSign('WASHBASIN ROOM', 29.5, y + 3.1, -9.6, 0, '#1d4ed8', '#ffffff', 5.2);
      // Long Granite Vanity Counter + Mirror + 4 Curved Ceramic Sinks with Gooseneck Faucets
      addBox(11.0, 0.88, 1.2, 29.5, y + 0.56, -21.2, marbleMat, true);
      addBox(10.8, 1.3, 0.08, 29.5, y + 1.85, -21.75, mirrorMat, false);
      for (let s = 0; s < 4; s++) {
        const sx = 25.6 + s * 2.6;
        const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.22, 0.2, 16), whiteCeramicMat);
        basin.position.set(sx, y + 1.06, -21.1);
        const arc = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.018, 6, 12, Math.PI), chromeMat);
        arc.rotation.y = Math.PI / 2;
        arc.position.set(sx, y + 1.22, -21.42);
        const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.18, 8), chromeMat);
        riser.position.set(sx, y + 1.14, -21.51);
        group.add(basin, arc, riser);
      }

      // --- D. CLOTHES WASHING ROOM / LAUNDRY (East-South End: x = 23..36, z = 10..22) ---
      addWalkableSlab(22.5, 36.5, 9.5, 22.5, y + 0.02, tileMat);
      addLabelSign('CLOTHES WASHING ROOM', 29.5, y + 3.1, 9.6, Math.PI, '#7c3aed', '#ffffff', 5.6);
      // 4 Front-Load Washing Machines + Scrubbing Stone & Drying Rack
      for (let w = 0; w < 4; w++) {
        const wx = 25.0 + w * 2.6;
        addBox(1.1, 1.25, 1.0, wx, y + 0.74, 21.2, whiteCeramicMat, true);
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.1, 14), chromeMat);
        drum.rotation.x = Math.PI / 2;
        drum.position.set(wx, y + 0.78, 20.68);
        group.add(drum);
      }
      // Drying Rack with Hanging Colorful Clothes
      addBox(5.5, 0.08, 0.08, 29.5, y + 1.75, 15.5, chromeMat, false);
      for (const dx of [-1.8, -0.6, 0.6, 1.8]) {
        addBox(0.65, 0.85, 0.05, 29.5 + dx, y + 1.3, 15.5, quiltMats[Math.abs(Math.round(dx * 2)) % quiltMats.length], false);
      }
    }
  }

  // Finished ceiling roof slab
  addBox(W, 0.3, D, 0, totalH, 0, wallMat, false);

  // Exit Pad at North Entrance
  const exitPad = new THREE.Mesh(
    new THREE.RingGeometry(1.0, 1.35, 24),
    new THREE.MeshBasicMaterial({ color: 0xd97706, side: THREE.DoubleSide })
  );
  exitPad.rotation.x = -Math.PI / 2;
  exitPad.position.set(0, 0.14, -D / 2 + 1.8);
  group.add(exitPad);

  return {
    group,
    spawnPoint: new THREE.Vector3(0, 0.15, -D / 2 + 3.8),
    spawnYaw: 0,
    bounds: { minX: -W / 2 + 0.8, maxX: W / 2 - 0.8, minZ: -D / 2 + 0.8, maxZ: D / 2 - 0.8 },
    cameraBounds: { minX: -W / 2 + 0.6, maxX: W / 2 - 0.6, minY: 0.6, maxY: totalH - 0.4, minZ: -D / 2 + 0.6, maxZ: D / 2 - 0.6 },
    exitTrigger: {
      id: 'jhansi-rani-exit',
      position: new THREE.Vector3(0, 0.15, -D / 2 + 1.8),
      radius: 2.4,
      label: 'Exit Jhansi Rani Block to Campus',
      action: 'exit-interior',
    },
    liftTriggers,
    update(dt) {
      for (let i = 0; i < fanSpinners.length; i++) {
        fanSpinners[i].rotation.y += dt * 7.0;
      }
    },
  };
}
