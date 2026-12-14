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

// High-DPI painted flagstone layer. Cache once, never generate stones per frame.
// The hand-traced boundary follows the original cabinet feet and foreground leaves.
let stoneGarden=null;
function paintedStoneGarden(){
  if(stoneGarden)return stoneGarden;
  const a=canvas(3072,2048),g=a.getContext('2d');
  g.scale(2,2);g.imageSmoothingQuality='high';g.drawImage(gardenArt,0,0,1536,1024);
  const mask=[[0,656],[37,649],[76,636],[107,619],[139,599],[170,585],[201,586],[219,584],[247,587],[278,587],[310,576],[430,554],[463,551],[500,554],[543,551],[584,547],[616,563],[983,563],[1020,562],[1060,548],[1090,548],[1115,553],[1190,563],[1350,573],[1392,592],[1430,617],[1480,644],[1536,661],[1536,748],[1490,755],[1452,777],[1423,809],[1388,823],[1370,848],[1330,856],[1308,886],[1277,906],[1240,928],[1221,966],[1192,1000],[1164,1024],[503,1024],[477,991],[439,970],[399,959],[356,958],[322,937],[289,938],[257,908],[235,880],[207,854],[180,826],[150,817],[116,802],[85,770],[48,735],[0,723]];
  g.save();poly(g,mask);g.clip();
  g.fillStyle=gradient(g,0,545,0,1024,[[0,'#58633a'],[.4,'#637347'],[1,'#374c35']]);g.fillRect(0,540,1536,490);
  const rows=[535,561,593,630,676,731,797,875,968,1080];
  const points=[];
  for(let j=0;j<rows.length;j++){
    const width=95+j*16, line=[];
    for(let i=-12;i<=12;i++)line.push([768+(i+(j%2?.48:0))*width+(seed(j*91+i+303)-.5)*width*.28,rows[j]+(seed(j*83+i+502)-.5)*(12+j*1.5)]);
    points.push(line);
  }
  const shades=['#697456','#7e8260','#81866a','#626e54','#8c8967','#737e62','#909171','#67785d'];
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<24;i++){
    const n=j*41+i+600, q=[points[j][i],points[j][i+1],points[j+1][i+1],points[j+1][i]];
    const cx=q.reduce((s,p)=>s+p[0],0)/4,cy=q.reduce((s,p)=>s+p[1],0)/4;
    if(cx<-200||cx>1736)continue;
    const inset=q.map(([x,y])=>[x+(cx-x)*.045,y+(cy-y)*.09]);
    const p=[];
    for(let k=0;k<4;k++){const A=inset[k],B=inset[(k+1)%4];p.push([A[0]+(B[0]-A[0])*.08,A[1]+(B[1]-A[1])*.08],[A[0]+(B[0]-A[0])*.55+(seed(n+k)-.5)*7,A[1]+(B[1]-A[1])*.55+(seed(n+k+81)-.5)*5],[A[0]+(B[0]-A[0])*.94,A[1]+(B[1]-A[1])*.94]);}
    poly(g,p);g.fillStyle='#344632';g.fill();
    g.save();g.translate(0,-2);poly(g,p);g.fillStyle=gradient(g,cx,cy-35,cx,cy+45,[[0,'#9b9c78'],[.32,shades[Math.floor(seed(n+20)*shades.length)]],[1,'#58664f']]);g.fill();g.strokeStyle='rgba(46,62,40,.7)';g.lineWidth=1.3;g.stroke();g.clip();
    for(let k=0;k<95;k++){const x=cx+(seed(n*113+k)-.5)*250,y=cy+(seed(n*127+k)-.5)*125;g.fillStyle=k%3?'rgba(218,216,164,.09)':'rgba(31,54,39,.13)';g.fillRect(x,y,1+seed(k+n)*5,.7+seed(k+n+8)*2);}
    for(let k=0;k<3;k++){const x=cx+(seed(n+k+900)-.5)*100,y=cy+(seed(n+k+400)-.5)*40;g.strokeStyle='rgba(54,65,47,.22)';g.lineWidth=.8;g.beginPath();g.moveTo(x,y);g.lineTo(x+9,y-3);g.lineTo(x+17,y+1);g.stroke();}
    g.restore();
    // Tiny moss clumps along irregular joints, not a repeated tile image.
    for(let k=0;k<10;k++){const t=seed(n*31+k),A=q[0],B=q[1],x=A[0]+(B[0]-A[0])*t,y=A[1]+(B[1]-A[1])*t;ellipse(g,x,y,2+seed(n+k+17)*5,1+seed(n+k+33)*2.8,k%3?'#697e3e':'#88964c');}
  }
  // Reuse the original painting's lighting as a soft, coherent color grade.
  g.fillStyle=radial(g,770,645,720,[[0,'rgba(239,220,135,.25)'],[.48,'rgba(180,176,95,.06)'],[1,'rgba(12,44,35,.40)']]);g.fillRect(0,535,1536,490);
  for(const [x,y,rx,ry] of [[105,810,65,15],[1110,763,71,17],[720,973,76,19]]){
    ellipse(g,x,y,rx,ry,'rgba(73,128,119,.31)','rgba(172,203,172,.38)',1.1);
    shape(g,p=>{p.moveTo(x-rx*.75,y);p.quadraticCurveTo(x,y-ry*.8,x+rx*.65,y-ry*.2);},null,'rgba(204,229,194,.40)',1.2);
  }
  g.restore();stoneGarden=a;return a;
}

function drawGardenPainting(g,w,h){
  const b=gardenGeometry(w,h);
  g.drawImage(paintedStoneGarden(),b.x,b.y,b.w,b.h);
}
function gardenBenchOutline(g,x,y){
  g.save();g.translate(x-5.25,y-2.75);
  const b=gardenGeometry(10.5,7);
  const points=[[.392,.400],[.646,.400],[.653,.430],[.640,.438],[.640,.552],[.628,.552],[.626,.532],[.414,.532],[.414,.552],[.401,.552],[.401,.433],[.390,.430]];
  poly(g,points.map(([u,v])=>[b.x+u*b.w,b.y+v*b.h]));g.clip();
  drawGardenPainting(g,10.5,7);g.restore();
}
export function drawFlowerRoom(g,w,h){
  g.save();g.fillStyle='#10352d';g.fillRect(-30,-30,70,70);
  if(ready(gardenArt)){
    // The scene is a single new painted composition, not old windows
    // composited over furniture. Extend the forest past the playable deck.
    // Fill the whole viewport with an edge-extended version of the same
    // painting, never a differently colored second forest texture.
    const b=gardenGeometry(w,h);
    const iw=gardenArt.naturalWidth,ih=gardenArt.naturalHeight;
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
    // Mirror the adjacent pixels at each edge; the main image stays crisp.
    // The reflection is darkened progressively away from the deck.
    for(const sx of [-1,0,1])for(const sy of [-1,0,1]){
      if(!sx&&!sy)continue;
      g.save();
      g.translate(sx<0?0:sx>0?2*w:0,sy<0?2*b.y:sy>0?2*(b.y+b.h):0);
      g.scale(sx?-1:1,sy?-1:1);
      g.drawImage(paintedStoneGarden(),0,b.y,w,b.h);g.restore();
    }
    const shade=g.createRadialGradient(w/2,3,3,w/2,3,11);
    shade.addColorStop(0,'rgba(10,36,25,0)');shade.addColorStop(1,'rgba(10,36,25,.85)');
    g.fillStyle=shade;g.fillRect(-w,b.y-b.h,w*3,b.h*3);
    drawGardenPainting(g,w,h);
  }else if(complete()){
    backdrop ||= surround();interior ||= makeRoom();
    g.drawImage(backdrop,-3.7,-2.4,w+7.4,h+4.8);
    ellipse(g,w/2,h-.12,w*.53,.39,'rgba(4,24,20,.47)');
    g.drawImage(interior,0,0,w,h);
  }else if(ready(roomArt))g.drawImage(roomArt,0,0,w,h);
  else {g.fillStyle='#aa7948';g.fillRect(0,0,w,h);}
  g.restore();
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
