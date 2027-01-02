// Compare actual placement and sampled pixels, not whole-frame brightness.
// A spectrum change must not shift a joint, blink, or move the debris field.
import assert from 'node:assert/strict';
import {Canvas,loadImage} from 'skia-canvas';
import {fileURLToPath} from 'node:url';
import {readdirSync} from 'node:fs';
import {playbackRenderOptions,render,emptySignal,alienChamberMotion,dashboardRpmAt,shapeSpectrum,spectrumHistoryFrames,signalAt} from '../web/engine.js';
import {desertSheet} from '../web/expansion_scenes.js';
import {NEW_SCENES} from '../web/new_scenes.js';

{
 const data={n:64,stride:71,frames:new Float32Array(64*71),wave:new Float32Array(64*64)};
 data.frames[31*71+23]=1;
 const prior={...data,n:32},next={...data,n:32,frameOffset:32,frames:data.frames.slice(32*71)};
 const before=data.frames.slice();
 for(const scene of ['clayLofi','desertResonance','lanternLake']){
  const tail=spectrumHistoryFrames(scene);
  const value=(d,n,p)=>shapeSpectrum(signalAt(d,n/60),scene,d,n/60,p).bands[23];
  assert(value(data,31)>0&&value(data,31)<1);
  for(let n=0;n<tail;n++){
   assert.equal(value(next,n,prior),value(data,n+32));
   if(n)assert(value(next,n,prior)<value(next,n-1,prior));
  }
  assert.equal(value(next,tail-1,prior),0);
 }
 const raw=signalAt(data,31/60);
 assert.equal(shapeSpectrum(raw,'stage',data,31/60),raw);
 assert.deepEqual(data.frames,before);
 console.log('Three spectrum responses, block boundaries, read-only input PASS');
}
{
 const frames=new Float32Array(100*71);
 for(let f=30;f<50;f++)frames[f*71+65]=1;
 const source={frames,n:100,stride:71};
 const rpm=f=>dashboardRpmAt(source,f/60);
 assert.equal(rpm(29),0);
 assert(rpm(30)>0&&rpm(30)<rpm(39));
 assert(rpm(49)>rpm(50)&&rpm(50)>rpm(57)&&rpm(57)>0);
 assert.equal(rpm(90),0);
 const block={...source,frames:frames.slice(50*71),n:50,frameOffset:50};
 const prior={...source,frames:frames.slice(0,50*71),n:50};
 for(const n of [5,0,14,23,5,40])assert.equal(dashboardRpmAt(block,n/60,prior),rpm(n+50));
 console.log('RPM attack, release, seek and block boundary PASS');
}

const quiet=emptySignal(),hit={...emptySignal(),bass:1,beat:1,energy:1,mid:1,high:1,bands:new Float32Array(64).fill(1)};
const subjects={
 41:['dream'],49:['hero'],50:['hero'],51:['hero','rocks','fragment','debris'],
 54:['hero'],55:['hero','cloak'],56:['hero','hair'],61:['hero','stem'],63:['figure','sleeve'],
 66:['shards','vapour'],67:['walker'],68:['face','atlas','eyes'],69:['figure','sleeve'],70:['atlas'],72:['keys'],73:['neck','tail'],
 74:['stone','atlas'],77:['skirt']
};
const dir=new URL('../web/',import.meta.url);
for(const [number,watch] of Object.entries(subjects)){
 const preset=number==='41'?{scene:'alienChamber',id:'41-alien-chamber',assets:readdirSync(dir).filter(n=>n.startsWith('alien-chamber-')||n==='pod-dream.webp')}:NEW_SCENES.find(e=>e.id.startsWith(number+'-'));
 const images={},names=new Map();
 for(const name of preset.assets){
  const art=await loadImage(fileURLToPath(new URL(name,dir)));
  images[name]=art;names.set(art,name.slice((number==='41'?'pod':preset.id).length+1,-5));
 }
 if(number==='74'){
  // Track the actual matte-cleaned sprite sheet, not the source file.
  const src=images[preset.id+'-atlas.webp'],ctx=new Canvas(2,2).getContext('2d');
  const sheet=desertSheet(ctx,src);
  assert.notEqual(sheet,src);
  assert.equal(desertSheet(ctx,src),sheet);
  assert(sheet.getContext('2d').getImageData(450,150,1,1).data[3]>160);
  assert(sheet.getContext('2d').getImageData(302,2,1,1).data[3]<8);
  names.set(sheet,'atlas');
  names.delete(src);
 }
 // The skinned parts now arrive in a single depth-composited surface.
 // Isolate the actor, then remove each texture in turn and check pixels.
 if(['41','63','69'].includes(number)){
  const {coatActor,podActor}=await import('../web/expansion_scenes.js');
  const isolate=(time,omit)=>{
   const g=new Canvas(320,300).getContext('2d'),media={...images};
   if(omit){
    const file=Object.keys(images).find(k=>names.get(images[k])===omit);
    assert(file,omit);media[file]=new Canvas(20,20);
   }
   if(number==='41')podActor(g,media,{x:80,y:10,w:160,h:275},time);
   else coatActor(g,key=>media[preset.id+'-'+key+'.webp'],160,255,215,time,number==='69');
   return Buffer.from(g.getImageData(0,0,320,300).data);
  };
  const frame=isolate(1.64);
  assert(frame.equals(isolate(1.64)));
  assert(!frame.equals(isolate(2.93)));
  for(const part of watch)assert(!frame.equals(isolate(1.64,part)),preset.id+' absent '+part);
  const actorFrame=signal=>{
   const g=new Canvas(320,180).getContext('2d'),draw=g.drawImage.bind(g),out=[];
   g.drawImage=(im,...args)=>{
    if(im instanceof Canvas&&args.length===4&&((args[0]<0&&args[1]<0)||(number==="41"&&im.width===1225)))
     out.push(Buffer.from(im.getContext('2d').getImageData(0,0,im.width,im.height).data));
    return draw(im,...args);
   };
   render(g,{scene:preset.scene,id:preset.id,texts:[],images:[],bindings:{}},{},signal,1.64,320,180,images);
   assert(out.length>0,'Missing mesh surface '+number);return out;
  };
  assert.deepEqual(actorFrame(quiet),actorFrame(hit),preset.id+' motion follows music');
  console.log(preset.id,'mesh textures, motion and audio independence PASS');
  continue;
 }
 // Profile and ballet textures are now sampled by the mesh rasterizer.
 // Compare the projected actor pixels independently of spectrum and backdrop.
 if(['54','55','56','67'].includes(number)){
  const snapshot=(t,signal,omit)=>{
   const ctx=new Canvas(320,180).getContext('2d'),draw=ctx.drawImage.bind(ctx),frames=[];
   const media={...images};
   if(omit){
    const key=Object.keys(media).find(k=>names.get(images[k])===omit);
    const art=media[key];media[key]=new Canvas(art.width,art.height);
   }
   ctx.drawImage=(im,...args)=>{
    if(im instanceof Canvas&&args.length===4&&args[0]<0&&args[1]<0)
     frames.push(Buffer.from(im.getContext('2d').getImageData(0,0,im.width,im.height).data));
    return draw(im,...args);
   };
   render(ctx,{scene:preset.scene,id:preset.id,texts:[],images:[],bindings:{}},{},signal,t,320,180,media);
   assert(frames.length>0,preset.id+' no projected mesh');
   return {frames,full:Buffer.from(ctx.getImageData(0,0,320,180).data)};
  };
  const base=snapshot(1.64,quiet);
  for(const part of watch)assert(!base.full.equals(snapshot(1.64,quiet,part).full),preset.id+' missing '+part);
  assert.deepEqual(base.frames,snapshot(1.64,hit).frames);
  if(['55','67'].includes(number))assert.deepEqual(base.frames,snapshot(2.93,quiet).frames);
  else assert.notDeepEqual(base.frames,snapshot(2.93,quiet).frames);
  console.log(preset.id,'projected texture, movement, audio independence PASS');
  continue;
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
  if(number==='74')assert.equal(counts.atlas,10,'all ten floating rocks must be rendered');
  if(number==='72')assert((counts.atlas||0)<=3);
  return draws;
 }
 if(number==='72'){
  const {pianoTouches}=await import('../web/expansion_scenes.js');
  assert.deepEqual(pianoTouches(quiet),[]);
  const chord={...hit,bands:new Float32Array(64)};
  for(let i=0;i<7;i++){
   chord.bands[12+i*7]=1;
   assert.equal(pianoTouches(chord).length,Math.min(5,i+1));
  }
  assert.deepEqual(trace(0,chord),trace(1.94,chord));
  assert.notDeepEqual(trace(0,quiet),trace(0,chord));
  continue;
 }
 if(['77','70'].includes(number)){
  const a=trace(1.64,quiet);assert(a.length);
  assert.deepEqual(a,trace(2.93,quiet));
  if(number==='77')assert.deepEqual(a,trace(1.64,hit));
  continue;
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
 const {mixerRig,chromeDjPose,chromeDjLayout,santaSleeve}=await import('../web/engine.js');
 const {balletPose,balletSequence,balletFoot}=await import('../web/expansion_scenes.js');
 assert.equal(balletSequence.length,10);
 for(const k of [0,2,4,6]) assert.equal(new Set(balletSequence.map(p=>p.slice(k,k+2).join(','))).size,10,'distinct ballet targets '+k);
 // Verify that the wrist itself clears the shoulder during both waves.
 // Checking only shoulder rotation misses a forearm hanging down.
 for(const side of [-1,1]){
  const t=9.68-(side>0?4.73:0);
  const a=santaSleeve(t,side);
  const wristY=133*Math.cos(a.forward)*Math.cos(a.shoulder)
   +123*Math.cos(a.depth)*Math.cos(a.shoulder+a.bend);
  assert(wristY < -60,'Santa wave stays below the shoulder '+side);
 }
 const previous=new Map();
 let contacts=0,raised=0;
 for(let n=0;n<=3600;n++){
  const t=n/60,rig=mixerRig(t,chromeDjPose(t,quiet)),pose=balletPose(t);
  const toeX=pose.hipX-.235*.914*Math.sin(pose.thigh)-.262*.96*Math.sin(pose.shin);
  const toeY=pose.hipY+.235*.914*Math.cos(pose.thigh)+.262*.96*Math.cos(pose.shin);
  assert(Math.hypot(toeX,toeY)<1e-10,'ballet toe drift');
  const foot=balletFoot(pose);
  assert(foot.y<0,'free toe crossed the floor at '+t);
  assert(Math.abs(Math.hypot(foot.x-foot.kx,foot.y-foot.ky)-foot.lower*.96)<1e-9);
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
   assert(sleeve.bend>0&&sleeve.bend<Math.PI,'Santa elbow bends backwards '+t);
   assert(sleeve.forward>0&&sleeve.forward<1.1);
   assert(Math.abs(arm.hand)<1.54,'DJ wrist overflexion '+t);
   assert(tip.y<=549.000001,'hand went through mixer at '+t);
   assert(arm.length>85&&arm.length<=rig.lower,'forearm projection out of bounds');
   for(const [w,h] of [[640,360],[360,640],[480,480],[480,600]]){
    const {floor,scale}=chromeDjLayout(w,h);
    const span=Math.min(1.16*scale,w/1046);
    assert(floor+(tip.y-548)*scale>scale*22,'raised glove cropped at '+t);
    assert(Math.abs(tip.x*span)+span*22<w/2,'spread glove cropped at '+t);
   }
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
   if(im instanceof Canvas&&im!==cover&&args.length===4&&args[0]<0&&args[1]<0){
    const {a,b,c,d,e,f}=ctx.getTransform();
    const pixels=im.getContext('2d').getImageData(0,0,im.width,im.height).data;
    let filled=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i]>100)filled++;
    assert(filled>350,'empty sleeve mesh');
    parts.push(['sleeve',filled,args[0],args[1],a,b,c,d,e,f]);
   }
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
 assert.deepEqual(a,b);
 assert.deepEqual(a.map(p=>p.slice(0,2)),[[true,4]]);
 assert.deepEqual(capture(1,true).map(p=>p.slice(0,2)),[[false,4]]);
 console.log('Neon Hex: static DJ, stationary mixer and custom cover PASS');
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
   assert(Math.abs(Math.hypot(hand.wx-hand.ex,hand.wy-hand.ey)-.193*.57)<1e-10);
   assert(Math.abs(Math.hypot(hand.tx-hand.wx,hand.ty-hand.wy)-.193*.344)<1e-10);
   assert(Math.abs(hand.wrist)<.38,'wrist overflexion');
   assert(arm.ey<0&&arm.wristY>0,'painted sleeve must intersect water');
   const last=previous.get(side);
   if(last){
    assert(Math.abs(hand.wrist-last.wrist)<.012,'wrist jerk');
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

// All variants advance on an absolute clock, even without a song.
{
 const {plumePose}=await import('../web/expansion_scenes.js');
 const phases=new Set();
 for(let k=0;k<3;k++)for(let j=0;j<10;j++){
  assert.equal(plumePose(0,k,j).age,0,'Pre-aged smoke at startup');
  const a=plumePose(3,k,j),b=plumePose(3.6,k,j);
  assert.deepEqual(a,plumePose(3,k,j));
  assert(a.age>=0&&a.age<1&&a.strength>.8);
  assert(b.age+b.cycle>a.age+a.cycle);
  phases.add(a.age);
 }
 assert.equal(phases.size,30);
 console.log('30 continuous plume phases, independent of audio PASS');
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
   // Scan non-transparent projected pixels, including rotation of the hat.
   if(im instanceof Canvas&&args.length===4&&args[0]<0&&args[1]<0){
    const [x,y,width,height]=args,{b,d,f}=g.getTransform();
    const pixels=im.getContext('2d').getImageData(0,0,im.width,im.height).data;
    for(let j=0;j<pixels.length;j+=4)if(pixels[j+3]>32){
     const k=j/4;
     top=Math.min(top,f+d*(y+height*Math.floor(k/im.width)/im.height)+b*(x+width*(k%im.width)/im.width));
    }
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

{
 const {stepPose,discharge}=await import('../web/expansion_scenes.js');
 const {speakerBurstAt,thunderStrike,thunderLayout}=await import('../web/engine.js');
 const gap=(a,b)=>Math.hypot(...a.map((x,j)=>x-b[j]));
 for(let n=0;n<1800;n++){
  const feet=[-1,1].map(side=>stepPose(n/60,side));
  for(const {hip,knee,heel} of feet){
   assert(Math.abs(gap(hip,knee)-.565)<1e-7);
   assert(Math.abs(gap(knee,heel)-.480)<1e-7);
  }
  assert(feet.some(f=>f.heel[1]===-.123));
 }
 const data={n:120,stride:71,frames:new Float32Array(120*71)};
 for(let i=0;i<120;i++)for(const ch of [66,67,68,69,70])data.frames[i*71+ch]=1;
 for(let i=0;i<120;i++)assert.equal(speakerBurstAt(data,i/60),null);
 for(let i=51;i<89;i++)data.frames[i*71+65]=.81;
 const block={...data,n:60,frameOffset:60,frames:data.frames.slice(60*71)};
 assert(speakerBurstAt(data,1));
 assert.deepEqual(speakerBurstAt(block,0,{...data,n:60}),speakerBurstAt(data,1));
 for(const i of [50,77,89,100])assert.equal(speakerBurstAt(data,i/60),null);
 assert.equal(new Set(Array.from({length:15},(_,i)=>JSON.stringify(discharge([0,0],[1,1],i)))).size,15);
 const strikes=Array.from({length:500},(_,id)=>thunderStrike(thunderLayout(960,540),{id,strength:.9}));
 assert.equal(new Set(strikes.map(s=>s.variant)).size,20);
 for(const q of strikes){
  assert(q.letters.length===1||q.letters.length===2&&Math.abs(q.letters[0]-q.letters[1])===1);
  q.contacts.forEach((p,i)=>assert.deepEqual(q.segments[i].at(-1),p));
 }
 console.log('Fixed 3D lengths, planted feet, bass gate, 20 strike routes PASS');
}

{
 const {danceArm}=await import('../web/expansion_scenes.js');
 const norm=a=>Math.hypot(...a);
 for(const kind of ['santa','dance','live'])for(const side of [-1,1]){
  let previous=null;
  for(let i=0;i<1800;i++){
   const [root,elbow,hand]=danceArm(kind,i/60*1.55,side,[0,0]);
   const upper=elbow.map((v,j)=>v-root[j]),lower=hand.map((v,j)=>v-elbow[j]);
   assert(Math.abs(norm(upper)-(kind==='dance'?.369:.342))<1e-7);
   assert(Math.abs(norm(lower)-(kind==='dance'?.461:.456))<1e-7);
   const bend=Math.acos(upper.reduce((s,v,j)=>s+v*lower[j],0)/(norm(upper)*norm(lower)));
   assert(bend>0&&bend<2.35);
   if(previous)assert(norm(hand.map((v,j)=>v-previous[j]))<.09);
   previous=hand;
  }
 }
 console.log('Arm lengths and hinge angles, 10800 poses PASS');
}

{
 const {danceArm}=await import('../web/expansion_scenes.js');
 for(const side of [-1,1])for(let j=0;j<=100;j++){
  const beat=2.85+1.85*j/100+(side>0?6:0);
  const phase=Math.PI*beat,roll=.064*Math.cos(phase-.56)+.027*Math.sin(phase*.5);
  const root=[.089*Math.cos(phase)+side*.255*Math.cos(roll)+.55*Math.sin(roll),
   .039*Math.sin(2*phase-.5)-.55*Math.cos(roll)+side*.255*Math.sin(roll)];
  const [, ,hand]=danceArm('live',beat,side,root);
  const u=j/100;
  const target=[side*(.45+.046*(side>0?-1:1)*(2*u*u*(3-2*u)-1)),-.125,.49];
  assert(hand.every((v,i)=>Math.abs(v-target[i])<1e-6),'Mixer contact drift');
 }
 console.log('DJ mixer locked in three axes PASS');
}

{
 const {podPose}=await import('../web/expansion_scenes.js');
 const lengths=[['hip','knee',81],['knee','toe',99],['shoulder','elbow',45],['elbow','wrist',34],['wrist','fingers',22]];
 const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 for(const side of [-1,1]){
  let previous=podPose(0,side);
  for(let i=1;i<=3600;i++){
   const pose=podPose(i/60,side);
   for(const [a,b,d] of lengths){
    assert(Math.abs(distance(pose[a],pose[b])-d)<1e-7);
    assert(distance(pose[b],previous[b])<6,'Abrupt movement of '+b);
   }
   previous=pose;
  }
 }
 console.log('60 seconds of fixed underwater limbs PASS');
}

{
 const {stepPose,spectatorPose,spectatorArm}=await import('../web/expansion_scenes.js');
 const gap=(a,b)=>Math.hypot(...a.map((v,j)=>v-b[j]));
 const audience=new Set();
 for(let i=0;i<20;i++){
  const poses=[];
  for(const side of [-1,1]){
   let previous;
   const lengths=[];
   for(let n=0;n<720;n++){
    const t=n/60,pose=spectatorPose(i,t);
    if(side===1&&n%120===0)poses.push(pose.head.toFixed(3));
    const {shoulder,elbow,wrist,tip}=spectatorArm(i,side,t);
    const points=[shoulder,elbow,wrist,tip];
    for(let j=0;j<3;j++){
     const length=gap(points[j],points[j+1]);
     if(!n)lengths.push(length);
     assert(Math.abs(length-lengths[j])<1e-7,'Audience limb length drift');
    }
    if(previous)assert(gap(previous,tip)<.11,'Audience hand discontinuity');
    previous=tip;
   }
  }
  assert(new Set(poses).size>1);
  audience.add(poses.join('/'));
 }
 assert.equal(audience.size,20);
 for(const side of [-1,1]){
  let previous;
  const plants=new Set();
  for(let n=0;n<=1800;n++){
   const foot=stepPose(n/60,side);
   if(!foot.lift){
    plants.add(foot.heel[0].toFixed(3));
    if(previous&&!previous.lift)assert(gap(foot.heel,previous.heel)<1e-8,'Sliding support foot');
   }
   if(previous)assert(gap(foot.heel,previous.heel)<.03,'Jump in foot position');
   previous=foot;
  }
  assert(plants.size>=4,'Insufficient floor travel');
  assert(gap(stepPose(0,side).heel,stepPose(16/1.55,side).heel)<1e-8);
 }
 console.log('20 independent spectators and 16-count planted step PASS');
}

{
 const {choreographyTime}=await import('../web/engine.js');
 const {mixerPose,danceArm}=await import('../web/expansion_scenes.js');
 const tempo=p=>({confidence:.93,periodFrames:p});
 for(const [scene,base] of [['santaBeat',1.44],['cyanCrowd',1.32],['neonDance',1.55]]){
  const song={n:3600,tempo:tempo(30),firstBeatFrame:12};
  const clock=t=>choreographyTime(song,t,scene)*base;
  for(const t of [10.2,1.2,22.2,10.2,.2])assert(Math.abs(clock(t)-Math.round(clock(t)))<1e-9);
  assert(Math.abs(clock(31)-clock(1)-60)<1e-9);
  const changes={n:3600,tempoSections:{sectionFrames:1200,sections:[tempo(36),tempo(24),null]}};
  let last=0;
  for(let i=1;i<3600;i++){
   const now=choreographyTime(changes,i/60,scene);
   assert(now>last&&now-last<.025);
   if(i>2400)assert(Math.abs(now-last-1/60)<1e-10);
   last=now;
  }
  assert.equal(choreographyTime({n:300,tempo:{confidence:.3,periodFrames:30}},3,scene),3);
 }
 for(const side of [-1,1]){
  let last;
  for(let i=0;i<4800;i++){
   const beat=i/100,pose=mixerPose(beat,side);
   if(last&&pose.hold<1&&last.hold<1)assert.equal(last.x,pose.x);
   if(pose.hold===1){
    const phase=Math.PI*beat,roll=.064*Math.cos(phase-.56)+.027*Math.sin(phase*.5);
    const root=[.089*Math.cos(phase)+side*.272*Math.cos(roll)+.413*Math.sin(roll),
     .039*Math.sin(phase*2-.5)-.413*Math.cos(roll)+side*.272*Math.sin(roll)];
    const hand=danceArm('live',beat,side,root)[2];
    assert(Math.hypot(hand[0]-pose.x,hand[1]-pose.y,hand[2]-pose.z)<1e-7);
   }
   last=pose;
  }
 }
 console.log('Three tempo clocks, seeks, half-time, DJ slider travel and hold PASS');
}

{
 const {podHair}=await import('../web/expansion_scenes.js');
 for(let j=0;j<3;j++){
  let last;
  for(let i=0;i<3600;i++){
   const points=podHair(i/60,j);
   assert.deepEqual(points[0],[0,0]);
   for(let k=1;k<=24;k++){
    const [x,y]=points[k],[a,b]=points[k-1];
    assert(x>a&&Math.abs(Math.hypot(x-a,y-b)-58/24)<1e-9);
   }
   if(last)assert(Math.hypot(points[24][0]-last[0],points[24][1]-last[1])<2);
   last=points[24];
  }
 }
 console.log('Three submerged locks, fixed roots and arc lengths, 60 seconds PASS');
}

{
 const {wristPose,stepPose,danceArm,mixerPose,coatArm,paintContact}=await import('../web/expansion_scenes.js');
 const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 for(const side of [-1,1]){
  for(const kind of ['dance','santa','live','paint','wander']){
   let lengths,previous,deflection=0;
   for(let n=0;n<3600;n++){
    const t=n/60,coat=kind==='paint'||kind==='wander',beat=t*(coat?.48:1.7);
    const [,elbow,end]=coat?coatArm(t,side,kind==='paint'):danceArm(kind,beat,side,[.27*side,-.41]);
    const {pivot,tip}=wristPose(kind,beat,side,elbow,end);
    const samples=[distance(elbow,pivot),distance(pivot,tip)];
    lengths??=samples;
    assert(distance(samples,lengths)<1e-9,'Changing wrist lengths: '+kind);
    if(previous)assert(distance(previous,tip)<.11,'Discontinuous hand: '+kind);
    const angle=2*Math.asin(distance(tip,end)/(2*samples[1]));
    assert(angle<.44);
    deflection=Math.max(deflection,angle);
    previous=tip;
    if(kind==='live'&&mixerPose(beat,side).hold===1)assert(distance(tip,end)<1e-9);
    if(kind==='paint'){
     assert(elbow[1]<-.012&&pivot[1]>-.012);
     const f=(-.012-elbow[1])/(pivot[1]-elbow[1]);
     assert(Math.abs(paintContact(t,side)-elbow[0]-(pivot[0]-elbow[0])*f)<1e-9);
    }
   }
   assert(deflection>.12);
  }
  let prior;
  for(let n=0;n<3600;n++){
   const pose=stepPose(n/60,side);
   assert(Math.abs(distance(pose.heel,pose.sole)-.123)<1e-10);
   assert(pose.sole[1]<=1e-10);
   if(!pose.lift){
    assert(Math.abs(pose.sole[1])<1e-10);
    if(prior&&!prior.lift)assert(distance(prior.sole,pose.sole)<1e-9);
   }
   prior=pose;
  }
 }
 console.log('36000 articulated hands, submerged contacts and 7200 boot poses PASS');
}

// The slow-playback surface may be smaller, but must not leak into
// snapshots or offline frames, even after switching scenes and seeking.
{
 const canvas=new Canvas(960,540),ctx=canvas.getContext('2d');
 const signal={...emptySignal(),bass:.52,high:.41,mid:.64,energy:.36,bands:new Float32Array(64).fill(.53)};
 const assets={
  cyanCrowd:/^(cyan-crowd-|live-)/,santaBeat:/^santa-/,alienChamber:/^(alien-chamber-|pod-)/,
  neonDance:/^(dance-|neon-dance-)/,neonWanderer:/^63-neon-wanderer-/,
  pigmentTide:/^69-pigment-tide-/,smokeCircle:/^70-smoke-circle-/
 };
 for(const [scene,pattern] of Object.entries(assets)){
  const preset=NEW_SCENES.find(e=>e.scene===scene)??{scene,texts:[],images:[],bindings:{}};
  const media={};
  for(const name of readdirSync(dir).filter(n=>pattern.test(n)&&n.endsWith('.webp')))
   media[name]=await loadImage(fileURLToPath(new URL(name,dir)));
  const frame=(t,options)=>{
   ctx.reset();render(ctx,preset,{},signal,t,960,540,media,options);
   return Buffer.from(ctx.getImageData(0,0,960,540).data);
  };
  if(['santaBeat','neonDance'].includes(scene)){
   const still=frame(.33,{});
   signal.choreographyTime=2.47;
   assert(still.equals(frame(.33,{})),scene+' performer still visible');
   delete signal.choreographyTime;
  }
  const full=frame(1.83,{}),low=playbackRenderOptions(false,false,2),small=frame(1.83,low);
  if(['cyanCrowd','alienChamber','pigmentTide','neonWanderer'].includes(scene))
   assert(!full.equals(small),scene+' reduced path inactive');
  if(scene==='neonDance')assert(small.equals(frame(3.37,low)),'City must stay still for identical input');
  else assert(!small.equals(frame(3.37,low)),scene+' stalled during reduced playback');
  assert(small.equals(frame(1.83,low)),scene+' reduced seek mismatch');
  assert(full.equals(frame(1.83,{adaptiveTier:2})),scene+' export quality changed');
  assert(full.equals(frame(1.83,playbackRenderOptions(true,false,2))),scene+' paused frame quality changed');
  assert(full.equals(frame(1.83,playbackRenderOptions(false,true,2))),scene+' snapshot quality changed');
 }
 console.log('Seven adaptive scenes: seek, pause and export isolation PASS');
}

{
 const {avatarSpectatorPose}=await import('../web/engine.js');
 const span=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 for(let id=0;id<8;id++){
  const start=avatarSpectatorPose(0,id);
  for(let j=0;j<720;j++){
   const pose=avatarSpectatorPose(j/60,id,(j%60)/59);
   assert.equal(pose.limbs.length,2);
   for(const [i,{hip,knee,ankle,shoulder,elbow,hand}] of pose.limbs.entries()){
    assert.deepEqual(ankle,start.limbs[i].ankle);
    for(const [a,b,n] of [[hip,knee,38],[knee,ankle,37],[shoulder,elbow,24],[elbow,hand,23]])
     assert(Math.abs(span(a,b)-n)<1e-8);
   }
  }
  assert.deepEqual(avatarSpectatorPose(0,id),start);
 }
 console.log('Avatar crowd: 5760 poses, ankles and arm/leg lengths PASS');
}

// Preview40: the rig passed sub-millisecond continuity checks but the
// hip still snapped during weight transfer at ordinary playback speed.
{
 const {walkRigPose}=await import('../web/walk_rig.js');
 for(let kind=0;kind<8;kind++){
  let previous,velocity;
  for(let frame=0;frame<600;frame++){
   const pose=walkRigPose(kind,frame/30);
   const row=[pose.head.pivot[1],pose.pelvis[1],...pose.legs.map(l=>l.knee[0])];
   if(previous){
    const delta=row.map((v,i)=>v-previous[i]);
    if(velocity)for(let j=0;j<row.length;j++)
     assert(Math.abs(delta[j]-velocity[j])<(j<2?.55:5.2),'30 fps impulse '+[kind,frame,j]);
    velocity=delta;
   }
   previous=row;
  }
 }
 console.log('30 fps head, pelvis and knees, eight walking cycles PASS');
}
// Reproduce the 0.6 s bass decay from the rejected video. Include exact
// beat boundaries and the toe correction used by the paint pass.
{
 const {filmDollPose,filmDollFallback,filmDollSkeleton}=await import('../web/engine.js');
 for(const fps of [30,60]){
  let last;
  for(let frame=0;frame<fps*12;frame++){
   const t=frame/fps,bass=Math.exp(-6*(frame%(fps*.6))/fps);
   const event=filmDollFallback({bass},t)[1];
   const p=filmDollSkeleton(1,filmDollPose(1,event));
   const wrists=['arm02','arm12'].map(k=>p.parts[k].at.map((x,i)=>x+(i?p.shift:p.travel)));
   if(last)for(let i=0;i<2;i++)
    assert(Math.hypot(...wrists[i].map((v,j)=>v-last[i][j]))<680/fps,'doll wrist reset '+[fps,frame]);
   last=wrists;
  }
 }
 console.log('Preview40 beat decay at 30 and 60 fps PASS');
}

// Preview42, screenshots 45, 47 and 48. Check motion between keyframes.
{
 const {mixerFingers}=await import('../web/engine.js');
 const {balletArm,balletPose,podActor}=await import('../web/expansion_scenes.js');
 for(const side of [-1,1]){
  const spread=[0,0,0,0,0];
  let previous;
  for(let n=0;n<=3600;n++){
   const t=n/60,p=balletArm(balletPose(t),side);
   assert(side*(p.a-p.b)>.07&&side*(p.a-p.b)<.95,'inverted elbow at '+t);
   const fingers=mixerFingers(t,side,0);
   for(const [i,f] of fingers.entries()){
    assert(f.base>=0&&f.base+f.tip<Math.PI/2);
    if(previous)spread[i]+=Math.abs(f.tip-previous[i].tip);
   }
   previous=fingers;
  }
  assert(spread.every(d=>d>1),'all five fingers must move');
 }
 const media={'pod-dream.webp':await loadImage(fileURLToPath(new URL('pod-dream.webp',dir)))};
 const snapshot=t=>{
  const g=new Canvas(400,500).getContext('2d');
  podActor(g,media,{x:0,y:0,w:400,h:500},t);
  return [g.getImageData(0,0,400,186),g.getImageData(0,192,400,308)].map(x=>Buffer.from(x.data));
 };
 const [hair,body]=snapshot(0),[nextHair,nextBody]=snapshot(1.25);
 assert(!hair.equals(nextHair),'tips frozen');
 assert(body.equals(nextBody),'motion leaked into knees or hands');
 console.log('Mirrored elbow limits, glove flexion, hair-only motion PASS');
}

// Preview43: rotating the palm or curling a finger must preserve the three
// phalanx lengths. Include the view-axis singularity and both hands.
{
 const {handJoints}=await import('../web/expansion_scenes.js');
 const w=[.03,-.08,.07];
 for(const side of [-1,1]){
  let previous;
  for(let i=0;i<=180;i++){
   const a=i*Math.PI/180;
   const tip=[w[0]+.18*Math.cos(a),w[1],w[2]+.18*Math.sin(a)];
   const fingers=handJoints(w,tip,side,.32+.24*Math.cos(2*a),.4);
   assert.equal(fingers.length,5);
   const lengths=fingers.flatMap(chain=>chain.slice(1).map((pt,j)=>
    Math.hypot(...pt.map((x,k)=>x-chain[j][k]))));
   assert(lengths.length===15&&lengths.every(v=>v>0));
   if(previous)assert(lengths.every((v,j)=>Math.abs(v-previous[j])<1e-8));
   previous=lengths;
  }
 }
 console.log('Five articulated digits per hand, invariant segment lengths PASS');
}
{
 const {palmFrame,handJoints,danceArm,mixerPose}=await import('../web/expansion_scenes.js');
 const {mixerPalm}=await import('../web/engine.js');
 const w=[0,0,0],elbow=[-.28,0,-.65],dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
 for(const side of [-1,1]){
  let last;
  for(let i=-90;i<=90;i++){
   const a=i*Math.PI/900,t=[Math.sin(a),0,Math.cos(a)];
   const frame=palmFrame(w,t,elbow,side*.5*Math.sin(a));
   const {normal,lateral}=frame;
   for(const axis of [normal,lateral]){
    assert(Math.abs(dot(axis,axis)-1)<1e-9);
    assert(Math.abs(dot(axis,t))<1e-9);
   }
   assert(Math.abs(dot(normal,lateral))<1e-9);
   const hand=handJoints(w,t,side,.25,2,frame).flat();
   if(last)hand.forEach((p,j)=>assert(Math.hypot(...p.map((x,k)=>x-last[j][k]))<.006));
   last=hand;
  }
  for(let i=0;i<960;i++){
   const t=i/60;
   const {width,shear}=mixerPalm(t,side,0);
   assert(width===1&&shear===0);
   const free=mixerPalm(t,side,1);
   assert(free.width>.7&&free.width<=1&&Math.abs(free.shear)<.1);
   const {hold,x,y,z}=mixerPose(t,side);
   if(hold===1){
    const tip=danceArm('live',t,side,[side*.232,-.564,side*.013*Math.cos(t)])[2];
    assert(Math.hypot(tip[0]-x,tip[1]-y,tip[2]-z)<1e-8);
   }
  }
 }
 console.log('Palm continuity across camera axis, glove release and mixer contact under torso turn PASS');
}
{
 const {audienceFinger,submergedLock,coatArm,jacketPose}=await import('../web/expansion_scenes.js');
 for(const cell of [1,3])for(let digit=0;digit<(cell===1?5:1);digit++){
  const lengths=[],base=audienceFinger(cell,digit,0).chain;
  let travel=0;
  for(let n=0;n<480;n++){
   const {chain}=audienceFinger(cell,digit,n/60);
   assert.equal(chain.length,cell===1&&digit===0?3:4);
   assert(chain[0].equals(base[0]));
   for(let j=1;j<chain.length;j++){
    const len=chain[j].distanceTo(chain[j-1]);
    lengths[j]??=len;
    assert(Math.abs(lengths[j]-len)<1e-8&&len>0);
   }
   travel=Math.max(travel,chain.at(-1).distanceTo(base.at(-1)));
  }
  assert(travel>3,'finger frozen');
 }
 for(let i=0;i<3600;i++){
  const t=i/60,lock=submergedLock(t);
  assert.deepEqual(lock[5],[625,0,0]);
  assert(lock.at(-1)[0]<1060);
  for(let j=1;j<lock.length;j++){
   const d=lock[j].map((v,k)=>v-lock[j-1][k]);
   assert(d[0]>0&&Math.abs(Math.hypot(...d)-15)<1e-8);
  }
  const {yaw,sway}=jacketPose(t);
  for(const paint of [false,true])for(const side of [-1,1]){
   const [x,y,z]=coatArm(t,side,paint)[0];
   const lateral=x*Math.cos(sway)+y*Math.sin(sway);
   assert(Math.abs(-x*Math.sin(sway)+y*Math.cos(sway)+.565)<1e-9);
   assert(Math.abs(lateral*Math.cos(.35*yaw)+z*Math.sin(.35*yaw)-side*(paint?.276:.275))<1e-9);
   assert(Math.abs(z*Math.cos(.35*yaw)-lateral*Math.sin(.35*yaw))<1e-9);
  }
 }
 console.log('Audience digits, submerged arc length, 14400 jacket socket positions PASS');
}
{
 const {hexControl,hexDigits,lakeBoot,winterPose,avatarSpectatorPose,avatarCrowdPlan}=await import('../web/engine.js');
 const {portraitLock,samuraiPose}=await import('../web/new_scenes.js');
 const {rainRig,umbrellaAt}=await import('../web/expansion_scenes.js');
 assert.equal(avatarCrowdPlan.filter(p=>p.x<.5).length,4);
 let presses=0;
 for(let frame=0;frame<3600;frame++){
  const t=frame/60;
  const rig=rainRig(t);
  const grip=rig(.183,.869);assert(Math.hypot(grip[0]-umbrellaAt(t).lean,grip[1],grip[2])<1e-9);
  const actor=samuraiPose(t,300,450);
  for(const [f,u] of [[.475,.916],[.73,.943],[.96,.95],[.97,.49]]){
   assert(Math.hypot(...actor(f,u))<1e-8);
  }
  for(const u of [.21,.69])assert(Math.hypot(...rig(.958,u))<1e-8);
  assert(Math.abs(winterPose(t).pendulum)<.22);
  for(const side of [-1,1]){
   const {sx,sy,x,y,press,upper:a,lower:b,hand:h}=hexControl(t,side);
   const dx=47*Math.sin(a)+43*Math.sin(a+b)+22*Math.sin(a+b+h);
   const dy=47*Math.cos(a)+43*Math.cos(a+b)+22*Math.cos(a+b+h);
   assert(Math.hypot(sx+dx-x,sy+dy-y)<1e-8&&side*b<0);
   const [touch,free]=hexDigits(t,side,press);
   assert([...touch,...free].every(x=>x>0&&x<=1));
   if(press===1){assert.equal(y,82);assert.deepEqual(touch,[1,1]);assert(free[1]<.8);presses++;}
   if(!press)assert(touch[1]<.6);
   const boot=lakeBoot(t,side<0?0:1,Math.sin(t)*.4);
   assert(Math.hypot(...boot(.81,.355))<1e-10);
   const [x1,y1]=boot(.94,.88),[x2,y2]=boot(.94,.21);
   assert(Math.abs(Math.hypot(x1-x2+.67*.263,y1-y2)-.67*.263)<1e-9);
  }
  const pose=avatarSpectatorPose(t,frame%8,.7);
  for(const {hand,tip} of pose.limbs)assert(Math.abs(Math.hypot(hand[0]-tip[0],hand[1]-tip[1])-8)<1e-9);
  for(const [id,period] of [[1,11.7],[2,9.7],[3,11.7],[4,9.7]]){
   const path=portraitLock(t,id,period);
   assert.deepEqual(path[0],[0,0,0]);
   for(let j=1;j<path.length;j++){
    const d=path[j].map((v,k)=>v-path[j-1][k]);
    assert(d[0]>0&&Math.abs(Math.hypot(...d)-1/24)<1e-9);
   }
  }
 }
 assert(presses>1500);
 console.log('Preview47: eight scenes, wrist, ankle, hair, prop anchors and '+presses+' mixer contacts PASS');
}
{
 const {neonHexLayout}=await import('../web/engine.js');
 for(const [w,h] of [[640,360],[360,640],[480,480],[480,600]]){
  const l=neonHexLayout(w,h);
  assert(l.kx*1082>=w-1e-8&&Math.abs(l.ky*604-h)<1e-8);
  assert(l.r<.26*w&&l.cy+l.r<l.track.y-l.track.h/2);
  for(const box of [l.artist,l.track]){
   assert(box.x-box.w/2>=0&&box.x+box.w/2<=w&&box.y+box.h/2<=h);
  }
  const ctx=new Canvas(w,h).getContext('2d');
  render(ctx,{scene:'neonHex'},{artist:'',track:''},emptySignal(),1,w,h,{});
  for(const y of [Math.round(h*.04),Math.round(h*.94)]){
   const strip=ctx.getImageData(0,y,w,2).data;
   assert(strip.some((v,k)=>k%4!==3&&v>54),'empty tunnel margin '+[w,h,y]);
  }
 }
 console.log('Neon Hex: full frame and caption clearance in four formats PASS');
}

{
 const {submergedLock,hairSpans}=await import('../web/expansion_scenes.js');
 let strips=0,merged=0;
 for(let n=0;n<600;n++){
  const path=submergedLock(n/60);
  for(const scale of [.18,.35,.75,1.5]){
   const spans=hairSpans(path,scale);
   let at=0;
   for(const [i,j] of spans){
    assert.equal(i,at);
    assert(j>i&&j<=i+6);
    for(let k=i+1;k<j;k++){
     const u=(k-i)/(j-i);
     const error=path[k].slice(0,2).map((v,d)=>v-(1-u)*path[i][d]-u*path[j][d]);
     assert(Math.hypot(...error)*scale<=.250001,'preview drift');
    }
    at=j;
   }
   assert.equal(at,path.length-1);
   strips+=at;merged+=spans.length;
  }
 }
 assert(merged<strips*.75);
 console.log('Hair preview strips',strips,merged,'root, tip and quarter pixel tolerance PASS');
}

{
 const {sleeveDrag,podCurrent,submergedLock,mixerSkeleton}=await import('../web/expansion_scenes.js');
 const {mixerRig,chromeDjPose}=await import('../web/engine.js');
 let raised=0,dragged=0;
 for(let n=0;n<=1200;n++){
  const t=n/60,rig=mixerRig(t,chromeDjPose(t,quiet));
  assert(Math.abs(podCurrent(t))<=1);
  const lock=submergedLock(t);
  assert.deepEqual(lock[5],[625,0,0]);
  for(const side of [-1,1]){
   const a=side<0?rig.left:rig.right;
   const {shoulder,elbow,wrist,roll}=mixerSkeleton(rig,side);
   const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
   assert(Math.abs(distance(shoulder,elbow)-rig.upper)<1e-8);
   assert(Math.abs(distance(elbow,wrist)-rig.lower)<1e-8);
   assert(wrist[2]>=elbow[2]);
   // Verify both ends of the glove against the independent deck solver.
   for(const offset of [0,67]){
    const y=wrist[1]+offset*Math.cos(roll);
    const x=rig.depth*(wrist[0]+offset*Math.sin(roll))+rig.lean*y;
    const point=rig.point(side,offset),c=Math.cos(rig.angle),s=Math.sin(rig.angle);
    assert(Math.abs(rig.tx+x*c-y*s-point.x)<1e-8);
    assert(Math.abs(chromeDjPose(t,quiet).nod+x*s+y*c-point.y)<1e-8);
   }
   assert(a.socketY<=rig.top&&a.socketY>=rig.top-12);
   if(a.socketY<rig.top-8)raised++;
   if(!a.release){
    assert.equal(a.socketX,side*rig.shoulder);
    assert.equal(a.socketY,rig.top);
   }
   const drag=sleeveDrag(t,side,true);
   assert.equal(Math.abs(drag(.60,-.012)),0);
   for(const f of [.12,.44,.78])assert(Math.abs(drag(f,-.12))<1e-10);
   const offset=drag(.60,-.08);
   assert(Math.abs(offset)<=.018);
   if(Math.abs(offset)>.001)dragged++;
  }
 }
 assert(raised>30&&dragged>120);
 console.log('Moving shoulder sockets, anchored cloth, fluid current PASS',raised,dragged);
}

{
 const {hoodLock,portraitLock,hoodClearance}=await import('../web/new_scenes.js');
 let contacts=0;
 for(let n=0;n<3600;n++){
  const t=n/60,ratio=640/428/4;
  const free=portraitLock(t,3,9.7,1),bound=hoodLock(t,1,ratio);
  assert.deepEqual(bound[0],[0,0,0]);
  for(let i=1;i<=24;i++){
   const [x,y]=bound[i];
   assert(y<=hoodClearance(x,t,ratio)+1e-9);
   assert(Math.abs(Math.hypot(...bound[i].map((v,j)=>v-bound[i-1][j]))-1/24)<1e-10);
  }
  if(Math.abs(bound[24][1]-free[24][1])>.00001)contacts++;
 }
 assert(contacts>120&&contacts<2400);
 console.log('Hood clearance and 24 rigid hair spans PASS',contacts);
}

// Screenshot regressions: six independent cells, fixed roots and continuous steam.
{
 const {rearLampPower,digitalFloorLayout,digitalFloorDrive,digitalFireTongue,alienChamberSteam,alienChamberLayout}=await import('../web/engine.js');
 for(const side of [-1,1]){
  const s=emptySignal();
  for(const [level,count] of [[.2,1],[.45,2],[.9,3]]){
   s.bands[side<0?4:45]=level;
   assert.equal([0,1,2].filter(i=>rearLampPower(s,side,i)>0).length,count);
   assert.equal(rearLampPower(s,-side,0),0);
  }
 }
 const s=emptySignal();s.bands.fill(.85);
 for(const [w,h] of [[800,450],[450,800]]){
  const l=digitalFloorLayout(w,h),d=digitalFloorDrive(s,0,l);
  assert.ok(Math.abs(d.start+d.span/2-w/2)<1e-6);
  assert.equal(digitalFloorDrive(s,1.8,l).start,d.start);
  assert.notEqual(digitalFireTongue(d.bars[20],d,l,0).sway,digitalFireTongue(d.bars[20],d,l,1).sway);
  for(const side of [0,1])for(const t of [0,1,3.1,3.42]){
   const jets=alienChamberSteam(t,side,alienChamberLayout(w,h));
   assert.equal(jets.length,9);
   assert.ok(jets.filter(j=>j.alpha>0).length>=8);
  }
 }
}

// Exercise the actual packaged GLBs, including nonsequential export and repeat seeks.
{
 const {execFileSync}=await import('node:child_process');
 const {loadModel3D}=await import('../web/model3d.js');
 globalThis.self=globalThis;
 globalThis.createImageBitmap=async b=>loadImage(Buffer.from(await b.arrayBuffer()));
 for(const [id,performance,rate] of [['15-christmas','winter',0],['63-neon-wanderer','wanderer',0]]){
  const raw=execFileSync(process.env.PYTHON||'python',['-c',
   "import sys,zipfile;sys.stdout.buffer.write(zipfile.ZipFile(sys.argv[1]).read(sys.argv[2]))",
   'Визуализации/'+id+'.mvpreset',performance+'.glb'],{maxBuffer:8*1024*1024});
  const actor=await loadModel3D(new Uint8Array(raw).buffer);
  assert.equal(actor.clipCount,rate?3:1);
  const frame=t=>{
   const canvas=new Canvas(224,260),ctx=canvas.getContext('2d');
   ctx.translate(112,130);
   actor.drawModel3D(ctx,224,260,{performance,stageHeight:rate?2.34:1.34,focusY:rate?1.17:.45},t,emptySignal(),(_,w,h)=>new Canvas(w,h));
   return canvas.toBufferSync('png');
  };
  const first=frame(rate?12/rate:2.9);
  assert(first.length>1500);
  assert(!first.equals(frame(rate?28/rate:5.7)),id+' must change poses');
  frame(0);
  assert(first.equals(frame(rate?12/rate:2.9)),id+' must restore the same pose after seeking');
  actor.disposeModel3D();
 }
 console.log('Stock skeletal performances and repeat seeks PASS');
}
