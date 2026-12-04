import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {stageEventsAt,stagePigmentPose,stageLampPose,stageCaptionBoxes,stageCaptionMotion,signalAt,render,emptySignal,prepareStageTextures,stageTextureDiagnostics} from '../web/engine.js';
const {Canvas}=createRequire(import.meta.url)('skia-canvas');
const n=760,frames=new Float32Array(n*71),wave=new Float32Array(n*64);
const full={n,stride:71,frames,wave};
function cue(at){
 frames[at*71+65]=.93;frames[at*71+67]=.85;frames[at*71+68]=.86;frames[at*71+69]=.95;frames[at*71+70]=1;
}
cue(70);cue(595);cue(685);
const before=stageEventsAt(full,69/60),born=stageEventsAt(full,70/60),peak=stageEventsAt(full,76/60),dark=stageEventsAt(full,155/60);
assert.equal(before.length,0);assert(born.length>=2);assert(peak.length>=2);assert.equal(dark.length,0);
assert(peak.every(x=>stagePigmentPose(x,1280,720).fade>0));
const block=(start,count)=>({n:count,stride:71,frameOffset:start,frames:frames.subarray(start*71,(start+count)*71),wave:wave.subarray(start*64,(start+count)*64)});
for(let frame=600;frame<710;frame++){
 assert.deepEqual(stageEventsAt(full,frame/60),stageEventsAt(block(600,160),(frame-600)/60,block(0,600)));
}
const continuous={n:180,stride:71,frames:new Float32Array(180*71),wave:new Float32Array(180*64)};
for(let i=0;i<180;i++){continuous.frames[i*71+68]=.8;continuous.frames[i*71+65]=.7;continuous.frames[i*71+69]=.7;}
assert.equal(stageEventsAt(continuous,2).length,0,'Sustained sound must not leave permanent blobs');
const p={scene:'stage'},model={title:'Ән / Song',subtitle:'Музыкальная визуализация'};
for(const [w,h] of [[640,360],[360,640]]){
 const canvas=new Canvas(w,h),c=canvas.getContext('2d');
 function draw(at){const s=signalAt(full,at/60);s.stageEvents=stageEventsAt(full,at/60);render(c,p,model,s,at/60,w,h);return canvas.toBufferSync('png');}
 const a=draw(76),b=draw(155);assert(!a.equals(b));draw(604);assert(a.equals(draw(76)),'Seeking must reproduce the exact same pigment frame');
 function saturated(){const a=c.getImageData(0,0,w,h).data;let count=0;for(let i=0;i<a.length;i+=4){const hi=Math.max(a[i],a[i+1],a[i+2]),lo=Math.min(a[i],a[i+1],a[i+2]);if(hi>75&&hi-lo>45)count++;}return count;}
 draw(76);const lit=saturated();draw(155);assert(lit>100,'Visible coloured pigment required');assert.equal(saturated(),0,'No coloured remnants after lifetime');
}
console.log('Stage pigment: real cue births, finite decay, no persistent colour, block boundary and deterministic seek PASS');

const music={...emptySignal(),beat:1,bass:.9,onset:.8,energy:.8};
for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
 const u=Math.min(w,h),silent=emptySignal();
 for(const lower of [false,true]){
  const m=stageCaptionMotion(silent,1,u,lower);
  assert.equal(Math.abs(m.x)+Math.abs(m.y)+Math.abs(m.rotation),0);
  assert.equal(m.scale,1);
  const a=stageCaptionMotion(music,1,u,lower),b=stageCaptionMotion(music,1.05,u,lower);
  assert.notDeepEqual(a,b);assert(Math.abs(a.x)<=u*.009&&Math.abs(a.y)<=u*.006&&a.scale<=1.045);
 }
 assert.notDeepEqual(stageCaptionMotion(music,1,u,false),stageCaptionMotion(music,1,u,true));
 for(const side of [-2,-1,1,2]){
  const poses=Array.from({length:100},(_,i)=>stageLampPose(w,h,i*.1,music,side));
  assert(Math.max(...poses.map(x=>x.angle))-Math.min(...poses.map(x=>x.angle))>2.2);
  assert(Math.max(...poses.map(x=>x.aimY))-Math.min(...poses.map(x=>x.aimY))>u*.25);
  assert(poses.every(x=>x.footprint>=0&&x.footprint<=w&&Number.isFinite(x.aimX)));
 }
}
console.log('Stage art: bounded independent musical title/subtitle shake and four moving-head beam trajectories PASS');

for(const [w,h] of [[960,540],[540,960]]){
 const canvas=new Canvas(w,h),c=canvas.getContext('2d'),p={scene:'stage'};
 const draw=(s,t)=>{render(c,p,{title:'',subtitle:''},s,t,w,h);return c.getImageData(0,0,w,h).data;};
 const quiet=draw(emptySignal(),2.4),lit=draw({...music,stageEvents:[{seed:23,age:.12,life:1,strength:.94,high:.8}]},2.4);
 let floorMin=255,floorMax=0,detail=0,white=0,colored=0;
 for(let y=Math.floor(h*.74);y<Math.floor(h*.94);y++)for(let x=1;x<w;x++){
  const i=(y*w+x)*4,v=quiet[i];floorMin=Math.min(floorMin,v);floorMax=Math.max(floorMax,v);
  if(Math.abs(v-quiet[i-4])>=5)detail++;
 }
 for(let i=0;i<lit.length;i+=4){
  const hi=Math.max(lit[i],lit[i+1],lit[i+2]),lo=Math.min(lit[i],lit[i+1],lit[i+2]);
  if(lo>230)white++;if(hi>150&&hi-lo>50)colored++;
 }
 assert(floorMax-floorMin>45&&detail>100,'Ground must have visible reflected highlights and material detail');
 assert(white>40&&colored>100,'Bright white cores and saturated pigment are visible');
 const first=canvas.toBufferSync('png');draw(emptySignal(),7);draw({...music,stageEvents:[{seed:23,age:.12,life:1,strength:.94,high:.8}]},2.4);
 assert(first.equals(canvas.toBufferSync('png')),'Cached material rendering must be repeatable');
}
console.log('Stage material: rendered ground relief, bright light, pigment saturation, deterministic cached drawing PASS');

for(const [w,h] of [[960,540],[540,960]]){
 const canvas=new Canvas(w,h),c=canvas.getContext('2d'),model={title:'',subtitle:''},p={scene:'stage'},event={seed:23,age:.10,life:.62,strength:.94,high:.8};
 // Isolate reflection by selecting an event whose source lies wholly above the floor.
 let e=event;
 for(let i=0;i<200;i++){e={...event,seed:i+1};const pose=stagePigmentPose(e,w,h);if(pose.y+pose.r*pose.expand*1.7<h*.70)break;}
 const pose=stagePigmentPose(e,w,h);assert(pose.y+pose.r*pose.expand*1.7<h*.70);
 const s={...emptySignal(),stageEvents:[]};
 render(c,p,model,s,2,w,h);const baseline=c.getImageData(0,0,w,h).data;
 render(c,p,model,{...s,stageEvents:[e]},2,w,h);const result=c.getImageData(0,0,w,h).data;
 let upper=0,floor=0,maxFloor=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4,d=Math.max(Math.abs(result[i]-baseline[i]),Math.abs(result[i+1]-baseline[i+1]),Math.abs(result[i+2]-baseline[i+2]));
  if(y>=h*.70){floor+=d;maxFloor=Math.max(maxFloor,d);}else upper+=d;
 }
 assert(upper>1000,'A visible source must remain');
 assert(maxFloor<=30&&floor<upper*.42,'Floor receives only weak diffuse colour, not a second burst');
}
console.log('Stage: actual pixels confirm diffuse-only pigment reflection in both orientations PASS');

const rhythm={n:180,stride:71,frames:new Float32Array(180*71),wave:new Float32Array(180*64)};
for(const at of [73,83,102]){
 rhythm.frames[at*71+65]=.9;rhythm.frames[at*71+68]=.8;rhythm.frames[at*71+69]=.9;rhythm.frames[at*71+70]=1;
}
// Two real beat starts inside the same former 18-frame cell are not suppressed.
assert(!stageEventsAt(rhythm,72.9/60).some(e=>e.seed===73*17+23));
assert(stageEventsAt(rhythm,73/60).some(e=>e.seed===73*17+23&&e.age===0));
assert(stageEventsAt(rhythm,83/60).some(e=>e.seed===83*17+23&&e.age===0));
assert(stageEventsAt(rhythm,83.5/60).some(e=>e.seed===83*17+23&&Math.abs(e.age-.5/60)<1e-9));
assert.equal(stageEventsAt(rhythm,160/60).length,0);
const atlasCanvas=new Canvas(640,360),atlasContext=atlasCanvas.getContext('2d');
const cancelled=new AbortController();cancelled.abort();
await assert.rejects(prepareStageTextures(atlasContext,cancelled.signal),/отменена/);
await prepareStageTextures(atlasContext);
const prepared=stageTextureDiagnostics();assert.equal(prepared.ready,true);assert.equal(prepared.cached,200);
for(let i=0;i<180;i++){
 const s=signalAt(rhythm,i/60);s.stageEvents=stageEventsAt(rhythm,i/60);
 render(atlasContext,p,model,s,i/60,640,360);
}
assert.deepEqual(stageTextureDiagnostics(),prepared,'Prepared stage must not allocate or regenerate burst textures during render');
await prepareStageTextures(atlasContext);assert.deepEqual(stageTextureDiagnostics(),prepared);
console.log('Stage performance: every measured beat, fractional audio time, fixed prewarmed atlas and zero texture builds during playback PASS');

 // Plasma Storm regression: independent original layout, identical absolute timing,
 // all saturated palette entries and four stationary emitter mounts.
const palette=new Set(Array.from({length:800},(_,seed)=>stagePigmentPose({seed,age:.09,life:.65,strength:1},960,540).color));
assert.deepEqual([...palette].sort(),['#ff3808','#eaff00','#ff0072','#bb18ff','#009dff','#00ffe4','#65ff00','#ff7900'].sort());
for(const [w,h] of [[640,360],[360,640],[540,540],[540,675]]){
 const c=new Canvas(w,h),g=c.getContext('2d'),boxes=stageCaptionBoxes(w,h);
 for(const b of Object.values(boxes)){assert(b.x-b.w/2>=0&&b.x+b.w/2<=w&&b.y-b.h/2>=0&&b.y+b.h/2<=h);}
 assert(boxes.title.y+boxes.title.h/2<boxes.subtitle.y-boxes.subtitle.h/2);
 const lamps=[-2,-1,1,2].map(side=>stageLampPose(w,h,.5,music,side));
 assert.equal(new Set(lamps.map(l=>l.x+':'+l.y)).size,4);
 assert(lamps.every(l=>l.power>0&&l.footprint>=0&&l.footprint<=w));
 const saved=new Map(),before=stageTextureDiagnostics();
 for(let frame=66;frame<=106;frame++){
  const t=frame/60,s=signalAt(rhythm,t);s.stageEvents=stageEventsAt(rhythm,t);
  render(g,p,model,s,t,w,h);if(frame%2===0)saved.set(frame,Buffer.from(g.getImageData(0,0,w,h).data));
 }
 for(let i=53;i>=33;i--){
  const t=i/30,s=signalAt(rhythm,t);s.stageEvents=stageEventsAt(rhythm,t);
  render(g,p,model,s,t,w,h);assert(saved.get(i*2).equals(Buffer.from(g.getImageData(0,0,w,h).data)),'30/60 FPS absolute-time mismatch');
 }
 assert.deepEqual(stageTextureDiagnostics(),before,'No new atlas work in any aspect ratio');
}
console.log('Plasma Storm: all eight original saturated colours, four separate lights, caption safe areas and 30/60 FPS absolute-time identity in all four formats PASS');
