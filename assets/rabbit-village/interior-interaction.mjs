import * as THREE from './vendor/three.module.js';

export function interactionRoot(room,target){
  if(!target)return null;
  if(target.kind==='furniture')return room.children.find(object=>object.userData.furnitureId===target.item.id)||null;
  const name={aquarium:'cottage-aquarium',kitchen:'furniture:built-in-kitchen',exit:'cottage-exit-door'}[target.kind];
  return name?room.getObjectByName(name)||null:null;
}

export function projectedBounds(box,camera,width,height){
  const center=box.getCenter(new THREE.Vector3()).applyMatrix4(camera.matrixWorldInverse);
  if(center.z>=0)return null;
  const points=[];
  for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
    const p=new THREE.Vector3(x,y,z).project(camera);
    if(p.z>=-1&&p.z<=1)points.push(p);
  }
  if(!points.length)return null;
  const left=Math.max(0,Math.min(...points.map(p=>(p.x+1)*width/2))),right=Math.min(width,Math.max(...points.map(p=>(p.x+1)*width/2)));
  const top=Math.max(0,Math.min(...points.map(p=>(1-p.y)*height/2))),bottom=Math.min(height,Math.max(...points.map(p=>(1-p.y)*height/2)));
  return right>left&&bottom>top?{x:left,y:top,width:right-left,height:bottom-top}:null;
}

export class InteriorInteraction{
  constructor(view){this.view=view;this.lines=[];this.material=new THREE.LineBasicMaterial({color:'#fff3bf',toneMapped:false,depthWrite:false,depthTest:false,transparent:true,opacity:.95});}
  sync(target){
    const root=interactionRoot(this.view.room,target);
    if(root===this.root)return;
    this.clear();this.root=root;
    if(!root)return;
    const meshes=[];root.traverse(object=>{if(object.isMesh)meshes.push(object);});
    for(const mesh of meshes){
      const geometry=new THREE.EdgesGeometry(mesh.geometry,35),line=new THREE.LineSegments(geometry,this.material);
      line.name='interaction-contour';mesh.add(line);this.lines.push(line);
    }
  }
  rect(){
    if(!this.root||!this.root.parent)return null;
    this.root.updateWorldMatrix(true,true);
    const box=new THREE.Box3().setFromObject(this.root),rect=this.view.host.getBoundingClientRect();
    return projectedBounds(box,this.view.camera,rect.width,rect.height);
  }
  clear(){for(const line of this.lines){line.removeFromParent();line.geometry.dispose();}this.lines=[];this.root=null;}
  dispose(){this.clear();this.material.dispose();}
}
