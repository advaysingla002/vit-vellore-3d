import * as THREE from 'three';

const _cache = new Map();

function cachedCanvasTex(key, width, height, drawFn, repeatX = 1, repeatY = 1) {
  if (_cache.has(key)) return _cache.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  _cache.set(key, tex);
  return tex;
}

export function createBasketballCourtTexture(isIndoor = true) {
  return cachedCanvasTex(`bball:${isIndoor}`, 1024, 512, (ctx, w, h) => {
    if (isIndoor) {
      // Varnished maple hardwood planks
      ctx.fillStyle = '#cf995c';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 10) {
        ctx.fillStyle = y % 20 === 0 ? 'rgba(130,75,28,0.12)' : 'rgba(255,232,190,0.08)';
        ctx.fillRect(0, y, w, 9);
      }
      ctx.fillStyle = '#1e3a5f';
      ctx.fillRect(0, 0, w, 24);
      ctx.fillRect(0, h - 24, w, 24);
      ctx.fillRect(0, 0, 26, h);
      ctx.fillRect(w - 26, 0, 26, h);
    } else {
      ctx.fillStyle = '#2d4b6e';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#253952';
      ctx.fillRect(0, 0, w, 22);
      ctx.fillRect(0, h - 22, w, 22);
    }

    const padX = 36;
    const padY = 30;
    const cw = w - padX * 2;
    const ch = h - padY * 2;

    // Painted Keys (Left & Right)
    ctx.fillStyle = isIndoor ? '#9e2a2b' : '#b45309';
    ctx.fillRect(padX, h / 2 - 68, 175, 136);
    ctx.fillRect(w - padX - 175, h / 2 - 68, 175, 136);

    // Crisp White FIBA/NCAA Lines
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 6;
    ctx.strokeRect(padX, padY, cw, ch);

    // Half-court line & Center Circle
    ctx.beginPath();
    ctx.moveTo(w / 2, padY);
    ctx.lineTo(w / 2, h - padY);
    ctx.stroke();

    ctx.fillStyle = isIndoor ? '#1e3a5f' : '#1d4ed8';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // VIT Center Branding
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('VIT', w / 2, h / 2);

    // Left & Right Key Boxes, Free-Throw Circles & 3-Point Arcs
    ctx.strokeRect(padX, h / 2 - 68, 175, 136);
    ctx.strokeRect(w - padX - 175, h / 2 - 68, 175, 136);

    ctx.beginPath();
    ctx.arc(padX + 175, h / 2, 68, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w - padX - 175, h / 2, 68, Math.PI / 2, -Math.PI / 2);
    ctx.stroke();

    // 3-Point Arcs
    ctx.beginPath();
    ctx.arc(padX + 45, h / 2, 195, -Math.PI * 0.44, Math.PI * 0.44);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w - padX - 45, h / 2, 195, Math.PI * 0.56, Math.PI * 1.44);
    ctx.stroke();
  });
}

export function createBadmintonCourtTexture() {
  return cachedCanvasTex('badm:std', 512, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#0e5a3b';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(28, 36, w - 56, h - 72);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    const mx = 42;
    const my = 48;
    const cw = w - mx * 2;
    const ch = h - my * 2;

    // Outer doubles boundary
    ctx.strokeRect(mx, my, cw, ch);
    // Singles inner sidelines
    ctx.beginPath();
    ctx.moveTo(mx + 34, my);
    ctx.lineTo(mx + 34, h - my);
    ctx.moveTo(w - mx - 34, my);
    ctx.lineTo(w - mx - 34, h - my);
    // Doubles long service back lines
    ctx.moveTo(mx, my + 54);
    ctx.lineTo(w - mx, my + 54);
    ctx.moveTo(mx, h - my - 54);
    ctx.lineTo(w - mx, h - my - 54);
    // Short service lines
    ctx.moveTo(mx, h / 2 - 140);
    ctx.lineTo(w - mx, h / 2 - 140);
    ctx.moveTo(mx, h / 2 + 140);
    ctx.lineTo(w - mx, h / 2 + 140);
    // Net line
    ctx.moveTo(mx, h / 2);
    ctx.lineTo(w - mx, h / 2);
    // Center service split lines
    ctx.moveTo(w / 2, my);
    ctx.lineTo(w / 2, h / 2 - 140);
    ctx.moveTo(w / 2, h / 2 + 140);
    ctx.lineTo(w / 2, h - my);
    ctx.stroke();
  });
}

export function createVolleyballCourtTexture(isIndoor = true) {
  return cachedCanvasTex(`vball:${isIndoor}`, 1024, 512, (ctx, w, h) => {
    ctx.fillStyle = isIndoor ? '#1e6b52' : '#9a5b32';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = isIndoor ? '#d9773b' : '#c2834c';
    ctx.fillRect(48, 38, w - 96, h - 76);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.strokeRect(48, 38, w - 96, h - 76);
    // Center line & 3m attack lines
    ctx.beginPath();
    ctx.moveTo(w / 2, 38);
    ctx.lineTo(w / 2, h - 38);
    ctx.moveTo(w / 2 - 155, 38);
    ctx.lineTo(w / 2 - 155, h - 38);
    ctx.moveTo(w / 2 + 155, 38);
    ctx.lineTo(w / 2 + 155, h - 38);
    ctx.stroke();
  });
}

export function createTennisCourtTexture() {
  return cachedCanvasTex('tennis:std', 1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#146b3e';
    ctx.fillRect(0, 0, w, h);
    const mx = 74;
    const my = 54;
    const cw = w - mx * 2;
    const ch = h - my * 2;
    ctx.fillStyle = '#075985';
    ctx.fillRect(mx, my, cw, ch);

    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 6;
    ctx.strokeRect(mx, my, cw, ch);
    // Singles sidelines
    ctx.beginPath();
    ctx.moveTo(mx, my + 48);
    ctx.lineTo(w - mx, my + 48);
    ctx.moveTo(mx, h - my - 48);
    ctx.lineTo(w - mx, h - my - 48);
    // Net line
    ctx.moveTo(w / 2, my - 12);
    ctx.lineTo(w / 2, h - my + 12);
    // Service lines & center service tee
    const srvOff = cw * 0.27;
    ctx.moveTo(w / 2 - srvOff, my + 48);
    ctx.lineTo(w / 2 - srvOff, h - my - 48);
    ctx.moveTo(w / 2 + srvOff, my + 48);
    ctx.lineTo(w / 2 + srvOff, h - my - 48);
    ctx.moveTo(w / 2 - srvOff, h / 2);
    ctx.lineTo(w / 2 + srvOff, h / 2);
    ctx.stroke();
  });
}

export function createFootballPitchTexture() {
  return cachedCanvasTex('pitch:fifa', 1024, 1024, (ctx, w, h) => {
    // Alternating lush stadium mowed grass bands
    const bands = 14;
    const bw = w / bands;
    for (let i = 0; i < bands; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#2f7a2d' : '#3a8f34';
      ctx.fillRect(i * bw, 0, bw + 1, h);
    }

    const mx = 46;
    const my = 62;
    const pw = w - mx * 2;
    const ph = h - my * 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 7;
    ctx.strokeRect(mx, my, pw, ph);

    // Halfway line + Center circle + spot
    ctx.beginPath();
    ctx.moveTo(w / 2, my);
    ctx.lineTo(w / 2, h - my);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 102, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 9, 0, Math.PI * 2);
    ctx.fill();

    // Left & Right Penalty Boxes + 6-Yard Goal Areas + Penalty Arcs
    const penW = 164;
    const penH = 420;
    const goalW = 58;
    const goalH = 195;

    ctx.strokeRect(mx, h / 2 - penH / 2, penW, penH);
    ctx.strokeRect(w - mx - penW, h / 2 - penH / 2, penW, penH);
    ctx.strokeRect(mx, h / 2 - goalH / 2, goalW, goalH);
    ctx.strokeRect(w - mx - goalW, h / 2 - goalH / 2, goalW, goalH);

    ctx.beginPath();
    ctx.arc(mx + 114, h / 2, 86, -Math.PI * 0.34, Math.PI * 0.34);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w - mx - 114, h / 2, 86, Math.PI * 0.66, Math.PI * 1.34);
    ctx.stroke();

    // Corner arcs
    [[mx, my, 0, Math.PI * 0.5], [w - mx, my, Math.PI * 0.5, Math.PI], [w - mx, h - my, Math.PI, Math.PI * 1.5], [mx, h - my, -Math.PI * 0.5, 0]].forEach(
      ([cx, cy, a0, a1]) => {
        ctx.beginPath();
        ctx.arc(cx, cy, 22, a0, a1);
        ctx.stroke();
      }
    );
  });
}

export function createCricketOutfieldTexture() {
  return cachedCanvasTex('cricket:oval', 1024, 1024, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = '#2c762a';
    ctx.fillRect(0, 0, w, h);

    // Radial mowed rings
    for (let r = 490; r > 30; r -= 52) {
      ctx.fillStyle = Math.round(r / 52) % 2 === 0 ? '#378932' : '#2f7a2c';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 30-Yard Inner Fielding Oval
    ctx.strokeStyle = 'rgba(255,255,255,0.86)';
    ctx.lineWidth = 5;
    ctx.setLineDash([14, 12]);
    ctx.beginPath();
    ctx.ellipse(cx, cy, 240, 265, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 22-Yard Rolled Clay Pitch in center
    ctx.fillStyle = '#ccb082';
    ctx.fillRect(cx - 24, cy - 132, 48, 264);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(cx - 22, cy - 122, 44, 244);
    // Creases
    [-98, 98].forEach((py) => {
      ctx.beginPath();
      ctx.moveTo(cx - 32, cy + py);
      ctx.lineTo(cx + 32, cy + py);
      ctx.stroke();
    });
  });
}

export function createPoolTileTexture(hasCompetitionLanes = true, repeatX = 8, repeatY = 4) {
  return cachedCanvasTex(`pool:${hasCompetitionLanes}:${repeatX}:${repeatY}`, 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#b9eaf7';
    ctx.fillRect(0, 0, w, h);
    const step = 32;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const shade = ((x / step + y / step) % 2 === 0) ? '#d0f2fc' : '#a4e0f2';
        ctx.fillStyle = shade;
        ctx.fillRect(x + 2, y + 2, step - 3, step - 3);
      }
    }
    if (hasCompetitionLanes) {
      ctx.fillStyle = '#0f304d';
      ctx.fillRect(0, h * 0.44, w, h * 0.12);
    }
  }, repeatX, repeatY);
}

export function createGymRubberTexture() {
  return cachedCanvasTex('gym:rubber', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1e242c';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1200; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#475569' : i % 3 === 1 ? '#38bdf8' : '#334155';
      ctx.fillRect((i * 73) % w, (i * 139) % h, 2, 2);
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, w - 2, h - 2);
  }, 12, 8);
}
