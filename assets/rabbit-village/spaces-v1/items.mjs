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

// Loaded on demand in the greenhouse and in the florist's catalogue.
export const GARDEN_SHEETS = {
  nemophila: { file: '../spaces-v1/nemophila.webp', width: 576, height: 192 },
  'garden-flowers': { file: '../spaces-v1/garden-flowers.webp', width: 896, height: 448 },
  'garden-seeds': { file: '../spaces-v1/garden-seeds.webp', width: 896, height: 224 },
};
const flowers = ['rose', 'sunflower', 'hydrangea', 'lavender'];
const gifts = ['letter', 'sunrise', 'seaside', 'moonlight'];
for (const [index, id] of flowers.entries()) {
  const cell = { x: index * 224, y: 0, size: 224 };
  SPACE_ITEM_REGIONS['flower:' + id] = { ...cell, sheet: 'garden-flowers' };
  SPACE_ITEM_REGIONS['flower:' + gifts[index]] = { ...cell, sheet: 'garden-flowers', y: 224 };
  FLOWER_SEED_REGIONS['seed:' + id] = { ...cell, sheet: 'garden-seeds' };
}

// The first tile grows in the soil. The other two appear in the shop and bag.
SPACE_ITEM_REGIONS['flower:nemophila'] = { sheet: 'nemophila', x: 192, y: 0, size: 192 };
FLOWER_SEED_REGIONS['seed:nemophila'] = { sheet: 'nemophila', x: 384, y: 0, size: 192 };
