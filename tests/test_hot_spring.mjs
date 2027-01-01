import assert from 'node:assert/strict';
import {Canvas,loadImage} from 'skia-canvas';
import {render,emptySignal} from '../web/engine.js';
import {springBars} from '../web/hot_spring.js';
const quiet=emptySignal(),base=springBars(quiet.bands);
const images={'thermal.webp':await loadImage('web/thermal.webp')};
assert.equal(base.length,64);
for(let i=0;i<64;i++){
 const bands=new Float32Array(64);bands[i]=1;
 const bars=springBars(bands);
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
  render(ctx,{scene:'hotSpring'},{title:'VOLCANIC ECHO'},s,t,w,h,images);
  return Buffer.from(ctx.getImageData(0,0,w,h).data);
 }
 const first=frame(quiet,0),pulse=frame({...quiet,bands:new Float32Array(64).fill(1)},0);
 assert(!first.equals(pulse));
 assert(!first.equals(frame(quiet,2)));
 assert(first.equals(frame(quiet,0)));
}
console.log('VOLCANIC ECHO PASS');
import {plume} from '../web/hot_spring.js';
for(const side of [0,1,2]){
 const shapes=Array.from({length:12},(_,i)=>plume(side,i,0));
 assert.equal(new Set(shapes.map(p=>p.x)).size,12);
 assert.equal(shapes[0].opacity,0);
 assert(plume(side,0,1).r>shapes[0].r);
 assert(plume(side,0,1).y<shapes[0].y);
}
