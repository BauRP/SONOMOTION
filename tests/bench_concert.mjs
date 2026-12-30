// node tests/bench_concert.mjs /path/to/baseline/web
// Compare two local renderers against the same current artwork. Do not use
// wall-clock timings as a CI assertion on machines with different hardware.
import {resolve} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {Canvas,Image,loadImage} from 'skia-canvas';
import {installBitmapCanvasSources} from './review_bitmap.mjs';
import * as current from '../web/engine.js';

if(!process.argv[2])throw Error('Pass the baseline web directory');
const baseline=await import(pathToFileURL(resolve(process.argv[2],'engine.js')).href);
if(baseline===current)throw Error('Baseline must be a separate checkout');
installBitmapCanvasSources(Canvas,Image);
const assets={};
for(const stem of ['cyan-crowd-art','cyan-crowd-people','cyan-crowd-detail',
 'live-dj','live-arm','live-fans','live-gestures']){
 const file=stem+'.webp';
 assets[file]=await loadImage(fileURLToPath(new URL('../web/'+file,import.meta.url)));
}
const contexts=[0,1].map(()=>new Canvas(960,540).getContext('2d'));
const preset={id:'37-cyan-crowd',scene:'cyanCrowd'};
const model={artist:'AUTHOR NAME',track:'Song Name'};
const times=[[],[]],engines=[baseline,current];
const song={n:720,firstBeatFrame:0,tempo:{confidence:1,periodFrames:36}};
for(let frame=0;frame<144;frame++){
 const t=frame/16,bass=Math.exp(-.18*(frame%36));
 const s={...current.emptySignal(),duration:20,bass,sub:bass,mid:.48+.31*Math.sin(t*4),
  energy:.39+bass*.4,high:.48+.27*Math.cos(t*6),beat:bass,onset:bass,rhythm:bass,
  bands:Float32Array.from({length:64},(_,i)=>.012+(.29+.5*bass)*Math.sin(i*3.76+t*(i%5+1))**4),
  wave:Float32Array.from({length:64},(_,i)=>.39*Math.sin(i*.43+t*3)),
  choreographyTime:current.choreographyTime(song,t,preset.scene)};
 for(const index of frame%2?[0,1]:[1,0]){
  const ctx=contexts[index],start=performance.now();
  ctx.reset();
  engines[index].render(ctx,preset,model,s,t,960,540,assets,{preview:true,adaptiveTier:2});
  ctx.getImageData(0,0,960,540);
  if(frame>=16)times[index].push(performance.now()-start);
 }
}
for(let k=0;k<128;k+=32){
 console.log('Mean ms, baseline/current',times.map(a=>a.slice(k,k+32).reduce((x,y)=>x+y)/32));
}
console.log('Median ms, baseline/current',times.map(a=>{
 a.sort((x,y)=>x-y);
 return (a[63]+a[64])/2;
}));
