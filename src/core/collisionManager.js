import * as THREE from 'three';

/**
 * AABB Collision Manager with group/tag filtering so exterior and interior
 * colliders can be toggled cleanly without recreating geometry.
 */
export class CollisionManager {
  constructor() {
    this.colliders = [];
    this.floors = [];
    this.ramps = [];
    this.activeGroup = 'exterior';
    this.worldBounds = {
      minX: -95,
      maxX: 95,
      minZ: -95,
      maxZ: 95,
    };
  }

  setActiveGroup(group) {
    this.activeGroup = group;
  }

  setWorldBounds(bounds) {
    this.worldBounds = { ...bounds };
  }

  /**
   * Register an axis-aligned bounding box.
   */
  addBox(minX, minY, minZ, maxX, maxY, maxZ, group = 'exterior', label = '') {
    this.colliders.push({
      minX: Math.min(minX, maxX),
      minY: Math.min(minY, maxY),
      minZ: Math.min(minZ, maxZ),
      maxX: Math.max(minX, maxX),
      maxY: Math.max(minY, maxY),
      maxZ: Math.max(minZ, maxZ),
      group,
      label,
    });
  }

  /**
   * Register a box centered at (cx, cy, cz) with dimensions (w, h, d).
   */
  addCenteredBox(cx, cy, cz, w, h, d, group = 'exterior', label = '') {
    this.addBox(
      cx - w / 2,
      cy - h / 2,
      cz - d / 2,
      cx + w / 2,
      cy + h / 2,
      cz + d / 2,
      group,
      label
    );
  }

  /**
   * Register a Three.js Object3D's world-space bounding box.
   */
  addObject(object3D, group = 'exterior', label = '') {
    object3D.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(object3D);
    this.addBox(box.min.x, box.min.y, box.min.z, box.max.x, box.max.y, box.max.z, group, label);
  }

  clearGroup(group) {
    this.colliders = this.colliders.filter((c) => c.group !== group);
    this.floors = this.floors.filter((f) => f.group !== group);
    this.ramps = this.ramps.filter((r) => r.group !== group);
  }

  /**
   * Register a walkable horizontal floor slab at height `y`.
   */
  addFloor(minX, maxX, minZ, maxZ, y, group = 'interior') {
    this.floors.push({
      minX: Math.min(minX, maxX),
      maxX: Math.max(minX, maxX),
      minZ: Math.min(minZ, maxZ),
      maxZ: Math.max(minZ, maxZ),
      y,
      group,
    });
  }

  /**
   * Register a walkable staircase/ramp interpolating linearly from (yStart at zStart)
   * to (yEnd at zEnd) along either 'z' or 'x' axis.
   */
  addRamp(minX, maxX, minZ, maxZ, axis, startCoord, endCoord, yStart, yEnd, group = 'interior') {
    this.ramps.push({
      minX: Math.min(minX, maxX),
      maxX: Math.max(minX, maxX),
      minZ: Math.min(minZ, maxZ),
      maxZ: Math.max(minZ, maxZ),
      axis,
      startCoord,
      endCoord,
      yStart,
      yEnd,
      group,
    });
  }

  /**
   * Returns the highest walkable surface Y below/near `currentY + stepHeight`.
   */
  getGroundHeight(x, z, currentY) {
    let bestY = 0;
    const stepAllowance = currentY + 0.65;

    for (let i = 0; i < this.floors.length; i++) {
      const f = this.floors[i];
      if (f.group !== this.activeGroup) continue;
      if (x >= f.minX && x <= f.maxX && z >= f.minZ && z <= f.maxZ) {
        if (f.y <= stepAllowance && f.y > bestY) {
          bestY = f.y;
        }
      }
    }

    for (let i = 0; i < this.ramps.length; i++) {
      const r = this.ramps[i];
      if (r.group !== this.activeGroup) continue;
      if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
        const coord = r.axis === 'z' ? z : x;
        const t = Math.max(0, Math.min(1, (coord - r.startCoord) / (r.endCoord - r.startCoord)));
        const ry = r.yStart + t * (r.yEnd - r.yStart);
        if (ry <= stepAllowance && ry > bestY) {
          bestY = ry;
        }
      }
    }

    return bestY;
  }

  /**
   * Resolves horizontal circle-vs-AABB collisions for a character cylinder
   * and returns the resolved position (mutating `position` in place).
   */
  resolvePlayer(position, radius = 0.42, height = 1.75) {
    const playerMinY = position.y + 0.08;
    const playerMaxY = position.y + height;

    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      if (c.group !== this.activeGroup) continue;

      // Vertical overlap check
      if (playerMaxY <= c.minY || playerMinY >= c.maxY) continue;

      // Closest point on AABB XZ to player center
      const closestX = Math.max(c.minX, Math.min(position.x, c.maxX));
      const closestZ = Math.max(c.minZ, Math.min(position.z, c.maxZ));

      const dx = position.x - closestX;
      const dz = position.z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = radius - dist;
          position.x += (dx / dist) * push;
          position.z += (dz / dist) * push;
        } else {
          // Player center is inside AABB; push out along shallowest axis
          const penLeft = Math.abs(position.x - c.minX);
          const penRight = Math.abs(c.maxX - position.x);
          const penFront = Math.abs(position.z - c.minZ);
          const penBack = Math.abs(c.maxZ - position.z);
          const minPen = Math.min(penLeft, penRight, penFront, penBack);

          if (minPen === penLeft) position.x = c.minX - radius;
          else if (minPen === penRight) position.x = c.maxX + radius;
          else if (minPen === penFront) position.z = c.minZ - radius;
          else position.z = c.maxZ + radius;
        }
      }
    }

    // Clamp to active world bounds
    position.x = Math.max(
      this.worldBounds.minX + radius,
      Math.min(this.worldBounds.maxX - radius, position.x)
    );
    position.z = Math.max(
      this.worldBounds.minZ + radius,
      Math.min(this.worldBounds.maxZ - radius, position.z)
    );

    return position;
  }
}
