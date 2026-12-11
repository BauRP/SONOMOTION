import assert from 'node:assert/strict';
import {renderNature,modes} from './nature-raster.mjs';
let checks=0;const ok=(v,m)=>{assert(v,m);checks++};
for(const [w,h] of [[64,48],[48,64],[48,48],[48,60]]){
 const mask=Float32Array.from({length:w*h},(_,i)=>(i%w)/Math.max(1,w-1)),emitter=t=>[.5+.27*Math.cos(t*2),.5+.23*Math.sin(t*2)],input={time:1.1,seed:3,mask,depth:2,emitter};
 for(const [group,variants] of Object.entries(modes))for(const mode of variants){
  const a=renderNature(group,mode,w,h,input),b=renderNature(group,mode,w,h,input),c=renderNature(group,mode,w,h,{...input,time:1.43});
  ok(a.length===w*h*4,group+mode);ok(a!==b,mode);ok(a.every((v,i)=>v===b[i]),mode);ok(a.some((v,i)=>i%4===3&&v>0),group+mode+' visible');
  ok(a.every((v,i)=>i%4===3||a[i-i%4+3]!==0||v===0),'transparent RGB');
  if(['F07','F09','F12','F13','F19','F33'].includes(group)&&!(group==='F12'&&mode==='dome'))ok(a.some((v,i)=>v!==c[i]),'time '+group+mode);
 }
 const z=new Float32Array(w*h),o=z.map(()=>1);
 for(const [group,mode] of [['F14','forest'],['F28','spot'],['F28','fan']]){ok(!renderNature(group,mode,w,h,{...input,mask:z}).some(Boolean),'zero mask');ok(renderNature(group,mode,w,h,{...input,mask:o}).some(Boolean),'one mask');}
 ok(!renderNature('F14','gaps',w,h,{...input,mask:o}).some(Boolean),'opaque mask');ok(renderNature('F14','gaps',w,h,{...input,mask:z}).some(Boolean),'clear mask');
 const a=renderNature('F33','headlights',w,h,input),b=renderNature('F33','headlights',w,h,{...input,emitter:t=>[.2+.1*Math.sin(t),.2]});ok(a.some((v,i)=>v!==b[i]),'actual emitter');
}
for(const args of [['F14','forest',8,8,{}],['F33','comet',8,8,{}],['F07','bad',8,8,{}],['F07','candle',999,999,{}],['F07','candle',8,8,{time:NaN}]]){let threw=false;try{renderNature(...args)}catch{threw=true}ok(threw,'invalid input');}
console.log('Nature raster: '+checks+' assertions PASS');
