import assert from 'node:assert/strict';
import {faunaModes,faunaRig} from './fauna-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++;},near=(a,b)=>Math.abs(a-b)<1e-9,dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
for(let i=0;i<128;i++)for(const activity of [0,.5,1]){const q=faunaRig('quadruped',i/37,{activity,id:i%5,position:[.4,-.2]});for(const p of q.parts.filter(p=>p.id.startsWith('leg-'))){ok(near(dist(q.vertices[p.start],q.vertices[p.start+1]),.14),'thigh length');ok(near(dist(q.vertices[p.start+1],q.vertices[p.start+2]),.14),'shin length');}
 for(const mode of ['tail','snake','school','fish']){const q=faunaRig(mode,i/37,{activity,id:i%5});for(const [a,b] of q.edges)ok(near(dist(q.vertices[a],q.vertices[b]),.045),'chain length');}
 for(const mode of ['flap','glide','butterfly','dragonfly','moth','ray']){const q=faunaRig(mode,i/37,{activity});for(const p of q.parts.filter(p=>p.id.startsWith('wing-')))ok(near(dist(q.vertices[p.start],q.vertices[p.start+1])*2,dist(q.vertices[p.start],q.vertices[p.start+2])),'wing span');}
}
for(const mode of ['flock','school','fish','swarm']){const opts={position:[0,0],velocity:[0,0],neighbors:[{position:[.1,0],velocity:[0,0]}],step:.1};const q=faunaRig(mode,0,opts);ok(q.velocity[0]<0&&q.velocity[1]===0,'near separation');const far=faunaRig(mode,0,{...opts,neighbors:[{position:[1,0],velocity:[0,0]}]});ok(far.velocity[0]>0,'cohesion');const none=faunaRig(mode,0,{...opts,neighbors:[{position:[3,0],velocity:[1,0]}]});ok(none.velocity.every(x=>x===0),'outside radius');const stop=faunaRig(mode,0,{...opts,velocity:[3,0],step:0});ok(stop.velocity[0]===3&&stop.position[0]===0,'zero step identity');}
console.log('Fauna acceptance: '+n+' assertions PASS');
