import * as THREE from 'three';
import {
  createFloorTileTexture,
  createSignTexture,
  createWoodTexture,
} from '../core/textures.js';
import { addAcademicRoomTech, addOfficeChair } from './labBuilder.js';
import { createHingedDoor } from '../core/doors.js';

/**
 * Builds an enterable VIT Vellore classroom interior with wooden desks/benches,
 * teacher podium, blackboard, projector screen, spinning ceiling fans, windows,
 * interior lighting, and solid AABB colliders.
 */
export function buildClassroomInterior(collisionManager) {
  const group = new THREE.Group();
  group.name = 'ClassroomInterior';
  group.visible = false;

  const roomW = 18;
  const G = 'classroom';
  const roomD = 20;
  const roomH = 4.6;

  // 1. Floor & Ceiling
  const floorTex = createFloorTileTexture(8, 9);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomD),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.7 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomD),
    new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.9 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = roomH;
  group.add(ceiling);

  // 2. Walls + Solid Colliders
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xeee6d8, roughness: 0.85 });
  const wallThick = 0.4;

  // Front wall (z = -10)
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(roomW, roomH, wallThick), wallMat);
  frontWall.position.set(0, roomH / 2, -roomD / 2);
  frontWall.receiveShadow = true;
  group.add(frontWall);
  collisionManager.addObject(frontWall, 'interior', 'Classroom Front Wall');

  // Back wall (z = +10)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(roomW, roomH, wallThick), wallMat);
  backWall.position.set(0, roomH / 2, roomD / 2);
  group.add(backWall);
  collisionManager.addObject(backWall, 'interior', 'Classroom Back Wall');

  // Left & Right walls
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, roomH, roomD), wallMat);
  leftWall.position.set(-roomW / 2, roomH / 2, 0);
  group.add(leftWall);
  collisionManager.addObject(leftWall, 'interior', 'Classroom Left Wall');

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, roomH, roomD), wallMat);
  rightWall.position.set(roomW / 2, roomH / 2, 0);
  group.add(rightWall);
  collisionManager.addObject(rightWall, 'interior', 'Classroom Right Wall');

  // 3. Windows along Left Wall
  const windowMat = new THREE.MeshBasicMaterial({ color: 0xb7e2ff });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x454c54, roughness: 0.6 });
  for (let wz = -6; wz <= 6; wz += 4) {
    const winPane = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.8), windowMat);
    winPane.rotation.y = Math.PI / 2;
    winPane.position.set(-roomW / 2 + 0.22, 2.5, wz);
    group.add(winPane);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.95, 2.75), frameMat);
    frame.position.set(-roomW / 2 + 0.2, 2.5, wz);
    group.add(frame);
  }

  // 4. Blackboard & Projector Screen on Front Wall
  const boardTex = createSignTexture(
    ['VIT VELLORE — MGR BLOCK', 'CSE3001: Software Engineering', 'Welcome to Class!'],
    {
      width: 768,
      height: 256,
      bgColor: '#1f422b',
      textColor: '#eef5ea',
      font: 'bold 34px "Segoe UI", sans-serif',
      borderColor: '#7b502a',
    }
  );
  const blackboard = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 2.1, 0.12),
    new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.8 })
  );
  blackboard.position.set(-1.6, 2.35, -roomD / 2 + 0.26);
  group.add(blackboard);

  // Projector screen to the right of blackboard
  const projScreen = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 2.2, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xf9fafb, roughness: 0.6 })
  );
  projScreen.position.set(4.2, 2.4, -roomD / 2 + 0.28);
  group.add(projScreen);

  // Raised Teacher Dais & Podium
  const dais = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 0.24, 2.8),
    new THREE.MeshStandardMaterial({ color: 0x8e8679, roughness: 0.8 })
  );
  dais.position.set(0, 0.12, -roomD / 2 + 1.8);
  dais.receiveShadow = true;
  group.add(dais);

  const woodTex = createWoodTexture(1, 1);
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x2f353d, roughness: 0.5 });

  const podium = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.15, 0.75), woodMat);
  podium.position.set(-3.2, 0.82, -roomD / 2 + 2.2);
  podium.castShadow = true;
  group.add(podium);
  collisionManager.addObject(podium, 'interior', 'Teacher Podium');

  const teacherDesk = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.8, 1.0), woodMat);
  teacherDesk.position.set(0.6, 0.64, -roomD / 2 + 2.1);
  teacherDesk.castShadow = true;
  group.add(teacherDesk);
  collisionManager.addObject(teacherDesk, 'interior', 'Teacher Desk');

  // 5. Rows of Wooden Student Desks & Benches
  const rowZ = [-4.2, -1.5, 1.2, 3.9];
  const colX = [-4.2, 4.2];

  rowZ.forEach((rz) => {
    colX.forEach((cx) => {
      const unit = new THREE.Group();
      unit.position.set(cx, 0, rz);

      // Desk top + legs
      const deskTop = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.1, 0.75), woodMat);
      deskTop.position.set(0, 0.78, -0.35);
      deskTop.castShadow = true;
      deskTop.receiveShadow = true;

      const deskLegL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.76, 0.65), metalMat);
      deskLegL.position.set(-2.0, 0.38, -0.35);
      const deskLegR = deskLegL.clone();
      deskLegR.position.x = 2.0;

      // Attached bench seat + backrest
      const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.09, 0.5), woodMat);
      benchSeat.position.set(0, 0.45, 0.35);
      benchSeat.castShadow = true;

      const benchBack = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.42, 0.08), woodMat);
      benchBack.position.set(0, 0.7, 0.58);

      const benchLegL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 0.45), metalMat);
      benchLegL.position.set(-2.0, 0.225, 0.35);
      const benchLegR = benchLegL.clone();
      benchLegR.position.x = 2.0;

      unit.add(deskTop, deskLegL, deskLegR, benchSeat, benchBack, benchLegL, benchLegR);
      group.add(unit);
      collisionManager.addObject(unit, 'interior', 'Student Desk & Bench');
    });
  });

  // 6. Ceiling Fans (animated)
  const fans = [];
  const fanCoords = [
    [-4.2, -2.5], [4.2, -2.5],
    [-4.2, 3.0], [4.2, 3.0],
  ];
  const fanMat = new THREE.MeshStandardMaterial({ color: 0xe6e8eb, roughness: 0.4 });
  fanCoords.forEach(([fx, fz]) => {
    const fan = new THREE.Group();
    fan.position.set(fx, roomH - 0.55, fz);

    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.55, 8), fanMat);
    rod.position.y = 0.27;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 12), fanMat);

    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.03, 0.16), fanMat);
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 1.7), fanMat);

    const spinner = new THREE.Group();
    spinner.add(hub, blade1, blade2);
    fan.add(rod, spinner);
    group.add(fan);
    fans.push(spinner);
  });

  // 7. Interior Ceiling Lights
  const lightPositions = [
    [-4.2, 4.1, -4.5], [4.2, 4.1, -4.5],
    [-4.2, 4.1, 3.5], [4.2, 4.1, 3.5],
  ];
  lightPositions.forEach(([lx, ly, lz]) => {
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.06, 0.5),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    panel.position.set(lx, roomH - 0.04, lz);
    group.add(panel);

    const pt = new THREE.PointLight(0xfff9ee, 16, 18, 1.6);
    pt.position.set(lx, ly, lz);
    group.add(pt);
  });

  // 8. Interactive Hinged Exit Door + Academic Smartboard/Projector/AC/Clock/Noticeboard on Back & Side Wall
  addAcademicRoomTech(group, {
    frontWallX: 4.2,
    frontWallY: 2.3,
    frontWallZ: -roomD / 2 + 0.25,
    facingRotY: 0,
    sideWallX: roomW / 2 - 0.25,
    sideWallZ: -2.0,
    sideRotY: -Math.PI / 2,
    roomCenterX: 0,
    roomCenterZ: -2.0,
    ceilY: roomH,
    boardTitle: 'CSE3001 • SOFTWARE ARCHITECTURE',
    boardLines: ['Component Modularity & Patterns', 'Clean Real-Time 3D Simulation'],
  });
  addOfficeChair(group, 0.6, 0.24, -roomD / 2 + 2.95, 0);

  const exitDoor = createHingedDoor({
    width: 2.0,
    height: 2.7,
    wallThick: 0.2,
    style: 'oak',
    swingAngle: 1.4,
    groupId: G,
    worldX: 0,
    worldY: 0,
    worldZ: roomD / 2 - 0.22,
  });
  exitDoor.root.position.set(0, 0, roomD / 2 - 0.22);
  group.add(exitDoor.root);

  const exitSignTex = createSignTexture('EXIT', {
    width: 256,
    height: 96,
    bgColor: '#1b6e35',
    textColor: '#ffffff',
    font: 'bold 48px sans-serif',
  });
  const exitSign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 0.42),
    new THREE.MeshBasicMaterial({ map: exitSignTex })
  );
  exitSign.rotation.y = Math.PI;
  exitSign.position.set(0, 3.05, roomD / 2 - 0.24);
  group.add(exitSign);

  const exitPad = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.3, 24),
    new THREE.MeshBasicMaterial({ color: 0xf5b942, side: THREE.DoubleSide })
  );
  exitPad.rotation.x = -Math.PI / 2;
  exitPad.position.set(0, 0.03, roomD / 2 - 1.4);
  group.add(exitPad);

  const exitTrigger = {
    id: 'classroom-exit',
    position: new THREE.Vector3(0, 0, roomD / 2 - 1.4),
    radius: 2.3,
    label: 'Exit to Campus Plaza',
    action: 'exit-interior',
  };

  return {
    group,
    spawnPoint: new THREE.Vector3(0, 0, roomD / 2 - 3.6),
    spawnYaw: Math.PI, // Facing front blackboard (-Z)
    bounds: { minX: -8.6, maxX: 8.6, minZ: -9.6, maxZ: 9.6 },
    cameraBounds: { minX: -8.3, maxX: 8.3, minY: 0.6, maxY: 4.2, minZ: -9.3, maxZ: 9.3 },
    exitTrigger,
    update(dt) {
      for (let i = 0; i < fans.length; i++) {
        fans[i].rotation.y += dt * 7.5;
      }
    },
  };
}
