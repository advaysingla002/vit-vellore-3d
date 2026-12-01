import * as THREE from 'three';
import { createGraniteTexture, createSignTexture } from '../core/textures.js';

function createVITMonumentTopTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');

  // Light granite background
  ctx.fillStyle = '#cfd3d7';
  ctx.fillRect(0, 0, 512, 384);
  for (let i = 0; i < 1600; i++) {
    const v = 188 + Math.floor(Math.random() * 36);
    ctx.fillStyle = `rgb(${v}, ${v + 1}, ${v + 3})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 384, 2, 2);
  }

  // Circular VIT Emblem
  const cx = 256;
  const cy = 96;
  ctx.strokeStyle = '#262b31';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 48, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 36, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#262b31';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('VIT', cx, cy);

  // "VIT UNIVERSITY"
  ctx.fillStyle = '#22262b';
  ctx.font = 'bold 74px Georgia, serif';
  ctx.fillText('VIT', cx, 224);
  ctx.font = 'bold 42px Georgia, serif';
  ctx.fillText('UNIVERSITY', cx, 292);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the iconic VIT Vellore Main Gate with twin hollow-top granite towers,
 * guard-house windows, sliding copper gate, blue pedestrian canopy, and the
 * two-tier VIT University monument pylon with open square cutout.
 */
export function buildMainGate(collisionManager) {
  const group = new THREE.Group();
  group.name = 'VITMainGate';

  const graniteTex = createGraniteTexture(2, 4);
  const stoneMat = new THREE.MeshStandardMaterial({ map: graniteTex, roughness: 0.72 });
  const ochreMat = new THREE.MeshStandardMaterial({ color: 0xb68646, roughness: 0.7 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x22384a,
    roughness: 0.2,
    metalness: 0.5,
  });
  const gz = 44;

  // 1. Twin Gate Towers with Guard-House Bases & Hollow 4-Sided Top Cutouts
  [-8.8, 8.8].forEach((tx, idx) => {
    const tower = new THREE.Group();
    tower.position.set(tx, 0, gz);

    // Guard-house base
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.6, 4.0, 4.6), stoneMat);
    base.position.y = 2.0;
    base.castShadow = true;
    base.receiveShadow = true;
    tower.add(base);

    // Guard-house window (ochre frame + glass)
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.8, 0.2), ochreMat);
    winFrame.position.set(0, 1.9, 2.26);
    const winGlass = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.55, 0.24), glassMat);
    winGlass.position.set(0, 1.9, 2.27);
    tower.add(winFrame, winGlass);

    // Middle solid shaft
    const midShaft = new THREE.Mesh(new THREE.BoxGeometry(2.8, 5.2, 2.8), stoneMat);
    midShaft.position.y = 6.6;
    midShaft.castShadow = true;
    tower.add(midShaft);

    // Hollow Top Cutout Section (4 corner pillars + ochre inner sill/lintel + roof cap)
    const cutoutBottomY = 9.2;
    const cutoutH = 2.6;
    const pillarOffsets = [
      [-1.05, -1.05],
      [1.05, -1.05],
      [-1.05, 1.05],
      [1.05, 1.05],
    ];
    pillarOffsets.forEach(([px, pz]) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.7, cutoutH, 0.7), stoneMat);
      col.position.set(px, cutoutBottomY + cutoutH / 2, pz);
      col.castShadow = true;
      tower.add(col);
    });

    // Ochre inner reveal on bottom & top of cutout
    const sill = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.14, 2.75), ochreMat);
    sill.position.y = cutoutBottomY + 0.07;
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.14, 2.75), ochreMat);
    lintel.position.y = cutoutBottomY + cutoutH - 0.07;
    tower.add(sill, lintel);

    // Top roof cap
    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.9, 2.9), stoneMat);
    cap.position.y = cutoutBottomY + cutoutH + 0.45;
    cap.castShadow = true;
    tower.add(cap);

    // Side granite wing wall
    const wingDir = idx === 0 ? -1 : 1;
    const wingWall = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.6, 0.7), stoneMat);
    wingWall.position.set(wingDir * 3.8, 1.3, 0);
    wingWall.castShadow = true;
    tower.add(wingWall);

    group.add(tower);
    collisionManager.addCenteredBox(tx, 2.0, gz, 4.6, 4.0, 4.6, 'exterior', 'Main Gate Tower');
    collisionManager.addCenteredBox(tx + wingDir * 3.8, 1.3, gz, 3.2, 2.6, 0.7, 'exterior', 'Gate Wing Wall');
  });

  // 2. Partially Open Copper/Wood Sliding Gate
  const gateFrameMat = new THREE.MeshStandardMaterial({ color: 0xa45732, roughness: 0.65 });
  const slidingGate = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.0, 0.25), gateFrameMat);
  slidingGate.position.set(4.1, 1.0, gz);
  slidingGate.castShadow = true;
  group.add(slidingGate);
  collisionManager.addObject(slidingGate, 'exterior', 'Sliding Gate');

  const blueSign = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 0.3, 16),
    new THREE.MeshBasicMaterial({ color: 0x1d5fa8 })
  );
  blueSign.rotation.x = Math.PI / 2;
  blueSign.position.set(4.1, 1.1, gz);
  group.add(blueSign);

  // 3. Iconic Two-Tier VIT University Monument Pylon (Right Side)
  const px = 17.5;
  const pz = gz + 2.2;
  const pylonGroup = new THREE.Group();
  pylonGroup.position.set(px, 0, pz);

  // Lower wide granite plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(8.4, 5.2, 2.2), stoneMat);
  plinth.position.y = 2.6;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  pylonGroup.add(plinth);

  const plinthSignTex = createSignTexture(
    ['VELLORE', 'INSTITUTE', 'OF', 'TECHNOLOGY'],
    {
      width: 512,
      height: 320,
      bgColor: '#cfd3d7',
      textColor: '#22262b',
      font: 'bold 46px Georgia, serif',
    }
  );
  [1.12, -1.12].forEach((zOff, i) => {
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 4.4),
      new THREE.MeshBasicMaterial({ map: plinthSignTex })
    );
    sign.position.set(0, 2.6, zOff);
    if (i === 1) sign.rotation.y = Math.PI;
    pylonGroup.add(sign);
  });

  // Upper slab (middle section with VIT emblem + VIT UNIVERSITY)
  const upperBody = new THREE.Mesh(new THREE.BoxGeometry(5.8, 4.8, 1.6), stoneMat);
  upperBody.position.y = 7.6;
  upperBody.castShadow = true;
  pylonGroup.add(upperBody);

  const topSignTex = createVITMonumentTopTexture();
  [0.82, -0.82].forEach((zOff, i) => {
    const topSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.4, 4.4),
      new THREE.MeshBasicMaterial({ map: topSignTex })
    );
    topSign.position.set(0, 7.6, zOff);
    if (i === 1) topSign.rotation.y = Math.PI;
    pylonGroup.add(topSign);
  });

  // Top Square Open Cutout Section (left pier, right pier, top lintel + ochre inner trim)
  const sqBaseY = 10.0;
  const sqH = 2.1;
  [-2.05, 2.05].forEach((sx) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.7, sqH, 1.6), stoneMat);
    pier.position.set(sx, sqBaseY + sqH / 2, 0);
    pier.castShadow = true;
    pylonGroup.add(pier);
  });
  const topLintel = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.4, 1.6), stoneMat);
  topLintel.position.set(0, sqBaseY + sqH + 0.7, 0);
  topLintel.castShadow = true;
  pylonGroup.add(topLintel);

  // Ochre inner frame around the square cutout
  const sqTrimBottom = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 1.62), ochreMat);
  sqTrimBottom.position.set(0, sqBaseY + 0.07, 0);
  const sqTrimTop = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 1.62), ochreMat);
  sqTrimTop.position.set(0, sqBaseY + sqH - 0.07, 0);
  const sqTrimL = new THREE.Mesh(new THREE.BoxGeometry(0.14, sqH, 1.62), ochreMat);
  sqTrimL.position.set(-1.13, sqBaseY + sqH / 2, 0);
  const sqTrimR = new THREE.Mesh(new THREE.BoxGeometry(0.14, sqH, 1.62), ochreMat);
  sqTrimR.position.set(1.13, sqBaseY + sqH / 2, 0);
  pylonGroup.add(sqTrimBottom, sqTrimTop, sqTrimL, sqTrimR);

  // Small blue-roofed pedestrian shelter beside the monument
  const shelterCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.15, 2.0),
    new THREE.MeshStandardMaterial({ color: 0x385778, roughness: 0.55 })
  );
  shelterCanopy.position.set(-5.8, 2.4, 1.5);
  shelterCanopy.rotation.x = 0.18;
  shelterCanopy.castShadow = true;
  pylonGroup.add(shelterCanopy);

  [[-7.2, 0.8], [-4.4, 0.8], [-7.2, 2.2], [-4.4, 2.2]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 2.3, 6),
      new THREE.MeshStandardMaterial({ color: 0x4b5563 })
    );
    leg.position.set(lx, 1.15, lz);
    pylonGroup.add(leg);
  });

  // Flowerbed in front of the monument
  const flowerBed = new THREE.Mesh(
    new THREE.BoxGeometry(7.6, 0.4, 1.6),
    new THREE.MeshStandardMaterial({ color: 0x3b7a2a, roughness: 0.9 })
  );
  flowerBed.position.set(0, 0.2, 1.9);
  pylonGroup.add(flowerBed);

  group.add(pylonGroup);
  collisionManager.addCenteredBox(px, 2.6, pz, 8.6, 5.2, 2.4, 'exterior', 'VIT Monument Pylon');

  // 4. Stepped Granite Portal Pillars with Square Cutouts (Left & Right flanks)
  const steppedPillars = [
    { x: -16.5, z: gz + 1.5, h: 8.6 },
    { x: -21.0, z: gz + 2.8, h: 6.4 },
    { x: 24.5, z: gz + 1.5, h: 8.6 },
    { x: 29.0, z: gz + 2.8, h: 6.4 },
  ];
  steppedPillars.forEach(({ x, z, h }) => {
    const pillar = new THREE.Group();
    pillar.position.set(x, 0, z);

    const lowerH = h - 2.4;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(2.0, lowerH, 1.4), stoneMat);
    lower.position.y = lowerH / 2;
    lower.castShadow = true;
    pillar.add(lower);

    // Cutout section
    [-0.68, 0.68].forEach((sx) => {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.64, 1.6, 1.4), stoneMat);
      side.position.set(sx, lowerH + 0.8, 0);
      side.castShadow = true;
      pillar.add(side);
    });
    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.8, 1.4), stoneMat);
    cap.position.y = lowerH + 2.0;
    cap.castShadow = true;
    pillar.add(cap);

    // Ochre inner trim
    const trimB = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.1, 1.42), ochreMat);
    trimB.position.y = lowerH + 0.05;
    const trimT = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.1, 1.42), ochreMat);
    trimT.position.y = lowerH + 1.55;
    pillar.add(trimB, trimT);

    group.add(pillar);
    collisionManager.addCenteredBox(x, lowerH / 2, z, 2.0, lowerH, 1.4, 'exterior', 'Gate Portal Pillar');
  });

  // 5. Sweeping Curved Colonnade Wing Walls & Landscaped Islands (Far Left & Right)
  const colonnadeWallMat = new THREE.MeshStandardMaterial({ color: 0xdfd9ce, roughness: 0.78 });
  const recessMat = new THREE.MeshStandardMaterial({ color: 0xb98e5e, roughness: 0.8 });
  const lawnMat = new THREE.MeshStandardMaterial({ color: 0x458b37, roughness: 0.9 });
  const palmMat = new THREE.MeshStandardMaterial({ color: 0x3b7d2c, roughness: 0.85 });

  [-1, 1].forEach((dir) => {
    const cx = dir * 32.0;
    const cz = gz + 5.5;
    const segments = 6;
    const radius = 11.0;

    for (let i = 0; i < segments; i++) {
      const frac = i / (segments - 1);
      const angle = dir === -1
        ? Math.PI * 0.85 - frac * Math.PI * 0.42
        : Math.PI * 0.15 + frac * Math.PI * 0.42;

      const wx = cx + Math.cos(angle) * radius;
      const wz = cz + Math.sin(angle) * radius * 0.55;

      const segWall = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.8, 0.8), colonnadeWallMat);
      segWall.position.set(wx, 1.9, wz);
      segWall.rotation.y = -angle + Math.PI / 2;
      segWall.castShadow = true;
      segWall.receiveShadow = true;
      group.add(segWall);
      collisionManager.addObject(segWall, 'exterior', 'Gate Colonnade Wall');

      // Tan/ochre column in front of each colonnade bay
      const colX = cx + Math.cos(angle) * (radius - 0.9);
      const colZ = cz + Math.sin(angle) * (radius - 0.9) * 0.55;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 3.5, 8), recessMat);
      col.position.set(colX, 1.75, colZ);
      col.castShadow = true;
      group.add(col);
    }

    // Landscaped green island with ornamental cycad in front of colonnade
    const island = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 0.25, 16), lawnMat);
    island.position.set(dir * 30.5, 0.12, gz + 6.8);
    group.add(island);

    const cycad = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.2, 7), palmMat);
    cycad.position.set(dir * 30.5, 0.8, gz + 6.8);
    cycad.castShadow = true;
    group.add(cycad);
  });

  // 6. Fixed Security Guards in Blue Uniform at the Main Entrance Gate
  const guardSpecs = [
    { x: -5.8, z: gz + 1.8, ry: 0.25 },
    { x: 5.8, z: gz + 1.8, ry: -0.25 },
    { x: 11.6, z: gz + 2.8, ry: 0 },
  ];
  guardSpecs.forEach(({ x, z, ry }) => {
    const guard = _createSecurityGuard();
    guard.position.set(x, 0, z);
    guard.rotation.y = ry;
    group.add(guard);
    collisionManager.addCenteredBox(x, 0.9, z, 0.7, 1.8, 0.7, 'exterior', 'Security Guard');
  });

  return group;
}

function _createSecurityGuard() {
  const guard = new THREE.Group();
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0x2b6cb0, roughness: 0.65 }); // Blue uniform shirt
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x16243b, roughness: 0.75 }); // Dark navy trousers
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9a074, roughness: 0.7 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x101c30, roughness: 0.6 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.5 });

  // Legs
  [-0.12, 0.12].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.2), pantsMat);
    leg.position.set(lx, 0.36, 0);
    leg.castShadow = true;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.08, 0.26), shoeMat);
    shoe.position.set(lx, 0.04, 0.03);
    guard.add(leg, shoe);
  });

  // Torso (blue uniform)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.64, 0.28), shirtMat);
  torso.position.y = 1.04;
  torso.castShadow = true;
  guard.add(torso);

  // Arms
  [-0.33, 0.33].forEach((ax) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.16), shirtMat);
    arm.position.set(ax, 1.04, 0);
    arm.castShadow = true;
    guard.add(arm);
  });

  // Head & Security Cap
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), skinMat);
  head.position.y = 1.54;
  head.castShadow = true;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.36), capMat);
  cap.position.set(0, 1.73, 0.02);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.14), capMat);
  visor.position.set(0, 1.67, 0.2);
  guard.add(head, cap, visor);

  return guard;
}
