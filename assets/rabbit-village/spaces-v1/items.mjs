const size = 192;
const items = [
  'flower:tulip', 'flower:daisy', 'flower:bouquet', 'fruit:apple',
  'fruit:pear', 'meal:fruitplate', 'meal:orchardjam', 'project:greenhouse',
];

export const SPACE_ITEM_SHEET = { file: '../spaces-v1/items.webp', width: size * 4, height: size * 2 };
export const SPACE_ITEM_REGIONS = Object.fromEntries(items.map((item, index) => [
  item, { sheet: 'spaces', x: index % 4 * size, y: Math.floor(index / 4) * size, size },
]));

export const FLOWER_SEED_SHEET = { file: '../spaces-v1/flower-seeds.webp', width: size * 2, height: size };
export const FLOWER_SEED_REGIONS = {
  'seed:tulip': { sheet: 'flower-seeds', x: 0, y: 0, size },
  'seed:daisy': { sheet: 'flower-seeds', x: size, y: 0, size },
};
