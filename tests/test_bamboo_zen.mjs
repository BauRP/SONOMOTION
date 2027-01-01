import assert from 'node:assert/strict';
import {Canvas,loadImage} from 'skia-canvas';
import {render,emptySignal} from '../web/engine.js';
import {bambooBars} from '../web/bamboo_zen.js';
const quiet=emptySignal(),base=bambooBars(quiet.bands);
const images={'grove-path.webp':await loadImage('web/grove-path.webp')};
assert.equal(base.length,64);
for(let i=0;i<64;i++){
 const bands=new Float32Array(64);bands[i]=1;
 const bars=bambooBars(bands);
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
  render(ctx,{scene:'bambooZen'},{title:'BAMBOO ZEN'},s,t,w,h,images);
  return Buffer.from(ctx.getImageData(0,0,w,h).data);
 }
 const first=frame(quiet,0),pulse=frame({...quiet,bands:new Float32Array(64).fill(1)},0);
 assert(!first.equals(pulse));
 assert(!first.equals(frame(quiet,2)));
 assert(first.equals(frame(quiet,0)));
}
console.log('BAMBOO ZEN PASS');
import {lean} from '../web/bamboo_zen.js';
for(let i=0;i<6;i++){
 let min=1,max=-1;
 for(let j=0;j<1800;j++){
  const a=lean(j/60,i);
  min=Math.min(min,a);max=Math.max(max,a);
  assert(Math.abs(a-lean((j+1)/60,i))<.001);
 }
 assert(min<-.004&&max>.004);
}
