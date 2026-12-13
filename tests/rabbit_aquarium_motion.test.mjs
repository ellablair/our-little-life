import test from 'node:test';
import assert from 'node:assert/strict';
import {aquariumPoses} from '../assets/rabbit-village/aquarium-motion.mjs';
import {FISH_ART_IDS} from '../assets/rabbit-village/fish-art.mjs';

test('nine fish roam within the glass and turn continuously without teleporting',()=>{
  const span=new Map(FISH_ART_IDS.map(id=>[id,{lo:Infinity,hi:-Infinity,turns:0}]));
  let previous=new Map();
  // Includes a long-running session. Do not integrate time or accumulate drift.
  for(const start of [0,7_200_000]){
    previous.clear();
    for(let time=start;time<start+60_000;time+=1000/24){
      const current=aquariumPoses(FISH_ART_IDS,time);
      assert.equal(current.length,9);
      for(const p of current){
        for(const n of ['x','drawY','facing','tilt','tail','fin','body','width'])assert.ok(Number.isFinite(p[n]),p.id+' '+n);
        assert.ok(p.x-p.width/2>12&&p.x+p.width/2<528);
        assert.ok(p.drawY>=43&&p.drawY<=139);
        assert.ok(Math.abs(p.facing)<=1&&Math.abs(p.tilt)<=.2);
        const old=previous.get(p.id),range=span.get(p.id);
        range.lo=Math.min(range.lo,p.x);range.hi=Math.max(range.hi,p.x);
        if(old){
          assert.ok(Math.hypot(p.x-old.x,p.drawY-old.drawY)<7,'Discontinuous path for '+p.id);
          assert.ok(Math.abs(p.facing-old.facing)<.08,'Snapped turn for '+p.id);
          if(Math.sign(old.facing)!==Math.sign(p.facing))range.turns++;
        }
        previous.set(p.id,p);
      }
    }
  }
  for(const [id,r] of span){assert.ok(r.hi-r.lo>320,id+' stays in a small lane');assert.ok(r.turns>=2,id+' never turns');}
});

test('each fish keeps its route when tank contents are reordered or another fish is added',()=>{
  const frame=54_321;
  const ordered=aquariumPoses(FISH_ART_IDS,frame);
  assert.deepEqual(aquariumPoses([...FISH_ART_IDS].reverse(),frame),ordered);
  for(const fish of ordered){
    const alone=aquariumPoses([fish.id],frame)[0];
    for(const key of ['x','y','facing','tail','fin','width'])assert.equal(alone[key],fish[key]);
  }
});

test('reduced motion freezes the whole pose and leaves each fish in a readable side view',()=>{
  const still=aquariumPoses(FISH_ART_IDS,0,true);
  assert.deepEqual(aquariumPoses(FISH_ART_IDS,55_555,true),still);
  for(const p of still){assert.equal(Math.abs(p.facing),1);for(const key of ['tail','fin','body','tilt'])assert.equal(Math.abs(p[key]),0);}
});
