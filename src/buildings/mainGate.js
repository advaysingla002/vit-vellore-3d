import * as THREE from 'three';
import { createGraniteTexture, createSignTexture } from '../core/textures.js';
import { createMaleSecurityGuard } from '../core/securityGuards.js';
import { addInstancedForest } from '../world/realisticTrees.js';

function createVITMonumentTopTexture(isTamil = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');

  // Light granite background
  ctx.fillStyle = '#d4d8dc';
  ctx.fillRect(0, 0, 512, 384);
  for (let i = 0; i < 1600; i++) {
    const v = 192 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${v}, ${v + 1}, ${v + 3})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 384, 2, 2);
  }

  // Circular VIT Emblem
  const cx = 256;
  const cy = 96;
  ctx.strokeStyle = '#262b31';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#262b31';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('VIT', cx, cy);

  ctx.fillStyle = '#22262b';
  if (isTamil) {
    ctx.font = 'bold 46px sans-serif';
    ctx.fillText('விஐடி', cx, 214);
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('பல்கலைக்கழகம்', cx, 276);
  } else {
    ctx.font = 'bold 76px Georgia, serif';
    ctx.fillText('VIT', cx, 224);
    ctx.font = 'bold 40px Georgia, serif';
    ctx.fillText('UNIVERSITY', cx, 290);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWelcomeArchTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');

  // Rich magenta-purple gradient matching the VIT entrance arch banner
  const grad = ctx.createLinearGradient(0, 0, 1024, 0);
  grad.addColorStop(0, '#6b1457');
  grad.addColorStop(0.5, '#8e1b6c');
  grad.addColorStop(1, '#58124b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 192);

  // Subtle decorative gold border lines
  ctx.strokeStyle = '#f5d061';
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 10, 1004, 172);

  // Left & right VIT badges
  [92, 932].forEach((bx) => {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(bx, 96, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b1457';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('VIT', bx, 96);
  });

  // Main Arch Text
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('VELLORE INSTITUTE OF TECHNOLOGY', 512, 66);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText('WELCOME TO VIT VELLORE', 512, 126);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createIndianFlagTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#ff9933';
  ctx.fillRect(0, 0, 256, 53);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 53, 256, 54);
  ctx.fillStyle = '#138808';
  ctx.fillRect(0, 107, 256, 53);

  ctx.strokeStyle = '#000080';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(128, 80, 18, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the iconic VIT Vellore Main Gate matching the real campus entrance:
 * - Twin tall hollow-top granite gate towers with guard-house bases
 * - Open multi-lane vehicle & pedestrian entrance with VIT Welcome Arch
 * - Two-tier VIT University Monument Pylon (English & Tamil faces) with square cutout
 * - Sloped security shelter, Indian National Flag, silver pedestrian railings, & palms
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

  // 0. Wide Concrete Entry Apron connecting outside road (z=52) through the gate
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(46, 0.06, 13),
    new THREE.MeshStandardMaterial({ color: 0xc2bcb2, roughness: 0.88 })
  );
  apron.position.set(0, 0.025, gz + 2.5);
  apron.receiveShadow = true;
  group.add(apron);

  // 1. Twin Gate Towers with Guard-House Bases & Hollow 4-Sided Top Cutouts
  [-8.5, 8.5].forEach((tx, idx) => {
    const tower = new THREE.Group();
    tower.position.set(tx, 0, gz);

    // Guard-house base
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.8, 4.4), stoneMat);
    base.position.y = 1.9;
    base.castShadow = true;
    base.receiveShadow = true;
    tower.add(base);

    // Guard-house window (ochre frame + glass) on front & inner faces
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.7, 0.2), ochreMat);
    winFrame.position.set(0, 1.85, 2.16);
    const winGlass = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.45, 0.24), glassMat);
    winGlass.position.set(0, 1.85, 2.17);
    tower.add(winFrame, winGlass);

    // Inner doorway facing the road
    const innerDir = idx === 0 ? 1 : -1;
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 2.3, 1.25),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
    );
    door.position.set(innerDir * 2.16, 1.15, 0);
    tower.add(door);

    // Tall slender middle shaft
    const midShaft = new THREE.Mesh(new THREE.BoxGeometry(2.7, 6.0, 2.7), stoneMat);
    midShaft.position.y = 6.8;
    midShaft.castShadow = true;
    tower.add(midShaft);

    // Hollow Top Cutout Section (4 corner pillars + ochre inner sill/lintel + roof cap)
    const cutoutBottomY = 9.8;
    const cutoutH = 2.6;
    const pillarOffsets = [
      [-1.0, -1.0],
      [1.0, -1.0],
      [-1.0, 1.0],
      [1.0, 1.0],
    ];
    pillarOffsets.forEach(([px, pz]) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.7, cutoutH, 0.7), stoneMat);
      col.position.set(px, cutoutBottomY + cutoutH / 2, pz);
      col.castShadow = true;
      tower.add(col);
    });

    // Ochre inner reveal on bottom & top of cutout
    const sill = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.14, 2.65), ochreMat);
    sill.position.y = cutoutBottomY + 0.07;
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.14, 2.65), ochreMat);
    lintel.position.y = cutoutBottomY + cutoutH - 0.07;
    tower.add(sill, lintel);

    // Top roof cap
    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.9, 2.85), stoneMat);
    cap.position.y = cutoutBottomY + cutoutH + 0.45;
    cap.castShadow = true;
    tower.add(cap);

    // Short granite wing wall extending outward
    const wingDir = idx === 0 ? -1 : 1;
    const wingWall = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.4, 0.65), stoneMat);
    wingWall.position.set(wingDir * 3.6, 1.2, 0);
    wingWall.castShadow = true;
    tower.add(wingWall);

    group.add(tower);
    collisionManager.addCenteredBox(tx, 1.9, gz, 4.4, 3.8, 4.4, 'exterior', 'Main Gate Tower');
    collisionManager.addCenteredBox(tx + wingDir * 3.6, 1.2, gz, 2.8, 2.4, 0.65, 'exterior', 'Gate Wing Wall');
  });

  // 2. VIT Welcome Arch Banner spanning between the two Gate Towers (open roadway underneath)
  const archTex = createWelcomeArchTexture();
  const archBody = new THREE.Mesh(
    new THREE.BoxGeometry(12.6, 1.65, 0.45),
    new THREE.MeshStandardMaterial({ color: 0x6b1457, roughness: 0.55 })
  );
  archBody.position.set(0, 4.65, gz);
  archBody.castShadow = true;
  group.add(archBody);

  [0.24, -0.24].forEach((zOff, i) => {
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(12.4, 1.55),
      new THREE.MeshBasicMaterial({ map: archTex })
    );
    face.position.set(0, 4.65, gz + zOff);
    if (i === 1) face.rotation.y = Math.PI;
    group.add(face);
  });

  // Side arch pilasters hugging the inner faces of the twin towers
  const pilasterMat = new THREE.MeshStandardMaterial({ color: 0x58124b, roughness: 0.6 });
  [-6.1, 6.1].forEach((ax) => {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.85, 0.55), pilasterMat);
    pil.position.set(ax, 1.92, gz);
    group.add(pil);
  });

  // Orange traffic cones along center lane divider (passable look, small footprint)
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 });
  const coneBaseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  for (const cz of [gz + 1.2, gz + 3.2]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.65, 10), coneMat);
    cone.position.set(0, 0.36, cz);
    const cBase = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.07, 0.45), coneBaseMat);
    cBase.position.set(0, 0.06, cz);
    group.add(cone, cBase);
  }

  // 3. Iconic Two-Tier VIT University Monument Pylon (Right Side, angled slightly toward approach)
  const px = 16.8;
  const pz = gz + 3.0;
  const pylonGroup = new THREE.Group();
  pylonGroup.position.set(px, 0, pz);
  pylonGroup.rotation.y = -0.32;

  // Lower wide granite plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(8.2, 5.0, 2.2), stoneMat);
  plinth.position.y = 2.5;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  pylonGroup.add(plinth);

  const plinthSignEn = createSignTexture(
    ['VELLORE', 'INSTITUTE', 'OF', 'TECHNOLOGY'],
    {
      width: 512,
      height: 320,
      bgColor: '#d4d8dc',
      textColor: '#22262b',
      font: 'bold 46px Georgia, serif',
    }
  );
  const plinthSignTa = createSignTexture(
    ['வேலூர்', 'தொழில்நுட்பப்', 'பல்கலைக்கழகம்'],
    {
      width: 512,
      height: 320,
      bgColor: '#d4d8dc',
      textColor: '#22262b',
      font: 'bold 34px sans-serif',
    }
  );
  [
    { zOff: 1.12, tex: plinthSignEn, rotY: 0 },
    { zOff: -1.12, tex: plinthSignTa, rotY: Math.PI },
  ].forEach(({ zOff, tex, rotY }) => {
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 4.3),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    sign.position.set(0, 2.5, zOff);
    sign.rotation.y = rotY;
    pylonGroup.add(sign);
  });

  // Upper slab (middle section with VIT emblem + VIT UNIVERSITY / Tamil)
  const upperBody = new THREE.Mesh(new THREE.BoxGeometry(5.6, 4.8, 1.6), stoneMat);
  upperBody.position.y = 7.4;
  upperBody.castShadow = true;
  pylonGroup.add(upperBody);

  const topSignEn = createVITMonumentTopTexture(false);
  const topSignTa = createVITMonumentTopTexture(true);
  [
    { zOff: 0.82, tex: topSignEn, rotY: 0 },
    { zOff: -0.82, tex: topSignTa, rotY: Math.PI },
  ].forEach(({ zOff, tex, rotY }) => {
    const topSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 4.3),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    topSign.position.set(0, 7.4, zOff);
    topSign.rotation.y = rotY;
    pylonGroup.add(topSign);
  });

  // Top Square Open Cutout Section (left pier, right pier, top lintel + ochre inner trim)
  const sqBaseY = 9.8;
  const sqH = 2.1;
  [-1.95, 1.95].forEach((sx) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.7, sqH, 1.6), stoneMat);
    pier.position.set(sx, sqBaseY + sqH / 2, 0);
    pier.castShadow = true;
    pylonGroup.add(pier);
  });
  const topLintel = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.4, 1.6), stoneMat);
  topLintel.position.set(0, sqBaseY + sqH + 0.7, 0);
  topLintel.castShadow = true;
  pylonGroup.add(topLintel);

  const sqTrimBottom = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 1.62), ochreMat);
  sqTrimBottom.position.set(0, sqBaseY + 0.07, 0);
  const sqTrimTop = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 1.62), ochreMat);
  sqTrimTop.position.set(0, sqBaseY + sqH - 0.07, 0);
  const sqTrimL = new THREE.Mesh(new THREE.BoxGeometry(0.14, sqH, 1.62), ochreMat);
  sqTrimL.position.set(-1.05, sqBaseY + sqH / 2, 0);
  const sqTrimR = new THREE.Mesh(new THREE.BoxGeometry(0.14, sqH, 1.62), ochreMat);
  sqTrimR.position.set(1.05, sqBaseY + sqH / 2, 0);
  pylonGroup.add(sqTrimBottom, sqTrimTop, sqTrimL, sqTrimR);

  // Landscaped granite-curbed flowerbed wrapping the monument base
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.7 });
  const shrubMat = new THREE.MeshStandardMaterial({ color: 0x3b7a2a, roughness: 0.88 });
  const yellowFlowerMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.65 });
  const curb = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.35, 3.8), curbMat);
  curb.position.set(0, 0.17, 0.3);
  pylonGroup.add(curb);
  for (let bx = -3.8; bx <= 3.8; bx += 0.95) {
    const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), shrubMat);
    shrub.position.set(bx, 0.55, 1.55);
    shrub.scale.y = 0.75;
    pylonGroup.add(shrub);
    if (Math.round(bx * 2) % 2 === 0) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), yellowFlowerMat);
      fl.position.set(bx, 0.82, 1.65);
      pylonGroup.add(fl);
    }
  }

  group.add(pylonGroup);
  collisionManager.addCenteredBox(px, 2.5, pz, 8.4, 5.0, 3.2, 'exterior', 'VIT Monument Pylon');

  // Sloped-roof security/pedestrian shelter canopy between Right Tower and Monument Pylon
  const shelterCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.14, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x385778, roughness: 0.55 })
  );
  shelterCanopy.position.set(12.3, 2.45, gz + 2.2);
  shelterCanopy.rotation.x = 0.16;
  shelterCanopy.castShadow = true;
  group.add(shelterCanopy);
  [[10.9, gz + 1.4], [13.7, gz + 1.4], [10.9, gz + 3.0], [13.7, gz + 3.0]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6),
      new THREE.MeshStandardMaterial({ color: 0x4b5563 })
    );
    leg.position.set(lx, 1.2, lz);
    group.add(leg);
  });

  // 4. Tall Indian National Flagpole beside the Monument Pylon
  const poleX = 22.0;
  const poleZ = gz + 0.5;
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.11, 13.5, 10),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.25 })
  );
  pole.position.set(poleX, 6.75, poleZ);
  const finial = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.8, roughness: 0.2 })
  );
  finial.position.set(poleX, 13.6, poleZ);
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 1.9),
    new THREE.MeshStandardMaterial({ map: createIndianFlagTexture(), side: THREE.DoubleSide, roughness: 0.7 })
  );
  flag.position.set(poleX + 1.5, 12.2, poleZ);
  group.add(pole, finial, flag);

  // 5. Silver Stainless-Steel Pedestrian Railings & Lush Flanking Palms/Trees
  const railMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75, roughness: 0.28 });
  const addSteelRailing = (xStart, xEnd, zPos) => {
    const len = Math.abs(xEnd - xStart);
    const cx = (xStart + xEnd) / 2;
    for (const ry of [0.55, 0.98]) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, len, 8), railMat);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(cx, ry, zPos);
      group.add(bar);
    }
    const posts = Math.max(2, Math.floor(len / 2.2) + 1);
    for (let i = 0; i < posts; i++) {
      const pxPos = xStart + (i / (posts - 1)) * (xEnd - xStart);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.05, 8), railMat);
      post.position.set(pxPos, 0.52, zPos);
      group.add(post);
    }
    collisionManager.addCenteredBox(cx, 0.6, zPos, len, 1.2, 0.3, 'exterior', 'Gate Pedestrian Railing');
  };

  addSteelRailing(-26, -12.5, gz + 2.2);
  addSteelRailing(22.5, 36, gz + 2.2);

  // Lush organic branching trees & arched palms framing the Main Gate
  const gateTreeSpots = [
    [-16, gz - 1.5, true], [-20, gz - 0.5, false], [-25, gz - 2.0, true], [-29, gz + 0.5, false],
    [22, gz - 2.2, true], [25.5, gz - 1.0, false], [29, gz - 2.0, true], [33, gz + 0.5, false],
  ].map(([tx, tz, isPalm], idx) => ({
    x: tx,
    z: tz,
    scale: isPalm ? 0.95 : 1.02,
    type: isPalm ? 'palm' : idx % 2 === 0 ? 'oak' : 'elm',
    barkKey: 'brown',
    foliageKey: isPalm ? 'palm' : 'lush',
    rotY: idx * 1.05,
  }));
  addInstancedForest(group, collisionManager, gateTreeSpots, { addCollider: true, label: 'Main Gate Tree' });

  // 6. Security Guards in Blue Uniform at the Main Entrance Gate
  const guardSpecs = [
    { x: -5.4, z: gz + 1.6, ry: 0.2 },
    { x: 5.4, z: gz + 1.6, ry: -0.2 },
    { x: 11.4, z: gz + 2.6, ry: 0 },
  ];
  guardSpecs.forEach(({ x, z, ry }) => {
    const guard = createMaleSecurityGuard();
    guard.position.set(x, 0, z);
    guard.rotation.y = ry;
    group.add(guard);
    collisionManager.addCenteredBox(x, 0.9, z, 0.7, 1.8, 0.7, 'exterior', 'Security Guard');
  });

  return group;
}
