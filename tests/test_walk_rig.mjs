import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {startTestServer} from './test_server_process.mjs';
import {WALK_RIG} from '../web/walk-rig-data.js';
import {WALK_GAIT_FIELDS,WALK_CAPTURE_GAITS} from '../web/walk-gait-data.js';
import {WALK_RIG_ASSETS,walkRigGait,walkRigClock,walkRigImages,walkRigPose,walkRigScale,walkRigSpeed,drawWalkRig,prepareWalkRig,releaseWalkRig} from '../web/walk_rig.js';
import {prepareWalkActors,render,emptySignal,walkLayout,walkTraffic} from '../web/engine.js';
const {Canvas,loadImage}=createRequire(import.meta.url)('skia-canvas');
// Use the exact stock ZIP and HTTP asset route used by the installed
// application, not a loose source file that could be missing in the build.
const home=mkdtempSync(join(tmpdir(),'sono-walk-rig-')),child=startTestServer(home);
let images,decode,transfer;
try{
 const base=await child.ready,list=await (await fetch(base+'/api/presets')).json(),preset=list.presets.find(p=>p.id==='03-walk');
 assert(preset&&WALK_RIG_ASSETS.every(name=>preset.assets.includes(name)));
 assert(preset.assets.includes('walk-motion-poster.webp'));
 assert(!preset.assets.some(name=>name.startsWith('walk-motion-')&&name!=='walk-motion-poster.webp'));
 const start=performance.now(),files=await Promise.all(WALK_RIG_ASSETS.map(async name=>{
  const res=await fetch(base+'/asset/03-walk/'+name+'?rev='+encodeURIComponent(preset._revision));
  assert(res.ok,name);assert.equal(res.headers.get('content-type'),'image/webp');
  const bytes=Buffer.from(await res.arrayBuffer());assert.deepEqual(bytes,readFileSync(new URL('../web/'+name,import.meta.url)));
  return [name,bytes];
 }));
 transfer=performance.now()-start;
 const bytes=files.reduce((n,[,b])=>n+b.length,0);assert(bytes<500000,'Oversized initial rig bundle');
 const decodeStart=performance.now();images=Object.fromEntries(await Promise.all(files.map(async ([name,b])=>[name,await loadImage(b)])));
 decode=performance.now()-decodeStart;
 console.log('Walk rig: actual revision package via HTTP, '+bytes+' bytes, parallel transfer '+transfer.toFixed(1)+'ms PASS');
}finally{await child.stop();rmSync(home,{recursive:true,force:true});}
assert(walkRigImages(images));assert.equal(walkRigImages({...images,[WALK_RIG_ASSETS[0]]:null}),null);
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),near=(a,b,e=1e-5)=>assert(Math.abs(a-b)<e,JSON.stringify([a,b,e]));
let samples=0,maxStance=0,maxSwing=0,maxJump=0,maxHeadStep=0,minNeckArea=Infinity;
assert.deepEqual(WALK_CAPTURE_GAITS.map(c=>c.source),['07_01','07_04','07_12','93_07']);
for(const c of WALK_CAPTURE_GAITS){assert.equal(c.track.length,48);assert(c.track.every(r=>r.length===WALK_GAIT_FIELDS.length&&r.every(Number.isFinite)));assert.equal(c.swing.length,2);assert(c.swing.every(tr=>tr[0][0]===0&&tr[0][1]===0&&tr.at(-1)[0]===1&&tr.at(-1)[1]===0));}
const bandPoint=(b,x,y)=>[x+b.sx*y+b.tx,(1+b.sy)*y+b.ty];
const matrixPoint=(m,x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
const triArea=([a,b,c])=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
// The source's enclosed ponytail hole was opaque white. Verify the exact
// cleaned face reference AND the actual body texture, not only the final
// silhouette count. Genuine skin and dark hair must remain opaque.
const tiles=WALK_RIG.map(d=>{const c=new Canvas(d.width,d.height),g=c.getContext('2d');g.drawImage(images[d.name],0,0);return g;});
const tilePixel=(k,t,x,y)=>{const d=WALK_RIG[k],r=d.parts[t];return tiles[k].getImageData(r[0]+x*d.scale,r[1]+y*d.scale,1,1).data;};
for(const [x,y] of [[82,40],[80,48],[80,50],[78,51],[79,51]]){
 assert.equal(tilePixel(5,'faceRef',x,y)[3],0,'opaque white in ponytail opening');
 assert(tilePixel(5,'body',x,y)[3]<32,'white opening still filled in render asset');
}
assert.equal(tilePixel(5,'faceRef',103,69)[3],0);
assert.equal(tilePixel(4,'faceRef',98,50)[3],0,'white stripe on loose hair');
for(const [x,y] of [[67,50],[58,46],[89,22],[92,52]])assert(tilePixel(5,'faceRef',x,y)[3]>245,'hair or facial skin removed');
// Hair of both short-source male characters used to hit the top crop.
for(let k=6;k<8;k++){const d=WALK_RIG[k],[x,y,w]=d.parts.body,p=tiles[k].getImageData(x,y,w,1).data;assert(p.filter((_,i)=>i%4===3).every(a=>a<128),'opaque flat crop on hair');}
console.log('Walk cutout: exact white residue removed, real hair/skin retained, both top contours preserved PASS');
const actualActors=[{kind:0,slot:-1},...Array.from({length:12},(_,slot)=>{
 const lane=walkTraffic(1280,720,0,slot);return {kind:lane.kind===3?6:lane.kind===6?7:lane.kind,slot};
})];
// Eight art identities plus the twelve actual lanes; repeated outfits must
// still have different cadences, lengths and arm trajectories.
const identities=Array.from({length:8},(_,kind)=>({kind,slot:-1}));
const gaits=identities.map(({kind,slot})=>walkRigGait(kind,slot));
assert.equal(new Set(gaits.map(g=>g.period)).size,8);
assert.equal(new Set(gaits.map(g=>g.stride)).size,8);
assert.equal(new Set(actualActors.map(({kind,slot})=>walkRigGait(kind,slot).period.toFixed(5))).size,13);
assert.equal(new Set(actualActors.map(({kind,slot})=>walkRigGait(kind,slot).stride.toFixed(5))).size,13);
assert(gaits.every(g=>g.stance>Math.max(g.legPhase,1-g.legPhase)));
assert.equal(new Set(WALK_RIG.map(d=>d.headJoint[4])).size,8);
assert.equal(WALK_RIG[3].headJoint[5],0);
assert(WALK_RIG[3].neckFit&&WALK_RIG[3].neckFit.length>=7&&WALK_RIG[3].neckFit.length<=8);
assert(WALK_RIG.every((d,i)=>i===3||!d.neckFit));
const clockAt=(k,slot,target)=>{let lo=target-1,hi=target+1;for(let i=0;i<55;i++){const mid=(lo+hi)/2;if(walkRigClock(k,mid,slot)<target)lo=mid;else hi=mid;}return (lo+hi)/2;};
for(const {kind:k,slot} of actualActors){
 const g=walkRigGait(k,slot);let correlation=0,minRate=Infinity,maxRate=-Infinity;
 for(let j=0;j<1200;j++){
  const t=j/120,p=walkRigPose(k,t,slot);const rate=(walkRigClock(k,t+.001,slot)-walkRigClock(k,t,slot))/.001;
  assert(rate>.94&&rate<1.06);minRate=Math.min(minRate,rate);maxRate=Math.max(maxRate,rate);
  // Opposite arm and leg travel: the forward foot is accompanied by
  // a backward upper arm at initial contact.
  correlation+=Math.cos(p.phase*2*Math.PI)*(p.arms[0].upper-.018);
 }
 assert(correlation< -20,'arm is swinging in phase with its own leg');
 assert(maxRate-minRate>.025,'clock has no natural pace variation');
}
console.log('Walk gait: 8 distinct identities, 13 distinct visible actor signatures, variable pace, counter-swing PASS');
for(const {kind:k,slot} of [...identities,...actualActors]){
 const d=WALK_RIG[k],g=walkRigGait(k,slot);assert.equal(d.legs[0].lengths[0],d.legs[1].lengths[0]);assert.equal(d.legs[0].lengths[1],d.legs[1].lengths[1]);
 assert.deepEqual(d.legs[0].sole,d.legs[1].sole);assert(d.head>=1.05&&d.head<=1.10);
 let prior=null;
 for(let i=0;i<=2400;i++){
  const t=i*g.period*3/2400,p=walkRigPose(k,t,slot);assert(p.legs.some(l=>l.stance));
  assert(p.bodyBands.length===4);
  for(let j=0;j<3;j++){
   const a=p.bodyBands[j],b=p.bodyBands[j+1];near(a.hi,b.lo);near(dist(bandPoint(a,0,a.hi),bandPoint(b,0,b.lo)),0);near(dist(bandPoint(a,100,a.hi),bandPoint(b,100,b.lo)),0);
  }
  const h=p.head,m=h.matrix;near(m[0]*m[3]-m[1]*m[2],1);near(Math.hypot(m[0],m[1]),1);near(Math.hypot(m[2],m[3]),1);
  assert(Math.abs(p.headAngle)<.22);
  if(k===3){
   // A collar-anchored neck, not a temporary visual tilt. The head's
   // actual neck attachment stays above the sweater through every step.
   near(dist(matrixPoint(m,d.headJoint[0],d.headJoint[1]),h.pivot),0);
   near(h.collar[1]-h.pivot[1],d.neckFit.length);
   near(h.collar[0]-h.pivot[0],d.neckFit.forward);
   assert(Math.abs(Math.atan2(h.collar[0]-h.pivot[0],h.collar[1]-h.pivot[1]))<.10);
   const ear=matrixPoint(m,70,40),shoulderX=(p.arms[0].shoulder[0]+p.arms[1].shoulder[0])/2;
   assert(ear[0]-shoulderX>-10&&ear[0]-shoulderX<3,'head protrudes beyond its anatomical shoulder');
  }
  const shared=new Map();
  for(const tr of h.triangles){
   const area=triArea(tr.dst)/triArea(tr.src);minNeckArea=Math.min(minNeckArea,area);assert(area>.45&&area<(k===3?1.6:1.5),'neck mesh folded or stretched');
   for(let j=0;j<3;j++){const src=tr.src[j],dst=tr.dst[j],key=src.join(',');
    if(shared.has(key))near(dist(dst,shared.get(key)),0);else shared.set(key,dst);
    const bound=src[1]===h.top?matrixPoint(m,...src):bandPoint(p.bodyBands.find(b=>src[1]<=b.hi)??p.bodyBands.at(-1),...src);
    near(dist(bound,dst),0);
   }
  }
  if(prior){const jump=dist(matrixPoint(m,d.hips[0],20),matrixPoint(prior.head.matrix,d.hips[0],20));maxHeadStep=Math.max(maxHeadStep,jump);assert(jump<.40);}
  for(let j=0;j<2;j++){
   const l=p.legs[j],a=p.arms[j];assert(l.knee);
   near(dist(l.hip,l.knee),l.lengths[0]);near(dist(l.knee,l.ankle),l.lengths[1]);
   near(dist(a.shoulder,a.elbow),a.lengths[0]);near(dist(a.elbow,a.wrist),a.lengths[1]);
   assert(Math.abs(l.angle)<=.255,'foot pitch excessive');
   const bottom=Math.max(...d.legs[j].sole.map(([x,y])=>l.ankle[1]+x*Math.sin(l.angle)+y*Math.cos(l.angle)));
   near(bottom,-l.lift);if(l.stance)near(bottom,0);else if(l.phase>g.stance+1e-7&&l.phase<1-1e-7)assert(l.lift>0,'swing shoe drags on floor');
   const [L,M]=l.lengths,r=dist(l.hip,l.ankle),bend=(Math.PI-Math.acos((L*L+M*M-r*r)/(2*L*M)))*180/Math.PI;
   if(l.stance){maxStance=Math.max(maxStance,bend);assert(bend<36);}else{maxSwing=Math.max(maxSwing,bend);assert(bend<58);}
   // The knee stays on the anatomically forward side of the hip-ankle axis.
   assert((l.ankle[0]-l.hip[0])*(l.knee[1]-l.hip[1])-(l.ankle[1]-l.hip[1])*(l.knee[0]-l.hip[0])>0);
   if(prior){
    for(const key of ['hip','knee','ankle']){const jump=dist(l[key],prior.legs[j][key]);maxJump=Math.max(maxJump,jump);assert(jump<.70,'discontinuous '+k+':'+i+':'+key+' '+jump);}
    for(const key of ['shoulder','elbow','wrist'])assert(dist(a[key],prior.arms[j][key])<.35);
    if(l.stance&&prior.legs[j].stance&&l.phase>prior.legs[j].phase){
     const delta=walkRigClock(k,t,slot)-walkRigClock(k,t-g.period*3/2400,slot);
     near(l.x-prior.legs[j].x,g.stride/(g.stance*g.period)*delta,1e-5);
    }
   }
  }
  samples++;prior=p;
 }
 // Phase boundaries have continuous positions despite the intentionally
 // non-periodic clock; solve real time corresponding to each contact event.
 for(const edge of [0,1-g.legPhase,g.stance,g.stance-g.legPhase,1,2,2+g.stance]){
  const t=clockAt(k,slot,edge*g.period);
  const a=walkRigPose(k,t-1e-7,slot),b=walkRigPose(k,t+1e-7,slot);
  for(let j=0;j<2;j++)for(const key of ['hip','knee','ankle'])assert(dist(a.legs[j][key],b.legs[j][key])<.002);
 }

}
// Check actual moving crowd positions, not just local skeleton coordinates.
// The speed of each lane must exactly cancel its support-foot travel for
// both directions, at all visible positions and lane-specific playback rates.
let plantedChecks=0,maxSlide=0,rollingChecks=0,maxRollingSlip=0;
for(const [w,h] of [[1280,720],[540,960]])for(let lane=0;lane<12;lane++){
 const first=walkTraffic(w,h,0,lane),kind=first.kind===3?6:first.kind===6?7:first.kind;
 const lead=walkLayout(w,h).leadScale,unit=first.scale*180/244*walkRigScale(kind);
 let last=null;
 for(let i=0;i<=720;i++){
  const a=walkTraffic(w,h,i/120,lane,lead,walkRigSpeed(kind,lane),kind),pose=walkRigPose(kind,a.phaseTime,lane);
  const feet=pose.legs.map((f,j)=>{
   const ca=Math.cos(f.angle),sa=Math.sin(f.angle),points=WALK_RIG[kind].legs[j].sole;
   let vertex=0,max=-Infinity;for(let v=0;v<points.length;v++){const [x,y]=points[v],value=x*sa+y*ca;if(value>max){max=value;vertex=v;}}
   const [x,y]=points[vertex];
   return {stance:f.stance,phase:f.phase,x:a.x-a.dir*f.x*unit,vertex,contact:a.x-a.dir*(f.ankle[0]+x*ca-y*sa)*unit};
  });
  if(last&&a.alpha>0&&last.a.alpha>0&&Math.abs(a.x-last.a.x)<w*.25){
   for(let j=0;j<2;j++)if(feet[j].stance&&last.feet[j].stance&&feet[j].phase>last.feet[j].phase){
    const slide=Math.abs(feet[j].x-last.feet[j].x);maxSlide=Math.max(maxSlide,slide);
    assert(slide<1e-6,'support foot moved in scene: '+lane+' '+slide);plantedChecks++;
    if(feet[j].vertex===last.feet[j].vertex){
     const rolling=Math.abs(feet[j].contact-last.feet[j].contact);maxRollingSlip=Math.max(maxRollingSlip,rolling);assert(rolling<.008,'sole rocker slipped '+rolling);rollingChecks++;
    }
   }
  }
  last={a,feet};
 }
}
assert(plantedChecks>4000&&rollingChecks>3000);console.log('Walk rig: '+plantedChecks+' world-space planted contacts, max slip '+maxSlide.toExponential(2)+' px; '+rollingChecks+' real sole vertex contacts, max rocker slip '+maxRollingSlip.toExponential(2)+' px PASS');
// Browser bitmap branch: abort while eight textures are being prepared,
// ensure every late texture is disposed and a later selection can retry.
const originals=globalThis.createImageBitmap,fake=Object.fromEntries(WALK_RIG.map(d=>[d.name,{width:d.width,height:d.height}]));
let started=0,closed=0,resolveBatch=[];
try{
 globalThis.createImageBitmap=()=>{started++;return new Promise(resolve=>resolveBatch.push(()=>resolve({close(){closed++;}})));};
 const cancelled=new AbortController(),work=prepareWalkRig(fake,()=>{throw Error('Unexpected fallback');},cancelled.signal);
 assert.equal(started,8);cancelled.abort();for(const resolve of resolveBatch)resolve();
 await assert.rejects(work,/cancelled/);assert.equal(closed,8);
 globalThis.createImageBitmap=async()=>({close(){closed++;}});
 // Two overlapping requests may race but must keep only one texture per
 // person, dispose all redundant bitmaps, and release the retained group.
 await Promise.all([prepareWalkRig(fake,()=>{throw Error('Unexpected fallback');}),prepareWalkRig(fake,()=>{throw Error('Unexpected fallback');})]);
 releaseWalkRig(fake);assert.equal(closed,24);
}finally{if(originals===undefined)delete globalThis.createImageBitmap;else globalThis.createImageBitmap=originals;}
console.log('Walk rig: parallel first decode, cancellation, retry and duplicate texture cleanup PASS');
const geometry=new Canvas(224,280).getContext('2d'),abort=new AbortController();abort.abort();
await assert.rejects(prepareWalkActors(geometry,images,abort.signal),/cancelled/);
const begin=performance.now();assert.equal(await prepareWalkActors(geometry,images),8);const prep=performance.now()-begin;
console.log('Walk head: rigid rotations, continuous mesh boundaries, minimum neck triangle area ratio '+minNeckArea.toFixed(3)+' PASS');
console.log('Walk rig: '+samples+' arbitrary poses, paired bones, continuous contact, knee bend max '+maxStance.toFixed(1)+'°/'+maxSwing.toFixed(1)+'°, max adjacent joint step '+maxJump.toFixed(3)+'px, head '+maxHeadStep.toFixed(3)+'px PASS; decode '+decode.toFixed(1)+'ms prepare '+prep.toFixed(1)+'ms');
let rasters=0;
for(const {kind:k,slot} of [...identities,...actualActors])for(let i=0;i<24;i++){
 const c=new Canvas(224,280),g=c.getContext('2d');g.translate(112,264);
 const t=i/24*walkRigGait(k,slot).period;
 const pose=walkRigPose(k,t,slot);
 assert(drawWalkRig(g,images[WALK_RIG[k].name],k,t,t,0,null,pose));
 if(k===3){
  const {pivot,collar}=pose.head;
  for(const a of [0,.25,.5,.75,1]){
   const x=Math.round(112+pivot[0]*(1-a)+collar[0]*a),y=Math.round(264+pivot[1]*(1-a)+collar[1]*a);
   assert(g.getImageData(x,y,1,1).data[3]>180,'neck open gap at anatomical axis');
  }
 }
 const pixels=g.getImageData(0,0,224,280).data,n=224*280,seen=new Uint8Array(n),queue=new Int32Array(n);
 let total=0,largest=0,bottom=-1;
 for(let q=0;q<n;q++){
  if(pixels[q*4+3]>=128)bottom=Math.max(bottom,Math.floor(q/224));
  if(seen[q]||pixels[q*4+3]<128)continue;
  seen[q]=1;queue[0]=q;let head=0,tail=1;
  while(head<tail){
   const s=queue[head++],x=s%224,y=Math.floor(s/224);
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const xx=x+dx,yy=y+dy,r=yy*224+xx;if(xx<0||xx>=224||yy<0||yy>=280||seen[r]||pixels[r*4+3]<128)continue;
    queue[tail++]=r;seen[r]=1;
   }
  }
  total+=tail;largest=Math.max(largest,tail);
 }
 assert(total>1000);assert(bottom>=262&&bottom<=265,'rendered shoe off floor '+k+':'+i+' bottom '+bottom);assert(total-largest<=35,'isolated body fragment '+k+':'+i+' '+(total-largest));rasters++;
}
console.log('Walk rig: '+rasters+' raster poses, no large detached parts PASS');
const p={id:'03-walk',scene:'walk'},m={title:'Walk',artist:'Artist',track:'Track'},s=emptySignal();
for(const [w,h] of [[960,540],[540,960],[540,540],[540,675]]){
 const a=new Canvas(w,h),b=new Canvas(w,h);
 render(a.getContext('2d'),p,m,s,2.25,w,h,images,{preview:true});render(b.getContext('2d'),p,m,s,2.25,w,h,images);
 assert.deepEqual(a.toBufferSync('raw',{colorType:'rgba'}),b.toBufferSync('raw',{colorType:'rgba'}));
}
console.log('Walk rig: matching preview/export at four formats PASS');

// Peak change of knee velocity on the eight source rigs, in rig px/frame².
// Include both legs and full stance-to-swing transitions at the export rate.
{
 const changes=[];
 for(let k=0;k<8;k++){
  let a,b;
  for(let frame=0;frame<600;frame++){
   const pose=walkRigPose(k,frame/60);
   if(a)for(const side of [0,1]){
    const [p,q,r]=[a,b,pose].map(x=>x.legs[side].knee);
    changes.push(Math.hypot(p[0]-2*q[0]+r[0],p[1]-2*q[1]+r[1]));
   }
   a=b;b=pose;
  }
 }
 changes.sort((a,b)=>a-b);
 const p99=changes[Math.floor(changes.length*.99)],peak=changes.at(-1);
 assert(p99<1.05&&peak<1.75,'abrupt knee acceleration at 60 FPS');
 console.log('Knee acceleration p99 / peak',p99,peak,'PASS');
}
