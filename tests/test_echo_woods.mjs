import assert from 'node:assert/strict';
import {Canvas} from 'skia-canvas';
import {woodBars} from '../web/echo_woods.js';
import {render,emptySignal} from '../web/engine.js';
const quiet=emptySignal(),rest=woodBars(quiet.bands);
const ys=rest.map(b=>b.y);
assert(Math.max(...ys)-Math.min(...ys)>.05);
for(let k=0;k<64;k++){
 const bands=new Float32Array(64);bands[k]=1;
 const bars=woodBars(bands);
 assert.deepEqual(bars.map(b=>b.y),ys);
 assert(bars.some((b,i)=>b.height>rest[i].height));
 assert(bars.every(b=>b.y-b.height>.5&&b.y<.9));
}
const loud={...quiet,bands:new Float32Array(64).fill(.83),mid:.81};
for(const [w,h] of [[640,360],[360,640],[400,400],[360,450]]){
 const ctx=new Canvas(w,h).getContext('2d');
 function frame(s,t){
  render(ctx,{scene:'echoWoods'},{title:'ECHO WOODS'},s,t,w,h,{});
  return Buffer.from(ctx.getImageData(0,0,w,h).data);
 }
 const a=frame(loud,1);
 assert(!frame(quiet,1).equals(a));
 frame(loud,6);
 assert(frame(loud,1).equals(a));
}
console.log('Echo Woods 64 channels, curved baseline, four ratios and seek PASS');
