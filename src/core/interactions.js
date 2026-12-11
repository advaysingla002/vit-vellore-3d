import { findNearestInteractiveDoor } from './doors.js';

const CAMPUS_BENCH_SEATS = [
  // Main Gate Plaza & Gardens
  { id: 'bench-gate-w', label: 'Sit on Fountain Plaza Bench', x: -18, y: 0.45, z: 10, yaw: Math.PI / 2 },
  { id: 'bench-gate-e', label: 'Sit on Fountain Plaza Bench', x: 18, y: 0.45, z: 10, yaw: -Math.PI / 2 },
  { id: 'bench-mgr-w', label: 'Sit on MGR Forecourt Bench', x: -20, y: 0.45, z: -22, yaw: 0 },
  { id: 'bench-mgr-e', label: 'Sit on MGR Forecourt Bench', x: 20, y: 0.45, z: -22, yaw: 0 },
  // Periyar Library & Knowledge Park
  { id: 'bench-lib-1', label: 'Sit on Library Garden Bench', x: 84, y: 0.45, z: -26, yaw: 0 },
  { id: 'bench-lib-2', label: 'Sit on Library Garden Bench', x: 102, y: 0.45, z: -26, yaw: 0 },
  // Greenos & Foodys
  { id: 'bench-greenos', label: 'Sit on Greenos Lawn Bench', x: 222, y: 0.45, z: -58, yaw: Math.PI / 2 },
  { id: 'bench-foodys', label: 'Sit at Foodys Outdoor Patio', x: 226, y: 0.45, z: -22, yaw: 0 },
  // VIT Lake Promenade & TT Fountain
  { id: 'bench-lake-1', label: 'Sit by VIT Lake', x: 334, y: 0.95, z: -96, yaw: 0.35 },
  { id: 'bench-tt-1', label: 'Sit on TT Garden Bench', x: 326, y: 0.45, z: -214, yaw: 0 },
  { id: 'bench-tt-2', label: 'Sit on TT Garden Bench', x: 350, y: 0.45, z: -214, yaw: 0 },
  // East Hostels (Oriana Haven & Aurora Hall Plazas)
  { id: 'bench-oriana', label: 'Sit on Oriana Haven Bench', x: 642, y: 0.45, z: -214, yaw: 0 },
  { id: 'bench-aurora', label: 'Sit on Aurora Hall Plaza Bench', x: 718, y: 0.45, z: -214, yaw: 0 },
];

/**
 * Unified Open-World Interaction Resolver:
 * Handles building entrances, lifts, benches/seating, hinged doors, and NPC dialogue.
 */
export class CampusInteractionRegistry {
  constructor() {
    this.exteriorSeats = [...CAMPUS_BENCH_SEATS];
    this.interiorSeats = new Map();
    this._dialogueIdx = 0;
  }

  registerSeat(seat) {
    this.exteriorSeats.push(seat);
  }

  registerInteriorSeat(interiorId, seat) {
    if (!this.interiorSeats.has(interiorId)) this.interiorSeats.set(interiorId, []);
    this.interiorSeats.get(interiorId).push(seat);
  }

  findNearestSeat(playerPos, isExterior, activeInteriorId, maxDist = 2.6) {
    const pool = isExterior ? this.exteriorSeats : this.interiorSeats.get(activeInteriorId) || [];
    let best = null;
    let bestD = maxDist;
    for (let i = 0; i < pool.length; i++) {
      const s = pool[i];
      if (Math.abs(playerPos.y - s.y) > 2.2) continue;
      const d = Math.hypot(playerPos.x - s.x, playerPos.z - s.z);
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return best;
  }

  resolveBestAction({
    player,
    buildingTrigger,
    nearbyVehicle,
    isExterior,
    activeInteriorId,
    populationManager,
  }) {
    if (player.isSitting) {
      return {
        type: 'stand',
        key: 'E',
        label: 'Stand Up',
      };
    }
    if (buildingTrigger) {
      return {
        type: 'building',
        key: 'E',
        label: buildingTrigger.label,
        trigger: buildingTrigger,
      };
    }
    if (nearbyVehicle) {
      return {
        type: 'vehicle',
        key: 'F',
        label: `Drive ${nearbyVehicle.name} (${nearbyVehicle.category})`,
        vehicle: nearbyVehicle,
      };
    }
    if (!isExterior && activeInteriorId) {
      const doorInfo = findNearestInteractiveDoor(activeInteriorId, player.position, 2.5);
      if (doorInfo) {
        return {
          type: 'door',
          key: 'E',
          label: doorInfo.label,
          door: doorInfo.door,
        };
      }
    }
    const seat = this.findNearestSeat(player.position, isExterior, activeInteriorId, 2.75);
    if (seat) {
      return {
        type: 'seat',
        key: 'E',
        label: seat.label,
        seat,
      };
    }
    if (populationManager) {
      const npc = populationManager.getNearbyInteractables(player.position, isExterior, activeInteriorId, 2.9);
      if (npc) {
        return {
          type: 'npc',
          key: 'E',
          label: `Talk to ${npc.label}`,
          npc,
        };
      }
    }
    return null;
  }

  nextNPCDialogue(npc) {
    const lines = npc.dialogue || ['Welcome to VIT Vellore Campus!'];
    const msg = lines[this._dialogueIdx % lines.length];
    this._dialogueIdx++;
    return `${npc.label}: "${msg}"`;
  }
}
