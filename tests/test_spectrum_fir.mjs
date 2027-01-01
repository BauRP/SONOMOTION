import assert from 'node:assert/strict';
import {Canvas} from 'skia-canvas';
import {render,emptySignal} from '../web/engine.js';
import {firBars} from '../web/spectrum_fir.js';
const quiet=emptySignal(),base=firBars(quiet.bands);
const images={};
assert.equal(base.length,64);
for(let i=0;i<64;i++){
 const bands=new Float32Array(64);bands[i]=1;
 const bars=firBars(bands);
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
  render(ctx,{scene:'spectrumFir'},{title:'SPECTRUM FIR'},s,t,w,h,images);
  return Buffer.from(ctx.getImageData(0,0,w,h).data);
 }
 const first=frame(quiet,0),pulse=frame({...quiet,bands:new Float32Array(64).fill(1)},0);
 assert(!first.equals(pulse));
 assert(first.equals(frame(quiet,2)));
 assert(first.equals(frame(quiet,0)));
}

const canvas=new Canvas(640,360).getContext('2d');
function fixed(signal){
 render(canvas,{scene:'spectrumFir'},{},signal,0,640,360,{});
 return [canvas.getImageData(280,16,80,48),canvas.getImageData(280,299,80,36)].map(x=>Buffer.from(x.data));
}
assert.deepEqual(fixed(quiet),fixed({...quiet,bands:new Float32Array(64).fill(1),bass:1,beat:1}));
console.log('SPECTRUM FIR PASS');
