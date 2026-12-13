import { openPosition } from '../assets/rabbit-village/collision.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { applyCommand, distance, houseDoor, newWorld, publicWorld, villageCollision } from '../assets/rabbit-village/model.mjs';
import { kitchenStation } from '../assets/rabbit-village/cottage-layout.mjs';
import { cropDuration, projectQuote } from '../assets/rabbit-village/homestead.mjs';
import { destination, primaryInteraction } from '../assets/rabbit-village/gameplay.mjs';
import { HouseTour, TOUR_ACTOR } from '../assets/rabbit-village/house-tour.mjs';
import { walkingPath } from '../assets/rabbit-village/pathfinding.mjs';
import { worldTargets } from '../assets/rabbit-village/proximity.mjs';
import { FLOWER_BENCH, SPACES, SPACE_IDS, spaceEntrance, spacePickingTime } from '../assets/rabbit-village/village-spaces.mjs';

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

test('all house sites have east flower and southern orchard entrances with walkable round trips', () => {
  const empty = newWorld();
  assert.throws(() => act(empty, 'enter-space', { space: 'orchard' }), /暂时还没开放/);
  for (const site of [0, 1, 2]) {
    let world = owned(site);
    assert.ok(spaceEntrance(world,'flower-house').x > houseDoor(world).x + 2.5);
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

test('flowers and fruit regrow on the server and supplies feed the right rooms', () => {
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
  assert.throws(() => act(world, 'make-bouquet'), /工作台/);
  place(world, E, FLOWER_BENCH,'flower-house');
  world = act(world, 'make-bouquet');
  assert.equal(world.inventory['flower:bouquet'],1);
  assert.equal(world.inventory['flower:tulip'],1);
  world.progress.upgrades.kitchen = 1;
  world.progress.xp = 80;
  place(world, E, kitchenStation(world),'inside');
  world = act(world,'craft',{recipe:'orchardjam'});
  assert.equal(world.inventory['meal:orchardjam'], 1);
  assert.equal(world.inventory['fruit:apple'], 0);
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
