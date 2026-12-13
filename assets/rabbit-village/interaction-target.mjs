import { distance } from './model.mjs?v=east-road-20261213';
import { interactionRange } from './gameplay.mjs?v=east-road-20261213';
import { worldTargets } from './proximity.mjs?v=east-road-20261213';

export function targetKey(target) {
  if (!target) return '';
  return ({node:'resource:'+target.node,plot:'crop:'+target.plot,
    site:'site:'+target.site,furniture:'furniture:'+target.item?.id,'space-entry':target.space,
    'space-plant':target.id,'flower-bed':'flower-bed:'+target.bed})[target.kind] || target.kind;
}

// A map tap is a single intention, not an action that repeats after every save.
export class InteractionQueue {
  pending = null;
  request(target, zone, world) {
    this.pending={key:targetKey(target),zone,state:this.state(world,target)};
  }
  state(world,target){
    const item=target.kind==='plot'?world?.plots[target.plot]:target.kind==='flower-bed'?world?.flowerBeds?.[target.bed]:null;
    return item?JSON.stringify([item.crop,item.wateredAt,item.fertilized]):null;
  }
  cancel() { this.pending=null; }
  take(world, actor, {walking=false,busy=false,time=Date.now()}={}) {
    if (!this.pending) return null;
    const player=world?.players[actor];
    if (!player || player.zone!==this.pending.zone) { this.cancel();return null; }
    if (walking || busy) return null;
    const target=worldTargets(world,actor).find(t=>targetKey(t)===this.pending.key);
    const state=this.pending.state;this.cancel();
    if(state!==null&&this.state(world,target||{})!==state)return null;
    if (!target || distance(player,target)>interactionRange(target.kind)) return null;
    if (target.kind==='node' && (world.nodes[target.node]||0)>time) return null;
    return target;
  }
}
