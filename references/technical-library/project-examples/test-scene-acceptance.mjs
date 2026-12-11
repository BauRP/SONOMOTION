import assert from 'node:assert/strict';
import {extraModes,renderLightning,mixTransition} from './scene-raster.mjs';
let count=0;const ok=(v,m)=>{assert(v,m);count++},eq=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]),visible=a=>a.some((v,i)=>i%4===3&&v>0),reject=f=>{try{f();return false}catch{return true}};
for(const [w,h] of [[79,45],[45,79],[63,63],[56,70]]){
 const n=w*h,from=Uint8ClampedArray.from({length:n*4},(_,i)=>i%4===3?(i%251):[230,60,15][i%4]),to=Uint8ClampedArray.from({length:n*4},(_,i)=>i%4===3?(255-i%251):[20,100,245][i%4]),zero=new Float32Array(n),one=zero.map(()=>1),mask=Float32Array.from({length:n},(_,i)=>(i%w)/(w-1)),a0=from.slice(),b0=to.slice(),m0=mask.slice();
 for(const mode of extraModes.F63){
  const fn=(p,m=mask)=>mixTransition(mode,w,h,from,to,{progress:p,mask:m,seed:5}),a=fn(.37);fn(.83);ok(eq(a,fn(.37)),'seek '+mode);ok(a!==from&&a!==to,'owned '+mode);ok(eq(fn(0),from),'start '+mode);ok(eq(fn(1),mode==='loop'?from:to),'end '+mode);
  if(mode==='loop'){ok(eq(fn(.25),fn(.75)),'symmetric loop');ok(eq(fn(.5),to),'midpoint');}else{for(const p of [.2,.4,.6,.8,1])ok(fn(p).length===from.length,'shape');}
  if(['silhouette','match'].includes(mode))ok(!eq(fn(.5,zero),fn(.5,one)),'mask controls '+mode);
  ok(reject(()=>mixTransition(mode,w,h,from,to,{progress:NaN,mask})),'invalid time');
 }
 for(const mode of extraModes.F10){
  const opts={time:.521,seed:3,a:[.18,.25],b:[.82,.76],guide:[[.18,.25],[.5,.85],[.82,.76]],mask:one},fn=o=>renderLightning(mode,w,h,o),a=fn(opts);fn({...opts,time:1.23});ok(eq(a,fn(opts)),'seek '+mode);ok(a!==fn(opts),'owned '+mode);ok(visible(a),'visible '+mode);ok(a.every((v,i)=>i%4===3||a[i-i%4+3]||v===0),'alpha '+mode);
  ok(reject(()=>fn({...opts,a:[-1,0]})),'bad contact');ok(reject(()=>fn({...opts,time:Infinity})),'bad time');
  if(mode==='cloud'){const a=fn({...opts,mask:Float32Array.from({length:n},(_,i)=>i%w<w/2?0:1)});ok(a.every((v,i)=>Math.floor(i/4)%w>=w/2||v===0),'masked region');ok(visible(a),'unmasked region');}
  if(mode==='wire'){const b=fn({...opts,guide:[[.18,.25],[.5,.1],[.82,.76]]});ok(!eq(a,b),'guide matters');}
 }
 ok(eq(from,a0)&&eq(to,b0)&&eq(mask,m0),'no mutation');
}
console.log('Scene kit acceptance: '+count+' assertions PASS');
