import assert from 'node:assert/strict';
import {renderSurface,materialMaps,surfaceModes} from './surface-raster.mjs';
import {underwater} from './physical-motion.mjs';
let count=0;const ok=(v,m)=>{assert(v,m);count++},same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]),reject=f=>{try{f();return false}catch{return true}},visible=a=>a.some((v,i)=>i%4===3&&v>0),C=x=>Math.max(0,Math.min(1,x));
for(const [w,h] of [[64,36],[36,64],[48,48],[40,50],[1,1],[1,17],[17,1]]){
 const n=w*h,rgba=Uint8ClampedArray.from({length:4*n},(_,i)=>i%4===3?255:(i*37)%256),constant=rgba.map((v,i)=>i%4===3?255:93),empty=rgba.map((v,i)=>i%4===3?0:99),depth=Float32Array.from({length:n},(_,i)=>.5+7.5*(i%w)/Math.max(1,w-1)),opacity=Float32Array.from({length:n},(_,i)=>(i%5)/4),emission=opacity.map(x=>1-x),snapshot=rgba.slice(),ds=depth.slice(),os=opacity.slice(),es=emission.slice(),dx=Math.max(1,w-1),dy=Math.max(1,h-1);
 for(const [g,modes] of Object.entries(surfaceModes))for(const mode of modes){
  const opts={time:.63,seed:7,rgba,depth,opacity,emission,material:'copper',velocity:[.6,-.2]},fn=o=>renderSurface(g,mode,w,h,o),a=fn(opts);fn({...opts,time:2.1});const b=fn(opts);
  ok(a.length===4*n&&a!==b&&same(a,b),g+mode+' deterministic independent');ok(a.every((v,i)=>i%4===3||a[i-i%4+3]||v===0),mode+' alpha');ok(reject(()=>fn({...opts,time:NaN})),mode+' invalid time');
  if(w>1&&h>1)ok(visible(a),g+mode+' visible');
  if(g==='F21'&&['sunrays','caustics'].includes(mode))for(let i=0;i<n;i++){const x=i%w/dx+(mode==='sunrays'?.018*Math.sin(opts.time*.7):0),q=underwater(mode,x,Math.floor(i/w)/dy,opts.time,opts.seed);ok(a[i*4+3]===Math.round(255*C(q.intensity)),mode+' intensity');}
  if(mode==='distortion'){ok(reject(()=>fn({...opts,rgba:undefined})),mode+' source required');ok(same(fn({...opts,rgba:constant}),constant),mode+' constant');ok(fn({...opts,rgba:empty}).every(v=>v===0),mode+' transparent source');
   for(let i=0;i<n;i++){const q=underwater(mode,i%w/dx,Math.floor(i/w)/dy,opts.time,opts.seed),k=4*(Math.round(C(q.y)*(h-1))*w+Math.round(C(q.x)*(w-1)));for(let j=0;j<4;j++)ok(a[i*4+j]===rgba[k+j],mode+' sample');}}
  if(g==='F21'&&w>1&&h>1&&mode!=='distortion')ok(!same(a,fn({...opts,time:1.91})),mode+' changes with time');
  if(g==='F46')ok(a.every((v,i)=>i%4!==3||v===255),mode+' opaque');
  if(g==='F50'){ok(a.every((v,i)=>i%4!==3||v===255),mode+' map alpha');if(mode==='alpha')for(let i=0;i<n;i++)ok(a[i*4]===new Uint8ClampedArray([255*opacity[i]])[0],mode+' input mask');if(mode==='normal')for(let i=0;i<n;i++)ok(a[i*4+2]>=128,mode+' positive normal');}
  if(g==='F59'){ok(reject(()=>fn({...opts,rgba:undefined})),mode+' input frame');ok(fn({...opts,rgba:empty}).every(v=>v===0),mode+' transparent frame');if(mode!=='flare')ok(same(fn({...opts,rgba:constant}),constant),mode+' constant source');if(['focus','bokeh'].includes(mode))ok(reject(()=>fn({...opts,depth:undefined})),mode+' actual depth');}
 }
 const maps=materialMaps(w,h,{material:'steel'});for(let i=0;i<n;i++){ok(maps.normal[4*i]===128&&maps.normal[4*i+1]===128&&maps.normal[4*i+2]===255,'flat normal');ok(maps.metalness[4*i]===255&&maps.emissive[4*i]===0&&maps.alpha[4*i]===255,'steel defaults');}
 ok(same(rgba,snapshot)&&same(depth,ds)&&same(opacity,os)&&same(emission,es),'input unchanged');
}
ok(reject(()=>materialMaps(513,513)),'budget');ok(reject(()=>materialMaps(2,2,{opacity:new Float32Array(1)})),'mask dimensions');
console.log('Surface raster: '+count+' assertions PASS');
