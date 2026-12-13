import { RECIPES, itemName } from './homestead.mjs?v=kitchen-shift-20261212';
import { foodLabel, KITCHEN_GRID, shiftAction, shiftRunning, stationAt, STATIONS, SHIFT_GOAL } from './kitchen-shift.mjs?v=kitchen-shift-20261212';
import { el, control, costs } from './pocket-ui.mjs?v=kitchen-cook-20261212';
import { itemArt } from './item-icons.mjs?v=fishbook-20261212';

const portraits={
  '362587048':['Ella','../ella-bunny-bow.webp'],
  '125933835':['Blair','../blair-bunny-glasses-v2.webp'],
};
const toward={raw:'prep',chopped:'stove',cooked:'plate',plated:'pass'};
const waiting={raw:'pantry',chopped:'prep',cooked:'stove',plated:'plate'};

export function shiftPanel({world,actor,now,enabled,busy,move,use,start,back,notice}){
  const panel=el('div',null,'kitchen-shift');
  panel.append(el('h2','厨房挑战'));
  const shift=world.kitchenShift;
  if(!shift?.cooks[actor]&&(!shift||shiftRunning(shift,now))){
    panel.append(el('p',notice||'正在准备厨房…','pocket-notice'),
      control('加入厨房',()=>start(shift?.recipe),{enabled:enabled&&!busy,key:'shift:join',primary:true}));
    return panel;
  }
  const active=shiftRunning(shift,now);
  const recipe=RECIPES[shift.recipe],cook=shift.cooks[actor],food=shift.food;
  const status=el('div',null,'shift-status');
  const seconds=Math.max(0,Math.ceil((shift.endsAt-now)/1000));
  const timer=el('span',seconds+' 秒','shift-timer');
  if(seconds<=15)timer.dataset.urgent='true';
  timer.setAttribute('aria-label','剩余时间 '+timer.textContent);
  status.append(el('strong','出餐 '+shift.served+' / '+SHIFT_GOAL));
  if(active)status.append(timer);
  panel.append(status);
  if(!active){
    const text=shift.served>=SHIFT_GOAL?'准时出齐三单！':'这轮下班啦。';
    panel.append(el('p',text+' 完成了 '+shift.served+' 份便当。','pocket-notice'));
    if(notice&&!notice.startsWith('订单完成'))panel.append(el('p',notice,'pocket-notice'));
    if(shift.burns)panel.append(el('p','重新备料 '+shift.burns+' 次。','pocket-notice'));
    const buttons=el('div',null,'pocket-actions');
    buttons.append(control('再开一局',()=>start(shift.recipe),{enabled:enabled&&!busy,key:'shift:restart',primary:true}),
      control('回菜谱',back,{key:'shift:back',enabled:!busy}));
    panel.append(buttons);
    return panel;
  }

  const orders=el('div',null,'shift-orders');
  const ticket=(id,label)=>{
    const data=RECIPES[id],n=el('div',null,'shift-ticket'),text=el('div');
    text.append(el('small',label),el('strong',data.name));
    n.append(itemArt(data.output),text);return n;
  };
  orders.append(ticket(shift.recipe,'当前订单'));
  if(shift.served+1<SHIFT_GOAL)orders.append(ticket(shift.nextRecipe,'下一单'));
  panel.append(orders,costs(world,recipe.cost,{prefix:'本单'}));

  const room=el('div',null,'shift-room');
  room.setAttribute('role','group');room.setAttribute('aria-label','厨房平面图');
  const canMove=enabled&&!busy&&cook&&now>=cook.arriveAt;
  const hot=food?.kind==='cooked'&&!food.holder;
  const goal=!food?'pantry':food.holder?toward[food.kind]:waiting[food.kind];
  for(let y=0;y<KITCHEN_GRID.rows;y++)for(let x=0;x<KITCHEN_GRID.columns;x++){
    const key=stationAt(x,y),tile=control('',()=>move(x,y),{enabled:canMove,key:'shift:tile:'+x+':'+y});
    tile.classList.add('shift-tile');tile.dataset.station=key||'floor';
    if(key&&key===goal)tile.dataset.goal='true';
    tile.setAttribute('aria-label',key?(key==='stove'&&shift.recipe==='salad'?'拌菜':STATIONS[key].label):'地砖 '+(y+1)+' 行 '+(x+1)+' 列');
    tile.replaceChildren();
    if(key){
      const art=el('img',null,'shift-station-art');
      art.src=new URL('./forest-v1/shift-'+key+'-v1.webp',import.meta.url).href;
      art.alt='';art.width=42;art.height=42;
      tile.append(art,el('span',tile.getAttribute('aria-label')));
      if(key==='stove'&&hot){
        const remaining=Math.ceil(((now<food.readyAt?food.readyAt:food.burnAt)-now)/1000);
        const tag=now<food.readyAt?'还需 '+remaining+' 秒':food.burnAt==null?'可以取菜':remaining>0?'起锅 · '+remaining+' 秒':'焦了';
        tile.append(el('small',tag,'shift-heat'));
      }
    }
    room.append(tile);
  }
  for(const[id,player] of Object.entries(shift.cooks)){
    const [label,portrait]=portraits[id];
    const runner=el('div',null,'shift-cook');
    runner.dataset.actor=label;
    runner.setAttribute('aria-label',label+(food?.holder===id?'拿着'+foodLabel(food):''));
    const covered=Math.max(0,Math.min(1,(now-player.leftAt)/Math.max(1,player.arriveAt-player.leftAt)));
    const x=player.fromX+(player.x-player.fromX)*covered,y=player.fromY+(player.y-player.fromY)*covered;
    const at=(px,py)=>'translate('+px*100+'%, '+py*100+'%)';
    runner.style.transform=at(player.x,player.y);
    if(covered<1&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
      runner.animate([{transform:at(x,y)},{transform:at(player.x,player.y)}],{duration:Math.max(1,player.arriveAt-now),easing:'linear'});
    const picture=el('img');picture.src=new URL(portrait,import.meta.url).href;picture.alt='';picture.width=30;picture.height=30;
    runner.append(picture,el('span',label));
    if(food?.holder===id){
      const baggage=itemArt(food.kind==='raw'||food.kind==='chopped'?Object.keys(recipe.cost)[0]:recipe.output);
      baggage.classList.add('shift-carry');runner.append(baggage);
    }
    room.append(runner);
  }
  panel.append(room);
  const action=shiftAction(shift,actor,now);
  const line=el('p',notice||(food?.holder===actor?'手里拿着'+foodLabel(food)+'。':phaseHint(goal,food,hot,now)),'shift-hint');
  line.setAttribute('role','status');panel.append(line);
  const controls=el('div',null,'shift-controls');
  controls.append(control(action.label,()=>use(action.kind),{enabled:enabled&&!busy&&Boolean(action.kind),key:'shift:use',primary:true}),
    control('回菜谱',back,{key:'shift:back',enabled:!busy}));
  panel.append(controls,el('p','点台面移动。也可以用方向键移动、E 互动。','shift-keys'));
  return panel;
}

function phaseHint(goal,food,hot,now){
  if(hot&&food.burnAt!=null&&now>=food.burnAt)return '锅焦了。收拾炉灶后可以重新备料。';
  if(hot&&now<food.readyAt)return '火候到了记得起锅。';
  return '下一站'+STATIONS[goal].label+'。';
}
