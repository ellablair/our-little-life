import { itemArt, menuIcon } from './item-icons.mjs?v=bouquet-display-1';
import { itemName, farmRank, rankThreshold } from './homestead.mjs?v=east-road-20261213';
import {RARE_CHANCE, RARE_BONUS_CHANCE} from './fish-species.mjs?v=soup-20261213';

export const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
export function control(text,run,{enabled=true,key,icon,primary=false}={}){
 const b=el('button',null,primary?'pocket-primary':null);b.type='button';b.disabled=!enabled;
 if(icon)b.append(menuIcon(icon));b.append(el('span',text));if(key)b.dataset.focusKey=key;b.addEventListener('click',run);return b;
}
export const uiState=()=>({selected:{},quantities:{}});
export function resourceIcon(key){return itemArt(key);}
export function metric(icon,label,value){
 const n=el('span',null,'pocket-metric');
 n.append(menuIcon(icon),el('span',label),el('strong',String(value)));
 if(icon==='coin'&&label!==itemName('coins'))n.append(el('span',itemName('coins')));
 return n;
}
export function harvestBonus(charges){
 const n=el('div',null,'pocket-harvest-bonus');
 n.append(metric('meals','收获加成','剩余 '+charges+' 次'),el('small','每次收菜多得 1 份'));
 return n;
}
export function fishingBonus(charges){
 const n=el('div',null,'pocket-harvest-bonus');
 const note=charges>0?'稀有款 '+RARE_BONUS_CHANCE*100+'%（原 '+RARE_CHANCE*100+'%），空竿不消耗':'当前稀有款 '+RARE_CHANCE*100+'%，食用后提高到 '+RARE_BONUS_CHANCE*100+'%';
 n.append(metric('meals','稀有鱼加成','剩余 '+charges+' 次'),el('small',note));
 return n;
}
export function overview(world){
 const n=el('div',null,'pocket-overview'),level=farmRank(world),xp=world.progress?.xp||0,base=rankThreshold(level),end=rankThreshold(level+1),rank=el('span',null,'pocket-rank');
 rank.append(menuIcon('home'),el('strong','Lv.'+level));const meter=el('progress');meter.max=end-base;meter.value=xp-base;meter.setAttribute('aria-label','家园等级进度 '+(xp-base)+' / '+(end-base));rank.append(meter);rank.title='下一级还需 '+(end-xp)+' 经验';
 n.append(rank,metric('coin',itemName('coins'),world.coins));if(world.progress?.mealHarvests)n.append(harvestBonus(world.progress.mealHarvests));if(world.progress?.rareFishCatches)n.append(fishingBonus(world.progress.rareFishCatches));return n;
}
export function costs(world,cost,{paid,contribute,enabled=true,prefix='需要'}={}){
 const wrap=el('div',null,'pocket-costs');wrap.setAttribute('role','group');wrap.setAttribute('aria-label',prefix+'材料');
 for(const[key,amount]of Object.entries(cost)){
  const owned=key==='coins'?world.coins:world.inventory[key]||0,count=paid?paid[key]||0:owned,name=itemName(key),label=name+'：'+(paid?'已投入 ':'现有 ')+count+' / '+amount;
  const chip=contribute?control('',()=>contribute(key),{enabled:enabled&&count<amount&&owned>0,key:'contribute:'+key}):el('span');
  chip.className='pocket-cost';chip.dataset.ready=String(count>=amount);chip.title=label+(contribute?'，点击投入':'');chip.setAttribute('aria-label',label+(contribute?'，投入材料':''));
  chip.replaceChildren(resourceIcon(key),el('span',count+' / '+amount));if(contribute)chip.append(menuIcon(count>=amount?'check':'plus'));wrap.append(chip);
 }
 return wrap;
}
export function hero(key,title,description){
 const n=el('div',null,'pocket-hero'),text=el('div');text.append(el('h3',title));if(description)text.append(el('p',description));n.append(itemArt(key),text);return n;
}
export function quantity(state,key,max,refresh){
 const value=Math.max(1,Math.min(max,state.quantities[key]||1));state.quantities[key]=value;const n=el('div',null,'pocket-quantity');n.setAttribute('role','group');n.setAttribute('aria-label','操作数量');
 const minus=control('',()=>{state.quantities[key]=value-1;refresh();},{icon:'minus',key:key+':minus',enabled:value>1}),plus=control('',()=>{state.quantities[key]=value+1;refresh();},{icon:'plus',key:key+':plus',enabled:value<max});
 minus.setAttribute('aria-label','减少数量');plus.setAttribute('aria-label','增加数量');const count=el('output',String(value));count.setAttribute('aria-label','数量');n.append(el('span','数量'),minus,count,plus);return {node:n,value};
}
export function notice(text){return el('p',text,'pocket-notice');}
export function empty(text,icon='bag'){const n=el('div',null,'pocket-empty');n.append(menuIcon(icon),el('p',text));return n;}
export function collection({id,title,world,categories,section,change,items,state,refresh,detail,footer,showOverview=true,emptyText='这一类还没有物品',emptyHint='收获、采集或制作，慢慢装满背包。'}){
 const n=el('div',null,'pocket-menu');n.dataset.collection=id;n.append(el('h2',title));if(showOverview)n.append(overview(world));
 const nav=el('div',null,'pocket-categories');nav.setAttribute('role','group');nav.setAttribute('aria-label',title+'分类');
 for(const[key,label,icon]of categories){const b=control(label,()=>change(key),{icon:icon||key,key:id+':category:'+key});b.setAttribute('aria-pressed',String(section===key));nav.append(b);}if(categories.length)n.append(nav);
 const body=el('div',null,'pocket-browser'),list=el('div',null,'pocket-grid-scroll'),grid=el('div',null,'pocket-grid'),info=el('section',null,'pocket-detail');
 body.dataset.scrollKey=id+':'+section+':body';list.dataset.scrollKey=id+':'+section+':grid';info.dataset.scrollKey=id+':'+section+':detail';grid.setAttribute('role','group');grid.setAttribute('aria-label',categories.find(([key])=>key===section)?.[1]||'物品');info.setAttribute('aria-label','选中物品详情');
 const selected=items.find(item=>item.key===state.selected[section])||items.find(item=>item.state==='active')||items.find(item=>!['done','locked'].includes(item.state))||items[0];if(selected)state.selected[section]=selected.key;info.dataset.scrollKey=id+':'+section+':detail:'+selected?.key;
 const buttons=[];
 for(const item of items){
  const coinPrice=item.metaIcon==='coin'?('，'+(section==='orders'?'报酬':'单价')+' '+item.meta+' '+itemName('coins')):'';
  const b=control('',()=>{state.selected[section]=item.key;refresh();},{key:id+':item:'+item.key});b.className='pocket-tile';b.dataset.itemKey=item.key;b.dataset.state=item.state||'';b.setAttribute('aria-pressed',String(item===selected));b.setAttribute('aria-label',(item.accessibleName||item.title)+(item.count!=null?'，'+item.count:'')+coinPrice+({locked:'，未解锁',done:'，已完成',ready:'，可交付',preferred:'，常用种子',active:'，合建中'}[item.state]||''));b.title=item.accessibleName||item.title;b.tabIndex=item===selected?0:-1;
  b.replaceChildren(itemArt(item.art||item.key));if(item.count!=null)b.append(el('span',String(item.count),'pocket-count'));b.append(el('span',item.title,'pocket-tile-name'));
  if(item.meta!=null){const meta=el('span',null,'pocket-tile-meta');if(item.metaIcon)meta.append(menuIcon(item.metaIcon));meta.append(el('span',String(item.meta)));b.append(meta);}
  if(item.state){const badge=el('span',null,'pocket-badge');badge.append(menuIcon(item.state==='locked'?'lock':item.state==='active'?'projects':'check'));b.append(badge);}buttons.push(b);grid.append(b);
 }
 grid.addEventListener('keydown',event=>{
  const i=buttons.indexOf(document.activeElement);if(i<0)return;let next;
  if(event.key==='Home')next=0;else if(event.key==='End')next=buttons.length-1;
  else if(event.key==='ArrowLeft')next=i-1;else if(event.key==='ArrowRight')next=i+1;
  else if(['ArrowDown','ArrowUp'].includes(event.key)){const columns=buttons.findIndex(b=>b.getBoundingClientRect().top>buttons[0].getBoundingClientRect().top+2)||buttons.length;next=i+(event.key==='ArrowDown'?1:-1)*(columns<0?buttons.length:columns);}
  if(next!=null){event.preventDefault();const b=buttons[Math.max(0,Math.min(buttons.length-1,next))];b.focus({preventScroll:true});b.click();}
 });
 if(items.length){list.append(grid);info.append(detail(selected));}else{list.append(empty(emptyText));info.append(empty(emptyHint,'home'));}
 body.append(list,info);n.append(body);if(footer)n.append(footer);return n;
}
