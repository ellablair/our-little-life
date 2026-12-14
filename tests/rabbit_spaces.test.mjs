import { openPosition } from '../assets/rabbit-village/collision.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { applyCommand, distance, houseDoor, newWorld, SHOP, publicWorld, villageCollision } from '../assets/rabbit-village/model.mjs';
import { kitchenStation } from '../assets/rabbit-village/cottage-layout.mjs';
import { cropDuration, projectQuote } from '../assets/rabbit-village/homestead.mjs';
import { destination, primaryInteraction } from '../assets/rabbit-village/gameplay.mjs';
import { HouseTour, TOUR_ACTOR } from '../assets/rabbit-village/house-tour.mjs';
import { walkingPath } from '../assets/rabbit-village/pathfinding.mjs';
import { nearbyTarget, worldTargets } from '../assets/rabbit-village/proximity.mjs';
import { FLOWER_BENCH, FLOWER_BEDS, FLOWER_CROPS, SPACES, SPACE_IDS, spaceEntrance, spacePickingTime } from '../assets/rabbit-village/village-spaces.mjs';

const E = '362587048', B = '125933835', time = 1_000_000;
const place = (world, actor, point, zone = 'outside') => Object.assign(world.players[actor], point, { zone });
const owned = (site = 1) => {
  const world = newWorld();
  Object.assign(world.house, { level: 1, site });
  return world;
};
let sequence = 0;
const act = (world, action, detail = {}, actor = E, now = time) =>
  applyCommand(world, actor, { action, ...detail, id: 'space-test-' + ++sequence }, now);

test('the flower house uses empty lot 1 and both rooms stay reachable with every cottage site', () => {
  const empty = newWorld();
  assert.throws(() => act(empty, 'enter-space', { space: 'orchard' }), /暂时还没开放/);
  for (const site of [0, 1, 2]) {
    let world = owned(site);
    if(site===0)assert.ok(spaceEntrance(world,'flower-house').x>houseDoor(world).x+2.5);
    else assert.deepEqual(spaceEntrance(world,'flower-house'),{x:7.5,y:8.7});
    assert.ok(spaceEntrance(world,'orchard').y > 15);
    assert.throws(() => act(world,'enter-space',{space:'orchard'}),/走近一点/);
    for (const space of SPACE_IDS) {
      const outdoor = villageCollision(world, 'outside', E);
      const target = destination(publicWorld(world, E), E, space, time);
      assert.equal(outdoor.blocked(target.x,target.y), false);
      assert.ok(walkingPath(outdoor,openPosition(outdoor,houseDoor(world)),target,1.5)?.length);
      place(world, E, target);
      place(world, B, { x: target.x, y: target.y + .54 });
      world = act(world, 'enter-space', { space });
      world = act(world, 'enter-space', { space }, B);
      for (const actor of [E, B]) {
        const player = world.players[actor], room = villageCollision(world, space, actor);
        assert.equal(player.zone, space);
        assert.equal(room.blocked(player.x, player.y), false);
        for (const target of worldTargets(publicWorld(world, actor), actor)) {
          assert.ok(walkingPath(room, player, target, 1.4), 'unreachable room target ' + target.title);
        }
      }
      world = act(world, 'exit');
      world = act(world, 'exit', {}, B);
      for (const actor of [E,B]) {
        assert.equal(world.players[actor].zone, 'outside');
        assert.ok(distance(world.players[actor],target)<1);
      }
    }
  }
});

test('orchard fruit still regrows and can be cooked in the cottage', () => {
  let world = owned();
  for (const [zone, room] of Object.entries(SPACES)) {
    for (const [i, plant] of room.plants.entries()) {
      assert.throws(() => act(world,'space-pick',{plant:plant.id}),/走近一些/);
      place(world, E, { x: plant.x + (i ? -.68 : .68), y: plant.y + .19 }, zone);
      place(world, B, world.players[E], zone);
      const target = worldTargets(world, E).find(t=>t.id===plant.id);
      assert.equal(primaryInteraction(world,E,target,time).action,'space-pick');
      world = act(world, 'space-pick', { plant: plant.id });
      assert.equal(world.inventory[plant.item], 1);
      assert.throws(() => act(world, 'space-pick', { plant: plant.id }, B), /重新长好/);
      assert.equal(primaryInteraction(world,E,target,time).enabled,false);
      world = act(world, 'space-pick', { plant: plant.id }, B, spacePickingTime(world,plant.id));
      assert.equal(world.inventory[plant.item], 2);
      place(world,E,{x:13,y:19});
    }
  }
  world.progress.upgrades.kitchen = 1;
  world.progress.xp = 80;
  place(world, E, kitchenStation(world),'inside');
  world = act(world,'craft',{recipe:'orchardjam'});
  assert.equal(world.inventory['meal:orchardjam'], 1);
  assert.equal(world.inventory['fruit:apple'], 0);
});

test('shared flower beds require planting, watering and waiting, then clear for the next round', () => {
  let world = owned();
  world.inventory['flower:tulip']=3;
  world.progress.spacePicks={daisy:time+60_000,apple:time+200_000};
  assert.throws(()=>act(world,'plant-flower',{bed:0,crop:'tulip'}),/走近花圃/);
  place(world,E,spaceEntrance(world,'flower-house'));
  world=act(world,'enter-space',{space:'flower-house'});
  assert.equal(world.flowerBeds.length,12);
  assert.equal(world.inventory['seed:tulip'],2);
  assert.equal(world.inventory['seed:daisy'],2);
  assert.equal(world.inventory['flower:tulip'],3);
  assert.equal(world.progress.spacePicks.apple,time+200_000);

  for(const [index,crop] of ['tulip','daisy'].entries()){
    const {x,y}=FLOWER_BEDS[index];
    place(world,E,{x:x+.55,y:y-.77},'flower-house');
    place(world,B,{x:x-.55,y:y-.77},'flower-house');
    const target=worldTargets(world,E).find(t=>t.bed===index);
    assert.equal(primaryInteraction(world,E,target,time).menu,'flower-seeds');
    assert.throws(()=>act(world,'water-flower',{bed:index}),/不需要浇水/);
    assert.throws(()=>act(world,'plant-flower',{bed:index,crop:'carrot'}),/有效的花种/);
    world=act(world,'plant-flower',{bed:index,crop});
    assert.equal(world.inventory['seed:'+crop],1);
    assert.throws(()=>act(world,'plant-flower',{bed:index,crop},B),/空花圃/);
    assert.equal(primaryInteraction(world,E,target,time).action,'water-flower');
    assert.throws(()=>act(world,'harvest-flower',{bed:index},B,time+200_000),/没开/);
    world=act(world,'water-flower',{bed:index},B);
    assert.throws(()=>act(world,'water-flower',{bed:index}),/不需要浇水/);
    const ripe=time+FLOWER_CROPS[crop].minutes*60_000, original=world.inventory['flower:'+crop]||0;
    assert.match(primaryInteraction(world,E,target,ripe-1).hint,/还需 1 秒/);
    assert.throws(()=>act(world,'harvest-flower',{bed:index},E,ripe-1),/没开/);
    assert.equal(primaryInteraction(world,E,target,ripe).action,'harvest-flower');
    world=act(world,'harvest-flower',{bed:index},B,ripe);
    assert.equal(world.inventory['flower:'+crop],original+1);
    assert.equal(world.flowerBeds[index].crop,null);
    assert.throws(()=>act(world,'harvest-flower',{bed:index},E,ripe),/没开/);
  }
  place(world,E,{x:FLOWER_BENCH.x,y:3.16},'flower-house');
  world=act(world,'make-bouquet');
  assert.equal(world.inventory['flower:bouquet'],1);
  assert.equal(world.inventory['flower:daisy'],0);

  world=act(world,'exit');
  world=act(world,'enter-space',{space:'flower-house'});
  assert.equal(world.inventory['seed:daisy'],1);
  place(world,E,{x:SHOP.x,y:SHOP.y+1});
  world=act(world,'buy',{item:'seed:daisy'});
  assert.equal(world.inventory['seed:daisy'],2);
  place(world,E,world.plots[0]);
  assert.throws(()=>act(world,'plant',{plot:0,crop:'daisy'}),/不能播种/);
});

test('ready and thirsty flowers take priority between nearby planters',()=>{
  let world=owned();
  place(world,E,spaceEntrance(world,'flower-house'));
  world=act(world,'enter-space',{space:'flower-house'});
  place(world,E,{x:2.76,y:4.80},'flower-house');
  assert.equal(nearbyTarget(world,E,null,time).bed,1);
  world=act(world,'plant-flower',{bed:0,crop:'daisy'});
  assert.equal(nearbyTarget(world,E,null,time).bed,0);
  world=act(world,'water-flower',{bed:0});
  assert.equal(nearbyTarget(world,E,null,time).bed,1);
  assert.equal(nearbyTarget(world,E,null,time+60_000).bed,0);
  const chosen=worldTargets(world,E).find(target=>target.bed===1);
  assert.equal(nearbyTarget(world,E,chosen,time+60_000).bed,1);
});

test('a legacy greenhouse upgrade becomes the temperature bed while read-only tours stay local', () => {
  let world = owned();
  world.progress.upgrades.greenhouse = 1;
  world.progress.upgrades.irrigation = 1;
  place(world, E, world.plots[0]);
  world = act(world, 'plant', { plot: 0, crop: 'carrot' });
  assert.equal(cropDuration(world.plots[0]), 96_000);
  assert.equal(projectQuote(world,'greenhouse').name,'建造育苗温床');
  assert.equal(projectQuote(world,'greenhouse').reason,'已经完成');

  const publicSave = publicWorld(world), before = structuredClone(publicSave);
  for (const id of SPACE_IDS) {
    const tour = new HouseTour();
    assert.equal(tour.enter(publicSave,id),true);
    const start = tour.player.y;
    tour.move(publicSave,0,-1,.05);
    assert.ok(tour.player.y<start);
    assert.equal(tour.view(publicSave).players[TOUR_ACTOR].zone,id);
    assert.deepEqual(publicSave,before);
  }
});

test('the flower workbench sells the same flower seeds as the village shop', () => {
  let world = owned();
  world.coins = 7;
  place(world, E, spaceEntrance(world, 'flower-house'));
  world = act(world, 'enter-space', { space: 'flower-house' });
  const tender = { item: 'seed:tulip', quantity: 2 };
  assert.throws(() => act(world, 'buy', tender), /走近花艺工作台/);
  place(world, E, { x: FLOWER_BENCH.x, y: FLOWER_BENCH.y + .6 }, 'flower-house');
  for (const item of ['seed:carrot', 'furniture:chair']) {
    assert.throws(() => act(world, 'buy', { item }), /只卖花种/);
  }
  assert.throws(() => act(world, 'buy', { ...tender, item: 'seed:tulip:invalid' }), /商品不存在/);
  assert.throws(() => act(world, 'buy', { ...tender, quantity: 21 }), /数量无效/);
  world = act(world, 'buy', tender);
  assert.equal(world.inventory['seed:tulip'], 4);
  assert.equal(world.coins, 7 - FLOWER_CROPS.tulip.buy * 2);
  assert.throws(() => act(world, 'buy', tender), /兔兔币/);
  place(world, E, { x: SHOP.x, y: SHOP.y + 1.2 });
  world = act(world, 'buy', { item: 'seed:daisy' });
  assert.equal(world.inventory['seed:daisy'], 3);
  assert.equal(world.coins, 7 - FLOWER_CROPS.tulip.buy * 2 - FLOWER_CROPS.daisy.buy);
});
