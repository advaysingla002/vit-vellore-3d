import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { WeatherSystem, WEATHER_PRESETS } from './weatherSystem.js';

/**
 * Core 3D Engine: Scene, Hardware-MSAA Direct Render / Optional Bloom EffectComposer,
 * Dynamic Sky/Weather, Adaptive Quality & Shadows, and 60fps Game Loop.
 */
export class Engine {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xaed4f7);
    this.scene.fog = new THREE.FogExp2(0x9ec5e8, 0.00095);

    this.camera = new THREE.PerspectiveCamera(
      58,
      window.innerWidth / window.innerHeight,
      0.2,
      360
    );

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this._qualityMode = 'auto'; // 'auto' | 'smooth' | 'high'
    this._nativeDpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this._activeDpr = Math.min(window.devicePixelRatio || 1, 1.25);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(this._activeDpr);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this._shadowUpdateElapsed = 0;
    this._shadowInterval = 0.14;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.86;
    container.appendChild(this.renderer.domElement);

    this._pmrem = new THREE.PMREMGenerator(this.renderer);
    this._envRT = null;
    this._interiorEnvRT = null;
    this._envMode = 'exterior';
    this._isInteriorMode = false;

    this.composer = null;
    this.renderPass = null;
    this.bloomPass = null;
    this.outputPass = null;

    this._fps = 60;
    this._frameMs = 16.7;
    this._perfFrames = 0;
    this._perfAccum = 0;
    this._lowFpsStreak = 0;
    this._highFpsStreak = 0;
    this.onPerfUpdate = null;

    this._setupLighting();
    this.weather = new WeatherSystem(this);

    this.updateCallbacks = [];
    this.clock = new THREE.Clock();
    this._running = false;
    this._rafId = null;

    this._onResize = this._onResize.bind(this);
    window.addEventListener('resize', this._onResize);
  }

  _setupLighting() {
    this.hemiLight = new THREE.HemisphereLight(0x8cc2ff, 0x26311d, 0.42);
    this.hemiLight.position.set(0, 60, 0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff0d4, 1.82);
    this.sunLight.position.set(58, 42, 40);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    this.sunLight.shadow.camera.near = 4;
    this.sunLight.shadow.camera.far = 165;
    const d = 38;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.00045;
    this.sunLight.shadow.normalBias = 0.022;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);
    this._lastShadowAnchor = { x: 9999, z: 9999, presetId: '' };
  }

  _initComposer(dpr) {
    if (this.composer) return;
    const rt = new THREE.WebGLRenderTarget(
      Math.max(1, Math.floor(window.innerWidth * dpr)),
      Math.max(1, Math.floor(window.innerHeight * dpr)),
      {
        type: THREE.HalfFloatType,
        samples: 0,
      }
    );
    this.composer = new EffectComposer(this.renderer, rt);
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(window.innerWidth, window.innerHeight);

    this.renderPass = new RenderPass(this.scene, this.camera);
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(
        Math.max(1, Math.floor(window.innerWidth * 0.5)),
        Math.max(1, Math.floor(window.innerHeight * 0.5))
      ),
      0.10,
      0.26,
      1.65
    );
    this.outputPass = new OutputPass();

    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.outputPass);
  }

  _disposeComposer() {
    if (!this.composer) return;
    this.composer.dispose();
    this.composer = null;
    this.renderPass = null;
    this.bloomPass = null;
    this.outputPass = null;
  }

  setQualityMode(mode) {
    this._qualityMode = mode;
    if (mode === 'high') {
      this._activeDpr = Math.min(window.devicePixelRatio || 1, 1.75);
      this.renderer.setPixelRatio(this._activeDpr);
      this._setShadowMapSize(2048);
      this._shadowInterval = 0.1;
      this._initComposer(this._activeDpr);
      if (this.weather && !this._isInteriorMode) {
        this.weather.applyPreset(this.weather.currentPresetId, false);
      }
    } else if (mode === 'low') {
      this._disposeComposer();
      this._activeDpr = 1.0;
      this.renderer.setPixelRatio(this._activeDpr);
      this._setShadowMapSize(512);
      this._shadowInterval = 0.22;
    } else {
      this._disposeComposer();
      this._activeDpr = Math.min(window.devicePixelRatio || 1, mode === 'smooth' ? 1.25 : 1.35);
      this.renderer.setPixelRatio(this._activeDpr);
      this._setShadowMapSize(1024);
      this._shadowInterval = 0.14;
    }
    this._onResize();
  }

  _setShadowMapSize(size) {
    if (this.sunLight.shadow.mapSize.width === size) return;
    this.sunLight.shadow.mapSize.width = size;
    this.sunLight.shadow.mapSize.height = size;
    if (this.sunLight.shadow.map) {
      this.sunLight.shadow.map.dispose();
      this.sunLight.shadow.map = null;
    }
    this.renderer.shadowMap.needsUpdate = true;
  }

  getQualityMode() {
    return this._qualityMode;
  }

  getPerfStats() {
    return {
      fps: this._fps,
      frameMs: this._frameMs,
      dpr: this._activeDpr,
      calls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      quality: this._qualityMode,
    };
  }

  /**
   * Bakes a sky-to-ground PMREM environment cubemap matching the active weather preset
   * so automotive paint, water, glass facades, and wet monsoon roads reflect real sky light.
   */
  rebuildEnvironment(preset = WEATHER_PRESETS.sunny) {
    const envScene = new THREE.Scene();
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(20, 16, 12),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: {
          uTop: { value: new THREE.Vector3(...preset.envTop) },
          uHorizon: { value: new THREE.Vector3(...preset.envHorizon) },
          uGround: { value: new THREE.Vector3(...preset.envGround) },
          uSunDir: { value: preset.sunOffset.clone().normalize() },
          uSunCol: { value: new THREE.Color(preset.sunColor) },
          uNight: { value: preset.nightFactor },
        },
        vertexShader: `varying vec3 vPos; void main() { vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `
          uniform vec3 uTop;
          uniform vec3 uHorizon;
          uniform vec3 uGround;
          uniform vec3 uSunDir;
          uniform vec3 uSunCol;
          uniform float uNight;
          varying vec3 vPos;
          void main() {
            vec3 dir = normalize(vPos);
            float y = dir.y;
            vec3 sky = mix(uHorizon, uTop, pow(clamp(y, 0.0, 1.0), 0.65));
            float sunSpec = pow(max(dot(dir, uSunDir), 0.0), 18.0) * (1.0 - uNight * 0.85);
            sky += uSunCol * sunSpec * 0.85;
            vec3 col = y >= 0.0 ? sky : mix(uHorizon * 0.85, uGround, clamp(-y * 2.2, 0.0, 1.0));
            gl_FragColor = vec4(col * 0.65, 1.0);
          }
        `,
      })
    );
    envScene.add(skyDome);
    const nextRT = this._pmrem.fromScene(envScene, 0.04);
    if (!this._isInteriorMode) {
      this.scene.environment = nextRT.texture;
    }
    if (this._envRT) this._envRT.dispose();
    this._envRT = nextRT;
  }

  _getInteriorEnvironment() {
    if (this._interiorEnvRT) return this._interiorEnvRT.texture;
    const envScene = new THREE.Scene();
    const roomDome = new THREE.Mesh(
      new THREE.SphereGeometry(20, 14, 10),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        vertexShader: `varying vec3 vPos; void main() { vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `
          varying vec3 vPos;
          void main() {
            float y = normalize(vPos).y;
            vec3 ceilCol = vec3(0.38, 0.36, 0.32);
            vec3 wallCol = vec3(0.24, 0.22, 0.20);
            vec3 floorCol = vec3(0.10, 0.09, 0.08);
            vec3 col = y >= 0.0
              ? mix(wallCol, ceilCol, smoothstep(0.0, 0.8, y))
              : mix(wallCol, floorCol, smoothstep(0.0, 0.7, -y));
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      })
    );
    envScene.add(roomDome);
    this._interiorEnvRT = this._pmrem.fromScene(envScene, 0.05);
    return this._interiorEnvRT.texture;
  }

  /**
   * Moves the directional shadow frustum on a 4m quantized grid along the active sun vector.
   */
  updateShadowTarget(x, z) {
    const sx = Math.round(x / 4) * 4;
    const sz = Math.round(z / 4) * 4;
    const presetId = this.weather ? this.weather.currentPresetId : 'sunny';
    if (
      sx === this._lastShadowAnchor.x &&
      sz === this._lastShadowAnchor.z &&
      presetId === this._lastShadowAnchor.presetId
    ) {
      return;
    }
    this._lastShadowAnchor.x = sx;
    this._lastShadowAnchor.z = sz;
    this._lastShadowAnchor.presetId = presetId;
    const anchor = this.weather ? this.weather.sunAnchor : new THREE.Vector3(48, 56, 38);
    this.sunLight.target.position.set(sx, 0, sz);
    this.sunLight.position.set(sx + anchor.x, anchor.y, sz + anchor.z);
    this.renderer.shadowMap.needsUpdate = true;
  }

  /**
   * Adjusts sky, fog, and sun intensity for exterior, courtyard, or interior scenes.
   */
  setEnvironmentMode(mode) {
    this._envMode = mode;
    this._isInteriorMode = mode === 'interior';
    if (mode === 'interior') {
      this.weather.setInteriorMode(true);
      this.scene.background = new THREE.Color(0x161b24);
      this.scene.fog = null;
      this.scene.environment = this._getInteriorEnvironment();
      this.hemiLight.color.setHex(0xfef3e2);
      this.hemiLight.groundColor.setHex(0x3a3228);
      this.hemiLight.intensity = 0.56;
      this.sunLight.intensity = 0.36;
      this.renderer.toneMappingExposure = 0.90;
      if (this.bloomPass) {
        this.bloomPass.strength = 0.09;
        this.bloomPass.threshold = 1.65;
      }
    } else if (mode === 'courtyard') {
      this.weather.setInteriorMode(false);
      this.scene.fog = null;
      if (this._envRT) this.scene.environment = this._envRT.texture;
      this.hemiLight.intensity = Math.min(this.hemiLight.intensity, 0.48);
      if (this.bloomPass) {
        this.bloomPass.strength = 0.10;
        this.bloomPass.threshold = 1.65;
      }
    } else {
      if (this._envRT) this.scene.environment = this._envRT.texture;
      this.weather.setInteriorMode(false);
    }
    this._lastShadowAnchor.presetId = '';
  }

  onUpdate(callback) {
    this.updateCallbacks.push(callback);
  }

  start() {
    if (this._running) return;
    this._running = true;
    this.clock.start();
    let lastWall = performance.now();

    const loop = () => {
      if (!this._running) return;
      this._rafId = requestAnimationFrame(loop);
      const now = performance.now();
      const rawMs = Math.max(0.1, now - lastWall);
      lastWall = now;
      const dt = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.elapsedTime;

      this.weather.update(dt, elapsed);

      for (let i = 0; i < this.updateCallbacks.length; i++) {
        this.updateCallbacks[i](dt, elapsed);
      }

      this._shadowUpdateElapsed += dt;
      if (this._shadowUpdateElapsed >= this._shadowInterval) {
        this.renderer.shadowMap.needsUpdate = true;
        this._shadowUpdateElapsed = 0;
      }

      if (this.composer) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }

      this._perfFrames++;
      this._perfAccum += rawMs;
      if (this._perfAccum >= 500) {
        this._fps = Math.round((this._perfFrames * 1000) / this._perfAccum);
        this._frameMs = +(this._perfAccum / this._perfFrames).toFixed(1);
        this._perfFrames = 0;
        this._perfAccum = 0;

        if (this._qualityMode === 'auto') {
          if (this._fps < 50) {
            this._lowFpsStreak++;
            this._highFpsStreak = 0;
            if (this._lowFpsStreak >= 2) {
              if (this._activeDpr > 1.0) {
                this._activeDpr = Math.max(0.85, +(this._activeDpr - 0.15).toFixed(2));
                this.renderer.setPixelRatio(this._activeDpr);
              } else if (this.sunLight.shadow.mapSize.width > 512) {
                this._setShadowMapSize(512);
                this._shadowInterval = 0.22;
              }
              this._lowFpsStreak = 0;
            }
          } else if (this._fps >= 58) {
            this._lowFpsStreak = 0;
            this._highFpsStreak++;
            if (this._highFpsStreak >= 8 && this._activeDpr < this._nativeDpr) {
              this._activeDpr = Math.min(this._nativeDpr, +(this._activeDpr + 0.1).toFixed(2));
              this.renderer.setPixelRatio(this._activeDpr);
              this._highFpsStreak = 0;
            }
          } else {
            this._lowFpsStreak = 0;
          }
        }

        if (this.onPerfUpdate) {
          this.onPerfUpdate(this.getPerfStats());
        }
      }
    };

    loop();
  }

  _onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.setSize(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)));
    }
  }

  dispose() {
    this._running = false;
    if (this._rafId) cancelAnimationFrame(this._rafId);
    window.removeEventListener('resize', this._onResize);
    if (this._envRT) this._envRT.dispose();
    if (this._interiorEnvRT) this._interiorEnvRT.dispose();
    this._pmrem.dispose();
    if (this.composer) this.composer.dispose();
    this.renderer.dispose();
  }
}
