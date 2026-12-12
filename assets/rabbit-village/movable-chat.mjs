import { readChatPosition, chatPosition, chatRatio, clampChatPosition, chatPopover } from './chat-position.mjs';
import { icon } from './ui-icons.mjs?v=lakeside-20261211';

export function makeChatMovable(root,stop){
  const handle=document.getElementById('village-chat-move'),reset=document.getElementById('village-chat-reset'),announcement=document.getElementById('village-chat-position'),parent=root.parentElement,log=document.getElementById('village-chat-log'),menu=document.getElementById('village-memes'),toggle=document.getElementById('village-chat-toggle'),key='ours-village-chat-position-v1';
  handle.prepend(icon('move'));reset.replaceChildren(icon('dock'));
  let ratio=null,drag=null,point,box,frame;
  try{ratio=readChatPosition(localStorage.getItem(key));}catch{/* Layout still works without storage. */}
  const save=()=>{try{if(ratio)localStorage.setItem(key,JSON.stringify(ratio));else localStorage.removeItem(key);return true;}catch{return false;}};
  const savedMessage=()=>{announcement.textContent=save()?'消息栏位置已记住。':'消息栏已移动；浏览器未保存位置。';};
  function layout(){
    const rect=parent.getBoundingClientRect(),hud=parent.querySelector('.village-hud'),style=getComputedStyle(hud),left=parseFloat(style.left)||8,right=parseFloat(style.right)||8;
    const viewport=window.visualViewport,height=Math.max(150,Math.min(parent.clientHeight,viewport?viewport.offsetTop+viewport.height-rect.top:parent.clientHeight)),top=hud.getBoundingClientRect().bottom-rect.top+8;
    toggle.style.transform=`translateY(-${Math.max(0,parent.clientHeight-height)}px)`;
    if(root.hidden)return;
    const bottom=parent.clientHeight-toggle.offsetTop+8;
    const availableWidth=height<420&&parent.clientWidth>500?parent.clientWidth-280:parent.clientWidth-left-right;
    root.style.width=Math.max(0,Math.min(420,availableWidth))+'px';root.classList.add('chat-positioned');
    const base=root.offsetHeight-(log.hidden?0:log.offsetHeight+6);
    log.style.maxHeight=Math.max(0,Math.min(190,height-top-base-bottom-(parent.clientWidth<=500?80:0)))+'px';
    box={width:parent.clientWidth,height,panelWidth:root.offsetWidth,panelHeight:root.offsetHeight,left,right,top,bottom};
    point=chatPosition(ratio||{x:0,y:1},box);root.style.left=point.x+'px';root.style.top=point.y+'px';reset.disabled=!ratio;
    menu.style.maxHeight=Math.max(90,Math.min(330,height-top-16))+'px';
    if(!menu.hidden){const pos=chatPopover({...point,height:root.offsetHeight},{width:menu.offsetWidth,height:menu.offsetHeight},box);menu.style.left=pos.x+'px';menu.style.top=pos.y+'px';menu.style.bottom='auto';}
  }
  const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(layout);};
  function move(next){point=clampChatPosition(next,box);ratio=chatRatio(point,box);layout();}
  function finish(cancel=false){
    if(!drag)return;const previous=drag;drag=null;root.classList.remove('chat-dragging');
    if(cancel){ratio=previous.ratio;layout();}else savedMessage();
    if(handle.hasPointerCapture(previous.id))handle.releasePointerCapture(previous.id);
  }
  handle.addEventListener('pointerdown',event=>{
    if(drag||event.button!==0)return;event.preventDefault();stop();handle.focus({preventScroll:true});layout();
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,point:{...point},ratio};root.classList.add('chat-dragging');handle.setPointerCapture(event.pointerId);
  });
  handle.addEventListener('pointermove',event=>{if(drag?.id!==event.pointerId)return;event.preventDefault();move({x:drag.point.x+event.clientX-drag.x,y:drag.point.y+event.clientY-drag.y});});
  handle.addEventListener('pointerup',event=>{if(drag?.id===event.pointerId)finish();});handle.addEventListener('pointercancel',event=>{if(drag?.id===event.pointerId)finish(true);});handle.addEventListener('lostpointercapture',event=>{if(drag?.id===event.pointerId)finish(true);});
  function dock(){finish(true);ratio=null;const saved=save();layout();announcement.textContent=saved?'消息栏已移回底部。':'消息栏已移回底部；浏览器未保存位置。';}
  reset.addEventListener('click',()=>{stop();dock();handle.focus({preventScroll:true});});
  handle.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&drag){event.preventDefault();event.stopPropagation();finish(true);return;}
    if(event.key==='Home'){event.preventDefault();event.stopPropagation();stop();dock();return;}
    const vector={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];if(!vector)return;
    event.preventDefault();event.stopPropagation();stop();layout();const step=event.shiftKey?60:20;move({x:point.x+vector[0]*step,y:point.y+vector[1]*step});savedMessage();
  });
  const resize=new ResizeObserver(schedule);resize.observe(parent);resize.observe(root);resize.observe(parent.querySelector('.village-hud'));
  new MutationObserver(schedule).observe(menu,{attributes:true,attributeFilter:['hidden']});
  window.visualViewport?.addEventListener('resize',schedule);window.visualViewport?.addEventListener('scroll',schedule);window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('blur',()=>finish(true));layout();
  return {layout,cancel:()=>finish(true)};
}
