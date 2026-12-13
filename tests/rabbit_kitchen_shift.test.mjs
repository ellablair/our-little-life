import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCommand, newWorld, publicWorld } from '../assets/rabbit-village/model.mjs';
import { kitchenStation } from '../assets/rabbit-village/cottage-layout.mjs';
import { SHIFT_LENGTH, STATIONS, shiftAction } from '../assets/rabbit-village/kitchen-shift.mjs';
import { RECIPES } from '../assets/rabbit-village/homestead.mjs';

const E='362587048',B='125933835';
function fixture() {
  let world=newWorld(),now=1000,serial=0;
  world.house={level:1,site:0,furniture:[]};
  world.progress.upgrades.kitchen=1;world.progress.xp=180;
  for(const recipe of ['stew','salad','berryjam'])for(const [key,n] of Object.entries(RECIPES[recipe].cost))world.inventory[key]=3*n;
  const {x,y}=kitchenStation(world);
  for(const player of Object.values(world.players))Object.assign(player,{zone:'inside',x,y});
  const send=(actor,action,detail={})=>{
    const input={id:'kitchen-shift-'+(++serial),action,shiftId:world.kitchenShift?.id,...detail};
    world=applyCommand(world,actor,input,now);
    return input;
  };
  const walk=(actor,station)=>{
    const {x,y}=STATIONS[station];send(actor,'shift-step',{x,y});now+=1700;
  };
  const use=(actor,kind)=>send(actor,'shift-use',{kind});
  return {get world(){return world;},get now(){return now;},wait(ms){now+=ms;},send,walk,use,
    replay(actor,input){world=applyCommand(world,actor,input,now);}};
}

test('both players can relay one order from pantry to pass and a retry does not duplicate the meal',()=>{
  const game=fixture(),{send,walk,use}=game;
  send(E,'shift-join',{recipe:'stew'});send(B,'shift-join',{recipe:'salad'});
  assert.equal(game.world.kitchenShift.recipe,'stew');
  assert.equal(publicWorld(game.world).kitchenShift,undefined);
  walk(E,'pantry');use(E,'take-raw');
  walk(E,'prep');use(E,'chop');
  walk(B,'prep');use(B,'take');
  walk(B,'stove');use(B,'cook');
  assert.throws(()=>use(B,'take'),/操作变了/);
  game.wait(3800);use(B,'take');walk(B,'plate');use(B,'plate');
  walk(E,'plate');use(E,'take');walk(E,'pass');
  const before=game.world.inventory['crop:carrot'],delivery=use(E,'serve');
  assert.equal(game.world.kitchenShift.served,1);
  assert.equal(game.world.kitchenShift.recipe,'salad');
  assert.equal(game.world.inventory['meal:stew'],1);
  assert.equal(game.world.inventory['crop:carrot'],before-RECIPES.stew.cost['crop:carrot']);
  game.replay(E,delivery);
  assert.equal(game.world.inventory['meal:stew'],1);
});

test('unserved food costs nothing when a stove burns or the shift ends',()=>{
  const game=fixture(),{send,walk,use}=game;
  const before=structuredClone(game.world.inventory);
  send(E,'shift-join',{recipe:'stew'});
  walk(E,'pantry');use(E,'take-raw');walk(E,'prep');use(E,'chop');use(E,'take');
  walk(E,'stove');use(E,'cook');game.wait(15000);
  assert.equal(shiftAction(game.world.kitchenShift,E,game.now).kind,'clear');
  use(E,'clear');
  assert.equal(game.world.kitchenShift.burns,1);
  assert.deepEqual(game.world.inventory,before);
  game.wait(SHIFT_LENGTH);
  assert.throws(()=>use(E,'take-raw'),/结束/);
  assert.deepEqual(game.world.inventory,before);
});

test('closing the last kitchen panel ends the round without charging unfinished orders',()=>{
  const game=fixture(),{send,walk,use}=game;
  const before=structuredClone(game.world.inventory);
  send(E,'shift-join',{recipe:'stew'});send(B,'shift-join',{recipe:'stew'});
  walk(E,'pantry');use(E,'take-raw');
  send(E,'shift-leave');
  assert.equal(game.world.kitchenShift.food.kind,'raw');
  assert.ok(game.world.kitchenShift.endsAt>game.now);
  send(B,'shift-leave');
  assert.equal(game.world.kitchenShift.food,null);
  assert.equal(game.world.kitchenShift.endsAt,game.now);
  assert.deepEqual(game.world.inventory,before);
});
