import assert from 'node:assert/strict';
import {motionRig,gaitModes,poseModes,danceModes,characterModes} from './motion-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++},dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),near=(a,b)=>Math.abs(a-b)<1e-8;
for(const [family,modes] of [['gait',gaitModes],['pose',poseModes],['dance',danceModes],['character',characterModes]])for(const mode of modes)for(const size of [.01,.4,1,2])for(const drive of [0,.4,1])for(const id of [-3,0,7])for(let j=-10;j<=20;j++){
 const o={time:j/10,size,drive,id,origin:[2,3]},q=motionRig(family,mode,o),r=motionRig(family,mode,{...o,origin:[0,0]});
 ok(q.legs.length===2&&q.arms.length===2&&q.contacts.length===2,'rig topology');ok(near(dist(q.pelvis,q.neck),size*.42)&&near(dist(q.neck,q.head),size*.12),'torso length');
 for(const [parts,other,l1,l2] of [[q.legs,r.legs,.41,.40],[q.arms,r.arms,.27,.25]])for(let i=0;i<2;i++){const a=parts[i],b=other[i];ok(near(dist(a.root,a.joint),l1*size)&&near(dist(a.joint,a.tip),l2*size),'limb length');for(const k of ['root','joint','tip'])ok(near(a[k][0]-b[k][0],2)&&near(a[k][1]-b[k][1],3),'translation');}
 ok(Number.isFinite(q.yaw)&&q.contacts.every(x=>typeof x==='boolean'),'pose metadata');const x=q.legs[1].tip[0];q.legs[0].tip[0]=99;ok(q.legs[1].tip[0]===x,'independent legs');
}
for(const mode of gaitModes){const q=motionRig('gait',mode,{time:1});if(mode==='stop')ok(q.controls.rootSpeed===0,'stop');if(mode==='backward')ok(q.controls.rootSpeed<0,'backward');}
for(const o of [{size:0},{time:NaN},{origin:[,0]},{drive:2},{id:1.2}]){assert.throws(()=>motionRig('gait','walk',o),RangeError);n++;}
assert.throws(()=>motionRig('invalid','walk'),RangeError);n++;console.log('Motion kit: '+n+' assertions PASS');
