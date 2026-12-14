import { SHOP, WORKBENCH } from '../assets/rabbit-village/village-layout.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {Miniflare} from 'miniflare';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import { kitchenStation } from '../assets/rabbit-village/cottage-layout.mjs';
import { migrateWorld, RECIPES } from '../assets/rabbit-village/homestead.mjs';
const E='362587048',B='125933835';
const fixture=()=>JSON.parse(readFileSync('tests/fixtures/homestead-v1.json','utf8'));
const runtime=()=>new Miniflare({workers:[{config:{name:'homestead-test',compatibilityDate:'2026-11-30',manifest:{mainModule:'fixture.mjs',modules:{'worker.mjs':{type:'esm',contents:readFileSync(resolve('editor-auth/data/rabbit-worker/worker.js'),'utf8')},'fixture.mjs':{type:'esm',contents:readFileSync('tests/fixtures/homestead-worker.mjs','utf8')}}},env:{GITHUB_CLIENT_SECRET:{type:'text',value:'integration-test-only'},RABBIT_HOME:{type:'durable-object',worker:'homestead-test',exportName:'RabbitHome'}},exports:{RabbitHome:{type:'durable-object',storage:'sqlite'}}},dev:{unsafeRegisterWorker:false}}]});
function mailbox(ws){const seen=[],pending=[];ws.addEventListener('message',event=>{const data=JSON.parse(event.data);seen.push(data);for(const waiter of [...pending])if(waiter.check(data)){clearTimeout(waiter.timer);pending.splice(pending.indexOf(waiter),1);waiter.resolve(data);}});return{wait(check){const old=seen.find(check);if(old)return Promise.resolve(old);return new Promise((resolve,reject)=>{const waiter={check,resolve,timer:setTimeout(()=>reject(new Error('Timed out waiting for shared farm response: '+JSON.stringify(seen.slice(-5)))),5000)};pending.push(waiter);});}};}
async function join(stub,actor,app=2){let ticket;if(actor){const result=await stub.fetch('https://home/ticket',{method:'POST',headers:{'X-Home-Actor':actor,'X-Home-Expires':String(Date.now()+3600000)}});ticket=(await result.json()).ticket;}const result=await stub.fetch('https://home/socket?app='+app,{headers:{Upgrade:'websocket','Sec-WebSocket-Protocol':'rabbit-home.v1'+(ticket?', ticket.'+ticket:'')}});assert.equal(result.status,101);const ws=result.webSocket,m=mailbox(ws);ws.accept();await m.wait(d=>d.type==='world');return{ws,m};}
const state=async stub=>(await(await stub.fetch('https://home/world?app=2')).json()).world;
const send=async(client,action,id,detail={})=>{client.ws.send(JSON.stringify({action,id,...detail}));return client.m.wait(d=>['ack','error'].includes(d.type)&&d.id===id);};
async function seed(mf,stub,name,world){await stub.fetch('https://home/__fixture_seed',{method:'POST',body:JSON.stringify(world)});await mf.unsafeEvictDurableObject('homestead-test','RabbitHome',{name,webSockets:'hibernate'});}

test('real shared construction migrates an old save, records both builders, and survives hibernation',async t=>{
  const mf=runtime();t.after(()=>mf.dispose());const namespace=await mf.getDurableObjectNamespace('RABBIT_HOME'),name='legacy-construction',stub=namespace.get(namespace.idFromName(name)),old=fixture();
  for(const [i,p]of Object.values(old.players).entries())Object.assign(p,{x:WORKBENCH.x-.5+i*1.1,y:WORKBENCH.y+1.2});
  await seed(mf,stub,name,old);const migrated=await state(stub);assert.equal(migrated.version,2);assert.deepEqual(migrated.house,old.house);assert.deepEqual(migrated.inventory['seed:carrot'],6);assert.deepEqual(await(await stub.fetch('https://home/__fixture_backup')).json(),old);
  const e=await join(stub,E),b=await join(stub,B),viewer=await join(stub),legacy=await join(stub,null,1);
  assert.equal((await send(viewer,'craft','viewer-craft-123',{recipe:'plank'})).type,'error');
  assert.equal((await send(e,'craft','shared-planks-123',{recipe:'plank',quantity:3})).type,'ack');
  assert.equal((await legacy.m.wait(d=>d.type==='error'&&d.code==='update')).code,'update');assert.equal((await stub.fetch('https://home/world')).status,409);
  assert.equal((await send(e,'start-project','shared-tool-plan-123',{project:'tools'})).type,'ack');
  await b.m.wait(d=>d.type==='world'&&d.world.progress.project?.id==='tools');
  assert.equal((await send(e,'contribute','shared-plank-input-123',{material:'material:plank'})).type,'ack');
  assert.equal((await send(b,'contribute','shared-stone-input-123',{material:'stone'})).type,'ack');
  const partial=await state(stub);assert.equal(partial.progress.project.contributions[E]['material:plank'],3);assert.equal(partial.progress.project.contributions[B].stone,5);
  for(const c of [e,b,viewer])c.ws.close();await mf.unsafeEvictDurableObject('homestead-test','RabbitHome',{name,webSockets:'hibernate'});
  const restored=await join(stub,E);assert.deepEqual((await state(stub)).progress.project,partial.progress.project);
  assert.equal((await send(restored,'contribute','finish-tools-123',{material:'coins'})).type,'ack');const done=await state(stub);assert.equal(done.progress.upgrades.tools,1);assert.equal(done.progress.project,null);assert.equal(done.coins,75);assert.equal(done.inventory.wood,27);assert.deepEqual(done.house,old.house);restored.ws.close();
});

test('concurrent harvesting and deliveries conserve shared rewards and restore crops, orders and inventory',async t=>{
  const mf=runtime();t.after(()=>mf.dispose());const ns=await mf.getDurableObjectNamespace('RABBIT_HOME'),name='shared-harvest',stub=ns.get(ns.idFromName(name)),old=fixture();
  old.plots[0].crop='carrot';old.plots[0].wateredAt=Date.now()-130000;for(const p of Object.values(old.players))Object.assign(p,{x:5,y:11});await seed(mf,stub,name,old);
  const e=await join(stub,E),b=await join(stub,B);
  const replies=await Promise.all([send(e,'harvest','harvest-ella-123',{plot:0}),send(b,'harvest','harvest-blair-123',{plot:0})]);assert.equal(replies.filter(d=>d.type==='ack').length,1);let saved=await state(stub);assert.equal(saved.inventory['crop:carrot'],1);assert.equal(saved.progress.harvests.carrot,1);
  e.ws.close();b.ws.close();await mf.unsafeEvictDurableObject('homestead-test','RabbitHome',{name,webSockets:'hibernate'});const rejoined=await join(stub,B);assert.equal((await state(stub)).inventory['crop:carrot'],1);rejoined.ws.close();
  // A separate local fixture places both players by the shop with one order's exact ingredients.
  const orderName='shared-orders',orderStub=ns.get(ns.idFromName(orderName)),next=await state(stub),order=next.progress.orders[0];next.recent=[];for(const p of Object.values(next.players))Object.assign(p,{x:SHOP.x,y:SHOP.y+1.2});for(const[key,n]of Object.entries(order.items))next.inventory[key]=n;await seed(mf,orderStub,orderName,next);
  const a=await join(orderStub,E),c=await join(orderStub,B),coins=(await state(orderStub)).coins;
  const deliveries=await Promise.all([send(a,'deliver','order-ella-123',{order:order.id}),send(c,'deliver','order-blair-123',{order:order.id})]);assert.equal(deliveries.filter(d=>d.type==='ack').length,1,JSON.stringify(deliveries));saved=await state(orderStub);assert.equal(saved.progress.completedOrders,1);assert.equal(saved.coins,coins+order.coins);assert.equal(saved.inventory[Object.keys(order.items)[0]],0);
  a.ws.close();c.ws.close();await mf.unsafeEvictDurableObject('homestead-test','RabbitHome',{name:orderName,webSockets:'hibernate'});assert.deepEqual((await state(orderStub)).progress.orders,saved.progress.orders);
});

test('both cooks share the same ingredients and the finished meal survives reconnecting',async t=>{
  const mf=runtime();t.after(()=>mf.dispose());
  const ns=await mf.getDurableObjectNamespace('RABBIT_HOME'),name='shared-kitchen',stub=ns.get(ns.idFromName(name));
  const world=migrateWorld(fixture());
  world.progress.upgrades.kitchen=1;
  world.progress.xp=90;
  world.house={level:1,site:0,furniture:[]};
  for(const [key,count] of Object.entries(RECIPES.stew.cost))world.inventory[key]=count;
  const {x,y}=kitchenStation(world);
  for(const player of Object.values(world.players))Object.assign(player,{zone:'inside',x,y});
  await seed(mf,stub,name,world);
  const ella=await join(stub,E),blair=await join(stub,B);
  const results=await Promise.all([send(ella,'craft','ella-kitchen-stew',{recipe:'stew'}),send(blair,'craft','blair-kitchen-stew',{recipe:'stew'})]);
  assert.equal(results.filter(r=>r.type==='ack').length,1);
  assert.equal((await state(stub)).inventory['meal:stew'],1);
  for(const key of Object.keys(RECIPES.stew.cost))assert.equal((await state(stub)).inventory[key],0);
  ella.ws.close();blair.ws.close();
  await mf.unsafeEvictDurableObject('homestead-test','RabbitHome',{name,webSockets:'hibernate'});
  const restored=await join(stub,B);
  assert.equal((await state(stub)).inventory['meal:stew'],1);
  restored.ws.close();
});

test('fishing soup charges are shared, survive hibernation and are spent once by simultaneous successful reels',async t=>{
  const mf=runtime();t.after(()=>mf.dispose());
  const ns=await mf.getDurableObjectNamespace('RABBIT_HOME'),name='shared-fishing-soup',stub=ns.get(ns.idFromName(name));
  const read=async()=>(await(await stub.fetch('https://home/world?app=4')).json()).world;
  let world=migrateWorld(fixture());world.progress.upgrades.kitchen=1;world.progress.xp=90;
  world.house={level:1,site:0,furniture:[]};
  for(const player of Object.values(world.players))Object.assign(player,{zone:'outside',x:WORKBENCH.x,y:WORKBENCH.y+1.2});
  for(const[key,n]of Object.entries(RECIPES.starsoup.cost))world.inventory[key]=n;
  await seed(mf,stub,name,world);
  let ella=await join(stub,E,4),blair=await join(stub,B,4);const legacy=await join(stub,null,3);
  assert.equal((await send(ella,'craft','soup-shared-craft',{recipe:'starsoup'})).type,'ack');
  assert.equal((await legacy.m.wait(d=>d.code==='update')).code,'update');
  assert.equal((await stub.fetch('https://home/world?app=3')).status,409);
  assert.equal((await send(blair,'eat','soup-shared-eat',{meal:'starsoup'})).type,'ack');
  await ella.m.wait(d=>d.world?.progress.rareFishCatches===6);
  ella.ws.close();blair.ws.close();legacy.ws.close();
  await mf.unsafeEvictDurableObject('homestead-test','RabbitHome',{name,webSockets:'hibernate'});
  world=await read();assert.equal(world.progress.rareFishCatches,6);world.recent=[];
  const now=Date.now();
  for(const [actor,p]of Object.entries(world.players)){
    Object.assign(p,{zone:'outside',x:20.8,y:14.8,fishing:{id:'soup-cast-'+actor,biteAt:now-250000,until:now+750000,fish:'minnow',center:.5}});
  }
  await seed(mf,stub,name,world);
  ella=await join(stub,E,4);blair=await join(stub,B,4);
  const caught=await Promise.all([
    send(ella,'catch','soup-shared-ella-reel',{castId:'soup-cast-'+E,pressedAt:Date.now()}),
    send(blair,'catch','soup-shared-blair-reel',{castId:'soup-cast-'+B,pressedAt:Date.now()}),
  ]);
  assert.ok(caught.every(r=>r.type==='ack'),JSON.stringify(caught));
  const privateSnapshot=await ella.m.wait(d=>d.world?.progress.rareFishCatches===4);
  for(const actor of [E,B]){
    assert.equal(privateSnapshot.world.players[actor].lastReel.rareChance,.25);
    assert.equal(privateSnapshot.world.fishBook.minnow[actor].count,1);
  }
  assert.equal(((await read()).inventory['fish:minnow']||0)+((await read()).inventory['rare:minnow']||0),2);
  ella.ws.close();blair.ws.close();
  await mf.unsafeEvictDurableObject('homestead-test','RabbitHome',{name,webSockets:'hibernate'});
  const restored=await join(stub,B,4);assert.equal((await read()).progress.rareFishCatches,4);restored.ws.close();
});

test('two signed-in sockets see the same kitchen shift and can pass prepared ingredients',async t=>{
  const mf=runtime();t.after(()=>mf.dispose());
  const ns=await mf.getDurableObjectNamespace('RABBIT_HOME'),name='coop-shift',stub=ns.get(ns.idFromName(name));
  const world=migrateWorld(fixture());
  world.progress.upgrades.kitchen=1;world.progress.xp=180;
  world.house={level:1,site:0,furniture:[]};
  Object.assign(world.inventory,RECIPES.stew.cost);
  const {x,y}=kitchenStation(world);
  for(const player of Object.values(world.players))Object.assign(player,{zone:'inside',x,y});
  await seed(mf,stub,name,world);
  const ella=await join(stub,E),blair=await join(stub,B);
  let serial=0;
  const doShift=async(client,action,detail={})=>{
    const reply=await send(client,action,'coop-shift-command-'+(++serial),detail);
    assert.equal(reply.type,'ack',reply.message);
  };
  const shiftId='coop-shift-command-1';
  await doShift(ella,'shift-join',{recipe:'stew'});
  await doShift(blair,'shift-join',{recipe:'salad'});
  const together=await blair.m.wait(msg=>msg.world?.kitchenShift?.cooks[E]&&msg.world?.kitchenShift?.cooks[B]);
  assert.equal(together.world.kitchenShift.recipe,'stew');
  const move=async(client,actor,x,y)=>{
    await doShift(client,'shift-step',{shiftId,x,y});
    const arrived=await client.m.wait(msg=>{const p=msg.world?.kitchenShift?.cooks[actor];return p?.x===x&&p.y===y;});
    const delay=Math.max(0,arrived.world.kitchenShift.cooks[actor].arriveAt-Date.now()+20);
    await new Promise(resolve=>setTimeout(resolve,delay));
  };
  await move(ella,E,0,0);
  await doShift(ella,'shift-use',{shiftId,kind:'take-raw'});
  await move(ella,E,2,0);
  await doShift(ella,'shift-use',{shiftId,kind:'chop'});
  await move(blair,B,2,0);
  await doShift(blair,'shift-use',{shiftId,kind:'take'});
  const passed=await ella.m.wait(msg=>msg.world?.kitchenShift?.food?.holder===B);
  assert.equal(passed.world.kitchenShift.food.kind,'chopped');
  assert.deepEqual((await state(stub)).inventory,world.inventory);
  ella.ws.close();blair.ws.close();
});

test('two players rearrange shared furniture once, survive reopening and reject a stale second edit',async t=>{
  const mf=runtime();t.after(()=>mf.dispose());
  const ns=await mf.getDurableObjectNamespace('RABBIT_HOME'),name='shared-arrangement',stub=ns.get(ns.idFromName(name)),old=fixture();
  old.house={level:2,site:0,furniture:[{id:'our-chair',item:'chair',x:2,y:2,rotation:0}]};
  Object.assign(old.players[E],{zone:'inside',x:7,y:8});Object.assign(old.players[B],{zone:'inside',x:9,y:8});
  await seed(mf,stub,name,old);
  const initial=await state(stub);
  const e=await join(stub,E,3),b=await join(stub,B,3);
  const shared={furniture:'our-chair',expected:{x:2,y:2,rotation:0}};
  const results=await Promise.all([
    send(e,'rearrange','ella-chair-move',{...shared,x:3,y:4,rotation:3}),
    send(b,'rearrange','blair-chair-move',{...shared,x:4,y:4,rotation:2})
  ]);
  assert.equal(results.filter(r=>r.type==='ack').length,1);
  assert.match(results.find(r=>r.type==='error').message,/搭档/);
  const saved=await state(stub),winner=results[0].type==='ack'?e:b,id=results[0].type==='ack'?'ella-chair-move':'blair-chair-move',pose=results[0].type==='ack'?{x:3,y:4,rotation:3}:{x:4,y:4,rotation:2};
  assert.deepEqual(saved.house.furniture,[{id:'our-chair',item:'chair',...pose}]);
  assert.deepEqual(saved.inventory,initial.inventory);
  assert.equal((await send(winner,'rearrange',id,{...shared,...pose})).type,'ack');
  assert.equal((await state(stub)).revision,saved.revision);
  e.ws.close();b.ws.close();
  await mf.unsafeEvictDurableObject('homestead-test','RabbitHome',{name,webSockets:'hibernate'});
  const reopened=await join(stub,B,3);
  assert.deepEqual((await state(stub)).house,saved.house);
  assert.equal((await send(reopened,'rearrange','reopen-chair-turn',{furniture:'our-chair',expected:pose,...pose,rotation:(pose.rotation+1)%4})).type,'ack');
  reopened.ws.close();
});

test('village spaces synchronize dual entries and protect shared harvests across reconnects', async t => {
  const mf=runtime();t.after(()=>mf.dispose());
  const ns=await mf.getDurableObjectNamespace('RABBIT_HOME'),name='village-spaces',stub=ns.get(ns.idFromName(name));
  const world=migrateWorld(fixture());
  world.house={level:1,site:1,furniture:[]};
  Object.assign(world.players[E],{zone:'outside',x:6.12,y:20.25});
  Object.assign(world.players[B],{zone:'outside',x:6.92,y:20.25});
  await seed(mf,stub,name,world);
  const ella=await join(stub,E,5),blair=await join(stub,B,5),legacy=await join(stub,null,4);
  assert.equal((await send(ella,'enter-space','ella-orchard-enter',{space:'orchard'})).type,'ack');
  await blair.m.wait(d=>d.world?.players[E].zone==='orchard');
  await legacy.m.wait(d=>d.code==='update');
  assert.equal((await stub.fetch('https://home/world?app=4')).status,409);
  assert.equal((await send(blair,'enter-space','blair-orchard-enter',{space:'orchard'})).type,'ack');
  const {world:entered}=await ella.m.wait(d=>d.world?.players[B].zone==='orchard');
  assert.equal(entered.villageSpaces,true);
  assert.notEqual(entered.players[E].x,entered.players[B].x);
  assert.equal((await send(ella,'space-pick','ella-pick-remote',{plant:'apple'})).type,'error');
  assert.equal((await send(blair,'exit','blair-orchard-exit')).type,'ack');
  ella.ws.close();blair.ws.close();legacy.ws.close();
  await mf.unsafeEvictDurableObject('homestead-test','RabbitHome',{name,webSockets:'hibernate'});
  const read=async()=>(await(await stub.fetch('https://home/world?app=5')).json()).world;
  const saved=await read();
  assert.equal(saved.players[E].zone,'orchard');
  assert.equal(saved.players[B].zone,'outside');
  saved.recent=[];
  for(const [actor,x] of [[E,1.95],[B,2.88]])Object.assign(saved.players[actor],{zone:'orchard',x,y:4.21});
  await seed(mf,stub,name,saved);
  const a=await join(stub,E,5),b=await join(stub,B,5);
  const replies=await Promise.all([send(a,'space-pick','ella-first-apple',{plant:'apple'}),send(b,'space-pick','blair-first-apple',{plant:'apple'})]);
  assert.equal(replies.filter(reply=>reply.type==='ack').length,1);
  const harvested=await read();
  assert.equal(harvested.inventory['fruit:apple'],1);
  assert.ok(harvested.progress.spacePicks.apple>Date.now());
  a.ws.close();b.ws.close();
  await mf.unsafeEvictDurableObject('homestead-test','RabbitHome',{name,webSockets:'hibernate'});
  assert.deepEqual((await read()).progress.spacePicks,harvested.progress.spacePicks);
});

test('both gardeners share flower beds and only one seed or flower changes hands per bed',async t=>{
  const mf=runtime();t.after(()=>mf.dispose());
  const ns=await mf.getDurableObjectNamespace('RABBIT_HOME'),name='flower-beds',stub=ns.get(ns.idFromName(name));
  const read=async()=>(await(await stub.fetch('https://home/world?app=6')).json()).world;
  const world=migrateWorld(fixture());
  world.house={level:1,site:1,furniture:[]};
  Object.assign(world.players[E],{zone:'outside',x:7.15,y:9.24});
  Object.assign(world.players[B],{zone:'outside',x:7.75,y:9.56});
  await seed(mf,stub,name,world);
  const ella=await join(stub,E,6),blair=await join(stub,B,6),legacy=await join(stub,null,5);
  assert.equal((await send(ella,'enter-space','flower-enter-ella',{space:'flower-house'})).type,'ack');
  const entry=await blair.m.wait(d=>d.world?.players[E].zone==='flower-house');
  assert.equal(entry.world.inventory['seed:tulip'],2);
  assert.equal(entry.world.flowerBeds.length,12);
  await legacy.m.wait(d=>d.code==='update');
  assert.equal((await stub.fetch('https://home/world?app=5')).status,409);
  assert.equal((await send(blair,'enter-space','flower-enter-blair',{space:'flower-house'})).type,'ack');
  ella.ws.close();blair.ws.close();legacy.ws.close();
  await mf.unsafeEvictDurableObject('homestead-test','RabbitHome',{name,webSockets:'hibernate'});
  const inside=await read();
  assert.ok(Object.values(inside.players).every(p=>p.zone==='flower-house'));
  inside.recent=[];
  Object.assign(inside.players[E],{x:2.25,y:3.2});
  Object.assign(inside.players[B],{x:2.25,y:4.73});
  await seed(mf,stub,name,inside);
  let a=await join(stub,E,6),b=await join(stub,B,6);
  const plant=await Promise.all([send(a,'plant-flower','flower-plant-ella',{bed:0,crop:'tulip'}),send(b,'plant-flower','flower-plant-blair',{bed:0,crop:'tulip'})]);
  assert.equal(plant.filter(d=>d.type==='ack').length,1);
  assert.equal((await read()).inventory['seed:tulip'],1);
  assert.equal((await send(b,'water-flower','flower-blair-water',{bed:0})).type,'ack');
  const wet=await a.m.wait(d=>d.world?.flowerBeds?.[0].wateredAt!=null);
  assert.equal(wet.world.flowerBeds[0].durationMs,90_000);
  assert.equal((await send(a,'harvest-flower','flower-too-early',{bed:0})).type,'error');
  a.ws.close();b.ws.close();
  await mf.unsafeEvictDurableObject('homestead-test','RabbitHome',{name,webSockets:'hibernate'});
  const growing=await read();growing.recent=[];
  assert.equal(growing.flowerBeds[0].wateredAt,wet.world.flowerBeds[0].wateredAt);
  growing.flowerBeds[0].wateredAt=Date.now()-91_000;
  await seed(mf,stub,name,growing);
  a=await join(stub,E,6);b=await join(stub,B,6);
  const pick=await Promise.all([send(a,'harvest-flower','flower-pick-ella',{bed:0}),send(b,'harvest-flower','flower-pick-blair',{bed:0})]);
  assert.equal(pick.filter(d=>d.type==='ack').length,1);
  const harvested=await read();
  assert.equal(harvested.inventory['flower:tulip'],1);
  assert.equal(harvested.flowerBeds[0].crop,null);
  a.ws.close();b.ws.close();
});

test('a bouquet and its private note survive an offline recipient, retries and reopening the inbox',async t=>{
  const mf=runtime();t.after(()=>mf.dispose());
  const ns=await mf.getDurableObjectNamespace('RABBIT_HOME'),name='private-bouquet',stub=ns.get(ns.idFromName(name));
  const world=migrateWorld(fixture());
  world.house={level:1,site:1,furniture:[]};
  Object.assign(world.players[E],{zone:'flower-house',x:5.25,y:3.24});
  world.inventory['flower:bouquet']=1;
  await seed(mf,stub,name,world);
  const ella=await join(stub,E,6),guest=await join(stub,null,6);
  const text='在温室摘了一束花。<给你> 🌷',gift='bouquet-deliver-offline';
  const sends=await Promise.all([
    send(ella,'send-bouquet',gift,{text}),
    send(ella,'send-bouquet','bouquet-second-send',{text:'还有一束。'}),
  ]);
  assert.equal(sends.filter(r=>r.type==='ack').length,1);
  assert.equal(sends[0].type,'ack');
  const updated=await ella.m.wait(d=>d.world?.inventory['flower:bouquet']===0);
  assert.deepEqual(updated.world.bouquetInbox,[]);
  const publicView=await guest.m.wait(d=>d.world?.inventory['flower:bouquet']===0);
  assert.equal(publicView.world.bouquetInbox,undefined);
  assert.equal(JSON.stringify(publicView).includes(text),false);
  assert.equal((await send(guest,'receive-bouquet','guest-bouquet-claim',{gift})).type,'error');
  assert.equal((await send(ella,'receive-bouquet','sender-bouquet-claim',{gift})).type,'error');
  ella.ws.close();guest.ws.close();

  await mf.unsafeEvictDurableObject('homestead-test','RabbitHome',{name,webSockets:'hibernate'});
  const blair=await join(stub,B,6);
  const inbox=(await blair.m.wait(d=>d.type==='world')).world.bouquetInbox;
  assert.equal(inbox.length,1);
  assert.equal(inbox[0].text,text);
  assert.equal(inbox[0].openedAt,null);
  assert.equal((await send(blair,'receive-bouquet','blair-bouquet-claim',{gift})).type,'ack');
  await blair.m.wait(d=>d.world?.bouquetInbox?.[0]?.openedAt!=null);
  blair.ws.close();
  await mf.unsafeEvictDurableObject('homestead-test','RabbitHome',{name,webSockets:'hibernate'});
  const restored=await join(stub,B,6);
  const received=(await restored.m.wait(d=>d.type==='world')).world.bouquetInbox;
  assert.equal(received.length,1);
  assert.equal(received[0].text,text);
  assert.ok(received[0].openedAt>0);
  restored.ws.close();
});

test('the received flower vase synchronizes, survives hibernation and packs back into the recipient inbox',async t=>{
  const mf=runtime();t.after(()=>mf.dispose());
  const ns=await mf.getDurableObjectNamespace('RABBIT_HOME'),name='display-bouquet',stub=ns.get(ns.idFromName(name));
  const world=migrateWorld(fixture());
  world.house={level:1,site:1,furniture:[]};
  const gift='received-bouquet-id',note='这束花给你。';
  world.bouquetGifts=[{id:gift,actor:E,recipient:B,text:note,createdAt:40,openedAt:41}];
  Object.assign(world.players[E],{zone:'inside',x:6.2,y:5.3});
  Object.assign(world.players[B],{zone:'inside',x:4,y:5.2});
  await seed(mf,stub,name,world);

  const receiver=await join(stub,B,7),other=await join(stub,E,7),old=await join(stub,null,6);
  const result=await send(receiver,'place-bouquet','display-gift-socket',{gift,x:2,y:2,rotation:1});
  assert.equal(result.type,'ack');
  const shown=(await other.m.wait(d=>d.world?.house.furniture.length===1)).world;
  assert.equal(shown.house.furniture[0].item,'gift-bouquet');
  assert.equal(shown.bouquetInbox.length,0);
  assert.equal(JSON.stringify(shown).includes(note),false);
  await old.m.wait(d=>d.code==='update');
  assert.equal((await stub.fetch('https://home/world?app=6')).status,409);
  receiver.ws.close();other.ws.close();old.ws.close();

  await mf.unsafeEvictDurableObject('homestead-test','RabbitHome',{name,webSockets:'hibernate'});
  const restored=await join(stub,B,7);
  const saved=(await restored.m.wait(d=>d.type==='world')).world;
  assert.equal(saved.bouquetInbox[0].furnitureId,'display-gift-socket');
  assert.equal(saved.house.furniture[0].rotation,1);
  assert.equal((await send(restored,'pack','pack-gift-socket',{furniture:'display-gift-socket'})).type,'ack');
  const packed=(await restored.m.wait(d=>d.world?.house.furniture.length===0)).world;
  assert.equal(packed.bouquetInbox[0].furnitureId,undefined);
  assert.equal(packed.bouquetInbox[0].text,note);
  restored.ws.close();
});

test('both florists can buy seeds without spending the same shared coins twice',async t=>{
  const mf=runtime();t.after(()=>mf.dispose());
  const ns=await mf.getDurableObjectNamespace('RABBIT_HOME'),name='florist-seed-sales',stub=ns.get(ns.idFromName(name));
  const world=migrateWorld(fixture());
  world.house={level:1,site:1,furniture:[]};
  world.coins=2;
  Object.assign(world.players[E],{zone:'flower-house',x:4.72,y:3.2});
  Object.assign(world.players[B],{zone:'flower-house',x:5.78,y:3.2});
  await seed(mf,stub,name,world);
  const a=await join(stub,E,7),b=await join(stub,B,7);
  const first=(await a.m.wait(d=>d.type==='world')).world;
  assert.equal(first.flowerSeedShop,true);
  const purchase={item:'seed:daisy',quantity:2};
  const results=await Promise.all([send(a,'buy','ella-flower-seed-check',purchase),send(b,'buy','blair-flower-seed-check',purchase)]);
  assert.equal(results.filter(r=>r.type==='ack').length,1);
  const latest=(await b.m.wait(d=>d.world?.coins===0)).world;
  assert.equal(latest.inventory['seed:daisy'],first.inventory['seed:daisy']+2);
  a.ws.close();b.ws.close();
  await mf.unsafeEvictDurableObject('homestead-test','RabbitHome',{name,webSockets:'hibernate'});
  const updated=(await(await stub.fetch('https://home/world?app=7')).json()).world;
  assert.equal(updated.coins,0);
  assert.equal(updated.inventory['seed:daisy'],latest.inventory['seed:daisy']);
});

test('rain garden upgrades the shared room once and both players see its new flowers',async t=>{
  const mf=runtime();t.after(()=>mf.dispose());
  const ns=await mf.getDurableObjectNamespace('RABBIT_HOME'),name='rain-garden',stub=ns.get(ns.idFromName(name));
  const world=migrateWorld(fixture());
  world.house={level:1,site:1,furniture:[]};
  world.flowerBeds=Array.from({length:4},()=>({crop:null,wateredAt:null}));
  world.flowerBeds[1]={crop:'tulip',wateredAt:123456,durationMs:90000};
  Object.assign(world.players[E],{zone:'flower-house',x:3.66,y:3.2});
  Object.assign(world.players[B],{zone:'flower-house',x:3.66,y:4.75});
  await seed(mf,stub,name,world);
  const a=await join(stub,E,'7&garden=1'),b=await join(stub,B,8),legacy=await join(stub,null,7);
  const first=(await a.m.wait(d=>d.type==='world')).world;
  assert.equal(first.flowerGarden,true);
  assert.equal(first.flowerBeds.length,12);
  assert.deepEqual(first.flowerBeds[1],world.flowerBeds[1]);
  const plant={bed:4,crop:'rose'};
  const results=await Promise.all([send(a,'plant-flower','ella-garden-rose',plant),send(b,'plant-flower','blair-garden-rose',plant)]);
  assert.equal(results.filter(r=>r.type==='ack').length,1);
  await legacy.m.wait(d=>d.code==='update');
  assert.equal((await send(b,'water-flower','water-shared-rose',{bed:4})).type,'ack');
  const watered=(await a.m.wait(d=>d.world?.flowerBeds?.[4]?.wateredAt!=null)).world;
  assert.equal(watered.inventory['seed:rose'],1);
  assert.equal(watered.flowerBeds[4].crop,'rose');
  a.ws.close();b.ws.close();legacy.ws.close();
  await mf.unsafeEvictDurableObject('homestead-test','RabbitHome',{name,webSockets:'hibernate'});
  assert.equal((await stub.fetch('https://home/world?app=7')).status,409);
  const saved=(await(await stub.fetch('https://home/world?app=7&garden=1')).json()).world;
  assert.deepEqual(saved.flowerBeds,watered.flowerBeds);
  assert.equal(saved.inventory['seed:rose'],1);
});

test('v9 seed and cut flower purchases are shared, persisted and idempotent',async t=>{
  const mf=runtime();t.after(()=>mf.dispose());
  const ns=await mf.getDurableObjectNamespace('RABBIT_HOME'),name='flower-market',stub=ns.get(ns.idFromName(name));
  const world=migrateWorld(fixture());
  world.house={level:1,site:1,furniture:[]};
  world.flowerBeds=Array.from({length:8},()=>({crop:null,wateredAt:null}));
  world.flowerBeds[7]={crop:'rose',wateredAt:123456,durationMs:120000};
  world.coins=50;
  for(const p of Object.values(world.players))Object.assign(p,{zone:'outside',x:SHOP.x,y:SHOP.y+1.2});
  await seed(mf,stub,name,world);
  const query='7&garden=1&market=1',a=await join(stub,E,query),b=await join(stub,B,9),legacy=await join(stub,null,8);
  const initial=(await a.m.wait(d=>d.type==='world')).world;
  assert.equal(initial.flowerMarket,true);
  assert.equal(initial.flowerBeds.length,12);
  assert.deepEqual(initial.flowerBeds[7],world.flowerBeds[7]);
  assert.equal(initial.inventory['seed:nemophila'],2);
  const packet={item:'seed:nemophila',quantity:2};
  for(let i=0;i<2;i++)assert.equal((await send(a,'buy','buy-nemophila-packets',packet)).type,'ack');
  await legacy.m.wait(d=>d.code==='update');
  const shared=(await b.m.wait(d=>d.world?.inventory?.['seed:nemophila']===4)).world;
  assert.equal(shared.coins,46);
  const cut={item:'flower:nemophila',quantity:1};
  assert.equal((await send(b,'buy','buy-cut-nemophila',cut)).type,'ack');
  const flowers=(await a.m.wait(d=>d.world?.inventory?.['flower:nemophila']===1)).world;
  assert.equal(flowers.coins,39);
  assert.equal((await send(a,'sell','resell-cut-nemophila',cut)).type,'ack');
  const saved=(await(await stub.fetch('https://home/world?app='+query)).json()).world;
  assert.equal(saved.coins,44);
  assert.equal(saved.inventory['seed:nemophila'],4);
  assert.equal(saved.inventory['flower:nemophila'],0);
  assert.deepEqual(saved.flowerBeds[7],world.flowerBeds[7]);
});
