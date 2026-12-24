import {WALK_RIG_ASSETS} from '../web/walk_rig.js';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {WALK_ART_ASSETS,WALK_ART_SAFE_FRAMES,walkArtPose,walkArtImage,walkArtGait,walkArtBodyPlan,walkArtRecordedMotion,walkArtBlink,walkArtFacePlan,walkArtContactPlan,walkArtCuffPlan,walkArtSleeveBands,walkArtFootSplit,walkArtMeasuredContact,walkArtMeasuredSupport,walkArtMeasuredDoubleContact,walkArtMeasuredSoles,walkArtFootAdjustments,walkArtSwingSplit,walkArtSwingSample,walkArtBridgeAxis,walkArtTransferOffsets,walkArtSwingBridge,walkArtSwingAdjustments,walkArtSwingOffset,walkArtSwingRows,walkArtArmSample,walkArtArmVisibility,walkArtArmBridge,walkArtArmPlan,walkArtArmOffset,walkArtArmMesh,walkArtArmVertical,walkArtEyePatch,walkArtEyeMotion,walkArtEyePixels,walkArtLegRegions,walkArtBrowPatch,walkArtBrowMotion,walkArtBrowPixels,walkArtLegJoints,walkArtConstrainLeg,walkArtForearmRegions,walkArtForearmPlan,walkArtForearmOffset,walkArtSolveLeg,walkArtRigidForearm,walkArtStripRows,walkArtMouthPatch,walkArtMouthMotion,walkArtMouthPixels,walkArtHandGuide,walkArtHandMotion,walkArtHandDelta,walkArtDigitGuide,walkArtDigitDelta,walkArtDigitOffset,walkArtContactAnkles,walkArtSolveSingleLeg,walkArtUpperArmPlan,walkArtFaceTransition,walkArtHeadShape,walkArtHeadBlend,walkArtTorsoShape,walkArtLegWidthShape,walkArtForearmWidthShape,walkArtForearmWidthBlend,walkArtForearmWidthLimit,walkArtOverlapShape,walkArtOverlapBlend,walkArtConnectedArmShape,walkArtConnectedArmBlend,walkArtGarmentSideShape,walkArtGarmentSideBlend,walkArtSwingShoeShape,walkArtSwingShoeBlend,walkArtContactWidthShapes,walkArtContourBlend,walkArtContourAt,walkArtContourAffines,walkArtDigitInheritedDelta,walkArtDigitGuides,walkArtDigitBendGuide,walkArtDigitBend,walkArtExpressionPlan,walkArtHandTransition,walkArtInbetweenSource,walkArtInbetweenPlan,walkArtInbetweenRaster,walkArtGapIK,walkArtGapSole,walkArtGapSeam,walkArtGapTransition,walkArtGapParts,walkArtGapPelvis,walkArtGapAuthored,walkArtGapJoin,walkArtGapCuff,walkArtGapFootPlan,walkArtGapPalette,walkArtGapEdge,walkArtGapFeather,walkArtGapRow,walkArtGapRegisterFeet,walkArtGapContourEdge,walkArtGapSubframe,walkArtGapHybridFrame,walkArtGapWeightPath,walkArtGapAnkleJoin,walkArtGapContourOffsetPath,prepareWalkGap} from '../web/engine.js';
import {WALK_SIXTH_ASSETS,walkSixthReview} from '../web/walk_sixth.js';
import {WALK_MEN_ASSETS,MEN,walkMenImages} from '../web/walk_men.js';
const {Canvas,loadImage}=createRequire(import.meta.url)('skia-canvas');
const hashes=["3c895ad7e5a4469886bab9549d88678a70e7701558d93f0c00a70fd8316c0ffb","611695e3a48fa8b2c8874e68b6fa00ed90feaa8ae009b2af17f40cc99aecd6e2","8dbf0a612ef87c10c466593626e36bdbf08751b922b081dc2ae790ddfc5b3ca1","d6e5eb2f0a07152ab7a18ea1a49791ba00eec720629ef234a7c2886bfd1cef71","f9db1b283afa8ddd70e17e51f6af4e1d193dd1b4955d06812872ab00f5efeffa","d2a87956c343269beee2aaf185127e1c14aeb1a0fb96f1b429b73173c26ffe94"];
// The real monochrome WebP can contain slight RGB deviations. Test against
// decoded source channel bounds and pairwise differences, not assumed gray.
function assertWalkPatchPalette(patch,moved,mono){
 const src=patch.pixels,lo=[255,255,255],hi=[0,0,0],pairs=[[0,1],[0,2],[1,2]],min=[255,255,255],max=[-255,-255,-255];
 for(let i=0;i<src.length;i+=4){
  for(let c=0;c<3;c++){lo[c]=Math.min(lo[c],src[i+c]);hi[c]=Math.max(hi[c],src[i+c]);}
  pairs.forEach(([a,b],p)=>{const d=src[i+a]-src[i+b];min[p]=Math.min(min[p],d);max[p]=Math.max(max[p],d);});
 }
 for(let i=0;i<moved.length;i+=4){
  for(let c=0;c<3;c++)assert(moved[i+c]>=lo[c]&&moved[i+c]<=hi[c]);
  if(mono)pairs.forEach(([a,b],p)=>{const d=moved[i+a]-moved[i+b];assert(d>=min[p]-1&&d<=max[p]+1);});
  assert.equal(moved[i+3],255);
 }
}
function verifyGapArtwork(){
 {
 // A real raster ankle can have a 1–4 pixel transparent break
 // between the garment-connected shin and otherwise intact shoe.
 const ankle=new Uint8ClampedArray(160*86*4);
 const paint=(x0,x1,y0,y1,color)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<x1;x++)ankle.set([...color,255],((y-174)*160+x)*4);};
 paint(50,66,174,231,[75,90,110]);paint(48,69,234,251,[30,45,60]);
 paint(100,116,174,232,[75,90,110]);paint(98,120,235,251,[30,45,60]);
 const attached=walkArtGapAnkleJoin(ankle);assert(attached);
 for(let y=232;y<=233;y++)for(let x=50;x<66;x++)assert.equal(attached[((y-174)*160+x)*4+3],255);
 for(let y=233;y<=234;y++)for(let x=100;x<116;x++)assert.equal(attached[((y-174)*160+x)*4+3],255);
 for(let y=174;y<260;y++)for(let x=70;x<98;x++)assert.equal(attached[((y-174)*160+x)*4+3],0);
 assert.deepEqual(attached.slice((235-174)*640),ankle.slice((235-174)*640));
 assert.equal(walkArtGapAnkleJoin(attached),null);
 const far=ankle.slice();far.fill(0,(229-174)*640,(234-174)*640);assert.equal(walkArtGapAnkleJoin(far),null);
 const offsetRows=Array.from({length:16},()=>[-2,-1,0,1,2]);offsetRows[7]=[-3,-2];offsetRows[8]=[-2,0];
 const offsets=walkArtGapContourOffsetPath(offsetRows);assert(offsets);assert.equal(offsets[7],-2);assert.equal(offsets[8],-2);
 offsets.forEach((v,i)=>{assert(offsetRows[i].includes(v));if(i)assert(Math.abs(v-offsets[i-1])<=2);});
 assert.deepEqual(walkArtGapContourOffsetPath(Array.from({length:16},()=>[-2,0,2])),Array(16).fill(0));
 const broken=offsetRows.map(r=>r.slice());broken[8]=[2];assert.equal(walkArtGapContourOffsetPath(broken),null);
 }
 // Reconstruct a short missing thigh-to-garment connection from the
 // approved reference and an intact lower anchor; retain the leg gap.
 const attachment=(shift=0,missing=0,split=false)=>{
  const p=new Uint8ClampedArray(160*86*4);
  for(let y=missing;y<79;y++)for(let x=42+shift;x<100+shift;x++){
   if(split&&x>=64+shift&&x<76+shift)continue;
   p.set([70,100,130,255],(y*160+x)*4);
  }
  return p;
 };
 const attachmentRef=attachment(),attachmentLegs=attachment(8,15,true);
 const connected=walkArtGapJoin(attachmentRef,attachmentLegs);assert(connected);
 assert.deepEqual(connected.slice(0,10*640),attachmentRef.slice(0,10*640));
 assert.deepEqual(connected.slice(23*640),attachmentLegs.slice(23*640));
 for(let y=0;y<23;y++)assert(connected.subarray(y*640,(y+1)*640).some((v,i)=>i%4===3&&v>=128));
 assert.equal(connected[(22*160+78)*4+3],0);
 assert.equal(walkArtGapJoin(attachmentRef,attachment(40,15,true)),null);
 assert.equal(walkArtGapJoin(attachmentRef,attachment(8,24,true)),null);
 assert.equal(walkArtGapJoin(new Uint8ClampedArray(160*86*4),attachmentLegs),null);
 const badAnchor=attachmentLegs.slice();badAnchor.fill(0,24*640,25*640);
 assert.equal(walkArtGapJoin(attachmentRef,badAnchor),null);
 // One occluded sample must not turn the original coloured lead gray or
 // discard both independent legs. Use only observed outfit colors.
 for(const half of [0,1])for(const side of [0,1]){
  const source=walkArtGapAuthored(0,half),rgba=new Uint8ClampedArray(160*260*4);
  const cut=Math.round((source.legs[0].joints[0][0]+source.legs[1].joints[0][0])/2);
  for(let y=130;y<260;y++)for(let x=side?cut:0;x<(side?160:cut);x++)
   rgba.set(y<225?[36,69,115,255]:[160,190,220,255],(y*160+x)*4);
  const recovered=walkArtGapAuthored(0,half,rgba);assert(recovered);
  for(const leg of recovered.legs){
   assert.deepEqual(leg.guide[0][0].base,[36,69,115]);
   assert.deepEqual(leg.colors[1],[160,190,220]);
  }
 }
 // No constant weight fits all sixteen poses, but a continuous path does.
 const adaptiveRows=[[2],[2,3],[3],[3,4],[4],[4,5],[5],[5,6],[5],[4,5],[4],[3,4],[3],[2,3],[2],[2]];
 const adaptivePath=walkArtGapWeightPath(adaptiveRows);
 assert(adaptivePath);assert.equal(adaptivePath.length,16);
 assert.equal(adaptivePath[7],adaptivePath[8]);
 adaptivePath.forEach((w,i)=>{assert(adaptiveRows[i].includes(w));if(i)assert(Math.abs(w-adaptivePath[i-1])<=1);});
 assert.deepEqual(walkArtGapWeightPath(Array.from({length:16},()=>[2,4,6])),Array(16).fill(4));
 const badCentre=adaptiveRows.map(r=>r.slice());badCentre[8]=[6];badCentre[7]=[5];assert.equal(walkArtGapWeightPath(badCentre),null);
 const badJump=adaptiveRows.map(r=>r.slice());badJump[1]=[7];assert.equal(walkArtGapWeightPath(badJump),null);
 assert.equal(walkArtGapWeightPath(adaptiveRows.slice(1)),null);
 assert.equal(walkArtGapWeightPath(adaptiveRows.map((r,i)=>i===4?[]:r)),null);
 // Correct two separated lower legs to different contact coordinates,
 // retaining the original upper body and unshifted rigid sole widths.
 const independent=new Uint8ClampedArray(160*86*4);
 for(let y=174;y<=251;y++)for(let x=0;x<160;x++){
  if((x>=36&&x<56&&y<=241)||(x>=97&&x<121))independent.set([50,70,90,255],((y-174)*160+x)*4);
 }
 const registeredFeet=walkArtGapRegisterFeet(independent,[[49,245.5],[106,252.5]]);
 assert(registeredFeet);
 assert.deepEqual(registeredFeet.pixels.slice(0,24*640),independent.slice(0,24*640));
 assert.deepEqual(registeredFeet.corrections,[[3,4],[-3,1]]);
 const solid=(x,y)=>registeredFeet.pixels[((y-174)*160+x)*4+3]>=128;
 assert(solid(49,245)&&solid(106,252));assert(!solid(49,246)&&!solid(106,253));
 assert.equal(walkArtGapRegisterFeet(independent,[[80,245],[82,252]]),null);
 assert.equal(walkArtGapRegisterFeet(independent,[[24,215],[105,252]]),null);
 // An independent correction may satisfy the contact boxes but harm
 // an already compatible entry silhouette. Do not reject the sequence
 // before considering the original equally contact-valid blended shape.
 const near=walkArtGapContourEdge(independent,independent,[[49,245.5],[106,252.5]],.5,.999);
 assert(near);assert.deepEqual(near,independent);
 // The correction reaches its full value before the highest shoe and
 // stays rigid through both soles; the join itself never moves.
 for(const lift of [0,4,10,20,25])for(const dx of [-3,-1.5,0,1.5,3]){
  const soles=[[48,252-lift],[100,252]],p=walkArtGapSubframe(soles,100+dx);
  assert(p);assert.equal(p.dx,dx);
  assert(p.pivot<=Math.min(...soles.map(v=>v[1]))-20);
  assert(Math.abs(p.shear*(p.pivot-174)-dx)<1e-10);
  assert(Math.abs(p.shear*(174-174))<1e-10);
 }
 assert.equal(walkArtGapSubframe([[48,240],[100,252]],NaN),null);
 assert.equal(walkArtGapSubframe([[48,240],[100,252]],200).dx,3);
 const hybridProfile=offset=>{
  const p=new Uint8ClampedArray(160*86*4);
  for(let y=174;y<=251;y++)for(const x0 of [48+offset,103+offset])for(let x=x0;x<x0+14;x++)
   p.set([45,75,105,255],((y-174)*160+x)*4);
  return p;
 };
 const hybridRef=hybridProfile(0),hybridA=hybridProfile(-23),hybridB=hybridProfile(23),hybridSoles=[[55,251.5],[110,251.5]];
 assert.equal(walkArtGapEdge(hybridRef,hybridA,hybridSoles,1),null);
 assert.equal(walkArtGapEdge(hybridRef,hybridB,hybridSoles,1),null);
 const hybrid=walkArtGapHybridFrame(hybridRef,hybridA,hybridB,hybridSoles,.5,1,.95);
 assert(hybrid);assert.deepEqual(hybrid,hybridRef);
 assert.equal(walkArtGapHybridFrame(hybridRef,hybridA,hybridB,[[5,252],[150,252]],.5),null);
 assert.equal(walkArtGapHybridFrame(hybridRef,hybridA,hybridB,hybridSoles,NaN),null);


 // Two diagonal limbs without a shared vertical transparent corridor.
 const diagonal=new Uint8ClampedArray(160*86*4);
 for(let y=174;y<=251;y++)for(let side=0;side<2;side++){
  if(side===0&&y>247)continue;
  const x0=32+side*29+Math.floor((y-198)*.9);
  for(let x=x0;x<x0+14;x++)diagonal.set(side?[130,140,150,255]:[40,60,90,255],((y-174)*160+x)*4);
 }
 const slanted=walkArtGapRegisterFeet(diagonal,[[84,249.5],[112,252.5]]);
 assert(slanted&&slanted.curved);
 assert.deepEqual(slanted.pixels.slice(0,24*640),diagonal.slice(0,24*640));
 assert.equal(slanted.pixels[((249-174)*160+84)*4],40);
 assert.equal(slanted.pixels[((252-174)*160+112)*4],130);
 assert(slanted.pixels[((249-174)*160+84)*4+3]>=128);
 assert(slanted.pixels[((252-174)*160+112)*4+3]>=128);
 assert.equal(walkArtGapRegisterFeet(diagonal,[[95,249],[97,252]]),null);
 const merged=new Uint8ClampedArray(diagonal);
 for(let y=198;y<=246;y++){const x0=32+Math.floor((y-198)*.9);for(let x=x0+13;x<x0+30;x++)merged.set([70,70,70,255],((y-174)*160+x)*4);}
 assert.equal(walkArtGapRegisterFeet(merged,[[84,249.5],[112,252.5]]),null);


 // A separate thigh gap must move continuously, not jump or fill with
 // the other leg's fabric when the waist is registered.
 const row=spans=>{const p=new Uint8ClampedArray(640);for(const [l,r,color] of spans)for(let x=l;x<r;x++)p.set([...color,255],x*4);return p;};
 const leftRow=row([[40,60,[40,50,80]],[72,92,[120,130,140]]]);
 const rightRow=row([[44,64,[40,50,80]],[76,96,[120,130,140]]]);
 const middleRow=walkArtGapRow(leftRow,rightRow,.5);assert(middleRow);
 assert.deepEqual(middleRow.slice(48*4,49*4),leftRow.slice(48*4,49*4));
 assert.equal(middleRow[68*4+3],0);assert.equal(middleRow[80*4+3],255);
 assert.deepEqual(walkArtGapRow(leftRow,rightRow,0),leftRow);
 assert.deepEqual(walkArtGapRow(leftRow,rightRow,1),rightRow);
 const combined=row([[40,92,[40,50,80]]]),opened=walkArtGapRow(combined,rightRow,.5);assert(opened);
 assert.equal(opened[67*4+3],0);
 assert.equal(walkArtGapRow(leftRow,new Uint8ClampedArray(640),.5),null);
 const raster=r=>{const p=new Uint8ClampedArray(160*86*4);for(let y=0;y<86;y++)p.set(r,y*640);return p;};
 const seam=walkArtGapSeam(raster(leftRow),raster(rightRow));assert(seam);
 assert.deepEqual(seam.slice(0,640),leftRow);
 for(let y=0;y<10;y++)assert.equal(seam[(y*160+68)*4+3],0);
 assert.deepEqual(seam.slice(6400),raster(rightRow).slice(6400));

 // Original colours remain attached to the independent geometry.
 for(const kind of [0,2,4,5])for(let half=0;half<2;half++){
  const source=walkArtGapAuthored(kind,half),rgba=new Uint8ClampedArray(160*260*4);
  for(let y=135;y<260;y++)for(let x=0;x<160;x++){
   const i=(y*160+x)*4;rgba.set(y<222?[30,60,110,255]:[150,180,210,255],i);
  }
  const colored=walkArtGapAuthored(kind,half,rgba);assert(colored);
  for(const leg of colored.legs){
   assert.deepEqual(leg.guide[0][0].base,[30,60,110]);
   assert.deepEqual(leg.colors[1],[150,180,210]);
  }
  assert.deepEqual(colored.legs.map(l=>l.joints),source.legs.map(l=>l.joints));
 }
 assert.equal(walkArtGapAuthored(0,0,new Uint8ClampedArray(160*260*4)),null);
 const endpoint=new Uint8ClampedArray(160*86*4);
 for(let y=0;y<79;y++)for(let x=45;x<95;x++){const i=(y*160+x)*4;endpoint.set([42,72,102,255],i);}
 const shifted=new Uint8ClampedArray(endpoint);
 for(let i=0;i<shifted.length;i+=4)if(shifted[i+3])shifted[i]=100;
 const e=walkArtGapEdge(shifted,endpoint,[[55,252],[85,252]],.25);assert(e);
 assert(e.weight>=.25&&e.weight<1);assert.deepEqual(e.pixels.slice(0,640),shifted.slice(0,640));
 assert.equal(walkArtGapEdge(shifted,new Uint8ClampedArray(endpoint.length),[[55,252],[85,252]],.25),null);
 // A contact-safe first blend is not necessarily a valid edge. Find
 // a nearer silhouette without relaxing either acceptance threshold.
 const profile=(shift)=>{const p=new Uint8ClampedArray(160*86*4);
  for(let y=0;y<79;y++)for(let x=40+shift;x<100+shift;x++)p.set([70,90,110,255],(y*160+x)*4);
  return p;
 };
 const ref=profile(0),auth=profile(16),contacts=[[65,252],[95,252]];
 const initial=walkArtGapEdge(ref,auth,contacts,.75);assert(initial);
 const chosen=walkArtGapEdge(ref,auth,contacts,.75,.8);assert(chosen);
 assert(chosen.weight<initial.weight);
 const overlap=(a,b)=>{let common=0,total=0;for(let i=3;i<a.length;i+=4){const x=a[i]>=128,y=b[i]>=128;if(x||y)total++;if(x&&y)common++;}return common/total;};
 assert(overlap(ref,chosen.pixels)>=.8);assert(overlap(ref,initial.pixels)<.8);
 assert.equal(walkArtGapEdge(ref,auth,contacts,.75,1.01),null);
 const contour=walkArtGapContourEdge(ref,auth,contacts,.75,.8);assert(contour);
 assert(overlap(ref,contour)>=.8);
 assert.equal(walkArtGapContourEdge(ref,auth,[[5,252],[150,252]],.75,.8),null);
 const mid=walkArtGapContourEdge(ref,auth,contacts,.5),back=walkArtGapContourEdge(auth,ref,contacts,.5,0,true);
 assert(mid&&back);assert.deepEqual(mid.slice(24*640),back.slice(24*640));

 const feather=walkArtGapFeather(endpoint);assert(feather);
 assert(feather[45*4+3]>0&&feather[45*4+3]<feather[3*640+45*4+3]);
 assert.deepEqual(feather.slice(4*640),endpoint.slice(4*640));

 for(const kind of [0,2,4,5])for(let half=0;half<2;half++){
  const s=walkArtGapAuthored(kind,half);assert(s);assert.equal(s.legs.length,2);
  for(let side=0;side<2;side++){
   const l=s.legs[side],sole=walkArtGapSole(l.points,0);
   assert(Math.abs(sole.x+l.joints[2][0]-s.soles[side])<1e-6);
   assert(Math.abs(sole.y+l.joints[2][1]-s.ground)<1e-6);
   assert.equal(l.guide.length,2);assert(l.shoe.length>=8);
  }
 }
 const hips=[[30,100],[48,100]],ankles=[[33,180],[50,180]],lengths=[81,81];
 assert.deepEqual(walkArtGapPelvis(hips,ankles,lengths),{x:0,y:0});
 const fit=walkArtGapPelvis(hips,[[43,180],[62,180]],[80.9,80.9]);assert(fit);
 assert(fit.x>0||fit.y>0);assert(fit.y<=7&&Math.abs(fit.x)<=4);
 assert.equal(walkArtGapPelvis(hips,[[200,200],[220,200]],lengths),null);

 for(const kind of [0,2,4,5])for(let side=0;side<2;side++){
  const j=[[45,150],[49,195],[55,230]],parts=walkArtGapParts(kind,side,j,0,80);assert(parts);
  assert.equal(parts.legMask[2][1]-parts.shoeMask[0][1],2);
  assert.equal(parts.shoeMask[2][1],260);
  assert.equal(parts.shoeY,kind===2?223:232);
 }
 assert.equal(walkArtGapParts(1,0,[[45,150],[49,195],[55,230]],0,80),null);

 const sample=(spans)=>{const x=new Uint8ClampedArray(160*86*4);for(let y=0;y<86;y++)for(const [l,r] of spans)for(let i=l;i<r;i++){const p=(y*160+i)*4;x[p]=80;x[p+1]=90;x[p+2]=100;x[p+3]=255;}return x;};
 const left=sample([[40,80]]),right=sample([[44,60],[68,84]]);
 assert.deepEqual(walkArtGapTransition(left,right,0),left);
 assert.deepEqual(walkArtGapTransition(left,right,1),right);
 const joined=walkArtGapTransition(left,right,.5);assert(joined);
 assert.equal(joined[40*4+3],0);assert(joined[45*4+3]>0);assert.equal(joined[63*4+3],0);
 assert.equal(walkArtGapTransition(left,right,NaN),null);

 const source=[[40,150],[32,194],[40,232]],length=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
 for(const x of [21,40,59])for(const y of [213,222,231]){
  const p=walkArtGapIK(source,[40,150],[x,y]);assert(p);
  for(let k=1;k<3;k++)assert(Math.abs(length(source[k-1],source[k])-length(p[k-1],p[k]))<1e-8);
  const a=p[1].map((v,k)=>v-p[0][k]),b=p[2].map((v,k)=>v-p[0][k]);
  assert(b[0]*a[1]-b[1]*a[0]>=-1e-8);
 }
 assert.equal(walkArtGapIK(source,[40,150],[140,252]),null);
 const shoe=Array.from({length:24},(_,i)=>[i-12,8+(i%3)]),flat=walkArtGapSole(shoe,0),rolled=walkArtGapSole(shoe,.4);
 assert(flat&&rolled&&rolled.y!==flat.y);
 const make=(shift)=>{const p=new Uint8ClampedArray((260-174)*160*4);
  for(let y=0;y<86;y++)for(let x=40+shift;x<95+shift;x++){const i=(y*160+x)*4;p[i]=100;p[i+1]=100;p[i+2]=100;p[i+3]=255;}
  return p;};
 const a=make(0),b=make(5),out=walkArtGapSeam(a,b);assert(out);
 assert.deepEqual(out.slice(0,640),a.slice(0,640));assert.deepEqual(out.slice(6400),b.slice(6400));
 assert.equal(walkArtGapSeam(a,make(30)),null);
 // A waist displaced beyond the old direct seam limit is registered as
 // one silhouette; the planted lower leg remains byte-for-byte unchanged.
 const far=make(25),registered=walkArtGapJoin(a,far);assert(registered);
 assert.deepEqual(registered.slice(0,640),a.slice(0,640));
 assert.deepEqual(registered.slice(24*640),far.slice(24*640));
 assert.equal(walkArtGapJoin(a,make(40)),null);
 for(const kind of [0,2,4,5])for(let half=0;half<2;half++){
  const source=walkArtGapAuthored(kind,half),gait=walkArtGait(kind),entry=gait.halves[half].entries.at(-2),base=half?66/131:0,span=half?65/131:66/131;
  let last=null;
  for(let i=0;i<=16;i++){
   const u=i/16,time=(base+(entry.at+(1-entry.at)*Math.min(u,1-1e-7))*span)*1.12;
   const feet=walkArtGapFootPlan(source,kind,half,time,u);assert(feet);
   assert.equal(feet.soles[1][1],252);assert(feet.soles[0][1]<=252);
   if(last)assert(feet.soles[0][1]>=last.soles[0][1]-1e-7);
   if(i===16){assert(Math.abs(feet.soles[0][0]-feet.soles[1][0]-(source.soles[0]-source.soles[1]))<1e-7);assert.equal(feet.soles[0][1],252);assert(feet.angles.every(v=>Math.abs(v)<1e-8));}
   for(let side=0;side<2;side++){
    const leg=source.legs[side],cuff=walkArtGapCuff(leg,leg.joints,feet.angles[side]);
    assert(cuff&&cuff.outline.length===4&&cuff.outline.flat().every(Number.isFinite));
   }
   last=feet;
  }
 }
}
function verifyIntermediateDrawings(){
 const make=(two,shift=0)=>{const p=new Uint8ClampedArray(160*260*4);
  for(let y=176;y<218;y++)for(let x=50+shift;x<90+shift;x++){
   if(two&&x>=67+shift&&x<73+shift)continue;
   const k=(y*160+x)*4;p[k]=x<70+shift?70:150;p[k+1]=p[k];p[k+2]=p[k];p[k+3]=255;
  }return p;};
 const a=walkArtInbetweenSource(make(false),70,null),b=walkArtInbetweenSource(make(true,2),72,null);
 const plan=walkArtInbetweenPlan(a,b);assert(plan);assert.equal(plan.top,176);assert.equal(plan.bottom,218);
 const mid=walkArtInbetweenRaster(plan,.5,true),other=walkArtInbetweenRaster(plan,.5,false);
 const y=195-plan.top,alpha=(p,x)=>p[(y*160+x)*4+3];
 assert.equal(alpha(mid,69),0);assert.equal(alpha(mid,60),255);assert.equal(alpha(mid,80),255);
 for(let x=3;x<157;x++)assert.equal(alpha(mid,x),alpha(other,x+2));
 for(let x=0;x<160;x++){assert.equal(mid[x*4+3],a.pixels[x*4+3]);assert.equal(other[x*4+3],b.pixels[x*4+3]);}
 const reverse=walkArtInbetweenPlan(b,a);assert(reverse);const m=walkArtInbetweenRaster(reverse,.5,false);
 for(let x=0;x<160;x++)assert.equal(alpha(m,x),alpha(mid,x));
 assert.equal(walkArtInbetweenPlan(a,a),null);
 assert.equal(walkArtInbetweenSource(make(false),70,{y:185}),null);
 const broken=make(true);for(let y=176;y<218;y++)for(let x=100;x<110;x++)broken[(y*160+x)*4+3]=255;
 assert.equal(walkArtInbetweenPlan(a,walkArtInbetweenSource(broken,70,null)),null);
}
function verifyConnectedContours(){
 const release=walkArtTransferOffsets([-4,-4],.5,4,4,true,1);
 const landing=walkArtTransferOffsets([4,4],.5,4,4,false,1);
 assert(release&&landing);assert(release[0][1]<=0&&landing[1][1]<=0);
 assert.equal(release[0][0]-release[1][0],-4);
 assert.equal(walkArtTransferOffsets([-4,-4],.5,4,4,true,0),null);
 assert.equal(walkArtTransferOffsets([30,4],.5,4,4,true,1),null);

 const shoe=(cx,w)=>{
  const rgba=new Uint8ClampedArray(160*260*4);
  for(let y=225;y<=237;y++)for(let x=cx-w/2;x<cx+w/2;x++)rgba[(y*160+x)*4+3]=255;
  return walkArtSwingShoeShape(rgba,{swing:0,width:20,x:80,joints:{ankle:[40,225],bottom:237}});
 };
 const shoeA=shoe(40,14),shoeB=shoe(44,18);
 const shoeL=walkArtSwingShoeBlend(shoeA,shoeB,.5,true,8),shoeR=walkArtSwingShoeBlend(shoeA,shoeB,.5,false,8);
 assert(shoeL&&shoeR);
 assert.equal(shoeL[2].center+shoeL[2].centerShift,shoeR[2].center+shoeR[2].centerShift);
 assert.equal(shoeL[2].left+shoeL[2].dl,shoeR[2].left+shoeR[2].dl);
 assert.equal(shoeL[0].centerShift,0);assert.equal(shoeL.at(-1).dl,0);
 assert.equal(walkArtSwingShoeBlend(shoeA,shoeB,.5,true,0),null);
 const sides=(l,r,split)=>{
  const rgba=new Uint8ClampedArray(160*260*4);
  for(let y=68;y<=175;y++){for(let x=80-l;x<=80+r;x++)rgba[(y*160+x)*4+3]=255;if(split)for(let x=80+r+3;x<=80+r+8;x++)rgba[(y*160+x)*4+3]=255;}
  return walkArtGarmentSideShape(rgba,80);
 };
 const sa=sides(20,22,false),sb=sides(24,25,true);
 const sl=walkArtGarmentSideBlend(sa,sb,.5,true,68,120),sr=walkArtGarmentSideBlend(sa,sb,.5,false,68,120);
 assert(sl&&sr);assert(sl.every(v=>v.dr===0)&&sr.every(v=>v.dr===0));
 assert.equal(sl[0].dl,0);assert.equal(sl.at(-1).dl,0);
 assert.equal(sl[3].left+sl[3].dl,sr[3].left+sr[3].dl);

 const shape=(l,r,gap=false)=>{
  const rgba=new Uint8ClampedArray(160*260*4);
  for(let y=124;y<=168;y++)for(let x=80-l;x<=80+r;x++)if(!gap||x!==65)rgba[(y*160+x)*4+3]=255;
  return walkArtConnectedArmShape(rgba,80,[[50,140],null],null,null);
 };
 const mask=new Uint8ClampedArray(160*260*4);
 for(let y=124;y<=168;y++)for(let x=60;x<=102;x++)mask[(y*160+x)*4+3]=255;
 const partial=walkArtConnectedArmShape(mask,80,[[50,140],null],{layers:[{y:150,end:170}]},null);
 assert(partial&&partial.rows.slice(0,24).every(Boolean)&&partial.rows.slice(24).every(v=>v===null));
 const A=shape(20,22),B=shape(24,20),L=walkArtConnectedArmBlend(A,B,.5,true),R=walkArtConnectedArmBlend(A,B,.5,false);
 assert(L&&R);
 assert.equal(L[3].left+L[3].dl,R[3].left+R[3].dl);
 assert.equal(L[3].right+L[3].dr,R[3].right+R[3].dr);
 for(const rows of [L,R])for(const edge of [rows[0],rows.at(-1)]){assert.equal(edge.dl,0);assert.equal(edge.dr,0);}
 assert.equal(walkArtConnectedArmBlend(A,shape(24,20,true),.5,true),null);
 const legs=width=>{
  const rgba=new Uint8ClampedArray(160*260*4);
  for(let y=180;y<=252;y++)for(let x=0;x<160;x++)if(Math.abs(x-45)<width/2||Math.abs(x-110)<width/2)rgba[(y*160+x)*4+3]=255;
  return walkArtContactWidthShapes(rgba,{ground:252,soles:[45,110]},{y:180,x:80,width:30,pivots:[244,244]});
 };
 const X=legs(14),Y=legs(16);
 assert(X.every(Boolean)&&Y.every(Boolean));
 for(let i=0;i<2;i++){
  const p=walkArtContourBlend(X[i],Y[i],.5,true,true);assert(p&&p[0].fixed&&p.at(-1).fixed);
  for(let k=1;k<p.length;k++)assert(walkArtContourAffines(p,p[k-1].y,p[k].y,0,80).every(v=>1+v.sx>0));
 }
}
function verifyOverlapContours(){
 const shape=(cx,w,gap=false,split=null)=>{
  const rgba=new Uint8ClampedArray(160*260*4);
  for(let y=176;y<=220;y++)for(let x=cx-w/2;x<cx+w/2;x++)if(!gap||x<cx-2||x>cx+2)rgba[(y*160+x)*4+3]=255;
  return walkArtOverlapShape(rgba,80,split);
 };
 const A=shape(75,22),B=shape(79,26),L=walkArtOverlapBlend(A,B,.5,true),R=walkArtOverlapBlend(A,B,.5,false);
 assert(L&&R);assert.equal(L[0].centerShift,0);assert.equal(L.at(-1).centerShift,0);
 assert.equal(L[3].centerShift,2);assert.equal(R[3].centerShift,-2);
 assert.equal(L[3].left+L[3].dl,R[3].left+R[3].dl);
 assert.equal(walkArtOverlapBlend(A,shape(79,26,true),.5,true),null);
 assert.equal(walkArtOverlapBlend(A,shape(79,26,false,{y:186}),.5,true),null);
 for(let i=1;i<L.length;i++)assert(walkArtContourAffines(L,L[i-1].y,L[i].y,0,160).every(v=>1+v.sx>0));
 assert.deepEqual(walkArtContourAffines(L,221,245,0,160),[]);
}
function verifyForearmContours(){
 const shape=width=>{
  const y=120,end=173,rgba=new Uint8ClampedArray(160*260*4),mask=new Uint8Array(160*(end-y));
  for(let row=y;row<=148;row++)for(let x=40-width/2;x<40+width/2;x++){mask[(row-y)*160+x]=1;rgba[(row*160+x)*4+3]=255;}
  return walkArtForearmWidthShape(rgba,{side:0,y,end,root:[39.5,y],wrist:[39.5,148],gap:8,mask});
 };
 const a=shape(10),b=shape(12);assert(a&&b);
 const l=walkArtForearmWidthBlend(a,b,.5,true),r=walkArtForearmWidthBlend(a,b,.5,false);assert(l&&r);
 for(let i=1;i<l.length-1;i++)assert(Math.abs(l[i].left+l[i].dl-r[i].left-r[i].dl)<1e-9);
 for(const p of [l,r]){const limited=walkArtForearmWidthLimit(p,.1);assert(limited);assert(limited.every(v=>Math.abs(v.dl)<=.1000001&&Math.abs(v.dr)<=.1000001));assert.equal(limited[0].dl,0);assert.equal(limited.at(-1).dl,0);}
 assert.equal(walkArtForearmWidthBlend(a,{...b,swing:1},.5,true),null);
 assert.equal(walkArtForearmWidthLimit(l,0),null);
}
export async function loadWalkArt(base,preset){
 verifyForearmContours();
 verifyOverlapContours();
 verifyConnectedContours();
 verifyIntermediateDrawings();
 verifyGapArtwork();
 {
  const make=(w,leg=false)=>{const rgba=new Uint8ClampedArray(160*260*4);for(let y=leg?174:68;y<(leg?240:121);y++)for(let x=(leg?50:80)-w;x<=(leg?50:80)+w;x++)rgba[(y*160+x)*4+3]=255;return rgba;};
  const a=walkArtTorsoShape(make(16),80),b=walkArtTorsoShape(make(19),80);
  assert(a&&b);
  const L=walkArtContourBlend(a,b,.5,true),R=walkArtContourBlend(a,b,.5,false);assert(L&&R);
  for(let i=1;i<L.length-1;i++){
   assert(Math.abs(L[i].left+L[i].dl-R[i].left-R[i].dl)<1e-9);
   assert(Math.abs(L[i].right+L[i].dr-R[i].right-R[i].dr)<1e-9);
  }
  assert.equal(L[0].dl,0);assert.equal(L.at(-1).dr,0);
  assert.equal(walkArtContourBlend(a,walkArtTorsoShape(make(30),80),.5,true),null);
  const split={width:14,x:85,swing:0,joints:{root:[50,174],knee:[50,202],ankle:[50,230]}};
  const c=walkArtLegWidthShape(make(8,true),split),d=walkArtLegWidthShape(make(10,true),split);assert(c&&d);
  const p=walkArtContourBlend(c,d,.5,true,true),q=walkArtContourBlend(c,d,.5,false,true);assert(p&&q);
  for(const v of p.filter(v=>v.fixed)){const at=walkArtContourAt(p,v.y);assert(Math.abs(at.dl)+Math.abs(at.dr)<1e-9);}
  for(let i=1;i<p.length;i++){
   const y0=p[i-1].y,y1=p[i].y,mesh=walkArtContourAffines(p,y0,y1,0,85);
   for(const m of mesh)assert(1+m.sx>.7&&1+m.sx<1.3);
   if(mesh.length===2)for(let s=0;s<=1;s+=.25){const x=85*s,y=y0+(y1-y0)*s;assert(Math.abs((mesh[0].sx-mesh[1].sx)*x+(mesh[0].sy-mesh[1].sy)*y+mesh[0].dx-mesh[1].dx)<1e-8);}
  }
  assert.deepEqual(walkArtContourAffines(p,230,250,0,85),[]);
  assert.equal(walkArtContourBlend(c,{...d,swing:1},.5,true,true),null);
 }

 {
  const make=(l,r,top)=>{const data=new Uint8ClampedArray(160*260*4);for(let y=top;y<54;y++)for(let x=l;x<=r;x++)data[(y*160+x)*4+3]=255;return data;};
  const eye={x:60,y:36},a=walkArtHeadShape(make(48,90,12),eye),b=walkArtHeadShape(make(46,93,10),eye);
  assert(a&&b);assert(!walkArtHeadShape(new Uint8ClampedArray(160*260*4),eye));
  assert.deepEqual(walkArtHeadBlend(a,b,0,true),{left:1,right:1,up:1});
  assert.deepEqual(walkArtHeadBlend(a,b,1,false),{left:1,right:1,up:1});
  for(let i=0;i<=200;i++){
   const u=i/200,l=walkArtHeadBlend(a,b,u,true),r=walkArtHeadBlend(a,b,u,false);assert(l&&r);
   assert(Math.abs(l.left*a.rows[0].left-r.left*b.rows[0].left)<1e-9);
   assert(Math.abs(l.right*a.rows[0].right-r.right*b.rows[0].right)<1e-9);
   assert(Math.abs(l.up*a.top-r.up*b.top)<1e-9);
   assert(Object.values(l).every(v=>v>=.8&&v<=1.25)&&Object.values(r).every(v=>v>=.8&&v<=1.25));
  }
  assert.equal(walkArtHeadBlend(a,{...b,top:40},.5,true),null);
 }
 for(const knee of [null,[-2,1],[2,-1]])for(const ankle of [[-4,-3],[4,3],[0,0]]){
  const plan={y:160,kneeY:194,knee,ankleY:230,ankle},rows=walkArtSwingRows(plan,160,260);
  assert.deepEqual(walkArtSwingOffset(plan,160),[0,0]);assert.deepEqual(walkArtSwingOffset(plan,230),ankle);
  if(knee)assert.deepEqual(walkArtSwingOffset(plan,194),knee);
  assert.deepEqual(walkArtSwingOffset(plan,260),ankle);
  assert(rows.every((r,i)=>!i||r>rows[i-1]));
  for(let i=1;i<rows.length;i++){
   const l=walkArtSwingOffset(plan,rows[i-1]),r=walkArtSwingOffset(plan,rows[i]),dy=(r[1]-l[1])/(rows[i]-rows[i-1]);
   assert(Math.abs(dy)<.25);
  }
  if(ankle.some(Boolean)||knee?.some(Boolean))assert(rows.length>(knee?4:3));
 }
 const short={y:195,knee:null,ankleY:205,ankle:[2,-2]};
 assert.deepEqual(walkArtSwingRows(short,195,260),[195,205,260]);
 assert.deepEqual(walkArtSwingOffset(short,200),[1,-1]);
 assert.equal(preset?.id,'03-walk');assert.deepEqual(preset.assets,[...WALK_ART_ASSETS,...WALK_SIXTH_ASSETS,...WALK_MEN_ASSETS,...WALK_RIG_ASSETS,'walk-motion-poster.webp']);
 // Single-support registration: synthetic known offsets and rejection.
 for(let k=0;k<WALK_ART_ASSETS.length;k++)for(let i=0;i<480;i++){
  const pose=walkArtPose(i*1.12/480,k);if(pose.soles.length!==1)continue;
  const authored=walkArtBodyPlan(i*1.12/480,k,pose);
  for(const shift of [-4,-2,0,2,4]){
   const rgba=new Uint8Array(160*260*4),cx=Math.round(pose.support)+shift;
   for(let y=pose.ground-3;y<=pose.ground;y++)for(let x=cx-5;x<=cx+5;x++)rgba[(y*160+x)*4+3]=255;
   const measured=walkArtMeasuredSupport(rgba,pose);assert.equal(measured,cx);
   const body=walkArtBodyPlan(i*1.12/480,k,pose,measured);
   assert(Math.abs(body.target-measured-body.footShift)<=Math.abs(authored.target-measured-authored.footShift)+1e-8);
   assert.deepEqual(body.bands.slice(0,2),authored.bands.slice(0,2));
   for(let y=pose.ground-3;y<=pose.ground;y++)rgba[(y*160+cx+20)*4+3]=255;
   assert.equal(walkArtMeasuredSupport(rgba,pose),null);
  }
  assert.deepEqual(walkArtBodyPlan(i*1.12/480,k,pose,pose.support+9),authored);
  for(const dy of [-3,-2,-1,0,1,2,3]){
   const rgba=new Uint8Array(160*260*4),cx=Math.round(pose.support),bottom=pose.ground+dy;
   for(let y=bottom-3;y<=bottom;y++)for(let x=cx-5;x<=cx+5;x++)rgba[(y*160+x)*4+3]=255;
   const contact=walkArtMeasuredContact(rgba,pose);assert.deepEqual(contact,{x:cx,y:bottom});
   const fixed=walkArtBodyPlan(i*1.12/480,k,pose,contact.x,contact.y),band=fixed.bands.at(-1);
   assert(Math.abs(bottom*band.scaleY+band.yOffset-pose.ground)<1e-8);
   assert.deepEqual(fixed.bands.slice(0,2),authored.bands.slice(0,2));
   assert.equal(fixed.footShift,walkArtBodyPlan(i*1.12/480,k,pose,cx).footShift);
   assert.deepEqual(walkArtBodyPlan(i*1.12/480,k,pose,null,bottom),authored);
  }
 }
 // Compare the same instant on both sides of a source-cell change.
 // A continuous registered face must not jump, even though the source
 // eye annotations and silhouette are different. No frame crossfade.
 for(let k=0;k<WALK_ART_ASSETS.length;k++){
  let prev=null,changes=0;
  for(let i=0;i<=2400;i++){
   const t=i*1.12/2400,p=walkArtPose(t,k),body=walkArtBodyPlan(t,k,p),eye=walkArtFacePlan(t,k,p),b=body.bands[0];
   const oldX=eye.x+body.goal[0]-body.source[0]-body.recorded.head*Math.PI/180*42*(1-eye.y/64);
   const oldY=eye.y-p.ground+body.goal[2]-body.source[2];
   const point=[eye.x+b.shear*eye.y+b.xOffset,eye.y*b.scaleY+b.yOffset-p.ground];
   assert(Math.abs(point[0]-oldX)<=3+1e-8&&Math.abs(point[1]-oldY)<=3+1e-8);
   if(prev&&prev.frame!==p.frame){
    const other=walkArtBodyPlan(t,k,prev).bands[0],e=walkArtFacePlan(t,k,prev);
    assert(Math.hypot(point[0]-e.x-other.shear*e.y-other.xOffset,point[1]-e.y*other.scaleY-other.yOffset+prev.ground)<1e-8,'face landmark stable across authored cells');
    changes++;
   }
   prev=p;
  }
  assert(changes===WALK_ART_SAFE_FRAMES[k].length);
 }
 // Exercise the matching of annotated wrists and the conservative
 // fallback. An identity with no compatible pair is allowed to keep
 // the original motion, rather than manufacture an occluded arm.
 let eligibleBridges=0,improvedBridges=0;
 for(let k=0;k<WALK_ART_ASSETS.length;k++){
  const gait=walkArtGait(k),solid=new Uint8Array(160*260*4).fill(255),visible=p=>walkArtArmVisibility(solid,k,p);
  for(let half=0;half<2;half++){
   const base=half?66/131:0,span=half?65/131:66/131,entries=gait.halves[half].entries;
   for(let i=0;i+1<entries.length;i++){
    const t=(base+span*(entries[i].at+entries[i+1].at)/2)*1.12,eps=1e-8;
    const calc=at=>{
     const pose=walkArtPose(at,k),bands=walkArtSleeveBands(at,k,pose,walkArtBodyPlan(at,k,pose)),v=visible(pose);
     const bridge=walkArtArmBridge(at,k,pose,v,bands,visible),plan=walkArtArmPlan(at,k,pose,v,bridge);
     assert.equal(walkArtArmBridge(at,k,pose,v,bands,()=>null),null);
     return {bridge,plan,v,bands,pose};
    };
    const a=calc(t-eps),b=calc(t+eps);
    for(let j=0;j<2;j++){
     if(!a.bridge?.[j]||!b.bridge?.[j])continue;
     const position=r=>{
      const [x,y]=r.v[j],v=r.bands.find(b=>y>=b.y&&y<=b.y+b.h);
      return [x+v.shear*y+v.xOffset,y*v.scaleY+v.yOffset-r.pose.ground];
     };
     const A=position(a),B=position(b),da=a.bridge[j],db=b.bridge[j];
     assert(Math.abs(da[0])<=3.5&&Math.abs(da[1])<=1.6);
     assert(Math.abs(walkArtArmOffset(a.plan,...a.v[j])-da[0])<1e-8);
     assert(Math.abs(walkArtArmVertical(a.plan,...a.v[j])-da[1])<1e-8);
     assert(Math.hypot(A[0]+da[0]-B[0]-db[0],A[1]+da[1]-B[1]-db[1])<=Math.hypot(A[0]-B[0],A[1]-B[1])+1e-6);
     const oldLimit=(r)=>{const p=walkArtBodyPlan(t,k,r.pose).source[1],x=r.v[j][0],d=j?x-p:p-x,w=j?160-p:p;
      return Math.min(1,Math.min(3.5,.12*d)/Math.max(1e-9,Math.abs(B[0]-A[0])),Math.min(1.6,2.6*d/w)/Math.max(1e-9,Math.abs(B[1]-A[1])));};
     const prior=Math.hypot(B[0]-A[0],B[1]-A[1])*(1-Math.min(oldLimit(a),oldLimit(b)));
     const now=Math.hypot(A[0]+da[0]-B[0]-db[0],A[1]+da[1]-B[1]-db[1]);
     assert(now<=prior+1e-5);if(now<prior-1e-5)improvedBridges++;
     eligibleBridges++;
    }
   }
  }
 }
 assert(eligibleBridges>0&&improvedBridges>0);
 const out={};let separatedCells=0,armCells=0,dualArmCells=0;
 // Decode sequentially so all six atlases are never simultaneously being decoded.
 for(let k=0;k<WALK_ART_ASSETS.length;k++){
  const name=WALK_ART_ASSETS[k],res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+name+'?rev='+encodeURIComponent(preset._revision),{signal:AbortSignal.timeout(60000)});
  assert(res.ok,name);assert.equal(res.headers.get('content-type'),'image/webp');
  const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),hashes[k],name);
  const im=await loadImage(bytes);assert.equal(im.width,960);assert.equal(im.height,1040);out[name]=im;
  const canvas=new Canvas(960,1040),ctx=canvas.getContext('2d');ctx.drawImage(im,0,0);
  const raw=ctx.getImageData(0,0,960,1040).data,unique=new Set();
  for(let f=0;f<24;f++){
   const sx=f%6*160,sy=Math.floor(f/6)*260;let visible=0,clear=0,color=0;const hash=createHash('sha256');
   for(let y=0;y<260;y++){const i=((sy+y)*960+sx)*4;hash.update(raw.subarray(i,i+640));
    for(let x=0;x<160;x++){const j=i+x*4,a=raw[j+3];if(a>=128){visible++;if(Math.max(raw[j],raw[j+1],raw[j+2])-Math.min(raw[j],raw[j+1],raw[j+2])>12)color++;}if(a===0)clear++;}
   }
   assert(visible>3000&&clear>10000,name+' transparent cell '+f);
   assert(k===0?color>100:color===0,name+' color identity '+f);unique.add(hash.digest('hex'));
  }assert.equal(unique.size,24,name+' poses');
  // Gate the arm warp on the decoded source alpha, not just a hand annotation.
  const armVisibility=new Map();
  for(let f=0;f<480;f++){
   const t=f*1.12/480,pose=walkArtPose(t,k);
   if(!armVisibility.has(pose.frame)){
    const cell=ctx.getImageData(pose.sx,pose.sy,160,260).data;
    const measured=walkArtMeasuredSupport(cell,pose);
    if(measured!==null){assert.equal(pose.soles.length,1);assert(Math.abs(measured-pose.support)<=5);const raw=walkArtBodyPlan(t,k,pose),fixed=walkArtBodyPlan(t,k,pose,measured);assert(Math.abs(fixed.target-measured-fixed.footShift)<=Math.abs(raw.target-measured-raw.footShift)+1e-8);}
    const eyePatch=walkArtEyePatch(cell,k,pose);
    if(eyePatch){
     const changed=walkArtEyePixels(eyePatch,{look:.7,narrow:.4});
     assertWalkPatchPalette(eyePatch,changed,k!==0);
     if(eyePatch.blinkSafe)for(const close of [.25,.5,.75,1]){
      const shut=walkArtEyePixels(eyePatch,{close});assertWalkPatchPalette(eyePatch,shut,k!==0);
      for(let y=0;y<eyePatch.h;y++)for(let x=0;x<eyePatch.w;x++){
       if(x&&y&&x<eyePatch.w-1&&y<eyePatch.h-1)continue;
       const i=(y*eyePatch.w+x)*4;assert.deepEqual(shut.slice(i,i+4),eyePatch.pixels.slice(i,i+4));
      }
     }
     for(let y=0;y<eyePatch.h;y++)for(let x=0;x<eyePatch.w;x++){
      const i=(y*eyePatch.w+x)*4;assert.equal(changed[i+3],255);
      if(!x||!y||x===eyePatch.w-1||y===eyePatch.h-1)assert.deepEqual(changed.slice(i,i+4),eyePatch.pixels.slice(i,i+4));
     }
    }
    const brow=walkArtBrowPatch(cell,k,pose);
    if(brow){
     const moved=walkArtBrowPixels(brow,{lift:.7,tilt:.16});
     assertWalkPatchPalette(brow,moved,k!==0);
     for(let y=0;y<brow.h;y++)for(let x=0;x<brow.w;x++){
      const i=(y*brow.w+x)*4;assert.equal(moved[i+3],255);
      if(!x||!y||x===brow.w-1||y===brow.h-1)assert.deepEqual(moved.slice(i,i+4),brow.pixels.slice(i,i+4));
     }
    }
    const mouth=walkArtMouthPatch(cell,k,pose);
    if(mouth){
     const changed=walkArtMouthPixels(mouth,{curve:.5});
     assertWalkPatchPalette(mouth,changed,k!==0);
     for(let y=0;y<mouth.h;y++)for(let x=0;x<mouth.w;x++){
      const i=(y*mouth.w+x)*4;assert.equal(changed[i+3],255);
      if(!x||!y||x===mouth.w-1||y===mouth.h-1)assert.deepEqual(changed.slice(i,i+4),mouth.pixels.slice(i,i+4));
     }
    }
    const visible=walkArtArmVisibility(cell,k,pose);
    const plan=walkArtArmPlan(t,k,pose,visible);
    if(plan){
     const regions=walkArtForearmRegions(cell,visible,plan.pivot);
     for(const r of regions){
      assert(r.gap>=6&&r.y<=r.wrist[1]-12);
      const hand=walkArtHandGuide(cell,r,walkArtFacePlan(t,k,pose)?.skin);
      if(hand){
       assert(hand.y-r.wrist[1]>=4&&hand.y-r.wrist[1]<=12);
       const d=walkArtHandDelta(r.wrist,hand,.1,.8);assert(d&&Math.hypot(...d)<=.8+1e-9);
       const digit=walkArtDigitGuide(cell,{...r,hand},walkArtFacePlan(t,k,pose)?.skin);
       if(digit){
        const q=walkArtDigitDelta(digit,.1,.35);assert(q&&Math.hypot(...q)<=.35+1e-9);
        for(let i=0;i<digit.mask.length;i++)if(digit.mask[i])assert(r.mask[i]);
       }
      }
      for(let i=0;i<r.mask.length;i++)if(r.mask[i])assert(cell[(r.y*160+i)*4+3]>0);
     }
     for(const p of walkArtForearmPlan(plan,regions)){
      assert.deepEqual(walkArtForearmOffset(p,p.y),[0,0]);
      assert.deepEqual(walkArtForearmOffset(p,p.wrist[1]+4),[p.dx,p.v]);
     }
    }
    armVisibility.set(pose.frame,visible);if(visible)armCells++;
    if(visible?.every(Boolean))dualArmCells++;
   }
   const plan=walkArtArmPlan(t,k,pose,armVisibility.get(pose.frame));
   if(!plan)continue;
   assert(Math.abs(walkArtArmOffset(plan,plan.pivot,140))<1e-9);assert(Math.abs(walkArtArmVertical(plan,plan.pivot,140))<1e-9);
   for(const m of walkArtArmMesh(plan,plan.top,plan.bottom)){
    assert(m.sx>=-.121&&m.sx<=.121);
    const corners=m.triangle===1?[[m.x0,m.y0],[m.x1,m.y0],[m.x1,m.y1]]:m.triangle===2?[[m.x0,m.y0],[m.x1,m.y1],[m.x0,m.y1]]:[[m.x0,m.y0],[m.x1,m.y0],[m.x0,m.y1],[m.x1,m.y1]];
    for(const [x,y] of corners){
     assert(Math.abs(m.sx*x+m.sy*y+m.offset-walkArtArmOffset(plan,x,y))<1e-8);
     assert(Math.abs(m.vx*x+m.vy*y+m.vOffset-walkArtArmVertical(plan,x,y))<1e-8);
    }
    assert((1+m.sx)*(1+m.vy)-m.sy*m.vx>.55);
   }
  }
  // Revisit the decoded wrist cache after every safe cell is populated.
  for(let f=0;f<480;f++){
   const t=f*1.12/480,pose=walkArtPose(t,k),v=armVisibility.get(pose.frame),bands=walkArtSleeveBands(t,k,pose,walkArtBodyPlan(t,k,pose));
   const bridge=walkArtArmBridge(t,k,pose,v,bands,p=>armVisibility.get(p.frame));
   if(!bridge)continue;
   const plan=walkArtArmPlan(t,k,pose,v,bridge);assert(plan);
   for(let j=0;j<2;j++)if(bridge[j]){
    assert(v[j]);assert(Math.abs(walkArtArmOffset(plan,...v[j])-bridge[j][0])<1e-8);
    assert(Math.abs(walkArtArmVertical(plan,...v[j])-bridge[j][1])<1e-8);
   }
   for(const m of walkArtArmMesh(plan,plan.top,plan.bottom))assert((1+m.sx)*(1+m.vy)-m.sy*m.vx>.55);
  }
  // Verify the new lower-leg layers against decoded atlas pixels, when eligible.
  const regionSeen=new Set();
  for(let f=0;f<480;f++){
   const pose=walkArtPose(f*1.12/480,k);if(regionSeen.has(pose.frame))continue;regionSeen.add(pose.frame);
   const rgba=ctx.getImageData(pose.sx,pose.sy,160,260).data,split=walkArtLegRegions(rgba,pose);
   if(!split)continue;
   assert(split.width>=10&&split.origin===split.y-1&&split.ids.length===2);
   const n=split.labels.length;assert.equal(n,160*(260-split.origin));
   for(let i=0;i<n;i++){
    const a=rgba[(split.origin*160+i)*4+3];assert.equal(Boolean(a),Boolean(split.labels[i]));
    if(a)assert(split.ids.includes(split.labels[i]));
   }
   assert(split.centers[0]<split.centers[1]);
   const joints=walkArtLegJoints(rgba,split);
   if(joints){
    assert(joints.ankle[1]<=split.ankleY-6&&joints.ankle[1]>=split.y+12);
    assert(joints.root[1]===split.y);
    if(joints.knee)assert(joints.knee[1]>=split.y+12&&joints.knee[1]<=joints.ankle[1]-12);
   }
  }
  // Exercise the same cached contour selection used by the shipped renderer.
  const legCache=new Map();
  const readLeg=p=>{
   if(legCache.has(p.frame))return legCache.get(p.frame);
   const rgba=ctx.getImageData(p.sx,p.sy,160,260).data;
   let split=walkArtSwingSplit(rgba,p),region=walkArtLegRegions(rgba,p);
   if(region&&(!split||region.y<=split.y))split=region;
   if(split)split={...split,joints:walkArtLegJoints(rgba,split)};
   legCache.set(p.frame,split);return split;
  };
  for(let f=0;f<480;f++){
   const time=f*1.12/480,p=walkArtPose(time,k);if(p.soles.length!==1)continue;
   const split=readLeg(p),bridge=walkArtSwingBridge(time,k,p,split,readLeg);
   if(!bridge)continue;
   const motion=walkArtSwingAdjustments(time,k,p,split,bridge);
   assert(motion&&motion.ankle.every(Number.isFinite));
   assert(Math.abs(motion.ankle[0])<=4+1e-9&&Math.abs(motion.ankle[1])<=3+1e-9);
   assert.deepEqual(walkArtSwingOffset(motion,motion.y),[0,0]);
   assert.deepEqual(walkArtSwingOffset(motion,260),motion.ankle);
  }
  // Inspect each real single-support cell once, without guessing an occluded leg.
  const swingSeen=new Set();for(let f=0;f<2400;f+=4){
   const time=f*1.12/2400,pose=walkArtPose(time,k);
   if(pose.soles.length!==1||swingSeen.has(pose.frame))continue;swingSeen.add(pose.frame);
   const cell=ctx.getImageData(pose.sx,pose.sy,160,260).data,split=walkArtSwingSplit(cell,pose);
   if(!split)continue;
   assert(split.width>=10&&split.ankleY<pose.ground);
   for(let y=split.y-1;y<260;y++)for(let x=split.x-3;x<=split.x+3;x++)assert.equal(cell[(y*160+x)*4+3],0);
   const p=walkArtSwingAdjustments(time,k,pose,split);if(!p)continue;
   assert.deepEqual(walkArtSwingOffset(p,p.y),[0,0]);assert.deepEqual(walkArtSwingOffset(p,260),p.ankle);
   assert(p.ankle.every(x=>Number.isFinite(x)&&Math.abs(x)<=4));
   if(p.knee)assert.deepEqual(walkArtSwingOffset(p,p.kneeY),p.knee);
  }
  for(const time of [0,1.12*66/131]){
   const pose=walkArtPose(time,k),cell=ctx.getImageData(pose.sx,pose.sy,160,260).data,gap=walkArtFootSplit(cell,pose);
   if(!gap)continue;
   separatedCells++;
   assert(gap.width>=8&&gap.y>=184);
   for(let y=gap.y-1;y<260;y++)for(let x=gap.x-2;x<=gap.x+2;x++)assert.equal(cell[(y*160+x)*4+3],0,'transparent shoe corridor');
  }
 }
 assert(separatedCells>0,'at least one actual contact drawing has separate shoes');
 assert(armCells>0&&dualArmCells>0,'actual atlas contains visible single and paired wrist guides');
 assert.deepEqual(walkArtArmSample(0),walkArtArmSample(1));assert.equal(walkArtArmSample(NaN),null);
 // Measured arm bounds and continuous velocity, including the cycle seam.
 for(let i=0;i<24;i++){
  const a=walkArtArmSample(i/24),b=walkArtArmSample((i+1)/24),h=1e-7,t=i/24;
  const l=walkArtArmSample(t-h),r=walkArtArmSample(t+h);
  for(let j=0;j<8;j++)assert(Math.abs((a[j]-l[j])/h-(r[j]-a[j])/h)<.01);
  for(let f=0;f<=20;f++)walkArtArmSample((i+f/20)/24).forEach((v,j)=>assert(v>=Math.min(a[j],b[j])-1e-9&&v<=Math.max(a[j],b[j])+1e-9));
 }
 // Optional local gestures fade only at actual changes in visible
 // geometry. The other hand and matching parts stay independent.
 for(let k=0;k<6;k++){
  const gait=walkArtGait(k),guide={root:[51,105],tip:{x:51,y:110},mid:[51,107]},
   left={side:0,wrist:[50,100],hand:{x:51,y:112},digits:[guide]},
   right={...left,side:1},layers=[left,right];
  assert.equal(walkArtHandTransition(NaN,k,walkArtPose(0,k),layers,()=>layers),null);
  for(let half=0;half<2;half++){
   const base=half?66/131:0,span=half?65/131:66/131,entries=gait.halves[half].entries;
   for(let i=1;i<entries.length;i++){
    if(entries[i-1].frame===entries[i].frame)continue;
    const t=(base+span*(entries[i-1].at+entries[i].at)/2)*1.12;
    for(const dir of [-1,1]){
     const time=t+dir*1e-6,pose=walkArtPose(time,k);
     const same=walkArtHandTransition(time,k,pose,layers,()=>layers);
     assert.deepEqual(same,[{hand:1,digits:1},{hand:1,digits:1}]);
     const lost=walkArtHandTransition(time,k,pose,layers,()=>[right]);
     assert(lost[0].hand<.001&&lost[0].digits<.001);
     assert.deepEqual(lost[1],{hand:1,digits:1});
     const noDigit=walkArtHandTransition(time,k,pose,layers,()=>[{...left,digits:[]},right]);
     assert.equal(noDigit[0].hand,1);assert(noDigit[0].digits<.001);
     const shifted=walkArtHandTransition(time,k,pose,layers,()=>[{...left,digits:[{...guide,root:[55,105]}]},right]);
     assert(shifted[0].digits<.001);
     const noMid=walkArtHandTransition(time,k,pose,layers,()=>[{...left,digits:[{...guide,mid:null}]},right]);
     assert(noMid[0].digits<.001);
     const palm=walkArtHandTransition(time,k,pose,layers,()=>[{...left,hand:{x:55,y:112}},right]);
     assert(palm[0].hand<.001&&palm[0].digits<.001);
     assert.deepEqual(palm[1],{hand:1,digits:1});
     const bent=walkArtHandTransition(time,k,pose,layers,()=>[{...left,digits:[{...guide,tip:{x:55,y:110}}]},right]);
     assert.equal(bent[0].hand,1);assert(bent[0].digits<.001);
     assert.deepEqual(walkArtHandTransition(time+1.12,k,pose,layers,()=>layers),same);
    }
   }
  }
  for(const edge of [66/131*1.12,1.12]){
   if(walkArtPose(edge-1e-6,k).frame===walkArtPose(edge+1e-6,k).frame)continue;
   for(const time of [edge-1e-6,edge+1e-6]){
    const weights=walkArtHandTransition(time,k,walkArtPose(time,k),layers,()=>[right]);
    assert(weights[0].hand<.001&&weights[0].digits<.001);
    assert.deepEqual(weights[1],{hand:1,digits:1});
   }
  }
 }
 // Keep compatible wrist and finger gestures live across drawing switches.
 for(let k=0;k<6;k++){
  const gait=walkArtGait(k);
  for(let half=0;half<2;half++){
   const base=half?66/131:0,span=half?65/131:66/131,entries=gait.halves[half].entries;
   for(let i=1;i<entries.length;i++){
    const t=(base+span*(entries[i-1].at+entries[i].at)/2)*1.12;
    for(const sign of [-1,1]){
     const time=t+sign*1e-7,p=walkArtPose(time,k),body=walkArtBodyPlan(time,k,p),pivot=body.source[1],visible=[[pivot-20,140],[pivot+20,140]];
     const bridged=walkArtArmPlan(time,k,p,visible,[[0,0],[0,0]]),plain=walkArtArmPlan(time,k,p,visible);
     assert(bridged&&bridged.arms.every(a=>a&&a.gestureWeight>.999999));
     if(plain)assert(plain.arms.filter(Boolean).every(a=>a.gestureWeight<.001));
     const one=walkArtArmPlan(time,k,p,visible,[[0,0],null]);
     assert(one.arms[0].gestureWeight>.999999);
     if(one.arms[1])assert(one.arms[1].gestureWeight<.001);
     const x=pivot-20,regions=[{side:0,root:[x,110],y:110,wrist:[x,140],hand:{x,y:148},gap:12,digits:[]}],offset=2.8-time-k*1.83;
     const live=walkArtForearmPlan(bridged,regions,time,k,offset),faded=walkArtForearmPlan(bridged,regions,time,k,offset,[{hand:0,digits:0}]);
     assert(live.length===1&&faded.length===1);
     assert(Math.hypot(...live[0].handDelta)>.6);
     assert(Math.hypot(...faded[0].handDelta)<1e-9);
     assert(live[0].dx===faded[0].dx&&live[0].v===faded[0].v);
    }
   }
  }
 }
 // Softer real-plan arm meshes preserve joint anchors, the torso
 // centre and destination continuity without folding the combined mesh.
 for(let k=0;k<6;k++){
  const mask=new Uint8ClampedArray(160*260*4).fill(255);
  let before=0,after=0;
  for(let i=0;i<=480;i++){
   const t=i*1.12/480,p=walkArtPose(t,k),body=walkArtBodyPlan(t,k,p),bands=walkArtSleeveBands(t,k,p,body),visible=walkArtArmVisibility(mask,k,p);
   const bridge=walkArtArmBridge(t,k,p,visible,bands,q=>walkArtArmVisibility(mask,k,q));
   const plan=walkArtArmPlan(t,k,p,visible,bridge);if(!plan)continue;
   const prior={...plan,smoothArms:false};
   for(const a of plan.arms.filter(Boolean))for(const y of [plan.top,a.elbowY,a.y,plan.bottom]){
    for(const x of [0,plan.pivot,160]){
     // Only compare anchors on their own side; the other side may be
     // in the middle of its interpolation interval.
     if(x===plan.pivot||plan.arms[x===0?0:1]===a){
      assert(Math.abs(walkArtArmOffset(plan,x,y)-walkArtArmOffset(prior,x,y))<1e-8);
      assert(Math.abs(walkArtArmVertical(plan,x,y)-walkArtArmVertical(prior,x,y))<1e-8);
     }
    }
   }
   for(const b of bands){
    const start=Math.max(b.y,plan.top),end=Math.min(b.y+b.h,plan.bottom);if(end<=start)continue;
    for(const m of walkArtArmMesh(plan,start,end)){
     const det=(1+m.sx)*(b.scaleY+m.vy)-(b.shear+m.sy)*m.vx;
     assert(det>.55&&det<1.6);
    }
   }
   // Sample the ideal offset along the outer edge at equal source rows.
   for(const x of [0,160])for(let y=plan.top+1;y<plan.bottom;y++){
    const kink=q=>[walkArtArmOffset,walkArtArmVertical].reduce((sum,fn)=>sum+(fn(q,x,y-1)-2*fn(q,x,y)+fn(q,x,y+1))**2,0);
    before+=kink(prior);after+=kink(plan);
   }
  }
  assert(after<before);
 }
 // Only a disappearing expression is faded; the blink remains independent.
 for(let k=0;k<6;k++){
  const gait=walkArtGait(k),all={eye:true,brow:true,mouth:true};
  const face={close:.6,motion:{look:.5,narrow:.3},brow:{lift:.4,tilt:.1},mouth:{curve:.4}};
  for(let half=0;half<2;half++){
   const base=half?66/131:0,span=half?65/131:66/131,entries=gait.halves[half].entries;
   for(let i=0;i<entries.length-1;i++){
    if(entries[i].frame===entries[i+1].frame)continue;
    const t=(base+span*(entries[i].at+entries[i+1].at)/2)*1.12;
    for(const dir of [-1,1]){
     const time=t+dir*1e-6,pose=walkArtPose(time,k);
     const faded=walkArtFaceTransition(time,k,pose,face,all,()=>({}));
     assert(faded.motion.look<.001&&faded.brow.lift<.001&&faded.mouth.curve<.001);
     assert.equal(faded.close,face.close);
     assert.deepEqual(walkArtFaceTransition(time,k,pose,face,all,()=>all),face);
     const only=walkArtFaceTransition(time,k,pose,face,all,()=>({eye:true,mouth:true}));
     assert.equal(only.motion.look,face.motion.look);assert.equal(only.mouth.curve,face.mouth.curve);assert(only.brow.lift<.001);
     // Relative registration follows a moving head. A remote detected lip
     // stroke must not receive the preceding drawing's expression.
     const before=walkArtFacePlan(0,k,pose),other=walkArtFacePlan(0,k,walkArtPose(t-dir*1e-6,k));
     if(before&&other){
      const p={x:before.x-10,y:before.y+9,w:9,h:7},q={x:other.x-10,y:other.y+9,w:9,h:7};
      const registered=walkArtFaceTransition(time,k,pose,face,{...all,mouth:p},()=>({...all,mouth:q}));
      assert.equal(registered.mouth.curve,face.mouth.curve);
      const misplaced=walkArtFaceTransition(time,k,pose,face,{...all,mouth:p},()=>({...all,mouth:{...q,x:q.x+4}}));
      assert(misplaced.mouth.curve<.001);
      assert.equal(misplaced.close,face.close);
      const ink={width:4,height:2,count:6,cx:4,cy:3,slope:.1};
      const sameInk=walkArtFaceTransition(time,k,pose,face,{...all,mouth:{...p,ink}},()=>({...all,mouth:{...q,ink:{...ink}}}));
      assert.equal(sameInk.mouth.curve,face.mouth.curve);
      const wrongInk=walkArtFaceTransition(time,k,pose,face,{...all,mouth:{...p,ink}},()=>({...all,mouth:{...q,ink:{...ink,slope:-.8}}}));
      assert(wrongInk.mouth.curve<.001);assert.equal(wrongInk.close,face.close);
     }
    }
   }
  }
 }
 for(let k=0;k<6;k++){
  assert.equal(walkArtImage(out,k),out[WALK_ART_ASSETS[k]]);
  const gait=walkArtGait(k),seen=new Set();let previous=null,previousBody=null;
  assert(gait.stride>140&&gait.stride<190);assert(Math.abs(gait.unitSpeed*1.12-gait.stride*180/244)<1e-8);
  for(let f=0;f<=2400;f++){
   const p=walkArtPose(f*1.12/2400,k);seen.add(p.frame);assert(WALK_ART_SAFE_FRAMES[k].includes(p.frame));
   assert(p.sx>=0&&p.sx+160<=960&&p.sy>=0&&p.sy+260<=1040);
   assert(p.ground>=247&&p.ground<=256&&p.soles.every(x=>x>=0&&x<=160));assert(Number.isFinite(p.shift)&&Math.abs(p.shift)<25);
   assert(p.soles.includes(p.support));assert(p.contacts.some(q=>q.x===p.support&&q.alpha===1));assert(p.contacts.every(q=>q.alpha>=0&&q.alpha<=1));
   if(previous!==null)assert(Math.abs(p.shift-previous)<.2,'continuous root correction');previous=p.shift;
   const body=walkArtBodyPlan(f*1.12/2400,k,p);assert.equal(body.bands.length,4);assert(Math.abs(body.footShift)<=28);assert(Math.abs(body.target-body.support-body.footShift)<1e-8);assert(Math.abs(body.bands[2].shear)<=.30+1e-9);
   for(let j=0;j<4;j++){const a=body.bands[j];assert(a.h>0&&a.scaleY>.8&&a.scaleY<1.2&&Math.abs(a.shear)<.65);if(j){const b=body.bands[j-1],y=a.y;assert(Math.abs(b.y+b.h-y)<1e-9);assert(Math.abs(a.shear*y+a.xOffset-b.shear*y-b.xOffset)<1e-8);assert(Math.abs(a.scaleY*y+a.yOffset-b.scaleY*y-b.yOffset)<1e-8);}}
   if(previousBody)assert(body.goal.every((v,i)=>Math.abs(v-previousBody[i])<.1),'head and hips continuity');previousBody=body.goal;
  }assert.deepEqual([...seen].sort((a,b)=>a-b),WALK_ART_SAFE_FRAMES[k]);assert.deepEqual(walkArtPose(NaN,k),walkArtPose(0,k));
  assert.deepEqual(walkArtPose(1.12,k),walkArtPose(0,k));assert.deepEqual(walkArtBodyPlan(1.12,k),walkArtBodyPlan(0,k));
  assert.deepEqual(walkArtRecordedMotion(1.12,k),walkArtRecordedMotion(0,k));
  // Measured secondary motion must not overshoot adjacent MoCap keys or
  // acquire a new velocity discontinuity at a sample or the loop seam.
  {
   const dt=1.12/24,h=1e-7;
   for(let i=0;i<24;i++){
    const at=i*dt,a=walkArtRecordedMotion(at,k),b=walkArtRecordedMotion(at+dt,k);
    const left=walkArtRecordedMotion(at===0?1.12-h:at-h,k),right=walkArtRecordedMotion(at+h,k);
    for(const key of ['head','spine','rise']){
     assert(Math.abs((a[key]-left[key])/h-(right[key]-a[key])/h)<.01,'continuous measured motion velocity');
     for(let j=0;j<=32;j++){
      const v=walkArtRecordedMotion(at+dt*j/32,k)[key];
      assert(v>=Math.min(a[key],b[key])-1e-9&&v<=Math.max(a[key],b[key])+1e-9,'no measured motion overshoot');
     }
    }
   }
  }
  for(const frame of WALK_ART_SAFE_FRAMES[k]){const face=walkArtFacePlan(0,k,{frame});assert(face&&face.x>20&&face.x<100&&face.y>20&&face.y<55);assert(k===0||new Set(face.skin).size===1);}
  const period=1.12,split=66/131,eps=1e-7,scale=180/244;
  for(const boundary of [split*period,period]){
   const before=walkArtContactPlan(boundary-eps,k).sort((a,b)=>a.x-b.x),after=walkArtContactPlan(boundary+eps,k).sort((a,b)=>a.x-b.x);
   assert.equal(before.length,2);assert.equal(after.length,2);
   for(let j=0;j<2;j++){assert(Math.abs(before[j].x-after[j].x)<1e-3);assert(before[j].alpha>.999&&after[j].alpha>.999);}
  }
  for(let i=0;i<2400;i++){
   const t=i*period/2400,p=walkArtContactPlan(t,k),b=walkArtBodyPlan(t,k);
   assert(p.length===1||p.length===2);assert(Math.abs(p[0].x-b.target)<1e-8);
   assert(p.every(q=>Number.isFinite(q.x)&&q.x>=0&&q.x<=160&&q.alpha>=0&&q.alpha<=1));
   const dt=1e-6,next=walkArtContactPlan(t+dt,k);
   for(const q of p.filter(v=>v.alpha>.001)){
    const match=next.find(v=>Math.abs(v.x-q.x-gait.stride*dt/period)<1e-5);
    assert(match,'continuous planted shoe shadow');
    assert(Math.abs(gait.unitSpeed*dt-(match.x-q.x)*scale)<1e-5);
    assert(Math.abs(match.alpha-q.alpha)<.001);
   }
  }
  assert.deepEqual(walkArtContactPlan(NaN,k),walkArtContactPlan(0,k));
  assert.deepEqual(walkArtContactPlan(period,k),walkArtContactPlan(0,k));
  let beforeError=0,afterError=0,beforeJump=0,afterJump=0,previousCuff=null,changes=0;
  for(let f=0;f<=2400;f++){
   const time=f*1.12/2400,pose=walkArtPose(time,k),body=walkArtBodyPlan(time,k,pose),cuff=walkArtCuffPlan(time,k,pose,body),bands=walkArtSleeveBands(time,k,pose,body);
   assert(cuff&&cuff.y>88&&cuff.y<183&&Math.abs(cuff.delta)<=9);assert(bands.length>=9&&bands.length<=11);
   assert(Math.abs(cuff.corrected-cuff.target)<=Math.abs(cuff.original-cuff.target)+1e-9);
   beforeError+=Math.abs(cuff.original-cuff.target);afterError+=Math.abs(cuff.corrected-cuff.target);
   // Compare the spatial slope jumps of the sleeve correction alone,
   // excluding the unchanged body deformation at anatomical anchors.
   const slopes=bands.map(a=>{const b=body.bands.find(b=>a.y>=b.y&&a.y<b.y+b.h);return [a.shear-b.shear,a.scaleY-b.scaleY];});
   const sum=slopes.slice(1).reduce((s,a,j)=>s+(a[0]-slopes[j][0])**2+(a[1]-slopes[j][1])**2,0);
   const h=cuff.y-88,l=183-cuff.y,original=(cuff.delta**2+cuff.deltaY**2)*(1/h**2+(1/h+1/l)**2+1/l**2);
   assert(sum<=original+1e-10,'smoother connected sleeve deformation');
   for(let j=0;j<bands.length;j++){
    const a=bands[j];assert(a.h>0&&Number.isFinite(a.shear)&&Math.abs(a.shear)<.85);
    if(j){const b=bands[j-1],y=a.y;assert(Math.abs(b.y+b.h-y)<1e-9);assert(Math.abs(a.shear*y+a.xOffset-b.shear*y-b.xOffset)<1e-8);assert(Math.abs(a.scaleY*y+a.yOffset-b.scaleY*y-b.yOffset)<1e-8);}
   }
   assert.equal(bands[0].y,0);assert.equal(bands.at(-1).y+bands.at(-1).h,260);
   const wrist=bands.find(a=>cuff.y>=a.y&&cuff.y<=a.y+a.h);
   assert(Math.abs(cuff.x+wrist.shear*cuff.y+wrist.xOffset-cuff.corrected)<1e-8);
   assert(Math.abs(cuff.y*wrist.scaleY+wrist.yOffset-pose.ground-cuff.correctedY)<1e-8);
   assert(Math.abs(cuff.correctedY-cuff.targetY)<=Math.abs(cuff.originalY-cuff.targetY)+1e-9);
   assert(Math.abs(cuff.deltaY)<=3.5);
   for(const y of [32,220,pose.ground]){
    const a=bands.find(v=>y>=v.y&&y<=v.y+v.h),b=body.bands.find(v=>y>=v.y&&y<=v.y+v.h);
    assert(Math.abs(a.shear*y+a.xOffset-b.shear*y-b.xOffset)<1e-8);
    assert(Math.abs(a.scaleY*y+a.yOffset-b.scaleY*y-b.yOffset)<1e-8);
   }
   if(previousCuff&&previousCuff.frame!==pose.frame){beforeJump+=Math.abs(cuff.original-previousCuff.original);afterJump+=Math.abs(cuff.corrected-previousCuff.corrected);changes++;}
   previousCuff={...cuff,frame:pose.frame};
  }
  assert(afterError<beforeError);assert(afterJump<beforeJump);assert(changes>0);
  assert.deepEqual(walkArtCuffPlan(1.12,k),walkArtCuffPlan(0,k));
  {
  let active=0,gain=0,nominal=0;
  for(let f=0;f<=2400;f++){
   const time=f*1.12/2400,pose=walkArtPose(time,k),body=walkArtBodyPlan(time,k,pose);
   if(pose.soles.length!==2){assert.equal(walkArtFootAdjustments(time,k,pose,body,{x:80,y:210,width:20}),null);continue;}
   const gap={x:80,y:pose.ground-34,width:20};
   const raw=walkArtFootAdjustments(time,k,pose,body,gap);
   if(!raw)continue;
   assert(raw.delta.every(v=>Math.abs(v)<1e-8));nominal++;
   const soles=[...pose.soles].sort((p,q)=>p-q).map((v,i)=>v+(i?3:-3));
   const a=walkArtFootAdjustments(time,k,pose,body,{...gap,measuredSoles:soles});
   assert(a);active++;
   const contacts=walkArtContactPlan(time,k),primary=pose.support===Math.min(...pose.soles)?0:1;
   const targets=contacts.length===2?[...contacts].sort((p,q)=>p.x-q.x):[null,null];
   if(contacts.length===1)targets[primary]=contacts[0];
   const vertical=walkArtFootAdjustments(time,k,pose,body,{...gap,measuredSoles:soles,measuredGrounds:[pose.ground-3,pose.ground+3]});
   assert(vertical&&Math.abs(vertical.rise[primary]-(primary?-3:3))<1e-8,'primary sole stays on the floor');
   for(let i=0;i<2;i++){
    assert(Number.isFinite(a.delta[i])&&Math.abs(a.delta[i])<=5);
    if(!targets[i]){assert.equal(a.delta[i],0);assert.equal(vertical.rise[i],0);continue;}
    const before=Math.abs(targets[i].x-soles[i]-body.footShift),after=Math.abs(targets[i].x-soles[i]-body.footShift-a.delta[i]);
    assert(after<=before+1e-9);gain+=before-after;
    if(i===primary)assert(after<1e-8,'stance sole remains horizontally registered');
   }
   assert(Math.abs(a.delta[0]-a.delta[1])<=10);
   assert.deepEqual(a.pivots,[pose.ground,pose.ground]);
  }
  assert(active>0&&nominal>0&&gain>1);
  const pose0=walkArtPose(0,k),rgba=new Uint8ClampedArray(160*260*4);
  const [left,right]=[...pose0.soles].sort((p,q)=>p-q);
  for(let y=210;y<253;y++)for(const cx of [left,right])for(let x=Math.ceil(cx-5);x<=Math.floor(cx+5);x++)rgba[(y*160+x)*4+3]=255;
  const gap=walkArtFootSplit(rgba,pose0);assert(gap&&gap.width>=8&&gap.x>left&&gap.x<right);
  const synthetic=new Uint8ClampedArray(160*260*4);
  for(let y=pose0.ground-34;y<=pose0.ground;y++)for(const cx of [left-3,right+3])for(let x=Math.ceil(cx-4);x<=Math.floor(cx+4);x++)synthetic[(y*160+x)*4+3]=255;
  const centers=walkArtMeasuredSoles(synthetic,pose0,{...gap,y:pose0.ground-34});
  assert(centers&&Math.abs(centers[0]-(left-3))<.51&&Math.abs(centers[1]-(right+3))<.51);
  const at0=walkArtFootAdjustments(0,k,pose0,walkArtBodyPlan(0,k,pose0),{...gap,measuredSoles:centers});
  assert(at0&&at0.delta[0]>2&&at0.delta[1]<-2);
  for(const dy0 of [-3,0,3])for(const dy1 of [-3,0,3]){
   const mask=new Uint8Array(160*260*4),heights=[pose0.ground+dy0,pose0.ground+dy1];
   [left,right].forEach((cx,i)=>{for(let y=pose0.ground-34;y<=heights[i];y++)for(let x=Math.ceil(cx-4);x<=Math.floor(cx+4);x++)mask[(y*160+x)*4+3]=255;});
   const measured=walkArtMeasuredDoubleContact(mask,pose0,gap);assert(measured);assert.deepEqual(measured.map(v=>v.y),heights);
   const body=walkArtBodyPlan(0,k,pose0),plan=walkArtFootAdjustments(0,k,pose0,body,{...gap,measuredSoles:measured.map(v=>v.x),measuredGrounds:heights,pivots:[pose0.ground-9,pose0.ground-9]});
   assert(plan);for(let i=0;i<2;i++)assert(Math.abs(heights[i]+plan.rise[i]-pose0.ground)<1e-8);
   const bad=walkArtFootAdjustments(0,k,pose0,body,{...gap,measuredSoles:measured.map(v=>v.x),measuredGrounds:[pose0.ground-9,pose0.ground]});assert.deepEqual(bad.rise,[0,0]);
  }
  assert.equal(walkArtMeasuredSoles(new Uint8ClampedArray(160*260*4),pose0,gap),null);
  rgba.fill(255);assert.equal(walkArtFootSplit(rgba,pose0),null);
  assert.equal(walkArtFootSplit(null,pose0),null);
  }
  {
   const rgba=new Uint8ClampedArray(160*260*4),pose={soles:[45],support:45,ground:252};
   for(let y=173;y<=252;y++)for(let x=40;x<=50;x++)rgba[(y*160+x)*4+3]=255;
   for(let y=173;y<=228;y++)for(let x=98;x<=108;x++)rgba[(y*160+x)*4+3]=255;
   const gap=walkArtSwingSplit(rgba,pose);assert(gap&&gap.swing===1&&gap.kneeY===194);
   assert.equal(walkArtSwingSplit(rgba,{...pose,support:103}),null);
   rgba.fill(255);assert.equal(walkArtSwingSplit(rgba,pose),null);
   let active=0,nonzero=0,prev=null;
   for(let f=0;f<2400;f++){
    const t=f*1.12/2400,p=walkArtPose(t,k),a=walkArtSwingAdjustments(t,k,p,gap);
    const d=a?.ankle||[0,0];
    if(prev)assert(d.every((v,j)=>Math.abs(v-prev[j])<.5),'smooth correction at drawing boundary');prev=d;
    if(!a)continue;active++;if(a.ankle.some(v=>Math.abs(v)>.001))nonzero++;
    assert(a.ankle.every(v=>Number.isFinite(v)&&Math.abs(v)<=4));
    assert(Math.abs(a.knee[0])<=4&&Math.abs(a.knee[1])<=2);
    assert.deepEqual(walkArtSwingOffset(a,a.y),[0,0]);
    assert.deepEqual(walkArtSwingOffset(a,a.kneeY),a.knee);
    assert.deepEqual(walkArtSwingOffset(a,a.ankleY),a.ankle);
    assert.deepEqual(walkArtSwingOffset(a,260),a.ankle);
    for(const y of [a.y,a.kneeY,a.ankleY]){
     const l=walkArtSwingOffset(a,y-1e-6),r=walkArtSwingOffset(a,y+1e-6);
     assert(l.every((v,j)=>Math.abs(v-r[j])<1e-5));
    }
   }
   // The safe correction budget can differ between adjacent drawings.
  // At the switch, use all reachable registration without exceeding
  // either cap; original source keys stay exactly unchanged.
  for(const delta of [-12,-7,-4,0,4,7,12])for(const a of [0,1,3,4])for(const b of [0,1,3,4]){
   const pair=walkArtBridgeAxis(delta,.5,a,b);
   assert(Math.abs(pair[0])<=a+1e-9&&Math.abs(pair[1])<=b+1e-9);
   assert(Math.abs(Math.abs(delta-pair[0]+pair[1])-Math.max(0,Math.abs(delta)-a-b))<1e-8);
   assert.equal(Math.abs(walkArtBridgeAxis(delta,0,a,b)[0]),0);
   assert.equal(Math.abs(walkArtBridgeAxis(delta,1,a,b)[1]),0);
  }
 // Smooth paired correction: exact original switch, no overshoot, continuous
 // velocity and unchanged support budgets across asymmetric limits.
 {
  const previous=(d,u,a,b)=>{
   let f=Math.min(d*u,a),s=Math.min(d*(1-u),b);
   const gap=Math.max(0,d-f-s),w=4*u*(1-u);
   return [f+Math.min(a-f,gap)*w,s+Math.min(b-s,gap)*w];
  };
  let before=0,after=0;
  for(const d of [.25,1,2,4,7,12])for(const a of [0,.5,1,3,4])for(const b of [0,.5,1,3,4]){
   let last=[0,Math.min(d,b)];
   const at=u=>{const [f,s]=walkArtBridgeAxis(d,u,a,b);return [f,-s];};
   const mid=at(.5),oldMid=previous(d,.5,a,b);
   assert(mid.every((v,j)=>Math.abs(v-oldMid[j])<1e-9));
   const h=1e-6,l=at(.5-h),r=at(.5+h);
   assert(mid.every((v,j)=>Math.abs((v-l[j])/h-(r[j]-v)/h)<.001));
   for(let i=0;i<=100;i++){
    const u=i/100,p=at(u);
    assert(p[0]>=-1e-9&&p[1]>=-1e-9&&p[0]<=a+1e-9&&p[1]<=b+1e-9&&p[0]+p[1]<=d+1e-9);
    assert(p[0]>=last[0]-1e-9&&p[1]<=last[1]+1e-9);
    const neg=walkArtBridgeAxis(-d,u,a,b);assert(Math.abs(neg[0]+p[0])<1e-9&&Math.abs(neg[1]-p[1])<1e-9);
    last=p;
    if(i>0&&i<100){const j=i<=50?0:1,f=fn=>fn(u+.01)[j]-2*fn(u)[j]+fn(u-.01)[j];
     before+=f(q=>previous(d,q,a,b))**2;after+=f(at)**2;
    }
   }
  }
  assert(after<before*.3);
 }
  const distributed=walkArtBridgeAxis(4,.5,1,4);
  assert.deepEqual(distributed,[1,-3]);
  assert.equal(walkArtBridgeAxis(NaN,.5,1,4),null);
  // A pair of separately visible source legs shares a registered target
   // at its drawing switch; incompatible contours must not be morphed.
   const half=66/131,entries=walkArtGait(k).halves[0].entries;
   const A=entries[1],B=entries[2],ta=A.at*half*1.12,tb=B.at*half*1.12,mid=(ta+tb)/2;
   const pa=walkArtPose(ta,k),pb=walkArtPose(tb,k);
   const makeSplit=(p,dx,dy)=>{
    const body=walkArtBodyPlan(mid,k,p),v=p.ground-28+dy;
    const band=walkArtSleeveBands(mid,k,p,body).find(b=>v>=b.y*b.scaleY+b.yOffset&&v<=(b.y+b.h)*b.scaleY+b.yOffset);
    const y=(v-band.yOffset)/band.scaleY,x=100+dx-band.shear*y-band.xOffset;
    return {swing:1,width:24,y:174,ankleY:Math.round(y),kneeY:null,joints:{root:[x-2,174],knee:null,ankle:[x,y]}};
   };
   const sa=makeSplit(pa,0,0),sb=makeSplit(pb,4,2);
   const ba=walkArtSwingBridge(mid,k,pa,sa,()=>sb),bb=walkArtSwingBridge(mid,k,pb,sb,()=>sa);
   assert(ba&&bb);assert(ba.ankle.every((v,i)=>Math.abs(v+bb.ankle[i])<1e-7));
   assert(Math.abs(ba.ankle[0]-2)<1e-7&&Math.abs(ba.ankle[1]-1)<1e-7);
   const wide=makeSplit(pb,7,2),narrow={...sa,width:10};
   const na=walkArtSwingBridge(mid,k,pa,narrow,()=>wide),nb=walkArtSwingBridge(mid,k,pb,wide,()=>narrow);
   assert(na&&nb&&Math.abs(na.ankle[0]-3)<1e-7&&Math.abs(nb.ankle[0]+4)<1e-7);
   assert(Math.abs(7-na.ankle[0]+nb.ankle[0])<1e-7);
   const bentA={...narrow,kneeY:200,joints:{...narrow.joints,knee:[narrow.joints.ankle[0]+8,200]}};
   const bentB={...wide,kneeY:200,joints:{...wide.joints,knee:[wide.joints.ankle[0]+8,200]}};
   const ca=walkArtSwingBridge(mid,k,pa,bentA,()=>bentB),cb=walkArtSwingBridge(mid,k,pb,bentB,()=>bentA);
   assert(ca&&cb&&ca.knee&&cb.knee);
   assert(Math.abs(ca.ankle[0]-3.5)<1e-7&&Math.abs(cb.ankle[0]+3.5)<1e-7,'coupled knee keeps previous route');
   assert.equal(walkArtSwingBridge(mid,k,pa,sa,()=>({...sb,swing:0})),null);
   assert.equal(walkArtSwingBridge(mid,k,pa,sa,()=>null),null);
   assert.equal(walkArtSwingBridge(mid,k,pa,sa,()=>({...sb,joints:{...sb.joints,ankle:[0,0]}})),null);
   const endpoint=walkArtSwingBridge(ta,k,pa,sa,()=>sb);assert(!endpoint||endpoint.ankle.every(v=>Math.abs(v)<1e-7));
      assert(active>0&&nonzero>0);assert.equal(walkArtSwingSample(2,0),null);
   assert.equal(walkArtSwingSample(0,NaN),null);
  }
  {
   const rgba=new Uint8ClampedArray(160*260*4).fill(255),empty=new Uint8ClampedArray(160*260*4);
   let active=0;
   for(let f=0;f<480;f++){
    const t=f*1.12/480,p=walkArtPose(t,k),v=walkArtArmVisibility(rgba,k,p);
    assert.equal(walkArtArmVisibility(empty,k,p),null);
    const plan=walkArtArmPlan(t,k,p,v);if(!plan)continue;active++;
    for(const y of [plan.top,plan.bottom])for(const x of [0,plan.pivot,160])assert(Math.abs(walkArtArmOffset(plan,x,y))<1e-9);
    for(const y of plan.knots){
     assert(Math.abs(walkArtArmOffset(plan,plan.pivot,y))<1e-9);
     for(const x of [0,160])assert(Math.abs(walkArtArmOffset(plan,x,y))<=20);
    }
   }
   assert(active>0);
  }
  {
   // Two-link knee correction retains the original segment lengths and bend side.
   for(const side of [-1,1]){
    const joints={root:[70,174],knee:[70+side*10,194],ankle:[70,218]};
    const L=Math.hypot(10,20),M=Math.hypot(10,24);
    for(const ax of [-3,0,3])for(const ay of [-1,0,1]){
     const p=walkArtSolveLeg(joints,[0,0],[ax,ay]);assert(p&&p.rigid&&p.weight>=0&&p.weight<=1);
     const K=joints.knee.map((v,i)=>v+p.knee[i]),A=joints.ankle.map((v,i)=>v+p.ankle[i]);
     assert(Math.abs(Math.hypot(K[0]-70,K[1]-174)-L)<1e-8);
     assert(Math.abs(Math.hypot(A[0]-K[0],A[1]-K[1])-M)<1e-8);
     assert(Math.sign((A[0]-70)*(K[1]-174)-(A[1]-174)*(K[0]-70))===-side);
    }
   }
   assert.equal(walkArtSolveLeg({root:[70,174],knee:[70,194],ankle:[70,218]},[0,0],[1,0]),null);
   // The single visible segment cannot change its measured length.
   for(const x of [-18,-9,0,9,18])for(const y of [12,24,36,48])
    for(const dx of [-4,-2,0,2,4])for(const dy of [-3,-1,0,1,3]){
     const a=walkArtSolveSingleLeg({root:[0,0],knee:null,ankle:[x,y]},[dx,dy]);
     assert(a&&a.every(Number.isFinite));
     assert(Math.abs(Math.hypot(x+a[0],y+a[1])-Math.hypot(x,y))<1e-8);
     assert(Math.hypot(...a)<=Math.min(4,Math.hypot(dx,dy),.08*Math.hypot(x,y))+1e-8);
     assert(Math.abs(a[1])<=Math.min(3,.12*y)+1e-9);
    }
   assert.equal(walkArtSolveSingleLeg({root:[0,0],knee:[0,12],ankle:[0,24]},[2,0]),null);
   // Two different ankle heights in the visible lower flat band.
   const shoe=new Uint8ClampedArray(160*260*4);
   for(let y=214;y<=250;y++)for(const side of [0,1]){
    const x=side?110:45,half=y>245?9:y===(side?242:240)?2:5;
    for(let u=x-half;u<=x+half;u++)shoe[(y*160+u)*4+3]=255;
   }
   const pose={ground:250,soles:[45,110]},split={x:80,y:214,width:20};
   const ankles=walkArtContactAnkles(shoe,pose,split);
   assert(ankles.every(y=>y>=238&&y<=244));
   assert.deepEqual(walkArtContactAnkles(new Uint8ClampedArray(shoe.length),pose,split),[250,250]);

  }
  {
   // Adjacent transformed strips own disjoint integer destination rows,
   // even when the continuous joint position lands exactly on a half pixel.
   for(const scale of [.88,.95,1,1.05,1.12])for(const offset of [-4,-.5,0,.5,4]){
    const a=walkArtStripRows(110,143,scale,offset),b=walkArtStripRows(143,173,scale,offset);
    assert.equal(a[1],b[0]);assert(a[1]>a[0]&&b[1]>b[0]);
    const rows=walkArtStripRows(110,173,scale,offset);
    assert.deepEqual([a[0],b[1]],rows);
   }
   assert.equal(walkArtStripRows(110,110,1,0),null);
   assert.equal(walkArtStripRows(110,143,0,0),null);
   assert.deepEqual(walkArtStripRows(110,143,1,.5-1e-12),[111,144]);
   // Isolated forearm pixels must remain disjoint from the torso.
   const rgba=new Uint8ClampedArray(160*260*4);
   const fill=(x,y,w,h)=>{for(let v=y;v<y+h;v++)for(let u=x;u<x+w;u++)rgba[(v*160+u)*4+3]=255;};
   fill(70,85,20,85);fill(38,100,10,48);fill(106,100,10,48);
   fill(38,100,32,9);fill(90,100,26,9);
   const regions=walkArtForearmRegions(rgba,[[43,143],[111,143]],80);
   assert.equal(regions.length,2);
   for(const r of regions)assert(r.y===110&&r.gap>=6);
   const arm={elbowY:110,y:143,elbow:2,wrist:5,elbowV:1,wristV:2};
   // Detached forearm keeps the exact shared attachment while its upper
   // arm still follows the original motion above it.
   const upper=walkArtUpperArmPlan({pivot:80,top:78,bottom:173,arms:[arm,arm],knots:[78,110,143,173]},[{side:0,y:110}]);
   assert(upper&&upper.arms[0].stopY===110&&upper.arms[1]===arm);
   assert(Math.abs(walkArtArmOffset(upper,40,95))>0);
   assert.equal(walkArtArmOffset(upper,40,110),0);
   assert.equal(walkArtArmVertical(upper,40,110),0);
   assert.equal(walkArtArmOffset(upper,40,130),0);
   assert.equal(walkArtArmOffset(upper,80,95),0);
   for(const m of walkArtArmMesh(upper,78,173)){
    const corners=m.triangle===1?[[m.x0,m.y0],[m.x1,m.y0],[m.x1,m.y1]]:m.triangle===2?[[m.x0,m.y0],[m.x1,m.y1],[m.x0,m.y1]]:[[m.x0,m.y0],[m.x1,m.y0],[m.x0,m.y1],[m.x1,m.y1]];
    for(const [x,y] of corners){
     assert(Math.abs(m.sx*x+m.sy*y+m.offset-walkArtArmOffset(upper,x,y))<1e-8);
     assert(Math.abs(m.vx*x+m.vy*y+m.vOffset-walkArtArmVertical(upper,x,y))<1e-8);
    }
   }
   const plans=walkArtForearmPlan({pivot:80,top:78,bottom:173,arms:[arm,arm]},regions);
   assert.equal(plans.length,2);
   for(const p of plans){
    assert.deepEqual(walkArtForearmOffset(p,p.y),[0,0]);
    assert.deepEqual(walkArtForearmOffset(p,160),[p.dx,p.v]);
    assert(Math.hypot(p.dx,p.v)<=.08*Math.hypot(p.wrist[0]-p.root[0],p.wrist[1]-p.y)+1e-9);
    assert(Math.abs(Math.hypot(p.wrist[0]+p.dx-p.root[0],p.wrist[1]+p.v-p.root[1])-Math.hypot(p.wrist[0]-p.root[0],p.wrist[1]-p.root[1]))<1e-8);
   }
   for(const x of [-18,-9,0,9,18])for(const y of [12,20,33,47])
    for(const dx of [-2.5,-1,0,1,2.5])for(const dy of [-1.6,-.4,0,.4,1.6]){
     const a=walkArtRigidForearm([0,0],[x,y],dx,dy,2);
     assert(a&&a.every(Number.isFinite));
     assert(Math.abs(Math.hypot(x+a[0],y+a[1])-Math.hypot(x,y))<1e-8);
     assert(Math.hypot(...a)<=Math.min(2,Math.hypot(dx,dy),.08*Math.hypot(x,y))+1e-8);
     assert(Math.abs(a[0])<=2.5&&Math.abs(a[1])<=Math.min(1.6,.12*y)+1e-10);
    }
   // Hand-group flex is a conservative terminal layer, not an invented finger rig.
   const skin=[220,220,220],handPixels=new Uint8ClampedArray(rgba);
   for(let y=144;y<148;y++)for(let x=39;x<47;x++){
    const i=(y*160+x)*4;handPixels.set(skin,i);
   }
   const guide=walkArtHandGuide(handPixels,regions[0],skin);assert(guide);
   assert.equal(walkArtHandGuide(rgba,regions[0],skin),null);
   for(const angle of [-.1,-.05,0,.05,.1])for(const clearance of [.1,.4,1]){
    const d=walkArtHandDelta(regions[0].wrist,guide,angle,clearance);assert(d);
    const [wx,wy]=regions[0].wrist;
    assert(Math.abs(Math.hypot(guide.x+d[0]-wx,guide.y+d[1]-wy)-Math.hypot(guide.x-wx,guide.y-wy))<1e-9);
    assert(Math.hypot(...d)<=Math.min(.8,clearance)+1e-9);
    const p={...plans[0],hand:guide,handDelta:d};
    assert.deepEqual(walkArtForearmOffset(p,wy),[p.dx,p.v]);
    const end=walkArtForearmOffset(p,guide.y);
    assert(Math.abs(end[0]-p.dx-d[0])<1e-9&&Math.abs(end[1]-p.v-d[1])<1e-9);
   }
   for(let side=0;side<2;side++){
    let active=0,prev=walkArtHandMotion(0,k,side);
    for(let f=1;f<=2200;f++){const a=walkArtHandMotion(f/100,k,side);assert(Math.abs(a)<=.1&&Math.abs(a-prev)<.004);if(Math.abs(a)>.001)active++;prev=a;}
    assert(active>0);assert(Math.abs(walkArtHandMotion(0,k,side)-walkArtHandMotion(22,k,side))<1e-12);
   }
   // Two independently visible branches flanking a broad group.
   {
    const px=new Uint8ClampedArray(160*260*4),m=new Uint8Array(160*63);
    const mark=(x,y)=>{px.set([220,220,220,255],(y*160+x)*4);m[(y-110)*160+x]=1;};
    for(let y=140;y<=145;y++)for(let x=34;x<=49;x++)mark(x,y);
    for(let y=146;y<=150;y++)for(const [a,b] of [[34,36],[39,44],[47,49]])for(let x=a;x<=b;x++)mark(x,y);
    const region={y:110,end:173,wrist:[42,143],hand:{x:42,y:150},mask:m};
    const guides=walkArtDigitGuides(px,region,[220,220,220]);assert.equal(guides.length,2);
    const union=new Uint8Array(m.length);
    for(const g of guides){
     assert.equal(g.space,2);assert.equal(g.root[1],146);
     for(let i=0;i<m.length;i++)if(g.mask[i]){assert(m[i]);assert(!union[i]);union[i]=1;}
    }
    assert.equal(union.reduce((a,b)=>a+b,0),30);
    // A sufficiently long source branch supports a measured interior key.
    for(const g of guides){
     const mid=walkArtDigitBendGuide(g,region);assert(mid&&mid[1]===148);
     const digit={...g,mid};
     for(const hx of [-.6,0,.6])for(const hy of [-.3,0,.3])for(const angle of [-.12,0,.12]){
      const parent={...region,dx:1,v:-.2,handDelta:[hx,hy]};
      const bend=walkArtDigitBend(digit,angle,.35,parent);if(!bend)continue;
      const [root,center,tip]=[digit.root,mid,[digit.tip.x,digit.tip.y]];
      const a=walkArtForearmOffset(parent,root[1]),b=walkArtForearmOffset(parent,center[1]),c=walkArtForearmOffset(parent,tip[1]);
      assert(Math.hypot(...bend.mid)<=.25+1e-9&&Math.hypot(...bend.tip)<=.25+1e-9);
      assert(Math.abs(Math.hypot(center[0]-root[0]+b[0]-a[0]+bend.mid[0],center[1]-root[1]+b[1]-a[1]+bend.mid[1])-Math.hypot(center[0]-root[0],center[1]-root[1]))<1e-9);
      assert(Math.abs(Math.hypot(tip[0]-center[0]+c[0]-b[0]+bend.tip[0]-bend.mid[0],tip[1]-center[1]+c[1]-b[1]+bend.tip[1]-bend.mid[1])-Math.hypot(tip[0]-center[0],tip[1]-center[1]))<1e-9);
      const plan={digit,digitDelta:bend.tip,digitBend:bend};
      assert.deepEqual(walkArtDigitOffset(plan,root[1]-1),[0,0]);
      assert.deepEqual(walkArtDigitOffset(plan,root[1]),[0,0]);
      assert.deepEqual(walkArtDigitOffset(plan,center[1]),bend.mid);
      assert.deepEqual(walkArtDigitOffset(plan,tip[1]+1),bend.tip);
      assert(walkArtDigitOffset(plan,tip[1]).every((v,i)=>Math.abs(v-bend.tip[i])<1e-9));
     }
    }

    // Joining the two narrow branches to the broad group removes eligibility.
    for(let y=146;y<=150;y++)for(let x=37;x<=46;x++)mark(x,y);
    assert.deepEqual(walkArtDigitGuides(px,region,[220,220,220]),[]);
   }
   // A narrow visible digit beside a wider group, with an actual transparent gap.
   const pixels=new Uint8ClampedArray(160*260*4),mask=new Uint8Array(160*63);
   const mark=(x,y)=>{const i=(y*160+x)*4;pixels.set([220,220,220,255],i);mask[(y-110)*160+x]=1;};
   for(let y=140;y<=145;y++)for(let x=36;x<=47;x++)mark(x,y);
   for(let y=146;y<=150;y++){for(let x=36;x<=39;x++)mark(x,y);for(let x=42;x<=47;x++)mark(x,y);}
   const digitRegion={y:110,end:173,wrist:[42,143],hand:{x:42,y:150},mask};
   const digit=walkArtDigitGuide(pixels,digitRegion,[220,220,220]);assert(digit);
   assert.equal(digit.space,2);assert.equal(digit.root[1],146);
   for(const angle of [-.12,-.06,0,.06,.12])for(const cap of [.02,.1,.4,1]){
    const d=walkArtDigitDelta(digit,angle,cap);assert(d&&Math.hypot(...d)<=Math.min(.35,cap)+1e-9);
    assert.deepEqual(walkArtDigitOffset({digit,digitDelta:d},digit.root[1]),[0,0]);
    const end=walkArtDigitOffset({digit,digitDelta:d},digit.tip.y);
    assert(Math.abs(end[0]-d[0])<1e-9&&Math.abs(end[1]-d[1])<1e-9);
    assert(Math.abs(Math.hypot(digit.tip.x+d[0]-digit.root[0],digit.tip.y+d[1]-digit.root[1])-Math.hypot(digit.tip.x-digit.root[0],digit.tip.y-digit.root[1]))<1e-9);
   }
   // A digit must preserve its length after the parent's wrist/hand warp.
   for(const hx of [-.65,-.3,0,.3,.65])for(const hy of [-.35,0,.35])
    for(const angle of [-.12,-.06,0,.06,.12])for(const cap of [.02,.1,.35,1]){
     const parent={y:110,wrist:[42,143],dx:1,v:-.2,hand:{x:42,y:150},handDelta:[hx,hy]};
     const d=walkArtDigitInheritedDelta(digit,angle,cap,parent);
     const a=walkArtForearmOffset(parent,digit.root[1]),b=walkArtForearmOffset(parent,digit.tip.y);
     const x=digit.tip.x-digit.root[0],y=digit.tip.y-digit.root[1];
     if(!d){assert(Math.abs(Math.hypot(x+b[0]-a[0],y+b[1]-a[1])-Math.hypot(x,y))>Math.min(.35,cap,(digit.space-1)*.25)-1e-9);continue;}
     assert(Math.hypot(...d)<=Math.min(.35,cap,(digit.space-1)*.25)+1e-9);
     assert(Math.abs(Math.hypot(x+b[0]-a[0]+d[0],y+b[1]-a[1]+d[1])-Math.hypot(x,y))<1e-9);
     assert.deepEqual(walkArtDigitOffset({digit,digitDelta:d},digit.root[1]),[0,0]);
    }
   for(let y=146;y<=150;y++)for(let x=40;x<=41;x++)mark(x,y);
   assert.equal(walkArtDigitGuide(pixels,digitRegion,[220,220,220]),null);
   assert.equal(walkArtRigidForearm([0,0],[0,0],1,1,2),null);
   assert.equal(walkArtRigidForearm([0,0],[0,20],NaN,1,2),null);
   fill(48,125,22,8);
   assert.deepEqual(walkArtForearmRegions(rgba,[[43,143],[111,143]],80).map(r=>r.side),[1]);
  }
  {
   // Eye motion must preserve the source outline, colors and boundary pixels.
   const pose=walkArtPose(0,k),face=walkArtFacePlan(0,k,pose),rgba=new Uint8ClampedArray(160*260*4);
   for(let i=0;i<rgba.length;i+=4){rgba.set(face.skin,i);rgba[i+3]=255;}
   assert.equal(walkArtEyePatch(rgba,k,pose),null);
   for(let y=face.y-1;y<=face.y+1;y++)for(let x=face.x-1;x<=face.x+1;x++){const i=(y*160+x)*4;rgba[i]=rgba[i+1]=rgba[i+2]=40;}
   const patch=walkArtEyePatch(rgba,k,pose);assert(patch&&patch.blinkSafe);
   assert.deepEqual(walkArtEyePixels(patch,{look:0,narrow:0,close:0}),patch.pixels);
   const shut=walkArtEyePixels(patch,{close:1});
   assertWalkPatchPalette(patch,shut,k!==0);
   const darkCount=bytes=>{let count=0;for(let i=0;i<bytes.length;i+=4)if(bytes[i]<90)count++;return count;};
   assert(darkCount(shut)<darkCount(patch.pixels));
   assert(shut[(3*patch.w+4)*4]<90);
   const unsafe={...patch,blinkSafe:false};
   assert.deepEqual(walkArtEyePixels(unsafe,{close:1}),patch.pixels);
   const tinted={...patch,pixels:new Uint8ClampedArray(patch.pixels)};
   for(let i=0;i<tinted.pixels.length;i+=4)tinted.pixels[i]=Math.min(255,tinted.pixels[i]+2);
   assertWalkPatchPalette(tinted,walkArtEyePixels(tinted,{look:.7,narrow:.4,close:.5}),true);
   const moved=walkArtEyePixels(patch,{look:.7,narrow:.4});assert(moved.some((v,i)=>v!==patch.pixels[i]));
   for(let y=0;y<patch.h;y++)for(let x=0;x<patch.w;x++){
    const i=(y*patch.w+x)*4;assert.equal(moved[i+3],255);
    if(!x||!y||x===patch.w-1||y===patch.h-1)assert.deepEqual(moved.slice(i,i+4),patch.pixels.slice(i,i+4));
   }
   rgba[((face.y-3)*160+face.x-4)*4+3]=0;assert.equal(walkArtEyePatch(rgba,k,pose),null);
   let prev=null;
   for(let f=0;f<=2200;f++){
    const m=walkArtEyeMotion(f/100,k);assert(Math.abs(m.look)<=.8&&m.narrow>=0&&m.narrow<=.6);
    if(prev)assert(Math.abs(m.look-prev.look)<.06&&Math.abs(m.narrow-prev.narrow)<.06);prev=m;
   }
   const a=walkArtEyeMotion(0,k),b=walkArtEyeMotion(22,k);assert(Math.abs(a.look-b.look)<1e-9&&Math.abs(a.narrow-b.narrow)<1e-9);
   // The brow must be a single visible stroke, not a hair edge or random dots.
   const browRgba=new Uint8ClampedArray(160*260*4);
   for(let i=0;i<browRgba.length;i+=4){browRgba.set(face.skin,i);browRgba[i+3]=255;}
   assert.equal(walkArtBrowPatch(browRgba,k,pose),null);
   const mark=(x,y)=>{const i=(y*160+x)*4;browRgba[i]=browRgba[i+1]=browRgba[i+2]=40;};
   for(let x=face.x-2;x<=face.x+2;x++)mark(x,face.y-7);
   const brow=walkArtBrowPatch(browRgba,k,pose);assert(brow);
   assert.deepEqual(walkArtBrowPixels(brow,{lift:0,tilt:0}),brow.pixels);
   for(const lift of [-.7,.7]){
    const moved=walkArtBrowPixels(brow,{lift,tilt:.16});assert(moved.some((v,i)=>v!==brow.pixels[i]));
    for(let y=0;y<brow.h;y++)for(let x=0;x<brow.w;x++){
     const i=(y*brow.w+x)*4;assert.equal(moved[i+3],255);
     if(!x||!y||x===brow.w-1||y===brow.h-1)assert.deepEqual(moved.slice(i,i+4),brow.pixels.slice(i,i+4));
     if(k!==0)assert(moved[i]===moved[i+1]&&moved[i]===moved[i+2]);
    }
   }
   mark(face.x-4,face.y-7);assert.equal(walkArtBrowPatch(browRgba,k,pose),null);
   browRgba[((face.y-10)*160+face.x-4)*4+3]=0;assert.equal(walkArtBrowPatch(browRgba,k,pose),null);
   let browPrev=null,browActive=0;
   for(let f=0;f<=2200;f++){
    const m=walkArtBrowMotion(f/100,k);assert(Math.abs(m.lift)<=.8&&Math.abs(m.tilt)<=.2);
    if(browPrev)assert(Math.abs(m.lift-browPrev.lift)<.06&&Math.abs(m.tilt-browPrev.tilt)<.03);
    if(Math.abs(m.lift)>.005)browActive++;browPrev=m;
   }
   assert(browActive>0);
   // Decimal offsets need not round identically after subtracting one period.
   const browStart=walkArtBrowMotion(0,k),browEnd=walkArtBrowMotion(22,k);
   for(const key of ['lift','tilt'])assert(Math.abs(browStart[key]-browEnd[key])<1e-12);
   const lips=new Uint8ClampedArray(160*260*4);
   for(let i=0;i<lips.length;i+=4){lips.set(face.skin,i);lips[i+3]=255;}
   assert.equal(walkArtMouthPatch(lips,k,pose),null);
   const lipMark=(x,y)=>{const i=(y*160+x)*4;lips[i]=lips[i+1]=lips[i+2]=40;};
   for(let x=face.x-8;x<=face.x-4;x++)lipMark(x,face.y+11);
   if(face.y+15<=64){
    const mouth=walkArtMouthPatch(lips,k,pose);assert(mouth);
    assert.deepEqual(walkArtMouthPixels(mouth,{curve:0}),mouth.pixels);
    for(const curve of [-.5,.5]){
     const changed=walkArtMouthPixels(mouth,{curve});assert(changed.some((v,i)=>v!==mouth.pixels[i]));
     for(let y=0;y<mouth.h;y++)for(let x=0;x<mouth.w;x++){
      const i=(y*mouth.w+x)*4;assert.equal(changed[i+3],255);
      if(!x||!y||x===mouth.w-1||y===mouth.h-1)assert.deepEqual(changed.slice(i,i+4),mouth.pixels.slice(i,i+4));
     }
    }
    for(let x=face.x-8;x<=face.x-4;x++)lipMark(x,face.y+16);
    assert.equal(walkArtMouthPatch(lips,k,pose),null);
   }
   let lipPrev=null,lipActive=0;
   for(let f=0;f<=2200;f++){
    const m=walkArtMouthMotion(f/100,k);assert(Math.abs(m.curve)<=.55);
    if(lipPrev)assert(Math.abs(m.curve-lipPrev.curve)<.04);
    if(Math.abs(m.curve)>.005)lipActive++;lipPrev=m;
   }
   assert(lipActive>0);assert(Math.abs(walkArtMouthMotion(0,k).curve-walkArtMouthMotion(22,k).curve)<1e-12);
   // Linked expression follows the same absolute clock and closed-mouth
   // event, rather than a second unrelated facial animation.
   let previous=null,linked=0;
   for(let f=0;f<=2200;f++){
    const time=f/100,expression=walkArtExpressionPlan(time,k),eyes=walkArtEyeMotion(time,k);
    assert.deepEqual(expression.mouth,walkArtMouthMotion(time,k));
    assert.equal(expression.motion.look,eyes.look);
    assert(expression.motion.narrow>=eyes.narrow&&expression.motion.narrow<=.6);
    assert(Math.abs(expression.brow.lift)<=.8&&Math.abs(expression.brow.tilt)<=.2);
    if(Math.abs(expression.mouth.curve)>.01&&expression.motion.narrow>eyes.narrow)linked++;
    if(previous){
     assert(Math.abs(expression.motion.narrow-previous.motion.narrow)<.07);
     assert(Math.abs(expression.brow.lift-previous.brow.lift)<.07);
     assert(Math.abs(expression.brow.tilt-previous.brow.tilt)<.04);
    }
    previous=expression;
   }
   assert(linked>0);
   for(const offset of [-4,0,3.7]){
    const a=walkArtExpressionPlan(0,k,offset),b=walkArtExpressionPlan(22,k,offset);
    for(const key of ['motion','brow','mouth'])for(const field of Object.keys(a[key]))assert(Math.abs(a[key][field]-b[key][field])<1e-10);
   }
   const solid=new Uint8ClampedArray(160*260*4).fill(255);
   for(let f=0;f<480;f++){
    const t=f*1.12/480,p=walkArtPose(t,k),plan=walkArtArmPlan(t,k,p,walkArtArmVisibility(solid,k,p));if(!plan)continue;
    for(const band of walkArtSleeveBands(t,k,p,walkArtBodyPlan(t,k,p))){
     const start=Math.max(band.y,plan.top),end=Math.min(band.y+band.h,plan.bottom);if(end<=start)continue;
     for(const m of walkArtArmMesh(plan,start,end)){
      const det=(1+m.sx)*(band.scaleY+m.vy)-(band.shear+m.sy)*m.vx;assert(det>.55&&det<1.6);
     }
    }
   }
  }
  {
   const make=(mode,curve,shift=0)=>{
    const rgba=new Uint8ClampedArray(160*260*4);
    for(let y=173;y<=252;y++){
     const q=curve?Math.round((252-y)*.64):0,l=35+q+shift,r=73+q+shift;
     for(const [x,end] of [[l,252],[r,mode===1?228:252]])if(y<=end)for(let u=x-5;u<=x+5;u++)rgba[(y*160+u)*4+3]=u===x-5?96:255;
    }
    return rgba;
   };
   for(const mode of [1,2])for(const curve of [false,true]){
    const rgba=make(mode,curve),pose={soles:mode===1?[35]:[35,73],support:35,ground:252};
    const v=walkArtLegRegions(rgba,pose);assert(v&&v.y===174&&v.width>=10);
    if(curve)assert((mode===1?walkArtSwingSplit(rgba,pose):walkArtFootSplit(rgba,pose))?.y!==174);
    for(let i=0;i<v.labels.length;i++){
     const alpha=rgba[(v.origin*160+i)*4+3];assert.equal(Boolean(alpha),Boolean(v.labels[i]));if(alpha)assert(v.ids.includes(v.labels[i]));
    }
    if(mode===1){
     assert(v.swing===1&&v.kneeY===194&&v.ankleY===228);
     const joints=walkArtLegJoints(rgba,v);assert(joints&&joints.knee);
     assert(joints.ankle[1]>=217&&joints.ankle[1]<=222);
     for(const knee of [[-4,-2],[0,0],[4,2]])for(const ankle of [[-4,3],[0,0],[4,-3]]){
      const p=walkArtConstrainLeg(joints,knee,ankle);assert(p&&p.weight>0&&p.weight<=1);
      const pts=[joints.root,joints.knee,joints.ankle],ds=[[0,0],p.knee,p.ankle];
      for(let i=1;i<pts.length;i++){
       const dx=pts[i][0]-pts[i-1][0],dy=pts[i][1]-pts[i-1][1],a=ds[i][0]-ds[i-1][0],b=ds[i][1]-ds[i-1][1];
       const ratio=Math.hypot(dx+a,dy+b)/Math.hypot(dx,dy);assert(ratio>=.92-1e-9&&ratio<=1.08+1e-9);assert(Math.abs(b)<=.12*dy+1e-9);
      }
     }
    }
    assert.equal(walkArtLegRegions(rgba,{...pose,support:140,soles:mode===1?[140]:[0,159]}),null);
   }
   const merged=make(1,false);for(let y=173;y<=252;y++)for(let x=30;x<=78;x++)merged[(y*160+x)*4+3]=255;
   assert.equal(walkArtLegRegions(merged,{soles:[35],support:35,ground:252}),null);
   const pixels=make(1,true),curved=walkArtLegRegions(pixels,{soles:[35],support:35,ground:252});
   curved.joints=walkArtLegJoints(pixels,curved);assert(curved.joints);
   let active=0;
   for(let f=0;f<480;f++){
    const t=f*1.12/480,pose=walkArtPose(t,k),a=walkArtSwingAdjustments(t,k,pose,curved);
    if(!a)continue;active++;assert(a.layered&&a.ankle.every(v=>Number.isFinite(v)&&Math.abs(v)<=4));
    assert.equal(a.ankleY,curved.joints.ankle[1]);assert.deepEqual(walkArtSwingOffset(a,a.y),[0,0]);
    assert.deepEqual(walkArtSwingOffset(a,a.ankleY+4),a.ankle);
   }
   assert(active>0);
  }
  let peak=0,prev=0;for(let f=0;f<=16000;f++){const b=walkArtBlink(f/1000,k);assert(b>=0&&b<=1);if(f)assert(Math.abs(b-prev)<.025);prev=b;peak=Math.max(peak,b);}assert.equal(peak,1);
 }
 // Exercise actual stock package delivery, not the engineering preview files.
 for(const [i,name] of WALK_SIXTH_ASSETS.entries()){
  const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+name+'?rev='+encodeURIComponent(preset._revision),{signal:AbortSignal.timeout(60000)});
  assert(res.ok,name);assert.equal(res.headers.get('content-type'),'image/png');
  const im=await loadImage(Buffer.from(await res.arrayBuffer()));
  assert.equal(im.width,i===4?144:960);assert.equal(im.height,i===4?4096:1040);out[name]=im;
 }
 assert(walkSixthReview(out,(w,h)=>new Canvas(w,h)),'installed bundle retains independent fallback');
 for(const [i,name] of WALK_MEN_ASSETS.entries()){
  const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+name+'?rev='+encodeURIComponent(preset._revision),{signal:AbortSignal.timeout(60000)});
  assert(res.ok,name);assert.equal(res.headers.get('content-type'),'image/webp');const im=await loadImage(Buffer.from(await res.arrayBuffer()));assert.equal(im.width,MEN[i].width);assert.equal(im.height,MEN[i].height);out[name]=im;
 }
 assert(walkMenImages(out),'installed bundle activates both new walkers');
 // Generate and inspect the actual intermediate artwork, not just the IK.
 // A rejected sequence stays on the original route; no partial sequence
 // may become active. Print the measured availability for the release log.
 let acceptedGaps=0;
 const gapContext=new Canvas(224,280).getContext('2d');
 for(const kind of [0,2,4,5])for(let half=0;half<2;half++){
  const sequence=prepareWalkGap(gapContext,walkArtImage(out,kind),kind,half);
  console.log('Walk gap '+WALK_ART_ASSETS[kind]+' half '+(half+1)+': '+(sequence?sequence.mode:'rejected'));
  if(!sequence)continue;acceptedGaps++;assert(['rig','drawn','contour','hybrid'].includes(sequence.mode));
  assert.equal(sequence.frames.size,16);
  for(const f of sequence.frames.values()){
   assert.equal(f.surface.width,160);assert.equal(f.surface.height,86);
   assert.equal(f.soles[1][1],252);
   assert(f.soles[0][1]<=252);
  }
 }
 console.log('Walk independently articulated gap sequences accepted: '+acceptedGaps+'/8');
 assert.equal(walkArtCuffPlan(0,6),null);assert.deepEqual(walkArtContactPlan(0,6),[]);assert.equal(walkArtImage({},0),null);assert.equal(walkArtPose(0,6),null);return out;
}
