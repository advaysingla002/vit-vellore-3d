import * as THREE from 'three';

const BROWN_STEP_MAT = new THREE.MeshStandardMaterial({
  color: 0x7c4a27,
  roughness: 0.55,
  metalness: 0.08,
});

const STEEL_RAIL_MAT = new THREE.MeshStandardMaterial({
  color: 0xe2e8f0,
  roughness: 0.2,
  metalness: 0.85,
});

/**
 * Builds a brown staircase flight along the Z axis with stainless-steel
 * side railings (newel posts with ball finials, sloped top handrail, and
 * 3 parallel mid-rails) and registers its walkable collision ramp.
 */
export function buildStairFlightWithRailings(
  group,
  collisionManager,
  xMin,
  xMax,
  zStart,
  zEnd,
  yStart,
  yEnd,
  groupId,
  steps = 14
) {
  const w = xMax - xMin;
  const dz = (zEnd - zStart) / steps;
  const dy = (yEnd - yStart) / steps;

  // 1. Brown stair treads
  for (let i = 0; i < steps; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(w, dy, Math.abs(dz)), BROWN_STEP_MAT);
    step.position.set((xMin + xMax) / 2, yStart + dy * (i + 0.5), zStart + dz * (i + 0.5));
    step.receiveShadow = true;
    group.add(step);
  }

  // 2. Stainless-steel side railings on both left and right edges
  const spanZ = zEnd - zStart;
  const spanY = yEnd - yStart;
  const railLen = Math.hypot(spanZ, spanY);
  const slopeAngle = Math.atan2(spanY, spanZ);
  const midZ = (zStart + zEnd) / 2;
  const midY = (yStart + yEnd) / 2;

  for (const rx of [xMin + 0.08, xMax - 0.08]) {
    // Vertical posts (start, middle, end)
    for (let p = 0; p <= 2; p++) {
      const t = p / 2;
      const pz = zStart + spanZ * t;
      const py = yStart + spanY * t;
      const postH = 0.96;
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(p === 0 ? 0.042 : 0.028, p === 0 ? 0.046 : 0.028, postH, 10),
        STEEL_RAIL_MAT
      );
      post.position.set(rx, py + postH / 2, pz);
      group.add(post);

      if (p === 0) {
        const finial = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 10), STEEL_RAIL_MAT);
        finial.position.set(rx, py + postH + 0.04, pz);
        group.add(finial);
      }
    }

    // Sloped top handrail + 3 parallel thinner mid-rails
    const railSpecs = [
      { yOff: 0.94, r: 0.032 },
      { yOff: 0.72, r: 0.014 },
      { yOff: 0.52, r: 0.014 },
      { yOff: 0.32, r: 0.014 },
    ];
    for (const { yOff, r } of railSpecs) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(r, r, railLen, 8), STEEL_RAIL_MAT);
      rail.position.set(rx, midY + yOff, midZ);
      rail.rotation.x = Math.PI / 2 - slopeAngle;
      group.add(rail);
    }
  }

  // 3. Walkable ramp collider
  collisionManager.addRamp(
    xMin,
    xMax,
    Math.min(zStart, zEnd),
    Math.max(zStart, zEnd),
    'z',
    zStart,
    zEnd,
    yStart,
    yEnd,
    groupId
  );
}
