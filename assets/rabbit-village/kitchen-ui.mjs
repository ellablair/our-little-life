import { RECIPES, affordable, farmRank, mealBonusName, mealDescription } from './homestead.mjs?v=east-road-20261213';
import { collection, control, costs, el, hero, notice } from './pocket-ui.mjs?v=east-road-20261213';

const meals = Object.entries(RECIPES).filter(([,recipe]) => recipe.kitchen);

export function kitchenPanel({world,canCook,busy,state,send,refresh,openShift,activeShift}) {
  const rank=farmRank(world);
  const items=meals.map(([id,recipe])=>({
    key:id,art:recipe.output,title:recipe.name,count:world.inventory[recipe.output]||0,
    state:rank<recipe.rank?'locked':'',meta:(recipe.effect==='rare-fish'?'稀有加成':mealBonusName(recipe))+' '+recipe.servings+' 次'
  }));
  return collection({id:'kitchen',title:'小厨房',world,categories:[],section:'meals',items,state,refresh,detail:item=>{
    const recipe=RECIPES[item.key],n=el('div',null,'pocket-content');
    const enough=affordable(world,recipe.cost), unlocked=rank>=recipe.rank;
    const enabled=canCook&&unlocked&&enough&&!busy;
    const finish=()=>{
      if(send('craft',{recipe:item.key,quantity:1})){state.notice='';refresh();}
    };
    n.append(hero(recipe.output,recipe.name,mealDescription(recipe)),
      el('h4','所需食材','pocket-section-title'),costs(world,recipe.cost));
    if(!canCook)n.append(notice('走到小厨房的炉灶边就能制作。'));
    else if(!unlocked)n.append(notice('家园 Lv.'+recipe.rank+' 解锁。'));
    else if(!enough)n.append(notice('食材还不够，看看共享背包。'));
    if(state.notice){
      const receipt=notice(state.notice);
      receipt.setAttribute('role','status');
      n.append(receipt);
    }
    const row=el('div',null,'pocket-actions');
    row.append(control(busy?'正在保存…':'快速制作 ×1',finish,{enabled,key:'kitchen:quick',primary:true}),
      control(activeShift?'加入厨房挑战':'开始厨房挑战',()=>openShift(item.key),
        {enabled:canCook&&!busy&&(activeShift||unlocked&&enough),key:'kitchen:shift'}));
    n.append(row,notice('90 秒出三单。一个人也能开餐，搭档可以中途加入。'));
    return n;
  }});
}
