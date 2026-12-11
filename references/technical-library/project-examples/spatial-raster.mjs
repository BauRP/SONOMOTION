// Standalone particle and camera reference renderer; no production imports.
import {flowParticles,cameraPose} from './motion-geometry.mjs';
export const spatialModes={F31:['jet','spiral','orbit','attract','repel','swarm','wind'],F58:['push','pull','orbit','follow','flyover','beatAngle','handheld']};
const C=x=>Math.max(0,Math.min(1,x)),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const d=Math.hypot(...a);if(d<1e-9)throw RangeError('camera basis');return a.map(v=>v/d);};
export function projectCamera(pose,points,w,h,fov=50){
 if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||w*h>262144||!Array.isArray(points)||points.length>2048||!Number.isFinite(fov)||fov<15||fov>120)throw RangeError('projection inputs');
 const valid=v=>Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e6);
 if(!valid(pose?.eye)||!valid(pose?.target)||!Number.isFinite(pose.roll)||!points.every(valid))throw RangeError('camera geometry');
 const forward=unit(sub(pose.target,pose.eye)),up0=Math.abs(forward[1])>.999?[0,0,1]:[0,1,0],right=unit(cross(forward,up0)),up=cross(right,forward),cos=Math.cos(pose.roll),sin=Math.sin(pose.roll),scale=h/(2*Math.tan(fov*Math.PI/360));
 return points.map((p,i)=>{const v=sub(p,pose.eye),z=dot(v,forward);if(z<=.01)return null;const a=dot(v,right),b=dot(v,up),x=(w-1)/2+scale*(a*cos+b*sin)/z,y=(h-1)/2-scale*(b*cos-a*sin)/z;return {i,x,y,z};}).filter(Boolean).sort((a,b)=>b.z-a.z||a.i-b.i);
}
export function renderSpatial(group,mode,w,h,{time=1,seed=1,count=64,target=[0,0,0],beat=0,points,fov=50}={}){
 if(!spatialModes[group]?.includes(mode)||!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||w*h>262144||!Number.isFinite(time)||Math.abs(time)>1e6||!Number.isFinite(seed)||Math.abs(seed)>1e9||!Number.isFinite(beat))throw RangeError('spatial inputs');
 const out=new Uint8ClampedArray(w*h*4),u=Math.min(w,h);
 const draw=(x,y,r,col,a=1)=>{const rr=Math.max(.8,r);for(let j=Math.max(0,Math.floor(y-rr));j<=Math.min(h-1,Math.ceil(y+rr));j++)for(let i=Math.max(0,Math.floor(x-rr));i<=Math.min(w-1,Math.ceil(x+rr));i++){const d=Math.hypot(i-x,j-y)/rr;if(d>1)continue;const k=4*(j*w+i),alpha=Math.round(255*C(a*(1-d*.6)));if(!alpha)continue;out[k]=col[0];out[k+1]=col[1];out[k+2]=col[2];out[k+3]=alpha;}};
 if(group==='F31'){
  if(!Number.isSafeInteger(count)||count<0||count>128)throw RangeError('particle count');
  for(const q of flowParticles(mode,time,count,seed)){const v=C(Math.hypot(q.vx,q.vy));draw(q.x*(w-1),q.y*(h-1),u*(.009+.009*v),[80+160*v,180,255],.85);}
 }else{
  if(!Array.isArray(target)||target.length!==3||!target.every(Number.isFinite)||!Array.isArray(points))throw RangeError('actual points and target required');
  const pose=cameraPose(mode,time,target,beat);for(const q of projectCamera(pose,points,w,h,fov))draw(q.x,q.y,u*Math.min(.07,.09/q.z),[110,200,255],.9);
 }
 return out;
}
