import * as THREE from 'three';

/**
 * Core 3D Engine: Scene, Renderer, Sky, Lighting, and Game Loop.
 */
export class Engine {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);
    this.scene.fog = new THREE.FogExp2(0xc9e6ff, 0.0042);

    this.camera = new THREE.PerspectiveCamera(
      58,
      window.innerWidth / window.innerHeight,
      0.1,
      450
    );

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    container.appendChild(this.renderer.domElement);

    this._setupLighting();
    this._setupSkyDome();

    this.updateCallbacks = [];
    this.clock = new THREE.Clock();
    this._running = false;
    this._rafId = null;

    this._onResize = this._onResize.bind(this);
    window.addEventListener('resize', this._onResize);
  }

  _setupLighting() {
    this.hemiLight = new THREE.HemisphereLight(0xdff2ff, 0x4f6b3a, 0.85);
    this.hemiLight.position.set(0, 60, 0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff5e0, 1.85);
    this.sunLight.position.set(45, 72, 40);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 200;
    const d = 75;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
  }

  _setupSkyDome() {
    const skyGeo = new THREE.SphereGeometry(260, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x3a82d6) },
        bottomColor: { value: new THREE.Color(0xd7ecff) },
        offset: { value: 18 },
        exponent: { value: 0.65 },
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        uniform float offset;
        uniform float exponent;
        varying vec3 vWorldPosition;
        void main() {
          float h = normalize(vWorldPosition + vec3(0.0, offset, 0.0)).y;
          gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0);
        }
      `,
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyDome);
  }

  /**
   * Adjusts sky, fog, and sun intensity for exterior vs interior scenes.
   */
  setEnvironmentMode(mode) {
    if (mode === 'interior') {
      this.skyDome.visible = false;
      this.scene.background = new THREE.Color(0xdbe7f2);
      this.scene.fog = new THREE.FogExp2(0xdbe7f2, 0.0022);
      this.hemiLight.intensity = 1.65;
      this.sunLight.intensity = 0.55;
    } else if (mode === 'courtyard') {
      this.skyDome.visible = true;
      this.scene.background = new THREE.Color(0x87ceeb);
      this.scene.fog = new THREE.FogExp2(0xc9e6ff, 0.0025);
      this.hemiLight.intensity = 0.95;
      this.sunLight.intensity = 1.65;
    } else {
      this.skyDome.visible = true;
      this.scene.background = new THREE.Color(0x87ceeb);
      this.scene.fog = new THREE.FogExp2(0xc9e6ff, 0.0042);
      this.hemiLight.intensity = 0.85;
      this.sunLight.intensity = 1.85;
    }
  }

  onUpdate(callback) {
    this.updateCallbacks.push(callback);
  }

  start() {
    if (this._running) return;
    this._running = true;
    this.clock.start();

    const loop = () => {
      if (!this._running) return;
      this._rafId = requestAnimationFrame(loop);
      const dt = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.elapsedTime;

      for (let i = 0; i < this.updateCallbacks.length; i++) {
        this.updateCallbacks[i](dt, elapsed);
      }

      this.renderer.render(this.scene, this.camera);
    };

    loop();
  }

  _onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  dispose() {
    this._running = false;
    if (this._rafId) cancelAnimationFrame(this._rafId);
    window.removeEventListener('resize', this._onResize);
    this.renderer.dispose();
  }
}
