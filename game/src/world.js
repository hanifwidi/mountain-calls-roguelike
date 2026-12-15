// World generation: nine connected regions, one quest, one true clue, gating gear.
import { makeRng, key } from './random.js';

export const W = 46;
export const H = 23;

export const REGION_NAMES = [
  'Trailhead Pines', 'Goat Steps', 'Frozen Tarn',
  'Lantern Hollow', 'Howling Saddle', 'Chasm Bridge',
  'Shrine of Bells', 'Avalanche Field', 'Summit Gate',
];

export const QUESTS = [
  {
    id: 'relic', verb: 'Recover the Sun Relic (*)',
    clue: (r) => `True clue: the relic glints in region ${r}, past gear-gated ground.`,
    done: 'Relic recovered. The pass answers with an avalanche.',
  },
  {
    id: 'curse', verb: 'Break the curse shrine (&)',
    clue: (r) => `True clue: the curse shrine stands in region ${r}; darkness guards it.`,
    done: 'Curse broken. The pass answers with an avalanche.',
  },
  {
    id: 'beast', verb: 'Drive out the Pass Beast (B)',
    clue: (r) => `True clue: the beast dens in region ${r}; it fears a rung iron bell.`,
    done: 'Beast driven out. The pass answers with an avalanche.',
  },
];

export const GEAR = {
  crampons: { glyph: 's', name: 'Spiked Crampons', use: 'ice % cannot hurt you' },
  lantern: { glyph: 'L', name: 'Storm Lantern', use: 'dark : cannot drain you' },
  rope: { glyph: 'r', name: 'Climbing Rope', use: 'cross chasms =' },
  bell: { glyph: 'b', name: 'Iron Bell', use: 'ring [B]: stun beasts' },
  cloak: { glyph: 'e', name: 'Ember Cloak', use: 'wind gates g cannot push you' },
};

const regionOf = (x, y) => Math.min(2, Math.floor(y / 8)) * 3 + Math.min(2, Math.floor(x / 16)) + 1;
export { regionOf };

export function generate(seed) {
  const rng = makeRng(seed);
  const tiles = [];
  for (let y = 0; y < H; y++) {
    const row = [];
    for (let x = 0; x < W; x++) {
      const edge = x === 0 || y === 0 || x === W - 1 || y === H - 1;
      row.push(edge ? '^' : (rng.chance(0.09) ? '^' : rng.chance(0.05) ? 'T' : '.'));
    }
    tiles.push(row);
  }
  // Carve a guaranteed winding road through all nine regions, 1 -> 9.
  const road = [];
  let px = 2, py = 3;
  const waypoints = [[2, 3], [8, 4], [15, 3], [22, 6], [30, 4], [38, 6], [42, 10], [36, 13], [28, 11], [21, 14], [13, 12], [6, 15], [5, 19], [14, 20], [23, 18], [31, 20], [40, 19]];
  for (const [tx, ty] of waypoints) {
    while (px !== tx) { px += Math.sign(tx - px); tiles[py][px] = '.'; road.push([px, py]); }
    while (py !== ty) { py += Math.sign(ty - py); tiles[py][px] = '.'; road.push([px, py]); }
  }
  // Region flavour + gear-gated danger bands across the road.
  const paint = (x0, y0, x1, y1, glyph, p) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++)
      if (tiles[y][x] === '.' && rng.chance(p)) tiles[y][x] = glyph;
  };
  paint(31, 1, 44, 7, '%', 0.55);    // region 3 ice: crampons
  paint(1, 8, 14, 15, ':', 0.5);     // region 4 dark: lantern
  paint(31, 8, 44, 15, '=', 0.4);    // region 6 chasm: rope (road cells re-carved below)
  paint(15, 8, 29, 15, 'g', 0.3);    // region 5 wind gates: ember cloak
  paint(15, 16, 29, 21, '%', 0.35);  // region 8 avalanche ice
  for (const [x, y] of road) if (tiles[y][x] === '=') tiles[y][x] = '=';
  // Keep one rope-free detour cell column in the chasm so the quest is never soft-locked,
  // but crossing without rope costs the long exposed route through wolf ground.
  for (let y = 8; y <= 15; y++) if (tiles[y][44] === '=') tiles[y][44] = '.';

  const quest = QUESTS[rng.int(0, 2)];
  const objective = { x: 41, y: 19 };
  tiles[objective.y][objective.x] = quest.id === 'relic' ? '*' : quest.id === 'curse' ? '&' : 'B';
  const start = { x: 2, y: 3 };
  tiles[start.y][start.x] = '.';
  const exit = { x: 1, y: 3 };
  tiles[exit.y][exit.x] = '>';

  // Gear is placed before the danger it gates, off the direct road.
  const gearSpots = {
    crampons: { x: 24, y: 3 }, lantern: { x: 8, y: 6 }, rope: { x: 24, y: 18 },
    bell: { x: 6, y: 18 }, cloak: { x: 12, y: 10 },
  };
  const items = Object.entries(gearSpots).map(([id, pos]) => ({ id, ...pos, taken: false }));
  for (const it of items) tiles[it.y][it.x] = '.';
  items.push({ id: 'ration', x: 20, y: 12, taken: false });
  items.push({ id: 'ration', x: 35, y: 12, taken: false });
  tiles[12][20] = '.'; tiles[12][35] = '.';

  const kinds = [
    { kind: 'wolf', glyph: 'w', name: 'Pass Wolf', hp: 3, dmg: 2 },
    { kind: 'cultist', glyph: 'c', name: 'Bell Cultist', hp: 4, dmg: 2 },
    { kind: 'wraith', glyph: 'W', name: 'Saddle Wraith', hp: 5, dmg: 3 },
    { kind: 'goat', glyph: 'k', name: 'Mad Goat', hp: 3, dmg: 2 },
  ];
  const enemySpots = [[18, 5], [27, 10], [37, 5], [10, 13], [33, 18], [22, 19], [40, 12]];
  const enemies = enemySpots.map(([x, y], i) => {
    const base = kinds[i % kinds.length];
    tiles[y][x] = tiles[y][x] === '=' ? '.' : tiles[y][x];
    return { ...base, x, y, maxHp: base.hp, intent: 'prowl', stunned: 0, alive: true };
  });
  if (quest.id === 'beast') {
    enemies.push({ kind: 'beast', glyph: 'B', name: 'The Pass Beast', x: objective.x, y: objective.y, hp: 9, maxHp: 9, dmg: 3, intent: 'prowl', stunned: 0, alive: true, boss: true });
  }
  return {
    seed, rng, tiles, quest, objective, start, exit, items, enemies,
    clueRegion: regionOf(objective.x, objective.y),
    blocked: new Set(), opened: new Set(),
  };
}

export function tileAt(world, x, y) {
  if (x < 0 || y < 0 || x >= W || y >= H) return '^';
  if (world.blocked.has(key(x, y))) return '#';
  return world.tiles[y][x];
}
