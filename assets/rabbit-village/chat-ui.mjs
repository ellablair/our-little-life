import { PEOPLE } from './model.mjs';
import { MEMES } from './memes.mjs';
import { messageText } from './messages.mjs';
import { icon } from './ui-icons.mjs';
import { makeChatMovable } from './movable-chat.mjs';

export function createChat({send,stop,focusGame}){
 const root=document.getElementById('village-chat'),form=document.getElementById('village-chat-form'),input=document.getElementById('village-message'),submit=document.getElementById('village-send'),log=document.getElementById('village-chat-log'),status=document.getElementById('village-chat-status'),history=document.getElementById('village-chat-history');
 const drafts=new Map(),actorDrafts=new Map();let actor=null,ready=false,composing=false,signature='',lastActor,wasConnected;
 makeChatMovable(root,stop);
 const report=text=>{status.textContent=text;};
 history.replaceChildren(icon('chat'));submit.replaceChildren(icon('send'));
 history.addEventListener('click',()=>{const expanded=root.classList.toggle('chat-expanded');history.setAttribute('aria-expanded',String(expanded));history.setAttribute('aria-label',expanded?'收起消息记录':'展开消息记录');log.scrollTop=log.scrollHeight;});
 input.addEventListener('focus',stop);input.addEventListener('compositionstart',()=>{composing=true;});input.addEventListener('compositionend',()=>{composing=false;});
 root.addEventListener('keydown',event=>{event.stopPropagation();if(event.key==='Escape'&&!composing){event.preventDefault();focusGame();}if(event.key==='Enter'&&(composing||event.isComposing||event.keyCode===229))event.preventDefault();});
 form.addEventListener('submit',event=>{
  event.preventDefault();if(composing||!ready)return;
  try{const text=messageText(input.value),raw=input.value,id=send(text);if(id){drafts.set(id,raw);report('正在发送…');}}catch(error){report(error.message);input.focus({preventScroll:true});}
 });
 return {
  clearDraft(){if(actor)actorDrafts.delete(actor);input.value='';},
  render(world,userId,connected,canPlay,pending){
   actor=Object.hasOwn(PEOPLE,userId)?userId:null;ready=Boolean(actor&&connected&&canPlay&&![...pending.values()].some(command=>command.action==='chat'));
   input.disabled=!actor;submit.disabled=!ready;document.getElementById('village-meme-toggle').disabled=!actor||!canPlay;
   input.placeholder=actor?'和你说句话…':'Ella 和 Blair 登录后可以聊天';
   if(lastActor!==actor){if(lastActor)actorDrafts.set(lastActor,input.value);input.value=actor?actorDrafts.get(actor)||'':'';signature='';lastActor=actor;report(actor?'只有 Ella 和 Blair 能看到文字消息。':'登录后，文字消息只对你们两人可见。');}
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
  ack(command){if(command?.action!=='chat')return;if(input.value===drafts.get(command.id))input.value='';drafts.delete(command.id);report('已发送。');if(document.activeElement===document.body||document.activeElement===submit)input.focus({preventScroll:true});},
  reject(command,message){if(command?.action==='chat'){drafts.delete(command.id);report(message);}},
 };
}
