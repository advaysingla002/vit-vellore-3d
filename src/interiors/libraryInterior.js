import * as THREE from 'three';
import { createSignTexture, createWoodTexture } from '../core/textures.js';
import { createDoubleDoorGate } from '../core/doors.js';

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

  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.2, metalness: 0.08 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf7f3ea, roughness: 0.72 });
  const goldPillarMat = new THREE.MeshStandardMaterial({ color: 0xd4962a, roughness: 0.32, metalness: 0.22 });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xdbe4ee, roughness: 0.22, metalness: 0.7 });
  const greenFasciaMat = new THREE.MeshStandardMaterial({ color: 0x0e9364, roughness: 0.45 });
  const woodMat = new THREE.MeshStandardMaterial({ map: createWoodTexture(1, 1), roughness: 0.6 });
  const chairMat = new THREE.MeshStandardMaterial({ color: 0xc93b2e, roughness: 0.65 });
  const shelfFrameMat = new THREE.MeshStandardMaterial({ color: 0xba884e, roughness: 0.65 });
  const booksMat = new THREE.MeshStandardMaterial({ map: createBookSpineTexture(), roughness: 0.7 });
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const acVentMat = new THREE.MeshStandardMaterial({ color: 0xb0bac5, roughness: 0.45 });

  // 1. Bright Perimeter Walls & Ceiling
  _addWall(group, collisionManager, 0, totalH / 2, -roomD / 2, roomW, totalH, 0.4, wallMat, G);
  _addWall(group, collisionManager, 0, totalH / 2, roomD / 2, roomW, totalH, 0.4, wallMat, G);
  _addWall(group, collisionManager, -roomW / 2, totalH / 2, 0, 0.4, totalH, roomD, wallMat, G);
  _addWall(group, collisionManager, roomW / 2, totalH / 2, 0, 0.4, totalH, roomD, wallMat, G);

  const topCeil = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomD),
    new THREE.MeshBasicMaterial({ color: 0xfafbfd })
  );
  topCeil.rotation.x = Math.PI / 2;
  topCeil.position.y = totalH;
  group.add(topCeil);

  // 2. Biometric Face-Scanning Turnstile Gates at Ground Floor Entrance (z = 11.2)
  _buildFaceScannerGates(group, collisionManager, silverMat, G);

  // 3. Build 4 Levels: Ground Floor (0) + Floor 1 (1) + Floor 2 (2) + Floor 3 (3)
  for (let f = 0; f < NUM_FLOORS; f++) {
    const y = f * FLOOR_HEIGHT;
    const floorLabel = f === 0 ? 'GROUND FLOOR (AC)' : `FLOOR ${f} (AC)`;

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
    } else {
      // Floors 2 & 3 full floors (with stairwell opening at x: 13..17.2, z: -8..4)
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

    // PACKED BOOKSHELVES across West, East & North aisles!
    [-16.2, -13.6, -11.0].forEach((bx) => {
      [-12.5, -7.5, -2.5, 2.5, 7.5].forEach((bz) => {
        _addBookshelf(group, collisionManager, bx, y, bz, shelfFrameMat, booksMat, G);
      });
    });
    if (f !== 1) {
      [11.0, 14.8].forEach((bx) => {
        [-12.5, 8.5, 13.0].forEach((bz) => {
          _addBookshelf(group, collisionManager, bx, y, bz, shelfFrameMat, booksMat, G);
        });
      });
    } else {
      [11.0, 15.0].forEach((bx) => {
        [-12.5, 8.5, 13.0].forEach((bz) => {
          _addBookshelf(group, collisionManager, bx, y, bz, shelfFrameMat, booksMat, G);
        });
      });
    }

    // PACKED STUDENT READING TABLES & RED CHAIRS!
    const tableCoords = f === 1
      ? [[-4.2, -11.5], [4.2, -11.5], [-4.2, -7.2], [4.2, -7.2], [-4.2, 11.5], [4.2, 11.5]]
      : [[-4.2, -11.5], [4.2, -11.5], [-4.2, -5.5], [4.2, -5.5], [-4.2, 0.5], [4.2, 0.5], [-4.2, 6.0], [4.2, 6.0]];

    tableCoords.forEach(([tx, tz]) => {
      _addReadingTable(group, collisionManager, tx, y, tz, woodMat, chairMat, G);
    });

    // East Staircase connecting Ground -> Floor 1 -> Floor 2 -> Floor 3
    if (f < NUM_FLOORS - 1) {
      _buildStairFlight(group, collisionManager, 13.2, 17.0, 4.0, -8.0, y, y + FLOOR_HEIGHT, marbleMat, G);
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

function _addBookshelf(group, collisionManager, x, y, z, frameMat, booksMat, G) {
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.2, 3.2), frameMat);
  shelf.position.set(x, y + 1.1, z);
  const books = new THREE.Mesh(new THREE.BoxGeometry(0.78, 2.0, 3.0), booksMat);
  books.position.set(x, y + 1.1, z);
  group.add(shelf, books);
  collisionManager.addCenteredBox(x, y + 1.1, z, 0.82, 2.2, 3.2, G, 'Library Bookshelf');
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
  const steps = 14;
  const w = xMax - xMin;
  const dz = (zEnd - zStart) / steps;
  const dy = (yEnd - yStart) / steps;

  for (let i = 0; i < steps; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(w, dy, Math.abs(dz)), mat);
    step.position.set((xMin + xMax) / 2, yStart + dy * (i + 0.5), zStart + dz * (i + 0.5));
    group.add(step);
  }

  collisionManager.addRamp(xMin, xMax, Math.min(zStart, zEnd), Math.max(zStart, zEnd), 'z', zStart, zEnd, yStart, yEnd, G);
}
