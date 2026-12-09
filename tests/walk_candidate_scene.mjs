import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {render,renderWalkCandidatePreview,emptySignal,WALK_ART_ASSETS} from '../web/engine.js';
import {WALK_SIXTH_ASSETS} from '../web/walk_sixth.js';
import {loadCandidateBundle,packCandidateMetadata} from '../references/human-animation/walk-sixth/candidate-bundle.mjs';
const {Canvas,loadImage}=createRequire(import.meta.url)('skia-canvas');
const asset=(name)=>new URL('../references/human-animation/walk-sixth/'+name,import.meta.url);
export async function verifyWalkCandidateScene(){
 const readJSON=async name=>JSON.parse(readFileSync(asset(name),'utf8'));
 const compact=await readJSON('candidate-compact.json');
 assert.deepEqual(compact,packCandidateMetadata(await readJSON('art-pass6.json'),await readJSON('expression-pass6.json')));
 const images=Object.fromEntries(await Promise.all(WALK_ART_ASSETS.map(async name=>[name,await loadImage(fileURLToPath(new URL('../web/'+name,import.meta.url)))])));
 const opts={readJSON,loadImage:name=>loadImage(fileURLToPath(asset(name.replace('pass6','pass17')))),makeCanvas:(w,h)=>new Canvas(w,h)};
 const review=await loadCandidateBundle(opts);
 const candidateFiles=['art-pass6-0.png','art-pass6-1.png','art-pass6-2.png','art-pass6-3.png','expression-pass6.png'];
 const candidateImages={...images,...Object.fromEntries(await Promise.all(WALK_SIXTH_ASSETS.map(async(name,i)=>{
  const installed=new URL('../web/'+name,import.meta.url),source=asset(candidateFiles[i].replace('pass6','pass17'));
  assert(readFileSync(installed).equals(readFileSync(source)),name+' must match final art pass');
  return [name,await loadImage(fileURLToPath(installed))];
 })))};
 await assert.rejects(loadCandidateBundle({...opts,loadImage:async()=>({width:0,height:0})}));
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
   render(ctx,preset,text,signal,t,w,h,candidateImages);assert(get().equals(candidate),'normal rendering with complete prepared resources must match review');
   render(ctx,preset,text,signal,t,w,h,candidateImages,{preview:true});assert(get().equals(candidate),'normal preview/export parity');
   const incomplete={...candidateImages};delete incomplete[WALK_SIXTH_ASSETS[4]];
   render(ctx,preset,text,signal,t,w,h,incomplete);assert(get().equals(before),'incomplete candidate set must keep original');
   render(ctx,{...preset,id:'other-walk'},text,signal,t,w,h,candidateImages);assert(get().equals(before),'other preset must retain original');
   renderWalkCandidatePreview(ctx,preset,text,signal,t,w,h,images,{...review,place:()=>null});assert(get().equals(before),'fallback must match original');
   renderWalkCandidatePreview(ctx,preset,text,signal,t,w,h,images,instrumented);assert(get().equals(candidate),'candidate seek must reproduce exact pixels');
   render(ctx,preset,text,signal,t,w,h,images);assert(get().equals(before),'review must not leak into normal rendering');
  }
 }
 assert(changed>0&&draws>0,'candidate must actually render');
 assert.throws(()=>renderWalkCandidatePreview(null,{scene:'club'},text,signal,0,640,360,images,review),TypeError);
 console.log('Walk candidate full-scene rehearsal:',changed,'changed frames,',draws,'candidate draws; normal/fallback/seek preserved');
}
