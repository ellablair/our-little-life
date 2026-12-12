const clamp=n=>Math.max(0,Math.min(1,n)),mix=(a,b,t)=>a+(b-a)*t;
export function fishingLanding(player){
  const dx=(player.x-26)/5.3,dy=(player.y-11.5)/6.4,length=Math.hypot(dx,dy)||1;
  return {x:26+5.3*dx/length*.65,y:11.5+6.4*dy/length*.65};
}
const fishCount=world=>Object.entries(world.inventory).reduce((sum,[key,n])=>sum+(key.startsWith('fish:')?n:0),0);

// These poses follow accepted world updates; they never advance the fishing rules.
export class FishingMotion{
  constructor(){this.casts=new Map();this.catches=[];}
  observe(before,after,time){
    const caught=before&&fishCount(after)>fishCount(before);
    for(const[id,player]of Object.entries(after.players)){
      const old=before?.players[id],cast=this.casts.get(id);
      if(player.fishing&&(!cast||cast.key!==player.fishing.biteAt))this.casts.set(id,{key:player.fishing.biteAt,started:before?time:-Infinity,target:fishingLanding(player)});
      if(!player.fishing){
        if(caught&&old?.fishing&&player.zone==='outside'&&!this.catches.some(effect=>effect.id===id&&effect.key===old.fishing.biteAt))this.catches.push({id,key:old.fishing.biteAt,x:player.x,y:player.y,from:cast?.target||fishingLanding(old),started:time});
        this.casts.delete(id);
      }
    }
    this.catches=this.catches.slice(-4);
  }
  sample(world,time,serverTime,reduced=false){
    this.catches=this.catches.filter(effect=>time-effect.started<1400);
    const casts=[];
    for(const[id,record]of this.casts){
      const player=world.players[id];if(player?.zone!=='outside'||!player.fishing||serverTime>player.fishing.until)continue;
      const target=record.target,bite=serverTime>=player.fishing.biteAt,heading=Math.atan2(target.x-player.x,target.y-player.y),direction={x:Math.sin(heading),y:Math.cos(heading)};
      const hand={x:player.x+(direction.x>=0?.3:-.3),y:player.y-.55},progress=reduced?1:clamp((time-record.started)/650),ease=1-(1-progress)**3;
      const tip={x:hand.x+direction.x*1.1,y:hand.y-.55+direction.y*.45-(reduced?0:Math.sin(progress*Math.PI)*.3)};
      const bob=reduced?0:progress<1?-Math.sin(progress*Math.PI)*1.2:bite?.08+Math.sin(time*.018)*.08:Math.sin(time*.004)*.04;
      casts.push({id,heading,hand,tip,target,bite,progress,bobber:{x:mix(tip.x,target.x,ease),y:mix(tip.y,target.y,ease)+bob},ripple:reduced?.35:(time%1400)/1400});
    }
    return {casts,catches:this.catches.map(effect=>{
      const progress=clamp((time-effect.started)/900),ease=1-(1-progress)**3;
      return {...effect,fish:{x:mix(effect.from.x,effect.x,ease),y:mix(effect.from.y,effect.y-.5,ease)-(reduced?0:Math.sin(progress*Math.PI)*1.5)},showFish:!reduced&&progress<1,alpha:reduced?1:Math.min(1,(1400-(time-effect.started))/350),lift:reduced?0:progress*.3};
    })};
  }
}
