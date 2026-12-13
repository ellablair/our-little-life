import * as THREE from './vendor/three.module.js';
import {createFishVolume} from './fish-volume.mjs?v=turn-20261213';

// Share one small context across the wall, the open panel and the cottage texture.
export function createAquariumVolume(invalidate=()=>{}){
  const canvas=document.createElement('canvas');
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
  renderer.setPixelRatio(1);renderer.setSize(1080,400,false);renderer.setClearColor(0x000000,0);
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-270,270,100,-100,1,1500);
  camera.position.set(270,100,900);camera.lookAt(270,100,0);
  scene.add(new THREE.HemisphereLight('#edf8e9','#3b6c72',2));
  const key=new THREE.DirectionalLight('#fff0d0',1.9);key.position.set(-100,300,450);scene.add(key);
  const fill=new THREE.DirectionalLight('#80dcd6',.5);fill.position.set(400,50,-200);scene.add(fill);
  const models=new Map();let previous='',last=-Infinity,lost=false,ready=false,warming;
  canvas.addEventListener('webglcontextlost',()=>{lost=true;ready=false;warming=null;previous='';invalidate();});
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;ready=false;warming=null;previous='';invalidate();});
  return {
    draw(g,poses,time,reduced){
      if(lost)return false;
      const ids=poses.map(p=>p.id).sort(),signature=(reduced?'still:':'swim:')+ids.join(',');
      if(previous!==signature||poses.length&&!reduced&&(time<last||time-last>=1000/24)){
        for(const [id,model]of models)if(!ids.includes(id)){model.dispose();models.delete(id);}
        for(const p of poses){if(!models.has(p.id)){const model=createFishVolume(p.id);models.set(p.id,model);scene.add(model.group);}models.get(p.id).pose(p);}
        if(poses.length&&!ready){
          if(!warming){
            const pending=renderer.compileAsync(scene,camera);warming=pending;
            pending.then(()=>{
              if(warming!==pending||lost)return;
              ready=true;previous='';invalidate();
            },()=>{if(warming===pending)warming=null;});
          }
          return false;
        }
        renderer.render(scene,camera);previous=signature;last=time;
      }
      g.drawImage(canvas,0,0,540,200);return true;
    },
    dispose(){for(const model of models.values())model.dispose();models.clear();renderer.dispose();},
  };
}
