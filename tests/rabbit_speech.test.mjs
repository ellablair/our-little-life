import test from 'node:test';
import assert from 'node:assert/strict';
import { SpeechMessages } from '../assets/rabbit-village/speech-messages.mjs';
import { newWorld } from '../assets/rabbit-village/model.mjs';
import { WorldRenderer } from '../assets/rabbit-village/render-forest-v3.mjs';
import { InteriorView } from '../assets/rabbit-village/interior-forest-v3.mjs';
import * as THREE from '../assets/rabbit-village/vendor/three.module.js';
const E='362587048',B='125933835',line=(id,actor,text,createdAt)=>({id,actor,text,createdAt});

test('opening or refreshing the game seeds history without replaying old speech',()=>{
  const history={messages:[line('old',B,'等你一起玩',1000)]},speech=new SpeechMessages();
  assert.deepEqual(speech.observe(history,E,1500),[]);assert.deepEqual(speech.sample(1500),[]);
  assert.deepEqual(speech.observe(history,E,1600),[]);
  const reopened=new SpeechMessages();assert.deepEqual(reopened.observe(history,E,1700),[]);
});
test('both speakers get accepted bubbles; latest speech replaces only its own speaker',()=>{
  const speech=new SpeechMessages();speech.observe({messages:[]},E,1000);
  const world={messages:[line('ella',E,'我在湖边',1100),line('blair',B,'我来啦 🐟',1200)]},saved=structuredClone(world);
  assert.equal(speech.observe(world,E,1300).length,2);assert.equal(speech.sample(1300).length,2);assert.deepEqual(world,saved);
  world.messages.push(line('ella-next',E,'一起坐坐',2000));speech.observe(world,E,2100);
  assert.deepEqual(speech.sample(2100).map(m=>m.text),['我来啦 🐟','一起坐坐']);
  assert.deepEqual(speech.observe(world,E,2200),[]);assert.deepEqual(speech.sample(8000),[]);
});
test('late snapshots and retries do not restart expired speech; stickers share the same lifetime',()=>{
  const speech=new SpeechMessages();speech.observe({},B,1000);
  const message=line('short',E,'你好',1100),world={messages:[message],memes:[{id:'sticker',actor:B,meme:'hug',createdAt:1200}]};
  assert.equal(speech.observe(world,B,1300).length,2);assert.equal(speech.sample(7100).length,1);assert.deepEqual(speech.sample(7200),[]);
  assert.deepEqual(speech.observe(world,B,9000),[]);assert.deepEqual(speech.sample(9000),[]);
  world.messages.push(line('late',E,'已经过去',1500));assert.deepEqual(speech.observe(world,B,10000),[]);
});
test('sign-out and invalid input clear private speech without exposing it to a visitor',()=>{
  const speech=new SpeechMessages();speech.observe({},E,1000);speech.observe({messages:[line('private',B,'只和你说',1100)]},E,1200);
  speech.observe({},null,1300);assert.deepEqual(speech.sample(1300),[]);
  speech.observe({},E,1400);assert.deepEqual(speech.observe({messages:[line('bad','visitor','x',1500),line('huge',B,'兔'.repeat(241),1500),line('future',B,'太早',20000)]},E,1500),[]);
  assert.deepEqual(speech.sample(1500),[]);
});

test('speech follows map characters and the same cropped-image seats used at the lake',()=>{
  const w=newWorld();Object.assign(w.players[E],{x:10,y:8});Object.assign(w.players[B],{x:12,y:9});
  const renderer={transform:{x:20,y:30,scale:40},seatTransform:{x:-100,y:20,scale:.5,width:1536,height:1024}};
  assert.deepEqual(WorldRenderer.prototype.anchor.call(renderer,w,B,E),{x:500,y:330});
  w.players[B].zone='inside';assert.equal(WorldRenderer.prototype.anchor.call(renderer,w,B,E),null);
  Object.assign(w.players[E],{zone:'lakeside',seat:0});Object.assign(w.players[B],{zone:'lakeside',seat:1});
  assert.deepEqual(WorldRenderer.prototype.anchor.call(renderer,w,E,E),{x:75,y:256.25});
  assert.deepEqual(WorldRenderer.prototype.anchor.call(renderer,w,B,E),{x:162.5,y:256.25});
});

test('first-person speech projects a visible partner and hides self, other rooms, and behind-camera characters',()=>{
  const w=newWorld(),camera=new THREE.PerspectiveCamera(65,800/600,.04,65);camera.position.set(0,1.06,0);camera.updateMatrixWorld();
  const view={camera,host:{clientWidth:800,clientHeight:600}};Object.assign(w.players[E],{zone:'inside',x:0,y:0});Object.assign(w.players[B],{zone:'inside',x:0,y:-3});
  const anchor=InteriorView.prototype.anchor.call(view,w,B,E);assert.equal(anchor.x,400);assert.ok(anchor.y>0&&anchor.y<300);
  assert.equal(InteriorView.prototype.anchor.call(view,w,E,E),null);w.players[B].y=3;assert.equal(InteriorView.prototype.anchor.call(view,w,B,E),null);
  w.players[B].y=-3;w.players[B].zone='outside';assert.equal(InteriorView.prototype.anchor.call(view,w,B,E),null);
});
