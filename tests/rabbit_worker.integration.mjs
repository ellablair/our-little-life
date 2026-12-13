import { SHOP } from '../assets/rabbit-village/village-layout.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Miniflare } from 'miniflare';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import { newWorld } from '../assets/rabbit-village/model.mjs';
import { HAMMER_RECOVERY } from '../assets/rabbit-village/hammer.mjs';
const E='362587048',B='125933835';
function runtime({fixture=false}={}){
 const modules={'worker.mjs':{type:'esm',contents:readFileSync(resolve('editor-auth/data/rabbit-worker/worker.js'),'utf8')}};
 if(fixture)modules['fixture.mjs']={type:'esm',contents:readFileSync('tests/fixtures/homestead-worker.mjs','utf8')};
 const manifest={mainModule:fixture?'fixture.mjs':'worker.mjs',modules};
 return new Miniflare({workers:[{config:{name:'rabbit-test',compatibilityDate:'2026-11-30',manifest,env:{GITHUB_CLIENT_SECRET:{type:'text',value:'integration-test-only'},RABBIT_HOME:{type:'durable-object',worker:'rabbit-test',exportName:'RabbitHome'}},exports:{RabbitHome:{type:'durable-object',storage:'sqlite'}}},dev:{unsafeRegisterWorker:false}}]});
}
function messages(ws){const seen=[],waiters=[];ws.addEventListener('message',event=>{const data=JSON.parse(event.data);seen.push(data);for(const waiter of [...waiters])if(waiter.predicate(data)){clearTimeout(waiter.timer);waiters.splice(waiters.indexOf(waiter),1);waiter.resolve(data);}});return{seen,wait(predicate){const previous=seen.find(predicate);if(previous)return Promise.resolve(previous);return new Promise((resolve,reject)=>{const waiter={predicate,resolve,timer:setTimeout(()=>reject(new Error('WebSocket response timed out: '+predicate.toString()+'; received '+JSON.stringify(seen.slice(-8).map(d=>({type:d.type,id:d.id,message:d.message,revision:d.world?.revision}))))),4000)};waiters.push(waiter);});}};}
async function join(stub,actor){let ticket;if(actor){const r=await stub.fetch('https://home/ticket',{method:'POST',headers:{'X-Home-Actor':actor,'X-Home-Expires':String(Date.now()+3600000)}});ticket=(await r.json()).ticket;}const headers={Upgrade:'websocket','Sec-WebSocket-Protocol':'rabbit-home.v1'+(ticket?', ticket.'+ticket:'')};const r=await stub.fetch('https://home/socket?app=3',{headers});assert.equal(r.status,101);const ws=r.webSocket,m=messages(ws);ws.accept();await m.wait(d=>d.type==='world');return {ws,m,ticket};}

test('a push reaches both sockets and preserves the pair across hibernation',async t=>{
 const mf=runtime();t.after(()=>mf.dispose());
 const ns=await mf.getDurableObjectNamespace('RABBIT_HOME'),name='rabbit-pushing',stub=ns.get(ns.idFromName(name));
 const ella=await join(stub,E),blair=await join(stub,B);
 const original=(await ella.m.wait(d=>d.type==='world')).world;
 const {x,y}=original.players[E];
 ella.ws.send(JSON.stringify({action:'move',x,y,heading:-Math.PI/2,push:{x:-1,y:0}}));
 const pushed=d=>d.type==='positions'&&d.push?.target===B;
 const result=await ella.m.wait(pushed);
 assert.deepEqual(await blair.m.wait(pushed),result);
 assert.ok(result.players[B].x<original.players[B].x);
 assert.ok(result.players[E].x<original.players[E].x);
 await mf.unsafeEvictDurableObject('rabbit-test','RabbitHome',{name,webSockets:'hibernate'});
 const current=(await(await stub.fetch('https://home/world?app=3')).json()).world;
 assert.deepEqual(current.players,result.players);
 assert.deepEqual(current.inventory,original.inventory);
 assert.equal(current.revision,original.revision);
 ella.ws.close();blair.ws.close();
});

test('wooden hammer swings sync in both directions and leave the shared save untouched', async t => {
 const mf=runtime();t.after(()=>mf.dispose());
 const ns=await mf.getDurableObjectNamespace('RABBIT_HOME'),stub=ns.get(ns.idFromName('hammer-world'));
 const ella=await join(stub,E),blair=await join(stub,B),visitor=await join(stub);
 const send=(client,input)=>client.ws.send(JSON.stringify(input));
 const read=async()=>(await (await stub.fetch('https://home/world?app=3')).json()).world;
 const before=await read();
 send(visitor,{action:'hammer'});
 assert.match((await visitor.m.wait(d=>d.type==='error')).message,/登录/);
 send(ella,{action:'hammer'});
 const hit=await ella.m.wait(d=>d.type==='hammer');
 assert.equal(hit.actor,E);
 assert.equal(hit.target,B);
 assert.deepEqual(await blair.m.wait(d=>d.type==='hammer'),hit);

 send(ella,{action:'hammer'});
 send(blair,{action:'hammer'});
 send(ella,{action:'move',x:before.players[E].x,y:before.players[E].y,heading:0});
 send(blair,{action:'move',x:before.players[B].x,y:before.players[B].y,heading:0});
 await ella.m.wait(d=>d.type==='positions'&&d.players[E].movedAt>0&&d.players[B].movedAt>0);
 assert.equal(ella.m.seen.filter(d=>d.type==='hammer').length,1);
 await new Promise(resolve=>setTimeout(resolve,HAMMER_RECOVERY+60));
 send(blair,{action:'hammer'});
 const returnHit=await ella.m.wait(d=>d.type==='hammer'&&d.actor===B);
 assert.equal(returnHit.target,E);
 const after=await read();
 assert.equal(after.revision,before.revision);
 assert.deepEqual(after.inventory,before.inventory);
 assert.equal(after.coins,before.coins);
 assert.deepEqual(Object.keys(after).sort(),Object.keys(before).sort());
 for(const player of [ella,blair,visitor])player.ws.close();
});

test('real Durable Object sockets enforce read-only viewers, controller takeover, idempotency and shared persistence',async t=>{
 const mf=runtime({fixture:true});t.after(()=>mf.dispose());const ns=await mf.getDurableObjectNamespace('RABBIT_HOME'),stub=ns.get(ns.idFromName('integration-world'));
 const seeded=newWorld();
 for(const [i,p]of Object.values(seeded.players).entries())Object.assign(p,{x:SHOP.x-1+i,y:SHOP.y+3});
 await stub.fetch('https://home/__fixture_seed',{method:'POST',body:JSON.stringify(seeded)});
 await mf.unsafeEvictDurableObject('rabbit-test','RabbitHome',{name:'integration-world',webSockets:'hibernate'});
 const e=await join(stub,E),b=await join(stub,B),viewer=await join(stub),second=await join(stub,E);
 assert.equal((await e.m.wait(d=>d.type==='identity')).controller,true);assert.equal((await second.m.wait(d=>d.type==='identity')).controller,false);
 viewer.ws.send(JSON.stringify({action:'buy',item:'seed:carrot',id:'viewer-write-123'}));assert.match((await viewer.m.wait(d=>d.type==='error')).message,/登录/);
 // Server-owned state persists a valid action and broadcasts exactly one revision.
 e.ws.send(JSON.stringify({action:'move',x:SHOP.x-.3,y:SHOP.y+2.2,heading:0}));await e.m.wait(d=>d.type==='positions');
 e.ws.send(JSON.stringify({action:'buy',item:'seed:carrot',id:'purchase-once-123'}));await e.m.wait(d=>d.type==='ack'&&d.id==='purchase-once-123');
 const shared=await b.m.wait(d=>d.type==='world'&&d.world.revision===1);assert.equal(shared.world.coins,18);assert.equal(shared.world.inventory['seed:carrot'],7);
 e.ws.send(JSON.stringify({action:'buy',item:'seed:carrot',id:'purchase-once-123'}));
 const saved=await(await stub.fetch('https://home/world')).json();assert.equal(saved.world.revision,1);assert.equal(saved.world.coins,18);
 b.ws.send(JSON.stringify({action:'move',x:SHOP.x-.3,y:SHOP.y+2.2,heading:0}));
 assert.equal((await b.m.wait(d=>d.type==='error'&&d.code==='movement')).player.y,SHOP.y+3);
 b.ws.send(JSON.stringify({action:'move',x:SHOP.x-1.3,y:SHOP.y+2.2,heading:0}));await b.m.wait(d=>d.type==='positions'&&d.players[B].y===SHOP.y+2.2);
 e.ws.send(JSON.stringify({action:'buy',item:'seed:tomato',id:'concurrent-ella-123'}));b.ws.send(JSON.stringify({action:'buy',item:'seed:tomato',id:'concurrent-blair-123'}));
 await Promise.all([e.m.wait(d=>d.type==='ack'&&d.id==='concurrent-ella-123'),b.m.wait(d=>d.type==='ack'&&d.id==='concurrent-blair-123')]);
 const concurrent=await(await stub.fetch('https://home/world')).json();assert.equal(concurrent.world.coins,2);assert.equal(concurrent.world.inventory['seed:tomato'],2);assert.equal(concurrent.world.revision,3);
 e.ws.send(JSON.stringify({action:'buy',item:'seed:carrot',id:'last-coins-ella-123'}));b.ws.send(JSON.stringify({action:'buy',item:'seed:carrot',id:'last-coins-blair-123'}));
 await Promise.all([e.m.wait(d=>['ack','error'].includes(d.type)&&d.id==='last-coins-ella-123'),b.m.wait(d=>['ack','error'].includes(d.type)&&d.id==='last-coins-blair-123')]);
 const conserved=await(await stub.fetch('https://home/world')).json();assert.equal(conserved.world.coins,0);assert.equal(conserved.world.inventory['seed:carrot'],8);assert.equal(conserved.world.revision,4);
 await new Promise(resolve=>setTimeout(resolve,100));e.ws.send(JSON.stringify({action:'move',x:SHOP.x-.3,y:SHOP.y+2.6,heading:0}));await e.m.wait(d=>d.type==='positions'&&d.players[E].y===SHOP.y+2.6);
 await mf.unsafeEvictDurableObject('rabbit-test','RabbitHome',{name:'integration-world',webSockets:'hibernate'});
 const awakened=await(await stub.fetch('https://home/world')).json();assert.equal(awakened.world.players[E].y,SHOP.y+2.6);assert.equal(awakened.world.coins,0);
 const replay=await stub.fetch('https://home/socket',{headers:{Upgrade:'websocket','Sec-WebSocket-Protocol':'rabbit-home.v1, ticket.'+e.ticket}});assert.equal(replay.status,401);
 second.ws.send(JSON.stringify({action:'takeover'}));await e.m.wait(d=>d.type==='identity'&&d.controller===false);assert.equal((await second.m.wait(d=>d.type==='identity'&&d.controller===true)).user_id,E);
 e.ws.send(JSON.stringify({action:'buy',item:'seed:carrot',id:'old-controller-123'}));assert.match((await e.m.wait(d=>d.type==='error'&&d.id==='old-controller-123')).message,/另一个窗口/);
 for(const c of [e,b,viewer,second])c.ws.close();
 const restored=await join(stub,B);assert.equal((await restored.m.wait(d=>d.type==='world')).world.inventory['seed:carrot'],8);restored.ws.close();
});

test('a missed reel consumes its cast and a timed reel awards one shared fish even after replay and hibernation',async t=>{
 const mf=runtime();t.after(()=>mf.dispose());
 const ns=await mf.getDurableObjectNamespace('RABBIT_HOME'),stub=ns.get(ns.idFromName('fishing-world'));
 const e=await join(stub,E),b=await join(stub,B);
 const send=input=>e.ws.send(JSON.stringify(input));
 const partnerWorld=async revision=>(await b.m.wait(d=>d.type==='world'&&d.world.revision===revision)).world;
 const initial=await partnerWorld(0);
 // Walk to the bank within the real server's speed and movement rate limits.
 for(let x=15;x<=20;x++){
   if(x>15)await new Promise(resolve=>setTimeout(resolve,250));
   send({action:'move',x,y:18.6,heading:0});
   await e.m.wait(d=>d.type==='positions'&&d.players[E].x===x);
 }
 send({id:'cast-early',action:'cast'});
 const first=(await partnerWorld(1)).players[E].fishing;
 assert.equal(first.id,'cast-early');
 send({id:'reel-early',action:'catch',castId:first.id});
 const miss=await partnerWorld(2);
 assert.equal(miss.players[E].fishing,null);
 assert.equal(miss.players[E].lastReel.castId,first.id);
 assert.equal(miss.players[E].lastReel.fish,null);
 assert.deepEqual(miss.inventory,initial.inventory);
 assert.deepEqual(miss.fishBook,initial.fishBook);

 send({id:'cast-again',action:'cast'});
 const cast=(await partnerWorld(3)).players[E].fishing;
 assert.equal(cast.id,'cast-again');
 send({id:'stale-reel',action:'catch',castId:first.id});
 await e.m.wait(d=>d.type==='error'&&d.id==='stale-reel');
 // Aim at the first crossing using this cast's clock and target, not a fixed bite delay.
 const pressedAt=Math.round(cast.biteAt+cast.center*(cast.until-cast.biteAt)/2);
 await new Promise(resolve=>setTimeout(resolve,Math.max(0,pressedAt-Date.now()+10)));
 const reel={id:'reel-timed',action:'catch',castId:cast.id,pressedAt,rare:'client-choice',actor:B};
 send(reel);
 await e.m.wait(d=>d.type==='ack'&&d.id===reel.id);
 const caught=await partnerWorld(4);
 assert.equal(caught.players[E].fishing,null);
 assert.equal(caught.players[E].lastReel.castId,cast.id);
 assert.equal(caught.players[E].lastReel.fish,cast.fish);
 const {rare}=caught.players[E].lastReel;
 assert.equal(typeof rare,'boolean');
 assert.deepEqual(caught.inventory,{...initial.inventory,[(rare?'rare:':'fish:')+cast.fish]:1});
 const entry=caught.fishBook[cast.fish][E];
 assert.equal(entry.count,1);
 assert.equal(entry.rare,Number(rare));
 assert.ok(Number.isSafeInteger(entry.firstAt)&&entry.firstAt>=cast.biteAt);
 assert.equal(caught.fishBook[cast.fish][B]?.count??0,0);

 // Wait for a fresh acknowledgement so the replay has reached the worker before eviction.
 const replay=messages(e.ws);
 send(reel);
 await replay.wait(d=>d.type==='ack'&&d.id===reel.id);
 await mf.unsafeEvictDurableObject('rabbit-test','RabbitHome',{name:'fishing-world',webSockets:'hibernate'});
 const reopened=await join(stub,B);
 const saved=await reopened.m.wait(d=>d.type==='world');
 assert.equal(saved.world.revision,4);
 assert.deepEqual(saved.world.inventory,caught.inventory);
 assert.deepEqual(saved.world.fishBook,caught.fishBook);
 const visible=await(await stub.fetch('https://home/world?app=3')).json();
 assert.deepEqual(visible.world.inventory,caught.inventory);
 assert.equal(visible.world.fishBook,undefined);
 const viewer=await join(stub);
 assert.equal((await viewer.m.wait(d=>d.type==='world')).world.fishBook,undefined);
 e.ws.close();b.ws.close();reopened.ws.close();viewer.ws.close();
});

test('the cottage aquarium conserves one rare fish through competing moves, retries and hibernation',async t=>{
 const mf=runtime({fixture:true});t.after(()=>mf.dispose());
 const ns=await mf.getDurableObjectNamespace('RABBIT_HOME'),name='aquarium-world',stub=ns.get(ns.idFromName(name));
 const hibernate=()=>mf.unsafeEvictDurableObject('rabbit-test','RabbitHome',{name,webSockets:'hibernate'});
 const initial=newWorld();
 Object.assign(initial.house,{level:1,site:0});
 for(const p of Object.values(initial.players))Object.assign(p,{zone:'inside',x:5,y:1.5});
 initial.inventory['rare:minnow']=1;
 initial.fishBook.minnow={[E]:{count:1,rare:1,firstAt:1700000000000}};
 const seeded=await stub.fetch('https://home/__fixture_seed',{method:'POST',body:JSON.stringify(initial)});
 assert.equal(seeded.status,200);await hibernate();
 const e=await join(stub,E),b=await join(stub,B);
 const send=(client,action,id,inbox=client.m)=>{
   client.ws.send(JSON.stringify({action,id,fish:'minnow'}));
   return inbox.wait(d=>['ack','error'].includes(d.type)&&d.id===id);
 };
 const compete=async action=>{
   const clients=[e,b],ids=[action+'-ella',action+'-blair'];
   const results=await Promise.all(clients.map((c,i)=>send(c,action,ids[i])));
   assert.deepEqual(results.map(d=>d.type).sort(),['ack','error']);
   const winner=results.findIndex(d=>d.type==='ack');
   const replay=messages(clients[winner].ws);
   assert.equal((await send(clients[winner],action,ids[winner],replay)).type,'ack');
 };
 const check=async (revision,inTank)=>{
   const observer=await join(stub,B);
   const {world}=await observer.m.wait(d=>d.type==='world');
   assert.equal(world.revision,revision);
   assert.deepEqual(world.aquarium,inTank?['minnow']:[]);
   assert.equal(world.inventory['rare:minnow']??0,inTank?0:1);
   assert.deepEqual(world.fishBook,initial.fishBook);
   const visible=await(await stub.fetch('https://home/world?app=3')).json();
   assert.deepEqual(visible.world.aquarium,world.aquarium);
   assert.equal(visible.world.fishBook,undefined);
   observer.ws.close();
 };
 await compete('stock-fish');
 await hibernate();
 await check(1,true);
 assert.equal((await send(e,'exit','exit-aquarium')).type,'ack');
 assert.equal((await send(e,'retrieve-fish','outside-tank')).type,'error');
 assert.equal((await send(e,'enter','enter-aquarium')).type,'ack');
 await compete('retrieve-fish');
 await hibernate();
 await check(4,false);
 e.ws.close();b.ws.close();
});

test('memes reach the other player, reject viewers and repeat spam, and survive reconnects',async t=>{
 const mf=runtime();t.after(()=>mf.dispose());const ns=await mf.getDurableObjectNamespace('RABBIT_HOME'),stub=ns.get(ns.idFromName('meme-world'));
 const e=await join(stub,E),b=await join(stub,B),viewer=await join(stub),second=await join(stub,E);
 viewer.ws.send(JSON.stringify({action:'meme',meme:'hug',id:'meme-viewer-123'}));assert.match((await viewer.m.wait(d=>d.type==='error'&&d.id==='meme-viewer-123')).message,/登录/);
 second.ws.send(JSON.stringify({action:'meme',meme:'hug',id:'meme-tab-123'}));assert.match((await second.m.wait(d=>d.type==='error'&&d.id==='meme-tab-123')).message,/另一个窗口/);
 const first={action:'meme',meme:'hug',id:'meme-ella-123'};e.ws.send(JSON.stringify(first));await e.m.wait(d=>d.type==='ack'&&d.id===first.id);
 const received=await b.m.wait(d=>d.type==='world'&&d.world.memes?.[0]?.id===first.id);assert.equal(received.world.memes[0].actor,E);
 e.ws.send(JSON.stringify(first));e.ws.send(JSON.stringify({action:'meme',meme:'kiss',id:'meme-fast-123'}));assert.match((await e.m.wait(d=>d.type==='error'&&d.id==='meme-fast-123')).message,/两秒/);
 b.ws.send(JSON.stringify({action:'meme',meme:'love',id:'meme-blair-123'}));await b.m.wait(d=>d.type==='ack'&&d.id==='meme-blair-123');
 const shared=await e.m.wait(d=>d.type==='world'&&d.world.memes?.length===2);assert.equal(shared.world.coins,20);assert.equal(shared.world.revision,2);
 for(const c of [e,b,viewer,second])c.ws.close();await mf.unsafeEvictDurableObject('rabbit-test','RabbitHome',{name:'meme-world',webSockets:'hibernate'});
 const reopened=await join(stub,E);assert.deepEqual((await reopened.m.wait(d=>d.type==='world')).world.memes.map(m=>m.meme),['hug','love']);reopened.ws.close();
});

test('private chat reaches both members, is redacted from public sockets and persists after hibernation',async t=>{
 const mf=runtime();t.after(()=>mf.dispose());const ns=await mf.getDurableObjectNamespace('RABBIT_HOME'),stub=ns.get(ns.idFromName('private-chat-world'));
 const e=await join(stub,E),b=await join(stub,B),viewer=await join(stub),second=await join(stub,E);
 viewer.ws.send(JSON.stringify({action:'chat',text:'visitor text',id:'private-viewer-123'}));assert.match((await viewer.m.wait(d=>d.type==='error'&&d.id==='private-viewer-123')).message,/登录/);
 second.ws.send(JSON.stringify({action:'chat',text:'other tab',id:'private-tab-123'}));assert.match((await second.m.wait(d=>d.type==='error'&&d.id==='private-tab-123')).message,/另一个窗口/);
 e.ws.send(JSON.stringify({action:'chat',text:'一起去湖边 🐟',id:'private-ella-123'}));await e.m.wait(d=>d.type==='ack'&&d.id==='private-ella-123');
 const shared=await b.m.wait(d=>d.type==='world'&&d.world.messages?.[0]?.id==='private-ella-123');assert.equal(shared.world.messages[0].text,'一起去湖边 🐟');
 await second.m.wait(d=>d.type==='world'&&d.world.messages?.[0]?.id==='private-ella-123');
 const publicSocket=await viewer.m.wait(d=>d.type==='world'&&d.world.revision===1);assert.equal(publicSocket.world.messages,undefined);assert.ok(!JSON.stringify(publicSocket).includes('一起去湖边'));
 const publicHttp=await(await stub.fetch('https://home/world')).json();assert.equal(publicHttp.world.messages,undefined);assert.equal(publicHttp.world.recent,undefined);
 b.ws.send(JSON.stringify({action:'chat',text:'我在这里等你。',id:'private-blair-123'}));await b.m.wait(d=>d.type==='ack'&&d.id==='private-blair-123');
 const reply=await e.m.wait(d=>d.type==='world'&&d.world.messages?.length===2);assert.equal(reply.world.coins,20);assert.equal(reply.world.inventory['seed:carrot'],6);
 for(const c of [e,b,viewer,second])c.ws.close();await mf.unsafeEvictDurableObject('rabbit-test','RabbitHome',{name:'private-chat-world',webSockets:'hibernate'});
 const reopened=await join(stub,B);assert.deepEqual((await reopened.m.wait(d=>d.type==='world')).world.messages.map(m=>m.text),['一起去湖边 🐟','我在这里等你。']);reopened.ws.close();
});


test('a public house visitor can read furnishings but cannot move players, edit furniture or use facilities',async t=>{
 const mf=runtime({fixture:true});t.after(()=>mf.dispose());
 const ns=await mf.getDurableObjectNamespace('RABBIT_HOME'),name='read-only-house-tour',stub=ns.get(ns.idFromName(name));
 const world=newWorld();world.house={level:1,site:0,furniture:[{id:'tour-chair',item:'chair',x:2,y:2,rotation:0}]};
 await stub.fetch('https://home/__fixture_seed',{method:'POST',body:JSON.stringify(world)});
 await mf.unsafeEvictDurableObject('rabbit-test','RabbitHome',{name,webSockets:'hibernate'});
 const viewer=await join(stub);
 const snapshot=(await viewer.m.wait(d=>d.type==='world')).world;
 assert.deepEqual(snapshot.house,world.house);
 const operations=[{action:'enter'},{action:'exit'},{action:'move',x:4,y:4,heading:0},
  {action:'place',item:'chair',x:4,y:4,rotation:0},{action:'rearrange',furniture:'tour-chair',x:4,y:4,rotation:0},
  {action:'pack',furniture:'tour-chair'},{action:'craft',recipe:'starsoup'},
  {action:'shift-start'},{action:'stock-fish',fish:'carp'},{action:'retrieve-fish',fish:'carp'},
  {action:'eat',item:'meal:starsoup'},{action:'push',x:1,y:0}];
 for(const [i,op]of operations.entries()){
  const id='readonly-tour-'+i;viewer.ws.send(JSON.stringify({...op,id}));
  const reply=await viewer.m.wait(d=>d.id===id&&d.type==='error');
  assert.match(reply.message,/登录/);
 }
 const after=(await(await stub.fetch('https://home/world?app=4')).json()).world;
 assert.deepEqual(after,snapshot);
 assert.equal(after.messages,undefined);assert.equal(after.fishBook,undefined);
 viewer.ws.close();
});

test('the production gateway carries the flower beds version over HTTP and WebSocket',async t=>{
 const mf=runtime({fixture:true});t.after(()=>mf.dispose());
 const ns=await mf.getDurableObjectNamespace('RABBIT_HOME');
 const stub=ns.get(ns.idFromName('ella-blair-v1'));
 const world=newWorld();world.progress.spacesStarted=true;world.progress.flowerBedsStarted=true;
 await stub.fetch('https://home/__fixture_seed',{method:'POST',body:JSON.stringify(world)});
 const origin='https://ellablair.github.io',gateway='https://home/rabbit-home';
 const current=await mf.dispatchFetch(gateway+'/world?app=6');
 assert.equal(current.status,200);
 assert.equal((await current.json()).world.villageSpaces,true);
 assert.equal((await mf.dispatchFetch(gateway+'/world?app=5')).status,409);
 const result=await mf.dispatchFetch(gateway+'/socket?app=6',{headers:{
   Origin:origin,Upgrade:'websocket','Sec-WebSocket-Protocol':'rabbit-home.v1'
 }});
 assert.equal(result.status,101);
 const ws=result.webSocket,m=messages(ws);ws.accept();
 assert.equal((await m.wait(data=>data.type==='world')).world.villageSpaces,true);
 ws.close();
});
