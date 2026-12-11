import assert from 'node:assert/strict';
import {faunaModes,faunaRig} from './fauna-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++;},near=(a,b)=>Math.abs(a-b)<1e-10;
for(const mode of new Set(Object.values(faunaModes).flat()))for(const t of [0,.1,.5,1,20,1e6])for(const activity of [0,.5,1])for(const id of [0,17]){
 const options={position:[.2,.3],velocity:[.3,.1],neighbors:[{position:[.5,.4],velocity:[.2,.1]},{position:[.1,.3],velocity:[0,0]}],id,activity},saved=JSON.stringify(options),q=faunaRig(mode,t,options),r=faunaRig(mode,t,options);
 ok(JSON.stringify(q)===JSON.stringify(r),'seek');ok(q.vertices.every(p=>p.every(Number.isFinite)),'finite');ok(q.edges.every(p=>p.every(i=>i>=0&&i<q.vertices.length)),'indices');ok(new Set(q.parts.map(x=>x.id)).size===q.parts.length,'identities');
 if(['tail','snake','fish','school'].includes(mode))for(const [a,b] of q.edges)ok(near(Math.hypot(q.vertices[a][0]-q.vertices[b][0],q.vertices[a][1]-q.vertices[b][1]),.045),'fixed segment');
 if(['flock','fish','school','swarm'].includes(mode)){ok(Math.hypot(...q.velocity)<=2+1e-10,'speed');ok(q.position.every((v,i)=>near(v,options.position[i]+q.velocity[i]/60)),'integration');}
 ok(q.alpha>=0&&q.alpha<=1,'alpha');q.vertices[0][0]=999;ok(r.vertices[0][0]!==999&&JSON.stringify(options)===saved,'owned');
}
for(const f of [()=>faunaRig('flock',0,{neighbors:Array(1)}),()=>faunaRig('tail',NaN),()=>faunaRig('snake',0,{position:[0,Infinity]}),()=>faunaRig('fish',0,{step:1})]){let caught=false;try{f()}catch(e){caught=e instanceof RangeError;}ok(caught,'reject');}
console.log('Fauna kit: '+n+' assertions PASS');
