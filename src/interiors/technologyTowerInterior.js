import * as THREE from 'three';
import { buildStairFlightWithRailings } from '../core/stairs.js';
import { createFloorTileTexture, createMarbleFloorTexture, createSignTexture, createWoodTexture } from '../core/textures.js';
import { createDoubleDoorGate, createHingedDoor } from '../core/doors.js';
import { createCharacterHead } from '../core/characterFaces.js';
import { createMaleSecurityGuard } from '../core/securityGuards.js';
import {
  addAcademicRoomTech,
  addInteriorWindow,
  addOfficeChair,
  addSpinningCeilingFan,
  addWashroomPolish,
  populateLaboratoryRoom,
} from './labBuilder.js';

const FLOOR_HEIGHT = 4.2;
const NUM_FLOORS = 8;

const MOTIVATIONAL_QUOTES = [
  ['"Dream is not that which you see while sleeping,', 'it is something that does not let you sleep."', '— Dr. A.P.J. Abdul Kalam'],
  ['"Arise, awake, and stop not', 'until the goal is reached."', '— Swami Vivekananda'],
  ['"Innovation distinguishes between', 'a leader and a follower."', '— Steve Jobs'],
  ['"First, solve the problem.', 'Then, write the code."', '— John Johnson'],
  ['"Engineering is the art of directing', 'the great sources of power in nature."', '— Thomas Tredgold'],
  ['"Somewhere, something incredible', 'is waiting to be known."', '— Carl Sagan'],
  ['"Excellence is never an accident. It is the', 'result of high intention and sincere effort."', '— Aristotle'],
  ['"Discipline is the bridge between', 'goals and accomplishment."', '— Jim Rohn'],
  ['"Learning never exhausts the mind;', 'curiosity builds the future."', '— Leonardo da Vinci'],
  ['"Success is the sum of small efforts,', 'repeated day in and day out."', '— Robert Collier'],
];

const CHALKBOARD_THEMES = [
  {
    header: 'CSE3001 • DATA STRUCTURES & ALGORITHMS',
    lines: [
      'T(n) = 2T(n/2) + O(n)   =>   O(n log n)',
      'Dijkstra: dist[v] = min(dist[v], dist[u] + w(u,v))',
      'AVL Balance Factor = h(Left) - h(Right)  ∈ {-1, 0, 1}',
    ],
  },
  {
    header: 'MAT2001 • APPLIED CALCULUS & TRANSFORMS',
    lines: [
      'L{f\'(t)} = s·F(s) - f(0)      |   ∇·E = ρ / ε₀',
      '∫₀^∞ e^(-st) f(t) dt = F(s)   |   A·v = λ·v',
      'Fourier: f(x) = a₀/2 + Σ (aₙcos nx + bₙsin nx)',
    ],
  },
  {
    header: 'ECE2003 • DIGITAL LOGIC & VLSI DESIGN',
    lines: [
      'Q(t+1) = J·Q\' + K\'·Q       CMOS: P = α·C·V²·f',
      'Y = (A·B + C·D)\'   |   Setup Margin: T_clk ≥ T_cq + T_su',
      'Moore FSM: NextState = δ(State, Input)',
    ],
  },
  {
    header: 'PHY1701 • ENGINEERING QUANTUM & OPTICS',
    lines: [
      'iℏ ∂ψ/∂t = (-ℏ²/2m ∇² + V)ψ',
      'λ = h / p     |     n₁ sin θ₁ = n₂ sin θ₂',
      'Δx · Δp ≥ ℏ / 2',
    ],
  },
];

function createQuotePosterTexture([line1, line2, author], accentHex = '#1e3a5f') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');

  // Cream archival mat board
  ctx.fillStyle = '#f6f1e6';
  ctx.fillRect(0, 0, 512, 320);

  // Inner poster card
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(24, 22, 464, 276);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(30, 28, 452, 264);
  ctx.strokeStyle = '#d4a442';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(38, 36, 436, 248);

  // Subtle decorative header bar
  ctx.fillStyle = accentHex;
  ctx.fillRect(196, 56, 120, 4);

  // Typographic quotation mark
  ctx.fillStyle = '#d4a442';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('“', 256, 102);

  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText(line1, 256, 146);
  ctx.fillText(line2, 256, 178);

  ctx.fillStyle = '#b45309';
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillText(author, 256, 228);

  ctx.fillStyle = '#64748b';
  ctx.font = '600 11px sans-serif';
  ctx.fillText('VIT VELLORE • TECHNOLOGY TOWER', 256, 264);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createChalkboardTexture(theme) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#163822';
  ctx.fillRect(0, 0, 768, 256);

  // Subtle chalk dust smudge
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(180,225,190,0.025)';
    ctx.fillRect((i * 53) % 740, (i * 37) % 230, 32, 16);
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, 752, 240);

  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(theme.header, 28, 44);

  ctx.fillStyle = 'rgba(241, 245, 249, 0.9)';
  ctx.font = '18px monospace';
  theme.lines.forEach((ln, idx) => {
    ctx.fillText(ln, 32, 92 + idx * 44);
  });

  // Small graph / diagram sketch on right
  ctx.strokeStyle = '#93c5fd';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(615, 200);
  ctx.lineTo(615, 110);
  ctx.lineTo(735, 200);
  ctx.stroke();
  ctx.beginPath();
  ctx.strokeStyle = '#fca5a5';
  ctx.moveTo(615, 190);
  ctx.quadraticCurveTo(670, 115, 725, 140);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Builds the 8-Floor VIT Technology Tower (TT) interior (112m x 50m):
 * - Spawns cleanly into the Floor 1 Main Hallway & Grand Entrance Foyer (NOT inside a classroom!)
 * - Framed 3D motivational quote posters on walls across every hallway and classroom
 * - Detailed realistic Boys & Girls Washrooms (granite vanities, recessed sinks, chrome faucets,
 *   reflective mirrors, soap dispensers, toilet stalls with ceramic WCs, urinals, signage)
 *   at BOTH ends of every floor's hallway (Floors 1 to 8)
 * - Realistic adult-proportioned instanced seated students & articulated professors
 * - Floor 7: 5 Computer Labs | Floor 8: 2 Gallery Auditoriums | Working 8-floor Lift & Staircases
 */
export function buildTechnologyTowerInterior(collisionManager) {
  const group = new THREE.Group();
  group.name = 'TechnologyTowerInterior';
  group.visible = false;

  const G = 'technologyTower';
  const W = 112;
  const D = 50;
  const totalH = NUM_FLOORS * FLOOR_HEIGHT;

  const floorMat = new THREE.MeshStandardMaterial({ map: createFloorTileTexture(24, 12), color: 0xe6dfd3, roughness: 0.42 });
  const foyerMarbleMat = new THREE.MeshStandardMaterial({ map: createMarbleFloorTexture(6, 5), color: 0xe6dfd6, roughness: 0.24, metalness: 0.08 });
  const washFloorMat = new THREE.MeshStandardMaterial({ map: createFloorTileTexture(8, 6), color: 0xdbe4ea, roughness: 0.34 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xeae3d3, roughness: 0.78 });
  const dadoMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.58 });
  const washTileMat = new THREE.MeshStandardMaterial({ color: 0xcfe8e5, roughness: 0.28 });
  const woodMat = new THREE.MeshStandardMaterial({ map: createWoodTexture(1, 1), roughness: 0.65 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x4e2c18, roughness: 0.45 });
  const doorOakMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.56 });
  const graniteMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.38, metalness: 0.15 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a442, roughness: 0.28, metalness: 0.75 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.14, metalness: 0.92 });
  const porcelainMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.2, metalness: 0.05 });
  const stallMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45 });
  const mirrorMat = new THREE.MeshStandardMaterial({ color: 0xcbe6f7, roughness: 0.04, metalness: 0.95, envMapIntensity: 2.2 });
  const chairMat = new THREE.MeshStandardMaterial({ color: 0xe2d9c3, roughness: 0.62 });
  const monitorMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x38bdf8, emissiveIntensity: 0.35 });
  const pcBodyMat = new THREE.MeshStandardMaterial({ color: 0x2a323e, roughness: 0.48 });
  const ledPanelMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff8eb, emissiveIntensity: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2d6a36, roughness: 0.8 });
  const potMat = new THREE.MeshStandardMaterial({ color: 0x9a5434, roughness: 0.75 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const profCoatMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f6, roughness: 0.62 });
  const profShirtMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.7 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe2ae88, roughness: 0.55 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5 });

  // Shared pre-cached canvas textures
  const quoteTextures = MOTIVATIONAL_QUOTES.map((q, idx) =>
    createQuotePosterTexture(q, idx % 2 === 0 ? '#1e3a5f' : '#7c2d12')
  );
  const quoteMaterials = quoteTextures.map((t) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 }));
  const chalkboardMats = CHALKBOARD_THEMES.map(
    (t) => new THREE.MeshStandardMaterial({ map: createChalkboardTexture(t), roughness: 0.82 })
  );
  const boysSignMat = new THREE.MeshBasicMaterial({
    map: createSignTexture(['BOYS WASHROOM', 'MEN  ♂'], { width: 256, height: 80, bgColor: '#1e3a8a', textColor: '#f8fafc', font: 'bold 20px sans-serif' }),
  });
  const girlsSignMat = new THREE.MeshBasicMaterial({
    map: createSignTexture(['GIRLS WASHROOM', 'WOMEN  ♀'], { width: 256, height: 80, bgColor: '#9d174d', textColor: '#fdf2f8', font: 'bold 20px sans-serif' }),
  });

  // Shared Geometries
  const benchTopGeo = new THREE.BoxGeometry(2.4, 0.08, 0.54);
  const benchLegGeo = new THREE.BoxGeometry(2.15, 0.58, 0.08);
  const benchBackGeo = new THREE.BoxGeometry(2.38, 0.24, 0.06);
  const monGeo = new THREE.BoxGeometry(0.56, 0.36, 0.05);
  const deskPcGeo = new THREE.BoxGeometry(1.1, 0.72, 0.58);
  const ledGeo = new THREE.BoxGeometry(1.8, 0.06, 0.55);

  const seatedStudentPlacements = [];
  const fanSpinners = [];

  function addWall(w, h, d, x, y, z, mat = wallMat, collide = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    group.add(m);
    if (collide) collisionManager.addObject(m, G, 'TT Interior');
    return m;
  }

  function addSlab(xMin, xMax, zMin, zMax, y, mat = floorMat) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(xMax - xMin, 0.24, zMax - zMin), mat);
    m.position.set((xMin + xMax) / 2, y - 0.12, (zMin + zMax) / 2);
    m.receiveShadow = true;
    group.add(m);
    collisionManager.addFloor(xMin, xMax, zMin, zMax, y, G);
  }

  function addFramedQuote(x, y, z, rotY, qIndex) {
    const frameGroup = new THREE.Group();
    frameGroup.position.set(x, y, z);
    frameGroup.rotation.y = rotY;

    // 3D Walnut outer molding border + backing + printed quote canvas
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.06, 0.045), darkWoodMat);
    const canvas = new THREE.Mesh(
      new THREE.PlaneGeometry(1.48, 0.92),
      quoteMaterials[qIndex % quoteMaterials.length]
    );
    canvas.position.z = 0.026;
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.065, 0.065), darkWoodMat);
    topRail.position.y = 0.51;
    const botRail = topRail.clone();
    botRail.position.y = -0.51;
    const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.065, 1.08, 0.065), darkWoodMat);
    leftRail.position.x = -0.8;
    const rightRail = leftRail.clone();
    rightRail.position.x = 0.8;

    frameGroup.add(back, canvas, topRail, botRail, leftRail, rightRail);
    group.add(frameGroup);
  }

  function addPottedPlant(x, y, z) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.48, 10), potMat);
    pot.position.set(x, y + 0.24, z);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.7, 6), darkWoodMat);
    stem.position.set(x, y + 0.72, z);
    group.add(pot, stem);
    [
      [0, 1.25, 0, 0.42],
      [0.2, 1.05, 0.14, 0.28],
      [-0.18, 1.08, -0.15, 0.28],
    ].forEach(([ox, oy, oz, rad]) => {
      const f = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 1), leafMat);
      f.position.set(x + ox, y + oy, z + oz);
      group.add(f);
    });
  }

  function addProfessor(x, y, z, yaw, profVariant = 0) {
    const p = new THREE.Group();
    p.position.set(x, y, z);
    p.rotation.y = yaw;

    // Realistic 1.74m human proportions: shoes, trousers, collared shirt + open labcoat/blazer, arms & head
    [-0.095, 0.095].forEach((lx) => {
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, 0.23), shoeMat);
      shoe.position.set(lx, 0.038, 0.03);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.8, 10), pantsMat);
      leg.position.set(lx, 0.44, 0);
      p.add(shoe, leg);
    });
    const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.145, 0.14, 10), pantsMat);
    pelvis.scale.set(1.12, 1, 0.78);
    pelvis.position.y = 0.88;

    const coatMat = profVariant % 2 === 0 ? profCoatMat : graniteMat;
    const jacket = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.158, 0.48, 12), coatMat);
    jacket.scale.set(1.16, 1, 0.78);
    jacket.position.y = 1.18;

    const shirtPanel = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.44, 0.04), profShirtMat);
    shirtPanel.position.set(0, 1.19, 0.115);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.1, 8), skinMat);
    neck.position.y = 1.46;

    // Articulated upper + forearm sleeves (left hanging beside lectern, right raised holding chalk)
    const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.04, 0.48, 8), coatMat);
    lArm.position.set(-0.23, 1.16, 0.02);
    lArm.rotation.z = 0.08;
    const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), skinMat);
    lHand.position.set(-0.245, 0.9, 0.02);

    const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.28, 8), coatMat);
    rUpper.position.set(0.24, 1.24, 0.08);
    rUpper.rotation.set(-0.45, 0, -0.14);
    const rFore = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.034, 0.25, 8), coatMat);
    rFore.position.set(0.26, 1.28, 0.25);
    rFore.rotation.set(1.15, 0, 0);
    const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), skinMat);
    rHand.position.set(0.26, 1.33, 0.36);

    const head = createCharacterHead(false, 0xe2ae88, { hairStyle: 'short-parted', glasses: true });
    head.position.y = 1.59;
    head.scale.setScalar(0.92);

    p.add(pelvis, jacket, shirtPanel, neck, lArm, lHand, rUpper, rFore, rHand, head);
    group.add(p);
  }

  function addSeatedStudent(x, y, z, yaw, seatBaseY = 0) {
    seatedStudentPlacements.push({
      x,
      y: y + seatBaseY,
      z,
      yaw,
      idx: seatedStudentPlacements.length,
    });
  }

  function buildWashroomWing(gender, xMin, xMax, zMin, zMax, y, doorSide) {
    const isBoys = gender === 'boys';
    const cx = (xMin + xMax) / 2;
    const cz = (zMin + zMax) / 2;
    const rw = xMax - xMin;
    const rd = zMax - zMin;
    const wh = FLOOR_HEIGHT - 0.24;

    // Fresh non-slip tiled washroom floor
    const wFloor = new THREE.Mesh(new THREE.PlaneGeometry(rw - 0.2, rd - 0.2), washFloorMat);
    wFloor.rotation.x = -Math.PI / 2;
    wFloor.position.set(cx, y + 0.014, cz);
    wFloor.receiveShadow = true;
    group.add(wFloor);

    // 3 solid tiled perimeter walls (back + north + south) with teal ceramic wainscot trim
    const backX = doorSide === 'east' ? xMin : xMax;
    const frontX = doorSide === 'east' ? xMax : xMin;
    const inDir = doorSide === 'east' ? 1 : -1;

    addWall(0.22, wh, rd, backX, y + wh / 2, cz, wallMat);
    addWall(rw, wh, 0.22, cx, y + wh / 2, zMin, wallMat);
    addWall(rw, wh, 0.22, cx, y + wh / 2, zMax, wallMat);

    // Ceramic wainscot tile panels along interior walls
    addWall(0.06, 1.35, rd - 0.3, backX + inDir * 0.13, y + 0.68, cz, washTileMat, false);
    addWall(rw - 0.3, 1.35, 0.06, cx, y + 0.68, zMin + 0.13, washTileMat, false);
    addWall(rw - 0.3, 1.35, 0.06, cx, y + 0.68, zMax - 0.13, washTileMat, false);

    // Hallway front wall with centered 2.4m wide doorway opening
    const sideZ = (rd - 2.4) / 2;
    addWall(0.22, wh, sideZ, frontX, y + wh / 2, zMin + sideZ / 2, wallMat);
    addWall(0.22, wh, sideZ, frontX, y + wh / 2, zMax - sideZ / 2, wallMat);
    addWall(0.22, wh - 2.5, 2.4, frontX, y + 2.5 + (wh - 2.5) / 2, cz, wallMat);

    // Wood door frame + illuminated BOYS/GIRLS sign facing hallway
    addWall(0.28, 2.5, 0.09, frontX, y + 1.25, cz - 1.2, darkWoodMat, false);
    addWall(0.28, 2.5, 0.09, frontX, y + 1.25, cz + 1.2, darkWoodMat, false);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 0.56),
      isBoys ? boysSignMat : girlsSignMat
    );
    sign.position.set(frontX + (doorSide === 'east' ? 0.14 : -0.14), y + 2.85, cz);
    sign.rotation.y = doorSide === 'east' ? Math.PI / 2 : -Math.PI / 2;
    group.add(sign);

    // Interior privacy baffle screen just inside door
    const baffleX = frontX + inDir * 1.45;
    addWall(0.14, 2.25, 2.3, baffleX, y + 1.12, cz + (isBoys ? -0.45 : 0.45), stallMat, true);

    // Granite Vanity Counter + 3 Ceramic Washbasins + Chrome Faucets + Wall Vanity Mirror + LED Strip
    const mirrorWallZ = isBoys ? zMax - 0.55 : zMin + 0.55;
    const sinkZDir = isBoys ? -1 : 1; // points outward from wall into washroom
    const vanityLen = 5.0;
    const vanityX = backX + inDir * 3.1;
    addBoxWash(vanityLen, 0.12, 0.78, vanityX, y + 0.82, mirrorWallZ, graniteMat, true);
    addBoxWash(vanityLen - 0.15, 0.76, 0.7, vanityX, y + 0.38, mirrorWallZ, stallMat, false);

    // Large beveled reflective vanity mirror mounted flush on the washroom wall + LED light strip
    const mirrorFrame = new THREE.Mesh(new THREE.BoxGeometry(vanityLen - 0.1, 1.22, 0.04), chromeMat);
    mirrorFrame.position.set(vanityX, y + 1.62, mirrorWallZ - sinkZDir * 0.40);
    const mirror = new THREE.Mesh(new THREE.PlaneGeometry(vanityLen - 0.2, 1.15), mirrorMat);
    mirror.position.set(vanityX, y + 1.62, mirrorWallZ - sinkZDir * 0.375);
    if (sinkZDir < 0) mirror.rotation.y = Math.PI;
    const ledBar = new THREE.Mesh(new THREE.BoxGeometry(vanityLen - 0.3, 0.08, 0.14), ledPanelMat);
    ledBar.position.set(vanityX, y + 2.3, mirrorWallZ - sinkZDir * 0.32);
    group.add(mirrorFrame, mirror, ledBar);

    for (let s = -1; s <= 1; s++) {
      const sx = vanityX + s * 1.5;
      // Recessed ceramic sink rim & inner bowl
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.08, 14), porcelainMat);
      rim.position.set(sx, y + 0.89, mirrorWallZ);
      const drain = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.02, 12), graniteMat);
      drain.position.set(sx, y + 0.925, mirrorWallZ);
      // Arched gooseneck chrome faucet + lever + soap dispenser along back edge of counter
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.16, 8), chromeMat);
      stem.position.set(sx, y + 0.96, mirrorWallZ - sinkZDir * 0.24);
      const neck = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.016, 6, 10, Math.PI), chromeMat);
      neck.position.set(sx, y + 1.04, mirrorWallZ - sinkZDir * 0.18);
      neck.rotation.y = Math.PI / 2;
      const soap = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.14, 8), chromeMat);
      soap.position.set(sx + 0.32, y + 0.95, mirrorWallZ - sinkZDir * 0.2);
      group.add(rim, drain, stem, neck, soap);
    }

    // 3 Private Cubicle Stalls with Ceramic Western Commodes (along back-most corner / opposite wall)
    const stallWallZ = isBoys ? zMin + 0.95 : zMax - 0.95;
    const stallFaceDir = isBoys ? 1 : -1;
    for (let k = 0; k < 3; k++) {
      const kx = backX + inDir * (1.2 + k * 1.75);
      // Partition dividers raised cleanly off floor
      addWall(0.06, 1.72, 1.58, kx - 0.85, y + 1.02, stallWallZ, stallMat, true);
      if (k === 2) addWall(0.06, 1.72, 1.58, kx + 0.85, y + 1.02, stallWallZ, stallMat, true);
      // Half-open cubicle door & chrome latch
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.66, 0.05), stallMat);
      door.position.set(kx - 0.12, y + 1.0, stallWallZ + stallFaceDir * 0.78);
      door.rotation.y = k === 1 ? stallFaceDir * 0.48 : 0;
      const latch = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.07), chromeMat);
      latch.position.set(kx + 0.45, y + 1.05, stallWallZ + stallFaceDir * 0.79);
      group.add(door, latch);

      // Sculpted Ceramic Toilet (pedestal + bowl + tank + flush button)
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.38, 12), porcelainMat);
      bowl.position.set(kx, y + 0.2, stallWallZ + stallFaceDir * 0.16);
      const seatRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.036, 6, 14), chairMat);
      seatRing.rotation.x = Math.PI / 2;
      seatRing.position.set(kx, y + 0.4, stallWallZ + stallFaceDir * 0.16);
      const tank = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.38, 0.18), porcelainMat);
      tank.position.set(kx, y + 0.62, stallWallZ - stallFaceDir * 0.12);
      const flushBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 8), chromeMat);
      flushBtn.position.set(kx, y + 0.82, stallWallZ - stallFaceDir * 0.12);
      group.add(bowl, seatRing, tank, flushBtn);
    }

    if (isBoys) {
      // 3 Ceramic Urinals + Privacy Screens on back wall
      for (let u = 0; u < 3; u++) {
        const uz = cz - 1.2 + u * 1.2;
        const ux = backX + inDir * 0.3;
        const uri = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.13, 0.56, 12), porcelainMat);
        uri.position.set(ux, y + 0.92, uz);
        const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 8), chromeMat);
        valve.position.set(ux - inDir * 0.04, y + 1.28, uz);
        const div = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.92, 0.05), stallMat);
        div.position.set(ux + inDir * 0.06, y + 0.96, uz + 0.6);
        group.add(uri, valve, div);
      }
    } else {
      // Girls Washroom full-length mirror + hand dryer beside vanity
      const fullMirror = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.75), mirrorMat);
      fullMirror.position.set(backX + inDir * 0.18, y + 1.15, cz);
      fullMirror.rotation.y = doorSide === 'east' ? Math.PI / 2 : -Math.PI / 2;
      const dryer = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.18), porcelainMat);
      dryer.position.set(vanityX + 3.0, y + 1.25, mirrorWallZ - sinkZDir * 0.32);
      group.add(fullMirror, dryer);
    }

    // Washroom ceiling lighting panel, local light + hand dryer, floor drain & exhaust vent
    const washLight = new THREE.PointLight(0xf8fafc, 12, 16, 1.4);
    washLight.position.set(cx, y + FLOOR_HEIGHT - 0.55, cz);
    group.add(washLight);
    const panel = new THREE.Mesh(ledGeo, ledPanelMat);
    panel.position.set(cx, y + FLOOR_HEIGHT - 0.18, cz);
    group.add(panel);
    addWashroomPolish(
      group,
      frontX + inDir * 0.25,
      y,
      cz + (isBoys ? -2.0 : 2.0),
      doorSide === 'east' ? -Math.PI / 2 : Math.PI / 2,
      cx,
      cz
    );
  }

  function addBoxWash(w, h, d, x, y, z, mat, collide) {
    addWall(w, h, d, x, y, z, mat, collide);
  }

  function addClassroom(code, xMin, xMax, zMin, zMax, y, doorSide, themeIdx, quoteBase) {
    const cx = (xMin + xMax) / 2;
    const cz = (zMin + zMax) / 2;
    const rw = xMax - xMin;
    const rd = zMax - zMin;
    const wh = FLOOR_HEIGHT - 0.25;

    addWall(0.2, wh, rd, xMin, y + wh / 2, cz);
    addWall(0.2, wh, rd, xMax, y + wh / 2, cz);
    const backZ = doorSide === 'south' ? zMin : zMax;
    const frontZ = doorSide === 'south' ? zMax : zMin;
    addWall(rw, wh, 0.2, cx, y + wh / 2, backZ);

    const sideW = (rw - 2.6) / 2;
    addWall(sideW, wh, 0.2, xMin + sideW / 2, y + wh / 2, frontZ);
    addWall(sideW, wh, 0.2, xMax - sideW / 2, y + wh / 2, frontZ);
    addWall(2.6, 1.1, 0.2, cx, y + wh - 0.55, frontZ);

    // Interactive Hinged Oak Classroom Doorway (smooth open/close on approach!)
    const hd = createHingedDoor({
      width: 2.4,
      height: 2.65,
      wallThick: 0.22,
      style: 'oak',
      swingAngle: doorSide === 'south' ? -1.4 : 1.4,
      groupId: G,
      worldX: cx,
      worldY: y,
      worldZ: frontZ,
    });
    hd.root.position.set(cx, y, frontZ);
    group.add(hd.root);

    // Room Code Plaque & Framed Motivational Quote right beside classroom doorway in the hallway!
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(1.65, 0.44),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(code, {
          width: 176, height: 56, bgColor: '#1e3a5f', textColor: '#fef08a', font: 'bold 26px Georgia, serif',
        }),
      })
    );
    plaque.position.set(cx, y + 3.05, frontZ + (doorSide === 'south' ? 0.14 : -0.14));
    if (doorSide === 'north') plaque.rotation.y = Math.PI;
    group.add(plaque);

    const hallQuoteRotY = doorSide === 'south' ? 0 : Math.PI;
    addFramedQuote(
      cx + 4.4,
      y + 2.05,
      frontZ + (doorSide === 'south' ? 0.14 : -0.14),
      hallQuoteRotY,
      quoteBase
    );

    // Motivational frame inside classroom beside blackboard
    addFramedQuote(
      cx - 5.6,
      y + 2.05,
      backZ + (doorSide === 'south' ? 0.15 : -0.15),
      doorSide === 'south' ? 0 : Math.PI,
      quoteBase + 3
    );

    // Printed Chalkboard + Chalk Ledge + Raised Dais + Lectern + Realistic Professor
    const faceYaw = doorSide === 'south' ? 0 : Math.PI;
    const inDir = doorSide === 'south' ? 1 : -1;
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 1.6, 0.07),
      chalkboardMats[themeIdx % chalkboardMats.length]
    );
    board.position.set(cx, y + 1.92, backZ + inDir * 0.14);
    const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(5.36, 1.74, 0.04), darkWoodMat);
    boardFrame.position.set(cx, y + 1.92, backZ + inDir * 0.11);
    const chalkTray = new THREE.Mesh(new THREE.BoxGeometry(5.36, 0.08, 0.2), darkWoodMat);
    chalkTray.position.set(cx, y + 1.08, backZ + inDir * 0.18);
    group.add(boardFrame, board, chalkTray);

    addWall(5.4, 0.2, 1.6, cx, y + 0.1, backZ + inDir * 1.05, woodMat);
    // Wooden lectern + Office chair + Interactive Smartboard, Clock, AC, Noticeboard & Ceiling Projector
    addWall(0.75, 1.05, 0.55, cx + 1.35, y + 0.72, backZ + inDir * 1.25, darkWoodMat, false);
    addOfficeChair(group, cx - 1.4, y + 0.2, backZ + inDir * 1.25, faceYaw);
    addProfessor(cx - 0.15, y + 0.2, backZ + inDir * 1.15, faceYaw, themeIdx);
    addAcademicRoomTech(group, {
      frontWallX: cx + 4.4,
      frontWallY: y + 2.0,
      frontWallZ: backZ + inDir * 0.14,
      facingRotY: faceYaw,
      sideWallX: xMax - 0.18,
      sideWallZ: cz,
      sideRotY: -Math.PI / 2,
      roomCenterX: cx,
      roomCenterZ: cz,
      ceilY: y + FLOOR_HEIGHT - 0.2,
      boardTitle: `${code} • SMART LECTURE HALL`,
      boardLines: ['Distributed Computing & AI', 'Real-Time Software Systems'],
    });

    // 10 Realistic Benches + Separate Seated Chairs + Anatomically Proportioned Seated Students!
    const lookBackYaw = doorSide === 'south' ? Math.PI : 0;
    for (let row = 0; row < 5; row++) {
      const bz = doorSide === 'south' ? zMin + 3.4 + row * 2.15 : zMax - 3.4 - row * 2.15;
      [-2.85, 2.85].forEach((bx) => {
        const top = new THREE.Mesh(benchTopGeo, woodMat);
        top.position.set(cx + bx, y + 0.69, bz);
        const legL = new THREE.Mesh(benchLegGeo, pcBodyMat);
        legL.position.set(cx + bx, y + 0.34, bz);
        const seatPlank = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.06, 0.34), woodMat);
        seatPlank.position.set(cx + bx, y + 0.42, bz + inDir * 0.42);
        const backRail = new THREE.Mesh(benchBackGeo, woodMat);
        backRail.position.set(cx + bx, y + 0.76, bz + inDir * 0.58);
        group.add(top, legL, seatPlank, backRail);

        // Two diverse realistic seated students per bench row
        addSeatedStudent(cx + bx - 0.6, y, bz + inDir * 0.42, lookBackYaw, 0.44);
        if ((row + (bx > 0 ? 1 : 0)) % 2 === 0) {
          addSeatedStudent(cx + bx + 0.58, y, bz + inDir * 0.42, lookBackYaw, 0.44);
        }
      });
    }

    // Ceiling LED panel + twin spinning ceiling fans + sunlit exterior facade windows
    const cLed = new THREE.Mesh(ledGeo, ledPanelMat);
    cLed.position.set(cx, y + FLOOR_HEIGHT - 0.18, cz);
    group.add(cLed);
    fanSpinners.push(addSpinningCeilingFan(group, cx - 3.6, y + FLOOR_HEIGHT - 0.16, cz, 0.7));
    fanSpinners.push(addSpinningCeilingFan(group, cx + 3.6, y + FLOOR_HEIGHT - 0.16, cz, 0.7));
    addInteriorWindow(group, cx - 7.4, y + 2.05, backZ + inDir * 0.14, faceYaw, 2.5, 1.7);
    addInteriorWindow(group, cx + 7.4, y + 2.05, backZ + inDir * 0.14, faceYaw, 2.5, 1.7);
  }

  function addComputerLab(code, xMin, xMax, zMin, zMax, y) {
    const cx = (xMin + xMax) / 2;
    const cz = (zMin + zMax) / 2;
    const rw = xMax - xMin;
    const rd = zMax - zMin;
    const wh = FLOOR_HEIGHT - 0.25;

    addWall(0.2, wh, rd, xMin, y + wh / 2, cz);
    addWall(0.2, wh, rd, xMax, y + wh / 2, cz);
    addWall(rw, wh, 0.2, cx, y + wh / 2, zMin);
    const sideW = (rw - 2.6) / 2;
    addWall(sideW, wh, 0.2, xMin + sideW / 2, y + wh / 2, zMax);
    addWall(sideW, wh, 0.2, xMax - sideW / 2, y + wh / 2, zMax);
    addWall(2.6, 1.1, 0.2, cx, y + wh - 0.55, zMax);

    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 0.45),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(code, {
          width: 224, height: 56, bgColor: '#0f766e', textColor: '#fef08a', font: 'bold 24px sans-serif',
        }),
      })
    );
    plaque.position.set(cx, y + 3.0, zMax + 0.14);
    group.add(plaque);
    addFramedQuote(cx + 4.8, y + 2.05, zMax + 0.14, 0, 3);

    const labType = code.includes('705') ? 'research' : 'computer';
    populateLaboratoryRoom(group, collisionManager, {
      type: labType,
      xMin,
      xMax,
      zMin,
      zMax,
      y,
      doorSide: 'south',
      floorH: FLOOR_HEIGHT,
      G,
    });
    if (labType === 'computer') {
      for (let r = 0; r < 3; r++) {
        const pz = zMin + 2.6 + r * 3.0;
        for (let c = 0; c < 4; c += 2) {
          const px = xMin + 1.6 + c * 4.1;
          addSeatedStudent(px, y, pz + 0.52, Math.PI, 0.44);
        }
      }
    }
  }

  // Outer Perimeter Walls & Roof
  addWall(W, totalH, 0.5, 0, totalH / 2, -D / 2);
  addWall(0.5, totalH, D, -W / 2, totalH / 2, 0);
  addWall(0.5, totalH, D, W / 2, totalH / 2, 0);
  addWall(52.5, totalH, 0.5, -29.75, totalH / 2, D / 2);
  addWall(52.5, totalH, 0.5, 29.75, totalH / 2, D / 2);
  addWall(7.0, totalH - 3.6, 0.5, 0, 3.6 + (totalH - 3.6) / 2, D / 2);
  addWall(W, 0.4, D, 0, totalH + 0.2, 0, wallMat, false);

  const exitDoor = createDoubleDoorGate({ width: 5.4, height: 3.5, style: 'glass-brass' });
  exitDoor.position.set(0, 0, D / 2 - 0.15);
  group.add(exitDoor);

  const liftTriggers = [];

  for (let f = 0; f < NUM_FLOORS; f++) {
    const y = f * FLOOR_HEIGHT;

    // Walkable Floor Slabs with staggered stairwell openings
    if (f === 0) {
      addSlab(-56, 56, -25, 25, y);
    } else if (f % 2 === 1) {
      addSlab(-56, 36, -25, 25, y);
      addSlab(42, 56, -25, 25, y);
      addSlab(36, 42, -25, -6, y);
      addSlab(36, 42, 6, 25, y);
    } else {
      addSlab(-56, -42, -25, 25, y);
      addSlab(-36, 56, -25, 25, y);
      addSlab(-42, -36, -25, -6, y);
      addSlab(-42, -36, 6, 25, y);
    }

    // Staggered College Staircases
    if (f < NUM_FLOORS - 1) {
      if (f % 2 === 0) {
        _buildStairFlight(group, collisionManager, 36.0, 42.0, 6.0, -6.0, y, y + FLOOR_HEIGHT, woodMat, G);
      } else {
        _buildStairFlight(group, collisionManager, -42.0, -36.0, 6.0, -6.0, y, y + FLOOR_HEIGHT, woodMat, G);
      }
    }

    // Working 8-Floor Lift Shaft (x = 52.5..55.6, z = -1.6..1.6)
    addWall(3.2, FLOOR_HEIGHT - 0.2, 3.2, 54.0, y + FLOOR_HEIGHT / 2, 0, graniteMat);
    const nextF = (f + 1) % NUM_FLOORS;
    const fLabel = f === 6 ? 'F7 (5 LABS)' : f === 7 ? 'F8 (2 AUDITORIUMS)' : `FLOOR ${f + 1}`;
    const nLabel = nextF === 6 ? 'Floor 7 (5 Computer Labs)' : nextF === 7 ? 'Floor 8 (2 Auditoriums)' : `Floor ${nextF + 1}`;
    // Department & Floor Directory Signboard facing hallway near East lift hub
    const TT_DEPTS = [
      'FLOOR 1 • SCOPE — SCHOOL OF COMPUTER SCIENCE',
      'FLOOR 2 • SITE — INFORMATION TECHNOLOGY & ENG',
      'FLOOR 3 • SENSE — ELECTRONICS & COMMUNICATION',
      'FLOOR 4 • SELECT — ELECTRICAL & INSTRUMENTATION',
      'FLOOR 5 • SMEC — MECHANICAL & MANUFACTURING',
      'FLOOR 6 • SAS — ADVANCED SCIENCES & MATH',
      'FLOOR 7 • COMPUTING & AI RESEARCH LABS',
      'FLOOR 8 • TT GALLERY AUDITORIUMS (801 & 802)',
    ];
    const deptBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 0.56),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(TT_DEPTS[f], {
          width: 448, height: 64, bgColor: '#0f172a', textColor: '#fef08a', font: 'bold 18px sans-serif', borderColor: '#38bdf8',
        }),
      })
    );
    deptBoard.rotation.y = -Math.PI / 2;
    deptBoard.position.set(52.35, y + 3.4, 0);
    group.add(deptBoard);

    const liftSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 0.55),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(`LIFT — ${fLabel}`, {
          width: 320, height: 64, bgColor: '#1e3a5f', textColor: '#fef08a', font: 'bold 20px sans-serif',
        }),
      })
    );
    liftSign.rotation.y = -Math.PI / 2;
    liftSign.position.set(52.35, y + 2.65, 0);
    group.add(liftSign);

    liftTriggers.push({
      id: `tt-lift-${f}`,
      position: new THREE.Vector3(50.2, y, 0),
      radius: 2.2,
      label: `Take Lift to ${nLabel}`,
      action: 'use-lift',
      targetPos: new THREE.Vector3(49.5, nextF * FLOOR_HEIGHT, 0),
    });

    // Hallway Lighting, Dado Wainscoting, Ceiling Troffers & Motivational Frames on Every Floor
    [-28, 0, 26].forEach((hx) => {
      const hLight = new THREE.PointLight(0xfff5e4, 20, 32, 1.35);
      hLight.position.set(hx, y + 3.65, 0);
      group.add(hLight);
    });
    for (let hx = -34; hx <= 34; hx += 11.5) {
      const led = new THREE.Mesh(ledGeo, ledPanelMat);
      led.position.set(hx, y + FLOOR_HEIGHT - 0.16, 0);
      group.add(led);
    }

    // Boys & Girls Washrooms cleanly built at BOTH Ends of Each Floor's Hallway!
    buildWashroomWing('boys', -55.6, -44.2, -9.3, -1.1, y, 'east');
    buildWashroomWing('girls', -55.6, -44.2, 1.1, 9.3, y, 'east');
    buildWashroomWing('boys', 43.8, 55.6, -9.3, -2.8, y, 'west');
    buildWashroomWing('girls', 43.8, 55.6, 2.8, 9.3, y, 'west');

    // End-of-hallway framed quotes between the West Boys & Girls Washrooms
    addFramedQuote(-55.45, y + 2.05, 0, Math.PI / 2, f * 2);

    // Floor 1 Grand Entrance Foyer & Reception Lobby (replaces middle South classroom on Floor 1!)
    if (f === 0) {
      const foyerFloor = new THREE.Mesh(new THREE.PlaneGeometry(22.2, 15.4), foyerMarbleMat);
      foyerFloor.rotation.x = -Math.PI / 2;
      foyerFloor.position.set(-2.0, 0.014, 17.0);
      foyerFloor.receiveShadow = true;
      group.add(foyerFloor);

      // Decorative columns framing the foyer transition into the Main Hallway
      addWall(0.75, FLOOR_HEIGHT - 0.25, 0.75, -12.6, (FLOOR_HEIGHT - 0.25) / 2, 9.6, graniteMat, true);
      addWall(0.75, FLOOR_HEIGHT - 0.25, 0.75, 8.6, (FLOOR_HEIGHT - 0.25) / 2, 9.6, graniteMat, true);

      // Reception & Security Desk on West side of foyer (clear of center spawn & path to exit!)
      addWall(3.6, 1.08, 0.85, -8.2, 0.54, 16.5, darkWoodMat, true);
      addWall(3.7, 0.06, 0.95, -8.2, 1.1, 16.5, graniteMat, false);
      const foyerSign = new THREE.Mesh(
        new THREE.PlaneGeometry(4.4, 1.1),
        new THREE.MeshBasicMaterial({
          map: createSignTexture(['VIT TECHNOLOGY TOWER', 'GRAND HALLWAY & ACADEMIC BLOCK'], {
            width: 512, height: 112, bgColor: '#1e3a5f', textColor: '#fef08a', font: 'bold 24px Georgia, serif',
          }),
        })
      );
      foyerSign.position.set(-2.0, 3.1, 9.8);
      group.add(foyerSign);

      // Lobby Guard & Indoor Potted Palms + Motivational Quote Frames mounted flush on TT-107 / TT-108 walls
      const secGuard = createMaleSecurityGuard();
      secGuard.position.set(-8.2, 0, 15.2);
      group.add(secGuard);
      addPottedPlant(-11.4, 0, 22.8);
      addPottedPlant(7.4, 0, 22.8);
      addPottedPlant(-11.4, 0, 10.8);
      addPottedPlant(7.4, 0, 10.8);
      addFramedQuote(-13.06, 2.05, 16.8, Math.PI / 2, 0);
      addFramedQuote(9.06, 2.05, 16.8, -Math.PI / 2, 1);

      const foyerLight = new THREE.PointLight(0xfff5e4, 22, 26, 1.35);
      foyerLight.position.set(-1.5, 3.7, 17.0);
      group.add(foyerLight);
    }

    if (f < 6) {
      // === FLOORS 1 TO 6: CLASSROOMS ALONG HALLWAY (Floor 1 keeps South bay i=2 open for Entrance Lobby!) ===
      const fl = f + 1;
      for (let i = 0; i < 5; i++) {
        const rxMin = -52 + i * 20.4;
        const rxMax = rxMin + 18.4;
        addClassroom(`TT-${fl}0${i + 1}`, rxMin, rxMax, -24.5, -9.5, y, 'south', f + i, f * 2 + i);
        if (!(f === 0 && i === 2)) {
          addClassroom(
            `TT-${fl}${i + 6 < 10 ? '0' : ''}${i + 6}`,
            rxMin,
            rxMax,
            9.5,
            24.5,
            y,
            'north',
            f + i + 2,
            f * 2 + i + 5
          );
        }
      }
    } else if (f === 6) {
      // === FLOOR 7: 5 COMPUTER LABS ===
      for (let i = 0; i < 5; i++) {
        const lxMin = -53 + i * 21.0;
        const lxMax = lxMin + 19.6;
        addComputerLab(`TT-70${i + 1} COMPUTER LAB`, lxMin, lxMax, -24.5, -9.5, y);
      }
      // Motivational quote frames facing South hallway wall on Floor 7
      for (let qx = -36; qx <= 36; qx += 18) {
        addFramedQuote(qx, y + 2.05, 24.6, Math.PI, qx);
      }
    } else {
      // === FLOOR 8 (TOP FLOOR): 2 GALLERY AUDITORIUMS (clear of East/West stairs & washrooms) ===
      [
        { title: 'TT-801 GALLERY AUDITORIUM (WEST)', cx: -20.5 },
        { title: 'TT-802 GALLERY AUDITORIUM (EAST)', cx: 20.5 },
      ].forEach(({ title, cx }, idx) => {
        const halfW = 14.5;
        addWall(0.3, FLOOR_HEIGHT - 0.2, 30, cx - halfW, y + 2.0, -9.5);
        addWall(0.3, FLOOR_HEIGHT - 0.2, 30, cx + halfW, y + 2.0, -9.5);
        addWall(halfW * 2, FLOOR_HEIGHT - 0.2, 0.3, cx, y + 2.0, -24.2);
        addWall(11.5, FLOOR_HEIGHT - 0.2, 0.3, cx - 8.75, y + 2.0, -9.5);
        addWall(11.5, FLOOR_HEIGHT - 0.2, 0.3, cx + 8.75, y + 2.0, -9.5);

        const board = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.8, 0.08), chalkboardMats[idx]);
        board.position.set(cx, y + 2.1, -23.85);
        group.add(board);
        addWall(11, 0.32, 3.2, cx, y + 0.16, -21.8, woodMat);
        addProfessor(cx, y + 0.32, -21.5, 0, idx);

        const audSign = new THREE.Mesh(
          new THREE.PlaneGeometry(7.2, 0.78),
          new THREE.MeshBasicMaterial({
            map: createSignTexture(title, {
              width: 512, height: 64, bgColor: '#7c2d12', textColor: '#fef08a', font: 'bold 24px Georgia, serif',
            }),
          })
        );
        audSign.position.set(cx, y + 3.4, -23.95);
        group.add(audSign);

        for (let tier = 0; tier < 5; tier++) {
          const tz = -18.2 + tier * 2.15;
          const ty = y + tier * 0.22;
          addWall(24, 0.24 + tier * 0.22, 1.8, cx, y + (0.24 + tier * 0.22) / 2, tz, woodMat);
          for (let sx = cx - 10; sx <= cx + 10; sx += 2.5) {
            const seat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 0.48), chairMat);
            seat.position.set(sx, ty + 0.28, tz);
            group.add(seat);
            if ((Math.abs(Math.round(sx)) + tier) % 2 === 0) {
              addSeatedStudent(sx, ty + 0.1, tz, Math.PI, 0.34);
            }
          }
        }
      });
    }
  }

  // Batch all 500+ anatomically proportioned seated students into 8 fast InstancedMesh calls!
  _buildInstancedSeatedStudents(group, seatedStudentPlacements, {
    skinMat,
    shoeMat,
    chairMat,
    pantsMat,
  });

  // Exit Pad at South Main Entrance
  const exitPad = new THREE.Mesh(
    new THREE.RingGeometry(1.0, 1.35, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  exitPad.rotation.x = -Math.PI / 2;
  exitPad.position.set(0, 0.04, D / 2 - 1.8);
  group.add(exitPad);

  return {
    group,
    // Spawn directly in Floor 1's Grand Hallway looking into the central corridor & lobby!
    spawnPoint: new THREE.Vector3(0, 0, 5.2),
    spawnYaw: Math.PI,
    bounds: { minX: -55.2, maxX: 55.2, minZ: -24.2, maxZ: 24.2 },
    cameraBounds: { minX: -55.0, maxX: 55.0, minY: 0.6, maxY: totalH - 0.5, minZ: -24.0, maxZ: 24.0 },
    exitTrigger: {
      id: 'tt-exit',
      position: new THREE.Vector3(0, 0, D / 2 - 1.8),
      radius: 2.5,
      label: 'Exit Technology Tower to Campus',
      action: 'exit-interior',
    },
    liftTriggers,
    update(dt) {
      for (let i = 0; i < fanSpinners.length; i++) {
        fanSpinners[i].rotation.y += dt * 7.2;
      }
    },
  };
}

/**
 * Renders every seated student across all 8 floors using anatomically scaled 1:7.5 adult
 * proportions (pelvis, thighs, calves, sneakers, collared shirt, shoulders, upper+forearms,
 * neck, face, and hair) inside a tiny number of InstancedMesh draw calls.
 */
function _buildInstancedSeatedStudents(group, placements, { skinMat, shoeMat, pantsMat }) {
  const count = placements.length;
  if (count === 0) return;

  const shirtPalette = [0x2563eb, 0xdc2626, 0x0f766e, 0x7c3aed, 0xd97706, 0x0284c7, 0x334155, 0xbe185d];
  const shirtMat = new THREE.MeshStandardMaterial({ roughness: 0.75 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1c1714, roughness: 0.8 });

  const torsoGeo = new THREE.CylinderGeometry(0.165, 0.145, 0.44, 10);
  torsoGeo.scale(1.16, 1, 0.74);
  const neckGeo = new THREE.CylinderGeometry(0.044, 0.052, 0.09, 8);
  const headGeo = new THREE.SphereGeometry(0.115, 12, 10);
  headGeo.scale(0.88, 1.06, 0.94);
  const hairGeo = new THREE.SphereGeometry(0.122, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62);
  hairGeo.scale(0.92, 1.05, 0.98);
  const armGeo = new THREE.CylinderGeometry(0.042, 0.036, 0.34, 8);
  const forearmGeo = new THREE.CylinderGeometry(0.034, 0.028, 0.28, 7);
  const thighGeo = new THREE.CylinderGeometry(0.068, 0.058, 0.34, 8);
  const calfGeo = new THREE.CylinderGeometry(0.056, 0.044, 0.38, 8);
  const shoeGeo = new THREE.BoxGeometry(0.09, 0.065, 0.2);

  const torsoInst = new THREE.InstancedMesh(torsoGeo, shirtMat, count);
  const neckInst = new THREE.InstancedMesh(neckGeo, skinMat, count);
  const headInst = new THREE.InstancedMesh(headGeo, skinMat, count);
  const hairInst = new THREE.InstancedMesh(hairGeo, hairMat, count);
  const armsInst = new THREE.InstancedMesh(armGeo, shirtMat, count * 2);
  const foreInst = new THREE.InstancedMesh(forearmGeo, skinMat, count * 2);
  const thighInst = new THREE.InstancedMesh(thighGeo, pantsMat, count * 2);
  const calfInst = new THREE.InstancedMesh(calfGeo, pantsMat, count * 2);
  const shoeInst = new THREE.InstancedMesh(shoeGeo, shoeMat, count * 2);

  const obj = new THREE.Object3D();
  const qRoot = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const vLocal = new THREE.Vector3();
  const col = new THREE.Color();

  const placePart = (inst, idx, lx, ly, lz, rx, ry, rz, basePos, baseQuat) => {
    vLocal.set(lx, ly, lz).applyQuaternion(baseQuat).add(basePos);
    obj.position.copy(vLocal);
    euler.set(rx, ry, rz);
    obj.quaternion.copy(baseQuat).multiply(new THREE.Quaternion().setFromEuler(euler));
    obj.scale.set(1, 1, 1);
    obj.updateMatrix();
    inst.setMatrixAt(idx, obj.matrix);
  };

  for (let i = 0; i < count; i++) {
    const p = placements[i];
    const basePos = new THREE.Vector3(p.x, p.y, p.z);
    qRoot.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.yaw);
    col.setHex(shirtPalette[p.idx % shirtPalette.length]);

    placePart(torsoInst, i, 0, 0.24, 0, 0, 0, 0, basePos, qRoot);
    torsoInst.setColorAt(i, col);

    placePart(neckInst, i, 0, 0.49, 0.01, 0, 0, 0, basePos, qRoot);
    placePart(headInst, i, 0, 0.61, 0.01, 0, 0, 0, basePos, qRoot);
    placePart(hairInst, i, 0, 0.63, -0.01, -0.15, 0, 0, basePos, qRoot);

    for (let s = 0; s < 2; s++) {
      const side = s === 0 ? -1 : 1;
      const limbIdx = i * 2 + s;
      // Upper arm reaching slightly forward toward desk
      placePart(armsInst, limbIdx, side * 0.21, 0.29, 0.05, -0.48, 0, side * -0.12, basePos, qRoot);
      armsInst.setColorAt(limbIdx, col);
      // Forearm & hands resting forward on desk edge
      placePart(foreInst, limbIdx, side * 0.19, 0.22, 0.23, Math.PI / 2 - 0.12, 0, side * 0.12, basePos, qRoot);
      // Seated thighs, calves & shoes under desk
      placePart(thighInst, limbIdx, side * 0.085, 0.04, 0.14, Math.PI / 2, 0, 0, basePos, qRoot);
      placePart(calfInst, limbIdx, side * 0.085, -0.17, 0.29, 0, 0, 0, basePos, qRoot);
      placePart(shoeInst, limbIdx, side * 0.085, -0.36, 0.32, 0, 0, 0, basePos, qRoot);
    }
  }

  [torsoInst, neckInst, headInst, hairInst, armsInst, foreInst, thighInst, calfInst, shoeInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    group.add(inst);
  });
}

function _buildStairFlight(group, collisionManager, xMin, xMax, zStart, zEnd, yStart, yEnd, mat, G) {
  buildStairFlightWithRailings(group, collisionManager, xMin, xMax, zStart, zEnd, yStart, yEnd, G, 14);
}
