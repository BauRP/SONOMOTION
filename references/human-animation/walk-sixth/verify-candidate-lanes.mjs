import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {walkTraffic,walkLayout} from '../../../web/engine.js';
import {prepareCandidate} from './candidate-player.mjs';
import {candidateLane,candidateSpeed,drawCandidateLane} from './candidate-lanes.mjs';
const meta=JSON.parse(readFileSync(new URL('./art-pass6.json',import.meta.url),'utf8'));
function checkLanes(meta){
 const model=prepareCandidate(meta),ids=[2,6,8],sizes=[[1280,720],[1920,1080],[720,1280],[1080,1920],[720,720],[1080,1080],[864,1080],[1080,1350]];
 let checks=0,maxDrift=0,maxCorrection=0,contacts=0,wraps=0;const ok=(x,msg)=>{checks++;if(!x)throw Error('Lane check '+checks+': '+msg);};
 const pages=Array.from({length:4},(_,id)=>({id})),patch={id:4},scratch={id:5};
 for(const [w,h] of sizes)for(const id of ids){
  const lead=walkLayout(w,h).leadScale;let prev=null;
  for(let k=0;k<=1200;k++){
   const time=k/60,a=walkTraffic(w,h,time,id,lead,candidateSpeed(model)),p=candidateLane(model,meta.markers,a,time);
   ok(p.kind===3&&p.dir===a.dir&&p.alpha===a.alpha&&p.ground===a.ground,'lane');
   const correction=Math.abs(p.x-a.x)/p.unit;maxCorrection=Math.max(maxCorrection,correction);ok(correction<5,'root correction '+correction);
   ok(JSON.stringify(p)===JSON.stringify(candidateLane(model,meta.markers,a,time)),'determinism');
   if(prev){
    const delta=p.x-prev.x,wrap=Math.abs(delta)>w/2;
    if(wrap){wraps++;ok(a.alpha===0||prev.alpha===0,'wrap');}
    else{
     const u=meta.markers[prev.pose.index].contacts,v=meta.markers[p.pose.index].contacts;
     for(const side of ['Left','Right'])if(u[side].weight===1&&v[side].weight===1)for(const key of ['heel','toe']){
      const a0=prev.x-prev.dir*(u[side][key][0]-80)*prev.unit,b0=p.x-p.dir*(v[side][key][0]-80)*p.unit;
      const drift=Math.abs(a0-b0)/p.unit;maxDrift=Math.max(maxDrift,drift);ok(drift<.0003,'drift '+drift);contacts++;
     }
    }
   }
   ok(p.contacts.every(q=>q.strength>0&&q.strength<=1&&q.y<=p.ground+.0001),'floor');
   prev=p;
  }
  const a=walkTraffic(w,h,3,id,lead,candidateSpeed(model)),p=candidateLane(model,meta.markers,a,3);
  const calls=[],ctx={globalAlpha:1,save:()=>calls.push(['save']),restore:()=>calls.push(['restore']),translate:(...a)=>calls.push(['translate',...a]),scale:(...a)=>calls.push(['scale',...a]),drawImage:(...a)=>calls.push(['draw',...a])};
  const sc={clearRect:()=>{},drawImage:()=>{}};
  drawCandidateLane(ctx,scratch,sc,pages,patch,{...p,alpha:1});
  ok(calls[0][0]==='save'&&calls.at(-1)[0]==='restore','restore');ok(calls[2][1]===-p.dir,'direction');
  ok(Math.abs(calls[3][3]+247*p.unit)<1e-9,'ground');
  ok(candidateLane(model,meta.markers,{...a,kind:1},3)===null,'identity');
 }
 ok(contacts>1000&&wraps>0,'coverage');
 return {checks,maxDrift,maxCorrection,contacts,wraps};
}
const result=checkLanes(meta);assert(result.checks>100000);console.log(result);
