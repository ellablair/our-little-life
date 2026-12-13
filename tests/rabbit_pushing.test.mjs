import assert from 'node:assert/strict';
import test from 'node:test';
import { movePlayers, newWorld, pushContact, villageCollision } from '../assets/rabbit-village/model.mjs';

const ella='362587048', blair='125933835', time=10000;
function pair(zone='outside', x=16) {
  const world=newWorld();
  if(zone==='inside')world.house.level=2;
  Object.assign(world.players[ella],{zone,x,y:zone==='inside'?6.8:14,movedAt:time-120});
  Object.assign(world.players[blair],{zone,x:x+.88,y:world.players[ella].y,movedAt:time-120});
  return world;
}
const move=(world,actor,push,now,pressure)=>movePlayers(world,actor,{...world.players[actor],push},now,pressure);

test('input into a partner moves both by the same amount, and ordinary walking stops at contact',()=>{
  const world=pair(), before=structuredClone(world), pressure=new Map();
  const p=world.players[ella], b=world.players[blair];
  assert.equal(pushContact(world,ella,p,.1,0)[0],blair);
  assert.equal(pushContact(world,ella,p,-.1,0),undefined);
  assert.throws(()=>movePlayers(world,ella,{x:p.x+.1,y:p.y},time,pressure),/走不过去/);
  const {players,push}=move(world,ella,{x:1,y:0},time,pressure);
  assert.deepEqual(push,{actor:ella,target:blair});
  assert.ok(players[blair].x>b.x);
  assert.ok(Math.abs((players[blair].x-b.x)-(players[ella].x-p.x))<1e-8);
  assert.deepEqual(world,before);
});

test('furniture and walls stop the pair, and different zones cannot push one another',()=>{
  const world=pair('inside',12.768), pressure=new Map();
  assert.equal(move(world,ella,{x:1,y:0},time,pressure).push,undefined);
  const furniture=pair('inside',8.65);
  furniture.house.furniture=[{id:'sofa',item:'sofa',x:10,y:6,rotation:0}];
  const result=move(furniture,ella,{x:1,y:0},time,pressure);
  const blocked=villageCollision(furniture,'inside');
  assert.equal(blocked.blocked(result.players[blair].x,result.players[blair].y),false);
  assert.ok(result.players[blair].x<=9.57);
  furniture.players[blair].zone='outside';
  assert.equal(move(furniture,ella,{x:1,y:0},time,pressure).push,undefined);
});

test('opposing inputs resist until one player releases or moves away',()=>{
  const world=pair(), pressure=new Map();
  const first=move(world,ella,{x:1,y:0},time,pressure);
  world.players=first.players;
  assert.equal(move(world,blair,{x:-1,y:0},time+120,pressure).push,undefined);
  assert.equal(move(world,ella,{x:1,y:0},time+150,pressure).push,undefined);
  move(world,ella,null,time+180,pressure);
  assert.deepEqual(move(world,blair,{x:-1,y:0},time+220,pressure).push,{actor:blair,target:ella});
});
