import assert from 'node:assert/strict';
import {renderMaterial,materialModes} from './material-raster.mjs';
let count=0;const ok=(v,m)=>{assert(v,m);count++},eq=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]),visible=a=>a.some((v,i)=>i%4===3&&v>0),reject=f=>{try{f();return false}catch{return true}};
for(const [w,h] of [[64,36],[36,64],[48,48],[40,50]]){
 const n=w*h,rgba=Uint8ClampedArray.from({length:4*n},(_,i)=>i%4===3?255:(i*13)%251),mask=Float32Array.from({length:n},(_,i)=>i%w>w*.25&&i%w<w*.75?1:0),edge=mask.map((v,i)=>v&&(!mask[i-1]||!mask[i+1])?1:0),zero=mask.map(()=>0),snap=rgba.slice(),ms=mask.slice(),es=edge.slice();
 for(const [group,modes] of Object.entries(materialModes))for(const mode of modes){
  const opts={time:2.3,seed:13,turn:.8,rgba,mask,edge,light:.9},fn=o=>renderMaterial(group,mode,w,h,o),a=fn(opts);fn({...opts,time:5.7,turn:.1});const b=fn(opts);
  ok(a instanceof Uint8ClampedArray&&a.length===4*n,mode+' shape');ok(a!==b&&eq(a,b),mode+' deterministic');ok(visible(a),group+mode+' visible');ok(a.every((v,i)=>i%4===3||a[i-i%4+3]>0||v===0),mode+' alpha');ok(reject(()=>fn({...opts,time:NaN})),mode+' invalid time');ok(reject(()=>renderMaterial(group,mode,513,513,opts)),mode+' budget');
  if(group==='F08'&&mode==='shimmer')ok(reject(()=>fn({...opts,rgba:undefined})),mode+' real frame');
  if(group==='F27'){ok(!visible(fn({...opts,light:0})),mode+' no light');if(mode==='rim'||mode==='outline'){ok(!visible(fn({...opts,mask:zero,edge:zero})),mode+' empty mask');ok(reject(()=>fn({...opts,edge:undefined})),mode+' required edge');}}
  if(group==='F43'&&mode!=='feather')ok(!eq(a,fn({...opts,time:3.4})),mode+' motion');
  if(group==='F48')ok(!eq(a,fn({...opts,light:.1})),mode+' light response');
 }
 ok(eq(rgba,snap)&&eq(mask,ms)&&eq(edge,es),'inputs unchanged');
}
console.log('Material raster: '+count+' assertions PASS');
