import * as THREE from 'three';

/**
 * Creates a framed double door / entrance gate so every building entry & exit
 * (both exterior and interior) has solid doors instead of empty openings.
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
    : new THREE.MeshStandardMaterial({
        color: panelColor,
        roughness: 0.18,
        metalness: 0.5,
        transparent: true,
        opacity: 0.86,
      });

  // Outer Frame (Left jamb, Right jamb, Top header)
  const jambW = 0.24;
  const leftJamb = new THREE.Mesh(new THREE.BoxGeometry(jambW, height, 0.34), frameMat);
  leftJamb.position.set(-width / 2 + jambW / 2, height / 2, 0);
  const rightJamb = leftJamb.clone();
  rightJamb.position.x = width / 2 - jambW / 2;

  const header = new THREE.Mesh(new THREE.BoxGeometry(width, 0.28, 0.36), frameMat);
  header.position.set(0, height - 0.14, 0);
  gate.add(leftJamb, rightJamb, header);

  // Two Door Leaves + Handles
  const leafW = (width - jambW * 2 - 0.08) / 2;
  const leafH = height - 0.28;

  [-1, 1].forEach((dir) => {
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(leafW, leafH, 0.12), panelMat);
    leaf.position.set(dir * (leafW / 2 + 0.03), leafH / 2, 0);
    gate.add(leaf);

    // Push bar / handle
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.85, 0.22), trimMat);
    handle.position.set(dir * 0.28, 1.35, 0);
    gate.add(handle);
  });

  // Center mullion / threshold
  const threshold = new THREE.Mesh(new THREE.BoxGeometry(width, 0.06, 0.4), trimMat);
  threshold.position.set(0, 0.03, 0);
  gate.add(threshold);

  return gate;
}
