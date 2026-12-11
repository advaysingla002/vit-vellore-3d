import * as THREE from 'three';
import { createSignTexture, createFloorTileTexture } from '../core/textures.js';
import { createDoubleDoorGate } from '../core/doors.js';
import { createCharacterHead } from '../core/characterFaces.js';

/**
 * Builds the dedicated VIT Health Centre (Hospital) interior:
 * - Reception & Triage desk with staff, Waiting Area, Pharmacy counter
 * - Doctor's Consultation Cabin with X-ray lightbox & exam bed
 * - 12 Hospital Beds across West & East Wards with IV stands, monitors & privacy dividers
 */
export function buildHospitalInterior(collisionManager) {
  const G = 'hospital';
  const group = new THREE.Group();
  group.name = 'VITHealthCentreInterior';
  group.visible = false;

  const W = 40;
  const D = 30;
  const H = 4.4;

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 });
  const tealMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.65 });
  const deskMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.6 });
  const bedFrameMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4, metalness: 0.3 });
  const mattressMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
  const blanketMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.8 });
  const curtainMat = new THREE.MeshStandardMaterial({ color: 0x99f6e4, roughness: 0.9, transparent: true, opacity: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd69e72, roughness: 0.75 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });

  function addBox(w, h, d, x, y, z, mat, collide = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    group.add(m);
    if (collide) collisionManager.addObject(m, G, 'Hospital');
    return m;
  }

  function addNPC(x, z, yaw, coatColor) {
    const npc = new THREE.Group();
    npc.position.set(x, 0, z);
    npc.rotation.y = yaw;
    const isFemale = coatColor !== 0xffffff;
    const coatMat = new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.65 });
    const legGeo = new THREE.CapsuleGeometry(0.068, 0.56, 6, 10);
    const armGeo = new THREE.CapsuleGeometry(0.048, 0.36, 6, 8);
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.36, 6, 12), coatMat);
    torso.scale.set(isFemale ? 0.92 : 1.04, 1.0, 0.82);
    torso.position.y = 1.06;
    [-0.095, 0.095].forEach((lx) => {
      const leg = new THREE.Mesh(legGeo, pantsMat);
      leg.position.set(lx, 0.42, 0);
      npc.add(leg);
    });
    [-0.22, 0.22].forEach((ax) => {
      const arm = new THREE.Mesh(armGeo, coatMat);
      arm.position.set(ax, 1.0, 0.04);
      npc.add(arm);
    });
    const head = createCharacterHead(isFemale);
    head.position.set(0, 1.54, 0);
    npc.add(torso, head);
    group.add(npc);
  }

  function addHospitalBed(x, z, rotY = 0) {
    const bed = new THREE.Group();
    bed.position.set(x, 0, z);
    bed.rotation.y = rotY;

    // Frame, legs, headboard, mattress, pillow, blanket
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 2.2), bedFrameMat);
    frame.position.set(0, 0.42, 0);
    const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.75, 0.08), bedFrameMat);
    headboard.position.set(0, 0.65, -1.06);
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.18, 2.08), mattressMat);
    mattress.position.set(0, 0.56, 0);
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.19, 1.35), blanketMat);
    blanket.position.set(0, 0.57, 0.35);
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.12, 0.38), mattressMat);
    pillow.position.set(0, 0.7, -0.78);
    bed.add(frame, headboard, mattress, blanket, pillow);

    // 4 legs
    [[-0.5, -0.98], [0.5, -0.98], [-0.5, 0.98], [0.5, 0.98]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.42, 6), metalMat);
      leg.position.set(lx, 0.21, lz);
      bed.add(leg);
    });

    // Bedside cabinet + Heart-rate monitor
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.75, 0.5), deskMat);
    cab.position.set(0.88, 0.38, -0.75);
    const mon = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.28, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x10b981, emissiveIntensity: 0.35 })
    );
    mon.position.set(0.88, 0.92, -0.75);
    bed.add(cab, mon);

    // IV Drip Stand
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.85, 6), metalMat);
    pole.position.set(-0.72, 0.92, -0.8);
    const bag = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.2, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.85 })
    );
    bag.position.set(-0.72, 1.65, -0.8);
    bed.add(pole, bag);

    group.add(bed);
    const col = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 2.3));
    col.visible = false;
    col.position.set(x, 0.6, z);
    group.add(col);
    collisionManager.addObject(col, G, 'Hospital Bed');
  }

  // 1. Floor, Ceiling, Perimeter Walls & Lights
  const tileTex = createFloorTileTexture(16, 12);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(W, D),
    new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.4 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  addBox(W, 0.3, D, 0, H + 0.15, 0, wallMat, false);
  // Ceiling LED panels
  for (let lx = -14; lx <= 14; lx += 7) {
    for (let lz = -10; lz <= 10; lz += 6.5) {
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.08, 0.8),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      led.position.set(lx, H - 0.04, lz);
      group.add(led);
    }
  }

  // Outer Walls (South entrance at x = 0, z = 15)
  addBox(W, H, 0.5, 0, H / 2, -D / 2, wallMat);
  addBox(0.5, H, D, -W / 2, H / 2, 0, wallMat);
  addBox(0.5, H, D, W / 2, H / 2, 0, wallMat);
  addBox(17.2, H, 0.5, -11.4, H / 2, D / 2, wallMat);
  addBox(17.2, H, 0.5, 11.4, H / 2, D / 2, wallMat);
  addBox(5.6, 1.2, 0.5, 0, H - 0.6, D / 2, wallMat);

  // Teal accent stripe along walls
  addBox(W - 0.6, 0.25, 0.08, 0, 1.1, -D / 2 + 0.28, tealMat, false);

  const exitDoor = createDoubleDoorGate({ width: 4.8, height: 3.1, style: 'glass-silver' });
  exitDoor.position.set(0, 0, D / 2 - 0.1);
  group.add(exitDoor);

  // 2. Reception & Triage Desk (Center-South)
  addBox(7.2, 1.1, 1.1, 0, 0.55, 6.5, deskMat);
  addBox(7.2, 0.15, 1.1, 0, 1.12, 6.5, tealMat, false);
  addBox(1.1, 1.1, 2.2, -3.05, 0.55, 5.4, deskMat);
  addBox(1.1, 1.1, 2.2, 3.05, 0.55, 5.4, deskMat);
  [-1.8, 1.2].forEach((mx) => {
    addBox(0.55, 0.4, 0.08, mx, 1.38, 6.3, new THREE.MeshStandardMaterial({ color: 0x0f172a }), false);
  });
  addNPC(-1.2, 5.2, 0, 0xffffff);
  addNPC(1.4, 5.2, 0, 0x0d9488);

  const recSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 0.7),
    new THREE.MeshBasicMaterial({
      map: createSignTexture('RECEPTION & TRIAGE', {
        width: 384, height: 64, bgColor: '#0f766e', textColor: '#ffffff', font: 'bold 28px sans-serif',
      }),
    })
  );
  recSign.position.set(0, 2.8, 6.5);
  group.add(recSign);

  // 3. Waiting Area (South-West)
  for (let row = 0; row < 2; row++) {
    const bz = 8.8 + row * 2.4;
    addBox(5.2, 0.45, 0.65, -12.5, 0.22, bz, tealMat);
    addBox(5.2, 0.45, 0.12, -12.5, 0.62, bz - 0.26, tealMat);
  }
  // Water cooler
  addBox(0.55, 1.05, 0.55, -18.5, 0.52, 11.5, deskMat);
  const jug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 0.45, 10),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75 })
  );
  jug.position.set(-18.5, 1.28, 11.5);
  group.add(jug);

  // 4. Pharmacy / Medicine Counter (South-East)
  addBox(6.0, 1.05, 0.9, 13.5, 0.52, 8.0, deskMat);
  addBox(6.0, 0.12, 0.95, 13.5, 1.08, 8.0, tealMat, false);
  addBox(6.2, 2.4, 0.6, 13.5, 1.2, 13.2, deskMat);
  addNPC(13.5, 9.6, Math.PI, 0xffffff);
  const pharmSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 0.65),
    new THREE.MeshBasicMaterial({
      map: createSignTexture('PHARMACY', {
        width: 256, height: 56, bgColor: '#dc2626', textColor: '#ffffff', font: 'bold 30px sans-serif',
      }),
    })
  );
  pharmSign.position.set(13.5, 2.75, 8.0);
  group.add(pharmSign);

  // 5. Doctor's Consultation Cabin (North-Center) with open 2.4m doorway at x = -1.2..1.2
  addBox(2.8, 3.2, 0.25, -2.6, 1.6, -8.5, wallMat);
  addBox(2.8, 3.2, 0.25, 2.6, 1.6, -8.5, wallMat);
  addBox(2.4, 0.6, 0.25, 0, 2.9, -8.5, wallMat, false);
  // Door frame trim
  addBox(0.12, 2.6, 0.3, -1.2, 1.3, -8.5, woodMat, false);
  addBox(0.12, 2.6, 0.3, 1.2, 1.3, -8.5, woodMat, false);
  addBox(2.52, 0.12, 0.3, 0, 2.6, -8.5, woodMat, false);
  addBox(0.25, 3.2, 6.2, -4.0, 1.6, -11.6, wallMat);
  addBox(0.25, 3.2, 6.2, 4.0, 1.6, -11.6, wallMat);
  addBox(2.2, 0.78, 1.0, -1.5, 0.39, -12.0, woodMat);
  addNPC(-1.5, -13.2, 0, 0xffffff);
  // X-ray Lightbox on back wall
  addBox(1.4, 0.9, 0.08, 0, 2.1, -14.68, new THREE.MeshBasicMaterial({ color: 0xe0f2fe }), false);
  // Examination Bed
  addHospitalBed(2.1, -11.8, 0);

  const docSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 0.6),
    new THREE.MeshBasicMaterial({
      map: createSignTexture("DOCTOR'S CABIN", {
        width: 280, height: 56, bgColor: '#1e3a8a', textColor: '#ffffff', font: 'bold 26px sans-serif',
      }),
    })
  );
  docSign.position.set(0, 2.8, -8.35);
  group.add(docSign);

  // 6. West & East Hospital Wards (12 Beds total!)
  [-15.5, -11.5, -7.5].forEach((bx) => {
    addHospitalBed(bx, -11.5, 0);
    addHospitalBed(bx, -2.5, 0);
  });
  [7.5, 11.5, 15.5].forEach((bx) => {
    addHospitalBed(bx, -11.5, 0);
    addHospitalBed(bx, -2.5, 0);
  });

  // Privacy Curtain Dividers between ward rows
  [-13.5, -9.5, 9.5, 13.5].forEach((cx) => {
    addBox(0.06, 2.1, 2.4, cx, 1.25, -11.5, curtainMat, false);
    addBox(0.06, 2.1, 2.4, cx, 1.25, -2.5, curtainMat, false);
  });

  // Exit Pad
  const exitPad = new THREE.Mesh(
    new THREE.RingGeometry(1.0, 1.35, 24),
    new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide })
  );
  exitPad.rotation.x = -Math.PI / 2;
  exitPad.position.set(0, 0.04, 13.6);
  group.add(exitPad);

  return {
    group,
    spawnPoint: new THREE.Vector3(0, 0, 11.8),
    spawnYaw: Math.PI,
    bounds: { minX: -19.2, maxX: 19.2, minZ: -14.2, maxZ: 14.2 },
    cameraBounds: { minX: -19.5, maxX: 19.5, minZ: -14.5, maxZ: 14.5, minY: 0.6, maxY: 4.1 },
    exitTrigger: {
      id: 'hospital-exit',
      position: new THREE.Vector3(0, 0, 13.6),
      radius: 2.2,
      label: 'Exit VIT Health Centre to Campus',
      action: 'exit-interior',
      exitSide: 'hospital',
    },
    update() {},
  };
}
