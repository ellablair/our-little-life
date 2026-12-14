/* Painted forest terrarium. Composites the game's original illustrated art
 * instead of replacing natural foliage with repeated vector leaves. */
function load(path){
  if(typeof Image==='undefined')return null;
  const img=new Image();
  img.src=new URL(path,import.meta.url);
  return img;
}
const roomArt=load('./spaces-v1/flower-house.webp');
const gardenArt=load('./spaces-v1/forest-garden-hd.png');
const stoneArt=load('./spaces-v1/flower-glasshouse.webp');
let paintedForeground,stoneTexture,readingDome,sideShelf,sceneCache;

const forest=load('./forest-v1/lakeside.jpg');
const ground=load('./forest-v1/terrain.jpg');
const wood=load('./cottage-v5/boards.webp');
const ready=im=>im?.complete&&im.naturalWidth>0;
let interior,exterior,backdrop;
const seed=n=>{const x=Math.sin(n*127.1+67.3)*43758.5453;return x-Math.floor(x);};
function shape(g,fn,fill,stroke,width=1){g.beginPath();fn(g);if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke();}}
function ellipse(g,x,y,rx,ry,fill,stroke,width=1){shape(g,p=>p.ellipse(x,y,rx,ry,0,Math.PI*2),fill,stroke,width);}
function gradient(g,x,y,x2,y2,stops){const a=g.createLinearGradient(x,y,x2,y2);for(const [t,c] of stops)a.addColorStop(t,c);return a;}
function radial(g,x,y,r,stops){const a=g.createRadialGradient(x,y,0,x,y,r);for(const [t,c] of stops)a.addColorStop(t,c);return a;}
function canvas(w,h){const a=document.createElement('canvas');a.width=w;a.height=h;return a;}
function poly(g,points){g.beginPath();g.moveTo(...points[0]);for(const p of points.slice(1))g.lineTo(...p);g.closePath();}
function forestPaint(g,w,h,deep=true){
  g.fillStyle='#173b32';g.fillRect(0,0,w,h);
  if(ready(forest)){
    // The original lakeside art's densely wooded left bank, not the open lake.
    g.save();g.filter='brightness(0.72) saturate(1.05) hue-rotate(13deg)';
    g.drawImage(forest,0,0,535,465,0,0,w*.61,h);
    g.translate(w,0);g.scale(-1,1);g.drawImage(forest,80,0,600,450,0,0,w*.62,h);g.restore();
    // Blend the overlapping canopy with a separate painted woodland crop.
    g.save();g.globalAlpha=.76;g.filter='brightness(0.66) saturate(1.1) hue-rotate(16deg)';
    g.beginPath();g.ellipse(w*.51,h*.49,w*.28,h*.78,0,0,Math.PI*2);g.clip();
    g.drawImage(forest,190,50,470,385,w*.22,0,w*.58,h);g.restore();
  }
  g.fillStyle=gradient(g,0,0,w,h,[[0,'rgba(3,35,32,.55)'],[.55,'rgba(9,66,47,.25)'],[1,'rgba(5,39,36,.53)']]);g.fillRect(0,0,w,h);
  if(deep){g.fillStyle=radial(g,w*.5,h*.51,Math.max(w,h)*.73,[[0,'rgba(20,66,36,0)'],[.53,'rgba(7,36,30,.11)'],[1,'rgba(4,24,24,.78)']]);g.fillRect(0,0,w,h);}
}
function rain(g,w,h,count,opacity=.21){
  g.save();g.lineCap='round';g.strokeStyle='rgba(184,224,200,'+opacity+')';g.lineWidth=Math.max(.75,w/1000);
  g.beginPath();for(let i=0;i<count;i++){const x=seed(i+5)*w,y=seed(i+422)*h,len=h*(.016+seed(i+31)*.035);g.moveTo(x,y);g.lineTo(x-len*.16,y+len);}g.stroke();g.restore();
}
function roomShell(g){
  g.moveTo(17,863);g.lineTo(17,280);g.bezierCurveTo(17,88,214,13,720,13);
  g.bezierCurveTo(1226,13,1423,88,1423,280);g.lineTo(1423,863);
  g.quadraticCurveTo(1423,946,1337,946);g.lineTo(103,946);g.quadraticCurveTo(17,946,17,863);g.closePath();
}
function windowCut(g){
  // Existing central window behind the illustrated bouquets. Keep the actual
  // flowers, vases, tools, and the wooden furniture from the original painting.
  g.beginPath();
  g.moveTo(369,0);g.lineTo(1058,0);g.lineTo(1058,193);g.lineTo(369,193);g.closePath();
  // Holes use even-odd clipping to keep the flower silhouettes and vessels.
  g.moveTo(442,194);g.lineTo(442,150);g.lineTo(455,137);g.lineTo(487,152);g.lineTo(500,134);g.lineTo(527,143);g.lineTo(559,174);g.lineTo(558,194);g.closePath();
  g.moveTo(558,194);g.lineTo(558,142);g.lineTo(578,117);g.lineTo(584,87);g.lineTo(612,70);g.lineTo(638,76);g.lineTo(661,80);g.lineTo(693,82);g.lineTo(717,105);g.lineTo(728,136);g.lineTo(705,177);g.lineTo(705,194);g.closePath();
  g.moveTo(902,194);g.lineTo(902,156);g.lineTo(920,123);g.lineTo(951,109);g.lineTo(973,116);g.lineTo(995,141);g.lineTo(1000,172);g.lineTo(985,194);g.closePath();
}
function benchClip(g){
  // Restrict the outline to the real painted worktop and its legs.
  poly(g,[[419,185],[1019,185],[1025,266],[1002,270],[1002,374],[977,374],[975,350],[466,350],[465,374],[440,374],[440,269],[417,267]]);
}
function floorPaint(g){
  g.save();
  poly(g,[[91,375],[1349,375],[1374,853],[904,853],[901,924],[539,924],[538,853],[65,853]]);g.clip();
  g.fillStyle='#ad713e';g.fillRect(0,370,1440,570);
  if(ready(wood)){g.save();g.globalAlpha=.78;g.globalCompositeOperation='multiply';g.drawImage(wood,0,365,1440,575);g.restore();}
  g.fillStyle=gradient(g,0,373,0,930,[[0,'rgba(95,63,35,.34)'],[.30,'rgba(247,158,74,.19)'],[.7,'rgba(244,170,86,.14)'],[1,'rgba(67,54,33,.26)']]);g.fillRect(0,373,1440,560);
  g.fillStyle=radial(g,700,520,630,[[0,'rgba(255,200,115,.33)'],[.55,'rgba(232,167,78,.12)'],[1,'rgba(18,48,34,.30)']]);g.fillRect(0,373,1440,560);
  g.restore();
}
function makeRoom(){
  const a=canvas(1440,960),g=a.getContext('2d');
  g.save();g.beginPath();roomShell(g);g.clip();
  forestPaint(g,1440,960);
  if(ready(roomArt)){
    g.save();g.filter='saturate(1.07) contrast(1.04) brightness(.87)';g.drawImage(roomArt,0,0,1440,960);g.restore();
    // Replace the bright country landscape beyond the window with deep foliage.
    g.save();windowCut(g);g.clip('evenodd');
    const win=canvas(1440,300),wg=win.getContext('2d');forestPaint(wg,1440,300,false);rain(wg,1440,300,90,.22);
    g.drawImage(win,0,0);
    g.fillStyle='rgba(69,132,84,.12)';g.fillRect(365,0,700,194);
    // Deliberately no grid of repeated, opaque metal bars.
    g.restore();
    floorPaint(g);
    // A subtle cool grade on the perimeter, preserving the warm furniture.
    g.fillStyle=gradient(g,0,0,1440,0,[[0,'rgba(6,50,35,.27)'],[.18,'rgba(9,63,37,.04)'],[.5,'rgba(5,38,30,0)'],[.82,'rgba(9,63,37,.04)'],[1,'rgba(6,50,35,.27)']]);g.fillRect(0,0,1440,960);
  }
  // Reflections curve along the glass rather than obscuring the walking area.
  shape(g,p=>{p.moveTo(36,287);p.bezierCurveTo(70,101,330,22,720,22);p.bezierCurveTo(1110,22,1370,101,1404,287);},null,'rgba(163,211,171,.8)',9);
  shape(g,p=>{p.moveTo(50,260);p.bezierCurveTo(120,111,335,59,548,48);},null,'rgba(218,246,213,.47)',5);
  ellipse(g,720,34,210,18,'rgba(137,196,148,.10)','rgba(142,190,152,.53)',4);
  g.restore();
  g.beginPath();roomShell(g);g.strokeStyle='#2e5b4a';g.lineWidth=13;g.stroke();
  g.beginPath();roomShell(g);g.strokeStyle='rgba(158,196,148,.55)';g.lineWidth=3;g.stroke();
  return a;
}
function domePath(g){g.moveTo(24,365);g.bezierCurveTo(-5,216,48,76,175,36);g.bezierCurveTo(281,0,430,12,513,74);g.bezierCurveTo(605,144,632,266,594,365);g.quadraticCurveTo(312,455,24,365);g.closePath();}
function makeExterior(){
  const a=canvas(640,540),g=a.getContext('2d');g.lineJoin='round';g.lineCap='round';
  ellipse(g,310,487,296,36,'rgba(14,43,28,.28)');
  // Warm oval deck and the painted plant-filled interior under one curved shell.
  g.save();g.beginPath();domePath(g);g.clip();
  forestPaint(g,640,450,false);
  if(ready(roomArt)){
    // The workbench and side plants are actual painted details, with the
    // surrounding garden converted to a cool forest view.
    g.save();g.filter='saturate(1.07) brightness(.96) contrast(1.05)';
    g.drawImage(roomArt,24,35,1392,560,16,85,608,329);g.restore();
    g.save();g.beginPath();g.moveTo(164,85);g.lineTo(472,85);g.lineTo(472,179);g.lineTo(164,179);g.closePath();
    g.moveTo(246,179);g.lineTo(246,133);g.lineTo(267,113);g.lineTo(290,106);g.lineTo(323,111);g.lineTo(339,145);g.lineTo(330,179);g.closePath();
    g.clip('evenodd');const win=canvas(640,450);forestPaint(win.getContext('2d'),640,450,false);g.drawImage(win,0,0);g.restore();
  }
  // A clean deck in front, with visible wood grain rather than a flat fill.
  g.save();g.beginPath();g.ellipse(310,362,296,72,0,0,Math.PI*2);g.clip();
  g.fillStyle='#c48543';g.fillRect(0,280,640,180);
  if(ready(wood)){g.save();g.globalCompositeOperation='multiply';g.drawImage(wood,0,280,640,180);g.restore();}
  g.fillStyle=gradient(g,0,285,0,450,[[0,'rgba(76,42,20,.27)'],[.5,'rgba(252,174,76,.15)'],[1,'rgba(98,54,26,.23)']]);g.fillRect(0,280,640,180);g.restore();
  // Glass tint, thick at the edges and nearly clear in the middle.
  g.fillStyle=gradient(g,0,25,640,410,[[0,'rgba(95,190,112,.42)'],[.28,'rgba(102,182,105,.17)'],[.53,'rgba(93,168,108,.04)'],[.78,'rgba(53,148,93,.12)'],[1,'rgba(14,99,78,.42)']]);g.fillRect(0,0,640,450);
  g.fillStyle=radial(g,311,219,340,[[0,'rgba(138,227,136,0)'],[.68,'rgba(72,167,102,.04)'],[1,'rgba(7,73,59,.50)']]);g.fillRect(0,0,640,450);
  rain(g,640,420,65,.24);g.restore();
  // Dark enamel foundation, not a heavy building frame.
  shape(g,p=>{p.moveTo(24,365);p.quadraticCurveTo(312,455,594,365);p.lineTo(583,427);p.quadraticCurveTo(310,512,36,427);p.closePath();},gradient(g,0,380,0,485,[[0,'#4e8975'],[.35,'#346b5d'],[1,'#143c37']]),'#163e34',5);
  shape(g,p=>{p.moveTo(30,369);p.quadraticCurveTo(310,457,587,369);},null,'#9ebc83',4);
  shape(g,domePath,null,'#285b45',5);
  shape(g,p=>{p.moveTo(37,250);p.bezierCurveTo(49,114,159,42,285,30);},null,'rgba(212,250,189,.79)',7);
  shape(g,p=>{p.moveTo(51,237);p.bezierCurveTo(72,113,156,56,254,43);},null,'rgba(183,237,171,.35)',3);
  ellipse(g,310,56,147,29,'rgba(121,203,121,.19)','#4c9164',3);
  shape(g,p=>{p.moveTo(169,56);p.bezierCurveTo(203,23,417,23,451,56);},null,'rgba(203,243,174,.8)',3);
  // A small removable-looking glass door seam, with a discreet brass handle.
  shape(g,p=>{p.moveTo(265,413);p.lineTo(265,322);p.quadraticCurveTo(310,292,355,322);p.lineTo(355,413);},null,'rgba(197,231,173,.62)',2.7);
  ellipse(g,344,364,3.5,5,'#e9cd87','#355b40',1.2);
  return a;
}
function complete(){return [roomArt,forest,wood].every(ready);}
function surround(){
  const a=canvas(1200,900),g=a.getContext('2d');forestPaint(g,1200,900);
  // Foreground moss and stones from the actual painted map. Fade the crop into
  // the dark perimeter, so there are no rectangular texture seams.
  if(ready(ground)){
    const fg=canvas(1200,280),f=fg.getContext('2d');
    f.filter='brightness(.59) saturate(1.08) hue-rotate(9deg)';
    f.drawImage(ground,0,720,1536,304,0,0,1200,280);f.filter='none';
    f.globalCompositeOperation='destination-in';f.fillStyle=gradient(f,0,0,0,280,[[0,'rgba(0,0,0,0)'],[.35,'rgba(0,0,0,.65)'],[1,'#000']]);f.fillRect(0,0,1200,280);
    g.drawImage(fg,0,620);
  }
  rain(g,1200,900,135,.24);return a;
}
// Align the cabinets with the original back-wall collision line; the four
// interactive flower beds are still rendered independently by WorldRenderer.
// One continuous image: the bench feet at 55% of the painting align
// with the existing back-wall collision line (2.72). No sectional scaling.
function gardenGeometry(w,h){
  const bottom=7.25, foot=.552, top=(2.72-bottom*foot)/(1-foot);
  return {x:0,y:top,w,h:bottom-top};
}
function drawGardenPainting(g,w,h){
  const b=gardenGeometry(w,h);
  g.drawImage(gardenArt,b.x,b.y,b.w,b.h);
}
function gardenBenchOutline(g,x,y){
  g.save();g.translate(x-5.25,y-2.75);
  const b=gardenGeometry(10.5,7);
  const points=[[.392,.400],[.646,.400],[.653,.430],[.640,.438],[.640,.552],[.628,.552],[.626,.532],[.414,.532],[.414,.552],[.401,.552],[.401,.433],[.390,.430]];
  poly(g,points.map(([u,v])=>[b.x+u*b.w,b.y+v*b.h]));g.clip();
  drawGardenPainting(g,10.5,7);g.restore();
}
// Build the static scenery once, at the actual viewport resolution. The original
// hand-painted forest stays at its native resolution; no mirror copies of furniture.
function featherCrop(im,sx,sy,sw,sh,edge=.19){
  const a=canvas(Math.round(sw),Math.round(sh)),c=a.getContext('2d');
  c.drawImage(im,sx,sy,sw,sh,0,0,a.width,a.height);
  c.globalCompositeOperation='destination-in';
  c.fillStyle=gradient(c,0,0,a.width,0,[[0,'rgba(0,0,0,0)'],[edge,'#000'],[1-edge,'#000'],[1,'rgba(0,0,0,0)']]);
  c.fillRect(0,0,a.width,a.height);return a;
}
function makeForeground(){
  const a=canvas(1536,1024),c=a.getContext('2d',{willReadFrequently:true});
  c.drawImage(gardenArt,0,0,1536,1024);
  const data=c.getImageData(0,0,1536,1024),v=data.data;
  // Keep the original leaves, flowers and mossy rocks. Remove orange floor
  // only within the two foreground cutouts, with a soft colour-key edge.
  for(let y=0;y<1024;y++)for(let x=0;x<1536;x++){
    const i=(y*1536+x)*4,r=v[i],gg=v[i+1],b=v[i+2];
    const lateral=Math.max(0,Math.min(1,(Math.max(520-x,x-1055))/35));
    const vertical=Math.max(0,Math.min(1,(y-640)/40));
    const warm=(r-gg)/Math.max(1,r);
    const floor=Math.max(0,Math.min(1,(warm-.055)/.115))*Math.max(0,Math.min(1,(r-b-15)/38));
    v[i+3]=Math.round(255*lateral*vertical*(1-floor));
  }
  c.putImageData(data,0,0);return a;
}
function makeStoneTexture(){
  const a=canvas(520,310),c=a.getContext('2d');
  c.filter='saturate(.23) hue-rotate(68deg) brightness(.85) contrast(.93)';
  c.drawImage(stoneArt,385,400,650,388,0,0,520,310);
  c.filter='none';return a;
}
function wetFlagstones(g,minX,maxX,minY,maxY){
  const tones=['#65745c','#738069','#77836a','#69775e','#82906f','#566e5b','#889174','#748168','#63765f'];
  g.fillStyle='#40563f';g.fillRect(minX,minY,maxX-minX,maxY-minY);
  // Continuous staggered irregular stones; perspective grows towards the camera.
  const rows=[2.57,2.89,3.27,3.72,4.25,4.88,5.61,6.45,7.4,8.48,9.69,11.03,12.5,14.1];
  for(let j=0;j<rows.length-1;j++){
    const y=rows[j],height=rows[j+1]-y,step=.93+j*.075;
    if(y>maxY||y+height<minY)continue;
    const left=Math.floor(minX/step)-2,right=Math.ceil(maxX/step)+2;
    for(let k=left;k<=right;k++){
      const index=(j+17)*719+k*29,x=k*step+(j%2)*step*.47;
      const l=x+.025,r=x+step-.027,top=y+.022,bottom=y+height-.022;
      const pts=[[l+.07+seed(index)*.10,top],[r-.09-seed(index+1)*.09,top+.015],[r,top+height*.30],[r-.035,bottom-.07],[r-.14,bottom],[l+.09,bottom-.012],[l,bottom-.10],[l+.01,top+height*.27]];
      g.save();poly(g,pts);g.fillStyle=tones[Math.floor(seed(index+12)*tones.length)];g.fill();
      g.clip();
      if(stoneTexture){g.globalAlpha=.32;g.drawImage(stoneTexture,seed(index+19)*330,seed(index+20)*180,165,112,l,top,r-l,bottom-top);g.globalAlpha=1;}
      g.fillStyle=gradient(g,l,top,r,bottom,[[0,'rgba(210,215,172,.20)'],[.46,'rgba(190,207,159,.02)'],[1,'rgba(20,43,32,.20)']]);g.fillRect(l,top,r-l,bottom-top);
      for(let m=0;m<5;m++){
        const q=index+m*127,px=l+.06+seed(q+49)*(step-.14),py=top+.025+seed(q+99)*(height-.06);
        ellipse(g,px,py,.025+seed(q+50)*.075,.010+seed(q+60)*.027,seed(q+10)>.5?'rgba(176,188,143,.15)':'rgba(33,61,40,.12)');
      }
      g.restore();poly(g,pts);g.strokeStyle='rgba(37,59,38,.62)';g.lineWidth=.017;g.stroke();
      shape(g,p=>{p.moveTo(...pts[0]);p.lineTo(...pts[1]);p.lineTo(...pts[2]);},null,'rgba(192,204,159,.37)',.012);
      if(seed(index+54)>.42)for(let m=0;m<4;m++){
        const q=index+m*97;ellipse(g,l+seed(q+11)*(step-.04),bottom+.008,.025+seed(q+17)*.055,.013+seed(q+22)*.026,seed(q+31)>.5?'#708348':'#516e40');
      }
    }
  }
  for(let i=0;i<30;i++){
    const x=-11+seed(i+1200)*33,y=3.6+seed(i+1800)*5.8;
    if(x>1.1&&x<9.4&&y<6.8)continue;
    const rx=.18+seed(i+1801)*.44,ry=.055+seed(i+1802)*.12;
    ellipse(g,x,y,rx,ry,'rgba(79,130,117,.29)','rgba(143,182,156,.48)',.012);
    shape(g,p=>{p.moveTo(x-rx*.65,y);p.quadraticCurveTo(x,y-ry*.9,x+rx*.65,y-ry*.1);},null,'rgba(214,235,204,.47)',.013);
  }
  g.fillStyle=radial(g,5.25,4.2,10,[[0,'rgba(232,218,145,.17)'],[.55,'rgba(149,186,130,.035)'],[1,'rgba(7,35,28,.34)']]);g.fillRect(minX,minY,maxX-minX,maxY-minY);
}
function makeReadingDome(){
  const a=canvas(840,760),g=a.getContext('2d');
  ellipse(g,420,700,355,37,'rgba(5,30,24,.37)');
  const shell=p=>{p.moveTo(62,610);p.bezierCurveTo(-5,310,112,66,420,44);p.bezierCurveTo(728,66,845,310,778,610);p.quadraticCurveTo(420,770,62,610);p.closePath();};
  g.save();g.beginPath();shell(g);g.clip();
  g.fillStyle=gradient(g,0,40,840,710,[[0,'#285e49'],[.5,'#4b8050'],[1,'#1c5744']]);g.fillRect(0,0,840,760);
  // Real hand-painted leaves and furniture, inside a small glass shell.
  g.globalAlpha=.56;g.drawImage(gardenArt,390,0,700,355,0,0,840,430);g.globalAlpha=1;
  g.save();g.beginPath();g.ellipse(420,600,352,98,0,0,Math.PI*2);g.clip();g.drawImage(gardenArt,290,645,950,270,0,485,840,230);g.restore();
  g.save();poly(g,[[250,426],[510,426],[510,609],[250,609]]);g.clip();
  g.drawImage(gardenArt,625,435,130,122,250,426,260,183);g.restore();
  // Books, screen and warm reading light distinguish this nook from the workbench.
  g.fillStyle='#273d31';g.strokeStyle='#775a38';g.lineWidth=7;g.beginPath();g.roundRect(277,315,202,122,7);g.fill();g.stroke();
  g.fillStyle='#ece9bd';g.fillRect(292,329,172,90);
  g.fillStyle='#2f4936';g.fillRect(366,437,24,20);g.fillRect(339,457,78,8);
  g.save();poly(g,[[511,278],[685,278],[685,610],[511,610]]);g.clip();
  g.drawImage(gardenArt,210,278,225,305,511,278,174,332);g.restore();
  g.save();poly(g,[[110,365],[245,365],[245,619],[110,619]]);g.clip();g.drawImage(gardenArt,444,290,135,263,110,365,135,254);g.restore();
  g.save();poly(g,[[662,421],[752,421],[752,607],[662,607]]);g.clip();g.drawImage(gardenArt,990,378,76,187,662,421,90,186);g.restore();
  ellipse(g,709,527,64,76,radial(g,709,527,78,[[0,'rgba(255,230,144,.43)'],[1,'rgba(255,230,144,0)']]));
  g.fillStyle='#be9855';g.fillRect(705,525,7,54);ellipse(g,709,579,17,5,'#735732');
  shape(g,p=>{p.moveTo(687,525);p.quadraticCurveTo(686,483,709,477);p.quadraticCurveTo(732,483,731,525);p.closePath();},'#f5d88a','#a7793f',3);
  g.fillStyle=gradient(g,0,0,840,700,[[0,'rgba(156,229,151,.33)'],[.35,'rgba(134,215,154,.05)'],[.65,'rgba(79,161,117,.04)'],[1,'rgba(13,90,71,.48)']]);g.fillRect(0,0,840,760);
  g.restore();
  shape(g,p=>{p.moveTo(62,610);p.quadraticCurveTo(420,770,778,610);p.lineTo(764,662);p.quadraticCurveTo(420,817,76,662);p.closePath();},gradient(g,0,610,0,740,[[0,'#628d69'],[1,'#214b43']]),'#1b4739',6);
  shape(g,shell,null,'#326c54',5);
  shape(g,p=>{p.moveTo(78,419);p.bezierCurveTo(81,205,218,82,384,67);},null,'rgba(200,235,177,.79)',8);
  shape(g,p=>{p.moveTo(92,410);p.bezierCurveTo(113,231,218,119,318,99);},null,'rgba(200,235,177,.33)',3);
  ellipse(g,420,75,167,29,'rgba(122,204,133,.12)','rgba(159,213,150,.72)',3);
  return a;
}
function composeScene(g,w,h,minX,maxX,minY,maxY){
  const b=gardenGeometry(w,h),base=2.72;
  g.fillStyle='#153d31';g.fillRect(minX,minY,maxX-minX,maxY-minY);
  // Distinct overlapping forest crops, never reflected or repeated cabinetry.
  const crops=[
    [425,0,575,305,-13,6.5],
    [910,0,530,310,-7.4,6.8],
    [80,0,565,280,10.1,6.8],
    [435,0,610,310,15.8,7.4]
  ];
  for(const [sx,sy,sw,sh,x,width] of crops){
    const crop=featherCrop(gardenArt,sx,sy,sw,sh,.16);
    g.drawImage(crop,x,b.y-.4,width,base-b.y+.65);
  }
  g.fillStyle=gradient(g,0,b.y,0,base+.4,[[0,'rgba(5,30,28,.26)'],[.65,'rgba(8,48,34,0)'],[1,'rgba(21,54,36,.34)']]);g.fillRect(minX,minY,maxX-minX,Math.max(0,base+.4-minY));
  wetFlagstones(g,minX,maxX,2.57,maxY);
  // Original forest and back row, clipped around the feet and the moss banks.
  // The lower wood deck is not drawn, so no hard horizontal seam remains.
  g.save();g.translate(b.x,b.y);g.scale(b.w/1536,b.h/1024);
  poly(g,[[0,0],[1536,0],[1536,662],[1480,642],[1430,626],[1370,591],[1356,573],[1110,573],[1080,557],[1060,567],[1000,565],[985,567],[618,567],[592,558],[523,558],[434,565],[432,578],[278,590],[228,592],[142,601],[96,630],[0,666]]);
  g.clip();g.drawImage(gardenArt,0,0,1536,1024);g.restore();
  // Side objects are outside the existing collision boundary. They are visual
  // scenery and cannot obstruct the center aisle or any flower-bed hit region.
  readingDome ||= makeReadingDome();
  g.drawImage(readingDome,-4.05,-.58,4.22,3.82);
  if(ready(stoneArt)){
    if(!sideShelf){
      sideShelf=canvas(420,690);const q=sideShelf.getContext('2d');
      q.save();poly(q,[[25,4],[370,4],[405,58],[401,662],[20,662],[14,75]]);q.clip();
      q.filter='saturate(.82) brightness(.85)';q.drawImage(stoneArt,182,23,178,346,0,0,420,690);q.restore();
    }
    g.drawImage(sideShelf,10.75,.05,1.75,3.0);
  }
  // Real painted foreground leaf shapes; never duplicate the whole room.
  paintedForeground ||= makeForeground();
  g.drawImage(paintedForeground,b.x,b.y,b.w,b.h);
  const greenCut=(sx,sy,sw,sh,x,y,dw,dh)=>{
    g.drawImage(paintedForeground,sx,sy,sw,sh,x,y,dw,dh);
  };
  greenCut(0,650,530,374,-2.5,6.0,3.8,2.9);
  greenCut(1120,650,416,374,9.6,6.25,3.55,2.75);
  // Quiet darkening at the panoramic edges, rather than a rectangular vignette.
  g.fillStyle=radial(g,w/2,3.7,Math.max(12,(maxX-minX)*.60),[[0,'rgba(8,27,22,0)'],[.60,'rgba(8,27,22,.04)'],[1,'rgba(8,27,22,.48)']]);g.fillRect(minX,minY,maxX-minX,maxY-minY);
}
export function drawFlowerRoom(g,w,h){
  if(!ready(gardenArt)){
    g.fillStyle='#36513e';g.fillRect(-30,-30,70,70);
    if(ready(roomArt))g.drawImage(roomArt,0,0,w,h);
    return;
  }
  const t=g.getTransform(),width=g.canvas.width,height=g.canvas.height;
  if(!width||!height||!t.a||!t.d)return;
  const key=[width,height,t.a,t.d,t.e,t.f,w,h,ready(stoneArt)].join(':');
  if(sceneCache?.key!==key){
    // Limit the backing buffer by the viewport, not by the huge panorama.
    const ratio=Math.min(1,Math.sqrt(4500000/(width*height)));
    const a=canvas(Math.max(1,Math.round(width*ratio)),Math.max(1,Math.round(height*ratio))),c=a.getContext('2d');
    const minX=-t.e/t.a,maxX=(width-t.e)/t.a,minY=-t.f/t.d,maxY=(height-t.f)/t.d;
    c.setTransform(t.a*ratio,0,0,t.d*ratio,t.e*ratio,t.f*ratio);
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    if(ready(stoneArt)&&!stoneTexture)stoneTexture=makeStoneTexture();
    composeScene(c,w,h,minX-1,maxX+1,minY-1,maxY+1);
    sceneCache={key,canvas:a};
  }
  // One raster blit per animation frame; the players and flowers remain live.
  g.save();g.setTransform(1,0,0,1,0,0);
  g.drawImage(sceneCache.canvas,0,0,width,height);g.restore();
}
export function flowerArt(g,mode,x=0,y=0){
  if(mode==='front'){
    if(complete()){exterior ||= makeExterior();g.drawImage(exterior,x-1.64,y-2.47,3.28,2.77);}
    else {ellipse(g,x,y-.9,1.45,1.12,'#4c8b63','#265542',.05);}
  }else if(mode==='bench'){
    if(ready(gardenArt)){gardenBenchOutline(g,x,y);return;}
    g.save();g.translate(x-5.25,y-2.75);g.scale(10.5/1440,7/960);
    g.save();benchClip(g);g.clip();
    if(ready(roomArt))g.drawImage(roomArt,0,0,1440,960);
    else {g.fillStyle='#ad773d';g.fillRect(419,185,606,190);}
    g.restore();g.restore();
  }
}
