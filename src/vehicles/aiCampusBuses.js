import * as THREE from 'three';
import { buildVehicleModel } from './vehicleModels.js';
import { setSubtreeCastShadow } from '../core/optimizer.js';
import { RAILWAY_CORRIDOR_LAYOUT } from '../world/railwayCorridor.js';

/**
 * Samples the exact paved road elevation (y) across the campus, including dipping
 * smoothly down to -3.95m through the Chandra Avenue Vehicle Subway Tunnel.
 */
function sampleCampusRoadY(x, z, currentY = 0) {
  for (const sub of [RAILWAY_CORRIDOR_LAYOUT.vehicleSubway, RAILWAY_CORRIDOR_LAYOUT.s1Underpass]) {
    if (
      sub &&
      x >= sub.westWallX - 0.5 &&
      x <= sub.eastWallX + 0.5 &&
      z <= sub.southPortalZ &&
      z >= sub.northPortalZ
    ) {
      let ry = -sub.floorDepth;
      if (z > sub.culvertSouthZ) {
        const t = THREE.MathUtils.clamp((z - sub.culvertSouthZ) / (sub.southPortalZ - sub.culvertSouthZ), 0, 1);
        ry = -sub.floorDepth * (1 - t);
      } else if (z < sub.culvertNorthZ) {
        const t = THREE.MathUtils.clamp((sub.culvertNorthZ - z) / (sub.culvertNorthZ - sub.northPortalZ), 0, 1);
        ry = -sub.floorDepth * (1 - t);
      }
      // Keep surface traffic driving OVER buried tunnel roofs (Jimmy Carter Rd / K-L-M / z=-326) at y=0
      if (sub.hasTinBoxStairs && z <= sub.culvertSouthZ && z >= sub.culvertNorthZ && currentY > -1.0) {
        return 0;
      }
      if (ry >= currentY - 1.65) return ry;
    }
  }
  return 0;
}

// Reusable tunnel-crossing route segments (Main Gate -> King Rd -> Chandra Subway -> Boys Hostels -> Return)
function buildTunnelBoysHostelLoop(opts = { nbX: -63.1, sbX: -66.0, stopGate: 2.0, stopOneFood: 1.8, stopEnzo: 1.8 }) {
  return [
    { x: 0, z: 22, stopSec: opts.stopGate },          // Main Gate Plaza
    { x: 0, z: -10.5, stopSec: 0 },                   // MGR / King Road Junction
    { x: -63.1, z: -10.5, stopSec: 0 },               // Chandra Ave South Turn
    { x: opts.nbX, z: -145, stopSec: 1.2 },           // Stop: Anna Audi / GDN West
    { x: opts.nbX, z: -226, stopSec: 0 },             // Subway South Approach
    { x: opts.nbX, z: -250.5, stopSec: 0 },           // Deep Inside Chandra Tunnel
    { x: opts.nbX, z: -278, stopSec: 0 },             // Subway North Exit
    { x: opts.nbX, z: -370, stopSec: 0 },             // Boys Hostels North Ave
    { x: 18, z: -370, stopSec: opts.stopOneFood },    // Stop: One Food World
    { x: 130, z: -370, stopSec: 1.2 },                // Stop: MH A / C Blocks
    { x: 274, z: -370, stopSec: opts.stopEnzo },      // Stop: Enzo / Chota Dhobi
    { x: 392, z: -370, stopSec: 1.4 },                // Stop: MH Office & Paid Laundry
    { x: 274, z: -370, stopSec: 0 },                  // Return West to x=274
    { x: 274, z: -304, stopSec: 1.2 },                // Stop: Indoor Stadium / Cricket
    { x: 130, z: -304, stopSec: 0 },                  // Sports Blvd West
    { x: opts.sbX, z: -304, stopSec: 0 },             // Chandra Ave North Southbound
    { x: opts.sbX, z: -250.5, stopSec: 0 },           // Deep Inside Chandra Tunnel Return
    { x: opts.sbX, z: -226, stopSec: 0 },             // Subway South Exit
    { x: opts.sbX, z: -10.5, stopSec: 0 },            // Chandra / King Rd Junction
    { x: 0, z: -10.5, stopSec: 0 },                   // Return to Main Gate
  ];
}

/**
 * Closed waypoint loops verified against paved campus asphalt centerlines:
 * includes VIT Yellow Coaches, Tunnel Electric Shuttle Buses, Indian Auto Rickshaws, and Campus Taxis.
 */
const TRAFFIC_ROUTES = [
  // === 1. VIT YELLOW BUSES (Academic + East Girls Hostels) ===
  {
    vehicleType: 'bus',
    fleetNo: 'VIT-01',
    routeText: 'MAIN GATE • MGR • FOODYS • ANNA AUDI',
    cruiseSpeed: 7.4,
    startIndex: 0,
    waypoints: [
      { x: -62, z: -10.5, stopSec: 0 },
      { x: 0, z: -10.5, stopSec: 2.2 },
      { x: 249.5, z: -10.5, stopSec: 1.8 },
      { x: 250.5, z: -172, stopSec: 1.8 },
      { x: 250.5, z: -226, stopSec: 0 },
      { x: 130, z: -226, stopSec: 1.5 },
      { x: -62, z: -226, stopSec: 0 },
      { x: -62, z: -145, stopSec: 1.8 },
    ],
  },
  {
    vehicleType: 'bus',
    fleetNo: 'VIT-02',
    routeText: 'TT • MOTHER TERESA • ORIANA • AURORA • SJT',
    cruiseSpeed: 7.0,
    startIndex: 2,
    waypoints: [
      { x: 410, z: -226, stopSec: 0 },
      { x: 520, z: -226, stopSec: 1.8 },
      { x: 640, z: -226, stopSec: 2.2 },
      { x: 757, z: -226, stopSec: 0 },
      { x: 757, z: -172, stopSec: 0 },
      { x: 632, z: -172, stopSec: 2.0 },
      { x: 520, z: -175, stopSec: 0 },
      { x: 520, z: -226, stopSec: 0 },
      { x: 410, z: -226, stopSec: 1.6 },
    ],
  },

  // === 2. VIT TUNNEL SHUTTLE BUSES (Sky-Blue Electric Shuttles: Main Gate <-> Tunnel <-> Boys Hostels) ===
  {
    vehicleType: 'shuttle_bus',
    fleetNo: 'SHUTTLE-1',
    routeText: 'MAIN GATE • SUBWAY TUNNEL • ONE FOOD • ENZO • MH',
    colorHex: 0x0284c7,
    cruiseSpeed: 7.5,
    startIndex: 0,
    waypoints: buildTunnelBoysHostelLoop({ nbX: -63.1, sbX: -66.0, stopGate: 2.2, stopOneFood: 1.8, stopEnzo: 1.8 }),
  },
  {
    vehicleType: 'shuttle_bus',
    fleetNo: 'SHUTTLE-2',
    routeText: 'BOYS HOSTELS • SUBWAY EXPRESS • MAIN GATE',
    colorHex: 0x0ea5e9,
    cruiseSpeed: 7.3,
    startIndex: 10,
    waypoints: buildTunnelBoysHostelLoop({ nbX: -63.1, sbX: -66.0, stopGate: 2.0, stopOneFood: 1.8, stopEnzo: 1.8 }),
  },

  // === 3. INDIAN AUTO RICKSHAWS (Forest Green & Golden Yellow Bajaj RE Fleet) ===
  {
    vehicleType: 'auto_rickshaw',
    fleetNo: 'AUTO-1',
    cruiseSpeed: 8.6,
    startIndex: 4,
    waypoints: buildTunnelBoysHostelLoop({ nbX: -63.1, sbX: -66.0, stopGate: 1.4, stopOneFood: 1.5, stopEnzo: 1.5 }),
  },
  {
    vehicleType: 'auto_rickshaw',
    fleetNo: 'AUTO-2',
    cruiseSpeed: 8.4,
    startIndex: 14,
    waypoints: buildTunnelBoysHostelLoop({ nbX: -63.1, sbX: -66.0, stopGate: 1.2, stopOneFood: 1.4, stopEnzo: 1.4 }),
  },
  {
    vehicleType: 'auto_rickshaw',
    fleetNo: 'AUTO-3',
    cruiseSpeed: 8.2,
    startIndex: 0,
    waypoints: [
      { x: 41, z: -370, stopSec: 1.2 },  // One Food World / MH A
      { x: 41, z: -465, stopSec: 0 },    // MH B / F North Loop
      { x: 274, z: -465, stopSec: 1.2 }, // CO2 / MH D Annex
      { x: 480, z: -465, stopSec: 0 },   // MH G East / S2
      { x: 480, z: -370, stopSec: 1.4 }, // Stop: Waste & STP / S2 North
      { x: 274, z: -370, stopSec: 1.4 }, // Stop: Enzo / Chota Dhobi
    ],
  },
  {
    vehicleType: 'auto_rickshaw',
    fleetNo: 'AUTO-4',
    cruiseSpeed: 8.0,
    startIndex: 1,
    waypoints: [
      { x: 480, z: -465, stopSec: 0 },     // S2 North
      { x: 480, z: -292, stopSec: 0 },     // K-L-M Front Entrance
      { x: 843.5, z: -292, stopSec: 0 },   // Under MH P Block Breezeway!
      { x: 950, z: -292, stopSec: 1.3 },   // Stop: S1 / Chillout Plaza
      { x: 950, z: -396, stopSec: 1.2 },   // Stop: LH S Block / Parking
      { x: 843.5, z: -396, stopSec: 0 },   // P-Q North Roundabout
      { x: 843.5, z: -440, stopSec: 0 },   // N Block South Loop
      { x: 818, z: -440, stopSec: 0 },     // NW-SE Perimeter East Entry
      { x: 649, z: -452.5, stopSec: 0 },   // Across Northern Woods back to S2
    ],
  },
  {
    vehicleType: 'auto_rickshaw',
    fleetNo: 'AUTO-5',
    cruiseSpeed: 8.5,
    startIndex: 2,
    waypoints: [
      { x: 0, z: 18, stopSec: 1.5 },       // Main Gate
      { x: 0, z: -10.5, stopSec: 0 },
      { x: 252, z: -10.5, stopSec: 1.2 },  // Foodys / Greenos
      { x: 252, z: -226, stopSec: 0 },     // Jimmy Carter West
      { x: 520, z: -226, stopSec: 1.2 },   // Mother Teresa Gate
      { x: 758, z: -226, stopSec: 1.4 },   // Domino's / Lassi / SJT
      { x: 758, z: -128, stopSec: 1.4 },   // SJT South
      { x: 950, z: -128, stopSec: 0 },     // SJT East
      { x: 950, z: -226, stopSec: 1.2 },   // S1 Underpass Entrance
      { x: 252, z: -226, stopSec: 0 },
      { x: 252, z: -10.5, stopSec: 0 },
      { x: 0, z: -10.5, stopSec: 0 },
    ],
  },

  // === 4. VIT CAMPUS TAXIS / CABS (White & Yellow Roof Sign) ===
  {
    vehicleType: 'campus_taxi',
    fleetNo: 'TAXI-1',
    baseArchetype: 'modern_hatch',
    cruiseSpeed: 9.8,
    startIndex: 2,
    waypoints: buildTunnelBoysHostelLoop({ nbX: -63.1, sbX: -66.0, stopGate: 1.6, stopOneFood: 1.4, stopEnzo: 1.4 }),
  },
  {
    vehicleType: 'campus_taxi',
    fleetNo: 'TAXI-2',
    baseArchetype: 'sports_sedan',
    cruiseSpeed: 9.5,
    startIndex: 12,
    waypoints: buildTunnelBoysHostelLoop({ nbX: -63.1, sbX: -66.0, stopGate: 1.5, stopOneFood: 1.4, stopEnzo: 1.4 }),
  },
  {
    vehicleType: 'campus_taxi',
    fleetNo: 'TAXI-3',
    baseArchetype: 'modern_hatch',
    cruiseSpeed: 9.4,
    startIndex: 0,
    waypoints: [
      { x: 0, z: 24, stopSec: 1.5 },       // Main Gate
      { x: 0, z: -10.5, stopSec: 0 },
      { x: 252, z: -10.5, stopSec: 1.2 },  // Foodys
      { x: 252, z: -226, stopSec: 0 },
      { x: 480, z: -226, stopSec: 1.0 },   // MT Underpass Junction
      { x: 775, z: -226, stopSec: 1.4 },   // SJT / Domino's
      { x: 1080, z: -226, stopSec: 1.5 },  // PRP East Road Turnaround
      { x: 410, z: -226, stopSec: 0 },     // TT North
      { x: 410, z: -137, stopSec: 1.2 },   // TT / Lake
      { x: 252, z: -137, stopSec: 0 },
      { x: 252, z: -10.5, stopSec: 0 },
      { x: 0, z: -10.5, stopSec: 0 },
    ],
  },
  {
    vehicleType: 'campus_taxi',
    fleetNo: 'TAXI-4',
    baseArchetype: 'sports_sedan',
    cruiseSpeed: 9.2,
    startIndex: 6,
    waypoints: [
      { x: 0, z: 24, stopSec: 1.5 },
      { x: 0, z: -10.5, stopSec: 0 },
      { x: -63.1, z: -10.5, stopSec: 0 },
      { x: -63.1, z: -145, stopSec: 0 },
      { x: -63.1, z: -250.5, stopSec: 0 }, // Tunnel North
      { x: -63.1, z: -370, stopSec: 0 },
      { x: 274, z: -370, stopSec: 1.5 },   // Enzo
      { x: 480, z: -370, stopSec: 0 },
      { x: 480, z: -528, stopSec: 0 },     // Pool & Stadium Turn
      { x: 548, z: -528, stopSec: 1.8 },   // Stop: Swimming Pool / Open Stadium / Gym
      { x: 480, z: -528, stopSec: 0 },
      { x: 480, z: -370, stopSec: 0 },
      { x: -66.0, z: -370, stopSec: 0 },
      { x: -66.0, z: -250.5, stopSec: 0 }, // Tunnel South Return
      { x: -66.0, z: -10.5, stopSec: 0 },
      { x: 0, z: -10.5, stopSec: 0 },
    ],
  },
  {
    vehicleType: 'campus_taxi',
    fleetNo: 'TAXI-5',
    baseArchetype: 'modern_hatch',
    cruiseSpeed: 9.0,
    startIndex: 1,
    waypoints: [
      { x: 950.9, z: -396, stopSec: 0 },    // S1 North Surface Entering Tunnel (Incoming Lane)
      { x: 950.9, z: -340, stopSec: 0 },    // Entering Underground Tunnel (-6.2m)
      { x: 950.9, z: -250.5, stopSec: 0 },  // Deep Under Tracks (-6.2m)
      { x: 950.9, z: -132, stopSec: 0 },    // Emerging at SJT South Portal
      { x: 950.9, z: -40, stopSec: 1.2 },   // SJT Ground South Turn
      { x: 758, z: -40, stopSec: 1.4 },     // SJT Ground South Rd
      { x: 758, z: -128, stopSec: 1.2 },    // SJT South Rd
      { x: 946.0, z: -128, stopSec: 0 },    // S1 Outgoing Tunnel Portal
      { x: 946.0, z: -250.5, stopSec: 0 },  // Deep Under Tracks Return (-6.2m)
      { x: 946.0, z: -386, stopSec: 0 },    // Emerging at North Portal (Parking / LH S)
      { x: 946.0, z: -472, stopSec: 0 },    // North Cap
      { x: 1042, z: -472, stopSec: 1.2 },   // MH T Block East Perimeter
      { x: 1042, z: -326, stopSec: 1.4 },   // VIT Fields / LH S South
      { x: 878, z: -326, stopSec: 1.2 },    // Parking / Chillout
      { x: 878, z: -396, stopSec: 0 },
    ],
  },
];

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export class AICampusBusManager {
  constructor(scene, collisionManager) {
    this.scene = scene;
    this.collisionManager = collisionManager;
    this.group = new THREE.Group();
    this.group.name = 'AICampusBuses';
    scene.add(this.group);
    this.buses = [];
    this._indTimer = 0;

    this._initBuses();
  }

  _initBuses() {
    TRAFFIC_ROUTES.forEach((route) => {
      const vType = route.vehicleType;
      let built;
      let collisionRadius = 2.95;
      let halfW = 1.65;
      let halfL = 5.05;
      let wheelRadius = 0.5;
      let driverSeatOffset = [-0.66, 0.96, 3.55];
      let driverScale = 1.0;

      if (vType === 'auto_rickshaw') {
        built = buildVehicleModel('auto_rickshaw', { colorHex: 0x15803d, roofHex: 0xfacc15 });
        collisionRadius = 1.25;
        halfW = 0.9;
        halfL = 1.55;
        wheelRadius = 0.22;
        driverSeatOffset = [0, 0.32, 0.36];
        driverScale = 0.85;
      } else if (vType === 'campus_taxi') {
        built = buildVehicleModel('campus_taxi', { baseArchetype: route.baseArchetype || 'modern_hatch', colorHex: 0xf8fafc });
        collisionRadius = 1.75;
        halfW = 1.1;
        halfL = 2.3;
        wheelRadius = 0.33;
        driverSeatOffset = [-0.36, 0.24, 0.14];
        driverScale = 0.86;
      } else if (vType === 'shuttle_bus') {
        built = buildVehicleModel('bus', {
          fleetNo: route.fleetNo,
          routeText: route.routeText,
          colorHex: route.colorHex ?? 0x0284c7,
        });
        built.root.scale.setScalar(0.84);
        collisionRadius = 2.55;
        halfW = 1.4;
        halfL = 4.2;
        wheelRadius = 0.42;
        driverSeatOffset = [-0.66, 0.96, 3.55];
      } else {
        built = buildVehicleModel('bus', {
          fleetNo: route.fleetNo,
          routeText: route.routeText,
        });
      }

      const wps = route.waypoints;
      const idx = route.startIndex % wps.length;
      const nextIdx = (idx + 1) % wps.length;
      const p0 = wps[idx];
      const p1 = wps[nextIdx];
      const initialRotY = Math.atan2(p1.x - p0.x, p1.z - p0.z);
      const y0 = sampleCampusRoadY(p0.x, p0.z);

      built.root.rotation.order = 'YXZ';
      built.root.position.set(p0.x, y0, p0.z);
      built.root.rotation.y = initialRotY;
      this.group.add(built.root);

      this.buses.push({
        vehicleType: vType,
        fleetNo: route.fleetNo,
        routeText: route.routeText || vType,
        cruiseSpeed: route.cruiseSpeed,
        waypoints: wps,
        wpIndex: nextIdx,
        built,
        position: built.root.position,
        rotY: initialRotY,
        speed: route.cruiseSpeed * 0.6,
        wheelSpin: 0,
        stopWait: 0,
        hornCooldown: 0,
        isBraking: false,
        turnSignal: 0,
        collisionRadius,
        halfW,
        halfL,
        wheelRadius,
        driverSeatOffset,
        driverScale,
      });
    });
  }

  setVisible(visible) {
    this.group.visible = visible;
  }

  update(dt, player, vehicleManager, audioManager, nightOrRain = false) {
    if (!this.group.visible) return;
    const clampedDt = Math.min(dt, 0.05);
    this._indTimer += clampedDt;
    const blinkOn = Math.floor(this._indTimer * 2.4) % 2 === 0;

    const activeVeh = vehicleManager?.activeVehicle || null;
    const playerPos = player?.position || null;

    for (let i = 0; i < this.buses.length; i++) {
      const bus = this.buses[i];
      if (bus.hornCooldown > 0) bus.hornCooldown -= clampedDt;

      const targetWp = bus.waypoints[bus.wpIndex];
      const nextWp = bus.waypoints[(bus.wpIndex + 1) % bus.waypoints.length];
      const dx = targetWp.x - bus.position.x;
      const dz = targetWp.z - bus.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 1.65) {
        if (bus.stopWait <= 0 && targetWp.stopSec > 0) {
          bus.stopWait = targetWp.stopSec;
        }
        if (bus.stopWait > 0) {
          bus.stopWait -= clampedDt;
          bus.speed = Math.max(0, bus.speed - 14 * clampedDt);
          bus.isBraking = true;
          bus.turnSignal = 0;
        } else {
          bus.wpIndex = (bus.wpIndex + 1) % bus.waypoints.length;
        }
      }

      const curWp = bus.waypoints[bus.wpIndex];
      const ddx = curWp.x - bus.position.x;
      const ddz = curWp.z - bus.position.z;
      const curDist = Math.hypot(ddx, ddz);
      const desiredYaw = Math.atan2(ddx, ddz);
      const yawDiff = wrapAngle(desiredYaw - bus.rotY);

      const lookYaw = Math.atan2(nextWp.x - curWp.x, nextWp.z - curWp.z);
      const upcomingTurn = wrapAngle(lookYaw - desiredYaw);
      if (Math.abs(yawDiff) > 0.14) {
        bus.turnSignal = yawDiff > 0 ? 1 : -1;
      } else if (curDist < 14 && Math.abs(upcomingTurn) > 0.35) {
        bus.turnSignal = upcomingTurn > 0 ? 1 : -1;
      } else {
        bus.turnSignal = 0;
      }

      // Obstacle Yielding: brake cleanly for player, driven vehicle, or other traffic ahead
      let blockedAhead = false;
      const fwdX = Math.sin(bus.rotY);
      const fwdZ = Math.cos(bus.rotY);

      const checkYieldTarget = (tx, tz, minClear = 7.5, lateralTol = 2.0) => {
        const vx = tx - bus.position.x;
        const vz = tz - bus.position.z;
        const along = vx * fwdX + vz * fwdZ;
        const lateral = Math.abs(vx * fwdZ - vz * fwdX);
        if (along > 0 && along < minClear && lateral < lateralTol) {
          blockedAhead = true;
        }
      };

      if (playerPos && !activeVeh && Math.abs(playerPos.y - bus.position.y) < 3.0) {
        checkYieldTarget(playerPos.x, playerPos.z, bus.halfL + 3.2, bus.halfW + 0.55);
      }
      if (activeVeh && Math.abs(activeVeh.position.y - bus.position.y) < 3.0) {
        checkYieldTarget(activeVeh.position.x, activeVeh.position.z, bus.halfL + 5.0, bus.halfW + 0.7);
      }
      for (let j = 0; j < this.buses.length; j++) {
        if (i === j) continue;
        const other = this.buses[j];
        if (Math.abs(other.position.y - bus.position.y) > 2.8) continue;
        checkYieldTarget(other.position.x, other.position.z, bus.halfL + other.halfL + 2.8, Math.max(bus.halfW, other.halfW) + 0.45);
      }

      if (bus.stopWait <= 0) {
        if (blockedAhead) {
          bus.speed = Math.max(0, bus.speed - 16 * clampedDt);
          bus.isBraking = true;
          if (bus.hornCooldown <= 0 && playerPos && Math.hypot(playerPos.x - bus.position.x, playerPos.z - bus.position.z) < 15) {
            bus.hornCooldown = 4.2;
            audioManager?.playHorn?.(bus.vehicleType === 'auto_rickshaw' || bus.vehicleType === 'campus_taxi' ? 'car' : 'bus');
          }
        } else {
          const cornerSlow = Math.abs(yawDiff) > 0.25 ? 0.58 : curWp.stopSec > 0 && curDist < 10 ? 0.65 : 1.0;
          const targetSpd = bus.cruiseSpeed * cornerSlow;
          if (bus.speed < targetSpd) bus.speed = Math.min(targetSpd, bus.speed + 5.6 * clampedDt);
          else bus.speed = Math.max(targetSpd, bus.speed - 7.5 * clampedDt);
          bus.isBraking = bus.speed > targetSpd + 0.4;
        }
      }

      const maxYawStep = Math.min(1.65, Math.max(0.3, bus.speed * 0.25)) * clampedDt;
      bus.rotY += THREE.MathUtils.clamp(yawDiff, -maxYawStep, maxYawStep);

      bus.position.x += Math.sin(bus.rotY) * bus.speed * clampedDt;
      bus.position.z += Math.cos(bus.rotY) * bus.speed * clampedDt;

      // Exact Road & Tunnel Ramp Elevation + Local Slope Pitch (post-turn heading)
      const postFwdX = Math.sin(bus.rotY);
      const postFwdZ = Math.cos(bus.rotY);
      const roadY = sampleCampusRoadY(bus.position.x, bus.position.z, bus.position.y);
      bus.position.y = roadY;
      const yAhead = sampleCampusRoadY(bus.position.x + postFwdX * 0.6, bus.position.z + postFwdZ * 0.6, roadY);
      const yBack = sampleCampusRoadY(bus.position.x - postFwdX * 0.6, bus.position.z - postFwdZ * 0.6, roadY);
      const slopeUp = Math.atan2(yAhead - yBack, 1.2);

      bus.built.root.rotation.y = bus.rotY;
      bus.built.root.rotation.x = THREE.MathUtils.lerp(bus.built.root.rotation.x, -slopeUp, Math.min(1, clampedDt * 12));

      const wheelStep = (bus.speed * clampedDt) / bus.wheelRadius;
      bus.wheelSpin += wheelStep;

      // Distance visibility & shadow culling
      const refPos = activeVeh?.position || playerPos;
      let busVisible = true;
      if (refPos) {
        const camDist = Math.hypot(bus.position.x - refPos.x, bus.position.z - refPos.z);
        busVisible = camDist < 135;
        bus.built.root.visible = busVisible;
        const wantShadow = camDist < 42;
        if (bus.castShadowActive !== wantShadow) {
          bus.castShadowActive = wantShadow;
          setSubtreeCastShadow(bus.built.root, wantShadow);
        }
      }

      if (busVisible) {
        bus.built.wheels.forEach((w) => {
          const sign = Math.abs(w.rotation.y) > 1.5 ? -1 : 1;
          w.rotation.x = bus.wheelSpin * sign;
        });
        const frontAngle = THREE.MathUtils.clamp(yawDiff * 0.65, -0.4, 0.4);
        bus.built.frontPivots.forEach((fp) => {
          fp.rotation.y = frontAngle;
        });
        if (bus.built.steeringWheel) {
          bus.built.steeringWheel.rotation.z = frontAngle * 4.8;
        }
        bus.built.tiltGroup.rotation.z = THREE.MathUtils.lerp(
          bus.built.tiltGroup.rotation.z,
          THREE.MathUtils.clamp(yawDiff * bus.speed * 0.015, -0.06, 0.06),
          clampedDt * 5
        );

        const inTunnel = roadY < -0.5;
        if (bus.built.lightRefs) {
          const { brakeLights, leftIndMat, rightIndMat, headMat, domeLampMat } = bus.built.lightRefs;
          if (headMat) headMat.emissiveIntensity = nightOrRain || inTunnel ? 2.6 : 1.25;
          if (domeLampMat) domeLampMat.emissiveIntensity = nightOrRain || inTunnel ? 1.35 : 0.45;
          if (brakeLights) {
            brakeLights.forEach((m) => {
              if (m.material?.emissiveIntensity !== undefined) {
                m.material.emissiveIntensity = bus.isBraking ? 2.4 : 0.7;
              }
            });
          }
          if (leftIndMat) leftIndMat.emissiveIntensity = bus.turnSignal === -1 && blinkOn ? 2.2 : 0.05;
          if (rightIndMat) rightIndMat.emissiveIntensity = bus.turnSignal === 1 && blinkOn ? 2.2 : 0.05;
        }
      }

      // Soft foot repulsion if player walks into side/front of an AI vehicle
      if (playerPos && !activeVeh && Math.abs(playerPos.y - bus.position.y) < 2.2) {
        const relX = playerPos.x - bus.position.x;
        const relZ = playerPos.z - bus.position.z;
        const cos = Math.cos(bus.rotY);
        const sin = Math.sin(bus.rotY);
        const localX = relX * cos - relZ * sin;
        const localZ = relX * sin + relZ * cos;
        if (Math.abs(localX) < bus.halfW && Math.abs(localZ) < bus.halfL) {
          const pushX = bus.halfW - Math.abs(localX);
          const pushZ = bus.halfL - Math.abs(localZ);
          let corrLocalX = 0;
          let corrLocalZ = 0;
          if (pushX < pushZ) corrLocalX = Math.sign(localX || 1) * pushX;
          else corrLocalZ = Math.sign(localZ || 1) * pushZ;
          playerPos.x += corrLocalX * cos + corrLocalZ * sin;
          playerPos.z += -corrLocalX * sin + corrLocalZ * cos;
          player.mesh.position.copy(playerPos);
        }
      }
    }
  }
}
