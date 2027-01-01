import assert from 'node:assert/strict';
import {Canvas} from 'skia-canvas';
import {render,emptySignal} from '../web/engine.js';
import {floralBars,breeze} from '../web/flora_beat.js';

let still=0,moving=0;
for(let i=0;i<3600;i++){
 const t=i/60;
 const angles=Array.from({length:9},(_,j)=>breeze(t,j*.08));
 if(angles.every(x=>x===0))still++;
 if(Math.abs(angles[0]-angles[8])>.2)moving++;
 assert(Math.abs(breeze(t)-breeze(t-1/60))<.07);
}
assert(still>1800&&moving>180);
const quiet=emptySignal(),full={...quiet,bands:new Float32Array(64).fill(1)};
const base=floralBars(quiet.bands);
assert.equal(base.length,54);
for(const {x,y,height} of floralBars(full.bands)){
 assert(x<=253||x>=277);
 if(x>220&&x<=253)assert(y-height>175);
 if(x>=277&&x<326)assert(y-height>179);
 if(x>=350&&x<434)assert(y-height>160);
}
for(let i=0;i<64;i++){
 const bands=new Float32Array(64);bands[i]=1;
 const bars=floralBars(bands);
 assert(bars.some((b,j)=>b.height>base[j].height));
 assert(bars.every((b,j)=>b.y===base[j].y&&b.x===base[j].x));
}
for(const [w,h] of [[640,360],[360,640],[400,400],[360,450]]){
 const ctx=new Canvas(w,h).getContext('2d');
 function frame(s,t){
  render(ctx,{scene:'floraBeat'},{artist:'FLORA',track:'BEAT'},s,t,w,h,{});
  return Buffer.from(ctx.getImageData(0,0,w,h).data);
 }
 const start=frame(quiet,0);
 assert(!start.equals(frame(quiet,2)));
 assert(start.equals(frame(quiet,7)));
 assert(!start.equals(frame(full,7)));
 assert(start.equals(frame(quiet,0)));
}
console.log('Flora Beat: rest, petal delay, 64 frequencies, 4 sizes, reverse seek PASS');
