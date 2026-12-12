// Run with Node + ImageMagick 7. All samples are analytic, in tile space.
// Baking once keeps the fractal noise, growth rings and weave out of the game loop.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const out = fileURLToPath(new URL('../assets/rabbit-village/cottage-v5/', import.meta.url));
const tau = Math.PI * 2;
const fract = x => x - Math.floor(x);
const mix = (a,b,f) => a + (b-a)*f;
const fade = x => x*x*(3-2*x);
const clamp = x => Math.max(0,Math.min(1,x));
function hash(x,y) {
  let v = Math.imul(x,4238593) ^ Math.imul(y,17359631) ^ 147129;
  v = Math.imul(v ^ (v >>> 16), 0x7feb352d);
  v = Math.imul(v ^ (v >>> 15), 0x846ca68b);
  return ((v ^ (v >>> 16)) | 0) / 2147483648;
}
function noise(x,y,n,m=n) {
  x=fract(x)*n; y=fract(y)*m;
  const i=Math.floor(x), j=Math.floor(y), k=(i+1)%n, l=(j+1)%m;
  const u=fade(x-i), v=fade(y-j);
  return mix(mix(hash(i,j),hash(k,j),u),mix(hash(i,l),hash(k,l),u),v);
}

// Oak in quarter-sawn boards. Warp the grain around small closed knots, then
// add annual rings, stretched pores and rays at three different scales.
function oak(u,v,floor) {
  let tone=0, joint=0, round=0;
  if(floor) {
    const row=Math.floor(v*8), offset=hash(row,82)*.36;
    const board=Math.floor(fract(u+offset)*2);
    const distance=Math.min(Math.abs(fract(v*8+.5)-.5)*80, Math.abs(fract((u+offset)*2+.5)-.5)*512);
    joint=1-fade(clamp(distance/1.28));
    round=1-fade(clamp(distance/3.2));
    tone=hash(row,board)*.064;
    u+=hash(row,board+8);
    v+=hash(row,board+31);
  }
  const dx=fract(u+.19)-.5, dy=fract(v+.37)-.5;
  const r=Math.sqrt(dx*dx*4+(dy+.006*noise(u,v,14,22))**2*10);
  const knot=Math.exp(-r*r*155);
  const waves=v+dy*knot*.95+.037*noise(u,v,2,4)+.009*noise(u,v,5,8)+.002*noise(u,v,12,16);
  const ring=fract(waves*23+noise(u,waves,3,10)*.8+.05*noise(u,waves,12,80));
  const late=Math.exp(-((ring-.76)**2)*86);
  const pore=noise(u,waves,36,290)*.068+noise(u,waves,10,115)*.052+noise(u,waves,80,420)*.045;
  const growth=.055*noise(u,waves,4,29)+.035*Math.sin(ring*tau)-.083*late;
  const grain=growth+pore-.205*knot*(.85+.36*Math.sin(r*276));
  const t=.899+.74*grain+tone+.015*noise(u,v,150)-.34*joint-.038*round;
  return [t+.05,t,t-.052,.59+grain*.58-.25*round-.18*joint,.56-grain*.63+joint*.23];
}

function flax(x,y) {
  const u=x*98+.13*noise(x,y,35,7), v=y*98+.12*noise(x,y,8,45);
  const warp=Math.sin(u*tau), weft=Math.sin(v*tau);
  const over=.5+.5*Math.sin(u*Math.PI)*Math.sin(v*Math.PI);
  const thread=mix(warp,weft,over);
  const slub=.047*noise(x,y,105,5)+.034*noise(x,y,5,90)+.026*noise(x,y,9);
  const fiber=.035*noise(x,y,417);
  const t=.932+slub+fiber+thread*.055;
  return [t+.012,t,t-.01,.5+.24*thread+slub+fiber,.91+slub+fiber];
}

function lime(x,y) {
  const wash=.043*noise(x,y,3)+.022*noise(x,y,11)+.023*noise(x,y,48);
  const pores=.04*noise(x,y,160)+.07*noise(x,y,352);
  const t=.939+wash+.35*pores;
  return [t+.011,t,t-.01,.5+3*pores+wash,.95+pores];
}

function bake(name,w,h,surface) {
  const rgb=new Uint8ClampedArray(w*h*3), data=new Uint8ClampedArray(w*h*3);
  for(let y=0,i=0;y<h;y++) for(let x=0;x<w;x++,i+=3) {
    const [r,g,b,height,roughness]=surface((x+.5)/w,(y+.5)/h);
    rgb[i]=r*255; rgb[i+1]=g*255; rgb[i+2]=b*255;
    data[i]=height*255; data[i+1]=roughness*255; data[i+2]=height*255;
  }
  // Red height + green roughness share a texture. Duplicate height into blue
  // so the high-frequency relief also survives lossy chroma subsampling.
  for(const [suffix,input] of [['',rgb],['-relief',data]]) {
    execFileSync('magick',['-size',w+'x'+h,'-depth','8','rgb:-','-strip','-quality','91',out+name+suffix+'.webp'],{input});
  }
}
bake('boards',1024,640,(u,v)=>oak(u,v,true));
bake('oak',768,384,(u,v)=>oak(u,v,false));
bake('linen',512,512,flax);
bake('plaster',512,512,lime);
