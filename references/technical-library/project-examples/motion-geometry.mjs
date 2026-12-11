// Original reference-only motion algorithms. Normalized coordinates, seconds.
const TAU=2*Math.PI,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,Number.isFinite(x)?x:0)),lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const wrap=x=>x-Math.floor(x),rnd=i=>wrap(Math.sin(i*127.1+311.7)*43758.5453);
export function flowParticles(mode,time,count=64,seed=1){
 const n=Math.min(128,Math.max(0,Math.floor(count)||0)),t=Math.max(0,Number.isFinite(time)?time:0),phase=t%8;
 let p=Array.from({length:n},(_,i)=>({x:rnd(i+seed*991),y:rnd(i+seed*991+211),vx:0,vy:0}));
 // Fixed 60 Hz integration from seed; bounded replay for this standalone demonstration.
 const steps=Math.floor(phase*60),dt=1/60;
 for(let step=0;step<steps;step++){
  const prev=p.map(q=>({...q}));
  for(let i=0;i<n;i++){const q=prev[i],dx=.5-q.x,dy=.5-q.y,d=Math.max(.04,Math.hypot(dx,dy));let vx=0,vy=0;
   switch(mode){
    case 'jet':vx=.34;vy=.09* Math.sin(i*2.4);break;
    case 'spiral':vx=.8*dx-1.2*dy;vy=.8*dy+1.2*dx;break;
    case 'orbit':vx=-1.1*dy;vy=1.1*dx;break;
    case 'attract':vx=.35*dx/d;vy=.35*dy/d;break;
    case 'repel':vx=-.15*dx/(d*d);vy=-.15*dy/(d*d);break;
    case 'swarm':{let sx=0,sy=0,ax=0,ay=0,k=0;for(let j=0;j<n;j++){if(i===j)continue;const x=prev[j].x-q.x,y=prev[j].y-q.y,d2=x*x+y*y;if(d2<.045&&d2>1e-8){sx+=x;sy+=y;ax-=x/(d2+.01);ay-=y/(d2+.01);k++;}}vx=.4*dx+(k?.8*sx/k+.018*ax/k:0);vy=.4*dy+(k?.8*sy/k+.018*ay/k:0);break;}
    case 'wind':vx=.18+.1*Math.sin(q.y*TAU+step*dt);vy=.07*Math.sin(q.x*TAU-step*dt);break;
    default:throw Error('Unknown particle flow');
   }
   p[i]={x:wrap(q.x+clamp(vx,-1,1)*dt),y:wrap(q.y+clamp(vy,-1,1)*dt),vx,vy};
  }
 }
 return p;
}
// Sample an actual moving emitter (hand, vehicle, etc.) at absolute historical times.
export function trailGeometry(mode,time,emitter,samples=40){
 if(typeof emitter!=='function')throw Error('Emitter path required');
 const n=Math.max(2,Math.min(128,Math.floor(samples)||2)),duration=mode==='afterglow'?.35:1.2;
 const lanes=mode==='doubleHelix'||mode==='headlights'?2:1;
 return Array.from({length:lanes},(_,lane)=>Array.from({length:n},(_,i)=>{
  const age=i/(n-1)*duration,when=time-age,p=emitter(when),old=emitter(when-.001),dx=p[0]-old[0],dy=p[1]-old[1],len=Math.hypot(dx,dy),nx=len>1e-9?-dy/len:0,ny=len>1e-9?dx/len:1;
  let offset=0,width=.02,alpha=(1-i/(n-1))**2;
  switch(mode){
   case 'comet':width*=1.8*(1-i/(n-1));break;
   case 'stroke':width*=.5+.5*Math.sin(Math.PI*i/(n-1));break;
   case 'ribbon':width*=1.4;break;
   case 'doubleHelix':offset=.04*Math.cos(age*18+lane*Math.PI);break;
   case 'afterglow':width*=.8;alpha*=Math.exp(-age*6);break;
   case 'headlights':offset=(lane?1:-1)*.045;width*=.6;break;
   default:throw Error('Unknown trail');
  }
  return {x:p[0]+nx*offset,y:p[1]+ny*offset,width,alpha};
 }));
}
// Camera poses are actual eye/target/roll data for an existing 3D renderer.
export function cameraPose(mode,t,target=[0,0,0],beat=0){
 const f=ease(t/4),[x,y,z]=target,b=clamp(beat);let eye,look=[x,y,z],roll=0;
 switch(mode){
 case 'push':eye=[x,y+1,z+lerp(8,3,f)];break;
 case 'pull':eye=[x,y+1,z+lerp(3,8,f)];break;
 case 'orbit':eye=[x+5*Math.sin(t*.7),y+1.8,z+5*Math.cos(t*.7)];break;
 case 'follow':eye=[x+3,y+1.5,z+4];break;
 case 'flyover':eye=[x+lerp(-7,7,f),y+2,z+2];look=[x+lerp(-5,9,f),y,z];break;
 case 'beatAngle':eye=[x+5*Math.sin(b*.8),y+1.5,z+5*Math.cos(b*.8)];break;
 case 'handheld':eye=[x+.04*Math.sin(t*3.7),y+1+.04*Math.sin(t*5.1),z+5];roll=.008*Math.sin(t*2.7);break;
 default:throw Error('Unknown camera pose');
 }
 return {eye,target:look,roll};
}
