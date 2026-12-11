import assert from 'node:assert/strict';
import {extraModes,renderLightning,mixTransition} from './scene-raster.mjs';
let checks=0;const ok=(v,m)=>{assert(v,m);checks++},eq=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]),reject=f=>{try{f();return false}catch{return true}};
for(const [w,h] of [[80,45],[45,80],[64,64],[56,70]]){
 const n=w*h,from=Uint8ClampedArray.from({length:n*4},(_,i)=>i%4===3?180:[180,40,25][i%4]),to=Uint8ClampedArray.from({length:n*4},(_,i)=>i%4===3?220:[30,50,200][i%4]),mask=Float32Array.from({length:n},(_,i)=>(i%w)/(w-1)),zero=mask.map(()=>0),one=mask.map(()=>1),snapshot=from.slice(),target=to.slice(),maskSnapshot=mask.slice();
 for(const mode of extraModes.F63){const fn=(progress,m=mask)=>mixTransition(mode,w,h,from,to,{progress,mask:m,seed:3}),a=fn(.43);ok(eq(fn(0),from),'start '+mode);ok(eq(fn(1),mode==='loop'?from:to),'end '+mode);ok(eq(a,fn(.43))&&a!==from&&a!==to,'seek '+mode);ok(!eq(a,from)&&!eq(a,to),'mixed '+mode);if(['silhouette','match'].includes(mode)){ok(!eq(fn(.43,zero),fn(.43,one)),'mask used');ok(reject(()=>mixTransition(mode,w,h,from,to,{progress:.5})),'mask required');}if(mode==='loop')ok(eq(fn(.5),to),'loop midpoint');}
 for(const mode of extraModes.F10){const opts={time:.51,seed:9,a:[.2,.3],b:[.8,.7],guide:[[.2,.3],[.4,.8],[.8,.7]],mask},fn=o=>renderLightning(mode,w,h,o),a=fn(opts);ok(a.some((v,i)=>i%4===3&&v>0),'visible '+mode);ok(eq(a,fn(opts)),'seek '+mode);ok(a.every((v,i)=>i%4===3||a[i-i%4+3]>0||v===0),'alpha '+mode);ok(!eq(a,fn({...opts,a:[.3,.1],b:[.6,.9],guide:[[.3,.1],[.6,.9]]})),'contact '+mode);if(mode==='cloud'){ok(!fn({...opts,mask:zero}).some(Boolean),'zero cloud');ok(reject(()=>fn({...opts,mask:undefined})),'cloud required');}if(mode==='wire')ok(reject(()=>fn({...opts,guide:undefined})),'wire required');}
 ok(eq(from,snapshot)&&eq(to,target)&&eq(mask,maskSnapshot),'inputs unchanged');
}
const a=new Uint8ClampedArray([255,0,0,0]),b=new Uint8ClampedArray([0,0,255,255]);const mixed=mixTransition('loop',1,1,a,b,{progress:.25});ok(mixed[0]===0&&mixed[2]===255&&Math.abs(mixed[3]-128)<=1,'premultiplied transition');
console.log('Scene raster: '+checks+' assertions PASS');
