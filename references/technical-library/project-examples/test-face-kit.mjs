import assert from 'node:assert/strict';
import {faceRig,faceAction,faceModes} from './face-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++},near=(a,b)=>Math.abs(a-b)<1e-8;
const neutral={leftEye:[-1,0],rightEye:[1,0],leftPupil:[-1,0],rightPupil:[1,0],leftUpperLid:[-1,-.2],leftLowerLid:[-1,.2],rightUpperLid:[1,-.2],rightLowerLid:[1,.2],leftBrow:[-1,-.5],rightBrow:[1,-.5],nose:[0,.3],mouthLeft:[-.5,1],mouthRight:[.5,1],upperLip:[0,.95],lowerLip:[0,1.05],chin:[0,1.8]},original=JSON.stringify(neutral);
for(let i=0;i<=100;i++){const a=i/100;for(const mode of faceModes){const q=faceAction(mode,neutral,{amount:a,phase:i*.1,gaze:[.8,-.5],viseme:[.7,.4]});ok(Object.values(q).flat().every(Number.isFinite),'finite');ok(JSON.stringify(neutral)===original,'input');if(a===0)ok(Object.keys(q).every(k=>q[k].every((v,j)=>near(v,neutral[k][j]))),'neutral');
 if(mode==='blink')ok(near(q.leftLowerLid[1]-q.leftUpperLid[1],.4*(1-a)),'lid aperture');if(mode==='brow')ok(near(q.leftBrow[1],-.5-.24*a),'brow');if(mode==='smile')ok(near(q.mouthRight[0]-q.mouthLeft[0],1+.25*a),'smile');if(mode==='jaw')ok(near(q.chin[1],1.8+.48*a),'jaw');if(mode==='sing')ok(near(q.mouthRight[0]-q.mouthLeft[0],1-.55*.4*a)&&near(q.lowerLip[1],1.05+.28*a),'viseme');}
 const q=faceRig(neutral,{blinkLeft:a,gazeY:1});ok(q.leftPupil[1]<=q.leftLowerLid[1]&&q.leftPupil[1]>=q.leftUpperLid[1]&&near(q.rightUpperLid[1],-.2),'independent eye');}
console.log('Face kit: '+n+' assertions PASS');
