import assert from 'node:assert/strict';
import {strandGeometry,fabricGeometry,strandModes,fabricModes} from './textile-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++},near=(a,b)=>Math.abs(a-b)<1e-8,dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const lens={strand:.32,curl:.3,bang:.18,braid:.5,tail:.48,beard:.15,moustache:.11,mane:.42,fur:.065,feather:.26,wing:.55};
for(const mode of strandModes)for(const size of [.001,.2,1,10])for(const time of [-10,0,1,100])for(const wind of [-1,0,1])for(const segments of [2,16,64]){
 const o={root:[2,3,4],size,time,wind,segments},q=strandGeometry(mode,o),r=strandGeometry(mode,{...o,root:[0,0,0]});
 for(let i=0;i<q.paths.length;i++){const p=q.paths[i];ok(p.points.length===segments+1&&p.width>0,'strand');for(let j=0;j<p.points.length;j++){ok(p.points[j].every((v,k)=>near(v-r.paths[i].points[j][k],o.root[k])),'translation');if(j)ok(near(dist(p.points[j],p.points[j-1]),lens[mode]*size/segments),'fixed length');}}
 if(mode==='braid')ok(q.paths.length===3&&q.paths.every(p=>dist(p.points[0],o.root)<1e-8),'braid anchors');
}
for(const mode of fabricModes)for(const size of [.001,.2,1,10])for(const time of [-10,0,1,100])for(const wind of [0,.4,1])for(const columns of [3,8,16]){
 const o={root:[2,3,4],size,time,wind,columns,rows:5},q=fabricGeometry(mode,o),r=fabricGeometry(mode,{...o,time:time+1,wind:1-wind});
 ok(q.points.length>0&&q.edges.length>0&&new Set(q.pins).size===q.pins.length,'mesh topology');for(const i of q.pins)ok(dist(q.points[i],r.points[i])<1e-8&&q.points[i][2]===4,'stable pin');
 for(const e of [...q.edges,...q.triangles])ok(new Set(e).size===e.length&&e.every(i=>Number.isInteger(i)&&i>=0&&i<q.points.length),'indices');
 if(mode==='web')ok(q.points.length===1+columns*5&&q.triangles.length===0,'single center');if(['cord','rope','chain','cable'].includes(mode))ok(q.points.length===columns+1&&q.pins.length===2,'rope endpoints');
 if(mode==='net')ok(q.triangles.length===0,'open net');
}
for(const f of [()=>strandGeometry('curl',{segments:1}),()=>fabricGeometry('web',{columns:0}),()=>strandGeometry('wing',{wind:2}),()=>fabricGeometry('flag',{root:[,0,0]})]){assert.throws(f,RangeError);n++;}console.log('Textile kit: '+n+' assertions PASS');
