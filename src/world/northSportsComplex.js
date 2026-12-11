import * as THREE from 'three';
import {
  createDirtGritBumpTexture,
  createDirtGritTexture,
  createPlasterBumpTexture,
  createPlasterNormalTexture,
  createRoadLaneTexture,
  createSignTexture,
  createWindowGlassTexture,
} from '../core/textures.js';
import { createDoubleDoorGate } from '../core/doors.js';
import { createDetailedWindowBatch } from '../core/architectureHelpers.js';
import { createCollegeStudent } from '../core/realisticCharacters.js';

function createSandyStadiumTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d6bd8e';
  ctx.fillRect(0, 0, 512, 512);
  let seed = 18391;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 4500; i++) {
    ctx.fillStyle = rand() > 0.5 ? '#c7aa78' : '#e3cd9e';
    ctx.globalAlpha = 0.25 + rand() * 0.25;
    ctx.fillRect(rand() * 512, rand() * 512, 2 + rand() * 4, 2 + rand() * 4);
  }
  ctx.globalAlpha = 1;
  // White chalk 400m-style oval track & outer boundary lines
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(256, 256, 200, 210, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(256, 256, 172, 182, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Central green-clay cricket pitch rectangle
  ctx.fillStyle = '#97a967';
  ctx.fillRect(242, 208, 28, 96);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(242, 208, 28, 96);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createHelipadPadTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle concrete grain
  let seed = 8821;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = rand() > 0.5 ? '#7c8b9e' : '#cbd5e1';
    ctx.globalAlpha = 0.22;
    ctx.fillRect(rand() * 512, rand() * 512, 3, 3);
  }
  ctx.globalAlpha = 1;

  // Yellow safety outer ring + crisp white landing ring
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(256, 256, 206, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(256, 256, 174, 0, Math.PI * 2);
  ctx.stroke();

  // Dashed aim ticks around ring
  for (let a = 0; a < 8; a++) {
    const ang = (a * Math.PI) / 4;
    ctx.save();
    ctx.translate(256, 256);
    ctx.rotate(ang);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-5, -236, 10, 20);
    ctx.restore();
  }

  // Bold white "H" centerpiece
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(194, 152, 28, 208);
  ctx.fillRect(290, 152, 28, 208);
  ctx.fillRect(222, 240, 68, 32);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

function createPoolTilesTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  // 8 dark-navy swimming lane markings down center
  ctx.fillStyle = '#0c4a6e';
  for (let lane = 1; lane <= 7; lane++) {
    const lx = lane * 64 - 4;
    ctx.fillRect(lx, 36, 8, 440);
    ctx.fillRect(lx - 14, 36, 36, 10);
    ctx.fillRect(lx - 14, 466, 36, 10);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRedCorrugatedTex(rx = 6, ry = 10) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = (x / 16) % 2 === 0 ? '#b91c1c' : '#991b1b';
    ctx.fillRect(x, 0, 16, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the 4K Northern Athletics & Recreation Precinct exactly matching the VIT campus map:
 * - Northern Road Extension along x = 480 (z: -465..-612) & Stadium South Spur (z = -528)
 * - Swimming Pool Complex (x = 548, z = -496)
 * - Open Stadium Sandy Ground (x = 550, z = -568)
 * - Helipad Landing Zone & Parked VIP Helicopter (x = 562, z = -584)
 * - Gym, Table Tennis & Boxing Room Red-Roofed Sports Hall (x = 495, z = -578)
 */
export function buildNorthSportsComplex(collisionManager, waterSystem = null) {
  const group = new THREE.Group();
  group.name = 'NorthSportsComplex';

  const landmarks = [];
  const beacons = [];
  let windsockPivot = null;
  let heliRotorPivot = null;
  let simTime = 0;

  // === 1. NORTHERN EXTENSION OF x=480 ROAD & STADIUM ACCESS SPUR ===
  const dirtMat = new THREE.MeshStandardMaterial({
    map: createDirtGritTexture(8, 2),
    bumpMap: createDirtGritBumpTexture(8, 2),
    bumpScale: 0.14,
    roughness: 0.94,
  });
  function addRoad(w, len, x, z, eastWest = false) {
    const tex = createRoadLaneTexture(Math.max(1, Math.round(len / 10)));
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, len),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86 })
    );
    mesh.rotation.order = 'YXZ';
    mesh.rotation.x = -Math.PI / 2;
    if (eastWest) mesh.rotation.y = Math.PI / 2;
    mesh.position.set(x, eastWest ? 0.0175 : 0.0195, z);
    mesh.receiveShadow = true;

    const verge = new THREE.Mesh(new THREE.PlaneGeometry(w + 2.2, len + 0.5), dirtMat);
    verge.rotation.order = 'YXZ';
    verge.rotation.x = -Math.PI / 2;
    if (eastWest) verge.rotation.y = Math.PI / 2;
    verge.position.set(x, 0.009, z);
    verge.receiveShadow = true;
    group.add(verge, mesh);
  }

  addRoad(6.8, 148, 480, -539, false); // Continues S2 road straight North past Swimming Pool & Gym/Boxing Hall
  addRoad(6.0, 110, 535, -528, true);  // East-West access spur between Swimming Pool & Open Stadium

  const plasterNorm = createPlasterNormalTexture(8, 3);
  const plasterBump = createPlasterBumpTexture(8, 3);
  const deckStoneMat = new THREE.MeshStandardMaterial({
    color: 0xe6dfd3,
    normalMap: plasterNorm,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.72,
  });
  const wallCreamMat = new THREE.MeshStandardMaterial({
    color: 0xf1ece1,
    normalMap: plasterNorm,
    normalScale: new THREE.Vector2(0.32, 0.32),
    bumpMap: plasterBump,
    bumpScale: 0.015,
    roughness: 0.74,
  });
  const trimTerraMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.62 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.35 });
  const alloyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.78, roughness: 0.25 });
  const redRoofMat = new THREE.MeshStandardMaterial({
    map: createRedCorrugatedTex(4, 14),
    roughness: 0.48,
    metalness: 0.22,
    side: THREE.DoubleSide,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x16324f,
    map: createWindowGlassTexture('#16324f'),
    roughness: 0.05,
    metalness: 0.72,
    clearcoat: 1.0,
    envMapIntensity: 2.2,
  });

  // === 2. VIT SWIMMING POOL COMPLEX (x = 548, z = -496, W = 32m, D = 50m, slight map tilt) ===
  const poolX = 548;
  const poolZ = -496;
  const poolW = 32;
  const poolD = 50;
  const basinW = 22;
  const basinD = 40;
  const deckH = 0.65;

  const poolGrp = new THREE.Group();
  poolGrp.position.set(poolX, 0, poolZ);
  poolGrp.rotation.y = -0.05;
  group.add(poolGrp);

  // Tiled Sandstone Sun Deck (Surrounding Basin Margins)
  const deckBase = new THREE.Mesh(new THREE.BoxGeometry(poolW, deckH, poolD), deckStoneMat);
  deckBase.position.y = deckH / 2;
  deckBase.receiveShadow = true;
  poolGrp.add(deckBase);

  // Recessed Pool Basin Floor with 8 Racing Lane Stripes + Teal Side Walls
  const basinTileMat = new THREE.MeshStandardMaterial({ map: createPoolTilesTexture(), roughness: 0.38 });
  const basinFloor = new THREE.Mesh(new THREE.PlaneGeometry(basinW, basinD), basinTileMat);
  basinFloor.rotation.x = -Math.PI / 2;
  basinFloor.position.y = deckH + 0.015;
  poolGrp.add(basinFloor);

  // 3D Water Surface (uses waterSystem if registered, plus glowing turquoise translucent water sheet)
  let pWaterMesh = null;
  if (waterSystem && typeof waterSystem.createWaterSurface === 'function') {
    pWaterMesh = waterSystem.createWaterSurface(basinW - 0.3, basinD - 0.3, {
      position: new THREE.Vector3(0, deckH + 0.08, 0),
      color: 0x0ea5e9,
      deepColor: 0x0369a1,
      opacity: 0.84,
      waveHeight: 0.03,
    });
    poolGrp.add(pWaterMesh);
  } else {
    pWaterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(basinW - 0.3, basinD - 0.3),
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        roughness: 0.08,
        metalness: 0.1,
        transparent: true,
        opacity: 0.78,
        clearcoat: 1.0,
      })
    );
    pWaterMesh.rotation.x = -Math.PI / 2;
    pWaterMesh.position.y = deckH + 0.08;
    poolGrp.add(pWaterMesh);
  }

  // White Swimming Deck Rim Coping + 8 Competition Starting Blocks at Both Ends
  for (const [rx, rz, rw, rd] of [
    [0, -basinD / 2 - 0.3, basinW + 1.2, 0.6],
    [0, basinD / 2 + 0.3, basinW + 1.2, 0.6],
    [-basinW / 2 - 0.3, 0, 0.6, basinD],
    [basinW / 2 + 0.3, 0, 0.6, basinD],
  ]) {
    const coping = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.14, rd), alloyMat);
    coping.position.set(rx, deckH + 0.07, rz);
    poolGrp.add(coping);
  }

  for (let i = -3.5; i <= 3.5; i += 1) {
    for (const endZ of [-basinD / 2 - 0.7, basinD / 2 + 0.7]) {
      const block = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.48, 0.65), alloyMat);
      block.position.set(i * 2.6, deckH + 0.24, endZ);
      poolGrp.add(block);
    }
  }

  // 2 Elevated Lifeguard Chairs & Changing/Filter Room House on West Side of Deck
  for (const lz of [-10, 10]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 2.0, 8), alloyMat);
    leg.position.set(-basinW / 2 - 2.2, deckH + 1.0, lz);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.14, 0.9), trimTerraMat);
    seat.position.set(-basinW / 2 - 2.2, deckH + 2.0, lz);
    poolGrp.add(leg, seat);
  }

  const lockerRoom = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.4, 11.5), wallCreamMat);
  lockerRoom.position.set(-poolW / 2 + 2.2, deckH + 1.7, 13.5);
  lockerRoom.castShadow = true;
  const lockerRoof = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.35, 12.0), trimTerraMat);
  lockerRoof.position.set(-poolW / 2 + 2.2, deckH + 3.55, 13.5);
  const poolSign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 1.05),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['VIT SWIMMING POOL', '50M AQUATICS & CHANGING ROOMS'], {
        width: 640, height: 112, bgColor: '#0c4a6e', textColor: '#e0f2fe', font: 'bold 28px sans-serif', borderColor: '#38bdf8',
      }),
    })
  );
  poolSign.position.set(-poolW / 2 - 0.05, deckH + 2.6, 13.5);
  poolSign.rotation.y = -Math.PI / 2;
  poolGrp.add(lockerRoom, lockerRoof, poolSign);

  // Illuminated Perimeter Poolside Floodlights
  for (const fx of [-poolW / 2 + 1.0, poolW / 2 - 1.0]) {
    for (const fz of [-18, 0, 18]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 7.5, 8), steelMat);
      pole.position.set(fx, deckH + 3.75, fz);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.35, 0.5), alloyMat);
      lamp.position.set(fx, deckH + 7.5, fz);
      poolGrp.add(pole, lamp);
    }
  }
  if (collisionManager) {
    collisionManager.addCenteredBox(poolX - poolW / 2 + 2.2, deckH + 1.7, poolZ + 13.5, 4.4, 3.6, 11.8, 'exterior', 'Swimming Pool Lockers');
  }
  landmarks.push({ name: 'Swimming Pool', x: poolX, z: poolZ, w: poolW, d: poolD, color: '#0ea5e9', type: 'sports' });

  // === 3. VIT OPEN STADIUM (x = 550, z = -568, Sandy Athletics & Cricket Field, 84m x 82m) ===
  const stadX = 550;
  const stadZ = -568;
  const stadW = 84;
  const stadD = 82;

  const stadMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(stadW, stadD),
    new THREE.MeshStandardMaterial({ map: createSandyStadiumTexture(), roughness: 0.94 })
  );
  stadMesh.rotation.x = -Math.PI / 2;
  stadMesh.position.set(stadX, 0.025, stadZ);
  stadMesh.receiveShadow = true;
  group.add(stadMesh);

  // Low Concrete Curb Border + 4 Corner Stadium High-Mast Floodlights
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.78 });
  for (const [cx, cz, cw, cd] of [
    [stadX, stadZ - stadD / 2, stadW, 0.45],
    [stadX, stadZ + stadD / 2, stadW, 0.45],
    [stadX - stadW / 2, stadZ, 0.45, stadD],
    [stadX + stadW / 2, stadZ, 0.45, stadD],
  ]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(cw, 0.25, cd), curbMat);
    curb.position.set(cx, 0.125, cz);
    group.add(curb);
  }

  for (const fx of [stadX - stadW / 2 + 2.2, stadX + stadW / 2 - 2.2]) {
    for (const fz of [stadZ - stadD / 2 + 2.2, stadZ + stadD / 2 - 2.2]) {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 19.5, 10), steelMat);
      mast.position.set(fx, 9.75, fz);
      mast.castShadow = true;
      const bank = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.3, 0.4), alloyMat);
      bank.position.set(fx, 19.5, fz);
      bank.lookAt(stadX, 0, stadZ);
      group.add(mast, bank);
    }
  }

  // Stepped Spectator Bleachers Along South-West Side of Open Stadium
  const bleacherGrp = new THREE.Group();
  bleacherGrp.position.set(stadX - stadW / 2 + 3.2, 0, stadZ + 12);
  for (let tier = 0; tier < 4; tier++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45 + tier * 0.45, 28), wallCreamMat);
    step.position.set((3 - tier) * 0.95 - 1.4, (0.45 + tier * 0.45) / 2, 0);
    step.castShadow = true;
    bleacherGrp.add(step);
  }
  const stadSign = new THREE.Mesh(
    new THREE.PlaneGeometry(9.6, 1.25),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['VIT OPEN STADIUM', 'ATHLETICS • CRICKET • HELIPAD GROUND'], {
        width: 768, height: 112, bgColor: '#78350f', textColor: '#fef08a', font: 'bold 30px sans-serif', borderColor: '#facc15',
      }),
    })
  );
  stadSign.position.set(stadX, 2.2, stadZ + stadD / 2 + 0.35);
  group.add(bleacherGrp, stadSign);
  landmarks.push({ name: 'Open Stadium', x: stadX, z: stadZ, w: stadW, d: stadD, color: '#d6bd8e', type: 'sports' });

  // === 4. VIT HELIPAD & PARKED HELICOPTER (x = 562, z = -584 inside NE Open Stadium) ===
  const heliX = 562;
  const heliZ = -584;
  const padRad = 13.5;

  const padOctagon = new THREE.Mesh(
    new THREE.CylinderGeometry(padRad, padRad + 0.35, 0.14, 8),
    new THREE.MeshStandardMaterial({ map: createHelipadPadTexture(), roughness: 0.72 })
  );
  padOctagon.position.set(heliX, 0.07, heliZ);
  padOctagon.receiveShadow = true;
  group.add(padOctagon);

  // Pulsing Helipad Perimeter Approach Lights
  for (let a = 0; a < 8; a++) {
    const ang = (a * Math.PI) / 4;
    const lx = heliX + Math.cos(ang) * (padRad - 0.8);
    const lz = heliZ + Math.sin(ang) * (padRad - 0.8);
    const fix = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.25, 8), steelMat);
    fix.position.set(lx, 0.16, lz);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    bulb.position.set(lx, 0.32, lz);
    bulb.userData.dynamic = true;
    beacons.push(bulb);
    group.add(fix, bulb);
  }

  // Animated Orange & White Aviation Windsock Mast
  const wsPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 5.4, 8), alloyMat);
  wsPole.position.set(heliX + padRad + 2.5, 2.7, heliZ - padRad + 2.5);
  wsPole.castShadow = true;
  windsockPivot = new THREE.Group();
  windsockPivot.position.set(heliX + padRad + 2.5, 5.3, heliZ - padRad + 2.5);
  windsockPivot.userData.dynamic = true;
  for (let s = 0; s < 4; s++) {
    const cone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32 - s * 0.04, 0.36 - s * 0.04, 0.55, 10, 1, true),
      new THREE.MeshStandardMaterial({ color: s % 2 === 0 ? 0xf97316 : 0xf8fafc, side: THREE.DoubleSide })
    );
    cone.rotation.z = Math.PI / 2;
    cone.position.x = 0.4 + s * 0.52;
    windsockPivot.add(cone);
  }
  group.add(wsPole, windsockPivot);

  // Fire & Aviation Safety Sign Beside Helipad
  const heliSign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 0.9),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['VIT HELIPAD (H)', 'AVIATION CLEAR LANDING ZONE'], {
        width: 512, height: 96, bgColor: '#1e293b', textColor: '#facc15', font: 'bold 28px sans-serif', borderColor: '#facc15',
      }),
    })
  );
  heliSign.position.set(heliX, 1.45, heliZ - padRad - 1.5);
  group.add(heliSign);

  // Sleek Parked VIP Twin-Engine Helicopter (just SW of center H so the white H remains legible!)
  const chopper = new THREE.Group();
  chopper.position.set(538, 0.06, -592);
  chopper.rotation.y = Math.PI / 5;
  const fuseMat = new THREE.MeshStandardMaterial({ color: 0x0f2a4a, roughness: 0.3, metalness: 0.45 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
  const hull = new THREE.Mesh(new THREE.SphereGeometry(1.5, 16, 12), fuseMat);
  hull.scale.set(1.0, 0.95, 2.2);
  hull.position.y = 1.65;
  hull.castShadow = true;
  const cabinGlass = new THREE.Mesh(new THREE.SphereGeometry(1.25, 14, 10), glassMat);
  cabinGlass.scale.set(0.98, 0.85, 1.45);
  cabinGlass.position.set(0, 1.8, 0.85);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.42, 4.6, 10), fuseMat);
  tail.rotation.x = Math.PI / 2;
  tail.position.set(0, 1.85, -3.6);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.45, 0.95), stripeMat);
  fin.position.set(0, 2.35, -5.6);
  for (const sx of [-1.05, 1.05]) {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.0, 8), steelMat);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(sx, 0.14, 0.2);
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.0, 8), steelMat);
    strut.position.set(sx * 0.8, 0.6, 0.3);
    chopper.add(skid, strut);
  }
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.9, 10), steelMat);
  mast.position.set(0, 3.0, 0);
  heliRotorPivot = new THREE.Group();
  heliRotorPivot.position.set(0, 3.45, 0);
  heliRotorPivot.userData.dynamic = true;
  for (let b = 0; b < 4; b++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 5.2), steelMat);
    blade.rotation.y = (b * Math.PI) / 2;
    heliRotorPivot.add(blade);
  }
  chopper.add(hull, cabinGlass, tail, fin, mast, heliRotorPivot);
  group.add(chopper);
  if (collisionManager) collisionManager.addCenteredBox(538, 1.8, -592, 4.5, 3.6, 7.5, 'exterior', 'Parked Helicopter');
  landmarks.push({ name: 'VIT Helipad', x: heliX, z: heliZ, w: 27, d: 27, color: '#94a3b8', type: 'landmark' });

  // === 5. GYM, TABLE TENNIS & BOXING ROOM BUILDING (x = 495, z = -578, W = 14m, D = 56m — exact red-roofed building on map!) ===
  const gymX = 495;
  const gymZ = -578;
  const gymW = 14;
  const gymD = 56;
  const gymH = 6.6;

  const gymGrp = new THREE.Group();
  gymGrp.position.set(gymX, 0, gymZ);
  group.add(gymGrp);

  const gymPlinth = new THREE.Mesh(new THREE.BoxGeometry(gymW + 1.4, 0.4, gymD + 1.4), steelMat);
  gymPlinth.position.y = 0.2;
  const gymBody = new THREE.Mesh(new THREE.BoxGeometry(gymW, gymH, gymD), wallCreamMat);
  gymBody.position.y = gymH / 2 + 0.4;
  gymBody.castShadow = true;
  gymBody.receiveShadow = true;
  const gymTrim = new THREE.Mesh(new THREE.BoxGeometry(gymW + 0.45, 0.45, gymD + 0.45), trimTerraMat);
  gymTrim.position.y = gymH + 0.4;
  gymGrp.add(gymPlinth, gymBody, gymTrim);

  // Iconic Bright Red Pitched Corrugated Roof (matching exact red rectangle on map top-left!)
  for (const side of [-1, 1]) {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(gymW * 0.56, 0.24, gymD + 1.6), redRoofMat);
    slope.position.set(side * (gymW * 0.26), gymH + 1.35, 0);
    slope.rotation.z = -side * 0.26;
    slope.castShadow = true;
    gymGrp.add(slope);
  }
  const ridgeCap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.35, gymD + 1.8), trimTerraMat);
  ridgeCap.position.y = gymH + 2.15;
  gymGrp.add(ridgeCap);

  // Windows Along East (Open Stadium side) & West (Road x=480 side) + Entrance Canopy & Doors Facing x=480 Road
  const gymWins = [];
  for (let wz = -gymD / 2 + 4.5; wz <= gymD / 2 - 4.5; wz += 4.6) {
    gymWins.push({ x: gymX + gymW / 2 + 0.03, y: 3.4, z: gymZ + wz, ry: Math.PI / 2, w: 3.0, h: 2.3 });
    if (Math.abs(wz) > 4.0) {
      gymWins.push({ x: gymX - gymW / 2 - 0.03, y: 3.4, z: gymZ + wz, ry: -Math.PI / 2, w: 3.0, h: 2.3 });
    }
  }
  createDetailedWindowBatch(group, gymWins, '#7c2d12');

  // Road-facing Entrance Portico Canopy & Double Doors (x = 488, z = -578)
  const entCanopy = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.4, 9.2), trimTerraMat);
  entCanopy.position.set(-gymW / 2 - 2.0, 4.1, 0);
  entCanopy.castShadow = true;
  const gDoor = createDoubleDoorGate({ width: 4.2, height: 3.2, style: 'glass-brass' });
  gDoor.position.set(-gymW / 2 - 0.08, 0.4, 0);
  gDoor.rotation.y = -Math.PI / 2;
  gymGrp.add(entCanopy, gDoor);

  // 3 Wing Signage Boards (Gym + Table Tennis + Boxing Room) on West Road Side & East Stadium Side
  [
    { z: -18, title: "MEN'S GYMNASIUM", sub: 'FREE WEIGHTS • CARDIO' },
    { z: 0, title: 'GYM, TABLE TENNIS & BOXING ROOM', sub: 'VIT ATHLETICS TRAINING CENTER' },
    { z: 18, title: 'TABLE TENNIS & BOXING ARENA', sub: 'PRO RING • COMPETITION TABLES' },
  ].forEach((b) => {
    const tex = createSignTexture([b.title, b.sub], {
      width: 768, height: 112, bgColor: '#991b1b', textColor: '#fef08a', font: 'bold 28px sans-serif', borderColor: '#ffffff',
    });
    const wSign = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 1.35), new THREE.MeshBasicMaterial({ map: tex }));
    wSign.position.set(-gymW / 2 - 0.16, gymH - 0.45, b.z);
    wSign.rotation.y = -Math.PI / 2;
    const eSign = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 1.35), new THREE.MeshBasicMaterial({ map: tex }));
    eSign.position.set(gymW / 2 + 0.16, gymH - 0.45, b.z);
    eSign.rotation.y = Math.PI / 2;
    gymGrp.add(wSign, eSign);
  });

  // Outdoor Calisthenics Pull-Up Rig & Heavy Boxing Bag Frame on SE Edge
  const calRig = new THREE.Group();
  calRig.position.set(gymW / 2 + 2.6, 0, 16);
  for (const cz of [-2.4, 0, 2.4]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 8), steelMat);
    post.position.set(0, 1.4, cz);
    calRig.add(post);
  }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 4.9, 8), alloyMat);
  bar.rotation.x = Math.PI / 2;
  bar.position.set(0, 2.65, 0);
  const punchBag = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.15, 12), trimTerraMat);
  punchBag.position.set(0, 1.75, 1.2);
  calRig.add(bar, punchBag);
  gymGrp.add(calRig);

  if (collisionManager) {
    collisionManager.addCenteredBox(gymX, gymH / 2, gymZ, gymW, gymH, gymD, 'exterior', 'Gym, Table Tennis & Boxing Room');
  }
  landmarks.push({ name: 'Gym, TT & Boxing', x: gymX, z: gymZ, w: gymW, d: gymD, color: '#dc2626', type: 'sports' });

  // Athletes & Swimmers Strolling Around Pool & Stadium
  [
    [526, -496, 1.2],
    [535, -522, -0.5],
    [515, -578, 1.5],
    [484, -565, -0.3],
  ].forEach(([sx, sz, sry], i) => {
    const { root: stu } = createCollegeStudent(false, i + 70);
    stu.position.set(sx, 0.04, sz);
    stu.rotation.y = sry;
    group.add(stu);
  });

  return {
    group,
    landmarks,
    triggers: [
      {
        id: 'north-gym-boxing-enter',
        position: new THREE.Vector3(gymX - gymW / 2 - 2.6, 0, gymZ),
        radius: 3.4,
        label: 'Enter Gym, Table Tennis & Boxing Complex (Indoor Arena)',
        action: 'enter-interior',
        targetInterior: 'indoorStadium',
        returnSpawn: new THREE.Vector3(gymX - gymW / 2 - 4.8, 0, gymZ),
      },
    ],
    update(dt) {
      simTime += dt;
      if (windsockPivot) {
        windsockPivot.rotation.y = Math.sin(simTime * 0.9) * 0.22 + 0.45;
      }
      if (heliRotorPivot) {
        heliRotorPivot.rotation.y += dt * 0.45; // Gentle idle spin on helipad
      }
      for (let i = 0; i < beacons.length; i++) {
        beacons[i].visible = Math.sin(simTime * 3.8 + i * 0.7) > -0.25;
      }
    },
  };
}
