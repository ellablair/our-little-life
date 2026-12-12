// Separate forest spirit models; the earlier rabbit models are retained.
import { WalkMotion } from './walk-motion.mjs';
import * as THREE from './vendor/three.module.js';
import { FURNITURE, roomSize, footprint, PEOPLE } from './model.mjs';
import { gamePalette } from './render-forest-v3.mjs';

export class InteriorView {
  constructor(host, onFailure) {
    this.walkMotion=new WalkMotion();this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;this.host=host;this.p=gamePalette();this.yaw=0;this.pitch=-.06;this.signature='';this.models=new Map();this.resources=[];this.roomResources=[];this.materials=new Map();
    this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.15;
    this.renderer.domElement.tabIndex=0;this.renderer.domElement.setAttribute('aria-label','小屋第一视角。WASD 移动，点击画面看四周，Escape 释放鼠标。');host.replaceChildren(this.renderer.domElement);
    this.scene=new THREE.Scene();this.scene.background=new THREE.Color(this.p.wall);
    this.camera=new THREE.PerspectiveCamera(65,1,.04,65);this.camera.rotation.order='YXZ';
    this.scene.add(new THREE.HemisphereLight(this.p.curtain,this.p.wood,2.3));const sun=new THREE.DirectionalLight(this.p.sunlight,3.2);sun.position.set(3,7,-3);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:.5,far:35});sun.shadow.bias=-.0002;sun.shadow.normalBias=.03;sun.target.position.set(7,0,6);this.scene.add(sun,sun.target);
    this.room=new THREE.Group();this.scene.add(this.room);this.players=new THREE.Group();this.scene.add(this.players);
    this.woodTexture=this.texture('wood');this.clothTexture=this.texture('cloth');this.rugTexture=this.texture('rug');this.furTexture=this.texture('fur');
    this.windowTexture=new THREE.TextureLoader().load(new URL('./forest-v1/lakeside.jpg',import.meta.url).href);this.windowTexture.colorSpace=THREE.SRGBColorSpace;this.resources.push(this.windowTexture);this.windowMaterial=new THREE.MeshBasicMaterial({map:this.windowTexture,toneMapped:false});this.resources.push(this.windowMaterial);
    this.onMove=e=>{if(document.pointerLockElement===this.renderer.domElement){this.yaw-=e.movementX*.0025;this.pitch=Math.max(-1.1,Math.min(1.1,this.pitch-e.movementY*.0025));}};
    this.onDown=e=>{this.drag={x:e.clientX,y:e.clientY,id:e.pointerId};if(e.pointerType==='mouse'&&!document.pointerLockElement)this.renderer.domElement.requestPointerLock?.().catch?.(()=>{});if(e.pointerType!=='mouse')this.renderer.domElement.setPointerCapture(e.pointerId);};
    this.onDrag=e=>{if(this.drag?.id===e.pointerId&&document.pointerLockElement!==this.renderer.domElement){this.yaw-=(e.clientX-this.drag.x)*.006;this.pitch=Math.max(-1.1,Math.min(1.1,this.pitch-(e.clientY-this.drag.y)*.006));this.drag={x:e.clientX,y:e.clientY,id:e.pointerId};}};
    this.onUp=()=>{this.drag=null;};this.onLost=e=>{e.preventDefault();onFailure('3D 画面暂时不可用，已经安全返回 2D。');};
    const c=this.renderer.domElement;c.addEventListener('pointerdown',this.onDown);c.addEventListener('pointermove',this.onDrag);c.addEventListener('pointerup',this.onUp);c.addEventListener('pointercancel',this.onUp);c.addEventListener('webglcontextlost',this.onLost);
  }
  texture(kind){
    // Small code-native material patterns; scenery remains the original painted asset.
    const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),p=this.p;g.fillStyle=kind==='wood'?p['wood-light']:kind==='fur'?p.wall:p.curtain;g.fillRect(0,0,256,256);
    if(kind==='wood'){for(let i=0;i<85;i++){g.strokeStyle=i%3?p.wood:p['wood-dark'];g.globalAlpha=.1+(i%4)*.025;g.lineWidth=i%5===0?1.5:.5;g.beginPath();for(let j=0;j<=8;j++){const x=i*3.1+Math.sin(j*.9+i)*2,y=j*32;j?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();}g.globalAlpha=.35;g.strokeStyle=p.wood;g.strokeRect(0,0,256,256);}
    else if(kind==='fur'){g.strokeStyle=p.wood;g.globalAlpha=.12;g.lineWidth=1;for(let i=0;i<90;i++){const x=(i*47)%256,y=(i*73)%256;g.beginPath();g.moveTo(x-2,y-3);g.quadraticCurveTo(x+2,y,x,y+4);g.stroke();}}
    else if(kind==='cloth'){g.globalAlpha=.25;g.fillStyle=p.flower;for(let i=0;i<8;i++){g.fillRect(i*32,0,15,256);g.fillRect(0,i*32,256,15);}}
    else{g.fillStyle=p.roof;g.fillRect(0,0,256,256);g.strokeStyle=p.curtain;g.lineWidth=3;g.strokeRect(12,12,232,232);g.strokeRect(20,20,216,216);for(let y=48;y<230;y+=55)for(let x=48;x<230;x+=55){g.fillStyle=p.petal;for(let j=0;j<5;j++){g.beginPath();g.ellipse(x+Math.sin(j*1.26)*9,y+Math.cos(j*1.26)*9,6,10,-j*1.26,0,Math.PI*2);g.fill();}g.fillStyle=p.butter;g.beginPath();g.arc(x,y,5,0,Math.PI*2);g.fill();}}
    g.globalAlpha=1;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;this.resources.push(t);return t;
  }
  material(color,pattern){const key=color+':'+(pattern||'');if(this.materials.has(key))return this.materials.get(key);const options={color:pattern?this.p.curtain:color,map:pattern==='wood'?this.woodTexture:pattern==='cloth'?this.clothTexture:pattern==='rug'?this.rugTexture:pattern==='fur'?this.furTexture:null};const m=new THREE.MeshToonMaterial(options);this.resources.push(m);this.materials.set(key,m);return m;}

  mesh(geometry,color,parent,x,y,z,pattern){(this.buildingRoom?this.roomResources:this.resources).push(geometry);const mesh=new THREE.Mesh(geometry,this.material(color,pattern));mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
  box(parent,x,y,z,w,h,d,color,pattern){return this.mesh(new THREE.BoxGeometry(w,h,d),color,parent,x,y,z,pattern);}
  oval(parent,x,y,z,sx,sy,sz,color){const m=this.mesh(new THREE.SphereGeometry(1,12,8),color,parent,x,y,z);m.scale.set(sx,sy,sz);return m;}
  flowers(parent,x,y,z,size=.16,color=this.p.flower){const p=this.p;this.mesh(new THREE.CylinderGeometry(.015,.02,size*2,5),p.leaf,parent,x,y-size,z);for(let i=0;i<5;i++)this.oval(parent,x+Math.sin(i*1.26)*size*.52,y+Math.cos(i*1.26)*size*.52,z,size*.42,size*.55,size*.22,color);this.oval(parent,x,y,z+.035,size*.25,size*.25,size*.22,p.butter);}
  vase(parent,x,y,z){const p=this.p;this.mesh(new THREE.CylinderGeometry(.07,.11,.23,12),p.curtain,parent,x,y+.11,z);this.flowers(parent,x,y+.49,z,.12,p.roof);this.flowers(parent,x+.13,y+.4,z+.03,.1,p.butter);this.flowers(parent,x-.12,y+.38,z-.02,.09,p.flower);}
  glasses(parent){
    const rounded=(path,w,h,r)=>{path.moveTo(-w/2+r,-h/2);path.lineTo(w/2-r,-h/2);path.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);path.lineTo(w/2,h/2-r);path.quadraticCurveTo(w/2,h/2,w/2-r,h/2);path.lineTo(-w/2+r,h/2);path.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);path.lineTo(-w/2,-h/2+r);path.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);return path;};
    const frame=rounded(new THREE.Shape(),.225,.17,.045);frame.holes.push(rounded(new THREE.Path(),.184,.129,.028));
    for(const side of [-1,1]){this.mesh(new THREE.ExtrudeGeometry(frame,{depth:.018,bevelEnabled:false,curveSegments:6}),this.p.glasses,parent,side*.139,.935,.295);this.box(parent,side*.262,.94,.16,.018,.022,.3,this.p.glasses);}
    this.box(parent,0,.95,.308,.075,.021,.02,this.p.glasses);
  }
  bunny(id){
    const p=this.p,g=new THREE.Group(),ella=id==='362587048',bodyColor=ella?p['ella-white']:p.wall;
    const profile=[[0,.1],[.15,.1],[.28,.15],[.36,.3],[.38,.47],[.35,.65],[.29,.84],[.25,1.01],[.18,1.1],[0,1.13]].map(([x,y])=>new THREE.Vector2(x,y));
    this.mesh(new THREE.LatheGeometry(profile,24),bodyColor,g,0,0,0);
    for(const side of [-1,1]){this.oval(g,side*.14,ella?1.3:1.11,0,.065,ella?.24:.09,.065,bodyColor);this.oval(g,side*.14,.08,.055,.075,.045,.09,bodyColor);this.oval(g,side*.139,.935,.237,.013,.018,.01,p.ink);
      const arm=new THREE.QuadraticBezierCurve3(new THREE.Vector3(side*.25,.61,.275),new THREE.Vector3(side*.16,.43,.36),new THREE.Vector3(side*.28,.5,.27));this.mesh(new THREE.TubeGeometry(arm,8,.009,4,false),p['wood-dark'],g,0,0,0);
    }
    const mouth=new THREE.CatmullRomCurve3([new THREE.Vector3(-.045,.82,.322),new THREE.Vector3(-.024,.805,.326),new THREE.Vector3(0,.824,.328),new THREE.Vector3(.024,.805,.326),new THREE.Vector3(.045,.82,.322)]);this.mesh(new THREE.TubeGeometry(mouth,10,.006,4,false),p['wood-dark'],g,0,0,0);
    if(!ella){const bow=new THREE.Group();g.add(bow);bow.position.set(0,.72,.37);this.oval(bow,-.075,0,0,.085,.055,.025,p.blue);this.oval(bow,.075,0,0,.085,.055,.025,p.blue);this.oval(bow,0,0,.015,.035,.04,.025,p['water-light']);this.glasses(g);}
    if(!this.rabbitOutline){this.rabbitOutline=new THREE.MeshBasicMaterial({color:p['wood-dark'],side:THREE.BackSide});this.resources.push(this.rabbitOutline);}
    g.traverse(object=>{if(object.isMesh&&object.material===this.material(bodyColor)){const edge=new THREE.Mesh(object.geometry,this.rabbitOutline);edge.scale.setScalar(1.018);object.add(edge);}});
    return g;
  }

  furnishing(parent,item){
    const p=this.p,f=footprint(item),def=FURNITURE[item.item],w=def.w,d=def.h,g=new THREE.Group();g.position.set(item.x+f.w/2,0,item.y+f.h/2);g.rotation.y=item.rotation===1?Math.PI/2:0;parent.add(g);
    if(item.item==='rug'){this.box(g,0,.016,0,w-.08,.025,d-.08,p.roof,'rug');for(let i=0;i<16;i++)for(const s of [-1,1])this.box(g,-w/2+.08+i*(w-.16)/15,.02,s*(d/2),.025,.02,.12,p.curtain);return;}
    if(item.item==='bed'){this.box(g,0,.27,0,w-.12,.24,d-.12,p.wood,'wood');for(const x of [-w/2+.15,w/2-.15])for(const z of [-d/2+.15,d/2-.15])this.box(g,x,.23,z,.13,.46,.13,p.wood);this.box(g,0,.51,0,w-.2,.26,d-.2,p.curtain);this.box(g,0,.67,.28,w-.2,.08,d-.85,p.flower,'cloth');this.box(g,0,.65,-d/2+.08,w-.04,1,.13,p.wood,'wood');for(const x of [-.43,.43])this.oval(g,x,.7,-d/2+.46,.36,.12,.23,p.curtain);}
    else if(item.item==='table'||item.item==='chair'){const height=item.item==='table'?.72:.43;this.box(g,0,height,0,w-.1,.1,d-.1,p.wood,'wood');for(const dx of [-1,1])for(const dz of [-1,1])this.box(g,dx*(w/2-.18),height/2,dz*(d/2-.18),.075,height,.075,p.wood);if(item.item==='chair'){for(const dx of [-1,1])this.box(g,dx*.34,.77,-d/2+.1,.07,.72,.07,p.wood);for(let i=0;i<3;i++)this.box(g,0,.72+i*.13,-d/2+.1,.7,.07,.06,p.wood);this.oval(g,0,.51,.02,.34,.06,.32,p.flower);}else{this.box(g,-.18,.78,.02,.65,.02,.62,p.flower,'cloth');this.vase(g,-.25,.79,0);this.mesh(new THREE.CylinderGeometry(.13,.12,.09,16),p.curtain,g,.5,.83,.1);}}
    else if(item.item==='sofa'){this.box(g,0,.25,0,w-.12,.3,d-.15,p.wood);this.oval(g,0,.83,-d/2+.16,w*.47,.4,.14,p['window-frame']);for(const dx of [-1,1]){this.oval(g,dx*(w/2-.13),.55,.02,.13,.27,d*.43,p['window-frame']);this.oval(g,dx*.43,.52,.08,.4,.12,.35,p.butter);const cushion=this.box(g,dx*.55,.79,-.12,.36,.33,.13,p.flower,'cloth');cushion.rotation.z=dx*.15;}}
    else if(item.item==='shelf'){for(const dx of [-1,1])this.box(g,dx*(w/2-.08),.83,0,.12,1.66,d-.15,p.wood,'wood');this.box(g,0,.83,-d/2+.05,w-.12,1.66,.06,p.wood,'wood');for(let row=0;row<4;row++){this.box(g,0,.12+row*.49,0,w-.08,.07,d-.12,p.wood);if(row<3)for(let i=0;i<5;i++){const book=this.box(g,-w/2+.23+i*.24,.31+row*.49,.02,.16,.32-(i%2)*.07,.35,[p.roof,p.blue,p.leaf,p.butter,p['window-frame']][i]);book.rotation.z=i===4?-.12:0;}}this.vase(g,.55,1.65,0);}
    else if(item.item==='lamp'){this.mesh(new THREE.CylinderGeometry(.25,.3,.09,16),p.wood,g,0,.05,0);this.mesh(new THREE.CylinderGeometry(.027,.027,1.25,8),p.wood,g,0,.69,0);this.mesh(new THREE.CylinderGeometry(.2,.38,.4,20),p.butter,g,0,1.3,0);const light=new THREE.PointLight(p.sunlight,1.3,5,2);light.position.set(0,1.2,0);g.add(light);}
    else if(item.item==='plant'){this.mesh(new THREE.CylinderGeometry(.27,.18,.4,16),p.clay,g,0,.2,0);this.mesh(new THREE.CylinderGeometry(.29,.29,.07,16),p.clay,g,0,.4,0);for(let i=0;i<9;i++){const leaf=this.oval(g,Math.sin(i*2)*.18,.64+(i%3)*.12,Math.cos(i*2)*.18,.11,.3,.08,i%2?p.leaf:p['leaf-light']);leaf.rotation.z=Math.sin(i*2)*.6;}}
  }
  window(x){
    const p=this.p,g=this.room;this.box(g,x,1.63,.02,2.65,1.75,.18,p.wood);const view=this.mesh(new THREE.PlaneGeometry(2.4,1.5),p.curtain,g,x,1.63,.13);view.material=this.windowMaterial;view.castShadow=false;
    for(const dx of [-1,1])this.box(g,x+dx*1.24,1.63,.19,.1,1.68,.12,p['window-frame']);for(const y of [.83,1.63,2.43])this.box(g,x,y,.19,2.55,.09,.12,p['window-frame']);this.box(g,x,1.63,.19,.07,1.65,.12,p['window-frame']);this.box(g,x,.77,.31,2.85,.14,.65,p['wood-light'],'wood');
    for(const side of [-1,1]){const geometry=new THREE.PlaneGeometry(.62,1.57,12,12),pos=geometry.attributes.position;for(let i=0;i<pos.count;i++){const px=pos.getX(i);pos.setZ(i,Math.sin(px*45)*.035);if(pos.getY(i)<-.65)pos.setY(i,pos.getY(i)+Math.cos(px*45)*.02);}geometry.computeVertexNormals();const curtain=this.mesh(geometry,p.curtain,g,x+side*.99,1.6,.29);curtain.material=this.material(p.curtain);curtain.castShadow=false;this.box(g,x+side*1.01,1.2,.33,.6,.06,.045,p.roof);}
    this.mesh(new THREE.CylinderGeometry(.035,.035,2.95,8),p.wood,g,x,2.54,.33).rotation.z=Math.PI/2;
    for(let i=0;i<3;i++){const px=x-.8+i*.8;this.mesh(new THREE.CylinderGeometry(.13,.1,.18,12),p.clay,g,px,.91,.35);this.flowers(g,px,1.21,.36,.105,i%2?p.roof:p.flower);}
    const light=new THREE.PointLight(p.sunlight,2.5,7,2);light.position.set(x,1.9,1);g.add(light);
  }
  rebuild(world){
    for(const resource of this.roomResources)resource.dispose();this.roomResources=[];this.room.clear();this.buildingRoom=true;const p=this.p,{w,h}=roomSize(world);
    this.box(this.room,w/2,-.1,h/2,w+.2,.2,h+.2,p['wood-light'],'wood');for(let z=0;z<h;z+=.5){this.box(this.room,w/2,.003,z,w,.008,.018,p.wood);for(let x=(z%1)*2;x<w;x+=2)this.box(this.room,x,.003,z+.25,.014,.008,.5,p.wood);}
    this.box(this.room,-.1,1.45,h/2,.2,2.9,h+.2,p['window-frame']);this.box(this.room,w+.1,1.45,h/2,.2,2.9,h+.2,p['window-frame']);this.box(this.room,w/2,1.45,-.1,w,2.9,.2,p['window-frame']);
    this.box(this.room,(w/2-1)/2,1.45,h+.1,w/2-1,2.9,.2,p['window-frame']);this.box(this.room,w-(w/2-1)/2,1.45,h+.1,w/2-1,2.9,.2,p['window-frame']);this.box(this.room,w/2,2.65,h+.1,2,.5,.2,p['window-frame']);
    // Low timber wall panelling and beams enrich the room without changing its floor plan.
    for(const x of [0,w]){this.box(this.room,x,.35,h/2,.08,.7,h,p.wood,'wood');this.box(this.room,x,.73,h/2,.11,.06,h,p.wood);}
    this.box(this.room,w/2,.35,0,w,.7,.08,p.wood,'wood');this.box(this.room,w/2,.73,0,w,.06,.12,p.wood);
    for(const x of [0,w/2,w])this.box(this.room,x,2.78,h/2,.18,.22,h,p.wood,'wood');const ceiling=this.box(this.room,w/2,2.94,h/2,w+.2,.1,h+.2,p.curtain);ceiling.receiveShadow=false;ceiling.castShadow=false;
    for(const x of [2,w-2])this.window(x);
    for(const x of [w/2-1,w/2+1])this.box(this.room,x,1.22,h,.13,2.45,.16,p.wood,'wood');this.box(this.room,w/2,2.45,h,2.15,.14,.16,p.wood,'wood');
    // A flowered plate and a small landscape print hang clear of player movement.
    const plate=this.mesh(new THREE.CylinderGeometry(.28,.28,.03,24),p.curtain,this.room,.045,1.75,h*.46);plate.rotation.z=Math.PI/2;this.flowers(this.room,.07,1.75,h*.46,.1,p.roof);
    this.box(this.room,w-.035,1.75,h*.48,.07,1.1,1.5,p.wood,'wood');this.box(this.room,w-.08,1.75,h*.48,.03,.92,1.32,p['window-frame']);
    for(const f of world.house.furniture)this.furnishing(this.room,f);this.buildingRoom=false;
    if(!this.models.size)for(const id of Object.keys(PEOPLE)){const bunny=this.bunny(id);this.models.set(id,bunny);this.players.add(bunny);}
  }
  vector(keys){let forward=-(keys.touchY||0)+(keys.up||keys.w||keys.ArrowUp?1:0)-(keys.down||keys.s||keys.ArrowDown?1:0),side=(keys.touchX||0)+(keys.right||keys.d||keys.ArrowRight?1:0)-(keys.left||keys.a||keys.ArrowLeft?1:0);const length=Math.hypot(forward,side)||1;forward/=length;side/=length;return {x:Math.sin(this.yaw)*forward-Math.cos(this.yaw)*side,y:Math.cos(this.yaw)*forward+Math.sin(this.yaw)*side};}
  draw(world,actor,time=performance.now()){const me=world.players[actor];if(!me)return;const signature=JSON.stringify(world.house);if(signature!==this.signature){this.signature=signature;this.rebuild(world);}for(const[id,model]of this.models){const player=world.players[id];model.visible=id!==actor&&player.zone==='inside';const pose=this.walkMotion.sample(id,player,time,this.reduced);model.position.set(player.x+pose.x,-pose.y,player.y);model.rotation.set(0,player.heading,-pose.rotation);model.scale.set(pose.scaleX,pose.scaleY,pose.scaleX);}
    const {width,height}=this.host.getBoundingClientRect();this.renderer.setSize(width,height,false);this.camera.aspect=width/height;this.camera.updateProjectionMatrix();this.camera.position.set(me.x,1.06,me.y);this.camera.rotation.set(this.pitch,this.yaw+Math.PI,0);this.renderer.render(this.scene,this.camera);}
  anchor(world,id,actor){
    const player=world.players[id];if(id===actor||player?.zone!=='inside')return null;
    const point=new THREE.Vector3(player.x,id==='362587048'?1.65:1.32,player.y).project(this.camera);if(point.z<-1||point.z>1||Math.abs(point.x)>1||Math.abs(point.y)>1)return null;
    return{x:(point.x+1)*this.host.clientWidth/2,y:(1-point.y)*this.host.clientHeight/2};
  }
  dispose(){if(document.pointerLockElement===this.renderer.domElement)document.exitPointerLock();document.removeEventListener('mousemove',this.onMove);this.renderer.domElement.removeEventListener('webglcontextlost',this.onLost);for(const item of [...this.roomResources,...this.resources])item.dispose?.();this.renderer.dispose();this.host.replaceChildren();}
}
