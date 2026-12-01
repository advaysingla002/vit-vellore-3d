import * as THREE from 'three';

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

/**
 * Third-person character controller with WASD movement, Shift sprint,
 * Space jump, mouse-drag/pointer-lock orbit camera, and procedural walk animation.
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

    // Camera orbit state
    this.camYaw = 0;
    this.camPitch = 0.34;
    this.camDistance = 7.2;
    this.minDistance = 2.8;
    this.maxDistance = 15;

    this.walkSpeed = 6.5;
    this.sprintSpeed = 11.5;
    this.jumpForce = 7.6;
    this.gravity = 20.0;
    this.walkCycle = 0;

    this.health = 100;
    this.maxHealth = 100;
    this.stamina = 100;
    this.maxStamina = 100;

    this.keys = new Set();
    this._isDragging = false;
    this._lastMouse = { x: 0, y: 0 };
    this._enabled = true;
    this.cameraBounds = null;

    this._buildCharacterMesh();
    this._bindInputs();
    this._updateCamera(1);
  }

  _buildCharacterMesh() {
    this.mesh = new THREE.Group();

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6b48a, roughness: 0.7 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0x1e4a8a, roughness: 0.65 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2a313b, roughness: 0.75 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf1f3f5, roughness: 0.6 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1b1918, roughness: 0.85 });
    const packMat = new THREE.MeshStandardMaterial({ color: 0x9b2c2c, roughness: 0.7 });

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.62, 0.28), shirtMat);
    torso.position.y = 1.05;
    torso.castShadow = true;
    this.mesh.add(torso);

    // Backpack
    const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.48, 0.18), packMat);
    backpack.position.set(0, 1.06, -0.2);
    backpack.castShadow = true;
    this.mesh.add(backpack);

    // Head
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 1.54, 0);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), skinMat);
    head.castShadow = true;
    this.headGroup.add(head);

    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.36), hairMat);
    hair.position.y = 0.14;
    this.headGroup.add(hair);
    this.mesh.add(this.headGroup);

    // Arms (pivoted at shoulder)
    this.leftArmPivot = new THREE.Group();
    this.leftArmPivot.position.set(-0.34, 1.32, 0);
    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.56, 0.16), skinMat);
    leftArm.position.y = -0.25;
    leftArm.castShadow = true;
    this.leftArmPivot.add(leftArm);
    this.mesh.add(this.leftArmPivot);

    this.rightArmPivot = new THREE.Group();
    this.rightArmPivot.position.set(0.34, 1.32, 0);
    const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.56, 0.16), skinMat);
    rightArm.position.y = -0.25;
    rightArm.castShadow = true;
    this.rightArmPivot.add(rightArm);
    this.mesh.add(this.rightArmPivot);

    // Legs (pivoted at hip)
    this.leftLegPivot = new THREE.Group();
    this.leftLegPivot.position.set(-0.14, 0.74, 0);
    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.66, 0.22), pantsMat);
    leftLeg.position.y = -0.33;
    leftLeg.castShadow = true;
    const leftShoe = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.1, 0.28), shoeMat);
    leftShoe.position.set(0, -0.69, 0.03);
    this.leftLegPivot.add(leftLeg, leftShoe);
    this.mesh.add(this.leftLegPivot);

    this.rightLegPivot = new THREE.Group();
    this.rightLegPivot.position.set(0.14, 0.74, 0);
    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.66, 0.22), pantsMat);
    rightLeg.position.y = -0.33;
    rightLeg.castShadow = true;
    const rightShoe = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.1, 0.28), shoeMat);
    rightShoe.position.set(0, -0.69, 0.03);
    this.rightLegPivot.add(rightLeg, rightShoe);
    this.mesh.add(this.rightLegPivot);

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.facingYaw;
    this.scene.add(this.mesh);
  }

  _bindInputs() {
    this._onKeyDown = (e) => {
      this.keys.add(e.code);
      if (e.code === 'Space' && this.isGrounded && this._enabled) {
        this.velocityY = this.jumpForce;
        this.isGrounded = false;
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
          0.08,
          1.15
        );
      } else if (this._isDragging) {
        const dx = e.clientX - this._lastMouse.x;
        const dy = e.clientY - this._lastMouse.y;
        this._lastMouse = { x: e.clientX, y: e.clientY };
        this.camYaw -= dx * 0.005;
        this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.004, 0.08, 1.15);
      }
    };

    this._onWheel = (e) => {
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

  setDrivingPose(vehicleType) {
    if (!vehicleType) {
      this.leftLegPivot.rotation.set(0, 0, 0);
      this.rightLegPivot.rotation.set(0, 0, 0);
      this.leftArmPivot.rotation.set(0, 0, 0);
      this.rightArmPivot.rotation.set(0, 0, 0);
      return;
    }
    // Seated driving/riding pose: legs bent forward, arms reaching for handlebars/wheel
    const legAngle = vehicleType === 'bike' ? -0.95 : -1.25;
    const armAngle = vehicleType === 'bike' || vehicleType === 'scooter' ? -1.05 : -0.85;
    this.leftLegPivot.rotation.set(legAngle, 0.12, 0);
    this.rightLegPivot.rotation.set(legAngle, -0.12, 0);
    this.leftArmPivot.rotation.set(armAngle, 0, 0);
    this.rightArmPivot.rotation.set(armAngle, 0, 0);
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

  teleport(pos, yaw = 0, camYaw = null) {
    this.position.copy(pos);
    this.velocityY = 0;
    this.isGrounded = true;
    this.facingYaw = yaw;
    if (camYaw !== null) this.camYaw = camYaw;
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.facingYaw;
    this._updateCamera(1);
  }

  update(dt) {
    if (!this._enabled) return;

    let moveForward = 0;
    let moveRight = 0;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveForward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveForward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveRight += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveRight -= 1;

    const isMoving = moveForward !== 0 || moveRight !== 0;
    const wantsSprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const isSprinting = isMoving && wantsSprint && this.stamina > 1;
    if (isSprinting) {
      this.stamina = Math.max(0, this.stamina - 22 * dt);
    } else {
      this.stamina = Math.min(this.maxStamina, this.stamina + 18 * dt);
    }
    const speed = isSprinting ? this.sprintSpeed : this.walkSpeed;

    if (isMoving) {
      // Camera forward on XZ plane
      const forwardX = -Math.sin(this.camYaw);
      const forwardZ = -Math.cos(this.camYaw);
      const rightX = Math.cos(this.camYaw);
      const rightZ = -Math.sin(this.camYaw);

      let dirX = forwardX * moveForward + rightX * moveRight;
      let dirZ = forwardZ * moveForward + rightZ * moveRight;
      const len = Math.hypot(dirX, dirZ) || 1;
      dirX /= len;
      dirZ /= len;

      this.position.x += dirX * speed * dt;
      this.position.z += dirZ * speed * dt;

      const targetYaw = Math.atan2(dirX, dirZ);
      this.facingYaw = lerpAngle(this.facingYaw, targetYaw, Math.min(1, dt * 12));
    }

    // Resolve AABB collisions first so XZ is valid, then compute floor height
    this.collisionManager.resolvePlayer(this.position, 0.42, 1.75);
    const groundY = this.collisionManager.getGroundHeight(
      this.position.x,
      this.position.z,
      this.position.y
    );

    // Vertical physics & stair/floor snapping
    if (this.isGrounded && this.velocityY === 0) {
      if (this.position.y > groundY + 0.35) {
        // Stepped off a ledge
        this.isGrounded = false;
      } else {
        this.position.y = groundY;
      }
    }

    if (!this.isGrounded || this.velocityY !== 0) {
      this.velocityY -= this.gravity * dt;
      this.position.y += this.velocityY * dt;
      if (this.position.y <= groundY) {
        this.position.y = groundY;
        this.velocityY = 0;
        this.isGrounded = true;
      }
    }

    // Update character transform
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.facingYaw;

    // Procedural walk / idle animation
    this._animateCharacter(dt, isMoving, isSprinting);
    this._updateCamera(Math.min(1, dt * 14));
  }

  _animateCharacter(dt, isMoving, isSprinting) {
    if (!this.isGrounded) {
      this.leftLegPivot.rotation.x = THREE.MathUtils.lerp(this.leftLegPivot.rotation.x, 0.45, dt * 10);
      this.rightLegPivot.rotation.x = THREE.MathUtils.lerp(this.rightLegPivot.rotation.x, -0.35, dt * 10);
      this.leftArmPivot.rotation.x = THREE.MathUtils.lerp(this.leftArmPivot.rotation.x, -0.7, dt * 10);
      this.rightArmPivot.rotation.x = THREE.MathUtils.lerp(this.rightArmPivot.rotation.x, -0.7, dt * 10);
      return;
    }

    if (isMoving) {
      const freq = isSprinting ? 14 : 9.5;
      const amp = isSprinting ? 0.8 : 0.55;
      this.walkCycle += dt * freq;
      const swing = Math.sin(this.walkCycle) * amp;
      this.leftLegPivot.rotation.x = swing;
      this.rightLegPivot.rotation.x = -swing;
      this.leftArmPivot.rotation.x = -swing * 0.75;
      this.rightArmPivot.rotation.x = swing * 0.75;
    } else {
      this.leftLegPivot.rotation.x = THREE.MathUtils.lerp(this.leftLegPivot.rotation.x, 0, dt * 12);
      this.rightLegPivot.rotation.x = THREE.MathUtils.lerp(this.rightLegPivot.rotation.x, 0, dt * 12);
      this.leftArmPivot.rotation.x = THREE.MathUtils.lerp(this.leftArmPivot.rotation.x, 0, dt * 12);
      this.rightArmPivot.rotation.x = THREE.MathUtils.lerp(this.rightArmPivot.rotation.x, 0, dt * 12);
    }
  }

  _updateCamera(lerpFactor) {
    const target = new THREE.Vector3(
      this.position.x,
      this.position.y + 1.35,
      this.position.z
    );

    const horizDist = Math.cos(this.camPitch) * this.camDistance;
    const vertDist = Math.sin(this.camPitch) * this.camDistance;

    const desiredPos = new THREE.Vector3(
      target.x + Math.sin(this.camYaw) * horizDist,
      target.y + vertDist,
      target.z + Math.cos(this.camYaw) * horizDist
    );

    if (this.cameraBounds) {
      desiredPos.x = THREE.MathUtils.clamp(desiredPos.x, this.cameraBounds.minX, this.cameraBounds.maxX);
      desiredPos.y = THREE.MathUtils.clamp(desiredPos.y, this.cameraBounds.minY, this.cameraBounds.maxY);
      desiredPos.z = THREE.MathUtils.clamp(desiredPos.z, this.cameraBounds.minZ, this.cameraBounds.maxZ);
    }

    this.camera.position.lerp(desiredPos, lerpFactor);
    this.camera.lookAt(target);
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
