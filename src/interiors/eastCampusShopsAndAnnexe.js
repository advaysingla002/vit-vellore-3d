import * as THREE from 'three';
import { createSignTexture, createWoodTexture } from '../core/textures.js';
import { createCollegeStudent } from '../core/realisticCharacters.js';

function createInteriorShell(group, collisionManager, groupId, W, D, H, floorMat, wallMat, ceilMat) {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = H;
  group.add(ceil);

  const addWall = (w, h, d, x, y, z, mat = wallMat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    group.add(m);
    collisionManager.addCenteredBox(x, y, z, w, h, d, groupId, 'Interior Wall');
  };

  addWall(W, H, 0.4, 0, H / 2, -D / 2);
  addWall(W, H, 0.4, 0, H / 2, D / 2);
  addWall(0.4, H, D, -W / 2, H / 2, 0);
  addWall(0.4, H, D, W / 2, H / 2, 0);

  return { addWall };
}

let _shopNpcCount = 0;
function addNPC(group, x, z, rotY, shirtColor, isFemale = false) {
  const { root: npc } = createCollegeStudent(isFemale, _shopNpcCount++);
  npc.position.set(x, 0, z);
  npc.rotation.y = rotY;
  group.add(npc);
}

/**
 * 1. Simple TT Annexe Interior (Teacher's Cabins — intentionally simple, not deluxe)
 */
export function buildTTAnnexeInterior(collisionManager) {
  const groupId = 'ttAnnexe';
  const group = new THREE.Group();
  group.visible = false;

  const W = 22;
  const D = 26;
  const H = 4.2;
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 });
  const ceilMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.9 });
  const { addWall } = createInteriorShell(group, collisionManager, groupId, W, D, H, floorMat, wallMat, ceilMat);

  group.add(new THREE.AmbientLight(0xfff4e0, 0.16));
  const dir = new THREE.DirectionalLight(0xfff5e4, 0.28);
  dir.position.set(4, 3.8, 4);
  group.add(dir);
  const pt = new THREE.PointLight(0xfff2dc, 16, 22, 1.4);
  pt.position.set(0, 3.8, 0);
  group.add(pt);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });

  // 6 simple Teacher's Cabins (3 on West side, 3 on East side)
  for (let i = 0; i < 3; i++) {
    const cz = -8 + i * 8;
    for (const side of [-1, 1]) {
      const cx = side * 7.2;
      // Partition wall with open doorway
      addWall(0.25, 3.2, 7.6, side * 3.8, 1.6, cz, wallMat);
      const desk = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.75, 0.9), woodMat);
      desk.position.set(cx, 0.38, cz);
      const chair = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.9, 0.55), chairMat);
      chair.position.set(cx + side * 0.9, 0.45, cz);
      group.add(desk, chair);
      collisionManager.addCenteredBox(cx, 0.4, cz, 1.8, 0.8, 0.9, groupId, "Teacher's Desk");

      const plate = new THREE.Mesh(
        new THREE.PlaneGeometry(1.6, 0.42),
        new THREE.MeshBasicMaterial({
          map: createSignTexture([`CABIN ${i * 2 + (side < 0 ? 1 : 2)}`, 'FACULTY'], {
            width: 256,
            height: 80,
            bgColor: '#1e293b',
            textColor: '#f8fafc',
            font: 'bold 22px sans-serif',
          }),
        })
      );
      plate.position.set(side * 3.65, 2.1, cz);
      plate.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      group.add(plate);
    }
  }

  const exitPad = new THREE.Mesh(
    new THREE.RingGeometry(0.9, 1.2, 20),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  exitPad.rotation.x = -Math.PI / 2;
  exitPad.position.set(0, 0.03, D / 2 - 1.8);
  group.add(exitPad);

  return {
    group,
    spawnPoint: new THREE.Vector3(0, 0, D / 2 - 3.6),
    spawnYaw: Math.PI,
    bounds: { minX: -W / 2 + 0.6, maxX: W / 2 - 0.6, minZ: -D / 2 + 0.6, maxZ: D / 2 - 0.6 },
    cameraBounds: { minX: -W / 2 + 0.5, maxX: W / 2 - 0.5, minY: 0.6, maxY: H - 0.4, minZ: -D / 2 + 0.5, maxZ: D / 2 - 0.5 },
    exitTrigger: {
      id: 'tt-annexe-exit',
      position: new THREE.Vector3(0, 0, D / 2 - 1.8),
      radius: 2.2,
      label: 'Exit TT Annexe to Campus',
      action: 'exit-interior',
    },
    liftTriggers: [],
    update() {},
  };
}

/**
 * 2. ULTRA DELUXE Balaji Book Stores Interior (Books + Stationery Superstore)
 */
export function buildBalajiBookStoreInterior(collisionManager) {
  const groupId = 'balajiBookStore';
  const group = new THREE.Group();
  group.visible = false;

  const W = 28;
  const D = 24;
  const H = 5.0;
  const floorMat = new THREE.MeshStandardMaterial({ map: createWoodTexture(6, 5), roughness: 0.32, metalness: 0.08 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xfff8eb, roughness: 0.55 });
  const ceilMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 });
  createInteriorShell(group, collisionManager, groupId, W, D, H, floorMat, wallMat, ceilMat);

  group.add(new THREE.AmbientLight(0xfff4e0, 0.16));
  for (const [lx, lz] of [[-7, -6], [7, -6], [-7, 4], [7, 4]]) {
    const pt = new THREE.PointLight(0xfff2dc, 16, 18, 1.45);
    pt.position.set(lx, 4.4, lz);
    group.add(pt);
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.1, 1.2),
      new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xfff3d1, emissiveIntensity: 0.9 })
    );
    panel.position.set(lx, 4.92, lz);
    group.add(panel);
  }

  // Grand Banner Sign behind Checkout Counter
  const storeBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 1.8),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['BALAJI BOOK STORES', 'TEXTBOOKS • NOTEBOOKS • ART & STATIONERY'], {
        width: 640,
        height: 128,
        bgColor: '#991b1b',
        textColor: '#fef08a',
        font: 'bold 28px Georgia, serif',
      }),
    })
  );
  storeBanner.position.set(0, 3.6, -D / 2 + 0.25);
  group.add(storeBanner);

  // Deluxe Checkout & Billing Counter at North end
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.45 });
  const marbleTopMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 });
  const counter = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.05, 1.3), woodMat);
  counter.position.set(0, 0.52, -D / 2 + 2.6);
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(8.7, 0.1, 1.45), marbleTopMat);
  counterTop.position.set(0, 1.08, -D / 2 + 2.6);
  group.add(counter, counterTop);
  collisionManager.addCenteredBox(0, 0.55, -D / 2 + 2.6, 8.7, 1.1, 1.45, groupId, 'Checkout Counter');

  // POS Monitors & Shopkeeper NPC
  for (const mx of [-2.2, 2.2]) {
    const mon = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.45, 0.08), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    mon.position.set(mx, 1.38, -D / 2 + 2.5);
    group.add(mon);
  }
  addNPC(group, 0, -D / 2 + 1.5, 0, 0xb91c1c, false);

  // 4 Tall Double-Sided Book & Stationery Aisles packed with colorful books, notebooks, pens & art supplies
  const bookColors = [0xdc2626, 0x2563eb, 0x16a34a, 0xf59e0b, 0x7c3aed, 0xdb2777, 0x0891b2];
  const bookMats = bookColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 }));

  for (const [ax, az] of [[-7.2, -3.5], [7.2, -3.5], [-7.2, 3.2], [7.2, 3.2]]) {
    const rack = new THREE.Mesh(new THREE.BoxGeometry(7.6, 2.4, 1.1), woodMat);
    rack.position.set(ax, 1.2, az);
    group.add(rack);
    collisionManager.addCenteredBox(ax, 1.2, az, 7.6, 2.4, 1.1, groupId, 'Stationery Shelf');

    for (let shelfY = 0.55; shelfY <= 2.15; shelfY += 0.52) {
      for (let bx = -3.3; bx <= 3.3; bx += 0.42) {
        for (const sideZ of [-0.58, 0.58]) {
          const item = new THREE.Mesh(
            new THREE.BoxGeometry(0.32, 0.34, 0.14),
            bookMats[Math.abs(Math.round(bx * 10 + shelfY * 3)) % bookMats.length]
          );
          item.position.set(ax + bx, shelfY, az + sideZ);
          group.add(item);
        }
      }
    }
  }

  // Central Stationery Island Displays (Pens, Geometry Boxes, Calculators, Backpacks)
  const glassDispMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.45, roughness: 0.1 });
  for (const iz of [-2.2, 3.2]) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.85, 2.2), woodMat);
    base.position.set(0, 0.42, iz);
    const glassCase = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.45, 2.0), glassDispMat);
    glassCase.position.set(0, 1.07, iz);
    group.add(base, glassCase);
    collisionManager.addCenteredBox(0, 0.65, iz, 3.2, 1.3, 2.2, groupId, 'Stationery Display');
    for (let k = 0; k < 5; k++) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.16, 0.5), bookMats[(k + 2) % bookMats.length]);
      box.position.set(-1.1 + k * 0.55, 0.94, iz);
      group.add(box);
    }
  }

  // Browsing Student NPCs
  addNPC(group, -4.5, -1.2, Math.PI / 2, 0x2563eb, true);
  addNPC(group, 4.5, 4.8, -Math.PI / 2, 0x059669, false);

  const exitPad = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.3, 24),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide })
  );
  exitPad.rotation.x = -Math.PI / 2;
  exitPad.position.set(0, 0.04, D / 2 - 1.8);
  group.add(exitPad);

  return {
    group,
    spawnPoint: new THREE.Vector3(0, 0, D / 2 - 3.5),
    spawnYaw: Math.PI,
    bounds: { minX: -W / 2 + 0.6, maxX: W / 2 - 0.6, minZ: -D / 2 + 0.6, maxZ: D / 2 - 0.6 },
    cameraBounds: { minX: -W / 2 + 0.5, maxX: W / 2 - 0.5, minY: 0.6, maxY: H - 0.4, minZ: -D / 2 + 0.5, maxZ: D / 2 - 0.5 },
    exitTrigger: {
      id: 'balaji-bookstore-exit',
      position: new THREE.Vector3(0, 0, D / 2 - 1.8),
      radius: 2.3,
      label: 'Exit Balaji Book Stores',
      action: 'exit-interior',
    },
    liftTriggers: [],
    update() {},
  };
}

