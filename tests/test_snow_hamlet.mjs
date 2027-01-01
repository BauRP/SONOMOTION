import assert from 'node:assert/strict';
import {Canvas,loadImage} from 'skia-canvas';
import {render,emptySignal} from '../web/engine.js';
import {hamletLights} from '../web/snow_hamlet.js';
const quiet=emptySignal(),base=hamletLights(quiet.bands);
const images={'hamlet.webp':await loadImage('web/hamlet.webp')};
assert.equal(base.length,64);
for(let i=0;i<64;i++){
 const bands=new Float32Array(64);bands[i]=1;
 const bars=hamletLights(bands);
 assert(bars[i].power>base[i].power);
 for(const [k,b] of bars.entries()){
  assert.equal(b.x,base[k].x);
  assert.equal(b.y,base[k].y);
  assert(b.power>0&&b.power<=1);
 }
}
for(const [w,h] of [[640,360],[360,640],[400,400],[360,450]]){
 const ctx=new Canvas(w,h).getContext('2d');
 function frame(s,t){
  render(ctx,{scene:'snowHamlet'},{title:'WINTER NIGHT'},s,t,w,h,images);
  return Buffer.from(ctx.getImageData(0,0,w,h).data);
 }
 const first=frame(quiet,0),pulse=frame({...quiet,bands:new Float32Array(64).fill(1)},0);
 assert(!first.equals(pulse));
 assert(!first.equals(frame(quiet,2)));
 assert(first.equals(frame(quiet,0)));
}
console.log('WINTER NIGHT PASS');
