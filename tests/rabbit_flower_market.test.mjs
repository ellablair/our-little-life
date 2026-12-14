import test from 'node:test';
import assert from 'node:assert/strict';
import { newWorld, publicWorld, applyCommand, migrateWorld } from '../assets/rabbit-village/model.mjs';
import { SHOP } from '../assets/rabbit-village/village-layout.mjs';
import { FLOWER_BEDS, FLOWER_BENCH, FRESH_FLOWERS, GARDEN_CROPS, emptyFlowerBed, prepareFlowerBeds } from '../assets/rabbit-village/village-spaces.mjs';
import { gardenSnapshot, bedCrops, personalItem, visibleStock, windowAction } from '../assets/rabbit-village/window-garden.mjs';

const E='362587048', B='125933835', t=10_000_000;
const blue='flower:nemophila', packet='seed:nemophila';
const outside={x:SHOP.x,y:SHOP.y+1.2,zone:'outside'};
const at=(w,bed)=>Object.assign(w.players[E],{zone:'flower-house',x:FLOWER_BEDS[bed].x,y:FLOWER_BEDS[bed].y-.75});
const shop=()=>{
  const world=newWorld();
  Object.assign(world.house,{level:1,site:1});
  Object.assign(world.players[E],outside);
  world.coins=200;
  return world;
};
function legacy(start=4){
  const data=new Map(), disk={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const saved=publicWorld(shop(),E);
  delete saved.flowerMarket;
  if(start===4)delete saved.flowerGarden;
  saved.flowerBeds=Array.from({length:start},emptyFlowerBed);
  for(const id of Object.keys(GARDEN_CROPS))if(start===4||id==='nemophila')delete saved.inventory['seed:'+id];
  const read=(actor=E)=>gardenSnapshot(structuredClone(saved),actor,t,disk);
  const act=(w,action,args,time=t)=>windowAction(w,E,{action,...args},time,disk);
  return {read,act,saved,disk};
}

test('old personal plots, flowers, bouquets and timers survive the one-time seed grant',()=>{
  const {read,act,disk,saved}=legacy();
  const beds=Array.from({length:4},emptyFlowerBed);
  beds[2]={crop:'hydrangea',wateredAt:t-34,durationMs:150000};
  disk.setItem('ours-rabbit-window-v1:'+E,JSON.stringify({beds,inventory:{'flower:seaside':2,'flower:rose':3}}));
  const w=read();
  assert.equal(w.flowerBeds.length,12);
  assert.deepEqual(w.flowerBeds.slice(4,8),beds);
  assert.equal(w.flowerBeds[8].crop,'nemophila');
  assert.equal(visibleStock(w)['flower:seaside'],2);
  assert.equal(visibleStock(w)['flower:rose'],3);
  assert.equal(w.localGarden.tickets,20);
  for(const id of Object.keys(GARDEN_CROPS))assert.equal(visibleStock(w)['seed:'+id],2);
  act(w,'buy',{item:packet,quantity:2});
  act(w,'sell',{item:'flower:rose',quantity:2});
  assert.equal(read().localGarden.tickets,26);
  assert.equal(visibleStock(read())[packet],4);
  assert.equal(visibleStock(read())['flower:rose'],1);
  assert.equal(read(B).localGarden.tickets,20);
  assert.equal(visibleStock(read(B))[packet],2);
  assert.equal(w.coins,saved.coins);
  assert.deepEqual(w.inventory,saved.inventory);
});

test('all five fresh flowers and packets trade in the device basket with no shared coin changes',()=>{
  assert.deepEqual(Object.keys(FRESH_FLOWERS),['flower:nemophila','flower:rose','flower:sunflower','flower:hydrangea','flower:lavender']);
  for(const [item,flower] of Object.entries(FRESH_FLOWERS)){
    const {act,read,saved}=legacy(),w=read(),id=item.split(':')[1],seed='seed:'+id;
    assert.ok(flower.buy>flower.sell);
    assert.throws(()=>act(w,'sell',{item}),/不够/);
    assert.throws(()=>act(w,'buy',{item,quantity:0}),/数量/);
    assert.throws(()=>act(w,'buy',{item,quantity:20}),/花券不足/);
    assert.throws(()=>act(w,'buy',{item:item+':x'}),/商品/);
    act(w,'buy',{item});
    assert.equal(visibleStock(w)[item],1);
    assert.equal(w.localGarden.tickets,20-flower.buy);
    act(w,'sell',{item});
    assert.equal(visibleStock(read())[item],0);
    assert.equal(read().localGarden.tickets,20-flower.buy+flower.sell);
    Object.assign(w.players[E],FLOWER_BENCH,{zone:'flower-house'});
    assert.throws(()=>act(w,'buy',{item}),/种子铺/);
    act(w,'buy',{item:seed});
    assert.equal(visibleStock(read())[seed],3);
    assert.equal(act(w,'buy',{item:'seed:daisy'}),undefined);
    assert.equal(w.coins,saved.coins);
    assert.deepEqual(w.inventory,saved.inventory);
  }
});

test('the four outer beds consume one packet, need water and yield one flower after 90 seconds',()=>{
  const {act,read}=legacy();
  let w=read();
  act(w,'buy',{item:packet,quantity:2});
  at(w,8);
  act(w,'harvest-flower',{bed:8});
  for(let bed=8;bed<12;bed++){
    at(w,bed);
    assert.ok(bedCrops(w,bed).nemophila);
    assert.equal(bedCrops(w,0).nemophila,undefined);
    act(w,'plant-flower',{bed,crop:'nemophila'});
    assert.throws(()=>act(w,'harvest-flower',{bed},t+180000),/没开/);
    act(w,'water-flower',{bed});
    w=read();
    at(w,bed);
    assert.throws(()=>act(w,'harvest-flower',{bed},t+89999),/没开/);
    act(w,'harvest-flower',{bed},t+90000);
    assert.throws(()=>act(w,'harvest-flower',{bed},t+90001),/没开/);
  }
  assert.throws(()=>act(w,'plant-flower',{bed:11,crop:'nemophila'}),/花种用完/);
  w=read();
  assert.equal(visibleStock(w)[packet],0);
  assert.equal(visibleStock(w)[blue],5);
  act(w,'sell',{item:blue,quantity:5});
  assert.equal(read().localGarden.tickets,41);
  assert.equal(visibleStock(read())[blue],0);
});

test('the intermediate eight-bed gateway keeps old flower stocks shared',()=>{
  const {act,read}=legacy(8),w=read();
  assert.equal(w.flowerBeds.length,12);
  assert.equal(personalItem(w,'seed:rose'),false);
  assert.equal(personalItem(w,blue),true);
  assert.equal(bedCrops(w,7).nemophila,undefined);
  assert.deepEqual(Object.keys(bedCrops(w,11)),['nemophila']);
  assert.equal(act(w,'buy',{item:'seed:rose'}),undefined);
  act(w,'buy',{item:blue});
  assert.equal(read().localGarden.tickets,13);
});

test('the shared market migrates eight beds once, charges the right price and rejects invalid purchases',()=>{
  const old=shop();
  old.flowerBeds=Array.from({length:8},emptyFlowerBed);
  old.flowerBeds[7]={crop:'rose',wateredAt:t-60,durationMs:120000};
  old.inventory['seed:rose']=0;
  delete old.inventory[packet];
  let w=migrateWorld(old);
  assert.deepEqual(w.flowerBeds.slice(0,8),old.flowerBeds);
  assert.equal(w.inventory['seed:rose'],0);
  assert.equal(w.inventory[packet],2);
  assert.equal(publicWorld(w,E).flowerMarket,true);
  let seq=0;
  const send=(action,item,quantity=1)=>applyCommand(w,E,{action,item,quantity,id:'market-test-'+ ++seq},t);
  for(const [item,flower] of Object.entries(FRESH_FLOWERS)){
    const balance=w.coins;
    w=send('buy',item,2);
    assert.equal(w.coins,balance-flower.buy*2);
    assert.equal(w.inventory[item],2);
    w=send('sell',item,2);
    assert.equal(w.coins,balance-2*(flower.buy-flower.sell));
    assert.equal(w.inventory[item],0);
  }
  w=send('buy',packet);
  prepareFlowerBeds(w);
  assert.equal(migrateWorld(w).inventory[packet],3);
  assert.equal(w.progress.flowerMarketStarted,true);
  assert.throws(()=>send('buy','flower:bouquet'),/商品/);
  assert.throws(()=>send('buy',blue+':x'),/商品/);
  assert.throws(()=>send('buy',blue,21),/数量/);
  Object.assign(w.players[E],FLOWER_BENCH,{zone:'flower-house'});
  assert.throws(()=>send('buy',blue),/只卖花种/);
  assert.equal(send('buy',packet).inventory[packet],4);
});
