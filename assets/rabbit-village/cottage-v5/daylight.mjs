import * as THREE from '../vendor/three.module.js';
import { footprint } from '../model.mjs?v=east-road-20261213';

// An inexpensive HDR reflection probe. The two arched lights are on the
// garden side (-Z). Three prefilters it once, so glossy highlights move
// with the viewer without rendering another camera on every frame.
export function windowProbe() {
  const width=256, height=128, data=new Uint16Array(width*height*4);
  for(let j=0,i=0;j<height;j++){
    const lat=((j+.5)/height-.5)*Math.PI;
    for(let k=0;k<width;k++){
      const lon=((k+.5)/width-.5)*2*Math.PI;
      const x=Math.cos(lon), z=Math.sin(lon), y=Math.tan(lat);
      const u=Math.abs(x)+.76*z, v=y+.065*z;
      const opening=z<0 && Math.hypot(u,Math.max(0,v))<.172 && v>-.119;
      const sky=opening && Math.abs(u)>.011 && Math.abs(v+.023)>.008;
      const bounce=.25+.32*Math.max(0,-z)+.1*Math.max(0,x);
      const rgb=sky ? [6.2,7.4,8.4] :
        lat>.4 ? [.84,.78,.64] : lat<-.25 ? [.42,.25,.139] :
        [bounce,bounce*.86,bounce*.7];
      for(const n of rgb)data[i++]=THREE.DataUtils.toHalfFloat(n);
      data[i++]=THREE.DataUtils.toHalfFloat(1);
    }
  }
  const t=new THREE.DataTexture(data,width,height,THREE.RGBAFormat,THREE.HalfFloatType);
  t.mapping=THREE.EquirectangularReflectionMapping;
  t.minFilter=t.magFilter=THREE.LinearFilter;
  t.colorSpace=THREE.LinearSRGBColorSpace;
  t.needsUpdate=true;
  return t;
}

export function lightRoom(view,w,h,coarse=matchMedia('(pointer: coarse)').matches) {
  const {scene,renderer,room}=view;
  const sun=scene.children.find(light=>light.isDirectionalLight);
  const ambient=scene.children.find(light=>light.isHemisphereLight);
  sun.color.set('#ffe1ab');
  sun.intensity=4.4;
  sun.position.set(w/2-6,6.7,h/2-12);
  sun.target.position.set(w/2,1,h/2);
  const {shadow}=sun;
  // Account for both room sizes and keep the whole wall inside the frustum.
  const extent=Math.ceil((w*.9+h*.45)/2)+.5;
  const high=!coarse&&renderer.capabilities.maxTextureSize>=2048;
  shadow.mapSize.set(high?2048:1024,high?1024:512);
  Object.assign(shadow.camera,{left:-extent,right:extent,bottom:-5.5,top:5.5,near:1,far:28});
  shadow.camera.updateProjectionMatrix();
  view.sunShadow=shadow;
  shadow.autoUpdate=false;shadow.needsUpdate=true;
  shadow.bias=-.00012;
  shadow.normalBias=.009;
  shadow.radius=high?3.75:2;
  ambient.color.set('#e2ecff');
  ambient.groundColor.set('#c3a596');
  ambient.intensity=.64;
  // Only furnishings occlude the broad reflected skylight. Bake its shadow
  // once after furniture edits, independently of the moving rabbits.
  const fill=new THREE.DirectionalLight('#fff1dc',1.63);
  fill.position.set(w/2-6,12,h/2+3);
  fill.target.position.set(w/2,1,h/2);
  fill.castShadow=true;
  fill.shadow.autoUpdate=false;
  fill.shadow.needsUpdate=true;
  fill.shadow.camera.layers.set(1);
  fill.shadow.mapSize.setScalar(high?1536:768);
  Object.assign(fill.shadow.camera,{left:-extent,right:extent,bottom:-extent,top:extent,near:1,far:26});
  fill.shadow.camera.updateProjectionMatrix();
  fill.shadow.normalBias=.003;
  fill.shadow.bias=-.00013;
  fill.shadow.radius=high?3.25:1.75;
  view.roomResources.push(fill.shadow);
  for(const piece of room.children){
    if(piece.name.startsWith('furniture:')||piece.name==='linen-curtains'){
      piece.traverse(mesh=>mesh.layers.enable(1));
    }
  }
  room.add(fill,fill.target);
  for(const light of room.children.filter(o=>o.isPointLight)) {
    light.position.set(light.position.x,1.86,.85);
    light.color.set('#d9f0ff');
    light.power=24;
    light.distance=6;
  }
}

// Soft ambient occlusion is baked into a single second UV set on the floor.
// Dimensions are in world units; it is regenerated only on a house edit.
// Darken the edges and the feet separately from the wider penumbra.
export function contactMap(w,h,furniture) {
  const canvas=document.createElement('canvas'), scale=64;
  canvas.width=w*scale;canvas.height=h*scale;
  const ctx=canvas.getContext('2d');
  ctx.scale(scale,scale);
  ctx.fillStyle='white';ctx.fillRect(0,0,w,h);
  for(const [x,y] of [[.85,0],[0,.85]]){
    const edge=ctx.createLinearGradient(0,0,x||0,y||0);
    for(const [t,a] of [[0, .89],[.12,.53],[.22,.29],[.61,.066],[1,0]])edge.addColorStop(t,'rgba(0,0,0,'+a+')');
    ctx.save();
    for(let i=0;i<2;i++){
      ctx.fillStyle=edge;ctx.fillRect(0,0,w,h);
      ctx.translate(w,h);ctx.scale(-1,-1);
    }
    ctx.restore();
  }
  function shade(x,z,rx,rz,opacity) {
    ctx.save();ctx.translate(x,z);ctx.scale(rx,rz);
    const radial=ctx.createRadialGradient(0,0,0,0,0,1);
    for(const [r,f] of [[0,1],[.36,.78],[.65,.33],[1,0]])radial.addColorStop(r,'rgba(0,0,0,'+opacity*f+')');
    ctx.fillStyle=radial;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  for(const piece of furniture){
    const {w:width,h:depth}=footprint(piece);
    ctx.save();
    ctx.translate(piece.x+width/2,piece.y+depth/2);
    ctx.rotate(-(piece.rotation||0)*Math.PI/2);
    const legs=([x,z])=>{
      for(const u of [-x,x])for(const v of [-z,z]){
        shade(u,v,.15,.15,.54);shade(u,v,.061,.061,.74);
      }
    };
    switch(piece.item){
      case 'bed': shade(0,0,1.52,1.53,.92);legs([.87,.87]);break;
      case 'sofa': shade(0,0,1.42,.81,.86);legs([.76,.3]);break;
      case 'table': shade(0,0,1.42,.96,.46);legs([.83,.33]);break;
      case 'chair': shade(0,0,.77,.73,.46);legs([.34,.32]);break;
      case 'plant': case 'lamp': shade(0,0,.58,.58,.59);shade(0,0,.36,.36,.87);break;
      case 'shelf':
        for(const x of [-.62,0,.62])shade(x,0,.76,.73,.90);
        break;
    }
    ctx.restore();
  }
  const map=new THREE.CanvasTexture(canvas);
  map.channel=1;
  return map;
}
