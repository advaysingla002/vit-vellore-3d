import * as THREE from 'three';

const CELL_SIZE = 12;

/**
 * AABB Collision Manager with 2D spatial hash grid & group/tag filtering
 * so exterior and interior colliders resolve in O(1) local cells.
 */
export class CollisionManager {
  constructor() {
    this.colliders = [];
    this.floors = [];
    this.ramps = [];
    this._collidersByGroup = new Map();
    this._gridByGroup = new Map();
    this._floorsByGroup = new Map();
    this._rampsByGroup = new Map();
    this._queryStamp = 1;
    this.activeGroup = 'exterior';
    this.worldBounds = {
      minX: -95,
      maxX: 95,
      minZ: -95,
      maxZ: 95,
    };
  }

  _pushToBucket(map, group, item) {
    let arr = map.get(group);
    if (!arr) {
      arr = [];
      map.set(group, arr);
    }
    arr.push(item);
  }

  _insertIntoGrid(group, item) {
    let grid = this._gridByGroup.get(group);
    if (!grid) {
      grid = new Map();
      this._gridByGroup.set(group, grid);
    }
    const gx0 = Math.floor(item.minX / CELL_SIZE);
    const gx1 = Math.floor(item.maxX / CELL_SIZE);
    const gz0 = Math.floor(item.minZ / CELL_SIZE);
    const gz1 = Math.floor(item.maxZ / CELL_SIZE);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const key = (gx + 2048) * 4096 + (gz + 2048);
        let cell = grid.get(key);
        if (!cell) {
          cell = [];
          grid.set(key, cell);
        }
        cell.push(item);
      }
    }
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
    const item = {
      minX: Math.min(minX, maxX),
      minY: Math.min(minY, maxY),
      minZ: Math.min(minZ, maxZ),
      maxX: Math.max(minX, maxX),
      maxY: Math.max(minY, maxY),
      maxZ: Math.max(minZ, maxZ),
      group,
      label,
    };
    this.colliders.push(item);
    this._pushToBucket(this._collidersByGroup, group, item);
    this._insertIntoGrid(group, item);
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
    this._collidersByGroup.delete(group);
    this._gridByGroup.delete(group);
    this._floorsByGroup.delete(group);
    this._rampsByGroup.delete(group);
  }

  /**
   * Register a walkable horizontal floor slab at height `y`.
   */
  addFloor(minX, maxX, minZ, maxZ, y, group = 'interior') {
    const item = {
      minX: Math.min(minX, maxX),
      maxX: Math.max(minX, maxX),
      minZ: Math.min(minZ, maxZ),
      maxZ: Math.max(minZ, maxZ),
      y,
      group,
    };
    this.floors.push(item);
    this._pushToBucket(this._floorsByGroup, group, item);
  }

  /**
   * Register a walkable staircase/ramp interpolating linearly from (yStart at zStart)
   * to (yEnd at zEnd) along either 'z' or 'x' axis.
   */
  addRamp(
    minX,
    maxX,
    minZ,
    maxZ,
    axis,
    startCoord,
    endCoord,
    yStart,
    yEnd,
    group = 'interior',
    allowBelowGround = false
  ) {
    const item = {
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
      allowBelowGround,
    };
    this.ramps.push(item);
    this._pushToBucket(this._rampsByGroup, group, item);
  }

  /**
   * Returns the highest walkable surface Y below/near `currentY + stepHeight`.
   */
  getGroundHeight(x, z, currentY) {
    let bestY = 0;
    let belowGroundY = null;
    const stepAllowance = currentY + 0.65;
    const activeFloors = this._floorsByGroup.get(this.activeGroup) || [];
    const activeRamps = this._rampsByGroup.get(this.activeGroup) || [];

    for (let i = 0; i < activeFloors.length; i++) {
      const f = activeFloors[i];
      if (x >= f.minX && x <= f.maxX && z >= f.minZ && z <= f.maxZ) {
        if (f.y <= stepAllowance && f.y > bestY) {
          bestY = f.y;
        }
      }
    }

    for (let i = 0; i < activeRamps.length; i++) {
      const r = activeRamps[i];
      if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
        const coord = r.axis === 'z' ? z : x;
        const t = Math.max(0, Math.min(1, (coord - r.startCoord) / (r.endCoord - r.startCoord)));
        const ry = r.yStart + t * (r.yEnd - r.yStart);
        if (ry <= stepAllowance) {
          if (r.allowBelowGround) {
            // Only lock onto an underground floor/ramp if the entity is already near its depth (or near surface entry)
            if (ry >= currentY - 1.65 && (belowGroundY === null || ry > belowGroundY)) {
              belowGroundY = ry;
            }
          } else if (ry > bestY) {
            bestY = ry;
          }
        }
      }
    }

    return belowGroundY ?? bestY;
  }

  /**
   * Resolves horizontal circle-vs-AABB collisions for a character cylinder
   * and returns the resolved position (mutating `position` in place).
   */
  resolvePlayer(position, radius = 0.42, height = 1.75) {
    const playerMinY = position.y + 0.08;
    const playerMaxY = position.y + height;
    const grid = this._gridByGroup.get(this.activeGroup);

    if (grid) {
      const stamp = ++this._queryStamp;
      const pad = radius + 0.5;
      const gx0 = Math.floor((position.x - pad) / CELL_SIZE);
      const gx1 = Math.floor((position.x + pad) / CELL_SIZE);
      const gz0 = Math.floor((position.z - pad) / CELL_SIZE);
      const gz1 = Math.floor((position.z + pad) / CELL_SIZE);

      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
          const cell = grid.get((gx + 2048) * 4096 + (gz + 2048));
          if (!cell) continue;
          for (let i = 0; i < cell.length; i++) {
            const c = cell[i];
            if (c._qStamp === stamp) continue;
            c._qStamp = stamp;

            if (playerMaxY <= c.minY || playerMinY >= c.maxY) continue;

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

  /**
   * Clips a camera ray segment from `target` to `desiredPos` against substantial
   * exterior/interior architectural AABBs so the camera never clips inside walls.
   */
  clipCameraRay(target, desiredPos, pad = 0.3) {
    const dx = desiredPos.x - target.x;
    const dy = desiredPos.y - target.y;
    const dz = desiredPos.z - target.z;
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.1) return desiredPos;

    const invX = dx !== 0 ? 1 / dx : 1e9;
    const invY = dy !== 0 ? 1 / dy : 1e9;
    const invZ = dz !== 0 ? 1 / dz : 1e9;

    const grid = this._gridByGroup.get(this.activeGroup);
    let bestT = 1.0;

    if (grid) {
      const stamp = ++this._queryStamp;
      const gx0 = Math.floor((Math.min(target.x, desiredPos.x) - pad) / CELL_SIZE);
      const gx1 = Math.floor((Math.max(target.x, desiredPos.x) + pad) / CELL_SIZE);
      const gz0 = Math.floor((Math.min(target.z, desiredPos.z) - pad) / CELL_SIZE);
      const gz1 = Math.floor((Math.max(target.z, desiredPos.z) + pad) / CELL_SIZE);

      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
          const cell = grid.get((gx + 2048) * 4096 + (gz + 2048));
          if (!cell) continue;
          for (let i = 0; i < cell.length; i++) {
            const c = cell[i];
            if (c._qStamp === stamp) continue;
            c._qStamp = stamp;

            const spanX = c.maxX - c.minX;
            const spanZ = c.maxZ - c.minZ;
            if (c.maxY - c.minY < 1.8 || Math.min(spanX, spanZ) < 0.75) continue;

            const minX = c.minX - pad;
            const maxX = c.maxX + pad;
            const minY = c.minY - pad;
            const maxY = c.maxY + pad;
            const minZ = c.minZ - pad;
            const maxZ = c.maxZ + pad;

            const tx1 = (minX - target.x) * invX;
            const tx2 = (maxX - target.x) * invX;
            const ty1 = (minY - target.y) * invY;
            const ty2 = (maxY - target.y) * invY;
            const tz1 = (minZ - target.z) * invZ;
            const tz2 = (maxZ - target.z) * invZ;

            const tmin = Math.max(Math.min(tx1, tx2), Math.min(ty1, ty2), Math.min(tz1, tz2));
            const tmax = Math.min(Math.max(tx1, tx2), Math.max(ty1, ty2), Math.max(tz1, tz2));

            if (tmax >= Math.max(0, tmin) && tmin > 0.08 && tmin < bestT) {
              bestT = tmin;
            }
          }
        }
      }
    }

    if (bestT < 1.0) {
      const safeT = Math.max(0.18, bestT - 0.04);
      desiredPos.set(target.x + dx * safeT, target.y + dy * safeT, target.z + dz * safeT);
    }
    desiredPos.y = Math.max(target.y - 0.85, desiredPos.y);
    return desiredPos;
  }
}
