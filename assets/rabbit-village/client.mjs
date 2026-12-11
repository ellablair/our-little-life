import { PEOPLE, CROPS, FISH, FURNITURE, MOODS, SITES, NODES, SHOP, BENCH, BUILD_COST, UPGRADE_COST, roomSize, footprint, houseDoor, blocked, distance } from './model.mjs';
import { WorldRenderer } from './render-forest-v3.mjs?v=gameplay-20261211';
import { readSession, rememberSession, clearSession } from './session.mjs';
import { MEMES, MEME_CATEGORIES } from './memes.mjs';
import { gardenSummary, primaryInteraction, destination, missingCost, actionFeedback, interactionRange } from './gameplay.mjs';
const page=document.querySelector('.village-page'),$=id=>document.getElementById(id),canvas=$('village-canvas'),renderer=new WorldRenderer(canvas),panel=$('village-panel-body');
const service=new URL(page.dataset.service);
const preview=page.dataset.preview==='true'&&['localhost','127.0.0.1'].includes(location.hostname);
let world,userId=null,controller=false,connected=false,restoring=false,socket,credential,previewAdapter,online=[],clockOffset=0,reconnectTimer,retry=0,tab='nearby',selected=null,walkPath=[],placing=null,rotation=0,view3d=null,modeLoading=false,lastSend=0,lastPanel=0,panelSignature='',pending=new Map(),keys=Object.create(null),lastFrame=0,disposed=false,contextSignature='',lastContext=0,feedbackTimer,goalAfterExit=null,fishingPhase='';
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const me=()=>world?.players[userId],canPlay=()=>Boolean(controller&&connected&&userId),now=()=>Date.now()+clockOffset;
function tell(text,error=false){$('village-status').textContent=text;$('village-status').dataset.error=String(error);if(error)showFeedback(text,true);}
function showFeedback(text,error=false){if(!text)return;const box=$('village-feedback');box.textContent=text;box.dataset.error=String(error);box.hidden=false;clearTimeout(feedbackTimer);if(!matchMedia('(prefers-reduced-motion: reduce)').matches){box.getAnimations().forEach(animation=>animation.cancel());box.animate?.([{opacity:0,transform:'translate(-50%,4px)'},{opacity:1,transform:'translate(-50%,0)'}],{duration:180,easing:'ease-out'});}feedbackTimer=setTimeout(()=>{box.hidden=true;},error?5000:2800);}
function clearCredential(){clearSession();credential=null;}
function renderIdentity(){
  $('village-signin').hidden=Boolean(userId)||restoring;$('village-signout').hidden=!userId;$('village-takeover').hidden=!userId||controller||!connected;
  $('village-connection').textContent=preview?(userId?PEOPLE[userId]+' · 本机预览存档':'本地访客预览'):restoring?'正在恢复登录…':!connected?(navigator.onLine?'正在重新连接…':'离线，操作已暂停'):controller?(pending.size?'正在保存…':PEOPLE[userId]+' 正在家园里'):userId?'另一个窗口正在操作':'访客观看中';
  $('village-presence').textContent=online.length?online.map(id=>PEOPLE[id]).join(' 和 ')+' 在村里':'小兔们暂时在休息';
  renderMemes();renderContext();
}
function accept(data){
  if(data.serverTime)clockOffset=data.serverTime-Date.now();
  if(data.type==='identity'){restoring=false;userId=data.user_id;controller=data.controller;tell(userId?'欢迎回家。':'可以拖动地图观看；Ella 和 Blair 登录后可以一起玩。');renderIdentity();renderPanel(true);return;}
  if(data.type==='ack'){const input=pending.get(data.id);pending.delete(data.id);showFeedback(actionFeedback(input));renderIdentity();tell(preview?'已保存在本机预览中，线上存档未改动。':'已经保存到我们的共享家园。');return;}
  if(data.type==='error'){pending.delete(data.id);renderIdentity();if(data.code==='expired'){clearCredential();pending.clear();userId=null;controller=false;socket?.close();}if(data.player&&me()){Object.assign(me(),data.player);walkPath=[];}tell(data.message,true);renderPanel(true);return;}
  if(data.type==='world'){
    if(data.world?.version!==1){tell('这份存档需要更新后的游戏版本。请刷新页面。',true);return;}
    const old=me(),next=data.world.players[userId];
    if(controller&&old&&next&&old.zone===next.zone&&distance(old,next)<.7&&!blocked(data.world,next.zone,old.x,old.y))Object.assign(next,{x:old.x,y:old.y,heading:old.heading});
    if(old&&next&&old.zone!==next.zone){selected=null;walkPath=[];placing=null;}
    world=data.world;if(selected?.kind==='site'&&world.house.level)selected=null;if(selected?.kind==='furniture'&&!world.house.furniture.some(item=>item.id===selected.item.id))selected=null;online=data.online||[];connected=true;retry=0;if(view3d&&me()?.zone!=='inside')stop3D();renderIdentity();renderPanel(true);if(goalAfterExit&&me()?.zone==='outside'){const intent=goalAfterExit;goalAfterExit=null;chooseGoal(intent);}return;
  }
  if(data.type==='positions'&&world){for(const[id,p]of Object.entries(data.players)){if(id!==userId||!controller)world.players[id]=p;}online=data.online||[];renderIdentity();}
}
async function connect(){
  clearTimeout(reconnectTimer);if(disposed||preview)return;
  if(socket){socket.onclose=null;socket.close();}
  connected=false;controller=false;restoring=Boolean(credential);renderIdentity();
  try{
    const result=await fetch(new URL('/rabbit-home/world',service),{cache:'no-store',signal:AbortSignal.timeout(10000)}),data=await result.json();if(!result.ok)throw new Error(data.error||'家园暂时离线。');accept(data);
    const url=new URL('/rabbit-home/socket',service);url.protocol='wss:';const protocols=['rabbit-home.v1'];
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
  if(!['meme','mood'].includes(action)){walkPath=[];keys=Object.create(null);}
  pending.set(input.id,input);
  if(preview){renderContext();previewAdapter.send(input);return;}renderIdentity();socket.send(JSON.stringify(input));tell('正在保存…');
  setTimeout(()=>{if(pending.has(input.id)&&connected){tell('保存确认还在路上，正在重新核对…');connect();}},8000);
}
function button(text,fn,disabled=false){const b=node('button',text);b.type='button';b.disabled=disabled;b.addEventListener('click',fn);return b;}
function action(text,kind,details={},enabled=true){return button(text,()=>command(kind,details),!canPlay()||!enabled);}
function row(title,description,control){const r=node('div',null,'village-item'),label=node('span',title);if(description)label.append(node('small',description));r.append(label);if(control)r.append(control);return r;}
const memePanel=$('village-memes'),memeToggle=$('village-meme-toggle'),memePopup=$('village-meme-pop');
let memeCategory='love',memeSignature='',lastMemeId,memeTimer;
function memeImage(id,size){const img=node('img');img.src=new URL('../bunny-emojis/'+id+'.svg',import.meta.url).href;img.alt=MEMES[id].label;img.width=img.height=size;return img;}
function toggleMemes(open){memePanel.hidden=!open;memeToggle.setAttribute('aria-expanded',String(open));if(open){keys=Object.create(null);walkPath=[];document.exitPointerLock?.();renderMemes();$('village-meme-close').focus({preventScroll:true});}else memeToggle.focus({preventScroll:true});}
memeToggle.addEventListener('click',()=>toggleMemes(memePanel.hidden));$('village-meme-close').addEventListener('click',()=>toggleMemes(false));memePopup.addEventListener('click',()=>{memePopup.hidden=true;toggleMemes(true);});
memePanel.addEventListener('keydown',event=>{event.stopPropagation();if(event.key==='Escape'){event.preventDefault();toggleMemes(false);}});
function renderMemes(){
  if(!world)return;
  const history=(world.memes||[]).filter(message=>Object.hasOwn(MEMES,message.meme)&&Object.hasOwn(PEOPLE,message.actor)),latest=history.at(-1),id=latest?.id||null;
  if(lastMemeId!==id){
    const list=$('village-meme-history');list.replaceChildren();
    for(const message of [...history].reverse()){const item=node('li'),caption=node('span',PEOPLE[message.actor]+' · '+MEMES[message.meme].label);caption.append(node('small',new Date(message.createdAt).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})));item.append(memeImage(message.meme,56),caption);list.append(item);}
    if(!history.length)list.append(node('li','还没有表情，先送一个抱抱吧。'));
    if(lastMemeId!==undefined&&latest&&now()-latest.createdAt<10000){clearTimeout(memeTimer);memePopup.replaceChildren(memeImage(latest.meme,64),node('span',PEOPLE[latest.actor]+' · '+MEMES[latest.meme].label));memePopup.hidden=false;memeTimer=setTimeout(()=>{memePopup.hidden=true;},6000);}
    lastMemeId=id;
  }
  const signature=memeCategory+':'+canPlay()+':'+connected+':'+userId;if(signature===memeSignature)return;memeSignature=signature;
  $('village-meme-hint').textContent=canPlay()?'点一只兔兔，就会送到对方的游戏里。访客也能看到。':!connected?'连接恢复后就能发送，已有表情还在。':userId?'另一个窗口正在操作。接管此窗口后就能发送。':'只有 Ella 和 Blair 登录后可以发送，访客可以看。';
  const categories=$('village-meme-categories');categories.replaceChildren();for(const[id,label]of Object.entries(MEME_CATEGORIES)){const b=button(label,()=>{memeCategory=id;renderMemes();categories.querySelector('[aria-pressed=true]').focus({preventScroll:true});});b.setAttribute('aria-pressed',String(id===memeCategory));categories.append(b);}
  const picker=$('village-meme-picker');picker.replaceChildren();for(const[id,meme]of Object.entries(MEMES)){if(meme.category!==memeCategory)continue;const b=button('',()=>command('meme',{meme:id}),!canPlay());b.setAttribute('aria-label','发送'+meme.label+'兔兔');b.append(memeImage(id,52),node('span',meme.label));picker.append(b);}
}
function targets(){if(!world)return[];if(me()?.zone==='inside')return[{kind:'exit',title:'小屋门口',x:roomSize(world).w/2,y:roomSize(world).h-1},...world.house.furniture.map(f=>({kind:'furniture',title:FURNITURE[f.item].name,x:f.x+.5,y:f.y+.5,item:f}))];return[
  ...world.plots.map((p,i)=>({kind:'plot',title:'菜地 '+(i+1),x:p.x,y:p.y,plot:i})),...NODES.map(n=>({...n,kind:'node',title:n.kind==='wood'?'木头':'石头',node:n.id})),{...SHOP,kind:'shop',title:'种子铺'},{...BENCH,kind:'bench',title:'湖边双人长椅'},{kind:'fish',title:'钓鱼湖岸',x:20.8,y:14.8},
  ...(world.house.level?[{...houseDoor(world),kind:'house',title:'我们的小屋'}]:SITES.map((s,i)=>({kind:'site',title:'小屋空地 '+(i+1),x:s.x+2.5,y:s.y+4.7,site:i})))];}
function nearest(){const p=me()||renderer.camera;return targets().sort((a,b)=>distance(p,a)-distance(p,b))[0];}
function reach(target,range=2.2){return Boolean(me()&&distance(me(),target)<=range);}
function routeTo(target){
  if(!canPlay())return;const player=me(),inside=player.zone==='inside',size=inside?roomSize(world):{w:32,h:22};
  const start={x:Math.round(player.x),y:Math.round(player.y)},queue=[start],seen=new Map([[start.x+','+start.y,null]]);let end;
  for(let i=0;i<queue.length;i++){const p=queue[i];if(distance(p,target)<=1.6){end=p;break;}for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const n={x:p.x+dx,y:p.y+dy},key=n.x+','+n.y;if(n.x<0||n.y<0||n.x>size.w||n.y>size.h||seen.has(key)||blocked(world,player.zone,n.x,n.y))continue;seen.set(key,p);queue.push(n);}}
  if(!end){tell('这条路暂时走不过去。试试用方向键绕一下。',true);return;}walkPath=[];while(end&&seen.get(end.x+','+end.y)){walkPath.unshift(end);end=seen.get(end.x+','+end.y);}selected=target;renderPanel(true);canvas.focus({preventScroll:true});
}
function renderPanel(force=false){
  renderContext();
  if(!world){if(!panel.querySelector('[data-retry]')){panel.replaceChildren(node('h2','家园正在醒来'),node('p','连接好之后，就能看到同一片小天地。'));const b=button('重新连接',connect);b.dataset.retry='true';panel.append(b);}return;}
  const target=selected?.kind?selected:nearest(),player=me();
  const timedPlot=target?.kind==='plot'?world.plots[target.plot]:null;
  const remaining=timedPlot?.wateredAt?Math.max(0,Math.ceil((timedPlot.wateredAt+CROPS[timedPlot.crop].minutes*60000-now())/1000)):null;
  const fishPhase=player?.fishing?(now()<player.fishing.biteAt?'waiting':now()<=player.fishing.until?'bite':'gone'):null;
  const timer=panel.querySelector('[data-grow-timer]');if(timer&&remaining)timer.textContent=CROPS[timedPlot.crop].name+'还需 '+Math.floor(remaining/60)+' 分 '+remaining%60+' 秒；离开也会继续长大。';
  const signature=JSON.stringify([tab,canPlay(),player?.zone,target?.kind,target?.plot,target?.node,target?.item?.id,target?.site,reach(target||{x:0,y:0},interactionRange(target?.kind)),world.revision,remaining===0,fishPhase,target?.kind==='node'?(world.nodes[target.node]||0)<=now():null,placing,rotation]);
  if(!force&&signature===panelSignature)return;panelSignature=signature;
  const focused=document.activeElement,focusText=panel.contains(focused)?focused.textContent:null;
  const fragment=document.createDocumentFragment(),append=(...nodes)=>fragment.append(...nodes),actions=(...items)=>{const wrap=node('div',null,'village-actions');wrap.append(...items);return wrap;};
  if(player?.zone==='lakeside'){
    append(node('h2','和你一起，什么都不赶。'),node('p',Object.values(world.players).filter(p=>p.zone==='lakeside').length===2?'两只小兔都到齐了。':'另一边的位置，留给你。'));
    for(const[id,name]of Object.entries(MOODS)){const b=action(name,'mood',{mood:id});b.setAttribute('aria-pressed',String(world.mood===id));append(b);}
    append(actions(action('站起来，回村里','stand')));
  }else if(tab==='bag'){
    append(node('h2','我们的背包'),node('p','金币、材料和收获，都是两只小兔共有的。'));
    let count=0;for(const[key,quantity]of Object.entries(world.inventory)){if(!quantity)continue;count++;const[kind,id]=key.split(':');const name=kind==='seed'?CROPS[id]?.name+'种子':kind==='crop'?CROPS[id]?.name:kind==='fish'?FISH[id]?.name:kind==='furniture'?FURNITURE[id]?.name:key==='wood'?'木头':'石头';append(row(name+' × '+quantity,kind==='furniture'?'回到小屋即可摆放':null));}if(!count)append(node('p','背包空空的，去湖边钓一条鱼吧。'));
  }else if(tab==='shop'){
    append(node('h2','种子铺'),node('p','把收获换成下一次小小的期待。'));const close=player?.zone==='outside'&&reach(SHOP,2.6);if(!close)append(button('走到种子铺',()=>routeTo({...SHOP,kind:'shop',title:'种子铺'}),!canPlay()));
    append(node('h3','种子'));for(const[id,c]of Object.entries(CROPS))append(row(c.name,c.minutes+' 分钟长成'+(world.coins<c.buy?' · 还差 '+(c.buy-world.coins)+' 金币':''),action(c.buy+' 金币','buy',{item:'seed:'+id},close&&world.coins>=c.buy)));
    append(node('h3','家具'));for(const[id,f]of Object.entries(FURNITURE))append(row(f.name,world.coins<f.price?'还差 '+(f.price-world.coins)+' 金币':null,action(f.price+' 金币','buy',{item:'furniture:'+id},close&&world.coins>=f.price)));
    append(node('h3','卖出收获'));let sale=0;for(const[key,quantity]of Object.entries(world.inventory)){const[kind,id]=key.split(':'),def=kind==='crop'?CROPS[id]:kind==='fish'?FISH[id]:null;if(!def||!quantity)continue;sale++;append(row(def.name+' × '+quantity,'每个 '+def.sell+' 金币',action('卖出全部','sell',{item:key,quantity},close)));}if(!sale)append(node('p','还没有可卖的收获。'));
  }else if(tab==='home'){
    append(node('h2',world.house.level?'我们的小屋':'给我们搭一个家'));
    if(!world.house.level){append(node('p','30 金币、20 木头、10 石头。选一片喜欢的空地。'));const missing=missingCost(world,BUILD_COST);if(missing)append(node('p','还差 '+missing+'。'),actions(button('找木头',()=>chooseGoal('wood'),!canPlay()),button('找石头',()=>chooseGoal('stone'),!canPlay()),button('钓鱼换金币',()=>chooseGoal('fish'),!canPlay())));SITES.forEach((s,i)=>{const t={kind:'site',title:'小屋空地 '+(i+1),site:i,x:s.x+2.5,y:s.y+4.7};append(row(t.title,null,button('去这里',()=>routeTo(t),!canPlay())));});}
    else if(player?.zone!=='inside'){append(node('p',world.house.level===1?'扩建需要 100 金币、40 木头、25 石头。':'小屋已经扩建，可以多放一些喜欢的东西。'));append(actions(action('进小屋','enter',{},reach(houseDoor(world),2.1)),...(world.house.level===1?[action('扩建小屋','upgrade',{},reach(houseDoor(world),3))]:[]),button('走到家门口',()=>routeTo({...houseDoor(world),kind:'house',title:'我们的小屋'}),!canPlay())));}
    else{
      append(node('p',placing?'在 2D 地板上点击一格放下家具。门口和小兔脚下要留空。':'选择家具，再点地板摆放；也可以把家具收回背包。'));
      if(placing)append(actions(button('旋转',()=>{rotation=rotation?0:1;renderPanel(true);}),button('取消摆放',()=>{placing=null;renderPanel(true);})));let count=0;
      for(const[id,f]of Object.entries(FURNITURE)){const n=world.inventory['furniture:'+id]||0;if(!n)continue;count++;append(row(f.name+' × '+n,null,button('摆放',()=>{stop3D();placing=id;rotation=0;tell('在空地板上点击放下 '+f.name+'。');renderPanel(true);},!canPlay())));}if(!count)append(node('p','还没有待摆放的家具。去种子铺挑一件吧。'));
      append(node('h3','已经摆好的'));for(const item of world.house.furniture)append(row(FURNITURE[item.item].name,null,action('收起来','pack',{furniture:item.id})));
      append(actions(action('出门走走','exit')));
    }
  }else{
    if(placing){tab='home';return renderPanel(true);}
    append(node('h2',target?.title||'在村里走走'));
    if(!canPlay())append(node('p',userId?'此窗口正在观看。点击上方“在此窗口操作”接管。':'这是 Ella 和 Blair 的共享家园。登录后可种菜、钓鱼和建家。'));
    if(target&&!reach(target,interactionRange(target.kind))&&canPlay())append(button('走近这里',()=>routeTo(target)));
    const range=interactionRange(target?.kind);
    const close=target&&reach(target,range)&&player?.zone==='outside';
    if(target?.kind==='plot'){
      const plot=world.plots[target.plot];if(!plot.crop){append(node('p','播下一颗种子，再浇一次水。'));for(const[id,c]of Object.entries(CROPS))append(row(c.name+'种子 × '+(world.inventory['seed:'+id]||0),c.minutes+' 分钟',action('播种','plant',{plot:target.plot,crop:id},close&&(world.inventory['seed:'+id]||0)>0)));}
      else if(!plot.wateredAt){append(node('p',CROPS[plot.crop].name+'刚刚种下。'));append(actions(action('浇水','water',{plot:target.plot},close)));}
      else{const remaining=Math.max(0,Math.ceil((plot.wateredAt+CROPS[plot.crop].minutes*60000-now())/1000));const message=node('p',remaining?CROPS[plot.crop].name+'还需 '+Math.floor(remaining/60)+' 分 '+remaining%60+' 秒；离开也会继续长大。':'长好了，可以收获啦。');message.dataset.growTimer='true';append(message);append(actions(action('收获','harvest',{plot:target.plot},close&&!remaining)));}
    }else if(target?.kind==='node'){const n=NODES.find(n=>n.id===target.node),remaining=Math.max(0,Math.ceil(((world.nodes[n.id]||0)-now())/1000));append(node('p',remaining?'材料正在补充，稍后再来看看。':'收集 3 份'+(n.kind==='wood'?'木头':'石头')+'，五分钟后会补充。'));append(actions(action('收集','gather',{node:n.id},close&&!remaining)));}
    else if(target?.kind==='shop')append(node('p','种子、家具和收获，都在这里交换。'),button('打开种子铺',()=>{tab='shop';setTab();}));
    else if(target?.kind==='bench'){append(node('p','两个位置，六片风景。自己坐下，也给另一只小兔留个位置。'));for(let seat=0;seat<2;seat++){const occupant=Object.entries(world.players).find(([,p])=>p.zone==='lakeside'&&p.seat===seat);append(actions(action(occupant?PEOPLE[occupant[0]]+' 坐在这里':'坐在'+(seat?'右':'左')+'边','sit',{seat},reach(BENCH,3.3)&&!occupant)));}}
    else if(target?.kind==='fish'){const fishing=player?.fishing;const bite=fishing&&now()>=fishing.biteAt&&now()<=fishing.until;append(node('p',!fishing||now()>fishing.until?'湖岸安静，今天会遇见什么鱼呢？':bite?'咬钩啦，快收竿！':'鱼漂轻轻晃，耐心等一会儿。'));append(actions(action('抛竿','cast',{},close&&(!fishing||now()>fishing.until)),action('收竿','catch',{},close&&bite)));}
    else if(target?.kind==='site')append(node('p','建小屋需要 30 金币、20 木头、10 石头。'),actions(action('在这里建家','build',{site:target.site},reach(target,4)&&!missingCost(world,BUILD_COST))));
    else if(target?.kind==='house')append(node('p','进去摆一摆家具，也可以切到第一视角。'),actions(action('进小屋','enter',{},reach(target,2.1))),button('小屋与家具',()=>{tab='home';setTab();}));
    else if(target?.kind==='exit')append(node('p','再去村里走走，或者留在家里看一会儿。'),actions(action('出门','exit')),button('布置小屋',()=>{tab='home';setTab();}));
    else if(target?.kind==='furniture')append(node('p','这是我们一起选的 '+FURNITURE[target.item.item].name+'。'),actions(action('收回背包','pack',{furniture:target.item.id})));
    const nearby=targets().sort((a,b)=>distance(player||renderer.camera,a)-distance(player||renderer.camera,b)).slice(0,5);append(node('h3','看看附近'));for(const t of nearby)append(row(t.title,null,button('选择',()=>{selected=t;renderPanel(true);})));}
  panel.replaceChildren(fragment);
if(focusText){const match=[...panel.querySelectorAll('button')].find(b=>b.textContent===focusText&&!b.disabled);match?.focus({preventScroll:true});}
  $('village-wallet').textContent='金币 '+world.coins+'　木头 '+(world.inventory.wood||0)+'　石头 '+(world.inventory.stone||0);
  $('village-view').hidden=player?.zone!=='inside'||!controller;$('village-scene-caption').hidden=player?.zone!=='lakeside';$('village-scene-caption').textContent=(MOODS[world.mood]||'')+'，和你坐一会儿。';
  if(!view3d)$('village-controls').textContent=!canPlay()?'拖动地图可以观看这片家园；只有 Ella 和 Blair 可以操作。':placing?'点击地板摆放家具；可旋转或取消。':matchMedia('(pointer:coarse),(max-width:900px)').matches?'拖动摇杆移动，轻点地图选物品；用上方按钮去菜园、小屋或湖边。':'方向键 / WASD 移动，E 互动，Esc 停下；点击地图选择物品。';
}
function setTab(){for(const b of page.querySelectorAll('[data-tab]')){b.setAttribute('aria-selected',String(b.dataset.tab===tab));b.tabIndex=b.dataset.tab===tab?0:-1;}panel.setAttribute('aria-labelledby','tab-'+tab);renderPanel(true);}
page.querySelector('.village-tabs').addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();event.stopPropagation();const tabs=[...page.querySelectorAll('[data-tab]')],current=tabs.indexOf(document.activeElement);const index=event.key==='Home'?0:event.key==='End'?tabs.length-1:(current+(event.key==='ArrowRight'?1:tabs.length-1))%tabs.length;tab=tabs[index].dataset.tab;setTab();tabs[index].focus();});
for(const b of page.querySelectorAll('[data-tab]'))b.addEventListener('click',()=>{tab=b.dataset.tab;setTab();});
function stop3D(message){view3d?.dispose();view3d=null;$('village-three').hidden=true;canvas.hidden=false;$('village-view').textContent='3D 第一视角';$('village-controls').textContent='方向键 / WASD 移动，E 互动；点击地图选择物品。访客可以拖动地图观看。';if(message)tell(message,true);}
$('village-view').addEventListener('click',async()=>{if(view3d){stop3D();return;}if(modeLoading||me()?.zone!=='inside')return;modeLoading=true;$('village-view').disabled=true;$('village-view').setAttribute('aria-busy','true');try{const {InteriorView}=await import('./interior-forest-v3.mjs');if(me()?.zone!=='inside')return;view3d=new InteriorView($('village-three'),stop3D);view3d.yaw=me().heading;canvas.hidden=true;$('village-three').hidden=false;$('village-view').textContent='返回 2D';$('village-controls').textContent='WASD 移动，点击画面用鼠标看四周，Escape 释放鼠标。手机拖动右侧看四周。';view3d.renderer.domElement.focus({preventScroll:true});}catch{stop3D('这台设备暂时不能打开 3D，仍可继续玩 2D。');}finally{modeLoading=false;$('village-view').disabled=false;$('village-view').removeAttribute('aria-busy');}});
const stage=page.querySelector('.village-stage');
let focusReturn;
function focusMode(active){
  if(active)focusReturn=document.activeElement;
  stage.classList.toggle('village-focus',active);
  document.body.classList.toggle('village-focused',active);
  for(const child of document.body.children)if(!child.contains(stage))child.inert=active;
  for(const child of page.children)if(!child.contains(stage))child.inert=active;
  const drawer=page.querySelector('.village-tool-drawer');if(drawer)drawer.inert=active;
  $('village-fullscreen').textContent=active?'退出全屏':'全屏';
  $('village-fullscreen').focus({preventScroll:true});
  if(!active)focusReturn?.focus({preventScroll:true});
}
$('village-fullscreen').addEventListener('click',async()=>{
  if(stage.classList.contains('village-focus')){focusMode(false);return;}
  if(document.fullscreenElement){await document.exitFullscreen();return;}
  if(preview&&new URLSearchParams(location.search).get('focus')==='page'){focusMode(true);return;}
  try{if(!stage.requestFullscreen)throw new Error();await stage.requestFullscreen();}catch{focusMode(true);}
});
document.addEventListener('fullscreenchange',()=>{$('village-fullscreen').textContent=document.fullscreenElement?'退出全屏':'全屏';});
window.addEventListener('keydown',event=>{if(event.key==='Escape'&&stage.classList.contains('village-focus')){event.preventDefault();focusMode(false);}});
const drawer=page.querySelector('.village-tool-drawer');
const compactTools=matchMedia('(max-width:900px)');
if(drawer){drawer.open=!compactTools.matches;compactTools.addEventListener('change',event=>{drawer.open=!event.matches;});}

function previewIdentity(user){const query=new URLSearchParams(location.search);query.set('user',user);location.search=query.toString();}
$('village-takeover').addEventListener('click',()=>socket?.send(JSON.stringify({action:'takeover'})));
$('village-signout').addEventListener('click',()=>{if(preview){previewIdentity('visitor');return;}clearCredential();pending.clear();userId=null;controller=false;stop3D();connect();});
$('village-signin').addEventListener('click',()=>{if(preview){previewIdentity('ella');return;}
  const url=new URL('/auth',service);url.search=new URLSearchParams({provider:'github',site_id:location.hostname,purpose:'rabbit-home',remember:'1'});
  const popup=window.open(url,'ours-rabbit-home-signin','popup,width=640,height=740');if(!popup){tell('请允许登录弹窗，再试一次。',true);return;}
  $('village-signin').disabled=true;let timer;
  const finish=()=>{clearInterval(timer);window.removeEventListener('message',receive);$('village-signin').disabled=false;};
  const receive=e=>{if(e.origin!==service.origin||e.source!==popup||typeof e.data!=='string')return;if(e.data==='authorizing:github'){popup.postMessage('authorizing:github',service.origin);return;}const success='authorization:github:success:',failure='authorization:github:error:';if(!e.data.startsWith(success)&&!e.data.startsWith(failure))return;try{const d=JSON.parse(e.data.slice(e.data.startsWith(success)?success.length:failure.length));if(!e.data.startsWith(success)||!d.session?.startsWith('rh1.')||!PEOPLE[d.user_id]||d.expires_at<=Date.now())throw new Error(d.message||'没有完成登录，请再试一次。');credential={session:d.session,user_id:d.user_id,expires_at:d.expires_at};if(!rememberSession(credential))tell('本次登录有效，但浏览器阻止了自动记住登录。');connect();}catch(error){tell(error.message,true);}finish();};
  window.addEventListener('message',receive);const start=Date.now();timer=setInterval(()=>{if(popup.closed||Date.now()-start>300000){finish();tell('登录窗口已关闭，可以再试一次。');}},1000);
});
function renderContext(){
  if(!world)return;
  const target=selected?.kind?selected:nearest(),intent=primaryInteraction(world,userId,target,now()),garden=gardenSummary(world,now()),busy=pending.size>0,walking=walkPath.length>0;
  const signature=JSON.stringify([intent,garden,world.house.level,busy,walking,placing,canPlay(),target?.title]);if(signature===contextSignature)return;contextSignature=signature;
  $('village-stick').hidden=!canPlay();
  $('village-target').textContent=me()?.zone==='lakeside'?'湖边双人长椅':me()?.fishing&&intent.phase!=='idle'?'湖边的鱼漂':target?.title||(me()?.zone==='inside'?'我们的小屋':'在村里走走');
  $('village-context-hint').textContent=placing?'点地板放下家具，按 Esc 取消。':walking?'正在走向 '+(selected?.title||'你选的地方')+' · 可随时停下。':intent.hint;
  $('village-use').textContent=busy?'保存中…':intent.label;$('village-use').disabled=!canPlay()||!intent.enabled||busy||Boolean(placing);
  $('village-stop').hidden=!walking&&!placing;$('village-stop').textContent=placing?'取消摆放':'停下';
  $('village-fishing-meter').hidden=intent.progress==null;$('village-fishing-meter').value=intent.progress||0;page.dataset.fishing=intent.phase;
  if(fishingPhase!==intent.phase){fishingPhase=intent.phase;$('village-fishing-announcement').textContent=intent.phase==='bite'?'咬钩啦！现在可以收竿。':'';}
  $('village-garden-summary').textContent=garden.ripe?garden.ripe+' 块可以收获':garden.dry?garden.dry+' 块等待浇水':garden.growing?garden.growing+' 块慢慢长大':'播下第一颗种子';
  $('village-house-summary').textContent=world.house.level>1?'把家布置得暖一点':world.house.level?'回家看看，也能扩建':'选块喜欢的空地';
}
function stopWalking(){walkPath=[];keys=Object.create(null);selected=null;goalAfterExit=null;placing=null;renderPanel(true);(view3d?view3d.renderer.domElement:canvas).focus({preventScroll:true});}
function chooseGoal(intent){
  if(!world)return;
  if(canPlay()&&me()?.zone==='inside'){if(intent==='home'){tab='home';setTab();drawer.open=true;return;}goalAfterExit=intent;command('exit');return;}
  if(canPlay()&&me()?.zone==='lakeside'){goalAfterExit=intent;command('stand');return;}
  const target=destination(world,userId,intent,now());if(!target)return;selected=target;tab=intent==='home'?'home':'nearby';setTab();
  if(canPlay())routeTo(target);else{renderer.camera.x=target.x;renderer.camera.y=target.y;}
}
for(const control of page.querySelectorAll('[data-intent]'))control.addEventListener('click',()=>chooseGoal(control.dataset.intent));
$('village-stop').addEventListener('click',stopWalking);
function use(){
  if(!canPlay()||placing||pending.size)return;
  const intent=primaryInteraction(world,userId,selected?.kind?selected:nearest(),now());if(!intent.enabled)return;
  if(intent.route){routeTo(intent.route);return;}
  if(intent.menu){tab=intent.menu;setTab();drawer.open=true;return;}
  if(intent.action){command(intent.action,intent.detail);(view3d?view3d.renderer.domElement:canvas).focus({preventScroll:true});}
}
$('village-use').addEventListener('click',use);
const typing=target=>target?.closest('input,textarea,select,[contenteditable=true]');
window.addEventListener('keydown',e=>{if(typing(e.target)||!page.contains(document.activeElement))return;const key=e.key.length===1?e.key.toLowerCase():e.key;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d'].includes(key)){e.preventDefault();keys[key]=true;walkPath=[];selected=null;goalAfterExit=null;}if(key==='e'&&!e.repeat){e.preventDefault();use();}if(key==='Escape'){stopWalking();}});
window.addEventListener('keyup',e=>{keys[e.key.length===1?e.key.toLowerCase():e.key]=false;});window.addEventListener('blur',()=>{keys=Object.create(null);walkPath=[];renderContext();});
for(const b of page.querySelectorAll('[data-move]')){const release=()=>{keys[b.dataset.move]=false;};b.addEventListener('pointerdown',e=>{e.preventDefault();keys[b.dataset.move]=true;walkPath=[];b.setPointerCapture(e.pointerId);});b.addEventListener('pointerup',release);b.addEventListener('pointercancel',release);b.addEventListener('lostpointercapture',release);}
const stick=$('village-stick');let stickPointer=null;
function moveStick(event){const box=stick.getBoundingClientRect(),dx=event.clientX-box.left-box.width/2,dy=event.clientY-box.top-box.height/2,length=Math.hypot(dx,dy),scale=Math.min(1,30/(length||1));keys.touchX=Math.abs(dx)<6?0:dx*scale/30;keys.touchY=Math.abs(dy)<6?0:dy*scale/30;stick.style.setProperty('--stick-x',dx*scale+'px');stick.style.setProperty('--stick-y',dy*scale+'px');walkPath=[];selected=null;goalAfterExit=null;}
stick.addEventListener('pointerdown',event=>{event.preventDefault();stickPointer=event.pointerId;stick.setPointerCapture(event.pointerId);moveStick(event);});stick.addEventListener('pointermove',event=>{if(event.pointerId===stickPointer)moveStick(event);});for(const type of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(type,()=>{stickPointer=null;keys.touchX=keys.touchY=0;stick.style.setProperty('--stick-x','0px');stick.style.setProperty('--stick-y','0px');});
let pointer;
canvas.addEventListener('pointerdown',e=>{pointer={x:e.clientX,y:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(!pointer)return;const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;if(Math.abs(dx)+Math.abs(dy)>4)pointer.moved=true;if(!canPlay()){renderer.camera.x-=dx/renderer.transform.scale;renderer.camera.y-=dy/renderer.transform.scale;}pointer.x=e.clientX;pointer.y=e.clientY;});
canvas.addEventListener('pointerup',e=>{if(!pointer||pointer.moved){pointer=null;return;}pointer=null;if(!world)return;const point=renderer.point(e.clientX,e.clientY);if(placing){command('place',{item:placing,x:Math.floor(point.x),y:Math.floor(point.y),rotation});return;}const list=targets().sort((a,b)=>distance(a,point)-distance(b,point));if(list[0]&&distance(list[0],point)<2){selected=list[0];tab='nearby';setTab();if(canPlay())routeTo(selected);}else if(canPlay())routeTo(point);});
function frame(time){
  const dt=Math.min(.05,(time-lastFrame)/1000||0);lastFrame=time;
  if(world){const p=me();if(p&&canPlay()&&p.zone!=='lakeside'){
    let dx=0,dy=0;if(view3d){const vector=view3d.vector(keys);dx=vector.x;dy=vector.y;p.heading=view3d.yaw;}
    else{dx=(keys.touchX||0)+(keys.right||keys.d||keys.ArrowRight?1:0)-(keys.left||keys.a||keys.ArrowLeft?1:0);dy=(keys.touchY||0)+(keys.down||keys.s||keys.ArrowDown?1:0)-(keys.up||keys.w||keys.ArrowUp?1:0);if(!dx&&!dy&&walkPath.length){const target=walkPath[0],dist=distance(p,target);if(dist<.15)walkPath.shift();else{dx=(target.x-p.x)/dist;dy=(target.y-p.y)/dist;}}if(dx||dy)p.heading=Math.atan2(dx,dy);}
    if(dx||dy)p.movedAt=now();
    const length=Math.hypot(dx,dy)||1,x=p.x+dx/length*dt*2.6,y=p.y+dy/length*dt*2.6;
    if(!blocked(world,p.zone,x,y)){p.x=x;p.y=y;}else if(!blocked(world,p.zone,x,p.y))p.x=x;else if(!blocked(world,p.zone,p.x,y))p.y=y;
    if(view3d&&p.y>roomSize(world).h-.58&&Math.abs(p.x-roomSize(world).w/2)<.7&&![...pending.values()].some(c=>c.action==='exit')){command('exit');keys=Object.create(null);}
    if(time-lastSend>120&&(dx||dy||view3d)){lastSend=time;const input={action:'move',x:p.x,y:p.y,heading:p.heading};if(preview)previewAdapter.move(input);else if(socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify(input));}
  }
  if(view3d&&p?.zone==='inside')view3d.draw(world,userId);else renderer.draw(world,userId,selected,time,walkPath);
  if(time-lastContext>100){lastContext=time;renderContext();}
  if(time-lastPanel>700){lastPanel=time;renderPanel();}}
  requestAnimationFrame(frame);
}
setInterval(()=>{if(socket?.readyState===WebSocket.OPEN)socket.send('ping');},25000);
window.addEventListener('pagehide',()=>{disposed=true;clearTimeout(reconnectTimer);socket?.close();view3d?.dispose();});
if(preview){const {createPreview}=page.dataset.previewWorld==='refinement'?await import('./preview-refinement.mjs'):await import('./preview.mjs');previewAdapter=createPreview(accept);previewAdapter.start();}else{credential=readSession();connect();}
requestAnimationFrame(frame);
