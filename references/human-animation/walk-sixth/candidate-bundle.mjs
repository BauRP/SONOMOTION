import {prepareCandidate,prepareCandidateExpression} from './candidate-player.mjs';
import {createCandidateReview} from './candidate-lanes.mjs';
// Compact, prepared data only; source mocap and authoring metadata stay offline.
export const WALK_CANDIDATE_FILES=Object.freeze(['art-pass6-0.png','art-pass6-1.png','art-pass6-2.png','art-pass6-3.png','expression-pass6.png']);
export function packCandidateMetadata(base,face){
 prepareCandidate(base);
 if(face?.schema!==1||face.locations?.length!==96)throw Error('Invalid expression metadata');
 return {schema:1,period:base.period,scale:base.scale,rootTravel:base.rootTravel,rows:base.markers.map((m,i)=>[
  m.rootTravel,m.blinkPatch.x,m.blinkPatch.y,...face.locations[i],
  ...m.contacts.Left.heel,...m.contacts.Left.toe,...m.contacts.Right.heel,...m.contacts.Right.toe
 ])};
}
export function unpackCandidateMetadata(pack){
 if(pack?.schema!==1||pack.period!==1.12||!Number.isFinite(pack.scale)||pack.scale<=0||!Number.isFinite(pack.rootTravel)||pack.rootTravel<=0||!Array.isArray(pack.rows)||pack.rows.length!==96)throw Error('Invalid compact walk metadata');
 const markers=[],locations=[];
 for(const [i,r] of pack.rows.entries()){
  if(!Array.isArray(r)||r.length!==13||!r.every(Number.isFinite))throw Error('Invalid compact walk row');
  const [rootTravel,x,y,fx,fy,...c]=r;
  if(![x,y,fx,fy].every(Number.isInteger)||fx<0||fy<0||fx+24>160||fy+32>260||x<fx||y<fy||x+16>fx+24||y+16>fy+32)throw Error('Invalid face bounds');
  for(let j=0;j<8;j+=2)if(c[j]<0||c[j]>160||c[j+1]<0||c[j+1]>247.0001)throw Error('Invalid foot contact');
  markers.push({frame:i,page:Math.floor(i/24),cell:i%24,rootTravel,blinkPatch:{x,y,width:16,height:16},contacts:{Left:{heel:c.slice(0,2),toe:c.slice(2,4)},Right:{heel:c.slice(4,6),toe:c.slice(6,8)}}});
  locations.push([fx,fy]);
 }
 const model=prepareCandidate({schema:3,period:pack.period,scale:pack.scale,rootTravel:pack.rootTravel,floor:247,size:[960,1040],cell:[160,260],patchAtlas:{size:[96,512],operation:'replace'},markers,frames:markers.map((m,i)=>({frame:i,bottom:246}))});
 return {model,markers,faceMeta:{schema:1,size:[144,4096],tile:[24,32],locations}};
}
// Caller owns the trusted loader and canvas factory (browser or native).
// Nothing becomes active unless all five images and metadata succeed.
export async function loadCandidateBundle({readJSON,loadImage,makeCanvas,signal}){
 const check=()=>{if(signal?.aborted)throw Error('Candidate load cancelled');};
 check();
 const pack=await readJSON('candidate-compact.json',signal);check();
 const {model,markers,faceMeta}=unpackCandidateMetadata(pack);
 const images=await Promise.all(WALK_CANDIDATE_FILES.map(name=>loadImage(name,signal)));check();
 const pages=images.slice(0,4);
 if(pages.some(im=>im?.width!==960||im?.height!==1040))throw Error('Invalid candidate page');
 const face=prepareCandidateExpression(model,faceMeta,images[4]);
 const body=makeCanvas(160,260),faceCanvas=makeCanvas(24,32);
 check();
 // The complete expression atlas contains all blink states; the separate
 // legacy blink PNG is not needed on this path.
 return createCandidateReview(model,markers,pages,null,body,face,faceCanvas);
}
