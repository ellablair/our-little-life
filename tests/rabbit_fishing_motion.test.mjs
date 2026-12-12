import test from 'node:test';
import assert from 'node:assert/strict';
import { FishingMotion,fishingLanding } from '../assets/rabbit-village/fishing-motion.mjs';
import { newWorld,applyCommand } from '../assets/rabbit-village/model.mjs';
const E='362587048',B='125933835';
const start=()=>{const w=newWorld();Object.assign(w.players[E],{x:20.8,y:14.8});Object.assign(w.players[B],{x:21.3,y:16});return w;};
const cast=(w,id=E,time=10000)=>applyCommand(w,id,{action:'cast',id:'fishing-cast-'+id+'-'+time},time,()=>0);

test('the float lands inside water from every usable part of the shore',()=>{
  for(const x of [19.1,20.8,22,26,30.5])for(const y of [5.1,9,14.8,18.9]){const p=fishingLanding({x,y});assert.ok(((p.x-26)/5.3)**2+((p.y-11.5)/6.4)**2<1);assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y));}
});
test('accepted casts animate to a settled float and bite at the authoritative time',()=>{
  const fx=new FishingMotion(),before=start(),after=cast(before),saved=structuredClone(after);fx.observe(before,after,0);
  assert.equal(fx.sample(after,0,10000).casts[0].progress,0);
  const middle=fx.sample(after,325,10325).casts[0];assert.equal(middle.progress,.5);assert.notDeepEqual(middle.bobber,middle.target);
  assert.equal(fx.sample(after,900,12999).casts[0].bite,false);assert.equal(fx.sample(after,901,13000).casts[0].bite,true);
  fx.observe(before,after,1000);assert.equal(fx.sample(after,1100,13100).casts[0].progress,1);
  assert.equal(fx.sample(after,1400,16501).casts.length,0);assert.equal(fx.sample(after,1400,16501).catches.length,0);assert.deepEqual(after,saved);
});
test('restored casts and reduced motion stay settled without replaying a cast',()=>{
  const after=cast(start()),restored=new FishingMotion();restored.observe(null,after,0);assert.equal(restored.sample(after,10,11000).casts[0].progress,1);
  const fx=new FishingMotion();fx.observe(start(),after,0);const a=fx.sample(after,20,11000,true).casts[0],b=fx.sample(after,500,11500,true).casts[0];assert.deepEqual(a,b);assert.deepEqual(a.bobber,a.target);
});
test('both players can fish, but only accepted catches create a brief pickup',()=>{
  const before=start(),one=cast(before),two=cast(one,B),fx=new FishingMotion();fx.observe(before,one,0);fx.observe(one,two,30);assert.equal(fx.sample(two,800,11000).casts.length,2);
  const missed=applyCommand(two,B,{action:'catch',castId:two.players[B].fishing.id,id:'fishing-too-early'},13010);
  const caught=applyCommand(missed,E,{action:'catch',castId:two.players[E].fishing.id,id:'fishing-caught-ella'},13544,()=>.5);
  // One snapshot includes both the partner's miss and Ella's successful reel.
  fx.observe(two,caught,1000);fx.observe(two,caught,1010);
  assert.deepEqual(fx.sample(caught,1100,13600).catches.map(c=>[c.id,c.fishId]),[[E,'minnow']]);
  assert.equal(fx.sample(caught,1200,13200,true).catches[0].showFish,false);assert.equal(fx.sample(caught,1200,13200,true).catches[0].lift,0);
  assert.equal(fx.sample(caught,2400,14000).catches.length,0);
  const left=structuredClone(two);Object.assign(left.players[E],{zone:'inside',fishing:null});const cancel=new FishingMotion();cancel.observe(null,two,0);cancel.observe(two,left,100);assert.equal(cancel.sample(left,200,12000).catches.length,0);
});
