import assert from 'node:assert/strict';
import {modes,effectField,effectPaths,airStreamline} from './effect-field-kit.mjs';
import {air,liquid} from './flow-and-forms.mjs';
import {atmosphere} from './actors-and-surfaces.mjs';
import {viscous,thermal,electric,granular,softBody,transform} from './material-and-flex-motion.mjs';
import {cold} from './world-and-character-motion.mjs';
import {materialMesh,softModes,changeModes} from './material-mesh-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++},near=(a,b)=>Math.abs(a-b)<1e-9,vec=(a,b)=>a.length===b.length&&a.every((x,i)=>near(x,b[i]));
for(const family of ['air','atmosphere','viscous','cold','thermal'])for(const mode of modes[family])for(const time of [-999,-.5,0,.25,1,999])for(const level of [0,.4,1])for(const seed of [-3,0,7])for(const resolution of [2,7,24]){
 const f=effectField(family,mode,{time,level,seed,resolution});
 for(let y=0;y<=resolution;y++)for(let x=0;x<=resolution;x++){const u=x/resolution,v=y/resolution,k=(y*(resolution+1)+x)*f.channels;let expected,q;
 if(family==='air')expected=air(mode,2*u-1,2*v-1,time);
 if(family==='atmosphere'){q=atmosphere(mode,u,v,time,seed);expected=[q.alpha,...(q.offset??[0,0]),q.hue??0,q.head?.[0]??0,q.head?.[1]??0,+(q.hue!==undefined),+(q.head!==undefined)];}
 if(family==='viscous'){q=viscous(mode,u,v,time,level,level);expected=[...q.velocity,q.height,q.roughness,q.emission,q.viscosity,q.reflectivity];}
 if(family==='cold'){q=cold(mode,u,v,time,seed);expected=[q.mask,...q.offset,q.roughness];}
 if(family==='thermal'){q=thermal(mode,u,v,time,level,seed);expected=[q.alpha,q.emission,...q.offset];}
 ok(vec(f.values.subarray(k,k+f.channels),expected),'field exact');}
 const z=effectField(family,mode,{time,level,seed,resolution});f.values[0]=1234;ok(z.values[0]!==1234,'field independent');
}
for(const mode of modes.air)for(const time of [-1,0,1,5])for(const start of [[0,0],[-.7,.5],[1,1]])for(const step of [.001,.015,.05]){
 const p=airStreamline(mode,{time,start,step,steps:64});ok(vec(p[0],start),'streamline origin');for(let i=1;i<p.length;i++){const [x,y]=p[i-1],t=time+(i-1)*step,k=air(mode,x,y,t),q=air(mode,x+k[0]*step/2,y+k[1]*step/2,t+step/2);ok(vec(p[i],[x+step*q[0],y+step*q[1]])&&p[i].every(v=>Math.abs(v)<=1),'RK2');}}
for(const family of ['liquid','electric','granular'])for(const mode of modes[family])for(const time of [-10,0,.37,7])for(const level of [0,.5,1])for(const count of [2,17,64]){
 const q=effectPaths(family,mode,{time,level,seed:3,count});if(family==='liquid')for(let i=0;i<count;i++)ok(vec(q.paths[0].points[i],liquid(mode,i/(count-1),time,3)),'liquid sample');
 else if(family==='electric')for(let i=0;i<count;i++){const a=electric(mode,time,3+i,level);ok(near(q.paths[i].alpha,a.alpha)&&q.paths[i].points.every((p,j)=>vec(p,a.points[j])),'electric path');}
 else for(let i=0;i<count;i++){const a=granular(mode,3+i,time,level);ok(vec(q.particles[i].position,a.position)&&vec(q.particles[i].velocity,a.velocity)&&near(q.particles[i].radius,a.radius)&&near(q.particles[i].angle,a.angle),'granular state');}}
for(const mode of [...softModes,...changeModes])for(const time of [-10000,-.1,0,.5,1,10000])for(const amount of [0,.3,1])for(const resolution of [2,9,64]){
 const q=materialMesh(mode,{time,amount,resolution}),r=materialMesh(mode,{time,amount,resolution,size:3,origin:[-1,2,-3]}),stride=resolution+1,edges=new Map();
 ok(q.points.length===stride*stride&&q.triangles.length===2*resolution*resolution,'mesh counts');
 for(let i=0;i<q.points.length;i++){ok(vec(r.points[i],q.points[i].map((x,k)=>3*x+[-1,2,-3][k])),'mesh scaling');ok(JSON.stringify(q.attributes[i])===JSON.stringify(r.attributes[i]),'mesh attributes');const a=q.attributes[i];ok(a.mask>=0&&a.mask<=1&&(a.roughness===null||a.roughness>=0&&a.roughness<=1),'attribute ranges');}
 for(const t of q.triangles){ok(new Set(t).size===3&&t.every(i=>Number.isInteger(i)&&i>=0&&i<q.points.length),'valid triangle');for(let j=0;j<3;j++){const a=t[j],b=t[(j+1)%3],k=Math.min(a,b)+':'+Math.max(a,b);edges.set(k,(edges.get(k)??0)+1);}}
 ok([...edges.values()].every(v=>v===1||v===2)&&[...edges.values()].filter(v=>v===1).length===4*resolution,'manifold boundary');ok(q.points.length-edges.size+q.triangles.length===1,'disk Euler characteristic');}
for(const f of [()=>effectField('air','wind',{resolution:65}),()=>effectField('liquid','jet'),()=>effectField('air','wind',{seed:1.1}),()=>effectPaths('electric','arc',{count:257}),()=>airStreamline('wind',{start:[,0]}),()=>materialMesh('jelly',{time:Infinity})]){assert.throws(f,RangeError);n++;}
console.log('Effect fields and material mesh acceptance: '+n+' assertions PASS');
