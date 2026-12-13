import * as THREE from './vendor/three.module.js';
import {fishSkin} from './fish-art.mjs?v=turn-20261213';

// The back, two flanks and belly are one closed surface. Yaw never scales its width.
export const FISH_VOLUMES={
  minnow:{rear:22,height:12,thickness:7},crucian:{rear:22,height:19,thickness:11},
  carp:{rear:22,height:21,thickness:12},catfish:{rear:20,height:13,thickness:10},
  perch:{rear:22,height:21,thickness:10},trout:{rear:21,height:14,thickness:8},
  goldfish:{rear:39,height:22,thickness:16},angelfish:{rear:29,height:22,thickness:8},
  arowana:{rear:21,height:14,thickness:10,rise:6},
};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function section(spec,u){
  const bulge=Math.pow(Math.max(0,Math.sin(Math.PI*u)),.72)*(.82+.18*u);
  return {x:spec.rear+(97-spec.rear)*u-50,
    y:(spec.rise||0)*u*u,
    h:Math.max(.6,spec.height*bulge+2.4*(1-u)),
    r:Math.max(.45,spec.thickness*bulge+1.6*(1-u))};
}

export function fishBodyGeometry(id){
  const spec=FISH_VOLUMES[id],position=[],uv=[],indices=[],rings=26,sides=24;
  for(let i=0;i<=rings;i++){
    const u=i/rings,c=section(spec,u);
    for(let j=0;j<=sides;j++){
      const angle=j/sides*Math.PI*2,y=c.y+c.h*Math.cos(angle);
      position.push(c.x,y,c.r*Math.sin(angle));uv.push((c.x+50)/100,(y+35)/70);
    }
  }
  for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){
    const a=i*(sides+1)+j,b=a+sides+1;
    indices.push(a,a+1,b,b,a+1,b+1);
  }
  // Close the peduncle and mouth rather than leaving open, paper-thin ends.
  for(const end of [0,rings]){
    const c=section(spec,end/rings),center=position.length/3,base=end*(sides+1);
    position.push(c.x,c.y,0);uv.push((c.x+50)/100,(c.y+35)/70);
    for(let j=0;j<sides;j++)indices.push(center,base+j+(end?0:1),base+j+(end?1:0));
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
  return g;
}

function spine(x,p){
  const q=clamp((47-x)/76,0,1);
  const z=p.bend*22*q*q+p.tail*7*q*q*q;
  const slope=-(p.bend*44*q+p.tail*21*q*q)/76;
  return {z,angle:-Math.atan(slope)};
}
function flexible(geometry){
  const positions=geometry.attributes.position.array.slice(),normals=geometry.attributes.normal.array.slice();
  return p=>{
    const position=geometry.attributes.position,normal=geometry.attributes.normal;
    for(let i=0;i<position.count;i++){
      const offset=i*3,x=positions[offset],y=positions[offset+1],z=positions[offset+2],s=spine(x,p);
      const c=Math.cos(s.angle),a=Math.sin(s.angle);
      position.setXYZ(i,x,y,z+s.z);
      normal.setXYZ(i,normals[offset]*c+normals[offset+2]*a,normals[offset+1],-normals[offset]*a+normals[offset+2]*c);
    }
    position.needsUpdate=normal.needsUpdate=true;
  };
}
function finGeometry(shape,root,edge){
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:.35,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.12,bevelThickness:.12,curveSegments:8});
  const a=new THREE.Color(root),b=new THREE.Color(edge),color=[],position=geometry.attributes.position;
  for(let i=0;i<position.count;i++){
    const t=Math.min(1,Math.hypot(position.getX(i),position.getY(i))/32),c=a.clone().lerp(b,t*.85);
    color.push(c.r,c.g,c.b);
  }
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(color,3));return geometry;
}
function tailShape(fancy){
  const s=new THREE.Shape(),length=fancy?37:24,height=fancy?24:19;
  s.moveTo(2,3);s.bezierCurveTo(-length*.4,5,-length*.42,height,-length,height);
  s.quadraticCurveTo(-length*1.06,height*.4,-length*.67,0);
  s.quadraticCurveTo(-length*1.06,-height*.4,-length,-height);
  s.bezierCurveTo(-length*.4,-height,-length*.4,-5,2,-3);s.closePath();return s;
}
function finShape(points){
  const s=new THREE.Shape();s.moveTo(...points[0]);for(const p of points.slice(1))s.lineTo(...p);s.closePath();return s;
}

function eyesGeometry(eye,spec){
  const positions=[],normals=[],colors=[];
  const u=(eye[0]-spec.rear)/(97-spec.rear),s=section(spec,u),z=s.r*.92;
  for(const side of [-1,1])for(const [r,color,dz,dx,dy]of [
    [eye[2]*.98,'#40363d',0,0,0],[eye[2]*.78,'#ffe7a0',.8,.15,.1],
    [eye[2]*.57,'#28242d',1.45,.45,.15],[eye[2]*.2,'#fffdec',2.2,.1,1.1],
  ]){
    const g=new THREE.SphereGeometry(1,12,8).toNonIndexed();
    g.scale(r,r,r*.42);g.translate(eye[0]-50+dx,35-eye[1]+dy,side*(z+dz));
    positions.push(...g.attributes.position.array);normals.push(...g.attributes.normal.array);
    const c=new THREE.Color(color);for(let i=0;i<g.attributes.position.count;i++)colors.push(c.r,c.g,c.b);g.dispose();
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));return g;
}

export function createFishVolume(id){
  const spec=FISH_VOLUMES[id],skin=fishSkin(id),group=new THREE.Group(),resources=[],deform=[];
  const texture=new THREE.CanvasTexture(skin.canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.MeshStandardMaterial({map:texture,roughness:.66,metalness:.02});
  const fins=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.64,side:THREE.DoubleSide});
  const eyes=new THREE.MeshBasicMaterial({vertexColors:true});resources.push(texture,material,fins,eyes);
  function mesh(geometry,mat,parent=group){const m=new THREE.Mesh(geometry,mat);parent.add(m);resources.push(geometry);return m;}
  const body=fishBodyGeometry(id);mesh(body,material);deform.push(flexible(body));
  const tailPivot=new THREE.Group();group.add(tailPivot);
  mesh(finGeometry(tailShape(id==='goldfish'),skin.colors[3],skin.colors[4]),fins,tailPivot);
  const high=id==='angelfish'?33:id==='perch'?28:spec.height+9;
  for(const sign of [-1,1]){
    const geometry=finGeometry(finShape([[-20,sign*7],[-13,sign*high],[6,sign*(high-4)],[23,sign*11]]),skin.colors[3],skin.colors[4]);
    mesh(geometry,fins);deform.push(flexible(geometry));
  }
  const wings=[];
  for(const side of [-1,1]){
    const pivot=new THREE.Group();group.add(pivot);pivot.position.set(19,-6,side*spec.thickness*.85);
    mesh(finGeometry(finShape([[0,1],[-19,-7],[-11,-12],[1,-2]]),skin.colors[3],skin.colors[4]),fins,pivot);wings.push([pivot,side]);
  }
  const eyeGeometry=eyesGeometry(skin.eye,spec);mesh(eyeGeometry,eyes);deform.push(flexible(eyeGeometry));
  const lipMaterial=new THREE.MeshStandardMaterial({color:skin.colors[3],roughness:.75});resources.push(lipMaterial);
  const mouth=mesh(new THREE.TorusGeometry(1.12,.25,6,16),lipMaterial);
  mouth.rotation.y=Math.PI/2;mouth.position.set(47.3,spec.rise||0,0);
  // Tubular whiskers remain visible from the front as well as the side.
  if(id==='catfish'||id==='carp'||id==='arowana'){
    const whiskerMaterial=new THREE.MeshStandardMaterial({color:skin.colors[3],roughness:.7});resources.push(whiskerMaterial);
    for(const side of [-1,1]){
      const points=[[45,0,side*1.5],[49,-2,side*5],[47,id==='catfish'?-9:-5,side*(id==='catfish'?16:6)]].map(p=>new THREE.Vector3(...p));
      mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),10,.35,5,false),whiskerMaterial);
    }
  }
  return {group,
    pose(p){
      group.position.set(p.x,200-p.drawY,p.depth*226);group.scale.setScalar(p.width/100);
      group.rotation.set(0,p.yaw,0);group.rotateZ(p.pitch);
      for(const bend of deform)bend(p);
      const tailX=spec.rear-50,s=spine(tailX,p);
      tailPivot.position.set(tailX,0,s.z);tailPivot.rotation.y=s.angle+p.tail*.8;
      for(const [wing,side]of wings){const s=spine(19,p);wing.position.z=side*spec.thickness*.85+s.z;wing.rotation.set(side*(.6+p.fin*2),s.angle,side*.13);}
    },
    dispose(){for(const r of resources)r.dispose();group.removeFromParent();},
  };
}
