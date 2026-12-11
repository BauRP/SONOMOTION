// Original offline reference raster examples, no dependencies or sound.
import {wind,water,stage,pattern} from './scene-geometry.mjs';
import {musicDevice} from './physical-motion.mjs';
import {phraseFrame} from './environment-geometry.mjs';
export const motionModes={F05:['light','particles','reveal','paletteMix','opacity'],F06:['vinyl','needle','cassette','reels','meter','speaker','keys','string','drum'],F16:['grass','canopy','flag','leaf','petal','paper'],F20:['stream','fall','vortex','fountain','crown','step','wall','edge'],F26:['fan','cross','plane','chase','strobe','curtain','disco'],F84:['spiral','fractal','kaleidoscope','mandala','moire','interference','lissajous','chladni','voronoi','rings']};
const tau=2*Math.PI,sat=x=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0)),fract=x=>x-Math.floor(x),rand=x=>fract(Math.sin(x*127.1+311.7)*43758.5453);
function raster(w,h){if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||w*h>262144)throw RangeError('raster size');const out=new Uint8ClampedArray(w*h*4);
 const pixel=(x,y,c,a=1)=>{if(x<0||x>=w||y<0||y>=h||a<=0)return;const k=(y*w+x)*4,sa=sat(a),da=out[k+3]/255,oa=sa+da*(1-sa);if(Math.round(255*oa)===0)return;for(let j=0;j<3;j++)out[k+j]=(c[j]*sa+out[k+j]*da*(1-sa))/oa;out[k+3]=255*oa;};
 const disc=(x,y,r,c,a=1)=>{if(![x,y,r,a].every(Number.isFinite)||r<=0||a<=0)return;const px=x*(w-1),py=y*(h-1),pr=Math.max(.8,r*Math.min(w,h));for(let j=Math.max(0,Math.floor(py-pr));j<=Math.min(h-1,Math.ceil(py+pr));j++)for(let i=Math.max(0,Math.floor(px-pr));i<=Math.min(w-1,Math.ceil(px+pr));i++){const d=Math.hypot(i-px,j-py)/pr;if(d<=1)pixel(i,j,c,a*(1-.35*d));}};
 const line=(a,b,c,alpha=1,r=.004)=>{const n=Math.max(1,Math.min(2048,Math.ceil(Math.hypot((b[0]-a[0])*w,(b[1]-a[1])*h))));for(let i=0;i<=n;i++)disc(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,r,c,alpha);};
 const curve=(fn,c,a=1,r=.004,n=48)=>{let p=fn(0);for(let i=1;i<=n;i++){const q=fn(i/n);line(p,q,c,a,r);p=q;}};
 const ring=(x,y,r,c,a=1,phase=0)=>curve(u=>[x+r*Math.cos(tau*u+phase),y+r*Math.sin(tau*u+phase)],c,a,.004,64);
 const field=fn=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++){const q=fn(x/Math.max(1,w-1),y/Math.max(1,h-1),x,y);pixel(x,y,q[0],q[1]);}};
 return {out,pixel,disc,line,curve,ring,field};
}
const gold=[255,195,90],cyan=[65,190,255],white=[235,245,255],pink=[245,95,175],green=[90,200,120];
export function renderMotion(group,mode,w,h,{time=0,seed=0,level=.7,wave=.3,beat=.6,frequency=2,rpm=33.333,rgba,sections,energy=1,allowStrobe=false}={}){
 if(!motionModes[group]?.includes(mode)||![time,seed,level,wave,beat,frequency,rpm,energy].every(Number.isFinite)||frequency<0||rpm<0)throw RangeError('motion input');
 const {out,disc,line,curve,ring,field}=raster(w,h);
 if(group==='F05'){
  if(!(rgba instanceof Uint8ClampedArray)||rgba.length!==out.length||!Array.isArray(sections)||sections.length>2048||!sections.every((s,i)=>s&&Number.isFinite(s.start)&&Number.isFinite(s.end)&&s.end>s.start&&(!i||s.start>=sections[i-1].end)&&['build','drop','verse','chorus','pause'].includes(s.kind)))throw RangeError('phrase inputs');
  const p=phraseFrame(time,sections,energy);
  for(let i=0;i<w*h;i++){const k=i*4,x=(i%w)/Math.max(1,w-1);if(mode==='reveal'&&(p.reveal===0||x>p.reveal))continue;const gain=mode==='light'?.2+.8*p.light:1,m=mode==='paletteMix'?p.paletteMix:0,alpha=mode==='opacity'?p.opacity:1;out[k+3]=rgba[k+3]*alpha;if(!out[k+3])continue;out[k]=gain*(rgba[k]*(1-m)+rgba[k+2]*m);out[k+1]=gain*rgba[k+1];out[k+2]=gain*(rgba[k+2]*(1-m)+rgba[k]*m);}
  if(mode==='particles')for(let i=0;i<p.particles;i++)disc(.05+.9*rand(i+seed),.05+.9*rand(i+seed+173),.01,gold,.9);
 }else if(group==='F06'){
  const q=musicDevice(mode,time,{level:sat(level),wave:Math.max(-1,Math.min(1,wave)),beat:sat(beat),frequency,rpm});
  if(mode==='vinyl'){disc(.5,.5,.34,[35,38,50]);for(let i=1;i<=8;i++)ring(.5,.5,.11+i*.026,[120,125,140],.7);disc(.5,.5,.10,pink);line([.5,.5],[.5+.31*Math.cos(q.angle),.5+.31*Math.sin(q.angle)],gold,1,.006);ring(.5,.5,q.grooveRadius*.32,white,.7);}
  else if(mode==='needle'){const p=[.79,.19],tip=[.79+.48*Math.sin(q.pivot),.19+.48*Math.cos(q.pivot)+q.vibration];ring(.5,.5,.3,[85,90,110]);line(p,tip,white,1,.012);disc(...tip,.018,gold);}
  else if(mode==='cassette'||mode==='reels'){const xs=[.27,.73],rs=[q.feedRadius*.17,q.takeRadius*.17],p=sat(time/180),total=mode==='cassette'?1.2:1;for(let i=0;i<2;i++){const r=rs[i],angle=(i===0?Math.sqrt(.04+total)-Math.sqrt(.04+total*(1-p)):Math.sqrt(.04+total*p)-.2)*360*q.tapeSpeed/total;disc(xs[i],.45,r,[55,60,75]);ring(xs[i],.45,r,gold);for(let j=0;j<5;j++)line([xs[i],.45],[xs[i]+r*Math.cos(angle+j*tau/5),.45+r*Math.sin(angle+j*tau/5)],white,1,.007);}line([xs[0],.45+rs[0]],[.4,.74],pink);line([.4,.74],[.6,.74],pink);line([.6,.74],[xs[1],.45+rs[1]],pink);}
  else if(mode==='meter'){curve(u=>[.5+.32*Math.sin(-1.1+2.2*u),.77-.32*Math.cos(-1.1+2.2*u)],gold);line([.5,.77],[.5+.29*Math.sin(q.angle),.77-.29*Math.cos(q.angle)],white,1,.009);disc(.5,.77,.025,pink);}
  else if(mode==='speaker'){for(let i=0;i<5;i++)ring(.5,.5+q.offset,(.1+i*.055)*q.coneScale, i%2?cyan:white,.9);disc(.5,.5+q.offset,.06,[50,75,105]);}
  else if(mode==='keys'){for(let i=0;i<8;i++){const x=.12+i*.105,y=.33+(i===3?q.depth:q.returnDepth);for(let j=0;j<9;j++)line([x+j*.009,y],[x+j*.009,y+.34],i===3?gold:white,.8,.004);}}
  else if(mode==='string')curve(u=>[.1+.8*u,.5+q.points[Math.round(u*32)][1]*3],gold,1,.005,32);
  else for(let i=0;i<q.radial.length;i++){const [r,z]=q.radial[i];ring(.5,.5+z,r*.34+.005,cyan,.8);}
 }else if(group==='F16'){
  if(['grass','canopy','flag'].includes(mode)){for(let i=0;i<(mode==='flag'?10:12);i++)curve(u=>{const p=wind(mode,time,u,seed+i*.23);return mode==='flag'?[.15+.68*p[0],.21+i*.052+p[1]]:[.1+i*.07+p[0],.88+.54*p[1]];},mode==='flag'?pink:green,.9,.006);}
  else for(let i=0;i<32;i++){const [x,y,a]=wind(mode,time,i/31,seed+i*.17),r=mode==='paper'?.028:.018;curve(u=>{const q=u*tau,c=Math.cos(a),s=Math.sin(a),dx=r*Math.cos(q),dy=r*.45*Math.sin(q);return [x+dx*c-dy*s,y+dx*s+dy*c];},mode==='leaf'?green:mode==='petal'?pink:white,1,.004,16);}
 }else if(group==='F20'){
  for(let i=0;i<96;i++){const u=i/95,p=water(mode,time,u,seed+i%11),q=water(mode,time-.035,u,seed+i%11);const x=p[0],y=p[1]-(mode==='crown'||mode==='step'?p[2]*.25:0),X=q[0],Y=q[1]-(mode==='crown'||mode==='step'?q[2]*.25:0);if(Math.hypot(x-X,y-Y)<.16)line([X,Y],[x,y],cyan,.65,.006);disc(x,y,mode==='edge'?p[2]:.009,white,mode==='edge'?p[3]:.75);}
 }else if(group==='F26'){
  if(mode==='strobe'&&allowStrobe!==true)return out;
  if(mode==='strobe'){const q=stage(mode,time,.5);field(()=>[white,q.intensity*.7]);}
  else if(['fan','cross','plane'].includes(mode)){for(let i=0;i<17;i++){const q=stage(mode,time,i/16),x=.5+.8*Math.sin(q.angle);line([.5,.94],[x,.05],i%2?cyan:pink,q.intensity*.45,mode==='plane'?.013:.006);}}
  else for(let i=0;i<24;i++){const q=stage(mode,time,i/23);if(mode==='disco')disc(q.x,q.y,.023,gold,q.intensity);else if(mode==='curtain')line([q.position,.05],[q.position,.94],cyan,q.intensity,.008);else disc(.06+.88*i/23,.5,.026,pink,q.intensity);}
 }else{
  if(mode==='lissajous')curve(u=>{const p=pattern(mode,0,0,u*tau+time);return [.5+.35*p[0],.5+.35*p[1]];},cyan,1,.005,180);
  else field((x,y)=>{const p=pattern(mode,(x-.5)*2,(y-.5)*2,time),v=mode==='voronoi'?sat(p.edge*12):sat(p);return [[40+180*v,30+140*v,90+165*v],1];});
 }
 return out;
}
