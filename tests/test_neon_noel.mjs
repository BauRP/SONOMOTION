import assert from 'node:assert/strict';
import {Canvas,loadImage} from 'skia-canvas';
import {render,emptySignal} from '../web/engine.js';
import {noelBars} from '../web/neon_noel.js';
const quiet=emptySignal(),base=noelBars(quiet.bands);
const images={'avenue.webp':await loadImage('web/avenue.webp')};
assert.equal(base.length,64);
for(let i=0;i<64;i++){
 const bands=new Float32Array(64);bands[i]=1;
 const bars=noelBars(bands);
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
  render(ctx,{scene:'neonNoel'},{title:'NEON NOEL'},s,t,w,h,images);
  return Buffer.from(ctx.getImageData(0,0,w,h).data);
 }
 const first=frame(quiet,0),pulse=frame({...quiet,bands:new Float32Array(64).fill(1)},0);
 assert(!first.equals(pulse));
 assert(!first.equals(frame(quiet,2)));
 assert(first.equals(frame(quiet,0)));
}
console.log('NEON NOEL PASS');
const c=new Canvas(640,360).getContext('2d');
function lights(bass){
 render(c,{scene:'neonNoel'},{},{...quiet,bass},1,640,360,images);
 return Buffer.from(c.getImageData(260,40,120,180).data);
}
assert(!lights(0).equals(lights(1)));
