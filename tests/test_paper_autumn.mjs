import assert from 'node:assert/strict';
import {Canvas,loadImage} from 'skia-canvas';
import {render,emptySignal} from '../web/engine.js';
import {paperAutumnBars} from '../web/paper_autumn.js';
const quiet=emptySignal(),base=paperAutumnBars(quiet.bands);
const images={'autumn.webp':await loadImage('web/autumn.webp')};
assert.equal(base.length,64);
for(let i=0;i<64;i++){
 const bands=new Float32Array(64);bands[i]=1;
 const bars=paperAutumnBars(bands);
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
  render(ctx,{scene:'paperAutumn'},{title:'PAPER AUTUMN'},s,t,w,h,images);
  return Buffer.from(ctx.getImageData(0,0,w,h).data);
 }
 const first=frame(quiet,0),pulse=frame({...quiet,bands:new Float32Array(64).fill(1)},0);
 assert(!first.equals(pulse));
 assert(!first.equals(frame(quiet,2)));
 assert(first.equals(frame(quiet,0)));
}
console.log('PAPER AUTUMN PASS');
import {leafState} from '../web/paper_autumn.js';
assert.equal(new Set(Array.from({length:15},(_,i)=>leafState(i,0).angle)).size,15);
for(let i=0;i<15;i++){
 const path=Array.from({length:720},(_,j)=>leafState(i,j/60));
 assert(path.some(l=>l.y>.75&&l.alpha<.1));
}
