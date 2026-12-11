import * as THREE from 'three';
import { VEHICLE_CATALOG, resolveVehicleProfile } from './vehicleCatalog.js';
import { buildVehicleModel } from './vehicleModels.js';
import { setSubtreeCastShadow } from '../core/optimizer.js';
import { createRealisticMotorbike, createRealisticScooter } from '../world/parkingLot.js';

export class DrivableVehicleManager {
  constructor(scene, camera, collisionManager) {
    this.scene = scene;
    this.camera = camera;
    this.collisionManager = collisionManager;
    this.vehicles = [];
    this.activeVehicle = null;
    this.group = new THREE.Group();
    this.group.name = 'DrivableVehicles';
    scene.add(this.group);

    this.keys = {};
    this.cameraMode = 'chase'; // 'chase' | 'hood' | 'cockpit'
    this.aiBusManager = null;
    this.audioManager = null;
    this._camInitialized = false;
    this._camTarget = new THREE.Vector3();
    this._camPos = new THREE.Vector3();
    this._upAxis = new THREE.Vector3(0, 1, 0);
    this._tmpVec1 = new THREE.Vector3();
    this._tmpVec2 = new THREE.Vector3();
    this._tmpVec3 = new THREE.Vector3();
    this._tmpFwd = new THREE.Vector3();
    this._tmpRight = new THREE.Vector3();
    this._tmpNextPos = new THREE.Vector3();
    this._tmpBeforeCol = new THREE.Vector3();
    this._tmpEuler = new THREE.Euler(0, 0, 0, 'YXZ');
    this._lookOffsetYaw = 0;
    this._lookOffsetPitch = 0;
    this._indClock = 0;

    // Shared active vehicle headlight spots (zero scene overhead when off!)
    this._headlightSpots = [0, 1].map(() => {
      const spot = new THREE.SpotLight(0xf8fafc, 0, 56, Math.PI / 5.2, 0.45, 1.35);
      spot.castShadow = false;
      spot.target.position.set(0, 0, 10);
      scene.add(spot);
      scene.add(spot.target);
      return spot;
    });

    // Pooled Tyre Skid Marks & Road Dust/Exhaust Particles (GPU instanced for 60 FPS)
    this._initEffectsPools();

    this._onKeyDown = (e) => {
      this.keys[e.code] = true;
    };
    this._onKeyUp = (e) => {
      this.keys[e.code] = false;
    };
    this._onMouseMove = (e) => {
      if (!this.activeVehicle || this.cameraMode !== 'cockpit') return;
      if (e.buttons === 1 || e.buttons === 2) {
        this._lookOffsetYaw = THREE.MathUtils.clamp(this._lookOffsetYaw - e.movementX * 0.0032, -1.15, 1.15);
        this._lookOffsetPitch = THREE.MathUtils.clamp(this._lookOffsetPitch - e.movementY * 0.0025, -0.35, 0.45);
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
      window.addEventListener('mousemove', this._onMouseMove);
    }
  }

  _initEffectsPools() {
    // 1. Skid marks pool (220 asphalt rubber quads)
    this._maxSkids = 220;
    this._skidIdx = 0;
    const skidGeo = new THREE.PlaneGeometry(0.24, 0.72);
    skidGeo.rotateX(-Math.PI / 2);
    const skidMat = new THREE.MeshBasicMaterial({
      color: 0x0b0e14,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    this._skidMesh = new THREE.InstancedMesh(skidGeo, skidMat, this._maxSkids);
    this._skidMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this._skidMesh.frustumCulled = false;
    const zeroM = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < this._maxSkids; i++) this._skidMesh.setMatrixAt(i, zeroM);
    this.group.add(this._skidMesh);
    this._skidDummy = new THREE.Object3D();

    // 2. Dust & Exhaust Smoke Puff pool (120 soft puffs)
    this._maxDust = 120;
    this._dustIdx = 0;
    this._dustStates = Array.from({ length: this._maxDust }, () => ({
      active: false,
      life: 0,
      maxLife: 0.65,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      size: 0.25,
    }));
    const dustGeo = new THREE.IcosahedronGeometry(0.22, 1);
    const dustMat = new THREE.MeshBasicMaterial({
      color: 0xd6d3cb,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    this._dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, this._maxDust);
    this._dustMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this._dustMesh.frustumCulled = false;
    for (let i = 0; i < this._maxDust; i++) this._dustMesh.setMatrixAt(i, zeroM);
    this.group.add(this._dustMesh);
    this._dustDummy = new THREE.Object3D();
  }

  _emitSkid(x, z, rotY) {
    this._skidDummy.position.set(x, 0.029, z);
    this._skidDummy.rotation.set(0, rotY, 0);
    this._skidDummy.scale.set(1, 1, 1);
    this._skidDummy.updateMatrix();
    this._skidMesh.setMatrixAt(this._skidIdx, this._skidDummy.matrix);
    this._skidIdx = (this._skidIdx + 1) % this._maxSkids;
    this._skidMesh.instanceMatrix.needsUpdate = true;
  }

  _emitDust(x, y, z, vx, vy, vz, size = 0.32) {
    const s = this._dustStates[this._dustIdx];
    s.active = true;
    s.life = 0;
    s.maxLife = 0.55 + Math.random() * 0.35;
    s.pos.set(x, y, z);
    s.vel.set(vx, vy, vz);
    s.size = size;
    this._dustIdx = (this._dustIdx + 1) % this._maxDust;
  }

  _updateEffects(dt) {
    let dirty = false;
    for (let i = 0; i < this._maxDust; i++) {
      const s = this._dustStates[i];
      if (!s.active) continue;
      dirty = true;
      s.life += dt;
      if (s.life >= s.maxLife) {
        s.active = false;
        this._dustDummy.scale.set(0, 0, 0);
      } else {
        const t = s.life / s.maxLife;
        s.pos.addScaledVector(s.vel, dt);
        s.vel.multiplyScalar(0.95);
        const sc = s.size * (0.65 + t * 2.1) * (1 - t * 0.45);
        this._dustDummy.position.copy(s.pos);
        this._dustDummy.scale.set(sc, sc * 0.85, sc);
      }
      this._dustDummy.updateMatrix();
      this._dustMesh.setMatrixAt(i, this._dustDummy.matrix);
    }
    if (dirty) this._dustMesh.instanceMatrix.needsUpdate = true;
  }

  setAIBusManager(aiBusManager) {
    this.aiBusManager = aiBusManager;
  }

  setAudioManager(audioManager) {
    this.audioManager = audioManager;
  }

  _createVehicleRecord(spawn) {
    const archetypeId = spawn.archetype || spawn.type || 'sports_sedan';
    const profile = resolveVehicleProfile(archetypeId);
    const {
      root,
      tiltGroup,
      wheels,
      frontPivots,
      steeringWheel = null,
      clusterCtrl = null,
      lightRefs = null,
      seats = profile.seats,
      headlightAnchors = null,
    } = spawn.built;

    root.position.set(spawn.x, 0, spawn.z);
    root.rotation.y = spawn.ry || 0;
    this.group.add(root);

    return {
      type: spawn.type || archetypeId,
      archetypeId: profile.id,
      name: spawn.name || profile.name,
      category: profile.category,
      profile,
      root,
      tiltGroup,
      wheels: wheels || [],
      frontPivots: frontPivots || [],
      steeringWheel,
      clusterCtrl,
      lightRefs,
      seats: seats || profile.seats || [{ label: 'Driver Seat', offset: [0, 0.5, 0], eyeOffset: [0, 1.1, 0.2] }],
      seatIndex: 0,
      headlightAnchors,
      position: root.position,
      rotY: spawn.ry || 0,
      speed: 0,
      prevSpeed: 0,
      latVel: 0,
      steerAngle: 0,
      angVel: 0,
      wheelSpin: 0,
      leanAngle: 0,
      pitchAngle: 0,
      pitchVel: 0,
      rollAngle: 0,
      rollVel: 0,
      heaveOffset: 0,
      heaveVel: 0,
      engineOn: true,
      headlightsOn: false,
      indicator: 0, // -1 left, 0 off, 1 right, 2 hazard
      turnedWhileIndicating: false,
      rpmNorm: 0.14,
      gearLabel: 'N',
      skidTimer: 0,
      dustTimer: 0,
    };
  }

  registerFromParking(spawns) {
    spawns.forEach((sp) => {
      const rec = this._createVehicleRecord(sp);
      this.vehicles.push(rec);
    });
  }

  /**
   * Dynamically spawn any vehicle archetype near the player on open ground.
   */
  spawnVehicle(archetypeId, colorHex, player, autoEnter = false) {
    const profile = resolveVehicleProfile(archetypeId);
    let built;
    if (profile.id === 'bike') {
      built = createRealisticMotorbike(colorHex ?? profile.colors[0].hex);
      built.seats = profile.seats;
      built.headlightAnchors = [[0, 0.88, 0.78]];
    } else if (profile.id === 'scooter') {
      built = createRealisticScooter(colorHex ?? profile.colors[0].hex);
      built.seats = profile.seats;
      built.headlightAnchors = [[0, 0.84, 0.58]];
    } else {
      built = buildVehicleModel(profile.id, { colorHex });
    }

    let spawnX = 0;
    let spawnZ = 22;
    let spawnRy = 0;

    if (player && player.position) {
      const baseAngle = player.mesh ? player.mesh.rotation.y : 0;
      const candidateAngles = [0, 0.65, -0.65, 1.3, -1.3, Math.PI, 2.2, -2.2];
      const radii = [5.2, 7.2, 9.5];
      let found = false;

      for (const rad of radii) {
        if (found) break;
        for (const offsetAng of candidateAngles) {
          const ang = baseAngle + offsetAng;
          const cx = player.position.x + Math.sin(ang) * rad;
          const cz = player.position.z + Math.cos(ang) * rad;
          const checkPos = new THREE.Vector3(cx, 0, cz);
          const before = checkPos.clone();
          if (this.collisionManager) {
            this.collisionManager.resolvePlayer(checkPos, profile.colliderRadius + 0.35, 2.0);
          }
          const shifted = Math.hypot(checkPos.x - before.x, checkPos.z - before.z);
          if (shifted < 0.35 && this._isSpotClearOfVehicles(cx, cz, profile.colliderRadius + 0.5)) {
            spawnX = cx;
            spawnZ = cz;
            spawnRy = baseAngle;
            found = true;
            break;
          }
        }
      }
      if (!found) {
        spawnX = player.position.x + Math.sin(baseAngle) * 5.2;
        spawnZ = player.position.z + Math.cos(baseAngle) * 5.2;
        spawnRy = baseAngle;
      }
    }

    const rec = this._createVehicleRecord({
      type: profile.id,
      archetype: profile.id,
      name: profile.name,
      x: spawnX,
      z: spawnZ,
      ry: spawnRy,
      built,
    });
    this.vehicles.push(rec);

    if (autoEnter && player) {
      if (this.activeVehicle) this.exitVehicle(player);
      this.enterVehicle(rec, player);
    }

    return rec;
  }

  _isSpotClearOfVehicles(x, z, radius) {
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (Math.hypot(x - v.position.x, z - v.position.z) < radius + v.profile.colliderRadius) {
        return false;
      }
    }
    return true;
  }

  setVisible(visible) {
    this.group.visible = visible;
    if (!visible) {
      this._headlightSpots.forEach((s) => {
        s.intensity = 0;
      });
    }
  }

  findNearestVehicle(playerPos, maxDist = 4.6) {
    let best = null;
    let bestD = maxDist;
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      const d = Math.hypot(v.position.x - playerPos.x, v.position.z - playerPos.z);
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }
    return best;
  }

  enterVehicle(v, player) {
    if (this.activeVehicle) return;
    this.activeVehicle = v;
    v.seatIndex = 0;
    v.engineOn = true;
    this.cameraMode = 'chase';
    this._lookOffsetYaw = 0;
    this._lookOffsetPitch = 0;

    player.setEnabled(false);
    player.setDrivingPose(v.type, true);
    player.setHidden(false);
    this._syncPlayerToSeat(v, player);

    this._camInitialized = false;
    if (this.audioManager?.playIgnition) {
      this.audioManager.playIgnition(v.profile.audioProfile);
    }
  }

  exitVehicle(player) {
    const v = this.activeVehicle;
    if (!v) return;
    v.speed *= 0.25;
    v.latVel = 0;
    v.tiltGroup.rotation.z = 0;
    v.tiltGroup.rotation.x = 0;
    this._headlightSpots.forEach((s) => {
      s.intensity = 0;
    });

    const side = new THREE.Vector3(-Math.cos(v.rotY), 0, Math.sin(v.rotY));
    const exitDist = v.profile.width * 0.5 + 1.05;
    const exitPos = v.position.clone().addScaledVector(side, exitDist);
    exitPos.y = 0;
    if (this.collisionManager) {
      this.collisionManager.resolvePlayer(exitPos, player.radius, player.height);
    }

    player.mesh.rotation.x = 0;
    player.mesh.rotation.z = 0;
    player.setDrivingPose(null);
    player.setHidden(false);
    player.teleport(new THREE.Vector3(exitPos.x, 0, exitPos.z), v.rotY);
    player.setEnabled(true);

    this.activeVehicle = null;
    this.cameraMode = 'chase';
  }

  cycleCamera(player) {
    if (!this.activeVehicle) return this.cameraMode;
    const order = ['chase', 'hood', 'cockpit'];
    const nextIdx = (order.indexOf(this.cameraMode) + 1) % order.length;
    this.cameraMode = order[nextIdx];
    this._lookOffsetYaw = 0;
    this._lookOffsetPitch = 0;

    if (player && player.setHidden) {
      player.setHidden(this.cameraMode === 'cockpit');
    }
    return this.cameraMode;
  }

  cycleSeat(player) {
    const v = this.activeVehicle;
    if (!v || !v.seats || v.seats.length <= 1) return null;
    v.seatIndex = (v.seatIndex + 1) % v.seats.length;
    this._lookOffsetYaw = 0;
    this._lookOffsetPitch = 0;
    if (player) this._syncPlayerToSeat(v, player);
    return v.seats[v.seatIndex];
  }

  toggleEngine() {
    const v = this.activeVehicle;
    if (!v) return false;
    v.engineOn = !v.engineOn;
    if (v.engineOn && this.audioManager?.playIgnition) {
      this.audioManager.playIgnition(v.profile.audioProfile);
    }
    return v.engineOn;
  }

  toggleHeadlights() {
    const v = this.activeVehicle;
    if (!v) return false;
    v.headlightsOn = !v.headlightsOn;
    return v.headlightsOn;
  }

  setIndicator(mode) {
    const v = this.activeVehicle;
    if (!v) return 0;
    if (mode === 'left') v.indicator = v.indicator === -1 ? 0 : -1;
    else if (mode === 'right') v.indicator = v.indicator === 1 ? 0 : 1;
    else if (mode === 'hazard') v.indicator = v.indicator === 2 ? 0 : 2;
    else v.indicator = 0;
    v.turnedWhileIndicating = false;
    return v.indicator;
  }

  honkHorn() {
    if (!this.activeVehicle) return;
    if (this.audioManager?.playHorn) {
      this.audioManager.playHorn(this.activeVehicle.profile.audioProfile);
    }
  }

  _syncPlayerToSeat(v, player) {
    if (!player) return;
    const seat = v.seats[v.seatIndex] || v.seats[0];
    const [sx, sy, sz] = seat.offset;
    this._tmpVec1.set(sx, sy, sz).applyAxisAngle(this._upAxis, v.rotY);
    player.position.copy(v.position).add(this._tmpVec1);
    player.mesh.position.copy(player.position);
    player.mesh.rotation.y = v.rotY;
    player.mesh.rotation.z = v.tiltGroup.rotation.z;
    player.mesh.rotation.x = v.tiltGroup.rotation.x;
  }

  _updateLightsAndCluster(v, isBraking, dt) {
    this._indClock += dt;
    const blinkOn = Math.floor(this._indClock * 2.4) % 2 === 0;

    if (v.lightRefs) {
      const { headMat, brakeLights, revMat, leftIndMat, rightIndMat, domeLampMat } = v.lightRefs;
      if (headMat) {
        headMat.emissiveIntensity = v.headlightsOn ? 2.4 : v.engineOn ? 1.05 : 0.25;
      }
      if (domeLampMat) {
        domeLampMat.emissiveIntensity = v.headlightsOn || this.cameraMode === 'cockpit' ? 0.85 : 0.35;
      }
      if (brakeLights) {
        brakeLights.forEach((m) => {
          if (m.material?.emissiveIntensity !== undefined) {
            m.material.emissiveIntensity = isBraking ? 2.4 : v.headlightsOn ? 1.1 : 0.65;
          }
        });
      }
      if (revMat) {
        revMat.emissiveIntensity = v.speed < -0.35 ? 2.0 : 0.0;
      }
      const leftActive = (v.indicator === -1 || v.indicator === 2) && blinkOn;
      const rightActive = (v.indicator === 1 || v.indicator === 2) && blinkOn;
      if (leftIndMat) leftIndMat.emissiveIntensity = leftActive ? 2.2 : 0.05;
      if (rightIndMat) rightIndMat.emissiveIntensity = rightActive ? 2.2 : 0.05;
    } else if (v.tiltGroup?.userData?.brakeLights) {
      v.tiltGroup.userData.brakeLights.forEach((m) => {
        if (m.material?.emissiveIntensity !== undefined) {
          m.material.emissiveIntensity = isBraking ? 2.3 : 0.7;
        }
      });
    }

    // Update live speedometer & tachometer canvas inside cockpit!
    if (v.clusterCtrl) {
      v.clusterCtrl.update(
        Math.abs(v.speed) * 3.6,
        v.rpmNorm,
        v.gearLabel,
        (v.indicator === -1 || v.indicator === 2) && blinkOn,
        (v.indicator === 1 || v.indicator === 2) && blinkOn,
        v.headlightsOn
      );
    }

    // Update real SpotLights ONLY when headlights are toggled ON on the active vehicle
    const fwd = this._tmpVec1.set(Math.sin(v.rotY), 0, Math.cos(v.rotY));
    const anchors = v.headlightAnchors || [
      [-0.65, 0.65, 2.1],
      [0.65, 0.65, 2.1],
    ];
    for (let idx = 0; idx < this._headlightSpots.length; idx++) {
      const spot = this._headlightSpots[idx];
      if (!v.headlightsOn || !v.engineOn) {
        spot.intensity = 0;
        continue;
      }
      const a = anchors[idx % anchors.length];
      this._tmpVec2.set(a[0], a[1], a[2]).applyAxisAngle(this._upAxis, v.rotY).add(v.position);
      spot.position.copy(this._tmpVec2);
      spot.target.position.copy(this._tmpVec2).addScaledVector(fwd, 24);
      spot.target.position.y -= 1.2;
      spot.target.updateMatrixWorld();
      spot.intensity = v.archetypeId === 'bus' ? 55 : 42;
    }
  }

  _computeGearAndRpm(v) {
    const p = v.profile;
    const absSpeed = Math.abs(v.speed);
    if (!v.engineOn) {
      v.gearLabel = 'P';
      v.rpmNorm = 0.04;
      return;
    }
    if (v.speed < -0.35) {
      v.gearLabel = 'R';
      v.rpmNorm = Math.min(0.95, 0.22 + (absSpeed / (p.reverseSpeed || 9)) * 0.68);
      return;
    }
    if (absSpeed < 0.35) {
      v.gearLabel = 'N';
      v.rpmNorm = 0.14;
      return;
    }
    if (p.gears <= 1) {
      v.gearLabel = 'D';
      v.rpmNorm = Math.min(0.98, 0.16 + (absSpeed / p.maxSpeed) * 0.8);
      return;
    }
    const gearSpan = p.maxSpeed / p.gears;
    const gear = Math.min(p.gears, Math.floor(absSpeed / gearSpan) + 1);
    const inGearRatio = (absSpeed - (gear - 1) * gearSpan) / gearSpan;
    v.gearLabel = String(gear);
    v.rpmNorm = THREE.MathUtils.clamp(0.32 + inGearRatio * 0.62, 0.2, 0.98);
  }

  /**
   * Resolves dynamic impacts between player's driven vehicle and other parked vehicles or AI buses.
   */
  _resolveDynamicVehicleCollisions(v) {
    const r1 = v.profile.colliderRadius;
    const m1 = v.profile.mass || 1500;

    // 1. Versus other parked / drivable vehicles
    for (let i = 0; i < this.vehicles.length; i++) {
      const other = this.vehicles[i];
      if (other === v) continue;
      const rSum = r1 + other.profile.colliderRadius;
      const dx = v.position.x - other.position.x;
      const dz = v.position.z - other.position.z;
      const d = Math.hypot(dx, dz);
      if (d < rSum && d > 0.001) {
        const nx = dx / d;
        const nz = dz / d;
        const overlap = rSum - d;
        const m2 = other.profile.mass || 1500;
        const w1 = m2 / (m1 + m2);
        const w2 = m1 / (m1 + m2);
        v.position.x += nx * overlap * w1;
        v.position.z += nz * overlap * w1;
        other.position.x -= nx * overlap * w2 * 0.55;
        other.position.z -= nz * overlap * w2 * 0.55;
        other.root.position.copy(other.position);
        v.speed *= -0.28;
        v.rollVel += (Math.random() - 0.5) * 0.35;
      }
    }

    // 2. Versus moving AI VIT Campus Vehicles (Buses, Shuttles, Taxis & Auto Rickshaws)
    if (this.aiBusManager && this.aiBusManager.buses) {
      for (let i = 0; i < this.aiBusManager.buses.length; i++) {
        const bus = this.aiBusManager.buses[i];
        const rSum = r1 + (bus.collisionRadius ?? 2.95);
        const dx = v.position.x - bus.position.x;
        const dz = v.position.z - bus.position.z;
        const d = Math.hypot(dx, dz);
        if (d < rSum && d > 0.001) {
          const nx = dx / d;
          const nz = dz / d;
          v.position.x += nx * (rSum - d);
          v.position.z += nz * (rSum - d);
          v.speed *= -0.35;
          v.pitchVel += 0.28;
        }
      }
    }
  }

  update(dt, player) {
    this._updateEffects(dt);

    const refPos = this.activeVehicle?.position || player?.position;
    // Passive update for idle vehicles + distance visibility & shadow culling
    for (let i = 0; i < this.vehicles.length; i++) {
      const veh = this.vehicles[i];
      if (veh !== this.activeVehicle) {
        if (refPos) {
          const dist = Math.hypot(veh.position.x - refPos.x, veh.position.z - refPos.z);
          veh.root.visible = dist < 75;
          const wantShadow = dist < 26;
          if (veh._shadowActive !== wantShadow) {
            veh._shadowActive = wantShadow;
            setSubtreeCastShadow(veh.root, wantShadow);
          }
          if (!veh.root.visible) {
            veh.speed *= Math.max(0, 1 - 2.8 * dt);
            continue;
          }
        }
        veh.speed *= Math.max(0, 1 - 2.8 * dt);
        veh.tiltGroup.rotation.x *= Math.max(0, 1 - 6 * dt);
        veh.tiltGroup.rotation.z *= Math.max(0, 1 - 6 * dt);
        veh.tiltGroup.position.y *= Math.max(0, 1 - 6 * dt);
      } else {
        veh.root.visible = true;
        if (veh._shadowActive !== true) {
          veh._shadowActive = true;
          setSubtreeCastShadow(veh.root, true);
        }
      }
    }

    const v = this.activeVehicle;
    if (!v) return null;

    const clampedDt = Math.min(dt, 0.05);
    const p = v.profile;

    const fwdKey = this.keys['KeyW'] || this.keys['ArrowUp'];
    const backKey = this.keys['KeyS'] || this.keys['ArrowDown'];
    const leftKey = this.keys['KeyA'] || this.keys['ArrowLeft'];
    const rightKey = this.keys['KeyD'] || this.keys['ArrowRight'];
    const handbrake = this.keys['Space'];

    if (!v.engineOn && fwdKey) {
      v.engineOn = true;
      if (this.audioManager?.playIgnition) this.audioManager.playIgnition(p.audioProfile);
    }

    v.prevSpeed = v.speed;

    // 1. Longitudinal Torque, Reverse, Braking & Aerodynamic Drag
    if (fwdKey && v.engineOn) {
      const speedRatio = Math.max(0, v.speed / p.maxSpeed);
      const torqueCurve = 1.0 - speedRatio * 0.42; // Strong low-end pull tapering smoothly near top speed
      v.speed += p.accel * torqueCurve * clampedDt;
    } else if (backKey) {
      if (v.speed > 0.6) {
        v.speed -= p.brakeForce * clampedDt;
      } else if (v.engineOn) {
        v.speed -= p.accel * 0.58 * clampedDt;
      }
    } else {
      const dragDecel = p.drag * (1 + Math.abs(v.speed) * 0.035) * clampedDt;
      if (Math.abs(v.speed) <= dragDecel) v.speed = 0;
      else v.speed -= Math.sign(v.speed) * dragDecel;
    }

    if (handbrake) {
      const hb = p.brakeForce * 1.45 * clampedDt;
      if (Math.abs(v.speed) <= hb) v.speed = 0;
      else v.speed -= Math.sign(v.speed) * hb;
    }

    v.speed = THREE.MathUtils.clamp(v.speed, -(p.reverseSpeed || 9), p.maxSpeed);

    // 2. Speed-Sensitive Steering + Auto-Cancel Turn Signals
    const steerInput = (leftKey ? 1 : 0) - (rightKey ? 1 : 0);
    const maxSteerAtSpeed = p.maxSteer * (1.0 - 0.38 * Math.min(1, Math.abs(v.speed) / p.maxSpeed));
    const targetSteer = steerInput * maxSteerAtSpeed;
    v.steerAngle = THREE.MathUtils.lerp(v.steerAngle, targetSteer, Math.min(1, 10.5 * clampedDt));

    if (v.indicator === -1 || v.indicator === 1) {
      if (Math.sign(steerInput) === -v.indicator && Math.abs(v.steerAngle) > 0.22) {
        v.turnedWhileIndicating = true;
      } else if (v.turnedWhileIndicating && Math.abs(v.steerAngle) < 0.08 && Math.abs(v.speed) > 2.5) {
        v.indicator = 0;
        v.turnedWhileIndicating = false;
      }
    }

    // 3. Heading & Tire Slip / Lateral Drift Kinematics
    let turnRate = 0;
    if (Math.abs(v.speed) > 0.25) {
      const dir = Math.sign(v.speed);
      const speedFactor = Math.min(1, Math.abs(v.speed) / 4.2);
      const handbrakeTurnBoost = handbrake ? 1.28 : 1.0;
      turnRate = v.steerAngle * p.turnSpeed * dir * speedFactor * handbrakeTurnBoost;
      v.rotY += turnRate * clampedDt;
    }
    v.angVel = turnRate;

    // Centrifugal lateral slip when cornering hard or pulling handbrake
    const centrifugalG = v.speed * turnRate;
    const isDrifting = (handbrake && Math.abs(v.speed) > 6.5) || Math.abs(centrifugalG) > 13.5;
    const activeGrip = isDrifting ? p.driftGrip : p.grip;
    v.latVel += (centrifugalG * 0.45 - v.latVel * activeGrip) * clampedDt;
    v.latVel = THREE.MathUtils.clamp(v.latVel, -11, 11);

    const fwdVec = this._tmpFwd.set(Math.sin(v.rotY), 0, Math.cos(v.rotY));
    const rightVec = this._tmpRight.set(Math.cos(v.rotY), 0, -Math.sin(v.rotY));
    const nextPos = this._tmpNextPos
      .copy(v.position)
      .addScaledVector(fwdVec, v.speed * clampedDt)
      .addScaledVector(rightVec, v.latVel * clampedDt);

    // 4. Terrain / Subway Ramp Elevation & Obstacle / Dynamic Vehicle Collisions
    if (this.collisionManager) {
      nextPos.y = this.collisionManager.getGroundHeight(nextPos.x, nextPos.z, v.position.y);
    }
    const beforeCollision = this._tmpBeforeCol.copy(nextPos);
    if (this.collisionManager) {
      this.collisionManager.resolvePlayer(nextPos, p.colliderRadius, Math.min(2.2, p.height));
      nextPos.y = this.collisionManager.getGroundHeight(nextPos.x, nextPos.z, nextPos.y);
    }
    const impactDist = Math.hypot(nextPos.x - beforeCollision.x, nextPos.z - beforeCollision.z);
    if (impactDist > 0.06 && Math.abs(v.speed) > 1.5) {
      // Bounce / deflect along obstacle face
      const impNormX = (nextPos.x - beforeCollision.x) / impactDist;
      const impNormZ = (nextPos.z - beforeCollision.z) / impactDist;
      const alignment = Math.abs(impNormX * fwdVec.x + impNormZ * fwdVec.z);
      if (alignment > 0.55) {
        v.speed *= -0.26;
        v.pitchVel += Math.sign(v.speed || -1) * 0.35;
      } else {
        v.speed *= 0.88;
      }
    }

    v.position.copy(nextPos);
    this._resolveDynamicVehicleCollisions(v);

    v.root.position.copy(v.position);
    v.root.rotation.y = v.rotY;

    // 5. 4-Corner Spring-Damper Suspension (Pitch, Roll, Road Heave) + Bike Lean
    const longAccel = (v.speed - v.prevSpeed) / Math.max(0.008, clampedDt);
    const targetPitch = THREE.MathUtils.clamp(-longAccel * p.pitchFactor * 0.09, -0.09, 0.09);
    const targetRoll = THREE.MathUtils.clamp(centrifugalG * p.rollFactor * 0.08, -0.14, 0.14);
    const roadMicroBump = Math.sin(v.wheelSpin * 2.3) * Math.min(1, Math.abs(v.speed) / 14) * p.heaveAmp * 0.28;

    const kS = p.suspStiffness || 25;
    const kD = p.suspDamping || 6.0;
    v.pitchVel += ((targetPitch - v.pitchAngle) * kS - v.pitchVel * kD) * clampedDt;
    v.pitchAngle += v.pitchVel * clampedDt;
    v.rollVel += ((targetRoll - v.rollAngle) * kS - v.rollVel * kD) * clampedDt;
    v.rollAngle += v.rollVel * clampedDt;
    v.heaveVel += ((roadMicroBump - v.heaveOffset) * (kS * 1.4) - v.heaveVel * kD) * clampedDt;
    v.heaveOffset += v.heaveVel * clampedDt;

    let targetSlopePitch = 0;
    if (this.collisionManager) {
      const yAhead = this.collisionManager.getGroundHeight(
        v.position.x + fwdVec.x * 1.1,
        v.position.z + fwdVec.z * 1.1,
        v.position.y
      );
      const yBehind = this.collisionManager.getGroundHeight(
        v.position.x - fwdVec.x * 1.1,
        v.position.z - fwdVec.z * 1.1,
        v.position.y
      );
      targetSlopePitch = THREE.MathUtils.clamp(-Math.atan2(yAhead - yBehind, 2.2), -0.38, 0.38);
    }
    v.slopePitch = THREE.MathUtils.lerp(v.slopePitch || 0, targetSlopePitch, Math.min(1, 12.0 * clampedDt));

    v.tiltGroup.position.y = v.heaveOffset;
    if (v.type === 'bike' || v.type === 'scooter') {
      const targetLean = -v.steerAngle * Math.min(1, Math.abs(v.speed) / 11) * (p.leanAmount || 0.42);
      v.leanAngle = THREE.MathUtils.lerp(v.leanAngle, targetLean, Math.min(1, 9.0 * clampedDt));
      v.tiltGroup.rotation.z = v.leanAngle;
      v.tiltGroup.rotation.x = v.pitchAngle + v.slopePitch;
    } else {
      v.tiltGroup.rotation.x = v.pitchAngle + v.slopePitch;
      v.tiltGroup.rotation.z = v.rollAngle;
    }

    // 6. Wheel Spin, Front Steering & Cockpit Steering Wheel Rotation
    v.wheelSpin += (v.speed * clampedDt) / (p.wheelRadius || 0.33);
    v.wheels.forEach((w) => {
      // Note right-side wheels may have rotation.y = Math.PI -> handle cleanly using rotation.x sign
      const dirSign = Math.abs(w.rotation.y) > 1.5 ? -1 : 1;
      w.rotation.x = v.wheelSpin * dirSign;
    });
    v.frontPivots.forEach((fp) => {
      fp.rotation.y = v.steerAngle;
    });
    if (v.steeringWheel) {
      // Counter-rotate around Z for the cockpit wheel
      v.steeringWheel.rotation.z = v.steerAngle * 5.2;
    }

    // 7. Tyre Skid Marks, Dust Plumes & Exhaust Puffs
    const isBraking = (backKey && v.speed > 0.6) || handbrake;
    if ((isDrifting || (isBraking && Math.abs(v.speed) > 9)) && v.seats.length > 0) {
      v.skidTimer -= clampedDt;
      if (v.skidTimer <= 0) {
        v.skidTimer = 0.045;
        const rearAxle = -p.wheelBase * 0.46;
        const trackHalf = p.width * 0.42;
        if (v.type === 'bike' || v.type === 'scooter') {
          const rx = v.position.x + Math.sin(v.rotY) * rearAxle;
          const rz = v.position.z + Math.cos(v.rotY) * rearAxle;
          this._emitSkid(rx, rz, v.rotY);
        } else {
          [-trackHalf, trackHalf].forEach((tx) => {
            const wx = v.position.x + Math.cos(v.rotY) * tx + Math.sin(v.rotY) * rearAxle;
            const wz = v.position.z - Math.sin(v.rotY) * tx + Math.cos(v.rotY) * rearAxle;
            this._emitSkid(wx, wz, v.rotY);
            this._emitDust(wx, v.position.y + 0.14, wz, -fwdVec.x * 1.4, 0.9, -fwdVec.z * 1.4, 0.42);
          });
        }
      }
    } else if (Math.abs(v.speed) > 6.0) {
      v.dustTimer -= clampedDt;
      if (v.dustTimer <= 0) {
        v.dustTimer = 0.14;
        const rearAxle = -p.length * 0.44;
        const px = v.position.x + Math.sin(v.rotY) * rearAxle;
        const pz = v.position.z + Math.cos(v.rotY) * rearAxle;
        this._emitDust(px, v.position.y + 0.18, pz, -fwdVec.x * 0.9, 0.45, -fwdVec.z * 0.9, p.id === 'bus' ? 0.55 : 0.24);
      }
    }

    // 8. Compute Gear/RPM, Sync Lights & Player Seat, Update Camera
    this._computeGearAndRpm(v);
    this._updateLightsAndCluster(v, isBraking, clampedDt);
    this._syncPlayerToSeat(v, player);

    this._updateVehicleCamera(v, fwdVec, clampedDt);

    const activeSeat = v.seats[v.seatIndex] || v.seats[0];
    return {
      name: v.name,
      category: v.category,
      archetypeId: v.archetypeId,
      speedKmh: Math.round(Math.abs(v.speed) * 3.6),
      gear: v.gearLabel,
      rpmNorm: v.rpmNorm,
      cameraMode: this.cameraMode,
      seatLabel: activeSeat?.label || 'Driver',
      headlightsOn: v.headlightsOn,
      engineOn: v.engineOn,
      leftInd: v.indicator === -1 || v.indicator === 2,
      rightInd: v.indicator === 1 || v.indicator === 2,
      hazardOn: v.indicator === 2,
      isEV: p.audioProfile === 'ev',
      audioProfile: p.audioProfile,
    };
  }

  _updateVehicleCamera(v, fwdVec, dt) {
    const p = v.profile;

    if (this.cameraMode === 'cockpit') {
      const seat = v.seats[v.seatIndex] || v.seats[0];
      const [ex, ey, ez] = seat.eyeOffset || p.cockpitEye || [0, 1.1, 0.2];
      this._tmpEuler.set(v.pitchAngle * 0.5, v.rotY, v.tiltGroup.rotation.z * 0.65, 'YXZ');
      const eyeWorld = this._tmpVec1.set(ex, ey + v.heaveOffset, ez).applyEuler(this._tmpEuler).add(v.position);

      this._tmpEuler.set(
        this._lookOffsetPitch + v.pitchAngle * 0.25,
        v.rotY + this._lookOffsetYaw,
        0,
        'YXZ'
      );
      const lookTarget = this._tmpVec2.set(0, -0.02, 12).applyEuler(this._tmpEuler).add(eyeWorld);

      this.camera.position.copy(eyeWorld);
      this.camera.lookAt(lookTarget);
      this._camPos.copy(eyeWorld);
      this._camTarget.copy(lookTarget);
      this._camInitialized = true;
      return;
    }

    if (this.cameraMode === 'hood') {
      const [hx, hy, hz] = p.hoodCam || [0, 1.15, 0.9];
      const camPos = this._tmpVec1
        .set(hx, hy + v.heaveOffset, hz)
        .applyAxisAngle(this._upAxis, v.rotY)
        .add(v.position);
      const lookTarget = this._tmpVec2.copy(camPos).addScaledVector(fwdVec, 18);
      lookTarget.y -= 0.25;
      this.camera.position.copy(camPos);
      this.camera.lookAt(lookTarget);
      this._camPos.copy(camPos);
      this._camTarget.copy(lookTarget);
      this._camInitialized = true;
      return;
    }

    // Default: Smooth Chase Camera with Dynamic Speed Pull-back & Ray Clipping
    const speedRatio = Math.abs(v.speed) / p.maxSpeed;
    const dist = (p.chaseDist || 6.4) + speedRatio * 1.15;
    const height = p.chaseHeight || 2.5;
    const idealTarget = this._tmpVec1
      .set(v.position.x, v.position.y + height * 0.52, v.position.z)
      .addScaledVector(fwdVec, 1.8);
    const idealCamPos = this._tmpVec2
      .copy(v.position)
      .addScaledVector(fwdVec, -dist);
    idealCamPos.y += height;

    if (this.collisionManager) {
      this.collisionManager.clipCameraRay(idealTarget, idealCamPos, 0.5);
    }
    if (idealCamPos.y < v.position.y + 1.05) idealCamPos.y = v.position.y + 1.05;

    if (!this._camInitialized) {
      this._camPos.copy(idealCamPos);
      this._camTarget.copy(idealTarget);
      this._camInitialized = true;
    } else {
      const alpha = Math.min(1, 8.5 * dt);
      this._camPos.lerp(idealCamPos, alpha);
      this._camTarget.lerp(idealTarget, Math.min(1, 12.0 * dt));
    }

    this.camera.position.copy(this._camPos);
    this.camera.lookAt(this._camTarget);
  }
}
