import * as THREE from 'three';
import {
  createDirtGritTexture,
  createGrassBumpTexture,
  createGrassTexture,
  createLeafBumpTexture,
  createLeafCanopyTexture,
  createRoadLaneTexture,
  createSignTexture,
} from '../core/textures.js';
import { createSeatedPerson } from '../core/realisticCharacters.js';
import { addInstancedForest } from '../world/realisticTrees.js';

/**
 * Builds Foodys (open-sided steel-truss food court pavilion with pitched roof,
 * plastic chairs/tables, food counters, handwash sink row, and overhead lights),
 * the Greenos garden beside it, and the connected campus pathway network.
 */
export function buildFoodysAndGreenos(collisionManager) {
  const group = new THREE.Group();
  group.name = 'FoodysAndGreenos';

  const fx = 234;
  const fz = -28;
  const fW = 28;
  const fD = 20;
  const roofH = 6.2;

  // 1. Connected Pathway / Road Network (from OSM map, with white edge and center lines)
  const diagUpper = new THREE.Mesh(
    new THREE.PlaneGeometry(5.5, 44),
    new THREE.MeshStandardMaterial({ map: createRoadLaneTexture(4), roughness: 0.86 })
  );
  diagUpper.rotation.order = 'YXZ';
  diagUpper.rotation.x = -Math.PI / 2;
  diagUpper.rotation.y = 0.28;
  diagUpper.position.set(207, 0.017, -66);
  diagUpper.receiveShadow = true;
  group.add(diagUpper);

  // Diagonal spur curving SW along SMV's SE side toward King Road
  const diagLower = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 32),
    new THREE.MeshStandardMaterial({ map: createRoadLaneTexture(3), roughness: 0.86 })
  );
  diagLower.rotation.order = 'YXZ';
  diagLower.rotation.x = -Math.PI / 2;
  diagLower.rotation.y = -0.52;
  diagLower.position.set(202, 0.019, -34);
  diagLower.receiveShadow = true;
  group.add(diagLower);

  // East-West branch between Greenos and Foodys connecting to Naipaul Avenue (x = 252)
  const branchEW = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 46),
    new THREE.MeshStandardMaterial({ map: createRoadLaneTexture(5), roughness: 0.86 })
  );
  branchEW.rotation.order = 'YXZ';
  branchEW.rotation.x = -Math.PI / 2;
  branchEW.rotation.y = Math.PI / 2;
  branchEW.position.set(231, 0.018, -46);
  branchEW.receiveShadow = true;
  group.add(branchEW);

  // 2. Foodys Open-Sided Steel-Truss Pavilion (faithful to real VIT Foodys photos)
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xcbc8c0, roughness: 0.85 });
  const pedMat = new THREE.MeshStandardMaterial({ color: 0xd9d3c5, roughness: 0.78 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.36, metalness: 0.62 });

  const silverRoofTex = (() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d');
    for (let rx = 0; rx < 256; rx += 8) {
      ctx.fillStyle = (rx / 8) % 2 === 0 ? '#8c96a3' : '#a8b2bf';
      ctx.fillRect(rx, 0, 8, 128);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 4);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  })();
  const roofMat = new THREE.MeshStandardMaterial({
    map: silverRoofTex,
    color: 0xb0bac6,
    roughness: 0.3,
    metalness: 0.74,
    side: THREE.DoubleSide,
  });
  const chairMat = new THREE.MeshStandardMaterial({ color: 0xe7e5dc, roughness: 0.6 });
  const tableMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55 });
  const maroonMat = new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.65 });
  const counterWallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7 });
  const ssMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.7 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd69e72, roughness: 0.75 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });

  // Concrete Pavilion Slab (walkable!)
  const slab = new THREE.Mesh(new THREE.BoxGeometry(fW, 0.22, fD), floorMat);
  slab.position.set(fx, 0.11, fz);
  slab.receiveShadow = true;
  group.add(slab);
  collisionManager.addFloor(fx - fW / 2, fx + fW / 2, fz - fD / 2, fz + fD / 2, 0.22, 'exterior');

  const colXs = [];
  for (let x = fx - fW / 2 + 1; x <= fx + fW / 2 - 1; x += 6.5) colXs.push(x);

  // White Steel Lattice Truss Columns on Concrete Pedestals
  colXs.forEach((x) => {
    [fz - fD / 2 + 0.8, fz + fD / 2 - 0.8].forEach((z) => {
      const tower = new THREE.Group();
      tower.position.set(x, 0.22, z);

      // Concrete pedestal base
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.62, 0.95), pedMat);
      ped.position.y = 0.31;
      ped.castShadow = true;
      tower.add(ped);

      // 4 corner steel uprights
      const postH = roofH - 0.62;
      [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, postH, 0.08), steelMat);
        post.position.set(px, 0.62 + postH / 2, pz);
        tower.add(post);
      });

      // Horizontal & diagonal lattice rungs
      for (let ly = 1.2; ly < roofH - 0.3; ly += 1.05) {
        const rungX = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.06, 0.06), steelMat);
        rungX.position.set(0, ly, 0.24);
        const rungX2 = rungX.clone();
        rungX2.position.z = -0.24;
        const rungZ = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.52), steelMat);
        rungZ.position.set(0.24, ly, 0);
        const rungZ2 = rungZ.clone();
        rungZ2.position.x = -0.24;
        const diag = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.045, 0.045), steelMat);
        diag.position.set(0, ly + 0.5, 0.24);
        diag.rotation.z = 0.95;
        tower.add(rungX, rungX2, rungZ, rungZ2, diag);
      }

      group.add(tower);
      collisionManager.addCenteredBox(x, roofH / 2, z, 0.95, roofH, 0.95, 'exterior', 'Foodys Truss Column');
    });

    // Triangular Steel Roof Truss spanning North-South across the pavilion
    const tieBeam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, fD + 0.6), steelMat);
    tieBeam.position.set(x, roofH + 0.12, fz);
    const kingPost = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.45, 0.12), steelMat);
    kingPost.position.set(x, roofH + 0.85, fz);
    const rafterN = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, fD / 2 + 1.0), steelMat);
    rafterN.position.set(x, roofH + 0.85, fz - fD / 4 - 0.2);
    rafterN.rotation.x = -0.145;
    const rafterS = rafterN.clone();
    rafterS.position.z = fz + fD / 4 + 0.2;
    rafterS.rotation.x = 0.145;
    group.add(tieBeam, kingPost, rafterN, rafterS);
  });

  // Longitudinal Steel Purlins + Joined Gabled Corrugated Silver Roof + Ridge Cap
  for (let pz = -8; pz <= 8; pz += 4) {
    const purlin = new THREE.Mesh(new THREE.BoxGeometry(fW + 1.2, 0.1, 0.1), steelMat);
    purlin.position.set(fx, roofH + 1.5 - Math.abs(pz) * 0.14, fz + pz);
    group.add(purlin);
  }
  const slopeLen = fD / 2 + 1.3;
  const leftSlope = new THREE.Mesh(new THREE.BoxGeometry(fW + 1.8, 0.12, slopeLen), roofMat);
  leftSlope.position.set(fx, roofH + 0.92, fz - slopeLen / 2 + 0.1);
  leftSlope.rotation.x = -0.145;
  leftSlope.castShadow = true;
  const rightSlope = leftSlope.clone();
  rightSlope.position.z = fz + slopeLen / 2 - 0.1;
  rightSlope.rotation.x = 0.145;
  const ridgeCap = new THREE.Mesh(new THREE.BoxGeometry(fW + 1.9, 0.16, 0.45), steelMat);
  ridgeCap.position.set(fx, roofH + 1.72, fz);
  group.add(leftSlope, rightSlope, ridgeCap);

  // Overhead LED Floodlights & Ceiling Fans under the trusses
  [-8.5, 0, 8.5].forEach((dx) => {
    [-4.5, 4.5].forEach((dz) => {
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.08, 0.45),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      led.position.set(fx + dx, roofH + 0.05, fz + dz);
      group.add(led);

      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 6), steelMat);
      rod.position.set(fx + dx + 2.2, roofH - 0.25, fz + dz);
      const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 8), steelMat);
      fanHub.position.set(fx + dx + 2.2, roofH - 0.6, fz + dz);
      const blades = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.02, 0.12), steelMat);
      blades.position.set(fx + dx + 2.2, roofH - 0.6, fz + dz);
      group.add(rod, fanHub, blades);
    });
  });

  // Teal "FOODYS" Hanging Signboard (matching real Greenos-side photo!) + West Signboard
  const tealSign = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 1.05, 0.14),
    new THREE.MeshBasicMaterial({
      map: createSignTexture('FOODYS', {
        width: 384, height: 96, bgColor: '#0d7a6b', textColor: '#ffffff', font: 'bold 58px sans-serif',
      }),
    })
  );
  tealSign.position.set(fx + 2, roofH - 0.45, fz - fD / 2 + 0.8);
  group.add(tealSign);

  const westSign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 1.15),
    new THREE.MeshBasicMaterial({
      map: createSignTexture('FOODYS', {
        width: 384, height: 96, bgColor: '#0d7a6b', textColor: '#ffffff', font: 'bold 58px sans-serif',
      }),
    })
  );
  westSign.rotation.y = -Math.PI / 2;
  westSign.position.set(fx - fW / 2 - 0.1, roofH - 0.45, fz);
  group.add(westSign);

  // Molded White/Beige Plastic Chairs & Round Pedestal Tables (no food shops)
  function addPlasticChair(cx, cz, rotY) {
    const ch = new THREE.Group();
    ch.position.set(cx, 0.22, cz);
    ch.rotation.y = rotY;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.44), chairMat);
    seat.position.y = 0.44;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.06), chairMat);
    back.position.set(0, 0.68, -0.2);
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.4), chairMat);
    armL.position.set(-0.22, 0.56, -0.02);
    const armR = armL.clone();
    armR.position.x = 0.22;
    ch.add(seat, back, armL, armR);
    [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.44, 6), chairMat);
      leg.position.set(lx, 0.22, lz);
      ch.add(leg);
    });
    group.add(ch);
  }

  const boyColors = [0x1d4ed8, 0x334155, 0x0f766e, 0x4338ca, 0x1e293b];
  const girlColors = [0xf43f5e, 0xec4899, 0xa855f7, 0xf59e0b, 0x06b6d4];
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const foodMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.7 });
  const heartMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
  let cIdx = 0;

  function addSeatedPerson(px, pz, yaw, isGirl, pose) {
    const shirtPalette = isGirl ? girlColors : boyColors;
    const p = createSeatedPerson(isGirl, cIdx, {
      pose: pose === 'kissing' ? 'kissing' : pose,
      customShirtHex: shirtPalette[cIdx % shirtPalette.length],
    });
    p.position.set(px, 0.66, pz);
    p.rotation.y = yaw;
    group.add(p);
  }

  let tableIdx = 0;
  for (let tx = -10.5; tx <= 10.5; tx += 4.2) {
    for (let tz = -6.0; tz <= 6.0; tz += 4.0) {
      const cx = fx + tx;
      const cz = fz + tz;
      // Sleek pedestal table
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.06, 16), tableMat);
      top.position.set(cx, 0.94, cz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.72, 8), steelMat);
      pole.position.set(cx, 0.58, cz);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, 0.04, 12), steelMat);
      base.position.set(cx, 0.24, cz);
      group.add(top, pole, base);
      collisionManager.addCenteredBox(cx, 0.6, cz, 1.3, 0.85, 1.3, 'exterior', 'Foodys Table');

      addPlasticChair(cx - 0.85, cz, Math.PI / 2);
      addPlasticChair(cx + 0.85, cz, -Math.PI / 2);
      addPlasticChair(cx, cz - 0.85, 0);
      addPlasticChair(cx, cz + 0.85, Math.PI);

      // On selected tables, seat 1 girl & 1 boy as a couple (talking, eating, or kissing)
      if (tableIdx % 2 === 0) {
        cIdx++;
        const mode = (tableIdx / 2) % 3;
        if (mode === 0) {
          // Talking couple across the table
          addSeatedPerson(cx - 0.82, cz, Math.PI / 2, false, 'talking');
          addSeatedPerson(cx + 0.82, cz, -Math.PI / 2, true, 'talking');
        } else if (mode === 1) {
          // Eating couple with food plates on the table
          addSeatedPerson(cx - 0.82, cz, Math.PI / 2, false, 'eating');
          addSeatedPerson(cx + 0.82, cz, -Math.PI / 2, true, 'eating');
          [-0.26, 0.26].forEach((ox) => {
            const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.03, 10), plateMat);
            pl.position.set(cx + ox, 0.98, cz);
            const fd = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), foodMat);
            fd.scale.set(1, 0.5, 1);
            fd.position.set(cx + ox, 1.0, cz);
            group.add(pl, fd);
          });
        } else {
          // Kissing couple seated closely facing each other with a pink heart above
          addSeatedPerson(cx - 0.34, cz - 0.82, Math.PI / 2, false, 'kissing');
          addSeatedPerson(cx + 0.34, cz - 0.82, -Math.PI / 2, true, 'kissing');
          const heart = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), heartMat);
          heart.position.set(cx, 1.85, cz - 0.82);
          group.add(heart);
        }
      }
      tableIdx++;
    }
  }

  // Low White Perimeter Railing along North & West Lawn Edges + Blue/Red Dustbins + Tall Floodlight Pole
  for (let rx = fx - fW / 2; rx <= fx + fW / 2; rx += 4.0) {
    if (Math.abs(rx - fx) > 3.5) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.05, 0.05), steelMat);
      rail.position.set(rx, 0.95, fz - fD / 2 - 0.4);
      const rPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 6), steelMat);
      rPost.position.set(rx - 1.8, 0.55, fz - fD / 2 - 0.4);
      group.add(rail, rPost);
    }
  }
  [0x2563eb, 0xdc2626].forEach((bCol, i) => {
    const bin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.2, 0.75, 10),
      new THREE.MeshStandardMaterial({ color: bCol, roughness: 0.6 })
    );
    bin.position.set(fx - fW / 2 + 1.5 + i * 0.7, 0.58, fz - fD / 2 + 1.8);
    group.add(bin);
  });

  // Tall Stadium Floodlight Pole outside Foodys (matching 4th photo)
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 11.5, 8), steelMat);
  mast.position.set(fx - fW / 2 - 2.0, 5.75, fz - fD / 2 - 1.2);
  const floodHead = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.45, 0.25),
    new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
  );
  floodHead.position.set(fx - fW / 2 - 2.0, 11.5, fz - fD / 2 - 1.2);
  group.add(mast, floodHead);

  // Outdoor Handwash Sink Row along North-West edge of Foodys
  const sinkCounter = new THREE.Mesh(
    new THREE.BoxGeometry(8.5, 0.95, 0.85),
    ssMat
  );
  sinkCounter.position.set(fx - 7, 0.475, fz - fD / 2 - 1.6);
  group.add(sinkCounter);
  collisionManager.addObject(sinkCounter, 'exterior', 'Foodys Handwash Sinks');

  // 3. Greenos Garden (North of Foodys / East of Amul & Samsung)
  const gx = 234;
  const gz = -66;
  const gW = 32;
  const gD = 22;
  const grassTex = createGrassTexture(8);
  const grassBump = createGrassBumpTexture(8);
  const greenosLawn = new THREE.Mesh(
    new THREE.BoxGeometry(gW, 0.16, gD),
    new THREE.MeshStandardMaterial({
      map: grassTex,
      bumpMap: grassBump,
      bumpScale: 0.12,
      roughness: 0.9,
    })
  );
  greenosLawn.position.set(gx, 0.08, gz);
  greenosLawn.receiveShadow = true;
  group.add(greenosLawn);

  // Sandstone Curb Border around Greenos (leaving South entrance open at x: gx - 2.5..gx + 2.5)
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xcfbca2, roughness: 0.72 });
  const cN = new THREE.Mesh(new THREE.BoxGeometry(gW + 0.4, 0.34, 0.4), curbMat);
  cN.position.set(gx, 0.17, gz - gD / 2);
  const cW = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.34, gD + 0.4), curbMat);
  cW.position.set(gx - gW / 2, 0.17, gz);
  const cE = cW.clone();
  cE.position.x = gx + gW / 2;
  const cSL = new THREE.Mesh(new THREE.BoxGeometry(gW / 2 - 2.5, 0.34, 0.4), curbMat);
  cSL.position.set(gx - gW / 4 - 1.25, 0.17, gz + gD / 2);
  const cSR = cSL.clone();
  cSR.position.x = gx + gW / 4 + 1.25;
  group.add(cN, cW, cE, cSL, cSR);

  // Brick-Paved Cross Walkways & Central Circular Patio
  const paverMat = new THREE.MeshStandardMaterial({ color: 0xb46b54, roughness: 0.85 });
  const walkNS = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, gD - 0.8), paverMat);
  walkNS.position.set(gx, 0.17, gz);
  const walkEW = new THREE.Mesh(new THREE.BoxGeometry(gW - 1.6, 0.04, 2.8), paverMat);
  walkEW.position.set(gx, 0.174, gz);
  const patio = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 0.05, 24), paverMat);
  patio.position.set(gx, 0.178, gz);
  group.add(walkNS, walkEW, patio);

  // Central Stone Water Feature / Birdbath
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd1cdc4, roughness: 0.68 });
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.6, 0.45, 18), stoneMat);
  basin.position.set(gx, 0.4, gz);
  const waterDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.35, 18),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2, transparent: true, opacity: 0.85 })
  );
  waterDisc.rotation.x = -Math.PI / 2;
  waterDisc.position.set(gx, 0.64, gz);
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 0.85, 10), stoneMat);
  spire.position.set(gx, 0.82, gz);
  group.add(basin, waterDisc, spire);
  collisionManager.addCenteredBox(gx, 0.6, gz, 3.0, 1.2, 3.0, 'exterior', 'Greenos Fountain');

  // Wooden Pergola Hangout Pavilion (North-West quadrant)
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.78 });
  const px = gx - 9.5;
  const pz = gz - 5.5;
  [[-2.2, -1.8], [2.2, -1.8], [-2.2, 1.8], [2.2, 1.8]].forEach(([dx, dz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.0, 0.22), woodMat);
    post.position.set(px + dx, 1.65, pz + dz);
    post.castShadow = true;
    group.add(post);
  });
  for (let r = -2.2; r <= 2.2; r += 0.72) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 4.2), woodMat);
    slat.position.set(px + r, 3.22, pz);
    group.add(slat);
  }
  const pBench = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.46, 0.75), woodMat);
  pBench.position.set(px, 0.4, pz);
  group.add(pBench);
  collisionManager.addCenteredBox(px, 0.6, pz, 3.1, 1.0, 0.85, 'exterior', 'Greenos Pergola Bench');

  // 4 Garden Benches around Central Patio
  [
    [gx - 3.6, gz - 2.6, Math.PI / 4],
    [gx + 3.6, gz - 2.6, -Math.PI / 4],
    [gx - 3.6, gz + 2.6, (3 * Math.PI) / 4],
    [gx + 3.6, gz + 2.6, (-3 * Math.PI) / 4],
  ].forEach(([bx, bz, ry]) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(bx, 0.18, bz);
    bGroup.rotation.y = ry;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.1, 0.55), woodMat);
    seat.position.y = 0.44;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.45, 0.08), woodMat);
    back.position.set(0, 0.7, -0.24);
    bGroup.add(seat, back);
    group.add(bGroup);
  });

  // Multi-Canopy Shade Trees & Palm Trees
  const leafBump = createLeafBumpTexture();
  const greenosTreeSpots = [
    [-12, -7, 1.05], [11, -7, 1.02], [-12, 7, 0.94], [11, 7, 1.04], [6, -7, 0.88],
  ].map(([dx, dz, sc], i) => ({
    x: gx + dx,
    z: gz + dz,
    scale: sc,
    type: i % 2 === 0 ? 'elm' : 'oak',
    barkKey: 'brown',
    foliageKey: i % 2 === 0 ? 'mid' : 'rich',
    rotY: i * 1.3,
  }));
  addInstancedForest(group, collisionManager, greenosTreeSpots, { addCollider: true, label: 'Greenos Tree' });

  // Colorful Flower Beds & Low Shrubs along paths & borders
  const flowerCols = [0xef4444, 0xfacc15, 0xec4899, 0xf97316, 0xa855f7];
  const shrubMat = new THREE.MeshStandardMaterial({
    map: createLeafCanopyTexture('#2e7d32'),
    bumpMap: leafBump,
    bumpScale: 0.1,
    roughness: 0.88,
  });
  let flIdx = 0;
  for (let sx = -13; sx <= 13; sx += 3.25) {
    if (Math.abs(sx) < 2.8) continue;
    [gz - gD / 2 + 1.1, gz + gD / 2 - 1.1].forEach((fzPos) => {
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 1), shrubMat);
      bush.position.set(gx + sx, 0.45, fzPos);
      const bloom = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.28, 1),
        new THREE.MeshStandardMaterial({ color: flowerCols[flIdx++ % flowerCols.length], roughness: 0.55 })
      );
      bloom.position.set(gx + sx, 0.85, fzPos);
      group.add(bush, bloom);
    });
  }

  // Warm Glowing Garden Lamp Posts
  [[-6, -3], [6, -3], [-6, 4], [6, 4]].forEach(([dx, dz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 8), steelMat);
    pole.position.set(gx + dx, 1.7, gz + dz);
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    globe.position.set(gx + dx, 3.4, gz + dz);
    group.add(pole, globe);
  });

  // Mounted "GREENOS" Entrance Sign on Wooden Gate Posts at South Entrance
  [-1.9, 1.9].forEach((dx) => {
    const gPost = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.4, 0.22), woodMat);
    gPost.position.set(gx + dx, 1.2, gz + gD / 2 - 0.4);
    group.add(gPost);
  });
  const greenosSign = new THREE.Mesh(
    new THREE.BoxGeometry(4.0, 0.95, 0.16),
    new THREE.MeshBasicMaterial({
      map: createSignTexture('GREENOS', {
        width: 320, height: 84, bgColor: '#15803d', textColor: '#fef08a', font: 'bold 42px Georgia, serif', borderColor: '#ffffff',
      }),
    })
  );
  greenosSign.position.set(gx, 2.35, gz + gD / 2 - 0.4);
  group.add(greenosSign);

  return {
    group,
    landmarks: [
      { name: 'Foodys', x: fx, z: fz, w: fW, d: fD, color: '#b91c1c' },
      { name: 'Greenos', x: gx, z: gz, w: 32, d: 22, color: '#3b8c32' },
    ],
  };
}
