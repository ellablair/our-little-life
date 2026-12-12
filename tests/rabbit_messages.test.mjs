import test from 'node:test';
import assert from 'node:assert/strict';
import { newWorld, applyCommand, publicWorld } from '../assets/rabbit-village/model.mjs';
import { messageText } from '../assets/rabbit-village/messages.mjs';
const E='362587048', B='125933835';
const chat=(id,text)=>({action:'chat',id,text});
test('both players can chat in every scene without changing their shared progress',()=>{
 let w=newWorld();for(const [i,zone] of ['outside','inside','lakeside'].entries()){
  w.players[E].zone=zone;const before=structuredClone(w);w=applyCommand(w,E,chat('ella-line-'+i,'  一起去钓鱼吧 🐟  '),10000+i*2000);
  assert.equal(w.messages.at(-1).text,'一起去钓鱼吧 🐟');assert.deepEqual(w.inventory,before.inventory);assert.deepEqual(w.players,before.players);assert.deepEqual(w.plots,before.plots);assert.deepEqual(w.house,before.house);assert.equal(w.coins,before.coins);
 }
 w=applyCommand(w,B,chat('blair-line-1','好呀，等你。'),16000);assert.equal(w.messages.at(-1).actor,B);
});
test('private text stays out of public snapshots and retry records',()=>{
 const w=applyCommand(newWorld(),E,chat('private-line-1','a message between us'),10000);
 for(const actor of [null,'visitor','toString','__proto__']){const visible=publicWorld(w,actor);assert.ok(!JSON.stringify(visible).includes('a message between us'));assert.equal(visible.messages,undefined);assert.equal(visible.recent,undefined);}
 for(const actor of [E,B])assert.equal(publicWorld(w,actor).messages[0].text,'a message between us');
 const visible=publicWorld(w,B);visible.messages[0].text='changed';assert.equal(w.messages[0].text,'a message between us');
});
test('blank, oversized, invalid and rapid messages fail without modifying the save',()=>{
 let w=newWorld();for(const text of ['', '  ',null,'x'.repeat(241),'坏\u0000消息']){const before=JSON.stringify(w);assert.throws(()=>applyCommand(w,E,chat('invalid-line',text),10000));assert.equal(JSON.stringify(w),before);}
 assert.equal(messageText('兔'.repeat(240)).length,240);assert.equal(Array.from(messageText('🐟'.repeat(240))).length,240);assert.equal(messageText('你好\nElla'),'你好 Ella');
 w=applyCommand(w,E,chat('message-rate-1','one'),10000);const before=JSON.stringify(w);assert.throws(()=>applyCommand(w,E,chat('message-rate-2','two'),10999),/一秒/);assert.equal(JSON.stringify(w),before);
 assert.throws(()=>applyCommand(w,'toString',chat('message-outsider','hello'),12000),/只有/);
});
test('chat history persists through reload, stays bounded, and retries do not duplicate sends',()=>{
 let w=newWorld();for(let i=0;i<48;i++)w=applyCommand(w,i%2?E:B,chat('message-history-'+i,'消息 '+i),10000+i*1001);
 assert.equal(w.messages.length,40);assert.equal(w.messages[0].text,'消息 8');const saved=JSON.parse(JSON.stringify(w));
 assert.equal(applyCommand(saved,B,chat('message-history-0','消息 0'),100000),saved);assert.equal(saved.messages.length,40);assert.equal(publicWorld(saved,E).messages.at(-1).text,'消息 47');
});
