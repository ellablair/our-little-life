// Paw targets and tools share world coordinates inside the rabbit's body transform.
export function posePoint(point, player, pose) {
  const x=(point.x-player.x)*pose.scaleX,y=(point.y-player.y-.23)*pose.scaleY;
  const cosine=Math.cos(pose.rotation),sine=Math.sin(pose.rotation);
  return {x:player.x+pose.x+x*cosine-y*sine,y:player.y+.23+pose.y+x*sine+y*cosine};
}

// Centers in the idle sheets. Sample clean fur beside each painted paw,
// with a feathered border so the torso and its outline always use the idle art.
const ELLA_PAWS=[[[151,270,204],[257,270,204]],[[143,632,192]],[[258,995,211]],[]];
const BLAIR_PAWS=[[[504,179,551],[587,180,551]],[[503,455,548]],[[594,743,549]],[]];

export function hammerPatches(sprite, ella, row) {
  const paws=(ella?ELLA_PAWS:BLAIR_PAWS)[row],radius=ella?34:26;
  return paws.map(([x,y,cleanX])=>{
    const canvas=document.createElement('canvas');
    const diameter=radius*2;
    canvas.width=canvas.height=diameter;
    const context=canvas.getContext('2d');
    context.drawImage(sprite,cleanX-radius,y-radius,diameter,diameter,0,0,diameter,diameter);
    const mask=context.createRadialGradient(radius,radius,radius*.78,radius,radius,radius);
    mask.addColorStop(0,'#fff');mask.addColorStop(1,'#fff0');
    context.globalCompositeOperation='destination-in';context.fillStyle=mask;
    context.fillRect(0,0,diameter,diameter);
    return { canvas, x:x-radius, y:y-radius };
  });
}

export function drawActionArms(g, player, id, action, {pawsOnly=false}={}) {
  const white=id==='362587048',side=action.hand.x>=player.x?1:-1;
  const skin=white?'#f9f9fb':'#eee8d5',shade=white?'#dde0e6':'#d6ceb7',outline='#5b604a';
  const support=action.kind==='fishing' ? {
    x:action.hand.x+(action.tip.x-action.hand.x)*.14,
    y:action.hand.y+(action.tip.y-action.hand.y)*.14,
  } : action.support;
  const hands=[support,action.hand];
  for(const [i,hand] of hands.entries()){
    const armSide=i?side:-side;
    const shoulder={x:player.x+armSide*.2,y:player.y-.5};
    const elbow={x:(shoulder.x+hand.x)/2+armSide*.06,y:(shoulder.y+hand.y)/2+.13};
    g.save();g.lineCap='round';g.lineJoin='round';
    if(action.kind==='hammer')g.globalAlpha*=action.armBlend;
    if(!pawsOnly){
      g.beginPath();g.moveTo(shoulder.x,shoulder.y);g.quadraticCurveTo(elbow.x,elbow.y,hand.x,hand.y);
      g.strokeStyle=outline;g.lineWidth=.19;g.stroke();
      const surface=g.createLinearGradient(shoulder.x-.06,shoulder.y-.06,hand.x+.06,hand.y+.08);
      surface.addColorStop(0,skin);surface.addColorStop(.7,skin);surface.addColorStop(1,shade);
      g.strokeStyle=surface;g.lineWidth=.145;g.stroke();
    }else{
      const angle=action.kind==='fishing'?Math.atan2(action.tip.y-action.hand.y,action.tip.x-action.hand.x)+Math.PI/2:action.angle*side;
      g.translate(hand.x,hand.y);g.rotate(i||action.kind==='fishing'?angle:-armSide*.35);
      const surface=g.createLinearGradient(-.08,-.07,.08,.08);
      surface.addColorStop(0,skin);surface.addColorStop(1,shade);
      g.beginPath();g.ellipse(0,0,.105,.079,0,0,Math.PI*2);
      g.fillStyle=surface;g.strokeStyle=outline;g.lineWidth=.018;g.fill();g.stroke();
      if(i||action.kind==='fishing'){
        g.strokeStyle=white?'#b7bac0':'#aaa58e';g.lineWidth=.012;
        for(const x of [-.026,.027]){g.beginPath();g.moveTo(x,-.04);g.quadraticCurveTo(x+.012,0,x,.038);g.stroke();}
      }
    }
    g.restore();
  }
}
