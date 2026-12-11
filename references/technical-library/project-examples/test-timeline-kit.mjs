import assert from 'node:assert/strict';
import {compileTimeline,layerPose} from './timeline-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++},near=(a,b)=>Math.abs(a-b)<1e-8;
for(const interpolation of ['step','linear','smooth'])for(const loop of [false,true])for(const start of [-3,0,2]){
 const keys=[{time:start,value:[1,5]},{time:start+2,value:[9,-3]},{time:start+5,value:[4,7]}],q=compileTimeline(keys,{loop,interpolation});keys[0].value[0]=999;
 for(let i=-100;i<=200;i++){const t=start+i/20,offset=loop?((t-start)%5+5)%5:Math.max(0,Math.min(5,t-start)),a=offset<2?[1,5]:[9,-3],b=offset<2?[9,-3]:[4,7];let u=offset<2?offset/2:(offset-2)/3;
 if(interpolation==='step'&&offset<5)u=0;if(interpolation==='smooth')u=u*u*(3-2*u);const x=q.sample(t);ok(x.every((v,j)=>near(v,a[j]*(1-u)+b[j]*u)),'sample');x[0]=123;ok(q.sample(t)[0]!==123,'independent');}
}
for(let i=0;i<=100;i++){const w=i/100,base=[4,8,12],layers=[{mode:'override',value:[8,0,2],weight:w,mask:[1,.5,0]},{mode:'additive',value:[3,2,10],reference:[1,4,2],weight:w,mask:[.5,1,1]}];ok(layerPose(base,layers).every((v,j)=>near(v,[4+5*w,8-6*w,12+8*w][j])),'layers');ok(base[0]===4&&layers[0].value[0]===8,'immutable');}
for(const f of [()=>compileTimeline([{time:0,value:[1]},{time:0,value:[2]}]),()=>compileTimeline([{time:0,value:[1]},,{time:2,value:[2]}]),()=>layerPose([1],[{mode:'additive',value:[3],weight:1}]),()=>layerPose([1],[{mode:'override',value:[3],weight:1,mask:[2]}])]){let caught=false;try{f()}catch(e){caught=e instanceof RangeError}ok(caught,'invalid');}
console.log('Timeline kit: '+n+' assertions PASS');
