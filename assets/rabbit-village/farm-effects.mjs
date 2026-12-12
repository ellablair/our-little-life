const DURATION=1300;
// Only authoritative plot transitions create feedback, so retries cannot replay harvests.
export class FarmEffects {
  constructor(){this.effects=[];}
  observe(before,after,time){
    if(!before)return;
    after.plots.forEach((plot,i)=>{
      const previous=before.plots[i];if(!previous)return;
      const harvested=previous.crop&&(!plot.crop||(plot.regrows??0)<(previous.regrows??0));
      if(harvested){const amount=(after.inventory['crop:'+previous.crop]||0)-(before.inventory['crop:'+previous.crop]||0);if(amount>0)this.effects.push({type:'harvest',crop:previous.crop,amount,x:plot.x,y:plot.y,started:time});}
      else if(previous.crop&&previous.wateredAt==null&&plot.wateredAt!=null)this.effects.push({type:'water',x:plot.x,y:plot.y,started:time});
      else if(!previous.fertilized&&plot.fertilized)this.effects.push({type:'compost',x:plot.x,y:plot.y,started:time});
    });this.effects=this.effects.slice(-20);
  }
  sample(time,reduced=false){this.effects=this.effects.filter(e=>time-e.started<DURATION);return this.effects.map(e=>{const t=Math.max(0,(time-e.started)/DURATION);return{...e,lift:reduced?0:t*.65,alpha:reduced?1:Math.min(1,(1-t)*4)};});}
}
