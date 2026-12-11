// Original sample geometry for instrument motion and space; not sound synthesis or astronomy simulation.
import {instrument} from './atmosphere-and-motion.mjs';
import {space} from './world-and-character-motion.mjs';
export const instrumentModes=Object.freeze(['string','fork','bell','cymbal','drum','key','bellows','speaker','vinyl','reel','tape','meter']);
export const spaceModes=Object.freeze(['star','constellation','comet','asteroid','meteor','ring','nebula','galaxy','pulsar','prominence','solarWind','disk']);
const n=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b,pt=p=>Array.isArray(p)&&p.length===3&&Array.from(p).every(x=>n(x,-100,100));
const tau=2*Math.PI;
export function instrumentGeometry(mode,{root=[0,0,0],size=1,time=0,beat=0,samples=24}={}){
 if(!instrumentModes.includes(mode)||!pt(root)||!n(size,.001,10)||!n(time,-1e5,1e5)||!n(beat,0,1)||!Number.isInteger(samples)||samples<8||samples>128)throw RangeError('instrument');
 const paths=[],surfaces=[],parts=[],q=instrument(mode,time,.5,beat),map=p=>p.map((x,i)=>root[i]+size*x),path=(id,points)=>paths.push({id,points:points.map(map)}),sample=(f,count=samples+1)=>Array.from({length:count},(_,i)=>f(i/(count-1)));
 const ring=(id,r,z,angle=0)=>path(id,Array.from({length:samples},(_,i)=>[r*Math.cos(tau*i/samples+angle),r*Math.sin(tau*i/samples+angle),z]));
 if(mode==='string')path('string',sample(u=>[u,0,u===0||u===1?0:instrument(mode,time,u,beat).offset]));
 if(mode==='fork'){path('stem',[[0,0,0],[0,.45,0]]);for(const side of [-1,1])path('prong'+side,sample(u=>[side*.13+(side<0?q.left:q.right)*u*u,.45+u*.55,0]));}
 if(mode==='bell'){const a=q.angle;path('bell',sample(u=>{const x=(u-.5)*.7,y=.5+.25*Math.cos((u-.5)*Math.PI);return [x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),0];}));path('clapper',[[0,0,0],[-.65*Math.sin(a),.65*Math.cos(a),0]]);}
 if(['cymbal','drum','speaker'].includes(mode)){const points=[map([0,0,instrument(mode,time,0,beat).height??instrument(mode,time,0,beat).depth])],triangles=[],rings=8;for(let j=1;j<=rings;j++)for(let i=0;i<samples;i++){const u=j/rings,a=tau*i/samples,z=instrument(mode,time,u,beat);points.push(map([u*.5*Math.cos(a),u*.5*Math.sin(a),z.height??z.depth]));}
 for(let i=0;i<samples;i++)triangles.push([0,1+i,1+(i+1)%samples]);for(let j=0;j<rings-1;j++)for(let i=0;i<samples;i++){const a=1+j*samples+i,b=1+j*samples+(i+1)%samples;triangles.push([a,b,a+samples],[b,b+samples,a+samples]);}surfaces.push({id:mode,points,triangles});}
 if(mode==='key')parts.push({id:'key',center:map([0,-q.depth,0]),angle:0});
 if(mode==='bellows'){path('upper',sample(u=>[(u-.5)*q.width,.2+(Math.round(u*samples)%2)*.04,0]));path('lower',sample(u=>[(u-.5)*q.width,-.2-(Math.round(u*samples)%2)*.04,0]));}
 if(mode==='vinyl'||mode==='reel'){for(const r of [.1,.28,.48])ring('ring'+r,r,0,q.angle);path('marker',[[0,0,0],[.48*Math.cos(q.angle),.48*Math.sin(q.angle),0]]);}
 if(mode==='tape')path('tape',sample(u=>[u,.02*Math.sin(tau*(u+q.offset)),0]));
 if(mode==='meter')path('needle',[[0,0,0],[.45*Math.sin(q.angle),-.45*Math.cos(q.angle),0]]);
 return {paths,surfaces,parts};
}
export function spaceGeometry(mode,{root=[0,0,0],size=1,time=0,seed=0,count=32}={}){
 if(!spaceModes.includes(mode)||!pt(root)||!n(size,.001,10)||!n(time,-1e5,1e5)||!Number.isInteger(seed)||Math.abs(seed)>10000||!Number.isInteger(count)||count<8||count>128)throw RangeError('space');
 const paths=[],particles=[],map=p=>[root[0]+size*p[0],root[1]+size*p[1],root[2]+size*(p[2]??0)],path=(id,points,alpha=1)=>paths.push({id,points:points.map(map),alpha}),particle=(id,q)=>particles.push({id,point:map(q.point),alpha:q.alpha??1,radius:size*(q.radius??.004)});
 if(mode==='constellation'){const q=space(mode,time,seed);q.points.forEach((point,i)=>particle(i,{point,alpha:q.alpha}));for(let i=0;i<q.edges.length;i++)path(i,q.edges[i].map(j=>q.points[j]),q.alpha);}
 else if(mode==='comet'||mode==='meteor'){for(let i=0;i<(mode==='comet'?1:count);i++){const q=space(mode,time,seed+i);particle(i,q);path(i,mode==='comet'?[q.point,...q.tail]:[q.tail,q.point],q.alpha);}}
 else if(mode==='ring'||mode==='prominence'){const points=Array.from({length:count},(_,i)=>space(mode,time,seed,i/(mode==='ring'?count:count-1)).point);path(0,points,space(mode,time,seed,0).alpha);}
 else if(mode==='pulsar'){const q=space(mode,time,seed);for(const side of [-1,1])path(side,[[0,0],[side*.5*q.beam[0],side*.5*q.beam[1]]],q.alpha);particle(0,{point:[0,0],radius:.025});}
 else for(let i=0;i<count;i++)particle(i,space(mode,time,seed+i,i/(count-1)));
 return {paths,particles};
}
