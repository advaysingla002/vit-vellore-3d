import * as THREE from 'three';
import { createAsphaltTexture, createBrickPaverTexture, createRoadLaneTexture, createSignTexture } from '../core/textures.js';
import { createCollegeStudent, createSeatedPerson } from '../core/realisticCharacters.js';
import { createRealisticParkedCar } from '../core/parkedCar.js';

/**
 * Builds the East Campus Zone (East of Naipaul Avenue, North-East of Greenos):
 * - Water Fountain at the Fleming Road East Roundabout (x = 204, z = -86)
 * - Connecting Roads + East Parking Lot (P) next to Greenos across Naipaul Ave
 * - DC Bakery + 3 Luxury Food Cafes in a 4-pavilion diamond cluster with
 *   terracotta hipped roofs, red-white striped awnings, glass walls & planters
 */
export function buildEastFoodPlazaAndParking(collisionManager, waterSystem = null) {
  const group = new THREE.Group();
  group.name = 'EastFoodPlazaAndParking';

  // 1. Water Fountain at Fleming Road East Roundabout (x = 204, z = -86)
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd1cdc4, roughness: 0.68 });
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.75, 0.55, 24), stoneMat);
  basin.position.set(204, 0.55, -86);
  const fBounds = { minX: 201.6, maxX: 206.4, minZ: -88.4, maxZ: -83.6 };
  const fWater = new THREE.Mesh(
    new THREE.CircleGeometry(2.4, 24),
    waterSystem
      ? waterSystem.createWaterMaterial({
          shallowColor: 0x38d9f5,
          deepColor: 0x0b7b9e,
          waveAmp: 0.02,
          waveFreq: 1.8,
          bounds: fBounds,
        })
      : new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, transparent: true, opacity: 0.85 })
  );
  fWater.rotation.x = -Math.PI / 2;
  fWater.position.set(204, 0.84, -86);
  if (waterSystem) {
    waterSystem.registerWaterVolume({
      id: 'fleming-east-fountain',
      surfaceY: 0.84,
      bedY: 0.55,
      deepBedY: 0.55,
      bounds: fBounds,
      swimEnabled: false,
      canSubmerge: false,
      waveAmp: 0.02,
      waveFreq: 1.8,
    });
  }
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 1.0, 14), stoneMat);
  ped.position.set(204, 0.95, -86);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.5, 0.25, 16), stoneMat);
  bowl.position.set(204, 1.5, -86);
  group.add(basin, fWater, ped, bowl);
  collisionManager.addCenteredBox(204, 0.9, -86, 5.4, 1.8, 5.4, 'exterior', 'Roundabout Fountain');

  const jets = [];
  const jetMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.75 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const j = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.65, 6), jetMat);
    j.position.set(204 + Math.cos(a) * 0.9, 1.8, -86 + Math.sin(a) * 0.9);
    j.userData.dynamic = true;
    group.add(j);
    jets.push(j);
  }

  // 2. Connecting Road East of Naipaul Ave (z = -134, x: 252..312) & East Parking Lot (P)
  const roadTexEW = createRoadLaneTexture(6);
  const eastSpur = new THREE.Mesh(
    new THREE.PlaneGeometry(7.0, 60),
    new THREE.MeshStandardMaterial({ map: roadTexEW, roughness: 0.86 })
  );
  eastSpur.rotation.order = 'YXZ';
  eastSpur.rotation.x = -Math.PI / 2;
  eastSpur.rotation.y = Math.PI / 2;
  eastSpur.position.set(282, 0.017, -134);
  eastSpur.receiveShadow = true;
  group.add(eastSpur);

  // Trapezium East Parking Lot extending from below DC Bakery (z = -94) to front of Foodys (z = -4)
  const trapPts = [
    [258, -94],  // NW corner (right below DC Bakery)
    [292, -74],  // NE angled corner
    [275, -4],   // SE tapered corner (in front of Foodys)
    [258, -4],   // SW corner along Naipaul Avenue
  ];
  const trapShape = new THREE.Shape();
  trapShape.moveTo(trapPts[0][0], -trapPts[0][1]);
  for (let i = 1; i < trapPts.length; i++) {
    trapShape.lineTo(trapPts[i][0], -trapPts[i][1]);
  }
  trapShape.closePath();

  const asphaltMat = new THREE.MeshStandardMaterial({
    map: createAsphaltTexture(0.18, 0.18),
    roughness: 0.88,
  });
  const parkFloor = new THREE.Mesh(new THREE.ShapeGeometry(trapShape), asphaltMat);
  parkFloor.rotation.x = -Math.PI / 2;
  parkFloor.position.y = 0.022;
  parkFloor.receiveShadow = true;
  group.add(parkFloor);

  // Galvanized chain-link perimeter fence around the East Parking Lot.
  const fencePostMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.38,
    metalness: 0.78,
  });
  const fenceWireMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.32,
    metalness: 0.82,
  });

  function addParkingFenceRun(x1, z1, x2, z2, gapRanges = []) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const length = Math.hypot(dx, dz);
    if (length < 0.01) return;
    const yaw = Math.atan2(dx, dz);
    const spanParts = [];
    let start = 0;

    const sortedGaps = gapRanges
      .map(([gapStart, gapEnd]) => [Math.max(0, gapStart), Math.min(1, gapEnd)])
      .sort((a, b) => a[0] - b[0]);

    for (const [gapStart, gapEnd] of sortedGaps) {
      if (gapStart > start) spanParts.push([start, gapStart]);
      start = Math.max(start, gapEnd);
    }
    if (start < 1) spanParts.push([start, 1]);

    for (const [partStart, partEnd] of spanParts) {
      if (partEnd - partStart < 0.015) continue;
      const sx = x1 + dx * partStart;
      const sz = z1 + dz * partStart;
      const ex = x1 + dx * partEnd;
      const ez = z1 + dz * partEnd;
      const segmentLength = Math.hypot(ex - sx, ez - sz);
      const cx = (sx + ex) / 2;
      const cz = (sz + ez) / 2;

      for (const height of [0.38, 0.92, 1.46]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, segmentLength), fenceWireMat);
        rail.position.set(cx, height, cz);
        rail.rotation.y = yaw;
        rail.castShadow = true;
        rail.receiveShadow = true;
        group.add(rail);
      }

      const top = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, segmentLength), fencePostMat);
      top.position.set(cx, 1.82, cz);
      top.rotation.y = yaw;
      top.castShadow = true;
      group.add(top);

      const postCount = Math.ceil(segmentLength / 3.2);
      for (let i = 0; i <= postCount; i++) {
        const t = i / postCount;
        const px = sx + (ex - sx) * t;
        const pz = sz + (ez - sz) * t;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.9, 8), fencePostMat);
        post.position.set(px, 0.95, pz);
        post.castShadow = true;
        group.add(post);
        collisionManager.addCenteredBox(px, 0.95, pz, 0.16, 1.9, 0.16, 'exterior', 'East Parking Fence');

        if (i < postCount) {
          const nt = (i + 0.5) / postCount;
          const wx = sx + (ex - sx) * nt;
          const wz = sz + (ez - sz) * nt;
          const panelLength = segmentLength / postCount;
          for (const height of [0.55, 1.15]) {
            const wire = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, panelLength), fenceWireMat);
            wire.position.set(wx, height, wz);
            wire.rotation.y = yaw;
            wire.rotation.x = height === 0.55 ? 0.42 : -0.42;
            group.add(wire);
          }
        }
      }
    }
  }

  addParkingFenceRun(258, -94, 292, -74);
  addParkingFenceRun(292, -74, 275, -4);
  addParkingFenceRun(275, -4, 258, -4, [[0.29, 0.70]]);
  addParkingFenceRun(258, -94, 258, -4, [[0.38, 0.55]]);

  // Internal Parking Access Roads & Lane Stripes matching the OSM map
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const innerRoadMat = new THREE.MeshStandardMaterial({ color: 0x3b414a, roughness: 0.85 });
  // Cross road from Naipaul Ave at z = -74 & South exit at z = -8
  const crossN = new THREE.Mesh(new THREE.PlaneGeometry(32, 3.6), innerRoadMat);
  crossN.rotation.x = -Math.PI / 2;
  crossN.position.set(274, 0.026, -74);
  const crossS = new THREE.Mesh(new THREE.PlaneGeometry(17, 3.6), innerRoadMat);
  crossS.rotation.x = -Math.PI / 2;
  crossS.position.set(266.5, 0.026, -8);
  // Two angled North-South internal lanes inside the trapezium
  const laneW = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 76), innerRoadMat);
  laneW.rotation.order = 'YXZ';
  laneW.rotation.x = -Math.PI / 2;
  laneW.rotation.y = -0.05;
  laneW.position.set(266, 0.026, -46);
  const laneE = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 70), innerRoadMat);
  laneE.rotation.order = 'YXZ';
  laneE.rotation.x = -Math.PI / 2;
  laneE.rotation.y = -0.22;
  laneE.position.set(277, 0.026, -42);
  group.add(crossN, crossS, laneW, laneE);

  const carCols = [0x2563eb, 0xdc2626, 0xf8fafc, 0x334155, 0x0f766e, 0xeab308];
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
  let cIdx = 0;
  for (let bz = -68; bz <= -14; bz += 6.0) {
    // Interpolate East edge of trapezium at bz between (292, -74) and (275, -4)
    const t = (bz - (-74)) / (-4 - (-74));
    const eastX = 292 + t * (275 - 292) - 3.2;
    [261.2, eastX].forEach((cxPos, sideIdx) => {
      const bayLine = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.14), lineMat);
      bayLine.rotation.x = -Math.PI / 2;
      bayLine.position.set(cxPos, 0.029, bz - 2.2);
      group.add(bayLine);

      if (Math.abs(bz) % 12 < 6) {
        const car = createRealisticParkedCar(carCols[cIdx++ % carCols.length]);
        car.position.set(cxPos, 0, bz);
        car.rotation.y = sideIdx === 0 ? Math.PI / 2 : -Math.PI / 2;
        group.add(car);
        collisionManager.addCenteredBox(cxPos, 0.8, bz, 4.2, 1.6, 1.9, 'exterior', 'East Parking Car');
      }
    });
  }

  // "P" Parking Signboard at North-West corner of East Parking
  const pPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 8), darkMat);
  pPost.position.set(260, 1.4, -88);
  const pSign = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 1.1, 0.14),
    new THREE.MeshBasicMaterial({
      map: createSignTexture('P  EAST PARKING', {
        width: 256, height: 112, bgColor: '#1d4ed8', textColor: '#ffffff', font: 'bold 30px sans-serif',
      }),
    })
  );
  pSign.position.set(260, 2.7, -88);
  group.add(pPost, pSign);

  // 3. Luxury Food Plaza: DC Bakery & 3 Luxury Food Cafes (Diamond Cluster: x = 266..304, z = -128..-90)
  const brickTex = createBrickPaverTexture(10, 10);
  const plazaFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(54, 46),
    new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.85 })
  );
  plazaFloor.rotation.x = -Math.PI / 2;
  plazaFloor.position.set(289, 0.024, -106);
  plazaFloor.receiveShadow = true;
  group.add(plazaFloor);

  const roofTileMat = new THREE.MeshStandardMaterial({ color: 0xc2593f, roughness: 0.72 });
  const brickWallMat = new THREE.MeshStandardMaterial({ color: 0xa64430, roughness: 0.8 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.15,
    metalness: 0.45,
    transparent: true,
    opacity: 0.52,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6f4525, roughness: 0.75 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.6 });
  const shrubMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.88 });

  // Striped red-and-white awning canvas texture
  const awnCanvas = document.createElement('canvas');
  awnCanvas.width = 256;
  awnCanvas.height = 64;
  const actx = awnCanvas.getContext('2d');
  for (let i = 0; i < 16; i++) {
    actx.fillStyle = i % 2 === 0 ? '#b91c1c' : '#f8fafc';
    actx.fillRect(i * 16, 0, 16, 64);
  }
  const awningTex = new THREE.CanvasTexture(awnCanvas);
  const awningMat = new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.7 });

  function addCafeCouple(parent, tx, tz, cSeed) {
    const boyCols = [0x1d4ed8, 0x334155, 0x0f766e, 0x4338ca];
    const girlCols = [0xf43f5e, 0xec4899, 0xa855f7, 0xf59e0b];
    const pMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
    const sMat = new THREE.MeshStandardMaterial({ color: 0xf2c6a6, roughness: 0.68 });
    const chairMat = new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.72 });

    // Round Marble Cafe Table
    const tTop = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 16), stoneMat);
    tTop.position.set(tx, 0.76, tz);
    const tPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.72, 8), darkMat);
    tPole.position.set(tx, 0.38, tz);
    parent.add(tTop, tPole);

    // Pastry Plates & Coffee Cups on Table
    [-0.24, 0.24].forEach((ox) => {
      const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.03, 10), stoneMat);
      pl.position.set(tx + ox, 0.8, tz);
      const cake = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.08, 0.12),
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 })
      );
      cake.position.set(tx + ox, 0.84, tz);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.1, 8), stoneMat);
      cup.position.set(tx + ox * 0.6, 0.83, tz + 0.22);
      parent.add(pl, cake, cup);
    });

    // Boy & Girl Seated Facing Each Other
    [false, true].forEach((isGirl, idx) => {
      const ox = idx === 0 ? -0.82 : 0.82;
      const yaw = idx === 0 ? Math.PI / 2 : -Math.PI / 2;

      const chSeat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.42), chairMat);
      chSeat.position.set(tx + ox, 0.45, tz);
      const chBack = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.42), chairMat);
      chBack.position.set(tx + ox + (idx === 0 ? -0.18 : 0.18), 0.7, tz);
      parent.add(chSeat, chBack);

      const p = createSeatedPerson(isGirl, cSeed + idx, {
        pose: 'eating',
        customShirtHex: isGirl ? girlCols[cSeed % girlCols.length] : boyCols[cSeed % boyCols.length],
      });
      p.position.set(tx + ox, 0.48, tz);
      p.rotation.y = yaw;
      parent.add(p);
    });
  }

  let cafeSeed = 0;
  function buildLuxuryCafe(cx, cz, name, signBg, hasScooter = false) {
    const cafe = new THREE.Group();
    cafe.position.set(cx, 0, cz);
    cafeSeed++;

    const w = 13.5;
    const d = 13.5;
    const hw = w / 2;
    const hd = d / 2;

    // Walkable Premium Wood-Plank Cafe Floor (flush at y = 0.04 so player walks right in!)
    const floorMat = new THREE.MeshStandardMaterial({ color: 0xc8a47e, roughness: 0.55 });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), floorMat);
    floor.position.y = 0.03;
    floor.receiveShadow = true;
    cafe.add(floor);

    // Back, West & East Perimeter Walls (Lower brick + Glass upper) with Collision
    const backLow = new THREE.Mesh(new THREE.BoxGeometry(w, 1.05, 0.25), brickWallMat);
    backLow.position.set(0, 0.525, -hd);
    const backGlass = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 2.15, 0.14), glassMat);
    backGlass.position.set(0, 2.12, -hd);
    cafe.add(backLow, backGlass);
    collisionManager.addCenteredBox(cx, 1.6, cz - hd, w, 3.2, 0.35, 'exterior', name);

    [-hw, hw].forEach((sx) => {
      const sLow = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.05, d), brickWallMat);
      sLow.position.set(sx, 0.525, 0);
      const sGlass = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.15, d - 0.2), glassMat);
      sGlass.position.set(sx, 2.12, 0);
      cafe.add(sLow, sGlass);
      collisionManager.addCenteredBox(cx + sx, 1.6, cz, 0.35, 3.2, d, 'exterior', name);
    });

    // Front South Wall with Open 3.6m Walk-In Doorway (x: -1.8..1.8)
    const fSideW = (w - 3.6) / 2;
    [-1, 1].forEach((dir) => {
      const fxPos = dir * (1.8 + fSideW / 2);
      const fLow = new THREE.Mesh(new THREE.BoxGeometry(fSideW, 1.05, 0.25), brickWallMat);
      fLow.position.set(fxPos, 0.525, hd);
      const fGlass = new THREE.Mesh(new THREE.BoxGeometry(fSideW - 0.1, 2.15, 0.14), glassMat);
      fGlass.position.set(fxPos, 2.12, hd);
      cafe.add(fLow, fGlass);
      collisionManager.addCenteredBox(cx + fxPos, 1.6, cz + hd, fSideW, 3.2, 0.35, 'exterior', name);
    });

    // Timber Corner Pillars & Iconic Terracotta Tiled Hipped Roof
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.36, 3.3, 0.36), woodMat);
      post.position.set(sx * (hw - 0.15), 1.65, sz * (hd - 0.15));
      cafe.add(post);
    });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(11.4, 3.0, 4), roofTileMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 4.75;
    roof.castShadow = true;
    cafe.add(roof);

    // Warm Hanging Edison Pendant Lights inside
    [-3.5, 0, 3.5].forEach((lx) => {
      [-2.5, 2.5].forEach((lz) => {
        const lamp = new THREE.Mesh(
          new THREE.SphereGeometry(0.2, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xfef3c7 })
        );
        lamp.position.set(lx, 3.05, lz);
        cafe.add(lamp);
      });
    });

    // Premium Pastry Display Counter + Espresso Machine + Cute Barista (North-Back of Cafe)
    const counter = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.0, 1.1), woodMat);
    counter.position.set(0, 0.5, -3.6);
    const displayCase = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.65, 0.8), glassMat);
    displayCase.position.set(-1.4, 1.32, -3.6);
    const espresso = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 0.6), steelMat);
    espresso.position.set(1.8, 1.3, -3.6);
    cafe.add(counter, displayCase, espresso);
    collisionManager.addCenteredBox(cx, 0.7, cz - 3.6, 6.8, 1.4, 1.1, 'exterior', `${name} Counter`);

    const barista = createCollegeStudent(true, cafeSeed, { includePivots: false });
    barista.position.set(0, 0, -4.8);
    cafe.add(barista);

    // 3 Couples Eating Pastries & Coffee Inside Each Cafe!
    addCafeCouple(cafe, -3.8, 1.2, cafeSeed);
    addCafeCouple(cafe, 3.8, 1.2, cafeSeed + 1);
    addCafeCouple(cafe, 3.8, 3.8, cafeSeed + 2);

    // Red-and-White Striped Awning over Entrance + Cafe Signboard + Menu Standee + Planters
    const awning = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 1.8), awningMat);
    awning.position.set(0, 3.05, hd + 0.75);
    awning.rotation.x = 0.32;
    cafe.add(awning);

    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.9, 0.12),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(name, {
          width: 360, height: 80, bgColor: signBg, textColor: '#ffffff', font: 'bold 32px Georgia, serif', borderColor: '#fef08a',
        }),
      })
    );
    sign.position.set(-4.2, 2.75, hd + 0.14);
    cafe.add(sign);

    const standee = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 1.65, 0.08),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(['MENU', name], {
          width: 160, height: 256, bgColor: '#fef3c7', textColor: '#7c2d12', font: 'bold 26px sans-serif', borderColor: '#dc2626',
        }),
      })
    );
    standee.position.set(2.4, 0.85, hd + 1.1);
    standee.rotation.x = -0.15;
    cafe.add(standee);

    // Shrub Planters along Front
    [-4.2, 4.2].forEach((pxPos) => {
      const planter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.45, 0.8), stoneMat);
      planter.position.set(pxPos, 0.225, hd + 0.55);
      cafe.add(planter);
      for (let sx = -1.1; sx <= 1.1; sx += 0.75) {
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4, 0), shrubMat);
        bush.position.set(pxPos + sx, 0.62, hd + 0.55);
        cafe.add(bush);
      }
    });

    if (hasScooter) {
      const sc = new THREE.Group();
      sc.position.set(-3.2, 0, hd + 1.8);
      sc.rotation.y = Math.PI / 2;
      const scBody = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, 1.3), brickWallMat);
      scBody.position.y = 0.5;
      const scWheelF = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 10), darkMat);
      scWheelF.rotation.z = Math.PI / 2;
      scWheelF.position.set(0, 0.22, 0.48);
      const scWheelB = scWheelF.clone();
      scWheelB.position.z = -0.48;
      sc.add(scBody, scWheelF, scWheelB);
      cafe.add(sc);
    }

    group.add(cafe);
  }

  // 4 Larger Enterable Luxury Cafes (DC Bakery + 3 Food Courts) in a Spaced Diamond Cluster
  buildLuxuryCafe(271, -108, 'DC BAKERY', '#991b1b', true);
  buildLuxuryCafe(289, -124, 'FOOD COURT', '#b45309', false);
  buildLuxuryCafe(307, -108, 'FOOD COURT', '#0f766e', false);
  buildLuxuryCafe(289, -92, 'FOOD COURT', '#1e3a8a', false);

  group.userData.update = (dt, time) => {
    for (let i = 0; i < jets.length; i++) {
      const s = 0.85 + 0.3 * Math.sin(time * 5.0 + i * 1.1);
      jets[i].scale.set(1, s, 1);
      jets[i].position.y = 1.65 + s * 0.25;
    }
  };

  return {
    group,
    landmarks: [
      { name: 'East Parking (P)', x: 271, z: -48, w: 30, d: 90, color: '#cbd5e1' },
      { name: 'DC Bakery', x: 273, z: -108, w: 9, d: 9, color: '#c2593f' },
      { name: 'Food Court Plaza', x: 289, z: -108, w: 18, d: 18, color: '#d97706' },
    ],
  };
}
