import assert from 'node:assert/strict';
import {Canvas,loadImage} from 'skia-canvas';
import {render,emptySignal} from '../web/engine.js';
import {paperBars} from '../web/paper_winter.js';
const quiet=emptySignal(),base=paperBars(quiet.bands);
const images={'paper-hills.webp':await loadImage('web/paper-hills.webp')};
assert.equal(base.length,64);
for(let i=0;i<64;i++){
 const bands=new Float32Array(64);bands[i]=1;
 const bars=paperBars(bands);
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
  render(ctx,{scene:'paperWinter'},{title:'PAPER NATURE'},s,t,w,h,images);
  return Buffer.from(ctx.getImageData(0,0,w,h).data);
 }
 const first=frame(quiet,0),pulse=frame({...quiet,bands:new Float32Array(64).fill(1)},0);
 assert(!first.equals(pulse));
 assert(!first.equals(frame(quiet,2)));
 assert(first.equals(frame(quiet,0)));
}
console.log('PAPER NATURE PASS');
import {herd} from '../web/paper_winter.js';
for(let i=0;i<1200;i++){
 const a=herd(i/60,0),b=herd(i/60,1);
 for(const p of [a,b])assert(p.legs.filter(leg=>leg[4][1]===0).length>=3);
}
assert.notDeepEqual(herd(2,0),herd(2,1));
