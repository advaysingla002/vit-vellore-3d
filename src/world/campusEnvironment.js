import * as THREE from 'three';
import {
  createAsphaltTexture,
  createBrickPaverTexture,
  createGraniteTexture,
  createGrassTexture,
} from '../core/textures.js';

/**
 * Builds the central VIT Vellore campus plaza: grass lawns, paved roads,
 * brick walkways, circular fountain plaza, instanced trees/palms, lamps, and benches.
 */
export function buildCampusEnvironment(collisionManager) {
  const group = new THREE.Group();
  group.name = 'CampusEnvironment';

  // 1. Grass Ground Plane
  const grassTex = createGrassTexture(36);
  const groundMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    roughness: 0.92,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(360, 360), groundMat);
  ground.position.set(25, 0, -45);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // 2. Paved Asphalt Avenue (Main Gate -> Plaza -> Front of MGR Block)
  const asphaltTex = createAsphaltTexture(3, 14);
  const roadMat = new THREE.MeshStandardMaterial({
    map: asphaltTex,
    roughness: 0.85,
  });

  // North-South entry road from Main Gate to Fountain Plaza
  const entryRoad = new THREE.Mesh(new THREE.PlaneGeometry(14, 34), roadMat);
  entryRoad.rotation.x = -Math.PI / 2;
  entryRoad.position.set(0, 0.015, 42);
  entryRoad.receiveShadow = true;
  group.add(entryRoad);

  // King Road (East-West avenue in front of Dr. M.G.R Block & Periyar Library)
  const kingRoad = new THREE.Mesh(new THREE.PlaneGeometry(220, 10), roadMat);
  kingRoad.rotation.x = -Math.PI / 2;
  kingRoad.position.set(35, 0.018, -12);
  kingRoad.receiveShadow = true;
  group.add(kingRoad);

  // North-South road separating Dr. M.G.R Block and Periyar Library
  const libSideRoad = new THREE.Mesh(new THREE.PlaneGeometry(8, 70), roadMat);
  libSideRoad.rotation.x = -Math.PI / 2;
  libSideRoad.position.set(64, 0.017, -42);
  libSideRoad.receiveShadow = true;
  group.add(libSideRoad);

  // Chandra Avenue (North-South road separating Main Building from CDMM & Parking)
  const chandraAve = new THREE.Mesh(new THREE.PlaneGeometry(8, 200), roadMat);
  chandraAve.rotation.x = -Math.PI / 2;
  chandraAve.position.set(-64, 0.017, -40);
  chandraAve.receiveShadow = true;
  group.add(chandraAve);

  // Side road just North of CDMM Building running West from Chandra Avenue
  const cdmmNorthRoad = new THREE.Mesh(new THREE.PlaneGeometry(54, 6), roadMat);
  cdmmNorthRoad.rotation.x = -Math.PI / 2;
  cdmmNorthRoad.position.set(-93, 0.017, -46);
  cdmmNorthRoad.receiveShadow = true;
  group.add(cdmmNorthRoad);

  // Fleming Road (East-West road behind Dr. M.G.R Block) & Roundabout
  const flemingRoad = new THREE.Mesh(new THREE.PlaneGeometry(220, 8), roadMat);
  flemingRoad.rotation.x = -Math.PI / 2;
  flemingRoad.position.set(20, 0.018, -86);
  flemingRoad.receiveShadow = true;
  group.add(flemingRoad);

  const flemingRoundabout = new THREE.Mesh(new THREE.RingGeometry(5.2, 11.2, 36), roadMat);
  flemingRoundabout.rotation.x = -Math.PI / 2;
  flemingRoundabout.position.set(0, 0.022, -86);
  flemingRoundabout.receiveShadow = true;
  group.add(flemingRoundabout);

  // Functioning Water Fountain in the center of Fleming Road Roundabout
  const fountainUpdater = _buildFlemingFountain(group, collisionManager, 0, -86);

  // Semi-circular Drive Loop from Main Gate around Main Gate Fountain up to King Road
  const semiArc = new THREE.Mesh(new THREE.RingGeometry(24, 30, 40, 1, 0, Math.PI), roadMat);
  semiArc.rotation.x = -Math.PI / 2;
  semiArc.position.set(0, 0.016, -8);
  semiArc.receiveShadow = true;
  group.add(semiArc);

  // Portico Driveway Loop in front of Dr. M.G.R Block
  const porticoPad = new THREE.Mesh(new THREE.PlaneGeometry(24, 6), roadMat);
  porticoPad.rotation.x = -Math.PI / 2;
  porticoPad.position.set(0, 0.019, -18.5);
  porticoPad.receiveShadow = true;
  group.add(porticoPad);

  // 3. Red-Brick Paver Walkways & Central Circular Fountain Plaza (from reference photo)
  const brickTex = createBrickPaverTexture(10, 10);
  const brickMat = new THREE.MeshStandardMaterial({
    map: brickTex,
    roughness: 0.82,
  });

  // Circular plaza base
  const plazaDisc = new THREE.Mesh(new THREE.CircleGeometry(14.5, 48), brickMat);
  plazaDisc.rotation.x = -Math.PI / 2;
  plazaDisc.position.set(0, 0.025, 10);
  plazaDisc.receiveShadow = true;
  group.add(plazaDisc);

  // Inner grey stone ring
  const graniteTex = createGraniteTexture(4, 4);
  const stoneRingMat = new THREE.MeshStandardMaterial({
    map: graniteTex,
    roughness: 0.72,
  });
  const innerRing = new THREE.Mesh(new THREE.RingGeometry(4.4, 9.2, 48), stoneRingMat);
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.set(0, 0.032, 10);
  innerRing.receiveShadow = true;
  group.add(innerRing);

  // Central green grass mound inside fountain plaza
  const mound = new THREE.Mesh(
    new THREE.CylinderGeometry(4.2, 4.5, 0.35, 32),
    new THREE.MeshStandardMaterial({ color: 0x4f943c, roughness: 0.9 })
  );
  mound.position.set(0, 0.175, 10);
  mound.receiveShadow = true;
  group.add(mound);

  // Curved black-granite fountain walls around the central circle
  const fountainMat = new THREE.MeshStandardMaterial({
    color: 0x26292e,
    roughness: 0.45,
    metalness: 0.15,
  });
  const fountainAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
  fountainAngles.forEach((angle) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.1, 1.1), fountainMat);
    const r = 8.4;
    const wx = Math.cos(angle) * r;
    const wz = 10 + Math.sin(angle) * r;
    wall.position.set(wx, 0.55, wz);
    wall.rotation.y = -angle + Math.PI / 2;
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);
    collisionManager.addObject(wall, 'exterior', 'Fountain Wall');
  });

  // Side red-brick pedestrian paths
  [-8.5, 8.5].forEach((x) => {
    const sidewalk = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 54), brickMat);
    sidewalk.rotation.x = -Math.PI / 2;
    sidewalk.position.set(x, 0.02, 24);
    sidewalk.receiveShadow = true;
    group.add(sidewalk);
  });

  // 4. Instanced Lush Canopy Trees & Palm Trees
  _addInstancedTrees(group, collisionManager);

  // 5. Campus Benches
  _addBenches(group, collisionManager);

  // 6. Street Lamps
  _addStreetLamps(group, collisionManager);

  group.userData.update = fountainUpdater;
  return group;
}

function _buildFlemingFountain(group, collisionManager, fx, fz) {
  const island = new THREE.Mesh(
    new THREE.CylinderGeometry(5.2, 5.4, 0.28, 32),
    new THREE.MeshStandardMaterial({ color: 0x458e36, roughness: 0.9 })
  );
  island.position.set(fx, 0.14, fz);
  island.receiveShadow = true;
  group.add(island);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xc8ccd0, roughness: 0.6 });
  const basinRim = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.28, 10, 32), stoneMat);
  basinRim.rotation.x = Math.PI / 2;
  basinRim.position.set(fx, 0.42, fz);
  basinRim.castShadow = true;

  const water = new THREE.Mesh(
    new THREE.CircleGeometry(3.0, 28),
    new THREE.MeshStandardMaterial({ color: 0x2692b8, roughness: 0.1, metalness: 0.4 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(fx, 0.46, fz);

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 1.4, 12), stoneMat);
  pedestal.position.set(fx, 0.95, fz);
  const topBowl = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.35, 0.3, 16), stoneMat);
  topBowl.position.set(fx, 1.55, fz);
  group.add(basinRim, water, pedestal, topBowl);
  collisionManager.addCenteredBox(fx, 0.9, fz, 6.4, 1.8, 6.4, 'exterior', 'Fleming Fountain');

  // Animated Water Spray Droplets (central plume + 8 outer jets)
  const dropCount = 36;
  const dropGeo = new THREE.SphereGeometry(0.09, 6, 6);
  const dropMat = new THREE.MeshBasicMaterial({ color: 0xdcf4ff, transparent: true, opacity: 0.85 });
  const drops = new THREE.InstancedMesh(dropGeo, dropMat, dropCount);
  group.add(drops);

  const dummy = new THREE.Object3D();
  let t = 0;

  return (dt) => {
    t += dt * 1.4;
    for (let i = 0; i < dropCount; i++) {
      const phase = (t + i / dropCount) % 1;
      if (i < 12) {
        // Central vertical plume
        const angle = i * 0.52;
        const r = phase * 0.65;
        const y = 1.65 + Math.sin(phase * Math.PI) * 1.85;
        dummy.position.set(fx + Math.cos(angle) * r, y, fz + Math.sin(angle) * r);
      } else {
        // 8 outer arcing jets into basin
        const jetIdx = i % 8;
        const angle = (jetIdx / 8) * Math.PI * 2;
        const r = 0.4 + phase * 2.2;
        const y = 1.45 + Math.sin(phase * Math.PI) * 1.05 - phase * 0.9;
        dummy.position.set(fx + Math.cos(angle) * r, y, fz + Math.sin(angle) * r);
      }
      const s = 1.0 - phase * 0.45;
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      drops.setMatrixAt(i, dummy.matrix);
    }
    drops.instanceMatrix.needsUpdate = true;
  };
}

function _addInstancedTrees(group, collisionManager) {
  // Canopy trees around lawns & outer avenue
  const canopyCoords = [
    [-18, 22], [-22, 10], [-20, -2], [-28, 16], [-30, 4],
    [18, 22], [22, 10], [20, -2], [28, 16], [30, 4],
    [-36, -6], [-34, 12], [-34, 28], [-22, 34], [-15, 42],
    [36, -6], [42, 12], [38, 28], [22, 34], [15, 42],
    [-34, -2], [44, 0], [-92, -28], [64, -28],
  ];

  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 3.2, 7);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5d4029, roughness: 0.9 });
  const crownGeo = new THREE.DodecahedronGeometry(2.4, 1);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x337a2c, roughness: 0.85 });

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, canopyCoords.length);
  const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, canopyCoords.length);
  trunkInst.castShadow = true;
  trunkInst.receiveShadow = true;
  crownInst.castShadow = true;
  crownInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  canopyCoords.forEach(([x, z], i) => {
    const scale = 0.88 + (i % 4) * 0.12;
    dummy.position.set(x, 1.6 * scale, z);
    dummy.scale.set(scale, scale, scale);
    dummy.rotation.y = (i * 1.1) % Math.PI;
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 4.1 * scale, z);
    dummy.scale.set(scale * 1.1, scale * 0.95, scale * 1.1);
    dummy.updateMatrix();
    crownInst.setMatrixAt(i, dummy.matrix);

    collisionManager.addCenteredBox(x, 1.6, z, 0.85, 3.2, 0.85, 'exterior', 'Tree Trunk');
  });

  group.add(trunkInst, crownInst);

  // Iconic VIT Palm Trees lining the avenue & plaza
  const palmCoords = [
    [-11.5, 28], [-11.5, 19], [-11.5, 10], [-11.5, 1],
    [11.5, 28], [11.5, 19], [11.5, 10], [11.5, 1],
    [-26, -18], [26, -18],
  ];

  const palmTrunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 6.2, 7);
  const palmTrunkMat = new THREE.MeshStandardMaterial({ color: 0x7c6855, roughness: 0.9 });
  const palmFrondGeo = new THREE.ConeGeometry(2.3, 1.4, 6);
  const palmFrondMat = new THREE.MeshStandardMaterial({ color: 0x458e34, roughness: 0.8 });

  const palmTrunks = new THREE.InstancedMesh(palmTrunkGeo, palmTrunkMat, palmCoords.length);
  const palmFronds = new THREE.InstancedMesh(palmFrondGeo, palmFrondMat, palmCoords.length);
  palmTrunks.castShadow = true;
  palmFronds.castShadow = true;

  palmCoords.forEach(([x, z], i) => {
    dummy.position.set(x, 3.1, z);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, i * 0.7, 0);
    dummy.updateMatrix();
    palmTrunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 6.3, z);
    dummy.rotation.set(Math.PI, i * 0.7, 0);
    dummy.updateMatrix();
    palmFronds.setMatrixAt(i, dummy.matrix);

    collisionManager.addCenteredBox(x, 1.8, z, 0.65, 3.6, 0.65, 'exterior', 'Palm Tree');
  });

  group.add(palmTrunks, palmFronds);
}

function _addBenches(group, collisionManager) {
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8a5832, roughness: 0.75 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x2b3038, roughness: 0.6 });

  const benchSpecs = [
    { x: -12.5, z: 14.5, ry: Math.PI / 2 },
    { x: 12.5, z: 14.5, ry: -Math.PI / 2 },
    { x: -12.5, z: 5.5, ry: Math.PI / 2 },
    { x: 12.5, z: 5.5, ry: -Math.PI / 2 },
  ];

  benchSpecs.forEach(({ x, z, ry }) => {
    const bench = new THREE.Group();
    bench.position.set(x, 0, z);
    bench.rotation.y = ry;

    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.6), woodMat);
    seat.position.y = 0.48;
    seat.castShadow = true;
    seat.receiveShadow = true;

    const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.5, 0.08), woodMat);
    back.position.set(0, 0.76, -0.26);
    back.castShadow = true;

    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.54), legMat);
    legL.position.set(-0.85, 0.24, 0);
    const legR = legL.clone();
    legR.position.x = 0.85;

    bench.add(seat, back, legL, legR);
    group.add(bench);
    collisionManager.addObject(bench, 'exterior', 'Campus Bench');
  });
}

function _addStreetLamps(group, collisionManager) {
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x353d47, metalness: 0.5, roughness: 0.5 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d1,
    emissive: 0xffe4a0,
    emissiveIntensity: 0.6,
  });

  const lampCoords = [
    [-7.6, 32], [7.6, 32],
    [-7.6, 20], [7.6, 20],
    [-7.6, 0], [7.6, 0],
    [-20, -10], [20, -10],
  ];

  lampCoords.forEach(([x, z]) => {
    const lamp = new THREE.Group();
    lamp.position.set(x, 0, z);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 4.6, 8), poleMat);
    pole.position.y = 2.3;
    pole.castShadow = true;

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), bulbMat);
    head.position.y = 4.7;

    lamp.add(pole, head);
    group.add(lamp);
    collisionManager.addCenteredBox(x, 1.5, z, 0.35, 3.0, 0.35, 'exterior', 'Street Lamp');
  });
}
