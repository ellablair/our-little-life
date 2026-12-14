import { targetKey } from './interaction-target.mjs?v=rain-garden-1';
import { worldTargets } from './proximity.mjs?v=rain-garden-1';
import { InteractionOutline, lakeSilhouette } from './interaction-outline.mjs?v=outline-20261213';
// Homestead progression presentation; earlier forest art versions stay intact.
import { WalkMotion } from './walk-motion.mjs?v=village-spaces-1';
import { drawFish } from './fish-art.mjs';
import { GatherEffects } from './gather-effects.mjs?v=east-road-20261213';
import { FishingMotion } from './fishing-motion.mjs?v=arms-20261213';
import { CROPS, FISH, SITES, NODES, SHOP, BENCH, SEED_BED, SPRINKLERS, FURNITURE, roomSize, footprint } from './model.mjs?v=rain-garden-1';
import {WORKBENCH,upgrade,projectProgress,cropDuration} from './homestead.mjs?v=rain-garden-1';
import {FarmEffects} from './farm-effects.mjs';
import { COTTAGE, KITCHEN_BAY, furnitureBounds, compareDepth, occluders, playerBounds } from './scene-depth.mjs?v=bouquet-display-1';
import { furnitureView } from './furniture-views.mjs?v=rain-garden-1';
import { aquariumSurface } from './aquarium.mjs?v=turn-20261213';
import { HammerMotion, drawHammer, drawHammerImpact, squashPose, hammerPose } from './hammer-motion.mjs?v=east-road-20261213';
import { drawActionArms, posePoint, hammerPatches } from './action-arms.mjs?v=hammer-transition-20261213';
import { CROP_COLUMNS, CROP_CELL, CROP_BASELINE, cropStage } from './crops-v1/frames.mjs?v=east-road-20261213';
import { SPACE_IDS, FLOWER_CROPS, FLOWER_BEDS, FLOWER_BED_SIZE, villageSpace, spaceEntrance, spacePickingTime } from './village-spaces.mjs?v=rain-garden-1';
import { SPACE_ITEM_REGIONS } from './spaces-v1/items.mjs?v=rain-garden-1';
import { flowerRoomView, drawFlowerRoom, drawDeskMask } from './flower-terrarium.mjs?v=rain-garden-1';
// Each box keeps a stable planting pattern while its flowers grow.
// Offsets and mature height are local to the planter, never to the hit area.
const plantingPatterns = [
  [[-.39, .01, .73], [ .01,-.11, .84], [.39, .02, .67]],
  [[-.39,-.06, .80], [-.01, .02, .70], [.37,-.05, .76]],
  [[-.37,-.02, .67], [-.02, .01, .76], [.39,-.09, .83]],
  [[-.40, .01, .70], [ .03,-.08, .83], [.38, .01, .78]],
];

export function gamePalette() {
  const style = getComputedStyle(document.documentElement), colors = {};
  for (const key of ['grass','grass-deep','grass-light','path','soil','soil-dark','water','water-light','water-deep','wood','wood-dark','leaf','leaf-light','flower','petal','roof','wall','blue','stone','shadow','orange','tomato','night','aurora','sky','curtain','window-frame','wood-light','clay','sunlight','clear','glasses','ella-white']) colors[key] = style.getPropertyValue('--rv-' + key).trim();
  colors.ink = style.getPropertyValue('--color-ink').trim(); colors.paper = style.getPropertyValue('--color-sheet').trim(); colors.accent = style.getPropertyValue('--color-accent').trim(); colors.butter = style.getPropertyValue('--color-butter').trim(); colors.font = style.getPropertyValue('--font-body').trim();
  return colors;
}
let interactionArtRevision=0;
const image = path => { const img = new Image();img.addEventListener('load',()=>interactionArtRevision++); img.src = new URL(path, import.meta.url); return img; };
export class WorldRenderer {
  constructor(canvas) {
    this.hammerMotion = new HammerMotion();
    this.hammerPatches = new Map();
    this.actionBodies = image('./action-arms-v1/bodies.webp');
    this.farmEffects=new FarmEffects();this.furnitureArt=null;this.windowView=null;this.outlineMask=null;this.outlineCanvas=null;
    this.fishingMotion = new FishingMotion(); this.bench = image('./forest-v1/bench-vintage.webp');
    this.workbenchArt = image('./forest-v1/workbench-v1.webp');
    this.projectArt = {};
    this.cropArt = image('./crops-v1/plants.webp');
    this.walkMotion = new WalkMotion(); this.gatherEffects = new GatherEffects(); this.resources = image('./forest-v1/resources-v1.png'); this.canvas = canvas; this.g = canvas.getContext('2d'); this.p = gamePalette(); this.sprite = image('./forest-v1/spirits.png'); this.ellaSprite = image('./forest-v2/ella-white.png'); this.ellaRows = [[34,396],[408,765],[770,1130],[1149,1518]]; this.heads = {'362587048':image('../ella-bunny-bow.webp'),'125933835':image('../blair-bunny-glasses-v2.webp')}; this.scenery = null; this.terrain = image('./forest-v1/terrain.jpg'); this.cottage = image('./forest-v1/cottage.png'); this.garden = image('./forest-v1/garden.png'); this.camera = { x: 16, y: 11 }; this.transform = { scale: 30, x: 0, y: 0 }; this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  size() {
    const { width, height } = this.canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    if (this.canvas.width !== Math.round(width * dpr) || this.canvas.height !== Math.round(height * dpr)) { this.canvas.width = Math.round(width * dpr); this.canvas.height = Math.round(height * dpr); }
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0); return { w: width, h: height };
  }
  point(clientX, clientY) { const box = this.canvas.getBoundingClientRect(), t = this.transform; return { x: (clientX - box.left - t.x) / t.scale, y: (clientY - box.top - t.y) / t.scale }; }
  anchor(world,id,actor){
    const player=world.players[id],zone=world.players[actor]?.zone||'outside';if(!player||player.zone!==zone)return null;
    if(zone==='lakeside'){const t=this.seatTransform;if(!t)return null;return{x:t.x+(player.seat===0?350:525)/1536*t.width*t.scale,y:t.y+(735/1024*t.height-1.5*175/1536*t.width)*t.scale};}
    const t=this.transform;return{x:t.x+player.x*t.scale,y:t.y+(player.y-1.5)*t.scale};
  }
  ellipse(x,y,rx,ry,color) { const g=this.g; g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill(); }
  rect(x,y,w,h,r,color,stroke) { const g=this.g;g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=color;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=.045;g.stroke();} }
  label(text,x,y,size=.34,color=this.p.ink) { const g=this.g;g.font=`${size}px ${this.p.font}`;g.textAlign='center';g.fillStyle=color;g.fillText(text,x,y); }
  tree(x,y,size=1) { const p=this.p;this.ellipse(x,y+.2,.7*size,.25*size,p.shadow);this.rect(x-.13,y-.7,.26,1,.08,p.wood);this.ellipse(x,y-1,.7*size,.85*size,p.leaf);this.ellipse(x-.35,y-1.25,.5*size,.58*size,p['leaf-light']);this.ellipse(x+.3,y-1.2,.45*size,.55*size,p['grass-deep']); }
  resource(node,depleted) {
    const {x,y}=node,g=this.g,p=this.p,img=this.resources;
    this.ellipse(x,y+.04,.65,.17,p.shadow);
    if(img.complete&&img.naturalWidth){
      const sw=img.naturalWidth/2,sh=img.naturalHeight/2;
      g.save();g.globalAlpha=depleted?.7:1;
      g.drawImage(img,node.kind==='wood'?0:sw,depleted?sh:0,sw,sh,x-1,y-1.6,2,2);g.restore();
    }else if(!depleted){
      // Existing code-native fallback while the illustrated sheet loads.
      if(node.kind==='wood'){this.rect(x-.45,y-.16,.9,.4,.12,p.wood,p['wood-dark']);this.ellipse(x-.3,y+.04,.11,.16,p.path);}
      else {this.ellipse(x,y,.42,.28,p.stone);this.ellipse(x-.2,y-.1,.23,.24,p.path);}
    }
  }
  collectionFeedback(time) {
    const g=this.g,p=this.p;
    for(const effect of this.gatherEffects.sample(time,this.reduced)){
      g.save();g.translate(effect.x,effect.y);g.globalAlpha=effect.alpha;
      for(const chip of effect.chips){
        g.save();g.globalAlpha*=chip.alpha;g.translate(chip.x,chip.y);g.rotate(chip.rotation);
        this.rect(-.06,-.035,.12,.07,.02,effect.kind==='wood'?p['wood-light']:p.stone,p['wood-dark']);g.restore();
      }
      this.rect(.45,-.9-effect.lift,1.56,.5,.12,p.paper);
      this.label((effect.kind==='wood'?'木头':'石头')+' +'+effect.amount,1.23,-.55-effect.lift,.3,p['wood-dark']);g.restore();
    }
  }
  bunny(player,id,size=1,back=false,time=performance.now(),pose=this.walkMotion.sample(id,player,time,this.reduced),shadow=true,action=null) {
    const g=this.g,p=this.p,x=player.x,y=player.y;if(shadow)this.ellipse(x,y+.13,.29*size,.11*size,p.shadow);
    g.save();g.translate(x+pose.x*size,y+.23*size+pose.y*size);g.rotate(pose.rotation);g.scale(pose.scaleX,pose.scaleY);g.translate(-x,-y-.23*size);
    let row=0;if(back)row=3;else if(Math.cos(player.heading)<-.55)row=3;else if(Math.sin(player.heading)<-.55)row=1;else if(Math.sin(player.heading)>.55)row=2;
    const ella=id==='362587048',sprite=ella?this.ellaSprite:this.sprite;
    const hammering=action?.kind==='hammer',fishing=action?.kind==='fishing';
    const rigged=hammering||fishing&&this.actionBodies.complete&&this.actionBodies.naturalWidth;
    if(sprite.complete&&sprite.naturalWidth){
      const w=sprite.naturalWidth/2,cellHeight=sprite.naturalHeight/4,[sourceY,endY]=ella?this.ellaRows[row]:[row*cellHeight,(row+1)*cellHeight],h=endY-sourceY;
      // Ella's sheet has a wider body and less padding below the feet. Match torso widths without squashing her ears.
      const drawWidth=ella?1.63*size:1.54*size*w/h,drawHeight=drawWidth*h/w;
      const baseline=y+(ella ? .20 : .26)*size;
      const left=x-drawWidth/2,top=baseline-drawHeight,sourceX=ella?0:w;
      if(fishing&&rigged)g.drawImage(this.actionBodies,ella?0:384,row*384,384,384,left,top,drawWidth,drawHeight);
      else g.drawImage(sprite,sourceX,sourceY,w,h,left,top,drawWidth,drawHeight);
      if(hammering&&action.armBlend>0){
        const key=id+':'+row,scale=drawWidth/w;
        if(!this.hammerPatches.has(key))this.hammerPatches.set(key,hammerPatches(sprite,ella,row));
        g.save();g.globalAlpha*=action.armBlend;
        for(const patch of this.hammerPatches.get(key))g.drawImage(patch.canvas,
          left+(patch.x-sourceX)*scale,top+(patch.y-sourceY)*scale,patch.canvas.width*scale,patch.canvas.height*scale);
        g.restore();
      }
    }
    else if(ella){this.ellipse(x,y-.25,.28*size,.38*size,p['ella-white']);for(const side of [-1,1]){this.ellipse(x+side*.13*size,y-.8,.065*size,.24*size,p['ella-white']);this.ellipse(x+side*.09*size,y-.4,.022*size,.025*size,p.ink);}}
    else {this.ellipse(x,y-.2,.25*size,.33*size,p.wall);const head=this.heads[id];if(head?.complete&&head.naturalWidth)g.drawImage(head,x-.37*size,y-1.1*size,.74*size,.82*size);this.rect(x-.16*size,y-.36*size,.32*size,.12*size,.04,p.blue);}
    if(fishing||hammering&&action.armBlend>0){
      if(rigged)drawActionArms(g,player,id,action);
      if(action.kind==='fishing')this.fishingRod(action);
      else drawHammer(g,player,action.heading,action.age,this.reduced,action);
      if(rigged)drawActionArms(g,player,id,action,{pawsOnly:true});
    }
    g.restore();
  }
  furniture(item) {
    const {cell,reverse,standalone}=furnitureView(item),img=standalone?this.spaceArt(standalone):reverse?this.furnitureReverse:this.furnitureArt;
    if(!cell||!img?.complete||!img.naturalWidth){this.legacyFurniture(item);return;}
    const b=furnitureBounds(item,cell);
    this.g.drawImage(img,cell.x,cell.y,cell.w,cell.h,b.x,b.y,b.width,b.height);
  }
  furnitureAt(world, point) {
    const pieces = [...world.house.furniture].sort((a,b) => {
      if ((a.item==='rug') !== (b.item==='rug')) return a.item==='rug' ? 1 : -1;
      return b.y+footprint(b).h-a.y-footprint(a).h || b.id.localeCompare(a.id);
    });
    for (const item of pieces) {
      const {cell,reverse,standalone}=furnitureView(item),b=furnitureBounds(item,cell);
      if(point.x<b.x||point.y<b.y||point.x>b.x+b.width||point.y>b.y+b.height)continue;
      const art=standalone?this.spaceArt(standalone):reverse?this.furnitureReverse:this.furnitureArt;
      if(!art?.complete||!art.naturalWidth)return item;
      this.hitCanvas ||= document.createElement('canvas');
      this.hitCanvas.width=this.hitCanvas.height=1;
      const ctx=this.hitCanvas.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(art,cell.x+(point.x-b.x)/b.width*cell.w,cell.y+(point.y-b.y)/b.height*cell.h,1,1,0,0,1,1);
      if(ctx.getImageData(0,0,1,1).data[3]>32)return item;
    }
    return null;
  }
  placementMark(room, draft) {
    const g=this.g,f=footprint(draft),colour=draft.valid?'#527b64':'#a25141';
    g.save();
    g.strokeStyle='#fff7e850';g.lineWidth=.018;
    for(let x=0;x<=room.w;x++){g.beginPath();g.moveTo(x,0);g.lineTo(x,room.h);g.stroke();}
    for(let y=0;y<=room.h;y++){g.beginPath();g.moveTo(0,y);g.lineTo(room.w,y);g.stroke();}
    g.fillStyle=draft.valid?'#9dceaa52':'#d9846c70';
    g.fillRect(draft.x,draft.y,f.w,f.h);
    g.strokeStyle=colour;g.lineWidth=.065;g.setLineDash(draft.valid?[]:[.15,.08]);
    g.strokeRect(draft.x+.03,draft.y+.03,f.w-.06,f.h-.06);g.setLineDash([]);
    g.translate(draft.x+f.w/2,draft.y+f.h/2);
    g.rotate(-(draft.rotation||0)*Math.PI/2);
    g.fillStyle=colour;g.beginPath();g.moveTo(0,.29);g.lineTo(-.14,.06);g.lineTo(.14,.06);g.closePath();g.fill();
    g.restore();
  }
  placementOutline(draft){
    const g=this.g,f=footprint(draft),x=draft.x,y=draft.y,w=f.w,h=f.h;
    g.save();g.strokeStyle=draft.valid?'#315f47':'#9d3c2c';g.lineWidth=.075;g.lineCap='round';
    for(const [sx,sy] of [[0,0],[1,0],[1,1],[0,1]]){
      const px=x+sx*w,py=y+sy*h,dx=sx?-.25:.25,dy=sy?-.25:.25;
      g.beginPath();g.moveTo(px,py+dy);g.lineTo(px,py);g.lineTo(px+dx,py);g.stroke();
    }
    const tx=x+w+.16,ty=y+h-.2;
    this.ellipse(tx,ty,.15,.15,draft.valid?'#315f47':'#9d3c2c');
    g.strokeStyle='#fffaf0';g.lineWidth=.035;g.beginPath();
    if(draft.valid){g.moveTo(tx-.07,ty);g.lineTo(tx-.012,ty+.055);g.lineTo(tx+.08,ty-.055);}
    else{g.moveTo(tx-.055,ty-.055);g.lineTo(tx+.055,ty+.055);g.moveTo(tx+.055,ty-.055);g.lineTo(tx-.055,ty+.055);}
    g.stroke();g.restore();
  }
  legacyFurniture(item) {
    const p=this.p,g=this.g,f=footprint(item),{x,y}=item, kind=item.item;
    if(kind==='rug'){this.rect(x+.07,y+.08,f.w-.14,f.h-.16,.16,p.flower,p.wall);this.ellipse(x+f.w/2,y+f.h/2,.22,.19,p.wall);return;}
    this.ellipse(x+f.w/2,y+f.h-.02,f.w*.48,.13,p.shadow);
    if(kind==='bed'){this.rect(x+.06,y+.05,f.w-.12,f.h-.1,.12,p.wood);this.rect(x+.13,y+.16,f.w-.26,f.h-.32,.13,p.roof);this.rect(x+.2,y+.2,f.w-.4,.42,.08,p.paper);}
    else if(kind==='plant'){this.rect(x+.25,y+.52,.5,.38,.1,p.soil);for(let i=0;i<5;i++)this.ellipse(x+.5+Math.sin(i*2)*.2,y+.43+Math.cos(i*2)*.17,.16,.26,p[i%2?'leaf-light':'leaf']);}
    else if(kind==='lamp'){this.rect(x+.46,y+.15,.08,.65,.03,p.wood);this.ellipse(x+.5,y+.84,.3,.1,p.wood);this.rect(x+.12,y+.12,.76,.37,.12,p.butter,p.wood);}
    else if(kind==='shelf'){this.rect(x+.05,y+.08,f.w-.1,f.h-.16,.06,p.wood);for(let i=0;i<6;i++)this.rect(x+.15+i*.28,y+.25,.19,.4,.02,[p.roof,p.blue,p['leaf-light']][i%3]);}
    else if(kind==='sofa'){this.rect(x+.05,y+.1,f.w-.1,f.h-.2,.2,p.blue,p['wood-dark']);this.rect(x+.15,y+.25,f.w-.3,f.h-.45,.12,p['water-light']);}
    else {this.rect(x+.07,y+.07,f.w-.14,f.h-.14,.12,p.wood,p['wood-dark']);this.rect(x+.14,y+.13,f.w-.28,f.h-.27,.08,kind==='chair'?p.butter:p.wall);}
  }
  house(world) {
    if(this.cottage.complete&&this.cottage.naturalWidth){const s=SITES[world.house.site];this.g.drawImage(this.cottage,s.x-.5,s.y-1.25,6,5.7);return;}
    const p=this.p,g=this.g,s=SITES[world.house.site];this.rect(s.x-.18,s.y-.1,5.36,4.45,.2,p.shadow);this.rect(s.x,s.y,5,4,.13,p.wall,p.wood);
    g.beginPath();g.moveTo(s.x-.35,s.y+1);g.lineTo(s.x+2.5,s.y-1.1);g.lineTo(s.x+5.35,s.y+1);g.closePath();g.fillStyle=p.roof;g.fill();g.strokeStyle=p['wood-dark'];g.lineWidth=.06;g.stroke();
    for(let i=0;i<2;i++){this.rect(s.x+.65+i*2.9,s.y+1.55,.8,.9,.1,p.blue,p.wood);g.beginPath();g.moveTo(s.x+1.05+i*2.9,s.y+1.6);g.lineTo(s.x+1.05+i*2.9,s.y+2.4);g.strokeStyle=p.wall;g.stroke();}
    this.rect(s.x+2.05,s.y+2.5,.9,1.5,.35,p.wood,p['wood-dark']);this.ellipse(s.x+2.7,s.y+3.3,.06,.06,p.butter);
  }
  room2D(room,fish,time,kitchen) {
    const g=this.g,c=COTTAGE,w=room.w,h=room.h;
    this.furnitureArt ||= image('./cottage-v4/furniture-atlas.webp');
    this.furnitureReverse ||= image('./cottage-v4/furniture-reverse.webp');
    this.windowView ||= image('./forest-v1/lakeside.jpg');
    g.fillStyle=c.trim;g.fillRect(-20,-20,60,60);
    this.rect(-.35,-2.15,w+.7,h+2.7,.28,'#344d3b');
    this.rect(-.2,-1.95,w+.4,h+2.12,.18,c.darkOak);
    this.rect(0,0,w,h,.07,c.floor);
    for(let y=0;y<h;y+=.5){
      for(let x=-(y%1?1:0);x<w;x+=2){
        g.save();g.beginPath();g.rect(0,0,w,h);g.clip();
        this.rect(x+.01,y+.01,1.98,.48,.015,(Math.floor(x+y*6)%3===0)?'#cfb082':'#caab7d');
        g.strokeStyle='#b29161';g.lineWidth=.013;
        g.beginPath();g.moveTo(x+.16,y+.2);g.bezierCurveTo(x+.6,y+.14,x+1.2,y+.23,x+1.8,y+.17);g.stroke();g.restore();
      }
    }
    this.rect(0,-1.8,w,1.8,.04,c.plaster);
    this.rect(0,-.45,w,.45,0,c.trim);
    for(let x=.12;x<w;x+=.7)this.rect(x,-.43,.035,.4,0,'#688167');
    this.rect(0,-.49,w,.08,.02,c.oak);this.rect(0,-.055,w,.09,.01,c.darkOak);
    for(const x of [2,w-2]){
      const wx=x-1,wy=-1.62;
      this.rect(wx-.09,wy-.08,2.18,1.48,.38,c.oak);
      g.save();g.beginPath();g.roundRect(wx,wy,2,1.3,.32);g.clip();
      if(this.windowView.complete&&this.windowView.naturalWidth)g.drawImage(this.windowView,520,80,850,600,wx,wy,2,1.3);
      else {g.fillStyle=c.sage;g.fillRect(wx,wy,2,1.3);}
      g.restore();this.rect(x-.035,wy,.07,1.3,.01,c.cream);this.rect(wx,wy+.75,2,.055,0,c.cream);
      for(const side of [-1,1]){this.rect(x+side*.93-.11,wy-.02,.22,1.35,.08,c.cream);this.rect(x+side*.93-.12,wy+.88,.24,.07,.02,c.rose);}
      this.rect(wx-.18,wy+1.29,2.36,.14,.04,c.oak);
      g.save();g.globalAlpha=.12;g.fillStyle=c.sunlight;g.beginPath();g.moveTo(x-.85,.12);g.lineTo(x+.9,.12);g.lineTo(x+2.0,3.2);g.lineTo(x-.4,3.2);g.closePath();g.fill();g.restore();
    }
    this.ellipse(w/2,-1.54,.21,.21,c.oak);this.ellipse(w/2,-1.54,.17,.17,c.cream);
    g.strokeStyle=c.ink;g.lineWidth=.023;g.beginPath();g.moveTo(w/2-.09,-1.6);g.lineTo(w/2,-1.54);g.lineTo(w/2+.07,-1.65);g.stroke();
    this.aquarium ||= aquariumSurface();
    this.aquarium.update(fish,time,this.reduced);
    this.rect(w/2-1.59,-1.25,3.18,1.18,.08,'#4c351a59');
    g.drawImage(this.aquarium.canvas,w/2-1.58,-1.29,3.16,1.17);
    this.rect(-.16,0,.18,h+.16,.04,c.oak);
    if(kitchen){
      this.rect(w-.02,0,.18,KITCHEN_BAY.start,.04,c.oak);
      this.rect(w-.02,KITCHEN_BAY.end,.18,h+.16-KITCHEN_BAY.end,.04,c.oak);
    }else this.rect(w-.02,0,.18,h+.16,.04,c.oak);
    this.rect(0,h,w/2-.82,.12,.025,c.darkOak);this.rect(w/2+.82,h,w/2-.82,.12,.025,c.darkOak);
    this.rect(w/2-.8,h-.1,1.6,.23,.035,c.oak);
    this.rect(w/2-.7,h-.73,1.4,.52,.08,c.cream);
    for(let i=0;i<5;i++)this.rect(w/2-.55+i*.26,h-.67,.025,.4,0,c.sage);
    if(kitchen)this.kitchen(w);
  }
  kitchen(x){
    const {start,end,width}=KITCHEN_BAY,c=COTTAGE,depth=end-start,center=x+width/2;
    this.rect(x-.06,start,width+.18,depth,.11,c.darkOak);
    this.rect(x-.12,start+.12,width+.11,depth-.24,.045,c.floor);
    this.rect(x+.17,start+.15,width-.31,depth-.69,.08,'#b9a580');
    if(!this.projectSprite('kitchen',center,end-.56,1.83)){
      this.rect(center-.81,end-1.39,1.62,.83,.06,c.oak,c.darkOak);
      this.rect(center-.81,end-1.49,1.62,.16,.035,c.cream,c.darkOak);
      this.rect(center-.71,end-1.39,.66,.73,.05,c.sage,c.darkOak);
    }

  }
  contour(player,id,pose,front,time,action=null) {
    if(!front.length)return;
    this.outlineMask ||= document.createElement('canvas');this.outlineCanvas ||= document.createElement('canvas');
    const mask=this.outlineMask,edge=this.outlineCanvas;if(mask.width!==256)mask.width=mask.height=edge.width=edge.height=256;
    const ctx=mask.getContext('2d'),out=edge.getContext('2d'),left=player.x-1.6,top=player.y-2.2;
    for(const c of [ctx,out]){c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.clearRect(0,0,256,256);}
    ctx.setTransform(80,0,0,80,-left*80,-top*80);
    const actual=this.g;this.g=ctx;
    try{this.bunny(player,id,1,false,time,pose,false,action);}finally{this.g=actual;}
    ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='source-in';ctx.fillStyle=this.p.accent;ctx.fillRect(0,0,256,256);
    for(const [x,y] of [[-4,0],[4,0],[0,-4],[0,4],[-3,-3],[3,-3],[-3,3],[3,3]])out.drawImage(mask,x,y);
    out.globalCompositeOperation='destination-out';out.drawImage(mask,0,0);
    actual.save();actual.beginPath();for(const item of front){const b=item.bounds;actual.rect(b.x,b.y,b.width,b.height);}actual.clip();actual.globalAlpha=.9;
    actual.drawImage(edge,left,top,3.2,3.2);actual.restore();
  }
  overlapMarkers(players,actor) {
    const g=this.g,p=this.p;
    for(const [id,player] of players){
      const nearby=players.some(([otherId,other])=>otherId!==id&&Math.abs(other.x-player.x)<1.35&&Math.abs(other.y-player.y)<.8);
      if(!nearby)continue;
      g.strokeStyle=id===actor?p.accent:p['wood-dark'];
      g.lineWidth=.03;
      g.beginPath();
      g.ellipse(player.x,player.y+.13,.32,.12,0,0,Math.PI*2);
      g.stroke();
    }
  }
  scenic(world,w,h,time) {
    const g=this.g,p=this.p,img=this.scenery||(this.scenery=image('./forest-v1/lakeside.jpg'));
    g.fillStyle=p.water;g.fillRect(0,0,w,h);
    const scale=img.naturalWidth?Math.max(w/img.naturalWidth,h/img.naturalHeight):1, ix=w/img.naturalWidth<h/img.naturalHeight?Math.max(w-img.naturalWidth*scale,Math.min(0,w*.4-img.naturalWidth*scale*.31)):(w-img.naturalWidth*scale)/2, iy=(h-img.naturalHeight*scale)/2;
    this.seatTransform=img.naturalWidth?{x:ix,y:iy,scale,width:img.naturalWidth,height:img.naturalHeight}:null;
    if(img.complete&&img.naturalWidth)g.drawImage(img,ix,iy,img.naturalWidth*scale,img.naturalHeight*scale);
    const night=['fireflies','stars','aurora'].includes(world.mood);
    g.save();g.globalCompositeOperation='multiply';g.globalAlpha=night?.72:world.mood==='sunrise'?.18:world.mood==='sunset'?.2:0;g.fillStyle=night?p.night:world.mood==='sunrise'?p.flower:p.orange;g.fillRect(0,0,w,h);g.restore();
    if(night){for(let i=0;i<75;i++){const x=((i*137.57)%997)/997*w,y=((i*83.19)%211)/211*h*.42;g.globalAlpha=.35+(i%5)/8;this.ellipse(x,y,i%6===0?1.5:.8,i%6===0?1.5:.8,p.paper);}g.globalAlpha=1;this.ellipse(w*.8,h*.16,18,18,p.petal);}
    if(world.mood==='aurora'){g.save();g.globalAlpha=.3;g.strokeStyle=p.aurora;g.lineWidth=25;g.filter='blur(12px)';for(let j=0;j<3;j++){g.beginPath();for(let i=0;i<16;i++){const x=w*i/15,y=h*(.13+j*.045+Math.sin(i*.5+(this.reduced?0:time*.0001))*.09);i?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();}g.restore();}
    if(world.mood==='fireflies'){for(let i=0;i<24;i++){const phase=this.reduced?0:time*.0006;g.globalAlpha=.4+Math.sin(i+phase)*.3;this.ellipse((i*67%997)/997*w+Math.sin(phase+i)*8,h*(.55+(i*13%41)/100),2.2,2.2,p.butter);}g.globalAlpha=1;}
    // Use image coordinates so both rabbits stay on their seats on narrow screens.
    if(img.naturalWidth){g.save();g.translate(ix,iy);g.scale(scale,scale);g.beginPath();g.rect(0,0,img.naturalWidth,638/1024*img.naturalHeight);g.clip();
      for(const[id,player]of Object.entries(world.players)){if(player.zone!=='lakeside')continue;g.save();g.translate((player.seat===0?350:525)/1536*img.naturalWidth,735/1024*img.naturalHeight);const rabbitScale=175/1536*img.naturalWidth;g.scale(rabbitScale,rabbitScale);this.bunny({x:0,y:0,heading:Math.PI},id,1,true,time);g.restore();}g.restore();}
  }

  fishingRod({hand,tip}){
    const g=this.g,p=this.p;
    g.save();g.lineCap='round';g.strokeStyle=p['wood-dark'];g.lineWidth=.075;
    g.beginPath();g.moveTo(hand.x,hand.y);g.quadraticCurveTo((hand.x+tip.x)/2,tip.y-.15,tip.x,tip.y);g.stroke();
    g.lineWidth=.035;g.strokeStyle=p['wood-light'];g.stroke();g.restore();
  }
  fishing(pose) {
    const g=this.g,p=this.p;
    for(const cast of pose.casts){
      const {bobber,bite,progress,ripple}=cast,tip=cast.renderTip||cast.tip;
      g.save();g.lineCap='round';
      g.lineWidth=.025;g.strokeStyle=p.paper;g.beginPath();g.moveTo(tip.x,tip.y);g.quadraticCurveTo((tip.x+bobber.x)/2,(tip.y+bobber.y)/2+(bite?.03:.25),bobber.x,bobber.y);g.stroke();
      if(progress===1){
        for(let i=0;i<2;i++){const phase=(ripple+i*.5)%1;g.globalAlpha=(1-phase)*.65;g.strokeStyle=p.paper;g.lineWidth=.025;g.beginPath();g.ellipse(cast.target.x,cast.target.y,.18+phase*(bite?.8:.45),.06+phase*.2,0,0,Math.PI*2);g.stroke();}g.globalAlpha=1;
        if(bite){const cueX=bobber.x+(Math.sin(cast.heading)>=0?.95:-.95);this.ellipse(bobber.x+.16,bobber.y+.2,.25,.08,p['water-deep']);this.rect(cueX-.55,bobber.y-.9,1.1,.45,.1,p.paper);this.label('咬钩啦',cueX,bobber.y-.58,.28,p['wood-dark']);}
      }
      this.ellipse(bobber.x,bobber.y,.115,.16,p.paper);g.save();g.beginPath();g.rect(bobber.x-.13,bobber.y-.2,.26,.2);g.clip();this.ellipse(bobber.x,bobber.y,.115,.16,bite?p.orange:p.tomato);g.restore();
      g.strokeStyle=p['wood-dark'];g.lineWidth=.025;g.beginPath();g.ellipse(bobber.x,bobber.y,.115,.16,0,0,Math.PI*2);g.stroke();g.restore();
    }
    for(const effect of pose.catches){
      g.save();g.globalAlpha=effect.alpha;
      if(effect.showFish){g.save();g.translate(effect.fish.x,effect.fish.y);g.rotate(-.35);drawFish(g,effect.fishId,effect.rare,0,0,effect.rare?1.55:1.1);g.restore();}
      const fish=FISH[effect.fishId],name=effect.rare?fish.rareName:fish.name,width=name.length*.32+.91;
      const x=effect.x+(effect.x>28?-width-.45:.45);
      this.rect(x,effect.y-1.2-effect.lift,width,.5,.12,effect.rare?p.sunlight:p.paper);this.label(name+' +1',x+width/2,effect.y-.85-effect.lift,.3,p['wood-dark']);g.restore();
    }
  }

  crop(plot,serverTime){
    const stage=cropStage(plot,serverTime),column=CROP_COLUMNS.indexOf(plot.crop),g=this.g;
    if(column>=0&&this.cropArt.complete&&this.cropArt.naturalWidth){
      const size=1.16;
      g.drawImage(this.cropArt,column*CROP_CELL,stage*CROP_CELL,CROP_CELL,CROP_CELL,
        plot.x-size/2,plot.y+.08-CROP_BASELINE/CROP_CELL*size,size,size);
    }else if(stage===2&&['carrot','lettuce','tomato'].includes(plot.crop)&&this.garden.complete&&this.garden.naturalWidth){
      const w=this.garden.naturalWidth/2,h=this.garden.naturalHeight/2;
      g.drawImage(this.garden,plot.crop==='lettuce'?w:0,plot.crop==='tomato'?h:0,w,h,plot.x-.53,plot.y-.83,1.06,1.06);
    }else this.newCrop(plot,stage===0?.5:1,stage===2);
    if(stage===2){
      // A check-mark harvest marker remains readable beside the fruit.
      const x=plot.x+.35,y=plot.y-.7;
      this.ellipse(x,y,.12,.12,'#f7e5a6');
      g.strokeStyle='#45613d';g.lineWidth=.032;g.lineCap='round';
      g.beginPath();g.moveTo(x-.055,y);g.lineTo(x-.012,y+.043);g.lineTo(x+.06,y-.047);g.stroke();
    }
  }
  newCrop(plot,size,ripe=true){
    const g=this.g,p=this.p,x=plot.x,y=plot.y,kind=plot.crop;
    g.save();g.translate(x,y);g.scale(size,size);g.lineWidth=.025;g.strokeStyle=p['wood-dark'];
    const leaf=(x,y,rx,ry,angle=0)=>{g.save();g.translate(x,y);g.rotate(angle);this.ellipse(0,0,rx,ry,p.leaf);g.beginPath();g.moveTo(0,-ry*.8);g.lineTo(0,ry*.7);g.strokeStyle=p['leaf-light'];g.stroke();g.restore();};
    if(size<.63){leaf(-.09,-.12,.08,.18,-.7);leaf(.09,-.12,.08,.18,.7);g.restore();return;}
    if(!ripe){for(const side of [-1,0,1])leaf(side*.15,-.28,.12,.22,-side*.6);g.restore();return;}
    if(kind==='corn'){
      g.strokeStyle=p['leaf-light'];g.lineWidth=.045;g.beginPath();g.moveTo(0,.1);g.lineTo(0,-.9);g.stroke();
      for(const side of [-1,1]){leaf(side*.16,-.4,.08,.3,-side*.8);this.ellipse(side*.1,-.58,.08,.22,p.butter);for(let i=0;i<5;i++)this.rect(side*.1-.05,-.74+i*.07,.1,.012,0,p.orange);}
    }else if(kind==='pumpkin'){
      for(const dx of [-.23,0,.23])this.ellipse(dx,-.2,.21,.28,dx===0?'#e9b55c':'#d78d49');
      g.strokeStyle=p['wood-dark'];g.lineWidth=.025;g.beginPath();g.moveTo(0,-.44);g.quadraticCurveTo(.1,-.58,0,-.65);g.stroke();leaf(.15,-.49,.16,.07,-.3);
    }else if(kind==='strawberry'){
      for(const side of [-1,0,1])leaf(side*.18,-.4,.14,.2,-side*.5);
      for(const[dx,dy]of [[-.16,-.06],[.12,-.14],[.02,-.32]]){this.ellipse(dx,dy,.11,.14,'#c96b6a');for(let i=0;i<4;i++)this.ellipse(dx+Math.sin(i*2)*.05,dy+Math.cos(i*2)*.07,.012,.018,p.butter);}
    }else{
      for(const side of [-1,1])leaf(side*.12,-.42,.1,.22,-side*.55);
      if(kind==='lettuce'){for(const side of [-1,0,1])leaf(side*.15,-.18,.19,.22,side*.5);}
      else if(kind==='carrot'){g.fillStyle=p.orange;g.beginPath();g.moveTo(-.14,-.28);g.quadraticCurveTo(0,-.4,.14,-.28);g.lineTo(0,.12);g.closePath();g.fill();}
      else if(kind==='tomato'){for(const[dx,dy]of [[-.16,-.08],[.14,-.15],[0,-.35]])this.ellipse(dx,dy,.13,.13,p.tomato);}
      else if(kind==='radish'){this.ellipse(0,-.14,.18,.22,p.paper);this.ellipse(0,-.29,.17,.09,p.flower);g.strokeStyle=p.paper;g.beginPath();g.moveTo(0,.03);g.lineTo(-.03,.17);g.stroke();}
      else for(const[dx,dy]of [[-.18,-.04],[.14,-.13],[.04,-.28]]){this.ellipse(dx,dy,.16,.12,'#bea16a');this.ellipse(dx+.04,dy-.02,.016,.013,p['soil-dark']);}
    }g.restore();
  }
  workbench(world){
    const {x,y}=WORKBENCH,p=this.p,g=this.g,art=this.workbenchArt;
    this.ellipse(x,y+.2,1.12,.23,p.shadow);
    if(upgrade(world,'tools')){
      this.ellipse(x+1.43,y+.25,.39,.12,p.shadow);
      if(!this.projectSprite('tool-rack',x+1.44,y+.25,.92)){
        this.rect(x+1.1,y-.59,.49,.83,.04,p['wood-dark']);
        this.rect(x+1.29,y-.79,.08,.8,.03,p['wood-light']);
        this.rect(x+1.13,y-.83,.39,.14,.035,p.stone,p['wood-dark']);
      }
    }
    if(art.complete&&art.naturalWidth){
      const width=2.26,height=width*art.naturalHeight/art.naturalWidth;
      g.drawImage(art,x-width/2,y+.31-height,width,height);
    }else{
      for(const dx of [-.72,.72])this.rect(x+dx-.06,y-.12,.12,.45,.04,p['wood-dark']);
      this.rect(x-.96,y-.6,1.92,.64,.1,p.wood,p['wood-dark']);
      this.rect(x-.77,y-1.24,1.54,.7,.08,p['wood-dark']);
      this.rect(x-.48,y-.64,.96,.27,.05,p.paper);
    }
    const project=world.progress?.project;
    if(project){
      this.rect(x-.65,y+.36,1.3,.13,.06,p.paper);
      this.rect(x-.63,y+.38,1.26*projectProgress(project),.09,.04,p.leaf);
    }


  }
  projectSprite(name,x,y,width){
    const art=this.projectArt[name] ||= image('./forest-v1/'+name+'-v1.webp');
    if(!art.complete||!art.naturalWidth)return false;
    const height=width*art.naturalHeight/art.naturalWidth;
    this.g.save();
    this.g.imageSmoothingEnabled=true;
    this.g.imageSmoothingQuality='high';
    this.g.drawImage(art,x-width/2,y-height,width,height);
    this.g.restore();
    return true;
  }
  mapPlaque(text,x,y,width){
    this.rect(x-width/2,y-.33,width,.44,.10,this.p.paper,this.p.wood);
    this.label(text,x,y-.015,.27,this.p['wood-dark']);
  }
  destinationMark(point){
    const g=this.g,p=this.p,scale=this.transform.scale;
    g.save();
    g.translate(point.x,point.y);
    g.scale(1/scale,1/scale);
    // The point sits on the reachable end of the route, even when a prop is blocked.
    this.ellipse(0,2,8,3,p.shadow);
    g.fillStyle='#f4d58b';
    g.strokeStyle='#5d4529';
    g.lineWidth=1.4;
    g.lineJoin='round';
    g.beginPath();
    g.moveTo(0,0);
    g.bezierCurveTo(-2,-4,-10,-11,-10,-17);
    g.bezierCurveTo(-10,-23,-6,-27,0,-27);
    g.bezierCurveTo(6,-27,10,-23,10,-17);
    g.bezierCurveTo(10,-11,2,-4,0,0);
    g.closePath();
    g.fill();
    g.stroke();
    // A sprout cut into the brass reads distinctly against both soil and grass.
    g.fillStyle='#4a5235';
    g.beginPath();
    g.moveTo(0,-12);
    g.quadraticCurveTo(-8,-14,-5,-20);
    g.quadraticCurveTo(0,-20,0,-16);
    g.quadraticCurveTo(2,-21,6,-21);
    g.quadraticCurveTo(7,-15,0,-12);
    g.fill();
    g.restore();
  }
  flowerHouse(x,y){
    const p=this.p,g=this.g;
    this.ellipse(x,y+.18,1.55,.32,p.shadow);
    if(this.spaceSprite('rain-orb',x+.025,y+.38,3.56))return;
    this.rect(x-1.25,y-1.65,2.5,1.7,.08,p['water-light'],p.wood);
    g.save();g.globalAlpha=.48;this.rect(x-1.14,y-1.55,2.28,1.48,.03,p.paper);g.restore();
    g.strokeStyle=p.wood;g.lineWidth=.055;for(const dx of [-1.2,-.6,0,.6,1.2]){g.beginPath();g.moveTo(x+dx,y);g.lineTo(x+dx,y-1.65);g.lineTo(x,y-2.4);g.stroke();}
    g.beginPath();g.moveTo(x-1.25,y-1.65);g.lineTo(x,y-2.4);g.lineTo(x+1.25,y-1.65);g.moveTo(x-1.25,y-.85);g.lineTo(x+1.25,y-.85);g.stroke();
    this.rect(x-.3,y-.65,.6,.72,.03,p['water-light'],p.wood);
  }
  spaceArt(name) { return this.projectArt[name] ||= image('./spaces-v1/'+name+'.webp'); }
  spaceSprite(name,x,y,width) {
    const art=this.spaceArt(name);
    if(!art.naturalWidth)return false;
    const height=width*art.naturalHeight/art.naturalWidth;
    this.g.save();
    this.g.imageSmoothingEnabled=true;
    this.g.imageSmoothingQuality='high';
    this.g.drawImage(art,x-width/2,y-height,width,height);
    this.g.restore();
    return true;
  }
  seedBed(){
    const {x,y}=SEED_BED,p=this.p,g=this.g;
    this.ellipse(x,y+.13,1.12,.23,p.shadow);
    this.rect(x-1.05,y-.73,2.1,.88,.11,'#ae7448','#684a37');
    this.rect(x-.94,y-.66,1.88,.53,.07,'#674736');
    for(const [i,dx] of [-.73,-.43,-.15,.14,.43,.72].entries()){
      const sy=y-.29+(i%2)*.06;
      g.strokeStyle='#586a39';g.lineWidth=.035;g.beginPath();g.moveTo(x+dx,sy+.07);g.lineTo(x+dx,sy-.19);g.stroke();
      this.ellipse(x+dx-.058,sy-.15,.08,.041,'#7d9551');
      this.ellipse(x+dx+.061,sy-.19,.083,.048,'#a6af66');
    }
    g.save();g.fillStyle='rgba(200,241,228,.32)';g.strokeStyle='#855e41';g.lineWidth=.045;
    g.beginPath();g.moveTo(x-1.03,y-.7);g.lineTo(x-.87,y-1.03);g.lineTo(x+.87,y-1.03);g.lineTo(x+1.03,y-.7);g.lineTo(x+1.03,y-.16);g.lineTo(x-1.03,y-.16);g.closePath();g.fill();g.stroke();
    g.beginPath();g.moveTo(x-1.02,y-.7);g.lineTo(x+1.02,y-.7);g.moveTo(x,y-1.03);g.lineTo(x,y-.16);g.stroke();
    g.restore();

  }
  spaceFront(world,id){
    const {x,y}=spaceEntrance(world,id),p=this.p;
    const flower=id==='flower-house';
    if(flower){
      // Mossy stepping stones join the curved threshold to either village path.
      for(const [dx,dy,width,tone] of [[-.39,-.2,.62,'#abb37b'],[.34,-.18,.74,'#c3b983'],[-.1,.09,.83,'#ada975'],[.47,.14,.22,'#979961']]){
        this.rect(x+dx-width/2,y+dy-.11,width,.25,.09,'#746643');
        this.rect(x+dx-width/2,y+dy-.15,width,.24,.09,tone);
      }
      this.flowerHouse(x,y-.65);
      return;
    }
    this.ellipse(x,y-.01,1.26,.34,p.path);
    if(!this.spaceSprite('orchard-gate',x,y-.37,2.86)){
      for(const dx of [-.89,.89])this.rect(x+dx-.11,y-1.97,.22,1.61,.06,p.wood,p['wood-dark']);
      this.rect(x-1.01,y-2.03,2.02,.29,.14,p.wood,p['wood-dark']);
    }

  }
  spaceRoom(zone,room,world,time,scene){
    const p=this.p,g=this.g,flower=zone==='flower-house';
    if(flower)drawFlowerRoom(g,this.flowerView,this.spaceArt(this.flowerView.asset));
    else {
      const art=this.spaceArt(zone);
      g.fillStyle='#425237';g.fillRect(-30,-30,70,70);
      this.rect(-.085,-.085,room.w+.17,room.h+.17,.11,'#7b694b','#c19462');
      if(art.naturalWidth)g.drawImage(art,0,0,room.w,room.h);
      else this.rect(0,0,room.w,room.h,.05,'#a0a969');
    }

    if(zone==='flower-house'){
      // The mat marks the actual return point, even before the outline lights up.
      g.save();g.translate(room.w/2,room.h-.48);
      this.rect(-.71,-.225,1.42,.52,.08,'#74401e69');
      this.rect(-.70,-.25,1.4,.5,.08,'#315e53','#64472e');
      this.rect(-.63,-.188,1.26,.376,.055,'#42786a','#e9c584');
      g.beginPath();g.moveTo(-.19,-.065);g.lineTo(0,.065);g.lineTo(.19,-.065);
      g.lineCap='round';g.lineJoin='round';g.lineWidth=.055;g.strokeStyle='#ffedbd';g.stroke();
      for(const side of [-1,1])this.ellipse(side*.44,0,.045,.04,'#e9c584');
      g.restore();
      for(const [index,plot] of FLOWER_BEDS.entries()){
        const width = (plot.width ?? FLOWER_BED_SIZE.width) + .08;
        scene.push({key:'flower-bed:'+index,depth:plot.y+.35,
          bounds:{x:plot.x-width/2,y:plot.y-1,width,height:1.42},
          draw:()=>this.flowerBed(plot,world.flowerBeds?.[index],time,index)});
      }

    } else for(const plant of room.plants){
      const width=2.68;
      scene.push({key:plant.id,depth:plant.y+.07,bounds:{x:plant.x-width/2,y:plant.y-width,width,height:width+.1},cutaway:true,draw:()=>{
        this.ellipse(plant.x+.11,plant.y+.04,.86,.19,p.shadow);
        if(!this.spaceSprite(plant.id+'-tree',plant.x,plant.y+.04,width))this.tree(plant.x,plant.y,1.25);
      }});
      const labelY=plant.y+.49;

      this.ellipse(plant.x-.46,labelY-.1,.038,.038,spacePickingTime(world,plant.id)<=time?'#738d48':'#bc8860');
    }
  }
  flowerBed({x,y,width=FLOWER_BED_SIZE.width},bed,time,index){
    const {height}=FLOWER_BED_SIZE,g=this.g;
    const left=x-width/2,top=y-height/2,watered=bed?.wateredAt!=null;
    const growth=watered?Math.max(0,Math.min(1,(time-bed.wateredAt)/cropDuration(bed))):0;
    this.ellipse(x+.05,y+.27,width*.55,.16,'rgba(66,39,24,.24)');
    const planter=this.spaceArt('flower-planter');
    if(planter.naturalWidth){
      g.drawImage(planter,left-.04,top+.035,width+.075,height-.025);
      if(watered){
        g.fillStyle='rgba(49,36,28,.37)';g.beginPath();
        g.moveTo(left+.12,top+.11);g.lineTo(left+width-.12,top+.11);
        g.lineTo(left+width-.04,y+.058);g.lineTo(left+.035,y+.058);
        g.closePath();g.fill();
      }
    }else{
      this.rect(left,top,width,height,.08,'#a97651','#66462f');
      this.rect(left+.075,top+.057,width-.15,height-.19,.045,watered?'#664634':'#855b42','#553b2c');
    }
    if(bed?.crop){
      const cell=SPACE_ITEM_REGIONS['flower:'+bed.crop],ready=growth===1;
      const art=ready?this.spaceArt(cell?.sheet==='garden-flowers'?'garden-flowers':'items'):null;
      const pattern=plantingPatterns[index % plantingPatterns.length];
      for(const [offset,dy,height] of pattern){
        const dx=offset*width/FLOWER_BED_SIZE.width,base=y+dy;
        const size=height*(width < FLOWER_BED_SIZE.width ? .91 : 1);
        if(!watered){this.ellipse(x+dx,base-.07,.056,.03,'#e0b676');continue;}
        if(ready&&art?.naturalWidth&&cell){
          g.drawImage(art,cell.x,cell.y,cell.size,cell.size,x+dx-size/2,base-size+.045,size,size);
          continue;
        }
        const stem=base-(ready?.46:.10+growth*.30)*size/.76;
        g.strokeStyle='#546738';g.lineWidth=.033;
        g.beginPath();g.moveTo(x+dx,base);g.lineTo(x+dx,stem);g.stroke();
        this.ellipse(x+dx-.048,base-(base-stem)*.36,.065,.039,'#8a9d57');
        this.ellipse(x+dx+.043,stem+.041,.052,.032,'#9eae61');
        if(growth>.62)this.ellipse(x+dx,stem,.055+growth*.029,.064+growth*.035,FLOWER_CROPS[bed.crop]?.color || (bed.crop==='tulip'?'#d88681':'#f3e6b1'));
      }
      if(watered&&growth<1&&growth>0)this.rect(left+.09,y+.29,(width-.18)*growth,.029,.012,'#adbb7b');
    }

    if(bed?.crop){
      const pin=x-width*.35;
      this.ellipse(pin,y+.214,.062,.059,'#754520');
      this.ellipse(pin,y+.208,.049,.045,growth===1?'#b7db79':watered?'#96cdd5':'#f6cf96');
    }
  }
  sprinkler(x,y){
    const p=this.p;
    this.ellipse(x,y+.12,.43,.12,p.shadow);
    if(this.projectSprite('sprinkler',x,y+.14,1.04))return;
    this.rect(x-.34,y-.12,.68,.24,.09,p.stone,p['wood-dark']);
    this.rect(x-.055,y-.55,.11,.48,.04,p.wood,p['wood-dark']);
    this.rect(x-.27,y-.58,.54,.13,.05,p['wood-light'],p['wood-dark']);
  }
  foundation(project){
    const site=SITES[project.site],x=site.x,y=site.y,p=this.p,progress=projectProgress(project),g=this.g;
    this.rect(x+.15,y+.2,4.7,3.5,.12,p['soil-dark'],p.wood);
    for(const dx of [.25,4.65])for(const dy of [.35,3.55])this.rect(x+dx,y+dy-1.5*progress,.14,.4+1.5*progress,.03,p.wood,p['wood-dark']);
    for(let i=0;i<3;i++)this.rect(x+.6+i*.08,y+2.8-i*.18,1.2,.15,.03,p['wood-light'],p['wood-dark']);
    this.label(Math.round(progress*100)+'%',x+2.5,y+1.8,.33,p.paper);
  }
  farmFeedback(time){
    const g=this.g,p=this.p;
    for(const effect of this.farmEffects.sample(time,this.reduced)){
      g.save();g.globalAlpha=effect.alpha;
      if(effect.type==='water')for(let i=0;i<3;i++)this.ellipse(effect.x-.2+i*.2,effect.y-.45+effect.lift*.4,.035,.07,p['water-light']);
      else{const text=effect.type==='harvest'?'+'+effect.amount+' '+CROPS[effect.crop].name:'施好肥啦';this.rect(effect.x-.7,effect.y-1.2-effect.lift,1.4,.4,.08,p.paper);this.label(text,effect.x,effect.y-.92-effect.lift,.24,p['wood-dark']);}
      g.restore();
    }
  }
  interactionShape(world,target,scene,time){
    const item=scene.find(item=>item.key===targetKey(target));
    if(item?.bounds)return {...item,target};
    const {x,y}=target,room=villageSpace(world.players[this.interactionActor]?.zone)||roomSize(world);
    if(target.kind==='plot')return {target,bounds:{x:x-.48,y:y-.44,width:.96,height:.88},draw:()=>this.rect(x-.42,y-.38,.84,.76,.15,this.p.soil)};
    if(target.kind==='site'){const site=SITES[target.site];return{target,bounds:{x:site.x-.12,y:site.y-.35,width:5.24,height:4.5},draw:()=>this.rect(site.x,site.y,5,4,.12,this.p.wood)};}
    if(target.kind==='aquarium')return{target,bounds:{x:room.w/2-1.6,y:-1.31,width:3.2,height:1.2},draw:()=>{if(this.aquarium)this.g.drawImage(this.aquarium.canvas,room.w/2-1.58,-1.29,3.16,1.17);}};
    if(target.kind==='kitchen')return{target,bounds:{x:room.w-.15,y:KITCHEN_BAY.start-.05,width:KITCHEN_BAY.width+.35,height:KITCHEN_BAY.end-KITCHEN_BAY.start+.1},draw:()=>this.kitchen(room.w)};
    if(target.kind==='exit')return{target,bounds:{x:room.w/2-.83,y:room.h-.8,width:1.66,height:.85},draw:()=>this.rect(room.w/2-.7,room.h-.73,1.4,.52,.08,this.p.paper)};
    if(target.kind==='flower-bench'){
      const view=this.flowerView;
      return {target,bounds:view.bounds,draw:()=>drawDeskMask(this.g,view)};
    }
    if(target.kind==='fish')return{target,bounds:{x:20,y:4.5,width:12,height:14},clip:{x:target.x,y:target.y,radius:2.4},hitBounds:{x:target.x-.6,y:target.y-1.2,width:2.4,height:2.4},draw:()=>{this.lakeMask ||= lakeSilhouette(this.terrain);if(this.lakeMask)this.g.drawImage(this.lakeMask,20,4.5,12,14);}};
    return null;
  }
  waterAt(point){
    this.lakeMask ||= lakeSilhouette(this.terrain);
    const x=Math.floor((point.x-20)*32),y=Math.floor((point.y-4.5)*32);
    return this.lakeMask&&x>=0&&x<384&&y>=0&&y<448?this.lakeMask.getContext('2d').getImageData(x,y,1,1).data[3]>120:false;
  }
  targetAt(point){
    return this.hitTargets?.filter(s=>point.x>=s.bounds.x&&point.x<=s.bounds.x+s.bounds.width&&point.y>=s.bounds.y&&point.y<=s.bounds.y+s.bounds.height).at(-1)?.target||null;
  }
  draw(world,actor,selected,time=0,destination,serverTime=Date.now(),placement=null) {
    const {w,h}=this.size(),g=this.g,p=this.p,me=world.players[actor];g.clearRect(0,0,w,h);
    if(!w||!h)return;
    if(me?.zone==='lakeside'){this.scenic(world,w,h,time);return;}
    const inside=me?.zone==='inside', space=villageSpace(me?.zone), room=space||roomSize(world);
    const flower=me?.zone==='flower-house';
    // Warm just the matching painting while the flower house is visible outside.
    if((flower||(!space&&!inside&&world.villageSpaces&&world.house.level))&&
       (this.flowerView?.width!==w||this.flowerView?.height!==h)){
      this.flowerView=flowerRoomView(w,h);
      this.spaceArt(this.flowerView.asset);
      // A width-only resize can change the desk mask even at the same zoom.
      if(this.interactionOutline)this.interactionOutline.signature='';
    }
    const centerY=flower?this.flowerView.centerY:space?room.h/2:(room.h-1.8)/2;
    const kitchen=inside&&upgrade(world,'kitchen')>0, roomWidth=room.w+(kitchen?KITCHEN_BAY.width:0);
    const arranging=inside&&placement;
    const smallRoom=inside&&w<700,scale=arranging?
      Math.max(10,Math.min(w/(roomWidth+1.2),(h-placement.insets.top-placement.insets.bottom)/(room.h+2.3))):flower?this.flowerView.scale:space?Math.min(w/(room.w+.65),h/(room.h+3.3)):inside?(smallRoom?Math.max(30,Math.min(w/9.5,h/10.5)):Math.min(w/(roomWidth+1.8),h/(room.h+3))):(w>=700?Math.max(w/32,h/22):Math.max(40,Math.min(w/20,h/14)));
    if(inside||space)this.camera={x:roomWidth/2,y:centerY};else if(me)this.camera={x:me.x,y:me.y};
    // Approaching the right wall in a narrow view also brings the alcove into frame.
    const roomFocusX=smallRoom&&kitchen?me.x+Math.max(0,me.x-room.w+4)*.8:me?.x;
    const cx=space?room.w/2:inside?(smallRoom&&w/scale<roomWidth?Math.max(w/(2*scale),Math.min(roomWidth-w/(2*scale),roomFocusX)):roomWidth/2):w/scale>=32?16:Math.max(w/(2*scale),Math.min(32-w/(2*scale),this.camera.x)),cy=space?centerY:inside?(smallRoom&&h/scale<room.h+2?Math.max(h/(2*scale)-1.8,Math.min(room.h+.2-h/(2*scale),me.y)):centerY):h/scale>=22?11:Math.max(h/(2*scale),Math.min(22-h/(2*scale),this.camera.y));
    const tx=w/2-(arranging?roomWidth/2:cx)*scale,ty=arranging?placement.insets.top+1.9*scale:h/2-cy*scale;this.transform={scale,x:tx,y:ty};g.save();g.translate(tx,ty);g.scale(scale,scale);
    const scene=[];
    if(inside){
      this.room2D(room,world.aquarium,time,kitchen);
      const pieces=world.house.furniture.filter(item=>item.id!==placement?.id);
      if(arranging)this.placementMark(room,placement);
      if(arranging)pieces.push(placement);
      for(const item of pieces.filter(f=>f.item==='rug'))this.furniture(item);
      for(const item of pieces.filter(f=>f.item!=='rug')){
        const f=footprint(item),{cell}=furnitureView(item);
        scene.push({key:'furniture:'+item.id,depth:item.y+f.h,bounds:furnitureBounds(item,cell),cutaway:true,draw:()=>{g.save();if(item===placement)g.globalAlpha=.8;this.furniture(item);g.restore();}});
      }
    } else if(space) {
      this.spaceRoom(me.zone,space,world,serverTime,scene);
    } else {
      if(this.terrain.complete&&this.terrain.naturalWidth)g.drawImage(this.terrain,0,0,32,22);else{
      g.fillStyle=p['grass-deep'];g.fillRect(-10,-10,55,45);this.rect(.2,.2,31.6,21.6,.7,p.grass);
      for(let i=0;i<440;i++){const x=(i*13.13)%32,y=(i*7.77)%22;this.ellipse(x,y,.06+i%3*.015,.03,p[i%3?'grass-light':'grass-deep']);}
      g.strokeStyle=p.path;g.lineCap='round';g.lineWidth=1.5;g.beginPath();g.moveTo(2,20);g.bezierCurveTo(13,19,11,14,21,19);g.stroke();g.lineWidth=1;g.beginPath();g.moveTo(13,18);g.quadraticCurveTo(12,10,12,7);g.stroke();
      this.ellipse(26,11.5,5.55,6.65,p['grass-light']);this.ellipse(26,11.5,5.3,6.4,p.water);this.ellipse(27,11,3.4,4.8,p['water-light']);
      g.strokeStyle=p['water-deep'];g.lineWidth=.03;for(let i=0;i<18;i++){const x=22+(i*1.37)%8,y=7+(i*1.91)%9;g.beginPath();g.ellipse(x,y,.32,.07,0,0,Math.PI);g.stroke();}
      for(let i=0;i<32;i++)this.tree(i+.3,.8+(i%3)*.2,.85);for(let i=0;i<21;i++){this.tree(.4,i+1,.85);this.tree(31.8,i+1,.7);}
      }
      for(const [i,site] of SITES.entries()){
        if(world.house.level&&(world.house.site===i||world.villageSpaces&&(i===0||i===2||i===1&&world.house.site===0)))continue;
        for(const x of [site.x,site.x+5])for(const y of [site.y,site.y+4]){
          this.ellipse(x,y,.16,.07,p.shadow);
          this.rect(x-.055,y-.28,.11,.28,.03,p['wood-dark']);
          this.rect(x-.067,y-.31,.134,.075,.025,p['wood-light']);
        }


      }
      // Keep the painted ground at the edges of the beds, with deeper furrows where watered.
      const bedHeight=Math.ceil(world.plots.length/4)+.17;
      this.rect(4.49,10.54,4.02,bedHeight,.19,'#80633f');
      this.rect(4.54,10.57,3.92,bedHeight-.11,.15,'#9d7c4e');
      for(let i=0;i<world.plots.length;i++){
        const plot=world.plots[i],{x,y}=plot,watered=Boolean(plot.wateredAt);
        this.rect(x-.42,y-.38,.84,.76,.15,watered?'#5d4733':'#78583a');
        g.strokeStyle=watered?'#8a6946':'#ae8856';
        g.lineWidth=.037;
        g.lineCap='round';
        for(const dy of [-.19,0,.19]){
          g.beginPath();g.moveTo(x-.29,y+dy+.024);g.quadraticCurveTo(x,y+dy-.043,x+.29,y+dy);g.stroke();
        }
        if(plot.crop)scene.push({key:'crop:'+i,depth:plot.y+.12,bounds:{x:plot.x-.52,y:plot.y-.97,width:1.04,height:1.16},draw:()=>this.crop(plot,serverTime)});
      }
      scene.push({key:'workbench',depth:WORKBENCH.y+.3,bounds:{x:WORKBENCH.x-1.3,y:WORKBENCH.y-1.66,width:upgrade(world,'tools')?3.24:2.6,height:2},cutaway:true,draw:()=>this.workbench(world)});
      if(upgrade(world,'greenhouse'))scene.push({key:'seed-bed',depth:SEED_BED.y+.16,bounds:{x:SEED_BED.x-1.1,y:SEED_BED.y-1.05,width:2.2,height:1.22},cutaway:true,draw:()=>world.villageSpaces?this.seedBed():this.flowerHouse(SEED_BED.x,SEED_BED.y)});
      if(world.house.level&&world.villageSpaces)for(const id of SPACE_IDS){
        const {x,y}=spaceEntrance(world,id);
        scene.push({key:id,depth:y-.31,bounds:id==='flower-house'?{x:x-1.76,y:y-3.78,width:3.57,height:4.08}:{x:x-1.64,y:y-3.1,width:3.28,height:2.82},cutaway:true,draw:()=>this.spaceFront(world,id)});
      }
      if(upgrade(world,'irrigation'))for(const {x,y} of SPRINKLERS)scene.push({key:'sprinkler:'+x,depth:y+.14,draw:()=>this.sprinkler(x,y)});
      const project=world.progress?.project;if(project?.id==='house')scene.push({key:'foundation',depth:SITES[project.site].y+4.2,draw:()=>this.foundation(project)});
      for(const node of NODES)scene.push({key:'resource:'+node.id,depth:node.y+.2,bounds:{x:node.x-.8,y:node.y-1.25,width:1.6,height:1.6},draw:()=>this.resource(node,(world.nodes[node.id]||0)>serverTime)});
      scene.push({key:'shop',depth:SHOP.y+.65,bounds:{x:SHOP.x-1.3,y:SHOP.y-1.9,width:2.6,height:2.6},cutaway:true,draw:()=>{
        if(this.garden.complete&&this.garden.naturalWidth){const sw=this.garden.naturalWidth/2,sh=this.garden.naturalHeight/2;this.g.drawImage(this.garden,sw,sh,sw,sh,SHOP.x-1.3,SHOP.y-1.9,2.6,2.6);}else this.rect(SHOP.x-.8,SHOP.y-.45,1.6,.9,.08,p.wood,p['wood-dark']);

      }});
      scene.push({key:'bench',depth:BENCH.y+.25,bounds:{x:BENCH.x-1.4,y:BENCH.y-1.65,width:3.4,height:1.9},cutaway:true,draw:()=>{
        if(this.bench.complete&&this.bench.naturalWidth){const width=3.4,height=width*this.bench.naturalHeight/this.bench.naturalWidth;this.g.drawImage(this.bench,BENCH.x+.3-width/2,BENCH.y+.25-height,width,height);}
        else {this.rect(BENCH.x-.8,BENCH.y-.4,2.3,.8,.08,p.wood,p['wood-dark']);for(let i=0;i<3;i++)this.rect(BENCH.x-.7,BENCH.y-.3+i*.2,2.1,.1,.02,p.path);}

      }});
      if(world.house.level){const s=SITES[world.house.site];scene.push({key:'house',depth:s.y+4.25,bounds:{x:s.x-.5,y:s.y-1.25,width:6,height:5.7},cutaway:true,draw:()=>this.house(world)});}
    }
    const fishing=this.fishingMotion.sample(world,time,serverTime,this.reduced);
    // Reserve the final float and its bite cue even during the casting animation.
    const landing=fishing.casts.find(c=>c.id===actor)?.target;
    this.floatRect=landing&&{x:tx+(landing.x-1.55)*scale,y:ty+(landing.y-1)*scale,width:3.1*scale,height:1.45*scale};
    const zone=me?.zone||'outside';
    const players=Object.entries(world.players).filter(([,player])=>player.zone===zone&&!player.spectator),poses=new Map();
    const swings=this.hammerMotion.frame(time,zone);
    this.playerRects=players.map(([,player])=>({x:tx+(player.x-.6)*scale,y:ty+(player.y-1.5)*scale,width:1.2*scale,height:2.15*scale}));
    for(const [id,player] of players){
      const cast=fishing.casts.find(c=>c.id===id),swing=swings.find(event=>event.actor===id),hit=swings.find(event=>event.target===id);
      const body=cast?{...player,heading:cast.heading}:player;
      const walk=this.walkMotion.sample(id,player,time,this.reduced);
      const hammer=swing?hammerPose(body,swing.heading,time-swing.started,this.reduced):null;
      const action=cast?{...cast,kind:'fishing'}:hammer?{...hammer,kind:'hammer',heading:swing.heading,age:time-swing.started}:null;
      const basePose=hit?squashPose(walk,time-hit.started,this.reduced):walk;
      const pose=action?{...basePose,rotation:basePose.rotation+(action.lean||0)}:basePose;
      if(cast)cast.renderTip=posePoint(cast.tip,body,pose);
      poses.set(id,{body,pose,action});
      scene.push({key:'player:'+id,depth:player.y+.13,bounds:playerBounds(player),draw:()=>{
        this.bunny(body,id,1,false,time,pose,true,action);
        if(hit)drawHammerImpact(g,body,time-hit.started,this.reduced);
      }});
    }
    const faded=new Set(me?occluders(me,scene,actor).filter(item=>item.cutaway):[]);
    for(const item of scene.sort(compareDepth)){g.save();if(faded.has(item))g.globalAlpha=.42;item.draw();g.restore();}
    for(const [id,player] of players){const {body,pose,action}=poses.get(id);this.contour(body,id,pose,occluders(player,scene,id),time,action);}
    if(destination)this.destinationMark(destination);
    else if(!me&&selected?.x!=null)this.destinationMark({x:selected.x,y:selected.y+.44});
    this.interactionActor=actor;
    this.hitTargets=worldTargets(world,actor).filter(t=>t.kind!=='fish').map(t=>this.interactionShape(world,t,scene,serverTime)).filter(Boolean);
    this.interactionRect=null;
    if(this.interactionTarget&&!arranging){
      const shape=this.interactionShape(world,this.interactionTarget,scene,serverTime);
      if(shape){this.interactionOutline ||= new InteractionOutline();this.interactionRect=this.interactionOutline.draw(this,shape,targetKey(this.interactionTarget)+':'+world.revision+':'+interactionArtRevision+':'+JSON.stringify(this.interactionTarget.item||null)+':'+(['plot','flower-bed'].includes(this.interactionTarget.kind)?Math.floor(serverTime/1000):0));}
    }
    this.overlapMarkers(players,actor);
    if(arranging)this.placementOutline(placement);
    if(!inside&&!space){this.collectionFeedback(time);this.farmFeedback(time);this.fishing(fishing);}
    g.restore();
  }
}
