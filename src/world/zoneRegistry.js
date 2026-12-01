import { buildCampusEnvironment } from './campusEnvironment.js';
import { buildParkingLot } from './parkingLot.js';
import { buildMainBuilding } from '../buildings/mainBuilding.js';
import { buildCDMMBuilding } from '../buildings/cdmmBuilding.js';
import { buildLibraryBuilding } from '../buildings/libraryBuilding.js';
import { buildAnnaAuditorium } from '../buildings/annaAuditorium.js';
import { buildMGRBlockInterior } from '../interiors/mgrBlockInterior.js';
import { buildLibraryInterior } from '../interiors/libraryInterior.js';
import { buildAnnaAuditoriumInterior } from '../interiors/annaAuditoriumInterior.js';

/**
 * Central Zone Registry: loads the handcrafted VIT Vellore campus zones,
 * buildings, parking lot, and enterable interiors.
 */
export class ZoneRegistry {
  constructor(scene, collisionManager) {
    this.scene = scene;
    this.collisionManager = collisionManager;

    this.exteriorGroups = [];
    this.interiors = new Map();
    this.exteriorTriggers = [];
    this.landmarks = [];

    this.currentMode = 'exterior';
    this.activeInteriorId = null;
    this.exteriorBounds = { minX: -130, maxX: 140, minZ: -175, maxZ: 62 };
  }

  loadAll() {
    this.collisionManager.setWorldBounds(this.exteriorBounds);

    // 1. Campus Plaza, Roads & Fleming Fountain Roundabout
    const envGroup = buildCampusEnvironment(this.collisionManager);
    this.scene.add(envGroup);
    this.exteriorGroups.push(envGroup);
    this.envGroup = envGroup;

    this.landmarks.push(
      { name: 'Fountain Plaza', x: 0, z: 10, w: 18, d: 18, color: '#8b4c42', isCircle: true },
      { name: 'VIT Main Gate', x: 0, z: 44, w: 26, d: 6, color: '#c8ccd0' }
    );

    // 1b. Campus Vehicle Parking Lot (West of Chandra Avenue)
    const parking = buildParkingLot(this.collisionManager);
    this.scene.add(parking.group);
    this.exteriorGroups.push(parking.group);
    this.landmarks.push(parking.landmark);
    this.drivableSpawns = parking.drivableSpawns;

    // 2. Dr. M.G.R Block (Main Building — Front & Back Entrances)
    const mainBldg = buildMainBuilding(this.collisionManager);
    this.scene.add(mainBldg.group);
    this.exteriorGroups.push(mainBldg.group);
    this.mgrFrontReturn = { spawn: mainBldg.exteriorSpawn, yaw: 0, camYaw: Math.PI };
    this.mgrBackReturn = {
      spawn: mainBldg.backEntranceTrigger.returnSpawn,
      yaw: mainBldg.backEntranceTrigger.returnYaw,
      camYaw: mainBldg.backEntranceTrigger.returnCamYaw,
    };
    this.exteriorTriggers.push(
      { ...mainBldg.entranceTrigger, returnSpawn: mainBldg.exteriorSpawn },
      mainBldg.backEntranceTrigger
    );
    this.landmarks.push(mainBldg.landmark);

    // 2b. CDMM Building (West of MGR Block across Chandra Avenue)
    const cdmm = buildCDMMBuilding(this.collisionManager);
    this.scene.add(cdmm.group);
    this.exteriorGroups.push(cdmm.group);
    this.landmarks.push(cdmm.landmark);

    // 3. Periyar EVR Central Library & Front Garden (East of MGR Block)
    const library = buildLibraryBuilding(this.collisionManager);
    this.scene.add(library.group);
    this.exteriorGroups.push(library.group);
    this.exteriorTriggers.push({
      ...library.entranceTrigger,
      returnSpawn: library.exteriorSpawn,
    });
    this.landmarks.push(library.landmark, library.gardenLandmark);

    // 3b. Anna Auditorium (Behind MGR Block across Fleming Road)
    const anna = buildAnnaAuditorium(this.collisionManager);
    this.scene.add(anna.group);
    this.exteriorGroups.push(anna.group);
    this.exteriorTriggers.push({
      ...anna.entranceTrigger,
      returnSpawn: anna.exteriorSpawn,
    });
    this.landmarks.push(anna.landmark);

    // 4. Full 4-Floor Dr. M.G.R Block Interior
    const mgrBlock = buildMGRBlockInterior(this.collisionManager);
    this.scene.add(mgrBlock.group);
    this.interiors.set('mgrBlock', mgrBlock);

    // 5. 4-Level Periyar EVR Central Library Interior
    const libraryInterior = buildLibraryInterior(this.collisionManager);
    this.scene.add(libraryInterior.group);
    this.interiors.set('library', libraryInterior);

    // 6. Massive 2,500-Seat Anna Auditorium Interior
    const annaInterior = buildAnnaAuditoriumInterior(this.collisionManager);
    this.scene.add(annaInterior.group);
    this.interiors.set('annaAuditorium', annaInterior);
  }

  enterInterior(id) {
    const interior = this.interiors.get(id);
    if (!interior) return null;

    this.exteriorGroups.forEach((g) => {
      g.visible = false;
    });
    interior.group.visible = true;
    this.currentMode = 'interior';
    this.activeInteriorId = id;
    this.collisionManager.setActiveGroup(id);
    this.collisionManager.setWorldBounds(interior.bounds);
    return interior;
  }

  exitToExterior() {
    this.interiors.forEach((interior) => {
      interior.group.visible = false;
    });
    this.exteriorGroups.forEach((g) => {
      g.visible = true;
    });
    this.currentMode = 'exterior';
    this.activeInteriorId = null;
    this.collisionManager.setActiveGroup('exterior');
    this.collisionManager.setWorldBounds(this.exteriorBounds);
  }

  getActiveTriggers() {
    if (this.currentMode === 'interior' && this.activeInteriorId) {
      const interior = this.interiors.get(this.activeInteriorId);
      return interior ? [interior.exitTrigger, interior.backExitTrigger].filter(Boolean) : [];
    }
    return this.exteriorTriggers;
  }

  getZoneDisplayName(playerPos) {
    if (this.currentMode === 'interior' && this.activeInteriorId === 'annaAuditorium') {
      return 'Anna Auditorium (2,500 Capacity)';
    }
    if (this.currentMode === 'interior' && this.activeInteriorId === 'library') {
      const level = Math.min(3, Math.max(0, Math.floor((playerPos.y + 0.5) / 4.2)));
      if (level === 0 && playerPos.z > 9.0) {
        return 'Periyar Central Library — Face Scanner Entry';
      }
      return level === 0
        ? 'Periyar Central Library — Ground Floor (AC)'
        : `Periyar Central Library — Floor ${level} (AC)`;
    }
    if (this.currentMode === 'interior' && this.activeInteriorId === 'mgrBlock') {
      const floor = Math.min(4, Math.max(1, Math.floor((playerPos.y + 0.5) / 4.4) + 1));
      if (floor === 1 && playerPos.x >= -41 && playerPos.x <= -7 && Math.abs(playerPos.z) < 11) {
        return 'Dr. M.G.R Block — West Courtyard Garden';
      }
      if (floor === 1 && playerPos.x >= 7 && playerPos.x <= 41 && Math.abs(playerPos.z) < 11) {
        return 'Dr. M.G.R Block — East Courtyard Garden';
      }
      if (playerPos.x >= 2.0 && playerPos.x <= 6.8 && Math.abs(playerPos.z) < 5.5) {
        return `Dr. M.G.R Block — Floor ${floor} Central Stairwell`;
      }
      if (Math.abs(playerPos.x) > 44.5) {
        return `Dr. M.G.R Block — Floor ${floor} Washrooms`;
      }
      if (Math.abs(playerPos.z) > 14) {
        if (floor === 1) return 'Dr. M.G.R Block — Floor 1 Executive Offices';
        return `Dr. M.G.R Block — Floor ${floor} Classrooms`;
      }
      if (Math.abs(playerPos.x) <= 7 && Math.abs(playerPos.z) <= 11) {
        return floor === 1
          ? 'Dr. M.G.R Block — Floor 1 Grand Atrium'
          : `Dr. M.G.R Block — Floor ${floor} Central Spine`;
      }
      return `Dr. M.G.R Block — Floor ${floor} Corridor`;
    }
    if (playerPos.z < -80) {
      return 'Fleming Road — Anna Auditorium';
    }
    if (playerPos.x < -68 && playerPos.z < -6) {
      return 'CDMM Building (Chandra Avenue)';
    }
    if (playerPos.x < -68 && playerPos.z >= -6 && playerPos.z < 34) {
      return 'Campus Vehicle Parking (P)';
    }
    if (playerPos.x > 66 && playerPos.z < -15) {
      return playerPos.z > -32 ? 'Periyar Library Garden' : 'Periyar EVR Central Library';
    }
    if (playerPos.z < -8) return 'Dr. M.G.R Block Forecourt (King Road)';
    if (playerPos.z < 24 && Math.abs(playerPos.x) < 20) return 'Main Gate Fountain Plaza';
    if (playerPos.z > 36) return 'VIT Main Gate';
    return 'VIT Vellore Campus';
  }

  update(dt) {
    if (this.currentMode === 'exterior' && this.envGroup && this.envGroup.userData.update) {
      this.envGroup.userData.update(dt);
    }
    if (this.currentMode === 'interior' && this.activeInteriorId) {
      const interior = this.interiors.get(this.activeInteriorId);
      if (interior && interior.update) interior.update(dt);
    }
  }
}
