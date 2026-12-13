import { RECIPES, affordable, farmRank, itemName } from './homestead.mjs?v=kitchen-cook-20261212';
import { itemArt } from './item-icons.mjs?v=fishbook-20261212';
import { collection, control, costs, el, hero, notice } from './pocket-ui.mjs?v=kitchen-cook-20261212';

const meals = Object.entries(RECIPES).filter(([,recipe]) => recipe.kitchen);
const ingredients = [...new Set(meals.flatMap(([,recipe]) => Object.keys(recipe.cost)))];

function startPrep(recipeId) {
  const needs = Object.entries(RECIPES[recipeId].cost), order = [];
  for (let i = 0; i < Math.max(...needs.map(([,count]) => count)); i++) {
    for (const [key,count] of needs) if (i < count) order.push(key);
  }
  return { recipeId, order, added: 0, feedback: '' };
}

function prepPanel(round,{enabled,busy,refresh,finish,cancel}) {
  const section = el('section',null,'kitchen-prep');
  const next = round.order[round.added], progress = el('ol',null,'kitchen-steps');
  progress.setAttribute('role','list');
  progress.setAttribute('aria-label','备料顺序');
  round.order.forEach((key,i)=>{
    const step=el('li');step.dataset.state=i<round.added?'done':i===round.added?'next':'waiting';
    if(i===round.added)step.setAttribute('aria-current','step');
    step.append(itemArt(key),el('span',itemName(key),'visually-hidden'));
    progress.append(step);
  });
  const status=el('p',busy?'正在保存便当…':round.feedback||(next?'下一份放'+itemName(next)+'。':'食材备好了，可以装盒。'),'pocket-notice');
  status.setAttribute('role','status');
  section.append(el('h4','照着食谱备料','pocket-section-title'),progress,status);
  const row=el('div',null,'pocket-actions');
  if(next){
    const choices=el('div',null,'kitchen-ingredients');
    choices.setAttribute('role','group');choices.setAttribute('aria-label','食材');
    for(const key of ingredients){
      const name=itemName(key),button=control(name,()=>{
        if(key===next){round.added++;round.feedback='';}
        else round.feedback='先放'+itemName(next)+'，再试一次。';
        refresh();
        if(round.added===round.order.length)document.querySelector('[data-focus-key="kitchen:pack"]')?.focus({preventScroll:true});
      },{enabled,key:'kitchen:ingredient:'+key});
      button.prepend(itemArt(key));choices.append(button);
    }
    section.append(choices);
  }else row.append(control('装盒 ×1',finish,{enabled,key:'kitchen:pack',primary:true}));
  row.append(control('结束备料',cancel,{enabled:!busy,key:'kitchen:cancel'}));
  section.append(row);
  return section;
}

export function kitchenPanel({world,canCook,busy,state,send,refresh}) {
  const rank=farmRank(world);
  const items=meals.map(([id,recipe])=>({
    key:id,art:recipe.output,title:recipe.name,count:world.inventory[recipe.output]||0,
    state:rank<recipe.rank?'locked':'',meta:'加餐 '+recipe.servings+' 次'
  }));
  return collection({id:'kitchen',title:'小厨房',world,categories:[],section:'meals',items,state,refresh,detail:item=>{
    const recipe=RECIPES[item.key],n=el('div',null,'pocket-content');
    const enough=affordable(world,recipe.cost), unlocked=rank>=recipe.rank;
    const enabled=canCook&&unlocked&&enough&&!busy;
    const round=state.round?.recipeId===item.key?state.round:null;
    const finish=()=>{
      if(send('craft',{recipe:item.key,quantity:1})){state.notice='';refresh();}
    };
    if(round){
      const heading=el('div',null,'kitchen-recipe');
      heading.append(itemArt(recipe.output),el('h3',recipe.name));
      n.append(heading);
    }else n.append(hero(recipe.output,recipe.name,'接下来 '+recipe.servings+' 次共享收获，每次多收 1 份。'),
      el('h4','所需食材','pocket-section-title'),costs(world,recipe.cost));
    if(!canCook)n.append(notice('走到小厨房的炉灶边就能制作。'));
    else if(!unlocked)n.append(notice('家园 Lv.'+recipe.rank+' 解锁。'));
    else if(!enough)n.append(notice('食材还不够，看看共享背包。'));
    if(state.notice){
      const receipt=notice(state.notice);
      receipt.setAttribute('role','status');
      n.append(receipt);
    }
    if(round){
      n.append(prepPanel(round,{enabled,busy,refresh,finish,cancel:()=>{state.round=null;refresh();document.querySelector('[data-focus-key="kitchen:play"]')?.focus({preventScroll:true});}}));
    }else{
      const row=el('div',null,'pocket-actions');
      row.append(control(busy?'正在保存…':'快速制作 ×1',finish,{enabled,key:'kitchen:quick',primary:true}),
        control('玩备料小游戏',()=>{
          state.notice='';state.round=startPrep(item.key);refresh();
          document.querySelector('.kitchen-ingredients button')?.focus({preventScroll:true});
        },{enabled,key:'kitchen:play'}));
      n.append(row);
    }
    return n;
  }});
}
