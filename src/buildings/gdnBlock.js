import * as THREE from 'three';
import { createSignTexture } from '../core/textures.js';
import { createDoubleDoorGate } from '../core/doors.js';
import { createCollegeStudent } from '../core/realisticCharacters.js';
import { createDetailedWindowBatch } from '../core/architectureHelpers.js';

/**
 * Builds G.D. Naidu Block (with Ganga Xerox, NSS Office, Little Shop) and the
 * interconnected VIT Health Centre (Hospital) behind CDMM Building, West of Chandra Avenue.
 */
export function buildGDNAndHospital(collisionManager) {
  const group = new THREE.Group();
  group.name = 'GDNaiduAndHealthCentre';

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xeae2ce, roughness: 0.78 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xd4c3a4, roughness: 0.72 });
  const hospMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f9, roughness: 0.7 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x1a2733,
    roughness: 0.18,
    metalness: 0.65,
  });

  // 1. G.D. Naidu Block Multi-Wing Exterior (x: -120..-70, z: -110..-58)
  const gdnH = 12.6; // 3 floors
  const wings = [
    // East wing facing Chandra Avenue
    { x: -74, z: -84, w: 9, d: 48 },
    // West wing (clear of separate VIT Health Centre to the South)
    { x: -116, z: -91, w: 9, d: 36 },
    // North wing
    { x: -95, z: -107, w: 50, d: 9 },
    // South wing (East half)
    { x: -88, z: -61, w: 32, d: 9 },
    // Central spine
    { x: -95, z: -84, w: 34, d: 8 },
  ];

  wings.forEach((wg) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(wg.w, gdnH, wg.d), wallMat);
    mesh.position.set(wg.x, gdnH / 2, wg.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    collisionManager.addObject(mesh, 'exterior', 'G.D. Naidu Block');
  });

  // Architectural Cornice Bands, Pilasters & Windows on ALL outer sides of G.D. Naidu Block (East, West, North, South)
  const corniceCoords = [4.2, 8.4, 12.5];
  corniceCoords.forEach((cy) => {
    // North, West, South, East cornice trim
    const cN = new THREE.Mesh(new THREE.BoxGeometry(50.4, 0.28, 9.4), trimMat);
    cN.position.set(-95, cy, -107);
    const cW = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.28, 36.4), trimMat);
    cW.position.set(-116, cy, -91);
    const cE = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.28, 48.4), trimMat);
    cE.position.set(-74, cy, -84);
    const cS = new THREE.Mesh(new THREE.BoxGeometry(32.4, 0.28, 9.4), trimMat);
    cS.position.set(-88, cy, -61);
    group.add(cN, cW, cE, cS);
  });

  const gdnWins = [];
  // East Wing windows & pilasters
  for (let fl = 0; fl < 3; fl++) {
    const fy = 2.2 + fl * 3.8;
    for (let wz = -104; wz <= -64; wz += 4.5) {
      if (fl === 0 && Math.abs(wz + 84) < 5) continue;
      gdnWins.push({ x: -69.49, y: fy, z: wz, ry: Math.PI / 2, w: 2.2, h: 1.75 });
    }
  }

  // West Wing outer windows & pilasters (x = -120.55)
  for (let wz = -106; wz <= -76; wz += 5.0) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.35, gdnH, 0.55), trimMat);
    pil.position.set(-120.55, gdnH / 2, wz - 2.5);
    group.add(pil);
    for (let fl = 0; fl < 3; fl++) {
      const fy = 2.2 + fl * 3.8;
      gdnWins.push({ x: -120.51, y: fy, z: wz, ry: -Math.PI / 2, w: 2.4, h: 1.75 });
    }
  }

  // North Wing outer windows & pilasters (z = -111.55)
  for (let wx = -116; wx <= -74; wx += 5.2) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.55, gdnH, 0.35), trimMat);
    pil.position.set(wx - 2.6, gdnH / 2, -111.55);
    group.add(pil);
    for (let fl = 0; fl < 3; fl++) {
      const fy = 2.2 + fl * 3.8;
      gdnWins.push({ x: wx, y: fy, z: -111.51, ry: Math.PI, w: 2.5, h: 1.75 });
    }
  }

  // South Wing outer windows & pilasters (z = -56.45)
  for (let wx = -101; wx <= -73; wx += 5.5) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.55, gdnH, 0.35), trimMat);
    pil.position.set(wx - 2.5, gdnH / 2, -56.45);
    group.add(pil);
    for (let fl = 0; fl < 3; fl++) {
      const fy = 2.2 + fl * 3.8;
      gdnWins.push({ x: wx, y: fy, z: -56.49, ry: 0, w: 2.5, h: 1.75 });
    }
  }
  createDetailedWindowBatch(group, gdnWins, 0xd4c3a4);
  void glassMat;

  // Potted Flowering Plants around G.D. Naidu Block outer walls (shared geometries & materials)
  const potMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.85 });
  const flowerMats = [0xef4444, 0xfacc15, 0xec4899, 0xf97316, 0xa855f7].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 })
  );
  const potGeo = new THREE.CylinderGeometry(0.32, 0.24, 0.45, 7);
  const bushGeo = new THREE.DodecahedronGeometry(0.42, 0);
  const bloomGeo = new THREE.DodecahedronGeometry(0.22, 0);
  let potIdx = 0;
  function addFlowerPot(px, pz) {
    const pot = new THREE.Mesh(potGeo, potMat);
    pot.position.set(px, 0.225, pz);
    const bush = new THREE.Mesh(bushGeo, leafMat);
    bush.position.set(px, 0.62, pz);
    const bloom = new THREE.Mesh(bloomGeo, flowerMats[potIdx++ % flowerMats.length]);
    bloom.position.set(px, 0.88, pz);
    group.add(pot, bush, bloom);
  }
  for (let wz = -108; wz <= -75; wz += 6.0) addFlowerPot(-121.3, wz);
  for (let wx = -117; wx <= -73; wx += 6.0) addFlowerPot(wx, -111.9);
  for (let wx = -102; wx <= -74; wx += 6.0) addFlowerPot(wx, -55.7);

  // G.D. NAIDU BLOCK Open Entrance Portico (facing Chandra Avenue at x = -69.5, z = -84)
  const graniteMat = new THREE.MeshStandardMaterial({ color: 0x3a2f2d, roughness: 0.45, metalness: 0.15 });
  const stepMat = new THREE.MeshStandardMaterial({ color: 0xe2ddd2, roughness: 0.65 });
  const planterMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.85 });
  const shrubMat = new THREE.MeshStandardMaterial({ color: 0x3b7a34, roughness: 0.85 });

  // Top lintel beam & roof slab
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.35, 11.6), wallMat);
  lintel.position.set(-67.6, 3.85, -84);
  lintel.castShadow = true;
  group.add(lintel);

  // Portico side walls (leaving front completely open)
  [-89.5, -78.5].forEach((sz) => {
    const sWall = new THREE.Mesh(new THREE.BoxGeometry(4.0, 3.3, 0.5), wallMat);
    sWall.position.set(-67.6, 1.65, sz);
    sWall.castShadow = true;
    group.add(sWall);
    collisionManager.addObject(sWall, 'exterior', 'GDN Portico Wall');
  });

  // 3 Dark Granite Pillars (Left, Center, Right)
  [-88.7, -84.0, -79.3].forEach((pz) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.35, 0.72), graniteMat);
    pillar.position.set(-65.95, 1.68, pz);
    pillar.castShadow = true;
    group.add(pillar);
    collisionManager.addObject(pillar, 'exterior', 'GDN Portico Pillar');
  });

  // 3 White Entry Steps & Vestibule Floor
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(4.2 - s * 0.6, 0.14, 9.6), stepMat);
    step.position.set(-67.4 + (2 - s) * 0.3, 0.07 + s * 0.14, -84);
    step.receiveShadow = true;
    group.add(step);
  }

  // Yellow Notice Board inside vestibule (visible through open portico)
  const noticeBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 1.2, 1.8),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 })
  );
  noticeBoard.position.set(-69.38, 2.0, -86.6);
  group.add(noticeBoard);

  // Flanking Planters & Shrubs
  [-90.4, -77.6].forEach((pz) => {
    const planter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 1.1), planterMat);
    planter.position.set(-66.9, 0.22, pz);
    group.add(planter);
    for (let sx = -1.0; sx <= 1.0; sx += 1.0) {
      const bush = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), shrubMat);
      bush.position.set(-66.9 + sx, 0.65, pz);
      group.add(bush);
    }
  });

  const gdnSign = new THREE.Mesh(
    new THREE.PlaneGeometry(8.8, 1.05),
    new THREE.MeshBasicMaterial({
      map: createSignTexture('G.D. NAIDU BLOCK', {
        width: 512, height: 84, bgColor: '#eae2ce', textColor: '#1e293b', font: 'bold 46px Georgia, serif',
      }),
    })
  );
  gdnSign.rotation.y = Math.PI / 2;
  gdnSign.position.set(-65.45, 3.88, -84);
  group.add(gdnSign);

  const gdnDoor = createDoubleDoorGate({ width: 5.2, height: 3.1, style: 'glass-brass' });
  gdnDoor.rotation.y = Math.PI / 2;
  gdnDoor.position.set(-69.38, 0.42, -83.4);
  group.add(gdnDoor);

  // 1b. Shops just outside G.D. Naidu Block (Ganga Xerox, NSS Office, Little Shop) with 1 shopkeeper each
  const kioskWallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 });
  const counterMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd69e72, roughness: 0.75 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });

  [
    { name: 'GANGA XEROX', z: -96, bg: '#7e22ce', awning: 0x7e22ce, shirt: 0xa855f7, propColor: 0x334155 },
    { name: 'NSS OFFICE', z: -73.8, bg: '#1d4ed8', awning: 0x1d4ed8, shirt: 0x2563eb, propColor: 0x92400e },
    { name: 'LITTLE SHOP', z: -66.5, bg: '#be185d', awning: 0xbe185d, shirt: 0xe11d48, propColor: 0xf59e0b },
  ].forEach((k) => {
    const shop = new THREE.Group();
    shop.position.set(-69.6, 0, k.z);

    // Solid concrete foundation plinth so kiosk sits flush on ground
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.16, 3.8),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 })
    );
    plinth.position.set(0, 0.08, 0);
    plinth.receiveShadow = true;
    shop.add(plinth);

    // Back wall, side walls, roof, and lower front counter wall (facing +X)
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.75, 3.4), kioskWallMat);
    back.position.set(-1.1, 1.38, 0);
    const left = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.75, 0.18), kioskWallMat);
    left.position.set(0, 1.38, -1.62);
    const right = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.75, 0.18), kioskWallMat);
    right.position.set(0, 1.38, 1.62);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.2, 3.6), kioskWallMat);
    roof.position.set(0, 2.78, 0);
    const frontLow = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.05, 3.2), kioskWallMat);
    frontLow.position.set(1.05, 0.52, 0);
    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 3.2), counterMat);
    counterTop.position.set(1.05, 1.08, 0);
    shop.add(back, left, right, roof, frontLow, counterTop);

    // Interior back counter / machine prop
    const prop = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.95, 1.1),
      new THREE.MeshStandardMaterial({ color: k.propColor, roughness: 0.6 })
    );
    prop.position.set(-0.65, 0.48, -0.8);
    shop.add(prop);

    // Sloped Awning + Sign Board facing Chandra Avenue (+X)
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.12, 3.5),
      new THREE.MeshStandardMaterial({ color: k.awning, roughness: 0.6 })
    );
    awning.position.set(1.45, 2.38, 0);
    awning.rotation.z = -0.35;
    shop.add(awning);

    const kSign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.65),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(k.name, {
          width: 256, height: 64, bgColor: k.bg, textColor: '#ffffff', font: 'bold 28px sans-serif',
        }),
      })
    );
    kSign.rotation.y = Math.PI / 2;
    kSign.position.set(1.26, 2.82, 0);
    shop.add(kSign);

    // 1 Sculpted Shopkeeper standing inside behind the counter (facing +X)
    const keeper = createCollegeStudent(k.name === 'LITTLE SHOP', 1, { includePivots: false });
    keeper.position.set(0.25, 0, 0.15);
    keeper.rotation.y = Math.PI / 2;
    shop.add(keeper);

    // Collision box for the kiosk
    const colBox = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.8, 3.6));
    colBox.visible = false;
    colBox.position.set(-69.6, 1.4, k.z);
    group.add(colBox, shop);
    collisionManager.addObject(colBox, 'exterior', k.name);
  });

  // 2. Separate VIT Health Centre (Hospital) at South-West corner (x = -114, z = -58)
  const hospBody = new THREE.Mesh(new THREE.BoxGeometry(18, 8.2, 14), hospMat);
  hospBody.position.set(-114, 4.1, -58);
  hospBody.castShadow = true;
  hospBody.receiveShadow = true;
  group.add(hospBody);
  collisionManager.addObject(hospBody, 'exterior', 'VIT Health Centre');

  // Hospital Windows, Teal Architectural Bands, Pilasters & Potted Flowers on ALL sides
  const hospTealMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.65 });
  const hospBand1 = new THREE.Mesh(new THREE.BoxGeometry(18.3, 0.3, 14.3), hospTealMat);
  hospBand1.position.set(-114, 4.1, -58);
  const hospBand2 = new THREE.Mesh(new THREE.BoxGeometry(18.4, 0.35, 14.4), hospTealMat);
  hospBand2.position.set(-114, 8.15, -58);
  group.add(hospBand1, hospBand2);

  for (let fl = 0; fl < 2; fl++) {
    const wy = 2.3 + fl * 3.6;
    for (let wx = -121; wx <= -107; wx += 3.5) {
      if (!(fl === 0 && Math.abs(wx + 114) < 3.6)) {
        const hWinS = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.5, 0.2), glassMat);
        hWinS.position.set(wx, wy, -50.9);
        group.add(hWinS);
      }
      const hWinN = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.5, 0.2), glassMat);
      hWinN.position.set(wx, wy, -65.05);
      group.add(hWinN);
    }
    for (let wz = -62; wz <= -54; wz += 4.0) {
      const hWinW = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.5, 2.1), glassMat);
      hWinW.position.set(-123.05, wy, wz);
      const hWinE = hWinW.clone();
      hWinE.position.x = -104.95;
      group.add(hWinW, hWinE);
    }
  }
  for (let wz = -63; wz <= -53; wz += 5.0) {
    addFlowerPot(-123.7, wz);
    addFlowerPot(-104.3, wz);
  }
  for (let wx = -121; wx <= -107; wx += 4.5) {
    addFlowerPot(wx, -65.7);
  }

  // Emergency Entrance Canopy & Pillars
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 });
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.35, 3.0), canopyMat);
  canopy.position.set(-114, 3.4, -49.6);
  canopy.castShadow = true;
  group.add(canopy);

  [-116.8, -111.2].forEach((px) => {
    const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.4, 0.35), canopyMat);
    cPillar.position.set(px, 1.7, -48.3);
    group.add(cPillar);
    collisionManager.addObject(cPillar, 'exterior', 'Hospital Canopy Pillar');
  });

  // Red Cross Emblem & "VIT HEALTH CENTRE" Sign facing CDMM North Road (z = -51)
  const crossMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.1, 0.2), crossMat);
  crossV.position.set(-114, 5.8, -50.9);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.65, 0.2), crossMat);
  crossH.position.set(-114, 5.8, -50.9);
  group.add(crossV, crossH);

  const hospSign = new THREE.Mesh(
    new THREE.PlaneGeometry(8.2, 1.0),
    new THREE.MeshBasicMaterial({
      map: createSignTexture('VIT HEALTH CENTRE (HOSPITAL)', {
        width: 512, height: 72, bgColor: '#dc2626', textColor: '#ffffff', font: 'bold 30px sans-serif',
      }),
    })
  );
  hospSign.position.set(-114, 4.1, -50.9);
  group.add(hospSign);

  const emergSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 0.55),
    new THREE.MeshBasicMaterial({
      map: createSignTexture('EMERGENCY 24x7', {
        width: 256, height: 48, bgColor: '#991b1b', textColor: '#ffffff', font: 'bold 24px sans-serif',
      }),
    })
  );
  emergSign.position.set(-114, 3.45, -48.08);
  group.add(emergSign);

  const hospDoor = createDoubleDoorGate({ width: 4.4, height: 3.1, style: 'glass-silver' });
  hospDoor.position.set(-114, 0, -50.9);
  group.add(hospDoor);

  // 3 Ambulances parked in front of VIT Health Centre
  const ambWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  const ambRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });
  const ambBlue = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.3 });
  const ambTire = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });

  [-124.2, -119.6, -104.8].forEach((ax) => {
    const amb = new THREE.Group();
    amb.position.set(ax, 0, -49.2);

    // Rear patient cabin + front cab
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.85, 3.1), ambWhite);
    cabin.position.set(0, 1.25, -0.5);
    cabin.castShadow = true;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.95, 1.35, 1.3), ambWhite);
    cab.position.set(0, 1.0, 1.65);
    cab.castShadow = true;
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.65, 0.12), glassMat);
    windshield.position.set(0, 1.32, 2.28);

    // Red emergency stripe & roof lightbar
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.24, 3.12), ambRed);
    stripe.position.set(0, 1.05, -0.5);
    const barR = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.25), ambRed);
    barR.position.set(-0.32, 2.24, 1.15);
    const barB = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.25), ambBlue);
    barB.position.set(0.32, 2.24, 1.15);

    // Red cross on sides
    [-1.04, 1.04].forEach((sx) => {
      const cV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.55, 0.18), ambRed);
      cV.position.set(sx, 1.55, -0.5);
      const cH = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.55), ambRed);
      cH.position.set(sx, 1.55, -0.5);
      amb.add(cV, cH);
    });

    // 4 wheels
    [
      [-0.95, 1.55],
      [0.95, 1.55],
      [-0.95, -1.35],
      [0.95, -1.35],
    ].forEach(([wx, wz]) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 12), ambTire);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.36, wz);
      amb.add(wheel);
    });

    amb.add(cabin, cab, windshield, stripe, barR, barB);
    group.add(amb);

    const ambCol = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.2, 4.5));
    ambCol.visible = false;
    ambCol.position.set(ax, 1.1, -49.0);
    group.add(ambCol);
    collisionManager.addObject(ambCol, 'exterior', 'Ambulance');
  });

  // Glowing Entrance Pads
  const gdnPad = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.5, 24),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide })
  );
  gdnPad.rotation.x = -Math.PI / 2;
  gdnPad.position.set(-64.3, 0.04, -84);
  group.add(gdnPad);

  const hospPad = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.5, 24),
    new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide })
  );
  hospPad.rotation.x = -Math.PI / 2;
  hospPad.position.set(-114, 0.04, -47.6);
  group.add(hospPad);

  return {
    group,
    gdnTrigger: {
      id: 'gdn-entrance',
      position: new THREE.Vector3(-64.3, 0, -84),
      radius: 3.0,
      label: 'Enter G.D. Naidu Block',
      action: 'enter-interior',
      targetInterior: 'gdnBlock',
      spawnKey: 'gdn',
      returnSpawn: new THREE.Vector3(-62.5, 0, -84),
      returnYaw: Math.PI / 2,
      returnCamYaw: -Math.PI / 2,
    },
    hospitalTrigger: {
      id: 'hospital-entrance',
      position: new THREE.Vector3(-114, 0, -47.6),
      radius: 3.0,
      label: 'Enter VIT Health Centre (Hospital)',
      action: 'enter-interior',
      targetInterior: 'hospital',
      spawnKey: 'hospital',
      returnSpawn: new THREE.Vector3(-114, 0, -44.6),
      returnYaw: 0,
      returnCamYaw: Math.PI,
    },
    landmarks: [
      { name: 'G.D. Naidu Block', x: -95, z: -84, w: 50, d: 50, color: '#dfd5c3' },
      { name: 'Health Centre', x: -114, z: -58, w: 18, d: 14, color: '#dc2626' },
    ],
  };
}
