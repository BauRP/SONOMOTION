import assert from 'node:assert/strict';
import {renderMaterial,materialModes} from './material-raster.mjs';
import {renderAtmosphere,atmosphereModes} from './atmosphere-raster.mjs';
import {ember,glowSample} from './animation-and-materials.mjs';
import {reflection} from './atmosphere-and-motion.mjs';
let count=0;const ok=(v,m)=>{assert(v,m);count++},same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]),reject=f=>{try{f();return false}catch{return true}},alpha=a=>a.reduce((v,x,i)=>v+(i%4===3?x:0),0),clip=x=>Math.max(0,Math.min(1,x));
for(const [w,h] of [[36,20],[20,36],[24,24],[24,30],[1,1],[1,17],[17,1]]){
 const n=w*h,rgba=Uint8ClampedArray.from({length:4*n},(_,i)=>i%4===3?((Math.floor(i/4)%5)*63):((i*37+11)%256)),zero=rgba.map((v,i)=>i%4===3?0:123),constant=rgba.map((v,i)=>i%4===3?255:91),mask=Float32Array.from({length:n},(_,i)=>(i%3)/2),edge=mask.map((v,i)=>i%2?1:0),empty=new Float32Array(n),snap=rgba.slice(),ms=mask.slice(),es=edge.slice(),dx=Math.max(1,w-1),dy=Math.max(1,h-1);
 for(const [render,modes] of [[renderMaterial,materialModes],[renderAtmosphere,atmosphereModes]])for(const [g,list] of Object.entries(modes))for(const mode of list){
  const opts={time:.65,seed:19,turn:.7,light:.8,rgba,mask,edge},fn=o=>render(g,mode,w,h,o),a=fn(opts),later=fn({...opts,time:3.7,seed:11,turn:.2,light:.1}),b=fn(opts);
  ok(a!==b&&same(a,b),g+mode+' independent seek');ok(a.length===n*4&&later.length===n*4,g+mode+' dimensions');
  ok(a.every((v,i)=>i%4===3||a[i-i%4+3]||v===0),g+mode+' transparent RGB');
  ok(reject(()=>fn({...opts,seed:Infinity})),g+mode+' nonfinite seed');
  if(w>1&&h>1)ok(reject(()=>render(g,mode,0,h,opts)),g+mode+' invalid size');
  const source=g==='F29'||g==='F61'||mode==='shimmer'||mode==='distortion';
  if(source){ok(reject(()=>fn({...opts,rgba:new Uint8ClampedArray(3)})),g+mode+' bad source');ok(alpha(fn({...opts,rgba:zero}))===0,g+mode+' transparent source');}
  if(mode==='shimmer'||(g==='F61'&&['jitter','vhs','rgb','pixel','glitch'].includes(mode))||mode==='distortion')ok(same(fn({...opts,rgba:constant}),constant),g+mode+' constant source');
  if(g==='F27'){
   ok(alpha(fn({...opts,light:0}))===0,mode+' zero light');
   if(mode==='rim'||mode==='outline'){ok(alpha(fn({...opts,mask:empty,edge:empty}))===0,mode+' blank edge');ok(reject(()=>fn({...opts,edge:Float32Array.from({length:n},()=>2)})),mode+' invalid mask');}
   for(let i=0;i<n;i++){const x=i%w/dx,y=Math.floor(i/w)/dy,expected=255*clip(glowSample(mode,x,y,opts.time,mask[i],edge[i]))*opts.light;ok(Math.abs(a[4*i+3]-expected)<=.500000001,mode+' glow alpha');}
  }
  if(g==='F08'&&mode==='shimmer')for(let i=0;i<n;i++){const [x,y]=ember(mode,i%w/dx,Math.floor(i/w)/dy,opts.time,opts.seed),k=(Math.round(clip(y)*(h-1))*w+Math.round(clip(x)*(w-1)))*4;for(let c=0;c<4;c++)ok(a[i*4+c]===(rgba[k+3]?rgba[k+c]:0),'shimmer sample');}
  if(g==='F29'&&mode!=='prism')for(let i=0;i<n;i++){const q=reflection(mode,i%w/dx,Math.floor(i/w)/dy,opts.time),k=(Math.round(clip(q.uv[1])*(h-1))*w+Math.round(clip(q.uv[0])*(w-1)))*4;const expected=rgba[k+3]*q.alpha;ok(Math.abs(a[4*i+3]-expected)<=.500000001,mode+' reflection alpha');if(a[4*i+3])for(let c=0;c<3;c++)ok(a[i*4+c]===rgba[k+c],mode+' reflection color');}
  if(g==='F61'&&['grain','leak','crt'].includes(mode))for(let i=0;i<n;i++)ok(a[4*i+3]===rgba[4*i+3],mode+' keeps alpha');
  if(g==='F48')ok(alpha(a)===n*255,mode+' opaque surface');
  if(w>1&&h>1&&g==='F22'&&mode==='crystal')ok(alpha(fn({...opts,time:0}))===0&&alpha(fn({...opts,time:5}))>0,'crystal grows');
  if(w>1&&h>1&&g==='F43'&&mode==='feather')ok(!same(fn({...opts,turn:0}),fn({...opts,turn:1})),'feather follows turn');
 }
 ok(same(rgba,snap)&&same(mask,ms)&&same(edge,es),'inputs preserved');
}
console.log('Material and atmosphere acceptance: '+count+' assertions PASS');
