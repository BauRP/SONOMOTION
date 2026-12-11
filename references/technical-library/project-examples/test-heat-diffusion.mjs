import assert from 'node:assert/strict';
import {heatStep} from './heat-diffusion.mjs';
let checks=0;
const ok=(v)=>{assert.ok(v);checks++};
for(const [w,h] of [[1,1],[1,7],[7,1],[3,3],[12,9]])for(const a of [0,.01,.12,.25]){
 const x=Float64Array.from({length:w*h},(_,i)=>Math.sin(i*2.3)+2),copy=x.slice();
 const y=heatStep(x,w,h,a);ok(x.every((v,i)=>Object.is(v,copy[i])));ok(y!==x);
 ok(y.every(v=>v>=Math.min(...x)-1e-12&&v<=Math.max(...x)+1e-12));
 ok(Math.abs(x.reduce((s,v)=>s+v,0)-y.reduce((s,v)=>s+v,0))<1e-10);
 ok(heatStep(new Float64Array(w*h).fill(2),w,h,a).every(v=>Math.abs(v-2)<1e-12));
}
const impulse=heatStep([0,0,0,0,1,0,0,0,0],3,3,.25);
ok(impulse.every((v,i)=>v===([1,3,5,7].includes(i)?.25:0)));
for(const args of [[[1],1,1,.26],[[1],1,1,-.1],[[NaN],1,1,.1],[[1],2,1,.1],[[1],0,1,.1]]){assert.throws(()=>heatStep(...args));checks++}
console.log('Heat diffusion: '+checks+' assertions PASS');
