import { NODES, SITES, SHOP, BENCH, FURNITURE, houseDoor, roomSize, distance } from './model.mjs?v=homestead-20261212';
import {WORKBENCH} from './homestead.mjs';
import { interactionRange } from './gameplay.mjs?v=homestead-20261212';

export function worldTargets(world, actor) {
  if (!world) return [];
  if (world.players[actor]?.zone === 'inside') return [
    { kind: 'exit', title: '小屋门口', x: roomSize(world).w / 2, y: roomSize(world).h - 1 },
    ...world.house.furniture.map(item => ({ kind: 'furniture', title: FURNITURE[item.item].name, x: item.x + .5, y: item.y + .5, item })),
  ];
  return [
    ...world.plots.map((p, plot) => ({ ...p, kind: 'plot', title: '菜地 ' + (plot + 1), plot })),
    ...NODES.map(n => ({ ...n, kind: 'node', node: n.id, title: n.kind === 'wood' ? '木头' : '石头' })),
    {...WORKBENCH,kind:'workbench',title:'家园建设台'},
    { ...SHOP, kind: 'shop', title: '种子铺' }, { ...BENCH, kind: 'bench', title: '湖边双人长椅' },
    { kind: 'fish', title: '钓鱼湖岸', x: 20.8, y: 14.8 },
    ...(world.house.level ? [{ ...houseDoor(world), kind: 'house', title: '我们的小屋' }]
      : SITES.map((s, site) => ({ kind: 'site', title: '小屋空地 ' + (site + 1), site, x: s.x + 2.5, y: s.y + 4.7 }))),
  ];
}

export function nearbyTarget(world, actor, selected = null, time = Date.now()) {
  const player = world?.players[actor];
  if (!player) return null;
  if (player.zone === 'lakeside') return { ...BENCH, kind: 'bench', title: '湖边双人长椅' };
  const fish = { kind: 'fish', title: '钓鱼湖岸', x: player.x, y: player.y };
  if (player.fishing && time <= player.fishing.until) return fish;
  const close = target => target?.kind && !(target.kind === 'node' && (world.nodes[target.node] || 0) > time) && distance(player, target) <= interactionRange(target.kind);
  // A distant map selection gives a walking route, never a remote action prompt.
  if (close(selected) && !(selected.kind === 'fish' && !(player.x > 19 && player.y > 5 && player.y < 19))) return selected;
  const reachable = worldTargets(world, actor).filter(t => t.kind !== 'fish' && close(t));
  if (player.zone === 'outside' && player.x > 19 && player.y > 5 && player.y < 19) reachable.push(fish);
  return reachable.sort((a, b) => distance(player, a) - distance(player, b))[0] || null;
}

export function promptIcon(intent, target) {
  if(target?.kind==='node'&&target.node?.startsWith('stone-'))return 'pickaxe';
  return ({ fertilize:'seed',cast: 'fish', catch: 'fish', plant: 'seed', water: 'water', harvest: 'harvest', gather: 'gather', enter: 'house', exit: 'exit', sit: 'bench', stand: 'exit', build: 'hammer' })[intent.action]
    || ({ fish: 'fish', plot: 'seed', node: 'gather', site: 'hammer', house: 'house', furniture: 'chair', workbench:'hammer',shop: 'shop', bench: 'bench', exit: 'exit' })[target?.kind] || 'hand';
}
