// The installed scene opts in by supplying the complete prepared image set.
// Do not infer activation from user text, flags or project JSON.
export const WALK_SIXTH_ASSETS=Object.freeze(['walk-sixth-0.png','walk-sixth-1.png','walk-sixth-2.png','walk-sixth-3.png','walk-sixth-expression.png']);
let prepared=null;
const reviews=new WeakMap();
export function walkSixthReview(images,makeCanvas){
 const refs=WALK_SIXTH_ASSETS.map(name=>Object.hasOwn(images??{},name)?images[name]:null);
 if(refs.some((im,i)=>!im||typeof im!=='object'||im.width!==(i===4?144:960)||im.height!==(i===4?4096:1040)))return null;
 const cached=reviews.get(refs[0]);
 if(cached&&cached.refs.every((im,i)=>im===refs[i]))return cached.review;
 let review=null;
 try{
  prepared??=unpackCandidateMetadata(COMPACT);
  const {model,markers,faceMeta}=prepared,face=prepareCandidateExpression(model,faceMeta,refs[4]);
  review=createCandidateReview(model,markers,refs.slice(0,4),null,makeCanvas(160,260),face,makeCanvas(24,32));
 }catch{ /* The existing identity remains the safe fallback. */ }
 reviews.set(refs[0],{refs,review});
 return review;
}
