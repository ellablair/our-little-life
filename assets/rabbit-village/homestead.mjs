import { SHOP, WORKBENCH } from './village-layout.mjs?v=east-road-20261213';
export { WORKBENCH } from './village-layout.mjs?v=east-road-20261213';
// Shared catalogue and progression rules. The server owns all costs, rewards and timers.
import { FLOWER_CROPS, SPACE_ITEMS, prepareFlowerBeds } from './village-spaces.mjs?v=rain-garden-1';
import { atKitchen } from './cottage-layout.mjs';
export const CROPS={
  carrot:{name:'胡萝卜',minutes:2,buy:2,sell:5,rank:1,xp:4},
  lettuce:{name:'生菜',minutes:6,buy:4,sell:10,rank:1,xp:6},
  tomato:{name:'番茄',minutes:15,buy:8,sell:22,rank:1,xp:9},
  radish:{name:'小萝卜',minutes:.5,buy:1,sell:2,rank:1,xp:3},
  potato:{name:'土豆',minutes:3,buy:3,sell:8,rank:2,xp:5},
  corn:{name:'玉米',minutes:5,buy:5,sell:13,rank:2,xp:6},
  strawberry:{name:'草莓',minutes:8,buy:10,sell:12,rank:3,xp:7,regrow:2,repeat:2},
  pumpkin:{name:'南瓜',minutes:25,buy:12,sell:38,rank:4,xp:12},
};
export const SEEDS = { ...CROPS, ...FLOWER_CROPS };
import { FISH, migrateFishing, RARE_BONUS_USES, RARE_BONUS_LIMIT, RARE_CHANCE, RARE_BONUS_CHANCE } from './fish-species.mjs?v=soup-20261213';
export { FISH };
export const PROJECTS={
  house:{name:'搭起我们的小屋',cost:{coins:30,wood:20,stone:10},max:1,rank:1,description:'可以进屋、布置家具和切换 3D，并开放花艺小屋和四季果园。'},
  cottage:{name:'扩建小屋',cost:{coins:100,wood:40,stone:25},max:1,rank:1,house:1,description:'更宽敞的房间，原来的家具保留。'},
  beds:{name:'拓展菜园',cost:{coins:25,'material:plank':4,stone:6},max:2,rank:2,description:'每次增加 4 块菜地，最多 20 块。'},
  tools:{name:'升级工具架',cost:{coins:25,'material:plank':3,stone:5},max:2,rank:1,description:'每级让每次采集多 1 份材料；满级后材料补充更快。'},
  irrigation:{name:'铺设灌溉',cost:{coins:65,'material:plank':6,'material:glass':3},max:1,rank:2,description:'新播种的作物自动浇水，也浇好当前干燥的菜地。'},
  kitchen:{name:'布置小厨房',cost:{coins:60,'material:plank':6,stone:10},max:1,rank:2,house:1,description:'解锁烹饪，食用料理获得收获加成，每次收菜多得 1 份，两人共享次数。'},
  greenhouse:{name:'建造育苗温床',cost:{coins:150,'material:plank':12,'material:glass':10},max:1,rank:4,house:1,description:'在道路东侧建造育苗温床，新一轮作物的生长时间缩短 20%。'},
};
export const RECIPES={
  plank:{name:'木板',cost:{wood:3},output:'material:plank',count:1,rank:1},
  glass:{name:'玻璃',cost:{stone:3},output:'material:glass',count:1,rank:2},
  compost:{name:'堆肥',cost:{'crop:radish':2,wood:1},output:'supply:compost',count:3,rank:1},
  chair:{name:'靠背椅',cost:{'material:plank':3,stone:1},output:'furniture:chair',count:1,rank:2},
  table:{name:'小木桌',cost:{'material:plank':5,stone:2},output:'furniture:table',count:1,rank:2},
  shelf:{name:'故事书架',cost:{'material:plank':7,stone:2},output:'furniture:shelf',count:1,rank:3},
  stew:{name:'田园炖菜',cost:{'crop:carrot':2,'crop:potato':1},output:'meal:stew',count:1,rank:2,kitchen:true,sell:26,servings:4},
  salad:{name:'双人沙拉',cost:{'crop:lettuce':2,'crop:tomato':1},output:'meal:salad',count:1,rank:2,kitchen:true,sell:55,servings:6},
  berryjam:{name:'草莓果酱',cost:{'crop:strawberry':3},output:'meal:berryjam',count:1,rank:3,kitchen:true,sell:48,servings:6},
  fruitplate:{name:'四季水果拼盘',cost:{'fruit:apple':1,'fruit:pear':1},output:'meal:fruitplate',count:1,rank:2,kitchen:true,sell:16,servings:3},
  orchardjam:{name:'苹果梨果酱',cost:{'fruit:apple':2,'fruit:pear':1},output:'meal:orchardjam',count:1,rank:2,kitchen:true,sell:23,servings:4},
  starsoup:{name:'星鳞玉米浓汤',cost:{'crop:corn':2,'crop:potato':1,'fish:minnow':1},output:'meal:starsoup',count:1,rank:3,kitchen:true,sell:52,servings:RARE_BONUS_USES,effect:'rare-fish'},
};
export const mealBonusName = recipe => recipe.effect==='rare-fish'?'稀有鱼加成':'收获加成';
export const mealBonusUses = (world,recipe) => world.progress[recipe.effect==='rare-fish'?'rareFishCatches':'mealHarvests']||0;
export const canEatMeal = (world,recipe) => Boolean(upgrade(world,'kitchen'))&&(recipe.effect==='rare-fish'?mealBonusUses(world,recipe)+recipe.servings<=RARE_BONUS_LIMIT:mealBonusUses(world,recipe)<12);
export const mealDescription = recipe => recipe.effect==='rare-fish'
  ? '食用后，接下来 '+recipe.servings+' 次成功钓获，稀有款概率从 '+RARE_CHANCE*100+'% 提高到 '+RARE_BONUS_CHANCE*100+'%。两人共享，空竿不消耗。'
  : '收获加成 '+recipe.servings+' 次，两人共享。每次收菜多得 1 份。';
const labels={wood:'木头',stone:'石头',coins:'兔兔币','material:plank':'木板','material:glass':'玻璃','supply:compost':'堆肥'};
export function itemName(key){const [kind,id]=key.split(':');return labels[key]||SPACE_ITEMS[key]?.name||(kind==='seed'&&Object.hasOwn(SEEDS,id)?SEEDS[id].name+'种子':kind==='crop'?CROPS[id]?.name:kind==='fish'?FISH[id]?.name:kind==='rare'?FISH[id]?.rareName:kind==='meal'?RECIPES[id]?.name:null)||key;}
export function salePrice(key){const[kind,id]=key.split(':');return SPACE_ITEMS[key]?.sell||(kind==='crop'?CROPS[id]:kind==='fish'?FISH[id]:kind==='meal'?RECIPES[id]:null)?.sell||0;}
export const rankThreshold=level=>(level-1)*level*12;
export function farmRank(world){return Math.floor((Math.sqrt(1+(world.progress?.xp||0)/3)-1)/2)+1;}
export const upgrade=(world,id)=>world.progress?.upgrades?.[id]||0;
export const cropDuration=plot=>plot.durationMs||CROPS[plot.crop]?.minutes*60000||0;
export const cropReady=(plot,now)=>Boolean(plot.crop&&plot.wateredAt!=null&&now>=plot.wateredAt+cropDuration(plot));
export const affordable=(world,cost)=>Object.entries(cost).every(([key,n])=>(key==='coins'?world.coins:world.inventory[key]||0)>=n);
export const costText=cost=>Object.entries(cost).map(([key,n])=>itemName(key)+' '+n).join('、');
export function grantXp(world,amount){const before=farmRank(world);world.progress.xp+=amount;world.coins+=(farmRank(world)-before)*10;}
export function orderFor(world,slot,cycle=0){
  const crops=Object.keys(CROPS).filter(id=>CROPS[id].rank<=farmRank(world)),round=cycle+slot*3;
  let key=slot===0?'crop:'+['radish','carrot','lettuce'][cycle%3]:slot===1?'fish:'+['minnow','carp','perch'][cycle%3]:'crop:'+crops[round%crops.length];
  if(slot===2&&cycle%3===2&&upgrade(world,'kitchen'))key='meal:'+['stew','salad'][cycle%2];
  const quantity=key.startsWith('meal:')?1:1+(round%3),price=salePrice(key);
  return {id:slot+':'+cycle,slot,cycle,name:['野餐篮','湖畔小单','厨房来信'][slot],items:{[key]:quantity},coins:Math.ceil(price*quantity*1.4)+3,xp:8+quantity*2};
}
export function migrateWorld(saved){
  if(!saved||![1,2].includes(saved.version))throw new Error('Unsupported saved world version');
  const world=structuredClone(saved);
  if(!world.inventory||!world.house||!Array.isArray(world.plots)||!Number.isSafeInteger(world.coins)||world.coins<0||Object.values(world.inventory).some(n=>!Number.isSafeInteger(n)||n<0))throw new Error('Invalid saved world');
  if(world.version===1){
    world.progress={xp:world.house.level>1?72:world.house.level?24:0,upgrades:{},harvests:{},orders:[],completedOrders:0,mealHarvests:0,project:null,started:false};
    world.inventory['seed:radish']??=6;world.version=2;
  }
  if(!world.progress||!Number.isSafeInteger(world.progress.xp)||world.progress.xp<0||!Array.isArray(world.progress.orders))throw new Error('Invalid progression save');
  if(!world.progress.orders.length)world.progress.orders=[0,1,2].map(slot=>orderFor(world,slot));
  migrateFishing(world);
  if (world.flowerBeds || (world.house.level && Object.values(world.players).some(player => player.zone === 'flower-house'))) prepareFlowerBeds(world);
  return world;
}
export function projectQuote(world,id,site){
  if(!Object.hasOwn(PROJECTS,id))return null;const def=PROJECTS[id];
  const level=(id==='house'?world.house.level>0?1:0:id==='cottage'?world.house.level>1?1:0:upgrade(world,id))+1;
  const reason=level>def.max?'已经完成':farmRank(world)<def.rank?'家园 Lv'+def.rank+' 解锁':def.house&&world.house.level<def.house?'先搭好小屋':id==='house'&&(!Number.isInteger(site)||site<0||site>2)?'先选择小屋空地':'';
  return {...def,id,level,site,cost:Object.fromEntries(Object.entries(def.cost).map(([key,n])=>[key,n*level])),reason};
}
export function projectTarget(world){
  const project=world.progress?.project;if(!project)return WORKBENCH;
  if(project.id==='house'){const sites=[{x:5,y:4},{x:12,y:3},{x:4,y:17}],s=sites[project.site];return{x:s.x+2.5,y:s.y+4.7};}
  if(project.id==='cottage'){const sites=[{x:5,y:4},{x:12,y:3},{x:4,y:17}],s=sites[world.house.site];return{x:s.x+2.5,y:s.y+4.7};}
  return WORKBENCH;
}
export function projectProgress(project){if(!project)return 0;return Object.entries(project.cost).reduce((sum,[key,n])=>sum+Math.min(1,(project.paid[key]||0)/n),0)/Object.keys(project.cost).length;}
function finishProject(world,now){
  const project=world.progress.project;
  if(project.id==='house'){world.house.site=project.site;world.house.level=1;}
  else if(project.id==='cottage')world.house.level=2;
  else world.progress.upgrades[project.id]=project.level;
  if(project.id==='beds')for(let i=0;i<4;i++)world.plots.push({x:5+i,y:13+project.level,crop:null,wateredAt:null});
  if(project.id==='irrigation')for(const plot of world.plots)if(plot.crop&&plot.wateredAt==null){plot.wateredAt=now;plot.durationMs??=Math.round(CROPS[plot.crop].minutes*60000*(upgrade(world,'greenhouse')?.8:1));}
  grantXp(world,20+project.level*5);world.progress.project=null;
}
const requireThat=(value,message)=>{if(!value)throw new Error(message);};
export function applyHomestead(world,actor,input,{near,add,pay,now}){
  const progress=world.progress;
  switch(input.action){
    case 'start-project':{
      requireThat(!progress.project,'先完成或收起当前蓝图。');const quote=projectQuote(world,input.project,input.site);
      requireThat(quote&&!quote.reason,quote?.reason||'蓝图不存在。');
      const provisional={id:quote.id,level:quote.level,site:quote.site,cost:quote.cost,paid:{},contributions:{}};
      progress.project=provisional;near(projectTarget(world),quote.id==='house'?4:3);break;
    }
    case 'contribute':{
      const project=progress.project;requireThat(project,'还没有施工中的蓝图。');near(projectTarget(world),project.id==='house'?4:3);
      requireThat(input.material==null||Object.hasOwn(project.cost,input.material),'蓝图不需要这种材料。');
      let count=0;const contribution=project.contributions[actor]||{};
      for(const[key,n]of Object.entries(project.cost)){
        if(input.material!=null&&input.material!==key)continue;
        const amount=Math.min(n-(project.paid[key]||0),key==='coins'?world.coins:world.inventory[key]||0);
        if(amount>0){pay({[key]:amount});project.paid[key]=(project.paid[key]||0)+amount;contribution[key]=(contribution[key]||0)+amount;count+=amount;}
      }
      requireThat(count>0,'先收集一些还缺的材料，再来一起搭建。');project.contributions[actor]=contribution;
      if(Object.entries(project.cost).every(([key,n])=>project.paid[key]>=n))finishProject(world,now);break;
    }
    case 'cancel-project':{
      requireThat(progress.project,'还没有施工中的蓝图。');near(projectTarget(world),4);
      for(const[key,n]of Object.entries(progress.project.paid)){if(key==='coins')world.coins+=n;else add(key,n);}progress.project=null;break;
    }
    case 'craft':{
      const recipe=Object.hasOwn(RECIPES,input.recipe)?RECIPES[input.recipe]:null,quantity=input.quantity??1;
      requireThat(recipe&&Number.isInteger(quantity)&&quantity>=1&&quantity<=10,'请选择有效的制作数量。');
      requireThat(farmRank(world)>=recipe.rank,'家园等级还不够，收获和完成订单可以成长。');requireThat(!recipe.kitchen||upgrade(world,'kitchen'),'先完成小厨房蓝图。');
      if(recipe.kitchen&&world.players[actor].zone==='inside')requireThat(atKitchen(world,actor),'走近小厨房再做便当吧。');
      else near(WORKBENCH,2.8);
      pay(Object.fromEntries(Object.entries(recipe.cost).map(([key,n])=>[key,n*quantity])));add(recipe.output,recipe.count*quantity);grantXp(world,quantity);if(recipe.effect==='rare-fish')progress.fishingCuisineStarted=true;break;
    }
    case 'fertilize':{
      requireThat(Number.isInteger(input.plot)&&world.plots[input.plot],'菜地不存在。');const plot=world.plots[input.plot];near(plot,2.2);
      requireThat(plot.crop&&plot.wateredAt!=null&&!plot.fertilized&&!cropReady(plot,now),'选择正在生长、还没有施肥的作物。');pay({'supply:compost':1});plot.durationMs=Math.round(cropDuration(plot)*.75);plot.fertilized=true;break;
    }
    case 'deliver':{
      near(SHOP,2.6);const order=progress.orders.find(order=>order.id===input.order);requireThat(order,'这张订单已经交付，请看看新的订单。');
      pay(order.items);world.coins+=order.coins;grantXp(world,order.xp);progress.completedOrders++;progress.orders[order.slot]=orderFor(world,order.slot,order.cycle+1);break;
    }
    case 'eat':{
      const meal=RECIPES[input.meal];requireThat(meal?.servings&&upgrade(world,'kitchen'),'先在小厨房做好便当。');
      requireThat(canEatMeal(world,meal),meal.effect==='rare-fish'?'稀有鱼加成最多保留 12 次，先钓几条鱼再食用。':'收获加成次数较多，先收菜消耗一些再食用。');
      pay({['meal:'+input.meal]:1});
      const field=meal.effect==='rare-fish'?'rareFishCatches':'mealHarvests';progress[field]+=meal.servings;if(meal.effect==='rare-fish')progress.fishingCuisineStarted=true;break;
    }
    default:return false;
  }
  progress.started=true;
  return true;
}
