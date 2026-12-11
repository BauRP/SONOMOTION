import assert from 'node:assert/strict';
import {worldModes,roomGeometry,landscapeGeometry} from './world-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++;},near=(a,b)=>Math.abs(a-b)<1e-9,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
for(const mode of worldModes.F54)for(const t of [0,.125,1,27,1e6])for(const level of [0,.15,.8,1]){
 const q=roomGeometry(mode,t,level);ok(q.objects.length>=8,'complete room');
 for(const o of q.objects){
  const center=o.bounds.slice(0,3).map((v,i)=>v+o.bounds[i+3]/2),m=q.motion.find(a=>a.name===o.name);
  for(let i=0;i<o.triangles.length;i+=3){const [a,b,c]=o.triangles.slice(i,i+3).map(j=>o.vertices[j]);ok(dot(cross(sub(b,a),sub(c,a)),sub(a,center))>0,'outward normal');}
  for(let i=0;i<8;i++){ok(o.posed[i].every(Number.isFinite),'finite posed');ok(near(Math.hypot(...sub(o.posed[i],center)),Math.hypot(...sub(o.vertices[i],center))),'rigid radius');if(!m)ok(eq(o.posed[i],o.vertices[i]),'static unchanged');else{const [x,y,z]=sub(o.vertices[i],m.pivot),[X,Y,Z]=sub(o.posed[i],m.pivot);ok(near(X,x*Math.cos(m.angle)-y*Math.sin(m.angle))&&near(Y,x*Math.sin(m.angle)+y*Math.cos(m.angle))&&near(Z,z),'actual pivot');}}
 }
 ok(eq(q,roomGeometry(mode,t,level)),'absolute seek');q.objects[0].posed[0][0]=99;ok(roomGeometry(mode,t,level).objects[0].posed[0][0]!==99,'independent output');
}
for(const mode of worldModes.F55)for(const samples of [4,5,31,128,512])for(const t of [0,.001,1,15,1e6]){
 const q=landscapeGeometry(mode,t,{samples,seed:123}),b=landscapeGeometry(mode,Math.min(1e6,t+.01),{samples,seed:123});ok(eq(q.objects.map(o=>o.id),b.objects.map(o=>o.id)),'stable IDs');
 for(const mesh of [q.terrain,q.water]){const k=mesh.vertices.length/2;ok(mesh.triangles.length===Math.max(0,k-1)*6,'strip topology');for(let i=0;i<mesh.vertices.length;i+=2){const [x,y]=mesh.vertices[i];ok(x>=0&&x<=1&&y>=0&&y<=1,'normalized');ok(eq(mesh.vertices[i+1],[x,1]),'baseline');}}
 for(const r of q.reflection){ok(r.reflectedY>=r.y&&r.reflectedY<=1,'clip reflection');ok(r.visible===(r.sourceY<r.y),'above water source');ok(near(r.reflectedY,Math.min(1,Math.max(r.y,2*r.y-r.sourceY))),'reflection mirror');}
 ok(eq(q,landscapeGeometry(mode,t,{samples,seed:123})),'seek stability');
}
console.log('World acceptance: '+n+' assertions PASS');
