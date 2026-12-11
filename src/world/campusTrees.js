import * as THREE from 'three';
import { createPerchedBird } from '../core/perchedBird.js';
import { addInstancedForest } from './realisticTrees.js';

const TREE_SPECIES = [
  'birch',
  'poplar',
  'elm',
  'chestnut',
  'pine',
  'spruce',
  'willow',
  'palm',
  'maple',
  'cedar',
  'oak',
  'linden',
];

const SPECIES_MAP = {
  birch: { type: 'poplar', barkKey: 'birch', foliageKey: 'lime' },
  poplar: { type: 'poplar', barkKey: 'brown', foliageKey: 'mid' },
  elm: { type: 'elm', barkKey: 'dark', foliageKey: 'rich' },
  chestnut: { type: 'oak', barkKey: 'brown', foliageKey: 'mid' },
  pine: { type: 'conifer', barkKey: 'dark', foliageKey: 'conifer' },
  spruce: { type: 'conifer', barkKey: 'dark', foliageKey: 'conifer' },
  willow: { type: 'willow', barkKey: 'dark', foliageKey: 'lime' },
  palm: { type: 'palm', barkKey: 'brown', foliageKey: 'palm' },
  maple: { type: 'elm', barkKey: 'brown', foliageKey: 'mid' },
  cedar: { type: 'conifer', barkKey: 'dark', foliageKey: 'conifer' },
  oak: { type: 'oak', barkKey: 'dark', foliageKey: 'lush' },
  linden: { type: 'elm', barkKey: 'brown', foliageKey: 'lime' },
};

// Strict road / railway / building / sports-court / plaza exclusion filter so NO tree spawns on roads or structures!
function isOnRoadOrRail(x, z) {
  const pad = 5.4;
  // Twin Railway Corridor
  if (z >= -259 && z <= -242 && x >= -150 && x <= 995) return true;

  // East-West Roads: [zCenter, halfWidth, xMin, xMax]
  const ewRoads = [
    [-12, 5.2, -135, 260],      // King Rd
    [-86, 4.8, -135, 256],      // Fleming Rd
    [-137, 4.2, 250, 415],      // TT South Rd
    [-205, 4.2, 250, 415],      // TT North Rd
    [-226, 4.8, -72, 1152],     // Jimmy Carter Rd (full campus length + East past PRP)
    [-304, 4.6, -68, 278],      // Northern Courts Rd
    [-370, 4.8, -68, 480],      // MH Office / MH A-E North Rd
    [-430, 4.6, 36, 486],       // Mid-North MH Rd (between A/C/D/E & Gen/RG/D-Annex/G)
    [-465, 4.6, 36, 486],       // Far-North MH Perimeter Rd
    [-503.5, 4.6, 36, 265],     // E-W Rd between MH F Block & MH B Block
    [-292, 4.6, 480, 952],      // K-L-M Front E-W Avenue (passing through P Block Breezeway to S1)
    [-326, 4.6, 876, 1138],     // E-W Blue Rd South of Bottom Parking / LH S Block & North of VIT Fields
    [-396, 4.6, 836, 1044],     // E-W Rd Dividing Top & Bottom Parking and MH T & LH S Blocks
    [-472, 4.4, 876, 1044],     // North Closing Loop North of MH T Block & North Parking
    [-528, 4.6, 480, 595],      // Open Stadium South Access Spur (North of Swimming Pool)
    [-214, 4.0, 435, 762],      // East Hostels North Loop
    [-174, 4.0, 435, 762],      // East Hostels South Loop
    [-128, 4.4, 754, 956],      // SJT South Rd
    [-40, 4.4, 754, 956],       // SJT Ground South Rd
    [-46, 4.6, 948, 1152],      // PRP South Blue Perimeter Rd
    [-156, 4.4, 1140, 1240],    // MGB / PRP Annex Divider Rd
    [-2, 4.0, 170, 254],        // Girls Hostel North Rd
    [68, 4.0, 170, 254],        // Girls Hostel South Rd
  ];
  for (let i = 0; i < ewRoads.length; i++) {
    const [rz, hw, x0, x1] = ewRoads[i];
    if (x >= x0 - 3 && x <= x1 + 3 && Math.abs(z - rz) <= hw + pad * 0.45) return true;
  }

  // North-South Roads: [xCenter, halfWidth, zMin, zMax]
  const nsRoads = [
    [0, 7.2, -90, 60],          // Main Gate Ave
    [-64, 4.8, -376, 46],       // Chandra Ave + North Ext
    [-133, 4.2, -126, -42],     // GDN West Loop
    [55, 4.2, -162, -84],       // Library / Anna Audi Ave
    [124, 4.5, -88, -10],       // Khorana Ave
    [173, 4.0, -6, 72],         // Girls Hostel West
    [204, 4.2, -230, -84],      // Amrtya Sen Ave
    [252, 4.6, -230, 72],       // Naipaul Ave
    [410, 4.4, -232, -132],     // TT East Rd
    [41, 4.4, -550, -222],      // West Hostel Rd (MH A / One Food World / B Block)
    [130, 4.6, -470, -222],     // MH Center Divider Rd
    [236, 4.4, -470, -366],     // MH C / D Divider Rd
    [259, 4.6, -510, -462],     // Road between MH F Block & CO2 Research
    [274, 4.6, -374, -222],     // MH J / Indoor Stadium West Rd
    [344, 4.4, -470, -366],     // MH D / E Divider Rd
    [480, 4.8, -615, -222],     // East MH / S2 Underpass Rd & North Sports Extension
    [836, 12.0, -455, -285],    // Central N-S Divided Boulevard (R/Q/N & P spine + roundabouts)
    [878, 4.4, -472, -290],     // Parking West Avenue
    [950, 7.8, -472, -226],     // Widened S1 Subway Tunnel & Blue Link Corridor + East Hostel Spine
    [1042, 4.8, -475, -322],    // East Blue Perimeter Rd behind T & S Blocks
    [758, 4.4, -230, -36],      // SJT West Rd
    [950, 7.8, -230, -36],      // SJT East Rd & S1 Tunnel
    [1144, 4.6, -230, -40],     // PRP / Annex N-S Divider Rd
    [1236, 4.4, -222, -148],    // M.G.B East Gate 5 Perimeter Rd
    [439, 3.8, -228, -170],     // East Campus Hostel Loop Spurs
    [520, 3.8, -228, -170],
    [594, 3.8, -228, -170],
    [676, 3.8, -228, -170],
  ];
  for (let i = 0; i < nsRoads.length; i++) {
    const [rx, hw, z0, z1] = nsRoads[i];
    if (z >= z0 - 3 && z <= z1 + 3 && Math.abs(x - rx) <= hw + pad * 0.45) return true;
  }

  // Diagonal SJT Forecourt Access Rd & Northern Curved/Angled Hostel Roads
  if (x >= 770 && x <= 835 && z >= -230 && z <= -180 && Math.abs((x - 778) - (z + 226)) < 11) return true;
  if (x >= 194 && x <= 216 && z >= -86 && z <= -22) return true;
  if (x >= 124 && x <= 156 && z >= -508 && z <= -462) return true;
  if (x >= 36 && x <= 206 && z >= -544 && z <= -514 && Math.abs(z - (-527.5 - (x - 119.5) * 0.095)) < 7.0) return true;
  // East Hostels: NW-SE Diagonal Perimeter Road
  if (x >= 476 && x <= 822 && z >= -472 && z <= -430 && Math.abs(z - (-452.5 + (x - 649) * 0.0738)) < 7.0) return true;

  return false;
}

function isInBuildingOrCourt(x, z) {
  // [xMin, xMax, zMin, zMax] with protective clearance
  const boxes = [
    // Main Campus & Academic
    [-46, 46, -80, -22],        // MGR Block + Plaza
    [-124, -68, -118, 38],      // Parking, CDMM, GDN, Hospital
    [-36, 36, -155, -92],       // Anna Auditorium
    [66, 122, -78, -20],        // Periyar Library & Garden
    [129, 198, -83, -17],       // SMV Hexagon & Shops
    [212, 248, -84, -14],       // Foodys & Greenos
    [12, 108, -42, 42],         // KC Ground & Plaza
    [176, 248, -2, 66],         // Girls Hostel 12F
    [256, 286, -126, -14],      // East Parking & Cafes
    [278, 488, -130, -2],       // VIT Lake
    [276, 405, -222, -138],     // Technology Tower + Front Garden
    [412, 756, -222, -138],     // East Campus Hostels & Sports
    // Woodys, Anna Audi Sports, TT Sports
    [84, 202, -202, -96],       // Woodys & Garden
    [-16, 78, -198, -98],       // Anna Audi Courts
    [206, 248, -204, -96],      // TT Sports & Kamdar
    // SJT & East SJT Zone
    [762, 944, -222, -134],     // SJT + Front Garden + Domino's + Lassi + Nescafe + Annex + Foodys
    [762, 944, -122, -46],      // SJT Ground & East Foodys
    [786, 892, -242, -230],     // Railway Cycle Rent / Shop / Parcel
    // Northern Men's Hostels & Sports Courts
    [-71.5, -55.0, -277, -228], // Chandra Ave Vehicle & Student Subway cut
    [-3, 108, -296, -264],      // Volleyball, Basketball, Open Gym
    [168, 212, -296, -264],     // Tennis Court
    [58, 122, -367, -308],      // MH H Block + Hair Salon
    [166, 236, -367, -308],     // MH J Block + Medical Shop
    [14, 38, -367, -342],       // One Food World (corner beside x=41 & z=-370)
    [49, 121, -423, -374],      // MH A Block + Front Garden
    [150, 222, -423, -374],     // MH C Block + Front Garden
    [57, 83, -456, -438],       // Generator Room
    [174, 202, -458, -436],     // RG Mart
    [256, 339, -420, -372],     // MH D Block + Diagonal Just Bake at SE corner
    [258, 318, -461, -433],     // MH D Annex
    [372, 452, -420, -384],     // MH E Block
    [372, 452, -461, -433],     // MH G Block
    [280, 408, -366, -274],     // Enzo + Chota Dhobi + Paid Laundry + Indoor Stadium + Relocated MH Office
    [408, 475.5, -344, -258],   // VIT Powered Sewage Treatment (STP) & Solid Waste Management Complex
    [160, 244, -500, -470],     // MH F Block
    [266, 322, -500, -468],     // CO2 Research Centre & Process Yard
    [70, 158, -526, -504],      // MH B Block
    [52, 134, -598, -532],      // MH B Annexe
    [156, 185, -548, -524],     // B-Block Workshop
    // Eastern Men's Hostels, Parking, Chillout Plaza & VIT Fields
    [414, 756, -220.8, -216.6], // Jimmy Carter / Hostel Median Red Walkway Sheds
    [820, 946, -222.4, -218.4], // Jimmy Carter / SJT North Verge Red Walkway Sheds
    [550, 862, -288, -256],     // K, L, M, M Annex, Aavin, Nescafe, Quick Bites strip
    [746, 822, -384, -296],     // MH R Block + MH Q Block + Xerox/Shops
    [848, 874, -400, -310],     // MH P Block
    [814, 872, -486, -404],     // MH N Block + MH N Annex + N-Block Mart
    [884, 944, -460, -270],     // North Parking + South Parking + Chillout Plaza + East Cycle Rent
    [968, 1026, -454, -340],    // MH T Block + LH S Block
    [972, 1118, -308, -256],    // VIT Fields Sports Turf
    // North Athletics Precinct: Gym/TT/Boxing + Open Stadium + Helipad + Swimming Pool
    [484, 596, -616, -524],
    [526, 570, -524, -468],
    // Pearl Research Park (PRP), Courtyard Garden, Madras Coffee House, PRP Annex & M.G.B
    [970, 1138, -222, -44],
    [1150, 1180, -222, -192],
    [1150, 1178, -158, -62],
    [1180, 1234, -200, -164],
  ];
  for (let i = 0; i < boxes.length; i++) {
    const [x0, x1, z0, z1] = boxes[i];
    if (x >= x0 && x <= x1 && z >= z0 && z <= z1) return true;
  }
  return false;
}

/**
 * Plants all 12 distinct realistic multi-branch, leaf-cluster tree species
 * along campus roads and across every green area visible on the campus map
 * using instanced botanical meshes, strictly keeping trees off roads and buildings.
 */
export function addVariedCampusTrees(group, collisionManager, excludePosition = null) {
  const manualCoords = [
    // Main Gate & Entry Road avenues
    [-13, 30], [13, 30], [-13, 38], [13, 38], [-22, 36], [22, 36],
    // King Road South & North sides (MGR, Library, SMV)
    [-46, -5.5], [-26, -5.5], [26, -5.5], [46, -5.5],
    [76, -5.5], [108, -5.5], [138, -5.5], [156, -18.5],
    // Library Side Road & Khorana Avenue
    [58, -32], [58, -56], [70, -32], [70, -56],
    [118, -32], [118, -56], [130, -32], [130, -56],
    // Fleming Road (behind MGR, Library, SMV & in front of Anna Audi)
    [-48, -92], [-30, -79], [28, -79], [46, -92], [82, -79], [104, -92],
    [142, -76.5], [166, -92], [186, -76.5], [213, -94],
    // Chandra Avenue (West & East sides, clear of all sheds & walkways)
    [-58, 28], [-54, 6], [-58, -28], [-58, -64], [-54, -104], [-58, -142], [-58, -176],
    [-70, 34], [-73, -38], [-70, -130], [-70, -168],
    // GDN North Road & West Loop Road
    [-82, -124], [-104, -124], [-124, -124], [-136, -104], [-136, -78], [-136, -54],
    // Sports Complex & Yunus Avenue
    [64, -110], [64, -138], [80, -162], [-4, -175], [34, -175], [76, -196],
    // Girls Hostel Perimeter & Naipaul Avenue
    [170, 12], [170, 36], [170, 58], [258, 4], [258, 22], [258, 48], [232, -8],
    // Near Greenos & Foodys
    [256.8, -56], [256.8, -74], [216, -78], [256.8, -26],
  ];

  // Roadside avenues & green forest pockets everywhere green appears on the map!
  const greenZones = [
    // Northern Men's Hostel Zone: roadside verges & dense green groves
    { xMin: -54, xMax: 33, zMin: -460, zMax: -262, step: 14 },    // West of West Hostel Rd (around One Food World)
    { xMin: 48, xMax: 122, zMin: -460, zMax: -436, step: 11 },    // Around Generator Room
    { xMin: 48, xMax: 128, zMin: -500, zMax: -472, step: 11 },    // West Grove NW of Generator Room (map left of MH F)
    { xMin: 185, xMax: 340, zMin: -590, zMax: -508, step: 11 },   // Lush woods North of MH F Block & CO2 Research / East of Workshop
    { xMin: 48, xMax: 150, zMin: -618, zMax: -586, step: 12 },    // North woods behind MH B Annexe
    { xMin: 138, xMax: 228, zMin: -460, zMax: -436, step: 11 },   // Around RG Mart
    { xMin: 244, xMax: 336, zMin: -460, zMax: -436, step: 11 },   // Around MH D Annex
    { xMin: 352, xMax: 472, zMin: -460, zMax: -376, step: 10 },   // Dense green woods east of MH E & G Blocks!
    { xMin: 244, xMax: 336, zMin: -424, zMax: -375, step: 11 },   // Around MH D Block & Just Bake
    { xMin: 138, xMax: 228, zMin: -424, zMax: -375, step: 11 },   // Around MH C Block
    { xMin: 48, xMax: 122, zMin: -424, zMax: -375, step: 11 },    // Around MH A Block
    { xMin: 48, xMax: 266, zMin: -364, zMax: -262, step: 12 },    // MH H/J & Sports Courts green verges
    { xMin: 280, xMax: 472, zMin: -364, zMax: -262, step: 10 },   // Lush green woods around MH Office, Paid Laundry & Indoor Stadium!
    // Mid-Campus & South-of-Railway green verges
    { xMin: -140, xMax: -72, zMin: -236, zMax: -130, step: 14 },  // West campus green belt
    { xMin: -54, xMax: 244, zMin: -236, zMax: -206, step: 14 },   // Jimmy Carter Rd North/South verges
    { xMin: 488, xMax: 752, zMin: -240, zMax: -145, step: 14 },   // East campus green belt
    { xMin: 488, xMax: 742, zMin: -440, zMax: -302, step: 18 },   // Lighter green woodland West of Q/R & East of x=480
    { xMin: 568, xMax: 742, zMin: -524, zMax: -442, step: 18 },   // Lighter northern woodland East of Swimming Pool & South of Diagonal Rd
    { xMin: 744, xMax: 812, zMin: -435, zMax: -388, step: 17 },   // North grove between MH Q and N Block diagonal road
    { xMin: 958, xMax: 1126, zMin: -320, zMax: -308, step: 11 },  // Shade tree border north of VIT Fields along z=-326
    { xMin: 1052, xMax: 1130, zMin: -475, zMax: -328, step: 12 }, // Eastern campus shade avenue behind MH T & LH S Blocks
    { xMin: 492, xMax: 750, zMin: -132, zMax: -30, step: 16 },    // South of East Hostels / East of Lake
    { xMin: 762, xMax: 944, zMin: -242, zMax: -46, step: 13 },    // SJT & SJT Ground perimeter trees
    { xMin: 1180, xMax: 1246, zMin: -146, zMax: -52, step: 15 },  // East green shade trees South of M.G.B / East of PRP Annex
    { xMin: 970, xMax: 1240, zMin: -244, zMax: -230, step: 15 },  // North trees along Jimmy Carter Rd opposite PRP & M.G.B
  ];

  // Roadside strips lining both sides of all main roads
  const roadSideStrips = [
    // N-S Roads (xCenter, offset, zStart, zEnd, step)
    [41, 6.2, -462, -262, 12],
    [130, 6.4, -462, -262, 12],
    [236, 6.2, -462, -374, 12],
    [274, 6.4, -366, -262, 12],
    [344, 6.2, -462, -374, 12],
    [480, 6.6, -462, -228, 11],
    [758, 6.2, -222, -44, 13],
    [950, 6.2, -222, -44, 13],
    [878, 6.0, -470, -330, 12],
    [950, 6.0, -470, -330, 12],
    [1042, 6.0, -470, -330, 12],
    // E-W Roads (zCenter, offset, xStart, xEnd, step)
    [-226, 6.4, -60, 1140, 14],
    [-304, 6.2, -56, 268, 12],
    [-370, 6.4, -56, 474, 11],
    [-430, 6.2, 46, 474, 11],
    [-465, 6.2, 46, 474, 11],
    [-326, 6.0, 882, 1130, 12],
    [-396, 6.0, 882, 1038, 12],
    [-128, 6.2, 764, 944, 13],
    [-40, 6.2, 764, 944, 13],
  ];

  const allCandidates = [...manualCoords];
  let seed = 909091;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Generate roadside avenue trees on both sides (-offset, +offset)
  roadSideStrips.forEach((strip, sIdx) => {
    const isNS = sIdx < 10;
    if (isNS) {
      const [rx, off, z0, z1, step] = strip;
      for (let z = z0; z <= z1; z += step) {
        allCandidates.push([rx - off + (rand() - 0.5) * 1.1, z + (rand() - 0.5) * 1.4]);
        allCandidates.push([rx + off + (rand() - 0.5) * 1.1, z + (rand() - 0.5) * 1.4]);
      }
    } else {
      const [rz, off, x0, x1, step] = strip;
      for (let x = x0; x <= x1; x += step) {
        allCandidates.push([x + (rand() - 0.5) * 1.4, rz - off + (rand() - 0.5) * 1.1]);
        allCandidates.push([x + (rand() - 0.5) * 1.4, rz + off + (rand() - 0.5) * 1.1]);
      }
    }
  });

  // Fill green pockets organically
  greenZones.forEach(({ xMin, xMax, zMin, zMax, step }) => {
    for (let x = xMin; x <= xMax; x += step) {
      for (let z = zMin; z <= zMax; z += step) {
        const jx = x + (rand() - 0.5) * step * 0.65;
        const jz = z + (rand() - 0.5) * step * 0.65;
        allCandidates.push([jx, jz]);
      }
    }
  });

  const spots = [];
  const CELL = 6;
  const occGrid = new Map();
  const minSpacingSq = 5.6 * 5.6;

  function isTooClose(tx, tz) {
    const gx = Math.floor(tx / CELL);
    const gz = Math.floor(tz / CELL);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const bucket = occGrid.get(`${gx + dx},${gz + dz}`);
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const p = bucket[i];
          const d2 = (p[0] - tx) * (p[0] - tx) + (p[1] - tz) * (p[1] - tz);
          if (d2 < minSpacingSq) return true;
        }
      }
    }
    return false;
  }

  allCandidates.forEach(([tx, tz], i) => {
    const isManual = i < manualCoords.length;
    if (excludePosition && excludePosition(tx, tz)) return;
    if (!isManual && (isOnRoadOrRail(tx, tz) || isInBuildingOrCourt(tx, tz))) return;
    if (!isManual && isTooClose(tx, tz)) return;

    const gx = Math.floor(tx / CELL);
    const gz = Math.floor(tz / CELL);
    const key = `${gx},${gz}`;
    if (!occGrid.has(key)) occGrid.set(key, []);
    occGrid.get(key).push([tx, tz]);

    const species = TREE_SPECIES[i % TREE_SPECIES.length];
    const mapped = SPECIES_MAP[species] || SPECIES_MAP.oak;
    const scale = 0.88 + (i % 5) * 0.085;

    if (isManual && i % 3 === 0) {
      const bird = createPerchedBird(i);
      bird.position.set(tx + 0.45 * scale, 5.4 * scale, tz + 0.3 * scale);
      bird.rotation.y = i * 1.1;
      group.add(bird);
    }

    spots.push({
      x: tx,
      z: tz,
      scale,
      type: mapped.type,
      barkKey: mapped.barkKey,
      foliageKey: mapped.foliageKey,
      rotY: (i * 1.37) % (Math.PI * 2),
    });
  });

  addInstancedForest(group, collisionManager, spots, { addCollider: true, label: 'Campus Tree' });
}
