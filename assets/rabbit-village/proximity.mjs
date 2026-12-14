import { NODES, SITES, SHOP, BENCH, FURNITURE, houseDoor, roomSize, distance } from './model.mjs?v=rain-garden-1';
import { onShore } from './fishing-qte.mjs?v=fishbook-20261212';
import {WORKBENCH,cropReady} from './homestead.mjs?v=rain-garden-1';
import { interactionRange } from './gameplay.mjs?v=rain-garden-1';
import { kitchenStation } from './cottage-layout.mjs';
import { CLASSIC_BEDS, SPACE_IDS, FLOWER_BENCH, SPACE_ITEMS, FLOWER_BEDS, villageSpace, spaceExit, spaceEntrance, spacePickingTime } from './village-spaces.mjs?v=rain-garden-1';

export function worldTargets(world, actor) {
  if (!world) return [];
  if (world.players[actor]?.zone === 'inside') return [
    { kind: 'exit', title: '小屋门口', x: roomSize(world).w / 2, y: roomSize(world).h - 1 },
    { kind: 'aquarium', title: '水族箱', x: roomSize(world).w / 2, y: .45 },
    kitchenStation(world),
    ...world.house.furniture.map(item => ({ kind: 'furniture', title: FURNITURE[item.item].name, x: item.x + .5, y: item.y + .5, item })),
  ].filter(Boolean);
  const zone = world.players[actor]?.zone;
  const room = villageSpace(zone);
  if (room) return [
    { ...spaceExit(room), kind: 'exit', title: '返回村庄' },
    ...room.plants.map(plant => ({ ...plant, kind: 'space-plant', title: SPACE_ITEMS[plant.item].name })),
    ...(zone === 'flower-house' ? [
      ...FLOWER_BEDS.map((plot, bed) => ({ ...plot, bed, kind: 'flower-bed', title: (world.localGarden && bed >= CLASSIC_BEDS ? '本机花圃 ' : '花圃 ') + (bed + 1) })),
      { ...FLOWER_BENCH, kind: 'flower-bench', title: '花艺工作台' },
    ] : []),
  ];
  return [
    ...world.plots.map((p, plot) => ({ ...p, kind: 'plot', title: '菜地 ' + (plot + 1), plot })),
    ...NODES.map(n => ({ ...n, kind: 'node', node: n.id, title: n.kind === 'wood' ? '木头' : '石头' })),
    {...WORKBENCH,kind:'workbench',title:'工具台'},
    { ...SHOP, kind: 'shop', title: '种子铺' }, { ...BENCH, kind: 'bench', title: '湖边双人长椅' },
    { kind: 'fish', title: '钓鱼湖岸', x: 20.8, y: 14.8 },
    ...(world.house.level && world.villageSpaces ? SPACE_IDS.map(space => (
      { ...spaceEntrance(world, space), space, kind: 'space-entry', title: villageSpace(space).name }
    )) : []),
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
  if (close(selected) && (selected.kind !== 'fish' || onShore(player))) return selected;
  const reachable = worldTargets(world, actor).filter(t => t.kind !== 'fish' && close(t));
  const entry=reachable.filter(t=>t.kind==='space-entry').sort((a,b)=>distance(player,a)-distance(player,b))[0];
  if(entry)return entry;
  const kitchen=reachable.find(t=>t.kind==='kitchen');
  if(kitchen)return kitchen;
  // Along the centre of the back wall, prefer the tank over a table behind the player.
  const tank=reachable.find(t=>t.kind==='aquarium'&&Math.abs(t.x-player.x)<=1.35);
  if(tank)return tank;
  if (onShore(player)) reachable.push(fish);
  const priority = target => {
    if (target.kind === 'flower-bed') {
      const bed = world.flowerBeds?.[target.bed];
      if (bed?.crop && (bed.wateredAt == null || cropReady(bed, time))) return 2;
    }
    return target.kind === 'space-plant' && spacePickingTime(world, target.id) > time ? 0 : 1;
  };
  return reachable.sort((a, b) => priority(b) - priority(a) || distance(player, a) - distance(player, b))[0] || null;
}

export function promptIcon(intent, target) {
  if(target?.kind==='kitchen')return 'cook';
  if(target?.kind==='aquarium')return 'aquarium';
  if(target?.kind==='node'&&target.node?.startsWith('stone-'))return 'pickaxe';
  return ({ fertilize:'seed',cast: 'fish', catch: 'fish', plant: 'seed', water: 'water', harvest: 'harvest', gather: 'gather', enter: 'house', 'enter-space': 'house', 'make-bouquet': 'harvest', 'water-flower': 'water', 'harvest-flower': 'harvest', exit: 'exit', sit: 'bench', stand: 'exit', build: 'hammer' })[intent.action]
    || ({ fish: 'fish', plot: 'seed', node: 'gather', site: 'hammer', house: 'house', furniture: 'chair', workbench:'hammer','flower-bed':'seed','flower-bench':'harvest',shop: 'shop', bench: 'bench', exit: 'exit' })[target?.kind] || 'hand';
}
