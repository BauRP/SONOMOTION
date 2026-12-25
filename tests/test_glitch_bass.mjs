import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {captureFrame} from './raster_snapshot.mjs';
import {emptySignal,signalAt,render,glitchParticlePoint,glitchBassEnvelopeAt,glitchBassEnvelope,glitchBassRowMotion,glitchBassDisplacement,GLITCH_BASS_HISTORY_FRAMES} from '../web/engine.js';
const {Canvas}=createRequire(import.meta.url)('skia-canvas');
const N=1200,stride=71,frames=new Float32Array(N*stride),wave=new Float32Array(N*64);
const data={n:N,stride,frames,wave};
const impulse=(f,k,v)=>{frames[f*stride+k]=v;};
// Measured feature fixtures (no audio): isolated kicks, sub-bass and high-only.
for(const kick of [40,599,820])for(let i=0;i<6;i++){
 impulse(kick+i,65,1-i*.09);impulse(kick+i,64,.9-i*.08);impulse(kick+i,70,.8**i);
}
for(let i=0;i<6;i++){impulse(150+i,64,.9);impulse(150+i,70,.9);}
for(let i=0;i<20;i++){impulse(200+i,67,1);impulse(200+i,69,1);impulse(200+i,70,1);}
const at=f=>glitchBassEnvelopeAt(data,f/60);
assert.deepEqual(at(39),{fast:0,trail:0});
assert(at(40).fast>0&&at(40).fast<at(42).fast);
assert(at(42).fast>.65&&at(42).trail===0);
assert(at(48).trail>at(48).fast);
assert.deepEqual(at(56),{fast:0,trail:0});
assert(at(153).fast>.5,'Sub-bass alone must move points');
for(let f=200;f<240;f++)assert.deepEqual(at(f),{fast:0,trail:0},'High/beat alone cannot fake bass motion');
assert.deepEqual(glitchBassEnvelopeAt(data,42/60,null,{bass:0,sub:0}),{fast:0,trail:0});
assert.deepEqual(glitchBassEnvelope(emptySignal()),{fast:0,trail:0});
const q=emptySignal();q.bass=1;assert(glitchBassEnvelope(q).fast>.75);
// Disk blocks and memory have identical envelopes even just after a seam.
const block=(start,n)=>({n,stride,frameOffset:start,frames:frames.subarray(start*stride,(start+n)*stride)});
const first=block(0,600),second=block(600,600);
for(let f=600;f<600+GLITCH_BASS_HISTORY_FRAMES+2;f++)assert.deepEqual(glitchBassEnvelopeAt(second,(f-600)/60,first),at(f));
const formats=[[640,360],[360,640],[480,480],[480,600]];
let tests=0,peak=0,returnTravel=0,stepMax=0;
for(const [w,h] of formats)for(const side of [-1,1])for(const layer of [0,1]){
 const rows=layer===0?45:27,cols=layer===0?127:99;
 for(let row=0;row<rows;row+=3)for(let col=0;col<cols;col+=3){
  let last=0;
  for(let f=37;f<=56;f++){
   const t=f/60,base=glitchParticlePoint(w,h,side,row,col,t,.5,layer);
   const m=glitchBassRowMotion(at(f),h,side,row,layer,t),point=glitchBassDisplacement(base,h,side,col,layer,m),shift=side*(point.y-base.y);
   assert.equal(point.x,base.x);assert.equal(point.size,base.size);assert.equal(point.alpha,base.alpha);
   assert(Number.isFinite(point.y)&&side*(point.y-h*.5)>=.101*h-1e-7,'No intrusion into central channel');
   assert(Math.abs(shift)<=.083*h+1e-7,'Bounded movement');
   if(f===37||f===56)assert.equal(point.y,base.y);
   if(f===42){assert(shift>0);peak=Math.max(peak,shift/h);}
   if(f>=48)returnTravel=Math.max(returnTravel,-shift/h);
   stepMax=Math.max(stepMax,Math.abs(shift-last)/h);last=shift;
   if(col+1<cols){
    const neighbour=glitchBassDisplacement(base,h,side,col+1,layer,m);
    assert(Math.abs(neighbour.y-point.y)<.005*h,'Neighbouring dots form a coherent sheet');
   }
   tests++;
  }
 }
}
assert(peak>.035&&returnTravel>.008,'Visible expansion and elastic rebound');
assert(stepMax<.031,'Bass motion must not teleport particles in a single 60 Hz frame');
console.log('Glitch bass: '+tests+' geometry samples; max expansion '+(100*peak).toFixed(2)+'%, recoil '+(100*returnTravel).toFixed(2)+'%, largest frame step '+(100*stepMax).toFixed(2)+'% of height PASS');
// Real raster: only the two fields move, with actual signal and identical
// central title/trace. Each field reacts for every supported shape.
for(const [w,h] of formats){
 const c=new Canvas(w,h),g=c.getContext('2d'),p={scene:'glitch'},m={title:'SONOMOTION',artist:'Artist',track:'Track'},t=43/60;
 const s=signalAt(data,t);s.glitchBassEnvelope=at(43);s.bands.fill(.65);s.energy=.7;
 const off={...s,glitchBassEnvelope:{fast:0,trail:0}};
 const snap=(signal,time=t,preview=false)=>{render(g,p,m,signal,time,w,h,{}, {preview});return captureFrame(g);};
 const unchanged=snap(off),changed=snap(s);
 let upper=0,lower=0,central=0,topLit=0,topTotal=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4,d=Math.max(...[0,1,2].map(k=>Math.abs(changed[i+k]-unchanged[i+k])));
  if(y<h*.38&&d>15)upper++;
  if(y>h*.64&&d>15)lower++;
  if(y>=h*.42&&y<h*.54&&d>2)central++;
  if(y<h*.30&&x>w*.55){topTotal++;if(Math.max(changed[i],changed[i+1],changed[i+2])>45)topLit++;}
 }
 assert(upper>w*h*.025&&lower>w*h*.025,'Both actual rendered particle sheets must visibly move');
 assert(central===0,'Central title unchanged by the added motion');
 assert(topLit/topTotal>.07,'Upper-right particle coverage preserved');
 snap(emptySignal(),12);assert(changed.equals(snap(s)),'Seek/order-independent export');
 const pre=snap(s,t,true);snap(off,t,true);assert(pre.equals(snap(s,t,true)),'Seek/order-independent preview');
 assert(!pre.equals(snap(off,t,true)),'Preview also uses the measured movement');
 console.log('Glitch bass raster '+w+'x'+h+': two-field motion, isolated center, deterministic seek PASS');
}
