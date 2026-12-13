// Presentation only. Absolute time keeps the wall, menu and 3D glass in step.
const fish={
  minnow:    {rate:.34,level:57, roam:19,width:77, beat:8.8},
  crucian:   {rate:.24,level:91, roam:21,width:85, beat:6.1},
  carp:      {rate:.21,level:99, roam:22,width:92, beat:5.2},
  catfish:   {rate:.18,level:121,roam:10,width:88, beat:4.5},
  perch:     {rate:.28,level:88, roam:22,width:84, beat:7.1},
  trout:     {rate:.31,level:71, roam:23,width:91, beat:8.1},
  goldfish:  {rate:.19,level:98, roam:22,width:83, beat:5.5},
  angelfish: {rate:.17,level:74, roam:21,width:81, beat:5.0},
  arowana:   {rate:.22,level:58, roam:15,width:103,beat:5.4},
};
const keys=Object.keys(fish);
const clamp=(value,low,high)=>Math.max(low,Math.min(high,value));

function pose(id,time){
  const profile=fish[id],index=keys.indexOf(id),seed=index*2.399963+.51;
  const clock=time*profile.rate+seed;
  // Slow to a hover, then push off. The derivative always stays positive.
  const phase=clock+.66*Math.sin(clock+seed)+.075*Math.sin(2*clock+seed);
  const tempo=1+.66*Math.cos(clock+seed)+.15*Math.cos(2*clock+seed);
  const rate=profile.rate*tempo;
  const across=Math.cos(phase),into=Math.sin(phase),depth=(1-across)/2;
  const vx=174*across*rate,vz=86*into*rate;
  const vy=(profile.roam*.73*Math.cos(phase*.73+seed)+6.1*Math.cos(phase*1.22+seed))*rate;
  const facing=across/Math.hypot(across,.65*into);
  const activity=clamp(tempo/1.4,.12,1);
  const stroke=time*profile.beat+seed+1.3*Math.sin(clock+seed);
  return {id,index,
    x:270+174*Math.sin(phase),
    y:profile.level+profile.roam*Math.sin(phase*.73+seed)+5*Math.sin(phase*1.22+seed),
    width:profile.width*(.85+.15*depth),depth,facing,
    yaw:-Math.atan2(.65*into,across),
    pitch:-clamp(Math.atan2(vy,Math.hypot(vx,vz)),-.2,.2),
    bend:clamp(.65*rate/(across*across+.4225*into*into)*.8,0,.5),
    tilt:facing*clamp(Math.atan2(vy,Math.hypot(vx,vz)),-.2,.2),
    tail:Math.sin(stroke)*(.10+.17*activity),
    fin:Math.sin(stroke*.72+.8)*(.06+.13*activity),
    body:Math.sin(stroke-.7)*(.006+.012*activity),
  };
}

export function aquariumPoses(ids,time,reduced=false){
  const poses=ids.filter(id=>Object.hasOwn(fish,id)).map(id=>pose(id,reduced?0:time*.001)).sort((a,b)=>a.index-b.index);
  for(const p of poses){
    let avoid=0;
    for(const q of poses){
      if(q===p)continue;
      const dx=(p.x-q.x)/((p.width+q.width)*.58),dy=(p.y-q.y)/44;
      const near=Math.max(0,1-dx*dx-dy*dy);
      // Gentle vertical yielding, with a stable priority instead of jittering at a crossing.
      const priority=fish[p.id].level-fish[q.id].level||p.index-q.index;
      avoid+=Math.sign(priority)*near*near*16;
    }
    p.drawY=clamp(p.y+clamp(avoid,-22,22),43,139);
    if(reduced){p.facing=p.facing<0?-1:1;p.yaw=p.facing<0?Math.PI:0;p.pitch=p.bend=p.tilt=p.tail=p.fin=p.body=0;}
  }
  return poses.sort((a,b)=>a.depth-b.depth||a.index-b.index);
}
