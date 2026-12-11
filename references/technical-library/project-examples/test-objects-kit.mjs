import assert from 'node:assert/strict';
import {instrumentGeometry,spaceGeometry,instrumentModes,spaceModes} from './objects-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++},near=(a,b)=>Math.abs(a-b)<1e-8,dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
for(const mode of instrumentModes)for(const size of [.001,.2,1,10])for(const time of [-30,0,.13,1,100])for(const beat of [0,.3,1])for(const samples of [8,24,64]){
 const o={root:[2,3,4],size,time,beat,samples},q=instrumentGeometry(mode,o),r=instrumentGeometry(mode,{...o,root:[0,0,0]});
 ok(q.paths.length+q.surfaces.length+q.parts.length>0,'geometry');for(const key of ['paths','surfaces'])for(let i=0;i<q[key].length;i++)for(let j=0;j<q[key][i].points.length;j++)ok(q[key][i].points[j].every((v,k)=>near(v-r[key][i].points[j][k],o.root[k])),'translation');
 for(const s of q.surfaces){ok(s.points.length===1+8*samples,'radial mesh');for(const t of s.triangles)ok(new Set(t).size===3&&t.every(i=>i>=0&&i<s.points.length),'indices');if(mode!=='cymbal')for(const v of s.points.slice(-samples))ok(v[2]===4,'fixed rim');}
 if(mode==='string')ok(dist(q.paths[0].points[0],o.root)<1e-8&&dist(q.paths[0].points.at(-1),[2+size,3,4])<1e-8,'string anchors');
 if(mode==='meter')ok(near(dist(...q.paths[0].points),size*.45),'needle length');
}
for(const mode of spaceModes)for(const size of [.001,.2,1,10])for(const time of [-30,0,.13,1,100])for(const seed of [-3,0,31])for(const count of [8,24,64]){
 const o={root:[2,3,4],size,time,seed,count},q=spaceGeometry(mode,o),r=spaceGeometry(mode,{...o,root:[0,0,0]});ok(q.paths.length+q.particles.length>0,'geometry');for(let i=0;i<q.particles.length;i++){const a=q.particles[i],b=r.particles[i];ok(a.point.every((v,k)=>near(v-b.point[k],o.root[k]))&&a.alpha>=0&&a.alpha<=1&&a.radius>0,'particle');}for(let i=0;i<q.paths.length;i++){const p=q.paths[i];ok(p.alpha>=0&&p.alpha<=1,'opacity');for(let j=0;j<p.points.length;j++)ok(p.points[j].every((v,k)=>near(v-r.paths[i].points[j][k],o.root[k])),'path translation');}
 if(mode==='constellation')ok(q.particles.length===6&&q.paths.length===5,'constellation');
 if(mode==='ring')ok(q.paths[0].points.length===count,'ring');
}
for(const fn of [()=>instrumentGeometry('string',{samples:0}),()=>spaceGeometry('star',{seed:1.1}),()=>instrumentGeometry('key',{beat:2}),()=>spaceGeometry('ring',{root:[0,,0]})]){assert.throws(fn,RangeError);n++;}
console.log('Objects kit: '+n+' assertions PASS');
