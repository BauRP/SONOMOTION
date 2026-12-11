import assert from 'node:assert/strict';
import {renderSpatial,projectCamera,spatialModes} from './spatial-raster.mjs';
let count=0;const ok=(v,m)=>{assert(v,m);count++},eq=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]),reject=f=>{try{f();return false}catch{return true}},visible=a=>a.some((v,i)=>i%4===3&&v>0);
const points=Array.from({length:75},(_,i)=>[(i%5-2)*.6,(Math.floor(i/5)%5-2)*.5,(Math.floor(i/25)-1)*.7]),snapshot=JSON.stringify(points);
for(const [w,h] of [[64,36],[36,64],[48,48],[40,50]]){
 for(const [g,modes] of Object.entries(spatialModes))for(const mode of modes){
  const opts={time:1.3,seed:3,count:32,points,target:[0,0,0],beat:.8},fn=o=>renderSpatial(g,mode,w,h,o),a=fn(opts);fn({...opts,time:2.8,seed:5,beat:.2});const b=fn(opts);
  ok(a!==b&&eq(a,b),mode+' seek');ok(a.length===w*h*4&&visible(a),g+mode+' raster');ok(a.every((v,i)=>i%4===3||a[i-i%4+3]||v===0),mode+' alpha');ok(reject(()=>fn({...opts,time:Infinity})),mode+' invalid');
  if(g==='F31'){ok(!visible(fn({...opts,count:0})),mode+' zero particles');ok(!eq(a,fn({...opts,time:2.8})),mode+' movement');ok(reject(()=>fn({...opts,count:129})),mode+' count limit');}else{ok(!visible(fn({...opts,points:[]})),mode+' no geometry');ok(reject(()=>fn({...opts,points:undefined})),mode+' actual input');}
 }
 const pose={eye:[0,0,5],target:[0,0,0],roll:0},p=projectCamera(pose,[[0,0,0],[1,0,0],[0,1,0],[0,0,6],[0,0,-2]],w,h);
 ok(p.length===4&&p[0].i===4,'depth and behind-camera clipping');const center=p.find(q=>q.i===0),right=p.find(q=>q.i===1),up=p.find(q=>q.i===2);ok(center.x===(w-1)/2&&center.y===(h-1)/2,'center');ok(right.x>center.x&&up.y<center.y,'axes');ok(reject(()=>projectCamera({...pose,target:pose.eye},points,w,h)),'invalid basis');
}
ok(JSON.stringify(points)===snapshot,'input points unchanged');
console.log('Spatial raster: '+count+' assertions PASS');
