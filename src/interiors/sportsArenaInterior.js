import * as THREE from 'three';
import { buildStairFlightWithRailings } from '../core/stairs.js';
import { createSignTexture } from '../core/textures.js';
import { createDoubleDoorGate, createHingedDoor } from '../core/doors.js';
import {
  createBadmintonCourtTexture,
  createBasketballCourtTexture,
  createVolleyballCourtTexture,
} from '../core/sportsTextures.js';
import { addCorridorWaterDispenser, addWashroomPolish } from './labBuilder.js';

function createScoreboardTexture(title, home, away, period) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 240);

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 44);

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 28px monospace';
  ctx.fillText(home, 128, 125);
  ctx.fillStyle = '#fb7185';
  ctx.fillText(away, 384, 125);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 54px monospace';
  ctx.fillText('84  :  78', 256, 130);

  ctx.fillStyle = '#22c55e';
  ctx.font = 'bold 24px monospace';
  ctx.fillText(period, 256, 206);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the Massive 2-Level VIT Multipurpose Indoor Sports Arena (92m x 62m x 13.5m):
 * - Soaring arched steel-truss hall roof, structural piers, clerestory glazing & LED rigs
 * - Center Championship Basketball Court (glossy maple, glass backboards, jumbotron & bleachers)
 * - West Hall: 3 Championship Badminton Courts (nets, rackets, shuttlecocks & seating)
 * - North-East Hall: Indoor Volleyball Court (antenna net, markings, coach & spectator seating)
 * - South-East Hall: 4 Competition Table Tennis Tables (nets, paddles, balls & barriers)
 * - Grand Entrance Reception, Men's & Women's Changing Rooms with Lockers & Washrooms,
 *   Hydration Stations, Staircases & Mezzanine Spectator Skywalk with Elevator.
 */
export function buildSportsArenaInterior(collisionManager) {
  const G = 'sportsArena';
  const group = new THREE.Group();
  group.name = 'SportsArenaInterior';
  group.visible = false;

  const W = 92;
  const D = 62;
  const wallH = 13.5;

  const concFloorMat = new THREE.MeshStandardMaterial({ color: 0xcbd2da, roughness: 0.52, metalness: 0.08 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe6ebf2, roughness: 0.72 });
  const navyWallMat = new THREE.MeshStandardMaterial({ color: 0x16243b, roughness: 0.62 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.34 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.16 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    roughness: 0.06,
    metalness: 0.1,
    transparent: true,
    opacity: 0.42,
    clearcoat: 1.0,
  });
  const oakMat = new THREE.MeshStandardMaterial({ color: 0x8a5832, roughness: 0.56 });
  const redSeatMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.55 });
  const blueSeatMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.55 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  const netMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    transparent: true,
    opacity: 0.7,
    side: THREE.DoubleSide,
  });
  const orangeRimMat = new THREE.MeshStandardMaterial({ color: 0xea580c, metalness: 0.45, roughness: 0.35 });
  const blackRubberMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.6 });
  const ledEmissiveMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff8eb, emissiveIntensity: 1.0 });

  function addBox(w, h, d, x, y, z, mat = wallMat, collide = true, label = 'Arena Structure') {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    group.add(m);
    if (collide) collisionManager.addCenteredBox(x, y, z, w, h, d, G, label);
    return m;
  }

  function addSlab(xMin, xMax, zMin, zMax, y, mat = concFloorMat) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(xMax - xMin, 0.24, zMax - zMin), mat);
    m.position.set((xMin + xMax) / 2, y - 0.12, (zMin + zMax) / 2);
    m.receiveShadow = true;
    group.add(m);
    collisionManager.addFloor(xMin, xMax, zMin, zMax, y, G);
  }

  // Ground Slab
  addSlab(-W / 2, W / 2, -D / 2, D / 2, 0, concFloorMat);

  // Perimeter Walls & Clerestory High Windows
  addBox(W, wallH, 0.5, 0, wallH / 2, -D / 2, wallMat);
  addBox(0.5, wallH, D, -W / 2, wallH / 2, 0, wallMat);
  addBox(0.5, wallH, D, W / 2, wallH / 2, 0, wallMat);
  // South Entrance Wall with 6.5m Main Portal Opening
  addBox((W - 6.5) / 2, wallH, 0.5, -W / 4 - 1.625, wallH / 2, D / 2, wallMat);
  addBox((W - 6.5) / 2, wallH, 0.5, W / 4 + 1.625, wallH / 2, D / 2, wallMat);
  addBox(6.5, wallH - 3.8, 0.5, 0, 3.8 + (wallH - 3.8) / 2, D / 2, wallMat);

  // Structural Concrete Pilasters & Arched Bowstring Steel Roof Trusses + Stadium High-Bay LEDs
  for (let tx = -42; tx <= 42; tx += 12) {
    addBox(0.7, wallH, 0.7, tx, wallH / 2, -D / 2 + 0.5, steelMat, true, 'Arena Pillar');
    addBox(0.7, wallH, 0.7, tx, wallH / 2, D / 2 - 0.5, steelMat, true, 'Arena Pillar');
    // Lower & Upper Truss Chords + Cross Webs
    addBox(0.32, 0.35, D, tx, wallH - 1.4, 0, steelMat, false);
    addBox(0.38, 0.42, D, tx, wallH - 0.3, 0, steelMat, false);
    for (let wz = -24; wz <= 24; wz += 12) {
      const diag = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 1.8), steelMat);
      diag.position.set(tx, wallH - 0.85, wz);
      diag.rotation.x = 0.65;
      group.add(diag);
    }
    if (Math.abs(tx) <= 36) {
      for (const lz of [-14, 4]) {
        const fixture = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 0.7), ledEmissiveMat);
        fixture.position.set(tx, wallH - 1.62, lz);
        group.add(fixture);
      }
    }
  }
  // Roof Deck + Longitudinal Clerestory Light Strips
  addBox(W, 0.35, D, 0, wallH + 0.1, 0, navyWallMat, false);
  group.add(new THREE.AmbientLight(0xf1f5f9, 0.22));
  [[-26, -8], [0, -2], [26, -8], [0, 18]].forEach(([lx, lz]) => {
    const pt = new THREE.PointLight(0xfffcf5, 42, 48, 1.25);
    pt.position.set(lx, 11.2, lz);
    group.add(pt);
  });

  // === UPPER SPECTATOR MEZZANINE SKYWALK (North Balcony z: -30.6..-22 + East Corridor x: 40.5..45.5, y = 4.6) ===
  const MEZZ_Y = 4.6;
  addSlab(-45.5, 45.5, -30.5, -22.2, MEZZ_Y, concFloorMat);
  addSlab(40.5, 45.5, -22.2, 16.5, MEZZ_Y, concFloorMat);
  // Glass & steel safety balustrade along mezzanine overlook
  addBox(86, 1.05, 0.1, -2.5, MEZZ_Y + 0.52, -22.2, glassMat, true, 'Mezzanine Rail');
  addBox(86, 0.08, 0.14, -2.5, MEZZ_Y + 1.06, -22.2, chromeMat, false);
  addBox(0.1, 1.05, 38.5, 40.5, MEZZ_Y + 0.52, -3.0, glassMat, true, 'Mezzanine Rail');
  addBox(0.14, 0.08, 38.5, 40.5, MEZZ_Y + 1.06, -3.0, chromeMat, false);

  // Staircase connecting Main Floor -> Upper Mezzanine along East Wall (x = 41..44.8, z = 16.5..27)
  buildStairFlightWithRailings(group, collisionManager, 41.2, 44.6, 26.8, 16.5, 0, MEZZ_Y, G, 16);

  // Glass Spectator Elevator (x = 43.2, z = -2.0) cycling F1 <-> Mezzanine
  const liftCab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 9.2, 2.4), glassMat);
  liftCab.position.set(44.0, 4.6, -2.0);
  group.add(liftCab);
  collisionManager.addCenteredBox(44.0, 4.6, -2.0, 2.4, 9.2, 2.4, G, 'Arena Elevator Shaft');

  const liftTriggers = [
    {
      id: 'arena-lift-0',
      position: new THREE.Vector3(41.8, 0, -2.0),
      radius: 2.2,
      label: 'Take Arena Elevator to Upper Mezzanine Gallery',
      action: 'use-lift',
      targetPos: new THREE.Vector3(42.5, MEZZ_Y, 1.8),
    },
    {
      id: 'arena-lift-1',
      position: new THREE.Vector3(42.5, MEZZ_Y, -2.0),
      radius: 2.2,
      label: 'Take Arena Elevator to Ground Court Floor',
      action: 'use-lift',
      targetPos: new THREE.Vector3(41.8, 0, 1.8),
    },
  ];
  [0, MEZZ_Y].forEach((py, idx) => {
    const pad = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.15, 20),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(idx === 0 ? 41.8 : 42.5, py + 0.04, -2.0);
    group.add(pad);
  });

  // === 1. CHAMPIONSHIP BASKETBALL ARENA (CENTER COURT: cx = 0, cz = -2, 28m x 15m) ===
  const bFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(29.5, 16.5),
    new THREE.MeshPhysicalMaterial({
      map: createBasketballCourtTexture(true),
      roughness: 0.22,
      metalness: 0.05,
      clearcoat: 0.55,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.4,
    })
  );
  bFloor.rotation.x = -Math.PI / 2;
  bFloor.position.set(0, 0.025, -2.0);
  bFloor.receiveShadow = true;
  group.add(bFloor);

  // Two Hydraulic Basketball Hoops & Clear Glass Backboards (at x = ±14.2, z = -2.0)
  [-1, 1].forEach((dir) => {
    const hx = dir * 14.3;
    const hoop = new THREE.Group();
    hoop.position.set(hx, 0, -2.0);
    hoop.rotation.y = dir > 0 ? -Math.PI / 2 : Math.PI / 2;

    const padBase = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.25, 2.0), blueSeatMat);
    padBase.position.set(0, 0.625, -0.75);
    const mast = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.3, 0.28), steelMat);
    mast.position.set(0, 1.65, -0.55);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 1.85), steelMat);
    arm.position.set(0, 3.35, 0.3);
    arm.rotation.x = -0.14;
    const backboard = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.15, 0.06), glassMat);
    backboard.position.set(0, 3.55, 1.12);
    const bFrame = new THREE.Mesh(new THREE.BoxGeometry(1.92, 1.22, 0.03), whiteMat);
    bFrame.position.set(0, 3.55, 1.09);
    const sqTarget = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.48, 0.02), whiteMat);
    sqTarget.position.set(0, 3.45, 1.15);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.028, 10, 20), orangeRimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, 3.05, 1.44);
    const netCone = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.44, 14, 1, true), netMat);
    netCone.position.set(0, 2.83, 1.44);
    hoop.add(padBase, mast, arm, bFrame, backboard, sqTarget, rim, netCone);
    group.add(hoop);
    collisionManager.addCenteredBox(hx + dir * 0.7, 1.6, -2.0, 1.5, 3.4, 2.0, G, 'Basketball Stanchion');
  });

  // Overhead 4-Sided Suspended Jumbotron LED Scoreboard above Center Court
  const jumbotron = new THREE.Group();
  jumbotron.position.set(0, 8.8, -2.0);
  const jScoreMat = new THREE.MeshBasicMaterial({
    map: createScoreboardTexture('VIT INDOOR CHAMPIONSHIP', 'VIT', 'GUEST', 'Q4  02:14  |  SHOT 18'),
  });
  const jCore = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.3, 4.8), navyWallMat);
  jumbotron.add(jCore);
  [
    [0, 0, 2.43, 0],
    [0, 0, -2.43, Math.PI],
    [2.43, 0, 0, Math.PI / 2],
    [-2.43, 0, 0, -Math.PI / 2],
  ].forEach(([jx, jy, jz, jry]) => {
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.0), jScoreMat);
    scr.position.set(jx, jy, jz);
    scr.rotation.y = jry;
    jumbotron.add(scr);
  });
  // Steel suspension cables from roof trusses
  [-2.0, 2.0].forEach((cx) => {
    [-2.0, 2.0].forEach((cz) => {
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 4.0, 6), chromeMat);
      cable.position.set(cx, 2.9, cz);
      jumbotron.add(cable);
    });
  });
  group.add(jumbotron);

  // North Tiered Spectator Bleachers overlooking Center Basketball Court (`x: -14..14, z: -18..-11.5`)
  const bleacherSeatGeo = new THREE.BoxGeometry(0.46, 0.34, 0.44);
  const seatCount = 5 * 24;
  const seatInst = new THREE.InstancedMesh(bleacherSeatGeo, blueSeatMat, seatCount);
  const dummy = new THREE.Object3D();
  let sIdx = 0;
  for (let tier = 0; tier < 5; tier++) {
    const ty = tier * 0.48 + 0.24;
    const tz = -12.0 - tier * 1.15;
    addBox(28.0, 0.48, 1.12, 0, ty, tz, concFloorMat, tier === 0, 'Spectator Bleachers');
    for (let sx = -12.5; sx <= 12.5 && sIdx < seatCount; sx += 1.08) {
      dummy.position.set(sx, ty + 0.36, tz + 0.12);
      dummy.updateMatrix();
      seatInst.setMatrixAt(sIdx++, dummy.matrix);
    }
  }
  seatInst.count = sIdx;
  seatInst.instanceMatrix.needsUpdate = true;
  group.add(seatInst);

  // Team Dugout Benches South of Basketball Court
  [-6.5, 6.5].forEach((bx) => {
    addBox(4.2, 0.44, 0.55, bx, 0.22, 8.2, oakMat, true, 'Team Bench');
  });

  // Animated Basketball on Center Court
  const animBalls = [];
  const bBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.55 })
  );
  bBall.position.set(0, 1.2, -2.0);
  group.add(bBall);
  animBalls.push({ mesh: bBall, cx: 0, cz: -2.0, baseY: 0.2, ax: 6.5, az: 1.5, arc: 2.3, speed: 2.8 });

  // === 2. WEST HALL: 3 CHAMPIONSHIP BADMINTON COURTS (x = -40, -31.5, -23; cz = -8) ===
  const badmFloorMat = new THREE.MeshStandardMaterial({
    map: createBadmintonCourtTexture(),
    roughness: 0.58,
  });
  const badmRacketRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.5, roughness: 0.3 });
  const badmRacketBlue = new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.5, roughness: 0.3 });
  const corkMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });

  function addBadmintonRacket(x, y, z, rz, mat) {
    const rg = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.24, 8), blackRubberMat);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.26, 6), chromeMat);
    shaft.position.y = 0.24;
    const head = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.011, 6, 18), mat);
    head.scale.set(0.86, 1.18, 1.0);
    head.position.y = 0.49;
    const strings = new THREE.Mesh(
      new THREE.CircleGeometry(0.10, 12),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.32, side: THREE.DoubleSide })
    );
    strings.scale.set(0.86, 1.18, 1.0);
    strings.position.y = 0.49;
    rg.add(handle, shaft, head, strings);
    rg.position.set(x, y, z);
    rg.rotation.set(0.25, 0.3, rz);
    group.add(rg);
  }

  function addShuttlecock(x, y, z) {
    const sc = new THREE.Group();
    const cork = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), corkMat);
    const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.068, 8, 1, true), corkMat);
    skirt.position.y = 0.04;
    sc.add(cork, skirt);
    sc.position.set(x, y, z);
    group.add(sc);
    return sc;
  }

  [-40.0, -31.5, -23.0].forEach((cx, idx) => {
    const cz = -7.0;
    const cMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 14.0), badmFloorMat);
    cMesh.rotation.x = -Math.PI / 2;
    cMesh.position.set(cx, 0.025, cz);
    cMesh.receiveShadow = true;
    group.add(cMesh);

    [-3.15, 3.15].forEach((px) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.58, 8), chromeMat);
      post.position.set(cx + px, 0.79, cz);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.08, 10), steelMat);
      base.position.set(cx + px, 0.04, cz);
      group.add(post, base);
    });
    const bNet = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 0.78), netMat);
    bNet.position.set(cx, 1.18, cz);
    const bTape = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.05, 0.03), whiteMat);
    bTape.position.set(cx, 1.56, cz);
    group.add(bNet, bTape);

    // Player rest bench beside court with rackets & shuttlecocks!
    addBox(0.55, 0.44, 2.8, cx - 3.6, 0.22, cz - 2.0, oakMat, true, 'Badminton Bench');
    addBadmintonRacket(cx - 3.5, 0.46, cz - 2.6, 1.38, idx % 2 === 0 ? badmRacketRed : badmRacketBlue);
    addBadmintonRacket(cx - 3.5, 0.46, cz - 1.5, 1.44, idx % 2 === 0 ? badmRacketBlue : badmRacketRed);
    const shuttle = addShuttlecock(cx, 1.8, cz);
    animBalls.push({ mesh: shuttle, cx, cz, baseY: 1.4, ax: 0.7, az: 4.2, arc: 1.35, speed: 3.6 + idx * 0.4 });
  });
  // West Badminton Spectator Bleachers along z = 4.5
  [-38, -26].forEach((bx) => {
    addBox(8.5, 0.48, 1.2, bx, 0.24, 4.5, redSeatMat, true, 'Badminton Spectator Bench');
  });

  // === 3. NORTH-EAST HALL: INDOOR VOLLEYBALL COURT (cx = 30.5, cz = -16.5, 18m x 9.6m) ===
  const vbFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(19.6, 11.2),
    new THREE.MeshStandardMaterial({ map: createVolleyballCourtTexture(true), roughness: 0.52 })
  );
  vbFloor.rotation.x = -Math.PI / 2;
  vbFloor.position.set(30.5, 0.025, -16.5);
  vbFloor.receiveShadow = true;
  group.add(vbFloor);

  [-5.2, 5.2].forEach((dz) => {
    const vPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.55, 10), blueSeatMat);
    vPost.position.set(30.5, 1.275, -16.5 + dz);
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.85, 6), redSeatMat);
    antenna.position.set(30.5, 2.65, -16.5 + dz * 0.9);
    group.add(vPost, antenna);
  });
  const vNetMesh = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 1.0), netMat);
  vNetMesh.rotation.y = Math.PI / 2;
  vNetMesh.position.set(30.5, 1.98, -16.5);
  const vTape = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 10.2), whiteMat);
  vTape.position.set(30.5, 2.46, -16.5);
  group.add(vNetMesh, vTape);

  // Volleyball umpire stand & team seating + animated volleyball
  addBox(0.85, 1.55, 0.85, 30.5, 0.775, -10.5, steelMat, true, 'Volleyball Umpire Stand');
  addBox(7.2, 0.48, 0.9, 30.5, 0.24, -9.4, blueSeatMat, true, 'Volleyball Spectator Seating');
  const vBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.45 })
  );
  vBall.position.set(30.5, 2.4, -16.5);
  group.add(vBall);
  animBalls.push({ mesh: vBall, cx: 30.5, cz: -16.5, baseY: 2.35, ax: 6.2, az: 1.0, arc: 1.9, speed: 3.1 });

  // === 4. SOUTH-EAST HALL: 4 TABLE TENNIS TABLES (NETS, PADDLES, BALLS & BARRIERS) ===
  const ttTopMat = new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.34, metalness: 0.08 });
  const paddleRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
  const pingBallMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.25 });

  function addTTPaddle(x, y, z, ry) {
    const pg = new THREE.Group();
    const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.014, 14), paddleRed);
    blade.position.y = 0;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.11, 8), oakMat);
    handle.rotation.z = Math.PI / 2;
    handle.position.x = -0.11;
    pg.add(blade, handle);
    pg.position.set(x, y, z);
    pg.rotation.y = ry;
    group.add(pg);
  }

  [
    [22.5, -1.5],
    [33.5, -1.5],
    [22.5, 6.2],
    [33.5, 6.2],
  ].forEach(([tx, tz], i) => {
    addBox(2.74, 0.06, 1.52, tx, 0.76, tz, ttTopMat, true, 'Table Tennis Table');
    addBox(2.1, 0.72, 1.15, tx, 0.36, tz, blackRubberMat, false);
    const tCenterLine = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.008, 0.02), whiteMat);
    tCenterLine.position.set(tx, 0.792, tz);
    const ttNet = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 0.16), netMat);
    ttNet.rotation.y = Math.PI / 2;
    ttNet.position.set(tx, 0.87, tz);
    // Surround barriers
    addBox(3.4, 0.72, 0.06, tx, 0.36, tz - 2.1, redSeatMat, true, 'TT Surround Barrier');
    addBox(3.4, 0.72, 0.06, tx, 0.36, tz + 2.1, redSeatMat, true, 'TT Surround Barrier');
    group.add(tCenterLine, ttNet);
    addTTPaddle(tx - 0.85, 0.80, tz + 0.42, 0.4);
    addTTPaddle(tx + 0.85, 0.80, tz - 0.42, -0.4);

    const pBall = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), pingBallMat);
    pBall.position.set(tx, 1.0, tz);
    group.add(pBall);
    animBalls.push({ mesh: pBall, cx: tx, cz: tz, baseY: 0.84, ax: 1.05, az: 0.25, arc: 0.42, speed: 5.5 + i * 0.6 });
  });
  addBox(8.0, 0.45, 0.8, 28.0, 0.225, 11.2, redSeatMat, true, 'TT Spectator Bench');

  // === 5. GRAND RECEPTION, TROPHY CASE, HYDRATION & CHANGING ROOMS (SOUTH WING z = 17..30.8) ===
  addBox(5.2, 1.06, 1.0, -7.8, 0.53, 24.5, oakMat, true, 'Arena Reception Desk');
  addBox(4.0, 2.2, 0.9, 7.8, 1.1, 24.5, glassMat, true, 'Trophy Cabinet');
  const trophyCup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.1, 0.45, 12),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.22 })
  );
  trophyCup.position.set(7.8, 1.35, 24.5);
  group.add(trophyCup);

  const arenaSign = new THREE.Mesh(
    new THREE.PlaneGeometry(10.5, 1.4),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['VIT INDOOR SPORTS ARENA', 'BASKETBALL • BADMINTON • VOLLEYBALL • TABLE TENNIS'], {
        width: 720, height: 112, bgColor: '#0f172a', textColor: '#fef08a', font: 'bold 22px sans-serif', borderColor: '#38bdf8',
      }),
    })
  );
  arenaSign.position.set(0, 4.4, 21.8);
  arenaSign.rotation.y = Math.PI;
  group.add(arenaSign);

  addCorridorWaterDispenser(group, collisionManager, -13.5, 0, 29.8, G);
  addCorridorWaterDispenser(group, collisionManager, 13.5, 0, 29.8, G);

  // Men's (West) & Women's (East) Changing Rooms & Lockers + Washrooms
  [
    { title: "MEN'S CHANGING & LOCKERS", xMin: -45.5, xMax: -31.0, signBg: '#1e3a8a', swingDir: 1 },
    { title: "WOMEN'S CHANGING & LOCKERS", xMin: 31.0, xMax: 45.5, signBg: '#9d174d', swingDir: -1 },
  ].forEach(({ title, xMin, xMax, signBg, swingDir }) => {
    const cx = (xMin + xMax) / 2;
    const sideW = (xMax - xMin - 2.2) / 2;
    addBox(sideW, 4.0, 0.22, xMin + sideW / 2, 2.0, 17.0, wallMat, true, 'Changing Room Wall');
    addBox(sideW, 4.0, 0.22, xMax - sideW / 2, 2.0, 17.0, wallMat, true, 'Changing Room Wall');
    addBox(2.2, 1.3, 0.22, cx, 3.35, 17.0, wallMat, true, 'Changing Room Lintel');
    addBox(0.22, 4.0, 13.8, swingDir > 0 ? xMax : xMin, 2.0, 23.9, wallMat, true, 'Changing Room Side Wall');

    const hd = createHingedDoor({
      width: 2.15, height: 2.65, wallThick: 0.22, style: 'oak',
      swingAngle: -swingDir * 1.35, groupId: G, worldX: cx, worldY: 0, worldZ: 17.0,
    });
    hd.root.position.set(cx, 0, 17.0);
    group.add(hd.root);

    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 0.68),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(title, { width: 420, height: 64, bgColor: signBg, textColor: '#ffffff', font: 'bold 20px sans-serif' }),
      })
    );
    plaque.position.set(cx, 3.1, 16.84);
    plaque.rotation.y = Math.PI;
    group.add(plaque);

    // Steel locker banks + wooden bench + washroom polish
    for (let lx = xMin + 2.2; lx <= xMax - 2.2; lx += 1.4) {
      addBox(0.75, 2.05, 0.65, lx, 1.025, 29.5, steelMat, true, 'Locker');
    }
    addBox(7.2, 0.44, 0.65, cx, 0.22, 24.5, oakMat, true, 'Changing Bench');
    addWashroomPolish(group, cx, 0, 20.5, 0, cx, 24.5);
  });

  // Main South Exit Portal & Pad
  const exitGate = createDoubleDoorGate({ width: 5.6, height: 3.6, style: 'glass-brass' });
  exitGate.position.set(0, 0, D / 2 - 0.15);
  group.add(exitGate);

  const exitPad = new THREE.Mesh(
    new THREE.RingGeometry(1.0, 1.38, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  exitPad.rotation.x = -Math.PI / 2;
  exitPad.position.set(0, 0.04, D / 2 - 1.8);
  group.add(exitPad);

  return {
    group,
    spawnPoint: new THREE.Vector3(0, 0, D / 2 - 4.5),
    spawnYaw: Math.PI,
    bounds: { minX: -W / 2 + 0.8, maxX: W / 2 - 0.8, minZ: -D / 2 + 0.8, maxZ: D / 2 - 0.8 },
    cameraBounds: { minX: -W / 2 + 0.6, maxX: W / 2 - 0.6, minY: 0.6, maxY: wallH - 0.6, minZ: -D / 2 + 0.6, maxZ: D / 2 - 0.6 },
    exitTrigger: {
      id: 'sports-arena-exit',
      position: new THREE.Vector3(0, 0, D / 2 - 1.8),
      radius: 2.6,
      label: 'Exit VIT Indoor Sports Arena',
      action: 'exit-interior',
    },
    liftTriggers,
    update(dt, time) {
      for (let i = 0; i < animBalls.length; i++) {
        const b = animBalls[i];
        const s = Math.sin(time * b.speed + i * 1.3);
        b.mesh.position.x = b.cx + s * b.ax;
        b.mesh.position.z = b.cz + Math.cos(time * b.speed * 0.7 + i) * b.az;
        b.mesh.position.y = b.baseY + Math.abs(Math.cos(time * b.speed + i * 1.3)) * b.arc;
        b.mesh.rotation.y += dt * 3.0;
      }
    },
  };
}
