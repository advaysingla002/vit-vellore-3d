import * as THREE from 'three';
import { buildStairFlightWithRailings } from '../core/stairs.js';
import { createSignTexture, createWoodTexture } from '../core/textures.js';
import { createDoubleDoorGate, createHingedDoor } from '../core/doors.js';
import { addOfficeChair, populateLaboratoryRoom } from './labBuilder.js';
import { createCollegeStudent } from '../core/realisticCharacters.js';

const FLOOR_HEIGHT = 4.2;
const NUM_FLOORS = 4; // 1 Ground Floor + 3 Upper Floors

function createBookSpineTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#473020';
  ctx.fillRect(0, 0, 256, 256);

  const colors = [
    '#2563eb', '#dc2626', '#16a34a', '#d97706',
    '#4f46e5', '#0d9488', '#db2777', '#ca8a04',
  ];
  const shelves = 4;
  const shelfH = 256 / shelves;

  for (let s = 0; s < shelves; s++) {
    const sy = s * shelfH;
    ctx.fillStyle = '#9e6b3b';
    ctx.fillRect(0, sy + shelfH - 8, 256, 8);

    let bx = 4;
    while (bx < 244) {
      const bw = 8 + Math.floor(Math.random() * 10);
      const bh = shelfH - 12 - Math.floor(Math.random() * 10);
      ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
      ctx.fillRect(bx, sy + shelfH - 8 - bh, bw - 1, bh);
      bx += bw;
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the bright, mall-lit 4-level (1 Ground Floor + 3 Upper Floors)
 * Periyar EVR Central Library interior: packed with colorful bookshelves,
 * student study tables & red chairs, biometric face-scanning turnstiles,
 * golden-ochre pillars, green-fascia mezzanine overlook, and AC vents.
 */
export function buildLibraryInterior(collisionManager) {
  const group = new THREE.Group();
  group.name = 'PeriyarLibraryInterior';
  group.visible = false;

  const G = 'library';
  const roomW = 38;
  const roomD = 34;
  const totalH = NUM_FLOORS * FLOOR_HEIGHT;

  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd6, roughness: 0.28, metalness: 0.06 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xeae3d6, roughness: 0.72 });
  const goldPillarMat = new THREE.MeshStandardMaterial({ color: 0xd4962a, roughness: 0.32, metalness: 0.22 });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xdbe4ee, roughness: 0.22, metalness: 0.7 });
  const greenFasciaMat = new THREE.MeshStandardMaterial({ color: 0x0e9364, roughness: 0.45 });
  const woodMat = new THREE.MeshStandardMaterial({ map: createWoodTexture(1, 1), roughness: 0.6 });
  const chairMat = new THREE.MeshStandardMaterial({ color: 0xc93b2e, roughness: 0.65 });
  const shelfFrameMat = new THREE.MeshStandardMaterial({ color: 0xba884e, roughness: 0.65 });
  const booksMat = new THREE.MeshStandardMaterial({ map: createBookSpineTexture(), roughness: 0.7 });
  const ledMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff8eb, emissiveIntensity: 0.85 });
  const acVentMat = new THREE.MeshStandardMaterial({ color: 0xb0bac5, roughness: 0.45 });
  const libGlassMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.35, roughness: 0.1 });
  const loungeLeatherMat = new THREE.MeshStandardMaterial({ color: 0x5c2c20, roughness: 0.62 });
  const bookPlacements = [];

  // 1. Bright Perimeter Walls & Ceiling
  _addWall(group, collisionManager, 0, totalH / 2, -roomD / 2, roomW, totalH, 0.4, wallMat, G);
  _addWall(group, collisionManager, 0, totalH / 2, roomD / 2, roomW, totalH, 0.4, wallMat, G);
  _addWall(group, collisionManager, -roomW / 2, totalH / 2, 0, 0.4, totalH, roomD, wallMat, G);
  _addWall(group, collisionManager, roomW / 2, totalH / 2, 0, 0.4, totalH, roomD, wallMat, G);

  const topCeil = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomD),
    new THREE.MeshStandardMaterial({ color: 0xe6dfd6, roughness: 0.85 })
  );
  topCeil.rotation.x = Math.PI / 2;
  topCeil.position.y = totalH;
  group.add(topCeil);

  // 2. Biometric Face-Scanning Turnstile Gates at Ground Floor Entrance (z = 11.2) & Working 4-Floor Glass Elevator
  _buildFaceScannerGates(group, collisionManager, silverMat, G);

  // Circulation & Reception Desk + Librarian at South-West Lobby
  const recDesk = new THREE.Mesh(new THREE.BoxGeometry(5.0, 1.04, 1.15), woodMat);
  recDesk.position.set(-10.5, 0.52, 13.8);
  group.add(recDesk);
  collisionManager.addCenteredBox(-10.5, 0.55, 13.8, 5.0, 1.1, 1.2, G, 'Library Circulation Desk');
  const { root: libStaff } = createCollegeStudent(true, 1);
  libStaff.position.set(-10.5, 0, 15.0);
  libStaff.rotation.y = Math.PI;
  group.add(libStaff);
  const recSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 0.48),
    new THREE.MeshBasicMaterial({
      map: createSignTexture('CIRCULATION & HELP DESK', {
        width: 320, height: 64, bgColor: '#0e9364', textColor: '#ffffff', font: 'bold 20px sans-serif',
      }),
    })
  );
  recSign.position.set(-10.5, 0.65, 13.2);
  recSign.rotation.y = Math.PI;
  group.add(recSign);

  const liftTriggers = [];

  // 3. Build 4 Levels: Ground Floor (0) + Floor 1 (1) + Floor 2 (2) + Floor 3 (3)
  for (let f = 0; f < NUM_FLOORS; f++) {
    const y = f * FLOOR_HEIGHT;
    const floorLabel = f === 0 ? 'GROUND FLOOR (AC)' : `FLOOR ${f} (AC)`;

    // Working 4-Floor Glass Library Elevator (x = -17.2, z = 14.5)
    const nextF = (f + 1) % NUM_FLOORS;
    const liftCab = new THREE.Mesh(new THREE.BoxGeometry(2.6, FLOOR_HEIGHT - 0.3, 2.6), libGlassMat);
    liftCab.position.set(-17.2, y + (FLOOR_HEIGHT - 0.3) / 2, 14.5);
    group.add(liftCab);
    collisionManager.addCenteredBox(-17.2, y + 1.8, 14.5, 2.6, 3.6, 2.6, G, 'Library Elevator');
    const lPad = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1.1, 20),
      new THREE.MeshBasicMaterial({ color: 0x0e9364, side: THREE.DoubleSide })
    );
    lPad.rotation.x = -Math.PI / 2;
    lPad.position.set(-14.4, y + 0.04, 14.5);
    group.add(lPad);
    liftTriggers.push({
      id: `lib-lift-f${f}`,
      position: new THREE.Vector3(-14.4, y, 14.5),
      radius: 2.2,
      label: `Library Elevator: Floor ${f} → Floor ${nextF}`,
      action: 'use-lift',
      targetPos: new THREE.Vector3(-14.4, nextF * FLOOR_HEIGHT, 12.2),
    });

    if (f === 0) {
      _addSlab(group, collisionManager, -19, 19, -17, 17, y, marbleMat, G);
    } else if (f === 1) {
      // Floor 1 Mezzanine with central open atrium overlook (x: -8..8, z: -4..8) + stairwell cut
      _addSlab(group, collisionManager, -19, -8, -17, 17, y, marbleMat, G);
      _addSlab(group, collisionManager, 8, 13, -17, 17, y, marbleMat, G);
      _addSlab(group, collisionManager, 13, 19, -17, -8, y, marbleMat, G);
      _addSlab(group, collisionManager, 13, 19, 4, 17, y, marbleMat, G);
      _addSlab(group, collisionManager, 17.2, 19, -8, 4, y, marbleMat, G);
      _addSlab(group, collisionManager, -8, 8, -17, -4, y, marbleMat, G);
      _addSlab(group, collisionManager, -8, 8, 8, 17, y, marbleMat, G);

      // Green Fascia & Wooden/Steel Mezzanine Railings
      _addMezzanineRailing(group, collisionManager, 0, y, -4.0, 16.2, 'x', greenFasciaMat, woodMat, silverMat, G);
      _addMezzanineRailing(group, collisionManager, 0, y, 8.0, 16.2, 'x', greenFasciaMat, woodMat, silverMat, G);
      _addMezzanineRailing(group, collisionManager, -8.0, y, 2.0, 12.2, 'z', greenFasciaMat, woodMat, silverMat, G);
      _addMezzanineRailing(group, collisionManager, 8.0, y, 2.0, 12.2, 'z', greenFasciaMat, woodMat, silverMat, G);

      // Periyar Portrait Plaque on Front Mezzanine Fascia (facing entrance)
      const portrait = new THREE.Mesh(
        new THREE.PlaneGeometry(1.1, 1.3),
        new THREE.MeshBasicMaterial({
          map: createSignTexture(['PERIYAR', 'E.V.R'], {
            width: 128, height: 160, bgColor: '#f8fafc', textColor: '#1e293b',
            font: 'bold 24px Georgia, serif', borderColor: '#0e9364',
          }),
        })
      );
      portrait.position.set(0, y + 0.1, 8.15);
      group.add(portrait);
    } else if (f === 2) {
      // Floor 2: West stairwell opening (x: -17.2..-13.0, z: -8..4)
      _addSlab(group, collisionManager, -13, 19, -17, 17, y, marbleMat, G);
      _addSlab(group, collisionManager, -19, -13, -17, -8, y, marbleMat, G);
      _addSlab(group, collisionManager, -19, -13, 4, 17, y, marbleMat, G);
      _addSlab(group, collisionManager, -19, -17.2, -8, 4, y, marbleMat, G);
    } else {
      // Floor 3: East stairwell opening (x: 13..17.2, z: -8..4)
      _addSlab(group, collisionManager, -19, 13, -17, 17, y, marbleMat, G);
      _addSlab(group, collisionManager, 13, 19, -17, -8, y, marbleMat, G);
      _addSlab(group, collisionManager, 13, 19, 4, 17, y, marbleMat, G);
      _addSlab(group, collisionManager, 17.2, 19, -8, 4, y, marbleMat, G);
    }

    // Golden-Ochre Cylindrical Pillars with Silver Bands
    [-9.5, 9.5].forEach((px) => {
      [-11, -3, 5].forEach((pz) => {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, FLOOR_HEIGHT, 14), goldPillarMat);
        pillar.position.set(px, y + FLOOR_HEIGHT / 2, pz);
        group.add(pillar);
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.14, 14), silverMat);
        band.position.set(px, y + 3.2, pz);
        group.add(band);
        collisionManager.addCenteredBox(px, y + FLOOR_HEIGHT / 2, pz, 0.9, FLOOR_HEIGHT, 0.9, G, 'Library Pillar');
      });
    });

    // Mall-Style Bright LED Ceiling Grid + AC Diffusers + Real PointLights!
    [-12, 0, 12].forEach((lx) => {
      [-11, 0, 10].forEach((lz) => {
        const led = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.06, 1.0), ledMat);
        led.position.set(lx, y + FLOOR_HEIGHT - 0.08, lz);
        group.add(led);

        const vent = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 1.0), acVentMat);
        vent.position.set(lx + 3.0, y + FLOOR_HEIGHT - 0.08, lz);
        group.add(vent);
      });
    });

    // Warm/Bright Mall PointLights (4 per floor for vivid, even illumination!)
    [[-9, -7], [9, -7], [-9, 7], [9, 7]].forEach(([px, pz]) => {
      const pt = new THREE.PointLight(0xfffcf5, 22, 24, 1.35);
      pt.position.set(px, y + FLOOR_HEIGHT - 0.5, pz);
      group.add(pt);
    });

    // Suspended Digital Directory Screen on each floor
    const tv = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.9, 0.1),
      new THREE.MeshBasicMaterial({
        map: createSignTexture([`PERIYAR LIBRARY — ${floorLabel}`, 'BOOKS & STUDY HALL'], {
          width: 384, height: 128, bgColor: '#0f172a', textColor: '#e0f2fe', font: 'bold 22px sans-serif',
        }),
      })
    );
    tv.position.set(0, y + 3.3, -2.0);
    group.add(tv);

    // PACKED OPEN-SHELF BOOKCASES (3,800+ Individual 3D Varied Books via 1 InstancedMesh Draw Call!)
    // Always keep the West stairwell (x: -17.2..-13.0, z: -8..4 on F1/F2) and East Glass Pod / stairs completely clear!
    const westInStairZone = f === 1 || f === 2;
    [-16.2, -13.6, -11.0].forEach((bx) => {
      const bzList = westInStairZone && bx < -12.5 ? [-12.5, 8.5] : [-12.5, -7.5, -2.5, 2.5, 8.5];
      bzList.forEach((bz) => {
        _addBookshelf(group, collisionManager, bx, y, bz, shelfFrameMat, bookPlacements, G);
      });
    });
    if (f !== 1) {
      [11.0, 14.8].forEach((bx) => {
        [-12.5, 8.5, 13.0].forEach((bz) => {
          _addBookshelf(group, collisionManager, bx, y, bz, shelfFrameMat, bookPlacements, G);
        });
      });
    } else {
      [11.0, 15.0].forEach((bx) => {
        [8.5, 13.0].forEach((bz) => {
          _addBookshelf(group, collisionManager, bx, y, bz, shelfFrameMat, bookPlacements, G);
        });
      });
    }

    // Comfortable Plush Reading Lounge Sofas & Armchairs near South Atrium Overlook
    [-3.2, 3.2].forEach((lx) => {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.38, 0.9), loungeLeatherMat);
      seat.position.set(lx, y + 0.22, -13.6);
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.56, 0.22), loungeLeatherMat);
      back.position.set(lx, y + 0.52, -13.95);
      const armL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.52, 0.9), loungeLeatherMat);
      armL.position.set(lx - 0.52, y + 0.34, -13.6);
      const armR = armL.clone();
      armR.position.x = lx + 0.52;
      group.add(seat, back, armL, armR);
    });

    // PACKED STUDENT READING TABLES & RED CHAIRS!
    const tableCoords = f === 1
      ? [[-4.2, -11.5], [4.2, -11.5], [-4.2, -7.2], [4.2, -7.2], [-4.2, 11.5], [4.2, 11.5]]
      : [[-4.2, -11.5], [4.2, -11.5], [-4.2, -5.5], [4.2, -5.5], [-4.2, 0.5], [4.2, 0.5], [-4.2, 6.0], [4.2, 6.0]];

    tableCoords.forEach(([tx, tz]) => {
      _addReadingTable(group, collisionManager, tx, y, tz, woodMat, chairMat, G);
    });

    // Digital Library Computer Catalog Terminals + Individual Privacy Study Carrels + Lounge Chairs
    if (f === 0) {
      const catDesk = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.76, 1.0), woodMat);
      catDesk.position.set(7.4, 0.38, 14.4);
      group.add(catDesk);
      collisionManager.addCenteredBox(7.4, 0.4, 14.4, 5.0, 0.8, 1.0, G, 'Catalog Terminal');
      [5.8, 7.4, 9.0].forEach((tx) => {
        const mon = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.05), silverMat);
        mon.position.set(tx, 0.96, 14.4);
        addOfficeChair(group, tx, 0, 13.6, 0);
        group.add(mon);
      });
    } else if (f === 2) {
      populateLaboratoryRoom(group, collisionManager, {
        type: 'computer',
        xMin: -7.2,
        xMax: 7.2,
        zMin: 8.5,
        zMax: 15.6,
        y,
        doorSide: 'north',
        floorH: FLOOR_HEIGHT,
        G,
      });
    }
    // Glass-Partitioned Group Study Room on Floor 1 East Wing
    if (f === 1) {
      const podWallW = new THREE.Mesh(new THREE.BoxGeometry(0.12, FLOOR_HEIGHT - 0.3, 6.2), libGlassMat);
      podWallW.position.set(10.0, y + (FLOOR_HEIGHT - 0.3) / 2, -12.5);
      const podWallS = new THREE.Mesh(new THREE.BoxGeometry(8.0, FLOOR_HEIGHT - 0.3, 0.12), libGlassMat);
      podWallS.position.set(14.0, y + (FLOOR_HEIGHT - 0.3) / 2, -9.4);
      const podDoor = createHingedDoor({
        width: 1.6,
        height: 2.5,
        wallThick: 0.12,
        style: 'steel',
        groupId: G,
        worldX: 10.0,
        worldY: y,
        worldZ: -11.0,
      });
      podDoor.root.rotation.y = Math.PI / 2;
      podDoor.root.position.set(10.0, y, -11.0);
      group.add(podWallW, podWallS, podDoor.root);
    }

    // Individual Study Carrels with Wooden Privacy Wings & Desk Lamps along North Window Wall
    for (let cx = -7.5; cx <= 7.5; cx += 3.0) {
      const desk = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.74, 0.72), woodMat);
      desk.position.set(cx, y + 0.37, -15.6);
      const divL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.55, 0.72), shelfFrameMat);
      divL.position.set(cx - 0.65, y + 1.0, -15.6);
      const lamp = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.16, 10), goldPillarMat);
      lamp.position.set(cx + 0.38, y + 0.98, -15.8);
      addOfficeChair(group, cx, y, -14.8, Math.PI);
      group.add(desk, divL, lamp);
    }

    // Staggered Staircases (G->F1 East, F1->F2 West, F2->F3 East — never stair directly over stair)
    if (f === 0 || f === 2) {
      _buildStairFlight(group, collisionManager, 13.0, 17.2, 4.0, -8.0, y, y + FLOOR_HEIGHT, marbleMat, G);
    } else if (f === 1) {
      _buildStairFlight(group, collisionManager, -17.2, -13.0, 4.0, -8.0, y, y + FLOOR_HEIGHT, marbleMat, G);
    }

    // Floor Sign
    const flSign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 0.55),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(`LIBRARY ${floorLabel}`, {
          width: 384, height: 64, bgColor: '#0e9364', textColor: '#ffffff', font: 'bold 26px sans-serif',
        }),
      })
    );
    flSign.position.set(15.1, y + 3.0, -8.3);
    group.add(flSign);
  }

  // Batch all thousands of varied 3D book volumes across every floor in 1 single draw call
  if (bookPlacements.length > 0) {
    const bookGeo = new THREE.BoxGeometry(1, 1, 1);
    const bookMat = new THREE.MeshStandardMaterial({ roughness: 0.65 });
    const inst = new THREE.InstancedMesh(bookGeo, bookMat, bookPlacements.length);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    for (let i = 0; i < bookPlacements.length; i++) {
      const b = bookPlacements[i];
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(b.tilt, 0, 0);
      dummy.scale.set(b.w, b.h, b.t);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      inst.setColorAt(i, col.setHex(b.color));
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    group.add(inst);
  }
  void booksMat;

  // Exit Gate & Pad at Ground Floor South Entrance
  const libExitGate = createDoubleDoorGate({ width: 4.8, height: 3.4, style: 'glass-silver' });
  libExitGate.position.set(0, 0, 16.75);
  group.add(libExitGate);

  const exitPad = new THREE.Mesh(
    new THREE.RingGeometry(1.0, 1.4, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  exitPad.rotation.x = -Math.PI / 2;
  exitPad.position.set(0, 0.04, 15.0);
  group.add(exitPad);

  const exitSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 0.6),
    new THREE.MeshBasicMaterial({
      map: createSignTexture('EXIT TO GARDEN', {
        width: 320, height: 80, bgColor: '#0e9364', textColor: '#ffffff', font: 'bold 32px sans-serif',
      }),
    })
  );
  exitSign.rotation.y = Math.PI;
  exitSign.position.set(0, 3.2, 16.75);
  group.add(exitSign);

  const exitTrigger = {
    id: 'library-exit',
    position: new THREE.Vector3(0, 0, 15.0),
    radius: 2.5,
    label: 'Exit to Library Garden',
    action: 'exit-interior',
  };

  return {
    group,
    spawnPoint: new THREE.Vector3(0, 0, 13.2),
    spawnYaw: Math.PI,
    bounds: { minX: -18.4, maxX: 18.4, minZ: -16.4, maxZ: 16.4 },
    cameraBounds: { minX: -18.0, maxX: 18.0, minY: 0.6, maxY: 16.2, minZ: -16.0, maxZ: 16.0 },
    exitTrigger,
    liftTriggers,
    update() {},
  };
}

function _buildFaceScannerGates(group, collisionManager, silverMat, G) {
  const scannerGlowMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
  const screenMat = new THREE.MeshBasicMaterial({
    map: createSignTexture(['FACE SCAN', 'VERIFIED'], {
      width: 128, height: 96, bgColor: '#082f49', textColor: '#38bdf8', font: 'bold 20px sans-serif',
    }),
  });

  [-4.2, -1.8, 1.8, 4.2].forEach((tx) => {
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.05, 1.3), silverMat);
    ped.position.set(tx, 0.525, 11.0);
    group.add(ped);
    collisionManager.addCenteredBox(tx, 0.55, 11.0, 0.36, 1.1, 1.3, G, 'Face Scanner Turnstile');

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.16), silverMat);
    head.position.set(tx, 1.24, 11.25);
    head.rotation.x = -0.35;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.24), screenMat);
    screen.position.set(tx, 1.25, 11.34);
    screen.rotation.x = -0.35;
    const ring = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.04), scannerGlowMat);
    ring.position.set(tx, 1.4, 11.28);
    group.add(head, screen, ring);
  });

  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 0.65),
    new THREE.MeshBasicMaterial({
      map: createSignTexture('BIOMETRIC FACE SCANNER ENTRY', {
        width: 512, height: 72, bgColor: '#0f172a', textColor: '#38bdf8', font: 'bold 28px sans-serif',
      }),
    })
  );
  banner.position.set(0, 2.75, 11.0);
  group.add(banner);
}

function _addMezzanineRailing(group, collisionManager, x, y, z, len, axis, fasciaMat, woodMat, silverMat, G) {
  const w = axis === 'x' ? len : 0.25;
  const d = axis === 'z' ? len : 0.25;

  const fascia = new THREE.Mesh(new THREE.BoxGeometry(w, 0.55, d), fasciaMat);
  fascia.position.set(x, y + 0.2, z);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), woodMat);
  rail.position.set(x, y + 1.05, z);
  const midBar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), silverMat);
  midBar.position.set(x, y + 0.72, z);
  group.add(fascia, rail, midBar);

  collisionManager.addCenteredBox(x, y + 0.55, z, w, 1.1, d, G, 'Mezzanine Railing');
}

const _shelfPlankGeo = new THREE.BoxGeometry(0.76, 0.045, 3.1);
const _shelfSideGeo = new THREE.BoxGeometry(0.78, 2.25, 0.06);
const _shelfCoreGeo = new THREE.BoxGeometry(0.05, 2.2, 3.08);
const _bookPalette = [0x1d4ed8, 0xb91c1c, 0x15803d, 0xb45309, 0x6d28d9, 0x0f766e, 0xbe185d, 0x334155, 0xd97706];

function _addBookshelf(group, collisionManager, x, y, z, frameMat, bookPlacements, G) {
  // Open 5-tier double-sided bookcase frame (upright sides, center spine & 5 horizontal wood shelves)
  const core = new THREE.Mesh(_shelfCoreGeo, frameMat);
  core.position.set(x, y + 1.12, z);
  const sideN = new THREE.Mesh(_shelfSideGeo, frameMat);
  sideN.position.set(x, y + 1.12, z - 1.54);
  const sideS = new THREE.Mesh(_shelfSideGeo, frameMat);
  sideS.position.set(x, y + 1.12, z + 1.54);
  group.add(core, sideN, sideS);

  for (let tier = 0; tier < 5; tier++) {
    const sy = y + 0.16 + tier * 0.48;
    const plank = new THREE.Mesh(_shelfPlankGeo, frameMat);
    plank.position.set(x, sy, z);
    group.add(plank);

    if (tier < 4) {
      // Populate 14 actual 3D varied-height/color books per tier per side (~112 3D books per shelf!)
      for (const sideDir of [-1, 1]) {
        for (let b = 0; b < 7; b++) {
          const seed = Math.abs(Math.round(x * 13 + z * 7 + tier * 17 + b * 31));
          const h = 0.24 + (seed % 5) * 0.032;
          const t = 0.07 + (seed % 3) * 0.025;
          const w = 0.24 + (seed % 2) * 0.04;
          bookPlacements.push({
            x: x + sideDir * 0.19,
            y: sy + 0.02 + h / 2,
            z: z - 1.28 + b * 0.42 + (seed % 3) * 0.03,
            w,
            h,
            t,
            tilt: b === 6 && seed % 4 === 0 ? 0.16 : 0,
            color: _bookPalette[(seed + tier + b) % _bookPalette.length],
          });
        }
      }
    }
  }
  collisionManager.addCenteredBox(x, y + 1.1, z, 0.84, 2.25, 3.2, G, 'Library Bookshelf');
}

function _addReadingTable(group, collisionManager, x, y, z, woodMat, chairMat, G) {
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 1.4), woodMat);
  top.position.set(x, y + 0.76, z);
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.72, 1.0), woodMat);
  base.position.set(x, y + 0.36, z);
  group.add(top, base);

  [[-0.7, -0.95], [0.7, -0.95], [-0.7, 0.95], [0.7, 0.95]].forEach(([dx, dz]) => {
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.45, 0.48), chairMat);
    chair.position.set(x + dx, y + 0.225, z + dz);
    group.add(chair);
  });

  collisionManager.addCenteredBox(x, y + 0.45, z, 2.5, 0.9, 2.3, G, 'Library Reading Table');
}

function _addSlab(group, collisionManager, xMin, xMax, zMin, zMax, y, mat, G) {
  const w = xMax - xMin;
  const d = zMax - zMin;
  const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.25, d), mat);
  slab.position.set((xMin + xMax) / 2, y - 0.125, (zMin + zMax) / 2);
  slab.receiveShadow = true;
  group.add(slab);
  collisionManager.addFloor(xMin, xMax, zMin, zMax, y, G);
}

function _addWall(group, collisionManager, x, y, z, w, h, d, mat, G) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  group.add(mesh);
  collisionManager.addCenteredBox(x, y, z, w, h, d, G, 'Library Wall');
}

function _buildStairFlight(group, collisionManager, xMin, xMax, zStart, zEnd, yStart, yEnd, mat, G) {
  buildStairFlightWithRailings(group, collisionManager, xMin, xMax, zStart, zEnd, yStart, yEnd, G, 14);
}
