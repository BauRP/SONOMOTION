import {Vector3,Quaternion,Matrix4} from './three.core.min.js';
// Original collection 62–81. Independently addressed illustrated sprite cells,
// pure absolute-time motion and shared deterministic preview/export rendering.
import {TILE_BOUNDS} from './expansion_tiles.js';
const PI=Math.PI,TAU=2*PI,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,f)=>a+(b-a)*f,frac=v=>v-Math.floor(v),seed=i=>frac(Math.sin(i*127.1+311.7)*43758.5453123),smooth=(a,b,v)=>{const f=clamp((v-a)/(b-a));return f*f*(3-2*f);},wind=(t,i=0)=>.65*Math.sin(t*.79+i*1.7)+.35*Math.sin(t*1.37+i*.81),safe=v=>Number.isFinite(v)?v:0;
export const EXPANSION_SCENES=Object.freeze([
 ['62-clay-lofi','clayLofi','retro','62 · Уютный лоу-фай','62 · Cozy lo-fi','62 · Жайлы лоу-фай',['bg','floor','atlas','fx','sticks','hill']],
 ['63-neon-wanderer','neonWanderer','neon','63 · Неоновый странник','63 · Neon wanderer','63 · Неон саяхатшысы',['bg','facade','floor','atlas','gate','tubes','figure','sleeve']],
 ['64-sakura-night','sakuraNight','japan','64 · Лунная сакура','64 · Moonlit sakura','64 · Айлы сакура',['bg','floor','atlas','fx','trunk','moon-rays']],
 ['65-amber-turntable','amberTurntable','retro','65 · Янтарный винил','65 · Amber vinyl','65 · Кәріптас винилі',['bg','atlas','record','fire']],
 ['66-blue-speaker','blueSpeaker','tech','66 · Синий бас','66 · Blue bass','66 · Көк бас',['bg','atlas','fx','vapour','shards','rays']],
 ['67-monochrome-rain','monochromeRain','retro','67 · Чёрно-белый дождь','67 · Monochrome rain','67 · Ақ-қара жаңбыр',['bg','facade','floor','atlas','walker','silver']],
 ['68-amber-owl','amberOwl','nature','68 · Янтарная сова','68 · Amber owl','68 · Кәріптас үкі',['bg','atlas','face','chest','embers','eyes']],
 ['69-pigment-tide','pigmentTide','characters','69 · Прилив красок','69 · Pigment tide','69 · Бояу толқыны',['bg','brush','figure','sleeve']],
 ['70-smoke-circle','smokeCircle','abstract','70 · Дымовой резонанс','70 · Smoke resonance','70 · Түтін жаңғырығы',['bg','fx','atlas','jets']],
 ['71-palm-sunset','palmSunset','retro','71 · Пальмовый ретро-закат','71 · Palm retro sunset','71 · Пальмалы ретро күнбатуы',['bg','floor','atlas','sun','city','beams']],
 ['72-neon-piano','neonPiano','tech','72 · Неоновая симфония','72 · Neon symphony','72 · Неон симфониясы',['bg','keys','atlas','logo','pipes']],
 ['73-ink-dragon','inkDragon','japan','73 · Дракон тушью','73 · Ink dragon','73 · Сиялы айдаһар',['bg','atlas','logo','neck','tail','seal','strokes']],
 ['74-desert-resonance','desertResonance','fantasy','74 · Резонанс пустыни','74 · Desert resonance','74 · Шөл жаңғырығы',['bg','atlas','logo','stone','lava']],
 ['75-cellular-wave','cellularWave','abstract','75 · Переливы клеток','75 · Cellular wave','75 · Жасуша толқыны',['bg','atlas','logo','orb','prism']],
 ['76-mobius-loop','mobiusLoop','abstract','76 · Лента Мёбиуса','76 · Möbius loop','76 · Мёбиус таспасы',['bg','floor','atlas','fx','logo','gold']],
 ['77-ballet-light','balletLight','characters','77 · Балет света','77 · Ballet of light','77 · Жарық балеті',['bg','rig','atlas','fx','skirt']],
 ['78-lightning-wave','lightningWave','nature','78 · Волна молний','78 · Lightning wave','78 · Найзағай толқыны',['bg','atlas','logo']],
 ['79-retro-mountains','retroMountains','nature','79 · Закат над горами','79 · Mountain sunset','79 · Таулы күнбатуы',['bg','floor','atlas','logo','ridge']],
 ['80-dashboard-pulse','dashboardPulse','tech','80 · Пульс приборной панели','80 · Dashboard pulse','80 · Аспаптар панелі',['bg','atlas']],
 ['81-vinyl-spectrum','vinylSpectrum','retro','81 · Виниловый спектр','81 · Vinyl spectrum','81 · Винил спектрі',['bg','atlas','logo']]
].map(([id,scene,category,ru,en,kk,parts])=>Object.freeze({id,scene,category,ru,en,kk,parts:Object.freeze(parts),assets:Object.freeze([...parts.map(p=>id+'-'+p+'.webp'),id+'-poster.webp'])})));
export const EXPANSION_COUNTS=Object.freeze({
 '62-clay-lofi':{atlas:4,fx:5,sticks:5},'63-neon-wanderer':{atlas:9,facade:2,tubes:10},'64-sakura-night':{atlas:6,fx:5,'moon-rays':10},'65-amber-turntable':{atlas:3,fire:10},'66-blue-speaker':{atlas:8,fx:5,vapour:6,shards:9,rays:10},'67-monochrome-rain':{atlas:4,facade:2,silver:10},'68-amber-owl':{atlas:6,embers:10},'69-pigment-tide':{brush:10},'70-smoke-circle':{atlas:1,fx:30,jets:10},'71-palm-sunset':{atlas:5,beams:10},'72-neon-piano':{atlas:6,keys:20,pipes:10},'73-ink-dragon':{atlas:6,strokes:10},'74-desert-resonance':{atlas:10,lava:9},'75-cellular-wave':{atlas:4,prism:10},'76-mobius-loop':{atlas:1,fx:12,gold:10},'77-ballet-light':{atlas:2,fx:12,rig:12},'78-lightning-wave':{atlas:15},'79-retro-mountains':{atlas:1},'80-dashboard-pulse':{atlas:1},'81-vinyl-spectrum':{atlas:1}
});
function spectrum(s){return Array.from({length:64},(_,i)=>clamp(Math.pow(clamp(safe(s?.bands?.[i])),.72)*(i<14?1.1:i<42?1.25:1.44)));}
function image(im,id,n){const a=im[id+'-'+n+'.webp'];return a&&(a.naturalWidth||a.width)>0?a:null;}
function dim(a){return [a.naturalWidth||a.width,a.naturalHeight||a.height];}
function cover(c,a,w,h,fx=.5,fy=.5){if(!a){c.fillStyle='#07090e';c.fillRect(0,0,w,h);return;}const [iw,ih]=dim(a),s=Math.max(w/iw,h/ih),sw=w/s,sh=h/s;c.drawImage(a,(iw-sw)*fx,(ih-sh)*fy,sw,sh,0,0,w,h);}
function srcRect(id,name,i,a){const b=TILE_BOUNDS[id]?.[name]?.[i];if(b)return b;return [0,0,...dim(a)];}
function cell(c,im,id,name,i,x,y,maxW,maxH,rot=0,alpha=1,ax=.5,ay=.5,flip=false,stretch=false){
 const a=image(im,id,name);if(!a||alpha<=0)return [0,0];const [sx,sy,sw,sh]=srcRect(id,name,i,a),k=Math.min(maxW/sw,maxH/sh),w=stretch?maxW:sw*k,h=stretch?maxH:sh*k;c.save();c.translate(x,y);c.rotate(rot);if(flip)c.scale(-1,1);c.globalAlpha*=clamp(alpha);c.drawImage(a,sx,sy,sw,sh,-w*ax,-h*ay,w,h);c.restore();return [w,h];
}
function getFit(im,id,name,i,maxW,maxH){const a=image(im,id,name);if(!a)return [0,0];const [, ,sw,sh]=srcRect(id,name,i,a),k=Math.min(maxW/sw,maxH/sh);return [sw*k,sh*k];}
function spriteReflection(c,im,id,name,i,x,y,mw,mh,rot=0,alpha=.24){
 c.save();c.translate(0,y);c.scale(1,-.38);cell(c,im,id,name,i,x,0,mw,mh,-rot,alpha,.5,1);c.restore();
}
function glow(c,x,y,r,col,alpha=1){if(r<=0||alpha<=0)return;c.save();c.globalAlpha*=alpha;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'#00000000');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore();}
function ellipse(c,x,y,rx,ry,col,alpha=1){if(rx<=0||ry<=0)return;c.save();c.globalAlpha*=alpha;c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill();c.restore();}

function tube(c,x,y,len,width,color,alpha=1){
 if(len<=0)return;
 c.save();c.lineCap='round';
 for(const [scale,opacity,ink] of [[2.8,.2,color],[1.5,.65,color],[.78,.97,'#fff9f4']]){
  c.strokeStyle=ink;c.globalAlpha=alpha*opacity;c.lineWidth=Math.max(.6,width*scale);
  c.beginPath();c.moveTo(x,y);c.lineTo(x,y-len);c.stroke();
 }
 c.restore();
}
// Trace the reflected light from the same emitter. Neighbouring columns
// sample one wave field. Rough paving breaks up a stationary narrow streak.
// Sample a single surface in scene coordinates. The coloured halo and
// white core use the same facet, independent of the current note height.
function reflectionField(t,u,depth,street,tier){
 const count=street?54:43,dy=depth/count;
 const rows=Array.from({length:count},(_,i)=>{
  const f=i/count,phase=76*f+2.2*Math.sin(17*f);
  const wave=street?seed(210+i)*2-1:Math.sin(phase-1.9*t)+.45*Math.sin(phase*2.9+2.45*t);
  const glint=street?.27+.73*seed(621+i):.56+.4*Math.cos(phase-1.9*t);
  const dx=u*(.001+.014*f)*wave;
  return {dy:i*dy,dx,glint,f,phase:f*30+dx*80/u};
 });
 return (c,x,y,height,width,col,power,skew=0)=>{
  if(height<=0||power<=0)return;
  c.save();c.fillStyle=col;c.globalCompositeOperation='screen';
  const low=tier===2;
  const start=x/u*18;
  for(const row of rows){
   if(row.dy>=height)break;
   const alpha=power*row.glint*(1-row.dy/height)**1.21;
   if(low&&alpha<1/255)continue;
   const g=.5+.5*Math.sin(low?start+row.phase:start+row.f*30+row.dx*80/u);
   const offset=row.dx*(.36+g)+skew*row.dy;
   const breadth=width*(.63+.74*g+row.f*(street?.62:1.79));
   c.globalAlpha=clamp(alpha);
   c.fillRect(x+offset-breadth*.5,y+row.dy,breadth,Math.min(dy*.86+.24,height-row.dy));
  }
  c.restore();
 };
}
function bars(c,L,path,height,color='#baf5ff',width=2,opts={}){
 const {halo=true,mirror=0,min=.8,baseAlpha=1}=opts;c.save();c.lineCap='round';c.beginPath();for(let i=0;i<L.length;i++){const f=i/(L.length-1),p=path(f),l=min+height*L[i]*(p.gain??1),dx=p.dx??0,dy=p.dy??-1;c.moveTo(p.x-dx*l*mirror,p.y-dy*l*mirror);c.lineTo(p.x+dx*l,p.y+dy*l);}
 if(halo){c.globalAlpha=baseAlpha*.16;c.strokeStyle=color;c.lineWidth=width*5;c.stroke();c.globalAlpha=baseAlpha*.40;c.lineWidth=width*2.1;c.stroke();}c.globalAlpha=baseAlpha;c.strokeStyle=color;c.lineWidth=width;c.stroke();c.restore();
}
function straight(c,L,x0,x1,y,h,col,wd,curve=f=>0,opts={}){bars(c,L,f=>({x:lerp(x0,x1,f),y:y+curve(f),gain:.57+.43*Math.sin(PI*f)}),h,col,wd,opts);}
function ring(c,x,y,r,color,wd,alpha=1,start=0,end=TAU){c.save();c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=wd;c.beginPath();c.arc(x,y,r,start,end);c.stroke();c.restore();}
function water(c,a,w,h,t,shore=.66,pulse=0,reflectSource=null){
 if(!a)return;const [iw,ih]=dim(a),ratio=Math.max(w/iw,h/ih),sw=w/ratio,sh=h/ratio,sx=(iw-sw)*.5,sy=(ih-sh)*.54;const d=h*(1-shore),N=24;
 c.save();c.beginPath();c.rect(0,h*shore,w,d);c.clip();
 for(let j=0;j<N;j++){const f=j/N,y=shore*h+f*d,dy=d/N,off=w*(.002+.006*f)*Math.sin(t*2.12+j*.7)*(1+.4*pulse);c.drawImage(a,sx,sy+y/h*sh,sw,Math.min(ih-(sy+y/h*sh),sh*(dy+.8)/h),off-3-Math.abs(off),y,w+6+2*Math.abs(off),dy+.7);}
 c.restore();
}
function renderedFloor(c,a,w,h,t,shore,pulse=0){
 if(!a)return;const [iw,ih]=dim(a),y0=h*shore,d=h-y0,N=24;c.save();c.beginPath();c.rect(0,y0,w,d);c.clip();
 for(let j=0;j<N;j++){const f=j/N,y=y0+f*d,dy=d/N,dx=w*.008*f*Math.sin(t*1.9+j*.55)*(1+pulse*.3);c.globalAlpha=.82*smooth(0,.33,f);c.drawImage(a,0,ih*f,iw,Math.min(ih*(1-f),ih/N+.5),dx-3-Math.abs(dx),y,w+6+2*Math.abs(dx),dy+.8);}c.restore();
}
function ripples(c,w,h,t,shore,col='#b8cdde',alpha=.22){c.save();c.strokeStyle=col;c.lineCap='round';for(let j=0;j<38;j++){const f=seed(j+111),x=w*seed(j+88),y=h*(shore+(1-shore)*f),width=w*(.012+.042*f)*(.4+seed(j+17)),a=.18+.82*Math.sin(t*1.45+j*2.1)**2;c.globalAlpha=alpha*f*a;c.lineWidth=.6+2*f;c.beginPath();c.moveTo(x-width*.5,y);c.lineTo(x+width*.5,y);c.stroke();}c.restore();}
function vignette(c,w,h){const g=c.createRadialGradient(w*.5,h*.49,Math.min(w,h)*.25,w*.5,h*.5,Math.hypot(w,h)*.61);g.addColorStop(0,'#00000000');g.addColorStop(1,'#000000');c.save();c.globalAlpha=.19;c.fillStyle=g;c.fillRect(0,0,w,h);c.restore();}
function logo(c,a,w,h,u){if(!a)return;const d=u*.082,x=w*.043,y=h-d-u*.047;c.drawImage(a,x,y,d,d);}
function drawTitle(c,w,h,u,title,sub,top=true,col='#fff'){c.save();c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;c.font='600 '+Math.round(u*.065)+'px sans-serif';c.fillText(title,w*.5,h*(top?.12:.86),w*.86);c.font='400 '+Math.round(u*.029)+'px sans-serif';c.fillText(sub,w*.5,h*(top?.18:.92),w*.80);c.restore();}
function particles(c,im,id,name,count,t,w,h,baseX,baseY,opts={}){
 const u=Math.min(w,h),{n=32,speed=.14,range=.45,spread=.65,size=.04,alpha=.75,up=true}=opts;
 for(let j=0;j<n;j++){const p=frac(seed(j+71)+t*(speed*(.55+seed(j+33)))),a=smooth(0,.12,p)*(1-smooth(.67,1,p)),x=baseX+(seed(j+4)-.5)*w*spread*p+Math.sin(j+t*1.1)*u*.033*p,y=baseY+(up?-1:1)*h*range*p,sz=u*size*(.50+seed(j+8)*1.5);cell(c,im,id,name,j%count,x,y,sz,sz,wind(t,j)*PI,alpha*a);}
}
function softWarp(c,im,id,name,i,x,y,mw,mh,t,amount,phase=0,alpha=1){
 const a=image(im,id,name);if(!a)return;const [sx,sy,sw,sh]=srcRect(id,name,i,a),[w,h]=getFit(im,id,name,i,mw,mh),N=18;c.save();c.globalAlpha*=alpha;c.translate(x-w/2,y-h/2);
 const off=f=>amount*f*Math.sin(t*1.17+phase+f*2.3);
 for(let j=0;j<N;j++){const f=j/N,dy=h/N,dx=off(f),dx2=off((j+1)/N);c.save();c.transform(1,0,(dx2-dx)/dy,1,dx-f*h*(dx2-dx)/dy,0);c.drawImage(a,sx,sy+f*sh,sw,Math.min(sh-f*sh,sh/N+.12),0,f*h,w,dy+.4);c.restore();}c.restore();
}
function slicedReflection(c,L,x0,x1,y,height,col,width){c.save();c.globalAlpha=.26;bars(c,L,f=>({x:lerp(x0,x1,f),y:y+Math.sin(f*TAU*3)*1.2,dy:1,gain:.55+.45*Math.sin(PI*f)}),height,col,width,{halo:false});c.restore();}
function lightRay(c,x,y,r,col,a){glow(c,x,y,r,col,a);}
// Measured facets of 74-desert-resonance-stone.webp in local coordinates.
// Inset the outer bars from the chipped edge, even on a full-scale signal.
export function desertStem(j,level){
 const f=j/23,x=.18+.66*f;
 const y=.458+.086*Math.sin(f*PI*1.68)-.073*f;
 const power=Math.sin(PI*f)**1.2;
 const height=.019+clamp(level)*(.10+power*(.111+.118*seed(j+6)));
 return {x,y,height};
}
// The source sheet retains a faint matte outside each rock. Cube its
// coverage once on load without reading pixels back from the GPU.
const rockSheets=new WeakMap();
export function desertSheet(ctx,source){
 if(!source)return null;
 if(rockSheets.has(source))return rockSheets.get(source);
 const [w,h]=dim(source);
 const layer=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(w,h):
  typeof document!=='undefined'?document.createElement('canvas'):new ctx.canvas.constructor(w,h);
 layer.width=w;layer.height=h;
 const g=layer.getContext('2d');
 g.drawImage(source,0,0);
 g.globalCompositeOperation='destination-in';
 g.drawImage(source,0,0);g.drawImage(source,0,0);
 rockSheets.set(source,layer);
 return layer;
}
function eventRings(c,x,y,r,t,s,u,color){
 // A looped amplitude is not an onset. Offline and preview supply the same history.
 const events=Array.isArray(s.desertRings)?s.desertRings:[];
 c.save();
 for(const {age,strength} of events){
  for(let j=0;j<3;j++){
   const f=(age-.18*j)/1.24;
   if(f<0||f>=1)continue;
   const radius=r*(.008+.992*f**.84),a=clamp(strength)*smooth(0,.05,f)*(1-smooth(.68,1,f))*(1-.24*j);
   c.beginPath();c.ellipse(x,y,radius,radius*.154,0,0,TAU);
   for(const [width,alpha,ink] of [[.057,.24,color],[.027,.68,color],[.014,.98,'#ff8521'],[.006,1,'#fff4b9']]){
    c.globalAlpha=alpha*a;c.strokeStyle=ink;c.lineWidth=Math.max(.65,width*u);c.stroke();
   }
  }
 }
 c.restore();
}
// Absolute-time preparation, extension, suspension and recovery. This is
// authored for the side-view rig after studying CMU 05_03 (arabesque).
// No capture files or per-frame joint tables are needed during playback.
function movement(t,start,up,hold,down){
 const ease=x=>{const f=clamp(x);return f*f*f*(10+f*(-15+6*f));};
 return ease((t-start)/up)-ease((t-start-up-hold)/down);
}
export function umbrellaAt(at){
   const brace=movement(at%9.2,1.34,.91,1.66,1.21)-movement(at%9.2,5.8,.68,.92,.99);
   return {lean:.015*wind(at,3)+.024*brace,tilt:.072*wind(at,5)+.021*wind(at*2,9)-.062*brace};
}
// Shoulder carries the shaft while the opposite arm trails the torso.
// Use a normalised half-life kernel on a fixed time grid so a paused
// preview and a direct MP4 seek see exactly the same amount of drag.
export function rainRig(t,lean=umbrellaAt(t).lean){
 const balance=movement(t%13,1,1.4,1.7,1.9)-movement(t%13,6.8,1.6,2.1,1.4);
 let sum=0,total=0;
 for(let i=0;i<=12;i++){
  const dt=i/15,weight=2**(-dt/.17);
  sum+=weight*umbrellaAt(t-dt).lean;total+=weight;
 }
 const lag=sum/total-lean,head=.012*wind(t*.82,4),breath=.003*Math.sin(1.86*t);
 const angle=.081*Math.sin(t*1.28-.55)+2.6*lag-.042*balance;
 const cs=Math.cos(angle),sn=Math.sin(angle);
 return (f,u)=>{
  const coat=smooth(.44,.62,f)*(1-smooth(.62,.77,f));
  const arm=(1-smooth(.145,.235,u))*smooth(.25,.37,f)*(1-smooth(.552,.60,f));
  const x=.371*(u-.14),y=f-.334;
  const body=lean*(1-smooth(.375,.84,f))
    +.014*balance*(smooth(.38,.58,f)-smooth(.58,.85,f))
    +head*(1-smooth(.08,.16,f))+1.5*lag*coat;
  const chest=(1-smooth(.54,.8,u))*smooth(.09,.22,f)*(1-smooth(.29,.48,f));
  return [body+arm*(x*(cs-1)-y*sn),breath*chest+arm*(x*sn+y*(cs-1)),
   .042*balance*(1-smooth(.1,.64,f))*(1-smooth(.6,.8,u))+.02*arm*sn];
 };
}
export function owlPose(t){
 const clock=t%14.6;
 const glance=lag=>movement(clock,.62+lag,1.88,.43,1.55)-movement(clock,5.13+lag,1.81,.43,1.51)+.54*movement(clock,10.2+lag,1.04,.53,1.3);
 const shake=movement(clock,8.54,.45,.61,.55)*Math.sin(7.1*(clock-8.54));
 const turn=.84*glance(.19)+.093*Math.sin(.88*t)+.112*shake;
 const nod=movement(clock,3.9,.61,.13,.62)+.72*movement(clock,12.7,.51,.12,.67);
 return {clock,gaze:glance(0),turn,nod,roll:.114*turn+.029*wind(t*.67,4)};
}
export function hoodTilt(t){
 const phase=t%12.4;
 return -.127*movement(phase,.28,1.32,1.04,1.55)+.149*movement(phase,5.04,1.67,.74,1.8)+.036*wind(t,3);
}
// Keep one transparent pose per output canvas. Reuse it for all water strips.
const paintLayers=new WeakMap(),mistLayers=new WeakMap(),nearMistLayers=new WeakMap();
const costumeLayers=new WeakMap();
function paintLayer(ctx,size){
 const w=Math.ceil(1.56*size),h=Math.ceil(1.08*size);
 let layer=paintLayers.get(ctx);
 if(!layer||layer.width!==w||layer.height!==h){
  if(typeof OffscreenCanvas!=='undefined')layer=new OffscreenCanvas(w,h);
  else if(typeof document!=='undefined'){layer=document.createElement('canvas');layer.width=w;layer.height=h;}
  else layer=new ctx.canvas.constructor(w,h);
  paintLayers.set(ctx,layer);
 }
 const g=layer.getContext('2d');
 if(g.reset)g.reset();else g.clearRect(0,0,w,h);
 return layer;
}
// Angles in screen space, relative to the waist. Keep the submerged
// wrist below the surface, even at maximum outward reach.
function paintLean(t){return .049*wind(t,5)+.024*Math.sin(t*1.05);}
function shoulderRise(t,side){
 const q=((t%12.4)+12.4)%12.4;
 return .024*movement(q,side<0?.48:5.23,1.36,.38,2.14)+.005*Math.sin(t*1.32+side);
}
export function pigmentArm(t,side,size=1){
 const phase=((t%12.4)+12.4)%12.4,start=side<0?.75:5.5;
 const sweep=movement(phase,start,1.62,.47,2.13);
 const follow=movement(phase,start+.22,1.54,.54,2.29);
 const a=paintLean(t),bodyH=size;
 const dx=side*size*.63*.43,dy=bodyH*(.635+shoulderRise(t,side));
 const sx=dx*Math.cos(a)+dy*Math.sin(a),sy=dx*Math.sin(a)-dy*Math.cos(a);
 const upper=a+side*(-.028-.19*sweep+.036*Math.sin(t*1.47+side)+.025*wind(t,side));
 const lower=upper+side*(.085-.105*follow+.049*Math.sin(t*1.46+side-.66));
 // The painted sleeve is diagonal in the atlas. Its elbow centre is at
 // 41% / 58% of the cell width, the cuff at 22% / 75%.
 const length=bodyH*.778,elbowX=side*size*.63*.40*.337;
 const ex=sx+elbowX*Math.cos(upper)-length*.47*Math.sin(upper);
 const ey=sy+elbowX*Math.sin(upper)+length*.47*Math.cos(upper);
 const off=side*size*.63*.40*(side<0?.193:.167);
 const contact=ex+ey*Math.tan(lower)+off/Math.cos(lower);
 return {side,sx,sy,upper,lower,ex,ey,elbowX,contact,wristY:ey+off*Math.sin(lower)+length*.518*Math.cos(lower)};
}
// Ten linked phrases, with independent timing for each chain. Angles
// in radians. The planted leg drives the pelvis, then the shoulders.
// Columns: front arm, elbow, back arm, elbow, free thigh, flexion,
// support lean, support flexion, torso, head, duration in seconds.
export const balletSequence=[
 [-1.94,.21,1.26,.17,1.32,.14,-.03,.11,.19,-.14,2.25],
 [-2.53,.35,1.65,.25,1.59,.10,.05,.06,.27,-.23,2.52],
 [-1.63,.62,1.93,.33,1.09,.47,-.09,.29,.12,.05,2.28],
 [-.71,.81,1.06,.45,.824,.26,-.17,.46,-.06,.18,2.64],
 [-1.15,.53,.65,.38,.927,.51,-.08,.33,.03,.12,2.08],
 [-2.21,.41,1.39,.26,1.23,.26,.04,.14,.18,-.11,2.45],
 [-2.68,.26,2.37,.38,1.47,.19,.09,.07,.09,-.21,2.82],
 [-1.79,.22,2.04,.14,1.15,.65,-.01,.21,.23,-.04,2.31],
 [-1.03,.69,1.13,.54,.85,.34,-.14,.39,.05,.16,2.48],
 [-1.49,.28,1.51,.23,.94,.12,-.06,.19,.11,.02,2.13]
];
const dancePeriod=balletSequence.reduce((sum,p)=>sum+p[10],0);
function channel(t,k){
 let q=((t%dancePeriod)+dancePeriod)%dancePeriod,i=0;
 while(i<9&&q>=balletSequence[i][10])q-=balletSequence[i++][10];
 const a=balletSequence[i],b=balletSequence[(i+1)%10],f=q/a[10];
 // Preserve velocity through passing poses, ease to rest at extrema.
 const prev=balletSequence[(i+9)%10],next=balletSequence[(i+2)%10];
 const speed=(p,q)=>(q[k]-p[k])/p[10];
 const tangent=(x,y)=>x*y>0?2*x*y/(x+y):0;
 const v=speed(a,b),v0=tangent(speed(prev,a),v),v1=tangent(v,speed(b,next));
 return a[k]+(b[k]-a[k])*f*f*(3-2*f)+a[10]*f*(1-f)*((1-f)*v0-f*v1);
}
// CMU Graphics Lab 05_03, 05_11 and 93_03. Four low-frequency
// harmonics of upper-arm elevation and elbow flexion per side, in radians.
// Rebuild with references/technical-library/anatomy/arm_cues.py.
const armCues=[
 [-0.0359,0.2493,-0.1247,-0.0024,-0.0292,-0.1304,-0.0307,-0.007,0.0444,-0.0805,-0.0437,-0.0287,-0.0616,0.0427,0.1357,-0.0338],
 [-0.0041,0.2063,-0.0111,0.0721,-0.1111,-0.1454,-0.1002,-0.0345,0.1381,-0.0371,-0.0972,-0.0766,-0.1033,0.0775,0.2284,-0.0129],
 [0.0371,-0.0465,-0.1192,-0.0187,-0.0589,0.0517,0.0974,0.0116,0.0141,-0.035,-0.0147,-0.0086,-0.0015,0.022,-0.0644,0.0144],
 [0.1589,-0.1195,-0.3409,0.1333,-0.2521,0.0512,0.1792,-0.1967,0.165,0.0795,0.0038,0.1669,-0.0552,-0.1302,-0.1067,-0.0777],
 [-0.0682,0.0044,-0.0286,0.0234,0.0025,0.0041,0.0267,-0.0018,-0.0019,0.0033,-0.015,0.0343,0.0152,0.0052,0.0249,0.0251],
 [-0.0711,-0.081,-0.0001,-0.0279,-0.0035,-0.0022,-0.024,0.0018,0.0122,-0.0078,0.0253,0.0301,0.0013,0.012,-0.072,-0.0202],
];
function capturedAccent(pair,side,phase){
 const row=armCues[2*pair+(side<0?1:0)];
 let elevation=0,flexion=0;
 for(let h=1;h<=4;h++){
  const j=4*(h-1),a=phase*h*TAU,co=Math.cos(a),si=Math.sin(a);
  elevation+=co*row[j]+si*row[j+2];flexion+=co*row[j+1]+si*row[j+3];
 }
 return [elevation,flexion];
}
export function balletPose(t){
 // Port de bras: alternate open, rounded and high positions. Sign is
 // determined by the side, never by a difference of delayed arm angles.
 t*=1.24;
 const lean=channel(t+.23,6),flex=channel(t+.15,7);
 const shin=lean+.46*flex,thigh=lean-.54*flex;
 const a=.235*.914,b=.262*.96;
 const hipX=a*Math.sin(thigh)+b*Math.sin(shin),hipY=-a*Math.cos(thigh)-b*Math.cos(shin);
 const torso=channel(t+.08,8)+.012*Math.sin(2.03*t);
 const [right,rf]=capturedAccent(0,1,t/5.8),[left,lf]=capturedAccent(0,-1,t/5.8);
 const lift=channel(t,4),reach=channel(t+.06,0)+.14*Math.sin(t*1.47)-.34*right;
 const back=channel(t-.13,2)+.18*Math.sin(t*1.18-.25)+.30*left;
 return {hipX,hipY,thigh,shin,torso,lift,shinLift:lift-channel(t-.14,5),reach,back,
  frontElbow:reach-clamp(.82*channel(t-.17,1)+.08+.32*rf,.12,.88),
  backElbow:back+clamp(.94*channel(t-.31,3)+.09+.32*lf,.12,.88),
  head:channel(t+.31,9)+.023*Math.sin(1.48*t)+.16*(channel(t+.24,8)-torso),
  frontWrist:.21*Math.sin(1.63*t-.71)+.37*(channel(t-.38,1)-.4),
  backWrist:.17*Math.sin(1.39*t+.26)-.46*(channel(t-.55,3)-.27),
  cloth:channel(t-.38,4)-.54,extension:lift-.54};
}
// Free shin and pointed slipper share the same endpoint used by the floor shadow.
export function balletFoot(p){
 const upper=.245,lower=.28;
 const kx=p.hipX-upper*.914*Math.sin(p.lift),ky=p.hipY+upper*.914*Math.cos(p.lift);
 return {upper,lower,kx,ky,x:kx-lower*.96*Math.sin(p.shinLift),y:ky+lower*.96*Math.cos(p.shinLift)};
}
export function balletArm(p,side){
 const a=side>0?p.reach:p.back,b=side>0?p.frontElbow:p.backElbow;
 // Follow the scapula upward as the upper arm passes shoulder level.
 const lift=smooth(-.55,.95,-Math.cos(a));
 const x=p.hipX+.207*Math.sin(p.torso)+side*(.059-.007*lift)*Math.cos(p.torso);
 const y=p.hipY-.207*Math.cos(p.torso)+.015-.012*lift+side*.061*Math.sin(p.torso);
 const ex=x-.147*.914*Math.sin(a),ey=y+.147*.914*Math.cos(a);
 // Counter-rotate the palm on deep elbow bends without moving the joint.
 const wrist=clamp((side>0?p.frontWrist:p.backWrist)-.085*Math.sin(b-a),-.36,.36);
 const palm=.193*.344,forearm=.193*.57;
 const wx=ex-forearm*Math.sin(b),wy=ey+forearm*Math.cos(b);
 return {a,b,x,y,ex,ey,wx,wy,wrist,tx:wx-palm*Math.sin(b+wrist),ty:wy+palm*Math.cos(b+wrist)};
}
export function createExpansionRenderers({styledCaption}={}){
 return Object.fromEntries(EXPANSION_SCENES.map(e=>[e.scene,(c,w,h,s,t,m,im)=>{
 const id=e.id,A=n=>image(im,id,n),D=(n,i,x,y,mw,mh,...args)=>cell(c,im,id,n,i,x,y,mw,mh,...args),u=Math.min(w,h),narrow=w<h*.90,L=spectrum(s),bass=clamp(safe(s.bass)),mid=clamp(safe(s.mid)),high=clamp(safe(s.high)),beat=clamp(safe(s.beat)),energy=clamp(safe(s.energy)),wd=Math.max(1,u*.0032);t=Math.max(0,t);
 const bg=A('bg');cover(c,bg,w,h,e.scene==='vinylSpectrum'?.045:.5,.54);
 switch(e.scene){
 case 'clayLofi':{
  // Keep the horizon fixed even when a landscape plate is rendered vertically.
  const floor=A('floor'),ground=h*.745;
  if(bg)c.drawImage(bg,0,0,w,ground+1);
  if(floor)c.drawImage(floor,0,ground,w,h-ground);
  const shadow=(x,y,rx,ry,alpha)=>{
   c.save();c.translate(x-rx*.19,y);c.scale(rx,ry);
   const g=c.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,'#3e150a');g.addColorStop(.45,'#5e240fb0');g.addColorStop(1,'#76341400');
   c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  };
  const cloud=wind(t*.58,2);
  const cloudX=w*(.848+.044*cloud),cloudY=h*(.145+.023*wind(t,3));
  ellipse(c,cloudX,cloudY+u*.056,u*.132,u*.018,'#916345',.23);
  glow(c,cloudX-u*.042,cloudY-u*.03,u*.143,'#fff0d7',.27);
  D('atlas',3,w*(.848+.044*cloud),h*(.145+.023*wind(t,3)),u*(.286+.014*cloud),u*(.14-.011*cloud),.035*cloud,1,.5,.5,false,true);
  styledCaption(c,{...m,title:m.title??'Suno Motion'},'title',
   {x:w*.373,y:h*.107,w:w*.39,h:u*.116,size:u*.078,safeInk:true},
   [{font:'sans-serif',weight:900,color:'#ffe2c4'}]);
  // Preserve the sculpted caps while only extending the body of each clay stick.
  const sticks=A('sticks'),step=w*.72/11,base=ground+u*.014;
  const contour=[.067,.25,.247,.35,.54,.89,.718,.62,.43,.23,.089];
  if(sticks)for(let i=0;i<11;i++){
   const x=w*.25+step*(i+.5),lo=Math.floor(i*64/11),hi=Math.floor((i+1)*64/11);
   let peak=0,sum=0;
   for(let k=lo;k<hi;k++){peak=Math.max(peak,L[k]);sum+=L[k]*L[k];}
   const level=.25*peak+.62*Math.sqrt(sum/(hi-lo))+.13*L[lo];
   const power=smooth(.04,.94,level)*.72+.28*peak;
   const height=h*(.092+contour[i]*(.187+.307*power)+.136*power),width=step*1.01;
   const [sx,sy,sw,sh]=TILE_BOUNDS[id].sticks[Math.min(4,Math.floor(i*.46))];
   const cap=Math.round(sw*.6),ch=Math.min(width*.6,height*.8);
   shadow(x,base,width*.83,width*.21,.66);
   c.drawImage(sticks,sx,sy+cap,sw,sh-cap,x-width/2,base-height+ch-.6,width,height-ch+.6);
   c.drawImage(sticks,sx,sy,sw,cap,x-width/2,base-height,width,ch);
  }
  // Warm bounce off the clay bank, fading before the tips.
  const bounce=c.createLinearGradient(0,ground-u*.26,0,ground);
  bounce.addColorStop(0,'#ff945000');bounce.addColorStop(1,'#f25c2357');
  c.fillStyle=bounce;c.fillRect(w*.25,ground-u*.26,step*11,u*.26);
  shadow(w*.73,h*.81,w*.55,u*.048,.54);
  D('hill',0,w*.735,h*.817,w*.98,u*.246,0,1,.5,1,false,true);
  const px=w*(w<=h?.176:.147),py=h*.828,hx=w*.36,hy=h*.954,cx=w*.866,cy=h*.923;
  shadow(px,py,u*.172,u*.039,.84);
  D('atlas',0,px,py,Math.min(w*.303,u*.376),h*.63,.017*wind(t,5),1,.5,1);
  // The arch casts a soft long shadow. Each cup touches the table separately.
  shadow(hx+u*.075,hy-u*.023,u*.396,u*.068,.76);
  for(const side of [-1,1])shadow(hx+side*u*.135,hy-u*.011,u*.11,u*.029,.98);
  D('atlas',1,hx,hy,u*.579,u*.338,.006*wind(t,7),1,.5,1);
  glow(c,hx-u*.147,hy-u*.204,u*.117,'#ffbd70',.21);
  shadow(cx+u*.028,cy,u*.207,u*.055,.48);
  shadow(cx-u*.024,cy-u*.005,u*.112,u*.013,.96);
  ellipse(c,cx-u*.024,cy-u*.006,u*.074,u*.009,'#471c09',.61);
  const [,cupH]=D('atlas',2,cx,cy+u*.008,u*.248,u*.225,0,1,.5,1);
  // Taper the wisps from the lip to the cooler air above the cup.
  c.save();c.lineCap='round';
  for(let j=0;j<5;j++){
   const phase=t*(.262+.022*j)+j*.2;
   for(let n=0;n<12;n++){
    const f=n/12,point=q=>[cx+u*(-.024+.009*(j-2)+(.007+.024*q)*Math.sin(q*8-phase*TAU+j)),cy-cupH*.91-u*q*(.149+.019*j)];
    c.beginPath();c.moveTo(...point(f));c.lineTo(...point(f+1/12));
    c.strokeStyle='#ffefdb';c.lineWidth=u*(.004+.006*f);
    c.globalAlpha=.37*(1-f)*(.5+.5*Math.cos(TAU*(phase-f)));c.stroke();
   }
  }
  c.restore();
  for(let j=0;j<5;j++){
   const f=frac(t*(.26+j*.021)+j*.2),a=smooth(0,.17,f)*(1-smooth(.46,1,f));
   const curl=Math.sin(f*(5+j)+j*1.7)*(.009+.024*f)+wind(t,j)*.037*f;
   // The leading curl expands before the thinner tail leaves the cup.
   const rise=f*(.21+.015*j),angle=wind(t,j)*.27;
   D('fx',j,cx+u*(curl-.023),cy-cupH*.88-u*rise,u*(.055+.123*f),u*(.10+.153*f),angle,a*.91,.5,.87);
   D('fx',(j+2)%5,cx+u*(curl*.74-.023),cy-cupH*.88-u*rise*.78,u*(.036+.106*f),u*(.08+.137*f),angle-.19,a*.67,.5,.87);
  }
  break;}
 case 'neonWanderer':{
  const cx=w*.5,r=Math.min(w*.485,h*.52),cy=h*(narrow?.464:.511),ground=cy+.615*r;
  const shore=ground/h;
  D('facade',0,w*.008,ground,w*.29,ground,0,.96,.05,1,false,true);
  D('facade',1,w*.992,ground,w*.29,ground,0,.96,.95,1,false,true);
  renderedFloor(c,A('floor'),w,h,t,shore,bass);
  c.save();c.fillStyle='#03031c66';c.fillRect(0,0,w,h);
  glow(c,cx,cy,r*1.18,'#07031b',.95);
  // Foreshortened windows recede toward the opening inside the gate.
  for(const side of [-1,1])for(let j=0;j<6;j++){
   const depth=.77**j,bx=cx+side*r*.94*depth;
   for(let i=0;i<8;i++){
    const y=cy+(i*.15-.93)*depth*r;
    if(seed(j*11+i+120*side)<.36)continue;
    c.fillStyle=side<0?'#48baff69':'#f566ce69';
    c.fillRect(bx,y,r*.012*depth,r*.064*depth);
   }
  }
  for(let i=0;i<4;i++){
   const right=i%2,x=w*(right?.914:.086),y=ground*(i<2?(right?.235:.56):(right?.73:.215));
   const phase=frac(t*(.19+i*.043)+i*.31),f=phase<.074?.16+.84*Math.sin(phase*133)**2:.9+.1*wind(t,i);
   D('atlas',4+i,x,y,u*.192,u*.248,0,f);
   const hue=i===1?'#00dbff':'#ff08b8';
   glow(c,x,y,u*.155,hue,f*.42);
   glow(c,x,ground+u*.087,u*.14,hue,f*.26);
  }
  c.beginPath();c.rect(0,0,w,ground);c.clip();
  const pulse=.52*bass+.31*beat+.17*mid;
  const size=r*(2.05+.017*pulse);
  D('gate',0,cx,cy,size,size,0,.21+.29*pulse,.5,.5,false,true);
  const neon=c.createLinearGradient(cx-r,cy,cx+r,cy);
  for(const [at,color] of [[0,'#00dfff'],[.39,'#568aff'],[.61,'#dc6aff'],[1,'#ff15c2']])neon.addColorStop(at,color);
  c.save();c.globalCompositeOperation='screen';
  for(const [radius,thickness,alpha] of [[.95,.129,.11],[.95,.071,.21],[.95,.029,.57],[.95,.012,.98],[.893,.004,.85],[.992,.002,.8]])
   ring(c,cx,cy,r*radius,neon,r*thickness,alpha);
  ring(c,cx,cy,r*.95,'#fff5ff',r*.005,.56+.43*pulse);
  // Keep bright segments attached to the rim as they pass each lamp.
  for(let i=0;i<16;i++){
   const a=i*TAU/16+t*.19,v=L[4*i];
   ring(c,cx,cy,r*.95,'#fffaff',r*.013,.44+.54*v,a,a+.046+.125*v);
  }
  c.restore();
  for(const side of [-1,1]){
   const color=side<0?'#009cff':'#ff00bc';
   glow(c,cx+side*r*.88,cy,r*.48,color,.31+.5*(side<0?bass:high));
  }
  for(let i=0;i<64;i++){
   const a=TAU*i/64,level=L[i],dist=r*(.905+.008*pulse);
   const hue=Math.cos(a)<0?'#26bfff':'#fe28af';
   const flash=Math.cos(a)<0?beat:high;
   ring(c,cx,cy,dist,'#fffaff',r*.005,.77*level*flash,a,a+.078);
   ring(c,cx,cy,dist,hue,r*(.005+.017*level),.21+.78*level,a,a+.078);
   if(i%3!==0)continue;
   const f=a+t*.137;
   glow(c,cx+dist*Math.cos(f),cy+dist*Math.sin(f),r*(.024+.072*level),Math.cos(f)<0?'#19ccff':'#ff40d1',.19+.57*level);
  }
  const base=cy+r*.123,emitters=[];
  // The spectrum terminates at the inner rim of the gate.
  const half=Math.sqrt(.893**2-.123**2);
  c.save();c.globalCompositeOperation='screen';
  c.strokeStyle=neon;c.lineWidth=r*.007;c.globalAlpha=.68;
  c.beginPath();c.moveTo(cx-r*half,base);c.lineTo(cx+r*half,base);c.stroke();
  c.restore();
  for(let i=0;i<40;i++){
   const p=i/39,localX=(p-.5)*2*half,x=cx+localX*r;
   const bins=L.slice(Math.floor(i*64/40),Math.floor((i+1)*64/40));
   const level=Math.max(...bins);
   const clear=.123+Math.sqrt(Math.max(0,.893**2-localX**2));
   const ht=r*Math.min(clear-.014,.015+level*(.135+.58*Math.sin(PI*p)**1.7)*(.22+.88*seed(i+32)));
   const col=p<.5?'#00bfff':'#ff33d9';
   emitters.push({x,ht,level,col});
   glow(c,x,base-ht*.32,r*.124,col,.38*level);
   D('tubes',Math.round(p*9),x,base,r*.041,ht,0,.56+.44*level,.5,1,false,true);
   tube(c,x,base,ht,r*.014,col,.67+.33*level);
  }
  c.restore();
  // Foreground masonry obscures the rim but leaves the moving signs free.
  for(const side of [-1,1]){
   const edge=cx+side*r*.963;
   c.save();c.beginPath();c.rect(side<0?0:edge,0,side<0?edge:w-edge,ground);c.clip();
   D('facade',side<0?0:1,side<0?w*.008:w*.992,ground,w*.29,ground,0,.69,side<0?.05:.95,1,false,true);
   c.restore();
  }
  // Vertical mirrors share one ground plane, with broken edges on the paving.
  const mirror=reflectionField(t,u,h-ground,true,s.adaptiveTier);
  for(const {x,ht,level,col} of emitters){
   const y=ground+.17*(ground-base);
   if(y>=h)continue;
   mirror(c,x,y,ht*.57,r*.075,col,.28+.59*level);
   mirror(c,x,y,ht*.41,r*.021,'#f9ddff',.72*level);
  }
  // Reflected feet of the gate scatter over the wet paving stones.
  for(const side of [-1,1]){
   const x=cx+side*r*Math.sqrt(.95**2-.615**2),col=side<0?'#00abff':'#ff00c8';
   glow(c,x,ground,r*.36,col,.48+pulse*.4);
   for(let j=0;j<48;j++){
    const f=j/48;
    ellipse(c,x+r*(side*f*.29+.063*Math.sin(33*f+t*1.8)),ground+f*(h-ground),r*(.034+.19*seed(j+11)),u*.004,col,(1-f)*(.27+.35*pulse));
   }
  }
  ripples(c,w,h,t,shore,'#ebbaff',.15);
  const traveller=im?.['wanderer.glb'];
  if(traveller?.drawModel3D){
   const height=Math.min(h*.69,w*1.12),width=height*.59;
   const floor=h*.978;
   ellipse(c,cx,floor,width*.43,height*.027,'#01021a',.75);
   c.save();
   try{
    c.translate(cx,floor-height*.446);
    traveller.drawModel3D(c,width,height,{neonRim:true,yaw:180+12*Math.sin(t*Math.PI/6)},t,s,skinSurface);
   }finally{c.restore();}
  }else if(A('figure'))coatActor(c,A,cx,h+u*.118,Math.min(w*.76,h*.663),t,false,s.adaptiveTier);
  else D('coat',0,cx,h,u*.407,h-base,0,1,.5,1);
  c.restore();break;}
 case 'sakuraNight':{
  const horizon=h*.712,waterPlate=A('floor');
  if(bg){
   const [iw,ih]=dim(bg),srcW=Math.min(iw,ih*w/horizon),srcH=srcW*horizon/w;
   c.drawImage(bg,(iw-srcW)*.862,(ih-srcH)*.19,srcW,srcH,0,0,w,horizon+1);
  }
  if(bg){
   // Anchor the moon glow in source space as portrait cropping changes.
   const [iw,ih]=dim(bg),sw=Math.min(iw,ih*w/horizon),sh=sw*horizon/w;
   const mx=w*(.783*iw-(iw-sw)*.862)/sw,my=horizon*(.216*ih-(ih-sh)*.19)/sh;
   c.save();c.globalCompositeOperation='screen';
   glow(c,mx,my,u*.241,'#ffb3fc',.66);
   glow(c,mx,my,u*.37,'#ff49a6',.27);c.restore();
  }
  // The lake plate begins below the baked shoreline; use its water only.
  const displacement=f=>u*(.002+.021*f)*(Math.sin(2*t+f*29)+.38*Math.sin(55*f-1.63*t));
  if(waterPlate){
   const [iw,ih]=dim(waterPlate);
   for(let j=0;j<36;j++){
    const f=j/36,dy=(h-horizon)/36,dx=displacement(f);
    c.drawImage(waterPlate,0,ih*(.337+.66*f),iw,ih*.66/36,dx-u*.022,horizon+j*dy,w+u*.044,dy+.8);
   }
  }
  // An uneven distant shoreline and its compressed mirror separate water and sky.
  for(let i=0;i<95;i++){
   const f=i/94,x=w*f,ht=u*(.013+.076*seed(i+67))*(.57+.43*Math.cos(12*f));
   ellipse(c,x,horizon,w*.019,ht,'#180d24',.89);
   ellipse(c,x,horizon,w*.021,ht*.52,'#260f26',.68);
   if(i%3===0)glow(c,x,horizon-ht*.51,u*.018,'#ffbca9',.65);
  }
  for(let j=0;j<42;j++){
   const f=j/42,dx=displacement(f)*1.7;
   ellipse(c,w*.756+dx+u*.052*wind(t*1.8,j),horizon+(h-horizon)*f,
    u*(.022+.14*seed(j+11))*(.4+f),u*.0036,'#ffb8ed',(.52-.41*f)*(.59+.41*wind(t*2,j)));
  }
  glow(c,w*.56,horizon,u*.52,'#ff59ce',.17+mid*.18);
  const light=A('moon-rays'),start=w*(narrow?.292:.173),gap=(w*.937-start)/47;
  if(light)for(let i=0;i<48;i++){
   const x=start+gap*i,b0=Math.floor(i*64/48),b1=Math.floor((i+1)*64/48);
   const lv=Math.max(...L.slice(b0,b1)),gain=.25+.75*Math.sin(PI*i/48);
   const height=u*(.013+lv*gain*(.103+.186*seed(i+21)**2));
   const bw=gap*(.65+.46*lv);
   D('moon-rays',i%10,x,horizon,bw,height,0,.8+.2*lv,.5,1,false,true);
   D('moon-rays',i%10,x,horizon,bw*.47,height*.96,0,.95*lv,.5,1,false,true);
   glow(c,x,horizon-u*.024,gap*2.4,'#ff8add',.11+.33*lv);
   tube(c,x,horizon,height,gap*.261,'#ff6cbb',.56+.44*lv);
   tube(c,x,horizon,height*.954,gap*.127,'#fff8fc',.47+.49*lv);
   // The core and pink fringe refract together with the plate below.
   const reach=Math.min(h-horizon,1.19*height);
   c.save();c.globalCompositeOperation='screen';
   for(let k=0;k<16;k++){
    const f=k/16,d=f*reach,q=d/(h-horizon);
    const facet=Math.sin(q*127+2.41*t+x/u*7);
    const px=x+displacement(q)-displacement(0)+gap*q*facet;
    const spread=gap*(.75+f*1.27)*(.89+.28*facet);
    const opacity=(1-f)**.82*(.32+.76*lv)*(.74+.26*Math.cos(d/u*260+i*.17-t*2.6));
    c.fillStyle='#ff4fbc';c.globalAlpha=opacity*.79;
    c.fillRect(px-spread*.5,horizon+d,spread,reach*.064);
    c.fillStyle='#fff5fd';c.globalAlpha=opacity;
    c.fillRect(px-spread*.19,horizon+d,spread*.38,reach*.042);
   }
   c.restore();





  }
  ripples(c,w,h,t,.712,'#ffade1',.47);
  const tw=w*(narrow?.775:.683),th=h*.866,tx=-tw*.017,ty=h*.79;
  D('trunk',0,tx,ty,tw,th,0,1,0,1,false,true);
  const joints=[[.16,.32,-.48],[.36,.15,-.40],[.39,.32,.31],[.174,.326,.41],[.6,.21,-.10]];
  // Scattered blossom clusters sit on the lower bough, clear of the moon.
  for(let j=0;j<18;j++){
   const f=j/18,px=tx+tw*(.14+.63*f);
   const py=h*(.153+.12*Math.sin(f*PI)+.024*wind(t*.41,3+f));
   D('atlas',1+j%5,px,py,u*.105,u*.065,.18*wind(t*.6,j),.83);
  }
  for(let j=0;j<5;j++){
   const [x,y,a]=joints[j],sway=wind(t*(.58+.12*j),j)*.091;
   c.save();c.translate(tx+tw*x,ty-th+y*th);c.rotate(a+sway);
   c.globalAlpha=.94;
   D('atlas',j+1,0,0,tw*.31,th*.224,0,1,j===2||j===4?.91:.09,j===1?.09:j===4?.93:.53,false);
   // Each blossom cluster inherits its parent branch's transform.
   const sign=j===2||j===4?-1:1;
   for(let i=0;i<19;i++){
    const a=seed(j*35+i),b=seed(i+51*j+147);
    const px=tw*sign*(.024+.179*a),py=th*(b-.56)*.114;
    const size=u*(.005+.017*seed(i+12));
    for(let n=0;n<5;n++){
     const angle=n*TAU/5+i;
     ellipse(c,px+size*.48*Math.cos(angle),py+size*.39*Math.sin(angle),size*.38,size*.34,n===0?'#ffe1ea':b>.55?'#fa97c6':'#bc316e',.83);
    }
    ellipse(c,px,py,size*.22,size*.22,'#fff3c8',.85);
   }
   c.restore();
  }
  for(let j=0;j<45;j++){
   const p=frac(seed(j+37)+t*(.063+.067*seed(j+9))),f=Math.min(1,p/.78),q=Math.max(0,(p-.78)/.22);
   const start=w*(.038+.46*seed(j+18)),end=start+w*(.071+.37*seed(j+94));
   const level=h*(.753+.226*seed(j+23));
   const x=lerp(start,end,f)+u*.068*Math.sin(f*TAU+j)*Math.sin(PI*f);
   const y=lerp(h*(.055+.246*seed(j+2)),level,f**1.19);
   const size=u*(.012+.048*seed(j+4)**4);
   D('fx',j%5,x+q*u*.019,y,size,size*(1-.78*smooth(.96,1,f)),wind(t,j)*1.55*(1-f)+f*PI,smooth(0,.065,p)*(1-smooth(.13,.91,q)));
   if(q>0)for(const delay of [0,.24]){
    const v=(q-delay)/(1-delay);if(v<=0)continue;
    c.save();c.strokeStyle='#ffd0f2';c.globalAlpha=.75*(1-v)**2;c.lineWidth=u*.0019;
    c.beginPath();c.ellipse(end,level,u*.082*v,u*.015*v,0,0,TAU);c.stroke();c.restore();
   }
  }
  break;}
 case 'amberTurntable':{
  // The centre and axes are measured on the empty 480 x 320 platter plate.
  const pw=Math.min(h*1.76,w*1.21),ph=Math.min(h*1.26,pw*.838);
  const x=w*.5,y=h*(narrow?.49:.388),rx=pw*.472,ry=ph*.258;
  c.fillStyle='#080402';c.fillRect(0,0,w,h);
  if(bg){
   const y0=y-ph*.37;
   if(y0>0){
    const shade=c.createLinearGradient(0,0,0,y0+ph*.087);
    shade.addColorStop(0,'#080402');shade.addColorStop(1,'#251407');
    c.fillStyle=shade;c.fillRect(0,0,w,y0+1);
   }
   c.drawImage(bg,x-pw/2,y0,pw,ph);
   if(y0>0){
    const fade=c.createLinearGradient(0,y0-ph*.12,0,y0+ph*.12);
    fade.addColorStop(0,'#08040200');fade.addColorStop(.5,'#080402');fade.addColorStop(1,'#08040200');
    c.fillStyle=fade;c.fillRect(0,y0-ph*.12,w,ph*.24);
   }
   if(y0+ph<h){
    const fade=c.createLinearGradient(0,y0+ph*.82,0,y0+ph);
    fade.addColorStop(0,'#08040200');fade.addColorStop(1,'#080402');
    c.fillStyle=fade;c.fillRect(0,y0+ph*.82,w,ph*.18+1);
   }
  }
  c.save();c.translate(x,y);c.scale(1,ry/rx);
  c.save();c.rotate(t*TAU*33.333/60);
  D('record',0,0,0,rx*2,rx*2,0,1,.5,.5,false,true);
  c.restore();
  // Stationary reflections from the studio lights across the moving grooves.
  // Groove highlights remain attached to the pressing in platter space.
  const phase=t*TAU*33.333/60;
  for(let j=0;j<49;j++){
   const rad=rx*(.344+.0128*j);
   ring(c,0,0,rad,j%10?'#ffb986':'#030105',rx*(j%10?.0012:.006),j%10?.135:.81);
   ring(c,0,0,rad+.002*rx,'#ffe3ba',rx*.0016,.32,phase+j*.14,phase+j*.14+.28);
  }
  // Paired bevels on the brass rim with grazing highlights.
  for(const [d,col,alpha] of [[.984,'#ffa44f',.69],[.992,'#60210d',.95],[1,'#ffcf68',.66]]){
   ring(c,0,0,rx*d,col,rx*.005,alpha,0,PI);
  }
  for(const a of [.24,2.78]){
   const k=a+.023*Math.sin(t*.73+a);
   ring(c,0,0,rx*.995,'#fff8d0',rx*.009,.93,k-.124,k+.124);
  }
  ring(c,0,0,rx*.33,'#ffbc73',rx*.004,.89);
  ring(c,0,0,rx*.295,'#ffd6a1',rx*.002,.61,phase,phase+3.7);
  for(const angle of [-2.22,.92]){
   c.save();c.rotate(angle+.015*wind(t,2));
   for(let j=0;j<12;j++){
    const da=.014+j*.015;
    c.beginPath();c.arc(0,0,rx*.996,-da,da);c.arc(0,0,rx*.355,da,-da,true);c.closePath();
    c.fillStyle='rgba(240,222,255,'+(.021+.006*bass)+')';c.fill();
   }
   c.restore();
  }
  c.restore();
  ellipse(c,x+rx*.015,y+ry*.014,u*.019,u*.005,'#100601',.8);
  const pin=c.createLinearGradient(x-u*.01,0,x+u*.01,0);
  pin.addColorStop(0,'#3f1509');pin.addColorStop(.46,'#ffedc8');pin.addColorStop(.67,'#86452b');pin.addColorStop(1,'#301202');
  c.fillStyle=pin;c.fillRect(x-u*.01,y-u*.032,u*.02,u*.032);
  ellipse(c,x,y-u*.032,u*.01,u*.004,'#fff3e1');
  const arcStart=Math.acos(-Math.min(.973,w*.475/rx));
  for(let i=0;i<64;i++){
   const f=i/63,a=lerp(arcStart,PI*.352,f),lv=L[i],gain=Math.sin(PI*f)**1.03;
   const px=x+rx*.973*Math.cos(a),py=y+ry*.97*Math.sin(a);
   const ht=u*(.006+lv**1.21*(.014+gain*(.046+.294*seed(i+12)**2)));
   const bw=rx*(.012+.028*Math.sin(a));
   D('fire',i%10,px,py,bw,ht,0,.83+.17*lv,.5,.955,false,true);
   glow(c,px,py,u*(.014+.072*lv),'#ff3503',.22+.37*lv);
   D('fire',i%10,px,py,bw*.62,ht*.96,0,.94*lv,.5,.955,false,true);
   tube(c,px,py,ht*.93,bw*.215,'#fff1bc',.58+.42*lv);
   c.save();c.globalCompositeOperation='screen';
   const glint=c.createLinearGradient(px,py,px,py+ht*.23);
   glint.addColorStop(0,'#ffba57aa');glint.addColorStop(1,'#fa5a1200');
   c.fillStyle=glint;c.globalAlpha=.28+.61*lv;c.fillRect(px-bw*.24,py,bw*.48,ht*.23);
   c.restore();
   ellipse(c,px,py,bw*.21,u*.004,'#fff8cc',.52+.46*lv);
   const phase=frac(t*(.57+.29*seed(i))+seed(i+2));
   ellipse(c,px+u*.012*phase,py-ht-u*.075*phase,u*.0025,u*.003,'#ffd090',lv*(1-phase));
  }
  glow(c,x+rx*.558,y+ry*.408,u*.074,'#ffa948',.37);
  D('atlas',2,x+Math.min(rx*.892,w*.445),y-ry*.953,Math.min(rx*.485,w*.239),ry*1.42,.04+.009*wind(t,4),1,.87,.12,false,true);
  break;}
 case 'blueSpeaker':{
  const x=w*.5,y=h*.49,r=Math.min(w*.296,u*.39),drive=smooth(.19,.83,Math.max(bass,s.sub||0));
  c.save();c.fillStyle='#080709bb';c.fillRect(0,0,w,h);
  glow(c,x,y,r*1.69,'#037dff',.42+.52*drive);
  for(let i=0;i<13;i++){
   const a=i*TAU/13;
   glow(c,x+r*Math.cos(a),y+r*Math.sin(a),r*(.16+.31*seed(i+65)),'#159aff',.78*drive);
  }
  // Two opposing streams of dust. Clouds have separate drift and expansion speeds.
  for(let j=0;j<18;j++){
   const f=frac(t*(.056+.071*seed(j+32))+seed(j+26));
   const a=-.71+PI*(j%2)+.41*wind(t*.45,j)+.34*(seed(j+3)-.5);
   const dist=r*(.72+1.54*f),size=r*(.49+.85*f);
   const alpha=smooth(0,.23,f)*(1-smooth(.58,1,f));
   const px=x+dist*Math.cos(a),py=y+dist*Math.sin(a);
   D('vapour',j%6,px,py,size,size,a+.34*wind(t,j),alpha*.32);
   // Thin eddies separate as the plume expands, without tracking bass.
   const roll=a+(j%2?1:-1)*(1.41+f*3.2);
   const ex=px+size*.27*Math.cos(roll),ey=py+size*.27*Math.sin(roll);
   D('vapour',(j+2)%6,ex,ey,size*.61,size*.42,roll,.24*alpha);
   if(j%3===0)D('fx',j%5,px,py,size*.88,size*.87,a-.7*f,.13*alpha);
  }
  for(let j=0;j<32;j++){
   const f=frac(seed(j+19)+t*(.058+.042*seed(j+9)));
   const a=(j%2)*PI-.72+1.45*(seed(j+38)-.5)+.24*wind(t*.34,j);
   const d=r*(.86+1.38*f),size=r*(.11+.439*seed(j+87)**3)*(.8+.76*f);
   D('shards',j%9,x+Math.cos(a)*d,y+Math.sin(a)*d,size,size,t*(.25+.51*seed(j))+j,smooth(0,.12,f)*(1-smooth(.77,1,f)));
  }
  // Slow tumbling chips with a cold bevel, distinct from the beat-driven cone.
  for(let j=0;j<54;j++){
   const f=frac(seed(j+76)+t*(.044+.041*seed(j+92)));
   const a=(j%2)*PI-.76+.89*(seed(j+83)-.5)+.13*wind(t*.48,j);
   const d=r*(.93+1.56*f),size=r*(.014+.077*seed(j+74)**3);
   c.save();c.translate(x+Math.cos(a)*d,y+Math.sin(a)*d);c.rotate(t*(.21+.43*seed(j))+j);
   c.globalAlpha=Math.sin(PI*f)**.61;
   c.beginPath();c.moveTo(-size,0);c.lineTo(-size*.3,-size*.93);c.lineTo(size*.89,-size*.24);
   c.lineTo(size*.39,size*.7);c.closePath();c.fillStyle='#121623';c.fill();
   c.lineWidth=Math.max(.5,size*.13);c.strokeStyle='#727689';c.stroke();
   c.beginPath();c.moveTo(-size,0);c.lineTo(-size*.3,-size*.93);c.lineTo(0,0);
   c.fillStyle=j%6?'#85cfff':'#ff9146';c.fill();c.restore();
  }
  // No permanent plasma texture. Only an attack in the low bands fires arcs.
  const hit=s.speakerBurst===undefined?(drive>.1?{age:t%.34,id:Math.floor(t/.34),power:drive}:null):s.speakerBurst;
  if(hit&&drive>0)speakerStrike(c,x,y,r,hit);
  for(let j=0;j<72;j++){
   const f=frac(seed(j+18)+t*(.12+.19*seed(j+88))),a=j*2.4+.08*f;
   const d=r*(.92+f*1.13),sz=r*(.002+.013*seed(j+72)**3);
   ellipse(c,x+Math.cos(a)*d,y+Math.sin(a)*d,sz,sz*.87,j%3?'#ff9848':'#c1eaff',(1-f)*(.6+.4*high));
  }
  const span=x-r*1.014,step=span/23;
  for(let j=0;j<46;j++){
   const side=j<23?-1:1,k=j<23?22-j:j-23;
   const index=Math.floor(j*64/46),end=Math.floor((j+1)*64/46);
   const lv=Math.max(...L.slice(index,end)),px=x+side*(r*1.014+step*(k+.5));
   const crest=.52+.48*Math.cos(k*.72+side*.23)**2;
   const length=r*(.031+lv*(.22+.48*seed(j+2)**2)*(.48+.52*crest)*(1-.49*k/23));
   const bw=step*1.22;
   D('rays',j%10,px,y+r*.08,bw,length,0,.91,.5,.974,false,true);
   D('rays',j%10,px,y+r*.08,bw*.78,length*.96,0,.95*lv,.5,.974,false,true);
   glow(c,px,y+r*.078,step*1.9,'#80bdff',.10+.23*lv);
   tube(c,px,y+r*.08,length,step*.294,'#68c4ff',.67+.33*lv);
   ellipse(c,px,y+r*.08-length,step*.186,step*.186,'#e2faff',lv*.96);
  }
  // The outer mounting bolts stay fixed. Only the suspension and dust cap travel.
  D('atlas',0,x,y,2*r,2*r,0,1,.5,.5,false,true);
  c.save();c.beginPath();c.arc(x,y,r*.782,0,TAU);c.clip();
  const cone=r*(2+.14*drive);
  D('atlas',0,x,y-r*.022*drive,cone,cone,0,1,.5,.5,false,true);
  glow(c,x,y+r*.566,r*.74,'#00cfff',.42+.51*drive);
  glow(c,x,y+r*.648,r*.47,'#cbffff',.27+.51*drive);
  const dome=r*(.69+.091*drive);
  D('atlas',1,x,y-r*.034*drive,dome,dome,0,1,.5,.5,false,true);
  c.restore();c.restore();break;}
 case 'monochromeRain':{
  const vanishing=h*.69,ground=h*.867,windX=.078+.031*wind(t,7);
  D('facade',0,0,vanishing,w*.29,h*.67,0,.64,0,1,false,true);
  D('facade',1,w,vanishing,w*.29,h*.67,0,.64,1,1,false,true);
  renderedFloor(c,A('floor'),w,h,0,.631,0);
  c.save();c.fillStyle='#00000061';c.fillRect(0,0,w,h);
  glow(c,w*.535,vanishing-h*.104,u*.41,'#fbf9f4',.48+.13*mid);
  // Narrow pools of light behind the rain, between the distant facades.
  for(let k=0;k<18;k++){
   const side=k%2?1:-1,d=seed(307+k),v=seed(806+k);
   const px=w*(.536+side*(.038+.331*d)),py=h*(.47-.36*v+.12*(1-d));
   const size=u*(.004+.012*d);
   glow(c,px,py,size*4,'#dedde3',.26);
   ellipse(c,px,py,size*.39,size,'#fffcf5',.59+.09*wind(t,k));
  }
  // Headlights in the mist converge toward the far crossing.
  for(let j=0;j<23;j++){
   const f=seed(j+86),px=w*(.53+(f-.5)*.37),py=vanishing-u*(.066+.144*seed(j+114));
   const r=u*(.002+.008*seed(j+152)),v=.49+.24*wind(t*.72,j);
   glow(c,px,py,r*5,'#fffcf6',v*.67);
   ellipse(c,px,py,r,r,'#ffffff',v);
  }
  // Lamp positions are measured from the vanishing point on each kerb.
  for(let i=5;i>=0;i--){
   const f=[1,.58,.37,.235,.15,.09][i],right=i%2===0;
   const x=w*(.52+(right?.362:-.65)*f),y=vanishing+h*.087*f;
   const ht=h*(.627*f+.018),width=ht*.159,head=y-ht*.946;
   const flicker=.77+.14*wind(t*(1+.19*i),i+1)+.07*Math.sin(t*4.1+i*2);
   D('atlas',right?3:2,x,y,width,ht,0,1,.5,1,false,true);
   glow(c,x,head,ht*.246,'#fffefa',flicker*.7);
   glow(c,x,head,ht*.082,'#ffffff',flicker);
   for(let j=0;j<15;j++){
    const q=j/15,dx=u*.007*Math.sin(t*2.13+j*i+j);
    ellipse(c,x+dx,y+q*ht*.44,width*(.1+.22*seed(j)),u*.003,'#ffffff',flicker*(1-q)*.51);
   }
  }
  // A reflection follows the same paving ridges across all emitters.
  // Precompute row roughness once, so changing audio never moves a crack.
  const rows=Array.from({length:142},(_,i)=>{
   const f=i/142,grain=seed(90+i);
   return {y:h*(.70+.30*f),height:h*.30/142,dx:u*(.0005+.003*f)*Math.sin(f*52+grain*8),
    power:(.32+.68*grain)*(.88+.12*Math.sin(f*41))};
  });
  const pavement=(x,y,len,width,energy)=>{
   c.save();c.globalCompositeOperation='screen';
   for(const row of rows){
    const f=(row.y-y)/len;
    if(f<0||f>=1)continue;
    const ridge=.5+.5*Math.sin(x/u*42+row.y/u*26+row.dx*9/u);
    const px=x+row.dx*(.36+.73*ridge);
    const pool=.16+.84*smooth(.17,.8,ridge);
    const span=width*(.41+f*.56);
    c.fillStyle='#bcdafa';c.globalAlpha=.18*energy*(1-f)*pool;
    c.fillRect(px-span*1.5,row.y,span*3,row.height+.35);
    c.fillStyle='#f9fcff';c.globalAlpha=energy*(1-f)**1.14*row.power*pool;
    c.fillRect(px-span*.5,row.y,span,row.height+.36);
   }
   c.restore();
  };
  // The near lamps project onto the same ridges as the spectrum.
  for(const f of [1,.58,.37]){
   const px=w*(.52+(f===.58?-.65:.362)*f);
   pavement(px,vanishing+h*.087*f,u*.43*f,u*.047*f,.88);
   pavement(px,vanishing+h*.087*f,u*.27*f,u*.011*f,.98);
  }
  for(let i=0;i<45;i++){
   const f=i/44,lo=Math.floor(i*64/45),hi=Math.floor((i+1)*64/45);
   const lv=Math.max(...L.slice(lo,hi)),x=w*(.022+.592*f),y=h*(.744-.036*f);
   const ht=u*(.01+lv*(.252*seed(i+14)**1.4+.179)*(.26+.74*Math.sin(f*PI)));
   const bw=w*.014;
   D('silver',i%10,x,y,bw,ht,0,.96,.5,.94,false,true);
   D('silver',i%10,x,y,bw*.79,ht*.98,0,lv,.5,.94,false,true);
   D('silver',i%10,x,y,bw*.71,ht*.96,0,.95*lv,.5,.94,false,true);
   glow(c,x,y-u*.011,bw*2.47,'#ffffff',lv*.33);
   tube(c,x,y,ht,bw*.261,'#fcfcff',.78+.22*lv);
   pavement(x,y,ht*1.13,bw*.54,.23+.76*lv);



  }
  pavement(w*.538,h*.71,u*.45,u*.041,.91);
  pavement(w*.88,h*.773,u*.39,u*.019,.86);
  const x=w*(narrow?.727:.708),height=Math.min(h*.43,u*.557),width=height*.371;
  const {lean,tilt}=umbrellaAt(t);
  // The hinge is the glove on the new walker. Use the same transform for
  // the tip and each drop at release time, including the gust at that time.
  const gripX=x+width*.369,gripY=ground-height*.817,shaft=.227*height;
  const canopyW=height*.79,canopyH=canopyW*.416;
  const rain=(start,end)=>{
   for(let i=start;i<end;i++){
    const p=frac(t*(.8+.86*seed(i+33))+seed(i+11)),limit=h*(.64+.36*seed(i+1));
    const xx=w*seed(i+35),yy=p*limit,dx=limit*windX;
    if(p<.925){
     const k=p/.925,len=u*(.017+.06*seed(i+7))*(i<230?.57:1);
     c.strokeStyle='#f9fcff';c.globalAlpha=(.115+.32*seed(i+97))*(i<230?.72:1);
     c.lineWidth=u*(i<230?.0012:.0021);c.beginPath();c.moveTo(xx-dx*(1-k),yy/.925);c.lineTo(xx-dx*(1-k)-len*windX,yy/.925-len);c.stroke();
    }else{
     const q=(p-.925)/.075;
     c.globalAlpha=.49*(1-q);c.strokeStyle='#ffffff';c.lineWidth=u*.0019;
     c.beginPath();c.ellipse(xx,limit,u*.025*q,u*.005*q,0,0,TAU);c.stroke();
    }
   }
   c.globalAlpha=1;
  };
  rain(0,230);
  // Plant both shoes, carry the handle with the upper body and let the
  // canopy pivot at the hand. Mirror the same pose on the wet street.
  const commuter=im?.['rain.glb'];
  if(commuter?.contact){
   const unit=height/1.86,hh=unit*2.74,ww=unit*2.1;
   const layer=paintLayer(c,hh);
   const g=layer.getContext('2d');
   g.save();g.translate(layer.width/2,layer.height-hh/2);
   commuter.drawModel3D(g,ww,hh,{yaw:180,stageHeight:2.74},t,s,skinSurface);
   g.restore();
   c.save();
   c.filter='grayscale(100%)';
   const left=x-layer.width/2;
   for(let j=0;j<16;j++){
    const dy=j*(h-ground)/16,step=(h-ground)/16;
    const row=rows[Math.min(57,Math.max(0,Math.floor(((ground+dy)/h-.70)*58/.3)))];
    c.save();c.translate(left+row.dx*.58,ground+dy+step);c.scale(1,-1);
    c.globalAlpha=(.32+.43*row.power)*(1-j/16);
    c.drawImage(layer,0,layer.height-(dy+step)/.54,layer.width,step/.54,0,0,layer.width,step+.4);
    c.restore();
   }
   c.drawImage(layer,left,ground-layer.height);c.restore();
  }else{
   const walker=A('walker'),offset=height*lean;
   if(walker){
    const [iw,ih]=dim(walker);
    const rig=rainRig(t,lean);
    const shift=f=>height*rig(f,.5)[0];
    const drawWalker=reflection=>{
     c.save();c.translate(x,ground);
     if(reflection)c.scale(1,-.54);
     for(let j=0;j<12;j++){
      const f=j/12,dx=shift(f),dy=height/12;
      if(reflection&&dy*(11-j)*.54>h-ground)continue;
      const row=rows[Math.min(57,Math.floor(((ground+.54*height*(1-f))/h-.70)*58/.3))];
      c.save();c.transform(1,0,(shift(f+1/12)-dx)/dy,1,dx-width*.5+(reflection?row.dx*.58:0),height*(f-1));
      c.globalAlpha=reflection?(.38+.51*row.power)*f:1;
      c.drawImage(walker,0,ih*f,iw,ih/12,0,0,width,dy+.24);c.restore();
     }
     c.restore();
    };
    drawWalker(true);
    // Keep the glove and both feet fixed while the head responds to the wind.
    profileActor(c,walker,x-width*.5,ground-height,width,height,0,
     (f,u)=>rig(f,u).map(d=>height*d),'street');
   }
   c.save();c.translate(gripX+offset,gripY);c.rotate(tilt);
   c.strokeStyle='#12131a';c.lineWidth=u*.004;c.beginPath();c.moveTo(0,0);
   c.lineTo(0,-shaft);c.stroke();
   D('atlas',1,0,-shaft,canopyW,canopyH,0,1,.65,.695,false,true);
   // Beads separate from alternating ribs, inherit the canopy tilt at
   // release, and continue independently when the wind changes direction.
   c.restore();
  }
  for(let j=0;j<26;j++){
   const f=frac(t*(1.81+.83*seed(j+8))+seed(j+22)),age=f/(1.81+.83*seed(j+8)),at=t-age;
   const {lean:pastLean,tilt:a}=umbrellaAt(at);
   const dx=canopyW*(j%2?.301:-.563),dy=-shaft+canopyH*.093;
   const px=commuter?.contact?x+height/1.86*commuter.contact(at,j%2?1:-1):gripX+height*pastLean+dx*Math.cos(a)-dy*Math.sin(a);
   const py=commuter?.contact?ground-height/1.86*commuter.contact(at,j%2?1:-1,1):gripY+dx*Math.sin(a)+dy*Math.cos(a);
   const drop=u*age*age*1.29;
   ellipse(c,px+drop*windX,py+drop,u*.0015,u*(.002+.006*f),'#dfe9fa',.74*(1-f));
  }
  rain(230,316);c.restore();break;}
 case 'amberOwl':{
  c.save();c.fillStyle='#02050bb9';c.fillRect(0,0,w,h);
  const {clock,gaze,turn,nod,roll}=owlPose(t);
  const breath=wind(t*1.25,2),W=Math.min(w*.79,u*.812),H=W*.839;
  const x=w*.5+W*turn*.009,y=h*(narrow?.484:.506)+W*(.009*breath+.022*nod);
  const lightY=narrow?y+H*.513:h*.869;
  glow(c,w*.48,y-H*.45,W*.77,'#6195a3',.37);
  D('chest',0,w*.5,y+H*.178,W*1.24,H*1.43,breath*.012,1,.5,.08,false,true);
  c.save();c.translate(x,y);c.translate(0,H*.27);
  c.rotate(roll);c.translate(0,-H*.27);
  // Rotate a convex facial disk around the neck. The beak projects
  // farther forward than the sockets, and the ear bases sit behind them.
  const yaw=.354*turn,cs=Math.cos(yaw),sn=Math.sin(yaw);
  const project=q=>W*(q*cs+.245*sn*(1-4*q*q));
  for(const side of [-1,1]){
   const flick=movement(clock,side<0?2.6:6.37,.24,.04,.37)+movement(clock,9.4+side*.18,.23,.04,.37);
   D('atlas',side<0?4:5,W*(side*.268*cs-.046*sn),-H*.223,W*.438,H*.545,
    side*(.068+.32*flick+.13*nod)+wind(t,side)*.058,1,side<0?.807:.193,.84,false,true);
  }
  const face=A('face');
  if(face){
   const [a,b,sw,sh]=srcRect(id,'face',0,face);
   for(let j=0;j<36;j++){
    const q=j/36-.5,left=project(q);
    c.drawImage(face,a+sw*j/36,b,sw/36,sh,left,-H*.5,project(q+1/36)-left+.42,H);
   }
  }
  // The crown catches the same overhead shaft as the ear tufts.
  c.save();c.translate(project(0),-H*.318);c.scale(1,.59);
  glow(c,0,0,W*.31,'#ffd69c',.26+.03*breath);c.restore();
  // Side-lit cheek feathers overlap the facial disk and turn with it.
  for(const side of [-1,1]){
   for(let j=0;j<37;j++){
    const f=j/36,x=project(side*(.278+.112*Math.sin(f*PI))),y=H*(.35*f-.067);
    const len=H*(.025+.046*seed(131+j));
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+side*len*.42,y+len*.54,x+side*len*.18,y+len);
    c.strokeStyle=j%3?'#c6ada14a':'#3324179a';c.lineWidth=W*(.001+.003*seed(j+20));c.stroke();
   }
  }
  // Lid edge traverses each iris instead of crossfading between two pairs of eyes.
  const close=movement(clock,1.54,.124,.104,.186)+movement(clock,8.19,.113,.077,.168)+movement(clock,13.18,.144,.19,.2)+movement(clock,4.89,.088,.029,.134)
    +movement(clock,5.24,.093,.013,.137)+movement(clock,11.93,.131,.12,.202);
  const atlas=A('atlas');
  for(const side of [-1,1]){
   const q=side*.183,ex=project(q),ey=-H*.121,rx=W*.082*(cs-1.96*q*sn),ry=H*.089;
   const eyes=A('eyes');
   if(eyes){
    c.save();c.beginPath();c.ellipse(ex,ey,rx*.95,ry*.94,0,0,TAU);c.clip();
    c.translate(ex,0);c.scale(rx/(W*.082),1);
    c.drawImage(eyes,W*(-.295-q+gaze*.012),-H*.234+breath*H*.003,W*.59,H*.222);c.restore();
   }
   glow(c,ex,ey,rx*1.46,'#ff7500',(.14+.04*breath)*(1-close));
   // Feathers follow the brow ridge and overlap the closing eyelid.
   for(let j=0;j<32;j++){
    const f=j/31,px=project(side*(.027+f*.265)),py=H*(-.075-.176*f+.023*Math.sin(f*3.14)+.011*seed(j+7));
    const len=W*(.019+.046*seed(j+19));
    c.beginPath();c.moveTo(px,py);
    c.quadraticCurveTo(px+side*len*.41,py-len*.62,px+side*len,py-len*.86);
    c.strokeStyle=j%3?'#241812ac':'#f1d4aa83';c.lineWidth=W*(.001+.003*seed(j));c.stroke();
   }
   if(atlas&&close>0){
    c.save();c.translate(ex,ey);c.scale(rx,ry);c.beginPath();c.arc(0,0,1,0,TAU);c.clip();
    const edge=-1.15+2.38*close;
    c.beginPath();c.moveTo(-1,-1.4);c.lineTo(1,-1.4);c.lineTo(1,edge-.19);
    c.quadraticCurveTo(0,edge+.27,-1,edge-.19);c.closePath();c.clip();
    c.fillStyle='#281b17';c.fillRect(-1,-1,2,2);
    c.drawImage(atlas,side<0?42:209,496,106,87,-1.24,-1.29,2.48,2.58);
    c.fillStyle='#21161673';c.fillRect(-1,-1,2,2);c.restore();
   }
  }
  c.restore();
  const shade=c.createLinearGradient(0,lightY-u*.21,0,h);
  shade.addColorStop(0,'#09040100');shade.addColorStop(.77,'#070201de');shade.addColorStop(1,'#050200');
  c.fillStyle=shade;c.fillRect(0,lightY-u*.21,w,h-lightY+u*.21);
  const step=w*.84/51;
  for(let i=0;i<51;i++){
   const f=i/50,px=w*.08+step*(i+.5);
   const lv=Math.max(...L.slice(Math.floor(i*64/51),Math.floor((i+1)*64/51)));
   const gain=.01+.99*Math.sin(PI*f)**4.57,ht=u*(.008+lv*gain*(.089+.206*seed(i+4)));
   D('embers',i%10,px,lightY,step*1.43,ht,0,1,.5,.935,false,true);
   tube(c,px,lightY,ht,step*.31,'#ff9858',.66+.34*lv);
   tube(c,px,lightY,ht*.91,step*.135,'#fff9dc',.55+.45*lv);
   ellipse(c,px,lightY+ht*.083,step*.13,ht*.092,'#ff8248',.29*lv);
   D('embers',i%10,px,lightY,step*.91,ht*.94,0,.92*lv,.5,.935,false,true);
   glow(c,px,lightY,step*2.05,'#ff6c13',(.05+.66*lv)*gain);
   ellipse(c,px,lightY,step*.32,u*.0043,'#ffd695',.4+.58*lv);
   const f0=frac(seed(i+65)+t*(.28+.31*seed(i+47)));
   ellipse(c,px+u*.023*Math.sin(i+f0*5),lightY-ht*.76-u*.13*f0,u*.0023,u*.003,'#ffac50',(1-f0)*lv);
  }
  c.restore();break;}
 case 'pigmentTide':{
  const waist=h*(narrow?.751:.829),size=Math.min(h*.748,w*(narrow?.785:.985)),bodyW=size*.63;
  const x=w*(narrow?.5:.352),sway=paintLean(t),bodyH=size;
  const colors=['#ff2287','#16dfff','#ffb619','#ffe260'];
  c.save();c.fillStyle='#0c03113b';c.fillRect(0,0,w,h);
  // A diagonal paint stroke behind the coat. Droplets inherit a slow
  // downward drift and remain independent of the changing spectrum.
  c.save();c.globalCompositeOperation='screen';
  for(let k=0;k<4;k++){
   const bx=w*[.48,.672,.803,.142][k],by=h*[.148,.377,.562,.698][k];
   const col=['#ff175d','#ffb221','#12cbed','#ff7417'][k];
   glow(c,bx,by,u*.367,col,.69);
   for(let j=0;j<64;j++){
    const n=j+k*77,f=seed(n+91)-.5,r=u*(.001+.038*seed(n+16)**5);
    const px=bx+w*.369*f,py=by-u*.334*f+u*.257*(seed(n+36)-.5);
    const drift=frac(t*.082+seed(n+27));
    ellipse(c,px,py+u*.064*drift,r,r*(1.14+seed(n)),col,.69*Math.sin(PI*drift));
   }
  }
  c.restore();
  glow(c,x,waist-size*.56,size*.815,'#070614',.87);
  glow(c,x,waist-size*.865,size*.412,'#ff365e',.74);
  glow(c,x+size*.117,waist-size*.744,size*.235,'#ffbb44',.69);
  glow(c,x-bodyW*.46,waist-size*.61,size*.316,'#36eaff',.55);
  glow(c,x+bodyW*.53,waist-size*.55,size*.358,'#ffb628',.61);
  // Mirror only the wall above the waterline. All sample rows stay above
  // waist, so earlier reflected rows cannot feed back into the next row.
  const bottom=h-waist;
  const [sw,sh]=bg?dim(bg):[w,h],scale=Math.max(w/sw,h/sh);
  const cropX=(sw-w/scale)*.5,cropY=(sh-h/scale)*.54;
  c.fillStyle='#060f1d';c.fillRect(0,waist,w,bottom);
  c.save();
  for(let i=0;i<72;i++){
   const f=i/72,dy=bottom/72,phase=74*f+2.1*Math.sin(21*f)-1.45*t;
   const dx=u*f*(.023*Math.sin(phase)+.01*Math.sin(phase*2.8+t*5));
   const sy=waist*(1-.79*f)-dy*2;
   c.globalAlpha=(.64-.37*f)*(.86+.14*Math.sin(phase));
   if(bg)c.drawImage(bg,cropX,cropY+sy/scale,w/scale,dy*2/scale,dx,waist+i*dy,w,dy+.5);
  }
  c.restore();
  // The reflected figure is compressed vertically and blurred by ripples.
  // Sample it at its display scale, independently of the sharp foreground.
  const reflectScale=.48,layer=paintLayer(c,size*reflectScale);
  const artist=im?.['paint.glb'];
  const metres=size/.928;
  let portrait;
  if(artist?.contact){
   // Draw the GLB once. The reflected strips use exactly the same pixels.
   const mw=Math.ceil(metres*1.36),mh=Math.ceil(metres*1.96);
   portrait=costumeLayers.get(c);
   if(!portrait||portrait.width!==mw||portrait.height!==mh){
    portrait=skinSurface(c,mw,mh);costumeLayers.set(c,portrait);
   }
   const g=portrait.getContext('2d');
   g.clearRect(0,0,mw,mh);g.save();g.translate(mw/2,mh/2);
   artist.drawModel3D(g,mw,mh,{yaw:180,stageHeight:mh/metres},t,s,skinSurface);
   g.restore();
  }
  const drawPose=(c,x,y)=>{
   if(portrait){
    c.drawImage(portrait,x-portrait.width/2,y+1.015*metres-portrait.height);
    return;
   }
   if(A('figure'))coatActor(c,A,x,y+size*.012,size,t,true,s.adaptiveTier);
   else if(A('torso'))c.drawImage(A('torso'),x-bodyW/2,y-size,bodyW,size);
  };
  // Render directly at output resolution. Only the submerged copy is rasterized.
  c.save();c.beginPath();c.rect(0,0,w,waist);c.clip();drawPose(c,x,waist);c.restore();
  const reflection=layer.getContext('2d');
  reflection.save();reflection.scale(reflectScale,reflectScale);
  const mainPose=skinBuffers.get(c)?.get('paint');
  if(!portrait&&!allowMeshGPU&&mainPose?.stamp?.body===A('figure')&&mainPose?.stamp?.t===t){
   reflection.save();reflection.translate(layer.width/(2*reflectScale),layer.height/reflectScale+size*.012);
   reflection.scale(size,size);reflection.drawImage(mainPose.surface,...mainPose.bounds);
   drawJacketInk(reflection,mainPose.stamp.streams);reflection.restore();
  }else drawPose(reflection,layer.width/(2*reflectScale),layer.height/reflectScale);
  reflection.restore();
  // Reflect the same pose at the surface. Refraction grows with depth.
  const depth=Math.min(h-waist,size*.36);
  for(let i=0;i<16;i++){
   const f=i/16,dy=f*depth,drift=f*u*(.023*Math.sin(27*f-2.6*t)+.009*Math.sin(52*f+t*1.8));
   c.save();c.beginPath();c.rect(0,waist+dy,w,depth/16+.3);c.clip();
   c.translate(drift,waist);c.scale(1,-.36);c.translate(0,-waist);
   c.globalAlpha=.68*(1-f)**1.35;c.drawImage(layer,x-layer.width/(2*reflectScale),waist-layer.height/reflectScale,
    layer.width/reflectScale,layer.height/reflectScale);c.restore();
  }
  for(const side of [-1,1]){
   // The same submerged forearm crosses y=-.012 in actor space.
   // Sample one shared history for drops, wakes and expanding rings.
   const history=new Float64Array(56);
   for(let k=0;k<history.length;k++)history[k]=x+(portrait?metres*artist.contact(t-k/30,side):size*paintContact(t-k/30,side));
   const contact=time=>{
    const f=clamp((t-time)*30,0,history.length-1),lo=Math.floor(f);
    return lerp(history[lo],history[Math.min(lo+1,history.length-1)],f-lo);
   };
   glow(c,contact(t),waist,u*.073,side<0?'#50faff':'#ff498d',.52);
   // A wake retains the old contact position as the sleeve moves away.
   const ink=side<0?'#78faff':'#ff81ac';
   for(let j=0;j<22;j++){
    const age=j*.031,px=contact(t-age),v=(px-contact(t-age-.06))/size;
    const power=clamp(Math.abs(v)*116)*(1-j/22)**1.6;
    const py=waist+u*(.008+.051*age+.004*Math.sin(age*28-t*4));
    ellipse(c,px,py,u*(.014+.104*age),u*.004,ink,.48*power);
    ellipse(c,px-u*v*3,py,u*(.007+.026*age),u*.0017,'#fffaf4',.84*power);
   }
   for(let j=0;j<4;j++){
    const f=frac(t*.581+j/4+(side<0?.137:0)),then=t-f/.581,px=contact(then);
    const speed=Math.abs(px-contact(then-.06))/bodyH*140;
    c.save();c.strokeStyle=side<0?'#5defff':'#ff67ab';c.lineWidth=u*.003;
    c.globalAlpha=clamp((.05+speed)*(1-f)**1.54);
    c.beginPath();c.ellipse(px,waist+u*.009,u*(.016+.205*f),u*(.004+.045*f),0,0,TAU);c.stroke();c.restore();
   }
   for(let j=0;j<17;j++){
    const f=frac(t*1.77+seed(j+11)),at=t-f/1.77,origin=contact(at);
    const speed=(origin-contact(at-.06))/size;
    const px=origin+size*speed*4*f+u*(seed(j+41)-.5)*.16*f;
    ellipse(c,px,waist-u*(.017+Math.min(.118,Math.abs(speed)*6))*4*f*(1-f)*seed(j+17),u*.0031,u*.005,colors[j%4],clamp(Math.abs(speed)*148)*(1-f));
   }
  }
  for(let i=0;i<49;i++){
   const f=frac(i*.618+t*.051),px=x+(f-.5)*bodyW*1.47;
   const py=waist+u*(.005+.029*seed(i+18)+.008*wind(t*3,i));
   ellipse(c,px,py,u*(.005+.032*seed(i)),u*.0019,i%3?'#c9faff':'#ffb04c',.23+.6*seed(i+53));
  }
  // Broken reflection of the sky in front of the figure. A receding
  // crest loses contrast as it passes into the shadow of the coat.
  for(let j=0;j<116;j++){
   const f=frac(seed(j+411)+t*.16),px=w*seed(j+318)+u*.032*Math.sin(4*f+j+1.3*t);
   const py=waist+(h-waist)*f*f,dist=clamp(Math.abs(px-x)/bodyW);
   const intensity=Math.sin(PI*f)*(.16+.66*dist)*(.54+.42*Math.sin(t*3.3+12*f+j));
   const span=u*(.009+.102*f*seed(j+62));
   ellipse(c,px,py+u*.005,span,u*.004,'#08071d',intensity);
   ellipse(c,px,py,span,u*(.0009+.0027*f),'#aed3e6',intensity*.44);
  }
  const base=waist-u*.003;
  const mirrorY=waist+(waist-base)*.21,mirror=reflectionField(t,u,h-mirrorY,false,s.adaptiveTier);
  for(let i=0;i<41;i++){
   const f=i/40,px=w*(.124+f*.761),lv=Math.max(...L.slice(Math.floor(i*64/41),Math.floor((i+1)*64/41)));
   const height=u*(.006+lv*(.051+.207*seed(i+41)**2)*(.16+.84*Math.sin(PI*f)));
   const bw=w*.0234;
   glow(c,px,base,bw*1.49,colors[i%4],.064+.23*lv);
   D('brush',i%10,px,base,bw*.85,height,0,.45,.5,1,false,true);
   tube(c,px,base,height,bw*.365,'#fff9e8',.77+.23*lv);
   ellipse(c,px,base-height,bw*.179,bw*.179,'#fffafa',.43+.55*lv);


   const p=frac(seed(i+17)+t*(.37+.21*seed(i)));
   ellipse(c,px+u*.036*Math.sin(i+p*4),base-height-p*u*.15,u*.003,u*(.003+.006*seed(i+1)),colors[i%4],(1-p)*lv);
   mirror(c,px,mirrorY,height*.76,bw*.81,colors[i%4],.34+.59*lv);
   mirror(c,px,mirrorY,height*.63,bw*.31,'#fff7ed',.32+.53*lv);



  }
  c.restore();break;}
 case 'smokeCircle':{
  const x=w*.5,y=h*.472,r=Math.min(w*.43,u*.397),diam=2*r;
  c.save();c.fillStyle='#0a090d0a';c.fillRect(0,0,w,h);
  const power=[bass,mid,high];
  const tint=['#ff1707','#f4e8e4','#020205'];
  // At thumbnail sizes the overlapping tail sprites cover the same pixels.
  // Keep all 30 independent emitters but use two denser samples per tail.
  const reduced=s.adaptiveTier===2&&Math.max(c.canvas.width,c.canvas.height)>480,coarse=reduced||Math.max(c.canvas.width,c.canvas.height)<=480;
  const cloud=(c,k,j,event)=>{
   const D=(name,i,x,y,mw,mh,...args)=>cell(c,im,id,name,i,x,y,mw,mh,...args);
   const idx=k*10+j,lv=event.strength;
   const cycle=event.cycle,f=event.age,key=idx+71*cycle;
   const axis=[.28,4.41,2.87][k],angle=axis+(seed(key+6)-.5)*[1.25,2.05,2.38][k];
   const alpha=smooth(0,.15,f)*(1-smooth(.72,1,f))*(.07+.93*Math.sqrt(lv));
   if(alpha<.001)return;
   const dir=angle+.29*Math.sin(f*5+key)*f;
   const reach=r*(.98+.19*seed(key+8)+.14*lv);
   const distance=reach*(1-(1-f)**1.84);
   const px=x+distance*Math.cos(dir),py=y+distance*(k===0?.636:.86)*Math.sin(dir)-r*.17*f*f;
   // Rapid initial expansion slows as the plume mixes into the air.
   const growth=(1-(1-f)**1.82)*(.43+.57*smooth(0,.38,f));
   const size=r*(.006+(1.09+.54*seed(idx+81))*growth)*(k===2?1.13:1);
   // Self-shadow the side facing away from the luminous rim. Let the
   // moving density cross the ring before it catches the strongest light.
   const contact=Math.exp(-(((Math.hypot(px-x,py-y)-r)/(size*.48))**2));
   const beam=alpha*contact;
   if(k!==2){
    glow(c,px-.16*size*Math.cos(dir),py-.16*size*Math.sin(dir),size*.68,'#020105',.54*alpha);
    glow(c,px,py,size*.51,k?'#fff3f0':'#ff2505',beam*.62);
   }
   // Align the plume stem with the emitter, roll its head off the axis.
   const spin=dir+PI/2+.53*Math.sin(f*4+idx);
   if(k===2){
    // Backscatter on the far edge keeps dark smoke visible against the void.
    glow(c,px+size*.23*Math.cos(dir),py+size*.23*Math.sin(dir),size*.69,'#b9adbc',alpha*.215);
    glow(c,px,py,size*.51,'#020106',alpha*.98);
   }
   D('fx',idx,px,py,size,size*1.2,spin,k===2?Math.min(1,alpha*1.53):alpha,.5,.53,false,true);
   const curl=spin+f*(k===1?5.4:4),offset=size*(.16+.14*f);
   D('fx',k*10+(j+3)%10,px+offset*Math.cos(curl),py+offset*Math.sin(curl),size*.76,size*.72,-spin,alpha*.94);
   // Counter-rotating eddies peel off each plume at different ages.
   for(const side of [-1,1]){
    const phase=seed(key+side*101),age=smooth(.1+.26*phase,.96,f);
    if(!age||(reduced&&j<8&&(age*alpha<.16||side!==(j%2?1:-1))))continue;
    const twist=dir+side*(.87+age*(2.45+phase));
    const radius=size*(.13+.26*age),span=size*(.13+.32*age);
    const ox=px+radius*Math.cos(twist),oy=py+radius*Math.sin(twist)-size*.13*age;
    D('fx',k*10+(j+(side<0?4:7))%10,ox,oy,span,span*(1.6-.49*age),
     twist+side*age*3.2,alpha*age*(k===2?1:.89),.5,.51,false,true);
   }
   if(!k)glow(c,px,py,size*.52,tint[k],alpha*.22);
   if(k!==2&&beam>.02){
    c.save();c.globalCompositeOperation='screen';
    const a=Math.atan2(py-y,px-x);
    D('fx',idx,x+r*Math.cos(a),y+r*Math.sin(a),size*.47,size*.71,spin,beam*.64);
    c.restore();
   }
   // Lag the stem behind the head. The tail detaches and curls into
   // the cloud as the plume ages, even after the music has stopped.
   if(f>=.96)return;
   // Front filaments keep all five samples. The distant layer averages
   // overlapping tails, preserving density with wider, stronger samples.
   const steps=coarse?2:j<8?3:5;
   const spread=steps===3?1.08:1;
   for(let n=1;n<=steps;n++){
    const part=n/(steps+1),lag=part*(1-smooth(.26,.99,f)*.76);
    // Reconstruct earlier positions of this same plume on seek and export.
    const past=f*(1-lag);
    const theta=angle+.29*Math.sin(past*5+key)*past;
    const length=reach*(1-(1-past)**1.84),scale=size*(1-.82*part)*spread;
    const tx=x+length*Math.cos(theta),ty=y+length*(k===0?.636:.86)*Math.sin(theta)-r*.17*past*past;
    D('fx',k*10+(j+n)%10,tx,ty,scale*.87,scale*1.35,theta+PI/2+.25*Math.sin(n+idx+f*6),
      alpha*((coarse?1:steps===3?.94:.77)-.25*part)*(1-smooth(.56,.96,f)),.5,.55,false,true);
   }
  };
  glow(c,x+r*.81,y+r*.38,r*.96,tint[0],.17+.51*bass);
  glow(c,x-r*.51,y-r*.63,r*.86,tint[1],.10+.19*mid);
  const layer=front=>{
   // Bound the distant haze by the source sprite density in both paths.
   // Only tier 2 also softens foreground wisps. Keep the spectrum and rim sharp.
   const draw=ctx=>{
    for(const k of [1,0,2])for(let j=front?8:0;j<(front?10:8);j++)cloud(ctx,k,j,plumePose(t,k,j));
   };
   const pixels=Math.max(c.canvas.width,c.canvas.height);
   const budget=reduced?(front?320:192):clamp(pixels*.40,344,768);
   if(reduced?pixels<=budget:front||pixels<=480){draw(c);return;}
   const scale=budget/Math.max(w,h),mw=Math.ceil(w*scale),mh=Math.ceil(h*scale);
   const pool=front?nearMistLayers:mistLayers;
   let surface=pool.get(c);
   if(!surface||surface.width!==mw||surface.height!==mh){
    surface=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(mw,mh):
     typeof document!=='undefined'?document.createElement('canvas'):new c.canvas.constructor(mw,mh);
    surface.width=mw;surface.height=mh;pool.set(c,surface);
   }
   const g=surface.getContext('2d');
   if(g.reset)g.reset();else g.clearRect(0,0,mw,mh);
   g.save();g.scale(mw/w,mh/h);draw(g);g.restore();
   c.drawImage(surface,0,0,w,h);
  };
  layer(false);
  // Keep the opening deep while allowing fresh wisps to cross the rim.
  glow(c,x,y,r*.65,'#020104',.33);
  const ringSize=diam*(1.177+.028*beat);
  D('atlas',0,x,y,ringSize,ringSize,-.136+.105*wind(t*.6,4),.72+.28*energy,.5,.5,false,true);
  for(const side of [-1,1]){
   const start=side<0?PI*.48:-PI*.52;
   ring(c,x,y,r,side<0?'#fff8fa':'#ff4432',u*.005,.58+.41*power[side<0?1:0],start,start+PI);
  }
  for(let i=0;i<24;i++){
   const a=TAU*i/24,lv=L[Math.round(i*63/23)];
   const px=x+r*Math.cos(a),py=y+r*Math.sin(a);
   glow(c,px,py,r*(.064+.143*lv),Math.cos(a)>0?'#ff3218':'#fff8ff',lv*.62);
   ring(c,x,y,r,'#fff4ef',u*.003,lv*.81,a,a+TAU/24);
  }
  // Narrow specular arcs in the two hottest regions of the ring.
  c.save();c.globalCompositeOperation='screen';
  for(let j=0;j<2;j++){
   const a=(j?-.69:1.57)+.26*wind(t*.67,j+11),v=.28+.72*power[j];
   for(let k=0;k<6;k++){
    const span=.068+.049*k;
    ring(c,x,y,r,'#ffede5',u*(.005+.004*k),v/(1+k*k),a-span,a+span);
   }
   glow(c,x+r*Math.cos(a),y+r*Math.sin(a),r*.32,j?'#fff4ef':'#ff3f24',.63*v);
  }
  c.restore();layer(true);
  // Ambient haze across the dense foreground picks up the background colour.
  if(bg){c.save();c.globalCompositeOperation='screen';c.globalAlpha=.24;cover(c,bg,w,h,.5,.54);c.restore();}
  for(let i=0;i<68;i++){
   const f=frac(seed(i+81)+t*(.083+.106*seed(i+11))),a=i*2.4+.13*wind(t,i),d=r*(.57+f*.92);
   const size=u*(.001+.005*seed(i+71)**3);
   ellipse(c,x+d*Math.cos(a),y+d*Math.sin(a),size,size*.73,i%3?'#ff4835':'#f7f0e9',(1-f)*(.15+.72*energy));
  }
  const base=y+r*.982,step=Math.min(w*.91,r*3.54)/53;
  for(let i=0;i<53;i++){
   const f=i/52,px=x+step*(i-26),lv=Math.max(...L.slice(Math.floor(i*64/53),Math.floor((i+1)*64/53)));
   const gain=.043+.957*Math.sin(PI*f)**6.7;
   const ht=u*(.006+lv*gain*(.077+.153*seed(i+8)));
   glow(c,px,base,step*2.24,i<25?'#ffffff':'#ff2116',lv*gain*.51);
   D('jets',i%10,px,base,step*1.64,ht,0,1,.5,.915,false,true);
   D('jets',i%10,px,base,step*1.11,ht*.92,0,.95*lv,.5,.915,true,true);
   tube(c,px,base,ht,step*.29,'#fff8f5',.79+.21*lv);
   ellipse(c,px,base,step*.31,u*.003,'#fff7f3',.21+.77*lv);
  }
  c.restore();break;}
 case 'palmSunset':{
  const horizon=h*.701,x=w*.5,R=Math.min(u*.36,w*.39),sunY=h*(narrow?.439:.461);
  const floor=A('floor'),city=A('city'),sun=A('sun');
  // Crop away the old horizon, leaving the upper sky for the new skyline.
  if(bg){
   const [iw,ih]=dim(bg);
   c.drawImage(bg,0,0,iw,ih*.49,0,0,w,horizon+2);
  }
  glow(c,x,sunY,R*1.68,'#ff085a',.55+.17*bass);
  glow(c,x,horizon-u*.06,w*.59,'#ff247e',.41);
  if(sun){
   c.drawImage(sun,x-R,sunY-R,2*R,2*R);
   c.fillStyle='#3b073eaa';
   for(const f of [-.31,-.15]){
    const edge=R*Math.sqrt(1-f*f);
    c.fillRect(x-edge,sunY+R*f,edge*2,R*.028);
   }
  }
  // A second skyline in the haze, below the sun and behind the lit towers.
  for(let j=0;j<87;j++){
   const xx=w*j/86,ht=u*(.071+.16*seed(j+34)**2),bw=w*(.006+.018*seed(j));
   c.fillStyle=j%2?'#69096aa6':'#481052b0';c.fillRect(xx,horizon-ht,bw,ht);
   if(j%4===0){
    c.fillRect(xx+bw*.6,horizon-ht*1.22,u*.0018,ht*.22);
    glow(c,xx+bw*.6,horizon-ht*1.22,u*.013,'#ffb0c8',.7);
   }
  }
  // Staggered rooftops leave a clear band of sunlight above the city.
  for(let j=0;j<39;j++){
   const bx=w*j/38,bw=w*(.009+.017*seed(991+j));
   const height=u*(.072+.116*seed(j+24));
   c.fillStyle='#360636';c.fillRect(bx,horizon-height,bw,height);
   for(let n=1;n<8;n++)if(seed(33*j+n)>.66){
    c.fillStyle='#ff719fa9';c.fillRect(bx+bw*.23,horizon-height+u*.009*n,bw*.41,u*.003);
   }
  }
  const skylineH=u*.221;
  if(city)c.drawImage(city,0,horizon-skylineH,w,skylineH);
  if(floor){
   const [iw,ih]=dim(floor);
   c.drawImage(floor,0,ih*.224,iw,ih*.776,0,horizon,w,h-horizon);
  }
  c.save();c.fillStyle='#13021bb9';c.fillRect(0,horizon,w,h-horizon);
  // Reflect the actual city in displaced strips across the wet tiles.
  if(city){
   const [iw,ih]=dim(city);
   const rows=56,depth=h-horizon;
   for(let j=0;j<rows;j++){
    const f=j/rows,dx=u*(.001+.009*f)*Math.sin(j*2.71+t*1.4);
    c.globalAlpha=.83*(1-f);
    const scale=1+.16*f;
    c.drawImage(city,0,ih*(rows-1-j)/rows,iw,ih/rows,dx+w*(1-scale)/2,horizon+f*depth,w*scale,depth/rows+.5);
   }
  }
  c.restore();
  // Reflected sunset and road joints converge at the distant skyline.
  c.save();c.globalCompositeOperation='screen';
  const road=c.createLinearGradient(0,horizon,0,h);
  road.addColorStop(0,'#ff2c9999');road.addColorStop(.36,'#f4198336');road.addColorStop(1,'#58004305');
  c.fillStyle=road;c.fillRect(0,horizon,w,h-horizon);
  for(const dir of [-1,1])for(const scale of [.23,.46]){
   c.beginPath();c.moveTo(x+dir*w*scale*.29,horizon);c.lineTo(x+dir*w*scale,h);
   c.strokeStyle='#ff4abb86';c.lineWidth=u*.003;c.stroke();
  }
  c.restore();
  for(let j=0;j<36;j++){
   const f=j/36;
   ellipse(c,x+w*.084*wind(t*.72,j),horizon+(h-horizon)*f,w*(.011+.102*seed(j+92)),
    u*.003,'#ff5fa8',(.46+.21*bass)*(1-f)**1.3);
  }
  // Two luminous curbs break up into wet patches toward the viewer.
  for(let j=0;j<52;j++){
   const f=j/52,py=horizon+(h-horizon)*f;
   const rough=.71+.22*Math.sin(t*.64+j*3.41)+.28*seed(j+162);
   for(const side of [-1,1]){
    const px=x+side*w*(.129+.352*f)+u*.009*wind(t*.63,j);
    ellipse(c,px,py,w*(.011+.052*f)*rough,u*.004,'#ff1495',.49*rough);
    ellipse(c,px,py,w*.014*rough,u*.002,'#ffe4fa',.69*rough);
   }
  }
  const mirror=reflectionField(t,u,h-horizon,true,s.adaptiveTier);
  const step=w*.81/47;
  for(let j=0;j<47;j++){
   const f=j/46,lv=Math.max(...L.slice(Math.floor(j*64/47),Math.floor((j+1)*64/47)));
   const px=x+(j-23)*step,gain=.176+.824*Math.sin(PI*f);
   const ht=u*(.005+lv*gain*(.051+.239*seed(j+8)**2));
   const bw=step*1.41;
   D('beams',j%10,px,horizon,bw,ht,0,1,.5,.96,false,true);
   glow(c,px,horizon,bw*2.6,'#ff1985',(.14+.64*lv)*gain);
   tube(c,px,horizon,ht,step*.31,'#ff58bc',.67+.33*lv);
   tube(c,px,horizon,ht*.96,step*.165,'#ffedfc',.53+.47*lv);
   const skew=.16*(px-x)/(h-horizon);
   mirror(c,px,horizon,ht*1.74,bw*1.44,'#ff0e88',.53*gain,skew);
   mirror(c,px,horizon,ht*1.56,bw*.65,'#ff3ebc',.94,skew);
   mirror(c,px,horizon,ht*1.31,bw*.24,'#ffe4ff',.83,skew);


  }
  for(const side of [-1,1]){
   const px=x+side*w*.491,py=h*.786;
   for(const back of [true,false]){
    const ax=px-side*w*(back?.13:0),ay=py-(back?.091:0)*h;
    const angle=wind(t*.72,side+(back?2:0))*.035;
    const ph=h*(back?.36:.827),pw=Math.min(w*(back?.177:.391),ph*.78);
    c.save();c.translate(ax,ay);c.rotate(angle);
    D('atlas',side<0?0:1,0,0,pw,ph,0,back?.78:1,side<0?.183:.817,1,false,true);
    if(!back){
     const leafX=pw*(side<0?.37:-.38);
     D('atlas',side<0?2:3,leafX,-ph*.818,pw*.414,ph*.126,wind(t,side)*.094,.95,side<0?.055:.945,.5);
     c.scale(1,-.63);
     D('atlas',side<0?0:1,0,0,pw,ph,0,.63,side<0?.183:.817,1,false,true);
    }
    c.restore();
   }
  }
  ripples(c,w,h,t,.712,'#ff85cd',.34);break;}
 case 'neonPiano':{
  const n=20,dx=w*1.065/n,depth=u*.277,skew=narrow?.46:.814;
  const left=-w*.128,cy=h*(narrow?.58:.539),slope=(narrow?.205:.357)*h/w;
  const tint=f=>f<.39?'#00ddff':f<.57?'#6178ff':f<.77?'#f75bfa':'#ff7ab4';
  const keyY=px=>cy+(w*.5-px)*slope;
  // Pivot each key at the back rail. The front face moves farther than the hinge.
  // Sparse hand positions. Key motion is independent of the spectral pipes.
  const clock=t*2.32,step=Math.floor(clock),phase=frac(clock);
  const chords=[[3,9,13],[5,10],[6,12,16],[4,11],[3,8,14],[6,10],[5,9,15],[4,12]];
  const chord=chords[step%chords.length];
  // Roll through a chord with separate attack and release for each finger.
  const touch=i=>{
   const delay=.045*(i%3);
   return smooth(delay,delay+.164,phase)*(1-smooth(.49+delay,.89+delay,phase));
  };
  const key=(i,black)=>{
   const f=(i+(black?1:.5))/n,k=Math.floor(i*64/n);
   const v=touch(i)*(black?Number(step%4===1&&i===8):Number(chord.includes(i)));
   const px=left+dx*(i+(black?1:.5)),py=keyY(px)-(black?u*.031:0);
   const sy=black?.597:1,press=u*(black?.024:.035)*v;
   const length=depth*sy,width=dx*(black?.648:1.065),col=tint(f);
   const light=clamp(.17+.48*L[k]+.35*v);
   c.save();c.translate(px,py);c.transform(1,-slope,skew,1+press/length,0,0);
   const cap=(black?10:0)+i%10;
   c.fillStyle=black?'#030521':'#111332';
   c.fillRect(-width*.5,0,width,length);
   D('keys',cap,0,0,width,length,0,1,.5,0,false,true);
   const edge=c.createLinearGradient(0,0,0,length);
   edge.addColorStop(0,col);edge.addColorStop(.49,black?'#00001300':col+'18');edge.addColorStop(1,col);
   c.fillStyle=edge;c.globalAlpha=.28+.62*v;c.fillRect(-width*.46,0,width*.92,length);
   c.restore();
   const endX=px+length*skew,endY=py+length+press;
   c.save();c.translate(endX,endY);c.transform(1,-slope,0,1,0,0);
   const thick=u*(black?.026:.088);
   const g=c.createLinearGradient(0,0,0,thick);g.addColorStop(0,col);g.addColorStop(.13,black?'#06092e':'#475382');g.addColorStop(1,'#040317');
   c.fillStyle=g;c.fillRect(-width*.5,-1,width,thick+1);
   c.globalAlpha=.34+.64*light;c.fillStyle=col;c.fillRect(width*.454,0,width*.04,thick);
   if(!black){
    c.fillRect(-width*.49,0,width*.96,thick*.088);
    const bevel=c.createLinearGradient(-width*.49,0,width*.49,0);
    bevel.addColorStop(0,'#ffffff33');bevel.addColorStop(.17,col+'2e');
    bevel.addColorStop(.81,'#03021d22');bevel.addColorStop(1,'#000015cc');
    c.fillStyle=bevel;c.fillRect(-width*.49,thick*.09,width*.97,thick*.91);
    c.fillStyle='#ffffff';c.globalAlpha=.2+.75*v;c.fillRect(-width*.43,0,width*.77,thick*.032);
    const reflection=c.createLinearGradient(0,thick,0,thick*2.42);
    reflection.addColorStop(0,col);reflection.addColorStop(1,col+'00');
    c.fillStyle=reflection;c.globalAlpha=.31*light;c.fillRect(-width*.45,thick,width*.9,thick*1.42);
   }
   c.restore();
   glow(c,endX,endY,dx*1.38,col,v*(black?.26:.54));
  };
  for(let i=0;i<n;i++)key(i,false);
  for(let i=0;i<n-1;i++)if(i%7!==2&&i%7!==6)key(i,true);
  for(let j=0;j<64;j++){
   const f=j/63,px=w*(.005+.946*f),py=keyY(px),lv=L[j],col=tint(f);
   const length=u*(.012+lv*(.069+.172*seed(j+8)));
   D('pipes',Math.round(9*f),px,py,w*.0179,length,0,1,.5,.97,false,true);
   tube(c,px,py,length,w*.0036,col,.48+.52*lv);
   glow(c,px,py,w*.044,col,.15+.45*lv);
  }
  for(let j=0;j<3;j++){
   const clock=t*.248+j/3,p=frac(clock),variant=j+3*Math.floor(clock);
   const played=Math.floor(Math.max(0,(Math.floor(clock)-j/3)/.248)*2.32);
   const struck=chords[played%chords.length];
   const f=clamp((left+dx*(struck[j%struck.length]+.5))/w,.076,.923);

   const x=w*f+u*.061*p*wind(t,j),y=lerp(keyY(x),-u*.065,p);
   const size=u*(.092+.093*seed(j+68)),v=L[Math.floor(63*f)];
   const clearance=1-(1-smooth(.12*h,.29*h,y))*(1-smooth(w*.485,w*.618,x));
   const fade=clearance*smooth(0,.091,p)*(1-smooth(.85,1,p));
   D('atlas',variant%6,x,y,size,size,.38*wind(t,j),fade*(.78+.22*v));
  }
  const logoSize=u*.115;
  D('logo',0,w*.047,h*.061,logoSize,logoSize,0,1,0,0);
  const tx=w*.05+logoSize+u*.032;
  styledCaption(c,m,'title',{x:tx+w*.134,y:h*.061+u*.032,w:w*.268,h:u*.081,size:Math.round(u*.062),safeInk:true},[{color:'#f4fbff',font:'sans-serif',weight:'600'}],m.title??'AI Symphony');
  styledCaption(c,m,'artist',{x:tx+w*.134,y:h*.061+u*.098,w:w*.268,h:u*.051,size:Math.round(u*.039),safeInk:true},[{color:'#d1e5ff',font:'sans-serif',weight:'400'}],m.artist??'Cinematic');
  break;}
 case 'inkDragon':{
  const W=Math.min(w,h*1.57),H=Math.min(h,w*1.055),left=(w-W)/2,top=(h-H)*.5;
  const pulse=.58*bass+.42*beat,clock=wind(t*.61,7);
  const baseline=top+H*.652,bend=wind(t*.74,6)*.039;
  const sunSize=u*.208;
  D('seal',0,w-u*.153,top+H*.144,sunSize,sunSize,0,.96);
  // The neck and the head share the same pivot. The tip of the tail has its own lag.
  const neckX=left+W*.561,neckY=top+H*.274;
  D('neck',0,neckX,neckY,W*.461,H*.58,bend,1,.957,.238,false,true);
  // Follow the curvature of the ink neck in its local coordinate system.
  // The overlapping rows turn as one with the base of the head.
  c.save();c.translate(neckX,neckY);c.rotate(bend);c.scale(W*.461,H*.58);
  for(let row=0;row<3;row++){
   const rad=.339+.029*row;
   for(let j=0;j<29;j++){
    const a=PI*(.912+.615*(j+.5*(row%2))/29);
    const px=.568+rad*Math.cos(a)-.957,py=.543+(rad+.046)*Math.sin(a)-.238;
    c.save();c.translate(px,py);c.rotate(a);c.beginPath();c.moveTo(-.018,-.022);
    c.quadraticCurveTo(.036,-.012,.013,.033);c.lineTo(-.018,.022);
    c.fillStyle='#0e0808';c.globalAlpha=.34+.49*seed(j+37*row);c.fill();
    c.strokeStyle='#f4ddba';c.lineWidth=.003;c.globalAlpha=.38*seed(j+14);c.stroke();c.restore();
   }
  }
  c.restore();
  D('tail',0,left+W*.551,baseline-H*.026,W*.463,H*.463,.066*wind(t*.56,1),1,.051,.196,false,true);
  // Rice-paper spatters fan out tangentially to the tail.
  for(let j=0;j<86;j++){
   const f=seed(j+43),a=-1.33+f*3.19,d=.69+.54*seed(j+78);
   const px=left+W*(.739+.187*d*Math.cos(a)),py=baseline+H*(.112+.198*d*Math.sin(a));
   const size=u*(.001+.006*seed(j+53)**4);
   ellipse(c,px,py,size*1.31,size,'#211b1a',.34+.56*seed(j+9));
  }
  const turn=-.105+.127*clock+.057*Math.sin(t*1.46);
  c.save();c.translate(neckX,neckY);c.rotate(turn);
  const hw=W*.373,hh=Math.min(hw*.95,H*.522);
  c.scale(.964+.036*wind(t,2),1);
  D('atlas',1,0,0,hw,hh,0,1,.329,.523,false,true);
  // Whiskers lead from the muzzle. The tips settle after the jaw turns.
  c.save();c.scale(hw,hh);c.lineCap='round';
  for(const side of [-1,1]){
   const wave=.039*wind(t*.79,side);
   c.beginPath();c.moveTo(.505,.149);
   c.bezierCurveTo(.693,.146+.134*side,.791,.191*side+wave,.829,.098+.151*side);
   c.bezierCurveTo(.901,.195+.159*side+wave,.691,.24+.154*side,.653,.202+.111*side+wave);
   c.strokeStyle='#231812a1';c.lineWidth=.0043;c.stroke();
  }
  c.restore();
  const ex=hw*(.684-.329),ey=hh*(.512-.523);
  glow(c,ex,ey,hh*.096,'#ef1e0b',.46+.49*pulse);
  c.save();c.translate(ex,ey);c.rotate(.51);
  ellipse(c,0,0,hw*(.021+.009*pulse),hh*.013,'#fff1d6',.82+.18*mid);
  c.restore();c.restore();
  // Dry bristles trail the taper of the moving tail.
  c.save();c.translate(left+W*.551,baseline-H*.026);c.rotate(.066*wind(t*.56,1));
  for(let j=0;j<17;j++){
   const f=j/16;
   c.beginPath();c.moveTo(W*(.325+.028*f),H*(.048+.041*f));
   c.bezierCurveTo(W*(.493-.048*f),H*.264,W*.235,H*(.307+.034*f),W*(.084+.142*seed(771+j)),H*(.308+.028*wind(t*.65,j)));
   c.strokeStyle=j%3?'#191612bb':'#53433972';c.lineWidth=u*(.0008+.004*seed(j+203));c.stroke();
  }
  c.restore();
  // Three independent boughs held by their left ends.
  for(let i=0;i<3;i++){
   const y=top+H*[.48,.495,.367][i],a=[-.28,.78,-.448][i]+.056*wind(t*(.64+.12*i),i+4);
   D('atlas',i+3,-u*.026,y,W*[.257,.23,.276][i],H*.49,a,1,.07,.935);
  }
  const center=w*.502,step=w*.0207;
  for(let j=0;j<45;j++){
   const f=j/44,px=center+(j-22)*step;
   const lv=Math.max(...L.slice(Math.floor(j*64/45),Math.floor((j+1)*64/45)));
   const env=.044+.956*Math.exp(-Math.abs(j-22)*.268);
   const length=H*(.004+lv*(.025+env*(.189+.097*seed(j+80))));
   const width=step*(.67+.22*env);
   D('strokes',j%10,px,baseline,width,length,0,1,.5,1,false,true);
   c.save();c.lineWidth=step*(.16+.16*env);c.strokeStyle='#100e0e';c.lineCap='round';
   c.beginPath();c.moveTo(px,baseline+length*.45);c.lineTo(px,baseline-length*.92);c.stroke();c.restore();
   c.save();c.translate(px,baseline);c.scale(1,-1);
   D('strokes',j%10,0,0,width*.93,length*.73,.016*wind(t,j),.83,.5,1,false,true);
   if(lv>.22){
    const drip=frac(t*(.19+.16*seed(j+52))+seed(j+26));
    ellipse(c,0,-length*(.65+.31*drip),step*.067,H*.004,'#160f0c',lv*Math.sin(PI*drip));
   }
   c.restore();
   ellipse(c,px,baseline,step*.91,H*.006,'#140e0d',.83);
  }
  break;}
 case 'desertResonance':{
  const x=w*.5,ground=h*.758,rockH=Math.min(u*.608,w*.56);
  const cy=ground-rockH*.616+wind(t,1)*u*.023;
  // Atmospheric perspective over the distant mesas. Keep the foreground
  // sand clear of the sky wash to preserve the relief beneath each wave.
  const sky=c.createLinearGradient(0,0,0,h*.72);
  for(const [p,col] of [[0,'#1e2d51ac'],[.36,'#99787960'],[.69,'#ffd4a985'],[.83,'#e1aca963'],[1,'#a8785400']])sky.addColorStop(p,col);
  c.fillStyle=sky;c.fillRect(0,0,w,h*.72);
  glow(c,w*.893,h*.465,u*.46,'#fff4ce',.72);
  const sand=c.createLinearGradient(0,h*.596,0,h);
  sand.addColorStop(0,'#46162100');sand.addColorStop(.52,'#7d391e74');sand.addColorStop(1,'#240d17ab');
  c.fillStyle=sand;c.fillRect(0,h*.596,w,h*.404);
  // Relative depths are fixed while each rock has a separate period and phase.
  const stones=[[.092,.485,.205],[.206,.277,.194],[.279,.403,.076],[.307,.536,.103],[.035,.562,.044],
   [.685,.543,.054],[.768,.464,.196],[.857,.57,.052],[.917,.459,.121],[.976,.566,.053]];
  const sheet=desertSheet(c,A('atlas'));
  for(let j=0;j<stones.length;j++){
   const [p,f,k]=stones[j],phase=t*(.631+.5*seed(j+51))+j*2.41;
   const px=p*w,py=ground-(.75-f)*Math.min(h,w)+u*(.015+.084*k)*Math.sin(phase);
   const size=Math.min(u*k,w*k*.73);
   const depth=smooth(.04,.19,k);
   glow(c,px+size*.35,py+size*.16,size*.74,'#ffb243',.24+.25*depth);
   c.save();c.translate(px,py);c.rotate(Math.sin(phase*.63)*.079);
   if(sheet){
    const width=size*(.74+.14*seed(j+7));
    c.globalAlpha=.51+.49*depth;
    c.drawImage(sheet,...srcRect(id,'atlas',j,sheet),-width/2,-size*.59,width,size*1.18);
   }
   // Short strata and hot fissures in local coordinates follow the stone.
   for(let n=0;n<14;n++){
    const a=seed(j*27+n),b=seed(491+j*27+n);
    const sx=(a-.48)*size*.29,sy=(b-.49)*size*.46;
    c.beginPath();c.moveTo(sx,sy);c.lineTo(sx+.024*size,sy-size*.054);
    c.lineTo(sx+.019*size,sy-size*(.064+.09*a));
    c.lineWidth=Math.max(.42,size*(.004+.013*b));c.globalAlpha=(.15+.53*depth)*a;
    c.strokeStyle=a>.78?'#ffd278':'#371620';c.stroke();
   }
   c.restore();
   ellipse(c,px,ground-u*(.074-.25*k),size*.65,size*.064,'#6c2e15',.13*depth);
   ellipse(c,px,ground-u*(.074-.25*k),size*.37,size*.039,'#471f12',.28);
  }
  for(let i=0;i<80;i++){
   const f=frac(seed(i+31)+t*(.011+.013*seed(i+89)));
   const py=ground+u*(.19*seed(i+75)-.11+.009*wind(t,i));
   ellipse(c,f*w,py,u*(.001+.009*seed(i+70)),u*.0011,'#ffe1ac',.27*Math.sin(f*PI));
  }
  // Grazing sunlight picks up small wind ripples in the foreground.
  for(let j=0;j<94;j++){
   const d=seed(64+j),px=w*seed(164+j),py=ground+h*(.095+.15*d);
   const span=u*(.022+.12*seed(j+12))*d;
   c.beginPath();c.moveTo(px-span,py);c.quadraticCurveTo(px,py-u*.012*d,px+span,py+u*.016*d);
   c.lineWidth=u*(.001+.004*d);c.strokeStyle=j%3?'#31172745':'#ffc88749';c.stroke();
  }
  ellipse(c,x,ground,u*.185,u*.024,'#421605',.38);
  eventRings(c,x,ground,Math.min(w*.396,u*.68),t,s,u,'#ff6009');
  glow(c,x,ground,rockH*.62,'#ff740d',.068+.19*(s.desertRings?.[0]?.strength||0));
  c.save();c.translate(x,cy);c.rotate(.031*wind(t*.74,2));
  const rw=rockH*.897;
  D('stone',0,0,0,rw,rockH,0,1,.5,.5,false,true);
  // The central face falls into shade while the exposed east rim stays warm.
  c.save();c.scale(rw,rockH);c.beginPath();c.moveTo(-.33,-.159);
  c.lineTo(-.076,-.282);c.lineTo(.185,-.236);c.lineTo(-.036,.403);c.closePath();
  const umbra=c.createLinearGradient(-.24,0,.13,.07);
  umbra.addColorStop(0,'#26152800');umbra.addColorStop(.62,'#240e18a0');umbra.addColorStop(1,'#1d071300');
  c.fillStyle=umbra;c.fill();c.restore();
  for(let j=0;j<24;j++){
   const v=Math.max(...L.slice(Math.floor(j*64/24),Math.floor((j+1)*64/24)));
   const stem=desertStem(j,v);
   const px=rw*(stem.x-.5),base=rockH*(stem.y-.5),height=rockH*stem.height*(.59+.41*seed(j+151))*(.78+.22*smooth(0,4,Math.min(j,23-j)));
   const width=rw*.033;
   // Occlusion at the lower edge of each light well.
   ellipse(c,px,base+height*.21,width*.71,width*.57,'#321212',.69);
   glow(c,px,base,width*2.6,'#ff4700',.14+.58*v);
   D('lava',j%9,px,base,width,height,0,.55,.5,.67,false,true);
   D('lava',j%9,px,base,width*.63,height*.97,0,.86*v,.5,.67,false,true);
   tube(c,px,base+height*.28,height,width*.62,'#ff5305',.89);
   tube(c,px,base+height*.26,height*.98,width*.262,'#fff5bc',.45+.51*v);
   ellipse(c,px,base,width*.29,width*.4,'#fff3bb',v);
  }
  c.restore();break;}
 case 'cellularWave':{
  const r=Math.min(w*.351,u*.36),x=w*.5+.018*u*wind(t*.5,6),y=h*.475+.019*u*wind(t,5);
  const rx=r*(1.136+.047*bass+.024*wind(t,3)),ry=r*(.947+.051*beat-.019*wind(t,3));
  c.save();c.fillStyle='#10091b52';c.fillRect(0,0,w,h);
  const contacts=[];
  for(let j=0;j<9;j++){
   const a=j*TAU/9+.067*wind(t*.47,j)+.027*mid;
   const radius=r*(.249+.202*seed(j+11)),squeeze=.5+.5*wind(t*.9,j+4);
   const reach=1/Math.hypot(Math.cos(a)/rx,Math.sin(a)/ry);
   const depth=.135+.27*squeeze+.065*bass;
   const dist=reach+radius*(1-depth),sx=radius*(1-.21*depth),sy=radius*(1+.27*depth);
   const half=Math.sqrt(depth)*radius*.99;
   contacts.push([a,reach,half]);
   c.save();c.translate(x,y);c.rotate(a);
   D('atlas',j%4,dist,0,sx*2,sy*2,0,.72,.5,.5,false,true);
   // Smooth liquid meniscus joins the facing surfaces at their instantaneous contact.
   for(const sign of [-1,1]){
    const color=sign>0?'#ffc27e':'#a3f6ff';
    c.beginPath();c.moveTo(reach-half*.76,sign*half*1.76);
    c.quadraticCurveTo(reach,sign*half*.48,dist-sx*.34,sign*sy*.94);
    const sheen=c.createLinearGradient(reach-half,0,dist,0);
    sheen.addColorStop(0,'#94e4ff');sheen.addColorStop(.44,'#fff2ce');sheen.addColorStop(1,'#ff5fa9');
    c.strokeStyle=sheen;c.globalAlpha=.91;c.lineWidth=u*(.003+.008*depth);c.stroke();
    const p=.5+.5*wind(t*1.7,j+sign);
    c.globalAlpha=.28;c.lineWidth=u*.017;c.stroke();c.globalAlpha=1;
    ellipse(c,reach+half*(p-.5)*.83,sign*half*(1.24-.32*p),u*.006,u*.004,color,.84);
    glow(c,reach,sign*half*.99,u*.034,color,.52+.25*mid);
   }
   c.restore();
  }
  // Depress the boundary at each contact, with volume restored at the sides.
  c.save();c.translate(x,y);c.beginPath();
  for(let j=0;j<=120;j++){
   const a=TAU*j/120,rad=1/Math.hypot(Math.cos(a)/rx,Math.sin(a)/ry);
   let d=rad;
   for(const [b,reach,half] of contacts){
    const cosine=Math.cos(a-b);
    if(cosine>.85){
     // Round off the join between the meniscus and the free surface.
     const limit=(reach-.31*half)/cosine,blend=.24*half;
     const q=clamp(.5+.5*(limit-d)/blend);
     d=lerp(limit,d,q)-blend*q*(1-q);
    }
   }
   c.lineTo(d*Math.cos(a),d*Math.sin(a));
  }
  c.closePath();
  // Both sides of the glass edge follow the contact-deformed contour.
  const edgeInk=c.createLinearGradient(-rx,-ry,rx,ry);
  for(const [f,col] of [[0,'#ff905c'],[.24,'#88eaff'],[.43,'#fff8ef'],[.66,'#cd53de'],[1,'#ffc05e']])edgeInk.addColorStop(f,col);
  c.lineWidth=u*.009;c.strokeStyle=edgeInk;c.stroke();
  c.clip();
  c.fillStyle='#140923';c.fillRect(-rx,-ry,2*rx,2*ry);
  D('orb',0,0,0,rx*2.07,ry*2.08,.032*wind(t,7),1,.5,.5,false,true);
  c.save();c.globalCompositeOperation='screen';
  glow(c,-rx*.28,ry*.36,ry*.94,'#f83f8f',.25+.26*mid);
  glow(c,rx*.39,-ry*.32,ry*.76,'#4cc9ff',.19+.23*high);
  for(let j=0;j<34;j++){
   const a=TAU*seed(j+121)+t*(.18+.11*seed(j+61)),d=.2+.69*seed(j+71);
   const size=ry*(.014+.076*seed(j+104)**4);
   glow(c,rx*d*Math.cos(a),ry*d*Math.sin(a),size,j%3?'#ffbb52':'#fefcff',.35+.48*L[j]);
  }
  c.restore();
  for(let j=0;j<92;j++){
   const p=frac(seed(j)+t*(.046+.086*seed(j+17)));
   const tx=rx*(1.93*seed(j+45)-.965+.06*Math.sin(p*TAU+j));
   const size=u*(.0012+.006*seed(j+31)**3);
   ellipse(c,tx,ry*(1-2*p),size,size,j%3?'#ffba62':'#96e9ff',Math.sin(PI*p)*(.49+.46*high));
  }
  for(let j=0;j<31;j++){
   const f=j/30,tx=rx*(f-.5)*1.61;
   const lv=Math.max(...L.slice(Math.floor(j*64/31),Math.floor((j+1)*64/31)));
   const base=ry*(.257+.039*Math.cos(f*TAU)),height=ry*(.04+lv*(.31+.72*seed(j+6))*(.39+.61*Math.sin(PI*f)));
   const tint=f<.4?'#ff9926':f<.72?'#fe32a1':'#ff638c',width=rx*.064;
   D('prism',Math.round(9*f),tx,base,width,height,0,1,.5,.962,false,true);
   glow(c,tx,base,rx*.23,tint,.31+.68*lv);
   tube(c,tx,base,height*.93,width*.32,'#fff1c2',.42+.51*lv);
   const halo=rx*(.026+.072*lv);
   glow(c,tx,base-height,halo,tint,.47*lv);
   ellipse(c,tx,base-height,width*.29,width*.31,'#fff4fd',lv*.87);
   c.save();c.translate(tx,base);c.scale(1,-.37);
   D('prism',Math.round(9*f),0,0,width,height,.08*wind(t,j),.245,.5,.966,false,true);
   c.restore();
  }
  c.restore();c.restore();break;}
 case 'mobiusLoop':{
  const x=w*.5,y=h*.462,rw=Math.min(w*.988,h*1.69),rh=rw*.478;
  const tilt=wind(t,5)*.026,centerY=y+u*.009*wind(t,2),ground=centerY+rh*.456;
  renderedFloor(c,A('floor'),w,h,t,ground/h-.051,bass);
  c.save();c.fillStyle='#040407a6';c.fillRect(0,0,w,h);
  glow(c,x+rw*.28,ground,rh*.42,'#ff9206',.17+.28*bass);
  // Project both contact points into the floor. A raised loop loses
  // brightness and its image moves away from the contact line.
  c.save();c.beginPath();c.rect(0,ground,w,h-ground);c.clip();
  c.globalCompositeOperation='screen';
  for(const k of [-1,1]){
   const dx=k*rw*.289,dy=rh*.446;
   const foot=x+dx*Math.cos(tilt)-dy*Math.sin(tilt);
   const gap=Math.max(0,ground-centerY-dy*Math.cos(tilt)-dx*Math.sin(tilt));
   const power=(.76+.22*L[k<0?12:52])/(1+gap*29/rh);
   c.save();c.translate(foot,ground+gap*.37);
   c.scale(.54,1);
   glow(c,0,0,rh*.367,'#ff830e',power*.84);
   c.scale(.39,1);glow(c,0,0,rh*.266,'#fff0aa',power);
   c.restore();
  }
  c.restore();
  ellipse(c,x,ground,rw*.463,rh*.056,'#000000',.77);
  c.save();c.beginPath();c.rect(0,ground,w,h-ground);c.clip();c.translate(x,ground);c.scale(1,-.37);c.translate(0,centerY-ground);
  D('atlas',0,0,0,rw,rh,tilt,.43,.5,.5,false,true);c.restore();
  // The polished floor falls off quickly outside the two contact patches.
  const falloff=c.createLinearGradient(0,ground,0,h);
  falloff.addColorStop(0,'#03020700');falloff.addColorStop(1,'#030207e5');
  c.fillStyle=falloff;c.fillRect(0,ground,w,h-ground);
  glow(c,x-rw*.32,ground,rh*.24,'#ff9f37',.19+.21*mid);
  c.translate(x,centerY);c.rotate(tilt);
  D('atlas',0,0,0,rw,rh,0,1,.5,.5,false,true);
  // Catch the cool strip light across the upper left winding.
  c.save();c.globalCompositeOperation='screen';c.scale(rw,rh);
  const steel=c.createLinearGradient(-.42,0,-.025,0);
  for(const [f,col] of [[0,'#ffb45200'],[.37,'#fbd59766'],[.73+.07*wind(t,2),'#f8ffffdd'],[1,'#9abcf100']])steel.addColorStop(f,col);
  c.strokeStyle=steel;
  for(let i=0;i<10;i++){
   const v=i/9;
   c.lineWidth=.0027+.0029*(1-v);
   c.beginPath();c.moveTo(-.445,-.194+.094*v);
   c.bezierCurveTo(-.36,-.527+.175*v,-.19,-.442+.079*v,-.028,-.19+.111*v);c.stroke();
  }
  c.restore();
  // Sample the visible lower lip using a cubic interpolation in ribbon coordinates.
  const edge=[.668,.871,.938,.902,.803,.695,.564,.45,.336,.279,.258,.277,.38];
  const surface=f=>{
   const q=clamp(f)*(edge.length-1),i=Math.min(edge.length-2,Math.floor(q)),v=q-i;
   const a=edge[Math.max(0,i-1)],b=edge[i],d=edge[i+1],e=edge[Math.min(edge.length-1,i+2)];
   return (b+.5*v*(d-a+v*(2*a-5*b+4*d-e+v*(3*(b-d)+e-a)))-.5)*rh;
  };
  const along=f=>(f-.5)*rw*.936;
  // A continuous illuminated rim follows the same spline as the stems.
  c.save();c.globalCompositeOperation='screen';c.beginPath();
  for(let j=0;j<=144;j++){
   const f=j/144;
   if(j)c.lineTo(along(f),surface(f));else c.moveTo(along(f),surface(f));
  }
  for(const [thick,color] of [[.027,'#ea8b263c'],[.009,'#ffc15ea5'],[.003,'#fff4d8']]){
   c.lineWidth=rh*thick;c.strokeStyle=color;c.stroke();
  }
  c.restore();
  // Parallel threads along the fold share the same changing reflection.
  const spec=.73+.13*Math.sin(.79*t);
  c.save();c.globalCompositeOperation='screen';
  const glint=c.createLinearGradient(-rw*.5,0,rw*.5,0);
  glint.addColorStop(0,'#aa5a2024');glint.addColorStop(.17,'#ffc67899');
  glint.addColorStop(spec-.19,'#b351100d');glint.addColorStop(spec,'#f9fcffdf');
  glint.addColorStop(spec+.12,'#93b6e753');glint.addColorStop(1,'#ffeca654');
  c.strokeStyle=glint;
  for(let j=0;j<6;j++){
   c.beginPath();c.lineWidth=rh*(j?.0018:.004);
   for(let i=0;i<=96;i++){
    const f=i/96,shift=(.003+j*.009)*rh*Math.sin(PI*f);
    c.lineTo(along(f),surface(f)+shift);
   }
   c.globalAlpha=j?.46:.94;c.stroke();
  }
  c.restore();
  const stems=[];
  for(let i=0;i<64;i++){
   const f=i/63,px=along(f),py=surface(f),lv=L[i],bw=rw*.0148;
   const depth=.62+.47*f;
   const near=.25*L[Math.max(0,i-1)]+.5*lv+.25*L[Math.min(63,i+1)];
   const ht=Math.min(centerY+py+px*Math.sin(tilt)-u*.07,rh*(.008+(.081+.143*seed(i+57))*depth*(.81*lv+.19*near)));
   const slope=(surface(f+.004)-surface(f-.004))/(.008*rw*.936);
   const angle=.17*Math.atan(slope)-.042;
   stems.push({px,py,ht,angle,lv,depth});
   c.save();c.translate(px,py);c.rotate(angle);c.fillStyle='#241100';c.globalAlpha=.29;c.fillRect(-bw*.61,-ht,bw*1.22,ht);c.restore();
   glow(c,px,py,bw*2.9,'#ff9008',.18+.49*lv);
   D('gold',i%10,px,py,bw*1.21*depth,ht,angle,1,.5,.985,false,true);
   c.save();c.translate(px,py);c.rotate(angle);
   tube(c,0,0,ht,bw*.48,'#ffad3f',.76+.24*lv);
   tube(c,0,0,ht*.96,bw*.22,'#fff9db',.53+.46*lv);c.restore();
   ellipse(c,px,py,bw*.45,u*.005,'#fff1bf',.6+.4*lv);
  }
  for(let i=0;i<74;i++){
   const f=seed(i+4),a=frac(seed(i+44)+t*(.092+.126*seed(i+78))),j=i%12;
   const side=i%4===0,drift=Math.sin(a*4.9+i)*rw*.052*a;
   const px=along(f)+drift+(side?a*a*(w*.6-along(f)):rw*.12*a);
   const py=surface(f)-a*(side?rh*.39:h*.57+surface(f));
   const size=u*(.016+.061*seed(i+34)**3)*(.84+.42*high);
   const alpha=smooth(0,.066,a)*(1-smooth(.82,1,a));
   D('fx',j,px,py,size,size,t*.89+i,alpha*(.56+.44*L[i%64]));
  }
  c.restore();
  c.save();c.beginPath();c.rect(0,ground,w,h-ground);c.clip();
  // Mirror both ends of each tilted bar through the same floor plane.
  for(const {px,py,ht,angle,lv,depth} of stems){
   const bx=x+px*Math.cos(tilt)-py*Math.sin(tilt);
   const by=centerY+px*Math.sin(tilt)+py*Math.cos(tilt);
   const ey=ground+(ground-by)*.37;
   const reach=ht*Math.cos(tilt+angle)*.37;
   if(ey>h||!lv)continue;
   const ex=bx+ht*Math.sin(tilt+angle);
   const shine=c.createLinearGradient(bx,ey,ex,ey+reach);
   shine.addColorStop(0,'#ffae47ac');shine.addColorStop(1,'#ff862100');
   c.save();c.globalAlpha=.82*lv;c.strokeStyle=shine;c.lineWidth=rw*.014*depth;
   c.beginPath();c.moveTo(bx,ey);c.lineTo(ex,ey+reach);c.stroke();c.restore();
   c.save();c.globalAlpha=.53*lv;c.strokeStyle='#ffd281';c.lineWidth=rw*.004*depth;
   c.beginPath();c.moveTo(bx,ey);c.lineTo(bx+ht*Math.sin(tilt+angle),ey+reach);c.stroke();c.restore();
  }
  c.restore();break;}
 case 'balletLight':{
  const z=Math.min(h*.935,w*.98),x=w*.54,y=h*.517+z*.44;
  const prima=im?.['ballet.glb'],anchor=prima?.ballet;
  const scale3D=.431,metre=z*scale3D;
  const place=(time,k)=>{
   const p=anchor(time,k);
   return {x:p.x*scale3D,y:-p.y*scale3D};
  };
  const pose=balletPose(t);
  if(anchor){
   const pelvis=place(t,0);
   pose.hipX=pelvis.x;pose.hipY=pelvis.y;
  }
  const hx=x+z*pose.hipX,hip=y+z*pose.hipY;
  const {torso,lift}=pose,sx=hx+z*.207*Math.sin(torso),sy=hip-z*.207*Math.cos(torso);
  // The toe is the fixed end of the supporting chain.
  c.save();c.translate(x,y);c.scale(1,.075);glow(c,0,0,z*.19,'#000000ee');c.restore();
  // Toe contact stays in place while the skirt casts a moving soft shadow.
  ellipse(c,x,y,z*.04,z*.005,'#0b0707',.89);
  ellipse(c,hx-z*.06,y-z*.007,z*.21,z*.011,'#130f16',.23);
  const foot=anchor?place(t,3):balletFoot(pose);
  const proximity=Math.exp(foot.y*11);
  ellipse(c,x+foot.x*z,y,z*(.048-.021*proximity),z*.006,'#0b0707',.53*proximity);
  const joint=[hx-z*.235*.914*Math.sin(pose.thigh),hip+z*.235*.914*Math.cos(pose.thigh)];
  // Two silk trains, with a travelling wave that vanishes at the seam.
  const silk=A('atlas');
  // Rasterize on integer columns before placing the fabric at the
  // fractional hip position. No alpha overlap between adjacent strips.
  const silkLayer=silk&&paintLayer(c,z*.56);
  if(silk)for(let j=0;j<2;j++){
   const [a,b,sw,sh]=srcRect(id,'atlas',j,silk),len=z*(j?.65:.82),N=32;
   const g=silkLayer.getContext('2d'),baseline=z*.24;
   g.clearRect(0,0,silkLayer.width,silkLayer.height);
   c.save();c.translate(hx,hip);c.scale(j?1:-1,1);
   const arc=f=>{
    const lag=balletPose(t-f*.88);
    if(anchor)lag.hipY=place(t-f*.88,0).y;
    const sag=.202-(j?.105:.061)*lag.cloth;
    return z*(lag.hipY-pose.hipY+sag*Math.sin(f*2.48)+f*(.064*Math.sin(f*7-t*1.7+j*3)-.159*j)+.016*f*Math.sin(13*f-2.3*t+j));
   };
   for(let i=0;i<N;i++){
    const left=Math.round(i*len/N),right=Math.round((i+1)*len/N);
    if(right<=left)continue;
    const f=left/len,end=Math.min(1,right/len),d=arc(f);
    g.save();g.transform(1,(arc(end)-d)/(right-left),0,1,left,baseline+d);
    g.drawImage(silk,a+sw*f,b,sw*(end-f),sh,0,-z*.09,right-left,z*.18);g.restore();
   }
   c.drawImage(silkLayer,0,-baseline);c.restore();
  }
  if(anchor){
   c.save();
   c.translate(x,y-1.18*metre);
   prima.drawModel3D(c,metre*2.57,metre*2.36,{softLight:true,stageHeight:2.36},t,s,skinSurface);
   c.restore();
   const head=place(t,4);
   glow(c,x+z*head.x,y+z*head.y,z*.055,'#ffda99',.13);
  }else{
   drawBalletBody(c,x,y,z,pose,foot,joint,A('rig'));
   // A soft key light follows the cheek as the chin turns.
   c.save();c.translate(sx,sy+.041*z);c.rotate(pose.head);c.globalCompositeOperation='screen';
   glow(c,z*.029,-z*.082,z*.05,'#ffcc94',.34);
   glow(c,-z*.018,-z*.126,z*.038,'#ffedcc',.29);
   c.restore();
   const trailing=balletPose(t-.65),swing=pose.hipX-trailing.hipX;
   const extension=smooth(.54,1.54,lift),lagged=smooth(.54,1.54,trailing.lift);
   const rise=.073*extension+.03*lagged;
   c.save();c.translate(hx,hip);c.rotate(.035+.171*pose.cloth+.43*swing);
   // A sheer underskirt catches up with the outer folds after each change of direction.
   D('skirt',0,-z*(.067+swing*.33),z*(.098-rise*.56),z*.55,z*.31,.068*(trailing.lift-pose.lift)+rise,.27);
   // The waist stays pinned. Gravity and the trailing hip drive the hem.
   const skirt=A('skirt');
   if(skirt){
    const [a,b,sw,sh]=srcRect(id,'skirt',0,skirt);
    const [dw,dh]=getFit(im,id,'skirt',0,z*.537,z*.299);
    // Keep one continuous sheet. The waist is the origin for both shears.
    const drag=z*(.016*Math.sin(t*1.86-2.6)+.33*swing+.041*(trailing.lift-lift));
    const fall=z*(.011*Math.cos(2.47*t-1)-.013*pose.cloth-.28*rise);
    c.transform(1,1.24*rise*z/dw,drag/dh,1+fall/dh,0,0);
    c.drawImage(skirt,a,b,sw,sh,-dw/2-z*.067,-dh/2+z*.083,dw,dh);
   }
   c.restore();
  }
  c.save();c.globalCompositeOperation='lighter';
  for(let i=0;i<48;i++){
   const f=frac(t*(.31+.13*seed(i+2))+seed(i+19)),side=i%2?1:-1;
   const px=hx+side*z*(.15+.62*f)*(.63+.45*seed(i+4)),py=hip+z*(.15+f*(.37-seed(i+7))-.22*Math.sin(f*PI));
   D('fx',i%12,px,py,z*.039,z*.032,side*f*2,Math.sin(PI*f)*(.36+.39*high));
  }
  // Glitter leaves the fingertips tangentially and settles under gravity.
  for(let j=0;j<26;j++){
   const f=frac(t*.94+j/26),age=f/.94;
   const past=!anchor&&balletPose(t-age),before=!anchor&&balletPose(t-age-.04);
   for(const side of [-1,1]){
    const sample=(time,legacy)=>{
     if(!anchor)return balletArm(legacy,side);
     const p=place(time,side<0?1:2);
     return {tx:p.x,ty:p.y};
    };
    const hand=sample(t-age,past),prev=sample(t-age-.04,before);
    const vx=(hand.tx-prev.tx)*11,vy=(hand.ty-prev.ty)*11;
    for(let q=0;q<3;q++){
     const k=j*6+q*2+(side+1)/2;
     const px=x+z*(hand.tx+age*(vx+side*(.025+.154*seed(k+31))));
     const py=y+z*(hand.ty+age*(vy-.21*seed(k+16)+age*.301));
     const r=z*(.00075+.002*seed(k+712)),alpha=(1-f)**1.6*(.54+.4*seed(k));
     ellipse(c,px,py,r,r,'#fff6e7',alpha);
     if(q===0)glow(c,px,py,r*4,'#ffeacb',alpha*.49);
    }
   }
  }
  c.globalAlpha=1;
  const base=h*.53+z*.316;
  L.forEach((v,i)=>{
   const f=i/63,px=w*(.04+.92*f),len=z*(.002+v*(.009+.151*Math.sin(PI*f)**2)*(.46+.64*seed(i+71))),r=Math.min(z*.0045,w*.0045);
   glow(c,px,base-len*.36,r*(2+4*v),'#ffeadfa0',.24+v*.46);
   tube(c,px,base,len,r*1.07,'#ffe8d4',.75+.25*v);

  });c.restore();break;}
 case 'lightningWave':{
  // The large wave stays continuous as narrow peaks brighten individual forks.
  const center=h*.478,amp=Math.min(h*.133,w*.112),pulse=.55*bass+.28*mid+.17*high;
  const strength=f=>{
   const p=clamp(f)*63,j=Math.floor(p);
   return lerp(L[j],L[Math.min(63,j+1)],p-j);
  };
  // Evaluate the same 64 control points for cloud illumination and
  // all four filaments, with interpolation between frequency bins.
  const points=L.map((lv,i)=>{
   const f=i/63,v=.54*lv+.23*(L[Math.max(0,i-1)]+L[Math.min(63,i+1)]);
   const swell=(.34+.62*Math.sin(PI*f))*(.39+.34*pulse+.73*v);
   const detail=.145*(lv-v)*Math.cos(31*f+t*.92);
   return center+amp*(swell*Math.sin(f*TAU*2.58+t*.71+.15*bass)+detail);
  });
  const wave=f=>{
   const q=clamp(f)*63,j=Math.min(62,Math.floor(q)),v=q-j;
   const a=points[Math.max(0,j-1)],b=points[j],d=points[j+1],e=points[Math.min(63,j+2)];
   return b+.5*v*(d-a+v*(2*a-5*b+4*d-e+v*(3*(b-d)+e-a)));
  };
  c.fillStyle='#02081889';c.fillRect(0,0,w,h);
  for(let i=0;i<15;i++){
   const f=frac(i*.618+t*(.011+.008*seed(i+3))),x=(f*1.9-.45)*w,y=center+amp*(seed(i+23)*3.4-1.7)+u*.034*wind(t,i);
   const r=u*(.49+.37*seed(i+4)),light=Math.exp(-Math.abs(y-wave(x/w))/(amp*(.69+.33*seed(i+34))));
   const angle=wind(t,i)*.092,charge=light*(.59*strength(x/w)+.41*beat);
   // Diffuse cloud edge, followed by the compact illuminated core.
   const opacity=.019+.018*pulse+.036*light+.153*charge;
   D('atlas',i,x,y,r,r*.68,angle,opacity*.77);
   D('atlas',i,x+.03*r,y-.018*r,r*1.11,r*.73,angle-.11,opacity*.46);
   if(charge>.015){
    c.save();c.globalCompositeOperation='screen';
    D('atlas',i,x,y,r,r*.68,angle,.23*charge);
    glow(c,x,wave(x/w),r*.42,'#579eff',charge*.31);c.restore();
   }
  }
  const haze=c.createLinearGradient(0,center-amp*2.4,0,center+amp*2.4);
  for(const [pos,col] of [[0,'#03091499'],[.28,'#04102296'],[.5,'#040b1826'],[.72,'#040b18aa'],[1,'#030914']])haze.addColorStop(pos,col);
  c.fillStyle=haze;c.fillRect(0,0,w,h);
  glow(c,w*.5,center,Math.max(w,h)*.63,'#5da6ff',.035+.105*pulse+.08*beat);
  c.save();c.globalCompositeOperation='lighter';
  for(let i=0;i<19;i++){
   const f=i/18;
   glow(c,w*f,wave(f),u*(.14+.06*pulse),'#226dff83',.069+.23*strength(f)+.14*beat);
  }
  const stroke=(width,ink,a)=>{c.lineWidth=Math.max(.46,u*width);c.strokeStyle=ink;c.globalAlpha=clamp(a);c.stroke();};
  c.lineJoin='round';
  for(let k=3;k>=0;k--){
   const clock=t*(6.1+k*1.25),phase=Math.floor(clock),blend=smooth(0,1,frac(clock));
   c.beginPath();
   for(let i=0;i<=384;i++){
    const f=i/384,v=strength(f),jitter=lerp(seed(i+k*96+phase*419),seed(i+k*96+(phase+1)*419),blend)-.5;
    const fork=k?amp*(.31+.18*k)*Math.sin(PI*f*2.4)*Math.sin(f*(18+k*2)+t*1.2+k):0;
    const y=wave(f)+fork+u*(.005+.012*v)*(jitter+Math.sin(f*113+t*4+k)*.45);
    c.lineTo(f*w,y);
   }
   if(!k){
    stroke(.033,'#2358ff',.068+.072*pulse);
    stroke(.015,'#317dff',.131);
    stroke(.005,'#579aff',.42);
    stroke(.0024,'#f5ffff',.95);
   }else stroke(.0014,'#a8ccff',(.75+.23*mid)*(k===1?1:.68));
  }
  for(let i=0;i<64;i++){
   const f=i/63,v=L[i],x=w*f,y=wave(f);
   if(v<=0)continue;
   c.globalAlpha=1;glow(c,x,y,u*.061,'#488aff8c',v*.72);
   c.beginPath();c.moveTo(x,y);
   for(let j=1;j<=13;j++){
    const q=j/13;
    c.lineTo(x+amp*v*(.43*q+.065*wind(t,j+i)),y+(i%2?-1:1)*amp*v*(q*.42+.105*Math.sin(j*2.5+i+t*6)));
   }
   stroke(.001,'#80c1ff',v*.42);
  }
  c.restore();break;}
 case 'retroMountains':{
  const x=w*.5,edge=h*.714,r=Math.min(w*.318,h*.283),y=edge-r*1.094;
  c.fillStyle='#060813b3';c.fillRect(0,0,w,edge);
  const dusk=c.createLinearGradient(0,0,0,edge);
  dusk.addColorStop(0,'#130f1cb5');dusk.addColorStop(.56,'#802c3b42');dusk.addColorStop(1,'#31132900');
  c.fillStyle=dusk;c.fillRect(0,0,w,edge);
  glow(c,x,y,r*1.55,'#ff5749a6',.53+.24*bass);
  D('atlas',0,x,y,2*r,2*r);
  D('ridge',0,x,edge,w,r*.96,0,1,.5,1,false,true);
  const mist=c.createLinearGradient(0,edge-r*.5,0,edge);
  mist.addColorStop(0,'#160d1800');mist.addColorStop(1,'#0f0a13eb');
  c.fillStyle=mist;c.fillRect(0,edge-r*.5,w,r*.5);
  const sea=A('floor'),depth=h-edge;
  const swell=q=>(.001+.021*q*q)*Math.sin(q*70.52-t*(1.43+.94*q)+Math.sin(q*183.18+t*.81));
  c.fillStyle='#0a0713';c.fillRect(0,edge,w,depth);
  if(sea){
   const [sw,sh]=dim(sea);c.save();c.globalAlpha=.72;
   for(let j=0;j<86;j++){
    const f=j/86,dy=depth/86,sway=swell(f);
    c.drawImage(sea,(.056+sway)*sw,(.635+.35*f)*sh,sw*.888,sh*.35/86,0,edge+depth*f,w,dy+.7);
   }
   c.restore();
  }
  // The sky darkens away from the sun's path. Each crest has a lit
  // leading edge and a shadow that follows the same displaced crest.
  for(let j=0;j<60;j++){
   const f=j/60,y0=edge+depth*f,s=u*(.011+.22*f)*wind(t*1.22,j);
   const half=r*(.071+.64*seed(j+11))*(.64+.36*f);
   const xx=x+s+w*swell(f);
   ellipse(c,xx,y0+depth*.012,half,depth*.014,'#09091c',.57);
   ellipse(c,xx,y0,half*.86,depth*.006,'#ff8668',(.21+.26*wind(t*2,j))*(1-.38*f));
  }
  const stride=w*.747/28;
  const ink=c.createLinearGradient(w*.1,0,w*.9,0);
  for(const [p,col] of [[0,'#803241'],[.3,'#ff816b'],[.5,'#ffb384'],[.75,'#ff7656'],[1,'#792737']])ink.addColorStop(p,col);
  c.save();c.globalCompositeOperation='lighter';
  for(let j=0;j<29;j++){
   const a=Math.floor(j*64/29),b=Math.floor((j+1)*64/29),f=j/28,px=x+stride*(j-14);
   let v=0;for(let k=a;k<b;k++)v=Math.max(v,L[k]);
   const bar=u*(.002+.15*v*(.11+.89*Math.sin(PI*f)**1.45)*(.24+.81*seed(j+81))),bw=stride*.62;
   glow(c,px,edge-bar*.4,bar*.97,'#fa60496a',.38);
   c.fillStyle=ink;c.fillRect(px-bw*.5,edge-bar,bw,bar);
   c.fillStyle='#ffd09980';c.fillRect(px-bw*.5,edge-bar,bw,Math.min(1,bar));
   for(let j=0;j<10;j++){
    const q=j/10;c.globalAlpha=.28*(1-q)*v;
    c.fillStyle=ink;const delta=q*bar*.91,spread=bw*(1+q*.76);
    c.fillRect(px-w*swell(delta/depth)/.888-spread/2,edge+delta,spread,bar*.073);
   }
   c.globalAlpha=1;
  }
  for(let i=0;i<105;i++){
   const q=seed(i),px=x+r*(seed(i+10)-.5)*(.44+q)+r*.055*wind(t,i);
   c.globalAlpha=(.12+.26*bass)*(.54+.46*Math.sin(i+t*2.5))*(1-q*.73);
   c.fillStyle='#ff9464';c.fillRect(px,edge+q*depth,r*(.018+q*.26),u*.0022);
  }
  c.restore();break;}
 case 'dashboardPulse':{
  const z=Math.min(w/1.43,h),x=w*.5,cy=h*.49+z*.391,r=z*.504;
  c.fillStyle='#01081177';c.fillRect(0,0,w,h);
  // Thirty-three bevelled instrument segments span all 64 input bins.
  c.save();c.translate(x,cy);
  c.save();c.textAlign='center';c.textBaseline='middle';
  for(const side of [-1,1]){
   const a=r*side*1.26,b=-r*.56,q=r*.258;
   ellipse(c,a,b,q,q,'#07121b',.94);
   const glass=c.createLinearGradient(a-q,b-q,a+q,b+q);
   for(const [stop,ink] of [[0,'#92cfee33'],[.41,'#487fa20c'],[.42,'#00040e66'],[1,'#17344f22']])glass.addColorStop(stop,ink);
   ellipse(c,a,b,q*.97,q*.97,glass);
   ring(c,a,b,q*1.034,'#a3d9ed',z*.002,.36,PI*1.14,PI*1.81);
   ring(c,a,b,q,'#4b748b',z*.004,.74,PI*.77,PI*2.23);
   for(let i=0;i<=8;i++){
    const ang=PI*(.77+1.46*i/8);
    ring(c,a,b,q*.86,i===8?'#ff7033':'#9adde9',q*.12,.8,ang,ang+.04);
   }
   // Spread RPM across the low band so a single bin cannot whip the needle.
   const rpm=.24+.57*(Number.isFinite(s.dashboardRpm)?clamp(s.dashboardRpm)
    :.55*bass+.0975*(L[1]+L[3]+L[5]+L[7])+.06*mid);
   const ang=PI*(.77+1.46*(side===1?.71+.009*wind(t*.35):rpm));
   c.beginPath();c.moveTo(a,b);c.lineTo(a+q*.72*Math.cos(ang),b+q*.72*Math.sin(ang));
   c.strokeStyle='#ff7847';c.lineWidth=z*.005;c.stroke();
   c.font='bold '+z*.027+'px Arial';c.fillStyle='#b7ecfa';c.fillText(side<0?'RPM':'FUEL',a,b+q*.51);
  }
  c.font='bold '+z*.035+'px Arial';c.fillStyle='#c3f7ff';
  for(let i=0;i<=8;i++){
   const a=PI*(1.14+.72*i/8);
   c.fillText(String(20*i),r*.852*Math.cos(a),r*.852*Math.sin(a));
  }
  c.font=z*.031+'px Arial';c.fillStyle='#82dcfd';c.fillText('km/h',0,-r*.59);c.restore();
  const ink=c.createLinearGradient(-r,0,r,0);
  for(const [p,col] of [[0,'#066091'],[.23,'#1dc6fb'],[.48,'#76ffff'],[.76,'#28ddff'],[1,'#0c5b9c']])ink.addColorStop(p,col);
  glow(c,0,-r,r*.93,'#07547163',.39+.42*bass);
  for(let i=0;i<33;i++){
   const f=i/32,k=Math.floor(64*i/33),end=Math.floor(64*(i+1)/33),v=Math.max(L[k],L[end-1]),a=PI*(1.14+.72*f);
   const dx=Math.cos(a),dy=Math.sin(a),len=z*(.012+v**1.46*(.039+.083*Math.sin(PI*f)**1.1)*(.56+.51*seed(i+9)));
   const stroke=(r0,r1,width,color,alpha)=>{
    c.strokeStyle=color;c.globalAlpha=alpha;c.lineWidth=z*width;
    c.beginPath();c.moveTo(dx*r0,dy*r0);c.lineTo(dx*r1,dy*r1);c.stroke();
   };
   stroke(r-z*.032,r-z*.013,.012,ink,.13+.25*v);
   stroke(r,r+len,.036,ink,.055+.091*v);
   stroke(r,r+len,.019,ink,.96);
   stroke(r+len-z*.005,r+len,.016,'#d7ffff',.22+.73*v);
  }
  c.restore();
  // The tachometer and the illuminated instrument rim are separate
  // from the steering wheel, which stays steady across bass hits.
  const wheel=z*1.99,top=cy-z*.161,steer=.066*wind(t,3);
  ring(c,x,cy,r*1.302,'#153149',z*.01,.5,PI*1.23,PI*1.77);
  ring(c,x,cy,r*1.307,'#98e8ff',z*.0018,.64,PI*1.37,PI*1.63);
  for(const side of [-1,1]){
   const px=x+side*r*1.26,py=cy-r*.56;
   const charge=side<0?bass:high;
   glow(c,px,py,r*.246,'#097ba7',.12+.27*charge);
   ellipse(c,px,py,z*.013,z*.013,'#b9ebff',.97);
   ring(c,px,py,r*.259,'#77cdf5',z*.0025,.38+.45*charge,PI*1.14,PI*1.89);
  }
  ring(c,x,cy,r*1.285,'#66c9ef',z*.003,.28+.23*mid,PI*1.23,PI*1.77);
  D('atlas',0,x-z*.044,top+wheel*.5,wheel,wheel,steer,.97,.5,.5,false,true);
  // The incident light stays fixed while the rim and grain steer.
  ring(c,x-z*.044,top+wheel*.5,wheel*.494,'#06141b',z*.022,.49,PI*1.24,PI*1.76);
  ring(c,x-z*.044,top+wheel*.5,wheel*.5,'#8acbea',z*.003,.56,PI*1.39,PI*1.61);
  // Twin seams follow the leather, with a highlight on the upper lip.
  c.save();c.translate(x-z*.044,top+wheel*.5);c.rotate(steer);
  for(const [ink,alpha] of [['#020710',.46],['#99bed4',.19]]){
   c.beginPath();
   for(let i=0;i<420;i++){
    const a=-PI/2+(seed(i+515)-.5)*1.52;
    const d=wheel*(.474+.021*seed(i+91))+(ink==='#020710'?0:z*.0013);
    const x=d*Math.cos(a),y=d*Math.sin(a);
    c.moveTo(x,y);c.lineTo(x+z*(.001+.006*seed(i+314)),y+z*.003*Math.cos(i));
   }
   c.strokeStyle=ink;c.globalAlpha=alpha;c.lineWidth=z*.0017;c.stroke();
  }
  c.globalAlpha=1;
  for(let i=-32;i<=32;i++){
   const angle=i*.022-PI/2;
   for(const [radius,ink] of [[.469,'#030409'],[.471,'#748fa1']]){
    ring(c,0,0,wheel*radius,ink,z*.0038,.52,angle,angle+.012);
   }
  }
  c.restore();
  c.save();c.globalCompositeOperation='lighter';
  glow(c,x-z*.07,top,z*.32,'#18669952',.25+.33*bass);
  c.restore();break;}
 case 'vinylSpectrum':{
  const x=w*(narrow?.77:.832),y=h*.631,rx=w*.743,ry=Math.min(rx*.431,h*.344),rot=t*TAU*5/9;
  const shade=c.createLinearGradient(0,0,w*.48,0);
  shade.addColorStop(0,'#02070ba3');shade.addColorStop(.47,'#02070b84');shade.addColorStop(1,'#02070b2a');
  c.fillStyle=shade;c.fillRect(0,0,w,h);
  c.fillStyle='#01030683';c.fillRect(0,0,w,h);
  glow(c,x-rx*.39,y-ry*.86,ry*1.31,'#ffe0be',.047+.047*mid);
  // Deck, stepped aluminium platter and strobe dots under the vinyl.
  const base=c.createLinearGradient(0,y-ry,0,h);
  for(const [p,ink] of [[0,'#101117'],[.69,'#35343a'],[.8,'#19191e'],[1,'#09090b']])base.addColorStop(p,ink);
  c.save();c.globalAlpha=.81;c.fillStyle=base;c.beginPath();c.moveTo(0,y-ry*.34);c.lineTo(w,y-ry*1.1);c.lineTo(w,h);c.lineTo(0,h);c.fill();c.restore();
  for(const [d,a,ink] of [[.15,1.046,'#070708'],[.108,1.04,'#75695c'],[.094,1.04,'#131319'],[.023,1.04,'#89796b'],[.017,1.032,'#252327']])
   ellipse(c,x,y+ry*d,rx*a,ry*a,ink);
  for(let j=0;j<114;j++){
   const a=(j+frac(rot*114/TAU))*TAU/114;
   if(Math.sin(a)>0)ellipse(c,x+rx*1.041*Math.cos(a),y+ry*(.068+1.04*Math.sin(a)),u*.004,u*.005,'#ddc6a3',.64);
  }
  ellipse(c,w*.048,h*.785,u*.045,u*.024,'#9a9185');
  ellipse(c,w*.048,h*.775,u*.043,u*.022,'#25262c');
  ellipse(c,w*.048,h*.727,u*.009,u*.004,'#ff6633');
  // Rotation lives in the record plane. The camera, spindle and softbox stay fixed.
  c.save();c.translate(x,y);c.scale(1,ry/rx);
  c.beginPath();c.arc(0,0,rx,0,TAU);c.clip();
  c.fillStyle='#08080a';c.fillRect(-rx,-rx,rx*2,rx*2);
  D('atlas',0,0,0,rx*2.01,rx*2.01,rot,1,.5,.5,false,true);
  c.fillStyle='#02071388';c.fillRect(-rx,-rx,rx*2,rx*2);
  for(let i=0;i<64;i++){
   c.beginPath();c.arc(0,0,rx*(.344+i*.0102),rot+i*.016,rot+i*.016+5.87);
   c.lineWidth=rx*(i%13===0?.005:.001);c.strokeStyle=i%13===0?'#000000a0':'#bac6e018';c.stroke();
  }
  // Fine polished groove edges catch two fixed softboxes. The dark bands
  // separate tracks while the short glints rotate with the pressing.
  for(let j=0;j<5;j++){
   const radius=rx*(.354+j*.131);
   ring(c,0,0,radius,'#020306',rx*.006,.87);
   ring(c,0,0,radius+rx*.004,'#a9bdd5',rx*.0016,.22);
   ring(c,0,0,radius+rx*.006,'#e1edfc',rx*.001,.38,rot+j*.81,rot+j*.81+.24);
  }
  // Small imperfections rotate with the disc. Each flashes only on
  // entering the fixed softbox, with continuous falloff at angle wrap.
  for(let i=0;i<53;i++){
   const a=rot+TAU*seed(i+471),radius=rx*(.36+.615*seed(i+440));
   const shine=Math.max(0,Math.cos(a-3.91),Math.cos(a-1.83))**26;
   if(shine>.01)ring(c,0,0,radius,'#e7edfc',rx*.0021,shine*.58,a-.037,a+.037);
  }
  for(const a of [3.91+.056*wind(t,3),1.83+.033*wind(t,9)]){
   for(let i=-20;i<=20;i++){
    const angle=a+i*.023;
    c.beginPath();c.arc(0,0,rx*.995,angle,angle+.025);c.arc(0,0,rx*.346,angle+.025,angle,true);c.closePath();
    c.fillStyle='rgba(198,218,252,'+((.32+bass*.04)*Math.exp(-i*i/67))+')';c.fill();
   }
  }
  // Fine concentric cuts interrupt the stationary light. Batch each
  // finish into a single path so details stay cheap in the export loop.
  for(let j=0;j<2;j++){
   c.beginPath();
   for(let i=0;i<108;i++){
    const radius=rx*(.345+.00596*i+.0018*j);
    const angle=rot+TAU*seed(i+128);
    c.moveTo(radius*Math.cos(angle),radius*Math.sin(angle));
    c.arc(0,0,radius,angle,angle+5.96);
   }
   c.strokeStyle=j?'#d9e6ff21':'#01010686';c.lineWidth=rx*(j?.00085:.0019);c.stroke();
  }
  c.restore();
  // The spindle is fixed, the label and glints on its concentric
  // grooves turn in the same projected plane as the vinyl.
  c.save();c.translate(x,y);c.scale(1,ry/rx);
  const label=c.createLinearGradient(-rx*.3,0,rx*.3,0);
  label.addColorStop(0,"#4d453e");label.addColorStop(.43,"#252429");label.addColorStop(1,"#121419");
  ellipse(c,0,0,rx*.295,rx*.295,label,.95);
  for(const scale of [.238,.252,.285]){
   ring(c,0,0,rx*scale,'#e7cca3',u*.0025,.44);
   ring(c,0,0,rx*scale,'#fff1c8',u*.0035,.77,rot,rot+.63);
  }
  c.rotate(rot);c.fillStyle='#d0bb966e';
  for(let n=0;n<6;n++)c.fillRect(rx*(.117+n*.014),-u*.013,u*.002,u*(.018+.013*seed(n)));
  c.restore();
  c.save();c.translate(x,y);c.scale(1,ry/rx);
  ring(c,0,0,rx*.999,'#f3bf8c',u*.0021,.66,PI*1.042,PI*1.534);
  ring(c,0,0,rx*.992,'#7d808e',u*.002,.38,PI*1.022,PI*1.56);
  c.restore();
  const pin=u*.025,g=c.createLinearGradient(x-pin,0,x+pin,0);
  ellipse(c,x+pin*.96,y+pin*.21,pin*2.02,pin*.56,'#020205',.79);
  g.addColorStop(0,'#06080d');g.addColorStop(.21,'#c3b8b2');g.addColorStop(.38,'#18171b');g.addColorStop(1,'#050407');
  c.fillStyle=g;c.fillRect(x-pin,y-pin*1.9,pin*2,pin*1.9);
  c.fillStyle='#25252c';
  c.beginPath();c.ellipse(x,y-pin*1.9,pin,pin*.36,0,0,TAU);c.fill();c.strokeStyle='#ffd9a580';c.lineWidth=u*.0019;c.stroke();
  ellipse(c,x-pin*.37,y-pin*2.08,pin*.39,pin*.114,'#fff7d8',.92);
  c.save();c.globalCompositeOperation='lighter';
  for(let i=0;i<26;i++){
   const f=i/25,a=PI*(1.061+.435*f),px=x+rx*Math.cos(a),py=y+ry*Math.sin(a);
   let amp=0;for(let j=Math.floor(i*64/26);j<Math.floor((i+1)*64/26);j++)amp=Math.max(amp,L[j]);
   const bw=w*(.005+.006*f),len=u*(.002+amp**1.38*(.034+.233*Math.sin(PI*f)**1.34)*(.34+.86*seed(i+30)));
   glow(c,px,py-len*.55,bw*5,'#ffb9776b',.32+.44*amp);
   const ivory=c.createLinearGradient(0,py-len,0,py);
   ivory.addColorStop(0,'#ffecd2');ivory.addColorStop(.55,'#fffdf5');ivory.addColorStop(1,'#ffe2b8');
   c.fillStyle=ivory;c.fillRect(px-bw/2,py-len,bw,len);
   const sheen=c.createLinearGradient(0,py,0,py+len*.52);
   sheen.addColorStop(0,'#ffbf7e59');sheen.addColorStop(1,'#ffcca000');
   c.fillStyle=sheen;c.fillRect(px-bw*.52,py,bw,len*.52);
  }
  c.restore();break;}

 }
 if(e.scene!=='neonPiano'&&e.parts.includes('logo'))logo(c,A('logo'),w,h,u);
 vignette(c,w,h);
 }]));
}
// Joint positions are in body-height units. Orthographic projection preserves
// depth foreshortening. Skin one continuous sleeve across the elbow crease.
function skinBone(c,im,a,b,d,width,flip=false,joint=.44,rings=4,cap=0){
 if(!im)return;
 const segment=(p,q)=>Math.atan2(p[0]-q[0],q[1]-p[1]);
 const up=segment(a,b),down=segment(b,d);
 const turn=Math.atan2(Math.sin(down-up),Math.cos(down-up));
 const la=Math.hypot(a[0]-b[0],a[1]-b[1]),lb=Math.hypot(d[0]-b[0],d[1]-b[1]);
 const strip=(x,y,angle,start,end,length,offset)=>{
  c.save();c.translate(x,y);c.rotate(angle);if(flip)c.scale(-1,1);
  c.drawImage(im,0,im.height*start,im.width,im.height*(end-start),-width/2,offset,width,length+.003);
  c.restore();
 };
 // Place the seam inside the soft bend. Rotate each ring around the elbow.
 const f=.06;
 // Underlay the tissue exposed on the outside of a flexed joint.
 c.save();c.translate(b[0],b[1]);c.rotate(up+turn*.5);
 c.beginPath();c.ellipse(0,0,width*.372,width*.415,0,0,TAU);c.clip();
 c.drawImage(im,0,im.height*(joint-.115),im.width,im.height*.23,-width*.5,-width*.51,width,width*1.02);c.restore();
 // The socket sits inside the deltoid, below the top of the texture.
 // Extend only the proximal end. The elbow stays on its solved pivot.
 strip(a[0],a[1],up,0,joint-f,la*(1-f/joint)+cap,-cap);
 for(let i=-rings;i<rings;i++){
  const v=i*f/rings,k=v<0?la/joint:lb/(1-joint);
  strip(b[0],b[1],up+turn*smooth(-rings,rings,i+.5),joint+v,joint+v+f/rings,k*f/rings,k*v);
 }
 strip(b[0],b[1],down,joint+f,1,lb*(1-f/(1-joint)),lb*f/(1-joint));
}
function chest(c,im,x,y,height,width,angle,nod,neck=.36){
 if(!im)return;
 c.save();c.translate(x,y);c.rotate(angle);
 // Continuous collar transition. Crown and chest retain their dimensions.
 const band=(a,b,turn)=>{
  c.save();c.translate(0,(neck-1)*height);c.rotate(turn);
  c.drawImage(im,0,a*im.height,im.width,im.height*(b-a),-width*.5,height*(a-neck),width,height*(b-a)+.002);
  c.restore();
 };
 band(neck+.06,1,0);
 for(let i=0;i<6;i++)band(neck-.06+i*.02,neck-.04+i*.02,nod*(1-smooth(0,6,i+.5)));
 band(0,neck-.06,nod);c.restore();
}
function chain(p,len,side,angle,depth){
 const l=len*Math.cos(depth);
 return [p[0]+side*l*Math.sin(angle),p[1]+l*Math.cos(angle),(p[2]||0)+len*Math.sin(depth)];
}
// Solve the knee in the plane perpendicular to the hip-ankle vector.
// The feet stay planted during weight transfer, bend is directed forward.
// Each entry is a landing, held until the next swing of the same foot.
// Right opens on odd counts and left follows on even counts.
const footfalls=[
 [-.22,-.065,-.225,-.37,-.22,-.12,-.285,-.22],
 [.37,.22,.065,.22,.115,.285,.22,.22]
];
function footPlant(beat,side){
 const count=(beat-(side>0?1:0))/2,i=Math.floor(count+.5);
 const land=footfalls[side>0?1:0];
 const at=j=>land[(j%land.length+land.length)%land.length];
 const phase=(count-i)*2;
 const travel=smooth(-.46,.46,phase);
 const lift=Math.max(0,Math.cos(PI*phase))**2;
 const accent=(i%4+4)%4;
 const x=lerp(at(i-1),at(i),travel)+side*[.022,.005,-.037,.034][accent]*lift;
 return {x,lift,y:-.123-lift*[.09,.13,.065,.107][accent],z:lift*[.045,.155,.09,-.035][accent]};
}
export function stepPose(t,side){
 const beat=t*1.55,phase=PI*beat;
 const left=footPlant(beat,-1),right=footPlant(beat,1),foot=side>0?right:left;
 // Transfer weight toward the planted foot before the other heel lifts.
 // Limit the lateral reach on wide poses and avoid crossing the standing hip.
 // Keep weight over the standing side until the free toe comes down.
 const load=lerp(Math.cos(phase+.18),left.lift-right.lift,.21*(left.lift+right.lift));
 const shift=(left.x+right.x)*.5+clamp((right.x-left.x)*.31,.067,.122)*load;
 const hip=[shift+side*.107,-1.046+.033*Math.sin(phase*2-.5)+side*.019*Math.cos(phase),0];
 const {lift}=foot,heel=[foot.x,foot.y,foot.z];
 const dx=heel[0]-hip[0],dy=heel[1]-hip[1],dz=heel[2],d=Math.hypot(dx,dy,dz);
 const unit=[dx/d,dy/d,dz/d],pole=[side*(.19+.12*lift+.046*Math.sin(phase+.5)),0,1],dot=pole[0]*unit[0]+unit[2];
 const v=pole.map((x,i)=>x-dot*unit[i]);
 // Unequal segments. Solve on the forward side of the pole at every step.
 const thigh=.565,shin=.480,along=(d*d+thigh*thigh-shin*shin)/(2*d);
 const h=Math.sqrt(Math.max(0,thigh*thigh-along*along))/Math.hypot(...v);
 const knee=hip.map((x,i)=>x+along*unit[i]+h*v[i]);
 // The boot has its own rigid sole. Roll only during flight, settling
 // before the next weight transfer. The ankle is the IK endpoint.
 const pitch=lift*(.29+.15*Math.sin(phase)),bank=side*.12*lift;
 const sole=[heel[0]+.123*Math.sin(bank)*Math.cos(pitch),
  heel[1]+.123*Math.cos(bank)*Math.cos(pitch),heel[2]+.123*Math.sin(pitch)];
 return {hip,knee,heel,sole,lift,shift};
}
// Shoulder elevation and elbow flexion, in radians. Santa alternates short
// pumps and open sweeps. The dancer reaches overhead and releases in pairs.
const armKeys={
 santa:[[.41,.57],[.65,1.19],[.95,1.58],[.57,.91],[.33,.54],[.73,.77],[1.21,.33],[.83,.53],
 [.46,1.12],[.49,1.52],[.74,1.18],[.48,.65],[.36,.41],[.65,1.34],[.92,1.51],[.58,.95]],
 dance:[[.29,.38],[.76,.57],[1.35,.86],[1.98,.63],[2.48,.36],[2.09,.64],[1.27,.37],[.71,.26],
 [.35,.62],[.58,1.26],[1.04,1.51],[1.19,1.11],[.81,.45],[.52,.31],[.92,.42],[.65,.61]]
};
function phrase(keys,f,index){
 const n=Math.floor(f),x=f-n,at=k=>keys[((n+k)%keys.length+keys.length)%keys.length][index];
 const a=at(-1),b=at(0),d=at(1),e=at(2);
 return b+.5*x*(d-a+x*(2*a-5*b+4*d-e+x*(3*(b-d)+e-a)));
}
// A horizontal slider keeps its last setting until the next reach.
// Smooth starts and stops keep the fingers still at both ends of the rail.
export function mixerPose(beat,side){
 const count=beat+(side>0?6:0),bar=Math.floor(count/12),cycle=count-12*bar;
 const hold=smooth(1,2.85,cycle)*(1-smooth(4.7,6.55,cycle));
 const travel=smooth(2.85,4.7,cycle);
 const x=side*(.45+.046*(bar%2?-1:1)*(2*travel-1));
 return {hold,x,y:-.125,z:.49};
}
export function danceArm(kind,beat,side,p){
 const dj=kind==='live',girl=kind==='dance',phase=PI*beat;
 const f=beat+(side>0?(girl?7:4):0);
 let a=dj?1.96+.73*Math.sin(phase*.51+side*1.83):phrase(armKeys[kind],f,0);
 let bend=dj?.39+.22*Math.cos(phase):phrase(armKeys[kind],f-.16,1);
 let yaw=.14+.18*Math.sin(phase-.34+side*.51);
 let swivel=.36+.23*Math.sin(phase*.5+side*.81);
 // Opening the ribs leads the reach. Let the forearm follow in depth,
 // with a compact second phrase after the high sweep.
 if(girl){
  const sweep=Math.sin(PI*f/4-.65);
  yaw+=.29*sweep+.085*Math.cos(PI*f/2);
  swivel+=.23*Math.sin(PI*(f-.18)/4)+.38*smooth(.9,1.5,bend);
 }
 // Keep the cuffs clear of the bottom of the stage on each downbeat.
 if(kind==='santa'){
  a+=.14;bend+=.19+.52*(1-smooth(.65,1.46,bend));
  // Roll the forearm toward the chest, then lead the return with the elbow.
  // Stagger the two sides to alternate the accent across the ribcage.
  const tick=(beat+(side>0?4:0))%16;
  const pull=smooth(.25,1.85,tick)*(1-smooth(2.32,3.92,tick));
  const lift=smooth(4,5.5,tick)*(1-smooth(6.1,7.75,tick));
  const pump=smooth(8,9.7,tick)*(1-smooth(10.18,11.83,tick));
  const close=pull+pump;
  a=lerp(a,.04+.11*pump,close);
  yaw=lerp(yaw,-.09,close);
  bend=lerp(bend,2.24-.16*pump,close);
  swivel=lerp(swivel,2.08-.07*pump,close);
  a=lerp(a,1.55+.19*Math.sin(phase-.3),lift);
  swivel=lerp(swivel,.55,lift);
  bend=lerp(bend,1.16+.13*Math.sin(phase-.75),lift);
 }
 // Retain authored reaches and use the recorded timing for the
 // secondary stroke. A locked hand on a live fader has zero residual.
 const weight=dj?1-mixerPose(beat,side).hold:1;
 const [swing,flex]=capturedAccent(girl?1:2,side,beat/(girl?8:6));
 a+=weight*swing*(girl?.28:.82);
 bend=clamp(bend+weight*flex*(girl?.6:.63),.11,2.29);
 const upper=girl?.369:.342,lower=girl?.461:.456;
 const rise=smooth(.58,2.62,a);
 const root=[p[0]-side*(girl?.021:.014*weight)*rise,
  p[1]-(girl?.057*rise:.023*smooth(.65,1.66,a)+.019*rise*weight),p[2]??0];
 if(dj){
  // Each hand has its own reach, hold and release. Solve the triangles
  // in depth so a hand remains on its fader while the shoulders sway.
  const {hold,x,y,z}=mixerPose(beat,side),dz=z-root[2];
  const dx=side*(x-root[0]),dy=y-root[1];
  const planar=Math.hypot(dx,dy),reach=Math.hypot(planar,dz);
  const theta=Math.acos(Math.max(-1,Math.min(1,(reach*reach-upper*upper-lower*lower)/(2*upper*lower))));
  const shoulder=Math.atan2(dz,planar)-Math.atan2(lower*Math.sin(theta),upper+lower*Math.cos(theta));
  a=lerp(a,Math.atan2(dx,dy),hold);
  bend=lerp(bend,theta,hold);yaw=lerp(yaw,shoulder,hold);swivel=lerp(swivel,PI/2,hold);
 }
 const elbow=chain(root,upper,side,a,yaw);
 // Use the two perpendicular directions of the upper arm's local frame.
 // A positive hinge angle cannot flip backwards as the shoulder turns.
 const lateral=[side*Math.cos(a),-Math.sin(a),0];
 const forward=[-side*Math.sin(a)*Math.sin(yaw),-Math.cos(a)*Math.sin(yaw),Math.cos(yaw)];
 const hand=elbow.map((v,i)=>v+lower*((v-root[i])/upper*Math.cos(bend)+
  (lateral[i]*Math.cos(swivel)+forward[i]*Math.sin(swivel))*Math.sin(bend)));
 return [root,elbow,hand];
}
// The old arm target is the tip in neutral pose. Split its length at the
// actual cuff in each texture. Rotate in the forearm's local frame so the
// hand follows the stroke with a lag, without accumulating state on seek.
export function wristPose(kind,beat,side,elbow,end){
 const dancer=kind==='dance',dj=kind==='live';
 const cut=dancer?.765:dj?.806:kind==='paint'?.736:kind==='wander'?.784:.793;
 const ratio=(cut-.44)/.56,wrist=elbow.map((x,k)=>lerp(x,end[k],ratio));
 const phase=PI*beat+side*.79;
 const free=dj?1-mixerPose(beat,side).hold:1;
 const flex=free*((dancer?.32:dj?.145:.195)*Math.sin(phase-.91)+.062*Math.sin(.5*PI*beat+side));
 const curl=free*(dancer?.19:.115)*Math.cos(phase-.63);
 const [nx,ny,zx,zy,zz]=boneBasis(elbow,end);
 const dx=end[0]-wrist[0],dy=end[1]-wrist[1],dz=end[2]-wrist[2];
 const length=Math.hypot(dx,dy,dz),forward=Math.cos(flex)*Math.cos(curl);
 const across=side*length*Math.sin(flex)*Math.cos(curl),depth=length*Math.sin(curl);
 const tip=[wrist[0]+dx*forward+nx*across+zx*depth,
  wrist[1]+dy*forward+ny*across+zy*depth,wrist[2]+dz*forward+zz*depth];
 return {cut,pivot:wrist,tip};
}
// Software skinning for the Canvas2D path, including offline video export.
// Sample each source silhouette only once. Each horizontal section becomes
// an elliptical ring. The camera faces +Z toward the viewer.
const skinSources=new WeakMap(),skinBuffers=new WeakMap();
function skinSurface(c,w,h){
 if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(w,h);
 if(typeof document==='undefined')return new c.canvas.constructor(w,h);
 const surface=document.createElement('canvas');surface.width=w;surface.height=h;return surface;
}
function skinSource(c,im){
 if(skinSources.has(im))return skinSources.get(im);
 const [w,h]=dim(im),g=skinSurface(c,w,h).getContext('2d',{willReadFrequently:true});
 g.drawImage(im,0,0,w,h);
 const pixels=g.getImageData(0,0,w,h).data;
 const rows=Math.min(80,Math.max(36,Math.round(h/9))),profile=[];
 for(let i=0;i<=rows;i++){
  const y=Math.round((h-1)*i/rows);
  let l=w,r=-1;
  for(let j=Math.max(0,y-2);j<=Math.min(h-1,y+2);j++){
   const off=j*w*4+3;
   for(let x=0;x<l;x++)if(pixels[off+x*4]>32){l=x;break;}
   for(let x=w-1;x>r;x--)if(pixels[off+x*4]>32){r=x;break;}
  }
  if(r<l){l=w*.5-1;r=l+2;}
  profile.push([(l+r)*.5,(r-l)*.5+1,y]);
 }
 const tex={pixels,w,h,profile,free:[]};skinSources.set(im,tex);return tex;
}
const ringSteps=12;
const ringDirections=Array.from({length:ringSteps},(_,i)=>[Math.sin(TAU*i/ringSteps),Math.cos(TAU*i/ringSteps)]);
// Construct an orthogonal cross section for each bone. Blending the two
// local frames around the joint keeps both the inside and outside connected.
function boneBasis(a,b){
 const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
 const planar=Math.hypot(dx,dy)||1,len=Math.hypot(planar,dz);
 const x=dy/planar,y=-dx/planar;
 return [x,y,y*dz/len,-x*dz/len,planar/len];
}
// Every visible limb owns its vertex block until both depth passes finish.
// Return the blocks to the source, so paired arms never share live vertices.
// Swept, closed sections on a three-dimensional skeleton. Each section
// is shared by adjacent spans. The hand has its own metacarpal frame.
// Profiles are distances along each bone and radii relative to arm length.
const balletMaterials=new Map();
function balletMaterial(dark,count,shoe){
 const key=count*8+2*(dark==='neon'?2:Number(dark))+Number(shoe);
 if(balletMaterials.has(key))return balletMaterials.get(key);
 const w=32,h=64,pixels=new Uint8ClampedArray(w*h*4);
 const base=dark==='neon'?[190,124,94]:dark?[52,42,38]:[215,182,151];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4,lace=shoe&&y>45&&Math.abs(Math.sin(y*.55+x*.18))<.31;
  for(let j=0;j<3;j++)pixels[i+j]=base[j]+(shoe&&y>45?(dark?8:15):0)+(lace?23:0);
  pixels[i+3]=255;
 }
 const tex={w,h,pixels,profile:Array(count),free:[]};
 balletMaterials.set(key,tex);return tex;
}
const armShape=[[-.19,.005],[-.16,.083],[-.11,.128],[-.05,.15],[0,.154],[.08,.148],[.19,.132],[.33,.114],[.47,.107],[.58,.103],[.72,.092],[.86,.083],[.94,.081],[1,.082],[1.07,.084],[1.15,.087],[1.25,.089],[1.37,.083],[1.53,.07],[1.7,.056],[1.87,.05],[2,.05],[2.12,.065],[2.23,.081],[2.35,.073],[2.41,.052],[2.45,.002]];
const legShape=[[-.09,.01],[0,.126],[.16,.143],[.34,.137],[.51,.12],[.72,.098],[.87,.08],[1,.075],[1.08,.072],[1.21,.083],[1.32,.086],[1.46,.076],[1.58,.06],[1.72,.042],[1.8,.048],[1.86,.061],[1.93,.056],[1.99,.044],[2,.025]];
function sweep(parts,points,shape,unit,dark,palm=null){
 const part=acquireMesh(balletMaterial(dark,shape.length,shape===legShape));
 const axes=points.slice(1).map((b,i)=>ringRotation(boneBasis(points[i],b)));
 const q=new Quaternion(),normal=new Vector3(),front=new Vector3();
 let at=0;
 for(const [s,r] of shape){
  const i=Math.max(0,Math.min(points.length-2,Math.floor(s)));
  const j=Math.max(0,Math.min(axes.length-2,Math.round(s)-1));
  const k=smooth(j+.76,j+1.24,s);
  q.slerpQuaternions(axes[j],axes[j+1],k);
  if(palm){
   if(shape===palmShape)q.copy(palm.rotation);
   else if(s>1.45)q.copy(axes[1]).slerp(palm.rotation,smooth(1.45,2.15,s));
  }
  normal.set(1,0,0).applyQuaternion(q);front.set(0,0,1).applyQuaternion(q);
  const p=points[i].map((v,h)=>lerp(v,points[i+1][h],s-i));
  // Round the axis itself across the joint with a quadratic fillet.
  const d=s-j-1;
  if(Math.abs(d)<.22)for(let h=0;h<3;h++)
   p[h]+=(.22-Math.abs(d))**2/.88*(points[j][h]-2*points[j+1][h]+points[j+2][h]);
  for(const [sn,cs] of ringDirections){
   const v=part.mesh[at++],radius=r*unit,depth=cs*(shape===palmShape?.51:shape===armShape?.91-.38*smooth(1.9,2.2,s):.91);
   v[0]=p[0]+radius*(normal.x*sn+front.x*depth);
   v[1]=p[1]+radius*(normal.y*sn+front.y*depth);
   v[2]=p[2]+radius*(normal.z*sn+front.z*depth);
   v[3]=15.5+15*sn;v[4]=clamp(s/2)*63;
   const light=.72+.25*cs-.18*(normal.y*sn+front.y*cs)-.10*(normal.x*sn+front.x*cs);
   v[5]=dark===true?.39+.38*light+1.5*Math.pow(1-Math.abs(cs),3):light+.08;
  }
 }
 parts.push(part);
}
function portDeBras(parts,points,side,dark){
 const [a,b,w,t]=points,unit=Math.hypot(...b.map((v,i)=>v-a[i]));

 // The change in wrist direction opens the palm and fans the fingers.
 const angle=Math.atan2(t[1]-w[1],t[0]-w[0])-Math.atan2(w[1]-b[1],w[0]-b[0]);
 const frame=palmFrame(w,t,b,side*(.26+.52*Math.sin(angle*2)));
 sweep(parts,points,armShape,unit,dark,frame);
 const fingers=handJoints(w,t,side,.31+.24*Math.sin(angle*side*3),unit,frame);
 for(const [i,finger] of fingers.entries())sweep(parts,finger,phalanxShape,unit*(i===4?.032:.025),dark);
}
const palmShape=[[-.53,.29],[-.26,.66],[0,.76],[.5,.87],[1,.99],[1.57,1.02],[1.85,.78],[2,.12]];
const phalanxShape=[[0,.84],[.47,.79],[.91,.71],[1,.73],[1.46,.65],[1.92,.57],[2,.60],[2.58,.52],[2.87,.41],[3,.018]];
// Local palm basis, three rigid segments per finger. The thumb has an
// opposable metacarpal, and the little finger folds before the index.
// Carry the forearm cross-section through wrist flexion. Projecting the
// palm onto the screen alone reverses the thumb as the tips pass the lens.
export function palmFrame(w,t,elbow,roll=0){
 const direction=(a,b)=>new Vector3().fromArray(b).sub(new Vector3().fromArray(a)).normalize();
 const axis=direction(w,t),arm=direction(elbow,w);
 const transverse=new Vector3(arm.y,-arm.x,0);
 if(transverse.lengthSq()<1e-12)transverse.set(1,0,0).addScaledVector(arm,-arm.x);
 transverse.normalize().applyQuaternion(new Quaternion().setFromUnitVectors(arm,axis))
  .applyAxisAngle(axis,roll);
 const front=transverse.clone().cross(axis);
 const rotation=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(transverse,axis,front));
 return {rotation,lateral:transverse.toArray(),normal:front.toArray()};
}
export function handJoints(w,t,side,curl,unit,frame=palmFrame(w,t,[w[0]-1,w[1],w[2]])){
 const d=t.map((v,i)=>v-w[i]),len=Math.hypot(...d),axis=d.map(v=>v/len);
 const lateral=frame.lateral.map(x=>side*x),normal=frame.normal;
 const advance=(p,x,y,z)=>p.map((v,k)=>v+x*axis[k]+y*lateral[k]+z*normal[k]);
 return [.78,.94,1,.95,.67].map((extent,i)=>{
  const thumb=i===4,spread=thumb?.74-.43*curl:(i-1.5)*(.106-.078*curl);
  const base=thumb?.12:.34,root=advance(w,base*len,(thumb?.038:(i-1.5)*.032)*unit,0);
  const chain=[root],flex=curl*(thumb?.77:1.13-i*.19);
  for(const [j,ratio] of (thumb?[.46,.3,.24]:[.46,.32,.22]).entries()){
   const theta=flex*[.52,1.41,1.87][j],length=len*(extent-base)*ratio;
   const fan=spread*(thumb?1-.28*j:1);
   chain.push(advance(chain[j],length*Math.cos(theta)*Math.cos(fan),
    length*Math.cos(theta)*Math.sin(fan),length*Math.sin(theta)));
  }
  return chain;
 });
}
// Bind an atlas region to its own local bone frame. A section has front,
// side and back vertices and an independent elliptical depth. The front
// carries the supplied art; this stays a fixed-camera material.
const regions=new WeakMap();
function atlasSurface(c,image,rect){
 let entries=regions.get(image);
 if(!entries){entries=new Map();regions.set(image,entries);}
 const key=rect.join(',');
 if(!entries.has(key)){
  const [,,w,h]=rect,canvas=skinSurface(c,w,h);
  canvas.getContext('2d').drawImage(image,...rect,0,0,w,h);entries.set(key,canvas);
 }
 return entries.get(key);
}
function skinSection(c,surface,at,offset,width,height,angle,yaw,thickness,mirror=false,shoulders=null){
 const tex=skinSource(c,surface),part=acquireMesh(tex),ca=Math.cos(angle),sa=Math.sin(angle);
 let pos=0;
 for(const [mid,r,ty] of tex.profile){
  const f=ty/(tex.h-1),dy=offset[1]+height*f;
  const zRadius=thickness*r*width/tex.w;
  const twist=yaw*(1-smooth(.55,1,f)),sn=Math.sin(twist),cs=Math.cos(twist);
  for(const [u,v] of ringDirections){
   const x=offset[0]+width*((mirror?tex.w-mid:mid)+u*r)/tex.w;
   const dx=x*cs+zRadius*v*sn;
   const p=part.mesh[pos++];
   p[0]=at[0]+ca*dx-sa*dy;p[1]=at[1]+sa*dx+ca*dy;
   p[2]=at[2]+zRadius*v*cs-x*sn;
   if(shoulders&&f<.37){
    const delta=shoulders[x<0?0:1],weight=smooth(.021,.061,Math.abs(x))*(1-smooth(.13,.37,f));
    p[0]+=weight*delta[0];p[1]+=weight*delta[1];
   }
   p[3]=mid+(mirror?-1:1)*u*Math.max(.1,r-1);p[4]=ty;p[5]=.935+.066*v-.052*sn*u;
  }
 }
 return part;
}
// The two DJ jackets use the same three-dimensional bend and wrist solve.
// Keep the mixer behind the fingers. The projected endpoint is identical
// to the analytic contact even when the elbow is in front of the chest.
// Bind portrait and partial-body geometry to a spine in normalized camera
// space. The optional displacement is evaluated on the rest mesh, not
// accumulated from previous frames. Feet and prop sockets can stay fixed.
export function profileActor(c,image,x,y,w,h,yaw,deform,slot='portrait',rect=null){
 if(!image||!(w>0&&h>0))return;
 const surface=rect?atlasSurface(c,image,rect):image;
 const size=Math.max(w,h),width=w/size,height=h/size;
 const actor=skinSection(c,surface,[0,0,0],[-width/2,-height/2],width,height,0,yaw,.46);
 if(deform)for(let j=0;j<actor.mesh.length;j+=ringSteps){
  const f=actor.mesh[j][4]/(actor.tex.h-1);
  for(let i=0;i<ringSteps;i++){
   const v=actor.mesh[j+i],u=v[3]/actor.tex.w;
   const [dx,dy,dz]=deform(f,u);
   v[0]+=dx/size;v[1]+=dy/size;v[2]+=dz/size;
  }
 }
 c.save();c.translate(x+w*.5,y+h*.5);c.scale(size,size);
 const m=c.getTransform(),scale=Math.max(96,Math.min(1600,Math.ceil(Math.hypot(m.a,m.b))));
 drawVolumes(c,[actor],scale,slot);c.restore();
}
// Both sleeves and the jacket share one camera, depth buffer and skeleton.
// World positions use design pixels. The forearm recedes in projection
// without shortening its bone. Gloves inherit the resulting wrist frame.
export function mixerSkeleton(rig,side){
 const a=side<0?rig.left:rig.right;
 const shoulder=[a.socketX,a.socketY,7];
 const elbow=[shoulder[0]+rig.upper*Math.sin(a.upper),
  shoulder[1]+rig.upper*Math.cos(a.upper),shoulder[2]];
 const angle=a.upper+a.lower;
 const wrist=[elbow[0]+a.length*Math.sin(angle),elbow[1]+a.length*Math.cos(angle),
  elbow[2]+Math.sqrt(Math.max(0,rig.lower*rig.lower-a.length*a.length))];
 return {shoulder,elbow,wrist,roll:angle+a.hand};
}
export function mixerJacket(c,art,rig){
 const unit=415,normal=p=>p.map(x=>x/unit);
 const body=atlasSurface(c,art,[483,3,474,474]);
 const panel=skinSection(c,body,[0,0,0],[-159/unit,155/unit],318/unit,1,0,0,.46);
 const parts=[panel],hands=[];
 for(const side of [-1,1]){
  const hand=mixerSkeleton(rig,side);
  hands.push(hand);
  const [sx,sy]=hand.shoulder;
  // Bind the outside of each shoulder to the clavicle. Blend into the
  // ribs below the armpit, keeping the zipper and collar spine-bound.
  for(const v of panel.mesh){
   const x=v[0]*unit*side,y=v[1]*unit;
   if(x<=36||y>=359)continue;
   const w=smooth(36,120,x)*smooth(160,214,y)*(1-smooth(249,359,y));
   v[0]+=w*(sx-side*rig.shoulder)/unit;
   v[1]+=w*(sy-rig.top)/unit;
   v[2]-=w*smooth(94,140,x)*19/unit;
  }
  const cloth=atlasSurface(c,art,[3,483,474,474]);
  const cap=39;
  const sleeve=limbVolume(c,cloth,normal(hand.shoulder),normal(hand.elbow),normal(hand.wrist),
   101/unit,side<0,(rig.upper+cap)/(rig.upper+rig.lower+cap),cap/unit,0);
  // Round the cap into the outside edge of the yoke. The inner rim
  // tucks under the chest and the free cuff comes forward to the deck.
  for(const v of sleeve.mesh){
   const f=v[4]/(sleeve.tex.h-1);
   const weight=1-smooth(.13,.38,f);
   v[2]-=weight*23/unit*(1-smooth(81,144,side*v[0]*unit));
   v[2]+=smooth(.25,.54,f)*(1-smooth(.66,1,f))*18/unit;
  }
  parts.push(sleeve);
 }
 c.save();c.scale(unit,unit);
 const m=c.getTransform();
 drawVolumes(c,parts,clamp(Math.ceil(Math.hypot(m.a,m.b)*1.15),110,1180),'mixer');
 c.restore();
 return hands;
}
export function mixerSleeve(c,art,width,upper,lower,bend){
 const length=upper+lower,ratio=upper/length,diameter=width/length;
 const root=[0,0,0],elbow=[0,ratio,.095],cuff=[-Math.sin(bend)*(1-ratio),ratio+Math.cos(bend)*(1-ratio),.05];
 const material=atlasSurface(c,art,[3,483,474,474]);
 const cap=.35*diameter,part=limbVolume(c,material,root,elbow,cuff,diameter,false,(ratio+cap)/(1+cap),cap,0);
 c.save();c.scale(length,length);
 const m=c.getTransform();
 drawVolumes(c,[part],Math.max(104,Math.min(780,Math.ceil(Math.hypot(m.a,m.b)*1.2))),'mixer');
 c.restore();c.translate(cuff[0]*length,cuff[1]*length);c.rotate(bend);
}
export function drawDollBody(c,skeleton,rig,img){
 // Reflection and main draw have exactly the same skeleton object.
 const cached=skinBuffers.get(c)?.get('puppet');
 const {parts,travel,shift,toes}=skeleton,mesh=[];
 if(!allowMeshGPU&&cached?.stamp===skeleton){
  c.save();c.translate(256+travel,270+shift);c.scale(512,512);
  c.drawImage(cached.surface,...cached.bounds);c.restore();return;
 }
 const pt=(p,z)=>[(p[0]-256)/512,(p[1]-270)/512,z];
 for(let i=0;i<2;i++){
  const side=2*i-1,at=j=>parts['arm'+i+j].at;
  const hand=parts['arm'+i+2],a=hand.angle,tip=rig.arms[i][3];
  const dx=tip[0]-hand.src[0],dy=tip[1]-hand.src[1];
  const end=[at(2)[0]+dx*Math.cos(a)-dy*Math.sin(a),at(2)[1]+dx*Math.sin(a)+dy*Math.cos(a)];
  portDeBras(mesh,[pt(at(0),0),pt(at(1),side*.018),pt(at(2),.025),pt(end,.031)],side,true);
  const hip=parts['leg'+i+0].at,knee=parts['leg'+i+1].at;
  sweep(mesh,[pt(hip,0),pt(knee,.02),pt(toes[i],0)],legShape,.147,true);
 }
 for(const name of ['torso','head','skirt']){
  const bone=parts[name],rect=rig.parts[name],layer=atlasSurface(c,img,rect.slice(0,4));
  const [z,depth]=name==='head'?[.065,.8]:name==='skirt'?[.047,.34]:[.018,.71];
  mesh.push(skinSection(c,layer,pt(bone.at,z),[(rect[4]-bone.src[0])/512,(rect[5]-bone.src[1])/512],
    rect[2]/512,rect[3]/512,bone.angle,.32*bone.angle,depth));
 }
 c.save();c.translate(256+travel,270+shift);c.scale(512,512);
 drawVolumes(c,mesh,Math.min(1024,Math.max(300,Math.ceil(Math.abs(c.getTransform().a)))),'puppet',skeleton);
 c.restore();
}
// Low-detail spectator rig for the eight far silhouettes. Keep the head,
// trunk, shoes and hands in the same depth pass as both support legs.
const jacketShape=[[-.15,.01],[0,.53],[.16,.55],[.5,.46],[.8,.49],[1,.54],[1.1,.45],[1.19,.21],[1.53,.174],[1.6,.01]];
const skullShape=[[-.1,.01],[0,.6],[.38,.91],[.85,1],[1.2,.99],[1.64,.77],[1.94,.42],[2,.01]];
const sleeveShape=[[-.22,.01],[-.16,.16],[0,.224],[.4,.18],[.8,.167],[1,.155],[1.34,.151],[1.85,.105],[1.94,.146],[2,.045]];
export function drawAudienceModel(c,pose,id){
 const {head,pelvis,chest,limbs}=pose,parts=[];
 const p=([x,y],z=0)=>[x/160,(y+80)/160,z/160];
 const neck=lerp(head[1],chest[1],.49);
 const row=(x,y)=>p([x,y]);
 sweep(parts,[row(pelvis[0],pelvis[1]+4),p(chest),row(head[0],neck)],jacketShape,(32+id%4)/160,true);
 sweep(parts,[row(head[0],head[1]-14),p(head),row(head[0],head[1]+13)],skullShape,(10+id%3)/160,true);
 for(const {side,hip,knee,ankle,shoulder,elbow,hand,tip} of limbs){
  sweep(parts,[p(hip),p(knee,6),p(ankle)],sleeveShape,35/160,true);
  sweep(parts,[p(ankle),row(ankle[0]+side*4,-4),row(ankle[0]+side*12,-4)],skullShape,4/160,true);
  sweep(parts,[p(shoulder),p(elbow,4*side),p(hand,8*side)],sleeveShape,23/160,true);
  const palm=hand.map((v,i)=>lerp(v,tip[i],.48));
  sweep(parts,[p(hand,8*side),p(palm,8*side),p(tip,8*side)],skullShape,3.15/160,true);
 }
 c.save();c.translate(0,-80);c.scale(160,160);
 drawVolumes(c,parts,Math.max(96,Math.min(320,Math.round(c.getTransform().a))),'spectators');c.restore();
}
const bodices=new WeakMap();
function balletBodice(c,rig){
 if(!rig)return null;
 if(bodices.has(rig))return bodices.get(rig);
 const rect=srcRect('77-ballet-light','rig',1,rig),[,,w,h]=rect;
 const surface=skinSurface(c,w,h),g=surface.getContext('2d');
 g.drawImage(rig,...rect,0,0,w,h);
 const fade=g.createLinearGradient(0,0,w,0);
 for(const [s,a] of [[0,0],[.055,.1],[.145,1],[.855,1],[.945,.1],[1,0]])fade.addColorStop(s,'rgba(0,0,0,'+a+')');
 g.beginPath();g.rect(0,0,w,h*.25);g.clip();
 g.globalCompositeOperation='destination-in';g.fillStyle=fade;g.fillRect(0,0,w,h);
 bodices.set(rig,surface);return surface;
}
// The ribbons run around the ankle. Map both sides of the satin to
// the foot section and retain the planted end of the support chain.
function pointe(c,parts,points,unit,atlas,index){
 sweep(parts,points,legShape,unit,false);
 if(!atlas)return;
 const old=parts.pop(),rect=srcRect('77-ballet-light','rig',index,atlas);
 const src=skinSource(c,atlasSurface(c,atlas,rect));
 const replacement=acquireMesh(src);
 const samples=src.profile.length-1;
 let j=1;
 for(let i=0;i<=samples;i++){
  const s=2.09*i/samples-.09;
  while(j<legShape.length-1&&s>legShape[j][0])j++;
  const f=(s-legShape[j-1][0])/(legShape[j][0]-legShape[j-1][0]);
  const [mid,r,y]=src.profile[Math.max(1,Math.round(samples*(.06+.915*Math.max(0,s-1))))];
  for(let k=0;k<ringSteps;k++){
   const v=replacement.mesh[i*ringSteps+k],a=old.mesh[(j-1)*ringSteps+k],b=old.mesh[j*ringSteps+k];
   for(let h=0;h<3;h++)v[h]=lerp(a[h],b[h],f);
   v[3]=mid-ringDirections[k][0]*Math.max(r-2,0);v[4]=y;v[5]=.94+.064*ringDirections[k][1];
  }
 }
 old.tex.free.push(old);parts.push(replacement);
}
function drawBalletBody(c,x,y,z,pose,foot,joint,atlas){
 const parts=[],{hipX,hipY}=pose;
 const point=(x,y,d)=>[x,y+.43,d];
 pointe(c,parts,[point(hipX,hipY,0),point((joint[0]-x)/z,(joint[1]-y)/z,.018),point(0,0,0)],.218,atlas,7);
 pointe(c,parts,[point(hipX,hipY,-.02),point(foot.kx,foot.ky,-.012),point(foot.x,foot.y,0)],.228,atlas,9);
 const shoulders=[];
 for(const side of [-1,1]){
  const h=balletArm(pose,side);
  shoulders.push([h.x-hipX-.207*Math.sin(pose.torso)-side*.061*Math.cos(pose.torso),
   h.y-hipY+.207*Math.cos(pose.torso)-.015-side*.061*Math.sin(pose.torso)]);
  portDeBras(parts,[point(h.x,h.y,.006),point(h.ex,h.ey,.016*side),point(h.wx,h.wy,.027),point(h.tx,h.ty,.031)],side,false);
 }
 if(atlas){
  const bodice=balletBodice(c,atlas),head=atlasSurface(c,atlas,srcRect('77-ballet-light','rig',0,atlas));
  const chest=point(hipX,hipY,.007);
  const neck=point(hipX+.207*Math.sin(pose.torso),hipY-.207*Math.cos(pose.torso)+.041,.064);
  parts.push(skinSection(c,bodice,chest,[-.086,-.222],.172,.249,pose.torso,.035*pose.reach,.53,true,shoulders));
  parts.push(skinSection(c,head,neck,[-.058,-.153],.116,.159,pose.head,.32*pose.head,.83,true));
 }
 c.save();c.translate(x,y-.43*z);c.scale(z,z);
 drawVolumes(c,parts,Math.min(1600,Math.ceil(z*1.33)),'ivory');c.restore();
}
function acquireMesh(tex){
 const cached=tex.free.pop();
 if(cached)return cached;
 const count=tex.profile.length*ringSteps;
 const storage=new Float32Array(count*6);
 const mesh=Array.from({length:count},(_,i)=>storage.subarray(i*6,i*6+6));
 return {tex,mesh,storage};
}
// Interpolate the orientation of a whole ring. Mixing its axes separately
// pinches bent elbows and knees as the two normals cancel each other.
function ringRotation([nx,ny,zx,zy,zz]){
 const x=new Vector3(nx,ny,0),z=new Vector3(zx,zy,zz);
 return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,z.clone().cross(x),z));
}
const matchedArms=new WeakMap();
function dancerArmSurface(c,im){
 if(matchedArms.has(im))return matchedArms.get(im);
 const [w,h]=dim(im),surface=skinSurface(c,w,h),g=surface.getContext('2d');
 g.drawImage(im,0,0,w,h);
 // Fade out the baked deltoid highlight. Keep the cuff and hand intact.
 const tint=g.createLinearGradient(0,0,0,h*.63);
 for(const [s,a] of [[0,.87],[.30,.72],[.55,.42],[1,0]])tint.addColorStop(s,'rgba(225,157,137,'+a+')');
 g.globalCompositeOperation='source-atop';g.fillStyle=tint;g.fillRect(0,0,w,h*.63);
 matchedArms.set(im,surface);return surface;
}
function limbVolume(c,im,a,b,d,width,flip,joint,cap,depth,distal=null){
 const tex=skinSource(c,im),rows=tex.profile.length-1,part=acquireMesh(tex);
 let cursor=0;
 const pivot=distal?.pivot??d,cut=distal?.cut??1;
 const last=distal&&boneBasis(pivot,distal.tip);
 const u=boneBasis(a,b),v=boneBasis(b,pivot),ext=cap/(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])||1);
 const start=ringRotation(u),finish=ringRotation(v),rotation=new Quaternion(),normal=new Vector3(),front=new Vector3();
 for(let i=0;i<=rows;i++){
  const f=i/rows,[mid,r,y]=tex.profile[i],mix=smooth(joint-.105,joint+.105,f);
  const upper=f/joint*(1+ext)-ext,lower=(f-joint)/(cut-joint);
  // A quadratic fillet has matching tangent velocities at both ends.
  // Extrapolating and mixing the two segments produced spikes at deep bends.
  const fillet=distal?.stageArm||!distal&&cap>0?clamp(.085+.055*(1-u[0]*v[0]-u[1]*v[1]),.085,.16):.11,q=clamp((f-joint+fillet)/(2*fillet));
  const wa=f<joint-fillet?1-upper:fillet*(1+ext)/joint*(1-q)**2;
  const wc=f>joint+fillet?lower:fillet/(cut-joint)*q*q,wb=1-wa-wc;
  let x0=a[0]*wa+b[0]*wb+pivot[0]*wc,y0=a[1]*wa+b[1]*wb+pivot[1]*wc;
  let z0=a[2]*wa+b[2]*wb+pivot[2]*wc;
  let nx=lerp(u[0],v[0],mix),ny=lerp(u[1],v[1],mix);
  let zx=lerp(u[2],v[2],mix),zy=lerp(u[3],v[3],mix),zz=lerp(u[4],v[4],mix);
  let nz=0;
  if(mix>0&&mix<1){
   rotation.slerpQuaternions(start,finish,mix);
   normal.set(1,0,0).applyQuaternion(rotation);
   front.set(0,0,1).applyQuaternion(rotation);
   nx=normal.x;ny=normal.y;nz=normal.z;zx=front.x;zy=front.y;zz=front.z;
  }
  if(distal&&f>cut-.045){
   const blend=smooth(cut-.045,cut+.045,f),q=(f-cut)/(1-cut),tip=distal.tip;
   x0=lerp(x0,lerp(pivot[0],tip[0],q),blend);
   y0=lerp(y0,lerp(pivot[1],tip[1],q),blend);
   z0=lerp(z0,lerp(pivot[2],tip[2],q),blend);
   nx=lerp(nx,last[0],blend);ny=lerp(ny,last[1],blend);
   zx=lerp(zx,last[2],blend);zy=lerp(zy,last[3],blend);zz=lerp(zz,last[4],blend);
  }
  z0+=depth;
  // Taper depth at the rounded ends. A full cylinder at the tips
  // exposes a thin back-facing halo when a glove points at the viewer.
  const taper=.08+.92*smooth(0,.11,f)*(1-smooth(.85,.995,f));
  // Replace the baked flat hand after the dancer's cuff. Collapse
  // unused rings to the same wrist point so neither renderer draws it.
  if(distal?.articulate&&f>=cut){
   x0=pivot[0];y0=pivot[1];z0=pivot[2]+depth;
  }
  const radius=distal?.articulate&&f>=cut?0:r*width/tex.w,offset=distal?0:(mid/tex.w-.5)*width*(flip?-1:1);
  for(const [sn,cs] of ringDirections){
   const h=offset+sn*radius,z=cs*radius*.87*taper;
   const vertex=part.mesh[cursor++];
   vertex[0]=x0+nx*h+zx*z;vertex[1]=y0+ny*h+zy*z;vertex[2]=z0+nz*h+zz*z;
   vertex[3]=mid+Math.max(0,r-3.25)*sn*(flip?-1:1);vertex[4]=y;vertex[5]=.92+.085*cs-.048*sn;
   if(distal?.shoulder)vertex[5]+=.06*(1-smooth(.14,.43,f));
  }
 }
 return part;
}
function torsoVolume(c,im,x,y,width,roll,nod,neck,yaw,height=1,lifts=null){
 const tex=skinSource(c,im),rows=tex.profile.length-1,part=acquireMesh(tex);
 const px=x-height*(neck-1)*Math.sin(roll),py=y+height*(neck-1)*Math.cos(roll);
 let cursor=0;
 for(let i=0;i<=rows;i++){
  const [mid,r,ty]=tex.profile[i],f=i/rows;
  const head=1-smooth(neck-.074,neck+.074,f),angle=roll+head*nod;
  const turn=yaw*(head*1.35-.35),co=Math.cos(turn),si=Math.sin(turn);
  const ca=Math.cos(angle),sa=Math.sin(angle);
  // Trim the stationary shoulder caps painted on the dancer's torso.
  // The moving deltoid now owns the outside contour, below the collar.
  const cap=lifts&&height>1?smooth(.31,.356,f)*(1-smooth(.41,.51,f)):0;
  const radius=width*r/tex.w*(1-(lifts&&width>.7?.22*head:0)-.135*cap),center=width*(mid/tex.w-.5);
  for(const [sn,cs] of ringDirections){
   const ax=sn*radius,az=radius*cs*(.65+.24*head);
   const dx=center+ax*co+az*si;
   // Shoulder travel fades through the upper rib cage and is zero at
   // the sternum. Keep the neck independent of the two sleeve anchors.
   const weight=lifts?smooth(.27,.356,f)*(1-smooth(.425,.61,f))*smooth(.12,.83,Math.abs(sn)):0;
   const clavicle=lifts?.[sn<0?0:1];
   const dy=(f-neck)*height;
   const vertex=part.mesh[cursor++];
   vertex[0]=px+dx*ca-dy*sa;vertex[1]=py+dx*sa+dy*ca;
   if(weight){
    vertex[0]+=weight*clavicle[0];vertex[1]+=weight*clavicle[1];
   }
   vertex[2]=az*co-ax*si+.045-.11*cap*smooth(.57,1,Math.abs(sn));const shoulder=lifts&&height>1?smooth(.3,.37,f)*(1-smooth(.42,.5,f)):0;
   vertex[3]=mid+Math.max(0,r-12*shoulder)*sn;vertex[4]=ty;vertex[5]=1-.15*si*sn;
  }
 }
 return part;
}
// Orthographic projection, interpolated depth and bilinear texture filtering.
// A shared depth buffer sorts sleeves, face and torso at each pixel.
function skinTriangle(frame,tex,a,b,d){
 const {w,h,pixels}=tex,{width,height,zbuf,rgba}=frame;
 const x=a[0],y=a[1],bx=b[0]-x,by=b[1]-y,dx=d[0]-x,dy=d[1]-y;
 const det=bx*dy-by*dx;
 if(det<1e-6)return;
 const left=Math.max(0,Math.ceil(Math.min(x,b[0],d[0]))),right=Math.min(width-1,Math.floor(Math.max(x,b[0],d[0])));
 const top=Math.max(0,Math.ceil(Math.min(y,b[1],d[1]))),bottom=Math.min(height-1,Math.floor(Math.max(y,b[1],d[1])));
 if(left>right||top>bottom)return;
 const du=dy/det,dv=-by/det;
 for(let j=top;j<=bottom;j++){
  let u=(left-x)*du-(j-y)*dx/det,v=(left-x)*dv+(j-y)*bx/det;
  for(let i=left;i<=right;i++,u+=du,v+=dv){
   const s=1-u-v;if(u<-.00001||v<-.00001||s<-.00001)continue;
   const k=j*width+i,z=s*a[2]+u*b[2]+v*d[2];
   if(z<zbuf[k])continue;
   const tx=Math.min(w-1.001,Math.max(0,s*a[3]+u*b[3]+v*d[3]));
   const ty=Math.min(h-1.001,Math.max(0,s*a[4]+u*b[4]+v*d[4]));
   const ix=tx|0,iy=ty|0,fx=tx-ix,fy=ty-iy,p=4*(iy*w+ix),q=p+4*w;
   const aa=(1-fx)*(1-fy),ab=fx*(1-fy),ba=(1-fx)*fy,bb=fx*fy;
   const alpha=aa*pixels[p+3]+ab*pixels[p+7]+ba*pixels[q+3]+bb*pixels[q+7];
   if(alpha<18)continue;
   const light=s*a[5]+u*b[5]+v*d[5];zbuf[k]=z;
   const dest=k*4;
   rgba[dest]=(aa*pixels[p]+ab*pixels[p+4]+ba*pixels[q]+bb*pixels[q+4])*light;
   rgba[dest+1]=(aa*pixels[p+1]+ab*pixels[p+5]+ba*pixels[q+1]+bb*pixels[q+5])*light;
   rgba[dest+2]=(aa*pixels[p+2]+ab*pixels[p+6]+ba*pixels[q+2]+bb*pixels[q+6])*light;
   rgba[k*4+3]=alpha;
  }
 }
}
// One private WebGL context across the editor and exporter. CPU-only mode
// never requests it. Dropped contexts fall back to the exact same mesh.
let meshGPU=null,allowMeshGPU=false;
export function meshGPUEnabled(){return allowMeshGPU;}
export function configureMeshGPU(enabled){
 allowMeshGPU=Boolean(enabled);
 if(!enabled&&meshGPU){
  const {gl}=meshGPU;meshGPU=null;
  if(gl)gl.getExtension('WEBGL_lose_context')?.loseContext();
 }
}
const meshVertex=`#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec2 pixel;
layout(location=2) in float illumination;
uniform vec4 frame;
uniform vec2 texel;
out vec2 uv;
out float light;
void main(){
 gl_Position=vec4(position.xy*frame.xy+frame.zw,-position.z*.45,1.);
 uv=(pixel+.5)*texel;
 light=illumination;
}`;
const meshFragment=`#version 300 es
precision highp float;
in vec2 uv;
in float light;
uniform sampler2D skin;
out vec4 color;
void main(){
 vec4 sampleColor=texture(skin,uv);
 if(sampleColor.a<.07) discard;
 color=vec4(min(sampleColor.rgb*light,vec3(1.)),sampleColor.a);
}`;
function initMeshGPU(c){
 const surface=skinSurface(c,2,2),gl=surface.getContext('webgl2',{
  alpha:true,depth:true,antialias:true,premultipliedAlpha:false,failIfMajorPerformanceCaveat:true});
 if(!gl)return {};
 const program=gl.createProgram();
 for(const [type,source] of [[gl.VERTEX_SHADER,meshVertex],[gl.FRAGMENT_SHADER,meshFragment]]){
  const shader=gl.createShader(type);
  gl.shaderSource(shader,source);gl.compileShader(shader);
  gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Mesh shader link failed');
 gl.useProgram(program);
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 gl.enable(gl.CULL_FACE);gl.frontFace(gl.CW);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,101*ringSteps*6*4,gl.DYNAMIC_DRAW);
 for(const [i,n,off] of [[0,3,0],[1,2,12],[2,1,20]]){
  gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,24,off);
 }
 const ids=[];
 for(let i=0;i<100*ringSteps;i++){
  const j=(i+1)%ringSteps?i+1:i+1-ringSteps;
  ids.push(i,j,i+ringSteps,j,j+ringSteps,i+ringSteps);
 }
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ids),gl.STATIC_DRAW);
 return {gl,surface,textures:new WeakMap(),frame:gl.getUniformLocation(program,'frame'),texel:gl.getUniformLocation(program,'texel')};
}
function renderMeshGPU(c,parts,width,height,scale,ox,oy){
 if(!allowMeshGPU)return false;
 try{
  const state=meshGPU??=initMeshGPU(c);
  const {gl,surface,textures}=state;
  if(!gl||gl.isContextLost()){configureMeshGPU(false);return false;}
  if(surface.width!==width)surface.width=width;
  if(surface.height!==height)surface.height=height;
  gl.viewport(0,0,width,height);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform4f(state.frame,2*scale/width,-2*scale/height,2*ox/width-1,1-2*oy/height);
  for(const {tex,mesh,storage} of parts){
   let texture=textures.get(tex);
   if(!texture){
    texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
    for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,tex.w,tex.h,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(tex.pixels.buffer,tex.pixels.byteOffset,tex.pixels.byteLength));
    textures.set(tex,texture);
   }else gl.bindTexture(gl.TEXTURE_2D,texture);
   gl.bufferSubData(gl.ARRAY_BUFFER,0,storage);
   gl.uniform2f(state.texel,1/tex.w,1/tex.h);
   gl.drawElements(gl.TRIANGLES,(mesh.length-ringSteps)*6,gl.UNSIGNED_SHORT,0);
  }
  if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error('Mesh device unavailable');
  c.drawImage(surface,-ox/scale,-oy/scale,width/scale,height/scale);
  return true;
 }catch{
  configureMeshGPU(false);return false;
 }
}
function drawVolumes(c,parts,scale,slot,stamp){
 try{return projectVolumes(c,parts,scale,slot,stamp);}
 finally{for(const part of parts)part.tex.free.push(part);}
}
// Bake fabric once in rest pose. Reuse a single continuous sleeve over
// shoulder, elbow, wrist and palm on both sides. Units are atlas pixels.
const wardrobe=new WeakMap();
function sleeveTexture(c,img,d){
 if(wardrobe.has(img))return wardrobe.get(img);
 const [upper,fore]=d.armLengths,cap=d.parts.upperArm[5],palm=d.parts.hand[3]/d.scale-d.parts.hand[5];
 const length=cap+upper+fore+palm,cloth=skinSurface(c,96,Math.ceil(length*3));
 const ctx=cloth.getContext('2d');ctx.scale(3,3);
 for(const [part,y] of [['upperArm',cap],['forearm',cap+upper],['hand',cap+upper+fore]]){
  const [sx,sy,w,h,px,py]=d.parts[part];
  ctx.drawImage(img,sx,sy,w,h,16-px,y-py,w/d.scale,h/d.scale);
 }
 const material={cloth,cap,palm,joint:(cap+upper)/length,cut:(cap+upper+fore)/length};
 wardrobe.set(img,material);return material;
}
export function walkSleeve(c,img,d,arm,far){
 const {cloth,cap,palm,joint,cut}=sleeveTexture(c,img,d);
 const point=(p,z)=>[(p[0]-arm.shoulder[0])/100,(p[1]-arm.shoulder[1])/100,z];
 const elbow=point(arm.elbow,.037),wrist=point(arm.wrist,.052);
 const tip=[wrist[0]-palm/100*Math.sin(arm.wristAngle),wrist[1]+palm/100*Math.cos(arm.wristAngle),.055];
 const mesh=limbVolume(c,cloth,[0,0,0],elbow,tip,.32,false,joint,cap/100,0,{cut,pivot:wrist,tip});
 c.save();c.translate(...arm.shoulder);c.scale(100,100);
 const m=c.getTransform();
 if(far)for(const v of mesh.mesh)v[5]*=.78;
 drawVolumes(c,[mesh],Math.min(358,Math.max(95,Math.ceil(Math.hypot(m.a,m.b)*1.5))),'walk');
 c.restore();
}
const trouserMaps=new WeakMap();
export function walkLeg(c,img,d,leg,side){
 let maps=trouserMaps.get(img);
 if(!maps){maps=[];trouserMaps.set(img,maps);}
 const [a,b]=leg.lengths,cap=9;
 if(!maps[side]){
  const cloth=skinSurface(c,108,Math.ceil((a+b+cap)*3)),g=cloth.getContext('2d');
  g.scale(3,3);
  for(const [key,y] of [['thigh',cap],['shin',cap+a]]){
   const [x0,y0,w,h,x,yOffset]=d.parts[key+side];
   g.drawImage(img,x0,y0,w,h,18-x,y-yOffset,w/d.scale,h/d.scale);
  }
  maps[side]=cloth;
 }
 const rel=(p,z)=>[(p[0]-leg.hip[0])/100,(p[1]-leg.hip[1])/100,z];
 const part=limbVolume(c,maps[side],[0,0,0],rel(leg.knee,.035),rel(leg.ankle,0),
   .36,false,(a+cap)/(a+b+cap),cap/100,0);
 if(side)for(const v of part.mesh)v[5]*=.82;
 c.save();c.translate(...leg.hip);c.scale(100,100);
 const m=c.getTransform();
 drawVolumes(c,[part],Math.min(358,Math.max(95,Math.ceil(Math.hypot(m.a,m.b)*1.5))),'walk');
 c.restore();
}
const meshExtents={
 portrait:[.53,.53,.53],seated:[.53,.53,.53],street:[.31,.53,.53],
 spectators:[.57,.66,.55],puppet:[.56,.58,.54],ivory:[.57,.6,.44],
 santa:[1.12,1.09,.1],live:[1.2,1.27,.08],dance:[1.14,2.45,.04],
 pod:[.59,.71,.8],paint:[.57,1.02,.31],wander:[.56,1.02,.31]
};
function projectVolumes(c,parts,scale,slot,stamp){
 // Size to the reach of the actual skeleton. Expand if a pose exceeds
 // the nominal envelope, never clip the tips of fingers or the crown.
 // Crop the buffer for individual limbs. Quantise its dimensions, not
 // the actor or the projected joints. Camera-origin shifts are integral.
 // The concert actor reaches out on one side at a time. Reserve only
 // the actual projected span, not the maximum reach of both arms.
 const tight=slot==='walk'||slot==='mixer'||slot==='gesture'||slot==='live';
 let left=0,right=0;
 let [half,top,bottom]=tight?[0,0,0]:meshExtents[slot];
 for(const {mesh} of parts)for(const point of mesh){
  if(tight){left=Math.max(left,-point[0]);right=Math.max(right,point[0]);}
  else half=Math.max(half,Math.abs(point[0]));
  top=Math.max(top,-point[1]);bottom=Math.max(bottom,point[1]);
 }
 if(slot==='gesture'){
  // Project the four corners including camera roll and mirrored figures.
  // Only the moving mesh is culled. The photographed shirt is already drawn.
  const m=c.getTransform();
  const x=m.e+Math.min(-m.a*left,m.a*right)+Math.min(-m.c*top,m.c*bottom);
  const y=m.f+Math.min(-m.b*left,m.b*right)+Math.min(-m.d*top,m.d*bottom);
  const dx=Math.abs(m.a)*(left+right)+Math.abs(m.c)*(top+bottom);
  const dy=Math.abs(m.b)*(left+right)+Math.abs(m.d)*(top+bottom);
  const pad=2+2*(Math.abs(m.a)+Math.abs(m.b)+Math.abs(m.c)+Math.abs(m.d))/scale;
  if(x>c.canvas.width+pad||y>c.canvas.height+pad||x+dx<-pad||y+dy<-pad)return;
 }
 const padded=n=>Math.ceil(n/32)*32;
 const ox=Math.ceil((tight?left:half)*scale+1),oy=Math.ceil(top*scale+1);
 const width=tight?padded(ox+Math.ceil(right*scale+1)):2*ox;
 // The street figure extends below the screen. Only rasterize rows
 // visible through its upright camera. Leave room for texture filtering.
 if(slot==='wander'&&!allowMeshGPU){
  const m=c.getTransform();
  if(m.d>0&&m.b===0&&Number.isFinite(c.canvas?.height)&&Number.isFinite(m.f)){
   const limit=(c.canvas.height-m.f)/m.d+3/Math.min(scale,m.d);
   if(limit<=-top)return;
   bottom=Math.min(bottom,limit);
  }
 }
 const rows=oy+Math.ceil(bottom*scale+1),height=tight?padded(rows):rows;
 if(renderMeshGPU(c,parts,width,height,scale,ox,oy))return;
 let pool=skinBuffers.get(c);if(!pool){pool=new Map();skinBuffers.set(c,pool);}
 const key=tight?slot+'-'+width+'-'+height:slot;
 let frame=pool.get(key);
 if(!frame||frame.width!==width||frame.height!==height){
  const surface=skinSurface(c,width,height),g=surface.getContext('2d'),image=g.createImageData(width,height);
  frame={surface,g,image,width,height,zbuf:new Float32Array(width*height),rgba:image.data};
  if(pool.size>=16&&!pool.has(key))pool.delete(pool.keys().next().value);
  pool.set(key,frame);
 }
 frame.zbuf.fill(-Infinity);frame.rgba.fill(0);

 for(const {mesh,tex} of parts){
  for(const v of mesh){v[0]=ox+v[0]*scale-.5;v[1]=oy+v[1]*scale-.5;}
  for(let i=0;i<mesh.length-ringSteps;i++){
   const j=(i+1)%ringSteps?i+1:i+1-ringSteps;
   skinTriangle(frame,tex,mesh[i],mesh[j],mesh[i+ringSteps]);
   skinTriangle(frame,tex,mesh[j],mesh[j+ringSteps],mesh[i+ringSteps]);
  }
 }
 frame.g.putImageData(frame.image,0,0);
 frame.stamp=stamp;frame.bounds=[-ox/scale,-oy/scale,width/scale,height/scale];
 c.drawImage(frame.surface,-ox/scale,-oy/scale,width/scale,height/scale);
}
// The software path samples many pixels per triangle. At tier 2 reduce
// only its texture raster, leaving the solved bone positions unchanged.
export function danceActor(c,images,t,x,y,size,kind,tier=0){
 const girl=kind==='dance',dj=kind==='live';
 const body=images[girl?'dance-star.webp':dj?'live-dj.webp':'santa-dance.webp'];
 if(!body)return;
 const beat=t*(girl?1.55:dj?1.32:1.44),phase=PI*beat;
 c.save();c.translate(x,y);c.scale(size,size);
 const parts=[],armArt=images[girl?'dance-arm.webp':dj?'live-arm.webp':'santa-sleeve.webp'];
 const volume=armArt&&(!girl||images['dance-leg.webp'])&&typeof c.getTransform==='function';
 const transform=volume?c.getTransform():null;
 const scale=volume?Math.max(80,Math.min(allowMeshGPU?840:tier===2?(kind==='santa'?164:dj?148:204):kind==='santa'?390:480,Math.ceil(Math.hypot(transform.a,transform.b)))):0;
 // The mirrored dancer has the same local geometry as the foreground.
 // Reuse pixels only when the pose, scale and every sprite match.
 const cached=skinBuffers.get(c)?.get(kind);
 const stamp={t,scale,body,armArt,leg:images['dance-leg.webp']};
 if(!allowMeshGPU&&volume&&cached?.stamp&&Object.keys(stamp).every(k=>stamp[k]===cached.stamp[k])){
  c.drawImage(cached.surface,...cached.bounds);c.restore();return;
 }
 let hipX=.089*Math.cos(phase),hipY=.039*Math.sin(phase*2-.5);
 if(girl){
  for(const side of [-1,1]){
   const {hip,knee,heel,sole,shift}=stepPose(t,side);
   hipX=shift;hipY=hip[1]-.019*side*Math.cos(phase)+.092;
   if(volume)parts.push(limbVolume(c,images['dance-leg.webp'],hip,knee,sole,.315,side<0,.337,.038,-.07,{cut:.767,pivot:heel,tip:sole}));
   else skinBone(c,images['dance-leg.webp'],hip,knee,[heel[0],heel[1]+.123],.227,side<0,.437);
  }
 }
 // Counterbalance the pelvis at the ribs. The shoulder anchors follow
 // the very same rotation as the chest, including the slower recovery.
 const roll=girl?-.093*Math.cos(phase-.38)+.049*Math.sin(phase*.5):
  dj?.064*Math.cos(phase-.56)+.027*Math.sin(phase*.5):
  .096*Math.cos(phase-.56)+.054*Math.sin(phase*.5-.32);
 if(kind==='santa'){
  hipX+=.046*Math.sin(phase*.5-.55);
  hipY+=.022*Math.cos(phase-.35);
 }
 const shoulderY=girl?.674:dj?.564:.558,shoulderX=girl?.155:dj?.221:.266;
 const lifts=[],yaw=.165*Math.sin(.54*phase-.5),turn=-.35*yaw;
 const arm=side=>{
  const lateral=side*shoulderX*Math.cos(turn);
  const anchor=[hipX+lateral*Math.cos(roll)+shoulderY*Math.sin(roll),
   hipY-shoulderY*Math.cos(roll)+lateral*Math.sin(roll),-side*shoulderX*Math.sin(turn)];
  const [p,elbow,end]=danceArm(kind,beat,side,anchor);
  lifts.push([p[0]-anchor[0],p[1]-anchor[1]]);
  const width=girl?.222:dj?.257:.327,cap=girl?.076:dj?.077:.101;
  if(volume){
   const hand=wristPose(kind,beat,side,elbow,end);
   const depth=girl?-.015:kind==='santa'?-.025:-.085;
   parts.push(limbVolume(c,girl?dancerArmSurface(c,armArt):armArt,p,elbow,end,width,side<0,.44,cap,depth,
    {...hand,stageArm:true,shoulder:girl,articulate:girl}));
   if(girl){
    const w=hand.pivot.slice(),tip=hand.tip.slice();
    w[2]+=depth;tip[2]+=depth;
    const middle=w.map((v,k)=>lerp(v,tip[k],.235));
    const knuckles=w.map((v,k)=>lerp(v,tip[k],.47));
    const twist=side*(.48*Math.sin(phase*.5-.62+side*.8)+.23*Math.cos(phase-.52));
    const frame=palmFrame(w,tip,[elbow[0],elbow[1],elbow[2]+depth],twist);
    sweep(parts,[w,middle,knuckles],palmShape,.036,'neon',frame);
    const curl=.33+.22*Math.cos(phase*.73+side*.55)+.08*Math.sin(phase-.7);
    const fingers=handJoints(w,tip,side,curl,.427,frame);
    for(const [i,chain] of fingers.entries())sweep(parts,chain,phalanxShape,i===4?.013:.010,'neon');
   }
  }else skinBone(c,armArt,p,elbow,end,width,side<0,.44,4,cap);
 };
 arm(-1);arm(1);
 const width=girl?.548:dj?.609:.735,nod=(girl?.074:dj?.087:.104)*Math.sin(phase-.81)+.038*Math.cos(phase*2-.9)-roll*.36,neck=girl?.307:dj?.312:.357;
 if(volume){
  parts.push(torsoVolume(c,body,hipX,hipY,width,roll,nod,neck,yaw,girl?1.125:1,lifts));
  drawVolumes(c,parts,scale,kind,stamp);
 }else chest(c,body,hipX,hipY,1,width,roll,nod,neck);
 c.restore();
}
// The eight backs in the atlas have different shoulder widths and hairlines.
// Anchor the upper arm inside each shoulder instead of above the collar.
const fanShoulders=[.387,.358,.392,.374,.38,.357,.365,.37];
const fanOrder=[0,3,2,5,4,1,6,7,0, 7,1,4,6,2,3,5, 3,0,5,1];
const patrons=fanOrder.map((sprite,i)=>{
 const row=i<9?0:i<16?1:2,slot=i-[0,9,16][row];
 const count=[9,7,4][row],z=[118,157,202][row]*(.92+.16*seed(i+115));
 return {row,sprite,z,phase:i*2.399,rate:2.36+1.43*seed(i+28),
  x:1078*(slot+.5)/count+z*.072*(seed(90+i)-.5),
  y:[462,531,607][row]+z*.078*(seed(40+i)-.5),
  left:{length:.94+.11*seed(234+i),phase:seed(652+i)*TAU},
  right:{length:.94+.11*seed(124+i),phase:seed(92+i)*TAU}};
});
export function spectatorPose(i,t){
 const person=patrons[i],{sprite,z,phase,rate}=person,p=t*rate+phase;
 const sway=.062*Math.sin(.56*p)+.034*Math.sin(.3*p+phase);
 const head=.079*Math.sin(p*.56-.83)+.037*Math.cos(p*.96+phase)-.47*sway;
 const bounce=(.5+.5*Math.sin(p))**2;
 return {x:person.x+.021*z*Math.sin(p*.55),y:person.y-z*(.058*bounce+.014*Math.sin(.84*p)),
  z,sprite,sway,head};
}
export function spectatorArm(i,side,t){
 const person=patrons[i],{sprite,rate,phase}=person,arm=side<0?person.left:person.right;
 const p=t*rate+phase+arm.phase;
 const beat=.5+.5*Math.cos(p*.75);
 const mode=(i+3+(side>0?2:0))%5;
 const wave=.5+.5*Math.sin(t*(.71+.16*mode)+arm.phase);
 const lift=smooth(.12,.83,wave);
 const up=[.83,1.58,2.13,1.86,2.38][mode]+[1.65,1.23,.73,1.01,.41][mode]*lift+.13*beat;
 // Rotate in a local hinge plane. The elbow points out while the hand
 // comes back toward the centre. Forward reach reduces projected length.
 const bend=.27+.69*(1-lift)+.41*beat;
 const depth=.21+.24*Math.cos(p*.31),plane=.34+.17*Math.sin(.68*p);
 const shoulder=[side*fanShoulders[sprite],-.115-.032*lift,0];
 const elbow=chain(shoulder,.397*arm.length,side,up,depth);
 const fore=up+bend*Math.cos(plane);
 const wrist=chain(elbow,.333*arm.length,side,fore,depth+bend*Math.sin(plane));
 // Express the hand angle relative to the forearm on both axes.
 const wristDepth=depth+bend*Math.sin(plane)+.14*Math.cos(p*.41);
 const tip=chain(wrist,.193*arm.length,side,fore+.24*Math.sin(.93*p-.65),wristDepth);
 return {shoulder,elbow,wrist,tip};
}
function fanBack(c,fans,j,nod){
 const sx=Math.round(j%4*443.5)+2,sy=j<4?0:447;
 // Rotate around the upper spine, keeping the hair, neck and shirt intact.
 c.save();c.translate(0,-.24);c.rotate(nod*.61);
 c.drawImage(fans,sx,sy,440,440,-.5,-.76,1,1);
 c.drawImage(fans,sx+6,sy+420,428,18,-.486,.225,.972,.96);
 c.restore();
}
// Bind the raised arms in the actual audience atlas. Coordinates are local
// to each photograph. The lower sleeve stays attached to the shoulder.
// The paired gesture shares a beat and opens on opposite sides.
const gestureCells=[-1,3,-1,1,-1,2,-1,0,-1,1,-1,-1,3,-1,2,-1,0,-1,-1,1];
const gestureCuts=[5,440,893,1331,1760];
const gestureBones=[
 [[364,356],[374,232],[364,94]],
 [[353,356],[367,238],[377,161]],
 [[375,356],[338,267],[252,152]],
 [[356,356],[367,242],[370,170]]
];
// Centre lines measured on the original atlas, from knuckle to tip.
// Only independently visible fingers are split out. Folded fingers stay
// inside the fist, and paired hands keep their contact silhouette.
const openDigits=[
 [346,116,330,87,12],[362,91,359,38,10],[380,90,390,34,10],
 [395,91,409,44,9],[408,101,429,71,9]
];
const pointerDigits=[[362,82,370,24,11]];
function separateDigits(c,g,cell){
 const digits=cell===1?openDigits:cell===3?pointerDigits:[];
 return digits.map(([x,y,tx,ty,r])=>{
  const left=Math.min(x,tx)-r-3,top=ty-3,w=Math.abs(x-tx)+2*r+6,h=y-top+4;
  const image=skinSurface(c,w,h),ctx=image.getContext('2d');
  ctx.drawImage(g.canvas,left,top,w,h,0,0,w,h);
  const mask=(target,overlap)=>{
   const slope=(tx-x)/(ty-y),a=x+slope*(top-y);
   target.beginPath();target.moveTo(a-r,top);target.lineTo(a+r,top);
   target.lineTo(x+r,y+overlap);target.lineTo(x-r,y+overlap);
   target.closePath();target.fill();
  };
  ctx.translate(-left,-top);ctx.globalCompositeOperation='destination-in';mask(ctx,3);
  g.globalCompositeOperation='destination-out';mask(g,-2);
  const tex=skinSource(c,image);
  // Straight generator lines avoid folding the mesh across transparent
  // spaces between adjacent digits.
  tex.profile=Array.from({length:13},(_,j)=>{
   const v=j*(h-1)/12;
   return [x+(v+top-y)*(tx-x)/(ty-y)-left,r+1,v];
  });
  return {tex,left,top,x,y,tx,ty};
 });
}
export function audienceFinger(cell,index,p){
 const [x,y,tx,ty]=cell===1?openDigits[index]:pointerDigits[index];
 const thumb=cell===1&&index===0;
 const wave=.5+.5*Math.cos(1.18*p-.35*index);
 const curl=cell===3?.08+.44*wave:thumb?.14+.34*wave:.075+(.39+.055*index)*wave;
 const spread=cell===3?.085*Math.sin(.63*p):thumb?.14*wave:(index-2.4)*(.038-.103*wave);
 const direction=Math.atan2(tx-x,y-ty),length=Math.hypot(tx-x,ty-y);
 const chain=[new Vector3(x,y,0)];
 const ratios=thumb?[.56,.44]:[.45,.32,.23];
 for(const [j,ratio] of ratios.entries()){
  const flex=curl*(thumb?[.6,1.42]:[.42,1.18,1.69])[j];
  const d=ratio*length,angle=direction+spread;
  chain.push(chain[j].clone().add(new Vector3(Math.sin(angle)*Math.cos(flex)*d,
   -Math.cos(angle)*Math.cos(flex)*d,-Math.sin(flex)*d)));
 }
 return {chain,ratios};
}
function raisedDigit(digit,index,pose,origin,light){
 const {top,y,ty}=digit;
 const tex=previewProfile(digit.tex,light?3:1);
 const {chain,ratios}=audienceFinger(pose.cell,index,pose.phase);
 const part=acquireMesh(tex),v=new Vector3(),centre=new Vector3();
 let n=0;
 for(const [mid,r,row] of tex.profile){
  let u=(y-row-top)/(y-ty),j=0;
  while(j<ratios.length-1&&u>ratios[j])u-=ratios[j++];
  centre.lerpVectors(chain[j],chain[j+1],u/ratios[j]);
  for(const [sn,cs] of ringDirections){
   const vertex=part.mesh[n++];
   v.set(sn*r,0,cs*r*.7).add(centre).sub(pose.wrist).applyQuaternion(pose.palm).add(pose.cuff);
   vertex[0]=v.x-origin;vertex[1]=v.y-356;vertex[2]=v.z;
   vertex[3]=mid+r*sn;vertex[4]=row;vertex[5]=.94+.06*cs;
  }
 }
 return part;
}
const gestureSkins=new WeakMap();
function gestureMask(g,cell,side,width,bottom=350){
 // Follow the negative space between the forearm and hair. Use the
 // same contour for the stationary shirt so no second elbow remains.
 g.beginPath();
 if(cell===2){
  g.moveTo(side>0?width:0,0);
  for(const [x,y] of [[225,0],[231,120],[220,165],[215,210],[185,250],[167,273],[145,306],[127,bottom]])
   g.lineTo(y<250||side<0?x:445-x,y);
  g.lineTo(side>0?width:0,bottom);
 }else if(cell===0){
  // The outer knuckles extend left of the hair line at the top.
  g.moveTo(280,0);g.lineTo(314,183);g.lineTo(314,bottom);
  g.lineTo(width,bottom);g.lineTo(width,0);
 }else g.rect(cell===3?303:314,0,width,bottom);
 g.closePath();g.fill();
}
function gestureSkin(c,art,cell,side){
 let cache=gestureSkins.get(art);
 if(!cache){cache=new Map();gestureSkins.set(art,cache);}
 const key=cell*3+side;
 if(cache.has(key))return cache.get(key);
 const offset=gestureCuts[cell],width=gestureCuts[cell+1]-offset;
 const height=side?364:887,surface=skinSurface(c,width,height),g=surface.getContext('2d');
 g.drawImage(art,offset,0,width,height,0,0,width,height);
 g.globalCompositeOperation='destination-out';g.fillStyle='#000';
 if(!side){
  gestureMask(g,cell,1,width);
  if(cell===2)gestureMask(g,cell,-1,width);
  cache.set(key,surface);return surface;
 }
 // Keep an overlap below the seam for subpixel coverage.

 g.globalCompositeOperation='destination-in';
 gestureMask(g,cell,side,width,height);
 const fingers=separateDigits(c,g,cell);
 const tex=skinSource(c,surface);
 tex.fingers=fingers;
 cache.set(key,tex);return tex;
}
export function audienceGesture(i,side,t){
 const cell=gestureCells[i];
 if(cell<0||cell===undefined||side<0&&cell!==2)return null;
 const {rate,phase}=patrons[i],p=rate*t+phase;
 const [root,elbow,wrist]=gestureBones[cell].map(([x,y])=>new Vector3(side<0?445-x:x,y,0));
 const paired=cell===2;
 const open=paired?smooth(.08,.94,.5-.5*Math.cos(p*1.8)):0;
 const reach=paired?.09*open:.045+.082*Math.sin(p*.68);
 const bend=paired?.38*open-.035:.117+.145*Math.sin(p-.44);
 const wave=paired?.08*open:(cell===0?.29:.23)*Math.sin(p*1.18-.95);
 const orient=(angle,depth)=>new Quaternion().setFromAxisAngle(new Vector3(0,0,1),side*angle)
  .multiply(new Quaternion().setFromAxisAngle(new Vector3(1,0,0),depth));
 const upper=orient(reach,.12*Math.sin(.71*p)),lower=orient(bend,.19*Math.sin(.71*p-.48));
 const palm=orient(bend+wave,.21*Math.sin(.71*p-.72));
 // Rotate the closed hand about the forearm rather than opening
 // fingers that the source photograph does not show.
 if(cell===0)palm.multiply(new Quaternion().setFromAxisAngle(new Vector3(0,1,0),.54*Math.sin(.91*p)));
 const hinge=elbow.clone().sub(root).applyQuaternion(upper).add(root);
 const cuff=wrist.clone().sub(elbow).applyQuaternion(lower).add(hinge);
 return {root,elbow,wrist,upper,lower,palm,hinge,cuff,cell,phase:p};
}
// A small screen-space finger still needs the three knuckles. Reduce
// intermediate rings only for distant preview meshes, never their bones.
const lightProfiles=new WeakMap();
function previewProfile(tex,step){
 if(step===1)return tex;
 let light=lightProfiles.get(tex);
 if(!light){
  const profile=tex.profile.filter((row,i,rows)=>i%step===0||i===rows.length-1);
  light={...tex,profile,free:[]};
  lightProfiles.set(tex,light);
 }
 return light;
}
function raisedSleeve(c,tex,pose,origin){
 const {root,elbow,wrist,upper,lower,palm,hinge,cuff}=pose;
 const part=acquireMesh(tex),v=new Vector3(),q=new Quaternion();
 const centre=new Vector3(),other=new Vector3();
 let n=0;
 for(const [mid,r,y] of tex.profile){
  // Both bones map the joint to exactly the same point. Blend their
  // predicted centres through the bend, keeping the radius independent.
  centre.set(mid,y,0).sub(elbow).applyQuaternion(lower).add(hinge);
  if(y>elbow.y-25){
   other.set(mid,y,0).sub(root).applyQuaternion(upper).add(root);
   centre.lerp(other,smooth(elbow.y-25,elbow.y+25,y));
  }else if(y<wrist.y+16){
   other.set(mid,y,0).sub(wrist).applyQuaternion(palm).add(cuff);
   centre.lerp(other,1-smooth(wrist.y-16,wrist.y+16,y));
  }
  // Blend ring orientations, preserving the cylindrical section at
  // the hinge. Feather the last rows into the unmodified sleeve.
  q.slerpQuaternions(upper,lower,1-smooth(elbow.y-25,elbow.y+25,y));
  q.slerp(palm,1-smooth(wrist.y-16,wrist.y+16,y));
  const weight=1-smooth(292,350,y);
  for(const [sn,cs] of ringDirections){
   const vertex=part.mesh[n++],x=mid+r*sn;
   v.set(r*sn,0,r*.66*cs).applyQuaternion(q).add(centre);
   vertex[0]=lerp(x,v.x,weight)-origin;vertex[1]=lerp(y,v.y,weight)-356;
   vertex[2]=v.z;vertex[3]=x;vertex[4]=y;vertex[5]=.95+.05*cs;
  }
 }
 return part;
}
export function gestureFan(c,art,i,t,tier){
 const cell=gestureCells[i],sx=gestureCuts[cell],sw=gestureCuts[cell+1]-sx;
 const h=1.85+.075*seed(i+86),s=h/887;
 c.translate(-sw*s/2,-1.39);c.scale(s,s);
 // One intact lower body and head. Render only the moving arm regions
 // into a compact depth buffer around the shoulder pivot.
 c.drawImage(gestureSkin(c,art,cell,0),0,0);
 const origin=cell===2?222:356,parts=[];
 for(const side of cell===2?[-1,1]:[1]){
  const tex=gestureSkin(c,art,cell,side),pose=audienceGesture(i,side,t);
  const light=tier===2&&!allowMeshGPU;
  parts.push(raisedSleeve(c,previewProfile(tex,light?2:1),pose,origin));
  for(const [index,digit] of tex.fingers.entries())parts.push(raisedDigit(digit,index,pose,origin,light));
 }
 c.translate(origin,356);
 const m=c.getTransform();
 drawVolumes(c,parts,clamp(Math.hypot(m.a,m.b),tier===2?.16:.19,tier===2?.255:.85),'gesture');
}
export function liveAudience(c,images,t,tier=0){
 const dj=images['concert.glb'];
 if(dj?.controls){
  c.save();c.translate(539,321-(1.5-1.06)*253);
  dj.drawModel3D(c,253*1.78,253*1.24,{softLight:true,stageHeight:1.24,focusY:1.5},t,{adaptiveTier:tier},skinSurface);
  c.restore();
 }else danceActor(c,images,t,539,349,220,'live',tier);
 c.fillStyle='#0e1115';c.fillRect(302,319,474,98);
 c.fillStyle='#35454c';c.fillRect(302,319,474,4);
 for(const side of [-1,1]){
  if(dj?.controls){
   const p=dj.controls(t,side<0?0:1);
   if(p.y<1.06){c.fillStyle='#88faff';c.fillRect(539+253*p.x-4,320,8,3);}
   continue;
  }
  const {x,y,hold}=mixerPose(t*1.32,side),cy=349+220*y,cx=539+220*x;
  c.fillStyle='#08151c';c.fillRect(539+side*99-17,cy-2,34,4);
  c.fillStyle=hold>.05?'#88faff':'#abbec3';c.fillRect(cx-4,cy-3,8,7);
  c.fillStyle='#1a303a';c.fillRect(cx-1,cy-2,2,5);
 }
 for(let j=0;j<24;j++){
  const x=315+j*19;
  c.fillStyle='#63737a';c.fillRect(x,328,2,25);
  c.fillStyle='#a8bbc0';c.fillRect(x-4,329+(j*13)%19,10,4);
  c.fillStyle=j%4?'#63ecf1':'#ffbe8a';c.fillRect(x-2,360,6,3);
 }
 const fans=images['live-fans.webp'];
 const shade=c.createLinearGradient(0,357,0,546);
 shade.addColorStop(0,'rgba(14,17,21,0)');shade.addColorStop(.48,'rgba(14,17,21,.98)');shade.addColorStop(1,'#070a0e');
 c.fillStyle=shade;c.fillRect(0,357,1078,250);
 for(let i=0;i<patrons.length;i++){
  const {x,y,z,sprite,sway,head}=spectatorPose(i,t);
  c.save();c.translate(x,y);c.scale(z,z);c.rotate(sway);
  // Keep each photographed shoulder, upper arm and hand on one
  // silhouette. Stagger full gestures with resting audience members.
  const gestures=images['live-gestures.webp'];
  if(gestures&&gestureCells[i]>=0){
   c.rotate(.54*head);if(i%3===1)c.scale(-1,1);
   gestureFan(c,gestures,i,t,tier);
   c.restore();continue;
  }
  fanBack(c,fans,sprite,head);c.restore();
 }
}
// One chest transform for the jacket, sleeve sockets and water contacts.
// The shoulder line lies below the neck where torsoVolume uses -0.35 yaw.
export function jacketPose(t){
 const settle=.041*Math.sin(.64*(t-.29));
 const sway=.031*Math.sin(t*.81)+settle*.37;
 const look=.112*Math.sin(t*.64)+.042*Math.sin(t*1.41)-settle*.38;
 const yaw=.23*Math.sin(.84*t-.8)+.062*Math.sin(t*1.77);
 return {sway,look,yaw};
}
export function coatArm(t,side,paint,pose=jacketPose(t)){
 const p=t*.81+side*.47,a=.185+.125*Math.sin(p)+.04*Math.cos(2.3*p),b=.034+.17*Math.sin(p-.41);
 const {sway,yaw}=pose,lateral=side*(paint?.276:.275),turn=-.35*yaw;
 const dx=lateral*Math.cos(turn),dy=-.565;
 const root=[dx*Math.cos(sway)-dy*Math.sin(sway),dy*Math.cos(sway)+dx*Math.sin(sway),-lateral*Math.sin(turn)];
 // Stagger the two scoops. The elbow starts the stroke and the wrist
 // follows after 180 ms. The bystander instead shifts a hand backwards.
 const clock=frac((t+(side>0?4.9:0))/10.8)*10.8;
 const reach=movement(clock,.6,1.18,.36,1.87);
 const follow=movement(clock,.78,1.32,.29,1.77);
 // Counter-swing follows the rib cage with a small delay.
 const lag=.031*Math.sin(.81*(t-.18))+.015*Math.sin(.64*(t-.47));
 const elbow=chain(root,paint?.39:.343,side,a+(paint?.132:.085)*reach-side*lag,.14-.11*reach+side*.24*yaw);
 const end=chain(elbow,paint?.49:.435,side,b+(paint?.255:-.13)*follow-side*.028*Math.sin(.81*(t-.36)),.21+.11*Math.cos(p)+(paint?-.16:.25)*follow);
 return [root,elbow,end];
}
export function paintContact(t,side){
 const [,elbow,hand]=coatArm(t,side,true);
 return lerp(elbow[0],hand[0],clamp((-elbow[1]-.012)/(hand[1]-elbow[1])));
}
// Coordinates on the painted jacket, measured in its 400×438 design.
// Each stream starts inside an existing patch, with its own viscosity.
const jacketInk=[
 [122,254,77,-6,3.8,'#1cdcf2'],[108,270,94,-13,4.8,'#13c6ee'],
 [137,247,55,3,2.9,'#70ecff'],[293,279,104,-5,4.4,'#ffbf04'],
 [272,291,98,-14,3.5,'#ffcb28'],[305,268,51,1,2.8,'#ffdf55'],
 [213,233,87,-7,3.9,'#f21165'],[158,365,39,-14,2.4,'#ff1764'],
 [188,199,50,2,3.1,'#ff2277'],[327,257,70,-8,4.9,'#ff2268']
];
// Sample two neighbouring rings on the camera-facing half of the mesh.
// This runs before the CPU path converts the vertices to raster coordinates.
function jacketStreams(part,t){
 const {mesh,tex}=part,rows=tex.profile.length-1;
 const sample=(row,x)=>{
  const k=row*ringSteps,[mid,r]=tex.profile[row];
  const angle=Math.asin(clamp((x*tex.w-mid)/r,-1,1));
  const f=angle*ringSteps/TAU,j=Math.floor(f),a=k+(j+ringSteps)%ringSteps,b=k+(j+1+ringSteps)%ringSteps;
  return [lerp(mesh[a][0],mesh[b][0],f-j),lerp(mesh[a][1],mesh[b][1],f-j)];
 };
 return jacketInk.map(([x,y,len,drift,period,color],i)=>{
  const phase=frac(t/period+seed(i+125)),path=[];
  const tip=.08+.92*smooth(.02,.91,phase);
  for(let j=0;j<=8;j++){
   const f=tip*j/8,u=(x+drift*f+Math.sin(f*7+i)*1.6*f)/400;
   const v=(y+len*f)*rows/438,lo=Math.floor(v);
   const a=sample(lo,u),b=sample(lo+1,u);
   path.push([lerp(a[0],b[0],v-lo),lerp(a[1],b[1],v-lo)]);
  }
  return {path,color,alpha:smooth(0,.09,phase)*(1-smooth(.84,1,phase)),size:(1.3+seed(i+43)*1.35)/438};
 });
}
function drawJacketInk(c,streams){
 c.save();c.lineCap='round';c.lineJoin='round';
 for(const {path,color,alpha,size} of streams){
  c.globalAlpha=.87*alpha;c.lineWidth=size;c.strokeStyle=color;
  c.beginPath();c.moveTo(...path[0]);for(let j=1;j<path.length;j++)c.lineTo(...path[j]);c.stroke();
  const [x,y]=path[8];
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,size*.95,size*1.48,0,0,TAU);c.fill();
  c.fillStyle='#fffbe6';c.globalAlpha=.73*alpha;c.beginPath();c.arc(x-size*.34,y-size*.46,size*.34,0,TAU);c.fill();
 }
 c.restore();
}
// Approximate cloth inertia from two earlier poses. Keep all bone
// attachments and the waterline fixed. Stronger drag below the surface.
export function sleeveDrag(t,side,paint){
 const now=coatArm(t,side,paint),near=coatArm(t-.09,side,paint),far=coatArm(t-.24,side,paint);
 const lag=now.map((joint,i)=>.65*near[i][0]+.35*far[i][0]-joint[0]);
 return (f,y)=>{
  if(f<=.12||f>=.78)return 0;
  const upper=f<.44,i=upper?0:1,u=upper?(f-.12)/.32:(f-.44)/.34;
  const wet=paint?smooth(-.19,.045,y):0;
  const contact=paint?smooth(0,.043,Math.abs(y+.012)):1;
  const motion=lerp(lag[i],lag[i+1],u)*(.54+.72*wet);
  return Math.sin(PI*u)**2*contact*clamp(motion,-.018,.018);
 };
}
export function coatActor(c,A,x,y,z,t,paint,tier=0){
 c.save();c.translate(x,y);c.scale(z,z);
 const pose=jacketPose(t),{sway,look,yaw}=pose;
 const body=A('figure'),sleeve=A('sleeve'),neck=paint?.365:.329;
 if(body&&sleeve&&typeof c.getTransform==='function'){
  const parts=[torsoVolume(c,body,0,0,.685,sway,look,neck,yaw)];
  for(const side of [-1,1]){
   const [root,elbow,end]=coatArm(t,side,paint,pose);
   const hand=wristPose(paint?'paint':'wander',t*.48,side,elbow,end);
   const part=limbVolume(c,sleeve,root,elbow,end,.223,side<0,.44,.105,.045,hand);
   const drag=sleeveDrag(t,side,paint);
   for(let j=0;j<part.mesh.length;j+=ringSteps){
    const f=j/(part.mesh.length-ringSteps);
    const y=(part.mesh[j][1]+part.mesh[j+ringSteps/2][1])*.5;
    const offset=drag(f,y);
    for(let k=0;k<ringSteps;k++)part.mesh[j+k][0]+=offset;
   }
   parts.push(part);
  }
  const m=c.getTransform(),scale=Math.max(72,Math.min(allowMeshGPU?860:tier===2?178:490,Math.ceil(Math.hypot(m.a,m.b))));
  const streams=paint?jacketStreams(parts[0],t):null;
  drawVolumes(c,parts,scale,paint?'paint':'wander',{t,body,streams});
  if(streams)drawJacketInk(c,streams);
 }else{
  for(const side of [-1,1])skinBone(c,sleeve,...coatArm(t,side,paint),.217,side<0);
  chest(c,body,0,0,1,.792,sway,look,neck);
 }
 c.restore();
}
// Damped impulses start at zero velocity. The distal joints trail the
// proximal joints, then settle without inheriting the audio envelope.
function podImpulse(t,period,offset){
 const dt=frac((t+offset)/period)*period;
 return Math.sin(dt*9.7)*Math.exp(-dt*3.9)*smooth(0,.09,dt)*(1-smooth(1,1.6,dt));
}
export function podPose(t,side){
 const leg=dt=>podImpulse(t-dt,5.64+side*.57,2+side);
 const arm=dt=>podImpulse(t-dt,4.93+side*.69,1.32+side);
 const hip=[35+side*5,37+side*3,side*8];
 const thigh=2.44+side*.049+.051*Math.sin(t*.72+side)+.17*leg(0);
 const knee=chain(hip,81,-1,thigh,.09*side+.06*Math.sin(t*.68));
 const shin=-.11+.046*side+.065*Math.sin(t*.9+side)-.3*leg(.16);
 const toe=chain(knee,99,-1,shin,.09*side+.12*leg(.23));
 const shoulder=[23-4*side,-31-2*side,side*7];
 const upper=.89+.115*side+.046*Math.sin(t+.34*side)+.17*arm(0);
 const elbow=chain(shoulder,45,-1,upper,.07*side+.11*Math.sin(t*.61+side));
 // Forearms wrap over the knees. The hands stay clear of the glass.
 const fore=2.04+.11*side+.044*Math.sin(1.1*t+side)+.19*arm(.11);
 const wrist=chain(elbow,34,-1,fore,-side*.49+.11*arm(.19));
 const fingers=chain(wrist,22,-1,1.53+.14*side+.066*Math.sin(t*1.13)+.22*arm(.24),-.37*side);
 return {hip,knee,toe,shoulder,elbow,wrist,fingers};
}
// Fixed arc length, anchored roots. Propagate the head impulse down each
// lock with drag, so a twitch never scales the texture along its spine.
export function podHair(t,j){
 const points=[[0,0]],d=58/24;
 let x=0,y=0;
 for(let i=0;i<24;i++){
  const f=(i+.5)/24,delay=f*(.68+.11*j);
  const drag=podImpulse(t-delay,6.7,2.3);
  const flow=.33*Math.sin(.93*t-3*f+j)+.24*Math.sin(1.86*t-4.6*f+.72*j);
  const angle=(.23+.77*f)*(flow-.52*drag-.29*f)+.12*Math.sin(t*.78-delay);
  x+=d*Math.cos(angle);y+=d*Math.sin(angle);
  points.push([x,y]);
 }
 return points;
}
// Preserve the separate preset channels but bind one continuous UV strip.
const podLegs=new WeakMap();
function podLeg(c,asset){
 const thigh=asset('thigh'),shin=asset('shin'),cached=podLegs.get(thigh);
 if(cached?.shin===shin)return cached.layer;
 const layer=skinSurface(c,136,772),g=layer.getContext('2d');
 g.drawImage(thigh,0,0,136,376);
 g.drawImage(shin,20,332,96,440);
 podLegs.set(thigh,{shin,layer});return layer;
}
const podStrips=new WeakMap();
function podStrip(c,asset){
 const arm=asset('arm'),wrist=asset('wrist'),hand=asset('hand'),cached=podStrips.get(arm);
 if(cached&&cached.wrist===wrist&&cached.hand===hand)return cached.strip;
 const strip=skinSurface(c,194,680),ctx=strip.getContext('2d');
 ctx.drawImage(arm,0,0,194,302);ctx.drawImage(wrist,0,302,194,216);ctx.drawImage(hand,0,518,194,162);
 podStrips.set(arm,{wrist,hand,strip});
 return strip;
}
// Separate the free hair from the face and shoulder at the atlas boundary.
// Anchor everything through the nape. Phase delay increases towards the tips.
const dreamLayers=new WeakMap();
function dreamLayer(c,im){
 if(dreamLayers.has(im))return dreamLayers.get(im);
 const layer=skinSurface(c,im.width,im.height),g=layer.getContext('2d');
 g.beginPath();g.moveTo(550,0);g.lineTo(550,246);g.lineTo(626,282);
 g.lineTo(740,371);g.lineTo(1225,396);g.lineTo(1225,0);g.closePath();
 g.clip();g.drawImage(im,0,0);
 const body=skinSurface(c,im.width,im.height),b=body.getContext('2d');
 b.drawImage(im,0,0);b.globalCompositeOperation='destination-out';b.drawImage(layer,0,0);
 const pair={body,layer};dreamLayers.set(im,pair);return pair;
}
// A submerged lock is a chain of rigid spans. Bend in depth to fit
// the glass rather than shortening a strand as it rises. Absolute time
// keeps seek, export and preview identical even at different frame rates.
// Shared slow current. Phase delay varies with depth; t is always
// absolute playback time, even just after a seek.
export function podCurrent(t,depth=.5){
 return .71*Math.sin(.86*t-depth*2.1)+.29*Math.sin(1.71*t-depth*3.7+.38);
}
export function submergedLock(t){
 const path=[[550,0,0]];
 for(let i=0;i<45;i++){
  const [x,y,z]=path[i],u=clamp((i+.5-5)/40);
  const drag=smooth(0,.86,u),phase=1.26*t-3.4*u;
  const flow=podCurrent(t-u*.74,.24+u*.16);
  const pitch=drag*(-.31+.32*Math.sin(phase)+.16*Math.sin(1.89*t-6.2*u+.7)+.25*flow);
  const yaw=Math.acos(1-.61*u)+.065*drag*Math.sin(phase-.92);
  const span=15*Math.cos(pitch);
  path.push([x+span*Math.cos(yaw),y+15*Math.sin(pitch),z+span*Math.sin(yaw)]);
 }
 return path;
}
// Find the longest chord bounded by a quarter physical pixel. All
// original joints are solved first. Preserve root and tip even on seek.
export function hairSpans(lock,pixelsPerUnit){
 const spans=[];
 for(let i=0;i<lock.length-1;){
  const [x,y]=lock[i];
  let end=i+1;
  for(let j=i+2;j<=Math.min(i+6,lock.length-1);j++){
   let error=0;
   for(let k=i+1;k<j;k++){
    const f=(k-i)/(j-i);
    error=Math.max(error,Math.hypot(lock[k][0]-lerp(x,lock[j][0],f),lock[k][1]-lerp(y,lock[j][1],f)));
   }
   if(error*pixelsPerUnit>.25)break;
   end=j;
  }
  spans.push([i,end]);i=end;
 }
 return spans;
}
function sleepingPod(c,im,box,t,tier){
 const {body,layer}=dreamLayer(c,im);
 const scale=Math.min(box.w/1160,box.h/1480);
 c.save();c.translate(box.x+box.w*.485,box.y+box.h*.51);
 c.scale(scale,scale);c.translate(-504,-644);
 const lock=submergedLock(t);
 const m=tier===2?c.getTransform():null;
 const spans=m?hairSpans(lock,Math.max(Math.hypot(m.a,m.b),Math.hypot(m.c,m.d))):null;
 for(let i=0,j=0;i<lock.length-1;j++){
  const end=spans?spans[j][1]:i+1,span=15*(end-i);
  const [x,y]=lock[i],[nx,ny]=lock[end];
  c.save();c.transform((nx-x)/span,(ny-y)/span,0,1,x,y);
  c.drawImage(layer,550+15*i,0,span,402,0,0,span+.28,402);c.restore();
  i=end;
 }
 c.drawImage(body,0,0,body.width,body.height);c.restore();
}
export function podActor(c,images,box,t,tier=0){
 if(images['pod-dream.webp'])return sleepingPod(c,images['pod-dream.webp'],box,t,tier);
 const unit=Math.min(box.w/148,box.h/254),asset=n=>images['pod-'+n+'.webp'];
 c.save();c.translate(box.x+box.w*.51,box.y+box.h*.504+unit*4*Math.sin(t*1.14));c.scale(unit,unit);c.rotate(.048*Math.sin(t*.78));
 const neck=[18,-35],tilt=.13+.087*Math.sin(t*.87)+.28*podImpulse(t,6.7,2.3);
 c.save();c.translate(...neck);c.rotate(tilt);
 for(let j=0;j<3;j++){
  c.save();c.translate(-6,-13);c.rotate(-.92+j*1.06);
  const hair=asset('hair'),points=podHair(t,j),d=58/24;
  for(let i=0;i<24;i++){
   const [x,y]=points[i],[nx,ny]=points[i+1];
   c.save();c.transform((nx-x)/d,(ny-y)/d,0,1,x,y);
   c.drawImage(hair,i*hair.width/24,0,hair.width/24,hair.height,0,-21,d+.42,42);c.restore();
  }
  c.restore();
 }
 c.restore();
 // Bind each independent piece at both attachment points. Preserve depth
 // across the folded legs and wrap the nearer arm over the shins.
 const parts=[],unitSize=120;
 const segment=(name,from,to,width,anchor,span,depth)=>{
  const point=f=>from.map((v,i)=>(v+(to[i]-v)*(f-anchor)/span)/unitSize);
  parts.push(limbVolume(c,asset(name),point(0),point(.5),point(1),width/unitSize,false,.5,0,depth/unitSize));
 };
 const rigid=(name,x,y,width,height,angle,z)=>{
  const dx=height*.5*Math.sin(angle),dy=height*.5*Math.cos(angle);
  segment(name,[x+dx,y-dy,0],[x-dx,y+dy,0],width,0,1,z);
 };
 rigid('body',29,7,50,104,-.213,-17);
 rigid('face',18-12*Math.cos(tilt)+15*Math.sin(tilt),-35-12*Math.sin(tilt)-15*Math.cos(tilt),53,55,tilt-.58,7);
 for(const side of [1,-1]){
  const {hip,knee,toe,shoulder,elbow,wrist,fingers}=podPose(t,side);
  const legZ=-side*17,armZ=side>0?8:46;
  const unitPoint=p=>p.map(v=>v/unitSize);
  parts.push(limbVolume(c,podLeg(c,asset),unitPoint(hip),unitPoint(knee),unitPoint(toe),
   34/unitSize,false,89/193,8/unitSize,legZ/unitSize));
  parts.push(limbVolume(c,podStrip(c,asset),unitPoint(shoulder),unitPoint(elbow),unitPoint(fingers),
   26/unitSize,false,.444,8/unitSize,armZ/unitSize,{cut:.762,pivot:unitPoint(wrist),tip:unitPoint(fingers)}));
 }
 c.scale(unitSize,unitSize);
 const m=c.getTransform();
 drawVolumes(c,parts,Math.max(64,Math.min(tier===2&&!allowMeshGPU?116:420,Math.ceil(Math.hypot(m.a,m.b)))),'pod',null);
 c.restore();
}
// Subdivide a fixed channel in space. Time only advances the luminous front.
export function discharge(a,b,key,detail=6){
 const out=[a];
 function split(p,q,d,k){
  if(!d){out.push(q);return;}
  const w=.42+.16*seed(k+17),j=(seed(k+4)-.5)*(.27+.047*d);
  const dx=q[0]-p[0],dy=q[1]-p[1],m=[p[0]+dx*w-dy*j,p[1]+dy*w+dx*j];
  split(p,m,d-1,k*2+1);split(m,q,d-1,k*2+2);
 }
 split(a,b,detail,31*key+47);return out;
}
function speakerStrike(c,x,y,r,burst){
 const {age,id,power}=burst;
 const pulse=power*(1-smooth(.12,.36,age))*(.76+.24*Math.cos(age*59));
 const family=id%15;
 for(let j=0;j<6;j++){
  const k=family*127+j*19,angle=(j+.88*seed(k+7))*TAU/6+id*.681;
  const end=r*(1.26+.96*seed(k+2)),progress=smooth(0,.093+.028*seed(k+13),age);
  c.save();c.translate(x,y);c.rotate(angle);c.globalCompositeOperation='screen';
  const main=discharge([r*.89,0],[end,r*.49*(seed(k+4)-.5)],k);
  const trace=(a,f,scale)=>{
   if(f<=0)return;
   c.beginPath();c.moveTo(...a[0]);
   for(let n=1;n<=Math.min(a.length-1,Math.ceil(f*(a.length-1)));n++)c.lineTo(...a[n]);
   for(const [width,col,opacity] of [[.043,'#154cff',.25],[.014,'#349bfc',.67],[.0047,'#f4ffff',1]]){
    c.lineWidth=Math.max(.45,r*scale*width);c.globalAlpha=pulse*opacity;c.strokeStyle=col;c.stroke();
   }
  };
  glow(c,r,0,r*.43,'#288cff',pulse);trace(main,progress,1);
  for(let i=0;i<5;i++){
   const n=11+i*9,p=main[n],q=[p[0]+r*(.08+.32*seed(k+i)),p[1]+(i%2?-1:1)*r*(.09+.24*seed(k+i+5))];
   if(progress>n/64)trace(discharge(p,q,k+721+i,4),smooth(n/64,n/64+.24,progress),.55);
  }
  c.restore();
 }
}
export function plumePose(t,k,j){
 // No pre-aged clouds behind the first wisp. Stagger births from zero.
 const idx=k*10+j,clock=Math.max(0,t*(.139+.056*seed(idx+41))-j*.039-k*.026);
 return {cycle:Math.floor(clock),age:frac(clock),strength:.87+.13*seed(idx+16)};
}
