import assert from 'node:assert/strict';
import {renderVisual,visualModes} from './visual-raster.mjs';
let count=0;const ok=(v,m)=>{assert(v,m);count++},eq=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]),visible=a=>a.some((v,i)=>i%4===3&&v>0),reject=f=>{try{f();return false}catch{return true}},fract=x=>x-Math.floor(x);
for(const [w,h] of [[65,37],[37,65],[43,43],[40,50]]){
 const n=w*h,rgba=Uint8ClampedArray.from({length:n*4},(_,i)=>i%4===3?(i%11?200:0):(i*31)%251),reflection=rgba.map((v,i)=>i%4===3?v:255-v),mask=Float32Array.from({length:n},(_,i)=>(i%w)/(w-1)),zero=mask.map(()=>0),one=mask.map(()=>1),transparent=new Uint8ClampedArray(n*4),from=[[.25,.3],[.4,.6],[.7,.2]],to=[[.7,.7],[.6,.4],[.2,.8]],snap=rgba.slice(),rs=reflection.slice(),ms=mask.slice(),ps=JSON.stringify([from,to]);
 const outputs={};
 for(const [group,modes] of Object.entries(visualModes))for(const mode of modes){
  const opts={time:1.2,seed:17,progress:.4,from,to,rgba,reflection,mask,angle:.9,depth:1.7,heading:1.1},fn=o=>renderVisual(group,mode,w,h,o),a=fn(opts);fn({...opts,time:9.1,seed:8,progress:.85});const b=fn(opts);
  ok(a!==b&&eq(a,b),group+mode+' deterministic seek');ok(a.length===4*n&&visible(a),group+mode+' nonempty');ok(reject(()=>fn({...opts,depth:0})),mode+' depth');ok(reject(()=>fn({...opts,progress:NaN})),mode+' progress');ok(reject(()=>renderVisual(group,mode,0,h,opts)),mode+' size');ok(reject(()=>renderVisual(group,mode,513,513,opts)),mode+' budget');
  if(group!=='F47'&&group!=='F57')ok(a.every((v,i)=>i%4===3||a[i-i%4+3]>0||v===0),mode+' clear alpha');
  if(group==='F32'){ok(reject(()=>fn({...opts,from:[[NaN,0]]})),mode+' invalid geometry');if(['portrait','letters','morph'].includes(mode)){const start=fn({...opts,progress:0}),end=fn({...opts,progress:1});ok(!eq(start,end),mode+' endpoints');for(const [x,y] of from)ok(start[(Math.round(y*(h-1))*w+Math.round(x*(w-1)))*4+3]>0,'start point');for(const [x,y] of to)ok(end[(Math.round(y*(h-1))*w+Math.round(x*(w-1)))*4+3]>0,'end point');}else ok(!visible(fn({...opts,progress:1})),mode+' fade');}
  if(group==='F47'){ok(eq(fn({...opts,mask:zero}),rgba),mode+' mask zero');ok(!eq(fn({...opts,mask:one}),rgba),mode+' mask one');ok(!visible(fn({...opts,mask:one,rgba:transparent,reflection:transparent})),mode+' transparent');ok(reject(()=>fn({...opts,mask:new Float32Array(1)})),mode+' wrong mask');ok(reject(()=>fn({...opts,rgba:new Uint8Array(n*4)})),mode+' frame type');}
  if(group==='F57'){
   const d=opts.depth,t=opts.time,heading=opts.heading,offset=fract(mode==='city'?t*.06/d:mode==='mountains'?t*.009/d:mode==='clouds'?t*(.012+.008/d):mode==='window'?-t*.22/d:heading/(Math.PI*2)),scale=mode==='panorama'?1:1/d,alt=mode==='clouds'?1-1/(1+d):0;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){const sy=Math.max(0,Math.min(h-1,Math.floor((y/h+alt*.12)*h))),sx=Math.min(w-1,Math.floor(fract(x/w/scale+offset)*w)),i=(y*w+x)*4,j=(sy*w+sx)*4;ok(a[i]===rgba[j]&&a[i+1]===rgba[j+1]&&a[i+2]===rgba[j+2]&&a[i+3]===rgba[j+3],mode+' sample');}
   ok(reject(()=>fn({...opts,rgba:rgba.slice(4)})),mode+' wrong texture');
  }
  if(group==='F53'&&mode==='traffic'){const r=fn({...opts,time:0}),amber=fn({...opts,time:6}),g=fn({...opts,time:9});ok(!eq(r,amber)&&!eq(amber,g)&&!eq(r,g),'three traffic states');}
  if(group==='F25'||group==='F34'||group==='F53'){const list=outputs[group]??=[];for(const prior of list)ok(!eq(prior,a),group+' distinct mode '+mode);list.push(a);}
 }
 ok(eq(rgba,snap)&&eq(reflection,rs)&&eq(mask,ms)&&JSON.stringify([from,to])===ps,'no source mutation');
}
console.log('Visual kit acceptance: '+count+' assertions PASS');
