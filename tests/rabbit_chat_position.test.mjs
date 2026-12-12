import test from 'node:test';
import assert from 'node:assert/strict';
import { readChatPosition,chatPosition,chatRatio,clampChatPosition,chatPopover } from '../assets/rabbit-village/chat-position.mjs';

test('chat placement stays inside the game after dragging, expanding history, or resizing',()=>{
  for(const width of [320,375,1280,2560])for(const height of [310,685,900])for(const panelHeight of [110,Math.min(240,height-150)]){
    const box={width,height,panelWidth:Math.min(650,width-16),panelHeight,top:130};
    for(const raw of [{x:-500,y:-500},{x:9000,y:9000},{x:width/2,y:height/2}]){
      const placed=clampChatPosition(raw,box),ratio=chatRatio(placed,box),restored=chatPosition(ratio,box);
      assert.ok(placed.x>=8&&placed.y>=Math.min(130,height-8-panelHeight));
      assert.ok(placed.x+box.panelWidth<=width-8&&placed.y+panelHeight<=height-8);
      assert.ok(Math.abs(placed.x-restored.x)<.001&&Math.abs(placed.y-restored.y)<.001);
    }
  }
});
test('only finite normalized layout preferences are restored; reset docks at the bottom',()=>{
  for(const raw of ['null','{}','bad','{"x":-1,"y":0}','{"x":0,"y":2}','{"x":"1","y":0}'])assert.equal(readChatPosition(raw),null);
  assert.deepEqual(readChatPosition('{"x":0.2,"y":0.7}'),{x:.2,y:.7});
  const box={width:1000,height:700,panelWidth:650,panelHeight:130,top:120};assert.deepEqual(chatPosition(null,box),{x:175,y:562});
  const tiny={width:320,height:310,panelWidth:304,panelHeight:190,top:130};assert.ok(Object.values(chatRatio({x:8,y:112},tiny)).every(Number.isFinite));
});
test('stickers stay within the playable area when chat is moved above or below them',()=>{
  const box={width:375,height:685,top:130},menu={width:330,height:280};
  for(const anchor of [{x:10,y:140,height:130},{x:10,y:450,height:130}]){
    const p=chatPopover(anchor,menu,box);assert.ok(anchor.x+p.x>=8&&anchor.x+p.x+menu.width<=367);assert.ok(anchor.y+p.y>=130&&anchor.y+p.y+menu.height<=677);
  }
});
