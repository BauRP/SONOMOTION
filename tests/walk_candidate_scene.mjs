import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {render,renderWalkCandidatePreview,emptySignal,WALK_ART_ASSETS} from '../web/engine.js';
import {prepareCandidate,validateImages,prepareCandidateExpression} from '../references/human-animation/walk-sixth/candidate-player.mjs';
import {createCandidateReview} from '../references/human-animation/walk-sixth/candidate-lanes.mjs';
const {Canvas,loadImage}=createRequire(import.meta.url)('skia-canvas');
const asset=(name)=>new URL('../references/human-animation/walk-sixth/'+name,import.meta.url);
export async function verifyWalkCandidateScene(){
 const meta=JSON.parse(readFileSync(asset('art-pass6.json'),'utf8')),model=prepareCandidate(meta);
 const images=Object.fromEntries(await Promise.all(WALK_ART_ASSETS.map(async name=>[name,await loadImage(fileURLToPath(new URL('../web/'+name,import.meta.url)))])));
 const pages=await Promise.all(Array.from({length:4},(_,i)=>loadImage(fileURLToPath(asset('art-pass6-'+i+'.png')))));
 const patch=await loadImage(fileURLToPath(asset('art-pass6-blink.png')));validateImages(pages,patch);
 const face=prepareCandidateExpression(model,JSON.parse(readFileSync(asset('expression-pass6.json'),'utf8')),await loadImage(fileURLToPath(asset('expression-pass6.png'))));
 const review=createCandidateReview(model,meta.markers,pages,patch,new Canvas(160,260),face,new Canvas(24,32));
 const preset={id:'03-walk',scene:'walk',bindings:{walk:{channel:'beat',gain:.6}}},text={title:'Walk',artist:'Artist',track:'Track',lyrics:'[00:00.00]Walk\n[00:02.00]Again'},signal=emptySignal();signal.beat=.65;signal.bands.fill(.4);
 let changed=0,draws=0;
 const instrumented={...review,draw(c,lane,a,shadow){assert.equal(lane.kind,3);assert([2,6,8].includes(lane.index));draws++;review.draw(c,lane,a,shadow);}};
 for(const [w,h] of [[640,360],[360,640],[480,480],[384,480]]){
  const ctx=new Canvas(w,h).getContext('2d');
  const get=()=>Buffer.from(ctx.getImageData(0,0,w,h).data);
  for(const t of [0,1.2,2.75,5.1]){
   render(ctx,preset,text,signal,t,w,h,images);const before=get();
   renderWalkCandidatePreview(ctx,preset,text,signal,t,w,h,images,instrumented);const candidate=get();
   if(!candidate.equals(before))changed++;
   renderWalkCandidatePreview(ctx,preset,text,signal,t,w,h,images,{...review,place:()=>null});assert(get().equals(before),'fallback must match original');
   renderWalkCandidatePreview(ctx,preset,text,signal,t,w,h,images,instrumented);assert(get().equals(candidate),'candidate seek must reproduce exact pixels');
   render(ctx,preset,text,signal,t,w,h,images);assert(get().equals(before),'review must not leak into normal rendering');
  }
 }
 assert(changed>0&&draws>0,'candidate must actually render');
 assert.throws(()=>renderWalkCandidatePreview(null,{scene:'club'},text,signal,0,640,360,images,review),TypeError);
 console.log('Walk candidate full-scene rehearsal:',changed,'changed frames,',draws,'candidate draws; normal/fallback/seek preserved');
}
