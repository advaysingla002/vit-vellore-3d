import { VEHICLE_CATALOG } from '../vehicles/vehicleCatalog.js';
import { WATER_STYLE_PRESETS } from '../core/waterConfig.js';

/**
 * HUD Controller: Zone Badge, Controls Help, Interaction Prompt,
 * Vehicle Telemetry Cluster, Garage Spawner Overlay, and Live Mini-Map.
 */
export class HUD {
  constructor() {
    this.root = document.createElement('div');
    this.root.id = 'hud-root';

    this.root.innerHTML = `
      <div id="zone-badge" class="hud-card">
        <div class="zone-top-row">
          <span class="zone-label">VIT Vellore Campus</span>
          <span id="fps-readout">60 FPS</span>
          <button id="quality-btn" type="button" title="Cycle Graphics Quality">Auto</button>
        </div>
        <span class="zone-name" id="zone-name-text">Main Gate Fountain Plaza</span>
      </div>

      <div id="weather-bar" class="hud-card">
        <button class="weather-btn" data-weather="morning" type="button">Morning</button>
        <button class="weather-btn active" data-weather="sunny" type="button">Sun</button>
        <button class="weather-btn" data-weather="cloudy" type="button">Cloudy</button>
        <button class="weather-btn" data-weather="golden" type="button">Golden</button>
        <button class="weather-btn" data-weather="monsoon" type="button">Rain</button>
        <button class="weather-btn" data-weather="night" type="button">Night</button>
        <button class="weather-btn" data-weather="auto" type="button">Cycle</button>
        <span id="weather-time">01:30 PM · Sunny Day</span>
      </div>

      <div id="campus-toast" class="hud-card"></div>

      <button id="garage-btn" class="hud-card" type="button">Garage (G)</button>
      <button id="water-lab-btn" class="hud-card" type="button">Water Lab (T)</button>

      <div id="water-lab-panel" class="hud-card">
        <div class="wl-header">
          <span>Water & Foam Shader</span>
          <button class="wl-preset-btn" id="wl-visit-lake" type="button" style="flex:0;padding:3px 7px;">Go to Lake</button>
        </div>
        <div class="wl-presets">
          <button class="wl-preset-btn" data-wpreset="ocean" type="button">Ocean Foam</button>
          <button class="wl-preset-btn" data-wpreset="natural" type="button">Blue Lake</button>
          <button class="wl-preset-btn active" data-wpreset="pool" type="button">Pool</button>
        </div>
        <div id="wl-sliders"></div>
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
        <div><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Move / Drive &nbsp; <kbd>Shift</kbd> Sprint &nbsp; <kbd>Space</kbd> Jump / Handbrake &nbsp; <kbd>E</kbd> Bldg &nbsp; <kbd>F</kbd> Vehicle &nbsp; <kbd>G</kbd> Garage</div>
        <div id="veh-controls-line"><kbd>C</kbd> Cam (Chase/Hood/Cockpit) &nbsp; <kbd>X</kbd> Seat &nbsp; <kbd>L</kbd> Lights &nbsp; <kbd>Q</kbd>/<kbd>R</kbd>/<kbd>Z</kbd> Signals &nbsp; <kbd>H</kbd> Horn &nbsp; <kbd>I</kbd> Engine</div>
        <div><kbd>P</kbd> Spectator / Fly &nbsp; Mouse drag to look &nbsp; <kbd>Space</kbd> Rise &nbsp; <kbd>Ctrl</kbd> Descend &nbsp; <kbd>Shift</kbd> Boost</div>
      </div>

      <div id="speedometer" class="hud-card">
        <div class="speed-top-row">
          <span id="speed-val">0</span>
          <span style="font-size:11px;color:#cbd5e1;font-weight:700;">KM/H</span>
          <span id="speed-gear">N</span>
          <span id="speed-name">Vehicle</span>
        </div>
        <div class="rpm-track"><div id="rpm-fill"></div></div>
        <div class="veh-status-row">
          <span><span class="veh-ind" id="ind-left">◀</span> <span class="veh-ind" id="ind-right">▶</span></span>
          <span class="veh-pill" id="veh-cam-pill">CHASE</span>
          <span class="veh-pill" id="veh-seat-pill">DRIVER</span>
          <span class="veh-pill" id="veh-lights-pill">LIGHTS</span>
          <span class="veh-pill active" id="veh-eng-pill">ENG</span>
        </div>
      </div>

      <div id="garage-modal">
        <div class="hud-card garage-panel">
          <div class="garage-header">
            <h2>VIT Vellore Open-World Fleet Garage</h2>
            <button class="garage-close" id="garage-close-btn" type="button">Close (G)</button>
          </div>
          <div class="garage-grid" id="garage-grid"></div>
        </div>
      </div>

      <div id="transition-fade"></div>
    `;

    document.body.appendChild(this.root);

    this.zoneNameEl = document.getElementById('zone-name-text');
    this.fpsReadoutEl = document.getElementById('fps-readout');
    this.qualityBtnEl = document.getElementById('quality-btn');
    this.promptEl = document.getElementById('interact-prompt');
    this.promptKeyEl = document.getElementById('interact-key-pill');
    this.promptTextEl = document.getElementById('interact-prompt-text');
    this.fadeEl = document.getElementById('transition-fade');
    this.speedoEl = document.getElementById('speedometer');
    this.speedValEl = document.getElementById('speed-val');
    this.speedGearEl = document.getElementById('speed-gear');
    this.speedNameEl = document.getElementById('speed-name');
    this.rpmFillEl = document.getElementById('rpm-fill');
    this.indLeftEl = document.getElementById('ind-left');
    this.indRightEl = document.getElementById('ind-right');
    this.camPillEl = document.getElementById('veh-cam-pill');
    this.seatPillEl = document.getElementById('veh-seat-pill');
    this.lightsPillEl = document.getElementById('veh-lights-pill');
    this.engPillEl = document.getElementById('veh-eng-pill');
    this.garageModalEl = document.getElementById('garage-modal');
    this.garageGridEl = document.getElementById('garage-grid');
    this.garageBtnEl = document.getElementById('garage-btn');
    this.garageCloseEl = document.getElementById('garage-close-btn');
    this.minimapCanvas = document.getElementById('minimap-canvas');
    this.minimapCtx = this.minimapCanvas.getContext('2d');
    this.weatherButtons = Array.from(document.querySelectorAll('.weather-btn'));
    this.weatherTimeEl = document.getElementById('weather-time');
    this.toastEl = document.getElementById('campus-toast');
    this.waterLabBtnEl = document.getElementById('water-lab-btn');
    this.waterLabPanelEl = document.getElementById('water-lab-panel');
    this.waterSlidersEl = document.getElementById('wl-sliders');
    this.waterPresetBtns = Array.from(document.querySelectorAll('.wl-preset-btn[data-wpreset]'));
    this.visitLakeBtnEl = document.getElementById('wl-visit-lake');
    this._toastTimeout = null;
    this._onSpawnVehicle = null;
    this._onWaterConfig = null;
    this._onVisitLake = null;
    this._onQualityCycle = null;
    this._selectedColors = {};
    this._lastMinimapTime = -1;
    this._lastMapX = 9999;
    this._lastMapZ = 9999;
    this._lastMapYaw = 999;
    this._lastMapMode = '';
    this._lastMapInterior = null;
    this._lastSpeedoState = null;
    this._lastPromptKey = '';

    this._buildGarageGrid();
    this._buildWaterLabControls();
    if (this.qualityBtnEl) {
      this.qualityBtnEl.addEventListener('click', () => {
        this.qualityBtnEl.blur();
        if (this._onQualityCycle) this._onQualityCycle();
      });
    }
    this.garageBtnEl.addEventListener('click', () => {
      this.garageBtnEl.blur();
      this.toggleGarage();
    });
    this.garageCloseEl.addEventListener('click', () => this.toggleGarage(false));
    this.waterLabBtnEl.addEventListener('click', () => {
      this.waterLabBtnEl.blur();
      this.toggleWaterLab();
    });
    this.visitLakeBtnEl.addEventListener('click', () => {
      this.visitLakeBtnEl.blur();
      if (this._onVisitLake) this._onVisitLake();
    });
    this.waterPresetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        btn.blur();
        const pid = btn.dataset.wpreset;
        this.syncWaterControls(WATER_STYLE_PRESETS[pid]);
        if (this._onWaterConfig) this._onWaterConfig({ preset: pid });
      });
    });
  }

  _buildWaterLabControls() {
    const defs = [
      { key: 'foamCoverage', label: 'Foam Coverage', min: 0.0, max: 1.0, step: 0.02 },
      { key: 'foamBrightness', label: 'Foam Brightness', min: 0.5, max: 1.35, step: 0.02 },
      { key: 'foamOpacity', label: 'Foam Opacity', min: 0.1, max: 1.0, step: 0.02 },
      { key: 'foamDensity', label: 'Foam Density', min: 0.2, max: 1.5, step: 0.02 },
      { key: 'bubbleSize', label: 'Bubble Detail Scale', min: 0.45, max: 2.0, step: 0.05 },
      { key: 'patternScale', label: 'Pattern Scale', min: 0.35, max: 2.0, step: 0.05 },
      { key: 'foamSpeed', label: 'Advection Speed', min: 0.1, max: 2.2, step: 0.05 },
      { key: 'dissipationRate', label: 'Dissipation Rate', min: 0.25, max: 2.0, step: 0.05 },
      { key: 'formationIntensity', label: 'Wave Foam Formation', min: 0.1, max: 1.8, step: 0.05 },
      { key: 'turbulenceIntensity', label: 'Turbulence Intensity', min: 0.1, max: 1.8, step: 0.05 },
      { key: 'waveScale', label: 'Gerstner Wave Height', min: 0.05, max: 1.4, step: 0.02 },
    ];
    this._waterSliderRefs = {};
    const defPreset = WATER_STYLE_PRESETS.pool;
    this.waterSlidersEl.innerHTML = '';
    defs.forEach((d) => {
      const val = defPreset[d.key];
      const row = document.createElement('div');
      row.className = 'wl-row';
      row.innerHTML = `
        <div class="wl-row-top"><span>${d.label}</span><span data-wval="${d.key}">${val.toFixed(2)}</span></div>
        <input class="wl-slider" type="range" min="${d.min}" max="${d.max}" step="${d.step}" value="${val}" data-wkey="${d.key}" />
      `;
      const input = row.querySelector('input');
      const valSpan = row.querySelector(`[data-wval="${d.key}"]`);
      input.addEventListener('input', () => {
        const num = Number(input.value);
        valSpan.textContent = num.toFixed(2);
        if (this._onWaterConfig) this._onWaterConfig({ [d.key]: num });
      });
      this._waterSliderRefs[d.key] = { input, valSpan };
      this.waterSlidersEl.appendChild(row);
    });
  }

  syncWaterControls(cfg) {
    if (!cfg || !this._waterSliderRefs) return;
    if (cfg.id) {
      this.waterPresetBtns.forEach((b) => b.classList.toggle('active', b.dataset.wpreset === cfg.id));
    }
    Object.entries(this._waterSliderRefs).forEach(([k, ref]) => {
      if (cfg[k] !== undefined) {
        ref.input.value = String(cfg[k]);
        ref.valSpan.textContent = Number(cfg[k]).toFixed(2);
      }
    });
  }

  onWaterControlChange(callback, visitLakeCallback) {
    this._onWaterConfig = callback;
    this._onVisitLake = visitLakeCallback;
  }

  toggleWaterLab(force) {
    const next = force !== undefined ? force : !this.waterLabPanelEl.classList.contains('open');
    this.waterLabPanelEl.classList.toggle('open', next);
    return next;
  }

  _buildGarageGrid() {
    this.garageGridEl.innerHTML = '';
    Object.values(VEHICLE_CATALOG).forEach((v) => {
      this._selectedColors[v.id] = v.colors[0].hex;
      const card = document.createElement('div');
      card.className = 'garage-card';
      const topKmh = Math.round(v.maxSpeed * 3.6);
      const swatchesHtml = v.colors
        .map(
          (c, i) =>
            `<span class="g-swatch${i === 0 ? ' selected' : ''}" data-color="${c.hex}" title="${c.name}" style="background:#${c.hex
              .toString(16)
              .padStart(6, '0')}"></span>`
        )
        .join('');
      card.innerHTML = `
        <span class="g-cat">${v.category}</span>
        <span class="g-name">${v.name}</span>
        <span class="g-spec">Top ${topKmh} km/h • ${v.mass} kg</span>
        <div class="garage-swatches">${swatchesHtml}</div>
        <div class="g-actions">
          <button class="g-btn spawn" type="button">Spawn Nearby</button>
          <button class="g-btn drive" type="button">Drive Now</button>
        </div>
      `;

      const swatches = card.querySelectorAll('.g-swatch');
      swatches.forEach((sw) => {
        sw.addEventListener('click', () => {
          swatches.forEach((o) => o.classList.remove('selected'));
          sw.classList.add('selected');
          this._selectedColors[v.id] = Number(sw.dataset.color);
        });
      });

      card.querySelector('.g-btn.spawn').addEventListener('click', () => {
        if (this._onSpawnVehicle) this._onSpawnVehicle(v.id, this._selectedColors[v.id], false);
        this.toggleGarage(false);
      });
      card.querySelector('.g-btn.drive').addEventListener('click', () => {
        if (this._onSpawnVehicle) this._onSpawnVehicle(v.id, this._selectedColors[v.id], true);
        this.toggleGarage(false);
      });

      this.garageGridEl.appendChild(card);
    });
  }

  onGarageSpawn(callback) {
    this._onSpawnVehicle = callback;
  }

  toggleGarage(forceState) {
    const next = forceState !== undefined ? forceState : !this.garageModalEl.classList.contains('open');
    this.garageModalEl.classList.toggle('open', next);
    return next;
  }

  isGarageOpen() {
    return this.garageModalEl.classList.contains('open');
  }

  onWeatherSelect(callback) {
    this.weatherButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        btn.blur();
        const id = btn.dataset.weather;
        this.setActiveWeather(id);
        callback(id);
      });
    });
  }

  setActiveWeather(id) {
    this.weatherButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.weather === id);
    });
  }

  setTimeAndWeatherLabel(text) {
    if (this.weatherTimeEl && this.weatherTimeEl.textContent !== text) {
      this.weatherTimeEl.textContent = text;
    }
  }

  showToast(message, durationMs = 4200) {
    if (!this.toastEl) return;
    this.toastEl.textContent = message;
    this.toastEl.classList.add('visible');
    if (this._toastTimeout) clearTimeout(this._toastTimeout);
    this._toastTimeout = setTimeout(() => {
      this.toastEl.classList.remove('visible');
    }, durationMs);
  }

  onQualityToggle(callback) {
    this._onQualityCycle = callback;
  }

  setPerfStats(stats) {
    if (!stats) return;
    if (this.fpsReadoutEl) {
      const fpsText = `${stats.fps} FPS`;
      if (this.fpsReadoutEl.textContent !== fpsText) {
        this.fpsReadoutEl.textContent = fpsText;
        this.fpsReadoutEl.style.color = stats.fps >= 54 ? '#4ade80' : stats.fps >= 38 ? '#facc15' : '#f87171';
      }
    }
    if (this.qualityBtnEl) {
      const labels = { auto: 'Auto', smooth: '60 FPS', high: 'High', low: 'Fast' };
      const label = labels[stats.quality] || 'Auto';
      if (this.qualityBtnEl.textContent !== label) {
        this.qualityBtnEl.textContent = label;
      }
    }
  }

  setZoneName(name) {
    if (this.zoneNameEl.textContent !== name) {
      this.zoneNameEl.textContent = name;
    }
  }

  setInteractPrompt(trigger) {
    const nextKey = trigger ? `${trigger.key || 'E'}|${trigger.label}` : '';
    if (nextKey === this._lastPromptKey) return;
    this._lastPromptKey = nextKey;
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
      if (this._lastSpeedoState !== true) {
        this.speedoEl.classList.add('visible');
        this._lastSpeedoState = true;
      }
      const spdStr = String(telemetry.speedKmh);
      if (this.speedValEl.textContent !== spdStr) this.speedValEl.textContent = spdStr;
      if (this.speedGearEl.textContent !== telemetry.gear) this.speedGearEl.textContent = telemetry.gear;
      if (this.speedNameEl.textContent !== telemetry.name) this.speedNameEl.textContent = telemetry.name;
      const rpmPct = `${Math.round((telemetry.rpmNorm || 0.1) * 100)}%`;
      if (this.rpmFillEl.style.width !== rpmPct) this.rpmFillEl.style.width = rpmPct;
      const blink = Math.floor(performance.now() * 0.0048) % 2 === 0;
      this.indLeftEl.classList.toggle('on', Boolean(telemetry.leftInd && blink));
      this.indRightEl.classList.toggle('on', Boolean(telemetry.rightInd && blink));
      const camStr = (telemetry.cameraMode || 'chase').toUpperCase();
      if (this.camPillEl.textContent !== camStr) this.camPillEl.textContent = camStr;
      const seatStr = (telemetry.seatLabel || 'DRIVER').split(' ')[0].toUpperCase();
      if (this.seatPillEl.textContent !== seatStr) this.seatPillEl.textContent = seatStr;
      this.lightsPillEl.classList.toggle('active', Boolean(telemetry.headlightsOn));
      this.engPillEl.classList.toggle('active', Boolean(telemetry.engineOn));
    } else if (this._lastSpeedoState !== false) {
      this.speedoEl.classList.remove('visible');
      this._lastSpeedoState = false;
    }
  }

  setFade(active) {
    this.fadeEl.classList.toggle('active', active);
  }

  updateMinimap(playerPos, playerYaw, mode, landmarks, activeInteriorId = null, drivableVehicles = []) {
    const now = performance.now();
    const moved =
      Math.abs(playerPos.x - this._lastMapX) > 0.25 ||
      Math.abs(playerPos.z - this._lastMapZ) > 0.25 ||
      Math.abs(playerYaw - this._lastMapYaw) > 0.03 ||
      mode !== this._lastMapMode ||
      activeInteriorId !== this._lastMapInterior;
    if (!moved && this._lastMinimapTime >= 0) return;
    if (now - this._lastMinimapTime < 85 && mode === this._lastMapMode && activeInteriorId === this._lastMapInterior) {
      return;
    }
    this._lastMinimapTime = now;
    this._lastMapX = playerPos.x;
    this._lastMapZ = playerPos.z;
    this._lastMapYaw = playerYaw;
    this._lastMapMode = mode;
    this._lastMapInterior = activeInteriorId;

    const ctx = this.minimapCtx;
    const w = this.minimapCanvas.width;
    const h = this.minimapCanvas.height;

    ctx.clearRect(0, 0, w, h);

    if (mode === 'interior' && activeInteriorId === 'technologyTower') {
      ctx.fillStyle = '#1b2230';
      ctx.fillRect(0, 0, w, h);
      const scale = 1.12;
      const cx = w / 2;
      const cy = h / 2;
      ctx.fillStyle = '#475569';
      ctx.fillRect(cx - 56 * scale, cy - 25 * scale, 112 * scale, 50 * scale);
      const fl = Math.min(8, Math.max(1, Math.floor((playerPos.y + 0.5) / 4.2) + 1));
      ctx.fillStyle = fl === 8 ? '#9a3412' : fl === 7 ? '#0f766e' : '#1e3a5f';
      ctx.fillRect(cx - 52 * scale, cy - 23 * scale, 104 * scale, 46 * scale);
      // Central hallway strip & washrooms at West/East ends
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(cx - 44 * scale, cy - 9 * scale, 88 * scale, 18 * scale);
      if (fl === 1) {
        ctx.fillRect(cx - 11 * scale, cy + 9 * scale, 18 * scale, 15 * scale);
      }
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(cx - 55 * scale, cy - 9 * scale, 11 * scale, 8 * scale);
      ctx.fillRect(cx + 44 * scale, cy - 9 * scale, 11 * scale, 6 * scale);
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(cx - 55 * scale, cy + 1 * scale, 11 * scale, 8 * scale);
      ctx.fillRect(cx + 44 * scale, cy + 3 * scale, 11 * scale, 6 * scale);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        fl === 8 ? 'TT F8: 2 AUDITORIUMS' : fl === 7 ? 'TT F7: 5 COMPUTER LABS' : `TT F${fl}: HALLWAY & ROOMS`,
        cx,
        cy - 27 * scale
      );
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(cx, cy + 23.2 * scale, 4, 0, Math.PI * 2);
      ctx.fill();
      this._drawPlayerArrow(ctx, cx + playerPos.x * scale, cy + playerPos.z * scale, playerYaw);
      return;
    }

    if (mode === 'interior' && activeInteriorId === 'girlsHostel') {
      ctx.fillStyle = '#1b1322';
      ctx.fillRect(0, 0, w, h);
      const scale = 1.75;
      const cx = w / 2;
      const cy = h / 2;
      ctx.fillStyle = '#d4a373';
      ctx.fillRect(cx - 36 * scale, cy - 25 * scale, 72 * scale, 50 * scale);
      const lvl = Math.min(2, Math.max(0, Math.floor((playerPos.y + 0.5) / 4.2)));
      if (lvl === 0) {
        ctx.fillStyle = '#15803d';
        ctx.fillRect(cx - 34 * scale, cy - 23 * scale, 28 * scale, 46 * scale);
        ctx.fillStyle = '#b91c1c';
        ctx.fillRect(cx + 6 * scale, cy - 23 * scale, 28 * scale, 46 * scale);
      } else {
        ctx.fillStyle = '#9f1239';
        ctx.fillRect(cx - 33 * scale, cy - 24 * scale, 66 * scale, 11 * scale);
        ctx.fillRect(cx - 33 * scale, cy + 13 * scale, 66 * scale, 11 * scale);
      }
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(lvl === 0 ? 'VEG & NON-VEG MESS' : `HOSTEL F${lvl + 1} (20 ROOMS)`, cx, cy - 27 * scale);
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(cx, cy - 23.2 * scale, 4, 0, Math.PI * 2);
      ctx.fill();
      this._drawPlayerArrow(ctx, cx + playerPos.x * scale, cy + playerPos.z * scale, playerYaw);
      return;
    }

    if (mode === 'interior' && activeInteriorId === 'hospital') {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);

      const scale = 3.0;
      const cx = w / 2;
      const cy = h / 2;

      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(cx - 20 * scale, cy - 15 * scale, 40 * scale, 30 * scale);

      // Wards (West & East)
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(cx - 17 * scale, cy - 13 * scale, 11 * scale, 13 * scale);
      ctx.fillRect(cx + 6 * scale, cy - 13 * scale, 11 * scale, 13 * scale);

      // Doctor's cabin & Reception
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(cx - 4 * scale, cy - 14 * scale, 8 * scale, 6 * scale);
      ctx.fillStyle = '#0f766e';
      ctx.fillRect(cx - 3.6 * scale, cy + 5.5 * scale, 7.2 * scale, 1.5 * scale);

      // Pharmacy
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(cx + 10 * scale, cy + 7.5 * scale, 7 * scale, 5 * scale);

      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('VIT HEALTH CENTRE', cx, cy - 17 * scale);

      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(cx, cy + 13.6 * scale, 4, 0, Math.PI * 2);
      ctx.fill();

      this._drawPlayerArrow(ctx, cx + playerPos.x * scale, cy + playerPos.z * scale, playerYaw);
      return;
    }

    if (mode === 'interior' && activeInteriorId === 'gdnBlock') {
      ctx.fillStyle = '#1b2638';
      ctx.fillRect(0, 0, w, h);

      const scale = 2.4;
      const cx = w / 2;
      const cy = h / 2;

      // GDN Block outline
      ctx.fillStyle = '#475569';
      ctx.fillRect(cx - 26 * scale, cy - 26 * scale, 52 * scale, 52 * scale);

      // Courtyard gardens
      ctx.fillStyle = '#3b8236';
      ctx.fillRect(cx - 21 * scale, cy - 22 * scale, 9 * scale, 18 * scale);
      ctx.fillRect(cx - 21 * scale, cy + 4 * scale, 9 * scale, 18 * scale);
      ctx.fillRect(cx - 5 * scale, cy + 6 * scale, 22 * scale, 13 * scale);

      const floor = Math.min(3, Math.max(1, Math.floor((playerPos.y + 0.5) / 4.2) + 1));
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`G.D. NAIDU BLOCK — F${floor}`, cx, cy - 28 * scale);

      // Exit (East GDN)
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(cx + 25.2 * scale, cy, 4, 0, Math.PI * 2);
      ctx.fill();

      this._drawPlayerArrow(ctx, cx + playerPos.x * scale, cy + playerPos.z * scale, playerYaw);
      return;
    }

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

    if (
      mode === 'interior' &&
      (activeInteriorId === 'orianaHavenHostel' || activeInteriorId === 'auroraHallHostel')
    ) {
      ctx.fillStyle = '#182230';
      ctx.fillRect(0, 0, w, h);

      const scale = 2.05;
      const cx = w / 2;
      const cy = h / 2;
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - 34 * scale, cy - 22 * scale, 68 * scale, 44 * scale);

      // Left Bedrooms Wing (wood tint) & Right Wet Wing (teal/slate)
      ctx.fillStyle = '#78350f';
      ctx.fillRect(cx - 33 * scale, cy - 21 * scale, 22 * scale, 42 * scale);
      ctx.fillStyle = '#0f766e';
      ctx.fillRect(cx + 11 * scale, cy - 21 * scale, 22 * scale, 26 * scale);
      ctx.fillStyle = '#6d28d9';
      ctx.fillRect(cx + 11 * scale, cy + 5.5 * scale, 22 * scale, 15.5 * scale);

      const isAurora = activeInteriorId === 'auroraHallHostel';
      const fl = Math.min(isAurora ? 7 : 6, Math.max(1, Math.floor((playerPos.y + 0.5) / 4.2) + 1));
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${isAurora ? 'AURORA HALL' : 'ORIANA HAVEN'} F${fl}`, cx, cy - 25 * scale);

      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(cx, cy - 20.2 * scale, 4, 0, Math.PI * 2);
      ctx.fill();

      this._drawPlayerArrow(ctx, cx + playerPos.x * scale, cy + playerPos.z * scale, playerYaw);
      return;
    }

    if (
      mode === 'interior' &&
      (activeInteriorId === 'motherTeresaHostel' ||
        activeInteriorId === 'jhansiRaniHostel' ||
        activeInteriorId === 'womenSportsComplex' ||
        activeInteriorId === 'cdmmBlock' ||
        activeInteriorId === 'ttAnnexe' ||
        activeInteriorId === 'balajiBookStore')
    ) {
      ctx.fillStyle = '#182230';
      ctx.fillRect(0, 0, w, h);

      const scale = activeInteriorId === 'balajiBookStore' || activeInteriorId === 'ttAnnexe' ? 3.8 : 2.1;
      const cx = w / 2;
      const cy = h / 2;
      const boxW = activeInteriorId === 'jhansiRaniHostel' ? 68 : activeInteriorId === 'motherTeresaHostel' ? 64 : activeInteriorId === 'womenSportsComplex' ? 60 : activeInteriorId === 'cdmmBlock' ? 40 : 26;
      const boxD = activeInteriorId === 'womenSportsComplex' ? 30 : activeInteriorId === 'jhansiRaniHostel' || activeInteriorId === 'motherTeresaHostel' ? 46 : 24;

      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - (boxW / 2) * scale, cy - (boxD / 2) * scale, boxW * scale, boxD * scale);

      if (activeInteriorId === 'motherTeresaHostel') {
        ctx.fillStyle = '#3b8236';
        ctx.fillRect(cx - 15 * scale, cy - 9 * scale, 24 * scale, 18 * scale);
      }

      const floorH = activeInteriorId === 'womenSportsComplex' ? 4.4 : 4.2;
      const floor = Math.floor((playerPos.y + 0.5) / floorH) + 1;
      const titles = {
        motherTeresaHostel: `MOTHER TERESA F${floor}`,
        jhansiRaniHostel: `JHANSI RANI F${floor}`,
        womenSportsComplex: `WOMEN SPORTS F${floor}`,
        cdmmBlock: `CDMM BUILDING F${floor}`,
        ttAnnexe: 'TT ANNEXE CABINS',
        balajiBookStore: 'BALAJI BOOK STORE',
      };
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(titles[activeInteriorId], cx, cy - (boxD / 2) * scale - 5);

      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(cx, cy + (boxD / 2 - 1.8) * scale, 4, 0, Math.PI * 2);
      ctx.fill();

      this._drawPlayerArrow(ctx, cx + playerPos.x * scale, cy + playerPos.z * scale, playerYaw);
      return;
    }

    if (mode === 'interior' && activeInteriorId === 'sportsArena') {
      ctx.fillStyle = '#141e2e';
      ctx.fillRect(0, 0, w, h);
      const scale = 1.65;
      const cx = w / 2;
      const cy = h / 2;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - 46 * scale, cy - 31 * scale, 92 * scale, 62 * scale);
      ctx.fillStyle = '#cf995c';
      ctx.fillRect(cx - 14.5 * scale, cy - 10 * scale, 29 * scale, 16 * scale);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(cx - 43 * scale, cy - 14 * scale, 24 * scale, 14 * scale);
      ctx.fillStyle = '#d9773b';
      ctx.fillRect(cx + 20 * scale, cy - 22 * scale, 20 * scale, 11 * scale);
      ctx.fillStyle = '#1e40af';
      ctx.fillRect(cx + 18 * scale, cy - 4 * scale, 20 * scale, 12 * scale);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(playerPos.y > 3.5 ? 'ARENA MEZZANINE' : 'VIT SPORTS ARENA', cx, cy - 33 * scale);
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(cx, cy + 29.2 * scale, 4, 0, Math.PI * 2);
      ctx.fill();
      this._drawPlayerArrow(ctx, cx + playerPos.x * scale, cy + playerPos.z * scale, playerYaw);
      return;
    }

    if (mode === 'interior' && activeInteriorId === 'vitGym') {
      ctx.fillStyle = '#181e28';
      ctx.fillRect(0, 0, w, h);
      const scale = 3.2;
      const cx = w / 2;
      const cy = h / 2;
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - 22 * scale, cy - 14 * scale, 44 * scale, 28 * scale);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(cx - 2.1 * scale, cy - 12 * scale, 4.2 * scale, 22 * scale);
      ctx.fillStyle = '#334155';
      ctx.fillRect(cx - 21 * scale, cy - 13 * scale, 9 * scale, 26 * scale);
      ctx.fillStyle = '#fb923c';
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('VIT GYMNASIUM', cx, cy - 16 * scale);
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(cx, cy + 12.2 * scale, 4, 0, Math.PI * 2);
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

    const scale = 0.88;
    const cx = w / 2;
    const cy = h / 2;

    const toMapX = (wx) => cx + (wx - playerPos.x) * scale;
    const toMapY = (wz) => cy + (wz - playerPos.z) * scale;

    ctx.fillStyle = '#434952';
    ctx.fillRect(toMapX(-7), toMapY(-33), 14 * scale, 110 * scale);
    ctx.fillRect(toMapX(-64), toMapY(-17), 325 * scale, 10 * scale);
    ctx.fillRect(toMapX(-68), toMapY(-220), 8 * scale, 280 * scale);
    ctx.fillRect(toMapX(55), toMapY(-158), 6.5 * scale, 72 * scale);
    ctx.fillRect(toMapX(200), toMapY(-222), 7 * scale, 136 * scale);
    ctx.fillRect(toMapX(120), toMapY(-86), 8 * scale, 76 * scale);
    ctx.fillRect(toMapX(-120), toMapY(-49), 54 * scale, 6 * scale);
    ctx.fillRect(toMapX(-134), toMapY(-121), 70 * scale, 6 * scale);
    ctx.fillRect(toMapX(-133), toMapY(-121), 6.5 * scale, 78 * scale);
    ctx.fillRect(toMapX(-90), toMapY(-90), 345 * scale, 8 * scale);
    ctx.fillRect(toMapX(210), toMapY(-48), 44 * scale, 5 * scale);
    ctx.fillRect(toMapX(173), toMapY(-5), 76 * scale, 6 * scale);
    ctx.fillRect(toMapX(173), toMapY(-5), 6 * scale, 76 * scale);
    ctx.fillRect(toMapX(173), toMapY(65), 82 * scale, 6 * scale);
    ctx.fillRect(toMapX(248), toMapY(-222), 7 * scale, 296 * scale);
    ctx.fillRect(toMapX(252), toMapY(-137), 160 * scale, 7 * scale);
    ctx.fillRect(toMapX(252), toMapY(-205), 160 * scale, 7 * scale);
    ctx.fillRect(toMapX(407), toMapY(-228), 7 * scale, 98 * scale);
    // East Campus roads (Jimmy Carter Rd + MT, Jhansi Rani, Ida Scudder & Suu Kyi Hostel Loops)
    ctx.fillRect(toMapX(405), toMapY(-229.5), 368 * scale, 7 * scale);
    ctx.fillRect(toMapX(436), toMapY(-217), 6 * scale, 44 * scale);
    ctx.fillRect(toMapX(437), toMapY(-217), 324 * scale, 6 * scale);
    ctx.fillRect(toMapX(437), toMapY(-179), 324 * scale, 6 * scale);
    ctx.fillRect(toMapX(517), toMapY(-228), 6 * scale, 56 * scale);
    ctx.fillRect(toMapX(591), toMapY(-217), 6 * scale, 44 * scale);
    ctx.fillRect(toMapX(673), toMapY(-226), 6 * scale, 54 * scale);
    ctx.fillRect(toMapX(755), toMapY(-226), 6 * scale, 58 * scale);
    // SJT East Campus Extension roads
    ctx.fillRect(toMapX(772), toMapY(-229.5), 185 * scale, 7 * scale); // Jimmy Carter Rd East
    ctx.fillRect(toMapX(755), toMapY(-172), 6.5 * scale, 136 * scale); // West SJT Rd
    ctx.fillRect(toMapX(755), toMapY(-135), 200 * scale, 6.5 * scale); // SJT South Rd
    ctx.fillRect(toMapX(755), toMapY(-43), 200 * scale, 6.5 * scale);  // SJT Ground South Rd
    ctx.fillRect(toMapX(948), toMapY(-229.5), 7 * scale, 193 * scale); // SJT East Rd
    ctx.fillRect(toMapX(202), toMapY(-90), 52 * scale, 8 * scale);
    // Northern campus roads
    ctx.fillRect(toMapX(-70), toMapY(-242), 620 * scale, 8.5 * scale);
    ctx.fillRect(toMapX(-68), toMapY(-370), 8 * scale, 150 * scale);
    ctx.fillRect(toMapX(126.5), toMapY(-370), 7 * scale, 140 * scale);
    ctx.fillRect(toMapX(270.5), toMapY(-370), 7 * scale, 136 * scale);
    ctx.fillRect(toMapX(528), toMapY(-370), 7.5 * scale, 142 * scale);
    ctx.fillRect(toMapX(-64), toMapY(-373.5), 596 * scale, 7 * scale);
    // MH A & C Block + RG Mart + One Food World + MH D/E/G + Indoor Stadium roads
    ctx.fillRect(toMapX(38), toMapY(-462), 6.5 * scale, 210 * scale);
    ctx.fillRect(toMapX(126.5), toMapY(-462), 7 * scale, 95 * scale);
    ctx.fillRect(toMapX(232), toMapY(-462), 6.5 * scale, 95 * scale);
    ctx.fillRect(toMapX(341), toMapY(-465), 6.5 * scale, 98 * scale);
    ctx.fillRect(toMapX(476.5), toMapY(-465), 7 * scale, 240 * scale);
    ctx.fillRect(toMapX(38), toMapY(-431), 445 * scale, 6.5 * scale);
    ctx.fillRect(toMapX(38), toMapY(-465), 445 * scale, 6.5 * scale);
    ctx.strokeStyle = '#434952';
    ctx.lineWidth = 5 * scale;
    ctx.beginPath();
    ctx.moveTo(toMapX(200), toMapY(-86));
    ctx.lineTo(toMapX(213), toMapY(-46));
    ctx.lineTo(toMapX(194), toMapY(-18));
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(toMapX(275), toMapY(0));
    ctx.lineTo(toMapX(488), toMapY(-118));
    ctx.stroke();

    landmarks.forEach((lm) => {
      const mx = toMapX(lm.x);
      const my = toMapY(lm.z);
      if (mx < -50 || mx > w + 50 || my < -50 || my > h + 50) return;
      ctx.fillStyle = lm.color;
      if (lm.isCircle) {
        ctx.beginPath();
        ctx.arc(mx, my, (lm.w / 2) * scale, 0, Math.PI * 2);
        ctx.fill();
      } else if (lm.isHex) {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3 + Math.PI / 6;
          const hx = mx + Math.cos(a) * (lm.w / 2) * scale;
          const hy = my + Math.sin(a) * (lm.d / 2) * scale;
          if (i === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.fill();
      } else if (lm.rotation) {
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(-lm.rotation);
        ctx.fillRect(-(lm.w / 2) * scale, -(lm.d / 2) * scale, lm.w * scale, lm.d * scale);
        ctx.restore();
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
