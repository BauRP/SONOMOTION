import assert from 'node:assert/strict';
import {worldModes,roomGeometry,landscapeGeometry} from './world-kit.mjs';
import {interior,landscape} from './world-and-character-motion.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++;},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function mesh(q,d){ok(q.triangles.length%3===0,'triangles');for(const v of q.vertices)ok(v.length===d&&v.every(Number.isFinite),'finite coordinates');for(const i of q.triangles)ok(Number.isInteger(i)&&i>=0&&i<q.vertices.length,'indices');}
for(const m of worldModes.F54)for(const t of [0,.1,1,15,1e6])for(const level of [0,.4,1]){
 const q=roomGeometry(m,t,level),p=interior(m,t,level);ok(q.objects.length===p.boxes.length,'all objects');ok(new Set(q.objects.map(x=>x.name)).size===q.objects.length,'unique names');
 for(let i=0;i<q.objects.length;i++){const o=q.objects[i];mesh(o,3);ok(o.vertices.length===8&&o.triangles.length===36,'box faces');ok(eq(o.bounds,p.boxes[i].bounds),'source bounds');for(let a=0;a<3;a++){ok(Math.min(...o.vertices.map(v=>v[a]))===o.bounds[a],'lower bound');ok(Math.max(...o.vertices.map(v=>v[a]))===o.bounds[a]+o.bounds[a+3],'upper bound');}}
 for(const a of q.motion){ok(q.objects.some(o=>o.name===a.name),'target object');ok(a.pivot.every(Number.isFinite)&&Number.isFinite(a.angle),'motion pivot');}
 ok(eq(q,roomGeometry(m,t,level)),'seek stable');q.objects[0].vertices[0][0]=99;ok(roomGeometry(m,t,level).objects[0].vertices[0][0]!==99,'owned mesh');
}
for(const m of worldModes.F55)for(const t of [0,.1,1,15,1e6])for(const samples of [4,7,64,512]){
 const q=landscapeGeometry(m,t,{samples,seed:17});mesh(q.terrain,2);mesh(q.water,2);ok(q.terrain.vertices.length===2*(samples+1),'terrain count');
 for(let i=0;i<=samples;i++){const p=landscape(m,t,i/samples,17);ok(eq(q.terrain.vertices[2*i],[i/samples,p.terrain]),'terrain source');if(p.water!==null)ok(eq(q.waterline[i],[i/samples,p.water])&&q.reflection[i].strength===p.reflection,'water and reflection');else ok(q.waterline.length===0&&q.reflection.length===0,'no phantom water');}
 ok(new Set(q.objects.map(o=>o.id)).size===q.objects.length,'object IDs');for(const o of q.objects)ok([o.x,o.y,o.height,o.bend].every(Number.isFinite),'pose');ok(eq(q,landscapeGeometry(m,t,{samples,seed:17})),'seek stable');
}
for(const f of [()=>roomGeometry('unknown',0),()=>roomGeometry('studio',0,2),()=>landscapeGeometry('lake',NaN),()=>landscapeGeometry('pier',0,{samples:513})]){let caught=false;try{f();}catch(e){caught=e instanceof RangeError;}ok(caught,'bad input');}
console.log('World kit: '+n+' assertions PASS');
