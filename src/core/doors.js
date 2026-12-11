import * as THREE from 'three';

const _doorRegistry = new Map();
const _doorTmpPos = new THREE.Vector3();

/**
 * Registers a hinged door group inside an interior for proximity auto-open/close animation.
 */
export function registerInteractiveDoor(groupId, doorData) {
  if (!_doorRegistry.has(groupId)) {
    _doorRegistry.set(groupId, []);
  }
  doorData.manualState = null;
  _doorRegistry.get(groupId).push(doorData);
}

/**
 * Finds the nearest hinged door within interaction reach for explicit Open/Close prompts.
 */
export function findNearestInteractiveDoor(groupId, playerPos, maxDist = 2.65) {
  const list = _doorRegistry.get(groupId);
  if (!list || !playerPos) return null;
  let best = null;
  let bestDist = maxDist;
  for (let i = 0; i < list.length; i++) {
    const d = list[i];
    if (!d.pivot) continue;
    if (Math.abs(playerPos.y - d.y) > 2.4) continue;
    const dist = Math.hypot(playerPos.x - d.wx, playerPos.z - d.wz);
    if (dist < bestDist) {
      bestDist = dist;
      best = d;
    }
  }
  if (!best) return null;
  const isOpen = Math.abs(best.pivot.rotation.y - best.openAngle) < Math.abs(best.pivot.rotation.y - best.restAngle);
  return {
    door: best,
    isOpen,
    label: isOpen ? 'Close Door' : 'Open Door',
  };
}

/**
 * Toggles a door's manual open/closed state when interacted with via E.
 */
export function toggleInteractiveDoor(door) {
  if (!door || !door.pivot) return false;
  const currentlyOpen =
    door.manualState === 'open' ||
    (door.manualState === null &&
      Math.abs(door.pivot.rotation.y - door.openAngle) < Math.abs(door.pivot.rotation.y - door.restAngle));
  door.manualState = currentlyOpen ? 'closed' : 'open';
  return !currentlyOpen;
}

/**
 * Smoothly swings open hinged doors as the player approaches within trigger radius
 * and closes them softly once the player walks past, respecting manual Open/Close toggles.
 */
export function updateInteractiveDoors(groupId, playerPos, dt) {
  const list = _doorRegistry.get(groupId);
  if (!list || !playerPos) return;

  const step = Math.min(1, dt * 7.5);
  for (let i = 0; i < list.length; i++) {
    const d = list[i];
    if (!d.pivot) continue;
    const dy = Math.abs(playerPos.y - d.y);
    const dx = playerPos.x - d.wx;
    const dz = playerPos.z - d.wz;
    const distSq = dx * dx + dz * dz;
    if (distSq > 20.0 && d.manualState !== null) {
      d.manualState = null;
    }

    let target;
    if (d.manualState === 'open') {
      target = d.openAngle;
    } else if (d.manualState === 'closed') {
      target = d.restAngle;
    } else {
      const isNear = dy < 2.5 && distSq < 7.8; // ~2.8m proximity swing
      target = isNear ? d.openAngle : d.restAngle;
    }
    d.pivot.rotation.y += (target - d.pivot.rotation.y) * step;
  }
  void _doorTmpPos;
}

/**
 * Creates a framed double door / entrance gate with transom bar & push handles.
 */
export function createDoubleDoorGate({
  width = 5.8,
  height = 3.8,
  style = 'glass-brass',
} = {}) {
  const gate = new THREE.Group();

  const frameColor = style === 'wood' ? 0x4a2c18 : 0x2c333d;
  const trimColor = style === 'glass-brass' ? 0xd4a442 : 0xcbd5e1;
  const panelColor = style === 'wood' ? 0x6b4226 : 0x1e3a4c;

  const frameMat = new THREE.MeshStandardMaterial({ color: frameColor, roughness: 0.55 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.3, metalness: 0.65 });
  const panelMat = style === 'wood'
    ? new THREE.MeshStandardMaterial({ color: panelColor, roughness: 0.65 })
    : new THREE.MeshPhysicalMaterial({
        color: panelColor,
        roughness: 0.14,
        metalness: 0.45,
        clearcoat: 0.85,
        transparent: true,
        opacity: 0.82,
      });

  const jambW = 0.24;
  const leftJamb = new THREE.Mesh(new THREE.BoxGeometry(jambW, height, 0.34), frameMat);
  leftJamb.position.set(-width / 2 + jambW / 2, height / 2, 0);
  const rightJamb = leftJamb.clone();
  rightJamb.position.x = width / 2 - jambW / 2;

  const header = new THREE.Mesh(new THREE.BoxGeometry(width, 0.28, 0.36), frameMat);
  header.position.set(0, height - 0.14, 0);
  gate.add(leftJamb, rightJamb, header);

  const leafW = (width - jambW * 2 - 0.08) / 2;
  const leafH = height - 0.28;

  [-1, 1].forEach((dir) => {
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(leafW, leafH, 0.12), panelMat);
    leaf.position.set(dir * (leafW / 2 + 0.03), leafH / 2, 0);
    gate.add(leaf);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.85, 0.22), trimMat);
    handle.position.set(dir * 0.28, 1.35, 0);
    gate.add(handle);
  });

  const threshold = new THREE.Mesh(new THREE.BoxGeometry(width, 0.06, 0.4), trimMat);
  threshold.position.set(0, 0.03, 0);
  gate.add(threshold);

  return gate;
}

const _sharedDoorMats = {};
function getDoorMaterials(style) {
  if (_sharedDoorMats[style]) return _sharedDoorMats[style];
  const isWood = style === 'wood' || style === 'oak';
  _sharedDoorMats[style] = {
    frame: new THREE.MeshStandardMaterial({ color: isWood ? 0x4a2c18 : 0x334155, roughness: 0.52 }),
    leaf: new THREE.MeshStandardMaterial({
      color: isWood ? 0x7a4b2a : 0x64748b,
      roughness: isWood ? 0.6 : 0.44,
      metalness: isWood ? 0.04 : 0.32,
    }),
    handle: new THREE.MeshStandardMaterial({ color: isWood ? 0xd4a442 : 0xe2e8f0, roughness: 0.25, metalness: 0.85 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.45,
      roughness: 0.1,
    }),
  };
  return _sharedDoorMats[style];
}

/**
 * Creates a single interactive hinged architectural door with frame casing, lever
 * handles on both sides, optional upper glass vision window, and proximity auto-swing.
 */
export function createHingedDoor({
  width = 1.2,
  height = 2.6,
  wallThick = 0.24,
  style = 'oak',
  hasVisionGlass = true,
  swingAngle = 1.42,
  groupId = null,
  worldX = 0,
  worldY = 0,
  worldZ = 0,
} = {}) {
  const mats = getDoorMaterials(style);
  const root = new THREE.Group();

  // Jamb frame
  const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.08, height, wallThick + 0.04), mats.frame);
  jambL.position.set(-width / 2, height / 2, 0);
  const jambR = jambL.clone();
  jambR.position.x = width / 2;
  const header = new THREE.Mesh(new THREE.BoxGeometry(width + 0.1, 0.09, wallThick + 0.05), mats.frame);
  header.position.set(0, height, 0);
  root.add(jambL, jambR, header);

  // Hinged pivot at left jamb edge
  const pivot = new THREE.Group();
  pivot.position.set(-width / 2 + 0.04, 0, 0);
  root.add(pivot);

  const leafW = width - 0.08;
  const leafH = height - 0.05;
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(leafW, leafH, 0.06), mats.leaf);
  leaf.position.set(leafW / 2, leafH / 2, 0);
  leaf.castShadow = true;
  pivot.add(leaf);

  if (hasVisionGlass) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.9, 0.075), mats.glass);
    slot.position.set(leafW * 0.65, leafH * 0.62, 0);
    pivot.add(slot);
  }

  // Dual lever handles
  [-0.06, 0.06].forEach((hz) => {
    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.032, 0.04), mats.handle);
    lever.position.set(leafW - 0.16, 1.05, hz);
    pivot.add(lever);
  });

  if (groupId) {
    registerInteractiveDoor(groupId, {
      pivot,
      restAngle: 0,
      openAngle: swingAngle,
      wx: worldX,
      y: worldY,
      wz: worldZ,
    });
  }

  return { root, pivot };
}
