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
  'flower:nemophila': { name: '粉蝶花', sell: 5 },
  'flower:rose': { name: '玫瑰', sell: 5 },
  'flower:sunflower': { name: '向日葵', sell: 4 },
  'flower:hydrangea': { name: '蓝绣球', sell: 6 },
  'flower:lavender': { name: '薰衣草', sell: 4 },
  'flower:letter': { name: '玫瑰情书', sell: 12 },
  'flower:sunrise': { name: '朝阳初吻', sell: 12 },
  'flower:seaside': { name: '晴日海岸', sell: 13 },
  'flower:moonlight': { name: '月下蓝调', sell: 13 },
  'flower:bouquet': { name: '四季花束', sell: 9 },
  'fruit:apple': { name: '苹果', sell: 5 },
  'fruit:pear': { name: '梨', sell: 5 },
};

export const GARDEN_CROPS = {
  nemophila: { name: SPACE_ITEMS['flower:nemophila'].name, minutes: 1.5, buy: 2, rank: 1, xp: 3, color: '#84b5ef' },
  rose: { name: SPACE_ITEMS['flower:rose'].name, minutes: 2, buy: 3, rank: 1, xp: 4, color: '#ed777b' },
  sunflower: { name: SPACE_ITEMS['flower:sunflower'].name, minutes: 1.5, buy: 2, rank: 1, xp: 3, color: '#ffbf35' },
  hydrangea: { name: SPACE_ITEMS['flower:hydrangea'].name, minutes: 2.5, buy: 4, rank: 1, xp: 5, color: '#8cb9ff' },
  lavender: { name: SPACE_ITEMS['flower:lavender'].name, minutes: 1, buy: 2, rank: 1, xp: 2, color: '#af8ae7' },
};
export const CLASSIC_CROPS = {
  tulip: { name: SPACE_ITEMS['flower:tulip'].name, minutes: 1.5, buy: 2, rank: 1, xp: 3 },
  daisy: { name: SPACE_ITEMS['flower:daisy'].name, minutes: 1, buy: 1, rank: 1, xp: 2 },
};
export const FLOWER_CROPS = { ...CLASSIC_CROPS, ...GARDEN_CROPS };
// Single cut flowers cost more than their resale value. Seed and cut-flower
// prices are shared by the shop, the device basket and the multiplayer world.
export const FRESH_FLOWERS = Object.fromEntries(Object.keys(GARDEN_CROPS).map(id => {
  const key = 'flower:' + id, {name, sell} = SPACE_ITEMS[key];
  return [key, { name, buy: sell + 2, sell }];
}));
export const CLASSIC_BEDS = 4;
export const FIRST_EXPANSION = 8;
export function personalBed(world, index) {
  return Boolean(world.localGarden) && Number.isInteger(index) &&
    index >= world.localGarden.start && index < FLOWER_BEDS.length;
}
// Keep the original eight save keys and centres. Slots 8–11 flank the
// outside of the existing rows, leaving the stone path and cross aisle open.
export const FLOWER_BEDS = [
  { x: 2.25, y: 4 }, { x: 2.25, y: 5.49 },
  { x: 8.25, y: 4 }, { x: 8.25, y: 5.49 },
  { x: 3.66, y: 4, width: 1.16 }, { x: 3.66, y: 5.49, width: 1.16 },
  { x: 6.84, y: 4, width: 1.16 }, { x: 6.84, y: 5.49, width: 1.16 },
  { x: 1.04, y: 4, width: 1.06 }, { x: 1.04, y: 5.49, width: 1.06 },
  { x: 9.46, y: 4, width: 1.06 }, { x: 9.46, y: 5.49, width: 1.06 },
];
export const FLOWER_BED_SIZE = { width: 1.22, height: .78 };
export const emptyFlowerBed = () => ({ crop: null, wateredAt: null });

export function prepareFlowerBeds(world) {
  const existing = world.flowerBeds?.length ?? 0;
  if (existing >= FLOWER_BEDS.length) return;
  world.flowerBeds ??= [];
  while (world.flowerBeds.length < FLOWER_BEDS.length) world.flowerBeds.push(emptyFlowerBed());
  const newSeeds = existing >= FIRST_EXPANSION ? ['nemophila'] : Object.keys(existing ? GARDEN_CROPS : FLOWER_CROPS);
  for (const flower of newSeeds) {
    const seed = 'seed:' + flower;
    world.inventory[seed] = (world.inventory[seed] || 0) + 2;
  }
}

export const BOUQUET_COST = { 'flower:tulip': 1, 'flower:daisy': 1 };
export const BOUQUETS = {
  bouquet: BOUQUET_COST,
  letter: { 'flower:rose': 1, 'flower:lavender': 1 },
  sunrise: { 'flower:sunflower': 1, 'flower:rose': 1 },
  seaside: { 'flower:hydrangea': 1, 'flower:sunflower': 1 },
  moonlight: { 'flower:lavender': 1, 'flower:hydrangea': 1 },
};
export const bouquetName = type => SPACE_ITEMS['flower:' + type].name;
export function bouquetType(gift) {
  // Older servers keep the gift identifier but have no separate design field.
  const type = gift.type ?? /^posy-([a-z]+)-/.exec(gift.id)?.[1];
  return Object.hasOwn(BOUQUETS, type) ? type : 'bouquet';
}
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
