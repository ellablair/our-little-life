import * as THREE from '../vendor/three.module.js';
import { leafGeometry } from './geometry.mjs';

// A shared exterior behind both open windows. Near geometry moves against the distant painting.
export function cottageGarden(view,width,texture) {
  const group=new THREE.Group();group.name='window-garden';
  const keep=resource=>(view.roomResources.push(resource),resource);
  const material=(color,options={})=>keep(new THREE.MeshStandardMaterial({color,roughness:.95,...options}));
  const mesh=(geometry,mat,x,y,z)=>{const m=new THREE.Mesh(keep(geometry),mat);m.position.set(x,y,z);group.add(m);return m;};
  const sky=keep(new THREE.MeshBasicMaterial({map:texture,color:0xffffff,toneMapped:false,side:THREE.BackSide,fog:false}));
  const distance=mesh(new THREE.CylinderGeometry(70,70,70,96,1,true,Math.PI/2,Math.PI),sky,width/2,17.35,0);distance.name='distant-lakeshore';
  const grass=material('#839765',{map:view.grassTexture||null}),land=mesh(new THREE.PlaneGeometry(90,9,1,1),grass,width/2,-.16,-4.5);land.rotation.x=-Math.PI/2;
  const lake=mesh(new THREE.PlaneGeometry(130,84),material('#3f8578',{roughness:.28,metalness:.08,envMap:view.gardenReflection||null,envMapIntensity:.32,normalMap:view.waterNormals||null,normalScale:new THREE.Vector2(.11,.11)}),width/2,-.2,-49);lake.rotation.x=-Math.PI/2;lake.name='lake-water';
  const shoreline=new THREE.PlaneGeometry(90,1.6,90,2),position=shoreline.attributes.position;
  for(let i=0;i<position.count;i++){const x=position.getX(i);position.setY(i,position.getY(i)+Math.sin(x*.36)*.35+Math.cos(x*.8)*.12);}
  const shore=mesh(shoreline,material('#96a279'),width/2,-.18,-8.7);shore.rotation.x=-Math.PI/2;
  const dummy=new THREE.Object3D(),color=new THREE.Color();
  const instances=(geometry,mat,items,name)=>{
    const inst=new THREE.InstancedMesh(keep(geometry),mat,items.length);inst.name=name;
    items.forEach((item,i)=>{dummy.position.set(...item.p);dummy.scale.set(...(item.s||[1,1,1]));dummy.rotation.set(...(item.r||[0,0,0]));if(item.q)dummy.quaternion.copy(item.q);dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix);if(item.color)inst.setColorAt(i,color.set(item.color));});
    inst.computeBoundingSphere();keep(inst);group.add(inst);return inst;
  };
  const trunks=[],leaves=[],rocks=[],reeds=[],ripples=[];
  const random=n=>{const r=Math.sin(n*127.1+19.7)*43758.5453;return r-Math.floor(r);};
  const branch=(a,b,r)=>{
    const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),direction=to.clone().sub(from);
    trunks.push({p:from.add(to).multiplyScalar(.5).toArray(),s:[r,direction.length(),r],q:new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize())});
  };
  // Branching trunks and individual leaf sprays read as trees when viewed from the sill.
  for(const [index,[x,z,h]]of [[-4,-5,6.6],[width+4,-6,6.8],[width*.43,-17,6],[-11,-18,7.5]].entries()){
    branch([x,-.16,z],[x+.18,h,z-.3],.14);
    for(let arm=0;arm<7;arm++){
      const angle=arm*2.4+index,tip=[x+Math.sin(angle)*1.8,h-.7+(arm%3)*.45,z+Math.cos(angle)*1.8];
      branch([x+.12,h*.57,z-.15],tip,.045);
      for(let spray=0;spray<7;spray++){
        const a=angle+spray*1.5,sx=tip[0]+Math.sin(a)*.8,sy=tip[1]+Math.sin(spray*.7)*.5,sz=tip[2]+Math.cos(a)*.8;
        branch(tip,[sx,sy,sz],.012);
        for(let blade=0;blade<7;blade++)leaves.push({p:[sx,sy,sz],s:[.29,.64+random(blade+spray)*.25,.29],r:[.5+random(blade)*1.2,a+blade*1.4,.2],color:['#809861','#98a970','#6d875c'][(blade+arm)%3]});
      }
    }
  }
  for(let i=0;i<88;i++){
    const x=-12+random(i+1)*43,z=-7.6+Math.sin(x*.36)*.35+random(i+90)*.5;
    if(i%3===0)rocks.push({p:[x,-.08,z],s:[.12+random(i+60)*.28,.08+random(i+65)*.1,.1+random(i+50)*.2],r:[.1,i*.7,.2],color:i%2?'#919782':'#a6a789'});
    for(let j=0;j<3;j++)reeds.push({p:[x+.08*j,.02,z-.12],s:[.018,.22+random(i+j)*.24,.018],r:[-.2+j*.1,0,(j-1)*.18]});
  }
  for(let i=0;i<26;i++)ripples.push({p:[-19+(i*7.17)%53,-.192,-11-(i*3.7)%30],s:[.6+(i%4)*.25,.15,.28],r:[-Math.PI/2,0,i*.8]});
  instances(new THREE.CylinderGeometry(.65,1,1,7),material('#747557'),trunks,'tree-branches');
  instances(leafGeometry(),material('#ffffff',{side:THREE.DoubleSide}),leaves,'canopy-leaves');
  instances(new THREE.IcosahedronGeometry(1,1),material('#ffffff'),rocks,'shore-stones');
  instances(new THREE.ConeGeometry(1,1,3),material('#7b8f57'),reeds,'lake-reeds');
  const shimmer=instances(new THREE.RingGeometry(.97,1,28,1,0,Math.PI*1.4),material('#d4dfbc',{transparent:true,opacity:.23,depthWrite:false}),ripples,'water-ripples');
  return {group,shimmer};
}
