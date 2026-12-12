import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../assets/rabbit-village/vendor/three.module.js';
import { InteriorView } from '../assets/rabbit-village/interior-forest-v5.mjs';
import { batchFurniture, leafGeometry } from '../assets/rabbit-village/cottage-v5/geometry.mjs';
import { cottageGarden } from '../assets/rabbit-village/cottage-v5/garden.mjs';
import { FURNITURE } from '../assets/rabbit-village/model.mjs';
import { COTTAGE as C } from '../assets/rabbit-village/scene-depth.mjs';

function view(){return Object.assign(Object.create(InteriorView.prototype),{
  resources:[],roomResources:[],materials:new Map(),buildingRoom:true,
  woodTexture:null,clothTexture:null,rugTexture:null,room:new THREE.Group(),
  windowMaterial:new THREE.MeshBasicMaterial(),p:{curtain:C.cream,roof:C.sage,leaf:C.trim,flower:C.rose,butter:C.cream},botanical(){}
});}
const dispose=v=>{for(const resource of [...v.resources,...v.roomResources])resource.dispose?.();v.windowMaterial?.dispose();};

test('static detail batching preserves transformed geometry, normals, material and shadows',()=>{
  const root=new THREE.Group(),nested=new THREE.Group(),material=new THREE.MeshStandardMaterial(),resources=[];
  root.position.set(4,1,2);root.rotation.y=.8;root.add(nested);nested.rotation.z=.2;
  for(let i=0;i<2;i++){
    const geometry=new THREE.BoxGeometry(1,1,1);resources.push(geometry);
    const mesh=new THREE.Mesh(geometry,material);mesh.position.set(i*2,1,0);mesh.castShadow=mesh.receiveShadow=true;nested.add(mesh);
  }
  const before=new THREE.Box3().setFromObject(root);batchFurniture(root,resources);const after=new THREE.Box3().setFromObject(root);
  assert.ok(before.min.distanceTo(after.min)<1e-6&&before.max.distanceTo(after.max)<1e-6);
  let meshes=0;root.traverse(m=>{if(m.isMesh){meshes++;assert.equal(m.material,material);assert.ok(m.castShadow&&m.receiveShadow);
    assert.ok([...m.geometry.attributes.normal.array].every(Number.isFinite));}});
  assert.equal(meshes,1);assert.equal(resources.length,1);
  resources.forEach(r=>r.dispose());material.dispose();
});

test('all detailed furniture stays within a small draw and geometry budget in either orientation',()=>{
  let triangles=0,draws=0;
  for(const item of Object.keys(FURNITURE))for(const rotation of [0,1]){
    const v=view(),root=new THREE.Group(),saved={item,rotation,x:3,y:4},copy=structuredClone(saved);v.furnishing(root,saved);
    let calls=0,faces=0;root.traverse(m=>{if(m.isMesh){calls++;faces+=(m.geometry.index?.count||m.geometry.attributes.position.count)/3;
      for(const name of ['position','normal','uv'])assert.ok([...m.geometry.getAttribute(name).array].every(Number.isFinite),item+' '+name);
    }});
    assert.ok(calls<=13,item+' uses too many detail draws');assert.ok(faces<10000,item+' is too dense');
    assert.deepEqual(saved,copy);triangles+=faces;draws+=calls;dispose(v);
  }
  assert.ok(triangles<90000&&draws<150);
});

test('windows retain their frames but do not put a flat scenery image in the opening',()=>{
  const v=view();v.window(2);v.window(12);let paintedPanes=0;
  v.room.traverse(mesh=>{if(mesh.isMesh&&mesh.material===v.windowMaterial)paintedPanes++;});
  assert.equal(paintedPanes,0);assert.ok(v.room.children.length>20);dispose(v);
});

test('both windows share one curved distant vista with true near geometry and bounded exterior cost',()=>{
  for(const width of [10,14]){
    const v=view(),{group}=cottageGarden(v,width,null);
    assert.equal(group.getObjectByName('distant-lakeshore').geometry.type,'CylinderGeometry');
    const near=group.getObjectByName('tree-branches'),far=group.getObjectByName('distant-lakeshore');
    assert.ok(near.isInstancedMesh&&near.count>100);assert.ok(far.material.side===THREE.BackSide);
    assert.ok(group.children.length<=12,'exterior draw budget');let faces=0;
    group.traverse(m=>{if(m.isMesh){faces+=(m.geometry.index?.count||m.geometry.attributes.position.count)/3*(m.count||1);
      if(m.isInstancedMesh)assert.ok([...m.instanceMatrix.array].every(Number.isFinite));}});
    assert.ok(faces<110000);dispose(v);
  }
});

test('near leaves have finite curved surfaces and sideways movement produces stronger near parallax',()=>{
  const geometry=leafGeometry();assert.ok([...geometry.attributes.normal.array].every(Number.isFinite));
  assert.ok(geometry.attributes.position.array.some((value,i)=>i%3===2&&value>.1));
  const vertices=geometry.attributes.position,index=geometry.index;
  for(let i=0;i<index.count;i+=3){
    const a=new THREE.Vector3().fromBufferAttribute(vertices,index.getX(i)),b=new THREE.Vector3().fromBufferAttribute(vertices,index.getX(i+1)),c=new THREE.Vector3().fromBufferAttribute(vertices,index.getX(i+2));
    assert.ok(b.sub(a).cross(c.sub(a)).length()>1e-8,'leaf tips must not produce zero-area faces');
  }
  const camera=new THREE.PerspectiveCamera(65,1.8,.04,120);camera.position.set(7,1.06,2);camera.lookAt(7,1.06,-50);camera.updateMatrixWorld();
  const near=new THREE.Vector3(7,2,-5),far=new THREE.Vector3(7,2,-70),a=near.clone().project(camera),b=far.clone().project(camera);
  camera.position.x+=.6;camera.updateMatrixWorld();
  const nearShift=Math.abs(near.clone().project(camera).x-a.x),farShift=Math.abs(far.clone().project(camera).x-b.x);
  assert.ok(nearShift>farShift*5);geometry.dispose();
});
