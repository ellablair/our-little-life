import { SHOP, WORKBENCH } from './village-layout.mjs?v=east-road-20261213';
// Isolated design-review world. Never imported by a production build.
import { createPreview as seedPreview } from './preview.mjs?v=east-road-20261213';
import { applyCommand, movePlayers, newWorld, publicWorld, migrateWorld, roomSize, repairPlayerPositions } from './model.mjs?v=east-road-20261213';
import { HAMMER_RECOVERY, swingHammer } from './hammer.mjs?v=east-road-20261213';
export function createPreview(receive){
  if(!['127.0.0.1','localhost'].includes(location.hostname))throw new Error('Local preview only');
  const query=new URLSearchParams(location.search),actor=query.get('user')==='visitor'?null:query.get('user')==='blair'?'125933835':'362587048';
  const projectReview=query.get('review')==='village-projects';
  const kitchenReview=query.get('review')==='kitchen';
  const cropReview=query.get('review')==='crop-art';
  const hammerReview=query.get('review')==='hammer';
  const collisionReview=query.get('review')==='collisions';
  const pushingReview=query.get('review')==='pushing';
  const farmReview=query.get('review')==='homestead',craftReview=query.get('review')==='cottage-craft',cottageReview=craftReview||query.get('review')==='cottage-depth',chatReview=query.get('review')==='chat-bubbles',lakesideReview=cottageReview||chatReview||query.get('review')==='lake-details',inGameReview=lakesideReview||query.get('review')==='in-game',gameReview=farmReview||inGameReview||query.get('review')==='game-design',scenario=['new','garden','fishing','inside','lake','gathering','inside-overlap','outside-overlap','window','furniture','lounge','workbench','orders','construction','aquarium'].includes(query.get('scenario'))?query.get('scenario'):'garden';
  const KEY=farmReview?'ours-village-homestead-review-v1-'+scenario:cottageReview?'ours-village-cottage-review-'+(craftReview?'v5c':'v4')+'-'+scenario:chatReview?'ours-village-chat-review-v1-'+scenario:lakesideReview?'ours-village-lake-details-v1-'+scenario+'-'+(query.get('motion')==='reduce'?'reduce':'normal'):inGameReview?'ours-village-in-game-v1-'+scenario:gameReview?'ours-village-game-design-v1-'+scenario:'ours-refinement-village-v1';
  let seeded;
  seedPreview(data=>{if(data.type==='world')seeded=data.world;}).start();
  if(gameReview){
    const id=actor||'362587048';
    if(scenario==='new')seeded=newWorld();
    else if(scenario==='garden'){
      seeded.plots.forEach((p,i)=>Object.assign(p,{crop:i<3?'carrot':null,wateredAt:i===0?Date.now()-121000:i===2?Date.now():null}));
      Object.assign(seeded.players[id],{x:6,y:14.5});
    }else if(scenario==='gathering')Object.assign(seeded.players[id],{x:16.8,y:9.5});
    else if(scenario==='fishing')Object.assign(seeded.players[id],{x:20.8,y:14.8});
    else if(scenario==='inside')Object.assign(seeded.players[id],{zone:'inside',x:7,y:7.5,heading:Math.PI});
    else if(scenario==='lake')for(const[person,p]of Object.entries(seeded.players))Object.assign(p,{zone:'lakeside',seat:person==='362587048'?0:1});
  }
  if(lakesideReview&&scenario==='fishing'){
    Object.assign(seeded.players['362587048'],{x:24.5,y:18});Object.assign(seeded.players['125933835'],{x:25.6,y:18.7});
  }
  if(chatReview&&scenario==='inside'){
    Object.assign(seeded.players['362587048'],{zone:'inside',x:7,y:7.5,heading:Math.PI});Object.assign(seeded.players['125933835'],{zone:'inside',x:7,y:9,heading:Math.PI});
  }
  if(cottageReview){
    seeded.house.furniture=[
      {id:'review-bed',item:'bed',x:1,y:1,rotation:0},{id:'review-lamp',item:'lamp',x:4,y:1,rotation:0},
      {id:'review-shelf',item:'shelf',x:9,y:0,rotation:0},{id:'review-plant',item:'plant',x:12,y:1,rotation:0},
      {id:'review-sofa',item:'sofa',x:10,y:4,rotation:1},{id:'review-table',item:'table',x:6,y:3,rotation:0},
      {id:'review-chair',item:'chair',x:5,y:3,rotation:1},{id:'review-rug',item:'rug',x:6,y:5,rotation:0},
    ];
    if(scenario==='inside'||scenario==='inside-overlap'||(craftReview&&['window','furniture','lounge','workbench','orders','construction','aquarium'].includes(scenario))){
      Object.assign(seeded.players['362587048'],{zone:'inside',x:7,y:8,heading:Math.PI});
      Object.assign(seeded.players['125933835'],{zone:'inside',x:8.3,y:6.8,heading:0});
      if(scenario==='inside-overlap')Object.assign(seeded.players['125933835'],{x:7.03,y:8.06});
    }else if(scenario==='outside-overlap'){
      Object.assign(seeded.players['362587048'],{zone:'outside',x:17,y:15,heading:0});
      Object.assign(seeded.players['125933835'],{zone:'outside',x:17.06,y:15.25,heading:0});
    }
  }
  if(craftReview){
    Object.assign(seeded.players['125933835'],{zone:'inside',x:11.5,y:8,heading:Math.PI});
    const viewpoints={window:{x:12,y:2.8,heading:Math.PI},furniture:{x:7,y:5,heading:Math.PI},lounge:{x:12.4,y:5,heading:-Math.PI/2}};
    if(viewpoints[scenario])Object.assign(seeded.players['362587048'],viewpoints[scenario]);
  }
  if(farmReview){
    seeded.progress.xp=180;seeded.inventory={...seeded.inventory,'material:plank':24,'material:glass':16,'supply:compost':12,'crop:radish':8,'crop:carrot':4,'crop:strawberry':4,'fish:minnow':4,'meal:stew':1};
    for(const id of ['potato','corn','strawberry','pumpkin'])seeded.inventory['seed:'+id]=4;
    Object.assign(seeded.players[actor||'362587048'],{zone:'outside',x:scenario==='orders'?SHOP.x:scenario==='construction'?7.5:WORKBENCH.x,y:scenario==='orders'?SHOP.y+1.2:scenario==='construction'?8.7:WORKBENCH.y+1.3});
    if(scenario==='construction'){seeded.house={level:0,site:null,furniture:[]};seeded.progress.xp=0;}
  }
  if(craftReview&&scenario==='aquarium'){
    const ella='362587048',blair='125933835';
    Object.assign(seeded.players[ella],{zone:'inside',x:7,y:2.7,heading:Math.PI});
    Object.assign(seeded.players[blair],{zone:'inside',x:8.5,y:2.15,heading:Math.PI});
    seeded.aquarium=['carp','angelfish','catfish','goldfish'];
    for(const [i,fish] of ['carp','angelfish','catfish','goldfish','trout','perch','minnow','crucian'].entries()){
      const when=Date.now()-(i+2)*86400000;
      const record=(count,rare)=>({count,rare,firstAt:when});
      const entry=seeded.fishBook[fish]={};
      if(i!==3)entry[ella]=record(i+1,Number(i===0||i===2||i===4));
      if(i!==2)entry[blair]=record(8-i,Number(i===1||i===3));
      seeded.inventory['fish:'+fish]=1;
    }
    seeded.inventory['rare:trout']=1;
  }
  if(projectReview){
    Object.assign(seeded.progress.upgrades,{greenhouse:1,irrigation:1,tools:2,kitchen:1});
    seeded.progress.xp=180;
    const actorId=actor||'362587048';
    const {w}=roomSize(seeded);
    Object.assign(seeded.players[actorId],scenario==='inside'
      ?{zone:'inside',x:w-2.94,y:2.56,heading:Math.PI/2+.18}
      :{zone:'outside',x:10.1,y:15.55,heading:0});
  }
  if(kitchenReview){
    seeded.progress.upgrades.kitchen=1;
    seeded.progress.xp=180;
    Object.assign(seeded.inventory,{'crop:carrot':18,'crop:potato':12,'crop:lettuce':12,'crop:strawberry':18});
    const {w}=roomSize(seeded);
    Object.assign(seeded.players['362587048'],{zone:'inside',x:w-1.75,y:2.45,heading:Math.PI/2+.25});
    Object.assign(seeded.players['125933835'],{zone:'inside',x:w-1.45,y:1.35,heading:Math.PI/2-.2});
  }
  if(cropReview){
    const crops=['carrot','lettuce','tomato','radish','potato','corn','strawberry','pumpkin'];
    const phase=query.get('stage')||'mixed',time=Date.now();
    seeded.progress.xp=180;
    seeded.plots=Array.from({length:20},(_,i)=>{
      const crop=crops[i%crops.length],stage=phase==='mixed'?['ripe','growing','seedling'][Math.floor(i/8)]:phase;
      const durationMs=3600000;
      return{x:5+i%4,y:11+Math.floor(i/4),crop,durationMs,wateredAt:stage==='seedling'?null:time-durationMs*(stage==='ripe'?1.1:.55)};
    });
    Object.assign(seeded.players[actor||'362587048'],{zone:'outside',x:6.4,y:16.4,heading:Math.PI});
  }
  if(hammerReview){
    const inside=scenario==='inside';
    Object.assign(seeded.players['362587048'],{zone:inside?'inside':'outside',x:inside?7:16.9,y:inside?7:15,heading:0});
    Object.assign(seeded.players['125933835'],{zone:inside?'inside':'outside',x:inside?8.15:18.05,y:inside?7:15,heading:0});
  }
  if(collisionReview){
    const inside=scenario==='inside';
    Object.assign(seeded.progress.upgrades,{greenhouse:1,irrigation:1,tools:1,kitchen:1});
    Object.assign(seeded.players['362587048'],{zone:inside?'inside':'outside',x:inside?7:15.85,y:inside?7.2:15.4,heading:Math.PI/2});
    Object.assign(seeded.players['125933835'],{zone:inside?'inside':'outside',x:inside?8.65:17.5,y:inside?7.2:15.4,heading:-Math.PI/2});
  }
  if(pushingReview){
    const inside=scenario==='inside';
    Object.assign(seeded.players['362587048'],{zone:inside?'inside':'outside',x:inside?7.9:17.3,y:inside?6.8:15.2,heading:Math.PI/2});
    Object.assign(seeded.players['125933835'],{zone:inside?'inside':'outside',x:inside?9.15:18.55,y:inside?6.8:15.2,heading:-Math.PI/2});
  }
  const storageKey=pushingReview?'ours-village-pushing-preview-'+scenario:collisionReview?'ours-village-collisions-preview-'+scenario:hammerReview?'ours-village-hammer-preview-'+scenario:cropReview?'ours-village-crop-art-v1-'+(query.get('stage')||'mixed'):kitchenReview?'ours-village-kitchen-review-v1':projectReview?'ours-village-project-art-v1-'+scenario:KEY;
  let storageAvailable=true;
  const read=()=>{try{const saved=JSON.parse(localStorage.getItem(storageKey));return saved&&[1,2].includes(saved.version)?migrateWorld(saved):null;}catch{return null;}};
  let world=read()||seeded;
  if(!gameReview&&query.get('view'))for(const id of Object.keys(world.players))Object.assign(world.players[id],seeded.players[id]);
  repairPlayerPositions(world);
  const save=()=>{try{localStorage.setItem(storageKey,JSON.stringify(world));}catch{storageAvailable=false;receive({type:'error',message:'本机存储不可用。预览可以继续，关闭页面后不会保留。'});}};
  const snapshot=()=>receive({type:'world',world:publicWorld(world,actor),online:Object.keys(world.players),serverTime:Date.now()});
  const recent=new Map();
  const pressure=new Map();
  const positions=push=>receive({type:'positions',players:structuredClone(world.players),push,online:Object.keys(world.players)});
  const channel=typeof BroadcastChannel==='function'?new BroadcastChannel(storageKey+'-effects'):null;
  channel?.addEventListener('message',({data})=>{
    if(data?.type==='preview-push'){
      if(data.pressure)pressure.set(data.actor,data.pressure);
      else pressure.delete(data.actor);
      if(data.push){world=read()||world;positions(data.push);}
      return;
    }
    if(data?.type!=='hammer'||Date.now()-data.at>=HAMMER_RECOVERY)return;
    recent.set(data.actor,data);
    receive(data);
  });
  addEventListener('pagehide',()=>channel?.close(),{once:true});
  let queue=Promise.resolve();
  const update=fn=>{queue=queue.then(()=>navigator.locks?navigator.locks.request(storageKey,fn):fn()).catch(error=>receive({type:'error',message:error.message}));return queue;};
  addEventListener('storage',event=>{if(event.key===storageKey){world=read()||world;snapshot();}});
  return {
    start(){save();receive({type:'identity',user_id:actor,controller:Boolean(actor)});snapshot();if(!storageAvailable)receive({type:'error',message:'本机存储不可用。此预览的进度不会保留。'});},
    send(input){return update(()=>{if(!actor)return;try{
      if(input.action==='hammer'){
        world=read()||world;
        const event=swingHammer(world,actor,Object.keys(world.players),Date.now(),recent);
        if(event){receive(event);channel?.postMessage(event);}
        return;
      }
      world=applyCommand(read()||world,actor,input);save();receive({type:'ack',id:input.id});snapshot();
    }catch(error){receive({type:'error',id:input.id,message:error.message,player:world.players[actor]});}});},
    move(input){if(!actor)return;return update(()=>{
      world=read()||world;
      try{
        const wasPushing=pressure.has(actor);
        const {players,push}=movePlayers(world,actor,input,Date.now(),pressure);
        world.players=players;
        save();
        if(push)positions(push);
        if(wasPushing||pressure.has(actor))channel?.postMessage({type:'preview-push',actor,push,pressure:pressure.get(actor)});
      }catch(error){receive({type:'error',code:error.code,message:error.message,player:world.players[actor]});}
    });}
  };
}
