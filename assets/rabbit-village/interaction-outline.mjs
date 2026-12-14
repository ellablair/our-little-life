// Cache a crisp silhouette, using the same painter as the visible object.
export class InteractionOutline {
  signature='';
  draw(renderer,shape,signature) {
    const main=renderer.g,{scale,x,y}=renderer.transform,b=shape.bounds;
    const density=Math.min(scale,640/Math.max(b.width,b.height)),pad=8/density;
    if(this.signature!==signature+':'+Math.round(scale)) {
      this.signature=signature+':'+Math.round(scale);
      this.mask ||= document.createElement('canvas');this.edge ||= document.createElement('canvas');
      const width=Math.ceil((b.width+2*pad)*density),height=Math.ceil((b.height+2*pad)*density);
      this.mask.width=this.edge.width=width;this.mask.height=this.edge.height=height;
      const ctx=this.mask.getContext('2d',{willReadFrequently:true}),out=this.edge.getContext('2d');
      ctx.setTransform(density,0,0,density,(-b.x+pad)*density,(-b.y+pad)*density);
      renderer.g=ctx;
      try{shape.draw();}finally{renderer.g=main;}
      ctx.resetTransform();
      const pixels=ctx.getImageData(0,0,width,height);
      for(let i=0;i<pixels.data.length;i+=4)pixels.data[i+3]=pixels.data[i+3]>110?255:0;
      ctx.putImageData(pixels,0,0);
      const ring=(radius,color)=>{
        for(let i=0;i<12;i++){const angle=i*Math.PI/6;out.drawImage(this.mask,Math.cos(angle)*radius,Math.sin(angle)*radius);}
        out.globalCompositeOperation='source-in';out.fillStyle=color;out.fillRect(0,0,width,height);out.globalCompositeOperation='source-over';
      };
      ring(4*density/scale,'#35513b');
      const inner=this.inner ||= document.createElement('canvas');inner.width=width;inner.height=height;
      const ink=inner.getContext('2d');
      for(let i=0;i<12;i++){const angle=i*Math.PI/6;ink.drawImage(this.mask,Math.cos(angle)*2.5*density/scale,Math.sin(angle)*2.5*density/scale);}
      ink.globalCompositeOperation='source-in';ink.fillStyle='#fff3bf';ink.fillRect(0,0,width,height);
      out.drawImage(inner,0,0);out.globalCompositeOperation='destination-out';out.drawImage(this.mask,0,0);
    }
    main.save();if(shape.clip){main.beginPath();main.arc(shape.clip.x,shape.clip.y,shape.clip.radius,0,Math.PI*2);main.clip();}main.globalAlpha=1;main.drawImage(this.edge,b.x-pad,b.y-pad,b.width+2*pad,b.height+2*pad);main.restore();
    const hit=shape.hitBounds||b;
    return {x:x+hit.x*scale,y:y+hit.y*scale,width:hit.width*scale,height:hit.height*scale};
  }
}

// Derive the shoreline from the painted terrain, then fill enclosed lily-pad holes.
export function lakeSilhouette(terrain) {
  if(!terrain.naturalWidth)return null;
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=448;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(terrain,20/32*terrain.naturalWidth,4.5/22*terrain.naturalHeight,12/32*terrain.naturalWidth,14/22*terrain.naturalHeight,0,0,384,448);
  const data=ctx.getImageData(0,0,384,448),mask=new Uint8Array(384*448),queue=[];
  for(let i=0;i<mask.length;i++){const r=data.data[i*4],g=data.data[i*4+1],b=data.data[i*4+2];mask[i]=g>r*1.2&&b>g*.63?1:0;}
  let seed=224*384+192;
  if(!mask[seed])for(let i=0;i<mask.length;i++)if(mask[i]&&Math.abs(i%384-192)<10&&Math.abs(Math.floor(i/384)-224)<10){seed=i;break;}
  queue.push(seed);const water=new Uint8Array(mask.length);water[seed]=1;
  for(let at=0;at<queue.length;at++){
    const i=queue[at],x=i%384;
    for(const n of [x?i-1:-1,x<383?i+1:-1,i-384,i+384])if(n>=0&&n<mask.length&&mask[n]&&!water[n]){water[n]=1;queue.push(n);}
  }
  queue.length=0;const outside=new Uint8Array(mask.length);
  for(let i=0;i<mask.length;i++)if((i<384||i>=mask.length-384||i%384===0||i%384===383)&&!water[i]){outside[i]=1;queue.push(i);}
  for(let at=0;at<queue.length;at++){
    const i=queue[at],x=i%384;
    for(const n of [x?i-1:-1,x<383?i+1:-1,i-384,i+384])if(n>=0&&n<mask.length&&!water[n]&&!outside[n]){outside[n]=1;queue.push(n);}
  }
  for(let i=0;i<mask.length;i++)data.data[i*4+3]=outside[i]?0:255;
  ctx.putImageData(data,0,0);
  const smooth=document.createElement('canvas');smooth.width=canvas.width;smooth.height=canvas.height;
  const out=smooth.getContext('2d',{willReadFrequently:true});out.filter='blur(6px)';out.drawImage(canvas,0,0);out.filter='none';
  const edge=out.getImageData(0,0,canvas.width,canvas.height);
  for(let i=3;i<edge.data.length;i+=4)edge.data[i]=edge.data[i]>120?255:0;
  out.putImageData(edge,0,0);return smooth;
}
