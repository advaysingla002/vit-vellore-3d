/**
 * HUD Controller: Zone Badge, Controls Help, Interaction Prompt,
 * Transition Fade, and Top-Down 2D Mini-Map.
 */
export class HUD {
  constructor() {
    this.root = document.createElement('div');
    this.root.id = 'hud-root';

    this.root.innerHTML = `
      <div id="zone-badge" class="hud-card">
        <span class="zone-label">VIT Vellore Campus</span>
        <span class="zone-name" id="zone-name-text">Main Gate Fountain Plaza</span>
      </div>

      <div id="minimap-container" class="hud-card">
        <span id="minimap-title">Campus Map</span>
        <canvas id="minimap-canvas" width="170" height="170"></canvas>
      </div>

      <div id="interact-prompt" class="hud-card">
        <span class="key-pill" id="interact-key-pill">E</span>
        <span id="interact-prompt-text">Enter Building</span>
      </div>

      <div id="controls-help" class="hud-card">
        <div><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Move / Drive &nbsp; <kbd>Shift</kbd> Sprint &nbsp; <kbd>Space</kbd> Jump / Brake</div>
        <div><kbd>Drag</kbd> Orbit Camera &nbsp; <kbd>E</kbd> Enter / Exit Bldg &nbsp; <kbd>F</kbd> Drive / Exit Vehicle</div>
      </div>

      <div id="speedometer" class="hud-card">
        <span id="speed-val">0</span>
        <span style="font-size:11px;color:#cbd5e1;font-weight:700;">KM/H</span>
        <span id="speed-gear">N</span>
        <span id="speed-name">Vehicle</span>
      </div>

      <div id="transition-fade"></div>
    `;

    document.body.appendChild(this.root);

    this.zoneNameEl = document.getElementById('zone-name-text');
    this.promptEl = document.getElementById('interact-prompt');
    this.promptKeyEl = document.getElementById('interact-key-pill');
    this.promptTextEl = document.getElementById('interact-prompt-text');
    this.fadeEl = document.getElementById('transition-fade');
    this.speedoEl = document.getElementById('speedometer');
    this.speedValEl = document.getElementById('speed-val');
    this.speedGearEl = document.getElementById('speed-gear');
    this.speedNameEl = document.getElementById('speed-name');
    this.minimapCanvas = document.getElementById('minimap-canvas');
    this.minimapCtx = this.minimapCanvas.getContext('2d');
  }

  setZoneName(name) {
    if (this.zoneNameEl.textContent !== name) {
      this.zoneNameEl.textContent = name;
    }
  }

  setInteractPrompt(trigger) {
    if (trigger) {
      this.promptKeyEl.textContent = trigger.key || 'E';
      this.promptTextEl.textContent = trigger.label;
      this.promptEl.classList.add('visible');
    } else {
      this.promptEl.classList.remove('visible');
    }
  }

  setSpeedometer(telemetry) {
    if (telemetry) {
      this.speedoEl.classList.add('visible');
      this.speedValEl.textContent = String(telemetry.speedKmh);
      this.speedGearEl.textContent = telemetry.gear;
      this.speedNameEl.textContent = telemetry.name;
    } else {
      this.speedoEl.classList.remove('visible');
    }
  }

  setFade(active) {
    this.fadeEl.classList.toggle('active', active);
  }

  updateMinimap(playerPos, playerYaw, mode, landmarks, activeInteriorId = null, drivableVehicles = []) {
    const ctx = this.minimapCtx;
    const w = this.minimapCanvas.width;
    const h = this.minimapCanvas.height;

    ctx.clearRect(0, 0, w, h);

    if (mode === 'interior' && activeInteriorId === 'annaAuditorium') {
      ctx.fillStyle = '#1b2230';
      ctx.fillRect(0, 0, w, h);

      const scale = 2.1;
      const cx = w / 2;
      const cy = h / 2;

      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - 28 * scale, cy - 32 * scale, 56 * scale, 64 * scale);

      ctx.fillStyle = '#9c6234';
      ctx.fillRect(cx - 15 * scale, cy - 31 * scale, 28 * scale, 10 * scale);

      ctx.fillStyle = '#d6c79c';
      ctx.fillRect(cx - 25.2 * scale, cy - 15 * scale, 14.5 * scale, 39 * scale);
      ctx.fillRect(cx - 8.6 * scale, cy - 15 * scale, 14.5 * scale, 39 * scale);
      ctx.fillRect(cx + 7.8 * scale, cy - 15 * scale, 14.5 * scale, 39 * scale);

      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ANNA AUDITORIUM (2500)', cx, cy - 34 * scale);

      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(cx + 25.2 * scale, cy - 17.5 * scale, 4, 0, Math.PI * 2);
      ctx.fill();

      this._drawPlayerArrow(ctx, cx + playerPos.x * scale, cy + playerPos.z * scale, playerYaw);
      return;
    }

    if (mode === 'interior' && activeInteriorId === 'library') {
      ctx.fillStyle = '#14242b';
      ctx.fillRect(0, 0, w, h);

      const scale = 3.6;
      const cx = w / 2;
      const cy = h / 2;

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - 19 * scale, cy - 17 * scale, 38 * scale, 34 * scale);

      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(cx - 6 * scale, cy + 11 * scale, 12 * scale, 3);

      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(cx + 13.2 * scale, cy - 8 * scale, 3.8 * scale, 12 * scale);

      const level = Math.min(3, Math.max(0, Math.floor((playerPos.y + 0.5) / 4.2)));
      const label = level === 0 ? 'LIBRARY GROUND (AC)' : `LIBRARY FLOOR ${level} (AC)`;
      ctx.fillStyle = '#a7f3d0';
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, cx, cy - 18.5 * scale);

      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(cx, cy + 15.0 * scale, 4, 0, Math.PI * 2);
      ctx.fill();

      this._drawPlayerArrow(ctx, cx + playerPos.x * scale, cy + playerPos.z * scale, playerYaw);
      return;
    }

    if (mode === 'interior') {
      ctx.fillStyle = '#1b2638';
      ctx.fillRect(0, 0, w, h);

      const scale = 1.38;
      const cx = w / 2;
      const cy = h / 2;

      ctx.fillStyle = '#364152';
      ctx.beginPath();
      ctx.moveTo(cx - 56 * scale, cy - 20 * scale);
      ctx.lineTo(cx, cy - 27 * scale);
      ctx.lineTo(cx + 56 * scale, cy - 20 * scale);
      ctx.lineTo(cx + 56 * scale, cy + 20 * scale);
      ctx.lineTo(cx, cy + 27 * scale);
      ctx.lineTo(cx - 56 * scale, cy + 20 * scale);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#536278';
      ctx.fillRect(cx - 44 * scale, cy - 14 * scale, 88 * scale, 28 * scale);

      ctx.fillStyle = '#3b8236';
      ctx.fillRect(cx - 41 * scale, cy - 11 * scale, 34 * scale, 22 * scale);
      ctx.fillRect(cx + 7 * scale, cy - 11 * scale, 34 * scale, 22 * scale);

      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(cx + 2.2 * scale, cy - 5 * scale, 4.4 * scale, 10 * scale);

      const floor = Math.min(4, Math.max(1, Math.floor((playerPos.y + 0.5) / 4.4) + 1));
      ctx.fillStyle = floor === 1 ? '#f6d887' : '#7cc4ff';
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(floor === 1 ? 'F1: EXEC OFFICES' : `F${floor}: 12 CLASSROOMS`, cx, cy - 29 * scale);

      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(cx, cy + 24.4 * scale, 4, 0, Math.PI * 2);
      ctx.arc(cx, cy - 24.4 * scale, 4, 0, Math.PI * 2);
      ctx.fill();

      this._drawPlayerArrow(ctx, cx + playerPos.x * scale, cy + playerPos.z * scale, playerYaw);
      return;
    }

    // Exterior Campus mini-map centered on player
    ctx.fillStyle = '#1e3528';
    ctx.fillRect(0, 0, w, h);

    const scale = 1.15;
    const cx = w / 2;
    const cy = h / 2;

    const toMapX = (wx) => cx + (wx - playerPos.x) * scale;
    const toMapY = (wz) => cy + (wz - playerPos.z) * scale;

    ctx.fillStyle = '#434952';
    ctx.fillRect(toMapX(-7), toMapY(-33), 14 * scale, 110 * scale);
    ctx.fillRect(toMapX(-75), toMapY(-17), 220 * scale, 10 * scale);
    ctx.fillRect(toMapX(-68), toMapY(-140), 8 * scale, 200 * scale);
    ctx.fillRect(toMapX(-120), toMapY(-49), 54 * scale, 6 * scale);
    ctx.fillRect(toMapX(-80), toMapY(-90), 220 * scale, 8 * scale);

    landmarks.forEach((lm) => {
      const mx = toMapX(lm.x);
      const my = toMapY(lm.z);
      ctx.fillStyle = lm.color;
      if (lm.isCircle) {
        ctx.beginPath();
        ctx.arc(mx, my, (lm.w / 2) * scale, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(mx - (lm.w / 2) * scale, my - (lm.d / 2) * scale, lm.w * scale, lm.d * scale);
      }

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(lm.name, mx, my + 3);
    });

    ctx.fillStyle = '#38bdf8';
    for (let i = 0; i < drivableVehicles.length; i++) {
      const vp = drivableVehicles[i].position;
      ctx.fillRect(toMapX(vp.x) - 2, toMapY(vp.z) - 2, 4, 4);
    }

    this._drawPlayerArrow(ctx, cx, cy, playerYaw);
  }

  _drawPlayerArrow(ctx, x, y, yaw) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-yaw + Math.PI);
    ctx.fillStyle = '#ffda5c';
    ctx.strokeStyle = '#101824';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 5);
    ctx.lineTo(0, 2);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
