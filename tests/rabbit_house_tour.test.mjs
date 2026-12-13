import test from 'node:test';
import assert from 'node:assert/strict';
import { HouseTour, TOUR_ACTOR } from '../assets/rabbit-village/house-tour.mjs';
import { newWorld, roomSize, villageCollision } from '../assets/rabbit-village/model.mjs';

function cottage() {
  const world = newWorld();
  world.house = { level: 1, site: 0, furniture: [{ id: 'bed', item: 'bed', x: 1, y: 1, rotation: 0 }] };
  return world;
}

test('public tours need a built house and leave without changing the world', () => {
  const tour = new HouseTour(), empty = newWorld(), world = cottage();
  assert.equal(tour.enter(empty), false);
  assert.equal(tour.view(empty), empty);
  const before = structuredClone(world);
  assert.equal(tour.enter(world), true);
  const scene = tour.view(world);
  assert.notEqual(scene.players, world.players);
  assert.equal(scene.players[TOUR_ACTOR].spectator, true);
  assert.equal(scene.house, world.house);
  assert.equal(Object.keys(scene.players).length, Object.keys(world.players).length + 1);
  tour.move(world, 1, -1, .05);
  assert.deepEqual(world, before);
  tour.leave();
  assert.equal(tour.active, false);
  assert.equal(tour.view(world), world);
});

test('visitor movement respects furniture and walls without pushing either player', () => {
  const tour = new HouseTour(), world = cottage(), before = structuredClone(world);
  tour.enter(world);
  Object.assign(tour.player, { x: 4.5, y: 1.5 });
  for (let i = 0; i < 100; i++) tour.move(world, -1, 0, .05);
  assert.equal(villageCollision(world, 'inside').blocked(tour.player.x, tour.player.y), false);
  assert.ok(tour.player.x > 3);
  for (let i = 0; i < 200; i++) tour.move(world, 1, 1, .05);
  const { w, h } = roomSize(world);
  assert.ok(tour.player.x <= w - .35 && tour.player.y <= h - .35);
  assert.deepEqual(world, before);
});

test('new furniture updates are visible and the visitor camera moves out of occupied space', () => {
  const tour = new HouseTour(), world = cottage();
  tour.enter(world);
  Object.assign(tour.player, { x: 6, y: 5 });
  const changed = structuredClone(world);
  changed.house.furniture.push({ id: 'sofa', item: 'sofa', x: 5, y: 4, rotation: 0 });
  const scene = tour.view(changed);
  assert.equal(scene.house.furniture.length, 2);
  assert.equal(villageCollision(changed, 'inside').blocked(tour.player.x, tour.player.y), false);
  assert.equal(world.players[TOUR_ACTOR], undefined);
  changed.house.level = 0;
  assert.equal(tour.view(changed), changed);
  assert.equal(tour.active, false);
});

test('paused frames and invalid input cannot jump the visitor through the room', () => {
  const tour = new HouseTour(), world = cottage();
  tour.enter(world);
  const before = { ...tour.player };
  tour.move(world, 1, 0, NaN);
  tour.move(world, 1, 0, -1);
  assert.deepEqual(tour.player, before);
  tour.move(world, 1, 0, 20);
  assert.ok(Math.abs(tour.player.x - before.x) <= .131);
});
