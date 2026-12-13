/* Original canvas artwork: a rainy woodland glass terrarium. */
export function flowerArt(g,mode,x=0,y=0,w=10.5,h=7){
  const ink='#193e31', dark='#0d302b', teal='#246653', moss='#679d48', wood='#b97843';
  const rng=(n)=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
  function path(build,fill,stroke=null,l=.035){g.beginPath();build(g);if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=l;g.stroke();}}
  function oval(a,b,rx,ry,fill,stroke=null,l=.035){path(c=>c.ellipse(a,b,rx,ry,0,0,Math.PI*2),fill,stroke,l);}
  function rect(a,b,ww,hh,r,fill,stroke=null,l=.035){path(c=>c.roundRect(a,b,ww,hh,r),fill,stroke,l);}
  function line(pts,color,l=.025){path(c=>{c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p);},null,color,l);}
  function grad(a,b,aa,bb,stops){const t=g.createLinearGradient(a,b,aa,bb);for(const [n,col] of stops)t.addColorStop(n,col);return t;}
  function leaf(a,b,len,wide,angle,col,split=false){
    g.save();g.translate(a,b);g.rotate(angle);
    path(c=>{c.moveTo(0,0);c.bezierCurveTo(-wide*.88,-len*.18,-wide*.95,-len*.65,0,-len);c.bezierCurveTo(wide*.95,-len*.65,wide*.88,-len*.18,0,0);c.closePath();},col,ink,.025);
    line([[0,0],[0,-len*.91]],'#28513a',.018);
    for(let i=1;i<=4;i++){let t=i/5, yy=-len*t, span=wide*.65*Math.sin(Math.PI*t);for(const s of [-1,1]){line([[0,yy],[s*span,yy-len*.13]],'#28513a',.014);if(split&&i<4)line([[s*span*.6,yy],[s*span*1.3,yy+len*.08]],ink,.035);}}
    g.restore();
  }
  function plant(a,b,s,seed=1,pot=true){
    g.save();g.translate(a,b);g.scale(s,s);
    if(pot){oval(.04,.04,.37,.095,'rgba(9,32,25,.25)');path(c=>{c.moveTo(-.29,-.39);c.lineTo(-.21,.03);c.quadraticCurveTo(0,.15,.21,.03);c.lineTo(.29,-.39);c.closePath();},seed%2?'#a76d43':'#64815a',ink,.035);oval(0,-.38,.30,.085,'#354a2d',ink);line([[-.22,-.24],[-.17,-.02]],'#d0a06c',.025);}
    const root=pot?-.4:0;
    for(let i=0;i<7;i++){const a=(i-3)*.30+(rng(seed+i)-.5)*.18, len=.62+rng(seed+10+i)*.55;leaf(0,root,len,.25+rng(seed+i*3)*.12,a,['#38784d','#548c45','#81a74e','#2e7355','#a1bc64'][i%5],i%3===0);}
    g.restore();
  }
  function bench(a,b,s=1){
    g.save();g.translate(a,b);g.scale(s,s);
    oval(.08,.06,1.02,.15,'rgba(17,37,26,.22)');
    rect(-.88,-.56,1.76,.65,.055,'#ad703d','#533d29');rect(-.95,-.76,1.9,.28,.07,'#dca063','#5f432b');
    rect(-.76,-.43,.70,.20,.035,'#c88b50','#79502e');rect(.05,-.43,.70,.20,.035,'#c88b50','#79502e');
    oval(-.4,-.32,.045,.025,'#543d29');oval(.4,-.32,.045,.025,'#543d29');
    rect(-.75,-.16,1.5,.12,.03,'#7b4d31');
    // Flower arranging tools and a little glass vase sit on the back of the counter.
    rect(-.64,-.91,.32,.18,.05,'#7e956d',ink);
    path(c=>{c.moveTo(.4,-.7);c.lineTo(.34,-1.01);c.lineTo(.57,-1.01);c.lineTo(.53,-.7);c.closePath();},'#b6d3ac',ink,.025);
    for(let i=0;i<3;i++){const dx=(i-1)*.10;line([[.46,-.78],[.46+dx,-1.16-i%2*.08]],'#526f3b',.02);oval(.46+dx,-1.17-i%2*.08,.055,.052,i%2?'#e8b18b':'#f1dba0',ink,.013);}
    line([[-.14,-.79],[.10,-.83]],'#5f7258',.035);oval(-.16,-.79,.08,.05,'#b8c5a0',ink,.02);
    g.restore();
  }
  function forest(a,b,ww,hh){
    rect(a,b,ww,hh,.02,grad(a,b,a,b+hh,[[0,'#0b2d28'],[.6,'#164839'],[1,'#315d3c']]));
    for(let i=0;i<25;i++){let xx=a+rng(i+3)*ww, t=.04+rng(i+32)*.12;rect(xx,b,t,hh,.02,i%2?'#103b30':'#1d503e');line([[xx+t*.5,b],[xx+t*.3,b+hh]],'#285b45',.018);}
    for(let i=0;i<42;i++){let xx=a+rng(i+61)*ww, yy=b+rng(i+114)*hh, len=.4+rng(i+6)*1.25;leaf(xx,yy,len,len*.42,(rng(i+84)-.5)*3.6,['#205e48','#27684e','#34724a','#143e34','#3c8052'][i%5],i%3===0);}
    for(let i=0;i<95;i++){let xx=a+rng(i+201)*ww, yy=b+rng(i+350)*hh;line([[xx,yy],[xx-.06,yy+.21+rng(i+9)*.2]],'rgba(175,222,190,.17)',.012);}
  }
  function dome(a,b,ww,hh){
    path(c=>{c.moveTo(a,b+hh);c.bezierCurveTo(a-ww*.045,b+hh*.36,a+ww*.17,b,a+ww*.5,b);c.bezierCurveTo(a+ww*.83,b,a+ww*1.045,b+hh*.36,a+ww,b+hh);c.quadraticCurveTo(a+ww*.5,b+hh*1.16,a,b+hh);c.closePath();},grad(a,b,a+ww,b+hh,[[0,'rgba(151,219,162,.46)'],[.4,'rgba(89,173,118,.13)'],[.75,'rgba(138,211,151,.08)'],[1,'rgba(62,139,107,.35)']]),'#386e55',.055);
    path(c=>{c.moveTo(a+ww*.08,b+hh*.57);c.bezierCurveTo(a+ww*.16,b+hh*.20,a+ww*.31,b+hh*.07,a+ww*.51,b+hh*.08);},null,'rgba(218,249,203,.83)',.065);
    oval(a+ww*.5,b+hh*.10,ww*.22,hh*.075,'rgba(135,204,146,.27)','#8fc49b',.035);
  }
  g.save();g.lineJoin='round';g.lineCap='round';
  if(mode==='front'){
    g.translate(x,y);
    oval(0,.11,1.55,.21,'rgba(13,39,29,.3)');
    // Keep the original entrance footprint and baseline.
    path(c=>{c.moveTo(-1.53,-.26);c.bezierCurveTo(-1.62,-1.53,-.93,-2.38,0,-2.38);c.bezierCurveTo(.93,-2.38,1.62,-1.53,1.53,-.26);c.quadraticCurveTo(0,.18,-1.53,-.26);c.closePath();},grad(-1.4,-2.4,1.5,0,[[0,'#164b3b'],[.5,'#488c50'],[1,'#24644d']]),ink,.06);
    for(let i=0;i<9;i++){const xx=-1.3+i*.32;leaf(xx,-.62,.7+rng(i)*.3,.18,(i-4)*.16,'#417e4c',i%2===0);}
    oval(0,-.23,1.49,.40,'#b87842',ink,.05);
    for(let i=0;i<5;i++){const yy=-.49+i*.12;const half=1.40*Math.sqrt(Math.max(0,1-((yy+.23)/.4)**2));line([[-half,yy],[half,yy]],'#815432',.022);}
    bench(.08,-.44,.73);plant(-1.04,-.38,.63,2);plant(1.02,-.38,.72,3);
    dome(-1.53,-2.38,3.06,2.12);
    for(let i=0;i<15;i++){let xx=(rng(i+44)-.5)*2.4, yy=-1.93+rng(i+55)*1.14; if((xx/1.5)**2+((yy+.63)/1.8)**2<.9)line([[xx,yy],[xx-.035,yy+.11]],'rgba(202,242,194,.42)',.018);}
    path(c=>{c.moveTo(-1.54,-.27);c.quadraticCurveTo(0,.12,1.54,-.27);c.lineTo(1.49,-.05);c.quadraticCurveTo(0,.37,-1.49,-.05);c.closePath();},'#24564a',ink,.05);
    path(c=>{c.moveTo(-1.45,-.22);c.quadraticCurveTo(0,.15,1.45,-.22);},null,'#88ae80',.035);
    // An opening and a little warm threshold identify the enterable building.
    path(c=>{c.moveTo(-.35,-.06);c.lineTo(-.35,-.69);c.quadraticCurveTo(0,-1.00,.35,-.69);c.lineTo(.35,-.06);},null,'#b6d5a2',.044);
    rect(-.36,-.04,.72,.12,.04,'#a9b98a','#4d6850');
  }else if(mode==='room'){
    // Forest panorama beyond the glass; all walkable tiles and planting positions are unchanged.
    forest(-2,-2,w+4,h+4);
    const rim=grad(0,0,0,h,[[0,'#7da486'],[1,'#315d4d']]);
    path(c=>{c.moveTo(.10,2.72);c.bezierCurveTo(.10,.4,2.15,.05,w/2,.05);c.bezierCurveTo(w-2.15,.05,w-.10,.4,w-.10,2.72);c.lineTo(w-.10,6.38);c.quadraticCurveTo(w-.10,h-.04,w-.82,h-.04);c.lineTo(.82,h-.04);c.quadraticCurveTo(.10,h-.04,.10,6.38);c.closePath();},'#234b3b',rim,.14);
    // The curved glass back wall sits above the original collision line at y=2.72.
    g.save();path(c=>{c.moveTo(.23,2.73);c.bezierCurveTo(.23,.65,2.45,.14,w/2,.14);c.bezierCurveTo(w-2.45,.14,w-.23,.65,w-.23,2.73);c.closePath();});g.clip();
    forest(.18,.10,w-.36,2.72);
    rect(.18,.10,w-.36,2.7,0,grad(0,0,w,2.7,[[0,'rgba(151,205,148,.22)'],[.48,'rgba(121,197,138,.08)'],[1,'rgba(148,214,166,.29)']]));
    for(let i=1;i<6;i++){const xx=w*i/6;path(c=>{c.moveTo(xx,2.73);c.quadraticCurveTo(xx+(w/2-xx)*.25,1.0,w/2+(xx-w/2)*.52,.1);},null,'rgba(160,212,170,.38)',.055);}
    oval(w/2,.33,1.77,.26,'rgba(120,177,125,.22)','#82b69a',.055);
    path(c=>{c.moveTo(.54,1.72);c.bezierCurveTo(1.7,.5,3.4,.35,4.15,.32);},null,'rgba(214,242,198,.66)',.075);
    for(let i=0;i<75;i++){const xx=.25+rng(i+601)*(w-.5), yy=.2+rng(i+725)*2.4;line([[xx,yy],[xx-.04,yy+.13]],'rgba(202,241,210,.34)',.015);}
    g.restore();
    // Warm cedar floor, wide central aisle, no decorative objects in the path.
    rect(.14,2.68,w-.28,h-2.79,.20,grad(0,2.7,0,h,[[0,'#d99b58'],[.55,'#c38a4d'],[1,'#a76c3f']]),'#4b6043',.07);
    g.save();path(c=>c.roundRect(.15,2.70,w-.30,h-2.83,.18));g.clip();
    for(let i=0;i<13;i++){const yy=2.72+i*.34; if(i%2===0)rect(.16,yy,w-.32,.33,0,'rgba(249,194,119,.13)');line([[.16,yy],[w-.16,yy]],'rgba(92,54,32,.45)',.022);for(let j=0;j<4;j++){const xx=(j*2.7+(i%2)*1.35+.3)%w;line([[xx,yy],[xx,yy+.33]],'rgba(95,58,33,.38)',.019);}}
    for(let i=0;i<38;i++){const xx=.3+rng(i+90)*(w-.6),yy=2.8+rng(i+95)*(h-2.95);line([[xx,yy],[Math.min(w-.16,xx+.16+rng(i)*.45),yy+.015]],'rgba(99,57,28,.21)',.018);}
    const light=g.createRadialGradient(w/2,3.05,.1,w/2,3.05,3.9);light.addColorStop(0,'rgba(255,218,146,.32)');light.addColorStop(1,'rgba(255,218,146,0)');rect(.16,2.72,w-.32,h-2.83,.16,light);
    g.restore();
    // Side rails stay within the existing blocked strips.
    for(const side of [-1,1]){const xx=side<0?.16:w-.70;rect(xx,2.76,.54,3.52,.11,'#375c42','#234737');for(let i=0;i<4;i++)plant(xx+.27,3.20+i*.94,.49,10+i+(side>0?3:0));}
    // The shelves and plants occupy the blocked back wall only.
    for(const xx of [1.18,w-1.18]){rect(xx-.69,1.67,1.38,.84,.06,'#8a5d39','#4f442c');rect(xx-.77,1.53,1.54,.17,.04,'#c28a4d','#4f442c');plant(xx-.38,1.55,.64,3);plant(xx+.37,1.55,.71,4);rect(xx-.54,2.12,1.08,.11,.02,'#5d4c31');}
    plant(3.28,2.60,1.02,7);plant(w-3.28,2.60,1.02,8);
    // A small pendant lamp echoes the warm indoor glow of the reference.
    for(const xx of [3.82,w-3.82]){line([[xx,.46],[xx,1.12]],'#49684d',.028);const glow=g.createRadialGradient(xx,1.33,.06,xx,1.33,.68);glow.addColorStop(0,'rgba(255,222,131,.48)');glow.addColorStop(1,'rgba(255,222,131,0)');oval(xx,1.33,.68,.68,glow);path(c=>{c.moveTo(xx-.23,1.29);c.quadraticCurveTo(xx, .98,xx+.23,1.29);c.closePath();},'#d0a05a','#614b32',.028);oval(xx,1.31,.20,.045,'#f9df9c');}
    bench(w/2,2.75);
    // Rounded lower frame and open doorway: no glass overlay over the rabbits.
    for(const [a,bb] of [[.19,3.95],[6.55,w-.19]]){rect(a,6.36,bb-a,.55,.15,'#31594a','#254538',.05);line([[a+.08,6.43],[bb-.08,6.43]],'#8daf8c',.045);for(let i=0;i<Math.floor((bb-a)/.55);i++){const xx=a+.25+i*.55;leaf(xx,6.72,.33,.13,(i%2?1:-1)*.6,'#6c995a',true);}}
    rect(w/2-1.27,6.44,2.54,.45,.15,'#bcb18a','#5e7855',.045);for(let i=0;i<4;i++)line([[w/2-.9+i*.6,6.48],[w/2-.9+i*.6,6.82]],'#8d9875',.02);
    path(c=>{c.moveTo(.21,2.67);c.lineTo(.21,6.27);c.moveTo(w-.21,2.67);c.lineTo(w-.21,6.27);},null,'rgba(177,216,173,.62)',.065);
  }else if(mode==='bench'){bench(x,y);}
  g.restore();
}

let backdrop;
export function drawFlowerRoom(g,w,h){
  if(!backdrop||backdrop.w!==w||backdrop.h!==h){
    const canvas=document.createElement('canvas'), scale=120;
    canvas.width=Math.ceil((w+4)*scale);canvas.height=Math.ceil((h+4)*scale);
    const c=canvas.getContext('2d');c.scale(scale,scale);c.translate(2,2);flowerArt(c,'room',0,0,w,h);backdrop={canvas,w,h,scale};
  }
  g.fillStyle='#123c31';g.fillRect(-30,-30,70,70);
  g.drawImage(backdrop.canvas,-2,-2,backdrop.canvas.width/backdrop.scale,backdrop.canvas.height/backdrop.scale);
}
