// Planar facial landmark rig. Inputs are artwork landmarks and explicit animation controls.
const valid=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
const ids=['leftEye','rightEye','leftPupil','rightPupil','leftUpperLid','leftLowerLid','rightUpperLid','rightLowerLid','leftBrow','rightBrow','nose','mouthLeft','mouthRight','upperLip','lowerLip','chin'];
export const faceModes=Object.freeze(['gaze','blink','brow','smile','sing','jaw','nod']);
export function faceRig(neutral,{yaw=0,pitch=0,gazeX=0,gazeY=0,blinkLeft=0,blinkRight=0,browLeft=0,browRight=0,smile=0,open=0,round=0,nod=0}={}){
 if(!neutral||!ids.every(k=>Array.isArray(neutral[k])&&neutral[k].length===2&&Array.from(neutral[k]).every(v=>valid(v,-100,100)))||![yaw,pitch,gazeX,gazeY,browLeft,browRight,nod].every(v=>valid(v,-1,1))||![blinkLeft,blinkRight,smile,open,round].every(v=>valid(v,0,1)))throw RangeError('face rig');
 const p=Object.fromEntries(ids.map(k=>[k,neutral[k].slice()])),s=Math.hypot(p.rightEye[0]-p.leftEye[0],p.rightEye[1]-p.leftEye[1]);if(s<.0001)throw RangeError('eye separation');
 for(const [side,blink,brow] of [['left',blinkLeft,browLeft],['right',blinkRight,browRight]]){
  const up=p[side+'UpperLid'],low=p[side+'LowerLid'],pupil=p[side+'Pupil'];if(low[1]<up[1]||pupil[1]<up[1]||pupil[1]>low[1])throw RangeError('lid order');
  const mid=(up[1]+low[1])*.5;up[1]+=(mid-up[1])*blink;low[1]+=(mid-low[1])*blink;
  pupil[0]+=gazeX*s*.12;pupil[1]=Math.max(up[1],Math.min(low[1],pupil[1]+gazeY*s*.07));p[side+'Brow'][1]-=brow*s*.12;
 }
 const mx=(p.mouthLeft[0]+p.mouthRight[0])*.5;
 for(const k of ['mouthLeft','mouthRight']){p[k][0]=mx+(p[k][0]-mx)*(1+.25*smile-.55*round);p[k][1]-=smile*s*.075;}
 p.upperLip[1]-=open*s*.035;p.lowerLip[1]+=open*s*.20;p.chin[1]+=open*s*.24;
 const cx=p.nose[0],cy=p.nose[1],angle=(pitch+nod)*.15,ca=Math.cos(angle),sa=Math.sin(angle);
 for(const k of ids){const [x,y]=p[k],dx=(x-cx)*(1-.22*Math.abs(yaw)),dy=y-cy;p[k]=[cx+dx*ca-dy*sa+yaw*s*.18,cy+dx*sa+dy*ca];}
 return p;
}
export function faceAction(mode,neutral,{amount=1,phase=0,gaze=[0,0],viseme=[0,0]}={}){
 if(!faceModes.includes(mode)||!valid(amount,0,1)||!valid(phase,-1e6,1e6)||!Array.isArray(gaze)||gaze.length!==2||!Array.from(gaze).every(v=>valid(v,-1,1))||!Array.isArray(viseme)||viseme.length!==2||!Array.from(viseme).every(v=>valid(v,0,1)))throw RangeError('face action');
 return faceRig(neutral,mode==='gaze'?{yaw:gaze[0]*amount,pitch:gaze[1]*amount,gazeX:gaze[0]*amount,gazeY:gaze[1]*amount}:mode==='blink'?{blinkLeft:amount,blinkRight:amount}:mode==='brow'?{browLeft:amount,browRight:amount}:mode==='smile'?{smile:amount}:mode==='sing'?{open:viseme[0]*amount,round:viseme[1]*amount}:mode==='jaw'?{open:amount}:{nod:Math.sin(phase)*amount});
}
