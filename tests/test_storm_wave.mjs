import assert from 'node:assert/strict';
import {Canvas,loadImage} from 'skia-canvas';
import {strike,storm} from '../experimental/storm_wave.mjs';
const data={n:360,stride:71,frames:new Float32Array(360*71)};
for(let i=0;i<360;i++)data.frames[i*71+70]=1;
for(let i=0;i<360;i++)assert.equal(strike(data,i/60),null);
for(let i=60;i<160;i++)data.frames[i*71+65]=.9;
data.frames[210*71+65]=1;
data.frames[216*71+65]=1;
assert.equal(strike(data,1).id,60);
assert.equal(strike(data,2),null);
assert.equal(strike(data,3.6).id,210);
assert.notEqual(strike(data,1).x,strike(data,3.5).x);
const slice={...data,frameOffset:110,n:250,frames:data.frames.slice(110*71)};
for(let i=170;i<360;i++)assert.deepEqual(strike(slice,i/60),strike(data,i/60));
const images={};
for(const n of ['thunder-sky.webp','thunder-cloud.webp'])images[n]=await loadImage('web/'+n);
for(const [w,h] of [[640,360],[360,640],[400,500],[400,400]]){
  const ctx=new Canvas(w,h).getContext('2d');
  function draw(t){
    storm(ctx,w,h,t,{bands:new Float32Array(64).fill(.51)},images,strike(data,t));
    return Buffer.from(ctx.getImageData(0,0,w,h).data);
  }
  const a=draw(1);
  assert(!a.equals(draw(2)));
  assert(a.equals(draw(1)));
}
console.log('storm draft: silence, sustained bass, retrigger, seek and four ratios PASS');
