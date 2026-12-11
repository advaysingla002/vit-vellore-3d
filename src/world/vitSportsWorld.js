import * as THREE from 'three';
import {
  createBrickPaverTexture,
  createDirtGritNormalTexture,
  createDirtGritTexture,
  createRoadLaneTexture,
  createSignTexture,
} from '../core/textures.js';
import {
  createBasketballCourtTexture,
  createCricketOutfieldTexture,
  createFootballPitchTexture,
  createPoolTileTexture,
  createTennisCourtTexture,
  createVolleyballCourtTexture,
} from '../core/sportsTextures.js';
import { createDoubleDoorGate } from '../core/doors.js';
import { createDetailedWindowBatch } from '../core/architectureHelpers.js';
import { createCollegeStudent } from '../core/realisticCharacters.js';
import { addInstancedForest } from './realisticTrees.js';
import { applyUnderwaterCaustics } from '../core/waterSystem.js';

function createTrackSurfaceTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#337a2d';
  ctx.fillRect(0, 0, 1024, 1024);

  // Draw rounded stadium synthetic running track loop (8 lanes)
  const drawStadiumPath = (inset, strokeCol, lw) => {
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = lw;
    ctx.beginPath();
    const lx = 260;
    const rx = 764;
    const cy = 512;
    const rad = Math.max(40, 390 - inset);
    ctx.arc(lx, cy, rad, Math.PI / 2, (Math.PI * 3) / 2);
    ctx.lineTo(rx, cy - rad);
    ctx.arc(rx, cy, rad, -Math.PI / 2, Math.PI / 2);
    ctx.closePath();
    ctx.stroke();
  };

  drawStadiumPath(64, '#a84432', 112);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  for (let lane = 0; lane <= 8; lane++) {
    drawStadiumPath(10 + lane * 13.5, '#f8fafc', lane === 0 || lane === 8 ? 5 : 2.5);
  }
  // Finish line checkered strip at South straight
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(508, 845, 10, 114);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createBeachBallMesh(radius = 0.34) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const cols = ['#ef4444', '#ffffff', '#2563eb', '#facc15', '#ffffff', '#16a34a'];
  const sw = 256 / cols.length;
  cols.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(i * sw, 0, sw + 1, 128);
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.SphereGeometry(radius, 18, 14),
    new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.22, clearcoat: 0.7 })
  );
}

/**
 * Builds the Unified Northern VIT Sports World & Olympic Aquatics Complex:
 * 1. Sports World Boulevard + Connected North Road Extensions (Chandra Ave, Amrtya Sen, TT)
 * 2. VIT Olympic Athletics Stadium: FIFA Football Pitch + 8-Lane 400m Running Track + Covered Stands
 * 3. VIT Cricket Oval & Pavilion + Stumps + Boundary Ropes + Scoreboard
 * 4. VIT Multipurpose Indoor Sports Arena Exterior (enterable -> sportsArenaInterior)
 * 5. VIT University Gymnasium Exterior (enterable -> vitGymInterior)
 * 6. Outdoor Multi-Sports Courts Plaza + Cascading Decorative Water Channel & Fountain
 * 7. VIT Olympic Swimming Pool & Diving Well Complex (real GLSL water, caustics, ladders, diving boards, buoyant balls/rings, lockers, showers)
 * The roadsOnly option builds only the connected northern road network.
 */
export function buildVITSportsWorld(collisionManager, waterSystem, { roadsOnly = false } = {}) {
  const group = new THREE.Group();
  group.name = 'VITSportsWorld';

  const dirtMat = new THREE.MeshStandardMaterial({
    map: createDirtGritTexture(8, 2),
    normalMap: createDirtGritNormalTexture(8, 2),
    normalScale: new THREE.Vector2(0.75, 0.75),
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

  // === 1. SPORTS BOULEVARD & ACCESS ROADS ===
  addRoad(7.0, 475, 167.5, -226, true); // West extension of Jimmy Carter Road (x: -70..405)
  addRoad(8.0, 96.5, -64, -321.75, false); // Chandra Ave North Extension (North of Chandra Ave Subway)
  addRoad(7.0, 142, 130, -304, false);  // Road between Football Stadium & Cricket Ground
  addRoad(7.0, 136, 274, -304, false);  // Road between Cricket Oval & Sports Arena
  addRoad(7.0, 338, 105, -304, true);   // Hostel and outdoor-court access road (stops at x = 274 so Indoor Stadium/MH Office plot is clear)
  addRoad(7.0, 16, 204, -230, false);   // Amrtya Sen Ave link up to Sports Blvd
  addRoad(7.0, 16, 252, -230, false);   // Naipaul Ave link up to Sports Blvd
  addRoad(7.0, 16, 410, -230, false);   // TT North link up to Sports Blvd
  addRoad(7.0, 544, 208, -370, true);   // Far-North Campus Perimeter Rd (-64..480)

  if (roadsOnly) {
    return { group, triggers: [], landmarks: [] };
  }

  const plazaTex = createBrickPaverTexture(14, 10);
  const plazaMat = new THREE.MeshStandardMaterial({ map: plazaTex, roughness: 0.78 });
  const sportsPlaza = new THREE.Mesh(new THREE.BoxGeometry(250, 0.08, 126), plazaMat);
  sportsPlaza.position.set(404, 0.04, -304);
  sportsPlaza.receiveShadow = true;
  group.add(sportsPlaza);

  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.72 });
  const navyMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.55 });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.58 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8a5832, roughness: 0.58 });
  const ledGlowMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const animList = [];

  function addFloodlightTower(x, z, h = 16.5) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, h, 8), steelMat);
    mast.position.set(x, h / 2, z);
    mast.castShadow = true;
    const head = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.4, 0.4), steelMat);
    head.position.set(x, h, z);
    head.lookAt(x, 0, z > -304 ? z - 25 : z + 25);
    const bulbs = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.1, 0.44), ledGlowMat);
    bulbs.position.copy(head.position);
    bulbs.rotation.copy(head.rotation);
    group.add(mast, head, bulbs);
    collisionManager.addCenteredBox(x, h / 2, z, 0.7, h, 0.7, 'exterior', 'Stadium Floodlight');
  }

  // === 2. VIT OLYMPIC FOOTBALL STADIUM & 400M 8-LANE RUNNING TRACK (cx = 32, cz = -304) ===
  const stX = 32;
  const stZ = -304;
  const trackBed = new THREE.Mesh(
    new THREE.PlaneGeometry(168, 110),
    new THREE.MeshStandardMaterial({ map: createTrackSurfaceTexture(), roughness: 0.84 })
  );
  trackBed.rotation.x = -Math.PI / 2;
  trackBed.position.set(stX, 0.03, stZ);
  trackBed.receiveShadow = true;
  group.add(trackBed);

  const pitchMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(88, 56),
    new THREE.MeshStandardMaterial({ map: createFootballPitchTexture(), roughness: 0.82 })
  );
  pitchMesh.rotation.x = -Math.PI / 2;
  pitchMesh.position.set(stX, 0.042, stZ);
  pitchMesh.receiveShadow = true;
  group.add(pitchMesh);

  // Two 3D Football Goalposts + Slack Nets
  const netMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.52, side: THREE.DoubleSide });
  [-1, 1].forEach((dir) => {
    const gx = stX + dir * 40.0;
    const gGroup = new THREE.Group();
    gGroup.position.set(gx, 0.04, stZ);
    gGroup.rotation.y = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
    [-3.66, 3.66].forEach((px) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.44, 10), whiteMat);
      post.position.set(px, 1.22, 0);
      const back = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.5, 8), whiteMat);
      back.position.set(px, 1.2, -1.0);
      back.rotation.x = 0.25;
      gGroup.add(post, back);
    });
    const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 7.42, 10), whiteMat);
    cross.rotation.z = Math.PI / 2;
    cross.position.set(0, 2.44, 0);
    const backNet = new THREE.Mesh(new THREE.PlaneGeometry(7.32, 2.4), netMat);
    backNet.position.set(0, 1.22, -1.35);
    const sideNetL = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 2.4), netMat);
    sideNetL.rotation.y = Math.PI / 2;
    sideNetL.position.set(-3.66, 1.22, -0.68);
    const sideNetR = sideNetL.clone();
    sideNetR.position.x = 3.66;
    gGroup.add(cross, backNet, sideNetL, sideNetR);
    group.add(gGroup);
  });

  // Track Hurdles along North Straight
  for (let hx = stX - 24; hx <= stX + 24; hx += 12) {
    const hGate = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 2.2), whiteMat);
    hGate.position.set(hx, 0.85, stZ - 36);
    [-1.0, 1.0].forEach((oz) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.08), steelMat);
      leg.position.set(hx, 0.425, stZ - 36 + oz);
      group.add(leg);
    });
    group.add(hGate);
  }

  // Stadium North Covered Grandstand + Bleacher Seats + Scoreboard + Floodlights
  for (let tier = 0; tier < 6; tier++) {
    const ty = tier * 0.65 + 0.325;
    const tz = stZ - 50 - tier * 1.45;
    const step = new THREE.Mesh(new THREE.BoxGeometry(92, 0.65, 1.42), concreteMat);
    step.position.set(stX, ty, tz);
    step.castShadow = true;
    step.receiveShadow = true;
    group.add(step);
  }
  collisionManager.addCenteredBox(stX, 2.2, stZ - 54.0, 92, 4.4, 9.0, 'exterior', 'Football Stadium Grandstand');

  const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(94, 0.42, 11.5), navyMat);
  canopyRoof.position.set(stX, 8.8, stZ - 54.5);
  canopyRoof.rotation.x = 0.14;
  canopyRoof.castShadow = true;
  group.add(canopyRoof);
  for (let cx = stX - 40; cx <= stX + 40; cx += 20) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 9.0, 10), steelMat);
    col.position.set(cx, 4.5, stZ - 58.2);
    group.add(col);
  }

  // South Open Spectator Bleacher Strip
  for (let tier = 0; tier < 3; tier++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(72, 0.55, 1.3), concreteMat);
    step.position.set(stX, tier * 0.55 + 0.275, stZ + 49 + tier * 1.3);
    group.add(step);
  }
  collisionManager.addCenteredBox(stX, 1.1, stZ + 50.3, 72, 2.2, 4.0, 'exterior', 'South Bleachers');

  const stScoreSign = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 3.2, 0.4),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['VIT FOOTBALL STADIUM', 'VIT STARS 3  :  1 VISITORS'], {
        width: 560, height: 140, bgColor: '#0f172a', textColor: '#4ade80', font: 'bold 28px monospace', borderColor: '#38bdf8',
      }),
    })
  );
  stScoreSign.position.set(stX, 5.2, stZ + 53.2);
  stScoreSign.rotation.y = Math.PI;
  group.add(stScoreSign);

  [
    [stX - 66, stZ - 46],
    [stX + 66, stZ - 46],
    [stX - 66, stZ + 46],
    [stX + 66, stZ + 46],
  ].forEach(([fx, fz]) => addFloodlightTower(fx, fz, 17.5));

  // Active Football Players & Animated Match Ball
  [
    [-16, -8, 0.2, false],
    [12, 6, -0.3, true],
    [-4, 12, 0.1, false],
    [22, -10, Math.PI, true],
    [32, 4, Math.PI, false],
    [-26, 2, 0.4, false],
  ].forEach(([dx, dz, ry, isG], idx) => {
    const { root } = createCollegeStudent(isG, idx);
    root.position.set(stX + dx, 0.04, stZ + dz);
    root.rotation.y = ry;
    group.add(root);
  });
  const socBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
  );
  socBall.position.set(stX, 0.25, stZ);
  socBall.userData.dynamic = true;
  group.add(socBall);
  animList.push({ mesh: socBall, cx: stX, cz: stZ, baseY: 0.24, ax: 18, az: 5, arc: 1.6, speed: 2.1 });

  // === 3. VIT CRICKET OVAL & PAVILION (cx = 202, cz = -304, r = 52m) ===
  const crX = 202;
  const crZ = -304;
  const crOutfield = new THREE.Mesh(
    new THREE.CircleGeometry(53, 48),
    new THREE.MeshStandardMaterial({ map: createCricketOutfieldTexture(), roughness: 0.85 })
  );
  crOutfield.rotation.x = -Math.PI / 2;
  crOutfield.position.set(crX, 0.032, crZ);
  crOutfield.receiveShadow = true;
  group.add(crOutfield);

  // Boundary Rope & Cushions (instanced ring around r = 51m)
  const ropeRing = new THREE.Mesh(
    new THREE.TorusGeometry(50.5, 0.14, 8, 64),
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.6 })
  );
  ropeRing.rotation.x = Math.PI / 2;
  ropeRing.position.set(crX, 0.16, crZ);
  group.add(ropeRing);

  // 3D Wooden Stumps + Bails at North & South Ends of the 22-Yard Center Pitch
  [-11.0, 11.0].forEach((sz) => {
    for (const sx of [-0.14, 0, 0.14]) {
      const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.72, 8), woodMat);
      stump.position.set(crX + sx, 0.39, crZ + sz);
      group.add(stump);
    }
    const bail = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.3, 6), woodMat);
    bail.rotation.z = Math.PI / 2;
    bail.position.set(crX, 0.76, crZ + sz);
    group.add(bail);
  });

  // North & South White Sightscreens
  [-56.0, 56.0].forEach((sz) => {
    const ss = new THREE.Mesh(new THREE.BoxGeometry(14, 4.4, 0.45), whiteMat);
    ss.position.set(crX, 2.2, crZ + sz);
    ss.castShadow = true;
    group.add(ss);
    collisionManager.addCenteredBox(crX, 2.2, crZ + sz, 14, 4.4, 0.5, 'exterior', 'Cricket Sightscreen');
  });

  // West Cricket Pavilion Clubhouse + Digital Cricket Scoreboard
  const pav = new THREE.Mesh(new THREE.BoxGeometry(8.5, 6.2, 24), navyMat);
  pav.position.set(crX - 58, 3.1, crZ);
  pav.castShadow = true;
  group.add(pav);
  collisionManager.addCenteredBox(crX - 58, 3.1, crZ, 8.5, 6.2, 24, 'exterior', 'Cricket Pavilion');

  const crScoreSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, 3.4, 14.0),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['VIT CRICKET OVAL', 'VIT XI  186 / 4  (18.2 OV)'], {
        width: 560, height: 140, bgColor: '#064e3b', textColor: '#fef08a', font: 'bold 28px monospace', borderColor: '#facc15',
      }),
    })
  );
  crScoreSign.position.set(crX - 53.5, 4.8, crZ);
  group.add(crScoreSign);

  addFloodlightTower(crX - 46, crZ - 42, 16.5);
  addFloodlightTower(crX + 46, crZ - 42, 16.5);
  addFloodlightTower(crX + 46, crZ + 42, 16.5);

  [
    [0.8, 9.6, Math.PI, false],
    [0.1, -13.0, 0, false],
    [-1.2, 14.0, Math.PI, false],
    [-22, 18, Math.PI / 2, true],
    [24, -22, -Math.PI / 2, false],
  ].forEach(([dx, dz, ry, isG], idx) => {
    const { root } = createCollegeStudent(isG, idx + 12);
    root.position.set(crX + dx, 0.04, crZ + dz);
    root.rotation.y = ry;
    group.add(root);
  });
  const crBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 })
  );
  crBall.position.set(crX, 0.8, crZ);
  crBall.userData.dynamic = true;
  group.add(crBall);
  animList.push({ mesh: crBall, cx: crX, cz: crZ, baseY: 0.3, ax: 1.5, az: 11.5, arc: 2.0, speed: 3.4 });

  // === 4. VIT MULTIPURPOSE INDOOR SPORTS ARENA EXTERIOR (cx = 328, cz = -316, 86m x 56m) ===
  const arX = 328;
  const arZ = -316;
  const arW = 86;
  const arD = 56;
  const arH = 13.0;
  const arenaWallMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.62 });
  const arBody = new THREE.Mesh(new THREE.BoxGeometry(arW, arH, arD), arenaWallMat);
  arBody.position.set(arX, arH / 2, arZ);
  arBody.castShadow = true;
  arBody.receiveShadow = true;
  group.add(arBody);
  collisionManager.addCenteredBox(arX, arH / 2, arZ, arW, arH, arD, 'exterior', 'VIT Indoor Sports Arena');

  // Sweeping External Steel Roof Arches + Detailed Clerestory & Facade Glass Bays
  for (let rx = arX - 36; rx <= arX + 36; rx += 12) {
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(arD * 0.52, 0.42, 8, 28, Math.PI),
      steelMat
    );
    rib.rotation.y = Math.PI / 2;
    rib.scale.set(1.0, 0.24, 1.0);
    rib.position.set(rx, arH - 0.5, arZ);
    rib.castShadow = true;
    group.add(rib);
  }
  const arWins = [];
  for (let wx = arX - 36; wx <= arX + 36; wx += 9) {
    if (Math.abs(wx - arX) < 6) continue;
    arWins.push({ x: wx, y: 8.6, z: arZ + arD / 2 + 0.02, ry: 0, w: 6.4, h: 3.4 });
    arWins.push({ x: wx, y: 8.6, z: arZ - arD / 2 - 0.02, ry: Math.PI, w: 6.4, h: 3.4 });
  }
  createDetailedWindowBatch(group, arWins, 0x334155);

  const arenaDoor = createDoubleDoorGate({ width: 5.8, height: 3.8, style: 'glass-brass' });
  arenaDoor.position.set(arX, 0.08, arZ + arD / 2 + 0.05);
  group.add(arenaDoor);

  const arenaSign = new THREE.Mesh(
    new THREE.PlaneGeometry(18.0, 2.2),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['VIT INDOOR SPORTS ARENA', 'BASKETBALL · BADMINTON · VOLLEYBALL · TABLE TENNIS'], {
        width: 720, height: 112, bgColor: '#0f172a', textColor: '#fef08a', font: 'bold 21px sans-serif', borderColor: '#38bdf8',
      }),
    })
  );
  arenaSign.position.set(arX, 5.2, arZ + arD / 2 + 0.16);
  group.add(arenaSign);

  const arenaPad = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.55, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  arenaPad.rotation.x = -Math.PI / 2;
  arenaPad.position.set(arX, 0.1, arZ + arD / 2 + 3.2);
  group.add(arenaPad);

  // === 5. VIT UNIVERSITY GYMNASIUM EXTERIOR (cx = 398, cz = -304, 38m x 26m) ===
  const gymX = 398;
  const gymZ = -304;
  const gymW = 38;
  const gymD = 26;
  const gymH = 6.8;
  const gymWallMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.56 });
  const gymOrangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.45 });
  const gymBody = new THREE.Mesh(new THREE.BoxGeometry(gymW, gymH, gymD), gymWallMat);
  gymBody.position.set(gymX, gymH / 2, gymZ);
  gymBody.castShadow = true;
  gymBody.receiveShadow = true;
  group.add(gymBody);
  collisionManager.addCenteredBox(gymX, gymH / 2, gymZ, gymW, gymH, gymD, 'exterior', 'VIT University Gymnasium');

  const gymCanopy = new THREE.Mesh(new THREE.BoxGeometry(gymW + 1.2, 0.45, gymD + 1.2), gymOrangeMat);
  gymCanopy.position.set(gymX, gymH + 0.1, gymZ);
  group.add(gymCanopy);

  const gymWins = [];
  for (let wx = gymX - 13; wx <= gymX + 13; wx += 6.5) {
    if (Math.abs(wx - gymX) < 3.5) continue;
    gymWins.push({ x: wx, y: 3.4, z: gymZ + gymD / 2 + 0.02, ry: 0, w: 5.0, h: 3.6 });
    gymWins.push({ x: wx, y: 3.4, z: gymZ - gymD / 2 - 0.02, ry: Math.PI, w: 5.0, h: 3.6 });
  }
  createDetailedWindowBatch(group, gymWins, 0x0f172a);

  const gymDoor = createDoubleDoorGate({ width: 4.2, height: 3.2, style: 'glass-brass' });
  gymDoor.position.set(gymX, 0.08, gymZ + gymD / 2 + 0.05);
  group.add(gymDoor);

  const gymSign = new THREE.Mesh(
    new THREE.PlaneGeometry(11.5, 1.65),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['VIT UNIVERSITY GYMNASIUM', 'CARDIO · WEIGHTS · LOCKERS'], {
        width: 560, height: 96, bgColor: '#0f172a', textColor: '#fb923c', font: 'bold 24px sans-serif', borderColor: '#f97316',
      }),
    })
  );
  gymSign.position.set(gymX, 4.9, gymZ + gymD / 2 + 0.16);
  group.add(gymSign);

  const gymPad = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.5, 24),
    new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide })
  );
  gymPad.rotation.x = -Math.PI / 2;
  gymPad.position.set(gymX, 0.1, gymZ + gymD / 2 + 3.0);
  group.add(gymPad);

  // === 6. OUTDOOR BASKETBALL, VOLLEYBALL & TENNIS MULTI-COURT PLAZA + CASCADING WATER CHANNEL ===
  // Outdoor Basketball Court (x: 298, z: -260)
  const obMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 14),
    new THREE.MeshStandardMaterial({ map: createBasketballCourtTexture(false), roughness: 0.72 })
  );
  obMesh.rotation.x = -Math.PI / 2;
  obMesh.position.set(298, 0.095, -260);
  group.add(obMesh);
  [-1, 1].forEach((dir) => {
    const hz = -260;
    const hx = 298 + dir * 11.4;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.4, 8), steelMat);
    p.position.set(hx, 1.7, hz);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.05, 1.7), whiteMat);
    b.position.set(hx - dir * 0.4, 3.15, hz);
    const r = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.03, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0xf97316 })
    );
    r.rotation.x = Math.PI / 2;
    r.position.set(hx - dir * 0.7, 2.85, hz);
    group.add(p, b, r);
    collisionManager.addCenteredBox(hx, 1.7, hz, 0.45, 3.4, 0.45, 'exterior', 'Outdoor Hoop');
  });

  // Outdoor Volleyball Court (x: 332, z: -260)
  const ovMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 11),
    new THREE.MeshStandardMaterial({ map: createVolleyballCourtTexture(false), roughness: 0.85 })
  );
  ovMesh.rotation.x = -Math.PI / 2;
  ovMesh.position.set(332, 0.095, -260);
  const ovNet = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 10.2), netMat);
  ovNet.position.set(332, 2.0, -260);
  group.add(ovMesh, ovNet);

  // Outdoor Tennis Court (x: 368, z: -260)
  const otMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 13),
    new THREE.MeshStandardMaterial({ map: createTennisCourtTexture(), roughness: 0.7 })
  );
  otMesh.rotation.x = -Math.PI / 2;
  otMesh.position.set(368, 0.095, -260);
  const otNet = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.92, 11.4), netMat);
  otNet.position.set(368, 0.56, -260);
  group.add(otMesh, otNet);

  // Decorative Landscaped Reflecting Water Channel & Jet Fountain between Gym & Aquatics Deck (x: 390..420, z: -262..-248)
  const chBounds = { minX: 390, maxX: 416, minZ: -265, maxZ: -249 };
  const chRim = new THREE.Mesh(new THREE.BoxGeometry(27.2, 0.72, 17.2), concreteMat);
  chRim.position.set(403, 0.36, -257);
  group.add(chRim);
  collisionManager.addCenteredBox(403, 0.36, -257, 27.2, 0.72, 17.2, 'exterior', 'Sports Plaza Fountain Basin');
  const chBed = new THREE.Mesh(
    new THREE.BoxGeometry(25.6, 0.12, 15.6),
    applyUnderwaterCaustics(
      new THREE.MeshStandardMaterial({ map: createPoolTileTexture(false, 8, 5), roughness: 0.35 }),
      waterSystem.sharedUniforms,
      0.72
    )
  );
  chBed.position.set(403, 0.72, -257);
  group.add(chBed);
  const chWaterMat = waterSystem.createWaterMaterial({
    shallowColor: 0x22d3ee,
    deepColor: 0x0e7490,
    waveAmp: 0.02,
    waveFreq: 1.5,
    isPool: false,
    bounds: chBounds,
  });
  const chWater = new THREE.Mesh(new THREE.PlaneGeometry(25.6, 15.6, 28, 18), chWaterMat);
  chWater.rotation.x = -Math.PI / 2;
  chWater.position.set(403, 0.86, -257);
  group.add(chWater);
  waterSystem.registerWaterVolume({
    id: 'sports-plaza-fountain',
    surfaceY: 0.86,
    bedY: 0.72,
    deepBedY: 0.72,
    bounds: chBounds,
    swimEnabled: false,
    canSubmerge: false,
    waveAmp: 0.02,
    waveFreq: 1.5,
  });
  // Animated Nozzle Jet Plumes along Reflecting Pool
  const fJets = [];
  for (let fx = 395; fx <= 411; fx += 8) {
    const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.45, 10), steelMat);
    noz.position.set(fx, 0.92, -257);
    const plume = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 2.1, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
    );
    plume.position.set(fx, 1.95, -257);
    noz.updateMatrix();
    plume.userData.dynamic = true;
    group.add(noz, plume);
    fJets.push({ mesh: plume, fx, fz: -257 });
  }

  // === 7. VIT OLYMPIC SWIMMING POOL & AQUATICS COMPLEX (x: 428..522, z: -362..-248) ===
  // Raised travertine Pool Deck Terrace at y = 2.40m so deep sunken pools stay cleanly above terrain y=0!
  const DECK_Y = 2.40;
  const SURF_Y = 2.32;
  const poolTexMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.62 });
  const deckStoneMat = new THREE.MeshStandardMaterial({ map: createBrickPaverTexture(12, 16), roughness: 0.65 });

  // Build raised deck perimeter aprons leaving exact openings for:
  // A. Olympic Pool (x: 438..466, z: -350..-294 -> 28m wide x 56m long!)
  // B. Diving Pool (x: 478..500, z: -346..-324 -> 22m wide x 22m long!)
  function addDeckSlab(minX, maxX, minZ, maxZ) {
    const w = maxX - minX;
    const d = maxZ - minZ;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, DECK_Y, d), deckStoneMat);
    m.position.set((minX + maxX) / 2, DECK_Y / 2, (minZ + maxZ) / 2);
    m.receiveShadow = true;
    group.add(m);
    collisionManager.addFloor(minX, maxX, minZ, maxZ, DECK_Y, 'exterior');
  }
  addDeckSlab(428, 438, -362, -252); // West Apron
  addDeckSlab(466, 478, -362, -252); // Center Divider Apron between Olympic & Diving Pools
  addDeckSlab(500, 522, -362, -252); // East Apron
  addDeckSlab(438, 466, -362, -350); // Olympic North Coping
  addDeckSlab(438, 466, -294, -252); // Olympic South Terrace
  addDeckSlab(478, 500, -362, -346); // Diving North Coping
  addDeckSlab(478, 500, -324, -252); // Diving South Terrace + Changerooms Plaza

  // Perimeter terrace retaining walls around South/West/East edges of Aquatics deck (with South Grand Staircase gap x: 460..484)
  collisionManager.addCenteredBox(444, 1.2, -252.2, 32, 2.4, 0.5, 'exterior', 'Pool Terrace Wall');
  collisionManager.addCenteredBox(503, 1.2, -252.2, 38, 2.4, 0.5, 'exterior', 'Pool Terrace Wall');
  collisionManager.addCenteredBox(428.2, 1.2, -307, 0.5, 2.4, 110, 'exterior', 'Pool Terrace Wall');
  collisionManager.addCenteredBox(521.8, 1.2, -307, 0.5, 2.4, 110, 'exterior', 'Pool Terrace Wall');
  collisionManager.addCenteredBox(475, 1.2, -361.8, 94, 2.4, 0.5, 'exterior', 'Pool Terrace Wall');

  // Grand Walkable Access Ramp / Stepped Stairway climbing from Plaza z = -244 up to Aquatics Deck z = -252 (y = 0 -> 2.40m)
  const accessSteps = 10;
  for (let s = 0; s < accessSteps; s++) {
    const f0 = s / accessSteps;
    const f1 = (s + 1) / accessSteps;
    const sy = f1 * DECK_Y;
    const sz = -244 - ((f0 + f1) / 2) * 8.0;
    const stMesh = new THREE.Mesh(new THREE.BoxGeometry(24, sy, 0.88), concreteMat);
    stMesh.position.set(472, sy / 2, sz);
    stMesh.receiveShadow = true;
    group.add(stMesh);
  }
  collisionManager.addRamp(460, 484, -252.2, -243.8, 'z', -243.8, -252.2, 0, DECK_Y, 'exterior');

  // Entrance Aquatics Signboard framing the South steps
  const aqSign = new THREE.Mesh(
    new THREE.BoxGeometry(15.0, 2.0, 0.35),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['VIT OLYMPIC AQUATICS COMPLEX', '50M SWIMMING POOL · DIVING WELL · LOCKERS & SHOWERS'], {
        width: 720, height: 100, bgColor: '#0369a1', textColor: '#fef08a', font: 'bold 21px sans-serif', borderColor: '#7dd3fc',
      }),
    })
  );
  aqSign.position.set(472, 4.4, -252.2);
  group.add(aqSign);

  // Shared helper to construct tiled submerged basin, drain channels, caustics & interactive shader water
  function buildSwimmingBasin({
    id,
    xMin,
    xMax,
    zMin,
    zMax,
    shallowBedY,
    deepBedY,
    slopeDirZ = 1,
    hasCompetitionLanes = true,
    hasShallowStairs = true,
  }) {
    const cx = (xMin + xMax) / 2;
    const cz = (zMin + zMax) / 2;
    const pw = xMax - xMin;
    const pd = zMax - zMin;

    // Sloped mosaic floor slab strictly ABOVE terrain y=0
    const floorGeom = new THREE.PlaneGeometry(pw, pd, 8, 16);
    floorGeom.rotateX(-Math.PI / 2);
    const posAttr = floorGeom.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const lz = posAttr.getZ(i);
      let t = (lz + pd / 2) / pd;
      if (slopeDirZ < 0) t = 1 - t;
      posAttr.setY(i, THREE.MathUtils.lerp(shallowBedY, deepBedY, t));
    }
    floorGeom.computeVertexNormals();
    const tileMat = applyUnderwaterCaustics(
      new THREE.MeshStandardMaterial({
        map: createPoolTileTexture(hasCompetitionLanes, Math.max(4, Math.round(pw / 4)), Math.max(4, Math.round(pd / 4))),
        roughness: 0.32,
      }),
      waterSystem.sharedUniforms,
      SURF_Y
    );
    const bed = new THREE.Mesh(floorGeom, tileMat);
    bed.position.set(cx, 0, cz);
    bed.receiveShadow = true;
    group.add(bed);
    collisionManager.addRamp(xMin, xMax, zMin, zMax, 'z', slopeDirZ > 0 ? zMin : zMax, slopeDirZ > 0 ? zMax : zMin, shallowBedY, deepBedY, 'exterior');

    // Tiled Vertical Pool Walls & Recessed Overflow Drainage Channels + Grates along all 4 sides
    const wallTileMat = applyUnderwaterCaustics(
      new THREE.MeshStandardMaterial({ map: createPoolTileTexture(false, 8, 2), roughness: 0.36 }),
      waterSystem.sharedUniforms,
      SURF_Y
    );
    const drainGrateMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.65, roughness: 0.3 });
    [
      [0.2, DECK_Y, pd, xMin + 0.1, DECK_Y / 2, cz],
      [0.2, DECK_Y, pd, xMax - 0.1, DECK_Y / 2, cz],
      [pw, DECK_Y, 0.2, cx, DECK_Y / 2, zMin + 0.1],
      [pw, DECK_Y, 0.2, cx, DECK_Y / 2, zMax - 0.1],
    ].forEach(([ww, wh, wd, wx, wy, wz]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(ww, wh, wd), wallTileMat);
      m.position.set(wx, wy, wz);
      group.add(m);
    });
    // Silver perimeter drain gutter grating on deck
    [
      [0.35, 0.04, pd + 0.8, xMin - 0.35, DECK_Y + 0.02, cz],
      [0.35, 0.04, pd + 0.8, xMax + 0.35, DECK_Y + 0.02, cz],
      [pw + 0.8, 0.04, 0.35, cx, DECK_Y + 0.02, zMin - 0.35],
      [pw + 0.8, 0.04, 0.35, cx, DECK_Y + 0.02, zMax + 0.35],
    ].forEach(([gw, gh, gd, gx, gy, gz]) => {
      const g = new THREE.Mesh(new THREE.BoxGeometry(gw, gh, gd), drainGrateMat);
      g.position.set(gx, gy, gz);
      group.add(g);
    });

    // Underwater Glow Strips inside Pool Walls (for night & underwater ambience!)
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });
    for (let lz = zMin + 6; lz <= zMax - 6; lz += 10) {
      const lStrip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 1.4), glowMat);
      lStrip.position.set(xMin + 0.18, shallowBedY + 0.5, lz);
      const rStrip = lStrip.clone();
      rStrip.position.x = xMax - 0.18;
      group.add(lStrip, rStrip);
    }

    // Shallow End Walk-In Pool Steps (zMax end when slopeDirZ < 0)
    const exitPads = [];
    if (hasShallowStairs) {
      const stepEndZ = slopeDirZ < 0 ? zMax : zMin;
      const intoDir = slopeDirZ < 0 ? -1 : 1;
      for (let st = 0; st < 4; st++) {
        const sy = DECK_Y - (st + 1) * ((DECK_Y - shallowBedY) / 4);
        const sz = stepEndZ + intoDir * (0.6 + st * 0.7);
        const sMesh = new THREE.Mesh(new THREE.BoxGeometry(6.0, sy, 0.72), wallTileMat);
        sMesh.position.set(xMin + 3.8, sy / 2, sz);
        group.add(sMesh);
      }
      collisionManager.addRamp(
        xMin + 0.8,
        xMin + 6.8,
        Math.min(stepEndZ, stepEndZ + intoDir * 3.0),
        Math.max(stepEndZ, stepEndZ + intoDir * 3.0),
        'z',
        stepEndZ + intoDir * 3.0,
        stepEndZ,
        shallowBedY,
        DECK_Y,
        'exterior'
      );
    }

    // Stainless Chrome Pool Ladders on West & East sides (mapped to water exitPads!)
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.14 });
    [zMin + 6, cz, zMax - 6].forEach((lz) => {
      [
        { x: xMin + 0.28, outX: -0.35 },
        { x: xMax - 0.28, outX: 0.35 },
      ].forEach(({ x, outX }) => {
        const railL = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 8), chromeMat);
        railL.position.set(x, SURF_Y + 0.05, lz - 0.35);
        const railR = railL.clone();
        railR.position.z = lz + 0.35;
        const topArcL = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.03, 6, 10, Math.PI), chromeMat);
        topArcL.position.set(x + outX * 0.5, DECK_Y + 0.65, lz - 0.35);
        const topArcR = topArcL.clone();
        topArcR.position.z = lz + 0.35;
        group.add(railL, railR, topArcL, topArcR);
        exitPads.push({ x, z: lz, r: 1.25 });
      });
    });

    // Dynamic Custom GLSL Shader Water Surface
    const bounds = { minX: xMin, maxX: xMax, minZ: zMin, maxZ: zMax };
    const waterMat = waterSystem.createWaterMaterial({
      shallowColor: 0x38d9f5,
      deepColor: 0x03507a,
      waveAmp: 0.038,
      waveFreq: 1.15,
      isPool: true,
      slopeDirZ,
      bounds,
    });
    const waterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(pw, pd, Math.min(48, Math.round(pw * 1.5)), Math.min(64, Math.round(pd * 1.3))),
      waterMat
    );
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.set(cx, SURF_Y, cz);
    group.add(waterMesh);

    waterSystem.registerWaterVolume({
      id,
      surfaceY: SURF_Y,
      bedY: shallowBedY,
      deepBedY,
      slopeDirZ,
      bounds,
      swimEnabled: true,
      canSubmerge: true,
      waveAmp: 0.038,
      waveFreq: 1.15,
      exitPads,
    });

    return { cx, cz, pw, pd, bounds };
  }

  // A. Olympic 50m Lap Pool (`x: 438..466, z: -350..-294`, shallow South -> deep North)
  const olympic = buildSwimmingBasin({
    id: 'olympic-lap-pool',
    xMin: 438,
    xMax: 466,
    zMin: -350,
    zMax: -294,
    shallowBedY: 1.18,
    deepBedY: 0.14,
    slopeDirZ: -1,
    hasCompetitionLanes: true,
    hasShallowStairs: true,
  });

  // Floating Wave-Breaker Lane Lines (single InstancedMesh draw call) & 5 Competition Starting Blocks
  const laneColors = [0xef4444, 0xf8fafc, 0x2563eb, 0xfacc15];
  const floatGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.35, 8);
  floatGeo.rotateX(Math.PI / 2);
  const floatPoints = [];
  for (let l = 1; l <= 5; l++) {
    const lx = 438 + l * (28 / 6);
    for (let lz = -347; lz <= -297; lz += 2.2) {
      floatPoints.push({ lx, lz, cIdx: Math.abs(l + Math.round(lz)) % laneColors.length });
    }
    const startBlk = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.45, 0.75), whiteMat);
    startBlk.position.set(lx - 2.3, DECK_Y + 0.225, -293.4);
    group.add(startBlk);
  }
  const laneFloatInst = new THREE.InstancedMesh(
    floatGeo,
    new THREE.MeshStandardMaterial({ roughness: 0.35 }),
    floatPoints.length
  );
  const fDummy = new THREE.Object3D();
  const fCol = new THREE.Color();
  floatPoints.forEach((fp, idx) => {
    fDummy.position.set(fp.lx, SURF_Y + 0.01, fp.lz);
    fDummy.updateMatrix();
    laneFloatInst.setMatrixAt(idx, fDummy.matrix);
    laneFloatInst.setColorAt(idx, fCol.setHex(laneColors[fp.cIdx]));
  });
  laneFloatInst.instanceMatrix.needsUpdate = true;
  if (laneFloatInst.instanceColor) laneFloatInst.instanceColor.needsUpdate = true;
  group.add(laneFloatInst);

  // B. Deep Diving Pool (`x: 478..500, z: -346..-324`, full 2.20m deep!)
  const diving = buildSwimmingBasin({
    id: 'olympic-diving-pool',
    xMin: 478,
    xMax: 500,
    zMin: -346,
    zMax: -324,
    shallowBedY: 0.14,
    deepBedY: 0.14,
    slopeDirZ: 1,
    hasCompetitionLanes: false,
    hasShallowStairs: false,
  });

  // 1m & 3m Flexible Diving Boards + Walkable Access Ramp on North End of Diving Pool (z: -355..-345)
  const springDeckY = DECK_Y + 2.2; // 4.60m -> ~2.3m above water
  const divPlatform = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.3, 6.0), concreteMat);
  divPlatform.position.set(489, springDeckY - 0.15, -349.5);
  divPlatform.castShadow = true;
  group.add(divPlatform);
  collisionManager.addFloor(484, 494, -352.5, -346.5, springDeckY, 'exterior');
  collisionManager.addRamp(480, 484, -352.5, -346.5, 'x', 480, 484, DECK_Y, springDeckY, 'exterior');
  // Visual ramp stairs from West side up onto Diving Platform
  for (let s = 0; s < 8; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.28, 3.6), concreteMat);
    step.position.set(480.2 + s * 0.5, DECK_Y + (s + 0.5) * 0.275, -349.5);
    group.add(step);
  }
  // 2 Springboards extending cleanly out over Diving Pool water (walkable!)
  [486.5, 491.5].forEach((bx, idx) => {
    const boardY = idx === 0 ? DECK_Y + 1.0 : springDeckY;
    const sb = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 4.6), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 }));
    sb.position.set(bx, boardY - 0.06, -345.6);
    sb.castShadow = true;
    group.add(sb);
    collisionManager.addFloor(bx - 0.5, bx + 0.5, -348.0, -343.2, boardY, 'exterior');
  });

  // Buoyant Floating Props inside BOTH Olympic Pool & Diving Well (Beach Balls, Lifebuoys, Kickboards)!
  const kickMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.38 });
  [
    { x: 446, z: -310, bounds: olympic.bounds, r: 0.38, kind: 'ball' },
    { x: 458, z: -322, bounds: olympic.bounds, r: 0.34, kind: 'ball' },
    { x: 452, z: -302, bounds: olympic.bounds, r: 0.40, kind: 'ring' },
    { x: 444, z: -332, bounds: olympic.bounds, r: 0.25, kind: 'kickboard' },
    { x: 486, z: -334, bounds: diving.bounds, r: 0.36, kind: 'ball' },
    { x: 493, z: -330, bounds: diving.bounds, r: 0.42, kind: 'ring' },
  ].forEach((fp) => {
    let mesh;
    if (fp.kind === 'ball') {
      mesh = createBeachBallMesh(fp.r);
    } else if (fp.kind === 'ring') {
      mesh = new THREE.Mesh(new THREE.TorusGeometry(fp.r, 0.13, 10, 20), ringMat);
      mesh.rotation.x = Math.PI / 2;
    } else {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.54), kickMat);
    }
    mesh.position.set(fp.x, SURF_Y + 0.12, fp.z);
    mesh.castShadow = true;
    mesh.userData.dynamic = true;
    group.add(mesh);
    waterSystem.registerBuoyantObject({
      mesh,
      radius: fp.r,
      buoyancy: 22.0,
      bounds: fp.bounds,
      surfaceY: SURF_Y,
      waveAmp: 0.038,
      waveFreq: 1.15,
    });
  });

  // Lifeguard High Chair + Safety Lifebuoy Stands + Sun Loungers + Outdoor Showers + Changing Pavilion
  const lgChair = new THREE.Group();
  lgChair.position.set(470, DECK_Y, -320);
  const lgBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 2.1, 8), whiteMat);
  lgBase.position.y = 1.05;
  const lgSeat = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.12, 0.75), crimsonMat);
  lgSeat.position.y = 2.1;
  const lgRing = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.1, 8, 16), ringMat);
  lgRing.position.set(0.65, 1.35, 0);
  lgRing.rotation.y = Math.PI / 2;
  lgChair.add(lgBase, lgSeat, lgRing);
  group.add(lgChair);
  collisionManager.addCenteredBox(470, DECK_Y + 1.0, -320, 1.0, 2.2, 1.0, 'exterior', 'Lifeguard Chair');

  // Sun Loungers along East Deck & South Terrace
  const loungerCloth = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.65 });
  for (let lz = -316; lz <= -274; lz += 7) {
    const lBed = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.28, 2.1), woodMat);
    lBed.position.set(506, DECK_Y + 0.25, lz);
    const lMat = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 1.95), loungerCloth);
    lMat.position.set(506, DECK_Y + 0.42, lz);
    group.add(lBed, lMat);
    collisionManager.addCenteredBox(506, DECK_Y + 0.3, lz, 0.9, 0.6, 2.1, 'exterior', 'Poolside Lounger');
  }

  // Aquatics Changing Rooms & Poolside Showers Pavilion (x: 482..516, z: -292..-266 on the DECK_Y!)
  const aqPav = new THREE.Mesh(new THREE.BoxGeometry(28, 4.4, 18), poolTexMat);
  aqPav.position.set(502, DECK_Y + 2.2, -280);
  aqPav.castShadow = true;
  group.add(aqPav);
  collisionManager.addCenteredBox(502, DECK_Y + 2.2, -280, 28, 4.4, 18, 'exterior', 'Pool Changing Pavilion');
  const aqRoof = new THREE.Mesh(new THREE.BoxGeometry(29.2, 0.35, 19.2), navyMat);
  aqRoof.position.set(502, DECK_Y + 4.5, -280);
  const aqPavSign = new THREE.Mesh(
    new THREE.PlaneGeometry(11.0, 1.4),
    new THREE.MeshBasicMaterial({
      map: createSignTexture('POOL CHANGING ROOMS · SHOWERS · LOCKERS', {
        width: 560, height: 80, bgColor: '#0f172a', textColor: '#7dd3fc', font: 'bold 20px sans-serif',
      }),
    })
  );
  aqPavSign.position.set(487.9, DECK_Y + 3.2, -280);
  aqPavSign.rotation.y = -Math.PI / 2;
  group.add(aqRoof, aqPavSign);

  // Open-air Poolside Rinse Showers mounted on West facade of Changing Pavilion
  const showerHeads = [
    [487.2, -286],
    [487.2, -280],
    [487.2, -274],
  ];
  const sprayMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.45 });
  showerHeads.forEach(([sx, sz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.3, 8), steelMat);
    col.position.set(sx, DECK_Y + 1.15, sz);
    const mist = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.9, 10, 1, true), sprayMat);
    mist.position.set(sx - 0.35, DECK_Y + 1.15, sz);
    group.add(col, mist);
  });

  // Aquatics Overhead Floodlight Towers
  addFloodlightTower(432, -356, 14.5);
  addFloodlightTower(516, -356, 14.5);
  addFloodlightTower(432, -260, 14.5);

  // Botanical Perimeter Trees framing Sports World Boulevard
  addInstancedForest(
    group,
    collisionManager,
    [
      { x: 266, z: -240, scale: 1.05, kind: 'broadleaf' },
      { x: 266, z: -282, scale: 1.1, kind: 'palm' },
      { x: 422, z: -278, scale: 1.05, kind: 'palm' },
      { x: 422, z: -340, scale: 1.1, kind: 'broadleaf' },
      { x: 144, z: -242, scale: 1.12, kind: 'broadleaf' },
      { x: 144, z: -348, scale: 1.15, kind: 'broadleaf' },
    ],
    { addCollider: true, label: 'Sports Boulevard Tree' }
  );

  // Dynamic Update: Animated Balls + Reflecting Pool Fountain Splashes
  let fSplashCd = 0;
  group.userData.update = (dt, time) => {
    for (let i = 0; i < animList.length; i++) {
      const a = animList[i];
      const s = Math.sin(time * a.speed + i);
      a.mesh.position.x = a.cx + s * a.ax;
      a.mesh.position.z = a.cz + Math.cos(time * a.speed * 0.8 + i) * a.az;
      a.mesh.position.y = a.baseY + Math.abs(Math.cos(time * a.speed + i)) * a.arc;
      a.mesh.rotation.y += dt * 3.2;
    }
    fSplashCd -= dt;
    for (let i = 0; i < fJets.length; i++) {
      const fj = fJets[i];
      const sc = 0.85 + 0.25 * Math.sin(time * 5.0 + i);
      fj.mesh.scale.set(1, sc, 1);
      if (fSplashCd <= 0) {
        waterSystem.spawnRipple(fj.fx, fj.fz, 0.45);
      }
    }
    if (fSplashCd <= 0) fSplashCd = 0.45;
  };

  return {
    group,
    triggers: [
      {
        id: 'sports-arena-enter',
        position: new THREE.Vector3(arX, 0, arZ + arD / 2 + 3.2),
        radius: 3.4,
        label: 'Enter VIT Indoor Sports Arena (Basketball · Badminton · Volleyball · TT)',
        action: 'enter-interior',
        targetInterior: 'sportsArena',
        returnSpawn: new THREE.Vector3(arX, 0, arZ + arD / 2 + 6.5),
      },
      {
        id: 'vit-gym-enter',
        position: new THREE.Vector3(gymX, 0, gymZ + gymD / 2 + 3.0),
        radius: 3.2,
        label: 'Enter VIT University Gymnasium',
        action: 'enter-interior',
        targetInterior: 'vitGym',
        returnSpawn: new THREE.Vector3(gymX, 0, gymZ + gymD / 2 + 6.2),
      },
    ],
    landmarks: [
      { name: 'VIT Football Stadium & Track', x: stX, z: stZ, w: 164, d: 108, color: '#a84432' },
      { name: 'VIT Cricket Oval', x: crX, z: crZ, w: 106, d: 106, color: '#2e7d32', isCircle: true },
      { name: 'Indoor Sports Arena', x: arX, z: arZ, w: arW, d: arD, color: '#0284c7' },
      { name: 'VIT Gymnasium', x: gymX, z: gymZ, w: gymW, d: gymD, color: '#ea580c' },
      { name: 'Olympic Swimming Pool', x: 472, z: -312, w: 86, d: 96, color: '#0ea5e9' },
    ],
  };
}
