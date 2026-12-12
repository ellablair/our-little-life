import test from 'node:test';
import assert from 'node:assert/strict';
import { GatherEffects } from '../assets/rabbit-village/gather-effects.mjs';
import { newWorld, applyCommand } from '../assets/rabbit-village/model.mjs';
const E='362587048';

test('collection feedback follows accepted shared-world changes without mutating saves',()=>{
  const fx=new GatherEffects(),before=newWorld();Object.assign(before.players[E],{x:16,y:8});
  fx.observe(null,before,0);assert.deepEqual(fx.sample(0),[]);
  assert.throws(()=>applyCommand(before,E,{id:'invalid-gather-test',action:'gather',node:'stone-1'},1000),/走近/);
  fx.observe(before,before,100);assert.deepEqual(fx.sample(100),[]);
  const after=applyCommand(before,E,{id:'collect-gather-test',action:'gather',node:'wood-2'},1000),saved=structuredClone(after);
  fx.observe(before,after,200);fx.observe(before,after,230);
  assert.equal(fx.sample(300).length,1);assert.equal(fx.sample(300)[0].kind,'wood');
  assert.equal(after.inventory.wood,before.inventory.wood+3);assert.deepEqual(after,saved);
  fx.observe(after,{...after,revision:after.revision+1},400);assert.equal(fx.sample(400).length,1);
});

test('overlapping wood and stone effects expire independently and return to idle',()=>{
  const fx=new GatherEffects(),before=newWorld(),wood={...before,nodes:{'wood-2':301000}},stone={...wood,nodes:{...wood.nodes,'stone-2':302000}};
  fx.observe(before,wood,0);fx.observe(wood,stone,30);
  assert.equal(fx.sample(50).length,2);assert.ok(fx.sample(50).every(e=>e.chips.length===6));
  assert.equal(fx.sample(1400).length,1);assert.deepEqual(fx.sample(1430),[]);assert.deepEqual(fx.effects,[]);
});

test('reduced motion shows a stationary confirmation without flying chips',()=>{
  const fx=new GatherEffects(),before=newWorld(),after={...before,nodes:{'stone-2':301000}};
  fx.observe(before,after,0);
  for(const time of [0,500,1300]){const [effect]=fx.sample(time,true);assert.equal(effect.kind,'stone');assert.equal(effect.alpha,1);assert.equal(effect.lift,0);assert.deepEqual(effect.chips,[]);}
  assert.deepEqual(fx.sample(1400,true),[]);
});
