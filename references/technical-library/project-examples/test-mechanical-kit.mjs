import assert from 'node:assert/strict';
import {mechanicalModes,mechanicalRig} from './mechanical-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++;},near=(a,b)=>Math.abs(a-b)<1e-9;
for(const mode of new Set(Object.values(mechanicalModes).flat()))for(const t of [0,.1,.25,.5,1,17,1e6])for(const level of [0,.5,1])for(const rate of [-1,0,1]){
 const anchors=[[.1,.2],[.9,.3]],path=[[0,0],[.1,0],[.1,1],[1,1]],q=mechanicalRig(mode,t,{level,rate,anchors,path}),r=mechanicalRig(mode,t,{level,rate,anchors,path});
 ok(JSON.stringify(q)===JSON.stringify(r),'absolute time');ok(q.vertices.every(p=>p.length===2&&p.every(Number.isFinite)),'finite geometry');
 for(const idx of [...q.edges,...q.faces])ok(idx.every(i=>Number.isInteger(i)&&i>=0&&i<q.vertices.length),'valid topology');
 ok(new Set(q.objects.map(x=>x.id)).size===q.objects.length,'stable unique IDs');
 if(mode==='gear')ok(near((q.objects[1].angle-Math.PI-Math.PI/20)*20+q.objects[0].angle*12,0)||Math.abs((q.objects[1].angle-Math.PI-Math.PI/20)*20+q.objects[0].angle*12)<1e-7,'gear ratio');
 if(mode==='piston')ok(near(Math.hypot(q.objects[1].position[0]-q.objects[0].position[0],q.objects[0].position[1]),.7),'rod length');
 if(mode==='pendulum')ok(near(Math.hypot(...q.objects[0].position),.7),'fixed length');
 if(mode==='cable'||mode==='spring')ok(q.vertices[0].every((v,i)=>near(v,anchors[0][i]))&&q.vertices.at(-1).every((v,i)=>near(v,anchors[1][i])),'anchors');
 if(mode==='flask')ok(q.faces.length===24&&q.vertices.length===30,'liquid mesh');
 if(mode==='conveyor'&&t===0)ok(near(q.objects[6].position[0],.1)&&near(q.objects[6].position[1],.9),'arc length');
 if(q.vertices.length){q.vertices[0][0]=999;ok(r.vertices[0][0]!==999,'independent');}
}
for(const f of [()=>mechanicalRig('piston',0,{radius:1,rod:.1}),()=>mechanicalRig('fan',NaN),()=>mechanicalRig('pipe',0,{path:Array(2)}),()=>mechanicalRig('gear',0,{teeth:[2,12]}),()=>mechanicalRig('spring',0,{anchors:[[0,0],[Infinity,0]]})]){let caught=false;try{f()}catch(e){caught=e instanceof RangeError;}ok(caught,'reject invalid');}
console.log('Mechanical kit: '+n+' assertions PASS');
