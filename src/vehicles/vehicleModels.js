import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createContactShadowTexture } from '../core/textures.js';
import { batchGroupStaticMeshes } from '../core/optimizer.js';
import { VEHICLE_CATALOG, resolveVehicleProfile } from './vehicleCatalog.js';

function safeCanvas(width, height) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  return c;
}

function addContactShadow(parent, w, d) {
  const ao = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  ao.rotation.x = -Math.PI / 2;
  ao.position.y = 0.014;
  parent.add(ao);
}

/**
 * Shared automotive rim & tire builder with 5 distinct spoke geometries:
 * 'y5' (supercar Y-spoke), 'track10' (GT3 10-spoke), 'turbine' (EV aero),
 * 'wire' (classic GT spoke), 'rugged' (SUV 6-spoke), 'heavy' (bus steel).
 */
export function createDetailedWheel(radius, width, rimStyle = 'y5', rimColor = 0xdbe2ea, caliperColor = 0xdc2626) {
  const wheel = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.78, metalness: 0.08 });
  const rimMat = new THREE.MeshStandardMaterial({
    color: rimColor,
    roughness: rimStyle === 'wire' ? 0.14 : 0.22,
    metalness: 0.88,
  });
  const rotorMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.3, metalness: 0.88 });
  const hubMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.75 });

  // Outer tire barrel + curved tread sidewall
  const tread = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.96, radius * 0.96, width * 0.9, 26),
    tireMat
  );
  tread.rotation.z = Math.PI / 2;
  tread.castShadow = true;

  const sidewall = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.79, Math.min(width * 0.44, radius * 0.21), 10, 26),
    tireMat
  );
  sidewall.rotation.y = Math.PI / 2;

  const rimRadius = rimStyle === 'heavy' ? radius * 0.54 : radius * 0.64;
  const barrel = new THREE.Mesh(new THREE.TorusGeometry(rimRadius, radius * 0.05, 8, 24), rimMat);
  barrel.rotation.y = Math.PI / 2;

  const spokeCount =
    rimStyle === 'track10' ? 10 : rimStyle === 'wire' ? 14 : rimStyle === 'turbine' ? 8 : rimStyle === 'rugged' ? 6 : 5;
  const spokeThickness = rimStyle === 'wire' ? radius * 0.032 : rimStyle === 'rugged' ? radius * 0.095 : radius * 0.068;
  const spokeLen = rimRadius * 0.88;
  const spokeGeo = new THREE.BoxGeometry(width * 0.64, spokeLen, spokeThickness);

  for (let i = 0; i < spokeCount; i++) {
    const a = (i / spokeCount) * Math.PI * 2;
    if (rimStyle === 'y5') {
      [-0.14, 0.14].forEach((spread) => {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(width * 0.62, spokeLen * 0.92, spokeThickness * 0.7), rimMat);
        sp.position.set(0, Math.cos(a + spread) * spokeLen * 0.48, Math.sin(a + spread) * spokeLen * 0.48);
        sp.rotation.x = a + spread;
        wheel.add(sp);
      });
    } else if (rimStyle === 'turbine') {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(width * 0.7, spokeLen * 0.9, radius * 0.1), rimMat);
      blade.position.set(0, Math.cos(a) * spokeLen * 0.48, Math.sin(a) * spokeLen * 0.48);
      blade.rotation.x = a + 0.32;
      blade.rotation.y = 0.28;
      wheel.add(blade);
    } else {
      const sp = new THREE.Mesh(spokeGeo, rimMat);
      sp.position.set(0, Math.cos(a) * spokeLen * 0.48, Math.sin(a) * spokeLen * 0.48);
      sp.rotation.x = a;
      wheel.add(sp);
    }
  }

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.2, radius * 0.2, width + 0.025, 16), hubMat);
  hub.rotation.z = Math.PI / 2;

  const rotor = new THREE.Mesh(new THREE.CylinderGeometry(rimRadius * 0.78, rimRadius * 0.78, 0.022, 18), rotorMat);
  rotor.rotation.z = Math.PI / 2;
  rotor.position.x = -width * 0.18;

  wheel.add(tread, sidewall, barrel, hub, rotor);

  if (caliperColor != null && rimStyle !== 'heavy') {
    const cal = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, rimRadius * 0.42, rimRadius * 0.26),
      new THREE.MeshStandardMaterial({ color: caliperColor, roughness: 0.35, metalness: 0.45 })
    );
    cal.position.set(-width * 0.18, rimRadius * 0.35, -rimRadius * 0.35);
    wheel.add(cal);
  }

  return wheel;
}

/**
 * Live instrument cluster canvas updater for first-person cockpit & bus cabs.
 */
function createInstrumentClusterController(style = 'sport', redlineRpm = 8000) {
  const canvas = safeCanvas(256, 128);
  if (!canvas) {
    return {
      texture: null,
      update: () => {},
    };
  }
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;

  let lastKey = '';
  const render = (speedKmh = 0, rpmNorm = 0.12, gear = 'N', leftInd = false, rightInd = false, headlights = false) => {
    const spd = Math.round(Math.abs(speedKmh));
    const rpmQ = Math.round(rpmNorm * 32);
    const key = `${spd}|${rpmQ}|${gear}|${leftInd ? 1 : 0}|${rightInd ? 1 : 0}|${headlights ? 1 : 0}`;
    if (key === lastKey) return;
    lastKey = key;

    ctx.fillStyle = style === 'classic' ? '#1c1917' : '#090e1a';
    ctx.fillRect(0, 0, 256, 128);

    // Outer bezel border
    ctx.strokeStyle = style === 'ev' ? '#0ea5e9' : style === 'classic' ? '#d97706' : '#334155';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, 248, 120);

    // Left Gauge: Speedometer dial
    const cxL = 62;
    const cy = 68;
    const r = 42;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cxL, cy, r, Math.PI * 0.78, Math.PI * 2.22);
    ctx.stroke();

    const spdRatio = Math.min(1, spd / 160);
    ctx.strokeStyle = style === 'ev' ? '#38bdf8' : '#22d3ee';
    ctx.beginPath();
    ctx.arc(cxL, cy, r, Math.PI * 0.78, Math.PI * (0.78 + 1.44 * spdRatio));
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 24px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(spd), cxL, cy + 7);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px sans-serif';
    ctx.fillText('KM/H', cxL, cy + 23);

    // Center Gear & Turn Arrows
    ctx.fillStyle = leftInd ? '#22c55e' : '#1e293b';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('◀', 110, 26);
    ctx.fillStyle = rightInd ? '#22c55e' : '#1e293b';
    ctx.fillText('▶', 146, 26);

    ctx.fillStyle = headlights ? '#38bdf8' : '#334155';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('HD', 128, 26);

    ctx.fillStyle = gear === 'R' ? '#ef4444' : '#facc15';
    ctx.font = 'bold 28px monospace';
    ctx.fillText(String(gear), 128, 74);
    ctx.fillStyle = '#64748b';
    ctx.font = '9px sans-serif';
    ctx.fillText('GEAR', 128, 90);

    // Right Gauge: Tachometer / Power dial
    const cxR = 194;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cxR, cy, r, Math.PI * 0.78, Math.PI * 2.22);
    ctx.stroke();

    const clampedRpm = Math.max(0.05, Math.min(1, rpmNorm));
    ctx.strokeStyle = clampedRpm > 0.82 ? '#ef4444' : style === 'ev' ? '#10b981' : '#f59e0b';
    ctx.beginPath();
    ctx.arc(cxR, cy, r, Math.PI * 0.78, Math.PI * (0.78 + 1.44 * clampedRpm));
    ctx.stroke();

    const rpmVal = Math.round((clampedRpm * redlineRpm) / 100) / 10;
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 19px monospace';
    ctx.fillText(style === 'ev' ? `${Math.round(clampedRpm * 100)}%` : `${rpmVal.toFixed(1)}k`, cxR, cy + 6);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px sans-serif';
    ctx.fillText(style === 'ev' ? 'PWR' : 'RPM', cxR, cy + 23);

    tex.needsUpdate = true;
  };

  render(0, 0.1, 'N', false, false, false);
  return { texture: tex, update: render };
}

function createSideSignTexture(line1, line2, fleetNo = 'VIT-01', bgColor = '#f4b400') {
  const canvas = safeCanvas(512, 128);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 128);
  // Navy & white VIT heritage coach stripe
  ctx.fillStyle = '#132a4a';
  ctx.fillRect(0, 14, 512, 42);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 58, 512, 6);

  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(line1, 18, 44);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(line2, 18, 96);

  ctx.fillStyle = '#132a4a';
  ctx.fillRect(392, 70, 102, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(fleetNo, 443, 94);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBusDestTexture(text = 'MAIN GATE • MGR • TT • HOSTELS', routeCode = 'VIT-01') {
  const canvas = safeCanvas(512, 96);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 508, 92);
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${routeCode}  ${text}`, 256, 60);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGrilleTexture(pattern = 'hex') {
  const canvas = safeCanvas(256, 128);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = pattern === 'slat' ? '#94a3b8' : '#334155';
  ctx.lineWidth = pattern === 'slat' ? 4 : 2;
  if (pattern === 'slat') {
    for (let y = 12; y < 120; y += 16) {
      ctx.beginPath();
      ctx.moveTo(4, y);
      ctx.lineTo(252, y);
      ctx.stroke();
    }
  } else {
    for (let x = -16; x < 272; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 64, 128);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 64, 0);
      ctx.lineTo(x, 128);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createExtrudedSidePanel(pts, thickness, material) {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.024,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -thickness / 2);
  geo.rotateY(-Math.PI / 2); // Local +Z becomes forward!
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Archetype styling & silhouette definitions for the 8 distinct Cars / Supercars.
 * Every archetype produces different proportions, roofline, aero appendages,
 * headlights, taillights, grille, wheels, and interior cockpit details.
 */
const CAR_DESIGN_SPECS = {
  supercar_italian: {
    rimStyle: 'y5',
    caliper: 0xdc2626,
    hoodHeight: 0.56,
    roofHeight: 1.13,
    beltHeight: 0.72,
    hoodTipZ: 2.22,
    windBaseZ: 0.84,
    roofFrontZ: 0.14,
    roofBackZ: -0.62,
    tailZ: -2.22,
    floorY: 0.2,
    cabinW: 1.46,
    wheelZ: [1.34, -1.34],
    wheelX: 0.9,
    headlightStyle: 'twin_blade',
    tailStyle: 'quad_halo',
    grilleStyle: 'split_intake',
    exhaust: 'quad_round',
    wing: 'low_spoiler',
    midEngineGlass: true,
    clusterStyle: 'sport',
  },
  racing_coupe: {
    rimStyle: 'track10',
    caliper: 0xfacc15,
    hoodHeight: 0.62,
    roofHeight: 1.2,
    beltHeight: 0.78,
    hoodTipZ: 2.2,
    windBaseZ: 0.72,
    roofFrontZ: 0.06,
    roofBackZ: -0.68,
    tailZ: -2.18,
    floorY: 0.22,
    cabinW: 1.48,
    wheelZ: [1.32, -1.32],
    wheelX: 0.92,
    headlightStyle: 'gt3_quad',
    tailStyle: 'strip_gt',
    grilleStyle: 'wide_race',
    exhaust: 'dual_center',
    wing: 'gt3_swan',
    hoodVents: true,
    clusterStyle: 'sport',
  },
  sports_sedan: {
    rimStyle: 'y5',
    caliper: 0x2563eb,
    hoodHeight: 0.74,
    roofHeight: 1.37,
    beltHeight: 0.86,
    hoodTipZ: 2.34,
    windBaseZ: 0.78,
    roofFrontZ: 0.18,
    roofBackZ: -0.94,
    tailZ: -2.34,
    floorY: 0.26,
    cabinW: 1.46,
    wheelZ: [1.41, -1.41],
    wheelX: 0.89,
    headlightStyle: 'laser_bar',
    tailStyle: 'L_sedan',
    grilleStyle: 'kidney',
    exhaust: 'quad_split',
    wing: 'lip',
    fourDoor: true,
    clusterStyle: 'sport',
  },
  hypercar: {
    rimStyle: 'track10',
    caliper: 0xf97316,
    hoodHeight: 0.5,
    roofHeight: 1.07,
    beltHeight: 0.68,
    hoodTipZ: 2.3,
    windBaseZ: 0.92,
    roofFrontZ: 0.22,
    roofBackZ: -0.56,
    tailZ: -2.28,
    floorY: 0.17,
    cabinW: 1.38,
    wheelZ: [1.38, -1.36],
    wheelX: 0.95,
    headlightStyle: 'razor_slit',
    tailStyle: 'x_blade',
    grilleStyle: 'venturi',
    exhaust: 'center_hex',
    wing: 'hyper_active',
    sharkFin: true,
    clusterStyle: 'sport',
  },
  premium_suv: {
    rimStyle: 'rugged',
    caliper: 0xb91c1c,
    hoodHeight: 1.02,
    roofHeight: 1.74,
    beltHeight: 1.08,
    hoodTipZ: 2.36,
    windBaseZ: 0.76,
    roofFrontZ: 0.22,
    roofBackZ: -1.68,
    tailZ: -2.38,
    floorY: 0.36,
    cabinW: 1.54,
    wheelZ: [1.43, -1.43],
    wheelX: 0.94,
    headlightStyle: 'matrix_suv',
    tailStyle: 'tall_pillar',
    grilleStyle: 'slat_bold',
    exhaust: 'dual_rect',
    wing: 'roof_rails',
    fourDoor: true,
    clusterStyle: 'sport',
  },
  luxury_ev: {
    rimStyle: 'turbine',
    caliper: 0x06b6d4,
    hoodHeight: 0.72,
    roofHeight: 1.34,
    beltHeight: 0.85,
    hoodTipZ: 2.32,
    windBaseZ: 0.86,
    roofFrontZ: 0.14,
    roofBackZ: -1.12,
    tailZ: -2.32,
    floorY: 0.24,
    cabinW: 1.48,
    wheelZ: [1.42, -1.42],
    wheelX: 0.9,
    headlightStyle: 'ev_drl_bar',
    tailStyle: 'full_lightbar',
    grilleStyle: 'ev_flush',
    exhaust: 'none',
    wing: 'lip',
    panoramicRoof: true,
    clusterStyle: 'ev',
  },
  classic_sports: {
    rimStyle: 'wire',
    caliper: null,
    hoodHeight: 0.68,
    roofHeight: 1.22,
    beltHeight: 0.76,
    hoodTipZ: 2.15,
    windBaseZ: 0.42,
    roofFrontZ: -0.05,
    roofBackZ: -0.92,
    tailZ: -2.12,
    floorY: 0.24,
    cabinW: 1.34,
    wheelZ: [1.26, -1.28],
    wheelX: 0.83,
    headlightStyle: 'round_chrome',
    tailStyle: 'round_classic',
    grilleStyle: 'chrome_oval',
    exhaust: 'dual_chrome',
    wing: 'none',
    chromeBumpers: true,
    clusterStyle: 'classic',
  },
  modern_hatch: {
    rimStyle: 'y5',
    caliper: 0xef4444,
    hoodHeight: 0.74,
    roofHeight: 1.4,
    beltHeight: 0.88,
    hoodTipZ: 1.98,
    windBaseZ: 0.68,
    roofFrontZ: 0.1,
    roofBackZ: -1.48,
    tailZ: -1.96,
    floorY: 0.25,
    cabinW: 1.42,
    wheelZ: [1.24, -1.24],
    wheelX: 0.85,
    headlightStyle: 'hatch_drl',
    tailStyle: 'boomerang',
    grilleStyle: 'honeycomb',
    exhaust: 'dual_round',
    wing: 'hatch_spoiler',
    fourDoor: true,
    clusterStyle: 'sport',
  },
};

function createInteriorCockpit(archetypeId, spec, profile, width, woodWheel = false) {
  const interior = new THREE.Group();
  const dashMat = new THREE.MeshStandardMaterial({ color: 0x161b24, roughness: 0.62, metalness: 0.12 });
  const trimMat = new THREE.MeshStandardMaterial({
    color: archetypeId === 'luxury_ev' ? 0xdbeafe : 0x334155,
    roughness: 0.3,
    metalness: 0.68,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: archetypeId === 'classic_sports' ? 0x7c2d12 : 0x1f2530,
    roughness: 0.68,
  });
  const pedalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 });

  const cw = spec.cabinW - 0.1;
  const fy = spec.floorY;
  const driverX = -0.36;
  const seatZ = profile.seats[0]?.offset[2] ?? 0.1;
  const dashZ = spec.windBaseZ - 0.12;
  const dashY = fy + 0.44;

  // 1. Hollow Cabin Floorpan + Center Transmission Console + Gear Shifter
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(cw, 0.06, spec.windBaseZ - spec.roofBackZ + 0.55),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 })
  );
  floor.position.set(0, fy, (spec.windBaseZ + spec.roofBackZ) * 0.5 - 0.1);

  const consoleBox = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.28, 1.15, 2, 0.04), dashMat);
  consoleBox.position.set(0, fy + 0.16, seatZ + 0.24);
  const shifterStalk = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.16, 8), pedalMat);
  shifterStalk.position.set(0, fy + 0.36, seatZ + 0.34);
  const shifterKnob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), trimMat);
  shifterKnob.position.set(0, fy + 0.44, seatZ + 0.34);

  // Center Infotainment Display
  const centerScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.13),
    new THREE.MeshBasicMaterial({ color: 0x0ea5e9 })
  );
  centerScreen.position.set(0, dashY + 0.08, dashZ - 0.09);
  centerScreen.rotation.y = Math.PI;
  centerScreen.rotation.x = 0.22;

  // 2. Sculpted Full-Width Dashboard + Illuminated Gauge Hood
  const dashBody = new THREE.Mesh(new RoundedBoxGeometry(cw - 0.02, 0.24, 0.34, 3, 0.05), dashMat);
  dashBody.position.set(0, dashY, dashZ);

  const clusterHood = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.16, 0.14, 2, 0.04), dashMat);
  clusterHood.position.set(driverX, dashY + 0.12, dashZ - 0.06);

  const clusterCtrl = createInstrumentClusterController(spec.clusterStyle, profile.redlineRpm);
  const clusterPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.31, 0.13),
    new THREE.MeshBasicMaterial({
      map: clusterCtrl.texture,
      color: 0xffffff,
    })
  );
  clusterPlane.position.set(driverX, dashY + 0.12, dashZ - 0.135);
  clusterPlane.rotation.y = Math.PI;

  // 3. Steering Column + Detailed Rotating Steering Wheel
  const steerPivot = new THREE.Group();
  steerPivot.position.set(driverX, dashY + 0.07, dashZ - 0.22);
  const colTilt = new THREE.Group();
  colTilt.rotation.x = 0.34;
  steerPivot.add(colTilt);

  const steeringWheel = new THREE.Group();
  colTilt.add(steeringWheel);

  const wheelRimMat = woodWheel
    ? new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.28, metalness: 0.15 })
    : new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.022, 10, 26), wheelRimMat);
  const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.04, 14), dashMat);
  wheelHub.rotation.x = Math.PI / 2;
  steeringWheel.add(rim, wheelHub);
  [-Math.PI / 2, 0, Math.PI / 2].forEach((ang, idx) => {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.15, 0.016), trimMat);
    spoke.position.set(Math.sin(ang) * 0.078, idx === 1 ? -0.078 : 0, 0);
    spoke.rotation.z = idx === 1 ? 0 : Math.PI / 2;
    steeringWheel.add(spoke);
  });
  const logoBadge = new THREE.Mesh(
    new THREE.CircleGeometry(0.018, 12),
    new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  );
  logoBadge.position.z = -0.022;
  logoBadge.rotation.y = Math.PI;
  steeringWheel.add(logoBadge);

  // 4. Aluminum Foot Pedals (Throttle + Brake)
  [-0.08, 0.06].forEach((px, idx) => {
    const pedal = new THREE.Mesh(new THREE.BoxGeometry(idx === 0 ? 0.08 : 0.055, 0.12, 0.018), pedalMat);
    pedal.position.set(driverX + px, fy + 0.14, dashZ + 0.04);
    pedal.rotation.x = -0.45;
    interior.add(pedal);
  });

  // 5. Bucket Seats (Driver + Co-driver + Rear Bench if 4-door)
  const makeSeat = (sx, sz) => {
    const sg = new THREE.Group();
    sg.position.set(sx, fy + 0.06, sz);
    const cushion = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.12, 0.48, 2, 0.04), leatherMat);
    cushion.position.set(0, 0.08, 0.06);
    const backrest = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.56, 0.11, 2, 0.04), leatherMat);
    backrest.position.set(0, 0.38, -0.14);
    backrest.rotation.x = -0.18;
    const headrest = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.18, 0.09, 2, 0.03), leatherMat);
    headrest.position.set(0, 0.72, -0.2);
    sg.add(cushion, backrest, headrest);
    return sg;
  };

  interior.add(makeSeat(driverX, seatZ), makeSeat(-driverX, seatZ));
  if (spec.fourDoor) {
    const rearBench = new THREE.Mesh(new RoundedBoxGeometry(cw - 0.14, 0.14, 0.46, 2, 0.04), leatherMat);
    rearBench.position.set(0, fy + 0.16, seatZ - 0.78);
    const rearBack = new THREE.Mesh(new RoundedBoxGeometry(cw - 0.14, 0.54, 0.12, 2, 0.04), leatherMat);
    rearBack.position.set(0, fy + 0.44, seatZ - 1.0);
    rearBack.rotation.x = -0.16;
    interior.add(rearBench, rearBack);
  }

  // 6. Interior Rearview Mirror & Subtle Dome Lamp
  const rearMirror = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.055, 0.025, 2, 0.01), dashMat);
  rearMirror.position.set(0, spec.roofHeight - 0.13, spec.roofFrontZ - 0.04);
  const domeLampMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfef08a,
    emissiveIntensity: 0.25,
  });
  const domeLamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.022, 0.08), domeLampMat);
  domeLamp.position.set(0, spec.roofHeight - 0.06, seatZ + 0.05);

  interior.add(floor, consoleBox, shifterStalk, shifterKnob, centerScreen, dashBody, clusterHood, clusterPlane, steerPivot, rearMirror, domeLamp);

  return { interior, steeringWheel, clusterCtrl, domeLampMat };
}

/**
 * Builds one of the 8 distinct AAA Car / Supercar archetypes with full exterior contours,
 * clear glass cockpit, rotating multi-spoke rims, glowing lights, exhausts & cockpit interior.
 */
export function createDetailedCarArchetype(archetypeId, colorHex) {
  const profile = resolveVehicleProfile(archetypeId);
  const spec = CAR_DESIGN_SPECS[profile.id] || CAR_DESIGN_SPECS.sports_sedan;
  const chosenColor = colorHex ?? profile.colors[0].hex;

  const root = new THREE.Group();
  const tiltGroup = new THREE.Group();
  root.add(tiltGroup);
  addContactShadow(root, profile.width + 0.65, profile.length + 0.65);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: chosenColor,
    roughness: 0.12,
    metalness: 0.58,
    clearcoat: 1.0,
    clearcoatRoughness: 0.035,
    envMapIntensity: 2.35,
  });
  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.36, metalness: 0.5 });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.72, metalness: 0.2 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.14, metalness: 0.94 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x112438,
    roughness: 0.05,
    metalness: 0.14,
    transparent: true,
    opacity: 0.28,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.2,
    depthWrite: false,
  });
  const grilleMat = new THREE.MeshStandardMaterial({
    map: createGrilleTexture(spec.grilleStyle === 'slat_bold' || spec.grilleStyle === 'chrome_oval' ? 'slat' : 'hex'),
    color: spec.grilleStyle === 'chrome_oval' ? 0xdbe2ea : 0x334155,
    roughness: 0.38,
    metalness: 0.72,
  });

  const headMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xeef6ff,
    emissiveIntensity: 1.4,
    roughness: 0.08,
  });
  const drlMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xe0f2fe,
    emissiveIntensity: 1.6,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    emissive: 0xef4444,
    emissiveIntensity: 0.85,
  });
  const revMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xffffff,
    emissiveIntensity: 0.0,
  });
  const leftIndMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.05,
  });
  const rightIndMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.05,
  });

  const halfW = profile.width * 0.5;
  const fw = spec.wheelZ[0];
  const rw = spec.wheelZ[1];
  const wr = profile.wheelRadius + 0.06;

  // 1. Hollow Sculpted Side Flanks (extruded side silhouette with arched wheel wells!)
  const sidePts = [
    [spec.tailZ + 0.08, spec.floorY + 0.14],
    [rw - wr, spec.floorY + 0.05],
    [rw - wr * 0.72, wr + 0.1],
    [rw + wr * 0.72, wr + 0.1],
    [rw + wr, spec.floorY + 0.04],
    [fw - wr, spec.floorY + 0.04],
    [fw - wr * 0.72, wr + 0.1],
    [fw + wr * 0.72, wr + 0.1],
    [fw + wr, spec.floorY + 0.05],
    [spec.hoodTipZ, spec.floorY + 0.08],
    [spec.hoodTipZ - 0.08, spec.hoodHeight],
    [spec.windBaseZ, spec.beltHeight],
    [spec.roofBackZ, spec.beltHeight + 0.04],
    [spec.tailZ + 0.04, spec.beltHeight - (archetypeId === 'modern_hatch' ? 0.0 : 0.04)],
  ];
  const flankThickness = (profile.width - spec.cabinW) * 0.5 + 0.08;
  [-1, 1].forEach((side) => {
    const flank = createExtrudedSidePanel(sidePts, flankThickness, paintMat);
    flank.position.x = side * (halfW - flankThickness * 0.52);
    tiltGroup.add(flank);

    // Side Aero Skirt & Flush Door Handles
    const skirt = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.09, fw - rw - wr * 1.9, 2, 0.025), carbonMat);
    skirt.position.set(side * (halfW - 0.02), spec.floorY + 0.02, 0);
    const handle = new THREE.Mesh(new RoundedBoxGeometry(0.035, 0.03, 0.16, 2, 0.01), spec.chromeBumpers ? chromeMat : darkTrimMat);
    handle.position.set(side * (halfW + 0.012), spec.beltHeight - 0.06, 0.04);
    tiltGroup.add(skirt, handle);
    if (spec.fourDoor) {
      const handle2 = handle.clone();
      handle2.position.z = -0.68;
      tiltGroup.add(handle2);
    }

    // Side Mirror (arm + sculpted teardrop housing + mirror face)
    const mirrorGroup = new THREE.Group();
    mirrorGroup.position.set(side * (halfW + 0.04), spec.beltHeight + 0.04, spec.windBaseZ - 0.2);
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.035, 0.055), darkTrimMat);
    stalk.position.x = -side * 0.03;
    const shell = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.085, 0.12, 2, 0.03), paintMat);
    shell.position.set(side * 0.05, 0.025, -0.02);
    const glassM = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.065), chromeMat);
    glassM.position.set(side * 0.05, 0.025, -0.085);
    glassM.rotation.y = Math.PI;
    const indPod = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.015, 0.03), side < 0 ? leftIndMat : rightIndMat);
    indPod.position.set(side * 0.07, 0.025, 0.042);
    mirrorGroup.add(stalk, shell, glassM, indPod);
    tiltGroup.add(mirrorGroup);
  });

  // 2. Sculpted Sloped Hood + Nose Fascia + Front Splitter & Grille
  const hoodLen = spec.hoodTipZ - spec.windBaseZ + 0.08;
  const hoodMidZ = (spec.hoodTipZ + spec.windBaseZ) * 0.5;
  const hoodRise = spec.beltHeight - spec.hoodHeight;
  const hood = new THREE.Mesh(new RoundedBoxGeometry(spec.cabinW + 0.14, 0.16, hoodLen, 3, 0.05), paintMat);
  hood.position.set(0, (spec.hoodHeight + spec.beltHeight) * 0.5 - 0.08, hoodMidZ);
  hood.rotation.x = Math.atan2(hoodRise, hoodLen);
  hood.castShadow = true;

  const frontWall = new THREE.Mesh(
    new RoundedBoxGeometry(profile.width - 0.08, spec.hoodHeight - spec.floorY + 0.05, 0.34, 3, 0.06),
    paintMat
  );
  frontWall.position.set(0, (spec.hoodHeight + spec.floorY) * 0.5, spec.hoodTipZ - 0.14);

  const splitter = new THREE.Mesh(new RoundedBoxGeometry(profile.width + 0.05, 0.055, 0.42, 2, 0.02), spec.chromeBumpers ? chromeMat : carbonMat);
  splitter.position.set(0, spec.floorY - 0.01, spec.hoodTipZ - 0.04);

  // Front Grille / Intake Treatment
  if (spec.grilleStyle === 'kidney') {
    [-0.22, 0.22].forEach((gx) => {
      const k = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.2, 0.06, 2, 0.03), grilleMat);
      k.position.set(gx, spec.hoodHeight - 0.14, spec.hoodTipZ + 0.01);
      tiltGroup.add(k);
    });
  } else if (spec.grilleStyle === 'ev_flush') {
    const evMask = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.14, 0.04, 2, 0.02), carbonMat);
    evMask.position.set(0, spec.hoodHeight - 0.12, spec.hoodTipZ + 0.015);
    const evDrl = new THREE.Mesh(new THREE.BoxGeometry(profile.width - 0.26, 0.035, 0.04), drlMat);
    evDrl.position.set(0, spec.hoodHeight - 0.02, spec.hoodTipZ + 0.02);
    tiltGroup.add(evMask, evDrl);
  } else {
    const gw = spec.grilleStyle === 'chrome_oval' ? 0.85 : profile.width * 0.68;
    const grille = new THREE.Mesh(new RoundedBoxGeometry(gw, 0.22, 0.06, 2, 0.03), grilleMat);
    grille.position.set(0, spec.hoodHeight - 0.16, spec.hoodTipZ + 0.01);
    tiltGroup.add(grille);
  }

  if (spec.hoodVents) {
    [-0.24, 0.24].forEach((vx) => {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.32), carbonMat);
      vent.position.set(vx, (spec.hoodHeight + spec.beltHeight) * 0.5 + 0.02, hoodMidZ);
      vent.rotation.x = Math.atan2(hoodRise, hoodLen);
      tiltGroup.add(vent);
    });
  }

  tiltGroup.add(hood, frontWall, splitter);

  // 3. Rear Engine Deck / Tailgate + Aero Diffuser + Spoilers + Exhaust Tips
  const rearDeckLen = Math.max(0.45, spec.roofBackZ - spec.tailZ);
  const rearDeckZ = (spec.roofBackZ + spec.tailZ) * 0.5;
  const deckY = archetypeId === 'modern_hatch' || archetypeId === 'premium_suv' ? spec.beltHeight - 0.14 : spec.beltHeight - 0.04;
  const rearDeckMat = spec.midEngineGlass ? glassMat : paintMat;
  const rearDeck = new THREE.Mesh(new RoundedBoxGeometry(spec.cabinW + 0.06, 0.14, rearDeckLen, 3, 0.04), rearDeckMat);
  rearDeck.position.set(0, deckY, rearDeckZ);

  if (spec.midEngineGlass) {
    // Visible V8 Twin-Plenum Engine Bay underneath glass deck!
    const engineBlock = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.22, 0.85, 2, 0.03), carbonMat);
    engineBlock.position.set(0, spec.beltHeight - 0.26, rearDeckZ + 0.05);
    [-0.18, 0.18].forEach((px) => {
      const plenum = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.08, 0.72),
        new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.3, metalness: 0.5 })
      );
      plenum.position.set(px, spec.beltHeight - 0.13, rearDeckZ + 0.05);
      tiltGroup.add(plenum);
    });
    tiltGroup.add(engineBlock);
  }

  const rearFascia = new THREE.Mesh(
    new RoundedBoxGeometry(profile.width - 0.08, spec.beltHeight - spec.floorY + 0.06, 0.28, 3, 0.05),
    paintMat
  );
  rearFascia.position.set(0, (spec.beltHeight + spec.floorY) * 0.5, spec.tailZ + 0.12);

  const diffuser = new THREE.Mesh(new RoundedBoxGeometry(profile.width - 0.2, 0.16, 0.22, 2, 0.03), spec.chromeBumpers ? chromeMat : carbonMat);
  diffuser.position.set(0, spec.floorY + 0.05, spec.tailZ + 0.04);
  for (let f = -2; f <= 2; f++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.18, 0.26), carbonMat);
    fin.position.set(f * 0.26, spec.floorY + 0.05, spec.tailZ + 0.01);
    tiltGroup.add(fin);
  }
  tiltGroup.add(rearDeck, rearFascia, diffuser);

  // Rear Spoiler / Wing / Roof Rails
  if (spec.wing === 'gt3_swan' || spec.wing === 'hyper_active') {
    const wingY = spec.wing === 'hyper_active' ? spec.roofHeight + 0.06 : spec.beltHeight + 0.36;
    const pylonH = wingY - spec.beltHeight;
    [-0.44, 0.44].forEach((px) => {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.04, pylonH, 0.24), carbonMat);
      pylon.position.set(px, spec.beltHeight + pylonH * 0.5, spec.tailZ + 0.18);
      tiltGroup.add(pylon);
    });
    const wingBlade = new THREE.Mesh(new RoundedBoxGeometry(profile.width * 0.94, 0.045, 0.32, 2, 0.015), carbonMat);
    wingBlade.position.set(0, wingY, spec.tailZ + 0.14);
    wingBlade.rotation.x = 0.12;
    [-1, 1].forEach((side) => {
      const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.22, 0.36), paintMat);
      endplate.position.set(side * (profile.width * 0.47), wingY - 0.03, spec.tailZ + 0.14);
      tiltGroup.add(endplate);
    });
    tiltGroup.add(wingBlade);
  } else if (spec.wing === 'hatch_spoiler' || spec.wing === 'low_spoiler' || spec.wing === 'lip') {
    const sp = new THREE.Mesh(
      new RoundedBoxGeometry(profile.width * 0.8, 0.045, spec.wing === 'lip' ? 0.1 : 0.2, 2, 0.015),
      carbonMat
    );
    sp.position.set(0, spec.wing === 'hatch_spoiler' ? spec.roofHeight + 0.01 : spec.beltHeight + 0.04, spec.tailZ + 0.12);
    tiltGroup.add(sp);
  } else if (spec.wing === 'roof_rails') {
    [-0.58, 0.58].forEach((rx) => {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.85, 8), chromeMat);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(rx, spec.roofHeight + 0.04, -0.68);
      tiltGroup.add(rail);
    });
  }
  if (spec.sharkFin) {
    const shark = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.2, 1.35), carbonMat);
    shark.position.set(0, spec.roofHeight + 0.05, -0.95);
    tiltGroup.add(shark);
  }

  // Tailpipe Exhausts
  const tipMat = chromeMat;
  const addTip = (tx, ty = spec.floorY + 0.08, rad = 0.05) => {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 0.92, 0.14, 14), tipMat);
    t.rotation.x = Math.PI / 2;
    t.position.set(tx, ty, spec.tailZ - 0.02);
    tiltGroup.add(t);
  };
  if (spec.exhaust === 'quad_round' || spec.exhaust === 'quad_split') {
    [-0.64, -0.5, 0.5, 0.64].forEach((x) => addTip(x));
  } else if (spec.exhaust === 'dual_center') {
    [-0.08, 0.08].forEach((x) => addTip(x, spec.floorY + 0.12, 0.055));
  } else if (spec.exhaust === 'center_hex') {
    addTip(0, spec.floorY + 0.18, 0.08);
  } else if (spec.exhaust === 'dual_round' || spec.exhaust === 'dual_chrome' || spec.exhaust === 'dual_rect') {
    [-0.55, 0.55].forEach((x) => addTip(x));
  }

  // 4. Greenhouse Pillars, Sculpted Roof & Clear Windshield/Windows
  const roofLen = spec.roofFrontZ - spec.roofBackZ;
  const roofCenterZ = (spec.roofFrontZ + spec.roofBackZ) * 0.5;
  const roof = new THREE.Mesh(
    new RoundedBoxGeometry(spec.cabinW - 0.04, 0.06, roofLen + 0.12, 2, 0.025),
    spec.panoramicRoof ? glassMat : paintMat
  );
  roof.position.set(0, spec.roofHeight, roofCenterZ);
  roof.castShadow = true;
  tiltGroup.add(roof);

  // Slim A-Pillars + C-Pillars + Windshield + Rear Window + Side Windows
  const windLen = Math.hypot(spec.windBaseZ - spec.roofFrontZ, spec.roofHeight - spec.beltHeight);
  const windAngle = Math.atan2(spec.windBaseZ - spec.roofFrontZ, spec.roofHeight - spec.beltHeight);
  [-1, 1].forEach((side) => {
    const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.055, windLen, 0.065), darkTrimMat);
    aPillar.position.set(side * (spec.cabinW * 0.48), (spec.roofHeight + spec.beltHeight) * 0.5, (spec.windBaseZ + spec.roofFrontZ) * 0.5);
    aPillar.rotation.x = -windAngle;
    aPillar.rotation.z = side * 0.14;
    tiltGroup.add(aPillar);

    const rearSpan = Math.abs(spec.roofBackZ - spec.tailZ);
    const cLen = Math.hypot(rearSpan * 0.65, spec.roofHeight - spec.beltHeight);
    const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.075, cLen, 0.11), paintMat);
    cPillar.position.set(
      side * (spec.cabinW * 0.47),
      (spec.roofHeight + spec.beltHeight) * 0.5,
      spec.roofBackZ - rearSpan * 0.3
    );
    cPillar.rotation.x = Math.atan2(rearSpan * 0.65, spec.roofHeight - spec.beltHeight);
    cPillar.rotation.z = side * 0.14;
    tiltGroup.add(cPillar);

    // Clear Side Window Pane
    const sideWin = new THREE.Mesh(new THREE.PlaneGeometry(roofLen + 0.6, spec.roofHeight - spec.beltHeight - 0.04), glassMat);
    sideWin.position.set(side * (spec.cabinW * 0.49), (spec.roofHeight + spec.beltHeight) * 0.5, roofCenterZ);
    sideWin.rotation.y = (side * Math.PI) / 2;
    tiltGroup.add(sideWin);
  });

  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(spec.cabinW - 0.08, windLen - 0.03), glassMat);
  windshield.position.set(0, (spec.roofHeight + spec.beltHeight) * 0.5, (spec.windBaseZ + spec.roofFrontZ) * 0.5);
  windshield.rotation.x = -(Math.PI / 2 - windAngle);
  windshield.material.side = THREE.DoubleSide;
  tiltGroup.add(windshield);

  // 5. Headlights, DRLs, Taillights, Reverse & Turn Indicator Lights
  const brakeLights = [];
  const reverseLights = [];
  const leftIndicators = [];
  const rightIndicators = [];
  const headlightMeshes = [];

  [-1, 1].forEach((side) => {
    const hx = side * (halfW - 0.25);
    const hy = spec.hoodHeight - 0.04;
    let hMesh;
    if (spec.headlightStyle === 'round_chrome') {
      hMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 16), headMat);
      hMesh.rotation.x = Math.PI / 2;
      const chromeRim = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.016, 8, 18), chromeMat);
      chromeRim.position.set(hx, hy, spec.hoodTipZ + 0.02);
      tiltGroup.add(chromeRim);
    } else if (spec.headlightStyle === 'razor_slit') {
      hMesh = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.042, 0.06, 2, 0.015), headMat);
    } else {
      hMesh = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.085, 0.07, 2, 0.025), headMat);
    }
    hMesh.position.set(hx, hy, spec.hoodTipZ + 0.005);
    tiltGroup.add(hMesh);
    headlightMeshes.push(hMesh);

    // Front & Rear Amber Indicators
    const fInd = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.035, 0.05), side < 0 ? leftIndMat : rightIndMat);
    fInd.position.set(side * (halfW - 0.1), hy - 0.07, spec.hoodTipZ + 0.015);
    const rInd = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.05), side < 0 ? leftIndMat : rightIndMat);
    rInd.position.set(side * (halfW - 0.14), spec.beltHeight - 0.14, spec.tailZ - 0.01);
    tiltGroup.add(fInd, rInd);
    if (side < 0) leftIndicators.push(fInd, rInd);
    else rightIndicators.push(fInd, rInd);

    // Rear Taillights + Reverse Lights
    const tMesh = new THREE.Mesh(
      spec.tailStyle === 'round_classic' || spec.tailStyle === 'quad_halo'
        ? new THREE.CylinderGeometry(0.08, 0.08, 0.05, 16)
        : new RoundedBoxGeometry(0.36, 0.07, 0.05, 2, 0.02),
      tailMat.clone()
    );
    if (spec.tailStyle === 'round_classic' || spec.tailStyle === 'quad_halo') tMesh.rotation.x = Math.PI / 2;
    tMesh.position.set(side * (halfW - 0.25), spec.beltHeight - 0.1, spec.tailZ - 0.005);
    tiltGroup.add(tMesh);
    brakeLights.push(tMesh);

    const revMesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.04), revMat);
    revMesh.position.set(side * (halfW - 0.44), spec.beltHeight - 0.16, spec.tailZ - 0.01);
    tiltGroup.add(revMesh);
    reverseLights.push(revMesh);
  });

  if (spec.tailStyle === 'full_lightbar' || spec.tailStyle === 'strip_gt') {
    const bar = new THREE.Mesh(new RoundedBoxGeometry(profile.width - 0.22, 0.042, 0.05, 2, 0.015), tailMat.clone());
    bar.position.set(0, spec.beltHeight - 0.1, spec.tailZ - 0.006);
    tiltGroup.add(bar);
    brakeLights.push(bar);
  }

  // 6. Full Modeled Car Interior (Cockpit, Rotating Steering Wheel, Gauges, Seats, Pedals)
  const { interior, steeringWheel, clusterCtrl, domeLampMat } = createInteriorCockpit(
    profile.id,
    spec,
    profile,
    profile.width,
    archetypeId === 'classic_sports'
  );
  tiltGroup.add(interior);

  // 7. Four Articulated Wheels & Front Steering Pivots
  const wheels = [];
  const frontPivots = [];
  const wheelY = profile.wheelRadius;
  [
    [-spec.wheelX, fw, true],
    [spec.wheelX, fw, true],
    [-spec.wheelX, rw, false],
    [spec.wheelX, rw, false],
  ].forEach(([wx, wz, isFront]) => {
    const pivot = new THREE.Group();
    pivot.position.set(wx, wheelY, wz);
    const w = createDetailedWheel(
      profile.wheelRadius,
      profile.wheelWidth,
      spec.rimStyle,
      archetypeId === 'racing_coupe' ? 0x1e293b : 0xdbe2ea,
      spec.caliper
    );
    if (wx > 0) w.rotation.y = Math.PI; // Right-side spokes face outward cleanly
    pivot.add(w);
    root.add(pivot);
    wheels.push(w);
    if (isFront) frontPivots.push(pivot);
  });

  // Expose light/interior hooks on tiltGroup.userData & return payload
  const lightRefs = {
    headlightMeshes,
    headMat,
    drlMat,
    brakeLights,
    reverseLights,
    revMat,
    leftIndicators,
    rightIndicators,
    leftIndMat,
    rightIndMat,
    domeLampMat,
  };
  tiltGroup.userData.brakeLights = brakeLights;

  return {
    root,
    tiltGroup,
    wheels,
    frontPivots,
    steeringWheel,
    clusterCtrl,
    lightRefs,
    seats: profile.seats,
    headlightAnchors: [
      [-halfW * 0.65, spec.hoodHeight - 0.04, spec.hoodTipZ + 0.08],
      [halfW * 0.65, spec.hoodHeight - 0.04, spec.hoodTipZ + 0.08],
    ],
  };
}

/**
 * Builds the iconic VIT Yellow Campus Bus (Indian University Coach):
 * Golden yellow chassis (#f4b400), navy stripe, VIT Vellore branding, LED destination board,
 * bus number, bi-fold passenger doors, clear panoramic glass, roof AC pods & luggage racks,
 * plus full walkthrough interior with driver wheel, animated cluster, 2+2 seating & handrails!
 */
export function createVITYellowBus(options = {}) {
  const profile = VEHICLE_CATALOG.bus;
  const fleetNo = options.fleetNo || 'VIT-01';
  const routeText = options.routeText || 'MAIN GATE • MGR • TT • HOSTELS';
  const bodyColor = options.colorHex ?? profile.colors[0].hex;

  const root = new THREE.Group();
  const tiltGroup = new THREE.Group();
  root.add(tiltGroup);
  addContactShadow(root, 3.2, 9.9);

  const yellowMat = new THREE.MeshPhysicalMaterial({
    color: bodyColor,
    roughness: 0.24,
    metalness: 0.22,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
  });
  const navyMat = new THREE.MeshStandardMaterial({ color: 0x132a4a, roughness: 0.45, metalness: 0.2 });
  const roofWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const bumperMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.68, metalness: 0.35 });
  const interiorWallMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.82 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x262d38, roughness: 0.88 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.9 });
  const seatVinylMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.65 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x10283d,
    roughness: 0.06,
    transparent: true,
    opacity: 0.26,
    clearcoat: 1.0,
    depthWrite: false,
  });

  const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef3c7, emissiveIntensity: 1.4 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, emissive: 0xef4444, emissiveIntensity: 0.85 });
  const revMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xffffff, emissiveIntensity: 0.0 });
  const leftIndMat = new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0xf59e0b, emissiveIntensity: 0.05 });
  const rightIndMat = new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0xf59e0b, emissiveIntensity: 0.05 });
  const domeLampMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef08a, emissiveIntensity: 0.75 });

  const bw = profile.width; // 2.58
  const halfW = bw * 0.5;   // 1.29
  const bl = profile.length; // 9.4
  const halfL = bl * 0.5;   // 4.7
  const floorY = 0.86;
  const roofY = 3.04;

  // 1. Undercarriage Floor Deck + Navy Rubbing Skirt + Side Battery Bay Doors
  const chassisFloor = new THREE.Mesh(new RoundedBoxGeometry(bw - 0.1, 0.22, bl - 0.18, 2, 0.04), floorMat);
  chassisFloor.position.set(0, floorY, 0);
  chassisFloor.castShadow = true;

  // Center rubber aisle runner strip
  const aisleMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.95 });
  const aisle = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.02, bl - 1.4), aisleMat);
  aisle.position.set(0, floorY + 0.115, -0.35);

  // Lower Side Skirts (Hollow cavity above floorY!)
  [-1, 1].forEach((side) => {
    // Lower skirt with wheel arch cutouts simulated via segmented bays
    const lowerSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.98, bl - 0.24), yellowMat);
    lowerSkirt.position.set(side * (halfW - 0.055), floorY + 0.18, 0);
    lowerSkirt.castShadow = true;

    // Navy Heritage Stripe + Side Livery Board
    const navyBand = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.26, bl - 0.24), navyMat);
    navyBand.position.set(side * (halfW - 0.055), floorY + 0.56, 0);

    const signTex = createSideSignTexture('VIT VELLORE', 'CAMPUS SHUTTLE', fleetNo);
    const liveryPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 0.62),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.35 })
    );
    liveryPlane.position.set(side * (halfW + 0.008), floorY + 0.26, 0);
    liveryPlane.rotation.y = (side * Math.PI) / 2;

    tiltGroup.add(lowerSkirt, navyBand, liveryPlane);
  });

  // 2. Front Coach Face: Sloped Engine Nose, Chrome Slatted Grille, Panoramic Windshield & LED Destination Board
  const frontWall = new THREE.Mesh(new RoundedBoxGeometry(bw - 0.08, 1.05, 0.28, 3, 0.06), yellowMat);
  frontWall.position.set(0, floorY + 0.24, halfL - 0.12);
  frontWall.castShadow = true;

  const frontBumper = new THREE.Mesh(new RoundedBoxGeometry(bw + 0.06, 0.28, 0.26, 2, 0.04), bumperMat);
  frontBumper.position.set(0, floorY - 0.28, halfL - 0.02);

  const frontGrille = new THREE.Mesh(
    new RoundedBoxGeometry(1.18, 0.34, 0.06, 2, 0.02),
    new THREE.MeshStandardMaterial({ map: createGrilleTexture('slat'), roughness: 0.4, metalness: 0.6 })
  );
  frontGrille.position.set(0, floorY + 0.12, halfL + 0.02);

  // LED Route Signboard Header above Windshield
  const browPanel = new THREE.Mesh(new RoundedBoxGeometry(bw - 0.08, 0.44, 0.34, 2, 0.06), yellowMat);
  browPanel.position.set(0, roofY - 0.24, halfL - 0.16);
  const destTex = createBusDestTexture(routeText, fleetNo);
  const destBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(1.88, 0.3),
    new THREE.MeshBasicMaterial({ map: destTex })
  );
  destBoard.position.set(0, roofY - 0.24, halfL + 0.015);

  // Divided Panoramic Front Windshield + Black Mullion + Windshield Wipers
  const windshieldH = roofY - 0.48 - (floorY + 0.74);
  const windshieldY = floorY + 0.74 + windshieldH * 0.5;
  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(bw - 0.22, windshieldH), glassMat);
  frontGlass.position.set(0, windshieldY, halfL - 0.05);
  frontGlass.material.side = THREE.DoubleSide;

  const centerMullion = new THREE.Mesh(new THREE.BoxGeometry(0.06, windshieldH + 0.08, 0.08), bumperMat);
  centerMullion.position.set(0, windshieldY, halfL - 0.04);
  [-0.55, 0.55].forEach((wx) => {
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.62, 0.03), bumperMat);
    wiper.position.set(wx, floorY + 0.98, halfL - 0.02);
    wiper.rotation.z = 0.55;
    tiltGroup.add(wiper);
  });

  // 3. Rear Coach Wall + Vertical Tail Towers + Emergency Glass
  const rearLower = new THREE.Mesh(new RoundedBoxGeometry(bw - 0.08, 1.12, 0.24, 2, 0.05), yellowMat);
  rearLower.position.set(0, floorY + 0.28, -halfL + 0.12);
  const rearUpper = new THREE.Mesh(new THREE.BoxGeometry(bw - 0.08, 0.42, 0.24), yellowMat);
  rearUpper.position.set(0, roofY - 0.22, -halfL + 0.12);
  const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(bw - 0.34, 0.85), glassMat);
  rearGlass.position.set(0, floorY + 1.28, -halfL + 0.02);
  rearGlass.rotation.y = Math.PI;
  rearGlass.material.side = THREE.DoubleSide;
  const rearBumper = new THREE.Mesh(new RoundedBoxGeometry(bw + 0.06, 0.26, 0.24, 2, 0.04), bumperMat);
  rearBumper.position.set(0, floorY - 0.28, -halfL + 0.02);

  // 4. White Tropical-Insulated Coach Roof + Dual Roof AC Condenser Pods + Clearance Lights
  const roofCap = new THREE.Mesh(new RoundedBoxGeometry(bw - 0.08, 0.16, bl - 0.16, 2, 0.05), roofWhiteMat);
  roofCap.position.set(0, roofY, 0);
  roofCap.castShadow = true;

  [-1.6, 1.4].forEach((az) => {
    const acPod = new THREE.Mesh(new RoundedBoxGeometry(1.45, 0.22, 1.55, 2, 0.06), roofWhiteMat);
    acPod.position.set(0, roofY + 0.14, az);
    tiltGroup.add(acPod);
  });

  // 5. Window Framing Pillars, Curbside Folding Doors (+X side in local frame -> right curb!), & Side Glass
  const winH = roofY - 0.18 - (floorY + 0.72);
  const winY = floorY + 0.72 + winH * 0.5;
  for (let pz = -halfL + 0.3; pz <= halfL - 0.2; pz += 1.24) {
    [-1, 1].forEach((side) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.11, winH + 0.12, 0.13), bumperMat);
      pillar.position.set(side * (halfW - 0.06), winY, pz);
      tiltGroup.add(pillar);
    });
  }
  // Full clear side windows
  [-1, 1].forEach((side) => {
    const sw = new THREE.Mesh(new THREE.PlaneGeometry(bl - 0.45, winH - 0.06), glassMat);
    sw.position.set(side * (halfW - 0.06), winY, 0);
    sw.rotation.y = (side * Math.PI) / 2;
    sw.material.side = THREE.DoubleSide;
    tiltGroup.add(sw);
  });

  // Curbside Pneumatic Twin Boarding Doors (+X side front & rear bays)
  [halfL - 1.15, -halfL + 1.55].forEach((dz) => {
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.88, 1.05), bumperMat);
    doorFrame.position.set(halfW - 0.05, floorY + 0.88, dz);
    const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.4), glassMat);
    doorGlass.position.set(halfW + 0.025, floorY + 1.05, dz);
    doorGlass.rotation.y = Math.PI / 2;
    tiltGroup.add(doorFrame, doorGlass);
  });

  // Long-Arm Commercial Side Mirrors
  [-1, 1].forEach((side) => {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 8), bumperMat);
    arm.rotation.z = Math.PI / 2;
    arm.position.set(side * (halfW + 0.18), floorY + 1.38, halfL + 0.16);
    const mirrorHousing = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.36, 0.09, 2, 0.02), bumperMat);
    mirrorHousing.position.set(side * (halfW + 0.34), floorY + 1.24, halfL + 0.22);
    const mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.32), chromeMat);
    mirrorGlass.position.set(side * (halfW + 0.34), floorY + 1.24, halfL + 0.17);
    mirrorGlass.rotation.y = Math.PI;
    tiltGroup.add(arm, mirrorHousing, mirrorGlass);
  });

  // 6. Headlights, Taillights, Reverse & Turn Indicators + Roof Clearance Markers
  const headlightMeshes = [];
  const brakeLights = [];
  const reverseLights = [];
  const leftIndicators = [];
  const rightIndicators = [];

  [-1, 1].forEach((side) => {
    const hx = side * (halfW - 0.32);
    const hl = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.14, 0.08, 2, 0.02), headMat);
    hl.position.set(hx, floorY + 0.1, halfL + 0.015);
    headlightMeshes.push(hl);

    const fInd = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.07), side < 0 ? leftIndMat : rightIndMat);
    fInd.position.set(side * (halfW - 0.12), floorY + 0.1, halfL + 0.015);

    const tl = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.32, 0.06, 2, 0.02), tailMat.clone());
    tl.position.set(side * (halfW - 0.24), floorY + 0.28, -halfL - 0.005);
    brakeLights.push(tl);

    const rInd = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.14, 0.06), side < 0 ? leftIndMat : rightIndMat);
    rInd.position.set(side * (halfW - 0.24), floorY + 0.52, -halfL - 0.005);

    const revL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.06), revMat);
    revL.position.set(side * (halfW - 0.44), floorY + 0.16, -halfL - 0.005);
    reverseLights.push(revL);

    if (side < 0) leftIndicators.push(fInd, rInd);
    else rightIndicators.push(fInd, rInd);

    // Side amber marker lamps
    for (let mz = -3.2; mz <= 3.2; mz += 2.1) {
      const mLamp = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.045, 0.09), side < 0 ? leftIndMat : rightIndMat);
      mLamp.position.set(side * (halfW + 0.01), floorY + 0.12, mz);
      tiltGroup.add(mLamp);
    }

    tiltGroup.add(hl, fInd, tl, rInd, revL);
  });

  // 7. Full Coach Interior (Driver Bay + Animated Wheel + Cluster + 2+2 Seats + Handrails + Lights)
  const driverBay = new THREE.Group();
  const driverPedestal = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.22, 1.3), interiorWallMat);
  driverPedestal.position.set(-0.62, floorY + 0.22, halfL - 1.15);

  const driverSeat = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.12, 0.46, 2, 0.03), seatVinylMat);
  driverSeat.position.set(-0.66, floorY + 0.46, halfL - 1.15);
  const driverBack = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.64, 0.11, 2, 0.03), seatVinylMat);
  driverBack.position.set(-0.66, floorY + 0.82, halfL - 1.36);

  const busDash = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.34, 0.38, 2, 0.04), bumperMat);
  busDash.position.set(-0.56, floorY + 0.72, halfL - 0.46);

  const clusterCtrl = createInstrumentClusterController('sport', profile.redlineRpm);
  const clusterPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.15),
    new THREE.MeshBasicMaterial({ map: clusterCtrl.texture })
  );
  clusterPlane.position.set(-0.66, floorY + 0.86, halfL - 0.66);
  clusterPlane.rotation.y = Math.PI;
  clusterPlane.rotation.x = 0.22;

  const steerPivot = new THREE.Group();
  steerPivot.position.set(-0.66, floorY + 0.82, halfL - 0.72);
  const steerTilt = new THREE.Group();
  steerTilt.rotation.x = 0.75; // Classic flat commercial bus wheel angle!
  steerPivot.add(steerTilt);
  const steeringWheel = new THREE.Group();
  steerTilt.add(steeringWheel);
  const busRim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 10, 26), bumperMat);
  const busHub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 14), bumperMat);
  busHub.rotation.x = Math.PI / 2;
  steeringWheel.add(busRim, busHub);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.018), chromeMat);
    sp.position.set(Math.sin(a) * 0.1, Math.cos(a) * 0.1, 0);
    sp.rotation.z = -a;
    steeringWheel.add(sp);
  }

  driverBay.add(driverPedestal, driverSeat, driverBack, busDash, clusterPlane, steerPivot);
  tiltGroup.add(driverBay);

  // 2+2 Passenger Rows & Rear 5-Bench
  const seatCountZ = [-3.6, -2.55, -1.5, -0.45, 0.6, 1.65];
  seatCountZ.forEach((sz) => {
    [-0.78, 0.78].forEach((sx) => {
      const bench = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.1, 0.42, 2, 0.03), seatVinylMat);
      bench.position.set(sx, floorY + 0.42, sz);
      const back = new THREE.Mesh(new RoundedBoxGeometry(0.74, 0.52, 0.09, 2, 0.03), seatVinylMat);
      back.position.set(sx, floorY + 0.72, sz - 0.18);
      tiltGroup.add(bench, back);
    });
  });

  // Stainless Overhead Grab Rails & Stanchions + Warm Ceiling Strip Lights
  [-0.45, 0.45].forEach((rx) => {
    const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, bl - 2.2, 8), chromeMat);
    topRail.rotation.x = Math.PI / 2;
    topRail.position.set(rx, roofY - 0.34, -0.2);
    tiltGroup.add(topRail);

    [-2.8, -0.4, 2.0].forEach((pz) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, roofY - floorY - 0.35, 8), chromeMat);
      pole.position.set(rx, (roofY + floorY) * 0.5, pz);
      tiltGroup.add(pole);
    });
  });

  for (let lz = -3.2; lz <= 3.0; lz += 1.55) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.03, 0.78), domeLampMat);
    strip.position.set(0, roofY - 0.1, lz);
    tiltGroup.add(strip);
  }

  tiltGroup.add(chassisFloor, aisle, frontWall, frontBumper, frontGrille, browPanel, destBoard, frontGlass, centerMullion, rearLower, rearUpper, rearGlass, rearBumper, roofCap);
  tiltGroup.userData.brakeLights = brakeLights;

  // 8. Heavy-Duty Bus Wheels (Front Steering + Dual-Width Rear)
  const wheels = [];
  const frontPivots = [];
  const wr = profile.wheelRadius;
  [
    [-1.12, 2.7, true, profile.wheelWidth],
    [1.12, 2.7, true, profile.wheelWidth],
    [-1.1, -2.55, false, profile.wheelWidth * 1.45],
    [1.1, -2.55, false, profile.wheelWidth * 1.45],
  ].forEach(([wx, wz, isFront, ww]) => {
    const pivot = new THREE.Group();
    pivot.position.set(wx, wr, wz);
    const w = createDetailedWheel(wr, ww, 'heavy', 0xcbd5e1, null);
    if (wx > 0) w.rotation.y = Math.PI;
    pivot.add(w);
    root.add(pivot);
    wheels.push(w);
    if (isFront) frontPivots.push(pivot);
  });

  return {
    root,
    tiltGroup,
    wheels,
    frontPivots,
    steeringWheel,
    clusterCtrl,
    lightRefs: {
      headlightMeshes,
      headMat,
      drlMat: headMat,
      brakeLights,
      reverseLights,
      revMat,
      leftIndicators,
      rightIndicators,
      leftIndMat,
      rightIndMat,
      domeLampMat,
    },
    seats: profile.seats,
    headlightAnchors: [
      [-halfW + 0.32, floorY + 0.1, halfL + 0.08],
      [halfW - 0.32, floorY + 0.1, halfL + 0.08],
    ],
  };
}

/**
 * Builds an electric VIT Campus Utility Patrol / Service Cart (Open Canopy EV).
 */
export function createUtilityCartEV(colorHex = 0xf8fafc) {
  const profile = VEHICLE_CATALOG.utility;
  const root = new THREE.Group();
  const tiltGroup = new THREE.Group();
  root.add(tiltGroup);
  addContactShadow(root, 1.75, 3.4);

  const paintMat = new THREE.MeshPhysicalMaterial({ color: colorHex, roughness: 0.25, metalness: 0.25, clearcoat: 0.8 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.9 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef3c7, emissiveIntensity: 1.3 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, emissive: 0xef4444, emissiveIntensity: 0.8 });
  const revMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.0 });
  const leftIndMat = new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0xf59e0b, emissiveIntensity: 0.05 });
  const rightIndMat = new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0xf59e0b, emissiveIntensity: 0.05 });

  const floor = new THREE.Mesh(new RoundedBoxGeometry(1.28, 0.12, 2.85, 2, 0.03), darkMat);
  floor.position.set(0, 0.32, 0);
  const cowl = new THREE.Mesh(new RoundedBoxGeometry(1.3, 0.48, 0.85, 3, 0.08), paintMat);
  cowl.position.set(0, 0.58, 1.02);
  cowl.castShadow = true;

  const rearBed = new THREE.Mesh(new RoundedBoxGeometry(1.28, 0.24, 1.1, 2, 0.03), darkMat);
  rearBed.position.set(0, 0.56, -0.82);

  const benchSeat = new THREE.Mesh(new RoundedBoxGeometry(1.16, 0.12, 0.45, 2, 0.03), darkMat);
  benchSeat.position.set(0, 0.64, 0.28);
  const benchBack = new THREE.Mesh(new RoundedBoxGeometry(1.14, 0.42, 0.1, 2, 0.03), darkMat);
  benchBack.position.set(0, 0.88, 0.06);

  // Canopy Pillars + Roof + Amber Security Beacon
  const roof = new THREE.Mesh(new RoundedBoxGeometry(1.32, 0.07, 1.55, 2, 0.03), paintMat);
  roof.position.set(0, 1.72, 0.35);
  [
    [-0.58, 1.15, 0.92],
    [0.58, 1.15, 0.92],
    [-0.58, 1.15, -0.25],
    [0.58, 1.15, -0.25],
  ].forEach(([px, py, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.14, 8), darkMat);
    post.position.set(px, py, pz);
    tiltGroup.add(post);
  });
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.1, 0.11, 12),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.9 })
  );
  beacon.position.set(0, 1.81, 0.35);

  const clusterCtrl = createInstrumentClusterController('ev', profile.redlineRpm);
  const dash = new THREE.Mesh(new RoundedBoxGeometry(1.02, 0.22, 0.24, 2, 0.03), darkMat);
  dash.position.set(0, 0.82, 0.66);
  const clusterPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.11),
    new THREE.MeshBasicMaterial({ map: clusterCtrl.texture })
  );
  clusterPlane.position.set(-0.28, 0.86, 0.53);
  clusterPlane.rotation.y = Math.PI;

  const steerPivot = new THREE.Group();
  steerPivot.position.set(-0.28, 0.84, 0.48);
  const tilt = new THREE.Group();
  tilt.rotation.x = 0.48;
  steerPivot.add(tilt);
  const steeringWheel = new THREE.Group();
  tilt.add(steeringWheel);
  const wheelRing = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.02, 8, 22), darkMat);
  const wheelBar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.024, 0.015), chromeMat);
  steeringWheel.add(wheelRing, wheelBar);

  const headlightMeshes = [];
  const brakeLights = [];
  const reverseLights = [];
  const leftIndicators = [];
  const rightIndicators = [];
  [-1, 1].forEach((s) => {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 14), headMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(s * 0.44, 0.62, 1.44);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.04), tailMat.clone());
    tl.position.set(s * 0.48, 0.56, -1.39);
    const fInd = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.04), s < 0 ? leftIndMat : rightIndMat);
    fInd.position.set(s * 0.56, 0.62, 1.44);
    if (s < 0) leftIndicators.push(fInd);
    else rightIndicators.push(fInd);
    headlightMeshes.push(hl);
    brakeLights.push(tl);
    tiltGroup.add(hl, tl, fInd);
  });

  tiltGroup.add(floor, cowl, rearBed, benchSeat, benchBack, roof, beacon, dash, clusterPlane, steerPivot);
  tiltGroup.userData.brakeLights = brakeLights;

  const wheels = [];
  const frontPivots = [];
  [
    [-0.64, 0.96, true],
    [0.64, 0.96, true],
    [-0.64, -0.96, false],
    [0.64, -0.96, false],
  ].forEach(([wx, wz, isFront]) => {
    const pivot = new THREE.Group();
    pivot.position.set(wx, profile.wheelRadius, wz);
    const w = createDetailedWheel(profile.wheelRadius, profile.wheelWidth, 'y5', 0xdbe2ea, 0x0ea5e9);
    if (wx > 0) w.rotation.y = Math.PI;
    pivot.add(w);
    root.add(pivot);
    wheels.push(w);
    if (isFront) frontPivots.push(pivot);
  });

  return {
    root,
    tiltGroup,
    wheels,
    frontPivots,
    steeringWheel,
    clusterCtrl,
    lightRefs: {
      headlightMeshes,
      headMat,
      drlMat: headMat,
      brakeLights,
      reverseLights,
      revMat,
      leftIndicators,
      rightIndicators,
      leftIndMat,
      rightIndMat,
    },
    seats: profile.seats,
    headlightAnchors: [
      [-0.44, 0.62, 1.48],
      [0.44, 0.62, 1.48],
    ],
  };
}

function createTaxiRoofSignTexture() {
  const c = safeCanvas(256, 96);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 88);
  ctx.fillStyle = '#18181b';
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TAXI', 128, 48);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds an authentic Indian 3-Wheeler Bajaj-style Green & Yellow Auto Rickshaw
 * with 1 steerable front wheel, 2 rear wheels, canvas roof canopy & lights.
 */
export function createAutoRickshaw(options = {}) {
  const greenHex = options.colorHex ?? 0x15803d;
  const roofHex = options.roofHex ?? 0xfacc15;
  const root = new THREE.Group();
  const tiltGroup = new THREE.Group();
  root.add(tiltGroup);
  addContactShadow(root, 1.55, 2.75);

  const greenMat = new THREE.MeshPhysicalMaterial({ color: greenHex, roughness: 0.34, metalness: 0.18, clearcoat: 0.65 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.72, side: THREE.DoubleSide });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.52, metalness: 0.5 });
  const seatVinylMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.75 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.88 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.38, roughness: 0.08 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef3c7, emissiveIntensity: 1.4 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, emissive: 0xef4444, emissiveIntensity: 0.85 });
  const leftIndMat = new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0xf59e0b, emissiveIntensity: 0.05 });
  const rightIndMat = new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0xf59e0b, emissiveIntensity: 0.05 });

  // Lower Chassis Deck & Forest-Green Lower Passenger Tub
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.1, 2.25), darkMetalMat);
  floor.position.set(0, 0.26, -0.05);
  const rearBody = new THREE.Mesh(new RoundedBoxGeometry(1.34, 0.64, 1.38, 2, 0.08), greenMat);
  rearBody.position.set(0, 0.62, -0.46);
  rearBody.castShadow = true;

  // Tapered Front Fairing Nose & Steel Front Mudguard
  const frontCowl = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.72, 0.68, 3, 0.12), greenMat);
  frontCowl.position.set(0, 0.65, 0.82);
  frontCowl.rotation.x = 0.14;
  frontCowl.castShadow = true;

  const frontFender = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.22, 12, 1, false, -0.4, 2.3), greenMat);
  frontFender.rotation.z = Math.PI / 2;
  frontFender.position.set(0, 0.32, 0.96);

  // Curved Panoramic Windshield + Frame Pillars + Roof Support Posts
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.68, 0.04), glassMat);
  windshield.position.set(0, 1.28, 0.68);
  windshield.rotation.x = -0.22;
  for (const sx of [-0.52, 0.52]) {
    const fPost = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.78, 8), darkMetalMat);
    fPost.position.set(sx, 1.32, 0.66);
    fPost.rotation.x = -0.22;
    const rPost = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.88, 8), darkMetalMat);
    rPost.position.set(sx * 1.15, 1.32, -1.04);
    tiltGroup.add(fPost, rPost);
  }

  // Golden-Yellow Canopy Roof + Rear Canvas Curtain Hood
  const canopyTop = new THREE.Mesh(new RoundedBoxGeometry(1.26, 0.14, 1.78, 3, 0.06), roofMat);
  canopyTop.position.set(0, 1.72, -0.18);
  canopyTop.castShadow = true;
  const canopyBack = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.78, 0.08), roofMat);
  canopyBack.position.set(0, 1.32, -1.06);

  // Driver Saddle, Passenger Bench, Handlebar, Bumper & License Plate
  const driverSeat = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.14, 0.42, 2, 0.04), seatVinylMat);
  driverSeat.position.set(0, 0.52, 0.36);
  const paxBench = new THREE.Mesh(new RoundedBoxGeometry(1.14, 0.2, 0.48, 2, 0.04), seatVinylMat);
  paxBench.position.set(0, 0.54, -0.78);
  const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.68, 8), chromeMat);
  handleBar.rotation.z = Math.PI / 2;
  handleBar.position.set(0, 0.96, 0.56);

  const frontBumper = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.94, 8), chromeMat);
  frontBumper.rotation.z = Math.PI / 2;
  frontBumper.position.set(0, 0.34, 1.2);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.03), roofMat);
  plate.position.set(0, 0.48, 1.18);

  // Headlight, Indicators & Twin Brake Lights
  const headlightMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 14), headMat);
  headlightMesh.rotation.x = Math.PI / 2;
  headlightMesh.position.set(0, 0.72, 1.16);
  const leftInd = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.06), leftIndMat);
  leftInd.position.set(-0.42, 0.72, 1.1);
  const rightInd = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.06), rightIndMat);
  rightInd.position.set(0.42, 0.72, 1.1);
  const brakeLights = [];
  for (const sx of [-0.48, 0.48]) {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.05), tailMat);
    tl.position.set(sx, 0.58, -1.16);
    brakeLights.push(tl);
    tiltGroup.add(tl);
  }

  tiltGroup.add(
    floor,
    rearBody,
    frontCowl,
    frontFender,
    windshield,
    canopyTop,
    canopyBack,
    driverSeat,
    paxBench,
    handleBar,
    frontBumper,
    plate,
    headlightMesh,
    leftInd,
    rightInd
  );

  // 3 Wheels (1 Steerable Centered Front + 2 Rear)
  const wheels = [];
  const frontPivots = [];
  const wR = 0.22;
  const fPivot = new THREE.Group();
  fPivot.position.set(0, wR, 0.96);
  const fw = createDetailedWheel(wR, 0.13, 'heavy', 0xe2e8f0, 0x334155);
  fPivot.add(fw);
  root.add(fPivot);
  wheels.push(fw);
  frontPivots.push(fPivot);

  for (const sx of [-0.58, 0.58]) {
    const rw = createDetailedWheel(wR, 0.14, 'heavy', 0xe2e8f0, 0x334155);
    rw.position.set(sx, wR, -0.74);
    if (sx < 0) rw.rotation.y = Math.PI;
    root.add(rw);
    wheels.push(rw);
  }

  return {
    root,
    tiltGroup,
    wheels,
    frontPivots,
    steeringWheel: null,
    lightRefs: {
      headlightMeshes: [headlightMesh],
      headMat,
      drlMat: headMat,
      brakeLights,
      reverseLights: [],
      leftIndicators: [leftInd],
      rightIndicators: [rightInd],
      leftIndMat,
      rightIndMat,
    },
    headlightAnchors: [[-0.25, 0.72, 1.18], [0.25, 0.72, 1.18]],
  };
}

/**
 * Builds a white/yellow VIT Campus Taxi cab with illuminated TAXI roof light box.
 */
export function createCampusTaxi(options = {}) {
  const built = createDetailedCarArchetype(options.baseArchetype || 'modern_hatch', options.colorHex ?? 0xf8fafc);
  const roofBoxMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 0.7,
    roughness: 0.25,
  });
  const signTex = createTaxiRoofSignTexture();
  const roofBox = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.18, 0.24, 2, 0.04), roofBoxMat);
  roofBox.position.set(0, 1.56, 0.06);
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
  for (const sx of [-0.88, 0.88]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 2.35), stripeMat);
    stripe.position.set(sx, 0.62, 0);
    built.tiltGroup.add(stripe);
  }
  if (signTex) {
    const lblMat = new THREE.MeshBasicMaterial({ map: signTex });
    const fLbl = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.14), lblMat);
    fLbl.position.set(0, 1.56, 0.185);
    const bLbl = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.14), lblMat);
    bLbl.position.set(0, 1.56, -0.065);
    bLbl.rotation.y = Math.PI;
    built.tiltGroup.add(fLbl, bLbl);
  }
  built.tiltGroup.add(roofBox);
  return built;
}

function optimizeVehicleModel(built) {
  if (!built) return built;
  const matCache = new Map();

  if (built.steeringWheel) {
    built.steeringWheel.userData.dynamic = true;
  }
  if (built.lightRefs) {
    for (const key of [
      'headlightMeshes',
      'brakeLights',
      'reverseLights',
      'leftIndicators',
      'rightIndicators',
    ]) {
      const list = built.lightRefs[key];
      if (Array.isArray(list)) {
        for (let i = 0; i < list.length; i++) {
          if (list[i]) list[i].userData.dynamic = true;
        }
      }
    }
  }

  if (Array.isArray(built.wheels)) {
    for (let i = 0; i < built.wheels.length; i++) {
      const w = built.wheels[i];
      if (!w) continue;
      batchGroupStaticMeshes(w, { cellSize: 200, materialCache: matCache });
      w.userData.dynamic = true;
      if (w.parent && w.parent !== built.root) {
        w.parent.userData.dynamic = true;
      }
    }
  }

  if (built.tiltGroup) {
    batchGroupStaticMeshes(built.tiltGroup, { cellSize: 200, materialCache: matCache });
  }
  built.root.userData.dynamic = true;
  return built;
}

/**
 * Unified factory for spawning any 4-wheel car, bus, or utility archetype cleanly.
 */
export function buildVehicleModel(typeOrArchetype, options = {}) {
  const colorHex = options.colorHex;
  if (typeOrArchetype === 'bus') return optimizeVehicleModel(createVITYellowBus(options));
  if (typeOrArchetype === 'utility') return optimizeVehicleModel(createUtilityCartEV(colorHex));
  if (typeOrArchetype === 'auto_rickshaw') return optimizeVehicleModel(createAutoRickshaw(options));
  if (typeOrArchetype === 'campus_taxi') return optimizeVehicleModel(createCampusTaxi(options));
  return optimizeVehicleModel(createDetailedCarArchetype(typeOrArchetype, colorHex));
}
