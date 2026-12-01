import * as THREE from 'three';

const VEHICLE_PROFILES = {
  car: {
    maxSpeed: 26,
    reverseSpeed: 9,
    accel: 14,
    brake: 26,
    drag: 2.2,
    wheelbase: 2.8,
    maxSteer: 0.34,
    steerSpeed: 1.8,
    radius: 1.45,
    wheelRadius: 0.32,
    camDist: 7.4,
    camHeight: 2.9,
    rollFactor: 0.08,
    seatOffset: { x: 0.36, y: 0.16, z: -0.18 },
  },
  bus: {
    maxSpeed: 18,
    reverseSpeed: 7,
    accel: 7.5,
    brake: 16,
    drag: 1.8,
    wheelbase: 5.6,
    maxSteer: 0.28,
    steerSpeed: 1.4,
    radius: 2.2,
    wheelRadius: 0.46,
    camDist: 12.2,
    camHeight: 4.5,
    rollFactor: 0.06,
    seatOffset: { x: 0.62, y: 0.85, z: 3.25 },
  },
  bike: {
    maxSpeed: 29,
    reverseSpeed: 5,
    accel: 19,
    brake: 28,
    drag: 2.5,
    wheelbase: 2.1,
    maxSteer: 0.28,
    steerSpeed: 2.0,
    radius: 0.85,
    wheelRadius: 0.31,
    camDist: 5.8,
    camHeight: 2.4,
    rollFactor: -0.34,
    seatOffset: { x: 0, y: 0.36, z: -0.22 },
  },
  scooter: {
    maxSpeed: 20,
    reverseSpeed: 4,
    accel: 13,
    brake: 22,
    drag: 2.4,
    wheelbase: 1.75,
    maxSteer: 0.3,
    steerSpeed: 2.2,
    radius: 0.75,
    wheelRadius: 0.22,
    camDist: 5.4,
    camHeight: 2.3,
    rollFactor: -0.26,
    seatOffset: { x: 0, y: 0.4, z: -0.22 },
  },
};

/**
 * Manages drivable vehicles from the Parking Lot with realistic Ackermann
 * steering, wheel spin, suspension pitch/roll, braking-before-reverse,
 * Space handbrake, and smooth chase camera.
 */
export class DrivableVehicleManager {
  constructor(scene, camera, collisionManager) {
    this.scene = scene;
    this.camera = camera;
    this.collisionManager = collisionManager;

    this.group = new THREE.Group();
    this.group.name = 'DrivableParkingVehicles';
    this.scene.add(this.group);

    this.vehicles = [];
    this.activeVehicle = null;
    this.keys = new Set();

    this._onKeyDown = (e) => this.keys.add(e.code);
    this._onKeyUp = (e) => this.keys.delete(e.code);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
  }

  registerFromParking(spawns) {
    spawns.forEach((s, idx) => {
      const { root, tiltGroup, wheels, frontPivots } = s.built;
      root.position.set(s.x, 0, s.z);
      root.rotation.y = s.ry;
      this.group.add(root);

      this.vehicles.push({
        id: `park-veh-${idx}`,
        type: s.type,
        name: s.name,
        profile: VEHICLE_PROFILES[s.type],
        root,
        tiltGroup,
        wheels,
        frontPivots,
        position: new THREE.Vector3(s.x, 0, s.z),
        yaw: s.ry,
        speed: 0,
        steerAngle: 0,
        pitch: 0,
        roll: 0,
        gear: 'N',
      });
    });
  }

  setVisible(visible) {
    this.group.visible = visible;
  }

  findNearestVehicle(playerPos, maxDist = 4.2) {
    let best = null;
    let bestD = maxDist;
    for (const v of this.vehicles) {
      const d = playerPos.distanceTo(v.position);
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }
    return best;
  }

  enterVehicle(v, player) {
    this.activeVehicle = v;
    player.setEnabled(false);
    player.setHidden(false);
    player.setDrivingPose(v.type);
    const s = v.profile.seatOffset;
    v.tiltGroup.add(player.mesh);
    player.mesh.position.set(s.x, s.y, s.z);
    player.mesh.rotation.set(0, 0, 0);
  }

  exitVehicle(player) {
    if (!this.activeVehicle) return;
    const v = this.activeVehicle;
    v.speed *= 0.25;
    this.scene.add(player.mesh);
    player.setDrivingPose(null);
    const sideX = Math.cos(v.yaw) * (v.profile.radius + 1.0);
    const sideZ = -Math.sin(v.yaw) * (v.profile.radius + 1.0);
    const exitPos = new THREE.Vector3(v.position.x + sideX, 0, v.position.z + sideZ);
    this.collisionManager.resolvePlayer(exitPos, 0.42, 1.75);
    player.teleport(exitPos, v.yaw, v.yaw + Math.PI);
    player.setHidden(false);
    player.setEnabled(true);
    this.activeVehicle = null;
  }

  update(dt, player) {
    if (!this.activeVehicle) return null;

    const v = this.activeVehicle;
    const p = v.profile;

    const accelInput = this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0;
    const brakeInput = this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0;
    const steerInput =
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) -
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0);
    const handbrake = this.keys.has('Space');

    // Realistic Throttle / Brake / Reverse
    let targetPitch = 0;
    if (accelInput) {
      if (v.speed < -0.5) {
        v.speed = Math.min(0, v.speed + p.brake * dt);
      } else {
        const torqueScale = 1 - 0.35 * (Math.abs(v.speed) / p.maxSpeed);
        v.speed = Math.min(p.maxSpeed, v.speed + p.accel * torqueScale * dt);
        targetPitch = -0.025;
      }
    } else if (brakeInput) {
      if (v.speed > 0.5) {
        v.speed = Math.max(0, v.speed - p.brake * dt);
        targetPitch = 0.035;
      } else {
        v.speed = Math.max(-p.reverseSpeed, v.speed - p.accel * 0.65 * dt);
        targetPitch = 0.015;
      }
    } else {
      // Natural rolling resistance
      const dragDrop = p.drag * dt;
      if (Math.abs(v.speed) <= dragDrop) v.speed = 0;
      else v.speed -= Math.sign(v.speed) * dragDrop;
    }

    if (handbrake) {
      const hbDrop = p.brake * 1.4 * dt;
      if (Math.abs(v.speed) <= hbDrop) v.speed = 0;
      else v.speed -= Math.sign(v.speed) * hbDrop;
      targetPitch = 0.03;
    }

    // Speed-sensitive Ackermann steering (smooth, controlled sensitivity)
    const speedRatio = Math.min(1, Math.abs(v.speed) / p.maxSpeed);
    const effectiveMaxSteer = p.maxSteer * (1 - 0.62 * speedRatio);
    const targetSteer = steerInput * effectiveMaxSteer;
    v.steerAngle = THREE.MathUtils.lerp(v.steerAngle, targetSteer, Math.min(1, dt * p.steerSpeed * 2.0));

    // Bicycle / Ackermann yaw integration: yawRate = (speed / wheelbase) * tan(steerAngle)
    if (Math.abs(v.speed) > 0.05) {
      const yawRate = (v.speed / p.wheelbase) * Math.tan(v.steerAngle) * 0.65;
      v.yaw += yawRate * dt * (handbrake ? 1.25 : 1.0);
    }

    // Move & resolve world collisions
    const prevX = v.position.x;
    const prevZ = v.position.z;
    v.position.x += Math.sin(v.yaw) * v.speed * dt;
    v.position.z += Math.cos(v.yaw) * v.speed * dt;

    this.collisionManager.resolvePlayer(v.position, p.radius, 2.2);
    const actualMove = Math.hypot(v.position.x - prevX, v.position.z - prevZ);
    const expectedMove = Math.abs(v.speed) * dt;
    if (expectedMove > 0.05 && actualMove < expectedMove * 0.45) {
      v.speed *= 0.4;
    }

    // Update wheel spin, front wheel steering, and suspension roll/pitch
    const spinDelta = (v.speed * dt) / p.wheelRadius;
    v.wheels.forEach((w) => {
      w.rotation.x += spinDelta;
    });
    v.frontPivots.forEach((piv) => {
      piv.rotation.y = v.steerAngle;
    });

    const targetRoll = v.steerAngle * speedRatio * p.rollFactor * 2.2;
    v.pitch = THREE.MathUtils.lerp(v.pitch, targetPitch, Math.min(1, dt * 8));
    v.roll = THREE.MathUtils.lerp(v.roll, targetRoll, Math.min(1, dt * 8));

    v.root.position.copy(v.position);
    v.root.rotation.y = v.yaw;
    v.tiltGroup.rotation.x = v.pitch;
    v.tiltGroup.rotation.z = v.roll;

    // Sync player position & chase camera
    player.position.copy(v.position);
    player.facingYaw = v.yaw;

    const camTarget = new THREE.Vector3(v.position.x, v.position.y + 1.4, v.position.z);
    const desiredCam = new THREE.Vector3(
      v.position.x - Math.sin(v.yaw) * p.camDist,
      v.position.y + p.camHeight,
      v.position.z - Math.cos(v.yaw) * p.camDist
    );
    this.camera.position.lerp(desiredCam, Math.min(1, dt * 6.5));
    this.camera.lookAt(camTarget);

    v.gear = v.speed > 0.4 ? 'D' : v.speed < -0.4 ? 'R' : 'N';

    return {
      name: v.name,
      speedKmh: Math.round(Math.abs(v.speed) * 3.6),
      gear: v.gear,
    };
  }
}
