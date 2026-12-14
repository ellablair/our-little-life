// Player-facing decisions share the authoritative farming and construction rules.
import { CROPS, NODES, SHOP, BENCH, SITES, BUILD_COST, roomSize, houseDoor, distance } from './model.mjs?v=rain-garden-1';
import { WORKBENCH, cropDuration, cropReady, upgrade, itemName, farmRank, projectTarget, RECIPES } from './homestead.mjs?v=rain-garden-1';
import { atKitchen, KITCHEN_RANGE } from './cottage-layout.mjs';
import { bouquetName, CLASSIC_BEDS, BOUQUET_COST, FLOWER_CROPS, SPACE_ACTIVITY_RANGE, SPACE_ENTRY_RANGE, villageSpace, spaceEntrance, spacePickingTime } from './village-spaces.mjs?v=rain-garden-1';
export function cropStatus(plot, time) {
  if (!plot.crop) return 'empty';
  if (plot.wateredAt==null) return 'dry';
  return cropReady(plot,time) ? 'ripe' : 'growing';
}
export function gardenSummary(world, time = Date.now()) {
  const counts = { empty: 0, dry: 0, growing: 0, ripe: 0 };
  for (const plot of world.plots) counts[cropStatus(plot, time)]++;
  return counts;
}
export function missingCost(world, cost) {
  return Object.entries(cost).flatMap(([key, count]) => {
    const missing = Math.max(0, count - (key === 'coins' ? world.coins : world.inventory[key] || 0));
    return missing ? [missing + (' '+itemName(key))] : [];
  }).join('、');
}
export function destination(world, actor, intent, time = Date.now()) {
  const player = world.players[actor] || { x: 16, y: 11 };
  const closest = list => list.sort((a, b) => distance(player, a) - distance(player, b))[0];
  if (world.house.level && world.villageSpaces && villageSpace(intent)) {
    return { ...spaceEntrance(world, intent), space: intent, kind: 'space-entry', title: villageSpace(intent).name };
  }
  if (intent === 'garden') {
    const order = { ripe: 0, dry: 1, empty: 2, growing: 3 };
    return world.plots.map((p, i) => ({ ...p, kind: 'plot', plot: i, title: '菜地 ' + (i + 1) }))
      .sort((a, b) => order[cropStatus(a, time)] - order[cropStatus(b, time)] || distance(player, a) - distance(player, b))[0];
  }
  if(intent==='workbench')return{...WORKBENCH,kind:'workbench',title:'工具台'};
  if(intent==='project')return{...projectTarget(world),kind:'workbench',title:'合建蓝图'};
  if (intent === 'fish') return { kind: 'fish', title: '钓鱼湖岸', x: 20.8, y: 14.8 };
  if (intent === 'lake') return { ...BENCH, kind: 'bench', title: '湖边双人长椅' };
  if (intent === 'shop') return { ...SHOP, kind: 'shop', title: '种子铺' };
  if (intent === 'home') return world.house.level ? { ...houseDoor(world), kind: 'house', title: '我们的小屋' }
    : closest(SITES.map((s, site) => ({ kind: 'site', title: '小屋空地 ' + (site + 1), site, x: s.x + 2.5, y: s.y + 4.7 })));
  if (intent === 'wood' || intent === 'stone') {
    const nodes = NODES.filter(n => n.kind === intent).map(n => ({ ...n, kind: 'node', node: n.id, title: intent === 'wood' ? '木头' : '石头' }));
    return closest(nodes.filter(n => (world.nodes[n.node] || 0) <= time)) || nodes.sort((a, b) => world.nodes[a.node] - world.nodes[b.node])[0];
  }
  return null;
}
const seconds = ms => Math.max(0, Math.ceil(ms / 1000));
const duration = ms => { const n = seconds(ms); return n >= 60 ? Math.floor(n / 60) + ' 分 ' + n % 60 + ' 秒' : n + ' 秒'; };
// Leave one position-update interval so an immediately pressed E is also in range on the server.
export const interactionRange = kind => ({ kitchen: KITCHEN_RANGE, aquarium: 2.5, fish: 1.6, site: 4, house: 2.1, bench: 3.3, node: 2.6, shop: 2.6, workbench:2.8, 'space-entry': SPACE_ENTRY_RANGE - .33, 'space-plant': SPACE_ACTIVITY_RANGE - .33, 'flower-bed': SPACE_ACTIVITY_RANGE - .33, 'flower-bench': SPACE_ACTIVITY_RANGE - .33 })[kind] || 2.2;
export function primaryInteraction(world, actor, target, time = Date.now(), preferredCrop=null) {
  const player = world?.players[actor];
  const result = { label: '互动', hint: '轻点地图上的物品，或选一个想去的地方。', enabled: false, phase: 'idle' };
  if (!world || !player) return { ...result, label: '登录后互动', hint: '访客可以看看；Ella 和 Blair 登录后可以一起玩。' };
  const command = (label, action, detail = {}, hint = '') => ({ ...result, label, action, detail, hint, enabled: true });
  if (player.zone === 'lakeside') return command('站起来', 'stand', {}, '风景可以慢慢看，另一个座位留给你。');
  const fishing = player.fishing;
  if (fishing && time <= fishing.until) {
    if (!fishing.id) return { ...result, label: '等鱼游过', hint: '下一竿试试新玩法。' };
    if (time < fishing.biteAt) return { ...result, label: '等鱼咬钩', hint: '指针进框时收竿，只有一次机会', phase: 'waiting' };
    return { ...command('收竿', 'catch', { castId: fishing.id }), hint: '指针进框时按 E 或点收竿', phase: 'bite' };
  }
  if (!target?.kind) return result;
  const range = interactionRange(target.kind);
  if (player.zone === 'outside' && distance(player, target) > range) return { ...result, label: '走近这里', hint: '自动走到 ' + target.title + '，按 Esc 可停下。', enabled: true, route: target };
  if (target.kind === 'plot') {
    const plot = world.plots[target.plot], state = cropStatus(plot, time);
    if (state === 'empty') {
      const crop = [preferredCrop,...Object.keys(CROPS)].find(id=>CROPS[id]&&farmRank(world)>=CROPS[id].rank&&world.inventory['seed:'+id]>0);
      return crop ? command('种' + CROPS[crop].name, 'plant', { plot: target.plot, crop }, upgrade(world,'irrigation')?'使用 1 颗种子，灌溉会自动浇水。':'使用 1 颗种子，种好后记得浇水。')
        : { ...result, label: '去买种子', hint: '种子用完了，去种子铺补一点。', enabled: true, route: destination(world, actor, 'shop', time) };
    }
    if (state === 'dry') return command('浇水', 'water', { plot: target.plot }, CROPS[plot.crop].name + '刚种下，浇一次水就好。');
    if (state === 'ripe') return command('收获' + CROPS[plot.crop].name, 'harvest', { plot: target.plot }, '已经长好啦，收进我们的背包。');
    if(!plot.fertilized&&(world.inventory['supply:compost']||0)>0)return command('施肥','fertilize',{plot:target.plot},'用 1 份堆肥，提前成熟并多收 1 份。');
    return { ...result, label: '慢慢长大中', hint: CROPS[plot.crop].name + '还需 ' + duration(plot.wateredAt + cropDuration(plot) - time) + '，离开也会继续生长。' };
  }
  if (target.kind === 'node') {
    const remaining = (world.nodes[target.node] || 0) - time;
    return remaining > 0 ? { ...result, label: '材料补充中', hint: duration(remaining) + '后可以再收集，先去种菜或钓鱼吧。' }
      : command('收集' + target.title, 'gather', { node: target.node }, '收集 '+(3+upgrade(world,'tools'))+' 份' + target.title + '，放进共享背包。');
  }
  if (target.kind === 'fish') return command('抛竿', 'cast', {}, '等鱼咬钩，指针进框时收竿。');
  if (target.kind === 'bench') {
    const seat = [0, 1].find(n => !Object.values(world.players).some(p => p.zone === 'lakeside' && p.seat === n));
    return seat == null ? { ...result, label: '长椅坐满啦', hint: '等一只小兔站起来，就能坐下。' } : command('坐在' + (seat ? '右' : '左') + '边', 'sit', { seat }, '两个位置，六片风景。');
  }
  if (target.kind === 'house') return command('进小屋', 'enter', {}, '回家布置一下，也可以切到 3D 第一视角。');
  if (target.kind === 'space-entry') return command('进入' + target.title, 'enter-space', { space: target.space });
  if (target.kind === 'exit') return command(villageSpace(player.zone) ? '返回村庄' : '出门走走', 'exit');
  if (target.kind === 'space-plant') {
    const remaining = spacePickingTime(world, target.id) - time;
    return remaining > 0 ? { ...result, label: '生长中', hint: '再过 ' + duration(remaining) + ' 可以采摘。' }
      : command('采摘' + target.title, 'space-pick', { plant: target.id }, '采下后会继续生长。');
  }
  if (target.kind === 'flower-bed') {
    const bed = world.flowerBeds?.[target.bed];
    const personal=world.localGarden && target.bed >= CLASSIC_BEDS;
    if (!bed?.crop) return { ...result, label: '选花种', hint: personal ? '本机花圃，免费播种后浇一次水。' : '播种后浇一次水。', enabled: true, menu: 'flower-seeds' };
    const { name } = FLOWER_CROPS[bed.crop];
    const state = cropStatus(bed, time), detail = { bed: target.bed };
    if (state === 'dry') return command('给' + name + '浇水', 'water-flower', detail, '刚播种，浇一次水就会开始生长。');
    if (state === 'ripe') return command('采摘' + name, 'harvest-flower', detail, personal ? '开花啦，采进本机花篮。' : '开花啦，采进共享背包。');
    return { ...result, label: '生长中', hint: name + '还需 ' + duration(bed.wateredAt + cropDuration(bed) - time) + ' 开花。' };
  }
  if (target.kind === 'flower-bench') {
    if (world.bouquetInbox) return { ...result, label: '打开花艺工作台', enabled: true, menu: 'bouquet-workshop' };
    const missing = missingCost(world, BOUQUET_COST);
    const hint = '郁金香和小雏菊各一朵，可以扎成一束。';
    return missing ? { ...result, label: '扎花束', hint }
      : command('扎花束', 'make-bouquet', {}, hint);
  }
  if (target.kind === 'aquarium') return { ...result,label:'水族箱',hint:'看看一起钓到的稀有鱼。',enabled:true,menu:'aquarium' };
  if (target.kind === 'kitchen') return { ...result,label:'做便当',hint:'快速制作，或玩一轮备料。',enabled:atKitchen(world,actor),menu:'kitchen' };
  if(target.kind==='workbench')return{...result,label:'打开工具台',hint:'合建蓝图、制作和家园成长，都在这里。',enabled:true,menu:'workbench'};
  if (target.kind === 'shop') return { ...result, label: '打开种子铺', hint: '种子、家具和收获，都在这里交换。', enabled: true, menu: 'shop' };
  if (target.kind === 'furniture') return { ...result, label: '布置小屋', hint: '在小屋工具里选择摆放或收回家具。', enabled: true, menu: 'home' };
  if (target.kind === 'site') {
    const missing = missingCost(world, BUILD_COST);
    return missing ? { ...result, label: '还缺一些材料', hint: '建小屋还差 ' + missing + '。在小屋工具里看看收集路线。' }
      : command('在这里建家', 'build', { site: target.site }, '需要 30 兔兔币、20 木头、10 石头。');
  }
  return result;
}
export function actionFeedback(input) {
  if(input?.action==='eat'&&RECIPES[input.meal]?.effect==='rare-fish')return '稀有鱼加成已生效，稀有款概率 25%，接下来 6 次成功钓获有效。';
  if(input?.action==='rearrange')return '家具的新位置和朝向已保存';
  if (!input) return '';
  if(input.action==='stock-fish')return '已放入水族箱。';
  if(input.action==='retrieve-fish')return '已收回共享背包。';
  if(input.action==='plant-flower')return '花种种下啦，浇一次水就会开始生长。';
  if(input.action==='water-flower')return '浇好水啦，等花慢慢长大。';
  if(input.action==='harvest-flower')return '花已放进共享背包，花圃可以重新播种。';
  if(input.action==='space-pick')return '采摘已放进共享背包。';
  if(input.action==='make-bouquet')return bouquetName(input.bouquet ?? 'bouquet')+'扎好啦，已放进共享背包。';
  if(input.action==='send-bouquet')return '花束和留言已送出。';
  if(input.action==='place-bouquet')return '四季花束已经摆在主屋了。';
  if(input.action==='receive-bouquet')return '花束已收下，可以在信箱里再看。';
  if(input.action==='gather')return '材料已放进共享背包';
  return ({ 'start-project':'合建蓝图已展开，材料可以慢慢投入',contribute:'材料已经投入蓝图','cancel-project':'蓝图已收起，材料都退回共享背包',craft:'制作完成，已经放进共享背包',fertilize:'施好肥啦，这一轮会多收 1 份',deliver:'订单交付啦，报酬和经验已存好',eat:'收获加成已生效，每次收菜多得 1 份，两人共享次数',plant: '种好啦', water: '浇好水啦，等它慢慢长大', harvest: '收获已放进共享背包', cast: '抛好竿啦，留意鱼漂', buy: '买好啦，已放进背包', sell: '卖出成功，兔兔币已存好', build: '我们的小屋建好啦', upgrade: '小屋扩建好啦', enter: '欢迎回家', exit: '出门走走吧', place: '摆好啦，家又暖了一点', pack: '家具已收回背包', sit: '坐下来，和你看一会儿', stand: '走吧，再去村里转转' })[input.action] || '';
}
