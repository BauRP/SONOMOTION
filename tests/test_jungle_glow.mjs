import assert from 'node:assert/strict';
import {Canvas,loadImage} from 'skia-canvas';
import {render,emptySignal} from '../web/engine.js';
import {jungleBars} from '../web/jungle_glow.js';
const quiet=emptySignal(),base=jungleBars(quiet.bands);
const images={'jungle.webp':await loadImage('web/jungle.webp')};
assert.equal(base.length,64);
for(let i=0;i<64;i++){
 const bands=new Float32Array(64);bands[i]=1;
 const bars=jungleBars(bands);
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
  render(ctx,{scene:'jungleGlow'},{title:'JUNGLE GLOW'},s,t,w,h,images);
  return Buffer.from(ctx.getImageData(0,0,w,h).data);
 }
 const first=frame(quiet,0),pulse=frame({...quiet,bands:new Float32Array(64).fill(1)},0);
 assert(!first.equals(pulse));
 assert(!first.equals(frame(quiet,2)));
 assert(first.equals(frame(quiet,0)));
}
console.log('JUNGLE GLOW PASS');
import {gust} from '../web/jungle_glow.js';
let still=0;
for(let j=0;j<1800;j++){
 if(Array.from({length:34},(_,i)=>gust(j/30,i)).every(v=>v===0))still++;
 assert(Math.abs(gust(j/30,2)-gust((j+1)/30,2))<.02);
}
assert(still>800&&still<1600);
