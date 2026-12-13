export const SPACE_ENTRY_RANGE = 1.7;
export const SPACE_ACTIVITY_RANGE = 1.6;
export const FLOWER_BENCH = { x: 5.25, y: 2.75 };
const PICK_AGAIN_MS = 5 * 60_000;

export const SPACES = {
  'flower-house': {
    name: '花艺小屋', w: 10.5, h: 7,
    obstacles: [[0, 0, 10.5, 2.72], [0, 2.72, .77, 3.55], [9.65, 2.72, .85, 3.55], [0, 6.36, 3.95, .64], [6.55, 6.36, 3.95, .64]],
    plants: [],
  },
  orchard: {
    name: '四季果园', w: 10.5, h: 7,
    obstacles: [[0, 0, 10.5, 1.45], [0, 0, .72, 7], [9.8, 0, .7, 7], [0, 6.48, 4.37, .52], [6.13, 6.48, 4.37, .52]],
    plants: [
      { id: 'apple', x: 2.35, y: 3.52, item: 'fruit:apple' },
      { id: 'pear', x: 8.17, y: 3.75, item: 'fruit:pear' },
    ],
  },
};

export const SPACE_ITEMS = {
  'flower:tulip': { name: '郁金香', sell: 3 },
  'flower:daisy': { name: '小雏菊', sell: 3 },
  'flower:bouquet': { name: '四季花束', sell: 9 },
  'fruit:apple': { name: '苹果', sell: 5 },
  'fruit:pear': { name: '梨', sell: 5 },
};

export const FLOWER_CROPS = {
  tulip: { name: SPACE_ITEMS['flower:tulip'].name, minutes: 1.5, buy: 2, rank: 1, xp: 3 },
  daisy: { name: SPACE_ITEMS['flower:daisy'].name, minutes: 1, buy: 1, rank: 1, xp: 2 },
};
export const FLOWER_BEDS = [
  { x: 2.25, y: 4 }, { x: 2.25, y: 5.49 },
  { x: 8.25, y: 4 }, { x: 8.25, y: 5.49 },
];
export const FLOWER_BED_SIZE = { width: 1.48, height: .78 };
export const emptyFlowerBed = () => ({ crop: null, wateredAt: null });

export function prepareFlowerBeds(world) {
  if (world.flowerBeds) return;
  world.flowerBeds = FLOWER_BEDS.map(emptyFlowerBed);
  for (const flower of Object.keys(FLOWER_CROPS)) {
    const seed = 'seed:' + flower;
    world.inventory[seed] = (world.inventory[seed] || 0) + 2;
  }
}

export const BOUQUET_COST = { 'flower:tulip': 1, 'flower:daisy': 1 };
export const SPACE_IDS = Object.keys(SPACES);
export const villageSpace = id => Object.hasOwn(SPACES, id) ? SPACES[id] : null;

export function spaceEntrance(world, id) {
  if (id === 'flower-house') {
    if (world.house.site === 0) return { x: 12.38, y: 8.82 };
    return { x: 7.5, y: 8.7 };
  }
  if (world.house.site === 2) return { x: 3.65, y: 16.25 };
  return { x: 6.5, y: 19.75 };
}

export const spaceExit = room => ({ x: room.w / 2, y: room.h - .49 });
export const spacePickingTime = (world, id) => world.progress.spacePicks?.[id] || 0;
export const spaceNextPick = now => now + PICK_AGAIN_MS;
