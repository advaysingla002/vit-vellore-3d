import { Engine } from './core/engine.js';
import { CollisionManager } from './core/collisionManager.js';
import { PlayerController } from './player/playerController.js';
import { ZoneRegistry } from './world/zoneRegistry.js';
import { DrivableVehicleManager } from './vehicles/drivableVehicles.js';
import { HUD } from './ui/hud.js';
import { CampusAudioManager } from './core/campusAudio.js';
import { enhanceSceneRealism } from './core/realismEnhancer.js';
import { CampusWaterSystem } from './core/waterSystem.js';
import { CampusPopulationManager } from './world/campusPopulation.js';
import { buildCampusTransitInfra } from './world/campusTransitInfra.js';
import { CampusInteractionRegistry } from './core/interactions.js';
import { toggleInteractiveDoor } from './core/doors.js';
import { CampusOptimizer } from './core/optimizer.js';

const appEl = document.getElementById('app');

const engine = new Engine(appEl);
const collisionManager = new CollisionManager();
const waterSystem = new CampusWaterSystem(engine.scene, engine.weather);
const interactionRegistry = new CampusInteractionRegistry();
const zoneRegistry = new ZoneRegistry(engine.scene, collisionManager, waterSystem);
zoneRegistry.loadAll();

const transitInfra = buildCampusTransitInfra(collisionManager);
engine.scene.add(transitInfra.group);
zoneRegistry.exteriorGroups.push(transitInfra.group);

const populationManager = new CampusPopulationManager(engine.scene, collisionManager);
enhanceSceneRealism(engine.scene, engine.weather);

const optimizer = new CampusOptimizer(engine.scene, engine.camera);
zoneRegistry.registerWithOptimizer(optimizer);

zoneRegistry.onInteriorBuilt = (id, interior) => {
  if (!interior || !interior.group) return;
  enhanceSceneRealism(interior.group, engine.weather);
  populationManager.ensureInteriorCrowd(id, interior.group);
  optimizer.freezeStaticGroup(interior.group, false);
};

const player = new PlayerController(
  engine.scene,
  engine.camera,
  engine.renderer.domElement,
  collisionManager
);
player.setWaterSystem(waterSystem);

const vehicleManager = new DrivableVehicleManager(engine.scene, engine.camera, collisionManager);
vehicleManager.registerFromParking(zoneRegistry.drivableSpawns || []);

const hud = new HUD();
const campusAudio = new CampusAudioManager();

const QUALITY_ORDER = ['auto', 'smooth', 'high', 'low'];
engine.onPerfUpdate = (stats) => hud.setPerfStats(stats);
hud.onQualityToggle(() => {
  const idx = QUALITY_ORDER.indexOf(engine.getQualityMode());
  const next = QUALITY_ORDER[(idx + 1) % QUALITY_ORDER.length];
  engine.setQualityMode(next);
  hud.setPerfStats(engine.getPerfStats());
  const labels = { auto: 'Auto (60 FPS)', smooth: 'Smooth 60 FPS', high: 'High (Bloom + 2K Shadows)', low: 'Fast' };
  hud.showToast(`Graphics Quality: ${labels[next]}`, 2000);
});

vehicleManager.setAudioManager(campusAudio);

hud.onGarageSpawn((archetypeId, colorHex, autoEnter) => {
  if (zoneRegistry.currentMode !== 'exterior' || isTransitioning) return;
  vehicleManager.spawnVehicle(archetypeId, colorHex, player, autoEnter);
});

hud.onWaterControlChange(
  (change) => {
    if (change.preset) {
      const cfg = waterSystem.applyOceanPreset(change.preset);
      hud.syncWaterControls(cfg);
      hud.showToast(`VIT Lake Water Preset: ${cfg.label}`, 2000);
    } else {
      waterSystem.updateOceanParams(change);
    }
  },
  () => {
    if (zoneRegistry.currentMode !== 'exterior' || isTransitioning) return;
    if (vehicleManager.activeVehicle) vehicleManager.exitVehicle(player);
    player.teleport(301, 1.35, -56, -1.25, 2.0);
    hud.showToast('Teleported to VIT Lake Boardwalk — Adjust Foam Sliders Live!', 2600);
  }
);

hud.onWeatherSelect((presetId) => {
  const preset = engine.weather.applyPreset(presetId, true);
  hud.setActiveWeather(preset.id);
});

let activeTrigger = null;
let nearbyVehicle = null;
let resolvedAction = null;
let isTransitioning = false;
let lastExteriorSpawn = null;

function findNearestTrigger() {
  if (player.isSpectating) return null;
  const triggers = zoneRegistry.getActiveTriggers();
  let best = null;
  let bestDist = Infinity;

  for (let i = 0; i < triggers.length; i++) {
    const t = triggers[i];
    const dy = Math.abs(player.position.y - t.position.y);
    if (dy > 2.2) continue;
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
  if (isTransitioning || vehicleManager.activeVehicle || player.isSpectating) return;

  const action =
    resolvedAction ||
    interactionRegistry.resolveBestAction({
      player,
      buildingTrigger: activeTrigger,
      nearbyVehicle,
      isExterior: zoneRegistry.currentMode === 'exterior',
      activeInteriorId: zoneRegistry.activeInteriorId,
      populationManager,
    });
  if (!action) return;

  if (action.type === 'stand') {
    player.standFromBench();
    return;
  }
  if (action.type === 'seat') {
    player.sitOnBench(action.seat);
    hud.showToast('Seated — Press E or Move to Stand Up', 2400);
    return;
  }
  if (action.type === 'door') {
    const opened = toggleInteractiveDoor(action.door);
    hud.showToast(opened ? 'Door Opened' : 'Door Closed', 1500);
    return;
  }
  if (action.type === 'npc') {
    hud.showToast(interactionRegistry.nextNPCDialogue(action.npc), 4500);
    return;
  }
  if (action.type !== 'building' || !action.trigger) return;

  isTransitioning = true;
  player.setEnabled(false);
  hud.setFade(true);

  const trigger = action.trigger;

  setTimeout(() => {
    if (trigger.action === 'use-lift') {
      player.teleport(trigger.targetPos, 0, Math.PI);
    } else if (trigger.action === 'enter-interior') {
      campusAudio.stopVehicleSound();
      lastExteriorSpawn = (trigger.returnSpawn || player.position).clone();
      const interior = zoneRegistry.enterInterior(trigger.targetInterior);
      if (interior) {
        vehicleManager.setVisible(false);
        populationManager.setVisible(false);
        hud.toggleGarage(false);
        hud.toggleWaterLab(false);
        const isOpenTop = trigger.targetInterior === 'mgrBlock' || trigger.targetInterior === 'gdnBlock';
        engine.setEnvironmentMode(isOpenTop ? 'courtyard' : 'interior');
        player.setCameraBounds(interior.cameraBounds || null);
        player.setCameraDistanceLimits(2.2, 9.5, isOpenTop ? 5.2 : 4.5);
        const useBack = trigger.spawnKey === 'back' && interior.backSpawnPoint;
        const spawnPt = useBack ? interior.backSpawnPoint : interior.spawnPoint;
        const spawnYaw = useBack ? interior.backSpawnYaw : interior.spawnYaw;
        const camYaw = useBack ? Math.PI : 0;
        player.setActiveInteriorId(trigger.targetInterior);
        player.teleport(spawnPt, spawnYaw, camYaw);
      }
    } else if (trigger.action === 'exit-interior') {
      const prevInteriorId = zoneRegistry.activeInteriorId;
      zoneRegistry.exitToExterior();
      player.setActiveInteriorId(null);
      vehicleManager.setVisible(true);
      populationManager.setVisible(true);
      engine.setEnvironmentMode('exterior');
      player.setCameraBounds(null);
      player.setCameraDistanceLimits(2.8, 15, 7.2);
      if (prevInteriorId === 'mgrBlock' && trigger.exitSide === 'back' && zoneRegistry.mgrBackReturn) {
        const ret = zoneRegistry.mgrBackReturn;
        player.teleport(ret.spawn, ret.yaw, ret.camYaw);
      } else if (prevInteriorId === 'mgrBlock' && zoneRegistry.mgrFrontReturn) {
        const ret = zoneRegistry.mgrFrontReturn;
        player.teleport(ret.spawn, ret.yaw, ret.camYaw);
      } else if (prevInteriorId === 'hospital' && zoneRegistry.hospitalReturn) {
        const ret = zoneRegistry.hospitalReturn;
        player.teleport(ret.spawn, ret.yaw, ret.camYaw);
      } else if (prevInteriorId === 'gdnBlock' && zoneRegistry.gdnReturn) {
        const ret = zoneRegistry.gdnReturn;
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
  if (zoneRegistry.currentMode !== 'exterior' || isTransitioning || player.isSpectating) return;
  if (vehicleManager.activeVehicle) {
    vehicleManager.exitVehicle(player);
  } else if (nearbyVehicle) {
    vehicleManager.enterVehicle(nearbyVehicle, player);
  }
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && hud.isGarageOpen()) {
    hud.toggleGarage(false);
    return;
  }
  if (e.code === 'KeyP' && !e.repeat && zoneRegistry.currentMode === 'exterior' && !isTransitioning) {
    if (vehicleManager.activeVehicle) {
      hud.showToast('Exit the vehicle before enabling spectator mode.', 2600);
      return;
    }
    const enabled = player.setSpectating(!player.isSpectating);
    activeTrigger = null;
    nearbyVehicle = null;
    resolvedAction = null;
    hud.setInteractPrompt(null);
    hud.showToast(
      enabled
        ? 'Spectator mode: WASD move · Space rise · Ctrl descend · Shift boost · P return'
        : 'Returned to player view.',
      5200
    );
    return;
  }
  if (e.code === 'KeyG' && zoneRegistry.currentMode === 'exterior' && !isTransitioning && !player.isSpectating) {
    hud.toggleGarage();
    return;
  }
  if (e.code === 'KeyT' && zoneRegistry.currentMode === 'exterior' && !isTransitioning && !player.isSpectating) {
    hud.toggleWaterLab();
    return;
  }
  if (e.code === 'KeyE') handleInteraction();
  if (e.code === 'KeyF') handleVehicleToggle();
  if (e.code === 'KeyV') {
    const preset = engine.weather.cyclePreset();
    hud.setActiveWeather(preset.id);
  }
  if (vehicleManager.activeVehicle) {
    if (e.code === 'KeyC') vehicleManager.cycleCamera(player);
    if (e.code === 'KeyX') vehicleManager.cycleSeat(player);
    if (e.code === 'KeyL') vehicleManager.toggleHeadlights();
    if (e.code === 'KeyI') vehicleManager.toggleEngine();
    if (e.code === 'KeyH') vehicleManager.honkHorn();
    if (e.code === 'KeyQ') vehicleManager.setIndicator('left');
    if (e.code === 'KeyR') vehicleManager.setIndicator('right');
    if (e.code === 'KeyZ') vehicleManager.setIndicator('hazard');
  }
});

engine.onUpdate((dt) => {
  const isExterior = zoneRegistry.currentMode === 'exterior';
  const nightOrRain = engine.weather.currentNightFactor > 0.3 || engine.weather.currentRainIntensity > 0.3;

  if (isExterior) {
    transitInfra.update(dt, player.position, vehicleManager.activeVehicle, nightOrRain);
  }
  populationManager.update(dt, player.position, isExterior, zoneRegistry.activeInteriorId);
  optimizer.update(engine.camera.position, isExterior);

  const vehicleTelemetry = vehicleManager.update(dt, player);
  if (vehicleManager.activeVehicle) {
    const v = vehicleManager.activeVehicle;
    if (v.engineOn) {
      campusAudio.updateVehicleSound(v.profile.audioProfile || v.type, Math.abs(v.speed) / v.profile.maxSpeed);
    } else {
      campusAudio.stopVehicleSound();
    }
  } else {
    campusAudio.stopVehicleSound();
    player.update(dt);
  }
  campusAudio.updateBirdAmbience(dt, player.position, isExterior);
  waterSystem.update(dt, engine.camera, player.position, zoneRegistry.activeInteriorId);
  engine.updateShadowTarget(player.position.x, player.position.z);
  zoneRegistry.update(dt, player.position);

  activeTrigger = findNearestTrigger();
  nearbyVehicle =
    isExterior && !vehicleManager.activeVehicle && !player.isSpectating
      ? vehicleManager.findNearestVehicle(player.position)
      : null;

  if (!vehicleManager.activeVehicle && !player.isSpectating) {
    resolvedAction = interactionRegistry.resolveBestAction({
      player,
      buildingTrigger: activeTrigger,
      nearbyVehicle,
      isExterior,
      activeInteriorId: zoneRegistry.activeInteriorId,
      populationManager,
    });
    hud.setInteractPrompt(resolvedAction);
  } else {
    resolvedAction = null;
    hud.setInteractPrompt(null);
  }

  hud.setTimeAndWeatherLabel(engine.weather.getFormattedTimeAndLabel());
  hud.setSpeedometer(vehicleTelemetry);
  const baseZone = zoneRegistry.getZoneDisplayName(player.position);
  const waterTag = player.isSwimming
    ? ' · Swimming (Shift Sprint · C Dive · Space Vault)'
    : player.isInWater
      ? ' · Wading'
      : '';
  hud.setZoneName(`${baseZone}${waterTag}`);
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
