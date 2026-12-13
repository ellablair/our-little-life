import * as THREE from '../vendor/three.module.js';
import { COTTAGE as C, KITCHEN_BAY } from '../scene-depth.mjs?v=east-road-20261213';
import { batchFurniture } from './geometry.mjs';

export function mountKitchen(view, wallX){
  const {start,end}=KITCHEN_BAY, opening=end-start;
  const g=new THREE.Group();
  g.name='furniture:built-in-kitchen';
  g.position.set(wallX,0,(start+end)/2);
  g.rotation.y=-Math.PI/2;
  view.room.add(g);

  const box=(x,y,z,w,h,d,color,finish)=>view.box(g,x,y,z,w,h,d,color,finish);
  const round=(x,y,z,w,h,d,color,finish,r=.024)=>view.rounded(g,x,y,z,w,h,d,color,finish,r);
  const cylinder=(x,y,z,top,bottom,height,color,finish)=>view.mesh(new THREE.CylinderGeometry(top,bottom,height,16),color,g,x,y,z,finish);
  const brass='#bc955a', enamel='#657b5f', copper='#996341';
  // Recess the cabinet beyond the wall so it fits around all saved furniture layouts.
  box(0,1.45,-.84,opening,2.9,.12,'#ddcfad');
  box(0,-.06,-.38,opening,.13,.93,C.floor,'wood');
  box(0,2.56,-.38,opening,.67,.95,C.darkOak,'wood');
  for(const x of [-opening/2,opening/2]){
    box(x,1.45,-.4,.12,2.9,.94,C.plaster);
    round(x,1.18,.015,.13,2.36,.19,C.darkOak,'wood');
  }
  round(0,2.25,.012,opening+.15,.16,.22,C.oak,'wood');
  for(let row=0;row<3;row++)for(let col=0;col<8;col++){
    box(-1.12+col*.32,1.02+row*.19,-.767,.31,.18,.022,(row+col)%3===0?'#d6cfad':'#e6dcbd','ceramic');
  }

  // Enamel stove, cast iron door, brass handle and kettle.
  round(-.67,.49,-.405,.87,.85,.67,enamel,'ceramic',.045);
  round(-.67,.93,-.4,.89,.09,.71,'#3c473b',null);
  round(-.67,.50,-.058,.61,.49,.054,'#b9bd91','ceramic',.038);
  round(-.67,.51,-.022,.44,.32,.047,'#433b2b',null,.04);
  for(const [x,y,w,h,color] of [[-.73,.48,.058,.10,'#a74a36'],[-.65,.51,.071,.139,'#c26a3c'],[-.58,.47,.054,.087,'#c27641']]){
    view.oval(g,x,y,.003,w,h,.012,color);
  }
  round(-.66,.408,.015,.29,.037,.022,'#62533a','wood',.01);
  round(-.41,.51,.017,.081,.045,.041,brass,'brass');
  cylinder(-.95,1.51,-.63,.066,.081,1.10,enamel,'ceramic');
  for(const y of [1.14,1.92])cylinder(-.95,y,-.63,.093,.093,.041,brass,'brass');
  view.oval(g,-.61,1.08,-.33,.19,.107,.13,copper);
  cylinder(-.61,1.16,-.33,.073,.098,.025,brass,'brass');
  view.tube(g,[[-.76,1.1,-.33],[-.77,1.23,-.33],[-.61,1.29,-.33],[-.48,1.21,-.33],[-.46,1.1,-.33]],brass,.013,false,'brass');

  // The other half is an oak counter with glazed crockery and a hanging copper pan.
  round(.46,.46,-.42,1.2,.79,.62,C.cream,'wood');
  round(.46,.895,-.41,1.3,.1,.71,C.oak,'wood');
  for(const x of [.17,.75]){
    round(x,.46,-.092,.5,.63,.044,'#d4bb87','wood');
    view.oval(g,x+(x<.4?.15:-.15),.49,-.059,.028,.028,.028,brass);
  }
  round(.42,1.64,-.54,1.61,.085,.43,C.oak,'wood');
  for(const [x,color] of [[-.05,copper],[.29,enamel],[.68,C.cream]]){
    cylinder(x,1.765,-.55,.105,.115,.18,color,'ceramic');
    cylinder(x,1.864,-.55,.083,.114,.032,color,'ceramic');
    view.oval(g,x,1.889,-.55,.03,.022,.03,brass);
  }
  const pan=cylinder(.76,1.25,-.625,.13,.105,.035,copper,'brass');
  pan.rotation.x=Math.PI/2;
  round(.76,1.45,-.624,.037,.18,.036,C.darkOak,'wood',.012);
  round(.38,.967,-.3,.34,.041,.23,C.oak,'wood');
  cylinder(.06,1.065,-.42,.077,.091,.23,C.cream,'ceramic');
  batchFurniture(g,view.roomResources);
}
