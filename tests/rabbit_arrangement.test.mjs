import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCommand, newWorld, placementProblem, footprint, FURNITURE } from '../assets/rabbit-village/model.mjs';
import { createPlacement, turnPlacement } from '../assets/rabbit-village/arrangement.mjs';
import { furnitureView } from '../assets/rabbit-village/furniture-views.mjs';
import { InteriorView } from '../assets/rabbit-village/interior-forest-v5.mjs';
import { COTTAGE, furnitureBounds } from '../assets/rabbit-village/scene-depth.mjs';
import * as THREE from '../assets/rabbit-village/vendor/three.module.js';
const E='362587048',B='125933835';
function fixture(){
  const w=newWorld();
  w.house={level:2,site:0,furniture:[{id:'saved-sofa',item:'sofa',x:3,y:2,rotation:0}]};
  Object.assign(w.players[E],{zone:'inside',x:7,y:8});
  Object.assign(w.players[B],{zone:'inside',x:9,y:8});
  return w;
}
const change=(w,actor,id,detail)=>applyCommand(w,actor,{action:'rearrange',id,furniture:'saved-sofa',expected:{x:3,y:2,rotation:0},...detail});

test('moving a saved item conserves its identity, shared stock and money and safely replays after reconnect',()=>{
  const before=fixture(),copy=structuredClone(before);
  const next=change(before,E,'move-sofa-123',{x:1,y:3,rotation:3});
  assert.deepEqual(before,copy);
  assert.deepEqual(next.house.furniture,[{id:'saved-sofa',item:'sofa',x:1,y:3,rotation:3}]);
  assert.deepEqual(next.inventory,before.inventory);assert.equal(next.coins,before.coins);
  assert.equal(change(next,E,'move-sofa-123',{x:1,y:3,rotation:3}),next);
  assert.throws(()=>change(next,B,'race-sofa-123',{x:6,y:4,rotation:1}),/搭档/);
  assert.throws(()=>change(next,E,'move-sofa-123',{x:2,y:3,rotation:3}),/编号/);
});

test('the same placement rules reject blocked exits, overlapping items and either player atomically',()=>{
  const w=fixture();w.house.furniture.push({id:'table-two',item:'table',x:10,y:3,rotation:1});
  const copy=structuredClone(w);
  for(const pose of [{x:13,y:1,rotation:0},{x:6,y:8,rotation:0},{x:10,y:3,rotation:0},
    {x:7,y:7,rotation:1},{x:9,y:7,rotation:1},{x:2,y:2,rotation:4},{x:NaN,y:1,rotation:0}]){
    assert.throws(()=>change(w,E,'invalid-pose-123',pose));
    assert.deepEqual(w,copy);
  }
  w.house.furniture.push({id:'rug-under',item:'rug',x:1,y:3,rotation:0});
  assert.equal(placementProblem(w,{item:'sofa',x:1,y:3,rotation:0}), '');
  assert.equal(placementProblem(w,{...w.house.furniture[0]},'saved-sofa'), '');
});

test('four rotations keep grid alignment, restore the starting pose and give asymmetric items real reverse views',()=>{
  for(const item of Object.keys(FURNITURE)){
    const world=fixture(),source={id:'turning-item',item,x:4,y:3,rotation:0};
    const draft=createPlacement(world,item,source);
    for(let n=0;n<4;n++){
      const pose={...draft};turnPlacement(draft);
      assert.equal(draft.rotation,(n+1)%4);
      assert.ok(Number.isInteger(draft.x)&&Number.isInteger(draft.y));
      const view=furnitureView(pose);
      assert.ok(view.cell.w>0&&view.cell.h>0);
      if(['bed','chair','shelf','sofa'].includes(item)&&n>=2)assert.equal(view.reverse,true);
      if(n>=2){
        const front={...pose,rotation:n%2};
        assert.deepEqual(furnitureBounds(pose,view.cell),furnitureBounds(front,furnitureView(front).cell));
      }
      const size=footprint(pose);
      assert.deepEqual(size,n%2?{w:FURNITURE[item].h,h:FURNITURE[item].w}:{w:FURNITURE[item].w,h:FURNITURE[item].h});
    }
    assert.equal(draft.x,source.x);assert.equal(draft.y,source.y);
    assert.deepEqual(draft.expected,{x:4,y:3,rotation:0});
  }
});

test('3D reverse views remain centered within their saved, rotated floor area',()=>{
  for(const item of Object.keys(FURNITURE))for(const rotation of [2,3]){
    const v=Object.assign(Object.create(InteriorView.prototype),{resources:[],roomResources:[],materials:new Map(),
      buildingRoom:true,woodTexture:null,clothTexture:null,rugTexture:null,botanical(){},
      p:{curtain:COTTAGE.cream,roof:COTTAGE.sage,leaf:COTTAGE.trim,flower:COTTAGE.rose,butter:COTTAGE.cream}});
    const root=new THREE.Group(),saved={item,x:3,y:4,rotation},size=footprint(saved);
    v.furnishing(root,saved);
    const box=new THREE.Box3().setFromObject(root),extent=box.getSize(new THREE.Vector3());
    assert.ok(extent.x<=size.w+.3&&extent.z<=size.h+.3,item);
    assert.equal(root.children[0].rotation.y,rotation*Math.PI/2);
    for(const r of [...v.resources,...v.roomResources])r.dispose?.();
  }
});
