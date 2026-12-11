import { buildCampusEnvironment } from './campusEnvironment.js';
import { buildParkingLot, createRealisticMotorbike } from './parkingLot.js';
import { VEHICLE_CATALOG } from '../vehicles/vehicleCatalog.js';
import { buildVehicleModel } from '../vehicles/vehicleModels.js';
import { buildKalpanaChawlaGround } from './kalpanaChawlaGround.js';
import { buildMainBuilding } from '../buildings/mainBuilding.js';
import { buildCDMMBuilding } from '../buildings/cdmmBuilding.js';
import { buildLibraryBuilding } from '../buildings/libraryBuilding.js';
import { buildSMVBlock } from '../buildings/smvBlock.js';
import { buildFoodysAndGreenos } from '../buildings/foodysAndGreenos.js';
import { buildAnnaAuditorium } from '../buildings/annaAuditorium.js';
import { buildGDNAndHospital } from '../buildings/gdnBlock.js';
import { buildGirlsHostelComplex } from '../buildings/girlsHostelComplex.js';
import { buildAnnaAudiSportsComplex } from './sportsComplex.js';
import { buildWoodysAndGarden } from './woodysAndGarden.js';
import { buildTTSportsZone } from './ttSportsZone.js';
import { buildEastFoodPlazaAndParking } from './eastFoodPlaza.js';
import { buildVITLake } from './vitLake.js';
import { buildTechnologyTower } from '../buildings/technologyTower.js';
import { buildSilverJubileeTower } from '../buildings/silverJubileeTower.js';
import { buildMGRBlockInterior } from '../interiors/mgrBlockInterior.js';
import { buildLibraryInterior } from '../interiors/libraryInterior.js';
import { buildSMVInterior } from '../interiors/smvInterior.js';
import { buildAnnaAuditoriumInterior } from '../interiors/annaAuditoriumInterior.js';
import { buildGDNAndHospitalInterior } from '../interiors/gdnAndHospitalInterior.js';
import { buildHospitalInterior } from '../interiors/hospitalInterior.js';
import { buildGirlsHostelInterior } from '../interiors/girlsHostelInterior.js';
import { buildTechnologyTowerInterior } from '../interiors/technologyTowerInterior.js';
import { buildSJTInterior } from '../interiors/sjtInterior.js';
import { buildEastCampusZone } from './eastCampusZone.js';
import { buildRailwayCorridor, RAILWAY_CORRIDOR_LAYOUT } from './railwayCorridor.js';
import { buildWalkwaySheds } from './walkwaySheds.js';
import {
  buildTTAnnexeInterior,
  buildBalajiBookStoreInterior,
} from '../interiors/eastCampusShopsAndAnnexe.js';
import { buildMotherTeresaInterior } from '../interiors/motherTeresaInterior.js';
import { buildWomenSportsInterior } from '../interiors/womenSportsInterior.js';
import { buildJhansiRaniInterior } from '../interiors/jhansiRaniInterior.js';
import { buildOrianaHavenInterior, buildAuroraHallInterior } from '../interiors/luxuryHostelInterior.js';
import { buildCDMMInterior } from '../interiors/cdmmInterior.js';
import { buildVITSportsWorld } from './vitSportsWorld.js';
import { buildMensHostelComplex } from './mensHostelComplex.js';
import { buildMensHostelACZone } from './mensHostelAC.js';
import { buildMensHostelEastZone } from './mensHostelEastZone.js';
import { buildMensHostelNorthZone } from './mensHostelNorthZone.js';
import { buildMensHostelFarEastZone } from './mensHostelFarEastZone.js';
import { buildNorthSportsComplex } from './northSportsComplex.js';
import { buildPRPAndMGBZone } from '../buildings/prpAndMgbZone.js';
import { buildMensHostelACInterior } from '../interiors/mensHostelACInterior.js';
import { buildIndoorStadiumInterior } from '../interiors/indoorStadiumInterior.js';
import { buildMainGateExterior } from './mainGateExterior.js';
import { CampusWaterSystem } from '../core/waterSystem.js';
import { updateInteractiveDoors } from '../core/doors.js';

/**
 * Central Zone Registry: loads the handcrafted VIT Vellore campus zones,
 * buildings, sports facilities, water systems, parking lot, and enterable interiors.
 */
/**
 * Lazy LRU Interior Cache Store (Map-compatible API):
 * Builds heavy multi-floor interior scenes on demand rather than all 19 at startup,
 * keeping inactive memory footprint low while preserving `.get()`, `.has()`, `.entries()`.
 */
class LazyInteriorStore {
  constructor(registry, maxCached = 5) {
    this._registry = registry;
    this._factories = new Map();
    this._cache = new Map();
    this._order = [];
    this.maxCached = maxCached;
  }

  register(id, factoryFn) {
    this._factories.set(id, factoryFn);
  }

  has(id) {
    return this._factories.has(id);
  }

  get size() {
    return this._factories.size;
  }

  get(id) {
    if (this._cache.has(id)) {
      this._order = this._order.filter((k) => k !== id);
      this._order.push(id);
      return this._cache.get(id);
    }
    const factory = this._factories.get(id);
    if (!factory) return undefined;

    const interior = factory();
    if (interior && interior.group) {
      interior.group.visible = false;
      this._registry.scene.add(interior.group);
    }
    this._cache.set(id, interior);
    this._order.push(id);

    if (this._registry.onInteriorBuilt) {
      this._registry.onInteriorBuilt(id, interior);
    }

    // Evict oldest inactive cached interior if memory budget exceeds maxCached
    while (this._order.length > this.maxCached) {
      const oldest = this._order[0];
      if (oldest === this._registry.activeInteriorId) break;
      this._order.shift();
      const evicted = this._cache.get(oldest);
      this._cache.delete(oldest);
      if (evicted?.group) {
        this._registry.scene.remove(evicted.group);
        evicted.group.traverse((o) => {
          if (o.isMesh && o.geometry) o.geometry.dispose();
        });
      }
      this._registry.collisionManager.clearGroup(oldest);
    }

    return interior;
  }

  forEach(cb) {
    for (const [id, val] of this._cache.entries()) {
      cb(val, id, this);
    }
  }

  *entries() {
    for (const id of this._factories.keys()) {
      yield [id, this.get(id)];
    }
  }

  [Symbol.iterator]() {
    return this.entries();
  }
}

export class ZoneRegistry {
  constructor(scene, collisionManager, waterSystem = null) {
    this.scene = scene;
    this.collisionManager = collisionManager;
    this.waterSystem = waterSystem || new CampusWaterSystem(scene, null);

    this.exteriorGroups = [];
    this.interiors = new LazyInteriorStore(this, 6);
    this.onInteriorBuilt = null;
    this.optimizer = null;
    this.exteriorTriggers = [];
    this.landmarks = [];

    this.currentMode = 'exterior';
    this.activeInteriorId = null;
    this.exteriorBounds = { minX: -285, maxX: 1270, minZ: -660, maxZ: 235 };
  }

  loadAll() {
    this.collisionManager.setWorldBounds(this.exteriorBounds);

    // 1. Campus Plaza, Roads & Fleming Fountain Roundabout
    const envGroup = buildCampusEnvironment(this.collisionManager, this.waterSystem);
    this.scene.add(envGroup);
    this.exteriorGroups.push(envGroup);
    this.envGroup = envGroup;

    this.landmarks.push(
      { name: 'Fountain Plaza', x: 0, z: 10, w: 18, d: 18, color: '#8b4c42', isCircle: true },
      { name: 'VIT Main Gate', x: 0, z: 44, w: 26, d: 6, color: '#c8ccd0' }
    );

    // 1b. Campus Vehicle Parking Lot (West of Chandra Avenue)
    const parking = buildParkingLot(this.collisionManager);
    this.parkingGroup = parking.group;
    this.scene.add(parking.group);
    this.exteriorGroups.push(parking.group);
    this.landmarks.push(parking.landmark);
    this.drivableSpawns = [
      ...parking.drivableSpawns,
      {
        type: 'bike',
        archetype: 'bike',
        name: 'Campus Spawn Bike',
        x: 2.2,
        z: 24.5,
        ry: Math.PI,
        built: createRealisticMotorbike(0xdc2626),
      },
      {
        type: 'supercar_italian',
        archetype: 'supercar_italian',
        name: VEHICLE_CATALOG.supercar_italian.name,
        x: -4.4,
        z: 28.5,
        ry: Math.PI,
        built: buildVehicleModel('supercar_italian', { colorHex: VEHICLE_CATALOG.supercar_italian.colors[0].hex }),
      },
      // East Parking Lot (empty even-interval bays across Naipaul Ave beside Foodys)
      {
        type: 'luxury_ev',
        archetype: 'luxury_ev',
        name: VEHICLE_CATALOG.luxury_ev.name,
        x: 261.2,
        z: -68,
        ry: Math.PI / 2,
        built: buildVehicleModel('luxury_ev', { colorHex: VEHICLE_CATALOG.luxury_ev.colors[1].hex }),
      },
      {
        type: 'modern_hatch',
        archetype: 'modern_hatch',
        name: VEHICLE_CATALOG.modern_hatch.name,
        x: 261.2,
        z: -56,
        ry: Math.PI / 2,
        built: buildVehicleModel('modern_hatch', { colorHex: VEHICLE_CATALOG.modern_hatch.colors[1].hex }),
      },
      {
        type: 'utility',
        archetype: 'utility',
        name: VEHICLE_CATALOG.utility.name,
        x: 261.2,
        z: -44,
        ry: Math.PI / 2,
        built: buildVehicleModel('utility', { colorHex: VEHICLE_CATALOG.utility.colors[1].hex }),
      },
      {
        type: 'hypercar',
        archetype: 'hypercar',
        name: VEHICLE_CATALOG.hypercar.name,
        x: 261.2,
        z: -32,
        ry: Math.PI / 2,
        built: buildVehicleModel('hypercar', { colorHex: VEHICLE_CATALOG.hypercar.colors[2].hex }),
      },
    ];

    // 1c. Kalpana Chawla Ground (South of King Road, East of Main Gate Fountain)
    const kcGround = buildKalpanaChawlaGround(this.collisionManager, this.waterSystem);
    this.scene.add(kcGround.group);
    this.exteriorGroups.push(kcGround.group);
    this.kcGroundGroup = kcGround.group;
    this.landmarks.push(kcGround.landmark);

    // 2. Dr. M.G.R Block (Main Building — Front & Back Entrances)
    const mainBldg = buildMainBuilding(this.collisionManager);
    this.mainBldgGroup = mainBldg.group;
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

    // 2a. Neighborhood, divided Main Road, shops, homes and roaming dogs outside the gate.
    const mainGateExterior = buildMainGateExterior(this.collisionManager);
    this.mainGateExteriorGroup = mainGateExterior.group;
    this.scene.add(mainGateExterior.group);
    this.exteriorGroups.push(mainGateExterior.group);
    this.landmarks.push(...mainGateExterior.landmarks);

    // 2b. CDMM Building (West of MGR Block across Chandra Avenue)
    const cdmm = buildCDMMBuilding(this.collisionManager);
    this.cdmmGroup = cdmm.group;
    this.scene.add(cdmm.group);
    this.exteriorGroups.push(cdmm.group);
    if (cdmm.cdmmTrigger) this.exteriorTriggers.push(cdmm.cdmmTrigger);
    this.landmarks.push(cdmm.landmark);

    // 3. Periyar EVR Central Library & Front Garden (East of MGR Block)
    const library = buildLibraryBuilding(this.collisionManager);
    this.libraryGroup = library.group;
    this.scene.add(library.group);
    this.exteriorGroups.push(library.group);
    this.exteriorTriggers.push({
      ...library.entranceTrigger,
      returnSpawn: library.exteriorSpawn,
    });
    this.landmarks.push(library.landmark, library.gardenLandmark);

    // 3b. Anna Auditorium (Behind MGR Block across Fleming Road)
    const anna = buildAnnaAuditorium(this.collisionManager);
    this.annaGroup = anna.group;
    this.scene.add(anna.group);
    this.exteriorGroups.push(anna.group);
    this.exteriorTriggers.push({
      ...anna.entranceTrigger,
      returnSpawn: anna.exteriorSpawn,
    });
    this.landmarks.push(anna.landmark);

    // 3c. Sir M. Visvesvaraya Block (SMV Hexagon, East of Library) + Surrounding Shops
    const smv = buildSMVBlock(this.collisionManager);
    this.smvGroup = smv.group;
    this.scene.add(smv.group);
    this.exteriorGroups.push(smv.group);
    this.exteriorTriggers.push({
      ...smv.entranceTrigger,
      returnSpawn: smv.exteriorSpawn,
    });
    this.landmarks.push(smv.landmark, ...(smv.shopLandmarks || []));

    // 3d. Foodys & Greenos Garden (East of SMV Block)
    const foodys = buildFoodysAndGreenos(this.collisionManager);
    this.foodysGroup = foodys.group;
    this.scene.add(foodys.group);
    this.exteriorGroups.push(foodys.group);
    this.landmarks.push(...foodys.landmarks);

    // 3e. G.D. Naidu Block & VIT Health Centre (Behind CDMM)
    const gdnAndHospital = buildGDNAndHospital(this.collisionManager);
    this.gdnGroup = gdnAndHospital.group;
    this.scene.add(gdnAndHospital.group);
    this.exteriorGroups.push(gdnAndHospital.group);
    this.gdnReturn = {
      spawn: gdnAndHospital.gdnTrigger.returnSpawn.clone(),
      yaw: -Math.PI / 2,
      camYaw: Math.PI / 2,
    };
    this.hospitalReturn = {
      spawn: gdnAndHospital.hospitalTrigger.returnSpawn.clone(),
      yaw: Math.PI,
      camYaw: 0,
    };
    this.exteriorTriggers.push(gdnAndHospital.gdnTrigger, gdnAndHospital.hospitalTrigger);
    this.landmarks.push(...gdnAndHospital.landmarks);

    // 3f. 12-Floor Luxury Girls Hostel (A Block & B Block) + Gate 3A
    const girlsHostelExt = buildGirlsHostelComplex(this.collisionManager, this.waterSystem);
    this.girlsHostelGroup = girlsHostelExt.group;
    this.scene.add(girlsHostelExt.group);
    this.exteriorGroups.push(girlsHostelExt.group);
    this.exteriorTriggers.push(girlsHostelExt.hostelTrigger);
    this.landmarks.push(...girlsHostelExt.landmarks);

    // 3g. Anna Audi Sports Complex (Volleyball, Basketball 1 & 2, Tennis, Estates Office, Yunus Ave)
    const sportsComplex = buildAnnaAudiSportsComplex(this.collisionManager);
    this.sportsComplexGroup = sportsComplex.group;
    this.scene.add(sportsComplex.group);
    this.exteriorGroups.push(sportsComplex.group);
    this.landmarks.push(...sportsComplex.landmarks);

    // 3h. Woodys (Wood-Log Covered Parking) & Garden Behind It + Amrtya Sen Avenue
    const woodys = buildWoodysAndGarden(this.collisionManager);
    this.woodysGroup = woodys.group;
    this.scene.add(woodys.group);
    this.exteriorGroups.push(woodys.group);
    this.landmarks.push(...woodys.landmarks);

    // 3i. TT Volleyball, TT Basketball, Kamdar Opticians & Naipaul Ave North
    const ttSports = buildTTSportsZone(this.collisionManager);
    this.ttSportsGroup = ttSports.group;
    this.scene.add(ttSports.group);
    this.exteriorGroups.push(ttSports.group);
    this.landmarks.push(...ttSports.landmarks);

    // 3j. East Parking, DC Bakery, 3 Luxury Food Cafes & Fleming East Roundabout Fountain
    const eastFood = buildEastFoodPlazaAndParking(this.collisionManager, this.waterSystem);
    this.eastFoodGroup = eastFood.group;
    this.scene.add(eastFood.group);
    this.exteriorGroups.push(eastFood.group);
    this.landmarks.push(...eastFood.landmarks);

    // 3k. VIT Lake (Clear Water, Sprinklers, Fishes, Boating, Guarded Safety Walls)
    const vitLake = buildVITLake(this.collisionManager, this.waterSystem);
    this.vitLakeGroup = vitLake.group;
    this.scene.add(vitLake.group);
    this.exteriorGroups.push(vitLake.group);
    this.landmarks.push(...vitLake.landmarks);

    // 3l. 8-Floor Technology Tower (TT), Compact Front Garden & Connecting Roads
    const tt = buildTechnologyTower(this.collisionManager);
    this.ttGroup = tt.group;
    this.scene.add(tt.group);
    this.exteriorGroups.push(tt.group);
    this.exteriorTriggers.push(tt.ttTrigger);
    this.landmarks.push(...tt.landmarks);

    // 3m. Northern campus road network; sports facilities along this road are removed.
    const sportsRoads = buildVITSportsWorld(this.collisionManager, this.waterSystem, { roadsOnly: true });
    this.sportsRoadGroup = sportsRoads.group;
    this.scene.add(sportsRoads.group);
    this.exteriorGroups.push(sportsRoads.group);

    // MH H/J hostel exteriors and the outdoor sports courts north of the railway.
    const mensHostels = buildMensHostelComplex(this.collisionManager);
    this.mensHostelGroup = mensHostels.group;
    this.scene.add(mensHostels.group);
    this.exteriorGroups.push(mensHostels.group);
    if (mensHostels.triggers) this.exteriorTriggers.push(...mensHostels.triggers);
    this.landmarks.push(...mensHostels.landmarks);

    // MH A & C Blocks + Generator Room + RG Mart + One Food World + Hair Salon + Medical Shop
    const mensHostelsAC = buildMensHostelACZone(this.collisionManager);
    this.mensHostelACGroup = mensHostelsAC.group;
    this.scene.add(mensHostelsAC.group);
    this.exteriorGroups.push(mensHostelsAC.group);
    this.exteriorTriggers.push(...mensHostelsAC.triggers);
    this.landmarks.push(...mensHostelsAC.landmarks);
    this.interiors.register('mhABlock', () => buildMensHostelACInterior(this.collisionManager, 'mhABlock'));
    this.interiors.register('mhCBlock', () => buildMensHostelACInterior(this.collisionManager, 'mhCBlock'));
    this.interiors.register('mhHBlock', () => buildMensHostelACInterior(this.collisionManager, 'mhHBlock'));
    this.interiors.register('mhJBlock', () => buildMensHostelACInterior(this.collisionManager, 'mhJBlock'));

    // MH D, D Annex, E, G Blocks + Just Bake + Enzo + Chota Dhobi + Paid Laundry + MH Office + 4-Floor Indoor Stadium
    const mensHostelsEast = buildMensHostelEastZone(this.collisionManager);
    this.mensHostelEastGroup = mensHostelsEast.group;
    this.mensHostelEastUpdate = mensHostelsEast.update;
    this.scene.add(mensHostelsEast.group);
    this.exteriorGroups.push(mensHostelsEast.group);
    this.exteriorTriggers.push(...mensHostelsEast.triggers);
    this.landmarks.push(...mensHostelsEast.landmarks);
    this.interiors.register('mhDBlock', () => buildMensHostelACInterior(this.collisionManager, 'mhDBlock'));
    this.interiors.register('mhDAnnex', () => buildMensHostelACInterior(this.collisionManager, 'mhDAnnex'));
    this.interiors.register('mhEBlock', () => buildMensHostelACInterior(this.collisionManager, 'mhEBlock'));
    this.interiors.register('mhGBlock', () => buildMensHostelACInterior(this.collisionManager, 'mhGBlock'));
    this.interiors.register('indoorStadium', () => buildIndoorStadiumInterior(this.collisionManager));

    // MH F Block, CO2 Research, MH B Block, MH B Annexe & B-Block Workshop
    const mensHostelsNorth = buildMensHostelNorthZone(this.collisionManager);
    this.mensHostelNorthGroup = mensHostelsNorth.group;
    this.scene.add(mensHostelsNorth.group);
    this.exteriorGroups.push(mensHostelsNorth.group);
    this.exteriorTriggers.push(...mensHostelsNorth.triggers);
    this.landmarks.push(...mensHostelsNorth.landmarks);
    this.interiors.register('mhFBlock', () => buildMensHostelACInterior(this.collisionManager, 'mhFBlock'));
    this.interiors.register('mhBBlock', () => buildMensHostelACInterior(this.collisionManager, 'mhBBlock'));
    this.interiors.register('mhBAnnex', () => buildMensHostelACInterior(this.collisionManager, 'mhBAnnex'));

    // Eastern Men's Hostels (K, L, M, Q, R, P, N, T), LH S Block, Twin Parking, Chillout Plaza & VIT Fields
    const mensHostelsFarEast = buildMensHostelFarEastZone(this.collisionManager);
    this.mensHostelFarEastGroup = mensHostelsFarEast.group;
    this.scene.add(mensHostelsFarEast.group);
    this.exteriorGroups.push(mensHostelsFarEast.group);
    this.exteriorTriggers.push(...mensHostelsFarEast.triggers);
    this.landmarks.push(...mensHostelsFarEast.landmarks);
    [
      'mhKBlock',
      'mhLBlock',
      'mhMBlock',
      'mhMAnnex',
      'mhRBlock',
      'mhQBlock',
      'mhPBlock',
      'mhNBlock',
      'mhNAnnex',
      'mhTBlock',
      'lhSBlock',
    ].forEach((id) => {
      this.interiors.register(id, () => buildMensHostelACInterior(this.collisionManager, id));
    });

    // North Sports Precinct: Swimming Pool, Open Stadium, Helipad & Gym/TT/Boxing Room
    const northSports = buildNorthSportsComplex(this.collisionManager, this.waterSystem);
    this.northSportsGroup = northSports.group;
    this.northSportsUpdate = northSports.update;
    this.scene.add(northSports.group);
    this.exteriorGroups.push(northSports.group);
    this.exteriorTriggers.push(...northSports.triggers);
    this.landmarks.push(...northSports.landmarks);

    // Pearl Research Park (PRP), Courtyard Garden, Madras Coffee House, PRP Annex & Mahatma Gandhi Block (MGB — Exterior Only)
    const prpZone = buildPRPAndMGBZone(this.collisionManager);
    this.prpGroup = prpZone.group;
    this.prpUpdate = prpZone.update;
    this.scene.add(prpZone.group);
    this.exteriorGroups.push(prpZone.group);
    this.landmarks.push(...prpZone.landmarks);

    // 4..12. Lazy On-Demand Interior Registration (avoids loading all 19 complex interiors until entered!)
    this.interiors.register('mgrBlock', () => buildMGRBlockInterior(this.collisionManager));
    this.interiors.register('library', () => buildLibraryInterior(this.collisionManager));
    this.interiors.register('smvBlock', () => buildSMVInterior(this.collisionManager));
    this.interiors.register('annaAuditorium', () => buildAnnaAuditoriumInterior(this.collisionManager));
    this.interiors.register('gdnBlock', () => buildGDNAndHospitalInterior(this.collisionManager));
    this.interiors.register('hospital', () => buildHospitalInterior(this.collisionManager));
    this.interiors.register('girlsHostel', () => buildGirlsHostelInterior(this.collisionManager));
    this.interiors.register('technologyTower', () => buildTechnologyTowerInterior(this.collisionManager));

    // 12. East Campus Zone Exteriors + Lazy Hostel & Shop Interiors
    const eastCampus = buildEastCampusZone(this.collisionManager, this.waterSystem);
    this.eastCampusGroup = eastCampus.group;
    this.scene.add(eastCampus.group);
    this.exteriorGroups.push(eastCampus.group);
    this.exteriorTriggers.push(...eastCampus.triggers);
    this.landmarks.push(...eastCampus.landmarks);

    // 12b. Silver Jubilee Tower (SJT) & East Campus SJT Ground Zone
    const sjt = buildSilverJubileeTower(this.collisionManager, this.waterSystem);
    this.sjtGroup = sjt.group;
    this.scene.add(sjt.group);
    this.exteriorGroups.push(sjt.group);
    this.exteriorTriggers.push(sjt.sjtTrigger);
    this.landmarks.push(...sjt.landmarks);
    this.interiors.register('silverJubileeTower', () => buildSJTInterior(this.collisionManager));

    // Double-track railway follows the map west-to-east north of the campus roads.
    this.railwayGroup = buildRailwayCorridor(this.collisionManager);
    this.scene.add(this.railwayGroup);
    this.exteriorGroups.push(this.railwayGroup);

    this.interiors.register('ttAnnexe', () => buildTTAnnexeInterior(this.collisionManager));
    this.interiors.register('balajiBookStore', () => buildBalajiBookStoreInterior(this.collisionManager));
    this.interiors.register('motherTeresaHostel', () => buildMotherTeresaInterior(this.collisionManager));
    this.interiors.register('womenSportsComplex', () => buildWomenSportsInterior(this.collisionManager));
    this.interiors.register('jhansiRaniHostel', () => buildJhansiRaniInterior(this.collisionManager));
    this.interiors.register('orianaHavenHostel', () => buildOrianaHavenInterior(this.collisionManager));
    this.interiors.register('auroraHallHostel', () => buildAuroraHallInterior(this.collisionManager));
    this.interiors.register('cdmmBlock', () => buildCDMMInterior(this.collisionManager));

    // 13. Covered Campus Pedestrian Walkway Sheds + Walking Students
    this.walkwayShedsGroup = buildWalkwaySheds();
    this.scene.add(this.walkwayShedsGroup);
    this.exteriorGroups.push(this.walkwayShedsGroup);
  }

  registerWithOptimizer(optimizer) {
    this.optimizer = optimizer;
    if (!optimizer) return;

    this.exteriorGroups.forEach((g) => {
      const hasAnimatedChild =
        g === this.envGroup ||
        g === this.kcGroundGroup ||
        g === this.eastFoodGroup ||
        g === this.vitLakeGroup ||
        g === this.ttGroup ||
        g === this.eastCampusGroup ||
        g === this.walkwayShedsGroup ||
        g === this.sportsComplexGroup ||
        g === this.ttSportsGroup ||
        g === this.mensHostelEastGroup ||
        g === this.northSportsGroup ||
        g === this.prpGroup ||
        g === this.mainGateExteriorGroup;
      optimizer.batchStaticMeshes(g, 90);
      optimizer.freezeStaticGroup(g, !hasAnimatedChild);
    });

    optimizer.registerZoneCluster('MGR Block', this.mainBldgGroup, 0, -48, 55, { w: 72, h: 19, d: 44, color: 0xb97a57 }, { cullDist: 165 });
    optimizer.registerZoneCluster('Parking Lot', this.parkingGroup, -90, 14, 30, { w: 42, h: 4, d: 36, color: 0x525c6a }, { cullDist: 145 });
    optimizer.registerZoneCluster(
      'Main Gate Exterior',
      this.mainGateExteriorGroup,
      0,
      140,
      135,
      { w: 440, h: 10, d: 160, color: 0xd8c9ae },
      { cullDist: 135 }
    );
    optimizer.registerZoneCluster('CDMM & GDN', this.gdnGroup, -100, -82, 55, { w: 56, h: 16, d: 46, color: 0xd6bfa3 }, { cullDist: 165 });
    optimizer.registerZoneCluster('CDMM Block', this.cdmmGroup, -78, -42, 42, { w: 44, h: 15, d: 34, color: 0xc87f5a }, { cullDist: 160 });
    optimizer.registerZoneCluster('Library', this.libraryGroup, 95, -52, 42, { w: 40, h: 16, d: 34, color: 0xc26e53 }, { cullDist: 165 });
    optimizer.registerZoneCluster('SMV Block', this.smvGroup, 162, -53.5, 55, { w: 58, h: 16, d: 54, color: 0xf4f2ec }, { cullDist: 170 });
    optimizer.registerZoneCluster('Anna Audi', this.annaGroup, 0, -124, 48, { w: 56, h: 18, d: 44, color: 0xb0bec5 }, { cullDist: 165 });
    optimizer.registerZoneCluster('Girls Hostel 12F', this.girlsHostelGroup, 200, 34, 52, { w: 62, h: 36, d: 48, color: 0xe6d4be }, { cullDist: 175 });
    optimizer.registerZoneCluster('Technology Tower', this.ttGroup, 338, -174, 65, { w: 74, h: 34, d: 52, color: 0xc5a888 }, { cullDist: 175 });
    optimizer.registerZoneCluster('Silver Jubilee Tower', this.sjtGroup, 856, -145, 135, { w: 68, h: 34, d: 68, color: 0xe6d7b9 }, { cullDist: 185 });
    optimizer.registerZoneCluster('East Campus & Hostels', this.eastCampusGroup, 580, -196, 165, { w: 220, h: 24, d: 86, color: 0xd99b66 }, { cullDist: 175 });
    optimizer.registerZoneCluster('Mens Hostels North', this.mensHostelGroup, 115, -310, 125, { w: 210, h: 18, d: 90, color: 0xcbd5e1 }, { cullDist: 175 });
    optimizer.registerZoneCluster('Mens Hostels A & C', this.mensHostelACGroup, 130, -400, 135, { w: 220, h: 16, d: 145, color: 0xe8d5b0 }, { cullDist: 185 });
    optimizer.registerZoneCluster('Mens Hostels East & Stadium', this.mensHostelEastGroup, 365, -365, 165, { w: 240, h: 20, d: 195, color: 0xd99b66 }, { cullDist: 195 });
    optimizer.registerZoneCluster('Mens Hostels North & CO2', this.mensHostelNorthGroup, 185, -525, 155, { w: 260, h: 20, d: 140, color: 0xe8d5b0 }, { cullDist: 195 });
    optimizer.registerZoneCluster('Eastern Hostels, Parking & Fields', this.mensHostelFarEastGroup, 840, -370, 320, { w: 580, h: 42, d: 240, color: 0xf0e4ce }, { cullDist: 260 });
    optimizer.registerZoneCluster('North Pool, Stadium & Helipad', this.northSportsGroup, 535, -545, 180, { w: 125, h: 12, d: 150, color: 0xd6bd8e }, { cullDist: 245 });
    optimizer.registerZoneCluster('PRP, Annex & MGB', this.prpGroup, 1095, -140, 220, { w: 260, h: 28, d: 190, color: 0xebe6dc }, { cullDist: 280 });
    optimizer.registerZoneCluster('Twin Railway Tracks', this.railwayGroup, 337.5, -250.5, 500, null, { shadowOnly: true });
    optimizer.registerZoneCluster('Northern Campus Roads', this.sportsRoadGroup, 240, -304, 400, null, { shadowOnly: true });
    optimizer.registerZoneCluster('Anna Audi Sports', this.sportsComplexGroup, 34, -160, 58, null, { cullDist: 155 });
    optimizer.registerZoneCluster('Woodys & Garden', this.woodysGroup, 145, -162, 65, null, { cullDist: 160 });
    optimizer.registerZoneCluster('Foodys & Greenos', this.foodysGroup, 234, -32, 55, { w: 28, h: 7, d: 20, color: 0xb91c1c }, { cullDist: 155 });
    optimizer.registerZoneCluster('TT Sports', this.ttSportsGroup, 228, -155, 65, null, { cullDist: 155 });
    optimizer.registerZoneCluster('East Food Plaza', this.eastFoodGroup, 252, -82, 75, null, { cullDist: 165 });
    optimizer.registerZoneCluster('VIT Lake', this.vitLakeGroup, 375, -85, 105, null, { cullDist: 180 });
    optimizer.registerZoneCluster('KC Ground', this.kcGroundGroup, 60, -18, 42, null, { cullDist: 150 });
  }

  enterInterior(id) {
    this.activeInteriorId = id;
    const interior = this.interiors.get(id);
    if (!interior) {
      this.activeInteriorId = null;
      return null;
    }

    this.exteriorGroups.forEach((g) => {
      g.visible = false;
    });
    if (this.optimizer) this.optimizer.setExteriorMode(false);
    interior.group.visible = true;
    this.currentMode = 'interior';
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
    if (this.optimizer) {
      this.optimizer.setExteriorMode(true);
      this.optimizer._lastUpdatePos.set(9999, 0, 9999);
    }
    this.currentMode = 'exterior';
    this.activeInteriorId = null;
    this.collisionManager.setActiveGroup('exterior');
    this.collisionManager.setWorldBounds(this.exteriorBounds);
  }

  getActiveTriggers() {
    if (this.currentMode === 'interior' && this.activeInteriorId) {
      const interior = this.interiors.get(this.activeInteriorId);
      if (!interior) return [];
      return [
        interior.exitTrigger,
        interior.backExitTrigger,
        ...(interior.liftTriggers || []),
      ].filter(Boolean);
    }
    return this.exteriorTriggers;
  }

  getZoneDisplayName(playerPos) {
    if (this.currentMode === 'interior' && this.activeInteriorId === 'indoorStadium') {
      const fl = Math.min(4, Math.max(1, Math.floor((playerPos.y + 0.5) / 4.6) + 1));
      const quadNames = [
        ['Badminton Arena', 'Indoor Basketball Court', 'Table Tennis Hall', 'Squash Courts'],
        ['Indoor Volleyball Court', 'Indoor Futsal Turf', 'Boxing & Martial Arts', 'Gymnastics & Fencing'],
        ['Fitness & Weights Gym', 'Billiards & Snooker Lounge', 'Chess & Carrom Club', 'Archery & Shooting Range'],
        ['Indoor Tennis & Pickleball', 'Yoga & Aerobics Studio', 'Rock Climbing & Bouldering', 'E-Sports & Analytics Arena'],
      ];
      if (Math.abs(playerPos.z) > 4.6) {
        const idx = (playerPos.z > 0 ? 2 : 0) + (playerPos.x > 0 ? 1 : 0);
        return `VIT Indoor Stadium — Floor ${fl}: ${quadNames[fl - 1][idx]}`;
      }
      return `VIT Indoor Stadium — Floor ${fl} Atrium`;
    }
    const MH_BLOCKS = {
      mhABlock: 'MH A Block',
      mhCBlock: 'MH C Block',
      mhDBlock: 'MH D Block',
      mhDAnnex: 'MH D Annex',
      mhEBlock: 'MH E Block',
      mhGBlock: 'MH G Block',
      mhHBlock: 'MH H Block',
      mhJBlock: 'MH J Block',
    };
    if (this.currentMode === 'interior' && MH_BLOCKS[this.activeInteriorId]) {
      const lbl = MH_BLOCKS[this.activeInteriorId];
      const fl = Math.min(3, Math.max(0, Math.floor((playerPos.y + 0.5) / 4.0)));
      if (fl === 0) {
        if (playerPos.x < -8 && playerPos.z < 5) return `${lbl} — Veg Mess (Ground Floor)`;
        if (playerPos.x > 8) return `${lbl} — Non-Veg & Special Mess (Ground Floor)`;
        if (playerPos.x < -21 && playerPos.z > 6) return `${lbl} — Ground Floor Washroom`;
        return `${lbl} — Grand Entrance Lobby`;
      }
      if (playerPos.x < -21 && playerPos.z > 6) return `${lbl} — Floor ${fl} Washroom`;
      if (playerPos.z < -5) {
        if (playerPos.x < -20.5) return `${lbl} — Floor ${fl} (2-Bed AC Room)`;
        if (playerPos.x < -9.5) return `${lbl} — Floor ${fl} (3-Bed AC Room)`;
        if (playerPos.x < 19.5) return `${lbl} — Floor ${fl} (4-Bed AC Room)`;
        return `${lbl} — Floor ${fl} (6-Bed AC Dorm)`;
      }
      if (playerPos.x > 14 && playerPos.z > 5) return `${lbl} — Floor ${fl} (6-Bed AC Dorm)`;
      return `${lbl} — Floor ${fl} Hostel Corridor`;
    }
    if (this.currentMode === 'interior' && this.activeInteriorId === 'silverJubileeTower') {
      const fl = Math.min(8, Math.max(1, Math.floor((playerPos.y + 0.5) / 4.2) + 1));
      if (fl === 1 && playerPos.z > 6) return 'Silver Jubilee Tower (SJT) — Grand Lobby';
      if (fl >= 7) return `Silver Jubilee Tower (SJT) — Floor ${fl} (CSE / IT Labs)`;
      return `Silver Jubilee Tower (SJT) — Floor ${fl} Classrooms`;
    }
    if (this.currentMode === 'interior' && this.activeInteriorId === 'technologyTower') {
      const fl = Math.min(8, Math.max(1, Math.floor((playerPos.y + 0.5) / 4.2) + 1));
      if (playerPos.x < -44.2 || playerPos.x > 43.8) {
        if (playerPos.z < -1.0) return `Technology Tower — Floor ${fl} Boys Washroom`;
        if (playerPos.z > 1.0) return `Technology Tower — Floor ${fl} Girls Washroom`;
      }
      if (fl === 1 && playerPos.z > 9.5 && playerPos.x >= -11.5 && playerPos.x <= 7.5) {
        return 'Technology Tower — Grand Entrance Lobby';
      }
      if (Math.abs(playerPos.z) <= 9.5) {
        return `Technology Tower — Floor ${fl} Main Hallway`;
      }
      if (fl === 7) return 'Technology Tower — Floor 7 (5 Computer Labs)';
      if (fl === 8) return 'Technology Tower — Floor 8 (2 Gallery Auditoriums)';
      return `Technology Tower — Floor ${fl} Classrooms`;
    }
    if (this.currentMode === 'interior' && this.activeInteriorId === 'girlsHostel') {
      const lvl = Math.min(2, Math.max(0, Math.floor((playerPos.y + 0.5) / 4.2)));
      if (lvl === 0) {
        if (playerPos.x < -6) return 'Girls Hostel — Veg Mess';
        if (playerPos.x > 6) return 'Girls Hostel — Non-Veg Mess';
        return 'Girls Hostel — Ground Mess Corridor';
      }
      return `Girls Hostel — Floor ${lvl + 1} (20 Rooms)`;
    }
    if (this.currentMode === 'interior' && this.activeInteriorId === 'hospital') {
      if (playerPos.z > 5) return 'VIT Health Centre — Reception & Pharmacy';
      if (playerPos.z < -8 && Math.abs(playerPos.x) < 4.5) return "VIT Health Centre — Doctor's Cabin";
      return 'VIT Health Centre — Patient Wards';
    }
    if (this.currentMode === 'interior' && this.activeInteriorId === 'gdnBlock') {
      const floor = Math.min(3, Math.max(1, Math.floor((playerPos.y + 0.5) / 4.2) + 1));
      if (floor === 1 && playerPos.x < -19) return 'G.D. Naidu Block — Mechanical Engineering & CNC Workshop';
      if (floor === 2 && playerPos.z < -18) return playerPos.x < 0 ? 'G.D. Naidu Block — Physics & Optics Lab' : 'G.D. Naidu Block — Chemistry Lab';
      if (floor === 3 && (playerPos.x > 2 || playerPos.x < -19)) return 'G.D. Naidu Block — Robotics & Research Lab';
      return `G.D. Naidu Block — Floor ${floor}`;
    }
    if (this.currentMode === 'interior' && this.activeInteriorId === 'annaAuditorium') {
      return 'Anna Auditorium (2,500 Capacity)';
    }
    if (this.currentMode === 'interior' && this.activeInteriorId === 'cdmmBlock') {
      const fl = Math.min(3, Math.max(1, Math.floor((playerPos.y + 0.5) / 4.2) + 1));
      return fl === 2 ? 'CDMM Building — F2 Mechanical & GIS Labs' : fl === 3 ? 'CDMM Building — F3 Disaster Research Lab' : 'CDMM Building — Floor 1 Seminar Hall';
    }
    if (this.currentMode === 'interior' && this.activeInteriorId === 'smvBlock') {
      const fl = Math.min(3, Math.max(1, Math.floor((playerPos.y + 0.5) / 4.2) + 1));
      if (playerPos.z > 20.5) {
        if (playerPos.x < -21.5) return `SMV Block — Floor ${fl} Boys Washroom`;
        if (playerPos.x > 21.5) return `SMV Block — Floor ${fl} Girls Washroom`;
      }
      if (Math.abs(playerPos.x) < 17.5 && Math.abs(playerPos.z) < 17.5) {
        return 'SMV Block — Hexagonal Courtyard Garden';
      }
      if (fl === 1 && playerPos.z > 22) return 'SMV Block — Ground Entrance Lobby';
      if (fl === 1 && playerPos.z < -21) return 'SMV Block — Floor 1 Computer Labs';
      if (fl === 2 && playerPos.z < -21) return 'SMV Block — Floor 2 Computer Labs';
      if (fl === 2 && playerPos.x > 21) return 'SMV Block — Floor 2 Electronics & VLSI Labs';
      if (fl === 3 && playerPos.x > 21) return 'SMV Block — Floor 3 Physics & Optics Labs';
      if (fl === 3 && playerPos.z < -21) return 'SMV Block — Floor 3 Chemistry Labs';
      return `SMV Block — Floor ${fl} Classrooms`;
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
    if (playerPos.x > 172 && playerPos.z > -6) {
      if (playerPos.x > 242 && playerPos.z > 60) return 'Gate 3A — VIT Vellore Exit';
      return playerPos.z < 32 ? 'Girls Hostel — A Block (12 Floors)' : 'Girls Hostel — B Block (12 Floors)';
    }
    if (playerPos.x > 36 && playerPos.z > -7) {
      return 'Kalpana Chawla Ground';
    }
    if (this.currentMode === 'interior' && this.activeInteriorId === 'jhansiRaniHostel') {
      const floor = Math.min(7, Math.max(1, Math.floor((playerPos.y + 0.5) / 4.2) + 1));
      if (floor === 1) {
        if (playerPos.x < -8) return 'Jhansi Rani Block — Veg Mess (Ground)';
        if (playerPos.x > 8) return 'Jhansi Rani Block — Non-Veg Mess (Ground)';
        return 'Jhansi Rani Block — Grand Lobby';
      }
      if (playerPos.x < -22) return playerPos.z < 0 ? `Jhansi Rani Block — F${floor} Common Washroom` : `Jhansi Rani Block — F${floor} Bathroom`;
      if (playerPos.x > 22) return playerPos.z < 0 ? `Jhansi Rani Block — F${floor} Washbasin Room` : `Jhansi Rani Block — F${floor} Clothes Washing Room`;
      return `Jhansi Rani Block — Floor ${floor} Luxury Rooms`;
    }
    if (this.currentMode === 'interior' && this.activeInteriorId === 'motherTeresaHostel') {
      const floor = Math.min(5, Math.max(1, Math.floor((playerPos.y + 0.5) / 4.2) + 1));
      if (floor === 1) {
        if (playerPos.x >= -15 && playerPos.x <= 9 && Math.abs(playerPos.z) <= 9) {
          return 'Mother Teresa Block — Courtyard Garden & Swings';
        }
        return 'Mother Teresa Block — Grand Lobby & Mess';
      }
      return `Mother Teresa Block — Floor ${floor} Deluxe Rooms`;
    }
    if (this.currentMode === 'interior' && this.activeInteriorId === 'womenSportsComplex') {
      const floor = Math.min(4, Math.max(1, Math.floor((playerPos.y + 0.5) / 4.4) + 1));
      const names = ['Badminton & Tennis', 'Table Tennis & Pickleball', 'Taekwondo Dojo', 'Indoor Games & Cafe'];
      return `VIT Women's Sports Complex — F${floor} (${names[floor - 1]})`;
    }
    if (this.currentMode === 'interior' && this.activeInteriorId === 'ttAnnexe') {
      return 'TT Annexe — Faculty Cabins';
    }
    if (this.currentMode === 'interior' && this.activeInteriorId === 'balajiBookStore') {
      return 'Balaji Book Stores (Interior)';
    }
    if (this.currentMode === 'interior' && (this.activeInteriorId === 'orianaHavenHostel' || this.activeInteriorId === 'auroraHallHostel')) {
      const isAurora = this.activeInteriorId === 'auroraHallHostel';
      const label = isAurora ? 'Aurora Hall (Suu Kyi Block)' : 'Oriana Haven (Ida Scudder Block)';
      const maxFl = isAurora ? 7 : 6;
      const floor = Math.min(maxFl, Math.max(1, Math.floor((playerPos.y + 0.5) / 4.2) + 1));
      if (playerPos.x < -10.5) return `${label} — Floor ${floor} Bedrooms`;
      if (playerPos.x > 11.2) {
        if (playerPos.z < -12) return `${label} — Floor ${floor} Shower Stalls`;
        if (playerPos.z < 5.5) return playerPos.x < 14 ? `${label} — Floor ${floor} Washbasins` : `${label} — Floor ${floor} Toilets`;
        return `${label} — Floor ${floor} Laundry & Washing Machines`;
      }
      return `${label} — Floor ${floor} Common Lounge`;
    }
    const sub = RAILWAY_CORRIDOR_LAYOUT.vehicleSubway;
    if (
      sub &&
      playerPos.x >= sub.westWallX &&
      playerPos.x <= sub.eastWallX &&
      playerPos.z <= sub.southPortalZ &&
      playerPos.z >= sub.northPortalZ
    ) {
      return playerPos.x >= sub.dividerX
        ? 'Chandra Ave Subway — Student Walkway'
        : 'Chandra Ave Subway — Vehicle Underpass';
    }
    const s1 = RAILWAY_CORRIDOR_LAYOUT.s1Underpass;
    if (
      s1 &&
      playerPos.x >= s1.westWallX &&
      playerPos.x <= s1.eastWallX &&
      playerPos.z <= s1.southPortalZ &&
      playerPos.z >= s1.northPortalZ
    ) {
      return 'S1 Pedestrian & Cycle Subway';
    }
    const tunnel = RAILWAY_CORRIDOR_LAYOUT.tunnel;
    if (
      Math.abs(playerPos.x - tunnel.x) <= tunnel.innerHalfWidth &&
      playerPos.z <= tunnel.southPortalZ &&
      playerPos.z >= tunnel.northPortalZ
    ) {
      return 'Mother Teresa Pedestrian Underpass';
    }
    if (playerPos.x >= 482 && playerPos.z < -256) {
      if (playerPos.x >= 975 && playerPos.z > -322) return 'VIT Fields (Sports Turf)';
      if (playerPos.x >= 954 && playerPos.z <= -396) return 'MH T Block (10 Floors)';
      if (playerPos.x >= 954 && playerPos.z <= -322) return 'LH S Block (10 Floors)';
      if (playerPos.x >= 880 && playerPos.x <= 948 && playerPos.z <= -396) return 'North Campus Parking';
      if (playerPos.x >= 880 && playerPos.x <= 948 && playerPos.z <= -322) return 'South Hostel Parking';
      if (playerPos.x >= 878 && playerPos.z > -322) return 'Chillout Plaza & Cycle Rent';
      if (playerPos.x >= 812 && playerPos.z < -412) return playerPos.z < -462 ? 'MH N Annex' : 'MH N Block (8 Floors)';
      if (playerPos.x >= 846 && playerPos.z >= -405 && playerPos.z <= -304) return 'MH P Block (11 Floors)';
      if (playerPos.x >= 746 && playerPos.x <= 822 && playerPos.z >= -388 && playerPos.z <= -332) return 'MH Q Block (12 Floors)';
      if (playerPos.x >= 742 && playerPos.x <= 812 && playerPos.z >= -332 && playerPos.z <= -296) return 'MH R Block (6 Floors)';
      if (playerPos.z >= -295 && playerPos.x >= 595) {
        if (playerPos.x < 668) return 'MH K Block & Aavin Stall';
        if (playerPos.x < 775) return 'MH L Block & Nescafé';
        return 'MH M Block & Annex';
      }
      if (playerPos.x >= 484 && playerPos.x <= 506 && playerPos.z <= -546 && playerPos.z >= -612) {
        return 'Gym, Table Tennis & Boxing Room';
      }
      if (playerPos.x >= 506 && playerPos.x <= 596 && playerPos.z <= -526 && playerPos.z >= -612) {
        return Math.hypot(playerPos.x - 562, playerPos.z + 584) <= 18 ? 'VIT Helipad (Open Stadium)' : 'VIT Open Stadium';
      }
      if (playerPos.x >= 528 && playerPos.x <= 568 && playerPos.z <= -468 && playerPos.z >= -524) {
        return 'VIT Swimming Pool';
      }
      return 'North-East Hostel Woods';
    }
    const gardenXOffset = playerPos.x - 338;
    const gardenRadiusX = 25.55;
    const gardenRadiusZ = 16.55;
    const gardenFarEdgeZ =
      -222.5 +
      gardenRadiusZ * Math.sqrt(Math.max(0, 1 - (gardenXOffset / gardenRadiusX) ** 2));
    if (
      Math.abs(gardenXOffset) <= gardenRadiusX &&
      playerPos.z >= -222.5 &&
      playerPos.z <= gardenFarEdgeZ
    ) {
      return 'TT Front Garden';
    }
    if (playerPos.z < -530) {
      if (playerPos.x >= 150) return 'B-Block Workshop';
      return 'MH B Annexe (4 Floors)';
    }
    if (playerPos.z < -502) {
      return 'MH B Block (4 Floors)';
    }
    if (playerPos.z < -465) {
      if (playerPos.x >= 260) return 'CO2 Research Centre';
      if (playerPos.x >= 145) return 'MH F Block (4 Floors)';
      return 'Northern Hostels West Grove';
    }
    if (playerPos.z < -430) {
      if (playerPos.x < 120) return 'Generator Room (MH North)';
      if (playerPos.x < 245) return 'RG Mart — Campus Supermarket';
      if (playerPos.x < 345) return 'MH D Annex (4 Floors)';
      return 'MH G Block (4 Floors)';
    }
    if (playerPos.z < -375 && playerPos.z >= -430) {
      if (playerPos.x < 130) return 'MH A Block (4 Floors)';
      if (playerPos.x < 245) return 'MH C Block (4 Floors)';
      if (playerPos.x < 345) return playerPos.z > -390 && playerPos.x > 316 ? 'Just Bake (MH D Corner)' : 'MH D Block (4 Floors)';
      return 'MH E Block (4 Floors)';
    }
    if (playerPos.x >= 274 && playerPos.x <= 480 && playerPos.z < -258 && playerPos.z >= -368) {
      if (playerPos.x >= 410 && playerPos.x <= 476 && playerPos.z >= -343) return 'VIT Water, Waste & Sewage Treatment Plant (STP)';
      if (playerPos.x >= 374 && playerPos.x < 410 && playerPos.z >= -320 && playerPos.z <= -280) return "Men's Hostel Office (Chief Warden)";
      if (playerPos.x < 312 && playerPos.z < -342) return 'Enzo — General & Snack Store';
      if (playerPos.x < 312 && playerPos.z >= -342 && playerPos.z < -316) return 'Chota Dhobi Laundry';
      if (playerPos.z < -335 && playerPos.x >= 366) return 'Paid Laundry (MH)';
      return 'VIT Indoor Stadium (4 Floors • 16 Sports)';
    }
    if (playerPos.z >= -368 && playerPos.z <= -310) {
      if (playerPos.x < 38) return 'One Food World (US Pizzeria)';
      if (playerPos.z < -354 && Math.abs(playerPos.x - 90) <= 10) return 'Hair Salon (MH H Block)';
      if (playerPos.z < -354 && Math.abs(playerPos.x - 228) <= 10) return 'Medical Shop (VIT Pharmacy)';
      if (Math.abs(playerPos.x - 90) <= 25) return 'MH H Block';
      if (Math.abs(playerPos.x - 195) <= 25) return 'MH J Block';
    }
    if (playerPos.z >= -295 && playerPos.z <= -263) {
      if (playerPos.x >= 0 && playerPos.x <= 30) return 'Volleyball Court';
      if (playerPos.x >= 40 && playerPos.x <= 70) return 'Basketball Court';
      if (playerPos.x >= 76 && playerPos.x <= 104) return 'Open Gym';
      if (playerPos.x >= 170 && playerPos.x <= 210) return 'Tennis Court';
    }
    if (playerPos.z < -229 && playerPos.x < 560) return 'Northern Campus Roads';
    if (playerPos.x > 522 && playerPos.x < 598 && playerPos.z < -134 && playerPos.z > -170) {
      return playerPos.x > 560 ? 'East Hostel L-Shaped Swimming Pool' : 'East Hostel Outdoor Tennis & Volleyball Courts';
    }
    if (playerPos.x >= 962 && playerPos.z >= -230 && playerPos.z < -30) {
      if (playerPos.x >= 1178 && playerPos.z >= -206 && playerPos.z <= -162) return 'Mahatma Gandhi Block (M.G.B)';
      if (playerPos.x >= 1148 && playerPos.z <= -190) return 'Madras Coffee House (Madras Cafe)';
      if (playerPos.x >= 1148 && playerPos.z >= -162 && playerPos.z <= -58) return 'PRP Annex (SW Office)';
      if (playerPos.x >= 1020 && playerPos.x <= 1088 && playerPos.z <= -114 && playerPos.z >= -214) {
        return 'PRP Hexagonal Courtyard Garden & Fountain';
      }
      return 'Pearl Research Park (PRP)';
    }
    if (playerPos.x > 758 && playerPos.z < -30) {
      if (playerPos.z <= -229 && playerPos.x >= 782 && playerPos.x <= 810) {
        return 'VIT Cycle Stand (Open Bicycle Parking)';
      }
      if (playerPos.z > -128) {
        if (playerPos.x > 895) return 'Foodys (East Campus)';
        return 'SJT Ground';
      }
      if (playerPos.x < 812 && playerPos.z > -162) return 'SJT Annex & Powerhouse';
      if (playerPos.x < 805 && playerPos.z <= -195) return "Domino's, Lassi House & Nescafé (SJT)";
      if (playerPos.x > 905 && playerPos.z > -180) return 'SJT Foodys & HS Foodys';
      return 'Silver Jubilee Tower (SJT — 8 Floors)';
    }
    if (playerPos.x > 678 && playerPos.z < -150) {
      return 'Suu Kyi Block — Aurora Hall (Girls Hostel)';
    }
    if (playerPos.x > 596 && playerPos.z < -150) {
      return 'Ida Scudder Block — Oriana Haven (Girls Hostel)';
    }
    if (playerPos.x > 410 && playerPos.z < -136) {
      if (playerPos.z < -215) return 'Jimmy Carter Road';
      if (playerPos.x < 436) return playerPos.z < -185 ? 'Balaji Book Stores' : 'TT Annexe';
      if (playerPos.x >= 522 && playerPos.z < -173) return 'Jhansi Rani Block (Luxury Women Hostel)';
      if (playerPos.z < -173) return 'Mother Teresa Block (Girls Hostel)';
      return "VIT Women's Indoor Sports Complex";
    }
    if (playerPos.x > 275 && playerPos.z < -136) {
      return 'VIT Technology Tower (8 Floors)';
    }
    if (playerPos.x > 290 && playerPos.z < -2) {
      return 'VIT Lake & Boating Zone';
    }
    if (playerPos.x > 256 && playerPos.z < -6) {
      return playerPos.z < -86 ? 'DC Bakery & Luxury Food Plaza' : 'East Campus Parking (P)';
    }
    if (playerPos.x > 205 && playerPos.z < -92) {
      if (playerPos.z < -192) return 'Kamdar Opticians (Naipaul Avenue)';
      return playerPos.z < -142 ? 'TT Basketball Court' : 'TT Volleyball Court';
    }
    if (playerPos.x >= 86 && playerPos.x <= 202 && playerPos.z < -95) {
      return playerPos.z < -168 ? 'Woodys Garden & Running Track' : 'Woodys Covered Parking (P)';
    }
    if (playerPos.z < -170) {
      if (playerPos.x < -5) return 'Anna Audi Volleyball Court';
      if (playerPos.x < 30) return 'Anna Audi Basketball Court 2';
      return 'Anna Audi Tennis Court';
    }
    if (playerPos.x > 20 && playerPos.x < 75 && playerPos.z < -95 && playerPos.z >= -170) {
      return playerPos.z < -152 ? 'VIT Univ Estates Office & CTS' : 'Anna Audi Basketball Court 1';
    }
    if (playerPos.x < -64 && playerPos.z < -48 && playerPos.z > -122) {
      if (playerPos.x < -100 && playerPos.z > -72) {
        return 'VIT Health Centre (Hospital)';
      }
      return 'G.D. Naidu Block (Behind CDMM)';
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
    if (playerPos.x >= -70 && playerPos.x <= -56 && playerPos.z < 42) {
      return 'Chandra Avenue';
    }
    if (playerPos.x > 212 && playerPos.z < -48) {
      return 'Greenos Garden';
    }
    if (playerPos.x > 212 && playerPos.z >= -48 && playerPos.z < -12) {
      return 'Foodys — VIT Food Court';
    }
    if (playerPos.x > 130 && playerPos.x <= 212 && playerPos.z < -12) {
      return 'Sir M. Visvesvaraya Block (SMV Hexagon)';
    }
    if (playerPos.x > 66 && playerPos.z < -15) {
      return playerPos.z > -32 ? 'Periyar Library Garden' : 'Periyar EVR Central Library';
    }
    if (playerPos.z < -8) return 'Dr. M.G.R Block Forecourt (King Road)';
    if (playerPos.z < 24 && Math.abs(playerPos.x) < 20) return 'Main Gate Fountain Plaza';
    if (playerPos.z > 58 && playerPos.z < 235 && Math.abs(playerPos.x) < 230) {
      return 'Vellore Main Road & Market';
    }
    if (playerPos.z > 36) return 'VIT Main Gate';
    return 'VIT Vellore Campus';
  }

  update(dt, playerPos = null) {
    const now = performance.now() * 0.001;
    if (this.currentMode === 'exterior') {
      if (this.envGroup?.visible && this.envGroup.userData.update) {
        this.envGroup.userData.update(dt, now);
      }
      if (this.mainGateExteriorGroup?.visible && this.mainGateExteriorGroup.userData.update) {
        this.mainGateExteriorGroup.userData.update(dt, now, playerPos);
      }
      if (this.kcGroundGroup?.visible && this.kcGroundGroup.userData.update) {
        this.kcGroundGroup.userData.update(dt, now);
      }
      if (this.sportsComplexGroup?.visible && this.sportsComplexGroup.userData.update) {
        this.sportsComplexGroup.userData.update(dt, now);
      }
      if (this.ttSportsGroup?.visible && this.ttSportsGroup.userData.update) {
        this.ttSportsGroup.userData.update(dt, now);
      }
      if (this.eastFoodGroup?.visible && this.eastFoodGroup.userData.update) {
        this.eastFoodGroup.userData.update(dt, now);
      }
      if (this.vitLakeGroup?.visible && this.vitLakeGroup.userData.update) {
        this.vitLakeGroup.userData.update(dt, now, playerPos);
      }
      if (this.ttGroup?.visible && this.ttGroup.userData.update) {
        this.ttGroup.userData.update(dt, now);
      }
      if (this.mensHostelEastGroup?.visible && this.mensHostelEastUpdate) {
        this.mensHostelEastUpdate(dt);
      }
      if (this.northSportsGroup?.visible && this.northSportsUpdate) {
        this.northSportsUpdate(dt);
      }
      if (this.prpGroup?.visible && this.prpUpdate) {
        this.prpUpdate(dt);
      }
      if (this.eastCampusGroup?.visible && this.eastCampusGroup.userData.update) {
        this.eastCampusGroup.userData.update(dt, now);
      }
      if (this.walkwayShedsGroup && this.walkwayShedsGroup.userData.update) {
        this.walkwayShedsGroup.userData.update(dt, playerPos);
      }
    }
    if (this.currentMode === 'interior' && this.activeInteriorId) {
      const interior = this.interiors.get(this.activeInteriorId);
      if (interior && interior.update) interior.update(dt, now);
      if (playerPos) updateInteractiveDoors(this.activeInteriorId, playerPos, dt);
    }
  }
}
