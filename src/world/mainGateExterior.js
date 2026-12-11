import * as THREE from 'three';
import {
  createBrickPaverTexture,
  createRoadLaneTexture,
  createSignTexture,
} from '../core/textures.js';
import { addInstancedForest } from './realisticTrees.js';

const STREET_LENGTH = 440;
const STREET_CENTER_Z = 64.5;
const STREET_WIDTH = 10.2;
const MEDIAN_WIDTH = 1.4;

function createStrayDog(seed, coatColor) {
  const root = new THREE.Group();
  root.userData.dynamic = true;

  const coatMat = new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.88 });
  const lightCoatMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(coatColor).lerp(new THREE.Color(0xf1dfc5), 0.36),
    roughness: 0.9,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x33231a, roughness: 0.88 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x17120e });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), coatMat);
  body.scale.set(0.85, 0.9, 1.45);
  body.position.set(0, 0.54, -0.02);
  body.castShadow = true;

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 10), lightCoatMat);
  chest.scale.set(0.9, 1.15, 0.8);
  chest.position.set(0, 0.48, 0.37);
  chest.castShadow = true;

  const head = new THREE.Group();
  head.position.set(0, 0.77, 0.64);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.235, 16, 12), coatMat);
  skull.scale.set(0.9, 0.92, 1.05);
  skull.castShadow = true;
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), lightCoatMat);
  muzzle.scale.set(0.9, 0.72, 1.1);
  muzzle.position.set(0, -0.08, 0.19);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), darkMat);
  nose.position.set(0, -0.055, 0.31);
  head.add(skull, muzzle, nose);

  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 8), darkMat);
    ear.position.set(side * 0.15, 0.17, -0.015);
    ear.rotation.z = side * -0.3;
    head.add(ear);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), eyeMat);
    eye.position.set(side * 0.13, 0.015, 0.16);
    head.add(eye);
  });

  const legs = [];
  for (const x of [-0.22, 0.22]) {
    for (const z of [-0.38, 0.35]) {
      const pivot = new THREE.Group();
      pivot.position.set(x, 0.38, z);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.22, 3, 7), coatMat);
      leg.position.y = -0.13;
      leg.castShadow = true;
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), lightCoatMat);
      paw.scale.set(1.05, 0.65, 1.15);
      paw.position.set(0, -0.27, 0.025);
      pivot.add(leg, paw);
      legs.push(pivot);
      root.add(pivot);
    }
  }

  const tail = new THREE.Group();
  tail.position.set(0, 0.66, -0.53);
  const tailMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.26, 3, 7), coatMat);
  tailMesh.position.set(0, 0.13, -0.16);
  tailMesh.rotation.x = -0.5;
  tail.add(tailMesh);

  root.add(body, chest, head, tail);
  return { root, legs, tail, seed };
}

/**
 * Adds the neighborhood outside VIT's Main Gate: a divided main road,
 * storefronts, homes, roadside trees, and roaming street dogs.
 */
export function buildMainGateExterior(collisionManager) {
  const group = new THREE.Group();
  group.name = 'VelloreMainGateExterior';

  const asphaltMat = new THREE.MeshStandardMaterial({
    map: createRoadLaneTexture(32),
    roughness: 0.86,
    metalness: 0.02,
  });
  const localRoadMat = new THREE.MeshStandardMaterial({
    map: createRoadLaneTexture(8),
    roughness: 0.89,
  });
  const walkMat = new THREE.MeshStandardMaterial({
    map: createBrickPaverTexture(18, 3),
    roughness: 0.84,
  });
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0xb9bec1,
    roughness: 0.72,
  });
  const roadLineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const medianMat = new THREE.MeshStandardMaterial({
    color: 0x647b45,
    roughness: 0.9,
  });

  const mainRoad = new THREE.Mesh(
    new THREE.PlaneGeometry(STREET_WIDTH, STREET_LENGTH),
    asphaltMat
  );
  mainRoad.rotation.order = 'YXZ';
  mainRoad.rotation.x = -Math.PI / 2;
  mainRoad.rotation.y = Math.PI / 2;
  mainRoad.position.set(0, 0.018, STREET_CENTER_Z);
  mainRoad.receiveShadow = true;
  group.add(mainRoad);

  // Two opposing single-lane carriageways with a planted, gated median opening.
  for (const z of [STREET_CENTER_Z - STREET_WIDTH / 2 - 0.65, STREET_CENTER_Z + STREET_WIDTH / 2 + 0.65]) {
    const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(STREET_LENGTH - 10, 0.14, 2.0), walkMat);
    sidewalk.position.set(0, 0.07, z);
    sidewalk.receiveShadow = true;
    group.add(sidewalk);

    const outerCurb = new THREE.Mesh(
      new THREE.BoxGeometry(STREET_LENGTH - 10, 0.2, 0.18),
      curbMat
    );
    outerCurb.position.set(0, 0.1, z + (z < STREET_CENTER_Z ? -0.92 : 0.92));
    group.add(outerCurb);
  }

  const dividerSegments = [[-STREET_LENGTH / 2 + 5, -6.5], [6.5, STREET_LENGTH / 2 - 5]];
  dividerSegments.forEach(([start, end]) => {
    const length = end - start;
    const centerX = (start + end) / 2;
    const median = new THREE.Mesh(
      new THREE.BoxGeometry(length, 0.18, MEDIAN_WIDTH),
      medianMat
    );
    median.position.set(centerX, 0.09, STREET_CENTER_Z);
    median.receiveShadow = true;
    group.add(median);

    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(
        new THREE.BoxGeometry(length, 0.24, 0.16),
        curbMat
      );
      curb.position.set(centerX, 0.12, STREET_CENTER_Z + side * (MEDIAN_WIDTH / 2));
      group.add(curb);
    }

    for (let x = start + 5; x < end - 3; x += 12) {
      const shrub = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.52 + ((Math.round(x) % 3) * 0.04), 1),
        new THREE.MeshStandardMaterial({
          color: Math.round(x) % 2 ? 0x28633a : 0x397a3e,
          roughness: 0.92,
        })
      );
      shrub.position.set(x, 0.58, STREET_CENTER_Z);
      shrub.scale.set(1.35, 0.88, 0.85);
      shrub.castShadow = true;
      group.add(shrub);
    }
  });

  const edgeLineLength = STREET_LENGTH - 10;
  [STREET_CENTER_Z - STREET_WIDTH / 2 + 0.35, STREET_CENTER_Z + STREET_WIDTH / 2 - 0.35].forEach((z) => {
    const edgeLine = new THREE.Mesh(new THREE.BoxGeometry(edgeLineLength, 0.018, 0.1), roadLineMat);
    edgeLine.position.set(0, 0.03, z);
    group.add(edgeLine);
  });
  for (let x = -STREET_LENGTH / 2 + 10; x < STREET_LENGTH / 2 - 10; x += 12) {
    for (const z of [STREET_CENTER_Z - 2.55, STREET_CENTER_Z + 2.55]) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.018, 0.11), roadLineMat);
      dash.position.set(x, 0.03, z);
      group.add(dash);
    }
  }

  // Main Gate driveway crosses the median through the dedicated opening.
  const gateConnector = new THREE.Mesh(
    new THREE.PlaneGeometry(10.0, 104.0),
    localRoadMat
  );
  gateConnector.rotation.x = -Math.PI / 2;
  gateConnector.position.set(0, 0.023, 99.0);
  gateConnector.receiveShadow = true;
  group.add(gateConnector);

  const crossingMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  for (let x = -5.4; x <= 5.4; x += 1.2) {
    const crossingStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.025, 8.0),
      crossingMat
    );
    crossingStripe.position.set(x, 0.045, STREET_CENTER_Z);
    group.add(crossingStripe);
  }

  const residentialStreet = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 420), localRoadMat);
  residentialStreet.rotation.order = 'YXZ';
  residentialStreet.rotation.x = -Math.PI / 2;
  residentialStreet.rotation.y = Math.PI / 2;
  residentialStreet.position.set(0, 0.016, 151);
  residentialStreet.receiveShadow = true;
  group.add(residentialStreet);
  const residentialWalk = new THREE.Mesh(new THREE.BoxGeometry(420, 0.1, 1.6), walkMat);
  residentialWalk.position.set(0, 0.05, 155.3);
  residentialWalk.receiveShadow = true;
  group.add(residentialWalk);
  [-210, -145, -70, 25, 120, 205].forEach((x) => {
    const length = 151 - (STREET_CENTER_Z + STREET_WIDTH / 2);
    const street = new THREE.Mesh(new THREE.PlaneGeometry(7.0, length), localRoadMat);
    street.rotation.x = -Math.PI / 2;
    street.position.set(x, 0.016, (151 + STREET_CENTER_Z + STREET_WIDTH / 2) / 2);
    street.receiveShadow = true;
    group.add(street);
  });

  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xd8c9ae, roughness: 0.84 });
  const brickMat = new THREE.MeshStandardMaterial({
    map: createBrickPaverTexture(4, 3),
    roughness: 0.9,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x21394a,
    roughness: 0.16,
    metalness: 0.42,
    clearcoat: 0.62,
    transparent: true,
    opacity: 0.92,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0xeee7d9,
    roughness: 0.72,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x68462e, roughness: 0.82 });

  function addSign(label, x, y, z, width, height, background, foreground = '#ffffff') {
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, 0.16),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(label, {
          width: 1024,
          height: 256,
          bgColor: background,
          textColor: foreground,
          font: 'bold 84px sans-serif',
          borderColor: '#f8fafc',
        }),
      })
    );
    sign.position.set(x, y, z);
    group.add(sign);
    return sign;
  }

  function addStorefront({
    x,
    z,
    width,
    depth,
    height,
    name,
    wallColor,
    signColor,
    accentColor,
    shopKind = 'cafe',
  }) {
    const frontZ = z - depth / 2 - 0.12;
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.82 })
    );
    wall.position.set(x, height / 2, z);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);
    collisionManager.addCenteredBox(x, height / 2, z, width, height, depth, 'exterior', name);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(width + 0.35, 0.42, depth + 0.35), brickMat);
    plinth.position.set(x, 0.21, z);
    plinth.receiveShadow = true;
    group.add(plinth);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.9, 0.38, depth + 0.9),
      new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.62 })
    );
    roof.position.set(x, height + 0.18, z);
    roof.castShadow = true;
    group.add(roof);

    const signWidth = Math.min(width * 0.78, shopKind === 'cinema' ? 34 : 18);
    const signHeight = shopKind === 'cinema' ? 1.65 : 1.15;
    const signY = Math.min(height - 0.8, shopKind === 'cinema' ? height - 1.0 : height - 0.68);
    addSign(name, x, signY, frontZ - 0.12, signWidth, signHeight, signColor);

    const windowY = shopKind === 'cinema' ? 2.25 : 1.75;
    const windowHeight = shopKind === 'cinema' ? 2.2 : 1.65;
    const bayCount = shopKind === 'cinema' ? 5 : 3;
    for (let i = 0; i < bayCount; i++) {
      const t = (i + 1) / (bayCount + 1) - 0.5;
      const wx = x + t * (width - 4.0);
      const windowWidth = Math.min(shopKind === 'cinema' ? 5.8 : 3.9, width / (bayCount + 1.2));
      const windowFrame = new THREE.Mesh(
        new THREE.BoxGeometry(windowWidth + 0.24, windowHeight + 0.24, 0.22),
        frameMat
      );
      windowFrame.position.set(wx, windowY, frontZ - 0.02);
      const windowGlass = new THREE.Mesh(
        new THREE.BoxGeometry(windowWidth, windowHeight, 0.11),
        glassMat
      );
      windowGlass.position.set(wx, windowY, frontZ - 0.15);
      group.add(windowFrame, windowGlass);
    }

    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.85, 2.85, 0.22), frameMat);
    doorFrame.position.set(x, 1.47, frontZ - 0.04);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.48, 2.55, 0.12), glassMat);
    door.position.set(x, 1.38, frontZ - 0.18);
    group.add(doorFrame, door);

    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(width * 0.72, 13), 0.22, 1.35),
      new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.58 })
    );
    canopy.position.set(x, Math.min(height - 1.6, 3.0), frontZ - 0.9);
    canopy.castShadow = true;
    group.add(canopy);

    for (const side of [-1, 1]) {
      const column = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.9, 0.3), frameMat);
      column.position.set(x + side * (width * 0.43), 1.45, frontZ - 0.08);
      group.add(column);
    }

    if (shopKind === 'cinema') {
      const marquee = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.8, 0.55, 1.5),
        new THREE.MeshStandardMaterial({ color: 0xf4b942, emissive: 0x51320e, roughness: 0.42 })
      );
      marquee.position.set(x, 4.0, frontZ - 0.85);
      group.add(marquee);

      for (let i = 0; i < 3; i++) {
        const poster = new THREE.Mesh(
          new THREE.PlaneGeometry(2.2, 2.8),
          new THREE.MeshBasicMaterial({
            map: createSignTexture(['NOW', 'SHOWING'], {
              width: 512,
              height: 768,
              bgColor: ['#7f1d1d', '#1d4ed8', '#14532d'][i],
              textColor: '#ffffff',
              font: 'bold 86px sans-serif',
            }),
          })
        );
        poster.position.set(x + (i - 1) * 3.0, 2.1, frontZ - 0.23);
        group.add(poster);
      }

      for (let i = 0; i < 4; i++) {
        const ac = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, 0.65, 1.5),
          new THREE.MeshStandardMaterial({ color: 0x64717b, roughness: 0.8, metalness: 0.38 })
        );
        ac.position.set(x - width * 0.28 + i * width * 0.18, height + 0.72, z);
        group.add(ac);
      }
    }

    if (shopKind === 'bank') {
      const atm = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 1.95, 0.36),
        new THREE.MeshStandardMaterial({ color: 0x253342, roughness: 0.4, metalness: 0.25 })
      );
      atm.position.set(x + width * 0.34, 1.0, frontZ - 0.35);
      const atmScreen = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.42, 0.05),
        new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x0e7490, emissiveIntensity: 0.7 })
      );
      atmScreen.position.set(x + width * 0.34, 1.36, frontZ - 0.56);
      group.add(atm, atmScreen);
      addSign('ATM', x + width * 0.34, 2.25, frontZ - 0.2, 2.2, 0.55, '#172554', '#fef08a');
    }

    if (shopKind === 'mcdonalds') {
      const arches = new THREE.Group();
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xffc72c,
        emissive: 0x5c3400,
        metalness: 0.12,
        roughness: 0.36,
      });
      for (const side of [-1, 1]) {
        const points = [
          new THREE.Vector3(side * 0.55, 0, 0),
          new THREE.Vector3(side * 0.5, 0.75, 0),
          new THREE.Vector3(side * 0.34, 1.5, 0),
          new THREE.Vector3(0, 2.0, 0),
          new THREE.Vector3(-side * 0.34, 1.5, 0),
          new THREE.Vector3(-side * 0.5, 0.75, 0),
          new THREE.Vector3(-side * 0.55, 0, 0),
        ];
        const curve = new THREE.CatmullRomCurve3(points);
        const arch = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.13, 8, false), goldMat);
        arch.position.set(x - width * 0.34, height + 0.35, frontZ - 0.22);
        arches.add(arch);
      }
      group.add(arches);
      addSign('DRIVE-THRU', x + width * 0.34, 2.7, frontZ - 0.28, 5.0, 0.7, '#b91c1c');
    }
  }

  addStorefront({
    x: -180, z: 111, width: 46, depth: 26, height: 8.5,
    name: 'VELLORE CINEMAS', wallColor: 0x202a3a, signColor: '#6b123f',
    accentColor: 0x9f3157, shopKind: 'cinema',
  });
  addStorefront({
    x: -108, z: 104, width: 27, depth: 20, height: 5.4,
    name: "McDonald's", wallColor: 0xf1e8d9, signColor: '#b91c1c',
    accentColor: 0xc81e1e, shopKind: 'mcdonalds',
  });
  addStorefront({
    x: -32, z: 105, width: 23, depth: 18, height: 5.7,
    name: 'VITTI BANK', wallColor: 0xd6d0c4, signColor: '#174a7e',
    accentColor: 0x1e3a5f, shopKind: 'bank',
  });
  addStorefront({
    x: 46, z: 103, width: 23, depth: 18, height: 5.2,
    name: 'GATEWAY CAFE', wallColor: 0xe7d2b6, signColor: '#78350f',
    accentColor: 0x8c4a31,
  });
  addStorefront({
    x: 90, z: 107, width: 22, depth: 17, height: 5.0,
    name: 'FILTER COFFEE', wallColor: 0xc5d5c2, signColor: '#14532d',
    accentColor: 0x3e6e4a,
  });
  addStorefront({
    x: 176, z: 108, width: 26, depth: 20, height: 5.6,
    name: 'VELLORE BAKERY', wallColor: 0xe2c7a2, signColor: '#7c2d12',
    accentColor: 0x9a5938,
  });

  // Wheeled stainless-steel momos cart with canopy, menu, lights and stools.
  const cartX = 140;
  const cartZ = 96;
  const cartFrameMat = new THREE.MeshStandardMaterial({ color: 0x64717a, metalness: 0.72, roughness: 0.32 });
  const cartBody = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.05, 2.2), cartFrameMat);
  cartBody.position.set(cartX, 0.83, cartZ);
  cartBody.castShadow = true;
  group.add(cartBody);
  const counterTop = new THREE.Mesh(
    new THREE.BoxGeometry(4.25, 0.14, 2.35),
    new THREE.MeshStandardMaterial({ color: 0xd7d3cc, metalness: 0.76, roughness: 0.24 })
  );
  counterTop.position.set(cartX, 1.42, cartZ);
  group.add(counterTop);

  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(5.1, 0.2, 3.1),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 })
  );
  canopy.position.set(cartX, 3.15, cartZ);
  canopy.castShadow = true;
  group.add(canopy);
  for (const [dx, dz] of [[-2.2, -1.25], [2.2, -1.25], [-2.2, 1.25], [2.2, 1.25]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.65, 8), cartFrameMat);
    pole.position.set(cartX + dx, 2.3, cartZ + dz);
    group.add(pole);
  }
  for (const x of [-1.25, 1.25]) {
    const wheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.16, 16),
      new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.82 })
    );
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(cartX + x, 0.38, cartZ + 0.95);
    group.add(wheel);
  }
  addSign('HOT MOMOS', cartX, 2.7, cartZ - 1.62, 4.3, 0.75, '#991b1b', '#fef3c7');
  for (let i = 0; i < 3; i++) {
    const stool = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.34, 0.12, 12),
      new THREE.MeshStandardMaterial({ color: [0x2563eb, 0xeab308, 0x16a34a][i], roughness: 0.68 })
    );
    stool.position.set(cartX - 2.6 + i * 1.15, 0.55, cartZ + 2.1);
    group.add(stool);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.55, 8), cartFrameMat);
    leg.position.set(stool.position.x, 0.27, stool.position.z);
    group.add(leg);
  }
  collisionManager.addCenteredBox(cartX, 1.55, cartZ, 4.2, 3.2, 2.4, 'exterior', 'Momos Stall');

  // Two rows of independent Vellore homes with balconies, tiled roofs and gardens.
  const homeColors = [0xe8c9a7, 0xd6dce0, 0xe4c3b6, 0xc9d7c3, 0xe3d6b7, 0xd2c7df];
  const roofColors = [0x8f4c38, 0x704638, 0x59636a, 0x9b593d];
  function addHouse(x, z, seed, floors = 1) {
    const width = 24 + (seed % 3) * 2;
    const depth = 15 + (seed % 2) * 2;
    const height = floors === 2 ? 7.4 : 4.4;
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      new THREE.MeshStandardMaterial({ color: homeColors[seed % homeColors.length], roughness: 0.86 })
    );
    wall.position.set(x, height / 2, z);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);
    collisionManager.addCenteredBox(x, height / 2, z, width, height, depth, 'exterior', 'Vellore Residence');

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(width, depth) * 0.55, 2.0, 4),
      new THREE.MeshStandardMaterial({ color: roofColors[seed % roofColors.length], roughness: 0.78 })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.set(x, height + 0.85, z);
    roof.castShadow = true;
    group.add(roof);

    const frontZ = z - depth / 2 - 0.08;
    const floorCount = floors === 2 ? 2 : 1;
    for (let floor = 0; floor < floorCount; floor++) {
      const y = floor === 0 ? 1.55 : 5.0;
      for (const dx of [-width * 0.31, width * 0.31]) {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.8, 0.2), frameMat);
        frame.position.set(x + dx, y, frontZ);
        const glass = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.45, 0.11), glassMat);
        glass.position.set(x + dx, y, frontZ - 0.13);
        group.add(frame, glass);
        for (const railX of [-1, 1]) {
          const grille = new THREE.Mesh(
            new THREE.BoxGeometry(0.045, 1.55, 0.06),
            new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.58, roughness: 0.4 })
          );
          grille.position.set(x + dx + railX * 0.48, y, frontZ - 0.2);
          group.add(grille);
        }
      }
    }

    const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.35, 0.16), woodMat);
    door.position.set(x, 1.18, frontZ - 0.15);
    const porch = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.18, 2.4), walkMat);
    porch.position.set(x, 0.09, frontZ - 1.05);
    group.add(door, porch);

    const garden = new THREE.Mesh(
      new THREE.BoxGeometry(width + 2.2, 0.16, 3.4),
      new THREE.MeshStandardMaterial({ color: 0x557747, roughness: 0.94 })
    );
    garden.position.set(x, 0.08, z + depth / 2 + 2.8);
    group.add(garden);
    const gate = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.0, 0.16), curbMat);
    gate.position.set(x, 0.65, z + depth / 2 + 1.2);
    group.add(gate);
  }

  const residentialX = [-205, -160, -110, -55, 10, 70, 130, 185, 215];
  residentialX.forEach((x, i) => addHouse(x, 183 + (i % 2) * 1.5, i, i % 3 === 0 ? 2 : 1));
  residentialX.slice(0, 8).forEach((x, i) => {
    addHouse(x + (i % 2 ? 8 : -8), 218 + (i % 2) * 1.0, i + 9, i % 2 === 0 ? 2 : 1);
  });

  // Local street furniture and divided-road lighting.
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.68, roughness: 0.35 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff1c2,
    emissive: 0xffd98a,
    emissiveIntensity: 1.35,
    roughness: 0.36,
  });
  for (let x = -200; x <= 200; x += 40) {
    if (Math.abs(x) < 22) continue;
    for (const z of [STREET_CENTER_Z - 6.8, STREET_CENTER_Z + 6.8]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 7.2, 10), lampMat);
      pole.position.set(x, 3.6, z);
      pole.castShadow = true;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.09, 0.09), lampMat);
      arm.position.set(x + 0.5, 7.0, z);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.22, 0.38), lampGlowMat);
      head.position.set(x + 1.0, 6.82, z);
      group.add(pole, arm, head);
      collisionManager.addCenteredBox(x, 3.6, z, 0.24, 7.2, 0.24, 'exterior', 'Street Light');
    }
  }

  const treeSpots = [];
  const treeTypes = [
    { type: 'oak', barkKey: 'dark', foliageKey: 'lush' },
    { type: 'elm', barkKey: 'brown', foliageKey: 'rich' },
    { type: 'poplar', barkKey: 'birch', foliageKey: 'lime' },
    { type: 'willow', barkKey: 'dark', foliageKey: 'mid' },
    { type: 'conifer', barkKey: 'dark', foliageKey: 'conifer' },
  ];
  for (let i = 0; i < 17; i++) {
    const tree = treeTypes[i % treeTypes.length];
    treeSpots.push({
      x: -216 + i * 27,
      z: 78,
      scale: 0.9 + (i % 4) * 0.1,
      ...tree,
    });
    if (i % 2 === 0) {
      treeSpots.push({
        x: -204 + i * 25,
        z: 143,
        scale: 0.92 + (i % 3) * 0.12,
        ...treeTypes[(i + 2) % treeTypes.length],
      });
    }
  }
  addInstancedForest(group, collisionManager, treeSpots, {
    addCollider: true,
    label: 'Main Road Tree',
  });

  // Four dogs follow separate sidewalk / residence loops and keep walking.
  const dogLoops = [
    [[-212, 86], [-160, 86], [-152, 98], [-182, 111], [-210, 104]],
    [[-138, 87], [-86, 87], [-78, 102], [-112, 114], [-140, 104]],
    [[8, 86], [51, 84], [83, 91], [96, 116], [50, 119], [14, 104]],
    [[132, 85], [177, 86], [204, 98], [205, 125], [163, 127], [144, 108]],
  ];
  const dogs = dogLoops.map((route, i) => {
    const dog = createStrayDog(i, [0x9a6947, 0xd4b68e, 0x4d4640, 0xeee5d6][i]);
    dog.root.position.set(route[0][0], 0, route[0][1]);
    group.add(dog.root);
    return { ...dog, route, segment: i % route.length, progress: i * 0.22, speed: 0.8 + i * 0.11 };
  });

  group.userData.update = (dt, time, playerPos = null) => {
    for (let dIdx = 0; dIdx < dogs.length; dIdx++) {
      const dog = dogs[dIdx];
      let distance = dog.speed * Math.min(dt, 0.05);
      while (distance > 0) {
        const start = dog.route[dog.segment];
        const end = dog.route[(dog.segment + 1) % dog.route.length];
        const dx = end[0] - start[0];
        const dz = end[1] - start[1];
        const segmentLength = Math.hypot(dx, dz);
        const remaining = segmentLength * (1 - dog.progress);
        const moved = Math.min(distance, remaining);
        dog.progress += moved / segmentLength;
        distance -= moved;
        if (dog.progress >= 1) {
          dog.segment = (dog.segment + 1) % dog.route.length;
          dog.progress = 0;
        }
      }

      const start = dog.route[dog.segment];
      const end = dog.route[(dog.segment + 1) % dog.route.length];
      const dx = end[0] - start[0];
      const dz = end[1] - start[1];
      const px = THREE.MathUtils.lerp(start[0], end[0], dog.progress);
      const pz = THREE.MathUtils.lerp(start[1], end[1], dog.progress);
      if (playerPos) {
        const dist = Math.hypot(px - playerPos.x, pz - playerPos.z);
        if (dist > 78) {
          dog.root.visible = false;
          continue;
        }
        dog.root.visible = true;
      }
      dog.root.position.set(
        px,
        0.015 + Math.abs(Math.sin(time * 8 + dog.seed)) * 0.025,
        pz
      );
      dog.root.rotation.y = Math.atan2(dx, dz);

      const gait = Math.sin(time * 9 * dog.speed + dog.seed);
      dog.legs.forEach((leg, index) => {
        leg.rotation.x = gait * (index % 2 === 0 ? 0.42 : -0.42);
      });
      dog.tail.rotation.x = Math.sin(time * 4 + dog.seed) * 0.24;
    }
  };

  return {
    group,
    landmarks: [
      { name: 'Vellore Main Road', x: 0, z: STREET_CENTER_Z, w: STREET_LENGTH, d: STREET_WIDTH, color: '#303943' },
      { name: 'Vellore Cinemas', x: -180, z: 111, w: 46, d: 26, color: '#9f3157' },
      { name: "McDonald's", x: -108, z: 104, w: 27, d: 20, color: '#c81e1e' },
      { name: 'VITTI Bank', x: -32, z: 105, w: 23, d: 18, color: '#1e3a5f' },
      { name: 'Gateway Cafe', x: 46, z: 103, w: 23, d: 18, color: '#8c4a31' },
      { name: 'Hot Momos', x: cartX, z: cartZ, w: 6, d: 5, color: '#991b1b' },
      { name: 'Vellore Residences', x: 0, z: 195, w: 440, d: 70, color: '#d8c9ae' },
    ],
  };
}
