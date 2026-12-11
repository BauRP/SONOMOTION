import assert from 'node:assert/strict';
import {renderMotion,motionModes} from './motion-raster.mjs';
import {musicDevice} from './physical-motion.mjs';
import {phraseFrame} from './environment-geometry.mjs';
let count=0;const ok=(v,m)=>{assert(v,m);count++},eq=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]),visible=a=>a.some((v,i)=>i%4===3&&v>0),reject=f=>{try{f();return false}catch{return true}};
const sections=[{start:0,end:2,kind:'build'},{start:2,end:4,kind:'drop'},{start:4,end:6,kind:'chorus'},{start:6,end:7,kind:'pause'}];
for(const [w,h] of [[97,55],[55,97],[63,63],[56,70]]){
 const rgba=Uint8ClampedArray.from({length:w*h*4},(_,i)=>i%4===3?(i%17?180:0):[190,70,30][i%4]),copy=rgba.slice();
 for(const [group,ms] of Object.entries(motionModes))for(const mode of ms){
  const time=group==='F05'?(mode==='reveal'?2.2:mode==='paletteMix'?4.3:1.2):mode==='strobe'?.01:1.2,opts={time,seed:7,rgba,sections,energy:.8,allowStrobe:true},fn=o=>renderMotion(group,mode,w,h,o),a=fn(opts);fn({...opts,time:time+4.4,seed:8});const b=fn(opts);
  ok(a!==b&&eq(a,b),group+mode+' seek');ok(visible(a),group+mode+' visible');ok(a.every((v,i)=>i%4===3||a[i-i%4+3]>0||v===0),mode+' alpha');ok(reject(()=>fn({...opts,time:Infinity})),mode+' invalid time');
  if(group==='F05'){const early=fn({...opts,time:0}),paused=fn({...opts,time:6.5});ok(eq(early,fn({...opts,time:0})),'start');if(['opacity','reveal'].includes(mode))ok(!visible(paused),'pause '+mode);if(mode==='particles')ok(eq(fn({...opts,energy:0}),paused),'zero energy no particles');if(mode==='paletteMix')ok(a.some((v,i)=>i%4===0&&v!==rgba[i]),'palette');ok(reject(()=>fn({...opts,sections:[{start:0,end:3,kind:'build'},{start:2,end:4,kind:'drop'}]})),'overlap');}
  if(group==='F06'){if(['vinyl','needle','cassette','reels'].includes(mode))ok(!eq(fn({...opts,time:15}),fn({...opts,time:120})),'mechanism '+mode);else ok(!eq(fn({...opts,level:0,wave:0,beat:0}),fn({...opts,level:1,wave:1,beat:1})),'audio '+mode);}
  if(group==='F16'||group==='F20'||(group==='F26'&&!['strobe'].includes(mode)))ok(!eq(a,fn({...opts,time:time+.73})),'time '+mode);
  if(mode==='strobe'){for(const value of [false,undefined,0,1,'true',{}])ok(!visible(fn({...opts,allowStrobe:value})),'explicit opt in');ok(!visible(fn({...opts,time:.2})),'off phase');}
 }
 ok(eq(rgba,copy),'source unchanged');
}
for(const k of ['cassette','reels'])for(let t=0;t<=180;t+=3){const q=musicDevice(k,t),a=musicDevice(k,0);ok(Math.abs(q.feedRadius*q.feedRadius+q.takeRadius*q.takeRadius-a.feedRadius*a.feedRadius-a.takeRadius*a.takeRadius)<1e-12,'tape conservation');ok(Math.abs(q.feedOmega*q.feedRadius-q.tapeSpeed)<1e-12&&Math.abs(q.takeOmega*q.takeRadius-q.tapeSpeed)<1e-12,'tape speed');}
for(let t=0;t<=2;t+=.05){const q=phraseFrame(t,sections,.8);ok(q.light>=0&&q.light<=.8&&q.particles>=0&&q.particles<=128,'build bounds');}
console.log('Motion kit acceptance: '+count+' assertions PASS');
