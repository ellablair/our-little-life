import * as THREE from '../vendor/three.module.js';
import { footprint } from '../model.mjs?v=east-road-20261213';
import { COTTAGE as C } from '../scene-depth.mjs?v=east-road-20261213';
import { leafGeometry } from './geometry.mjs';

const gold='#d4ab64', linen=['#46716b','#b96657','#94a26a','#c99455'];

// The origin is the bottom of the binding. Each cover rests on the board or
// on the previous volume, even when the whole binding lies on its side.
function volume(view,g,x,y,z,index,width,height,flat=false) {
  const book=new THREE.Group(),color=linen[index%linen.length],depth=height*.83;
  book.position.set(x,y,z);
  if(flat)book.rotation.z=-Math.PI/2;
  g.add(book);
  const spine=(radius,h,offset,tint,finish)=>{
    // Slip a pair of open gilt bands just over the bound spine.
    const geo=new THREE.CylinderGeometry(radius,radius,h,6,1,finish==='brass',-Math.PI/2,Math.PI);
    const uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*radius*Math.PI,uv.getY(i)*h);
    const mesh=view.mesh(geo,tint,book,0,offset,0,finish);
    mesh.scale.z=.54;
  };
  spine(width/2,height,height/2,color,'cloth');
  for(const side of [-1,1])view.box(book,side*(width/2-.004),height/2,-depth/2,.008,height,depth,color,'cloth');
  view.box(book,0,height/2,-depth/2,width-.015,height-.016,depth-.01,'#efdaaf');
  for(const offset of [.13,.84])spine(width/2+.003,.009,height*offset,gold,'brass');
  view.box(book,0,height*.6,width*.28,width*.52,.027,.006,index%3?gold:'#efdaaf',index%3?'brass':null);
}

function ivy(view,g,y) {
  const profile=[[.092,0],[.128,.027],[.149,.14],[.156,.148],[.156,.177],[.14,.182],[.136,.15],[0,.15]];
  view.mesh(new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),16),C.cream,g,.65,y,.19,'ceramic');
  const leaf=(x,h,z,angle,length,i)=>{
    const blade=view.mesh(leafGeometry(),i%2?'#809c54':'#467452',g,x,h,z,'leaf');
    blade.rotation.set(.36,.45*Math.sin(i*1.7),angle,'ZXY');
    blade.scale.set(length*.68,length,length*.68);
  };
  for(let i=0;i<9;i++)leaf(.65,y+.16,.19,i*.44-1.75,.15+(i%3)*.031,i);
  for(const [x,bottom] of [[.76,.52],[.57,1.04]]){
    const path=new THREE.CatmullRomCurve3([
      [.65,y+.16,.19],[x,y+.21,.37],[x,y+.12,.465],[x+.03,y-.12,.487],[x-.04,bottom,.49]
    ].map(p=>new THREE.Vector3(...p)));
    view.mesh(new THREE.TubeGeometry(path,22,.005,4),'#467452',g,0,0,0,'leaf');
    const count=Math.round(path.getLength()/.075);
    for(let i=1;i<=count;i++){
      const point=path.getPointAt(i/count);
      leaf(point.x,point.y,point.z,(i%2?1:-1)*(2.18+.31*Math.sin(i)),.154-.055*i/count,i);
    }
  }
}

// A pair of little glazed rabbit bookends for the shared home.
function bookends(view,g,y) {
  for(const side of [-1,1]){
    const rabbit=new THREE.Group();
    rabbit.position.set(side*.098,y,.17);rabbit.rotation.y=-side*.43;g.add(rabbit);
    const oval=(x,h,z,w,r,d,color,pattern)=>{
      const part=view.mesh(new THREE.SphereGeometry(1,8,5),color,rabbit,x,h,z,pattern);
      part.scale.set(w,r,d);return part;
    };
    oval(0,.088,0,.085,.094,.08,C.cream,'ceramic');
    oval(0,.173,.012,.072,.066,.068,C.cream,'ceramic');
    for(const s of [-1,1]){
      oval(s*.031,.252,.007,.022,.061,.024,C.cream,'ceramic').rotation.z=-s*.16;
      oval(s*.029,.177,.073,.005,.007,.005,C.darkOak,'wood');
    }
  }
}

export function bookcase(view,parent,item) {
  const g=new THREE.Group(),f=footprint(item);
  g.position.set(item.x+f.w/2,0,item.y+f.h/2);
  g.rotation.y=(item.rotation||0)*Math.PI/2;
  parent.add(g);
  const board=(x,y,z,w,h,d,color=C.oak)=>view.box(g,x,y,z,w,h,d,color,'wood');

  // A raised arched back, inset side panels and a shadow line under each lip.
  const arch=new THREE.Shape();
  arch.moveTo(-.92,.06);arch.lineTo(.92,.06);arch.lineTo(.92,1.43);
  arch.bezierCurveTo(.62,1.91,-.62,1.91,-.92,1.43);arch.closePath();
  view.mesh(new THREE.ExtrudeGeometry(arch,{depth:.065,bevelSize:.015,bevelThickness:.015,bevelSegments:2}),C.oak,g,0,0,-.425,'wood');
  board(0,.058,0,1.88,.116,.8,C.darkOak);
  for(const side of [-1,1]){
    board(side*.9,.75,-.01,.086,1.3,.76);
    for(const z of [-.34,.357])board(side*.9,.75,z,.123,1.3,.082);
    board(side*.9,.75,.4,.064,1.27,.016,C.darkOak);
  }
  const levels=[.17,.6,1.03,1.46];
  for(const top of levels){
    board(0,top-.03,0,1.79,.06,.76);
    board(0,top-.052,.397,1.92,.024,.046,C.darkOak);
    board(0,top-.019,.4,1.93,.038,.072);
  }

  let index=0;
  const row=(x,y,n)=>{
    for(let i=0;i<n;i++){
      const w=[.108,.075,.115,.088,.094][i%5];
      volume(view,g,x+w/2,y,.29+.042*Math.sin(index*2),index++,w,[.325,.27,.3,.344,.31][i%5]);
      x+=w+.007;
    }
  };
  const stack=(x,y,n)=>{
    for(let i=0;i<n;i++){
      const w=.081-i*.008;
      volume(view,g,x+i*.014,y+w/2,.307-i*.018,index++,w,.407-i*.031,true);
      y+=w;
    }
  };
  row(-.83,levels[0],8);stack(.06,levels[0],4);row(.53,levels[0],3);
  stack(-.8,levels[1],3);row(-.29,levels[1],10);
  row(-.82,levels[2],5);stack(-.23,levels[2],3);row(.25,levels[2],5);
  stack(-.74,levels[3],2);bookends(view,g,levels[3]);ivy(view,g,levels[3]);
}
