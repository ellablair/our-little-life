import * as THREE from '../vendor/three.module.js';
import { footprint } from '../model.mjs?v=east-road-20261213';
import { COTTAGE as C } from '../scene-depth.mjs?v=east-road-20261213';

// The same surface drives the silhouette, piping, UVs and embroidery. Keep
// fabric coordinates in metres so a small pillow has the same weave as a duvet.
function cloth(view,group,cols,rows,color,point){
  const geometry=new THREE.PlaneGeometry(1,1,cols,rows);
  const {position,uv}=geometry.attributes;
  for(let i=0;i<position.count;i++){
    const u=uv.getX(i),v=uv.getY(i);
    position.setXYZ(i,...point(u,v));
  }
  // Measure along the centre lines, including the part that hangs down.
  const lengths=(count,start,step)=>{
    const values=[0],a=new THREE.Vector3(),b=new THREE.Vector3();
    for(let i=1;i<=count;i++){
      a.fromBufferAttribute(position,start+(i-1)*step);
      b.fromBufferAttribute(position,start+i*step);
      values.push(values[i-1]+a.distanceTo(b));
    }
    return values;
  };
  const stride=cols+1;
  const across=lengths(cols,Math.floor(rows/2)*stride,1);
  const up=lengths(rows,rows*stride+Math.floor(cols/2),-stride);
  for(let i=0;i<position.count;i++)uv.setXY(i,across[i%stride],up[rows-Math.floor(i/stride)]);
  geometry.computeVertexNormals();
  return view.mesh(geometry,color,group,0,0,0,'cloth');
}

// Reuse the exact triangles beneath the embroidery, including the quilted
// channels. A flat plane would hover above the edges or cut into the filling.
function embroidery(view,group,clothMesh,color,size,centerY=0){
  const index=group.children.length;
  view.botanical(group,0,0,0,1,color);
  const decal=group.children[index];
  if(!decal)return;
  decal.rotation.x=0;
  const source=clothMesh.geometry,{position,normal}=source.attributes;
  const uv=new THREE.BufferAttribute(new Float32Array(position.count*2),2);
  const indices=[];
  for(let i=0;i<position.count;i++){
    uv.setXY(i,.5+position.getX(i)/size,.5+(position.getY(i)-centerY)/size);
  }
  for(let i=0;i<source.index.count;i+=3){
    const a=source.index.getX(i),b=source.index.getX(i+1),c=source.index.getX(i+2);
    if([a,b,c].some(j=>Math.abs(uv.getX(j)-.5)<=.5&&Math.abs(uv.getY(j)-.5)<=.5))indices.push(a,b,c);
  }
  decal.geometry.setAttribute('position',position).setAttribute('normal',normal).setAttribute('uv',uv).setIndex(indices);
  decal.material.polygonOffset=true;decal.material.polygonOffsetFactor=-1;decal.material.polygonOffsetUnits=-1;
}

function cushion(view,group,x,y,z,w,h,d,color,pillow=false,leaf=false){
  const pad=new THREE.Group();group.add(pad);pad.position.set(x,y,z);
  const n=10;
  function point(u,v){
    // More samples around the edge, where the two fabric panels meet.
    const a=Math.sin(Math.PI*(u-.5)),b=Math.sin(Math.PI*(v-.5));
    const edge=t=>1-.075*t**6-(pillow?.065*(1-t*t):0);
    const power=pillow?2:8;
    const loft=Math.sqrt((1-a**power)*(1-b**power));
    const wrinkle=pillow?.15*Math.sin(13*a+2*b)*b**4+.1*Math.cos(14*b)*a**4:0;
    return [a*w*.5*edge(b),b*h*.5*edge(a),d*.5*loft*(1+wrinkle)];
  }
  const face=cloth(view,pad,n,n,color,point);
  cloth(view,pad,n,n,color,point).rotation.y=Math.PI;
  if(leaf)embroidery(view,pad,face,C.sage,.75*h);
  const rim=[];
  for(const edge of [t=>[t,0],t=>[1,t],t=>[1-t,1],t=>[0,1-t]]){
    for(let i=0;i<n;i++)rim.push(new THREE.Vector3(...point(...edge(i/n))));
  }
  const seam=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim,true),48,pillow?.004:.006,4,true);
  view.mesh(seam,pillow?'#c7a979':'#b8bc8a',pad,0,0,0,'cloth');
  return pad;
}

function stripedThrow(view,g,sample,cols,rows,start){
  // Split one continuous panel by triangle row, avoiding a hovering stripe
  // or z-fighting on tight bends. Keep the surface normals across the joins.
  const stops=Array.from({length:rows+1},(_,i)=>i/rows).filter(t=>t<start||t>start+.09);
  stops.push(start,start+.02,start+.07,start+.09);stops.sort((a,b)=>a-b);
  const count=stops.length-1;
  const panel=cloth(view,g,cols,count,C.rose,(u,v)=>sample(u,stops[Math.round(v*count)]));
  const field=[],stripes=[],indices=panel.geometry.index.array;
  for(let row=0;row<count;row++){
    const t=stops[count-1-row];
    const target=t===start||t===start+.07?stripes:field;
    target.push(...indices.subarray(row*cols*6,(row+1)*cols*6));
  }
  panel.geometry.setIndex(field);
  view.mesh(panel.geometry.clone().setIndex(stripes),C.cream,g,0,0,0,'cloth');
}

function sofa(view,g){
  for(const x of [-.76,.76])for(const z of [-.3,.3])view.leg(g,x,z,.2);
  view.rounded(g,0,.29,0,1.88,.22,.92,C.oak,'wood',.08);
  view.rounded(g,0,.69,-.427,1.87,.7,.1,C.oak,'wood',.17);
  for(const s of [-1,1]){
    const arm=view.rounded(g,s*.905,.52,0,.92,.38,.14,C.oak,'wood',.15);
    arm.rotation.y=Math.PI/2;arm.rotation.x=.17;
    cushion(view,g,s*.418,.485,.083,.847,.774,.21,C.sage).rotation.x=-Math.PI/2;
    cushion(view,g,s*.418,.751,-.27,.858,.693,.267,C.sage).rotation.x=-.115;
    const pillow=cushion(view,g,s*.539,.757,.015,.438,.397,.244,C.cream,true,true);
    pillow.rotation.set(-.255,-s*.22,s*.19);
  }
  const small=cushion(view,g,.2,.735,.105,.387,.36,.215,C.rose,true);
  small.rotation.set(-.25,.19,-.18);

  // A loosely draped runner softens the front rail. Use the same profile
  // for the cream stripes and knotted fringe, even on a rotated sofa.
  const throwGroup=new THREE.Group();throwGroup.rotation.x=-Math.PI/2;g.add(throwGroup);
  const drape=(u,v)=>{
    const x=-.561+(u-.5)*.389+.014*Math.cos(5*v);
    const pleat=.008*Math.sin(22*u+v)+.004*Math.sin(38*u-4*v);
    const bend=Math.min(1,v/.45)*Math.PI/2;
    const y=-.513+.101*(1-Math.cos(bend))+.799*Math.max(0,v-.45);
    const z=.505+.104*Math.sin(bend)-.62*Math.max(0,.32-v);
    return [x,y-pleat*Math.cos(bend),z+pleat*Math.sin(bend)];
  };
  stripedThrow(view,throwGroup,drape,16,16,.12);
  for(let i=0;i<13;i++){
    const [x,y,z]=drape((i+.5)/13,0);
    const tassel=view.mesh(new THREE.CylinderGeometry(.004,.01,.056,6),C.rose,g,x,z-.025,-y,'cloth');
    tassel.rotation.z=.13*Math.sin(i*2);
  }
}

function bed(view,g){
  view.rounded(g,0,.3,0,1.86,.24,1.88,C.oak,'wood');
  for(const x of [-.864,.864])for(const z of [-.86,.86]){
    const height=z<0?1.18:.518;
    view.leg(g,x,z,height);
    view.oval(g,x,height,z,.068,.072,.068,C.oak);
  }
  const arch=new THREE.Shape();
  arch.moveTo(-.88,.29);arch.lineTo(-.88,1);
  arch.bezierCurveTo(-.8,1.49,.8,1.49,.88,1);
  arch.lineTo(.88,.29);arch.closePath();
  const head=new THREE.ExtrudeGeometry(arch,{depth:.097,bevelSize:.018,bevelThickness:.018,bevelSegments:2});
  view.mesh(head,C.oak,g,0,0,-.985,'wood');
  for(const x of [-.61,-.305,0,.305,.61]){
    const height=.69-.34*x*x;
    view.box(g,x,.6+height/2,-.87,.01,height,.007,C.darkOak,'wood');
  }
  view.tube(g,[[-.82,.61,-.861],[-.81,1,-.861],[-.63,1.16,-.861],[0,1.3,-.861],[.63,1.16,-.861],[.81,1,-.861],[.82,.61,-.861]],C.darkOak,.013,false,'wood');
  view.rounded(g,0,.523,0,1.805,.228,1.793,C.cream,'cloth',.1);
  for(const s of [-1,1]){
    const pillow=cushion(view,g,s*.424,.748,-.62,.809,.502,.213,C.cream,true);
    pillow.rotation.set(-1.28,s*.067,0);
  }
  const cover=new THREE.Group();g.add(cover);cover.rotation.x=-Math.PI/2;
  // Draped at both sides and the foot, with a diamond stitch pulling the
  // cotton down along each seam. The local Z axis is up in the finished bed.
  const top=(x,y)=>{
    const side=Math.max(0,(Math.abs(x)-.815)/.151),foot=Math.max(0,(-y-.811)/.157);
    return .706-.227*side**2-.212*foot**2+.008*Math.sin(y*13+x*6);
  };
  const quilt=cloth(view,cover,44,32,C.sage,(u,v)=>{
    const x=(u-.5)*1.932,y=v*1.317-.968;
    const loft=Math.abs(Math.sin((x+y)*10)*Math.sin((x-y)*10));
    return [x,y,top(x,y)+.02*loft];
  });
  embroidery(view,cover,quilt,C.cream,.677,-.095);
  // A folded edge with a narrow welt and a fringed rose throw.
  cloth(view,cover,28,4,C.cream,(u,v)=>{
    const x=(u-.5)*1.932,y=.264+v*.115+.01*Math.sin(x*5);
    return [x,y,top(x,y)+.003+.044*Math.sin(Math.PI*v)-.077*v**8];
  });
  const throwPoint=(u,v)=>{
    const x=(u-.5)*1.937,y=-.946+v*.422+.013*Math.cos(x*5);
    return [x,y,top(x,y)+.04+.008*Math.sin(x*22)+.006*Math.cos(x*43+y*7)];
  };
  stripedThrow(view,cover,throwPoint,36,9,.77);
  for(let i=0;i<28;i++){
    const [x,y,z]=throwPoint((i+.5)/28,0);
    const tassel=view.mesh(new THREE.CylinderGeometry(.007,.016,.085,6),C.rose,g,x,z-.039,-y,'cloth');
    tassel.rotation.z=.127*Math.sin(i*2);
  }
}

export function upholsteredFurniture(view,parent,item){
  const group=new THREE.Group(),{w,h}=footprint(item);
  group.position.set(item.x+w/2,0,item.y+h/2);
  group.rotation.y=(item.rotation||0)*Math.PI/2;
  parent.add(group);
  if(item.item==='bed')bed(view,group);
  else sofa(view,group);
}
