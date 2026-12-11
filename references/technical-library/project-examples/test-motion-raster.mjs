import assert from 'node:assert/strict';
import {renderMotion,motionModes} from './motion-raster.mjs';
let checks=0;const ok=(v,m)=>{assert(v,m);checks++},eq=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]),visible=a=>a.some((v,i)=>i%4===3&&v>0),reject=f=>{try{f();return false}catch{return true}};
for(const [w,h] of [[80,45],[45,80],[64,64],[56,70]]){
 const rgba=Uint8ClampedArray.from({length:w*h*4},(_,i)=>i%4===3?180:[190,70,30][i%4]),copy=rgba.slice(),sections=[{start:0,end:2,kind:'build'},{start:2,end:4,kind:'drop'},{start:4,end:6,kind:'chorus'},{start:6,end:7,kind:'pause'}];
 for(const [group,ms] of Object.entries(motionModes))for(const mode of ms){
  const time=group==='F05'?(mode==='reveal'?2.2:mode==='paletteMix'?4.3:1.2):mode==='strobe'?0.01:1.2,opts={time,seed:2,rgba,sections,energy:.8,allowStrobe:true},fn=o=>renderMotion(group,mode,w,h,o),a=fn(opts);fn({...opts,time:time+.4});const b=fn(opts);
  ok(a.length===w*h*4&&a instanceof Uint8ClampedArray,group+mode+' shape');ok(a!==b&&eq(a,b),mode+' seek');ok(visible(a),group+mode+' visible');ok(a.every((v,i)=>i%4===3||a[i-i%4+3]>0||v===0),mode+' alpha');
  if(group==='F05'){const times=mode==='reveal'?[2.01,2.7]:mode==='paletteMix'?[4.01,5.1]:mode==='opacity'?[5,6.3]:[.1,1.7];ok(!eq(fn({...opts,time:times[0]}),fn({...opts,time:times[1]})),mode+' phrase');if(mode==='opacity')ok(!visible(fn({...opts,time:6.3})),'pause');}
  if(group==='F26'&&mode==='strobe')ok(!visible(fn({...opts,allowStrobe:false})),'strobe opt in');
  if(group==='F06'&&['meter','speaker','keys','string','drum'].includes(mode))ok(!eq(fn({...opts,level:0,wave:0,beat:0}),fn({...opts,level:1,wave:1,beat:1})),mode+' audio');
 }
 ok(eq(rgba,copy),'source immutable');ok(reject(()=>renderMotion('F05','reveal',w,h,{rgba,sections:[{start:2,end:1,kind:'drop'}]})),'bad sections');
}
for(const [w,h] of [[0,1],[1.5,2],[1024,1024]])ok(reject(()=>renderMotion('F20','fall',w,h)),'invalid size');
console.log('Motion raster: '+checks+' assertions PASS');
