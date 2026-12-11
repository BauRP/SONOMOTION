import assert from 'node:assert/strict';
import {forwardRig,solveTwoBone,blendRig,retargetRig,skinRig} from './skeleton-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++},near=(a,b)=>Math.abs(a-b)<=1e-7,dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),eq=(a,b)=>a.every((v,i)=>near(v,b[i]));
for(const l1 of [.01,.4,2,10])for(const l2 of [.01,.3,2,10])for(const side of [-1,1])for(let j=0;j<40;j++)for(const fraction of [0,.1,.5,1,1.3]){
 const a=j*.157,root=[.3,-.2],r=(l1+l2)*fraction,target=[root[0]+r*Math.cos(a),root[1]+r*Math.sin(a)],q=solveTwoBone(root,target,l1,l2,side),d=dist(root,target);
 ok(near(dist(q.joint,root),l1)&&near(dist(q.joint,q.end),l2),'fixed lengths');ok(near(dist(root,q.end),Math.max(Math.abs(l1-l2),Math.min(l1+l2,d))),'clamped reach');
 if(d>1e-9){const u=Math.max(Math.abs(l1-l2),Math.min(l1+l2,d))/d;ok(eq(q.end,[root[0]+(target[0]-root[0])*u,root[1]+(target[1]-root[1])*u]),'target direction');}
 ok(q.reachable===(d>=Math.abs(l1-l2)&&d<=l1+l2),'reachable');if(Math.abs(q.angles[1])>1e-8)ok(Math.sign(q.angles[1])===side,'bend');
}
const bones=[{id:'root',parent:-1,offset:[2,3],length:1},{id:'a',parent:0,offset:[1,.2],length:2},{id:'b',parent:0,offset:[.4,-.2],length:3},{id:'free',parent:-1,offset:[-3,1],length:.5}],rest=[.2,-.4,.9,-.2];
for(let j=0;j<200;j++){
 const a=j*.04,angles=[a,a*.3,-a*.2,1-a],pose=forwardRig(bones,angles),before=JSON.stringify(bones);
 ok(eq(pose[1].root,[2+Math.cos(a)-.2*Math.sin(a),3+Math.sin(a)+.2*Math.cos(a)])&&near(pose[1].angle,a+a*.3),'parent rotation');ok(eq(pose[3].root,[-3,1]),'separate root');
 const vertex={position:[2.4,3.2],weights:[{bone:0,weight:.1},{bone:1,weight:.2},{bone:2,weight:.3}]},bind=forwardRig(bones,rest),want=[0,0];
 for(const w of vertex.weights){const r=bind[w.bone],p=pose[w.bone],dx=vertex.position[0]-r.root[0],dy=vertex.position[1]-r.root[1],angle=p.angle-r.angle;want[0]+=(p.root[0]+dx*Math.cos(angle)-dy*Math.sin(angle))*w.weight/.6;want[1]+=(p.root[1]+dx*Math.sin(angle)+dy*Math.cos(angle))*w.weight/.6;}
 ok(eq(skinRig(bones,rest,angles,[vertex])[0],want),'weighted inverse bind');ok(eq(skinRig(bones,rest,rest,[vertex])[0],vertex.position),'identity');ok(before===JSON.stringify(bones),'immutable');
 const target=[{id:'b',parent:-1,offset:[0,0],length:8},{id:'unknown',parent:-1,offset:[1,1],length:1}],q=retargetRig(bones,rest,angles,target,[.1,.8]);ok(near(Math.sin(q[0]-.1),Math.sin(angles[2]-rest[2]))&&q[1]===.8,'retarget');
 const mix=blendRig(rest,angles,.5,[0,1,.5,0]);ok(mix[0]===rest[0]&&mix[3]===rest[3],'mask');ok(near(mix[1],rest[1]+.5*Math.atan2(Math.sin(angles[1]-rest[1]),Math.cos(angles[1]-rest[1]))),'shortest path');
}
console.log('Skeleton acceptance: '+n+' assertions PASS');
