import * as THREE from 'three';
import {
  createBrickNormalTexture,
  createBrickPaverTexture,
  createDirtGritNormalTexture,
  createDirtGritTexture,
  createPlasterNormalTexture,
  createRoadLaneTexture,
  createSignTexture,
  createWindowGlassTexture,
} from '../core/textures.js';
import { createDoubleDoorGate } from '../core/doors.js';
import { createDetailedWindowBatch } from '../core/architectureHelpers.js';
import { createFemaleSecurityGuard } from '../core/securityGuards.js';
import { createCollegeStudent, createSeatedPerson } from '../core/realisticCharacters.js';
import { addInstancedForest } from './realisticTrees.js';

/**
 * Builds the East Girls Hostel Extension immediately East of Jhansi Rani Block,
 * faithful to the VIT East Campus map:
 * 1. Extended Jimmy Carter Road & Perimeter East Hostel Loop Roads + Trees & Plaza Paving
 * 2. Ida Scudder Block — ORIANA HAVEN (Girls Hostel): curvilinear ribbed terracotta
 *    concrete-slab tower with wrap-around glass glazing, cafe pergola awning, stone courtyard
 *    seating, bicycle racks, female security guards, and enterable 6-floor interior.
 * 3. Suu Kyi Block — AURORA HALL (Girls Hostel): interlocking cantilevered terracotta brick &
 *    grey board-formed concrete modern monolith with deep dark-steel window bays, double-height
 *    glass atrium lobby, concrete signage plinth, guards, and enterable 7-floor interior.
 */
export function buildEastHostelsExtension(collisionManager) {
  const group = new THREE.Group();
  group.name = 'EastHostelsExtension';

  // === 1. ROAD EXTENSIONS & PLAZA INFRASTRUCTURE ===
  const dirtVergeMat = new THREE.MeshStandardMaterial({
    map: createDirtGritTexture(8, 2),
    normalMap: createDirtGritNormalTexture(8, 2),
    normalScale: new THREE.Vector2(0.7, 0.7),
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

    const verge = new THREE.Mesh(new THREE.PlaneGeometry(w + 2.2, len + 0.5), dirtVergeMat);
    verge.rotation.order = 'YXZ';
    verge.rotation.x = -Math.PI / 2;
    if (eastWest) verge.rotation.y = Math.PI / 2;
    verge.position.set(x, 0.009, z);
    verge.receiveShadow = true;
    group.add(verge, mesh);
  }

  // Jimmy Carter Road extended East from x=615 to x=772 (center x=693.5)
  addRoad(7.0, 158, 693.5, -226, true);
  // Ida Scudder & Suu Kyi North Hostel Loop Road (x=597..758, z=-214)
  addRoad(6.0, 166, 677.5, -214, true);
  // South Hostel Loop Road connecting cleanly from x=594 (z=-174) to East Perimeter (x=758)
  addRoad(6.0, 166, 677.5, -172, true);
  // Cross spur junction north to Jimmy Carter Rd (between Ida Scudder & Suu Kyi, x=676)
  addRoad(6.0, 14, 676, -220, false);
  // Internal Garden Service Spur between Ida Scudder & Suu Kyi (x=676, z=-214..-172)
  addRoad(5.5, 42, 676, -193, false);
  // Suu Kyi East Perimeter Loop Arm (x=758, z=-226..-170)
  addRoad(6.0, 58, 758, -198, false);

  // Paved Architectural Plazas around both hostels
  const plazaMat = new THREE.MeshStandardMaterial({
    color: 0xd0cbc2,
    normalMap: createPlasterNormalTexture(8, 8),
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.78,
  });
  const brickWalkMat = new THREE.MeshStandardMaterial({
    map: createBrickPaverTexture(12, 4),
    normalMap: createBrickNormalTexture(12, 4),
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.82,
  });

  // === SHARED ARCHITECTURAL MATERIALS ===
  const terracottaMat = new THREE.MeshStandardMaterial({
    color: 0xb96846,
    normalMap: createPlasterNormalTexture(6, 6),
    normalScale: new THREE.Vector2(0.4, 0.4),
    roughness: 0.68,
  });
  const warmRibbonMat = new THREE.MeshStandardMaterial({
    color: 0xc97b55,
    normalMap: createPlasterNormalTexture(4, 4),
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.62,
  });
  const terracottaBrickMat = new THREE.MeshStandardMaterial({
    color: 0xa65336,
    normalMap: createBrickNormalTexture(6, 8),
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.72,
  });
  const greyConcreteMat = new THREE.MeshStandardMaterial({
    color: 0x9aa0a6,
    normalMap: createPlasterNormalTexture(5, 5),
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.75,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.36, metalness: 0.72 });
  const warmGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x28384a,
    map: createWindowGlassTexture('#253647'),
    roughness: 0.06,
    metalness: 0.55,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.2,
    emissive: 0xffd599,
    emissiveIntensity: 0.14,
  });
  const stoneBenchMat = new THREE.MeshStandardMaterial({ color: 0xdad5cc, roughness: 0.72 });
  const woodPergolaMat = new THREE.MeshStandardMaterial({ color: 0x7c4d2d, roughness: 0.68 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.72, roughness: 0.38 });

  // Landscape strip & shaded botanical trees along Jimmy Carter Rd & central garden between hostels
  const lawnStrip = new THREE.Mesh(
    new THREE.BoxGeometry(14, 0.12, 34),
    new THREE.MeshStandardMaterial({ color: 0x458e36, roughness: 0.9 })
  );
  lawnStrip.position.set(666, 0.06, -193);
  group.add(lawnStrip);

  addInstancedForest(group, collisionManager, [
    { x: 604, z: -232.0, scale: 1.1, kind: 'broadleaf' },
    { x: 632, z: -232.0, scale: 1.05, kind: 'palm' },
    { x: 660, z: -232.0, scale: 1.12, kind: 'broadleaf' },
    { x: 666, z: -206, scale: 1.05, kind: 'broadleaf' },
    { x: 666, z: -182, scale: 1.08, kind: 'palm' },
    { x: 702, z: -232.0, scale: 1.1, kind: 'broadleaf' },
    { x: 736, z: -232.0, scale: 1.08, kind: 'palm' },
    { x: 752, z: -210, scale: 1.15, kind: 'broadleaf' },
    { x: 752, z: -180, scale: 1.05, kind: 'palm' },
  ]);

  // =========================================================================
  // 2. IDA SCUDDER BLOCK — "ORIANA HAVEN (Girls Hostel)" (x: 606..660, z: -209..-177)
  // Curvilinear terracotta ribbed-slab modern hostel with wraparound glazing & plaza
  // =========================================================================
  const ohX = 633;
  const ohZ = -193;
  const ohFloors = 6;
  const ohFloorH = 3.6;
  const ohTotalH = ohFloors * ohFloorH;

  // Forecourt plaza pad wrapping north entrance
  const ohPlaza = new THREE.Mesh(new THREE.BoxGeometry(56, 0.1, 36), plazaMat);
  ohPlaza.position.set(ohX, 0.05, ohZ);
  ohPlaza.receiveShadow = true;
  group.add(ohPlaza);

  // Curvilinear undulating terracotta cores + rounded corner towers + cantilevered balcony slab ribbons!
  const ohWings = [
    { cx: ohX - 15.5, cz: ohZ - 1.5, rx: 8.2, rz: 10.5 }, // West curving tower bay
    { cx: ohX, cz: ohZ + 2.5, rx: 12.0, rz: 7.2 },         // Recessed concave center atrium
    { cx: ohX + 15.5, cz: ohZ - 1.5, rx: 8.2, rz: 10.5 }, // East curving tower bay
  ];

  // Solid recessed glass-and-concrete volume per bay
  ohWings.forEach(({ cx, cz, rx, rz }) => {
    const coreH = ohTotalH - 0.6;
    const glassCore = new THREE.Mesh(new THREE.BoxGeometry(rx * 1.9, coreH, rz * 1.9), warmGlassMat);
    glassCore.position.set(cx, coreH / 2 + 0.2, cz);
    glassCore.castShadow = true;
    glassCore.receiveShadow = true;
    group.add(glassCore);
    collisionManager.addCenteredBox(cx, coreH / 2, cz, rx * 1.9, coreH, rz * 1.9, 'exterior', 'Oriana Haven Block');

    // Rounded cylindrical terracotta end-cap flutes matching reference image corners
    [-1, 1].forEach((side) => {
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(rz * 0.92, rz * 0.92, coreH, 24), terracottaMat);
      drum.position.set(cx + side * (rx * 0.92), coreH / 2 + 0.2, cz);
      drum.castShadow = true;
      drum.receiveShadow = true;
      group.add(drum);
    });
  });

  // Sweeping horizontal terracotta-clad projecting slab ribbons around all 6 floors
  for (let f = 0; f <= ohFloors; f++) {
    const sy = f === 0 ? 3.5 : f * ohFloorH;
    ohWings.forEach(({ cx, cz, rx, rz }) => {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(rx * 2.15, 0.56, rz * 2.15), warmRibbonMat);
      slab.position.set(cx, sy, cz);
      slab.castShadow = true;
      slab.receiveShadow = true;
      group.add(slab);
      [-1, 1].forEach((side) => {
        const capSlab = new THREE.Mesh(
          new THREE.CylinderGeometry(rz * 1.06, rz * 1.06, 0.56, 24),
          warmRibbonMat
        );
        capSlab.position.set(cx + side * (rx * 0.92), sy, cz);
        capSlab.castShadow = true;
        group.add(capSlab);
      });
    });

    // Vertical window mullions across center glass courtyard facade
    if (f < ohFloors) {
      for (let mx = -10; mx <= 10; mx += 3.3) {
        const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.14, ohFloorH - 0.5, 0.18), darkSteelMat);
        mullion.position.set(ohX + mx, f * ohFloorH + ohFloorH / 2, ohZ - 4.4);
        group.add(mullion);
      }
    }
  }

  // Ground-floor Café / Slatted Timber Pergola Awning beside West Wing Entrance (matching Photo 1!)
  const pergolaBaseY = 3.25;
  const pergolaSlab = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.14, 4.2), woodPergolaMat);
  pergolaSlab.position.set(ohX - 14.5, pergolaBaseY, ohZ - 12.2);
  pergolaSlab.castShadow = true;
  group.add(pergolaSlab);
  for (let s = -4.5; s <= 4.5; s += 0.9) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 4.4), woodPergolaMat);
    slat.position.set(ohX - 14.5 + s, pergolaBaseY + 0.08, ohZ - 12.2);
    group.add(slat);
  }
  for (const px of [ohX - 19.0, ohX - 10.0]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, pergolaBaseY, 10), darkSteelMat);
    post.position.set(px, pergolaBaseY / 2, ohZ - 13.8);
    group.add(post);
  }

  // Architectural Low Concrete Feature Sign Wall: "ORIANA HAVEN - Girls Hostel" (matching Photo 1!)
  const ohSignWall = new THREE.Mesh(new THREE.BoxGeometry(11.5, 1.45, 0.55), stoneBenchMat);
  ohSignWall.position.set(ohX + 12.5, 0.72, ohZ - 14.2);
  ohSignWall.castShadow = true;
  group.add(ohSignWall);
  collisionManager.addCenteredBox(ohX + 12.5, 0.72, ohZ - 14.2, 11.5, 1.45, 0.55, 'exterior', 'Oriana Haven Sign Wall');

  const ohPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(8.8, 1.15),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['ORIANA HAVEN', 'Girls Hostel • Ida Scudder Block'], {
        width: 512,
        height: 112,
        bgColor: '#d0cbc2',
        textColor: '#5c2d16',
        font: 'bold 26px Georgia, serif',
      }),
    })
  );
  ohPlaque.position.set(ohX + 12.5, 0.78, ohZ - 14.5);
  ohPlaque.rotation.y = Math.PI;
  group.add(ohPlaque);

  // Sculpted Monolithic Concrete Courtyard Benches + Bicycle Rack + Seated & Walking Girl Students
  [
    { x: ohX - 7.0, z: ohZ - 11.5, ry: 0.25 },
    { x: ohX + 5.0, z: ohZ - 11.5, ry: -0.22 },
  ].forEach(({ x, z, ry }, idx) => {
    const bench = new THREE.Group();
    bench.position.set(x, 0.1, z);
    bench.rotation.y = ry;
    const body = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.45, 0.72), stoneBenchMat);
    body.position.y = 0.225;
    body.castShadow = true;
    const sitter = createSeatedPerson(true, idx * 2 + 1, { pose: 'talking' });
    sitter.position.set(-0.6, 0.43, 0.05);
    bench.add(body, sitter);
    group.add(bench);
    collisionManager.addCenteredBox(x, 0.35, z, 3.4, 0.6, 0.8, 'exterior', 'Plaza Bench');
  });

  // Cycle rack near East Terrace
  for (let u = 0; u < 4; u++) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.024, 6, 12, Math.PI), steelMat);
    loop.position.set(ohX + 19.5 + u * 0.9, 0.12, ohZ - 12.0);
    loop.rotation.y = Math.PI / 2;
    group.add(loop);
  }

  // North Glass Atrium Entrance Doors + Interactive Pad + Female Security Guards
  const ohEntX = ohX;
  const ohEntZ = ohZ - 6.8;
  const ohDoor = createDoubleDoorGate({ width: 3.4, height: 3.2, style: 'glass-brass' });
  ohDoor.position.set(ohEntX, 0.1, ohEntZ + 2.2);
  ohDoor.rotation.y = Math.PI;
  group.add(ohDoor);

  const ohPad = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.5, 24),
    new THREE.MeshBasicMaterial({ color: 0xd97706, side: THREE.DoubleSide })
  );
  ohPad.rotation.x = -Math.PI / 2;
  ohPad.position.set(ohEntX, 0.14, ohEntZ - 2.4);
  group.add(ohPad);

  // Female Security Guards & Residents outside Oriana Haven
  for (const [gx, gz, ry] of [
    [ohEntX - 3.0, ohEntZ - 1.5, Math.PI],
    [ohEntX + 3.0, ohEntZ - 1.5, Math.PI],
  ]) {
    const g = createFemaleSecurityGuard();
    g.position.set(gx, 0.1, gz);
    g.rotation.y = ry;
    group.add(g);
    collisionManager.addCenteredBox(gx, 0.95, gz, 0.7, 1.8, 0.7, 'exterior', 'Female Guard');
  }
  [
    [ohX - 5.2, ohZ - 14.5, 0.4],
    [ohX - 4.1, ohZ - 14.8, -1.8],
    [ohX + 7.5, ohZ - 15.2, 2.2],
  ].forEach(([sx, sz, sry], idx) => {
    const { root: st } = createCollegeStudent(true, idx + 2);
    st.position.set(sx, 0.1, sz);
    st.rotation.y = sry;
    group.add(st);
  });

  // =========================================================================
  // 3. SUU KYI BLOCK — "AURORA HALL (Girls Hostel)" (x: 688..746, z: -209..-177)
  // Interlocking cantilevered terracotta-brick & grey board-formed concrete modern monolith
  // =========================================================================
  const ahX = 716;
  const ahZ = -193;
  const ahFloors = 7;
  const ahFloorH = 3.6;
  const ahTotalH = ahFloors * ahFloorH; // 25.2m

  const ahPlaza = new THREE.Mesh(new THREE.BoxGeometry(60, 0.1, 38), brickWalkMat);
  ahPlaza.position.set(ahX, 0.05, ahZ);
  ahPlaza.receiveShadow = true;
  group.add(ahPlaza);

  // Stacked interlocking terracotta & grey concrete architectural volumes matching Photo 3!
  const ahVolumes = [
    // Podium ground wings (flanking double-height recessed glass lobby)
    { cx: ahX - 18, cy: 2.8, cz: ahZ + 1.0, w: 18, h: 5.6, d: 22, mat: terracottaBrickMat },
    { cx: ahX + 18, cy: 2.8, cz: ahZ + 1.0, w: 18, h: 5.6, d: 22, mat: greyConcreteMat },
    { cx: ahX, cy: 4.5, cz: ahZ + 6.5, w: 22, h: 9.0, d: 13, mat: terracottaBrickMat },
    // Upper staggered interlocking concrete & terracotta cantilevered towers
    { cx: ahX - 17, cy: 13.5, cz: ahZ + 0.5, w: 15, h: 16.5, d: 20, mat: terracottaBrickMat },
    { cx: ahX - 10, cy: 15.5, cz: ahZ - 2.0, w: 12, h: 19.5, d: 16, mat: greyConcreteMat },
    { cx: ahX + 15, cy: 14.0, cz: ahZ - 1.5, w: 17, h: 17.5, d: 18, mat: terracottaBrickMat },
    { cx: ahX + 19, cy: 18.0, cz: ahZ + 3.0, w: 14, h: 14.5, d: 14, mat: darkSteelMat },
    { cx: ahX + 2.0, cy: 15.0, cz: ahZ + 3.5, w: 15, h: 16.5, d: 15, mat: greyConcreteMat },
  ];

  const ahWinSpecs = [];
  ahVolumes.forEach(({ cx, cy, cz, w, h, d, mat }) => {
    const blk = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    blk.position.set(cx, cy, cz);
    blk.castShadow = true;
    blk.receiveShadow = true;
    group.add(blk);
    collisionManager.addCenteredBox(cx, cy, cz, w, h, d, 'exterior', 'Aurora Hall Block');

    // Deep-set window boxes across upper faces
    const floorsInBlock = Math.floor(h / ahFloorH);
    const baseBot = cy - h / 2;
    for (let fl = 0; fl < floorsInBlock; fl++) {
      const fy = baseBot + fl * ahFloorH + 2.0;
      if (fy < 4.5) continue;
      for (let wx = cx - w / 2 + 2.4; wx <= cx + w / 2 - 2.4; wx += 4.2) {
        ahWinSpecs.push({ x: wx, y: fy, z: cz - d / 2 - 0.02, ry: Math.PI, w: 2.3, h: 1.75 });
        ahWinSpecs.push({ x: wx, y: fy, z: cz + d / 2 + 0.02, ry: 0, w: 2.3, h: 1.75 });
      }
      for (let wz = cz - d / 2 + 2.4; wz <= cz + d / 2 - 2.4; wz += 4.2) {
        ahWinSpecs.push({ x: cx - w / 2 - 0.02, y: fy, z: wz, ry: -Math.PI / 2, w: 2.3, h: 1.75 });
        ahWinSpecs.push({ x: cx + w / 2 + 0.02, y: fy, z: wz, ry: Math.PI / 2, w: 2.3, h: 1.75 });
      }
    }
  });
  createDetailedWindowBatch(group, ahWinSpecs, 0x334155);

  // Double-Height Framed Glass Atrium Portal on North Plaza (matching Photo 3!)
  const ahEntX = ahX;
  const ahEntZ = ahZ - 6.8;
  const portalRoof = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.75, 5.2), greyConcreteMat);
  portalRoof.position.set(ahEntX, 6.2, ahEntZ - 1.2);
  portalRoof.castShadow = true;
  const portalLeft = new THREE.Mesh(new THREE.BoxGeometry(0.95, 6.2, 5.2), greyConcreteMat);
  portalLeft.position.set(ahEntX - 5.8, 3.1, ahEntZ - 1.2);
  const portalRight = portalLeft.clone();
  portalRight.position.x = ahEntX + 5.8;
  const atriumCurtain = new THREE.Mesh(new THREE.BoxGeometry(10.6, 5.8, 0.28), warmGlassMat);
  atriumCurtain.position.set(ahEntX, 3.0, ahEntZ + 0.8);
  group.add(portalRoof, portalLeft, portalRight, atriumCurtain);

  const ahDoor = createDoubleDoorGate({ width: 3.4, height: 3.2, style: 'glass-brass' });
  ahDoor.position.set(ahEntX, 0.1, ahEntZ + 0.6);
  ahDoor.rotation.y = Math.PI;
  group.add(ahDoor);

  const ahPad = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.5, 24),
    new THREE.MeshBasicMaterial({ color: 0xb45309, side: THREE.DoubleSide })
  );
  ahPad.rotation.x = -Math.PI / 2;
  ahPad.position.set(ahEntX, 0.14, ahEntZ - 4.2);
  group.add(ahPad);

  // Minimalist Concrete Monolith Signboard: "AURORA HALL - Girls Hostel" (matching Photo 3!)
  const ahMonolith = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.75, 0.65), stoneBenchMat);
  ahMonolith.position.set(ahX + 12.2, 0.88, ahEntZ - 6.2);
  ahMonolith.castShadow = true;
  group.add(ahMonolith);
  collisionManager.addCenteredBox(ahX + 12.2, 0.88, ahEntZ - 6.2, 7.6, 1.75, 0.65, 'exterior', 'Aurora Hall Signboard');

  const ahPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 1.45),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(['AURORA HALL', 'Girls Hostel • Suu Kyi Block'], {
        width: 512,
        height: 112,
        bgColor: '#d0cbc2',
        textColor: '#1e293b',
        font: 'bold 26px sans-serif',
      }),
    })
  );
  ahPlaque.position.set(ahX + 12.2, 0.92, ahEntZ - 6.56);
  ahPlaque.rotation.y = Math.PI;
  group.add(ahPlaque);

  // Minimalist Concrete Plaza Benches, Bollards, Female Guards & Girl Students
  [
    [ahEntX - 3.2, ahEntZ - 3.2, Math.PI],
    [ahEntX + 3.2, ahEntZ - 3.2, Math.PI],
  ].forEach(([gx, gz, ry]) => {
    const g = createFemaleSecurityGuard();
    g.position.set(gx, 0.1, gz);
    g.rotation.y = ry;
    group.add(g);
    collisionManager.addCenteredBox(gx, 0.95, gz, 0.7, 1.8, 0.7, 'exterior', 'Female Guard');
  });

  [
    [ahX - 11.5, ahEntZ - 5.5, 0.5],
    [ahX - 10.3, ahEntZ - 5.2, -1.7],
    [ahX - 9.6, ahEntZ - 6.2, 2.5],
    [ahX + 5.8, ahEntZ - 5.0, -0.4],
  ].forEach(([sx, sz, sry], idx) => {
    const { root: st } = createCollegeStudent(true, idx + 4);
    st.position.set(sx, 0.1, sz);
    st.rotation.y = sry;
    group.add(st);
  });

  for (const bx of [ahX - 16, ahX + 20]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.45, 0.7), stoneBenchMat);
    b.position.set(bx, 0.32, ahEntZ - 5.5);
    b.castShadow = true;
    group.add(b);
    collisionManager.addCenteredBox(bx, 0.35, ahEntZ - 5.5, 2.8, 0.5, 0.7, 'exterior', 'Concrete Bench');
  }

  return {
    group,
    triggers: [
      {
        id: 'oriana-haven-enter',
        position: new THREE.Vector3(ohEntX, 0, ohEntZ - 2.4),
        radius: 3.2,
        label: 'Enter Oriana Haven — Ida Scudder Block (6 Floors)',
        action: 'enter-interior',
        targetInterior: 'orianaHavenHostel',
        returnSpawn: new THREE.Vector3(ohEntX, 0, ohEntZ - 6.0),
      },
      {
        id: 'aurora-hall-enter',
        position: new THREE.Vector3(ahEntX, 0, ahEntZ - 4.2),
        radius: 3.2,
        label: 'Enter Aurora Hall — Suu Kyi Block (7 Floors)',
        action: 'enter-interior',
        targetInterior: 'auroraHallHostel',
        returnSpawn: new THREE.Vector3(ahEntX, 0, ahEntZ - 7.8),
      },
    ],
    landmarks: [
      { name: 'Ida Scudder (Oriana Haven)', x: ohX, z: ohZ, w: 54, d: 28, color: '#c97b55' },
      { name: 'Suu Kyi (Aurora Hall)', x: ahX, z: ahZ, w: 54, d: 28, color: '#a65336' },
    ],
  };
}
