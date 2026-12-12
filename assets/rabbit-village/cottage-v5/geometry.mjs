import * as THREE from '../vendor/three.module.js';

// Thin, curved leaf surface. The centre ridge catches light without a bulky oval silhouette.
export function leafGeometry() {
  const positions=[],uv=[],indices=[],rows=9;
  for(let row=0;row<=rows;row++){
    const t=row/rows,width=Math.max(.001,Math.sin(t*Math.PI)*.5);
    for(const side of [-1,0,1]){positions.push(side*width,t,Math.sin(t*Math.PI)*(.18-Math.abs(side)*.12));uv.push((side+1)/2,t);}
  }
  for(let row=0;row<rows;row++)for(let col=0;col<2;col++){
    const i=row*3+col;indices.push(i,i+1,i+3,i+1,i+4,i+3);
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}

// Furniture is static: combine its small details by material, not one draw per stitch/book band.
// Lights and transparent decals remain separate; the saved footprint/pivot stays on the group.
export function batchFurniture(group,resources) {
  group.updateWorldMatrix(true,true);
  const inverse=group.matrixWorld.clone().invert(),batches=new Map(),retired=new Set();
  group.traverse(mesh=>{
    if(!mesh.isMesh||mesh.isInstancedMesh||Array.isArray(mesh.material)||mesh.material.transparent)return;
    const key=mesh.material.uuid+':'+mesh.castShadow+':'+mesh.receiveShadow;
    if(!batches.has(key))batches.set(key,[]);batches.get(key).push(mesh);
  });
  for(const meshes of batches.values()){
    if(meshes.length<2)continue;
    const parts=meshes.map(mesh=>{
      const geometry=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
      return geometry.applyMatrix4(inverse.clone().multiply(mesh.matrixWorld));
    });
    const count=parts.reduce((sum,g)=>sum+g.attributes.position.count,0),geometry=new THREE.BufferGeometry();
    for(const [name,size]of [['position',3],['normal',3],['uv',2]]){
      const values=new Float32Array(count*size);let offset=0;
      for(const part of parts){const attribute=part.getAttribute(name);if(attribute)values.set(attribute.array,offset);offset+=part.attributes.position.count*size;}
      geometry.setAttribute(name,new THREE.BufferAttribute(values,size));
    }
    const first=meshes[0],combined=new THREE.Mesh(geometry,first.material);
    combined.castShadow=first.castShadow;combined.receiveShadow=first.receiveShadow;combined.name='detail-batch';group.add(combined);resources.push(geometry);
    for(const part of parts)part.dispose();
    for(const mesh of meshes){mesh.removeFromParent();if(resources.includes(mesh.geometry))retired.add(mesh.geometry);}
  }
  for(const geometry of retired){geometry.dispose();const index=resources.indexOf(geometry);if(index>=0)resources.splice(index,1);}
  return group;
}
