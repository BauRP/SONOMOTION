import assert from 'node:assert/strict';
import {Canvas,loadImage} from 'skia-canvas';
import {render,emptySignal} from '../web/engine.js';
import {castleBars} from '../web/midnight_castle.js';
const quiet=emptySignal(),base=castleBars(quiet.bands);
const images={'keep-night.webp':await loadImage('web/keep-night.webp')};
assert.equal(base.length,64);
for(let i=0;i<64;i++){
 const bands=new Float32Array(64);bands[i]=1;
 const bars=castleBars(bands);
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
  render(ctx,{scene:'midnightCastle'},{title:'MIDNIGHT'},s,t,w,h,images);
  return Buffer.from(ctx.getImageData(0,0,w,h).data);
 }
 const first=frame(quiet,0),pulse=frame({...quiet,bands:new Float32Array(64).fill(1)},0);
 assert(!first.equals(pulse));
 assert(!first.equals(frame(quiet,2)));
 assert(first.equals(frame(quiet,0)));
}
console.log('MIDNIGHT PASS');
import {passage} from '../web/midnight_castle.js';
const variants=new Set();
for(let i=0;i<83*60;i++){
 const p=passage(i/60);if(p)variants.add(p.i);
}
assert.equal(variants.size,5);
assert(Math.abs(passage(3).stride)<1e-8);
assert.equal(passage(3).x,passage(3.2).x);
const probe=new Canvas(640,360).getContext('2d');
function shot(t){
 render(probe,{scene:'midnightCastle'},{},quiet,t,640,360,images);
 return Buffer.from(probe.getImageData(0,0,640,360).data);
}
const idle=shot(0),active=shot(3);
assert(!idle.equals(active));
for(let i=0;i<idle.length;i+=4){
 const x=i/4%640,y=Math.floor(i/2560);
 if(x<335||x>374||y<148||y>182)assert.equal(active[i],idle[i]);
}
