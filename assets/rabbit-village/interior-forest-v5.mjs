// Detailed cottage pass. Earlier art modules, approved rabbits, controls and save data stay intact.
import { InteriorView as PreviousInterior } from './interior-forest-v4.mjs?v=look-20261212';
import * as THREE from './vendor/three.module.js';
import { FURNITURE, footprint, roomSize } from './model.mjs';
import { COTTAGE as C } from './scene-depth.mjs';
import { batchFurniture, leafGeometry } from './cottage-v5/geometry.mjs';
import { cottageGarden } from './cottage-v5/garden.mjs';
import { aquariumSurface } from './aquarium.mjs';

export class InteriorView extends PreviousInterior {
  constructor(host,onFailure){
    super(host,onFailure);
    this.renderer.shadowMap.type=THREE.PCFShadowMap;
    this.camera.far=120;this.camera.updateProjectionMatrix();
    this.scene.background=new THREE.Color('#b1cfca');this.scene.fog=new THREE.Fog('#b1cfca',80,180);
    this.gardenTexture=new THREE.TextureLoader().load(new URL('./cottage-v5/lake-distance.webp',import.meta.url).href,()=>{if(!this.artDisposed&&this.gardenReflection)this.gardenReflection.needsUpdate=true;});
    this.gardenTexture.colorSpace=THREE.SRGBColorSpace;this.resources.push(this.gardenTexture);
    const grassCanvas=document.createElement('canvas');grassCanvas.width=grassCanvas.height=256;
    const grass=grassCanvas.getContext('2d');grass.fillStyle='#e6e8d6';grass.fillRect(0,0,256,256);
    for(let i=0;i<2600;i++){const x=(i*73.31)%256,y=(i*31.79)%256;grass.strokeStyle=i%3?'#c4cbb0':'#f0eed8';grass.globalAlpha=.2+(i%4)*.07;grass.lineWidth=.6;grass.beginPath();grass.moveTo(x,y);grass.lineTo(x+Math.sin(i)*1.8,y-2-i%3);grass.stroke();}
    this.grassTexture=new THREE.CanvasTexture(grassCanvas);this.grassTexture.colorSpace=THREE.SRGBColorSpace;this.grassTexture.wrapS=this.grassTexture.wrapT=THREE.RepeatWrapping;this.grassTexture.repeat.set(24,3);this.resources.push(this.grassTexture);
    this.gardenReflection=this.gardenTexture.clone();this.gardenReflection.mapping=THREE.EquirectangularReflectionMapping;
    this.resources.push(this.gardenReflection);
    // A small data texture gives the lake fine ripples without another render pass.
    const size=64,pixels=new Uint8Array(size*size*4);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=(y*size+x)*4;pixels[i]=128+Math.sin(x*.4+y*.8)*18;pixels[i+1]=128+Math.cos(y*.65+x*.2)*14;pixels[i+2]=252;pixels[i+3]=255;
    }
    this.waterNormals=new THREE.DataTexture(pixels,size,size);this.waterNormals.wrapS=this.waterNormals.wrapT=THREE.RepeatWrapping;this.waterNormals.repeat.set(26,22);this.waterNormals.needsUpdate=true;this.resources.push(this.waterNormals);
    // Colour and height information have different colour-space roles, even when sharing a source.
    this.grainBump=this.woodTexture.clone();this.weaveBump=this.clothTexture.clone();
    for(const map of [this.grainBump,this.weaveBump]){map.colorSpace=THREE.NoColorSpace;map.needsUpdate=true;this.resources.push(map);}
  }
  material(color,pattern){
    const m=super.material(color,pattern);
    if(pattern==='wood'){m.bumpMap=this.grainBump||null;m.bumpScale=.009;m.roughness=.7;}
    if(pattern==='cloth'||pattern==='rug'){m.bumpMap=this.weaveBump||null;m.bumpScale=.004;m.roughness=1;}
    if(pattern==='ceramic'){m.roughness=.24;m.metalness=.03;}
    if(pattern==='brass'){m.roughness=.36;m.metalness=.62;}
    if(pattern==='leaf')m.side=THREE.DoubleSide;
    return m;
  }
  leg(parent,x,z,height=.65){
    const profile=[[.032,0],[.042,.035],[.043,.08],[.029,.13],[.025,.38],[.039,.47],[.041,.52],[.037,.55],[.037,1]].map(([r,t])=>new THREE.Vector2(r,t*height));
    this.mesh(new THREE.LatheGeometry(profile,16),C.oak,parent,x,0,z,'wood');
  }
  tube(parent,points,color,radius=.004,closed=false,pattern){
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),closed,'centripetal');
    return this.mesh(new THREE.TubeGeometry(curve,Math.max(8,points.length*5),radius,4,closed),color,parent,0,0,0,pattern);
  }
  piping(g,x,y,z,w,d,color,vertical=false){
    const r=.055,points=[];
    for(const [cx,cz,start]of [[w/2-r,d/2-r,0],[-w/2+r,d/2-r,Math.PI/2],[-w/2+r,-d/2+r,Math.PI],[w/2-r,-d/2+r,Math.PI*1.5]]){
      for(let i=0;i<=4;i++){const a=start+i*Math.PI/8,px=cx+Math.cos(a)*r,pz=cz+Math.sin(a)*r;points.push(vertical?[x+px,y+pz,z]:[x+px,y,z+pz]);}
    }
    this.tube(g,points,color,.0035,true);
  }
  leaf(g,x,y,z,dx,dy,dz,color=C.trim,width=.11){
    const leaf=this.mesh(leafGeometry(),color,g,x,y,z,'leaf'),direction=new THREE.Vector3(dx,dy,dz);
    leaf.scale.set(width,direction.length(),width);leaf.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());return leaf;
  }
  vase(g,x,y,z){
    const profile=[[.045,0],[.08,.015],[.09,.09],[.07,.16],[.035,.21],[.035,.25],[.042,.26]].map(p=>new THREE.Vector2(...p));
    this.mesh(new THREE.LatheGeometry(profile,24),C.cream,g,x,y,z,'ceramic');
    for(let i=0;i<3;i++){
      const dx=(i-1)*.11,top=y+.47+(i%2)*.09;
      this.tube(g,[[x,y+.2,z],[x+dx*.5,y+.35,z],[x+dx,top,z+.025]],'#788559',.004);
      for(let j=0;j<3;j++){const t=j/4,py=y+.32+t*.19,px=x+dx*(.3+t);this.leaf(g,px,py,z,(j%2?1:-1)*.09,.055,.025,C.sage,.055);}
    }
  }
  tea(g,x,z){
    const saucer=this.mesh(new THREE.CylinderGeometry(.145,.13,.016,24),C.cream,g,x,.837,z,'ceramic');
    const cup=[[.047,0],[.052,.015],[.065,.095],[.064,.11],[.052,.11],[.05,.095]].map(p=>new THREE.Vector2(...p));
    this.mesh(new THREE.LatheGeometry(cup,24),C.cream,g,x,.851,z,'ceramic');
    this.mesh(new THREE.CylinderGeometry(.05,.05,.004,24),'#956b40',g,x,.944,z,'ceramic');
    const handle=this.mesh(new THREE.TorusGeometry(.038,.008,6,16,Math.PI*1.6),C.cream,g,x+.073,.908,z,'ceramic');handle.rotation.z=-Math.PI*.3;
    this.mesh(new THREE.TorusGeometry(.123,.0025,4,28),'#b9a57c',g,x,.849,z,'brass').rotation.x=Math.PI/2;
    saucer.castShadow=false;
  }
  pottedPlant(parent,item){
    const g=new THREE.Group(),f=footprint(item);g.position.set(item.x+f.w/2,0,item.y+f.h/2);g.rotation.y=item.rotation===1?Math.PI/2:0;parent.add(g);
    const profile=[[.18,0],[.2,.04],[.245,.3],[.26,.32],[.26,.38],[.23,.39]].map(p=>new THREE.Vector2(...p));
    this.mesh(new THREE.LatheGeometry(profile,28),C.clay,g,0,.025,0,'ceramic');
    this.mesh(new THREE.CylinderGeometry(.226,.226,.018,24),'#665a3b',g,0,.387,0);
    for(let i=0;i<9;i++){
      const a=i*2.4,dx=Math.sin(a)*(.19+i%2*.08),dz=Math.cos(a)*(.19+i%2*.08),height=.42+i%3*.15;
      this.tube(g,[[0,.38,0],[dx*.4,.55,dz*.4],[dx*.7,.38+height*.75,dz*.7]],C.trim,.005);
      this.leaf(g,dx*.4,.51,dz*.4,dx,height,dz,i%2?C.trim:C.sage,.22);
      this.tube(g,[[dx*.4,.51,dz*.4],[dx*.85,.51+height*.5,dz*.85],[dx*1.4,.51+height,dz*1.4]],'#a1b17f',.002);
    }
    return g;
  }
  furnishing(parent,item){
    if(item.item==='plant')this.pottedPlant(parent,item);else super.furnishing(parent,item);
    const g=parent.children.at(-1),{w,h:d}=FURNITURE[item.item];g.name='furniture:'+item.item;
    if(item.item==='table'){
      for(const z of [-d/2+.17,d/2-.17])this.rounded(g,0,.62,z,w-.34,.14,.055,C.oak,'wood',.015);
      for(const x of [-w/2+.17,w/2-.17])this.rounded(g,x,.62,0,.055,.14,d-.3,C.oak,'wood',.015);
      for(const x of [-.72,.72])for(const z of [-.33,.33])this.oval(g,x,.818,z,.009,.003,.009,C.darkOak);
      this.tea(g,-.62,.09);this.tea(g,.61,.14);
      const teapot=[[.065,0],[.11,.04],[.12,.1],[.085,.16],[.075,.18]].map(p=>new THREE.Vector2(...p));
      this.mesh(new THREE.LatheGeometry(teapot,28),C.sage,g,.42,.84,-.22,'ceramic');
      this.mesh(new THREE.CylinderGeometry(.08,.09,.016,24),C.sage,g,.42,1.025,-.22,'ceramic');this.oval(g,.42,1.045,-.22,.023,.025,.023,C.darkOak);
      this.tube(g,[[.49,.89,-.22],[.57,.91,-.22],[.64,.99,-.22]],C.sage,.025);
      this.mesh(new THREE.TorusGeometry(.07,.014,6,20),C.sage,g,.3,.95,-.22,'ceramic');
      this.mesh(new THREE.CylinderGeometry(.12,.11,.014,24),C.cream,g,-.35,.84,-.25,'ceramic');
      for(let i=0;i<2;i++){const biscuit=this.mesh(new THREE.CylinderGeometry(.05,.05,.02,16),'#c99d58',g,-.38+i*.07,.862,-.25);biscuit.rotation.z=i*.07;}
    }else if(item.item==='chair'){
      this.piping(g,0,.56,.02,.69,.64,'#c9c6a1');
      this.tube(g,[[-.31,.52,-.27],[-.33,.46,-.35],[-.29,.4,-.34]],C.sage,.01);
      for(const x of [-.34,.34])this.box(g,x,.23,0,.035,.045,.64,C.darkOak,'wood');
    }else if(item.item==='sofa'){
      this.piping(g,0,.75,-.447,w-.3,.51,'#a3ad85',true);
      this.tube(g,[[0,.5,-.448],[0,.74,-.448],[0,1,-.448]],'#a3ad85',.003);
      for(const side of [-1,1])this.piping(g,side*.44,.587,.08,.75,.64,'#b5bc94');
      for(const side of [-1,1]){
        const pillow=new THREE.Group();pillow.position.set(side*.5,.78,-.024);pillow.rotation.z=side*.13;g.add(pillow);
        this.piping(pillow,0,0,0,.35,.29,'#c7bda3',true);this.oval(pillow,0,0,.005,.012,.012,.005,'#c7bda3');
      }
      const blanket=new THREE.PlaneGeometry(.38,.88,12,20),pos=blanket.attributes.position;
      for(let i=0;i<pos.count;i++){
        const along=(pos.getY(i)+.44)/.88,z=-.23+along*.85,y=along<.78?.61+Math.sin(pos.getX(i)*55)*.008:.61-(along-.78)*1.32;
        pos.setXYZ(i,pos.getX(i)-.6,y,z);
      }blanket.computeVertexNormals();
      const throwMesh=this.mesh(blanket,C.rose,g,0,0,0,'cloth');throwMesh.material.side=THREE.DoubleSide;
      for(let i=0;i<10;i++)this.tube(g,[[-.77+i*.038,.33,.62],[-.77+i*.038,.29,.63]],C.rose,.006);
    }else if(item.item==='bed'){
      this.piping(g,0,.682,0,w-.26,d-.27,'#c6bca3');
      for(const x of [-.44,.44])this.piping(g,x,.776,-d/2+.4,.64,.35,'#d4cab2');
      for(let x=-.72;x<=.73;x+=.24)this.tube(g,[[x,.714,-.24],[x+.008,.717,.19],[x,.714,.61]],'#b0b78c',.002);
      for(let z=-.24;z<.62;z+=.21)this.tube(g,[[-.76,.714,z],[0,.717,z+.008],[.76,.714,z]],'#b0b78c',.002);
      this.rounded(g,0,.27,d/2-.06,w-.3,.14,.07,C.oak,'wood',.03);
    }else if(item.item==='shelf'){
      for(let row=0;row<3;row++)for(let i=0;i<5;i++){
        const book=new THREE.Group(),y=.35+row*.49;book.position.set(-.72+i*.25,y,.06);book.rotation.z=i===4?-.12:0;g.add(book);
        for(const dy of [-.1,.1])this.box(book,0,dy,.187,.133,.012,.01,'#cfbc87');
        this.box(book,0,.163+(i%2)*.06,0,.13,.012,.3,'#d8cdb4');
        this.box(book,0,.005,.19,.065,.042,.01,['#e4d7b5',C.rose,C.sage][i%3]);
      }
      this.rounded(g,0,.057,0,w-.16,.07,d-.05,C.darkOak,'wood',.02);
      for(const side of [-1,1])this.box(g,side*.9,.75,.38,.012,1.22,.028,'#c6a06c','wood');
    }else if(item.item==='lamp'){
      for(const y of [.13,.36,.88,1.02])this.mesh(new THREE.TorusGeometry(.045,.012,6,18),'#a48b57',g,0,y,0,'brass').rotation.x=Math.PI/2;
      this.tube(g,[[.13,1.26,0],[.15,1.04,0],[.15,.91,0]],'#9b8452',.0035,false,'brass');this.oval(g,.15,.9,0,.014,.021,.014,C.darkOak);
    }else if(item.item==='rug'){
      this.piping(g,0,.034,0,w-.22,d-.22,'#a9a580');
    }
    batchFurniture(g,this.roomResources);
  }
  window(x){
    const first=this.room.children.length;super.window(x);
    for(const mesh of this.room.children.slice(first))if(mesh.isMesh&&mesh.material===this.windowMaterial)mesh.removeFromParent();
    // Real openings, deep sills and small hinges; no scenery plane glued to the glass.
    this.box(this.room,x,.846,-.06,2.3,.035,.28,C.cream,'wood');
    for(const side of [-1,1])for(const y of [1.12,1.96])this.rounded(this.room,x+side*1.12,y,.15,.035,.075,.025,'#a08c5a','brass',.006);
    const latch=this.mesh(new THREE.TorusGeometry(.034,.007,6,16,Math.PI*1.5),'#a08c5a',this.room,x+.09,1.61,.19,'brass');latch.rotation.z=-Math.PI/4;
  }
  mountAquarium(x,ids){
    const tank=new THREE.Group();
    tank.name='cottage-aquarium';tank.position.set(x,1.25,0);this.room.add(tank);
    // Sit between the existing wall clock and the wainscot, clear of the floor.
    const rail=.392,post=1.09;
    for(const side of [-1,1]){
      this.rounded(tank,0,side*rail,.104,2.29,.054,.248,C.oak,'wood',.013);
      this.rounded(tank,side*post,0,.094,.077,.745,.219,C.darkOak,'wood',.012);
      for(const y of [-rail,rail])this.oval(tank,side*post,y,.227,.015,.015,.006,'#d3a257');
    }
    this.box(tank,0,-.365,.12,2.12,.016,.2,'#d3a257','brass');
    // The distant plants and fish sit behind clear glass and a foreground gravel bed.
    this.tankSurface=aquariumSurface(1.5);
    this.tankSurface.update(ids,performance.now(),this.reduced);
    const texture=new THREE.CanvasTexture(this.tankSurface.canvas);
    texture.colorSpace=THREE.SRGBColorSpace;
    texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;
    texture.offset.set(.024,.071);texture.repeat.set(.952,.867);
    this.tankTexture=texture;
    const water=new THREE.MeshBasicMaterial({map:texture,toneMapped:false});
    const glass=new THREE.MeshStandardMaterial({color:'#c6fdf6',envMap:this.gardenReflection,envMapIntensity:.6,
      transparent:true,opacity:.1,roughness:.09,depthWrite:false});
    this.roomResources.push(texture,water,glass);
    for(const [z,material] of [[.018,water],[.193,glass]]){
      const pane=this.mesh(new THREE.PlaneGeometry(2.13,.75),C.trim,tank,0,0,z);
      pane.material=material;pane.castShadow=false;pane.receiveShadow=false;
    }
    for(let i=0;i<27;i++){
      const r=.021+.012*Math.cos(i*3);
      this.oval(tank,-1+i/13,-.348,.076+.045*Math.sin(i*2),r*1.7,r*.94,r,i%2?C.sage:C.floor);
    }
    for(const side of [-1,1])for(let i=0;i<5;i++){
      this.leaf(tank,side*.91,-.35,.131,(i-2)*.05,.13+.08*Math.cos(i*4),.015,C.sage,.055);
    }
    batchFurniture(tank,this.roomResources);
  }
  rebuild(world){
    super.rebuild(world);
    const {w,h}=roomSize(world);
    // The existing exit interaction is a timber door, rather than an opening onto a blank sky.
    this.buildingRoom=true;
    const door=new THREE.Group();door.name='cottage-exit-door';door.position.set(w/2,0,h-.035);this.room.add(door);
    this.rounded(door,0,1.15,0,1.78,2.3,.085,C.oak,'wood',.035);
    for(const x of [-.43,.43])for(const [y,height]of [[.57,.85],[1.62,.85]]){
      this.rounded(door,x,y,-.051,.72,height,.025,C.darkOak,'wood',.025);
      this.rounded(door,x,y,-.069,.64,height-.08,.024,C.oak,'wood',.025);
    }
    this.rounded(door,-.67,1.12,-.085,.055,.17,.025,'#a08c5a','brass',.012);
    this.tube(door,[[-.67,1.13,-.11],[-.6,1.13,-.15],[-.51,1.13,-.15]],'#a08c5a',.012,false,'brass');
    for(const y of [.3,1.15,2])this.rounded(door,.82,y,-.07,.035,.09,.03,'#a08c5a','brass',.005);
    batchFurniture(door,this.roomResources);
    this.mountAquarium(w/2,world.aquarium);
    this.buildingRoom=false;
    this.windowGarden=cottageGarden(this,w,this.gardenTexture);this.room.add(this.windowGarden.group);
    for(const light of this.scene.children){
      if(light.isDirectionalLight){light.color.set('#fff3d2');light.intensity=2.15;light.position.set(w/2-3,7,-5);light.target.position.set(w/2,0,h/2);}
      if(light.isHemisphereLight){light.color.set('#f4edd7');light.groundColor.set('#85815b');light.intensity=1.8;}
    }
  }
  dispose(){this.artDisposed=true;super.dispose();}
  draw(world,actor,time=performance.now()){
    if(this.tankSurface?.update(world.aquarium,time,this.reduced))this.tankTexture.needsUpdate=true;
    if(this.windowGarden){const wave=this.reduced?0:Math.sin(time*.00035);this.windowGarden.shimmer.position.x=wave*.12;if(!this.reduced)this.waterNormals.offset.set(time*.000002,time*.000001);}
    super.draw(world,actor,time);
  }
}
