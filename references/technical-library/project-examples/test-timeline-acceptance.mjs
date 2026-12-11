import assert from 'node:assert/strict';
import {compileTimeline,layerPose} from './timeline-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++},near=(a,b)=>Math.abs(a-b)<1e-8;
for(const count of [2,5,31,257])for(const interpolation of ['step','linear','smooth'])for(const loop of [false,true]){
 const keys=Array.from({length:count},(_,i)=>({time:-3+i*.125+i*i*.0002,value:[Math.sin(i),i,-i*.25,Math.cos(i)]})),q=compileTimeline(keys,{loop,interpolation}),first=keys[0].time,last=keys.at(-1).time,d=last-first;
 for(let j=-200;j<=600;j++){
  const t=first+j*d/200,offset=(t-first)%d,t1=loop?(t>=first&&t<last?t:first+(offset<0?offset+d:offset)):Math.max(first,Math.min(last,t));let expected;
  if(t1<=first)expected=keys[0].value;else if(t1>=last)expected=keys.at(-1).value;else{let k=0;while(keys[k+1].time<=t1)k++;const a=keys[k],b=keys[k+1];let u=(t1-a.time)/(b.time-a.time);if(interpolation==='step')u=0;if(interpolation==='smooth')u=u*u*(3-2*u);expected=a.value.map((v,i)=>v*(1-u)+b.value[i]*u);}
  const actual=q.sample(t);ok(actual.every((v,i)=>near(v,expected[i])),'linear scan oracle');actual[0]=999;ok(q.sample(t)[0]!==999,'independent');
 }
 for(const key of keys.slice(0,-1))ok(q.sample(key.time).every((v,i)=>near(v,key.value[i])),'key boundary');
}
for(let i=0;i<=100;i++){const w=i/100;const base=[2,4,8],a={mode:'override',value:[8,0,5],weight:w,mask:[0,.5,1]},b={mode:'additive',value:[3,1,2],reference:[1,4,0],weight:w,mask:[1,1,.5]};ok(layerPose(base,[a,b]).every((v,i)=>near(v,[2+2*w,4-5*w,8-2*w][i])),'layer oracle');}
console.log('Timeline acceptance: '+n+' assertions PASS');
