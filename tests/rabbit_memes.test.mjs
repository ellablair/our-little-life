import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MEMES } from '../assets/rabbit-village/memes.mjs';
import { newWorld, applyCommand } from '../assets/rabbit-village/model.mjs';
const E='362587048', B='125933835';
const command=(id,meme='hug')=>({action:'meme',id,meme});

test('all 36 allowed memes reuse published bunny assets',()=>{
 assert.equal(Object.keys(MEMES).length,36);
 for(const id of Object.keys(MEMES))assert.match(readFileSync(new URL('../assets/bunny-emojis/'+id+'.svg',import.meta.url),'utf8'),/<svg/);
});
test('either player can send from any scene without changing inventory, crops or positions',()=>{
 const original=newWorld();original.players[E].zone='lakeside';original.players[B].zone='inside';
 const first=applyCommand(original,E,command('meme-ella-123'),10000);
 const second=applyCommand(first,B,command('meme-blair-123','love'),10000);
 assert.deepEqual(second.memes.map(m=>m.actor),[E,B]);assert.equal(original.memes,undefined);
 for(const key of ['coins','inventory','plots','players','house'])assert.deepEqual(second[key],original[key]);
 assert.equal(applyCommand(second,E,command('meme-ella-123'),10001),second);
 assert.throws(()=>applyCommand(second,E,command('meme-ella-123','love'),10001),/编号/);
});
test('unknown images, outsiders and rapid repeats are rejected without changing the saved world',()=>{
 const original=newWorld();assert.throws(()=>applyCommand(original,'visitor',command('meme-visitor-1')),/只有/);
 for(const meme of ['https://bad.example/image.png','../photos/private','toString',null])assert.throws(()=>applyCommand(original,E,command('meme-invalid-1',meme)),/请选择/);
 const first=applyCommand(original,E,command('meme-first-123'),10000),before=JSON.stringify(first);
 assert.throws(()=>applyCommand(first,E,command('meme-fast-123'),11999),/两秒/);assert.equal(JSON.stringify(first),before);
 assert.equal(applyCommand(first,E,command('meme-next-123'),12000).memes.length,2);
});
test('the last 12 memes survive save/reload and old retries remain idempotent after history trimming',()=>{
 let world=newWorld();for(let i=0;i<20;i++)world=applyCommand(world,i%2?B:E,command('meme-history-'+i),10000+i*2000);
 assert.equal(world.memes.length,12);assert.equal(world.memes[0].id,'meme-history-8');
 const restored=JSON.parse(JSON.stringify(world));assert.equal(applyCommand(restored,E,command('meme-history-0'),100000),restored);assert.equal(restored.memes.length,12);
});
