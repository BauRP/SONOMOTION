import assert from 'node:assert/strict';
import {Canvas,loadImage} from 'skia-canvas';
import {render,emptySignal} from '../web/engine.js';
import {stormBeaconBars} from '../web/storm_beacon.js';
const quiet=emptySignal(),base=stormBeaconBars(quiet.bands);
const images={'beacon.webp':await loadImage('web/beacon.webp')};
assert.equal(base.length,64);
for(let i=0;i<64;i++){
 const bands=new Float32Array(64);bands[i]=1;
 const bars=stormBeaconBars(bands);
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
  render(ctx,{scene:'stormBeacon'},{title:'STORM BEACON'},s,t,w,h,images);
  return Buffer.from(ctx.getImageData(0,0,w,h).data);
 }
 const first=frame(quiet,0),pulse=frame({...quiet,bands:new Float32Array(64).fill(1)},0);
 assert(!first.equals(pulse));
 assert(!first.equals(frame(quiet,2)));
 assert(first.equals(frame(quiet,0)));
}
console.log('STORM BEACON PASS');
import {beamDirection,breakers} from '../web/storm_beacon.js';
assert.equal(new Set(breakers.map(b=>b.period)).size,18);
assert.equal(beamDirection(0).x,1);
assert.equal(beamDirection(4.5).x,-1);
assert.equal(beamDirection(9).x,1);
assert(beamDirection(2.25).depth>.99&&beamDirection(6.75).depth<-.99);
