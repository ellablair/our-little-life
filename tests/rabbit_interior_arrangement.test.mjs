import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../assets/rabbit-village/vendor/three.module.js';
import { InteriorArrangement, rayAt, furnitureHit, draggedPose, viewNudge } from '../assets/rabbit-village/interior-arrangement.mjs';
import { newWorld } from '../assets/rabbit-village/model.mjs';

function fixture() {
  const canvas = new EventTarget(), doc = new EventTarget();
  doc.defaultView = new EventTarget(); canvas.ownerDocument = doc;
  canvas.style = {}; canvas.captured = new Set();
  canvas.setPointerCapture = id => canvas.captured.add(id);
  canvas.hasPointerCapture = id => canvas.captured.has(id);
  canvas.releasePointerCapture = id => canvas.captured.delete(id);
  canvas.getBoundingClientRect = () => ({left:20, top:30, width:800, height:600});
  const scene = new THREE.Scene(), room = new THREE.Group(), players = new THREE.Group();
  scene.add(room, players);
  const light = new THREE.DirectionalLight(); scene.add(light); light.shadow.needsUpdate = false;
  const view = { scene, room, players, renderer:{domElement:canvas}, yaw:Math.PI, pitch:0,
    camera:new THREE.PerspectiveCamera(60,4/3,.1,40), lookControls:{setEnabled(value){this.enabled=value;}} };
  const world = newWorld(); world.house={level:2,site:0,furniture:[{id:'table-one',item:'table',x:3,y:2,rotation:0}]};
  const source = new THREE.Group(); source.userData.furnitureId='table-one'; room.add(source);
  const geometry = new THREE.BoxGeometry(1,1,1), material = new THREE.MeshStandardMaterial();
  const mesh = new THREE.Mesh(geometry, material); mesh.position.y=.5; source.add(mesh);
  source.position.set(4,0,2.5); scene.updateMatrixWorld(true);
  let draft=null,changes=0,allowed=true;
  const options = {world:()=>world,draft:()=>draft,canEdit:()=>allowed,
    select:saved=>{draft={...saved,expected:{x:saved.x,y:saved.y,rotation:saved.rotation}};},changed:()=>{changes++;}};
  const editor = new InteriorArrangement(view,options);
  // Canvas contact textures are browser-tested. Unit tests track the preview's
  // scene/resource ownership without creating a rendering context.
  editor.shade = () => editor.refreshShadows();
  return {view,world,source,geometry,material,light,editor,canvas,options,
    setDraft:value=>{draft=value;},getDraft:()=>draft,setAllowed:value=>{allowed=value;},changes:()=>changes};
}

test('screen rays select visible furniture and respect walls, players and hidden source groups',()=>{
  const camera=new THREE.PerspectiveCamera(60,4/3,.1,40);camera.position.set(0,.5,5);camera.updateMatrixWorld();
  const room=new THREE.Group(), root=new THREE.Group();root.userData.furnitureId='chair';room.add(root);
  const chair=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial());chair.position.y=.5;root.add(chair);
  room.updateMatrixWorld(true);
  const ray=rayAt(camera,{left:20,top:30,width:800,height:600},420,330);
  assert.equal(furnitureHit(ray,[room]).id,'chair');
  root.visible=false;assert.equal(furnitureHit(ray,[room]),null);root.visible=true;
  const wall=chair.clone();wall.position.z=2;room.add(wall);room.updateMatrixWorld(true);
  assert.equal(furnitureHit(ray,[room]),null);wall.visible=false;
  assert.equal(furnitureHit(ray,[room]).id,'chair');
  const players=new THREE.Group(),player=chair.clone();player.position.z=3;players.add(player);players.updateMatrixWorld(true);
  assert.equal(furnitureHit(ray,[room,players]),null);
});

test('perspective dragging snaps the furnishing anchor, caps invalid edges and rejects the horizon',()=>{
  const world=newWorld();world.house.level=2;
  const plane=new THREE.Plane(new THREE.Vector3(0,1,0),-.5),draft={item:'table',rotation:0};
  const ray=new THREE.Ray(new THREE.Vector3(4.6,5,3.2),new THREE.Vector3(0,-1,0));
  assert.deepEqual(draggedPose(ray,plane,{x:.5,y:.5},world,draft),{x:4,y:3});
  ray.origin.x=-5;assert.equal(draggedPose(ray,plane,{x:0,y:0},world,draft).x,-1);
  ray.direction.set(1,0,0);assert.equal(draggedPose(ray,plane,{x:0,y:0},world,draft),null);
  ray.direction.set(1,-.001,0).normalize();assert.equal(draggedPose(ray,plane,{x:0,y:0},world,draft),null);
});

test('nudge controls follow the four camera orientations and remain grid aligned between them',()=>{
  assert.deepEqual(viewNudge(Math.PI,1,0),{x:1,y:0});
  assert.deepEqual(viewNudge(Math.PI,0,-1),{x:0,y:-1});
  assert.deepEqual(viewNudge(0,1,0),{x:-1,y:0});
  assert.deepEqual(viewNudge(Math.PI/2,1,0),{x:0,y:1});
  assert.deepEqual(viewNudge(-Math.PI/2,1,0),{x:0,y:-1});
  assert.deepEqual(viewNudge(Math.PI+.1,1,0),{x:1,y:0});
});

test('preview movement never mutates the save or shared resources and cancellation restores the source',()=>{
  const f=fixture(),{editor,world,source,geometry,material,light}=f;
  const saved=structuredClone(world);let geometryDisposals=0,materialDisposals=0;
  geometry.addEventListener('dispose',()=>geometryDisposals++);material.addEventListener('dispose',()=>materialDisposals++);
  f.setDraft({...world.house.furniture[0]});editor.setActive(true);editor.sync();
  assert.equal(source.visible,false);assert.equal(editor.preview.visible,true);
  assert.notEqual(editor.preview.children[0].material,material);
  assert.equal(editor.preview.children[0].geometry,geometry);
  f.getDraft().x=6;f.getDraft().rotation=1;editor.sync();
  assert.equal(editor.preview.position.x,6.5);assert.equal(editor.preview.rotation.y,Math.PI/2);
  assert.deepEqual(world,saved);assert.equal(light.shadow.needsUpdate,true);
  light.shadow.needsUpdate=false;const preview=editor.preview;editor.sync();
  assert.equal(editor.preview,preview);assert.equal(light.shadow.needsUpdate,false);
  f.setDraft(null);editor.sync();assert.equal(source.visible,true);assert.equal(editor.preview,null);
  assert.equal(geometryDisposals,0);assert.equal(materialDisposals,0);
  editor.setActive(false);light.shadow.needsUpdate=false;editor.sync();assert.equal(light.shadow.needsUpdate,false);
  editor.dispose();
});

test('touch selection, camera dragging, cancellation and lost capture do not leak into one another',()=>{
  const f=fixture(),{editor,view,canvas}=f;
  view.camera.position.set(4,.5,6);view.camera.lookAt(4,.5,2.5);view.camera.updateMatrixWorld();
  editor.setActive(true);assert.equal(view.lookControls.enabled,false);assert.equal(view.pointerLockAllowed,false);
  const event={button:0,pointerId:2,clientX:420,clientY:330,preventDefault(){}};
  editor.down(event);assert.equal(f.getDraft().id,'table-one');assert.equal(canvas.hasPointerCapture(2),true);
  editor.move({...event,pointerId:3,clientX:600});assert.equal(f.changes(),1);
  canvas.dispatchEvent(new Event('pointercancel'));assert.equal(editor.gesture,null);assert.equal(canvas.captured.size,0);
  const pose=structuredClone(f.getDraft());editor.setLooking(true);editor.down(event);assert.equal(editor.gesture,null);
  assert.equal(view.lookControls.enabled,true);assert.deepEqual(f.getDraft(),pose);
  editor.setLooking(false);editor.down({...event,button:2});editor.move({...event,clientX:470,clientY:310});
  assert.ok(view.yaw<Math.PI);assert.deepEqual(f.getDraft(),pose);
  editor.up(event);assert.equal(canvas.captured.size,0);
  f.setAllowed(false);editor.down(event);assert.equal(editor.gesture,null);
  editor.dispose();
});


test('new furniture builds its own preview without borrowing an untagged wall or consuming inventory',()=>{
  const f=fixture(),{view,editor,world}=f;
  const wall=new THREE.Mesh(new THREE.BoxGeometry(2,2,1),f.material);view.room.add(wall);
  let created=0,disposed=0;
  view.roomResources=[];
  const originalResources=view.roomResources;
  view.furnishing=(parent,item)=>{
    assert.equal(item.item,'chair');created++;
    const group=new THREE.Group(),geometry=new THREE.BoxGeometry(1,1,1);
    geometry.addEventListener('dispose',()=>{disposed++;});
    group.add(new THREE.Mesh(geometry,f.material));parent.add(group);
    view.roomResources.push(geometry);
  };
  const saved=structuredClone(world);
  f.setDraft({item:'chair',x:3,y:5,rotation:0});editor.setActive(true);editor.sync();
  assert.equal(created,1);assert.equal(wall.visible,true);assert.equal(editor.source,undefined);
  assert.equal(view.roomResources,originalResources);assert.deepEqual(world,saved);
  editor.sync();assert.equal(created,1);
  editor.clearPreview();assert.equal(disposed,1);assert.equal(wall.visible,true);
  editor.dispose();assert.equal(disposed,1);
});
