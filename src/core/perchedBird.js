import * as THREE from 'three';

const BIRD_COLORS = [0xf59e0b, 0x38bdf8, 0x22c55e, 0xef4444, 0xa855f7, 0xfbbf24];
const BEAK_MAT = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 });
const EYE_MAT = new THREE.MeshBasicMaterial({ color: 0x0f172a });

/**
 * Creates a small 3D perched songbird (body, head, beak, tail, wings)
 * to sit on selected tree canopies/branches.
 */
export function createPerchedBird(colorIndex = 0) {
  const bird = new THREE.Group();
  const bodyColor = BIRD_COLORS[Math.abs(colorIndex) % BIRD_COLORS.length];
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.6 });
  const wingMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.7 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), bodyMat);
  body.scale.set(0.9, 0.85, 1.35);
  body.position.y = 0.12;
  bird.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), bodyMat);
  head.position.set(0, 0.24, 0.14);
  bird.add(head);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.09, 6), BEAK_MAT);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.23, 0.24);
  bird.add(beak);

  for (const ex of [-0.045, 0.045]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 5, 5), EYE_MAT);
    eye.position.set(ex, 0.26, 0.2);
    bird.add(eye);
  }

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.18), wingMat);
  tail.position.set(0, 0.14, -0.2);
  tail.rotation.x = 0.35;
  bird.add(tail);

  for (const wx of [-0.11, 0.11]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, 0.18), wingMat);
    wing.position.set(wx, 0.14, -0.02);
    bird.add(wing);
  }

  return bird;
}
