// Original field-guide illustrations. All paths share a 100 × 70 frame, facing east.
// Each pair of palettes gives the back, flank, belly, fin base and fin tip.
const plates = {
  minnow: {
    colors: ['#47677b #a9c1c5 #ffefcd #8a7571 #e6d7bb', '#2a68a7 #93dbff #f7ffff #5a9dc9 #c9f9ff'],
    tail: 'M28 32 Q17 32 3 17 Q3 28 10 35 Q2 45 3 53 Q17 41 28 38Z',
    rays: 'M25 34 8 24 M24 35 11 31 M24 37 11 40 M23 38 7 47',
    fins: 'M42 26 Q44 16 60 11 L62 23Z M35 40 Q37 47 27 51 Q42 51 49 44Z M54 44 Q52 52 46 55 Q59 56 65 46Z',
    body: 'M22 31 C38 30 54 19 72 22 Q88 22 97 32 L95 36 Q88 45 71 46 C51 49 39 40 22 39 Q19 35 22 31Z',
    stripe: 'M18 35 Q65 27 92 31 Q56 31 19 39Z',
    gill: 'M77 24 Q69 33 76 43 M90 36 96 34',
    wing: 'M73 39 Q57 41 59 54 Q72 48 73 39Z',
    eye: [85,31,4.7],
  },
  carp: {
    colors: ['#80502d #dda24a #ffe6a3 #9e593c #f9b673', '#879799 #fff8df #efdec1 #bc7764 #fff0c9'],
    tail: 'M29 31 Q19 29 6 14 Q2 20 9 36 Q0 49 5 56 Q18 50 28 42Z',
    rays: 'M24 34 9 21 M22 35 10 27 M21 37 12 37 M23 39 9 46 M25 39 8 52',
    fins: 'M29 29 Q42 23 53 7 Q66 6 70 19Z M26 43 Q31 50 25 57 Q37 58 44 48Z M48 52 Q55 65 43 64 Q59 66 64 53Z',
    body: 'M22 31 C39 27 46 10 66 15 Q82 17 93 32 Q99 37 96 43 L92 44 Q86 52 69 54 C46 58 33 43 22 42 Q19 37 22 31Z',
    marks: 'M67 13 C67 27 80 32 90 25 L87 14Z',
    gill: 'M76 20 C68 24 64 42 76 49 M88 43 Q92 40 96 41 M94 42 Q98 49 93 53 M91 44 Q92 49 89 51',
    wing: 'M71 43 Q52 40 51 57 Q66 56 71 43Z',
    eye: [84,33,4.5], scales: 6,
  },
  perch: {
    colors: ['#395f4b #a9ab58 #ffe49a #9e673f #f6ba63', '#994229 #f9ab32 #fff3a6 #bb411e #ffd172'],
    tail: 'M26 30 Q12 28 4 21 Q1 30 7 36 Q2 42 4 51 Q14 43 27 41Z',
    rays: 'M22 33 7 26 M23 35 8 32 M22 37 10 37 M22 39 7 45',
    fins: 'M26 32 Q19 10 41 14 L44 18 46 9 51 14 54 5 60 12 63 4 68 12 71 8 75 20Z M33 45 Q24 57 34 59 L52 54Z M53 51 Q53 64 48 64 Q65 65 68 52Z',
    body: 'M21 30 C36 28 44 12 65 14 Q81 16 94 31 L97 37 92 40 Q87 50 67 55 C45 59 36 43 21 41 Q18 36 21 30Z',
    marks: 'M24 22 Q26 34 31 41 L32 23Z M35 18 Q40 27 39 45 L44 16Z M47 12 Q54 21 50 40 L57 11Z M59 10 Q69 18 61 38 L70 16Z',
    gill: 'M76 21 C64 27 67 44 74 48 M89 35 96 37',
    wing: 'M71 42 Q63 33 47 46 Q63 52 71 42Z',
    eye: [83,30,4.9],
  },
  crucian: {
    colors: ['#5f6346 #bbbd8e #fff4d6 #817352 #dac693', '#b26778 #ffbdc8 #fff0dc #b54e70 #ffd2c9'],
    tail: 'M28 30 Q17 28 6 17 Q2 24 9 36 Q2 45 5 54 Q17 45 26 41Z',
    rays: 'M23 33 9 23 M23 35 11 30 M20 37 12 36 M24 39 10 44 M24 40 8 50',
    fins: 'M34 25 Q49 18 57 9 Q69 7 70 20Z M29 42 Q31 56 27 56 Q43 58 46 50Z M49 50 Q49 58 43 60 Q56 65 63 52Z',
    body: 'M22 30 C34 28 42 14 62 15 Q82 16 94 31 L97 35 93 39 Q88 51 68 54 C44 58 34 42 22 42 Q18 36 22 30Z',
    gill: 'M76 20 C66 30 68 44 77 48 M90 37 96 35',
    wing: 'M73 41 Q58 38 53 52 Q66 54 73 41Z',
    eye: [84,30,4.4], scales: 4.5,
  },
  trout: {
    colors: ['#446959 #9fba99 #fff7dd #906564 #deaa81', '#19497b #39dabf #d0fcdf #6360bf #88f5dd'],
    tail: 'M28 30 Q16 26 5 19 Q2 27 7 35 Q1 43 5 51 Q18 43 28 40Z',
    rays: 'M23 33 8 24 M21 35 10 31 M23 37 9 39 M23 39 8 46',
    fins: 'M27 28 Q24 22 21 21 Q29 19 33 27Z M42 25 Q41 16 37 13 Q51 13 57 23Z M29 42 Q31 46 26 51 Q38 53 42 44Z M50 44 Q48 52 44 54 Q56 55 62 46Z',
    body: 'M20 30 C33 27 49 18 70 22 Q87 24 96 33 L92 34 97 36 Q90 47 72 48 C47 52 33 42 20 40 Q22 35 20 30Z',
    stripe: 'M19 34 Q58 25 81 32 L76 39 Q57 34 19 38Z',
    gill: 'M78 26 Q69 35 77 44 M85 33 Q87 36 93 34',
    wing: 'M75 40 Q65 38 56 52 Q67 53 75 40Z',
    eye: [85,30,3.9],
  },
  catfish: {
    colors: ['#39424f #78827e #e7d1a9 #4e5961 #a3a194', '#222448 #414f94 #afa5de #37387b #887ee1'],
    tail: 'M24 31 Q13 30 7 19 Q0 19 5 35 Q0 47 6 52 Q10 52 25 42Z',
    rays: 'M20 34 7 25 M18 35 8 32 M18 37 9 39 M21 39 7 47',
    fins: 'M27 32 Q27 23 22 23 Q34 20 36 28Z M47 24 Q52 19 48 9 Q60 12 64 25Z M21 40 Q23 54 48 53 L61 44Z',
    body: 'M19 31 C37 29 44 21 64 21 Q85 21 94 32 Q99 39 91 44 C74 55 36 42 19 41 Q22 37 19 31Z',
    gill: 'M70 27 Q63 33 69 43 M85 39 Q90 37 95 39 M92 38 Q86 19 70 14 M91 38 Q79 46 86 61 M94 40 Q100 50 94 54 M89 43 Q94 49 90 53',
    wing: 'M68 38 Q55 33 47 45 Q54 55 68 38Z',
    eye: [81,31,3.6],
  },
  goldfish: {
    colors: ['#b83921 #ff8127 #ffe5a8 #eb572c #ffe2aa', '#bd355b #ff8f99 #ffe8d5 #e55674 #ffe8d9'],
    tail: 'M48 35 C33 37 39 11 17 10 Q7 9 3 18 C21 11 15 36 30 37 Q8 29 4 44 Q23 36 10 61 C25 65 40 50 48 35Z',
    rays: 'M42 35 Q31 7 9 15 M37 36 Q22 31 22 20 M37 38 Q16 36 10 40 M43 37 Q29 45 17 57 M37 38 Q21 42 20 51',
    fins: 'M46 25 Q57 10 48 6 Q66 2 73 19Z M44 45 Q44 58 34 60 Q52 64 61 51Z M65 50 Q59 61 56 60 Q69 68 79 49Z',
    body: 'M39 30 C51 29 51 12 68 14 Q78 14 86 24 Q93 24 97 36 L93 39 Q88 53 72 55 C52 58 49 43 38 40 Q41 35 39 30Z',
    marks: 'M38 28 Q51 30 51 39 Q63 35 67 42 Q75 41 75 32 Q83 39 93 33 L101 55 46 59Z',
    gill: 'M80 25 C71 28 69 42 79 48 M90 37 96 36',
    wing: 'M76 42 Q58 39 53 59 Q70 59 76 42Z',
    eye: [86,31,5.4], scales: 5,
  },
  angelfish: {
    colors: ['#4b515f #adc6cb #fff1cc #51617b #eab476', '#111747 #2e8ef1 #84f2ff #10265b #58c9ff'],
    tail: 'M35 29 Q21 27 6 15 Q9 27 4 36 Q10 44 7 55 Q18 47 34 41Z',
    rays: 'M32 33 10 20 M28 34 11 28 M28 35 8 35 M30 37 11 42 M30 40 12 49',
    fins: 'M28 32 Q43 13 29 2 C49 6 65 9 71 24Z M29 38 Q42 55 27 68 Q57 63 70 47Z',
    body: 'M28 30 Q49 15 63 14 Q79 15 88 30 L97 35 88 40 Q78 55 63 55 Q53 55 28 40Z',
    marks: 'M28 17 Q38 32 29 54 L39 45 Q41 34 36 25Z M46 11 Q53 35 46 54 L57 57 Q62 28 54 12Z M65 11 Q71 33 63 56 L72 54 Q79 33 71 12Z M79 15 82 48 88 43 86 23Z',
    gill: 'M76 24 Q72 39 79 45 M90 35 96 35 M72 48 Q61 64 39 67 M77 46 Q73 56 62 65',
    wing: 'M75 39 Q62 31 48 42 Q68 50 75 39Z',
    eye: [83,31,4.6],
  },
  arowana: {
    colors: ['#236462 #89c9a0 #ffe9a3 #41716e #e8b664', '#a32924 #ff7733 #ffe275 #c51a26 #ffb42e'],
    tail: 'M26 31 Q12 20 6 21 Q0 36 6 52 Q16 50 25 41Z',
    rays: 'M24 33 8 25 M23 35 6 31 M21 36 5 37 M22 38 7 43 M23 40 9 48',
    fins: 'M22 30 Q27 13 50 18 Q46 20 45 25Z M22 40 Q24 56 57 54 L64 45Z M65 45 Q66 53 56 59 Q74 58 77 46Z',
    body: 'M20 30 Q48 17 81 23 Q88 25 95 21 L93 25 Q98 26 93 34 Q88 45 70 48 Q49 51 21 41Z',
    gill: 'M76 23 Q66 35 77 44 M83 32 Q90 31 94 25 M94 24 98 17 M94 23 95 15',
    wing: 'M75 40 Q68 37 46 56 Q66 56 75 40Z',
    eye: [83,28,4], scales: 7,
  },
};

export const FISH_ART_IDS = Object.freeze(Object.keys(plates));

const ink = '#463635';
function illustrate(ctx, id, rare, part='all') {
  const plate = plates[id];
  const [back, flank, belly, root, edge] = plate.colors[rare ? 1 : 0].split(' ');
  ctx.lineJoin = ctx.lineCap = 'round';
  function gradient(x, y, X, Y, ...colors) {
    const fill = ctx.createLinearGradient(x, y, X, Y);
    colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
    return fill;
  }
  function paint(shape, fill, stroke, width = 1.24) {
    const p = typeof shape === 'string' ? new Path2D(shape) : shape;
    if (fill) { ctx.fillStyle = fill; ctx.fill(p); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(p); }
    return p;
  }
  function dot(x,y,r,color) {
    const circle = new Path2D();
    circle.arc(x,y,r,0,2*Math.PI);
    paint(circle,color);
  }
  function glint(x,y,r) {
    const star = new Path2D();
    for (let i=0;i<8;i++) {
      const angle = i*Math.PI/4, length = i%2 ? .28*r : r;
      star.lineTo(x+Math.cos(angle)*length*.8,y+Math.sin(angle)*length);
    }
    star.closePath();
    paint(star,'#fffbe2','#bc792fc9',.55);
  }
  function flower(x,y,r) {
    for (let i=0;i<5;i++){
      const angle = i*Math.PI*.4;
      dot(x+Math.cos(angle)*r*.58,y+Math.sin(angle)*r*.58,r*.42,'#fff0d9ed');
    }
    dot(x,y,r*.27,'#db694c');
  }
  if(part==='all'||part==='tail'){
  const tail = paint(plate.tail,gradient(4,28,27,35,edge,root),ink);
  ctx.save();
  ctx.clip(tail);
  paint(plate.rays,null,'#49232d61',.8);
  ctx.translate(0,.9);
  paint(plate.rays,null,'#fff4be8a',.7);
  ctx.restore();
  }
  if(part==='all'||part==='fins'){
  const fins = paint(plate.fins,gradient(0,7,0,60,edge,root,root,edge),ink);
  ctx.save();
  ctx.clip(fins);
  for(let x=17;x<78;x+=3) {
    paint(`M${x} 3 q7 13 7 25 M${x} 64 q7-5 7-19`,null,'#40213860',.7);
    paint(`M${x+1} 3 q7 13 7 25 M${x+1} 64 q7-5 7-19`,null,'#ffedb675',.7);
  }
  ctx.restore();

  }
  if(part==='all'||part==='body'||part==='skin'){
  const body = paint(plate.body,gradient(60,17,65,53,back,flank,belly,root));
  ctx.save();
  ctx.clip(body);
  if (plate.stripe) {
    const color = id==='trout' ? rare ? gradient(19,0,81,0,'#58e1d4','#d393ef','#7077fe','#8bffe7') : '#e37984c4' : '#ffffffaa';
    paint(plate.stripe,color);
  }
  if (plate.marks) {
    const masks = {carp:rare ? '#e83927' : null, perch:'#422b1dad',goldfish:'#fff6d1ee',angelfish:'#131426df'};
    paint(plate.marks,masks[id]);
  }
  if (plate.scales) {
    const size=plate.scales;
    for(let j=0;j<7;j++){
      for(let i=0;i<8;i++){
        const x=66-(i+j%2*.5)*size, y=17+j*size*.82;
        if(x<25 || y>49)continue;
        const d=`M${x} ${y}q${-size*.83} ${size*.47} 0 ${size*.96}`;
        paint(d,null,'#5e352f54',.79);
        ctx.save();
        ctx.translate(1,.3);
        paint(d,null,'#fff9c999',.68);
        ctx.restore();
      }
    }
  }
  if(id==='trout'||id==='catfish'||id==='minnow'||id==='perch'){
    for(let i=0;i<72;i++){
      const x=20+((i*41)%53), y=16+((i*i*9+i*5)%27);
      if(id==='trout'&&y>31&&y<37)continue;
      const speckle=id==='trout'&&!rare || id==='catfish'&&!rare ? '#372a2dba' : '#ffffe2ab';
      dot(x,y,.32+i%7*.1,speckle);
    }
  }
  if(rare) {
    if(id==='goldfish'||id==='crucian'){
      for(const bloom of [[43,32,3.8],[57,24,5],[66,33,2.9]])flower(...bloom);
    }
    if(id==='catfish') {
      paint('M29 35 41 31 48 36 59 26 62 32',null,'#fceec68a',.6);
      for(const [x,y] of [[29,35],[41,31],[48,36],[59,26],[62,32]])glint(x,y,2.8);
    }
    if(id==='angelfish') {
      for(const x of [45,62,78]){
        for(const y of [22,27,42,47]) dot(x,y,1.2,'#b4ffff');
      }
    }
    if(id==='arowana')paint('M11 40 Q33 29 55 30 Q47 30 38 36 Q54 31 68 35 Q43 36 34 40 L40 35Z','#ffe586c9');
  }
  paint('M23 40 Q73 52 96 35 Q79 64 20 47Z','#fff9d865');
  paint('M33 29 Q61 13 79 23 Q57 20 33 29Z','#fffbd0a0');
  ctx.restore();
  paint(body,null,ink,1.42);
  paint(plate.gill,null,ink,1.08);

  }
  if(part==='all'||part==='wing'){
  const wing=paint(plate.wing,gradient(60,39,64,53,root,edge),ink,1.02);
  ctx.save();
  ctx.clip(wing);
  for(let y=35;y<66;y+=5)paint(`M74 40 Q62 43 44 ${y}`,null,'#fff8c18c',.74);
  ctx.restore();
  }
  if(part==='all'||part==='body'){
  const [x,y,r]=plate.eye;
  dot(x,y,r+.64,ink);
  dot(x,y,r,rare?'#fff4ae':'#ebbc69');
  dot(x+.4,y-.24,r*.76,'#261e26');
  dot(x-r*.18,y-r*.39,r*.28,'#fffdf1');
  dot(x+r*.48,y+r*.22,r*.12,'#d4f5f2');
  if(rare&&part==='all'){
    glint(17,id==='goldfish'?6:12,5);
    glint(24,id==='goldfish'?4:8,2.4);
    glint(id==='catfish'?76:83,56,3.8);
  }
  }
  if(part==='front'){
    const [rx,ry]=({goldfish:[13,20],angelfish:[9,24],carp:[12,18],crucian:[11,17],perch:[11,18],catfish:[11,12]})[id]||[8,13];
    for(const side of [-1,1]){
      paint(`M${50+side*rx*.7} 35 Q${50+side*(rx+14)} 32 ${50+side*(rx+9)} 45 Q${50+side*rx} 44 ${50+side*rx*.7} 35Z`,gradient(40,31,60,46,root,edge),ink,.8);
    }
    const face=new Path2D();face.ellipse(50,35,rx,ry,0,0,2*Math.PI);
    paint(face,gradient(50,35-ry,50,35+ry,back,flank,belly),ink,1.25);
    for(const side of [-1,1]){
      const x=50+side*rx*.8,y=32,r=Math.min(2.8,plate.eye[2]*.65);
      dot(x,y,r+.5,ink);dot(x,y,r,rare?'#fff4ae':'#ebbc69');dot(x,y,r*.7,'#261e26');dot(x-side*.5,y-.6,.65,'#fffdf1');
      paint(`M${50+side*rx*.66} 37 q${side*2} 4 ${-side*2} 7`,null,ink,.7);
    }
    paint('M48 39 Q50 41 52 39',null,ink,1);
    if(id==='catfish')paint('M48 39 Q35 33 31 39 M52 39 Q65 33 69 39 M48 40 Q37 43 39 52 M52 40 Q63 43 61 52',null,ink,.8);
    if(rare&&(id==='crucian'||id==='goldfish'))flower(50,26,2.8);
  }
}

// Reuse the plate at aquarium frame rates. Keep the vector path for large prints.
const sprites = new Map();
// A continuous painted skin wraps the volume, including the forehead and belly.
export function fishSkin(id,rare=true){
  const plate=plates[id],colors=plate.colors[rare?1:0].split(' '),key=id+(rare?'-rare':'')+'-skin';
  if(!sprites.has(key)){
    const canvas=document.createElement('canvas');canvas.width=600;canvas.height=420;
    const g=canvas.getContext('2d');g.scale(6,6);
    const wash=g.createLinearGradient(0,12,0,58);
    for(const [t,color]of [[0,colors[0]],[.45,colors[1]],[1,colors[2]]])wash.addColorStop(t,color);
    g.fillStyle=wash;g.fillRect(0,0,100,70);illustrate(g,id,rare,'skin');sprites.set(key,canvas);
  }
  return {canvas:sprites.get(key),colors,eye:plate.eye};
}

export function drawFish(ctx,id,rare,x,y,width) {
  if(!Object.hasOwn(plates,id) || !(width>0))return;
  ctx.save();
  ctx.translate(x-width/2,y-width*.35);
  ctx.scale(width/100,width/100);
  if(typeof OffscreenCanvas!=='undefined' && width<=300){
    const key=id+(rare?'-rare':'');
    if(!sprites.has(key)){
      const art=new OffscreenCanvas(300,210);
      const g=art.getContext('2d');
      g.scale(3,3);
      illustrate(g,id,rare);
      sprites.set(key,art);
    }
    ctx.drawImage(sprites.get(key),0,0,100,70);
  }else illustrate(ctx,id,rare);
  ctx.restore();
}

// Cache articulated layers once. The album keeps the complete, still illustration.
export function drawSwimmingFish(ctx,id,rare,x,y,width,pose){
  if(!Object.hasOwn(plates,id)||!(width>0))return;
  const facing=Math.max(-1,Math.min(1,pose.facing));
  const side=Math.min(1,Math.abs(facing)/.4),profile=side*side*(3-2*side);
  const projection=Math.sqrt(.0484+.9516*facing*facing);
  function layer(part,px,py,angle){
    const key=id+(rare?'-rare':'')+'-'+part;
    if(!sprites.has(key)){
      const art=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(300,210):document.createElement('canvas');
      art.width=300;art.height=210;
      const g=art.getContext('2d');g.scale(3,3);illustrate(g,id,rare,part);sprites.set(key,art);
    }
    ctx.save();ctx.translate(px,py);ctx.rotate(angle);ctx.translate(-px,-py);
    ctx.drawImage(sprites.get(key),0,0,100,70);ctx.restore();
  }
  ctx.save();ctx.translate(x,y);ctx.scale(width/100,width/100);
  {
    ctx.save();ctx.scale((facing<0?-1:1)*projection,1);ctx.translate(-50,-35);
    layer('tail',id==='goldfish'?43:id==='angelfish'?31:24,36,pose.tail);
    layer('fins',51,35,pose.fin*.28);
    layer('body',67,35,pose.body);
    layer('wing',71,40,pose.fin);
    ctx.restore();
  }
  if(profile<1){
    ctx.save();ctx.globalAlpha*=1-profile;ctx.translate(-50,-35);
    layer('front',50,35,pose.body);ctx.restore();
  }
  ctx.restore();
}
