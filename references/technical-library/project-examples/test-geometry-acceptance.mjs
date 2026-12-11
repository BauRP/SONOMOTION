import assert from 'node:assert/strict';
import {geometryModes,deformGrid,mergedContour,endlessGeometry,volumeGeometry,animateForm} from './geometry-kit.mjs';
import {mergedDrops} from './flow-and-forms.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++;},near=(a,b,e=1e-10)=>Math.abs(a-b)<=e,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function valid(q){ok(q.vertices.length===q.alpha.length,'length');for(let i=0;i<q.vertices.length;i++){ok(q.vertices[i].length===3&&q.vertices[i].every(Number.isFinite),'finite');ok(q.alpha[i]>=0&&q.alpha[i]<=1,'opacity');}for(const [a,b] of q.edges)ok(a!==b&&a>=0&&b>=0&&a<q.vertices.length&&b<q.vertices.length,'edge');}
for(const m of geometryModes.F37)for(const samples of [4,5,7,12,25,96])for(const t of [0,.125,1.25,4.999,5,20,999999]){
 const L=5,q=endlessGeometry(m,t,L,samples),stride=samples+1;valid(q);ok(q.vertices.length===L*stride,'layer size');
 for(const [i,j] of q.edges){ok(Math.floor(i/stride)===Math.floor(j/stride),'no cross layer');if(m==='corridor')ok(Math.sign(q.vertices[i][0])===Math.sign(q.vertices[j][0]),'separate sides');if(m==='frames')ok(near(q.vertices[i][0],q.vertices[j][0])||near(q.vertices[i][1],q.vertices[j][1]),'straight side');}
 for(let k=0;k<L;k++){const v=q.vertices.slice(k*stride,(k+1)*stride);if(m==='frames'){ok(v[0].every((x,i)=>near(x,v.at(-1)[i])),'closed frame');for(const sign of [[-1,-1],[1,-1],[1,1],[-1,1]])ok(v.some(p=>Math.sign(p[0])===sign[0]&&Math.sign(p[1])===sign[1]&&near(Math.abs(p[0]),Math.abs(p[1]))),'corner');}if(m==='corridor'){for(const side of [-1,1]){const z=v.filter(p=>Math.sign(p[0])===side);ok(near(z[0][1],-Math.abs(z[0][0])*.5)&&near(z.at(-1)[1],Math.abs(z[0][0])*.5),'full rail');}}}
 ok(eq(q,endlessGeometry(m,t,L,samples)),'seek determinism');
}
for(const m of geometryModes.F85.filter(m=>m!=='mergedDrops'))for(const steps of [4,5,7,12,25,64])for(const rings of [2,7,32]){
 const q=volumeGeometry(m,steps,rings);valid(q);ok(q.edges.length>0,'visible');
 if(m==='honeycomb'){const count=Math.max(steps,6)+1;for(let k=0;k<=rings;k++){const v=q.vertices.slice(k*count,(k+1)*count);ok(v[0].every((x,j)=>near(x,v.at(-1)[j])),'closed hexagon');for(let side=0;side<6;side++)ok(v.some(p=>near(p[0],Math.cos(side*Math.PI/3))&&near(p[1],Math.sin(side*Math.PI/3))),'hex corner');}}
 if(m==='torus')for(const [x,y,z] of q.vertices)ok(near(Math.hypot(Math.hypot(x,y)-1,z),.28),'torus tube');
 if(m==='sphere')for(const p of q.vertices)ok(near(Math.hypot(...p),1),'sphere radius');
 if(m==='wireframe')for(const [i,j] of q.edges)ok(q.vertices[i].filter((x,k)=>!near(x,q.vertices[j][k])).length===1,'cube straight edge');
}
for(const group of ['F36','F85'])for(const resolution of [4,5,13,32,63,96])for(const t of [0,.25,.5,.75,1]){
 const q=mergedContour(group,t,resolution);valid(q);for(const p of q.vertices){ok(p[2]===0,'plane');ok(Math.abs(mergedDrops(...p,.25+1.25*(1-t),group==='F36'?.35:.55))<=3*Math.SQRT2/resolution+1e-10,'SDF residual');}
}
const source=[[-16,16,-16],[0,0,0],[16,-16,16],[.2,.5,-.4]],target=source.map(p=>p.map(v=>-v)),copy=JSON.stringify(source);
for(const amount of [0,.2,.8])for(const t of [0,.125,.5,1,1000000]){
 for(const m of geometryModes.F36.filter(m=>m!=='merge')){const q=deformGrid(m,source,2,2,t,amount);valid(q);ok(q.edges.length===4,'topology');if(m==='twist')for(let i=0;i<4;i++)ok(near(Math.hypot(q.vertices[i][0],q.vertices[i][2]),Math.hypot(source[i][0],source[i][2])),'rotation radius');}
 for(const m of geometryModes.F86){const q=animateForm(m,source,t,{amount,target});valid(q);if(m==='rotate'||m==='precess')for(let i=0;i<4;i++)ok(near(Math.hypot(...q.vertices[i]),Math.hypot(...source[i])),'rigid radius');if(t>=1&&['merge','assemble'].includes(m))for(let i=0;i<4;i++)ok(q.vertices[i].every((x,j)=>near(x,target[i][j])),'target');if(m==='dissolve'&&t>=1)ok(q.alpha.every(x=>x===0),'fully dissolved');q.vertices[0][0]=99;ok(JSON.stringify(source)===copy,'owned result');}
}
for(const fn of [()=>deformGrid('wave',Array(4),2,2,0),()=>deformGrid('bend',source,2,3,0),()=>animateForm('merge',source,0,{target:[]}),()=>animateForm('rotate',source,-1),()=>volumeGeometry('sphere',3),()=>endlessGeometry('grid',0,33),()=>mergedContour('F85',0,97)]){let caught=false;try{fn();}catch(e){caught=e instanceof RangeError;}ok(caught,'invalid inputs');}
console.log('Geometry acceptance: '+n+' assertions PASS');
