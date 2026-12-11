import * as THREE from 'three';
import { buildStairFlightWithRailings } from '../core/stairs.js';
import { createMarbleFloorTexture, createSignTexture, createWoodTexture, createFloorTileTexture } from '../core/textures.js';
import { createCollegeStudent } from '../core/realisticCharacters.js';
import { createHingedDoor } from '../core/doors.js';
import {
  addCorridorWaterDispenser,
  addHostelTVAndRecLounge,
  addInteriorWindow,
  addOfficeChair,
  addSpinningCeilingFan,
  addWashroomPolish,
} from './labBuilder.js';

/**
 * Shared parameterized luxury girls hostel interior matching the architectural floor plan:
 * - Left Wing: Furnished individual/shared bedrooms with wood floors, glass windows, beds,
 *   study desks, chairs, and tall wardrobes.
 * - Center Hub: Marble-tiled Floor Common Area, plush sofas, study tables, reception counter,
 *   double-flight staircase, and glass elevator shaft across all floors.
 * - Right Wing: Vanity counter with row of ceramic washbasins & mirrors, frosted-glass Shower
 *   Bathroom Stalls, partitioned Toilet Cubicles, and Laundry Room with front-load washing machines.
 */
function buildLuxuryHostelInterior(
  collisionManager,
  {
    groupId,
    title,
    subtitle,
    floors,
    accentHex,
    wallHex,
    signBg,
    exitId,
    exitLabel,
  }
) {
  const group = new THREE.Group();
  group.name = `${groupId}Interior`;
  group.visible = false;

  const W = 68;
  const D = 44;
  const floorH = 4.2;
  const totalH = floors * floorH;

  const marbleMat = new THREE.MeshStandardMaterial({
    map: createMarbleFloorTexture(10, 7),
    color: 0xe6dfd5,
    roughness: 0.28,
    metalness: 0.06,
  });
  const woodFloorMat = new THREE.MeshStandardMaterial({
    map: createWoodTexture(10, 7),
    roughness: 0.42,
  });
  const wetTileMat = new THREE.MeshStandardMaterial({
    map: createFloorTileTexture(8, 6),
    color: 0xdbe6ea,
    roughness: 0.34,
  });
  const wallMat = new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.72 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.42, metalness: 0.28 });
  const oakMat = new THREE.MeshStandardMaterial({ color: 0x9c7248, roughness: 0.56 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x4e2e1a, roughness: 0.5 });
  const sofaMat = new THREE.MeshStandardMaterial({ color: 0x8d7b71, roughness: 0.78 });
  const porcelainMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.22, metalness: 0.05 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.14, metalness: 0.9 });
  const stallMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.48 });
  const glassFrostMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.42,
    roughness: 0.16,
  });
  const mirrorMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.05,
    metalness: 0.94,
    envMapIntensity: 2.0,
  });
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff6e5,
    emissiveIntensity: 0.9,
  });

  const quiltPalette = [0xe11d48, 0x0d9488, 0xd97706, 0x7c3aed, 0x2563eb];
  const quiltMats = quiltPalette.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.72 }));

  group.add(new THREE.AmbientLight(0xfff4e2, 0.14));
  const dirLight = new THREE.DirectionalLight(0xfff6e8, 0.26);
  dirLight.position.set(12, totalH + 6, 12);
  group.add(dirLight);

  function addBox(w, h, d, x, y, z, mat, collide = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    group.add(m);
    if (collide) collisionManager.addCenteredBox(x, y, z, w, h, d, groupId, `${title} Wall`);
    return m;
  }

  function addSlab(minX, maxX, minZ, maxZ, yCenter, mat) {
    const w = maxX - minX;
    const d = maxZ - minZ;
    addBox(w, 0.24, d, (minX + maxX) / 2, yCenter, (minZ + maxZ) / 2, mat, false);
    collisionManager.addFloor(minX, maxX, minZ, maxZ, yCenter + 0.12, groupId);
  }

  function addPlaque(lines, x, y, z, rotY, bg = signBg, w = 4.6, h = 0.88) {
    const s = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(lines, {
          width: 480,
          height: 96,
          bgColor: bg,
          textColor: '#fef08a',
          font: 'bold 22px Georgia, serif',
        }),
      })
    );
    s.position.set(x, y, z);
    s.rotation.y = rotY;
    group.add(s);
  }

  // Outer Perimeter Walls + Finished Architectural Roof Slab
  addBox(W, totalH, 0.5, 0, totalH / 2, -D / 2, wallMat);
  addBox(W, totalH, 0.5, 0, totalH / 2, D / 2, wallMat);
  addBox(0.5, totalH, D, -W / 2, totalH / 2, 0, wallMat);
  addBox(0.5, totalH, D, W / 2, totalH / 2, 0, wallMat);
  addBox(W, 0.35, D, 0, totalH, 0, wallMat, false);

  // Glass & Accent Elevator Shaft at Center-South Right (x = 7.5, z = 14)
  const liftX = 7.5;
  const liftZ = 14;
  const liftShaft = new THREE.Mesh(new THREE.BoxGeometry(3.2, totalH, 3.2), glassFrostMat);
  liftShaft.position.set(liftX, totalH / 2, liftZ);
  group.add(liftShaft);

  const liftTriggers = [];
  const fanSpinners = [];

  for (let f = 0; f < floors; f++) {
    const y = f * floorH;

    // Floor slabs cleanly split around central stairwell opening (x: 1.5..8.5, z: 2.0..11.0)
    if (f === 0) {
      addBox(W, 0.12, D, 0, 0.06, 0, marbleMat, false);
      collisionManager.addFloor(-W / 2, W / 2, -D / 2, D / 2, 0.12, groupId);
    } else {
      addSlab(-W / 2, 1.5, -D / 2, D / 2, y, marbleMat);
      addSlab(8.5, W / 2, -D / 2, D / 2, y, marbleMat);
      addSlab(1.5, 8.5, -D / 2, 2.0, y, marbleMat);
      addSlab(1.5, 8.5, 11.0, D / 2, y, marbleMat);
      addBox(0.14, 1.0, 9.0, 1.5, y + 0.6, 6.5, accentMat, true);
      addBox(0.14, 1.0, 9.0, 8.5, y + 0.6, 6.5, accentMat, true);
    }

    // Staggered staircase connecting Floor f -> f+1
    if (f < floors - 1) {
      const yBase = y + 0.12;
      const yTop = (f + 1) * floorH + 0.12;
      const yMid = (yBase + yTop) / 2;
      buildStairFlightWithRailings(group, collisionManager, 1.8, 4.7, 10.5, 5.2, yBase, yMid, groupId, 10);
      addSlab(1.6, 8.4, 2.2, 5.2, yMid - 0.12, oakMat);
      buildStairFlightWithRailings(group, collisionManager, 5.3, 8.2, 5.2, 10.5, yMid, yTop, groupId, 10);
    }

    // Balanced overhead lighting across Left Bedrooms, Center Lounge, & Right Wet Wing
    for (const lx of [-21, 0, 21]) {
      const pt = new THREE.PointLight(0xfff4e2, 20, 32, 1.4);
      pt.position.set(lx, y + 3.6, 0);
      group.add(pt);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.6), ledMat);
      bar.position.set(lx, y + floorH - 0.18, 0);
      group.add(bar);
    }

    // Elevator trigger pad
    const nextF = (f + 1) % floors;
    const pad = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.15, 20),
      new THREE.MeshBasicMaterial({ color: accentHex, side: THREE.DoubleSide })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(liftX - 2.8, y + 0.14, liftZ);
    group.add(pad);
    liftTriggers.push({
      id: `${groupId}-lift-${f}`,
      position: new THREE.Vector3(liftX - 2.8, y + 0.12, liftZ),
      radius: 2.2,
      label: `${title} Lift: Floor ${f + 1} → Floor ${nextF + 1}`,
      action: 'use-lift',
      targetPos: new THREE.Vector3(liftX - 2.8, nextF * floorH + 0.15, liftZ + 2.2),
    });

    // === 1. LEFT WING (x: -33.5 .. -10): LUXURY FURNISHED BEDROOMS (4 West Rooms + 2 North/South Suites) ===
    const woodPatch = new THREE.Mesh(new THREE.PlaneGeometry(23.2, D - 1.2), woodFloorMat);
    woodPatch.rotation.x = -Math.PI / 2;
    woodPatch.position.set(-22.0, y + 0.135, 0);
    woodPatch.receiveShadow = true;
    group.add(woodPatch);

    // East dividing corridor wall separating Bedrooms & Center Lounge (openings to North/South rooms)
    addBox(0.24, floorH - 0.25, 13.0, -10.5, y + floorH / 2, -14.5, wallMat, true);
    addBox(0.24, floorH - 0.25, 13.0, -10.5, y + floorH / 2, 14.5, wallMat, true);

    for (let r = 0; r < 5; r++) {
      const rz = -17.2 + r * 8.6;
      const roomMinZ = rz - 4.1;
      // Room divider wall with hallway entry gap on East (-14 .. -10.5)
      if (r > 0) {
        addBox(19.5, floorH - 0.25, 0.22, -23.8, y + floorH / 2, roomMinZ, wallMat, true);
      }

      // 2 Beds with colored quilts & pillows
      for (const bzOff of [-2.0, 1.8]) {
        addBox(2.0, 0.44, 1.15, -31.8, y + 0.34, rz + bzOff, oakMat, true);
        addBox(1.5, 0.14, 1.05, -31.4, y + 0.6, rz + bzOff, quiltMats[(r + f) % quiltMats.length], false);
        addBox(0.42, 0.14, 0.8, -32.4, y + 0.64, rz + bzOff, porcelainMat, false);
      }

      // Study Desk + Chair + Tall Oak Wardrobe + Wall Bookshelf, Window, Wall Light & Ceiling Fan
      addBox(1.65, 0.74, 0.75, -26.5, y + 0.49, rz - 2.9, oakMat, true);
      addOfficeChair(group, -26.5, y + 0.12, rz - 1.9, Math.PI);
      addBox(1.2, 0.8, 0.3, -26.5, y + 1.5, rz - 3.1, oakMat, false);
      addBox(0.18, 0.12, 0.04, -27.5, y + 0.9, rz - 3.25, porcelainMat, false);
      addBox(1.15, 2.2, 0.7, -23.4, y + 1.22, rz - 2.9, darkWoodMat, true);
      addInteriorWindow(group, -33.7, y + 2.25, rz, Math.PI / 2, 2.4, 1.45);
      addBox(0.08, 0.14, 0.85, -33.6, y + 3.05, rz, ledMat, false);
      if (r % 2 === 0) {
        fanSpinners.push(addSpinningCeilingFan(group, -24.5, y + floorH - 0.14, rz, 0.56));
      }
      // Hinged door into bedroom along East hallway
      const bDoor = createHingedDoor({
        width: 1.35,
        height: 2.5,
        wallThick: 0.2,
        style: 'oak',
        swingAngle: 1.35,
        groupId,
        worldX: -14.0,
        worldY: y + 0.12,
        worldZ: rz,
      });
      bDoor.root.rotation.y = Math.PI / 2;
      bDoor.root.position.set(-14.0, y + 0.12, rz);
      group.add(bDoor.root);
    }

    // === 2. CENTER ATRIUM (x: -10 .. +11): FLOOR COMMON AREA, SOFA LOUNGE, STUDY TABLES & SIGNAGE ===
    if (f === 0) {
      addPlaque([title, subtitle], 0, 3.25, -D / 2 + 0.38, 0, signBg, 9.6, 1.45);
      // Hostesses / Female Students chatting in lobby
      const { root: s1 } = createCollegeStudent(true, 1);
      s1.position.set(-4.5, 0.12, -13.5);
      s1.rotation.y = 0.6;
      const { root: s2 } = createCollegeStudent(true, 3);
      s2.position.set(-2.9, 0.12, -13.0);
      s2.rotation.y = -2.2;
      group.add(s1, s2);
    }

    // Reception / Floor Common Area Counter & Lounge Sofas (North Center z: -18..-8)
    addBox(4.8, 1.02, 0.95, 2.5, y + 0.63, -8.5, porcelainMat, true);
    addPlaque([`${title} — F${f + 1}`, 'FLOOR COMMON AREA & LOUNGE'], 2.5, y + 2.35, -3.2, 0, signBg, 5.2, 0.78);

    // Sofa seating & Coffee Table in Lounge (`x: -7 .. -1, z: -18 .. -10`)
    addBox(3.4, 0.48, 1.05, -4.5, y + 0.36, -18.2, sofaMat, true);
    addBox(1.05, 0.48, 3.2, -7.8, y + 0.36, -15.2, sofaMat, true);
    addBox(1.6, 0.42, 1.0, -4.5, y + 0.33, -15.0, oakMat, true);

    // Common Study Tables & TV / Recreation Lounge & Corridor Water Dispenser
    addBox(2.6, 0.76, 1.0, -4.5, y + 0.5, 1.5, oakMat, true);
    addBox(2.6, 0.76, 1.0, -4.5, y + 0.5, 6.2, oakMat, true);
    addHostelTVAndRecLounge(group, collisionManager, -3.5, y + 0.12, 15.0, groupId);
    addCorridorWaterDispenser(group, collisionManager, 9.8, y + 0.12, 2.5, groupId);

    // === 3. RIGHT WING (x: +11 .. +33.5): WASHBASINS, SHOWER STALLS, TOILETS & WASHING ROOM ===
    const rightTile = new THREE.Mesh(new THREE.PlaneGeometry(22.4, D - 1.2), wetTileMat);
    rightTile.rotation.x = -Math.PI / 2;
    rightTile.position.set(22.2, y + 0.135, 0);
    rightTile.receiveShadow = true;
    group.add(rightTile);

    // Corridor divider separating Center Lobby from Wet Wing (doorway gap z: -11..-4 & z: 12..18)
    addBox(0.24, floorH - 0.25, 11.0, 11.2, y + floorH / 2, -16.2, wallMat, true);
    addBox(0.24, floorH - 0.25, 13.0, 11.2, y + floorH / 2, 3.0, wallMat, true);

    // A. Long Vanity Counter with 4 Ceramic Washbasins & Mirrors (x: 12.2..13.8, z: -20..-6)
    addBox(1.2, 0.85, 12.0, 12.4, y + 0.54, -13.0, porcelainMat, true);
    const vanityMirror = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 1.15), mirrorMat);
    vanityMirror.position.set(11.38, y + 1.65, -13.0);
    vanityMirror.rotation.y = Math.PI / 2;
    group.add(vanityMirror);
    for (let s = 0; s < 4; s++) {
      const sz = -17.5 + s * 3.0;
      const sink = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.08, 12), porcelainMat);
      sink.position.set(12.45, y + 0.99, sz);
      const faucet = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.22, 8), chromeMat);
      faucet.position.set(12.05, y + 1.08, sz);
      group.add(sink, faucet);
    }

    // B. Frosted-Glass Bathroom Shower Stalls (North-East corner, z: -20.5..-12)
    addPlaque(['BATHROOM STALLS'], 22.0, y + 3.0, -21.5, 0, '#0f766e', 5.0, 0.72);
    for (let b = 0; b < 5; b++) {
      const bx = 17.5 + b * 3.2;
      addBox(0.08, 2.2, 3.8, bx - 1.5, y + 1.22, -19.2, glassFrostMat, true);
      if (b === 4) addBox(0.08, 2.2, 3.8, bx + 1.5, y + 1.22, -19.2, glassFrostMat, true);
      const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.35, 8), chromeMat);
      riser.position.set(bx, y + 1.55, -21.2);
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.05, 0.06, 10), chromeMat);
      head.position.set(bx, y + 2.2, -20.9);
      head.rotation.x = 0.5;
      group.add(riser, head);
    }

    // C. Partitioned Toilet Cubicle Stalls (Center-East, z: -6.5..2.0)
    addBox(20.0, floorH - 0.25, 0.24, 23.0, y + floorH / 2, -6.5, wallMat, true);
    addPlaque(['TOILETS'], 22.0, y + 3.0, -6.2, 0, '#334155', 3.6, 0.68);
    for (let t = 0; t < 5; t++) {
      const tx = 16.5 + t * 3.3;
      addBox(0.08, 1.9, 2.4, tx - 1.5, y + 1.15, -3.5, stallMat, true);
      if (t === 4) addBox(0.08, 1.9, 2.4, tx + 1.5, y + 1.15, -3.5, stallMat, true);
      const tDoor = createHingedDoor({
        width: 1.5,
        height: 1.8,
        wallThick: 0.08,
        style: 'steel',
        hasVisionGlass: false,
        swingAngle: t === 1 ? 0.55 : 1.32,
        groupId,
        worldX: tx,
        worldY: y + 0.12,
        worldZ: -2.3,
      });
      tDoor.root.position.set(tx, y + 0.12, -2.3);
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.15, 0.4, 12), porcelainMat);
      bowl.position.set(tx, y + 0.32, -4.1);
      const tank = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.4, 0.2), porcelainMat);
      tank.position.set(tx, y + 0.72, -4.45);
      group.add(tDoor.root, bowl, tank);
    }
    addWashroomPolish(group, 11.6, y + 0.12, -7.2, Math.PI / 2, 22.0, -13.0);

    // D. Laundry / Clothes Washing Room with 5 Front-Load Washing Machines & Utility Sinks (South-East, z: 6..21)
    addBox(20.0, floorH - 0.25, 0.24, 23.0, y + floorH / 2, 5.5, wallMat, true);
    addPlaque(['WASHING MACHINES & LAUNDRY'], 22.0, y + 3.0, 5.8, 0, '#6d28d9', 6.2, 0.72);
    for (let w = 0; w < 5; w++) {
      const wx = 16.5 + w * 3.1;
      addBox(1.25, 1.15, 1.05, wx, y + 0.7, 7.6, stallMat, true);
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 14), chromeMat);
      drum.rotation.x = Math.PI / 2;
      drum.position.set(wx, y + 0.7, 8.15);
      group.add(drum);
    }
    // Scrubbing utility sink bench & washbasins against South laundry wall (z: 19.5)
    addBox(14.0, 0.9, 1.25, 22.0, y + 0.56, 20.6, porcelainMat, true);
    for (const sx of [18.5, 23.5]) {
      const tub = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 0.8), stallMat);
      tub.position.set(sx, y + 1.04, 20.6);
      const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 8), chromeMat);
      tap.position.set(sx, y + 1.15, 21.0);
      group.add(tub, tap);
    }
  }

  // Exit Pad at North Entrance
  const exitPad = new THREE.Mesh(
    new THREE.RingGeometry(1.0, 1.35, 24),
    new THREE.MeshBasicMaterial({ color: accentHex, side: THREE.DoubleSide })
  );
  exitPad.rotation.x = -Math.PI / 2;
  exitPad.position.set(0, 0.14, -D / 2 + 1.8);
  group.add(exitPad);

  return {
    group,
    spawnPoint: new THREE.Vector3(0, 0.15, -D / 2 + 4.0),
    spawnYaw: 0,
    bounds: { minX: -W / 2 + 0.8, maxX: W / 2 - 0.8, minZ: -D / 2 + 0.8, maxZ: D / 2 - 0.8 },
    cameraBounds: {
      minX: -W / 2 + 0.6,
      maxX: W / 2 - 0.6,
      minY: 0.6,
      maxY: totalH - 0.4,
      minZ: -D / 2 + 0.6,
      maxZ: D / 2 - 0.6,
    },
    exitTrigger: {
      id: exitId,
      position: new THREE.Vector3(0, 0.15, -D / 2 + 1.8),
      radius: 2.5,
      label: exitLabel,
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

export function buildOrianaHavenInterior(collisionManager) {
  return buildLuxuryHostelInterior(collisionManager, {
    groupId: 'orianaHavenHostel',
    title: 'ORIANA HAVEN',
    subtitle: 'IDA SCUDDER BLOCK • GIRLS HOSTEL',
    floors: 6,
    accentHex: 0xd97706,
    wallHex: 0xebe0d2,
    signBg: '#9a3412',
    exitId: 'oriana-haven-exit',
    exitLabel: 'Exit Oriana Haven (Ida Scudder Block)',
  });
}

export function buildAuroraHallInterior(collisionManager) {
  return buildLuxuryHostelInterior(collisionManager, {
    groupId: 'auroraHallHostel',
    title: 'AURORA HALL',
    subtitle: 'SUU KYI BLOCK • GIRLS HOSTEL',
    floors: 7,
    accentHex: 0xb45309,
    wallHex: 0xe2e4e8,
    signBg: '#1e293b',
    exitId: 'aurora-hall-exit',
    exitLabel: 'Exit Aurora Hall (Suu Kyi Block)',
  });
}
