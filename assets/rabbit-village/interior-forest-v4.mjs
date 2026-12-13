// Retain the established controls and rabbits; only the cottage art changes.
import { InteriorView as PreviousInterior } from './interior-forest-v3.mjs?v=east-road-20261213';
import * as THREE from './vendor/three.module.js';
import { FURNITURE, footprint, roomSize, PEOPLE } from './model.mjs?v=east-road-20261213';
import { COTTAGE as C, KITCHEN_BAY } from './scene-depth.mjs?v=east-road-20261213';
import { upgrade } from './homestead.mjs?v=east-road-20261213';

function arch(width,height,x=0,y=0,Type=THREE.Shape){
  const s=new Type(),r=width/2;
  s.moveTo(x-r,y);s.lineTo(x+r,y);s.lineTo(x+r,y+height-r);
  s.absarc(x,y+height-r,r,0,Math.PI,false);s.lineTo(x-r,y);return s;
}

export class InteriorView extends PreviousInterior {
  constructor(host,onFailure){
    super(host,onFailure);
    this.renderer.toneMappingExposure=1;
    for(const light of this.scene.children){
      if(light.isHemisphereLight){light.color.set(C.cream);light.groundColor.set('#75684f');light.intensity=1.7;}
      if(light.isDirectionalLight){light.color.set('#fff0d1');light.intensity=2.2;light.position.set(2,6,-3);light.target.position.set(7,0,5);}
    }
    this.scene.background=new THREE.Color(C.plaster);
  }
  texture(kind){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
    const g=canvas.getContext('2d');
    g.fillStyle=kind==='rug'?'#f6eddb':'#fff9ee';g.fillRect(0,0,512,512);
    if(kind==='wood'){
      for(let i=0;i<110;i++){g.strokeStyle=i%3?'#96754b':'#c9b58e';g.globalAlpha=.08+i%4*.025;g.lineWidth=i%5===0?1.7:.7;g.beginPath();
        for(let y=0;y<=512;y+=32){const x=i*4.8+Math.sin(y*.016+i)*2;y?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();}
    }else if(kind==='cloth'||kind==='rug'){
      g.strokeStyle='#a69678';g.globalAlpha=.1;g.lineWidth=1;
      for(let i=0;i<512;i+=5){g.beginPath();g.moveTo(i,0);g.lineTo(i,512);g.moveTo(0,i);g.lineTo(512,i);g.stroke();}
      if(kind==='rug'){
        g.globalAlpha=1;g.strokeStyle=C.sage;g.lineWidth=12;g.strokeRect(32,32,448,448);g.lineWidth=3;g.strokeRect(48,48,416,416);
        this.leafPattern(g,256,270,1.3,C.sage);
        for(const [x,y,angle] of [[80,80,-.5],[432,80,.5],[80,432,-2.4],[432,432,2.4]]){g.save();g.translate(x,y);g.rotate(angle);this.leafPattern(g,0,0,.32,C.sage);g.restore();}
      }
    }
    g.globalAlpha=1;const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;this.resources.push(texture);return texture;
  }
  leafPattern(g,x,y,scale,color){
    g.save();g.translate(x,y);g.scale(scale,scale);g.strokeStyle=color;g.fillStyle=color;g.lineWidth=4;g.beginPath();g.moveTo(0,65);g.quadraticCurveTo(-3,0,0,-76);g.stroke();
    for(let i=0;i<3;i++)for(const side of [-1,1]){g.beginPath();g.ellipse(side*(19+i*3),-40+i*35,12,27,-side*.8,0,Math.PI*2);g.fill();}
    g.beginPath();g.ellipse(0,-76,11,23,0,0,Math.PI*2);g.fill();g.restore();
  }
  material(color,pattern){
    const key=color+':'+(pattern||'');if(this.materials.has(key))return this.materials.get(key);
    const map=pattern==='wood'?this.woodTexture:pattern==='cloth'?this.clothTexture:pattern==='rug'?this.rugTexture:null;
    const material=new THREE.MeshStandardMaterial({color,map,roughness:pattern==='wood'?.79:.94,metalness:0});
    this.resources.push(material);this.materials.set(key,material);return material;
  }
  rounded(parent,x,y,z,w,h,d,color,pattern,radius=.07){
    const bevel=Math.min(.025,w/8,h/8,d/8),cw=w-bevel*2,ch=h-bevel*2,depth=d-bevel*2,r=Math.min(radius,cw/2,ch/2);
    const shape=new THREE.Shape();shape.moveTo(r,0);shape.lineTo(cw-r,0);shape.quadraticCurveTo(cw,0,cw,r);shape.lineTo(cw,ch-r);shape.quadraticCurveTo(cw,ch,cw-r,ch);shape.lineTo(r,ch);shape.quadraticCurveTo(0,ch,0,ch-r);shape.lineTo(0,r);shape.quadraticCurveTo(0,0,r,0);
    const geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:5});geometry.translate(-cw/2,-ch/2,-depth/2);
    return this.mesh(geometry,color,parent,x,y,z,pattern);
  }
  leg(parent,x,z,height=.65){
    this.mesh(new THREE.CylinderGeometry(.05,.031,height,8),C.darkOak,parent,x,height/2,z);
  }
  botanical(parent,x,y,z,size,color){
    if(!this.botanicalTexture){
      const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const g=canvas.getContext('2d');
      this.leafPattern(g,128,139,1,'#ffffff');this.botanicalTexture=new THREE.CanvasTexture(canvas);this.botanicalTexture.colorSpace=THREE.SRGBColorSpace;this.resources.push(this.botanicalTexture);
    }
    const material=new THREE.MeshStandardMaterial({color,map:this.botanicalTexture,transparent:true,depthWrite:false,side:THREE.DoubleSide});
    this.roomResources.push(material);
    const mesh=this.mesh(new THREE.PlaneGeometry(size,size),color,parent,x,y,z);mesh.rotation.x=-Math.PI/2;mesh.material=material;mesh.castShadow=false;
  }
  furnishing(parent,item){
    const f=footprint(item),def=FURNITURE[item.item],w=def.w,d=def.h,g=new THREE.Group();
    g.position.set(item.x+f.w/2,0,item.y+f.h/2);g.rotation.y=(item.rotation||0)*Math.PI/2;parent.add(g);
    if(item.item==='rug'){
      const rug=this.box(g,0,.018,0,w-.08,.026,d-.08,C.cream,'rug');rug.castShadow=false;
      for(let i=0;i<16;i++)for(const side of [-1,1])this.box(g,-w/2+.08+i*(w-.16)/15,.02,side*d/2,.024,.018,.11,C.cream);
    }else if(item.item==='bed'){
      this.rounded(g,0,.31,0,w-.13,.25,d-.12,C.oak,'wood');
      for(const x of [-w/2+.13,w/2-.13])for(const z of [-d/2+.13,d/2-.13]){this.leg(g,x,z,z<0?1.23:.55);this.oval(g,x,z<0?1.23:.55,z,.085,.09,.085,C.oak);}
      const head=this.mesh(new THREE.ExtrudeGeometry(arch(w-.15,1.22),{depth:.1,bevelEnabled:true,bevelSize:.025,bevelThickness:.02,bevelSegments:2}),C.oak,g,0,0,-d/2);
      for(const x of [-.72,-.36,0,.36,.72])this.box(g,x,.61,-d/2+.13,.018,1,.012,C.darkOak);
      this.rounded(g,0,.53,0,w-.2,.23,d-.2,C.cream,'cloth');
      this.rounded(g,0,.67,.25,w-.18,.08,d-1,C.sage,'cloth');
      for(const x of [-.44,.44])this.rounded(g,x,.71,-d/2+.4,.74,.15,.45,C.cream,'cloth',.13);
      this.botanical(g,0,.716,.2,.75,C.cream);
      this.rounded(g,0,.73,d/2-.28,w-.18,.07,.36,C.rose,'cloth');
      for(let i=0;i<15;i++)this.box(g,-.82+i*.118,.69,d/2-.07,.022,.09,.025,C.rose);
    }else if(item.item==='table'){
      for(const x of [-w/2+.17,w/2-.17])for(const z of [-d/2+.17,d/2-.17])this.leg(g,x,z,.72);
      this.rounded(g,0,.75,0,w-.08,.13,d-.08,C.oak,'wood',.12);
      this.rounded(g,0,.823,0,.73,.016,d-.13,C.cream,'cloth',.025);
      this.botanical(g,0,.837,.12,.47,C.sage);this.vase(g,0,.83,-.13);
    }else if(item.item==='chair'){
      for(const x of [-.34,.34])for(const z of [-.32,.32])this.leg(g,x,z,.43);
      this.rounded(g,0,.44,0,.86,.09,.86,C.oak,'wood',.15);this.rounded(g,0,.52,.02,.75,.08,.7,C.sage,'cloth',.15);
      const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(-.37,.45,-.34),new THREE.Vector3(-.37,.92,-.34),new THREE.Vector3(0,1.14,-.34),new THREE.Vector3(.37,.92,-.34),new THREE.Vector3(.37,.45,-.34)]);
      this.mesh(new THREE.TubeGeometry(curve,24,.04,6,false),C.oak,g,0,0,0);
      for(const x of [-.22,0,.22])this.mesh(new THREE.CylinderGeometry(.022,.025,.52,6),C.oak,g,x,.77,-.34);
    }else if(item.item==='sofa'){
      for(const x of [-.76,.76])for(const z of [-.3,.3])this.leg(g,x,z,.2);
      this.rounded(g,0,.3,0,w-.12,.23,d-.08,C.oak,'wood',.14);
      this.rounded(g,0,.75,-.32,w-.14,.65,.24,C.sage,'cloth',.2);
      for(const side of [-1,1]){
        this.rounded(g,side*.44,.49,.08,.81,.2,.73,C.sage,'cloth',.16);
        this.rounded(g,side*.89,.57,.02,.18,.45,.88,C.oak,'wood',.1);
        const cushion=this.rounded(g,side*.5,.78,-.12,.43,.37,.16,C.cream,'cloth',.1);cushion.rotation.z=side*.13;
      }
      const pillow=this.rounded(g,.13,.76,-.06,.37,.34,.17,C.rose,'cloth',.09);pillow.rotation.z=-.18;
    }else if(item.item==='shelf'){
      this.mesh(new THREE.ExtrudeGeometry(arch(w-.08,1.75),{depth:.09,bevelEnabled:true,bevelSize:.025,bevelThickness:.02,bevelSegments:2}),C.oak,g,0,0,-d/2+.05,'wood');
      for(const side of [-1,1])this.rounded(g,side*(w/2-.08),.74,0,.12,1.48,d-.12,C.oak,'wood');
      for(let row=0;row<3;row++){
        const y=.13+row*.49;this.rounded(g,0,y,0,w-.08,.08,d-.1,C.oak,'wood',.035);
        for(let i=0;i<5;i++){const book=this.rounded(g,-.72+i*.25,y+.22,.06,.18,.32+(i%2)*.06,.37,[C.sage,C.rose,C.cream,C.oak,C.trim][(i+row)%5],null,.025);book.rotation.z=i===4?-.12:0;}
      }
      for(let i=0;i<7;i++){const leaf=this.oval(g,.75+Math.sin(i)*.06,1.55-i*.14,.44,.085,.13,.035,i%2?C.sage:C.trim);leaf.rotation.z=.6;}
    }else if(item.item==='lamp'){
      this.mesh(new THREE.CylinderGeometry(.25,.29,.08,24),C.oak,g,0,.045,0);
      this.mesh(new THREE.CylinderGeometry(.035,.045,1.15,12),C.oak,g,0,.64,0);
      this.mesh(new THREE.TorusGeometry(.06,.015,6,16),C.darkOak,g,0,1.09,0).rotation.x=Math.PI/2;
      const geometry=new THREE.CylinderGeometry(.18,.34,.38,48,1,true),positions=geometry.attributes.position;
      for(let i=0;i<positions.count;i++){const angle=Math.atan2(positions.getZ(i),positions.getX(i)),factor=1+Math.cos(angle*24)*.025;positions.setX(i,positions.getX(i)*factor);positions.setZ(i,positions.getZ(i)*factor);}geometry.computeVertexNormals();
      const shade=this.mesh(geometry,C.cream,g,0,1.27,0,'cloth'),shadeMaterial=new THREE.MeshStandardMaterial({color:C.cream,map:this.clothTexture,roughness:1,emissive:'#ebbd71',emissiveIntensity:.13,side:THREE.DoubleSide});this.roomResources.push(shadeMaterial);shade.material=shadeMaterial;shade.name='lampshade';
      for(const [radius,y] of [[.34,1.08],[.18,1.46]])this.mesh(new THREE.TorusGeometry(radius,.012,6,40),C.oak,g,0,y,0).rotation.x=Math.PI/2;
      this.oval(g,0,1.49,0,.045,.04,.045,C.oak);const light=new THREE.PointLight('#ffdfa0',.7,4.2,2);light.position.set(0,1.15,0);g.add(light);
    }else if(item.item==='plant'){
      const profile=[[.17,0],[.22,.04],[.27,.32],[.28,.35],[.28,.4],[.24,.4]].map(([x,y])=>new THREE.Vector2(x,y));
      this.mesh(new THREE.LatheGeometry(profile,24),C.clay,g,0,.02,0);
      for(let i=0;i<10;i++){const angle=i*2.4,height=.59+i%3*.12,x=Math.sin(angle)*.17,z=Math.cos(angle)*.17;
        const leaf=this.oval(g,x,height,z,.12,.29,.045,i%2?C.sage:C.trim);leaf.rotation.set(Math.sin(angle)*.45,angle,-Math.cos(angle)*.45);
      }
    }
  }
  window(x){
    const g=this.room,outer=arch(2.55,1.95,x,.75);outer.holes.push(arch(2.27,1.72,x,.88,THREE.Path));
    this.mesh(new THREE.ExtrudeGeometry(outer,{depth:.11,bevelEnabled:true,bevelSize:.018,bevelThickness:.018,bevelSegments:2}),C.oak,g,0,0,-.025,'wood');
    const geometry=new THREE.ShapeGeometry(arch(2.26,1.7,x,.89)),pos=geometry.attributes.position,uv=geometry.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,(pos.getX(i)-x+1.13)/2.26,(pos.getY(i)-.89)/1.7);
    const view=this.mesh(geometry,C.cream,g,0,0,.005);view.material=this.windowMaterial;view.castShadow=false;
    this.box(g,x,1.72,.11,.065,1.66,.08,C.trim);this.box(g,x,1.63,.11,2.24,.065,.08,C.trim);
    this.rounded(g,x,.81,.21,2.75,.13,.55,C.oak,'wood',.04);
    this.curtains(x);
    const light=new THREE.PointLight('#ffe8bc',.35,5,2);light.position.set(x,1.7,1);g.add(light);
  }
  curtains(x){
    const g=this.room;
    for(const side of [-1,1]){
      const pleats=new THREE.PlaneGeometry(.5,1.75,12,12),position=pleats.attributes.position;
      for(let i=0;i<position.count;i++)position.setZ(i,Math.sin(position.getX(i)*55)*.035);pleats.computeVertexNormals();
      this.mesh(pleats,C.cream,g,x+side*1.14,1.69,.21,'cloth').castShadow=false;
      this.rounded(g,x+side*1.14,1.23,.26,.5,.065,.05,C.rose,null,.02);
    }
    this.mesh(new THREE.CylinderGeometry(.025,.025,2.98,10),C.darkOak,g,x,2.62,.18).rotation.z=Math.PI/2;
  }
  floor(w,h){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=512;const g=canvas.getContext('2d');
    g.fillStyle='#eddbba';g.fillRect(0,0,512,512);
    for(let row=0;row<8;row++)for(let col=-1;col<3;col++){
      const x=col*256+(row%2)*128,y=row*64;g.fillStyle=(row+col)%3===0?'#f3e4c6':'#ead4b0';g.fillRect(x+1,y+1,254,62);
      g.strokeStyle='#b5a080';g.lineWidth=1.2;g.strokeRect(x+.6,y+.6,255,63);
      g.globalAlpha=.16;for(let line=0;line<6;line++){g.beginPath();g.moveTo(x+8,y+10+line*8);g.bezierCurveTo(x+85,y+6+line*8,x+160,y+14+line*8,x+247,y+9+line*8);g.stroke();}g.globalAlpha=1;
    }
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(w/4,h/4);
    const material=new THREE.MeshStandardMaterial({color:C.floor,map:texture,roughness:.87});
    this.roomResources.push(texture,material);
    const floor=this.mesh(new THREE.PlaneGeometry(w,h),C.floor,this.room,w/2,.002,h/2);floor.rotation.x=-Math.PI/2;floor.material=material;floor.castShadow=false;
  }
  ceiling(w,h){
    const ceiling=this.box(this.room,w/2,2.95,h/2,w+.1,.1,h+.1,C.cream);
    const material=new THREE.MeshBasicMaterial({color:'#e6d9b9'});
    this.roomResources.push(material);ceiling.material=material;ceiling.castShadow=false;
  }
  rebuild(world){
    for(const resource of this.roomResources)resource.dispose();this.roomResources=[];this.room.clear();this.buildingRoom=true;
    const {w,h}=roomSize(world),g=this.room;
    this.box(g,w/2,-.09,h/2,w+.2,.18,h+.2,C.oak);this.floor(w,h);
    const wall=new THREE.Shape();wall.moveTo(0,0);wall.lineTo(w,0);wall.lineTo(w,2.9);wall.lineTo(0,2.9);wall.closePath();
    for(const x of [2,w-2])wall.holes.push(arch(2.3,1.75,x,.85,THREE.Path));
    this.mesh(new THREE.ExtrudeGeometry(wall,{depth:.18,bevelEnabled:false}),C.plaster,g,0,0,-.2);
    for(const x of [0,w]){
      const kitchenOpening=x===w&&upgrade(world,'kitchen');
      const spans=kitchenOpening?[[0,KITCHEN_BAY.start],[KITCHEN_BAY.end,h]]:[[0,h]];
      for(const [start,end] of spans){
        const width=end-start,center=(start+end)/2;
        this.box(g,x,1.45,center,.16,2.9,width,C.plaster);this.box(g,x,.38,center,.18,.76,width,C.trim);
        this.rounded(g,x,.79,center,.22,.07,width,C.oak,'wood',.025);
        this.rounded(g,x,.07,center,.22,.14,width,C.darkOak,'wood',.025);
        for(let z=start+.4;z<end;z+=.85)this.box(g,x+(x===0?.11:-.11),.38,z,.025,.65,.035,'#71836b');
      }
    }
    this.box(g,w/2,.38,.01,w,.76,.09,C.trim);this.rounded(g,w/2,.79,.04,w,.07,.14,C.oak,'wood',.02);
    for(let x=.4;x<w;x+=.85)this.box(g,x,.38,.065,.035,.65,.02,'#71836b');
    for(const x of [2,w-2])this.window(x);
    for(const [x,width] of [[(w/2-1)/2,w/2-1],[w-(w/2-1)/2,w/2-1]]){
      this.box(g,x,1.45,h+.04,width,2.9,.16,C.plaster);this.box(g,x,.38,h-.02,width,.76,.11,C.trim);
    }
    for(const x of [w/2-1,w/2+1])this.rounded(g,x,1.2,h,.14,2.4,.22,C.oak,'wood',.03);
    this.rounded(g,w/2,2.42,h,2.2,.16,.23,C.oak,'wood',.04);
    this.box(g,w/2,2.72,h,2,.35,.16,C.plaster);
    this.ceiling(w,h);
    for(const x of [0,w/2,w])this.rounded(g,x,2.81,h/2,.15,.22,h,C.oak,'wood',.035);
    this.box(g,w/2,2.77,.02,w,.14,.18,C.oak,'wood');
    // The wall clock and landscape print are decoration, never collision objects.
    const clock=this.mesh(new THREE.CylinderGeometry(.27,.27,.06,32),C.oak,g,w/2,1.95,.12);clock.rotation.x=Math.PI/2;
    const dial=this.mesh(new THREE.CircleGeometry(.225,32),C.cream,g,w/2,1.95,.16);dial.castShadow=false;
    this.box(g,w/2,2.005,.17,.016,.14,.012,C.ink);const hand=this.box(g,w/2+.045,1.97,.18,.12,.015,.012,C.ink);hand.rotation.z=.5;
    this.rounded(g,w-.11,1.68,h*.5,.08,.9,1.16,C.oak,'wood');
    const print=this.mesh(new THREE.PlaneGeometry(1,.72),C.cream,g,w-.16,1.68,h*.5);print.rotation.y=-Math.PI/2;print.material=this.windowMaterial;print.castShadow=false;
    for(const item of world.house.furniture)this.furnishing(g,item);
    this.buildingRoom=false;
    if(!this.models.size)for(const id of Object.keys(PEOPLE)){const bunny=this.bunny(id);this.models.set(id,bunny);this.players.add(bunny);}
  }
}
