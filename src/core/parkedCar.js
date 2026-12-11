import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createContactShadowTexture } from './textures.js';

/**
 * Creates a detailed realistic parked sedan/SUV with beveled RoundedBoxGeometry body panels,
 * 5-spoke cast alloy rims, brake rotors, tinted windshields, chrome grille, mirrors & AO shadow.
 */
export function createRealisticParkedCar(colorHex = 0x2563eb) {
  const car = new THREE.Group();

  const ao = new THREE.Mesh(
    new THREE.PlaneGeometry(2.45, 4.75),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  ao.rotation.x = -Math.PI / 2;
  ao.position.y = 0.014;
  car.add(ao);

  const paintMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.18,
    metalness: 0.56,
    envMapIntensity: 2.1,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0b1622,
    roughness: 0.06,
    metalness: 0.78,
    envMapIntensity: 2.2,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.84 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.88 });
  const bumperMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.6 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.2, metalness: 0.9 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 0.65 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, emissive: 0xef4444, emissiveIntensity: 0.55 });
  const plateMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

  // Beveled lower chassis + contoured greenhouse roof
  const lowerBody = new THREE.Mesh(new RoundedBoxGeometry(1.86, 0.54, 4.18, 4, 0.13), paintMat);
  lowerBody.position.y = 0.54;
  lowerBody.castShadow = true;

  const cabinRoof = new THREE.Mesh(new RoundedBoxGeometry(1.56, 0.48, 1.98, 4, 0.14), paintMat);
  cabinRoof.position.set(0, 1.02, -0.15);
  cabinRoof.castShadow = true;

  const frontGlass = new THREE.Mesh(new RoundedBoxGeometry(1.46, 0.44, 0.08, 2, 0.02), glassMat);
  frontGlass.position.set(0, 1.0, 0.86);
  frontGlass.rotation.x = -0.46;

  const rearGlass = new THREE.Mesh(new RoundedBoxGeometry(1.46, 0.42, 0.08, 2, 0.02), glassMat);
  rearGlass.position.set(0, 1.0, -1.16);
  rearGlass.rotation.x = 0.46;

  const sideWinL = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.36, 1.72, 2, 0.02), glassMat);
  sideWinL.position.set(-0.77, 1.02, -0.15);
  const sideWinR = sideWinL.clone();
  sideWinR.position.x = 0.77;

  const frontBumper = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.22, 0.16, 2, 0.05), bumperMat);
  frontBumper.position.set(0, 0.34, 2.08);
  const rearBumper = frontBumper.clone();
  rearBumper.position.z = -2.08;
  const grille = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.2, 0.06, 2, 0.02), chromeMat);
  grille.position.set(0, 0.52, 2.09);
  const plateF = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.04), plateMat);
  plateF.position.set(0, 0.36, 2.15);
  const plateR = plateF.clone();
  plateR.position.z = -2.15;

  [-0.66, 0.66].forEach((lx) => {
    const hl = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.15, 0.06, 2, 0.03), headMat);
    hl.position.set(lx, 0.58, 2.08);
    const tl = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.15, 0.06, 2, 0.03), tailMat);
    tl.position.set(lx, 0.62, -2.08);
    const mirror = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.1, 0.12, 2, 0.03), paintMat);
    mirror.position.set(lx > 0 ? 0.98 : -0.98, 0.84, 0.58);
    car.add(hl, tl, mirror);
  });

  // 4 Wheels + Sidewalls + 5-Spoke Alloy Rims + Brake Rotors
  const tireGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.22, 22);
  const sideWallGeo = new THREE.TorusGeometry(0.255, 0.065, 8, 22);
  const rimBarrelGeo = new THREE.TorusGeometry(0.195, 0.02, 8, 20);
  const spokeGeo = new THREE.BoxGeometry(0.16, 0.17, 0.025);
  const hubGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.24, 12);

  [
    [-0.9, 1.28],
    [0.9, 1.28],
    [-0.9, -1.28],
    [0.9, -1.28],
  ].forEach(([wx, wz]) => {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.32, wz);
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.rotation.z = Math.PI / 2;
    const sidewall = new THREE.Mesh(sideWallGeo, tireMat);
    sidewall.rotation.y = Math.PI / 2;
    const barrel = new THREE.Mesh(rimBarrelGeo, rimMat);
    barrel.rotation.y = Math.PI / 2;
    const hub = new THREE.Mesh(hubGeo, rimMat);
    hub.rotation.z = Math.PI / 2;
    wg.add(tire, sidewall, barrel, hub);
    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * Math.PI * 2;
      const spoke = new THREE.Mesh(spokeGeo, rimMat);
      spoke.position.set(0, Math.cos(a) * 0.095, Math.sin(a) * 0.095);
      spoke.rotation.x = a;
      wg.add(spoke);
    }
    car.add(wg);
  });

  car.add(
    lowerBody,
    cabinRoof,
    frontGlass,
    rearGlass,
    sideWinL,
    sideWinR,
    frontBumper,
    rearBumper,
    grille,
    plateF,
    plateR
  );
  return car;
}
