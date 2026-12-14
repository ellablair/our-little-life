// During a rolling release, existing Workers own either four or eight beds.
// A device basket can never mint or spend the couple's shared coins or items.
import { SHOP } from './village-layout.mjs?v=east-road-20261213';
import { BOUQUETS, CLASSIC_BEDS, FIRST_EXPANSION, FLOWER_BEDS, FLOWER_BENCH, GARDEN_CROPS,
  CLASSIC_CROPS, FLOWER_CROPS, FRESH_FLOWERS, SPACE_ITEMS, personalBed,
  SPACE_ACTIVITY_RANGE, emptyFlowerBed, bouquetName, bouquetType } from './village-spaces.mjs?v=nemophila-1';

export { personalBed };
const key = (actor, start) => (start === CLASSIC_BEDS ? 'ours-rabbit-window-v1:' : 'ours-rabbit-window-v2:') + actor;
const localTypes = Object.keys(BOUQUETS).filter(type => type !== 'bouquet');
const requireGarden = (value, error) => { if (!value) throw new Error(error); };
const onlyBlue = { nemophila: GARDEN_CROPS.nemophila };
const previousFlowers = { ...FLOWER_CROPS };
delete previousFlowers.nemophila;
const localCrops = start => start === FIRST_EXPANSION ? onlyBlue : GARDEN_CROPS;
export function bedCrops(world, bed) {
  if (!world.localGarden) return FLOWER_CROPS;
  if (personalBed(world, bed)) return localCrops(world.localGarden.start);
  return world.flowerGarden ? previousFlowers : CLASSIC_CROPS;
}

export function personalItem(world, item) {
  if (!world.localGarden || typeof item !== 'string') return false;
  const [kind, id] = item.split(':');
  if (kind !== 'seed' && kind !== 'flower') return false;
  return Object.hasOwn(localCrops(world.localGarden.start), id)
    || (kind === 'flower' && !world.flowerGarden && localTypes.includes(id));
}

// Combine only for rendering the bag/shop. Never copy local quantities to world.inventory.
export function visibleStock(world) {
  if (!world.localGarden) return world.inventory;
  const stock = { ...world.inventory };
  for (const [item, count] of Object.entries(world.localGarden.inventory)) {
    if (personalItem(world, item)) stock[item] = count;
  }
  return stock;
}

function welcome(crop, time) {
  const durationMs = GARDEN_CROPS[crop].minutes * 60000;
  return { crop, durationMs, wateredAt: time - durationMs };
}

function readGarden(actor, time, start, storage) {
  const raw = actor && (storage ?? localStorage).getItem(key(actor, start));
  const garden = raw ? JSON.parse(raw) : {
    beds: start === CLASSIC_BEDS ? ['rose','lavender','hydrangea','sunflower'].map(id => welcome(id, time)) : [],
    inventory: {},
  };
  const crops = localCrops(start), validCount = n => Number.isSafeInteger(n) && n >= 0;
  const old = start === CLASSIC_BEDS && garden?.beds?.length === FIRST_EXPANSION - CLASSIC_BEDS;
  requireGarden(Array.isArray(garden?.beds) && (!raw || old || garden.beds.length === FLOWER_BEDS.length - start)
    && garden.beds.every(b => b && (b.crop === null || Object.hasOwn(crops, b.crop)))
    && garden.inventory && typeof garden.inventory === 'object' && !Array.isArray(garden.inventory)
    && Object.values(garden.inventory).every(validCount)
    && (garden.tickets === undefined || validCount(garden.tickets)), '暂时无法读取这台设备上的花圃。');
  // Existing beds, water times, bouquets and spent balances must survive an upgrade.
  if (!raw || old) {
    garden.beds.push(welcome('nemophila', time));
    while (garden.beds.length < FLOWER_BEDS.length - start) garden.beds.push(emptyFlowerBed());
    for (const id of Object.keys(crops)) garden.inventory['seed:' + id] ??= 2;
    garden.tickets ??= 20;
  }
  requireGarden(validCount(garden.tickets), '暂时无法读取本机花券。');
  garden.start = start;
  return garden;
}

function attach(world, garden) {
  world.localGarden = garden;
  const shared = Array.from({ length: garden.start }, (_, i) => world.flowerBeds?.[i] ?? emptyFlowerBed());
  world.flowerBeds = [...shared, ...garden.beds];
}

export function gardenSnapshot(world, actor, time, storage) {
  if ((world.flowerGarden && world.flowerMarket) || !world.villageSpaces) return world;
  const start = world.flowerGarden ? FIRST_EXPANSION : CLASSIC_BEDS;
  try { attach(world, readGarden(actor, time, start, storage)); }
  catch { attach(world, { ...readGarden(null, time, start), unavailable: true }); }
  return world;
}

const nearby = (player, point, range = SPACE_ACTIVITY_RANGE) =>
  Math.hypot(player.x - point.x, player.y - point.y) <= range;

function trade(garden, player, {action, item, quantity = 1}) {
  const [kind, id] = item.split(':');
  const seed = kind === 'seed', buying = action === 'buy', stock = garden.inventory;
  requireGarden(item === kind + ':' + id, '这件商品不存在。');
  const price = buying ? (seed ? GARDEN_CROPS[id]?.buy : FRESH_FLOWERS[item]?.buy) : SPACE_ITEMS[item]?.sell;
  requireGarden(price > 0, '这件商品不能这样交易。');
  if (buying && seed && player?.zone === 'flower-house') {
    requireGarden(nearby(player, FLOWER_BENCH), '走近花艺工作台再买花种吧。');
  } else {
    requireGarden(player?.zone === 'outside' && nearby(player, SHOP, 2.6), '请走近种子铺。');
  }
  requireGarden(Number.isSafeInteger(quantity) && quantity > 0 && (!buying || quantity <= 20), '数量无效。');
  const count = stock[item] ?? 0, total = price * quantity;
  requireGarden(buying ? garden.tickets >= total : count >= quantity,
    buying ? '花券不足，可以在种子铺卖出本机鲜花。' : '花篮里的数量不够。');
  stock[item] = count + (buying ? quantity : -quantity);
  garden.tickets += buying ? -total : total;
  const name = seed ? GARDEN_CROPS[id].name + '种子' : SPACE_ITEMS[item].name;
  return (buying ? '买入' : '卖出') + name + ' ×' + quantity + '，还剩 ' + garden.tickets + ' 张花券。';
}

export function windowAction(world, actor, input, time, storage) {
  const { action, bed, crop, bouquet } = input;
  const tending = personalBed(world, bed) && ['plant-flower','water-flower','harvest-flower'].includes(action);
  const arranging = world.localGarden && !world.flowerGarden && localTypes.includes(bouquet) && ['make-bouquet','send-bouquet'].includes(action);
  const trading = ['buy','sell'].includes(action) && personalItem(world, input.item);
  if (!tending && !arranging && !trading) return;
  const player = world.players[actor];
  requireGarden(player, '请先登录家园。');
  requireGarden(!world.localGarden.unavailable, '这台设备暂时不能保存花圃，请允许网站存储后再试。');
  if (!trading) requireGarden(player.zone === 'flower-house' && nearby(player, tending ? FLOWER_BEDS[bed] : FLOWER_BENCH),
    tending ? '再靠近一点就能照顾花啦。' : '请先走到花艺工作台。');
  const garden = readGarden(actor, time, world.localGarden.start, storage);
  const inventory = garden.inventory;
  const add = item => { inventory[item] = (inventory[item] || 0) + 1; };
  let message;
  if (trading) {
    message = trade(garden, player, input);
  } else if (tending) {
    const slot = bed - garden.start, plant = garden.beds[slot];
    if (action === 'plant-flower') {
      requireGarden(!plant.crop && Object.hasOwn(localCrops(garden.start), crop), '请先选一块空花圃和花种。');
      requireGarden(inventory['seed:' + crop] > 0, '花种用完啦，去种子铺补一些吧。');
      inventory['seed:' + crop]--;
      Object.assign(plant, { crop, wateredAt: null, durationMs: GARDEN_CROPS[crop].minutes * 60000 });
      message = GARDEN_CROPS[crop].name + '种好啦，浇一次水就开始生长。';
    } else if (action === 'water-flower') {
      requireGarden(plant.crop && plant.wateredAt == null, '这块花圃现在不需要浇水。');
      plant.wateredAt = time;
      message = '浇好水啦，离开花房也会继续长大。';
    } else {
      requireGarden(plant.crop && plant.wateredAt != null && time >= plant.wateredAt + plant.durationMs, '还没开花，再等一会儿吧。');
      add('flower:' + plant.crop);
      garden.beds[slot] = emptyFlowerBed();
      message = GARDEN_CROPS[plant.crop].name + '已放进本机花篮。';
    }
  } else if (action === 'make-bouquet') {
    for (const [item, n] of Object.entries(BOUQUETS[bouquet])) {
      requireGarden(inventory[item] >= n, '本机花篮里还缺一些鲜花。');
      inventory[item] -= n;
    }
    add('flower:' + bouquet);
    message = bouquetName(bouquet) + '扎好啦，已放进本机花篮。';
  } else {
    requireGarden(inventory['flower:' + bouquet] > 0 && world.inventory['flower:bouquet'] > 0, '还需要一束共享四季花束和选中的花束。');
    input.id = 'posy-' + bouquet + '-' + input.id;
    delete input.bouquet;
    return;
  }
  (storage ?? localStorage).setItem(key(actor, garden.start), JSON.stringify(garden));
  attach(world, garden);
  return message;
}

// Only an acknowledged gift may consume the arrangement. No notes are stored here.
export function finishWindowGift(world, actor, input, storage) {
  if (!world?.localGarden || world.flowerGarden || input?.action !== 'send-bouquet' || !input.id.startsWith('posy-')) return;
  const item = 'flower:' + bouquetType(input);
  const garden = readGarden(actor, Date.now(), world.localGarden.start, storage);
  if (garden.lastGift === input.id || !garden.inventory[item]) return;
  garden.inventory[item]--;
  garden.lastGift = input.id;
  (storage ?? localStorage).setItem(key(actor, garden.start), JSON.stringify(garden));
  attach(world, garden);
}
