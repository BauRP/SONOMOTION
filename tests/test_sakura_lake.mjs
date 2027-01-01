import assert from 'node:assert/strict';
import {Canvas,loadImage} from 'skia-canvas';
import {render,emptySignal} from '../web/engine.js';
import {sakuraBars} from '../web/sakura_lake.js';
const quiet=emptySignal(),base=sakuraBars(quiet.bands);
const images={'fuji.webp':await loadImage('web/fuji.webp')};
assert.equal(base.length,64);
for(let i=0;i<64;i++){
 const bands=new Float32Array(64);bands[i]=1;
 const bars=sakuraBars(bands);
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
  render(ctx,{scene:'sakuraLake'},{title:'SAKURA LAKE'},s,t,w,h,images);
  return Buffer.from(ctx.getImageData(0,0,w,h).data);
 }
 const first=frame(quiet,0),pulse=frame({...quiet,bands:new Float32Array(64).fill(1)},0);
 assert(!first.equals(pulse));
 const bottom=4*w*Math.ceil(.71*h);
 assert(!first.subarray(bottom).equals(pulse.subarray(bottom)));
 assert(!first.equals(frame(quiet,2)));
 assert(first.equals(frame(quiet,0)));
}
console.log('SAKURA LAKE PASS');
import {petal} from '../web/sakura_lake.js';
for(let i=0;i<40;i++){
 const sample=t=>petal(i,i*.93+t,1280,720);
 assert(sample(0).y<sample(5).y);
 assert(sample(5).drift>0&&sample(18).x>1280);
}
