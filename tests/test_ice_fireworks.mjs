import assert from 'node:assert/strict';
import {Canvas,loadImage} from 'skia-canvas';
import {render,emptySignal} from '../web/engine.js';
import {iceFireBars} from '../web/ice_fireworks.js';
const quiet=emptySignal(),base=iceFireBars(quiet.bands);
const images={'frozen-dusk.webp':await loadImage('web/frozen-dusk.webp')};
assert.equal(base.length,64);
for(let i=0;i<64;i++){
 const bands=new Float32Array(64);bands[i]=1;
 const bars=iceFireBars(bands);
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
  render(ctx,{scene:'iceFireworks'},{title:'FIREWORKS'},s,t,w,h,images);
  return Buffer.from(ctx.getImageData(0,0,w,h).data);
 }
 const first=frame(quiet,0),pulse=frame({...quiet,bands:new Float32Array(64).fill(1)},0);
 assert(!first.equals(pulse));
 const bottom=4*w*Math.ceil(.71*h);
 assert(!first.subarray(bottom).equals(pulse.subarray(bottom)));
 assert(!first.equals(frame(quiet,2)));
 assert(first.equals(frame(quiet,0)));
}
console.log('FIREWORKS PASS');
import {fireworkAt} from '../web/ice_fireworks.js';
const d={frames:new Float32Array(1200*72),stride:72,n:1200};
assert.equal(fireworkAt(d,1),null);
for(let i=0;i<1200;i+=15)d.frames[i*72+65]=1;
const ids=new Set();
for(let i=0;i<1200;i++){
 const event=fireworkAt(d,i/60);
 if(event)ids.add(event.id);
}
assert.deepEqual([...ids],[0,300,600,900]);
const next={...d,frameOffset:600,n:600,frames:d.frames.slice(600*72)};
assert.deepEqual(fireworkAt(next,10.7,d),fireworkAt(d,10.7));
d.frames.fill(1);assert.equal(fireworkAt(d,10.7),null);
