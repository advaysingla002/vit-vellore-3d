import * as THREE from 'three';
import { createSignTexture, createWoodTexture } from '../core/textures.js';
import { createDoubleDoorGate } from '../core/doors.js';

/**
 * Builds the massive 2,500-seat Anna Auditorium interior:
 * - Side entrances/exits along the East wall (no back entrance!)
 * - Walkable raised wooden stage (y = 1.3m) with side stairs & railings
 * - Walkable tiered seating aisles (proper ramp collision on every riser step)
 * - 2,520 cream auditorium chairs via InstancedMesh for 60 FPS
 */
export function buildAnnaAuditoriumInterior(collisionManager) {
  const group = new THREE.Group();
  group.name = 'AnnaAuditoriumInterior';
  group.visible = false;

  const G = 'annaAuditorium';
  const hallW = 56; // Extra width on East side for the side-entrance foyer (x: -28..28)
  const hallD = 64;
  const hallH = 11.5;

  const floorMat = new THREE.MeshStandardMaterial({ color: 0xd9d2c5, roughness: 0.55 });
  const stageWoodMat = new THREE.MeshStandardMaterial({ map: createWoodTexture(4, 2), roughness: 0.6 });
  const woodColumnMat = new THREE.MeshStandardMaterial({ color: 0x9c6234, roughness: 0.65 });
  const acousticWallMat = new THREE.MeshStandardMaterial({ color: 0x2a3b4c, roughness: 0.85 });
  const creamWallMat = new THREE.MeshStandardMaterial({ color: 0xebe4d4, roughness: 0.8 });
  const beamMat = new THREE.MeshStandardMaterial({ color: 0x1b2026, roughness: 0.7 });
  const vipMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5 });

  // 1. Main Floor & Solid Perimeter Walls (no back entrance!)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(hallW, hallD), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);
  collisionManager.addFloor(-hallW / 2, hallW / 2, -hallD / 2, hallD / 2, 0, G);

  _addWall(group, collisionManager, 0, hallH / 2, -hallD / 2, hallW, hallH, 0.5, acousticWallMat, G);
  _addWall(group, collisionManager, 0, hallH / 2, hallD / 2, hallW, hallH, 0.5, creamWallMat, G);
  _addWall(group, collisionManager, -hallW / 2, hallH / 2, 0, 0.5, hallH, hallD, acousticWallMat, G);
  _addWall(group, collisionManager, hallW / 2, hallH / 2, 0, 0.5, hallH, hallD, acousticWallMat, G);

  // Warm Wooden Columns along West & East Walls
  for (let wz = -26; wz <= 26; wz += 6.5) {
    [-hallW / 2 + 0.45, hallW / 2 - 0.45].forEach((wx) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, hallH, 0.65), woodColumnMat);
      col.position.set(wx, hallH / 2, wz);
      group.add(col);
    });
  }

  // 2. Coffered Ceiling with Diagonal Beams, Projector & Bright LED Grid
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(hallW, hallD),
    new THREE.MeshBasicMaterial({ color: 0xf4f1ea })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = hallH;
  group.add(ceiling);

  for (let bz = -24; bz <= 24; bz += 12) {
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(hallW, 0.45, 0.55), beamMat);
    crossBeam.position.set(0, hallH - 0.22, bz);
    group.add(crossBeam);
  }
  [-10, 10].forEach((bx) => {
    const diagBeam = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.45, hallD), beamMat);
    diagBeam.position.set(bx, hallH - 0.22, 0);
    diagBeam.rotation.y = bx < 0 ? 0.14 : -0.14;
    group.add(diagBeam);
  });

  const projector = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 1.3), beamMat);
  projector.position.set(0, hallH - 0.9, -6);
  group.add(projector);

  const ledMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  [-16, -6, 6, 16].forEach((lx) => {
    [-20, -8, 4, 16, 26].forEach((lz) => {
      const led = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.8), ledMat);
      led.position.set(lx, hallH - 0.08, lz);
      group.add(led);
    });
  });

  [[-12, -16], [12, -16], [-12, 6], [12, 6], [-12, 22], [12, 22]].forEach(([px, pz]) => {
    const pt = new THREE.PointLight(0xfffaf0, 32, 34, 1.25);
    pt.position.set(px, hallH - 1.0, pz);
    group.add(pt);
  });

  // 3. Walkable Grand Stage (North End: x = -15..13, z = -31..-21, y = 1.3m) + Side Stairs!
  const stageW = 28;
  const stageD = 10;
  const stageH = 1.3;
  const stageX = -1;
  const stageZ = -26;

  const stage = new THREE.Mesh(new THREE.BoxGeometry(stageW, stageH, stageD), stageWoodMat);
  stage.position.set(stageX, stageH / 2, stageZ);
  stage.receiveShadow = true;
  group.add(stage);
  // Register stage top as walkable floor (NOT a blocking wall!)
  collisionManager.addFloor(
    stageX - stageW / 2,
    stageX + stageW / 2,
    stageZ - stageD / 2,
    stageZ + stageD / 2,
    stageH,
    G
  );

  // Left & Right Walkable Stage Stairs (allowing player to climb up onto the stage!)
  [stageX - stageW / 2 - 1.4, stageX + stageW / 2 + 1.4].forEach((sx) => {
    const steps = 6;
    const stairZStart = -21.0;
    const stairZEnd = -24.0;
    const dz = (stairZEnd - stairZStart) / steps;
    const dy = stageH / steps;

    for (let i = 0; i < steps; i++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(2.6, dy, Math.abs(dz)), stageWoodMat);
      step.position.set(sx, dy * (i + 0.5), stairZStart + dz * (i + 0.5));
      group.add(step);
    }
    collisionManager.addRamp(
      sx - 1.3,
      sx + 1.3,
      stairZEnd,
      stairZStart,
      'z',
      stairZStart,
      stairZEnd,
      0,
      stageH,
      G
    );
  });

  // Speaker Podium on Stage
  const podium = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.25, 0.8), woodColumnMat);
  podium.position.set(-9.5, stageH + 0.625, -22.2);
  group.add(podium);
  collisionManager.addCenteredBox(-9.5, stageH + 0.625, -22.2, 1.1, 1.25, 0.8, G, 'Speaker Podium');

  // Flower pots along front stage edge
  const flowerColors = [0xef4444, 0xfacc15, 0x22c55e, 0xf97316];
  for (let i = -5; i <= 5; i += 2) {
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.22, 0.4, 8),
      new THREE.MeshStandardMaterial({ color: flowerColors[Math.abs(i) % flowerColors.length] })
    );
    pot.position.set(stageX + i * 1.8, 0.2, -20.6);
    group.add(pot);
  }

  // Giant Central Screen + 2 Flanking Side LED Screens
  const mainScreenTex = createSignTexture(
    ['ANNA AUDITORIUM — VIT VELLORE', 'CAPACITY: 2,500 STUDENTS'],
    {
      width: 768, height: 320, bgColor: '#0f172a', textColor: '#f8fafc',
      font: 'bold 36px Georgia, serif', borderColor: '#d4a442',
    }
  );
  const mainScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 5.6),
    new THREE.MeshBasicMaterial({ map: mainScreenTex })
  );
  mainScreen.position.set(stageX, 5.4, -31.5);
  group.add(mainScreen);

  [-19, 17].forEach((sx) => {
    const sideScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(6.0, 3.6),
      new THREE.MeshBasicMaterial({
        map: createSignTexture('VIT VELLORE', {
          width: 320, height: 192, bgColor: '#1e3a5f', textColor: '#e0f2fe', font: 'bold 34px sans-serif',
        }),
      })
    );
    sideScreen.position.set(sx, 5.0, -31.5);
    group.add(sideScreen);
  });

  // VIP Front-Row Executive Chairs below Stage
  for (let vx = -14; vx <= 12; vx += 2.8) {
    const vipChair = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.05, 0.7), vipMat);
    vipChair.position.set(vx, 0.525, -18.2);
    group.add(vipChair);
  }
  collisionManager.addCenteredBox(-1, 0.5, -18.2, 28, 1.0, 1.2, G, 'VIP Front Row');

  // 4. 2,520 Cream Auditorium Chairs + Walkable Tiered Riser Ramp!
  _buildInstanced2500Seats(group, collisionManager, stageWoodMat, G);

  // 5. East Side Entrance/Exit Gates (No Back Entrance!)
  [-17.5, 0, 16].forEach((dz) => {
    const gate = createDoubleDoorGate({ width: 3.6, height: 3.5, style: 'wood' });
    gate.rotation.y = Math.PI / 2;
    gate.position.set(hallW / 2 - 0.35, 0, dz);
    group.add(gate);
  });

  const exitPad = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.5, 24),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide })
  );
  exitPad.rotation.x = -Math.PI / 2;
  exitPad.position.set(25.2, 0.04, -17.5);
  group.add(exitPad);

  const exitSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 0.7),
    new THREE.MeshBasicMaterial({
      map: createSignTexture('EXIT TO FLEMING ROAD', {
        width: 384, height: 80, bgColor: '#1b6e35', textColor: '#ffffff', font: 'bold 30px sans-serif',
      }),
    })
  );
  exitSign.rotation.y = -Math.PI / 2;
  exitSign.position.set(hallW / 2 - 0.45, 3.8, -17.5);
  group.add(exitSign);

  const exitTrigger = {
    id: 'anna-exit',
    position: new THREE.Vector3(25.2, 0, -17.5),
    radius: 2.8,
    label: 'Exit to Fleming Road',
    action: 'exit-interior',
  };

  return {
    group,
    spawnPoint: new THREE.Vector3(22.5, 0, -17.5),
    spawnYaw: Math.PI / 2, // Facing West across the auditorium toward the stage & seating
    bounds: { minX: -27.2, maxX: 27.2, minZ: -31.2, maxZ: 31.2 },
    cameraBounds: { minX: -26.8, maxX: 26.8, minY: 0.6, maxY: 10.8, minZ: -30.8, maxZ: 30.8 },
    exitTrigger,
    update() {},
  };
}

function _buildInstanced2500Seats(group, collisionManager, riserMat, G) {
  const rows = 28;
  const colsPerSection = 30;
  // Shifted slightly West so East side (x: 22..27.5) is a wide side-entrance walkway!
  const sections = [
    { startX: -25.2, stepX: 0.5 }, // Left block (30 seats)
    { startX: -8.6, stepX: 0.5 },  // Center block (30 seats)
    { startX: 7.8, stepX: 0.5 },   // Right block (30 seats)
  ];
  const totalSeats = rows * colsPerSection * sections.length; // 2,520 seats!

  const seatGeo = new THREE.BoxGeometry(0.42, 0.36, 0.42);
  const backGeo = new THREE.BoxGeometry(0.42, 0.55, 0.1);
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xe6d8b5, roughness: 0.65 });

  const seatInst = new THREE.InstancedMesh(seatGeo, creamMat, totalSeats);
  const backInst = new THREE.InstancedMesh(backGeo, creamMat, totalSeats);

  const dummy = new THREE.Object3D();
  let idx = 0;

  const firstRowZ = -14.5;
  const rowStepZ = 1.38;
  const lastRowZ = firstRowZ + (rows - 1) * rowStepZ;

  for (let r = 0; r < rows; r++) {
    const rz = firstRowZ + r * rowStepZ;
    const tierY = r * 0.1;

    const riser = new THREE.Mesh(new THREE.BoxGeometry(49.5, 0.12 + tierY, 1.35), riserMat);
    riser.position.set(-1.5, (0.12 + tierY) / 2, rz);
    group.add(riser);

    sections.forEach((sec) => {
      for (let c = 0; c < colsPerSection; c++) {
        const sx = sec.startX + c * sec.stepX;
        dummy.position.set(sx, tierY + 0.25, rz);
        dummy.updateMatrix();
        seatInst.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(sx, tierY + 0.56, rz + 0.18);
        dummy.updateMatrix();
        backInst.setMatrixAt(idx, dummy.matrix);
        idx++;
      }
    });
  }

  group.add(seatInst, backInst);

  // Smooth walkable ramp across all 28 tiered risers so the player climbs the stairs cleanly!
  collisionManager.addRamp(
    -26.2,
    23.2,
    firstRowZ - 0.7,
    lastRowZ + 0.7,
    'z',
    firstRowZ - 0.7,
    lastRowZ + 0.7,
    0.12,
    0.12 + (rows - 1) * 0.1,
    G
  );

  // Clean AABB colliders for the 3 seating blocks (tall enough to cover top tier, leaving aisles walkable!)
  collisionManager.addCenteredBox(-17.9, 2.5, 4.5, 14.8, 5.0, 39.0, G, 'Auditorium Left Seating');
  collisionManager.addCenteredBox(-1.3, 2.5, 4.5, 14.8, 5.0, 39.0, G, 'Auditorium Center Seating');
  collisionManager.addCenteredBox(15.1, 2.5, 4.5, 14.8, 5.0, 39.0, G, 'Auditorium Right Seating');
}

function _addWall(group, collisionManager, x, y, z, w, h, d, mat, G) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  group.add(mesh);
  collisionManager.addCenteredBox(x, y, z, w, h, d, G, 'Auditorium Wall');
}
