import * as THREE from 'three';
import {
  createAsphaltNormalTexture,
  createAsphaltTexture,
  createGrassNormalTexture,
  createGrassTexture,
  createRoadLaneTexture,
  createSignTexture,
} from '../core/textures.js';
import { createRealisticParkedCar } from '../core/parkedCar.js';
import { addInstancedForest } from './realisticTrees.js';

/**
 * Builds Woodys (a large trapezoidal parking lot covered by a wooden-log roof)
 * and the landscaped Garden behind it (with running track, benches, trees, and
 * perimeter fencing), plus Amrtya Sen Avenue on the East side — matching the OSM map.
 */
export function buildWoodysAndGarden(collisionManager) {
  const group = new THREE.Group();
  group.name = 'WoodysAndGarden';

  // 1. Amrtya Sen Avenue along the East edge (x = 204, z: -222..-86)
  const roadTex = createRoadLaneTexture(14);
  const amrtyaRoad = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 136),
    new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.86 })
  );
  amrtyaRoad.rotation.x = -Math.PI / 2;
  amrtyaRoad.position.set(204, 0.017, -154);
  amrtyaRoad.receiveShadow = true;
  group.add(amrtyaRoad);

  // 2. Woodys Covered Parking Lot (Exact trapezoidal OSM footprint: x ~ 88..194, z ~ -168..-98)
  const woodysPts = [
    [94, -168],
    [194, -168],
    [194, -102],
    [88, -98],
  ];
  const woodysShape = new THREE.Shape();
  woodysShape.moveTo(woodysPts[0][0], -woodysPts[0][1]);
  for (let i = 1; i < woodysPts.length; i++) {
    woodysShape.lineTo(woodysPts[i][0], -woodysPts[i][1]);
  }
  woodysShape.closePath();

  const asphaltMat = new THREE.MeshStandardMaterial({
    map: createAsphaltTexture(12, 10),
    normalMap: createAsphaltNormalTexture(12, 10),
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.86,
  });
  const woodysFloor = new THREE.Mesh(new THREE.ShapeGeometry(woodysShape), asphaltMat);
  woodysFloor.rotation.x = -Math.PI / 2;
  woodysFloor.position.y = 0.024;
  woodysFloor.receiveShadow = true;
  group.add(woodysFloor);

  // Painted white parking bay lines inside Woodys
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9 });
  for (let px = 102; px <= 184; px += 4.2) {
    [-156, -138, -120].forEach((pz) => {
      const bay = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 5.2), lineMat);
      bay.rotation.x = -Math.PI / 2;
      bay.position.set(px, 0.032, pz);
      group.add(bay);
    });
  }

  // Parked Cars & Two-Wheelers inside Woodys
  const carColors = [0xdc2626, 0x2563eb, 0xf8fafc, 0x475569, 0xeab308, 0x0f766e];
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
  let cIdx = 0;
  for (let px = 104.1; px <= 182; px += 8.4) {
    [-156, -138, -120].forEach((pz) => {
      const car = createRealisticParkedCar(carColors[cIdx++ % carColors.length]);
      car.position.set(px, 0, pz);
      group.add(car);
      collisionManager.addCenteredBox(px, 0.8, pz, 2.0, 1.6, 4.2, 'exterior', 'Woodys Parked Car');
    });
  }

  // Wood-Log Roof & Timber Support Columns covering Woodys
  const logMat = new THREE.MeshStandardMaterial({ color: 0x6f4525, roughness: 0.88 });
  const logLightMat = new THREE.MeshStandardMaterial({ color: 0x8a5a32, roughness: 0.84 });
  const roofH = 3.9;

  // Support wooden log columns in a grid
  for (let cx = 96; cx <= 190; cx += 15.5) {
    for (let cz = -164; cz <= -104; cz += 15.0) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, roofH, 8), logMat);
      col.position.set(cx, roofH / 2, cz);
      col.castShadow = true;
      group.add(col);
      collisionManager.addCenteredBox(cx, roofH / 2, cz, 0.5, roofH, 0.5, 'exterior', 'Woodys Timber Column');
    }
  }

  // Main horizontal timber beams running East-West
  for (let cz = -164; cz <= -104; cz += 15.0) {
    const beamLen = cz < -110 ? 96 : 100;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, beamLen, 8), logMat);
    beam.rotation.z = Math.PI / 2;
    beam.position.set(143, roofH + 0.15, cz);
    group.add(beam);
  }

  // Dense Wooden Log Roof Slats running North-South across the entire Woodys roof!
  const logRafterGeo = new THREE.CylinderGeometry(0.14, 0.14, 1, 7);
  for (let lx = 93; lx <= 193; lx += 1.45) {
    // Interpolate South edge z between (88, -98) and (194, -102)
    const t = Math.max(0, Math.min(1, (lx - 88) / (194 - 88)));
    const zSouth = -98 + t * (-102 - (-98));
    const zNorth = -168;
    const len = zSouth - zNorth;
    const log = new THREE.Mesh(logRafterGeo, lx % 2.9 < 1.45 ? logLightMat : logMat);
    log.scale.set(1, len, 1);
    log.rotation.x = Math.PI / 2;
    log.position.set(lx, roofH + 0.36, (zNorth + zSouth) / 2);
    log.castShadow = true;
    group.add(log);
  }

  // "P WOODYS" Signboard at South Entrance facing Fleming Road
  const wSignPost = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.2, 8), darkMat);
  wSignPost.position.set(142, 1.6, -98);
  const wSign = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 1.4, 0.18),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['P  WOODYS', 'COVERED PARKING'], {
        width: 448, height: 112, bgColor: '#1d4ed8', textColor: '#ffffff', font: 'bold 34px sans-serif', borderColor: '#fef08a',
      }),
    })
  );
  wSign.position.set(142, 3.2, -98);
  group.add(wSignPost, wSign);

  // 3. Landscaped Garden Behind Woodys (Exact Angled Polygon from OSM Map!)
  const gardenPts = [
    [94, -168],
    [194, -168],
    [197, -220],
    [152, -214],
    [126, -198],
    [96, -198],
  ];
  const gardenShape = new THREE.Shape();
  gardenShape.moveTo(gardenPts[0][0], -gardenPts[0][1]);
  for (let i = 1; i < gardenPts.length; i++) {
    gardenShape.lineTo(gardenPts[i][0], -gardenPts[i][1]);
  }
  gardenShape.closePath();

  const gardenLawn = new THREE.Mesh(
    new THREE.ShapeGeometry(gardenShape),
    new THREE.MeshStandardMaterial({
      map: createGrassTexture(18),
      normalMap: createGrassNormalTexture(18),
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughness: 0.9,
    })
  );
  gardenLawn.rotation.x = -Math.PI / 2;
  gardenLawn.position.y = 0.025;
  gardenLawn.receiveShadow = true;
  group.add(gardenLawn);

  // Running Track Loop inside the Garden (Red-Terracotta Track with White Lane Lines)
  const trackMat = new THREE.MeshStandardMaterial({ color: 0xb4533c, roughness: 0.85 });
  const trackPts = [
    [104, -175],
    [186, -175],
    [189, -212],
    [154, -207],
    [128, -192],
    [104, -192],
  ];
  for (let i = 0; i < trackPts.length; i++) {
    const p1 = trackPts[i];
    const p2 = trackPts[(i + 1) % trackPts.length];
    const dx = p2[0] - p1[0];
    const dz = p2[1] - p1[1];
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const cx = (p1[0] + p2[0]) / 2;
    const cz = (p1[1] + p2[1]) / 2;

    const seg = new THREE.Mesh(new THREE.PlaneGeometry(3.2, len + 2.4), trackMat);
    seg.rotation.order = 'YXZ';
    seg.rotation.x = -Math.PI / 2;
    seg.rotation.y = angle;
    seg.position.set(cx, 0.036, cz);
    group.add(seg);

    const lane = new THREE.Mesh(new THREE.PlaneGeometry(0.12, len + 1.8), lineMat);
    lane.rotation.order = 'YXZ';
    lane.rotation.x = -Math.PI / 2;
    lane.rotation.y = angle;
    lane.position.set(cx, 0.042, cz);
    group.add(lane);
  }

  // Park Benches along the Running Track
  const benchSpecs = [
    [120, -178, 0],
    [156, -178, 0],
    [182, -194, -Math.PI / 2],
    [146, -203, Math.PI],
    [114, -189, Math.PI],
  ];
  benchSpecs.forEach(([bx, bz, ry]) => {
    const b = new THREE.Group();
    b.position.set(bx, 0, bz);
    b.rotation.y = ry;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 0.58), logLightMat);
    seat.position.y = 0.46;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.48, 0.08), logLightMat);
    back.position.set(0, 0.74, -0.25);
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.52), darkMat);
    legL.position.set(-0.9, 0.23, 0);
    const legR = legL.clone();
    legR.position.x = 0.9;
    b.add(seat, back, legL, legR);
    group.add(b);
    collisionManager.addCenteredBox(bx, 0.45, bz, 2.2, 0.9, 0.7, 'exterior', 'Garden Bench');
  });

  // Organic Multi-Branch Trees inside the Garden behind Woodys
  const gTrees = [
    [102, -184], [116, -183], [136, -183], [164, -184], [178, -184],
    [138, -197], [158, -198], [176, -204], [190, -210], [168, -210],
  ];
  const wSpots = gTrees.map(([tx, tz], i) => ({
    x: tx,
    z: tz,
    scale: 0.85 + (i % 3) * 0.1,
    type: i % 2 === 0 ? 'elm' : 'oak',
    barkKey: 'brown',
    foliageKey: i % 2 === 0 ? 'mid' : 'rich',
    rotY: i * 0.95,
  }));
  addInstancedForest(group, collisionManager, wSpots, { addCollider: true, label: 'Woodys Garden Tree' });

  // Perimeter Fencing around the Garden (solid along Woodys Parking; entry gate on East side facing Amrtya Sen Ave)
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.85 });
  const fenceEdges = [
    [[94, -168], [194, -168]],    // Continuous South fence separating from Woodys Parking
    [[194, -168], [195.8, -190.5]], // East-South segment (clear of Amrtya Sen Ave Shed at x=199.1)
    [[196.2, -197.5], [197.2, -220]], // East-North segment
    [[197.2, -220], [152, -214]],   // North-East
    [[152, -214], [126, -198]],   // North-Mid
    [[126, -198], [96, -198]],    // North-West
    [[96, -198], [94, -168]],     // West
  ];

  // Taller gate posts flanking the East entrance from Amrtya Sen Avenue
  [[195.8, -190.5], [196.2, -197.5]].forEach(([gx, gz]) => {
    const gp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.85, 0.32), fenceMat);
    gp.position.set(gx, 0.92, gz);
    group.add(gp);
  });
  fenceEdges.forEach(([p1, p2]) => {
    const dx = p2[0] - p1[0];
    const dz = p2[1] - p1[1];
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const cx = (p1[0] + p2[0]) / 2;
    const cz = (p1[1] + p2[1]) / 2;

    [0.52, 1.02].forEach((ry) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, len), fenceMat);
      rail.position.set(cx, ry, cz);
      rail.rotation.y = angle;
      group.add(rail);
    });

    const posts = Math.max(2, Math.round(len / 4.5) + 1);
    for (let i = 0; i < posts; i++) {
      const t = i / (posts - 1);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.3, 0.18), fenceMat);
      post.position.set(p1[0] + dx * t, 0.65, p1[1] + dz * t);
      group.add(post);
    }

    const segs = Math.max(1, Math.ceil(len / 8));
    for (let s = 0; s < segs; s++) {
      const f = (s + 0.5) / segs;
      collisionManager.addCenteredBox(p1[0] + dx * f, 0.7, p1[1] + dz * f, 1.2, 1.4, 1.2, 'exterior', 'Garden Fence');
    }
  });

  return {
    group,
    landmarks: [
      { name: 'Woodys (P)', x: 141, z: -133, w: 100, d: 66, color: '#cbd5e1' },
      { name: 'Woodys Garden', x: 148, z: -192, w: 96, d: 44, color: '#458e36' },
    ],
  };
}
