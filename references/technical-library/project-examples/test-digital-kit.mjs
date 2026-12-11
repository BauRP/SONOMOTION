import assert from 'node:assert/strict';
import {digitalModes,digitalFrame,digitalPoints} from './digital-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++;},eq=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
for(const [w,h] of [[1,1],[1,9],[9,1],[32,18],[18,32],[24,24],[20,25]]){
 const f=Uint8ClampedArray.from({length:w*h*4},(_,i)=>i%4===3?(i%12===3?0:255):(i*73)%256),p=f.slice().reverse(),z=Float32Array.from({length:w*h},(_,i)=>i/Math.max(1,w*h-1)),copy=f.slice(),pc=p.slice();
 for(const mode of digitalModes.slice(2))for(const t of [0,.125,1,7,999999]){
  const a=digitalFrame(mode,f,w,h,t,{previous:p,block:3}),b=digitalFrame(mode,f,w,h,t,{previous:p,block:3});ok(a instanceof Uint8ClampedArray&&a.length===f.length,'frame contract');ok(eq(a,b)&&a!==b,'determinism');
  for(let i=0;i<a.length;i+=4)if(a[i+3]===0)ok(a[i]===0&&a[i+1]===0&&a[i+2]===0,'no hidden RGB');
  ok(eq(f,copy)&&eq(p,pc),'input immutable');
  if(mode==='pixelFlow'&&t===0)for(let i=0;i<a.length;i+=4)if(f[i+3])ok(eq(a.slice(i,i+4),f.slice(i,i+4)),'zero shift');
 }
 for(const mode of ['voxel','pointCloud'])for(const step of [1,2,8]){const a=digitalPoints(mode,f,w,h,z,step),b=digitalPoints(mode,f,w,h,z,step);ok(a.positions.length/3===a.colors.length/4,'point contract');ok(eq(a.positions,b.positions)&&eq(a.colors,b.colors)&&a.positions!==b.positions,'owned points');let j=0;for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){const i=y*w+x;if(!f[i*4+3])continue;ok(Math.abs(a.positions[j*3]-(x+.5)/w)<1e-6&&Math.abs(a.positions[j*3+1]-(y+.5)/h)<1e-6,'real XY');ok(Math.abs(a.positions[j*3+2]-(mode==='voxel'?(Math.min(7,Math.floor(z[i]*8))+.5)/8:z[i]))<1e-6,'real depth');ok(eq(a.colors.slice(j*4,j*4+4),f.slice(i*4,i*4+4)),'real color');j++;}ok(j===a.positions.length/3,'no transparent points');}
}
const clear=new Uint8ClampedArray([200,0,0,0]),old=new Uint8ClampedArray([0,200,0,255]);ok(eq(digitalFrame('afterimage',clear,1,1,0,{previous:old}),new Uint8ClampedArray([0,200,0,178])),'history alpha');ok(eq(digitalFrame('trail',old,1,1,0,{previous:clear}),old),'opaque foreground');
for(const fn of [()=>digitalFrame('trail',clear,1,1,0),()=>digitalFrame('glitch',clear,1,1,NaN),()=>digitalFrame('mosaic',clear,1,1,0,{block:0}),()=>digitalPoints('voxel',clear,1,1,new Float32Array([NaN])),()=>digitalPoints('pointCloud',clear,1,1,new Float32Array([1.1]))]){let caught=false;try{fn();}catch(e){caught=e instanceof RangeError;}ok(caught,'invalid inputs');}
console.log('Digital kit: '+n+' assertions PASS');
