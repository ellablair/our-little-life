import { DISPLAY_BOUQUET } from '../assets/rabbit-village/bouquet-display.mjs';
import { furnitureView } from '../assets/rabbit-village/furniture-views.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../assets/rabbit-village/vendor/three.module.js';
import { compareDepth, occluders, furnitureBounds, COTTAGE } from '../assets/rabbit-village/scene-depth.mjs';
import { FURNITURE_CELLS } from '../assets/rabbit-village/cottage-v4/cells.mjs';
import { FURNITURE, footprint } from '../assets/rabbit-village/model.mjs';
import { InteriorView } from '../assets/rabbit-village/interior-forest-v5.mjs';

test('feet determine shared depth order, with stable ties independent of insertion order',()=>{
  const items=[{key:'player:ella',depth:4},{key:'furniture:chair',depth:3},{key:'player:blair',depth:4},{key:'house',depth:8}],saved=structuredClone(items);
  const expected=['furniture:chair','player:blair','player:ella','house'];
  assert.deepEqual([...items].sort(compareDepth).map(x=>x.key),expected);
  assert.deepEqual([...items].reverse().sort(compareDepth).map(x=>x.key),expected);
  assert.deepEqual(items,saved);
});
test('occlusion contours appear only for an intersecting foreground object, including equal-foot ties',()=>{
  const player={x:5,y:6},box={x:4.7,y:4.8,width:1,height:1.6};
  const items=[{key:'player:a',depth:6.13,bounds:box},{key:'player:z',depth:6.13,bounds:box},
    {key:'shelf',depth:7,bounds:box},{key:'behind',depth:5,bounds:box},
    {key:'far',depth:8,bounds:{...box,x:15}}];
  assert.deepEqual(occluders(player,items,'a').map(x=>x.key),['player:z','shelf']);
  assert.deepEqual(occluders(player,items,'z').map(x=>x.key),['shelf']);
});
test('all eight atlas objects keep their floor anchor and valid source cells in both orientations',()=>{
  assert.deepEqual(Object.keys(FURNITURE_CELLS).sort(),Object.keys(FURNITURE).filter(item=>item!==DISPLAY_BOUQUET).sort());
  for(const item of Object.keys(FURNITURE_CELLS))for(const rotation of [0,1]){
    const cell=FURNITURE_CELLS[item][rotation],object={item,rotation,x:3,y:4},f=footprint(object),bounds=furnitureBounds(object,cell);
    assert.ok([cell.x,cell.y,cell.w,cell.h].every(Number.isInteger));
    assert.ok(cell.w>0&&cell.h>0&&cell.x>=0&&cell.y>=0&&cell.x+cell.w<=1024&&cell.y+cell.h<=1024);
    assert.ok(Math.abs(bounds.x+bounds.width/2-(object.x+f.w/2))<1e-9);
    assert.ok(Math.abs(bounds.y+bounds.height-(object.y+f.h-.04))<1e-9);
  }
});
test('the bouquet sprite stays on the floor anchor through all four rotations',()=>{
  for(const rotation of [0,1,2,3]){
    const object={item:DISPLAY_BOUQUET,rotation,x:3,y:4};
    const {cell,standalone}=furnitureView(object),bounds=furnitureBounds(object,cell);
    assert.equal(standalone,'bouquet-display');
    assert.equal(bounds.x+bounds.width/2,3.5);
    assert.ok(Math.abs(bounds.y+bounds.height-4.96)<1e-9);
  }
});
test('3D furniture remains finite, centered and within its saved footprint after rotation',()=>{
  for(const item of Object.keys(FURNITURE))for(const rotation of [0,1]){
    const view=Object.create(InteriorView.prototype);Object.assign(view,{resources:[],roomResources:[],materials:new Map(),buildingRoom:true,
      woodTexture:null,clothTexture:null,rugTexture:null,p:{curtain:COTTAGE.cream,roof:COTTAGE.sage,leaf:COTTAGE.trim,flower:COTTAGE.rose,butter:COTTAGE.cream},
      botanical(){}});
    const root=new THREE.Group(),saved={item,rotation,x:3,y:4},f=footprint(saved);
    view.furnishing(root,saved);const box=new THREE.Box3().setFromObject(root),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
    assert.ok([box.min.x,box.min.y,box.min.z,box.max.x,box.max.y,box.max.z].every(Number.isFinite),item);
    assert.ok(size.x<=f.w+.3&&size.z<=f.h+.3,item+' overhangs its footprint');
    assert.ok(Math.abs(center.x-(saved.x+f.w/2))<.22&&Math.abs(center.z-(saved.y+f.h/2))<.22,item+' is not centered');
    for(const resource of [...view.resources,...view.roomResources])resource.dispose?.();
  }
});
test('rotating a square-footprint chair, lamp or plant does not inflate its visual height',()=>{
  for(const item of ['chair','lamp','plant']){
    const bounds=[0,1].map(rotation=>furnitureBounds({item,rotation,x:3,y:4},FURNITURE_CELLS[item][rotation]));
    assert.equal(bounds[0].height,bounds[1].height);
    assert.ok(bounds.every(b=>b.width<=1.3));
  }
});
