// Original SONOMOTION world reference: independent indexed geometry, no runtime import.
import {interior,landscape} from './world-and-character-motion.mjs';
export const worldModes=Object.freeze({F54:Object.freeze(['studio','window','office','club','workshop','corridor','machine','car']),F55:Object.freeze(['lake','meadow','snowForest','tropical','dunes','cliffs','pier'])});
const valid=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max;
function clock(t){if(!valid(t,0,1e6))throw RangeError('absolute time');}
const faceIndices=[0,2,1,0,3,2,4,5,6,4,6,7,0,1,5,0,5,4,3,7,6,3,6,2,0,4,7,0,7,3,1,2,6,1,6,5];
function box(bounds){const [x,y,z,w,h,d]=bounds;return {vertices:[[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],[x,y,z+d],[x+w,y,z+d],[x+w,y+h,z+d],[x,y+h,z+d]],triangles:faceIndices.slice()};}
export function roomGeometry(mode,t,level=0){
 clock(t);if(!worldModes.F54.includes(mode)||!valid(level,0,1))throw RangeError('room inputs');
 const q=interior(mode,t,level);
 const objects=q.boxes.map(o=>({name:o.name,...box(o.bounds),bounds:o.bounds.slice()}));
 // Each object has its own origin and motion data; no rotation of the room shell.
 const lights=q.animated.filter(a=>a.name==='light').map(a=>({position:[.5,.72,.5],intensity:a.intensity}));
 const motion=q.animated.filter(a=>a.name!=='light').map(a=>{const o=q.boxes.find(b=>b.name===a.name),[x,y,z,w,h,d]=o.bounds;return {...a,pivot:[x+w/2,y+h/2,z+d/2]};});
 // Pose the named object only, about its own z-axis pivot, preserving its shape.
 for(const o of objects){const m=motion.find(a=>a.name===o.name);
  if(!m){o.posed=o.vertices.map(p=>p.slice());continue;}
  const [x,y,z]=m.pivot,c=Math.cos(m.angle),s=Math.sin(m.angle);
  o.posed=o.vertices.map(p=>[x+(p[0]-x)*c-(p[1]-y)*s,y+(p[0]-x)*s+(p[1]-y)*c,p[2]]);
 }
 return {objects,lights,motion,camera:q.camera.slice(),target:q.target.slice()};
}
// Screen-space layered landscape strips. Depth is normalized ordering, not a
// perspective reconstruction. Objects have stable IDs, independent poses.
export function landscapeGeometry(mode,t,{samples=64,seed=1}={}){
 clock(t);if(!worldModes.F55.includes(mode)||!Number.isSafeInteger(samples)||samples<4||samples>512||!Number.isSafeInteger(seed)||Math.abs(seed)>1e6)throw RangeError('landscape inputs');
 const terrain=[],water=[],objects=[],reflection=[];
 for(let i=0;i<=samples;i++){
  const x=i/samples,q=landscape(mode,t,x,seed);
  terrain.push([x,q.terrain]);if(q.water!==null){water.push([x,q.water]);reflection.push({x,y:q.water,sourceY:q.terrain,strength:q.reflection,reflectedY:Math.min(1,Math.max(q.water,2*q.water-q.terrain)),visible:q.terrain<q.water});}
  if(i===samples)continue;
  for(let j=0;j<q.objects.length;j++){const o=q.objects[j];objects.push({...o,id:i*4+j});}
 }
 const strip=points=>{const vertices=[],triangles=[];for(let i=0;i<points.length;i++){const [x,y]=points[i];vertices.push([x,y],[x,1]);if(i){const j=2*i;triangles.push(j-2,j-1,j,j,j-1,j+1);}}return {vertices,triangles};};
 return {terrain:strip(terrain),water:strip(water),waterline:water,reflection,objects};
}
