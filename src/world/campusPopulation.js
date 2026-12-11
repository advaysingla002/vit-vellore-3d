import * as THREE from 'three';
import { createCharacterHead } from '../core/characterFaces.js';
import { createDenimTexture, createFabricNormalTexture } from '../core/textures.js';
import { RAILWAY_CORRIDOR_LAYOUT } from './railwayCorridor.js';

function isBoysOnlyCampusZone(x, z) {
  if (z >= -256) return false;
  // LH S Block Ladies Hostel sits at x=971..1021, z=-379..-345
  if (x >= 962 && x <= 1030 && z >= -385 && z <= -340) return false;
  return true;
}

function sampleWalkwayY(x, z, currentY = 0) {
  for (const sub of [RAILWAY_CORRIDOR_LAYOUT.vehicleSubway, RAILWAY_CORRIDOR_LAYOUT.s1Underpass]) {
    if (
      sub &&
      x >= sub.westWallX - 0.5 &&
      x <= sub.eastWallX + 0.5 &&
      z <= sub.southPortalZ &&
      z >= sub.northPortalZ
    ) {
      if (sub.hasTinBoxStairs && x >= sub.walkMinX - 0.2 && x <= sub.walkMaxX + 0.2) {
        if (z <= -232.0 && z >= -244.5) {
          const t = THREE.MathUtils.clamp((-232.0 - z) / 12.5, 0, 1);
          const sy = (-sub.floorDepth + sub.walkRise) * t;
          if (sy >= currentY - 1.65) return sy;
        }
        if (z >= -274.0 && z <= -261.5) {
          const t = THREE.MathUtils.clamp((z - -274.0) / 12.5, 0, 1);
          const sy = (-sub.floorDepth + sub.walkRise) * t;
          if (sy >= currentY - 1.65) return sy;
        }
      }
      let ry = -sub.floorDepth + sub.walkRise;
      if (z > sub.culvertSouthZ) {
        const t = THREE.MathUtils.clamp((z - sub.culvertSouthZ) / (sub.southPortalZ - sub.culvertSouthZ), 0, 1);
        ry = -sub.floorDepth * (1 - t) + sub.walkRise;
      } else if (z < sub.culvertNorthZ) {
        const t = THREE.MathUtils.clamp((sub.culvertNorthZ - z) / (sub.culvertNorthZ - sub.northPortalZ), 0, 1);
        ry = -sub.floorDepth * (1 - t) + sub.walkRise;
      }
      if (sub.hasTinBoxStairs && z <= sub.culvertSouthZ && z >= sub.culvertNorthZ && currentY > -1.0) {
        return 0;
      }
      if (ry >= currentY - 1.65) return ry;
    }
  }
  return 0;
}

const SHARED_GEO = {
  torso: new THREE.CylinderGeometry(0.15, 0.125, 0.48, 12),
  chest: new THREE.SphereGeometry(0.145, 10, 8),
  pelvis: new THREE.SphereGeometry(0.13, 10, 8),
  thigh: new THREE.CylinderGeometry(0.065, 0.052, 0.4, 10),
  calf: new THREE.CylinderGeometry(0.052, 0.04, 0.39, 10),
  shoe: new THREE.CapsuleGeometry(0.05, 0.12, 4, 8),
  upperArm: new THREE.CylinderGeometry(0.046, 0.038, 0.27, 8),
  forearm: new THREE.CylinderGeometry(0.038, 0.03, 0.25, 8),
  hand: new THREE.SphereGeometry(0.036, 7, 7),
  pack: new THREE.CapsuleGeometry(0.11, 0.23, 5, 8),
  bookStack: new THREE.BoxGeometry(0.2, 0.12, 0.24),
  broomHandle: new THREE.CylinderGeometry(0.015, 0.015, 1.32, 6),
  broomHead: new THREE.BoxGeometry(0.32, 0.09, 0.07),
  capCrown: new THREE.CylinderGeometry(0.11, 0.12, 0.075, 12),
  capVisor: new THREE.BoxGeometry(0.16, 0.018, 0.09),
  lanyard: new THREE.BoxGeometry(0.065, 0.085, 0.015),
  headband: new THREE.TorusGeometry(0.122, 0.018, 6, 16),
};

const fabricNorm = createFabricNormalTexture(3, 3);
const M_SKIN_PALETTE = [0xe8bc9e, 0xd9a886, 0xc48b66, 0xf0c9ae, 0xa8704e];
const M_HAIR_PALETTE = [0x1a120d, 0x2a1b14, 0x3b2316, 0x111827, 0x57331a];
const M_SHIRT_STUDENT = [0x2563eb, 0xdc2626, 0x059669, 0x7c3aed, 0xea580c, 0x0d9488, 0xdb2777, 0x4f46e5, 0xf59e0b];
const M_PANTS_DARK = new THREE.MeshStandardMaterial({ map: createDenimTexture('#1c2638'), normalMap: fabricNorm, roughness: 0.78 });
const M_PANTS_KHAKI = new THREE.MeshStandardMaterial({ color: 0xa18868, normalMap: fabricNorm, roughness: 0.76 });
const M_SHOE_DARK = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
const M_SHOE_SPORT = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
const M_GOLD_ACCENT = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.3 });

const ROLE_LABELS = {
  student: 'VIT Student',
  faculty: 'Faculty Member',
  security: 'Campus Security',
  cleaning: 'Campus Maintenance',
  bus_driver: 'VIT Bus Driver',
  sports: 'VIT Athlete',
  library: 'Library Scholar',
  hostel: 'Hostel Resident',
};

const DIALOGUE_LINES = {
  student: [
    'Heading to Technology Tower for Digital Logic Systems class!',
    'The campus is easy to explore along the shaded walkways.',
    'Grabbing iced coffee at Foodys before evening lab in SMV!',
    'Have you checked out the Olympic diving pool in the north sports complex?',
  ],
  faculty: [
    'Good day! Office hours in Dr. M.G.R. Block Executive Wing run until 5 PM.',
    'Students are presenting AI robotics demos inside G.D. Naidu Block Lab.',
    'Keep campus walkways clear and follow the 30 km/h speed zone on King Road.',
  ],
  security: [
    'All clear at this post! Watch for turning vehicles at junctions.',
    'Student ID checks are smooth at Periyar Central Library and Hostel gates.',
    'You can spawn or inspect vehicles anytime with G or walk to West Parking.',
  ],
  cleaning: [
    'Keeping VIT Vellore spotless—rain or shine!',
    'Walkways are freshly washed after the afternoon shower.',
  ],
  bus_driver: [
    'Next stops: Main Gate, Greenos Foodys, Technology Tower, and East Hostels!',
    'Hop aboard anytime or drive a spare yellow coach from West Parking.',
  ],
  sports: [
    'Track warmups on the 400m stadium loop today—come try the courts!',
    'Indoor Basketball, Badminton, and Volleyball courts are packed tonight.',
  ],
  library: [
    'Periyar Central Library has 4 quiet study levels and AC reading galleries.',
    'Just finished researching autonomous vehicle controls on Floor 2!',
  ],
  hostel: [
    'Oriana Haven and Aurora Hall both have awesome common lounges upstairs!',
    'Dinner rush starts early near Mother Teresa and Jhansi Rani blocks.',
  ],
};

const _popSkinCache = new Map();
const _popTopCache = new Map();
function getCachedPopMat(cache, key, factory) {
  let m = cache.get(key);
  if (!m) {
    m = factory();
    cache.set(key, m);
  }
  return m;
}

/**
 * Builds an articulated NPC human for one of the 8 distinct VIT campus roles
 * with cached materials and batched static heads.
 */
export function createCampusNPC(role = 'student', seed = 0, seated = false, gender = null) {
  const isFemale =
    gender === 'male'
      ? false
      : gender === 'female'
      ? true
      : role === 'hostel'
      ? seed % 4 !== 0
      : seed % 2 === 1;
  const skinHex = M_SKIN_PALETTE[seed % M_SKIN_PALETTE.length];
  const hairColor = M_HAIR_PALETTE[(seed * 3 + 1) % M_HAIR_PALETTE.length];
  const shirtCol =
    role === 'faculty'
      ? [0x1e293b, 0x334155, 0x3b2f2f, 0x1e3a5f][seed % 4]
      : role === 'security'
      ? 0x1e3a8a
      : role === 'bus_driver'
      ? 0x132a4a
      : role === 'cleaning'
      ? 0x0f766e
      : role === 'sports'
      ? [0xef4444, 0x2563eb, 0xfacc15, 0x16a34a][seed % 4]
      : M_SHIRT_STUDENT[seed % M_SHIRT_STUDENT.length];

  const hairStylesBoy = ['short-parted', 'messy-fringe', 'crew-cut'];
  const hairStylesGirl = ['bun', 'ponytail', 'long-parted'];
  const hairStyle = isFemale
    ? hairStylesGirl[seed % hairStylesGirl.length]
    : hairStylesBoy[seed % hairStylesBoy.length];

  const root = new THREE.Group();
  const scaleH = 0.94 + ((seed * 37) % 13) * 0.01;
  root.scale.set(1, scaleH, 1);

  const skinMat = getCachedPopMat(_popSkinCache, skinHex, () =>
    new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.55 })
  );
  const topRough = role === 'faculty' ? 0.58 : 0.72;
  const topMat = getCachedPopMat(_popTopCache, `${shirtCol}:${topRough}`, () =>
    new THREE.MeshStandardMaterial({
      color: shirtCol,
      normalMap: fabricNorm,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughness: topRough,
    })
  );
  const legMat = role === 'security' || role === 'bus_driver' ? M_PANTS_DARK : seed % 3 === 0 ? M_PANTS_KHAKI : M_PANTS_DARK;
  const shoeMat = role === 'sports' ? M_SHOE_SPORT : M_SHOE_DARK;

  const pelvis = new THREE.Mesh(SHARED_GEO.pelvis, legMat);
  pelvis.position.y = seated ? 0.45 : 0.88;
  root.add(pelvis);

  const torsoPivot = new THREE.Group();
  torsoPivot.position.y = seated ? 0.48 : 0.92;
  root.add(torsoPivot);

  const torso = new THREE.Mesh(SHARED_GEO.torso, topMat);
  torso.position.y = 0.24;
  torso.castShadow = true;
  const chest = new THREE.Mesh(SHARED_GEO.chest, topMat);
  chest.scale.set(isFemale ? 0.94 : 1.05, 0.7, 0.82);
  chest.position.y = 0.4;
  torsoPivot.add(torso, chest);

  // Role-specific clothing & props
  if (role === 'cleaning') {
    const vestMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, emissive: 0x3f6212, emissiveIntensity: 0.22, roughness: 0.5 });
    const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.145, 0.36, 12), vestMat);
    vest.position.y = 0.26;
    torsoPivot.add(vest);
  } else if (role === 'faculty') {
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.24, 0.025), new THREE.MeshStandardMaterial({ color: 0x991b1b }));
    tie.position.set(0, 0.28, 0.138);
    const badge = new THREE.Mesh(SHARED_GEO.lanyard, new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
    badge.position.set(0.08, 0.26, 0.142);
    torsoPivot.add(tie, badge);
  } else if (role === 'student' || role === 'library') {
    if (seed % 3 !== 2) {
      const pack = new THREE.Mesh(
        SHARED_GEO.pack,
        new THREE.MeshStandardMaterial({ color: [0x334155, 0x1e3a8a, 0x7f1d1d, 0x065f46][seed % 4], roughness: 0.75 })
      );
      pack.position.set(0, 0.25, -0.17);
      pack.castShadow = true;
      torsoPivot.add(pack);
    }
  } else if (role === 'security' || role === 'bus_driver') {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.48, 0.02), M_GOLD_ACCENT);
    strap.position.set(0.08, 0.24, 0.13);
    strap.rotation.z = 0.28;
    torsoPivot.add(strap);
  }

  // Head
  const head = createCharacterHead(isFemale, skinHex, {
    hairStyle,
    hairColor,
    glasses: role === 'faculty' || (role === 'library' && seed % 2 === 0) || role === 'security',
  });
  head.position.set(0, 0.65, 0);
  torsoPivot.add(head);

  if (role === 'security' || role === 'bus_driver') {
    const capMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 });
    const crown = new THREE.Mesh(SHARED_GEO.capCrown, capMat);
    crown.position.set(0, 0.13, 0);
    const visor = new THREE.Mesh(SHARED_GEO.capVisor, capMat);
    visor.position.set(0, 0.1, 0.11);
    visor.rotation.x = 0.18;
    head.add(crown, visor);
  } else if (role === 'sports') {
    const band = new THREE.Mesh(
      SHARED_GEO.headband,
      new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.6 })
    );
    band.rotation.x = Math.PI / 2 - 0.12;
    band.position.set(0, 0.06, 0.005);
    head.add(band);
  }

  // Articulated Arms
  const makeArm = (side) => {
    const p = new THREE.Group();
    p.position.set(side * 0.2, 0.44, 0);
    const ua = new THREE.Mesh(SHARED_GEO.upperArm, topMat);
    ua.position.y = -0.13;
    const fa = new THREE.Mesh(SHARED_GEO.forearm, skinMat);
    fa.position.y = -0.36;
    const h = new THREE.Mesh(SHARED_GEO.hand, skinMat);
    h.position.y = -0.5;
    p.add(ua, fa, h);
    torsoPivot.add(p);
    return p;
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  if (role === 'cleaning' && !seated) {
    const handle = new THREE.Mesh(SHARED_GEO.broomHandle, M_PANTS_KHAKI);
    handle.position.set(0, -0.35, 0.18);
    handle.rotation.x = 0.45;
    const bristle = new THREE.Mesh(SHARED_GEO.broomHead, new THREE.MeshStandardMaterial({ color: 0xd97706 }));
    bristle.position.set(0, -0.92, 0.45);
    armR.add(handle, bristle);
  } else if ((role === 'library' || role === 'faculty') && !seated) {
    const books = new THREE.Mesh(SHARED_GEO.bookStack, new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.6 }));
    books.position.set(0.06, -0.44, 0.12);
    armL.rotation.x = -0.85;
    armL.add(books);
  } else if (role === 'bus_driver' && seated) {
    armL.rotation.x = -0.82;
    armR.rotation.x = -0.82;
  }

  // Articulated Legs
  const makeLeg = (side) => {
    const p = new THREE.Group();
    p.position.set(side * 0.095, seated ? 0.46 : 0.86, 0);
    const thigh = new THREE.Mesh(SHARED_GEO.thigh, legMat);
    thigh.position.y = -0.2;
    thigh.castShadow = true;
    const calfPivot = new THREE.Group();
    calfPivot.position.y = -0.4;
    const calf = new THREE.Mesh(SHARED_GEO.calf, legMat);
    calf.position.y = -0.19;
    const shoe = new THREE.Mesh(SHARED_GEO.shoe, shoeMat);
    shoe.rotation.x = Math.PI / 2;
    shoe.position.set(0, -0.4, 0.045);
    calfPivot.add(calf, shoe);
    p.add(thigh, calfPivot);

    if (seated) {
      p.rotation.x = -1.45;
      calfPivot.rotation.x = 1.4;
    }
    root.add(p);
    return p;
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  return {
    root,
    torsoPivot,
    head,
    armL,
    armR,
    legL,
    legR,
    role,
    label: ROLE_LABELS[role] || 'Campus Visitor',
    dialogue: DIALOGUE_LINES[role] || DIALOGUE_LINES.student,
  };
}

/**
 * Coordinates the living open-world campus population across pathways, academic entrances,
 * sports stadium track laps, bus stops, groups, security beats & interior crowds,
 * using multi-tier distance-based LOD updates & frustum hiding.
 */
export class CampusPopulationManager {
  constructor(scene, collisionManager) {
    this.scene = scene;
    this.collisionManager = collisionManager;
    this.group = new THREE.Group();
    this.group.name = 'CampusLivingPopulation';
    scene.add(this.group);

    this.npcs = [];
    this.busDrivers = [];
    this.interiorCrowds = new Map();
    this._tick = 0;

    this._populateCampus();
  }

  _addPatrolNPC(role, waypoints, speed = 1.4, seed = 0, gender = null) {
    const p0 = waypoints[0];
    const resolvedGender = gender || (isBoysOnlyCampusZone(p0[0], p0[1]) ? 'male' : null);
    const char = createCampusNPC(role, seed, false, resolvedGender);
    char.root.position.set(p0[0], sampleWalkwayY(p0[0], p0[1]), p0[1]);
    this.group.add(char.root);
    this.npcs.push({
      ...char,
      mode: role === 'sports' ? 'jog' : 'patrol',
      waypoints,
      wpIndex: 1 % waypoints.length,
      speed,
      phase: seed * 1.37,
      lodAccum: 0,
      waitTimer: 0,
      isStaticGroup: false,
      castShadowsActive: true,
    });
  }

  _addGroupCircle(centerX, centerZ, roles, seedBase, gender = null) {
    const resolvedGender = gender || (isBoysOnlyCampusZone(centerX, centerZ) ? 'male' : null);
    roles.forEach((role, i) => {
      const ang = (i / roles.length) * Math.PI * 2 + seedBase * 0.4;
      const rad = 0.85 + (i % 2) * 0.25;
      const gx = centerX + Math.cos(ang) * rad;
      const gz = centerZ + Math.sin(ang) * rad;
      const char = createCampusNPC(role, seedBase + i, false, resolvedGender);
      char.root.position.set(gx, sampleWalkwayY(gx, gz), gz);
      char.root.rotation.y = Math.atan2(centerX - gx, centerZ - gz);
      this.group.add(char.root);
      this.npcs.push({
        ...char,
        mode: 'group',
        baseYaw: char.root.rotation.y,
        phase: (seedBase + i) * 1.1,
        lodAccum: 0,
        castShadowsActive: true,
      });
    });
  }

  _populateCampus() {
    let seed = 1;

    // 1. Academic Promenade & Gate -> MGR -> Library -> SMV Walkers (Students & Faculty & Library Visitors)
    const academicLoops = [
      { role: 'student', spd: 1.5, wps: [[-4, 24], [-4, -4], [-4, -18], [4, -18], [4, 20]] },
      { role: 'student', spd: 1.65, wps: [[18, -14], [64, -14], [64, -28], [86, -28], [64, -14]] },
      { role: 'library', spd: 1.42, wps: [[42, -16], [92, -16], [94, -30], [72, -30]] },
      { role: 'library', spd: 1.35, wps: [[124, -15], [96, -15], [96, -31], [124, -46]] },
      { role: 'faculty', spd: 1.25, wps: [[-18, -20], [18, -20], [18, -74], [-18, -74]] },
      { role: 'faculty', spd: 1.28, wps: [[126, -20], [178, -20], [178, -78], [126, -78]] },
      { role: 'faculty', spd: 1.3, wps: [[-56, -24], [-68, -24], [-68, -88], [-56, -88]] },
      { role: 'student', spd: 1.55, wps: [[246, -14], [246, -96], [246, -172], [286, -172], [246, -172]] },
      { role: 'faculty', spd: 1.32, wps: [[292, -154], [336, -154], [336, -198], [292, -198]] },
    ];
    academicLoops.forEach((cfg) => this._addPatrolNPC(cfg.role, cfg.wps, cfg.spd, seed++));

    // 2. Hostels, Foodys, Greenos & Bus Stop Pedestrian Life
    const lifestyleLoops = [
      { role: 'student', spd: 1.48, wps: [[212, -24], [250, -24], [250, -68], [214, -68]] },
      { role: 'hostel', spd: 1.4, wps: [[438, -178], [516, -178], [516, -214], [438, -214]] },
      { role: 'hostel', spd: 1.46, wps: [[526, -178], [592, -178], [592, -214], [526, -214]] },
      { role: 'hostel', spd: 1.42, wps: [[606, -220], [662, -220], [662, -174], [606, -174]] },
      { role: 'hostel', spd: 1.45, wps: [[684, -220], [748, -220], [748, -174], [684, -174]] },
      { role: 'student', spd: 1.58, wps: [[336, -198], [336, -234], [410, -234], [410, -198]] },
      { role: 'library', spd: 1.35, wps: [[412, -220], [452, -220], [488, -220], [412, -220]] },
    ];
    lifestyleLoops.forEach((cfg) => this._addPatrolNPC(cfg.role, cfg.wps, cfg.spd, seed++));

    // 3. Patrol Security Officers & Cleaning Staff across major gates and walkways
    const patrolGuards = [
      [[-10, 40], [10, 40], [10, 22], [-10, 22]],
      [[58, -18], [130, -18], [130, -26], [58, -26]],
      [[326, -198], [352, -198], [352, -172], [326, -172]],
      [[598, -220], [648, -220], [648, -214], [598, -214]],
      [[308, -278], [352, -278], [352, -244], [308, -244]],
    ];
    patrolGuards.forEach((wps) => this._addPatrolNPC('security', wps, 1.15, seed++));

    const cleaningCrews = [
      [[-24, -15], [32, -15], [32, -19], [-24, -19]],
      [[240, -16], [240, -76], [244, -76], [244, -16]],
      [[446, -219], [520, -219], [520, -223], [446, -223]],
      [[290, -244], [392, -244], [392, -249], [290, -249]],
    ];
    cleaningCrews.forEach((wps) => this._addPatrolNPC('cleaning', wps, 0.92, seed++));

    // 4. Sports Athletes Jogging the 400m Track Oval & Courts
    const trackCenter = { x: 32, z: -304 };
    for (let j = 0; j < 5; j++) {
      const a0 = (j / 5) * Math.PI * 2;
      const wps = [];
      for (let s = 0; s < 12; s++) {
        const a = a0 + (s / 12) * Math.PI * 2;
        wps.push([trackCenter.x + Math.cos(a) * 58, trackCenter.z + Math.sin(a) * 32]);
      }
      this._addPatrolNPC('sports', wps, 3.35 + (j % 3) * 0.3, seed++);
    }
    this._addPatrolNPC('sports', [[278, -252], [322, -252], [322, -280], [278, -280]], 2.6, seed++);
    this._addPatrolNPC('sports', [[16, -152], [48, -152], [48, -172], [16, -172]], 2.4, seed++);

    // 5. Standing Campus Conversation Clusters near Plazas, Cafes, & Hostels
    this._addGroupCircle(-16, 12, ['student', 'student', 'faculty'], 10);
    this._addGroupCircle(76, -22, ['library', 'student', 'student'], 20);
    this._addGroupCircle(238, -32, ['student', 'student', 'hostel'], 30);
    this._addGroupCircle(338, -205, ['student', 'faculty', 'student'], 40);
    this._addGroupCircle(635, -214, ['hostel', 'hostel', 'student'], 50);
    this._addGroupCircle(714, -213, ['hostel', 'hostel', 'hostel'], 60);
    this._addGroupCircle(338, -280, ['sports', 'sports', 'student'], 70, 'male');

    // 6. Boys-Only Students & Residents at One Food World, Enzo, Men's Hostels (MH A-T), & Tunnel Walkway
    const boysHostelLoops = [
      { role: 'student', spd: 1.48, wps: [[14, -322], [38, -322], [38, -356], [14, -356]] },       // One Food World Plaza
      { role: 'hostel', spd: 1.52, wps: [[278, -326], [306, -326], [306, -364], [278, -364]] },    // Enzo & Chota Dhobi
      { role: 'hostel', spd: 1.45, wps: [[46, -374], [126, -374], [126, -424], [46, -424]] },      // MH A & Generator Rd
      { role: 'hostel', spd: 1.44, wps: [[138, -374], [228, -374], [228, -424], [138, -424]] },    // MH C & RG Mart
      { role: 'hostel', spd: 1.5, wps: [[250, -374], [340, -374], [340, -424], [250, -424]] },     // MH D & Just Bake
      { role: 'student', spd: 1.54, wps: [[360, -374], [452, -374], [452, -458], [360, -458]] },   // MH E & MH G Hostels
      { role: 'hostel', spd: 1.48, wps: [[612, -286], [732, -286], [858, -286], [732, -286]] },    // MH K, L, M & P Breezeway
      { role: 'hostel', spd: 1.46, wps: [[828, -320], [828, -390], [844, -390], [844, -320]] },    // P-Q Tree Boulevard
      { role: 'student', spd: 1.58, wps: [[-59.85, -226], [-59.85, -278]] },                       // Chandra Subway Pedestrian Walkway (North/South)
      { role: 'hostel', spd: 1.55, wps: [[-59.85, -276], [-59.85, -226]] },                        // Chandra Subway Pedestrian Return
      { role: 'student', spd: 1.54, wps: [[954.8, -229], [954.8, -245], [954.8, -262], [954.8, -278]] }, // Tin-Box Stairs -> Deep S1 Walkway
      { role: 'hostel', spd: 1.52, wps: [[954.8, -278], [954.8, -262], [954.8, -245], [954.8, -229]] },  // Tin-Box Stairs Return
    ];
    boysHostelLoops.forEach((cfg) => this._addPatrolNPC(cfg.role, cfg.wps, cfg.spd, seed++, 'male'));

    this._addGroupCircle(24, -334, ['student', 'hostel', 'student'], 80, 'male');   // Outside One Food World
    this._addGroupCircle(282, -352, ['student', 'hostel', 'student'], 90, 'male');  // Outside Enzo
    this._addGroupCircle(185, -402, ['hostel', 'hostel', 'student'], 100, 'male');  // MH C Courtyard Rd
    this._addGroupCircle(894, -306, ['hostel', 'student', 'hostel'], 110, 'male');  // Chillout Plaza
  }

  /**
   * Seats uniformed male VIT Drivers inside every AI bus, shuttle bus, taxi, and auto rickshaw.
   */
  attachBusDrivers(aiBusManager) {
    if (!aiBusManager || !aiBusManager.buses) return;
    aiBusManager.buses.forEach((bus, idx) => {
      const driver = createCampusNPC('bus_driver', idx + 1, true, 'male');
      const off = bus.driverSeatOffset || [-0.66, 0.96, 3.55];
      driver.root.position.set(off[0], off[1], off[2]);
      if (bus.driverScale && bus.driverScale !== 1.0) {
        driver.root.scale.multiplyScalar(bus.driverScale);
      }
      bus.built.tiltGroup.add(driver.root);
      this.busDrivers.push({ driver, bus });
    });
  }

  /**
   * Lazily spawns lightweight interior NPCs when the player enters a building.
   */
  ensureInteriorCrowd(interiorId, group) {
    if (this.interiorCrowds.has(interiorId)) return this.interiorCrowds.get(interiorId);
    const list = [];
    const specsByInterior = {
      mgrBlock: [
        { role: 'security', x: -2.6, y: 0, z: 16, ry: 0.4 },
        { role: 'faculty', x: 3.8, y: 0, z: 6, ry: -0.6 },
        { role: 'student', x: -3.2, y: 0, z: -2, ry: 1.2 },
      ],
      library: [
        { role: 'library', x: -4.2, y: 0, z: 8, ry: 0.9 },
        { role: 'library', x: 4.2, y: 0, z: -4, ry: -1.1 },
        { role: 'student', x: 0, y: 4.2, z: -3, ry: Math.PI },
      ],
      technologyTower: [
        { role: 'security', x: -4.2, y: 0, z: 13.5, ry: 0.6 },
        { role: 'student', x: -8, y: 0, z: 0, ry: Math.PI / 2 },
        { role: 'faculty', x: 10, y: 0, z: 0, ry: -Math.PI / 2 },
      ],
      sportsArena: [
        { role: 'sports', x: -5, y: 0, z: 18, ry: 0.3 },
        { role: 'sports', x: 6, y: 0, z: -2, ry: -0.7 },
      ],
      vitGym: [
        { role: 'sports', x: 4, y: 0, z: 3, ry: -0.4 },
        { role: 'sports', x: -5, y: 0, z: -6, ry: 0.8 },
      ],
      hospital: [
        { role: 'faculty', x: 2.2, y: 0, z: 6, ry: -0.5 },
        { role: 'security', x: -3.2, y: 0, z: 9, ry: 0.4 },
      ],
    };

    const specs = specsByInterior[interiorId] || [
      { role: 'student', x: -2.2, y: 0, z: 3.5, ry: 0.5 },
    ];
    specs.forEach((sp, i) => {
      const npc = createCampusNPC(sp.role, i + interiorId.length, false);
      npc.root.position.set(sp.x, sp.y, sp.z);
      npc.root.rotation.y = sp.ry;
      group.add(npc.root);
      list.push({ ...npc, baseYaw: sp.ry, phase: i * 1.4 });
    });

    this.interiorCrowds.set(interiorId, list);
    return list;
  }

  getNearbyInteractables(playerPos, isExterior, activeInteriorId, maxDist = 3.1) {
    let best = null;
    let bestD = maxDist;
    const pool = isExterior ? this.npcs : this.interiorCrowds.get(activeInteriorId) || [];

    for (let i = 0; i < pool.length; i++) {
      const n = pool[i];
      if (!n.root.visible) continue;
      const wp = n.root.position;
      const d = Math.hypot(wp.x - playerPos.x, wp.z - playerPos.z);
      if (d < bestD && Math.abs(wp.y - playerPos.y) < 2.2) {
        bestD = d;
        best = n;
      }
    }
    return best;
  }

  setVisible(visible) {
    this.group.visible = visible;
  }

  update(dt, playerPos, isExterior = true, activeInteriorId = null) {
    this._tick++;
    const clampedDt = Math.min(dt, 0.05);

    // Subtle steering motion on AI Bus Drivers inside moving coaches
    for (let i = 0; i < this.busDrivers.length; i++) {
      const { driver, bus } = this.busDrivers[i];
      driver.armL.rotation.z = THREE.MathUtils.clamp(-bus.turnSignal * 0.14, -0.22, 0.22);
      driver.armR.rotation.z = THREE.MathUtils.clamp(-bus.turnSignal * 0.14, -0.22, 0.22);
    }

    if (!isExterior) {
      const crowd = this.interiorCrowds.get(activeInteriorId) || [];
      for (let i = 0; i < crowd.length; i++) {
        const n = crowd[i];
        n.phase += clampedDt * 1.8;
        n.head.rotation.y = Math.sin(n.phase) * 0.28;
        n.armR.rotation.x = -0.06 + Math.sin(n.phase * 1.4) * 0.08;
      }
      return;
    }

    for (let i = 0; i < this.npcs.length; i++) {
      const n = this.npcs[i];
      const dist = playerPos
        ? Math.hypot(n.root.position.x - playerPos.x, n.root.position.z - playerPos.z)
        : 20;

      // Distance LOD Tier 3: Cull beyond 76m
      if (dist > 76) {
        n.root.visible = false;
        continue;
      }
      n.root.visible = true;

      // Shadow culling beyond 24m
      const wantShadow = dist < 24;
      if (n.castShadowsActive !== wantShadow) {
        n.castShadowsActive = wantShadow;
        if (!n._shadowCasters) {
          n._shadowCasters = [];
          n.root.traverse((o) => {
            if (o.isMesh && o.castShadow) n._shadowCasters.push(o);
          });
        }
        for (let c = 0; c < n._shadowCasters.length; c++) {
          n._shadowCasters[c].castShadow = wantShadow;
        }
      }

      // LOD Tier 2 (58m..76m): update position every 4 frames, skip bone animation
      if (dist > 58) {
        n.lodAccum += clampedDt;
        if ((this._tick + i) % 4 !== 0) continue;
        this._advanceWalker(n, n.lodAccum, false);
        n.lodAccum = 0;
        continue;
      }

      // LOD Tier 1 (32m..58m): 2x throttled animation
      if (dist > 32) {
        n.lodAccum += clampedDt;
        if ((this._tick + i) % 2 !== 0) continue;
        this._advanceWalker(n, n.lodAccum, true);
        n.lodAccum = 0;
        continue;
      }

      // LOD Tier 0 (<32m): full 60fps animation + subtle yield/glance toward nearby player
      this._advanceWalker(n, clampedDt, true, playerPos, dist);
    }
  }

  _advanceWalker(n, dt, animateLimbs, playerPos = null, playerDist = 99) {
    if (n.mode === 'group') {
      if (!animateLimbs) return;
      n.phase += dt * 2.1;
      n.head.rotation.y = Math.sin(n.phase) * 0.32;
      n.armR.rotation.x = -0.35 + Math.sin(n.phase * 1.6) * 0.18;
      n.armL.rotation.x = -0.18 + Math.cos(n.phase * 1.2) * 0.1;
      return;
    }

    // Pause briefly if player walks right in front of close walker
    if (playerPos && playerDist < 2.1) {
      n.legL.rotation.x *= 0.85;
      n.legR.rotation.x *= 0.85;
      n.armL.rotation.x *= 0.85;
      n.armR.rotation.x *= 0.85;
      const toPlayerYaw = Math.atan2(playerPos.x - n.root.position.x, playerPos.z - n.root.position.z);
      n.root.rotation.y = toPlayerYaw;
      return;
    }

    const wp = n.waypoints[n.wpIndex];
    const dx = wp[0] - n.root.position.x;
    const dz = wp[1] - n.root.position.z;
    const d = Math.hypot(dx, dz);

    if (d < 0.65) {
      n.wpIndex = (n.wpIndex + 1) % n.waypoints.length;
    } else {
      const vx = (dx / d) * n.speed * dt;
      const vz = (dz / d) * n.speed * dt;
      n.root.position.x += vx;
      n.root.position.z += vz;
      n.root.position.y = sampleWalkwayY(n.root.position.x, n.root.position.z, n.root.position.y);
      n.root.rotation.y = Math.atan2(dx, dz);
    }

    if (animateLimbs) {
      const freq = n.mode === 'jog' ? 8.2 : 4.8;
      const amp = n.mode === 'jog' ? 0.68 : 0.44;
      n.phase += dt * freq;
      const swing = Math.sin(n.phase) * amp;
      n.legL.rotation.x = swing;
      n.legR.rotation.x = -swing;
      if (n.mode === 'jog') {
        n.armL.rotation.x = -swing * 0.9 - 0.35;
        n.armR.rotation.x = swing * 0.9 - 0.35;
        n.torsoPivot.position.y = 0.92 + Math.abs(Math.sin(n.phase)) * 0.045;
      } else {
        n.armL.rotation.x = -swing * 0.7;
        n.armR.rotation.x = swing * 0.7;
      }
    }
  }
}
