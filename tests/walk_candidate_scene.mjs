import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {render,renderWalkCandidatePreview,emptySignal,WALK_ART_ASSETS,prepareWalkActors,walkPreviewClock,walkArtSwingSample,walkPeriodicTrack,walkPeriodicSample} from '../web/engine.js';
import {WALK_SIXTH_ASSETS} from '../web/walk_sixth.js';
import {MEN,MEN_MESH_MASKS,menPose,menLegMesh,menTextureMesh,menArmJoints,drawMenCandidate} from '../references/human-animation/walk-new-men/rig.mjs';
import {loadCandidateBundle,packCandidateMetadata} from '../references/human-animation/walk-sixth/candidate-bundle.mjs';
const {Canvas,loadImage}=createRequire(import.meta.url)('skia-canvas');
const asset=(name)=>new URL('../references/human-animation/walk-sixth/'+name,import.meta.url);
export async function verifyWalkCandidateScene(){
 for(let n=0;n<2;n++){
  const d=MEN[n],img=await loadImage(fileURLToPath(new URL('../references/human-animation/walk-new-men/'+d.file,import.meta.url))),c=new Canvas(320,320).getContext('2d');
  for(let i=0;i<120;i++){
   const t=i/60,p=menPose(d,t,n);
   for(const [key,l] of [['front',d.front],['back',d.back]]){
    const j=p[key],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
    const mesh=menLegMesh(l,j);assert(mesh&&mesh.triangles.every(t=>!t.folded));assert(dist(mesh.dest[2][1],j.knee)<1e-8);
    assert(Math.abs(dist(j.hip,j.knee)-dist(l.j[0],l.j[1]))<1e-7);
    assert(Math.abs(dist(j.knee,j.ankle)-dist(l.j[1],l.j[2]))<1e-7);
    assert(Math.abs(j.hip[0]-l.j[0][0]-p.bodyX)<1e-7&&Math.abs(j.hip[1]-l.j[0][1]-p.bodyY)<1e-7);
    assert(Math.abs(Math.max(...j.sole.map(q=>q[1]+j.ankle[1]))-(d.height-2-j.lift))<1e-6);
   }
   const arms=MEN_MESH_MASKS[n].arm,pose=menArmJoints(n,p);assert(menTextureMesh(arms,pose,18,.9));
   if(i%10===0){c.clearRect(0,0,320,320);assert(drawMenCandidate(c,img,n,t,160,285,240,i%20===0?-1:1));assert(c.getImageData(0,0,320,320).data.some((v,j)=>j%4===3&&v>128));}
  }
 }

 const periodicKeys=[0,.09,.32,.63,.83,1],periodicValues=[[0,2],[4,1],[6,-2],[2,-4],[-2,0],[0,2]],periodic=walkPeriodicTrack(periodicKeys,periodicValues);
 for(let i=0;i<periodicKeys.length;i++)assert.deepEqual(walkPeriodicSample(periodic,periodicKeys[i]),periodicValues[i]);
 for(const k of periodicKeys.slice(0,-1)){const e=1e-7,a=walkPeriodicSample(periodic,k-e),b=walkPeriodicSample(periodic,k),d=walkPeriodicSample(periodic,k+e);b.forEach((v,i)=>assert(Math.abs((v-a[i])/e-(d[i]-v)/e)<.002));}
 let clock=walkPreviewClock(null,1,0,true);
 clock=walkPreviewClock(clock,1,1000/60,true);assert(clock.time>1&&clock.time<1.018);
 clock=walkPreviewClock(clock,1,2000/60,true);assert(clock.time>1.032&&clock.time<=1.034);
 for(let i=3;i<15;i++)clock=walkPreviewClock(clock,1,i*1000/60,true);
 assert.equal(clock.time,1.034);assert.equal(walkPreviewClock(clock,1,250,false).time,1);
 assert.equal(walkPreviewClock(clock,.5,250,true).time,.5);
 assert.equal(walkPreviewClock(clock,5,250,true).time,5);
 for(let half=0;half<2;half++)for(let i=0;i<12;i++){
  const a=walkArtSwingSample(half,i/12),b=walkArtSwingSample(half,(i+1)/12);
  for(let j=0;j<=16;j++){
   const p=walkArtSwingSample(half,(i+j/16)/12);
   for(const joint of ['knee','ankle'])for(let axis=0;axis<2;axis++){
    const v=p[joint][axis];assert(v>=Math.min(a[joint][axis],b[joint][axis])-1e-9&&v<=Math.max(a[joint][axis],b[joint][axis])+1e-9);
   }
  }
 }
 const readJSON=async name=>JSON.parse(readFileSync(asset(name),'utf8'));
 const compact=await readJSON('candidate-compact.json');
 assert.deepEqual(compact,packCandidateMetadata(await readJSON('art-pass6.json'),await readJSON('expression-pass6.json')));
 const corrected=await readJSON('candidate-compact19.json');
 assert.deepEqual(corrected,{...compact,rootTravel:compact.rootTravel*.86,rows:compact.rows.map(r=>r.map((x,i)=>i===0?x*.86:i>=5?(i%2===1?80+(x-80)*.86:247+(x-247)*.86):x))});
 const images=Object.fromEntries(await Promise.all(WALK_ART_ASSETS.map(async name=>[name,await loadImage(fileURLToPath(new URL('../web/'+name,import.meta.url)))])));
 const opts={readJSON:name=>readJSON(name==='candidate-compact.json'?'candidate-compact19.json':name),loadImage:name=>loadImage(fileURLToPath(asset(name.replace('pass6','pass19')))),makeCanvas:(w,h)=>new Canvas(w,h)};
 const review=await loadCandidateBundle(opts);
 const candidateFiles=['art-pass6-0.png','art-pass6-1.png','art-pass6-2.png','art-pass6-3.png','expression-pass6.png'];
 const candidateImages={...images,...Object.fromEntries(await Promise.all(WALK_SIXTH_ASSETS.map(async(name,i)=>{
  const installed=new URL('../web/'+name,import.meta.url),source=asset(candidateFiles[i].replace('pass6','pass19'));
  assert(readFileSync(installed).equals(readFileSync(source)),name+' must match final art pass');
  return [name,await loadImage(fileURLToPath(installed))];
 })))};
 const warmContext=new Canvas(640,360).getContext('2d');
 assert(await prepareWalkActors(warmContext,candidateImages,undefined,async()=>{})>0);
 const cancelled=new AbortController();cancelled.abort();
 await assert.rejects(prepareWalkActors(warmContext,candidateImages,cancelled.signal),/cancelled/);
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
