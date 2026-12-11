import * as THREE from 'three';
import { createCharacterHead } from './characterFaces.js';
import { createFabricNormalTexture } from './textures.js';

const G = {
  torso: new THREE.CylinderGeometry(0.165, 0.135, 0.5, 14),
  chest: new THREE.SphereGeometry(0.16, 12, 10),
  pelvis: new THREE.SphereGeometry(0.14, 12, 10),
  thigh: new THREE.CylinderGeometry(0.072, 0.058, 0.42, 12),
  calf: new THREE.CylinderGeometry(0.058, 0.046, 0.4, 12),
  boot: new THREE.CapsuleGeometry(0.056, 0.135, 4, 10),
  upperArm: new THREE.CylinderGeometry(0.05, 0.042, 0.28, 10),
  forearm: new THREE.CylinderGeometry(0.042, 0.034, 0.26, 10),
  shoulder: new THREE.SphereGeometry(0.055, 10, 8),
  hand: new THREE.SphereGeometry(0.04, 8, 8),
  belt: new THREE.CylinderGeometry(0.145, 0.145, 0.055, 14),
  pouch: new THREE.CapsuleGeometry(0.038, 0.07, 4, 6),
};

const fabricNorm = createFabricNormalTexture(3, 3);

function addStandardGuardLimbs(guard, { pantsMat, bootMat, upperArmMat, forearmMat, gloveMat, scaleX = 1.0 }) {
  const hipX = 0.095 * scaleX;
  [-hipX, hipX].forEach((lx) => {
    const thigh = new THREE.Mesh(G.thigh, pantsMat);
    thigh.scale.set(scaleX, 1, scaleX);
    thigh.position.set(lx, 0.67, 0);
    thigh.castShadow = true;
    const calf = new THREE.Mesh(G.calf, pantsMat);
    calf.scale.set(scaleX, 1, scaleX);
    calf.position.set(lx, 0.28, 0);
    calf.castShadow = true;
    const boot = new THREE.Mesh(G.boot, bootMat);
    boot.rotation.x = Math.PI / 2;
    boot.scale.set(scaleX, 1.0, 0.72);
    boot.position.set(lx, 0.045, 0.045);
    guard.add(thigh, calf, boot);
  });

  const shX = 0.205 * scaleX;
  [-shX, shX].forEach((ax) => {
    const dir = ax < 0 ? -1 : 1;
    const sh = new THREE.Mesh(G.shoulder, upperArmMat);
    sh.position.set(ax, 1.34, 0);
    const upper = new THREE.Mesh(G.upperArm, upperArmMat);
    upper.scale.set(scaleX, 1, scaleX);
    upper.position.set(ax + dir * 0.015, 1.2, 0);
    upper.rotation.z = dir * -0.1;
    upper.castShadow = true;
    const fore = new THREE.Mesh(G.forearm, forearmMat);
    fore.scale.set(scaleX, 1, scaleX);
    fore.position.set(ax + dir * 0.032, 0.94, 0.02);
    fore.rotation.z = dir * -0.04;
    const hand = new THREE.Mesh(G.hand, gloveMat);
    hand.scale.set(0.85, 1.15, 0.72);
    hand.position.set(ax + dir * 0.036, 0.79, 0.03);
    guard.add(sh, upper, fore, hand);
  });
}

/**
 * Anatomically proportioned Male Security Guard (~1.78m adult height):
 * light-blue uniform shirt, tie, silver badge, tactical belt, peaked cap & aviators.
 */
export function createMaleSecurityGuard() {
  const guard = new THREE.Group();

  const lightBlueShirtMat = new THREE.MeshStandardMaterial({
    color: 0x9ec5e6,
    normalMap: fabricNorm,
    normalScale: new THREE.Vector2(0.3, 0.3),
    roughness: 0.62,
  });
  const navyPantsMat = new THREE.MeshStandardMaterial({
    color: 0x162238,
    normalMap: fabricNorm,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.72,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55 });
  const glossyBootMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.2,
    metalness: 0.25,
    clearcoat: 0.7,
  });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.85 });

  const pelvis = new THREE.Mesh(G.pelvis, navyPantsMat);
  pelvis.scale.set(1.02, 0.85, 0.78);
  pelvis.position.y = 0.88;
  guard.add(pelvis);

  addStandardGuardLimbs(guard, {
    pantsMat: navyPantsMat,
    bootMat: glossyBootMat,
    upperArmMat: lightBlueShirtMat,
    forearmMat: lightBlueShirtMat,
    gloveMat: darkMat,
    scaleX: 1.02,
  });

  const torso = new THREE.Mesh(G.torso, lightBlueShirtMat);
  torso.scale.set(1.04, 1.0, 0.84);
  torso.position.y = 1.16;
  torso.castShadow = true;
  const chest = new THREE.Mesh(G.chest, lightBlueShirtMat);
  chest.scale.set(1.04, 0.72, 0.85);
  chest.position.y = 1.32;

  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.34, 0.02), navyPantsMat);
  tie.position.set(0, 1.2, 0.135);
  const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.016, 10), silverMat);
  badge.rotation.x = Math.PI / 2;
  badge.position.set(0.095, 1.27, 0.132);
  const radioMic = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.075, 0.038), darkMat);
  radioMic.position.set(-0.125, 1.35, 0.1);

  const belt = new THREE.Mesh(G.belt, darkMat);
  belt.scale.set(1.04, 1, 0.84);
  belt.position.y = 0.91;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.05, 0.028), silverMat);
  buckle.position.set(0, 0.91, 0.132);
  [-0.145, 0.145].forEach((px) => {
    const pouch = new THREE.Mesh(G.pouch, darkMat);
    pouch.position.set(px, 0.89, 0.03);
    guard.add(pouch);
  });
  guard.add(torso, chest, tie, badge, radioMic, belt, buckle);

  const head = createCharacterHead(false, 0xd9a684, {
    hairStyle: 'guard-cap',
    sunglasses: true,
  });
  head.position.set(0, 1.62, 0.01);
  guard.add(head);

  return guard;
}

/**
 * Anatomically proportioned Female Security Guard (~1.72m adult height):
 * tailored dark-navy short-sleeve uniform, gold badge, utility belt & high ponytail.
 */
export function createFemaleSecurityGuard() {
  const guard = new THREE.Group();

  const navyMat = new THREE.MeshStandardMaterial({
    color: 0x1e2c42,
    normalMap: fabricNorm,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.65,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55 });
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6b99a,
    roughness: 0.45,
    sheen: 0.44,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(0xffb499),
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.75 });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.7 });

  const pelvis = new THREE.Mesh(G.pelvis, navyMat);
  pelvis.scale.set(0.95, 0.84, 0.76);
  pelvis.position.y = 0.87;
  guard.add(pelvis);

  addStandardGuardLimbs(guard, {
    pantsMat: navyMat,
    bootMat: darkMat,
    upperArmMat: navyMat,
    forearmMat: skinMat,
    gloveMat: skinMat,
    scaleX: 0.9,
  });

  const torso = new THREE.Mesh(G.torso, navyMat);
  torso.scale.set(0.88, 0.96, 0.76);
  torso.position.y = 1.15;
  torso.castShadow = true;

  const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.016, 10), goldMat);
  badge.rotation.x = Math.PI / 2;
  badge.position.set(-0.08, 1.26, 0.12);
  const nameTag = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.022, 0.016), goldMat);
  nameTag.position.set(0.08, 1.25, 0.12);

  const belt = new THREE.Mesh(G.belt, darkMat);
  belt.scale.set(0.92, 1.0, 0.8);
  belt.position.y = 0.9;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.048, 0.026), silverMat);
  buckle.position.set(0, 0.9, 0.12);
  [-0.135, 0.135].forEach((px) => {
    const pouch = new THREE.Mesh(G.pouch, darkMat);
    pouch.position.set(px, 0.88, 0.02);
    guard.add(pouch);
  });
  guard.add(torso, badge, nameTag, belt, buckle);

  const head = createCharacterHead('female', 0xe6b99a, {
    hairStyle: 'female-guard',
    hairColor: 0x2d1b12,
  });
  head.position.set(0, 1.59, 0.01);
  guard.add(head);

  return guard;
}
