import test from 'node:test';
import assert from 'node:assert/strict';
import { newWorld, SHOP, BENCH, NODES } from '../assets/rabbit-village/model.mjs';
import { nearbyTarget } from '../assets/rabbit-village/proximity.mjs';
import { primaryInteraction } from '../assets/rabbit-village/gameplay.mjs';
const E='362587048';
test('a fishing prompt appears along the usable shoreline and disappears inland',()=>{
 const w=newWorld(),p=w.players[E];Object.assign(p,{x:20,y:8});const target=nearbyTarget(w,E);assert.equal(target.kind,'fish');assert.equal(primaryInteraction(w,E,target).action,'cast');
 Object.assign(p,{x:13,y:19});assert.notEqual(nearbyTarget(w,E)?.kind,'fish');assert.equal(nearbyTarget(w,'visitor'),null);
 p.fishing={biteAt:1000,until:5000};assert.equal(nearbyTarget(w,E,null,2000).kind,'fish');assert.notEqual(nearbyTarget(w,E,null,6000)?.kind,'fish');
});
test('distant selections never expose remote actions; arrival changes the available function',()=>{
 const w=newWorld(),p=w.players[E],far={...SHOP,kind:'shop',title:'种子铺'};assert.notEqual(nearbyTarget(w,E,far)?.kind,'shop');Object.assign(p,SHOP);assert.equal(nearbyTarget(w,E,far).kind,'shop');
 Object.assign(p,{x:5,y:11});assert.equal(nearbyTarget(w,E).kind,'plot');Object.assign(p,BENCH);assert.equal(nearbyTarget(w,E).kind,'bench');
});
test('cottage and lakeside controls follow the scene instead of retaining outside targets',()=>{
 const w=newWorld(),p=w.players[E];Object.assign(p,{zone:'inside',x:5,y:7});assert.equal(nearbyTarget(w,E).kind,'exit');
 Object.assign(p,{x:1,y:1});assert.equal(nearbyTarget(w,E),null);Object.assign(p,{zone:'lakeside',seat:0});assert.equal(primaryInteraction(w,E,nearbyTarget(w,E)).action,'stand');
});
test('depleted wood and stone lose their prompt until ready, including selected nodes',()=>{
 const time=1_000_000;
 for(const node of NODES){
  const w=newWorld(),target={...node,kind:'node',node:node.id};Object.assign(w.players[E],{x:node.x,y:node.y});
  assert.equal(nearbyTarget(w,E,null,time).node,node.id);
  w.nodes[node.id]=time+300000;const saved=JSON.stringify(w);
  for(const selected of [null,target]){
   assert.notEqual(nearbyTarget(w,E,selected,time)?.node,node.id);
   assert.notEqual(nearbyTarget(w,E,selected,time+299999)?.node,node.id);
   assert.equal(nearbyTarget(w,E,selected,time+300000).node,node.id);
  }
  assert.equal(JSON.stringify(w),saved);
 }
});
