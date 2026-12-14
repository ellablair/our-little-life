import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCommand, migrateWorld, newWorld, publicWorld, repairPlayerPositions, villageCollision } from '../assets/rabbit-village/model.mjs';
import { BOUQUETS, FLOWER_BEDS, FLOWER_BENCH, GARDEN_CROPS, bouquetType, prepareFlowerBeds } from '../assets/rabbit-village/village-spaces.mjs';
import { interactionRange } from '../assets/rabbit-village/gameplay.mjs';
import { worldTargets } from '../assets/rabbit-village/proximity.mjs';
import { walkingPath } from '../assets/rabbit-village/pathfinding.mjs';
import { furnitureView } from '../assets/rabbit-village/furniture-views.mjs';
import { finishWindowGift, gardenSnapshot, windowAction } from '../assets/rabbit-village/window-garden.mjs';
import { villageAppVersion, VILLAGE_QUERY } from '../assets/rabbit-village/connection-version.mjs';

const E='362587048', B='125933835', time=1_000_000;
let seq=0;
const room=()=>{
  const w=newWorld();
  Object.assign(w.house,{level:1,site:1});
  Object.assign(w.players[E],{zone:'flower-house',x:5.79,y:5.79});
  Object.assign(w.players[B],{zone:'flower-house',x:4.71,y:5.79});
  return w;
};
const act=(w,action,args={},t=time,actor=E)=>applyCommand(w,actor,{action,id:'garden-test-'+ ++seq,...args},t);
const store=()=>{
  const data=new Map();
  return {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
};
const oldView=()=>{
  const w=publicWorld(room(),E);
  delete w.flowerGarden;
  w.flowerBeds=Array.from({length:4},()=>({crop:null,wateredAt:null}));
  return w;
};

test('existing bed timers and seed counts survive the expansion and reloads',()=>{
  const old=room();
  old.flowerBeds=oldView().flowerBeds;
  old.flowerBeds[3]={crop:'tulip',durationMs:90000,wateredAt:time};
  old.inventory['seed:tulip']=11;
  old.inventory['seed:daisy']=0;
  Object.assign(old.players[B],{x:3.66,y:4});
  const w=migrateWorld(old);
  assert.equal(w.flowerBeds.length,12);
  assert.deepEqual(w.flowerBeds.slice(0,4),old.flowerBeds);
  assert.equal(old.flowerBeds.length,4);
  assert.equal(w.inventory['seed:tulip'],11);
  assert.equal(w.inventory['seed:daisy'],0);
  for (const id of Object.keys(GARDEN_CROPS)) assert.equal(w.inventory['seed:'+id],2);
  assert.deepEqual(migrateWorld(w),w);
  assert.equal(repairPlayerPositions(w),true);
  assert.ok(!villageCollision(w,'flower-house',B).blocked(w.players[B].x,w.players[B].y));
  assert.equal(villageAppVersion(new URL('https://example.org/?'+VILLAGE_QUERY)),9);
  assert.equal(villageAppVersion(new URL('https://example.org/?app=7&garden=1')),8);
  assert.equal(villageAppVersion(new URL('https://example.org/?app=7')),7);
});

test('both rabbits can reach every bed, desk and door at actual tap range',()=>{
  const w=room();
  prepareFlowerBeds(w);
  for (const actor of [E,B]) {
    const area=villageCollision(w,'flower-house',actor);
    const targets=worldTargets(w,actor);
    assert.equal(targets.length,14);
    for(const t of targets) {
      assert.ok(walkingPath(area,w.players[actor],t,interactionRange(t.kind)),actor+': '+t.title);
      if(t.kind==='flower-bed')assert.equal(area.blocked(t.x,t.y),true);
    }
  }
});

test('five shared varieties can be bought, grown on the new plots and harvested once',()=>{
  let w=room();
  w.coins=100;
  prepareFlowerBeds(w);
  for (const [i,[crop,def]] of Object.entries(GARDEN_CROPS).entries()) {
    const bed=i+4;
    Object.assign(w.players[E],{x:FLOWER_BENCH.x,y:3.14});
    w=act(w,'buy',{item:'seed:'+crop,quantity:2});
    assert.equal(w.inventory['seed:'+crop],4);
    const {x,y}=FLOWER_BEDS[bed];
    Object.assign(w.players[E],{x,y:y-.76});
    w=act(w,'plant-flower',{crop,bed});
    assert.equal(w.inventory['seed:'+crop],3);
    assert.throws(()=>act(w,'plant-flower',{crop,bed}),/空花圃/);
    w=act(w,'water-flower',{bed});
    const ripe=time+def.minutes*60000;
    assert.throws(()=>act(w,'harvest-flower',{bed},ripe-1),/没开/);
    w=act(migrateWorld(w),'harvest-flower',{bed},ripe);
    assert.equal(w.inventory['flower:'+crop],1);
    assert.throws(()=>act(w,'harvest-flower',{bed},ripe),/没开/);
  }
  assert.equal(w.progress.gardenStarted,true);
  assert.equal(publicWorld(w,E).flowerGarden,true);
});

test('each bouquet spends its own recipe, retains its design and keeps the letter private',()=>{
  assert.equal(Object.keys(BOUQUETS).length,5);
  for(const [bouquet,recipe] of Object.entries(BOUQUETS)){
    let w=room();
    Object.assign(w.players[E],{x:5.25,y:3.22});
    assert.throws(()=>act(w,'make-bouquet',{bouquet}));
    assert.throws(()=>act(w,'make-bouquet',{bouquet:'toString'}));
    Object.assign(w.inventory,recipe);
    w=act(w,'make-bouquet',{bouquet});
    for(const key of Object.keys(recipe))assert.equal(w.inventory[key],0);
    assert.equal(w.inventory['flower:'+bouquet],1);
    const gift='rain-garden-gift-'+bouquet;
    const input={id:gift,action:'send-bouquet',bouquet,text:'花开啦，等你回家。'};
    w=applyCommand(w,E,input,time);
    assert.equal(w.inventory['flower:'+bouquet],0);
    assert.equal(applyCommand(w,E,input,time+20),w);
    assert.throws(()=>act(w,'send-bouquet',{bouquet,text:'又一束'}));
    assert.equal(publicWorld(w,E).bouquetInbox.length,0);
    assert.equal(bouquetType(publicWorld(w,B).bouquetInbox[0]),bouquet);
    w=act(w,'receive-bouquet',{gift},time+50,B);
    Object.assign(w.players[B],{zone:'inside',x:7,y:5});
    w=act(w,'place-bouquet',{gift,x:2,y:2},time+70,B);
    assert.equal(furnitureView(w.house.furniture[0]).standalone, bouquet==='bouquet'?'bouquet-display':'garden-vases');
    assert.equal(JSON.stringify(publicWorld(w)).includes(input.text),false);
  }
});

test('device beds survive old-server snapshots without changing shared balances or the other account',()=>{
  const disk=store();
  const read=actor=>gardenSnapshot(oldView(),actor,time,disk);
  let w=read(E);
  const shared=structuredClone(w.inventory);
  const use=(action,t=time,detail={})=>windowAction(w,E,{action,bed:4,...detail},t,disk);
  Object.assign(w.players[E],{x:3.66,y:3.22});
  use('harvest-flower');
  use('plant-flower',time,{crop:'sunflower'});
  use('water-flower');
  assert.throws(()=>use('harvest-flower',time+89999),/没开/);
  w=read(E);
  assert.equal(w.flowerBeds[4].crop,'sunflower');
  assert.equal(w.flowerBeds[4].wateredAt,time);
  assert.equal(read(B).flowerBeds[4].crop,'rose');
  assert.equal(read(null).localGarden.inventory['flower:rose'],undefined);
  Object.assign(w.players[E],{x:3.66,y:3.22});
  use('harvest-flower',time+90000);
  Object.assign(w.players[E],{x:5.25,y:3.22});
  use('make-bouquet',time+90001,{bouquet:'sunrise'});
  assert.equal(w.localGarden.inventory['flower:sunrise'],1);
  assert.deepEqual(w.inventory,shared);
  const send={action:'send-bouquet',id:'unique-uuid',bouquet:'sunrise',text:'晚安'};
  assert.throws(()=>windowAction(w,E,send,time,disk),/四季花束/);
  w.inventory['flower:bouquet']=1;
  assert.equal(windowAction(w,E,send,time,disk),undefined);
  assert.equal(bouquetType(send),'sunrise');
  assert.equal(send.text,'晚安');
  assert.equal(read(E).localGarden.inventory['flower:sunrise'],1);
  finishWindowGift(w,E,send,disk);
  finishWindowGift(w,E,send,disk);
  assert.equal(read(E).localGarden.inventory['flower:sunrise'],0);
  assert.equal(gardenSnapshot(publicWorld(room(),E),E,time,disk).localGarden,undefined);
});
