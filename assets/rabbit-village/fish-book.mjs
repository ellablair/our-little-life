import { FISH, RARE_CHANCE, rareChance } from './fish-species.mjs?v=soup-20261213';
import { drawFish } from './fish-art.mjs';
import { aquariumSurface } from './aquarium.mjs?v=turn-20261213';
import { icon } from './ui-icons.mjs?v=fishbook-20261212';
import { el, control } from './pocket-ui.mjs?v=east-road-20261213';
import { PEOPLE } from './model.mjs?v=east-road-20261213';

const ids = Object.keys(FISH);
const portraits = { Ella:'ella-bunny-bow.webp', Blair:'blair-bunny-glasses-v2.webp' };
const people = Object.entries(PEOPLE).sort(([,a],[,b])=>b.localeCompare(a));
const date = new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'numeric',day:'numeric'});

function illustration(id, rare, width=190) {
  const canvas=el('canvas',null,'specimen');
  canvas.width=width;canvas.height=width*.7;
  canvas.setAttribute('aria-hidden','true');
  drawFish(canvas.getContext('2d'),id,rare,width/2,canvas.height/2,width*.96);
  return canvas;
}

function fisher(name,record) {
  const row=el('div',null,'angler'),face=el('img');
  face.src=new URL('../'+portraits[name],import.meta.url).href;face.alt='';
  const line=el('div');
  line.append(el('strong',name),el('small',record?.firstAt?'初遇 '+date.format(record.firstAt):record?'旧存档':'还没钓到'));
  row.append(face,line,el('span',(record?.count||0)+' 条'),el('span','稀有 '+(record?.rare||0),'angler-rare'));
  return row;
}

function fishDetail(id,rare,entry,choose,chance=RARE_CHANCE) {
  const def=FISH[id],detail=el('section',null,'specimen-page');
  const head=el('div',null,'specimen-title');
  head.append(el('h3',rare?def.rareName:def.name),el('span',def.rarity));
  const picture=el('div',null,'specimen-plate');
  picture.append(illustration(id,rare,480));
  const forms=el('div',null,'fish-forms');
  for(const special of [false,true]){
    const button=control(special?'稀有款':'普通款',()=>choose(special),{key:'form:'+special});
    button.setAttribute('aria-pressed',String(rare===special));forms.append(button);
  }
  const info=el('div',null,'specimen-info');
  const rating=el('span','难度','fish-difficulty');
  rating.setAttribute('aria-label','钓鱼难度 '+def.difficulty+' / 5');
  for(let i=1;i<=5;i++)rating.append(el('i',null,i<=def.difficulty?'filled':''));
  info.append(rating,el('span','出没 '+def.weight+'%'),el('span','稀有款 '+chance*100+'%'));
  const records=el('div',null,'anglers');
  for(const [actor,name] of people)records.append(fisher(name,entry?.[actor]));
  detail.append(picture,head,forms,info,records);
  if(entry?.legacy)detail.append(el('small','旧背包里发现过，个人记录可能不全。','legacy-catch'));
  return detail;
}

function gallery({id,select,tank,book,aquarium,inventory}) {
  const grid=el('div',null,'fish-grid');
  grid.setAttribute('role','group');grid.setAttribute('aria-label',tank?'稀有鱼':'鱼种');
  for(const [index,key] of ids.entries()){
    const def=FISH[key],entry=book[key],stocked=aquarium.includes(key);
    const special=stocked||inventory['rare:'+key]>0;
    const name=tank?def.rareName:def.name;
    const known=tank?special:Boolean(entry);
    const b=control('',()=>select(key),{key:'species:'+key});
    b.className='fish-slot';b.dataset.known=String(known);
    b.setAttribute('aria-pressed',String(key===id));
    const state=stocked?'已入缸':special?'有稀有款':known?'已发现':'未发现';
    b.setAttribute('aria-label',name+'，'+state);b.title=name+' · '+state;
    b.replaceChildren(illustration(key,tank),el('span',name));
    if(!tank)b.append(el('small',String(index+1).padStart(2,'0'),'species-index'));
    if(special)b.append(el('span',tank&&stocked?'✓':'✦',tank&&stocked?'in-water':'rare-mark'));
    grid.append(b);
  }
  grid.addEventListener('keydown',event=>{
    const columns=Array.from(grid.children).filter(b=>b.offsetTop===grid.firstChild.offsetTop).length;
    const delta={ArrowRight:1,ArrowLeft:-1,ArrowDown:columns,ArrowUp:-columns}[event.key];
    if(!delta)return;
    event.preventDefault();
    const next=grid.children[ids.indexOf(id)+delta];
    if(next){next.focus({preventScroll:true});next.click();}
  });
  return grid;
}

function tankControls({id,inventory,aquarium,inside,built,canPlay,send,travel,busy}){
  const row=el('div',null,'stock-controls'),def=FISH[id],inTank=aquarium.includes(id);
  const count=inventory['rare:'+id]||0;
  const title=el('div');
  title.append(el('strong',def.rareName),el('small',def.name+' · '+(inTank?'已入缸':'稀有款')+' · 背包 '+count));
  row.append(title);
  if(!inTank&&!count)row.append(control('去钓鱼',()=>travel('fish'),{key:'tank:act',enabled:canPlay,primary:true}));
  else if(!inside)row.append(control(built?'回小屋照料':'去建小屋',()=>travel('home'),{key:'tank:act',enabled:canPlay,primary:true}));
  else row.append(control(inTank?'收回背包':'放入水族箱',()=>send(inTank?'retrieve-fish':'stock-fish',{fish:id}),{key:'tank:act',enabled:canPlay&&!busy,primary:true}));
  return row;
}

export function createFishBook(){
  let selected,rare=false,surface;
  // The first suggested fish stays selected across stock changes and multiplayer updates.
  function selection({fishBook:book={},aquarium=[],inventory}){
    return selected??=ids.find(key=>inventory['rare:'+key]>0)??aquarium[0]??ids.find(key=>book[key])??ids[0];
  }
  return {
    selection,
    select(id,special=false){selected=id;rare=special;},
    animate(world,time,reduced){if(surface?.canvas.isConnected)surface.update(world.aquarium,time,reduced);},
    panel({world,tank,inside,canPlay,change,refresh,send,travel,busy,reduced}){
      const {fishBook:book={},aquarium=[],inventory}=world;
      const hasRare=key=>aquarium.includes(key)||inventory['rare:'+key]>0;
      const id=selection(world);
      const root=el('div',null,'fish-folio');
      root.dataset.view=tank?'tank':'book';
      root.dataset.scrollKey='fish:'+root.dataset.view;
      const top=el('div',null,'fish-ribbon');
      const score=el('div',null,'fish-score');
      const total=ids.length;
      score.append(el('span',tank?'已入缸':'已发现'),el('strong',(tank?aquarium.length:ids.filter(key=>book[key]).length)+' / '+total));
      score.append(el('span','稀有款','rare-stat'),el('strong',ids.filter(hasRare).length+' / '+total));
      const swap=control(tank?'鱼类图鉴':'水族箱',()=>{selected=id;change(tank?'fishbook':'aquarium');},{key:'fish:swap'});
      swap.prepend(icon(tank?'fishbook':'aquarium'));top.append(score,swap);
      root.append(el('h2',tank?'水族箱':'鱼类图鉴'),top);
      if(world.progress?.rareFishCatches)root.append(el('p','稀有鱼加成 · 剩余 '+world.progress.rareFishCatches+' 次成功钓获 · 稀有款 25%（原 12.5%），空竿不消耗。','legacy-catch'));
      const body=el('div',null,'fish-spread');
      const select=key=>{selected=key;refresh();};
      const grid=gallery({id,select,tank,book,aquarium,inventory});
      if(tank){
        surface??=aquariumSurface(2);
        surface.canvas.className='tank-art';surface.canvas.setAttribute('role','img');
        surface.canvas.setAttribute('aria-label',aquarium.length?'水族箱里有'+aquarium.map(key=>FISH[key].rareName).join('、'):'空水族箱');
        surface.update(aquarium,performance.now(),reduced);
        body.append(surface.canvas,grid,tankControls({id,inventory,aquarium,inside,built:world.house.level>0,canPlay,send,travel,busy}));
      }else{
        body.append(grid,fishDetail(id,rare,book[id],special=>{selected=id;rare=special;refresh();},rareChance(world)));
      }
      root.append(body);
      return root;
    }
  };
}
