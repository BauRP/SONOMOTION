// Planar interaction reference: explicit contact targets, no inferred motion capture.
import {solveTwoBone} from './skeleton-kit.mjs';
export const handModes=Object.freeze(['mic','regrip','key','knob','drum','string','clap']);
const bounded=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
const pt=p=>Array.isArray(p)&&p.length===2&&Array.from(p).every(v=>bounded(v,-10,10));
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
const offset=(p,a,r)=>[p[0]+Math.cos(a)*r,p[1]+Math.sin(a)*r];
export function handInteraction(mode,{shoulder=[-1,0],otherShoulder=[1,0],target=[0,0],phase=0,upper=0.65,lower=0.65,palm=.12,side=1}={}){
 if(!handModes.includes(mode)||![shoulder,otherShoulder,target].every(pt)||!bounded(phase,0,1)||![upper,lower,palm].every(v=>bounded(v,.01,2))||![1,-1].includes(side))throw RangeError('hand interaction');
 const wave=Math.sin(Math.PI*phase),strike=smooth(Math.min(1,phase*2)),release=smooth(Math.max(0,phase*2-1)),pulse=strike*(1-release);
 let angle=0,pressure=0,grip=.7,point=target.slice();
 if(mode==='mic'){angle=-Math.PI/2;pressure=1;grip=.85;}
 if(mode==='regrip'){angle=-Math.PI/2+.55*Math.sin(2*Math.PI*phase);pressure=1-wave;grip=.85-.45*wave;}
 if(mode==='key'){angle=Math.PI/2;point[1]-=palm*(1-pulse);pressure=pulse;grip=.2;}
 if(mode==='knob'){angle=-Math.PI/3+2*Math.PI/3*smooth(phase);pressure=1;grip=.65;}
 if(mode==='drum'){angle=Math.PI/2;point[1]-=palm*3*(1-pulse);pressure=pulse;grip=.8;}
 if(mode==='string'){angle=0;point[0]+=palm*(2*phase-1);pressure=wave;grip=.35;}
 if(mode==='clap'){angle=0;point[0]-=palm*(1-pulse);pressure=pulse;grip=.08;}
 function arm(root,contact,a,bend){const desired=offset(contact,a+Math.PI,palm),ik=solveTwoBone(root,desired,upper,lower,bend),tip=offset(ik.end,a,palm);return {shoulder:root.slice(),elbow:ik.joint,wrist:ik.end,contact:tip,reachable:ik.reachable,fingers:Array.from({length:5},(_,i)=>{const base=offset(ik.end,a+Math.PI/2,(i-2)*palm*.22),length=palm*(i===0?.65:i===4?.72:1),heading=a+(i===0?-.65:(i-2)*.07);const points=[base];let q=base;for(let j=0;j<3;j++){q=offset(q,heading+bend*grip*(j+1)*.55,length*[.45,.33,.22][j]);points.push(q);}return {id:i,points};})};}
 const first=arm(shoulder,point,angle,side);
 const second=mode==='clap'?arm(otherShoulder,[target[0]+palm*(1-pulse),target[1]],Math.PI,-side):null;
 return {first,second,pressure,grip,requested:point,angle};
}
