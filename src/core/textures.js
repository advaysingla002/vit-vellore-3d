import * as THREE from 'three';

const canvasCache = new Map();
const textureCache = new Map();

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getCachedCanvas(key, width, height, drawFn) {
  const fullKey = `${key}:${width}x${height}`;
  if (canvasCache.has(fullKey)) return canvasCache.get(fullKey);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.__cacheKey = fullKey;
  drawFn(canvas.getContext('2d'), width, height);
  canvasCache.set(fullKey, canvas);
  return canvas;
}

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext('2d') };
}

function finalizeTexture(canvas, repeatX = 1, repeatY = 1, isSRGB = true, texKind = '') {
  const cacheId = canvas.__cacheKey;
  const texKey = cacheId ? `${cacheId}|${repeatX}|${repeatY}|${isSRGB ? 1 : 0}|${texKind}` : null;
  if (texKey && textureCache.has(texKey)) {
    return textureCache.get(texKey);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (texKind) tex.userData.texKind = texKind;
  tex.needsUpdate = true;
  if (texKey) textureCache.set(texKey, tex);
  return tex;
}

/**
 * Converts any grayscale height canvas into a true RGB tangent-space Normal Map
 * using a seamless 3x3 Sobel filter so WebGL PBR shaders get crisp physical lighting.
 */
function buildNormalCanvasFromHeight(key, heightCanvas, strength = 2.4) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  return getCachedCanvas(`normal:${key}:${strength}`, w, h, (outCtx) => {
    const src = heightCanvas.getContext('2d').getImageData(0, 0, w, h).data;
    const outImg = outCtx.createImageData(w, h);
    const dst = outImg.data;

    const sample = (x, y) => {
      const wx = ((x % w) + w) % w;
      const wy = ((y % h) + h) % h;
      return src[(wy * w + wx) * 4] / 255;
    };

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const tl = sample(x - 1, y - 1);
        const t = sample(x, y - 1);
        const tr = sample(x + 1, y - 1);
        const l = sample(x - 1, y);
        const r = sample(x + 1, y);
        const bl = sample(x - 1, y + 1);
        const b = sample(x, y + 1);
        const br = sample(x + 1, y + 1);

        const dX = (tr + 2 * r + br) - (tl + 2 * l + bl);
        const dY = (bl + 2 * b + br) - (tl + 2 * t + tr);

        let nx = -dX * strength;
        let ny = -dY * strength;
        let nz = 1.0;
        const len = Math.hypot(nx, ny, nz) || 1;
        nx /= len;
        ny /= len;
        nz /= len;

        const idx = (y * w + x) * 4;
        dst[idx] = Math.round((nx * 0.5 + 0.5) * 255);
        dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
        dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
        dst[idx + 3] = 255;
      }
    }
    outCtx.putImageData(outImg, 0, 0);
  });
}

function getGrassHeightCanvas() {
  const size = 512;
  return getCachedCanvas('grassHeight', size, size, (ctx) => {
    const rand = mulberry32(2048);
    ctx.fillStyle = '#5a5a5a';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 16000; i++) {
      const v = 70 + Math.floor(rand() * 175);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      const x = rand() * size;
      const y = rand() * size;
      ctx.fillRect(x, y, 2, 3 + rand() * 4);
    }
  });
}

function getDirtHeightCanvas() {
  return getCachedCanvas('dirtHeight', 512, 512, (ctx) => {
    const rand = mulberry32(7732);
    ctx.fillStyle = '#707070';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 12000; i++) {
      const v = 35 + Math.floor(rand() * 210);
      const s = 1 + rand() * 3.5;
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rand() * 512, rand() * 512, s, s);
    }
  });
}

function getAsphaltHeightCanvas() {
  return getCachedCanvas('asphaltHeight', 512, 512, (ctx) => {
    const rand = mulberry32(9091);
    ctx.fillStyle = '#6c6c6c';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 18000; i++) {
      const v = 30 + Math.floor(rand() * 210);
      const s = 1 + rand() * 2;
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rand() * 512, rand() * 512, s, s);
    }
  });
}

function getBrickHeightCanvas() {
  return getCachedCanvas('brickHeight', 512, 512, (ctx) => {
    const rand = mulberry32(5513);
    ctx.fillStyle = '#202020';
    ctx.fillRect(0, 0, 512, 512);
    const rows = 16;
    const cols = 8;
    const h = 512 / rows;
    const w = 512 / cols;
    for (let r = 0; r < rows; r++) {
      const offset = r % 2 === 0 ? 0 : w / 2;
      for (let c = -1; c <= cols; c++) {
        const bx = c * w + offset;
        const by = r * h;
        const v = 185 + Math.floor(rand() * 50);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(bx + 2, by + 2, w - 4, h - 4);
      }
    }
  });
}

function getPlasterHeightCanvas() {
  return getCachedCanvas('plasterHeight', 256, 256, (ctx) => {
    const rand = mulberry32(404);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 7000; i++) {
      const v = 96 + Math.floor(rand() * 64);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rand() * 256, rand() * 256, 2, 2);
    }
    ctx.strokeStyle = 'rgb(70,70,70)';
    ctx.lineWidth = 2;
    for (let y = 0; y <= 256; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
  });
}

function getBarkHeightCanvas() {
  return getCachedCanvas('barkHeight', 256, 256, (ctx) => {
    const rand = mulberry32(617);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 3) {
      const v = 70 + Math.floor(rand() * 115);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, 0, 2 + rand() * 2, 256);
    }
    for (let i = 0; i < 1200; i++) {
      const v = 25 + Math.floor(rand() * 210);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rand() * 256, rand() * 256, 2 + rand() * 2, 16 + rand() * 38);
    }
  });
}

function getFabricHeightCanvas() {
  return getCachedCanvas('fabricHeight', 128, 128, (ctx) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 2) {
      for (let x = 0; x < 128; x += 2) {
        const checker = ((x + y) >> 1) & 1;
        ctx.fillStyle = checker ? '#a0a0a0' : '#606060';
        ctx.fillRect(x, y, 2, 2);
      }
    }
  });
}

/**
 * Generates a high-detail woven red tartan plaid flannel texture.
 */
export function createPlaidShirtTexture(baseHex = '#9e1f2c', stripeA = '#141c28', stripeB = '#e2e8f0') {
  const canvas = getCachedCanvas(`plaid:${baseHex}:${stripeA}:${stripeB}`, 256, 256, (ctx) => {
    const rand = mulberry32(4109);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 256; i += 48) {
      ctx.fillStyle = stripeA;
      ctx.globalAlpha = 0.44;
      ctx.fillRect(i, 0, 18, 256);
      ctx.fillRect(0, i, 256, 18);

      ctx.fillStyle = stripeB;
      ctx.globalAlpha = 0.28;
      ctx.fillRect(i + 24, 0, 3, 256);
      ctx.fillRect(0, i + 24, 256, 3);
    }

    for (let y = 0; y < 256; y += 2) {
      ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';
      ctx.globalAlpha = 1;
      ctx.fillRect(0, y, 256, 1);
    }
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(rand() * 256, rand() * 256, 2, 2);
    }
  });
  return finalizeTexture(canvas, 1, 1, true);
}

export function createFabricBumpTexture(repeatX = 4, repeatY = 4) {
  return finalizeTexture(getFabricHeightCanvas(), repeatX, repeatY, false);
}

export function createFabricNormalTexture(repeatX = 4, repeatY = 4) {
  const norm = buildNormalCanvasFromHeight('fabric', getFabricHeightCanvas(), 1.2);
  return finalizeTexture(norm, repeatX, repeatY, false);
}

/**
 * Generates realistic diagonal-twill blue denim with subtle natural wash grain.
 */
export function createDenimTexture(baseHex = '#234b78') {
  const canvas = getCachedCanvas(`denim:${baseHex}`, 256, 256, (ctx) => {
    const rand = mulberry32(991);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5500; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(180,210,245,0.09)' : 'rgba(12,24,46,0.14)';
      ctx.fillRect(rand() * 256, rand() * 256, 2, 3);
    }
  });
  return finalizeTexture(canvas, 2, 2, true);
}

export function createMarbleFloorTexture(repeatX = 6, repeatY = 6) {
  const canvas = getCachedCanvas('marble', 512, 512, (ctx) => {
    const rand = mulberry32(314);
    ctx.fillStyle = '#f5f1ea';
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(215,205,190,0.14)' : 'rgba(255,255,255,0.18)';
      ctx.fillRect(rand() * 512, rand() * 512, 10 + rand() * 22, 6 + rand() * 14);
    }

    ctx.strokeStyle = 'rgba(160, 148, 134, 0.28)';
    ctx.lineWidth = 2.4;
    for (let v = 0; v < 12; v++) {
      ctx.beginPath();
      let vx = (v * 53) % 512;
      ctx.moveTo(vx, 0);
      for (let s = 1; s <= 6; s++) {
        vx += Math.sin(v * 3.1 + s * 1.4) * 34;
        ctx.lineTo(vx, (s / 6) * 512);
      }
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(185, 176, 162, 0.55)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 512; i += 128) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
  });
  return finalizeTexture(canvas, repeatX, repeatY, true);
}

export function createGrassTexture(repeatX = 24, repeatY = repeatX) {
  const size = 512;
  const canvas = getCachedCanvas('grassAlbedo', size, size, (ctx) => {
    const rand = mulberry32(1024);
    ctx.fillStyle = '#344b28';
    ctx.fillRect(0, 0, size, size);

    for (let p = 0; p < 120; p++) {
      const px = rand() * size;
      const py = rand() * size;
      const r = 10 + rand() * 44;
      const grad = ctx.createRadialGradient(px, py, 2, px, py, r);
      const type = rand();
      const color = type < 0.24
        ? 'rgba(91, 112, 54, 0.3)'
        : type < 0.58
          ? 'rgba(42, 75, 35, 0.32)'
          : 'rgba(76, 105, 45, 0.24)';
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'rgba(52, 75, 40, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const bladeCols = ['#617c3d', '#56753a', '#456932', '#75864a', '#536c35'];
    for (let i = 0; i < 14000; i++) {
      ctx.fillStyle = bladeCols[Math.floor(rand() * bladeCols.length)];
      ctx.fillRect(rand() * size, rand() * size, 1 + rand() * 1.5, 2 + rand() * 4);
    }
  });
  const texture = finalizeTexture(canvas, repeatX, repeatY, true);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 4;
  return texture;
}

export function createGrassBumpTexture(repeatX = 24, repeatY = repeatX) {
  const texture = finalizeTexture(getGrassHeightCanvas(), repeatX, repeatY, false);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 4;
  return texture;
}

export function createGrassNormalTexture(repeatX = 24, repeatY = repeatX) {
  const norm = buildNormalCanvasFromHeight('grass', getGrassHeightCanvas(), 2.2);
  const texture = finalizeTexture(norm, repeatX, repeatY, false);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 4;
  return texture;
}

export function createDirtGritTexture(repeatX = 6, repeatY = 6) {
  const canvas = getCachedCanvas('dirtAlbedo', 512, 512, (ctx) => {
    const rand = mulberry32(7731);
    ctx.fillStyle = '#75563c';
    ctx.fillRect(0, 0, 512, 512);

    for (let p = 0; p < 70; p++) {
      const px = rand() * 512;
      const py = rand() * 512;
      const r = 16 + rand() * 44;
      const grad = ctx.createRadialGradient(px, py, 2, px, py, r);
      grad.addColorStop(0, rand() > 0.5 ? 'rgba(92, 65, 42, 0.36)' : 'rgba(144, 110, 74, 0.30)');
      grad.addColorStop(1, 'rgba(117, 86, 60, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const stones = ['#987b5d', '#5c422e', '#b0977b', '#473425', '#c2ac93'];
    for (let i = 0; i < 12000; i++) {
      const s = 1 + rand() * 3.2;
      ctx.fillStyle = stones[Math.floor(rand() * stones.length)];
      ctx.fillRect(rand() * 512, rand() * 512, s, s * (0.7 + rand() * 0.6));
    }
  });
  return finalizeTexture(canvas, repeatX, repeatY, true);
}

export function createDirtGritBumpTexture(repeatX = 6, repeatY = 6) {
  return finalizeTexture(getDirtHeightCanvas(), repeatX, repeatY, false);
}

export function createDirtGritNormalTexture(repeatX = 6, repeatY = 6) {
  const norm = buildNormalCanvasFromHeight('dirt', getDirtHeightCanvas(), 2.8);
  return finalizeTexture(norm, repeatX, repeatY, false);
}

export function createBrickPaverTexture(repeatX = 10, repeatY = 10) {
  const canvas = getCachedCanvas('brickPaver', 512, 512, (ctx) => {
    const rand = mulberry32(5512);
    ctx.fillStyle = '#4e342f';
    ctx.fillRect(0, 0, 512, 512);

    const rows = 16;
    const cols = 8;
    const h = 512 / rows;
    const w = 512 / cols;

    for (let r = 0; r < rows; r++) {
      const offset = r % 2 === 0 ? 0 : w / 2;
      for (let c = -1; c <= cols; c++) {
        const bx = c * w + offset;
        const by = r * h;
        const tone = 128 + Math.floor(rand() * 36);
        ctx.fillStyle = `rgb(${tone}, ${Math.floor(tone * 0.52)}, ${Math.floor(tone * 0.44)})`;
        ctx.fillRect(bx + 2, by + 2, w - 4, h - 4);
      }
    }

    for (let i = 0; i < 3600; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(210,185,165,0.12)' : 'rgba(25,18,16,0.16)';
      ctx.fillRect(rand() * 512, rand() * 512, 2, 2);
    }
  });
  return finalizeTexture(canvas, repeatX, repeatY, true, 'brick');
}

export function createBrickNormalTexture(repeatX = 10, repeatY = 10) {
  const norm = buildNormalCanvasFromHeight('brick', getBrickHeightCanvas(), 3.2);
  return finalizeTexture(norm, repeatX, repeatY, false);
}

export function createRoadLaneTexture(repeatY = 4) {
  const canvas = getCachedCanvas('roadLane1k', 1024, 1024, (ctx) => {
    const size = 1024;
    const scale = size / 512;
    const rand = mulberry32(8080);
    ctx.fillStyle = '#23262c';
    ctx.fillRect(0, 0, size, size);

    // Dusty curb transition shoulders
    const leftGrad = ctx.createLinearGradient(0, 0, 34 * scale, 0);
    leftGrad.addColorStop(0, '#5a554c');
    leftGrad.addColorStop(1, 'rgba(35, 38, 44, 0)');
    ctx.fillStyle = leftGrad;
    ctx.fillRect(0, 0, 34 * scale, size);

    const rightGrad = ctx.createLinearGradient(478 * scale, 0, size, 0);
    rightGrad.addColorStop(0, 'rgba(35, 38, 44, 0)');
    rightGrad.addColorStop(1, '#5a554c');
    ctx.fillStyle = rightGrad;
    ctx.fillRect(478 * scale, 0, 34 * scale, size);

    // Dual worn tire tracks
    for (const tx of [125, 195, 315, 385]) {
      const sx = tx * scale;
      const tr = ctx.createLinearGradient(sx - 26 * scale, 0, sx + 26 * scale, 0);
      tr.addColorStop(0, 'rgba(16, 18, 22, 0)');
      tr.addColorStop(0.5, 'rgba(12, 14, 18, 0.42)');
      tr.addColorStop(1, 'rgba(16, 18, 22, 0)');
      ctx.fillStyle = tr;
      ctx.fillRect(sx - 26 * scale, 0, 52 * scale, size);
    }

    // Fine aggregate stone speckles
    for (let i = 0; i < 6000; i++) {
      const v = 22 + Math.floor(rand() * 44);
      ctx.fillStyle = `rgb(${v}, ${v + 1}, ${v + 4})`;
      ctx.fillRect(rand() * size, rand() * size, scale * (1.2 + rand() * 1.2), scale * (1.2 + rand() * 1.2));
    }

    // Subtle hairline tar repair cracks
    ctx.strokeStyle = 'rgba(12, 14, 16, 0.55)';
    ctx.lineWidth = 1.5 * scale;
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      let cx = (70 + rand() * 370) * scale;
      let cy = rand() * size;
      ctx.moveTo(cx, cy);
      for (let s = 0; s < 5; s++) {
        cx += (rand() - 0.5) * 32 * scale;
        cy += (18 + rand() * 22) * scale;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }

    // Concrete gutter border edges
    ctx.fillStyle = '#60656d';
    ctx.fillRect(0, 0, 12 * scale, size);
    ctx.fillRect(500 * scale, 0, 12 * scale, size);

    // Thermoplastic white edge and center lane striping
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(26 * scale, 0, 12 * scale, size);
    ctx.fillRect(474 * scale, 0, 12 * scale, size);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(247 * scale, 36 * scale, 18 * scale, 168 * scale);
    ctx.fillRect(247 * scale, 292 * scale, 18 * scale, 168 * scale);

    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = 'rgba(34, 37, 42, 0.34)';
      const rx = rand() < 0.33
        ? (26 + rand() * 12) * scale
        : rand() < 0.66
          ? (474 + rand() * 12) * scale
          : (247 + rand() * 18) * scale;
      ctx.fillRect(rx, rand() * size, 2 * scale, 3 * scale);
    }
  });
  return finalizeTexture(canvas, 1, repeatY, true, 'asphalt');
}

export function createAsphaltTexture(repeatX = 4, repeatY = 12) {
  const canvas = getCachedCanvas('asphalt', 512, 512, (ctx) => {
    const rand = mulberry32(9090);
    ctx.fillStyle = '#32373f';
    ctx.fillRect(0, 0, 512, 512);

    for (let p = 0; p < 50; p++) {
      const px = rand() * 512;
      const py = rand() * 512;
      const r = 18 + rand() * 44;
      const g = ctx.createRadialGradient(px, py, 2, px, py, r);
      g.addColorStop(0, rand() > 0.5 ? 'rgba(72,78,88,0.24)' : 'rgba(24,26,30,0.28)');
      g.addColorStop(1, 'rgba(50,55,63,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = 0; i < 10000; i++) {
      const v = 35 + Math.floor(rand() * 44);
      ctx.fillStyle = `rgb(${v}, ${v + 1}, ${v + 4})`;
      ctx.fillRect(rand() * 512, rand() * 512, 1.5 + rand() * 1.5, 1.5 + rand() * 1.5);
    }
  });
  return finalizeTexture(canvas, repeatX, repeatY, true, 'asphalt');
}

export function createAsphaltBumpTexture(repeatX = 1, repeatY = 4) {
  return finalizeTexture(getAsphaltHeightCanvas(), repeatX, repeatY, false);
}

export function createAsphaltNormalTexture(repeatX = 1, repeatY = 4) {
  const norm = buildNormalCanvasFromHeight('asphalt', getAsphaltHeightCanvas(), 2.1);
  return finalizeTexture(norm, repeatX, repeatY, false);
}

export function createAsphaltRoughnessTexture(repeatX = 1, repeatY = 4) {
  const canvas = getCachedCanvas('asphaltRough', 256, 256, (ctx) => {
    const rand = mulberry32(9092);
    ctx.fillStyle = '#dfdfdf';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#929292';
    ctx.fillRect(54, 0, 24, 256);
    ctx.fillRect(178, 0, 24, 256);
    for (let i = 0; i < 5000; i++) {
      const v = 135 + Math.floor(rand() * 115);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rand() * 256, rand() * 256, 2, 2);
    }
  });
  return finalizeTexture(canvas, repeatX, repeatY, false);
}

export function createPlasterBumpTexture(repeatX = 4, repeatY = 4) {
  return finalizeTexture(getPlasterHeightCanvas(), repeatX, repeatY, false);
}

export function createPlasterNormalTexture(repeatX = 4, repeatY = 4) {
  const norm = buildNormalCanvasFromHeight('plaster', getPlasterHeightCanvas(), 1.4);
  return finalizeTexture(norm, repeatX, repeatY, false);
}

export function createWindowGlassTexture(tintHex = '#102438') {
  const canvas = getCachedCanvas(`glassWin:${tintHex}`, 256, 256, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#365878');
    grad.addColorStop(0.45, tintHex);
    grad.addColorStop(0.88, '#0b1826');
    grad.addColorStop(1, '#1d364d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = 'rgba(255, 240, 210, 0.08)';
    for (let y = 14; y < 140; y += 16) {
      ctx.fillRect(10, y, 236, 4);
    }

    const shine = ctx.createLinearGradient(0, 0, 256, 256);
    shine.addColorStop(0, 'rgba(186, 230, 253, 0.28)');
    shine.addColorStop(0.45, 'rgba(186, 230, 253, 0.04)');
    shine.addColorStop(1, 'rgba(186, 230, 253, 0.16)');
    ctx.fillStyle = shine;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 246, 246);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(128, 0);
    ctx.lineTo(128, 256);
    ctx.stroke();
  });
  return finalizeTexture(canvas, 1, 1, true);
}

export function createBarkTexture(baseHex = '#573d28') {
  const canvas = getCachedCanvas(`bark:${baseHex}`, 512, 512, (ctx) => {
    const rand = mulberry32(616);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 4) {
      ctx.fillStyle = rand() > 0.55 ? 'rgba(255,235,210,0.12)' : 'rgba(20,12,6,0.28)';
      ctx.fillRect(x, 0, 2 + rand() * 3, 512);
    }
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(18,10,5,0.36)' : 'rgba(130,105,80,0.18)';
      ctx.fillRect(rand() * 512, rand() * 512, 2, 16 + rand() * 44);
    }
  });
  return finalizeTexture(canvas, 2, 3, true);
}

export function createBarkBumpTexture() {
  return finalizeTexture(getBarkHeightCanvas(), 2, 3, false);
}

export function createBarkNormalTexture() {
  const norm = buildNormalCanvasFromHeight('bark', getBarkHeightCanvas(), 3.0);
  return finalizeTexture(norm, 2, 3, false);
}

/**
 * Generates an alpha-cutout 512x512 botanical branchlet + serrated green leaf cluster sprite
 * so tree canopies show authentic individual leaves & sunlit air gaps rather than spheres.
 */
export function createBotanicalLeafClusterTexture(tintHex = '#3a8430', style = 'broadleaf') {
  const canvas = getCachedCanvas(`leafSprite:${style}:${tintHex}`, 1024, 1024, (ctx) => {
    ctx.save();
    ctx.scale(2, 2);
    const rand = mulberry32(style === 'conifer' ? 7891 : 4451);
    ctx.clearRect(0, 0, 512, 512);

    // Slender woody twigs radiating inside the spray
    ctx.strokeStyle = '#4e3522';
    ctx.lineCap = 'round';
    const stems = style === 'conifer' ? 10 : 8;
    for (let s = 0; s < stems; s++) {
      const a = (s / stems) * Math.PI * 2 + rand() * 0.35;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(256, 256);
      const ex = 256 + Math.cos(a) * (140 + rand() * 45);
      const ey = 256 + Math.sin(a) * (140 + rand() * 45);
      ctx.quadraticCurveTo(256 + Math.cos(a + 0.25) * 80, 256 + Math.sin(a + 0.25) * 80, ex, ey);
      ctx.stroke();
    }

    const baseCol = new THREE.Color(tintHex);
    const lightCol = baseCol.clone().lerp(new THREE.Color(0x98cf4e), 0.42);
    const darkCol = baseCol.clone().lerp(new THREE.Color(0x133516), 0.42);

    const leafCount = style === 'conifer' ? 190 : 125;
    for (let i = 0; i < leafCount; i++) {
      const ang = rand() * Math.PI * 2;
      const rad = Math.pow(rand(), 0.58) * 212;
      const cx = 256 + Math.cos(ang) * rad;
      const cy = 256 + Math.sin(ang) * rad;
      const leafAngle = ang + (rand() - 0.5) * 1.1;

      const t = rand();
      const c = t > 0.65 ? lightCol : t < 0.3 ? darkCol : baseCol;
      ctx.fillStyle = `#${c.getHexString()}`;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(leafAngle);

      if (style === 'conifer') {
        // Fine tufted needle cluster
        for (let n = -2; n <= 2; n++) {
          ctx.beginPath();
          ctx.ellipse(14, n * 4, 24, 3.2, n * 0.14, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Pointed oval botanical leaf with crisp midrib vein
        const lw = 28 + rand() * 18;
        const lh = 13 + rand() * 8;
        ctx.beginPath();
        ctx.moveTo(-lw * 0.5, 0);
        ctx.quadraticCurveTo(0, -lh, lw * 0.65, 0);
        ctx.quadraticCurveTo(0, lh, -lw * 0.5, 0);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255,255,220,0.22)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-lw * 0.42, 0);
        ctx.lineTo(lw * 0.5, 0);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 16;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates an alpha-cutout 256x512 serrated feather palm frond texture with spine and leaflets.
 */
export function createPalmFrondTexture() {
  const canvas = getCachedCanvas('palmFrondSprite', 256, 512, (ctx) => {
    const rand = mulberry32(911);
    ctx.clearRect(0, 0, 256, 512);

    // Central woody rachis spine running bottom (base) -> top (tip)
    ctx.strokeStyle = '#6c7a36';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(128, 505);
    ctx.lineTo(128, 20);
    ctx.stroke();

    for (let y = 30; y < 485; y += 14) {
      const f = (y - 20) / 465; // 0 near tip, 1 near base
      const span = Math.sin(f * Math.PI * 0.92) * 108 + 18;
      for (const side of [-1, 1]) {
        const shade = rand() > 0.5 ? '#357c2c' : '#4a9836';
        ctx.fillStyle = shade;
        ctx.beginPath();
        ctx.moveTo(128, y);
        ctx.quadraticCurveTo(
          128 + side * span * 0.55,
          y - 20,
          128 + side * span,
          y - 34 + rand() * 8
        );
        ctx.quadraticCurveTo(128 + side * span * 0.45, y - 6, 128, y + 6);
        ctx.fill();
      }
    }
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 16;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a soft ambient occlusion contact shadow disc texture for grounding props,
 * trees, vehicles, benches, and characters cleanly onto terrain.
 */
export function createContactShadowTexture() {
  const canvas = getCachedCanvas('contactShadow', 128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(0, 0, 0, 0.52)');
    g.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates tiled water surface normal map for rippling planar Water shader reflections.
 */
export function createWaterNormalTexture() {
  const heightCanvas = getCachedCanvas('waterHeight', 512, 512, (ctx) => {
    const img = ctx.createImageData(512, 512);
    const d = img.data;
    for (let y = 0; y < 512; y++) {
      for (let x = 0; x < 512; x++) {
        const u = (x / 512) * Math.PI * 2;
        const v = (y / 512) * Math.PI * 2;
        const h1 = Math.sin(u * 4 + v * 3) * 0.35 + Math.cos(u * 7 - v * 5) * 0.25;
        const h2 = Math.sin(u * 13 + v * 11) * 0.2 + Math.cos(u * 19 - v * 17) * 0.2;
        const val = Math.max(0, Math.min(255, Math.round(((h1 + h2) * 0.5 + 0.5) * 255)));
        const idx = (y * 512 + x) * 4;
        d[idx] = val;
        d[idx + 1] = val;
        d[idx + 2] = val;
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  });
  const norm = buildNormalCanvasFromHeight('water', heightCanvas, 2.2);
  return finalizeTexture(norm, 1, 1, false);
}

export function createLeafCanopyTexture(baseHex = '#377c2e') {
  const canvas = getCachedCanvas(`leaf:${baseHex}`, 256, 256, (ctx) => {
    const rand = mulberry32(333);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2400; i++) {
      const tone = rand();
      ctx.fillStyle =
        tone > 0.68
          ? 'rgba(154, 218, 86, 0.36)'
          : tone > 0.32
            ? 'rgba(40, 102, 36, 0.38)'
            : 'rgba(16, 48, 18, 0.42)';
      ctx.beginPath();
      ctx.ellipse(rand() * 256, rand() * 256, 5 + rand() * 6, 3 + rand() * 3, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  return finalizeTexture(canvas, 3, 3, true);
}

export function createLeafBumpTexture() {
  const canvas = getCachedCanvas('leafBump', 256, 256, (ctx) => {
    const rand = mulberry32(334);
    ctx.fillStyle = '#707070';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2200; i++) {
      const v = 45 + Math.floor(rand() * 200);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.beginPath();
      ctx.ellipse(rand() * 256, rand() * 256, 3 + rand() * 4, 2 + rand() * 3, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  return finalizeTexture(canvas, 3, 3, false);
}

export function createGraniteTexture(repeatX = 2, repeatY = 2) {
  const canvas = getCachedCanvas('granite', 256, 256, (ctx) => {
    const rand = mulberry32(121);
    ctx.fillStyle = '#c8ccd0';
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 2200; i++) {
      const v = 165 + Math.floor(rand() * 55);
      ctx.fillStyle = `rgb(${v}, ${v}, ${v + 2})`;
      ctx.fillRect(rand() * 256, rand() * 256, 2, 2);
    }
    ctx.strokeStyle = 'rgba(90, 95, 102, 0.35)';
    ctx.lineWidth = 2;
    for (let y = 0; y <= 256; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
  });
  return finalizeTexture(canvas, repeatX, repeatY, true);
}

export function createWoodTexture(repeatX = 1, repeatY = 1) {
  const canvas = getCachedCanvas('wood', 256, 256, (ctx) => {
    const rand = mulberry32(252);
    ctx.fillStyle = '#9c6839';
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 48; i++) {
      const y = (i / 48) * 256;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(115, 68, 30, 0.28)' : 'rgba(186, 134, 80, 0.24)';
      ctx.fillRect(0, y, 256, 4);
    }
    for (let i = 0; i < 320; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(85,48,18,0.16)' : 'rgba(205,155,98,0.14)';
      ctx.fillRect(rand() * 256, rand() * 256, 14 + rand() * 26, 2);
    }
  });
  return finalizeTexture(canvas, repeatX, repeatY, true);
}

export function createFloorTileTexture(repeatX = 8, repeatY = 8) {
  const canvas = getCachedCanvas('floorTile', 256, 256, (ctx) => {
    ctx.fillStyle = '#d7d4cc';
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = '#b4b0a6';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
  });
  return finalizeTexture(canvas, repeatX, repeatY, true);
}

/**
 * Generates a crisp signboard texture for buildings, gates, and blackboards.
 */
export function createSignTexture(
  lines,
  {
    width = 512,
    height = 128,
    bgColor = '#e6d7be',
    textColor = '#1e242b',
    font = 'bold 42px Georgia, serif',
    borderColor = null,
  } = {}
) {
  const lineList = Array.isArray(lines) ? lines : [lines];
  const signKey = `sign:${lineList.join('\n')}|${width}x${height}|${bgColor}|${textColor}|${font}|${borderColor || ''}`;
  if (textureCache.has(signKey)) return textureCache.get(signKey);

  const { canvas, ctx } = makeCanvas(width, height);
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  if (borderColor) {
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, width - 8, height - 8);
  }

  ctx.fillStyle = textColor;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const lineHeight = height / (lineList.length + 1);
  lineList.forEach((line, idx) => {
    ctx.fillText(line, width / 2, lineHeight * (idx + 1));
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 2;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  textureCache.set(signKey, tex);
  return tex;
}
