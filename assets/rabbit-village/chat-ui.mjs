import { PEOPLE } from './model.mjs?v=east-road-20261213';
import { MEMES } from './memes.mjs';
import { messageText } from './messages.mjs';
import { icon } from './ui-icons.mjs';
import { makeChatMovable } from './movable-chat.mjs?v=chat-20261211';
import { SpeechMessages } from './speech-messages.mjs?v=east-road-20261213';
import { placeControl } from './control-position.mjs';

export function createChat({send,stop}){
 const root=document.getElementById('village-chat'),form=document.getElementById('village-chat-form'),input=document.getElementById('village-message'),submit=document.getElementById('village-send'),log=document.getElementById('village-chat-log'),status=document.getElementById('village-chat-status'),history=document.getElementById('village-chat-history');
 const drafts=new Map(),actorDrafts=new Map(),bubbles=new Map(),speech=new SpeechMessages(),host=document.getElementById('village-speech'),toggle=document.getElementById('village-chat-toggle'),announcement=document.getElementById('village-chat-announcement');let actor=null,ready=false,composing=false,signature='',lastActor,wasConnected,unread=0,unopenedBouquets=0;
 const bouquetInbox=document.getElementById('village-bouquet-inbox');
 const movable=makeChatMovable(root,stop),badge=document.createElement('span');badge.className='village-chat-unread';badge.hidden=true;badge.setAttribute('aria-hidden','true');toggle.replaceChildren(icon('chat'),document.createTextNode('消息'),badge);document.getElementById('village-chat-close').replaceChildren(icon('close'));
 const updateToggle=()=>{
  const count=unread+unopenedBouquets;
  toggle.setAttribute('aria-expanded',String(!root.hidden));
  toggle.setAttribute('aria-label',root.hidden
    ?'打开消息'+(unread?'，有 '+unread+' 条新消息':'')+(unopenedBouquets?'，有 '+unopenedBouquets+' 束待收花束':'')
    :'关闭消息');
  badge.hidden=!count;
  badge.textContent=count>9?'9+':String(count);
 };
 function setOpen(open,restore=false){
  stop();movable.cancel();root.hidden=!open;
  if(open){unread=0;announcement.textContent='';movable.layout();log.scrollTop=log.scrollHeight;(input.disabled?document.getElementById('village-chat-close'):input).focus({preventScroll:true});}
  else{const menu=document.getElementById('village-memes');menu.hidden=true;document.getElementById('village-meme-toggle').setAttribute('aria-expanded','false');if(restore)toggle.focus({preventScroll:true});}
  updateToggle();
 }
 toggle.addEventListener('click',()=>setOpen(root.hidden,!root.hidden));document.getElementById('village-chat-close').addEventListener('click',()=>setOpen(false,true));
 const report=text=>{status.textContent=text;};
 history.replaceChildren(icon('chat'));submit.replaceChildren(icon('send'));
 history.addEventListener('click',()=>{const expanded=root.classList.toggle('chat-expanded');history.setAttribute('aria-expanded',String(expanded));history.setAttribute('aria-label',expanded?'收起消息记录':'展开消息记录');log.scrollTop=log.scrollHeight;});
 input.addEventListener('focus',stop);input.addEventListener('compositionstart',()=>{composing=true;});input.addEventListener('compositionend',()=>{composing=false;});
 root.addEventListener('keydown',event=>{event.stopPropagation();if(event.key==='Escape'&&!composing){event.preventDefault();setOpen(false,true);}if(event.key==='Enter'&&(composing||event.isComposing||event.keyCode===229))event.preventDefault();});
 form.addEventListener('submit',event=>{
  event.preventDefault();if(composing||!ready)return;
  try{const text=messageText(input.value),raw=input.value,id=send(text);if(id){drafts.set(id,raw);report('正在发送…');}}catch(error){report(error.message);input.focus({preventScroll:true});}
 });
 return {
  open(){setOpen(true);},close(){if(!root.hidden)setOpen(false);},
  observe(world,userId,time){
   const fresh=speech.observe(world,userId,time);if(!fresh.length)return;
   if(root.hidden){unread+=fresh.filter(message=>message.actor!==userId).length;updateToggle();announcement.textContent=fresh.slice(-2).map(m=>PEOPLE[m.actor]+'：'+(m.text||MEMES[m.meme].label)).join('。');}
  },
  draw(world,userId,scene,time){
   const messages=speech.sample(time),visible=new Set(),placed=[],width=root.parentElement.clientWidth;
   if(messages.length){const box=host.getBoundingClientRect();for(const control of root.parentElement.querySelectorAll('.village-hud-status,#village-wallet,.village-view-controls,#village-prompt,.village-touch,#village-chat,#village-chat-toggle')){const r=control.getBoundingClientRect();if(r.width&&r.height)placed.push({x:r.x-box.x,y:r.y-box.y,width:r.width,height:r.height});}}
   for(const message of messages){
    const anchor=scene.anchor(world,message.actor,userId);if(!anchor||anchor.x<0||anchor.x>width||anchor.y<0||anchor.y>root.parentElement.clientHeight)continue;
    let bubble=bubbles.get(message.actor);if(!bubble){bubble=document.createElement('div');bubble.className='village-speech-bubble';bubble.dataset.actor=message.actor;host.append(bubble);bubbles.set(message.actor,bubble);}
    if(bubble.dataset.message!==message.id){const name=document.createElement('strong');name.textContent=PEOPLE[message.actor];const body=document.createElement(message.meme?'img':'span');if(message.meme){body.src=new URL('../bunny-emojis/'+message.meme+'.svg',import.meta.url).href;body.alt=MEMES[message.meme].label;body.width=body.height=44;}else body.textContent=message.text;bubble.replaceChildren(name,body);bubble.dataset.message=message.id;}
    bubble.hidden=false;const w=bubble.offsetWidth,h=bubble.offsetHeight,point=placeControl({x:anchor.x-w/2,y:anchor.y-h-8,width:w,height:h},{width,height:Math.max(h+16,anchor.y-8),top:8},placed);
    bubble.style.left=point.x+'px';bubble.style.top=point.y+'px';bubble.style.setProperty('--speech-tail-x',Math.max(12,Math.min(w-18,anchor.x-point.x-4))+'px');placed.push({...point,width:w,height:h});visible.add(message.actor);
   }
   for(const[id,bubble]of bubbles)if(!visible.has(id)){bubble.remove();bubbles.delete(id);}
  },
  clearDraft(){if(actor)actorDrafts.delete(actor);input.value='';},
  render(world,userId,connected,canPlay,pending){
   actor=Object.hasOwn(PEOPLE,userId)?userId:null;ready=Boolean(actor&&connected&&canPlay&&![...pending.values()].some(command=>command.action==='chat'));
   input.disabled=!actor;submit.disabled=!ready;document.getElementById('village-meme-toggle').disabled=!actor||!canPlay;
   input.placeholder=actor?'和你说句话…':'Ella 和 Blair 登录后可以聊天';
   if(lastActor!==actor){if(lastActor)actorDrafts.set(lastActor,input.value);input.value=actor?actorDrafts.get(actor)||'':'';signature='';lastActor=actor;report(actor?'只有 Ella 和 Blair 能看到文字消息。':'登录后，文字消息只对你们两人可见。');if(!actor){speech.clear();host.replaceChildren();bubbles.clear();unread=0;announcement.textContent='';updateToggle();}}
   const gifts=actor?world?.bouquetInbox:null;
   bouquetInbox.hidden=!gifts;
   const nextBouquets=gifts?.filter(gift=>gift.openedAt==null).length||0;
   if(unopenedBouquets!==nextBouquets){unopenedBouquets=nextBouquets;updateToggle();}
   const inboxLabel='花束信箱'+(unopenedBouquets?' · '+unopenedBouquets+' 束待收':'');
   if(bouquetInbox.textContent!==inboxLabel)bouquetInbox.textContent=inboxLabel;
   if(actor&&!connected)report('连接恢复后再发送，这句话会留在输入框里。');else if(actor&&wasConnected===false)report('只有 Ella 和 Blair 能看到文字消息。');wasConnected=connected;
   const messages=actor?[...(world?.messages||[]),...(world?.memes||[])].filter(m=>Object.hasOwn(PEOPLE,m.actor)&&(typeof m.text==='string'||Object.hasOwn(MEMES,m.meme))).sort((a,b)=>a.createdAt-b.createdAt).slice(-40):[];
   const next=JSON.stringify([actor,messages.map(m=>m.id)]);if(next===signature)return;signature=next;
   const previous=new Set([...log.children].map(li=>li.dataset.id));
   for(const child of [...log.children])if(!messages.some(m=>m.id===child.dataset.id))child.remove();
   if(!previous.size)log.setAttribute('aria-live','off');
   for(const m of messages){if(previous.has(m.id))continue;const li=document.createElement('li'),name=document.createElement('strong'),body=document.createElement('span');li.dataset.id=m.id;name.textContent=PEOPLE[m.actor];body.className='village-message-body';
    if(m.meme){const img=document.createElement('img');img.src=new URL('../bunny-emojis/'+m.meme+'.svg',import.meta.url).href;img.alt=MEMES[m.meme].label;img.width=img.height=30;body.append(img);}else body.textContent=m.text;
    li.append(name,body);log.append(li);
   }
   log.hidden=!messages.length;log.scrollTop=log.scrollHeight;log.setAttribute('aria-live','polite');
  },
  ack(command){if(command?.action!=='chat')return;if(input.value===drafts.get(command.id))input.value='';drafts.delete(command.id);report('已发送。');if(!root.hidden&&(document.activeElement===document.body||document.activeElement===submit))input.focus({preventScroll:true});},
  reject(command,message){if(command?.action==='chat'){drafts.delete(command.id);report(message);}},
 };
}
