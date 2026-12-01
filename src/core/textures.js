import * as THREE from 'three';

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext('2d') };
}

function finalizeTexture(canvas, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createGrassTexture(repeat = 24) {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#4e8a3e';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const shade = Math.random() > 0.5 ? '#5a9b47' : '#437934';
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, 2 + Math.random() * 2, 2 + Math.random() * 2);
  }
  return finalizeTexture(canvas, repeat, repeat);
}

export function createBrickPaverTexture(repeatX = 10, repeatY = 10) {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#8b4c42';
  ctx.fillRect(0, 0, 256, 256);

  const rows = 8;
  const cols = 4;
  const h = 256 / rows;
  const w = 256 / cols;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : w / 2;
    for (let c = -1; c <= cols; c++) {
      const bx = c * w + offset;
      const by = r * h;
      const tone = 135 + Math.floor(Math.random() * 24);
      ctx.fillStyle = `rgb(${tone}, ${Math.floor(tone * 0.52)}, ${Math.floor(tone * 0.45)})`;
      ctx.fillRect(bx + 2, by + 2, w - 4, h - 4);
    }
  }
  return finalizeTexture(canvas, repeatX, repeatY);
}

export function createAsphaltTexture(repeatX = 4, repeatY = 12) {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#434952';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1800; i++) {
    const v = 58 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgb(${v}, ${v + 2}, ${v + 6})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  return finalizeTexture(canvas, repeatX, repeatY);
}

export function createGraniteTexture(repeatX = 2, repeatY = 2) {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#c8ccd0';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 2000; i++) {
    const v = 175 + Math.floor(Math.random() * 45);
    ctx.fillStyle = `rgb(${v}, ${v}, ${v + 2})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  // Subtle stone block seams
  ctx.strokeStyle = 'rgba(90, 95, 102, 0.35)';
  ctx.lineWidth = 2;
  for (let y = 0; y <= 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  return finalizeTexture(canvas, repeatX, repeatY);
}

export function createWoodTexture(repeatX = 1, repeatY = 1) {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#9c6839';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 42; i++) {
    const y = (i / 42) * 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(120, 74, 34, 0.25)' : 'rgba(182, 130, 78, 0.22)';
    ctx.fillRect(0, y, 256, 4);
  }
  return finalizeTexture(canvas, repeatX, repeatY);
}

export function createFloorTileTexture(repeatX = 8, repeatY = 8) {
  const { canvas, ctx } = makeCanvas(256, 256);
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
  return finalizeTexture(canvas, repeatX, repeatY);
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

  const lineList = Array.isArray(lines) ? lines : [lines];
  const lineHeight = height / (lineList.length + 1);
  lineList.forEach((line, idx) => {
    ctx.fillText(line, width / 2, lineHeight * (idx + 1));
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
