// Local-only visual review. This module never connects to or replaces the real shared save.
import { newWorld, applyCommand, movePlayers, repairPlayerPositions } from './model.mjs?v=east-road-20261213';
import { swingHammer } from './hammer.mjs?v=east-road-20261213';
export function createPreview(receive){
  if(!['127.0.0.1','localhost'].includes(location.hostname))throw new Error('Local preview only');
  const query=new URLSearchParams(location.search),actor=query.get('user')==='blair'?'125933835':'362587048';
  let world=newWorld();world.coins=250;world.inventory={...world.inventory,wood:60,stone:40,'seed:lettuce':4,'seed:tomato':3,'furniture:plant':1,'furniture:chair':1};world.house={site:0,level:2,furniture:[{id:'preview-bed',item:'bed',x:1,y:1,rotation:0},{id:'preview-rug',item:'rug',x:5,y:4,rotation:0},{id:'preview-table',item:'table',x:5,y:3,rotation:0},{id:'preview-chair',item:'chair',x:5,y:5,rotation:0},{id:'preview-sofa',item:'sofa',x:9,y:2,rotation:0},{id:'preview-shelf',item:'shelf',x:10,y:0,rotation:0},{id:'preview-lamp',item:'lamp',x:1,y:4,rotation:0},{id:'preview-plant',item:'plant',x:12,y:1,rotation:0}]};
  world.plots.forEach((p,i)=>{if(i<8){p.crop=['carrot','lettuce','tomato'][i%3];p.wateredAt=Date.now()-(i%2?45000:950000);}});
  if(query.get('view')==='inside'){Object.assign(world.players[actor],{zone:'inside',x:7,y:7.5,heading:Math.PI});Object.assign(world.players[actor==='362587048'?'125933835':'362587048'],{zone:'inside',x:7.5,y:3,heading:0});}
  if(query.get('view')==='lake')for(const[id,p]of Object.entries(world.players))Object.assign(p,{zone:'lakeside',seat:id==='362587048'?0:1});
  repairPlayerPositions(world);
  const snapshot=()=>receive({type:'world',world:structuredClone(world),online:Object.keys(world.players),serverTime:Date.now()});
  const recent=new Map();
  const pressure=new Map();
  return{start(){receive({type:'identity',user_id:actor,controller:true});snapshot();},send(input){try{
    if(input.action==='hammer'){
      const event=swingHammer(world,actor,Object.keys(world.players),Date.now(),recent);
      if(event)receive(event);
      return;
    }
    world=applyCommand(world,actor,input);receive({type:'ack',id:input.id});snapshot();
  }catch(error){receive({type:'error',message:error.message,id:input.id,player:world.players[actor]});}},move(input){try{
    const {players,push}=movePlayers(world,actor,input,Date.now(),pressure);
    world.players=players;
    if(push)receive({type:'positions',players:structuredClone(players),push,online:Object.keys(players)});
  }catch(error){receive({type:'error',code:error.code,message:error.message,player:world.players[actor]});}}};
}
