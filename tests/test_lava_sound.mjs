import assert from 'node:assert/strict';
import {Canvas,loadImage} from 'skia-canvas';
import {render,emptySignal} from '../web/engine.js';
import {plume,lavaBars} from '../web/lava_sound.js';
const images={'caldera.webp':await loadImage('web/caldera.webp')};
for(const far of [true,false]){
 const length=far?6.9:7.65;
 assert.equal(plume(0,0,far).width,0);
 assert.equal(plume(0,0,far).alpha,0);
 assert(plume(length-.001,0,far).alpha<.001);
 for(let i=1;i<240;i++){
  const a=plume(length*(i-1)/240,0,far),b=plume(length*i/240,0,far);
  assert(b.y<a.y&&b.width>a.width&&Math.abs(a.alpha-b.alpha)<.05);
 }
}
const quiet=emptySignal(),rest=lavaBars(quiet.bands);
for(let k=0;k<64;k++){
 const bands=new Float32Array(64);bands[k]=1;
 assert(lavaBars(bands).some((b,i)=>b.height>rest[i].height));
}
for(const [w,h] of [[960,540],[360,640],[400,400],[360,450]]){
 const ctx=new Canvas(w,h).getContext('2d');
 function frame(s,t){
  render(ctx,{scene:'lavaSound'},{title:'LAVA SOUND'},s,t,w,h,images);
  return Buffer.from(ctx.getImageData(0,0,w,h).data);
 }
 const a=frame(quiet,1);
 const b=frame(quiet,2);
 if(w===960){
  const change=(x,y)=>Math.abs(a[4*(y*w+x)+1]-b[4*(y*w+x)+1]);
  let flow=0,smoke=0;
  for(let y=447;y<530;y++)for(let x=0;x<960;x++){
   if(x>790)assert.equal(change(x,y),0);
   if(change(x,y)>8)flow++;
  }
  for(let y=120;y<185;y++)for(let x=266;x<360;x++)if(change(x,y)>2)smoke++;
  assert(flow>500&&smoke>60);
 }
 assert(!a.equals(frame({...quiet,bands:new Float32Array(64).fill(.9),bass:.9},1)));
 assert(a.equals(frame(quiet,1)));
}
console.log('Lava Sound: flow, banks, both ash columns, 64 bins, four ratios, seek PASS');
