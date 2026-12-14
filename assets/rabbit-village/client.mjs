import { DISPLAY_BOUQUET } from './bouquet-display.mjs';
import { InteractionQueue, targetKey } from './interaction-target.mjs?v=nemophila-1';
import { VILLAGE_QUERY } from './connection-version.mjs?v=nemophila-1';
import { gardenSnapshot, windowAction, finishWindowGift, personalBed, bedCrops } from './window-garden.mjs?v=nemophila-1';
import { resourceIcon } from './pocket-ui.mjs?v=nemophila-1';
import { BOUQUETS, SPACE_ITEMS, bouquetType, bouquetName, FLOWER_CROPS, FLOWER_BEDS, FLOWER_BED_SIZE, FLOWER_BENCH, villageSpace } from './village-spaces.mjs?v=nemophila-1';
import { HouseTour, TOUR_ACTOR } from './house-tour.mjs?v=nemophila-1';
import { createFishBook } from './fish-book.mjs?v=east-road-20261213';
import { PEOPLE, CROPS, FISH, FURNITURE, MOODS, SHOP, SEED_BED, BUILD_COST, UPGRADE_COST, roomSize, houseDoor, villageCollision, distance, footprint, placementProblem, sameFurniturePose, pushContact } from './model.mjs?v=nemophila-1';
import { WorldRenderer } from './render-forest-v6.mjs?v=nemophila-1';
import { clearMovement, slideMovement } from './collision.mjs';
import { walkingPath } from './pathfinding.mjs';
import { nearbyTarget, worldTargets, promptIcon } from './proximity.mjs?v=nemophila-1';
import { bouquetInbox, createBouquetWorkshop } from './bouquet-ui.mjs?v=nemophila-1';
import { createChat } from './chat-ui.mjs?v=hide-nameplates-1';
import { placeControl } from './control-position.mjs';
import { icon } from './ui-icons.mjs?v=3d-arrange-20261213';
import { fishingAim, onShore } from './fishing-qte.mjs?v=fishbook-20261212';
import { readSession, rememberSession, clearSession } from './session.mjs?v=east-road-20261213';
import { MEMES, MEME_CATEGORIES } from './memes.mjs';
import { primaryInteraction, destination, missingCost, actionFeedback, interactionRange } from './gameplay.mjs?v=nemophila-1';
import {WORKBENCH,PROJECTS,RECIPES,cropDuration,farmRank,upgrade,itemName,affordable,projectQuote} from './homestead.mjs?v=nemophila-1';
import {growthPanel,workbenchPanel,shopPanel,bagPanel,constructionPanel,growText,uiState} from './homestead-ui.mjs?v=nemophila-1';
import { atKitchen, KITCHEN_BAY, kitchenStation } from './cottage-layout.mjs';
import { kitchenPanel } from './kitchen-ui.mjs?v=east-road-20261213';
import { shiftPanel } from './kitchen-shift-ui.mjs?v=east-road-20261213';
import { KITCHEN_GRID, shiftAction, shiftRunning } from './kitchen-shift.mjs?v=east-road-20261213';
import { canSwingHammer, HAMMER_COOLDOWN, hammerTarget } from './hammer.mjs?v=east-road-20261213';
const page=document.querySelector('.village-page'),$=id=>document.getElementById(id),canvas=$('village-canvas'),renderer=new WorldRenderer(canvas),panel=$('village-panel-body'),sheet=$('village-sheet');
const service=new URL(page.dataset.service);
const preview=page.dataset.preview==='true'&&['localhost','127.0.0.1'].includes(location.hostname);
if(preview&&new URLSearchParams(location.search).get('motion')==='reduce')renderer.reduced=true;
import { createPlacement, turnPlacement } from './arrangement.mjs?v=bouquet-display-1';
import { arrangementList } from './arrangement-list.mjs?v=bouquet-display-1';
const tour=new HouseTour(),interactionQueue=new InteractionQueue();
const viewPlayer=()=>tour.player||me(),viewActor=()=>tour.active?TOUR_ACTOR:userId;
const homeState=uiState();
let homeSection='placed';
let world,userId=null,controller=false,connected=false,restoring=false,socket,credential,previewAdapter,online=[],clockOffset=0,reconnectTimer,retry=0,tab='nearby',selected=null,walkPath=[],placement=null,view3d=null,modeLoading=false,lastSend=0,lastPanel=0,panelSignature='',pending=new Map(),keys=Object.create(null),lastFrame=0,disposed=false,contextSignature='',lastContext=0,feedbackTimer,goalAfterExit=null,fishingPhase='',sheetTarget=null,sheetReturnFocus,promptTarget=null,promptPosition='';
const fishBook=createFishBook();
const florist=createBouquetWorkshop(bouquetCommand,openFlowerSeedShop);
const announcedBouquets=new Set();
let bouquetViewer=null,bouquetToPlace=null;
function displayBouquet(gift){
  if(!canPlay()||gift.openedAt==null||gift.furnitureId)return;
  if(me()?.zone==='inside')startPlacement(DISPLAY_BOUQUET,null,true,gift.id);
  else {
    bouquetToPlace=gift.id;
    closeSheet(false);
    chooseGoal('home');
  }
}
function bouquetCommand(kind,detail={}) {
  const id=command(kind,detail);
  if(id)renderPanel(true);
  return id;
}
const workbenchState=uiState(),shopState=uiState(),flowerShopState=uiState(),bagState=uiState();
const kitchenState=uiState();
let shiftNotice='';
let bagSection='all',shopSection='orders',workbenchSection='projects',selectedSeed=null;try{const saved=localStorage.getItem('ours-village-preferred-seed');if(CROPS[saved])selectedSeed=saved;}catch{}
function localInteraction(target){return primaryInteraction(world,userId,target,now(),selectedSeed);}
function chooseSeed(id,plot){selectedSeed=id;try{localStorage.setItem('ours-village-preferred-seed',id);}catch{}command('plant',{plot,crop:id});}
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const me=()=>world?.players[userId],canPlay=()=>Boolean(controller&&connected&&userId),now=()=>Date.now()+clockOffset;
const hammerButton=$('village-hammer');
let lastHammer=-Infinity;
const arranging3D=()=>Boolean(view3d?.arrangement?.active);
let sentPosition=null, nextReplan=0;
const canUseHammer=()=>canPlay()&&!view3d&&sheet.hidden&&!placement&&canSwingHammer(world,userId,now());
const hammerReady=()=>performance.now()-lastHammer>=HAMMER_COOLDOWN
  &&!renderer.hammerMotion.hitRecently(userId,me()?.zone,performance.now());
function useHammer(){
  if(!canUseHammer()||!hammerReady())return;
  const input={action:'hammer'};
  if(!preview&&socket?.readyState!==WebSocket.OPEN)return;
  lastHammer=performance.now();
  if(preview)previewAdapter.send(input);
  else socket.send(JSON.stringify(input));
  renderContext();
}
function tell(text,error=false){$('village-status').textContent=text;$('village-status').dataset.error=String(error);if(error)showFeedback(text,true);}
function showFeedback(text,error=false,quiet=false){
  if(!text)return;const box=$('village-feedback');box.textContent=text;box.dataset.error=String(error);box.classList.toggle('visually-hidden',quiet);box.hidden=false;clearTimeout(feedbackTimer);
  if(!quiet&&!matchMedia('(prefers-reduced-motion: reduce)').matches){box.getAnimations().forEach(animation=>animation.cancel());box.animate?.([{opacity:0,transform:'translate(-50%,4px)'},{opacity:1,transform:'translate(-50%,0)'}],{duration:180,easing:'ease-out'});}
  feedbackTimer=setTimeout(()=>{box.hidden=true;},error?5000:2800);
}
function clearCredential(){clearSession();credential=null;}
function renderIdentity(){
  florist.setActor(userId);
  if(bouquetViewer!==userId){bouquetViewer=userId;bouquetToPlace=null;announcedBouquets.clear();}
  page.dataset.guest=String(!userId);
  $('village-bag').hidden=!userId;
  $('village-bag').disabled=!world;$('village-help-tool').disabled=!world;
  $('village-signin').hidden=Boolean(userId)||restoring;$('village-signout').hidden=!userId;$('village-takeover').hidden=!userId||controller||!connected;
  $('village-connection').textContent=preview?(userId?'本机预览存档':'本地访客预览'):restoring?'正在恢复登录…':!connected?(navigator.onLine?'正在重新连接…':'离线，操作已暂停'):controller?(pending.size?'正在保存…':'已登录家园'):userId?'另一个窗口正在操作':'访客观看中';
  $('village-presence').textContent=online.length?online.length+' 只小兔在村里':'小兔们暂时在休息';
  if(tour.active&&!userId)$('village-connection').textContent='访客参观中 · 只读';
  renderMemes();chat.render(world,userId,connected,canPlay(),pending);renderContext();
}
function accept(data){
  // Keep a sweep steady when the other player sends a world update.
  if(data.serverTime&&!(me()?.fishing?.until>now()))clockOffset=data.serverTime-Date.now();
  if(data.type==='identity'){if(data.user_id!==userId){placement=null;if(tour.active)leaveTour();}restoring=false;userId=data.user_id;controller=data.controller;tell(userId?'欢迎回家。':'可以拖动地图观看；Ella 和 Blair 登录后可以一起玩。');renderIdentity();renderPanel(true);return;}
  if(data.type==='hammer'){
    renderer.hammerMotion.receive(data,performance.now());
    const message=data.target&&data.target===userId?PEOPLE[data.actor]+'把你锤成兔饼啦！':data.actor===userId
      ?data.target?'砰！'+PEOPLE[data.target]+'变成兔饼啦！':'大木锤挥空啦。':null;
    if(message)$('village-hammer-status').textContent=message;
    return;
  }
  if(data.type==='ack'){const input=pending.get(data.id);pending.delete(data.id);chat.ack(input);florist.finish(input);
    try { finishWindowGift(world,userId,input); }
    catch { showFeedback('花束已送出，本机花篮未能更新。',true); }
    if(input?.id===placement?.pending)placement=null;if(['plant','build','enter','exit'].includes(input?.action)&&!sheet.hidden)closeSheet();
    if(tab==='kitchen'&&input?.action==='craft'&&RECIPES[input.recipe]?.kitchen){
      kitchenState.notice=RECIPES[input.recipe].name+'做好了，已放进共享背包。';
    }
    if(input?.action.startsWith('shift-')){
      shiftNotice=input.action==='shift-use'&&input.kind==='serve'?'订单完成，便当已放进共享背包。':'';
      return;
    }
    const packedBouquet=input?.action==='pack'&&world.house.furniture.some(item=>item.id===input.furniture&&item.item===DISPLAY_BOUQUET);
    if(tab!=='bouquet-workshop'||sheet.hidden||input?.action!=='send-bouquet')showFeedback(packedBouquet?'花束已收回信箱。':actionFeedback(input),false,input?.action==='cast');renderIdentity();tell(preview?'已保存在本机预览中，线上存档未改动。':'已经保存到我们的共享家园。');return;}
  if(data.type==='error'){
    if(data.code==='movement'&&data.player&&me()){
      Object.assign(me(),data.player);
      sentPosition={...me()};
      return;
    }
    // Keep the current labels when an older Worker returns its previous wording.
    const message=({'还需要一些金币或材料。':'还需要一些兔兔币或材料。','加餐还没吃完，先去收获吧。':'收获加成次数较多，先收菜消耗一些再食用。'})[data.message]||data.message;
    if(tab==='kitchen'&&pending.get(data.id)?.action==='craft')kitchenState.notice=message;
    if(tab==='shift'&&pending.get(data.id)?.action.startsWith('shift-'))shiftNotice=message;
    if(placement?.pending===data.id)placement.pending=null;
    if(['enter','exit','stand'].includes(pending.get(data.id)?.action))bouquetToPlace=null;
    florist.finish(pending.get(data.id),message);
    chat.reject(pending.get(data.id),message);pending.delete(data.id);renderIdentity();if(data.code==='expired'){placement=null;clearCredential();pending.clear();userId=null;controller=false;socket?.close();}if(data.player&&me()){Object.assign(me(),data.player);walkPath=[];}tell(message,true);renderPanel(true);return;}
  if(data.type==='world'){
    if(data.world?.version!==2){tell('这份存档需要更新后的游戏版本。请刷新页面。',true);return;}
    gardenSnapshot(data.world,userId,now());
    for(const item of data.world.house.furniture){
      if(item.item===DISPLAY_BOUQUET && !item.flowerDesign && item.id.startsWith('posy-'))item.flowerDesign=bouquetType(item);
    }
    renderer.gatherEffects.observe(world,data.world,performance.now());renderer.farmEffects.observe(world,data.world,performance.now());
    renderer.fishingMotion.observe(world,data.world,performance.now());
    chat.observe(data.world,userId,now());
    const old=me(),next=data.world.players[userId];
    const reel=next?.lastReel;
    if(controller&&reel&&old?.fishing?.id===reel.castId){
      if(reel.fish){
        const fish=FISH[reel.fish],name=reel.rare?fish.rareName:fish.name;
        const first=!world.fishBook?.[reel.fish]?.[userId];
        fishBook.select(reel.fish,reel.rare);
        showFeedback(reel.rare?'稀有款 · '+name+'！回小屋可以放入水族箱。':first?'图鉴新记录 · '+name:'钓到了'+name+'！',false,!first&&!reel.rare);
      }else showFeedback(reel.timing==='early'?'收早了，鱼溜走了。':'收晚了，鱼溜走了。');
    }
    if(controller&&old&&next&&old.zone===next.zone&&distance(old,next)<.7&&clearMovement(villageCollision(data.world,next.zone,userId),next,old))Object.assign(next,{x:old.x,y:old.y,heading:old.heading});
    if(old&&next&&old.zone!==next.zone){selected=null;walkPath=[];placement=null;sentPosition=null;}
    const finished=world?.progress?.project&&!data.world.progress?.project&&(world.house.level<data.world.house.level||Object.keys(data.world.progress?.upgrades||{}).some(id=>upgrade(data.world,id)>upgrade(world,id))),rankBefore=world?farmRank(world):0,projectName=world?.progress?.project?PROJECTS[world.progress.project.id]?.name:'';
    world=data.world;
    if(userId&&world.bouquetInbox){
      const arriving=world.bouquetInbox.filter(gift=>gift.openedAt==null&&!announcedBouquets.has(gift.id));
      for(const gift of arriving)announcedBouquets.add(gift.id);
      if(arriving.length)showFeedback(arriving.length===1
        ?'收到 '+PEOPLE[arriving[0].actor]+' 送的'+bouquetName(bouquetType(arriving[0]))+'。打开「消息」查看。'
        :'收到 '+arriving.length+' 束花。打开「消息」查看。');
    }
    if(placement?.id&&!placement.pending){
      const saved=world.house.furniture.find(item=>item.id===placement.id);
      if(!sameFurniturePose(saved,placement.expected)){
        placement=null;
        tell('搭档刚调整过这件家具，请重新选择。',true);
      }
    }
    if(selected?.kind==='furniture'){
      const updated=world.house.furniture.find(item=>item.id===selected.item.id);
      if(updated)selected={...selected,item:updated};
    }
    $('village-coin-balance').textContent=String(world.coins);
    $('village-wood-balance').textContent=world.inventory.wood||0;
    $('village-stone-balance').textContent=world.inventory.stone||0;
    if(finished){showFeedback(projectName+'完成啦！');if(!sheet.hidden&&sheetTarget?.kind==='site')closeSheet(false);}else if(rankBefore&&farmRank(world)>rankBefore)showFeedback('家园升到 Lv'+farmRank(world)+'，奖励的兔兔币已到账。');if(selected?.kind==='site'&&world.house.level)selected=null;if(selected?.kind==='furniture'&&!world.house.furniture.some(item=>item.id===selected.item.id))selected=null;online=data.online||[];connected=true;retry=0;if(view3d&&me()?.zone!=='inside')stop3D();renderIdentity();renderPanel(true);if(goalAfterExit&&me()?.zone==='outside'){const intent=goalAfterExit;goalAfterExit=null;chooseGoal(intent);}
    if(bouquetToPlace&&old?.zone!=='inside'&&next?.zone==='inside'){
      const gift=world.bouquetInbox?.find(gift=>gift.id===bouquetToPlace);
      bouquetToPlace=null;
      if(gift)displayBouquet(gift);
    }
    return;
  }
  if(data.type==='positions'&&world){
    for(const[id,p]of Object.entries(data.players))if(id!==userId||!controller)world.players[id]=p;
    const player=me(),confirmed=data.players[userId];
    if(controller&&player&&confirmed){
      if(data.push?.actor===userId||data.push?.target===userId||player.zone!==confirmed.zone||villageCollision(world,player.zone,userId).blocked(player.x,player.y)){
        Object.assign(player,confirmed);
        sentPosition={...confirmed,pushing:sentPosition?.pushing};
        if(data.push?.target===userId&&walkPath.length&&selected)routeTo(selected);
      }else player.fishing=confirmed.fishing;
    }
    online=data.online||[];renderIdentity();
  }
}
async function connect(){
  clearTimeout(reconnectTimer);if(disposed||preview)return;
  if(socket){socket.onclose=null;socket.close();}
  connected=false;controller=false;restoring=Boolean(credential);renderIdentity();
  try{
    const result=await fetch(new URL('/rabbit-home/world?'+VILLAGE_QUERY,service),{cache:'no-store',signal:AbortSignal.timeout(10000)}),data=await result.json();if(!result.ok)throw new Error(data.error||'家园暂时离线。');accept(data);
    const url=new URL('/rabbit-home/socket?'+VILLAGE_QUERY,service);url.protocol='wss:';const protocols=['rabbit-home.v1'];
    if(credential){const r=await fetch(new URL('/rabbit-home/ticket',service),{method:'POST',headers:{Authorization:'Bearer '+credential.session},signal:AbortSignal.timeout(12000)});const t=await r.json();if(!r.ok){if([401,403].includes(r.status)){clearCredential();userId=null;}throw new Error(t.error||'请重新登录。');}if(t.session){credential={session:t.session,user_id:t.user_id,expires_at:t.expires_at};rememberSession(credential);}protocols.push('ticket.'+t.ticket);}
    socket=new WebSocket(url,protocols);
    socket.onopen=()=>{connected=true;renderIdentity();};
    socket.onmessage=e=>{if(e.data==='pong')return;try{const d=JSON.parse(e.data);accept(d);if(d.type==='identity'&&d.controller)for(const command of pending.values())socket.send(JSON.stringify(command));}catch{tell('暂时无法读取家园更新，请重新连接。',true);}};
    socket.onclose=()=>{connected=false;restoring=false;controller=false;keys=Object.create(null);walkPath=[];renderIdentity();tell('连接断开了，操作已暂停。正在重新连接，保存的进度还在。',true);reconnectTimer=setTimeout(connect,Math.min(15000,1000*2**Math.min(retry++,4)));};
    socket.onerror=()=>socket.close();
  }catch(error){connected=false;restoring=false;renderIdentity();tell(error.message+' 会自动重试。',true);reconnectTimer=setTimeout(connect,Math.min(15000,2000*2**Math.min(retry++,3)));renderPanel(true);}
}
function command(action,detail={}){
  if(!canPlay()){tell('登录后才能操作。访客可以继续观看。',true);return;}
  const input={action,...detail,id:crypto.randomUUID()};
  if([...pending.values()].some(old=>old.action===action&&Object.entries(detail).every(([key,value])=>old[key]===value)))return;
  if(!['meme','mood','chat'].includes(action)){interactionQueue.cancel();walkPath=[];keys=Object.create(null);}
  if (world.localGarden) {
    try {
      const saved = windowAction(world,userId,input,now());
      if (saved) {
        showFeedback(saved);
        tell('已保存在这台设备的花篮里。');
        renderPanel(true);
        renderContext();
        return input.id;
      }
    } catch (error) {
      tell(error.name==='Error'?error.message:'本机存储暂时不可用，花圃还没有改动。',true);
      return;
    }
    if (!world.flowerGarden && action==='place-bouquet') {
      const gift=world.bouquetInbox?.find(g=>g.id===detail.gift);
      if (gift && bouquetType(gift)!=='bouquet') input.id='posy-'+bouquetType(gift)+'-'+input.id;
    }
  }
  pending.set(input.id,input);
  if(preview){renderIdentity();queueMicrotask(()=>previewAdapter.send(input));return input.id;}renderIdentity();socket.send(JSON.stringify(input));tell('正在保存…');
  setTimeout(()=>{if(pending.has(input.id)&&connected){tell('保存确认还在路上，正在重新核对…');connect();}},8000);
  return input.id;
}
function button(text,fn,disabled=false){const b=node('button',text);b.type='button';b.disabled=disabled;b.addEventListener('click',fn);return b;}
function action(text,kind,details={},enabled=true){return button(text,()=>command(kind,details),!canPlay()||!enabled);}
function row(title,description,control){const r=node('div',null,'village-item'),label=node('span',title);if(description)label.append(node('small',description));r.append(label);if(control)r.append(control);return r;}
function focusGame(){(view3d?view3d.renderer.domElement:canvas).focus({preventScroll:true});}
function stopMotion(){interactionQueue.cancel();keys=Object.create(null);walkPath=[];view3d?.lookControls.reset();document.exitPointerLock?.();}
function labelButton(button,text,kind){const key=text+kind;if(button.dataset.label===key)return;button.dataset.label=key;button.replaceChildren(...(kind?[icon(kind)]:[]),node('span',text));button.setAttribute('aria-label',text);button.title=text;}
const chat=createChat({send:text=>command('chat',{text}),stop:stopMotion});
const memePanel=$('village-memes'),memeToggle=$('village-meme-toggle');
let memeCategory='love',memeSignature='';
labelButton(memeToggle,'兔兔表情','bunny');
function memeImage(id,size){const img=node('img');img.src=new URL('../bunny-emojis/'+id+'.svg',import.meta.url).href;img.alt=MEMES[id].label;img.width=img.height=size;return img;}
function toggleMemes(open){memePanel.hidden=!open;memeToggle.setAttribute('aria-expanded',String(open));if(open){stopMotion();renderMemes();$('village-meme-close').focus({preventScroll:true});}else if(!memeToggle.disabled)memeToggle.focus({preventScroll:true});}
memeToggle.addEventListener('click',()=>toggleMemes(memePanel.hidden));$('village-meme-close').addEventListener('click',()=>toggleMemes(false));
memePanel.addEventListener('keydown',event=>{event.stopPropagation();if(event.key==='Escape'){event.preventDefault();toggleMemes(false);}});
function renderMemes(){
  if(!world)return;
  const signature=memeCategory+':'+canPlay()+':'+connected+':'+userId;if(signature===memeSignature)return;memeSignature=signature;
  $('village-meme-hint').textContent=canPlay()?'点一只兔兔，送到我们的消息里。':'登录后可以送一只兔兔。';
  const categories=$('village-meme-categories');categories.replaceChildren();for(const[id,label]of Object.entries(MEME_CATEGORIES)){const b=button(label,()=>{memeCategory=id;renderMemes();categories.querySelector('[aria-pressed=true]').focus({preventScroll:true});});b.setAttribute('aria-pressed',String(id===memeCategory));categories.append(b);}
  const picker=$('village-meme-picker');picker.replaceChildren();for(const[id,meme]of Object.entries(MEMES)){if(meme.category!==memeCategory)continue;const b=button('',()=>{command('meme',{meme:id});toggleMemes(false);},!canPlay());b.setAttribute('aria-label','发送'+meme.label+'兔兔');b.append(memeImage(id,52),node('span',meme.label));picker.append(b);}
}
function targets(){return worldTargets(world,userId);}
function currentTarget(){return nearbyTarget(world,userId,selected,now());}
function reach(target,range=2.2){return Boolean(me()&&distance(me(),target)<=range);}
function routeTo(target){
  if(!canPlay())return;
  const player=me();
  const range=target.kind?Math.min(1.6,interactionRange(target.kind)-.2):0;
  const path=walkingPath(villageCollision(world,player.zone,userId),player,target,range);
  walkPath=path||[];
  if(!path){interactionQueue.cancel();tell('这条路暂时走不过去。试试用方向键绕一下。',true);return;}
  // Keep a fixed position for the planned destination even as the rabbit moves.
  selected={...target};
  renderPanel(true);canvas.focus({preventScroll:true});
}
function interactWith(target){
  if(!canPlay()||!target?.kind||pending.size)return;
  if(target.kind!=='house')bouquetToPlace=null;
  selected={...target};
  if(me()?.zone==='lakeside'||distance(me(),target)<=interactionRange(target.kind)){use(target);return;}
  interactionQueue.request(target,me().zone,world);routeTo(target);
}
function backgroundInert(active){
  for(const element of stage.querySelectorAll('.village-hud,.village-chat,.village-chat-toggle,.village-touch,.village-prompt,.village-placement,.village-rotation-handle,canvas,#village-three'))element.inert=active;
  const outside=active||stage.classList.contains('village-focus');
  for(const element of document.body.children)if(!element.contains(stage))element.inert=outside;
  for(const element of page.children)if(!element.contains(stage))element.inert=outside;
}
function openSheet(view,target=currentTarget()){
  if(!userId&&view!=='help'&&view!=='flower-guide')return;
  if(placement?.pending)return;
  bouquetToPlace=null;
  placement=null;
  if(view==='home'&&target?.kind==='furniture'){
    homeSection='placed';homeState.selected.placed=target.item.id;
  }
  sheetReturnFocus=document.activeElement;tab=view;sheetTarget=target;stopMotion();if(!memePanel.hidden)toggleMemes(false);chat.close();
  sheet.hidden=false;$('village-sheet-backdrop').hidden=false;backgroundInert(true);renderPanel(true);$('village-sheet-close').focus({preventScroll:true});
}
function closeSheet(restore=true){
  $('village-controls').hidden=Boolean(currentTarget())||Boolean(placement)||arranging3D()||!sheet.hidden||Boolean(canPlay()&&((world.messages?.length||0)+(world.memes?.length||0)));
  if(sheet.hidden)return;sheet.hidden=true;$('village-sheet-backdrop').hidden=true;sheetTarget=null;panelSignature='';backgroundInert(false);
  if(tab==='shift'&&canPlay()&&world?.kitchenShift?.cooks[userId])command('shift-leave');
  if(tab==='kitchen'||tab==='shift')kitchenState.notice='';
  if(restore){if(sheetReturnFocus?.isConnected&&!sheetReturnFocus.disabled&&sheetReturnFocus.getClientRects().length)sheetReturnFocus.focus({preventScroll:true});else focusGame();}
}
$('village-bouquet-inbox').addEventListener('click',()=>{
  if(!userId||!world?.bouquetInbox)return;
  openSheet('bouquet-inbox',null);
  if(!sheet.hidden)sheetReturnFocus=$('village-chat-toggle');
});
$('village-sheet-close').addEventListener('click',()=>closeSheet());$('village-sheet-backdrop').addEventListener('click',()=>closeSheet());
sheet.addEventListener('keydown',event=>{event.stopPropagation();if(event.key==='Escape'&&!event.isComposing){event.preventDefault();closeSheet();}if(event.key==='Tab'){const controls=[...sheet.querySelectorAll('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),a[href]')].filter(e=>e.tabIndex>=0&&e.getClientRects().length);const first=controls[0],last=controls.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}}});
for(const [id,text,kind] of [['village-bag','背包','bag'],['village-home-tool','布置小屋','chair'],['village-help-tool','家园小手册','help'],['village-fullscreen','全屏','full'],['village-view','3D 第一视角','house']])labelButton($(id),text,kind);
labelButton(hammerButton,'挥木锤','hammer');
hammerButton.title='挥木锤（F）';
hammerButton.addEventListener('click',()=>{useHammer();focusGame();});
$('village-bag').addEventListener('click',()=>openSheet('bag'));$('village-home-tool').addEventListener('click',()=>openSheet('home'));$('village-help-tool').addEventListener('click',()=>openSheet('help'));
const shiftBusy=()=>[...pending.values()].some(input=>input.action.startsWith('shift-'));
function chooseShift(recipe){
  tab='shift';shiftNotice='';
  command('shift-join',{recipe});
  renderPanel(true);
}
function shiftMove(x,y){
  const shift=world?.kitchenShift,cook=shift?.cooks[userId];
  if(!canPlay()||!shiftRunning(shift,now())||!cook||now()<cook.arriveAt||shiftBusy())return;
  if(x===cook.x&&y===cook.y)return;
  command('shift-step',{shiftId:shift.id,x,y});
}
function shiftUse(kind){
  if(!kind||!canPlay()||shiftBusy()||!shiftRunning(world?.kitchenShift,now()))return;
  command('shift-use',{shiftId:world.kitchenShift.id,kind});
}
sheet.addEventListener('keydown',event=>{
  if(tab!=='shift'||event.defaultPrevented||event.ctrlKey||event.metaKey||event.altKey)return;
  if(event.key.toLowerCase()==='e'){
    event.preventDefault();shiftUse(shiftAction(world.kitchenShift,userId,now()).kind);return;
  }
  const direction={arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0],arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1]}[event.key.toLowerCase()];
  const cook=world?.kitchenShift?.cooks[userId];
  if(!direction||!cook)return;
  event.preventDefault();
  shiftMove(Math.max(0,Math.min(KITCHEN_GRID.columns-1,cook.x+direction[0])),Math.max(0,Math.min(KITCHEN_GRID.rows-1,cook.y+direction[1])));
});
function atFlowerBench(){
  return me()?.zone==='flower-house'&&reach(FLOWER_BENCH,interactionRange('flower-bench'));
}
function openFlowerSeedShop(){
  if(!world?.flowerSeedShop||!canPlay()||!atFlowerBench())return;
  tab='flower-seed-shop';
  renderPanel(true);
  $('village-sheet-close').focus({preventScroll:true});
}
function renderPanel(force=false){
  renderContext();if(!world)return;
  const player=me(),target=sheetTarget||currentTarget();
  $('village-tour').hidden=Boolean(userId)||!world.house.level;
  labelButton($('village-tour'),tour.active?'回到院子':'参观小屋',tour.active?'exit':'house');
  $('village-view').hidden=viewPlayer()?.zone!=='inside'||(!controller&&!tour.active);$('village-home-tool').hidden=player?.zone!=='inside'||!controller;
  $('village-scene-caption').hidden=player?.zone!=='lakeside';$('village-scene-caption').textContent=(MOODS[world.mood]||'')+'，和你坐一会儿。';
  if(!view3d)$('village-controls').textContent=tour.active?(tour.player.zone==='inside'?'只读参观 · WASD / 方向键或摇杆移动视角 · 可切换 3D':tour.player.zone==='flower-house'?'只读参观 · 点工作台或花圃查看花房图鉴':'只读参观 · WASD / 方向键或摇杆移动视角'):!canPlay()?'拖动地图观看 · Ella 和 Blair 登录后可以一起玩':placement?'点击地板摆放 · R 旋转 · Esc 取消':'点击带轮廓的物品互动 · WASD / 方向键移动 · Enter 聊天';
  $('village-controls').hidden=Boolean(currentTarget())||Boolean(placement)||arranging3D()||!sheet.hidden||Boolean(canPlay()&&((world.messages?.length||0)+(world.memes?.length||0)));
  if(sheet.hidden)return;
  if(!userId&&['bouquet-workshop','bouquet-inbox','flower-seed-shop'].includes(tab)){
    closeSheet(false);panel.replaceChildren();return;
  }
  if(tab==='bouquet-workshop'){
    sheet.dataset.layout='standard';
    $('village-sheet-title').textContent='花艺工作台';
    if(florist.element.parentElement!==panel)panel.replaceChildren(florist.element);
    const partner=Object.keys(PEOPLE).find(id=>id!==userId);
    const ready=canPlay()&&atFlowerBench();
    const busy=[...pending.values()].some(input=>input.action==='make-bouquet'||input.action==='send-bouquet');
    florist.render(world,PEOPLE[partner],ready,busy);
    return;
  }
  const fishView=tab==='fishbook'||tab==='aquarium';
  sheet.dataset.layout=fishView?'fish':tab==='shift'?'shift':['bag','workbench','shop','flower-seed-shop','kitchen'].includes(tab)||tab==='home'&&player?.zone==='inside'?'collection':'standard';
  const plot=target?.kind==='plot'?world.plots[target.plot]:null,remaining=plot?.wateredAt?Math.max(0,Math.ceil((plot.wateredAt+cropDuration(plot)-now())/1000)):null;
  const timer=panel.querySelector('[data-grow-timer]');if(timer&&remaining)timer.textContent='还需 '+Math.floor(remaining/60)+' 分 '+remaining%60+' 秒，离开也会继续长大。';
  const shiftTime=tab==='shift'&&shiftRunning(world.kitchenShift,now())?[Math.ceil((world.kitchenShift.endsAt-now())/1000),shiftAction(world.kitchenShift,userId,now()).label]:null;
  const signature=JSON.stringify([tab,world.revision,canPlay(),player?.zone,target?.kind,target?.plot,target?.node,target?.site,target?.bed,remaining===0,reach(target||{x:0,y:0},interactionRange(target?.kind)),shiftTime]);
  if(!force&&signature===panelSignature)return;panelSignature=signature;
  const active=panel.contains(document.activeElement)?document.activeElement:null,focusEntry=active?.closest('.homestead-entry'),focusRow=active?.closest('.village-item'),focused=active?{key:active.dataset.focusKey,text:active.textContent,group:focusEntry?.querySelector('h3')?.textContent||focusRow?.querySelector('span')?.textContent,type:focusEntry?'entry':focusRow?'row':null}:null,fragment=document.createDocumentFragment(),append=(...items)=>fragment.append(...items),actions=(...items)=>{const wrap=node('div',null,'village-actions');wrap.append(...items);return wrap;};
  const scrolls=[...panel.querySelectorAll('[data-scroll-key]')].map(n=>({key:n.dataset.scrollKey,top:n.scrollTop}));
  const travel=(label,intent)=>button(label,()=>{closeSheet(false);chooseGoal(intent);},!canPlay());
  const homesteadOptions={world,canPlay:canPlay(),reach:(target,radius)=>player?.zone==='outside'&&reach(target,radius),send:command,travel:intent=>{closeSheet(false);chooseGoal(intent);}};
  const changeView=view=>{tab=view;renderPanel(true);};
  if(tab==='flower-guide'){
    append(node('h2','花房图鉴'),node('h3','花期 · 浇水后开始计时'));
    const blooms=node('div',null,'garden-guide-blooms');
    for(const [id,def] of Object.entries(FLOWER_CROPS)){
      const entry=node('div');
      entry.append(resourceIcon('flower:'+id),node('strong',def.name),node('small',growText(def)));
      blooms.append(entry);
    }
    append(blooms,node('p','种子铺的「种子」可以买到全部花种。「鲜花」能直接买花，「卖出」可出售采下的花。'),node('h3','花束 · 每种花各 1 朵'));
    for(const [id,cost] of Object.entries(BOUQUETS)){
      const line=node('div',null,'garden-guide-pair');
      const label=node('span',bouquetName(id));
      label.append(node('small',Object.keys(cost).map(k=>SPACE_ITEMS[k].name).join(' ＋ ')));
      line.append(resourceIcon('flower:'+id),label);
      append(line);
    }
  }else if(tab==='bouquet-inbox'){
    const waiting=new Set([...pending.values()].filter(input=>input.action==='receive-bouquet').map(input=>input.gift));
    append(node('h2','花束信箱'),bouquetInbox(world.bouquetInbox||[],PEOPLE,
      gift=>bouquetCommand('receive-bouquet',{gift}),waiting,canPlay(),world.bouquetDisplays?displayBouquet:null));
  }else if(fishView){
    if(!world.fishBook)append(node('h2','鱼类图鉴'),node('p','Ella 和 Blair 登录后可以查看双人图鉴。'));
    else append(fishBook.panel({...homesteadOptions,tank:tab==='aquarium',inside:player?.zone==='inside',reduced:renderer.reduced,
      busy:[...pending.values()].some(c=>['stock-fish','retrieve-fish'].includes(c.action)),refresh:()=>renderPanel(true),change:changeView}));
  }else if(tab==='workbench'){append(workbenchPanel({...homesteadOptions,state:workbenchState,refresh:()=>renderPanel(true),section:workbenchSection,change:value=>{workbenchSection=value;renderPanel(true);}}));
  }else if(tab==='kitchen'){
    append(kitchenPanel({world,state:kitchenState,canCook:canPlay()&&atKitchen(world,userId),
      activeShift:shiftRunning(world.kitchenShift,now()),openShift:chooseShift,
      busy:[...pending.values()].some(input=>input.action==='craft'),send:command,refresh:()=>renderPanel(true)}));
  }else if(tab==='shift'){
    append(shiftPanel({world,actor:userId,now:now(),enabled:canPlay()&&atKitchen(world,userId),busy:shiftBusy(),
      move:shiftMove,use:shiftUse,start:chooseShift,notice:shiftNotice,back:()=>{
        if(world.kitchenShift?.cooks[userId])command('shift-leave');
        changeView('kitchen');
      }}));
  }else if(tab==='help'){
    append(node('h2','家园小手册'),growthPanel(world),node('p','菜园旁的工具台可以合建、制作和查看作物图鉴；种子铺会不断收到新订单。小萝卜半分钟长成，草莓可以连采三轮。堆肥让一轮作物长得更快、多收一份；走近屋里的炉灶就能做便当，也可以和搭档一起接单出餐。食用料理可获得收获加成，每次收菜多得 1 份，剩余次数由两个人共享，收菜时消耗，不按时间减少。'),node('p','靠近可互动的物品或建筑时，轮廓会亮起，直接点物品即可操作。点较远的建筑会走近后打开。长按或右键点物品可查看详情。木头和石头补充期间不会高亮。'),node('p','湖边抛竿后，等红白鱼漂进入亮框，点「收竿」。鱼漂会往返一次，每竿只能按一次。背包里的鱼类图鉴会分别记录两个人的渔获。每种鱼都有稀有款，进小屋后可以放入水族箱，每种展示一条。食用星鳞玉米浓汤可提高接下来 6 次成功钓获的稀有款概率，两人共享次数，空竿不消耗。'),node('p','播种后浇一次水，离开也会继续长大。鱼和蔬菜可以在种子铺换兔兔币。背包随时可以打开。小屋里轻点家具就能调整位置和朝向，用箭头微调、旋转后确认摆放，切到 3D 后点「调整家具」也能直接拖动家具，左右拖动家具旁的圆柄即可旋转；点「调整视角」可拖动查看四周。'),node('p','点带轮廓的物品互动，B 打开背包、Enter 开始聊天。输入消息时，小兔会停下；Escape 回到游戏。'),node('p','相碰时按住方向键可以推对方。在 2D 画面里走近对方，按 F 或点「挥木锤」。被锤成兔饼后，小兔会自己弹回原样。'),node('p','只有 Ella 和 Blair 可以操作家园、发送消息。文字消息只对你们两人可见，最近 40 条会保留。共享进度保存在家园，重新打开会自动恢复登录。'));
    if(world.house.level&&world.villageSpaces){
      append(node('p','院子里那间玻璃尖顶的小屋就是花艺小屋。点石子路两边的泥地播种、浇水和采花，路尽头的木桌可以扎花束。花种可以在花艺工作台或种子铺购买。四季果园在菜地南侧。'));
      append(node('p','花房有 12 块地，能种 7 种花。种子铺的「鲜花」可以直接买花，「卖出」能出售采下的花。工作台有 5 款花束配方。'));
      if(world.localGarden)append(node('p',(world.flowerGarden
        ? '原有 8 块地由两人共享。靠窗 4 块用于种粉蝶花。'
        : '左右两边各自中间一列的 4 块地由两人共享。靠窗和石子路旁的 8 块可以种粉蝶花、玫瑰、向日葵、蓝绣球和薰衣草。')
        +'本机花圃、花篮和花券只保存在当前浏览器，清除网站数据后会重置。首次获赠 20 张花券，卖出本机鲜花可以换花券。'));
      if(world.bouquetInbox)append(node('p','扎好花束后，可以在花艺工作台写一句留言送给对方。收到的花束会留在「消息」里的花束信箱。收下后可以摆在主屋。'));
      append(actions(button('查看花房图鉴',()=>{changeView('flower-guide');sheet.scrollTop=0;})));
      if(canPlay())append(actions(travel('去花艺小屋','flower-house'),travel('去四季果园','orchard')));
      else if(!userId)append(actions(
        button('参观花艺小屋',()=>{closeSheet(false);startTour('flower-house');}),
        button('参观四季果园',()=>{closeSheet(false);startTour('orchard');})
      ));
    }
  }else if(tab==='flower-seeds'&&target?.kind==='flower-bed'){
    const close=player?.zone==='flower-house'&&reach(target,interactionRange('flower-bed'));
    const empty=!world.flowerBeds?.[target.bed]?.crop;
    append(node('h2',target.title));
    if(!empty)append(node('p','这里已经种下花了，走近看看它长成什么样。'));
    else {
      const local=personalBed(world,target.bed);
      const choices=bedCrops(world,target.bed);
      const stock=local?world.localGarden.inventory:world.inventory;
      const seedCount=id=>stock['seed:'+id]||0;
      append(node('p',local?'本机花圃只保存在当前浏览器。播种后再点一次花圃浇水。'
        :world.localGarden?(world.flowerGarden?'这是共享花圃，粉蝶花请种在靠窗的本机花圃。':'这是共享花圃。粉蝶花等新花种可以种在靠窗或石子路旁的本机花圃。')
        :'选一颗花种。播种后再点一次花圃浇水，开花后就能采摘。'));
      const seedGrid=node('div',null,'garden-seeds');
      for(const [id,flower] of Object.entries(choices)){
        const plant=button('',()=>{
          if(command('plant-flower',{bed:target.bed,crop:id})){closeSheet(false);focusGame();}
        },!canPlay()||!close||!seedCount(id)||(local&&world.localGarden.unavailable));
        plant.dataset.focusKey='flower-seed:'+id;
        plant.append(resourceIcon('seed:'+id),node('strong',flower.name),node('small',growText(flower)+' · 余 '+seedCount(id)));
        seedGrid.append(plant);
      }
      append(seedGrid);
      if(Object.keys(choices).some(id=>!seedCount(id)))append(button(world.flowerSeedShop?'去花艺工作台':'去种子铺',()=>{
        closeSheet(false);
        if(world.flowerSeedShop)interactWith(targets().find(t=>t.kind==='flower-bench'));
        else {shopSection='seeds';chooseGoal('shop');}
      },!canPlay()));
    }
  }else if(tab==='bag'){
    append(bagPanel({...homesteadOptions,fishGuide:world.fishBook?(id,rare,tank)=>{if(id)fishBook.select(id,rare);changeView(tank?'aquarium':'fishbook');}:null,state:bagState,refresh:()=>renderPanel(true),section:bagSection,change:value=>{bagSection=value;renderPanel(true);},furniture:FURNITURE,preferredSeed:selectedSeed,
      chooseSeed:id=>{selectedSeed=id;try{localStorage.setItem('ours-village-preferred-seed',id);}catch{}renderPanel(true);},inside:player?.zone==='inside',
      place:id=>startPlacement(id),help:()=>{tab='help';renderPanel(true);}}));
  }else if(tab==='flower-seed-shop'){
    append(shopPanel({...homesteadOptions,flowerShop:true,section:'seeds',state:flowerShopState,
      reach:atFlowerBench,send:bouquetCommand,refresh:()=>renderPanel(true),
      busy:[...pending.values()].some(input=>input.action==='buy'),
      back:()=>{changeView('bouquet-workshop');florist.element.querySelector('[data-focus-key="flower-shop:open"]').focus({preventScroll:true});}}));
  }else if(tab==='shop'){
    append(shopPanel({...homesteadOptions,state:shopState,busy:[...pending.values()].some(i=>['buy','sell','send-bouquet'].includes(i.action)),refresh:()=>renderPanel(true),section:shopSection,change:value=>{shopSection=value;renderPanel(true);},furniture:FURNITURE}));
  }else if(tab==='home'){
    if(player?.zone!=='inside')append(node('h2','我们的小屋'));
    if(player?.zone==='inside'){
      append(arrangementList({
        world,state:homeState,section:homeSection,
        change:value=>{homeSection=value;renderPanel(true);},
        refresh:()=>renderPanel(true),
        enabled:canPlay()&&![...pending.values()].some(input=>['place','rearrange','pack'].includes(input.action)),
        adjust:item=>startPlacement(item.item,item),
        pack:item=>command('pack',{furniture:item.id}),
        place:id=>startPlacement(id),
        footer:actions(button('水族箱',()=>changeView('aquarium')),button('鱼类图鉴',()=>changeView('fishbook')),action('出门走走','exit'))
      }));
    }else if(world.house.level===1){append(constructionPanel({...homesteadOptions,projectId:'cottage'}));}
    else append(node('p',world.house.level?'小屋已经扩建，进去布置一下吧。':'在村里选一片空地，走近就能搭建小屋。'));
  }else if(player?.zone==='lakeside'){
    append(node('h2','换一片风景'),node('p','两个位置，另一边留给你。'));for(const[id,name]of Object.entries(MOODS)){const b=action(name,'mood',{mood:id});b.setAttribute('aria-pressed',String(world.mood===id));append(b);}
  }else if(target?.kind==='plot'){
    append(node('h2',target.title));const close=player?.zone==='outside'&&reach(target,2.2);
    if(!plot.crop){append(node('p','挑一颗种子，种好后记得浇水。'));for(const[id,c]of Object.entries(CROPS))append(row(c.name+'种子 × '+(world.inventory['seed:'+id]||0),growText(c)+(farmRank(world)<c.rank?' · 家园 Lv'+c.rank+' 解锁':''),button('种'+c.name,()=>chooseSeed(id,target.plot),!canPlay()||!close||farmRank(world)<c.rank||!(world.inventory['seed:'+id]>0))));if(!Object.keys(CROPS).some(id=>world.inventory['seed:'+id]>0))append(travel('去买种子','shop'));}
    else if(!plot.wateredAt)append(node('p','刚种下，浇一次水就好。'),actions(action('浇水','water',{plot:target.plot},close)));
    else{const text=node('p',remaining?'还在慢慢长大。':'长好了，可以收获啦。');text.dataset.growTimer='true';append(text,actions(action('收获','harvest',{plot:target.plot},close&&!remaining)));if(remaining&&!plot.fertilized)append(action('施肥 · 堆肥 1','fertilize',{plot:target.plot},close&&(world.inventory['supply:compost']||0)>0));}
  }else if(target?.kind==='site'){
    append(node('h2',target.title),constructionPanel({...homesteadOptions,projectId:'house',site:target.site}));
    append(actions(travel('找木头','wood'),travel('找石头','stone'),travel('去钓鱼','fish')));
  }else append(node('h2',target?.title||'在村里走走'),node('p','走近物品，就能看到对应的互动图标。'));
  const heading=fragment.querySelector('h2');$('village-sheet-title').textContent=heading?.textContent||'我们的家园';heading?.remove();panel.replaceChildren(fragment);
  for(const saved of scrolls){const area=[...panel.querySelectorAll('[data-scroll-key]')].find(n=>n.dataset.scrollKey===saved.key);if(area)area.scrollTop=saved.top;}
  if(focused?.key){const control=[...panel.querySelectorAll('[data-focus-key]')].find(n=>n.dataset.focusKey===focused.key&&!n.disabled)||panel.querySelector('.pocket-tile[aria-pressed=true]');(control||$('village-sheet-close')).focus({preventScroll:true});if(control?.dataset.itemKey){const area=control.closest('.pocket-grid-scroll'),box=control.getBoundingClientRect(),bounds=area?.getBoundingClientRect();if(bounds){if(box.top<bounds.top+4)area.scrollTop-=bounds.top+4-box.top;else if(box.bottom>bounds.bottom-4)area.scrollTop+=box.bottom-bounds.bottom+4;}}}
  else if(focused){const group=focused.type==='entry'?[...panel.querySelectorAll('.homestead-entry')].find(n=>n.querySelector('h3')?.textContent===focused.group):focused.type==='row'?[...panel.querySelectorAll('.village-item')].find(n=>n.querySelector('span')?.textContent===focused.group):panel;const control=[...(group?.querySelectorAll('button')||[])].find(b=>b.textContent===focused.text&&!b.disabled);(control||$('village-sheet-close')).focus({preventScroll:true});}
}
function rotationHandleBounds(){
  const box=$('village-three').getBoundingClientRect();
  const hud=stage.querySelector('.village-hud').getBoundingClientRect();
  const toolbar=$('village-placement').getBoundingClientRect();
  return {top:Math.max(48,hud.bottom-box.top+48),bottom:toolbar.top-box.top-48};
}
function stop3D(message){view3d?.dispose();view3d=null;renderPlacement();$('village-three').hidden=true;canvas.hidden=false;labelButton($('village-view'),'3D 第一视角','house');$('village-controls').textContent=tour.active?(tour.player.zone==='inside'?'只读参观 · WASD / 方向键或摇杆移动视角 · 可切换 3D':tour.player.zone==='flower-house'?'只读参观 · 点工作台或花圃查看花房图鉴':'只读参观 · WASD / 方向键或摇杆移动视角'):'点击带轮廓的物品互动。访客可以拖动地图观看。';if(message)tell(message,true);}
$('village-tour').addEventListener('click',()=>{
  if(userId||!world)return;
  if(tour.active){leaveTour();return;}
  startTour();
});
let tourCamera;
function startTour(zone){
  const camera=tour.active?tourCamera:{...renderer.camera};
  if(userId||!tour.enter(world,zone))return;
  tourCamera=camera;
  stopMotion();selected=null;chat.close();closeSheet(false);
  const room=villageSpace(zone);
  tell(room?'欢迎参观'+room.name+'。访客可以自由走动。':'欢迎参观小屋。可以切换 2D 和 3D，家具和设施仅供观赏。');
  renderIdentity();renderPanel(true);focusGame();
}
function leaveTour(){
  tour.leave();stopMotion();stop3D();selected=null;
  if(tourCamera){renderer.camera=tourCamera;tourCamera=null;}
  renderIdentity();renderPanel(true);
  tell('已回到院子，可以继续拖动地图观看。');focusGame();
}
$('village-view').addEventListener('click',async()=>{if(view3d){stop3D();return;}if(modeLoading||placement||viewPlayer()?.zone!=='inside')return;const actor=viewActor();modeLoading=true;$('village-view').disabled=true;$('village-view').setAttribute('aria-busy','true');try{const [{InteriorView},{InteriorArrangement}]=await Promise.all([import('./interior-forest-v5.mjs?v=rain-garden-1'),import('./interior-arrangement.mjs?v=bouquet-display-1')]);if(viewPlayer()?.zone!=='inside'||viewActor()!==actor)return;view3d=new InteriorView($('village-three'),stop3D);view3d.yaw=viewPlayer().heading;if(canPlay())view3d.arrangement=new InteriorArrangement(view3d,{world:()=>world,draft:()=>placement,handle:$('village-rotation-handle'),handleBounds:rotationHandleBounds,canEdit:()=>canPlay()&&sheet.hidden,select:saved=>startPlacement(saved.item,saved,false),changed:renderPlacement});canvas.hidden=true;$('village-three').hidden=false;labelButton($('village-view'),'返回 2D','house');$('village-controls').textContent='WASD 移动；触控板按住拖动或点击后移动指针看四周；Esc 释放指针。手机拖动画面看四周。';view3d.renderer.domElement.focus({preventScroll:true});}catch{stop3D('这台设备暂时不能打开 3D，仍可继续玩 2D。');}finally{modeLoading=false;$('village-view').disabled=false;$('village-view').removeAttribute('aria-busy');renderContext();}});
const stage=page.querySelector('.village-stage');
let focusReturn;
function focusMode(active){
  if(active)focusReturn=document.activeElement;
  stage.classList.toggle('village-focus',active);
  document.body.classList.toggle('village-focused',active);
  for(const child of document.body.children)if(!child.contains(stage))child.inert=active;
  for(const child of page.children)if(!child.contains(stage))child.inert=active;
  labelButton($('village-fullscreen'),active?'退出全屏':'全屏','full');
  $('village-fullscreen').focus({preventScroll:true});
  if(!active)focusReturn?.focus({preventScroll:true});
}
$('village-fullscreen').addEventListener('click',async()=>{
  if(stage.classList.contains('village-focus')){focusMode(false);return;}
  if(document.fullscreenElement){await document.exitFullscreen();return;}
  if(preview&&new URLSearchParams(location.search).get('focus')==='page'){focusMode(true);return;}
  try{if(!stage.requestFullscreen)throw new Error();await stage.requestFullscreen();}catch{focusMode(true);}
});
document.addEventListener('fullscreenchange',()=>{labelButton($('village-fullscreen'),document.fullscreenElement?'退出全屏':'全屏','full');});
window.addEventListener('keydown',event=>{if(event.key==='Escape'&&stage.classList.contains('village-focus')){event.preventDefault();focusMode(false);}});
function previewIdentity(user){const query=new URLSearchParams(location.search);query.set('user',user);location.search=query.toString();}
$('village-takeover').addEventListener('click',()=>socket?.send(JSON.stringify({action:'takeover'})));
$('village-signout').addEventListener('click',()=>{if(preview){previewIdentity('visitor');return;}placement=null;chat.clearDraft();clearCredential();pending.clear();userId=null;controller=false;stop3D();connect();});
$('village-signin').addEventListener('click',()=>{if(preview){previewIdentity('ella');return;}
  const url=new URL('/auth',service);url.search=new URLSearchParams({provider:'github',site_id:location.hostname,purpose:'rabbit-home',remember:'1'});
  const popup=window.open(url,'ours-rabbit-home-signin','popup,width=640,height=740');if(!popup){tell('请允许登录弹窗，再试一次。',true);return;}
  $('village-signin').disabled=true;let timer;
  const finish=()=>{clearInterval(timer);window.removeEventListener('message',receive);$('village-signin').disabled=false;};
  const receive=e=>{if(e.origin!==service.origin||e.source!==popup||typeof e.data!=='string')return;if(e.data==='authorizing:github'){popup.postMessage('authorizing:github',service.origin);return;}const success='authorization:github:success:',failure='authorization:github:error:';if(!e.data.startsWith(success)&&!e.data.startsWith(failure))return;try{const d=JSON.parse(e.data.slice(e.data.startsWith(success)?success.length:failure.length));if(!e.data.startsWith(success)||!d.session?.startsWith('rh1.')||!PEOPLE[d.user_id]||d.expires_at<=Date.now())throw new Error(d.message||'没有完成登录，请再试一次。');credential={session:d.session,user_id:d.user_id,expires_at:d.expires_at};if(!rememberSession(credential))tell('本次登录有效，但浏览器阻止了自动记住登录。');connect();}catch(error){tell(error.message,true);}finish();};
  window.addEventListener('message',receive);const start=Date.now();timer=setInterval(()=>{if(popup.closed||Date.now()-start>300000){finish();tell('登录窗口已关闭，可以再试一次。');}},1000);
});
const prompt=$('village-prompt'),meter=$('village-fishing-meter'),useButton=$('village-use');
let displayedReel=null;
function drawFishingMeter(cast,time){
  const aim=fishingAim(cast,time);
  if(meter.dataset.cast!==cast.id){
    meter.dataset.cast=cast.id;
    meter.style.setProperty('--zone-start',aim.left*100+'%');
    meter.style.setProperty('--zone-width',aim.width*100+'%');
  }
  meter.style.setProperty('--pointer',aim.position*100+'%');
  if(fishingPhase!=='bite'||useButton.disabled)return;
  displayedReel={castId:cast.id,time};
  if(prompt.dataset.hit===String(aim.hit)&&meter.dataset.returning===String(aim.returning))return;
  prompt.dataset.hit=String(aim.hit);
  meter.dataset.returning=String(aim.returning);
  labelButton(useButton,aim.hit?'现在收竿！':'收竿','fish');
  $('village-context-hint').textContent=aim.returning?'← 回程 · 进框点收竿':'去程 → 进框点收竿';
  $('village-fishing-announcement').textContent=aim.hit?'收竿！':aim.returning?'回程':'咬钩啦，等鱼漂进框。';
}
function renderContext(){
  if(!world)return;
  renderPlacement();
  hammerButton.hidden=!canUseHammer()||!hammerTarget(world,userId,online,now());
  hammerButton.disabled=!hammerButton.hidden&&!hammerReady();
  const target=currentTarget(),intent=localInteraction(target),busy=[...pending.values()].some(c=>!['chat','meme'].includes(c.action)),walking=walkPath.length>0;
  promptTarget=target;const opens=target?.kind==='site'||intent.action==='plant'&&(!selectedSeed||!(world.inventory['seed:'+selectedSeed]>0));
  const signature=JSON.stringify([tour.active,intent,target?.kind,target?.item?.id,target?.title,target?.plot,target?.node,target?.site,target?.space,target?.id,target?.bed,busy,walking,placement,canPlay(),view3d!==null,arranging3D(),sheet.hidden]);if(signature===contextSignature)return;contextSignature=signature;
  $('village-stick').hidden=(!canPlay()&&!tour.active)||Boolean(placement)||arranging3D();$('village-prompt').hidden=!target||!canPlay()||Boolean(placement)||arranging3D()||!sheet.hidden;
  $('village-target').textContent=target?.title||'';
  const outline=!['waiting','bite'].includes(intent.phase)&&me()?.zone!=='lakeside';
  prompt.dataset.outline=String(outline);prompt.dataset.kind=target?.kind||'';
  labelButton(useButton,busy?'保存中…':target?.kind==='site'?'建小屋':intent.action==='plant'&&opens?'选种子':intent.label,promptIcon(intent,target));
  useButton.setAttribute('aria-label',(target?.title||'物品')+' · '+intent.label);
  useButton.setAttribute('aria-keyshortcuts','E');useButton.removeAttribute('title');
  $('village-use').disabled=!canPlay()||(!intent.enabled&&!opens&&!['plot','flower-bed'].includes(target?.kind))||busy||Boolean(placement);
  $('village-context-hint').textContent=intent.hint.replace('按 E 或点','点');$('village-stop').hidden=!walking;
  const showBook=target?.kind==='fish'&&intent.action==='cast'&&world.fishBook;
  $('village-details').hidden=!(showBook||me()?.zone==='lakeside'||target?.kind==='plot'||target?.kind==='house'&&world.house.level===1);
  if(showBook)labelButton($('village-details'),'图鉴','fishbook');
  else labelButton($('village-details'),me()?.zone==='lakeside'?'换片风景':target?.kind==='plot'?'菜地详情':'扩建小屋',me()?.zone==='lakeside'?'sky':'hammer');
  if(fishingPhase==='bite'&&me()?.fishing?.until<now()&&!busy&&canPlay())showFeedback('这次鱼溜走了，再抛一竿吧。');
  page.dataset.fishing=fishingPhase=intent.phase;
  meter.hidden=fishingPhase!=='waiting'&&fishingPhase!=='bite';
  displayedReel=null;
  delete prompt.dataset.hit;
  $('village-fishing-announcement').textContent='';
  if(!meter.hidden)drawFishingMeter(me().fishing,now());
  $('village-view').disabled=modeLoading||Boolean(placement);
}
function positionPrompt(){
  const parent=canvas.parentElement,w=parent.clientWidth,h=parent.clientHeight,hud=parent.querySelector('.village-hud'),chat=$('village-chat'),touch=parent.querySelector('.village-touch');
  const viewport=window.visualViewport,parentBox=parent.getBoundingClientRect(),visibleHeight=Math.max(150,Math.min(h,viewport?viewport.offsetTop+viewport.height-parentBox.top:h)),toggle=$('village-chat-toggle').getBoundingClientRect();
  const bounds={width:w,height:visibleHeight,left:hud.offsetLeft,right:w-hud.offsetLeft-hud.offsetWidth,top:hud.offsetTop+hud.offsetHeight+8},obstacles=[{x:chat.offsetLeft,y:chat.offsetTop,width:chat.offsetWidth,height:chat.offsetHeight},{x:toggle.x-parentBox.x,y:toggle.y-parentBox.y,width:toggle.width,height:toggle.height}].filter(rect=>rect.width&&rect.height);
  if(!view3d&&me()?.zone!=='lakeside')obstacles.push(...(renderer.playerRects||[]));
  if(touch.offsetWidth&&touch.offsetHeight){
    const rect={x:touch.offsetLeft,y:touch.offsetTop,width:touch.offsetWidth,height:touch.offsetHeight},point=placeControl(rect,bounds,obstacles),transform=`translate(${point.x-rect.x}px,${point.y-rect.y}px)`;
    if(touch.style.transform!==transform)touch.style.transform=transform;
    obstacles.push({...point,width:rect.width,height:rect.height});
  }
  const box=$('village-prompt');if(box.hidden||!promptTarget)return;
  if(box.dataset.outline==='true'){
    const rect=view3d?view3d.interactionRect:renderer.interactionRect;
    box.style.visibility=rect?'visible':'hidden';
    if(rect){
      const hitWidth=Math.max(44,rect.width),hitHeight=Math.max(44,rect.height),cx=rect.x+rect.width/2,cy=rect.y+rect.height/2;
      const left=Math.max(0,cx-hitWidth/2),top=Math.max(0,cy-hitHeight/2),right=Math.min(w,cx+hitWidth/2),bottom=Math.min(h,cy+hitHeight/2);
      Object.assign(box.style,{left:left+'px',top:top+'px',width:Math.max(0,right-left)+'px',height:Math.max(0,bottom-top)+'px'});
    }
    return;
  }
  box.style.visibility='';box.style.width='';box.style.height='';

  if(!meter.hidden&&renderer.floatRect)obstacles.push(renderer.floatRect);
  const p=me(),fixed=view3d||p?.zone==='lakeside',t=renderer.transform;
  if(!fixed&&p?.zone==='flower-house'){
    const {width,height}=FLOWER_BED_SIZE;
    for(const {x,y,width:w=width} of FLOWER_BEDS)obstacles.push({
      x:t.x+(x-w/2)*t.scale,y:t.y+(y-.74)*t.scale,width:w*t.scale,height:(height+.62)*t.scale
    });
  }
  if(!fixed&&promptTarget.kind==='aquarium'){
    obstacles.push({x:t.x+(promptTarget.x-1.6)*t.scale,y:t.y-1.3*t.scale,width:3.2*t.scale,height:1.2*t.scale});
  }
  if(!fixed&&promptTarget.kind==='kitchen'){
    const w=roomSize(world).w;
    obstacles.push({x:t.x+(w-.12)*t.scale,y:t.y+KITCHEN_BAY.start*t.scale,width:(KITCHEN_BAY.width+.24)*t.scale,height:(KITCHEN_BAY.end-KITCHEN_BAY.start)*t.scale});
  }
  if(!fixed&&promptTarget.kind==='workbench'){
    obstacles.push({x:t.x+(promptTarget.x-1.3)*t.scale,y:t.y+(promptTarget.y-1.66)*t.scale,width:(upgrade(world,'tools')?3.24:2.6)*t.scale,height:2*t.scale});
    if(upgrade(world,'greenhouse'))obstacles.push({x:t.x+(SEED_BED.x-1.07)*t.scale,y:t.y+(SEED_BED.y-1.05)*t.scale,width:2.14*t.scale,height:1.72*t.scale});
  }
  const anchorX=promptTarget.x+(promptTarget.kind==='fish'?(p.x<=26?-2.2:2.2):0);
  const x=fixed?w/2:Math.max(125,Math.min(w-125,t.x+anchorX*t.scale));
  const y=fixed?h-160:Math.max(150,Math.min(h-155,t.y+promptTarget.y*t.scale-1.4*t.scale));
  const point=placeControl({x:x-box.offsetWidth/2,y:y-box.offsetHeight,width:box.offsetWidth,height:box.offsetHeight},bounds,obstacles),centerX=point.x+box.offsetWidth/2,bottomY=point.y+box.offsetHeight;
  const key=Math.round(centerX)+','+Math.round(bottomY);if(key!==promptPosition){promptPosition=key;box.style.left=centerX+'px';box.style.top=bottomY+'px';}
}
function stopWalking(){if(placement?.pending)return;stopMotion();selected=null;goalAfterExit=null;placement=null;bouquetToPlace=null;renderPanel(true);focusGame();}
function chooseGoal(intent){
  if(!world)return;if(canPlay()&&(me()?.zone==='inside'||villageSpace(me()?.zone))){goalAfterExit=intent;command('exit');return;}
  if(canPlay()&&me()?.zone==='lakeside'){goalAfterExit=intent;command('stand');return;}
  const target=destination(world,userId,intent,now());if(!target)return;
  if(canPlay())interactWith(target);else{selected=target;renderer.camera.x=target.x;renderer.camera.y=target.y;}
}
$('village-stop').addEventListener('click',stopWalking);
function startPlacement(item, source=null,focus=true,gift=null){
  if(!canPlay()||me()?.zone!=='inside')return;
  stopMotion();chat.close();closeSheet(false);
  placement=createPlacement(world,item,source);
  if(gift)placement.gift=gift;
  const design = source?.flowerDesign ?? (gift && bouquetType(world.bouquetInbox?.find(g=>g.id===gift) ?? {}));
  if(design && design!=='bouquet')placement.flowerDesign=design;
  if(view3d){if(!arranging3D())view3d.arrangement.setActive(true);view3d.arrangement.setLooking(false);if(focus)view3d.arrangement.focus(placement);}
  selected=null;
  renderContext();focusGame();
}
function renderPlacement(){
  const toolbar=$('village-placement');
  const editing=arranging3D(),looking=Boolean(view3d?.arrangement?.looking);
  toolbar.hidden=!placement;
  page.dataset.arranging=String(Boolean(placement)||editing);
  page.dataset.arranging3d=String(editing);
  $('village-arrange').hidden=!view3d||!canPlay();
  $('village-arrange').disabled=Boolean(placement);
  $('village-arrange').setAttribute('aria-pressed',String(editing));
  labelButton($('village-arrange'),editing?'完成布置':'调整家具',editing?'check':'chair');
  $('village-arrange-look').hidden=!editing||Boolean(placement);
  $('village-placement-look').hidden=!view3d;
  for(const id of ['village-arrange-look','village-placement-look']){
    $(id).setAttribute('aria-pressed',String(looking));
    labelButton($(id),looking?'继续摆放':'调整视角',looking?'chair':'look');
  }
  $('village-arrange-hint').hidden=!editing||Boolean(placement)||!sheet.hidden;
  $('village-arrange-hint').textContent=looking?'拖动画面看四周，再点「继续摆放」':'点选家具后拖动 · 点「调整视角」看四周';
  view3d?.arrangement?.sync();
  if(!placement)return;
  const problem=placementProblem(world,placement,placement.id);
  toolbar.dataset.valid=String(!problem);
  $('village-placement-name').textContent=FURNITURE[placement.item].name+' · '+(['朝下','朝右','朝上','朝左'][placement.rotation]);
  const hint=view3d?(looking?'拖动画面看四周，再点「继续摆放」':(stage.clientWidth<601?'拖动家具移动 · 拖动圆柄旋转':'拖动家具移动 · 拖动圆柄旋转 · R 旋转')):stage.clientWidth<601?'拖动或点地板选位置，用箭头微调':'拖动或点地板选位置 · 方向键微调 · R 旋转';
  $('village-placement-hint').textContent=placement.pending?'正在保存…':problem||hint;
  $('village-confirm-place').disabled=!canPlay()||Boolean(problem)||Boolean(placement.pending)||Boolean(placement.id&&sameFurniturePose(placement,placement.expected));
  for(const b of toolbar.querySelectorAll('button:not(#village-confirm-place)'))b.disabled=Boolean(placement.pending);
}
function movePlacement(dx,dy){
  if(!placement||placement.pending)return;
  const delta=view3d?view3d.arrangement.nudge(dx,dy):{x:dx,y:dy};
  placement.x+=delta.x;placement.y+=delta.y;
  renderPlacement();
}
function turnFurniture(){
  if(!placement||placement.pending)return;
  turnPlacement(placement);renderPlacement();
}
function confirmPlacement(){
  if(!placement||placement.pending||$('village-confirm-place').disabled)return;
  const {id,item,x,y,rotation,expected,gift}=placement;
  const request=id?command('rearrange',{furniture:id,x,y,rotation,expected})
    :gift?command('place-bouquet',{gift,x,y,rotation}):command('place',{item,x,y,rotation});
  if(request)placement.pending=request;
  renderPlacement();focusGame();
}
$('village-rotation-grip').append(icon('rotate'));
for(const [id,label,kind] of [['village-rotate','旋转','rotate'],['village-cancel-place','取消','close'],['village-confirm-place','确认摆放','check']])labelButton($(id),label,kind);
for(const b of $('village-placement').querySelectorAll('[data-nudge]')){
  const [dx,dy]=b.dataset.nudge.split(',').map(Number);
  b.append(icon(dx<0?'left':dx>0?'right':dy<0?'up':'down'));
  b.addEventListener('click',()=>movePlacement(dx,dy));
}
$('village-arrange').addEventListener('click',()=>{
  if(!view3d||!canPlay()||placement?.pending)return;
  stopMotion();chat.close();placement=null;
  view3d.arrangement.setActive(!arranging3D());
  renderContext();focusGame();
});
for(const id of ['village-arrange-look','village-placement-look'])$(id).addEventListener('click',()=>{
  if(!arranging3D()||placement?.pending)return;
  stopMotion();view3d.arrangement.setLooking(!view3d.arrangement.looking);renderContext();focusGame();
});
$('village-rotate').addEventListener('click',turnFurniture);
$('village-confirm-place').addEventListener('click',confirmPlacement);
$('village-cancel-place').addEventListener('click',stopWalking);
$('village-details').addEventListener('click',()=>openSheet(currentTarget()?.kind==='fish'?'fishbook':me()?.zone==='lakeside'||currentTarget()?.kind==='plot'?'nearby':'home',currentTarget()));
function use(target=currentTarget()){
  if(!canPlay()||placement||arranging3D()||!sheet.hidden||[...pending.values()].some(c=>!['chat','meme'].includes(c.action)))return;
  if(!target)return;const intent=localInteraction(target);
  if(me()?.zone!=='lakeside'&&distance(me(),target)>interactionRange(target.kind))return;
  if(fishingPhase==='bite'||intent.action==='catch'){
    // Use the frame the player saw, never turn a late press into a new cast.
    if(intent.action!=='catch'||displayedReel?.castId!==intent.detail.castId)return;
    command('catch',{...intent.detail,pressedAt:displayedReel.time});
    focusGame();
    return;
  }
  if(target.kind==='site'||intent.action==='plant'&&(!selectedSeed||!(world.inventory['seed:'+selectedSeed]>0))){openSheet('nearby',target);return;}
  if(!intent.enabled){if(['plot','flower-bed'].includes(target.kind))openSheet(target.kind==='plot'?'nearby':'flower-seeds',target);return;}
  if(target.kind==='furniture'){startPlacement(target.item.item,target.item);return;}
  if(intent.menu){openSheet(intent.menu,target);return;}
  if(intent.action){command(intent.action,intent.detail);focusGame();}
}
// React on contact. A delayed touch click must not cast again after the server replies.
let reeledOnPress=false,useGesture=null,pressTimer=null;
useButton.addEventListener('pointerdown',event=>{
  if(!event.isPrimary||event.button!==0)return;
  const target=currentTarget(),point=renderer.point(event.clientX,event.clientY);
  useGesture={id:event.pointerId,x:event.clientX,y:event.clientY,moved:false,source:target?.kind==='furniture'?target.item:null,grabX:target?.item?point.x-target.item.x:0,grabY:target?.item?point.y-target.item.y:0};
  if(prompt.dataset.outline==='true'){
    useButton.setPointerCapture(event.pointerId);
    clearTimeout(pressTimer);pressTimer=setTimeout(()=>{if(useGesture&&!useGesture.moved){useGesture.moved=true;inspectTarget();}},650);
  }
  reeledOnPress=fishingPhase==='bite'&&!useButton.disabled;
  if(reeledOnPress){event.preventDefault();use();}
});
window.addEventListener('pointermove',event=>{
  if(!useGesture||event.pointerId!==useGesture.id||prompt.dataset.outline!=='true')return;
  const dx=event.clientX-useGesture.x,dy=event.clientY-useGesture.y;
  if(Math.hypot(dx,dy)>5){useGesture.moved=true;clearTimeout(pressTimer);}
  if(view3d&&useGesture.moved){view3d.yaw-=dx*.006;view3d.pitch=Math.max(-1.1,Math.min(1.1,view3d.pitch-dy*.006));useGesture.x=event.clientX;useGesture.y=event.clientY;}
  else if(!view3d&&useGesture.source&&useGesture.moved){
    if(!useGesture.dragFurniture){useGesture.dragFurniture=true;startPlacement(useGesture.source.item,useGesture.source,false);}
    if(placement&&!placement.pending){const point=renderer.point(event.clientX,event.clientY);placement.x=Math.round(point.x-useGesture.grabX);placement.y=Math.round(point.y-useGesture.grabY);renderPlacement();}
  }

});
for(const event of ['pointerup','pointercancel','lostpointercapture'])useButton.addEventListener(event,()=>clearTimeout(pressTimer));
window.addEventListener('pointerup',()=>{clearTimeout(pressTimer);if(useGesture?.dragFurniture){useGesture=null;focusGame();}});
window.addEventListener('pointercancel',()=>{clearTimeout(pressTimer);useGesture=null;});
useButton.addEventListener('click',event=>{if((!useGesture?.moved||event.detail===0)&&(!reeledOnPress||event.detail===0))use();useGesture=null;reeledOnPress=false;});
function inspectTarget(){
  const target=currentTarget();if(!target||!canPlay())return;
  if(target.kind==='plot')openSheet('nearby',target);
  else if(target.kind==='flower-bed')openSheet('flower-seeds',target);
  else if(target.kind==='fish')openSheet('fishbook',target);
  else if(target.kind==='house')openSheet('home',target);
  else if(target.kind==='node')openSheet('nearby',target);
  else{const intent=localInteraction(target);if(intent.menu)openSheet(intent.menu,target);}
}
useButton.addEventListener('contextmenu',event=>{event.preventDefault();inspectTarget();});

const typing=target=>target?.closest('input,textarea,select,[contenteditable=true]');
window.addEventListener('keydown',e=>{
  if(e.defaultPrevented||typing(e.target)||!sheet.hidden)return;
  const key=e.key.length===1?e.key.toLowerCase():e.key;
  const inGame=page.contains(document.activeElement);
  if(key==='f'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.isComposing&&(inGame||document.activeElement===document.body)&&canUseHammer()){
    e.preventDefault();useHammer();return;
  }
  if(!inGame)return;
  if(placement){
    const delta={ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0],ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1]}[key];
    if(delta){e.preventDefault();movePlacement(...delta);return;}
    if(key==='r'){e.preventDefault();if(!e.repeat)turnFurniture();return;}
    if(key==='Enter'){if(document.activeElement===canvas||document.activeElement===view3d?.renderer.domElement){e.preventDefault();if(!e.repeat)confirmPlacement();}return;}
    if(key==='Escape'){e.preventDefault();stopWalking();return;}
  }
  if(arranging3D()){if(key==='Escape'){e.preventDefault();stopMotion();view3d.arrangement.setActive(false);renderContext();}else if(key==='b'&&!e.repeat){e.preventDefault();openSheet('bag');}return;}
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d'].includes(key)){e.preventDefault();interactionQueue.cancel();keys[key]=true;walkPath=[];selected=null;goalAfterExit=null;bouquetToPlace=null;}
  if(key==='Enter'&&(document.activeElement===canvas||document.activeElement===view3d?.renderer.domElement)&&canPlay()){e.preventDefault();chat.open();}
  if(key==='b'&&!e.repeat){e.preventDefault();openSheet('bag');}
  if(key==='e'&&!e.repeat){
    e.preventDefault();
    const room=villageSpace(tour.player?.zone);
    if(room&&distance(tour.player,{x:room.w/2,y:room.h-.49})<1.2)leaveTour();
    else use();
  }
  if(key==='Escape')stopWalking();
});
window.addEventListener('keyup',e=>{keys[e.key.length===1?e.key.toLowerCase():e.key]=false;});window.addEventListener('blur',()=>{keys=Object.create(null);walkPath=[];renderContext();});
for(const b of page.querySelectorAll('[data-move]')){const release=()=>{keys[b.dataset.move]=false;};b.addEventListener('pointerdown',e=>{e.preventDefault();keys[b.dataset.move]=true;walkPath=[];b.setPointerCapture(e.pointerId);});b.addEventListener('pointerup',release);b.addEventListener('pointercancel',release);b.addEventListener('lostpointercapture',release);}
const stick=$('village-stick');let stickPointer=null;
function moveStick(event){interactionQueue.cancel();const box=stick.getBoundingClientRect(),dx=event.clientX-box.left-box.width/2,dy=event.clientY-box.top-box.height/2,length=Math.hypot(dx,dy),scale=Math.min(1,30/(length||1));keys.touchX=Math.abs(dx)<6?0:dx*scale/30;keys.touchY=Math.abs(dy)<6?0:dy*scale/30;stick.style.setProperty('--stick-x',dx*scale+'px');stick.style.setProperty('--stick-y',dy*scale+'px');walkPath=[];selected=null;goalAfterExit=null;bouquetToPlace=null;}
stick.addEventListener('pointerdown',event=>{event.preventDefault();stickPointer=event.pointerId;stick.setPointerCapture(event.pointerId);moveStick(event);});stick.addEventListener('pointermove',event=>{if(event.pointerId===stickPointer)moveStick(event);});for(const type of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(type,()=>{stickPointer=null;keys.touchX=keys.touchY=0;stick.style.setProperty('--stick-x','0px');stick.style.setProperty('--stick-y','0px');});
let pointer;
canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||pointer)return;
  const point=renderer.point(e.clientX,e.clientY);
  const item=!placement&&canPlay()&&me()?.zone==='inside'?renderer.furnitureAt(world,point):null;
  pointer={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,id:e.pointerId,moved:false,item};
  if(placement){
    pointer.grabX=point.x>=placement.x&&point.x<=placement.x+footprint(placement).w?point.x-placement.x:footprint(placement).w/2;
    pointer.grabY=point.y>=placement.y&&point.y<=placement.y+footprint(placement).h?point.y-placement.y:footprint(placement).h/2;
  }
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove',e=>{
  if(!pointer||pointer.id!==e.pointerId)return;
  const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
  if(Math.abs(e.clientX-pointer.startX)+Math.abs(e.clientY-pointer.startY)>5)pointer.moved=true;
  if(pointer.item&&pointer.moved&&!placement){
    startPlacement(pointer.item.item,pointer.item);
    pointer.grabX=footprint(placement).w/2;pointer.grabY=footprint(placement).h/2;
  }
  if(placement&&!placement.pending&&pointer.moved){
    const point=renderer.point(e.clientX,e.clientY);
    placement.x=Math.floor(point.x-(pointer.grabX??footprint(placement).w/2)+.5);
    placement.y=Math.floor(point.y-(pointer.grabY??footprint(placement).h/2)+.5);
    renderPlacement();
  }else if(tour.active){
    const p=tour.player,scale=renderer.transform.scale;
    const next=slideMovement(villageCollision(world,p.zone),p,{x:p.x-dx/scale,y:p.y-dy/scale});
    p.x=next.x;p.y=next.y;
  }else if(!canPlay()){
    renderer.camera.x-=dx/renderer.transform.scale;renderer.camera.y-=dy/renderer.transform.scale;
  }
  pointer.x=e.clientX;pointer.y=e.clientY;
});
canvas.addEventListener('pointercancel',()=>{pointer=null;});
canvas.addEventListener('lostpointercapture',()=>{pointer=null;});
canvas.addEventListener('pointerup',e=>{
  if(!pointer||pointer.id!==e.pointerId)return;
  const gesture=pointer;pointer=null;
  if(!world||gesture.moved)return;
  if(tour.active){
    const room=villageSpace(tour.player.zone),point=renderer.point(e.clientX,e.clientY);
    const target=renderer.targetAt(point);
    if(tour.player.zone==='flower-house' && ['flower-bench','flower-bed'].includes(target?.kind)){
      openSheet('flower-guide',null);
    }else if(room&&Math.abs(point.x-room.w/2)<.85&&point.y>room.h-.9)leaveTour();
    return;
  }
  const point=renderer.point(e.clientX,e.clientY);
  if(placement){
    if(!placement.pending){
      placement.x=Math.floor(point.x-(gesture.grabX??footprint(placement).w/2)+.5);
      placement.y=Math.floor(point.y-(gesture.grabY??footprint(placement).h/2)+.5);
      renderPlacement();
    }
    return;
  }
  if(gesture.item){startPlacement(gesture.item.item,gesture.item);return;}
  if(canPlay()&&currentTarget()?.kind==='fish'&&renderer.waterAt(point)){use(currentTarget());return;}
  const kitchen=me()?.zone==='inside'?kitchenStation(world):null,w=roomSize(world).w;
  const tappedKitchen=kitchen&&point.x>=w-.15&&point.x<=w+KITCHEN_BAY.width+.12&&point.y>=KITCHEN_BAY.start&&point.y<=KITCHEN_BAY.end;
  const target=tappedKitchen?kitchen:renderer.targetAt(point);
  if(!userId&&target?.kind==='space-entry'){startTour(target.space);return;}
  if(canPlay()){if(target)interactWith(target);else{interactionQueue.cancel();bouquetToPlace=null;routeTo(point);}}
  else if(target)selected=target;
});
function frame(time){
  const dt=Math.min(.05,(time-lastFrame)/1000||0);lastFrame=time;
  if(world){const p=me();if(p&&canPlay()&&!placement&&!arranging3D()&&p.zone!=='lakeside'){
    let dx=0,dy=0,waypoint=null,push=null;
    if(view3d){const vector=view3d.vector(keys);dx=vector.x;dy=vector.y;p.heading=view3d.yaw;}
    else{
      dx=(keys.touchX||0)+(keys.right||keys.d||keys.ArrowRight?1:0)-(keys.left||keys.a||keys.ArrowLeft?1:0);
      dy=(keys.touchY||0)+(keys.down||keys.s||keys.ArrowDown?1:0)-(keys.up||keys.w||keys.ArrowUp?1:0);
      if(!dx&&!dy&&walkPath.length){
        while(walkPath.length&&distance(p,walkPath[0])<.035)walkPath.shift();
        waypoint=walkPath[0];
        if(waypoint){dx=waypoint.x-p.x;dy=waypoint.y-p.y;}
      }
      if(dx||dy)p.heading=Math.atan2(dx,dy);
    }
    if(dx||dy){
      const length=Math.hypot(dx,dy),step=waypoint?Math.min(dt*2.6,length):dt*2.6;
      const x=dx/length,y=dy/length;
      if(!waypoint&&step>0&&pushContact(world,userId,p,x*step,y*step))push={x,y};
      const next=push?p:slideMovement(villageCollision(world,p.zone,userId),p,{x:p.x+x*step,y:p.y+y*step});
      if(next.x!==p.x||next.y!==p.y){p.x=next.x;p.y=next.y;p.movedAt=now();}
      else if(waypoint&&selected&&time>nextReplan){nextReplan=time+250;routeTo(selected);}
    }
    if(view3d&&p.y>roomSize(world).h-.58&&Math.abs(p.x-roomSize(world).w/2)<.7&&![...pending.values()].some(c=>c.action==='exit')){command('exit');keys=Object.create(null);}
    if(time-lastSend>120&&(push||sentPosition?.pushing||p.x!==sentPosition?.x||p.y!==sentPosition?.y||p.heading!==sentPosition?.heading||p.zone!==sentPosition?.zone)){
      lastSend=time;sentPosition={x:p.x,y:p.y,heading:p.heading,zone:p.zone,pushing:Boolean(push)};
      const input={action:'move',x:p.x,y:p.y,heading:p.heading,...(push?{push}:{})};
      if(p.fishing&&!onShore(p))p.fishing=null;
      if(preview)previewAdapter.move(input);else if(socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify(input));
    }
  }
  if(tour.active){
    if(!world.house.level)leaveTour();
    else if(sheet.hidden){
      const direction=view3d?view3d.vector(keys):{
        x:(keys.touchX||0)+(keys.right||keys.d||keys.ArrowRight?1:0)-(keys.left||keys.a||keys.ArrowLeft?1:0),
        y:(keys.touchY||0)+(keys.down||keys.s||keys.ArrowDown?1:0)-(keys.up||keys.w||keys.ArrowUp?1:0)
      };
      tour.move(world,direction.x,direction.y,dt);
      if(view3d)tour.player.heading=view3d.yaw;
    }
  }
  const queued=canPlay()&&sheet.hidden&&!placement?interactionQueue.take(world,userId,{walking:walkPath.length>0,busy:pending.size>0,time:now()}):null;
  if(queued)use(queued);
  const highlight=canPlay()&&sheet.hidden&&!placement&&!arranging3D()?currentTarget():null;
  renderer.interactionTarget=highlight;
  if(view3d)view3d.interactionTarget=highlight;
  const scene=tour.view(world),actor=viewActor();
  if(view3d&&viewPlayer()?.zone==='inside')view3d.draw(scene,actor);else renderer.draw(scene,actor,selected,time,walkPath.at(-1),now(),placement?{
    ...placement,valid:!placementProblem(world,placement,placement.id),
    insets:{top:stage.clientWidth>600?28:Math.min(130,stage.clientHeight*.22),bottom:$('village-placement').offsetHeight+24}
  }:null);
  const cast=p?.fishing,serverTime=now();
  if(time-lastContext>100||(fishingPhase==='waiting'&&serverTime>=cast?.biteAt)||(fishingPhase==='bite'&&(!cast||serverTime>cast.until))){
    lastContext=time;renderContext();
  }
  if(fishingPhase==='bite'&&cast&&!useButton.disabled)drawFishingMeter(cast,serverTime);
  positionPrompt();
  if(!sheet.hidden&&tab==='aquarium')fishBook.animate(world,time,renderer.reduced);
  chat.draw(scene,actor,view3d||renderer,now());
  if(time-lastPanel>(tab==='shift'&&!sheet.hidden?120:700)){lastPanel=time;renderPanel();}}
  requestAnimationFrame(frame);
}
setInterval(()=>{if(socket?.readyState===WebSocket.OPEN)socket.send('ping');},25000);
window.addEventListener('pagehide',()=>{disposed=true;clearTimeout(reconnectTimer);socket?.close();view3d?.dispose();});
if(preview){const {createPreview}=page.dataset.previewWorld==='refinement'?await import('./preview-refinement.mjs?v=east-road-20261213'):await import('./preview.mjs?v=east-road-20261213');previewAdapter=createPreview(accept);previewAdapter.start();}else{credential=readSession();connect();}
requestAnimationFrame(frame);
