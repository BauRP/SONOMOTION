import assert from 'node:assert/strict';
import {Canvas} from 'skia-canvas';
import {render,emptySignal} from '../web/engine.js';
import {ridge,goldBars,goldOffset} from '../web/terra_gold.js';
const quiet=emptySignal(),base=goldBars(quiet.bands);
assert.equal(base.length,64);
for(let i=0;i<64;i++){
 const bands=new Float32Array(64);bands[i]=1;
 const bars=goldBars(bands);
 assert(bars[i].height>base[i].height);
 for(const [k,b] of bars.entries()){
  assert.equal(b.x,base[k].x);assert.equal(b.y,ridge(b.x));
  assert(b.y-b.height>.20);
 }
}
assert.notEqual(goldOffset(.3,0,2,1),goldOffset(.3,1,2,1));
assert.notEqual(goldOffset(.3,0,2,0),goldOffset(.3,0,2,1));
for(const [w,h] of [[640,360],[360,640],[400,400],[360,450]]){
 const ctx=new Canvas(w,h).getContext('2d');
 function frame(s,t){
  render(ctx,{scene:'terraGold'},{title:'TERRA GOLD'},s,t,w,h,{});
  return Buffer.from(ctx.getImageData(0,0,w,h).data);
 }
 const first=frame(quiet,0);
 assert(!first.equals(frame(quiet,1)));
 assert(!first.equals(frame({...quiet,bands:new Float32Array(64).fill(1)},0)));
 assert(first.equals(frame(quiet,0)));
}
console.log('Terra Gold PASS');
