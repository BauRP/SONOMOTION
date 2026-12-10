import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {render,renderWalkCandidatePreview,emptySignal,WALK_ART_ASSETS,prepareWalkActors,walkPreviewClock,walkArtSwingSample,walkPeriodicTrack,walkPeriodicSample} from '../web/engine.js';
import {WALK_SIXTH_ASSETS} from '../web/walk_sixth.js';
import {MEN,MEN_MESH_MASKS,menPose,menLegMesh,menTextureMesh,menArmJoints,menArmMesh,menNearArmMesh,menNearJoints,menCheekPixels,menLipPixels,menEyeTexturePixels,menGarmentUnderlay,menHiddenHandGuide,menHiddenFingerPose,menHiddenPalmPose,menHiddenSleeveArt,menHiddenNearHandGuide,menNearSleeveGuide,menNearSleevePlan,menJoinArtGuide,menJoinArtPlan,menMeshPoint,menHandArtFrame,walkLegArtGuide,walkLegArtPlan,menHeadAngle,menHeadMesh,menHairMesh,menFaceGuide,menVisibleDigitGuide,menNearDigitGuide,menDigitBend,menFaceMotion,menArmSwing,menElbowBend,menLiftVariation,menStepProfile,menUpperBands,menUpperPoint,drawMenCandidate,WALK_MEN_ASSETS,WALK_MEN_PHASES,walkMenFrameTime,walkMenFrameSample,walkMenSpeed,walkMenImages,prepareWalkMen,drawWalkMan} from '../web/walk_men.js';
import {loadCandidateBundle,packCandidateMetadata} from '../references/human-animation/walk-sixth/candidate-bundle.mjs';
const {Canvas,loadImage}=createRequire(import.meta.url)('skia-canvas');
const asset=(name)=>new URL('../references/human-animation/walk-sixth/'+name,import.meta.url);
export async function verifyWalkCandidateScene(){
 assert.deepEqual(menMeshPoint({triangles:[{source:[[0,0],[2,0],[0,2]],dest:[[1,2],[3,2],[1,4]]}]},[.5,.5]),[1.5,2.5]);
 for(let index=0;index<2;index++){
  const g=index===0?{wrist:[111,134],axis:[-.099503719,.99503719]}:{wrist:[84,111],axis:[-.559972,.829959]};
  for(let i=0;i<120;i++)for(const near of [false,true])assert(menHandArtFrame(index,menPose(MEN[index],walkMenFrameTime(i,index),index),near,g));
 }
 for(let index=0;index<2;index++){
  const d=MEN[index],rgba=new Uint8ClampedArray(d.width*d.height*4);
  for(let y=40;y<152;y++)for(let x=48;x<104;x++){const k=(y*d.width+x)*4;rgba[k]=rgba[k+1]=rgba[k+2]=40+(x+y)%55;rgba[k+3]=255;}
  const guide=menJoinArtGuide(rgba,index);assert(guide?.neck&&guide?.hip);
  for(let i=0;i<120;i++){
   const plan=menJoinArtPlan(index,menPose(d,walkMenFrameTime(i,index),index),guide);
   assert.equal(plan.length,2);assert(plan.every(p=>p.outline.flat().every(Number.isFinite)&&p.inner.flat().every(Number.isFinite)));
  }
  assert.equal(menJoinArtGuide(new Uint8ClampedArray(rgba.length),index),null);
 }
 for(let index=0;index<2;index++){
  const d=MEN[index],rgba=new Uint8ClampedArray(d.width*d.height*4);
  for(let y=125;y<d.height;y++)for(let x=0;x<d.width;x++){const p=(y*d.width+x)*4;rgba[p]=rgba[p+1]=rgba[p+2]=45+(x+y)%55;rgba[p+3]=255;}
  for(const [side,name] of ['front','back'].entries()){
   const leg=d[name],guide=walkLegArtGuide(rgba,d.width,d.height,leg.j,MEN_MESH_MASKS[index][name].leg,22);
   assert(guide,'connected original fabric guide');
   for(let i=0;i<120;i++){
    const pose=menPose(d,walkMenFrameTime(i,index),index)[name],plan=walkLegArtPlan([pose.hip,pose.knee,pose.ankle],guide);assert(plan);
    assert.equal(plan.panels.length,10);
    assert.deepEqual(plan.panels[4].outline[1],plan.panels[5].outline[0]);
    assert.deepEqual(plan.panels[4].outline[2],plan.panels[5].outline[3]);
   }
  }
 }

 for(let index=0;index<2;index++){
  const d=MEN[index],rgba=new Uint8ClampedArray(d.width*d.height*4);
  for(let y=55;y<151;y++)for(let x=65;x<130;x++){const p=(y*d.width+x)*4;rgba[p]=rgba[p+1]=rgba[p+2]=45+(x+y)%55;rgba[p+3]=255;}
  const guide=menNearSleeveGuide(rgba,index);assert(guide);
  for(let i=0;i<120;i++){
   const plan=menNearSleevePlan(index,menPose(d,walkMenFrameTime(i,index),index),guide);assert(plan);
   assert.deepEqual(plan.panels[0].outline[1],plan.panels[1].outline[0]);
   assert.deepEqual(plan.panels[0].outline[2],plan.panels[1].outline[3]);
   assert(plan.panels.every(p=>p.outline.flat().every(Number.isFinite)));
  }
  assert.equal(menNearSleeveGuide(new Uint8ClampedArray(rgba.length),index),null);
 }
 for(let n=0;n<2;n++){
  const d=MEN[n],rgba=new Uint8ClampedArray(d.width*d.height*4);
  for(let y=55;y<140;y++)for(let x=15;x<85;x++){
   const i=(y*d.width+x)*4;rgba[i]=rgba[i+1]=rgba[i+2]=80;rgba[i+3]=255;
  }
  const sleeve=menHiddenSleeveArt(rgba,n);assert(sleeve);
  let count=0;for(let i=3;i<sleeve.length;i+=4){assert(sleeve[i]<=rgba[i]);if(sleeve[i]){count++;assert(sleeve[i-3]<100);}}
  assert(count>=35);assert.equal(menHiddenNearHandGuide(rgba,n),null);
 }

 for(let n=0;n<2;n++)for(let k=0;k<120;k++){
  const guide={length:12,lo:-3,hi:4},p=menHiddenPalmPose(guide,k*Math.PI/60,n);
  assert(p&&p.palm.length===8&&p.thumb.length===6);
  for(const q of [...p.palm,...p.thumb,...p.crease])assert(q.every(Number.isFinite)&&q[0]>=0&&q[0]<=guide.length&&q[1]>=guide.lo&&q[1]<=guide.hi);
  assert.equal(menHiddenPalmPose({...guide,length:3},0,n),null);
 }

 for(let n=0;n<2;n++){
  const d=MEN[n],distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
  for(let i=0;i<=120;i++){
   const p=menPose(d,i*1.12/120/(n?.93:1),n),v=menNearJoints(n,p);
   assert(v);
   for(let j=0;j<2;j++)assert(Math.abs(distance(v.source[j],v.source[j+1])-distance(v.joints[j],v.joints[j+1]))<1e-8);
   if(n===1)assert(Math.hypot(...v.wrist)<=.251);
  }
 }
 const digit={root:2,tip:11,side:0,radius:2};
 assert.deepEqual(menDigitBend(digit,2,0,1,0,0),[0,0]);
 assert.deepEqual(menDigitBend(digit,11,3,1,0,0),[0,0]);
 assert(menDigitBend(digit,11,0,2,0,0).some(v=>Math.abs(v)>.05));
 for(let n=0;n<2;n++)assert.equal(menNearDigitGuide(new Uint8ClampedArray(MEN[n].width*MEN[n].height*4),n),null);
 for(let n=0;n<2;n++){
  const d=MEN[n],src=new Uint8ClampedArray(d.width*d.height*4);
  for(let y=68;y<128;y++)for(let x=49;x<95;x++)src.set([80,85,90,255],(y*d.width+x)*4);
  const hidden=menGarmentUnderlay(src,n);assert(hidden&&hidden.some((v,i)=>i%4===3&&v));
  for(let i=3;i<hidden.length;i+=4)assert(hidden[i]<=src[i]);
  assert.equal(menGarmentUnderlay(new Uint8ClampedArray(src.length),n),null);
 }
 for(let n=0;n<2;n++){
  const guide={length:11,lo:-3,hi:3};
  for(let i=0;i<=24;i++){
   const p=menHiddenFingerPose(guide,i*Math.PI/12,n);
   assert.equal(p.length,2);
   for(const f of p){assert.equal(f.outline.length,6);assert(f.outline.flat().every(Number.isFinite));assert(Math.hypot(f.tip[0]-f.root[0],f.tip[1]-f.root[1])<=guide.length*.57);}
  }
  assert.equal(menHiddenHandGuide(new Uint8ClampedArray(MEN[n].width*MEN[n].height*4),n),null);
 }
 const cheek={w:10,h:7,pixels:new Uint8ClampedArray(280)};
 for(let y=0;y<7;y++)for(let x=0;x<10;x++)cheek.pixels.set([100+y*20,120+y*15,140+y*10,255],(y*10+x)*4);
 const lips={...cheek,cx:4,cy:3},lipOut=new Uint8ClampedArray(280);
 assert(menEyeTexturePixels(lips,.8,.3,.2,lipOut));assert(lipOut.some((v,i)=>v!==lips.pixels[i]));
 for(let y=0;y<7;y++)for(let x=0;x<10;x++)if(!x||!y||x===9||y===6)for(let c=0;c<4;c++)assert.equal(lipOut[(y*10+x)*4+c],lips.pixels[(y*10+x)*4+c]);
 assert(menEyeTexturePixels(lips,0,0,0,lipOut));assert.deepEqual(lipOut,lips.pixels);
 assert(menLipPixels(lips,.55,.32,lipOut));assert(lipOut.some((v,i)=>v!==lips.pixels[i]));
 for(let y=0;y<7;y++)for(let x=0;x<10;x++)if(!x||!y||x===9||y===6)for(let c=0;c<4;c++)assert.equal(lipOut[(y*10+x)*4+c],lips.pixels[(y*10+x)*4+c]);
 assert(menLipPixels(lips,0,0,lipOut));assert.deepEqual(lipOut,lips.pixels);
 const cheekOut=new Uint8ClampedArray(280);
 assert(menCheekPixels(cheek,.4,cheekOut));assert(cheekOut.some((v,i)=>v!==cheek.pixels[i]));
 for(let y=0;y<7;y++)for(let x=0;x<10;x++)if(!x||!y||x===9||y===6)for(let c=0;c<4;c++)assert.equal(cheekOut[(y*10+x)*4+c],cheek.pixels[(y*10+x)*4+c]);
 // Authored knee/shin folds and verified-tip articulation keep all
 // pre-existing anatomical anchors and retain the conservative fallback.
 for(let n=0;n<2;n++){
  const d=MEN[n],wrist=MEN_MESH_MASKS[n].arm[2];
  assert.equal(menVisibleDigitGuide(new Uint8ClampedArray(d.width*d.height*4),n),null);
  const guide={wrist,axis:[-.6,.8],normal:[-.8,-.6],digits:[{side:-2,root:4,tip:10,radius:2.5},{side:2,root:5,tip:11,radius:2.5}]};
  let refined=0;
  for(let i=0;i<=120;i++){
   const p=menPose(d,i*1.12/120/(n?.93:1),n);
   for(const [side,key] of [[0,'front'],[1,'back']]){
    const base=menLegMesh(d[key],p[key]),mesh=menLegMesh(d[key],p[key],p.phase,n,side);
    assert(mesh&&mesh.triangles.every(t=>!t.folded));assert.deepEqual(mesh.dest,base.dest);
    if(mesh.fabric){refined++;assert.deepEqual(mesh.fabric.dest.at(-1),base.dest.at(-1));assert.deepEqual(mesh.fabric.dest[1],base.dest[1]);}
   }
   const hand=menArmMesh(n,p,guide);assert(hand?.fingers?.visibleDigits===2&&hand.triangles.every(t=>!t.folded));
   for(let k=0;k<3;k++)assert.deepEqual(hand.fingers.dest[0][k*3],hand.dest[3][k]);
  }
  assert(refined>180);
 }
 // Secondary hair and cloth move independently without changing the face
 // transform or the garment's exterior and sleeve attachment.
 for(let n=0;n<2;n++){
  let hairRange=0,clothRange=0;
  for(let i=0;i<=120;i++){
   const p=menPose(MEN[n],i*1.12/120/(n?.93:1),n),h=menHairMesh(n,p),head=menHeadMesh(n,p);
   assert(h&&h.triangles.every(q=>!q.folded));
   assert.equal(h.angle,head.angle);assert.deepEqual(h.pivot,head.pivot);
   assert.deepEqual(h.source.at(-1),h.dest.at(-1));
   for(let row=0;row<h.source.length;row++)if(h.source[row][0][1]>=20&&h.source[row][0][1]<=36)for(let j=0;j<h.source[row].length;j++){
    const [x,y]=h.source[row][j],dx=x-h.pivot[0],dy=y-h.pivot[1],a=h.angle;
    assert(Math.hypot(h.dest[row][j][0]-(h.pivot[0]+dx*Math.cos(a)-dy*Math.sin(a)),h.dest[row][j][1]-(h.pivot[1]+dx*Math.sin(a)+dy*Math.cos(a)))<1e-8);
   }
   hairRange=Math.max(hairRange,Math.abs(h.dx));
   const parts=menUpperBands(n,p).map(b=>menNearArmMesh(n,p,b,true));
   for(let j=0;j<parts.length;j++){
    const v=parts[j];if(!v)continue;
    assert(v.triangles.every(q=>!q.folded));clothRange=Math.max(clothRange,Math.abs(v.flutter??0));
    for(let k=0;k<v.source.length;k++){
     assert.deepEqual(v.source[k][0],v.dest[k][0]);assert.deepEqual(v.source[k].at(-1),v.dest[k].at(-1));
    }
    if(j&&parts[j-1])assert.deepEqual(parts[j-1].dest.at(-1),v.dest[0]);
   }
  }
  assert(hairRange>.8&&clothRange>1);
  let brow=0,gazeMin=0,gazeMax=0,fingerPhases=0;
  for(let i=0;i<320;i++){
   const f=menFaceMotion(i*.05,n);
   brow=Math.max(brow,f.brow);gazeMin=Math.min(gazeMin,f.gaze);gazeMax=Math.max(gazeMax,f.gaze);
   if(f.blink===1)assert.equal(Math.abs(f.gaze),0);
   if(menArmMesh(n,menPose(MEN[n],i*.05,n))?.fingers)fingerPhases++;
  }
  assert(brow>.2&&brow<=.55);assert(gazeMin<-.3&&gazeMax>.4);assert(fingerPhases>300);
 }

 for(let n=0;n<2;n++){
  const d=MEN[n],rgba=new Uint8ClampedArray(d.width*d.height*4),paint=(x,y,v)=>rgba.set([v,v,v,255],(y*d.width+x)*4);
  for(let y=16;y<39;y++)for(let x=50;x<70;x++)paint(x,y,215);
  for(const [x,y] of [[59,23],[60,23],[59,24],[56,32],[57,32]])paint(x,y,55);
  const guide=menFaceGuide(rgba,n);assert(guide?.eye&&guide?.mouth);
  assert(guide.eye.ink.length>=2&&guide.mouth.ink.length>=2);
  assert(!menFaceGuide(new Uint8ClampedArray(rgba.length),n));
  let peak=0,expression=0,last=0;
  for(let i=0;i<=16000;i+=2){const motion=menFaceMotion(i/1000,n);assert(motion.blink>=0&&motion.blink<=1&&motion.mouth>=0&&motion.mouth<=.38+1e-9);assert(Math.abs(motion.blink-last)<.06);last=motion.blink;peak=Math.max(peak,motion.blink);expression=Math.max(expression,motion.mouth);}
  assert(peak===1&&expression>.3);
 }
 for(let n=0;n<2;n++){
  const d=MEN[n],img=await loadImage(fileURLToPath(new URL('../references/human-animation/walk-new-men/'+d.file,import.meta.url))),c=new Canvas(320,320).getContext('2d');
  for(let i=0;i<120;i++){
   const t=i/60,p=menPose(d,t,n);
   for(const [key,l] of [['front',d.front],['back',d.back]]){
    const j=p[key],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
    const mesh=menLegMesh(l,j);assert(mesh&&mesh.triangles.every(t=>!t.folded));assert(dist(mesh.dest[2][1],j.knee)<1e-8);assert(dist(mesh.dest[4][1],j.ankle)<1e-8);
    assert(Math.abs(dist(j.hip,j.knee)-dist(l.j[0],l.j[1]))<1e-7);
    assert(Math.abs(dist(j.knee,j.ankle)-dist(l.j[1],l.j[2]))<1e-7);
    assert(Math.abs(j.hip[0]-l.j[0][0]-p.bodyX)<1e-7&&Math.abs(j.hip[1]-l.j[0][1]-p.bodyY)<1e-7);
    assert(Math.abs(Math.max(...j.sole.map(q=>q[1]+j.ankle[1]))-(d.height-2-j.lift))<1e-6);
   }
   const arms=MEN_MESH_MASKS[n].arm,pose=menArmJoints(n,p),upper=menUpperBands(n,p);assert(menTextureMesh(arms,pose,18,.9));
   assert.deepEqual(pose[0],menUpperPoint(n,p,arms[0],upper));
   for(let j=0;j<upper.length;j++){
    const b=upper[j];assert(b.scaleY>.75&&b.scaleY<1.25);
    if(j){const a=upper[j-1],y=b.y;assert(Math.abs(a.shear*y+a.xOffset-b.shear*y-b.xOffset)<1e-8);assert(Math.abs(a.scaleY*y+a.yOffset-b.scaleY*y-b.yOffset)<1e-8);}
   }
   assert(Math.abs(menUpperPoint(n,p,[80,135],upper)[1]-135-p.bodyY)<1e-8);
   assert(Math.abs(menUpperPoint(n,p,[80,135],upper)[0]-80-p.bodyX)<1e-8);
   if(i%10===0){c.clearRect(0,0,320,320);assert(drawMenCandidate(c,img,n,t,160,285,240,i%20===0?-1:1));assert(c.getImageData(0,0,320,320).data.some((v,j)=>j%4===3&&v>128));}
  }
 }

 for(let n=0;n<2;n++){
  const d=MEN[n],rate=n===0?1:.93,period=1.12/rate;
  let improved=0;
  for(let i=-2400;i<=2400;i++){
   const t=(i+.123)*period/2400,s=walkMenFrameSample(t,n),q=walkMenFrameTime(s.frame,n),actual=menPose(d,t,n),cached=menPose(d,q,n);
   assert(s.frame>=0&&s.frame<WALK_MEN_PHASES&&Math.abs(s.dx)<.6);
   for(const key of ['front','back'])if(actual[key].stance&&cached[key].stance&&Math.abs(actual[key].referenceX-cached[key].referenceX)<2){
    const before=cached[key].referenceX-actual[key].referenceX;
    assert(Math.abs(before+s.dx)<1e-8,'subframe planted reference remains locked');
    if(Math.abs(before)>1e-5)improved++;
   }
   const next=walkMenFrameSample(t+period,n);assert.equal(s.frame,next.frame);assert(Math.abs(s.dx-next.dx)<1e-8);
  }
  assert(improved>3000,'both directions of frame rounding exercised');
  assert(walkMenSpeed(n)>0);assert.equal(walkMenFrameSample(NaN,n),null);
 }
 // Recorded elbow flexion preserves the authored bone lengths and shoulder.
 for(let n=0;n<2;n++){
  const src=MEN_MESH_MASKS[n].arm,dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  let min=Infinity,max=-Infinity;
  for(let i=0;i<=24;i++){
   const t=i/24,h=1e-7,v=menElbowBend(t,n);
   assert(Math.abs((v-menElbowBend(t-h,n))/h-(menElbowBend(t+h,n)-v)/h)<.001);
  }
  for(let i=0;i<=960;i++){
   const phase=i/960,v=menElbowBend(phase,n),p=menPose(MEN[n],phase*1.12/(n?.93:1),n),j=menArmJoints(n,p);
   assert(Math.abs(v)<=.09+1e-9&&Math.abs(v-menElbowBend(phase+1,n))<1e-9);
   assert(Math.abs(dist(j[0],j[1])-dist(src[0],src[1]))<1e-8);
   assert(Math.abs(dist(j[1],j[2])-dist(src[1],src[2]))<1e-8);
   assert(menArmMesh(n,p)?.triangles.every(t=>!t.folded));
   min=Math.min(min,v);max=Math.max(max,v);
  }
  assert(max-min>.10);
 }
 // Measured secondary swing remains continuous, bounded and individual.
 for(let i=0;i<2;i++){
  for(let k=0;k<=24;k++){
   const t=k/24,h=1e-7,v=menArmSwing(t,i);
   assert(Math.abs((v-menArmSwing(t-h,i))/h-(menArmSwing(t+h,i)-v)/h)<.001);
  }
  for(let k=0;k<=960;k++){
   const t=k/960,v=menArmSwing(t,i);
   assert(Number.isFinite(v)&&Math.abs(v)<.295);
   assert(Math.abs(v-menArmSwing(t+1,i))<1e-9);
  }
  assert(menArmSwing(0,i)<-.15&&menArmSwing(.5,i)>.15);
 }
 assert(Array.from({length:24},(_,k)=>Math.abs(menArmSwing(k/24,0)-menArmSwing(k/24,1))).some(v=>v>.01));
 // Check the contact profile on both sides of heel strike and toe off.
 // Acceleration converges to the same value as the stance, without
 // changing the original support length or nominal gait period.
 for(const t of [0,.62]){
  const h=1e-6,a=menStepProfile(t-2*h),b=menStepProfile(t-h),c=menStepProfile(t),d=menStepProfile(t+h),e=menStepProfile(t+2*h);
  for(const key of ['x','lift','footAngle']){
   const left=(a[key]-2*b[key]+c[key])/(h*h),right=(c[key]-2*d[key]+e[key])/(h*h);
   assert(Math.abs(left-right)<.8,'no contact acceleration step: '+key);
   assert(Math.abs((c[key]-b[key])/h-(d[key]-c[key])/h)<.005);
  }
 }
 for(let i=0;i<=2400;i++){
  const phase=i/2400,p=menStepProfile(phase),q=menStepProfile(phase+1);
  assert(Math.abs(p.x-q.x)<1e-9&&Math.abs(p.lift-q.lift)<1e-9&&Math.abs(p.footAngle-q.footAngle)<1e-9);
  assert(p.lift>=0&&p.lift<20&&p.footAngle>=-.28-1e-9&&p.footAngle<=.30+1e-9);
  if(p.stance)assert(Math.abs(p.x-64*(p.phase/.62-.5))<1e-9&&p.lift===0);
 }
 // The two feet use distinct measured lift shapes, but never alter contact
 // speed, rolling shoe angles or the planted sole's reference.
 for(let n=0;n<2;n++)for(let side=0;side<2;side++){
  let diff=0;
  for(let i=0;i<=1200;i++){
   const phase=i/1200,p=menStepProfile(phase,n,side),base=menStepProfile(phase),next=menStepProfile(phase+1,n,side);
   assert(p.stance===base.stance&&p.x===base.x&&p.footAngle===base.footAngle);
   assert(Math.abs(p.lift-next.lift)<1e-8&&p.lift>=0&&Math.abs(p.lift-base.lift)<.5);
   if(p.stance)assert.equal(p.lift,0);
   diff+=Math.abs(p.lift-base.lift);
  }
  assert(diff>10);
  for(const phase of [0,.62,...Array.from({length:11},(_,i)=>.62+.38*(i+1)/12)]){
   const h=1e-7,p=menStepProfile(phase,n,side),l=menStepProfile(phase-h,n,side),r=menStepProfile(phase+h,n,side);
   assert(Math.abs((p.lift-l.lift)/h-(r.lift-p.lift)/h)<.01);
  }
 }
 for(let n=0;n<2;n++)for(let i=0;i<=960;i++){
  const p=menPose(MEN[n],i*1.12/960/(n?.93:1),n),j=menArmJoints(n,p),m=menArmMesh(n,p),base=menTextureMesh(MEN_MESH_MASKS[n].arm,j,18,.9);
  assert(m&&m.triangles.every(t=>!t.folded)&&Number.isFinite(m.wristAngle)&&Math.abs(m.wristAngle)<=.073+1e-9);
  assert(Number.isFinite(m.handFlex)&&Math.abs(m.handFlex)<=.052+1e-9);
  if(m.fingers){
   assert(m.fingers.triangles.every(t=>!t.folded));
   for(let k=0;k<3;k++)assert.deepEqual(m.fingers.dest[0][2*k],m.dest[3][k]);
   assert(m.fingers.amount.every(v=>Math.abs(v)<=.035));
  }
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  for(let row=0;row<3;row++)assert.deepEqual(m.dest[row],base.dest[row]);
  assert(dist(m.dest[3][1],j[2])<1e-9);
  for(let row=3;row<5;row++)for(let k=0;k<3;k++)assert(Math.abs(dist(m.dest[row][k],j[2])-dist(base.dest[row][k],j[2]))<1e-8);
 }
 // Measured lift difference: exact bounded keys, continuous velocity.
 for(let n=0;n<2;n++)for(let side=0;side<2;side++){
  assert(Math.abs(menLiftVariation(0,n,side))<1e-9);assert(Math.abs(menLiftVariation(1,n,side))<1e-9);
  let moving=0;
  for(let k=1;k<12;k++){
   const q=k/12,h=1e-7,v=menLiftVariation(q,n,side),l=(v-menLiftVariation(q-h,n,side))/h,r=(menLiftVariation(q+h,n,side)-v)/h;
   assert(Math.abs(l-r)<1e-4);if(Math.abs(l)>.01)moving++;
  }
  assert(moving>0);
  for(let k=0;k<12;k++){
   const a=menLiftVariation(k/12,n,side),b=menLiftVariation((k+1)/12,n,side);
   for(let j=0;j<=20;j++){
    const v=menLiftVariation((k+j/20)/12,n,side);
    assert(v>=Math.min(a,b)-1e-9&&v<=Math.max(a,b)+1e-9);
    assert(Math.abs(v+menLiftVariation((k+j/20)/12,n,1-side))<1e-9);
   }
  }
 }
 // Counter-swing the visible sleeve, preserving its outer attachment
 // and the second character's hand in the pocket.
 for(let n=0;n<2;n++){
  let lo=Infinity,hi=-Infinity,riseLo=Infinity,riseHi=-Infinity;
  const band={y:n===0?64:62,end:n===0?160:139};
  for(let i=0;i<=960;i++){
   const p=menPose(MEN[n],i*1.12/960/(n?.93:1),n),m=menNearArmMesh(n,p,band);
   if(!m)continue;
   lo=Math.min(lo,m.amount);hi=Math.max(hi,m.amount);riseLo=Math.min(riseLo,m.rise);riseHi=Math.max(riseHi,m.rise);
   assert(m.amount*(p.armAngle+.12)<=0);
   assert(m.triangles.every(t=>!t.folded));
   for(let j=0;j<m.source.length;j++){
    assert.deepEqual(m.source[j][0],m.dest[j][0]);assert.deepEqual(m.source[j][2],m.dest[j][2]);
    assert(Math.abs(m.source[j][1][1]-m.dest[j][1][1])<=.65+1e-9);assert(Math.abs(m.source[j][1][0]-m.dest[j][1][0])<=3);
    if(n===1&&m.source[j][1][1]>=124)assert.deepEqual(m.source[j][1],m.dest[j][1]);
   }
   assert.deepEqual(m.source[0],m.dest[0]);assert.deepEqual(m.source.at(-1),m.dest.at(-1));
   const parts=menUpperBands(n,p).map(b=>menNearArmMesh(n,p,b));
   for(let j=1;j<parts.length;j++)if(parts[j-1]&&parts[j])assert.deepEqual(parts[j-1].dest.at(-1),parts[j].dest[0]);
  }
  assert(lo<-1&&hi>1&&riseLo<-.3&&riseHi>.3);
 }
 // The face/hair turn as a rigid plane, then the neck blends to a
 // common unchanged shoulder boundary. All geometry is periodic.
 for(let n=0;n<2;n++){
  let lo=Infinity,hi=-Infinity;
  const d=MEN[n],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  for(let i=0;i<=960;i++){
   const t=i*1.12/960/(n?.93:1),p=menPose(d,t,n),m=menHeadMesh(n,p);
   assert(m&&m.triangles.every(v=>!v.folded));
   assert(Math.abs(m.angle)<=.032&&Math.abs(m.angle-menHeadAngle(p.phase/1.12+1,n))<1e-9);
   lo=Math.min(lo,m.angle);hi=Math.max(hi,m.angle);
   for(let j=0;j<3;j++)assert.deepEqual(m.source.at(-1)[j],m.dest.at(-1)[j]);
   const a=m.source.slice(0,2).flat(),b=m.dest.slice(0,2).flat();
   for(let j=0;j<a.length;j++)for(let k=j+1;k<a.length;k++)assert(Math.abs(dist(a[j],a[k])-dist(b[j],b[k]))<1e-8);
  }
  assert(hi-lo>.038);
  for(let i=0;i<=24;i++){
   const t=i/24,h=1e-7,v=menHeadAngle(t,n);
   assert(Math.abs((v-menHeadAngle(t-h,n))/h-(menHeadAngle(t+h,n)-v)/h)<.001);
  }
 }
 // Stabilize the head through the shoulder chain rather than stretching
 // the neck alone. Preserve real head movement and all lower-body joints.
 for(let n=0;n<2;n++){
  let lo=Infinity,hi=-Infinity,straightKinks=0,curvedKinks=0;
  for(let i=0;i<=960;i++){
   const t=i*1.12/960/(n?.93:1),p=menPose(MEN[n],t,n),bands=menUpperBands(n,p),y=menUpperPoint(n,p,[80,30],bands)[1];
   lo=Math.min(lo,y);hi=Math.max(hi,y);
   assert(bands.every(b=>b.scaleY>.88&&b.scaleY<1.16));
   const nodes=[0,58,n?72:74,116,135,MEN[n].height],anchors=nodes.map(y=>menUpperPoint(n,p,[80,y],bands));
   const straight=anchors.slice(1).map((v,j)=>[(v[0]-anchors[j][0])/(nodes[j+1]-nodes[j]),(v[1]-anchors[j][1])/(nodes[j+1]-nodes[j])]);
   const kink=bs=>bs.slice(1).reduce((s,b,j)=>s+Math.hypot(b[0]-bs[j][0],b[1]-bs[j][1])**2,0);
   straightKinks+=kink(straight);curvedKinks+=kink(bands.map(b=>[b.shear,b.scaleY]));
   assert(bands.length<=11);
   for(let j=1;j<bands.length;j++){const a=bands[j-1],b=bands[j],y=b.y;assert.equal(a.end,y);assert(Math.abs(a.shear*y+a.xOffset-b.shear*y-b.xOffset)<1e-8);assert(Math.abs(a.scaleY*y+a.yOffset-b.scaleY*y-b.yOffset)<1e-8);}
   assert(Math.abs(menUpperPoint(n,p,[80,135],bands)[1]-135-p.bodyY)<1e-8);
   assert(menArmMesh(n,p)?.triangles.every(t=>!t.folded));
  }
  assert(hi-lo>5&&hi-lo<6.6,'bounded but nonzero natural head movement');
  assert(curvedKinks<straightKinks*.95,'reduce abrupt spatial changes of fabric deformation');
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
 const newImages={...candidateImages};
 for(let n=0;n<2;n++){const installed=new URL('../web/'+WALK_MEN_ASSETS[n],import.meta.url),source=new URL('../references/human-animation/walk-new-men/'+MEN[n].file,import.meta.url);assert(readFileSync(installed).equals(readFileSync(source)));newImages[WALK_MEN_ASSETS[n]]=await loadImage(fileURLToPath(installed));}
 assert(walkMenImages(newImages));assert.equal(walkMenImages({...newImages,[WALK_MEN_ASSETS[0]]:null}),null);
 const raster=new Canvas(192,272).getContext('2d');
 for(let n=0;n<2;n++)for(let f=0;f<WALK_MEN_PHASES;f++){
  raster.clearRect(0,0,192,272);assert(drawMenCandidate(raster,newImages[WALK_MEN_ASSETS[n]],n,walkMenFrameTime(f,n),96,264,MEN[n].height,-1));
  const data=raster.getImageData(0,0,192,272).data;let count=0,start=-1;const visited=new Uint8Array(192*272);
  for(let i=0;i<visited.length;i++)if(data[i*4+3]>=128){count++;if(start<0)start=i;assert(i%192>0&&i%192<191&&i>=192&&i<192*271,'walker not clipped');}
  assert(count>5000);const q=[start];visited[start]=1;
  for(let j=0;j<q.length;j++){const a=q[j],x=a%192,y=Math.floor(a/192);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=x+dx,Y=y+dy;if(X<0||X>=192||Y<0||Y>=272)continue;const b=Y*192+X;if(!visited[b]&&data[b*4+3]>=128){visited[b]=1;q.push(b)}}}
  assert(q.length/count>.995,'no detached opaque body fragments');
 }
 let allocations=0;
 const maker=(w,h)=>{assert.equal(w,192);assert.equal(h,272);allocations++;return new Canvas(w,h);};
 const cold=new Canvas(320,320).getContext('2d'),hot=new Canvas(320,320).getContext('2d');
 const samples=[0,.53,1.119,-.25,4.87],drawPair=(ctx,time)=>{
  ctx.clearRect(0,0,320,320);
  for(let n=0;n<2;n++)assert(drawWalkMan(ctx,newImages[WALK_MEN_ASSETS[n]],n,time,80+n*160,285,1,n===0?-1:1,n===0?1:.77,n===0?0:1.2,maker));
  return Buffer.from(ctx.getImageData(0,0,320,320).data);
 };
 const before=samples.map(time=>drawPair(cold,time));
 assert(allocations>0&&allocations<=samples.length*2+2);
 const already=allocations; samples.forEach(time=>drawPair(cold,time));assert.equal(allocations,already,'lazy frame reuse');
 const pause=new AbortController();let yields=0;
 await assert.rejects(prepareWalkMen(newImages,maker,pause.signal,async()=>{if(++yields===1)pause.abort();}),/cancelled/);
 assert(walkMenImages(newImages),'cancel must not invalidate correct cells');
 assert(await prepareWalkMen(newImages,maker,undefined,async()=>{}));
 const faceScratchCount=allocations-2*WALK_MEN_PHASES;
 assert(faceScratchCount>=0&&faceScratchCount<=2,'one source per phase and at most one expression surface per identity');
 samples.forEach((time,i)=>assert(before[i].equals(drawPair(hot,time)),'cold and prepared frames match '+time));
 assert(await prepareWalkMen(newImages,maker,undefined,async()=>{}));
 assert.equal(allocations,2*WALK_MEN_PHASES+faceScratchCount,'no new surfaces during warm playback or repeat preparation');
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
 const full=new Canvas(640,360).getContext('2d'),capture=()=>Buffer.from(full.getImageData(0,0,640,360).data);let newChanged=0;
 for(const t of [0,.8,1.6,2.4,3.2,4,4.8,5.6]){
  render(full,preset,text,signal,t,640,360,newImages);const frame=capture();render(full,preset,text,signal,t,640,360,newImages,{preview:true});assert(frame.equals(capture()),'new pair preview/export parity');
  render(full,preset,text,signal,t,640,360,candidateImages);const old=capture();if(!frame.equals(old))newChanged++;
  render(full,preset,text,signal,t,640,360,{...newImages,[WALK_MEN_ASSETS[1]]:null});assert(old.equals(capture()),'incomplete pair retains legacy composition');
 }
 assert(newChanged>0,'new stock walkers contribute');
 assert.throws(()=>renderWalkCandidatePreview(null,{scene:'club'},text,signal,0,640,360,images,review),TypeError);
 console.log('Walk candidate full-scene rehearsal:',changed,'changed frames,',draws,'candidate draws; normal/fallback/seek preserved');
}
