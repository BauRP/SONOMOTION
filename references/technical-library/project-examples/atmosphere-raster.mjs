// SONOMOTION original standalone raster references, not runtime.
import {weather,pigment,liquid,reflection,retro,cosmos,burst} from './atmosphere-and-motion.mjs';
export const atmosphereModes={F11:['fireball','pressure','dust','shards','debris','distortion'],F18:['drizzle','rain','headlights','glass','flakes','graupel','blizzard','footprint'],F23:['ink','wash','paper','drip','brush','spray','mix','marble'],F24:['resin','wax','lava','metal','ferro','oil','bubble'],F29:['neon','moon','metal','window','thick','prism'],F56:['stars','nebula','galaxy','rings','asteroids','corona','prominence','meteor','eclipse'],F61:['grain','leak','jitter','vhs','crt','rgb','pixel','glitch']};
const clip=x=>Math.max(0,Math.min(1,x)),frac=x=>x-Math.floor(x),tau=2*Math.PI;
export function renderAtmosphere(group,mode,w,h,{time=1,seed=0,rgba}={}){
 if(!atmosphereModes[group]?.includes(mode)||!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||w*h>262144||!Number.isFinite(time)||Math.abs(time)>1e6||!Number.isFinite(seed)||Math.abs(seed)>1e9)throw RangeError('atmosphere inputs');
 const n=w*h,dx=Math.max(1,w-1),dy=Math.max(1,h-1),t=Math.max(0,time),out=new Uint8ClampedArray(n*4);
 const source=group==='F29'||group==='F61'||(group==='F11'&&mode==='distortion');
 if(source&&(!(rgba instanceof Uint8ClampedArray)||rgba.length!==n*4))throw RangeError('source RGBA required');
 const put=(i,col,a=1)=>{const k=i*4,alpha=Math.round(255*clip(a));if(!alpha)return;for(let j=0;j<3;j++)out[k+j]=col[j];out[k+3]=alpha;};
 const read=(x,y)=>4*(Math.round(clip(y)*(h-1))*w+Math.round(clip(x)*(w-1)));
 const sample=(i,x,y,a=1)=>{const k=read(x,y);put(i,[rgba[k],rgba[k+1],rgba[k+2]],a*rgba[k+3]/255);};
 const each=fn=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)fn(y*w+x,x/dx,y/dy);};
 const dot=(x,y,r,col,a=1)=>{const px=x*(w-1),py=y*(h-1),rr=Math.max(.8,r*Math.min(w,h));for(let j=Math.max(0,Math.floor(py-rr));j<=Math.min(h-1,Math.ceil(py+rr));j++)for(let i=Math.max(0,Math.floor(px-rr));i<=Math.min(w-1,Math.ceil(px+rr));i++){const d=Math.hypot(i-px,j-py)/rr;if(d<=1){const index=j*w+i;if(Math.round(255*clip(a*(1-d*.5)))>=out[index*4+3])put(index,col,a*(1-d*.5));}}};
 const line=(x,y,X,Y,col,a=1,r=.004)=>{const steps=Math.max(1,Math.min(2048,Math.ceil(Math.hypot((X-x)*w,(Y-y)*h))));for(let i=0;i<=steps;i++)dot(x+(X-x)*i/steps,y+(Y-y)*i/steps,r,col,a);};
 const rgb=q=>q.map(v=>255*clip(v));
 if(group==='F11'){
  const phase=Math.min(t,5),hot=[255,135,48];
  if(mode==='distortion')each((i,x,y)=>{const a=Math.atan2(y-.5,x-.5),r=Math.hypot(x-.5,y-.5),q=burst(mode,phase,frac(a/tau),seed),d=q.displacement*Math.exp(-Math.pow((r-q.radius)*22,2));sample(i,x+d*Math.cos(a),y+d*Math.sin(a));});
  else if(mode==='fireball'||mode==='pressure')each((i,x,y)=>{const a=Math.atan2(y-.5,x-.5),r=Math.hypot(x-.5,y-.5),q=burst(mode,phase,frac(a/tau),seed);put(i,hot,mode==='pressure'?q.alpha*Math.exp(-Math.pow((r-q.radius)/Math.max(.004,q.width),2)):q.alpha*clip((q.radius*q.edge-r)*20));});
  else for(let j=0;j<80;j++){const q=burst(mode,phase,frac(j*.6180339),seed+j),a=q.alpha??Math.exp(-phase);if(mode==='shards')line(q.x,q.y,q.x+.025*Math.cos(q.rotation),q.y+.025*Math.sin(q.rotation),hot,a);else dot(q.x,q.y,mode==='dust'?.025:.009,mode==='dust'?[166,145,120]:hot,a);}
 }else if(group==='F18'){
  for(let j=0;j<100;j++){const q=weather(mode,t,frac(j*.6180339),seed+j),col=[198,225,250];if(mode==='footprint'){if(j<8)dot(q.x,q.y,.025,col,q.alpha*.65);}else if(q.radius)dot(q.x,q.y,q.radius,col,.85);else line(q.x,q.y,q.x-(q.angle??(mode==='blizzard'?.7:.03))*q.length,q.y-q.length,col,q.alpha??.55,.003);}
 }else if(group==='F23'){
  each((i,x,y)=>{const q=pigment(mode,x,y,t,seed);put(i,q.color?rgb(q.color):[72,47+80*(q.grain??.3),176],q.alpha??1);});
 }else if(group==='F24'){
  each((i,x,y)=>{const q=liquid(mode,x,y,t,seed);if(mode==='resin'||mode==='wax'){const [u,v]=q.flow,alpha=clip((.19-Math.abs(u-.5-.12*Math.sin(v*10)))*12)*clip((1-v)*4);put(i,mode==='wax'?[255,205,120]:[192,104,43],alpha*(q.solid??.85));}else if(mode==='lava')put(i,[35+220*q.heat,24+100*q.heat,28+12*q.crust],1);else if(mode==='metal'){const [a,b]=q.normal,k=clip(.52+2*a+2*b);put(i,[110+140*k,120+130*k,142+110*k]);}else if(mode==='ferro')put(i,[38+180*q.height,43+150*q.height,66+160*q.height],clip(q.height*8));else put(i,rgb(q.color),q.alpha);});
 }else if(group==='F29'){
  each((i,x,y)=>{if(mode==='prism'){const dirs=reflection(mode,x,y,t,[.5,-Math.sqrt(.75)],[0,1]),k=dirs.map(d=>read(x+.25*d[0],y+.25*d[1]));const a=Math.max(...k.map(v=>rgba[v+3]));put(i,k.map((v,j)=>rgba[v+3]?rgba[v+j]:0),a/255);}else{const q=reflection(mode,x,y,t);sample(i,...q.uv,q.alpha);}});
 }else if(group==='F56'){
  if(mode==='asteroids'||mode==='prominence'){for(let j=0;j<100;j++){const a=j*tau/100,q=cosmos(mode,.5+.4*Math.cos(a),.5+.4*Math.sin(a),t,seed+j);dot(q.x,q.y,q.radius??.007,mode==='asteroids'?[184,173,164]:[255,110,35],.85);}}
  else if(mode==='meteor'){for(let j=0;j<8;j++){const q=cosmos(mode,0,0,t,seed+j);line(q.x,q.y,q.x-q.tail,q.y-q.tail*.6,[220,234,255],q.alpha);}}
  else each((i,x,y)=>{const q=cosmos(mode,x,y,t,seed);put(i,q.color?rgb(q.color):mode==='corona'?[255,155,45]:[180,208,255],q.alpha);});
 }else{
  each((i,x,y)=>{const q=retro(mode,x,y,t,seed);if(mode==='rgb'){const k=q.uv.map(v=>read(...v));put(i,k.map((v,j)=>rgba[v+3]?rgba[v+j]:0),Math.max(...k.map(v=>rgba[v+3]))/255);}else if(q.uv)sample(i,...q.uv);else{const k=i*4,b=q.brightness??1,a=q.alpha??0;put(i,[0,1,2].map(j=>rgba[k+j]*b*(1-a)+(q.color?.[j]??0)*255*a),rgba[k+3]/255);}});
 }
 return out;
}
