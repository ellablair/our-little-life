import { SPACES } from '../assets/rabbit-village/village-spaces.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newWorld,applyCommand,migrateWorld,SHOP,houseDoor,FISH} from '../assets/rabbit-village/model.mjs';
import {CROPS,RECIPES,WORKBENCH,farmRank,projectQuote,projectProgress,projectTarget,cropDuration,cropReady,upgrade,orderFor} from '../assets/rabbit-village/homestead.mjs';
import {FarmEffects} from '../assets/rabbit-village/farm-effects.mjs';
import {homeRoute} from '../editor-auth/home-auth.mjs';
import { kitchenStation } from '../assets/rabbit-village/cottage-layout.mjs';
import { nearbyTarget } from '../assets/rabbit-village/proximity.mjs';
const E='362587048',B='125933835',time=1_000_000;let serial=0;
const act=(w,action,detail={},at=time,actor=E)=>applyCommand(w,actor,{id:'homestead-test-'+(++serial),action,...detail},at);
const go=(w,target,actor=E)=>Object.assign(w.players[actor],target,{zone:'outside'});
const stocked=()=>{const w=newWorld();w.coins=2000;w.progress.xp=180;w.house={level:2,site:0,furniture:[]};Object.assign(w.inventory,{wood:300,stone:300,'material:plank':100,'material:glass':100});go(w,WORKBENCH);return w;};
const build=(w,id,at=time)=>{w=act(w,'start-project',{project:id},at);go(w,projectTarget(w));return act(w,'contribute',{},at);};

test('the public gateway forwards the client format without forwarding an editing identity',async()=>{
  let forwarded;
  const env={RABBIT_HOME:{idFromName:name=>name,get:()=>({fetch:async request=>{forwarded=request;return Response.json({type:'world',world:newWorld()});}})}};
  for(const app of [2,3,4,5,6,7]){
    const response=await homeRoute(new Request('https://service/rabbit-home/world?app='+app+'&actor='+E),env);
    assert.equal(response.status,200);assert.equal(new URL(forwarded.url).searchParams.get('app'),String(app));assert.equal(new URL(forwarded.url).searchParams.get('actor'),null);assert.equal(forwarded.headers.get('X-Home-Actor'),null);
  }
});

test('legacy saves migrate once without resetting possessions, crops, furniture, players or messages',()=>{
  const old=newWorld();old.version=1;delete old.progress;delete old.inventory['seed:radish'];old.coins=37;old.house={level:2,site:1,furniture:[{id:'legacy-bed',item:'bed',x:2,y:2,rotation:1}]};old.plots[0]={x:5,y:11,crop:'tomato',wateredAt:100};old.messages=[{id:'test-note',text:'fixture only',actor:E,createdAt:1}];
  const before=structuredClone(old),loaded=migrateWorld(JSON.parse(JSON.stringify(old)));
  assert.equal(loaded.version,2);assert.equal(loaded.coins,37);assert.deepEqual(loaded.house,old.house);assert.deepEqual(loaded.players,old.players);assert.deepEqual(loaded.plots,old.plots);assert.deepEqual(loaded.messages,old.messages);assert.equal(loaded.inventory['seed:radish'],6);assert.equal(farmRank(loaded),3);
  assert.deepEqual(migrateWorld(loaded),loaded);assert.deepEqual(old,before);
  assert.throws(()=>migrateWorld({...old,version:99}),/version/);assert.throws(()=>migrateWorld({...old,inventory:{wood:-1}}),/Invalid/);
});

test('two players can contribute different materials to one persistent house, with retry-safe completion',()=>{
  let w=newWorld();w.coins=100;w.inventory.wood=20;w.inventory.stone=10;go(w,{x:7.5,y:8.7});go(w,{x:7.5,y:8.7},B);
  w=act(w,'start-project',{project:'house',site:0});const saved=JSON.parse(JSON.stringify(w));assert.equal(saved.progress.project.id,'house');
  const wood={id:'shared-wood-retry',action:'contribute',material:'wood'};w=applyCommand(w,E,wood,time);assert.equal(w.progress.project.paid.wood,20);assert.equal(w.house.level,0);assert.equal(applyCommand(w,E,wood,time),w);
  w=act(w,'contribute',{material:'stone'},time,B);assert.ok(projectProgress(w.progress.project)>0&&projectProgress(w.progress.project)<1);assert.equal(w.progress.project.contributions[B].stone,10);
  w=act(w,'contribute',{material:'coins'});assert.equal(w.house.level,1);assert.equal(w.progress.project,null);assert.equal(w.inventory.wood,0);assert.equal(w.inventory.stone,0);assert.equal(w.coins,80);
});

test('cancelling partial construction returns every material and grants no experience',()=>{
  let w=stocked(),before=structuredClone(w);w.inventory['material:plank']=1;before=structuredClone(w);
  w=act(w,'start-project',{project:'irrigation'});w=act(w,'contribute',{material:'material:plank'});assert.equal(w.inventory['material:plank'],0);
  w=act(w,'cancel-project');assert.deepEqual(w.inventory,before.inventory);assert.equal(w.coins,before.coins);assert.equal(w.progress.xp,before.progress.xp);assert.equal(w.progress.project,null);
});

test('blueprints reject wrong sites, locked upgrades, parallel projects and remote contributions atomically',()=>{
  let w=newWorld();go(w,WORKBENCH);const before=JSON.stringify(w);
  for(const input of [{project:'house',site:99},{project:'greenhouse'},{project:'constructor'}])assert.throws(()=>act(w,'start-project',input));assert.equal(JSON.stringify(w),before);
  w=act(w,'start-project',{project:'tools'});assert.throws(()=>act(w,'start-project',{project:'tools'}),/当前蓝图/);go(w,{x:1,y:1});const snapshot=JSON.stringify(w);assert.throws(()=>act(w,'contribute'),/走近/);assert.equal(JSON.stringify(w),snapshot);
});

test('crafting validates quantity, station, unlocks and all inputs before spending anything',()=>{
  let w=newWorld();go(w,WORKBENCH);w.inventory.wood=6;w=act(w,'craft',{recipe:'plank',quantity:2});assert.equal(w.inventory.wood,0);assert.equal(w.inventory['material:plank'],2);
  const before=JSON.stringify(w);for(const quantity of [-1,0,1.5,11,'2'])assert.throws(()=>act(w,'craft',{recipe:'plank',quantity}));assert.throws(()=>act(w,'craft',{recipe:'plank'}),/材料/);assert.throws(()=>act(w,'craft',{recipe:'stew'}),/等级|厨房/);assert.equal(JSON.stringify(w),before);
});

test('both cottage sizes allow only meal recipes at the built indoor kitchen',()=>{
  for(const level of [1,2]){
    let w=stocked();
    w.house.level=level;
    Object.assign(w.inventory,RECIPES.stew.cost,{wood:5});
    Object.assign(w.players[E],{zone:'inside',x:8,y:2});
    assert.throws(()=>act(w,'craft',{recipe:'stew'}),/小厨房蓝图/);
    w.progress.upgrades.kitchen=1;
    const station=kitchenStation(w);
    Object.assign(w.players[E],{x:station.x,y:station.y+2.2});
    assert.throws(()=>act(w,'craft',{recipe:'stew'}),/走近小厨房/);
    Object.assign(w.players[E],{x:station.x,y:station.y});
    assert.equal(nearbyTarget(w,E)?.kind,'kitchen');
    assert.throws(()=>act(w,'craft',{recipe:'plank'}),/走近/);
    w=act(w,'craft',{recipe:'stew'});
    assert.deepEqual([w.inventory['meal:stew'],w.inventory['crop:carrot'],w.inventory['crop:potato'],w.inventory.wood],[1,0,0,5]);
  }
});

test('the crafting graph has no circular ingredient requirements and all inputs have a source',()=>{
  const available=new Set(['wood','stone',...Object.keys(CROPS).map(id=>'crop:'+id),...Object.keys(FISH).map(id=>'fish:'+id),...Object.values(SPACES).flatMap(space=>space.plants.map(plant=>plant.item))]),remaining=new Set(Object.keys(RECIPES));
  for(let pass=0;pass<20&&remaining.size;pass++)for(const id of [...remaining]){const r=RECIPES[id];assert.ok(!Object.hasOwn(r.cost,r.output));if(Object.keys(r.cost).every(key=>available.has(key))){available.add(r.output);remaining.delete(id);}}
  assert.equal(remaining.size,0);
});

test('compost, meals and a shared harvest yield exactly the advertised bonus without duplicate rewards',()=>{
  let w=stocked();w.progress.upgrades.kitchen=1;w.inventory['seed:carrot']=1;w.inventory['supply:compost']=1;w.inventory['meal:stew']=1;go(w,w.plots[0]);
  w=act(w,'plant',{plot:0,crop:'carrot'});w=act(w,'water',{plot:0});w=act(w,'fertilize',{plot:0});assert.equal(cropDuration(w.plots[0]),90000);assert.throws(()=>act(w,'fertilize',{plot:0}),/还没有施肥/);
  w=act(w,'eat',{meal:'stew'});assert.equal(w.progress.mealHarvests,4);go(w,w.plots[0],B);
  const previous=structuredClone(w);w=act(w,'harvest',{plot:0},time+90000,B);assert.equal(w.inventory['crop:carrot'],3);assert.equal(w.progress.mealHarvests,3);assert.equal(w.progress.harvests.carrot,3);assert.throws(()=>act(w,'harvest',{plot:0},time+90000),/长大/);
  const effect=new FarmEffects();effect.observe(previous,w,0);effect.observe(w,w,20);assert.equal(effect.sample(20).filter(e=>e.type==='harvest').length,1);assert.equal(effect.sample(20)[0].amount,3);assert.equal(effect.sample(1400).length,0);
});

test('strawberries give three timed harvests, keep growing offline, and never rot or auto-harvest',()=>{
  let w=stocked();w.inventory['seed:strawberry']=1;go(w,w.plots[0]);w=act(w,'plant',{plot:0,crop:'strawberry'});w=act(w,'water',{plot:0});
  for(let i=0;i<3;i++){const ripe=w.plots[0].wateredAt+cropDuration(w.plots[0]);assert.throws(()=>act(w,'harvest',{plot:0},ripe-1),/长大/);w=act(w,'harvest',{plot:0},ripe+1000000);assert.equal(w.inventory['crop:strawberry'],i+1);if(i<2){assert.equal(w.plots[0].crop,'strawberry');assert.equal(cropDuration(w.plots[0]),120000);}}
  assert.equal(w.plots[0].crop,null);assert.equal(w.inventory['seed:strawberry'],0);
});

test('farm extensions append stable plot ids and stop at twenty; saved plants remain in place',()=>{
  let w=stocked();w.plots[0].crop='carrot';w.plots[0].wateredAt=time;const original=structuredClone(w.plots);
  w=build(w,'beds');assert.equal(w.plots.length,16);w=build(w,'beds');assert.equal(w.plots.length,20);assert.deepEqual(w.plots.slice(0,12),original);assert.deepEqual(w.plots[19],{x:8,y:15,crop:null,wateredAt:null});
  assert.throws(()=>act(w,'start-project',{project:'beds'}),/完成/);
});

test('greenhouse and irrigation help new rounds while preserving existing crop deadlines',()=>{
  let w=stocked();w=build(w,'greenhouse');go(w,w.plots[0]);w=act(w,'plant',{plot:0,crop:'carrot'});assert.equal(w.plots[0].wateredAt,null);assert.equal(cropDuration(w.plots[0]),96000);
  go(w,WORKBENCH);w=build(w,'irrigation');assert.equal(w.plots[0].wateredAt,time);assert.equal(cropDuration(w.plots[0]),96000);go(w,w.plots[1]);w=act(w,'plant',{plot:1,crop:'radish'});assert.equal(w.plots[1].wateredAt,time);assert.equal(cropDuration(w.plots[1]),24000);assert.ok(cropReady(w.plots[1],time+24000));
});

test('tool upgrades change actual yield and node regrowth without depending on the client clock',()=>{
  let w=stocked();w=build(w,'tools');w=build(w,'tools');go(w,{x:3,y:5});const wood=w.inventory.wood;w=act(w,'gather',{node:'wood-1'});assert.equal(w.inventory.wood,wood+5);assert.equal(w.nodes['wood-1'],time+120000);assert.throws(()=>act(w,'gather',{node:'wood-1'},time+119999),/长出来/);w=act(w,'gather',{node:'wood-1'},time+120000);assert.equal(w.inventory.wood,wood+10);
});

test('orders repeat indefinitely, keep their requirements through reloads, and stale deliveries spend nothing',()=>{
  let w=stocked();go(w,{x:SHOP.x,y:SHOP.y+1});
  for(let i=0;i<60;i++){const order=w.progress.orders[i%3];for(const[key,n]of Object.entries(order.items))w.inventory[key]=(w.inventory[key]||0)+n;const id=order.id;w=act(w,'deliver',{order:id});assert.notEqual(w.progress.orders[i%3].id,id);const before=JSON.stringify(w);assert.throws(()=>act(w,'deliver',{order:id}),/已经交付/);assert.equal(JSON.stringify(w),before);w=migrateWorld(JSON.parse(JSON.stringify(w)));}
  assert.equal(w.progress.completedOrders,60);assert.ok(farmRank(w)>4);
});

test('seed unlocks are authoritative and future orders only ask for accessible harvests or unlocked cooking',()=>{
  let w=newWorld();go(w,{x:SHOP.x,y:SHOP.y+1});assert.throws(()=>act(w,'buy',{item:'seed:pumpkin'}),/解锁/);
  for(let cycle=0;cycle<20;cycle++)for(let slot=0;slot<3;slot++)for(const key of Object.keys(orderFor(w,slot,cycle).items)){const[kind,id]=key.split(':');assert.ok(kind==='fish'||kind==='crop'&&CROPS[id].rank<=farmRank(w));}
});
