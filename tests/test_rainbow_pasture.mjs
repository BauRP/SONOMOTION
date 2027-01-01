import assert from 'node:assert/strict';
import {Canvas,loadImage} from 'skia-canvas';
import {render,emptySignal} from '../web/engine.js';
import {pastureBars} from '../web/rainbow_pasture.js';
const quiet=emptySignal(),base=pastureBars(quiet.bands);
const images={'pasture.webp':await loadImage('web/pasture.webp')};
assert.equal(base.length,64);
for(let i=0;i<64;i++){
 const bands=new Float32Array(64);bands[i]=1;
 const bars=pastureBars(bands);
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
  render(ctx,{scene:'rainbowPasture'},{title:'RAINBOW VALLEY'},s,t,w,h,images);
  return Buffer.from(ctx.getImageData(0,0,w,h).data);
 }
 const first=frame(quiet,0),pulse=frame({...quiet,bands:new Float32Array(64).fill(1)},0);
 assert(!first.equals(pulse));
 assert(!first.equals(frame(quiet,2)));
 assert(first.equals(frame(quiet,0)));
}
console.log('RAINBOW VALLEY PASS');
import {grazing} from '../web/rainbow_pasture.js';
import {animalPose} from '../web/animals.js';
const motions=Array.from({length:4},(_,i)=>Array.from({length:480},(_,j)=>{
 const r=animalPose('sheep',...grazing(i,j/30),i===0);
 let chin=.1;
 for(let k=0;k<r.points.length;k+=3){
  if(r.points[k+1]<-.007)chin=Math.min(chin,r.points[k+2]);
 }
 assert(chin>=0);
 return chin;
}));
assert.equal(new Set(motions.map(a=>a.join(','))).size,4);
for(const i of [1,3])assert(Math.min(...motions[i])<.0002&&Math.max(...motions[i])>.007);
for(const i of [0,2])assert(Math.min(...motions[i])>.006);
