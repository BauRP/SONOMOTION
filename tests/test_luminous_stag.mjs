import assert from 'node:assert/strict';
import {Canvas,loadImage} from 'skia-canvas';
import {render,emptySignal} from '../web/engine.js';
import {stagBars} from '../web/luminous_stag.js';
const quiet=emptySignal(),base=stagBars(quiet.bands);
const images={'stag-woods.webp':await loadImage('web/stag-woods.webp')};
assert.equal(base.length,64);
for(let i=0;i<64;i++){
 const bands=new Float32Array(64);bands[i]=1;
 const bars=stagBars(bands);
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
  render(ctx,{scene:'luminousStag'},{title:'LUMINOUS STAG'},s,t,w,h,images);
  return Buffer.from(ctx.getImageData(0,0,w,h).data);
 }
 const first=frame(quiet,0),pulse=frame({...quiet,bands:new Float32Array(64).fill(1)},0);
 assert(!first.equals(pulse));
 assert(!first.equals(frame(quiet,2)));
 assert(first.equals(frame(quiet,0)));
}
console.log('LUMINOUS STAG PASS');
import {pose} from '../web/luminous_stag.js';
const rest=pose(0);
for(let frame=0;frame<=960;frame++){
 const {legs}=pose(frame/60);
 assert(legs.filter(chain=>chain[4][1]===0).length>=3);
 legs.forEach((chain,i)=>{
  if(chain[4][1]===0)assert.equal(chain[4][0],rest.legs[i][4][0]);
  for(let j=1;j<=4;j++){
   const length=p=>Math.hypot(p[j][0]-p[j-1][0],p[j][1]-p[j-1][1]);
   assert(Math.abs(length(chain)-length(rest.legs[i]))<1e-6);
  }
 });
}
assert.deepEqual(rest,pose(16));
