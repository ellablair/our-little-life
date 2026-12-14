// Compatibility for a rolling Pages / Durable Object release. The personal
// planters never alter the shared inventory, coins, XP, or the saved world.
// New Workers advertise flowerGarden and own all eight beds directly.
import { BOUQUETS, CLASSIC_BEDS, FLOWER_BEDS, FLOWER_BENCH, GARDEN_CROPS,
  SPACE_ACTIVITY_RANGE, emptyFlowerBed, bouquetName, bouquetType } from './village-spaces.mjs?v=rain-garden-1';

const key = actor => 'ours-rabbit-window-v1:' + actor;
const localTypes = Object.keys(BOUQUETS).filter(type => type !== 'bouquet');
const requireGarden = (value, error) => { if (!value) throw new Error(error); };

function starterGarden(time) {
  // Welcome blooms are ready for a first visit. Subsequent blooms take time.
  const beds = ['rose', 'lavender', 'hydrangea', 'sunflower'].map(crop => {
    const durationMs = GARDEN_CROPS[crop].minutes * 60000;
    return {crop, durationMs, wateredAt: time - durationMs};
  });
  return { beds, inventory: {} };
}

function readGarden(actor, time, storage) {
  const raw = actor && (storage ?? localStorage).getItem(key(actor));
  if (!raw) return starterGarden(time);
  const saved = JSON.parse(raw);
  requireGarden(Array.isArray(saved?.beds) && saved.beds.length === FLOWER_BEDS.length - CLASSIC_BEDS
    && saved.beds.every(b => b && (b.crop === null || Object.hasOwn(GARDEN_CROPS, b.crop)))
    && saved.inventory && Object.values(saved.inventory).every(n => Number.isSafeInteger(n) && n >= 0),
    '暂时无法读取这台设备上的花圃。');
  return saved;
}

function attach(world, garden) {
  world.localGarden = garden;
  const shared = world.flowerBeds?.slice(0, CLASSIC_BEDS) ?? FLOWER_BEDS.slice(0, CLASSIC_BEDS).map(emptyFlowerBed);
  world.flowerBeds = [...shared, ...garden.beds];
}

export function gardenSnapshot(world, actor, time, storage) {
  if (world.flowerGarden || !world.villageSpaces) return world;
  try { attach(world, readGarden(actor, time, storage)); }
  catch { attach(world, { ...starterGarden(time), unavailable: true }); }
  return world;
}

export function personalBed(world, index) {
  return Boolean(world.localGarden) && Number.isInteger(index) && index >= CLASSIC_BEDS && index < FLOWER_BEDS.length;
}

// A legacy gift is an ordinary shared bouquet with a locally crafted floral
// arrangement. Its visual design travels with its unique gift id, never in
// the private text. Only an acknowledged send consumes the local arrangement.
export function windowAction(world, actor, input, time, storage) {
  const { action, bed, crop, bouquet } = input;
  const tending = personalBed(world, bed) && ['plant-flower','water-flower','harvest-flower'].includes(action);
  const arranging = world.localGarden && localTypes.includes(bouquet) && ['make-bouquet','send-bouquet'].includes(action);
  if (!tending && !arranging) return;
  const player = world.players[actor], point = tending ? FLOWER_BEDS[bed] : FLOWER_BENCH;
  requireGarden(player?.zone === 'flower-house' && Math.hypot(player.x - point.x, player.y - point.y) <= SPACE_ACTIVITY_RANGE,
    tending ? '再靠近一点就能照顾花啦。' : '请先走到花艺工作台。');
  requireGarden(!world.localGarden.unavailable, '这台设备暂时不能保存花圃，请允许网站存储后再试。');
  const garden = readGarden(actor, time, storage);
  const inventory = garden.inventory;
  const add = item => { inventory[item] = (inventory[item] || 0) + 1; };
  let message;
  if (tending) {
    const slot = bed - CLASSIC_BEDS, plant = garden.beds[slot];
    if (action === 'plant-flower') {
      requireGarden(!plant.crop && Object.hasOwn(GARDEN_CROPS, crop), '请先选一块空花圃和花种。');
      Object.assign(plant, { crop, durationMs: GARDEN_CROPS[crop].minutes * 60000 });
      message = GARDEN_CROPS[crop].name + '种好啦，浇一次水就开始生长。';
    } else if (action === 'water-flower') {
      requireGarden(plant.crop && plant.wateredAt == null, '这里现在不需要浇水。');
      plant.wateredAt = time;
      message = '浇好水啦，离开花房也会继续长大。';
    } else {
      requireGarden(plant.crop && plant.wateredAt != null && time >= plant.wateredAt + plant.durationMs, '还没开花，再等一会儿吧。');
      add('flower:' + plant.crop);
      garden.beds[slot] = emptyFlowerBed();
      message = GARDEN_CROPS[plant.crop].name + '已放进本机花篮，去工作台扎花吧。';
    }
  } else if (action === 'make-bouquet') {
    const cost = BOUQUETS[bouquet];
    for (const [item, n] of Object.entries(cost)) {
      requireGarden(inventory[item] >= n, '本机花篮里还缺一些鲜花。');
      inventory[item] -= n;
    }
    add('flower:' + bouquet);
    message = bouquetName(bouquet) + '扎好啦，已放进本机花篮。';
  } else {
    requireGarden(inventory['flower:' + bouquet] > 0 && world.inventory['flower:bouquet'] > 0, '还需要一束四季花束和选中的花束。');
    input.id = 'posy-' + bouquet + '-' + input.id;
    delete input.bouquet;
    return;
  }
  (storage ?? localStorage).setItem(key(actor), JSON.stringify(garden));
  attach(world, garden);
  return message;
}

export function finishWindowGift(world, actor, input, storage) {
  if (input?.action !== 'send-bouquet' || !input.id.startsWith('posy-')) return;
  const item = 'flower:' + bouquetType(input);
  const garden = readGarden(actor, Date.now(), storage);
  if (garden.lastGift === input.id || !garden.inventory[item]) return;
  garden.inventory[item]--;
  garden.lastGift = input.id;
  (storage ?? localStorage).setItem(key(actor), JSON.stringify(garden));
  if (world.localGarden) attach(world, garden);
}
