import * as THREE from 'three';
import {
  createAsphaltNormalTexture,
  createAsphaltRoughnessTexture,
  createAsphaltTexture,
  createBrickNormalTexture,
  createBrickPaverTexture,
  createContactShadowTexture,
  createDirtGritNormalTexture,
  createDirtGritTexture,
  createGraniteTexture,
  createGrassNormalTexture,
  createGrassTexture,
  createRoadLaneTexture,
  createSignTexture,
} from '../core/textures.js';
import { addVariedCampusTrees } from './campusTrees.js';
import { addInstancedForest, getRealisticTreeLibrary } from './realisticTrees.js';
import { createSeatedPerson } from '../core/realisticCharacters.js';
import { createRealisticMotorbike } from './parkingLot.js';
import { RAILWAY_CORRIDOR_LAYOUT } from './railwayCorridor.js';

const CAMPUS_GRASS_PATCHES = [
  { xMin: -52, xMax: -14, zMin: 2, zMax: 39, count: 4300 },
  { xMin: 14, xMax: 37, zMin: 2, zMax: 39, count: 3300 },
  { xMin: 44, xMax: 96, zMin: 2, zMax: 19, count: 3300 },
  { xMin: 112, xMax: 162, zMin: 2, zMax: 19, count: 3300 },
  { xMin: 44, xMax: 96, zMin: 28, zMax: 46, count: 3300 },
  { xMin: 112, xMax: 162, zMin: 28, zMax: 46, count: 3300 },
  { xMin: 42, xMax: 56, zMin: -72, zMax: -22, count: 2100 },
  { xMin: 104, xMax: 184, zMin: -192, zMax: -176, count: 3500 },
  { xMin: 218, xMax: 242, zMin: -72, zMax: -56, count: 1800 },
  { xMin: 262, xMax: 286, zMin: -185, zMax: -146, count: 1200 },
];

function isOnMainGateCircularRoad(x, z, clearance = 0) {
  const southOffset = z + 8;
  if (southOffset < 0) return false;
  const radius = Math.hypot(x, southOffset);
  return radius >= 24 - clearance && radius <= 30 + clearance;
}

/**
 * Builds the central VIT Vellore campus plaza: multi-scale world-shader grass lawns,
 * high-density 3D wind-blown grass fields, gravel/dirt ("girt") verges, granite curbs,
 * crosswalks, PBR asphalt roads, brick walkways, fountains, organic trees, lamps,
 * benches, dustbins, bollards, and boundary walls.
 */
export function buildCampusEnvironment(collisionManager, waterSystem = null) {
  const group = new THREE.Group();
  group.name = 'CampusEnvironment';

  // 1. Multi-Scale World-Space Shader Grass Ground (eliminates flat tiling)
  const grassTex = createGrassTexture(180, 120);
  const grassNorm = createGrassNormalTexture(180, 120);
  const groundMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    normalMap: grassNorm,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.9,
    metalness: 0.02,
  });
  groundMat.customProgramCacheKey = () => 'aaa-world-grass-v2';
  groundMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vGroundWorldPos;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vGroundWorldPos = worldPosition.xyz;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vGroundWorldPos;
         float groundHash(vec2 p) {
           return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
         }
         float groundNoise(vec2 p) {
           vec2 i = floor(p);
           vec2 f = fract(p);
           f = f * f * (3.0 - 2.0 * f);
           return mix(
             mix(groundHash(i), groundHash(i + vec2(1.0, 0.0)), f.x),
             mix(groundHash(i + vec2(0.0, 1.0)), groundHash(i + vec2(1.0, 1.0)), f.x),
             f.y
           );
         }
         float groundFbm(vec2 p) {
           float n = 0.0;
           float weight = 0.62;
           for (int i = 0; i < 2; i++) {
             n += groundNoise(p) * weight;
             p = p * 2.03 + vec2(17.1, 9.2);
             weight *= 0.38;
           }
           return n;
         }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         vec2 groundUv = vGroundWorldPos.xz;
         float broad = groundFbm(groundUv * 0.045);
         float moss = groundFbm(groundUv * 0.24 + 31.7);
         float clover = groundNoise(groundUv * 3.8);
         float soil = smoothstep(0.49, 0.68, broad) * 0.38;
         float mossPatch = smoothstep(0.42, 0.72, moss);
         vec3 soilTone = vec3(0.61, 0.53, 0.39);
         vec3 mossTone = vec3(0.82, 1.02, 0.69);
         vec3 groundTone = mix(soilTone, mossTone, mossPatch);
         float walkwayWear = max(
           (1.0 - smoothstep(0.8, 3.2, abs(groundUv.x - 8.5))) * step(11.0, groundUv.y) * step(groundUv.y, 51.0),
           (1.0 - smoothstep(0.8, 3.2, abs(groundUv.x + 8.5))) * step(11.0, groundUv.y) * step(groundUv.y, 51.0)
         );
         float roadWear = (1.0 - smoothstep(5.5, 9.0, abs(groundUv.y + 12.0))) * step(-68.0, groundUv.x) * step(groundUv.x, 265.0);
         float pathWear = max(walkwayWear, roadWear) * 0.32;
         groundTone = mix(groundTone, vec3(0.48, 0.44, 0.34), max(soil, pathWear));
         groundTone += smoothstep(0.79, 0.94, clover) * vec3(0.045, 0.11, 0.025);
         diffuseColor.rgb *= groundTone;`
      );
  };
  const groundShape = new THREE.Shape();
  groundShape.moveTo(-550, -360);
  groundShape.lineTo(960, -360);
  groundShape.lineTo(960, 620);
  groundShape.lineTo(-550, 620);
  groundShape.closePath();

  const tunnel = RAILWAY_CORRIDOR_LAYOUT.tunnel;
  const tunnelLocalX = tunnel.x - 320;
  const tunnelLocalXMin = tunnelLocalX - tunnel.groundOpeningHalfWidth;
  const tunnelLocalXMax = tunnelLocalX + tunnel.groundOpeningHalfWidth;
  const addTunnelGroundOpening = (xMin, xMax, zStart, zEnd) => {
    const localYStart = -105 - zStart;
    const localYEnd = -105 - zEnd;
    const hole = new THREE.Path();
    hole.moveTo(xMin, Math.min(localYStart, localYEnd));
    hole.lineTo(xMin, Math.max(localYStart, localYEnd));
    hole.lineTo(xMax, Math.max(localYStart, localYEnd));
    hole.lineTo(xMax, Math.min(localYStart, localYEnd));
    hole.closePath();
    groundShape.holes.push(hole);
  };
  addTunnelGroundOpening(
    tunnelLocalXMin,
    tunnelLocalXMax + 7.5,
    tunnel.southPortalZ,
    RAILWAY_CORRIDOR_LAYOUT.centerZ + RAILWAY_CORRIDOR_LAYOUT.wallOffset
  );
  addTunnelGroundOpening(
    tunnelLocalXMin,
    tunnelLocalXMax,
    RAILWAY_CORRIDOR_LAYOUT.centerZ - RAILWAY_CORRIDOR_LAYOUT.wallOffset,
    tunnel.northPortalZ
  );

  const sub = RAILWAY_CORRIDOR_LAYOUT.vehicleSubway;
  if (sub) {
    addTunnelGroundOpening(
      sub.westWallX - 320 - 0.1,
      sub.eastWallX - 320 + 0.1,
      sub.southPortalZ,
      sub.northPortalZ
    );
  }
  const s1 = RAILWAY_CORRIDOR_LAYOUT.s1Underpass;
  if (s1) {
    if (s1.hasTinBoxStairs) {
      // Only cut open-sky ramps and the two Tin-Box student stair shafts; keep ground solid over the buried middle!
      addTunnelGroundOpening(s1.westWallX - 320 - 0.1, s1.eastWallX - 320 + 0.1, s1.southPortalZ, s1.culvertSouthZ);
      addTunnelGroundOpening(s1.westWallX - 320 - 0.1, s1.eastWallX - 320 + 0.1, s1.culvertNorthZ, s1.northPortalZ);
      addTunnelGroundOpening(s1.walkMinX - 320 - 0.05, s1.walkMaxX - 320 + 0.05, -232.0, -245.0);
      addTunnelGroundOpening(s1.walkMinX - 320 - 0.05, s1.walkMaxX - 320 + 0.05, -261.0, -274.0);
    } else {
      addTunnelGroundOpening(
        s1.westWallX - 320 - 0.1,
        s1.eastWallX - 320 + 0.1,
        s1.southPortalZ,
        s1.northPortalZ
      );
    }
  }

  const groundGeometry = new THREE.ShapeGeometry(groundShape);
  const groundUvs = groundGeometry.getAttribute('uv');
  const groundVertices = groundGeometry.getAttribute('position');
  for (let i = 0; i < groundUvs.count; i++) {
    groundUvs.setXY(i, (groundVertices.getX(i) + 550) / 1240, (groundVertices.getY(i) + 360) / 780);
  }
  groundUvs.needsUpdate = true;
  const ground = new THREE.Mesh(groundGeometry, groundMat);
  ground.position.set(320, 0, -105);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // 2. Paved PBR Asphalt Avenue with Normal Map, Roughness & Clean Y-Layering
  const asphaltTex = createAsphaltTexture(3, 14);
  const asphaltNorm = createAsphaltNormalTexture(3, 14);
  const asphaltRough = createAsphaltRoughnessTexture(3, 14);
  const roadMat = new THREE.MeshStandardMaterial({
    map: asphaltTex,
    normalMap: asphaltNorm,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: asphaltRough,
    color: 0x7c8490,
    roughness: 0.86,
  });

  const dirtMat = new THREE.MeshStandardMaterial({
    map: createDirtGritTexture(8, 2),
    normalMap: createDirtGritNormalTexture(8, 2),
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughness: 0.94,
  });

  function addMarkedRoad(width, length, x, y, z, eastWest = false, addGritVerge = true) {
    const repY = Math.max(1, Math.round(length / 10));
    const tex = createRoadLaneTexture(repY);
    const norm = createAsphaltNormalTexture(1, repY);
    const rough = createAsphaltRoughnessTexture(1, repY);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      normalMap: norm,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: rough,
      roughness: 0.86,
      metalness: 0.03,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, length), mat);
    mesh.rotation.order = 'YXZ';
    mesh.rotation.x = -Math.PI / 2;
    if (eastWest) mesh.rotation.y = Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    group.add(mesh);

    if (addGritVerge) {
      const verge = new THREE.Mesh(new THREE.PlaneGeometry(width + 2.6, length + 0.6), dirtMat);
      verge.rotation.order = 'YXZ';
      verge.rotation.x = -Math.PI / 2;
      if (eastWest) verge.rotation.y = Math.PI / 2;
      verge.position.set(x, 0.009, z);
      verge.receiveShadow = true;
      group.add(verge);
    }
    return mesh;
  }

  // North-South entry road from Main Gate to Fountain Plaza + Curb Strips + Zebra Crosswalk
  addMarkedRoad(14, 34, 0, 0.016, 42, false, true);
  const curbMat = new THREE.MeshStandardMaterial({
    map: createGraniteTexture(1, 14),
    roughness: 0.62,
  });
  [-7.12, 7.12].forEach((cx) => {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 34), curbMat);
    curb.position.set(cx, 0.05, 42);
    curb.receiveShadow = true;
    curb.castShadow = true;
    group.add(curb);
  });

  // Painted pedestrian zebra crossings across Main Entry & MGR Forecourt King Road
  const crosswalkStripeMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.72 });
  const stripeGeo = new THREE.PlaneGeometry(0.62, 3.2);
  [[0, 27.5, false], [-22, -12, true], [22, -12, true], [64, -22, false]].forEach(([cx, cz, isEW]) => {
    for (let k = -4; k <= 4; k++) {
      const st = new THREE.Mesh(stripeGeo, crosswalkStripeMat);
      st.rotation.order = 'YXZ';
      st.rotation.x = -Math.PI / 2;
      if (isEW) st.rotation.y = Math.PI / 2;
      st.position.set(cx + (isEW ? 0 : k * 1.25), 0.023, cz + (isEW ? k * 1.1 : 0));
      st.receiveShadow = true;
      group.add(st);
    }
  });

  // King Road (starts cleanly at Chandra Avenue x = -64 and runs East to Naipaul Ave)
  addMarkedRoad(10, 325, 98.5, 0.0175, -12, true, true);

  // North-South road separating Dr. M.G.R Block and Periyar Library
  addMarkedRoad(8, 76, 64, 0.019, -48, false, true);

  // Khorana Avenue (North-South road separating Periyar Library and Sir M. Visvesvaraya Block)
  addMarkedRoad(8, 76, 124, 0.019, -48, false, true);

  // Chandra Avenue (North-South road separating Main Building from CDMM & Parking)
  addMarkedRoad(8, 200, -64, 0.019, -40, false, true);

  // Side road just North of CDMM Building running West from Chandra Avenue
  addMarkedRoad(6, 66, -97, 0.0178, -46, true, true);

  // Connecting road North of G.D. Naidu Block running West from Chandra Avenue
  addMarkedRoad(6.5, 68, -100, 0.0178, -118, true, true);

  // West perimeter road connecting CDMM North Road and GDN North Road
  addMarkedRoad(6.5, 78, -130, 0.0192, -82, false, true);

  // Fleming Road (East-West road from Chandra Ave to Fleming East Roundabout x = 204) & Divided Split
  addMarkedRoad(8, 294, 57, 0.018, -86, true, true);
  // Fleming Road upper split lane curving between (144, -86) and Fleming East Roundabout (204, -86)
  const fSplit = new THREE.Mesh(
    new THREE.PlaneGeometry(5.5, 32),
    new THREE.MeshStandardMaterial({
      map: createRoadLaneTexture(3),
      normalMap: createAsphaltNormalTexture(1, 3),
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: 0.86,
    })
  );
  fSplit.rotation.order = 'YXZ';
  fSplit.rotation.x = -Math.PI / 2;
  fSplit.rotation.y = 1.38;
  fSplit.position.set(159, 0.021, -81.2);
  fSplit.receiveShadow = true;
  group.add(fSplit);

  const flemingRoundabout = new THREE.Mesh(new THREE.RingGeometry(5.2, 11.2, 36), roadMat);
  flemingRoundabout.rotation.x = -Math.PI / 2;
  flemingRoundabout.position.set(0, 0.022, -86);
  flemingRoundabout.receiveShadow = true;
  group.add(flemingRoundabout);

  // Functioning Water Fountain in the center of Fleming Road Roundabout
  const fountainUpdater = _buildFlemingFountain(group, collisionManager, 0, -86);

  // South-facing drive loop wraps around the fountain garden and joins King Road.
  const semiArc = new THREE.Mesh(new THREE.RingGeometry(24, 30, 96, 1, Math.PI, Math.PI), roadMat);
  semiArc.rotation.x = -Math.PI / 2;
  semiArc.position.set(0, 0.016, -8);
  semiArc.receiveShadow = true;
  group.add(semiArc);

  const loopCurbMat = new THREE.MeshStandardMaterial({
    map: createGraniteTexture(1, 3),
    color: 0xc3c5c6,
    roughness: 0.78,
  });
  [
    [23.55, 24],
    [30, 30.45],
  ].forEach(([innerRadius, outerRadius]) => {
    const curb = new THREE.Mesh(
      new THREE.RingGeometry(innerRadius, outerRadius, 96, 1, Math.PI, Math.PI),
      loopCurbMat
    );
    curb.rotation.x = -Math.PI / 2;
    curb.position.set(0, 0.052, -8);
    curb.receiveShadow = true;
    group.add(curb);
  });

  const loopMarkMat = new THREE.MeshStandardMaterial({ color: 0xe7e4dc, roughness: 0.78 });
  const loopDashGeo = new THREE.BoxGeometry(0.16, 0.012, 1.45);
  for (let i = 0; i < 18; i++) {
    const angle = Math.PI + ((i + 0.5) / 18) * Math.PI;
    const dash = new THREE.Mesh(loopDashGeo, loopMarkMat);
    dash.position.set(
      Math.cos(angle) * 27,
      0.027,
      -8 - Math.sin(angle) * 27
    );
    dash.rotation.y = Math.atan2(-Math.sin(angle), -Math.cos(angle));
    group.add(dash);
  }

  const gateLoopConnector = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 5.5), roadMat);
  gateLoopConnector.rotation.x = -Math.PI / 2;
  gateLoopConnector.position.set(0, 0.019, 24.75);
  gateLoopConnector.receiveShadow = true;
  group.add(gateLoopConnector);

  // Portico Driveway Loop in front of Dr. M.G.R Block
  const porticoPad = new THREE.Mesh(new THREE.PlaneGeometry(24, 6), roadMat);
  porticoPad.rotation.x = -Math.PI / 2;
  porticoPad.position.set(0, 0.0205, -18.5);
  porticoPad.receiveShadow = true;
  group.add(porticoPad);

  // 3. Main Gate Fountain Garden (D-shaped raised lawn island with 3-horse fountain, Cycas palms & traffic signs)
  const mainFountainUpdater = _buildMainGateFountainGarden(group, collisionManager, waterSystem);
  const brickTex = createBrickPaverTexture(10, 10);
  const brickMat = new THREE.MeshStandardMaterial({
    map: brickTex,
    roughness: 0.82,
  });

  // Side red-brick pedestrian paths with tactile 3D brick normal map
  const brickMatNorm = new THREE.MeshStandardMaterial({
    map: brickTex,
    normalMap: createBrickNormalTexture(10, 10),
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.82,
  });
  [-8.5, 8.5].forEach((x) => {
    const sidewalk = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 40), brickMatNorm);
    sidewalk.rotation.x = -Math.PI / 2;
    sidewalk.position.set(x, 0.021, 31);
    sidewalk.receiveShadow = true;
    group.add(sidewalk);
  });

  // 4. Instanced Organic Botanical Trees, Palms, Soil Beds, 3D Wind Grass & Varied Species
  _addInstancedTrees(group, collisionManager);
  addVariedCampusTrees(group, collisionManager, (x, z) => isOnMainGateCircularRoad(x, z, 5));
  const grassWindUniform = addInstancedGrassField(
    group,
    CAMPUS_GRASS_PATCHES,
    0.016,
    4242,
    (x, z) => isOnMainGateCircularRoad(x, z, 0.5)
  );

  // 5. Campus Benches, Dustbins & Security Bollards
  _addBenches(group, collisionManager);
  _addCampusBinsAndBollards(group, collisionManager);

  // 6. Detailed Arch Street Lamps
  _addStreetLamps(group, collisionManager);

  // 7. Big Campus Front Boundary Wall (South perimeter only, leaving Main Gate & Gate 3A open)
  _buildFrontBoundaryWall(group, collisionManager);

  const treeLib = getRealisticTreeLibrary();
  group.userData.update = (dt, time = performance.now() * 0.001) => {
    grassWindUniform.value = time;
    treeLib.windTimeUniform.value = time;
    if (fountainUpdater) fountainUpdater(dt, time);
    if (mainFountainUpdater) mainFountainUpdater(dt, time);
  };
  return group;
}

function _buildFrontBoundaryWall(group, collisionManager) {
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe7dec8, roughness: 0.8 });
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0x7c5338, roughness: 0.85 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xc2b296, roughness: 0.65 });
  const grillMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.5, metalness: 0.5 });

  function addWallRun(x1, z1, x2, z2) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;

    const seg = new THREE.Group();
    seg.position.set(cx, 0, cz);
    seg.rotation.y = angle;

    // Lower masonry wall (2.3m), brick plinth (0.45m), coping cap, and upper iron grill (0.75m)
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.45, len), plinthMat);
    plinth.position.y = 0.225;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.54, 2.0, len), wallMat);
    body.position.y = 1.45;
    body.castShadow = true;
    body.receiveShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.14, len), capMat);
    cap.position.y = 2.52;
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, len), grillMat);
    topRail.position.y = 3.25;
    seg.add(plinth, body, cap, topRail);

    // Pillars every 8m
    const count = Math.max(2, Math.round(len / 8) + 1);
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1) - 0.5;
      const pz = t * len;
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.85, 3.55, 0.85), wallMat);
      pil.position.set(0, 1.775, pz);
      pil.castShadow = true;
      const pilCap = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.18, 0.98), capMat);
      pilCap.position.set(0, 3.64, pz);
      seg.add(pil, pilCap);
    }

    group.add(seg);

    // Collision boxes along the run
    const steps = Math.max(1, Math.ceil(len / 6));
    for (let i = 0; i < steps; i++) {
      const f = (i + 0.5) / steps;
      const sx = x1 + dx * f;
      const sz = z1 + dz * f;
      const boxLen = len / steps + 0.4;
      const isAlongX = Math.abs(dx) > Math.abs(dz);
      collisionManager.addCenteredBox(
        sx,
        1.7,
        sz,
        isAlongX ? boxLen : 0.9,
        3.4,
        isAlongX ? 0.9 : boxLen,
        'exterior',
        'Campus Front Boundary Wall'
      );
    }
  }

  // Front (South) & West campus boundary matching the red map line (leaving Main Gate & Gate 3A open)
  addWallRun(-124, 44, -11.1, 44);   // West of Main Gate (Parking front)
  addWallRun(-124, 44, -128, -8);    // West edge beside Parking Lot
  addWallRun(-128, -8, -135.5, -46); // Angling NW past CDMM & Health Centre
  addWallRun(-135.5, -46, -135.5, -114); // North along West side of GDN Block
  addWallRun(11.1, 44, 38, 53);       // East of Main Gate angling to Kalpana Chawla Ground
  addWallRun(38, 53, 171, 53);        // In front of Kalpana Chawla Ground
  addWallRun(171, 53, 171, 73);       // Step South along Hostel West Road
  addWallRun(171, 73, 246.8, 70);     // In front of Girls Hostel B Block up to Gate 3A
  addWallRun(257.2, 70, 272, 70);     // East of Gate 3A
}

function _buildMainGateFountainGarden(group, collisionManager, waterSystem = null) {
  const garden = new THREE.Group();
  garden.position.set(0, 0, 2);

  const wallMat = new THREE.MeshStandardMaterial({
    map: createGraniteTexture(1, 3),
    color: 0x8e9299,
    roughness: 0.78,
  });
  const copingMat = new THREE.MeshStandardMaterial({
    map: createGraniteTexture(2, 1),
    color: 0xcfbca2,
    roughness: 0.65,
  });
  const lawnMat = new THREE.MeshStandardMaterial({
    map: createGrassTexture(8),
    normalMap: createGrassNormalTexture(8),
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.9,
  });

  // D-shaped / semi-elliptical raised garden island (flat North edge z = -7, curving South to z = +9.5)
  const shape = new THREE.Shape();
  const rx = 18.5;
  const rzFront = 11.5;
  shape.moveTo(-rx, -6.5);
  shape.lineTo(rx, -6.5);
  const segs = 28;
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI;
    const px = Math.cos(a) * rx;
    const pz = -6.5 + Math.sin(a) * rzFront;
    shape.lineTo(px, pz);
  }
  shape.closePath();

  const lawnGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.42, bevelEnabled: false });
  lawnGeo.rotateX(Math.PI / 2);
  const lawnMesh = new THREE.Mesh(lawnGeo, lawnMat);
  lawnMesh.position.y = 0.42;
  lawnMesh.receiveShadow = true;
  garden.add(lawnMesh);

  // Low grey stone retaining wall + tan coping cap around the perimeter
  const pts = shape.getPoints(36);
  for (let i = 0; i < pts.length - 1; i++) {
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const dx = p2.x - p1.x;
    const dz = p2.y - p1.y;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) continue;
    const angle = Math.atan2(dx, dz);
    const cx = (p1.x + p2.x) / 2;
    const cz = (p1.y + p2.y) / 2;

    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.46, len + 0.08), wallMat);
    wall.position.set(cx, 0.23, cz);
    wall.rotation.y = angle;
    wall.castShadow = true;
    wall.receiveShadow = true;

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, len + 0.1), copingMat);
    cap.position.set(cx, 0.48, cz);
    cap.rotation.y = angle;
    garden.add(wall, cap);

    if (i % 2 === 0) {
      collisionManager.addCenteredBox(cx, 0.45, cz + 2, 1.1, 0.9, 1.1, 'exterior', 'MGR Garden Wall');
    }
  }

  // Central Circular Stone Fountain with 3-Horse / Mythical Sculpture
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd1cdc4, roughness: 0.7 });
  const sculptMat = new THREE.MeshStandardMaterial({ color: 0xbab4a8, roughness: 0.72 });
  const basinWall = new THREE.Mesh(new THREE.CylinderGeometry(3.55, 3.65, 0.68, 32), stoneMat);
  basinWall.position.set(0, 0.72, -1.2);
  const basinRim = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.24, 10, 32), copingMat);
  basinRim.rotation.x = Math.PI / 2;
  basinRim.position.set(0, 1.06, -1.2);
  const fountainApron = new THREE.Mesh(
    new THREE.RingGeometry(3.85, 4.9, 64),
    new THREE.MeshStandardMaterial({
      map: createBrickPaverTexture(2, 2),
      normalMap: createBrickNormalTexture(2, 2),
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.84,
    })
  );
  fountainApron.rotation.x = -Math.PI / 2;
  fountainApron.position.set(0, 0.438, -1.2);
  const fBounds = { minX: -3.3, maxX: 3.3, minZ: -2.5, maxZ: 4.1 };
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(3.3, 32),
    waterSystem
      ? waterSystem.createWaterMaterial({
          shallowColor: 0x38d9f5,
          deepColor: 0x0b7b9e,
          waveAmp: 0.022,
          waveFreq: 1.8,
          bounds: fBounds,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0x2692b8,
          roughness: 0.05,
          metalness: 0.25,
          clearcoat: 1.0,
          envMapIntensity: 2.2,
          transparent: true,
          opacity: 0.78,
        })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0.92, -1.2);
  if (waterSystem) {
    waterSystem.registerWaterVolume({
      id: 'main-gate-fountain',
      surfaceY: 0.92,
      bedY: 0.68,
      deepBedY: 0.68,
      bounds: fBounds,
      swimEnabled: false,
      canSubmerge: false,
      waveAmp: 0.022,
      waveFreq: 1.8,
    });
  }

  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 1.15, 20), stoneMat);
  ped.position.set(0, 1.15, -1.2);
  const pedTop = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.95, 0.22, 20), copingMat);
  pedTop.position.set(0, 1.75, -1.2);
  garden.add(basinWall, basinRim, fountainApron, water, ped, pedTop);
  collisionManager.addCenteredBox(0, 0.9, 0.8, 7.2, 1.8, 7.2, 'exterior', 'MGR Front Fountain');

  // 3 Sculpted Figures facing outward on pedestal
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    const fig = new THREE.Group();
    fig.position.set(Math.cos(a) * 0.48, 1.86, -1.2 + Math.sin(a) * 0.48);
    fig.rotation.y = -a + Math.PI / 2;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.82, 0.62), sculptMat);
    body.position.y = 0.41;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.42), sculptMat);
    head.position.set(0, 0.92, 0.12);
    fig.add(body, head);
    garden.add(fig);
  }

  // Animated water spray jets
  const jets = [];
  const jetMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.7 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const jet = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.75, 6), jetMat);
    jet.position.set(Math.cos(a) * 1.4, 1.35, -1.2 + Math.sin(a) * 1.4);
    jet.userData.dynamic = true;
    garden.add(jet);
    jets.push(jet);
  }

  // 2 Prominent Cycas / Sago Palms flanking the fountain (matching photo)
  const lib = getRealisticTreeLibrary();
  const trunkMat = lib.barkMats.dark;
  const frondMat = lib.foliageMats.palm;
  const palmArchGeo = lib.archetypes.palm.leafGeo;
  const shrubLeafGeo = lib.archetypes.oak.leafGeo;
  const shrubLeafMat = lib.foliageMats.lush;

  [[-5.6, -0.4], [5.8, -0.4]].forEach(([cx, cz]) => {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 1.35, 10), trunkMat);
    trunk.position.set(cx, 1.0, cz);
    trunk.castShadow = true;
    const crown = new THREE.Mesh(palmArchGeo, frondMat);
    crown.scale.setScalar(0.62);
    crown.position.set(cx, -2.05, cz);
    garden.add(trunk, crown);
  });

  // Botanical Flowering Shrubs (leaf clusters instead of blocky dodecahedrons)
  const blossomMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.55 });
  [[-3.6, 2.2], [8.2, 0.6], [-8.8, -3.4]].forEach(([sx, sz], i) => {
    const shrub = new THREE.Mesh(shrubLeafGeo, shrubLeafMat);
    shrub.scale.setScalar(0.36);
    shrub.position.set(sx, -0.55, sz);
    shrub.rotation.y = i * 1.1;
    garden.add(shrub);
    for (let b = 0; b < 5; b++) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), blossomMat);
      fl.position.set(sx + (b - 2) * 0.32, 1.05 + (b % 2) * 0.14, sz + ((b % 3) - 1) * 0.28);
      garden.add(fl);
    }
  });

  // 2 Tall Arched Palm Trees on the left side of the Fountain Island
  [[-10.2, -2.5], [-8.2, -4.5]].forEach(([px, pz], idx) => {
    const palm = new THREE.Group();
    palm.position.set(px, 0.4, pz);
    palm.rotation.y = idx * 1.4;
    const pTrunk = new THREE.Mesh(lib.archetypes.palm.trunkGeo, lib.barkMats.brown);
    const pCrown = new THREE.Mesh(lib.archetypes.palm.leafGeo, lib.foliageMats.palm);
    pTrunk.castShadow = true;
    palm.add(pTrunk, pCrown);
    garden.add(palm);
  });

  // Green "KEEP LEFT" Sign on black/white striped pole (Front-Right)
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 });
  const keepPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.75, 8), poleMat);
  keepPole.position.set(5.4, 1.25, 3.2);
  const keepSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.72, 0.08),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['KEEP LEFT', '←'], {
        width: 256, height: 112, bgColor: '#15803d', textColor: '#ffffff', font: 'bold 34px sans-serif', borderColor: '#ffffff',
      }),
    })
  );
  keepSign.position.set(5.4, 1.85, 3.2);
  garden.add(keepPole, keepSign);

  // Red Triangular Roundabout Sign (Front-Left)
  const triPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.85, 8), poleMat);
  triPole.position.set(-10.2, 1.3, 1.8);
  const triSign = new THREE.Mesh(
    new THREE.ConeGeometry(0.55, 0.9, 3),
    new THREE.MeshBasicMaterial({ color: 0xdc2626 })
  );
  triSign.rotation.x = Math.PI / 2;
  triSign.scale.set(1, 0.1, 1);
  triSign.position.set(-10.2, 2.05, 1.8);
  const triInner = new THREE.Mesh(
    new THREE.ConeGeometry(0.38, 0.62, 3),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  triInner.rotation.x = Math.PI / 2;
  triInner.scale.set(1, 0.12, 1);
  triInner.position.set(-10.2, 2.03, 1.82);
  garden.add(triPole, triSign, triInner);

  // Small dark floodlight aimed at fountain
  const flood = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.25, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x1e293b })
  );
  flood.position.set(2.8, 0.62, 2.6);
  flood.rotation.x = -0.45;
  garden.add(flood);

  group.add(garden);

  let mRipCd = 0;
  return (dt, time) => {
    mRipCd -= dt;
    for (let i = 0; i < jets.length; i++) {
      const s = 0.85 + 0.28 * Math.sin(time * 5.2 + i * 1.1);
      jets[i].scale.set(1, s, 1);
      jets[i].position.y = 1.15 + s * 0.25;
    }
    if (waterSystem && mRipCd <= 0) {
      waterSystem.spawnRipple(0, 0.8, 0.4);
      mRipCd = 0.55;
    }
  };
}

function _buildFlemingFountain(group, collisionManager, fx, fz) {
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xb9b4aa, roughness: 0.78 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd4d7dc, roughness: 0.68 });
  const lawnMat = new THREE.MeshStandardMaterial({ color: 0x458e36, roughness: 0.9 });

  // Circular raised stone-walled green roundabout island
  const curbWall = new THREE.Mesh(new THREE.CylinderGeometry(5.3, 5.4, 0.55, 32), curbMat);
  curbWall.position.set(fx, 0.275, fz);
  curbWall.receiveShadow = true;
  group.add(curbWall);

  const grassTop = new THREE.Mesh(new THREE.CylinderGeometry(4.95, 4.95, 0.08, 32), lawnMat);
  grassTop.position.set(fx, 0.56, fz);
  grassTop.receiveShadow = true;
  group.add(grassTop);

  // Central Stepped Octagonal Stone Pedestal Monument (from Street View photo)
  const plinth1 = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.85, 0.55, 8), stoneMat);
  plinth1.position.set(fx, 0.84, fz);
  plinth1.castShadow = true;

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.45, 1.45, 8), stoneMat);
  shaft.position.set(fx, 1.82, fz);
  shaft.castShadow = true;

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.45, 16), stoneMat);
  collar.position.set(fx, 2.75, fz);
  collar.castShadow = true;

  const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.65, 0.95, 14), stoneMat);
  urn.position.set(fx, 3.45, fz);
  urn.castShadow = true;
  group.add(plinth1, shaft, collar, urn);

  // Ornamental Spiky Agave / Aloe Plant crowning the top urn
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x9bb36b, roughness: 0.7 });
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.15, 5), leafMat);
    leaf.position.set(
      fx + Math.cos(angle) * 0.32,
      4.22,
      fz + Math.sin(angle) * 0.32
    );
    leaf.rotation.z = -Math.cos(angle) * 0.45;
    leaf.rotation.x = Math.sin(angle) * 0.45;
    leaf.castShadow = true;
    group.add(leaf);
  }
  const centerLeaf = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.3, 5), leafMat);
  centerLeaf.position.set(fx, 4.4, fz);
  group.add(centerLeaf);

  collisionManager.addCenteredBox(fx, 1.5, fz, 10.6, 3.0, 10.6, 'exterior', 'Fleming Roundabout Island');

  return () => {};
}

function _addInstancedTrees(group, collisionManager) {
  const canopyCoords = [
    [-18, 22], [-22, 10], [-20, -2], [-28, 16], [-30, 4],
    [18, 22], [22, 10], [20, -2], [28, 16], [30, 4],
    [-36, -6], [-34, 12], [-34, 28], [-22, 34], [-15, 42],
    [36, -6], [42, 12], [38, 28], [22, 34], [15, 42],
    [-34, -2], [44, 0], [-92, -28], [58, -22],
  ];

  const types = ['oak', 'elm', 'oak', 'willow'];
  const folKeys = ['rich', 'mid', 'lush', 'lime'];
  const spots = canopyCoords.map(([x, z], i) => ({
    x,
    z,
    scale: 0.9 + (i % 4) * 0.12,
    type: types[i % types.length],
    barkKey: i % 2 === 0 ? 'brown' : 'dark',
    foliageKey: folKeys[i % folKeys.length],
    rotY: (i * 1.15) % (Math.PI * 2),
  }));

  const palmCoords = [
    [-11.5, 28], [-11.5, 19], [-11.5, 10], [-11.5, 1],
    [11.5, 28], [11.5, 19], [11.5, 10], [11.5, 1],
    [-26, -18], [26, -18],
  ];
  palmCoords.forEach(([x, z], i) => {
    spots.push({
      x,
      z,
      scale: 0.96 + (i % 3) * 0.08,
      type: 'palm',
      barkKey: 'brown',
      foliageKey: 'palm',
      rotY: (i * 0.85) % (Math.PI * 2),
    });
  });

  addInstancedForest(
    group,
    collisionManager,
    spots.filter(({ x, z }) => !isOnMainGateCircularRoad(x, z, 5)),
    { addCollider: true, label: 'Campus Tree' }
  );
}

/**
 * Builds spatially-chunked instanced wind-blown grass tufts with vertex-shader distance culling.
 */
export function addInstancedGrassField(group, patches, baseY = 0.016, seedValue = 4242, excludePosition = null) {
  const windTime = { value: 0 };

  const positions = [];
  const colors = [];
  const indices = [];
  let vertexIndex = 0;
  for (let blade = 0; blade < 3; blade++) {
    const angle = (blade * Math.PI * 2) / 3;
    const sideX = Math.cos(angle);
    const sideZ = Math.sin(angle);
    const bendX = -sideZ * 0.075;
    const bendZ = sideX * 0.075;
    const halfWidth = 0.028;
    const segmentCount = 2;
    for (let segment = 0; segment < segmentCount; segment++) {
      const t0 = segment / segmentCount;
      const t1 = (segment + 1) / segmentCount;
      const width0 = halfWidth * (1 - t0 * 0.95);
      const width1 = halfWidth * (1 - t1 * 0.95);
      const curve = (t) => t * t;
      const x0 = bendX * curve(t0);
      const z0 = bendZ * curve(t0);
      const x1 = bendX * curve(t1);
      const z1 = bendZ * curve(t1);
      const verts = [
        x0 - sideX * width0, t0, z0 - sideZ * width0,
        x0 + sideX * width0, t0, z0 + sideZ * width0,
        x1 - sideX * width1, t1, z1 - sideZ * width1,
        x1 + sideX * width1, t1, z1 + sideZ * width1,
      ];
      positions.push(...verts);
      const shade = (t) => {
        const root = [0.29, 0.32, 0.19];
        const mid = [0.19, 0.48, 0.16];
        const tip = [0.76, 0.72, 0.34];
        const from = t < 0.68 ? root : mid;
        const to = t < 0.68 ? mid : tip;
        const blend = t < 0.68 ? t / 0.68 : (t - 0.68) / 0.32;
        return from.map((value, channel) => value + (to[channel] - value) * blend);
      };
      for (const t of [t0, t0, t1, t1]) colors.push(...shade(t));
      indices.push(
        vertexIndex, vertexIndex + 1, vertexIndex + 2,
        vertexIndex + 1, vertexIndex + 3, vertexIndex + 2
      );
      vertexIndex += 4;
    }
  }
  const tuftGeo = new THREE.BufferGeometry();
  tuftGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  tuftGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  tuftGeo.setIndex(indices);
  tuftGeo.computeVertexNormals();

  const tuftMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  tuftMat.customProgramCacheKey = () => 'aaa-grass-tuft-wind-v4';
  tuftMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = windTime;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uTime;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         #ifdef USE_INSTANCING
           vec3 wAnchor = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
           float grassDist = length(cameraPosition.xz - wAnchor.xz);
           float distScale = 1.0 - smoothstep(30.0, 46.0, grassDist);
           if (distScale <= 0.005) {
             transformed = vec3(0.0);
           } else {
             vec2 clumpCell = floor(wAnchor.xz * 0.075);
             vec2 clumpFrac = fract(wAnchor.xz * 0.075);
             clumpFrac = clumpFrac * clumpFrac * (3.0 - 2.0 * clumpFrac);
             float clumpNoise = mix(
               mix(fract(sin(dot(clumpCell, vec2(127.1, 311.7))) * 43758.5453),
                   fract(sin(dot(clumpCell + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453), clumpFrac.x),
               mix(fract(sin(dot(clumpCell + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453),
                   fract(sin(dot(clumpCell + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453), clumpFrac.x),
               clumpFrac.y
             );
             float heightVariation = mix(0.84, 1.16, clumpNoise) * distScale;
             transformed.y *= heightVariation;
             transformed.xz *= distScale;
             float sway = sin(uTime * 1.4 + wAnchor.x * 0.075 + wAnchor.z * 0.061) * position.y * position.y * mix(0.16, 0.27, clumpNoise) * distScale;
             float gust = cos(uTime * 0.82 + wAnchor.z * 0.09 + wAnchor.x * 0.04) * position.y * position.y * mix(0.08, 0.15, clumpNoise) * distScale;
             transformed.x += sway;
             transformed.z += gust;
           }
         #endif`
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
         #ifdef USE_INSTANCING
           if (distScale <= 0.005) {
             gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
           }
         #endif`
      );
  };

  const palette = [0x3b782f, 0x498d38, 0x5b9d40, 0x2f6826, 0x6ba544, 0x769e3d];
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  let seed = seedValue;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const hash = (x, z) => {
    const value = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
    return value - Math.floor(value);
  };
  const valueNoise = (x, z) => {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const fx = x - ix;
    const fz = z - iz;
    const sx = fx * fx * (3 - 2 * fx);
    const sz = fz * fz * (3 - 2 * fz);
    const top = hash(ix, iz) * (1 - sx) + hash(ix + 1, iz) * sx;
    const bottom = hash(ix, iz + 1) * (1 - sx) + hash(ix + 1, iz + 1) * sx;
    return top * (1 - sz) + bottom * sz;
  };

  for (const patch of patches) {
    const patchTarget = Math.max(1, Math.round(patch.count * 0.6));
    const grassInst = new THREE.InstancedMesh(tuftGeo, tuftMat, patchTarget);
    grassInst.receiveShadow = false;
    grassInst.castShadow = false;

    let idx = 0;
    for (let i = 0; i < patchTarget; i++) {
      const gx = patch.xMin + nextRand() * (patch.xMax - patch.xMin);
      const gz = patch.zMin + nextRand() * (patch.zMax - patch.zMin);
      if (nextRand() > 0.65 + valueNoise(gx * 0.075, gz * 0.075) * 0.3) continue;
      const sy = 0.8 + nextRand() * 0.85;
      const sxz = 0.92 + nextRand() * 0.65;
      const rotationY = nextRand() * Math.PI * 2;
      const color = palette[Math.floor(nextRand() * palette.length)];
      if (excludePosition && excludePosition(gx, gz)) continue;
      dummy.position.set(gx, baseY, gz);
      dummy.rotation.set(0, rotationY, 0);
      dummy.scale.set(sxz, sy, sxz);
      dummy.updateMatrix();
      grassInst.setMatrixAt(idx, dummy.matrix);
      grassInst.setColorAt(idx, cTmp.setHex(color));
      idx++;
    }
    if (idx > 0) {
      grassInst.count = idx;
      grassInst.instanceMatrix.needsUpdate = true;
      if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
      grassInst.computeBoundingSphere();
      group.add(grassInst);
    } else {
      grassInst.dispose();
    }
  }

  return windTime;
}

function _addBenches(group, collisionManager) {
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8a5832, roughness: 0.72 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x1e242c, metalness: 0.55, roughness: 0.45 });
  const shadowMat = new THREE.MeshBasicMaterial({
    map: createContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.6,
  });

  const benchSpecs = [
    { x: -12.5, z: 14.5, ry: Math.PI / 2, sitters: [{ girl: false, v: 2, x: -0.45, ry: 0.14 }, { girl: true, v: 1, x: 0.45, ry: -0.14 }] },
    { x: 12.5, z: 14.5, ry: -Math.PI / 2, sitters: [{ girl: true, v: 3, x: 0.0, ry: -0.05 }] },
    { x: -12.5, z: 5.5, ry: Math.PI / 2, sitters: [] },
    { x: 12.5, z: 5.5, ry: -Math.PI / 2, sitters: [{ girl: false, v: 4, x: -0.35, ry: 0.08 }] },
  ];

  benchSpecs.forEach(({ x, z, ry, sitters }) => {
    if (isOnMainGateCircularRoad(x, z, 1.5)) return;
    const bench = new THREE.Group();
    bench.position.set(x, 0, z);
    bench.rotation.y = ry;

    const ao = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.1), shadowMat);
    ao.rotation.x = -Math.PI / 2;
    ao.position.y = 0.014;
    bench.add(ao);

    // Individual contoured wooden slats instead of a solid plank brick
    [-0.18, 0.0, 0.18].forEach((sz) => {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.055, 0.15), woodMat);
      slat.position.set(0, 0.47, sz);
      slat.castShadow = true;
      slat.receiveShadow = true;
      bench.add(slat);
    });
    [0.68, 0.86].forEach((by) => {
      const bSlat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.13, 0.055), woodMat);
      bSlat.position.set(0, by, -0.26);
      bSlat.rotation.x = -0.14;
      bSlat.castShadow = true;
      bench.add(bSlat);
    });
    [-0.92, 0.92].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.56), legMat);
      leg.position.set(lx, 0.24, 0);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.52), legMat);
      arm.position.set(lx, 0.64, -0.02);
      const armPost = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.2, 6), legMat);
      armPost.position.set(lx, 0.54, 0.2);
      bench.add(leg, arm, armPost);
    });

    sitters.forEach((s) => {
      const npc = createSeatedPerson(s.girl, s.v, { pose: 'talking' });
      npc.position.set(s.x, 0.45, 0.04);
      npc.rotation.y = s.ry;
      bench.add(npc);
    });

    group.add(bench);
    collisionManager.addObject(bench, 'exterior', 'Campus Bench');
  });
}

function _addCampusBinsAndBollards(group, collisionManager) {
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x2a313b, metalness: 0.65, roughness: 0.4 });
  const greenBinMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.48 });
  const blueBinMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.48 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });

  // Twin sorted campus dustbins along main pedestrian walks
  const binSpots = [
    [-9.4, 24.5], [9.4, 24.5], [-9.4, 38.0], [9.4, 38.0],
    [-19.5, -19.0], [19.5, -19.0], [72.0, -18.5], [134.0, -18.5],
  ];
  const binGeo = new THREE.CylinderGeometry(0.2, 0.17, 0.62, 12);
  const lidGeo = new THREE.SphereGeometry(0.205, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);
  binSpots.forEach(([bx, bz]) => {
    const g = new THREE.Group();
    g.position.set(bx, 0, bz);
    const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.9, 8), metalMat);
    frame.position.set(0, 0.45, 0);
    g.add(frame);
    [-0.25, 0.25].forEach((ox, idx) => {
      const m = idx === 0 ? greenBinMat : blueBinMat;
      const body = new THREE.Mesh(binGeo, m);
      body.position.set(ox, 0.42, 0);
      body.castShadow = true;
      const lid = new THREE.Mesh(lidGeo, metalMat);
      lid.position.set(ox, 0.72, 0);
      g.add(body, lid);
    });
    group.add(g);
    collisionManager.addCenteredBox(bx, 0.45, bz, 0.9, 0.9, 0.45, 'exterior', 'Campus Recycling Bins');
  });

  // Steel reflective safety bollards along Entry Avenue crosswalk & MGR plaza edge
  const bollardSpots = [
    [-7.3, 29.5], [-7.3, 25.5], [7.3, 29.5], [7.3, 25.5],
    [-14.0, -18.4], [-11.5, -18.4], [11.5, -18.4], [14.0, -18.4],
  ];
  const bolGeo = new THREE.CylinderGeometry(0.075, 0.085, 0.85, 10);
  const bolBandGeo = new THREE.CylinderGeometry(0.078, 0.078, 0.1, 10);
  bollardSpots.forEach(([x, z]) => {
    const b = new THREE.Mesh(bolGeo, metalMat);
    b.position.set(x, 0.425, z);
    b.castShadow = true;
    const band = new THREE.Mesh(bolBandGeo, stripeMat);
    band.position.set(x, 0.68, z);
    group.add(b, band);
    collisionManager.addCenteredBox(x, 0.45, z, 0.24, 0.9, 0.24, 'exterior', 'Road Bollard');
  });

  // Compact painted bay off MGR East / Library Approach for parked motorbikes & bicycle rack
  const bayPad = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 0.04, 3.4),
    new THREE.MeshStandardMaterial({ color: 0x646b75, roughness: 0.88 })
  );
  bayPad.position.set(50.8, 0.02, -19.8);
  bayPad.receiveShadow = true;
  group.add(bayPad);

  const rackMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.35 });
  const rackBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, 0.75), rackMat);
  rackBase.position.set(47.4, 0.05, -19.8);
  group.add(rackBase);
  for (let u = -1.2; u <= 1.25; u += 0.8) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.024, 6, 14, Math.PI), rackMat);
    loop.position.set(47.4 + u, 0.07, -19.8);
    loop.rotation.y = Math.PI / 2;
    loop.castShadow = true;
    group.add(loop);
  }
  collisionManager.addCenteredBox(47.4, 0.35, -19.8, 3.2, 0.7, 0.85, 'exterior', 'Bicycle Rack');

  [
    { x: 52.6, col: 0x0ea5e9, ry: Math.PI },
    { x: 54.6, col: 0x1e293b, ry: Math.PI * 0.96 },
  ].forEach(({ x, col, ry }) => {
    const parked = createRealisticMotorbike(col);
    parked.root.position.set(x, 0.02, -19.8);
    parked.root.rotation.y = ry;
    group.add(parked.root);
    collisionManager.addCenteredBox(x, 0.65, -19.8, 0.85, 1.3, 2.2, 'exterior', 'Parked Motorbike');
  });
}

function _createLampGroundHaloTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 126);
  g.addColorStop(0, 'rgba(255, 224, 150, 0.72)');
  g.addColorStop(0.45, 'rgba(255, 198, 108, 0.28)');
  g.addColorStop(1, 'rgba(255, 180, 90, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function _addStreetLamps(group, collisionManager) {
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x262d36, metalness: 0.65, roughness: 0.4 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d1,
    emissive: 0xffe4a0,
    emissiveIntensity: 0.6,
  });
  const haloMat = new THREE.MeshBasicMaterial({
    map: _createLampGroundHaloTexture(),
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  haloMat.userData.isLampHalo = true;

  const lampCoords = [
    [-7.6, 32], [7.6, 32],
    [-7.6, 20], [7.6, 20],
    [-7.6, 0], [7.6, 0],
    [-20, -21], [20, -21],
    [42, -18.5], [86, -18.5], [118, -18.5], [150, -18.5],
  ];

  const baseGeo = new THREE.CylinderGeometry(0.14, 0.2, 0.55, 10);
  const poleGeo = new THREE.CylinderGeometry(0.065, 0.1, 4.6, 10);
  const hoodGeo = new THREE.CylinderGeometry(0.16, 0.34, 0.16, 12);
  const bulbGeo = new THREE.SphereGeometry(0.18, 12, 8);
  const haloGeo = new THREE.PlaneGeometry(11.0, 11.0);

  lampCoords.forEach(([x, z]) => {
    if (isOnMainGateCircularRoad(x, z, 1.5)) return;
    const lamp = new THREE.Group();
    lamp.position.set(x, 0, z);
    const armDir = x < 0 ? 1 : -1;

    const plinth = new THREE.Mesh(baseGeo, poleMat);
    plinth.position.y = 0.275;
    plinth.castShadow = true;

    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.y = 2.5;
    pole.castShadow = true;

    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.85, 8), poleMat);
    arm.position.set(armDir * 0.38, 4.72, 0);
    arm.rotation.z = armDir * -Math.PI * 0.36;

    const hood = new THREE.Mesh(hoodGeo, poleMat);
    hood.position.set(armDir * 0.72, 4.86, 0);

    const head = new THREE.Mesh(bulbGeo, bulbMat);
    head.scale.set(1, 0.65, 1);
    head.position.set(armDir * 0.72, 4.76, 0);

    const groundHalo = new THREE.Mesh(haloGeo, haloMat);
    groundHalo.rotation.x = -Math.PI / 2;
    groundHalo.position.set(armDir * 0.72, 0.029, 0);

    lamp.add(plinth, pole, arm, hood, head, groundHalo);
    group.add(lamp);
    collisionManager.addCenteredBox(x, 1.5, z, 0.35, 3.0, 0.35, 'exterior', 'Street Lamp');
  });
}
