import * as THREE from 'three';
import { makeRng, createHaloSprite, lerp, clamp } from '../core/engine.js';

// ==================== 16x16 PIXEL-ART VOXEL ATLAS (24 CRISP TILES) ====================
const ATLAS_COLS = 8, ATLAS_ROWS = 4, TILE_PX = 16;

// Tile indices
const T = {
  SNOW_TOP: 0, SNOW_SIDE: 1, DIRT: 2, GRASS_TOP: 3, GRASS_SIDE: 4, STONE: 5, COBBLE: 6, LOG_SIDE: 7,
  LOG_TOP: 8, PLANKS: 9, DARK_WOOD: 10, ROOF_RED: 11, ROOF_BLUE: 12, PLASTER: 13, WINDOW_LIT: 14, BRICK: 15,
  PINE: 16, PINE_SNOW: 17, SAKURA: 18, LANTERN: 19, STONE_BRICK: 20, SAND: 21, GIFT_RED: 22, GIFT_GOLD: 23,
  RAIL_BED: 24, ICE: 25,
};

function buildVoxelAtlas() {
  const w = ATLAS_COLS * TILE_PX, h = ATLAS_ROWS * TILE_PX;
  const can = document.createElement('canvas'); can.width = w; can.height = h;
  const ctx = can.getContext('2d');
  const rng = makeRng(1337);

  function px(tile, x, y, col) {
    const ox = (tile % ATLAS_COLS) * TILE_PX;
    const oy = Math.floor(tile / ATLAS_COLS) * TILE_PX;
    ctx.fillStyle = col; ctx.fillRect(ox + x, oy + y, 1, 1);
  }
  function fillNoise(tile, cols) {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      px(tile, x, y, cols[Math.floor(rng() * cols.length)]);
    }
  }

  // 0: Snow Top
  fillNoise(T.SNOW_TOP, ['#eef6ff', '#f5faff', '#e4effc', '#ffffff', '#ddeaf8']);
  // 2: Dirt
  fillNoise(T.DIRT, ['#7d5434', '#8a5e3c', '#704a2c', '#946745', '#684327']);
  // 1: Snow-capped Grass Side (Snow top drip over rich dirt)
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const drip = 4 + Math.floor(Math.sin(x * 1.15) * 1.4 + (x % 3 === 0 ? 1 : 0));
    if (y < drip) px(T.SNOW_SIDE, x, y, y === drip - 1 ? '#cfe2f5' : (rng() > 0.35 ? '#f4f9ff' : '#e4f0fc'));
    else px(T.SNOW_SIDE, x, y, ['#7d5434', '#8a5e3c', '#704a2c', '#946745'][Math.floor(rng() * 4)]);
  }
  // 3: Vibrant Meadow Grass Top (Wildvale fresh meadow!)
  fillNoise(T.GRASS_TOP, ['#65ad46', '#72bd4e', '#5ca23f', '#7ec758', '#6ab348']);
  // 4: Grass Side
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const drip = 4 + Math.floor(Math.cos(x * 1.3) * 1.3 + (x % 2));
    if (y < drip) px(T.GRASS_SIDE, x, y, ['#65ad46', '#72bd4e', '#5ca23f'][Math.floor(rng() * 3)]);
    else px(T.GRASS_SIDE, x, y, ['#7d5434', '#8a5e3c', '#704a2c', '#946745'][Math.floor(rng() * 4)]);
  }
  // 5: Stone / Cliff
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const band = (y % 5 === 0 && rng() > 0.35) ? '#5a6475' : ['#7b8596', '#8590a1', '#6f798a', '#909bad'][Math.floor(rng() * 4)];
    px(T.STONE, x, y, band);
  }
  // 6: Cobblestone Plaza/Road (chamfered pixel stones with warm mortar)
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const row = Math.floor(y / 4), off = (row % 2) * 3;
    const bx = (x + off) % 6, by = y % 4;
    if (bx === 0 || by === 0) px(T.COBBLE, x, y, '#4a5363');
    else if (bx === 1 || by === 1) px(T.COBBLE, x, y, '#8f99aa');
    else px(T.COBBLE, x, y, ['#757f90', '#7e8899', '#6d7787', '#8690a0'][Math.floor(rng() * 4)]);
  }
  // 7: Spruce Log Bark
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const streak = x % 4 === 0 ? '#3b2618' : ['#5a3b26', '#66442c', '#4e3320', '#704c32'][Math.floor(rng() * 4)];
    px(T.LOG_SIDE, x, y, streak);
  }
  // 8: Log Top Rings
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const d = Math.hypot(x - 7.5, y - 7.5);
    if (d > 6.8) px(T.LOG_TOP, x, y, '#4a301e');
    else px(T.LOG_TOP, x, y, Math.floor(d) % 2 === 0 ? '#b88e5a' : '#a17848');
  }
  // 9: Warm Timber Planks
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const joint = y % 4 === 0 || ((x + (Math.floor(y / 4) % 2) * 8) % 16 === 0);
    px(T.PLANKS, x, y, joint ? '#7a5230' : ['#b5824c', '#be8b54', '#ab7944', '#c5925b'][Math.floor(rng() * 4)]);
  }
  // 10: Dark Timber Beam
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    px(T.DARK_WOOD, x, y, y % 4 === 0 ? '#2f1e14' : ['#4c3221', '#563926', '#422b1c'][Math.floor(rng() * 3)]);
  }
  // 11: Red Terracotta Shingle Roof (Wildvale signature cottage roof!)
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const row = Math.floor(y / 4), off = (row % 2) * 2;
    const sy = y % 4, sx = (x + off) % 4;
    if (sy === 3) px(T.ROOF_RED, x, y, '#6e231c');
    else if (sx === 0) px(T.ROOF_RED, x, y, '#852e25');
    else px(T.ROOF_RED, x, y, ['#b84335', '#c44d3e', '#a93b2e', '#cc5546'][Math.floor(rng() * 4)]);
  }
  // 12: Nordic Slate-Blue Shingle Roof
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const row = Math.floor(y / 4), off = (row % 2) * 2;
    const sy = y % 4, sx = (x + off) % 4;
    if (sy === 3) px(T.ROOF_BLUE, x, y, '#23324a');
    else if (sx === 0) px(T.ROOF_BLUE, x, y, '#2c3e59');
    else px(T.ROOF_BLUE, x, y, ['#3d5478', '#455f85', '#364b6b', '#4d6891'][Math.floor(rng() * 4)]);
  }
  // 13: Half-Timber Cream Stucco Plaster
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const frame = x <= 1 || x >= 14 || y <= 1 || y >= 14;
    px(T.PLASTER, x, y, frame ? '#523623' : ['#ece4d4', '#f2ebdc', '#e5dccb', '#ede6d6'][Math.floor(rng() * 4)]);
  }
  // 14: Warm Lit Mullioned Cottage Window (Emissive!)
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const frame = x <= 1 || x >= 14 || y <= 1 || y >= 14 || x === 7 || x === 8 || y === 7 || y === 8;
    if (frame) px(T.WINDOW_LIT, x, y, '#4a3120');
    else {
      const glow = 1 - Math.hypot((x % 8) - 4, (y % 8) - 4) * 0.12;
      px(T.WINDOW_LIT, x, y, glow > 0.72 ? '#fff4b8' : glow > 0.55 ? '#ffdc78' : '#f5b84c');
    }
  }
  // 15: Red Brick Chimney
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const row = Math.floor(y / 4), off = (row % 2) * 4;
    const mortar = y % 4 === 0 || (x + off) % 8 === 0;
    px(T.BRICK, x, y, mortar ? '#c8c0b4' : ['#9e463a', '#ab4e41', '#8f3e33', '#b35547'][Math.floor(rng() * 4)]);
  }
  // 16: Lush Pine Leaves
  fillNoise(T.PINE, ['#22593a', '#2b6b45', '#1d4d32', '#32784e', '#26613e']);
  // 17: Frosted Snowy Pine Leaves
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    if (y < 5 + (x % 3)) px(T.PINE_SNOW, x, y, rng() > 0.25 ? '#eef6ff' : '#d2e6f7');
    else px(T.PINE_SNOW, x, y, ['#22593a', '#2b6b45', '#1d4d32', '#32784e'][Math.floor(rng() * 4)]);
  }
  // 18: Cherry Blossom Pink Leaves (Wildvale signature riverside pink trees!)
  fillNoise(T.SAKURA, ['#eb8eb6', '#f5a6c8', '#de7aa6', '#fbc0da', '#e586b0']);
  // 19: Sun Lantern Block (Emissive!)
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const rim = x === 0 || x === 15 || y === 0 || y === 15 || ((x === 2 || x === 13) && (y === 2 || y === 13));
    if (rim) px(T.LANTERN, x, y, '#38302b');
    else {
      const d = Math.hypot(x - 7.5, y - 7.5);
      px(T.LANTERN, x, y, d < 3.6 ? '#fffbe0' : d < 5.8 ? '#ffe27a' : '#f7b742');
    }
  }
  // 20: Chiseled Stone Brick
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const row = Math.floor(y / 8), off = (row % 2) * 8;
    const edge = y % 8 === 0 || (x + off) % 16 === 0;
    const hi = y % 8 === 1 || (x + off) % 16 === 1;
    px(T.STONE_BRICK, x, y, edge ? '#485263' : hi ? '#9ea8b8' : ['#7b8698', '#838fa1', '#737d8f'][Math.floor(rng() * 3)]);
  }
  // 21: Riverbank Sand / Gravel
  fillNoise(T.SAND, ['#dfd0ad', '#e6d8b8', '#d5c5a0', '#ebe0c4', '#cebe98']);
  // 22: Gift Box Red + Gold Ribbon
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const rib = x === 7 || x === 8 || y === 7 || y === 8;
    px(T.GIFT_RED, x, y, rib ? '#ffd559' : ['#cf3244', '#db3b4d', '#bf2a3b'][Math.floor(rng() * 3)]);
  }
  // 23: Gift Box Emerald + Gold Ribbon
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const rib = x === 7 || x === 8 || y === 7 || y === 8;
    px(T.GIFT_GOLD, x, y, rib ? '#ffe078' : ['#20825a', '#289468', '#1a704d'][Math.floor(rng() * 3)]);
  }
  // 24: Rail Ballast Gravel
  fillNoise(T.RAIL_BED, ['#525a69', '#5d6675', '#49505e', '#656e7d']);
  // 25: Frosted Ice
  fillNoise(T.ICE, ['#99d8f5', '#ade2fa', '#8ccfed', '#bce8fc']);

  const tex = new THREE.CanvasTexture(can);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  return tex;
}

// Block IDs
const B = {
  AIR: 0, SNOW_GRASS: 1, GRASS: 2, DIRT: 3, STONE: 4, COBBLE: 5, LOG: 6, PLANKS: 7,
  DARK_WOOD: 8, ROOF_RED: 9, ROOF_BLUE: 10, PLASTER: 11, WINDOW: 12, BRICK: 13,
  PINE: 14, PINE_SNOW: 15, SAKURA: 16, LANTERN: 17, STONE_BRICK: 18, SAND: 19,
  GIFT_RED: 20, GIFT_GREEN: 21, RAIL_BED: 22, SNOW_PURE: 23,
};

function blockTile(id, faceDir) {
  // faceDir: 0=+Y, 1=-Y, 2=+X, 3=-X, 4=+Z, 5=-Z
  switch (id) {
    case B.SNOW_GRASS:  return faceDir === 0 ? T.SNOW_TOP : faceDir === 1 ? T.DIRT : T.SNOW_SIDE;
    case B.SNOW_PURE:   return T.SNOW_TOP;
    case B.GRASS:       return faceDir === 0 ? T.GRASS_TOP : faceDir === 1 ? T.DIRT : T.GRASS_SIDE;
    case B.DIRT:        return T.DIRT;
    case B.STONE:       return T.STONE;
    case B.COBBLE:      return T.COBBLE;
    case B.LOG:         return (faceDir === 0 || faceDir === 1) ? T.LOG_TOP : T.LOG_SIDE;
    case B.PLANKS:      return T.PLANKS;
    case B.DARK_WOOD:   return T.DARK_WOOD;
    case B.ROOF_RED:    return T.ROOF_RED;
    case B.ROOF_BLUE:   return T.ROOF_BLUE;
    case B.PLASTER:     return T.PLASTER;
    case B.WINDOW:      return T.WINDOW_LIT;
    case B.BRICK:       return T.BRICK;
    case B.PINE:        return T.PINE;
    case B.PINE_SNOW:   return faceDir === 0 ? T.SNOW_TOP : T.PINE_SNOW;
    case B.SAKURA:      return T.SAKURA;
    case B.LANTERN:     return T.LANTERN;
    case B.STONE_BRICK: return T.STONE_BRICK;
    case B.SAND:        return T.SAND;
    case B.GIFT_RED:    return T.GIFT_RED;
    case B.GIFT_GREEN:  return T.GIFT_GOLD;
    case B.RAIL_BED:    return T.RAIL_BED;
    default:            return T.STONE;
  }
}

const isEmissiveBlock = id => id === B.WINDOW || id === B.LANTERN;

// ==================== WORLD 1: WINTER VOXEL VALLEY ====================
export function createVoxelWorld(engine) {
  const group = new THREE.Group();
  const rng = makeRng(202612);
  const clickables = [];
  const lamps = [];
  const ledMeshes = [];
  const ledHalos = [];
  const animActors = [];
  const smokePuffs = [];

  // Voxel Grid: X,Z in [-54..53] (size 108), Y in [0..37] (size 38) — wide enough that ZERO sliced cliff edges ever appear!
  const SX = 108, SY = 38, SZ = 108;
  const OX = 54, OZ = 54;
  const grid = new Uint8Array(SX * SY * SZ);
  const reserved = new Uint8Array(SX * SZ); // 1 = road/river/rail/building lot (ZERO overlap!)

  const inB = (x, y, z) => x >= -OX && x < SX - OX && y >= 0 && y < SY && z >= -OZ && z < SZ - OZ;
  const idxOf = (x, y, z) => ((y * SZ + (z + OZ)) * SX + (x + OX));
  const getB = (x, y, z) => inB(x, y, z) ? grid[idxOf(x, y, z)] : 0;
  const setB = (x, y, z, id) => { if (inB(x, y, z)) grid[idxOf(x, y, z)] = id; };
  const markRes = (x, z, r = 0) => {
    for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
      const gx = x + dx + OX, gz = z + dz + OZ;
      if (gx >= 0 && gx < SX && gz >= 0 && gz < SZ) reserved[gz * SX + gx] = 1;
    }
  };
  const isRes = (x, z) => {
    const gx = x + OX, gz = z + OZ;
    return gx < 0 || gx >= SX || gz < 0 || gz >= SZ ? true : reserved[gz * SX + gx] === 1;
  };

  // Smooth Diagonal Sky-Blue River Channel flowing gracefully across the South-West / South foreground meadow!
  function riverCenterZ(x) {
    return 15.5 + Math.sin(x * 0.062 + 0.35) * 7.2 + x * 0.11;
  }

  // Sculpted Alpine Valley Terrain Heightmap (Flat village center y=6, river carved to y=2..4, rising terraced mountain hills around rim!)
  const surfaceY = new Int8Array(SX * SZ);
  function computeGroundH(x, z) {
    const rc = riverCenterZ(x);
    const rd = Math.abs(z - rc);
    if (rd < 2.6) return 2;
    if (rd < 4.0) return 4;
    if (rd < 5.3) return 5;
    // Flat central town basin inside radius 26 (clean, terraced, buildable!)
    const dist = Math.hypot(x * 0.92, (z + 2) * 1.0);
    if (dist < 26) return 6;
    // Gently rising surrounding Alpine hills & mountain ridge (NO floating pancake edge!)
    const t = clamp((dist - 26) / 28, 0, 1);
    const n = Math.sin(x * 0.13 + 0.6) * Math.cos(z * 0.12 - 0.3) * 3.2 + Math.sin((x - z) * 0.085) * 2.2;
    return Math.round(6 + Math.pow(t, 1.45) * 14 + Math.max(0, n) * t);
  }

  for (let z = -OZ; z < SZ - OZ; z++) {
    for (let x = -OX; x < SX - OX; x++) {
      const h = computeGroundH(x, z);
      surfaceY[(z + OZ) * SX + (x + OX)] = h;
      const rc = riverCenterZ(x), rd = Math.abs(z - rc);
      const nearMeadow = rd < 10.5 && z > 2; // Lush vibrant Wildvale green riverbank meadow near the water!
      for (let y = 0; y <= h; y++) {
        let id = B.STONE;
        if (y === h) {
          if (rd < 4.3) id = B.SAND;
          else if (nearMeadow && h <= 6) id = B.GRASS;
          else id = B.SNOW_GRASS;
        } else if (y >= h - 2) {
          id = rd < 4.3 ? B.SAND : B.DIRT;
        }
        setB(x, y, z, id);
      }
      if (rd < 5.2) markRes(x, z, 0);
    }
  }

  // ==================== STRICT RESERVED STREETS, CENTRAL SQUARE & FOOTBRIDGE ====================
  const Y0 = 6;
  // 1. Central Circular Cobblestone Christmas Plaza centered at (0, -4), radius 10
  for (let dz = -10; dz <= 10; dz++) for (let dx = -10; dx <= 10; dx++) {
    const d = Math.hypot(dx, dz);
    if (d <= 10.2) {
      const x = dx, z = -4 + dz;
      setB(x, Y0, z, d > 9.1 ? B.STONE_BRICK : B.COBBLE);
      for (let cy = Y0 + 1; cy <= Y0 + 8; cy++) setB(x, cy, z, B.AIR);
      markRes(x, z, 0);
    }
  }
  // 2. Main East-West Cobblestone Village Street (z = -5..-3, x = -24..24)
  for (let x = -24; x <= 24; x++) {
    for (let z = -5; z <= -3; z++) {
      setB(x, Y0, z, B.COBBLE);
      markRes(x, z, 1);
    }
  }
  // 3. South Riverside Promenade Avenue (x = -1..1, z = 6..25) + Arched Timber Footbridge over River!
  for (let z = 6; z <= 25; z++) {
    const rc = riverCenterZ(0), rd = Math.abs(z - rc);
    for (let x = -1; x <= 1; x++) {
      if (rd < 4.8) {
        const archY = Y0 + (rd < 2.2 ? 1 : 0);
        setB(x, archY, z, B.PLANKS);
        if (Math.abs(x) === 1 && z % 2 === 0) setB(x * 2, archY + 1, z, B.DARK_WOOD);
      } else {
        setB(x, Y0, z, B.COBBLE);
      }
      markRes(x, z, 1);
    }
    if (rd < 4.6) {
      const archY = Y0 + (rd < 2.2 ? 1 : 0);
      setB(-2, archY, z, B.DARK_WOOD); setB(2, archY, z, B.DARK_WOOD);
      if (z % 3 === 0) { setB(-2, archY + 1, z, B.LOG); setB(2, archY + 1, z, B.LOG); }
      if (rd < 1.0) { setB(-2, archY + 2, z, B.LANTERN); setB(2, archY + 2, z, B.LANTERN); }
    }
  }
  // 4. North Lane to Watchtower (x = -1..1, z = -22..-14)
  for (let z = -22; z <= -14; z++) for (let x = -1; x <= 1; x++) { setB(x, Y0, z, B.COBBLE); markRes(x, z, 1); }

  // ==================== CONNECTED WINDING VOXEL TRAM LOOP + STONE VIADUCT ====================
  const tramCurve = new THREE.CatmullRomCurve3([
    [-28, -14], [-29,   2], [-25,  19], [-12,  29], [ 10,  29],
    [ 27,  19], [ 30,   2], [ 27, -15], [ 15, -26], [ -6, -27], [-21, -24]
  ].map(([x, z]) => new THREE.Vector3(x, Y0 + 1.0, z)), true, 'catmullrom', 0.45);

  const tramSamples = tramCurve.getSpacedPoints(180);
  for (let i = 0; i < tramSamples.length; i++) {
    const p = tramSamples[i];
    const gx = Math.round(p.x), gz = Math.round(p.z);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const bx = gx + dx, bz = gz + dz;
      const curH = getB(bx, Y0, bz);
      setB(bx, Y0, bz, B.RAIL_BED);
      // Clear headroom above track so train NEVER clips a hill or tree!
      for (let cy = Y0 + 1; cy <= Y0 + 6; cy++) setB(bx, cy, bz, B.AIR);
      // If passing over river or lower ground, build clean stone-brick viaduct piers down to riverbed!
      if (curH === B.AIR || curH === B.SAND) {
        setB(bx, Y0 - 1, bz, B.STONE_BRICK);
        if (i % 7 === 0 && dx === 0 && dz === 0) {
          for (let py = 1; py < Y0 - 1; py++) setB(bx, py, bz, B.STONE_BRICK);
        }
      }
      markRes(bx, bz, 2);
    }
  }

  // ==================== 5 BESPOKE ARCHITECTED VOXEL BUILDINGS (100% CLEAR LOTS!) ====================
  function buildCottage({ cx, cz, w, d, h, roofBlock, wallBlock, doorSide = 'S', chimney = true, fence = false, porchLantern = true }) {
    const x0 = cx - Math.floor(w / 2), z0 = cz - Math.floor(d / 2);
    const x1 = x0 + w - 1, z1 = z0 + d - 1;
    // Level stone-brick foundation
    for (let x = x0 - 1; x <= x1 + 1; x++) for (let z = z0 - 1; z <= z1 + 1; z++) {
      for (let y = 2; y <= Y0; y++) setB(x, y, z, y === Y0 ? B.STONE_BRICK : B.DIRT);
      for (let y = Y0 + 1; y <= Y0 + h + 10; y++) setB(x, y, z, B.AIR);
      markRes(x, z, 2);
    }
    // Walls with dark-timber corner pillars + glowing mullioned windows
    for (let y = Y0 + 1; y <= Y0 + h; y++) {
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
        const onX = (x === x0 || x === x1), onZ = (z === z0 || z === z1);
        if (!onX && !onZ) continue;
        const corner = onX && onZ;
        let blk = corner ? B.LOG : wallBlock;
        // Glowing cottage windows on mid-level walls
        if (!corner && y === Y0 + 2) {
          if (onZ && (x === x0 + 2 || x === x1 - 2)) blk = B.WINDOW;
          if (onX && (z === z0 + 2 || z === z1 - 2)) blk = B.WINDOW;
        }
        if (h >= 5 && !corner && y === Y0 + 4 && onZ && (x === cx - 1 || x === cx + 1)) blk = B.WINDOW;
        setB(x, y, z, blk);
      }
    }
    // Doorway & porch sun lanterns
    const dx = doorSide === 'E' ? x1 : doorSide === 'W' ? x0 : cx;
    const dz = doorSide === 'S' ? z1 : doorSide === 'N' ? z0 : cz;
    setB(dx, Y0 + 1, dz, B.DARK_WOOD); setB(dx, Y0 + 2, dz, B.DARK_WOOD);
    if (porchLantern) {
      const ox = doorSide === 'E' ? 1 : doorSide === 'W' ? -1 : 0;
      const oz = doorSide === 'S' ? 1 : doorSide === 'N' ? -1 : 0;
      const px1 = dx + ox + (oz ? -2 : 0), pz1 = dz + oz + (ox ? -2 : 0);
      const px2 = dx + ox + (oz ? 2 : 0),  pz2 = dz + oz + (ox ? 2 : 0);
      setB(px1, Y0 + 1, pz1, B.DARK_WOOD); setB(px1, Y0 + 2, pz1, B.LANTERN);
      setB(px2, Y0 + 1, pz2, B.DARK_WOOD); setB(px2, Y0 + 2, pz2, B.LANTERN);
    }
    // Pitched stepped gable roof with crisp overhanging eaves (NO turret-like disconnected ridge blocks!)
    const roofSteps = Math.ceil(d / 2) + 1;
    for (let s = 0; s < roofSteps; s++) {
      const ry = Y0 + h + 1 + s;
      const rzA = z0 - 1 + s, rzB = z1 + 1 - s;
      if (rzA > rzB) break;
      for (let x = x0 - 1; x <= x1 + 1; x++) {
        setB(x, ry, rzA, roofBlock);
        setB(x, ry, rzB, roofBlock);
        // Fill gable end walls cleanly
        if (x === x0 || x === x1) {
          for (let gz = rzA + 1; gz < rzB; gz++) {
            setB(x, ry, gz, (s === 1 && gz === cz) ? B.WINDOW : wallBlock);
          }
        }
      }
    }
    // Brick Chimney + rising smoke emitter!
    if (chimney) {
      const chx = x1 - 1, chz = z0 + 1;
      const topY = Y0 + h + roofSteps + 2;
      for (let y = Y0 + h; y <= topY; y++) setB(chx, y, chz, B.BRICK);
      smokePuffs.push({ x: chx + 0.5, y: topY + 1.2, z: chz + 0.5 });
    }
    // Cozy front garden fence strictly placed ONLY on solid ground tiles (never overhanging the river!)
    if (fence) {
      for (let x = x0; x <= x1; x++) {
        if (Math.abs(x - cx) <= 1) continue;
        const fz = z1 + 2;
        if (getB(x, Y0, fz) !== B.AIR && Math.abs(fz - riverCenterZ(x)) > 4.6) {
          setB(x, Y0 + 1, fz, B.PLANKS);
        }
      }
    }
  }

  // Lot 1 (West Front Meadow — Wildvale Hero Cottage!): Cozy Red-Roof Cottage facing South meadow
  buildCottage({ cx: -15, cz: 1, w: 9, d: 7, h: 4, roofBlock: B.ROOF_RED, wallBlock: B.PLANKS, doorSide: 'S', chimney: true, fence: true });
  // Lot 2 (North-West): Two-Story Nordic Half-Timber Alpine Inn
  buildCottage({ cx: -15, cz: -13, w: 11, d: 8, h: 6, roofBlock: B.ROOF_BLUE, wallBlock: B.PLASTER, doorSide: 'S', chimney: true });
  // Lot 3 (South-East Meadow — Moved cleanly south so Plaza OLED Screen is 100% UNOBSTRUCTED in default overview!)
  buildCottage({ cx: 16, cz: 11, w: 9, d: 7, h: 4, roofBlock: B.ROOF_RED, wallBlock: B.PLASTER, doorSide: 'W', chimney: true });
  // Lot 4 (North-East Bell Watchtower beside the Plaza, clearly visible beside the Giant Tree!)
  {
    const tx = -6, tz = -18;
    for (let x = tx - 2; x <= tx + 2; x++) for (let z = tz - 2; z <= tz + 2; z++) {
      for (let y = Y0; y <= Y0 + 11; y++) {
        const wall = x === tx - 2 || x === tx + 2 || z === tz - 2 || z === tz + 2;
        if (!wall && y > Y0) continue;
        let b = B.STONE_BRICK;
        if (y === Y0 + 9 && (x === tx || z === tz)) b = B.WINDOW;
        if (y === Y0 + 5 && (x === tx || z === tz)) b = B.WINDOW;
        setB(x, y, z, b);
      }
      markRes(x, z, 2);
    }
    for (let s = 0; s < 4; s++) {
      for (let x = tx - 3 + s; x <= tx + 3 - s; x++) for (let z = tz - 3 + s; z <= tz + 3 - s; z++) {
        setB(x, Y0 + 12 + s, z, B.ROOF_BLUE);
      }
    }
    setB(tx, Y0 + 16, tz, B.LANTERN);
  }
  // Lot 5 (South Meadow Blue-Roof Cottage cleanly beside the bridge!)
  buildCottage({ cx: 8, cz: 19, w: 8, d: 6, h: 4, roofBlock: B.ROOF_BLUE, wallBlock: B.PLANKS, doorSide: 'W', chimney: true });

  // ==================== HERO #1: LUSH CONTINUOUS 25-BLOCK VOXEL CHRISTMAS TREE + 15 CLICKABLE HARDWARE LEDs! ====================
  const TX = 0, TZ = -4;
  for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) {
    if (Math.abs(dx) + Math.abs(dz) <= 6) {
      setB(TX + dx, Y0 + 1, TZ + dz, B.STONE_BRICK);
      if (Math.abs(dx) + Math.abs(dz) <= 4) setB(TX + dx, Y0 + 2, TZ + dz, B.SNOW_PURE);
    }
  }
  for (let y = Y0 + 2; y <= Y0 + 23; y++) setB(TX, y, TZ, B.LOG);
  // Continuous lush conical boughs with ZERO exposed trunk gaps!
  const layers = [
    [Y0 + 3, 5], [Y0 + 4, 5], [Y0 + 5, 5], [Y0 + 6, 4], [Y0 + 7, 4],
    [Y0 + 8, 4], [Y0 + 9, 4], [Y0 + 10, 3], [Y0 + 11, 3], [Y0 + 12, 3],
    [Y0 + 13, 3], [Y0 + 14, 2], [Y0 + 15, 2], [Y0 + 16, 2], [Y0 + 17, 2],
    [Y0 + 18, 2], [Y0 + 19, 1], [Y0 + 20, 1], [Y0 + 21, 1], [Y0 + 22, 1], [Y0 + 23, 0]
  ];
  for (const [ly, rad] of layers) {
    for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++) {
      if (dx === 0 && dz === 0 && ly < Y0 + 23) continue;
      const md = Math.abs(dx) + Math.abs(dz);
      if (md <= rad + Math.floor(rad * 0.52)) {
        const isEdge = md >= rad + Math.floor(rad * 0.3);
        setB(TX + dx, ly, TZ + dz, isEdge && (dx + dz + ly) % 2 === 0 ? B.PINE_SNOW : B.PINE);
      }
    }
  }
  // Colorful Voxel Gift Boxes around the plinth!
  [[-3, 2, B.GIFT_RED], [3, 2, B.GIFT_GREEN], [-2, -3, B.GIFT_GREEN], [2, -3, B.GIFT_RED], [0, 3, B.GIFT_RED]].forEach(([gx, gz, gb]) => {
    setB(TX + gx, Y0 + 2, TZ + gz, gb);
  });

  // 15 LARGE, CLEARLY VISIBLE, CLICKABLE HARDWARE-SYNCED VOXEL JEWEL LEDs (1+2+3+4+5 Tiers!)
  const ledTiers = [
    [1, Y0 + 22.8, 1.5], [2, Y0 + 18.8, 2.5], [3, Y0 + 14.8, 3.6], [4, Y0 + 10.6, 4.7], [5, Y0 + 6.4, 5.7]
  ];
  let ledIdx = 0;
  const ledGeo = new THREE.BoxGeometry(0.76, 0.76, 0.76);
  ledTiers.forEach(([cnt, ly, lrad]) => {
    for (let k = 0; k < cnt; k++) {
      const ang = cnt === 1 ? 0 : (-Math.PI * 0.40 + (k / (cnt - 1)) * Math.PI * 0.80);
      const mat = new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xffd166, emissiveIntensity: 1.5, roughness: 0.25 });
      const orb = new THREE.Mesh(ledGeo, mat);
      orb.position.set(TX + 0.5 + Math.sin(ang) * lrad, ly, TZ + 0.5 + Math.cos(ang) * lrad);
      orb.userData = { kind: 'treeLed', ledIndex: ledIdx };
      group.add(orb);
      clickables.push(orb);
      ledMeshes.push(orb);
      const halo = createHaloSprite(0xffd166, 2.3, 0.45);
      halo.position.copy(orb.position);
      group.add(halo);
      ledHalos.push(halo);
      ledIdx++;
    }
  });
  // Clickable Voxel Bethlehem Star Topper
  const starGroup = new THREE.Group();
  starGroup.position.set(TX + 0.5, Y0 + 26.2, TZ + 0.5);
  const starMat = new THREE.MeshStandardMaterial({ color: 0xffe888, emissive: 0xffd455, emissiveIntensity: 1.8, roughness: 0.2 });
  const starCore = new THREE.Mesh(new THREE.OctahedronGeometry(1.35, 0), starMat);
  starCore.userData = { kind: 'treeStar' };
  starGroup.add(starCore);
  starGroup.add(createHaloSprite(0xffe07d, 5.2, 0.55));
  const treeLight = new THREE.PointLight(0xffcb6e, 24, 34, 1.45);
  treeLight.position.set(TX + 0.5, Y0 + 13, TZ + 0.5);
  group.add(starGroup, treeLight);
  clickables.push(starCore);

  // ==================== HERO #2: VOXEL CLOCKTOWER & PLAZA OLED MEDIA PAVILION (100% UNOBSTRUCTED!) ====================
  const OX_P = 14, OZ_P = -7;
  for (let x = OX_P - 4; x <= OX_P + 4; x++) for (let z = OZ_P - 2; z <= OZ_P + 2; z++) {
    for (let y = Y0; y <= Y0 + 3; y++) setB(x, y, z, y === Y0 ? B.STONE_BRICK : (x === OX_P - 4 || x === OX_P + 4 ? B.LOG : B.STONE_BRICK));
    markRes(x, z, 2);
  }
  const oledGroup = new THREE.Group();
  oledGroup.position.set(OX_P + 0.5, Y0 + 4.0, OZ_P + 0.5);
  oledGroup.rotation.y = -0.34;
  {
    const frameM = new THREE.MeshStandardMaterial({ color: 0x1a2232, roughness: 0.42, metalness: 0.5 });
    const goldM  = new THREE.MeshStandardMaterial({ color: 0xe6be68, roughness: 0.26, metalness: 0.85 });
    const housing = new THREE.Mesh(new THREE.BoxGeometry(10.6, 5.4, 0.9), frameM);
    housing.position.y = 2.7; housing.castShadow = true; housing.receiveShadow = true; oledGroup.add(housing);
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(10.9, 5.7, 0.45), goldM);
    bezel.position.set(0, 2.7, 0.16); oledGroup.add(bezel);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(10.0, 5.0), engine.oled.mat);
    scr.position.set(0, 2.7, 0.47);
    scr.userData = { kind: 'oledScreen' };
    oledGroup.add(scr);
    clickables.push(scr);
    // Voxel decorative timber canopy cap on top of screen
    const cap = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.55, 1.5), new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.78 }));
    cap.position.set(0, 5.65, 0); cap.castShadow = true; oledGroup.add(cap);
    const capSnow = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.28, 1.3), new THREE.MeshStandardMaterial({ color: 0xf0f6ff, roughness: 0.8 }));
    capSnow.position.set(0, 6.02, 0); oledGroup.add(capSnow);
  }
  const oledBounceLight = new THREE.PointLight(0x38bdf8, 14, 18, 1.5);
  oledBounceLight.position.set(0, 2.8, 3.2); oledGroup.add(oledBounceLight);
  group.add(oledGroup);

  // ==================== SCATTERED VOXEL PINE & CHERRY BLOSSOM TREES (ONLY ON CLEAR NON-RESERVED TILES!) ====================
  function placeVoxelTree(tx, tz, isSakura) {
    if (isRes(tx, tz)) return;
    // Double check neighborhood clearance so branches never clip houses or tracks
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) if (isRes(tx + dx, tz + dz)) return;
    const h = surfaceY[(tz + OZ) * SX + (tx + OX)];
    if (h < 5) return;
    const th = isSakura ? 4 + Math.floor(rng() * 2) : 5 + Math.floor(rng() * 4);
    for (let y = 1; y <= th; y++) setB(tx, h + y, tz, B.LOG);
    if (isSakura) {
      for (let dy = 0; dy <= 3; dy++) {
        const r = dy === 3 ? 1 : 2;
        for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
          if (Math.abs(dx) === r && Math.abs(dz) === r && rng() > 0.4) continue;
          setB(tx + dx, h + th - 1 + dy, tz + dz, B.SAKURA);
        }
      }
    } else {
      for (let dy = 0; dy <= 4; dy++) {
        const r = dy === 4 ? 0 : dy >= 2 ? 1 : 2;
        for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
          if (Math.abs(dx) + Math.abs(dz) > r + 1) continue;
          setB(tx + dx, h + th - 2 + dy, tz + dz, dy >= 2 && rng() > 0.35 ? B.PINE_SNOW : B.PINE);
        }
      }
    }
    markRes(tx, tz, 3);
  }
  // Iconic Wildvale Riverside Pink Cherry Blossom Trees + Surrounding Snowy Pine Forest!
  [[-22, 17, true], [-8, 22, true], [18, 2, true], [-22, -6, true], [23, -6, true]].forEach(([x, z, s]) => placeVoxelTree(x, z, s));
  for (let i = 0; i < 145; i++) {
    const tx = Math.floor((rng() - 0.5) * 98), tz = Math.floor((rng() - 0.5) * 98);
    placeVoxelTree(tx, tz, rng() > 0.82);
  }

  // ==================== BUILD FACE-CULLED AO VOXEL CHUNK MESH (TRUE 4-CORNER SMOOTH AO!) ====================
  const atlasTex = buildVoxelAtlas();
  const FACE_DIRS = [
    { d: [0, 1, 0],  n: [0, 1, 0],  shade: 1.00, v: [[0,1,1],[1,1,1],[1,1,0],[0,1,0]], u: [1,0,0], w: [0,0,-1] }, // +Y
    { d: [0, -1, 0], n: [0, -1, 0], shade: 0.56, v: [[0,0,0],[1,0,0],[1,0,1],[0,0,1]], u: [1,0,0], w: [0,0,1]  }, // -Y
    { d: [1, 0, 0],  n: [1, 0, 0],  shade: 0.86, v: [[1,0,1],[1,0,0],[1,1,0],[1,1,1]], u: [0,0,-1], w: [0,1,0] }, // +X
    { d: [-1, 0, 0], n: [-1, 0, 0], shade: 0.80, v: [[0,0,0],[0,0,1],[0,1,1],[0,1,0]], u: [0,0,1],  w: [0,1,0] }, // -X
    { d: [0, 0, 1],  n: [0, 0, 1],  shade: 0.90, v: [[0,0,1],[1,0,1],[1,1,1],[0,1,1]], u: [1,0,0],  w: [0,1,0] }, // +Z
    { d: [0, 0, -1], n: [0, 0, -1], shade: 0.74, v: [[1,0,0],[0,0,0],[0,1,0],[1,1,0]], u: [-1,0,0], w: [0,1,0] }, // -Z
  ];
  const AO_CURVE = [0.46, 0.68, 0.84, 1.00];
  const UV_QUAD = [[0, 0], [1, 0], [1, 1], [0, 1]];

  function buildChunkGeo(filterEmissive) {
    const pos = [], nor = [], uvs = [], col = [], idx = [];
    const eps = 0.0015;
    let vCnt = 0;
    for (let y = 0; y < SY; y++) {
      for (let z = -OZ; z < SZ - OZ; z++) {
        for (let x = -OX; x < SX - OX; x++) {
          const id = getB(x, y, z);
          if (!id || isEmissiveBlock(id) !== filterEmissive) continue;
          for (let f = 0; f < 6; f++) {
            const fd = FACE_DIRS[f];
            const nx = x + fd.d[0], ny = y + fd.d[1], nz = z + fd.d[2];
            if (getB(nx, ny, nz) !== 0) continue; // Culled hidden interior face!

            const tile = blockTile(id, f);
            const u0 = (tile % ATLAS_COLS) / ATLAS_COLS + eps;
            const u1 = ((tile % ATLAS_COLS) + 1) / ATLAS_COLS - eps;
            const vTop = 1 - Math.floor(tile / ATLAS_COLS) / ATLAS_ROWS - eps;
            const vBot = 1 - (Math.floor(tile / ATLAS_COLS) + 1) / ATLAS_ROWS + eps;

            const aos = [];
            for (let k = 0; k < 4; k++) {
              const cv = fd.v[k];
              pos.push(x + cv[0], y + cv[1], z + cv[2]);
              nor.push(fd.n[0], fd.n[1], fd.n[2]);
              const [qu, qv] = UV_QUAD[k];
              uvs.push(qu ? u1 : u0, qv ? vTop : vBot);

              // True 4-corner smooth voxel AO!
              let shade = 1.0;
              if (!filterEmissive) {
                const su = qu ? 1 : -1, sw = qv ? 1 : -1;
                const s1 = getB(nx + fd.u[0] * su, ny + fd.u[1] * su, nz + fd.u[2] * su) ? 1 : 0;
                const s2 = getB(nx + fd.w[0] * sw, ny + fd.w[1] * sw, nz + fd.w[2] * sw) ? 1 : 0;
                const cr = (s1 && s2) ? 1 : (getB(nx + fd.u[0] * su + fd.w[0] * sw, ny + fd.u[1] * su + fd.w[1] * sw, nz + fd.u[2] * su + fd.w[2] * sw) ? 1 : 0);
                const aoLv = 3 - (s1 + s2 + cr);
                shade = fd.shade * AO_CURVE[aoLv];
                aos.push(aoLv);
              } else {
                aos.push(3);
              }
              col.push(shade, shade, shade);
            }
            // Flip diagonal according to AO values to prevent interpolation artifacts
            if (aos[0] + aos[2] > aos[1] + aos[3]) {
              idx.push(vCnt, vCnt + 1, vCnt + 2, vCnt, vCnt + 2, vCnt + 3);
            } else {
              idx.push(vCnt + 1, vCnt + 2, vCnt + 3, vCnt + 1, vCnt + 3, vCnt);
            }
            vCnt += 4;
          }
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    return geo;
  }

  const solidMesh = new THREE.Mesh(
    buildChunkGeo(false),
    new THREE.MeshStandardMaterial({ map: atlasTex, vertexColors: true, roughness: 0.84, metalness: 0.04 })
  );
  solidMesh.castShadow = true; solidMesh.receiveShadow = true;
  group.add(solidMesh);

  const emissiveMesh = new THREE.Mesh(
    buildChunkGeo(true),
    new THREE.MeshStandardMaterial({ map: atlasTex, emissiveMap: atlasTex, emissive: new THREE.Color(0xffdfa0), emissiveIntensity: 1.35, roughness: 0.35 })
  );
  group.add(emissiveMesh);

  // ==================== SKY-BLUE SHIMMERING RIVER WATER (WILDVALE CRISP WATER!) ====================
  const waterUniforms = { uTime: { value: 0 }, uDeep: { value: new THREE.Color(0x1f82c4) }, uLight: { value: new THREE.Color(0x52bef5) } };
  const waterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(SX, SZ, 1, 1),
    new THREE.ShaderMaterial({
      transparent: true, uniforms: waterUniforms,
      vertexShader: 'varying vec3 vWP; void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vWP = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }',
      fragmentShader: `uniform float uTime; uniform vec3 uDeep, uLight; varying vec3 vWP;
        void main(){
          vec2 p = floor(vWP.xz * 4.0) / 4.0;
          float w = sin(p.x * 1.4 - uTime * 2.2) * cos(p.y * 1.1 + uTime * 1.5);
          float spec = step(0.68, sin((p.x + p.y) * 1.8 - uTime * 2.6));
          vec3 col = mix(uDeep, uLight, 0.45 + 0.35 * w) + vec3(0.24, 0.28, 0.32) * spec;
          gl_FragColor = vec4(col, 0.82);
        }`
    })
  );
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = 4.65;
  group.add(waterMesh);

  // ==================== FLOWERS, GRASS TUFTS & BLOCKY CLOUDS ====================
  const flowerColors = [0xff5268, 0xffe04d, 0xffffff, 0xff85c0];
  const tuftGeo = new THREE.BoxGeometry(0.22, 0.42, 0.22);
  for (let i = 0; i < 65; i++) {
    const fx = Math.floor((rng() - 0.5) * 44), fz = Math.floor(4 + rng() * 22);
    if (isRes(fx, fz)) continue;
    const fy = surfaceY[(fz + OZ) * SX + (fx + OX)];
    if (fy < 5 || getB(fx, fy, fz) !== B.GRASS) continue;
    const fl = new THREE.Mesh(tuftGeo, new THREE.MeshStandardMaterial({ color: flowerColors[i % flowerColors.length], roughness: 0.7 }));
    fl.position.set(fx + 0.5, fy + 1.2, fz + 0.5);
    group.add(fl);
  }
  const cloudGroup = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, transparent: true, opacity: 0.88 });
  for (let i = 0; i < 12; i++) {
    const cl = new THREE.Mesh(new THREE.BoxGeometry(7 + rng() * 10, 1.4, 5 + rng() * 6), cloudMat);
    cl.position.set((rng() - 0.5) * 110, 35 + rng() * 6, (rng() - 0.5) * 110);
    cl.userData = { spd: 0.4 + rng() * 0.4 };
    cloudGroup.add(cl);
  }
  group.add(cloudGroup);

  // ==================== VOXEL TRAM TRACK RAILS & ANIMATED 2-CAR VOXEL TRAM! ====================
  {
    const railM = new THREE.MeshStandardMaterial({ color: 0xc8d5e6, metalness: 0.85, roughness: 0.28 });
    const tieM = new THREE.MeshStandardMaterial({ color: 0x4d3220, roughness: 0.85 });
    const up = new THREE.Vector3(0, 1, 0), tV = new THREE.Vector3(), sV = new THREE.Vector3();
    const rL = [], rR = [];
    const N = 160;
    const tieInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.75, 0.12, 0.28), tieM, N);
    const qR = new THREE.Quaternion(), s1 = new THREE.Vector3(1, 1, 1), m = new THREE.Matrix4();
    for (let i = 0; i < N; i++) {
      const u = i / N, p = tramCurve.getPointAt(u);
      tramCurve.getTangentAt(u, tV).normalize(); sV.crossVectors(up, tV).normalize();
      qR.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tV);
      m.compose(new THREE.Vector3(p.x, Y0 + 1.05, p.z), qR, s1); tieInst.setMatrixAt(i, m);
      rL.push(new THREE.Vector3(p.x + sV.x * 0.55, Y0 + 1.14, p.z + sV.z * 0.55));
      rR.push(new THREE.Vector3(p.x - sV.x * 0.55, Y0 + 1.14, p.z - sV.z * 0.55));
    }
    tieInst.instanceMatrix.needsUpdate = true;
    group.add(tieInst);
    group.add(
      new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rL, true), 180, 0.06, 5, true), railM),
      new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rR, true), 180, 0.06, 5, true), railM)
    );
  }
  function makeVoxelTram(isLead) {
    const g = new THREE.Group();
    const red = new THREE.MeshStandardMaterial({ color: 0xb83630, roughness: 0.45 });
    const crm = new THREE.MeshStandardMaterial({ color: 0xf4ead2, roughness: 0.5 });
    const gld = new THREE.MeshStandardMaterial({ color: 0xe6be68, metalness: 0.8, roughness: 0.25 });
    const win = new THREE.MeshStandardMaterial({ color: 0xffe49c, emissive: 0xffce66, emissiveIntensity: 1.4 });
    const low = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.0, 4.6), red); low.position.y = 0.7; low.castShadow = true; g.add(low);
    const belt = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.14, 4.66), gld); belt.position.y = 1.22; g.add(belt);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.86, 1.05, 4.5), crm); top.position.y = 1.78; top.castShadow = true; g.add(top);
    for (const wz of [-1.4, 0, 1.4]) {
      const wm = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.62, 0.85), win); wm.position.set(0, 1.8, wz); g.add(wm);
    }
    const rf = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.28, 4.7), new THREE.MeshStandardMaterial({ color: 0xeaf3ff, roughness: 0.7 })); rf.position.y = 2.42; g.add(rf);
    if (isLead) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.15), win); hl.position.set(0, 0.9, 2.34); g.add(hl);
      const pl = new THREE.PointLight(0xffd27d, 10, 12, 1.6); pl.position.set(0, 1.5, 2.4); g.add(pl);
    }
    group.add(g); return g;
  }
  const tram1 = makeVoxelTram(true), tram2 = makeVoxelTram(false);
  let tramU = 0.12;

  // ==================== LIVING VOXEL WILDLIFE (SHEEP, SWIMMING DUCKS, RED FOX!) ====================
  function makeSheep(sx, sz) {
    const g = new THREE.Group();
    const wool = new THREE.MeshStandardMaterial({ color: 0xf6f6f2, roughness: 0.92 });
    const face = new THREE.MeshStandardMaterial({ color: 0xd9bfa3, roughness: 0.8 });
    const hoof = new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.85 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.78, 1.32), wool); body.position.y = 0.82; body.castShadow = true; g.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.62), face); head.position.set(0, 0.98, 0.82); head.castShadow = true; g.add(head);
    const topWool = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.24, 0.45), wool); topWool.position.set(0, 1.24, 0.74); g.add(topWool);
    for (const lx of [-0.28, 0.28]) for (const lz of [-0.42, 0.42]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.48, 0.22), hoof); leg.position.set(lx, 0.24, lz); g.add(leg);
    }
    g.position.set(sx, Y0 + 1.0, sz); group.add(g);
    animActors.push({ kind: 'sheep', mesh: g, cx: sx, cz: sz, ang: rng() * 6.28, spd: 0.32 + rng() * 0.2, rad: 1.2 + rng() * 0.8 });
  }
  // Grazing cleanly on the flat South-West & South-East green meadow (100% away from steep riverbanks!)
  [[-15, 20], [-10, 21], [-18, 17], [7, 8], [10, 7]].forEach(([x, z]) => makeSheep(x, z));

  function makeDuck(dx) {
    const g = new THREE.Group();
    const bodyM = new THREE.MeshStandardMaterial({ color: 0xfff8dc, roughness: 0.75 });
    const beakM = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.32, 0.64), bodyM); body.position.y = 0.16; g.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), bodyM); head.position.set(0, 0.42, 0.26); g.add(head);
    const beak = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.10, 0.18), beakM); beak.position.set(0, 0.38, 0.48); g.add(beak);
    group.add(g);
    animActors.push({ kind: 'duck', mesh: g, x: dx, phase: rng() * 6.28, spd: 0.8 + rng() * 0.4 });
  }
  [-24, -14, -4, 6, 16].forEach(makeDuck);

  // Blocky Red Fox trotting around the Christmas Tree square
  const foxGroup = new THREE.Group();
  {
    const fur = new THREE.MeshStandardMaterial({ color: 0xd96326, roughness: 0.8 });
    const wht = new THREE.MeshStandardMaterial({ color: 0xf8f4ec, roughness: 0.85 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.48, 1.05), fur); b.position.y = 0.55; b.castShadow = true; foxGroup.add(b);
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.44, 0.54), fur); h.position.set(0, 0.68, 0.72); foxGroup.add(h);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.75), fur); tail.position.set(0, 0.56, -0.78); foxGroup.add(tail);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 0.25), wht); tip.position.set(0, 0.56, -1.16); foxGroup.add(tip);
    group.add(foxGroup);
  }

  // ==================== 8 CLICKABLE VOXEL MAGIC STREETLAMPS (4 DISTINCT EFFECTS!) ====================
  const lampCoords = [
    [-7, 3, 0, 0xffbd52], [7, 3, 1, 0x52e5ff], [-8, -10, 2, 0xff78c8], [8, -10, 3, 0xb666ff],
    [-19, -2, 1, 0x52e5ff], [19, -2, 2, 0xff78c8], [-3, 9, 0, 0xffbd52], [4, 9, 3, 0xb666ff],
  ];
  const postM = new THREE.MeshStandardMaterial({ color: 0x3b2c22, roughness: 0.82 });
  lampCoords.forEach(([lx, lz, type, col], i) => {
    const lg = new THREE.Group();
    lg.position.set(lx + 0.5, Y0 + 1.0, lz + 0.5);
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.6, 0.28), postM); pole.position.y = 1.8; pole.castShadow = true; lg.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.24, 0.28), postM); arm.position.set(0.35, 3.48, 0); lg.add(arm);
    const orbM = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.6, roughness: 0.2 });
    const orb = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.56), orbM); orb.position.set(0.68, 3.05, 0);
    orb.userData = { kind: 'lamp', lampIdx: i };
    lg.add(orb);
    const halo = createHaloSprite(col, 2.0, 0.42); halo.position.copy(orb.position); lg.add(halo);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(1.5, 4.0, 1.5), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 2.0; hit.userData = { kind: 'lamp', lampIdx: i }; lg.add(hit);
    const pl = new THREE.PointLight(col, 9, 13, 1.6); pl.position.copy(orb.position); lg.add(pl);
    group.add(lg);
    clickables.push(hit, orb);
    lamps.push({ x: lx + 0.5, y: Y0 + 1.0, z: lz + 0.5, type, col, orb, halo, pl, boost: 0, baseInt: 9, baseHalo: 2.0 });
  });

  // Rising voxel chimney smoke particles
  const smokeMeshes = [];
  const smokeMat = new THREE.MeshStandardMaterial({ color: 0xeff5fc, transparent: true, opacity: 0.65, roughness: 1.0 });
  const smokeGeo = new THREE.BoxGeometry(0.55, 0.55, 0.55);
  smokePuffs.forEach(sp => {
    for (let k = 0; k < 4; k++) {
      const m = new THREE.Mesh(smokeGeo, smokeMat);
      m.userData = { ox: sp.x, oy: sp.y, oz: sp.z, phase: k * 0.25 };
      group.add(m); smokeMeshes.push(m);
    }
  });

  // Interactive User-Placed Sun Lanterns (Click ground to place glowing voxel lanterns like Wildvale!)
  const placedLanterns = [];
  const lanternMat = new THREE.MeshStandardMaterial({ map: atlasTex, emissiveMap: atlasTex, emissive: new THREE.Color(0xffe08a), emissiveIntensity: 1.5, roughness: 0.35 });
  const lanternBoxGeo = new THREE.BoxGeometry(0.98, 0.98, 0.98);
  // Map UVs of lanternBoxGeo to T.LANTERN tile
  {
    const uvAttr = lanternBoxGeo.attributes.uv;
    const u0 = (T.LANTERN % ATLAS_COLS) / ATLAS_COLS + 0.002, u1 = ((T.LANTERN % ATLAS_COLS) + 1) / ATLAS_COLS - 0.002;
    const v1 = 1 - Math.floor(T.LANTERN / ATLAS_COLS) / ATLAS_ROWS - 0.002, v0 = 1 - (Math.floor(T.LANTERN / ATLAS_COLS) + 1) / ATLAS_ROWS + 0.002;
    for (let i = 0; i < uvAttr.count; i++) {
      uvAttr.setXY(i, uvAttr.getX(i) > 0.5 ? u1 : u0, uvAttr.getY(i) > 0.5 ? v1 : v0);
    }
  }

  const tmpP = new THREE.Vector3(), tmpT = new THREE.Vector3(), tmpP2 = new THREE.Vector3(), tmpT2 = new THREE.Vector3();
  let foxAng = 0;

  return {
    group,
    clickables,
    lamps,
    ledMeshes,
    ledHalos,
    oledBounceLight,
    defaultEffect: 0, // Crisp sunlit snowy valley (Wildvale vibrancy!) — switches smoothly to Aurora Night / Sunset!
    shadowBounds: 48,
    minDist: 10,
    maxDist: 88,
    views: [
      { name: '全镇俯瞰', theta: 0.38, phi: 0.33, dist: 65, tx: 0, ty: 13.8, tz: -1 },
      { name: '主树特写', theta: 0.14, phi: 0.16, dist: 42, tx: 0.5, ty: 17.8, tz: -3.5 },
      { name: '广场巨幕', theta: -0.34, phi: 0.12, dist: 16.5, tx: 14.5, ty: 12.6, tz: -6.5 },
      { name: '河畔木屋', theta: -0.45, phi: 0.22, dist: 24, tx: -12, ty: 9.5, tz: 4 },
      { name: '追体素电车', theta: 0.5, phi: 0.25, dist: 15, tx: 0, ty: 9, tz: 0, chaseFn: () => {
        tramCurve.getPointAt(tramU, tmpP); tramCurve.getTangentAt(tramU, tmpT);
        return { x: tmpP.x, y: tmpP.y + 1.8, z: tmpP.z, theta: Math.atan2(-tmpT.x, -tmpT.z) + 0.45 };
      }},
      { name: '第一人称漫游', fpStart: new THREE.Vector3(-4, Y0 + 2.85, 11), fpYaw: -0.15 },
    ],
    customAction: {
      label: () => engine.state.fpMode ? '🔭 返回上帝视角' : '🚶 第一人称漫游',
      isActive: () => engine.state.fpMode,
      onClick: () => {
        if (engine.state.fpMode) engine.exitFirstPerson();
        else engine.enterFirstPerson(new THREE.Vector3(-4, Y0 + 2.85, 11), -0.15);
      },
    },
    sampleGroundY(wx, wz) {
      const gx = clamp(Math.floor(wx), -OX, SX - OX - 1), gz = clamp(Math.floor(wz), -OZ, SZ - OZ - 1);
      return Math.max(5.5, surfaceY[(gz + OZ) * SX + (gx + OX)] + 1.0);
    },
    onWorldClick(ray) {
      const hits = ray.intersectObject(solidMesh, false);
      if (!hits.length) return;
      const h = hits[0];
      if (!h.face || h.face.normal.y < 0.7) return;
      const bx = Math.floor(h.point.x + h.face.normal.x * 0.2);
      const by = Math.floor(h.point.y + h.face.normal.y * 0.2);
      const bz = Math.floor(h.point.z + h.face.normal.z * 0.2);
      if (placedLanterns.length >= 12) {
        const old = placedLanterns.shift(); group.remove(old);
      }
      const lg = new THREE.Group();
      lg.position.set(bx + 0.5, by + 0.5, bz + 0.5);
      const m = new THREE.Mesh(lanternBoxGeo, lanternMat); m.castShadow = true; lg.add(m);
      lg.add(createHaloSprite(0xffd468, 2.2, 0.45));
      lg.add(new THREE.PointLight(0xffcb62, 10, 11, 1.6));
      group.add(lg); placedLanterns.push(lg);
      engine.playChime(659.25, 0.35);
      engine.onToast('🏮 放置了一盏体素太阳灯！');
    },
    update(dt, t, ef) {
      waterUniforms.uTime.value = t;
      waterUniforms.uDeep.value.set(ef.day ? 0x1d82c6 : 0x0d365c);
      waterUniforms.uLight.value.set(ef.day ? 0x58c2f8 : 0x1e6699);

      starCore.rotation.y = t * 0.9;
      // Moving voxel tram
      tramU = (tramU + dt * (engine.state.playing ? 0.032 : 0.022)) % 1;
      tramCurve.getPointAt(tramU, tmpP); tramCurve.getTangentAt(tramU, tmpT).normalize();
      tram1.position.set(tmpP.x, Y0 + 1.15, tmpP.z);
      tram1.lookAt(tmpP.x + tmpT.x, Y0 + 1.15, tmpP.z + tmpT.z);
      const u2 = (tramU - 0.028 + 1) % 1;
      tramCurve.getPointAt(u2, tmpP2); tramCurve.getTangentAt(u2, tmpT2).normalize();
      tram2.position.set(tmpP2.x, Y0 + 1.15, tmpP2.z);
      tram2.lookAt(tmpP2.x + tmpT2.x, Y0 + 1.15, tmpP2.z + tmpT2.z);

      // Wildlife animation (pure horizontal yaw — sheep stay 100% upright!)
      for (const a of animActors) {
        if (a.kind === 'sheep') {
          a.ang += dt * a.spd;
          const nx = a.cx + Math.cos(a.ang) * a.rad, nz = a.cz + Math.sin(a.ang * 0.8) * a.rad;
          const hopY = Y0 + 1.0 + Math.abs(Math.sin(t * 4.5 + a.ang)) * 0.12;
          const dx = nx - a.mesh.position.x, dz = nz - a.mesh.position.z;
          if (Math.hypot(dx, dz) > 0.0005) a.mesh.rotation.y = Math.atan2(dx, dz);
          a.mesh.position.set(nx, hopY, nz);
        } else if (a.kind === 'duck') {
          a.x += dt * a.spd; if (a.x > 34) a.x = -34;
          const rz = riverCenterZ(a.x) + Math.sin(t * 1.4 + a.phase) * 0.9;
          const rzNext = riverCenterZ(a.x + 0.5) + Math.sin(t * 1.4 + a.phase) * 0.9;
          a.mesh.position.set(a.x, 4.62 + Math.sin(t * 3 + a.phase) * 0.05, rz);
          a.mesh.lookAt(a.x + 0.5, 4.62, rzNext);
        }
      }
      foxAng += dt * (engine.state.playing ? 0.72 : 0.34);
      const fx = TX + 0.5 + Math.cos(foxAng) * 6.5, fz = TZ + 0.5 + Math.sin(foxAng) * 6.5;
      foxGroup.position.set(fx, Y0 + 1.0 + Math.abs(Math.sin(t * 6)) * 0.12, fz);
      foxGroup.rotation.y = -foxAng;

      // Drifting clouds & chimney smoke
      cloudGroup.children.forEach(cl => { cl.position.x += cl.userData.spd * dt; if (cl.position.x > 60) cl.position.x = -60; });
      smokeMeshes.forEach(s => {
        const p = (t * 0.28 + s.userData.phase) % 1;
        s.position.set(s.userData.ox + Math.sin(p * 4) * 0.5, s.userData.oy + p * 4.2, s.userData.oz + p * 0.6);
        s.scale.setScalar(0.5 + p * 1.1);
      });
    },
  };
}
