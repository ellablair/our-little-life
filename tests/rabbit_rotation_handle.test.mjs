import test from 'node:test';
import assert from 'node:assert/strict';
import { dragTurns, rotationPose, rotationHandlePosition, RotationHandle } from '../assets/rabbit-village/rotation-handle.mjs';
import { FURNITURE } from '../assets/rabbit-village/model.mjs';

function fixture() {
  const grip=new EventTarget(),win=new EventTarget(),angle={textContent:''};
  grip.ownerDocument={defaultView:win};grip.captured=new Set();grip.attributes={};
  grip.setPointerCapture=id=>grip.captured.add(id);
  grip.hasPointerCapture=id=>grip.captured.has(id);
  grip.releasePointerCapture=id=>grip.captured.delete(id);
  grip.setAttribute=(key,value)=>{grip.attributes[key]=value;};grip.focus=()=>{};
  const root={hidden:true,style:{},dataset:{},querySelector:selector=>selector==='[role=slider]'?grip:angle};
  let draft={id:'shared-table',item:'table',x:4,y:3,rotation:0,expected:{x:4,y:3,rotation:0},pending:null},enabled=true,changes=0,measures=0;
  const original=structuredClone(draft);
  const handle=new RotationHandle(root,{draft:()=>draft,enabled:()=>enabled,changed:()=>{changes++;},bounds:()=>{measures++;return {top:160,bottom:450};}});
  const send=(target,type,detail={})=>target.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{button:0,pointerType:'touch',pointerId:2,clientX:300,...detail}));
  return {grip,win,root,angle,handle,send,original,getDraft:()=>draft,setDraft:d=>{draft=d;},setEnabled:value=>{enabled=value;},changes:()=>changes,measures:()=>measures};
}

test('rotation drag has symmetric snap thresholds and hysteresis, including multi-turn drags',()=>{
  assert.equal(dragTurns(20),0);assert.equal(dragTurns(40),1);
  assert.equal(dragTurns(30,1),1);assert.equal(dragTurns(20,1),0);
  assert.equal(dragTurns(-40),-1);assert.equal(dragTurns(-30,-1),-1);assert.equal(dragTurns(-20,-1),0);
  assert.equal(dragTurns(256),4);assert.equal(dragTurns(-256),-4);
});

test('both drag directions rotate from a stable origin without grid drift or save mutation',()=>{
  for(const item of Object.keys(FURNITURE))for(let rotation=0;rotation<4;rotation++){
    const origin={item,x:4,y:3,rotation},saved=structuredClone(origin);
    for(const turns of [-8,-4,0,4,8])assert.deepEqual(rotationPose(origin,turns),{x:4,y:3,rotation});
    const clockwise=rotationPose(origin,1),back=rotationPose({...origin,...clockwise},-1);
    assert.deepEqual(back,{x:4,y:3,rotation});assert.deepEqual(origin,saved);
    assert.deepEqual(rotationPose(origin,-1),rotationPose(origin,3));
  }
});

test('the projected grip stays clear of HUD and toolbar at desktop, portrait and landscape sizes',()=>{
  for(const [width,height,top,bottom] of [[1552,664,200,430],[370,700,190,450],[844,390,196,210]]){
    const point=rotationHandlePosition({x:1.1,y:1,z:.5},{width,height,top,bottom});
    assert.equal(point.x,width-48);assert.equal(point.y,top);
    assert.equal(rotationHandlePosition({x:-1.1,y:-1,z:.5},{width,height,top,bottom}).x,48);
  }
  assert.equal(rotationHandlePosition({x:0,y:0,z:2},{width:390,height:700,top:180,bottom:450}),null);
  assert.equal(rotationHandlePosition({x:0,y:0,z:.5},{width:390,height:220,top:190,bottom:130}),null);
});

test('one captured finger rotates the local preview; release retains it until explicit client confirmation',()=>{
  const f=fixture();f.handle.update({x:0,y:0,z:.5},800,600);
  f.send(f.grip,'pointerdown');assert.equal(f.grip.hasPointerCapture(2),true);
  f.send(f.grip,'pointerdown',{pointerId:3});f.send(f.grip,'pointermove',{pointerId:3,clientX:500});
  assert.equal(f.changes(),0);
  f.send(f.grip,'pointermove',{clientX:366});assert.equal(f.getDraft().rotation,1);
  assert.deepEqual(f.getDraft().expected,f.original.expected);assert.equal(f.getDraft().pending,null);
  f.send(f.grip,'pointermove',{clientX:330});assert.equal(f.getDraft().rotation,1);
  f.send(f.grip,'pointermove',{clientX:280});assert.equal(f.getDraft().rotation,0);
  f.send(f.grip,'pointerup',{clientX:234});assert.equal(f.getDraft().rotation,3);
  assert.equal(f.grip.captured.size,0);assert.equal(f.handle.gesture,null);
  assert.equal(f.original.rotation,0);f.handle.dispose();
});

test('touch cancellation, capture loss and focus loss restore the drag origin without changing a pending save',()=>{
  for(const reason of ['pointercancel','lostpointercapture','blur']){
    const f=fixture();f.send(f.grip,'pointerdown');f.send(f.grip,'pointermove',{clientX:370});
    f.send(reason==='blur'?f.win:f.grip,reason);
    assert.deepEqual(f.getDraft(),f.original);assert.equal(f.grip.captured.size,0);
    f.send(f.grip,'pointermove',{clientX:500});assert.deepEqual(f.getDraft(),f.original);f.handle.dispose();
  }
  const f=fixture();f.send(f.grip,'pointerdown');f.send(f.grip,'pointermove',{clientX:370});
  f.getDraft().pending='save-in-flight';f.send(f.grip,'pointercancel');
  assert.equal(f.getDraft().rotation,1);assert.equal(f.getDraft().pending,'save-in-flight');f.handle.dispose();
});

test('look mode, modals, stale selection and disposal remove an active grip without changing the replacement draft',()=>{
  const f=fixture();f.setEnabled(false);f.send(f.grip,'pointerdown');assert.equal(f.handle.gesture,undefined);
  f.setEnabled(true);f.send(f.grip,'pointerdown');f.send(f.grip,'pointermove',{clientX:370});
  const replacement={...f.original,rotation:2};f.setDraft(replacement);f.send(f.grip,'pointermove',{clientX:450});
  assert.equal(f.handle.gesture,null);assert.equal(replacement.rotation,2);
  f.setEnabled(false);f.handle.update({x:0,y:0,z:.5},800,600);assert.equal(f.root.hidden,true);
  f.handle.dispose();f.setEnabled(true);f.send(f.grip,'pointerdown');assert.equal(f.handle.gesture,null);
});

test('the grip has independent keyboard rotation and freezes its screen anchor for the duration of a drag',()=>{
  const f=fixture();f.handle.update({x:0,y:0,z:.5},800,600);assert.equal(f.root.hidden,false);
  const position={...f.root.style};f.handle.update({x:0,y:0,z:.5},800,600);assert.equal(f.measures(),1);
  assert.equal(f.send(f.grip,'keydown',{key:'ArrowRight'}),false);assert.equal(f.getDraft().rotation,1);
  f.handle.update({x:0,y:0,z:.5},800,600);assert.equal(f.grip.attributes['aria-valuenow'],'90');
  f.send(f.grip,'keydown',{key:'End'});assert.equal(f.getDraft().rotation,3);
  f.send(f.grip,'keydown',{key:'Home'});assert.equal(f.getDraft().rotation,0);
  f.send(f.grip,'pointerdown');f.handle.update({x:.5,y:0,z:.5},800,600);assert.deepEqual(f.root.style,position);
  f.send(f.grip,'pointerup');f.handle.update({x:.5,y:0,z:.5},800,600);assert.notEqual(f.root.style.left,position.left);
  f.handle.dispose();
});
