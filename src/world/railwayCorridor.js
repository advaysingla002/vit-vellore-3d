import * as THREE from 'three';
import {
  createBrickNormalTexture,
  createBrickPaverTexture,
  createDirtGritNormalTexture,
  createDirtGritTexture,
  createPlasterNormalTexture,
  createSignTexture,
} from '../core/textures.js';
import { addInstancedForest } from './realisticTrees.js';

export const RAILWAY_CORRIDOR_LAYOUT = Object.freeze({
  startX: -145,
  endX: 1240,
  centerZ: -250.5,
  trackSpacing: 2.4,
  wallOffset: 5.1,
  tunnel: Object.freeze({
    x: 480,
    groundOpeningHalfWidth: 2.2,
    innerHalfWidth: 1.7,
    southPortalZ: -243,
    northPortalZ: -270.8,
    floorDepth: 3.2,
  }),
  vehicleSubway: Object.freeze({
    x: -64,
    westWallX: -68.15,
    eastWallX: -58.35,
    roadMinX: -67.65,
    roadMaxX: -61.45,
    dividerX: -61.28,
    walkMinX: -61.10,
    walkMaxX: -58.60,
    southPortalZ: -230.6,
    northPortalZ: -273.5,
    culvertSouthZ: -245.15,
    culvertNorthZ: -255.85,
    floorDepth: 3.95,
    walkRise: 0.22,
  }),
  s1Underpass: Object.freeze({
    x: 950,
    westWallX: 943.4,
    eastWallX: 956.6,
    roadMinX: 943.85,
    roadMaxX: 953.05,
    centerSeparatorX: 948.45,
    dividerX: 953.25,
    walkMinX: 953.45,
    walkMaxX: 956.15,
    southPortalZ: -132.0,
    northPortalZ: -384.0,
    culvertSouthZ: -174.0,
    culvertNorthZ: -342.0,
    floorDepth: 6.2,
    walkRise: 0.26,
    hasTinBoxStairs: true,
  }),
});

function createGreyBrickTexture(repeatX) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  let seed = 271828;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  ctx.fillStyle = '#555b5f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let row = 0; row < 8; row++) {
    const offset = row % 2 === 0 ? 0 : -64;
    for (let col = -1; col < 9; col++) {
      const x = col * 128 + offset;
      const y = row * 64;
      const tone = 100 + Math.floor(random() * 31);
      const brick = ctx.createLinearGradient(x, y + 4, x, y + 60);
      brick.addColorStop(0, `rgb(${tone + 8}, ${tone + 11}, ${tone + 14})`);
      brick.addColorStop(0.55, `rgb(${tone}, ${tone + 3}, ${tone + 6})`);
      brick.addColorStop(1, `rgb(${tone - 8}, ${tone - 5}, ${tone - 2})`);
      ctx.fillStyle = brick;
      ctx.fillRect(x + 4, y + 4, 120, 56);
      ctx.strokeStyle = 'rgba(230,235,238,0.13)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 5, y + 5, 118, 54);
    }
  }

  for (let i = 0; i < 9000; i++) {
    const shade = random() > 0.5 ? 245 : 20;
    ctx.fillStyle = `rgba(${shade},${shade},${shade},${0.025 + random() * 0.07})`;
    const size = 1 + random() * 2;
    ctx.fillRect(random() * canvas.width, random() * canvas.height, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.anisotropy = 16;
  texture.repeat.set(repeatX, 1);
  return texture;
}

function createSubwayConcreteRoadTexture(repeatX = 1, repeatY = 8) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  let seed = 884121;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Brushed light-grey concrete carriageway base (matches reference ramp & tunnel deck)
  ctx.fillStyle = '#c4c9cf';
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle brushed transverse groove lines for traction
  for (let y = 0; y < 1024; y += 6) {
    const alpha = 0.03 + rnd() * 0.04;
    ctx.fillStyle = rnd() > 0.5 ? `rgba(70,76,84,${alpha})` : `rgba(248,250,252,${alpha})`;
    ctx.fillRect(0, y, 1024, 2);
  }

  // Concrete aggregate speckle & tire-path weathering
  for (let i = 0; i < 16000; i++) {
    const shade = rnd() > 0.45 ? 236 : 95;
    ctx.fillStyle = `rgba(${shade},${shade},${shade},${0.025 + rnd() * 0.055})`;
    ctx.fillRect(rnd() * 1024, rnd() * 1024, 2, 2);
  }
  const laneTrackGrad = ctx.createLinearGradient(0, 0, 1024, 0);
  laneTrackGrad.addColorStop(0.16, 'rgba(85,90,96,0)');
  laneTrackGrad.addColorStop(0.28, 'rgba(85,90,96,0.11)');
  laneTrackGrad.addColorStop(0.42, 'rgba(85,90,96,0)');
  laneTrackGrad.addColorStop(0.58, 'rgba(85,90,96,0)');
  laneTrackGrad.addColorStop(0.72, 'rgba(85,90,96,0.11)');
  laneTrackGrad.addColorStop(0.84, 'rgba(85,90,96,0)');
  ctx.fillStyle = laneTrackGrad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Concrete expansion joint seams every quarter tile
  for (let y = 0; y < 1024; y += 256) {
    ctx.fillStyle = 'rgba(54, 60, 68, 0.42)';
    ctx.fillRect(0, y, 1024, 4);
    ctx.fillStyle = 'rgba(245, 247, 250, 0.25)';
    ctx.fillRect(0, y + 4, 1024, 2);
  }
  // Longitudinal construction joint near center
  ctx.fillStyle = 'rgba(65, 72, 80, 0.28)';
  ctx.fillRect(510, 0, 4, 1024);

  // Crisp double-yellow center divider & subtle outer edge guide lines
  ctx.fillStyle = '#e4a718';
  ctx.fillRect(492, 0, 14, 1024);
  ctx.fillRect(518, 0, 14, 1024);
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(28, 0, 12, 1024);
  ctx.fillRect(984, 0, 12, 1024);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 16;
  return tex;
}

function createRetainingConcreteWallTexture(repeatX = 6, repeatY = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  let seed = 442917;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  ctx.fillStyle = '#d3d6d9';
  ctx.fillRect(0, 0, 1024, 512);

  // Formwork panel grid seams & tie-rod cone holes (matches reference wall photo)
  for (let x = 0; x < 1024; x += 128) {
    ctx.fillStyle = 'rgba(72, 78, 84, 0.34)';
    ctx.fillRect(x, 0, 3, 512);
    for (let y = 64; y < 512; y += 128) {
      ctx.fillStyle = 'rgba(55, 62, 68, 0.55)';
      ctx.beginPath();
      ctx.arc(x + 64, y, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (let y = 0; y < 512; y += 128) {
    ctx.fillStyle = 'rgba(80, 86, 92, 0.25)';
    ctx.fillRect(0, y, 1024, 2.5);
  }

  // Subtle vertical rainwater & ivy mineral streaking
  for (let i = 0; i < 160; i++) {
    const sx = rnd() * 1024;
    const sw = 2 + rnd() * 12;
    const sh = 90 + rnd() * 360;
    ctx.fillStyle = `rgba(58, 66, 56, ${0.03 + rnd() * 0.06})`;
    ctx.fillRect(sx, 0, sw, sh);
  }

  for (let i = 0; i < 8000; i++) {
    const s = rnd() > 0.5 ? 245 : 42;
    ctx.fillStyle = `rgba(${s},${s},${s},${0.025 + rnd() * 0.05})`;
    ctx.fillRect(rnd() * 1024, rnd() * 512, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 16;
  return tex;
}

function createHangingIvyCurtainTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  let seed = 771309;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  ctx.clearRect(0, 0, 1024, 1024);

  // Dense lush trailing green creeper strands cascading down retaining wall (matches VIT reference photo)
  const leafColors = ['#1f561a', '#2b6d22', '#3a862d', '#4c9e39', '#66b647', '#255e1e'];
  for (let strand = 0; strand < 210; strand++) {
    const xBase = (strand / 210) * 1024 + (rnd() - 0.5) * 8;
    // Varying natural curtain drape lengths so bright concrete peeks cleanly near lower edge
    const waveLen =
      0.56 +
      0.24 * Math.sin(xBase * 0.017) +
      0.15 * Math.cos(xBase * 0.043) +
      (rnd() - 0.5) * 0.28;
    const maxY = THREE.MathUtils.clamp(waveLen, 0.32, 0.96) * 1024;

    ctx.strokeStyle = '#1b4717';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(xBase, 0);
    let cx = xBase;
    for (let y = 10; y <= maxY; y += 16) {
      cx += (rnd() - 0.5) * 5;
      ctx.lineTo(cx, y);
      const clusterCount = y < 180 ? 4 : 3;
      for (let k = 0; k < clusterCount; k++) {
        const lx = cx + (rnd() - 0.5) * 16;
        const ly = y + (rnd() - 0.5) * 14;
        const rx = 4.5 + rnd() * 5.5;
        const ry = 6 + rnd() * 6.5;
        ctx.fillStyle = leafColors[Math.floor(rnd() * leafColors.length)];
        ctx.beginPath();
        ctx.ellipse(lx, ly, rx, ry, (rnd() - 0.5) * 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 16;
  return tex;
}

function createWireMeshFenceTexture(repeatX = 18, repeatY = 2) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(205, 214, 224, 0.85)';
  ctx.lineWidth = 5;
  for (let i = -256; i <= 512; i += 42) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, 256);
    ctx.lineTo(i + 256, 0);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  return tex;
}

function createHazardChevronTexture(repeatX = 6) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#18181b';
  for (let x = -128; x < 384; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 32, 0);
    ctx.lineTo(x + 96, 128);
    ctx.lineTo(x + 64, 128);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, 1);
  return tex;
}

function _buildVehiclePedestrianSubway(group, collisionManager, sub) {
  const {
    x: subX,
    westWallX,
    eastWallX,
    roadMinX,
    roadMaxX,
    centerSeparatorX,
    dividerX,
    walkMinX,
    walkMaxX,
    southPortalZ,
    northPortalZ,
    culvertSouthZ,
    culvertNorthZ,
    floorDepth,
    walkRise,
    hasTinBoxStairs,
  } = sub;

  const totalLength = southPortalZ - northPortalZ;
  const centerZ = (southPortalZ + northPortalZ) / 2;
  const culvertLen = culvertSouthZ - culvertNorthZ;
  const culvertCenterZ = (culvertSouthZ + culvertNorthZ) / 2;

  const subFloorY = (z) => {
    if (z >= culvertNorthZ && z <= culvertSouthZ) return -floorDepth;
    if (z > culvertSouthZ) {
      const t = THREE.MathUtils.clamp((z - culvertSouthZ) / (southPortalZ - culvertSouthZ), 0, 1);
      return -floorDepth * (1 - t);
    }
    const t = THREE.MathUtils.clamp((culvertNorthZ - z) / (culvertNorthZ - northPortalZ), 0, 1);
    return -floorDepth * (1 - t);
  };

  // Materials
  const roadMat = new THREE.MeshStandardMaterial({
    map: createSubwayConcreteRoadTexture(1, 7),
    normalMap: createDirtGritNormalTexture(2, 10),
    normalScale: new THREE.Vector2(0.24, 0.24),
    roughness: 0.78,
  });
  const walkBrickMat = new THREE.MeshStandardMaterial({
    map: createBrickPaverTexture(2.2, 24),
    normalMap: createBrickNormalTexture(2.2, 24),
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.82,
  });
  const walkApronMat = new THREE.MeshStandardMaterial({
    map: createBrickPaverTexture(2.2, 2),
    normalMap: createBrickNormalTexture(2.2, 2),
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.82,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: createRetainingConcreteWallTexture(7, 1.5),
    normalMap: createPlasterNormalTexture(8, 2),
    normalScale: new THREE.Vector2(0.25, 0.25),
    roughness: 0.84,
  });
  const curbConcreteMat = new THREE.MeshStandardMaterial({
    color: 0xb7bdc3,
    roughness: 0.78,
  });
  const gutterGrateMat = new THREE.MeshStandardMaterial({
    color: 0x374151,
    metalness: 0.65,
    roughness: 0.45,
  });
  const steelRailMat = new THREE.MeshStandardMaterial({
    color: 0xd1d5db,
    metalness: 0.82,
    roughness: 0.24,
  });
  const ivyCurtainMat = new THREE.MeshStandardMaterial({
    map: createHangingIvyCurtainTexture(),
    alphaTest: 0.28,
    transparent: true,
    side: THREE.DoubleSide,
    roughness: 0.86,
  });
  const hedgeMat = new THREE.MeshStandardMaterial({
    color: 0x2d6d26,
    roughness: 0.9,
  });
  const fenceMeshMat = new THREE.MeshStandardMaterial({
    map: createWireMeshFenceTexture(22, 1.5),
    alphaTest: 0.22,
    transparent: true,
    side: THREE.DoubleSide,
    metalness: 0.55,
    roughness: 0.4,
  });
  const culvertSoffitMat = new THREE.MeshStandardMaterial({
    color: 0xdfe3e6,
    roughness: 0.72,
  });
  const chevronMat = new THREE.MeshStandardMaterial({
    map: createHazardChevronTexture(8),
    roughness: 0.55,
  });
  const lightLensMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: new THREE.Color(0xfff4d6),
    emissiveIntensity: 1.75,
    roughness: 0.2,
  });

  // Reusable sloped ribbon builder across z slices
  const zCoords = [];
  const pushSpan = (z0, z1, steps) => {
    for (let i = 0; i <= steps; i++) {
      const zVal = THREE.MathUtils.lerp(z0, z1, i / steps);
      if (zCoords.length === 0 || Math.abs(zCoords[zCoords.length - 1] - zVal) > 0.001) {
        zCoords.push(zVal);
      }
    }
  };
  pushSpan(southPortalZ, culvertSouthZ, 24);
  pushSpan(culvertSouthZ, culvertNorthZ, hasTinBoxStairs ? 42 : 10);
  pushSpan(culvertNorthZ, northPortalZ, 24);

  const addSlopedRibbon = (x0, x1, yOffset, mat, name) => {
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];
    for (let i = 0; i < zCoords.length; i++) {
      const z = zCoords[i];
      const y = subFloorY(z) + yOffset;
      const zPrev = zCoords[Math.max(0, i - 1)];
      const zNext = zCoords[Math.min(zCoords.length - 1, i + 1)];
      const slopeDz = zNext - zPrev || -1;
      const slopeDy = subFloorY(zNext) - subFloorY(zPrev);
      const normal = new THREE.Vector3(0, Math.abs(slopeDz), slopeDy).normalize();
      const vCoord = (southPortalZ - z) / totalLength;
      positions.push(x0, y, z, x1, y, z);
      normals.push(normal.x, normal.y, normal.z, normal.x, normal.y, normal.z);
      uvs.push(0, vCoord, 1, vCoord);
      if (i > 0) {
        const a = (i - 1) * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, b, c, b, d, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  const addVerticalSideStrip = (xPos, yBottomOff, yTopOff, mat, name, flipNormal = false) => {
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let i = 0; i < zCoords.length; i++) {
      const z = zCoords[i];
      const yBase = subFloorY(z);
      const u = (southPortalZ - z) / totalLength;
      positions.push(xPos, yBase + yBottomOff, z, xPos, yBase + yTopOff, z);
      uvs.push(u, 0, u, 1);
      if (i > 0) {
        const a = (i - 1) * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        if (flipNormal) indices.push(a, c, b, b, c, d);
        else indices.push(a, b, c, b, d, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  // 1. Concrete 2-lane vehicle roadway (with optional raised incoming/outgoing center lane separator) + West safety curb + East raised red-brick student walkway
  if (centerSeparatorX !== undefined) {
    const sepHalfW = 0.28;
    const sepH = 0.24;
    addSlopedRibbon(roadMinX, centerSeparatorX - sepHalfW, 0, roadMat, 'SubwayOutgoingVehicleLane');
    addSlopedRibbon(centerSeparatorX + sepHalfW, roadMaxX, 0, roadMat, 'SubwayIncomingVehicleLane');
    // Raised Center Lane Separator dividing Incoming & Outgoing Vehicles
    addSlopedRibbon(centerSeparatorX - sepHalfW, centerSeparatorX + sepHalfW, sepH, curbConcreteMat, 'SubwayLaneSeparatorTop');
    addVerticalSideStrip(centerSeparatorX - sepHalfW, -0.02, sepH, chevronMat, 'SubwayLaneSeparatorWest', true);
    addVerticalSideStrip(centerSeparatorX + sepHalfW, -0.02, sepH, chevronMat, 'SubwayLaneSeparatorEast', false);
    // Flexible reflective yellow-black spring delineator posts along the center divider
    const delinGeo = new THREE.CylinderGeometry(0.055, 0.07, 0.72, 8);
    const delinMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
    const delinBandMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5 });
    for (let z = southPortalZ - 2.0; z >= northPortalZ + 2.0; z -= 4.5) {
      const fy = subFloorY(z) + sepH;
      const post = new THREE.Mesh(delinGeo, delinMat);
      post.position.set(centerSeparatorX, fy + 0.36, z);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 8), delinBandMat);
      band.position.set(centerSeparatorX, fy + 0.55, z);
      group.add(post, band);
    }
  } else {
    addSlopedRibbon(roadMinX, roadMaxX, 0, roadMat, 'SubwayVehicleRoadway');
  }
  addSlopedRibbon(westWallX + 0.18, roadMinX, 0.18, curbConcreteMat, 'SubwayWestCurbTop');
  addVerticalSideStrip(roadMinX, -0.05, 0.18, curbConcreteMat, 'SubwayWestCurbFace', true);

  addSlopedRibbon(roadMaxX, walkMinX, 0, curbConcreteMat, 'SubwayGutterStrip');
  addSlopedRibbon(walkMinX, walkMaxX, walkRise, walkBrickMat, 'SubwayStudentWalkway');
  addVerticalSideStrip(walkMinX, -0.04, walkRise, curbConcreteMat, 'SubwayWalkwayCurbFace', false);

  // Portal transition aprons so Jimmy Carter Rd / Chandra Ave & footpath meet ramp seamlessly
  const southApronWalk = new THREE.Mesh(new THREE.BoxGeometry(walkMaxX - walkMinX, walkRise + 0.04, 1.5), walkApronMat);
  southApronWalk.position.set((walkMinX + walkMaxX) / 2, walkRise / 2 - 0.01, southPortalZ + 0.72);
  southApronWalk.receiveShadow = true;
  const northApronWalk = new THREE.Mesh(new THREE.BoxGeometry(walkMaxX - walkMinX, walkRise + 0.04, 1.7), walkApronMat);
  northApronWalk.position.set((walkMinX + walkMaxX) / 2, walkRise / 2 - 0.01, northPortalZ - 0.82);
  northApronWalk.receiveShadow = true;
  const southApronRoad = new THREE.Mesh(new THREE.BoxGeometry(roadMaxX - roadMinX + 0.4, 0.045, 1.5), curbConcreteMat);
  southApronRoad.position.set((roadMinX + roadMaxX) / 2, -0.002, southPortalZ + 0.72);
  southApronRoad.receiveShadow = true;
  const northApronRoad = new THREE.Mesh(new THREE.BoxGeometry(roadMaxX - roadMinX + 0.4, 0.045, 1.7), curbConcreteMat);
  northApronRoad.position.set((roadMinX + roadMaxX) / 2, -0.002, northPortalZ - 0.82);
  northApronRoad.receiveShadow = true;
  group.add(southApronWalk, northApronWalk, southApronRoad, northApronRoad);

  // Cast-iron storm drain grates along West & East retaining walls (matches reference photos)
  const grateGeo = new THREE.BoxGeometry(0.45, 0.03, 0.72);
  for (let z = southPortalZ - 3.0; z >= northPortalZ + 3.0; z -= 6.8) {
    const fy = subFloorY(z);
    const wGrate = new THREE.Mesh(grateGeo, gutterGrateMat);
    wGrate.position.set(roadMinX + 0.28, fy + 0.01, z);
    const eGrate = new THREE.Mesh(grateGeo, gutterGrateMat);
    eGrate.position.set(walkMaxX - 0.42, fy + walkRise + 0.01, z);
    group.add(wGrate, eGrate);
  }

  // 2. Stainless-steel tubular divider guardrail separating vehicles & students along slopes + culvert
  const postGeo = new THREE.CylinderGeometry(0.032, 0.035, 1.04, 8);
  for (let i = 0; i < zCoords.length; i++) {
    const z = zCoords[i];
    if (i % 2 === 0 || i === zCoords.length - 1) {
      const post = new THREE.Mesh(postGeo, steelRailMat);
      post.position.set(dividerX, subFloorY(z) + walkRise + 0.5, z);
      post.castShadow = true;
      group.add(post);
    }
    if (i > 0) {
      const z0 = zCoords[i - 1];
      const z1 = z;
      const y0 = subFloorY(z0) + walkRise;
      const y1 = subFloorY(z1) + walkRise;
      const segLen = Math.hypot(z1 - z0, y1 - y0);
      const pitch = Math.atan2(y1 - y0, z1 - z0);
      for (const hOff of [0.34, 0.66, 0.98]) {
        const rail = new THREE.Mesh(
          new THREE.CylinderGeometry(0.022, 0.022, segLen + 0.02, 8),
          steelRailMat
        );
        rail.position.set(dividerX, (y0 + y1) / 2 + hOff, (z0 + z1) / 2);
        rail.rotation.order = 'YXZ';
        rail.rotation.x = Math.PI / 2 - pitch;
        group.add(rail);
      }
    }
  }

  // Portal yellow-black safety bollards protecting pedestrian path entrance on both ends
  const bollardGeo = new THREE.CylinderGeometry(0.09, 0.1, 0.85, 10);
  const bollardMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45, metalness: 0.25 });
  const bollardCapMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5 });
  for (const bz of [southPortalZ + 0.25, northPortalZ - 0.25]) {
    for (const bx of [walkMinX + 0.22, (walkMinX + walkMaxX) / 2]) {
      const b = new THREE.Mesh(bollardGeo, bollardMat);
      b.position.set(bx, walkRise + 0.42, bz);
      const bBand = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.16, 10), bollardCapMat);
      bBand.position.set(bx, walkRise + 0.68, bz);
      group.add(b, bBand);
    }
  }

  // 3. Retaining walls (open-cut approaches rise to coping; deep buried tunnel stays cleanly under ground!)
  const wallHeight = floorDepth + 0.72;
  const wallBottomY = -floorDepth - 0.38;
  const wallTopY = wallBottomY + wallHeight; // ~+0.34 above ground
  const wallThickness = 0.46;
  const approachWallSpans = [
    [southPortalZ, culvertSouthZ],
    [culvertNorthZ, northPortalZ],
  ];

  for (const [wx, sideSign] of [
    [westWallX, -1],
    [eastWallX, 1],
  ]) {
    if (hasTinBoxStairs) {
      // Underground box walls (stop safely below ground y = -0.32 so roads/grass sit unbroken overhead)
      const buriedH = floorDepth + 0.08;
      const buriedWall = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, buriedH, culvertLen), wallMat);
      buriedWall.position.set(wx, -floorDepth - 0.38 + buriedH / 2, culvertCenterZ);
      buriedWall.receiveShadow = true;
      group.add(buriedWall);
      for (const [az0, az1] of approachWallSpans) {
        const aLen = Math.abs(az0 - az1);
        const aMid = (az0 + az1) / 2;
        const aWall = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, wallHeight, aLen), wallMat);
        aWall.position.set(wx, wallBottomY + wallHeight / 2, aMid);
        aWall.castShadow = true;
        aWall.receiveShadow = true;
        const aCoping = new THREE.Mesh(new THREE.BoxGeometry(wallThickness + 0.16, 0.12, aLen + 0.2), curbConcreteMat);
        aCoping.position.set(wx, wallTopY + 0.06, aMid);
        group.add(aWall, aCoping);
      }
    } else {
      const rWall = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, wallHeight, totalLength), wallMat);
      rWall.position.set(wx, wallBottomY + wallHeight / 2, centerZ);
      rWall.castShadow = true;
      rWall.receiveShadow = true;
      const coping = new THREE.Mesh(new THREE.BoxGeometry(wallThickness + 0.16, 0.12, totalLength + 0.2), curbConcreteMat);
      coping.position.set(wx, wallTopY + 0.06, centerZ);
      coping.castShadow = true;
      coping.receiveShadow = true;
      group.add(rWall, coping);
    }

    // Stepped concrete cornice ledge inside open-cut approaches
    const corniceS = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.24, southPortalZ - culvertSouthZ - 0.4),
      culvertSoffitMat
    );
    corniceS.position.set(wx - sideSign * 0.26, -0.35, (southPortalZ + culvertSouthZ) / 2);
    const corniceN = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.24, culvertNorthZ - northPortalZ - 0.4),
      culvertSoffitMat
    );
    corniceN.position.set(wx - sideSign * 0.26, -0.35, (culvertNorthZ + northPortalZ) / 2);
    group.add(corniceS, corniceN);

    // Top galvanized wire-mesh fence along open approach walls
    const fenceSpans = [
      [southPortalZ - 0.3, culvertSouthZ + 0.2],
      [culvertNorthZ - 0.2, northPortalZ + 0.3],
    ];
    for (const [fz0, fz1] of fenceSpans) {
      const fLen = Math.abs(fz0 - fz1);
      const fMid = (fz0 + fz1) / 2;
      const meshPanel = new THREE.Mesh(new THREE.PlaneGeometry(fLen, 1.15), fenceMeshMat);
      meshPanel.position.set(wx, wallTopY + 0.7, fMid);
      meshPanel.rotation.y = Math.PI / 2;
      group.add(meshPanel);

      const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, fLen, 6), steelRailMat);
      topRail.position.set(wx, wallTopY + 1.27, fMid);
      topRail.rotation.x = Math.PI / 2;
      group.add(topRail);

      for (let pz = fz1; pz <= fz0 + 0.01; pz += 3.0) {
        const fPost = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.2, 6), steelRailMat);
        fPost.position.set(wx, wallTopY + 0.68, pz);
        group.add(fPost);
      }

      // Lush hanging green ivy curtains cascading down open approach retaining walls
      const ivyGeo = new THREE.PlaneGeometry(fLen, wallHeight - 0.35);
      const ivyCurtain = new THREE.Mesh(ivyGeo, ivyCurtainMat);
      ivyCurtain.position.set(wx - sideSign * (wallThickness / 2 + 0.06), wallTopY - (wallHeight - 0.35) / 2 - 0.02, fMid);
      ivyCurtain.rotation.y = sideSign < 0 ? Math.PI / 2 : -Math.PI / 2;
      group.add(ivyCurtain);

      // Street-level trimmed green shrub hedge bordering top of retaining wall
      const hedge = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.95, fLen), hedgeMat);
      hedge.position.set(wx + sideSign * 0.68, 0.45, fMid);
      hedge.castShadow = true;
      hedge.receiveShadow = true;
      group.add(hedge);
    }
  }

  // 5. Covered Underground Box Culvert Ceiling Slab (sits safely below ground surface y = 0!)
  const culvertWidth = eastWallX - westWallX + 0.55;
  const culvertDeck = new THREE.Mesh(
    new THREE.BoxGeometry(culvertWidth, hasTinBoxStairs ? 0.56 : 0.44, culvertLen),
    culvertSoffitMat
  );
  culvertDeck.position.set((westWallX + eastWallX) / 2, hasTinBoxStairs ? -0.58 : -0.24, culvertCenterZ);
  culvertDeck.castShadow = true;
  culvertDeck.receiveShadow = true;
  group.add(culvertDeck);
  if (hasTinBoxStairs && collisionManager) {
    // Ground-level floor slab over the buried tunnel so vehicles & walkers cross Jimmy Carter Rd / S1 roads cleanly at y = 0
    collisionManager.addFloor(westWallX - 1.5, eastWallX + 1.5, culvertNorthZ, culvertSouthZ, 0, 'exterior');
  }

  // Heavy transverse concrete portal girders & illuminated VIT signage at portal mouths
  const signLines =
    subX > 500
      ? ['VIT S1 UNDERGROUND TUNNEL • 2-WAY VEHICLES & WALKWAY', 'EAST HOSTELS • SJT • CLEARANCE 5.3 M']
      : ['VIT UNDERPASS • VEHICLES & STUDENT WALKWAY', 'CHANDRA AVENUE • MAX CLEARANCE 3.5 M'];
  const portalSignTex = createSignTexture(
    signLines,
    {
      width: 1024,
      height: 160,
      bgColor: '#0f2544',
      textColor: '#f8fafc',
      font: 'bold 34px Arial, sans-serif',
      borderColor: '#facc15',
    }
  );
  const portalSignMat = new THREE.MeshStandardMaterial({ map: portalSignTex, roughness: 0.4 });
  const fasciaHeight = 0.88;
  const signWidth = Math.min(8.6, culvertWidth - 0.8);
  for (const [fz, facingSign] of [
    [culvertSouthZ, 1],
    [culvertNorthZ, -1],
  ]) {
    const girder = new THREE.Mesh(
      new THREE.BoxGeometry(culvertWidth + 0.2, fasciaHeight, 0.42),
      culvertSoffitMat
    );
    girder.position.set((westWallX + eastWallX) / 2, hasTinBoxStairs ? -0.4 : -0.02, fz);
    girder.castShadow = true;
    group.add(girder);

    const hazardStrip = new THREE.Mesh(new THREE.BoxGeometry(culvertWidth, 0.22, 0.46), chevronMat);
    hazardStrip.position.set((westWallX + eastWallX) / 2, hasTinBoxStairs ? -0.73 : -0.35, fz);
    group.add(hazardStrip);

    const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(signWidth, 0.58), portalSignMat);
    signBoard.position.set((westWallX + eastWallX) / 2, hasTinBoxStairs ? -0.32 : 0.08, fz + facingSign * 0.22);
    if (facingSign < 0) signBoard.rotation.y = Math.PI;
    group.add(signBoard);
  }

  // Interior LED box ceiling/soffit lights inside buried box & along open approaches
  const lightPositionsZ = [];
  if (hasTinBoxStairs) {
    for (let lz = culvertSouthZ + 14; lz >= culvertNorthZ - 14; lz -= 16) {
      lightPositionsZ.push(lz);
    }
  } else {
    lightPositionsZ.push(
      culvertSouthZ + 6.5,
      culvertSouthZ - 2.2,
      culvertCenterZ,
      culvertNorthZ + 2.2,
      culvertNorthZ - 6.5
    );
  }
  lightPositionsZ.forEach((lz, idx) => {
    const insideCulvert = lz <= culvertSouthZ && lz >= culvertNorthZ;
    const soffitY = hasTinBoxStairs ? -0.89 : -0.49;
    const ly = insideCulvert ? soffitY : Math.max(-2.2, subFloorY(lz) + 3.05);
    if (insideCulvert) {
      const fixture = new THREE.Mesh(new THREE.BoxGeometry(hasTinBoxStairs ? 4.2 : 2.2, 0.08, 0.36), lightLensMat);
      fixture.position.set((roadMinX + walkMaxX) / 2, ly, lz);
      group.add(fixture);
    } else {
      for (const lx of [westWallX + 0.35, eastWallX - 0.35]) {
        const boxLamp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.48), lightLensMat);
        boxLamp.position.set(lx, -0.42, lz);
        group.add(boxLamp);
      }
    }
    if (idx % 2 === 0) {
      const pt = new THREE.PointLight(0xfff1d6, hasTinBoxStairs ? 1.85 : 1.45, 28, 1.6);
      pt.position.set((roadMinX + walkMaxX) / 2, insideCulvert ? soffitY - 0.25 : -0.75, lz);
      group.add(pt);
    }
  });

  // 5B. Corrugated Tin-Box Student Stairwell Entries (at former portal ends z = -232 & z = -274)
  if (hasTinBoxStairs) {
    const tinSheetMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.62,
      roughness: 0.42,
      side: THREE.DoubleSide,
    });
    const tinRoofMat = new THREE.MeshStandardMaterial({
      color: 0x0f4c81,
      metalness: 0.48,
      roughness: 0.38,
      side: THREE.DoubleSide,
    });
    const stairMat = new THREE.MeshStandardMaterial({ color: 0xb6bcc2, roughness: 0.85 });
    const stX = (walkMinX + walkMaxX) / 2;
    const stW = walkMaxX - walkMinX; // 2.7m
    const bottomWalkY = -floorDepth + walkRise; // -5.94m

    const addTinBoxEntry = (zTop, zBot, facingDir, titleText) => {
      const sLen = Math.abs(zBot - zTop); // 12.5m
      const sMidZ = (zTop + zBot) / 2;
      const boxH = 2.85;

      // Ground-level Corrugated Tin Box Pavilion Enclosure (open on zTop entry side!)
      const roofMesh = new THREE.Mesh(new THREE.BoxGeometry(stW + 0.7, 0.14, sLen + 1.2), tinRoofMat);
      roofMesh.position.set(stX, boxH + 0.12, sMidZ);
      roofMesh.rotation.z = 0.07;
      roofMesh.castShadow = true;
      group.add(roofMesh);

      for (const sx of [stX - stW / 2 - 0.12, stX + stW / 2 + 0.12]) {
        const sWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, boxH, sLen + 0.8), tinSheetMat);
        sWall.position.set(sx, boxH / 2, sMidZ);
        sWall.castShadow = true;
        group.add(sWall);
        if (collisionManager) {
          collisionManager.addCenteredBox(sx, boxH / 2, sMidZ, 0.18, boxH, sLen + 0.8, 'exterior', 'Tin Box Stair Wall');
        }
      }
      // Back wall closing far end above ground (tracks side)
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(stW + 0.4, boxH, 0.16), tinSheetMat);
      backWall.position.set(stX, boxH / 2, zBot);
      group.add(backWall);

      // Front Signboard Portal over Stair Entry
      const entrySign = new THREE.Mesh(
        new THREE.PlaneGeometry(stW + 0.4, 0.65),
        new THREE.MeshBasicMaterial({
          map: createSignTexture([titleText, 'STAIRS TO S1 TUNNEL'], {
            width: 512, height: 96, bgColor: '#0f2544', textColor: '#facc15', font: 'bold 26px sans-serif', borderColor: '#ffffff',
          }),
        })
      );
      entrySign.position.set(stX, boxH - 0.25, zTop + facingDir * 0.45);
      if (facingDir < 0) entrySign.rotation.y = Math.PI;
      group.add(entrySign);

      // Underground Concrete Stairwell Side Retaining Walls & 28 Walkable Steps Descending to Tunnel Floor
      const shaftWallH = Math.abs(bottomWalkY) + 0.6;
      for (const sx of [stX - stW / 2 - 0.14, stX + stW / 2 + 0.14]) {
        const shaftWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, shaftWallH, sLen), wallMat);
        shaftWall.position.set(sx, bottomWalkY / 2, sMidZ);
        group.add(shaftWall);
      }

      const stepsCount = 26;
      const stepDepth = sLen / stepsCount;
      const stepRise = Math.abs(bottomWalkY) / stepsCount;
      for (let s = 0; s < stepsCount; s++) {
        const t = (s + 0.5) / stepsCount;
        const sz = THREE.MathUtils.lerp(zTop, zBot, t);
        const sy = bottomWalkY * t;
        const step = new THREE.Mesh(new THREE.BoxGeometry(stW, stepRise + 0.28, stepDepth + 0.08), stairMat);
        step.position.set(stX, sy - 0.14, sz);
        step.receiveShadow = true;
        group.add(step);
      }

      // Stainless-steel safety handrails inside stairwell
      const handrailLen = Math.hypot(sLen, bottomWalkY);
      const stairPitch = Math.atan2(Math.abs(bottomWalkY), sLen);
      for (const rx of [stX - stW / 2 + 0.08, stX + stW / 2 - 0.08]) {
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, handrailLen, 8), steelRailMat);
        rail.position.set(rx, bottomWalkY / 2 + 0.9, sMidZ);
        rail.rotation.x = Math.PI / 2 + facingDir * stairPitch;
        group.add(rail);
      }

      // Walkable Stair Ramp Collider connecting y = 0 smoothly down to y = bottomWalkY (-5.94m)
      if (collisionManager) {
        collisionManager.addRamp(
          stX - stW / 2,
          stX + stW / 2,
          Math.min(zTop, zBot),
          Math.max(zTop, zBot),
          'z',
          zTop,
          zBot,
          0,
          bottomWalkY,
          'exterior',
          true
        );
      }
    };

    // South Tin Box (Jimmy Carter Rd side) & North Tin Box (Chillout Plaza / P-Block side)
    addTinBoxEntry(-232.0, -244.5, 1, 'S1 TUNNEL STAIRS (SOUTH)');
    addTinBoxEntry(-274.0, -261.5, -1, 'S1 TUNNEL STAIRS (NORTH)');
  }

  // 6. Colliders: Ramps (vehicles & pedestrians) + Side retaining walls + Steel divider guardrail
  if (collisionManager) {
    // Vehicle carriageway ramp & tunnel floor (allowBelowGround = true)
    collisionManager.addRamp(
      westWallX + 0.15,
      dividerX - 0.04,
      culvertSouthZ,
      southPortalZ,
      'z',
      southPortalZ,
      culvertSouthZ,
      0,
      -floorDepth,
      'exterior',
      true
    );
    collisionManager.addRamp(
      westWallX + 0.15,
      dividerX - 0.04,
      culvertNorthZ,
      culvertSouthZ,
      'z',
      culvertSouthZ,
      culvertNorthZ,
      -floorDepth,
      -floorDepth,
      'exterior',
      true
    );
    collisionManager.addRamp(
      westWallX + 0.15,
      dividerX - 0.04,
      northPortalZ,
      culvertNorthZ,
      'z',
      culvertNorthZ,
      northPortalZ,
      -floorDepth,
      0,
      'exterior',
      true
    );

    // Raised Student Brick Walkway ramp & tunnel floor (+walkRise above vehicle deck)
    collisionManager.addRamp(
      dividerX - 0.04,
      eastWallX - 0.15,
      culvertSouthZ,
      southPortalZ,
      'z',
      southPortalZ,
      culvertSouthZ,
      walkRise,
      -floorDepth + walkRise,
      'exterior',
      true
    );
    collisionManager.addRamp(
      dividerX - 0.04,
      eastWallX - 0.15,
      culvertNorthZ,
      culvertSouthZ,
      'z',
      culvertSouthZ,
      culvertNorthZ,
      -floorDepth + walkRise,
      -floorDepth + walkRise,
      'exterior',
      true
    );
    collisionManager.addRamp(
      dividerX - 0.04,
      eastWallX - 0.15,
      northPortalZ,
      culvertNorthZ,
      'z',
      culvertNorthZ,
      northPortalZ,
      -floorDepth + walkRise,
      walkRise,
      'exterior',
      true
    );
    collisionManager.addRamp(
      dividerX - 0.04,
      eastWallX - 0.15,
      southPortalZ,
      southPortalZ + 1.5,
      'z',
      southPortalZ + 1.5,
      southPortalZ,
      0,
      walkRise,
      'exterior',
      false
    );
    collisionManager.addRamp(
      dividerX - 0.04,
      eastWallX - 0.15,
      northPortalZ - 1.7,
      northPortalZ,
      'z',
      northPortalZ - 1.7,
      northPortalZ,
      0,
      walkRise,
      'exterior',
      false
    );

    // Left & Right retaining wall colliders + thin guardrail collider (kept underground across buried middle!)
    for (const wx of [westWallX, eastWallX]) {
      if (hasTinBoxStairs) {
        collisionManager.addBox(wx - 0.25, wallBottomY, culvertNorthZ, wx + 0.25, -0.35, culvertSouthZ, 'exterior', 'Underground Tunnel Wall');
        for (const [az0, az1] of approachWallSpans) {
          collisionManager.addBox(wx - 0.25, wallBottomY, Math.min(az0, az1), wx + 0.25, wallTopY + 1.3, Math.max(az0, az1), 'exterior', 'Subway Retaining Wall');
        }
      } else {
        collisionManager.addBox(
          wx - 0.25,
          wallBottomY,
          northPortalZ,
          wx + 0.25,
          wallTopY + 1.3,
          southPortalZ,
          'exterior',
          'Chandra Ave Subway Retaining Wall'
        );
      }
    }
    if (hasTinBoxStairs) {
      collisionManager.addBox(dividerX - 0.12, -floorDepth - 0.2, culvertNorthZ, dividerX + 0.12, -0.45, culvertSouthZ, 'exterior', 'Underground Subway Guardrail');
      for (const [az0, az1] of approachWallSpans) {
        collisionManager.addBox(dividerX - 0.12, -floorDepth - 0.2, Math.min(az0, az1) + 0.5, dividerX + 0.12, 1.25, Math.max(az0, az1) - 0.5, 'exterior', 'Subway Vehicle/Pedestrian Guardrail');
      }
    } else {
      collisionManager.addBox(
        dividerX - 0.12,
        -floorDepth - 0.2,
        northPortalZ + 0.6,
        dividerX + 0.12,
        1.15,
        southPortalZ - 0.6,
        'exterior',
        'Subway Vehicle/Pedestrian Guardrail'
      );
    }
  }
}

export function buildRailwayCorridor(collisionManager) {
  const group = new THREE.Group();
  group.name = 'TwinTrackRailwayCorridor';

  // Follow the campus map west-to-east, north of the campus roads.
  const { startX, endX, centerZ, trackSpacing, wallOffset, tunnel, vehicleSubway, s1Underpass } = RAILWAY_CORRIDOR_LAYOUT;
  const length = endX - startX;
  const centerX = (startX + endX) / 2;
  const trackGauge = 1.435;
  const trackCenters = [-trackSpacing, trackSpacing].map((offset) => centerZ + offset);
  const southWallZ = centerZ + wallOffset;
  const northWallZ = centerZ - wallOffset;

  const ballastMap = createDirtGritTexture(length / 10, 1);
  const ballastNormal = createDirtGritNormalTexture(length / 10, 1);
  const ballastMaterial = new THREE.MeshStandardMaterial({
    color: 0x92908b,
    map: ballastMap,
    normalMap: ballastNormal,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.98,
  });
  const ballast = new THREE.Mesh(new THREE.BoxGeometry(length, 0.25, 9.0), ballastMaterial);
  ballast.position.set(centerX, 0.125, centerZ);
  ballast.receiveShadow = true;
  group.add(ballast);

  const sleeperSpacing = 0.65;
  const sleepersPerTrack = Math.floor(length / sleeperSpacing) + 1;
  const sleepers = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.32, 0.14, 2.8),
    new THREE.MeshStandardMaterial({ color: 0x575955, roughness: 0.9 }),
    sleepersPerTrack * trackCenters.length
  );
  const sleeperTransform = new THREE.Object3D();
  let sleeperIndex = 0;
  for (let i = 0; i < sleepersPerTrack; i++) {
    const x = startX + 0.3 + i * sleeperSpacing;
    if (x > endX) continue;
    for (const z of trackCenters) {
      sleeperTransform.position.set(x, 0.31, z);
      sleeperTransform.updateMatrix();
      sleepers.setMatrixAt(sleeperIndex++, sleeperTransform.matrix);
    }
  }
  sleepers.count = sleeperIndex;
  sleepers.instanceMatrix.needsUpdate = true;
  sleepers.castShadow = true;
  sleepers.receiveShadow = true;
  group.add(sleepers);

  const railSteel = new THREE.MeshStandardMaterial({ color: 0x454b50, metalness: 0.82, roughness: 0.3 });
  const railTop = new THREE.MeshStandardMaterial({ color: 0x9da4a8, metalness: 0.88, roughness: 0.22 });
  const railParts = [
    { geometry: new THREE.BoxGeometry(length, 0.035, 0.15), material: railSteel, y: 0.395 },
    { geometry: new THREE.BoxGeometry(length, 0.105, 0.065), material: railSteel, y: 0.458 },
    { geometry: new THREE.BoxGeometry(length, 0.04, 0.11), material: railSteel, y: 0.53 },
    { geometry: new THREE.BoxGeometry(length, 0.008, 0.055), material: railTop, y: 0.554 },
  ];
  for (const trackCenter of trackCenters) {
    for (const gaugeOffset of [-trackGauge / 2, trackGauge / 2]) {
      const z = trackCenter + gaugeOffset;
      for (const part of railParts) {
        const rail = new THREE.Mesh(part.geometry, part.material);
        rail.position.set(centerX, part.y, z);
        rail.castShadow = true;
        rail.receiveShadow = true;
        group.add(rail);
      }
    }
  }

  const tunnelHalfWidth = tunnel.innerHalfWidth;
  const tunnelWallHeight = 1.9;
  const tunnelRoofRise = 0.7;
  const tunnelShell = 0.25;
  const tunnelFloorAt = (z) => {
    if (z >= northWallZ) return -tunnel.floorDepth;
    const progress = (z - tunnel.northPortalZ) / (northWallZ - tunnel.northPortalZ);
    return -tunnel.floorDepth * THREE.MathUtils.clamp(progress, 0, 1);
  };
  const addTunnelSurface = (
    crossSection,
    material,
    longitudinalSegments = 96,
    startZ = tunnel.southPortalZ,
    endZ = tunnel.northPortalZ
  ) => {
    const positions = [];
    const uvs = [];
    const indices = [];
    const crossSectionCount = crossSection.length;

    for (let i = 0; i <= longitudinalSegments; i++) {
      const progress = i / longitudinalSegments;
      const z = THREE.MathUtils.lerp(startZ, endZ, progress);
      const floorY = tunnelFloorAt(z);
      for (let j = 0; j < crossSectionCount; j++) {
        const point = crossSection[j];
        positions.push(tunnel.x + point.x, floorY + point.y, z);
        uvs.push(j / Math.max(1, crossSectionCount - 1), progress);
      }
    }

    for (let i = 0; i < longitudinalSegments; i++) {
      for (let j = 0; j < crossSectionCount - 1; j++) {
        const a = i * crossSectionCount + j;
        const b = a + crossSectionCount;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  const tunnelWalkwayMaterial = new THREE.MeshStandardMaterial({
    color: 0xb5b8b8,
    map: createDirtGritTexture(2, 10),
    roughness: 0.9,
    side: THREE.DoubleSide,
  });
  const tunnelLiningMaterial = new THREE.MeshStandardMaterial({
    color: 0xa9afb1,
    map: createDirtGritTexture(3, 10),
    normalMap: createDirtGritNormalTexture(3, 10),
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.92,
    side: THREE.DoubleSide,
  });
  const tunnelShellMaterial = new THREE.MeshStandardMaterial({
    color: 0x737b7f,
    map: createDirtGritTexture(3, 10),
    roughness: 0.94,
    side: THREE.DoubleSide,
  });

  addTunnelSurface(
    [{ x: -tunnelHalfWidth, y: 0.025 }, { x: tunnelHalfWidth, y: 0.025 }],
    tunnelWalkwayMaterial
  );
  const archCrossSection = [];
  const outerArchCrossSection = [];
  const archSegments = 32;
  for (let i = 0; i <= archSegments; i++) {
    const angle = Math.PI - (i / archSegments) * Math.PI;
    archCrossSection.push({
      x: tunnelHalfWidth * Math.cos(angle),
      y: tunnelWallHeight + tunnelRoofRise * Math.sin(angle),
    });
    outerArchCrossSection.push({
      x: (tunnelHalfWidth + tunnelShell) * Math.cos(angle),
      y: tunnelWallHeight + tunnelShell + (tunnelRoofRise + tunnelShell) * Math.sin(angle),
    });
  }
  addTunnelSurface(archCrossSection, tunnelLiningMaterial);
  addTunnelSurface(outerArchCrossSection, tunnelShellMaterial);
  const southStairZ = (tunnel.southPortalZ + southWallZ) / 2;
  const southStairGapStartZ = southStairZ + 0.9;
  const southStairGapEndZ = southStairZ - 0.9;
  for (const side of [-1, 1]) {
    const sideSections = [
      [
        [
          { x: side * tunnelHalfWidth, y: 0 },
          { x: side * tunnelHalfWidth, y: tunnelWallHeight },
        ],
        tunnelLiningMaterial,
      ],
      [
        [
          { x: side * (tunnelHalfWidth + tunnelShell), y: 0 },
          { x: side * (tunnelHalfWidth + tunnelShell), y: tunnelWallHeight + tunnelShell },
        ],
        tunnelShellMaterial,
      ],
    ];

    for (const [crossSection, material] of sideSections) {
      if (side === 1) {
        addTunnelSurface(crossSection, material, 96, tunnel.southPortalZ, southStairGapStartZ);
        addTunnelSurface(crossSection, material, 96, southStairGapEndZ, tunnel.northPortalZ);
      } else {
        addTunnelSurface(crossSection, material);
      }
    }
  }

  const portalFrameMaterial = new THREE.MeshStandardMaterial({
    color: 0xc3c7c7,
    roughness: 0.82,
    metalness: 0.04,
  });
  for (const z of [tunnel.southPortalZ, tunnel.northPortalZ]) {
    const framePoints = [
      new THREE.Vector3(tunnel.x - tunnelHalfWidth, 0.04, z),
      new THREE.Vector3(tunnel.x - tunnelHalfWidth, tunnelWallHeight, z),
    ];
    for (let i = 1; i <= archSegments; i++) {
      const angle = Math.PI - (i / archSegments) * Math.PI;
      framePoints.push(new THREE.Vector3(
        tunnel.x + tunnelHalfWidth * Math.cos(angle),
        tunnelWallHeight + tunnelRoofRise * Math.sin(angle),
        z
      ));
    }
    framePoints.push(new THREE.Vector3(tunnel.x + tunnelHalfWidth, 0.04, z));
    const frameCurve = new THREE.CatmullRomCurve3(framePoints, false, 'catmullrom', 0.15);
    const frame = new THREE.Mesh(new THREE.TubeGeometry(frameCurve, 64, 0.17, 8, false), portalFrameMaterial);
    frame.castShadow = true;
    group.add(frame);
  }

  // The below-grade south end terminates here; the side stairs provide its surface access.
  const southEndShape = new THREE.Shape();
  southEndShape.moveTo(-tunnelHalfWidth, 0);
  southEndShape.lineTo(tunnelHalfWidth, 0);
  southEndShape.lineTo(tunnelHalfWidth, tunnelWallHeight);
  for (let i = 1; i <= archSegments; i++) {
    const angle = (i / archSegments) * Math.PI;
    southEndShape.lineTo(
      tunnelHalfWidth * Math.cos(angle),
      tunnelWallHeight + tunnelRoofRise * Math.sin(angle)
    );
  }
  southEndShape.closePath();
  const southEndWall = new THREE.Mesh(
    new THREE.ShapeGeometry(southEndShape),
    tunnelShellMaterial
  );
  const southEndWallZ = tunnel.southPortalZ + 0.24;
  const southEndFloor = tunnelFloorAt(tunnel.southPortalZ);
  southEndWall.position.set(tunnel.x, southEndFloor, southEndWallZ);
  southEndWall.receiveShadow = true;
  southEndWall.castShadow = true;
  group.add(southEndWall);
  if (collisionManager) {
    collisionManager.addCenteredBox(
      tunnel.x,
      southEndFloor + (tunnelWallHeight + tunnelRoofRise) / 2,
      southEndWallZ,
      tunnelHalfWidth * 2,
      tunnelWallHeight + tunnelRoofRise,
      0.24,
      'exterior',
      'Underpass End Wall'
    );
  }

  const tunnelLightMaterial = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xffd98a,
    emissiveIntensity: 2.1,
  });
  for (let z = tunnel.southPortalZ - 4; z > tunnel.northPortalZ + 3; z -= 7) {
    const light = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.24), tunnelLightMaterial);
    light.position.set(tunnel.x, tunnelFloorAt(z) + tunnelWallHeight + tunnelRoofRise - 0.12, z);
    group.add(light);
  }

  for (let z = tunnel.southPortalZ - 4; z > tunnel.northPortalZ + 3; z -= 8) {
    const pointLight = new THREE.PointLight(0xffe6bc, 3.2, 9, 2);
    pointLight.position.set(tunnel.x, tunnelFloorAt(z) + 2.15, z);
    group.add(pointLight);
  }

  // Side-entry stairs descend from the road shoulder into the underpass.
  const stairTopX = tunnel.x + tunnel.innerHalfWidth + tunnelShell + 7.5;
  const stairBottomX = tunnel.x + tunnel.innerHalfWidth - 0.12;
  const stairRunX = stairBottomX - stairTopX;
  const stairRunY = -tunnel.floorDepth;
  const stairWidth = 1.45;
  const stairSteps = 12;
  const stairStepMat = new THREE.MeshStandardMaterial({ color: 0x9ca3a7, roughness: 0.82 });
  const stairRailMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.32, metalness: 0.78 });

  for (let i = 0; i < stairSteps; i++) {
    const xStep = stairTopX + (i + 0.5) * stairRunX / stairSteps;
    const yStep = (i + 0.5) * stairRunY / stairSteps;
    const tread = new THREE.Mesh(
      new THREE.BoxGeometry(Math.abs(stairRunX) / stairSteps + 0.035, Math.abs(stairRunY) / stairSteps, stairWidth),
      stairStepMat
    );
    tread.position.set(xStep, yStep, southStairZ);
    tread.castShadow = true;
    tread.receiveShadow = true;
    group.add(tread);
  }
  const stairLanding = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 0.12, stairWidth),
    stairStepMat
  );
  stairLanding.position.set(stairBottomX - 0.45, -tunnel.floorDepth - 0.06, southStairZ);
  stairLanding.receiveShadow = true;
  group.add(stairLanding);

  const stairRailLength = Math.hypot(stairRunX, stairRunY);
  const stairRailRotation = Math.atan2(-stairRunX, stairRunY);
  for (const side of [-1, 1]) {
    const railZ = southStairZ + side * (stairWidth / 2 + 0.08);
    for (let i = 0; i <= 4; i++) {
      const t = i / 4;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.9, 8), stairRailMat);
      post.position.set(stairTopX + stairRunX * t, stairRunY * t + 0.45, railZ);
      post.castShadow = true;
      group.add(post);
    }
    const handrail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, stairRailLength, 8),
      stairRailMat
    );
    handrail.position.set(
      (stairTopX + stairBottomX) / 2,
      stairRunY / 2 + 0.86,
      railZ
    );
    handrail.rotation.z = stairRailRotation;
    handrail.castShadow = true;
    group.add(handrail);
  }

  if (collisionManager) {
    const minTunnelX = tunnel.x - tunnelHalfWidth;
    const maxTunnelX = tunnel.x + tunnelHalfWidth;
    collisionManager.addRamp(
      minTunnelX, maxTunnelX, northWallZ, tunnel.southPortalZ,
      'z', tunnel.southPortalZ, northWallZ, -tunnel.floorDepth, -tunnel.floorDepth, 'exterior', true
    );
    collisionManager.addRamp(
      minTunnelX, maxTunnelX, tunnel.northPortalZ, northWallZ,
      'z', northWallZ, tunnel.northPortalZ, -tunnel.floorDepth, 0, 'exterior', true
    );
    collisionManager.addRamp(
      Math.min(stairTopX, stairBottomX),
      Math.max(stairTopX, stairBottomX),
      southStairZ - stairWidth / 2,
      southStairZ + stairWidth / 2,
      'x',
      stairTopX,
      stairBottomX,
      0,
      -tunnel.floorDepth,
      'exterior',
      true
    );

    const sideWallLength = tunnel.southPortalZ - tunnel.northPortalZ;
    const sideWallCenterZ = (tunnel.southPortalZ + tunnel.northPortalZ) / 2;
    for (const side of [-1, 1]) {
      const wallX = tunnel.x + side * (tunnelHalfWidth + tunnelShell / 2);
      const addSideWallCollider = (zStart, zEnd) => {
        collisionManager.addCenteredBox(
          wallX,
          tunnelFloorAt((zStart + zEnd) / 2) + 3.5,
          (zStart + zEnd) / 2,
          tunnelShell,
          7.0,
          Math.abs(zEnd - zStart),
          'exterior',
          'Pedestrian underpass wall'
        );
      };
      if (side === 1) {
        addSideWallCollider(tunnel.southPortalZ, southStairGapStartZ);
        addSideWallCollider(southStairGapEndZ, tunnel.northPortalZ);
      } else {
        addSideWallCollider(tunnel.southPortalZ, tunnel.northPortalZ);
      }
    }
  }

  const wallLength = length + 2;
  const wallCenterX = centerX;
  const wallHeight = 2.0;
  const wallThickness = 0.5;
  const brickTexture = createGreyBrickTexture(wallLength / 4);
  const brickNormal = createBrickNormalTexture(wallLength / 4, 1);
  brickNormal.wrapS = THREE.RepeatWrapping;
  brickNormal.wrapT = THREE.RepeatWrapping;
  brickNormal.repeat.set(wallLength / 4, 1);
  brickNormal.magFilter = THREE.LinearFilter;
  brickNormal.minFilter = THREE.LinearMipmapLinearFilter;
  brickNormal.anisotropy = 16;

  const brickMaterial = new THREE.MeshStandardMaterial({
    map: brickTexture,
    normalMap: brickNormal,
    normalScale: new THREE.Vector2(0.38, 0.38),
    roughness: 0.93,
  });
  const capMaterial = new THREE.MeshStandardMaterial({ color: 0x858b8e, roughness: 0.86 });
  const wallPiers = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.48, wallHeight + 0.08, 0.5),
    capMaterial,
    (Math.round(length / 12) + 1) * 2
  );
  const pierTransform = new THREE.Object3D();
  let pierIndex = 0;

  for (const side of [-1, 1]) {
    const wallZ = centerZ + side * wallOffset;
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(wallLength, wallHeight, wallThickness),
      brickMaterial
    );
    wall.position.set(wallCenterX, wallHeight / 2, wallZ);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);

    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(wallLength, 0.08, 0.58),
      capMaterial
    );
    cap.position.set(wallCenterX, wallHeight + 0.04, wallZ);
    cap.castShadow = true;
    cap.receiveShadow = true;
    group.add(cap);

    if (collisionManager) {
      const openings = [
        { minX: vehicleSubway.westWallX - 0.4, maxX: vehicleSubway.eastWallX + 0.4 },
      ];
      if (!s1Underpass.hasTinBoxStairs) {
        openings.push({ minX: s1Underpass.westWallX - 0.35, maxX: s1Underpass.eastWallX + 0.35 });
      }
      openings.sort((a, b) => a.minX - b.minX);
      let cursorX = startX - 1;
      for (const gap of openings) {
        const segLen = gap.minX - cursorX;
        if (segLen > 0.2) {
          collisionManager.addCenteredBox(
            cursorX + segLen / 2,
            (wallHeight + 0.08) / 2,
            wallZ,
            segLen,
            wallHeight + 0.08,
            0.5,
            'exterior',
            'Railway safety wall'
          );
        }
        // Bridge parapet collider sitting strictly above culvert deck (minY > 0.05) so underneath stays clear
        collisionManager.addBox(
          gap.minX,
          0.05,
          wallZ - 0.25,
          gap.maxX,
          wallHeight + 0.08,
          wallZ + 0.25,
          'exterior',
          'Railway subway bridge parapet'
        );
        cursorX = gap.maxX;
      }
      const tailLen = endX + 1 - cursorX;
      if (tailLen > 0.2) {
        collisionManager.addCenteredBox(
          cursorX + tailLen / 2,
          (wallHeight + 0.08) / 2,
          wallZ,
          tailLen,
          wallHeight + 0.08,
          0.5,
          'exterior',
          'Railway safety wall'
        );
      }
    }

    const pierCount = Math.round(length / 12);
    for (let i = 0; i <= pierCount; i++) {
      const pierX = startX + i * 12;
      pierTransform.position.set(pierX, (wallHeight + 0.08) / 2, wallZ);
      pierTransform.updateMatrix();
      wallPiers.setMatrixAt(pierIndex++, pierTransform.matrix);
    }
  }

  wallPiers.count = pierIndex;
  wallPiers.instanceMatrix.needsUpdate = true;
  wallPiers.castShadow = true;
  wallPiers.receiveShadow = true;
  group.add(wallPiers);

  // Build 4K Chandra Avenue Vehicle + Student Side-by-Side Underground Subway & S1 East Subway under the twin tracks
  _buildVehiclePedestrianSubway(group, collisionManager, vehicleSubway);
  _buildVehiclePedestrianSubway(group, collisionManager, s1Underpass);

  // Fill the broad green verge between the Anna Audi courts and railway wall.
  const vergeTreeSpots = [];
  const vergeTreeTypes = [
    { type: 'oak', barkKey: 'dark', foliageKey: 'lush' },
    { type: 'elm', barkKey: 'brown', foliageKey: 'rich' },
    { type: 'poplar', barkKey: 'birch', foliageKey: 'lime' },
    { type: 'willow', barkKey: 'dark', foliageKey: 'mid' },
    { type: 'conifer', barkKey: 'dark', foliageKey: 'conifer' },
  ];
  for (let i = 0; i < 15; i++) {
    const type = vergeTreeTypes[i % vergeTreeTypes.length];
    const southRowX = -108 + i * 15;
    if (Math.abs(southRowX + 64) >= 10.5) {
      vergeTreeSpots.push({
        x: southRowX,
        z: centerZ + wallOffset + 18,
        scale: 0.92 + (i % 4) * 0.11,
        ...type,
      });
    }

    const staggeredType = vergeTreeTypes[(i + 2) % vergeTreeTypes.length];
    vergeTreeSpots.push({
      x: -100 + i * 15,
      z: centerZ + wallOffset + 26,
      scale: 0.9 + ((i + 2) % 4) * 0.11,
      ...staggeredType,
    });
  }
  addInstancedForest(group, collisionManager, vergeTreeSpots, {
    addCollider: true,
    label: 'Railway Verge Tree',
  });

  return group;
}
