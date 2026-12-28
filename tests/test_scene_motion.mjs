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
 66:['shards','vapour'],67:['walker'],68:['face','atlas','eyes'],69:['torso'],72:['keys'],73:['neck','tail'],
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
 const {balletPose,balletSequence}=await import('../web/expansion_scenes.js');
 assert.equal(balletSequence.length,10);
 for(const k of [0,2,4,6]) assert.equal(new Set(balletSequence.map(p=>p.slice(k,k+2).join(','))).size,10,'distinct ballet targets '+k);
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

// Follow both shoes for the entire 30-phrase choreography. Checking only
// the lowest pixel would miss lateral sliding during weight transfer.
{
 const {neonDancePose,neonDanceSkeleton}=await import('../web/engine.js');
 const raised=[0,0],moves=new Set();
 for(let n=0;n<4320;n++){
  const pose=neonDancePose(hit,n/60),{feet}=neonDanceSkeleton(pose);
  moves.add(pose.index);
  assert(feet.some(({x,y},i)=>Math.hypot(x-[67,188][i],y-345)<1e-6),'missing supporting foot at '+n);
  feet.forEach((f,i)=>{if(f.y<344)raised[i]++;});
  if(n%2===0)assert.deepEqual(feet,neonDanceSkeleton(neonDancePose(hit,n/2/30)).feet);
 }
 assert.equal(moves.size,30);
 assert(raised.every(n=>n>0));
 console.log('Neon dancer: both legs travel, one foot planted throughout 4320 frames PASS');
}

{
 const art=await loadImage(fileURLToPath(new URL('../web/neon-hex-dj.webp',import.meta.url)));
 const cover=new Canvas(1440,960);
 function capture(t,custom=false){
  const ctx=new Canvas(640,360).getContext('2d'),draw=ctx.drawImage.bind(ctx),parts=[];
  ctx.drawImage=(im,...args)=>{
   if(im===art||im===cover){
    const {a,b,c,d,e,f}=ctx.getTransform();
    parts.push([im===art,args.length,args[0],args[1],a,b,c,d,e,f]);
   }
   return draw(im,...args);
  };
  render(ctx,{scene:'neonHex'},{artist:'',track:''},quiet,t,640,360,
    {'neon-hex-dj.webp':art,...(custom?{cover}:{})});
  return parts;
 }
 const a=capture(0),b=capture(1.45);
 assert.equal(a.length,9);
 assert.equal(new Set(a.map(p=>p.slice(2,4).join())).size,6);
 assert.deepEqual(a,capture(0));
 assert.deepEqual(a[2],b[2],'mixer must stay anchored');
 for(const i of [0,1,3,4,5,6,7,8])assert.notDeepEqual(a[i],b[i]);
 assert.deepEqual(capture(1,true).map(p=>p.slice(0,2)),[[false,4]]);
 console.log('Neon Hex: articulated DJ, stationary mixer and custom cover PASS');
}

// Follow contact points over complete movement cycles, including seek seams.
{
 const {pigmentArm,balletArm,balletPose,owlPose,hoodTilt}=await import('../web/expansion_scenes.js');
 const {audienceGesture,driftContact,coupeCamera,filmDriftShot}=await import('../web/engine.js');
 const previous=new Map();
 for(let n=0;n<=3600;n++){
  const t=n/60,pose=balletPose(t);
  if(n){
   const a=owlPose(t-1/60),b=owlPose(t);
   assert(Math.abs(b.roll-a.roll)<.004,'owl neck jerk');
   assert(Math.abs(b.nod-a.nod)<.055,'owl nod jerk');
   assert(Math.abs(hoodTilt(t)-hoodTilt(t-1/60))<.004,'hood jerk');
  }
  for(const side of [-1,1]){
   const hand=balletArm(pose,side),arm=pigmentArm(t,side);
   assert(Math.abs(Math.hypot(hand.x-hand.ex,hand.y-hand.ey)-.147*.914)<1e-10);
   assert(Math.abs(Math.hypot(hand.tx-hand.ex,hand.ty-hand.ey)-.193*.914)<1e-10);
   assert(arm.ey<0&&arm.wristY>0,'painted sleeve must intersect water');
   const last=previous.get(side);
   if(last){
    assert(Math.abs(last.contact-arm.contact)<.005,'water contact jumped');
    assert(Math.hypot(last.tx-hand.tx,last.ty-hand.ty)<.012,'glitter origin jumped');
   }
   previous.set(side,{...hand,contact:arm.contact});
   for(let i=0;i<20;i++){
    const key=i*2+(side>0?1:0)+2,g=audienceGesture(i,side,t),prev=previous.get(key);
    assert(g.bend<0,'crowd elbow flipped');
    if(prev){
     assert.equal(g.length,prev.length);
     for(const name of ['upper','bend','wrist'])assert(Math.abs(g[name]-prev[name])<.065);
    }
    previous.set(key,g);
   }
  }
 }
 for(let n=0;n<522;n++){
  const t=n/30,cam=coupeCamera(960,540,filmDriftShot(t),t);
  for(const side of [-1,1]){
   const [x,y]=cam.vehicle(-1.258,side*.83),[cx,cy]=driftContact(cam,side,0);
   assert(Math.hypot(cx-x,cy-y)<1e-7,'skid mark detached from wheel');
   assert.deepEqual(driftContact(cam,side,2),driftContact(coupeCamera(960,540,filmDriftShot(t),2*n/60),side,2));
  }
 }
 console.log('Dancer fingertips, submerged wrists, 20 spectator gestures and 11 drift shots PASS');
}

// A plume outlives the note that launched it. Check all ten variants,
// a short impulse, silence, a block boundary and seek determinism.
{
 const {smokeHistory,SMOKE_HISTORY_FRAMES}=await import('../web/engine.js');
 const data={stride:71,n:1200,frames:new Float32Array(1200*71)};
 const block=frameOffset=>({n:600,stride:71,frameOffset,
  frames:data.frames.subarray(frameOffset*71,(frameOffset+600)*71)});
 assert.deepEqual(smokeHistory(data,3),[]);
 for(const lane of [64,65,66,67]){
  data.frames.fill(0);
  data.frames[598*71+lane]=.75;
  const pulse=smokeHistory(data,10);
  assert.equal(pulse.length,1);
  assert.equal(pulse[0].strength,.75);
  assert.equal(pulse[0].k,Math.max(0,lane-65));
  const later=smokeHistory(data,11);
  assert(later[0].age>pulse[0].age);
  assert.equal(later[0].strength,pulse[0].strength);
  assert.deepEqual(smokeHistory(data,13),[]);
  assert.deepEqual(smokeHistory(data,10),pulse);
 }
 const variants=[new Set(),new Set(),new Set()];
 for(let i=0;i<900;i++)for(let k=65;k<=67;k++)data.frames[71*i+k]=.2+.1*Math.sin(i+k);
 for(let frame=600;frame<900;frame++){
  const now=smokeHistory(data,frame/60);
  assert.deepEqual(smokeHistory(block(600),(frame-600)/60,frame<600+SMOKE_HISTORY_FRAMES?block(0):null),now);
  assert(now.length<=30);
  for(const {k,j,age} of now){variants[k].add(j);assert(age>=0&&age<1);}
 }
 assert.deepEqual(variants.map(s=>s.size),[10,10,10]);
 console.log('Smoke: isolated frequencies, silence, 30 variants, seek and block seams PASS');
}

// Sample the actual silhouette, including the ends of each full-height bar.
// The stem and the stone share a transform in all four aspect ratios.
{
 const {desertStem}=await import('../web/expansion_scenes.js');
 const stone=await loadImage(fileURLToPath(new URL('../web/74-desert-resonance-stone.webp',import.meta.url)));
 const {width:w,height:h}=stone,ctx=new Canvas(w,h).getContext('2d');
 ctx.drawImage(stone,0,0);
 const pixels=ctx.getImageData(0,0,w,h).data;
 for(let j=0;j<24;j++){
  const {x,y,height}=desertStem(j,1);
  for(const offset of [-.012,0,.012])for(let q=0;q<=32;q++){
   const px=Math.floor(w*(x+offset)),py=Math.floor(h*(y+height*(q/32-.72)));
   assert(pixels[(py*w+px)*4+3]>160,'desert spectrum outside rock '+[j,px,py]);
  }
 }
 console.log('24 desert stems inside the illuminated face PASS');
}

{
 // Inspect the transformed top edge of the moving sprite, not its nominal centre.
 const {christmasLayout,CHRISTMAS_ART_ASSET,winterBarLevel}=await import('../web/engine.js');
 for(let i=0;i<64;i++){
  const bands=new Float32Array(64);bands[i]=1;
  let active=0;
  for(let j=0;j<12;j++)for(const side of [-1,1])active+=winterBarLevel(bands,j,side);
  assert.equal(active,1,'Unmapped or duplicated Christmas frequency '+i);
 }
 const art=await loadImage(fileURLToPath(new URL(CHRISTMAS_ART_ASSET,dir)));
 const preset={scene:'christmas',id:'15-christmas',texts:[],images:[],bindings:{}};
 for(const [w,h] of [[512,288],[288,512],[352,352],[320,400]]){
  const g=new Canvas(w,h).getContext('2d'),{title,subtitle}=christmasLayout(w,h);
  assert(title.y-title.h/2>0 && title.y+title.h/2<subtitle.y-subtitle.h/2);
  let top;
  const draw=g.drawImage.bind(g);
  g.drawImage=(im,...args)=>{
   if(im===art&&args[0]===585){
    const [x,y,width]=args.slice(4),{b,d,f}=g.getTransform();
    top=f+d*y+Math.min(b*x,b*(x+width));
   }
   draw(im,...args);
  };
  for(const [t,caption] of [[0,'Wish'],[2.7,'Вторая часть'],[7.93,'Жаңа жыл'],[11.96,'Вторая часть праздничной ночи']]){
   const frame=text=>{
    top=Infinity;g.reset();
    render(g,preset,{title:'Christmas',subtitle:text},hit,t,w,h,{[CHRISTMAS_ART_ASSET]:art});
    return g.getImageData(0,0,w,h).data;
   };
   const a=frame(''),b=frame(caption);
   assert(Number.isFinite(top)&&subtitle.y+subtitle.h/2<top-h*.014);
   let pixels=0,last=0;
   for(let i=0;i<a.length;i+=4){
    if(Math.abs(a[i]-b[i])<20&&Math.abs(a[i+1]-b[i+1])<20)continue;
    pixels++;last=Math.floor(i/(4*w));
   }
   assert(pixels>20&&last<top-h*.01,'Second line missing or touching Santa at '+[w,h,t]);
  }
 }
 console.log('Christmas lettering clears the moving hat in four layouts PASS');
}
