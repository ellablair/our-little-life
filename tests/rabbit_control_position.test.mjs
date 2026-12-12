import test from 'node:test';
import assert from 'node:assert/strict';
import { placeControl } from '../assets/rabbit-village/control-position.mjs';
const overlaps=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
const placed=(rect,bounds,obstacles)=>({...rect,...placeControl(rect,bounds,obstacles)});

test('the phone reel meter leaves the resting float and bite cue visible',()=>{
  const bounds={width:353,height:613,top:120};
  const float={x:135,y:275,width:115,height:55},rabbit={x:150,y:390,width:48,height:84};
  const original={x:18,y:267,width:214,height:118};
  assert.ok(overlaps(original,float));
  const meter=placed(original,bounds,[rabbit,float,{x:10,y:477,width:64,height:64}]);
  assert.ok(meter.y>=bounds.top);
  assert.ok(!overlaps(meter,float)&&!overlaps(meter,rabbit));
});

test('a two-line phone message cannot cover the joystick or fishing action',()=>{
  const bounds={width:298,height:461,top:120},chat={x:8,y:263,width:282,height:189};
  const original={x:10,y:236,width:64,height:64};assert.ok(overlaps(original,chat));
  const stick=placed(original,bounds,[chat]);assert.equal(overlaps(stick,chat),false);
  const fish=placed({x:84,y:200,width:82,height:60},bounds,[chat,stick]);
  assert.equal(overlaps(fish,chat),false);assert.equal(overlaps(fish,stick),false);
});

test('moved and expanded chat leaves controls accessible in portrait and landscape',()=>{
  for(const [width,height] of [[298,461],[353,542],[645,310],[790,310]]){
    const bounds={width,height,top:120},chatWidth=height<420?width-280:width-16;
    for(const chatY of [120,height-188]){
      const chat={x:(width-chatWidth)/2,y:chatY,width:chatWidth,height:Math.min(180,height-128)};
      const stick=placed({x:10,y:height-224,width:64,height:64},bounds,[chat]);
      const fish=placed({x:84,y:height-210,width:100,height:64},bounds,[chat,stick]);
      for(const control of [stick,fish]){
        assert.ok(control.x>=8&&control.x+control.width<=width-8);
        assert.ok(control.y>=120&&control.y+control.height<=height-8);
        assert.equal(overlaps(control,chat),false,JSON.stringify({width,height,chatY,control}));
      }
      assert.equal(overlaps(stick,fish),false);
    }
  }
});

test('unobstructed positions stay still and cramped views return finite bounded positions',()=>{
  const rect={x:20,y:200,width:82,height:44},bounds={width:1280,height:720,top:120};
  assert.deepEqual(placeControl(rect,bounds,[{x:700,y:500,width:300,height:130}]),{x:20,y:200});
  const inset=placeControl({x:0,y:200,width:100,height:44},{...bounds,left:44,right:44},[]);assert.equal(inset.x,44);
  const tiny={width:298,height:150,top:120},point=placeControl(rect,tiny,[{x:8,y:8,width:282,height:134}]);
  assert.ok(Object.values(point).every(Number.isFinite));assert.ok(point.y>=8&&point.y+rect.height<=142);
});
