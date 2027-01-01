import assert from 'node:assert/strict';
import {Canvas,loadImage} from 'skia-canvas';
import {render,emptySignal} from '../web/engine.js';
import {iceBars} from '../web/aurora_beats.js';
import {auroraProfile} from '../web/aurora_beats.js';
assert.equal(new Set(Array.from({length:12},(_,i)=>auroraProfile(i*6).join(','))).size,12);
for(let i=0;i<=12;i++){
 const before=auroraProfile(6*i-.001),after=auroraProfile(6*i+.001);
 assert(before.every((x,j)=>Math.abs(x-after[j])<.00001));
}
const quiet=emptySignal(),base=iceBars(quiet.bands);
const images={'arctic.webp':await loadImage('web/arctic.webp')};
assert.equal(base.length,64);
for(let i=0;i<64;i++){
 const bands=new Float32Array(64);bands[i]=1;
 const bars=iceBars(bands);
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
  render(ctx,{scene:'auroraBeats'},{title:'AURORA BEATS'},s,t,w,h,images);
  return Buffer.from(ctx.getImageData(0,0,w,h).data);
 }
 const first=frame(quiet,0),pulse=frame({...quiet,bands:new Float32Array(64).fill(1)},0);
 assert(!first.equals(pulse));
 const bottom=4*w*Math.ceil(.71*h);
 assert(!first.subarray(bottom).equals(pulse.subarray(bottom)));
 assert(!first.equals(frame(quiet,2)));
 assert(first.equals(frame(quiet,0)));
}
console.log('AURORA BEATS PASS');
