import test from 'node:test';
import assert from 'node:assert/strict';
import { newWorld, applyCommand, movePlayer, CROPS, roomSize, blocked, BENCH, SITES, houseDoor } from '../assets/rabbit-village/model.mjs';
import { sealHome, openHome, homeRoute } from '../editor-auth/home-auth.mjs';
const E='362587048', B='125933835', env={GITHUB_CLIENT_SECRET:'test-only-secret'}, origin='https://ours-editor-auth.example.workers.dev';
let sequence=0;const action=(w,who,a,detail={},time=1000000,rng=()=>.5)=>applyCommand(w,who,{action:a,id:'test-action-'+(++sequence),...detail},time,rng);
const go=(w,who,x,y,zone='outside')=>Object.assign(w.players[who],{x,y,zone});

test('a shared crop grows while away, is watered only once, and cannot be harvested twice',()=>{
 let w=newWorld();go(w,E,5,11);go(w,B,5,12);w=action(w,E,'plant',{plot:0,crop:'carrot'});assert.equal(w.inventory['seed:carrot'],5);
 assert.throws(()=>action(w,B,'harvest',{plot:0}),/长大/);w=action(w,E,'water',{plot:0});
 assert.throws(()=>action(w,E,'water',{plot:0}),/不需要/);assert.throws(()=>action(w,B,'harvest',{plot:0},{valueOf:()=>1000100}));
 const ripe=1000000+CROPS.carrot.minutes*60000;w=action(w,B,'harvest',{plot:0},ripe);assert.equal(w.inventory['crop:carrot'],1);assert.equal(w.plots[0].crop,null);
 assert.throws(()=>action(w,E,'harvest',{plot:0},ripe),/长大/);
});
test('buying, selling and building spend shared resources atomically and retry safely',()=>{
 let w=newWorld();go(w,E,14,17);const command={action:'buy',id:'purchase-retry-123',item:'seed:lettuce',quantity:2};w=applyCommand(w,E,command);assert.equal(w.coins,12);assert.equal(w.inventory['seed:lettuce'],2);
 assert.equal(applyCommand(w,E,command),w);assert.throws(()=>applyCommand(w,E,{...command,quantity:1}),/编号/);assert.throws(()=>action(w,E,'buy',{item:'seed:tomato',quantity:2}),/金币/);
 w.inventory['fish:carp']=2;w=action(w,E,'sell',{item:'fish:carp',quantity:2});assert.equal(w.coins,28);assert.throws(()=>action(w,E,'sell',{item:'fish:carp',quantity:1}),/没有/);
 w.coins=100;w.inventory.wood=30;w.inventory.stone=20;go(w,E,7.5,8.7);go(w,B,7,6);w=action(w,E,'build',{site:0});assert.equal(w.house.level,1);assert.equal(w.inventory.wood,10);assert.equal(w.coins,70);assert.equal(blocked(w,'outside',w.players[B].x,w.players[B].y),false);
 assert.throws(()=>action(w,B,'build',{site:1}),/空地/);
});
test('materials regenerate and empty wallets always retain a free fishing path',()=>{
 let w=newWorld();go(w,E,3,5);w=action(w,E,'gather',{node:'wood-1'});assert.equal(w.inventory.wood,3);assert.throws(()=>action(w,E,'gather',{node:'wood-1'}),/长出来/);w=action(w,E,'gather',{node:'wood-1'},1300001);assert.equal(w.inventory.wood,6);
 w.coins=0;go(w,E,20.8,14.8);w=action(w,E,'cast');const {biteAt}=w.players[E].fishing;assert.throws(()=>action(w,E,'catch',{},biteAt-1000),/咬钩/);w=action(w,E,'catch',{},biteAt);assert.equal(w.inventory['fish:carp'],1);assert.throws(()=>action(w,E,'catch',{},biteAt),/咬钩/);
});
test('the bench has two independent seats and scenery never advances crop time',()=>{
 let w=newWorld();go(w,E,21,19);go(w,B,22,20);w=action(w,E,'sit',{seat:0});assert.throws(()=>action(w,B,'sit',{seat:0}),/有人/);w=action(w,B,'sit',{seat:1});
 const before=JSON.stringify(w.plots);w=action(w,E,'mood',{mood:'aurora'});assert.equal(w.mood,'aurora');assert.equal(JSON.stringify(w.plots),before);w=action(w,E,'stand');assert.equal(w.players[B].zone,'lakeside');assert.equal(w.players[E].zone,'outside');assert.throws(()=>action(w,E,'mood',{mood:'stars'}),/坐到/);
});
test('both interior views use the same furniture footprints, inventory, door and expansion',()=>{
 let w=newWorld();w.house={level:1,site:0,furniture:[]};w.inventory['furniture:bed']=1;go(w,E,3,5,'inside');go(w,B,4,5,'inside');
 w=action(w,E,'place',{item:'bed',x:1,y:1});assert.equal(blocked(w,'inside',1.5,1.5),true);assert.equal(w.inventory['furniture:bed'],0);
 assert.throws(()=>action(w,B,'place',{item:'bed',x:5,y:6}),/没有/);w.inventory['furniture:chair']=1;assert.throws(()=>action(w,B,'place',{item:'chair',x:5,y:7}),/门口/);assert.throws(()=>action(w,B,'place',{item:'chair',x:3,y:5}),/站在/);
 w=action(w,B,'pack',{furniture:w.house.furniture[0].id});assert.equal(w.inventory['furniture:bed'],1);assert.equal(blocked(w,'inside',1.5,1.5),false);w=action(w,E,'exit');assert.deepEqual({x:w.players[E].x,y:w.players[E].y},houseDoor(w));
 w.coins=100;w.inventory.wood=40;w.inventory.stone=25;w=action(w,E,'upgrade');assert.deepEqual(roomSize(w),{w:14,h:10});
});
test('spectators, distant interactions, wall crossing and teleporting cannot change the world',()=>{
 const w=newWorld();assert.throws(()=>action(w,'visitor','plant',{plot:0,crop:'carrot'}),/只有/);assert.throws(()=>action(w,E,'plant',{plot:0,crop:'carrot'}),/走近/);assert.throws(()=>movePlayer(w,E,{x:1,y:1},1000000),/走不过/);
 go(w,E,20.8,11);assert.throws(()=>movePlayer(w,E,{x:21,y:11,heading:0},1000000),/走不过/);assert.equal(w.revision,0);
});
test('game credentials are encrypted, purpose-limited, expiring and identity-bound',async()=>{
 const sealed=await sealHome('github-private-token',E,false,env);assert.ok(sealed.session.startsWith('rh1.'));assert.ok(!sealed.session.includes('github-private-token'));assert.equal((await openHome(sealed.session,env)).user_id,E);
 assert.equal(await openHome(sealed.session,{GITHUB_CLIENT_SECRET:'different-secret'}),null);assert.equal(await openHome('cs1.'+sealed.session.slice(4),env),null);assert.equal(await openHome(sealed.session+'tampered',env),null);assert.equal(await openHome((await sealHome('token','other',false,env)).session,env),null);
});
test('only verified couple accounts with write access can receive game tickets',async()=>{
 const sealed=await sealHome('github-private-token',E,false,env);let calls=0;
 const binding={idFromName:name=>name,get:()=>({fetch:async req=>{calls++;assert.equal(req.headers.get('X-Home-Actor'),E);return Response.json({ticket:'fake-ticket'});}})};
 const request=(originHeader='https://ellablair.github.io',session=sealed.session)=>new Request(origin+'/rabbit-home/ticket',{method:'POST',headers:{Origin:originHeader,Authorization:'Bearer '+session,'X-Home-Actor':B}});
 const fetcher=async url=>Response.json(url.endsWith('/user')?{id:E}:{permissions:{push:true}});
 assert.equal((await homeRoute(request(),{...env,RABBIT_HOME:binding},fetcher)).status,200);assert.equal(calls,1);
 assert.equal((await homeRoute(request('https://attacker.example'),{...env,RABBIT_HOME:binding},fetcher)).status,403);
 assert.equal((await homeRoute(request(undefined,'cs1.invalid'),{...env,RABBIT_HOME:binding},fetcher)).status,401);
 const denied=async url=>Response.json(url.endsWith('/user')?{id:E}:{permissions:{push:false}});assert.equal((await homeRoute(request(),{...env,RABBIT_HOME:binding},denied)).status,403);assert.equal(calls,1);
});
test('both accounts renew their game login only after GitHub identity and write access are rechecked',async()=>{
 for(const actor of [E,B]){
  const original=await sealHome('private-'+actor,actor,false,env);let tickets=0;
  const binding={idFromName:n=>n,get:()=>({fetch:async request=>{tickets++;assert.equal(request.headers.get('X-Home-Actor'),actor);const expires_at=Number(request.headers.get('X-Home-Expires'));assert.ok(expires_at>Date.now()+29*86400000);return Response.json({ticket:'one-use',user_id:actor,expires_at});}})};
  const request=()=>new Request(origin+'/rabbit-home/ticket',{method:'POST',headers:{Origin:'https://ellablair.github.io',Authorization:'Bearer '+original.session}});
  const fetcher=async url=>Response.json(url.endsWith('/user')?{id:actor}:{permissions:{push:true}});
  const response=await homeRoute(request(),{...env,RABBIT_HOME:binding},fetcher),body=await response.text(),renewed=JSON.parse(body);
  assert.equal(response.status,200);assert.equal(renewed.user_id,actor);assert.equal(renewed.ticket,'one-use');assert.notEqual(renewed.session,original.session);assert.ok(!body.includes('private-'+actor));
  const opened=await openHome(renewed.session,env);assert.equal(opened.user_id,actor);assert.equal(opened.token,'private-'+actor);assert.equal(opened.expires_at,renewed.expires_at);
  const mismatch=async url=>Response.json(url.endsWith('/user')?{id:actor===E?B:E}:{permissions:{push:true}});
  assert.equal((await homeRoute(request(),{...env,RABBIT_HOME:binding},mismatch)).status,403);
  const revoked=async()=>new Response('{}',{status:401});assert.equal((await homeRoute(request(),{...env,RABBIT_HOME:binding},revoked)).status,401);assert.equal(tickets,1);
 }
});
test('public viewing exposes no editing identity and a missing service fails without resetting data',async()=>{
 assert.equal((await homeRoute(new Request(origin+'/rabbit-home/world'),env)).status,503);
 const binding={idFromName:n=>n,get:()=>({fetch:async req=>{assert.equal(req.headers.get('X-Home-Actor'),null);return Response.json({world:newWorld()});}})};
 const response=await homeRoute(new Request(origin+'/rabbit-home/world'),{...env,RABBIT_HOME:binding});assert.equal(response.status,200);assert.equal(response.headers.get('Access-Control-Allow-Origin'),'https://ellablair.github.io');
});
