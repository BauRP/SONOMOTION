import assert from 'node:assert/strict';
import {renderAtmosphere,atmosphereModes} from './atmosphere-raster.mjs';
let count=0;const ok=(v,m)=>{assert(v,m);count++},eq=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]),reject=f=>{try{f();return false}catch{return true}};
for(const [w,h] of [[64,36],[36,64],[48,48],[40,50]]){
 const rgba=Uint8ClampedArray.from({length:w*h*4},(_,i)=>i%4===3?255:(i*17)%251),snap=rgba.slice(),transparent=new Uint8ClampedArray(rgba.length);
 for(const [g,modes] of Object.entries(atmosphereModes))for(const mode of modes){
  const opts={time:.35,seed:7,rgba},fn=o=>renderAtmosphere(g,mode,w,h,o),a=fn(opts);fn({...opts,time:2.7});const b=fn(opts);
  ok(a instanceof Uint8ClampedArray&&a.length===rgba.length,mode+' shape');ok(a!==b&&eq(a,b),mode+' seek');ok(a.some((v,i)=>i%4===3&&v>0),g+mode+' visible');ok(a.every((v,i)=>i%4===3||a[i-i%4+3]>0||v===0),mode+' alpha');ok(reject(()=>fn({...opts,time:NaN})),mode+' invalid');ok(reject(()=>renderAtmosphere(g,mode,513,513,opts)),mode+' budget');
  if(g==='F29'||g==='F61'||g==='F11'&&mode==='distortion'){ok(reject(()=>fn({...opts,rgba:undefined})),mode+' real frame');ok(fn({...opts,rgba:transparent}).every(v=>v===0),mode+' empty source');}
 }
 ok(eq(rgba,snap),'source unchanged');
}
for(const [w,h] of [[1,1],[1,17],[17,1]]){
 const rgba=Uint8ClampedArray.from({length:w*h*4},(_,i)=>i%4===3?255:117);
 for(const [g,modes] of Object.entries(atmosphereModes))for(const mode of modes){
  const opts={time:.35,seed:7,rgba},a=renderAtmosphere(g,mode,w,h,opts),b=renderAtmosphere(g,mode,w,h,opts);
  ok(a.length===rgba.length&&eq(a,b),g+mode+' single axis shape/determinism');
  if(g==='F29'||g==='F61'||g==='F11'&&mode==='distortion'){
   ok(a.every((v,i)=>i%4===3||a[i-i%4+3]>0||v===0),mode+' single axis alpha');
   if(['jitter','vhs','pixel','glitch','distortion','rgb'].includes(mode))ok(a.every((v,i)=>v===rgba[i]),mode+' single axis constant source');
  }
 }
}
console.log('Atmosphere raster: '+count+' assertions PASS');
