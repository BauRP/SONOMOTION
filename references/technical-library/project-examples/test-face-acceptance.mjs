import assert from 'node:assert/strict';
import {faceRig,faceAction,faceModes} from './face-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++},near=(a,b)=>Math.abs(a-b)<1e-9;
const base={leftEye:[-1,0],rightEye:[1,0],leftPupil:[-1,0],rightPupil:[1,0],leftUpperLid:[-1,-.2],leftLowerLid:[-1,.2],rightUpperLid:[1,-.2],rightLowerLid:[1,.2],leftBrow:[-1,-.5],rightBrow:[1,-.5],nose:[0,.3],mouthLeft:[-.5,1],mouthRight:[.5,1],upperLip:[0,.95],lowerLip:[0,1.05],chin:[0,1.8]};
const map=(q,fn)=>Object.fromEntries(Object.entries(q).map(([k,p])=>[k,fn(p)]));
for(const scale of [.01,.2,1,4,20])for(const shift of [[0,0],[4,-7],[-12,8]])for(let i=0;i<=40;i++){
 const a=i/40,yaw=2*a-1,pitch=Math.sin(i),nod=Math.cos(i)*.5,opts={yaw,pitch,nod,gazeX:-yaw,gazeY:yaw,blinkLeft:a,blinkRight:1-a,browLeft:yaw,browRight:-yaw,smile:a,open:1-a,round:a};
 const neutral=map(base,p=>p.map((v,j)=>v*scale+shift[j])),raw=faceRig(neutral,opts),before=JSON.stringify(neutral),unit=faceRig(base,opts);
 for(const k of Object.keys(base))for(let j=0;j<2;j++)ok(near(raw[k][j],unit[k][j]*scale+shift[j]),'scale and translation');
 const s=2*scale,angle=(pitch+nod)*.15,ca=Math.cos(angle),sa=Math.sin(angle),[cx,cy]=neutral.nose;
 const inverse=([x,y])=>{const dx=x-cx-yaw*s*.18,dy=y-cy;return [cx+(dx*ca+dy*sa)/(1-.22*Math.abs(yaw)),cy-dx*sa+dy*ca]};
 const p=map(raw,inverse);
 for(const [side,blink,brow] of [['left',a,yaw],['right',1-a,-yaw]]){const up=neutral[side+'UpperLid'][1],low=neutral[side+'LowerLid'][1],mid=(up+low)/2;
 ok(near(p[side+'UpperLid'][1],mid-(low-up)*(1-blink)/2),'upper aperture');ok(near(p[side+'LowerLid'][1],mid+(low-up)*(1-blink)/2),'lower aperture');
 ok(p[side+'Pupil'][1]>=p[side+'UpperLid'][1]-1e-9&&p[side+'Pupil'][1]<=p[side+'LowerLid'][1]+1e-9,'pupil');
 ok(near(p[side+'Pupil'][0],neutral[side+'Pupil'][0]-yaw*s*.12),'gaze');ok(near(p[side+'Brow'][1],neutral[side+'Brow'][1]-brow*s*.12),'brow');}
 ok(near(p.mouthRight[0]-p.mouthLeft[0],scale*(1-.30*a)),'mouth width');ok(near(p.chin[1],neutral.chin[1]+(1-a)*s*.24),'jaw');ok(near(p.lowerLip[1]-p.upperLip[1],.1*scale+(1-a)*s*.235),'lip opening');
 for(const mode of faceModes){const q=faceAction(mode,neutral,{amount:a,phase:i*.23,gaze:[yaw,-yaw],viseme:[a,1-a]});ok(Object.values(q).flat().every(Number.isFinite),'mode finite');const other=faceAction(mode,neutral,{amount:a,phase:i*.23,gaze:[yaw,-yaw],viseme:[a,1-a]});ok(JSON.stringify(q)===JSON.stringify(other),'determinism');q.nose[0]=999;ok(other.nose[0]!==999,'independent');}
 ok(JSON.stringify(neutral)===before,'immutable');}
for(const opts of [{yaw:NaN},{blinkLeft:-1},{round:1.01},{nod:Infinity},{gazeX:2}]){assert.throws(()=>faceRig(base,opts),RangeError);n++;}
assert.throws(()=>faceRig({...base,leftPupil:[-1,9]}),RangeError);n++;assert.throws(()=>faceRig({...base,rightEye:[-1,0]}),RangeError);n++;assert.throws(()=>faceAction('unknown',base),RangeError);n++;
console.log('Face acceptance: '+n+' assertions PASS');
