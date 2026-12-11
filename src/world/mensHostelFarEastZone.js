import * as THREE from 'three';
import {
  createBrickNormalTexture,
  createBrickPaverTexture,
  createDirtGritBumpTexture,
  createDirtGritTexture,
  createGraniteTexture,
  createGrassNormalTexture,
  createGrassTexture,
  createPlasterBumpTexture,
  createPlasterNormalTexture,
  createRoadLaneTexture,
  createSignTexture,
  createWoodTexture,
} from '../core/textures.js';
import { createDoubleDoorGate } from '../core/doors.js';
import { createDetailedWindowBatch } from '../core/architectureHelpers.js';
import { createCollegeStudent, createSeatedPerson } from '../core/realisticCharacters.js';
import { buildVehicleModel } from '../vehicles/vehicleModels.js';
import { VEHICLE_CATALOG } from '../vehicles/vehicleCatalog.js';
import { createRealisticMotorbike } from './parkingLot.js';
import { addInstancedForest } from './realisticTrees.js';

function createCorrugatedTex(c1, c2, rx = 8, ry = 2) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  for (let x = 0; x < 512; x += 32) {
    const g = ctx.createLinearGradient(x, 0, x + 32, 0);
    g.addColorStop(0, c1);
    g.addColorStop(0.5, c2);
    g.addColorStop(1, c1);
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 32, 512);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = 16;
  return tex;
}

function createParkingPadTexture(rx = 6, ry = 5) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d');
  // Interlocking terracotta-sandstone parking pavers (matches map brown-red parking blocks)
  ctx.fillStyle = '#9c624e';
  ctx.fillRect(0, 0, 1024, 1024);
  const bw = 64;
  const bh = 32;
  for (let row = 0; row < 32; row++) {
    const off = (row % 2) * (bw / 2);
    for (let col = -1; col < 17; col++) {
      const shade = ((row * 7 + col * 13) % 5) * 6;
      ctx.fillStyle = `rgb(${148 + shade}, ${92 + Math.floor(shade * 0.7)}, ${74 + Math.floor(shade * 0.6)})`;
      ctx.fillRect(col * bw + off + 2, row * bh + 2, bw - 4, bh - 4);
    }
  }
  // Crisp white parking stall paint lines
  ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
  for (let x = 128; x < 1024; x += 128) {
    ctx.fillRect(x - 4, 30, 8, 360);
    ctx.fillRect(x - 4, 634, 8, 360);
  }
  ctx.fillRect(20, 480, 984, 10);
  ctx.fillRect(20, 534, 984, 10);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = 16;
  return tex;
}

function createFieldsTurfTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d');
  // Mowed stripes
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2b7a2c' : '#358c34';
    ctx.fillRect(i * 64, 0, 64, 512);
  }
  // White touchlines & center pitch
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.9)';
  ctx.lineWidth = 7;
  ctx.strokeRect(36, 32, 952, 448);
  ctx.beginPath();
  ctx.moveTo(512, 32);
  ctx.lineTo(512, 480);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(512, 256, 78, 0, Math.PI * 2);
  ctx.stroke();
  // Penalty boxes
  ctx.strokeRect(36, 136, 118, 240);
  ctx.strokeRect(870, 136, 118, 240);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

/**
 * Builds the 4K Eastern & Northern Men's Hostels, LH S Block, Twin Parking Lots,
 * Chillout Plaza, Shops, VIT Fields, and Complete Road/Walkway Network beyond the railway tracks:
 * - MH K Block, MH L Block, MH M Block & M Annex (South Strip North of Tracks)
 * - MH Q Block (12-Floor Iconic Terracotta/Cream Courtyard Tower + Projecting Portico)
 * - MH R Block (6-Floor Cylindrical Rotunda Atrium + Curved Balconies)
 * - MH P Block (11-Floor N-S High-Rise Tower)
 * - MH N Block & MH N Annex (8-Floor Northern Courtyard Complex)
 * - Twin Giant Paved Parking Compounds + East Cycle Rent + Chillout Plaza
 * - MH T Block (10 Floors) & LH S Block (10 Floors Golden-Yellow Ladies Hostel)
 * - VIT Fields (Manicured Athletics/Football Field) + Aavin, Nescafe, Quick Bites, Night Canteen
 */
export function buildMensHostelFarEastZone(collisionManager) {
  const group = new THREE.Group();
  group.name = 'MensHostelFarEastZone';

  // === 1. COMPLETE ROAD, ROUNDABOUT & PEDESTRIAN PATHWAY NETWORK ===
  const dirtVergeMat = new THREE.MeshStandardMaterial({
    map: createDirtGritTexture(8, 2),
    bumpMap: createDirtGritBumpTexture(8, 2),
    bumpScale: 0.16,
    roughness: 0.94,
  });

  function addRoad(w, len, x, z, eastWest = false, customRotY = null) {
    const tex = createRoadLaneTexture(Math.max(1, Math.round(len / 10)));
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, len),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86 })
    );
    mesh.rotation.order = 'YXZ';
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.y = customRotY !== null ? customRotY : (eastWest ? Math.PI / 2 : 0);
    mesh.position.set(x, eastWest || customRotY !== null ? 0.0175 : 0.0195, z);
    mesh.receiveShadow = true;

    const verge = new THREE.Mesh(new THREE.PlaneGeometry(w + 2.2, len + 0.5), dirtVergeMat);
    verge.rotation.order = 'YXZ';
    verge.rotation.x = -Math.PI / 2;
    verge.rotation.y = mesh.rotation.y;
    verge.position.set(x, 0.009, z);
    verge.receiveShadow = true;
    group.add(verge, mesh);
  }

  const walkBrickMat = new THREE.MeshStandardMaterial({
    map: createBrickPaverTexture(8, 2),
    normalMap: createBrickNormalTexture(8, 2),
    normalScale: new THREE.Vector2(0.4, 0.4),
    roughness: 0.82,
  });
  const blueWalkMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.65 });
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.74 });
  const speedBreakerMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 });

  function addWalkwayStrip(w, d, x, z, ry = 0, useBlueEdge = false) {
    const wg = new THREE.Group();
    wg.position.set(x, 0, z);
    wg.rotation.y = ry;
    const path = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), walkBrickMat);
    path.position.y = 0.025;
    path.receiveShadow = true;
    wg.add(path);
    if (useBlueEdge) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.055, d), blueWalkMat);
      strip.position.set(-w / 2 + 0.25, 0.028, 0);
      wg.add(strip);
    }
    group.add(wg);
  }

  function addCrosswalk(x, z, width, ry = 0) {
    const cw = new THREE.Group();
    cw.position.set(x, 0.028, z);
    cw.rotation.y = ry;
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const count = 6;
    for (let i = 0; i < count; i++) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 2.2), stripeMat);
      s.rotation.x = -Math.PI / 2;
      s.position.x = -width / 2 + 0.7 + i * ((width - 1.4) / (count - 1));
      cw.add(s);
    }
    group.add(cw);
  }

  function addSpeedBreaker(x, z, width, ry = 0) {
    const sb = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, width, 10), speedBreakerMat);
    sb.rotation.z = Math.PI / 2;
    sb.rotation.y = ry;
    sb.position.set(x, 0.02, z);
    group.add(sb);
  }

  // Exact Map Road Segments (x: 480..1140, z: -260..-485)
  // 1) K-L-M Front E-W Avenue branching East from x = 480 (S2 Road) through P Block Breezeway to S1 Blue Road (x = 950)
  addRoad(6.8, 470, 715, -292, true);
  addWalkwayStrip(466, 2.4, 715, -286.8, 0);
  addSpeedBreaker(550, -292, 6.5, 0);
  addSpeedBreaker(690, -292, 6.5, 0);
  addSpeedBreaker(840, -292, 6.5, 0);

  // 2) Central N-S Divided Boulevard between R/Q/N (West, x = 772..780) & P (East, x = 860) with Landscaped Tree Median & Roundabouts
  addRoad(5.8, 162, 828.5, -369, false);
  addRoad(5.8, 162, 843.5, -369, false);
  const bambooRailMat = new THREE.MeshStandardMaterial({ color: 0xb69562, roughness: 0.78 });
  const lampPostMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.35 });
  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x2f7d32, roughness: 0.9 });
  const medianLawnMat = new THREE.MeshStandardMaterial({ color: 0x3c8f36, roughness: 0.92 });
  const medianTreeSpots = [];

  [[-386, -320, 836], [-432, -406, 836]].forEach(([z0, z1, mx]) => {
    const mLen = z1 - z0;
    const mMidZ = (z0 + z1) / 2;
    const mBase = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.2, mLen), curbMat);
    mBase.position.set(mx, 0.1, mMidZ);
    mBase.receiveShadow = true;
    const mTurf = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.24, mLen - 0.6), medianLawnMat);
    mTurf.position.set(mx, 0.12, mMidZ);
    group.add(mBase, mTurf);

    // Rounded semicircular white-curb island end caps (matching P-Q photo foreground!)
    for (const endZ of [z0, z1]) {
      const endCap = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.75, 0.21, 16), curbMat);
      endCap.position.set(mx, 0.105, endZ);
      const endTurf = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.25, 16), medianLawnMat);
      endTurf.position.set(mx, 0.125, endZ);
      group.add(endCap, endTurf);
    }

    // Dual-rail bamboo/wood pedestrian fence & trimmed hedges along both sides of median
    for (const sx of [-1.42, 1.42]) {
      for (const railY of [0.46, 0.82]) {
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, mLen - 0.5, 6), bambooRailMat);
        rail.rotation.x = Math.PI / 2;
        rail.position.set(mx + sx, railY, mMidZ);
        group.add(rail);
      }
      const hedge = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.52, mLen - 1.2), hedgeMat);
      hedge.position.set(mx + sx * 0.72, 0.42, mMidZ);
      hedge.castShadow = true;
      group.add(hedge);
    }
    for (let pz = z0 + 1.5; pz <= z1 - 1.5; pz += 4.0) {
      for (const sx of [-1.42, 1.42]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.92, 6), bambooRailMat);
        post.position.set(mx + sx, 0.46, pz);
        group.add(post);
      }
    }

    // Black tapered streetlamp poles & 4K palm + shade trees planted right inside the P-Q median!
    const treeCycle = [
      { type: 'palm', barkKey: 'brown', foliageKey: 'palm', scale: 0.95 },
      { type: 'oak', barkKey: 'dark', foliageKey: 'lush', scale: 0.92 },
      { type: 'elm', barkKey: 'brown', foliageKey: 'lime', scale: 0.96 },
      { type: 'palm', barkKey: 'brown', foliageKey: 'palm', scale: 1.02 },
    ];
    let tIdx = 0;
    for (let tz = z0 + 3.5; tz <= z1 - 3.5; tz += 8.2) {
      medianTreeSpots.push({ x: mx, z: tz, ...treeCycle[tIdx % treeCycle.length] });
      if (tIdx % 2 === 0) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 6.4, 8), lampPostMat);
        pole.position.set(mx, 3.25, tz + 2.2);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.12), lampPostMat);
        arm.position.set(mx, 6.4, tz + 2.2);
        group.add(pole, arm);
      }
      tIdx++;
    }
  });
  addInstancedForest(group, collisionManager, medianTreeSpots, {
    addCollider: false,
    label: 'P-Q Boulevard Median Tree',
  });

  // South & North Roundabouts along N-S Spine
  [[-310, 8.2], [-396, 7.6]].forEach(([rz, rad]) => {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(rad * 0.48, rad, 32),
      new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.85 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(836, 0.024, rz);
    const island = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.48, rad * 0.5, 0.22, 24), curbMat);
    island.position.set(836, 0.11, rz);
    const islandTurf = new THREE.Mesh(
      new THREE.CylinderGeometry(rad * 0.42, rad * 0.42, 0.24, 24),
      new THREE.MeshStandardMaterial({ color: 0x2f7d32, roughness: 0.9 })
    );
    islandTurf.position.set(836, 0.12, rz);
    group.add(ring, island, islandTurf);
  });

  // 3) NW-SE Diagonal Perimeter Road from (480, -465) across northern woods to MH N Block West side (818, -440)
  addRoad(6.5, 339, 649, -452.5, true, Math.PI / 2 - 0.0738);

  // 4) E-W & N-S East Grid for Parking, MH T Block, LH S Block, VIT Fields & S1 Blue Route (x = 836..1136)
  addRoad(6.5, 258, 1007, -326, true);   // E-W road South of Bottom Parking & LH S Block (passing North of VIT Fields!)
  addRoad(6.5, 166, 960, -396, true);    // E-W divider between Top & Bottom Parking and MH T & LH S Blocks
  addRoad(6.5, 180, 878, -382, false);   // N-S avenue between MH P/N Blocks and Parking Lots
  addRoad(6.5, 88, 950, -428, false);     // S1 Road North of North Portal (-472..-384)
  addRoad(6.5, 74, 950, -305, false);     // Over-Tunnel S1 Surface Road (-342..-268) crossing z=-326 & z=-292 over buried tunnel!
  addRoad(6.5, 146, 1042, -399, false);   // Blue Perimeter East Road behind LH S & MH T Blocks
  addRoad(6.5, 166, 960, -472, true);     // North closing cap North of MH T Block & North Parking
  addRoad(6.0, 26, 836, -460, false);     // MH N Block / N Annex connector

  // Pedestrian Brick Walkways + Blue S1 Route Marker Strips + Crosswalks
  addWalkwayStrip(3.0, 52, 954.8, -300, 0, true);
  addWalkwayStrip(96, 2.8, 998, -322.2, 0, true);
  addWalkwayStrip(2.8, 146, 1046, -399, 0, true);
  addCrosswalk(508, -292, 6.4, Math.PI / 2);
  addCrosswalk(836, -322, 12.0, 0);
  addCrosswalk(950, -320, 6.2, 0);
  addCrosswalk(950, -396, 6.2, Math.PI / 2);

  // Shared 4K Architectural Materials
  const plasterNorm = createPlasterNormalTexture(8, 3);
  const plasterBump = createPlasterBumpTexture(8, 3);
  const creamWallMat = new THREE.MeshStandardMaterial({
    color: 0xf0e4ce,
    normalMap: plasterNorm,
    normalScale: new THREE.Vector2(0.35, 0.35),
    bumpMap: plasterBump,
    bumpScale: 0.015,
    roughness: 0.74,
  });
  const sandstoneMat = new THREE.MeshStandardMaterial({
    color: 0xe8d5b0,
    normalMap: plasterNorm,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.76,
  });
  const terracottaMat = new THREE.MeshStandardMaterial({
    color: 0x7c342b,
    normalMap: plasterNorm,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.75,
  });
  const warmYellowMat = new THREE.MeshStandardMaterial({
    color: 0xf0cf5b,
    normalMap: plasterNorm,
    normalScale: new THREE.Vector2(0.3, 0.3),
    roughness: 0.74,
  });
  const pCreamMat = new THREE.MeshStandardMaterial({
    color: 0xf2dfc2,
    normalMap: plasterNorm,
    normalScale: new THREE.Vector2(0.32, 0.32),
    bumpMap: plasterBump,
    bumpScale: 0.014,
    roughness: 0.72,
  });
  const pTanMat = new THREE.MeshStandardMaterial({
    color: 0xcfa076,
    normalMap: plasterNorm,
    normalScale: new THREE.Vector2(0.28, 0.28),
    roughness: 0.72,
  });
  const pTrimMat = new THREE.MeshStandardMaterial({ color: 0xdeb892, roughness: 0.7 });
  const pPlaqueMat = new THREE.MeshBasicMaterial({
    map: createSignTexture('P', {
      width: 128, height: 128, bgColor: '#4a90d9', textColor: '#ffffff', font: 'bold 84px sans-serif',
    }),
  });
  const bandMat = new THREE.MeshStandardMaterial({ color: 0xd5c097, roughness: 0.7 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.58 });
  const alloyMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.78 });
  const acBoxMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  const graniteMat = new THREE.MeshStandardMaterial({ map: createGraniteTexture(4, 2), roughness: 0.78 });
  const lawnMat = new THREE.MeshStandardMaterial({
    map: createGrassTexture(8, 8),
    normalMap: createGrassNormalTexture(8, 8),
    color: 0x459936,
    roughness: 0.9,
  });
  const ribbonGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e3a5f,
    roughness: 0.14,
    metalness: 0.35,
    clearcoat: 0.85,
  });

  const triggers = [];
  const landmarks = [];

  function addHostelRooftopPlant(parentGroup, topY, points) {
    const tankMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.48 });
    points.forEach(([px, pz, isHead]) => {
      if (isHead) {
        const bh = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.7, 5.0), bandMat);
        bh.position.set(px, topY + 1.35, pz);
        bh.castShadow = true;
        parentGroup.add(bh);
      } else {
        for (const off of [-1.0, 1.0]) {
          const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.9, 1.85, 12), tankMat);
          tank.position.set(px + off, topY + 0.92, pz);
          parentGroup.add(tank);
        }
      }
    });
  }

  // === 2. MH Q BLOCK (12-Floor Iconic Cream & Terracotta Courtyard High-Rise + Projecting Portico — Photo 2!) ===
  (function buildMHQBlock() {
    const cx = 780;
    const cz = -358;
    const W = 50;
    const D = 42;
    const wingD = 12.5;
    const floors = 12;
    const floorH = 3.35;
    const totalH = floors * floorH; // 40.2m
    const sideLen = D - wingD * 2;

    const q = new THREE.Group();
    q.position.set(cx, 0, cz);
    group.add(q);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(W + 1.2, 0.45, D + 1.2), graniteMat);
    plinth.position.set(0, 0.225, 0);
    const plaza = new THREE.Mesh(new THREE.BoxGeometry(16, 0.06, 46), walkBrickMat);
    plaza.position.set(W / 2 + 6.5, 0.03, 0);
    plaza.receiveShadow = true;
    q.add(plinth, plaza);

    // 4 Quadrangle High-Rise Wings
    const wingSpecs = [
      [0, D / 2 - wingD / 2, W, wingD],
      [0, -D / 2 + wingD / 2, W, wingD],
      [-W / 2 + wingD / 2, 0, wingD, sideLen],
      [W / 2 - wingD / 2, 0, wingD, sideLen],
    ];
    wingSpecs.forEach(([wx, wz, ww, wd]) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(ww, totalH, wd), creamWallMat);
      mesh.position.set(wx, totalH / 2 + 0.45, wz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      q.add(mesh);
    });

    // Iconic Vertical Terracotta Pilasters & Recessed Shadow Fins (Photo 2 left/right walls!)
    for (let x = -W / 2 + 6; x <= W / 2 - 6; x += 11.5) {
      for (const sz of [D / 2 + 0.15, -D / 2 - 0.15]) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(2.1, totalH + 0.6, 0.75), terracottaMat);
        pil.position.set(x, totalH / 2 + 0.45, sz);
        pil.castShadow = true;
        q.add(pil);
      }
    }
    for (let z = -D / 2 + 6; z <= D / 2 - 6; z += 11.5) {
      for (const sx of [-W / 2 - 0.15, W / 2 + 0.15]) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.75, totalH + 0.6, 2.1), terracottaMat);
        pil.position.set(sx, totalH / 2 + 0.45, z);
        pil.castShadow = true;
        q.add(pil);
      }
    }

    // Horizontal Terracotta Balcony / Gallery Bands at Floors 4 & 8 (Photo 2!)
    [4, 8, 12].forEach((fl) => {
      const by = 0.45 + fl * floorH;
      const bandFB = new THREE.BoxGeometry(W + 0.8, 0.45, 0.55);
      const bandLR = new THREE.BoxGeometry(0.55, 0.45, D + 0.8);
      for (const sz of [D / 2 + 0.2, -D / 2 - 0.2]) {
        const b = new THREE.Mesh(bandFB, terracottaMat);
        b.position.set(0, by, sz);
        q.add(b);
      }
      for (const sx of [-W / 2 - 0.2, W / 2 + 0.2]) {
        const b = new THREE.Mesh(bandLR, terracottaMat);
        b.position.set(sx, by, 0);
        q.add(b);
      }
    });

    // Open Perforated Rooftop Concrete Pergola Crown (top of Photo 2!)
    const roofY = totalH + 0.45;
    for (let x = -W / 2 + 2; x <= W / 2 - 2; x += 2.6) {
      for (const pz of [D / 2 - 0.4, -D / 2 + 0.4]) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.4, 1.2), creamWallMat);
        rib.position.set(x, roofY + 0.7, pz);
        q.add(rib);
      }
    }
    const topCapF = new THREE.Mesh(new THREE.BoxGeometry(W, 0.28, 0.55), terracottaMat);
    topCapF.position.set(0, roofY + 1.48, D / 2 - 0.25);
    const topCapB = topCapF.clone();
    topCapB.position.z = -D / 2 + 0.25;
    q.add(topCapF, topCapB);

    // Inner Courtyard Lawn
    const court = new THREE.Mesh(new THREE.PlaneGeometry(W - wingD * 2, sideLen), lawnMat);
    court.rotation.x = -Math.PI / 2;
    court.position.y = 0.04;
    q.add(court);

    // 4K Window Grids on All 12 Floors
    const winSpecs = [];
    for (let f = 0; f < floors; f++) {
      const wy = 0.45 + f * floorH + floorH * 0.55;
      for (let x = -W / 2 + 3.2; x <= W / 2 - 3.2; x += 4.2) {
        if (Math.abs(x % 11.5) < 1.3) continue;
        winSpecs.push({ x, y: wy, z: D / 2 + 0.04, ry: 0, w: 1.8, h: 1.55 });
        winSpecs.push({ x, y: wy, z: -D / 2 - 0.04, ry: Math.PI, w: 1.8, h: 1.55 });
      }
      for (let z = -D / 2 + 3.2; z <= D / 2 - 3.2; z += 4.2) {
        if (f <= 2 && Math.abs(z - 10) < 5.5) continue;
        winSpecs.push({ x: W / 2 + 0.04, y: wy, z, ry: Math.PI / 2, w: 1.8, h: 1.55 });
        winSpecs.push({ x: -W / 2 - 0.04, y: wy, z, ry: -Math.PI / 2, w: 1.8, h: 1.55 });
      }
    }
    createDetailedWindowBatch(q, winSpecs, '#6b3b30');

    // Iconic Monumental 3-Story Projecting Front Portico Facing East Spine Road (Photo 2 left-foreground!)
    const px = W / 2 + 4.4;
    const pz = 11.0;
    const portUpper = new THREE.Mesh(new THREE.BoxGeometry(8.8, 5.2, 11.2), creamWallMat);
    portUpper.position.set(px, 8.8, pz);
    portUpper.castShadow = true;
    const portFascia = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.75, 11.4), terracottaMat);
    portFascia.position.set(px, 11.4, pz);
    for (const [cxOff, czOff] of [[3.8, -4.6], [3.8, 0], [3.8, 4.6], [-2.5, -4.6], [-2.5, 4.6]]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.85, 6.4, 0.85), creamWallMat);
      col.position.set(px + cxOff, 3.2, pz + czOff);
      col.castShadow = true;
      q.add(col);
    }
    const qSign = new THREE.Mesh(
      new THREE.PlaneGeometry(8.2, 1.05),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(['DR. AMBEDKAR BLOCK', "MEN'S HOSTEL — Q BLOCK (12 FLOORS)"], {
          width: 768, height: 120, bgColor: '#7c342b', textColor: '#fff7ed', font: 'bold 30px Georgia, serif',
        }),
      })
    );
    qSign.position.set(px + 4.45, 9.8, pz);
    qSign.rotation.y = Math.PI / 2;

    const door = createDoubleDoorGate({ width: 5.2, height: 3.4, style: 'glass-brass' });
    door.position.set(W / 2 + 0.15, 0.45, pz);
    door.rotation.y = Math.PI / 2;
    const pad = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.3, 24), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide }));
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(px + 1.5, 0.08, pz);
    q.add(portUpper, portFascia, qSign, door, pad);

    if (collisionManager) {
      collisionManager.addCenteredBox(cx, totalH / 2, cz + D / 2 - wingD / 2, W, totalH, wingD, 'exterior', 'MH Q South');
      collisionManager.addCenteredBox(cx, totalH / 2, cz - D / 2 + wingD / 2, W, totalH, wingD, 'exterior', 'MH Q North');
      collisionManager.addCenteredBox(cx - W / 2 + wingD / 2, totalH / 2, cz, wingD, totalH, sideLen, 'exterior', 'MH Q West');
      collisionManager.addCenteredBox(cx + W / 2 - wingD / 2, totalH / 2, cz, wingD, totalH, sideLen, 'exterior', 'MH Q East');
    }
    triggers.push({
      id: 'mhQBlock-enter',
      position: new THREE.Vector3(cx + px + 1.5, 0, cz + pz),
      radius: 3.6,
      label: 'Enter MH Q Block (12 Floors · Mess & Rooms)',
      action: 'enter-interior',
      targetInterior: 'mhQBlock',
      returnSpawn: new THREE.Vector3(cx + px + 6.5, 0, cz + pz),
    });
    landmarks.push({ name: 'MH Q Block', x: cx, z: cz, w: W, d: D, color: '#10b981', type: 'hostel' });
  })();

  // === 3. MH R BLOCK (6-Floor Cylindrical Rotunda Atrium + Curved Balconies — Photo 4!) ===
  (function buildMHRBlock() {
    const cx = 772;
    const cz = -318;
    const W = 44;
    const D = 18;
    const floors = 6;
    const floorH = 3.55;
    const totalH = floors * floorH; // 21.3m

    const r = new THREE.Group();
    r.position.set(cx, 0, cz);
    group.add(r);

    const creamBody = new THREE.Mesh(new THREE.BoxGeometry(W, totalH, D), creamWallMat);
    creamBody.position.set(0, totalH / 2 + 0.4, 0);
    creamBody.castShadow = true;
    creamBody.receiveShadow = true;
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(W + 1.0, 0.4, D + 1.0), graniteMat);
    plinth.position.set(0, 0.2, 0);
    const frontApron = new THREE.Mesh(new THREE.BoxGeometry(28, 0.06, 12), walkBrickMat);
    frontApron.position.set(0, 0.03, D / 2 + 5.5);
    r.add(creamBody, plinth, frontApron);

    // Iconic Projecting 6-Story Cylindrical Glass Rotunda Core (Photo 4 centerpiece!)
    const rotZ = D / 2 + 2.2;
    const cylRad = 6.2;
    const openLobbyH = 4.6;
    const upperCylH = totalH - openLobbyH + 1.5;

    // 4 Tall Entrance Columns Supporting the Circular Rotunda Drum
    for (const ang of [-0.95, -0.35, 0.35, 0.95]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, openLobbyH, 14), creamWallMat);
      col.position.set(Math.sin(ang) * (cylRad - 0.55), openLobbyH / 2 + 0.4, rotZ + Math.cos(ang) * (cylRad - 0.55));
      col.castShadow = true;
      r.add(col);
    }
    // Rotunda Upper Drum + Curved Ribbon-Glass Rings per Floor (Photo 4!)
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(cylRad, cylRad, upperCylH, 28), creamWallMat);
    drum.position.set(0, openLobbyH + upperCylH / 2 + 0.4, rotZ);
    drum.castShadow = true;
    const drumCrown = new THREE.Mesh(new THREE.CylinderGeometry(cylRad + 0.45, cylRad + 0.3, 0.8, 28), bandMat);
    drumCrown.position.set(0, totalH + 2.1, rotZ);
    r.add(drum, drumCrown);

    for (let f = 1; f <= 5; f++) {
      const gy = 0.4 + f * floorH + 1.1;
      const glassBand = new THREE.Mesh(new THREE.CylinderGeometry(cylRad + 0.08, cylRad + 0.08, 1.55, 28, 1, false, -Math.PI * 0.45, Math.PI * 0.9), ribbonGlassMat);
      glassBand.position.set(0, gy, rotZ);
      const slabRing = new THREE.Mesh(new THREE.CylinderGeometry(cylRad + 0.26, cylRad + 0.26, 0.24, 28, 1, false, -Math.PI * 0.5, Math.PI), bandMat);
      slabRing.position.set(0, 0.4 + f * floorH, rotZ);
      r.add(glassBand, slabRing);
    }

    // Flanking Cantilevered Curved Semi-Circular Balconies along Left & Right Wings (Photo 4!)
    [-14.5, 14.5].forEach((bx) => {
      for (let f = 1; f < floors; f++) {
        const balc = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.5, 0.22, 16, 1, false, -Math.PI / 2, Math.PI), creamWallMat);
        balc.position.set(bx, 0.4 + f * floorH, D / 2);
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.55, 0.85, 16, 1, true, -Math.PI / 2, Math.PI), darkMetalMat);
        rail.position.set(bx, 0.4 + f * floorH + 0.52, D / 2);
        r.add(balc, rail);
      }
    });

    const winSpecs = [];
    for (let f = 0; f < floors; f++) {
      const wy = 0.4 + f * floorH + floorH * 0.55;
      for (const wx of [-19, -10.5, 10.5, 19]) {
        winSpecs.push({ x: wx, y: wy, z: D / 2 + 0.03, ry: 0, w: 2.1, h: 1.6 });
        winSpecs.push({ x: wx, y: wy, z: -D / 2 - 0.03, ry: Math.PI, w: 2.1, h: 1.6 });
      }
    }
    createDetailedWindowBatch(r, winSpecs, '#475569');

    const rSign = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 0.9),
      new THREE.MeshBasicMaterial({
        map: createSignTexture("MEN'S HOSTEL — R BLOCK", {
          width: 512, height: 96, bgColor: '#7c2d25', textColor: '#fff7ed', font: 'bold 34px Georgia, serif',
        }),
      })
    );
    rSign.position.set(0, openLobbyH + 0.35, rotZ + cylRad + 0.3);
    const door = createDoubleDoorGate({ width: 5.0, height: 3.3, style: 'glass-brass' });
    door.position.set(0, 0.4, D / 2 + 0.14);
    const pad = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.3, 24), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide }));
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(0, 0.07, rotZ + cylRad + 1.4);
    r.add(rSign, door, pad);

    if (collisionManager) {
      collisionManager.addCenteredBox(cx, totalH / 2, cz, W, totalH, D, 'exterior', 'MH R Block');
    }
    triggers.push({
      id: 'mhRBlock-enter',
      position: new THREE.Vector3(cx, 0, cz + rotZ + cylRad + 1.4),
      radius: 3.6,
      label: 'Enter MH R Block (6 Floors · Mess & Rooms)',
      action: 'enter-interior',
      targetInterior: 'mhRBlock',
      returnSpawn: new THREE.Vector3(cx, 0, cz + rotZ + cylRad + 4.4),
    });
    landmarks.push({ name: 'MH R Block', x: cx, z: cz, w: W, d: D, color: '#10b981', type: 'hostel' });
  })();

  // === 4. MH P BLOCK (11-Floor Warm Peachy-Cream & Tan Slab Bridging South to Meet MH M/M-Annex — Photo 4!) ===
  (function buildMHPBlock() {
    const cx = 860;
    const zNorth = -394;
    const zGapStart = -302; // North edge of open ground-floor passage
    const zGapEnd = -282;   // South edge of open ground-floor passage (Road A & Walkway pass underneath!)
    const zSouth = -274;    // Joins flush into MH M Block / MH M Annex North wall!
    const D = zSouth - zNorth; // 119m total span
    const cz = (zNorth + zSouth) / 2; // -334.5
    const W = 19;
    const floors = 11;
    const floorH = 3.3;
    const totalH = floors * floorH; // 36.3m
    const bridgeMinY = 4.6; // Open ground breezeway clearance height

    const p = new THREE.Group();
    p.position.set(cx, 0, cz);
    group.add(p);

    const toLocalZ = (wz) => wz - cz;
    const northLen = zGapStart - zNorth; // 92m
    const northLocalZ = toLocalZ((zNorth + zGapStart) / 2);
    const gapLen = zGapEnd - zGapStart; // 20m
    const gapLocalZ = toLocalZ((zGapStart + zGapEnd) / 2);
    const southLen = zSouth - zGapEnd; // 7m
    const southLocalZ = toLocalZ((zGapEnd + zSouth) / 2);

    // North main body (ground to roof) + South abutment body meeting M Block (ground to roof) + Overhead bridge span (Floors 1..10)
    const northBody = new THREE.Mesh(new THREE.BoxGeometry(W, totalH, northLen), pCreamMat);
    northBody.position.set(0, totalH / 2 + 0.4, northLocalZ);
    northBody.castShadow = true;
    northBody.receiveShadow = true;

    const southBody = new THREE.Mesh(new THREE.BoxGeometry(W, totalH, southLen), pCreamMat);
    southBody.position.set(0, totalH / 2 + 0.4, southLocalZ);
    southBody.castShadow = true;
    southBody.receiveShadow = true;

    const bridgeH = totalH + 0.4 - bridgeMinY;
    const bridgeBody = new THREE.Mesh(new THREE.BoxGeometry(W, bridgeH, gapLen), pCreamMat);
    bridgeBody.position.set(0, bridgeMinY + bridgeH / 2, gapLocalZ);
    bridgeBody.castShadow = true;
    bridgeBody.receiveShadow = true;

    const northPlinth = new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, 0.4, northLen + 0.6), graniteMat);
    northPlinth.position.set(0, 0.2, northLocalZ);
    const southPlinth = new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, 0.4, southLen + 0.6), graniteMat);
    southPlinth.position.set(0, 0.2, southLocalZ);
    p.add(northBody, southBody, bridgeBody, northPlinth, southPlinth);

    // Breezeway Colonnade Support Columns & Ground Gallery Veranda Pillars along West & East Edges (Photo 4!)
    const pierGeo = new THREE.BoxGeometry(0.85, bridgeMinY, 0.85);
    [-9.2, -3.1, 3.1, 9.2].forEach((pzOff) => {
      for (const sx of [-W / 2 + 0.55, W / 2 - 0.55]) {
        const pier = new THREE.Mesh(pierGeo, pTanMat);
        pier.position.set(sx, bridgeMinY / 2, gapLocalZ + pzOff);
        pier.castShadow = true;
        p.add(pier);
      }
    });
    // Underside concrete girder soffit over open breezeway
    const bridgeSoffit = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, 0.35, gapLen + 0.4), pTrimMat);
    bridgeSoffit.position.set(0, bridgeMinY + 0.175, gapLocalZ);
    p.add(bridgeSoffit);

    // Warm Tan Horizontal Floor Chajja Bands (Photo 4 facade!)
    for (let f = 1; f <= floors; f++) {
      const fy = 0.4 + f * floorH;
      if (fy >= bridgeMinY) {
        const fullBand = new THREE.Mesh(new THREE.BoxGeometry(W + 0.42, 0.26, D + 0.42), pTanMat);
        fullBand.position.set(0, fy, 0);
        p.add(fullBand);
      } else {
        const nBand = new THREE.Mesh(new THREE.BoxGeometry(W + 0.42, 0.26, northLen + 0.4), pTanMat);
        nBand.position.set(0, fy, northLocalZ);
        p.add(nBand);
      }
    }

    // Vertical Tan Pilasters every 4.2m + Glazed End Stairwell Cores + Blue Square "P" Plaques (Photo 4!)
    const pilH = totalH - bridgeMinY;
    for (let wz = zNorth + 4; wz <= zSouth - 3; wz += 4.2) {
      const lz = toLocalZ(wz);
      const inGap = wz >= zGapStart && wz <= zGapEnd;
      const colH = inGap ? pilH : totalH;
      const colY = inGap ? bridgeMinY + colH / 2 : colH / 2 + 0.4;
      for (const sx of [-W / 2 - 0.08, W / 2 + 0.08]) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.24, colH, 0.36), pTanMat);
        pil.position.set(sx, colY, lz);
        p.add(pil);
      }
    }
    [toLocalZ(zNorth + 6), toLocalZ(zSouth - 4)].forEach((sz) => {
      const glassCore = new THREE.Mesh(new THREE.BoxGeometry(W + 0.16, totalH - 1.5, 4.4), ribbonGlassMat);
      glassCore.position.set(0, totalH / 2 + 0.4, sz);
      p.add(glassCore);
    });
    // Iconic Light-Blue Square "P" Signs Facing P-Q Boulevard & Parking Side (Photo 4!)
    [toLocalZ(-360), toLocalZ(-318)].forEach((pz) => {
      const pPlaque = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), pPlaqueMat);
      pPlaque.position.set(-W / 2 - 0.22, 11.8, pz);
      pPlaque.rotation.y = -Math.PI / 2;
      p.add(pPlaque);
    });

    // Crisp Silver-Framed Sliding Windows on All Floors (skip ground level inside open breezeway!)
    const winSpecs = [];
    for (let f = 0; f < floors; f++) {
      const wy = 0.4 + f * floorH + floorH * 0.55;
      for (let wz = zNorth + 11; wz <= zSouth - 8; wz += 4.2) {
        if (f <= 1 && wz >= zGapStart - 1.5 && wz <= zGapEnd + 1.5) continue;
        const lz = toLocalZ(wz);
        if (f === 0 && Math.abs(wz + 356) < 4.5) continue;
        winSpecs.push({ x: -W / 2 - 0.03, y: wy, z: lz, ry: -Math.PI / 2, w: 2.05, h: 1.65 });
        winSpecs.push({ x: W / 2 + 0.03, y: wy, z: lz, ry: Math.PI / 2, w: 2.05, h: 1.65 });
      }
      for (let x = -W / 2 + 3.2; x <= W / 2 - 3.2; x += 4.2) {
        winSpecs.push({ x, y: wy, z: D / 2 + 0.03, ry: 0, w: 1.85, h: 1.65 });
        winSpecs.push({ x, y: wy, z: -D / 2 - 0.03, ry: Math.PI, w: 1.85, h: 1.65 });
      }
    }
    createDetailedWindowBatch(p, winSpecs, '#cbd5e1');
    addHostelRooftopPlant(p, totalH + 0.4, [[0, toLocalZ(-376), true], [0, toLocalZ(-318), true], [0, toLocalZ(-346), false]]);

    // Portico facing West Spine Road
    const portZ = toLocalZ(-356);
    const portico = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.72, 10.0), pCreamMat);
    portico.position.set(-W / 2 - 2.1, 4.1, portZ);
    [-4.1, 4.1].forEach((pz) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.62, 4.1, 0.62), pTanMat);
      col.position.set(-W / 2 - 3.6, 2.05, portZ + pz);
      p.add(col);
    });
    const pSign = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 0.88),
      new THREE.MeshBasicMaterial({
        map: createSignTexture("MEN'S HOSTEL — P BLOCK", {
          width: 512, height: 96, bgColor: '#2563eb', textColor: '#f8fafc', font: 'bold 34px Georgia, serif',
        }),
      })
    );
    pSign.position.set(-W / 2 - 4.24, 4.15, portZ);
    pSign.rotation.y = -Math.PI / 2;
    const door = createDoubleDoorGate({ width: 5.0, height: 3.3, style: 'glass-brass' });
    door.position.set(-W / 2 - 0.14, 0.4, portZ);
    door.rotation.y = -Math.PI / 2;
    const pad = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.3, 24), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide }));
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(-W / 2 - 3.0, 0.06, portZ);
    p.add(portico, pSign, door, pad);

    // Split colliders cleanly so students & vehicles pass underneath the zGapStart..zGapEnd breezeway!
    if (collisionManager) {
      collisionManager.addCenteredBox(cx, totalH / 2, (zNorth + zGapStart) / 2, W, totalH, northLen, 'exterior', 'MH P Block North');
      collisionManager.addCenteredBox(cx, totalH / 2, (zGapEnd + zSouth) / 2, W, totalH, southLen, 'exterior', 'MH P Block South Wing');
      collisionManager.addBox(cx - W / 2, bridgeMinY, zGapStart, cx + W / 2, totalH + 0.5, zGapEnd, 'exterior', 'MH P Block Skybridge');
    }
    triggers.push({
      id: 'mhPBlock-enter',
      position: new THREE.Vector3(cx - W / 2 - 3.0, 0, -356),
      radius: 3.6,
      label: 'Enter MH P Block (11 Floors · Mess & Rooms)',
      action: 'enter-interior',
      targetInterior: 'mhPBlock',
      returnSpawn: new THREE.Vector3(cx - W / 2 - 6.0, 0, -356),
    });
    landmarks.push({ name: 'MH P Block', x: cx, z: cz, w: W, d: D, color: '#e6b88a', type: 'hostel' });
  })();

  // === 5. REUSABLE 4K COURTYARD HOSTEL BUILDER FOR K, L, M, M ANNEX, N, N ANNEX, T & LH S BLOCK (Photos 5, 6, 7) ===
  function buildCourtyardHostel({
    cx, cz, W, D, floors, blockName, signTitle, targetInterior,
    ry = 0, wallMat = sandstoneMat, accentMat = terracottaMat,
    wingDepth = 9.0, solidSlab = false, faceSouth = false, omitPortico = false, mapColor = '#2e8b57',
  }) {
    const floorH = 3.45;
    const totalH = floors * floorH;
    const hg = new THREE.Group();
    hg.position.set(cx, 0, cz);
    hg.rotation.y = ry;
    group.add(hg);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(W + 0.9, 0.4, D + 0.9), graniteMat);
    plinth.position.set(0, 0.2, 0);
    hg.add(plinth);

    if (solidSlab) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(W, totalH, D), wallMat);
      slab.position.set(0, totalH / 2 + 0.4, 0);
      slab.castShadow = true;
      slab.receiveShadow = true;
      hg.add(slab);
    } else {
      const sideLen = Math.max(4, D - wingDepth * 2);
      const parts = [
        [0, D / 2 - wingDepth / 2, W, wingDepth],
        [0, -D / 2 + wingDepth / 2, W, wingDepth],
        [-W / 2 + wingDepth / 2, 0, wingDepth, sideLen],
        [W / 2 - wingDepth / 2, 0, wingDepth, sideLen],
      ];
      parts.forEach(([px, pz, pw, pd]) => {
        const wMesh = new THREE.Mesh(new THREE.BoxGeometry(pw, totalH, pd), wallMat);
        wMesh.position.set(px, totalH / 2 + 0.4, pz);
        wMesh.castShadow = true;
        wMesh.receiveShadow = true;
        hg.add(wMesh);
      });
      const court = new THREE.Mesh(new THREE.PlaneGeometry(W - wingDepth * 2, sideLen), lawnMat);
      court.rotation.x = -Math.PI / 2;
      court.position.y = 0.04;
      hg.add(court);
    }

    // Terracotta / Sandstone Vertical Center Core & Cornice Bands (Photos 5 & 6)
    const entryDirZ = faceSouth ? 1 : -1;
    const centerTower = new THREE.Mesh(new THREE.BoxGeometry(10.0, totalH + 1.0, 1.4), accentMat);
    centerTower.position.set(0, (totalH + 1.0) / 2 + 0.4, entryDirZ * (D / 2 + 0.45));
    hg.add(centerTower);

    for (let f = 1; f <= floors; f++) {
      const by = 0.4 + f * floorH;
      const stripF = new THREE.Mesh(new THREE.BoxGeometry(W + 0.35, 0.22, 0.26), bandMat);
      stripF.position.set(0, by, D / 2 + 0.08);
      const stripB = stripF.clone();
      stripB.position.z = -D / 2 - 0.08;
      hg.add(stripF, stripB);
    }

    const frieze = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.min(W * 0.72, 28), 1.05),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(`VELLORE INSTITUTE OF TECHNOLOGY • ${blockName.toUpperCase()}`, {
          width: 1024, height: 96, bgColor: '#e8d5b0', textColor: '#6b3b30', font: 'bold 30px Georgia, serif',
        }),
      })
    );
    frieze.position.set(0, totalH + 0.95, entryDirZ * (D / 2 + 0.05));
    if (!faceSouth) frieze.rotation.y = Math.PI;
    hg.add(frieze);

    const winSpecs = [];
    for (let f = 0; f < floors; f++) {
      const wy = 0.4 + f * floorH + floorH * 0.56;
      for (let bx = -W / 2 + 3.8; bx <= W / 2 - 3.8; bx += 5.2) {
        if (Math.abs(bx) < 5.5) continue;
        [-0.95, 0.95].forEach((dx) => {
          winSpecs.push({ x: bx + dx, y: wy, z: D / 2 + 0.03, ry: 0, w: 1.65, h: 1.55 });
          winSpecs.push({ x: bx + dx, y: wy, z: -D / 2 - 0.03, ry: Math.PI, w: 1.65, h: 1.55 });
        });
        if (f > 0) {
          const ac = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.46, 0.32), acBoxMat);
          ac.position.set(bx, wy - 1.15, entryDirZ * (D / 2 + 0.22));
          hg.add(ac);
        }
      }
      for (let bz = -D / 2 + 3.4; bz <= D / 2 - 3.4; bz += 4.8) {
        winSpecs.push({ x: -W / 2 - 0.03, y: wy, z: bz, ry: -Math.PI / 2, w: 1.85, h: 1.55 });
        winSpecs.push({ x: W / 2 + 0.03, y: wy, z: bz, ry: Math.PI / 2, w: 1.85, h: 1.55 });
      }
    }
    createDetailedWindowBatch(hg, winSpecs, '#5c3c28');
    addHostelRooftopPlant(hg, totalH + 0.4, [[-W * 0.26, 0, true], [W * 0.26, 0, false]]);

    // Cantilevered Portico Entrance Canopy + Door + Teleport Ring
    const portZ = entryDirZ * (D / 2 + 1.1);
    if (!omitPortico) {
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.65, 4.4), wallMat);
      canopy.position.set(0, 4.0, portZ + entryDirZ * 2.2);
      canopy.castShadow = true;
      [-4.4, 4.4].forEach((px) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 4.0, 12), wallMat);
        col.position.set(px, 2.0, portZ + entryDirZ * 3.8);
        col.castShadow = true;
        hg.add(col);
      });
      const door = createDoubleDoorGate({ width: 5.0, height: 3.3, style: 'glass-brass' });
      door.position.set(0, 0.4, portZ - entryDirZ * 0.05);
      if (!faceSouth) door.rotation.y = Math.PI;
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(7.6, 0.88),
        new THREE.MeshBasicMaterial({
          map: createSignTexture(signTitle, {
            width: 640, height: 96, bgColor: '#7c2d25', textColor: '#fff7ed', font: 'bold 32px Georgia, serif',
          }),
        })
      );
      sign.position.set(0, 4.04, portZ + entryDirZ * 4.44);
      if (!faceSouth) sign.rotation.y = Math.PI;
      const pad = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.3, 24), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide }));
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(0, 0.06, portZ + entryDirZ * 2.8);
      hg.add(canopy, door, sign, pad);
    }

    if (collisionManager) {
      const boxW = Math.abs(W * Math.cos(ry)) + Math.abs(D * Math.sin(ry));
      const boxD = Math.abs(W * Math.sin(ry)) + Math.abs(D * Math.cos(ry));
      collisionManager.addCenteredBox(cx, totalH / 2, cz, boxW, totalH, boxD, 'exterior', blockName);
    }

    if (!omitPortico) {
      const trigOffset = new THREE.Vector3(0, 0, portZ + entryDirZ * 2.8).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry);
      const retOffset = new THREE.Vector3(0, 0, portZ + entryDirZ * 6.0).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry);
      triggers.push({
        id: `${targetInterior}-enter`,
        position: new THREE.Vector3(cx + trigOffset.x, 0, cz + trigOffset.z),
        radius: 3.5,
        label: `Enter ${blockName} (${floors} Floors · Mess & Rooms)`,
        action: 'enter-interior',
        targetInterior,
        returnSpawn: new THREE.Vector3(cx + retOffset.x, 0, cz + retOffset.z),
      });
    }
    landmarks.push({ name: blockName, x: cx, z: cz, w: W, d: D, color: mapColor, type: 'hostel' });
  }

  // MH K, L, M, M Annex (Wall-to-Wall Connected with M Block in matching Warm Peachy-Cream & Tan!), N, N Annex, T & LH S Block
  buildCourtyardHostel({ cx: 632, cz: -272, W: 54, D: 20, floors: 6, ry: 0, blockName: 'MH K Block', signTitle: "MEN'S HOSTEL — K BLOCK", targetInterior: 'mhKBlock', faceSouth: false });
  buildCourtyardHostel({ cx: 706, cz: -272, W: 56, D: 20, floors: 7, ry: 0, blockName: 'MH L Block', signTitle: "MEN'S HOSTEL — L BLOCK", targetInterior: 'mhLBlock', faceSouth: false });
  buildCourtyardHostel({ cx: 816, cz: -271, W: 34, D: 19, floors: 5, ry: 0, wallMat: pCreamMat, accentMat: pTanMat, blockName: 'MH M Block', signTitle: 'RABINDRANATH TAGORE • MH M BLOCK', targetInterior: 'mhMBlock', faceSouth: false, mapColor: '#e6b88a' });
  buildCourtyardHostel({ cx: 845, cz: -271, W: 24, D: 19, floors: 5, ry: 0, wallMat: pCreamMat, accentMat: pTanMat, solidSlab: true, omitPortico: true, blockName: 'MH M Annex', signTitle: 'MH M ANNEX', targetInterior: 'mhMAnnex', faceSouth: false, mapColor: '#e6b88a' });

  buildCourtyardHostel({ cx: 838, cz: -440, W: 40, D: 34, floors: 8, blockName: 'MH N Block', signTitle: "MEN'S HOSTEL — N BLOCK", targetInterior: 'mhNBlock', faceSouth: true });
  buildCourtyardHostel({ cx: 850, cz: -476, W: 34, D: 13, floors: 6, solidSlab: true, blockName: 'MH N Annex', signTitle: 'MH N ANNEX', targetInterior: 'mhNAnnex', faceSouth: true });

  buildCourtyardHostel({ cx: 996, cz: -432, W: 50, D: 34, floors: 10, ry: 0, blockName: 'MH T Block', signTitle: "MEN'S HOSTEL — T BLOCK", targetInterior: 'mhTBlock', faceSouth: true });
  buildCourtyardHostel({ cx: 996, cz: -362, W: 50, D: 34, floors: 10, ry: 0, wallMat: warmYellowMat, accentMat: bandMat, blockName: 'LH S Block', signTitle: "LADIES' HOSTEL — S BLOCK", targetInterior: 'lhSBlock', faceSouth: true, mapColor: '#eab308' });

  // === 6. TWIN 4K PAVED PARKING COMPOUNDS (North & South of z = -396 Road) ===
  function buildParkingLotCompound(cx, cz, W, D, nameLabel) {
    const pk = new THREE.Group();
    pk.position.set(cx, 0, cz);
    group.add(pk);

    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(W, 0.08, D),
      new THREE.MeshStandardMaterial({ map: createParkingPadTexture(5, 4), roughness: 0.85 })
    );
    pad.position.y = 0.04;
    pad.receiveShadow = true;
    pk.add(pad);

    // Concrete Perimeter Kerbs
    for (const [kx, kz, kw, kd] of [
      [0, D / 2, W, 0.35],
      [0, -D / 2, W, 0.35],
      [-W / 2, 0, 0.35, D],
      [W / 2, 0, 0.35, D],
    ]) {
      const kerb = new THREE.Mesh(new THREE.BoxGeometry(kw, 0.22, kd), curbMat);
      kerb.position.set(kx, 0.11, kz);
      pk.add(kerb);
    }

    // Corrugated Metal Parking Shade Canopies & Floodlight Masts
    const roofSheetMat = new THREE.MeshStandardMaterial({
      map: createCorrugatedTex('#334155', '#475569', 8, 2),
      metalness: 0.45,
      roughness: 0.48,
      side: THREE.DoubleSide,
    });
    [-D * 0.26, D * 0.26].forEach((sz) => {
      const shadeRoof = new THREE.Mesh(new THREE.BoxGeometry(W - 8, 0.09, 5.4), roofSheetMat);
      shadeRoof.position.set(0, 2.85, sz);
      shadeRoof.rotation.x = 0.08;
      shadeRoof.castShadow = true;
      pk.add(shadeRoof);
      for (let px = -W / 2 + 6; px <= W / 2 - 6; px += 9.5) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.85, 8), darkMetalMat);
        post.position.set(px, 1.42, sz);
        pk.add(post);
      }
    });

    // Security Booth & Boom Gate Barrier
    const booth = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.4, 2.0), creamWallMat);
    booth.position.set(W / 2 - 2.6, 1.24, D / 2 - 2.2);
    const gateArm = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 0.08), speedBreakerMat);
    gateArm.position.set(W / 2 - 5.8, 1.05, D / 2 - 2.2);
    pk.add(booth, gateArm);

    const pSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 0.85),
      new THREE.MeshBasicMaterial({
        map: createSignTexture([nameLabel, 'VIT TWO-WHEELER & CAR PARKING'], {
          width: 512, height: 112, bgColor: '#1e3a8a', textColor: '#f8fafc', font: 'bold 28px sans-serif', borderColor: '#facc15',
        }),
      })
    );
    pSign.position.set(0, 3.3, D / 2 + 0.1);
    pk.add(pSign);

    // Populate Parked Vehicles & Motorbikes
    const carArchetypes = ['sports_sedan', 'modern_hatch', 'premium_suv', 'racing_coupe'];
    for (let i = 0; i < 6; i++) {
      const arch = carArchetypes[i % carArchetypes.length];
      const spec = VEHICLE_CATALOG[arch];
      const colHex = spec.colors[i % spec.colors.length].hex;
      const car = buildVehicleModel(arch, { colorHex: colHex });
      const carObj = car.root || car;
      carObj.position.set(-18 + i * 7.2, 0.08, -D * 0.26);
      carObj.rotation.y = Math.PI;
      pk.add(carObj);
    }
    for (let m = 0; m < 8; m++) {
      const moto = createRealisticMotorbike([0xdc2626, 0x1d4ed8, 0x18181b, 0x15803d][m % 4]);
      moto.root.position.set(-18 + m * 4.8, 0.08, D * 0.26);
      pk.add(moto.root);
    }

    if (collisionManager) {
      collisionManager.addCenteredBox(cx + W / 2 - 2.6, 1.2, cz + D / 2 - 2.2, 2.2, 2.4, 2.0, 'exterior', `${nameLabel} Booth`);
    }
    landmarks.push({ name: nameLabel, x: cx, z: cz, w: W, d: D, color: '#9c624e', type: 'parking' });
  }

  buildParkingLotCompound(914, -432, 52, 40, 'North Campus Parking');
  buildParkingLotCompound(914, -362, 52, 42, 'South Hostel Parking');

  // === 7. CHILLOUT PLAZA, EAST CYCLE RENT STAND & SHOPS (Aavin, Nescafe, Quick Bites, Night Canteens) ===
  (function buildChilloutAndShops() {
    // Chillout Plaza (898, -306) — Open Sandstone Pergola Dining & Hangout Terrace
    const cx = 898;
    const cz = -306;
    const pl = new THREE.Group();
    pl.position.set(cx, 0, cz);
    group.add(pl);

    const floor = new THREE.Mesh(new THREE.BoxGeometry(22, 0.1, 16), walkBrickMat);
    floor.position.y = 0.05;
    floor.receiveShadow = true;
    pl.add(floor);

    const woodMat = new THREE.MeshStandardMaterial({ map: createWoodTexture(2, 1), roughness: 0.65 });
    for (const px of [-8.5, 8.5]) {
      for (const pz of [-6.5, 6.5]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.2, 0.32), darkMetalMat);
        col.position.set(px, 1.65, pz);
        pl.add(col);
      }
    }
    for (let bz = -6.5; bz <= 6.5; bz += 2.6) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(18.5, 0.14, 0.22), woodMat);
      beam.position.set(0, 3.3, bz);
      beam.castShadow = true;
      pl.add(beam);
    }
    const plSign = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 0.9),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(['CHILLOUT PLAZA', 'CAFE • SHAKES • STUDENT LOUNGE'], {
          width: 640, height: 100, bgColor: '#7c2d12', textColor: '#fff7ed', font: 'bold 30px sans-serif', borderColor: '#facc15',
        }),
      })
    );
    plSign.position.set(0, 3.7, -8.8);
    pl.add(plSign);

    [[-5, -2.5], [5, -2.5], [-5, 3.0], [5, 3.0]].forEach(([tx, tz], idx) => {
      const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.08, 14), woodMat);
      tbl.position.set(tx, 0.78, tz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.75, 8), darkMetalMat);
      leg.position.set(tx, 0.39, tz);
      const diner = createSeatedPerson(false, idx % 4, { pose: 'eating' });
      diner.position.set(tx - 0.85, 0.1, tz);
      diner.rotation.y = Math.PI / 2;
      pl.add(tbl, leg, diner);
    });
    landmarks.push({ name: 'Chillout Plaza', x: cx, z: cz, w: 22, d: 16, color: '#ea580c', type: 'food' });

    // East Cycle Rent Open Shelter at (906, -278)
    const cr = new THREE.Group();
    cr.position.set(906, 0, -278);
    const crPad = new THREE.Mesh(new THREE.BoxGeometry(13, 0.08, 7), walkBrickMat);
    crPad.position.y = 0.04;
    const crRoof = new THREE.Mesh(
      new THREE.BoxGeometry(13.4, 0.08, 7.6),
      new THREE.MeshStandardMaterial({ map: createCorrugatedTex('#1e293b', '#334155', 8, 2), side: THREE.DoubleSide })
    );
    crRoof.position.set(0, 2.95, 0);
    crRoof.rotation.x = 0.08;
    crRoof.castShadow = true;
    cr.add(crPad, crRoof);
    for (const bx of [-5.8, 0, 5.8]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.9, 8), darkMetalMat);
      p.position.set(bx, 1.45, -2.8);
      cr.add(p);
    }
    const yellowBikeMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.35 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.88 });
    for (let b = -4.8; b <= 4.8; b += 1.2) {
      const frm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.48, 1.1), yellowBikeMat);
      frm.position.set(b, 0.56, 0.5);
      const w1 = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 6, 16), tireMat);
      w1.rotation.y = Math.PI / 2;
      w1.position.set(b, 0.35, 1.0);
      const w2 = w1.clone();
      w2.position.z = -0.05;
      cr.add(frm, w1, w2);
    }
    const crSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 0.72),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(['CYCLE RENT STAND', 'EAST HOSTELS'], {
          width: 512, height: 96, bgColor: '#0f2544', textColor: '#f8fafc', font: 'bold 30px sans-serif', borderColor: '#facc15',
        }),
      })
    );
    crSign.position.set(0, 2.75, 3.65);
    cr.add(crSign);
    group.add(cr);

    // Roadside Shops Helper
    function addShopKiosk(sx, sz, w, d, wallHex, titleLines, bgHex, txtHex, ry = 0) {
      const kg = new THREE.Group();
      kg.position.set(sx, 0, sz);
      kg.rotation.y = ry;
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, 3.1, d), new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.72 }));
      body.position.y = 1.55;
      body.castShadow = true;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.25, d + 1.0), darkMetalMat);
      roof.position.y = 3.22;
      const counter = new THREE.Mesh(new THREE.BoxGeometry(w - 0.8, 1.0, 0.55), graniteMat);
      counter.position.set(0, 0.5, d / 2 + 0.15);
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(Math.min(w, 5.2), 0.78),
        new THREE.MeshBasicMaterial({
          map: createSignTexture(titleLines, { width: 512, height: 96, bgColor: bgHex, textColor: txtHex, font: 'bold 30px sans-serif' }),
        })
      );
      sign.position.set(0, 2.75, d / 2 + 0.05);
      kg.add(body, roof, counter, sign);
      group.add(kg);
      if (collisionManager) collisionManager.addCenteredBox(sx, 1.55, sz, w, 3.1, d, 'exterior', titleLines[0]);
    }

    addShopKiosk(554, -284, 5.5, 4.2, 0xfef3c7, ['AAVIN TEA STALL', 'MILK & SNACKS'], '#b45309', '#ffffff', 0);
    addShopKiosk(666, -284, 5.6, 4.2, 0x18181b, ['NESCAFÉ', 'HOSTEL AVENUE'], '#18181b', '#ffffff', 0);
    addShopKiosk(794, -284, 6.2, 4.4, 0xfee2e2, ['QUICK BITES', 'SNACKS & JUICES'], '#b91c1c', '#ffffff', 0);
    addShopKiosk(816, -328, 5.4, 4.0, 0xf3e8ff, ['HOSTEL XEROX', '& STATIONERY'], '#6b21a8', '#ffffff', Math.PI / 2);
    addShopKiosk(820, -408, 6.0, 4.4, 0xfce7f3, ['N-BLOCK MART', 'NIGHT CANTEEN'], '#be185d', '#ffffff', 0);
  })();

  // === 8. VIT FIELDS (Lush Manicured Athletic Cricket/Football Ground East of S1 & North of Future PRP) ===
  (function buildVITFields() {
    const fx = 1046;
    const fz = -282;
    const W = 136;
    const D = 44;
    const vf = new THREE.Group();
    vf.position.set(fx, 0, fz);
    group.add(vf);

    const turf = new THREE.Mesh(
      new THREE.PlaneGeometry(W, D),
      new THREE.MeshStandardMaterial({ map: createFieldsTurfTexture(), roughness: 0.9 })
    );
    turf.rotation.x = -Math.PI / 2;
    turf.position.y = 0.035;
    turf.receiveShadow = true;
    vf.add(turf);

    // Goalposts at East & West Ends
    const postMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    [-W / 2 + 4.5, W / 2 - 4.5].forEach((gx) => {
      for (const gz of [-3.4, 3.4]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 8), postMat);
        p.position.set(gx, 1.2, gz);
        vf.add(p);
      }
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 6.8, 8), postMat);
      bar.rotation.x = Math.PI / 2;
      bar.position.set(gx, 2.4, 0);
      vf.add(bar);
    });

    // Perimeter Fence & Dugout Benches + Signboard
    const fSign = new THREE.Mesh(
      new THREE.PlaneGeometry(8.4, 1.2),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(['VIT FIELDS', 'ATHLETICS & FOOTBALL TURF'], {
          width: 768, height: 120, bgColor: '#14532d', textColor: '#f0fdf4', font: 'bold 34px sans-serif', borderColor: '#facc15',
        }),
      })
    );
    fSign.position.set(-W / 2 + 1.0, 2.2, -D / 2 - 0.5);
    vf.add(fSign);
    landmarks.push({ name: 'VIT Fields', x: fx, z: fz, w: W, d: D, color: '#22c55e', type: 'sports' });
  })();

  return { group, triggers, landmarks };
}
