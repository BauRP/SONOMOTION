// Original bounded analytical reference fields. Not a CFD, plasma or granular collision solver.
import {air,liquid} from './flow-and-forms.mjs';
import {atmosphere} from './actors-and-surfaces.mjs';
import {viscous,thermal,electric,granular} from './material-and-flex-motion.mjs';
import {cold} from './world-and-character-motion.mjs';
export const modes=Object.freeze(Object.fromEntries(Object.entries({
 air:['wind','gust','draft','eddy','whirl','tornado','jet','turbulence','updraft','shock'],
 atmosphere:['cloud','steam','evaporation','mirage','shimmer','funnel','aurora','meteor','ribbon'],
 liquid:['drop','jet','stream','waterfall','fountain','geyser','whirlpool','funnel','ripple','swell','surf','breaker','foam','bubble'],
 viscous:['lava','magma','resin','wax','honey','syrup','oil','gel','slime','mercury','metal','ferro'],
 cold:['ice','frost','rime','icicle','hail','glaze','pattern','needle','floe','chips','slush','avalanche'],
 thermal:['ember','brand','ashAir','ashBed','scale','cracks','char','melt','boil','evaporate','shimmer'],
 electric:['arc','corona','ball','filament','sphere','pulse','magnetic'],
 granular:['sand','dune','gravel','pebble','rubble','sawdust','shaving','pellet','grain','scree','slide']
}).map(([k,v])=>[k,Object.freeze(v)])));
const valid=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
function check(family,mode,time,level,seed){if(!Object.hasOwn(modes,family)||!modes[family].includes(mode)||!valid(time,-1000,1000)||!valid(level,0,1)||!Number.isInteger(seed)||Math.abs(seed)>10000)throw RangeError('effect field');}
export function effectField(family,mode,{time=0,level=.5,seed=0,resolution=24}={}){
 check(family,mode,time,level,seed);
 if(!['air','atmosphere','viscous','cold','thermal'].includes(family)||!Number.isInteger(resolution)||resolution<2||resolution>64)throw RangeError('field resolution');
 const stride=resolution+1,channels=family==='air'?2:family==='atmosphere'?8:family==='viscous'?7:family==='cold'?4:4,values=new Float64Array(stride*stride*channels);
 for(let y=0;y<stride;y++)for(let x=0;x<stride;x++){
 const u=x/resolution,v=y/resolution,i=(y*stride+x)*channels;
 let q,arr;
 if(family==='air')arr=air(mode,u*2-1,v*2-1,time);
 else if(family==='atmosphere'){q=atmosphere(mode,u,v,time,seed);arr=[q.alpha,...(q.offset??[0,0]),q.hue??0,q.head?.[0]??0,q.head?.[1]??0,q.hue===undefined?0:1,q.head===undefined?0:1];}
 else if(family==='viscous'){q=viscous(mode,u,v,time,level,level);arr=[...q.velocity,q.height,q.roughness,q.emission,q.viscosity,q.reflectivity];}
 else if(family==='cold'){q=cold(mode,u,v,time,seed);arr=[q.mask,...q.offset,q.roughness];}
 else{q=thermal(mode,u,v,time,level,seed);arr=[q.alpha,q.emission,...q.offset];}
 values.set(arr,i);}
 return {resolution,channels,values};
}
export function airStreamline(mode,{time=0,start=[0,0],steps=32,step=1/60}={}){
 check('air',mode,time,0,0);
 if(!Array.isArray(start)||start.length!==2||!Array.from(start).every(x=>valid(x,-1,1))||!Number.isInteger(steps)||steps<1||steps>256||!valid(step,.001,.05))throw RangeError('streamline');
 const points=[start.slice()];let [x,y]=start;
 for(let i=0;i<steps;i++){const t=time+i*step,a=air(mode,x,y,t),b=air(mode,x+a[0]*step/2,y+a[1]*step/2,t+step/2);x+=b[0]*step;y+=b[1]*step;if(Math.abs(x)>1||Math.abs(y)>1)break;points.push([x,y]);}
 return points;
}
export function effectPaths(family,mode,{time=0,level=.5,seed=0,count=32}={}){
 check(family,mode,time,level,seed);
 if(!['liquid','electric','granular'].includes(family)||!Number.isInteger(count)||count<2||count>256)throw RangeError('path count');
 if(family==='liquid'){const points=Array.from({length:count},(_,i)=>liquid(mode,i/(count-1),time,seed));return {paths:[{points,alpha:1}],particles:[]};}
 if(family==='electric'){const paths=Array.from({length:count},(_,i)=>{const q=electric(mode,time,seed+i,level);return {points:q.points,alpha:q.alpha};});return {paths,particles:[]};}
 return {paths:[],particles:Array.from({length:count},(_,i)=>granular(mode,seed+i,time,level))};
}
