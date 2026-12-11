import * as THREE from 'three';
import {
  createGraniteTexture,
  createPlasterNormalTexture,
  createSignTexture,
  createWindowGlassTexture,
} from '../core/textures.js';
import { createDoubleDoorGate } from '../core/doors.js';
import { createDetailedWindowBatch } from '../core/architectureHelpers.js';
import { buildMainGate } from './mainGate.js';

/**
 * Builds VIT Vellore's iconic Dr. M.G.R Block (Main Building) and Main Gate
 * with true 3D recessed window assemblies, classical cornices, granite plinths,
 * coffered portico soffit, HVAC rooftop machinery, wave flag, and AABB colliders.
 */
export function buildMainBuilding(collisionManager) {
  const group = new THREE.Group();
  group.name = 'MainBuildingAndGate';

  const wallNorm = createPlasterNormalTexture(6, 4);
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xe6dcc8,
    normalMap: wallNorm,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.78,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xd4c2a3,
    normalMap: wallNorm,
    normalScale: new THREE.Vector2(0.4, 0.4),
    roughness: 0.7,
  });
  const graniteBaseMat = new THREE.MeshStandardMaterial({
    map: createGraniteTexture(8, 1),
    normalMap: wallNorm,
    normalScale: new THREE.Vector2(0.5, 0.5),
    color: 0xa49c90,
    roughness: 0.65,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1a2c3d,
    map: createWindowGlassTexture('#14283c'),
    roughness: 0.04,
    metalness: 0.74,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 2.5,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x242c37, roughness: 0.35, metalness: 0.72 });
  const darkRecessMat = new THREE.MeshStandardMaterial({ color: 0x1d2126, roughness: 0.88 });

  // Building base placement: centered at X = 0, Z = -32, facing +Z toward the plaza
  const bz = -32;

  // --- 1. Massive Left & Right 4-Story Angled Wings (~112m total width, non-rectangular OSM footprint) ---
  const wingWidth = 44;
  const wingHeight = 17.5;
  const wingDepth = 11;

  // Front angled SW & SE wings (using local Groups so windows & pilasters stay flush)
  [-29, 29].forEach((wx, idx) => {
    const dir = idx === 0 ? -1 : 1;
    const wingGroup = new THREE.Group();
    wingGroup.position.set(wx, 0, bz - 3.5);
    wingGroup.rotation.y = dir * 0.16;

    const wing = new THREE.Mesh(
      new THREE.BoxGeometry(wingWidth, wingHeight, wingDepth),
      wallMat
    );
    wing.position.set(0, wingHeight / 2, 0);
    wing.castShadow = true;
    wing.receiveShadow = true;
    wingGroup.add(wing);

    // Granite lower plinth + Multi-tier cornice + roof parapet trim
    const frontPlinth = new THREE.Mesh(
      new THREE.BoxGeometry(wingWidth + 0.3, 1.05, wingDepth + 0.3),
      graniteBaseMat
    );
    frontPlinth.position.set(0, 0.525, 0);
    frontPlinth.receiveShadow = true;

    const parapet = new THREE.Mesh(
      new THREE.BoxGeometry(wingWidth + 0.75, 0.9, wingDepth + 0.75),
      trimMat
    );
    parapet.position.set(0, wingHeight + 0.45, 0);
    const cornice = new THREE.Mesh(
      new THREE.BoxGeometry(wingWidth + 1.05, 0.25, wingDepth + 1.05),
      trimMat
    );
    cornice.position.set(0, wingHeight - 0.1, 0);
    cornice.castShadow = true;
    wingGroup.add(frontPlinth, parapet, cornice);

    // 4 rows of 3D recessed architectural windows + horizontal stone stringcourses
    const frontWinSpecs = [];
    for (let floor = 0; floor < 4; floor++) {
      const fy = 2.4 + floor * 3.9;
      if (floor > 0) {
        const stringCourse = new THREE.Mesh(new THREE.BoxGeometry(wingWidth + 0.3, 0.16, 0.22), trimMat);
        stringCourse.position.set(0, fy - 1.5, wingDepth / 2 + 0.08);
        wingGroup.add(stringCourse);
      }
      for (let col = -6; col <= 6; col++) {
        frontWinSpecs.push({ x: col * 3.0, y: fy, z: wingDepth / 2 + 0.01, ry: 0, w: 2.1, h: 1.85 });
      }
    }
    createDetailedWindowBatch(wingGroup, frontWinSpecs, 0xd4c2a3);

    for (let p = -7; p <= 7; p++) {
      const pilaster = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, wingHeight, 0.38),
        trimMat
      );
      pilaster.position.set(p * 3.0 - 1.5, wingHeight / 2, wingDepth / 2 + 0.14);
      pilaster.castShadow = true;
      wingGroup.add(pilaster);
    }

    // Rooftop HVAC chiller housings for authentic elevation realism
    [-12, 8].forEach((hx) => {
      const hvac = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.15, 2.2), bronzeMat);
      hvac.position.set(hx, wingHeight + 1.35, -1.0);
      hvac.castShadow = true;
      wingGroup.add(hvac);
    });

    group.add(wingGroup);
    // Segmented colliders along the angled wing so no oversized AABB sticks out
    for (let s = 0; s < 5; s++) {
      const lx = -17.6 + s * 8.8;
      const cx = wx + Math.cos(dir * 0.16) * lx;
      const cz = bz - 3.5 - Math.sin(dir * 0.16) * lx;
      collisionManager.addCenteredBox(cx, wingHeight / 2, cz, 9.2, wingHeight, wingDepth + 0.4, 'exterior', 'MGR Block Front Wing');
    }

    // Outer West & East end wings + Rear angled NW & NE wings
    const endWing = new THREE.Mesh(new THREE.BoxGeometry(10, wingHeight, 36), wallMat);
    endWing.position.set(dir * 52, wingHeight / 2, bz - 22);
    endWing.castShadow = true;
    const endPlinth = new THREE.Mesh(new THREE.BoxGeometry(10.3, 1.05, 36.3), graniteBaseMat);
    endPlinth.position.set(dir * 52, 0.525, bz - 22);
    group.add(endWing, endPlinth);
    collisionManager.addObject(endWing, 'exterior', 'MGR Block Side Wing');

    const endParapet = new THREE.Mesh(new THREE.BoxGeometry(10.75, 0.9, 36.75), trimMat);
    endParapet.position.set(dir * 52, wingHeight + 0.45, bz - 22);
    group.add(endParapet);

    const outerX = dir * 57.02;
    const sideWinSpecs = [];
    for (let floor = 0; floor < 4; floor++) {
      const fy = 2.4 + floor * 3.9;
      for (let wz = -14; wz <= 14; wz += 4.6) {
        sideWinSpecs.push({
          x: outerX,
          y: fy,
          z: bz - 22 + wz,
          ry: dir > 0 ? Math.PI / 2 : -Math.PI / 2,
          w: 2.2,
          h: 1.85,
        });
      }
      const sLedge = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.22, 36), trimMat);
      sLedge.position.set(outerX, fy - 1.1, bz - 22);
      group.add(sLedge);
    }
    createDetailedWindowBatch(group, sideWinSpecs, 0xd4c2a3);
    for (let pz = -16.5; pz <= 16.5; pz += 4.6) {
      const sPil = new THREE.Mesh(new THREE.BoxGeometry(0.4, wingHeight, 0.45), trimMat);
      sPil.position.set(outerX + dir * 0.08, wingHeight / 2, bz - 22 + pz);
      group.add(sPil);
    }

    const rearWingGroup = new THREE.Group();
    rearWingGroup.position.set(wx, 0, bz - 39);
    rearWingGroup.rotation.y = -dir * 0.16;

    const rearWing = new THREE.Mesh(new THREE.BoxGeometry(wingWidth, wingHeight, 10), wallMat);
    rearWing.position.set(0, wingHeight / 2, 0);
    rearWing.castShadow = true;
    rearWing.receiveShadow = true;
    const rearPlinth = new THREE.Mesh(new THREE.BoxGeometry(wingWidth + 0.3, 1.05, 10.3), graniteBaseMat);
    rearPlinth.position.set(0, 0.525, 0);
    rearWingGroup.add(rearWing, rearPlinth);

    const rearParapet = new THREE.Mesh(new THREE.BoxGeometry(wingWidth + 0.75, 0.9, 10.75), trimMat);
    rearParapet.position.set(0, wingHeight + 0.45, 0);
    rearWingGroup.add(rearParapet);

    const rearWinSpecs = [];
    for (let floor = 0; floor < 4; floor++) {
      const fy = 2.4 + floor * 3.9;
      for (let col = -6; col <= 6; col++) {
        rearWinSpecs.push({ x: col * 3.0, y: fy, z: -5.01, ry: Math.PI, w: 2.1, h: 1.85 });
      }
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(wingWidth, 0.22, 0.4), trimMat);
      ledge.position.set(0, fy - 1.1, -5.12);
      rearWingGroup.add(ledge);
    }
    createDetailedWindowBatch(rearWingGroup, rearWinSpecs, 0xd4c2a3);
    for (let p = -7; p <= 7; p++) {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.4, wingHeight, 0.45), trimMat);
      pilaster.position.set(p * 3.0 - 1.5, wingHeight / 2, -5.15);
      rearWingGroup.add(pilaster);
    }

    group.add(rearWingGroup);
    for (let s = 0; s < 5; s++) {
      const lx = -17.6 + s * 8.8;
      const cx = wx + Math.cos(-dir * 0.16) * lx;
      const cz = bz - 39 - Math.sin(-dir * 0.16) * lx;
      collisionManager.addCenteredBox(cx, wingHeight / 2, cz, 9.2, wingHeight, 10.4, 'exterior', 'MGR Block Rear Wing');
    }
  });

  // Central Spine connecting Front Portico to Rear Wing between the 2 courtyards
  const centralSpine = new THREE.Mesh(new THREE.BoxGeometry(13, wingHeight, 36), wallMat);
  centralSpine.position.set(0, wingHeight / 2, bz - 21);
  centralSpine.castShadow = true;
  group.add(centralSpine);
  collisionManager.addObject(centralSpine, 'exterior', 'MGR Central Spine');

  // --- 2. Central Portico / Tower Section (with open entrance doorway) ---
  // Left & Right front piers framing the entrance lobby
  const pierGeo = new THREE.BoxGeometry(5.2, 16.2, 16);
  const leftPier = new THREE.Mesh(pierGeo, wallMat);
  leftPier.position.set(-5.6, 8.1, bz + 1);
  leftPier.castShadow = true;
  leftPier.receiveShadow = true;
  group.add(leftPier);
  collisionManager.addObject(leftPier, 'exterior', 'MGR Center Pier L');

  const rightPier = new THREE.Mesh(pierGeo, wallMat);
  rightPier.position.set(5.6, 8.1, bz + 1);
  rightPier.castShadow = true;
  rightPier.receiveShadow = true;
  group.add(rightPier);
  collisionManager.addObject(rightPier, 'exterior', 'MGR Center Pier R');

  // Upper central block above the 4.5m entrance doorway
  const upperCenter = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 11.7, 16),
    wallMat
  );
  upperCenter.position.set(0, 10.35, bz + 1);
  upperCenter.castShadow = true;
  group.add(upperCenter);

  // Back wall behind the entrance lobby (solid collider so player stops inside foyer)
  const backLobbyWall = new THREE.Mesh(
    new THREE.BoxGeometry(7.0, 4.8, 1.2),
    darkRecessMat
  );
  backLobbyWall.position.set(0, 2.4, bz - 1.5);
  group.add(backLobbyWall);
  collisionManager.addObject(backLobbyWall, 'exterior', 'MGR Entrance Back Wall');

  // Three tall arched dark-glass windows on the central facade (center taller)
  const archSpecs = [
    { x: -4.4, w: 2.3, h: 7.4, y: 9.8 },
    { x: 0, w: 2.9, h: 8.6, y: 10.2 },
    { x: 4.4, w: 2.3, h: 7.4, y: 9.8 },
  ];
  archSpecs.forEach(({ x, w, h, y }) => {
    const rectWin = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.3), glassMat);
    rectWin.position.set(x, y, bz + 9.05);
    group.add(rectWin);

    const archTop = new THREE.Mesh(
      new THREE.CylinderGeometry(w / 2, w / 2, 0.3, 16, 1, false, 0, Math.PI),
      glassMat
    );
    archTop.rotation.z = Math.PI / 2;
    archTop.rotation.y = Math.PI / 2;
    archTop.position.set(x, y + h / 2, bz + 9.05);
    group.add(archTop);
  });

  // Tall tan columns flanking the central arched windows
  [-6.4, -2.2, 2.2, 6.4].forEach((cx) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 14.5, 10), trimMat);
    col.position.set(cx, 7.25, bz + 9.15);
    col.castShadow = true;
    group.add(col);
  });

  // Cantilevered Entrance Canopy ("Dr. M.G.R BLOCK")
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(15.5, 1.25, 5.4), trimMat);
  canopy.position.set(0, 4.7, bz + 11.2);
  canopy.castShadow = true;
  canopy.receiveShadow = true;
  group.add(canopy);

  // Canopy support pillars
  [-6.2, 6.2].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 4.2, 10), trimMat);
    pillar.position.set(px, 2.1, bz + 12.8);
    pillar.castShadow = true;
    group.add(pillar);
    collisionManager.addObject(pillar, 'exterior', 'Canopy Pillar');
  });

  // "Dr. M.G.R BLOCK" Signboard on Canopy
  const mgrSignTex = createSignTexture('Dr. M.G.R BLOCK', {
    width: 768,
    height: 128,
    bgColor: '#d4c2a3',
    textColor: '#1d1a16',
    font: 'bold 58px Georgia, serif',
  });
  const mgrSign = new THREE.Mesh(
    new THREE.PlaneGeometry(11.5, 1.1),
    new THREE.MeshBasicMaterial({ map: mgrSignTex })
  );
  mgrSign.position.set(0, 4.72, bz + 13.92);
  group.add(mgrSign);

  // Indian Flag on top of central pediment
  const flagpole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.06, 4.2, 6),
    new THREE.MeshStandardMaterial({ color: 0xd0d5dd, metalness: 0.7 })
  );
  flagpole.position.set(0, 18.3, bz + 8.6);
  group.add(flagpole);

  const flagGroup = new THREE.Group();
  flagGroup.position.set(0.65, 19.7, bz + 8.6);
  const saffron = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.24, 0.04), new THREE.MeshBasicMaterial({ color: 0xff9933 }));
  saffron.position.y = 0.24;
  const white = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.24, 0.04), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const green = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.24, 0.04), new THREE.MeshBasicMaterial({ color: 0x138808 }));
  green.position.y = -0.24;
  flagGroup.add(saffron, white, green);
  group.add(flagGroup);

  // Front Entrance Double Glass-and-Brass Doors
  const frontGate = createDoubleDoorGate({ width: 5.8, height: 4.1, style: 'glass-brass' });
  frontGate.position.set(0, 0, bz + 8.8);
  group.add(frontGate);

  // Glowing Entrance Floor Pad (Front / South)
  const pad = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.5, 24),
    new THREE.MeshBasicMaterial({ color: 0xf5b942, side: THREE.DoubleSide })
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(0, 0.04, bz + 10.6);
  group.add(pad);

  // --- 2b. Back-Side (North) Entrance facing Fleming Road Roundabout (from Street View photo) ---
  const northZ = bz - 39; // -71
  // Chamfered polygonal canopy
  const backCanopy = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 1.0, 6), trimMat);
  backCanopy.position.set(0, 4.3, northZ - 2.6);
  backCanopy.castShadow = true;
  group.add(backCanopy);

  [-3.8, 3.8].forEach((px) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 4.0, 8), trimMat);
    p.position.set(px, 2.0, northZ - 4.2);
    p.castShadow = true;
    group.add(p);
    collisionManager.addObject(p, 'exterior', 'MGR Back Canopy Pillar');
  });

  // Wide stone entrance staircase leading up to the back doorway
  const stepMat = new THREE.MeshStandardMaterial({ color: 0xc2c6cc, roughness: 0.78 });
  for (let s = 0; s < 5; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.18, 0.45), stepMat);
    step.position.set(0, 0.09 + s * 0.16, northZ - 2.2 + s * 0.42);
    group.add(step);
  }

  // Three colorful cylindrical recycling bins with dome lids beside the steps
  [0x16a34a, 0xdc2626, 0x2563eb].forEach((col, i) => {
    const bx = -4.6 + i * 0.56;
    const bz = northZ - 3.6;
    const bin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.18, 0.72, 12),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 })
    );
    bin.position.set(bx, 0.36, bz);
    bin.castShadow = true;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.215, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
      bronzeMat
    );
    dome.position.set(bx, 0.72, bz);
    group.add(bin, dome);
  });

  const backPad = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.5, 24),
    new THREE.MeshBasicMaterial({ color: 0xf5b942, side: THREE.DoubleSide })
  );
  backPad.rotation.x = -Math.PI / 2;
  backPad.position.set(0, 0.04, northZ - 3.0);
  group.add(backPad);

  // Back Entrance Double Glass-and-Brass Doors
  const backDoorGate = createDoubleDoorGate({ width: 5.2, height: 3.6, style: 'glass-brass' });
  backDoorGate.position.set(0, 0.75, northZ - 0.1);
  group.add(backDoorGate);

  // Grey stone-paver semicircular driveway connecting Back Entrance to Fleming Road Roundabout
  const backPath = new THREE.Mesh(
    new THREE.PlaneGeometry(14.0, 12.0),
    new THREE.MeshStandardMaterial({ color: 0x8f949c, roughness: 0.85 })
  );
  backPath.rotation.x = -Math.PI / 2;
  backPath.position.set(0, 0.02, northZ - 7.5);
  group.add(backPath);

  // --- 3. Iconic VIT Main Gate (at South end Z = 44) ---
  group.add(buildMainGate(collisionManager));

  const entranceTrigger = {
    id: 'mgr-entrance',
    position: new THREE.Vector3(0, 0, bz + 10.6),
    radius: 2.6,
    label: 'Enter Dr. M.G.R Block',
    action: 'enter-interior',
    targetInterior: 'mgrBlock',
    spawnKey: 'front',
    returnSpawn: new THREE.Vector3(0, 0, bz + 22),
    returnYaw: 0,
    returnCamYaw: Math.PI,
  };

  const backEntranceTrigger = {
    id: 'mgr-back-entrance',
    position: new THREE.Vector3(0, 0, northZ - 3.0),
    radius: 3.0,
    label: 'Enter Dr. M.G.R Block (Back Entrance)',
    action: 'enter-interior',
    targetInterior: 'mgrBlock',
    spawnKey: 'back',
    returnSpawn: new THREE.Vector3(0, 0, northZ - 5.6),
    returnYaw: Math.PI,
    returnCamYaw: 0,
  };

  const exteriorSpawn = new THREE.Vector3(0, 0, bz + 22);

  return {
    group,
    entranceTrigger,
    backEntranceTrigger,
    exteriorSpawn,
    landmark: {
      name: 'Dr. M.G.R Block',
      x: 0,
      z: bz - 18,
      w: 110,
      d: 42,
      color: '#e6dcc8',
    },
  };
}
