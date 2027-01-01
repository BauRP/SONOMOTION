import assert from 'node:assert/strict';
import {Canvas,loadImage} from 'skia-canvas';
import {render,emptySignal} from '../web/engine.js';
import {fireflyGroveBars} from '../web/firefly_grove.js';
const quiet=emptySignal(),base=fireflyGroveBars(quiet.bands);
const images={'firefly-canopy.webp':await loadImage('web/firefly-canopy.webp')};
assert.equal(base.length,64);
for(let i=0;i<64;i++){
 const bands=new Float32Array(64);bands[i]=1;
 const bars=fireflyGroveBars(bands);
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
  render(ctx,{scene:'fireflyGrove'},{title:'FIREFLY GROVE'},s,t,w,h,images);
  return Buffer.from(ctx.getImageData(0,0,w,h).data);
 }
 const first=frame(quiet,0),pulse=frame({...quiet,bands:new Float32Array(64).fill(1)},0);
 assert(!first.equals(pulse));
 assert(!first.equals(frame(quiet,2)));
 assert(first.equals(frame(quiet,0)));
}
console.log('FIREFLY GROVE PASS');
import {gust} from '../web/firefly_grove.js';
for(let i=0;i<10;i++){
 const breeze=Array.from({length:300},(_,n)=>gust(n/30,i));
 assert(breeze.some(a=>Math.abs(a)>.3)&&breeze.filter(a=>!a).length>120);
}
