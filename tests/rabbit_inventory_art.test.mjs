import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {CROPS,FISH,FURNITURE} from '../assets/rabbit-village/model.mjs';
import { DISPLAY_BOUQUET, BOUQUET_SPRITE } from '../assets/rabbit-village/bouquet-display.mjs';
import {FISH_ART_IDS} from '../assets/rabbit-village/fish-art.mjs';
import {PROJECTS,RECIPES} from '../assets/rabbit-village/homestead.mjs';
import {PAINTED_ITEMS,PAINTED_SHEETS} from '../assets/rabbit-village/inventory-painted-v1/regions.mjs';
import { GARDEN_SHEETS, SPACE_ITEM_REGIONS, SPACE_ITEM_SHEET, FLOWER_SEED_REGIONS, FLOWER_SEED_SHEET } from '../assets/rabbit-village/spaces-v1/items.mjs';
import { SPACE_ITEMS, FLOWER_CROPS } from '../assets/rabbit-village/village-spaces.mjs';
const regions={...PAINTED_ITEMS,...SPACE_ITEM_REGIONS,...FLOWER_SEED_REGIONS},sheets={...GARDEN_SHEETS,...PAINTED_SHEETS,spaces:SPACE_ITEM_SHEET,'flower-seeds':FLOWER_SEED_SHEET};
const base=new URL('../assets/rabbit-village/inventory-painted-v1/',import.meta.url);

test('every fish has a dedicated illustration and the existing painted atlases stay complete',()=>{
 assert.deepEqual([...FISH_ART_IDS].sort(),Object.keys(FISH).sort());
 const expected=['wood','stone','coins','fallback',...Object.keys(CROPS).flatMap(id=>['crop:'+id,'seed:'+id]),'fish:minnow','fish:perch','fish:carp',...Object.keys(FURNITURE).map(id=>'furniture:'+id),...Object.keys(PROJECTS).map(id=>'project:'+id),...Object.values(RECIPES).map(r=>r.output),...Object.keys(SPACE_ITEMS), ...Object.keys(FLOWER_CROPS).map(id=>'seed:'+id)];
 const seen=new Map();
 for(const key of new Set(expected)){
  if(key==='furniture:'+DISPLAY_BOUQUET){
   const sprite=readFileSync(new URL('../assets/rabbit-village/spaces-v1/bouquet-display.webp',import.meta.url));
   assert.equal(sprite.toString('ascii',8,12),'WEBP');assert.ok(sprite.length<90_000);
   assert.deepEqual([BOUQUET_SPRITE.w,BOUQUET_SPRITE.h],[384,512]);
   continue;
  }
  if(key==='meal:starsoup'){
   const svg=readFileSync(new URL('../assets/rabbit-village/meals-v1/starsoup.svg',import.meta.url),'utf8');
   assert.match(svg,/viewBox="0 0 320 320"/);assert.ok(!svg.includes('<image'),'The soup icon must stay self-contained');continue;
  }
  const region=regions[key];assert.ok(region,'Missing painted item: '+key);const sheet=sheets[region.sheet];assert.ok(sheet);
  assert.ok(region.x>=0&&region.y>=0&&region.x+region.size<=sheet.width&&region.y+region.size<=sheet.height,key+' leaves its atlas');
  const cell=[region.sheet,region.x,region.y].join(':');assert.ok(!seen.has(cell),key+' shares art with '+seen.get(cell));seen.set(cell,key);
 }
});
test('all runtime atlases match the reviewed provenance and stay inside the declared download budget',()=>{
 const manifest=JSON.parse(readFileSync(new URL('manifest.json',base)));assert.equal(manifest.technical_checks_passed,true);let bytes=0;
 for(const [name,sheet] of Object.entries(PAINTED_SHEETS)){
  const path=new URL(sheet.file,base),data=readFileSync(path),record=manifest.sheets[name];assert.equal(record.technical_checks_passed,true);
  assert.equal(createHash('sha256').update(data).digest('hex'),record.sha256);assert.equal(data.toString('ascii',8,12),'WEBP');assert.equal(statSync(path).size,record.bytes);bytes+=record.bytes;
 }
 for(const asset of [SPACE_ITEM_SHEET,FLOWER_SEED_SHEET]){
  const sheet=readFileSync(new URL(asset.file,base));
  assert.equal(sheet.toString('ascii',8,12),'WEBP');bytes+=sheet.length;
 }
 assert.ok(bytes<=1_200_000,'Inventory atlases exceed the 1.2 MB budget');
});

test('the optional florist sheets are WebP and stay under 300 kB combined',()=>{
 let bytes=0;
 for(const asset of Object.values(GARDEN_SHEETS)) {
  const sheet=readFileSync(new URL(asset.file,base));
  assert.equal(sheet.toString('ascii',8,12),'WEBP');bytes+=sheet.length;
 }
 assert.ok(bytes<300000);
});
