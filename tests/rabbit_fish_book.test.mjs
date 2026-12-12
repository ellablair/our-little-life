import test from 'node:test';
import assert from 'node:assert/strict';
import {FISH, applyCommand, newWorld, migrateWorld, publicWorld, roomSize, SHOP} from '../assets/rabbit-village/model.mjs';
import {RARE_CHANCE, rollSpecies} from '../assets/rabbit-village/fish-species.mjs';
import {itemName,salePrice} from '../assets/rabbit-village/homestead.mjs';
import {nearbyTarget} from '../assets/rabbit-village/proximity.mjs';
import {primaryInteraction} from '../assets/rabbit-village/gameplay.mjs';
import {createFishBook} from '../assets/rabbit-village/fish-book.mjs';

const ella='362587048', blair='125933835';
let seq=0;
function act(w,actor,action,detail={},time=1000,roll=.5){
  return applyCommand(w,actor,{id:'fish-command-'+(++seq),action,...detail},time,()=>roll);
}
function land(w,actor,roll,colour,now){
  const cast=act(w,actor,'cast',{},now,roll);
  const {id:castId,biteAt,until,center}=cast.players[actor].fishing;
  const pressedAt=Math.round(biteAt+(until-biteAt)*center/2);
  return act(cast,actor,'catch',{castId,pressedAt,rare:colour>=RARE_CHANCE,fish:'forged'},pressedAt,colour);
}
function lake(){
  const w=newWorld();
  for(const p of Object.values(w.players))Object.assign(p,{x:20.8,y:14.8});
  return w;
}

test('all nine species have exact encounter weights, individual special forms and server rolls',()=>{
  const draws=Array.from({length:100},(_,i)=>rollSpecies(()=>(i+.5)/100));
  assert.equal(new Set(draws).size,9);
  assert.equal(new Set(Object.values(FISH).map(f=>f.rareName)).size,9);
  for(const [id,fish] of Object.entries(FISH)){
    assert.equal(draws.filter(f=>f===id).length,fish.weight);
    const roll=(draws.indexOf(id)+.5)/100;
    let w=land(lake(),ella,roll,RARE_CHANCE,0);
    const when=w.fishBook[id][ella].firstAt;
    w=land(w,ella,roll,RARE_CHANCE-.001,10000);
    w=land(w,blair,roll,0,20000);
    assert.equal(w.inventory['fish:'+id],1);
    assert.equal(w.inventory['rare:'+id],2);
    assert.equal(salePrice('rare:'+id),0);
    assert.equal(itemName('rare:'+id),fish.rareName);
    assert.deepEqual(w.fishBook[id][ella],{count:2,rare:1,firstAt:when});
    assert.equal(w.fishBook[id][blair].rare,1);
    assert.equal(w.fishBook[id][blair].count,1);
    assert.deepEqual(publicWorld(w,blair).fishBook,publicWorld(w,ella).fishBook);
    assert.equal(publicWorld(w).fishBook,undefined);
  }
});

test('rare variants are protected from sales and orders, and only one per species can live in the tank',()=>{
  let w=land(land(lake(),ella,0,0,0),blair,0,0,10000);
  const record=structuredClone(w.fishBook);
  Object.assign(w.players[ella],SHOP);
  assert.throws(()=>act(w,ella,'sell',{item:'rare:minnow'}));
  const order=w.progress.orders.find(o=>o.items['fish:minnow']);
  assert.throws(()=>act(w,ella,'deliver',{order:order.id}));
  assert.equal(w.inventory['rare:minnow'],2);
  assert.throws(()=>act(w,ella,'stock-fish',{fish:'minnow'}));
  Object.assign(w.house,{level:1,site:0});
  w.players[ella].zone='inside';
  for(const fish of ['toString','__proto__','arowana',['minnow']])assert.throws(()=>act(w,ella,'stock-fish',{fish}));
  w=act(w,ella,'stock-fish',{fish:'minnow'});
  assert.throws(()=>act(w,ella,'stock-fish',{fish:'minnow'}));
  assert.deepEqual(w.aquarium,['minnow']);
  assert.equal(w.inventory['rare:minnow'],1);
  w=act(migrateWorld(JSON.parse(JSON.stringify(w))),ella,'retrieve-fish',{fish:'minnow'});
  assert.equal(w.inventory['rare:minnow'],2);
  assert.deepEqual(w.fishBook,record);
});

test('old saves credit only proven catches and never double-count across reloads or sales',()=>{
  const old=lake();
  delete old.fishBook;delete old.aquarium;
  old.inventory['fish:minnow']=7;
  old.players[ella].lastReel={castId:'old-cast',fish:'carp',timing:'hit'};
  let w=migrateWorld(old);
  assert.deepEqual(w.fishBook.minnow,{legacy:true});
  assert.deepEqual(w.fishBook.carp[ella],{count:1,rare:0,firstAt:null});
  assert.equal(w.fishBook.carp[blair],undefined);
  assert.deepEqual(w.inventory,old.inventory);
  assert.deepEqual(migrateWorld(w),w);
  assert.equal(old.fishBook,undefined);
  w=land(w,blair,0,.9,1000);
  Object.assign(w.players[ella],SHOP);
  w=act(w,ella,'sell',{item:'fish:minnow',quantity:8});
  assert.equal(w.inventory['fish:minnow'],0);
  assert.equal(migrateWorld(w).fishBook.minnow[blair].count,1);
});

test('stocking the suggested fish keeps the same fish selected for retrieval',()=>{
  const book=createFishBook(),w=newWorld();
  w.aquarium=['carp'];
  w.inventory['rare:trout']=1;
  assert.equal(book.selection(w),'trout');
  w.inventory['rare:trout']=0;
  w.aquarium.push('trout');
  assert.equal(book.selection(w),'trout');
  w.inventory['rare:minnow']=1;
  assert.equal(book.selection(w),'trout');
  book.select('carp');
  assert.equal(book.selection(w),'carp');
});

test('a neighbouring table never blocks the aquarium prompt in either house size',()=>{
  const w=newWorld();
  for(const level of [1,2]){
    w.house.level=level;
    const x=roomSize(w).w/2;
    w.house.furniture=[{id:'table-id',item:'table',x:x-1,y:3,rotation:0}];
    Object.assign(w.players[ella],{zone:'inside',x,y:2.7});
    const target=nearbyTarget(w,ella);
    assert.equal(primaryInteraction(w,ella,target).menu,'aquarium');
    assert.equal(nearbyTarget(w,ella,{kind:'furniture',x,y:3}).kind,'furniture');
  }
});
