import * as THREE from 'three';
import { buildStairFlightWithRailings } from '../core/stairs.js';
import { createFloorTileTexture, createSignTexture, createWoodTexture } from '../core/textures.js';
import { createDoubleDoorGate, createHingedDoor } from '../core/doors.js';
import { createSeatedPerson, createCollegeStudent } from '../core/realisticCharacters.js';
import {
  addCorridorWaterDispenser,
  addHostelTVAndRecLounge,
  addMessKitchenStation,
  addOfficeChair,
  addSpinningCeilingFan,
  addWashroomPolish,
} from './labBuilder.js';

const FLOOR_HEIGHT = 4.2;
const NUM_FLOORS = 3; // Ground (Veg & Non-Veg Mess) + 2 Residential Floors (20 rooms each)

/**
 * Builds the Girls Hostel (A & B Block) interior:
 * - Ground Floor: Veg Mess (West) & Non-Veg Mess (East) with dining tables, serving counters & staff (NO reception)
 * - Floors 2 & 3: 20 furnished rooms per floor (6x 3-Bedded, 6x 4-Bedded, 6x 6-Bedded, 2x Single Sharing)
 * - Working Lift (with proper addFloor collision so player never falls) + Staggered Staircases
 */
export function buildGirlsHostelInterior(collisionManager) {
  const group = new THREE.Group();
  group.name = 'GirlsHostelInterior';
  group.visible = false;

  const G = 'girlsHostel';
  const W = 72;
  const D = 50;
  const totalH = NUM_FLOORS * FLOOR_HEIGHT;

  const marbleTex = createFloorTileTexture(18, 12);
  const marbleMat = new THREE.MeshStandardMaterial({ map: marbleTex, color: 0xfbf7f0, roughness: 0.3 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf5efe6, roughness: 0.72 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.45, metalness: 0.35 });
  const velvetMat = new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.8 });
  const vegMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 });
  const nonVegMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.7 });
  const woodMat = new THREE.MeshStandardMaterial({ map: createWoodTexture(1, 1), roughness: 0.65 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.5 });
  const mattressMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd69e72, roughness: 0.75 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });

  function addWall(w, h, d, x, y, z, mat = wallMat, collide = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    group.add(m);
    if (collide) collisionManager.addObject(m, G, 'Girls Hostel');
    return m;
  }

  function addSlab(xMin, xMax, zMin, zMax, y) {
    const w = xMax - xMin;
    const d = zMax - zMin;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.24, d), marbleMat);
    m.position.set((xMin + xMax) / 2, y - 0.12, (zMin + zMax) / 2);
    m.receiveShadow = true;
    group.add(m);
    collisionManager.addFloor(xMin, xMax, zMin, zMax, y, G);
  }

  let _staffIdx = 0;
  function addStaff(x, z, yaw, shirtColor) {
    const { root: npc } = createCollegeStudent(true, _staffIdx++);
    npc.position.set(x, 0, z);
    npc.rotation.y = yaw;
    group.add(npc);
    void shirtColor;
  }

  function addBed(x, y, z) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.36, 1.95), woodMat);
    frame.position.set(x, y + 0.18, z);
    const matt = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.14, 1.85), mattressMat);
    matt.position.set(x, y + 0.43, z);
    const quilt = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.15, 1.15), velvetMat);
    quilt.position.set(x, y + 0.44, z + 0.3);
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.38), mattressMat);
    pillow.position.set(x, y + 0.54, z - 0.68);
    group.add(frame, matt, quilt, pillow);
    collisionManager.addCenteredBox(x, y + 0.35, z, 0.98, 0.7, 1.98, G, 'Hostel Bed');
  }

  const curtainMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.85 });
  const winGlassMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, roughness: 0.1, metalness: 0.25 });
  const socketMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  const roomLedMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff8eb, emissiveIntensity: 0.9 });
  const porcelainMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.14, metalness: 0.9 });
  const mirrorMat = new THREE.MeshStandardMaterial({ color: 0xcbe6f7, roughness: 0.06, metalness: 0.92, envMapIntensity: 1.9 });
  const stallMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.55 });
  const fanSpinners = [];

  function addHostelRoom(roomNum, bedCount, xMin, xMax, zMin, zMax, y, doorSide) {
    const cx = (xMin + xMax) / 2;
    const cz = (zMin + zMax) / 2;
    const rw = xMax - xMin;
    const rd = zMax - zMin;
    const wh = FLOOR_HEIGHT - 0.25;

    // Side & back walls
    addWall(0.18, wh, rd, xMin, y + wh / 2, cz);
    addWall(0.18, wh, rd, xMax, y + wh / 2, cz);
    const backZ = doorSide === 'south' ? zMin : zMax;
    const frontZ = doorSide === 'south' ? zMax : zMin;
    addWall(rw, wh, 0.18, cx, y + wh / 2, backZ);

    // Front wall with interactive hinged 2.0m doorway
    const sideW = (rw - 2.0) / 2;
    addWall(sideW, wh, 0.18, xMin + sideW / 2, y + wh / 2, frontZ);
    addWall(sideW, wh, 0.18, xMax - sideW / 2, y + wh / 2, frontZ);
    addWall(2.0, 1.2, 0.18, cx, y + wh - 0.6, frontZ);
    const hd = createHingedDoor({
      width: 1.95,
      height: 2.6,
      wallThick: 0.18,
      style: 'oak',
      swingAngle: doorSide === 'south' ? -1.4 : 1.4,
      groupId: G,
      worldX: cx,
      worldY: y,
      worldZ: frontZ,
    });
    hd.root.position.set(cx, y, frontZ);
    group.add(hd.root);

    // Curtained exterior window & electrical charging socket plate
    const wDir = doorSide === 'south' ? 1 : -1;
    const winPane = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.3), winGlassMat);
    winPane.position.set(cx, y + 2.2, backZ + wDir * 0.11);
    if (wDir < 0) winPane.rotation.y = Math.PI;
    const curtainL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.55, 0.08), curtainMat);
    curtainL.position.set(cx - 1.25, y + 2.15, backZ + wDir * 0.14);
    const curtainR = curtainL.clone();
    curtainR.position.x = cx + 1.25;
    const socket = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.04), socketMat);
    socket.position.set(cx - 1.5, y + 0.9, frontZ - wDir * 0.11);
    group.add(winPane, curtainL, curtainR, socket);

    // Study Desk, Chair, Wardrobe, Bookshelf, Wall Light & Spinning Ceiling Fan inside every room
    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.74, 0.68), woodMat);
    desk.position.set(cx - 1.4, y + 0.37, backZ + wDir * 0.72);
    const ward = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.1, 0.62), trimMat);
    ward.position.set(cx + 1.6, y + 1.05, backZ + wDir * 0.7);
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 0.3), woodMat);
    shelf.position.set(cx - 1.4, y + 1.55, backZ + wDir * 0.28);
    const wallLight = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.12), roomLedMat);
    wallLight.position.set(cx, y + 2.85, frontZ - wDir * 0.14);
    group.add(desk, ward, shelf, wallLight);
    addOfficeChair(group, cx - 1.4, y, backZ + wDir * 1.45, wDir > 0 ? Math.PI : 0);
    if (Number(roomNum) % 2 === 0) {
      fanSpinners.push(addSpinningCeilingFan(group, cx, y + FLOOR_HEIGHT - 0.14, cz, 0.55));
    }

    // Room Plaque
    const label = bedCount === 1 ? `${roomNum} (SINGLE)` : `${roomNum} (${bedCount}-BED)`;
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 0.4),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(label, {
          width: 192, height: 56, bgColor: '#881337', textColor: '#fef08a', font: 'bold 24px sans-serif',
        }),
      })
    );
    plaque.position.set(cx, y + 2.95, frontZ + (doorSide === 'south' ? 0.12 : -0.12));
    if (doorSide === 'north') plaque.rotation.y = Math.PI;
    group.add(plaque);

    // Furnish beds inside room based on sharing type (1, 3, 4, or 6)
    const bedCols = bedCount === 1 ? 1 : bedCount === 3 ? 3 : bedCount === 4 ? 2 : 3;
    const bedRows = bedCount <= 3 ? 1 : 2;
    const xStep = (rw - 1.4) / Math.max(1, bedCols);
    const zStep = (rd - 2.6) / Math.max(1, bedRows);
    let placed = 0;
    for (let r = 0; r < bedRows; r++) {
      for (let c = 0; c < bedCols; c++) {
        if (placed >= bedCount) break;
        const bx = bedCols === 1 ? cx : xMin + 0.9 + (c + 0.5) * xStep;
        const bz = bedRows === 1 ? cz + wDir * 0.6 : zMin + 1.6 + (r + 0.5) * zStep;
        addBed(bx, y, bz);
        placed++;
      }
    }
  }

  // Outer Perimeter Walls & Roof
  addWall(W, totalH, 0.5, 0, totalH / 2, D / 2);
  addWall(0.5, totalH, D, -W / 2, totalH / 2, 0);
  addWall(0.5, totalH, D, W / 2, totalH / 2, 0);
  addWall(32.5, totalH, 0.5, -19.75, totalH / 2, -D / 2);
  addWall(32.5, totalH, 0.5, 19.75, totalH / 2, -D / 2);
  addWall(7.0, totalH - 3.6, 0.5, 0, 3.6 + (totalH - 3.6) / 2, -D / 2);
  addWall(W, 0.4, D, 0, totalH + 0.2, 0, wallMat, false);

  const exitDoor = createDoubleDoorGate({ width: 5.0, height: 3.4, style: 'glass-brass' });
  exitDoor.position.set(0, 0, -D / 2 + 0.15);
  group.add(exitDoor);

  const liftTriggers = [];
  const floorLabels = ['Ground (Veg & Non-Veg Mess)', 'Floor 2 (20 Rooms)', 'Floor 3 (20 Rooms)'];

  for (let f = 0; f < NUM_FLOORS; f++) {
    const y = f * FLOOR_HEIGHT;

    // Walkable Floor Slabs with staggered stairwell cutouts (NO stair over stair, ZERO gaps!)
    if (f === 0) {
      addSlab(-36, 36, -25, 25, y);
    } else if (f === 1) {
      // Floor 2: East stairwell opening (x: 20..25, z: -6..6)
      addSlab(-36, 20, -25, 25, y);
      addSlab(25, 36, -25, 25, y);
      addSlab(20, 25, -25, -6, y);
      addSlab(20, 25, 6, 25, y);
    } else {
      // Floor 3: West stairwell opening (x: -25..-20, z: -6..6)
      addSlab(-36, -25, -25, 25, y);
      addSlab(-20, 36, -25, 25, y);
      addSlab(-25, -20, -25, -6, y);
      addSlab(-25, -20, 6, 25, y);
    }

    // Staggered Staircases (F0->F1 East x: 20..25, F1->F2 West x: -25..-20)
    if (f === 0) {
      _buildStairFlight(group, collisionManager, 20.0, 25.0, 6.0, -6.0, y, y + FLOOR_HEIGHT, trimMat, G);
    } else if (f === 1) {
      _buildStairFlight(group, collisionManager, -25.0, -20.0, 6.0, -6.0, y, y + FLOOR_HEIGHT, trimMat, G);
    }

    // Warm overhead corridor lights per floor
    [-16, 16].forEach((lx) => {
      const pt = new THREE.PointLight(0xfff3de, 18, 34, 1.4);
      pt.position.set(lx, y + 3.6, 0);
      group.add(pt);
    });

    // Working Lift Shaft at East Center (x = 32.5, z = 0) — solid floor under (30.2, y, 0)!
    addWall(3.2, FLOOR_HEIGHT - 0.2, 3.2, 34.0, y + FLOOR_HEIGHT / 2, 0, trimMat);
    const nextF = (f + 1) % NUM_FLOORS;
    const liftSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 0.55),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(`LIFT — ${floorLabels[f]}`, {
          width: 340, height: 64, bgColor: '#881337', textColor: '#fef08a', font: 'bold 20px sans-serif',
        }),
      })
    );
    liftSign.rotation.y = -Math.PI / 2;
    liftSign.position.set(32.35, y + 2.7, 0);
    group.add(liftSign);

    liftTriggers.push({
      id: `hostel-lift-${f}`,
      position: new THREE.Vector3(30.4, y, 0),
      radius: 2.2,
      label: `Take Lift to ${floorLabels[nextF]}`,
      action: 'use-lift',
      targetPos: new THREE.Vector3(29.8, nextF * FLOOR_HEIGHT, 0),
    });

    if (f === 0) {
      // === GROUND FLOOR: VEG MESS (West) & NON-VEG MESS (East) — NO RECEPTION ===
      // Partition walls with wide open entrances into Veg & Non-Veg Mess
      addWall(0.25, 3.8, 18, -6, 1.9, -15);
      addWall(0.25, 3.8, 18, -6, 1.9, 15);
      addWall(0.25, 3.8, 18, 6, 1.9, -15);
      addWall(0.25, 3.8, 18, 6, 1.9, 15);

      // VEG MESS Sign, Food Warmers & Posters (West Wing: x = -34..-8)
      const vegSign = new THREE.Mesh(
        new THREE.PlaneGeometry(5.6, 0.9),
        new THREE.MeshBasicMaterial({
          map: createSignTexture('VEG MESS — GIRLS HOSTEL', {
            width: 384, height: 72, bgColor: '#15803d', textColor: '#ffffff', font: 'bold 28px sans-serif',
          }),
        })
      );
      vegSign.rotation.y = Math.PI / 2;
      vegSign.position.set(-5.82, 3.1, 0);
      group.add(vegSign);

      addWall(1.4, 1.0, 22, -33.5, 0.5, 0, vegMat);
      addStaff(-32.2, -5, Math.PI / 2, 0xffffff);
      addStaff(-32.2, 5, Math.PI / 2, 0xffffff);

      // Stainless steel food warmers, Sneeze Guard & Commercial Mess Kitchen Equipment on Veg & Non-Veg sides
      for (let wz = -8; wz <= 8; wz += 4) {
        addWall(0.7, 0.25, 1.4, -33.4, 1.12, wz, metalMat, false);
      }
      addMessKitchenStation(group, collisionManager, -34.2, 0, -18.5, Math.PI / 2, G);
      addMessKitchenStation(group, collisionManager, 34.2, 0, -4.0, -Math.PI / 2, G);

      const girlTops = [0xf43f5e, 0x3b82f6, 0xa855f7, 0xf59e0b, 0x14b8a6, 0xec4899];
      const plateMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.6 });
      const curryMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.7 });
      const riceMat = new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.8 });
      let gIdx = 0;

      function addSeatedGirl(gx, gz, yaw) {
        const g = createSeatedPerson(true, gIdx, {
          pose: 'eating',
          customShirtHex: girlTops[gIdx++ % girlTops.length],
        });
        g.position.set(gx, 0.42, gz);
        g.rotation.y = yaw;
        group.add(g);
      }

      function addPlate(px, pz) {
        const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.03, 12), plateMat);
        tray.position.set(px, 0.76, pz);
        const rice = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), riceMat);
        rice.scale.set(1, 0.45, 1);
        rice.position.set(px - 0.05, 0.78, pz);
        const curry = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 8), curryMat);
        curry.position.set(px + 0.08, 0.78, pz);
        group.add(tray, rice, curry);
      }

      function addFoodPoster(px, py, pz, rotY, title, sub, bg) {
        const poster = new THREE.Mesh(
          new THREE.BoxGeometry(2.6, 1.7, 0.08),
          new THREE.MeshBasicMaterial({
            map: createSignTexture([title, sub], {
              width: 320, height: 200, bgColor: bg, textColor: '#ffffff', font: 'bold 26px sans-serif', borderColor: '#fef08a',
            }),
          })
        );
        poster.position.set(px, py, pz);
        poster.rotation.y = rotY;
        group.add(poster);
      }

      // Food Posters on Veg Mess Walls
      addFoodPoster(-35.65, 2.5, -14, Math.PI / 2, 'FRESH DOSA & IDLI', 'SOUTH INDIAN BREAKFAST', '#15803d');
      addFoodPoster(-35.65, 2.5, 0, Math.PI / 2, 'VEG THALI SPECIAL', 'HEALTHY & FRESH', '#0f766e');
      addFoodPoster(-35.65, 2.5, 14, Math.PI / 2, 'SAVE FOOD', 'TAKE ONLY WHAT YOU EAT', '#b45309');
      addFoodPoster(-20, 2.5, -24.65, 0, 'PANEER MASALA', 'HOT & NUTRITIOUS', '#166534');
      addFoodPoster(-20, 2.5, 24.65, Math.PI, 'FRUIT & JUICE BAR', 'VIT GIRLS MESS', '#0e7490');

      // Veg Mess Dining Tables, Individual Chairs, Meal Trays & Girls Eating Food
      for (let tx = -27; tx <= -11; tx += 5.5) {
        for (let tz = -15; tz <= 15; tz += 6.0) {
          addWall(2.6, 0.74, 1.1, tx, 0.37, tz, woodMat);
          [-0.65, 0.65].forEach((cxOff) => {
            addWall(0.44, 0.06, 0.44, tx + cxOff, 0.44, tz - 0.9, vegMat, false);
            addWall(0.42, 0.42, 0.06, tx + cxOff, 0.66, tz - 1.1, vegMat, false);
            addWall(0.44, 0.06, 0.44, tx + cxOff, 0.44, tz + 0.9, vegMat, false);
            addWall(0.42, 0.42, 0.06, tx + cxOff, 0.66, tz + 1.1, vegMat, false);
            addPlate(tx + cxOff, tz - 0.32);
            addPlate(tx + cxOff, tz + 0.32);
          });
          addSeatedGirl(tx - 0.65, tz - 0.9, 0);
          addSeatedGirl(tx + 0.65, tz + 0.9, Math.PI);
        }
      }

      // NON-VEG MESS Sign, Serving Counters & Food Posters (East Wing: x = 8..34)
      const nvSign = new THREE.Mesh(
        new THREE.PlaneGeometry(5.6, 0.9),
        new THREE.MeshBasicMaterial({
          map: createSignTexture('NON-VEG MESS — GIRLS HOSTEL', {
            width: 420, height: 72, bgColor: '#b91c1c', textColor: '#ffffff', font: 'bold 26px sans-serif',
          }),
        })
      );
      nvSign.rotation.y = -Math.PI / 2;
      nvSign.position.set(5.82, 3.1, 0);
      group.add(nvSign);

      addWall(1.4, 1.0, 14, 33.5, 0.5, -14, nonVegMat);
      addWall(1.4, 1.0, 14, 33.5, 0.5, 14, nonVegMat);
      addStaff(32.2, -14, -Math.PI / 2, 0xfef08a);
      addStaff(32.2, 14, -Math.PI / 2, 0xfef08a);

      // Food Posters on Non-Veg Mess Walls
      addFoodPoster(35.65, 2.5, -14, -Math.PI / 2, 'CHICKEN BIRYANI', 'SUNDAY SPECIAL', '#b91c1c');
      addFoodPoster(35.65, 2.5, 14, -Math.PI / 2, 'GRILLED & TANDOORI', 'FRESHLY PREPARED', '#9a3412');
      addFoodPoster(20, 2.5, -24.65, 0, 'EGG CURRY & PARATHA', 'HIGH PROTEIN', '#991b1b');
      addFoodPoster(20, 2.5, 24.65, Math.PI, 'NON-VEG DELIGHT', 'VIT GIRLS MESS', '#be123c');

      // Non-Veg Mess Dining Tables, Individual Chairs, Meal Trays & Girls Eating Food
      for (let tx = 10; tx <= 17; tx += 4.5) {
        for (let tz = -15; tz <= 15; tz += 6.0) {
          addWall(2.4, 0.74, 1.1, tx, 0.37, tz, woodMat);
          [-0.55, 0.55].forEach((cxOff) => {
            addWall(0.44, 0.06, 0.44, tx + cxOff, 0.44, tz - 0.9, nonVegMat, false);
            addWall(0.42, 0.42, 0.06, tx + cxOff, 0.66, tz - 1.1, nonVegMat, false);
            addWall(0.44, 0.06, 0.44, tx + cxOff, 0.44, tz + 0.9, nonVegMat, false);
            addWall(0.42, 0.42, 0.06, tx + cxOff, 0.66, tz + 1.1, nonVegMat, false);
            addPlate(tx + cxOff, tz - 0.32);
            addPlate(tx + cxOff, tz + 0.32);
          });
          addSeatedGirl(tx - 0.55, tz - 0.9, 0);
          addSeatedGirl(tx + 0.55, tz + 0.9, Math.PI);
        }
      }
    } else {
      // === RESIDENTIAL FLOORS (20 ROOMS EACH: 6x3-bed, 6x4-bed, 6x6-bed, 2x1-bed) ===
      const prefix = f + 1; // Floor 2 (201..220), Floor 3 (301..320)
      const northBeds = [3, 3, 3, 3, 3, 3, 4, 4, 4, 4]; // 10 rooms
      const southBeds = [4, 4, 6, 6, 6, 6, 6, 6, 1, 1]; // 10 rooms
      const roomW = 6.6;
      const startX = -33.0;

      for (let i = 0; i < 10; i++) {
        const rxMin = startX + i * roomW;
        const rxMax = rxMin + roomW;
        addHostelRoom(`${prefix}${String(i + 1).padStart(2, '0')}`, northBeds[i], rxMin, rxMax, -24.5, -13.5, y, 'south');
        addHostelRoom(`${prefix}${String(i + 11).padStart(2, '0')}`, southBeds[i], rxMin, rxMax, 13.5, 24.5, y, 'north');
      }
      // Residential corridor Water Dispenser, TV/Rec Lounge & End-of-Hallway Washroom Suites
      addCorridorWaterDispenser(group, collisionManager, -18.0, y, -12.0, G);
      addHostelTVAndRecLounge(group, collisionManager, -10.0, y, 0, G);

      // End-of-Hallway Girls Washroom (West-North: x = -35.6..-27.6, z = -10.4..-4.4)
      addWall(8.0, FLOOR_HEIGHT - 0.25, 0.18, -31.6, y + (FLOOR_HEIGHT - 0.25) / 2, -10.4);
      addWall(8.0, FLOOR_HEIGHT - 0.25, 0.18, -31.6, y + (FLOOR_HEIGHT - 0.25) / 2, -4.4);
      const washLbl = new THREE.Mesh(
        new THREE.PlaneGeometry(3.2, 0.55),
        new THREE.MeshBasicMaterial({
          map: createSignTexture('GIRLS WASHROOM & LAUNDRY', {
            width: 340, height: 64, bgColor: '#9d174d', textColor: '#fef08a', font: 'bold 18px sans-serif',
          }),
        })
      );
      washLbl.rotation.y = Math.PI / 2;
      washLbl.position.set(-27.45, y + 3.0, -7.4);
      group.add(washLbl);
      // Vanity counter, basins, mirror, taps
      addWall(0.85, 0.85, 4.6, -29.2, y + 0.425, -7.4, porcelainMat, true);
      const wMirror = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.05), mirrorMat);
      wMirror.rotation.y = -Math.PI / 2;
      wMirror.position.set(-28.75, y + 1.65, -7.4);
      group.add(wMirror);
      [-9.0, -7.4, -5.8].forEach((sz) => {
        const sink = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.1, 12), porcelainMat);
        sink.position.set(-29.2, y + 0.88, sz);
        const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.2, 8), chromeMat);
        tap.position.set(-28.95, y + 0.96, sz);
        group.add(sink, tap);
      });
      // 2 Toilet Cubicles + Hinged Doors + Front-load Washing Machine at South-West (-35.6..-27.6, 4.4..10.4)
      addWall(8.0, FLOOR_HEIGHT - 0.25, 0.18, -31.6, y + (FLOOR_HEIGHT - 0.25) / 2, 4.4);
      addWall(8.0, FLOOR_HEIGHT - 0.25, 0.18, -31.6, y + (FLOOR_HEIGHT - 0.25) / 2, 10.4);
      [-8.8, -6.0].forEach((tz, tIdx) => {
        addWall(2.6, 1.9, 0.1, -34.2, y + 0.95, tz - 1.2, stallMat, true);
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.38, 12), porcelainMat);
        bowl.position.set(-34.6, y + 0.2, tz);
        const cDoor = createHingedDoor({
          width: 1.0, height: 1.85, wallThick: 0.08, style: 'steel', hasVisionGlass: false,
          swingAngle: tIdx === 0 ? 1.25 : 0.48, groupId: G, worldX: -33.0, worldY: y, worldZ: tz,
        });
        cDoor.root.rotation.y = Math.PI / 2;
        cDoor.root.position.set(-33.0, y, tz);
        group.add(bowl, cDoor.root);
      });
      for (let wi = 0; wi < 2; wi++) {
        addWall(1.05, 1.1, 0.95, -34.4, y + 0.55, 6.2 + wi * 2.4, porcelainMat, true);
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 12), chromeMat);
        drum.rotation.z = Math.PI / 2;
        drum.position.set(-33.85, y + 0.55, 6.2 + wi * 2.4);
        group.add(drum);
      }
      addWashroomPolish(group, -27.7, y, -5.2, Math.PI / 2, -31.5, -7.4);
    }
  }

  // Exit Pad at North Entrance
  const exitPad = new THREE.Mesh(
    new THREE.RingGeometry(1.0, 1.35, 24),
    new THREE.MeshBasicMaterial({ color: 0xf43f5e, side: THREE.DoubleSide })
  );
  exitPad.rotation.x = -Math.PI / 2;
  exitPad.position.set(0, 0.04, -D / 2 + 1.8);
  group.add(exitPad);

  return {
    group,
    spawnPoint: new THREE.Vector3(0, 0, -D / 2 + 3.6),
    spawnYaw: 0,
    bounds: { minX: -35.2, maxX: 35.2, minZ: -24.2, maxZ: 24.2 },
    cameraBounds: { minX: -35.0, maxX: 35.0, minY: 0.6, maxY: totalH - 0.5, minZ: -24.0, maxZ: 24.0 },
    exitTrigger: {
      id: 'girls-hostel-exit',
      position: new THREE.Vector3(0, 0, -D / 2 + 1.8),
      radius: 2.4,
      label: 'Exit Girls Hostel to Campus',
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

function _buildStairFlight(group, collisionManager, xMin, xMax, zStart, zEnd, yStart, yEnd, mat, G) {
  buildStairFlightWithRailings(group, collisionManager, xMin, xMax, zStart, zEnd, yStart, yEnd, G, 14);
}
