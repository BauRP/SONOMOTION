import assert from 'node:assert/strict';
import {plantGeometry,plantModes} from './plant-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++},near=(a,b)=>Math.abs(a-b)<1e-8,dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const counts={grass:[4,0],reed:[1,9],wheat:[1,9],fern:[1,14],branch:[7,0],crown:[7,18],leaf:[1,1],petal:[1,5],bud:[1,5],vine:[1,7],ivy:[1,7],tendril:[1,0]};
for(const mode of plantModes)for(const length of [.001,.1,1,25,100])for(const growth of [0,.25,1])for(const wind of [-1,0,1])for(const time of [-1e6,-.1,0,.8,1e6])for(const seed of [-1000000,0,29]){
 const input={root:[-30,40],length,growth,wind,time,seed},q=plantGeometry(mode,input),z=plantGeometry(mode,{...input,root:[0,0]}),L=length*growth;
 ok(q.paths.length===counts[mode][0]&&q.organs.length===counts[mode][1],'topology');const stem=q.paths[0];ok(stem.id==='stem'&&stem.points.length===9,'stem');const nodes=q.paths.flatMap(p=>p.points);
 for(const [k,parts] of [['paths',q.paths],['organs',q.organs]])for(let i=0;i<parts.length;i++){const p=parts[i],other=z[k][i];ok(p.id===other.id,'stable IDs');for(let j=0;j<p.points.length;j++){const [x,y]=p.points[j];ok(Number.isFinite(x)&&Number.isFinite(y),'finite');ok(near(x-other.points[j][0],-30)&&near(y-other.points[j][1],40),'translation');if(growth===0)ok(near(x,-30)&&near(y,40),'zero growth');}}
 for(const p of q.paths){const expected=p.id==='stem'?L/8:p.id.startsWith('branch')?L*.30/3:L*(.65+.12*Number(p.id.slice(5)))/6;for(let j=1;j<p.points.length;j++)ok(near(dist(p.points[j-1],p.points[j]),expected),'segment length');if(p.id.startsWith('branch'))ok(dist(p.points[0],stem.points[Number(p.id.match(/branch(\d+)/)[1])])<1e-8,'branch root');}
 for(const o of q.organs){const [a,b,c,d]=o.points;ok(nodes.some(p=>dist(p,a)<1e-8),'organ attached');ok(near(dist(a,b),dist(a,d))&&near(dist(c,b),dist(c,d)),'symmetric contour');ok(near((a[0]+c[0])/2,(b[0]+d[0])/2)&&near((a[1]+c[1])/2,(b[1]+d[1])/2),'center');}
 const other=plantGeometry(mode,input);ok(JSON.stringify(q)===JSON.stringify(other),'deterministic');q.paths[0].points[0][0]=999;ok(other.paths[0].points[0][0]===-30,'independent');}
for(const opts of [{length:0},{wind:2},{time:Infinity},{growth:-1},{seed:.5},{root:[NaN,0]}]){assert.throws(()=>plantGeometry('grass',opts),RangeError);n++;}assert.throws(()=>plantGeometry('unknown'),RangeError);n++;
console.log('Plant acceptance: '+n+' assertions PASS');
