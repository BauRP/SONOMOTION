import assert from 'node:assert/strict';
import {Canvas,loadImage} from 'skia-canvas';
import {render,emptySignal} from '../web/engine.js';
import {wooferBars} from '../web/winter_woofer.js';
const quiet=emptySignal(),base=wooferBars(quiet.bands);
const images={'holiday-snow.webp':await loadImage('web/holiday-snow.webp')};
assert.equal(base.length,64);
for(let i=0;i<64;i++){
 const bands=new Float32Array(64);bands[i]=1;
 const bars=wooferBars(bands);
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
  render(ctx,{scene:'winterWoofer'},{title:'WINTER BASS'},s,t,w,h,images);
  return Buffer.from(ctx.getImageData(0,0,w,h).data);
 }
 const first=frame(quiet,0),pulse=frame({...quiet,bands:new Float32Array(64).fill(1)},0);
 assert(!first.equals(pulse));
 assert(!first.equals(frame(quiet,2)));
 assert(first.equals(frame(quiet,0)));
}
console.log('WINTER BASS PASS');
const probe=new Canvas(640,360).getContext('2d');
function cone(signal){
 render(probe,{scene:'winterWoofer'},{},{...quiet,...signal},1,640,360,images);
 return Buffer.from(probe.getImageData(252,116,136,136).data);
}
assert(cone({}).equals(cone({mid:1,high:1,bands:new Float32Array(64).fill(1)})));
for(const key of ['beat','bass'])assert(!cone({}).equals(cone({[key]:1})));
