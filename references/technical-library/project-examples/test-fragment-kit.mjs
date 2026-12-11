import assert from 'node:assert/strict';
import {fractureModes,fragmentGeometry} from './fragment-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++;},near=(a,b)=>Math.abs(a-b)<1e-9;
const parts=Array.from({length:32},(_,i)=>({id:'part-'+i,polygon:[[i*.03,0],[i*.03+.02,0],[i*.03+.01,.03]],target:[i*.02,.5],depth:i*.01})),saved=JSON.stringify(parts);
for(const mode of Object.values(fractureModes).flat())for(const p of [0,.1,.25,.5,.9,1])for(const strength of [0,.5,1,2]){
 const q=fragmentGeometry(mode,parts,p,{strength}),r=fragmentGeometry(mode,parts,p,{strength});ok(JSON.stringify(q)===JSON.stringify(r),'absolute time');
 for(let j=0;j<q.length;j++){const f=q[j],g=parts[j];ok(f.id===g.id&&f.vertices.length===g.polygon.length,'independent topology');ok(f.edges.every(([a,b],i)=>a===i&&b===(i+1)%f.vertices.length),'closed polygon');ok(f.vertices.every(p=>p.every(Number.isFinite))&&Number.isFinite(f.depth),'finite');ok(f.opacity>=0&&f.opacity<=1&&f.scale>0,'range');
 if(p===0||strength===0)ok(JSON.stringify(f.vertices)===JSON.stringify(g.polygon),'identity');
 const before=Math.hypot(g.polygon[1][0]-g.polygon[0][0],g.polygon[1][1]-g.polygon[0][1]),after=Math.hypot(f.vertices[1][0]-f.vertices[0][0],f.vertices[1][1]-f.vertices[0][1]);ok(near(after,before*f.scale),'rigid scale');
 if(p===1&&strength===1&&['disassemble','restore','magnet'].includes(mode))ok(f.center.every((v,i)=>near(v,g.target[i])),'target reached');
 f.vertices[0][0]=999;ok(r[j].vertices[0][0]!==999,'owned output');
 }ok(JSON.stringify(parts)===saved,'input unchanged');
}
for(const f of [()=>fragmentGeometry('glass',[parts[0],parts[0]],.1),()=>fragmentGeometry('glass',Array(1),.1),()=>fragmentGeometry('glass',parts,1.1),()=>fragmentGeometry('glass',parts,.5,{direction:[0,0]}),()=>fragmentGeometry('glass',[{id:'x',polygon:[[0,0],[1,0],[NaN,0]]}],.5)]){let caught=false;try{f()}catch(e){caught=e instanceof RangeError;}ok(caught,'invalid');}
console.log('Fragment kit: '+n+' assertions PASS');
