import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const _tempBox = new THREE.Box3();
const _tempVec = new THREE.Vector3();
const _invRoot = new THREE.Matrix4();
const _relMat = new THREE.Matrix4();

function getMaterialKey(mat) {
  const mUuid = mat.map
    ? `${mat.map.uuid}:${mat.map.repeat?.x?.toFixed(2)},${mat.map.repeat?.y?.toFixed(2)},${mat.map.offset?.x?.toFixed(2)},${mat.map.offset?.y?.toFixed(2)}`
    : '';
  const nUuid = mat.normalMap
    ? `${mat.normalMap.uuid}:${mat.normalScale?.x?.toFixed(2)},${mat.normalScale?.y?.toFixed(2)}`
    : '';
  const bUuid = mat.bumpMap ? `${mat.bumpMap.uuid}:${mat.bumpScale?.toFixed(2)}` : '';
  const rUuid = mat.roughnessMap ? mat.roughnessMap.uuid : '';
  const aUuid = mat.alphaMap ? mat.alphaMap.uuid : '';
  const phys = mat.isMeshPhysicalMaterial
    ? `|p:${(mat.clearcoat || 0).toFixed(2)},${(mat.clearcoatRoughness || 0).toFixed(2)},${(mat.transmission || 0).toFixed(2)}`
    : '';

  return [
    mat.type,
    mat.color ? mat.color.getHexString() : 'ffffff',
    mat.emissive ? mat.emissive.getHexString() : '000000',
    (mat.emissiveIntensity || 0).toFixed(3),
    (mat.roughness ?? 1).toFixed(3),
    (mat.metalness ?? 0).toFixed(3),
    (mat.opacity ?? 1).toFixed(3),
    mat.transparent ? 1 : 0,
    (mat.alphaTest || 0).toFixed(3),
    mat.depthWrite === false ? 0 : 1,
    mat.side ?? THREE.FrontSide,
    mat.vertexColors ? 1 : 0,
    mat.wireframe ? 1 : 0,
    mat.flatShading ? 1 : 0,
    (mat.envMapIntensity ?? 1).toFixed(2),
    mat.userData?.hasWeathering ? 1 : 0,
    mUuid,
    nUuid,
    bUuid,
    rUuid,
    aUuid,
    phys,
  ].join('|');
}

function canBatchMaterial(mat) {
  if (!mat || Array.isArray(mat)) return false;
  if (mat.isShaderMaterial) return false;
  if (mat.userData?.isWater || mat.userData?.isLampHalo) return false;
  if (mat.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile && !mat.userData?.hasWeathering) {
    return false;
  }
  return true;
}

function reverseNonIndexedWinding(geo) {
  for (const attrName of Object.keys(geo.attributes)) {
    const attr = geo.attributes[attrName];
    const arr = attr.array;
    const itemSize = attr.itemSize;
    const triStride = itemSize * 3;
    for (let i = 0; i < arr.length; i += triStride) {
      for (let k = 0; k < itemSize; k++) {
        const i1 = i + itemSize + k;
        const i2 = i + itemSize * 2 + k;
        const tmp = arr[i1];
        arr[i1] = arr[i2];
        arr[i2] = tmp;
      }
    }
    attr.needsUpdate = true;
  }
}

function normalizeGeometryForMerge(rawGeo, relMat, keepUV, keepColor) {
  const geo = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo.clone();
  if (!geo.attributes.normal) {
    geo.computeVertexNormals();
  }

  for (const key of Object.keys(geo.attributes)) {
    if (key === 'position' || key === 'normal') continue;
    if (key === 'uv' && keepUV) continue;
    if (key === 'color' && keepColor) continue;
    geo.deleteAttribute(key);
  }
  geo.morphAttributes = {};
  geo.clearGroups();
  geo.applyMatrix4(relMat);
  if (relMat.determinant() < 0) {
    reverseNonIndexedWinding(geo);
  }
  return geo;
}

/**
 * Safely toggles castShadow across a subtree while remembering which meshes
 * originally cast shadows so non-casters never become shadow casters.
 */
export function setSubtreeCastShadow(root, active) {
  if (!root) return;
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    if (obj.userData._origCastShadow === undefined) {
      obj.userData._origCastShadow = !!obj.castShadow;
    }
    if (obj.userData._origCastShadow) {
      obj.castShadow = active;
    }
  });
}

/**
 * Spatially merges static child meshes inside rootGroup per material, shadow flags,
 * and attribute layout while skipping subtrees marked with userData.dynamic.
 */
export function batchGroupStaticMeshes(
  rootGroup,
  { cellSize = 90, materialCache = null, stats = null } = {}
) {
  if (!rootGroup) return;
  rootGroup.updateWorldMatrix(true, true);
  _invRoot.copy(rootGroup.matrixWorld).invert();

  const resolveMat = (mat) => {
    if (!materialCache || !canBatchMaterial(mat)) return mat;
    const key = getMaterialKey(mat);
    const existing = materialCache.get(key);
    if (existing) {
      if (stats && existing !== mat) stats.canonicalizedMats++;
      return existing;
    }
    materialCache.set(key, mat);
    return mat;
  };

  const buckets = new Map();
  const visitNode = (node) => {
    if (!node || node.userData?.dynamic) return;
    if (node.isMesh && !node.isInstancedMesh && !node.isSkinnedMesh) {
      if (
        node.visible !== false &&
        canBatchMaterial(node.material) &&
        node.geometry?.attributes?.position &&
        !node.morphTargetInfluences?.length
      ) {
        const pos = node.geometry.attributes.position;
        if (!pos.isInterleavedBufferAttribute && pos.count > 0 && pos.count <= 6000) {
          const canonMat = resolveMat(node.material);
          if (canonMat !== node.material) {
            node.material = canonMat;
          }
          const hasUV =
            !!node.geometry.attributes.uv &&
            node.geometry.attributes.uv.itemSize === 2 &&
            !node.geometry.attributes.uv.isInterleavedBufferAttribute;
          const hasColor =
            !!canonMat.vertexColors &&
            !!node.geometry.attributes.color &&
            node.geometry.attributes.color.itemSize === 3 &&
            !node.geometry.attributes.color.isInterleavedBufferAttribute;

          _tempBox.setFromObject(node);
          _tempBox.getCenter(_tempVec);
          const cx = Math.floor(_tempVec.x / cellSize);
          const cz = Math.floor(_tempVec.z / cellSize);
          const vertCount = node.geometry.index ? node.geometry.index.count : pos.count;

          const bucketKey = [
            canonMat.id,
            node.castShadow ? 1 : 0,
            node.receiveShadow ? 1 : 0,
            node.renderOrder || 0,
            hasUV ? 1 : 0,
            hasColor ? 1 : 0,
            cx,
            cz,
          ].join(':');

          let bucket = buckets.get(bucketKey);
          if (!bucket) {
            bucket = {
              material: canonMat,
              castShadow: !!node.castShadow,
              receiveShadow: !!node.receiveShadow,
              renderOrder: node.renderOrder || 0,
              hasUV,
              hasColor,
              items: [],
            };
            buckets.set(bucketKey, bucket);
          }
          bucket.items.push({ mesh: node, vertCount });
        }
      }
      return;
    }

    if (node.children && node.children.length > 0) {
      const childrenSnapshot = node.children.slice();
      for (let i = 0; i < childrenSnapshot.length; i++) {
        visitNode(childrenSnapshot[i]);
      }
    }
  };

  visitNode(rootGroup);

  const MAX_VERTS_PER_BATCH = 90000;
  for (const bucket of buckets.values()) {
    if (bucket.items.length < 2) continue;

    let chunkItems = [];
    let chunkVerts = 0;

    const flushChunk = () => {
      if (chunkItems.length < 2) {
        chunkItems = [];
        chunkVerts = 0;
        return;
      }

      const normGeos = [];
      for (let i = 0; i < chunkItems.length; i++) {
        const item = chunkItems[i].mesh;
        _relMat.multiplyMatrices(_invRoot, item.matrixWorld);
        normGeos.push(
          normalizeGeometryForMerge(item.geometry, _relMat, bucket.hasUV, bucket.hasColor)
        );
      }

      const mergedGeo = mergeGeometries(normGeos, false);
      for (let i = 0; i < normGeos.length; i++) normGeos[i].dispose();

      if (!mergedGeo) {
        chunkItems = [];
        chunkVerts = 0;
        return;
      }

      const mergedMesh = new THREE.Mesh(mergedGeo, bucket.material);
      mergedMesh.castShadow = bucket.castShadow;
      mergedMesh.receiveShadow = bucket.receiveShadow;
      mergedMesh.renderOrder = bucket.renderOrder;
      mergedMesh.matrixAutoUpdate = false;
      mergedMesh.updateMatrix();
      mergedMesh.userData.isBatched = true;
      mergedMesh.userData._origCastShadow = bucket.castShadow;
      rootGroup.add(mergedMesh);
      if (stats) stats.batchedCreated++;

      for (let i = 0; i < chunkItems.length; i++) {
        const orig = chunkItems[i].mesh;
        if (orig.parent) orig.parent.remove(orig);
        if (stats) stats.batchedRemoved++;
      }

      chunkItems = [];
      chunkVerts = 0;
    };

    for (let i = 0; i < bucket.items.length; i++) {
      const entry = bucket.items[i];
      if (chunkVerts + entry.vertCount > MAX_VERTS_PER_BATCH && chunkItems.length >= 2) {
        flushChunk();
      }
      chunkItems.push(entry);
      chunkVerts += entry.vertCount;
    }
    flushChunk();
  }

  const pruneEmpty = (node) => {
    for (let i = node.children.length - 1; i >= 0; i--) {
      const child = node.children[i];
      if (child.userData?.dynamic) continue;
      if (child.isGroup || child.type === 'Object3D') {
        pruneEmpty(child);
        if (child.children.length === 0) {
          node.remove(child);
        }
      }
    }
  };
  pruneEmpty(rootGroup);
}

/**
 * Campus Open-World Performance Optimizer:
 * - Spatially batches static meshes per material & shadow flags to slash WebGL draw calls.
 * - Freezes static transform matrices (skips matrix recalculation overhead).
 * - Multi-tier zone LOD + shadow-caster distance culling.
 */
export class CampusOptimizer {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.clusters = [];
    this._isExterior = true;
    this._lastUpdatePos = new THREE.Vector3(9999, 0, 9999);
    this._materialCache = new Map();
    this._stats = {
      batchedRemoved: 0,
      batchedCreated: 0,
      canonicalizedMats: 0,
    };
  }

  batchStaticMeshes(rootGroup, cellSize = 90) {
    batchGroupStaticMeshes(rootGroup, {
      cellSize,
      materialCache: this._materialCache,
      stats: this._stats,
    });
  }

  freezeStaticGroup(group, allowMatrixFreeze = true) {
    if (!group) return;
    group.updateMatrixWorld(true);

    const walk = (obj) => {
      if (obj.userData?.dynamic) return;
      if (allowMatrixFreeze && obj !== group) {
        obj.matrixAutoUpdate = false;
        obj.updateMatrix();
      }
      if (obj.isMesh && obj.userData._origCastShadow === undefined) {
        obj.userData._origCastShadow = !!obj.castShadow;
      }
      for (let i = 0; i < obj.children.length; i++) {
        walk(obj.children[i]);
      }
    };
    walk(group);
  }

  registerZoneCluster(name, group, centerX, centerZ, radius = 65, proxySpec = null, options = {}) {
    if (!group) return;

    const shadowCasters = [];
    const walkCasters = (obj) => {
      if (obj.userData?.dynamic) return;
      if (obj.isMesh) {
        if (obj.userData._origCastShadow === undefined) {
          obj.userData._origCastShadow = !!obj.castShadow;
        }
        if (obj.userData._origCastShadow) {
          shadowCasters.push(obj);
        }
      }
      for (let i = 0; i < obj.children.length; i++) {
        walkCasters(obj.children[i]);
      }
    };
    walkCasters(group);

    let proxyMesh = null;
    if (proxySpec && !options.shadowOnly) {
      const geo = new THREE.BoxGeometry(proxySpec.w || 40, proxySpec.h || 14, proxySpec.d || 36);
      const mat = new THREE.MeshStandardMaterial({
        color: proxySpec.color ?? 0xcbd5e1,
        roughness: 0.85,
        metalness: 0.05,
      });
      proxyMesh = new THREE.Mesh(geo, mat);
      proxyMesh.position.set(centerX, (proxySpec.h || 14) / 2, centerZ);
      proxyMesh.matrixAutoUpdate = false;
      proxyMesh.updateMatrix();
      proxyMesh.visible = false;
      this.scene.add(proxyMesh);
    }

    this.clusters.push({
      name,
      group,
      center: new THREE.Vector3(centerX, 0, centerZ),
      radius,
      proxyMesh,
      shadowCasters,
      shadowActive: true,
      shadowOnly: !!options.shadowOnly,
      cullDist: options.cullDist ?? 185,
    });
  }

  setExteriorMode(isExterior) {
    this._isExterior = isExterior;
    if (!isExterior) {
      for (let i = 0; i < this.clusters.length; i++) {
        if (this.clusters[i].proxyMesh) {
          this.clusters[i].proxyMesh.visible = false;
        }
      }
    } else {
      this._lastUpdatePos.set(9999, 0, 9999);
    }
  }

  update(cameraPos, isExterior = true) {
    if (!cameraPos || !isExterior || !this._isExterior) return;

    const dx = cameraPos.x - this._lastUpdatePos.x;
    const dz = cameraPos.z - this._lastUpdatePos.z;
    if (dx * dx + dz * dz < 9.0) return;
    this._lastUpdatePos.copy(cameraPos);

    for (let i = 0; i < this.clusters.length; i++) {
      const c = this.clusters[i];
      const dist = Math.hypot(cameraPos.x - c.center.x, cameraPos.z - c.center.z);
      const edgeDist = Math.max(0, dist - c.radius);

      if (!c.shadowOnly && edgeDist > c.cullDist) {
        c.group.visible = false;
        if (c.proxyMesh) c.proxyMesh.visible = true;
        continue;
      }

      c.group.visible = true;
      if (c.proxyMesh) c.proxyMesh.visible = false;

      const wantShadows = edgeDist <= 48;
      if (c.shadowActive !== wantShadows) {
        c.shadowActive = wantShadows;
        for (let j = 0; j < c.shadowCasters.length; j++) {
          c.shadowCasters[j].castShadow = wantShadows;
        }
      }
    }
  }

  getStats() {
    return {
      clusters: this.clusters.length,
      ...this._stats,
    };
  }
}
