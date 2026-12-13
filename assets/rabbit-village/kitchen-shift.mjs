import { RECIPES, affordable, farmRank, grantXp } from './homestead.mjs?v=east-road-20261213';
import { atKitchen } from './cottage-layout.mjs';

export const SHIFT_LENGTH = 90000;
export const SHIFT_GOAL = 3;
export const KITCHEN_GRID = { columns: 5, rows: 3 };
export const STATIONS = {
  pantry: { x: 0, y: 0, label: '取料' },
  prep: { x: 2, y: 0, label: '切菜' },
  stove: { x: 4, y: 0, label: '炉灶' },
  plate: { x: 4, y: 2, label: '装盘' },
  pass: { x: 0, y: 2, label: '出餐' },
};
const source = { raw: 'pantry', chopped: 'prep', cooked: 'stove', plated: 'plate' };
const names = { raw: '食材', chopped: '切好的食材', cooked: '做好的菜', plated: '装好的便当' };
const actions = new Set(['shift-join', 'shift-step', 'shift-use', 'shift-leave']);
const requireThat = (value,message) => { if(!value)throw new Error(message); };

export const shiftRunning = (shift, now) => Boolean(shift&&now<shift.endsAt&&shift.served<SHIFT_GOAL);
export const stationAt = (x,y) => Object.keys(STATIONS).find(key=>STATIONS[key].x===x&&STATIONS[key].y===y);
const burned = (food,now) => food?.burnAt != null && now>=food.burnAt;
export const foodLabel = food => names[food?.kind] || '';

function availableOrders(world) {
  const rank = farmRank(world);
  return Object.keys(RECIPES).filter(id=>RECIPES[id].kitchen&&rank>=RECIPES[id].rank&&affordable(world,RECIPES[id].cost));
}

export function shiftAction(shift, actor, now) {
  const cook=shift?.cooks[actor];
  if(!shiftRunning(shift,now)||!cook)return { label:'等下一轮' };
  if(now<cook.arriveAt)return { label:'走过去…' };
  const station=stationAt(cook.x,cook.y),food=shift.food;
  if(!food)return station==='pantry'?{kind:'take-raw',label:'取食材'}:{label:'先到取料台'};
  if(food.holder===actor){
    if(food.kind==='raw'&&station==='prep')return {kind:'chop',label:'切菜'};
    if(food.kind==='chopped'&&station==='stove')return {kind:'cook',label:shift.recipe==='salad'?'拌沙拉':'开火'};
    if(food.kind==='cooked'&&station==='plate')return {kind:'plate',label:'装盘'};
    if(food.kind==='plated'&&station==='pass')return {kind:'serve',label:'出餐'};
    const goal={raw:'切菜台',chopped:shift.recipe==='salad'?'拌菜台':'炉灶',cooked:'装盘台',plated:'出餐口'}[food.kind];
    return {label:'把'+foodLabel(food)+'送到'+goal};
  }
  if(food.holder)return {label:'搭档拿着'+foodLabel(food)};
  if(source[food.kind]!==station)return {label:'到亮起的台面接手'};
  if(food.kind==='cooked'){
    if(burned(food,now))return {kind:'clear',label:'收拾焦锅'};
    if(now<food.readyAt)return {label:shift.recipe==='salad'?'正在拌菜…':'还在煮…'};
  }
  return {kind:'take',label:'拿'+foodLabel(food)};
}

export function applyKitchenShift(world, actor, input, { now, pay, add }) {
  if(!actions.has(input.action))return false;
  let shift=world.kitchenShift;
  if(input.action==='shift-leave'){
    if(shift?.cooks[actor]){
      delete shift.cooks[actor];
      if(shift.food?.holder===actor){
        const {kind}=shift.food;
        shift.food=kind==='cooked'?{kind,readyAt:now,burnAt:null}:{kind};
      }
      if(!Object.keys(shift.cooks).length&&shiftRunning(shift,now)){
        shift.endsAt=now;
        shift.food=null;
      }
    }
    return true;
  }
  requireThat(atKitchen(world,actor),'到小厨房的炉灶边再加入。');
  if(input.action==='shift-join'){
    if(!shiftRunning(shift,now)){
      const choices=availableOrders(world);
      requireThat(choices.length,'共享背包的食材还不够开餐。');
      const recipe=choices.includes(input.recipe)?input.recipe:choices[0];
      shift=world.kitchenShift={id:input.id,endsAt:now+SHIFT_LENGTH,recipe,nextRecipe:choices.find(id=>id!==recipe)||recipe,served:0,burns:0,cooks:{},food:null};
    }
    const x=actor==='362587048'?1:3,y=1;
    shift.cooks[actor]??={x,y,fromX:x,fromY:y,leftAt:now,arriveAt:now};
    return true;
  }
  requireThat(shiftRunning(shift,now)&&input.shiftId===shift.id&&shift.cooks[actor],'这一轮已经结束了。');
  if(input.action==='shift-step'){
    const {x,y}=input,cook=shift.cooks[actor];
    requireThat(Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&x<KITCHEN_GRID.columns&&y>=0&&y<KITCHEN_GRID.rows,'选一个厨房里的格子。');
    if(now>=cook.arriveAt&&(x!==cook.x||y!==cook.y)){
      const steps=Math.abs(x-cook.x)+Math.abs(y-cook.y);
      Object.assign(cook,{fromX:cook.x,fromY:cook.y,x,y,leftAt:now,arriveAt:now+steps*225});
    }
    return true;
  }
  const action=shiftAction(shift,actor,now),food=shift.food;
  requireThat(action.kind&&action.kind===input.kind,'轮到的操作变了，再看一下台面。');
  switch(action.kind){
    case 'take-raw': shift.food={kind:'raw',holder:actor};break;
    case 'take': shift.food={kind:food.kind,holder:actor};break;
    case 'chop': shift.food={kind:'chopped'};break;
    case 'cook': {
      const readyAt=now+(shift.recipe==='salad'?1800:3800);
      shift.food={kind:'cooked',readyAt,burnAt:shift.recipe==='salad'?null:readyAt+11000};
      break;
    }
    case 'plate': shift.food={kind:'plated'};break;
    case 'clear': shift.food=null;shift.burns++;break;
    case 'serve': {
      const recipe=RECIPES[shift.recipe];
      pay(recipe.cost);add(recipe.output,recipe.count);grantXp(world,1);
      if(recipe.effect==='rare-fish')world.progress.fishingCuisineStarted=true;
      shift.food=null;shift.served++;
      const choices=availableOrders(world);
      if(!choices.length)shift.endsAt=now;
      else{
        shift.recipe=choices.includes(shift.nextRecipe)?shift.nextRecipe:choices[0];
        shift.nextRecipe=choices.find(id=>id!==shift.recipe)||shift.recipe;
      }
      break;
    }
  }
  return true;
}
