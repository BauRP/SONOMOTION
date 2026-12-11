import assert from 'node:assert/strict';
import {organicGeometry,organicModes} from './organic-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++},near=(a,b)=>Math.abs(a-b)<1e-8,dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const counts={coral:[9,0],mycelium:[9,0],tentacle:[1,0],spore:[0,12],pollen:[0,12],seed:[0,12],fluff:[72,12],cell:[0,2],membrane:[0,1],colony:[0,14]};
for(const mode of organicModes)for(const size of [.001,.2,1,100])for(const time of [-1e6,-.1,0,1,1e6])for(const wind of [-1,0,1])for(const seed of [-29,0,29]){
 const o={root:[-3,5],size,time,wind,seed},q=organicGeometry(mode,o),r=organicGeometry(mode,o),z=organicGeometry(mode,{...o,root:[0,0]});ok(q.paths.length===counts[mode][0]&&q.bodies.length===counts[mode][1],'topology');ok(JSON.stringify(q)===JSON.stringify(r),'deterministic');
 ok(new Set([...q.paths,...q.bodies].map(v=>v.id)).size===q.paths.length+q.bodies.length,'IDs');
 for(const key of ['paths','bodies'])for(let i=0;i<q[key].length;i++){const v=q[key][i],p=z[key][i];for(let j=0;j<v.points.length;j++){ok(v.points[j].every(Number.isFinite),'finite');ok(near(v.points[j][0]-p.points[j][0],-3)&&near(v.points[j][1]-p.points[j][1],5),'translation');}if(key==='paths'){const d=dist(v.points[0],v.points[1]);for(let j=1;j<v.points.length;j++)ok(near(dist(v.points[j-1],v.points[j]),d),'chain length');if(v.id.startsWith('branch'))ok(dist(v.points[0],q.paths[0].points[Number(v.id.match(/branch(\d+)/)[1])])<1e-8,'anchor');}else{ok(v.points.length>=12,'contour');ok(v.points.every(p=>dist(p,v.center)>0),'radius');}}
 const parts=[...q.paths,...q.bodies],other=[...r.paths,...r.bodies];parts[0].points[0][0]=999;ok(other[0].points[0][0]!==999,'independent');
}
for(const o of [{size:0},{wind:2},{seed:.1},{time:Infinity}]){assert.throws(()=>organicGeometry('cell',o),RangeError);n++;}console.log('Organic kit: '+n+' assertions PASS');
