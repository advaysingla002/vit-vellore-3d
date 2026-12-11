import * as THREE from 'three';
import {
  createBrickPaverTexture,
  createDirtGritBumpTexture,
  createDirtGritTexture,
  createGrassNormalTexture,
  createGrassTexture,
  createPlasterBumpTexture,
  createPlasterNormalTexture,
  createRoadLaneTexture,
  createSignTexture,
} from '../core/textures.js';
import { createDoubleDoorGate } from '../core/doors.js';
import { createDetailedWindowBatch } from '../core/architectureHelpers.js';

/**
 * Adds a segmented Y-rotated AABB collision approximation along a rotated rectangular wing
 * so tilted buildings (MH B Block, MH B Annexe wings) match wall bounds accurately.
 */
function addRotatedBoxColliders(cm, cx, cy, cz, w, h, d, ry, label) {
  if (!cm) return;
  if (Math.abs(ry) < 0.015) {
    cm.addCenteredBox(cx, cy, cz, w, h, d, 'exterior', label);
    return;
  }
  const cos = Math.cos(ry);
  const sin = Math.sin(ry);
  const steps = Math.max(2, Math.ceil(w / 10));
  const segW = w / steps;
  // Shrink individual axis boxes slightly along diagonal steps to stay tight around tilted facade
  const boxW = Math.abs(segW * cos) + Math.abs(d * sin) * 0.92;
  const boxD = Math.abs(segW * sin) + Math.abs(d * cos) * 0.92;
  for (let i = 0; i < steps; i++) {
    const lx = -w / 2 + (i + 0.5) * segW;
    const wx = cx + lx * cos;
    const wz = cz - lx * sin;
    cm.addCenteredBox(wx, cy, wz, boxW, h, boxD, 'exterior', label);
  }
}

function createCorrugatedRoofTexture(c1, c2, repeatX = 8, repeatY = 3) {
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
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 16;
  return tex;
}

/**
 * Builds the 4K Northern Men's Hostel & Research Precinct north of z = -465
 * matching the attached VIT Vellore map:
 * - MH F Block (twin-courtyard 4-floor elongated quadrangle)
 * - CO2 Research Centre (terracotta-orange & glazed research lab + stainless CO2 columns)
 * - MH B Block (angled 4-floor linear hostel bar with balcony bays & staircase towers)
 * - MH B Annexe (iconic C / hook-shaped 4-floor courtyard hostel complex)
 * - B-Block Workshop (red sawtooth-roof industrial workshop north of MH B Block)
 * - Exact connecting roads, junctions, pavements, signage, and enterable hostel triggers.
 */
export function buildMensHostelNorthZone(collisionManager) {
  const group = new THREE.Group();
  group.name = 'MensHostelNorthZone';

  // === 1. NORTHERN HOSTEL & CO2 RESEARCH ROAD NETWORK (Connecting cleanly to z = -465 & x = 41) ===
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

  // West Hostel Road extension North (x = 41, z: -464..-540)
  addRoad(6.5, 76, 41, -502, false);
  // Curved N-S link road separating West green grove & MH F Block (connects z = -465 up to z = -503.5)
  addRoad(6.5, 24, 134, -475.5, false, -0.34);
  addRoad(6.5, 22, 144, -494.5, false, -0.42);
  // E-W Road between MH F Block & MH B Block (connects x = 41 to x = 259 at z = -503.5)
  addRoad(6.5, 222, 151, -503.5, true);
  // N-S Road between MH F Block & CO2 Research (x = 259, z: -463.5..-505.5)
  addRoad(6.5, 42, 259, -484.5, false);
  // Angled E-W Road North of MH B Block & South of B-Block Workshop / MH B Annexe
  addRoad(6.5, 162, 119.5, -527.5, true, Math.PI / 2 - 0.095);

  const plasterNorm = createPlasterNormalTexture(8, 3);
  const plasterBump = createPlasterBumpTexture(8, 3);
  const hostelWallMat = new THREE.MeshStandardMaterial({
    color: 0xe8d5b0,
    normalMap: plasterNorm,
    normalScale: new THREE.Vector2(0.36, 0.36),
    bumpMap: plasterBump,
    bumpScale: 0.016,
    roughness: 0.76,
  });
  const bandMat = new THREE.MeshStandardMaterial({ color: 0xd5c097, roughness: 0.72 });
  const roofTrimMat = new THREE.MeshStandardMaterial({ color: 0xbda781, roughness: 0.78 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.55 });
  const alloyMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.32, metalness: 0.78 });
  const acBoxMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 });
  const brickMat = new THREE.MeshStandardMaterial({
    map: createBrickPaverTexture(6, 5),
    roughness: 0.84,
  });
  const lawnMat = new THREE.MeshStandardMaterial({
    map: createGrassTexture(8, 8),
    normalMap: createGrassNormalTexture(8, 8),
    color: 0x459936,
    roughness: 0.9,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x93c5fd,
    roughness: 0.14,
    metalness: 0.12,
    transmission: 0.38,
    transparent: true,
    opacity: 0.75,
  });

  const triggers = [];
  const landmarks = [];

  // Shared helper for rooftop details (water tanks + stair bulkhead)
  function addHostelRooftop(parentGroup, topY, positions) {
    const tankMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.5 });
    const stairHeadMat = new THREE.MeshStandardMaterial({ color: 0xd9c6a3, roughness: 0.75 });
    positions.forEach(([tx, tz, isBulkhead]) => {
      if (isBulkhead) {
        const bh = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.5, 4.8), stairHeadMat);
        bh.position.set(tx, topY + 1.25, tz);
        bh.castShadow = true;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.22, 5.2), roofTrimMat);
        cap.position.set(tx, topY + 2.6, tz);
        parentGroup.add(bh, cap);
      } else {
        for (const off of [-1.1, 1.1]) {
          const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.86, 1.8, 12), tankMat);
          tank.position.set(tx + off, topY + 0.9, tz);
          tank.castShadow = true;
          parentGroup.add(tank);
        }
      }
    });
  }

  // === 2. MH F BLOCK (Twin-Courtyard 4-Floor Elongated Hostel Quadrangle, North of R Mart) ===
  (function buildMHFBlock() {
    const cx = 201;
    const cz = -484;
    const W = 74;
    const D = 22.5;
    const wingD = 6.2;
    const floors = 4;
    const floorH = 3.7;
    const totalH = floors * floorH; // 14.8m
    const sideLen = D - wingD * 2; // 10.1m

    const fGroup = new THREE.Group();
    fGroup.position.set(cx, 0, cz);
    group.add(fGroup);

    // Granite Plinth + Brick Forecourt Plaza facing South road (z = -465)
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(W + 0.9, 0.4, D + 0.9), bandMat);
    plinth.position.set(0, 0.2, 0);
    const apron = new THREE.Mesh(new THREE.BoxGeometry(W + 6, 0.05, 8.2), brickMat);
    apron.position.set(0, 0.025, D / 2 + 4.1);
    apron.receiveShadow = true;
    fGroup.add(plinth, apron);

    // Front, Back, West, East & Central Transverse Bridge (creating Twin Courtyards matching map!)
    const frontWing = new THREE.Mesh(new THREE.BoxGeometry(W, totalH, wingD), hostelWallMat);
    frontWing.position.set(0, totalH / 2 + 0.4, D / 2 - wingD / 2);
    frontWing.castShadow = true;
    frontWing.receiveShadow = true;

    const backWing = new THREE.Mesh(new THREE.BoxGeometry(W, totalH, wingD), hostelWallMat);
    backWing.position.set(0, totalH / 2 + 0.4, -D / 2 + wingD / 2);
    backWing.castShadow = true;
    backWing.receiveShadow = true;

    const wingBars = [-W / 2 + wingD / 2, 0, W / 2 - wingD / 2];
    wingBars.forEach((wx) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(wingD, totalH, sideLen), hostelWallMat);
      bar.position.set(wx, totalH / 2 + 0.4, 0);
      bar.castShadow = true;
      bar.receiveShadow = true;
      fGroup.add(bar);
    });

    // Twin Inner Courtyard Lawns
    [-W / 4 + 0.4, W / 4 - 0.4].forEach((lx) => {
      const lawn = new THREE.Mesh(new THREE.PlaneGeometry(W / 2 - wingD * 1.6, sideLen + 0.5), lawnMat);
      lawn.rotation.x = -Math.PI / 2;
      lawn.position.set(lx, 0.04, 0);
      fGroup.add(lawn);
    });

    // Stepped Projecting Wing Bays on South & North Facades (exact map silhouette!)
    [-21, 0, 21].forEach((bx) => {
      const sBay = new THREE.Mesh(new THREE.BoxGeometry(10.5, totalH, 1.5), hostelWallMat);
      sBay.position.set(bx, totalH / 2 + 0.4, D / 2 + 0.75);
      sBay.castShadow = true;
      fGroup.add(sBay);
    });
    const northStairBay = new THREE.Mesh(new THREE.BoxGeometry(11.0, totalH + 1.2, 2.2), bandMat);
    northStairBay.position.set(0, (totalH + 1.2) / 2 + 0.4, -D / 2 - 1.1);
    northStairBay.castShadow = true;
    fGroup.add(frontWing, backWing, northStairBay);

    // Horizontal Stringcourses & Roof Parapet Frieze
    for (let f = 1; f <= floors; f++) {
      const by = 0.4 + f * floorH;
      const bF = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, 0.22, 0.28), bandMat);
      bF.position.set(0, by, D / 2 + 0.08);
      const bB = bF.clone();
      bB.position.z = -D / 2 - 0.08;
      fGroup.add(bF, bB);
    }
    const parapetH = 1.35;
    const pF = new THREE.Mesh(new THREE.BoxGeometry(W, parapetH, 0.4), hostelWallMat);
    pF.position.set(0, totalH + 0.4 + parapetH / 2, D / 2 - 0.2);
    const pB = pF.clone();
    pB.position.z = -D / 2 + 0.2;
    fGroup.add(pF, pB);

    const vitFrieze = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 1.05),
      new THREE.MeshBasicMaterial({
        map: createSignTexture('VELLORE INSTITUTE OF TECHNOLOGY • MH F BLOCK', {
          width: 1024, height: 96, bgColor: '#e8d5b0', textColor: '#6b5335', font: 'bold 32px Georgia, serif',
        }),
      })
    );
    vitFrieze.position.set(0, totalH + 1.05, D / 2 + 0.04);
    fGroup.add(vitFrieze);

    // 4K Windows, Glass Mullions & Split AC Condenser Units
    const winSpecs = [];
    for (let f = 0; f < floors; f++) {
      const wy = 0.4 + f * floorH + floorH * 0.56;
      for (let bx = -W / 2 + 5; bx <= W / 2 - 5; bx += 5.8) {
        if (f === 0 && Math.abs(bx) <= 5.5) continue;
        const projOff = Math.abs(Math.abs(bx) - 21) <= 4.5 || Math.abs(bx) <= 4.5 ? 1.5 : 0;
        [-1.05, 1.05].forEach((dx) => {
          winSpecs.push({ x: bx + dx, y: wy, z: D / 2 + projOff + 0.02, ry: 0, w: 1.7, h: 1.65 });
          winSpecs.push({ x: bx + dx, y: wy, z: -D / 2 - 0.02, ry: Math.PI, w: 1.7, h: 1.65 });
        });
        if (f > 0) {
          const ac = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.5, 0.34), acBoxMat);
          ac.position.set(bx, wy - 1.2, D / 2 + projOff + 0.2);
          fGroup.add(ac);
        }
      }
      for (let bz = -D / 2 + 4; bz <= D / 2 - 4; bz += 5.0) {
        winSpecs.push({ x: -W / 2 - 0.02, y: wy, z: bz, ry: -Math.PI / 2, w: 1.9, h: 1.65 });
        winSpecs.push({ x: W / 2 + 0.02, y: wy, z: bz, ry: Math.PI / 2, w: 1.9, h: 1.65 });
      }
    }
    createDetailedWindowBatch(fGroup, winSpecs, '#6b5335');
    addHostelRooftop(fGroup, totalH + 0.4, [[-22, 0, false], [0, -6, true], [22, 0, false]]);

    // Grand Front Portico + Double Glass Doors + Teleport Ring
    const portZ = D / 2 + 1.5;
    const portico = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.72, 4.0), hostelWallMat);
    portico.position.set(0, 4.1, portZ + 2.0);
    portico.castShadow = true;
    [-4.6, 4.6].forEach((px) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.1, 0.65), hostelWallMat);
      col.position.set(px, 2.05, portZ + 3.5);
      col.castShadow = true;
      fGroup.add(col);
    });
    const doorGate = createDoubleDoorGate({ width: 5.2, height: 3.3, style: 'glass-brass' });
    doorGate.position.set(0, 0.4, portZ + 0.08);
    const blkSign = new THREE.Mesh(
      new THREE.PlaneGeometry(7.0, 0.85),
      new THREE.MeshBasicMaterial({
        map: createSignTexture("MEN'S HOSTEL — F BLOCK", {
          width: 512, height: 96, bgColor: '#7c2d25', textColor: '#fff7ed', font: 'bold 34px Georgia, serif',
        }),
      })
    );
    blkSign.position.set(0, 4.14, portZ + 4.03);
    const pad = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.3, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(0, 0.06, portZ + 2.7);
    fGroup.add(portico, doorGate, blkSign, pad);

    if (collisionManager) {
      collisionManager.addCenteredBox(cx - W / 4 - 2.6, totalH / 2, cz + D / 2 - wingD / 2, W / 2 - 5, totalH, wingD, 'exterior', 'MH F Front L');
      collisionManager.addCenteredBox(cx + W / 4 + 2.6, totalH / 2, cz + D / 2 - wingD / 2, W / 2 - 5, totalH, wingD, 'exterior', 'MH F Front R');
      collisionManager.addCenteredBox(cx, totalH / 2, cz - D / 2 + wingD / 2, W, totalH, wingD, 'exterior', 'MH F Back');
      wingBars.forEach((wx) => {
        collisionManager.addCenteredBox(cx + wx, totalH / 2, cz, wingD, totalH, sideLen, 'exterior', 'MH F Wing');
      });
    }

    triggers.push({
      id: 'mhFBlock-enter',
      position: new THREE.Vector3(cx, 0, cz + portZ + 2.7),
      radius: 3.4,
      label: 'Enter MH F Block (Mess & 2/3/4/6-Bed Rooms)',
      action: 'enter-interior',
      targetInterior: 'mhFBlock',
      returnSpawn: new THREE.Vector3(cx, 0, cz + portZ + 5.6),
    });
    landmarks.push({ name: 'MH F Block', x: cx, z: cz, w: W, d: D, color: '#2e8b57', type: 'hostel' });
  })();

  // === 3. CO2 RESEARCH CENTRE (Orange Research & Carbon Capture Lab East of MH F Block) ===
  (function buildCO2ResearchCentre() {
    const cx = 290;
    const cz = -483;
    const W = 36;
    const D = 25.5;
    const floors = 3;
    const floorH = 3.8;
    const H = floors * floorH; // 11.4m

    const co2 = new THREE.Group();
    co2.position.set(cx, 0, cz);
    group.add(co2);

    const terracottaMat = new THREE.MeshStandardMaterial({
      color: 0xc25929,
      normalMap: plasterNorm,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughness: 0.72,
    });
    const creamFacadeMat = new THREE.MeshStandardMaterial({
      color: 0xf4efe4,
      normalMap: plasterNorm,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughness: 0.68,
    });
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.82 });
    const tankSteelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.86, roughness: 0.22 });
    const pipeTealMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45, metalness: 0.4 });

    // Paved industrial concrete pad extending East for the CO2 Absorption Utility Yard (orange stepped bay on map!)
    const sitePad = new THREE.Mesh(new THREE.BoxGeometry(50, 0.1, D + 5.5), concreteMat);
    sitePad.position.set(4.5, 0.05, 1.0);
    sitePad.receiveShadow = true;
    co2.add(sitePad);

    // Main Lab Building Mass (Shifted -3m X to leave the stepped East process yard matching map cutout!)
    const mainX = -3.0;
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, 0.45, D + 0.8), darkMetalMat);
    plinth.position.set(mainX, 0.225, 0);
    const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), terracottaMat);
    body.position.set(mainX, H / 2 + 0.45, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    const upperCream = new THREE.Mesh(new THREE.BoxGeometry(W + 0.2, 3.6, D + 0.2), creamFacadeMat);
    upperCream.position.set(mainX, H - 1.4, 0);
    const roofParapet = new THREE.Mesh(new THREE.BoxGeometry(W + 0.5, 0.65, D + 0.5), darkMetalMat);
    roofParapet.position.set(mainX, H + 0.75, 0);
    co2.add(plinth, body, upperCream, roofParapet);

    // Architectural Vertical Sun-Control Terracotta Fins & Recessed Curtain-Wall Lab Windows
    const labWinSpecs = [];
    for (let f = 0; f < floors; f++) {
      const wy = 0.45 + f * floorH + floorH * 0.55;
      for (let lx = -W / 2 + 4; lx <= W / 2 - 4; lx += 4.6) {
        if (f === 0 && Math.abs(lx) < 3.2) continue;
        labWinSpecs.push({ x: mainX + lx, y: wy, z: D / 2 + 0.12, ry: 0, w: 3.1, h: 2.15 });
        labWinSpecs.push({ x: mainX + lx, y: wy, z: -D / 2 - 0.12, ry: Math.PI, w: 3.1, h: 2.15 });
      }
      for (let lz = -D / 2 + 3.8; lz <= D / 2 - 3.8; lz += 4.6) {
        labWinSpecs.push({ x: mainX - W / 2 - 0.12, y: wy, z: lz, ry: -Math.PI / 2, w: 3.1, h: 2.15 });
        labWinSpecs.push({ x: mainX + W / 2 + 0.12, y: wy, z: lz, ry: Math.PI / 2, w: 3.1, h: 2.15 });
      }
    }
    createDetailedWindowBatch(co2, labWinSpecs, '#9a3412');

    // Vertical Architectural Fins on West Road Frontage & South Main Entrance
    for (let lx = -W / 2 + 1.8; lx <= W / 2 - 1.8; lx += 4.6) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.28, H + 0.3, 0.55), terracottaMat);
      fin.position.set(mainX + lx, H / 2 + 0.45, D / 2 + 0.25);
      fin.castShadow = true;
      co2.add(fin);
    }

    // Modern Cantilevered Entrance Canopy & CO2 RESEARCH Signage (facing South onto z = -465 road & West corner)
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.36, 4.4), darkMetalMat);
    canopy.position.set(mainX, 4.35, D / 2 + 2.2);
    canopy.castShadow = true;
    const glassEntry = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.6, 0.18), glassMat);
    glassEntry.position.set(mainX, 2.25, D / 2 + 0.1);
    const doorGate = createDoubleDoorGate({ width: 4.2, height: 3.1, style: 'glass-brass' });
    doorGate.position.set(mainX, 0.45, D / 2 + 0.22);

    const co2SignFront = new THREE.Mesh(
      new THREE.PlaneGeometry(10.5, 1.3),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(['CO2 RESEARCH CENTRE', 'CENTRE FOR CLEAN CARBON & ENERGY • VIT'], {
          width: 1024, height: 140, bgColor: '#9a3412', textColor: '#fff7ed', font: 'bold 34px sans-serif', borderColor: '#facc15',
        }),
      })
    );
    co2SignFront.position.set(mainX, H + 0.08, D / 2 + 0.32);

    const co2SignWest = new THREE.Mesh(
      new THREE.PlaneGeometry(8.5, 1.15),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(['CO2 RESEARCH', 'CARBON CAPTURE LAB'], {
          width: 768, height: 128, bgColor: '#1e293b', textColor: '#f8fafc', font: 'bold 36px sans-serif', borderColor: '#f97316',
        }),
      })
    );
    co2SignWest.position.set(mainX - W / 2 - 0.3, H + 0.08, 0);
    co2SignWest.rotation.y = -Math.PI / 2;
    co2.add(canopy, glassEntry, doorGate, co2SignFront, co2SignWest);

    // East Process Yard (Stepped Utility Wing): Dual Stainless Carbon Absorption Towers + Horizontal CO2 Vessel + Piping!
    const yardX = mainX + W / 2 + 5.8; // x ~ +20.8 local (world ~310.8)
    for (const [tz, colH, rad] of [[-5.2, 7.6, 1.45], [2.4, 6.2, 1.25]]) {
      const ped = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.5, 3.6), concreteMat);
      ped.position.set(yardX, 0.35, tz);
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, colH, 20), tankSteelMat);
      tower.position.set(yardX, 0.6 + colH / 2, tz);
      tower.castShadow = true;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(rad, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), tankSteelMat);
      dome.position.set(yardX, 0.6 + colH, tz);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(rad + 0.08, 0.07, 8, 20), pipeTealMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(yardX, colH * 0.72, tz);
      const ventPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.5, 10), alloyMat);
      ventPipe.position.set(yardX, 0.6 + colH + rad * 0.7, tz);
      co2.add(ped, tower, dome, collar, ventPipe);
    }
    // Horizontal pressurized liquid CO2 tank & bridge pipes connecting back to main building
    const hTank = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 6.2, 18), alloyMat);
    hTank.rotation.x = Math.PI / 2;
    hTank.position.set(yardX + 3.2, 2.0, -1.5);
    hTank.castShadow = true;
    const bridgePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 6.5, 10), pipeTealMat);
    bridgePipe.rotation.z = Math.PI / 2;
    bridgePipe.position.set(yardX - 3.0, 5.4, -1.5);
    co2.add(hTank, bridgePipe);

    // Rooftop HVAC Chiller Skids & Ductwork
    [-7, 5].forEach((hx) => {
      const chiller = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.85, 3.4), alloyMat);
      chiller.position.set(mainX + hx, H + 1.9, -2.5);
      chiller.castShadow = true;
      co2.add(chiller);
    });

    if (collisionManager) {
      collisionManager.addCenteredBox(cx + mainX, H / 2, cz, W, H, D, 'exterior', 'CO2 Research Centre');
      collisionManager.addCenteredBox(cx + yardX + 1.0, 3.5, cz - 1.5, 9.0, 7.0, 14.0, 'exterior', 'CO2 Capture Process Yard');
    }
    landmarks.push({ name: 'CO2 Research', x: cx, z: cz, w: 46, d: D, color: '#f97316', type: 'academic' });
  })();

  // === Helper for 4-Floor Linear Wing (used by MH B Block & MH B Annexe Wings) ===
  function addHostelLinearWing(parentGroup, lx, lz, W, D, ry, floors = 4, floorH = 3.7, opts = {}) {
    const {
      wallMat = hostelWallMat,
      includeWindows = true,
      includeFrontAC = true,
      balconyRailSouth = true,
      worldOriginX = 0,
      worldOriginZ = 0,
      colliderLabel = 'MH Wing',
    } = opts;
    const totalH = floors * floorH;
    const wing = new THREE.Group();
    wing.position.set(lx, 0, lz);
    wing.rotation.y = ry;
    parentGroup.add(wing);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.4, D + 0.6), bandMat);
    plinth.position.set(0, 0.2, 0);
    const body = new THREE.Mesh(new THREE.BoxGeometry(W, totalH, D), wallMat);
    body.position.set(0, totalH / 2 + 0.4, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    wing.add(plinth, body);

    for (let f = 1; f <= floors; f++) {
      const by = 0.4 + f * floorH;
      const stripF = new THREE.Mesh(new THREE.BoxGeometry(W + 0.3, 0.22, 0.26), bandMat);
      stripF.position.set(0, by, D / 2 + 0.08);
      const stripB = stripF.clone();
      stripB.position.z = -D / 2 - 0.08;
      wing.add(stripF, stripB);

      if (balconyRailSouth && f < floors) {
        const ledge = new THREE.Mesh(new THREE.BoxGeometry(W - 4, 0.16, 0.9), bandMat);
        ledge.position.set(0, by + 0.04, D / 2 + 0.45);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(W - 4, 0.08, 0.08), darkMetalMat);
        rail.position.set(0, by + 0.95, D / 2 + 0.84);
        wing.add(ledge, rail);
      }
    }

    const parapetH = 1.3;
    const pF = new THREE.Mesh(new THREE.BoxGeometry(W, parapetH, 0.36), wallMat);
    pF.position.set(0, totalH + 0.4 + parapetH / 2, D / 2 - 0.18);
    const pB = pF.clone();
    pB.position.z = -D / 2 + 0.18;
    const pL = new THREE.Mesh(new THREE.BoxGeometry(0.36, parapetH, D), wallMat);
    pL.position.set(-W / 2 + 0.18, totalH + 0.4 + parapetH / 2, 0);
    const pR = pL.clone();
    pR.position.x = W / 2 - 0.18;
    wing.add(pF, pB, pL, pR);

    if (includeWindows) {
      const winSpecs = [];
      for (let f = 0; f < floors; f++) {
        const wy = 0.4 + f * floorH + floorH * 0.56;
        for (let bx = -W / 2 + 3.8; bx <= W / 2 - 3.8; bx += 5.2) {
          winSpecs.push({ x: bx - 0.95, y: wy, z: D / 2 + 0.03, ry: 0, w: 1.65, h: 1.65 });
          winSpecs.push({ x: bx + 0.95, y: wy, z: D / 2 + 0.03, ry: 0, w: 1.65, h: 1.65 });
          winSpecs.push({ x: bx - 0.95, y: wy, z: -D / 2 - 0.03, ry: Math.PI, w: 1.65, h: 1.65 });
          winSpecs.push({ x: bx + 0.95, y: wy, z: -D / 2 - 0.03, ry: Math.PI, w: 1.65, h: 1.65 });
          if (includeFrontAC && f > 0) {
            const ac = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.48, 0.32), acBoxMat);
            ac.position.set(bx, wy - 1.2, D / 2 + 0.22);
            wing.add(ac);
          }
        }
        for (let bz = -D / 2 + 3.2; bz <= D / 2 - 3.2; bz += 4.8) {
          winSpecs.push({ x: -W / 2 - 0.03, y: wy, z: bz, ry: -Math.PI / 2, w: 1.85, h: 1.65 });
          winSpecs.push({ x: W / 2 + 0.03, y: wy, z: bz, ry: Math.PI / 2, w: 1.85, h: 1.65 });
        }
      }
      createDetailedWindowBatch(wing, winSpecs, '#6b5335');
    }

    addHostelRooftop(wing, totalH + 0.4, [[-W * 0.28, 0, true], [W * 0.28, 0, false]]);
    addRotatedBoxColliders(collisionManager, worldOriginX + lx, totalH / 2, worldOriginZ + lz, W, totalH, D, ry, colliderLabel);
    return { wing, totalH };
  }

  // === 4. MH B BLOCK (Tilted 4-Floor Linear Hostel Wing North of MH F Block Road) ===
  (function buildMHBBlock() {
    const cx = 114;
    const cz = -515;
    const W = 78;
    const D = 14.5;
    const ry = -0.095; // Tilted ~ -5.5 deg to match campus map road corridor

    const bGroup = new THREE.Group();
    bGroup.position.set(cx, 0, cz);
    group.add(bGroup);

    const { wing, totalH } = addHostelLinearWing(bGroup, 0, 0, W, D, ry, 4, 3.7, {
      balconyRailSouth: true,
      worldOriginX: cx,
      worldOriginZ: cz,
      colliderLabel: 'MH B Block',
    });

    // End Staircase Projections (left & right corners visible on map bar!)
    [-W / 2 + 3.2, W / 2 - 3.2].forEach((sx) => {
      const stairBox = new THREE.Mesh(new THREE.BoxGeometry(5.6, totalH + 1.1, D + 2.4), bandMat);
      stairBox.position.set(sx, (totalH + 1.1) / 2 + 0.4, 0.2);
      stairBox.castShadow = true;
      wing.add(stairBox);
    });

    const vitFrieze = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 1.05),
      new THREE.MeshBasicMaterial({
        map: createSignTexture('VELLORE INSTITUTE OF TECHNOLOGY • MH B BLOCK', {
          width: 1024, height: 96, bgColor: '#e8d5b0', textColor: '#6b5335', font: 'bold 32px Georgia, serif',
        }),
      })
    );
    vitFrieze.position.set(0, totalH + 1.02, D / 2 + 0.04);
    wing.add(vitFrieze);

    // Front Portico + Brick Apron + Enterable Trigger
    const portico = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.72, 4.0), hostelWallMat);
    portico.position.set(0, 4.1, D / 2 + 2.0);
    [-4.2, 4.2].forEach((px) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.62, 4.1, 0.62), hostelWallMat);
      col.position.set(px, 2.05, D / 2 + 3.5);
      wing.add(col);
    });
    const doorGate = createDoubleDoorGate({ width: 5.0, height: 3.3, style: 'glass-brass' });
    doorGate.position.set(0, 0.4, D / 2 + 0.14);
    const blkSign = new THREE.Mesh(
      new THREE.PlaneGeometry(7.0, 0.85),
      new THREE.MeshBasicMaterial({
        map: createSignTexture("MEN'S HOSTEL — B BLOCK", {
          width: 512, height: 96, bgColor: '#7c2d25', textColor: '#fff7ed', font: 'bold 34px Georgia, serif',
        }),
      })
    );
    blkSign.position.set(0, 4.14, D / 2 + 4.03);
    const apron = new THREE.Mesh(new THREE.BoxGeometry(18, 0.05, 5.5), brickMat);
    apron.position.set(0, 0.025, D / 2 + 2.75);
    const pad = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.3, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(0, 0.06, D / 2 + 2.7);
    wing.add(portico, doorGate, blkSign, apron, pad);

    const cosR = Math.cos(ry);
    const sinR = Math.sin(ry);
    const trigZ = D / 2 + 2.7;
    const retZ = D / 2 + 5.8;
    triggers.push({
      id: 'mhBBlock-enter',
      position: new THREE.Vector3(cx + trigZ * sinR, 0, cz + trigZ * cosR),
      radius: 3.4,
      label: 'Enter MH B Block (Mess & 2/3/4/6-Bed Rooms)',
      action: 'enter-interior',
      targetInterior: 'mhBBlock',
      returnSpawn: new THREE.Vector3(cx + retZ * sinR, 0, cz + retZ * cosR),
    });
    landmarks.push({ name: 'MH B Block', x: cx, z: cz, w: W, d: D, color: '#2e8b57', type: 'hostel' });
  })();

  // === 5. MH B ANNEXE (Open-East Hooked C-Shaped 4-Floor Courtyard Complex) + B-BLOCK WORKSHOP ===
  (function buildMHBAnnexeAndWorkshop() {
    const cx = 92;
    const cz = -562;
    const floors = 4;
    const floorH = 3.7;
    const totalH = floors * floorH; // 14.8m

    const baGroup = new THREE.Group();
    baGroup.position.set(cx, 0, cz);
    group.add(baGroup);

    // Exact multi-wing C / Hook silhouette matching top-left of campus map photo:
    // 1) West N-S Spine Wing
    addHostelLinearWing(baGroup, -30, 0, 44, 15.5, Math.PI / 2, floors, floorH, {
      balconyRailSouth: false,
      worldOriginX: cx,
      worldOriginZ: cz,
      colliderLabel: 'MH B Annexe West Wing',
    });

    // 2) South Arm projecting East from West Spine (tilted slightly matching road)
    const { wing: southWing } = addHostelLinearWing(baGroup, -4, 18.5, 42, 13.5, -0.095, floors, floorH, {
      balconyRailSouth: true,
      worldOriginX: cx,
      worldOriginZ: cz,
      colliderLabel: 'MH B Annexe South Wing',
    });

    // 3) North-Central Spine Wing projecting East-Southeast
    addHostelLinearWing(baGroup, -2, -16, 48, 14.5, -0.14, floors, floorH, {
      balconyRailSouth: true,
      worldOriginX: cx,
      worldOriginZ: cz,
      colliderLabel: 'MH B Annexe North Wing',
    });

    // 4) Projecting Hook Tower Wing pointing North on the East end of the North Wing
    addHostelLinearWing(baGroup, 26, -21, 22, 12.5, Math.PI / 2, floors, floorH, {
      balconyRailSouth: false,
      worldOriginX: cx,
      worldOriginZ: cz,
      colliderLabel: 'MH B Annexe NE Tower',
    });

    // Landscaped Green Courtyard & Brick Walkway inside the C-shaped arms
    const courtLawn = new THREE.Mesh(new THREE.PlaneGeometry(34, 22), lawnMat);
    courtLawn.rotation.x = -Math.PI / 2;
    courtLawn.position.set(-2, 0.04, 1.5);
    const courtWalk = new THREE.Mesh(new THREE.BoxGeometry(28, 0.05, 4.2), brickMat);
    courtWalk.position.set(-2, 0.025, 8.2);
    const vitFrieze = new THREE.Mesh(
      new THREE.PlaneGeometry(32, 1.05),
      new THREE.MeshBasicMaterial({
        map: createSignTexture('VELLORE INSTITUTE OF TECHNOLOGY • MH B ANNEXE', {
          width: 1024, height: 96, bgColor: '#e8d5b0', textColor: '#6b5335', font: 'bold 31px Georgia, serif',
        }),
      })
    );
    vitFrieze.position.set(0, totalH + 1.02, 13.5 / 2 + 0.04);
    southWing.add(vitFrieze);
    baGroup.add(courtLawn, courtWalk);

    // Front Entry Portico on South Wing facing road
    const portZ = 13.5 / 2;
    const portico = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.72, 4.0), hostelWallMat);
    portico.position.set(0, 4.1, portZ + 2.0);
    [-4.1, 4.1].forEach((px) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.62, 4.1, 0.62), hostelWallMat);
      col.position.set(px, 2.05, portZ + 3.5);
      southWing.add(col);
    });
    const doorGate = createDoubleDoorGate({ width: 5.0, height: 3.3, style: 'glass-brass' });
    doorGate.position.set(0, 0.4, portZ + 0.14);
    const blkSign = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 0.85),
      new THREE.MeshBasicMaterial({
        map: createSignTexture("MEN'S HOSTEL — B ANNEXE", {
          width: 512, height: 96, bgColor: '#7c2d25', textColor: '#fff7ed', font: 'bold 34px Georgia, serif',
        }),
      })
    );
    blkSign.position.set(0, 4.14, portZ + 4.03);
    const pad = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.3, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(0, 0.06, portZ + 2.7);
    southWing.add(portico, doorGate, blkSign, pad);

    const trigWorld = new THREE.Vector3(0, 0, portZ + 2.7).applyAxisAngle(new THREE.Vector3(0, 1, 0), -0.095).add(new THREE.Vector3(cx - 4, 0, cz + 18.5));
    const retWorld = new THREE.Vector3(0, 0, portZ + 5.8).applyAxisAngle(new THREE.Vector3(0, 1, 0), -0.095).add(new THREE.Vector3(cx - 4, 0, cz + 18.5));
    triggers.push({
      id: 'mhBAnnex-enter',
      position: trigWorld,
      radius: 3.4,
      label: 'Enter MH B Annexe (Mess & 2/3/4/6-Bed Rooms)',
      action: 'enter-interior',
      targetInterior: 'mhBAnnex',
      returnSpawn: retWorld,
    });
    landmarks.push({ name: 'MH B Annexe', x: cx, z: cz, w: 68, d: 52, color: '#2e8b57', type: 'hostel' });

    // B-Block Workshop (Red square industrial shed between MH B Annexe & angled road!)
    const wx = 170;
    const wz = -536;
    const wW = 22;
    const wD = 18;
    const wH = 5.4;
    const ws = new THREE.Group();
    ws.position.set(wx, 0, wz);
    group.add(ws);

    const brickRedMat = new THREE.MeshStandardMaterial({ color: 0x9f2c24, roughness: 0.78 });
    const shedRoofMat = new THREE.MeshStandardMaterial({
      map: createCorrugatedRoofTexture('#b91c1c', '#7f1d1d', 8, 3),
      roughness: 0.52,
      metalness: 0.35,
    });
    const shutterMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.65, roughness: 0.4 });

    const wApron = new THREE.Mesh(new THREE.BoxGeometry(wW + 3, 0.06, wD + 4), brickMat);
    wApron.position.set(0, 0.03, 1.0);
    const wBody = new THREE.Mesh(new THREE.BoxGeometry(wW, wH, wD), brickRedMat);
    wBody.position.set(0, wH / 2 + 0.06, 0);
    wBody.castShadow = true;
    const wBand = new THREE.Mesh(new THREE.BoxGeometry(wW + 0.3, 0.9, wD + 0.3), bandMat);
    wBand.position.set(0, wH - 0.55, 0);

    // Sawtooth North-light industrial roof bays (2 sloped pitches + skylight glazing)
    [-wD / 4, wD / 4].forEach((rz) => {
      const pitch = new THREE.Mesh(new THREE.BoxGeometry(wW + 1.0, 0.22, wD * 0.55), shedRoofMat);
      pitch.position.set(0, wH + 0.85, rz);
      pitch.rotation.x = 0.24;
      pitch.castShadow = true;
      const clerestory = new THREE.Mesh(new THREE.BoxGeometry(wW - 1.5, 0.95, 0.14), glassMat);
      clerestory.position.set(0, wH + 0.65, rz - wD * 0.25);
      ws.add(pitch, clerestory);
    });

    // Twin Steel Rolling Shutter Bays on South Frontage
    [-5.5, 5.5].forEach((sx) => {
      const bay = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.4, 0.16), shutterMat);
      bay.position.set(sx, 1.76, wD / 2 + 0.04);
      ws.add(bay);
    });

    const wsSign = new THREE.Mesh(
      new THREE.PlaneGeometry(8.5, 1.1),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(['B-BLOCK WORKSHOP', 'MAINTENANCE & FABRICATION SHED'], {
          width: 768, height: 112, bgColor: '#7f1d1d', textColor: '#fff7ed', font: 'bold 34px sans-serif', borderColor: '#facc15',
        }),
      })
    );
    wsSign.position.set(0, wH - 0.5, wD / 2 + 0.22);
    ws.add(wApron, wBody, wBand, wsSign);

    if (collisionManager) {
      collisionManager.addCenteredBox(wx, wH / 2, wz, wW, wH, wD, 'exterior', 'B-Block Workshop');
    }
    landmarks.push({ name: 'B-Block Workshop', x: wx, z: wz, w: wW, d: wD, color: '#dc2626', type: 'utility' });
  })();

  return { group, triggers, landmarks };
}
