import * as T from './vendor/three.module.js';
import {worldTargets} from './proximity.mjs?v=bouquet-display-1';
import {cropReady, upgrade} from './homestead.mjs?v=east-road-20261213';
import {PEOPLE, SPRINKLERS, SEED_BED} from './model.mjs?v=bouquet-display-1';

const stops=[
  [11,10,'风铃小径','风把两只兔子的脚步吹成了一首歌。'],
  [3,12,'萝卜邮局','收到一封带泥的信，里面只有一粒种子。'],
  [2,3,'松果林','树洞里藏着一对小小的雨靴。'],
  [19,4,'萤火坡','捧起一颗星星，它从指缝飞走了。'],
  [26,19,'月牙湾','湖面映出两只耳朵，过了一会儿，又多了两只。']
];
const wood=0x965d40,cream=0xffedcb,ink=0x48342e,pink=0xf58189,gold=0xffc55e;
export function install(r,go,notify){
  const canvas=r.canvas, host=canvas.parentElement;
  const bar=document.createElement('div');
  bar.className='woodland';
  bar.innerHTML='<button type="button">手帐</button><button type="button">远景</button><button type="button">夜游</button><button type="button">2D</button><section hidden><strong>森林散步手帐</strong><p></p><button type="button" class="catch">夜游 · 捉萤火虫</button><div></div></section>';
  bar.hidden=true;
  host.append(bar);
  const [book,zoom,night,mode]=bar.querySelectorAll('button'),panel=bar.querySelector('section');
  let enabled=true,wide=false,dusk=false,active=false,key='',found=[],player,goal=-1;
  const firefly=document.createElement('button');
  firefly.type='button';firefly.className='firefly';firefly.hidden=true;
  firefly.setAttribute('aria-label','捉住萤火虫');host.append(firefly);
  let until=0,score=0;
  const moveFly=()=>{
    firefly.style.left=(15+Math.random()*70)+'%';
    firefly.style.top=(41+Math.random()*30)+'%';
  };
  function finish(){
    if(!until)return;
    until=0;firefly.hidden=true;
    let best=score;
    try{best=Math.max(score,Number(localStorage.getItem(key+'-best'))||0);localStorage.setItem(key+'-best',best)}catch{}
    notify('今晚捉到 '+score+' 只萤火虫 · 最高纪录 '+best+' 只');
    refresh();
  }
  panel.querySelector('.catch').onclick=()=>{
    panel.hidden=true;
    if(!dusk)night.click();
    score=0;until=performance.now()+20000;
    moveFly();firefly.hidden=false;notify('20 秒内，点亮会发光的小虫子！');
  };
  firefly.onclick=()=>{
    if(performance.now()>=until)return finish();
    score++;moveFly();canvas.focus({preventScroll:true});
  };
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(found))}catch{}};
  function refresh(){
    book.textContent='手帐 '+found.length+'/5';
    panel.querySelector('p').textContent=found.length===5?'集齐啦！夜游时，湖上会升起许愿灯。':player?'选一处出发，走近星星就能盖章。进度保存在这台设备。':'登录后可以散步集章，解锁湖上许愿灯。';
    panel.querySelector('div').replaceChildren(...stops.map(([x,y,name,note],i)=>{
      const b=document.createElement('button');b.type='button';b.disabled=!player;
      b.textContent=(found.includes(i)?'✓ ':'✧ ')+name+(found.includes(i)?' · '+note:'  →');
      b.onclick=()=>{panel.hidden=true;goal=i;go({x,y});canvas.focus({preventScroll:true})};
      return b;
    }));
  }
  book.onclick=()=>{if(until){finish();return;}panel.hidden=!panel.hidden;refresh()};
  zoom.onclick=()=>{wide=!wide;zoom.textContent=wide?'近景':'远景'};
  night.onclick=()=>{finish();dusk=!dusk;night.textContent=dusk?'白天':'夜游'};
  mode.onclick=()=>{finish();enabled=!enabled;mode.textContent=enabled?'2D':'3D';zoom.hidden=night.hidden=book.hidden=!enabled;panel.hidden=true};
  host.addEventListener('pointerdown',e=>{if(!bar.contains(e.target))panel.hidden=true});
  const gl=new T.WebGLRenderer({antialias:true,alpha:false});
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,130);
  const sun=new T.DirectionalLight(0xffecd1,2),sky=new T.HemisphereLight(0xfffaff,0xe7c499,1.85);
  sun.position.set(-7,13,6);scene.add(sun,sky);
  const map=new T.Texture(r.terrain);map.colorSpace=T.SRGBColorSpace;
  const ground=new T.Mesh(new T.PlaneGeometry(32,22),new T.MeshLambertMaterial({map}));
  ground.rotation.x=-Math.PI/2;ground.position.set(16,0,11);scene.add(ground);
  const batches=[new T.BoxGeometry(),new T.SphereGeometry(.5,12,9),new T.ConeGeometry(.5,1,9),new T.TorusGeometry(.46,.04,6,24)].map((geo,i)=>{
    const mesh=new T.InstancedMesh(geo,i===3?new T.MeshBasicMaterial():new T.MeshLambertMaterial(),1200);
    mesh.frustumCulled=false;scene.add(mesh);return mesh;
  });
  const obj=new T.Object3D(),color=new T.Color();
  function part(i,x,y,z,w,h,d,c,roll=0,yaw=0,pitch=0){
    const m=batches[i],n=m.count++;
    obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(pitch,yaw,roll,'YXZ');obj.updateMatrix();
    m.setMatrixAt(n,obj.matrix);m.setColorAt(n,color.set(c));
  }
  const box=(...a)=>part(0,...a),ball=(...a)=>part(1,...a);
  const ring=(x,z,s,c)=>part(3,x,.17,z,s,s,s,c,0,0,-Math.PI/2);
  function tree(x,z,s,c){
    ball(x,.03,z,s*1.4,.05,s,0x66804b);
    box(x,.56*s,z,.29*s,1.1*s,.3*s,wood);
    for(let j=0;j<3;j++)part(2,x,(1.3+j*.53)*s,z,(1.92-j*.37)*s,1.59*s,(1.92-j*.37)*s,c+j*0x0b0b04);
  }
  function bunny(p,id,t){
    const a=p.heading||0,f=id==='362587048',fur=f?0xfff8eb:0xaaceec;
    const walk=!r.reduced&&Date.now()-p.movedAt<260?Math.sin(t*.018):0;
    const add=(x,y,z,w,h,d,c,roll=0)=>ball(p.x+x*Math.cos(a)+z*Math.sin(a),y+Math.abs(walk)*.08,p.y+z*Math.cos(a)-x*Math.sin(a),w,h,d,c,roll,a);
    ball(p.x,.025,p.y,.92,.035,.65,0x738247);
    add(0,.46,0,.72,.76,.64,f?0xf2968f:0x5484ae);
    add(0,1,0,1.06,.91,.89,fur);
    for(const k of [-1,1]){
      add(k*.22,.16,k*walk*.19,.32,.26,.43,fur);
      add(k*.34,.5,-k*walk*.13,.23,.39,.26,fur,k*.42);
      add(k*.22,1.59,0,.29,.83,.27,fur,-k*.15);
      add(k*.22,1.6,.093,.16,.62,.108,0xf9b6b4,-k*.15);
      add(k*.2,1.03,.415,.082,.117,.07,ink);
      add(k*.3,.91,.364,.14,.067,.055,pink);
      if(f)add(-.29+k*.12,1.39,.29,.29,.24,.16,0xe95769,k*.3);
      else part(3,p.x+k*.21*Math.cos(a)+.45*Math.sin(a),1.045+Math.abs(walk)*.08,p.y+.45*Math.cos(a)-k*.21*Math.sin(a),.38,.35,.4,ink,0,a);
    }
    if(!f)add(0,1.06,.46,.13,.04,.04,ink);
    add(0,.94,.45,.087,.06,.05,ink);add(0,.45,-.33,.32,.32,.32,cream);
  }
  function cabin(x,z,s,roof,cut){
    const block=(a,b,c,w,h,d,col,rot)=>box(x+a*s,b*s,z+c*s,w*s,h*s,d*s,col,rot);
    block(0,.1,0,4.95,.2,4,wood);
    if(cut){block(0,.24,1.94,4.7,.28,.21,wood);return;}
    block(0,1.15,0,4.7,2.15,3.75,cream);
    for(const k of [-1,1]){
      block(k*1.25,2.78,0,3.05,.29,4.37,roof,-k*.47);
      for(let row=0;row<5;row++){
        block(k*(.24+row*.52),3.38-row*.265,0,.072,.09,4.4,roof+0x120b09,-k*.47);
      }
      block(k*1.44,1.25,1.9,1.05,1.05,.12,wood);
      for(let row=0;row<5;row++){
        block(k*(.24+row*.52),3.38-row*.265,0,.072,.09,4.4,roof+0x120b09,-k*.47);
      }
      block(k*1.44,1.25,1.98,.84,.84,.07,gold);
      block(k*1.44,1.25,2,.08,.89,.09,wood);
      block(k*1.44,1.25,2,.89,.08,.09,wood);
      for(let j=0;j<4;j++)ball(x+(k*1.44+j*.26-.4)*s,.68*s,z+2.12*s,.4*s,.36*s,.43*s,j%2?pink:0x6ba45c);
    }
    for(let j=0;j<8;j++)block(0,2.24+j*.15,0,4.65-j*.55,.16,3.78,0xe6ad73);
    block(0,3.52,0,.22,.2,4.48,wood);
    block(-1.51,3.96,-1,.66,.17,.78,wood);
    for(let i=0;i<3;i++)ball(x+(-1.51+i*.18)*s,(4.27+i*.36)*s,z-s,.32*s,.29*s,.32*s,0xfff0dc);
    block(0,.95,1.93,1.06,1.81,.17,wood);block(-1.51,3.2,-1,.5,1.32,.62,0xb36d53);
    ball(x+.3*s,.9*s,z+2.04*s,.15*s,.15*s,.15*s,gold);
  }
  let hits=[],sx,sy,scale,depth;
  const X=x=>sx+x*scale,Y=z=>sy+z*depth;
  const original=Object.fromEntries(['draw','anchor','point','targetAt'].map(k=>[k,r[k].bind(r)]));
  r.point=(x,y)=>{
    if(!active)return original.point(x,y);
    const b=canvas.getBoundingClientRect();
    return {x:(x-b.left-sx)/scale,y:(y-b.top-sy)/depth};
  };
  r.targetAt=p=>active?hits.find(h=>Math.abs(p.x-h.x)<h.w&&p.y>=h.top&&p.y<=h.bottom)?.target:original.targetAt(p);
  r.anchor=(world,id,actor)=>{
    if(!active)return original.anchor(world,id,actor);
    const p=world.players[id];return p?.zone==='outside'?{x:X(p.x),y:Y(p.y)-scale*1.86}:null;
  };
  function render(world,actor,selected,time,dest,now){
    const {w,h}=r.size(),g=r.g;
    if(!w||!h)return;
    if(!map.version)map.needsUpdate=true;
    const t=r.reduced?0:time, a=wide?.98:.77, sin=Math.sin(a),cos=Math.cos(a);
    scale=wide?Math.min(w/33,h/20):Math.max(w/29,Math.min(w/10,h/10),h/19);
    depth=scale*sin;
    if(player)r.camera={x:player.x,y:player.y};
    function center(v,size,span){return span>=size?size/2:Math.max(span/2,Math.min(size-span/2,v))}
    const cx=center(r.camera.x,32,w/scale),cz=center(r.camera.y,22,h/depth);
    sx=w/2-cx*scale;sy=h/2-cz*depth;
    r.transform={x:sx,y:sy,scale};r.floatRect=r.interactionRect=null;
    camera.left=-w/(2*scale);camera.right=-camera.left;camera.top=h/(2*scale);camera.bottom=-camera.top;
    camera.position.set(cx,55*sin,cz+55*cos);camera.lookAt(cx,0,cz);camera.updateProjectionMatrix();
    if(gl.domElement.width!==Math.round(w)||gl.domElement.height!==Math.round(h))gl.setSize(Math.round(w),Math.round(h),false);
    gl.setClearColor(dusk?0x283952:0x799e80);
    sky.color.set(dusk?0x9eb1ff:0xfffaff);sun.intensity=dusk?.38:1.86;
    sky.intensity=dusk?1.15:1.77;
    for(const m of batches)m.count=0;
    box(16,-.64,11,32,1.2,22,0x8b6848);
    for(let i=0;i<29;i++)tree(i*1.17,-.22,.8+i%4*.15,i%2?0x386950:0x52804c);
    for(let i=0;i<16;i++)for(const x of [-.32,32.3])tree(x,i*1.39,.74+i%4*.11,0x497758);
    for(let i=0;i<18;i++){
      const z=8+i%6*1.29;
      ball(23+i*3.73%6,.034,z,.4+.24*Math.sin(t*.002+i),.028,.067,0xace9dd);
      if(dusk&&found.length===5&&i%2){
        const y=.55+(i*.72+t*.00036)%5;
        box(23+i%6,y,z,.32,.46,.32,gold);
        part(3,23+i%6,y,z,.36,.46,.32,0xffce72);
      }
    }
    if(upgrade(world,'greenhouse'))box(SEED_BED.x,.38,SEED_BED.y-.31,2,.76,.91,0x8bc6ac);
    if(upgrade(world,'irrigation'))for(const p of SPRINKLERS)box(p.x,.31,p.y,.31,.62,.31,0x6694aa);
    hits=[];const labels=[];
    for(const target of worldTargets(world,actor)){
      const {x,y:z,kind:k,title}=target;
      let width=.56,back=.6,front=.4,height=1;
      if(k==='plot'){
        width=back=front=.49;height=.5;
        box(x,.089,z,.94,.18,.9,target.wateredAt?0x72432b:0xae6941);
        if(target.crop){
          const ready=cropReady(target,now),s=ready?1:.57;
          ball(x,.19+s*.15,z,s*.55,s*.53,s*.53,({carrot:0xff822c,strawberry:0xe95352,corn:gold})[target.crop]||cream);
          for(const j of [-1,0,1])ball(x+j*s*.15,.23+.45*s,z,.17*s,.43*s,.24*s,0x76b642,-j*.82);
          if(ready)ring(x,z,.95,gold);
        }
      }else if(k==='node'){
        if(world.nodes[target.node]>now)ball(x,.11,z,.62,.22,.56,wood);
        else if(target.node.startsWith('wood')){tree(x,z,.86,0x509054);width=.7;back=1.94}
        else for(let i=0;i<3;i++)ball(x+i*.32-.3,.27,z,.65,.91-i*.21,.71,0x919899);
      }else if(k==='house'||k==='space-entry'&&target.space==='flower-house'){
        const s=k==='house'?1:.59;
        const cut=player&&Math.abs(player.x-x)<2.8*s&&player.y<z-3.7*s&&player.y>z-7*s;
        cabin(x,z-2.65*s,s,k==='house'?0xb95d48:0xcb8187,cut);
        width=2.48*s;back=cut?4.5*s:6.3*s;height=1.23;
      }else if(k==='site'){
        width=2.5;back=4.7;
        for(const j of [-1,1])for(const d of [.7,4.5])box(x+j*2.42,.35,z-d,.13,.7,.13,wood);
      }else if(k==='space-entry'){
        for(const j of [-1,1]){tree(x+j,z-.64,.84,0x78983c);ball(x+j,.99,z-.11,.31,.31,.3,pink)}
        box(x,1.85,z-.61,2.5,.24,.27,wood);width=1.36;back=2.37;
      }else if(k==='shop'||k==='bench'||k==='workbench'){
        width=1.17;back=1.14;
        for(const j of [-1,1])box(x+j*.85,.41,z,.21,.82,.54,wood);
        box(x,.72,z,2.22,.16,.91,0xda9553);
        if(k==='shop'){
          for(const j of [-1,1])box(x+j*.9,1.43,z-.29,.11,1.53,.12,wood);
          for(let j=-3;j<=3;j++){
            box(x+j*.34,2,z,.34,.2,1.41,j%2?cream:0xeb795e,0,0,.24);
            ball(x+j*.25,.99,z,.34,.34,.33,j%2?gold:0xaac34b);
          }
          back=2.46;height=.56;
        }else if(k==='bench')box(x,1.09,z-.4,2.26,.59,.11,wood);
        else {height=1.5;box(x,.95,z,.82,.31,.55,0x788287);box(x+.6,1,z,.4,.41,.47,gold)}
      }else if(k==='fish'){width=1;ring(x,z,1.2,0xb9f7ff)}
      if(!['node','plot'].includes(k))labels.push([title,X(x),Y(z)-scale*height,target]);
      hits.push({target,x,w:width,top:z-back,bottom:z+front});
      if(r.interactionTarget?.kind===k&&Math.hypot(r.interactionTarget.x-x,r.interactionTarget.y-z)<.3){
        ring(x,z,width*2.14,0xfff6aa);
        r.interactionRect={x:X(x)-scale*width,y:Y(z)-scale*height,width:scale*width*2,height:scale*(height+.5)};
      }
    }
    hits.sort((l,b)=>b.bottom-l.bottom);
    if(dest)ring(dest.x,dest.y,.58,0xffffff);
    r.playerRects=[];
    for(const [id,p] of Object.entries(world.players))if(p.zone==='outside'&&!p.spectator){
      bunny(p,id,t);r.playerRects.push({x:X(p.x)-scale*.55,y:Y(p.y)-scale*1.6,width:scale*1.1,height:scale*2});
      labels.push([PEOPLE[id]||'旅人',X(p.x),Y(p.y)-scale*1.73,null]);
    }
    for(const m of batches){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
    gl.render(scene,camera);g.drawImage(gl.domElement,0,0,w,h);
    g.save();
    if(dusk){
      g.globalCompositeOperation='lighter';
      for(const {target,x} of hits){
        if(!['house','space-entry','shop'].includes(target.kind))continue;
        const y=Y(target.y)-scale*.86;
        const halo=g.createRadialGradient(X(x),y,0,X(x),y,scale*2.2);
        halo.addColorStop(0,'#ffac4666');halo.addColorStop(1,'#fda33700');
        g.fillStyle=halo;g.fillRect(X(x)-scale*2.2,y-scale*2.2,scale*4.4,scale*4.4);
      }
      g.globalCompositeOperation='source-over';
    }
    g.textAlign='center';g.textBaseline='middle';g.font='bold 12px system-ui';
    for(const [name,x,y,target] of labels){
      if(target&&((w<600&&wide)||x<28||x>w-28))continue;
      const len=g.measureText(name).width+17;
      if(target&&(x<len/2||w-x<len/2))continue;
      g.fillStyle=target?'#fff8e6ed':'#385345ed';g.beginPath();g.roundRect(x-len/2,y-11,len,22,11);g.fill();
      g.fillStyle=target?'#554734':'white';g.fillText(name,x,y);
      if(target)hits.unshift({target,x:target.x,w:len/2/scale,top:(y-sy-12)/depth,bottom:(y-sy+12)/depth});
    }
    stops.forEach(([x,z,name,note],i)=>{
      if(found.includes(i))return;
      if(player&&Math.hypot(player.x-x,player.y-z)<1){
        found.push(i);save();refresh();notify(found.length===5?'五枚章集齐啦！切换夜游，去湖边看许愿灯吧。':name+' · '+note);return;
      }
      const y=Y(z)+Math.sin(t*.003+i)*3;
      g.fillStyle='#774f2f';g.beginPath();g.arc(X(x),y,i===goal?15:11,0,7);g.fill();
      g.fillStyle='#ffdf83';g.font='18px system-ui';g.fillText('★',X(x),y);
    });
    if(dusk)for(let i=0;i<48;i++){
      g.fillStyle='rgba(255,239,139,'+(.57+.4*Math.sin(i+t*.003))+')';
      g.beginPath();g.arc(X(i*7.13%32)+8*Math.cos(i+t*.001),Y(i*3.83%22)+6*Math.sin(i+t*.001),2,0,7);g.fill();
    }
    g.restore();
  }
  let broken=false;
  r.draw=(...args)=>{
    const [world,actor]=args;
    player=world.players[actor];
    bar.hidden=broken||!!(player&&(player.zone!=='outside'||player.fishing?.until>args[5]))||!r.terrain.naturalWidth;
    active=enabled&&!bar.hidden;
    if(until){
      const seconds=Math.ceil((until-performance.now())/1000);
      if(!active||seconds<=0||bar.inert)finish();
      else {
        const status=score+' 只 · '+seconds+'s ×';
        if(book.textContent!==status)book.textContent=status;
      }
    }
    if(active){
      const next='woodland-stamps-v1-'+actor;
      if(key!==next){
        key=next;found=[];goal=-1;
        try{found=stops.map((_,i)=>i).filter(i=>JSON.parse(localStorage.getItem(key)||'[]').includes(i))}catch{}
        refresh();
      }
      try{return render(...args)}catch(e){console.error(e);active=false;broken=bar.hidden=true;notify('3D 暂不可用，已切回平面地图。')}
    }
    original.draw(...args);
  };
  gl.domElement.addEventListener('webglcontextlost',()=>{broken=bar.hidden=true});
  return ()=>{finish();active=false;bar.hidden=true;panel.hidden=true};
}
