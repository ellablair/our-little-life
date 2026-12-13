import test from 'node:test';
import assert from 'node:assert/strict';
import {fishBodyGeometry,FISH_VOLUMES} from '../assets/rabbit-village/fish-volume.mjs';
import {aquariumPoses} from '../assets/rabbit-village/aquarium-motion.mjs';
import {FISH_ART_IDS} from '../assets/rabbit-village/fish-art.mjs';

test('all nine species have outward-facing, solid bodies with thickness in a head-on view',()=>{
  assert.deepEqual(Object.keys(FISH_VOLUMES).sort(),[...FISH_ART_IDS].sort());
  for(const id of FISH_ART_IDS){
    const geometry=fishBodyGeometry(id),a=geometry.attributes.position,n=geometry.attributes.normal,indices=geometry.index;
    geometry.computeBoundingBox();
    assert.ok(geometry.boundingBox.max.z-geometry.boundingBox.min.z>=14,id+' has a flat front view');
    let volume=0;
    for(let i=0;i<indices.count;i+=3){
      const x=indices.getX(i),y=indices.getX(i+1),z=indices.getX(i+2);
      volume+=(a.getX(x)*(a.getY(y)*a.getZ(z)-a.getZ(y)*a.getY(z))
        -a.getY(x)*(a.getX(y)*a.getZ(z)-a.getZ(y)*a.getX(z))
        +a.getZ(x)*(a.getX(y)*a.getY(z)-a.getY(y)*a.getX(z)))/6;
    }
    assert.ok(volume>5000,id+' has inward-facing surfaces or an open body');
    const side=13*25+6;
    assert.ok(n.getZ(side)>.6,id+' has an inward side normal');
    geometry.rotateY(Math.PI/2);geometry.computeBoundingBox();
    assert.ok(geometry.boundingBox.max.x-geometry.boundingBox.min.x>=14,id+' collapses while turning');
    geometry.dispose();
  }
});

test('the head faces the actual curved swimming path, including through both turns',()=>{
  for(let time=0;time<45_000;time+=55){
    const before=new Map(aquariumPoses(FISH_ART_IDS,time-1).map(p=>[p.id,p]));
    const after=new Map(aquariumPoses(FISH_ART_IDS,time+1).map(p=>[p.id,p]));
    for(const p of aquariumPoses(FISH_ART_IDS,time)){
      const a=before.get(p.id),b=after.get(p.id),dx=b.x-a.x,dz=(b.depth-a.depth)*226;
      const length=Math.hypot(dx,dz),alignment=(Math.cos(p.yaw)*dx-Math.sin(p.yaw)*dz)/length;
      assert.ok(alignment>.9999,p.id+' is sliding sideways through a turn');
      assert.ok(p.bend>=0&&p.bend<=.5&&Math.abs(p.pitch)<=.2);
    }
  }
  for(const p of aquariumPoses(FISH_ART_IDS,12_345,true))assert.equal(p.pitch+p.bend,0);
});
