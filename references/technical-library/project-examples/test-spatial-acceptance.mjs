import assert from 'node:assert/strict';
import {renderSpatial,projectCamera,spatialModes} from './spatial-raster.mjs';
import {flowParticles,cameraPose} from './motion-geometry.mjs';
let count=0;const ok=(v,m)=>{assert(v,m);count++},eq=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]),reject=f=>{try{f();return false}catch{return true}};
const points=Array.from({length:63},(_,i)=>[(i%7-3)*.31,(Math.floor(i/7)%3-1)*.47,(Math.floor(i/21)-1)*.65]);
const snapshot=JSON.stringify(points);
for(const [w,h] of [[36,20],[20,36],[24,24],[24,30],[1,1],[1,13],[13,1]]){
 for(const mode of spatialModes.F31){
  for(const t of [0,.63,2.11,7.93,8,8.63]){
   const opts={time:t,seed:9,count:12},a=renderSpatial('F31',mode,w,h,opts),b=renderSpatial('F31',mode,w,h,opts);ok(a!==b&&eq(a,b),'flow seek');ok(a.length===4*w*h&&a.every((v,i)=>i%4===3||a[i-i%4+3]||v===0),'flow output');
   for(const q of flowParticles(mode,t,12,9))ok(q.x>=0&&q.x<1&&q.y>=0&&q.y<1&&Number.isFinite(q.vx)&&Number.isFinite(q.vy),'bounded positions');
   ok(renderSpatial('F31',mode,w,h,{...opts,count:0}).every(v=>v===0),'zero count');
  }
  ok(eq(renderSpatial('F31',mode,w,h,{time:0,seed:9,count:12}),renderSpatial('F31',mode,w,h,{time:8,seed:9,count:12})),'documented reset');
 }
 for(const mode of spatialModes.F58){
  for(const t of [0,.63,2.11,4.5]){
   const opts={time:t,points,beat:.8},pose=cameraPose(mode,t,[0,0,0],.8),projected=projectCamera(pose,points,w,h),a=renderSpatial('F58',mode,w,h,opts);
   ok(a.length===w*h*4&&eq(a,renderSpatial('F58',mode,w,h,opts)),'camera seek');ok(projected.every(q=>q.z>.01&&Number.isFinite(q.x)&&Number.isFinite(q.y)),'finite projection');ok(projected.every((q,i)=>!i||q.z<=projected[i-1].z),'depth order');
  }
 }
 const pose={eye:[0,0,5],target:[0,0,0],roll:Math.PI/2};
 const q=projectCamera(pose,[[0,0,0],[1,0,0],[0,1,0],[0,0,5.2]],w,h);ok(q.length===3,'behind clipping');const c=q.find(p=>p.i===0),x=q.find(p=>p.i===1),y=q.find(p=>p.i===2);ok(Math.abs(x.x-c.x)<1e-8&&x.y>c.y&&y.x>c.x,'rolled axes');
 ok(reject(()=>projectCamera(pose,[[NaN,0,0]],w,h)),'reject invalid point');ok(reject(()=>projectCamera(pose,points,w,h,121)),'fov bound');
}
ok(JSON.stringify(points)===snapshot,'input geometry unchanged');console.log('Spatial acceptance: '+count+' assertions PASS');
