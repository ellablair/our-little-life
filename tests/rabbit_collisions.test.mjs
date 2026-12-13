import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCommand, BENCH, GREENHOUSE, houseDoor, movePlayer, newWorld, NODES,
  repairPlayerPositions, SHOP, SPRINKLERS, villageCollision,
} from '../assets/rabbit-village/model.mjs';
import { WORKBENCH } from '../assets/rabbit-village/homestead.mjs';
import { clearMovement, slideMovement } from '../assets/rabbit-village/collision.mjs';
import { walkingPath } from '../assets/rabbit-village/pathfinding.mjs';

const E='362587048', B='125933835';
const setPlayer=(world,actor,x,y,zone='outside')=>Object.assign(world.players[actor],{x,y,zone});

test('village props and planted crops have footprints while empty soil and rugs stay walkable',()=>{
  const world=newWorld();
  world.house={level:1,site:0,furniture:[
    {id:'table',item:'table',x:2,y:2,rotation:1},
    {id:'rug',item:'rug',x:6,y:3,rotation:0},
  ]};
  Object.assign(world.progress.upgrades,{greenhouse:1,tools:1,irrigation:1,kitchen:1});
  world.plots[0].crop='carrot';
  const yard=villageCollision(world,'outside');
  for(const object of [...NODES,SHOP,BENCH,WORKBENCH,GREENHOUSE,...SPRINKLERS,world.plots[0],{x:WORKBENCH.x+1.43,y:WORKBENCH.y+.11},{x:7,y:6}]){
    assert.equal(yard.blocked(object.x,object.y),true,JSON.stringify(object));
  }
  assert.equal(yard.blocked(world.plots[1].x,world.plots[1].y),false);
  assert.equal(yard.blocked(houseDoor(world).x,houseDoor(world).y),false);
  const room=villageCollision(world,'inside');
  assert.equal(room.blocked(2.5,3.6),true);
  assert.equal(room.blocked(3.6,2.5),false);
  assert.equal(room.blocked(6.5,3.5),false);
});

test('the Worker rejects a sweep through a crop or a partner and allows movement in different scenes',()=>{
  const world=newWorld();
  world.plots[0].crop='carrot';
  setPlayer(world,E,5,10.55);
  assert.throws(()=>movePlayer(world,E,{x:5,y:11.45},10000),/走不过去/);
  setPlayer(world,E,14,20);
  setPlayer(world,B,15,20);
  assert.throws(()=>movePlayer(world,E,{x:14.7,y:20},10000),/走不过去/);
  setPlayer(world,B,15,20,'inside');
  assert.equal(movePlayer(world,E,{x:14.7,y:20},10000).x,14.7);
});

test('route segments take a walkable detour and finish within reach of a prop',()=>{
  const world=newWorld();
  const yard=villageCollision(world,'outside',E), start={x:SHOP.x-2,y:SHOP.y}, far={x:SHOP.x+2,y:SHOP.y};
  assert.equal(clearMovement(yard,start,far),false);
  const path=walkingPath(yard,start,far);
  assert.deepEqual(path.at(-1),far);
  assert.ok(path.length>1);
  for(const [i,point] of path.entries())assert.equal(clearMovement(yard,i?path[i-1]:start,point),true);
  const approach=walkingPath(yard,start,SHOP,1.4);
  assert.ok(Math.hypot(approach.at(-1).x-SHOP.x,approach.at(-1).y-SHOP.y)<1.4);
  const beside={x:SHOP.x-1.5,y:SHOP.y+.1};
  assert.deepEqual(slideMovement(yard,beside,{x:SHOP.x-1.3,y:SHOP.y}),{x:beside.x,y:SHOP.y});
});

test('entering, exiting and repairing old overlaps keep both rabbits in reachable space',()=>{
  let world=newWorld();
  world.house={level:1,site:0,furniture:[]};
  const door=houseDoor(world);
  setPlayer(world,E,door.x-.6,door.y);
  setPlayer(world,B,door.x+.6,door.y);
  world=applyCommand(world,E,{id:'collision-enter-e',action:'enter'});
  world=applyCommand(world,B,{id:'collision-enter-b',action:'enter'});
  assert.equal(villageCollision(world,'inside',B).blocked(world.players[B].x,world.players[B].y),false);
  world=applyCommand(world,E,{id:'collision-exit-e',action:'exit'});
  world=applyCommand(world,B,{id:'collision-exit-b',action:'exit'});
  assert.equal(villageCollision(world,'outside',B).blocked(world.players[B].x,world.players[B].y),false);
  setPlayer(world,E,GREENHOUSE.x,GREENHOUSE.y);
  setPlayer(world,B,GREENHOUSE.x,GREENHOUSE.y);
  world.progress.upgrades.greenhouse=1;
  const before={...world.inventory};
  assert.equal(repairPlayerPositions(world),true);
  for(const [actor,player] of Object.entries(world.players))assert.equal(villageCollision(world,player.zone,actor).blocked(player.x,player.y),false);
  assert.deepEqual(world.inventory,before);
});
