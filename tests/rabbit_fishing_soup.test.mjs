import test from 'node:test';
import assert from 'node:assert/strict';
import {newWorld,applyCommand,migrateWorld} from '../assets/rabbit-village/model.mjs';
import {RECIPES,WORKBENCH,mealBonusUses,canEatMeal} from '../assets/rabbit-village/homestead.mjs';
import {RARE_CHANCE,RARE_BONUS_CHANCE,rareChance} from '../assets/rabbit-village/fish-species.mjs';
const E='362587048',B='125933835';let serial=0;
const act=(world,actor,action,detail={},time=1000,roll=.5)=>applyCommand(world,actor,{id:'soup-command-'+(++serial),action,...detail},time,()=>roll);
function fixture(){
  const w=newWorld();w.progress.xp=90;w.progress.upgrades.kitchen=1;
  w.house={level:1,site:0,furniture:[]};
  for(const p of Object.values(w.players))Object.assign(p,WORKBENCH);
  for(const [key,count]of Object.entries(RECIPES.starsoup.cost))w.inventory[key]=count*3;
  return w;
}
function land(w,actor,colour,now=10_000){
  Object.assign(w.players[actor],{zone:'outside',x:20.8,y:14.8});
  w=act(w,actor,'cast',{},now,0);
  const c=w.players[actor].fishing,pressedAt=Math.round(c.biteAt+(c.until-c.biteAt)*c.center/2);
  return act(w,actor,'catch',{castId:c.id,pressedAt,rare:true,rareChance:1},pressedAt,colour);
}
test('the soup consumes only ordinary ingredients and adds a separate shared bonus',()=>{
  let w=fixture();w.inventory['rare:minnow']=1;w.progress.mealHarvests=4;
  const before=structuredClone(w);w=act(w,E,'craft',{recipe:'starsoup'});
  for(const[key,n]of Object.entries(RECIPES.starsoup.cost))assert.equal(w.inventory[key],before.inventory[key]-n);
  assert.equal(w.inventory['rare:minnow'],1);assert.equal(w.inventory['meal:starsoup'],1);
  const command={id:'soup-eat-once',action:'eat',meal:'starsoup'};
  w=applyCommand(w,B,command);assert.equal(w.progress.rareFishCatches,6);assert.equal(w.progress.mealHarvests,4);
  assert.equal(w.inventory['meal:starsoup'],0);assert.equal(rareChance(w),.25);
  assert.strictEqual(applyCommand(w,B,command),w,'A retried eat consumed another meal');
  assert.equal(mealBonusUses(w,RECIPES.starsoup),6);
});
test('boosted probability is exactly 25 percent and returns to 12.5 percent after six successful catches',()=>{
  let w=fixture();w.inventory['meal:starsoup']=1;w=act(w,E,'eat',{meal:'starsoup'});
  for(let i=0;i<6;i++){
    w=land(w,i%2?B:E,.2,10_000+i*10_000);
    assert.equal(w.players[i%2?B:E].lastReel.rare,true);
    assert.equal(w.progress.rareFishCatches,5-i);
    w=migrateWorld(JSON.parse(JSON.stringify(w)));
  }
  assert.equal(w.inventory['rare:minnow'],6);assert.equal(rareChance(w),RARE_CHANCE);
  w=land(w,E,.2,100_000);assert.equal(w.players[E].lastReel.rare,false);
  w.progress.rareFishCatches=1;w=land(w,B,RARE_BONUS_CHANCE,110_000);
  assert.equal(w.players[B].lastReel.rare,false,'25 percent is the upper boundary, not a guaranteed rare');
  assert.equal(w.progress.rareFishCatches,0);
});
test('misses and duplicate reels do not waste charges or duplicate rare catches',()=>{
  let w=fixture();w.inventory['meal:starsoup']=1;w=act(w,E,'eat',{meal:'starsoup'});
  Object.assign(w.players[E],{x:20.8,y:14.8});w=act(w,E,'cast',{},1000,0);
  const cast=w.players[E].fishing;
  w=act(w,E,'catch',{castId:cast.id,pressedAt:cast.biteAt},cast.biteAt,0);
  assert.equal(w.players[E].lastReel.fish,null);assert.equal(w.progress.rareFishCatches,6);
  w=land(w,B,.2);const count=w.inventory['rare:minnow'],after=w.progress.rareFishCatches;
  const stale={id:'retry-ended-reel',action:'catch',castId:w.players[B].lastReel.castId,pressedAt:Date.now()};
  assert.throws(()=>applyCommand(w,B,stale));assert.equal(w.inventory['rare:minnow'],count);assert.equal(w.progress.rareFishCatches,after);
});
test('the shared bonus saves, rejects invalid counts and prevents wasting a soup above twelve uses',()=>{
  let w=fixture();w.inventory['meal:starsoup']=3;
  w=act(w,E,'eat',{meal:'starsoup'});w=act(w,B,'eat',{meal:'starsoup'});
  assert.equal(w.progress.rareFishCatches,12);assert.equal(canEatMeal(w,RECIPES.starsoup),false);
  const before=structuredClone(w);assert.throws(()=>act(w,E,'eat',{meal:'starsoup'}),/12/);assert.deepEqual(w,before);
  assert.deepEqual(migrateWorld(JSON.parse(JSON.stringify(w))),w);
  const old=structuredClone(w);delete old.progress.rareFishCatches;
  assert.equal(migrateWorld(old).progress.rareFishCatches,0);assert.equal(old.progress.rareFishCatches,undefined);
  for(const invalid of [-1,13,.5,Infinity]){const bad=structuredClone(w);bad.progress.rareFishCatches=invalid;assert.throws(()=>migrateWorld(bad),/bonus/);}
});
