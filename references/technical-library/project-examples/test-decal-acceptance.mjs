import assert from 'node:assert/strict';
import {markModes,surfaceDecal} from './decal-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++},near=(a,b)=>Math.abs(a-b)<2e-7;
for(const [w,h] of [[17,23],[23,17],[31,31]]) {
 const size=w*h,surface=Float32Array.from({length:size},(_,i)=>(i%7)/6),contact=new Uint8ClampedArray(size).fill(255),points=[[.2,.5],[.8,.5]],center=[.5,.5],thickness=.12,radius=.4;
 for(const mode of markModes)for(const time of [0,.15,1,8])for(const seed of [-9,0,37]){
  const input={surface,contact,points,center,thickness,radius,time,seed};
  const a=surfaceDecal(mode,w,h,input),b=surfaceDecal(mode,w,h,{...input,strength:.5}),mask=Uint8ClampedArray.from({length:size},(_,i)=>[0,64,128,255][i%4]),c=surfaceDecal(mode,w,h,{...input,contact:mask});
  for(let i=0;i<size;i++){
   const x=(i%w+.5)/w,y=(Math.floor(i/w)+.5)/h,r=Math.hypot(x-.5,y-.5),f=mask[i]/255;
   ok(Math.abs(b.alpha[i]-a.alpha[i]*.5)<=1&&near(b.heightDelta[i],a.heightDelta[i]*.5)&&near(b.roughnessDelta[i],a.roughnessDelta[i]*.5),'strength');
   ok(Math.abs(c.alpha[i]-a.alpha[i]*f)<=1&&near(c.heightDelta[i],a.heightDelta[i]*f)&&near(c.roughnessDelta[i],a.roughnessDelta[i]*f),'contact');
   if(mode==='scratch'||mode==='crack'){const v=Math.max(0,1-Math.hypot(x-Math.max(.2,Math.min(.8,x)),y-.5)/thickness);ok(Math.abs(a.alpha[i]-255*v)<=.501&&near(a.heightDelta[i],-v*(mode==='crack'?.05:.012))&&near(a.roughnessDelta[i],.7*v),'scratch');}
   if((mode==='fingerprint'||mode==='peel')&&r>=radius)ok(a.alpha[i]===0&&a.heightDelta[i]===0&&a.roughnessDelta[i]===0,'bounded');
   if(mode==='dust'){ok(a.heightDelta[i]>=0&&a.roughnessDelta[i]>=0,'dust buildup');if(surface[i]===1)ok(a.alpha[i]===0,'no dust on peak');}
   if(mode==='drip'&&(y<.5||time===0))ok(a.alpha[i]===0&&a.roughnessDelta[i]===0,'drip not reached');
   if(mode==='shoe')ok(a.alpha[i]===(Math.floor(y*40)%2===0?255:64),'tread');
   if(mode==='wet')ok(near(a.roughnessDelta[i],-.65*Math.exp(-time*.5))&&a.heightDelta[i]===0,'wet');
  }
  ok(a.alpha.buffer!==b.alpha.buffer&&a.heightDelta.buffer!==b.heightDelta.buffer&&a.roughnessDelta.buffer!==b.roughnessDelta.buffer,'independent');
 }
}
console.log('Decal acceptance: '+n+' assertions PASS');
