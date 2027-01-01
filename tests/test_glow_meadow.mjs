import assert from 'node:assert/strict';
import {Canvas,loadImage} from 'skia-canvas';
import {render,emptySignal} from '../web/engine.js';
import {meadowBars} from '../web/glow_meadow.js';
const quiet=emptySignal(),base=meadowBars(quiet.bands);
const images={'glade.webp':await loadImage('web/glade.webp')};
assert.equal(base.length,64);
for(let i=0;i<64;i++){
 const bands=new Float32Array(64);bands[i]=1;
 const bars=meadowBars(bands);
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
  render(ctx,{scene:'glowMeadow'},{title:'GLOW MEADOW'},s,t,w,h,images);
  return Buffer.from(ctx.getImageData(0,0,w,h).data);
 }
 const first=frame(quiet,0),pulse=frame({...quiet,bands:new Float32Array(64).fill(1)},0);
 assert(!first.equals(pulse));
 assert(!first.equals(frame(quiet,2)));
 assert(first.equals(frame(quiet,0)));
}
console.log('GLOW MEADOW PASS');
import {firefly} from '../web/glow_meadow.js';
const swarm=Array.from({length:12},(_,i)=>firefly(i,0));
assert.equal(new Set(swarm.map(p=>p.x)).size,12);
assert(swarm.every((p,i)=>p.x!==firefly(i,1).x));
