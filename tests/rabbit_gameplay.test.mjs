import test from 'node:test';
import assert from 'node:assert/strict';
import { newWorld, applyCommand, BENCH, SHOP } from '../assets/rabbit-village/model.mjs';
import { gardenSummary, primaryInteraction, destination, missingCost } from '../assets/rabbit-village/gameplay.mjs';
const E='362587048',B='125933835',time=1_000_000;
const move=(w,x,y,zone='outside')=>Object.assign(w.players[E],{x,y,zone});
test('garden guidance prioritizes ripe crops, then dry soil, without changing the shared world',()=>{
 const w=newWorld();w.plots[0].crop='carrot';w.plots[0].wateredAt=time-121000;w.plots[1].crop='lettuce';w.plots[2].crop='tomato';w.plots[2].wateredAt=time-1000;
 const before=JSON.stringify(w);assert.deepEqual(gardenSummary(w,time),{ripe:1,dry:1,growing:1,empty:9});assert.equal(destination(w,E,'garden',time).plot,0);assert.equal(JSON.stringify(w),before);
});
test('the primary action follows farming states and produces commands the existing server accepts',()=>{
 let w=newWorld();const target={...w.plots[0],kind:'plot',plot:0,title:'菜地 1'};move(w,target.x,target.y);
 for(const expected of ['plant','water','harvest']){const at=expected==='harvest'?time+121000:time;const intent=primaryInteraction(w,E,target,at);assert.equal(intent.action,expected);assert.equal(intent.enabled,true);w=applyCommand(w,E,{id:'test-'+expected,action:intent.action,...intent.detail},at);}
 assert.equal(w.inventory['crop:carrot'],1);assert.equal(w.inventory['seed:carrot'],5);
});
test('the lakeside primary action stands up instead of changing the scenery',()=>{
 let w=newWorld();Object.assign(w.players[E],{zone:'lakeside',seat:0});w.mood='aurora';const intent=primaryInteraction(w,E,{...BENCH,kind:'bench'},time);assert.equal(intent.action,'stand');w=applyCommand(w,E,{id:'stand-test',action:intent.action},time);assert.equal(w.mood,'aurora');assert.equal(w.players[E].zone,'outside');
});
test('fishing gates the catch window precisely, including late attempts',()=>{
 let w=newWorld();move(w,20.8,14.8);const target={kind:'fish',x:20.8,y:14.8};w=applyCommand(w,E,{id:'cast-test',action:'cast'},time,()=>0);
 assert.equal(primaryInteraction(w,E,target,time+2999).enabled,false);assert.equal(primaryInteraction(w,E,target,time+3000).action,'catch');assert.equal(primaryInteraction(w,E,target,time+6501).action,'cast');
 const reel=primaryInteraction(w,E,target,time+3544);
 w=applyCommand(w,E,{id:'catch-test',action:reel.action,...reel.detail},time+3544,()=>.5);assert.equal(w.inventory['fish:minnow'],1);
 move(w,18.9,14.8);assert.ok(primaryInteraction(w,E,target,time+7000).route,'walk to the valid shore before casting');
});
test('missing resources and seeds explain a next step without spending anything',()=>{
 const w=newWorld();move(w,7.5,8.7);const site={kind:'site',site:0,title:'小屋空地 1',x:7.5,y:8.7};assert.match(missingCost(w,{coins:30,wood:20,stone:10}),/10 兔兔币、20 木头、10 石头/);assert.equal(primaryInteraction(w,E,site,time).enabled,false);
 for(const key of Object.keys(w.inventory))if(key.startsWith('seed:'))w.inventory[key]=0;move(w,5,11);assert.deepEqual(primaryInteraction(w,E,{kind:'plot',plot:0,x:5,y:11},time).route,{...SHOP,kind:'shop',title:'种子铺'});
 assert.equal(primaryInteraction(w,'visitor',site,time).enabled,false);
});
test('gathering guidance skips depleted nodes and seating respects the other rabbit',()=>{
 const w=newWorld();w.nodes['wood-1']=time+300000;assert.notEqual(destination(w,E,'wood',time).node,'wood-1');move(w,BENCH.x,BENCH.y);Object.assign(w.players[B],{zone:'lakeside',seat:0});assert.equal(primaryInteraction(w,E,{...BENCH,kind:'bench'},time).detail.seat,1);
});
