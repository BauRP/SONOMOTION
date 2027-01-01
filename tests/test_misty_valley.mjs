import assert from 'node:assert/strict';
import {Canvas,loadImage} from 'skia-canvas';
import {valleyBars,gust} from '../web/misty_valley.js';
import {render,emptySignal} from '../web/engine.js';
const images={};
for(const name of ['valley.webp','valley-firs.webp'])
 images[name]=await loadImage('web/'+name);
assert.equal(images['valley-firs.webp'].width,3*496);
for(let i=0;i<6;i++){
 let rest=0,peak=0;
 for(let f=1;f<=2400;f++){
  const a=gust(f/60,i);
  assert(Math.abs(a-gust((f-1)/60,i))<.002);
  if(a===0)rest++;
  peak=Math.max(peak,Math.abs(a));
 }
 assert(rest>1200&&peak>.01&&peak<.05);
}
assert.notEqual(gust(2,4),gust(2,5));
const quiet=emptySignal(),base=valleyBars(quiet.bands);
for(let k=0;k<64;k++){
 const bands=new Float32Array(64);bands[k]=1;
 const bars=valleyBars(bands);
 assert(bars.some((b,i)=>b.height>base[i].height));
 assert(bars.every((b,i)=>b.y===base[i].y&&b.y-b.height>.5));
}
for(const [w,h] of [[640,360],[360,640],[400,400],[360,450]]){
 const ctx=new Canvas(w,h).getContext('2d');
 function frame(s,t){
  render(ctx,{scene:'mistyValley'},{title:'MISTY VALLEY'},s,t,w,h,images);
  return Buffer.from(ctx.getImageData(0,0,w,h).data);
 }
 const a=frame(quiet,2);
 assert(!a.equals(frame({...quiet,bands:new Float32Array(64).fill(.8)},2)));
 assert(!a.equals(frame(quiet,7)));
 assert(a.equals(frame(quiet,2)));
}
console.log('Misty Valley: 6 gusts with pauses, 64 bins, four ratios, seek PASS');
