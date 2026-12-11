import * as THREE from 'three';
import {
  createGraniteTexture,
  createGrassNormalTexture,
  createGrassTexture,
  createPlasterBumpTexture,
  createPlasterNormalTexture,
  createRoadLaneTexture,
  createSignTexture,
  createWindowGlassTexture,
} from '../core/textures.js';
import { createDoubleDoorGate } from '../core/doors.js';
import { createDetailedWindowBatch } from '../core/architectureHelpers.js';
import { addInstancedForest, getRealisticTreeLibrary } from '../world/realisticTrees.js';

/**
 * Builds VIT's iconic 8-Floor Technology Tower (TT) North of VIT Lake & Food Court:
 * - Exact 8-floor stepped ziggurat silhouette from the reference photos
 * - Central pointed-arch dark glass atrium tower + 4 vertical black-glass shafts
 * - Deeply extended, detailed entrance portico with a compact fountain garden
 * - Connecting roads around the Technology Tower
 */
export function buildTechnologyTower(collisionManager) {
  const group = new THREE.Group();
  group.name = 'TechnologyTowerExterior';

  const tx = 338;
  const tz = -168;
  const baseW = 114;
  const baseD = 42;
  const numFloors = 8;
  const floorH = 3.8;

  const plasterNormal = createPlasterNormalTexture(8, 3);
  const plasterBump = createPlasterBumpTexture(8, 3);
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xf1ece2,
    normalMap: plasterNormal,
    normalScale: new THREE.Vector2(0.38, 0.38),
    bumpMap: plasterBump,
    bumpScale: 0.018,
    roughness: 0.78,
  });
  const bandMat = new THREE.MeshStandardMaterial({
    color: 0xd9d2c5,
    map: createGraniteTexture(4, 2),
    normalMap: plasterNormal,
    normalScale: new THREE.Vector2(0.28, 0.28),
    roughness: 0.68,
  });
  const darkGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    map: createWindowGlassTexture('#0f1f30'),
    roughness: 0.06,
    metalness: 0.72,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.35,
  });
  const atriumGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e3a5f,
    map: createWindowGlassTexture('#183a5c'),
    roughness: 0.05,
    metalness: 0.75,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 2.45,
  });
  const graniteMat = new THREE.MeshStandardMaterial({
    color: 0xd4c8b1,
    map: createGraniteTexture(1, 2),
    normalMap: plasterNormal,
    normalScale: new THREE.Vector2(0.52, 0.52),
    roughness: 0.62,
  });

  // 1. Connecting Roads around Technology Tower (South, North, East)
  function addRoad(w, len, x, z, eastWest = false) {
    const tex = createRoadLaneTexture(Math.max(1, Math.round(len / 10)));
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, len),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86 })
    );
    mesh.rotation.order = 'YXZ';
    mesh.rotation.x = -Math.PI / 2;
    if (eastWest) mesh.rotation.y = Math.PI / 2;
    mesh.position.set(x, 0.017, z);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  addRoad(7.0, 102, 361, -134, true);   // South TT road extension (x: 310..412)
  addRoad(7.0, 72, 410, -168, false);   // East TT road (z: -204..-132)

  // The loop opens onto the north edge of Jimmy Carter Road.
  const entryCenterX = tx;
  const entryCenterZ = -222.5;
  const entryGroup = new THREE.Group();
  entryGroup.position.set(entryCenterX, 0, entryCenterZ);
  group.add(entryGroup);

  function makeSemiEllipseRingGeometry(innerX, innerZ, outerX, outerZ, segments = 144) {
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= segments; i++) {
      const angle = Math.PI + (i / segments) * Math.PI;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const arcV = i / segments;

      positions.push(outerX * cos, outerZ * sin, 0, innerX * cos, innerZ * sin, 0);
      uvs.push(0, arcV, 1, arcV);

      if (i < segments) {
        const outer = i * 2;
        const inner = outer + 1;
        const nextOuter = outer + 2;
        const nextInner = outer + 3;
        indices.push(outer, nextOuter, inner, inner, nextInner, nextOuter);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }

  const entryDrive = new THREE.Mesh(
    makeSemiEllipseRingGeometry(26, 17, 33, 24),
    new THREE.MeshStandardMaterial({
      map: createRoadLaneTexture(7),
      roughness: 0.86,
    })
  );
  entryDrive.rotation.x = -Math.PI / 2;
  entryDrive.position.set(0, 0.024, 0);
  entryDrive.receiveShadow = true;
  entryGroup.add(entryDrive);

  const entryCurbMat = new THREE.MeshStandardMaterial({ color: 0xb9b2a5, roughness: 0.82 });
  [
    makeSemiEllipseRingGeometry(25.55, 16.55, 26, 17),
    makeSemiEllipseRingGeometry(33, 24, 33.45, 24.45),
  ]
    .forEach((geometry) => {
      const curb = new THREE.Mesh(geometry, entryCurbMat);
      curb.rotation.x = -Math.PI / 2;
      curb.position.set(0, 0.035, 0);
      curb.receiveShadow = true;
      entryGroup.add(curb);
    });

  // 2. 8-Floor Stepped Pyramid / Ziggurat Tower Structure (rotated 180° around (tx, tz))
  const ttBody = new THREE.Group();
  ttBody.position.set(tx, 0, tz);
  ttBody.rotation.y = Math.PI;
  group.add(ttBody);

  const ttWinSpecs = [];
  for (let f = 0; f < numFloors; f++) {
    const stepIn = f < 3 ? 0 : (f - 2) * 5.6;
    const fw = baseW - stepIn;
    const fd = baseD - (f < 3 ? 0 : (f - 2) * 1.4);
    const fy = f * floorH;

    const tier = new THREE.Mesh(new THREE.BoxGeometry(fw, floorH, fd), wallMat);
    tier.position.set(0, fy + floorH / 2, 0);
    tier.castShadow = true;
    tier.receiveShadow = true;
    ttBody.add(tier);
    if (f === 0) collisionManager.addCenteredBox(tx, floorH / 2, tz, fw, floorH, fd, 'exterior', 'Technology Tower');

    // Crisp horizontal floor slab cornice band
    const band = new THREE.Mesh(new THREE.BoxGeometry(fw + 0.65, 0.35, fd + 0.65), bandMat);
    band.position.set(0, fy + floorH - 0.15, 0);
    ttBody.add(band);

    // Recessed 3D architectural windows on South & North facades
    const winStep = 4.2;
    for (let wx = -fw / 2 + 3.2; wx <= fw / 2 - 3.2; wx += winStep) {
      if (Math.abs(wx) < 9.5) continue;
      ttWinSpecs.push({ x: wx, y: fy + 2.0, z: fd / 2 + 0.01, ry: 0, w: 2.3, h: 1.75 });
      ttWinSpecs.push({ x: wx, y: fy + 2.0, z: -fd / 2 - 0.01, ry: Math.PI, w: 2.3, h: 1.75 });
    }
  }
  createDetailedWindowBatch(ttBody, ttWinSpecs, 0xd9d2c5);

  const totalH = numFloors * floorH; // 30.4m

  // 3. Iconic Central Pointed-Arch Glass Curtain Wall Tower (South & North Centers)
  const archW = 14.5;
  const archH = totalH - 2.0;
  const peakShape = new THREE.Shape();
  peakShape.moveTo(-archW / 2, 0);
  peakShape.lineTo(archW / 2, 0);
  peakShape.lineTo(0, 4.2);
  peakShape.closePath();
  const peakGeo = new THREE.ExtrudeGeometry(peakShape, { depth: 1.4, bevelEnabled: false });
  peakGeo.translate(0, 0, -0.7);

  [baseD / 2 + 0.3, -baseD / 2 - 0.3].forEach((az) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(archW, archH, 1.4), wallMat);
    frame.position.set(0, archH / 2, az);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(archW - 2.2, archH - 2.2, 1.55), atriumGlassMat);
    glass.position.set(0, archH / 2, az);
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(1.6, archH - 1.5, 1.65), bandMat);
    mullion.position.set(0, archH / 2, az);
    const peak = new THREE.Mesh(peakGeo, wallMat);
    peak.position.set(0, archH, az);
    ttBody.add(frame, glass, mullion, peak);
  });

  // 4 Vertical Black-Glass Stair/Service Shafts flanking the wings
  [-34, -15, 15, 34].forEach((ox) => {
    const shaftH = Math.abs(ox) > 20 ? 22.8 : 30.4;
    [baseD / 2 + 0.12, -baseD / 2 - 0.12].forEach((sz) => {
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(2.6, shaftH, 0.5), darkGlassMat);
      shaft.position.set(ox, shaftH / 2, sz);
      ttBody.add(shaft);
    });
  });

  // Twin Rooftop Elevator / Water Towers + Red Rooftop Canopy
  [-28, 28].forEach((ox) => {
    const rTower = new THREE.Mesh(new THREE.BoxGeometry(8.5, 4.6, 8.5), wallMat);
    rTower.position.set(ox, totalH + 2.3, 0);
    ttBody.add(rTower);
  });
  const redCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(14, 0.35, 10),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 })
  );
  redCanopy.position.set(-10, totalH + 2.8, 0);
  redCanopy.rotation.z = 0.12;
  ttBody.add(redCanopy);

  // 4. Iconic Triangular-Gabled "VIT TECHNOLOGY TOWER" Entrance Portico
  const portLocalZ = baseD / 2 + 3.0;
  const canopyDepth = 9.6;
  const canopyCenterZ = portLocalZ + 3.8;
  const canopySlab = new THREE.Mesh(new THREE.BoxGeometry(22, 0.85, canopyDepth), wallMat);
  canopySlab.position.set(0, 5.95, canopyCenterZ);
  canopySlab.castShadow = true;
  canopySlab.receiveShadow = true;
  ttBody.add(canopySlab);

  const soffitMat = new THREE.MeshStandardMaterial({ color: 0x26374a, roughness: 0.58, metalness: 0.16 });
  const soffit = new THREE.Mesh(new THREE.BoxGeometry(20.8, 0.09, 8.6), soffitMat);
  soffit.position.set(0, 5.49, canopyCenterZ);
  ttBody.add(soffit);

  const soffitTrimMat = new THREE.MeshStandardMaterial({
    color: 0xc6a76b,
    metalness: 0.58,
    roughness: 0.34,
  });
  for (let x = -8; x <= 8; x += 4) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.07, 8.3), soffitTrimMat);
    rib.position.set(x, 5.42, canopyCenterZ);
    ttBody.add(rib);
  }
  const lightMat = new THREE.MeshStandardMaterial({
    color: 0xfff1c2,
    emissive: 0xffd988,
    emissiveIntensity: 1.25,
    roughness: 0.35,
  });
  for (let z = -3; z <= 3; z += 2) {
    const light = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.035, 0.09), lightMat);
    light.position.set(0, 5.42, canopyCenterZ + z);
    ttBody.add(light);
  }

  const fascia = new THREE.Mesh(new THREE.BoxGeometry(22.35, 0.28, 0.3), bandMat);
  fascia.position.set(0, 5.88, portLocalZ + 8.45);
  const fasciaLeft = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.28, canopyDepth), bandMat);
  fasciaLeft.position.set(-10.85, 5.88, canopyCenterZ);
  const fasciaRight = fasciaLeft.clone();
  fasciaRight.position.x = 10.85;
  ttBody.add(fascia, fasciaLeft, fasciaRight);

  const gableShape = new THREE.Shape();
  gableShape.moveTo(-9.1, 0);
  gableShape.lineTo(9.1, 0);
  gableShape.lineTo(0, 3.6);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.8, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08 });
  gableGeo.translate(0, 0, -0.4);
  const gable = new THREE.Mesh(gableGeo, bandMat);
  gable.position.set(0, 6.34, portLocalZ + 7.7);
  ttBody.add(gable);

  const columnXs = [-8.7, 8.7];
  const columnZs = [portLocalZ + 0.9, portLocalZ + 5.6];
  columnXs.forEach((px) => {
    columnZs.forEach((pz) => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.34, 1.55), graniteMat);
      base.position.set(px, 0.17, pz);
      const baseCap = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.22, 1.25), bandMat);
      baseCap.position.set(px, 0.45, pz);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.66, 4.65, 24), graniteMat);
      shaft.position.set(px, 2.88, pz);
      const lowerRing = new THREE.Mesh(new THREE.CylinderGeometry(0.69, 0.69, 0.14, 32), bandMat);
      lowerRing.position.set(px, 0.62, pz);
      const upperRing = new THREE.Mesh(new THREE.CylinderGeometry(0.61, 0.61, 0.16, 32), bandMat);
      upperRing.position.set(px, 5.16, pz);
      const capital = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.28, 1.4), bandMat);
      capital.position.set(px, 5.3, pz);
      const abacus = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.18, 1.72), graniteMat);
      abacus.position.set(px, 5.53, pz);
      ttBody.add(base, baseCap, shaft, lowerRing, upperRing, capital, abacus);

      for (let flute = 0; flute < 8; flute++) {
        const angle = (flute / 8) * Math.PI * 2;
        const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 4.25, 8), bandMat);
        rib.position.set(px + Math.cos(angle) * 0.54, 2.88, pz + Math.sin(angle) * 0.54);
        ttBody.add(rib);
      }

      collisionManager.addCenteredBox(
        tx - px,
        2.78,
        tz - pz,
        1.35,
        5.55,
        1.35,
        'exterior',
        'TT Portico Pillar'
      );
    });
  });

  const ttSign = new THREE.Mesh(
    new THREE.BoxGeometry(12.2, 1.5, 0.2),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['VIT', 'TECHNOLOGY TOWER'], {
        width: 1024, height: 224, bgColor: '#e2e8f0', textColor: '#1e3a5f', font: 'bold 64px Georgia, serif',
      }),
    })
  );
  ttSign.position.set(0, 6.95, portLocalZ + 8.15);
  ttBody.add(ttSign);

  const ttDoor = createDoubleDoorGate({ width: 5.4, height: 3.5, style: 'glass-brass' });
  ttDoor.position.set(0, 0, baseD / 2 + 0.15);
  ttBody.add(ttDoor);

  // A planted half-circle sits between the driveway and its straight road edge.
  const gardenRadiusX = 25.55;
  const gardenRadiusZ = 16.55;
  const gardenShape = new THREE.Shape();
  gardenShape.moveTo(-gardenRadiusX, 0);
  for (let i = 1; i <= 64; i++) {
    const angle = Math.PI - (i / 64) * Math.PI;
    gardenShape.lineTo(
      gardenRadiusX * Math.cos(angle),
      -gardenRadiusZ * Math.sin(angle)
    );
  }
  gardenShape.lineTo(gardenRadiusX, 0);
  gardenShape.lineTo(-gardenRadiusX, 0);
  gardenShape.closePath();

  const gardenBorderGeometry = new THREE.ExtrudeGeometry(gardenShape, {
    depth: 0.05,
    bevelEnabled: false,
    steps: 1,
  });
  gardenBorderGeometry.rotateX(-Math.PI / 2);
  const gardenBorder = new THREE.Mesh(gardenBorderGeometry, graniteMat);
  gardenBorder.castShadow = true;
  gardenBorder.receiveShadow = true;
  const gardenLawn = new THREE.Mesh(
    new THREE.ShapeGeometry(gardenShape, 48),
    new THREE.MeshStandardMaterial({
      map: createGrassTexture(5),
      normalMap: createGrassNormalTexture(5),
      normalScale: new THREE.Vector2(0.6, 0.6),
      roughness: 0.88,
    })
  );
  gardenLawn.rotation.x = -Math.PI / 2;
  gardenLawn.position.set(0, 0.055, 0);
  gardenLawn.receiveShadow = true;
  entryGroup.add(gardenBorder, gardenLawn);

  const gardenPalms = [-17.5, -10.5, -3.5, 3.5, 10.5, 17.5].map((x, index) => ({
    x,
    z: 3.5,
    scale: 0.92,
    type: 'palm',
    barkKey: 'brown',
    foliageKey: 'palm',
    rotY: index * 0.83,
  }));
  addInstancedForest(entryGroup, collisionManager, gardenPalms, { addCollider: false, label: 'TT Coconut Palm' });

  const fountainStoneMat = new THREE.MeshStandardMaterial({
    color: 0xd8d1c4,
    map: createGraniteTexture(2, 2),
    normalMap: plasterNormal,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughness: 0.55,
  });
  const fountainWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.88,
    roughness: 0.12,
    metalness: 0.12,
    clearcoat: 1,
  });
  const fountainX = 0;
  const fountainZ = 9.5;
  const fountainBasin = new THREE.Mesh(
    new THREE.CylinderGeometry(1.35, 1.5, 0.5, 32),
    fountainStoneMat
  );
  fountainBasin.position.set(fountainX, 0.3, fountainZ);
  fountainBasin.castShadow = true;
  fountainBasin.receiveShadow = true;
  const fountainWater = new THREE.Mesh(new THREE.CircleGeometry(1.2, 32), fountainWaterMat);
  fountainWater.rotation.x = -Math.PI / 2;
  fountainWater.position.set(fountainX, 0.56, fountainZ);
  const fountainStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.34, 0.62, 16),
    fountainStoneMat
  );
  fountainStem.position.set(fountainX, 0.87, fountainZ);
  const fountainBowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.78, 0.38, 0.22, 24),
    fountainStoneMat
  );
  fountainBowl.position.set(fountainX, 1.27, fountainZ);
  const upperWater = new THREE.Mesh(new THREE.CircleGeometry(0.68, 24), fountainWaterMat);
  upperWater.rotation.x = -Math.PI / 2;
  upperWater.position.set(fountainX, 1.39, fountainZ);
  const fountainJet = new THREE.Mesh(
    new THREE.ConeGeometry(0.09, 0.52, 10),
    new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.82 })
  );
  fountainJet.position.set(fountainX, 1.71, fountainZ);
  entryGroup.add(fountainBasin, fountainWater, fountainStem, fountainBowl, upperWater, fountainJet);
  collisionManager.addCenteredBox(
    entryCenterX + fountainX,
    0.31,
    entryCenterZ + fountainZ,
    3.0,
    0.55,
    3.0,
    'exterior',
    'TT Garden Fountain'
  );

  const palmLibrary = getRealisticTreeLibrary();
  group.userData.update = (dt, time = performance.now() * 0.001) => {
    palmLibrary.windTimeUniform.value = time;
  };

  return {
    group,
    ttTrigger: {
      id: 'tt-entrance',
      position: new THREE.Vector3(tx - 4.5, 0, tz - portLocalZ + 1.0),
      radius: 4.9,
      label: 'Enter VIT Technology Tower (8 Floors)',
      action: 'enter-interior',
      targetInterior: 'technologyTower',
      returnSpawn: new THREE.Vector3(tx - 4.5, 0, tz - portLocalZ + 1.5),
    },
    landmarks: [
      { name: 'Technology Tower (TT)', x: tx, z: tz, w: baseW, d: baseD, color: '#e2e8f0' },
      {
        name: 'TT Front Garden',
        x: entryCenterX,
        z: entryCenterZ + gardenRadiusZ / 2,
        w: gardenRadiusX * 2,
        d: gardenRadiusZ,
        color: '#458e36',
      },
    ],
  };
}
