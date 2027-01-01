import assert from 'node:assert/strict';
import {Canvas,loadImage} from 'skia-canvas';
import {render,emptySignal} from '../web/engine.js';
import {canyonBars} from '../web/neon_canyon.js';
const quiet=emptySignal(),base=canyonBars(quiet.bands);
const images={'canyon.webp':await loadImage('web/canyon.webp')};
assert.equal(base.length,64);
for(let i=0;i<64;i++){
 const bands=new Float32Array(64);bands[i]=1;
 const bars=canyonBars(bands);
 assert(bars[i].height>base[i].height);
 for(const [k,b] of bars.entries()){
  assert(b.x<=.456||b.x>=.544);
  assert.equal(b.y,base[k].y);
  assert(b.y-b.height>.34);
 }
}
for(const [w,h] of [[640,360],[360,640],[400,400],[360,450]]){
 const ctx=new Canvas(w,h).getContext('2d');
 function frame(s,t){
  render(ctx,{scene:'neonCanyon'},{title:'NEON CANYON'},s,t,w,h,images);
  return Buffer.from(ctx.getImageData(0,0,w,h).data);
 }
 const first=frame(quiet,0),pulse=frame({...quiet,bands:new Float32Array(64).fill(1)},0);
 assert(!first.equals(pulse));
 const bars=canyonBars(quiet.bands,w/h);
 assert(bars[31].x<.46&&bars[32].x>.54);
 if(w<h)assert(bars[31].x<.39&&bars[32].x>.61);
 assert(!first.equals(frame(quiet,2)));
 assert(first.equals(frame(quiet,0)));
}
console.log('Neon Canyon PASS');
