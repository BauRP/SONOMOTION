import {readRaster} from './raster_snapshot.mjs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {render,emptySignal,drawGlitchTitle,drawGlitchTitleMask,glitchTitleLayout,layerMotion,rhythmEnvelope,signalAt,invalidateTextMetrics,reactionValue,spectrumLevels,layoutText,reactionColor,waveformPoints,layerSize,particlePositions,tempoAtFrame,localRhythm,musicalParticleLevels,textClusters,sceneCaption,layerMedia,visualWaveSample,interpolatedWave} from '../web/engine.js';
const {Canvas}=createRequire(import.meta.url)('skia-canvas');
const quiet=emptySignal(),loud=emptySignal();
loud.bass=.8;loud.high=.4;loud.bands[1]=.2;loud.bands[2]=.8;
const layer={type:'light',x:.5,y:.5,w:.5,h:.5,color:'#42caff',blend:'screen',opacity:.2,signal:'bass',scaleGain:.1,modulations:{scale:{channel:'bass',gain:.5},opacity:{channel:'high',gain:.5},moveX:{channel:'band',band:[1,2],gain:.2}}};
const m=layerMotion(layer,loud,0);
assert(Math.abs(m.scale-1.4)<1e-6&&Math.abs(m.opacity-.4)<1e-6&&Math.abs(m.x-.1)<1e-6);
const legacy=layerMotion({signal:'bass',scaleGain:.5},loud,0);assert(Math.abs(legacy.scale-1.4)<1e-6);
const p={scene:'layers',layers:[{type:'background',gradient:[{at:0,color:'#101020'},{at:1,color:'#684051'}]},layer,{type:'text',text:'Әнші',color:'#ffffff',y:.75,w:.8,size:.05}]};
for(const [w,h] of [[320,180],[180,320]]){const c=new Canvas(w,h),ctx=c.getContext('2d');render(ctx,p,{},quiet,1,w,h);const a=c.toBufferSync('png');render(ctx,p,{},loud,1,w,h);const b=c.toBufferSync('png');assert(!a.equals(b));render(ctx,p,{},loud,1,w,h);assert(b.equals(c.toBufferSync('png')));}
console.log('Independent layer audio reactions, gradients and deterministic 16:9/9:16: PASS');

assert.equal(rhythmEnvelope(0,{confidence:1,periodFrames:60}),0);
assert.equal(rhythmEnvelope(.4,null),.4);
assert(rhythmEnvelope(.4,{confidence:1,periodFrames:60})>.4);
assert(rhythmEnvelope(.4,{confidence:1,periodFrames:20})<.4);
const packet={n:1,stride:71,frames:new Float32Array(71),wave:new Float32Array(64),tempo:{confidence:1,periodFrames:60}};
packet.frames[70]=.25;const sig=signalAt(packet,0);assert.equal(sig.beat,.25);assert.equal(sig.rhythm,.5);
assert.equal(layerMotion({signal:'rhythm',scaleGain:.4},sig,0).scale,1.2);
console.log('Rhythm envelope preserves original beat and works in preset reactions');

const animated={opacity:.5,animation:{moveX:{period:4,amplitude:.2},opacity:{period:4,amplitude:.1,wave:'cosine'},scale:{period:4,amplitude:.1,wave:'triangle'}},modulations:{moveY:{channel:'bass',gain:.5,threshold:.2,curve:'strong'}}};
const m0=layerMotion(animated,quiet,0),m1=layerMotion(animated,loud,1),m4=layerMotion(animated,quiet,4);
assert.equal(m0.x,0);assert(Math.abs(m1.x-.2)<1e-6);assert(Math.abs(m1.y-.28125)<1e-6);assert(Math.abs(m0.opacity-.6)<1e-6);assert(Math.abs(m0.scale-.9)<1e-6);assert.deepEqual(m0,m4);
assert.equal(layerMotion({modulations:{scale:{channel:'high',gain:1,threshold:.5}}},loud,0).scale,1);
const photo=new Canvas(100,40),pc=photo.getContext('2d');pc.fillStyle='#ffb22c';pc.fillRect(0,0,100,40);
const layerPreset={scene:'layers',layers:[{type:'background',color:'#101020'},{type:'image',asset:'photo',w:.8,h:.8,fit:'contain',animation:{moveX:{period:4,amplitude:.1}}},{type:'text',text:'Әнші Ғажап',y:.8,w:.4,size:.1}]};
for(const [w,h] of [[320,180],[180,320]]){const c=new Canvas(w,h),ctx=c.getContext('2d');render(ctx,layerPreset,{},quiet,0,w,h,{photo});const a=c.toBufferSync('png');render(ctx,layerPreset,{},quiet,1,w,h,{photo});assert(!a.equals(c.toBufferSync('png')));render(ctx,layerPreset,{},quiet,4,w,h,{photo});assert(a.equals(c.toBufferSync('png')));invalidateTextMetrics();render(ctx,layerPreset,{},quiet,0,w,h,{photo});assert(a.equals(c.toBufferSync('png')));}
console.log('Idle animation, response curves, photo fit and font cache: PASS');

assert(Math.abs(reactionValue({channel:'band',band:[1,2],threshold:.2,curve:'strong'},loud)-.140625)<1e-6);
assert.equal(reactionValue({channel:'bass'},quiet),0);
assert.equal(reactionValue({channel:'bass'},loud),.8);
const scene={scene:'halo',bindings:{ring:{channel:'band',band:[1,2],curve:'strong',gain:2}}};
for(const [w,h] of [[320,180],[180,320]]){const c=new Canvas(w,h),ctx=c.getContext('2d');render(ctx,scene,{artist:'Әнші',track:'Песня'},loud,1,w,h);const a=c.toBufferSync('png');render(ctx,{...scene,bindings:{ring:{channel:'bass',gain:0}}},{artist:'Әнші',track:'Песня'},loud,1,w,h);assert(!a.equals(c.toBufferSync('png')));}
console.log('Named scene bindings: selected frequency range and response curve');

const narrow=emptySignal();narrow.bands[9]=.25;narrow.bands[10]=.75;
assert.deepEqual(Array.from(spectrumLevels(narrow,{band:[9,10]},4)),[.25,.25,.75,.75]);
assert.deepEqual(Array.from(spectrumLevels(narrow,{band:[9,10],direction:'reverse'},4)),[.75,.75,.25,.25]);
assert.deepEqual(Array.from(spectrumLevels(narrow,{band:[9,10]},4,true)),[.75,.25,.25,.75]);
assert(spectrumLevels(narrow,{band:[11,63]},8).every(x=>x===0));
assert.equal(spectrumLevels(narrow,{band:[10,10],threshold:.5,curve:'strong'},8)[0],.25);
const spectralPreset={scene:'layers',layers:[{type:'background',color:'#101020'},{type:'bars',count:16,w:.85,h:.22,y:.7,color:'#ff9f46',spectrum:{band:[9,10],gap:.6}},{type:'ring',count:32,w:.4,h:.4,y:.4,color:'#42caff',spectrum:{band:[9,10],reach:.7,thickness:3},portrait:{w:.7,h:.28}}]};
for(const [w,h] of [[320,180],[180,320]]){const c=new Canvas(w,h),ctx=c.getContext('2d');render(ctx,spectralPreset,{},quiet,1,w,h);const a=c.toBufferSync('png');render(ctx,spectralPreset,{},narrow,1,w,h);const b=c.toBufferSync('png');assert(!a.equals(b));render(ctx,spectralPreset,{},narrow,1,w,h);assert(b.equals(c.toBufferSync('png')));}
console.log('Custom spectrum: range, direction, mirror, reaction, two layouts and deterministic output');

for(const n of [8,13,31]){for(const direction of ['forward','reverse']){for(let k=0;k<64;k++){const impulse=emptySignal();impulse.bands[k]=1;const v=spectrumLevels(impulse,{direction},n);assert(Math.abs(v.reduce((a,b)=>a+b,0)-n/64)<1e-6,'Lost band '+k+' at '+n);}}}
const full=emptySignal();full.bands.fill(.5);for(const n of [8,13,31,64,128])assert(spectrumLevels(full,{},n,true).every(v=>Math.abs(v-.5)<1e-6));
console.log('Full source spectrum coverage on reduction, including edge bands: PASS');

const textCanvas=new Canvas(320,180),tc=textCanvas.getContext('2d'),sentence='Қазақша ұзын атау — Русское название — English title';
for(const [w,h] of [[220,90],[100,160]]){
 const result=layoutText(tc,sentence,w,h,40,{lineHeight:1.2});assert(result.fits);assert.equal(result.lines.join(''),sentence);assert(result.lines.length>1);assert(result.lines.length*result.size*result.lineHeight<=h+1e-6);
 tc.font='600 '+result.size+'px Arial,sans-serif';assert(result.lines.every(line=>tc.measureText(line).width<=w+1e-6));
 assert.deepEqual(layoutText(tc,sentence,w,h,40,{lineHeight:1.2}),result);
}
const timed={scene:'layers',texts:[{id:'words',type:'lyrics'}],layers:[{type:'background',color:'#101020'},{type:'text',field:'words',size:.12,w:.65,h:.30,textLayout:{align:'center'},portrait:{w:.7,h:.35,textLayout:{align:'left',lineHeight:1.3}}}]};
for(const [w,h] of [[320,180],[180,320]]){const c=new Canvas(w,h),ctx=c.getContext('2d'),m={words:'[00:01] '+sentence+'\n[00:03] Мир\n[00:05]'};render(ctx,timed,m,quiet,0,w,h);const a=c.toBufferSync('png');render(ctx,timed,m,quiet,2,w,h);const b=c.toBufferSync('png');assert(!a.equals(b));render(ctx,timed,m,quiet,5,w,h);assert(a.equals(c.toBufferSync('png')));render(ctx,timed,m,quiet,2,w,h);assert(b.equals(c.toBufferSync('png')));}
console.log('Bounded text layout and synchronized lyric rendering in both orientations: PASS');

const tint={from:'#000000',to:'#ff8040',channel:'bass',gain:1};
assert.equal(reactionColor('#fff',tint,quiet),'#000000');assert.equal(reactionColor('#fff',tint,loud),'#cc6633');
const waveSig=emptySignal();waveSig.wave[0]=-.5;waveSig.wave[63]=.75;
assert.deepEqual(waveformPoints(waveSig,100,80,{gain:2})[0],[-50,-40]);
assert.deepEqual(waveformPoints(waveSig,100,80,{direction:'reverse',rectified:true})[0],[-50,30]);
const effects={scene:'layers',layers:[{type:'background',gradientMode:'radial',gradient:[{at:0,color:'#364060'},{at:1,color:'#080810'}]},{type:'wave',w:.8,h:.4,colorReaction:tint,waveform:{gain:2,style:'dots',thickness:5},portrait:{waveform:{style:'fill',gain:1}}}]};
for(const [w,h] of [[320,180],[180,320]]){const c=new Canvas(w,h),ctx=c.getContext('2d');render(ctx,effects,{},quiet,1,w,h);const a=c.toBufferSync('png');waveSig.bass=.8;render(ctx,effects,{},waveSig,1,w,h);const b=c.toBufferSync('png');assert(!a.equals(b));render(ctx,effects,{},waveSig,1,w,h);assert(b.equals(c.toBufferSync('png')));}
console.log('Musical colour, waveform styles and radial gradient in both orientations: PASS');

const square={w:.8,h:.5,aspectRatio:1};
assert.deepEqual(layerSize(square,1280,720),[360,360]);
assert.deepEqual(layerSize(square,720,1280),[576,576]);
assert.deepEqual(layerSize({w:.8,h:.5},1280,720),[1024,360]);
const ps={seed:4,speed:.05,angle:-1.57,size:.01,shape:'streak',response:{channel:'bass',gain:1}};
const low=particlePositions(quiet,2,320,180,ps,40),high=particlePositions(loud,2,320,180,ps,40);
assert.deepEqual(high,particlePositions(loud,2,320,180,ps,40));assert.notDeepEqual(low,high);
assert(high.every((p,i)=>p.x>=0&&p.x<320&&p.y>=0&&p.y<180&&p.r>low[i].r&&p.alpha>=low[i].alpha));
const dynamic={scene:'layers',layers:[{type:'background',color:'#080810'},{type:'light',w:.7,h:.3,color:'#44bbee',lightStyle:{core:.25,response:{channel:'bass'}},portrait:{w:.8,h:.2}},{type:'particles',w:.9,h:.8,count:50,color:'#ff9f50',particleStyle:ps},{type:'ring',w:.8,h:.4,aspectRatio:1,spectrum:{band:[0,63]}}]};
for(const [w,h] of [[320,180],[180,320]]){const c=new Canvas(w,h),ctx=c.getContext('2d');render(ctx,dynamic,{},quiet,2,w,h);const a=c.toBufferSync('png');render(ctx,dynamic,{},loud,2,w,h);const b=c.toBufferSync('png');assert(!a.equals(b));render(ctx,dynamic,{},loud,2,w,h);assert(b.equals(c.toBufferSync('png')));}
console.log('Physical aspect, deterministic musical particles and elliptical lights: PASS');

const variableTempo={tempo:{periodFrames:30,confidence:1},tempoSections:{sectionFrames:1200,sections:[{periodFrames:30,confidence:1},{periodFrames:45,confidence:1},null]}};
assert.equal(tempoAtFrame(variableTempo,1199).periodFrames,30);
assert.equal(tempoAtFrame(variableTempo,1200).periodFrames,45);
assert.equal(tempoAtFrame(variableTempo,2400),null);
const localPacket={...variableTempo,n:2,stride:71,frames:new Float32Array(142),wave:new Float32Array(128),frameOffset:1200};
localPacket.frames[70]=.25;
const firstEnvelope=rhythmEnvelope(.25,variableTempo.tempoSections.sections[0]),secondEnvelope=rhythmEnvelope(.25,variableTempo.tempoSections.sections[1]);
assert(Math.abs(signalAt(localPacket,0).rhythm-(firstEnvelope+secondEnvelope)/2)<1e-12);
assert(Math.abs(signalAt({...localPacket,frameOffset:2400},0).rhythm-(secondEnvelope+.25)/2)<1e-12);
assert.equal(localRhythm(.25,variableTempo,1170),firstEnvelope);
assert.equal(localRhythm(.25,variableTempo,1230),secondEnvelope);
assert.equal(localRhythm(.25,variableTempo,2430),.25);
for(let i=1170;i<=1230;i++){assert.equal(localRhythm(0,variableTempo,i),0);assert.equal(localRhythm(1,variableTempo,i),1);assert(Math.abs(localRhythm(.25,variableTempo,i)-localRhythm(.25,{...variableTempo,frameOffset:600},i-600))<1e-12);}
console.log('Local rhythm transition is continuous and uses absolute frame offsets: PASS');
console.log('Local rhythm uses absolute frame offsets in disk blocks: PASS');

for(const mirror of [false,true])for(const count of [8,13,48])for(let k=0;k<64;k++){
 const s=emptySignal();s.bands[k]=1;
 assert(spectrumLevels(s,{},count,mirror).some(v=>v>0));
}
for(const [w,h] of [[320,180],[180,320]])for(const mirror of [false,true]){
 const canvas=new Canvas(w,h),ctx=canvas.getContext('2d'),p={scene:'layers',layers:[{type:'background',color:'#000000'},{type:'bars',count:8,mirror,w:.9,h:.3,color:'#ffffff'}]};
 const s=emptySignal();render(ctx,p,{},s,1,w,h);const quiet=canvas.toBufferSync('png');
 for(const k of [7,15,31,47,63]){
  s.bands.fill(0);s.bands[k]=1;render(ctx,p,{},s,1,w,h);assert(!quiet.equals(canvas.toBufferSync('png')),'Legacy bars lost '+k);
 }
}
for(const count of [25,40,50,180])for(let k=0;k<64;k++){
 const s=emptySignal();s.bands[k]=1;
 assert(musicalParticleLevels(s,count).some(v=>v>0));
}
console.log('Legacy bars and particles react to every source band: PASS');

{
 const canvas=new Canvas(320,180),ctx=canvas.getContext('2d');let depth=0;
 const proxy=new Proxy(ctx,{get(target,key){
  if(key==='save')return()=>{depth++;target.save();};
  if(key==='restore')return()=>{depth--;target.restore();};
  if(key==='drawImage')return()=>{throw Error('decode failed');};
  const v=Reflect.get(target,key,target);return typeof v==='function'?v.bind(target):v;
 },set(target,key,value){return Reflect.set(target,key,value,target);}});
 assert.throws(()=>render(proxy,{scene:'layers',layers:[{type:'image',asset:'photo'}]}, {},quiet,0,320,180,{photo}),/decode failed/);
 assert.equal(depth,0);
}
console.log('Failed image drawing unwinds the canvas stack: PASS');

{
 const glyphs=['А\u0301','е\u0308','👩‍🎤','🇰🇿','Қ','Ғ','Ұ'],value=glyphs.join('');
 assert.deepEqual([...textClusters(value)],glyphs);
 const ctx={font:'',measureText(str){return {width:[...textClusters(str)].length};}};
 const result=layoutText(ctx,value,1,100,10);
 assert(result.fits);assert.deepEqual(result.lines,glyphs);
 assert.equal(result.lines.join(''),value);
}
console.log('Long-word wrapping retains grapheme boundaries and exact text PASS');

{
 const value='  Қазақша ұзын атау / Русское название / English title  ',calls=[];
 let depth=0;
 const ctx={font:'',globalAlpha:1,save(){depth++;},restore(){depth--;},translate(){},beginPath(){},rect(){},clip(){},measureText(v){return {width:[...v].length*Number(this.font.match(/([\d.]+)px/)?.[1]||12)*.6};},fillText(v,x,y){calls.push({v,x,y});}};
 const b={x:100,y:50,w:120,h:80,size:30};
 sceneCaption(ctx,value,b,[{color:'#fff'},{color:'#f0f'}]);
 assert.equal(depth,0);assert(calls.length>=4&&calls.length%2===0);
 for(let j=0;j<2;j++)assert.equal(calls.slice(j*calls.length/2,(j+1)*calls.length/2).map(x=>x.v).join(''),value);
}
console.log('Built-in multiline captions preserve text in every glow pass: PASS');

{
 let depth=0;
 const ctx={font:'',globalAlpha:1,save(){depth++;},restore(){depth--;},measureText(){throw Error('font error');}};
 assert.throws(()=>sceneCaption(ctx,'Text',{x:10,y:10,w:20,h:20,size:10},[{}]),/font error/);
 assert.equal(depth,0);
}

{
 const calls=[],ctx={font:'',globalAlpha:1,save(){},restore(){},translate(){},beginPath(){},rect(){},clip(){},measureText(v){return {width:v.length*Number(this.font.match(/([\d.]+)px/)?.[1]||12)*.6};},fillText(v,x,y){calls.push({v,x,y,align:this.textAlign});}};
 const b={x:80,y:40,w:100,h:60,size:20};
 sceneCaption(ctx,'A',b,[{align:'left',dx:1,dy:-1}]);
 assert.equal(calls[0].x,31);assert.equal(calls[0].y,39);
 calls.length=0;
 const value='A long name with repeated words and spaces '.repeat(3);
 sceneCaption(ctx,value,b,[{align:'left'},{align:'left',dx:1,dy:1}]);
 const count=calls.length/2;assert(Number.isInteger(count)&&count>1);
 for(let i=0;i<count;i++){assert.equal(calls[i].align,'left');assert.equal(calls[i].x,-50);assert.equal(calls[i+count].x,-49);assert.equal(calls[i+count].y,calls[i].y+1);}
 assert.equal(calls.slice(0,count).map(x=>x.v).join(''),value);
}

{
 // The one-line fast path also has to respect the vertical region.
 const sizes=[],ctx={font:'',globalAlpha:1,save(){},restore(){},translate(){},beginPath(){},rect(){},clip(){},measureText(v){return {width:v.length*Number(this.font.match(/([\d.]+)px/)?.[1]||12)*.5};},fillText(v){sizes.push(Number(this.font.match(/([\d.]+)px/)[1]));}};
 sceneCaption(ctx,'A',{x:30,y:30,w:100,h:10,size:25},[{}]);
 assert.equal(sizes.length,1);assert(sizes[0]*1.08<=10+1e-7);
 const value=Array(160).fill('Қ').join('\n'),layout=layoutText(ctx,value,50,40,20);
 assert(layout.fits&&layout.size<1&&layout.lines.length===160);
 assert.equal(layout.lines.join('\n'),value);
 assert(layout.lines.length*layout.size*layout.lineHeight<=40+1e-7);
}
console.log('Caption height and fractional layout preserve all explicit lines: PASS');

{
 const fallback=new Canvas(100,60),replacement=new Canvas(100,60);
 for(const [image,color] of [[fallback,'#ff2200'],[replacement,'#00bbff']]){
  const c=image.getContext('2d');c.fillStyle=color;c.fillRect(0,0,100,60);
 }
 for(const key of ['toString','valueOf','hasOwnProperty','undefined']){
  const layer={type:'image',field:key,asset:'fallback.png',w:1,h:1};
  const images={'fallback.png':fallback};
  assert.equal(layerMedia(layer,images),fallback);
  const p={scene:'layers',images:[{id:key,label:'Фото'}],layers:[layer]};
  for(const [w,h] of [[320,180],[180,320]]){
   const can=new Canvas(w,h),ctx=can.getContext('2d');
   render(ctx,p,{},quiet,0,w,h,images);
   const first=readRaster(ctx,w/2,h/2,1,1).data;assert(first[0]>240&&first[2]<20);
   render(ctx,p,{},quiet,0,w,h,{...images,[key]:replacement});
   const second=readRaster(ctx,w/2,h/2,1,1).data;assert(second[0]<20&&second[2]>240);
  }
 }
 assert.equal(layerMedia({asset:'fallback.png'},{'undefined':replacement,'fallback.png':fallback}),fallback);
 assert.equal(layerMedia({field:'toString'},{}),undefined);
}
console.log('Manifest media keys preserve asset fallback and explicit photo override in both formats: PASS');

{
 // Legacy v1 text layers without textLayout must retain explicit line breaks.
 const text='  Әнші\nРусский\r\nEnglish  ',p={scene:'layers',layers:[{type:'text',text,w:.8,h:.4,size:.06}]};
 for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
  const calls=[];let depth=0;
  const ctx={font:'',globalAlpha:1,save(){depth++;},restore(){depth--;},setTransform(){},clearRect(){},translate(){},rotate(){},scale(){},beginPath(){},rect(){},clip(){},measureText(v){return {width:[...v].length*Number(this.font.match(/([\d.]+)px/)?.[1]||12)*.6};},fillText(v,x,y){calls.push({v,x,y});}};
  render(ctx,p,{},quiet,0,w,h);
  assert.deepEqual(calls.map(x=>x.v),['  Әнші','Русский','English  ']);
  assert(calls[0].y<calls[1].y&&calls[1].y<calls[2].y);assert.equal(depth,0);
 }
}
console.log('Legacy multiline layer text retains spaces and explicit lines at all four output sizes: PASS');

{
 // Legacy ring uses all frequency bins, respects count and mirrors like the
 // configured ring, but keeps the original default 64-ray appearance.
 const sig=emptySignal();sig.bands[63]=1;
 const capture=(preset,w,h)=>{
  const lines=[];let start,depth=0;
  const ctx={globalAlpha:1,save(){depth++;},restore(){depth--;},setTransform(){},clearRect(){},translate(){},rotate(){},scale(){},beginPath(){},moveTo(x,y){start=[x,y]},lineTo(x,y){lines.push([start,[x,y]])},stroke(){}};
  render(ctx,preset,{},sig,0,w,h);assert.equal(depth,0);return lines;
 };
 for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
  const base={type:'ring',w:.5,h:.5},p={scene:'layers',layers:[base]};
  assert.equal(capture(p,w,h).length,64);
  for(const count of [8,13,32,64,128])for(const mirror of [false,true]){
   const layer={...base,count,mirror},legacy=capture({scene:'layers',layers:[layer]},w,h),styled=capture({scene:'layers',layers:[{...layer,spectrum:{reach:.24,thickness:2}}]},w,h);
   assert.equal(legacy.length,count);assert.deepEqual(legacy,styled);
   assert(legacy.some(([a,b])=>Math.hypot(b[0]-a[0],b[1]-a[1])>.01));
  }
  const portrait={...base,count:13,portrait:{count:32}};
  assert.equal(capture({scene:'layers',layers:[portrait]},w,h).length,w<h?32:13);
 }
}
console.log('Legacy ring count, mirrored spectrum and orientation override: PASS');
{
 const value='Әнші Русский English',p={scene:'layers',layers:[{type:'text',text:value,w:.8,h:.02,size:.09}]};
 for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
  const calls=[];let depth=0,clipHeight=0;
  const ctx={font:'',globalAlpha:1,save(){depth++;},restore(){depth--;},setTransform(){},clearRect(){},translate(){},rotate(){},scale(){},beginPath(){},rect(x,y,w,h){clipHeight=h},clip(){},measureText(v){return {width:[...v].length*Number(this.font.match(/([\d.]+)px/)?.[1]||12)*.6};},fillText(v,x,y){calls.push({v,y,size:Number(this.font.match(/([\d.]+)px/)[1])});}};
  render(ctx,p,{},quiet,0,w,h);
  assert.equal(calls.length,1);assert.equal(calls[0].v,value);assert(calls[0].size*1.2<=clipHeight+1e-7);assert.equal(depth,0);
 }
}
console.log('Legacy short text rectangle: bounded one-line font, no truncation: PASS');

{
 // Every allowed display count and source range length must produce an
 // exactly mirrored spectrum, including narrow ranges repeated over many rays.
 const source=emptySignal();source.bands=Float32Array.from({length:64},(_,i)=>i/63);
 for(let length=1;length<=64;length++)for(let count=8;count<=128;count++)for(const direction of ['forward','reverse']){
  const v=spectrumLevels(source,{band:[0,length-1],direction},count,true);
  for(let i=0;i<Math.floor(count/2);i++)assert.equal(v[i],v[count-1-i],length+' / '+count+' / '+direction);
 }
 // Exactly on a bin boundary the selection uses the mathematical index.
 assert.equal(spectrumLevels(source,{band:[0,4]},15,true)[4],source.bands[2]);
 for(let count=8;count<=128;count++){
  const forward=spectrumLevels(source,{},count),reverse=spectrumLevels(source,{direction:'reverse'},count);
  for(let i=0;i<count;i++)assert.equal(forward[i],reverse[count-1-i]);
 }
}
console.log('Mirrored spectrum symmetry and exact frequency boundaries: PASS');

{
 // Full-scale excursions must not stretch a visual waveform beyond its
 // configured amplitude; normal PCM keeps precisely the legacy geometry.
 const signal=emptySignal();signal.wave[0]=-2;signal.wave[1]=3;
 signal.wave[2]=NaN;signal.wave[3]=Infinity;signal.wave[4]=-Infinity;
 signal.wave[5]=.25;signal.wave[63]=-.75;
 assert.deepEqual(Array.from({length:6},(_,i)=>visualWaveSample(signal,i)),[-1,1,0,0,0,.25]);
 assert.equal(interpolatedWave(signal,0),-1);
 assert.equal(interpolatedWave(signal,.5/63),0);
 assert.equal(interpolatedWave(signal,1),-.75);
 const points=waveformPoints(signal,100,80);
 assert.equal(points[0][1],-40);assert.equal(points[1][1],40);
 assert.equal(points[3][1],0);assert.equal(points[5][1],10);
 for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
  for(const mirror of [false,true]){
   let depth=0,current=[],paths=[];
   const ctx={globalAlpha:1,save(){depth++;},restore(){depth--;},setTransform(){},clearRect(){},translate(){},rotate(){},scale(){},beginPath(){current=[];},moveTo(x,y){current.push([x,y]);},lineTo(x,y){current.push([x,y]);},stroke(){paths.push(current);}};
   const p={scene:'layers',layers:[{type:'wave',w:.8,h:.1,mirror}]};
   render(ctx,p,{},signal,0,w,h);
   const height=(w<h?1280:720)*.1;
   assert.equal(paths.length,mirror?2:1);assert.equal(depth,0);
   assert.equal(paths[0][0][1],-height);assert.equal(paths[0][1][1],height);
   assert.equal(paths[0][3][1],0);assert.equal(paths[0][5][1],height*.25);
   if(mirror)for(let i=0;i<64;i++)assert.equal(paths[1][i][1]+paths[0][i][1],0);
   ctx.stroke=()=>{throw Error('stroke fault');};
   assert.throws(()=>render(ctx,p,{},signal,0,w,h),/stroke fault/);
   assert.equal(depth,0);
  }
 }
 // Particle failure restores alpha even before the enclosing layer unwinds.
 let depth=0,alphaAtRestore;
 const ctx={globalAlpha:1,save(){depth++;},restore(){if(depth===2)alphaAtRestore=this.globalAlpha;depth--;},setTransform(){},clearRect(){},translate(){},rotate(){},scale(){},beginPath(){},arc(){throw Error('particle fault');}};
 assert.throws(()=>render(ctx,{scene:'layers',layers:[{type:'particles',opacity:.6}]},{},signal,0,1280,720),/particle fault/);
 assert.equal(alphaAtRestore,.6);assert.equal(depth,0);
}
console.log('Bounded visual PCM, mirrored legacy wave and exception-safe effects at four output sizes: PASS');

{
 // Both legacy and configured rings honor explicitly requested proportions,
 // including a different portrait override; omission preserves the circle.
 const near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' != '+b);
 const s=emptySignal();s.bands.fill(.5);
 for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
  const vw=w<h?720:1280,vh=w<h?1280:720;
  for(const configured of [false,true])for(const ratio of [undefined,1,2,.5]){
   let depth=0,points=[],path=[];
   const ctx={globalAlpha:1,save(){depth++;},restore(){depth--;},setTransform(){},clearRect(){},translate(){},rotate(){},scale(){},beginPath(){path=[];},moveTo(x,y){path.push([x,y]);},lineTo(x,y){path.push([x,y]);},stroke(){points.push(path);}};
   const a={type:'ring',w:.7,h:.5,count:8,aspectRatio:ratio,...(configured?{spectrum:{reach:.4,thickness:3}}:{})};
   if(ratio===2)a.portrait={aspectRatio:.5};
   const active={...a,...(w<h?a.portrait||{}:{})};
   const [ww,hh]=layerSize(active,vw,vh),rx=active.aspectRatio?ww/2:Math.min(ww,hh)/2,ry=active.aspectRatio?hh/2:Math.min(ww,hh)/2;
   render(ctx,{scene:'layers',layers:[a]}, {},s,0,w,h);
   assert.equal(points.length,8);assert.equal(depth,0);
   near(points[0][0][0],rx);near(points[2][0][1],ry);
   const reach=configured?.4:.24;
   for(const [i,p] of points.entries()){
    near((p[0][0]/rx)**2+(p[0][1]/ry)**2,1);
    near(p[1][0],p[0][0]*(1+reach*.5));near(p[1][1],p[0][1]*(1+reach*.5));
   }
  }
  for(const ratio of [undefined,2,.5]){
   let depth=0,scales=[],rects=[],clips=0,arcs=0;
   const ctx={globalAlpha:1,save(){depth++;},restore(){depth--;},setTransform(){},clearRect(){},translate(){},rotate(){},scale(x,y){scales.push([x,y]);},createRadialGradient(){return {addColorStop(){}};},fillRect(...v){rects.push(v);},beginPath(){},rect(...v){rects.push(v);},clip(){clips++;},arc(){arcs++;},fill(){}};
   const a={w:.7,h:.5,aspectRatio:ratio},[ww,hh]=layerSize(a,vw,vh);
   render(ctx,{scene:'layers',layers:[{...a,type:'light'}]}, {},s,0,w,h);
   assert.equal(depth,0);
   if(ratio){assert.deepEqual(scales.at(-1),[ww/2,hh/2]);assert.deepEqual(rects.at(-1),[-1,-1,2,2]);}
   else{assert.equal(scales.length,1);const r=Math.max(ww,hh)/2;assert.deepEqual(rects.at(-1),[-r,-r,2*r,2*r]);}
   render(ctx,{scene:'layers',layers:[{...a,type:'particles',count:8}]}, {},s,0,w,h);
   assert.equal(depth,0);assert.equal(arcs,8);assert.equal(clips,ratio?1:0);
   if(ratio)assert.deepEqual(rects.at(-1),[0,0,ww,hh]);
  }
 }
}
console.log('Explicit effect proportions and legacy compatibility at four output sizes: PASS');

// Ink can extend beyond the advance width and beyond the logical line box.
for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
 for(const align of ['left','center','right']){
  const calls=[];
  let box,depth=0;
  const ctx={font:'',globalAlpha:1,save(){depth++;},restore(){depth--;},setTransform(){},clearRect(){},
   translate(){},rotate(){},scale(){},beginPath(){},rect(x,y,w,h){box={x,y,w,h};},clip(){},
   measureText(){
    const size=Number(this.font.match(/([\d.]+)px/)?.[1]||12),width=.34*size;
    const fraction=this.textAlign==='left'?0:this.textAlign==='right'?1:.5;
    return {width,actualBoundingBoxLeft:width*fraction+.13*size,
     actualBoundingBoxRight:width*(1-fraction)+.09*size,
     actualBoundingBoxAscent:.88*size,actualBoundingBoxDescent:.21*size};
   },
   fillText(value,x,y){calls.push({value,x,y,...this.measureText()});}};
  const value='j\u0301';
  const layer={type:'text',text:value,w:.035,h:.052,size:.1,italic:true,textLayout:{align,wrap:false},
   portrait:{w:.036,h:.047,textLayout:{align,wrap:false}}};
  render(ctx,{scene:'layers',layers:[layer]}, {},quiet,0,w,h);
  assert.equal(calls.length,1);
  assert.equal(calls[0].value,value);
  function checkInk(paint){
   assert(paint.x-paint.actualBoundingBoxLeft>=box.x-1e-6,`Clipped left ${w}×${h} ${align}`);
   assert(paint.x+paint.actualBoundingBoxRight<=box.x+box.w+1e-6,`Clipped right ${w}×${h} ${align}`);
   assert(paint.y-paint.actualBoundingBoxAscent>=box.y-1e-6,`Clipped top ${w}×${h} ${align}`);
   assert(paint.y+paint.actualBoundingBoxDescent<=box.y+box.h+1e-6,`Clipped bottom ${w}×${h} ${align}`);
  }
  checkInk(calls[0]);
  calls.length=0;
  sceneCaption(ctx,`${value}\nӘ`,{x:w/2,y:h/2,w:w*.035,h:h*.052,size:h*.1},
   [{align,italic:true,dx:-1,dy:-1},{align,dx:1,dy:1,glow:'#ffffff'}]);
  assert.deepEqual(calls.map(paint=>paint.value),[value,'Ә',value,'Ә']);
  calls.forEach(checkInk);
  assert.equal(depth,0);
 }
}
console.log('Declarative and built-in glyph ink stays in the clip for 12 layouts PASS');

{
 // Deliberately exaggerated ink extents expose clipping in the actual source glyph mask.
 const title='j\u0301 Қазақша\nҒажап English\nРусский текст';
 for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
  const calls=[];let clip,depth=0;
  const ctx={font:'',globalAlpha:1,save(){depth++;},restore(){depth--;},translate(){},beginPath(){},rect(x,y,w,h){clip={x,y,w,h};},clip(){},
   measureText(v){const size=Number(this.font.match(/([\d.]+)px/)?.[1]||12),width=[...v].length*size*.55;
    return {width,actualBoundingBoxLeft:width/2+.12*size,actualBoundingBoxRight:width/2+.13*size,actualBoundingBoxAscent:.9*size,actualBoundingBoxDescent:.35*size};},
   fillText(value,x,y){calls.push({value,x,y,...this.measureText(value)});}};
  drawGlitchTitleMask(ctx,title,w,h);
  assert(calls.length>=3);
  assert.equal(calls.map(x=>x.value).join(''),title.replaceAll('\n',''));
  for(const p of calls){
   assert(p.x-p.actualBoundingBoxLeft>=clip.x-1e-6);
   assert(p.x+p.actualBoundingBoxRight<=clip.x+clip.w+1e-6);
   assert(p.y-p.actualBoundingBoxAscent>=clip.y-1e-6);
   assert(p.y+p.actualBoundingBoxDescent<=clip.y+clip.h+1e-6);
  }
  assert.equal(depth,0);
 }
}
console.log('Glitch source glyph mask preserves all glyphs in four output sizes PASS');

// Exercise the actual raster compositor on a real Canvas, not the old
// fillText-only mock. Check both clean and distorted phases at all formats.
for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
 const can=new Canvas(w,h),ctx=can.getContext('2d'),title='j\u0301 Қазақша\nҒажап English\nРусский текст',b=glitchTitleLayout(w,h);
 function paint(hit,value=title){
  ctx.clearRect(0,0,w,h);drawGlitchTitle(ctx,value,w,h,Math.PI/58,hit);
  const pixels=readRaster(ctx,0,0,w,h).data;
  let ink=0,minX=w,maxX=-1,minY=h,maxY=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   if(pixels[(y*w+x)*4+3]<16)continue;
   ink++;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
  }
  assert(ink>0,'Missing source glyphs');
  // The separate soft halo is allowed a small margin beyond the clip.
  assert(minX>=w*.025-2&&maxX<=w*.975+2);
  assert(minY>=b.y-b.h*.72-2&&maxY<=b.y+b.h*.72+2);
  return can.toBufferSync('png');
 }
 const clean=paint(0),glitched=paint(1);
 assert(!clean.equals(glitched));assert(glitched.equals(paint(1)));assert(clean.equals(paint(0)));
 invalidateTextMetrics();assert(clean.equals(paint(0)));
 assert(!clean.equals(paint(0,'ӘҒҚҢӨҰҮҺІ')));
}
console.log('Real glitch RGB compositor: glyph ink, bounds, cache invalidation and deterministic phases PASS');

{
 // One-line ink may exceed its advance or nominal height. Exercise
 // the actual legacy layer, built-in caption and RGB title fast paths.
 for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
  let calls=[],clip=null,depth=0;
  const ctx={font:'',globalAlpha:1,save(){depth++;},restore(){depth--;},setTransform(){},clearRect(){},translate(){},rotate(){},scale(){},beginPath(){},rect(x,y,w,h){clip={x,y,w,h};},clip(){},
   measureText(v){const size=Number(this.font.match(/([\d.]+)px/)?.[1]||12),width=[...v].length*size*.6;
    const fraction=this.textAlign==='left'?0:this.textAlign==='right'?1:.5;
    return {width,actualBoundingBoxLeft:width*fraction+.3*size,actualBoundingBoxRight:width*(1-fraction)+.3*size,actualBoundingBoxAscent:.92*size,actualBoundingBoxDescent:.35*size};},
   fillText(value,x,y){calls.push({value,x,y,...this.measureText(value),stroke:0});},
   strokeText(value,x,y){calls.push({value,x,y,...this.measureText(value),stroke:this.lineWidth/2});}};
  function verify(value,passes=1){
   assert(clip);assert(calls.length>=passes);
   assert.equal(calls.map(p=>p.value).join(''),value.repeat(passes));
   for(const p of calls){
    assert(p.x-p.actualBoundingBoxLeft-p.stroke>=clip.x-1e-6);
    assert(p.x+p.actualBoundingBoxRight+p.stroke<=clip.x+clip.w+1e-6);
    assert(p.y-p.actualBoundingBoxAscent-p.stroke>=clip.y-1e-6);
    assert(p.y+p.actualBoundingBoxDescent+p.stroke<=clip.y+clip.h+1e-6);
   }
   assert.equal(depth,0);calls=[];clip=null;
  }
  const vw=w<h?720:1280,vh=w<h?1280:720,value='j́Ә';
  render(ctx,{scene:'layers',layers:[{type:'text',text:value,w:.15,h:.06,size:.049,italic:true}]},{},emptySignal(),0,w,h);
  verify(value);
  for(const align of ['left','center','right']){
   sceneCaption(ctx,value,{x:vw/2,y:vh/2,w:100,h:32,size:29},[{align,outline:true,width:2.5,italic:true}]);
   verify(value);
  }
  // A short RGB title with a very tall combining mark must use its
  // bounded layout even if the measured advance is tiny.
  const original=ctx.measureText;ctx.measureText=function(v){const m=original.call(this,v);return {...m,actualBoundingBoxAscent:m.actualBoundingBoxAscent*3.5};};
  drawGlitchTitleMask(ctx,value,vw,vh);verify(value);
  ctx.measureText=original;
  sceneCaption(ctx,'A',{x:vw/2,y:vh/2,w:200,h:100,size:20},[{}]);
  assert.equal(clip,null);assert.equal(calls.length,1);assert.equal(calls[0].x,vw/2);assert.equal(calls[0].y,vh/2);assert.equal(depth,0);
 }
}
console.log('One-line glyph bounds, outlined captions and RGB overhangs in four output sizes PASS');
