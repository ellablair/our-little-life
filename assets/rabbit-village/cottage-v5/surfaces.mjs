import * as THREE from '../vendor/three.module.js';

// All albedo maps are in sRGB. Height (red) and roughness (green) are
// measured data in one linear map. Retain the flat colour if a tile fails.
export function surfaces(view) {
  const loader=new THREE.TextureLoader(), maps={};
  const filter=Math.min(4,view.renderer.capabilities.getMaxAnisotropy());
  function load(name,colour,s,t) {
    const texture=loader.load(new URL('./'+name+'.webp',import.meta.url).href,undefined,undefined,()=>{
      if(view.artDisposed)return;
      // Also cover materials constructed after the failed request.
      const pixel=document.createElement('canvas');
      pixel.width=pixel.height=1;
      const ctx=pixel.getContext('2d');
      ctx.fillStyle=colour?'white':'#80bb80';
      ctx.fillRect(0,0,1,1);
      texture.image=pixel;texture.needsUpdate=true;
    });
    texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
    texture.repeat.set(s,t);
    texture.anisotropy=filter;
    texture.colorSpace=colour?THREE.SRGBColorSpace:THREE.NoColorSpace;
    view.resources.push(texture);
    return texture;
  }
  // Texture frequency stays constant across room upgrades and object sizes.
  for(const [pattern,name,u,v,scale] of [
    ['wood','oak',.55,1.1,.008],['cloth','linen',1,1,.003],
    ['plaster','plaster',.53,.53,.005],['floor','boards',.25,.4,.012]
  ]){
    const relief=load(name+'-relief',false,u,v);
    maps[pattern]={map:load(name,true,u,v),bumpMap:relief,bumpScale:scale,roughnessMap:relief,roughness:1};
  }
  maps.rug={bumpMap:maps.cloth.bumpMap,bumpScale:.008,roughness:1};
  const china=porcelain();
  view.resources.push(china);
  maps.china={map:china};
  const leaf=leafTexture();
  view.resources.push(leaf);
  maps.leaf={map:leaf,roughness:.52,side:THREE.DoubleSide};
  return maps;
}

function leafTexture(){
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=256;
  const g=canvas.getContext('2d'),edge=g.createLinearGradient(0,0,128,0);
  for(const [t,c] of [[0,'#aeba88'],[.45,'#ffffed'],[.52,'#d3dda4'],[1,'#9fb086']])edge.addColorStop(t,c);
  g.fillStyle=edge;g.fillRect(0,0,128,256);
  g.strokeStyle='#fffaaf';g.globalAlpha=.48;g.lineWidth=2;
  for(let i=1;i<9;i++)for(const side of [-1,1]){
    g.beginPath();g.moveTo(64,i*30);g.quadraticCurveTo(64+32*side,i*30-11,64+62*side,i*30-42);g.stroke();
  }
  g.lineWidth=4;g.beginPath();g.moveTo(64,255);g.lineTo(64,0);g.stroke();
  const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;return t;
}

// Three's default extrusions use different mappings on bevels and caps.
// Project each face in metres along the longest exposed axis, so a table's
// grain continues along its front edge instead of standing vertically.
export function surfaceUV(geometry,x,y,z) {
  const {position,normal,uv}=geometry.attributes;
  if(geometry.type==='CylinderGeometry'||geometry.type==='LatheGeometry'){
    geometry.computeBoundingBox();
    const {x:diameter,y:length}=geometry.boundingBox.getSize(new THREE.Vector3());
    for(let i=0;i<uv.count;i++)uv.setXY(i,position.getY(i),uv.getX(i)*Math.PI*diameter+length);
    return;
  }
  if(geometry.type!=='BoxGeometry'&&geometry.type!=='ExtrudeGeometry')return;
  geometry.computeBoundingBox();
  const size=geometry.boundingBox.getSize(new THREE.Vector3()).toArray();
  const order=[0,1,2].sort((a,b)=>size[b]-size[a]);
  for(let i=0;i<uv.count;i++){
    const nx=Math.abs(normal.getX(i)), ny=Math.abs(normal.getY(i)), nz=Math.abs(normal.getZ(i));
    const drop=nx>ny&&nx>nz?0:ny>nz?1:2;
    const a=drop===order[0]?order[1]:order[0],b=drop===order[2]?order[1]:order[2];
    uv.setXY(i,position.getComponent(i,a)+x*.63-z*.35,position.getComponent(i,b)+y*.8+z*.52);
  }
}

export function floorUV(geometry,matrix,w,h) {
  const p=new THREE.Vector3(),{position}=geometry.attributes;
  const uv=new THREE.BufferAttribute(new Float32Array(position.count*2),2);
  for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i).applyMatrix4(matrix);
    uv.setXY(i,p.x/w,1-p.z/h);
  }
  geometry.setAttribute('uv1',uv);
}

// A hand-painted sprig around the white porcelain. Vertical texture
// coordinates follow the height of the vessel, independent of its profile.
function porcelain() {
  const c=document.createElement('canvas');c.width=512;c.height=192;
  const g=c.getContext('2d'),glaze=g.createLinearGradient(0,0,0,c.height);
  for(const [t,color] of [[0,'#fffdf2'],[.65,'#fffbf4'],[.92,'#eee1d0'],[1,'#bca98e']])glaze.addColorStop(t,color);
  g.fillStyle=glaze;g.fillRect(0,0,c.width,c.height);
  g.fillStyle='#688772';g.fillRect(0,16,512,2);g.fillRect(0,148,512,3);
  g.fillStyle='#bf8746';g.fillRect(0,154,512,2);
  for(let i=0;i<6;i++){
    g.save();g.translate((i+.5)*512/6,83);g.rotate(.3);
    g.strokeStyle='#456958';g.lineWidth=2;g.beginPath();g.moveTo(0,34);g.quadraticCurveTo(-6,5,1,-28);g.stroke();
    for(const side of [-1,1]){
      g.fillStyle=side===1?'#6b8a74':'#41695f';
      for(const y of [-9,14]){
        g.beginPath();g.ellipse(side*11-2,y+side*4,5,14,side*.84,0,2*Math.PI);g.fill();
      }
    }
    g.fillStyle='#b35746';g.beginPath();g.arc(1,-30,6,0,Math.PI*2);g.fill();g.restore();
  }
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}

export function vesselUV(geometry) {
  geometry.computeBoundingBox();
  const {position,uv}=geometry.attributes,{min,max}=geometry.boundingBox;
  for(let i=0;i<uv.count;i++)uv.setY(i,(position.getY(i)-min.y)/(max.y-min.y));
}

// A single gradient for the quiet shadow below the cornice and above the
// wainscot. Keep its UVs independent of the plaster grain.
export function wallShade() {
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=192;
  const g=canvas.getContext('2d');g.fillStyle='white';g.fillRect(0,0,512,192);
  for(const [w,h] of [[512,0],[0,192]]){
    const shade=g.createLinearGradient(0,0,w,h);
    for(const [t,a] of [[0,.84],[.04,.45],[.14,.13],[.32,0]]){
      const stop='rgba(0,0,0,'+a+')';
      shade.addColorStop(t,stop);shade.addColorStop(1-t,stop);
    }
    g.fillStyle=shade;g.fillRect(0,0,512,192);
  }
  const t=new THREE.CanvasTexture(canvas);t.channel=1;
  return t;
}

export function wallUV(geometry,matrix,w,h,ceiling) {
  const p=new THREE.Vector3(),{position}=geometry.attributes;
  const uv=new THREE.BufferAttribute(new Float32Array(position.count*2),2);
  geometry.computeBoundingBox();
  const size=geometry.boundingBox.getSize(new THREE.Vector3());
  for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i).applyMatrix4(matrix);
    const u=size.x>=size.z?p.x/w:p.z/h;
    uv.setXY(i,u,ceiling?p.z/h:(p.y-.77)/2.04);
  }
  geometry.setAttribute('uv1',uv);
}
