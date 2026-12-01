import * as THREE from 'three';
import { createSignTexture } from '../core/textures.js';
import { createDoubleDoorGate } from '../core/doors.js';
import { buildMainGate } from './mainGate.js';

/**
 * Builds VIT Vellore's iconic Dr. M.G.R Block (Main Building) and the Main Gate
 * inspired by the reference photos, complete with AABB colliders and entrance trigger.
 */
export function buildMainBuilding(collisionManager) {
  const group = new THREE.Group();
  group.name = 'MainBuildingAndGate';

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.78 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xd4c2a3, roughness: 0.72 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x1a2c3d,
    roughness: 0.18,
    metalness: 0.65,
  });
  const darkRecessMat = new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.85 });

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

    // Roof parapet trim
    const parapet = new THREE.Mesh(
      new THREE.BoxGeometry(wingWidth + 0.6, 0.9, wingDepth + 0.6),
      trimMat
    );
    parapet.position.set(0, wingHeight + 0.45, 0);
    wingGroup.add(parapet);

    // 4 rows of recessed windows + vertical pilasters on front angled facade
    for (let floor = 0; floor < 4; floor++) {
      const fy = 2.4 + floor * 3.9;
      for (let col = -6; col <= 6; col++) {
        const win = new THREE.Mesh(
          new THREE.BoxGeometry(2.1, 1.8, 0.25),
          glassMat
        );
        win.position.set(col * 3.0, fy, wingDepth / 2 + 0.02);
        wingGroup.add(win);
      }
    }

    for (let p = -7; p <= 7; p++) {
      const pilaster = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, wingHeight, 0.35),
        trimMat
      );
      pilaster.position.set(p * 3.0 - 1.5, wingHeight / 2, wingDepth / 2 + 0.12);
      wingGroup.add(pilaster);
    }

    group.add(wingGroup);
    // Segmented colliders along the angled wing so no oversized AABB sticks out
    for (let s = 0; s < 5; s++) {
      const lx = -17.6 + s * 8.8;
      const cx = wx + Math.cos(dir * 0.16) * lx;
      const cz = bz - 3.5 - Math.sin(dir * 0.16) * lx;
      collisionManager.addCenteredBox(cx, wingHeight / 2, cz, 9.2, wingHeight, wingDepth + 0.4, 'exterior', 'MGR Block Front Wing');
    }

    // Outer West & East end wings + Rear angled NW & NE wings (enclosing the 2 massive courtyards)
    const endWing = new THREE.Mesh(new THREE.BoxGeometry(10, wingHeight, 36), wallMat);
    endWing.position.set(dir * 52, wingHeight / 2, bz - 22);
    endWing.castShadow = true;
    group.add(endWing);
    collisionManager.addObject(endWing, 'exterior', 'MGR Block Side Wing');

    const rearWing = new THREE.Mesh(new THREE.BoxGeometry(wingWidth, wingHeight, 10), wallMat);
    rearWing.position.set(wx, wingHeight / 2, bz - 39);
    rearWing.rotation.y = -dir * 0.16;
    rearWing.castShadow = true;
    group.add(rearWing);
    collisionManager.addObject(rearWing, 'exterior', 'MGR Block Rear Wing');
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

  // --- 2b. Back-Side (North) Entrance facing Fleming Road Roundabout ---
  const northZ = bz - 39; // -71
  const backCanopy = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.9, 3.6), trimMat);
  backCanopy.position.set(0, 4.2, northZ - 1.8);
  backCanopy.castShadow = true;
  group.add(backCanopy);

  [-4.2, 4.2].forEach((px) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 3.8, 8), trimMat);
    p.position.set(px, 1.9, northZ - 3.1);
    p.castShadow = true;
    group.add(p);
    collisionManager.addObject(p, 'exterior', 'MGR Back Canopy Pillar');
  });

  const backSign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 0.8),
    new THREE.MeshBasicMaterial({
      map: createSignTexture('Dr. M.G.R BLOCK (NORTH)', {
        width: 512, height: 96, bgColor: '#d4c2a3', textColor: '#1d1a16', font: 'bold 34px Georgia, serif',
      }),
    })
  );
  backSign.rotation.y = Math.PI;
  backSign.position.set(0, 4.22, northZ - 3.63);
  group.add(backSign);

  const backPad = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.5, 24),
    new THREE.MeshBasicMaterial({ color: 0xf5b942, side: THREE.DoubleSide })
  );
  backPad.rotation.x = -Math.PI / 2;
  backPad.position.set(0, 0.04, northZ - 2.2);
  group.add(backPad);

  // Back Entrance Double Glass-and-Brass Doors
  const backDoorGate = createDoubleDoorGate({ width: 5.4, height: 3.8, style: 'glass-brass' });
  backDoorGate.position.set(0, 0, northZ - 0.1);
  group.add(backDoorGate);

  // Paved connector path from Back Entrance to Fleming Road Roundabout (z = -73..-76)
  const backPath = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 8.0),
    new THREE.MeshStandardMaterial({ color: 0x8b4c42, roughness: 0.85 })
  );
  backPath.rotation.x = -Math.PI / 2;
  backPath.position.set(0, 0.02, northZ - 5.2);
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
    returnYaw: 0,
    returnCamYaw: Math.PI,
  };

  const backEntranceTrigger = {
    id: 'mgr-back-entrance',
    position: new THREE.Vector3(0, 0, northZ - 2.2),
    radius: 2.8,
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
