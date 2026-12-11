import * as THREE from 'three';
import { createSignTexture } from '../core/textures.js';
import { buildVehicleModel } from '../vehicles/vehicleModels.js';

/**
 * Connected campus road infrastructure:
 * - Major Intersection Zebra Crosswalks & Speed Humps
 * - Campus Direction Signposts & 30 KM/H Road Signs
 * - 2 Ambient campus utility vehicles
 */
export function buildCampusTransitInfra(collisionManager) {
  const group = new THREE.Group();
  group.name = 'CampusTransitInfrastructure';

  const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.72 });
  const whitePaintMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  // Pedestrian Crosswalks & Subtle Speed Humps on Main Campus Roads
  function addZebraCrosswalk(cx, cz, width, eastWest = false) {
    const numStripes = Math.floor(width / 0.9);
    for (let i = 0; i < numStripes; i++) {
      const offset = (i - (numStripes - 1) / 2) * 0.9;
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 2.6), whitePaintMat);
      stripe.rotation.x = -Math.PI / 2;
      if (eastWest) stripe.rotation.z = Math.PI / 2;
      stripe.position.set(eastWest ? cx : cx + offset, 0.028, eastWest ? cz + offset : cz);
      group.add(stripe);
    }
  }
  addZebraCrosswalk(244, -12, 8.5, true);    // King Rd @ Foodys
  addZebraCrosswalk(252, -20, 6.8, false);   // Naipaul Ave @ King Rd
  addZebraCrosswalk(-64, -146, 7.2, false);  // Chandra Ave @ Anna Audi
  addZebraCrosswalk(130, -226, 7.6, true);    // Jimmy Carter Road crossing
  addZebraCrosswalk(640, -226, 6.2, true);   // Jimmy Carter Rd @ Oriana Haven

  const humpMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.72 });
  [
    { x: 42, z: -12, w: 9.2, eastWest: true },
    { x: 185, z: -12, w: 9.2, eastWest: true },
    { x: 465, z: -226, w: 6.4, eastWest: true },
  ].forEach((h) => {
    const strip = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, h.w, 8, 1, false, 0, Math.PI), humpMat);
    strip.rotation.z = Math.PI / 2;
    if (h.eastWest) strip.rotation.y = Math.PI / 2;
    strip.position.set(h.x, 0.02, h.z);
    group.add(strip);
  });

  // 3. Directional Campus Signposts & Road Regulation Signs (30 KM/H & Crosswalk)
  function addDirectionPost(x, z, ry, lines, bg = '#132a4a', fg = '#ffffff') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 3.2, 8), steelMat);
    pole.position.set(x, 1.6, z);
    pole.castShadow = true;
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 1.05, 0.1),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(lines, {
          width: 384,
          height: 210,
          bgColor: bg,
          textColor: fg,
          font: 'bold 28px sans-serif',
          borderColor: '#f4b400',
        }),
      })
    );
    board.position.set(x, 2.75, z);
    board.rotation.y = ry;
    group.add(pole, board);
    if (collisionManager) {
      collisionManager.addCenteredBox(x, 1.6, z, 0.35, 3.2, 0.35, 'exterior', 'Campus Signpost');
    }
  }

  addDirectionPost(-57, -5, 0.4, ['<- PARKING & GDN', '^ MGR / LIBRARY', '-> TT & HOSTELS']);
  addDirectionPost(244, -4, -0.45, ['<- MGR / MAIN GATE', '^ NORTH CAMPUS', '-> EAST HOSTELS']);
  addDirectionPost(244, -219, 0.4, ['<- MAIN GATE / MGR', '^ NORTH CAMPUS ROAD', '-> TT / HOSTELS']);
  addDirectionPost(-10, 34, 0, ['SPEED LIMIT 30', 'CAMPUS BUS ZONE'], '#991b1b', '#facc15');
  addDirectionPost(256, -96, -Math.PI / 2, ['P EAST PARKING', 'FOODYS & BAKERY'], '#1d4ed8', '#ffffff');

  // 4. Ambient AI Campus Utility & Security Traffic
  const ambientTraffic = [];
  const trafficSpecs = [
    {
      archetype: 'utility',
      color: 0xf59e0b,
      speed: 5.2,
      waypoints: [
        [-58, -12], [248, -12], [248, -86], [-58, -86],
      ],
    },
    {
      archetype: 'sports_sedan',
      color: 0xf8fafc,
      speed: 6.4,
      waypoints: [
        [-58, -226], [526, -226], [526, -366], [-58, -366],
      ],
    },
  ];

  trafficSpecs.forEach((ts) => {
    const built = buildVehicleModel(ts.archetype, { colorHex: ts.color });
    const p0 = ts.waypoints[0];
    const p1 = ts.waypoints[1];
    const yaw = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]);
    built.root.position.set(p0[0], 0, p0[1]);
    built.root.rotation.y = yaw;
    built.root.userData.dynamic = true;
    group.add(built.root);
    ambientTraffic.push({
      ...ts,
      built,
      position: built.root.position,
      rotY: yaw,
      wpIndex: 1,
      currSpeed: ts.speed,
      wheelSpin: 0,
    });
  });

  function update(dt, playerPos, activeVehicle, nightOrRainOn = false) {
    const cDt = Math.min(dt, 0.05);
    for (let i = 0; i < ambientTraffic.length; i++) {
      const t = ambientTraffic[i];
      const wp = t.waypoints[t.wpIndex];
      const dx = wp[0] - t.position.x;
      const dz = wp[1] - t.position.z;
      const d = Math.hypot(dx, dz);
      if (d < 1.8) {
        t.wpIndex = (t.wpIndex + 1) % t.waypoints.length;
      }

      const desiredYaw = Math.atan2(dx, dz);
      let diff = desiredYaw - t.rotY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      t.rotY += THREE.MathUtils.clamp(diff, -1.8 * cDt, 1.8 * cDt);

      // Yield for player or driven vehicle directly ahead
      let blocked = false;
      const fwdX = Math.sin(t.rotY);
      const fwdZ = Math.cos(t.rotY);
      const checkObstacle = (ox, oz, clear = 6.5) => {
        const vx = ox - t.position.x;
        const vz = oz - t.position.z;
        const along = vx * fwdX + vz * fwdZ;
        const lat = Math.abs(vx * fwdZ - vz * fwdX);
        if (along > 0 && along < clear && lat < 1.8) blocked = true;
      };
      if (playerPos && !activeVehicle) checkObstacle(playerPos.x, playerPos.z, 6.2);
      if (activeVehicle) checkObstacle(activeVehicle.position.x, activeVehicle.position.z, 8.2);

      const targetSpd = blocked ? 0 : t.speed;
      t.currSpeed = THREE.MathUtils.lerp(t.currSpeed, targetSpd, cDt * 4.5);
      t.position.x += Math.sin(t.rotY) * t.currSpeed * cDt;
      t.position.z += Math.cos(t.rotY) * t.currSpeed * cDt;
      t.built.root.rotation.y = t.rotY;

      t.wheelSpin += (t.currSpeed * cDt) / 0.32;
      t.built.wheels.forEach((w) => {
        const s = Math.abs(w.rotation.y) > 1.5 ? -1 : 1;
        w.rotation.x = t.wheelSpin * s;
      });
      if (t.built.lightRefs?.headMat) {
        t.built.lightRefs.headMat.emissiveIntensity = nightOrRainOn ? 2.2 : 0.9;
      }
      if (t.built.lightRefs?.brakeLights) {
        t.built.lightRefs.brakeLights.forEach((m) => {
          if (m.material?.emissiveIntensity !== undefined) {
            m.material.emissiveIntensity = blocked ? 2.4 : nightOrRainOn ? 1.0 : 0.5;
          }
        });
      }
    }
  }

  return { group, ambientTraffic, update };
}
