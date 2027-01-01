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

// The app supplies block-local time plus the frame offset for export.
for(const cut of [60,61,72,210,216,225]){
 const prev={...data,n:cut,frames:data.frames.subarray(0,cut*71)};
 const curr={...data,n:data.n-cut,frameOffset:cut,frames:data.frames.subarray(cut*71)};
 for(let i=cut;i<cut+60;i++)
  assert.deepEqual(strike(curr,(i-cut)/60+cut/60,prev),strike(data,i/60));
}
import {execFileSync} from 'node:child_process';
import {emptySignal,render} from '../web/engine.js';
const unpack=name=>execFileSync(process.env.PYTHON||'python',['-c',
 "import zipfile,sys;from pathlib import Path;from server import read_preset;"+
 "p=Path('experimental/82-storm-wave.mvpreset');read_preset(p,check_resources=True);"+
 "sys.stdout.buffer.write(zipfile.ZipFile(p).read(sys.argv[1]))",name]);
const preset=JSON.parse(unpack('manifest.json'));
const resources={};
for(const n of preset.assets)resources[n]=await loadImage(unpack(n));
for(const [w,h] of [[640,360],[360,640],[400,500],[400,400]]){
 const ctx=new Canvas(w,h).getContext('2d');
 function frame(preview,bolt){
  render(ctx,preset,{artist:'STORM',track:'WAVE'},
   {...emptySignal(),bands:new Float32Array(64).fill(.36),stormStrike:bolt},
   1,w,h,resources,{preview});
  return Buffer.from(ctx.getImageData(0,0,w,h).data);
 }
 const before=frame(false,null);
 const after=frame(false,strike(data,1));
 assert(!before.subarray(4*w*Math.ceil(.76*h)).equals(after.subarray(4*w*Math.ceil(.76*h))));
 assert(after.equals(frame(true,strike(data,1))));
 assert(before.equals(frame(false,null)));
}
console.log('Storm pack, reflected strike, block transitions and preview/export parity PASS');
