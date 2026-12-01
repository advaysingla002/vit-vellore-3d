import { Engine } from './core/engine.js';
import { CollisionManager } from './core/collisionManager.js';
import { PlayerController } from './player/playerController.js';
import { ZoneRegistry } from './world/zoneRegistry.js';
import { DrivableVehicleManager } from './vehicles/drivableVehicles.js';
import { HUD } from './ui/hud.js';

const appEl = document.getElementById('app');

const engine = new Engine(appEl);
const collisionManager = new CollisionManager();
const zoneRegistry = new ZoneRegistry(engine.scene, collisionManager);
zoneRegistry.loadAll();

const player = new PlayerController(
  engine.scene,
  engine.camera,
  engine.renderer.domElement,
  collisionManager
);

const vehicleManager = new DrivableVehicleManager(engine.scene, engine.camera, collisionManager);
vehicleManager.registerFromParking(zoneRegistry.drivableSpawns || []);

const hud = new HUD();

let activeTrigger = null;
let nearbyVehicle = null;
let isTransitioning = false;
let lastExteriorSpawn = null;

function findNearestTrigger() {
  const triggers = zoneRegistry.getActiveTriggers();
  let best = null;
  let bestDist = Infinity;

  for (let i = 0; i < triggers.length; i++) {
    const t = triggers[i];
    const dx = player.position.x - t.position.x;
    const dz = player.position.z - t.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= t.radius && dist < bestDist) {
      best = t;
      bestDist = dist;
    }
  }
  return best;
}

function handleInteraction() {
  if (!activeTrigger || isTransitioning || vehicleManager.activeVehicle) return;

  isTransitioning = true;
  player.setEnabled(false);
  hud.setFade(true);

  const trigger = activeTrigger;

  setTimeout(() => {
    if (trigger.action === 'enter-interior') {
      lastExteriorSpawn = trigger.returnSpawn.clone();
      const interior = zoneRegistry.enterInterior(trigger.targetInterior);
      if (interior) {
        vehicleManager.setVisible(false);
        engine.setEnvironmentMode(trigger.targetInterior === 'mgrBlock' ? 'courtyard' : 'interior');
        player.setCameraBounds(interior.cameraBounds || null);
        player.setCameraDistanceLimits(2.2, 9.5, trigger.targetInterior === 'mgrBlock' ? 5.2 : 4.5);
        const useBack = trigger.spawnKey === 'back' && interior.backSpawnPoint;
        const spawnPt = useBack ? interior.backSpawnPoint : interior.spawnPoint;
        const spawnYaw = useBack ? interior.backSpawnYaw : interior.spawnYaw;
        const camYaw = useBack ? Math.PI : 0;
        player.teleport(spawnPt, spawnYaw, camYaw);
      }
    } else if (trigger.action === 'exit-interior') {
      const prevInteriorId = zoneRegistry.activeInteriorId;
      zoneRegistry.exitToExterior();
      vehicleManager.setVisible(true);
      engine.setEnvironmentMode('exterior');
      player.setCameraBounds(null);
      player.setCameraDistanceLimits(2.8, 15, 7.2);
      if (prevInteriorId === 'mgrBlock' && trigger.exitSide === 'back' && zoneRegistry.mgrBackReturn) {
        const ret = zoneRegistry.mgrBackReturn;
        player.teleport(ret.spawn, ret.yaw, ret.camYaw);
      } else if (prevInteriorId === 'mgrBlock' && zoneRegistry.mgrFrontReturn) {
        const ret = zoneRegistry.mgrFrontReturn;
        player.teleport(ret.spawn, ret.yaw, ret.camYaw);
      } else if (lastExteriorSpawn) {
        player.teleport(lastExteriorSpawn, 0, Math.PI);
      }
    }

    setTimeout(() => {
      hud.setFade(false);
      player.setEnabled(true);
      isTransitioning = false;
    }, 180);
  }, 280);
}

function handleVehicleToggle() {
  if (zoneRegistry.currentMode !== 'exterior' || isTransitioning) return;
  if (vehicleManager.activeVehicle) {
    vehicleManager.exitVehicle(player);
  } else if (nearbyVehicle) {
    vehicleManager.enterVehicle(nearbyVehicle, player);
  }
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyE') handleInteraction();
  if (e.code === 'KeyF') handleVehicleToggle();
});

engine.onUpdate((dt) => {
  const vehicleTelemetry = vehicleManager.update(dt, player);
  if (!vehicleManager.activeVehicle) {
    player.update(dt);
  }
  zoneRegistry.update(dt);

  activeTrigger = findNearestTrigger();
  nearbyVehicle =
    zoneRegistry.currentMode === 'exterior' && !vehicleManager.activeVehicle
      ? vehicleManager.findNearestVehicle(player.position)
      : null;

  if (activeTrigger && !vehicleManager.activeVehicle) {
    hud.setInteractPrompt({ key: 'E', label: activeTrigger.label });
  } else if (nearbyVehicle) {
    hud.setInteractPrompt({ key: 'F', label: `Drive ${nearbyVehicle.name}` });
  } else {
    hud.setInteractPrompt(null);
  }

  hud.setSpeedometer(vehicleTelemetry);
  hud.setZoneName(zoneRegistry.getZoneDisplayName(player.position));
  hud.updateMinimap(
    player.position,
    player.facingYaw,
    zoneRegistry.currentMode,
    zoneRegistry.landmarks,
    zoneRegistry.activeInteriorId,
    vehicleManager.vehicles
  );
});

engine.start();
