import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../assets/rabbit-village/vendor/three.module.js';
import { InteriorView } from '../assets/rabbit-village/interior-forest-v5.mjs';
import { windowProbe, lightRoom } from '../assets/rabbit-village/cottage-v5/daylight.mjs';
import { surfaceUV, floorUV, wallUV } from '../assets/rabbit-village/cottage-v5/surfaces.mjs';
import { applyCommand, migrateWorld, newWorld } from '../assets/rabbit-village/model.mjs';
import { WORKBENCH } from '../assets/rabbit-village/homestead.mjs';

test('the cottage uses matched colour and relief pairs within its 550 KiB transfer budget',()=>{
  let bytes=0;
  for(const name of ['oak','linen','boards','plaster']){
    const sizes=['','-relief'].map(suffix=>{
      const data=readFileSync(new URL('../assets/rabbit-village/cottage-v5/'+name+suffix+'.webp',import.meta.url));
      bytes+=data.length;
      assert.equal(data.toString('ascii',8,16),'WEBPVP8 ');
      return [data.readUInt16LE(26)&16383,data.readUInt16LE(28)&16383];
    });
    assert.deepEqual(sizes[0],sizes[1]);
    assert.ok(sizes[0][0]>=512&&sizes[0][1]>=384);
  }
  assert.ok(bytes<=550*1024);
});

test('timber runs along the rail and the grain does not stretch with furniture size',()=>{
  for(const length of [1,2,14]){
    const rail=new THREE.BoxGeometry(length,.08,.14);
    surfaceUV(rail,1,2,3);
    const {normal,uv}=rail.attributes;
    const front=Array.from({length:uv.count},(_,i)=>i).filter(i=>normal.getZ(i)===1);
    const span=values=>Math.max(...values)-Math.min(...values);
    assert.ok(Math.abs(span(front.map(i=>uv.getX(i)))-length)<1e-5);
    assert.ok(Math.abs(span(front.map(i=>uv.getY(i)))-.08)<1e-5);
    rail.dispose();
  }
});

test('rotated rugs and both floor sizes share world-space contact shadows without replacing UVs',()=>{
  for(const [w,h] of [[10,8],[14,10]]){
    const rug=new THREE.BoxGeometry(1.92,.026,1.92);
    const before=rug.attributes.uv.array.slice();
    const transform=new THREE.Matrix4().makeRotationY(Math.PI/2).setPosition(3,0,4);
    floorUV(rug,transform,w,h);
    const {uv,uv1,position}=rug.attributes;
    assert.deepEqual(uv.array,before);
    for(let i=0;i<uv.count;i++){
      assert.ok(Math.abs(uv1.getX(i)*w-(3+position.getZ(i)))<1e-5);
      assert.ok(Math.abs((1-uv1.getY(i))*h-(4-position.getX(i)))<1e-5);
    }
    const wall=new THREE.BoxGeometry(.16,2.9,h);
    wallUV(wall,new THREE.Matrix4().makeTranslation(0,1.45,h/2),w,h,false);
    assert.ok(wall.attributes.uv1.array.every(Number.isFinite));
    rug.dispose();wall.dispose();
  }
});

test('the window probe includes HDR highlights and cached furniture light excludes the ceiling',t=>{
  const probe=windowProbe();
  assert.equal(probe.colorSpace,THREE.LinearSRGBColorSpace);
  assert.equal(probe.mapping,THREE.EquirectangularReflectionMapping);
  assert.ok(probe.image.data.some(value=>THREE.DataUtils.fromHalfFloat(value)>2));
  probe.dispose();
  for(const coarse of [false,true]){
    for(const [w,h] of [[10,8],[14,10]]){
      const sun=new THREE.DirectionalLight(), scene=new THREE.Scene(), room=new THREE.Group();
      const shelf=new THREE.Group(), ceiling=new THREE.Group();
      shelf.name='furniture:shelf';room.add(shelf,ceiling);
      scene.add(sun,sun.target,new THREE.HemisphereLight(),room);
      const resources=[];
      lightRoom({scene,room,roomResources:resources,renderer:{capabilities:{maxTextureSize:4096}}},w,h,coarse);
      const fill=room.children.find(o=>o.isDirectionalLight);
      assert.ok(fill.shadow.camera.layers.test(shelf.layers));
      assert.ok(!fill.shadow.camera.layers.test(ceiling.layers));
      assert.ok(resources.includes(fill.shadow));
      assert.equal(fill.shadow.autoUpdate,false);
      assert.equal(sun.shadow.needsUpdate,true);
      assert.equal(sun.shadow.mapSize.x,coarse?1024:2048);
      scene.updateMatrixWorld(true);
      for(const light of [sun,fill]){
        light.shadow.updateMatrices(light);
        for(const x of [0,w])for(const y of [0,2.95])for(const z of [0,h]){
          const point=new THREE.Vector3(x,y,z).project(light.shadow.camera);
          assert.ok(point.toArray().every(v=>Math.abs(v)<=1),'room outside shadow frustum');
        }
        light.shadow.dispose();
      }
    }
  }
});

test('looking around reuses the canvas size and shadows refresh when the second player enters or leaves',()=>{
  const house={level:1,furniture:[]},players={a:{x:5,y:7},b:{zone:'outside'}};
  const size={width:800,height:400};
  let resizes=0;
  const view=Object.assign(Object.create(InteriorView.prototype),{
    models:new Map(),signature:JSON.stringify(house),host:{getBoundingClientRect:()=>size},
    camera:new THREE.PerspectiveCamera(),renderer:{setSize:()=>resizes++,render(){}},
    sunShadow:{needsUpdate:false},yaw:0,pitch:0
  });
  for(const [zone,expected] of [['outside',false],['inside',true],['outside',true],['outside',false]]){
    players.b.zone=zone;view.sunShadow.needsUpdate=false;
    view.draw({house,players},'a',0);
    assert.equal(view.sunShadow.needsUpdate,expected);
  }
  assert.equal(resizes,1);
  size.width=400;view.draw({house,players},'a',1);
  assert.equal(resizes,2);assert.equal(view.camera.aspect,1);
});

test('a saved kitchen appears in a cottage already open when the other player builds it',()=>{
  const ella='362587048',blair='125933835';
  let world=newWorld();
  world.house={level:1,site:0,furniture:[]};
  world.coins=120;
  Object.assign(world.inventory,{stone:20,'material:plank':12});
  Object.assign(world.progress,{xp:90});
  Object.assign(world.players[blair],WORKBENCH);
  Object.assign(world.players[ella],{zone:'inside',x:5,y:6});
  const roomBuilds=[];
  const view=Object.assign(Object.create(InteriorView.prototype),{
    models:new Map(),host:{getBoundingClientRect:()=>({width:800,height:400})},
    camera:new THREE.PerspectiveCamera(),renderer:{setSize(){},render(){}},yaw:0,pitch:0,
    rebuild(state){roomBuilds.push(state.progress.upgrades.kitchen||0);}
  });
  view.draw(world,ella,0);
  world=applyCommand(world,blair,{id:'kitchen-test-blueprint',action:'start-project',project:'kitchen'},100);
  view.draw(world,ella,10);
  world=applyCommand(world,blair,{id:'kitchen-test-build',action:'contribute'},200);
  world=migrateWorld(JSON.parse(JSON.stringify(world)));
  view.draw(world,ella,20);
  view.draw(world,ella,30);
  assert.deepEqual(roomBuilds,[0,1]);
  assert.equal(world.house.furniture.length,0);
});
