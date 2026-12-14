import { DISPLAY_BOUQUET } from './bouquet-display.mjs';
// Keep the original vector art as a loading/error fallback for the painted inventory family.
import { drawFish, FISH_ART_IDS } from './fish-art.mjs';
import { GARDEN_SHEETS, SPACE_ITEM_REGIONS, SPACE_ITEM_SHEET, FLOWER_SEED_REGIONS, FLOWER_SEED_SHEET } from './spaces-v1/items.mjs?v=rain-garden-1';
import { PAINTED_ITEMS, PAINTED_SHEETS } from './inventory-painted-v1/regions.mjs?v=painted-20261212';
const sheets = { ...PAINTED_SHEETS, ...GARDEN_SHEETS, spaces: SPACE_ITEM_SHEET, 'flower-seeds': FLOWER_SEED_SHEET };
const p=(d,fill='none')=>`<path d="${d}" fill="${fill}"/>`,c=(x,y,r,fill)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`,r=(x,y,w,h,fill,rx=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
const leaf='var(--rv-leaf-light)',green='var(--rv-leaf)',wood='var(--rv-wood-light)',cream='var(--color-sheet)',pink='var(--rv-flower)',orange='var(--rv-orange)',red='var(--rv-tomato)',blue='var(--rv-water-light)',stone='var(--rv-stone)';
const art={
 carrot:p('M25 23Q45 16 45 34L16 55Z',orange)+p('m32 21-4-13m9 12 9-12m-6 17 15-3',leaf)+p('m25 12 3 8m18-12-7 12m-13 13 7 2m-11 5 6 2'),
 radish:p('M20 29Q24 18 39 24Q51 32 38 43L25 54l1-13Q15 39 20 29Z',cream)+p('M20 29Q25 18 39 24q7 5 4 11l-20 3q-7-3-3-9Z',pink)+p('M31 23Q17 17 20 9q14-1 13 14Zm1-2Q33 7 44 8q3 11-12 13Z',leaf),
 lettuce:p('M14 42Q3 28 17 23q-2-17 15-13 12-8 16 9 17 2 9 16 2 17-17 19-20 5-26-12Z',leaf)+p('M20 29q15-13 28 1 6 18-14 23Q14 48 20 29Z',green)+p('m22 29 12 20 11-19M14 39l13 6m21-6-9 5'),
 tomato:p('M12 31Q15 15 32 22q18-8 22 10 2 22-22 24Q9 55 12 31Z',red)+p('m32 22-10-8 11 4 10-6-5 11 9 3-15 1-12 4Z',green)+p('M20 32q-4 6-1 11'),
 potato:p('M16 21Q31 7 45 20l10 15q6 17-14 20L20 53Q4 45 16 21Z',wood)+p('m23 24 2 2m17 2 2 2m-24 13 3 1m12 5 2-2m8-8 2 1'),
 corn:p('M24 11Q38 6 41 17l2 28Q35 57 23 47L19 24q-1-9 5-13Z',orange)+p('M12 29q15 5 21 26Q15 56 12 29Zm20 26q2-22 21-28-4 26-21 28Z',leaf)+p('m24 19 13-2m-13 9 15-2m-12 10 12-2m-10 10 11-2M29 12l6 34'),
 strawberry:p('M14 25Q17 15 32 23q17-9 20 3 2 17-20 31Q12 43 14 25Z',red)+p('m32 22-15-9 13 1 6-9 3 12 12-1-13 10Z',green)+p('m22 29 1 2m17-3-1 2m-8 3v2m-10 3 1 2m19-1-1 2m-8 2v2m-1 6v1'),
 pumpkin:p('M10 35q1-17 21-16 21-2 24 16 4 22-23 21Q7 56 10 35Z',orange)+p('M32 19q-5-10 2-13l7 3-7 3v7',green)+p('M28 20q-15 16-3 34m11-34q13 17 2 34M32 20v35'),
 wood:r(12,20,37,15,wood)+r(17,34,35,15,wood)+p('m12 20 10-6 36 1-9 5M49 20l9-5v15l-9 5M52 34l7-5v15l-7 5',green)+c(13,28,8,wood)+c(18,42,8,wood)+p('M11 25q7-2 5 5m0 9q7-2 5 5m6-18 17-1m-10 17 14-1'),
 stone:p('m8 43 7-21 15-8 17 7 10 22-13 11-24-1Z',stone)+p('m15 22 18 11 14-12M33 33l-13 20m13-20 11 21'),
 plank:r(8,15,43,12,wood)+r(13,30,43,12,wood)+r(7,44,41,10,wood)+p('m13 20 31 1m-24 15 30 1m-35 12 26 1'),
 glass:p('m13 13 32-6 9 41-34 9Z',blue)+p('m21 17 7 30m9-29 7 23m-21-18 15-3m-9 16 14-2'),
 compost:p('M15 26h34l-3 29H18Z',wood)+p('M19 25q-5-13 6-17h16q11 5 4 17Z',cream)+p('m24 10 16 1m-23 9 30 1M32 48V32m0 8q-10 1-9-8 9 0 9 8Zm0-4q0-9 9-9 1 9-9 9Z',green),
 fish:p('M14 32Q31 11 48 31 32 51 14 32L5 44V20Z',blue)+p('m24 21 7-9 9 8m-14 23 7 8 7-9')+c(40,29,1.5,'currentColor')+p('M28 23q-7 9 0 18'),
 stew:p('M9 30h47q-3 24-23 25T9 30Z',wood)+p('M15 29q-2-11 13-7 8-11 15 0 14-1 10 8Z',orange)+p('m23 24 6 4m10-4 4 3m-23-15q-3-4 1-7m12 7q-3-4 1-7'),
 salad:p('M9 32h47q-3 22-23 23T9 32Z',cream)+p('M12 30q-3-10 10-10 1-13 12-5 15-7 16 8 11 0 6 9Z',leaf)+c(23,28,5,red)+c(41,25,5,orange)+p('m30 21 3 8m16-10-6 12'),
 berryjam:r(16,21,33,34,pink,6)+r(14,13,37,11,wood)+r(21,31,23,15,cream)+p('m33 36-6-4 4-5 5 6 5-2-5 6-3 7-4-7Z',red)+p('m20 18 25 1'),
 bed:p('M8 28h48v25H8Z',wood)+r(8,14,48,25,wood)+r(13,20,16,12,cream)+r(32,20,17,12,cream)+p('M9 34h46v14H9Z',pink)+p('M13 48v9m38-9v9m-25-23v14m14-14v14'),
 table:r(9,20,46,12,wood)+p('m14 32-2 23m38-23 2 23m-34-23-1 11m28-11 1 11')+p('m17 25 29 1'),
 chair:r(18,9,28,27,wood)+r(13,34,38,10,wood)+p('m18 44-1 13m29-13 1 13M25 15v15m13-15v15'),
 shelf:r(13,7,40,50,wood)+p('M16 25h34M16 44h34')+r(18,13,7,11,pink)+r(27,12,6,12,blue)+r(35,14,9,10,leaf)+p('m21 49 21 1')+p('M23 43V30m0 8q-8 0-7-7 7 0 7 7Zm0-4q0-7 7-7 1 7-7 7Z',green),
 plant:p('M18 35h29l-4 22H22Z',orange)+p('M32 37V15m0 15Q11 31 16 16q17-1 16 14Zm0-9Q31 3 49 9q2 15-17 12Z',leaf),
 lamp:r(18,49,28,6,wood)+p('M32 25v24')+p('m21 8-9 20h40L43 8Z',orange)+p('m24 11-3 13m19-13 3 13'),
 sofa:r(10,18,45,32,pink,9)+r(17,25,15,14,cream,5)+r(34,25,14,14,cream,5)+r(7,33,9,18,wood)+r(49,33,9,18,wood)+p('M16 40h33m-34 11v5m35-5v5'),
 rug:p('m8 24 34-13 16 30-35 15Z',pink)+p('m17 27 22-9 10 20-24 10Z',cream)+p('m11 43-6 4m10 2-6 4m10 1-6 4m36-44 4-4m0 10 5-3m0 9 5-3'),
 house:p('M13 29h40v27H13Z',cream)+p('m6 29 27-22 27 22Z',wood)+r(21,36,11,12,blue)+r(38,35,10,21,wood)+p('M26 36v12m-5-6h11m23-24v-8h-8v2'),
 beds:p('m8 22 35-10 15 31-36 13Z',wood)+p('m16 27 23-6 10 18-23 7Z',green)+p('m28 39-3-14m0 6-9-4m9-2 7-7m7 20-3-13m0 6 9-6',leaf),
 tools:r(13,12,41,40,wood)+p('M19 23h29M21 27v19m23-21v21m-9-19v19')+p('m17 19 5-7 8 7-5 5-8-5Zm22-5q9-3 12 5l-8-1-5 7 1-11Z',stone),
 irrigation:p('M8 48h49M18 48V31m28 17V31M10 31h16m12 0h16',stone)+p('M18 16Q6 9 8 24m10-8q12-7 11 8M46 16Q34 9 35 24m11-8q12-7 11 8',blue)+p('M18 19v7m28-7v7'),
 kitchen:r(9,27,47,28,wood)+r(12,15,40,12,stone)+p('M33 29v24M14 35h12m14 0h10M20 19v-8h10v8')+p('M35 14h14l-1 8H36Z',orange)+p('m38 10 1-5m6 5 1-5'),
 greenhouse:p('M7 32h50l-5 20H12Z',wood)+p('m7 32 8-14h34l8 14M11 42h44M25 18l-4 14m18-14 4 14',blue)+p('M23 29v-7m0 5-5-3m23 5v-7m0 5 5-3',green),
 apple:p('M32 24q22-13 23 11 0 22-17 22l-6-2-8 2Q8 53 8 35q0-23 24-11Z',red)+p('M32 23q-4-12 0-16m1 14q0-12 15-12-1 10-15 12Z',leaf)+p('M16 38q0-7 6-9'),
 pear:p('M31 15q10-1 12 14 13 11 8 22-6 13-19 10-15 2-20-10-6-13 8-24 2-12 11-12Z',leaf)+p('M31 16q-1-7 4-11m0 10q2-9 11-7-4 7-11 7Z',green)+p('M19 47q0-6 6-10'),
 tulip:p('M32 52V25m0 19L19 31q0 12 13 14m0 3 13-14q0 10-13 14',leaf)+p('M19 10l7 5 6-7 7 7 6-5q5 22-13 22T19 10Z',pink),
 daisy:p('M32 53V25m0 18-11-8q1 9 11 10m0 1 10-8q-1 8-10 10',leaf)+p('M32 11c4-8 12-1 8 6 8-5 14 5 5 8 6 5 1 13-7 7-1 10-12 10-13 0-8 6-13-2-7-7-9-3-3-13 5-8-4-7 5-14 9-6Z',cream)+c(32,23,5,orange),
 bouquet:p('M14 26h37L35 57h-6Z',wood)+p('M17 18q0-7 6-7t6 7q1 9-6 10-7-1-6-10Z',pink)+p('M33 16q-5-11 4-10 3-3 7 0 8-1 5 9 6 9-7 9-12 0-9-8Z',cream)+c(41,14,4,orange)+p('m21 38 23 3-11 2-4 7-3-7-9 4Z',pink),
 fruitplate:p('M8 33h48q-4 22-24 22T8 33Z',cream)+p('M10 34l9-17 11 9 8-14 15 20Z',leaf)+c(24,29,9,red)+p('M37 32l8-10 8 7-5 6Z',orange),
 orchardjam:r(16,21,33,34,orange,6)+r(14,13,37,11,wood)+r(21,31,23,15,cream)+p('M26 38q0-5 6-3 6-2 6 3-1 5-6 5t-6-5Zm6-3 2-4',red),
};
const marks={all:'M5 5h6v6H5Zm8 0h6v6h-6ZM5 13h6v6H5Zm8 0h6v6h-6Z',materials:'m4 7 8-4 8 4v10l-8 4-8-4V7Zm0 0 8 4 8-4m-8 4v10',seeds:'M12 21V10m0 5C4 15 3 9 3 6c6-1 9 2 9 9Zm0-5c0-6 4-8 9-8 1 5-2 8-9 8Z',harvest:'m7 8 9 3-9 11V8Zm6-2-1-4m3 5 5-4',meals:'M3 10h18c-1 12-17 12-18 0ZM8 7V3m4 4V2m4 5V3',furniture:'M7 3h10v11H7ZM5 14h14v4H5Zm2 4v4m10-4v4',projects:'m3 21 9-9m-3-7 4-3 7 7-3 4-8-8Z',recipes:'m3 20 9-9M10 6l4-4 8 8-4 4-8-8Zm-3 7 4 4',journal:'M12 6C9 3 5 3 2 4v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-4-1-7-1-10 2Zm0 0v15',orders:'M6 3h12v18H6Zm3 5h6m-6 4h6m-6 4h4',sell:'m3 13 10-10h8v8L11 21 3 13Zm14-6v1',xp:'m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-5v6l4 2',check:'m5 12 4 4L19 6',lock:'M5 10h14v11H5ZM8 10V6a4 4 0 0 1 8 0v4m-4 5v2',plus:'M5 12h14m-7-7v14',minus:'M5 12h14',repeat:'M4 9a8 8 0 0 1 14-3l2 2m0-5v5h-5M20 15A8 8 0 0 1 6 18l-2-2m0 5v-5h5',bag:'M7 8V6a5 5 0 0 1 10 0v2M5 8h14l1 13H4ZM8 13h8',home:'m3 11 9-8 9 8M5 10v11h14V10m-9 11v-7h4v7',shop:'M3 10 5 3h14l2 7M4 10v11h16V10M3 10c0 4 6 4 6 0 0 4 6 4 6 0 0 4 6 4 6 0',arrow:'M4 12h16m-6-6 6 6-6 6',people:'M8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-6 9v-3c0-5 12-5 12 0v3m2-17a4 4 0 0 1 0 8m1 3c3 0 5 1 5 3v3'};
const coinUrl = new URL('./rabbit-coin.svg', import.meta.url).href;
function coinImage(className) {
 const image = document.createElement('img');
 image.src = coinUrl;
 image.alt = '';
 image.setAttribute('aria-hidden', 'true');
 image.classList.add(className, 'rabbit-coin');
 return image;
}
export function menuIcon(name){
 if(name==='coin')return coinImage('pocket-symbol');
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');svg.classList.add('pocket-symbol');svg.innerHTML=p(marks[name]||marks.all);return svg;}
function flatItemArt(key){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),[kind,id]=key.split(':');let name=id||kind;
 if(kind==='fish')name='fish';if(kind==='project'&&id==='cottage')name='house';
 svg.setAttribute('viewBox','0 0 64 64');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');svg.classList.add('pocket-art');
 const isArrangement=kind==='flower' && SPACE_ITEM_REGIONS[key]?.y;
 let body=art[name]||(isArrangement?art.bouquet:['seed','flower'].includes(kind)?art.daisy:art.compost);if(kind==='fish'&&id==='carp')body=body.replaceAll(blue,orange);if(kind==='fish'&&id==='perch')body=body.replaceAll(blue,leaf)+p('m28 22-1 18m7-18-1 18');
 svg.innerHTML=kind==='seed'?r(12,8,40,49,cream)+p('M12 17h40')+`<g transform="translate(14 21) scale(.56)">${body}</g>`:body;
 return svg;
}
export function itemArt(key){
 if(key==='furniture:'+DISPLAY_BOUQUET)return itemArt('flower:bouquet');
 if(key==='meal:starsoup'){
  const image=document.createElement('img');image.src=new URL('./meals-v1/starsoup.svg',import.meta.url).href;
  image.alt='';image.setAttribute('aria-hidden','true');image.className='pocket-art';image.dataset.iconKey=key;return image;
 }
 if(key==='coins')return coinImage('pocket-art');
 const [kind,id]=key.split(':');
 if((kind==='fish'||kind==='rare')&&FISH_ART_IDS.includes(id)){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=288;canvas.className='pocket-art fish-art';
  canvas.setAttribute('aria-hidden','true');canvas.dataset.iconKey=key;
  drawFish(canvas.getContext('2d'),id,kind==='rare',144,144,280);
  return canvas;
 }
 const svg=flatItemArt(key),region=FLOWER_SEED_REGIONS[key]||SPACE_ITEM_REGIONS[key]||PAINTED_ITEMS[key]||PAINTED_ITEMS.fallback;
 const sheet=sheets[region.sheet],ns='http://www.w3.org/2000/svg';
 const fallback=document.createElementNS(ns,'g');while(svg.firstChild)fallback.append(svg.firstChild);svg.append(fallback);
 const raster=document.createElementNS(ns,'image'),scale=64/region.size;
 raster.setAttribute('href',new URL('./inventory-painted-v1/'+sheet.file,import.meta.url).href);
 raster.setAttribute('x',String(-region.x*scale));raster.setAttribute('y',String(-region.y*scale));
 raster.setAttribute('width',String(sheet.width*scale));raster.setAttribute('height',String(sheet.height*scale));raster.setAttribute('preserveAspectRatio','none');
 svg.classList.add('pocket-art-painted');svg.dataset.iconKey=key;svg.dataset.artStatus='loading';
 raster.addEventListener('load',()=>{fallback.setAttribute('visibility','hidden');svg.dataset.artStatus='painted';},{once:true});
 raster.addEventListener('error',()=>{raster.remove();svg.dataset.artStatus='fallback';},{once:true});
 svg.append(raster);return svg;
}
