import assert from 'node:assert/strict';
import {Canvas,loadImage} from 'skia-canvas';
import {render,emptySignal} from '../web/engine.js';
import {globeBars} from '../web/snow_globe.js';
const quiet=emptySignal(),base=globeBars(quiet.bands);
const images={'globe-village.webp':await loadImage('web/globe-village.webp')};
assert.equal(base.length,64);
for(let i=0;i<64;i++){
 const bands=new Float32Array(64);bands[i]=1;
 const bars=globeBars(bands);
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
  render(ctx,{scene:'snowGlobe'},{title:'SNOW GLOBE'},s,t,w,h,images);
  return Buffer.from(ctx.getImageData(0,0,w,h).data);
 }
 const first=frame(quiet,0),pulse=frame({...quiet,bands:new Float32Array(64).fill(1)},0);
 assert(!first.equals(pulse));
 assert(!first.equals(frame(quiet,2)));
 assert(first.equals(frame(quiet,0)));
}
console.log('SNOW GLOBE PASS');
for(const [i,b] of base.entries()){
 assert(Math.abs(b.y-base[63-i].y)<1e-9);
 assert(Math.abs(.94*((b.x-.5)/.175)**2+((b.y-.592)/.119)**2-1)<1e-9);
}
