import assert from 'node:assert/strict';
import * as funcs from './actors-and-surfaces.mjs';
function checks(assert,f,specs){let n=0;const ok=(x,m)=>{assert.ok(x,m);n++},near=(a,b)=>ok(Math.abs(a-b)<1e-8,`${a} != ${b}`),finite=x=>typeof x==="number"?Number.isFinite(x):typeof x==="boolean"?true:Array.isArray(x)?x.every(finite):Object.values(x).every(finite);
 for(const [id,[fn,ks]] of Object.entries(specs))for(const k of ks)for(let i=0;i<=32;i++){const t=i/16,x=i/32;const run=()=>fn==="gait"?f.gait(k,t,i%2):fn==="handAction"?f.handAction(k,t,i%2?1:-1):fn==="animalMotion"?f.animalMotion(k,t,i,[0,0],[.5,0],[{position:[.1,.2],velocity:[.2,.3]}]):fn==="surfaceMark"?f.surfaceMark(k,x,.4,{time:t}):fn==="mechanism"?f.mechanism(k,t,x,x):fn==="fracture"?f.fracture(k,[.2,.3],t,i,[.7,.8]):fn==="drawing"?f.drawing(k,x,.4,t):f.atmosphere(k,x,.4,t);const a=run(),b=run();ok(finite(a),id+k);ok(JSON.stringify(a)===JSON.stringify(b),"deterministic "+id+k)}
 for(let i=0;i<=100;i++){const t=i/100;for(const side of [0,1]){const a=f.gait("walk",t,side);ok(a.foot[1]>=-1e-12,"ground");if(a.contact)near(a.foot[1],0)}
 near(f.gait("stop",1,0).rootSpeed,0);near(f.handAction("clap",t,1).palm[0],-f.handAction("clap",t,-1).palm[0]);
 const v=f.animalMotion("flock",t,0,[0,0],[.8,0],[{position:[.1,.1],velocity:[0,.5]}]).velocity;ok(Math.hypot(...v)<=1+1e-9,"bounded steering");
 const g=f.mechanism("gear",t);near(g.driver*12+g.driven*20,0);
 const p=f.mechanism("piston",t);near(Math.hypot(p.position-p.crank[0],p.crank[1]),.7);
 const end=f.fracture("magnet",[.2,.3],1,i,[.7,.8]);near(end.point[0],.7);near(end.point[1],.8);
 ok(f.surfaceMark("wet",.5,.5,{time:2})<f.surfaceMark("wet",.5,.5,{time:0}),"drying");
 ok(f.drawing("frames",.2,.3,t).time<=t+1e-12,"quantized time");
 const a=f.atmosphere("meteor",.2,.3,t);ok(a.alpha>=0&&a.alpha<=1,"meteor mask")
 }
 return n}
const specs={"F38":["gait",["walk","brisk","run","backward","sidestep","turn","redirect","stop"]],"F41":["handAction",["mic","regrip","key","knob","drum","string","clap"]],"F44":["animalMotion",["quadruped","tail","flap","glide","flock","fish","butterfly","firefly"]],"F49":["surfaceMark",["scratch","fingerprint","dust","peel","drip","crack","shoe","wet"]],"F51":["mechanism",["gear","piston","pendulum","fan","cable","pipe","flask","panel","truss"]],"F52":["fracture",["glass","stone","edge","disassemble","panels","magnet","restore"]],"F60":["drawing",["cel","frames","outline","hatch","watercolor","halftone","cutout","silhouette"]],"F65":["atmosphere",["cloud","steam","evaporation","mirage","shimmer","funnel","aurora","meteor","ribbon"]]};
console.log('actors-and-surfaces assertions:',checks(assert,funcs,specs));
