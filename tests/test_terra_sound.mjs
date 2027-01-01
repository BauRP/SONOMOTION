import assert from 'node:assert/strict';
import {Canvas,loadImage} from 'skia-canvas';
import {render,emptySignal} from '../web/engine.js';
import {terraSoundBars} from '../web/terra_sound.js';
const quiet=emptySignal(),base=terraSoundBars(quiet.bands);
const images={};
assert.equal(base.length,64);
for(let i=0;i<64;i++){
 const bands=new Float32Array(64);bands[i]=1;
 const bars=terraSoundBars(bands);
 assert(bars[i].height>base[i].height);
 for(const [k,b] of bars.entries()){
  assert.equal(b.x,base[k].x);
  assert(b.y>.23&&b.y<1);
  assert(b.height>0&&b.height<.34);
 }
}
for(const [w,h] of [[640,360],[360,640],[400,400],[360,450]]){
 const ctx=new Canvas(w,h).getContext('2d');
 function frame(s,t){
  render(ctx,{scene:'terraSound'},{title:'TERRA SOUND'},s,t,w,h,images);
  return Buffer.from(ctx.getImageData(0,0,w,h).data);
 }
 const first=frame(quiet,0),pulse=frame({...quiet,bands:new Float32Array(64).fill(1)},0);
 assert(!first.equals(pulse));
 assert(!first.equals(frame(quiet,2)));
 assert(first.equals(frame(quiet,0)));
}
console.log('TERRA SOUND PASS');
import {contour} from '../web/terra_sound.js';
for(let frame=0;frame<480;frame++){
 const t=frame/30,bands=Float32Array.from({length:64},(_,i)=>.5+.5*Math.sin(i*.53+2*t));
 terraSoundBars(bands,t).forEach((b,i)=>{
  assert.equal(b.y,contour(b.x,i<18?.33:i<32?.24:.815,t,bands));
  assert(b.y-b.height>.15&&b.y<1);
 });
}
