import assert from 'node:assert/strict';
import {Canvas,loadImage} from 'skia-canvas';
import {render,emptySignal} from '../web/engine.js';
import {groveBars} from '../web/neon_woods.js';
const quiet=emptySignal(),base=groveBars(quiet.bands);
const images={'grove.webp':await loadImage('web/grove.webp')};
assert.equal(base.length,64);
for(let i=0;i<64;i++){
 const bands=new Float32Array(64);bands[i]=1;
 const bars=groveBars(bands);
 assert(bars[i].height>base[i].height);
 for(const [k,b] of bars.entries()){
  assert(b.x<=.51||b.x>=.56);
  assert.equal(b.y,base[k].y);
  assert(b.y-b.height>.34);
 }
}
for(const [w,h] of [[640,360],[360,640],[400,400],[360,450]]){
 const ctx=new Canvas(w,h).getContext('2d');
 function frame(s,t){
  render(ctx,{scene:'neonWoods'},{title:'NEON WOODS'},s,t,w,h,images);
  return Buffer.from(ctx.getImageData(0,0,w,h).data);
 }
 const first=frame(quiet,0),pulse=frame({...quiet,bass:1},0);
 const pos=(Math.floor(h*.52)*w+w/2)*4;
 assert(pulse[pos+1]>first[pos+1]);
 assert(!first.equals(frame(quiet,2)));
 assert(first.equals(frame(quiet,0)));
}
console.log('Neon Woods PASS');
