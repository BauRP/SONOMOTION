import assert from 'node:assert/strict';
import {Canvas,loadImage} from 'skia-canvas';
import {render,emptySignal} from '../web/engine.js';
import {stagBars} from '../web/luminous_stag.js';
const quiet=emptySignal(),base=stagBars(quiet.bands);
const images={'stag-woods.webp':await loadImage('web/stag-woods.webp')};
assert.equal(base.length,64);
for(let i=0;i<64;i++){
 const bands=new Float32Array(64);bands[i]=1;
 const bars=stagBars(bands);
 assert(bars[i].height>base[i].height);
 for(const [k,b] of bars.entries()){
  assert.equal(b.x,base[k].x);
  assert.equal(b.y,base[k].y);
  assert(b.height>0&&b.height<.34);
 }
}
for(const [w,h] of [[640,360],[360,640],[400,400],[360,450]]){
 const ctx=new Canvas(w,h).getContext('2d');
 function frame(s,t){
  render(ctx,{scene:'luminousStag'},{title:'LUMINOUS STAG'},s,t,w,h,images);
  return Buffer.from(ctx.getImageData(0,0,w,h).data);
 }
 const first=frame(quiet,0),pulse=frame({...quiet,bands:new Float32Array(64).fill(1)},0);
 assert(!first.equals(pulse));
 assert(!first.equals(frame(quiet,2)));
 assert(first.equals(frame(quiet,0)));
}
console.log('LUMINOUS STAG PASS');
import {animalPose,stagMotion} from '../web/animals.js';
const rig=animalPose('stag','Idle',0),rest=rig.points.slice();
const feet=Array.from({length:4},()=>[]);
for(let k=0;k<rest.length;k+=3)if(rest[k+2]<.0003)feet[Number(rest[k]>0)+2*Number(rest[k+1]>0)].push(k);
assert(feet.every(a=>a.length>0));
const lifted=new Set();
let prev=rest;
for(let frame=0;frame<=1440;frame++){
 const {points,world}=animalPose('stag',...stagMotion(frame/60,0));
 let support=0;
 feet.forEach((foot,i)=>{
  const floor=Math.min(...foot.map(j=>points[j+2]));
  assert(floor>-.00005);
  if(floor<.0002)support++;
  if(floor>.001)lifted.add(i);
 });
 assert(support>=2);
 for(const j of [7,8,9,10,14,15,18,19,23,24,28,29]){
  const m=world[j];
  assert(Math.abs(Math.hypot(m[0],m[4],m[8])-1)<1e-5);
 }
 for(let j=0;j<points.length;j++)assert(Math.abs(points[j]-prev[j])<.0016);
 prev=points.slice();
}
assert(lifted.size>=2);
assert.deepEqual(prev,rest);
