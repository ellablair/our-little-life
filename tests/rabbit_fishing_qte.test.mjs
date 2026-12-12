import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCommand, newWorld, movePlayer } from '../assets/rabbit-village/model.mjs';
import { FISH } from '../assets/rabbit-village/fish-species.mjs';
import { startCast, fishingAim, resolveReel } from '../assets/rabbit-village/fishing-qte.mjs';
import { actionFeedback } from '../assets/rabbit-village/gameplay.mjs';

const ella='362587048';
function atLake(){
  const w=newWorld();
  Object.assign(w.players[ella],{x:19.3,y:14.8});
  return applyCommand(w,ella,{action:'cast',id:'test-cast'},10000,()=>.5);
}

test('one round trip, two short windows, narrower and faster for more valuable fish',()=>{
  let previous=Infinity,offset=0;
  for(const [fish,def] of Object.entries(FISH)){
    const random=(offset+def.weight/2)/100;offset+=def.weight;
    const cast=startCast('test-cast',10000,()=>random);
    assert.equal(cast.fish,fish);
    let hits=0,windows=0,inside=false;
    for(let t=cast.biteAt;t<=cast.until;t++){
      const aim=fishingAim(cast,t);
      if(aim.hit){hits++;if(!inside)windows++;}
      inside=aim.hit;
      assert.equal(resolveReel(cast,t,t).fish,aim.hit?fish:null);
    }
    assert.equal(windows,2);
    assert.ok(Math.abs(hits/2-def.width*def.sweep)<=1&&hits/2>=185&&hits/2<=445&&hits<previous);
    previous=hits;
    const back=cast.until-(cast.until-cast.biteAt)*cast.center/2;
    assert.equal(fishingAim(cast,back).returning,true);
    assert.equal(resolveReel(cast,back,back).fish,fish);
  }
});

test('early, late, timeout and replay award nothing, even when retried at the right moment',()=>{
  const w=atLake(),cast=w.players[ella].fishing;
  const reel={action:'catch',id:'test-reel',castId:cast.id};
  for(const [delta,timing] of [[-100,'early'],[10,'early'],[1050,'late'],[1900,'early'],[2700,'late'],[3100,'late']]){
    const missed=applyCommand(w,ella,reel,cast.biteAt+delta);
    assert.equal(missed.players[ella].lastReel.timing,timing);
    assert.equal(missed.players[ella].fishing,null);
    assert.deepEqual(missed.inventory,w.inventory);
    const retry=cast.biteAt+(delta<750?750:delta<2250?2250:delta+10);
    assert.equal(applyCommand(missed,ella,reel,retry),missed);
    assert.throws(()=>applyCommand(missed,ella,{...reel,id:'new-press'},retry),/结束/);
  }
  assert.equal(actionFeedback(reel),'');
  assert.throws(()=>applyCommand(w,ella,{action:'catch',id:'old-reel'},cast.biteAt+750),/刷新/);
  const next=applyCommand(w,ella,{action:'cast',id:'next-cast'},cast.until+1);
  assert.throws(()=>applyCommand(next,ella,reel,cast.until+10),/结束/);
});

test('the server accepts ordinary transit lag but bounds future and backdated timing',()=>{
  const w=atLake(),cast=w.players[ella].fishing,t=cast.biteAt+750;
  const reel={action:'catch',id:'reel-once',castId:cast.id,pressedAt:t};
  const caught=applyCommand(w,ella,reel,t+240,()=>.5);
  assert.equal(caught.inventory['fish:carp'],1);
  assert.equal(applyCommand(caught,ella,reel,t+250),caught);
  for(const now of [cast.biteAt,t+650,cast.until+1]){
    assert.deepEqual(applyCommand(w,ella,reel,now).inventory,w.inventory);
  }
  assert.equal(movePlayer(w,ella,{x:18.9,y:14.8},t).fishing,null);
});
