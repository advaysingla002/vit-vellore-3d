import * as THREE from 'three';
import {
  createContactShadowTexture,
  createDenimTexture,
  createFabricNormalTexture,
  createPlaidShirtTexture,
} from '../core/textures.js';
import { createCharacterHead } from '../core/characterFaces.js';

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

/**
 * Third-person character controller with realistic 1:7.5 adult humanoid proportions,
 * velocity-synced articulated locomotion (hip/knee/ankle/elbow/torso zero-slide stride),
 * soft ground contact shadow, smooth shoulder camera with wall collision avoidance,
 * and dynamic speed FOV.
 */
export class PlayerController {
  constructor(scene, camera, domElement, collisionManager) {
    this.scene = scene;
    this.camera = camera;
    this.domElement = domElement;
    this.collisionManager = collisionManager;

    this.position = new THREE.Vector3(0, 0, 26);
    this.velocityY = 0;
    this.isGrounded = true;
    this.facingYaw = Math.PI; // Facing -Z (towards MGR Block)

    // Camera orbit & framing state
    this.camYaw = 0;
    this.camPitch = 0.28;
    this.camDistance = 5.4;
    this.minDistance = 2.4;
    this.maxDistance = 14;

    this.walkSpeed = 6.2;
    this.sprintSpeed = 11.2;
    this.jumpForce = 7.6;
    this.gravity = 20.0;
    this.walkCycle = 0;
    this.idleTime = 0;
    this._currentFov = 56;
    this._isRiding = false;

    this.waterSystem = null;
    this.activeInteriorId = null;
    this.isInWater = false;
    this.isSwimming = false;
    this.isDiving = false;
    this.isSitting = false;
    this._sitSeat = null;
    this._swimRippleCooldown = 0;
    this._swimCycle = 0;

    this.health = 100;
    this.maxHealth = 100;
    this.stamina = 100;
    this.maxStamina = 100;

    this.keys = new Set();
    this._isDragging = false;
    this._lastMouse = { x: 0, y: 0 };
    this._enabled = true;
    this.isSpectating = false;
    this._spectatorReturnState = null;
    this.cameraBounds = null;

    this._camTargetVec = new THREE.Vector3();
    this._camDesiredVec = new THREE.Vector3();
    this._camLookVec = new THREE.Vector3();
    this._spectatorForwardVec = new THREE.Vector3();
    this._spectatorRightVec = new THREE.Vector3();
    this._spectatorMoveVec = new THREE.Vector3();
    this._spectatorLookVec = new THREE.Vector3();

    this._buildCharacterMesh();
    this._bindInputs();
    this._updateCamera(1);
  }

  _buildCharacterMesh() {
    this.mesh = new THREE.Group();
    this.bodyRoot = new THREE.Group();
    this.mesh.add(this.bodyRoot);

    // Subtle ground contact ambient occlusion decal directly under feet
    this.contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.95),
      new THREE.MeshBasicMaterial({
        map: createContactShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.65,
      })
    );
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.contactShadow.position.y = 0.015;
    this.mesh.add(this.contactShadow);

    const clothNorm = createFabricNormalTexture(3, 3);
    const skinMat = new THREE.MeshPhysicalMaterial({
      color: 0xe8bc9e,
      roughness: 0.45,
      sheen: 0.44,
      sheenRoughness: 0.65,
      sheenColor: new THREE.Color(0xffb499),
      clearcoat: 0.05,
    });
    const innerTeeMat = new THREE.MeshStandardMaterial({
      color: 0x8f97a3,
      normalMap: clothNorm,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughness: 0.74,
    });
    const plaidMat = new THREE.MeshStandardMaterial({
      map: createPlaidShirtTexture('#9e1f2c', '#1e293b', '#f1f5f9'),
      normalMap: clothNorm,
      normalScale: new THREE.Vector2(0.36, 0.36),
      roughness: 0.7,
    });
    const jeansMat = new THREE.MeshStandardMaterial({
      map: createDenimTexture('#23466e'),
      normalMap: clothNorm,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughness: 0.76,
    });
    const cuffMat = new THREE.MeshStandardMaterial({
      color: 0x93a4ba,
      normalMap: clothNorm,
      normalScale: new THREE.Vector2(0.3, 0.3),
      roughness: 0.75,
    });
    const leatherMat = new THREE.MeshPhysicalMaterial({
      color: 0x522e1a,
      roughness: 0.44,
      clearcoat: 0.18,
    });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a036, metalness: 0.8, roughness: 0.25 });
    const shoeRedMat = new THREE.MeshStandardMaterial({
      color: 0xb83336,
      normalMap: clothNorm,
      normalScale: new THREE.Vector2(0.25, 0.25),
      roughness: 0.52,
    });
    const soleWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55 });

    // Pelvis (y = 0.90) + Leather Belt + Buckle
    const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 10), jeansMat);
    pelvis.scale.set(1.02, 0.84, 0.76);
    pelvis.position.y = 0.9;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.138, 0.14, 0.048, 14), leatherMat);
    belt.scale.set(1.02, 1, 0.78);
    belt.position.y = 0.95;
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.042, 0.025), brassMat);
    buckle.position.set(0, 0.95, 0.114);
    this.bodyRoot.add(pelvis, belt, buckle);

    // Upper Torso Group (allows natural forward sprint lean + breathing + counter-twist)
    this.torsoGroup = new THREE.Group();
    this.torsoGroup.position.set(0, 0.94, 0);
    this.bodyRoot.add(this.torsoGroup);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.132, 0.48, 14), innerTeeMat);
    torso.scale.set(1.04, 1.0, 0.8);
    torso.position.y = 0.24;
    torso.castShadow = true;
    const chestCap = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 10), innerTeeMat);
    chestCap.scale.set(1.05, 0.7, 0.82);
    chestCap.position.y = 0.4;

    // Open Tartan Plaid Flannel Overshirt Panels, Collar & Back
    [-0.088, 0.088].forEach((px) => {
      const panel = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.34, 6, 12), plaidMat);
      panel.position.set(px, 0.24, 0.015);
      panel.castShadow = true;
      this.torsoGroup.add(panel);
    });
    const backFlannel = new THREE.Mesh(new THREE.CapsuleGeometry(0.142, 0.34, 6, 12), plaidMat);
    backFlannel.scale.set(1.06, 1.0, 0.62);
    backFlannel.position.set(0, 0.24, -0.045);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.018, 6, 14, Math.PI * 1.4), plaidMat);
    collar.rotation.x = Math.PI / 2;
    collar.rotation.z = Math.PI * 0.8;
    collar.position.set(0, 0.485, -0.005);
    this.torsoGroup.add(torso, chestCap, backFlannel, collar);

    // Crossbody Stitched Brown Leather Messenger Satchel & Strap
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.018, 6, 22), leatherMat);
    strap.scale.set(0.76, 1.18, 0.56);
    strap.rotation.z = 0.52;
    strap.rotation.y = Math.PI / 2;
    strap.position.set(0.015, 0.22, 0);
    const satchel = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.16, 6, 10), leatherMat);
    satchel.scale.set(0.7, 1.0, 1.3);
    satchel.position.set(-0.2, 0.02, -0.02);
    satchel.castShadow = true;
    const sBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.036, 0.034), brassMat);
    sBuckle.position.set(-0.265, 0.04, 0.02);
    this.torsoGroup.add(strap, satchel, sBuckle);

    // Anatomically Proportioned Adult Head (~0.23m tall centered at y = 1.63 total height)
    this.headGroup = createCharacterHead(false, 0xe8bc9e, {
      hairStyle: 'spiky-red',
      hairColor: 0xb84a24,
      glasses: true,
      irisColor: 0x4b2e19,
    });
    this.headGroup.position.set(0, 0.68, 0.01);
    this.headGroup.traverse((obj) => {
      if (obj.isMesh) obj.castShadow = true;
    });
    this.torsoGroup.add(this.headGroup);

    // Left Arm (Shoulder -> Upper Plaid Sleeve -> Articulated Elbow -> Forearm -> Wristwatch -> Hand)
    const shoulderGeo = new THREE.SphereGeometry(0.055, 10, 8);
    const upperArmGeo = new THREE.CylinderGeometry(0.049, 0.042, 0.27, 10);
    const forearmGeo = new THREE.CylinderGeometry(0.04, 0.032, 0.25, 10);
    const handPalmGeo = new THREE.SphereGeometry(0.038, 8, 8);

    this.leftArmPivot = new THREE.Group();
    this.leftArmPivot.position.set(-0.205, 0.42, 0);
    const lShoulder = new THREE.Mesh(shoulderGeo, plaidMat);
    const lUpper = new THREE.Mesh(upperArmGeo, plaidMat);
    lUpper.position.y = -0.135;
    lUpper.castShadow = true;

    this.leftElbowPivot = new THREE.Group();
    this.leftElbowPivot.position.y = -0.27;
    const lFore = new THREE.Mesh(forearmGeo, skinMat);
    lFore.position.y = -0.125;
    const watch = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.022, 10), leatherMat);
    watch.position.y = -0.215;
    const lHand = new THREE.Mesh(handPalmGeo, skinMat);
    lHand.scale.set(0.85, 1.18, 0.72);
    lHand.position.y = -0.27;
    this.leftElbowPivot.add(lFore, watch, lHand);
    this.leftArmPivot.add(lShoulder, lUpper, this.leftElbowPivot);
    this.torsoGroup.add(this.leftArmPivot);

    // Right Arm (+X) with Articulated Elbow & Takeaway Coffee Cup
    this.rightArmPivot = new THREE.Group();
    this.rightArmPivot.position.set(0.205, 0.42, 0);
    const rShoulder = new THREE.Mesh(shoulderGeo, plaidMat);
    const rUpper = new THREE.Mesh(upperArmGeo, plaidMat);
    rUpper.position.y = -0.135;
    rUpper.castShadow = true;

    this.rightElbowPivot = new THREE.Group();
    this.rightElbowPivot.position.y = -0.27;
    this.rightElbowPivot.rotation.x = -0.48;
    const rFore = new THREE.Mesh(forearmGeo, skinMat);
    rFore.position.y = -0.125;
    const rHand = new THREE.Mesh(handPalmGeo, skinMat);
    rHand.scale.set(0.85, 1.18, 0.72);
    rHand.position.y = -0.27;

    this.coffeeCup = new THREE.Group();
    this.coffeeCup.position.set(0.0, -0.27, 0.045);
    const cupBody = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.031, 0.13, 12), soleWhiteMat);
    const cupSleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.041, 0.036, 0.058, 12),
      new THREE.MeshStandardMaterial({ color: 0xa67440, roughness: 0.85 })
    );
    const cupLid = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.018, 12), soleWhiteMat);
    cupLid.position.y = 0.072;
    this.coffeeCup.add(cupBody, cupSleeve, cupLid);

    this.rightElbowPivot.add(rFore, rHand, this.coffeeCup);
    this.rightArmPivot.add(rShoulder, rUpper, this.rightElbowPivot);
    this.torsoGroup.add(this.rightArmPivot);

    // Articulated Legs (Hip Pivot y = 0.90 -> Thigh -> Knee Pivot -> Calf -> Cuff -> Detailed Sneaker touching y = 0.00)
    const thighGeo = new THREE.CylinderGeometry(0.072, 0.056, 0.43, 12);
    const kneeGeo = new THREE.SphereGeometry(0.055, 8, 8);
    const calfGeo = new THREE.CylinderGeometry(0.056, 0.044, 0.4, 12);
    const cuffGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.045, 12);
    const sneakerBodyGeo = new THREE.CapsuleGeometry(0.05, 0.135, 6, 10);
    const toeCapGeo = new THREE.SphereGeometry(0.05, 10, 8);
    const soleGeo = new THREE.CapsuleGeometry(0.054, 0.145, 4, 10);

    const buildLeg = (lx) => {
      const hipPiv = new THREE.Group();
      hipPiv.position.set(lx, 0.9, 0);

      const thigh = new THREE.Mesh(thighGeo, jeansMat);
      thigh.position.y = -0.215;
      thigh.castShadow = true;

      const kneePiv = new THREE.Group();
      kneePiv.position.y = -0.43;

      const kneeCap = new THREE.Mesh(kneeGeo, jeansMat);
      const calf = new THREE.Mesh(calfGeo, jeansMat);
      calf.position.y = -0.2;
      calf.castShadow = true;

      const cuff = new THREE.Mesh(cuffGeo, cuffMat);
      cuff.position.y = -0.39;

      const shoeUpper = new THREE.Mesh(sneakerBodyGeo, shoeRedMat);
      shoeUpper.rotation.x = Math.PI / 2;
      shoeUpper.scale.set(0.95, 1.0, 0.72);
      shoeUpper.position.set(0, -0.422, 0.042);

      const toeCap = new THREE.Mesh(toeCapGeo, soleWhiteMat);
      toeCap.scale.set(0.94, 0.68, 1.0);
      toeCap.position.set(0, -0.43, 0.125);

      const sole = new THREE.Mesh(soleGeo, soleWhiteMat);
      sole.rotation.x = Math.PI / 2;
      sole.scale.set(1.0, 1.02, 0.34);
      sole.position.set(0, -0.452, 0.046);

      kneePiv.add(kneeCap, calf, cuff, shoeUpper, toeCap, sole);
      hipPiv.add(thigh, kneePiv);
      this.bodyRoot.add(hipPiv);
      return { hipPiv, kneePiv };
    };

    const left = buildLeg(-0.092);
    const right = buildLeg(0.092);
    this.leftLegPivot = left.hipPiv;
    this.rightLegPivot = right.hipPiv;
    this.leftKneePivot = left.kneePiv;
    this.rightKneePivot = right.kneePiv;

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.facingYaw;
    this.scene.add(this.mesh);
  }

  _bindInputs() {
    this._onKeyDown = (e) => {
      this.keys.add(e.code);
      if (e.code === 'Space' && this._enabled && !this.isSpectating) {
        if (this.isSwimming) {
          this.velocityY = Math.max(this.velocityY, 5.2);
          if (this.waterSystem) {
            this.waterSystem.spawnRipple(this.position.x, this.position.z, 1.1);
            this.waterSystem.spawnSplash(this.position.x, this.position.y + 0.9, this.position.z, 10, 3.2, 1.4, true);
          }
        } else if (this.isGrounded) {
          this.velocityY = this.jumpForce;
          this.isGrounded = false;
        }
      }
    };
    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    this._onMouseDown = (e) => {
      this._isDragging = true;
      this._lastMouse = { x: e.clientX, y: e.clientY };
    };
    this._onMouseUp = () => {
      this._isDragging = false;
    };
    this._onMouseMove = (e) => {
      if (document.pointerLockElement === this.domElement) {
        this.camYaw -= e.movementX * 0.0032;
        this.camPitch = THREE.MathUtils.clamp(
          this.camPitch + e.movementY * 0.0028,
          this.isSpectating ? -1.52 : -0.48,
          this.isSpectating ? 1.52 : 1.12
        );
      } else if (this._isDragging) {
        const dx = e.clientX - this._lastMouse.x;
        const dy = e.clientY - this._lastMouse.y;
        this._lastMouse = { x: e.clientX, y: e.clientY };
        this.camYaw -= dx * 0.005;
        this.camPitch = THREE.MathUtils.clamp(
          this.camPitch + dy * 0.004,
          this.isSpectating ? -1.52 : -0.48,
          this.isSpectating ? 1.52 : 1.12
        );
      }
    };

    this._onWheel = (e) => {
      if (this.isSpectating) return;
      this.camDistance = THREE.MathUtils.clamp(
        this.camDistance + e.deltaY * 0.005,
        this.minDistance,
        this.maxDistance
      );
    };

    this._onDoubleClick = () => {
      if (document.pointerLockElement !== this.domElement && this.domElement.requestPointerLock) {
        this.domElement.requestPointerLock();
      }
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    this.domElement.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
    window.addEventListener('mousemove', this._onMouseMove);
    this.domElement.addEventListener('wheel', this._onWheel, { passive: true });
    this.domElement.addEventListener('dblclick', this._onDoubleClick);
  }

  setEnabled(enabled) {
    this._enabled = enabled;
    if (!enabled) this.keys.clear();
  }

  setHidden(hidden) {
    this.mesh.visible = !hidden;
  }

  setSpectating(enabled) {
    if (this.isSpectating === enabled) return this.isSpectating;
    this.keys.clear();

    if (enabled) {
      this._spectatorReturnState = {
        position: this.position.clone(),
        facingYaw: this.facingYaw,
        camYaw: this.camYaw,
        camPitch: this.camPitch,
      };
      this.position.copy(this.camera.position);
      this.isSpectating = true;
      this.mesh.visible = false;
      this._updateSpectatorCamera(0);
      return true;
    }

    const returnState = this._spectatorReturnState;
    this._spectatorReturnState = null;
    this.isSpectating = false;
    this.mesh.visible = true;
    if (returnState) {
      this.position.copy(returnState.position);
      this.facingYaw = returnState.facingYaw;
      this.camYaw = returnState.camYaw;
      this.camPitch = returnState.camPitch;
    }
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.facingYaw;
    this._updateCamera(1);
    return false;
  }

  setDrivingPose(vehicleType) {
    if (!vehicleType || vehicleType === 'none') {
      this._isRiding = false;
      this.contactShadow.visible = true;
      this.coffeeCup.visible = true;
      this.bodyRoot.position.y = 0;
      this.torsoGroup.rotation.set(0, 0, 0);
      this.leftLegPivot.rotation.set(0, 0, 0);
      this.rightLegPivot.rotation.set(0, 0, 0);
      this.leftKneePivot.rotation.set(0, 0, 0);
      this.rightKneePivot.rotation.set(0, 0, 0);
      this.leftArmPivot.rotation.set(0, 0, 0);
      this.rightArmPivot.rotation.set(0, 0, 0);
      this.leftElbowPivot.rotation.set(0, 0, 0);
      this.rightElbowPivot.rotation.set(-0.48, 0, 0);
      return;
    }

    const isTwoWheeler = vehicleType === 'bike' || vehicleType === 'scooter';
    this._isRiding = true;
    this.contactShadow.visible = false;
    this.coffeeCup.visible = false;
    // Anchor pelvis cleanly onto seat cushion height without poking above low supercar rooflines
    this.bodyRoot.position.y = isTwoWheeler ? -0.74 : -0.92;
    this.torsoGroup.rotation.set(vehicleType === 'bike' ? 0.24 : isTwoWheeler ? 0.08 : -0.14, 0, 0);

    const hipAngle = vehicleType === 'bike' ? -0.95 : -1.42;
    const kneeAngle = vehicleType === 'bike' ? 1.15 : 1.38;
    const armAngle = isTwoWheeler ? -1.02 : -0.72;
    this.leftLegPivot.rotation.set(hipAngle, 0.14, 0);
    this.rightLegPivot.rotation.set(hipAngle, -0.14, 0);
    this.leftKneePivot.rotation.set(kneeAngle, 0, 0);
    this.rightKneePivot.rotation.set(kneeAngle, 0, 0);
    this.leftArmPivot.rotation.set(armAngle, 0, -0.08);
    this.rightArmPivot.rotation.set(armAngle, 0, 0.08);
    this.leftElbowPivot.rotation.set(-0.34, 0, 0);
    this.rightElbowPivot.rotation.set(-0.34, 0, 0);
  }

  setCameraDistanceLimits(min, max, current = null) {
    this.minDistance = min;
    this.maxDistance = max;
    if (current !== null) this.camDistance = current;
    this.camDistance = THREE.MathUtils.clamp(this.camDistance, min, max);
  }

  setCameraBounds(bounds) {
    this.cameraBounds = bounds;
  }

  setWaterSystem(waterSystem) {
    this.waterSystem = waterSystem;
  }

  setActiveInteriorId(id) {
    this.activeInteriorId = id || null;
  }

  sitOnBench(seat) {
    if (!seat) return;
    this.isSitting = true;
    this._sitSeat = seat;
    this.velocityY = 0;
    this.isGrounded = true;
    this.position.set(seat.x, seat.y ?? 0.45, seat.z);
    this.facingYaw = seat.yaw ?? 0;
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.facingYaw;
    this.contactShadow.visible = false;
    this.bodyRoot.position.y = -0.86;
    this.torsoGroup.rotation.set(-0.08, 0, 0);
    this.leftLegPivot.rotation.set(-1.44, 0.08, 0);
    this.rightLegPivot.rotation.set(-1.44, -0.08, 0);
    this.leftKneePivot.rotation.set(1.42, 0, 0);
    this.rightKneePivot.rotation.set(1.42, 0, 0);
    this.leftArmPivot.rotation.set(-0.35, 0, -0.1);
    this.rightArmPivot.rotation.set(-0.35, 0, 0.1);
    this.leftElbowPivot.rotation.set(-0.45, 0, 0);
    this.rightElbowPivot.rotation.set(-0.45, 0, 0);
  }

  standFromBench() {
    if (!this.isSitting) return;
    const yaw = this._sitSeat?.yaw ?? this.facingYaw;
    const basePos = this._sitSeat
      ? new THREE.Vector3(this._sitSeat.x + Math.sin(yaw) * 0.72, 0, this._sitSeat.z + Math.cos(yaw) * 0.72)
      : this.position.clone().setY(0);
    this.isSitting = false;
    this._sitSeat = null;
    this.contactShadow.visible = true;
    this.bodyRoot.position.y = 0;
    this.torsoGroup.rotation.set(0, 0, 0);
    this.leftLegPivot.rotation.set(0, 0, 0);
    this.rightLegPivot.rotation.set(0, 0, 0);
    this.leftKneePivot.rotation.set(0, 0, 0);
    this.rightKneePivot.rotation.set(0, 0, 0);
    this.leftArmPivot.rotation.set(0, 0, 0);
    this.rightArmPivot.rotation.set(0, 0, 0);
    this.leftElbowPivot.rotation.set(0, 0, 0);
    this.rightElbowPivot.rotation.set(-0.48, 0, 0);
    this.position.copy(basePos);
    this.collisionManager.resolvePlayer(this.position, 0.42, 1.75);
    this.mesh.position.copy(this.position);
  }

  teleport(posOrX, yOrYaw = 0, zOrCamYaw = null, maybeYaw = 0, maybeCamYaw = null) {
    let targetYaw = yOrYaw;
    let targetCamYaw = zOrCamYaw;
    if (typeof posOrX === 'number') {
      this.position.set(posOrX, yOrYaw, zOrCamYaw ?? 0);
      targetYaw = maybeYaw;
      targetCamYaw = maybeCamYaw;
    } else if (posOrX) {
      this.position.copy(posOrX);
    }
    this.velocityY = 0;
    this.isGrounded = true;
    this.isInWater = false;
    this.isSwimming = false;
    this.isDiving = false;
    this.isSitting = false;
    this._sitSeat = null;
    this.bodyRoot.rotation.set(0, 0, 0);
    this.bodyRoot.position.y = 0;
    this.facingYaw = targetYaw;
    if (targetCamYaw !== null && targetCamYaw !== undefined) this.camYaw = targetCamYaw;
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.facingYaw;
    this._updateCamera(1);
  }

  update(dt) {
    if (this.isSpectating) {
      this._updateSpectatorCamera(dt);
      return;
    }
    if (!this._enabled) return;

    let moveForward = 0;
    let moveRight = 0;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveForward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveForward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveRight += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveRight -= 1;

    const isMoving = moveForward !== 0 || moveRight !== 0;
    if (this.isSitting) {
      if (isMoving || this.keys.has('Space')) {
        this.standFromBench();
      } else {
        this.idleTime += dt;
        this.torsoGroup.rotation.y = Math.sin(this.idleTime * 0.7) * 0.04;
        this._updateCamera(1 - Math.exp(-10 * dt), 0, false);
        return;
      }
    }
    const isSprinting =
      isMoving && (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'));
    const wantsDive = this.isSwimming && (this.keys.has('KeyC') || this.keys.has('ControlLeft'));
    this.isDiving = wantsDive;

    const prevX = this.position.x;
    const prevZ = this.position.z;

    const waterPre = this.waterSystem
      ? this.waterSystem.sampleAt(this.position.x, this.position.z, this.activeInteriorId)
      : null;
    const speed = this.isSwimming
      ? isSprinting
        ? 5.6
        : 3.6
      : waterPre && waterPre.surfaceY - this.position.y > 0.22
        ? (isSprinting ? 7.4 : 4.6)
        : isSprinting
          ? this.sprintSpeed
          : this.walkSpeed;

    if (isMoving) {
      const fwdX = -Math.sin(this.camYaw);
      const fwdZ = -Math.cos(this.camYaw);
      const rightX = Math.cos(this.camYaw);
      const rightZ = -Math.sin(this.camYaw);

      let dirX = fwdX * moveForward + rightX * moveRight;
      let dirZ = fwdZ * moveForward + rightZ * moveRight;
      const len = Math.hypot(dirX, dirZ) || 1;
      dirX /= len;
      dirZ /= len;

      this.position.x += dirX * speed * dt;
      this.position.z += dirZ * speed * dt;

      const targetYaw = Math.atan2(dirX, dirZ);
      this.facingYaw = lerpAngle(this.facingYaw, targetYaw, 1 - Math.exp(-12 * dt));
    }

    this.collisionManager.resolvePlayer(this.position, 0.42, 1.75);
    const actualSpeed = Math.hypot(this.position.x - prevX, this.position.z - prevZ) / Math.max(dt, 0.001);

    const groundY = this.collisionManager.getGroundHeight(
      this.position.x,
      this.position.z,
      this.position.y
    );

    const waterSample = this.waterSystem
      ? this.waterSystem.sampleAt(this.position.x, this.position.z, this.activeInteriorId)
      : null;

    const subDepth = waterSample ? Math.max(0, waterSample.surfaceY - this.position.y) : 0;
    const wasInWater = this.isInWater;
    this.isInWater = Boolean(waterSample && this.position.y < waterSample.surfaceY - 0.14);

    if (this.isInWater && !wasInWater && this.waterSystem) {
      const impact = Math.min(2.0, Math.max(0.55, Math.abs(this.velocityY) * 0.25));
      this.waterSystem.spawnRipple(this.position.x, this.position.z, impact * 1.15);
      this.waterSystem.spawnSplash(
        this.position.x,
        waterSample.surfaceY,
        this.position.z,
        Math.round(12 + impact * 10),
        3.2 + impact * 2.1,
        1.4 + impact * 0.85,
        true
      );
    }

    const deepEnoughToSwim = Boolean(
      waterSample &&
        waterSample.swimEnabled &&
        waterSample.depth > 0.92 &&
        this.position.y < waterSample.surfaceY - 0.55
    );

    if (deepEnoughToSwim) {
      this.isSwimming = true;
      this.isGrounded = false;
      this.contactShadow.visible = false;
      this.coffeeCup.visible = false;

      if (waterSample.nearLadder && isMoving && !wantsDive) {
        this.velocityY = Math.max(this.velocityY, 4.6);
      }
      const targetFloatY = wantsDive
        ? Math.max(groundY + 0.12, waterSample.surfaceY - 1.95)
        : waterSample.surfaceY - 1.14;
      const buoyAccel = (targetFloatY - this.position.y) * 18.0;
      this.velocityY += buoyAccel * dt;
      this.velocityY *= Math.exp(-5.4 * dt);
      this.position.y += this.velocityY * dt;

      if (this.position.y < groundY) {
        this.position.y = groundY;
        this.velocityY = Math.max(0, this.velocityY);
      }

      // Swimming strokes spawn periodic wakes & droplets
      this._swimRippleCooldown -= dt;
      if (this.waterSystem && actualSpeed > 0.4 && this._swimRippleCooldown <= 0) {
        this.waterSystem.spawnRipple(this.position.x, this.position.z, isSprinting ? 0.9 : 0.55);
        if (!wantsDive) {
          this.waterSystem.spawnSplash(this.position.x, waterSample.surfaceY, this.position.z, isSprinting ? 7 : 4, 2.1, 1.1, false);
        }
        this._swimRippleCooldown = isSprinting ? 0.24 : 0.38;
      }
    } else {
      if (this.isSwimming) {
        this.isSwimming = false;
        this.isDiving = false;
        this.contactShadow.visible = !this._isRiding;
        this.coffeeCup.visible = !this._isRiding;
      }

      // Wading ripples in shallow water or shoreline
      this._swimRippleCooldown -= dt;
      if (this.isInWater && this.waterSystem && actualSpeed > 0.35 && this._swimRippleCooldown <= 0) {
        this.waterSystem.spawnRipple(this.position.x, this.position.z, 0.45);
        this.waterSystem.spawnSplash(this.position.x, waterSample.surfaceY, this.position.z, 4, 1.6, 0.9, false);
        this._swimRippleCooldown = 0.28;
      }

      if (this.isGrounded && this.velocityY === 0) {
        if (this.position.y > groundY + 0.35) {
          this.isGrounded = false;
        } else {
          this.position.y = groundY;
        }
      }

      if (!this.isGrounded || this.velocityY !== 0) {
        const g = this.isInWater ? this.gravity * 0.45 : this.gravity;
        this.velocityY -= g * dt;
        if (this.isInWater) this.velocityY *= Math.exp(-3.2 * dt);
        this.position.y += this.velocityY * dt;
        if (this.position.y <= groundY) {
          this.position.y = groundY;
          this.velocityY = 0;
          this.isGrounded = true;
        }
      }
    }

    void subDepth;
    if (!this.isSwimming && !this.isSitting && !this._isRiding) {
      const airClear = Math.max(0, this.position.y - groundY);
      const sScale = Math.max(0.5, 1.0 - airClear * 0.16);
      this.contactShadow.position.y = 0.015 - airClear;
      this.contactShadow.scale.set(sScale, sScale, 1);
      this.contactShadow.material.opacity = Math.max(0.18, 0.65 - airClear * 0.16);
    } else if (this.contactShadow.position.y !== 0.015) {
      this.contactShadow.position.y = 0.015;
      this.contactShadow.scale.set(1, 1, 1);
      this.contactShadow.material.opacity = 0.65;
    }
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.facingYaw;

    this._animateCharacter(dt, actualSpeed, isSprinting);
    this._updateCamera(1 - Math.exp(-13 * dt), actualSpeed, isSprinting);
  }

  _updateSpectatorCamera(dt) {
    let moveForward = 0;
    let moveRight = 0;
    let moveVertical = 0;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveForward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveForward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveRight += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveRight -= 1;
    if (this.keys.has('Space')) moveVertical += 1;
    if (this.keys.has('ControlLeft') || this.keys.has('ControlRight')) moveVertical -= 1;

    this._spectatorForwardVec.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
    this._spectatorRightVec.set(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
    this._spectatorMoveVec
      .copy(this._spectatorForwardVec)
      .multiplyScalar(moveForward)
      .addScaledVector(this._spectatorRightVec, moveRight);
    this._spectatorMoveVec.y += moveVertical;

    if (this._spectatorMoveVec.lengthSq() > 0) {
      const speed = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 30 : 14;
      this.position.addScaledVector(this._spectatorMoveVec.normalize(), speed * dt);
    }

    this.mesh.position.copy(this.position);
    this.camera.position.copy(this.position);
    const pitchCos = Math.cos(this.camPitch);
    this._spectatorLookVec.set(
      this.position.x - Math.sin(this.camYaw) * pitchCos,
      this.position.y - Math.sin(this.camPitch),
      this.position.z - Math.cos(this.camYaw) * pitchCos
    );
    this.camera.lookAt(this._spectatorLookVec);
  }

  _animateCharacter(dt, actualSpeed, isSprinting) {
    this.idleTime += dt;
    const damp = 1 - Math.exp(-14 * dt);

    if (this.isSwimming) {
      const moving = actualSpeed > 0.35;
      this._swimCycle += dt * (moving ? (isSprinting ? 8.5 : 5.5) : 3.2);
      const s = Math.sin(this._swimCycle);
      const c = Math.cos(this._swimCycle);

      // Lean forward horizontally for strokes vs upright treading water when stationary
      this.bodyRoot.rotation.x = THREE.MathUtils.lerp(
        this.bodyRoot.rotation.x,
        moving ? (this.isDiving ? 1.18 : 0.92) : 0.12,
        damp
      );
      this.bodyRoot.position.y = THREE.MathUtils.lerp(
        this.bodyRoot.position.y,
        moving ? 0.32 : Math.sin(this.idleTime * 2.4) * 0.04,
        damp
      );
      this.torsoGroup.rotation.x = THREE.MathUtils.lerp(this.torsoGroup.rotation.x, 0.08, damp);
      this.torsoGroup.rotation.y = moving ? s * 0.18 : 0;

      if (moving) {
        // Alternating freestyle crawl or vigorous breaststroke sweep
        this.leftArmPivot.rotation.x = -Math.PI * 0.65 + s * 1.15;
        this.rightArmPivot.rotation.x = -Math.PI * 0.65 - s * 1.15;
        this.leftElbowPivot.rotation.x = -0.35 + c * 0.25;
        this.rightElbowPivot.rotation.x = -0.35 - c * 0.25;
        this.leftLegPivot.rotation.x = s * 0.42;
        this.rightLegPivot.rotation.x = -s * 0.42;
        this.leftKneePivot.rotation.x = Math.max(0.08, -c * 0.35);
        this.rightKneePivot.rotation.x = Math.max(0.08, c * 0.35);
      } else {
        // Gentle treading water
        this.leftArmPivot.rotation.set(-0.55, 0, -0.45 + s * 0.25);
        this.rightArmPivot.rotation.set(-0.55, 0, 0.45 - s * 0.25);
        this.leftElbowPivot.rotation.x = -0.4;
        this.rightElbowPivot.rotation.x = -0.4;
        this.leftLegPivot.rotation.x = s * 0.26;
        this.rightLegPivot.rotation.x = -s * 0.26;
        this.leftKneePivot.rotation.x = 0.35;
        this.rightKneePivot.rotation.x = 0.35;
      }
      return;
    }

    this.bodyRoot.rotation.x = THREE.MathUtils.lerp(this.bodyRoot.rotation.x, 0, damp);
    this.leftArmPivot.rotation.z = THREE.MathUtils.lerp(this.leftArmPivot.rotation.z, 0, damp);
    this.rightArmPivot.rotation.z = THREE.MathUtils.lerp(this.rightArmPivot.rotation.z, 0, damp);

    if (!this.isGrounded) {
      this.leftLegPivot.rotation.x = THREE.MathUtils.lerp(this.leftLegPivot.rotation.x, -0.45, damp);
      this.rightLegPivot.rotation.x = THREE.MathUtils.lerp(this.rightLegPivot.rotation.x, 0.25, damp);
      this.leftKneePivot.rotation.x = THREE.MathUtils.lerp(this.leftKneePivot.rotation.x, 0.72, damp);
      this.rightKneePivot.rotation.x = THREE.MathUtils.lerp(this.rightKneePivot.rotation.x, 0.35, damp);
      this.leftArmPivot.rotation.x = THREE.MathUtils.lerp(this.leftArmPivot.rotation.x, -0.65, damp);
      this.rightArmPivot.rotation.x = THREE.MathUtils.lerp(this.rightArmPivot.rotation.x, -0.5, damp);
      return;
    }

    if (actualSpeed > 0.35) {
      // Velocity-locked phase advance prevents any foot sliding on the pavement
      const strideLen = isSprinting ? 1.55 : 1.08;
      this.walkCycle += (actualSpeed / strideLen) * dt * Math.PI;
      const amp = isSprinting ? 0.68 : 0.46;
      const s = Math.sin(this.walkCycle);
      const c = Math.cos(this.walkCycle);

      this.leftLegPivot.rotation.x = s * amp;
      this.rightLegPivot.rotation.x = -s * amp;
      // Knee bends cleanly during rear-to-front swing recovery
      this.leftKneePivot.rotation.x = Math.max(0.06, -c * (isSprinting ? 0.85 : 0.56));
      this.rightKneePivot.rotation.x = Math.max(0.06, c * (isSprinting ? 0.85 : 0.56));

      this.leftArmPivot.rotation.x = -s * amp * 0.75;
      this.rightArmPivot.rotation.x = s * amp * 0.45;
      this.leftElbowPivot.rotation.x = THREE.MathUtils.lerp(
        this.leftElbowPivot.rotation.x,
        isSprinting ? -0.85 : -0.32,
        damp
      );
      this.rightElbowPivot.rotation.x = THREE.MathUtils.lerp(
        this.rightElbowPivot.rotation.x,
        isSprinting ? -0.78 : -0.48,
        damp
      );

      // Subtle pelvic stride bob & athletic counter-twist
      this.bodyRoot.position.y = Math.abs(c) * (isSprinting ? 0.042 : 0.022);
      this.torsoGroup.rotation.x = THREE.MathUtils.lerp(
        this.torsoGroup.rotation.x,
        isSprinting ? 0.14 : 0.04,
        damp
      );
      this.torsoGroup.rotation.y = s * 0.065;
    } else {
      const breathe = Math.sin(this.idleTime * 2.1) * 0.012;
      this.bodyRoot.position.y = THREE.MathUtils.lerp(this.bodyRoot.position.y, 0, damp);
      this.torsoGroup.rotation.x = THREE.MathUtils.lerp(this.torsoGroup.rotation.x, breathe, damp);
      this.torsoGroup.rotation.y = THREE.MathUtils.lerp(
        this.torsoGroup.rotation.y,
        Math.sin(this.idleTime * 0.75) * 0.025,
        damp
      );
      this.leftLegPivot.rotation.x = THREE.MathUtils.lerp(this.leftLegPivot.rotation.x, 0, damp);
      this.rightLegPivot.rotation.x = THREE.MathUtils.lerp(this.rightLegPivot.rotation.x, 0, damp);
      this.leftKneePivot.rotation.x = THREE.MathUtils.lerp(this.leftKneePivot.rotation.x, 0.04, damp);
      this.rightKneePivot.rotation.x = THREE.MathUtils.lerp(this.rightKneePivot.rotation.x, 0.04, damp);
      this.leftArmPivot.rotation.x = THREE.MathUtils.lerp(this.leftArmPivot.rotation.x, 0, damp);
      this.rightArmPivot.rotation.x = THREE.MathUtils.lerp(this.rightArmPivot.rotation.x, 0, damp);
      this.leftElbowPivot.rotation.x = THREE.MathUtils.lerp(this.leftElbowPivot.rotation.x, -0.14, damp);
      this.rightElbowPivot.rotation.x = THREE.MathUtils.lerp(this.rightElbowPivot.rotation.x, -0.48, damp);
    }
  }

  _updateCamera(lerpFactor, actualSpeed = 0, isSprinting = false) {
    // Dynamic AAA FOV widening slightly when sprinting
    const targetFov = isSprinting && actualSpeed > 7 ? 62 : 56;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, lerpFactor * 0.35));
      this.camera.updateProjectionMatrix();
    }

    const bob =
      this.isGrounded && actualSpeed > 0.5
        ? Math.abs(Math.cos(this.walkCycle)) * (isSprinting ? 0.032 : 0.015)
        : 0;

    // Slight over-the-shoulder right offset on foot outdoors
    const rightX = Math.cos(this.camYaw) * (this.cameraBounds ? 0.14 : 0.28);
    const rightZ = -Math.sin(this.camYaw) * (this.cameraBounds ? 0.14 : 0.28);

    this._camTargetVec.set(
      this.position.x + rightX,
      this.position.y + 1.46 + bob,
      this.position.z + rightZ
    );

    const horizDist = Math.cos(this.camPitch) * this.camDistance;
    const vertDist = Math.sin(this.camPitch) * this.camDistance;

    this._camDesiredVec.set(
      this._camTargetVec.x + Math.sin(this.camYaw) * horizDist,
      Math.max(this.position.y + 0.32, this._camTargetVec.y + vertDist),
      this._camTargetVec.z + Math.cos(this.camYaw) * horizDist
    );

    // Clip against walls/buildings so camera never passes through geometry
    this.collisionManager.clipCameraRay(this._camTargetVec, this._camDesiredVec, 0.28);

    if (this.cameraBounds) {
      this._camDesiredVec.x = THREE.MathUtils.clamp(
        this._camDesiredVec.x,
        this.cameraBounds.minX,
        this.cameraBounds.maxX
      );
      this._camDesiredVec.y = THREE.MathUtils.clamp(
        this._camDesiredVec.y,
        this.cameraBounds.minY,
        this.cameraBounds.maxY
      );
      this._camDesiredVec.z = THREE.MathUtils.clamp(
        this._camDesiredVec.z,
        this.cameraBounds.minZ,
        this.cameraBounds.maxZ
      );
    }

    this._camLookVec.copy(this._camTargetVec);
    if (this.camPitch < 0) {
      this._camLookVec.y += Math.abs(this.camPitch) * this.camDistance * 1.15;
    }

    this.camera.position.lerp(this._camDesiredVec, lerpFactor);
    this.camera.lookAt(this._camLookVec);
  }

  dispose() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.domElement.removeEventListener('mousedown', this._onMouseDown);
    window.removeEventListener('mouseup', this._onMouseUp);
    window.removeEventListener('mousemove', this._onMouseMove);
    this.domElement.removeEventListener('wheel', this._onWheel);
    this.domElement.removeEventListener('dblclick', this._onDoubleClick);
  }
}
