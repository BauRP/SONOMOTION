import assert from 'node:assert/strict';
import {geometryModes,deformGrid,mergedContour,endlessGeometry,volumeGeometry,animateForm} from './geometry-kit.mjs';
import {deform as surfaceDeform,endless} from './atmosphere-and-motion.mjs';
import {deform as formDeform,volume} from './flow-and-forms.mjs';
let checks=0;const ok=(v,m)=>{assert(v,m);checks++;},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),reject=f=>{try{f();return false;}catch(e){return e instanceof RangeError;}};
function validate(q){ok(q.vertices.length===q.alpha.length,'alpha size');for(let i=0;i<q.vertices.length;i++){ok(q.vertices[i].length===3&&q.vertices[i].every(Number.isFinite),'finite xyz');ok(q.alpha[i]>=0&&q.alpha[i]<=1,'alpha range');}for(const [a,b] of q.edges)ok(Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b>=0&&a<q.vertices.length&&b<q.vertices.length&&a!==b,'edge bounds');}
for(const [r,c] of [[1,1],[3,7],[7,3],[12,12]]){const source=Array.from({length:r*c},(_,i)=>[i%c/Math.max(1,c-1),Math.floor(i/c)/Math.max(1,r-1),.3*Math.sin(i)]),copy=JSON.stringify(source),target=source.map(p=>p.map(v=>v*.2));
 for(const m of geometryModes.F36.filter(m=>m!=='merge'))for(const t of [0,.5,1,3,17]){const q=deformGrid(m,source,r,c,t);validate(q);ok(q.edges.length===r*(c-1)+c*(r-1),'grid topology');for(let i=0;i<source.length;i++)ok(eq(q.vertices[i],surfaceDeform(m,source[i],t,.2)),'exact deformation');}
 for(const m of geometryModes.F86)for(const t of [0,.5,1,3,17]){const q=animateForm(m,source,t,{target});validate(q);for(let i=0;i<source.length;i++){const v=formDeform(m,source[i],t,.3,target[i],i);ok(eq(q.vertices[i],v.slice(0,3)),'exact motion');ok(q.alpha[i]===(m==='dissolve'?v[3]:1),'visibility');}if(t>=1&&['merge','assemble'].includes(m))for(let i=0;i<target.length;i++)ok(q.vertices[i].every((v,j)=>Math.abs(v-target[i][j])<1e-12),'target');}
 ok(JSON.stringify(source)===copy,'input unchanged');
}
for(const g of ['F36','F85'])for(const n of [12,32,64]){const a=mergedContour(g,0,n),b=mergedContour(g,1,n);validate(a);validate(b);ok(a.edges.length>0&&b.edges.length>0,'visible contours');ok(!eq(a,b),'merge motion');ok(eq(a,mergedContour(g,0,n)),'rewind');}
for(const m of geometryModes.F37)for(const t of [0,.25,2,5,31]){const q=endlessGeometry(m,t,8,24);validate(q);ok(q.vertices.length===8*25,'layer count');ok(eq(q,endlessGeometry(m,t,8,24)),'repeat');if(t===0)ok(q.alpha.slice(0,25).every(x=>x===0),'wrap fade');}
for(const m of geometryModes.F85.filter(m=>m!=='mergedDrops')){const q=volumeGeometry(m,24,12);validate(q);ok(q.edges.length>0,'visible paths');ok(eq(q,volumeGeometry(m,24,12)),'repeat');if(m==='wireframe')ok(q.edges.length===12*24,'cube edges');if(m==='doubleHelix')ok(q.edges.length===48,'separate strands');}
ok(reject(()=>deformGrid('stretch',[[0,0,0]],1,1,0,1)),'singularity excluded');ok(reject(()=>animateForm('merge',[[0,0,0]],0)),'target required');ok(reject(()=>endlessGeometry('tunnel',NaN)),'invalid time');ok(reject(()=>volumeGeometry('sphere',10000)),'budget');ok(reject(()=>mergedContour('F36',0,1000)),'budget');
console.log('Geometry kit: '+checks+' assertions PASS');
