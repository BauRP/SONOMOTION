import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {WALK_MOTION,WALK_MOTION_ASSETS} from '../web/walk-motion-data.js';
import {WALK_MEN_ASSETS,walkMenFrameTime} from '../web/walk_men.js';
import {WALK_ART_ASSETS,walkMotionImages,walkMotionSample,walkStockMotionStats,prepareWalkActors,releaseWalkMotionImages,emptySignal,render} from '../web/engine.js';
const {Canvas,loadImage}=createRequire(import.meta.url)('skia-canvas');
const load=name=>loadImage(fileURLToPath(new URL('../web/'+name,import.meta.url)));
const images=Object.fromEntries(await Promise.all([...WALK_ART_ASSETS,...WALK_MEN_ASSETS,...WALK_MOTION_ASSETS].map(async name=>[name,await load(name)])));
const atlas=walkMotionImages(images);assert(atlas);assert.equal(atlas.blur.filter(Boolean).length,3);
assert.equal(walkMotionImages({...images,'walk-motion-5.webp':null}),null);
assert(walkMotionImages({...images,'walk-motion-blur-5.webp':null}));
const geometry=new Canvas(224,280).getContext('2d');
let count=0;
for(let kind=0;kind<WALK_MOTION.length;kind++){
 const p=WALK_MOTION[kind],surface=new Canvas(atlas[kind].width,atlas[kind].height),g=surface.getContext('2d');
 g.drawImage(atlas[kind],0,0);
 const rgba=g.getImageData(0,0,surface.width,surface.height).data;
 const seen=new Uint8Array(p.w*p.h),queue=new Int32Array(seen.length);
 for(let i=0;i<p.count;i++){
  const t=kind<6?i*1.12/p.count:walkMenFrameTime(i,kind-6),sample=walkMotionSample(kind,t);
  assert.equal(sample.frame,i);assert(Math.abs(sample.dx)<1e-6);
  if(kind<6){
   const stats=walkStockMotionStats(geometry,images,kind,t);
   for(const leg of stats.legs){
    assert(leg.joints);
    for(let j=0;j<2;j++)assert(Math.abs(Math.hypot(leg.joints[j+1][0]-leg.joints[j][0],leg.joints[j+1][1]-leg.joints[j][1])-leg.lengths[j])<1e-6);
    if(leg.stance)assert(Math.abs(leg.sole[1]-stats.ground)<1e-5);
   }
  }
  const x=(i%p.cols)*p.w,y=Math.floor(i/p.cols)*p.h;
  const opaque=idx=>rgba[((y+Math.floor(idx/p.w))*surface.width+x+idx%p.w)*4+3]>=128;
  seen.fill(0);let total=0,largest=0;
  for(let pos=0;pos<seen.length;pos++){
   if(seen[pos]||!opaque(pos))continue;
   let head=0,tail=1;queue[0]=pos;seen[pos]=1;
   while(head<tail){const z=queue[head++],zx=z%p.w,zy=Math.floor(z/p.w);
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
     const nx=zx+dx,ny=zy+dy;if(nx<0||ny<0||nx>=p.w||ny>=p.h)continue;
     const q=ny*p.w+nx;if(!seen[q]&&opaque(q)){seen[q]=1;queue[tail++]=q;}
    }
   }
   total+=tail;largest=Math.max(largest,tail);
  }
  assert(total>1000,'empty pose '+kind+':'+i);
  assert(total-largest<=24,'disconnected opaque pixels '+kind+':'+i+' '+(total-largest));
  count++;
 }
 // The slowest walking rate must still advance at least one authored pose
 // on every 60 Hz sample, including the slower in-place lead.
 const rate=kind===0?.48:.88*.83;
 let prior;
 for(let i=0;i<120;i++){const now=walkMotionSample(kind,i*rate/60).frame;if(prior!==undefined)assert.notEqual(now,prior,'repeated pose '+kind);prior=now;}
}
assert.equal(count,864);
const controller=new AbortController();controller.abort();
await assert.rejects(prepareWalkActors(geometry,images,controller.signal),/cancelled/);
const start=performance.now();
assert.equal(await prepareWalkActors(geometry,images,undefined,()=>Promise.resolve()),864);
console.log('Walk: '+count+' connected unique authored poses; geometry, contact, cancellation and preparation PASS ('+Math.round(performance.now()-start)+'ms)');
const preset={id:'03-walk',scene:'walk'},model={title:'Walk',artist:'Artist',track:'Track'},signal=emptySignal();
for(const [w,h] of [[960,540],[540,960],[540,540],[540,675]]){
 const a=new Canvas(w,h),b=new Canvas(w,h),x=a.getContext('2d'),y=b.getContext('2d');
 render(x,preset,model,signal,2.25,w,h,images,{preview:true});
 render(y,preset,model,signal,2.25,w,h,images);
 assert.deepEqual(a.toBufferSync('raw',{colorType:'rgba'}),b.toBufferSync('raw',{colorType:'rgba'}),'preview/export '+w+'x'+h);
}
releaseWalkMotionImages(images);
console.log('Walk: preview/export parity, landscape/portrait/square/social PASS');
