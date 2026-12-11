import * as THREE from 'three';
import {
  createBrickPaverTexture,
  createGrassNormalTexture,
  createGrassTexture,
  createPlasterBumpTexture,
  createPlasterNormalTexture,
  createSignTexture,
  createWindowGlassTexture,
} from '../core/textures.js';
import { createDoubleDoorGate } from '../core/doors.js';
import { createDetailedWindowBatch } from '../core/architectureHelpers.js';
import { addInstancedForest } from '../world/realisticTrees.js';

function createCrispPlasterTexture(baseHex = '#f3f1eb', accentHex = '#e6e3da') {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 1024, 1024);

  let seed = 424242;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Subtle architectural panel seams & fine plaster mineral grain
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 2;
  for (let y = 0; y < 1024; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }
  for (let i = 0; i < 18000; i++) {
    const shade = rand() > 0.5 ? 255 : 210;
    ctx.fillStyle = `rgba(${shade},${shade},${shade},${0.03 + rand() * 0.05})`;
    ctx.fillRect(rand() * 1024, rand() * 1024, 1 + rand() * 2, 1 + rand() * 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.anisotropy = 16;
  return tex;
}

/**
 * Builds VIT Vellore's iconic hexagonal Sir M. Visvesvaraya Block (SMV)
 * beside Periyar EVR Central Library across Khorana Avenue, faithful to the
 * campus map and reference photos:
 * - Crisp off-white/cream-white 3-floor regular hexagon with 6 radial corridor spokes
 *   meeting at the central hexagonal hub & 6 inner landscaped courtyards
 * - Royal-blue sloped rooftop canopies over the rear/north wings + rooftop terrace garden
 * - Iconic cylindrical white concrete tower drum & penthouse with VIT Vellore signage
 * - Clean white two-pillar entrance portico facing King Road + curved forecourt plaza
 * - Surrounding map shops: Juice Shop, Apples Fruit Zone, Amul, Sugarcane Juice, Samsung Store
 */
export function buildSMVBlock(collisionManager) {
  const group = new THREE.Group();
  group.name = 'SMVBlockExterior';

  const sx = 162;
  const sz = -53.5;
  const wingH = 13.4; // 3 full floors (Ground, 1st, 2nd)
  const wingLen = 29.6;
  const wingD = 8.4;
  const apothem = 22.8; // Center to each flat hexagonal face (0=S, 1=SE, 2=NE, 3=N, 4=NW, 5=SW)

  const plasterTex = createCrispPlasterTexture('#f4f2ec', '#e2dfd7');
  const plasterNorm = createPlasterNormalTexture(8, 4);
  const plasterBump = createPlasterBumpTexture(8, 4);

  const whiteWallMat = new THREE.MeshStandardMaterial({
    color: 0xf5f3ee,
    map: plasterTex,
    normalMap: plasterNorm,
    normalScale: new THREE.Vector2(0.35, 0.35),
    bumpMap: plasterBump,
    bumpScale: 0.015,
    roughness: 0.72,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xdce0e6,
    normalMap: plasterNorm,
    normalScale: new THREE.Vector2(0.25, 0.25),
    roughness: 0.62,
  });
  const blueRoofMat = new THREE.MeshStandardMaterial({
    color: 0x1e5aa8,
    roughness: 0.42,
    metalness: 0.32,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x13283d,
    map: createWindowGlassTexture('#13283d'),
    roughness: 0.06,
    metalness: 0.72,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.35,
  });
  const hedgeMat = new THREE.MeshStandardMaterial({
    color: 0x3b842e,
    map: createGrassTexture(4, 2),
    normalMap: createGrassNormalTexture(4, 2),
    roughness: 0.9,
  });

  // 1. Six Hexagonal Wings + Rooftop Parapet Planters + Blue Rear Roof Canopies
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    const wx = sx + Math.sin(angle) * apothem;
    const wz = sz + Math.cos(angle) * apothem;

    const wingGroup = new THREE.Group();
    wingGroup.position.set(wx, 0, wz);
    wingGroup.rotation.y = angle;

    // Ground plinth
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(wingLen + 0.6, 0.45, wingD + 0.6),
      trimMat
    );
    plinth.position.set(0, 0.225, 0);
    wingGroup.add(plinth);

    // Main 3-floor off-white wing body
    const body = new THREE.Mesh(new THREE.BoxGeometry(wingLen, wingH, wingD), whiteWallMat);
    body.position.set(0, wingH / 2 + 0.4, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    wingGroup.add(body);

    // Rooftop parapet wall + green rooftop terrace garden strip (matching reference photo!)
    const parapet = new THREE.Mesh(
      new THREE.BoxGeometry(wingLen + 0.5, 0.9, wingD + 0.5),
      whiteWallMat
    );
    parapet.position.set(0, wingH + 0.85, 0);
    wingGroup.add(parapet);

    const roofPlanter = new THREE.Mesh(
      new THREE.BoxGeometry(wingLen - 1.2, 0.65, 1.35),
      hedgeMat
    );
    roofPlanter.position.set(0, wingH + 1.15, wingD / 2 - 0.85);
    wingGroup.add(roofPlanter);

    // Rooftop shrubs along the terrace garden
    for (let sxOff = -11; sxOff <= 11; sxOff += 5.5) {
      const shrub = new THREE.Mesh(new THREE.SphereGeometry(0.68, 8, 6), hedgeMat);
      shrub.scale.set(1.1, 0.85, 1.1);
      shrub.position.set(sxOff, wingH + 1.55, wingD / 2 - 0.85);
      wingGroup.add(shrub);
    }

    // Iconic Royal-Blue Sloped Roof Canopy over the North/NW/NE rear wings (i = 2, 3, 4)
    if (i === 2 || i === 3 || i === 4) {
      const blueCanopy = new THREE.Mesh(
        new THREE.BoxGeometry(wingLen - 0.4, 1.15, wingD + 0.8),
        blueRoofMat
      );
      blueCanopy.position.set(0, wingH + 1.45, -0.35);
      blueCanopy.rotation.x = -0.14;
      blueCanopy.castShadow = true;
      wingGroup.add(blueCanopy);
    }

    // 3 Floors of 3D Recessed Architectural Windows with Horizontal Ledges & Structural Piers
    const wingWins = [];
    for (let fl = 0; fl < 3; fl++) {
      const fy = 2.4 + fl * 4.1;
      // Continuous horizontal slab band & sill
      const ledge = new THREE.Mesh(
        new THREE.BoxGeometry(wingLen + 0.35, 0.28, wingD + 0.45),
        trimMat
      );
      ledge.position.set(0, fy - 1.2, 0);
      wingGroup.add(ledge);

      for (let c = -3; c <= 3; c++) {
        // Leave ground-floor entrance opening on South wing (i === 0)
        if (i === 0 && fl === 0 && Math.abs(c) <= 1) continue;
        // Exterior-facing windows
        wingWins.push({ x: c * 3.5, y: fy, z: wingD / 2 + 0.02, ry: 0, w: 2.3, h: 1.95 });
        // Courtyard-facing windows
        wingWins.push({ x: c * 3.5, y: fy, z: -wingD / 2 - 0.02, ry: Math.PI, w: 2.15, h: 1.8 });
      }
    }
    createDetailedWindowBatch(wingGroup, wingWins, 0xdce0e6);

    // Vertical Structural Piers between bays
    for (let p = -4; p <= 4; p++) {
      const pilaster = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, wingH + 0.4, wingD + 0.48),
        whiteWallMat
      );
      pilaster.position.set(p * 3.5 - 1.75, wingH / 2 + 0.4, 0);
      wingGroup.add(pilaster);
    }

    group.add(wingGroup);

    // Segmented AABB colliders along each wing
    for (let s = 0; s < 5; s++) {
      const lx = -11.8 + s * 5.9;
      const cx = wx + Math.cos(angle) * lx;
      const cz = wz - Math.sin(angle) * lx;
      collisionManager.addCenteredBox(cx, wingH / 2, cz, 6.2, wingH, wingD + 0.4, 'exterior', 'SMV Hex Wing');
    }
  }

  // 2. Central Hexagonal Hub + 6 Radial Corridor Spokes (visible from above & matching the map!)
  const hubRadius = 7.2;
  const hubCore = new THREE.Mesh(
    new THREE.CylinderGeometry(hubRadius, hubRadius, wingH + 0.4, 6),
    whiteWallMat
  );
  hubCore.position.set(sx, (wingH + 0.4) / 2, sz);
  hubCore.castShadow = true;
  hubCore.receiveShadow = true;
  group.add(hubCore);

  // Royal-Blue Hexagonal Center Skylight Roof
  const hubBlueRoof = new THREE.Mesh(
    new THREE.ConeGeometry(hubRadius + 0.8, 2.2, 6),
    blueRoofMat
  );
  hubBlueRoof.position.set(sx, wingH + 1.5, sz);
  group.add(hubBlueRoof);

  // 6 Radial Spokes from Center Hub to the 6 Hexagon Corners (Vertices at angles 30°, 90°, 150°, 210°, 270°, 330°)
  for (let i = 0; i < 6; i++) {
    const spokeAngle = (i * Math.PI) / 3 + Math.PI / 6;
    const spokeLen = 19.5;
    const midR = 12.6;
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(4.0, wingH - 0.4, spokeLen),
      whiteWallMat
    );
    spoke.position.set(sx + Math.sin(spokeAngle) * midR, (wingH - 0.4) / 2, sz + Math.cos(spokeAngle) * midR);
    spoke.rotation.y = spokeAngle;
    spoke.castShadow = true;
    spoke.receiveShadow = true;

    const spokeRoof = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.5, spokeLen),
      trimMat
    );
    spokeRoof.position.set(sx + Math.sin(spokeAngle) * midR, wingH + 0.1, sz + Math.cos(spokeAngle) * midR);
    spokeRoof.rotation.y = spokeAngle;
    group.add(spoke, spokeRoof);
  }

  // 6 Inner Courtyard Green Lawns inside the Hexagon (between the 6 radial spokes)
  const innerLawnMat = new THREE.MeshStandardMaterial({
    map: createGrassTexture(8, 8),
    color: 0x4ca338,
    roughness: 0.9,
  });
  const innerHexFloor = new THREE.Mesh(new THREE.CircleGeometry(21.2, 6), innerLawnMat);
  innerHexFloor.rotation.x = -Math.PI / 2;
  innerHexFloor.rotation.z = Math.PI / 6;
  innerHexFloor.position.set(sx, 0.03, sz);
  group.add(innerHexFloor);

  // 3. Iconic Rooftop Cylindrical White Tower Drum, Penthouse & "VIT" Signage (from Photo 2!)
  const towerDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.2, 6.2, 20),
    whiteWallMat
  );
  towerDrum.position.set(sx + 5, wingH + 3.5, sz - 5);
  towerDrum.castShadow = true;
  const drumBand = new THREE.Mesh(
    new THREE.CylinderGeometry(3.35, 3.35, 0.35, 20),
    trimMat
  );
  drumBand.position.set(sx + 5, wingH + 5.6, sz - 5);

  const penthouse = new THREE.Mesh(
    new THREE.BoxGeometry(7.8, 4.6, 5.6),
    whiteWallMat
  );
  penthouse.position.set(sx + 10, wingH + 2.7, sz + 9);
  penthouse.castShadow = true;

  const vitRoofSign = new THREE.Mesh(
    new THREE.PlaneGeometry(13.5, 1.7),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['VIT', 'VELLORE INSTITUTE OF TECHNOLOGY'], {
        width: 1024,
        height: 160,
        bgColor: '#f5f3ee',
        textColor: '#1e3a5f',
        font: 'bold 46px Georgia, serif',
      }),
    })
  );
  vitRoofSign.position.set(sx + 3.5, wingH + 2.3, sz + apothem + wingD / 2 + 0.15);
  group.add(towerDrum, drumBand, penthouse, vitRoofSign);

  // 4. Clean White Two-Pillar South Entrance Portico (set cleanly North of King Road!)
  const portZ = sz + apothem + wingD / 2; // -53.5 + 22.8 + 4.2 = -26.5 (King Road north edge is at z = -17)
  const porticoCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(12.2, 1.05, 4.8),
    whiteWallMat
  );
  porticoCanopy.position.set(sx, 5.1, portZ + 2.4);
  porticoCanopy.castShadow = true;
  porticoCanopy.receiveShadow = true;
  group.add(porticoCanopy);

  const porticoFascia = new THREE.Mesh(
    new THREE.BoxGeometry(12.4, 0.24, 5.0),
    trimMat
  );
  porticoFascia.position.set(sx, 5.7, portZ + 2.4);
  group.add(porticoFascia);

  // Two tall square white portico pillars
  [-5.2, 5.2].forEach((dx) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.9, 5.1, 0.9), whiteWallMat);
    pier.position.set(sx + dx, 2.55, portZ + 4.3);
    pier.castShadow = true;
    group.add(pier);
    collisionManager.addObject(pier, 'exterior', 'SMV Portico Pier');
  });

  const signTex = createSignTexture('Sir. M. VISVESVARAYA BLOCK (SMV)', {
    width: 1024,
    height: 112,
    bgColor: '#f5f3ee',
    textColor: '#1e293b',
    font: 'bold 42px Georgia, serif',
  });
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(11.0, 0.95),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  sign.position.set(sx, 5.1, portZ + 4.86);
  group.add(sign);

  // Framed Glass Entrance Double Doors + Steps + Paved Plaza stopping cleanly at King Road edge (z = -17)
  const doorGate = createDoubleDoorGate({ width: 5.8, height: 3.8, style: 'glass-brass' });
  doorGate.position.set(sx, 0.4, portZ + 0.2);
  group.add(doorGate);

  const stepMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.72 });
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.16, 0.5), stepMat);
    step.position.set(sx, 0.08 + s * 0.14, portZ + 2.5 - s * 0.46);
    group.add(step);
  }

  const entryPath = new THREE.Mesh(
    new THREE.PlaneGeometry(10.0, 6.2),
    new THREE.MeshStandardMaterial({
      map: createBrickPaverTexture(4, 3),
      roughness: 0.84,
    })
  );
  entryPath.rotation.x = -Math.PI / 2;
  entryPath.position.set(sx, 0.02, portZ + 6.1); // Spans z: -23.5 .. -17.3 (stops cleanly north of King Road!)
  group.add(entryPath);

  // Blue VIT Department Plaque beside walkway
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 2.2, 0.2),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['SMV BLOCK', 'THE HEXAGON'], {
        width: 256,
        height: 320,
        bgColor: '#1d4ed8',
        textColor: '#ffffff',
        font: 'bold 30px sans-serif',
      }),
    })
  );
  plaque.position.set(sx - 6.0, 1.1, portZ + 4.8);
  group.add(plaque);

  // Glowing Entrance Ring
  const pad = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.5, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(sx, 0.04, portZ + 3.4);
  group.add(pad);

  // Surrounding Landscaped Trees around SMV Perimeter (staying off roads)
  addInstancedForest(
    group,
    collisionManager,
    [
      { x: sx - 29, z: sz + 18, scale: 1.0 },
      { x: sx - 30, z: sz - 12, scale: 0.95 },
      { x: sx + 28, z: sz + 16, scale: 1.0 },
      { x: sx + 30, z: sz - 18, scale: 0.95 },
      { x: sx - 14, z: sz + 29, scale: 0.9 },
      { x: sx + 14, z: sz + 29, scale: 0.95 },
    ],
    {
      addCollider: true,
      label: 'SMV Perimeter Tree',
    }
  );

  // 5. Map Shops around SMV Block (Juice Shop, Apples Fruit Zone, Amul, Sugarcane Juice, Samsung Store)
  const shopLandmarks = _buildSMVShops(group, collisionManager);

  const entranceTrigger = {
    id: 'smv-entrance',
    position: new THREE.Vector3(sx, 0, portZ + 3.4),
    radius: 3.2,
    label: 'Enter Sir M. Visvesvaraya Block (SMV Hexagon)',
    action: 'enter-interior',
    targetInterior: 'smvBlock',
    returnSpawn: new THREE.Vector3(sx, 0, portZ + 6.4),
  };

  return {
    group,
    entranceTrigger,
    exteriorSpawn: new THREE.Vector3(sx, 0, portZ + 6.4),
    shopLandmarks,
    landmark: {
      name: 'SMV Block',
      x: sx,
      z: sz,
      w: 58,
      d: 54,
      color: '#e8e4da',
      isHex: true,
    },
  };
}

function _buildSMVShops(group, collisionManager) {
  const shops = [
    {
      name: 'Juice Shop',
      x: 132.5,
      z: -56,
      ry: -Math.PI / 2,
      w: 4.8,
      d: 3.8,
      wallColor: 0xfef3c7,
      awningColor: 0x9333ea,
      signBg: '#7e22ce',
      signFg: '#ffffff',
      signText: ['JUICE', 'SHOP'],
      accentType: 'fruits',
      vendorShirt: 0x9333ea,
    },
    {
      name: 'Apples Fruit Zone',
      x: 134,
      z: -76,
      ry: 0,
      w: 5.2,
      d: 4.2,
      wallColor: 0xf4efe6,
      awningColor: 0x16a34a,
      signBg: '#15803d',
      signFg: '#fef08a',
      signText: ['APPLES', 'FRUIT ZONE'],
      accentType: 'fruits',
      vendorShirt: 0x16a34a,
    },
    {
      name: 'Amul',
      x: 193.5,
      z: -66.0,
      ry: (Math.PI * 2) / 3,
      w: 5.0,
      d: 4.0,
      wallColor: 0xf8fafc,
      awningColor: 0xdc2626,
      signBg: '#dc2626',
      signFg: '#ffffff',
      signText: ['AMUL', 'ICE CREAM'],
      accentType: 'icecream',
      vendorShirt: 0xdc2626,
    },
    {
      name: 'Sugarcane Juice',
      x: 195.5,
      z: -53.0,
      ry: Math.PI / 2,
      w: 4.6,
      d: 3.8,
      wallColor: 0xf0fdf4,
      awningColor: 0x15803d,
      signBg: '#166534',
      signFg: '#fef08a',
      signText: ['SUGARCANE', 'JUICE'],
      accentType: 'fruits',
      vendorShirt: 0x15803d,
    },
    {
      name: 'Samsung',
      x: 190.5,
      z: -39.0,
      ry: Math.PI / 3,
      w: 5.0,
      d: 3.8,
      wallColor: 0xe2e8f0,
      awningColor: 0x1d4ed8,
      signBg: '#1428a0',
      signFg: '#ffffff',
      signText: ['SAMSUNG', 'CAMPUS STORE'],
      accentType: 'tech',
      vendorShirt: 0x1d4ed8,
    },
  ];

  const landmarks = [];

  shops.forEach((s) => {
    const shop = new THREE.Group();
    shop.position.set(s.x, 0, s.z);
    shop.rotation.y = s.ry;

    const wallMat = new THREE.MeshStandardMaterial({ color: s.wallColor, roughness: 0.75 });
    const backW = new THREE.Mesh(new THREE.BoxGeometry(s.w, 3.2, 0.22), wallMat);
    backW.position.set(0, 1.6, -s.d / 2 + 0.11);
    const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.2, s.d), wallMat);
    leftW.position.set(-s.w / 2 + 0.11, 1.6, 0);
    const rightW = leftW.clone();
    rightW.position.x = s.w / 2 - 0.11;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(s.w, 0.25, s.d), wallMat);
    roof.position.set(0, 3.08, 0);
    const lowerFront = new THREE.Mesh(new THREE.BoxGeometry(s.w, 1.05, 0.22), wallMat);
    lowerFront.position.set(0, 0.525, s.d / 2 - 0.11);
    const upperFront = new THREE.Mesh(new THREE.BoxGeometry(s.w, 0.65, 0.22), wallMat);
    upperFront.position.set(0, 2.88, s.d / 2 - 0.11);
    shop.add(backW, leftW, rightW, roof, lowerFront, upperFront);

    const interiorBg = new THREE.Mesh(
      new THREE.PlaneGeometry(s.w - 0.5, 2.6),
      new THREE.MeshBasicMaterial({ color: 0xfef3c7 })
    );
    interiorBg.position.set(0, 1.6, -s.d / 2 + 0.24);
    shop.add(interiorBg);

    const vendor = _createShopkeeper(s.vendorShirt || 0x16a34a);
    vendor.position.set(0, 0, s.d / 2 - 1.15);
    shop.add(vendor);

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(s.w + 0.4, 0.25, 1.4),
      new THREE.MeshStandardMaterial({ color: s.awningColor, roughness: 0.6 })
    );
    awning.position.set(0, 2.75, s.d / 2 + 0.55);
    awning.rotation.x = 0.2;
    awning.castShadow = true;
    shop.add(awning);

    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(s.w - 0.6, 0.14, 0.65),
      new THREE.MeshStandardMaterial({ color: 0x9c6234, roughness: 0.65 })
    );
    counter.position.set(0, 1.08, s.d / 2 + 0.15);
    shop.add(counter);

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(s.w - 0.4, 0.95),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(s.signText, {
          width: 320,
          height: 112,
          bgColor: s.signBg,
          textColor: s.signFg,
          font: 'bold 34px sans-serif',
        }),
      })
    );
    sign.position.set(0, 3.55, s.d / 2 + 0.05);
    shop.add(sign);

    if (s.accentType === 'fruits') {
      [0xef4444, 0xf97316, 0xfacc15].forEach((col, idx) => {
        const crate = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, 0.45, 0.7),
          new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 })
        );
        crate.position.set(-1.3 + idx * 1.3, 0.225, s.d / 2 + 0.55);
        shop.add(crate);
      });
    } else if (s.accentType === 'icecream') {
      const freezer = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.9, 0.8),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
      );
      freezer.position.set(0, 0.45, s.d / 2 + 0.55);
      shop.add(freezer);
    } else {
      const displayTV = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 0.75, 0.1),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      displayTV.position.set(1.4, 1.55, s.d / 2 + 0.15);
      shop.add(displayTV);
    }

    group.add(shop);
    collisionManager.addCenteredBox(s.x, 1.6, s.z, s.w + 0.4, 3.2, s.d + 0.4, 'exterior', s.name);
    landmarks.push({ name: s.name, x: s.x, z: s.z, w: 6, d: 5, color: s.signBg });
  });

  return landmarks;
}

function _createShopkeeper(shirtColor) {
  const npc = new THREE.Group();
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.65 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9a074, roughness: 0.7 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.75 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });

  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.24), pantsMat);
  legs.position.y = 0.36;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.64, 0.28), shirtMat);
  torso.position.y = 1.04;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), skinMat);
  head.position.y = 1.54;
  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.34), hairMat);
  hair.position.y = 1.68;

  [-0.32, 0.32].forEach((ax) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 0.16), skinMat);
    arm.position.set(ax, 1.06, 0.14);
    arm.rotation.x = -0.55;
    npc.add(arm);
  });

  npc.add(legs, torso, head, hair);
  return npc;
}
