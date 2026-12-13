import { drawSwimmingFish } from './fish-art.mjs?v=turn-20261213';
import { aquariumPoses } from './aquarium-motion.mjs?v=turn-20261213';

// One illustrated 540 × 200 composition for the wall, first-person glass and the album.
const W=540, H=200;
function pill(g,x,y,w,h,r,fill){
  g.fillStyle=fill;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();
}
function oval(g,x,y,w,h,color,tilt=0){
  g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,tilt,0,Math.PI*2);g.fill();
}
function wash(g,y0,y1,stops){
  const grad=g.createLinearGradient(0,y0,0,y1);
  for(const [fraction,color] of stops)grad.addColorStop(fraction,color);
  return grad;
}

function plants(g,x,y,size,t,far=false){
  g.save();g.translate(x,y);g.scale(size,size);
  for(let i=0;i<7;i++){
    const length=45+27*Math.sin(1.4*i+1.3)+i%2*23;
    const sway=Math.sin(t*1.3+x+i*.25)*.055;
    g.save();g.rotate((i-3)*.28+sway);
    g.fillStyle=far?'#235f6599':['#398675','#67ae78','#a3ce75'][i%3];
    g.beginPath();g.moveTo(-2,2);
    g.bezierCurveTo(-8,-length*.29,-13,-length*.54,3,-length);
    g.bezierCurveTo(8,-length*.63,10,-length*.38,1,2);g.fill();
    if(!far){
      g.lineWidth=1.35;g.strokeStyle='#d1e890aa';g.beginPath();
      g.moveTo(0,0);g.quadraticCurveTo(-3,-length*.5,2,-length*.87);g.stroke();
    }
    g.restore();
  }
  g.restore();
}

function frond(g,x,y,size,t){
  g.save();g.translate(x,y);g.scale(size,size);
  g.rotate(Math.sin(t+x)*.065);g.strokeStyle='#e8ca77';g.lineWidth=1.8;
  g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-10,-18,3,-50);g.stroke();
  for(let i=0;i<7;i++){
    const side=i%2?1:-1;
    oval(g,side*(9-i*.5)-3+i*.6,-11-i*6,11-i*.7,4,i<3?'#db8762':'#f4b971',-side*.56);
  }
  g.restore();
}

function pool(g,t){
  g.fillStyle=wash(g,12,184,[[0,'#a4ead2'],[.22,'#63c7be'],[.63,'#327f94'],[1,'#214e60']]);
  g.fillRect(0,0,W,H);
  for(let i=0;i<7;i++){
    const x=52+i*85+Math.sin(t*.6+i)*7;
    const beam=g.createLinearGradient(x-14,0,x+45,30);
    beam.addColorStop(0,'#eaffef00');beam.addColorStop(.36,'#eaffef20');
    beam.addColorStop(.67,'#eaffef15');beam.addColorStop(1,'#eaffef00');
    g.fillStyle=beam;g.fillRect(x-125,0,217,188);
  }
  for(let i=0;i<26;i++){
    const x=(i*97)%W+Math.sin(t*.75+i)*5;
    oval(g,x,17+Math.sin(i*4+t)*2,5+i%5*4,1,'#ebffec99');
  }
  for(const x of [17,76,127,324,416,475,516])plants(g,x,178,.38+.22*Math.cos(x),t,true);
  // A sloping sandy bed and two small stone outcrops.
  g.fillStyle=wash(g,150,191,[[0,'#eddb9e'],[1,'#9e865c']]);
  g.beginPath();g.moveTo(0,150);g.bezierCurveTo(180,193,386,155,540,166);
  g.lineTo(540,200);g.lineTo(0,200);g.fill();
  for(const [x,y,size] of [[26,172,1.58],[79,170,.77],[468,171,1.13],[512,171,1.6]])plants(g,x,y,size,t);
  for(const [x,y,size] of [[27,154,1.1],[65,158,.7],[477,158,.83],[503,143,.52]])frond(g,x,y,size,t);
  for(let i=0;i<40;i++){
    const x=16+i*13,y=174+Math.sin(i*7)*5-Math.cos(i*.3)*2;
    const r=i%5+2;
    oval(g,x,y,r*1.6,r,['#8e8271','#eac98c','#867b67','#c2b99a','#b99b78'][i%5]);
    oval(g,x-1,y-r*.44,r*.72,r*.25,'#f7e6c678');
  }
  for(const [x,y,size] of [[501,150,25],[468,162,18],[35,153,22],[68,165,16],[95,171,9],[344,170,9]]){
    oval(g,x,y,size*1.28,size,'#34575b',-.12);
    oval(g,x-size*.12,y-size*.18,size*1.15,size*.82,'#5c7a71',-.12);
    oval(g,x-size*.26,y-size*.56,size*.8,size*.35,'#9fb092',-.22);
  }
  for(const x of [25,73,121,318,429,494,515])plants(g,x,184,.32+.13*Math.sin(x),t);
}

let volume,loading=false,unavailable=false,revision=0;
function swimmers(g,ids,time,reduced){
  // Load the existing 3D engine only when there is a fish to display.
  if(ids.length&&!volume&&!loading&&!unavailable){
    loading=true;
    import('./aquarium-volume.mjs?v=turn-20261213').then(({createAquariumVolume})=>{
      try{volume=createAquariumVolume(()=>revision++);revision++;}catch(error){unavailable=true;console.warn('Aquarium volume unavailable',error);}
      loading=false;
    }).catch(error=>{unavailable=true;loading=false;console.warn('Aquarium volume could not load',error);});
  }
  const poses=aquariumPoses(ids,time,reduced);
  try{if(volume?.draw(g,poses,time,reduced))return;}
  catch(error){volume?.dispose();volume=null;unavailable=true;revision++;console.warn('Aquarium volume could not render',error);}
  for(const p of poses){
    g.save();g.translate(p.x,p.drawY);g.rotate(p.tilt);
    g.globalAlpha=.84+.16*p.depth;
    drawSwimmingFish(g,p.id,true,0,0,p.width,{...p,facing:p.facing<0?-1:1});
    g.restore();
  }
}

function glass(g,t){
  for(let i=0;i<20;i++){
    const phase=(i*.38197+t*(.063+i%4*.022))%1;
    const x=[82,454,185,369][i%4]+Math.sin(t*1.7+i)*4+Math.cos(i*9)*9;
    const y=171-phase*154,r=1+i%4*.85;
    g.lineWidth=.9;g.strokeStyle='#e2ffff85';
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.stroke();oval(g,x-r*.44,y-r*.4,r*.34,r*.26,'#f6ffffd6');
  }
  g.fillStyle='#f6fffc0f';
  for(const [x,width] of [[130,26],[163,7],[484,15]]){
    g.beginPath();g.moveTo(x,10);g.lineTo(x+width,10);g.lineTo(x+width-74,190);g.lineTo(x-74,190);g.fill();
  }
  g.lineWidth=2;g.strokeStyle='#ffeec963';g.beginPath();g.roundRect(15,16,510,166,7);g.stroke();
}

export function drawAquarium(g,ids,time,reduced,x,y,width,height){
  const t=reduced?0:time*.001;
  g.save();g.translate(x,y);g.scale(width/W,height/H);
  pill(g,0,0,W,H,14,'#614632');
  pill(g,3,3,W-6,H-9,12,wash(g,3,H,[[0,'#e1b97f'],[.16,'#ad7348'],[.81,'#845638'],[.94,'#d4a064'],[1,'#b98352']]));
  pill(g,9,9,W-18,H-20,10,'#4c4435');
  g.save();g.beginPath();g.roundRect(12,12,W-24,H-26,8);g.clip();
  pool(g,t);swimmers(g,ids,time,reduced);glass(g,t);g.restore();
  for(const cx of [8,W-8])for(const cy of [8,H-11]){
    oval(g,cx,cy,3.3,3.3,'#835f3b');oval(g,cx-.6,cy-.8,2.5,2.3,'#ecd58c');
  }
  g.restore();
}

// Reuse the same surface and cap texture uploads. Deposits and removals render immediately.
export function aquariumSurface(scale=1){
  const canvas=document.createElement('canvas');canvas.width=W*scale;canvas.height=H*scale;
  const g=canvas.getContext('2d');
  let previous='',last=-Infinity;
  return {canvas,update(ids=[],time=0,reduced=false){
    const key=revision+':'+(reduced?'still:':'swim:')+ids.join(',');
    if(previous===key&&(reduced||time>=last&&time-last<1000/24))return false;
    previous=key;last=time;
    drawAquarium(g,ids,time,reduced,0,0,canvas.width,canvas.height);
    return true;
  }};
}
