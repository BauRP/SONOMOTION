import assert from 'node:assert/strict';
import {plantGeometry,plantModes} from './plant-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++},near=(a,b)=>Math.abs(a-b)<1e-8,dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
for(const mode of plantModes)for(const length of [.1,1,4])for(const growth of [0,.3,1])for(const wind of [-1,0,1])for(let i=0;i<10;i++){
 const input={root:[2,-1],length,growth,wind,time:i*.2,seed:i},q=plantGeometry(mode,input),r=plantGeometry(mode,input);
 ok(JSON.stringify(q)===JSON.stringify(r),'deterministic');ok(q.paths[0].points[0].every((v,i)=>v===input.root[i]),'anchor');ok(new Set([...q.paths,...q.organs].map(p=>p.id)).size===q.paths.length+q.organs.length,'unique');
 for(const p of q.paths){const d=dist(p.points[0],p.points[1]);for(let j=1;j<p.points.length;j++)ok(near(dist(p.points[j-1],p.points[j]),d),'constant segment');}
 ok(near(q.paths[0].points.slice(1).reduce((s,p,j)=>s+dist(p,q.paths[0].points[j]),0),length*growth),'stem length');
 for(const o of q.organs){ok(o.points.length===4&&o.points.flat().every(Number.isFinite),'organ');ok(near((o.points[1][0]+o.points[3][0])/2,(o.points[0][0]+o.points[2][0])/2),'symmetry x');ok(near((o.points[1][1]+o.points[3][1])/2,(o.points[0][1]+o.points[2][1])/2),'symmetry y');}
 q.paths[0].points[0][0]=999;ok(r.paths[0].points[0][0]===2,'independent');
}
console.log('Plant kit: '+n+' assertions PASS');
