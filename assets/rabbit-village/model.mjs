import { SHOP, SEED_BED } from './village-layout.mjs?v=east-road-20261213';
export { SHOP, SEED_BED } from './village-layout.mjs?v=east-road-20261213';
import { DISPLAY_BOUQUET } from './bouquet-display.mjs';
import { MEMES } from './memes.mjs';
import { FISH, recordCatch } from './fish-species.mjs';
import { onShore, startCast, resolveReel } from './fishing-qte.mjs';
import { messageText, MESSAGE_HISTORY } from './messages.mjs';
import { roomSize } from './cottage-layout.mjs';
import { applyKitchenShift, shiftRunning } from './kitchen-shift.mjs?v=east-road-20261213';
import { box, clearMovement, collisionBounds, openPosition, oval, overlapsBody, RABBIT_BODY } from './collision.mjs';
import { SPACE_IDS, SPACE_ACTIVITY_RANGE, SPACE_ENTRY_RANGE, FLOWER_BENCH, BOUQUETS, bouquetType, CLASSIC_BEDS, FIRST_EXPANSION, FRESH_FLOWERS, GARDEN_CROPS, personalBed, FLOWER_BEDS, FLOWER_BED_SIZE, FLOWER_CROPS, emptyFlowerBed, prepareFlowerBeds, villageSpace, spaceEntrance, spaceExit, spacePickingTime, spaceNextPick } from './village-spaces.mjs?v=nemophila-1';
export const PEOPLE = { '125933835': 'Blair', '362587048': 'Ella' };
export { FISH };
export { CROPS, migrateWorld } from './homestead.mjs?v=nemophila-1';
import { CROPS, migrateWorld, applyHomestead, grantXp, upgrade, cropReady, cropDuration, farmRank, salePrice, SEEDS, WORKBENCH } from './homestead.mjs?v=nemophila-1';
export const FURNITURE = {
  bed: { name: '软软的床', price: 25, w: 2, h: 2 }, table: { name: '小木桌', price: 12, w: 2, h: 1 },
  chair: { name: '靠背椅', price: 6, w: 1, h: 1 }, rug: { name: '花瓣地毯', price: 10, w: 2, h: 2, walkable: true },
  lamp: { name: '暖光灯', price: 12, w: 1, h: 1 }, shelf: { name: '故事书架', price: 20, w: 2, h: 1 },
  plant: { name: '窗边绿植', price: 8, w: 1, h: 1 }, sofa: { name: '双人沙发', price: 30, w: 2, h: 1 },
  [DISPLAY_BOUQUET]: { name: '四季花束', w: 1, h: 1 },
};
export const MOODS = { sunrise: '朝霞', afternoon: '晴日', sunset: '落日', fireflies: '萤火', stars: '星空', aurora: '极光' };
export const SITES = [{ x: 5, y: 4 }, { x: 12, y: 3 }, { x: 4, y: 17 }];
export const NODES = [{ id: 'wood-1', x: 3, y: 5, kind: 'wood' }, { id: 'wood-2', x: 16, y: 8, kind: 'wood' }, { id: 'wood-3', x: 18, y: 18, kind: 'wood' }, { id: 'stone-1', x: 10, y: 18, kind: 'stone' }, { id: 'stone-2', x: 18, y: 11, kind: 'stone' }, { id: 'stone-3', x: 3, y: 14, kind: 'stone' }];
export const BENCH = { x: 22, y: 18.5 };
// Keep the old export for callers that refer to the same upgrade location.
export const GREENHOUSE = SEED_BED;
export const SPRINKLERS = [{ x: 4.1, y: 11.6 }, { x: 9, y: 13.6 }];
export const BUILD_COST = { coins: 30, wood: 20, stone: 10 }, UPGRADE_COST = { coins: 100, wood: 40, stone: 25 };
export function newWorld() {
  return migrateWorld({ version: 1, revision: 0, coins: 20, inventory: { 'seed:carrot': 6, wood: 0, stone: 0 }, house: { level: 0, site: null, furniture: [] }, mood: 'sunset', nodes: {}, recent: [],
    plots: Array.from({ length: 12 }, (_, i) => ({ x: 5 + i % 4, y: 11 + Math.floor(i / 4), crop: null, wateredAt: null })),
    players: Object.fromEntries(Object.keys(PEOPLE).map((id, i) => [id, { x: 13 + i, y: 19, zone: 'outside', heading: 0, seat: null, fishing: null, movedAt: 0 }])) });
}
export { roomSize };
export function footprint(item) {
  const def = FURNITURE[item.item];
  return item.rotation % 2 === 1 ? { w: def.h, h: def.w } : { w: def.w, h: def.h };
}
export function sameFurniturePose(a, b) {
  return Boolean(a && b && a.x === b.x && a.y === b.y && (a.rotation || 0) === (b.rotation || 0));
}
export function placementProblem(world, item, excludeId = null) {
  if (!Object.hasOwn(FURNITURE, item.item)) return '请选择一件家具。';
  if (!Number.isInteger(item.rotation) || item.rotation < 0 || item.rotation > 3) return '请选择有效的家具朝向。';
  const { w, h } = roomSize(world), f = footprint(item);
  if (!Number.isInteger(item.x) || !Number.isInteger(item.y) || item.x < 0 || item.y < 0 || item.x + f.w > w || item.y + f.h > h) return '家具超出房间了，往里挪一点。';
  if (item.x < w / 2 + 1 && item.x + f.w > w / 2 - 1 && item.y + f.h > h - 2) return '请给门口留一条路。';
  const solid = !FURNITURE[item.item].walkable;
  if (solid && world.house.furniture.some(other => {
    if (other.id === excludeId || FURNITURE[other.item].walkable) return false;
    const b = footprint(other);
    return item.x < other.x + b.w && item.x + f.w > other.x && item.y < other.y + b.h && item.y + f.h > other.y;
  })) return '这里已有家具，换一个位置吧。';
  if (solid && Object.values(world.players).some(player => player.zone === 'inside' && overlapsBody(box(item.x,item.y,f.w,f.h),player.x,player.y))) return '小兔站在这里，先留出位置吧。';
  return '';
}
export function houseDoor(world) { const s = SITES[world.house.site ?? 0]; return { x: s.x + 2.5, y: s.y + 4.7 }; }
export function villageCollision(world, zone, actor = null) {
  const shapes = [];
  if (actor) for (const [id,player] of Object.entries(world.players)) {
    if (id !== actor && player.zone === zone) shapes.push(oval(player.x,player.y,RABBIT_BODY.x,RABBIT_BODY.y));
  }
  if (zone === 'inside') {
    const { w, h } = roomSize(world);
    for (const item of world.house.furniture) {
      if (FURNITURE[item.item].walkable) continue;
      const f = footprint(item);
      shapes.push(box(item.x,item.y,f.w,f.h));
    }
    return collisionBounds({left:.35,right:w-.35,top:.35,bottom:h-.35},shapes);
  }
  const space = villageSpace(zone);
  if (space) {
    shapes.push(...space.obstacles.map(shape => box(...shape)));
    if (zone === 'flower-house') {
      const { width, height } = FLOWER_BED_SIZE;
      for (const [index, {x,y,width:w=width}] of FLOWER_BEDS.entries()) {
        // A returning player may be standing on a newly added planter in
        // a pre-expansion room. Allow them to step clear of that box.
        const p = world.players[actor];
        const shape = box(x-w/2, y-height/2, w, height);
        if (personalBed(world, index) && p && overlapsBody(shape, p.x, p.y)) continue;
        shapes.push(shape);
      }
    }
    if (zone === 'orchard') for (const plant of space.plants) shapes.push(oval(plant.x, plant.y-.12, .47, .34));
    return collisionBounds({left:.35,right:space.w-.35,top:.35,bottom:space.h-.26},shapes);
  }
  shapes.push(oval(26,11.5,5.3,6.4),
    box(SHOP.x-1,SHOP.y-.46,2,.96), box(BENCH.x-.94,BENCH.y-.43,2.48,.76),
    box(WORKBENCH.x-.98,WORKBENCH.y-.48,1.96,.75));
  for (const node of NODES) shapes.push(oval(node.x,node.y-.08,node.kind==='wood'?.49:.46,.29));
  for (const plot of world.plots) {
    if (plot.crop) shapes.push(oval(plot.x,plot.y,.19,.15));
  }
  if (upgrade(world,'tools')) shapes.push(oval(WORKBENCH.x+1.43,WORKBENCH.y+.11,.33,.21));
  if (upgrade(world,'greenhouse')) shapes.push(box(SEED_BED.x-1.03,SEED_BED.y-.76,2.06,.91));
  if (upgrade(world,'irrigation')) {
    for (const sprinkler of SPRINKLERS) shapes.push(oval(sprinkler.x,sprinkler.y,.29,.18));
  }
  if (world.house.level) {
    const site = SITES[world.house.site];
    shapes.push(box(site.x,site.y,5,4));
    for (const id of SPACE_IDS) {
      const { x, y } = spaceEntrance(world, id);
      if (id === 'flower-house') shapes.push(box(x-1.45,y-2.38,2.9,1.69));
      else shapes.push(oval(x-1.03,y-.64,.39,.28),oval(x+1.03,y-.64,.39,.28));
    }
  } else if (world.progress?.project?.id === 'house') {
    const site = SITES[world.progress.project.site];
    shapes.push(box(site.x+.15,site.y+.2,4.7,3.5));
  }
  return collisionBounds({left:.6,right:31.4,top:.6,bottom:21.55},shapes);
}
export function blocked(world, zone, x, y) {
  return villageCollision(world,zone).blocked(x,y);
}
export function repairPlayerPositions(world) {
  let changed = false;
  for (const [actor,player] of Object.entries(world.players)) {
    if (player.zone === 'lakeside') continue;
    const point = openPosition(villageCollision(world,player.zone,actor),player);
    if (point === player) continue;
    Object.assign(player,point);
    if (!onShore(player)) player.fishing = null;
    changed = true;
  }
  return changed;
}
export function leaveBench(world, actor) {
  const player = world.players[actor];
  const point = openPosition(villageCollision(world,'outside',actor),{x:BENCH.x-.8+player.seat,y:BENCH.y+1});
  Object.assign(player,point,{zone:'outside',seat:null,fishing:null});
}
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const requireThat = (value, message) => { if (!value) throw new Error(message); };
export function publicWorld(world, actor = null) {
  const { recent, messages, fishBook, kitchenShift, bouquetGifts, ...visible } = world;
  if (Object.hasOwn(PEOPLE, actor)) {
    const bouquetInbox = (bouquetGifts || []).filter(gift => gift.recipient === actor);
    Object.assign(visible, { messages: messages || [], fishBook, kitchenShift, bouquetInbox });
  }
  return structuredClone({ ...visible, villageSpaces: true, bouquetDisplays: true, flowerSeedShop: true, flowerGarden: true, flowerMarket: true });
}
export function movePlayer(world, actor, command, now) {
  requireThat(Object.hasOwn(PEOPLE, actor), '只有 Ella 和 Blair 可以操作。');
  const p = world.players[actor];
  requireThat(p.zone !== 'lakeside', '先从长椅上站起来。');
  const { x, y, heading = 0 } = command;
  const limit = Math.min(1.2, Math.max(.15, (now - p.movedAt) / 1000 * 3.5 + .25));
  if (!(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(heading) && distance(p,{x,y}) <= limit
    && clearMovement(villageCollision(world,p.zone,actor),p,{x,y}))) {
    throw Object.assign(new Error('这里走不过去。'),{code:'movement'});
  }
  const next = { ...p, x, y, heading: Math.atan2(Math.sin(heading), Math.cos(heading)), movedAt: now };
  if (!onShore(next)) next.fishing = null;
  return next;
}

const PUSH_SPEED = 1.2;
const PUSH_CONTACT = .145;
const RESIST_TIME = 260;

export function pushContact(world, actor, player, dx, dy) {
  return Object.entries(world.players).find(([id,partner])=>{
    if(id===actor||partner.zone!==player.zone||partner.zone==='lakeside')return false;
    const x=partner.x-player.x,y=partner.y-player.y;
    // Require the input to head toward the body rather than drag it sideways or pull it.
    return x*dx/(RABBIT_BODY.x**2)+y*dy/(RABBIT_BODY.y**2)>0 &&
      overlapsBody(oval(partner.x,partner.y,RABBIT_BODY.x,RABBIT_BODY.y),player.x+dx,player.y+dy);
  });
}

export function movePlayers(world, actor, command, now, pressure) {
  const player=movePlayer(world,actor,command,now);
  const players={...world.players,[actor]:player};
  const input=command.push;
  if(!Number.isFinite(input?.x)||!Number.isFinite(input?.y)||Math.hypot(input.x,input.y)<.01){
    pressure.delete(actor);
    return {players};
  }
  const angle=Math.atan2(input.y,input.x),dx=Math.cos(angle),dy=Math.sin(angle);
  const contact=pushContact(world,actor,player,dx*PUSH_CONTACT,dy*PUSH_CONTACT);
  if(!contact){
    pressure.delete(actor);
    return {players};
  }
  const [target,partner]=contact,opposite=pressure.get(target);
  pressure.set(actor,{target,dx,dy,at:now});
  if(opposite?.target===actor&&now-opposite.at<RESIST_TIME&&dx*opposite.dx+dy*opposite.dy<-.4)return {players};
  const shift=world.kitchenShift;
  if(shiftRunning(shift,now)&&(shift.cooks[actor]||shift.cooks[target]))return {players};

  // Apply the same bounded displacement to both bodies. A wall under either
  // rabbit stops the pair, including when a network update covers several frames.
  const field=villageCollision(world,player.zone);
  const elapsed=Math.min(150,Math.max(0,now-world.players[actor].movedAt));
  const requested=PUSH_SPEED*elapsed/1000;
  const steps=Math.ceil(requested/.035);
  let amount=0;
  for(let i=1;i<=steps;i++){
    const travel=requested*i/steps,x=dx*travel,y=dy*travel;
    if(field.blocked(player.x+x,player.y+y)||field.blocked(partner.x+x,partner.y+y))break;
    amount=travel;
  }
  if(!amount)return {players};
  for(const id of [actor,target]){
    const p=players[id]={...players[id],x:players[id].x+dx*amount,y:players[id].y+dy*amount,movedAt:now};
    if(!onShore(p))p.fishing=null;
  }
  return {players,push:{actor,target}};
}

export function applyCommand(current, actor, command, now = Date.now(), random = Math.random) {
  requireThat(Object.hasOwn(PEOPLE, actor), '只有 Ella 和 Blair 可以操作。');
  requireThat(command && typeof command.id === 'string' && /^[a-zA-Z0-9_-]{8,80}$/.test(command.id), '操作编号无效。');
  const previous = current.recent.find(entry => entry.id === command.id && entry.actor === actor);
  if (previous) { requireThat(previous.input === JSON.stringify(command), '这个操作编号已经用过了。'); return current; }
  if (command.action === 'send-bouquet') {
    const sent = current.bouquetGifts?.find(gift => gift.actor === actor && gift.id === command.id);
    if (sent) {
      requireThat(sent.text === messageText(command.text) && (sent.type ?? 'bouquet') === (command.bouquet ?? 'bouquet'), '这个操作编号已经用过了。');
      return current;
    }
  }
  const world = migrateWorld(current), p = world.players[actor];
  const near = (target, radius = 2.6) => requireThat(p.zone === 'outside' && distance(p, target) <= radius, '先走近一点，再试试。');
  const add = (key, n) => { world.inventory[key] = (world.inventory[key] || 0) + n; };
  const pay = cost => { for (const [key, n] of Object.entries(cost)) requireThat((key === 'coins' ? world.coins : world.inventory[key] || 0) >= n, '还需要一些兔兔币或材料。'); for (const [key, n] of Object.entries(cost)) { if (key === 'coins') world.coins -= n; else add(key, -n); } };
  const plot = () => { requireThat(Number.isInteger(command.plot) && world.plots[command.plot], '菜地不存在。'); const target = world.plots[command.plot]; near(target, 2.2); return target; };
  const context={near,add,pay,now};
  if (!applyKitchenShift(world,actor,command,context)&&!applyHomestead(world,actor,command,context)) switch (command.action) {
    case 'chat': {
      const text = messageText(command.text), messages = world.messages || [], last = messages.findLast(message => message.actor === actor);
      requireThat(!last || now - last.createdAt >= 1000, '等一秒，再发下一句吧。');
      world.messages = [...messages, { id: command.id, actor, text, createdAt: now }].slice(-MESSAGE_HISTORY);
      break;
    }
    case 'meme': {
      requireThat(Object.hasOwn(MEMES, command.meme), '请选择一只兔兔表情。');
      const messages = world.memes || [], last = messages.findLast(message => message.actor === actor);
      requireThat(!last || now - last.createdAt >= 2000, '慢一点，等两秒再发表情。');
      world.memes = [...messages, { id: command.id, actor, meme: command.meme, createdAt: now }].slice(-12);
      break;
    }
    case 'plant': { const target = plot(),def=CROPS[command.crop]; requireThat(!target.crop && Object.hasOwn(CROPS,command.crop), '这里不能播种。'); requireThat(farmRank(world)>=def.rank,'这种作物还没解锁。'); requireThat(world.inventory['seed:' + command.crop] > 0, '这种种子用完啦，去种子铺看看。'); add('seed:' + command.crop, -1); Object.assign(target,{crop:command.crop,wateredAt:upgrade(world,'irrigation')?now:null,durationMs:Math.round(def.minutes*60000*(upgrade(world,'greenhouse')?.8:1)),fertilized:false,regrows:def.repeat||0});if(!['carrot','lettuce','tomato'].includes(command.crop))world.progress.started=true; break; }
    case 'water': { const target = plot(); requireThat(target.crop && target.wateredAt==null, '这块菜地不需要浇水。'); target.wateredAt = now; break; }
    case 'harvest': { const target=plot(); requireThat(cropReady(target,now),'蔬菜还在慢慢长大。'); const crop=target.crop,def=CROPS[crop],yieldCount=1+(target.fertilized?1:0)+(world.progress.mealHarvests>0?1:0); add('crop:'+crop,yieldCount);if(world.progress.mealHarvests>0)world.progress.mealHarvests--;world.progress.harvests[crop]=(world.progress.harvests[crop]||0)+yieldCount;grantXp(world,def.xp);if(target.regrows>0){target.regrows--;target.wateredAt=now;target.durationMs=Math.round(def.regrow*60000*(upgrade(world,'greenhouse')?.8:1));target.fertilized=false;}else{target.crop=null;target.wateredAt=null;delete target.durationMs;delete target.fertilized;delete target.regrows;} break; }
    case 'gather': { const node = NODES.find(n => n.id === command.node); requireThat(node, '这里没有材料。'); near(node); requireThat((world.nodes[node.id] || 0) <= now, '材料还没有重新长出来。'); add(node.kind,3+upgrade(world,'tools'));grantXp(world,1);world.nodes[node.id]=now+(upgrade(world,'tools')>=2?120000:300000); break; }
    case 'buy': {
      const [kind, key] = String(command.item).split(':');
      if (kind === 'seed' && Object.hasOwn(GARDEN_CROPS, key)) world.progress.gardenStarted = true;
      const flowerShop = p.zone === 'flower-house';
      if (flowerShop) {
        requireThat(distance(p, FLOWER_BENCH) <= SPACE_ACTIVITY_RANGE, '走近花艺工作台再买花种吧。');
        requireThat(kind === 'seed' && Object.hasOwn(FLOWER_CROPS, key), '花艺工作台只卖花种。');
      } else near(SHOP);
      const quantity = command.quantity ?? 1;
      requireThat(Number.isInteger(quantity) && quantity > 0 && quantity <= 20, '数量无效。');
      const fresh = Object.hasOwn(FRESH_FLOWERS, command.item);
      const price = fresh ? FRESH_FLOWERS[command.item].buy :
        kind === 'seed' && Object.hasOwn(SEEDS, key) ? SEEDS[key].buy : kind === 'furniture' ? FURNITURE[key]?.price : null;
      if (fresh || key === 'nemophila') world.progress.flowerMarketStarted = true;
      requireThat(price, '这件商品不存在。');
      if (kind === 'seed') requireThat(farmRank(world) >= SEEDS[key].rank, '这种种子还没解锁。');
      const item = kind + ':' + key;
      requireThat(command.item === item, '这件商品不存在。');
      pay({ coins: price * quantity });
      add(item, quantity);
      break;
    }
    case 'sell': { near(SHOP); const quantity = command.quantity ?? 1; const [kind, key] = String(command.item).split(':'); const price = salePrice(command.item); requireThat(price && Number.isInteger(quantity) && quantity > 0 && quantity <= (world.inventory[command.item] || 0), '没有这么多东西可以卖。'); add(command.item, -quantity); world.coins += price * quantity; break; }
    case 'build': { requireThat(world.progress.project?.id!=='house','请在合建蓝图里继续投入材料。'); requireThat(!world.house.level && Number.isInteger(command.site) && SITES[command.site], '请选择一块空地。'); near({ x: SITES[command.site].x + 2.5, y: SITES[command.site].y + 4.7 }, 4); pay(BUILD_COST); world.house.site = command.site; world.house.level = 1; break; }
    case 'upgrade': { requireThat(world.progress.project?.id!=='cottage','请在合建蓝图里继续投入材料。'); requireThat(world.house.level === 1, '小屋暂时不需要扩建。'); near(houseDoor(world), 3); pay(UPGRADE_COST); world.house.level = 2; break; }
    case 'enter': { requireThat(world.house.level, '先一起建好小屋吧。'); near(houseDoor(world), 2.1); const { w, h } = roomSize(world); const spot=openPosition(villageCollision(world,'inside',actor),{x:w/2,y:h-.8});Object.assign(p,spot,{zone:'inside',seat:null,fishing:null});break; }
    case 'enter-space': {
      const space = villageSpace(command.space);
      requireThat(world.house.level && space, '这个空间暂时还没开放。');
      near(spaceEntrance(world, command.space), SPACE_ENTRY_RANGE);
      const door = spaceExit(space);
      const side = actor === Object.keys(PEOPLE)[0] ? -.54 : .54;
      const spot = openPosition(villageCollision(world, command.space, actor), { x: door.x + side, y: door.y - .72 });
      Object.assign(p, spot, { zone: command.space, seat: null, fishing: null });
      world.progress.spacesStarted = true;
      if (command.space === 'flower-house') {
        prepareFlowerBeds(world);
        world.progress.flowerBedsStarted = true;
      }
      break;
    }
    case 'exit': {
      const space = villageSpace(p.zone);
      requireThat(p.zone === 'inside' || space, '已经在屋外啦。');
      const door = space ? spaceEntrance(world, p.zone) : houseDoor(world);
      Object.assign(p, openPosition(villageCollision(world,'outside',actor),door), { zone: 'outside' });
      break;
    }
    case 'space-pick': {
      const plant = p.zone === 'orchard' && villageSpace(p.zone).plants.find(plant => plant.id === command.plant);
      requireThat(plant && distance(p, plant) <= SPACE_ACTIVITY_RANGE, '走近一些再采摘吧。');
      requireThat(spacePickingTime(world, plant.id) <= now, '刚刚采过了，等它重新长好吧。');
      add(plant.item, 1);
      world.progress.spacePicks ??= {};
      world.progress.spacePicks[plant.id] = spaceNextPick(now);
      break;
    }
    case 'plant-flower':
    case 'water-flower':
    case 'harvest-flower': {
      const index = command.bed;
      const planter = Number.isInteger(index) && FLOWER_BEDS[index];
      requireThat(p.zone === 'flower-house' && planter && distance(p, planter) <= SPACE_ACTIVITY_RANGE, '走近花圃再试试。');
      prepareFlowerBeds(world);
      world.progress.flowerBedsStarted = true;
      if (index >= CLASSIC_BEDS || Object.hasOwn(GARDEN_CROPS, command.crop)) world.progress.gardenStarted = true;
      if (index >= FIRST_EXPANSION || command.crop === 'nemophila') world.progress.flowerMarketStarted = true;
      const bed = world.flowerBeds[index];
      if (command.action === 'plant-flower') {
        requireThat(!bed.crop && Object.hasOwn(FLOWER_CROPS, command.crop), '请选择空花圃和有效的花种。');
        const flower = FLOWER_CROPS[command.crop];
        pay({ ['seed:' + command.crop]: 1 });
        Object.assign(bed, { crop: command.crop, wateredAt: null, durationMs: flower.minutes * 60_000 });
      } else if (command.action === 'water-flower') {
        requireThat(bed.crop && bed.wateredAt == null, '这块花圃现在不需要浇水。');
        bed.wateredAt = now;
      } else {
        requireThat(cropReady(bed, now), '花还没开，再等一会儿吧。');
        add('flower:' + bed.crop, 1);
        grantXp(world, FLOWER_CROPS[bed.crop].xp);
        world.flowerBeds[index] = emptyFlowerBed();
      }
      break;
    }
    case 'make-bouquet': {
      requireThat(p.zone === 'flower-house' && distance(p, FLOWER_BENCH) <= SPACE_ACTIVITY_RANGE, '走近花艺工作台再扎花束吧。');
      const type = command.bouquet ?? 'bouquet';
      requireThat(typeof type === 'string' && Object.hasOwn(BOUQUETS, type), '花束配方不存在。');
      const cost = BOUQUETS[type];
      requireThat(Object.entries(cost).every(([item, count]) => world.inventory[item] >= count),
        type === 'bouquet' ? '需要郁金香和小雏菊各一朵。' : '还缺一些鲜花。');
      pay(cost);
      if (type !== 'bouquet') world.progress.gardenStarted = true;
      add('flower:' + type, 1);
      break;
    }
    case 'send-bouquet': {
      requireThat(p.zone === 'flower-house' && distance(p, FLOWER_BENCH) <= SPACE_ACTIVITY_RANGE, '走近花艺工作台再送花吧。');
      const text = messageText(command.text);
      const type = command.bouquet ?? 'bouquet';
      requireThat(typeof type === 'string' && Object.hasOwn(BOUQUETS, type), '花束配方不存在。');
      requireThat(world.inventory['flower:' + type] > 0, '先扎一束花，再写上留言送出。');
      const recipient = Object.keys(PEOPLE).find(id => id !== actor);
      add('flower:' + type, -1);
      if (type !== 'bouquet') world.progress.gardenStarted = true;
      world.bouquetGifts ??= [];
      world.bouquetGifts.push({ id: command.id, ...(type === 'bouquet' ? {} : {type}), actor, recipient, text, createdAt: now, openedAt: null });
      break;
    }
    case 'receive-bouquet': {
      const gift = world.bouquetGifts?.find(gift => gift.recipient === actor && gift.id === command.gift);
      requireThat(gift, '信箱里找不到这束花。');
      if (gift.openedAt != null) return current;
      gift.openedAt = now;
      break;
    }
    case 'place-bouquet': {
      requireThat(p.zone === 'inside', '先回主屋，再选个地方摆花吧。');
      const gift = world.bouquetGifts?.find(gift => gift.recipient === actor && gift.id === command.gift);
      requireThat(gift?.openedAt != null, '先在信箱收下这束花。');
      requireThat(!gift.furnitureId, '这束花已经摆在主屋了。');
      const item = { id: command.id, item: DISPLAY_BOUQUET, x: command.x, y: command.y, rotation: command.rotation ?? 0 };
      if (bouquetType(gift) !== 'bouquet') item.flowerDesign = bouquetType(gift);
      const problem = placementProblem(world, item);
      requireThat(!problem, problem);
      world.house.furniture.push(item);
      gift.furnitureId = item.id;
      world.progress.bouquetDisplayStarted = true;
      break;
    }
    case 'place': {
      requireThat(p.zone === 'inside' && command.item !== DISPLAY_BOUQUET && Object.hasOwn(FURNITURE, command.item) && (world.inventory['furniture:' + command.item] || 0) > 0, '背包里没有这件家具。');
      const item = { id: command.id, item: command.item, x: command.x, y: command.y, rotation: command.rotation ?? 0 };
      const problem = placementProblem(world, item);
      requireThat(!problem, problem);
      world.house.furniture.push(item); add('furniture:' + command.item, -1); break;
    }
    case 'rearrange': {
      requireThat(p.zone === 'inside', '请先进入小屋。');
      const item = world.house.furniture.find(f => f.id === command.furniture);
      requireThat(item, '这件家具已经收好了，请重新选择。');
      requireThat(sameFurniturePose(item, command.expected), '搭档刚调整过这件家具，请重新选择。');
      const next = { ...item, x: command.x, y: command.y, rotation: command.rotation };
      const problem = placementProblem(world, next, item.id);
      requireThat(!problem, problem);
      Object.assign(item, next);
      break;
    }
    case 'pack': {
      requireThat(p.zone === 'inside', '请先进入小屋。');
      const index = world.house.furniture.findIndex(item => item.id === command.furniture);
      requireThat(index >= 0, '这件家具已经收好了。');
      const [item] = world.house.furniture.splice(index, 1);
      if (item.item === DISPLAY_BOUQUET) {
        const gift = world.bouquetGifts?.find(gift => gift.furnitureId === item.id);
        if (gift) delete gift.furnitureId;
      } else add('furniture:' + item.item, 1);
      break;
    }
    case 'cast': {
      requireThat(onShore(p), '走到湖岸边再抛竿吧。');
      requireThat(!p.fishing || p.fishing.until < now, '鱼漂还在水里。');
      p.fishing = startCast(command.id, now, random);
      world.progress.fishingStarted = true;
      p.lastReel = null;
      break;
    }
    case 'catch': {
      requireThat(command.castId, '钓鱼玩法已更新，请刷新页面后重新抛竿。');
      requireThat(p.fishing?.id === command.castId && onShore(p), '这一竿已经结束了。');
      // A miss is a saved result too. Retrying or mashing cannot recover this cast.
      p.lastReel = resolveReel(p.fishing, command.pressedAt, now);
      if (p.lastReel.fish) recordCatch(world, actor, p.lastReel, now, random);
      p.fishing = null;
      break;
    }
    case 'stock-fish':
    case 'retrieve-fish': {
      const id = command.fish;
      requireThat(world.house.level && p.zone === 'inside', '进小屋后就能照料水族箱。');
      requireThat(typeof id === 'string' && Object.hasOwn(FISH, id), '请选择一种鱼。');
      const key = 'rare:' + id, index = world.aquarium.indexOf(id);
      if (command.action === 'stock-fish') {
        requireThat(index < 0, '水族箱里已经有这款鱼了。');
        requireThat(world.inventory[key] > 0, '背包里没有这款稀有鱼。');
        add(key, -1);
        world.aquarium.push(id);
      } else {
        requireThat(index >= 0, '这条鱼已经回到背包了。');
        world.aquarium.splice(index, 1);
        add(key, 1);
      }
      break;
    }
    case 'sit': { near(BENCH, 3.3); requireThat([0, 1].includes(command.seat) && !Object.entries(world.players).some(([id, player]) => id !== actor && player.zone === 'lakeside' && player.seat === command.seat), '这个座位已经有人啦。'); Object.assign(p, { zone: 'lakeside', seat: command.seat, fishing: null }); break; }
    case 'stand': { requireThat(p.zone === 'lakeside', '已经站起来啦。'); leaveBench(world,actor); break; }
    case 'mood': { requireThat(p.zone === 'lakeside' && MOODS[command.mood], '坐到湖边，再选一片风景吧。'); world.mood = command.mood; break; }
    default: throw new Error('这个操作暂时不支持。');
  }
  if (['build','start-project','contribute','plant'].includes(command.action)) repairPlayerPositions(world);
  world.revision++;
  world.recent.push({ id: command.id, actor, input: JSON.stringify(command) });
  world.recent = world.recent.slice(-256);
  return world;
}
