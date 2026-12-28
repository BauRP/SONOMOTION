// Original collection 62–81. Independently addressed illustrated sprite cells,
// pure absolute-time motion and shared deterministic preview/export rendering.
import {TILE_BOUNDS} from './expansion_tiles.js';
const PI=Math.PI,TAU=2*PI,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,f)=>a+(b-a)*f,frac=v=>v-Math.floor(v),seed=i=>frac(Math.sin(i*127.1+311.7)*43758.5453123),smooth=(a,b,v)=>{const f=clamp((v-a)/(b-a));return f*f*(3-2*f);},wind=(t,i=0)=>.65*Math.sin(t*.79+i*1.7)+.35*Math.sin(t*1.37+i*.81),safe=v=>Number.isFinite(v)?v:0;
export const EXPANSION_SCENES=Object.freeze([
 ['62-clay-lofi','clayLofi','retro','62 · Уютный лоу-фай','62 · Cozy lo-fi','62 · Жайлы лоу-фай',['bg','floor','atlas','fx','sticks','hill']],
 ['63-neon-wanderer','neonWanderer','neon','63 · Неоновый странник','63 · Neon wanderer','63 · Неон саяхатшысы',['bg','facade','floor','atlas','gate','coat','looks','tubes']],
 ['64-sakura-night','sakuraNight','japan','64 · Лунная сакура','64 · Moonlit sakura','64 · Айлы сакура',['bg','floor','atlas','fx','trunk','moon-rays']],
 ['65-amber-turntable','amberTurntable','retro','65 · Янтарный винил','65 · Amber vinyl','65 · Кәріптас винилі',['bg','atlas','record','fire']],
 ['66-blue-speaker','blueSpeaker','tech','66 · Синий бас','66 · Blue bass','66 · Көк бас',['bg','atlas','fx','vapour','shards','plasma','rays']],
 ['67-monochrome-rain','monochromeRain','retro','67 · Чёрно-белый дождь','67 · Monochrome rain','67 · Ақ-қара жаңбыр',['bg','facade','floor','atlas','walker','silver']],
 ['68-amber-owl','amberOwl','nature','68 · Янтарная сова','68 · Amber owl','68 · Кәріптас үкі',['bg','atlas','face','chest','embers','eyes']],
 ['69-pigment-tide','pigmentTide','characters','69 · Прилив красок','69 · Pigment tide','69 · Бояу толқыны',['bg','floor','atlas','torso','brush']],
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
 '62-clay-lofi':{atlas:4,fx:5,sticks:5},'63-neon-wanderer':{atlas:9,facade:2,looks:4,tubes:10},'64-sakura-night':{atlas:6,fx:5,'moon-rays':10},'65-amber-turntable':{atlas:3,fire:10},'66-blue-speaker':{atlas:8,fx:5,vapour:6,shards:9,rays:10},'67-monochrome-rain':{atlas:4,facade:2,silver:10},'68-amber-owl':{atlas:6,embers:10},'69-pigment-tide':{atlas:3,brush:10},'70-smoke-circle':{atlas:1,fx:30,jets:10},'71-palm-sunset':{atlas:5,beams:10},'72-neon-piano':{atlas:6,keys:20,pipes:10},'73-ink-dragon':{atlas:6,strokes:10},'74-desert-resonance':{atlas:10,lava:9},'75-cellular-wave':{atlas:4,prism:10},'76-mobius-loop':{atlas:1,fx:12,gold:10},'77-ballet-light':{atlas:2,fx:12,rig:12},'78-lightning-wave':{atlas:15},'79-retro-mountains':{atlas:1},'80-dashboard-pulse':{atlas:1},'81-vinyl-spectrum':{atlas:1}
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
function reflectedLight(c,x,y,length,width,t,ink,strength,surface,u){
 const wet=surface==='street',metal=surface==='polished',bands=metal?10:19;
 const step=length/bands;
 if(step<=0)return;
 c.save();c.fillStyle=ink;c.globalCompositeOperation='screen';
 for(let i=0;i<bands;i++){
  const d=i*step,f=i/bands,q=x/u,phase=d/u*108+q*4;
  const wave=wet?.57*Math.sin(phase*3.6-t*1.3)+.41*Math.sin(q*22+t*.78):metal?.09*Math.sin(phase):Math.sin(phase-t*2)+.47*Math.sin(phase*2.65+t*2.6-q*9);
  const dx=width*(.05+1.57*f)*wave;
  const spread=width*(.6+f*(wet?.45:metal?.25:1.79))*(1+.33*Math.sin(phase*2+wave));
  c.globalAlpha=clamp(strength*(1-f)**1.42*(wet?.23+.73*seed(i+Math.floor(q*35)): .64+.35*Math.cos(phase+wave)));
  c.fillRect(x+dx-spread*.5,y+d,spread,step*(wet?.77:metal?1.06:.88)+.15);
 }c.restore();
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
export function owlPose(t){
 const clock=t%14.6;
 const glance=lag=>movement(clock,.62+lag,1.46,.72,1.38)-movement(clock,5.13+lag,1.44,.75,1.38)+.54*movement(clock,10.2+lag,1.04,.53,1.3);
 const shake=movement(clock,8.54,.45,.61,.55)*Math.sin(7.1*(clock-8.54));
 const turn=.84*glance(.19)+.093*Math.sin(.88*t)+.112*shake;
 const nod=movement(clock,3.9,.61,.13,.62)+.72*movement(clock,12.7,.51,.12,.67);
 return {clock,gaze:glance(0),turn,nod,roll:.159*turn+.029*wind(t*.67,4)};
}
export function hoodTilt(t){
 const phase=t%12.4;
 return -.127*movement(phase,.28,1.32,1.04,1.55)+.149*movement(phase,5.04,1.67,.74,1.8)+.036*wind(t,3);
}
// Keep one transparent pose per output canvas. Reuse it for all water strips.
const paintLayers=new WeakMap();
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
export function pigmentArm(t,side,size=1){
 const phase=((t%12.4)+12.4)%12.4,start=side<0?.75:5.5;
 const sweep=movement(phase,start,1.62,.47,2.13);
 const follow=movement(phase,start+.22,1.54,.54,2.29);
 const a=paintLean(t),bodyH=size;
 const dx=side*size*.63*.43,dy=bodyH*.635;
 const sx=dx*Math.cos(a)+dy*Math.sin(a),sy=dx*Math.sin(a)-dy*Math.cos(a);
 const upper=a+side*(-.028-.19*sweep+.036*Math.sin(t*1.47+side)+.025*wind(t,side));
 const lower=upper+side*(.085-.19*follow+.049*Math.sin(t*1.46+side-.66));
 // The painted sleeve is diagonal in the atlas. Its elbow centre is at
 // 41% / 58% of the cell width, the cuff at 22% / 75%.
 const length=bodyH*.751,elbowX=side*size*.63*.40*.337;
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
 [-.71,.81,1.06,.45,.55,.26,-.17,.46,-.06,.18,2.64],
 [-1.15,.53,.65,.38,.69,.51,-.08,.33,.03,.12,2.08],
 [-2.21,.41,1.39,.26,1.23,.26,.04,.14,.18,-.11,2.45],
 [-2.68,.26,2.37,.38,1.47,.19,.09,.07,.09,-.21,2.82],
 [-1.79,.22,2.04,.14,1.15,.65,-.01,.21,.23,-.04,2.31],
 [-1.03,.69,1.13,.54,.64,.34,-.14,.39,.05,.16,2.48],
 [-1.49,.28,1.51,.23,.94,.12,-.06,.19,.11,.02,2.13]
];
const dancePeriod=balletSequence.reduce((sum,p)=>sum+p[10],0);
function channel(t,k){
 let q=((t%dancePeriod)+dancePeriod)%dancePeriod,i=0;
 while(i<9&&q>=balletSequence[i][10])q-=balletSequence[i++][10];
 const a=balletSequence[i],b=balletSequence[(i+1)%10],f=q/a[10];
 return a[k]+(b[k]-a[k])*f*f*(3-2*f);
}
export function balletPose(t){
 const lean=channel(t+.23,6),flex=channel(t+.15,7);
 const shin=lean+.46*flex,thigh=lean-.54*flex;
 const a=.235*.914,b=.262*.96;
 const hipX=a*Math.sin(thigh)+b*Math.sin(shin),hipY=-a*Math.cos(thigh)-b*Math.cos(shin);
 const torso=channel(t+.08,8)+.012*Math.sin(2.03*t);
 const lift=channel(t,4),reach=channel(t+.06,0),back=channel(t-.13,2);
 return {hipX,hipY,thigh,shin,torso,lift,shinLift:lift-channel(t-.14,5),reach,back,
  frontElbow:channel(t-.08,0)-channel(t-.17,1),backElbow:channel(t-.23,2)-channel(t-.31,3),
  head:channel(t+.31,9)+.023*Math.sin(1.48*t),
  cloth:channel(t-.38,4)-.54,extension:lift-.54};
}
export function balletArm(p,side){
 const a=side>0?p.reach:p.back,b=side>0?p.frontElbow:p.backElbow;
 const x=p.hipX+.207*Math.sin(p.torso)+side*.068*Math.cos(p.torso);
 const y=p.hipY-.207*Math.cos(p.torso)+.028+side*.068*Math.sin(p.torso)*.55;
 const ex=x-.147*.914*Math.sin(a),ey=y+.147*.914*Math.cos(a);
 return {a,b,x,y,ex,ey,tx:ex-.193*.914*Math.sin(b),ty:ey+.193*.914*Math.cos(b)};
}
export function createExpansionRenderers({styledCaption}={}){
 return Object.fromEntries(EXPANSION_SCENES.map(e=>[e.scene,(c,w,h,s,t,m,im)=>{
 const id=e.id,A=n=>image(im,id,n),D=(n,i,x,y,mw,mh,...args)=>cell(c,im,id,n,i,x,y,mw,mh,...args),u=Math.min(w,h),narrow=w<h*.90,L=spectrum(s),bass=clamp(safe(s.bass)),mid=clamp(safe(s.mid)),high=clamp(safe(s.high)),beat=clamp(safe(s.beat)),energy=clamp(safe(s.energy)),wd=Math.max(1,u*.0032);t=Math.max(0,t);
 const bg=A('bg');cover(c,bg,w,h,.5,.54);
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
  D('atlas',3,w*(.848+.044*cloud),h*(.145+.023*wind(t,3)),u*(.286+.014*cloud),u*(.14-.011*cloud),.035*cloud,1,.5,.5,false,true);
  c.save();c.textAlign='left';c.textBaseline='middle';c.font='900 '+Math.round(.091*u)+'px sans-serif';
  for(const [i,line] of ['LO-FI','BEATS'].entries()){
   const x=w*.257,y=h*.115+i*u*.097;
   c.fillStyle='#805f48aa';c.fillText(line,x-u*.004,y+u*.006);
   c.fillStyle='#ffe2c4';c.fillText(line,x,y);
  }c.restore();
  // Preserve the sculpted caps while only extending the body of each clay stick.
  const sticks=A('sticks'),step=w*.72/11,base=ground+u*.014;
  const contour=[.19,.36,.37,.45,.61,.86,.75,.6,.43,.29,.16];
  if(sticks)for(let i=0;i<11;i++){
   const x=w*.25+step*(i+.5),lo=Math.floor(i*64/11),hi=Math.floor((i+1)*64/11);
   let peak=0,sum=0;
   for(let k=lo;k<hi;k++){peak=Math.max(peak,L[k]);sum+=L[k]*L[k];}
   const level=.25*peak+.62*Math.sqrt(sum/(hi-lo))+.13*L[lo];
   const power=clamp((level-.045)*1.13);
   const height=h*(.092+contour[i]*(.19+.314*power)+.155*power),width=step*1.01;
   const [sx,sy,sw,sh]=TILE_BOUNDS[id].sticks[Math.min(4,Math.floor(i*.46))];
   const cap=Math.round(sw*.6),ch=Math.min(width*.6,height*.8);
   shadow(x,base,width*.83,width*.21,.66);
   c.drawImage(sticks,sx,sy+cap,sw,sh-cap,x-width/2,base-height+ch-.6,width,height-ch+.6);
   c.drawImage(sticks,sx,sy,sw,cap,x-width/2,base-height,width,ch);
  }
  shadow(w*.73,h*.81,w*.55,u*.048,.54);
  D('hill',0,w*.735,h*.817,w*.98,u*.246,0,1,.5,1,false,true);
  const px=w*(w<=h?.176:.147),py=h*.828,hx=w*.36,hy=h*.954,cx=w*.866,cy=h*.923;
  shadow(px,py,u*.172,u*.039,.84);
  D('atlas',0,px,py,Math.min(w*.303,u*.376),h*.63,.017*wind(t,5),1,.5,1);
  shadow(hx,hy-u*.019,u*.309,u*.063,.93);
  D('atlas',1,hx,hy,u*.55,u*.318,.008*wind(t,7)-.014*bass,1,.5,1);
  shadow(cx,cy,u*.164,u*.039,.91);
  const [,cupH]=D('atlas',2,cx,cy,u*.248,u*.225,0,1,.5,1);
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
  for(let i=0;i<4;i++){
   const right=i%2,x=w*(right?.914:.086),y=ground*(i<2?(right?.235:.56):(right?.73:.215));
   const phase=frac(t*(.19+i*.043)+i*.31),f=phase<.074?.16+.84*Math.sin(phase*133)**2:.9+.1*wind(t,i);
   D('atlas',4+i,x,y,u*.148,u*.212,0,f);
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
   const hue=Math.cos(a)<0?(beat>.72?'#82ffff':'#26bfff'):(high>.57?'#ff9def':'#fe28af');
   ring(c,cx,cy,dist,hue,r*(.005+.017*level),.21+.78*level,a,a+.078);
   if(i%3!==0)continue;
   const f=a+t*.137;
   glow(c,cx+dist*Math.cos(f),cy+dist*Math.sin(f),r*(.024+.072*level),Math.cos(f)<0?'#19ccff':'#ff40d1',.19+.57*level);
  }
  const base=cy+r*.123;
  for(let i=0;i<32;i++){
   const p=i/31,x=cx+(p-.5)*1.79*r;
   const level=.68*Math.max(L[2*i],L[2*i+1])+.16*(L[2*i]+L[2*i+1]);
   const ht=r*(.012+level*(.155+.57*Math.sin(PI*p)**2)*(.23+.87*seed(i+32)));
   const col=p<.5?'#00bfff':'#ff33d9';
   glow(c,x,base-ht*.32,r*.135,col,.34*level);
   D('tubes',Math.round(p*9),x,base,r*.053,ht,0,.56+.44*level,.5,1,false,true);
   tube(c,x,base,ht,r*.016,col,.67+.33*level);
  }
  c.restore();
  // Foreground masonry obscures the rim but leaves the moving signs free.
  for(const side of [-1,1]){
   const edge=cx+side*r*.963;
   c.save();c.beginPath();c.rect(side<0?0:edge,0,side<0?edge:w-edge,ground);c.clip();
   D('facade',side<0?0:1,side<0?w*.008:w*.992,ground,w*.29,ground,0,.69,side<0?.05:.95,1,false,true);
   c.restore();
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
  const lean=wind(t*.55,1),breath=wind(t*1.48,4);
  const width=Math.min(w*.69,u*(narrow?.64:.469)),height=(h-base)*.941;
  const weight=movement(t%17,2.6,1.5,2.8,2.4)-movement(t%17,10.5,2.2,1.2,1.7);
  c.save();c.translate(width*.049*weight,-u*.008*breath);
  const neck=h-height*.85;
  c.save();c.translate(cx,h);c.rotate(.026*lean+.024*weight);c.translate(-cx,-h);
  const clock=t%13.6;
  const yaw=movement(clock,.47,.85,1.31,.67)-movement(clock,4.11,.73,.75,.96);
  const up=movement(clock,8.34,.93,.88,1.12);
  // The collar follows the gaze after the neck has begun the turn.
  const follow=movement(clock,.67,.93,.99,.86)-movement(clock,4.29,.81,.48,1.08);
  D('coat',0,cx,h+height*.04,width,height,.028*follow,1,.5,1,false,true);
  const turn=smooth(.35,.92,Math.abs(yaw))*(1-up);
  const hx=cx+width*(.025*yaw+.024*follow),hy=neck+width*(.015*breath-.025*up);
  // Turn the neck continuously while changing the view. Attenuate
  // the outgoing silhouette so there is no fully opaque second ear.
  const head=(idx,a)=>D('looks',idx,hx,hy,width*(.406-.024*Math.abs(yaw)),width*(.433-.019*up),.094*yaw-.06*up,a,.5,.89,false,true);
  if(turn<1&&up<1)head(0,1-Math.max(turn,up)**3);
  if(turn>0)head(yaw<0?1:2,turn);
  if(up>0)head(3,up);
  for(const side of [-1,1])glow(c,cx+side*width*.345,h-height*.624,width*.22,side<0?'#1465ee':'#d40fa4',.38+.21*mid);
  glow(c,cx,h-height*.644,width*.24,'#ff00c4',.19+.22*beat);
  c.restore();c.restore();break;}
 case 'sakuraNight':{
  const horizon=h*.712,waterPlate=A('floor');
  if(bg){
   const [iw,ih]=dim(bg),srcW=Math.min(iw,ih*w/horizon),srcH=srcW*horizon/w;
   c.drawImage(bg,(iw-srcW)*.862,(ih-srcH)*.19,srcW,srcH,0,0,w,horizon+1);
  }
  // The lake plate begins below the baked shoreline; use its water only.
  const displacement=f=>u*(.002+.011*f)*(Math.sin(2*t+f*29)+.38*Math.sin(55*f-1.63*t));
  if(waterPlate){
   const [iw,ih]=dim(waterPlate);
   for(let j=0;j<36;j++){
    const f=j/36,dy=(h-horizon)/36,dx=displacement(f);
    c.drawImage(waterPlate,0,ih*(.337+.66*f),iw,ih*.66/36,dx-u*.022,horizon+j*dy,w+u*.044,dy+.8);
   }
  }
  glow(c,w*.56,horizon,u*.52,'#ff59ce',.17+mid*.18);
  const light=A('moon-rays'),start=w*(narrow?.292:.19),gap=(w*.959-start)/47;
  if(light)for(let i=0;i<48;i++){
   const x=start+gap*i,b0=Math.floor(i*64/48),b1=Math.floor((i+1)*64/48);
   const lv=Math.max(...L.slice(b0,b1)),gain=.25+.75*Math.sin(PI*i/48);
   const height=u*(.013+lv*gain*(.103+.186*seed(i+21)**2));
   const bw=gap*(.65+.46*lv);
   D('moon-rays',i%10,x,horizon,bw,height,0,.8+.2*lv,.5,1,false,true);
   D('moon-rays',i%10,x,horizon,bw*.47,height*.96,0,.95*lv,.5,1,false,true);
   glow(c,x,horizon-u*.024,gap*2.4,'#ff8add',.11+.33*lv);
   tube(c,x,horizon,height,gap*.276,'#ff6cbb',.56+.44*lv);
   // The core and pink fringe refract together with the plate below.
   const reach=Math.min(h-horizon,.87*height);
   c.save();c.globalCompositeOperation='screen';
   for(let k=0;k<16;k++){
    const f=k/16,d=f*reach,px=x+displacement(d/(h-horizon))-displacement(0);
    const spread=gap*(.58+f*.86)*(.91+.27*Math.sin(d/u*175+i*.21+t));
    const opacity=(1-f)**1.37*(.27+.68*lv);
    c.fillStyle='#ff4fbc';c.globalAlpha=opacity*.79;
    c.fillRect(px-spread*.5,horizon+d,spread,reach*.064);
    c.fillStyle='#fff5fd';c.globalAlpha=opacity;
    c.fillRect(px-spread*.19,horizon+d,spread*.38,reach*.042);
   }
   c.restore();





  }
  ripples(c,w,h,t,.712,'#ffade1',.47);
  const tw=w*(narrow?.788:.7),th=h*.825,tx=-tw*.042,ty=h*.795;
  D('trunk',0,tx,ty,tw,th,0,1,0,1,false,true);
  const joints=[[.16,.32,-.48],[.36,.15,-.40],[.39,.32,.31],[.174,.326,.41],[.6,.21,-.10]];
  for(let j=0;j<5;j++){
   const [x,y,a]=joints[j],sway=wind(t*(.58+.12*j),j)*.091;
   c.save();c.translate(tx+tw*x,ty-th+y*th);c.rotate(a+sway);
   c.globalAlpha=.94;
   D('atlas',j+1,0,0,tw*.262,th*.18,0,1,j===2||j===4?.91:.09,j===1?.09:j===4?.93:.53,false);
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
  const pw=Math.min(h*1.68,w*1.24),ph=Math.min(h*1.18,pw*.88);
  const x=w*.5,y=h*(narrow?.49:.415),rx=pw*.472,ry=ph*.258;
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
   const f=i/63,a=lerp(arcStart,PI*.352,f),lv=L[i],gain=Math.sin(PI*f)**.7;
   const px=x+rx*.973*Math.cos(a),py=y+ry*.97*Math.sin(a);
   const ht=u*(.008+lv*(.026+gain*(.069+.157*seed(i+12))));
   const bw=rx*(.012+.028*Math.sin(a));
   D('fire',i%10,px,py,bw,ht,0,.83+.17*lv,.5,.955,false,true);
   glow(c,px,py,u*(.014+.072*lv),'#ff3503',.22+.37*lv);
   D('fire',i%10,px,py,bw*.62,ht*.96,0,.94*lv,.5,.955,false,true);
   c.save();c.globalCompositeOperation='screen';
   const glint=c.createLinearGradient(px,py,px,py+ht*.23);
   glint.addColorStop(0,'#ffba57aa');glint.addColorStop(1,'#fa5a1200');
   c.fillStyle=glint;c.globalAlpha=.28+.61*lv;c.fillRect(px-bw*.24,py,bw*.48,ht*.23);
   c.restore();
   ellipse(c,px,py,bw*.21,u*.004,'#fff8cc',.52+.46*lv);
   const phase=frac(t*(.57+.29*seed(i))+seed(i+2));
   ellipse(c,px+u*.012*phase,py-ht-u*.075*phase,u*.0025,u*.003,'#ffd090',lv*(1-phase));
  }
  D('atlas',2,x+Math.min(rx*.892,w*.445),y-ry*.953,Math.min(rx*.485,w*.239),ry*1.42,.04+.009*wind(t,4),1,.87,.12,false,true);
  break;}
 case 'blueSpeaker':{
  const x=w*.5,y=h*.49,r=Math.min(w*.296,u*.39),drive=Math.max(bass,beat*.92);
  c.save();c.fillStyle='#080709bb';c.fillRect(0,0,w,h);
  glow(c,x,y,r*1.69,'#037dff',.42+.52*drive);
  for(let i=0;i<13;i++){
   const a=i*TAU/13+.073*wind(t,i);
   glow(c,x+r*Math.cos(a),y+r*Math.sin(a),r*(.16+.31*seed(i+65)),'#159aff',.25+.53*drive);
  }
  // Two opposing streams of dust. Clouds have separate drift and expansion speeds.
  for(let j=0;j<18;j++){
   const f=frac(t*(.056+.071*seed(j+32))+seed(j+26));
   const a=-.71+PI*(j%2)+.41*wind(t*.45,j)+.34*(seed(j+3)-.5);
   const dist=r*(.72+1.54*f),size=r*(.49+.85*f);
   const alpha=smooth(0,.23,f)*(1-smooth(.58,1,f));
   const px=x+dist*Math.cos(a),py=y+dist*Math.sin(a);
   D('vapour',j%6,px,py,size,size,a+.34*wind(t,j),alpha*.32);
   if(j%3===0)D('fx',j%5,px,py,size*.88,size*.87,a-.7*f,.13*alpha);
  }
  for(let j=0;j<32;j++){
   const f=frac(seed(j+19)+t*(.058+.042*seed(j+9)));
   const a=(j%2)*PI-.72+1.45*(seed(j+38)-.5)+.24*wind(t*.34,j);
   const d=r*(.86+1.38*f),size=r*(.11+.439*seed(j+87)**3)*(.8+.76*f);
   D('shards',j%9,x+Math.cos(a)*d,y+Math.sin(a)*d,size,size,t*(.25+.51*seed(j))+j,smooth(0,.12,f)*(1-smooth(.77,1,f)));
  }
  const halo=r*(2.54+.096*drive);
  D('plasma',0,x,y,halo,halo,.13*wind(t,8),.35+.37*drive);
  // Every arc grows out from behind the rim and expires before its next seed.
  for(let j=0;j<8;j++){
   const clock=t*(.59+.29*seed(j+4))+seed(j+9),cycle=Math.floor(clock),life=frac(clock);
   const key=cycle*181+j*49,theta=TAU*(j+.83*seed(key))/8;
   const extent=r*(.54+.99*seed(key+4)),grow=smooth(0,.34,life);
   const local=L[Math.floor(seed(key+81)*63)];
   c.save();c.translate(x,y);c.rotate(theta);c.beginPath();c.moveTo(.88*r,0);
   // Reveal a fixed channel progressively, keeping earlier junctions in
   // place. Branches vary per discharge and start only behind the front.
   const bend=(seed(key+51)-.5)*.76;
   const node=k=>{
    const f=k/22;
    return [.88*r+extent*f,r*(bend*f+.086*Math.sin(f*9+theta)*f+(seed(key+k)-.5)*.157*Math.sqrt(f))];
   };
   for(let k=1;k<=22;k++){
    const [px,py]=node(k),left=grow*22-k+1;
    if(left<=0)break;
    if(left<1){
     const [ax,ay]=node(k-1);
     c.lineTo(lerp(ax,px,left),lerp(ay,py,left));break;
    }
    c.lineTo(px,py);
    if(k<3||seed(key+93+k)>.24)continue;
    const sign=seed(key+133+k)<.5?-1:1;
    const size=r*(.105+.27*seed(key+173+k)),steps=Math.min(6,Math.floor(left*1.36));
    for(let n=1;n<=steps;n++){
     const f=n/6;
     c.lineTo(px+size*f,py+size*(sign*f*(.46+.63*seed(key+k+53))+.18*(seed(key+k*7+n)-.5)));
    }
    c.moveTo(px,py);
   }
   for(const [color,thick,a] of [['#1876ff',.034,.32],['#36bdff',.013,.8],['#efffff',.005,1]]){
    c.globalAlpha=a*Math.sin(PI*life)*(.33+.37*drive+.3*local);c.strokeStyle=color;c.lineWidth=r*thick;c.stroke();
   }c.restore();
  }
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
   const bw=step*1.49;
   D('rays',j%10,px,y+r*.08,bw,length,0,.91,.5,.974,false,true);
   D('rays',j%10,px,y+r*.08,bw*.78,length*.96,0,.95*lv,.5,.974,false,true);
   glow(c,px,y+r*.078,step*1.9,'#80bdff',.10+.23*lv);
   tube(c,px,y+r*.08,length,step*.37,'#68c4ff',.67+.33*lv);
   ellipse(c,px,y+r*.08-length,step*.28,step*.28,'#e2faff',lv*.96);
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
  D('facade',0,0,vanishing,w*.29,h*.67,0,.44,0,1,false,true);
  D('facade',1,w,vanishing,w*.29,h*.67,0,.44,1,1,false,true);
  renderedFloor(c,A('floor'),w,h,t,.631,bass);
  c.save();c.fillStyle='#00000061';c.fillRect(0,0,w,h);
  glow(c,w*.535,vanishing,u*.53,'#fbf9f4',.55+.16*mid);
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
  // Perspective-compressed line of luminous rain with scattered pavement reflections.
  for(let i=0;i<45;i++){
   const f=i/44,lo=Math.floor(i*64/45),hi=Math.floor((i+1)*64/45);
   const lv=Math.max(...L.slice(lo,hi)),x=w*(.022+.592*f),y=h*(.744-.036*f);
   const ht=u*(.01+lv*(.252*seed(i+14)**1.4+.179)*(.26+.74*Math.sin(f*PI)));
   const bw=w*.016;
   D('silver',i%10,x,y,bw,ht,0,.96,.5,.94,false,true);
   D('silver',i%10,x,y,bw*.79,ht*.98,0,lv,.5,.94,false,true);
   D('silver',i%10,x,y,bw*.71,ht*.96,0,.95*lv,.5,.94,false,true);
   glow(c,x,y-u*.011,bw*2.47,'#ffffff',lv*.33);
   tube(c,x,y,ht,bw*.24,'#cde0ff',.62+.38*lv);
   reflectedLight(c,x,y,ht*1.18,bw*.69,t,'#e9f0ff',.86,'street',u);



  }
  const x=w*(narrow?.727:.708),height=Math.min(h*.43,u*.557),width=height*.371;
  const brace=movement(t%9.2,1.34,.91,1.66,1.21)-movement(t%9.2,5.8,.68,.92,.99);
  const lean=.015*wind(t,3)+.024*brace,tilt=.072*wind(t,5)+.021*wind(t*2,9)-.062*brace;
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
  const walker=A('walker'),offset=height*lean;
  if(walker){
   const [iw,ih]=dim(walker);
   const balance=movement(t%13,1,1.4,1.7,1.9)-movement(t%13,6.8,1.6,2.1,1.4);
   const shift=f=>offset*(1-smooth(.375,.84,f))
     +height*.014*balance*(smooth(.38,.58,f)-smooth(.58,.85,f))
     +height*.016*wind(t*.82,4)*(1-smooth(.10,.24,f));
   const drawWalker=reflection=>{
    c.save();c.translate(x,ground);
    if(reflection)c.scale(1,-.71);
    for(let j=0;j<12;j++){
     const f=j/12,dx=shift(f),dy=height/12;
     if(reflection&&dy*(11-j)*.71>h-ground)continue;
     c.save();c.transform(1,0,(shift(f+1/12)-dx)/dy,1,dx-width*.5,height*(f-1));
     c.globalAlpha=reflection?.56*(.74+.24*Math.sin(j*4+t*2)):1;
     c.drawImage(walker,0,ih*f,iw,ih/12,0,0,width,dy+.24);c.restore();
    }
    c.restore();
   };
   drawWalker(true);drawWalker(false);
  }
  c.save();c.translate(x+width*.301+offset,ground-height*.628);c.rotate(tilt);
  c.strokeStyle='#12131a';c.lineWidth=u*.004;c.beginPath();c.moveTo(0,0);
  c.lineTo(width*.093,-height*.356);c.stroke();
  D('atlas',1,width*.093,-height*.356,canopyW,canopyH,0,1,.65,.695,false,true);
  c.restore();rain(230,316);c.restore();break;}
 case 'amberOwl':{
  c.save();c.fillStyle='#02050bb9';c.fillRect(0,0,w,h);
  const {clock,gaze,turn,nod,roll}=owlPose(t);
  const breath=wind(t*1.25,2),W=Math.min(w*.79,u*.86),H=W*.839;
  const x=w*.5+W*turn*.009,y=h*(narrow?.484:.492)+W*(.009*breath+.022*nod);
  const lightY=narrow?y+H*.513:h*.869;
  glow(c,w*.48,y-H*.45,W*.77,'#6195a3',.37);
  D('chest',0,w*.5,y+H*.178,W*1.24,H*1.43,breath*.012,1,.5,.08,false,true);
  c.save();c.translate(x,y);c.translate(0,H*.27);
  c.rotate(roll);c.translate(0,-H*.27);
  for(const side of [-1,1]){
   const flick=movement(clock,side<0?2.6:6.37,.24,.04,.37)+movement(clock,9.4+side*.18,.23,.04,.37);
   D('atlas',side<0?4:5,side*W*.268,-H*.215,W*.372,H*.427,
    side*(-.087+.39*flick+.18*nod)+wind(t,side)*.058,1,side<0?.807:.193,.84,false,true);
  }
  D('face',0,0,0,W,H,0,1,.5,.5,false,true);
  // Lid edge traverses each iris instead of crossfading between two pairs of eyes.
  const close=movement(clock,1.54,.124,.104,.186)+movement(clock,8.19,.113,.077,.168)+movement(clock,13.18,.144,.19,.2)+movement(clock,4.89,.088,.029,.134)
    +movement(clock,5.24,.093,.013,.137)+movement(clock,11.93,.131,.12,.202);
  const atlas=A('atlas');
  for(const side of [-1,1]){
   const ex=W*side*.183,ey=-H*.121,rx=W*.082,ry=H*.089;
   const eyes=A('eyes');
   if(eyes){
    c.save();c.beginPath();c.ellipse(ex,ey,rx*.95,ry*.94,0,0,TAU);c.clip();
    c.drawImage(eyes,-W*.295+gaze*W*.012,-H*.234+breath*H*.003,W*.59,H*.222);c.restore();
   }
   glow(c,ex,ey,rx*1.46,'#ff7500',(.14+.04*breath)*(1-close));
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
  const step=w*.908/51;
  for(let i=0;i<51;i++){
   const f=i/50,px=w*.046+step*(i+.5);
   const lv=Math.max(...L.slice(Math.floor(i*64/51),Math.floor((i+1)*64/51)));
   const gain=.035+.965*Math.sin(PI*f)**3.1,ht=u*(.008+lv*gain*(.089+.206*seed(i+4)));
   D('embers',i%10,px,lightY,step*1.43,ht,0,1,.5,.935,false,true);
   tube(c,px,lightY,ht,step*.24,'#ff9c53',.6+.4*lv);
   D('embers',i%10,px,lightY,step*.91,ht*.94,0,.92*lv,.5,.935,false,true);
   glow(c,px,lightY,step*2.05,'#ff6c13',(.05+.66*lv)*gain);
   ellipse(c,px,lightY,step*.32,u*.0043,'#ffd695',.4+.58*lv);
   const f0=frac(seed(i+65)+t*(.28+.31*seed(i+47)));
   ellipse(c,px+u*.023*Math.sin(i+f0*5),lightY-ht*.76-u*.13*f0,u*.0023,u*.003,'#ffac50',(1-f0)*lv);
  }
  c.restore();break;}
 case 'pigmentTide':{
  const waist=h*(narrow?.751:.829),size=Math.min(h*.748,w*.985),bodyW=size*.63;
  const x=w*(narrow?.462:.405),sway=paintLean(t),bodyH=size;
  const colors=['#ff2287','#16dfff','#ffb619','#ffe260'];
  c.save();c.fillStyle='#0c03113b';c.fillRect(0,0,w,h);
  glow(c,x,waist-size*.56,size*.815,'#070614',.96);
  glow(c,x-bodyW*.46,waist-size*.61,size*.316,'#36eaff',.55);
  glow(c,x+bodyW*.53,waist-size*.55,size*.358,'#ffb628',.61);
  const floor=A('floor');
  if(floor){
   const [iw,ih]=dim(floor);
   for(let i=0;i<25;i++){
    const f=i/25,dy=(h-waist)/25,dx=u*.016*wind(t*2+i*.22,0);
    c.drawImage(floor,0,f*ih,iw,ih/25,dx-u*.02,waist+f*(h-waist),w+u*.04,dy+.8);
   }
  }
  const armW=bodyW*.40,armH=bodyH*.751,atlas=A('atlas');
  const rig=side=>pigmentArm(t,side,size);
  const arms=[rig(-1),rig(1)];
  const layer=paintLayer(c,size);
  const drawPose=(c,x,y)=>{
   c.save();c.translate(x,y);
   if(atlas)for(const p of arms){
    const [a,b,sw,sh]=srcRect(id,'atlas',p.side<0?1:2,atlas);
    const left=-armW*(p.side<0?.75:.25);
    c.save();c.translate(p.sx,p.sy);c.rotate(p.upper);
    // Distribute elbow rotation across the fabric on either side of the crease.
    const angle=p.lower-p.upper;
    for(let j=0;j<15;j++){
     const f=j/15,theta=angle*smooth(.31,.63,f+.033);
     c.save();c.translate(p.elbowX,armH*.47);c.rotate(theta);
     c.drawImage(atlas,a,b+sh*f,sw,sh/15,left-p.elbowX,armH*(f-.482),armW,armH*.071);
     c.restore();
    }
    c.restore();
   }
   c.rotate(sway);
   const torso=A('torso');
   if(torso){
    const [iw,ih]=dim(torso),tilt=hoodTilt(t);
    // Rotate the hood as a unit. Blend its angle into the collar only.
    for(let j=0;j<=9;j++){
     const start=j===0?0:.263+.015*(j-1),end=j===9?1:.263+.015*j;
     c.save();c.translate(0,-bodyH*.68);c.rotate(tilt*(1-smooth(0,9,j)));
     c.drawImage(torso,0,start*ih,iw,(end-start)*ih,-bodyW*.5,(start-.32)*bodyH,
      bodyW,bodyH*(end-start)+(j===9?0:bodyH*.006+1));
     c.restore();
    }
   }
   c.restore();
  };
  // Render directly at output resolution. Only the submerged copy is rasterized.
  c.save();c.beginPath();c.rect(0,0,w,waist);c.clip();drawPose(c,x,waist);c.restore();
  drawPose(layer.getContext('2d'),layer.width/2,layer.height);
  // Reflect the same pose at the surface. Refraction grows with depth.
  const depth=Math.min(h-waist,size*.36);
  for(let i=0;i<16;i++){
   const f=i/16,dy=f*depth,drift=f*u*(.023*Math.sin(27*f-2.6*t)+.009*Math.sin(52*f+t*1.8));
   c.save();c.beginPath();c.rect(0,waist+dy,w,depth/16+.3);c.clip();
   c.translate(drift,waist);c.scale(1,-.36);c.translate(0,-waist);
   c.globalAlpha=.68*(1-f)**1.35;c.drawImage(layer,x-layer.width/2,waist-layer.height);c.restore();
  }
  for(const side of [-1,1]){
   const contact=time=>x+pigmentArm(time,side,size).contact;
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
    const speed=Math.abs(contact(then)-contact(then-.06))/bodyH*140;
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
  const base=waist-.164*size;
  for(let i=0;i<41;i++){
   const f=i/40,px=w*(.089+f*.825),lv=Math.max(...L.slice(Math.floor(i*64/41),Math.floor((i+1)*64/41)));
   const height=u*(.009+lv*(.057+.268*seed(i+41)**2)*(.23+.77*Math.sin(PI*f)));
   const bw=w*.0234;
   glow(c,px,base,bw*2.23,colors[i%4],.095+.27*lv);
   D('brush',i%10,px,base,bw*.85,height,0,.45,.5,1,false,true);
   tube(c,px,base,height,bw*.279,'#fff9e8',.6+.4*lv);


   const p=frac(seed(i+17)+t*(.37+.21*seed(i)));
   ellipse(c,px+u*.036*Math.sin(i+p*4),base-height-p*u*.15,u*.003,u*(.003+.006*seed(i+1)),colors[i%4],(1-p)*lv);
   reflectedLight(c,px,waist+(waist-base)*.36,height*.48,bw*.45,t,colors[i%4],.94,'lake',u);
   reflectedLight(c,px,waist+(waist-base)*.36,height*.38,bw*.21,t,'#fff7ed',.7,'lake',u);



  }
  c.restore();break;}
 case 'smokeCircle':{
  const x=w*.5,y=h*.472,r=Math.min(w*.43,u*.397),diam=2*r;
  c.save();c.fillStyle='#101015cc';c.fillRect(0,0,w,h);
  const power=[bass,mid,high];
  const tint=['#ff1707','#f4e8e4','#020205'];
  const cloud=(k,j,event)=>{
   const idx=k*10+j,lv=event?.strength??power[k],clock=t*(.246+.079*seed(idx+41))+j*.1+k*.031;
   const cycle=event?.cycle??Math.floor(clock),f=event?.age??frac(clock),key=idx+71*cycle;
   const axis=[.45,3.96,2.57][k],angle=axis+(seed(key+6)-.5)*[1.85,2.35,2.7][k];
   const alpha=smooth(0,.065,f)*(1-smooth(.72,1,f))*(.07+.93*Math.sqrt(lv));
   const dir=angle+.29*Math.sin(f*5+key)*f;
   const distance=r*(1-(1-f)**1.97)*(.89+.21*seed(key+8)+.19*lv);
   const px=x+distance*Math.cos(dir),py=y+distance*.86*Math.sin(dir)-r*.17*f*f;
   const size=r*(.027+(.91+.64*seed(idx+81))*f**.82);
   // Align the plume stem with the emitter, roll its head off the axis.
   const spin=dir+PI/2+.53*Math.sin(f*4+idx);
   if(k===2){
    // Backscatter on the far edge keeps dark smoke visible against the void.
    glow(c,px+size*.23*Math.cos(dir),py+size*.23*Math.sin(dir),size*.63,'#b9adbc',alpha*.16);
    glow(c,px,py,size*.51,'#020106',alpha*.98);
   }
   D('fx',idx,px,py,size,size*1.2,spin,k===2?Math.min(1,alpha*1.53):alpha,.5,.53,false,true);
   const curl=spin+f*4,offset=size*(.16+.14*f);
   D('fx',k*10+(j+3)%10,px+offset*Math.cos(curl),py+offset*Math.sin(curl),size*.76,size*.72,-spin,alpha*.76);
   // Counter-rotating eddies peel off each plume at different ages.
   for(const side of [-1,1]){
    const phase=seed(key+side*101),age=smooth(.1+.26*phase,.96,f);
    const twist=dir+side*(.87+age*(2.45+phase));
    const radius=size*(.13+.26*age),span=size*(.13+.32*age);
    const ox=px+radius*Math.cos(twist),oy=py+radius*Math.sin(twist)-size*.13*age;
    D('fx',k*10+(j+(side<0?4:7))%10,ox,oy,span,span*(1.6-.49*age),
     twist+side*age*3.2,alpha*age*(k===2?1:.89),.5,.51,false,true);
   }
   if(!k)glow(c,px,py,size*.52,tint[k],alpha*.32);
   // Lag the stem behind the head. The tail detaches and curls into
   // the cloud as the plume ages, even after the music has stopped.
   for(let n=1;n<=3;n++){
    const part=n/4,lag=part*(1-smooth(.26,.99,f)*.76);
    const theta=dir-lag*(.32*Math.sin(key+f*6)+.19*Math.cos(f*7+n));
    const length=distance*(1-lag),scale=size*(1-.73*part);
    const tx=x+length*Math.cos(theta),ty=y+length*.86*Math.sin(theta)-r*.17*f*f*(1-lag);
    D('fx',k*10+(j+n)%10,tx,ty,scale*.87,scale*1.35,theta+PI/2+.25*Math.sin(n+idx+f*6),
      alpha*(.73-.31*part)*(1-smooth(.64,.98,f)),.5,.55,false,true);
   }
  };
  glow(c,x+r*.81,y+r*.38,r*.96,tint[0],.17+.51*bass);
  glow(c,x-r*.51,y-r*.63,r*.86,tint[1],.10+.19*mid);
  const layer=front=>{
   if(!Array.isArray(s.smokePlumes)){
    for(const k of [1,0,2])for(let j=front?8:0;j<(front?10:8);j++)cloud(k,j);
   }else for(const e of s.smokePlumes)if((e.j>=8)===front)cloud(e.k,e.j,e);
  };
  layer(false);
  // Keep the opening deep while allowing fresh wisps to cross the rim.
  glow(c,x,y,r*.81,'#020104',.61);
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
  layer(true);
  for(let i=0;i<68;i++){
   const f=frac(seed(i+81)+t*(.083+.106*seed(i+11))),a=i*2.4+.13*wind(t,i),d=r*(.57+f*.92);
   const size=u*(.001+.005*seed(i+71)**3);
   ellipse(c,x+d*Math.cos(a),y+d*Math.sin(a),size,size*.73,i%3?'#ff4835':'#f7f0e9',(1-f)*(.15+.72*energy));
  }
  const base=y+r*.994,step=w*.832/53;
  for(let i=0;i<53;i++){
   const f=i/52,px=x+step*(i-26),lv=Math.max(...L.slice(Math.floor(i*64/53),Math.floor((i+1)*64/53)));
   const gain=.087+.913*Math.sin(PI*f)**3.6;
   const ht=u*(.006+lv*gain*(.077+.153*seed(i+8)));
   glow(c,px,base,step*2.24,i<25?'#ffffff':'#ff2116',lv*gain*.51);
   D('jets',i%10,px,base,step*1.64,ht,0,1,.5,.915,false,true);
   D('jets',i%10,px,base,step*1.11,ht*.92,0,.95*lv,.5,.915,true,true);
   tube(c,px,base,ht,step*.21,i<25?'#fddddd':'#ff2e19',.66+.34*lv);
   ellipse(c,px,base,step*.31,u*.003,'#fff7f3',.21+.77*lv);
  }
  c.restore();break;}
 case 'palmSunset':{
  const horizon=h*.701,x=w*.5,R=Math.min(u*.39,w*.39),sunY=h*(narrow?.439:.446);
  const floor=A('floor'),city=A('city'),sun=A('sun');
  // Crop away the old horizon, leaving the upper sky for the new skyline.
  if(bg){
   const [iw,ih]=dim(bg);
   c.drawImage(bg,0,0,iw,ih*.49,0,0,w,horizon+2);
  }
  glow(c,x,sunY,R*1.68,'#ff085a',.45+.19*bass);
  if(sun)c.drawImage(sun,x-R,sunY-R,2*R,2*R);
  const skylineH=u*.32;
  if(city)c.drawImage(city,0,horizon-skylineH,w,skylineH);
  if(floor){
   const [iw,ih]=dim(floor);
   c.drawImage(floor,0,ih*.224,iw,ih*.776,0,horizon,w,h-horizon);
  }
  c.save();c.fillStyle='#13021be8';c.fillRect(0,horizon,w,h-horizon);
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
  const step=w*.81/47;
  for(let j=0;j<47;j++){
   const f=j/46,lv=Math.max(...L.slice(Math.floor(j*64/47),Math.floor((j+1)*64/47)));
   const px=x+(j-23)*step,gain=.176+.824*Math.sin(PI*f);
   const ht=u*(.012+lv*gain*(.086+.159*seed(j+8)));
   const bw=step*1.28;
   D('beams',j%10,px,horizon,bw,ht,0,1,.5,.96,false,true);
   glow(c,px,horizon,bw*2.6,'#ff1985',(.14+.64*lv)*gain);
   tube(c,px,horizon,ht,step*.276,'#ff58bc',.67+.33*lv);
   c.save();c.translate(px,horizon);c.transform(1,0,.16*(px-x)/(h-horizon),1,0,0);
   reflectedLight(c,0,0,ht*1.43,bw*.46,t+f*.57,'#ff3ebc',.96,'street',u);
   reflectedLight(c,0,0,ht*1.12,bw*.21,t+f*.57,'#ffe4ff',.81,'polished',u);
   c.restore();


  }
  for(const side of [-1,1]){
   const px=x+side*w*.473,py=h*.786;
   for(const back of [true,false]){
    const ax=px-side*w*(back?.13:0),ay=py-(back?.091:0)*h;
    const angle=wind(t*.72,side+(back?2:0))*.035;
    const ph=h*(back?.275:.742),pw=Math.min(w*(back?.16:.365),ph*.765);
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
  const n=20,dx=w*1.065/n,depth=u*.26,skew=narrow?.46:.85;
  const left=-w*.128,cy=h*(narrow?.58:.526),slope=(narrow?.205:.326)*h/w;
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
   const thick=u*(black?.021:.069);
   const g=c.createLinearGradient(0,0,0,thick);g.addColorStop(0,col);g.addColorStop(.13,black?'#06092e':'#475382');g.addColorStop(1,'#040317');
   c.fillStyle=g;c.fillRect(-width*.5,-1,width,thick+1);
   c.globalAlpha=.31+.59*v;c.fillStyle=col;c.fillRect(width*.454,0,width*.04,thick);c.restore();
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
   const played=Math.floor(Math.max(0,t-p/.248)*2.32);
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
  const sunSize=u*.214;
  D('seal',0,w-u*.153,top+H*.144,sunSize,sunSize,0,.96);
  // The neck and the head share the same pivot. The tip of the tail has its own lag.
  const neckX=left+W*.561,neckY=top+H*.274;
  D('neck',0,neckX,neckY,W*.461,H*.58,bend,1,.957,.238,false,true);
  D('tail',0,left+W*.551,baseline-H*.026,W*.449,H*.421,.066*wind(t*.56,1),1,.051,.196,false,true);
  const turn=.184*clock+.067*Math.sin(t*1.46);
  c.save();c.translate(neckX,neckY);c.rotate(turn);
  const hw=W*.347,hh=Math.min(hw*.95,H*.509);
  c.scale(.964+.036*wind(t,2),1);
  D('atlas',1,0,0,hw,hh,0,1,.329,.523,false,true);
  const ex=hw*(.684-.329),ey=hh*(.512-.523);
  glow(c,ex,ey,hh*.096,'#ef1e0b',.46+.49*pulse);
  c.save();c.translate(ex,ey);c.rotate(.51);
  ellipse(c,0,0,hw*(.021+.009*pulse),hh*.013,'#fff1d6',.82+.18*mid);
  c.restore();c.restore();
  // Three independent boughs held by their left ends.
  for(let i=0;i<3;i++){
   const y=top+H*[.48,.495,.367][i],a=[-.28,.78,-.448][i]+.056*wind(t*(.64+.12*i),i+4);
   D('atlas',i+3,-u*.026,y,W*[.257,.23,.276][i],H*.49,a,1,.07,.935);
  }
  const center=w*.502,step=w*.0207;
  for(let j=0;j<45;j++){
   const f=j/44,px=center+(j-22)*step;
   const lv=Math.max(...L.slice(Math.floor(j*64/45),Math.floor((j+1)*64/45)));
   const env=.051+.949*Math.exp(-Math.abs(j-22)*.193);
   const length=H*(.009+lv*(.018+env*(.164+.097*seed(j+80))));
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
  // Relative depths are fixed while each rock has a separate period and phase.
  const stones=[[.092,.485,.205],[.206,.277,.194],[.279,.403,.076],[.307,.536,.103],[.035,.562,.044],
   [.685,.543,.054],[.768,.464,.196],[.857,.57,.052],[.917,.459,.121],[.976,.566,.053]];
  for(let j=0;j<stones.length;j++){
   const [p,f,k]=stones[j],phase=t*(.631+.5*seed(j+51))+j*2.41;
   const px=p*w,py=ground-(.75-f)*Math.min(h,w)+u*(.015+.084*k)*Math.sin(phase);
   const size=Math.min(u*k,w*k*.73);
   const depth=smooth(.04,.19,k);
   glow(c,px+size*.35,py+size*.16,size*.74,'#ffb243',.24+.25*depth);
   D('atlas',j,px,py,size*.76,size*1.18,Math.sin(phase*.63)*.079,.55+.45*depth,.5,.5,false,true);
   ellipse(c,px,ground-u*(.074-.25*k),size*.65,size*.064,'#6c2e15',.13*depth);
   ellipse(c,px,ground-u*(.074-.25*k),size*.37,size*.039,'#471f12',.28);
  }
  ellipse(c,x,ground,u*.185,u*.024,'#421605',.38);
  eventRings(c,x,ground,Math.min(w*.396,u*.68),t,s,u,'#ff6009');
  glow(c,x,ground,rockH*.62,'#ff740d',.068+.19*(s.desertRings?.[0]?.strength||0));
  c.save();c.translate(x,cy);c.rotate(.031*wind(t*.74,2));
  const rw=rockH*.852;
  D('stone',0,0,0,rw,rockH,0,1,.5,.5,false,true);
  for(let j=0;j<24;j++){
   const v=Math.max(...L.slice(Math.floor(j*64/24),Math.floor((j+1)*64/24)));
   const stem=desertStem(j,v);
   const px=rw*(stem.x-.5),base=rockH*(stem.y-.5),height=rockH*stem.height;
   const width=rw*.033;
   glow(c,px,base,width*2.6,'#ff4700',.14+.58*v);
   D('lava',j%9,px,base,width,height,0,.55,.5,.67,false,true);
   D('lava',j%9,px,base,width*.63,height*.97,0,.86*v,.5,.67,false,true);
   tube(c,px,base+height*.28,height,width*.62,'#ff5305',.89);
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
   const half=Math.sqrt(depth)*radius*.84;
   contacts.push([a,reach,half]);
   c.save();c.translate(x,y);c.rotate(a);
   D('atlas',j%4,dist,0,sx*2,sy*2,0,.72,.5,.5,false,true);
   // Smooth liquid meniscus joins the facing surfaces at their instantaneous contact.
   for(const sign of [-1,1]){
    const color=sign>0?'#ffc27e':'#a3f6ff';
    c.beginPath();c.moveTo(reach-half*.76,sign*half*1.76);
    c.quadraticCurveTo(reach,sign*half*.48,dist-sx*.34,sign*sy*.94);
    c.strokeStyle=color;c.globalAlpha=.91;c.lineWidth=u*.0053;c.stroke();
    c.globalAlpha=.28;c.lineWidth=u*.017;c.stroke();c.globalAlpha=1;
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
  c.closePath();c.clip();
  c.fillStyle='#140923';c.fillRect(-rx,-ry,2*rx,2*ry);
  D('orb',0,0,0,rx*2.07,ry*2.08,.032*wind(t,7),1,.5,.5,false,true);
  for(let j=0;j<92;j++){
   const p=frac(seed(j)+t*(.046+.086*seed(j+17)));
   const tx=rx*(1.93*seed(j+45)-.965+.06*Math.sin(p*TAU+j));
   const size=u*(.0012+.006*seed(j+31)**3);
   ellipse(c,tx,ry*(1-2*p),size,size,j%3?'#ffba62':'#96e9ff',Math.sin(PI*p)*(.49+.46*high));
  }
  for(let j=0;j<31;j++){
   const f=j/30,tx=rx*(f-.5)*1.61;
   const lv=Math.max(...L.slice(Math.floor(j*64/31),Math.floor((j+1)*64/31)));
   const base=ry*(.257+.039*Math.cos(f*TAU)),height=ry*(.04+lv*(.25+.65*seed(j+6))*(.39+.61*Math.sin(PI*f)));
   const tint=f<.4?'#ff9926':f<.72?'#fe32a1':'#4bdcff',width=rx*.052;
   D('prism',Math.round(9*f),tx,base,width,height,0,1,.5,.962,false,true);
   glow(c,tx,base,rx*.19,tint,.22+.64*lv);
   const halo=rx*(.026+.072*lv);
   glow(c,tx,base-height,halo,tint,.47*lv);
   ellipse(c,tx,base-height,width*.29,width*.31,'#fff4fd',lv*.87);
   c.save();c.translate(tx,base);c.scale(1,-.37);
   D('prism',Math.round(9*f),0,0,width,height,.08*wind(t,j),.44,.5,.966,false,true);
   c.restore();
  }
  c.restore();c.restore();break;}
 case 'mobiusLoop':{
  const x=w*.5,y=h*.448,rw=Math.min(w*.954,h*1.58),rh=rw*.544;
  const tilt=wind(t,5)*.026,centerY=y+u*.009*wind(t,2),ground=centerY+rh*.456;
  renderedFloor(c,A('floor'),w,h,t,ground/h-.051,bass);
  c.save();c.fillStyle='#040407a6';c.fillRect(0,0,w,h);
  glow(c,x+rw*.28,ground,rh*.42,'#ff9206',.17+.28*bass);
  for(const k of [-1,1])reflectedLight(c,x+k*rw*.31,ground,rh*.43,rw*.072,t,'#ffaf48',.92,'polished',u);
  ellipse(c,x,ground,rw*.463,rh*.056,'#000000',.77);
  c.save();c.beginPath();c.rect(0,ground,w,h-ground);c.clip();c.translate(x,ground);c.scale(1,-.37);c.translate(0,centerY-ground);
  D('atlas',0,0,0,rw,rh,tilt,.71,.5,.5,false,true);c.restore();
  c.translate(x,centerY);c.rotate(tilt);
  D('atlas',0,0,0,rw,rh,0,1,.5,.5,false,true);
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
  const stems=[];
  for(let i=0;i<64;i++){
   const f=i/63,px=along(f),py=surface(f),lv=L[i],bw=rw*.0148;
   const depth=.73+.41*f;
   const near=.25*L[Math.max(0,i-1)]+.5*lv+.25*L[Math.min(63,i+1)];
   const ht=Math.min(centerY+py+px*Math.sin(tilt)-u*.036,rh*(.012+(.096+.18*seed(i+57))*depth*(.74*lv+.26*near)));
   const slope=(surface(f+.004)-surface(f-.004))/(.008*rw*.936);
   const angle=.17*Math.atan(slope)-.042;
   stems.push({px,py,ht,angle,lv,depth});
   c.save();c.translate(px,py);c.rotate(angle);c.fillStyle='#241100';c.globalAlpha=.29;c.fillRect(-bw*.61,-ht,bw*1.22,ht);c.restore();
   glow(c,px,py,bw*2.9,'#ff9008',.18+.49*lv);
   D('gold',i%10,px,py,bw*1.21*depth,ht,angle,1,.5,.985,false,true);
   c.save();c.translate(px,py);c.rotate(angle);
   tube(c,0,0,ht,bw*.36,'#ffad3f',.76+.24*lv);c.restore();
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
  const z=Math.min(h*.975,w*.98),x=w*.54,y=h*.517+z*.44;
  const pose=balletPose(t),hx=x+z*pose.hipX,hip=y+z*pose.hipY;
  const {torso,lift}=pose,sx=hx+z*.207*Math.sin(torso),sy=hip-z*.207*Math.cos(torso);
  // The toe is the fixed end of the supporting chain.
  const limb=(i,x,y,len,width,a)=>{
   D('rig',i,x,y,z*width,z*len,a,1,.5,.04,true,true);
   return [x-z*len*.914*Math.sin(a),y+z*len*.914*Math.cos(a)];
  };
  c.save();c.translate(x,y);c.scale(1,.075);glow(c,0,0,z*.19,'#000000ee');c.restore();
  // Toe contact stays in place while the skirt casts a moving soft shadow.
  ellipse(c,x,y,z*.04,z*.005,'#0b0707',.89);
  ellipse(c,hx-z*.06,y-z*.007,z*.21,z*.011,'#130f16',.23);
  const joint=limb(6,hx,hip,.235,.077,pose.thigh);
  D('rig',7,...joint,z*.058,z*.262,pose.shin,1,.5,.04,true,true);
  // Two silk trains, with a travelling wave that vanishes at the seam.
  const silk=A('atlas');
  if(silk)for(let j=0;j<2;j++){
   const [a,b,sw,sh]=srcRect(id,'atlas',j,silk),len=z*(j?.65:.82),N=32,step=len/N;
   c.save();c.translate(hx,hip);c.scale(j?1:-1,1);
   const arc=f=>{
    const lag=balletPose(t-f*.88);
    const sag=.202-(j?.105:.061)*lag.cloth;
    return z*(lag.hipY-pose.hipY+sag*Math.sin(f*2.48)+f*(.064*Math.sin(f*7-t*1.7+j*3)-.159*j)+.016*f*Math.sin(13*f-2.3*t+j));
   };
   for(let i=0;i<N;i++){
    const f=i/N,d=arc(f),slope=(arc((i+1)/N)-d)/step;
    c.save();c.transform(1,slope,0,1,f*len,d);
    c.drawImage(silk,a+sw*f,b,sw/N,sh,0,-z*.09,step+.5,z*.18);c.restore();
   }
   c.restore();
  }
  const knee=limb(8,hx,hip,.266,.084,lift);
  limb(9,...knee,.315,.057,pose.shinLift);
  for(const side of [-1,1]){
   const hand=balletArm(pose,side),i=side>0?2:4;
   limb(i,x+z*hand.x,y+z*hand.y,.147,.043,hand.a);
   limb(i+1,x+z*hand.ex,y+z*hand.ey,.193,.035,hand.b);
  }
  D('rig',1,hx,hip+z*.027,z*.19,z*.249,torso,1,.5,1,true,true);
  D('rig',0,sx,sy+.041*z,z*.119,z*.159,pose.head,1,.5,.96,true);
  const trailing=balletPose(t-.65),swing=pose.hipX-trailing.hipX;
  c.save();c.translate(hx,hip);c.rotate(.035+.171*pose.cloth+.43*swing);
  // A sheer underskirt catches up with the outer folds after each change of direction.
  D('skirt',0,-z*(.067+swing*.33),z*.098,z*.55,z*.31,.068*(trailing.lift-pose.lift),.34);
  softWarp(c,im,id,'skirt',0,-z*.067,z*.083,z*.537,z*.299,t,z*.026,2,1);
  c.restore();
  c.save();c.globalCompositeOperation='lighter';
  for(let i=0;i<48;i++){
   const f=frac(t*(.31+.13*seed(i+2))+seed(i+19)),side=i%2?1:-1;
   const px=hx+side*z*(.15+.62*f)*(.63+.45*seed(i+4)),py=hip+z*(.15+f*(.37-seed(i+7))-.22*Math.sin(f*PI));
   D('fx',i%12,px,py,z*.039,z*.032,side*f*2,Math.sin(PI*f)*(.36+.39*high));
  }
  // Glitter leaves the fingertips tangentially and settles under gravity.
  for(let j=0;j<26;j++){
   const f=frac(t*.94+j/26),age=f/.94;
   const past=balletPose(t-age),before=balletPose(t-age-.04);
   for(const side of [-1,1]){
    const hand=balletArm(past,side),prev=balletArm(before,side);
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
   const f=i/63,px=w*(.04+.92*f),len=z*(.003+v*(.032+.093*Math.sin(PI*f)**2)),r=Math.min(z*.005,w*.005);
   glow(c,px,base-len*.36,r*(3+4*v),'#ffeadfa0',.46+v*.5);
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
   const r=u*(.41+.31*seed(i+4)),light=Math.exp(-Math.abs(y-wave(x/w))/(amp*.88));
   const angle=wind(t,i)*.092,charge=light*(.59*strength(x/w)+.41*beat);
   D('atlas',i,x,y,r,r*.68,angle,.025+.024*pulse+.056*light+.26*charge);
   if(charge>.015){
    c.save();c.globalCompositeOperation='screen';
    D('atlas',i,x,y,r,r*.68,angle,.45*charge);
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
   c.beginPath();
   for(let i=0;i<=384;i++){
    const f=i/384,v=strength(f),jitter=(seed(i+k*96)-.5)*(.38+.62*Math.sin(i*1.3+t*17+k));
    const fork=k?amp*(.28+.15*k)*Math.sin(PI*f*2.4)*Math.sin(f*(18+k*2)+t*1.2+k):0;
    const y=wave(f)+fork+u*(.005+.012*v)*(jitter+Math.sin(f*113+t*4+k)*.45);
    c.lineTo(f*w,y);
   }
   if(!k){
    stroke(.033,'#2358ff',.068+.072*pulse);
    stroke(.015,'#317dff',.131);
    stroke(.005,'#579aff',.42);
    stroke(.0024,'#f5ffff',.95);
   }else stroke(.0014,'#84bfff',.48+.26*mid);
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
  const x=w*.5,edge=h*.714,r=Math.min(w*.318,h*.290),y=edge-r*1.25;
  c.fillStyle='#060813b3';c.fillRect(0,0,w,edge);
  glow(c,x,y,r*1.55,'#ff5749a6',.63+.32*bass);
  D('atlas',0,x,y,2*r,2*r);
  D('ridge',0,x,edge,w,r*.95,0,1,.5,1,false,true);
  const sea=A('floor'),depth=h-edge;
  const swell=q=>(.002+.016*q)*Math.sin(q*70.52-t*2.1+Math.sin(q*183.18+t));
  c.fillStyle='#0a0713';c.fillRect(0,edge,w,depth);
  if(sea){
   const [sw,sh]=dim(sea);c.save();c.globalAlpha=.72;
   for(let j=0;j<86;j++){
    const f=j/86,dy=depth/86,sway=swell(f);
    c.drawImage(sea,(.056+sway)*sw,(.635+.35*f)*sh,sw*.888,sh*.35/86,0,edge+depth*f,w,dy+.7);
   }
   c.restore();
  }
  const stride=w*.79/28;
  const ink=c.createLinearGradient(w*.1,0,w*.9,0);
  for(const [p,col] of [[0,'#803241'],[.3,'#ff816b'],[.5,'#ffb384'],[.75,'#ff7656'],[1,'#792737']])ink.addColorStop(p,col);
  c.save();c.globalCompositeOperation='lighter';
  for(let j=0;j<29;j++){
   const a=Math.floor(j*64/29),b=Math.floor((j+1)*64/29),f=j/28,px=x+stride*(j-14);
   let v=0;for(let k=a;k<b;k++)v=Math.max(v,L[k]);
   const bar=u*(.002+.119*v*(.09+.91*Math.sin(PI*f)**1.55)),bw=stride*.62;
   glow(c,px,edge-bar*.4,bar*.97,'#fa60496a',.38);
   c.fillStyle=ink;c.fillRect(px-bw*.5,edge-bar,bw,bar);
   c.fillStyle='#ffd09980';c.fillRect(px-bw*.5,edge-bar,bw,Math.min(1,bar));
   for(let j=0;j<10;j++){
    const q=j/10;c.globalAlpha=.44*(1-q)*v;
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
   const ang=PI*(.77+1.46*(side===1?.71+.018*wind(t*.35):.41+.22*bass));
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
   stroke(r-z*.039,r-z*.01,.018,ink,.27+.45*v);
   stroke(r,r+len,.036,ink,.055+.091*v);
   stroke(r,r+len,.017,ink,.96);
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
  // Twin seams follow the leather, with a highlight on the upper lip.
  c.save();c.translate(x-z*.044,top+wheel*.5);c.rotate(steer);
  for(let i=-32;i<=32;i++){
   const angle=i*.022-PI/2;
   for(const [radius,ink] of [[.469,'#030409'],[.471,'#748fa1']]){
    ring(c,0,0,wheel*radius,ink,z*.0038,.52,angle,angle+.012);
   }
  }
  c.restore();
  c.save();c.globalCompositeOperation='lighter';
  glow(c,x-z*.07,top,z*.32,'#007aba52',.38+.57*bass);
  c.restore();break;}
 case 'vinylSpectrum':{
  const x=w*(narrow?.77:.832),y=h*.631,rx=w*.743,ry=Math.min(rx*.431,h*.344),rot=t*TAU*5/9;
  const shade=c.createLinearGradient(0,0,w*.48,0);
  shade.addColorStop(0,'#02070bef');shade.addColorStop(.47,'#02070b84');shade.addColorStop(1,'#02070b2a');
  c.fillStyle=shade;c.fillRect(0,0,w,h);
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
  for(const a of [3.91+.056*wind(t,3),1.83+.033*wind(t,9)]){
   for(let i=-20;i<=20;i++){
    const angle=a+i*.023;
    c.beginPath();c.arc(0,0,rx*.995,angle,angle+.025);c.arc(0,0,rx*.346,angle+.025,angle,true);c.closePath();
    c.fillStyle='rgba(198,218,252,'+((.23+bass*.08)*Math.exp(-i*i/90))+')';c.fill();
   }
  }
  c.restore();
  // The spindle is fixed, the label and glints on its concentric
  // grooves turn in the same projected plane as the vinyl.
  c.save();c.translate(x,y);c.scale(1,ry/rx);
  ellipse(c,0,0,rx*.295,rx*.295,'#181615',.84);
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
  const pin=u*.021,g=c.createLinearGradient(x-pin,0,x+pin,0);
  g.addColorStop(0,'#06080d');g.addColorStop(.21,'#928980');g.addColorStop(.38,'#18171b');g.addColorStop(1,'#050407');
  c.fillStyle=g;c.fillRect(x-pin,y-pin*1.9,pin*2,pin*1.9);
  c.beginPath();c.ellipse(x,y-pin*1.9,pin,pin*.36,0,0,TAU);c.fill();c.strokeStyle='#ffd9a580';c.lineWidth=u*.0019;c.stroke();
  c.save();c.globalCompositeOperation='lighter';
  for(let i=0;i<26;i++){
   const f=i/25,a=PI*(1.061+.435*f),px=x+rx*Math.cos(a),py=y+ry*Math.sin(a);
   let amp=0;for(let j=Math.floor(i*64/26);j<Math.floor((i+1)*64/26);j++)amp=Math.max(amp,L[j]);
   const bw=w*(.0055+.007*f),len=u*(.002+amp**1.35*(.041+.166*Math.sin(PI*f)**1.45)*(.46+.71*seed(i+30)));
   glow(c,px,py-len*.55,bw*5,'#ffb9776b',.32+.44*amp);
   c.fillStyle='#fff1d9';c.fillRect(px-bw/2,py-len,bw,len);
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
