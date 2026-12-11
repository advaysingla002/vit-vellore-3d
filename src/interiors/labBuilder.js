import * as THREE from 'three';

const _matCache = {};
function getLabMaterials() {
  if (_matCache.init) return _matCache;
  _matCache.init = true;

  _matCache.darkFrame = new THREE.MeshStandardMaterial({ color: 0x242a33, roughness: 0.45, metalness: 0.55 });
  _matCache.chrome = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.16, metalness: 0.9 });
  _matCache.wood = new THREE.MeshStandardMaterial({ color: 0x8b5a34, roughness: 0.65 });
  _matCache.darkWood = new THREE.MeshStandardMaterial({ color: 0x4e2e1a, roughness: 0.5 });
  _matCache.epoxy = new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.35, metalness: 0.1 });
  _matCache.esdBlue = new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.55 });
  _matCache.chairSeat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.72 });
  _matCache.acWhite = new THREE.MeshStandardMaterial({ color: 0xeff2f6, roughness: 0.38 });
  _matCache.safetyYellow = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.42 });
  _matCache.latheTeal = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.38, metalness: 0.45 });
  _matCache.toolRed = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.35, metalness: 0.4 });
  _matCache.robotOrange = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.32, metalness: 0.35 });
  _matCache.sofaFabric = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.82 });
  _matCache.glass = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.4,
    roughness: 0.08,
    clearcoat: 0.9,
  });
  _matCache.laserGlow = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 1.8,
  });
  _matCache.ledBlue = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.4,
  });
  _matCache.ledGreen = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 1.4,
  });

  // Procedural Canvas Materials
  _matCache.clockMat = new THREE.MeshStandardMaterial({ map: _makeClockTex(), roughness: 0.4 });
  _matCache.noticeMat = new THREE.MeshStandardMaterial({ map: _makeNoticeTex(), roughness: 0.8 });
  _matCache.ideMat = new THREE.MeshStandardMaterial({
    map: _makeIdeTex(),
    emissive: 0x1e293b,
    emissiveIntensity: 0.65,
    roughness: 0.25,
  });
  _matCache.scopeMat = new THREE.MeshStandardMaterial({
    map: _makeScopeTex(),
    emissive: 0x064e3b,
    emissiveIntensity: 0.85,
    roughness: 0.22,
  });
  _matCache.periodicMat = new THREE.MeshStandardMaterial({ map: _makePeriodicTex(), roughness: 0.55 });
  _matCache.tvMat = new THREE.MeshStandardMaterial({
    map: _makeSmartboardTex('VIT CAMPUS TV • ACADEMIC & CULTURAL CHANNEL', [
      'LIVE: INTERNATIONAL SYMPOSIUM IN ANNA AUDITORIUM',
      'CAMPUS NEWS • HACKATHON FINALS IN TT GALLERY',
    ]),
    emissive: 0x1e3a5f,
    emissiveIntensity: 0.5,
  });
  return _matCache;
}

function _makeClockTex() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(64, 64, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 4;
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(64 + Math.sin(a) * 46, 64 - Math.cos(a) * 46);
    ctx.lineTo(64 + Math.sin(a) * 53, 64 - Math.cos(a) * 53);
    ctx.lineWidth = i % 3 === 0 ? 3 : 1.5;
    ctx.stroke();
  }
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.lineTo(64 + 22, 64 - 22);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.lineTo(64 - 8, 64 - 40);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function _makeNoticeTex() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b47a46';
  ctx.fillRect(0, 0, 256, 160);
  const notes = [
    [16, 16, 68, 56, '#fef08a', 'EXAM SCHED'],
    [94, 14, 72, 60, '#e0f2fe', 'SYMPOSIUM'],
    [178, 18, 62, 54, '#dcfce7', 'LAB RULES'],
    [26, 86, 86, 56, '#fee2e2', 'CLUB FEST'],
    [128, 86, 108, 56, '#ffffff', 'TIMETABLE'],
  ];
  notes.forEach(([x, y, w, h, bg, txt]) => {
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText(txt, x + 6, y + 20);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(x + 6, y + 28, w - 14, 3);
    ctx.fillRect(x + 6, y + 36, w - 20, 3);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function _makeIdeTex() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 160);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 44, 160);
  ctx.fillRect(0, 0, 256, 18);
  const cols = ['#38bdf8', '#c084fc', '#4ade80', '#facc15', '#e2e8f0'];
  for (let i = 0; i < 11; i++) {
    ctx.fillStyle = cols[i % cols.length];
    ctx.fillRect(54 + (i % 3) * 14, 26 + i * 11, 45 + ((i * 29) % 110), 4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function _makeScopeTex() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#022c22';
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.25)';
  for (let x = 0; x < 256; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 160);
    ctx.stroke();
  }
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= 256; x += 4) {
    const y = 78 + Math.sin(x * 0.08) * 44;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function _makePeriodicTex() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 144;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 144);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('PERIODIC TABLE OF ELEMENTS', 32, 18);
  const cols = ['#fca5a5', '#fdba74', '#fde047', '#86efac', '#93c5fd', '#d8b4fe'];
  for (let r = 0; r < 7; r++) {
    for (let col = 0; col < 18; col++) {
      if (r === 0 && col > 0 && col < 17) continue;
      if ((r === 1 || r === 2) && col > 1 && col < 12) continue;
      ctx.fillStyle = cols[(col + r) % cols.length];
      ctx.fillRect(10 + col * 13, 28 + r * 14, 11, 12);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function _makeSmartboardTex(title, bullets = []) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(12, 12, 488, 44);
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(title, 24, 40);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '15px sans-serif';
  bullets.forEach((b, i) => ctx.fillText(`• ${b}`, 28, 92 + i * 34));
  // Coordinate chart inset on right
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(350, 220);
  ctx.lineTo(350, 86);
  ctx.lineTo(486, 220);
  ctx.stroke();
  ctx.strokeStyle = '#4ade80';
  ctx.beginPath();
  ctx.moveTo(355, 200);
  ctx.quadraticCurveTo(410, 96, 480, 130);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Adds a sleek classroom/lab Smartboard + Wall Clock + Pinned Noticeboard + Split AC +
 * Ceiling LCD Projector & Screen to a room.
 */
export function addAcademicRoomTech(
  group,
  {
    frontWallX,
    frontWallY,
    frontWallZ,
    facingRotY,
    sideWallX,
    sideWallZ,
    sideRotY,
    roomCenterX,
    roomCenterZ,
    ceilY,
    boardTitle = 'VIT SMART CLASSROOM',
    boardLines = ['Algorithm Complexity', 'System Architecture & Design'],
  }
) {
  const m = getLabMaterials();

  // Interactive Smartboard + Dedicated Retractable White Projector Screen
  const smartTex = _makeSmartboardTex(boardTitle, boardLines);
  const smartFrame = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.32, 0.08), m.darkFrame);
  smartFrame.position.set(frontWallX, frontWallY, frontWallZ);
  smartFrame.rotation.y = facingRotY;
  const smartScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 1.18),
    new THREE.MeshStandardMaterial({ map: smartTex, emissive: 0x0f172a, emissiveIntensity: 0.45 })
  );
  const fwd = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), facingRotY);
  const rightV = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), facingRotY);
  smartScreen.position.copy(smartFrame.position).addScaledVector(fwd, 0.045);
  smartScreen.rotation.y = facingRotY;

  const projCase = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.14, 0.16), m.acWhite);
  projCase.position.set(frontWallX, frontWallY + 0.88, frontWallZ).addScaledVector(rightV, -2.1).addScaledVector(fwd, 0.08);
  projCase.rotation.y = facingRotY;
  const projCloth = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 1.25, 0.03),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 })
  );
  projCloth.position.set(frontWallX, frontWallY + 0.16, frontWallZ).addScaledVector(rightV, -2.1).addScaledVector(fwd, 0.09);
  projCloth.rotation.y = facingRotY;
  group.add(smartFrame, smartScreen, projCase, projCloth);

  // Analog Wall Clock centered above front wall
  const clockCase = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 18), m.darkFrame);
  clockCase.rotation.x = Math.PI / 2;
  clockCase.rotation.z = facingRotY;
  clockCase.position.set(frontWallX, frontWallY + 1.15, frontWallZ);
  const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.22, 18), m.clockMat);
  clockFace.position.copy(clockCase.position).addScaledVector(fwd, 0.036);
  clockFace.rotation.y = facingRotY;
  group.add(clockCase, clockFace);

  // Split Air Conditioner + Pinned Cork Noticeboard on side wall
  if (sideWallX !== undefined) {
    const sFwd = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), sideRotY);
    const ac = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.34, 0.28), m.acWhite);
    ac.position.set(sideWallX, ceilY - 0.65, sideWallZ);
    ac.rotation.y = sideRotY;
    const acVane = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.05, 0.04), m.darkFrame);
    acVane.position.copy(ac.position).addScaledVector(sFwd, 0.14).add(new THREE.Vector3(0, -0.1, 0));
    acVane.rotation.y = sideRotY;

    const nbFrame = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.15, 0.06), m.darkWood);
    nbFrame.position.set(sideWallX, frontWallY - 0.1, sideWallZ);
    nbFrame.rotation.y = sideRotY;
    const nbFace = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 1.02), m.noticeMat);
    nbFace.position.copy(nbFrame.position).addScaledVector(sFwd, 0.035);
    nbFace.rotation.y = sideRotY;

    group.add(ac, acVane, nbFrame, nbFace);
  }

  // Ceiling-Mounted LCD Projector pointed at smartboard
  if (ceilY !== undefined) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 8), m.chrome);
    rod.position.set(roomCenterX, ceilY - 0.21, roomCenterZ);
    const proj = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.34), m.acWhite);
    proj.position.set(roomCenterX, ceilY - 0.46, roomCenterZ);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 10), m.darkFrame);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(roomCenterX, ceilY - 0.46, roomCenterZ);
    lens.rotation.y = facingRotY + Math.PI;
    group.add(rod, proj, lens);
  }
}

/**
 * Adds a contoured individual ergonomic desk chair or workstation stool.
 */
export function addOfficeChair(group, x, y, z, rotY) {
  const m = getLabMaterials();
  const c = new THREE.Group();
  c.position.set(x, y, z);
  c.rotation.y = rotY;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.38, 8), m.chrome);
  stem.position.y = 0.22;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.04, 10), m.darkFrame);
  base.position.y = 0.04;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.07, 0.46), m.chairSeat);
  seat.position.y = 0.44;
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.46, 0.06), m.chairSeat);
  back.position.set(0, 0.72, -0.2);
  c.add(base, stem, seat, back);
  group.add(c);
}

/**
 * Populates a complete specialized VIT Engineering Laboratory interior
 * ('computer' | 'electronics' | 'physics' | 'chemistry' | 'mechanical' | 'research')
 * inside any room bounds (`xMin..xMax, zMin..zMax`).
 */
export function populateLaboratoryRoom(
  group,
  collisionManager,
  { type, xMin, xMax, zMin, zMax, y, doorSide = 'south', floorH = 4.2, G = 'lab' }
) {
  const m = getLabMaterials();
  const cx = (xMin + xMax) / 2;
  const cz = (zMin + zMax) / 2;
  const rw = xMax - xMin;
  const rd = zMax - zMin;
  const backZ = doorSide === 'south' ? zMin + 0.16 : zMax - 0.16;
  const faceYaw = doorSide === 'south' ? 0 : Math.PI;
  const inZ = doorSide === 'south' ? 1 : -1;

  const titles = {
    computer: ['COMPUTER & NETWORKING LAB', ['Python / C++ CUDA Computing', 'Switch Matrix & Server Cluster']],
    electronics: ['ELECTRONICS & VLSI LAB', ['Signal Analysis & Oscilloscopes', 'CMOS Fabrication & Soldering']],
    physics: ['ENGINEERING PHYSICS & OPTICS LAB', ['He-Ne Laser Interferometry', 'Wave Dispersion & Spectroscopy']],
    chemistry: ['APPLIED CHEMISTRY & MATERIAL LAB', ['Titration & pH Analysis', 'Fume Hood Synthesis']],
    mechanical: ['MECHANICAL CAD/CAM WORKSHOP', ['CNC Lathe & Milling Center', 'Hydraulic Strength Testing']],
    research: ['AI, ROBOTICS & 3D RESEARCH LAB', ['6-DOF Kinematics Control', 'Additive Manufacturing & Vision']],
  };
  const [title, bullets] = titles[type] || titles.research;

  addAcademicRoomTech(group, {
    frontWallX: cx,
    frontWallY: y + 2.0,
    frontWallZ: backZ,
    facingRotY: faceYaw,
    sideWallX: xMin + 0.16,
    sideWallZ: cz,
    sideRotY: Math.PI / 2,
    roomCenterX: cx,
    roomCenterZ: cz,
    ceilY: y + floorH - 0.25,
    boardTitle: title,
    boardLines: bullets,
  });

  if (type === 'chemistry') {
    // Periodic Table beside front smartboard + Yellow Emergency Safety Shower
    const pt = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.15), m.periodicMat);
    pt.position.set(cx + 2.8, y + 2.0, backZ + inZ * 0.05);
    pt.rotation.y = faceYaw;
    const showerPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.35, 8), m.safetyYellow);
    showerPole.position.set(xMax - 0.85, y + 1.18, backZ + inZ * 0.8);
    const showerCone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.16, 12), m.safetyYellow);
    showerCone.position.set(xMax - 1.05, y + 2.25, backZ + inZ * 0.8);
    group.add(pt, showerPole, showerCone);

    // Glazed Sliding-Sash Chemical Fume Hood in corner
    const hoodX = xMin + 1.35;
    const hoodZ = backZ + inZ * 1.15;
    const hoodBase = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.95, 0.95), m.acWhite);
    hoodBase.position.set(hoodX, y + 0.48, hoodZ);
    const hoodUpper = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.35, 0.9), m.acWhite);
    hoodUpper.position.set(hoodX, y + 1.65, hoodZ);
    const hoodGlass = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.85, 0.06), m.glass);
    hoodGlass.position.set(hoodX, y + 1.48, hoodZ + inZ * 0.45);
    group.add(hoodBase, hoodUpper, hoodGlass);
    collisionManager.addCenteredBox(hoodX, y + 1.1, hoodZ, 2.0, 2.2, 1.0, G, 'Chemical Fume Hood');

    // Black Epoxy Wet Chemistry Island Benches with Flasks, Beakers & Titration Burettes
    const islandZRows = rd > 12 ? [cz - 2.4, cz + 2.2] : [cz];
    islandZRows.forEach((iz) => {
      const benchW = Math.min(6.4, rw - 3.6);
      const bench = new THREE.Mesh(new THREE.BoxGeometry(benchW, 0.88, 1.25), m.epoxy);
      bench.position.set(cx, y + 0.44, iz);
      const rack = new THREE.Mesh(new THREE.BoxGeometry(benchW - 0.4, 0.48, 0.24), m.darkWood);
      rack.position.set(cx, y + 1.12, iz);
      group.add(bench, rack);
      collisionManager.addCenteredBox(cx, y + 0.5, iz, benchW, 1.0, 1.25, G, 'Chemistry Bench');

      const reagentColors = [0x10b981, 0x3b82f6, 0xf59e0b, 0xf43f5e];
      for (let fx = cx - benchW / 2 + 0.7; fx <= cx + benchW / 2 - 0.7; fx += 1.25) {
        const col = reagentColors[Math.abs(Math.round(fx)) % reagentColors.length];
        const liqMat = new THREE.MeshPhysicalMaterial({ color: col, transparent: true, opacity: 0.72, roughness: 0.1 });
        const flask = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 10), liqMat);
        flask.position.set(fx, y + 1.0, iz + 0.35);
        const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.52, 6), m.chrome);
        stand.position.set(fx + 0.22, y + 1.14, iz - 0.32);
        const faucet = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.22, 6), m.chrome);
        faucet.position.set(fx - 0.25, y + 0.99, iz);
        group.add(flask, stand, faucet);
      }
    });
    return;
  }

  if (type === 'mechanical') {
    // Safety Yellow Floor Markings + Industrial CNC Lathe, Hydraulic Press & Pillar Drill
    const padBorder = new THREE.Mesh(new THREE.BoxGeometry(rw - 1.2, 0.025, rd - 1.2), m.safetyYellow);
    padBorder.position.set(cx, y + 0.014, cz);
    const padInner = new THREE.Mesh(
      new THREE.BoxGeometry(rw - 1.5, 0.028, rd - 1.5),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.75 })
    );
    padInner.position.set(cx, y + 0.015, cz);
    group.add(padBorder, padInner);

    // 2 Heavy CNC Lathe Machines
    [-rw * 0.22, rw * 0.22].forEach((dx) => {
      const lx = cx + dx;
      const lz = cz - 1.4;
      const latheBed = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.95, 1.0), m.latheTeal);
      latheBed.position.set(lx, y + 0.48, lz);
      const headstock = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.72, 0.88), m.latheTeal);
      headstock.position.set(lx - 0.65, y + 1.3, lz);
      const chuck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.3, 12), m.chrome);
      chuck.rotation.z = Math.PI / 2;
      chuck.position.set(lx - 0.16, y + 1.28, lz);
      const shield = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.52, 0.75), m.glass);
      shield.position.set(lx + 0.2, y + 1.22, lz);
      group.add(latheBed, headstock, chuck, shield);
      collisionManager.addCenteredBox(lx, y + 0.75, lz, 2.25, 1.5, 1.05, G, 'CNC Lathe Machine');
    });

    // Rolling Red Tool Chest & Floor-Standing Pillar Drill Press & Hydraulic Press
    const chest = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.05, 0.65), m.toolRed);
    chest.position.set(xMin + 1.1, y + 0.53, cz + 1.4);
    const pressCol = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.85, 10), m.chrome);
    pressCol.position.set(xMax - 1.2, y + 0.93, cz + 1.2);
    const pressHead = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.6), m.latheTeal);
    pressHead.position.set(xMax - 1.2, y + 1.72, cz + 1.1);
    const vice = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.86, 0.8), m.wood);
    vice.position.set(cx, y + 0.43, cz + 2.2);
    group.add(chest, pressCol, pressHead, vice);
    collisionManager.addCenteredBox(cx, y + 0.45, cz + 2.2, 1.85, 0.9, 0.85, G, 'Workshop Bench');
    return;
  }

  if (type === 'physics') {
    // Heavy Optical Isolation Laser Benches + Equi-Prism + He-Ne Red Laser Beam
    const numRows = rd > 11 ? 2 : 1;
    for (let r = 0; r < numRows; r++) {
      const bz = numRows === 2 ? cz - 1.8 + r * 3.6 : cz;
      const optTable = new THREE.Mesh(new THREE.BoxGeometry(Math.min(5.6, rw - 3.2), 0.14, 1.35), m.epoxy);
      optTable.position.set(cx, y + 0.85, bz);
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.8, 1.1), m.darkFrame);
      legL.position.set(cx - 1.8, y + 0.4, bz);
      const legR = legL.clone();
      legR.position.x = cx + 1.8;
      // Red laser housing + laser beam cylinder + glass prism
      const laser = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.18, 0.18), m.darkFrame);
      laser.position.set(cx - 1.9, y + 1.02, bz);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.8, 8), m.laserGlow);
      beam.rotation.z = Math.PI / 2;
      beam.position.set(cx - 0.3, y + 1.02, bz);
      const prism = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.32, 3), m.glass);
      prism.position.set(cx + 1.15, y + 1.08, bz);
      const scope = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.32, 0.36), m.acWhite);
      scope.position.set(cx + 1.8, y + 1.08, bz);
      const scopeScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.18), m.scopeMat);
      scopeScreen.position.set(cx + 1.8, y + 1.1, bz + 0.185);
      group.add(optTable, legL, legR, laser, beam, prism, scope, scopeScreen);
      collisionManager.addCenteredBox(cx, y + 0.5, bz, 5.6, 1.0, 1.35, G, 'Optical Bench');
    }
    return;
  }

  if (type === 'electronics') {
    // ESD Anti-Static Workbenches with Oscilloscopes, Dual DC Power Supplies, Soldering Irons & Storage Racks
    const benchW = Math.min(5.2, rw - 3.2);
    [-1.8, 2.0].forEach((dz) => {
      const bz = cz + dz;
      const top = new THREE.Mesh(new THREE.BoxGeometry(benchW, 0.1, 1.15), m.esdBlue);
      top.position.set(cx, y + 0.78, bz);
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(benchW - 0.3, 0.08, 0.36), m.darkFrame);
      shelf.position.set(cx, y + 1.32, bz - 0.34);
      group.add(top, shelf);
      collisionManager.addCenteredBox(cx, y + 0.5, bz, benchW, 1.0, 1.15, G, 'Electronics Bench');

      for (let ex = cx - benchW / 2 + 0.9; ex <= cx + benchW / 2 - 0.9; ex += 1.65) {
        const osc = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 0.34), m.acWhite);
        osc.position.set(ex - 0.25, y + 1.5, bz - 0.34);
        const oscScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.18), m.scopeMat);
        oscScreen.position.set(ex - 0.3, y + 1.52, bz - 0.165);
        const psu = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.28), m.darkFrame);
        psu.position.set(ex + 0.25, y + 1.46, bz - 0.34);
        const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 0.22), m.ledGreen);
        pcb.position.set(ex, y + 0.84, bz + 0.1);
        addOfficeChair(group, ex, y, bz + 0.76, Math.PI);
        group.add(osc, oscScreen, psu, pcb);
      }
    });
    return;
  }

  if (type === 'research') {
    // AI / Robotics & Material Research Innovation Lab: 6-DOF Robot Arm, 3D Printers, GPU Dual Screens, Microscopes
    // Center Research Collaboration Table
    const rTable = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.08, 1.5), m.wood);
    rTable.position.set(cx - 1.2, y + 0.76, cz + 0.8);
    const rBase = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.72, 0.9), m.darkFrame);
    rBase.position.set(cx - 1.2, y + 0.36, cz + 0.8);
    group.add(rTable, rBase);
    addOfficeChair(group, cx - 2.0, y, cz + 1.8, Math.PI);
    addOfficeChair(group, cx - 0.4, y, cz + 1.8, Math.PI);

    // 6-DOF Articulated Orange Robotic Arm on Pedestal
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.85, 14), m.darkFrame);
    ped.position.set(cx + 2.4, y + 0.43, cz);
    const arm1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.78, 0.22), m.robotOrange);
    arm1.position.set(cx + 2.4, y + 1.22, cz);
    arm1.rotation.z = 0.25;
    const arm2 = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.16, 0.16), m.robotOrange);
    arm2.position.set(cx + 2.0, y + 1.56, cz);
    const claw = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.2, 8), m.chrome);
    claw.position.set(cx + 1.62, y + 1.48, cz);
    group.add(ped, arm1, arm2, claw);
    collisionManager.addCenteredBox(cx + 2.4, y + 0.8, cz, 1.0, 1.6, 1.0, G, 'Research Robot');

    // Dual Enclosed 3D Printers + Optical Microscope Bench
    const pBench = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.8, 0.85), m.darkWood);
    pBench.position.set(cx - 1.5, y + 0.4, backZ + inZ * 1.15);
    group.add(pBench);
    for (const px of [cx - 2.6, cx - 1.4]) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.68, 0.56), m.darkFrame);
      box.position.set(px, y + 1.15, backZ + inZ * 1.15);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.44, 0.45), m.glass);
      glow.position.set(px, y + 1.12, backZ + inZ * 1.15);
      group.add(box, glow);
    }
    const microStand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.42, 8), m.acWhite);
    microStand.position.set(cx - 0.1, y + 1.01, backZ + inZ * 1.15);
    group.add(microStand);
    return;
  }

  // Default / Upgraded 'computer' Lab: Corner Network Rack + Workstations w/ IDE Monitor, Keyboard, Mouse, CPU Tower & Chair
  const rack = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.25, 0.85), m.darkFrame);
  rack.position.set(xMax - 1.05, y + 1.13, backZ + inZ * 1.0);
  group.add(rack);
  for (let ly = 0; ly < 4; ly++) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.04), ly % 2 === 0 ? m.ledBlue : m.ledGreen);
    strip.position.set(xMax - 1.05, y + 0.7 + ly * 0.42, backZ + inZ * 1.44);
    group.add(strip);
  }
  collisionManager.addCenteredBox(xMax - 1.05, y + 1.1, backZ + inZ * 1.0, 1.0, 2.25, 0.9, G, 'Server Rack');

  const rows = Math.min(4, Math.max(2, Math.floor((rd - 3.6) / 3.0)));
  const cols = Math.min(5, Math.max(2, Math.floor((rw - 2.6) / 3.2)));
  const spacingX = (rw - 3.2) / Math.max(1, cols - 1);
  for (let r = 0; r < rows; r++) {
    const pz = zMin + 2.6 + r * 3.0;
    for (let c = 0; c < cols; c++) {
      const px = xMin + 1.6 + c * spacingX;
      const desk = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.72, 0.62), m.wood);
      desk.position.set(px, y + 0.36, pz);
      const monFrame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.38, 0.04), m.darkFrame);
      monFrame.position.set(px, y + 0.94, pz - 0.14);
      const monScr = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.32), m.ideMat);
      monScr.position.set(px, y + 0.94, pz - 0.115);
      const kb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.14), m.darkFrame);
      kb.position.set(px - 0.06, y + 0.73, pz + 0.08);
      const mouse = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.025, 0.1), m.darkFrame);
      mouse.position.set(px + 0.26, y + 0.73, pz + 0.08);
      const cpu = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.45, 0.44), m.darkFrame);
      cpu.position.set(px + 0.42, y + 0.23, pz);
      addOfficeChair(group, px, y, pz + 0.56, Math.PI);
      group.add(desk, monFrame, monScr, kb, mouse, cpu);
    }
  }
}

/**
 * Adds a shared stainless-steel & blue carboy water dispenser onto hostel/academic corridors.
 */
export function addCorridorWaterDispenser(group, collisionManager, x, y, z, G) {
  const m = getLabMaterials();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.98, 0.44), m.acWhite);
  body.position.set(x, y + 0.49, z);
  const bottle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.17, 0.48, 12),
    new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65, roughness: 0.08 })
  );
  bottle.position.set(x, y + 1.22, z);
  const taps = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.08), m.chrome);
  taps.position.set(x, y + 0.72, z + 0.24);
  group.add(body, bottle, taps);
  collisionManager.addCenteredBox(x, y + 0.6, z, 0.5, 1.4, 0.5, G, 'Water Dispenser');
}

/**
 * Adds a Hostel TV & Recreation Lounge (Large Flatscreen TV + L-Sofa + Coffee Table + Table Tennis / Foosball).
 */
export function addHostelTVAndRecLounge(group, collisionManager, x, y, z, G) {
  const m = getLabMaterials();
  // TV Cabinet + Flatscreen Display
  const stand = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.55, 0.55), m.darkWood);
  stand.position.set(x, y + 0.28, z - 2.6);
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.45, 0.08), m.darkFrame);
  bezel.position.set(x, y + 1.45, z - 2.75);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.44, 1.32), m.tvMat);
  scr.position.set(x, y + 1.45, z - 2.7);
  group.add(stand, bezel, scr);

  // Sofa & Coffee Table
  const sofa = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.68, 0.95), m.sofaFabric);
  sofa.position.set(x, y + 0.34, z + 0.5);
  const table = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.42, 0.8), m.wood);
  table.position.set(x, y + 0.21, z - 0.95);
  group.add(sofa, table);
  collisionManager.addCenteredBox(x, y + 0.4, z + 0.5, 3.4, 0.8, 1.0, G, 'TV Lounge Sofa');

  // Foosball / Ping-Pong Recreation Table beside Lounge
  const recTop = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 1.35), m.esdBlue);
  recTop.position.set(x + 4.4, y + 0.76, z - 0.5);
  const net = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 1.35), m.acWhite);
  net.position.set(x + 4.4, y + 0.88, z - 0.5);
  const leg = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.72, 0.95), m.darkFrame);
  leg.position.set(x + 4.4, y + 0.36, z - 0.5);
  group.add(recTop, net, leg);
  collisionManager.addCenteredBox(x + 4.4, y + 0.45, z - 0.5, 2.45, 0.9, 1.4, G, 'Recreation Table');
}

/**
 * Adds a wall-mounted electric hand dryer + exhaust vent + floor drainage grate inside any washroom.
 */
export function addWashroomPolish(group, x, y, z, rotY, drainX, drainZ) {
  const m = getLabMaterials();
  const dryer = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.18), m.acWhite);
  dryer.position.set(x, y + 1.25, z);
  dryer.rotation.y = rotY;
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 8), m.chrome);
  nozzle.position.set(x, y + 1.06, z);
  const drain = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.015, 0.26), m.chrome);
  drain.position.set(drainX, y + 0.022, drainZ);
  const exhaust = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.06), m.darkFrame);
  exhaust.position.set(x, y + 2.85, z);
  exhaust.rotation.y = rotY;
  group.add(dryer, nozzle, drain, exhaust);
}

/**
 * Adds framed glazed daylight windows on interior building perimeter walls.
 */
export function addInteriorWindow(group, x, y, z, rotY = 0, w = 2.6, h = 1.65) {
  const m = getLabMaterials();
  const winGroup = new THREE.Group();
  winGroup.position.set(x, y, z);
  winGroup.rotation.y = rotY;
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m.glass);
  glass.position.z = 0.02;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, h + 0.16, 0.06), m.darkFrame);
  const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.06, h, 0.08), m.darkFrame);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.08, 0.2), m.acWhite);
  sill.position.set(0, -h / 2 - 0.04, 0.05);
  winGroup.add(frame, glass, mullion, sill);
  group.add(winGroup);
}

/**
 * Adds a spinning ceiling fan returning the rotor spinner group for dt rotation.
 */
export function addSpinningCeilingFan(group, x, y, z, radius = 0.65) {
  const m = getLabMaterials();
  const fan = new THREE.Group();
  fan.position.set(x, y, z);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 8), m.chrome);
  rod.position.y = 0.21;
  const spinner = new THREE.Group();
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 10), m.acWhite);
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(radius * 2, 0.025, 0.12), m.acWhite);
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.025, radius * 2), m.acWhite);
  spinner.add(hub, b1, b2);
  fan.add(rod, spinner);
  group.add(fan);
  return spinner;
}

/**
 * Adds individual contoured student desks with separate chairs (replacing solid plank benches)
 * in 'standard', 'tiered', or 'seminar' collaborative layout.
 */
export function addIndividualDeskRow(group, collisionManager, cx, y, cz, rotY = 0, seats = 3, G = 'interior') {
  const m = getLabMaterials();
  const row = new THREE.Group();
  row.position.set(cx, y, cz);
  row.rotation.y = rotY;

  const span = seats * 0.92;
  const top = new THREE.Mesh(new THREE.BoxGeometry(span, 0.07, 0.58), m.wood);
  top.position.set(0, 0.74, -0.22);
  const modesty = new THREE.Mesh(new THREE.BoxGeometry(span - 0.1, 0.34, 0.04), m.darkFrame);
  modesty.position.set(0, 0.55, -0.48);
  const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.48), m.darkFrame);
  lLeg.position.set(-span / 2 + 0.08, 0.36, -0.22);
  const rLeg = lLeg.clone();
  rLeg.position.x = span / 2 - 0.08;
  row.add(top, modesty, lLeg, rLeg);

  for (let i = 0; i < seats; i++) {
    const sx = -span / 2 + 0.46 + i * 0.92;
    addOfficeChair(row, sx, 0, 0.34, Math.PI);
  }
  group.add(row);
  const worldSpan = rotY % Math.PI === 0 ? [span, 0.95] : [0.95, span];
  collisionManager.addCenteredBox(cx, y + 0.45, cz, worldSpan[0], 0.9, worldSpan[1], G, 'Classroom Desk Row');
}

/**
 * Adds commercial Hostel Mess Kitchen equipment (Double-Door Stainless Fridge, Industrial Stove Hood & Dish Wash Station).
 */
export function addMessKitchenStation(group, collisionManager, x, y, z, rotY, G) {
  const m = getLabMaterials();
  const k = new THREE.Group();
  k.position.set(x, y, z);
  k.rotation.y = rotY;

  const fridge = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.2, 0.85), m.chrome);
  fridge.position.set(-2.6, 1.1, 0);
  const stove = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.85, 0.95), m.chrome);
  stove.position.set(0, 0.43, 0);
  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, 1.05), m.chrome);
  hood.position.set(0, 2.35, 0);
  const sinkBench = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.85, 0.85), m.chrome);
  sinkBench.position.set(2.4, 0.43, 0);
  const trayStack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.5), m.chrome);
  trayStack.position.set(-1.5, 1.08, 0);
  k.add(fridge, stove, hood, sinkBench, trayStack);
  group.add(k);
  collisionManager.addCenteredBox(x, y + 1.0, z, 6.4, 2.2, 1.1, G, 'Mess Kitchen Station');
}
