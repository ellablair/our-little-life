import test from 'node:test';
import assert from 'node:assert/strict';
import { newWorld, NODES, SHOP, SITES } from '../assets/rabbit-village/model.mjs';
import { InteractionQueue, targetKey } from '../assets/rabbit-village/interaction-target.mjs';
import { worldTargets } from '../assets/rabbit-village/proximity.mjs';
import { InteriorInteraction, projectedBounds } from '../assets/rabbit-village/interior-interaction.mjs';
import * as THREE from '../assets/rabbit-village/vendor/three.module.js';

const E='362587048';
test('a distant object tap waits for arrival and produces exactly one interaction',()=>{
  const world=newWorld(),queue=new InteractionQueue(),shop=worldTargets(world,E).find(t=>t.kind==='shop');
  queue.request(shop,'outside',world);
  assert.equal(queue.take(world,E,{walking:true}),null);
  Object.assign(world.players[E],{x:SHOP.x,y:SHOP.y+1.1});
  assert.equal(queue.take(world,E,{busy:true}),null);
  assert.equal(queue.take(world,E).kind,'shop');
  assert.equal(queue.take(world,E),null);
});

test('walking cancellation, scene changes and a blocked destination never fire a remote action',()=>{
  const world=newWorld(),queue=new InteractionQueue(),target=worldTargets(world,E).find(t=>t.kind==='shop');
  queue.request(target,'outside',world);queue.cancel();assert.equal(queue.take(world,E),null);
  queue.request(target,'outside',world);world.players[E].zone='inside';assert.equal(queue.take(world,E),null);
  world.players[E].zone='outside';Object.assign(world.players[E],{x:1,y:1});queue.request(target,'outside',world);
  assert.equal(queue.take(world,E),null);assert.equal(queue.pending,null);
});

test('a resource gathered by the other player while walking is not gathered again',()=>{
  const world=newWorld(),queue=new InteractionQueue(),node=NODES[0];
  const target=worldTargets(world,E).find(t=>t.node===node.id);
  queue.request(target,'outside',world);Object.assign(world.players[E],{x:node.x+1,y:node.y});
  world.nodes[node.id]=2000;
  assert.equal(queue.take(world,E,{time:1000}),null);
  assert.equal(queue.pending,null);
});

test('an intended harvest cannot spend seeds if the other player harvests first',()=>{
  const world=newWorld(),queue=new InteractionQueue();world.plots[0].crop='carrot';world.plots[0].wateredAt=1;
  const target=worldTargets(world,E).find(t=>t.plot===0);
  queue.request(target,'outside',world);Object.assign(world.players[E],{x:target.x,y:target.y+1});
  world.plots[0].crop=null;world.plots[0].wateredAt=null;
  assert.equal(queue.take(world,E),null);
  assert.equal(world.inventory['seed:carrot'],6);
});

test('each unbuilt house site keeps its own identity through walking',()=>{
  const world=newWorld(),queue=new InteractionQueue(),site=2;
  const target=worldTargets(world,E).find(t=>t.kind==='site'&&t.site===site);
  queue.request(target,'outside',world);Object.assign(world.players[E],{x:SITES[site].x+2.5,y:SITES[site].y+4.3});
  assert.equal(queue.take(world,E).site,site);
  assert.notEqual(targetKey({kind:'site',site:0}),targetKey(target));
});

test('visitors cannot acquire an interaction through the walking queue',()=>{
  const world=newWorld(),queue=new InteractionQueue();queue.request({kind:'shop',...SHOP},'outside',world);
  assert.equal(queue.take(world,null),null);
});

test('3D contours follow the exact furniture root and release their geometry',()=>{
  const room=new THREE.Group(),table=new THREE.Group();table.userData.furnitureId='table-1';room.add(table);
  const box=new THREE.Mesh(new THREE.BoxGeometry(2,1,1),new THREE.MeshBasicMaterial());table.add(box);
  const interaction=new InteriorInteraction({room});interaction.sync({kind:'furniture',item:{id:'table-1'}});
  assert.equal(interaction.root,table);assert.equal(interaction.lines.length,1);
  const line=interaction.lines[0];let disposed=false;line.geometry.addEventListener('dispose',()=>disposed=true);
  interaction.sync(null);assert.equal(line.parent,null);assert.equal(disposed,true);
  interaction.dispose();box.geometry.dispose();box.material.dispose();
});

test('3D hit regions are clipped to the viewport and disappear behind the camera',()=>{
  const camera=new THREE.PerspectiveCamera(60,1,.1,100);camera.updateMatrixWorld();
  const box=new THREE.Box3(new THREE.Vector3(-1,-1,-5),new THREE.Vector3(1,1,-3));
  const rect=projectedBounds(box,camera,390,390);assert.ok(rect.width>0&&rect.x>=0&&rect.x+rect.width<=390);
  assert.equal(projectedBounds(new THREE.Box3(new THREE.Vector3(-1,-1,3),new THREE.Vector3(1,1,5)),camera,390,390),null);
});
