import { FLOWER_CROPS, FRESH_FLOWERS, BOUQUETS, FLOWER_BENCH } from './village-spaces.mjs?v=nemophila-1';
import { personalItem, visibleStock } from './window-garden.mjs?v=nemophila-1';
import { SHOP } from './village-layout.mjs?v=east-road-20261213';
import { icon } from './ui-icons.mjs?v=fishbook-20261212';
import { CROPS, SEEDS, RECIPES, PROJECTS, WORKBENCH, farmRank, rankThreshold, upgrade, itemName, salePrice, affordable, projectQuote, projectProgress, projectTarget, mealBonusName, mealBonusUses, canEatMeal, mealDescription } from './homestead.mjs?v=nemophila-1';
import { el, control, uiState, collection, overview, costs, hero, metric, harvestBonus, fishingBonus, quantity, notice } from './pocket-ui.mjs?v=nemophila-1';
import { itemArt, menuIcon } from './item-icons.mjs?v=nemophila-1';

export const growText=crop=>(crop.minutes<1?Math.round(crop.minutes*60)+' 秒':crop.minutes+' 分钟')+(crop.repeat?'，连采 '+(crop.repeat+1)+' 轮':'');
const actions=(...nodes)=>{const n=el('div',null,'pocket-actions');n.append(...nodes);return n;};
const stats=(...nodes)=>{const n=el('div',null,'pocket-stats');n.append(...nodes);return n;};
const hintTitle=text=>el('h4',text,'pocket-section-title');
const multiple=(cost,n)=>Object.fromEntries(Object.entries(cost).map(([key,value])=>[key,value*n]));
const root=()=>el('div',null,'pocket-content');
const available=(world,key)=>key==='coins'?world.coins:world.inventory[key]||0;
const recipeHint=(id,recipe)=>recipe.servings?mealDescription(recipe):id==='compost'?'用于生长中的作物：时间减少 25%，收获多 1 份。':recipe.output.startsWith('furniture:')?'制作后收进背包，可在小屋摆放。':'建造家园的基础材料。';
const classify=key=>key.startsWith('seed:')?'seeds':key.startsWith('furniture:')?'furniture':key.startsWith('meal:')?'meals':/^(crop|fish|rare|fruit|flower):/.test(key)?'harvest':'materials';
export { uiState };

export function growthPanel(world){
 const n=root(),rank=farmRank(world),next=rankThreshold(rank+1);n.append(overview(world),notice('下一级还需 '+(next-world.progress.xp)+' 经验。收获、采集、制作和订单都能积累经验。'));return n;
}
export function constructionPanel({world,canPlay,reach,send,travel,projectId,site}){
 const n=root(),active=world.progress?.project;
 if(active){
  const close=reach(projectTarget(world),active.id==='house'?4:3),percent=Math.round(projectProgress(active)*100);
  n.append(hero('project:'+active.id,PROJECTS[active.id].name,'两个人一起投入，集齐后自动建成。'));
  const heading=el('div',null,'pocket-build-progress');heading.append(el('strong','合建 '+percent+'%'));
  const meter=el('progress');meter.max=100;meter.value=percent;meter.setAttribute('aria-label','合建材料进度');heading.append(meter);n.append(heading);
  n.append(costs(world,active.cost,{paid:active.paid,contribute:key=>send('contribute',{material:key}),enabled:canPlay&&close,prefix:'已投入'}));
  const some=Object.entries(active.cost).some(([key,n])=>(active.paid[key]||0)<n&&available(world,key)>0);
  n.append(close?control('投入材料',()=>send('contribute'),{enabled:canPlay&&some,key:'project:contribute',icon:'plus',primary:true}):control('去施工地点',()=>travel('project'),{enabled:canPlay,key:'project:travel',icon:'arrow',primary:true}));
  const contributions=el('div',null,'pocket-contributors');
  for(const[id,items]of Object.entries(active.contributions)){
   const row=el('div');row.append(el('span',id==='362587048'?'Ella':'Blair'));
   for(const[key,count]of Object.entries(items)){const chip=el('span',null,'pocket-contribution');chip.append(itemArt(key),el('span',String(count)));chip.title=itemName(key)+' '+count;row.append(chip);}contributions.append(row);
  }
  n.append(contributions,control('收起蓝图，退回材料',()=>send('cancel-project'),{enabled:canPlay&&close,key:'project:cancel',icon:'repeat'}));return n;
 }
 if(!projectId)return n;const quote=projectQuote(world,projectId,site);if(!quote)return n;
 n.append(hero('project:'+projectId,quote.name,quote.description),hintTitle('所需材料'),costs(world,quote.cost));
 if(quote.reason)n.append(notice(quote.reason));
 const target=projectId==='house'?[{x:7.5,y:8.7},{x:14.5,y:7.7},{x:6.5,y:21.7}][site]:projectId==='cottage'?projectTarget({...world,progress:{...world.progress,project:{id:'cottage'}}}):WORKBENCH;
 n.append(control('展开蓝图',()=>send('start-project',{project:projectId,...(site!=null?{site}:{})}),{enabled:canPlay&&!quote.reason&&Boolean(target)&&reach(target,projectId==='house'?4:3),key:'project:start:'+projectId,icon:'projects',primary:true}));return n;
}

export function workbenchPanel(options){
 const {world,canPlay,reach,send,travel,section,change,state,refresh}=options,close=reach(WORKBENCH,2.8),rank=farmRank(world),active=world.progress?.project;
 let items=[];
 if(section==='projects'){
  items=Object.entries(PROJECTS).filter(([id])=>id==='house'?!world.house.level:id==='cottage'?world.house.level===1:true).map(([id,def])=>{
   const quote=projectQuote(world,id),done=quote.level>quote.max;
   return {key:id,art:'project:'+id,title:def.name,count:def.max>1?Math.min(quote.level-1,def.max)+'/'+def.max:null,state:active?.id===id?'active':done?'done':rank<def.rank||def.house&&!world.house.level?'locked':'',meta:active?.id===id?Math.round(projectProgress(active)*100)+'%':done?'已建成':def.max>1?'升级 '+quote.level:'蓝图'};
  });
 }else if(section==='recipes')items=Object.entries(RECIPES).map(([id,r])=>({key:id,art:r.output,title:r.name,count:world.inventory[r.output]||0,state:rank<r.rank||r.kitchen&&!upgrade(world,'kitchen')?'locked':'',meta:'×'+r.count}));
 else items=Object.entries(CROPS).map(([id,c])=>({key:id,art:'crop:'+id,title:c.name,count:world.progress.harvests[id]||0,state:rank<c.rank?'locked':'',meta:growText(c),metaIcon:'clock'}));
 return collection({id:'workbench',title:'工具台',world,categories:[['projects','建造'],['recipes','制作'],['journal','图鉴']],section,change,items,state,refresh,detail:item=>{
  const n=root(),id=item.key;
  if(section==='projects'){
   const def=PROJECTS[id],quote=projectQuote(world,id);
   if(active?.id===id){n.append(constructionPanel(options));return n;}
   const description=id==='kitchen'?'给小屋添一处炉灶和橱柜。建好后，走近炉灶就能做便当。':def.description;
   n.append(hero('project:'+id,def.name,description));
   if(item.state==='done'){n.append(notice(id==='kitchen'?'已建成。进小屋后，厨房就在右侧墙边。':'已建成，两个人都能使用。'));return n;}
   n.append(hintTitle('所需材料'),costs(world,quote.cost));
   if(id==='house'||id==='cottage'){
    n.append(control(id==='house'?'去空地建造':'去家门口扩建',()=>travel('home'),{enabled:canPlay&&!active,key:'workbench:home',icon:'arrow',primary:true}));return n;
   }
   const reason=quote.reason||(active?'先完成当前合建蓝图。':'');if(reason)n.append(notice(reason));
   n.append(close?control('展开蓝图',()=>send('start-project',{project:id}),{enabled:canPlay&&!reason,key:'workbench:start:'+id,icon:'projects',primary:true}):control('走到工具台',()=>travel('workbench'),{enabled:canPlay,key:'workbench:travel',icon:'arrow',primary:true}));
  }else if(section==='recipes'){
   const recipe=RECIPES[id],reason=rank<recipe.rank?'家园 Lv'+recipe.rank+' 解锁。':recipe.kitchen&&!upgrade(world,'kitchen')?'先合建小厨房。':'';
   n.append(hero(recipe.output,recipe.name,recipeHint(id,recipe)));
   const q=quantity(state,'craft:'+id,10,refresh);n.append(q.node,hintTitle('所需材料'),costs(world,multiple(recipe.cost,q.value)));
   if(reason)n.append(notice(reason));else if(!affordable(world,multiple(recipe.cost,q.value)))n.append(notice('材料不足，先去收集一些。'));
   n.append(close?control('制作 ×'+(recipe.count*q.value),()=>send('craft',{recipe:id,quantity:q.value}),{enabled:canPlay&&!reason&&affordable(world,multiple(recipe.cost,q.value)),key:'workbench:craft:'+id,icon:'recipes',primary:true}):control('走到工具台',()=>travel('workbench'),{enabled:canPlay,key:'workbench:travel',icon:'arrow',primary:true}));
  }else{
   const crop=CROPS[id];n.append(hero('crop:'+id,crop.name,crop.repeat?'收获后会再长 '+crop.repeat+' 轮，无需重新播种。':'浇水后开始生长，成熟后一直等你来收。'),stats(metric('clock','生长',growText(crop)),metric('coin','种子单价',crop.buy),metric('coin','售价',crop.sell),metric('harvest','已收获',world.progress.harvests[id]||0)));
   if(rank<crop.rank)n.append(notice('家园 Lv'+crop.rank+' 解锁。'));
  }
  return n;
 }});
}

function marketPrice(world,key,title,price){
 const label=key.startsWith('seed:')?title+'种子':title;
 return personalItem(world,key)
  ? {meta:price+' 花券',accessibleName:label+'，单价 '+price+' 花券'}
  : {meta:price,metaIcon:'coin',accessibleName:label};
}
const canBuyFlower=(world,key)=>Object.hasOwn(FRESH_FLOWERS,key)&&(!world.localGarden||!world.flowerGarden||personalItem(world,key));
const priceMetric=(local,label,amount)=>local?metric('seeds',label,amount+' 花券'):metric('coin',label,amount);

export function shopPanel(options){
 const {world,canPlay,reach,send,travel,section,change,furniture,state,refresh,flowerShop,back,busy}=options;
 const close=flowerShop?reach(FLOWER_BENCH):reach(SHOP,2.6),rank=farmRank(world),stock=visibleStock(world);
 let items=[];
 if(section==='orders')items=(world.progress?.orders||[]).map(order=>({key:'order:'+order.slot,art:Object.keys(order.items)[0],title:order.name,count:Object.values(order.items)[0],meta:order.coins,metaIcon:'coin',state:affordable(world,order.items)?'ready':''}));
 else if(section==='seeds')items=Object.entries(flowerShop?FLOWER_CROPS:SEEDS).map(([id,c])=>{
  const key='seed:'+id;
  return {key,title:c.name,count:stock[key]||0,state:rank<c.rank?'locked':'',...marketPrice(world,key,c.name,c.buy)};
 });
 else if(section==='flowers')items=Object.entries(FRESH_FLOWERS).filter(([key])=>canBuyFlower(world,key)).map(([key,f])=>({
  key,title:f.name,count:stock[key]||0,...marketPrice(world,key,f.name,f.buy),
 }));
 else if(section==='furniture')items=Object.entries(furniture).filter(([,def])=>def.price>0).map(([id,f])=>({key:'furniture:'+id,title:f.name,count:world.inventory['furniture:'+id]||0,meta:f.price,metaIcon:'coin'}));
 else items=Object.entries(stock).filter(([key,count])=>count>0&&salePrice(key)>0).map(([key,count])=>({
  key,title:itemName(key),count,...marketPrice(world,key,itemName(key),salePrice(key)),
 }));
 const footer=flowerShop?actions(control('返回花艺工作台',back,{key:'flower-shop:back',icon:'home'})):null;
 if(footer)footer.classList.add('pocket-footer');
 return collection({id:flowerShop?'flower-shop':'shop',title:flowerShop?'购买花种':'种子铺',world,footer,
  categories:flowerShop?[]:[['orders','订单'],['seeds','种子'],['flowers','鲜花','harvest'],['furniture','家具'],['sell','卖出']],
  section,change,items,state,refresh,detail:item=>{
  const n=root(),[kind,id]=item.key.split(':');
  if(section==='orders'){
   const order=world.progress.orders.find(o=>o.slot===Number(id)),ready=affordable(world,order.items);
   n.append(hero(item.art,order.name,'交付后会收到下一张，不限时间。'),hintTitle('订单需要'),costs(world,order.items),stats(metric('coin','报酬',order.coins),metric('xp','经验',order.xp)));
   if(!ready)n.append(notice('背包里还缺一些物品。'));
   n.append(close?control('交付订单',()=>send('deliver',{order:order.id}),{enabled:canPlay&&ready,key:'shop:deliver:'+order.slot,icon:'check',primary:true}):control('走到种子铺',()=>travel('shop'),{enabled:canPlay,key:'shop:travel',icon:'arrow',primary:true}));return n;
  }
  const crop=SEEDS[id],selling=section==='sell',local=personalItem(world,item.key);
  const price=selling?salePrice(item.key):kind==='seed'?crop.buy:kind==='flower'?FRESH_FLOWERS[item.key].buy:furniture[id].price;
  const locked=kind==='seed'&&rank<crop.rank, balance=local?world.localGarden.tickets:world.coins;
  const enabled=canPlay&&!busy&&!(local&&world.localGarden.unavailable);
  let note='把这次收获，换成下一次期待。';
  if(kind==='seed')note=growText(crop)+(Object.hasOwn(CROPS,id)?'，成熟后不会枯萎。':local?(world.flowerGarden?'，种在靠窗的本机花圃。':'，种在靠窗或石子路旁的本机花圃。'):'，种在花艺小屋的共享花圃里。');
  if(kind==='furniture')note='买好后收进共享背包，回小屋摆放。';
  if(section==='flowers')note=id==='nemophila'?'浅蓝色花瓣，白色花心。想亲手种一片，可以选下方的花种。':'买好就能带到花艺工作台扎花束。';
  n.append(hero(item.key,item.title+(kind==='seed'?'种子':''),note));
  const q=quantity(state,'shop:'+section+':'+item.key,selling?item.count:20,refresh),total=price*q.value;
  const summary=stats(metric('bag','拥有',stock[item.key]||0),priceMetric(local,selling?'获得':'合计',total));
  if(local)summary.append(metric('seeds','本机花券',balance));
  n.append(q.node,summary);
  if(local&&world.localGarden.unavailable)n.append(notice('请允许网站存储后再试。'));
  else if(locked)n.append(notice('家园 Lv'+crop.rank+' 解锁。'));
  else if(!selling&&balance<total)n.append(notice(local?'花券不足，去「卖出」换些花券吧。':'兔兔币不足。'));
  if(!close)n.append(flowerShop?notice('走近花艺工作台就能购买。')
   :control('走到种子铺',()=>travel('shop'),{enabled:canPlay,key:'shop:travel',icon:'arrow',primary:true}));
  else if(selling)n.append(actions(control('卖出 ×'+q.value,()=>send('sell',{item:item.key,quantity:q.value}),{enabled,key:'shop:sell:'+item.key,icon:'sell',primary:true}),control('全部卖出',()=>send('sell',{item:item.key,quantity:item.count}),{enabled,key:'shop:sell-all:'+item.key})));
  else n.append(control('购买 ×'+q.value,()=>send('buy',{item:item.key,quantity:q.value}),{enabled:enabled&&!locked&&balance>=total,key:'shop:buy:'+item.key,icon:'bag',primary:true}));
  if(section==='flowers')n.append(control('看看'+item.title+'种子',()=>{state.selected.seeds='seed:'+id;change('seeds');},{key:'shop:seeds:'+id,icon:'seeds'}));
  if(!flowerShop&&kind==='seed'&&canBuyFlower(world,'flower:'+id))n.append(control('看看'+item.title+'鲜花',()=>{state.selected.flowers='flower:'+id;change('flowers');},{key:'shop:flowers:'+id,icon:'harvest'}));
  if(local)n.append(notice('花券和花篮只保存在当前浏览器。卖出本机鲜花可获得花券。'));
  return n;
 }});
}

export function bagPanel({world,canPlay,state,refresh,section,change,furniture,preferredSeed,chooseSeed,send,travel,inside,place,help,fishGuide}){
 const items=Object.entries(visibleStock(world)).filter(([key,n])=>n>0&&(section==='all'||classify(key)===section)).map(([key,count])=>{
  const [kind,id]=key.split(':');return {key,count,accessibleName:kind==='seed'?itemName(key):null,title:kind==='furniture'?furniture[id]?.name||id:kind==='seed'?SEEDS[id]?.name:itemName(key),state:kind==='seed'&&preferredSeed===id?'preferred':''};
 });
 const footer=actions(control('工具台',()=>travel('workbench'),{enabled:canPlay,icon:'projects',key:'bag:workbench'}),control('种子铺',()=>travel('shop'),{enabled:canPlay,icon:'shop',key:'bag:shop'}),control('小手册',help,{icon:'journal',key:'bag:help'}));footer.classList.add('pocket-footer');
 if(fishGuide){
  const guide=control('鱼类图鉴',()=>fishGuide(),{key:'bag:fishbook'});
  guide.prepend(icon('fishbook'));footer.prepend(guide);footer.classList.add('has-fishbook');
 }
 return collection({id:'bag',title:'我们的背包',world,categories:[['all','全部'],['seeds','种子'],['harvest','收获'],['materials','材料'],['meals','料理'],['furniture','家具']],section,change,items,state,refresh,footer,detail:item=>{
  const n=root(),[kind,id]=item.key.split(':'),recipe=RECIPES[id];
  let description=kind==='rare'?'稀有款 · 只供收藏，可以放入小屋水族箱。':kind==='seed'?(Object.hasOwn(CROPS,id)?'浇水后开始生长，成熟后一直等你来收。':'带去花艺小屋，在空花圃播种。'):kind==='furniture'?'两个人的小屋，慢慢摆成喜欢的样子。':kind==='meal'?recipeHint(id,recipe):kind==='fruit'?'果园采下的水果，可以用来制作拼盘和果酱。':kind==='flower'?(id==='nemophila'?'浅蓝色的粉蝶花，可以在种子铺卖出。':Object.hasOwn(BOUQUETS,id)?'可以带到花艺工作台写留言送给对方，也可以在种子铺出售。':'可以带到花艺工作台扎花束。'):kind==='crop'||kind==='fish'?'可以出售或交付订单，部分食材还能用来烹饪。':item.key==='supply:compost'?recipeHint('compost',RECIPES.compost):'合建和制作时，会从共享背包中取用。';
  n.append(hero(item.key,item.title+(kind==='seed'?'种子':''),description),stats(metric('bag','拥有',item.count)));
  if(personalItem(world,item.key))n.append(notice('保存在当前浏览器的本机花篮里。'));
  if(kind==='seed'){
   n.append(stats(metric('clock','生长',growText(SEEDS[id]))));
   if(Object.hasOwn(CROPS,id))n.append(control(preferredSeed===id?'已设为常用':'设为常用种子',()=>chooseSeed(id),{enabled:canPlay&&preferredSeed!==id,key:'bag:seed:'+id,icon:preferredSeed===id?'check':'seeds',primary:true}));
  }else if(kind==='rare'){
   if(fishGuide)n.append(control('查看水族箱',()=>fishGuide(id,true,true),{key:'bag:tank:'+id,primary:true}));
  }else if(kind==='meal'){
   const charges=mealBonusUses(world,recipe),fishing=recipe.effect==='rare-fish';n.append((fishing?fishingBonus:harvestBonus)(charges));
   const ready=canEatMeal(world,recipe);
   if(!ready)n.append(notice(!upgrade(world,'kitchen')?'先合建小厨房。':fishing?'稀有鱼加成最多保留 12 次，先钓几条鱼再食用。':'先消耗一些收获加成次数，再食用下一份料理。'));
   n.append(control('食用 · '+mealBonusName(recipe)+' +'+recipe.servings+' 次',()=>send('eat',{meal:id}),{enabled:canPlay&&ready,key:'bag:eat:'+id,icon:'meals',primary:true}));
  }else if(kind==='furniture'){
   const f=furniture[id];n.append(metric('home','占地',f.w+' × '+f.h));
   n.append(control(inside?'摆放家具':'去小屋摆放',()=>inside?place(id):travel('home'),{enabled:canPlay,key:'bag:place:'+id,icon:'furniture',primary:true}));
  }else if(salePrice(item.key))n.append(stats(priceMetric(personalItem(world,item.key),'售价',salePrice(item.key))),control('去种子铺',()=>travel('shop'),{enabled:canPlay,key:'bag:sell:'+item.key,icon:'shop'}));
  else n.append(control('去工具台',()=>travel('workbench'),{enabled:canPlay,key:'bag:use:'+item.key,icon:'projects'}));
  if(fishGuide&&(kind==='fish'||kind==='rare'))n.append(control('查看图鉴',()=>fishGuide(id,kind==='rare'),{key:'bag:guide:'+id,icon:'journal'}));
  return n;
 }});
}
