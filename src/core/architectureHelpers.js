import * as THREE from 'three';
import { createPlasterNormalTexture, createWindowGlassTexture } from './textures.js';

let _sharedParts = null;
function getWindowSharedParts() {
  if (_sharedParts) return _sharedParts;
  const plasterNorm = createPlasterNormalTexture(2, 2);
  _sharedParts = {
    frameGeo: new THREE.BoxGeometry(1, 1, 1),
    paneGeo: new THREE.PlaneGeometry(1, 1),
    recessMat: new THREE.MeshStandardMaterial({
      color: 0x101822,
      roughness: 0.9,
      metalness: 0.05,
    }),
    frameMat: new THREE.MeshStandardMaterial({
      color: 0x1f2732,
      roughness: 0.35,
      metalness: 0.72,
    }),
    sillMat: new THREE.MeshStandardMaterial({
      color: 0xcab898,
      normalMap: plasterNorm,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.74,
    }),
    glassMat: new THREE.MeshStandardMaterial({
      color: 0x17314a,
      map: createWindowGlassTexture('#11283d'),
      roughness: 0.08,
      metalness: 0.74,
      envMapIntensity: 2.2,
    }),
  };
  return _sharedParts;
}

/**
 * Adds a high-detail batch of 3D recessed windows (interior depth cavity, outer
 * protruding stone sill & top lintel, anodized dark bronze frame + mullion crossbar,
 * and physical reflective glass) using InstancedMesh for maximum FPS.
 *
 * Each spec in `specs`: { x, y, z, ry, w, h }
 */
export function createDetailedWindowBatch(targetGroup, specs, sillHex = null) {
  if (!specs || specs.length === 0) return;
  const parts = getWindowSharedParts();
  const sillMat = sillHex
    ? new THREE.MeshStandardMaterial({
        color: sillHex,
        normalMap: parts.sillMat.normalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughness: 0.74,
      })
    : parts.sillMat;

  const n = specs.length;
  // Total stone trim pieces = 2 per window (sill + lintel)
  const trimInst = new THREE.InstancedMesh(parts.frameGeo, sillMat, n * 2);
  trimInst.castShadow = true;
  trimInst.receiveShadow = true;

  // Frame bars = 5 per window (top, bottom, left, right, center vertical mullion)
  const frameInst = new THREE.InstancedMesh(parts.frameGeo, parts.frameMat, n * 5);
  frameInst.castShadow = true;

  const recessInst = new THREE.InstancedMesh(parts.paneGeo, parts.recessMat, n);
  const glassInst = new THREE.InstancedMesh(parts.paneGeo, parts.glassMat, n);

  const dummy = new THREE.Object3D();
  const q = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const fwd = new THREE.Vector3();
  const right = new THREE.Vector3();

  let ti = 0;
  let fi = 0;

  for (let i = 0; i < n; i++) {
    const s = specs[i];
    const w = s.w ?? 2.1;
    const h = s.h ?? 1.85;
    const ry = s.ry ?? 0;

    euler.set(0, ry, 0);
    q.setFromEuler(euler);
    fwd.set(0, 0, 1).applyQuaternion(q);
    right.set(1, 0, 0).applyQuaternion(q);

    // 1. Stone sill (bottom overhang) + top lintel brow
    dummy.quaternion.copy(q);
    dummy.position.set(s.x, s.y - h * 0.5 - 0.07, s.z).addScaledVector(fwd, 0.14);
    dummy.scale.set(w + 0.28, 0.12, 0.34);
    dummy.updateMatrix();
    trimInst.setMatrixAt(ti++, dummy.matrix);

    dummy.position.set(s.x, s.y + h * 0.5 + 0.07, s.z).addScaledVector(fwd, 0.12);
    dummy.scale.set(w + 0.26, 0.14, 0.28);
    dummy.updateMatrix();
    trimInst.setMatrixAt(ti++, dummy.matrix);

    // 2. Anodized outer frame + center vertical mullion (real depth!)
    const fDepth = 0.22;
    const barThick = 0.085;
    // Left & right jambs
    [-1, 1].forEach((side) => {
      dummy.position
        .set(s.x, s.y, s.z)
        .addScaledVector(right, side * (w * 0.5 - barThick * 0.5))
        .addScaledVector(fwd, 0.07);
      dummy.scale.set(barThick, h, fDepth);
      dummy.updateMatrix();
      frameInst.setMatrixAt(fi++, dummy.matrix);
    });
    // Top & bottom frame rails
    [-1, 1].forEach((vSide) => {
      dummy.position.set(s.x, s.y + vSide * (h * 0.5 - barThick * 0.5), s.z).addScaledVector(fwd, 0.07);
      dummy.scale.set(w, barThick, fDepth);
      dummy.updateMatrix();
      frameInst.setMatrixAt(fi++, dummy.matrix);
    });
    // Center vertical mullion
    dummy.position.set(s.x, s.y, s.z).addScaledVector(fwd, 0.09);
    dummy.scale.set(0.065, h - barThick * 2, fDepth * 0.9);
    dummy.updateMatrix();
    frameInst.setMatrixAt(fi++, dummy.matrix);

    // 3. Recessed interior room backdrop slightly behind glazing
    dummy.position.set(s.x, s.y, s.z).addScaledVector(fwd, 0.015);
    dummy.scale.set(w - 0.1, h - 0.1, 1);
    dummy.updateMatrix();
    recessInst.setMatrixAt(i, dummy.matrix);

    // 4. Reflective glass pane inset cleanly inside frame
    dummy.position.set(s.x, s.y, s.z).addScaledVector(fwd, 0.085);
    dummy.scale.set(w - 0.08, h - 0.08, 1);
    dummy.updateMatrix();
    glassInst.setMatrixAt(i, dummy.matrix);
  }

  trimInst.instanceMatrix.needsUpdate = true;
  frameInst.instanceMatrix.needsUpdate = true;
  recessInst.instanceMatrix.needsUpdate = true;
  glassInst.instanceMatrix.needsUpdate = true;

  targetGroup.add(recessInst, glassInst, frameInst, trimInst);
}
