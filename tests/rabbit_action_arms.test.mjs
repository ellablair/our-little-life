import test from 'node:test';
import assert from 'node:assert/strict';
import { FishingMotion } from '../assets/rabbit-village/fishing-motion.mjs';
import { hammerPose, drawHammer, squashPose } from '../assets/rabbit-village/hammer-motion.mjs';
import { posePoint } from '../assets/rabbit-village/action-arms.mjs';

test('casting hands lift, reach forward and settle for either player and shore', () => {
  for (const id of ['362587048', '125933835']) {
    for (const [x,y] of [[20.8,14.8],[31,14.8],[26,5.2],[26.1,18.8]]) {
      const player={x,y,zone:'outside',fishing:{id:'arm-test',biteAt:10000,until:15000}};
      const world={players:{[id]:player}},saved=structuredClone(world),motion=new FishingMotion();
      motion.observe({players:{}},world,0);
      const frame=age=>motion.sample(world,age,5000).casts[0];
      const first=frame(0),lift=frame(100),reach=frame(400),settled=frame(650);
      assert.ok(lift.hand.y<first.hand.y-.2);
      assert.ok(Math.abs(reach.hand.x-player.x)>Math.abs(first.hand.x-player.x));
      assert.deepEqual(settled.hand,frame(900).hand);
      assert.deepEqual(frame(0).bobber,frame(0).tip);
      for (let age=0;age<=650;age+=10) {
        const pose=frame(age);
        assert.ok([pose.hand.x,pose.hand.y,pose.tip.x,pose.tip.y,pose.lean].every(Number.isFinite));
        assert.ok(Math.hypot(pose.tip.x-pose.hand.x,pose.tip.y-pose.hand.y)>.1);
      }
      assert.deepEqual(world,saved);
    }
  }
});

test('hammer and paw share their moving grip from windup to follow-through', () => {
  const player={x:4,y:7};
  for (const heading of [-Math.PI/2,Math.PI/2]) {
    const rest=hammerPose(player,heading,0,false),raised=hammerPose(player,heading,115,false),impact=hammerPose(player,heading,230,false);
    assert.ok(raised.hand.y<rest.hand.y-.3);
    assert.notDeepEqual(impact.hand,raised.hand);
    assert.equal(rest.armBlend,0);
    assert.equal(rest.alpha,0);
    assert.equal(Math.abs(rest.lean),0);
    assert.ok(hammerPose(player,heading,35,false).armBlend<raised.armBlend);
    const settled=hammerPose(player,heading,599,false);
    assert.ok(Math.hypot(settled.hand.x-rest.hand.x,settled.hand.y-rest.hand.y)<.001);
    assert.ok(settled.armBlend<.001&&Math.abs(settled.lean)<.001);
    assert.equal(settled.alpha,0);
    for (const age of [0,55,115,170,230,360,599]) {
      const pose=hammerPose(player,heading,age,false),positions=[];
      const g={
        globalAlpha:1,save(){},restore(){},scale(){},rotate(){},
        translate(x,y){positions.push({x,y});},
        beginPath(){},roundRect(){},fill(){},stroke(){},moveTo(){},quadraticCurveTo(){},arc(){},
      };
      drawHammer(g,player,heading,age,false,pose);
      assert.deepEqual(positions[0],pose.hand);
      assert.ok(Object.values(pose.hand).every(Number.isFinite));
    }
    assert.equal(hammerPose(player,heading,600,false),null);
    assert.equal(hammerPose(player,heading,-1,false),null);
    assert.deepEqual(hammerPose(player,heading,50,true).hand,hammerPose(player,heading,500,true).hand);
  }
});

test('a walking rabbit keeps its pose at the impact and recovery boundaries', () => {
  const walking={x:.02,y:-.04,rotation:.025,scaleX:1.04,scaleY:.98};
  for(const age of [229,230,1180,1350]){
    const pose=squashPose(walking,age,false);
    for(const key of Object.keys(walking))assert.ok(Math.abs(pose[key]-walking[key])<1e-9,key+' differs at '+age);
  }
});

test('rod line endpoints follow the same leaning and scaling as the held tool', () => {
  const player={x:4,y:7},pose={x:.1,y:.2,rotation:Math.PI/2,scaleX:2,scaleY:.5};
  const point=posePoint({x:5,y:7.23},player,pose);
  assert.ok(Math.abs(point.x-4.1)<1e-9);
  assert.ok(Math.abs(point.y-9.43)<1e-9);
});
