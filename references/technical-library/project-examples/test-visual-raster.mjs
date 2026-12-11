import assert from 'node:assert/strict';
import {renderVisual,visualModes} from './visual-raster.mjs';
let count=0;const ok=(v,m)=>{assert(v,m);count++},eq=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]),visible=a=>a.some((v,i)=>i%4===3&&v>0),reject=f=>{try{f();return false}catch{return true}};
for(const [w,h] of [[80,45],[45,80],[64,64],[56,70]]){
 const n=w*h,rgba=Uint8ClampedArray.from({length:n*4},(_,i)=>i%4===3?220:(i*17)%255),reflection=rgba.map((v,i)=>i%4===3?v:255-v),mask=Float32Array.from({length:n},(_,i)=>(i%w)/(w-1)),zero=mask.map(()=>0),one=mask.map(()=>1),from=Array.from({length:25},(_,i)=>[.2+.6*i/24,.3+.1*Math.sin(i)]),to=from.map(([x,y])=>[y,x]),snap=rgba.slice(),rs=reflection.slice(),ms=mask.slice();
 for(const [group,modes] of Object.entries(visualModes))for(const mode of modes){const options={time:1.3,seed:3,progress:.4,from,to,rgba,reflection,mask,angle:.7,depth:1.5,heading:1},fn=o=>renderVisual(group,mode,w,h,o),a=fn(options);fn({...options,time:2.6,progress:.8,heading:2});const b=fn(options);ok(a.length===n*4&&a instanceof Uint8ClampedArray,mode+' shape');ok(a!==b&&eq(a,b),mode+' seek');ok(visible(a),group+mode+' visible');ok(reject(()=>fn({...options,time:NaN})),mode+' bad time');
 if(group==='F32'){ok(!eq(fn({...options,progress:0}),fn({...options,progress:1})),mode+' morph');ok(reject(()=>fn({...options,from:[]})),mode+' source required');if(['portrait','letters','morph'].includes(mode))ok(reject(()=>fn({...options,to:[[0,0]]})),mode+' paired geometry');}
 if(group==='F47'){ok(eq(fn({...options,mask:zero}),rgba),mode+' zero mask');ok(!eq(fn({...options,mask:one}),rgba),mode+' glass effect');ok(reject(()=>fn({...options,reflection:undefined})),mode+' reflection required');}
 if(group==='F57'){ok(!eq(a,fn({...options,time:7.2,heading:2.3})),mode+' parallax');ok(reject(()=>fn({...options,rgba:undefined})),mode+' texture');}
 if(group==='F53'&&mode==='traffic')ok(!eq(fn({...options,time:1}),fn({...options,time:8})),mode+' states');
 }
 ok(eq(rgba,snap)&&eq(reflection,rs)&&eq(mask,ms),'inputs unchanged');
}
console.log('Visual raster: '+count+' assertions PASS');
