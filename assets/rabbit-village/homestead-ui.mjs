import { CROPS, RECIPES, PROJECTS, WORKBENCH, farmRank, rankThreshold, upgrade, itemName, salePrice, costText, affordable, projectQuote, projectProgress, projectTarget } from './homestead.mjs';

const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const button=(label,fn,enabled=true)=>{const b=el('button',label);b.type='button';b.disabled=!enabled;b.addEventListener('click',fn);return b;};
function actions(...nodes){const n=el('div',null,'village-actions');n.append(...nodes);return n;}
function entry(title,description,...controls){const n=el('section',null,'homestead-entry');n.append(el('h3',title));if(description)n.append(el('p',description));if(controls.length)n.append(actions(...controls));return n;}
export const growText=crop=>(crop.minutes<1?Math.round(crop.minutes*60)+' 秒':crop.minutes+' 分钟')+(crop.repeat?' · 连采 '+(crop.repeat+1)+' 轮':'');
function tabs(options,selected,change){const n=el('div',null,'village-actions homestead-tabs');n.setAttribute('role','group');n.setAttribute('aria-label','选择内容');for(const[key,label]of options){const b=button(label,()=>change(key));b.setAttribute('aria-pressed',String(key===selected));n.append(b);}return n;}
export function growthPanel(world){
  const n=el('section',null,'homestead-growth'),rank=farmRank(world),xp=world.progress?.xp||0,base=rankThreshold(rank),next=rankThreshold(rank+1);
  n.append(el('h3','家园 Lv'+rank),el('p','两个人一起成长 · '+(world.progress?.completedOrders||0)+' 张订单 · 下一级还需 '+(next-xp)+' 经验'));
  const meter=el('progress');meter.max=next-base;meter.value=xp-base;meter.setAttribute('aria-label','家园等级进度');n.append(meter);
  const upcoming=Object.values(CROPS).filter(c=>c.rank>rank).sort((a,b)=>a.rank-b.rank)[0];
  n.append(el('p',upcoming?'下一种期待：Lv'+upcoming.rank+' 解锁'+upcoming.name+'。':'作物都已解锁，订单会持续带来新的收获目标。'));
  if(world.progress?.mealHarvests)n.append(el('p','便当加餐：接下来 '+world.progress.mealHarvests+' 次收获，每次多 1 份。'));
  return n;
}
export function constructionPanel({world,canPlay,reach,send,travel,projectId,site}){
  const n=el('div'),active=world.progress?.project;
  if(active){
    n.append(el('h3',PROJECTS[active.id].name+' · 合建中'));
    const meter=el('progress');meter.max=1;meter.value=projectProgress(active);meter.setAttribute('aria-label','合建材料进度');n.append(meter);
    const close=reach(projectTarget(world),active.id==='house'?4:3);
    for(const[key,amount]of Object.entries(active.cost)){const line=el('div',null,'village-item');line.append(el('span',itemName(key)+' '+(active.paid[key]||0)+' / '+amount),button('投入'+itemName(key),()=>send('contribute',{material:key}),canPlay&&close&&(active.paid[key]||0)<amount&&(key==='coins'?world.coins:world.inventory[key]||0)>0));n.append(line);}
    for(const[id,items]of Object.entries(active.contributions))n.append(el('p',(id==='362587048'?'Ella':'Blair')+' 已投入：'+costText(items),'homestead-muted'));
    const available=Object.entries(active.cost).some(([key,amount])=>(active.paid[key]||0)<amount&&(key==='coins'?world.coins:world.inventory[key]||0)>0);
    n.append(actions(button('投入现有材料',()=>send('contribute'),canPlay&&close&&available),button('收起蓝图并退回材料',()=>send('cancel-project'),canPlay&&close)));
    if(!close)n.append(button('去施工地点',()=>travel('project'),canPlay));
    n.append(el('p','材料可以分次投入，另一只小兔也能接着建；集齐后自动完成。','homestead-muted'));return n;
  }
  if(projectId){
    const quote=projectQuote(world,projectId,site);if(!quote)return n;
    n.append(entry(quote.name,quote.description),el('p',costText(quote.cost)));
    if(quote.reason)n.append(el('p',quote.reason));
    const target=projectId==='house'?{...[{x:7.5,y:8.7},{x:14.5,y:7.7},{x:6.5,y:21.7}][site]}:projectId==='cottage'?projectTarget({...world,progress:{...world.progress,project:{id:'cottage'}}}):WORKBENCH;
    n.append(button('展开合建蓝图',()=>send('start-project',{project:projectId,...(site!=null?{site}:{})}),canPlay&&!quote.reason&&reach(target,projectId==='house'?4:3)));
  }
  return n;
}
export function workbenchPanel(options){
  const {world,canPlay,reach,send,travel,section,change}=options,n=el('div');n.append(el('h2','家园建设台'),growthPanel(world));
  const close=reach(WORKBENCH,2.8);if(!close)n.append(button('走到建设台',()=>travel('workbench'),canPlay));
  n.append(tabs([['projects','建造'],['recipes','制作'],['journal','图鉴']],section,change));
  if(section==='projects'){
    if(world.progress?.project)n.append(constructionPanel(options));
    else{
      n.append(el('p','木头加工成木板，石头加工成玻璃；在「制作」页准备，再一起投入蓝图。'));
      if(!world.house.level)n.append(entry('我们的小屋','先去一片空地，挑好两个人的家。',button('去小屋空地',()=>travel('home'),canPlay)));
      if(world.house.level===1)n.append(entry('扩建小屋',PROJECTS.cottage.description,button('去家门口合建',()=>travel('home'),canPlay)));
      const completed=[];
      for(const[id,def]of Object.entries(PROJECTS)){
        if(['house','cottage'].includes(id))continue;const quote=projectQuote(world,id);
        if(quote.level>quote.max){completed.push(def.name);continue;}
        const card=entry(def.name+(def.max>1?' '+quote.level+' / '+def.max:''),def.description);
        card.append(el('p',costText(quote.cost)),quote.reason?el('p',quote.reason):el('p','可以先展开蓝图，材料慢慢攒。'));
        card.append(button('展开蓝图',()=>send('start-project',{project:id}),canPlay&&close&&!quote.reason));n.append(card);
      }
      if(completed.length)n.append(el('p','已建成：'+completed.join('、')));
    }
  }else if(section==='recipes'){
    for(const[id,recipe]of Object.entries(RECIPES)){
      const reason=farmRank(world)<recipe.rank?'家园 Lv'+recipe.rank+' 解锁':recipe.kitchen&&!upgrade(world,'kitchen')?'先合建小厨房':'';
      const card=entry(recipe.name+' × '+recipe.count,costText(recipe.cost));
      if(recipe.servings)card.append(el('p','共享便当：接下来 '+recipe.servings+' 次收获多 1 份；也可卖出 '+recipe.sell+' 金币。'));
      if(id==='compost')card.append(el('p','生长中的作物用 1 份：提前成熟，收获多 1 份。'));
      if(reason)card.append(el('p',reason));
      card.append(actions(...[1,5].map(quantity=>button('制作'+(quantity===1?'一':'五')+'份',()=>send('craft',{recipe:id,quantity}),canPlay&&close&&!reason&&affordable(world,Object.fromEntries(Object.entries(recipe.cost).map(([key,n])=>[key,n*quantity])))))));n.append(card);
    }
  }else{
    n.append(el('p','收获、采集、制作和交付订单都能积累经验。作物不会枯萎，订单也不会过期。'));
    for(const[id,crop]of Object.entries(CROPS))n.append(entry(crop.name+' · 累计收获 '+(world.progress?.harvests?.[id]||0),growText(crop)+' · 种子 '+crop.buy+' 金币 → 每份收获 '+crop.sell+' 金币'+(farmRank(world)<crop.rank?' · Lv'+crop.rank+' 解锁':'')));
  }
  return n;
}
export function shopPanel({world,canPlay,reach,send,travel,section,change,furniture}){
  const n=el('div'),close=reach({x:14,y:16},2.6);n.append(el('h2','种子铺'));
  n.append(tabs([['orders','订单'],['seeds','种子'],['furniture','家具'],['sell','卖出']],section,change));if(!close)n.append(button('走到种子铺',()=>travel('shop'),canPlay));
  if(section==='orders'){
    n.append(el('p','订单没有截止时间，交付一张就会有下一张。两个人的共享背包都算数。'));
    for(const order of world.progress?.orders||[]){const card=entry(order.name,costText(order.items));card.append(el('p','报酬 '+order.coins+' 金币 · '+order.xp+' 经验'));for(const[key,amount]of Object.entries(order.items))card.append(el('p','背包里 '+(world.inventory[key]||0)+' / '+amount+' '+itemName(key)));card.append(button('交付订单',()=>send('deliver',{order:order.id}),canPlay&&close&&affordable(world,order.items)));n.append(card);}
  }else if(section==='seeds'){
    for(const[id,crop]of Object.entries(CROPS)){const locked=farmRank(world)<crop.rank;n.append(entry(crop.name,growText(crop)+' · '+(locked?'家园 Lv'+crop.rank+' 解锁':'背包 '+(world.inventory['seed:'+id]||0)+' 颗'),...([1,5].map(quantity=>button('买 '+quantity+' 颗 · '+crop.buy*quantity+' 金币',()=>send('buy',{item:'seed:'+id,quantity}),canPlay&&close&&!locked&&world.coins>=crop.buy*quantity)))));}
  }else if(section==='furniture')for(const[id,f]of Object.entries(furniture))n.append(entry(f.name,f.price+' 金币',button('买一件',()=>send('buy',{item:'furniture:'+id}),canPlay&&close&&world.coins>=f.price)));
  else{
    let count=0;for(const[key,quantity]of Object.entries(world.inventory)){const price=salePrice(key);if(price&&quantity){count++;n.append(entry(itemName(key)+' × '+quantity,'每份 '+price+' 金币',button('卖出一份',()=>send('sell',{item:key,quantity:1}),canPlay&&close),button('卖出全部 · '+quantity*price+' 金币',()=>send('sell',{item:key,quantity}),canPlay&&close)));}}if(!count)n.append(el('p','还没有可卖的收获。'));
  }
  return n;
}
