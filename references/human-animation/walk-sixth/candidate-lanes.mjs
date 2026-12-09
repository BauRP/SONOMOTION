// Offline rehearsal of identity 3 in the existing scene lanes, not production.
import {candidatePose,candidateBlink,drawCandidateFrame,candidateExpressionBlend,candidateGaze,createCandidateFaceMixer} from './candidate-player.mjs';
export const candidateUnit=180/244;
export const candidateSpeed=model=>model.travel*candidateUnit/model.period;
export function candidateLane(model,markers,traffic,faceTime){
 if(traffic.kind!==3||!Number.isFinite(faceTime)||faceTime<0||!Number.isFinite(traffic.phaseTime)||traffic.phaseTime<0||!Number.isFinite(traffic.x)||!Number.isFinite(traffic.ground)||!Number.isFinite(traffic.scale)||traffic.scale<=0||Math.abs(traffic.dir)!==1)return null;
 const pose=candidatePose(model,traffic.phaseTime,17+traffic.index*97),blink=candidateBlink(faceTime,17+traffic.index*97),state=blink<.25?0:blink<.75?1:2,unit=traffic.scale*candidateUnit;
 // Match sampled displacement to raster pose while preserving lane offsets.
 const x=traffic.x+traffic.dir*unit*(pose.distance-traffic.phaseTime*model.travel/model.period),points=markers[pose.index]?.contacts;
 if(!points)return null;
 const expression=candidateExpressionBlend(faceTime,17+traffic.index*97),contacts=[];
 for(const side of ['Left','Right'])for(const key of ['heel','toe']){
  const p=points[side][key],strength=Math.max(0,Math.min(1,1-(model.floor-p[1])/3));
  if(strength>0)contacts.push({side,key,x:x-traffic.dir*(p[0]-80)*unit,y:traffic.ground+(p[1]-model.floor)*unit,strength});
 }
 return {...traffic,x,unit,pose:{...pose,blink,state,expression:expression.state,expressionWeight:expression.weight,gaze:candidateGaze(faceTime,17+traffic.index*97)},contacts};
}
export function drawCandidateLane(ctx,scratch,scratchCtx,pages,patch,lane,face=null,mixer=null){
 if(!lane||lane.alpha<=0)return;
 drawCandidateFrame(scratchCtx,pages,patch,lane.pose,face,mixer);
 ctx.save();try{
  ctx.globalAlpha*=lane.alpha;
  if(lane.blur>0)ctx.filter='blur('+lane.blur+'px)';
  ctx.translate(lane.x,lane.ground);ctx.scale(-lane.dir,1);
  ctx.drawImage(scratch,-80*lane.unit,-247*lane.unit,160*lane.unit,260*lane.unit);
 }finally{ctx.restore();}
}

export function createCandidateReview(model,markers,pages,patch,scratch,face=null,faceScratch=null){
 const sc=scratch.getContext('2d'),mixer=face&&faceScratch?createCandidateFaceMixer(face,faceScratch):null;
 if(scratch.width!==160||scratch.height!==260||!sc)throw Error('Invalid candidate scratch');
 return Object.freeze({
  unitSpeed:candidateSpeed(model),
  place:(traffic,time)=>candidateLane(model,markers,traffic,time),
  draw(ctx,lane,alpha,shadowAlpha){
   for(const q of lane.contacts){
    ctx.save();try{
     ctx.globalAlpha*=Math.max(0,Math.min(1,shadowAlpha))*q.strength*.24;
     ctx.fillStyle='#163450';ctx.beginPath();ctx.ellipse(q.x,q.y+lane.unit*.6,lane.unit*8,lane.unit*1.4,0,0,Math.PI*2);ctx.fill();
    }finally{ctx.restore();}
   }
   drawCandidateLane(ctx,scratch,sc,pages,patch,{...lane,alpha},face,mixer);
  }
 });
}
