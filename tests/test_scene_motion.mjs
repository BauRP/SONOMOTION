// Compare actual placement and sampled pixels, not whole-frame brightness.
// A spectrum change must not shift a joint, blink, or move the debris field.
import assert from 'node:assert/strict';
import {Canvas,loadImage} from 'skia-canvas';
import {fileURLToPath} from 'node:url';
import {readdirSync} from 'node:fs';
import {render,emptySignal,alienChamberMotion} from '../web/engine.js';
import {NEW_SCENES} from '../web/new_scenes.js';

const quiet=emptySignal(),hit={...emptySignal(),bass:1,beat:1,energy:1,mid:1,high:1,bands:new Float32Array(64).fill(1)};
const subjects={
 41:['person'],49:['hero'],50:['hero'],51:['hero','rocks','fragment','debris'],
 54:['hero'],55:['hero','cloak'],56:['hero','hair'],61:['hero','stem'],63:['coat','looks'],
 66:['shards','vapour'],68:['face','atlas','eyes'],69:['torso'],72:['keys'],73:['neck','tail'],
 74:['stone','atlas'],77:['rig','skirt']
};
const dir=new URL('../web/',import.meta.url);
for(const [number,watch] of Object.entries(subjects)){
 const preset=number==='41'?{scene:'alienChamber',id:'41-alien-chamber',assets:readdirSync(dir).filter(n=>n.startsWith('alien-chamber-'))}:NEW_SCENES.find(e=>e.id.startsWith(number+'-'));
 const images={},names=new Map();
 for(const name of preset.assets){
  const art=await loadImage(fileURLToPath(new URL(name,dir)));
  images[name]=art;names.set(art,name.slice((number==='41'?'alien-chamber':preset.id).length+1,-5));
 }
 function trace(t,signal){
  const draws=[],counts={},canvas=new Canvas(320,180),ctx=canvas.getContext('2d');
  const proxy=new Proxy(ctx,{get(target,key){
   if(key==='drawImage')return (a,...args)=>{
    const name=names.get(a);counts[name]=(counts[name]||0)+1;
    if(watch.includes(name)){
     const {a,b,c,d,e,f}=ctx.getTransform();
     draws.push([name,a,b,c,d,e,f,...args]);
    }
    ctx.drawImage(a,...args);
   };
   const value=target[key];return typeof value==='function'?value.bind(target):value;
  }});
  render(proxy,{scene:preset.scene,id:preset.id,texts:[],images:[],bindings:{}},{},signal,t,320,180,images);
  if(number==='72')assert((counts.atlas||0)<=3);
  return draws;
 }
 if(number==='72'){
  const rest=trace(0,quiet);let max=0;
  for(let j=0;j<120;j++){
   const now=trace(j/30,hit);
   const pressed=now.filter((draw,k)=>draw[4]>rest[k][4]+1e-6).length;
   max=Math.max(max,pressed);
  }
  assert.equal(max,3,'piano should play at most three keys');
 }
 const a=trace(1.64,quiet);
 for(const part of watch)assert(a.some(d=>d[0]===part),preset.id+' absent '+part);
 assert.deepEqual(a,trace(1.64,hit),preset.id+' movement coupled to music');
 assert.notDeepEqual(a,trace(2.93,quiet),preset.id+' motion stopped');
 console.log(preset.id,'autonomous placement PASS');
}
for(const part of ['leftArm','rightArm','torso','leftLeg','rightLeg']){
 let deviation=0;
 for(let j=1;j<=360;j++){
  const a=alienChamberMotion(j/30)[part],b=alienChamberMotion((j-1)/30)[part];
  deviation=Math.max(deviation,Math.hypot(a.dx-b.dx,a.dy-b.dy));
 }
 assert(deviation>.003&&deviation<.03,part+' contraction speed '+deviation);
}
// Sample the real socket centres rather than testing only the source bands.
for(const [w,h] of [[640,360],[360,640],[480,480],[480,600]]){
 const canvas=new Canvas(w,h),ctx=canvas.getContext('2d');
 const frame=value=>{
  const signal=emptySignal();signal.bands.fill(value,0,8);
  render(ctx,{scene:'alienChamber',id:'41-alien-chamber',texts:[],images:[],bindings:{}},{},signal,1,w,h,{});
  return ctx.getImageData(0,0,w,h).data;
 };
 const off=frame(0),low=frame(.17),high=frame(.65),full=frame(1);
 for(const side of [1,-1]){
  const lit=buf=>{
   let count=0;
   for(let y=Math.floor(.76*h);y<.89*h;y++)for(let x=0;x<w*.27;x++){
    const p=4*(y*w+(side===1?x:w-1-x));
    if(buf[p]>off[p]+45)count++;
   }
   return count;
  };
  assert(lit(low)>0&&lit(low)<lit(high)&&lit(high)<lit(full),'horizontal fill response '+w+'x'+h);
  for(const x of [.042,.25]){
   let on=false;
   for(let y=Math.floor(.76*h);y<.89*h;y++){
    const p=4*(y*w+Math.floor((side===1?x:1-x)*w));
    if(low[p]>off[p]+45)on=true;
   }
   assert.equal(on,x<.1,'lamp direction '+w+'x'+h);
  }
 }
}

// These are the joints used by the actual image layers, before viewport scaling.
{
 const {mixerRig,chromeDjPose,santaSleeve}=await import('../web/engine.js');
 const {balletPose}=await import('../web/expansion_scenes.js');
 const previous=new Map();
 let contacts=0,raised=0;
 for(let n=0;n<=3600;n++){
  const t=n/60,rig=mixerRig(t,chromeDjPose(t,quiet)),pose=balletPose(t);
  const toeX=pose.hipX-.235*.914*Math.sin(pose.thigh)-.262*.96*Math.sin(pose.shin);
  const toeY=pose.hipY+.235*.914*Math.cos(pose.thigh)+.262*.96*Math.cos(pose.shin);
  assert(Math.hypot(toeX,toeY)<1e-10,'ballet toe drift');
  assert(pose.thigh<pose.shin&&pose.shinLift<pose.lift,'knee reversed');
  if(n>0){
   const prev=previous.get('ballet');
   for(const k of ['reach','frontElbow','back','backElbow','lift','shinLift','head','torso'])
    assert(Math.abs(pose[k]-prev[k])<.035,'ballet discontinuity '+k+' at '+t);
  }
  previous.set('ballet',pose);
  for(const side of [-1,1]){
   const arm=side<0?rig.left:rig.right,tip=rig.point(side,67);
   const sleeve=santaSleeve(t,side);
   if(!arm.release){
    assert(Math.hypot(tip.x-arm.target,tip.y-549)<1e-7,'mixer contact drift at '+t);
    contacts++;
   }
   if(tip.y<160)raised++;
   if(n>0){
    const prev=previous.get(side);
    assert(Math.hypot(prev.x-tip.x,prev.y-tip.y)<20,'DJ hand discontinuity at '+t);
    for(const key of ['shoulder','bend','wrist'])
     assert(Math.abs(sleeve[key]-prev.sleeve[key])<.06,'Santa arm discontinuity at '+t);
   }
   previous.set(side,{...tip,sleeve});
   if(n%2===0){
    assert.deepEqual(tip,mixerRig(n/2/30,chromeDjPose(n/2/30,hit)).point(side,67));
    assert.deepEqual(sleeve,santaSleeve(n/2/30,side));
   }
  }
 }
 assert(contacts>1500&&raised>40);
 console.log('60s of anchored ballet, mixer and Santa gestures PASS',contacts,'contacts');
}
