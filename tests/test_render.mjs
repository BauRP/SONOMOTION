import './test_glitch_bass.mjs';
// CI runs this slow suite in a separate required matrix job. Local runs keep it.
if (!process.argv.includes('--captions-separate')) await import('./test_violet_caption.mjs');
import {startTestServer} from './test_server_process.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {loadBeamTitleAssets} from './beam_title_asset.mjs';
import {loadThunderAssets} from './thunder_asset.mjs';
import {loadNeonDanceAssets} from './neon_dance_asset.mjs';
import {loadWalkArt} from './walk_art_asset.mjs';
import {loadFilmDollsAssets} from './film_dolls_asset.mjs';
import {loadAlienChamberAssets} from './alien_chamber_asset.mjs';
import {sunsetWater,clubRoomArt} from '../web/engine.js';
import {haloLightBufferSize,layoutText,invalidateTextMetrics,electricLayout,whiteReliefLayout} from '../web/engine.js';
import {loadVioletAssets} from './violet_assets.mjs';
import {readRaster,captureRaster,captureFrame} from './raster_snapshot.mjs';
import {loadMissingReviewImages} from './review_bitmap.mjs';
import {loadVinylAssets} from './vinyl_assets.mjs';
import {loadCyanCrowdArt} from './cyan_crowd_art.mjs';
import {loadRetroArt} from './retro_art.mjs';
import {loadNeonHexAssets} from './neon_hex_assets.mjs';
import {BLUE_ROCK_ASSET,loadBlueRockArt} from './blue_rock_asset.mjs';
import {loadMysticAssets} from './mystic_assets.mjs';
import {STORM_ASSET,loadStormArt} from './storm_asset.mjs';
import {ALPINE_ASSET,loadAlpineArt} from './alpine_asset.mjs';
import {MOONLIT_ASSET,loadMoonlitArt} from './moonlit_asset.mjs';
import {NIGHT_DRIVE_ASSET,loadNightDriveArt} from './night_drive_asset.mjs';
import {TURBINE_ATLAS_ASSET,loadTurbineAtlas} from './turbine_atlas_asset.mjs';
import {SILVER_ORBIT_ASSET,loadSilverOrbitAsset} from './silver_orbit_asset.mjs';
import {HUD_BACKGROUND_ASSET,loadHudBackground} from './hud_background_asset.mjs';
import {CLUB_DRIVER_ASSET,loadClubDriver} from './club_driver_asset.mjs';
import {SUNSET_WATER_ASSET,loadSunsetWater} from './sunset_water_asset.mjs';
import {CHROME_DJ_ASSET,loadChromeDjArt} from './chrome_dj_asset.mjs';
import {LAKE_PERSON_ASSET,loadLakePersonAsset} from './lake_person_asset.mjs';
import {CHRISTMAS_ART_ASSET,loadChristmasArt} from './christmas_art_asset.mjs';
import {CASSETTE_ASSET,loadCassetteAsset} from './cassette_asset.mjs';
import {loadDarkWatersAssets} from './dark_waters_assets.mjs';
import {BACKSTAGE_ASSET,loadBackstageAsset} from './backstage_asset.mjs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {APPEARANCE,render,emptySignal,tempoAtFrame,localRhythm,clubCabinetLayout,avatarSpectrumLayout,avatarSpectrumBars,interpolatedWave,spectrumLevels,plasmaPeaks,walkLayout,hudTextTerrainLayout,sunsetDeckLayout,sunsetPuddleGeometry,sunsetPools,sunsetWaterRings,sunsetWaterShift,sunsetMotion,sunsetPulseAt,sunsetFlash,sunsetLyricPhase,sunsetWordProgress,speakerPulse,glitchWaveLayout,haloLayout,avatarPortraitLayout,stageBurstLayout,radioLayout,cassetteHeadphoneLayout,miamiLayout,hudCoverLayout,hudTerrainRows,hudPeakProfile,hudCurveSegments,hudGlyphAvailable,walkerArmPose,perspectiveWater,featherPalm,haloSpectrum,stageFloorStroke,avatarSpectrumAmplitude,cityWindowLevels,miamiWindowLevels,foregroundWalkerLevels,cassettePalmLevels,avatarCrowdLevels,sunsetCloudLevels,clubPortLevels,cassetteHeadphoneLevels,hudTitleLines,walkLyricLayout,glitchRippleY,glitchTitleLayout,haloCaptionBoxes,miamiCaptionBoxes,avatarCaptionBox,clubCaptionBoxes,radioCaptionBoxes,stageCaptionBoxes,hudCaptionBoxes,walkCreditBoxes,glitchCreditBox} from '../web/engine.js';
const {Canvas,loadImage}=createRequire(import.meta.url)('skia-canvas');
import {verifyWalkCandidateScene} from './walk_candidate_scene.mjs';
await verifyWalkCandidateScene();

// Limit concurrent image decodes; settle the active group before server cleanup.
async function loadAssetGroups(tasks,limit=4){
 const results=[];
 for(let start=0;start<tasks.length;start+=limit){
  const group=await Promise.allSettled(tasks.slice(start,start+limit).map(task=>Promise.resolve().then(task)));
  const failure=group.find(item=>item.status==='rejected');
  if(failure)throw failure.reason;
  for(const item of group)results.push(item.value);
 }
 return results;
}

// Parallel resource loading must preserve order and drain active tasks on failure.
{
 let active=0,peak=0;
 const tasks=Array.from({length:11},(_,i)=>async()=>{active++;peak=Math.max(peak,active);await Promise.resolve();await Promise.resolve();active--;return i;});
 assert.deepEqual(await loadAssetGroups(tasks),Array.from({length:11},(_,i)=>i));assert.equal(peak,4);assert.equal(active,0);
 const fault=new Error('asset failure');let settled=0,started=0;
 await assert.rejects(loadAssetGroups([()=>{throw fault;},async()=>{await Promise.resolve();settled++;},async()=>{await Promise.resolve();settled++;},async()=>{await Promise.resolve();settled++;},()=>{started++;}]),e=>e===fault);
 assert.equal(settled,3);assert.equal(started,0);
}


// Non-finite time and gain must not reach Canvas geometry or invent beats.
{
 const M=await import('../web/engine.js');
 const measured={periodFrames:60,confidence:.9};
 const data={tempo:measured,tempoSections:{sectionFrames:1200,sections:[measured,{periodFrames:30,confidence:.9}]}};
 for(const frame of [NaN,Infinity,-Infinity,-1,undefined]){
  assert.equal(M.tempoAtFrame(data,frame),null);
  assert.equal(M.localRhythm(.4,data,frame),.4);
 }
 for(const frameOffset of [NaN,Infinity,-Infinity,-1]){
  const bad={...data,frameOffset};
  assert.equal(M.tempoAtFrame(bad,1200),null);
  assert.equal(M.localRhythm(.4,bad,1200),.4);
 }
 assert.equal(M.tempoAtFrame(null,0),null);
 assert.equal(M.localRhythm(.4,null,0),.4);
 for(const beat of [NaN,Infinity,-Infinity,-1,0,1,2]){
  for(const frame of [0,1199,1200,1201,NaN]){
   assert.equal(M.localRhythm(beat,data,frame),Number.isFinite(beat)&&beat>=1?1:0);
  }
 }
 let reads=0;const watched={get tempoSections(){reads++;return data.tempoSections;}};
 for(let i=0;i<100;i++){assert.equal(M.localRhythm(0,watched,i),0);assert.equal(M.localRhythm(1,watched,i),1);}
 assert.equal(reads,0,'Silence and full beats must not recalculate tempo');
 const s={wave:Float32Array.from({length:64},(_,i)=>i/63)};
 for(const f of [NaN,Infinity,-Infinity,undefined])assert.equal(M.interpolatedWave(s,f),0);
 for(const gain of [NaN,Infinity,-Infinity])for(const [x,y] of M.waveformPoints(s,640,360,{gain})){assert(Number.isFinite(x));assert.equal(y,0);}
 console.log('Finite rhythm and waveform geometry PASS');
}

// Text metric settings, invalid layer inputs and cached particle directions.
{
 const M=await import('../web/engine.js');
 const metric={font:'',textAlign:'center',textBaseline:'middle',direction:'ltr',letterSpacing:'0px',measureText(text){return {width:text.length*(10+parseFloat(this.letterSpacing)),actualBoundingBoxLeft:0,actualBoundingBoxRight:text.length*(10+parseFloat(this.letterSpacing)),actualBoundingBoxAscent:7,actualBoundingBoxDescent:3};}};
 const opts={wrap:false,ink:true},first=M.layoutText(metric,'ABCDE',100,100,12,opts);
 metric.letterSpacing='4px';const spaced=M.layoutText(metric,'ABCDE',100,100,12,opts);
 assert.notEqual(first,spaced);assert.equal(spaced.ink.lines[0].advance,70);assert.equal(M.layoutText(metric,'ABCDE',100,100,12,opts),spaced);
 metric.letterSpacing='0px';assert.equal(M.layoutText(metric,'ABCDE',100,100,12,opts),first);
 const simple=M.layoutText(metric,'ABCDE',100,100,12,{wrap:false});assert.equal(simple.ink,undefined);
 const neutral={scale:1,opacity:1,x:0,y:0,rotation:0,signal:0};
 assert.deepEqual(M.layerMotion({},null,NaN),neutral);
 const bad={signal:'bass',opacity:NaN,rotation:Infinity,spin:NaN,scaleGain:Infinity,modulations:{moveX:{channel:'bass',gain:NaN}},animation:{rotation:{period:0,amplitude:1},moveY:{period:2,amplitude:Infinity}}};
 assert.deepEqual(M.layerMotion(bad,{bass:0},NaN),neutral);
 const o={seed:9,angle:-1.4,spread:.6,response:{channel:'bass',gain:NaN}};
 const s={bass:1};
 assert.deepEqual(M.particlePositions(s,2,640,360,o,40),M.particlePositions(s,2,640,360,{...o,response:{channel:'bass',gain:0}},40));
 for(const [t,w,h,n] of [[NaN,640,360,40],[0,0,360,40],[0,640,Infinity,40],[0,640,360,Infinity]])assert.deepEqual(M.particlePositions(s,t,w,h,o,n),[]);
 const valid={...o,response:{channel:'bass',gain:.8}};
 for(const n of [1,40,180,12,181]){const a=M.particlePositions(s,2,640,360,valid,n);assert.deepEqual(a,M.particlePositions(s,2,640,360,valid,n));assert(a.every(p=>Object.values(p).every(Number.isFinite)));}
 console.log('Text metric state, finite layers and cached particle directions PASS');
}

// Reuse text measurements within each font trial; sparse tempo data must
// fall back to the single validated change instead of throwing.
{
 const M=await import('../web/engine.js');
 const seen=new Set();let font='',reads=0;
 const metric={textAlign:'center',textBaseline:'middle',get font(){return font;},set font(value){font=value;seen.clear();},measureText(text){
  assert(!seen.has(text),'Repeated short measurement in the same font trial');seen.add(text);reads++;
  const size=Number(font.match(/([\d.]+)px/)?.[1]||12),width=[...text].length*size*.6;
  return {width,actualBoundingBoxLeft:width/2,actualBoundingBoxRight:width/2,actualBoundingBoxAscent:size*.75,actualBoundingBoxDescent:size*.25};
 }};
 const layout=M.layoutText(metric,'Сәлем мир '.repeat(12),90,60,40,{ink:true});
 assert(layout.fits);assert(reads>0);assert.equal(layout.lines.join(''),'Сәлем мир '.repeat(12));
 const change={frame:200,beforePeriodFrames:30,afterPeriodFrames:50},fallback={confidence:.9,periodFrames:30,change};
 const make=tempo=>({tempoSections:{sectionFrames:1200,sections:[tempo]}});
 const sparse={...fallback,changes:[,change]};
 for(let frame=0;frame<1200;frame+=15){
  assert.equal(M.tempoAtFrame(make(sparse),frame).periodFrames,M.tempoAtFrame(make(fallback),frame).periodFrames);
  assert.equal(M.localRhythm(.45,make(sparse),frame),M.localRhythm(.45,make(fallback),frame));
 }
 console.log('Text trial reuse and sparse tempo fallback PASS');
}

// Shared history must reject unsafe counters and preserve complete padded records.
{
 const M=await import('../web/engine.js'),n=80,stride=74,frames=new Float32Array(n*stride-3),wave=new Float32Array(n*64);
 for(let f=0;f<n;f++)if(f%12===0){frames[f*stride+65]=.8;frames[f*stride+68]=.8;frames[f*stride+69]=.8;frames[f*stride+70]=1;}
 const padded={n,stride,frames,wave},compact={n,stride:71,frames:Float32Array.from({length:n*71},(_,i)=>frames[Math.floor(i/71)*stride+i%71]),wave};
 for(const fn of [M.stageEventsAt,M.filmDollMotionAt,M.neonDanceMusicAt,M.thunderEventsAt,M.neonHexPulseHistory,M.nightDriveTailLevelsAt]){
  for(let f=0;f<n;f++)assert.deepEqual(fn(padded,f/60),fn(compact,f/60));
  for(const bad of [{...padded,frameOffset:Number.MAX_SAFE_INTEGER},{...padded,n:Number.MAX_SAFE_INTEGER},{...padded,stride:Number.MAX_SAFE_INTEGER},{...padded,frameOffset:2**54}])assert.deepEqual(fn(bad,0),fn(null,0));
 }
 assert.deepEqual(M.signalAt(padded,79/60),M.signalAt(compact,79/60));
 for(const sunsetAttacks of [[NaN],[Infinity],[-255]])assert.equal(M.sunsetPulseAt({n:1,sunsetAttacks},0),null);
 assert.deepEqual(M.sunsetPulseAt({n:1,sunsetAttacks:[255]},0),M.sunsetPulseAt({n:1,sunsetAttacks:[500]},0));
 const normal={scene:'layers',layers:[{type:'background',color:'#112233',colorReaction:{channel:'bass',from:'#112233',to:'#ffffff',gain:1}}]};
 const c=new Canvas(64,36),g=c.getContext('2d'),signal=M.emptySignal();signal.bass=1;
 M.render(g,normal,{},M.emptySignal(),0,64,36);const expected=captureFrame(g);
 M.render(g,{...normal,reactivity:{bass:NaN},bindings:{bad:null,constructor:{channel:'bass',gain:NaN}}},{},signal,0,64,36);
 assert(expected.equals(captureFrame(g)),'Invalid gain must not invent a reaction');
 console.log('Safe audio history bounds, compact and padded parity, finite render bindings PASS');
}

// Reusable textures retain their original accounting even if a caller resizes one.
{
 const M=await import('../web/engine.js'),c=new Canvas(32,32),g=c.getContext('2d'),paint=(d,i)=>{d[i]=35;d[i+1]=90;d[i+2]=180;d[i+3]=255;};
 const before=M.stageTextureMemory(),a=M.stageTexture(g,'test:resized-texture',8,4,paint);
 const first=M.stageTextureMemory();assert.equal(first.bytes-before.bytes,128);
 a.width=16;
 const b=M.stageTexture(g,'test:resized-texture',8,4,paint);
 assert.notEqual(a,b);assert.equal(b.width,8);assert.equal(b.height,4);
 assert.deepEqual(M.stageTextureMemory(),first);
 assert.equal(M.stageTexture(g,'test:resized-texture',8,4,paint),b);
 let nested=false;const beforeNested=M.stageTextureMemory();
 const outer=M.stageTexture(g,'test:nested-texture-accounting',8,4,(d,i,x,y)=>{
  if(!nested){nested=true;M.stageTexture(g,'test:nested-texture-accounting',8,4,paint);}
  paint(d,i,x,y);
 });
 const afterNested=M.stageTextureMemory();
 assert.equal(afterNested.bytes-beforeNested.bytes,128);assert.equal(afterNested.entries-beforeNested.entries,1);
 assert.equal(M.stageTexture(g,'test:nested-texture-accounting',8,4,paint),outer);
 for(const [w,h] of [[0,4],[4,-1],[2.5,4],[Infinity,4],[Number.MAX_SAFE_INTEGER,4]])assert.throws(()=>M.stageTexture(g,'test:bad-size',w,h,paint),RangeError);
 assert.deepEqual(Array.from(readRaster(b.getContext('2d'),0,0,1,1).data),[35,90,180,255]);
 for(const key of ['car','road','sky','city','lamp','shoulder']){
  const x=M.nightDriveAtlasRect(key),original=x.slice();x[0]=-999;
  assert.deepEqual(M.nightDriveAtlasRect(key),original);
 }
 console.log('Native texture resize accounting and atlas isolation PASS');
}

// A disk-analysis boundary must not discard still-visible measured pulses.
{
 const M=await import('../web/engine.js'),stride=71,n=1237,frames=new Float32Array(n*stride),wave=new Float32Array(n*64);
 const full={n,stride,frames,wave};
 for(const at of [575,598,600,601,1179,1198,1200]){frames[at*stride+65]=.9;frames[at*stride+69]=1;frames[at*stride+70]=1;}
 const block=start=>({n:Math.min(600,n-start),stride,frameOffset:start,frames:frames.subarray(start*stride,Math.min(start+600,n)*stride),wave:wave.subarray(start*64,Math.min(start+600,n)*64)});
 assert.equal(M.NEON_HEX_HISTORY_FRAMES,37);
 for(const boundary of [600,1200])for(let i=-1;i<40;i++)for(const fraction of [-.49,0,.49]){
  const clock=(boundary+i+fraction)/60,frame=Math.min(n-1,Math.max(0,Math.round(clock*60))),start=Math.floor(frame/600)*600;
  assert.deepEqual(M.neonHexPulseHistory(block(start),clock-start/60,start?block(start-600):null),M.neonHexPulseHistory(full,clock),'Pulse history across block '+boundary+' at '+clock);
 }
 assert(M.neonHexPulseHistory(block(600),0,block(0)).some(x=>x>0));
 const silence=M.emptySignal();
 for(const invalid of [null,{...full,n:0},{...full,stride:70},{...full,frames:new Float32Array(2)},{...full,wave:new Float32Array(2)}])assert.deepEqual(M.signalAt(invalid,0),silence);
 assert.deepEqual(M.signalAt(full,NaN),silence);
 assert.deepEqual(M.signalAt(full,Infinity),silence);
 assert.equal(M.signalAt(full,10).beat,1);
 assert.equal(M.visualWaveSample({},0),0);
 assert.equal(M.rhythmEnvelope(.5,{periodFrames:60}),.5);
 console.log('Disk audio history parity and incomplete analysis safety PASS');
}

// Fractional particle age must not freeze at intermediate disk block ends.
{
 const M=await import('../web/engine.js'),n=1237,stride=71,frames=new Float32Array(n*stride);
 const full={n,stride,frames};
 for(const at of [570,598,600,1175,1198,1200,1234]){frames[at*stride+65]=.8;frames[at*stride+68]=.8;frames[at*stride+69]=.9;frames[at*stride+70]=1;}
 const block=start=>({n:Math.min(600,n-start),stride,frameOffset:start,timelineFrames:n,frames:frames.subarray(start*stride,Math.min(start+600,n)*stride)});
 for(const boundary of [600,1200,1237])for(let i=-5;i<=5;i++)for(const fraction of [-.49,-.25,0,.25,.49]){
  const clock=(boundary+i+fraction)/60,frame=Math.min(n-1,Math.max(0,Math.round(clock*60))),start=Math.floor(frame/600)*600;
  assert.deepEqual(M.stageEventsAt(block(start),clock-start/60,start?block(start-600):null),M.stageEventsAt(full,clock),'Particle age at '+clock);
 }
 assert(M.stageEventsAt(full,599.25/60).length>0);
 assert.notDeepEqual(M.stageEventsAt(full,599.25/60),M.stageEventsAt(full,599/60));
 for(const invalid of [null,{n:1,stride:71},{...full,stride:70},{...full,n:0}])assert.deepEqual(M.stageEventsAt(invalid,0),[]);
 assert.deepEqual(M.stageEventsAt(full,NaN),[]);
 console.log('Fractional particle timeline and incomplete analysis PASS');
}

// Shared history readers must preserve all valid cues and reject malformed analysis.
{
 const M=await import('../web/engine.js'),n=1260,stride=71,frames=new Float32Array(n*stride);
 const full={n,stride,frames};
 for(let f=0;f<n;f++)for(let k=64;k<71;k++)frames[f*stride+k]=(f%17===0||f%29===0)?(k-63)/8:((f*7+k*3)%37)/180;
 const block=start=>({n:Math.min(600,n-start),stride,frameOffset:start,frames:frames.subarray(start*stride,Math.min(start+600,n)*stride)});
 for(const fn of [M.filmDollMotionAt,M.neonDanceMusicAt,M.thunderEventsAt,M.nightDriveTailLevelsAt]){
  for(const boundary of [600,1200])for(let i=-4;i<48;i++){
   const frame=boundary+i,start=Math.floor(frame/600)*600;
   assert.deepEqual(fn(block(start),(frame-start)/60,start?block(start-600):null),fn(full,frame/60));
  }
  const neutral=fn(null,0);
  for(const bad of [{n:1,stride:71},{...full,stride:1},{...full,n:0}])assert.deepEqual(fn(bad,0),neutral);
  assert.deepEqual(fn(full,NaN),neutral);assert.deepEqual(fn(full,Infinity),neutral);
  const incomplete={n:1,stride,frames:new Float32Array(0)};
  const silent={n:1,stride,frames:new Float32Array(stride)};
  assert.deepEqual(fn(incomplete,0),fn(silent,0));
 }
 const cue={n:2,sunsetAttacks:new Uint8Array([255,0])};
 assert.equal(M.sunsetPulseAt(cue,Infinity),null);
 assert.equal(M.sunsetPulseAt(cue,NaN),null);
 console.log('Shared music history and bounded transient search PASS');
}

// Corrupt or incomplete history frames cannot inject synthetic musical cues.
{
 const M=await import('../web/engine.js'),stride=71;
 const silent={n:1,stride,frames:new Float32Array(stride)};
 const truncated={n:1,stride,frames:new Float32Array(stride-1).fill(1)};
 const invalid={n:1,stride,frames:new Float32Array(stride).fill(Infinity)};
 const previous={n:2,stride,frameOffset:0,frames:new Float32Array(2*stride-1).fill(1)};
 const clean={n:2,stride,frameOffset:0,frames:new Float32Array(2*stride)};
 clean.frames.fill(1,0,stride);
 const current={...silent,frameOffset:2};
 for(const fn of [M.stageEventsAt,M.neonHexPulseHistory,M.filmDollMotionAt,M.neonDanceMusicAt,M.thunderEventsAt]){
  assert.deepEqual(fn(truncated,0),fn(silent,0));
  assert.deepEqual(fn(invalid,0),fn(silent,0));
  assert.deepEqual(fn(current,0,previous),fn(current,0,clean));
 }
 console.log('Complete finite audio history frames PASS');
}

// The render-facing signal must not leak non-finite samples, while valid
// analysis keeps its original zero-copy typed-array views.
{
 const M=await import('../web/engine.js'),stride=71,n=3;
 const frames=new Float32Array(n*stride).fill(.25),wave=new Float32Array(n*64).fill(-.5);
 const data={n,stride,frames,wave};
 const good=M.signalAt(data,0);
 assert.equal(good.bands.buffer,frames.buffer);
 assert.equal(good.wave.buffer,wave.buffer);
 for(const bad of [NaN,Infinity,-Infinity]){
  const damagedFrames=frames.slice(),damagedWave=wave.slice();
  damagedFrames[stride+3]=bad;damagedFrames[stride+65]=bad;damagedFrames[stride+70]=bad;damagedWave[64+9]=bad;
  const damaged={...data,frames:damagedFrames,wave:damagedWave};
  const cleanFrames=damagedFrames.slice(),cleanWave=damagedWave.slice();
  cleanFrames[stride+3]=0;cleanFrames[stride+65]=0;cleanFrames[stride+70]=0;cleanWave[64+9]=0;
  const clean={...data,frames:cleanFrames,wave:cleanWave};
  assert.deepEqual(M.signalAt(damaged,1/60),M.signalAt(clean,1/60));
  assert.deepEqual(M.nightDriveTailLevelsAt(damaged,2/60),M.nightDriveTailLevelsAt(clean,2/60));
  assert(Object.is(damagedFrames[stride+3],bad));
  assert(Object.is(damagedWave[64+9],bad));
  assert.equal(M.signalAt(damaged,0).bands.buffer,damagedFrames.buffer);
  assert.equal(M.signalAt(damaged,0).wave.buffer,damagedWave.buffer);
 }
 assert.deepEqual(M.signalAt({...data,frameOffset:NaN},0),M.emptySignal());
 console.log('Finite render signal and zero-copy valid audio PASS');
}

// Shared spectral layers and colour bindings also receive signals directly.
{
 const M=await import('../web/engine.js'),s=M.emptySignal();
 s.bands.fill(.25);
 for(const bad of [NaN,Infinity,-Infinity]){
  const damaged={...s,bands:s.bands.slice()},clean={...s,bands:s.bands.slice()};
  damaged.bands[17]=bad;clean.bands[17]=0;
  for(const count of [8,13,64,128])for(const mirror of [false,true]){
   assert.deepEqual(M.spectrumLevels(damaged,{curve:'soft'},count,mirror),M.spectrumLevels(clean,{curve:'soft'},count,mirror));
  }
  assert.equal(M.reactionValue({channel:'band',band:[0,63]},damaged),M.reactionValue({channel:'band',band:[0,63]},clean));
 }
 assert.deepEqual(M.spectrumLevels({}, {}, 13),new Float32Array(13));
 for(const band of [null,[],[4,3],[-1,4],[0,64],[0,Infinity]]){
  assert.equal(M.reactionValue({channel:'band',band},s),0);
  if(band!==null)assert.deepEqual(M.spectrumLevels(s,{band},8),new Float32Array(8));
 }
 for(const threshold of [1,NaN,Infinity,-.2]){
  assert.equal(M.reactionValue({channel:'band',band:[0,63],threshold},s),0);
  assert.deepEqual(M.spectrumLevels(s,{threshold},8),new Float32Array(8));
 }
 for(const rule of [{from:null,to:'#ffffff'},{from:'#gggggg',to:'#ffffff'},{from:'#000000',to:'#ffffff',gain:NaN}]){
  assert.equal(M.reactionColor('#123456',{...rule,channel:'bass'},s),'#123456');
 }
 console.log('Shared spectrum and colour input guards PASS');
}

// Repeated upsampled cells must reuse only values from the current call.
{
 const M=await import('../web/engine.js'),s=M.emptySignal();
 for(const count of [0,-1,2.5,NaN,Infinity,4097,Number.MAX_SAFE_INTEGER]){
  assert.equal(M.spectrumLevels(s,{},count).length,0);
  assert.deepEqual(M.particlePositions(s,0,640,360,{},count),[]);
 }
 assert.deepEqual(M.spectrumLevels(s,null,64),M.spectrumLevels(s,{},64));
 assert.equal(M.spectrumLevels(s,{},4096,true).length,4096);
 for(const count of [127,128,129,180,181,4096])for(const direction of ['forward','reverse']){
  const spectrum=M.spectrumLevels({bands:Float32Array.from({length:64},(_,i)=>i/63)},{direction},count,true);
  for(let i=0;i<count;i++)assert.equal(spectrum[i],spectrum[count-1-i]);
 }
 let reads=0,value=.25;
 const bands=new Proxy([], {get(target,key){if(key==='12'){reads++;return value;}return Reflect.get(target,key);}});
 for(const mirror of [false,true])for(const direction of ['forward','reverse']){
  const o={band:[12,12],curve:'soft',direction,gain:.8};
  reads=0;value=.25;const a=M.spectrumLevels({bands},o,128,mirror);
  assert.equal(reads,1);assert(a.every(v=>v===Math.fround(.4)));
  reads=0;value=1;const b=M.spectrumLevels({bands},o,128,mirror);
  assert.equal(reads,1);assert(b.every(v=>v===Math.fround(.8)));
  assert(a.every(v=>v===Math.fround(.4)));
 }
 reads=0;assert.equal(M.reactionValue({channel:'band',band:[12,12],threshold:1},{bands}),0);assert.equal(reads,0);
 console.log('Shared spectrum upsampling and frame isolation PASS');
}

// Shared captions reuse metrics, but not dimensions or outline decisions.
{
 const M=await import('../web/engine.js');
 let reads=0,advance=20;
 const c={font:'',textAlign:'center',textBaseline:'middle',globalAlpha:1,save(){},restore(){},measureText(){reads++;return {width:advance,actualBoundingBoxLeft:advance/2,actualBoundingBoxRight:advance/2,actualBoundingBoxAscent:5,actualBoundingBoxDescent:5};},fillText(){},strokeText(){}};
 const box={x:50,y:30,w:100,h:60,size:12},passes=[{color:'#fff'},{color:'#333',dx:2}];
 M.invalidateTextMetrics();M.sceneCaption(c,'cache',box,passes);const first=reads;
 M.sceneCaption(c,'cache',box,passes);assert.equal(reads,first);
 c.letterSpacing='2px';M.sceneCaption(c,'cache',box,passes);assert(reads>first);
 const before=reads;advance=25;M.invalidateTextMetrics();M.sceneCaption(c,'cache',box,passes);assert(reads>before);
 for(const [w,h] of [[0,720],[720,0],[-1,720],[Infinity,720],[NaN,720],[1e308,1e-308]])assert.throws(()=>M.render({}, {}, {}, M.emptySignal(),0,w,h),RangeError);
 console.log('Shared caption metric reuse and render dimension guards PASS');
}

// Invalid shared effects must not feed NaN/Infinity into Canvas.
{
 const M=await import('../web/engine.js'),s=M.emptySignal();
 for(const key of ['speed','angle','seed','size','spread','travel','sizeGain','opacity','opacityGain']){
  for(const value of [NaN,Infinity,-Infinity])assert.deepEqual(M.particlePositions(s,1,640,360,{[key]:value},40),[]);
 }
 assert.deepEqual(M.particlePositions(s,1e308,640,360,{speed:1e308},40),[]);
 const motion=M.layerMotion({spin:1e308,signal:'bass',moveX:1e308,animation:{moveX:{period:4,amplitude:1e308,wave:'cosine'}}},{bass:1},1e308);
 assert(Object.values(motion).every(Number.isFinite));
 assert.throws(()=>M.render({}, {}, {}, s,0,Number.MIN_VALUE,Number.MIN_VALUE),RangeError);
 for(const v of [0,.1,.5,.999,1]){s.bass=v;assert.equal(M.reactionColor('#ffffff',{from:'#ABCDEF',to:'#123456',channel:'bass'},s),'#'+[171,205,239].map((a,i)=>Math.round(a+([18,52,86][i]-a)*v).toString(16).padStart(2,'0')).join(''));}
 console.log('Shared finite effects and colour conversion PASS');
}

// Reject invalid frame time before touching Canvas, including huge input
// that would otherwise reach scene-specific loops.
{
 const M=await import('../web/engine.js'),s=M.emptySignal();
 for(const time of [NaN,Infinity,-Infinity])assert.throws(()=>M.render({}, {}, {}, s,time,1280,720),RangeError);
 console.log('Nonfinite render time rejected before drawing PASS');
}

// Nested render failures must not leak one frame's photo opacity into another.
{
 const M=await import('../web/engine.js'),image={width:8,height:8},images={photo:image,alias:image};
 const preset={scene:'layers',layers:[{type:'image',asset:'photo'},{type:'image',asset:'photo'}]};
 const model=opacity=>({[M.APPEARANCE]:{photo:{photo:{opacity}}}});
 function context(draw){
  const stack=[];
  return {globalAlpha:1,save(){stack.push(this.globalAlpha);},restore(){this.globalAlpha=stack.pop();},
   setTransform(){},clearRect(){},translate(){},rotate(){},scale(){},beginPath(){},roundRect(){},clip(){},
   createLinearGradient(){return {addColorStop(){}};},fillRect(){},drawImage(){draw?.(this.globalAlpha);}};
 }
 for(const failure of ['save','restore','draw']){
  const seen=[],inner=context(()=>{if(failure==='draw')throw Error('inner draw');});
  if(failure==='save')inner.save=()=>{throw Error('inner save');};
  if(failure==='restore')inner.restore=()=>{throw Error('inner restore');};
  const outer=context(alpha=>{
   seen.push(alpha);
   if(seen.length===1)assert.throws(()=>M.render(inner,preset,model(90),M.emptySignal(),0,64,36,images),/inner/);
  });
  M.render(outer,preset,model(30),M.emptySignal(),0,64,36,images);
  assert.deepEqual(seen,[.3,.3]);
  assert.equal(outer.globalAlpha,1);
 }
 for(const [photo,expected] of [[{},1],[{photo:{opacity:100}},1],[{photo:{opacity:20}},.2],[{photo:{opacity:20},alias:{opacity:100}},1],[{photo:{opacity:100},alias:{opacity:20}},.2],[{photo:null},1]]){
  const seen=[],g=context(v=>seen.push(v));
  M.render(g,preset,{[M.APPEARANCE]:{photo}},M.emptySignal(),0,64,36,images);
  assert.deepEqual(seen,[expected,expected]);
 }
 console.log('Render opacity scope and nested failure recovery PASS');
}

// A non-adjacent or shortened analysis block must never be treated as adjacent.
{
 const M=await import('../web/engine.js'),stride=71,n=130,frames=new Float32Array(n*stride);
 for(let f=0;f<65;f++)for(let k=0;k<68;k++)frames[f*stride+k]=.8;
 const full={n,stride,frames};
 const block=(start,end)=>({n:end-start,stride,frameOffset:start,frames:frames.subarray(start*stride,end*stride)});
 const previous=block(0,65),next=block(100,130);
 for(let i=0;i<30;i++)assert.deepEqual(M.nightDriveTailLevelsAt(next,i/60,previous),M.nightDriveTailLevelsAt(full,(100+i)/60));
 // A short previous block with real non-zero absolute offset is also valid.
 const prior=block(55,65),current=block(65,100);
 for(let i=0;i<35;i++)assert.deepEqual(M.nightDriveTailLevelsAt(current,i/60,prior),M.nightDriveTailLevelsAt({n:45,stride,frames:frames.subarray(55*stride,100*stride)},(i+10)/60));
 console.log('Explicit audio history offsets and missing block coverage PASS');
}

// Common renderer contracts: invalid dictionary keys use the documented fallback.
{
 const M=await import('../web/engine.js');
 for(const get of [M.nightDriveAtlasRect,M.moonDriftAtlasRect,M.midnightArtRect]){
  for(const key of ['__proto__','constructor','toString','hasOwnProperty','missing',null,123])assert.equal(get(key),null);
 }
 const c=new Canvas(64,36),g=c.getContext('2d'),p={scene:'layers',layers:[{type:'text',text:'SONO',x:.5,y:.5,width:.7,height:.3,color:'#ffffff'}]},m={},s=emptySignal();
 render(g,p,m,s,0,64,36);const expected=captureFrame(g);
 for(const scene of ['__proto__','constructor','toString','hasOwnProperty','missing']){
  render(g,{...p,scene},m,s,0,64,36);
  assert(expected.equals(captureFrame(g)),'Unknown scene must use the same layer renderer');
 }
 const paint=(d,i)=>{d[i]=30;d[i+1]=80;d[i+2]=170;d[i+3]=255;},key='test:dimension-aware-texture';
 const a=M.stageTexture(g,key,8,4,paint),b=M.stageTexture(g,key,4,8,paint);
 assert.equal(a.width,8);assert.equal(a.height,4);assert.equal(b.width,4);assert.equal(b.height,8);
 assert.notEqual(a,b);assert.equal(M.stageTexture(g,key,8,4,paint),a);assert.equal(M.stageTexture(g,key,4,8,paint),b);
 assert(M.stageTextureMemory().bytes<=M.stageTextureMemory().limit);
 console.log('Native renderer: dictionary fallback and dimension-aware material cache PASS');
}

// Near-social preview sizes must reuse integer-sized light buffers.
for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900],[799,999],[999,1000],[1080,1350]]){const a=haloLightBufferSize(w,h);assert(Number.isInteger(a.width)&&Number.isInteger(a.height)&&a.width>0&&a.height>0);assert.deepEqual(a,haloLightBufferSize(w,h));}

// The ink cache must distinguish Canvas baselines; reuse only matching geometry.
{
 const c=new Canvas(320,160),g=c.getContext('2d'),opts={font:'Arial, sans-serif',ink:true,wrap:false};
 g.textAlign='center';g.textBaseline='middle';
 const middle=layoutText(g,'Ag',280,140,32,opts);
 g.textBaseline='top';const top=layoutText(g,'Ag',280,140,32,opts);
 assert.notEqual(top,middle,'Different baselines cannot share cached ink');
 assert.equal(layoutText(g,'Ag',280,140,32,opts),top);
 g.textBaseline='middle';assert.equal(layoutText(g,'Ag',280,140,32,opts),middle);
 const reference=new Canvas(320,160).getContext('2d');reference.textAlign='center';reference.textBaseline='top';
 assert.deepEqual(top,layoutText(reference,'Ag',280,140,32,opts),'Cached result must match fresh context');
 console.log('Native typography: baseline-specific ink cache PASS');
}

// Font loading invalidates painted titles, not only text measurements.
{
 for(const [scene,layout] of [['electric',electricLayout],['whiteRelief',whiteReliefLayout]]){
  const w=1280,h=720,c=new Canvas(w,h),g=c.getContext('2d'),b=layout(w,h).title;
  const draw=g.drawImage.bind(g),model={title:'Қазақ Artist '+scene},s=emptySignal();
  let surfaces=[];
  g.drawImage=(...args)=>{const [im,x,y]=args;if(args.length===3&&Math.abs(x-(b.x-im.width/2))<1e-7&&Math.abs(y-(b.y-im.height/2))<1e-7)surfaces.push(im);return draw(...args);};
  const frame=()=>{surfaces=[];render(g,{scene},model,s,0,w,h);assert(surfaces.length>0,scene+' painted title');return surfaces.at(-1);};
  const first=frame(),pixels=captureFrame(g);
  assert.equal(frame(),first,scene+' reuses unchanged title surface');
  invalidateTextMetrics();
  assert.notEqual(frame(),first,scene+' rebuilds title after font invalidation');
  assert(captureFrame(g).equals(pixels),scene+' unchanged fonts must preserve frame pixels');
 }
 console.log('Native typography: raster title caches follow font invalidation PASS');
}

// A newly decoded resource must never inherit a raster derived from old pixels.
{
 const M=await import('../web/engine.js');
 const atlas=(w,h,color)=>{const a=new Canvas(w,h),g=a.getContext('2d');g.fillStyle=color;g.fillRect(0,0,w,h);return a;};
 const a=atlas(480,560,'#ef1010'),b=atlas(480,560,'#1040ef'),c=new Canvas(640,360),g=c.getContext('2d'),s=emptySignal();
 const frame=art=>{render(g,{scene:'christmas'},{title:'',subtitle:''},s,0,640,360,{[CHRISTMAS_ART_ASSET]:art});return captureFrame(g);};
 const first=frame(a);assert(frame(a).equals(first),'same Christmas atlas is stable');
 const second=frame(b);assert(!second.equals(first),'new Christmas atlas changes the rendered frame');
 assert(frame(b).equals(second));assert(frame(a).equals(first),'restored atlas restores exact pixels');
 const titleA=atlas(64,32,'#ff1010'),titleB=atlas(64,32,'#1030ff'),l=M.thunderLayout(640,360),m={title:'CACHE'};
 const x=M.thunderTitle(g,m,l,titleA),y=M.thunderTitle(g,m,l,titleB);
 assert.equal(M.thunderTitle(g,m,l,titleA).image,x.image);
 assert.notEqual(x.image,y.image,'new title texture rebuilds metal raster');
 assert.deepEqual(x.anchors,y.anchors,'texture replacement preserves glyph contact geometry');
 assert(!captureFrame(x.image.getContext('2d')).equals(captureFrame(y.image.getContext('2d'))),'replacement texture changes title pixels');
 console.log('Native raster source identity: Christmas and metal title PASS');
}

// Real native raster regression: exporting PNG and reading multiple regions
// must not change semitransparent pixels or compare different composited frames.
{
 const c=new Canvas(32,24),g=c.getContext('2d'),im=g.createImageData(32,24);
 for(let y=0;y<24;y++)for(let x=0;x<32;x++){
  const i=(y*32+x)*4,a=((y%8)*32+x)*73%256;
  im.data.set([100+Math.floor(y/8)*50,120,140,a],i);
 }
 g.putImageData(im,0,0);
 const png=c.toBufferSync('png'),whole=readRaster(g,0,0,32,24).data,snapshot=captureRaster(g);
 assert.deepEqual(snapshot().data,whole);
 const changed=snapshot();changed.data.fill(0);assert.deepEqual(snapshot().data,whole);
 for(let repeat=0;repeat<3;repeat++)for(let tone=0;tone<3;tone++){
  const region=readRaster(g,0,tone*8,32,8).data;
  assert.deepEqual(snapshot(0,tone*8,32,8).data,region);
  for(let i=3;i<region.length;i+=4){
   assert.equal(region[i],im.data[i+tone*8*32*4]);
   assert.equal(region[i],whole[i+tone*8*32*4]);
  }
 }
 assert(c.toBufferSync('png').equals(png),'Raster reads must not alter encoded frame');
 const edge=readRaster(g,-1,-1,2,2).data;assert.deepEqual(snapshot(-1,-1,2,2).data,edge);assert.deepEqual([...edge.slice(0,12)],Array(12).fill(0));assert.deepEqual([...edge.slice(12)],[...whole.slice(0,4)]);
 console.log('Native RGBA snapshot preserves all translucent pixels across PNG export and repeated reads: PASS');
}
// The catalog compares complete lossless pixels; PNG size checks stay separate.
// Verify the old and new equality decisions with actual Skia, including alpha.
{
 let checked=0;
 for(const [w,h] of [[32,24],[640,360],[360,640],[480,480],[480,600]]){
  const c=new Canvas(w,h),g=c.getContext('2d');
  const paint=n=>{g.clearRect(0,0,w,h);for(let i=0;i<80;i++){g.fillStyle=`rgba(${(i*13+n)%256},${i*37%256},${i*77%256},${i%9/8})`;g.fillRect((i*19)%w,(i*31)%h,Math.max(1,w/3),Math.max(1,h/4));}g.fillStyle=`rgba(0,0,0,${n/255})`;g.fillRect(w-1,h-1,1,1);};
  let p,raw;
  for(const n of [0,0,1,1,100,100,255,255,0]){
   paint(n);const png=c.toBufferSync('png'),frame=captureFrame(g);
   assert(frame.equals(captureFrame(g)));assert(png.equals(c.toBufferSync('png')));
   if(p){assert.equal(p.equals(png),raw.equals(frame));checked++;}
   const image=await loadImage(png),d=new Canvas(w,h),dg=d.getContext('2d');dg.drawImage(image,0,0);
   const decoded=captureFrame(dg);for(let i=3;i<frame.length;i+=4)if(decoded[i]!==frame[i])assert.equal(decoded[i],frame[i],'Decoded alpha at pixel '+(i>>2));
   p=png;raw=frame;
  }
 }
 assert.equal(checked,40);
 console.log('Native PNG and raw RGBA equality agree across 40 frame pairs and five sizes: PASS');
}
// Compare every region of an unchanged atlas with independent native reads.
{
 const c=new Canvas(80,64),g=c.getContext('2d');
 for(let i=0;i<12;i++){g.fillStyle='rgba('+(i*21)+',100,180,'+(i/12)+')';g.fillRect(i*5,i*3,24,24);}
 const snapshot=captureRaster(g);
 for(let row=0;row<4;row++)for(let col=0;col<5;col++){
  const bounds=[col*16,row*16,16,16];
  assert.deepEqual(snapshot(...bounds),readRaster(g,...bounds));
 }
 console.log('Unchanged atlas snapshot: all 20 regions match independent raw reads PASS');
}

const home=mkdtempSync(join(tmpdir(),'sono-render-'));
let child;
try {
  child=startTestServer(home);
  const base=await child.ready;
  const response=await fetch(base+'/api/presets',{signal:AbortSignal.timeout(60000)}); assert(response.ok);
  const {presets,errors}=await response.json(); assert.equal(errors.length,0); assert.equal(presets.length,103);assert(!presets.some(p=>p.id==='13-skull'||p.scene==='skull'));
  const [backstageImage,darkWatersImages,cassetteImage,lakePersonImage,christmasArtImage,chromeDjArt,sunsetWaterImage,clubDriverImage,hudBackgroundImage,silverOrbitImage,turbineAtlas,nightDriveArt,moonlitArt,alpineArt,stormArt,mysticAssets,rockArt,hexAssets,retroAssets,cyanAssets,sunsetVinylAssets,crimsonVinylAssets]=await loadAssetGroups([
   ()=>loadBackstageAsset(base,presets.find(p=>p.id==='17-backstage')),
   ()=>loadDarkWatersAssets(base,presets.find(p=>p.id==='19-dark-waters')),
   ()=>loadCassetteAsset(base,presets.find(p=>p.id==='09-cassette')),
   ()=>loadLakePersonAsset(base,presets.find(p=>p.id==='14-lake')),
   ()=>loadChristmasArt(base,presets.find(p=>p.id==='15-christmas')),
   ()=>loadChromeDjArt(base,presets.find(p=>p.id==='23-chrome-dj')),
   ()=>loadSunsetWater(base,presets.find(p=>p.id==='02-sunset')),
   ()=>loadClubDriver(base,presets.find(p=>p.id==='04-club')),
   ()=>loadHudBackground(base,presets.find(p=>p.id==='06-hud')),
   ()=>loadSilverOrbitAsset(base,presets.find(p=>p.id==='22-silver-orbit')),
   ()=>loadTurbineAtlas(base,presets.find(p=>p.id==='24-turbine-corridor')),
   ()=>loadNightDriveArt(base,presets.find(p=>p.id==='25-night-drive')),
   ()=>loadMoonlitArt(base,presets.find(p=>p.id==='28-moonlit-resonance')),
   ()=>loadAlpineArt(base,presets.find(p=>p.id==='29-alpine-resonance')),
   ()=>loadStormArt(base,presets.find(p=>p.id==='30-storm-haze')),
   ()=>loadMysticAssets(base,presets.find(p=>p.id==='31-mystic-candle')),
   ()=>loadBlueRockArt(base,presets.find(p=>p.id==='32-blue-rock')),
   ()=>loadNeonHexAssets(base,presets.find(p=>p.id==='33-neon-hex')),
   ()=>loadRetroArt(base,presets.find(p=>p.id==='34-retro-lights')),
   ()=>loadCyanCrowdArt(base,presets.find(p=>p.id==='37-cyan-crowd')),
   ()=>loadVinylAssets(base,presets.find(p=>p.id==='35-sunset-vinyl')),
   ()=>loadVinylAssets(base,presets.find(p=>p.id==='36-crimson-vinyl'))
  ]);
 const {cyanCrowdDetailClean:cleanJointSource,cyanCrowdDetailTone}=await import('../web/engine.js'),jointSource=cyanAssets['cyan-crowd-detail.webp'],jointProbe=new Canvas(768,512).getContext('2d');
 // All 256 alpha values must survive tinting exactly.
 const toneFixture=new Uint8ClampedArray(256*4);
 for(let a=0;a<256;a++)toneFixture.set([100,120,140,a],a*4);
 const shadowTone=cyanCrowdDetailTone(toneFixture,0),neutralTone=cyanCrowdDetailTone(toneFixture,1),lightTone=cyanCrowdDetailTone(toneFixture,2);
 assert.deepEqual(neutralTone,toneFixture);
 for(let a=0;a<256;a++){const i=a*4;assert.equal(shadowTone[i+3],a);assert.equal(lightTone[i+3],a);if(a){assert(shadowTone[i]<toneFixture[i]);assert(lightTone[i]>toneFixture[i]);}}
 jointProbe.drawImage(jointSource,0,0);const jointRaw=readRaster(jointProbe,0,0,768,512).data,jointClean=cleanJointSource(jointProbe,jointSource);
 assert.equal(jointClean,cleanJointSource(jointProbe,jointSource));const jointPixels=readRaster(jointClean.getContext('2d'),0,0,768,512).data;
 for(let cell=0;cell<6;cell++){let before=0,after=0;for(let y=0;y<256;y++)for(let x=0;x<256;x++){const i=(((Math.floor(cell/3)*256+y)*768)+cell%3*256+x)*4+3;if(!(jointPixels[i]<=jointRaw[i]))assert(jointPixels[i]<=jointRaw[i],'Joint alpha at pixel '+(i>>2));if(jointRaw[i]>=96){before++;if(jointPixels[i]>0)after++;}}assert(before>0&&after/before>=.90,'retain connected original detail silhouette');}
 const {cyanCrowdPeopleMip,cyanCrowdPeopleClean}=await import('../web/engine.js'),crowdAtlas=cyanAssets['cyan-crowd-people.webp'],crowdProbe=new Canvas(400,320),crowdMip=cyanCrowdPeopleMip(crowdProbe.getContext('2d'),crowdAtlas);assert.equal(crowdMip.width,400);assert.equal(crowdMip.height,320);assert.equal(cyanCrowdPeopleMip(crowdProbe.getContext('2d'),crowdAtlas),crowdMip);crowdProbe.getContext('2d').drawImage(crowdMip,0,0);assert(crowdProbe.toBufferSync('png').length>1000);const cleanedCrowd=cyanCrowdPeopleClean(crowdProbe.getContext('2d'),crowdAtlas);assert.equal(cleanedCrowd.width,800);assert.equal(cleanedCrowd.height,640);assert.equal(cyanCrowdPeopleClean(crowdProbe.getContext('2d'),crowdAtlas),cleanedCrowd);const rawCrowd=new Canvas(800,640),rawCtx=rawCrowd.getContext('2d');rawCtx.drawImage(crowdAtlas,0,0);const cleanCtx=cleanedCrowd.getContext('2d'),rawSnapshot=captureRaster(rawCtx),cleanSnapshot=captureRaster(cleanCtx);for(let row=0;row<4;row++)for(let col=0;col<5;col++){const a=rawSnapshot(col*160,row*160,160,160).data,b=cleanSnapshot(col*160,row*160,160,160).data;let old=0,now=0;for(let i=3;i<a.length;i+=4){if(!(b[i]<=a[i]))assert(b[i]<=a[i],'Crowd alpha at pixel '+(i>>2));if(a[i])old++;if(b[i])now++;}assert(now>0&&now>=old*.60);}const detailArt=cyanAssets['cyan-crowd-detail.webp'],detailCtx=new Canvas(768,512).getContext('2d');detailCtx.drawImage(detailArt,0,0);const detailSourceSnapshot=captureRaster(detailCtx);for(let row=0;row<2;row++)for(let col=0;col<3;col++){const d=detailSourceSnapshot(col*256,row*256,256,256).data;let visible=0,clear=0;for(let i=3;i<d.length;i+=4){if(d[i]>0)visible++;else clear++;}assert(visible>1500&&clear>1000,'independent generated detail sprite');}const {cyanCrowdDetailAtlas:detailAtlas,cyanCrowdDjArt:detailDj}=await import('../web/engine.js');const generated=detailAtlas(detailCtx,cyanAssets['cyan-crowd-art.webp'],detailArt);assert.equal(generated.width,1280);assert.equal(generated.height,768);assert.equal(detailAtlas(detailCtx,cyanAssets['cyan-crowd-art.webp'],detailArt),generated);assert(!generated.toBufferSync('png').equals(detailAtlas(detailCtx,cyanAssets['cyan-crowd-art.webp']).toBufferSync('png')));const rgba=readRaster(generated.getContext('2d')).data;for(let k=0;k<5;k++)for(const tone of [0,2])for(let y=0;y<256;y++)for(let x=0;x<256;x++){const mid=((256+y)*1280+k*256+x)*4+3,other=((tone*256+y)*1280+k*256+x)*4+3;if(rgba[other]!==rgba[mid])assert.equal(rgba[other],rgba[mid],'detail alpha cell '+k+' tone '+tone+' pixel '+(y*256+x));}assert(!detailDj(detailCtx,cyanAssets['cyan-crowd-art.webp'],detailArt).toBufferSync('png').equals(detailDj(detailCtx,cyanAssets['cyan-crowd-art.webp']).toBufferSync('png')));
 const violetPreset=presets.find(p=>p.id==='38-violet-orbit'),violetMedia=await loadVioletAssets(base,violetPreset);
  const alienMedia=await loadAlienChamberAssets(base,presets.find(p=>p.id==='41-alien-chamber'));
  const filmMedia=await loadFilmDollsAssets(base,presets.find(p=>p.id==='42-film-dolls'));
  const beamMedia=await loadBeamTitleAssets(base,presets.find(p=>p.id==='45-beam-title'));
  const violetTreePreset=presets.find(p=>p.id==='46-violet-tree'),leafName='violet-tree-leaves.png';
  const waterName='violet-tree-water.webp',treeName='violet-tree-art.webp',rootName='violet-tree-roots.webp';
  const neuralLayers=['violet-tree-core.webp','violet-tree-arms.webp'];
  assert.deepEqual(violetTreePreset.assets,[leafName,waterName,treeName,rootName,...neuralLayers]);
  const leafResponse=await fetch(base+'/asset/'+encodeURIComponent(violetTreePreset.id)+'/'+leafName+'?rev='+encodeURIComponent(violetTreePreset._revision),{signal:AbortSignal.timeout(60000)});
  assert(leafResponse.ok,'packaged neural leaf atlas must be served');
  const leafImage=await loadImage(Buffer.from(await leafResponse.arrayBuffer())),violetTreeMedia={[leafName]:leafImage};
  assert.deepEqual([leafImage.width,leafImage.height],[360,24]);
  for(const name of neuralLayers){
   const response=await fetch(base+'/asset/'+encodeURIComponent(violetTreePreset.id)+'/'+name+'?rev='+encodeURIComponent(violetTreePreset._revision));
   assert(response.ok,name);violetTreeMedia[name]=await loadImage(Buffer.from(await response.arrayBuffer()));
   assert(violetTreeMedia[name].width>=900);
  }
  const waterResponse=await fetch(base+'/asset/'+encodeURIComponent(violetTreePreset.id)+'/'+waterName+'?rev='+encodeURIComponent(violetTreePreset._revision),{signal:AbortSignal.timeout(60000)});
  assert(waterResponse.ok,'packaged neural water must be served');
  const waterImage=await loadImage(Buffer.from(await waterResponse.arrayBuffer()));assert.deepEqual([waterImage.width,waterImage.height],[320,180]);violetTreeMedia[waterName]=waterImage;
  const treeResponse=await fetch(base+'/asset/'+encodeURIComponent(violetTreePreset.id)+'/'+treeName+'?rev='+encodeURIComponent(violetTreePreset._revision),{signal:AbortSignal.timeout(60000)});assert(treeResponse.ok,'packaged neural tree must be served');
  const treeImage=await loadImage(Buffer.from(await treeResponse.arrayBuffer()));assert.deepEqual([treeImage.width,treeImage.height],[448,224]);violetTreeMedia[treeName]=treeImage;
  const rootResponse=await fetch(base+'/asset/'+encodeURIComponent(violetTreePreset.id)+'/'+rootName+'?rev='+encodeURIComponent(violetTreePreset._revision),{signal:AbortSignal.timeout(60000)});assert(rootResponse.ok,'packaged neural roots must be served');
  const rootImage=await loadImage(Buffer.from(await rootResponse.arrayBuffer()));assert.deepEqual([rootImage.width,rootImage.height],[192,64]);violetTreeMedia[rootName]=rootImage;
  const rootCanvas=new Canvas(192,64),rootCtx=rootCanvas.getContext('2d');rootCtx.drawImage(rootImage,0,0);const rootPixels=readRaster(rootCtx,0,0,192,64).data;let rootClear=0,rootVisible=0;for(let j=3;j<rootPixels.length;j+=4){if(rootPixels[j]===0)rootClear++;if(rootPixels[j]>=128)rootVisible++;}assert(rootClear>4000&&rootVisible>1000,'root filaments and transparent background');
  const treeCanvas=new Canvas(448,224),treeCtx=treeCanvas.getContext('2d');treeCtx.drawImage(treeImage,0,0);const treePixels=readRaster(treeCtx,0,0,448,224).data;let clearTree=0,opaqueTree=0;for(let j=3;j<treePixels.length;j+=4){if(treePixels[j]===0)clearTree++;if(treePixels[j]>=200)opaqueTree++;}assert(clearTree>8000&&opaqueTree>20000,'tree image retains transparent exterior and visible artwork');
  const violetArt=await import('../web/violet_tree.js'),anchors=violetArt.violetTreeBlossomAnchors(treePixels,448,224),rect=violetArt.VIOLET_TREE_ART_RECT;
  assert.equal(anchors.size,16,'All leaf emission zones contain visible blossoms');
  for(const points of anchors.values())for(const [x,y] of points){const k=(Math.floor((y-rect.y)*224/rect.h)*448+Math.floor((x-rect.x)*448/rect.w))*4;assert(treePixels[k+3]>=192&&treePixels[k]>=50&&treePixels[k+2]>=80&&treePixels[k+2]-treePixels[k+1]>=20&&treePixels[k+2]>=treePixels[k]*1.04,'Leaf begins on a real violet blossom');}
  for(let i=0;i<55;i++)for(const time of [0,1,17,600]){const a=violetArt.violetTreeLeafFlight(i,time,true,anchors);assert.deepEqual(a,violetArt.violetTreeLeafFlight(i,time,true,anchors));assert(Number.isFinite(a.startX)&&Number.isFinite(a.startY));}
  const flatWater=new Canvas(320,180),fw=flatWater.getContext('2d'),waveWater=new Canvas(320,180),ww=waveWater.getContext('2d');fw.fillStyle='#b954e1';fw.fillRect(0,0,320,180);
  for(const time of [0,.1,1,15,600])for(const e of [0,.5,1]){ww.setTransform(1,0,0,1,0,0);ww.clearRect(0,0,320,180);for(let i=0;i<16;i++){const q=violetArt.violetTreeWaterTextureTransform(i,16,time,e,1),h=Math.min(180-q.sy,q.sourceH+.75);ww.setTransform(q.scale,0,q.shear,1,q.translate,0);ww.drawImage(flatWater,0,q.sy,320,h,0,q.sy,320,h);}ww.setTransform(1,0,0,1,0,0);const d=readRaster(ww,0,0,320,180).data;for(let j=3;j<d.length;j+=4)if(!(d[j]>=250))assert(d[j]>=250,'No transparent seam in generated water at pixel '+(j>>2));}
  const leafCanvas=new Canvas(360,24),leafCtx=leafCanvas.getContext('2d');leafCtx.drawImage(leafImage,0,0);
  const uniqueLeaves=new Set(),leafSnapshot=captureRaster(leafCtx);
  for(let i=0;i<15;i++){const d=leafSnapshot(i*24,0,24,24).data;let visible=0,clear=0;
   for(let y=0;y<24;y++)for(let x=0;x<24;x++){const a=d[(y*24+x)*4+3];if(a>=128)visible++;if(!a)clear++;if(x<2||x>=22||y<2||y>=22)assert(a<32,'sprite padding');}
   assert(visible>45&&clear>150,'visible leaf and transparent background');uniqueLeaves.add(Buffer.from(d).toString('base64'));
  }assert.equal(uniqueLeaves.size,15);
  const thunderMedia=await loadThunderAssets(base,presets.find(p=>p.id==='44-thunder-letters'));
  const danceMedia=await loadNeonDanceAssets(base,presets.find(p=>p.id==='43-neon-dance'));
  const walkMedia=await loadWalkArt(base,presets.find(p=>p.id==='03-walk'));
  const {alienChamberBands,alienChamberMotion,alienChamberLayout,alienChamberVertex,alienChamberSteam}=await import('../web/engine.js');
  const motionVariants={};for(let t=0;t<70;t+=.1)for(const [key,v] of Object.entries(alienChamberMotion(t))){(motionVariants[key]??=new Set()).add(v.index);assert(v.envelope>=0&&v.envelope<=1);}assert.equal(Object.keys(motionVariants).length,7);for(const set of Object.values(motionVariants))assert.equal(set.size,5);
  for(let i=0;i<64;i++){const s=emptySignal();s.bands[i]=.3;const v=alienChamberBands(s);assert.equal(v.filter(x=>x>0).length,1);assert(v[Math.floor(i/2)]>(i>=16?.48:.30));}assert(alienChamberBands(emptySignal()).every(x=>x===0));
  const quiet=emptySignal(), loud=emptySignal(); loud.bass=.9; loud.energy=.8; loud.beat=1; loud.mid=.65; loud.high=.7; loud.onset=.9; loud.bands.fill(.7); loud.wave=Float32Array.from({length:64},(_,i)=>Math.sin(i*.5)*.6);
  const cover=new Canvas(128,128); const cc=cover.getContext('2d'); cc.fillStyle='#a42e76'; cc.fillRect(0,0,128,128);
  let total=0;
  const catalogLayouts=[[640,360],[360,640],[480,480],[480,600]],catalogReviewImages=new Map();
  // Heavy rasters run in separate required jobs. With no selector, run everything.
  const partition=process.env.SONO_RENDER_PART||'all';
  const group=p=>p.id==='19-dark-waters'?'water':p.id==='46-violet-tree'?'tree':'catalog';
  const selected=presets.filter(p=>partition==='all'||partition===group(p));
  assert.equal(selected.length,({all:103,water:1,tree:1,catalog:101})[partition]);
  for(const p of selected) for(const [w,h] of catalogLayouts) {
    const canvas=new Canvas(w,h),ctx=canvas.getContext('2d'),m=Object.fromEntries(p.texts.map(f=>[f.id,'Әнші Ғажап Құнды әуен']));
    const sceneMedia=p.id==='46-violet-tree'?violetTreeMedia:p.id==='45-beam-title'?beamMedia:p.id==='44-thunder-letters'?thunderMedia:p.id==='43-neon-dance'?danceMedia:p.id==='42-film-dolls'?filmMedia:p.id==='41-alien-chamber'?alienMedia:p.id==='38-violet-orbit'?violetMedia:p.id==='17-backstage'?{cover,[BACKSTAGE_ASSET]:backstageImage}:p.id==='19-dark-waters'?{cover,...darkWatersImages}:p.id==='09-cassette'?{cover,[CASSETTE_ASSET]:cassetteImage}:p.id==='14-lake'?{cover,[LAKE_PERSON_ASSET]:lakePersonImage}:p.id==='15-christmas'?{cover,[CHRISTMAS_ART_ASSET]:christmasArtImage}:p.id==='23-chrome-dj'?{[CHROME_DJ_ASSET]:chromeDjArt}:p.id==='02-sunset'?{cover,[SUNSET_WATER_ASSET]:sunsetWaterImage}:p.id==='03-walk'?walkMedia:p.id==='04-club'?{cover,[CLUB_DRIVER_ASSET]:clubDriverImage}:p.id==='06-hud'?{cover,[HUD_BACKGROUND_ASSET]:hudBackgroundImage}:p.id==='22-silver-orbit'?{[SILVER_ORBIT_ASSET]:silverOrbitImage}:p.id==='24-turbine-corridor'?{[TURBINE_ATLAS_ASSET]:turbineAtlas}:p.id==='25-night-drive'?{[NIGHT_DRIVE_ASSET]:nightDriveArt}:p.id==='28-moonlit-resonance'?{[MOONLIT_ASSET]:moonlitArt}:p.id==='29-alpine-resonance'?{[ALPINE_ASSET]:alpineArt}:p.id==='30-storm-haze'?{[STORM_ASSET]:stormArt}:p.id==='31-mystic-candle'?mysticAssets:p.id==='32-blue-rock'?{[BLUE_ROCK_ASSET]:rockArt}:p.id==='33-neon-hex'?hexAssets:p.id==='34-retro-lights'?retroAssets:p.id==='37-cyan-crowd'?cyanAssets:p.id==='35-sunset-vinyl'?{...sunsetVinylAssets,cover}:p.id==='36-crimson-vinyl'?crimsonVinylAssets:{cover};
    await loadMissingReviewImages(base,p,sceneMedia,loadImage,catalogReviewImages);
    // Summer Vinyl intentionally hides the spectrum during opening in narrow layouts.
    // Compare at the same fully revealed phase; retain a separate strict intro check.
    const sampleTime=p.id==='35-sunset-vinyl'?3.2:1;
    const context=p.id+' '+w+'x'+h+' t='+sampleTime;
    if(p.id==='35-sunset-vinyl'){
      render(ctx,p,m,quiet,0,w,h,sceneMedia);const intro=captureFrame(ctx);
      render(ctx,p,m,loud,0,w,h,sceneMedia);assert(intro.equals(captureFrame(ctx)),context+' hidden intro spectrum must not overlap artwork');
    }
    render(ctx,p,m,quiet,sampleTime,w,h,sceneMedia); const aPngLength=canvas.toBufferSync('png').length,a=captureFrame(ctx);
    render(ctx,p,m,loud,sampleTime,w,h,sceneMedia); const bPngLength=canvas.toBufferSync('png').length,b=captureFrame(ctx);
    assert(aPngLength>1000&&bPngLength>1000,context); assert(!a.equals(b),context+' no audio reaction');
    render(ctx,p,m,loud,sampleTime,w,h,sceneMedia); assert(b.equals(captureFrame(ctx)),context+' non-deterministic');
    if(p.id==='03-walk'){
      // The stock renderer now uses the complete articulated rig, not
      // the fallback full-character sheet. Hide only its actual lead atlas
      // while retaining its dimensions so the renderer cannot fall back.
      const heroRig=sceneMedia['walk-rig-0.webp'];assert(heroRig,'Missing stock lead rig');
      const noHero={...sceneMedia,'walk-rig-0.webp':new Canvas(heroRig.width,heroRig.height)};
      render(ctx,p,m,loud,sampleTime,w,h,noHero);assert(!b.equals(captureFrame(ctx)),'Actual articulated colored lead must contribute');
      render(ctx,p,m,quiet,1.4,w,h,sceneMedia);assert(!a.equals(captureFrame(ctx)),'Generated pedestrians must walk in silence');
      render(ctx,p,m,loud,sampleTime,w,h,sceneMedia,{preview:true});assert(b.equals(captureFrame(ctx)),'Walk preview/export mismatch');
      render(ctx,p,m,loud,sampleTime,w,h,sceneMedia);
    }
    if(p.id==='46-violet-tree'){
      for(const key of [leafName,waterName,treeName,rootName,...neuralLayers]){const partial={...sceneMedia};delete partial[key];render(ctx,p,m,loud,sampleTime,w,h,partial);assert(!b.equals(captureFrame(ctx)),'Independent neural contribution '+key);}
      render(ctx,p,m,loud,sampleTime,w,h,sceneMedia,{preview:true});assert(b.equals(captureFrame(ctx)),'Neural tree preview/export mismatch');
      const rootOnly={...quiet,violetTreeEvents:[{age:.15,strength:1}]};render(ctx,p,m,rootOnly,sampleTime,w,h,sceneMedia);const rootOn=captureFrame(ctx);const noRoot={...sceneMedia};delete noRoot[rootName];render(ctx,p,m,rootOnly,sampleTime,w,h,noRoot);assert(!rootOn.equals(captureFrame(ctx)),'Animated root texture contributes to early attack');render(ctx,p,m,rootOnly,sampleTime,w,h,sceneMedia);assert(rootOn.equals(captureFrame(ctx)),'Root cache rebuild is deterministic');render(ctx,p,m,loud,sampleTime,w,h,sceneMedia);
    }
    if(p.id==='45-beam-title'){
      render(ctx,p,m,loud,sampleTime,w,h,sceneMedia,{preview:true});assert(b.equals(captureFrame(ctx)),'Beam title preview/export mismatch');
      render(ctx,p,{...m,title:'English Русский Қазақша ӘҒҚҢӨҰҮҺІ'},loud,sampleTime,w,h,sceneMedia);assert(!b.equals(captureFrame(ctx)),'Editable title must change pixels');
      const beamModel={title:'SONOMOTION',artist:'Artist Name'};
      render(ctx,p,beamModel,loud,1.2,w,h,sceneMedia);const beamFrame=captureFrame(ctx);
      for(const key of Object.keys(beamMedia)){const partial={...beamMedia};delete partial[key];render(ctx,p,beamModel,loud,1.2,w,h,partial);assert(!beamFrame.equals(captureFrame(ctx)),'Missing visual contribution '+key);}
      for(const value of ['SONOMOTION','ӘҒҚҢӨҰҮҺІ Қазақша Русский English','A','']){
        const model={title:value,artist:'Artist Name'};render(ctx,p,model,quiet,1,w,h,sceneMedia);const off=captureFrame(ctx);
        render(ctx,p,model,loud,1,w,h,sceneMedia);const on=captureFrame(ctx);assert(!off.equals(on),'Measured audio response');
        render(ctx,p,model,loud,2,w,h,sceneMedia);if(value)assert(!on.equals(captureFrame(ctx)),'Moving title');
        render(ctx,p,{...model,track:'ignored footer',subtitle:'ignored footer'},loud,1,w,h,sceneMedia);assert(on.equals(captureFrame(ctx)),'No unrequested lower label; seek is deterministic');
      }
      render(ctx,p,m,loud,sampleTime,w,h,sceneMedia);
    }
    if(p.id==='44-thunder-letters'){
      render(ctx,p,m,loud,sampleTime,w,h,sceneMedia,{preview:true});assert(b.equals(captureFrame(ctx)),'Thunder preview/export mismatch');
      for(const key of Object.keys(thunderMedia)){const partial={...thunderMedia};delete partial[key];render(ctx,p,m,{...loud,thunderEvents:key==='thunder-artist.webp'?[]:[{id:4,age:.19,strength:.9}]},1,w,h,partial);const removed=captureFrame(ctx);render(ctx,p,m,{...loud,thunderEvents:key==='thunder-artist.webp'?[]:[{id:4,age:.19,strength:.9}]},1,w,h,sceneMedia);assert(!removed.equals(captureFrame(ctx)),key+' missing independent contribution');}
      render(ctx,p,m,loud,sampleTime,w,h,sceneMedia);
    }
    if(p.id==='43-neon-dance'){for(const key of Object.keys(danceMedia)){
       const partial={...danceMedia};delete partial[key];
       render(ctx,p,m,loud,sampleTime,w,h,partial);
       if(key==='neon-dance-rig.webp'){
        assert(b.equals(captureFrame(ctx)),'Old figure still visible behind the new actor');
        delete partial['dance-star.webp'];
        render(ctx,p,m,loud,sampleTime,w,h,partial);
        const empty=captureFrame(ctx);
        partial[key]=danceMedia[key];
        render(ctx,p,m,loud,sampleTime,w,h,partial);
        assert(!empty.equals(captureFrame(ctx)),key+' missing fallback');
       }else assert(!b.equals(captureFrame(ctx)),key+' missing contribution');
      }
      render(ctx,p,m,loud,sampleTime,w,h,sceneMedia,{preview:true});assert(b.equals(captureFrame(ctx)),'Dance preview/export mismatch');render(ctx,p,{...m,track:'ignored',lyrics:'ignored'},loud,sampleTime,w,h,sceneMedia);assert(b.equals(captureFrame(ctx)),'Unrequested text');}
    if(p.id==='42-film-dolls'){for(const key of Object.keys(filmMedia)){const partial={...filmMedia};delete partial[key];render(ctx,p,m,loud,sampleTime,w,h,partial);assert(!b.equals(captureFrame(ctx)),key+' missing contribution');}render(ctx,p,m,loud,sampleTime,w,h,sceneMedia,{preview:true});assert(b.equals(captureFrame(ctx)),'Film dolls preview/export mismatch');}
    if(p.id==='41-alien-chamber'){
      const l=alienChamberLayout(w,h);assert(l.edge>l.outer&&l.inner.x>0&&l.inner.x+l.inner.w<w&&l.inner.y+l.inner.h<h);
      for(let j=0;j<12;j++)for(let i=0;i<8;i++){const v=alienChamberVertex(i/7,j/11,2.4);assert(v.every(x=>x>=0&&x<=1));}
      for(const side of [0,1]){const p0=alienChamberSteam(1,side,l),p1=alienChamberSteam(1.05,side,l);for(let i=0;i<3;i++)assert(p1[i].y>p0[i].y);}
      for(const key of Object.keys(alienMedia)){
       const partial={...alienMedia};delete partial[key];
       render(ctx,p,m,loud,sampleTime,w,h,partial);
       if(key==='alien-chamber-person.webp'){
        assert(b.equals(captureFrame(ctx)),'Old figure still visible behind the new actor');
        delete partial['pod-dream.webp'];
        render(ctx,p,m,loud,sampleTime,w,h,partial);
        const empty=captureFrame(ctx);
        partial[key]=alienMedia[key];
        render(ctx,p,m,loud,sampleTime,w,h,partial);
        assert(!empty.equals(captureFrame(ctx)),key+' missing fallback');
       }else assert(!b.equals(captureFrame(ctx)),key+' missing contribution');
      }

      render(ctx,p,m,quiet,1.4,w,h,sceneMedia);assert(!a.equals(captureFrame(ctx)),'Alien chamber frozen in silence');render(ctx,p,m,loud,sampleTime,w,h,sceneMedia,{preview:true});assert(b.equals(captureFrame(ctx)),'Alien preview/export mismatch');
    }
    if(p.id==='37-cyan-crowd'){render(ctx,p,m,loud,1,w,h,{});assert(!b.equals(captureFrame(ctx)),'Generated crowd ignored');const oldCrowd={...sceneMedia};delete oldCrowd['cyan-crowd-people.webp'];render(ctx,p,m,loud,1,w,h,oldCrowd);assert(!b.equals(captureFrame(ctx)),'Unique generated identities ignored');render(ctx,p,m,quiet,1.4,w,h,sceneMedia);assert(!a.equals(captureFrame(ctx)),'Crowd frozen in silence');render(ctx,p,m,quiet,1,w,h,{...sceneMedia,background:cover});assert(!a.equals(captureFrame(ctx)),'Personal background ignored');const custom={...sceneMedia,background:cover},plainModel={...m};render(ctx,p,plainModel,loud,1,w,h,sceneMedia);const stock=captureFrame(ctx);plainModel[APPEARANCE]={photo:{background:{opacity:0}}};render(ctx,p,plainModel,loud,1,w,h,custom);assert(stock.equals(captureFrame(ctx)),'Transparent custom image must restore live scene');
      render(ctx,p,m,loud,1,w,h,sceneMedia,{preview:true});const fastPngLength=canvas.toBufferSync('png').length,fast=captureFrame(ctx);assert(fastPngLength>1000);render(ctx,p,m,loud,1,w,h,sceneMedia,{preview:true});assert(fast.equals(captureFrame(ctx)),'Preview cache must be deterministic');render(ctx,p,m,loud,1.4,w,h,sceneMedia,{preview:true});assert(!fast.equals(captureFrame(ctx)),'Preview must remain animated');render(ctx,p,m,quiet,1,w,h,sceneMedia,{preview:true});assert(!fast.equals(captureFrame(ctx)),'Preview must react to sound');render(ctx,p,m,loud,1,w,h,sceneMedia);assert(b.equals(captureFrame(ctx)),'Preview must not change export rendering');}
    if(p.id==='38-violet-orbit'){
      for(const key of Object.keys(violetMedia)){const partial={...sceneMedia};delete partial[key];render(ctx,p,m,loud,sampleTime,w,h,partial);assert(!b.equals(captureFrame(ctx)),key+' must affect live frame');}
      render(ctx,p,m,quiet,1.4,w,h,sceneMedia);assert(!a.equals(captureFrame(ctx)),'Violet optics must move in silence');
      render(ctx,p,m,loud,sampleTime,w,h,sceneMedia,{preview:true});assert(b.equals(captureFrame(ctx)),'Violet preview/export must match');
    }
    if(p.id==='34-retro-lights'){render(ctx,p,m,loud,1,w,h,{});assert(!b.equals(captureFrame(ctx)),'Generated retro layers ignored');render(ctx,p,m,quiet,1.4,w,h,sceneMedia);assert(!a.equals(captureFrame(ctx)),'Quiet star animation ignored');}
    if(p.id==='33-neon-hex'){for(const key of Object.keys(hexAssets)){const partial={...hexAssets};delete partial[key];render(ctx,p,m,loud,1,w,h,partial);assert(!b.equals(captureFrame(ctx)),key+' must affect raster');}render(ctx,p,m,loud,1,w,h,{...hexAssets,cover});assert(!b.equals(captureFrame(ctx)),'Personal cover ignored');render(ctx,p,m,quiet,1.4,w,h,sceneMedia);assert(!a.equals(captureFrame(ctx)),'Quiet stars not moving');}
    if(p.id==='32-blue-rock'){render(ctx,p,m,loud,1,w,h,{});assert(!b.equals(captureFrame(ctx)),'Generated rock photograph missing');render(ctx,p,m,loud,1,w,h,{cover});const userPhoto=captureFrame(ctx);assert(!b.equals(userPhoto),'User avatar ignored');render(ctx,p,m,loud,1,w,h,{...sceneMedia,cover});assert(userPhoto.equals(captureFrame(ctx)),'User avatar must override generated image');render(ctx,p,m,quiet,1.4,w,h,sceneMedia);assert(!a.equals(captureFrame(ctx)),'Atmospheric motion missing');}
    if(p.id==='31-mystic-candle'){render(ctx,p,m,loud,1,w,h,{});assert(!b.equals(captureFrame(ctx)),'Generated candle layers missing');render(ctx,p,m,quiet,1.4,w,h,sceneMedia);assert(!a.equals(captureFrame(ctx)),'Quiet flame/cloud motion missing');for(const key of Object.keys(sceneMedia)){const partial={...sceneMedia};delete partial[key];render(ctx,p,m,loud,1,w,h,partial);assert(!b.equals(captureFrame(ctx)),key+' missing independent contribution');}}
    if(p.id==='29-alpine-resonance'){render(ctx,p,m,loud,1,w,h,{});assert(!b.equals(captureFrame(ctx)),'Generated alpine landscape missing');render(ctx,p,m,quiet,1.4,w,h,sceneMedia);assert(!a.equals(captureFrame(ctx)),'Alpine atmosphere motion in silence missing');}
    if(p.id==='28-moonlit-resonance'){render(ctx,p,m,loud,1,w,h,{});assert(!b.equals(captureFrame(ctx)),'Generated moonlit sea missing');render(ctx,p,m,quiet,1.4,w,h,sceneMedia);assert(!a.equals(captureFrame(ctx)),'Moonlit sea motion in silence missing');}
    if(p.id==='25-night-drive'){render(ctx,p,m,loud,1,w,h,{});assert(!b.equals(captureFrame(ctx)),'Generated night drive art missing');render(ctx,p,{...m,extra:'REMOVED'},loud,1,w,h,sceneMedia);assert(b.equals(captureFrame(ctx)),'Removed credit still rendered');render(ctx,p,m,quiet,1.4,w,h,sceneMedia);assert(!a.equals(captureFrame(ctx)),'Road motion in silence missing');}
    if(p.id==='24-turbine-corridor'){render(ctx,p,m,loud,1,w,h,{});assert(!b.equals(captureFrame(ctx)),'Generated turbine textures missing');render(ctx,p,m,quiet,1.4,w,h,sceneMedia);assert(!a.equals(captureFrame(ctx)),'Quiet turbine motion missing');}
    if(p.id==='22-silver-orbit'){render(ctx,p,m,loud,1,w,h,{});assert(!b.equals(captureFrame(ctx)),'Generated silver orbit cover missing');render(ctx,p,m,loud,1,w,h,{cover});const custom=captureFrame(ctx);assert(!b.equals(custom),'Custom silver orbit cover ignored');render(ctx,p,m,loud,1,w,h,{cover,[SILVER_ORBIT_ASSET]:silverOrbitImage});assert(custom.equals(captureFrame(ctx)),'User cover must take precedence');}
    if(p.id==='06-hud'){render(ctx,p,m,loud,1,w,h,{cover});assert(!b.equals(captureFrame(ctx)),'Generated HUD background missing');render(ctx,p,m,loud,2,w,h,sceneMedia);assert(!b.equals(captureFrame(ctx)),'HUD atmospheric animation missing');const custom={cover,background:cover};render(ctx,p,m,loud,1,w,h,custom);const override=captureFrame(ctx);render(ctx,p,m,loud,1,w,h,{...custom,[HUD_BACKGROUND_ASSET]:hudBackgroundImage});assert(override.equals(captureFrame(ctx)),'HUD custom background must take precedence');}
    if(p.id==='14-lake'){render(ctx,p,m,loud,1,w,h,{cover});assert(!b.equals(captureFrame(ctx)),'Generated lake figure was not drawn');render(ctx,p,m,loud,1.3,w,h,sceneMedia);assert(!b.equals(captureFrame(ctx)),'Lake figure motion absent');}
    if(p.id==='09-cassette'){render(ctx,p,m,loud,1,w,h,{cover});assert(!b.equals(captureFrame(ctx)),'Generated cassette props were not drawn');}
    if(p.id==='17-backstage'){render(ctx,p,m,loud,1,w,h,{cover});assert(!b.equals(captureFrame(ctx)),'Generated background was not drawn');}
    if(p.id==='23-chrome-dj'){render(ctx,p,{artist:'IGNORED',track:'IGNORED'},loud,1,w,h,{...sceneMedia,cover});assert(b.equals(captureFrame(ctx)),'Removed DJ fields rendered');render(ctx,p,m,loud,1,w,h,{});assert(!b.equals(captureFrame(ctx)),'Generated DJ not drawn');}
    if((p.texts.length||p.images.length)&&(w===h||w*5===h*4)){m[APPEARANCE]={text:Object.fromEntries(p.texts.map(f=>[f.id,{opacity:0}])),photo:{cover:{opacity:0}}};render(ctx,p,m,loud,sampleTime,w,h,sceneMedia);assert(!b.equals(captureFrame(ctx)),context+' no field style reaction');delete m[APPEARANCE];}
    total++;
    if(total%catalogLayouts.length===0)console.log('Catalog raster '+total+'/'+(selected.length*catalogLayouts.length)+': '+p.id+' PASS');
  }
  assert.equal(total,selected.length*catalogLayouts.length); console.log(total+' layouts: audio response and deterministic frame PASS');
} finally {try{if(child)await child.stop();}finally{rmSync(home,{recursive:true,force:true});}}

// The catalog job owns all post-raster regressions. Server cleanup above must finish first.
if(['water','tree'].includes(process.env.SONO_RENDER_PART))process.exit();

for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
 const {pw,sw,cabinets}=clubCabinetLayout(w,h);
 for(const {side,frontX,rearX} of cabinets){
  assert(frontX-sw/2>=0&&frontX+sw/2<=w);
  assert(rearX-sw*.39>=0&&rearX+sw*.39<=w);
  assert(Math.abs(frontX-w/2)-sw/2>=pw/2);
  assert((rearX-frontX)*side>0);
 }
 const r=Math.min(w,h)*.15,[left,right]=avatarSpectrumLayout(w,h,r);
 assert.equal(left.edge,0);assert.equal(right.edge,w);
 assert(left.edge<=left.outer&&left.outer<left.inner&&left.inner<w/2);
 assert(right.inner<right.outer&&right.outer<=right.edge&&right.inner>w/2);
 assert(Math.abs(left.outer+right.outer-w)<1e-8);
}
const signal=emptySignal();
signal.wave=Float32Array.from({length:64},(_,i)=>i/63);
assert.equal(interpolatedWave(signal,0),0);assert.equal(interpolatedWave(signal,1),1);
let last=-1;
for(let i=0;i<80;i++){const v=interpolatedWave(signal,i/79);assert(v>=last);last=v;}
for(const n of [32,44,64])for(let k=0;k<64;k++){
 signal.bands.fill(0);signal.bands[k]=1;
 assert(spectrumLevels(signal,{},n).some(v=>v>0),'Lost frequency '+k+' at '+n+' bars');
}
console.log('Both aspect ratios: four cabinets fit, avatar tails stay on own side, all frequency bins contribute: PASS');

// Compact built-in groups must retain all original frequency bins.
for(const n of [3,12,22,24,34,50])for(const direction of ['forward','reverse']){
 const s=emptySignal();
 for(let k=0;k<64;k++){s.bands.fill(0);s.bands[k]=1;assert(spectrumLevels(s,{direction},n).some(v=>v>0),'Lost frequency '+k+' at '+n+' cells');}
 s.bands.fill(.7);assert(spectrumLevels(s,{direction},n).every(v=>Math.abs(v-.7)<1e-6));
}
for(let k=0;k<64;k++){const s=emptySignal();s.bands[k]=1;assert.equal(plasmaPeaks(s).filter(x=>x===1).length,1);}
console.log('Built-in compact frequency coverage and plasma peaks: PASS');

for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
 const {ground,k,leadScale}=walkLayout(w,h);
 assert(ground-184*leadScale>=h*.18,'Lead overlaps lyric region');
 assert(ground+4*leadScale<h*.88,'Lead overlaps artist line');
 assert(leadScale*60<w/2);
 assert.equal(leadScale,k*(w<h?1.28:1));
}
console.log('Walk lead framing in all four output sizes: PASS');

for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]])for(const two of [false,true]){
 const l=hudTextTerrainLayout(w,h,two);
 assert(l.amplitude>0&&l.depth>0);
 assert(l.top<l.ty&&l.base>l.trackY+l.trackSize*.5);
 for(let j=0;j<10;j++)for(const peak of [0,.5,1]){
  const dep=j/9,y=l.base-peak*(l.amplitude*dep+l.depth*dep*dep);
  assert(y>=l.top-1e-8&&y<=l.base+1e-8);
 }
}
console.log('HUD spectral terrain reaches outlined title but stays within frame: PASS');

for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
 const {bw,bh,cy,reflectionStart,reflectionEnd}=sunsetDeckLayout(w,h);
 assert(bw<=w*.88+1e-8&&cy-bh/2>h*.2&&reflectionStart<reflectionEnd&&reflectionEnd<h);
 if(w<h)assert.equal(bw,w*.88);
}
console.log('Sunset deck fits portrait and landscape; reflection stays within frame: PASS');
for(const [w,h] of [[1280,720],[1920,1080]]){
 const a=sunsetDeckLayout(w,h);
 assert(Math.abs(a.bw/w-.36)<1e-10,'Reference radio width');
 assert(Math.abs(a.cy/h-.573)<1e-10,'Reference radio center');
 assert(Math.abs(a.bh/a.bw-.49)<1e-10,'Reference radio proportions');
}
for(const [w,h] of [[640,360],[360,640]]){
 const canvas=new Canvas(w,h),ctx=canvas.getContext('2d'),p={scene:'sunset'},m={title:'[00:00.00] FIRST\n[00:02.00] SECOND',artist:'Artist',track:'Song'};
 render(ctx,p,m,emptySignal(),.5,w,h,{});const before=canvas.toBufferSync('png');
 render(ctx,p,m,emptySignal(),.5,w,h,{});assert(before.equals(canvas.toBufferSync('png')));
 render(ctx,p,m,emptySignal(),2.5,w,h,{});assert(!before.equals(canvas.toBufferSync('png')));
 const sig={...emptySignal(),sunsetPulse:{amount:.9,age:0,frame:0}};
 for(let i=0;i<120;i++){const v=sunsetMotion(sig,i/60,w,h);assert(v.z>=1&&v.z<=1.068+1e-9);assert(Math.abs(v.dx)<=(v.z-1)*w/2&&Math.abs(v.dy)<=(v.z-1)*h/2);}
 assert.deepEqual(sunsetMotion(emptySignal(),.5,w,h),{z:1,dx:0,dy:0});
}
const sunsetLrc='[00:01.00] ONE TWO THREE\n[00:03.00]\n[00:04.00] NEXT';
assert.equal(sunsetLyricPhase(sunsetLrc,0).text,'');
assert.equal(sunsetLyricPhase(sunsetLrc,1.1).text,'ONE TWO THREE');
const sunsetPhase=sunsetLyricPhase(sunsetLrc,1.1);
assert(sunsetWordProgress(sunsetPhase,0,3)>0);assert.equal(sunsetWordProgress(sunsetPhase,1,3),0);
assert.equal(sunsetWordProgress(sunsetLyricPhase(sunsetLrc,1.8),2,3),1);
assert(sunsetLyricPhase(sunsetLrc,2.95).remaining<.06);
assert.equal(sunsetLyricPhase(sunsetLrc,3.2).text,'');
assert.equal(sunsetLyricPhase(sunsetLrc,4.5).text,'NEXT');
assert.equal(sunsetWordProgress(sunsetLyricPhase('Untimed',10),0,1),1);
assert.equal(sunsetFlash(emptySignal()),0);
assert.equal(sunsetFlash({beat:1,onset:1}),.34);
assert(sunsetFlash({beat:.5,onset:.5})<.01);
console.log('Scene 02 proportions, deterministic painting, bounded motion, flash and timed word transitions: PASS');
{
 const n=1200,sunsetAttacks=new Uint8Array(n);
 for(const k of [30,598,660,900])sunsetAttacks[k]=204;
 const d={n,sunsetAttacks},disk={n,sunsetAttacks,disk:true};
 for(let f=0;f<1199;f+=.25){
  const pulse=sunsetPulseAt(d,f/60),local=sunsetPulseAt(disk,f/60);
  assert.deepEqual(local,pulse);
  for(const [w,h] of [[1920,1080],[1080,1920],[1280,720],[720,1280]]){
   const v=sunsetMotion({sunsetPulse:local},f/60,w,h);
   assert(v.z>=1&&v.z<=1.068+1e-9);
   assert(Math.abs(v.dx)<=(v.z-1)*w/2&&Math.abs(v.dy)<=(v.z-1)*h/2);
  }
 }
 for(const k of [30,598,660,900]){
  const pulse=sunsetPulseAt(d,k/60);assert(pulse?.amount>.5);
  assert(sunsetMotion({sunsetPulse:pulse},k/60,1920,1080).z>1.03);
  assert.equal(sunsetPulseAt(d,(k+13)/60),null);
 }
 for(const values of [{high:1,beat:1,onset:1},{mid:1,beat:1,onset:1},{bass:1,beat:1,onset:1}]){
  assert.deepEqual(sunsetMotion(values,1,1920,1080),{z:1,dx:0,dy:0});
 }
 for(const [w,h] of [[640,360],[360,640]]){
  const canvas=new Canvas(w,h),ctx=canvas.getContext('2d'),p={scene:'sunset'},m={title:'STATIC',artist:'Artist',track:'Song'},sig=emptySignal();
  render(ctx,p,m,sig,.5,w,h,{});const still=canvas.toBufferSync('png');
  render(ctx,p,m,{...sig,sunsetPulse:sunsetPulseAt(d,.5)},.5,w,h,{});assert(!still.equals(canvas.toBufferSync('png')),'Bass pulse must actually move the raster');
  render(ctx,p,m,sig,.5,w,h,{});assert(still.equals(canvas.toBufferSync('png')),'Rendering a previous pulse must not leave camera state');
 }
}
console.log('Scene 02 bass-only camera geometry, absolute disk timing, stationary highs and rendered displacement PASS');
{
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 for(const [w,h] of [[1280,720],[1920,1080],[720,1280],[1080,1920],[720,720],[720,900]]){
  const pools=sunsetPools(w,h),l=sunsetDeckLayout(w,h),bounds=[];
  assert.equal(pools.length,3);assert.deepEqual(pools[0],sunsetPuddleGeometry(w,h));
  for(const p of pools){
   const pts=[p.start];let from=p.start;
   for(const [a,b,d] of p.curves){for(let i=1;i<=20;i++){const t=i/20,u=1-t;pts.push([0,1].map(k=>u**3*from[k]+3*u*u*t*a[k]+3*u*t*t*b[k]+t**3*d[k]));}from=d;}
   assert.deepEqual(pts.at(-1),pts[0]);assert(p.top>l.reflectionStart&&p.top<h&&p.bottom>p.top);assert.equal(p.curves.length,9);
   bounds.push([Math.min(...pts.map(v=>v[0])),Math.max(...pts.map(v=>v[0]))]);
   for(let i=0;i<pts.length-1;i++){assert(pts[i][1]>=l.reflectionStart&&pts[i].every(Number.isFinite));for(let j=i+2;j<pts.length-1;j++){if(i===0&&j===pts.length-2)continue;assert(!(cross(pts[i],pts[i+1],pts[j])*cross(pts[i],pts[i+1],pts[j+1])<0&&cross(pts[j],pts[j+1],pts[i])*cross(pts[j],pts[j+1],pts[i+1])<0));}}
  }
  assert(bounds[1][1]<bounds[0][0]&&bounds[0][1]<bounds[2][0],'Dry pavement separates three pools');
  const q=emptySignal();assert.deepEqual(sunsetWaterRings(w,h,q,1),[]);assert.deepEqual(sunsetWaterRings(w,h,{...q,high:1,mid:1,onset:1},1),[]);
  for(let i=1;i<13;i++){const sig={...q,bass:.7,sunsetPulse:{amount:.9*(1-i/13)**2,age:i,frame:0}},rings=sunsetWaterRings(w,h,sig,i/60);assert(rings.length<=3);assert(rings.every(r=>r.x===w*.5&&r.y>l.reflectionStart&&r.rx>r.ry&&r.alpha>0&&r.alpha<=.14&&r.width>0));assert.deepEqual(rings,sunsetWaterRings(w,h,sig,i/60));}
  assert(sunsetWaterRings(w,h,{...q,sunsetPulse:{amount:.4,age:6}},0)[0].rx>sunsetWaterRings(w,h,{...q,sunsetPulse:{amount:.8,age:2}},0)[0].rx);
  for(let f=0;f<=100;f++)for(let i=0;i<60;i++){const v=sunsetWaterShift(f/100,i/60);assert(Math.abs(v)<=5.02);assert(Math.abs(v-sunsetWaterShift(f/100,(i+1)/60))<.13);assert(Math.abs(v-sunsetWaterShift(Math.min(1,f/100+3/406),i/60))<.8);}
 }
 // Actual Canvas: isolate the water pass from independently animated sky and sea.
 // Upper region must be unchanged by water alone; reels and full scene must seek deterministically.
 for(const [w,h] of [[640,360],[360,640]]){
  const can=new Canvas(w,h),g=can.getContext('2d'),sig=emptySignal(),p={scene:'sunset'},m={title:'STATIC',artist:'Artist',track:'Song'};
  sig.bands.fill(.65);
  render(g,p,m,sig,0,w,h,{});const top=Math.floor(sunsetDeckLayout(w,h).reflectionStart),upper=Buffer.from(readRaster(g,0,0,w,top-2).data),lower=Buffer.from(readRaster(g,0,top,w,h-top).data);
  render(g,p,m,sig,.7,w,h,{});
  const later=Buffer.from(readRaster(g,0,0,w,top-2).data),layout=sunsetDeckLayout(w,h);
  const reelBoxes=[151,246].map(px=>({x:w/2-layout.bw/2+px*layout.bw/390,y:layout.cy-layout.bh/2+142*layout.bh/190,rx:8*layout.bw/390+2,ry:8*layout.bh/190+2}));
  const changed=[0,0];let outside=0;
  for(let y=0;y<top-2;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(upper[i]===later[i]&&upper[i+1]===later[i+1]&&upper[i+2]===later[i+2]&&upper[i+3]===later[i+3])continue;const j=reelBoxes.findIndex(b=>Math.abs(x-b.x)<=b.rx&&Math.abs(y-b.y)<=b.ry);if(j<0)outside++;else changed[j]++;}
  assert(outside>0,'Independently animated clouds and sea must visibly move');
  const water=new Canvas(w,h),wg=water.getContext('2d'),waterOnly=(time)=>{wg.clearRect(0,0,w,h);sunsetWater(wg,w,h,sig,time,layout);};
  waterOnly(0);const staticUpper=Buffer.from(readRaster(wg,0,0,w,top-2).data),waterLower=Buffer.from(readRaster(wg,0,top,w,h-top).data);
  waterOnly(.7);assert(staticUpper.equals(Buffer.from(readRaster(wg,0,0,w,top-2).data)),'Water-only pass must not reach sky or radio');assert(!waterLower.equals(Buffer.from(readRaster(wg,0,top,w,h-top).data)),'Isolated water must animate');
  waterOnly(0);assert(waterLower.equals(Buffer.from(readRaster(wg,0,top,w,h-top).data)),'Isolated water must seek deterministically');
  assert(changed.every(n=>n>0),'Both tape reels must visibly rotate');
  assert(!lower.equals(Buffer.from(readRaster(g,0,top,w,h-top).data)),'Water ripples must animate');
  render(g,p,m,sig,0,w,h,{});assert(lower.equals(Buffer.from(readRaster(g,0,top,w,h-top).data)),'Water must be deterministic');assert(upper.equals(Buffer.from(readRaster(g,0,0,w,top-2).data)),'Radio and sky must be deterministic on seek');
 }
}
console.log('Scene 02 three separate pools, subtle bass ripples and deterministic Canvas: PASS');



const isolated=emptySignal();isolated.high=1;
assert.equal(speakerPulse(isolated,'bass'),0);assert.equal(speakerPulse(isolated,'mid'),0);assert.equal(speakerPulse(isolated,'high'),.7);
isolated.high=0;isolated.mid=1;
assert.equal(speakerPulse(isolated,'high'),0);assert.equal(speakerPulse(isolated,'mid'),.65);
isolated.mid=0;isolated.fx={speaker:.8};
assert.equal(speakerPulse(isolated,'bass'),.8);assert(Math.abs(speakerPulse(isolated,'mid')-.28)<1e-9);
for(const [w,h] of [[640,360],[360,640]])for(const scene of ['club','boombox']){
 const c=new Canvas(w,h),ctx=c.getContext('2d'),preset={scene,bindings:{speaker:{channel:'bass',gain:1}}},m={artist:'Әнші',track:'Ғажап'};
 render(ctx,preset,m,emptySignal(),1,w,h,{});const quiet=c.toBufferSync('png');
 for(const band of ['mid','high']){
  const s=emptySignal();s[band]=1;
  // Club diaphragms respond only to bass; its meters use measured frequency bins.
  if(scene==='club'){const [lo,hi]=band==='mid'?[20,43]:[43,64];s.bands.fill(1,lo,hi);}
  render(ctx,preset,m,s,1,w,h,{});const peak=c.toBufferSync('png');
  assert(!quiet.equals(peak),scene+' '+band);render(ctx,preset,m,s,1,w,h,{});assert(peak.equals(c.toBufferSync('png')));
 }
}
console.log('Separate bass/mid/high driver response and deterministic scene pixels: PASS');

for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
 const l=glitchWaveLayout(w,h);
 assert(l.amplitude>0&&l.x>=0&&l.x+l.width<=w);
 assert(l.y-l.upward>=h*.50&&l.y+l.amplitude<=h*.73);
 assert(Math.abs(l.width/w-(w<h?.8:.60))<1e-8);
}
console.log('Glitch waveform stays inside the central panel in both orientations: PASS');

for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
 const l=haloLayout(w,h);
 assert(l.iy+l.ir*1.09<l.cy);
 assert(l.iy-l.ir*1.09>l.cy-l.r);
 assert(l.artistY+l.artistSize*.5<l.trackY-l.trackSize*.5);
 assert(Math.abs(l.ir/l.r-(w<h?.23:.165))<1e-9);
}
for(const [w,h] of [[640,360],[360,640]]){
 const c=new Canvas(w,h),ctx=c.getContext('2d'),p={scene:'halo'},m={artist:'Әнші',track:'Ғажап'};
 render(ctx,p,m,emptySignal(),1,w,h,{});const silent=c.toBufferSync('png');
 for(const band of ['sub','high']){
  const s=emptySignal();s[band]=1;render(ctx,p,m,s,1,w,h,{});const loud=c.toBufferSync('png');
  assert(!silent.equals(loud));render(ctx,p,m,s,1,w,h,{});assert(loud.equals(c.toBufferSync('png')));
 }
}
console.log('Halo portrait cover, separate titles and sub/high reaction: PASS');

for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]])for(const pulse of [0,1]){
 const l=avatarPortraitLayout(w,h,pulse),[left,right]=avatarSpectrumLayout(w,h,l.r);
 assert(l.r*1.035<w/2&&l.cy+l.r*1.035<h*.74);
 assert(left.edge===left.outer&&left.outer<left.inner&&right.inner<right.outer&&right.outer===right.edge);
 assert(Math.abs(l.r/l.u-(w<h?.18:.147)*(1+.025*pulse))<1e-9);
}
console.log('Avatar portrait cover and full-width spectrum in four sizes: PASS');

for(const [w,h] of [[720,1280],[1080,1920]])for(let j=0;j<5;j++)for(const t of [0,1,10,100,21600]){
 const {x,y,r}=stageBurstLayout(w,h,j,t,1);
 assert(r>0&&x-1.55*r>=0&&x+1.55*r<=w&&y-r>0&&y+r<h*.69);
}
for(const [w,h] of [[1280,720],[1920,1080]])for(let j=0;j<5;j++){
 const t=4,v=.8,l=stageBurstLayout(w,h,j,t,v);
 assert.equal(l.x,w*(.13+j*.185)+Math.sin(t*.56+j*2)*w*.055);
 assert.equal(l.y,h*(.39+.15*Math.sin(t*.83+j*1.8)));
 assert.equal(l.r,Math.min(w,h)*(.026+v*.145));
}
console.log('Stage five burst positions: bounded portrait and original landscape: PASS');

for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
 const {hy,bw,bh,cy}=radioLayout(w,h);
 assert(bw<=w*.88&&cy-bh*.705>=h*.015-1e-8&&cy+bh*.5<hy);
 if(w<h)assert.equal(bw,w*.88);
 const cbw=Math.min(w*(w<h?.78:.43),h*.65),cbh=cbw*.67,ccy=h*(w<h?.64:.56);
 const l=cassetteHeadphoneLayout(w,h,ccy,cbh);
 if(w<h){assert(l.hx-l.hr*1.79>=0);assert(l.hy+l.hr*.75<h);}
}
console.log('Radio portrait framing and cassette foreground placement: PASS');

for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
 const l=miamiLayout(w,h);
 assert(l.artistY+l.artistSize*.55<l.trackY-l.trackSize*.5);
 assert(l.trackY+l.trackSize*.55<l.hy);
 assert.equal(l.hy,h*(w<h?.71:.875));
}
console.log('Miami portrait and landscape text and skyline separation: PASS');

for(const [w,h] of [[640,360],[360,640]]){
 const canvas=new Canvas(w,h),ctx=canvas.getContext('2d'),p={scene:'club'},m={artist:'Әнші',track:'Ғажап'};
 render(ctx,p,m,emptySignal(),1,w,h,{});const quiet=canvas.toBufferSync('png');
 for(const band of [0,12,24,36,48,63]){
  const s=emptySignal();s.bands[band]=1;render(ctx,p,m,s,1,w,h,{});const peak=canvas.toBufferSync('png');
  assert(!quiet.equals(peak));render(ctx,p,m,s,1,w,h,{});assert(peak.equals(canvas.toBufferSync('png')));
 }
}
console.log('Club six spectral lights and deterministic output: PASS');

// Static cabinet cache must follow the decoded speaker texture, even at equal dimensions.
{
 const ctx=new Canvas(640,360).getContext('2d');
 const source=color=>{const c=new Canvas(128,128),g=c.getContext('2d');g.fillStyle=color;g.fillRect(0,0,128,128);return c;};
 const red=source('#ff0000'),blue=source('#0000ff');
 const first=clubRoomArt(ctx,640,358,red),pixels=first.toBufferSync('png');
 assert.strictEqual(clubRoomArt(ctx,640,358,red),first);
 const changed=clubRoomArt(ctx,640,358,blue);
 assert.notStrictEqual(changed,first);assert(!pixels.equals(changed.toBufferSync('png')));
 assert.strictEqual(clubRoomArt(ctx,640,358,red),first);
 assert(pixels.equals(first.toBufferSync('png')));
 const resized=clubRoomArt(ctx,640,360,red);
 assert.equal(resized.height,360);assert.notStrictEqual(resized,first);
 const fallback=clubRoomArt(ctx,640,358,null);
 assert.strictEqual(clubRoomArt(ctx,640,358,new Canvas(32,32)),fallback);
}
console.log('Club cabinet source identity, dimensions and fallback cache: PASS');


for(const [w,h] of [[640,360],[360,640]])for(const scene of ['boombox','cassette']){
 const canvas=new Canvas(w,h),ctx=canvas.getContext('2d'),p={scene},m={artist:'Әнші',track:'Ғажап'};
 render(ctx,p,m,emptySignal(),2,w,h,{});const quiet=canvas.toBufferSync('png');
 for(const band of ['energy','high']){
  const s=emptySignal();s[band]=1;render(ctx,p,m,s,2,w,h,{});const loud=canvas.toBufferSync('png');
  assert(!quiet.equals(loud));render(ctx,p,m,s,2,w,h,{});assert(loud.equals(canvas.toBufferSync('png')));
 }
}
console.log('Tape scenes retain deterministic energy/high reactions in both orientations: PASS');

for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
 const cover=hudCoverLayout(w,h),layout=hudTextTerrainLayout(w,h,true);
 if(w<h)assert(cover.py+cover.iw*.5+cover.iw*.91*.48<h*.39);
 const cw=w-2*Math.min(w,h)*.045,quiet=emptySignal(),flat=hudTerrainRows(w,cw,quiet,layout.base,layout.depth,layout.amplitude);
 for(let k=0;k<64;k++){
  const s=emptySignal();s.bands[k]=1;const rows=hudTerrainRows(w,cw,s,layout.base,layout.depth,layout.amplitude);
  assert(rows.slice(1).every((row,j)=>row[k][1]<flat[j+1][k][1]&&row[k][1]>=layout.top-1e-8));assert(rows[0].every(p=>p[1]===layout.base));
  assert(rows.every(row=>row.length===64&&row.every(([x,y])=>Number.isFinite(x)&&Number.isFinite(y))));
 }
}
console.log('HUD portrait separation and all 64 frequency columns: PASS');

for(const t of [0,.1,.3,1,10,21600]){
 for(const side of [-1,1]){
  const quiet=walkerArmPose(t,side,0),hit=walkerArmPose(t,side,1);
  assert.equal(quiet.shoulder[0],side*2);
  for(const p of [quiet,hit]){assert(Math.abs(Math.hypot(p.elbow[0]-p.shoulder[0],p.elbow[1]-p.shoulder[1])-22)<1e-7);assert(Math.abs(Math.hypot(p.hand[0]-p.elbow[0],p.hand[1]-p.elbow[1])-21)<1e-7);}
  assert.deepEqual(hit,walkerArmPose(t,side,1));
 }
}
for(const [w,h] of [[640,360],[360,640]]){
 const canvas=new Canvas(w,h),ctx=canvas.getContext('2d'),p={scene:'walk'},m={artist:'Әнші',track:'Ғажап',title:'Жаңа ән'};
 const s=emptySignal();render(ctx,p,m,s,.7,w,h,{});const quiet=canvas.toBufferSync('png');
 s.beat=1;render(ctx,p,m,s,.7,w,h,{});const accent=canvas.toBufferSync('png');
 assert(!quiet.equals(accent));render(ctx,p,m,s,.7,w,h,{});assert(accent.equals(canvas.toBufferSync('png')));
}
console.log('Walk articulated gait and deterministic musical accent: PASS');

for(const [w,h] of [[640,360],[360,640]])for(const scene of ['glitch','walk']){
 const canvas=new Canvas(w,h),ctx=canvas.getContext('2d'),p={scene},m={artist:'Әнші',track:'Ғажап',title:'Әуен'};
 const s=emptySignal();render(ctx,p,m,s,1,w,h,{});const quiet=canvas.toBufferSync('png');
 s.bands.fill(1);render(ctx,p,m,s,1,w,h,{});const loud=canvas.toBufferSync('png');
 assert(!quiet.equals(loud),scene);render(ctx,p,m,s,1,w,h,{});assert(loud.equals(canvas.toBufferSync('png')));
}
console.log('Glitch particles and Walk crowd react to frequency-only input: PASS');

for(const [w,h] of [[640,360],[360,640]]){
 const canvas=new Canvas(w,h),ctx=canvas.getContext('2d'),s=emptySignal();
 const paint=()=>{ctx.clearRect(0,0,w,h);perspectiveWater(ctx,w,h,h*.6,2,'#ffb46f',s);return canvas.toBufferSync('png');};
 const quiet=paint();s.bands.fill(1);const peak=paint();assert(!quiet.equals(peak));assert(peak.equals(paint()));
}
console.log('Water spectrum and deterministic pixels in both orientations: PASS');

for(const [w,h] of [[640,360],[360,640]]){
 const canvas=new Canvas(w,h),ctx=canvas.getContext('2d');
 const paint=accent=>{ctx.clearRect(0,0,w,h);featherPalm(ctx,w*.5,h*.9,Math.min(w,h)/350,0,2,'#a3c78f',accent);return canvas.toBufferSync('png');};
 const still=paint(0),accent=paint(1);assert(!still.equals(accent));assert(accent.equals(paint(1)));
}
for(const count of [8,9,13,35,64,90,128])for(const mirror of [true,false]){
 const s=emptySignal();s.bands.fill(.42);
 for(const direction of ['forward','reverse'])assert(spectrumLevels(s,{band:[3,59],direction},count,mirror).every(v=>Math.abs(v-.42)<1e-6));
}
console.log('Palm musical sway and stable cached spectrum mapping: PASS');

for(let k=0;k<64;k++){
 const s=emptySignal();s.bands[k]=1;
 const active=haloSpectrum(s,k<32?-1:1),other=haloSpectrum(s,k<32?1:-1);
 for(const name of ['arcs','lines','sparks','edges']){
  assert(active[name].some(v=>v>0));assert(other[name].every(v=>v===0));
 }
}
for(const [w,h] of [[640,360],[360,640]]){
 const canvas=new Canvas(w,h),ctx=canvas.getContext('2d'),s=emptySignal(),m={artist:'Әнші',track:'Ғажап'};
 s.bands[8]=1;render(ctx,{scene:'halo'},m,s,1,w,h,{});const low=canvas.toBufferSync('png');
 s.bands.fill(0);s.bands[48]=1;render(ctx,{scene:'halo'},m,s,1,w,h,{});const high=canvas.toBufferSync('png');
 assert(!low.equals(high));render(ctx,{scene:'halo'},m,s,1,w,h,{});assert(high.equals(canvas.toBufferSync('png')));
}
console.log('Halo independent frequency halves, both orientations and deterministic frames: PASS');

for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
 const rnd=i=>{const v=Math.sin(i*127.1+311.7)*43758.5453;return v-Math.floor(v);};
 const hy=h*.69,u=Math.min(w,h);
 for(let i=0;i<240;i++){
  const f=rnd(i+91),x=rnd(i+123)*w,y=hy+(h-hy)*f*f,l=u*(.018+.12*f)*rnd(i+8);
  assert.deepEqual(stageFloorStroke(w,h,hy,i),{x,y,end:x+l,alpha:.018+.06*rnd(i+77),width:.6+f*1.5});
 }
}
console.log('Stage floor cache preserves all 960 reference strokes: PASS');

{
 const quiet=emptySignal(),hit=emptySignal(),peak=100;
 for(let k=0;k<64;k++){
  hit.bands.fill(0);hit.bands[k]=1;
  assert(Array.from({length:80},(_,i)=>i/79).some(f=>avatarSpectrumAmplitude(hit,f,peak)-avatarSpectrumAmplitude(quiet,f,peak)>.1),'Invisible avatar band '+k);
 }
 for(let i=0;i<80;i++){const f=i/79;assert(Number.isFinite(avatarSpectrumAmplitude(quiet,f,peak)));assert.equal(avatarSpectrumAmplitude(quiet,f,peak),0);}
}
for(const [w,h] of [[640,360],[360,640]]){
 const canvas=new Canvas(w,h),ctx=canvas.getContext('2d'),s=emptySignal(),m={artist:'Әнші',track:'Әуен'};
 render(ctx,{scene:'avatar'},m,s,1,w,h,{});const quiet=canvas.toBufferSync('png');
 s.bands[63]=1;render(ctx,{scene:'avatar'},m,s,1,w,h,{});const high=canvas.toBufferSync('png');
 assert(!quiet.equals(high));render(ctx,{scene:'avatar'},m,s,1,w,h,{});assert(high.equals(canvas.toBufferSync('png')));
}
console.log('Avatar spectral arms: all bands visible and deterministic high edge in both orientations PASS');

for(let k=0;k<64;k++){
 const s=emptySignal();s.bands[k]=1;assert(cityWindowLevels(s).some(x=>x>0));
}
assert(cityWindowLevels(emptySignal()).every(x=>x===0));
for(const [w,h] of [[640,360],[360,640]]){
 const can=new Canvas(w,h),ctx=can.getContext('2d'),s=emptySignal(),p={scene:'cassette'},m={artist:'Әнші',track:'Әуен'};
 render(ctx,p,m,s,1,w,h);const quiet=can.toBufferSync('png');
 s.bands.fill(.75);render(ctx,p,m,s,1,w,h);const active=can.toBufferSync('png');
 assert(!quiet.equals(active));render(ctx,p,m,s,1,w,h);assert(active.equals(can.toBufferSync('png')));
}
console.log('Cassette city illumination responds to full spectrum in both formats: PASS');

for(let k=0;k<64;k++){const s=emptySignal();s.bands[k]=1;assert(miamiWindowLevels(s).some(x=>x>0));assert(foregroundWalkerLevels(s).some(x=>x>0));}
assert(miamiWindowLevels(emptySignal()).every(x=>x===0));assert(foregroundWalkerLevels(emptySignal()).every(x=>x===0));
for(const [w,h] of [[640,360],[360,640]])for(const scene of ['miami','walk']){
 const can=new Canvas(w,h),ctx=can.getContext('2d'),s=emptySignal(),p={scene},m={title:'Әуен',artist:'Әнші',track:'Тест'};
 render(ctx,p,m,s,1,w,h);const quiet=can.toBufferSync('png');s.bands.fill(.8);render(ctx,p,m,s,1,w,h);const active=can.toBufferSync('png');assert(!quiet.equals(active));render(ctx,p,m,s,1,w,h);assert(active.equals(can.toBufferSync('png')));
}
console.log('Miami skyline and Walk foreground groups: complete spectrum and deterministic layouts PASS');

for(let k=0;k<64;k++){
 const s=emptySignal();s.bands[k]=1;
 assert(cassettePalmLevels(s).some(x=>x>0));
}
assert(cassettePalmLevels(emptySignal()).every(x=>x===0));
console.log('Cassette palm fronds cover all source bands: PASS');

for(let k=0;k<64;k++){
 const s=emptySignal();s.bands[k]=1;
 assert(avatarCrowdLevels(s).some(x=>x>0));assert(sunsetCloudLevels(s).some(x=>x>0));
}
assert(avatarCrowdLevels(emptySignal()).every(x=>x===0));
assert(sunsetCloudLevels(emptySignal()).every(x=>x===0));
for(const [w,h] of [[640,360],[360,640]])for(const scene of ['avatar','sunset']){
 const can=new Canvas(w,h),ctx=can.getContext('2d'),s=emptySignal(),p={scene},m={title:'Әуен',artist:'Әнші',track:'Тест'};
 render(ctx,p,m,s,1,w,h);const quiet=can.toBufferSync('png');s.bands.fill(.8);render(ctx,p,m,s,1,w,h);const active=can.toBufferSync('png');assert(!quiet.equals(active));render(ctx,p,m,s,1,w,h);assert(active.equals(can.toBufferSync('png')));
}
console.log('Avatar background walkers and Sunset clouds: full spectrum, both layouts and deterministic frames PASS');

for(let k=0;k<64;k++){
 const s=emptySignal();s.bands[k]=1;assert(clubPortLevels(s).some(x=>x>0));assert(cassetteHeadphoneLevels(s).some(x=>x>0));
}
for(const [w,h] of [[640,360],[360,640]])for(const scene of ['club','cassette']){
 const canvas=new Canvas(w,h),ctx=canvas.getContext('2d'),s=emptySignal(),p={scene},m={artist:'Әнші',track:'Әуен'};
 render(ctx,p,m,s,1,w,h);const quiet=canvas.toBufferSync('png');
 s.bands[21]=1;render(ctx,p,m,s,1,w,h);const active=canvas.toBufferSync('png');assert(!quiet.equals(active));render(ctx,p,m,s,1,w,h);assert(active.equals(canvas.toBufferSync('png')));
}
console.log('Club ports and Cassette headphone response: complete spectrum and deterministic frames PASS');

for(const value of ['  Қазақша  ұзын\tатау  ','Русское   название','English   title  ','А\u0301 👩‍🎤 🇰🇿  Әнші','Short','']){
 const lines=hudTitleLines(value);assert.equal(lines.join(''),value);assert(lines.length<=2);
}
console.log('HUD title preserves original characters and whitespace: PASS');

for(const [w,h] of [[640,360],[360,640]]){
 const box=walkLyricLayout(w,h);
 assert(box.y-box.h/2>=0&&box.y+box.h/2<=h*.18);
 const can=new Canvas(w,h),ctx=can.getContext('2d'),s=emptySignal(),p={scene:'walk'},m={title:'Очень длинное название композиции Қазақша ұзын ән атауы English title with several words',artist:'Әнші',track:'Әуен'};
 render(ctx,p,m,s,1,w,h);const full=can.toBufferSync('png');
 render(ctx,p,m,s,1,w,h);assert(full.equals(can.toBufferSync('png')));
 m.lyrics='[00:00]';render(ctx,p,m,s,1,w,h);assert(!full.equals(can.toBufferSync('png')));
}
console.log('Walk long lyrics fit dedicated area in both orientations; timed blank: PASS');

for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
 for(const sign of [-1,1])for(let j=0;j<12;j++)for(let i=0;i<50;i++)for(const t of [0,1,10,21599]){
  const y=glitchRippleY(w,h,sign,j,i,t,1);
  assert(y>=h*.025-1e-7&&y<=h*.975+1e-7);
 }
}
console.log('Glitch ripple geometry stays inside all export formats: PASS');

for(const [w,h] of [[640,360],[360,640]]){
 const b=glitchTitleLayout(w,h),wave=glitchWaveLayout(w,h);
 assert(b.y+b.h/2<wave.y);
 const canvas=new Canvas(w,h),ctx=canvas.getContext('2d'),s=emptySignal(),p={scene:'glitch'},m={title:'Қазақша ұзын атау / Длинное название / English song title',artist:'Әнші'};
 s.beat=1;render(ctx,p,m,s,1,w,h);const frame=canvas.toBufferSync('png');
 render(ctx,p,m,s,1,w,h);assert(frame.equals(canvas.toBufferSync('png')));
 m.title='';render(ctx,p,m,s,1,w,h);assert(!frame.equals(canvas.toBufferSync('png')));
}
console.log('Glitch long title and RGB layers stay clear of waveform: PASS');

for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
 for(const boxes of [haloCaptionBoxes(w,h),miamiCaptionBoxes(w,h,1.034)]){
  assert(boxes.artist.y+boxes.artist.h/2<boxes.track.y-boxes.track.h/2);
  for(const b of Object.values(boxes))assert(b.x-b.w/2>=0&&b.x+b.w/2<=w&&b.y-b.h/2>=0&&b.y+b.h/2<=h);
 }
 const a=avatarCaptionBox(w,h);assert(a.y+a.h/2<h*.855-Math.min(w,h)*.045);
}
for(const [w,h] of [[640,360],[360,640]])for(const scene of ['halo','miami','avatar']){
 const can=new Canvas(w,h),ctx=can.getContext('2d'),s=emptySignal(),p={scene},m={artist:'Қазақша ұзын атау / Длинное название исполнителя / English performer name',track:'Очень длинное название песни / Әуеннің ұзын атауы / English song title'};
 s.bass=.6;render(ctx,p,m,s,1,w,h);const frame=can.toBufferSync('png');
 render(ctx,p,m,s,1,w,h);assert(frame.equals(can.toBufferSync('png')));
 render(ctx,p,{artist:'',track:''},s,1,w,h);assert(!frame.equals(can.toBufferSync('png')));
}
console.log('Halo, Miami and Avatar long captions: separate areas and deterministic frames PASS');

for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
 const b=clubCaptionBoxes(w,h);assert(b.artist.y+b.artist.h/2<b.track.y-b.track.h/2);
 const r=radioCaptionBoxes(0,0,400,100);
 assert(r.artist.y+r.artist.h/2<r.track.y-r.track.h/2);
 assert(r.track.y+r.track.h/2<100*.78);
}
for(const [w,h] of [[640,360],[360,640]])for(const scene of ['club','sunset','boombox','cassette']){
 const can=new Canvas(w,h),ctx=can.getContext('2d'),s=emptySignal(),p={scene},m={title:'Длинное название музыкальной композиции Қазақша атау English title',artist:'Қазақша ұзын атау / Длинное имя исполнителя / English performer',track:'Очень длинное название / Әуеннің атауы / English song title'};
 render(ctx,p,m,s,1,w,h);const frame=can.toBufferSync('png');
 render(ctx,p,m,s,1,w,h);assert(frame.equals(can.toBufferSync('png')));
 render(ctx,p,{title:'',artist:'',track:''},s,1,w,h);assert(!frame.equals(can.toBufferSync('png')));
}
console.log('Club, Sunset, Boombox and Cassette long captions: deterministic frames PASS');

for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
 const s=stageCaptionBoxes(w,h);assert(s.title.y+s.title.h/2<s.subtitle.y-s.subtitle.h/2);
 for(const two of [false,true]){const b=hudCaptionBoxes(w,h,two),q=hudTextTerrainLayout(w,h,two);assert(b.title.y+b.title.h/2<b.track.y-b.track.h/2+1e-7);assert(q.top<b.title.y&&b.track.y+b.track.h/2<q.base);for(const box of Object.values(b))assert(box.x-box.w/2>=-1e-7&&box.x+box.w/2<=w+1e-7&&box.y-box.h/2>=0&&box.y+box.h/2<=h);}
}
for(const [w,h] of [[640,360],[360,640]])for(const scene of ['stage','hud']){
 const can=new Canvas(w,h),ctx=can.getContext('2d'),s=emptySignal(),p={scene},long='Қазақша ұзын атау / Длинное название композиции / English song title '.repeat(2),m={title:long,subtitle:long,artist:long,track:long,extra:long};
 render(ctx,p,m,s,1,w,h);const frame=can.toBufferSync('png');render(ctx,p,m,s,1,w,h);assert(frame.equals(can.toBufferSync('png')));render(ctx,p,{},s,1,w,h);assert(!frame.equals(can.toBufferSync('png')));
}
console.log('Stage and HUD bounded long captions, outlined title and deterministic frames PASS');

for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
 const b=walkCreditBoxes(w,h),g=glitchCreditBox(w,h);assert(b.artist.y-b.artist.h/2>h*.84);assert(b.artist.y+b.artist.h/2<b.track.y-b.track.h/2);assert(b.track.y+b.track.h/2<h);assert(g.y-g.h/2>h*.8&&g.y+g.h/2<h);
}
for(const [w,h] of [[640,360],[360,640]])for(const scene of ['walk','glitch']){
 const canvas=new Canvas(w,h),ctx=canvas.getContext('2d'),s=emptySignal(),p={scene},long='Қазақша ұзын атау / Длинное имя исполнителя / English performer name '.repeat(2);
 render(ctx,p,{artist:long,track:long},s,2,w,h);const frame=canvas.toBufferSync('png');render(ctx,p,{artist:long,track:long},s,2,w,h);assert(frame.equals(canvas.toBufferSync('png')));render(ctx,p,{},s,2,w,h);assert(!frame.equals(canvas.toBufferSync('png')));
}
console.log('Walk and Glitch credits use separate bounded areas in both orientations: PASS');

{
 const trend={bpm:90,confidence:1,periodFrames:40,trend:{startFrame:100,endFrame:1100,startPeriodFrames:60,endPeriodFrames:30}};
 const data={tempo:null,tempoSections:{sectionFrames:1200,sections:[trend,{bpm:120,confidence:1,periodFrames:30},null]}};
 assert.equal(tempoAtFrame(data,0).periodFrames,60);
 assert.equal(tempoAtFrame(data,600).periodFrames,45);
 assert.equal(tempoAtFrame(data,1190).periodFrames,30);
 assert.equal(tempoAtFrame({...data,frameOffset:600},0).periodFrames,45);
 assert.equal(tempoAtFrame(data,2400),null);
 for(const frame of [100,300,600,900,1100,1180,1200,1220,2390,2400]){
  assert.equal(localRhythm(0,data,frame),0);
  assert.equal(localRhythm(1,data,frame),1);
  assert.equal(localRhythm(.4,data,frame),localRhythm(.4,{...data,frameOffset:frame},0));
 }
 assert(localRhythm(.4,data,100)>localRhythm(.4,data,1100));
 assert(Math.abs(localRhythm(.4,data,1199)-localRhythm(.4,data,1200))<.0001);
 const bad={...trend,trend:{...trend.trend,endFrame:100}};
 assert.equal(tempoAtFrame({...data,tempoSections:{sectionFrames:1200,sections:[bad]}},600),bad);
}
console.log('Measured local tempo envelopes: smooth boundaries and disk offsets PASS');

{
 const change={bpm:96,confidence:1,periodFrames:37.5,change:{frame:550,beforePeriodFrames:30,afterPeriodFrames:45}};
 const data={tempo:null,tempoSections:{sectionFrames:1200,sections:[change,{bpm:80,confidence:1,periodFrames:45}]}};
 assert.equal(tempoAtFrame(data,500).periodFrames,30);
 assert.equal(tempoAtFrame(data,550).periodFrames,37.5);
 assert.equal(tempoAtFrame(data,600).periodFrames,45);
 assert.equal(tempoAtFrame(data,550).bpm,96);
 for(let f=510;f<=590;f++){
  assert.equal(localRhythm(0,data,f),0);
  assert.equal(localRhythm(1,data,f),1);
  assert.equal(localRhythm(.4,data,f),localRhythm(.4,{...data,frameOffset:f},0));
  assert(Math.abs(localRhythm(.4,data,f+1)-localRhythm(.4,data,f))<.02);
 }
 const invalid={...change,change:{...change.change,afterPeriodFrames:0}};
 assert.equal(tempoAtFrame({...data,tempoSections:{sectionFrames:1200,sections:[invalid]}},550),invalid);
}
console.log('Measured abrupt tempo transitions preserve smooth envelopes and disk offsets PASS');

{
 const changes=[{frame:300,beforePeriodFrames:30,afterPeriodFrames:45},{frame:700,beforePeriodFrames:45,afterPeriodFrames:30},{frame:1000,beforePeriodFrames:30,afterPeriodFrames:45}];
 const tempo={bpm:96,confidence:1,periodFrames:37.5,changes},data={tempo:null,tempoSections:{sectionFrames:1200,sections:[tempo]}};
 for(const [f,p] of [[0,30],[300,37.5],[500,45],[700,37.5],[850,30],[1000,37.5],[1199,45]])assert.equal(tempoAtFrame(data,f).periodFrames,p);
 for(let f=0;f<1199;f++){
  assert.equal(localRhythm(0,data,f),0);assert.equal(localRhythm(1,data,f),1);
  assert.equal(localRhythm(.4,data,f),localRhythm(.4,{...data,frameOffset:f},0));
  assert(Math.abs(localRhythm(.4,data,f+1)-localRhythm(.4,data,f))<.02);
 }
 const invalid={...tempo,changes:[changes[0],{...changes[1],beforePeriodFrames:30}]};
 assert.equal(tempoAtFrame({...data,tempoSections:{sectionFrames:1200,sections:[invalid]}},550),invalid);
}
console.log('Multiple tempo transitions preserve smooth envelopes and absolute offsets PASS');

// First reference-driven art package: actual geometry and complete spectral response.
import {plasmaBranches,sunsetCloudShape,sunsetPuddle,clubLightCue,clubSpotGain,haloRadialTick,haloDrive,haloArcState} from '../web/engine.js';
for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
 for(let j=0;j<5;j++)for(const t of [0,4,21600]){
  const {x,y,r}=stageBurstLayout(w,h,j,t,1),branches=plasmaBranches(j,x,y,r,t);
  assert.equal(branches.length,26);assert.deepEqual(branches,plasmaBranches(j,x,y,r,t));
  for(const {points,twig} of branches){assert.deepEqual(points[0],[x,y]);assert.deepEqual(twig[0],points[3]);for(const [px,py] of [...points,...twig])assert(Math.hypot(px-x,py-y)<=r*1.1);}
 }
 for(let j=0;j<24;j++){const c=sunsetCloudShape(w,h,j,21600);assert(c.rx>0&&c.ry>0&&c.y<h*.42);}
 for(let j=0;j<12;j++){const p=sunsetPuddle(w,h,j);assert(p.y>h*.73&&p.y<h&&p.rx>p.ry);}
 for(const side of [-1,1])for(let j=0;j<48;j++)for(const v of [0,1]){
  const a=haloRadialTick(w,h,side,j,v,1);
  for(const x of [a.x,a.ex])assert(x>=0&&x<=w);
  for(const y of [a.y,a.ey])assert(y>=0&&y<=h);
  const b=haloRadialTick(w,h,side,j,0,0);
  assert(Math.hypot(a.ex-a.x,a.ey-a.y)+1e-8>=Math.hypot(b.ex-b.x,b.ey-b.y));
 }
}
assert(clubLightCue(1,emptySignal()).hot);
assert(!clubLightCue(4,emptySignal()).hot);
assert(clubLightCue(5.3,emptySignal()).hot);
{
 const s=emptySignal();s.high=1;s.mid=1;s.beat=1;s.onset=1;
 assert.equal(clubSpotGain(s),1,'No extra spotlight gain for hats or broadband beats');
 for(let i=0;i<=100;i++){
  const amount=i/100,gain=clubSpotGain({...s,clubBassPulse:{amount}});
  assert(Math.abs(gain-(1+.34*amount))<1e-12);
  assert(gain>=1&&gain<=1.34+1e-12);
 }
 const d={n:120,sunsetAttacks:new Uint8Array(120)};d.sunsetAttacks[30]=255;
 assert.equal(clubSpotGain({clubBassPulse:sunsetPulseAt(d,.5)}),1.34);
 let previous=1.34;for(let i=1;i<=13;i++){
  const gain=clubSpotGain({clubBassPulse:sunsetPulseAt(d,(30+i)/60)});
  assert(gain<=previous&&gain>=1);previous=gain;
 }
 assert.equal(previous,1);
 assert.equal(clubSpotGain({clubBassPulse:{amount:NaN}}),1);
 assert.equal(clubSpotGain({clubBassPulse:{amount:10}}),1.34);
 // Full render at fixed time/signal: extra light must be visible, but
 // not recolor the independent display or brighten the entire room.
 for(const [w,h] of [[640,360],[360,640]]){
  const can=new Canvas(w,h),g=can.getContext('2d'),sig=emptySignal(),p={scene:'club'},m={artist:'Artist',track:'Song'};
  render(g,p,m,sig,1,w,h,{});const before=Buffer.from(readRaster(g,0,0,w,h).data);
  render(g,p,m,{...sig,clubBassPulse:{amount:1}},1,w,h,{});const after=Buffer.from(readRaster(g,0,0,w,h).data);
  let delta=0,changed=0;for(let i=0;i<before.length;i+=4){
   const d=Math.abs(before[i]-after[i])+Math.abs(before[i+1]-after[i+1])+Math.abs(before[i+2]-after[i+2]);
   delta+=d;if(d>0)changed++;
  }
  assert(changed>0&&delta/(w*h*3)<8,'Restrained local light gain must be visible without global flash');
  const f=clubPhotoLayout(w,h),x=Math.floor(f.x+f.w/2),y=Math.floor(f.y+f.h/2),k=(y*w+x)*4;
  assert.deepEqual(after.subarray(k,k+4),before.subarray(k,k+4),'Independent cover unaffected');
  render(g,p,m,sig,1,w,h,{});assert(before.equals(Buffer.from(readRaster(g,0,0,w,h).data)));
 }
}
console.log('Scene 04 ceiling spotlights: bass-only gain, bounded decay and both raster orientations PASS');

console.log('Reference art: branch topology, clouds, reflected puddles, club cues and bounded halo ticks PASS');


import {lyricLineProgress,miamiShoreline,miamiNeonBars,miamiPalmLayout,avatarCameraEffect,deckReflectionStrength,timberGrain,cassetteTrace,glitchGridPoint} from '../web/engine.js';
const artLrc='[offset:500]\n[00:01.00]Қазақша\n[00:03.00]Русский\n[00:06.00]English';
assert.equal(lyricLineProgress(artLrc,1),null);
assert.equal(lyricLineProgress(artLrc,1.5),0);
assert.equal(lyricLineProgress(artLrc,2.5),.5);
assert.equal(lyricLineProgress(artLrc,3.5),0);
assert.equal(lyricLineProgress(artLrc,6.5),null);
assert.equal(lyricLineProgress('',1),null);
const artQuiet=emptySignal(),artHit=emptySignal();artHit.beat=1;artHit.mid=1;artHit.energy=1;artHit.bands[20]=1;
assert.equal(avatarCameraEffect(artQuiet).blur,0);
assert.deepEqual(avatarCameraEffect(artHit),{scale:1,dx:0,dy:0,blur:0});
const avatarAttack={...artHit,avatarBassPulse:{amount:1,frame:4,age:0}};
assert(avatarCameraEffect(avatarAttack).scale>1&&avatarCameraEffect(avatarAttack).blur>0);
assert(deckReflectionStrength(artHit).left>deckReflectionStrength(artHit).right);
assert.equal(cassetteTrace(artQuiet,100).strength,0);
assert(Math.abs(cassetteTrace(artHit,100).strength-.32)<1e-12);
for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
 const flat=miamiShoreline(w,h,artQuiet);assert(flat.every(p=>p.y===p.base));assert.equal(flat[0].x,0);assert.equal(flat[63].x,w);
 for(let k=0;k<64;k++){const s=emptySignal();s.bands[k]=1;assert(miamiShoreline(w,h,s).some(p=>p.y<p.base));}
 for(let j=0;j<54;j++){const p=timberGrain(w,h,h*.57,j);assert(p.y>=h*.57&&p.y<=h&&p.length>0);}
 for(const sign of [-1,1])for(let i=0;i<35;i++){
  const near=glitchGridPoint(w,h,sign,13,i,21600),far=glitchGridPoint(w,h,sign,0,i,21600);
  assert(near.x>=-1e-8&&near.x<=w+1e-8&&near.y>0&&near.y<h);
  assert(Math.abs(near.y-h*.5)>Math.abs(far.y-h*.5)&&near.size>far.size);
 }
}
console.log('Seven-scene art package: timing, frequencies, camera, metal, wood and perspective PASS');

for(const [w,h] of [[640,360],[360,640]]){
 const canvas=new Canvas(w,h),ctx=canvas.getContext('2d'),p={scene:'walk'},m={title:'Текст',lyrics:'[00:00]Қазақша строка\n[00:04]English',artist:'Әнші',track:'Тест'};
 render(ctx,p,m,emptySignal(),2,w,h);const timed=canvas.toBufferSync('png');
 render(ctx,p,{...m,lyrics:'[00:00]Қазақша строка'},emptySignal(),2,w,h);assert(!timed.equals(canvas.toBufferSync('png')));
 render(ctx,p,m,emptySignal(),2,w,h);assert(timed.equals(canvas.toBufferSync('png')));
}
console.log('Timed lyric overlay in both orientations: PASS');

// Third artistic package: local bursts, palette transitions, bounded jets and measured downward trails.
import {stagePlasmaIntensity,clubLightColor,clubPhotoLayout,clubBeamPose,clubTrackProgress,clubRingGeometry,clubMembrane,clubFloorEdge,clubReflectionColumn,haloSideJet,glitchFieldHue,glitchWaveDeflection} from '../web/engine.js';
{
 const q=emptySignal(),s=emptySignal();s.mid=.8;s.high=.6;s.wave.fill(-.5);
 assert.equal(stagePlasmaIntensity(0,0),0);assert(stagePlasmaIntensity(0,1)<.03);assert.equal(stagePlasmaIntensity(1,1),1);
 for(let j=0;j<=100;j++){const a=j/100;assert(stagePlasmaIntensity(a,0)<=stagePlasmaIntensity(a,1));assert.match(clubLightColor(a),/^#[0-9a-f]{6}$/);if(j)assert(stagePlasmaIntensity(a,1)>=stagePlasmaIntensity((j-1)/100,1));}
 assert.equal(clubLightColor(0),'#6089ef');assert.equal(clubLightColor(1),'#f73377');
 for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]])for(const side of [-1,1])for(let i=0;i<17;i++)for(const v of [0,.1,.5,1]){
  const p=haloSideJet(w,h,side,i,v,1);assert(p.x>=0&&p.x<=w&&p.ex>=0&&p.ex<=w&&p.y>=0&&p.y<=h&&p.ey>=0&&p.ey<=h);assert(side*(p.ex-p.x)>=0);assert(p.alpha>=0&&p.alpha<=1);if(!v)assert.equal(p.alpha,0);
 }
 for(let i=0;i<64;i++){assert.equal(glitchWaveDeflection(q,i),0);assert(Math.abs(glitchWaveDeflection(s,i)-.5)<1e-7);}
 for(const t of [0,1,10,100,21600])for(const side of [-1,1])for(let j=0;j<14;j++)for(let i=0;i<35;i++){const h=glitchFieldHue(t,s,side,j,i);assert(h>=0&&h<360);assert.equal(h,glitchFieldHue(t,s,side,j,i));}
}
console.log('Third art package: local bursts, palette, jet geometry and waveform PASS');

import {deckStudioLighting,deckFootLayout,cassetteShellGeometry,cassetteTrackingTransform} from '../web/engine.js';
{
 const q=emptySignal(),s=emptySignal();s.mid=1;s.energy=.5;s.beat=1;
 const l=deckStudioLighting(s);assert(l.left>l.right);assert(l.front>deckStudioLighting(q).front);
 for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
  for(const f of deckFootLayout(w,h)){assert(f.x>=0&&f.x+f.width<=w);assert(f.y>0&&f.height>0&&f.y+f.height<h);}
  const g=cassetteShellGeometry(w,h);for(const p of [...g.top,...g.side])assert(p[0]>=0&&p[0]<=w&&p[1]>=0&&p[1]<=h);
  assert.deepEqual(g.top[3],g.side[0]);
  for(let i=0;i<=100;i++){const t=i*37.17,a=cassetteTrackingTransform(w,h,q,t),b=cassetteTrackingTransform(w,h,s,t);assert.equal(a.shift,0);assert.equal(a.scale,1);assert(Math.abs(b.shift)<=w*(b.scale-1)/2+1e-9);assert(b.scale<=1.015);assert.equal(b.shift,cassetteTrackingTransform(w,h,s,t).shift);}
 }
 for(const [w,h] of [[640,360],[360,640]])for(const scene of ['boombox','cassette']){
  const canvas=new Canvas(w,h),ctx=canvas.getContext('2d'),p={scene},m={artist:'Әнші',track:'Ғажап'};
  render(ctx,p,m,q,1.25,w,h);const quiet=canvas.toBufferSync('png');render(ctx,p,m,s,1.25,w,h);const active=canvas.toBufferSync('png');assert(!active.equals(quiet));render(ctx,p,m,s,1.25,w,h);assert(active.equals(canvas.toBufferSync('png')));
 }
}
console.log('Fourth art package: grounded deck, perspective shell, bounded VHS and deterministic lighting PASS');

import {sunsetDisplayBars,walkerLegPose,walkStep,walkTraffic,avatarWingProfile,walkLimbOutline,walkProfile} from '../web/engine.js';
{
 const q=emptySignal(),a=emptySignal();a.bands.fill(1);
 for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
  const x=w*.2,y=h*.6,bw=w*.6,bh=h*.18;
  assert(sunsetDisplayBars(q,x,y,bw,bh).every(b=>b.height===0));
  for(let k=0;k<64;k++){const s=emptySignal();s.bands[k]=1;const bars=sunsetDisplayBars(s,x,y,bw,bh);assert(bars.some(b=>b.height>0));for(const b of bars)assert(b.x>=x&&b.x+b.width<=x+bw+1e-7&&b.y>=y-bh-1e-7&&b.y<=y);}
  assert.equal(new Set(sunsetDisplayBars(a,x,y,bw,bh).map(b=>b.color)).size,4);
 }
 let peakLift=0;
 for(let i=0;i<=1000;i++){
  const t=i*.037,a=walkerLegPose(t,-1),b=walkerLegPose(t,1);
  peakLift=Math.max(peakLift,-a.fy,-b.fy);
  assert(a.fy<=0&&b.fy<=0);assert(a.fy===0||b.fy===0);
  assert(avatarWingProfile(i/1000)>=.28&&avatarWingProfile(i/1000)<=1);
 }
 assert(peakLift>15 && peakLift<16.5,'Trailing shoe clears the ground during the longer stride');
 assert(avatarWingProfile(.46)>avatarWingProfile(0));assert(avatarWingProfile(.46)>avatarWingProfile(1));
}
console.log('Fifth art package: multicolour display, gait contact and spectrum clusters PASS');
for(let i=0;i<2400;i++){const time=i/240,p=walkStep(time,-1),q=walkStep(time,1);assert(p.stance||q.stance);
 for(const v of [p,q]){
  assert(Math.abs(Math.hypot(v.hip[0]-v.knee[0],v.hip[1]-v.knee[1])-42)<1e-7);
  assert(Math.abs(Math.hypot(v.knee[0]-v.ankle[0],v.knee[1]-v.ankle[1])-43)<1e-7);
  if(v.stance)assert.equal(v.lift,0);
  for(const [x,y] of [[-8,4],[18,4],[-7,-7],[9,-1]])assert(v.ankle[1]+x*Math.sin(v.footAngle)+y*Math.cos(v.footAngle)<=1e-7);
 }
}
for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]])for(let lane=0;lane<11;lane++)for(let i=1;i<900;i++){
 const a=walkTraffic(w,h,(i-1)/30,lane),b=walkTraffic(w,h,i/30,lane);
 if(Math.abs(a.x-b.x)>w*.8){assert.equal(a.alpha,0);assert.equal(b.alpha,0);assert(a.x+a.scale*45<0||a.x-a.scale*45>w);assert(b.x+b.scale*45<0||b.x-b.scale*45>w);}
 else assert.equal(Math.sign(b.x-a.x),a.dir);
}
for(let i=0;i<1200;i++){const t=i*.0031;for(const side of [-1,1]){const a=walkStep(t,side),b=walkStep(t+.00001,side);assert(Math.hypot(a.ankle[0]-b.ankle[0],a.ankle[1]-b.ankle[1])<.004);if(a.stance){const y=Math.max(...[[-8,4],[18,4],[-7,-7],[9,-1]].map(([x,y])=>a.ankle[1]+x*Math.sin(a.footAngle)+y*Math.cos(a.footAngle)));assert(Math.abs(y)<1e-7);}}}
{
 const {walkBodyPose}=await import('../web/engine.js');
 for(let i=0;i<240;i++){const t=i/240,p=walkBodyPose(t),q=walkBodyPose(t+1.12);assert(Object.values(p).every(Number.isFinite));for(const k of Object.keys(p))assert(Math.abs(p[k]-q[k])<1e-7);assert(Math.abs(p.lean)<.05&&Math.abs(p.headTilt)<.04);}
}
console.log('Scene 03 refined proportions, articulated gait, heel-toe contact and invisible bidirectional wraps: PASS');
{
 // Check the real garment outline, not just the invisible skeletal joints.
 const orient=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const crosses=(a,b,c,d)=>orient(a,b,c)*orient(a,b,d)<-1e-9&&orient(c,d,a)*orient(c,d,b)<-1e-9;
 for(let i=0;i<2400;i++)for(const side of [-1,1]){
  const p=walkStep(i/240,side),a=p.hip.map((v,j)=>v-p.knee[j]),b=p.ankle.map((v,j)=>v-p.knee[j]);
  const angle=Math.acos(Math.max(-1,Math.min(1,(a[0]*b[0]+a[1]*b[1])/(42*43))))*180/Math.PI;
  if(p.stance)assert(angle>145&&angle<170,'Upright stance, no permanent crouch or hyperextension');
  const root=[p.hip[0],p.hip[1]-6],len=Math.hypot(...b),cuff=[p.ankle[0]-b[0]/len*6.5,p.ankle[1]-b[1]/len*6.5];
  for(const scale of [.86,.94,1,1.1]){
   const o=walkLimbOutline(root,p.knee,cuff,11.8*scale,9.6*scale,6.2*scale),poly=[...o.left,...o.right.slice().reverse()];
   assert(poly.flat().every(Number.isFinite));
   for(let j=0;j<poly.length;j++)for(let k=j+2;k<poly.length;k++){
    if(j===0&&k===poly.length-1)continue;
    assert(!crosses(poly[j],poly[(j+1)%poly.length],poly[k],poly[(k+1)%poly.length]),'Garment contour crosses at knee');
   }
  }
 }
 // Raster alpha connectivity in real Canvas: all major body parts must be
 // one silhouette before distance opacity and foreground blur are applied.
 const w=288,h=640,can=new Canvas(w,h),g=can.getContext('2d');
 for(let kind=0;kind<6;kind++)for(let f=0;f<24;f++){
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);g.save();g.translate(144,608);g.scale(3.2,3.2);walkProfile(g,f*1.12/24,kind===0,kind,0);g.restore();
  const rgba=readRaster(g,0,0,w,h).data,mask=new Uint8Array(w*h),queue=new Int32Array(w*h);
  let total=0,biggest=0;
  for(let i=0;i<mask.length;i++)if(rgba[i*4+3]>=128){mask[i]=1;total++;}
  for(let i=0;i<mask.length;i++)if(mask[i]){
   let read=0,write=1;queue[0]=i;mask[i]=0;
   while(read<write){
    const p=queue[read++],x=p%w,y=Math.floor(p/w);
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
     if((!dx&&!dy)||x+dx<0||x+dx>=w||y+dy<0||y+dy>=h)continue;
     const q=p+dy*w+dx;if(mask[q]){mask[q]=0;queue[write++]=q;}
    }
   }
   biggest=Math.max(biggest,write);
  }
  assert(total>10000&&biggest/total>.995,'Detached body part in variant '+kind+' frame '+f);
 }
}
console.log('Scene 03: 19200 garment contours, upright stance and 144 raster silhouette connectivity checks PASS');



// Scene 04: actual photo compositing, both orientations, source/spot coupling.
for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
 const p=clubPhotoLayout(w,h);
 assert(p.x>0&&p.y>0&&p.x+p.w<w&&p.y+p.h<p.panelY&&p.panelY+p.panelH<h);
 assert(Math.abs(p.w/p.h-(p.portrait?280/270:167/159))<1e-9);
 for(let i=0;i<6;i++)for(let k=0;k<300;k++){const b=clubBeamPose(k/30,i,k%101/100);
  const floorY=494+66*Math.max(0,(250-b.tx)/250,(b.tx-824)/250);
  assert(b.tx>=65&&b.tx<=1009&&b.ty>=floorY+10-1e-8&&b.ty<600);
 }
}
assert.equal(clubTrackProgress(30,120),.25);
assert.equal(clubTrackProgress(-1,120),0);
assert.equal(clubTrackProgress(130,120),1);
assert.equal(clubTrackProgress(10,undefined),0);
const clubCoverA=new Canvas(320,200),clubCoverB=new Canvas(200,320);
clubCoverA.getContext('2d').fillStyle='#00ff00';clubCoverA.getContext('2d').fillRect(0,0,320,200);
clubCoverB.getContext('2d').fillStyle='#ff0000';clubCoverB.getContext('2d').fillRect(0,0,200,320);
for(const [w,h] of [[640,360],[360,640]]){
 const canvas=new Canvas(w,h),ctx=canvas.getContext('2d'),signal=emptySignal(),p={scene:'club'},m={artist:'Artist Әнші',track:'Песня'};
 signal.duration=160;const b=clubPhotoLayout(w,h),x=Math.round(b.x+b.w/2),y=Math.round(b.y+b.h/2);
 render(ctx,p,m,signal,40,w,h,{cover:clubCoverA});const green=Array.from(readRaster(ctx,x,y,1,1).data),first=canvas.toBufferSync('png');
 render(ctx,p,m,signal,40,w,h,{cover:clubCoverA});assert(first.equals(canvas.toBufferSync('png')));
 render(ctx,p,m,signal,40,w,h,{cover:clubCoverB});const red=Array.from(readRaster(ctx,x,y,1,1).data);
 assert(green[1]>red[1]+40&&red[0]>green[0]+40,'User cover must be visible in the central frame');
}
console.log('Scene 04 projected geometry, floor contact, actual central cover and track progress: PASS');


// Scene 04: revised ring geometry, isolated membrane and local floor contact.
{
 const side=clubRingGeometry(2);assert.equal(side.filter(x=>x.kind==='cyan').length,3);
 assert(!side.some(x=>x.x===274&&x.y===207));assert(side.some(x=>x.x===248&&x.y===238&&x.kind==='cyan'));
 const q=emptySignal();for(const kind of ['pink','cyan'])for(let i=0;i<=100;i++){
  const t=i/60,quiet=clubMembrane(q,kind,t,i%8);assert.equal(quiet.scale,1);assert.equal(quiet.offset,0);
  assert.equal(clubMembrane({...q,high:1,mid:1},kind,t).scale,1);
  const loud=clubMembrane({...q,bass:.9,sub:.8,beat:.9,clubBassPulse:{amount:.9}},kind,t,i%8);
  assert(loud.scale>1&&loud.scale<=1.135+1e-9&&loud.offset>0&&loud.offset<=.018&&loud.shade<=.19);
 }
}

for(const i of [0,2]){
 const left=clubRingGeometry(i),right=clubRingGeometry(i+1);
 assert.equal(left.length,i===0?8:11);assert.equal(left.length,right.length);
 for(let j=0;j<left.length;j++){const a=left[j],b=right[j];assert.equal(a.x+b.x,1074);assert.equal(a.y,b.y);assert.equal(a.rx,b.rx);assert.equal(a.ry,b.ry);assert(Math.abs(a.angle+b.angle)<1e-9);}
}
for(let x=0;x<=1074;x+=3){
 const e=clubFloorEdge(x);let prior=Infinity;
 for(let k=0;k<=20;k++){const f=k/20,p=clubReflectionColumn(x,f);assert.equal(p.edge,e);assert(p.sourceY<=e&&p.destinationY>=e&&p.destinationY<=600);assert(p.opacity<=prior+1e-9);prior=p.opacity;}
 assert.equal(clubReflectionColumn(x,0).sourceY,e);assert.equal(clubReflectionColumn(x,1).destinationY,600);assert.equal(clubReflectionColumn(x,1).opacity,0);
}
for(const [w,h] of [[640,360],[360,640]]){
 const can=new Canvas(w,h),ctx=can.getContext('2d'),signal=emptySignal(),preset={scene:'club'},m={artist:'Әнші',track:'Песня'};
 signal.bands.fill(.7);signal.duration=160;const b=clubPhotoLayout(w,h),x=Math.round(b.x+b.w/2),y=Math.round(b.y+b.h/2);
 const readPhoto=()=>Array.from(readRaster(ctx,x,y,1,1).data);
 render(ctx,preset,m,signal,1,w,h,{cover:clubCoverA});const hot=readPhoto();
 const fy=Math.round(b.oy+555*b.scale),fw=Math.max(1,Math.round(w*.32)),fx=Math.round((w-fw)/2),fh=Math.max(1,Math.min(h-fy,Math.round(30*b.scale)));
 const floorA=Buffer.from(readRaster(ctx,fx,fy,fw,fh).data);
 render(ctx,preset,m,signal,4.5,w,h,{cover:clubCoverA});assert.deepEqual(readPhoto(),hot);
 const floorB=Buffer.from(readRaster(ctx,fx,fy,fw,fh).data);assert(!floorA.equals(floorB),'Floor lighting must respond to changed light position and palette');
}
console.log('Scene 04 calibrated rings, local floor reflections and photo color isolation: PASS');


// Scene 05: separate geometric and flash envelopes, quiet tunnel and strong accents.
{
 const quiet=emptySignal(),loud=emptySignal();loud.bass=1;loud.sub=1;loud.beat=1;loud.onset=1;loud.energy=1;loud.bands.fill(1);
 assert.equal(haloDrive(quiet).flash,0);assert.equal(haloDrive(quiet).zoom,1);
 assert(haloDrive(loud).flash>.95);assert(haloDrive(loud).zoom<=1.071);
 for(const side of [-1,1]){
  assert(haloArcState(loud,side,1).span>1.4);
  assert(haloArcState(quiet,side,1).span<.3);
  let prior=0;
  for(let i=0;i<=100;i++){const s=emptySignal();s.bass=i/100;s.beat=i/100;const q=haloDrive(s),a=haloArcState(s,side,1);assert(q.body>=prior-1e-9);prior=q.body;assert(a.span>0&&a.span<Math.PI/2&&a.alpha>=0&&a.alpha<=1);}
 }
 for(const [w,h] of [[640,360],[360,640]]){
  const can=new Canvas(w,h),ctx=can.getContext('2d'),p={scene:'halo'},m={artist:'Author Әнші',track:'Песня'};
  render(ctx,p,m,quiet,2,w,h,{});const a=can.toBufferSync('png');
  loud.duration=146;render(ctx,p,m,loud,2,w,h,{});const b=can.toBufferSync('png');assert(!a.equals(b));
  render(ctx,p,m,loud,2,w,h,{});assert(b.equals(can.toBufferSync('png')));
 }
}
console.log('Scene 05 quiet depth, bass arc opening and separate flash envelope: PASS');

// Scene 05 measured landscape proportions.
for(const [w,h] of [[1280,720],[1920,1080]]){const p=haloLayout(w,h);assert(Math.abs(p.r/h-.532)<1e-9);assert(Math.abs(p.ir/p.r-.165)<1e-9);assert(Math.abs((p.artistY-p.cy)/p.r-.145)<1e-9);}


// Scene 06: original angular glyphs, complete spectrum and photograph layering.
{
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZАБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯӘҒҚҢӨҰҮҺІ';
 for(const ch of alphabet){assert(hudGlyphAvailable(ch));assert(hudGlyphAvailable(ch.toLowerCase()));}
 for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]]){
  const l=hudTextTerrainLayout(w,h,true),quiet=emptySignal(),loud=emptySignal();loud.bands.fill(1);
  assert(hudPeakProfile(quiet).every(x=>x===0));
  assert(hudTerrainRows(w,w*.896,quiet,l.base,l.depth,l.amplitude).every(row=>row.every(p=>p[1]===l.base)));
  const rows=hudTerrainRows(w,w*.896,loud,l.base,l.depth,l.amplitude);
  assert(Math.min(...rows[9].map(p=>p[1]))<l.ty);
  for(let j=1;j<10;j++)for(let k=0;k<64;k++)assert(rows[j][k][1]<=rows[j-1][k][1]+1e-9);
 }
 for(const [w,h] of [[640,360],[360,640]]){
  const canvas=new Canvas(w,h),ctx=canvas.getContext('2d'),p={scene:'hud'},quiet=emptySignal(),loud=emptySignal(),m={artist:'ӘНШІ АТЫ',track:'ҚАЗАҚША ӘН',extra:'AUDIO SYSTEM'};
  loud.bands.fill(.85);loud.bass=1;loud.beat=1;loud.energy=.8;
  render(ctx,p,m,quiet,3,w,h,{cover:clubCoverA,background:clubCoverB});const a=canvas.toBufferSync('png');
  render(ctx,p,m,loud,3,w,h,{cover:clubCoverA,background:clubCoverB});const b=canvas.toBufferSync('png');assert(!a.equals(b));
  render(ctx,p,m,loud,3,w,h,{cover:clubCoverA,background:clubCoverB});assert(b.equals(canvas.toBufferSync('png')));
  const c=hudCoverLayout(w,h),px=readRaster(ctx,Math.floor(c.px),Math.floor(c.py),1,1).data;assert(px[1]>px[0]+50,'Color cover should not inherit grayscale background');
 }
}
console.log('Scene 06 original glyph coverage, quiet/active wireframe and cover separation: PASS');


// Repeat scene 06 calibration: height ratios, all digits and frequent punctuation.
{
 for(const ch of '0123456789-.:/+!')assert(hudGlyphAvailable(ch));
 const q=emptySignal();q.bands.fill(1);const p=hudPeakProfile(q);
 const a=Math.max(...p.slice(4,18)),b=Math.max(...p.slice(24,39)),d=Math.max(...p.slice(44,58));
 assert(a>.95&&b>.45&&b<.67&&d>.35&&d<b);
 for(let k=0;k<64;k++){const s=emptySignal();s.bands[k]=1;assert(hudPeakProfile(s)[k]>0);}
 for(const [w,h] of [[1280,720],[1920,1080]]){const l=hudTextTerrainLayout(w,h,true);assert(Math.abs(l.top/h-.165)<1e-9);assert(Math.abs(hudCaptionBoxes(w,h,true).track.h/h-.079)<1e-9);}
 for(const [w,h] of [[640,360],[360,640]]){
  const can=new Canvas(w,h),ctx=can.getContext('2d'),s=emptySignal(),m={artist:'ӘНШІ 2026',track:'ӘН / SONG!',extra:'AUDIO SYSTEM'};
  s.bands.fill(.72);s.energy=.65;s.beat=.8;
  render(ctx,{scene:'hud'},m,s,5,w,h);const a=can.toBufferSync('png');render(ctx,{scene:'hud'},m,s,5,w,h);assert(a.equals(can.toBufferSync('png')));
  render(ctx,{scene:'hud'},m,s,6,w,h);assert(!a.equals(can.toBufferSync('png')));
 }
}
console.log('Scene 06 refined peak balance, original digit glyphs and deterministic moving atmosphere: PASS');
{
 const quiet=emptySignal(),wide=emptySignal();wide.bands.fill(1);
 const profile=hudPeakProfile(wide);
 assert(profile.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
 for(const i of [0,20,40,63])assert(profile[i]>.20,'Active valleys and edges must not collapse');
 for(const i of [0,20,40,63]){
  const signal=emptySignal();signal.bands[i]=.8;
  assert(hudPeakProfile(signal)[i]>.10,'Local band must make its own visible hill');
 }
 for(const [w,h] of [[1280,720],[1920,1080],[720,1280],[1080,1920]]){
  const l=hudTextTerrainLayout(w,h,true);
  for(let k=0;k<64;k++){
   const signal=emptySignal();signal.bands[k]=1;
   const rows=hudTerrainRows(w,w*.896,signal,l.base,l.depth,l.amplitude);
   for(const row of rows){
    const seg=hudCurveSegments(row);
    for(let i=0;i<seg.length;i++){
     const [a,b,d]=seg[i],v=row[i][1];
     for(let j=0;j<=8;j++){
      const t=j/8,u=1-t,y=u**3*v+3*u*u*t*a[1]+3*u*t*t*b[1]+t**3*d[1];
      assert(y>=Math.min(v,d[1])-1e-8&&y<=Math.max(v,d[1])+1e-8,'Curve overshoot');
     }
    }
   }
  }
 }
 for(const [w,h] of [[640,360],[360,640]]){
  const can=new Canvas(w,h),ctx=can.getContext('2d'),l=hudTextTerrainLayout(w,h,true),s=emptySignal(),p={scene:'hud'};
  const column=Math.floor(w*(.052+.896*20/63)),y=Math.floor(l.base-(l.amplitude+l.depth)*.08);
  s.bands[10]=.8;s.bands[30]=.8;s.bands[50]=.8;
  render(ctx,p,{},s,1,w,h);const before=Buffer.from(readRaster(ctx,column-5,y-5,10,10).data);
  s.bands[20]=1;render(ctx,p,{},s,1,w,h);
  assert(!before.equals(Buffer.from(readRaster(ctx,column-5,y-5,10,10).data)),'Valley actually responds in full renderer');
  render(ctx,p,{},quiet,1,w,h);const silent=can.toBufferSync('png');
  render(ctx,p,{},s,1,w,h);render(ctx,p,{},quiet,1,w,h);
  assert(silent.equals(can.toBufferSync('png')),'No residual mesh or history dependence');
 }
}
console.log('Scene 06 rounded continuous mesh, independent valleys/edges, no curve overshoot and raster response: PASS');


{
 for(const [w,h] of [[1280,720],[1920,1080],[720,1280],[1080,1920]]){
  const layout=miamiLayout(w,h),flat=miamiNeonBars(w,h,emptySignal());
  const palms=miamiPalmLayout(w,h);assert.equal(palms.length,4);
  assert(palms.every(p=>Number.isFinite(p.k)&&p.k>0&&Math.abs(p.lean)<.2));
  assert(palms[0].x<w*.25&&palms[1].x>w*.75&&palms[2].x<w*.06&&palms[3].x>w*.9);
  assert.equal(flat.length,192);assert(flat.every(p=>p.y===p.base&&p.v===0));
  assert(flat.every(p=>p.width>0&&p.x+p.width<=w));
  for(let k=0;k<64;k++){
   const s=emptySignal();s.bands[k]=1;const bars=miamiNeonBars(w,h,s);
   assert(bars.some(p=>p.y<p.base));
   assert(bars.every(p=>p.x>=0&&p.x+p.width<=w&&p.y<=layout.hy&&p.y>=layout.hy-Math.min(w,h)*.075-1e-8));
  }
 }
 for(const [w,h] of [[640,360],[360,640]]){
  const can=new Canvas(w,h),g=can.getContext('2d'),p={scene:'miami'},s=emptySignal(),m={artist:'Artist ӘҒҚҢӨҰҮҺІ Имя',track:'Ән / Song / Песня'};
  render(g,p,m,s,1,w,h);const quiet=can.toBufferSync('png');
  for(let i=0;i<64;i++)s.bands[i]=.8*Math.sin(i*.2)**2;
  render(g,p,m,s,1,w,h);const active=can.toBufferSync('png');
  assert(!quiet.equals(active));render(g,p,m,s,1,w,h);assert(active.equals(can.toBufferSync('png')));
  render(g,p,m,s,2,w,h);assert(!active.equals(can.toBufferSync('png')));
 }
}
console.log('Scene 07: 192 neon bars, 64-band coverage, multilingual captions and deterministic water/palms in both formats PASS');


// Scene 08: no short inner wing plus inactive tail; a single real spectrum
// extends all the way to each edge. Verify physical raster response there.
for(const [w,h] of [[1280,720],[1920,1080],[720,1280],[1080,1920]]){
 const q=emptySignal(),l=avatarPortraitLayout(w,h,0);
 for(const arm of avatarSpectrumBars(w,h,l.r,q,l.peak)){
  assert.equal(arm.bars[0].x,arm.inner);assert.equal(arm.bars.at(-1).x,arm.edge);
  assert(arm.bars.every(b=>b.a===0));
 }
 for(let k=0;k<64;k++){
  const s=emptySignal();s.bands[k]=1;
  for(const arm of avatarSpectrumBars(w,h,l.r,s,l.peak)){
   assert(arm.bars.some(b=>b.a>l.peak*.25),'Missing band '+k);
   assert(arm.bars.every(b=>b.x>=0&&b.x<=w&&b.a>=0&&b.a<=l.peak));
  }
 }
 const full=emptySignal();full.bands.fill(.6);full.energy=.6;full.bass=.6;
 assert(avatarSpectrumBars(w,h,l.r,full,l.peak).every(arm=>arm.bars.every(b=>b.a>l.peak*.38)));
 for(let i=0;i<=255;i++)for(const age of [0,4,8,12.9]){
  const cam=avatarCameraEffect({avatarBassPulse:{amount:i/255,frame:i,age}},w,h);
  assert(cam.scale>=1&&cam.scale<=1.024);
  assert(Math.abs(cam.dx)<=(cam.scale-1)*w/2&&Math.abs(cam.dy)<=(cam.scale-1)*h/2);
 }
 assert.deepEqual(avatarCameraEffect({beat:1,high:1,bass:1},w,h),{scale:1,dx:0,dy:0,blur:0});
}
for(const [w,h] of [[640,360],[360,640]]){
 const canvas=new Canvas(w,h),g=canvas.getContext('2d'),p={scene:'avatar'},m={artist:'Әнші',track:'English / Русский'},s=emptySignal();
 const strip=x=>Buffer.from(readRaster(g,x,Math.floor(h*.50)-8,8,5).data);
 render(g,p,m,s,1,w,h);const quiet=canvas.toBufferSync('png'),left=strip(4),right=strip(w-12);
 s.bands.fill(.65);s.energy=.5;
 render(g,p,m,s,1,w,h);const active=canvas.toBufferSync('png');
 assert(!left.equals(strip(4))&&!right.equals(strip(w-12)),'Outer raster strips must actually respond');
 render(g,p,m,s,1,w,h);assert(active.equals(canvas.toBufferSync('png')));
 const camera={...s,avatarBassPulse:{amount:1,frame:2,age:0}};
 render(g,p,m,camera,1,w,h);assert(!active.equals(canvas.toBufferSync('png')));
 // A full-canvas move also affects the caption/cover, not only the backdrop.
 const moved=Buffer.from(readRaster(g,Math.floor(w*.25),Math.floor(h*.68),Math.floor(w*.5),Math.floor(h*.14)).data);
 render(g,p,m,s,1,w,h);assert(!moved.equals(Buffer.from(readRaster(g,Math.floor(w*.25),Math.floor(h*.68),Math.floor(w*.5),Math.floor(h*.14)).data)));
 render(g,p,m,emptySignal(),1,w,h);assert(quiet.equals(canvas.toBufferSync('png')));
}
console.log('Scene 08: full-width 64-band spectrum, actual edge pixels, bounded bass-only whole-frame motion and silence PASS');


// Scene 08.1: measured spectrum uses the entire amber display; square cover
// and stable cabinet geometry, with independent musical environment/driver light.
import {radioDisplayBars,radioCassetteLayout,radioFogState} from '../web/engine.js';
for(const [w,h] of [[1280,720],[1920,1080],[720,1280],[1080,1920]]){
 const q=emptySignal(),{hy,bw,bh,cy}=radioLayout(w,h),dx=w/2-bw*.225,dy=cy-bh/2+bh*.048,dw=bw*.45,dh=bh*.21;
 const captions=radioCaptionBoxes(dx,dy,dw,dh),flat=radioDisplayBars(q,dx,dy,dw,dh);
 assert(captions.artist.y+captions.artist.h/2<captions.track.y-captions.track.h/2);
 assert(captions.track.y+captions.track.h/2<flat[0].base-dh*.30);
 assert.equal(flat.length,96);assert(flat.every(b=>b.height===0));assert(flat.at(-1).x+flat.at(-1).width>dx+dw*.95);
 for(let k=0;k<64;k++){const s=emptySignal();s.bands[k]=1;const bars=radioDisplayBars(s,dx,dy,dw,dh);assert(bars.some(b=>b.height>dh*.18));assert(bars.every(b=>b.x>=dx&&b.x+b.width<=dx+dw&&b.y>=dy+dh*.61-1e-8&&b.y<=b.base&&b.height<=dh*.30));}
 const tx=w/2-bw*.147,ty=cy-bh/2+bh*.47,tw=bw*.294,th=bh*.34,c=radioCassetteLayout(tx,ty,tw,th);
 assert(c.x>=tx&&c.y>=ty&&c.x+c.size<=tx+tw&&c.y+c.size<=ty+th);
 assert(c.reelX[0]+c.reelRadius<c.x&&c.reelX[1]-c.reelRadius>c.x+c.size);
 const s=emptySignal();s.energy=.7;s.beat=1;s.bass=.6;
 assert(radioFogState(s,2).white>radioFogState(q,2).white);
 assert.deepEqual(radioFogState(s,2),radioFogState(s,2));assert.notDeepEqual(radioFogState(s,2),radioFogState(s,4));
 assert.deepEqual(radioLayout(w,h),{hy,bw,bh,cy});
}
for(const [w,h] of [[640,360],[360,640]]){
 const can=new Canvas(w,h),g=can.getContext('2d'),p={scene:'boombox'},q=emptySignal(),s=emptySignal(),cover=new Canvas(80,80),cg=cover.getContext('2d');
 cg.fillStyle='#08f070';cg.fillRect(0,0,80,80);
 const m={artist:'Әнші / Artist',track:'Русский / Әуен'},im={cover};
 const bw=w<h?720:w/h*720,bh=w<h?h/w*720:720,r=radioLayout(bw,bh),scale=w/bw;
 const photo=radioCassetteLayout(bw/2-r.bw*.147,r.cy-r.bh/2+r.bh*.47,r.bw*.294,r.bh*.34);
 const px=Math.round((photo.x+photo.size/2)*scale),py=Math.round((photo.y+photo.size/2)*scale);
 render(g,p,m,q,1,w,h,im);const still=can.toBufferSync('png'),old=Buffer.from(readRaster(g,4,4,12,12).data),a=Array.from(readRaster(g,px,py,1,1).data);
 assert(a[1]>a[0]+50&&a[1]>a[2]+50,'Square photo visible');
 s.bands.fill(.7);s.bass=.8;s.energy=.7;s.beat=1;s.mid=.6;s.high=.4;
 render(g,p,m,s,1,w,h,im);const active=can.toBufferSync('png');
 assert(!still.equals(active));assert(!old.equals(Buffer.from(readRaster(g,4,4,12,12).data)),'Background responds');
 const b=Array.from(readRaster(g,px,py,1,1).data);assert.deepEqual(a,b,'Photo remains fixed');
 render(g,p,m,s,1,w,h,im);assert(active.equals(can.toBufferSync('png')));
}
console.log('Scene 08.1: 96 display bars, square cover, stable deck and reactive fog PASS');


import {radioReflectionLayout,radioLightState} from '../web/engine.js';
for(const [w,h] of [[1280,720],[1920,1080],[720,1280],[1080,1920],[960,540],[540,960]]){
 const g=radioLayout(w,h),r=radioReflectionLayout(w,h);
 assert(r.x>=0&&r.x+r.width<=w&&r.y>=0&&Math.abs(r.y+r.height-r.hy)<1e-8);
 assert.equal(r.hy,g.hy);assert(r.depth>0&&r.compression>0&&r.compression<=1);
 if(w>=h){assert(Math.abs(g.bw/w-.73)<1e-9);assert(Math.abs((g.cy-g.bh/2)/h-.22)<.015);}
 for(let i=0;i<=255;i++){const k=i/255,l=radioLightState({energy:k,bass:k,mid:k,high:k,beat:k,onset:k});assert(Object.values(l).every(x=>x>=0&&x<=1));}
 const a=radioLightState({mid:1}),b=radioLightState({high:1});assert(a.left>a.right&&a.leftSpec>a.rightSpec);assert(b.right>b.left&&b.rightSpec>b.leftSpec);
}
for(const [w,h] of [[640,360],[360,640]]){
 const can=new Canvas(w,h),g=can.getContext('2d'),p={scene:'boombox'},s=emptySignal(),m={artist:'Әнші',track:'English / Русский'},cover=new Canvas(120,80),cg=cover.getContext('2d');
 cg.fillStyle='#f02020';cg.fillRect(0,0,120,80);cg.fillStyle='#0bf080';cg.fillRect(20,0,80,80);
 const bw=w<h?720:w/h*720,bh=w<h?h/w*720:720,l=radioLayout(bw,bh),d=w/bw,q=radioCassetteLayout(bw/2-l.bw*.147,l.cy-l.bh/2+l.bh*.47,l.bw*.294,l.bh*.34),im={cover};
 const photo=()=>Array.from(readRaster(g,Math.floor((q.x+q.size*.25)*d),Math.floor((q.y+q.size*.5)*d),1,1).data);
 render(g,p,m,s,1,w,h,im);const quiet=can.toBufferSync('png'),a=photo();assert(a[1]>a[0]+50&&a[1]>a[2]+50);
 const floorY=Math.min(h-2,Math.floor(l.hy*d)+2),floor=()=>Buffer.from(readRaster(g,Math.floor(w*.24),floorY,Math.floor(w*.52),Math.max(1,Math.min(h-floorY,8))).data);
 const before=floor();s.energy=.8;s.bass=.8;s.mid=.7;s.high=.6;s.beat=1;s.bands.fill(.7);
 render(g,p,m,s,1,w,h,im);const active=can.toBufferSync('png');assert(!quiet.equals(active));assert(!before.equals(floor()));assert.deepEqual(photo(),a);
 render(g,p,m,s,1,w,h,im);assert(active.equals(can.toBufferSync('png')));
 render(g,p,m,emptySignal(),1,w,h,im);assert(quiet.equals(can.toBufferSync('png')));
}
console.log('Scene 08.1 reference framing, single-source fading reflection, stable square crop and local illumination PASS');


import {cassetteWindowLayout,cassetteWindowSpectrum,cassetteDeskLayout} from '../web/engine.js';
for(const [w,h] of [[1280,720],[1920,1080],[720,1280],[1080,1920],[960,540],[540,960]]){
 const q=cassetteWindowLayout(w,h),g=cassetteShellGeometry(w,h),d=cassetteDeskLayout(w,h);
 assert(q.x>=0&&q.y>=0&&q.x+q.width<=w+1e-8&&q.y+q.height<=h);
 assert.deepEqual(d.shell,g);assert.deepEqual(g.top[3],g.side[0]);
 assert(cassetteWindowSpectrum(emptySignal(),w,h).every(b=>b.height===0));
 for(let k=0;k<64;k++){const s=emptySignal();s.bands[k]=1;const a=cassetteWindowSpectrum(s,w,h);assert(a.some(b=>b.height>q.height*.08));assert(a.every(b=>b.x>=q.x&&b.x+b.width<=q.x+q.width&&b.y>=q.y&&b.base<=q.y+q.height));}
}
for(const [w,h] of [[640,360],[360,640]]){
 const can=new Canvas(w,h),g=can.getContext('2d'),p={scene:'cassette'},s=emptySignal(),m={artist:'Әнші / Artist',track:'Русский / Әуен'};
 const baseW=w<h?720:w/h*720,baseH=w<h?h/w*720:720,scale=w/baseW,q=cassetteWindowLayout(baseW,baseH);
 const region=()=>Buffer.from(readRaster(g,Math.floor((q.x+q.width*.025)*scale),Math.floor((q.y+q.height*.68)*scale),Math.floor(q.width*.94*scale),Math.max(1,Math.floor(q.height*.22*scale))).data);
 render(g,p,m,s,1,w,h);const quiet=can.toBufferSync('png'),a=region();s.bands.fill(.75);
 render(g,p,m,s,1,w,h);const active=can.toBufferSync('png');assert(!a.equals(region()),'Window spectrum must change actual pixels');assert(!quiet.equals(active));render(g,p,m,s,1,w,h);assert(active.equals(can.toBufferSync('png')));
 render(g,p,m,emptySignal(),1,w,h);assert(quiet.equals(can.toBufferSync('png')));
}
console.log('Scene 09: perspective room, textured materials, window-only full spectral range and repeatable frame PASS');


import {cassetteProject,cassetteCablePose,cassetteMirrorFacets,cassetteHeadphoneGeometry} from '../web/engine.js';
for(const [w,h] of [[1280,720],[1920,1080],[720,1280],[1080,1920],[960,540],[540,960]]){
 const g=cassetteShellGeometry(w,h),q=cassetteWindowLayout(w,h);
 const hp=cassetteDeskLayout(w,h).headphones,p=cassetteHeadphoneGeometry(hp),[left,right]=p.cups;
 assert.equal(left.visible,'outer');assert.equal(right.visible,'inner');
 for(const [cup,other] of [[left,right],[right,left]]){
  const delta=other.center.map((v,k)=>v-cup.center[k]);
  assert(delta.reduce((sum,v,k)=>sum+v*cup.normal[k],0)>0);
  assert(cup.inner.every((v,k)=>Math.abs(v-cup.outer[k]-.57*cup.normal[k])<1e-9));
  assert(cup.rx>0&&cup.ry>cup.rx);
 }
 assert.deepEqual(p.band[0],left.hinge);assert.deepEqual(p.band.at(-1),right.hinge);
 assert.deepEqual(p.cable,[hp.x+p.port[0]*hp.r,hp.y+p.port[1]*hp.r]);
 assert(p.cable.every(Number.isFinite));
 assert(Math.abs(cassetteProject(g,g.bw,g.bh)[1]-g.side[3][1])<1e-8);
 assert(g.taper>0);
 for(let k=0;k<64;k++){const s=emptySignal();s.bands[k]=1;const bars=cassetteWindowSpectrum(s,w,h);assert(bars.some(b=>b.height>q.height*.08));assert(bars.every(b=>b.x+b.width<=q.x+q.width*.47||b.x>=q.x+q.width*.505));}
 const s=emptySignal();s.bass=1;
 const a=cassetteCablePose(g,s,0,w,h),b=cassetteCablePose(g,s,1,w,h);
 assert.deepEqual(a.end,b.end);assert.notDeepEqual(a.points,b.points);
 assert.deepEqual(a.end,cassetteProject(g,g.bw+g.dx*.77+g.bw*.15,g.bh*.175));
}
for(const r of [50,100,180])for(const time of [0,1,6,100]){
 const facets=cassetteMirrorFacets(r,time);assert.equal(facets.length,360);
 assert(facets.every(f=>f.pts.every(p=>Math.hypot(...p)<=r+1e-8)&&[f.lit,f.cool,f.stripe,f.depth].every(v=>v>=0&&v<=1+1e-8)));
}
for(const [w,h] of [[640,360],[360,640]]){
 const c=new Canvas(w,h),g=c.getContext('2d'),s=emptySignal(),p={scene:'cassette'},m={artist:'Әнші / Artist',track:'Русский / Әуен'};
 render(g,p,m,s,1,w,h);const a=c.toBufferSync('png');
 s.bass=.8;s.energy=.6;s.bands.fill(.7);render(g,p,m,s,1,w,h);const b=c.toBufferSync('png');assert(!a.equals(b));
 render(g,p,m,s,1,w,h);assert(b.equals(c.toBufferSync('png')));
 render(g,p,m,emptySignal(),1,w,h);assert(a.equals(c.toBufferSync('png')));
}
console.log('Scene 09: projected cabinet, mirror facets, unobstructed spectrum and attached cable PASS');

import {glitchPulse,glitchPerspectivePoint,glitchNebulaPoint,glitchTitleSlices,glitchWaveCurve} from '../web/engine.js';
for(const [w,h] of [[1280,720],[1920,1080],[720,1280],[1080,1920]]){
 const q=emptySignal(),s=emptySignal(),l=glitchWaveLayout(w,h);s.bass=.9;s.beat=1;s.energy=.7;s.wave.fill(.5);s.bands.fill(.7);
 for(const t of [0,.1,.5,1,5,21600]){
  for(let j=0;j<6;j++){
   assert(glitchWaveCurve(q,w,h,t,j).every(p=>p[1]===l.y));
   const pts=glitchWaveCurve(s,w,h,t,j);assert(pts.every(p=>p[1]>=l.y-l.upward-1e-8&&p[1]<=l.y+l.amplitude+1e-8));assert(Math.max(...pts.map(p=>p[1]))>l.y+l.amplitude*.45);
  }
  for(const side of [-1,1]){const far=glitchPerspectivePoint(w,h,side,0,40,t,0),near=glitchPerspectivePoint(w,h,side,26,40,t,0);assert(near.size>far.size);assert(Math.abs(near.y-h*.5)>Math.abs(far.y-h*.5));}
  assert(glitchTitleSlices(t,glitchPulse(s,t).title).every(p=>Math.abs(p.shift)<=.11&&p.alpha>=0&&p.alpha<=1));
 }
}
for(const [w,h] of [[640,360],[360,640]]){
 const c=new Canvas(w,h),g=c.getContext('2d'),p={scene:'glitch'},q=emptySignal(),m={title:'Әнші / Русский / English',artist:'Әуен',track:'Track'};
 render(g,p,m,q,.5,w,h);const a=c.toBufferSync('png');render(g,p,m,q,.5,w,h);assert(a.equals(c.toBufferSync('png')));
 const s=emptySignal();s.bass=.9;s.energy=.8;s.beat=1;s.bands.fill(.7);s.wave.fill(.5);
 render(g,p,m,s,.5,w,h);const b=c.toBufferSync('png');assert(!a.equals(b));render(g,p,m,s,.5,w,h);assert(b.equals(c.toBufferSync('png')));
 render(g,p,m,q,3,w,h);assert(!a.equals(c.toBufferSync('png')));
}
console.log('Scene 10: bounded sliced glyphs, perspective field, bass dip and deterministic renders PASS');

import {glitchPixelCells} from '../web/engine.js';
for(const [w,h] of [[1280,720],[1920,1080],[720,1280],[1080,1920]]){
 const l=glitchWaveLayout(w,h),q=emptySignal(),s=emptySignal();s.bass=1;s.beat=1;s.energy=1;s.wave.fill(.5);
 for(const time of [0,.1,.5,1,4,14.8,21600]){
  assert.equal(glitchPixelCells(time,0).length,0);
  assert(glitchPixelCells(time,1).length>0);
  assert.deepEqual(glitchPixelCells(time,1),glitchPixelCells(time,1));
  assert(glitchPixelCells(time,1).every(p=>p.x>=0&&p.x+p.w<=1+1e-8&&p.y>=0&&p.y+p.h<=1+1e-8&&p.alpha>=0&&p.alpha<=1));
  const a=glitchWaveCurve(q,w,h,time,0),b=glitchWaveCurve(s,w,h,time,0);
  assert(a.every(p=>p[1]===l.y));assert(b.every(p=>p[1]>=l.y-l.upward-1e-8&&p[1]<=l.y+l.amplitude+1e-8));
  assert(Math.max(...b.map(p=>p[1]))>l.y+l.amplitude*.65);
 }
}
for(const [w,h] of [[640,360],[360,640]]){
 const c=new Canvas(w,h),g=c.getContext('2d'),p={scene:'glitch'},s=emptySignal(),m={title:'ӘҒҚҢӨҰҮҺІ / Русский / English',artist:'Әнші',track:'Track'};
 render(g,p,m,s,1,w,h);const a=c.toBufferSync('png');
 s.beat=1;s.bass=.9;s.energy=.8;s.bands.fill(.7);s.wave.fill(.6);
 render(g,p,m,s,1,w,h);const b=c.toBufferSync('png');assert(!a.equals(b));render(g,p,m,s,1,w,h);assert(b.equals(c.toBufferSync('png')));
 render(g,p,m,emptySignal(),1,w,h);assert(a.equals(c.toBufferSync('png')));
 m.title='';render(g,p,m,s,1,w,h);assert(!b.equals(c.toBufferSync('png')));
}
{
 const {glitchParticlePoint}=await import('../web/engine.js');
 const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
 function stageHash(x,y,seed){let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1442695041);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
 function originalGlitchPoint(w,h,side,row,col,t,level=0,layer=0){
 const u=Math.min(w,h),far=layer===0,rows=far?45:27,cols=far?127:99;
 const f=row/(rows-1),q=col/(cols-1),z=far?.12+.38*f:.40+.60*f;
 const r=stageHash(col,row,far?1810:1811),j=stageHash(row,col,far?1812:1813);
 const phase=t*(far?.69:.53)+side*.31,amp=.65+.75*clamp(level);
 let x,y;
 if(far){
  // The distant granular surface fills the space between the projected
  // grid and the thin central channel. Its contours are never painted solid.
  const bend=.026*Math.sin(q*15+f*6+phase)+.018*Math.sin(q*29-f*9-phase*.81);
  x=w*(q+(.004+.003*amp)*Math.sin(f*8+phase+q*12)+(r-.5)*.010);
  const raw=.105+.236*Math.pow(f,.88)+amp*bend*(.32+.68*Math.sin(Math.PI*f*.85))+(j-.5)*.012;
  const d=raw-.101,edge=.101+.5*(d+Math.sqrt(d*d+.00038));
  y=h*(.5+side*Math.min(edge,.395));
 }else{
  // A shallow three-dimensional grid converges near the inner field,
  // spreading to the full width and continuing past the outer frame.
  const k=2*q-1,span=.40+.39*Math.pow(f,1.12),focus=.5+.038*Math.sin(phase*.56+side*.72);
  const warp=(.022*Math.sin(k*7+f*8-phase)+.012*Math.sin(k*17-f*11+phase*.84))*amp;
  x=w*(focus+k*span+.023*Math.sin(f*9+phase)*z);
  y=h*(.5+side*(.192+.343*Math.pow(f,1.33)+warp));
 }
 const taper=far?clamp((Math.abs(y/h-.5)-.10)/.065+.06):1;
 const twinkle=.78+.22*Math.sin(t*(1.1+1.6*j)+row*.31+col*.77);
 const size=u*(far?(.00165+.00175*z):(.00105+.0049*z*z))*(.70+.62*r)*(1+.16*level);
 const alpha=clamp((far?.34+.52*z:.29+.56*z)*(.75+.35*r)*taper*twinkle*(.84+.28*level));
 return {x,y,size,alpha,depth:z,softness:far?1.6-.45*f:.78-.51*f};
}
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]])for(const side of [-1,1])for(const layer of [0,1])for(let row=0;row<(layer?27:45);row+=3)for(let col=0;col<(layer?99:127);col+=4)for(const time of [0,1/60,14.8,21600]){
  const level=(col%11)/10;
  assert.deepEqual(glitchParticlePoint(w,h,side,row,col,time,level,layer),originalGlitchPoint(w,h,side,row,col,time,level,layer));
 }

 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){
  const u=Math.min(w,h);
  for(const side of [-1,1])for(const layer of [0,1])for(let row=0;row<(layer?27:45);row+=3)for(let col=0;col<(layer?99:127);col+=4)for(const t of [0,.5,5,14.8,21600]){
   const a=glitchParticlePoint(w,h,side,row,col,t,0,layer),b=glitchParticlePoint(w,h,side,row,col,t,1,layer),next=glitchParticlePoint(w,h,side,row,col,t+1/60,1,layer);
   assert(Object.values(b).every(Number.isFinite)&&b.size>a.size&&b.size<u*.009&&b.alpha>=0&&b.alpha<=1);
   assert(Math.abs(next.x-b.x)<w*.006&&Math.abs(next.y-b.y)<h*.006);
   assert.deepEqual(b,glitchParticlePoint(w,h,side,row,col,t,1,layer));
   assert(Math.abs(b.y-h*.5)>=h*.10&&Math.abs(b.y-h*.5)<=h*.65);
  }
  const far=glitchParticlePoint(w,h,-1,0,63,1,0,0),near=glitchParticlePoint(w,h,-1,26,49,1,0,1);
  assert(near.size>far.size&&near.depth>far.depth&&near.softness<far.softness);
 }
}
{
 // The field must remain visible near the upper right, not collapse to a
 // uniform dark border; the unlabelled title/trace channel remains dark.
 for(const [w,h] of [[640,360],[360,640],[480,480],[480,600]]){
  const c=new Canvas(w,h),g=c.getContext('2d'),s=emptySignal();s.bands.fill(.65);s.bass=.6;s.energy=.7;s.beat=.8;
  render(g,{scene:'glitch'},{},s,1.2,w,h);
  const a=readRaster(g,0,0,w,h).data;let lit=0,total=0,center=0,central=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=4*(y*w+x),v=Math.max(a[i],a[i+1],a[i+2]);
   if(y<h*.30&&x>w*.55){total++;if(v>45)lit++;}
   if(y>h*.42&&y<h*.54){central++;if(v>45)center++;}
  }
  assert(lit/total>.07,'Glitch upper-right particle coverage');assert(center/central<.005,'Glitch narrow channel remains clear');
 }
}
console.log('Scene 10: granular title breakup, separate projected points, reference-calibrated wave and quiet restoration PASS');

import {cassetteProjectionPlan} from '../web/engine.js';
for(const [w,h] of [[1280,720],[720,1280],[1920,1080],[1080,1920]])for(const density of [.65,1,1.5,2]){
 const g=cassetteShellGeometry(w,h),pad=g.bh*.095,top=-pad,rw=Math.ceil((g.bw+g.dx+g.bw*.16+pad*2)*density),rh=Math.ceil((g.bh+g.tilt+g.taper+pad*2)*density);
 const {project,reflect}=cassetteProjectionPlan(g,density,rw,rh,pad,top);
 let prev=0;
 for(const p of project){
  assert(Math.abs(p.px-prev)<1e-8);prev=p.px+p.n;
  for(const x of [p.px,p.px+p.n/2,p.px+p.n])for(const y of [0,rh/2,rh]){
   const expected=(cassetteProject(g,x/density-pad,top+y/density)[1]-g.y-top)*density;
   assert(Math.abs(p.slope*x+p.scale*y+p.offset-expected)<=.400001);
  }
 }
 assert(Math.abs(prev-rw)<1e-8);assert(reflect.length<=3);
 for(const p of reflect)for(const x of [p.px,p.px+p.n/2,p.px+p.n]){
  const a=cassetteProject(g,x/density-pad,g.bh)[1],support=(a-g.y-top)*density,target=(a-g.y-g.bh)*density;
  assert(Math.abs(p.slope*x-.64*support+p.offset-target)<1e-7);
 }
 assert(project.length+reflect.length<2*Math.ceil(rw/4));
}
console.log('Cassette adaptive projection: subpixel error, contiguous strips, exact reflection contact and fewer draw calls PASS');

 // Paper collage: geometry, full signal response, bounded contour and seek.
 const {paperLayout,paperEdge,paperWavePoints,paperDrive,paperChromaticOffsets}=await import('../web/engine.js');
 for(const [w,h] of [[1920,1080],[1080,1920],[1080,1080],[1080,1350]]){
  const l=paperLayout(w,h),q=emptySignal(),hit=emptySignal();Object.assign(hit,{bass:.9,sub:.7,beat:.9,onset:.8,energy:.8,high:.6});hit.wave.fill(.7);hit.bands.fill(.6);
  for(const b of [l.photo,l.artist,l.track])assert(b.x-b.w/2>=0&&b.x+b.w/2<=w&&b.y-b.h/2>=0&&b.y+b.h/2<=h);
  for(const t of [0,.033,1,7.7,16.4]){
   const pts=paperEdge(l.photo,t,paperDrive(hit).hit);assert.equal(pts.length,120);assert(pts.every(([x,y])=>x>=0&&x<=w&&y>=0&&y<=h));assert.deepEqual(pts,paperEdge(l.photo,t,paperDrive(hit).hit));
   assert(paperWavePoints(q,l.wave,t).every(([,y])=>y===l.wave.y));assert(paperWavePoints(hit,l.wave,t).some(([,y])=>Math.abs(y-l.wave.y)>l.wave.h*.1));
  }
 }
 // Transients concentrate at the leading edge rather than shaking the whole trace.
 const attack=emptySignal();attack.onset=.9;attack.beat=.8;
 const l=paperLayout(1920,1080),pts=paperWavePoints(attack,l.wave,1.2);
 const peak=values=>Math.max(...values.map(([,y])=>Math.abs(y-l.wave.y)));
 assert(peak(pts.slice(0,30))>l.wave.h*.2);
 assert(peak(pts.slice(80))<l.wave.h*.005);
 assert.equal(paperDrive(emptySignal()).split,0);
 const bassOnly=emptySignal();bassOnly.bass=1;assert.equal(paperDrive(bassOnly).split,0);
 assert(paperDrive(attack).split>.7);
 assert.deepEqual(pts,paperWavePoints(attack,l.wave,1.2));
 assert(paperChromaticOffsets(emptySignal(),1920,1080,1).every(([x,y])=>x===0&&y===0));
 for(const [w,h] of [[1920,1080],[1080,1920],[1080,1080],[1080,1350]]){
  const offsets=paperChromaticOffsets(attack,w,h,1.2);assert(offsets[0][0]>0&&offsets[2][0]<0);assert(offsets.flat().every(x=>Math.abs(x)<=Math.min(w,h)*.014));assert.deepEqual(offsets,paperChromaticOffsets(attack,w,h,1.2));
 }
 console.log('Paper glitch: four compositions, deterministic torn border and true audio waveform PASS');

 // Rainbow spectrum: every frequency, silence, bounded layout, stable reflection
 // and genuine raster variation without the user's source photo.
 {
 const {prismLayout,prismBars,prismWaterRows,prismWaterTiles,prismBeams}=await import('../web/engine.js');
 for(const [w,h] of [[1920,1080],[1080,1920],[1080,1080],[1080,1350]]){
  const l=prismLayout(w,h),quiet=emptySignal(),active=emptySignal();active.bands.fill(.8);active.bass=1;
  assert(prismBars(quiet,w,h).every(b=>b.height===0));
  assert(prismBars(active,w,h)[0].height>prismBars(active,w,h)[71].height);
  assert.equal(prismBeams(prismBars(quiet,w,h),w,h).length,0);
  const activeBars=prismBars(active,w,h),beams=prismBeams(activeBars,w,h);assert(beams.length>0&&beams.length<=10);
  assert(beams.every(b=>b.outer>=0&&b.outer<=w&&b.tipY>=0&&b.tipY<=b.y&&activeBars.some(v=>v.x===b.x&&v.y===b.y)));
  for(let k=0;k<64;k++){const s=emptySignal();s.bands[k]=1;const b=prismBars(s,w,h);assert(b.some(x=>x.height>0));assert(b.every(x=>x.y>=h*.12-1e-6&&x.x>=0&&x.x<=w));}
  for(const t of [0,.033,1,7.3,15.2]){const rows=prismWaterRows(w,h,t,.8);assert.equal(rows.length,76);assert(Math.abs(rows.at(-1).y+rows.at(-1).h-h)<1e-6);assert(rows.every(r=>r.sy>=0&&r.sy+r.sh<=l.hy+1e-6));assert.deepEqual(rows,prismWaterRows(w,h,t,.8));for(const row of rows){const tiles=prismWaterTiles(row,w,t);assert.equal(tiles.length,8);assert.equal(tiles[0].x,0);assert(Math.abs(tiles.at(-1).x+tiles.at(-1).w-w)<1e-7);assert(tiles.every(v=>v.sw>0&&v.sx>=0&&v.sx+v.sw<=w+1e-7&&v.alpha>=0&&v.alpha<=1));for(let i=1;i<tiles.length;i++)assert(Math.abs(tiles[i-1].sx+tiles[i-1].sw-tiles[i].sx)<1e-7);}}
  for(const b of [l.title,l.artist,l.track,l.clock])assert(b.x-b.w/2>=0&&b.x+b.w/2<=w&&b.y-b.h/2>=0&&b.y+b.h/2<=h);
 }
 const w=640,h=360,l=prismLayout(w,h),canvas=new Canvas(w,h),ctx=canvas.getContext('2d'),p={scene:'prism'},m={title:'ӘУЕН',artist:'Имя исполнителя',track:'Song Name'},q=emptySignal(),s=emptySignal();s.bands[2]=1;s.bands[33]=.9;s.energy=.7;s.bass=.9;
 render(ctx,p,m,q,1,w,h);const a=readRaster(ctx,0,Math.ceil(l.hy+8),w,35).data;
 render(ctx,p,m,s,1,w,h);const b=readRaster(ctx,0,Math.ceil(l.hy+8),w,35).data;
 assert(a.some((v,i)=>v!==b[i]),'Actual reflection did not respond to sound');
 const png=canvas.toBufferSync('png');render(ctx,p,m,s,1,w,h);assert(png.equals(canvas.toBufferSync('png')));
 const water=()=>Buffer.from(readRaster(ctx,0,Math.ceil(l.hy+8),w,35).data);
 const first=water();render(ctx,p,m,s,1.37,w,h);assert(!first.equals(water()),'Water must move with unchanged audio');
 render(ctx,p,m,s,1,w,h);assert(first.equals(water()),'Water seek must be deterministic');
 console.log('Rainbow spectrum: true bands, continuous perspective water, reflected pixels and deterministic time PASS');
 }

 {
 const {lakeLayout,lakeWave,lakeReflectionRows,lakePostLayout,lakeBirdLayout,lakePersonPose,lakePersonArtPose,lakeSunLight,lakeFogDensity}=await import('../web/engine.js');
 for(const [w,h] of [[1920,1080],[1080,1920],[1080,1080],[1080,1350]]){
  const l=lakeLayout(w,h),q=emptySignal(),s=emptySignal();s.bass=.8;s.onset=.9;s.bands.fill(.7);s.wave.fill(.4);
  for(const b of [l.artist,l.track])assert(b.x-b.w/2>=0&&b.x+b.w/2<=w&&b.y-b.h/2>=0&&b.y+b.h/2<=h);
  assert(lakeWave(q,w,h).every(x=>x[1]===l.wave.y));assert(lakeWave(s,w,h).some(x=>x[1]>l.wave.y));
  assert(lakeWave(s,w,h).every(x=>x[0]>=0&&x[0]<=w&&x[1]>=l.wave.y&&x[1]<=l.wave.y+l.wave.amp));
  for(const time of [0,.033,1,8,17.4]){const r=lakeReflectionRows(w,h,time);assert.equal(r.length,60);assert(r.every(v=>v.src>=0&&v.src+v.sh<=l.hy+1e-6&&v.alpha>=0&&v.alpha<=1));assert(Math.abs(r.at(-1).y+r.at(-1).dy-h)<1e-6);assert.deepEqual(r,lakeReflectionRows(w,h,time));}
 }
 const testSignal=emptySignal();testSignal.onset=.9;const pts=lakeWave(testSignal,1920,1080),bl=lakeLayout(1920,1080).wave.y;
 assert(Math.max(...pts.slice(60,92).map(v=>v[1]-bl))>Math.max(...pts.slice(0,35).map(v=>v[1]-bl))*10);
 for(const [w,h] of [[1920,1080],[1080,1920],[1080,1080],[1080,1350]]){const birds=lakeBirdLayout(w,h,8),prior=lakeBirdLayout(w,h,7);assert.equal(birds.length,5);assert(Math.abs((prior[0].x-birds[0].x)/w-.093)<1e-9);assert(birds.every((b,i)=>i===0||b.x>birds[i-1].x));assert(lakeBirdLayout(w,h,0).every(b=>b.x-b.size>w));assert(lakeBirdLayout(w,h,15.99).every(b=>b.x+b.size<0));assert.deepEqual(lakeBirdLayout(w,h,8),birds);const posts=lakePostLayout(w,h);assert.equal(posts.length,8);assert(posts.every(p=>p.x+p.width*.8<lakeLayout(w,h).personX));assert.equal(posts.filter(p=>p.ring).length,2);assert(posts.every(p=>p.contact>p.height&&p.contact<h&&p.width>0&&p.x>=0&&p.x<=w));}
 for(let j=0;j<16;j++){
  const a=j*Math.PI/8;let prev=lakeSunLight(.866,.633);
  for(let i=1;i<=80;i++){const r=i/40,v=lakeSunLight(.866+.125*r*Math.cos(a),.633+.145*r*Math.sin(a));assert(v<=prev+1e-10&&v>=0);prev=v;}
 }
 const p0=lakePersonPose(0);let min=Infinity,max=-Infinity;
 for(let i=0;i<=1048;i++){const t=i/60,p=lakePersonPose(t);assert.deepEqual(p.hip,p0.hip);assert.deepEqual(p,lakePersonPose(t));for(const leg of p.legs){assert(Math.abs(Math.hypot(leg.ankle[0]-leg.knee[0],leg.ankle[1]-leg.knee[1])-leg.length)<1e-9);assert(Math.abs(Math.hypot(leg.toe[0]-leg.ankle[0],leg.toe[1]-leg.ankle[1])-.145)<1e-9);}min=Math.min(min,p.legs[0].ankle[0]);max=Math.max(max,p.legs[0].ankle[0]);}
 assert(max-min>.19,'Seated legs must have clearly visible swing');
 const art0=lakePersonArtPose(0);for(let i=0;i<600;i++){const a=lakePersonArtPose(i/60);assert.deepEqual(a.hip,art0.hip);assert.deepEqual(a.legs.map(l=>l.knee),art0.legs.map(l=>l.knee));assert(a.legs.every(l=>Number.isFinite(l.rotation)&&Math.abs(l.rotation)<.56));}assert.notDeepEqual(lakePersonArtPose(0),lakePersonArtPose(.5));
 for(let j=0;j<3;j++)for(let i=0;i<=100;i++){const x=i/100,v=lakeFogDensity(x,.79,j),near=lakeFogDensity(x+.0001,.79,j);assert(v>=0&&v<=1&&Math.abs(v-near)<.015);}
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]])for(let k=0;k<64;k++){const s=emptySignal();s.bands[k]=1;assert(lakeWave(s,w,h).some(v=>v[1]>lakeLayout(w,h).wave.y),'Missing lake frequency '+k);}
 console.log('Rainy lake: continuous glow, fog, seated joint animation, reflection, post contacts and musical waveform PASS');
 }

{
 const {christmasLayout,christmasPulse,christmasBars,christmasSnow,christmasLighting,christmasArtLayout,christmasArtFrames}=await import('../web/engine.js');
 function rnd(i){let v=Math.sin(i*127.1+311.7)*43758.5453;return v-Math.floor(v);}
 function originalChristmasSnow(w,h,t){const u=Math.min(w,h),out=[];for(let i=0;i<450;i++){const depth=rnd(i+592),speed=.025+.23*depth*depth,phase=((rnd(i+442)+t*speed)%1+1)%1,xphase=((rnd(i+310)+t*.009*(.4+depth)+(.004+.012*depth)*Math.sin(t*(.48+.35*depth)+i))%1+1)%1;out.push({x:w*xphase,y:h*(phase*1.12-.06),r:u*(.00045+.0049*Math.pow(depth,3.5))*(.72+.48*rnd(i+781)),alpha:(.18+.77*depth)*Math.min(1,phase*16,(1-phase)*16),depth,tail:depth>.70?u*(.002+.012*Math.pow(depth,3)):0,angle:.12+.24*Math.sin(t*.9+i),twinkle:.86+.14*Math.sin(t*2.1+i*1.91)});}return out;}
 for(const [w,h] of [[1920,1080],[1080,1920],[1080,1080],[1080,1350]])for(const time of [0,1/60,8,3600,21600])assert.deepEqual(christmasSnow(w,h,time),originalChristmasSnow(w,h,time));

 const silent=emptySignal(),active=emptySignal();active.bass=.8;active.beat=.9;active.onset=.9;active.bands.fill(.8);
 assert.equal(christmasPulse(silent),0);assert(christmasPulse(active)>.8);const dark=christmasLighting(silent),lit=christmasLighting(active);for(const k of Object.keys(dark)){assert(lit[k]>dark[k]);assert(lit[k]<=1&&dark[k]>=0);}
 for(const [w,h] of [[1920,1080],[1080,1920],[1080,1080],[1080,1350]]){
  const l=christmasLayout(w,h);for(const b of [l.title,l.subtitle])assert(b.x-b.w/2>=0&&b.x+b.w/2<=w&&b.y-b.h/2>=0&&b.y+b.h/2<=h);
  const q=christmasBars(w,h,silent),a=christmasBars(w,h,active);assert.equal(q.length,a.length);assert(a.some((b,i)=>b.height>q[i].height));assert(q.every(b=>Math.abs(b.height-l.u*.004)<1e-8));assert(a.every(b=>b.height>=0&&b.height<=l.u*.323&&b.x>0&&b.x<w&&b.y-b.height>h*.50));const max=emptySignal();max.bands.fill(1);max.bass=max.beat=max.onset=1;assert(christmasBars(w,h,max).some(b=>b.height>=l.u*.30),'Spectrum must reach mid-tree at full peak');
  for(let bin=0;bin<64;bin++){const single=emptySignal();single.bands[bin]=1;const bars=christmasBars(w,h,single);assert(bars.some((b,i)=>b.height>q[i].height),'Christmas lost frequency '+bin);}
  const flakes=christmasSnow(w,h,8);assert.equal(flakes.length,450);assert.deepEqual(flakes,christmasSnow(w,h,8));assert.notDeepEqual(flakes,christmasSnow(w,h,8+1/60));assert(flakes.every(f=>f.x>=0&&f.x<=w&&f.y>=-h*.061&&f.y<=h*1.061&&f.alpha>=0&&f.alpha<=1));
 }
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){const l=christmasLayout(w,h),a=christmasArtLayout(w,h);assert(a.star.y+a.star.r>=a.tree.y);assert.equal(a.star.x,l.treeX);assert(a.tree.x>=0&&a.tree.x+a.tree.w<=w);assert(a.santa.x>=0&&a.santa.x+a.santa.w<=w);for(const [x,y,sw,sh] of Object.values(christmasArtFrames))assert(x>=0&&y>=0&&x+sw<=480&&y+sh<=560);}
 console.log('Christmas: attached star, generated sprites, real spectrum, deterministic layered snow and safe captions PASS');
}

{
 const {snowForestLayout,snowForestSpectrum,snowForestFlakes,snowForestRenderFlakes,withSnowForestDrawData,snowForestTrunks,snowForestMistDensity}=await import('../web/engine.js');
 // Fixed coefficients must preserve every seeded particle, including long absolute times.
 // The sprite-only path must match the public render geometry exactly and
 // return its scratch buffer even if a nested renderer or callback throws.
 for(const [w,h] of [[1920,1080],[1080,1920],[1080,1080],[1080,1350]])for(const time of [0,1/60,1/30,1.417,59.99,3600.017,-.017,604801]){
  const exact=snowForestRenderFlakes(w,h,time);
  withSnowForestDrawData(w,h,time,data=>{
   for(let i=0;i<exact.length;i++)assert.deepEqual(Array.from(data.subarray(i*3,i*3+3)),[exact[i].x,exact[i].y,exact[i].alpha]);
   const copy=data.slice();withSnowForestDrawData(h,w,time+1,other=>assert.notEqual(other,data));assert.deepEqual(data,copy);
  });
 }
 let released;assert.throws(()=>withSnowForestDrawData(640,360,1,data=>{released=data;throw Error('snow scratch');}),/snow scratch/);
 withSnowForestDrawData(640,360,2,data=>assert.equal(data,released));
 const originalFlakes=(w,h,t)=>{
  const rnd=i=>{const v=Math.sin(i*127.1+311.7)*43758.5453;return v-Math.floor(v);};
  const u=Math.min(w,h),out=[],wrap=v=>((v%1)+1)%1;
  for(let i=0;i<420;i++){
   const d=rnd(1261+i*11),kind=rnd(i*61+817),v=.014+.145*d*d*(.62+.72*kind);
   const slope=.28+.51*rnd(i*73+127),gust=.0032*Math.sin(t*.72+i*.13)+.0016*Math.sin(t*1.35+i*.61);
   const py=wrap(rnd(911+i*13)-t*v*slope+gust*.37),px=wrap(rnd(811+i*17)+t*v*u/w+gust*u/w);
   const fade=Math.min(1,px*28,(1-px)*28,py*24,(1-py)*24),twinkle=.72+.28*Math.sin(t*(.7+kind*1.8)+i*3.1);
   const near=d>.87,point=kind<.33||d<.30,r=u*(.00040+.00185*d*d)*(near?1.18:1);
   out.push({x:px*w,y:py*h,depth:d,alpha:(.038+.45*d*d)*fade*twinkle,r,tail:point?0:u*(.0012+.017*d*d*d)*(.72+.50*kind),slope,point,soft:near?2:d<.36?1:0});
  }return out;
 };
 for(const [w,h] of [[960,540],[540,960],[540,540],[540,675]])for(const t of [0,1/60,1.4,59.99,3600,21600])assert.deepEqual(snowForestFlakes(w,h,t),originalFlakes(w,h,t));

// The slow wind is sampled on a fixed 30 Hz grid, interpolated at render
// time. Compare periodic coordinates (wrap at screen edge), opacity and
// static identity against the original exact formula. Seek is deterministic.
 for(const [w,h] of [[1920,1080],[1080,1920],[1080,1080],[1080,1350]])for(const time of [0,1/60,1/30,1.4,1.417,59.99,3600.017,21600.019,-.017,604801]){
  const exact=snowForestFlakes(w,h,time),sample=snowForestRenderFlakes(w,h,time);
  const distance=(a,b,period)=>Math.min(Math.abs(a-b),period-Math.abs(a-b));
  for(let i=0;i<exact.length;i++){
   const a=exact[i],b=sample[i];
   assert(distance(a.x,b.x,w)<.002&&distance(a.y,b.y,h)<.002);
   assert(Math.abs(a.alpha-b.alpha)<.00003);
   for(const key of ['depth','r','tail','slope','point','soft'])assert.equal(a[key],b[key]);
  }
  snowForestRenderFlakes(w,h,time+7.123);snowForestRenderFlakes(w,h,time-3.7);
  assert.deepEqual(snowForestRenderFlakes(w,h,time),sample);
 }


 for(const [w,h] of [[1920,1080],[1080,1920],[1080,1080],[1080,1350]]){const q=emptySignal(),l=snowForestLayout(w,h);assert(l.title.x-l.title.w/2>=0&&l.title.x+l.title.w/2<=w);assert(snowForestSpectrum(w,h,q).every(b=>b.height===0));for(let i=0;i<64;i++){const s=emptySignal();s.bands[i]=1;const bars=snowForestSpectrum(w,h,s);assert.equal(bars.length,64);assert(bars[i].height>0);assert(bars.every((b,j)=>j===i||b.height===0));}const flakes=snowForestFlakes(w,h,8);assert.equal(flakes.length,420);assert.deepEqual(flakes,snowForestFlakes(w,h,8));assert.notDeepEqual(flakes,snowForestFlakes(w,h,8+1/60));assert(flakes.every(p=>p.x>=0&&p.x<=w&&p.y>=0&&p.y<=h&&p.alpha>=0&&p.alpha<=1&&p.slope>=.28&&p.slope<=.79));const trunks=snowForestTrunks(w,h);assert.equal(trunks.length,194);assert(trunks.every(p=>p.width>0&&p.base>h*.6&&p.base<h));const next=snowForestFlakes(w,h,8+1/60);const moving=flakes.filter((p,i)=>p.x>w*.1&&p.x<w*.9&&p.y>h*.1&&p.y<h*.9&&next[i].x>p.x&&next[i].y<p.y);assert(moving.length>flakes.length*.35);}
 for(let layer=0;layer<3;layer++)for(let i=0;i<=100;i++)for(let j=0;j<=30;j++){const x=i/100,y=j/30,a=snowForestMistDensity(x,y,layer);assert(a>=0&&a<=1);assert(Math.abs(a-snowForestMistDensity(x+.0001,y,layer))<.015);}
 assert(snowForestMistDensity(.5,.82)>snowForestMistDensity(.5,.25)*10);
 for(const [w,h] of [[640,360],[360,640],[640,640],[640,800]]){
  const canvas=new Canvas(w,h),ctx=canvas.getContext('2d'),p={scene:'snowForest'},s=emptySignal(),m={title:'Әуен / Снежный лес'};
  const flakes=snowForestFlakes(w,h,8);assert(flakes.some(p=>p.point&&p.tail===0));assert(flakes.some(p=>!p.point&&p.soft===2&&p.tail>0));
  render(ctx,p,m,s,1,w,h);const before=canvas.toBufferSync('png');
  render(ctx,p,m,s,1.5,w,h);assert(!before.equals(canvas.toBufferSync('png')),'Snow and mist must animate in silence');
  render(ctx,p,m,s,1,w,h);assert(before.equals(canvas.toBufferSync('png')),'Snow must be deterministic after seek');
  s.bands[3]=1;render(ctx,p,m,s,1,w,h);assert(!before.equals(canvas.toBufferSync('png')),'Spectrum must react to audio');
 }
 const {snowForestAtlasGeometry,glitchFieldBudget}=await import('../web/engine.js');
 const atlas=snowForestAtlasGeometry();
 assert.equal(atlas.cols*atlas.rows,420);
 for(const p of snowForestFlakes(720,720,0)){
  const margin=4*p.r+4;
  assert(atlas.anchorX-p.tail*atlas.scale-margin>=0);
  assert(atlas.anchorX+margin<=atlas.cellW);
  assert(atlas.anchorY-margin>=0);
  assert(atlas.anchorY+p.tail*p.slope*atlas.scale+margin<=atlas.cellH);
 }
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){
  const fast=glitchFieldBudget(w,h,true),full=glitchFieldBudget(w,h,false);
  assert(Math.max(fast.width,fast.height)<=720);assert.equal(fast.step,2);assert.equal(full.step,1);
  assert.equal(full.width,Math.min(1280,w));
  const canvas=new Canvas(w,h),ctx=canvas.getContext('2d'),p={scene:'glitch'},s=emptySignal(),m={title:'Әуен / MUSIC',artist:'Artist',track:'Song'};
  s.bands.fill(.65);s.wave.fill(.5);s.bass=.8;s.beat=.7;s.energy=.7;
  render(ctx,p,m,s,1,w,h,{}, {preview:true});const fastFrame=canvas.toBufferSync('png');
  render(ctx,p,m,s,1.1,w,h,{}, {preview:true});assert(!fastFrame.equals(canvas.toBufferSync('png')));
  render(ctx,p,m,s,1,w,h,{}, {preview:true});assert(fastFrame.equals(canvas.toBufferSync('png')));
  render(ctx,p,m,s,1,w,h);const fullFrame=canvas.toBufferSync('png');assert(!fullFrame.equals(fastFrame));
  render(ctx,p,m,s,1,w,h,{}, {preview:true});assert(fastFrame.equals(canvas.toBufferSync('png')));
  render(ctx,p,m,s,1,w,h);assert(fullFrame.equals(canvas.toBufferSync('png')),'Preview cannot contaminate export');
 }
 console.log('Snow forest / color wave: atlas bounds, preview budget, independent export and deterministic seek PASS');
}

{
 const {backstageLayout,backstagePulse,backstageGlyph,backstageGlyphs,backstageScale,backstageProgress,backstageTruss,backstagePhotoCrop}=await import('../web/engine.js');
 const quiet=emptySignal(),loud=emptySignal();loud.bass=1;loud.onset=1;loud.bands.fill(.8);assert.equal(backstagePulse(quiet),0);assert.equal(backstageGlyph(quiet,0,8),0);assert(backstageGlyph(loud,0,8)>0);assert(backstageGlyphs(loud,8).filter(v=>v>0).length<=4);assert(backstageGlyphs(loud,8).filter(v=>v===0).length>=4);assert(backstageScale(quiet)<backstageScale(loud));for(let i=0;i<64;i++){const one=emptySignal();one.bands[i]=1;one.onset=1;assert(backstageGlyphs(one,8).some(v=>v>0),'Lost band '+i);}assert.equal(backstageProgress(56.9,63).text,'00:56');assert.equal(backstageProgress(70,63).fraction,1);assert.equal(backstageProgress(10,0).fraction,0);
 for(const [w,h] of [[1920,1080],[1080,1920],[1080,1080],[1080,1350]]){const l=backstageLayout(w,h);for(const b of [l.artist,l.title,l.extra,l.clock])assert(b.x-b.w/2>=0&&b.x+b.w/2<=w&&b.y-b.h/2>=0&&b.y+b.h/2<=h);for(let i=0;i<10;i++){const a=backstageTruss(w,h,-1,i),b=backstageTruss(w,h,1,i);assert(Math.abs(a.x+b.x-w)<1e-8&&a.width>0&&a.bottom>a.top);}}
 for(const [w,h] of [[1920,1080],[1080,1920],[1080,1080],[1080,1350]]){
  const {sx,sy,sw,sh}=backstagePhotoCrop(w,h,1440,810);
  assert(sx>=0&&sy>=0&&sw>0&&sh>0&&sx+sw<=1440+1e-8&&sy+sh<=810+1e-8);
  assert(Math.abs(sw/sh-w/h)<1e-9,'Photo must not be stretched');
 }
 console.log('Backstage: generated image, text regions, reactive glyphs, timer and aspect-preserving crop PASS');
}

{
 const {electricLayout,electricPulse,electricCable,electricSpectrum,electricDischarge,electricPacket,electricBranches}=await import('../web/engine.js');
 const q=emptySignal(),s=emptySignal();Object.assign(s,{bass:1,sub:1,beat:1,onset:1,energy:1});s.bands.fill(.8);assert.equal(electricPulse(q).arc,0);assert(electricPulse(s).cap>electricPulse(q).cap);assert(electricPulse(s).cap<=.32300001);
 for(const [w,h] of [[1920,1080],[1080,1920],[1080,1080],[1080,1350]]){const l=electricLayout(w,h);assert(l.x-l.r>0&&l.x+l.r<w);for(const b of [l.title,l.subtitle])assert(b.x-b.w/2>=0&&b.x+b.w/2<=w&&b.y-b.h/2>=0&&b.y+b.h/2<=h);for(const side of [-1,1])for(const v of [-1,1]){assert.deepEqual(electricCable(w,h,side,v,1),[side<0?0:w,v<0?0:h]);const before=electricCable(w,h,side,v,.58-1e-6),after=electricCable(w,h,side,v,.58+1e-6);assert(Math.hypot(before[0]-after[0],before[1]-after[1])<w*.00001);const a=electricDischarge(w,h,s,2,side,v);assert.deepEqual(a,electricDischarge(w,h,s,2,side,v));assert.notDeepEqual(a,electricDischarge(w,h,s,2+1/60,side,v));assert(electricDischarge(w,h,q,2,side,v).every(p=>p.brightness===0));}const silent=electricSpectrum(w,h,q);for(let j=0;j<64;j++){const z=emptySignal();z.bands[j]=1;const active=electricSpectrum(w,h,z);assert.notDeepEqual(active,silent,'Lost band '+j);}}
 const sustained=emptySignal();Object.assign(sustained,{bass:.8,sub:.8,energy:.8});assert(electricPulse(sustained).arc<.2);assert(electricPulse(s).arc>.9);
 for(const [w,h] of [[1920,1080],[1080,1920],[1080,1080],[1080,1350]]){const l=electricLayout(w,h),p=electricSpectrum(w,h,s),dist=([x,y])=>Math.hypot(x-l.x,y-l.y);assert(Math.max(...p.slice(0,16).map(dist))>Math.max(...p.slice(48,80).map(dist)));}
 // Discharge packets travel from the corner to the speaker, not vice versa.
 for(let arm=0;arm<4;arm++)for(let i=1;i<90;i++){const f=i/100,dt=.005;assert(Math.abs(electricPacket(f,2,arm)-electricPacket(f-1.85*dt,2+dt,arm))<1e-10);}
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]])for(const side of [-1,1])for(const v of [-1,1])for(const time of [0,.13,.37,1,2,5.4,15.7]){
  const a=electricDischarge(w,h,s,time,side,v),branches=electricBranches(w,h,s,time,side,v,a);
  assert.equal(a.length,145);assert(a.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.brightness>=0&&p.brightness<=1));
  assert(Math.max(...a.map(p=>p.brightness))>.55);assert(Math.min(...a.map(p=>p.brightness))<.25);
  assert(branches.length>=1&&branches.length<=3);assert.deepEqual(branches,electricBranches(w,h,s,time,side,v,a));
  assert.deepEqual(electricBranches(w,h,q,time,side,v),[]);
  for(const branch of branches){const root=branch.points[0],anchor=a[branch.index];assert.equal(root.x,anchor.x);assert.equal(root.y,anchor.y);assert.equal(branch.points.at(-1).alpha,0);assert(branch.points.every((p,i)=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&(i===0||p.alpha<=branch.points[i-1].alpha)));assert(Math.hypot(branch.points.at(-1).x-root.x,branch.points.at(-1).y-root.y)>Math.min(w,h)*.015);}
 }
 console.log('Electric speaker: inward charge packets, branching plasma, cable anchors and deterministic discharges PASS');
}

{
 const {darkWatersLayout,darkWatersSpectrum,darkWatersBoatPose,darkWatersRows,darkWatersHeight,darkWatersReflectionRows,darkWatersRope,darkWatersFogDensity,darkWatersFogPose,darkWatersSkyCrop}=await import('../web/engine.js');
 for(const [w,h] of [[1920,1080],[1080,1920],[1080,1080],[1080,1350]]){
  const l=darkWatersLayout(w,h),q=emptySignal();assert(darkWatersSpectrum(w,h,q).every(b=>b.height===0));
  for(let i=0;i<64;i++){const s=emptySignal();s.bands[i]=1;const a=darkWatersSpectrum(w,h,s);assert(a[i].height>0&&a.every((b,j)=>j===i||b.height===0));}
  for(const t of [0,1/60,4,8,15.1]){const r=darkWatersRows(w,h,t),b=darkWatersBoatPose(w,h,t);assert.equal(r.length,240);assert(Math.abs(r.at(-1).y+r.at(-1).dy-h)<1e-7);assert(r.every(a=>a.sy>=0&&a.sy<512&&a.offset>=0&&a.offset<a.span));assert(b.y-b.h>l.hy&&b.y<h);assert.deepEqual(r,darkWatersRows(w,h,t));}
  assert.notDeepEqual(darkWatersRows(w,h,1),darkWatersRows(w,h,1+1/60));assert.notDeepEqual(darkWatersBoatPose(w,h,1),darkWatersBoatPose(w,h,1+1/60));
 }
 for(const [w,h] of [[1920,1080],[1080,1920],[1080,1080],[1080,1350]]){const b=darkWatersBoatPose(w,h,8),r=darkWatersRows(w,h,8),m=darkWatersReflectionRows(b,8),[p]=darkWatersRope(b);assert(r[0].footprint>r.at(-1).footprint&&r[0].span<r.at(-1).span);assert.equal(m.length,28);assert(Math.abs(m.at(-1).sy+m.at(-1).sh-238)<1e-7);assert(m.every((a,i)=>i===0||a.alpha<m[i-1].alpha));assert(Math.abs((p[0]-b.x)*Math.cos(b.angle)+(p[1]-b.y)*Math.sin(b.angle)-b.w*.485)<1e-7);}
 for(let i=0;i<200;i++){const x=i/200,z=i*.013;assert(Math.abs(darkWatersHeight(x,z)-darkWatersHeight(x+1,z))<1e-10);assert(Math.abs(darkWatersHeight(x,z)-darkWatersHeight(x,z+1))<1e-10);}
 for(const [w,h] of [[1920,1080],[1080,1920],[1080,1080],[1080,1350]]){
  const l=darkWatersLayout(w,h),r=darkWatersSkyCrop(w,l.hy,1152,404);
  assert(r.sx>=0&&r.sy>=0&&r.sx+r.sw<=1152+1e-8&&r.sy+r.sh<=404+1e-8);assert(Math.abs(r.sw/r.sh-w/l.hy)<1e-8);
  for(const layer of [0,1]){const a=darkWatersFogPose(w,h,0,layer),b=darkWatersFogPose(w,h,1,layer);assert.notDeepEqual(a,b);assert(a.y<l.hy&&a.y+a.height>l.hy);}
  const s=emptySignal();s.bands[12]=.5;assert(darkWatersSpectrum(w,h,s)[12].height>h*.005);
 }
 for(const layer of [0,1])for(let j=0;j<=60;j++)for(let i=0;i<=100;i++){
  const x=i/100,y=j/60,d=darkWatersFogDensity(x,y,layer);assert(d>=0&&d<=1);assert(Math.abs(d-darkWatersFogDensity(x+1,y,layer))<1e-9);if(j===0||j===60)assert.equal(d,0);
 }
 console.log('Dark waters: generated landscape and hull, continuous moving fog, 64 bands and perspective water PASS');
}

{
 const {whiteReliefLayout,whiteReliefBars,whiteReliefClock,whiteReliefShadow}=await import('../web/engine.js');
 for(const [w,h] of [[1920,1080],[1080,1920],[1080,1080],[1080,1350]]){
  const l=whiteReliefLayout(w,h),q=emptySignal(),quiet=whiteReliefBars(w,h,q);assert.equal(quiet.length,60);assert(quiet.every(b=>b.height===h*.006&&b.value===0));assert.equal(quiet[0].lo,0);assert.equal(quiet.at(-1).hi,64);
  for(let i=0;i<64;i++){const a=emptySignal();a.bands[i]=1;const bars=whiteReliefBars(w,h,a),active=bars.filter(b=>b.height>h*.006);assert.equal(active.length,1);assert(active[0].lo<=i&&active[0].hi>i);assert(bars.every(b=>b.y-b.height/2>=0&&b.y+b.height/2<=h));}
  for(const b of [l.title,l.artist,l.clock])assert(b.x-b.w/2>=0&&b.x+b.w/2<=w&&b.y-b.h/2>=0&&b.y+b.h/2<=h);
  const a=whiteReliefShadow(l,h*.2);assert(a.dx>0&&a.dy>a.dx);
 }
 assert.equal(whiteReliefClock(27,166).text,'00:27 - 02:46');assert.equal(whiteReliefClock(3,0).text,'00:03 - --:--');assert.equal(whiteReliefClock(20,10).fraction,1);
 for(const [w,h] of [[1920,1080],[1080,1920],[1080,1080],[1080,1350]]){const l=whiteReliefLayout(w,h),flat=emptySignal();flat.bands.fill(.67);assert(Math.max(...whiteReliefBars(w,h,flat).map(b=>b.height))<h*.09);assert(Math.max(...whiteReliefBars(w,h,flat).map(b=>b.height))>h*.04);const a=emptySignal();a.bands[3]=1;assert(Math.max(...whiteReliefBars(w,h,a).map(b=>b.height))>h*.6);const near=whiteReliefShadow(l,h*.006),far=whiteReliefShadow(l,h*.55);assert(far.dx>near.dx&&far.blur>near.blur&&far.opacity>near.opacity);}
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){
  const q=emptySignal(),s=emptySignal();s.bands[3]=.4;s.bands[23]=.32;s.bands[49]=.35;
  const low=whiteReliefBars(w,h,s),quiet=whiteReliefBars(w,h,q);
  assert.equal(low.filter((v,i)=>v.height>quiet[i].height).length,3);
  for(const j of [3,23,49]){const v=low.find(v=>v.lo<=j&&v.hi>j);assert(v.height>h*.035);}
  const stronger={...s,bands:Float32Array.from(s.bands,x=>x*1.5),onset:.8,beat:.6};
  const high=whiteReliefBars(w,h,stronger);assert(low.every((v,i)=>v.value===0?high[i].height===v.height:high[i].height>v.height));
  assert.deepEqual(whiteReliefBars(w,h,{...q,beat:1,onset:1}),quiet);
  const cv=new Canvas(w,h),g=cv.getContext('2d'),preset={scene:'whiteRelief'},m={title:'SONG NAME',artist:'ARTIST NAME'};
  render(g,preset,m,q,0,w,h);const pix=readRaster(g,0,0,w,h).data;
  const sample=(x,y)=>pix[(Math.floor(y*h)*w+Math.floor(x*w))*4];
  const corners=[sample(.06,.06),sample(.24,.12),sample(.91,.06),sample(.06,.90),sample(.94,.90)];
  assert(Math.max(...corners)-Math.min(...corners)<=2,'white relief unwanted spotlight');
  assert(corners.every(v=>v>=220&&v<=224));
  const first=cv.toBufferSync('png');render(g,preset,m,s,0,w,h);const second=cv.toBufferSync('png');assert(!first.equals(second));
  render(g,preset,m,s,0,w,h);assert(second.equals(cv.toBufferSync('png')));
 }
 console.log('White relief: even matte background, responsive 64-band relief, directional shadows and real clock PASS');
}

{
 const {amberTunnelLayout,amberTunnelBars,amberTunnelPulse,amberTunnelQuad}=await import('../web/engine.js');
 for(const [w,h] of [[1920,1080],[1080,1920],[1080,1080],[1080,1350]]){
  const q=emptySignal(),l=amberTunnelLayout(w,h);assert(amberTunnelBars(w,h,q).every(b=>b.drive===0));assert.equal(amberTunnelPulse(q).scale,1);
  for(let i=0;i<64;i++){const s=emptySignal();s.bands[i]=1;const b=amberTunnelBars(w,h,s).filter(b=>b.drive>0);assert.equal(b.length,4);assert(b.every(a=>a.lo<=i&&a.hi>i&&amberTunnelQuad(a).flat().every(Number.isFinite)));}
  const s=emptySignal();Object.assign(s,{bass:1,sub:1,onset:1,beat:1,energy:1});s.bands.fill(.8);assert(amberTunnelPulse(s).scale>1);assert.equal(amberTunnelBars(w,h,s).length,64);
  for(const b of [l.artist,l.track])assert(b.x-b.w/2>=0&&b.x+b.w/2<=w&&b.y-b.h/2>=0&&b.y+b.h/2<=h);
 }
 for(const [w,h] of [[1920,1080],[1080,1920],[1080,1080],[1080,1350]]){const flat=emptySignal();flat.bands.fill(.67);assert(amberTunnelBars(w,h,flat).filter(b=>b.plane==='side').every(b=>b.height<h*.17));const active=emptySignal();active.bands.fill(1);active.bass=1;const left=amberTunnelBars(w,h,active).filter(b=>b.plane==='side'&&b.sign===-1);assert(left.every((b,i)=>!i||b.x>left[i-1].x));assert(Math.abs(left[0].x/w-.007)<1e-9&&Math.abs(left.at(-1).x/w-.351)<1e-9);assert(amberTunnelPulse(active).scale<=1.36+1e-9);}
 console.log('Amber tunnel: 64 inputs, four perspective planes, silence, pulse and deterministic geometry PASS');
}

{
 const {silverOrbitLayout,silverOrbitBars,silverOrbitClock,silverOrbitReflectionBars}=await import('../web/engine.js');
 for(const [w,h] of [[1920,1080],[1080,1920],[1080,1080],[1080,1350]]){
  const l=silverOrbitLayout(w,h),q=emptySignal(),a=silverOrbitBars(w,h,q);
  assert.equal(a.length,64);assert.equal(a.filter(b=>b.near).length,32);assert(a.every(b=>b.power===0&&b.height>0));
  assert(a.every(b=>b.height<=b.width*1.08));
  const uniform=emptySignal();uniform.bands.fill(.5);const flat=silverOrbitBars(w,h,uniform);assert(flat.every(b=>b.power<.03));
  const peaked=emptySignal();peaked.bands[30]=1;const active=silverOrbitBars(w,h,peaked);assert(active.find(b=>b.near&&b.lo===30).height>l.u*.5);
  for(let i=0;i<64;i++){const s=emptySignal();s.bands[i]=1;const b=silverOrbitBars(w,h,s);const hot=b.filter(v=>v.power>0);assert.equal(hot.length,2);assert(hot.every(v=>v.lo<=i&&v.hi>i));assert(hot.some(v=>v.near));assert(b.every(v=>v.y-v.height>=h*.23-1e-8));}
  assert(a.every(b=>Math.abs(((b.x-l.cx)/(l.rx*.846))**2+((b.y-l.barCy)/l.barRy)**2-1)<1e-9));const front=a.filter(b=>b.near);assert(front.every((b,i)=>!i||b.x>front[i-1].x));const refl=silverOrbitReflectionBars(l,a);assert.equal(refl.length,32);assert(refl.every((b,i)=>b.x===front[i].x&&b.height<=h*.13));
 }
 assert.equal(silverOrbitClock(60,216).text,'00:01:00 - 00:03:36');assert.equal(silverOrbitClock(300,216).fraction,1);
 console.log('Silver orbit: 64 input bands, quiet dots, local peaks, ellipse, depth and actual clock PASS');
}

{
 const {chromeDjLayout,chromeDjPose,chromeDjSpectrum,chromeDjArmPoints,chromeDjReach,chromeDjParticlePoint,chromeDjSprayPoint,chromeDjHandAnchor,chromeDjHandSpark,CHROME_DJ_ART}=await import('../web/engine.js');
 const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
 function stageHash(x,y,seed){let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1442695041);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
 function originalChromePoint(r,j,t,l){
 const n=r.i*79+j,rand=stageHash(n,7,1321),depth=(j+.2+stageHash(n,8,1322)*.6)/64,x=clamp(r.x+(rand-.5)*.017),z=clamp(depth);
 const ridge=.5+.5*Math.sin(x*TAU*2.2+z*9-t*.82),crest=Math.pow(ridge,3),wave=.034+.175*crest+.23*r.v*(.3+.7*crest);
 const y=l.floor-l.h*(.018+.235*z+wave*(.45+.55*z))+(stageHash(n,9,1323)-.5)*l.h*.016;
 return {x:x*l.w,y,z,crest,size:l.u*(.0010+.0025*rand)*(1.18-.48*z),color:crest>.65?(j%3===0?3:2):j%3===0?1:0};
}
function originalChromeSpray(i,layer,t,l,band){
 const q=stageHash(i,layer,1330),r=stageHash(i,layer,1331),phase=(q+t*(.083+layer*.012))%1,side=layer===1?1:-1;
 const fade=Math.sin(Math.PI*phase)**.65,spread=(r-.5)*l.w*(.014+.059*phase);
 const x=l.cx+side*l.w*(.08+.39*phase)+spread;
 const y=l.h*(.37-.51*phase+.09*Math.sin(phase*Math.PI*1.25))+(stageHash(i,layer,1332)-.5)*l.h*(.018+.10*phase);
 return {x,y,size:l.u*(.00065+.0019*r)*(1+.45*band)*fade,fade};
}
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]])for(const time of [0,1/60,8,21600]){
  const layout=chromeDjLayout(w,h);
  for(let i=0;i<64;i+=3)for(let j=0;j<64;j+=3){const r={i,x:(i+.5)/64,v:(i%11)/10};assert.deepEqual(chromeDjParticlePoint(r,j,time,layout),originalChromePoint(r,j,time,layout));}
  for(let k=0;k<3;k++)for(let i=0;i<780;i+=7)assert.deepEqual(chromeDjSprayPoint(i,k,time,layout,.4),originalChromeSpray(i,k,time,layout,.4));
 }
 for(const [w,h] of [[1920,1080],[1080,1920],[1080,1080],[1080,1350]]){const l=chromeDjLayout(w,h);assert.equal(l.cx,w/2);assert(l.scale>0);assert(l.floor<h);}
 const q=emptySignal(),p=chromeDjPose(1.25,q),a=emptySignal();a.bass=1;a.onset=1;a.beat=1;assert(chromeDjPose(1.25,a).light>p.light);assert.deepEqual(chromeDjPose(1.25,q),p);assert.notDeepEqual(chromeDjPose(3,q),p);
 const raised=chromeDjPose(.228,q),left=chromeDjArmPoints(-147,220,raised.left);assert(left.wrist.x< -300&&left.wrist.y<80);const both=chromeDjPose(3.496,q);assert(chromeDjArmPoints(-147,220,both.left).wrist.x< -350&&chromeDjArmPoints(147,220,both.right).wrist.x>350);
 const rest=chromeDjPose(2,q);for(const side of [-1,1]){const arm=side<0?rest.left:rest.right,pts=chromeDjArmPoints(side*147,220,arm);assert(pts.wrist.y>480&&pts.wrist.y<500);assert(Math.abs(Math.hypot(pts.elbow.x-side*147,pts.elbow.y-220)-155)<1e-8);assert(Math.abs(Math.hypot(pts.wrist.x-pts.elbow.x,pts.wrist.y-pts.elbow.y)-135)<1e-8);}
 const l=chromeDjLayout(1080,608);for(let i=0;i<64;i++){const b={i,x:(i+.5)/64,v:0};const quiet=chromeDjParticlePoint(b,20,1,l),loud=chromeDjParticlePoint({...b,v:1},20,1,l);assert(loud.y<quiet.y);assert(quiet.x>=0&&quiet.x<=l.w);}
 assert.deepEqual(chromeDjSprayPoint(10,2,2,l,.5),chromeDjSprayPoint(10,2,2,l,.5));
 for(const [x,y,w,h] of Object.values(CHROME_DJ_ART))assert(x>=0&&y>=0&&x+w<=959&&y+h<=540);
 for(const side of [-1,1]){const anchor=chromeDjHandAnchor(l,p,side);assert(Number.isFinite(anchor.x)&&Number.isFinite(anchor.y));const spark=chromeDjHandSpark(l,p,side,8,1,q);assert(spark.alpha>=0&&spark.alpha<=1);assert.deepEqual(spark,chromeDjHandSpark(l,p,side,8,1,q));assert(chromeDjHandSpark(l,p,side,8,1,a).alpha>spark.alpha);}
 for(let i=0;i<64;i++){const a=emptySignal();a.bands[i]=1;const r=chromeDjSpectrum(a,2);assert.equal(r.length,64);assert.equal(r.filter(x=>x.v>0).length,1);assert.equal(r[i].v,1);assert(r[i].height>r[(i+1)%64].height);}
 // Two full gesture cycles, including both directions through each elbow bend.
 for(const side of [-1,1]){
  let last;
  for(let frame=0;frame<=456;frame++){
   const time=frame/30,arm=side<0?'left':'right',pose=chromeDjPose(time,q);
   assert.deepEqual(pose[arm],chromeDjPose(frame*2/60,a)[arm]);
   assert.equal(pose.nod,chromeDjPose(time,a).nod);
   const {wrist}=chromeDjArmPoints(147*side,220,pose[arm]);
   if(last)assert(Math.hypot(wrist.x-last.x,wrist.y-last.y)<30,'DJ wrist discontinuity at '+time);
   last=wrist;
  }
 }
 console.log('Night DJ: 64 bands, deterministic pose, audio lighting and safe cover PASS');
}

{
 const {turbineCamera,turbineProject,turbineLights,turbineSpectrum}=await import('../web/engine.js');
 const quiet=emptySignal();assert(turbineLights(quiet).every(v=>v.level===0));
 const held=emptySignal();held.bands.fill(.85);held.energy=.9;assert(turbineLights(held).every(v=>v.level===0),'Sustained music must not keep lamps on');held.beat=1;held.onset=1;assert(turbineLights(held).every(v=>v.level>.5));held.beat=0;held.onset=0;assert(turbineLights(held).every(v=>v.level===0),'All lamps must return to off');
 const {turbineAtlasRect}=await import('../web/engine.js');for(let i=0;i<6;i++){const [x,y,w,h]=turbineAtlasRect(i);assert(x>=0&&y>=0&&x+w<=384&&y+h<=384);}assert.equal(turbineAtlasRect(6),null);
 for(let i=0;i<64;i++){const s=emptySignal();s.bands[i]=1;const a=turbineLights(s),b=turbineSpectrum(s);assert.equal(a.filter(v=>v.level>0).length,1);assert(a.find(v=>v.level>0).lo<=i&&a.find(v=>v.level>0).hi>i);assert(b[i].height>b[(i+1)%64].height);}
 for(const [w,h] of [[1920,1080],[1080,1920],[1080,1080],[1080,1350]]){const a=turbineCamera(w,h,0),b=turbineCamera(w,h,5);assert.notDeepEqual(turbineProject(a,-3.65,2.02,10),turbineProject(b,-3.65,2.02,10));assert.equal(turbineProject(a,0,0,a.z),null);assert.deepEqual(turbineCamera(w,h,5),b);}
 console.log('Turbine corridor: shared perspective, all 64 bands, darkness and deterministic camera PASS');
}

{
 const {turbineCamera,turbineProject,turbineLights,turbineSpectrum}=await import('../web/engine.js');
 const c=new Canvas(480,270),ctx=c.getContext('2d'),p={scene:'turbineCorridor'},s=emptySignal();
 s.bands.fill(.8);s.onset=.8;s.beat=.9;s.duration=255;
 // First ring crosses the near plane at multiple times: check actual rendering, not just helpers.
 for(const t of [4.9,5.3,5.7,6.1,6.5,7,8,9.8,11.6,13.9,14.5,15.2]){
  render(ctx,p,{track:'Әуен',artist:'Music'},s,t,480,270,{});
  assert(c.toBufferSync('png').length>1000);
 }
 const uniform=turbineSpectrum(s);assert(uniform[0].height>uniform[63].height*3);
 console.log('Turbine near-plane regression and spectral taper PASS');
}

{
 const {nightDriveLayout,nightDriveProject,nightDriveTraffic,nightDriveAudio,nightDriveWave,nightDriveBoltPoints}=await import('../web/engine.js');
 const q=emptySignal(),a=emptySignal();Object.assign(a,{bass:1,sub:1,beat:1,onset:1,high:1,energy:1});assert.equal(nightDriveAudio(q).arc,0);assert(nightDriveAudio(a).arc>.8);
 assert(nightDriveWave(q,0).every(p=>p.y===0));for(let i=0;i<64;i++){const s=emptySignal();s.bands[i]=1;assert(nightDriveWave(s,2).some(p=>p.y!==0));}
 for(const [w,h] of [[1920,1080],[1080,1920],[1080,1080],[1080,1350]]){const l=nightDriveLayout(w,h,3,a);assert(l.carX>=0&&l.carX+l.cw<=w&&l.carY>=0&&l.floor<h);assert.equal(nightDriveProject(l,0,0),null);assert(nightDriveProject(l,2,5)[0]>nightDriveProject(l,2,25)[0]);assert.deepEqual(l,nightDriveLayout(w,h,3,a));}
 for(let i=0;i<180;i++){const t=i/60;for(const side of [-1,1]){const p=nightDriveTraffic(t,4,side);assert(p.z>=.65&&p.fade>=0&&p.fade<=1);assert.deepEqual(nightDriveBoltPoints(t,side,0,.8),nightDriveBoltPoints(t,side,0,.8));}}
 const {nightDriveTailSegments,nightDriveSuspension,nightDriveAtlasRect}=await import('../web/engine.js');
 assert(nightDriveTailSegments(q).every(p=>p.fill===0));
 const {nightDriveTailLevelsAt,nightDrivePaintTailLights}=await import('../web/engine.js');
 for(let j=0;j<=100;j++){
  const sig=emptySignal();sig.bands.fill(j/100);sig.bass=j/100;const seg=nightDriveTailSegments(sig);assert.equal(seg.length,72);
  for(const side of [-1,1])for(let row=0;row<3;row++){
   const a=seg.filter(p=>p.side===side&&p.row===row);assert.equal(a.length,12);
   assert(a.every((p,i)=>!i||(side<0?p.x<a[i-1].x:p.x>a[i-1].x)&&p.fill<=a[i-1].fill));assert(a.every(p=>p.fill>=0&&p.fill<=1));
  }
 }
 // Every individual FFT band activates only its own row on both sides.
 for(let i=0;i<64;i++){
  const s=emptySignal();s.bands[i]=1;const row=i<24?2:i<45?1:0,seg=nightDriveTailSegments(s);
  for(const side of [-1,1])assert(seg.some(p=>p.side===side&&p.row===row&&p.fill>0));
  assert(seg.every(p=>p.row===row||p.fill===0));
 }
 const isolated=emptySignal();isolated.bands[0]=1;const unequal=nightDriveTailSegments(isolated);
 assert(unequal.filter(p=>p.side===-1&&p.row===2).reduce((a,b)=>a+b.fill,0)>unequal.filter(p=>p.side===1&&p.row===2).reduce((a,b)=>a+b.fill,0));
 const accent=emptySignal();accent.beat=1;accent.onset=1;assert(nightDriveTailSegments(accent).every(p=>p.fill===0));
 const history={n:80,stride:71,frames:new Float32Array(80*71)};
 for(let i=20;i<40;i++)history.frames.fill(.9,i*71,i*71+64);
 const peak=nightDriveTailLevelsAt(history,39/60),decay=nightDriveTailLevelsAt(history,43/60);
 assert(decay[0]/peak[0]<decay[1]/peak[1]&&decay[1]/peak[1]<decay[2]/peak[2]);
 assert(nightDriveTailLevelsAt(history,79/60).every(v=>v===0));
 const previous={n:40,stride:71,frames:history.frames.subarray(0,40*71)},next={n:40,stride:71,frames:history.frames.subarray(40*71)};
 for(let i=0;i<40;i++)assert.deepEqual(nightDriveTailLevelsAt(next,i/60,previous),nightDriveTailLevelsAt(history,(i+40)/60));
 // Raster proof: one active row must not illuminate the other two rows.
 const lightCanvas=new Canvas(440,300),lightCtx=lightCanvas.getContext('2d');
 for(let row=0;row<3;row++){
  const s=emptySignal();s.bands.fill(1,row===0?45:row===1?24:0,row===0?64:row===1?45:24);
  lightCtx.clearRect(0,0,440,300);nightDrivePaintTailLights(lightCtx,nightDriveTailSegments(s));
  const lightSnapshot=captureRaster(lightCtx);
  for(const x of [146,289])for(let q=0;q<3;q++){
   const pixel=lightSnapshot(x,Math.floor(125+q*11.6),1,1).data;
   assert(q===row?pixel[0]>120:pixel[0]<100,'Unexpected lamp pixel '+row+'/'+q);
  }
 }
 for(const key of ['car','road','sky','city','lamp','shoulder']){const [x,y,w,h]=nightDriveAtlasRect(key);assert(x>=0&&y>=0&&x+w<=512&&y+h<=256);}
 assert.notDeepEqual(nightDriveSuspension(0),nightDriveSuspension(.3));for(let j=1;j<12;j++){const t=j*1.37,a=nightDriveSuspension(t-1e-7),b=nightDriveSuspension(t+1e-7);assert(Math.abs(a.heave-b.heave)<.00002&&Math.abs(a.roll-b.roll)<.00002);}
 console.log('Night drive: shared road perspective, six independent tail-light rows, suspension, all frequency bands, stable geometry, deterministic electricity PASS');
}

{
 const {nightDriveWave,nightDriveBoltPoints,nightDriveAudio,nightDriveLayout}=await import('../web/engine.js');
 const full=emptySignal();full.bands.fill(.8);full.wave.fill(.5);full.bass=.8;full.onset=.9;full.beat=.9;
 const pts=nightDriveWave(full,1),max=arr=>Math.max(...arr.map(p=>Math.abs(p.y)));assert(max(pts.slice(0,20))>max(pts.slice(-20)));assert(max(pts.slice(-20))>.15);
 for(const side of [-1,1])for(const kind of [0,1]){const a=nightDriveBoltPoints(3/29-1e-7,side,kind,.8),b=nightDriveBoltPoints(3/29+1e-7,side,kind,.8);assert(a.every((p,i)=>Math.hypot(p[0]-b[i][0],p[1]-b[i][1])<.001));}
 const canvas=new Canvas(640,360),ctx=canvas.getContext('2d'),preset={scene:'nightDrive'};
 render(ctx,preset,{artist:'СӘУЛЕ',track:'NIGHT DRIVE',extra:'SONOMOTION'},full,2,640,360,{});
 const d=readRaster(ctx,0,0,640,360).data;let orange=0;for(let y=35;y<115;y++)for(let x=160;x<480;x++){const i=(y*640+x)*4;if(d[i]>130&&d[i]>d[i+1]*1.25&&d[i]>d[i+2]*1.7)orange++;}assert(orange>350,'filled warm title and wave');
 console.log('Night drive: filled title, low-frequency wave profile and continuous bolt morph PASS');
}

{
 const {moonDriftCamera,moonDriftProjection,moonDriftLayout,moonDriftSpectrum,MOON_DRIFT_CAMERA_CYCLE}=await import('../web/engine.js');
 const q=emptySignal();assert(moonDriftSpectrum(q).every(p=>p.y===0));
 for(let i=0;i<64;i++){const a=emptySignal();a.bands[i]=1;assert(moonDriftSpectrum(a).some(p=>p.y>0),'lost frequency '+i);}
 assert.equal(moonDriftCamera(0).mode,'side');assert.equal(moonDriftCamera(4).mode,'wide');assert.equal(moonDriftCamera(8).mode,'front');assert.equal(moonDriftCamera(11).mode,'top');
 for(const [w,h] of [[1920,1080],[1080,1920],[1080,1080],[1080,1350]])for(let i=0;i<MOON_DRIFT_CAMERA_CYCLE*30;i+=3){const t=i/30,l=moonDriftLayout(w,h,t);for(const x of [-1,1])for(const y of [0,1.53])for(const z of [-2.43,2.43])assert(l.project([x,y,z]).every(Number.isFinite));assert(l.left>=0&&l.right<=w&&l.bottom<h);assert.deepEqual(l.project([0,0,0]),moonDriftLayout(w,h,t).project([0,0,0]));}
 const canvas=new Canvas(640,360),ctx=canvas.getContext('2d'),preset={scene:'moonDrift'},m={artist:'Әнші',track:'Название песни'},imgs=[];
 for(const t of [4,8,11,14]){render(ctx,preset,m,q,t,640,360);const b=canvas.toBufferSync('png');assert(b.length>1000);render(ctx,preset,m,q,t,640,360);assert(b.equals(canvas.toBufferSync('png')));imgs.push(b);}
 assert(imgs.every((a,i)=>imgs.slice(i+1).every(b=>!a.equals(b))),'camera views identical');
 console.log('Moonlight drift: all 64 bands, camera views, deterministic mesh projection and four layouts PASS');
}

{
 const {filmRoadPoint,filmDriftShot}=await import('../web/engine.js');
 for(const bend of [-.037,0,.037])for(let d=-30;d<=30;d+=.25){
  const a=filmRoadPoint(d,0,bend),b=filmRoadPoint(d,3.5,bend);
  const f=filmRoadPoint(d+.001,0,bend),r=filmRoadPoint(d-.001,0,bend);
  assert(Math.abs(Math.hypot(b[0]-a[0],b[1]-a[1])-3.5)<1e-8);
  assert(Math.abs((b[0]-a[0])*(f[0]-r[0])+(b[1]-a[1])*(f[1]-r[1]))<1e-8);
 }
 const {filmCamera,coupeCamera}=await import('../web/engine.js');
 // Probe paint at the projected edge, using a blank vehicle atlas. A second
 // camera transform during asphalt sampling moves the stripe off this point.
 for(const t of [5.7,9.5,15]){
  const w=640,h=360,g=new Canvas(w,h).getContext('2d');
  assert.equal(filmDriftShot(t),'top');
  const atlas=new Canvas(1536,1312);
  render(g,{scene:'moonDrift'},{},emptySignal(),t,w,h,{'moon-drift-art.webp':atlas});
  const cam=coupeCamera(w,h,'top',t);
  for(const d of [-1,1]){
   const [x,y]=cam.project(d,-2.4);
   const [r,green,b]=g.getImageData(Math.floor(x),Math.floor(y),1,1).data;
   assert(r>green&&green>b&&r>b+36,'Projected amber edge missing at '+t+'s, station '+d);
  }
 }
 for(const mode of ['side','wide','front','top','rear']){
  for(const [w,h] of [[1280,720],[720,1280],[960,960],[864,1080]]){
   for(let i=0;i<=522;i++){
    const camera=filmCamera(w,h,mode,i/30),origin=camera.project(0,0);
    if(mode!=='rear'){
     const car=coupeCamera(w,h,mode,i/30);
     for(const axle of [-1.258,1.594])for(const l of [-.83,.83]){
      const [x,y]=car.vehicle(axle,l),roof=car.vehicle(axle,l,1.45);
      assert(x>0&&x<w&&y>0&&y<h);
      assert(car.depth(axle,l,1.45)>.55);
      if(mode==='top'){
       assert.deepEqual([x,y],roof);
       assert(car.depth(axle,l,1.45)<car.depth(axle,l));
      }else{
       assert(Math.abs((y-roof[1])*car.depth(axle,l)-1.45*car.f)<1e-7);
      }
     }
    }
    assert.deepEqual(origin,camera.vehicle(0,0));
    assert.equal(origin[0],camera.x);
    assert(Math.abs(origin[1]-(mode==='top'?h*.48:camera.floor))<1e-8);
    const next=filmCamera(w,h,mode,(i+1)/30);
    assert(Math.abs(next.travel-camera.travel-camera.speed/30)<1e-9);
    for(const side of [-1,1]){
     const lamp=camera.vehicle(2.24,side*.69,.49);
     assert(lamp&&lamp.every(Number.isFinite));
     if(mode==='top'){
      const [x,y]=camera.vehicle(2.24,side*.69);
      assert(Math.abs(Math.hypot(x-origin[0],y-origin[1])-camera.px*Math.hypot(2.24,.69))<1e-7);
     }
    }
   }
  }
 }
 const cuts=[];
 for(let i=0;i<522;i++){
  const shot=filmDriftShot(i/30);
  assert.equal(shot,filmDriftShot(2*i/60));
  assert.equal(shot,filmDriftShot(i/30+17.4));
  if(cuts.at(-1)?.[1]!==shot)cuts.push([i,shot]);
 }
 assert.deepEqual(cuts,[[0,'side'],[28,'wide'],[134,'front'],[156,'top'],[193,'side'],[257,'top'],[297,'front'],[340,'wide'],[398,'front'],[443,'top'],[464,'side']]);
 console.log('Car shots at 30/60 FPS, loop seam and normal road offsets PASS');
}
{
 const {cityVehicleCamera,chaseCamera,nightDriveLayout,midnightLyricsCamera}=await import('../web/engine.js');
 for(const [w,h] of [[1280,720],[720,1280],[960,960],[864,1080]]){
  const cuts=[];
  for(let i=0;i<467;i++){
   const t=i/30,l=nightDriveLayout(w,h,t),chase=chaseCamera(w,h,t,l);
   const [x,y]=chase.vehicle(-1.49);
   assert(Math.abs(x-l.cx)<1&&Math.abs(y-l.floor)<1);
   for(const sign of [-1,1]){
    const [a,b]=chase.vehicle(-2.16,sign*.54,.624);
    assert(a>0&&a<w&&b>0&&b<y);
    assert(Math.sign(a-x)===-sign);
   }
   if(i>=459)continue;
   const shot=midnightLyricsCamera(t);
   if(cuts.at(-1)!==shot.mode)cuts.push(shot.mode);
   const {road}=cityVehicleCamera(w,h,t,shot),other=cityVehicleCamera(w,h,2*i/60).road;
   for(const axle of [-1.392,1.6656])for(const side of [-.83,.83]){
    const pt=road.vehicle(axle,side);
    assert(pt.every(Number.isFinite)&&road.depth(axle,side,1.46)>.55);
    assert.deepEqual(pt,other.vehicle(axle,side));
    if(shot.mode==='detail')assert(road.depth(axle,side,1.4)<road.depth(axle,side));
    else assert(road.vehicle(axle,side,1.4)[1]<pt[1]);
   }
  }
  assert.deepEqual(cuts,['detail','side','rear','detail','window','interior','front','detail']);
 }
 console.log('City and chase camera projection, tail lights and cut order PASS');
}


{
 const {moonDriftCamera,moonDriftLayout,moonDriftLightPool,moonDriftSpectrum,MOON_DRIFT_CAMERA_CYCLE}=await import('../web/engine.js');
 const ends=[2433,7467,9700,12433,16067,18900,21833,25267,28267,30467,33900],oldEnds=[933,4467,5200,6433,8567,9900,11333,13267,14767,15467,17400],modes=['side','wide','front','top','side','top','front','wide','front','top','side'];
 assert.equal(MOON_DRIFT_CAMERA_CYCLE,33.9);
 for(let i=0;i<ends.length;i++){
  const start=i?ends[i-1]:0,end=ends[i],oldStart=i?oldEnds[i-1]:0;
  assert.equal(end-start-(oldEnds[i]-oldStart),1500);
  for(const t of [start/1000,(start+end)/2000,(end-.001)/1000])assert.equal(moonDriftCamera(t).mode,modes[i]);
  assert.equal(moonDriftCamera(end/1000).mode,modes[(i+1)%modes.length]);
 }
 const a=moonDriftCamera(MOON_DRIFT_CAMERA_CYCLE-1e-6),b=moonDriftCamera(MOON_DRIFT_CAMERA_CYCLE+1e-6);
 assert.equal(a.mode,b.mode);assert(Math.abs(a.phase-b.phase)<3e-6&&Math.abs(a.yaw-b.yaw)<1e-6&&Math.abs(a.pitch-b.pitch)<1e-6);
 for(let i=0;i<1017;i++){const t=i/30;assert.deepEqual(moonDriftCamera(t),moonDriftCamera((i*2)/60));}
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]])for(const t of [1,4,8,11,14]){const l=moonDriftLayout(w,h,t),p=moonDriftLightPool(l);assert(p.x>=0&&p.x<=w&&p.y>=0&&p.y<=h&&p.rx>0&&p.ry>0);if(l.cam.mode==='front')assert(p.y>l.bottom&&p.rx>=w*.4);assert(Math.abs(l.artist.x-l.artist.w/2-(l.track.x-l.track.w/2))<1e-8);}
 const even=emptySignal();even.bands.fill(.7);const peak=emptySignal();peak.bands[1]=1;assert(Math.max(...moonDriftSpectrum(peak).map(p=>p.y))>12*Math.max(...moonDriftSpectrum(even).map(p=>p.y)));
 const {moonDriftAtlasRect,moonDriftPose,moonDriftSpriteLayout,moonDriftFlash}=await import('../web/engine.js');
 for(const key of ['side','front','top','wide','wheel','tread','lights','moon','fog','road','pole','sign','lightning']){const [x,y,w,h]=moonDriftAtlasRect(key);assert(x>=0&&y>=0&&x+w<=512&&y+h<=336);}
 const quiet=emptySignal();assert.equal(moonDriftFlash(quiet),0);const hit={...quiet,bass:1,beat:1};assert(moonDriftFlash(hit)>.9);
 for(let i=0;i<600;i++){const t=i/60,a=moonDriftPose(t),b=moonDriftPose(t+1/60);assert(a.speed>0&&a.steer<0&&a.slip>0);assert(a.wheels.length===4);assert(a.wheels.every((w,j)=>b.wheels[j].angle>w.angle&&(!w.front?w.steer===0:w.steer<0)));assert(a.wheels[0].angle!==a.wheels[1].angle||i===0);}
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]])for(const t of [1,4,8,11,14]){const q=moonDriftSpriteLayout(moonDriftLayout(w,h,t),t);assert([q.cx,q.cy,q.w,q.h,q.angle].every(Number.isFinite));assert(q.w>0&&q.h>0);assert.equal(q.wheels.length,q.mode==='top'?4:2);if(q.mode==='front'){assert.notEqual(q.wheels[0].side,q.wheels[1].side);assert.notEqual(q.wheels[0].angle,q.wheels[1].angle);}}
 console.log('Moonlight drift: generated assets, separate wheels, countersteering, audio lightning and four views PASS');
}

{
 const {midnightArtRect,midnightArtPose,midnightArtLayout,midnightLyricsLayout}=await import('../web/engine.js');
 for(const key of ['side','rear','front','top','wheel','headlight','taillight','cabin','road','shop0','shop1','shop2','pole','lantern','signal','peopleA','peopleB','treeA','treeB','sky']){const [x,y,w,h]=midnightArtRect(key);assert(x>=0&&y>=0&&w>0&&h>0&&x+w<=448&&y+h<=576);}
 for(let i=0;i<459;i++){const t=i/30,p=midnightArtPose(t),q=midnightArtPose(t+1/60);assert(p.wheels.length===4&&q.travel>p.travel&&p.wheels.every((w,j)=>q.wheels[j].angle>w.angle));}
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]])for(const t of [1,5,7,9,10,12,14]){const q=midnightArtLayout(midnightLyricsLayout(w,h,t),t);assert([q.cx,q.cy,q.w,q.h,q.angle,q.floor].every(Number.isFinite)&&q.w>0&&q.h>0);if(!q.close)assert(q.wheels.length===2&&q.wheels.every(a=>a.r>0));}
 console.log('Midnight photographic layers: atlas bounds, road motion, wheel rotation and four aspect ratios PASS');
}
{
 const {midnightLyricsCamera,midnightLyricsWave,midnightLyricsLayout,midnightLyricsProject}=await import('../web/engine.js');
 const q=emptySignal();assert(midnightLyricsWave(q).every(p=>p.y===0));
 for(let i=0;i<64;i++){const a=emptySignal();a.bands[i]=1;assert(midnightLyricsWave(a).some(p=>p.y!==0),'lost band '+i);}
 for(const [t,mode] of [[0,'detail'],[1,'side'],[5,'rear'],[7,'detail'],[9,'window'],[10,'interior'],[12,'front'],[14,'detail']])assert.equal(midnightLyricsCamera(t).mode,mode);
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]])for(let i=0;i<459;i+=3){const l=midnightLyricsLayout(w,h,i/30);assert(l.lyric.x-l.lyric.w/2>=0&&l.lyric.x+l.lyric.w/2<=w);for(const x of [-1,1])for(const y of [0,1.6])for(const z of [-2.6,2.6])assert(midnightLyricsProject(l.c,[x,y,z]).every(Number.isFinite));}
 const canvas=new Canvas(640,360),ctx=canvas.getContext('2d'),p={scene:'midnightLyrics'},m={artist:'Әнші',track:'Название песни',title:'TEST',lyrics:'[00:00.00] Бірінші жол\n[00:05.00] Second line\n[00:10.00] Третья строка'};
 const a=emptySignal();a.bands[7]=1;a.wave[7]=.8;const images=[];
 for(const t of [1,5,7,9,10,12]){render(ctx,p,m,a,t,640,360);const b=canvas.toBufferSync('png');assert(b.length>1000);render(ctx,p,m,a,t,640,360);assert(b.equals(canvas.toBufferSync('png')));images.push(b);}
 assert(images.every((a,i)=>images.slice(i+1).every(b=>!a.equals(b))));console.log('Midnight lyrics: 64 bands, eight shots, four layouts and deterministic LRC rendering PASS');
}

{
 const {midnightLyricsCamera,midnightLyricsCue,midnightLyricsWave,midnightLyricsProject}=await import('../web/engine.js');
 const lrc='[00:00.00] First line\n[00:01.00]\n[00:02.00] Әуен\n[00:04.00] Новая строка';
 assert.equal(midnightLyricsCue(lrc,1.5,'fallback').text,'');assert.equal(midnightLyricsCue(lrc,2.3).text,'Әуен');assert.equal(midnightLyricsCue(lrc,4.3).text,'Новая строка');
 assert(midnightLyricsCue(lrc,2.02).opacity<midnightLyricsCue(lrc,2.4).opacity);assert(midnightLyricsCue(lrc,3.99).opacity<midnightLyricsCue(lrc,3).opacity);
 const q=emptySignal();assert(midnightLyricsWave(q,3).every(p=>p.y===0));const a=emptySignal();a.bass=1;a.beat=1;a.onset=1;assert(midnightLyricsWave(a,3).some(p=>p.y<0));
 const p={scene:'midnightLyrics'},m={title:'Music',artist:'AUTHOR',track:'Song',lyrics:lrc},canvas=new Canvas(640,360),ctx=canvas.getContext('2d');
 for(const t of [1,4.5,7,9,10,11.5,14.5]){render(ctx,p,m,a,t,640,360);const image=canvas.toBufferSync('png');assert(image.length>1000);render(ctx,p,m,a,t,640,360);assert(image.equals(canvas.toBufferSync('png')));}
 console.log('Midnight lyrics: blank LRC cue, smooth transitions, layered beat wave, cabin and camera determinism PASS');
}

{
 const {moonlitResonanceLayout,moonlitResonanceBars,moonlitResonanceRows,moonlitResonanceRipple,moonlitResonanceHeight}=await import('../web/engine.js');
 const q=emptySignal(),a=emptySignal();a.bands.fill(.75);a.bass=.8;a.energy=.7;a.onset=.6;
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){
  const l=moonlitResonanceLayout(w,h);assert(l.cx-l.rx>0&&l.cx+l.rx<w&&l.cy+l.ry<h&&l.moonY<l.hy);
  assert(moonlitResonanceBars(w,h,q,2).every(b=>b.height===0));
  for(let i=0;i<64;i++){const s=emptySignal();s.bands[i]=1;const b=moonlitResonanceBars(w,h,s,2);assert.equal(b.length,128);assert(b.filter(p=>p.band===i).every(p=>p.height>0));}
  for(let i=0;i<462;i+=3){const t=i/30,rows=moonlitResonanceRows(l,t);assert(rows.every(r=>r.span>0&&r.source>=0&&r.source<510&&r.offset>=0&&r.offset<r.span));const p=moonlitResonanceRipple(l,a,t,2);assert(p.points.every(v=>v.every(Number.isFinite)));assert.deepEqual(p,moonlitResonanceRipple(l,a,t,2));}
 }
 assert(Math.abs(moonlitResonanceHeight(.2,2,4)-moonlitResonanceHeight(.2,2,4+1e-7))<.00001);
 const canvas=new Canvas(640,360),ctx=canvas.getContext('2d'),p={scene:'moonlitResonance'},m={title:'Әуен / MUSIC / МУЗЫКА'};
 render(ctx,p,m,q,4,640,360);const quiet=canvas.toBufferSync('png');render(ctx,p,m,a,4,640,360);const loud=canvas.toBufferSync('png');assert(!quiet.equals(loud));render(ctx,p,m,a,4,640,360);assert(loud.equals(canvas.toBufferSync('png')));render(ctx,p,m,q,5,640,360);assert(!quiet.equals(canvas.toBufferSync('png')));
 console.log('Moonlit resonance: all 64 bands, two arcs, silence, continuous water and 4 layouts PASS');
}

{
 const {moonlitResonanceLayout,moonlitResonanceBandAt,moonlitResonanceBars,moonlitResonanceRows,moonlitResonanceReflection,moonlitResonanceRipple}=await import('../web/engine.js');
 for(const center of [17,44])assert.equal(new Set(Array.from({length:64},(_,i)=>moonlitResonanceBandAt(i,center))).size,64);
 const l=moonlitResonanceLayout(1080,606),s=emptySignal();s.bands[0]=1;s.bass=1;s.sub=1;s.beat=1;
 const bars=moonlitResonanceBars(l.w,l.h,s,8),front=bars.filter(x=>x.arc===1),back=bars.filter(x=>x.arc===0);
 assert(front.reduce((a,b)=>a.height>b.height?a:b).x<l.cx);assert(back.reduce((a,b)=>a.height>b.height?a:b).x<l.cx);
 assert(front.reduce((a,b)=>a.height>b.height?a:b).height>back.reduce((a,b)=>a.height>b.height?a:b).height);
 for(const t of [0,1,4,8,15.3]){
  const rows=moonlitResonanceRows(l,t);assert(rows.length===200);for(const a of rows){const r=moonlitResonanceReflection(l,a,t);assert(Object.values(r).every(Number.isFinite));assert(r.strength>=0&&r.strength<=1&&r.thickness>0);assert(Math.abs(r.x-l.cx)<l.u*.04);}
  const waves=[0,1,2].map(i=>moonlitResonanceRipple(l,s,t,i));assert(waves.every(v=>v.phase===waves[0].phase));assert(waves[2].points[0][0]>waves[1].points[0][0]&&waves[1].points[0][0]>waves[0].points[0][0]);
 }
 console.log('Moonlit resonance: folded frequency lobes, visible moon reflection and coherent ripple packets PASS');
}

{
 const {alpineResonanceLayout,alpineResonancePoint,alpineResonanceSpectrum}=await import('../web/engine.js');
 const quiet=emptySignal(),loud=emptySignal();loud.bands.fill(.8);loud.bass=.8;loud.energy=.7;loud.onset=.6;
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){
  const l=alpineResonanceLayout(w,h);
  for(let ring=0;ring<3;ring++){
   const a=alpineResonanceSpectrum(l,quiet,2,ring);assert.equal(a.length,[356,256,180][ring]);assert(a.every(p=>p.height===p.base));
   for(let k=0;k<64;k++){const s=emptySignal();s.bands[k]=1;assert(alpineResonanceSpectrum(l,s,2,ring).some(p=>p.height>p.base));}
   for(const t of [0,3,8,13.6,15.5]){const p=alpineResonancePoint(l,loud,t,ring,0),q=alpineResonancePoint(l,loud,t,ring,Math.PI*2);assert(Math.hypot(p.x-q.x,p.y-q.y)<1e-7);const r=alpineResonanceSpectrum(l,loud,t,ring);assert(r.every(p=>Number.isFinite(p.height)&&p.x>0&&p.x<w&&p.y>0&&p.y<h));assert.deepEqual(r,alpineResonanceSpectrum(l,loud,t,ring));}
  }
 }
 const canvas=new Canvas(640,360),ctx=canvas.getContext('2d'),p={scene:'alpineResonance'},m={title:'Әуен / MUSIC',subtitle:'Музыка'};
 render(ctx,p,m,quiet,4,640,360);const q=canvas.toBufferSync('png');render(ctx,p,m,loud,4,640,360);const a=canvas.toBufferSync('png');assert(!q.equals(a));render(ctx,p,m,loud,4,640,360);assert(a.equals(canvas.toBufferSync('png')));
 console.log('Alpine resonance: closed contours, all 64 bands, silence, three rings and four formats PASS');
}

{
 const {alpineResonanceLayout,alpineResonanceSpectrum,alpineResonanceBands}=await import('../web/engine.js');
 const l=alpineResonanceLayout(1072,600),q=emptySignal(),a=emptySignal();a.bands.fill(.85);a.bass=.9;a.beat=.9;a.onset=.8;a.energy=.9;
 assert(l.ringCenters[0]<l.ringCenters[1]&&l.ringCenters[1]<l.ringCenters[2]);
 assert.equal(alpineResonanceBands(a).groups.length,5);
 for(const t of [0,5.6,8,10.4,13.6,14.4]){
  for(let ring=0;ring<3;ring++){
   const rows=alpineResonanceSpectrum(l,a,t,ring),quiet=alpineResonanceSpectrum(l,q,t,ring);
   assert(rows.every(p=>Math.abs(Math.hypot(p.nx,p.ny)-1)<1e-6));assert(quiet.every(p=>p.height===p.base));
   assert(Math.max(...rows.map(p=>p.height))>Math.max(...quiet.map(p=>p.height))*2);
   assert(Math.max(...rows.map(p=>p.level))-Math.min(...rows.map(p=>p.level))>.15);assert(rows.every(p=>p.height>p.base));
  }
 }
 console.log('Alpine resonance: separate contour centers, local frequency accents and two-sided normal geometry PASS');
}

{
 const {alpineResonanceRockUV}=await import('../web/engine.js');
 for(const x of [.03,.14,.25,.76,.88,.97]){
  const a=alpineResonanceRockUV(x,.65,true),b=alpineResonanceRockUV(x,.70,true);
  assert(Math.abs(a[1]-b[1])>.20,'rock wall texture collapsed into vertical stripes');
 }
 console.log('Alpine resonance: cliff surface texture varies on both axes PASS');
}

{
 const {alpineResonanceLayout,alpineResonanceSpectrum,alpineResonanceFlashPeaks}=await import('../web/engine.js');
 const quiet=emptySignal(),loud=emptySignal();loud.bands.fill(.85);loud.bass=.9;loud.beat=.9;loud.onset=.8;loud.energy=.9;
 for(const [w,h] of [[1072,600],[720,1280],[720,720],[720,900]])for(let ring=0;ring<3;ring++)for(const t of [0,3,5.6,8,10.4,13.6,15.5]){
  const l=alpineResonanceLayout(w,h),a=alpineResonanceSpectrum(l,loud,t,ring),q=alpineResonanceSpectrum(l,quiet,t,ring),p=alpineResonanceFlashPeaks(a);
  assert.equal(alpineResonanceFlashPeaks(q).length,0);assert(p.length>0&&p.length<=7);assert(p.every(v=>a.includes(v)&&v.level>=.24));assert.deepEqual(p,alpineResonanceFlashPeaks(a));
 }
 const seam=[.8,.4,.1,.5,.1,.2,.1,.4].map((level,i)=>({level,angle:i*Math.PI/4}));assert(alpineResonanceFlashPeaks(seam).includes(seam[0]));
 console.log('Alpine resonance: coherent local flash peaks, seam and silence PASS');
}

{
 const {stormHazeLayout,stormHazeDrive,stormHazePackets}=await import('../web/engine.js');
 const q=emptySignal(),a=emptySignal();a.bands.fill(.85);a.onset=.9;a.beat=.9;a.bass=.9;a.energy=.8;
 for(let k=0;k<64;k++){const x=emptySignal();x.bands[k]=1;assert(stormHazeDrive(x).groups.some(v=>v>0));assert(stormHazePackets(x,2).some(v=>v.level>0));}
 for(const [w,h] of [[1076,604],[720,1280],[720,720],[720,900]]){
  const l=stormHazeLayout(w,h);for(const b of [l.mark,l.title])assert(b.x-b.w/2>=0&&b.x+b.w/2<=w&&b.y-b.h/2>=0&&b.y+b.h/2<=h);
  for(const t of [0,1.73,5.59,8,10.31,15.37]){const p=stormHazePackets(a,t);assert(stormHazePackets(q,t).every(v=>v.level===0&&v.flash===0));assert(p.every(v=>Object.values(v).every(Number.isFinite)));assert.deepEqual(p,stormHazePackets(a,t));}
 }
 const can=new Canvas(640,360),g=can.getContext('2d'),p={scene:'stormHaze'},m={title:'Әуен / MUSIC'};
 render(g,p,m,q,2,640,360);const quiet=can.toBufferSync('png');render(g,p,m,a,2,640,360);const loud=can.toBufferSync('png');assert(!quiet.equals(loud));render(g,p,m,a,2,640,360);assert(loud.equals(can.toBufferSync('png')));
 console.log('Storm haze: all 64 bands, silence, deterministic clouds and layout PASS');
}

{
 const {stormHazePackets,stormHazeLayout,stormHazeBoltRect}=await import('../web/engine.js');
 for(let j=0;j<5;j++){const variants=Array.from({length:20},(_,i)=>stormHazePackets(emptySignal(),(i+.5)*.32)[j].bolt);assert.equal(new Set(variants).size,20);}
 for(let i=0;i<20;i++){const b=stormHazeBoltRect(i);assert(b.sx>=0&&b.sy>=109&&b.sx+b.sw<=400&&b.sy+b.sh<=264&&b.sw>0&&b.sh>0);}

 const s=emptySignal();s.bands.fill(.85);s.bass=.9;s.energy=.8;
 const hit={...s,onset:.9,beat:.9};
 for(let i=0;i<474;i+=3){
  const t=i/30,p=stormHazePackets(hit,t);
  assert(stormHazePackets(s,t).every(v=>v.flash===0),'Sustained sound must not invent periodic lightning');
  assert(Math.max(...p.map(v=>v.flash))>.6);
  assert(p.every(v=>v.flash>=0&&v.flash<=1&&v.x>=0&&v.x<=1&&v.y>=0&&v.y<=1));
  assert.deepEqual(p,stormHazePackets(hit,t));
 }
 const l=stormHazeLayout(1076,604);assert(l.title.h/l.h>.12&&l.title.h/l.h<.14);
 console.log('Storm haze: attack-gated local flashes and tall condensed caption PASS');
}

{
 const {mysticCandleLayout,mysticCandleDrive,mysticBoltRect,mysticStormState}=await import('../web/engine.js');
 for(let i=0;i<6;i++){const boundary=(1-i/6)/(.027+i*.003);const d=mysticCandleDrive(emptySignal(),boundary);for(const t of [boundary-1e-5,boundary,boundary+1e-5])assert(mysticStormState(t,d).clouds[i].alpha<1e-6);}
 const variants=new Set();for(let j=0;j<12;j++){const d=mysticCandleDrive({...emptySignal(),onset:1,beat:1,bass:1},j*.34+.17),s=mysticStormState(j*.34+.17,d);variants.add(s.strikes[0].bolt);const r=mysticBoltRect(j);assert(r.sx>=0&&r.sy>=112&&r.sx+r.sw<=384&&r.sy+r.sh<=256);}assert.equal(variants.size,12);
 const q=emptySignal(),a=emptySignal();a.bands.fill(.85);a.onset=.95;a.beat=1;a.bass=.9;
 for(let k=0;k<64;k++){const x=emptySignal();x.bands[k]=1;assert(mysticCandleDrive(x,2).avg>0);assert(mysticCandleDrive(x,2).flame>mysticCandleDrive(q,2).flame);}
 const redSignal={...a,bands:Float32Array.from({length:64},(_,i)=>i<32?.94:.24)},blueSignal={...a,onset:.49,beat:.7,bands:Float32Array.from({length:64},(_,i)=>i<32?.3:.95)},held={...a,onset:0,beat:0};
 for(let i=0;i<462;i++){const t=i/30,d=mysticCandleDrive(redSignal,t),blue=mysticCandleDrive(blueSignal,t),quiet=mysticCandleDrive(q,t),steady=mysticCandleDrive(held,t);assert(!('apparition' in d)&&!('apparition' in quiet));assert(quiet.lightning===0&&quiet.flare===0);assert(steady.lightning===0);assert(d.lightning>.5&&d.flare>.5);assert(blue.lightning>.2);assert([d.flame,d.lightning,d.hit,d.flare].every(v=>Number.isFinite(v)&&v>=0&&v<=1));assert(mysticStormState(t,quiet).strikes.every(v=>v.flash===0));assert(mysticStormState(t,d).strikes.every(v=>v.flash>=0&&v.flash<=1));assert.deepEqual(d,mysticCandleDrive(redSignal,t));}
 for(const [w,h] of [[1078,602],[720,1280],[720,720],[720,900]]){const l=mysticCandleLayout(w,h);for(const b of [l.window,l.wax,l.holder,l.base,l.title])assert(b.x-b.w/2>=0&&b.x+b.w/2<=w&&b.y-b.h/2>=0&&b.y+b.h/2<=h);const overlap=l.wax.y+l.wax.h/2-(l.holder.y-l.holder.h/2);assert(overlap>=0&&overlap<=20*l.k);}
 const can=new Canvas(640,360),g=can.getContext('2d'),p={scene:'mysticCandle'},m={title:'Әуен / MUSIC'};
 render(g,p,m,q,2,640,360);const quiet=can.toBufferSync('png');render(g,p,m,a,2,640,360);const loud=can.toBufferSync('png');assert(!quiet.equals(loud));render(g,p,m,a,2,640,360);assert(loud.equals(can.toBufferSync('png')));
 console.log('Mystic candle: 64 bands, quiet flame, window flashes, four layouts and deterministic render PASS');
}

{
 const {blueRockLayout,blueRockDrive,blueRockTrace,blueRockTitleLevels,blueRockMotion,blueRockCover}=await import('../web/engine.js');
 const defaultPhoto={},customPhoto={};assert.equal(blueRockCover({[BLUE_ROCK_ASSET]:defaultPhoto}),defaultPhoto);assert.equal(blueRockCover({cover:customPhoto,[BLUE_ROCK_ASSET]:defaultPhoto}),customPhoto);
 const q=emptySignal(),a=emptySignal();a.bands.fill(.85);a.wave.fill(.4);a.onset=.9;a.beat=.85;a.energy=.8;
 for(let k=0;k<64;k++){const x=emptySignal();x.bands[k]=1;assert(blueRockDrive(x).mean>0);assert(blueRockTrace(x,2).some(v=>v.amp>0));}
 const steady={...a,onset:0,beat:0};assert(blueRockTitleLevels(q).track>.15);assert(blueRockTitleLevels(steady).track<.35);assert(blueRockTitleLevels(a).track>.65);assert(blueRockTitleLevels(a).artist<blueRockTitleLevels(a).track);
 const low=emptySignal(),high=emptySignal(),even=emptySignal();low.bands.fill(.9,0,7);high.bands.fill(.9,54);even.bands.fill(.5);low.onset=high.onset=.9;low.beat=high.beat=.8;
 const peak=(p,lo,hi)=>Math.max(...p.filter(v=>v.u>=lo&&v.u<=hi).map(v=>v.amp));
 for(let i=0;i<522;i+=3){const t=i/30,L=blueRockTrace(low,t),H=blueRockTrace(high,t),E=blueRockTrace(even,t);assert(peak(L,0,.09)>.2&&peak(L,.9,1)===0);assert(peak(H,.9,1)>.2&&peak(H,0,.09)===0);assert(peak(E,.2,.8)>.04&&peak(E,.2,.8)<.18);}
 for(let i=0;i<522;i+=3){const t=i/30,p=blueRockTrace(a,t);assert(p.length===320&&blueRockTrace(q,t).every(v=>v.amp===0));assert(p.every(v=>Number.isFinite(v.amp)&&v.amp>=0&&v.amp<=1));assert.deepEqual(p,blueRockTrace(a,t));const silent=blueRockMotion(q,t),motion=blueRockMotion(a,t);assert.deepEqual(silent,{hit:0,dx:0,dy:0,zoom:1});assert.equal(blueRockMotion(steady,t).zoom,1);assert(motion.zoom>1&&motion.zoom<=1.013&&Math.abs(motion.dx)<=3&&Math.abs(motion.dy)<=2.2);assert.deepEqual(motion,blueRockMotion(a,t));}
 for(const [w,h] of [[1074,604],[720,1280],[720,720],[720,900]]){const l=blueRockLayout(w,h);for(const b of [l.photo,l.wave,l.artist,l.track])assert(b.x-b.w/2>=0&&b.x+b.w/2<=w&&b.y-b.h/2>=0&&b.y+b.h/2<=h);}
 const can=new Canvas(640,360),g=can.getContext('2d'),p={scene:'blueRock'},m={artist:'Әнші',track:'МУЗЫКА / MUSIC'};
 render(g,p,m,q,2,640,360);const quiet=can.toBufferSync('png');render(g,p,m,a,2,640,360);const loud=can.toBufferSync('png');assert(!quiet.equals(loud));render(g,p,m,a,2,640,360);assert(loud.equals(can.toBufferSync('png')));
 console.log('Blue rock: replaceable portrait, beat camera, stronger 64-band trace, quiet baseline and four layouts PASS');
}

{
 const {neonHexLayout,neonHexSpectrum,neonHexPulseHistory,neonHexCover}=await import('../web/engine.js');
 const data={n:120,stride:71,frames:new Float32Array(120*71)};data.frames[20*71+69]=1;data.frames[20*71+70]=1;data.frames[20*71+65]=1;
 for(let j=0;j<11;j++){const history=neonHexPulseHistory(data,(20+j*3)/60);assert(history[j]>.8);assert.equal(history.indexOf(Math.max(...history)),j);const d=neonHexSpectrum({...emptySignal(),neonHexHistory:history},(20+j*3)/60);assert.equal(d.ribs[j].wave,history[j]);}
 assert(neonHexPulseHistory(data,19/60).every(x=>x===0));assert(neonHexPulseHistory(data,70/60).every(x=>x===0));const own={},stock={};assert.equal(neonHexCover({cover:own,'neon-hex-dj.webp':stock}),own);
 const q=emptySignal(),a=emptySignal();a.bands.fill(.85);a.bass=.85;a.sub=.7;a.onset=.9;a.beat=.8;a.energy=.8;
 for(let k=0;k<64;k++){const x=emptySignal();x.bands[k]=1;const d=neonHexSpectrum(x,2);for(const rib of d.ribs){assert(rib.rows.some(v=>v.v>0));for(let i=0;i<16;i++){assert.equal(rib.rows[i].v,rib.rows[31-i].v);assert(Math.abs(rib.rows[i].dy+rib.rows[31-i].dy)<1e-9);}}}
 const depth=neonHexSpectrum(a,2).ribs;assert(depth[0].x<160&&depth.at(-1).x>540);for(let i=1;i<depth.length;i++){assert(depth[i].x>depth[i-1].x);assert(depth[i].spread>depth[i-1].spread);}
 assert.deepEqual(neonHexSpectrum(a,1).ribs,neonHexSpectrum(a,3).ribs,'constant signal must not manufacture depth pulses');
 for(let i=0;i<459;i+=3){const t=i/30,d=neonHexSpectrum(a,t);assert(d.ribs.length===11);assert(d.ribs.every(r=>r.rows.length===32&&r.rows.every(x=>Number.isFinite(x.v)&&x.v>=0&&x.v<=1)));assert(neonHexSpectrum(q,t).ribs.every(r=>r.rows.every(x=>x.v===0)));assert.deepEqual(d,neonHexSpectrum(a,t));}
 for(const [w,h] of [[1082,604],[720,1280],[720,720],[720,900]]){const l=neonHexLayout(w,h);assert(l.cx-l.r>=0&&l.cx+l.r<=w&&l.cy-l.r>=0&&l.cy+l.r<=h);for(const b of [l.artist,l.track])assert(b.x-b.w/2>=0&&b.x+b.w/2<=w&&b.y-b.h/2>=0&&b.y+b.h/2<=h);}
 const can=new Canvas(640,360),g=can.getContext('2d'),p={scene:'neonHex'},m={artist:'Әнші',track:'МУЗЫКА / MUSIC'};
 render(g,p,m,q,2,640,360);const quiet=can.toBufferSync('png');render(g,p,m,a,2,640,360);const loud=can.toBufferSync('png');assert(!quiet.equals(loud));render(g,p,m,a,2,640,360);assert(loud.equals(can.toBufferSync('png')));
 console.log('Neon Hex: mirrored spectrum, all 64 bands, silence, 4 layouts and deterministic raster PASS');
}

{
 const {retroLightsLayout,retroLightsDrive}=await import('../web/engine.js');
 const quiet=emptySignal(),loud=emptySignal();loud.bands.fill(.8);loud.bass=.9;loud.sub=.7;loud.beat=.95;loud.onset=.9;
 assert.equal(retroLightsDrive(quiet).flare,0);assert.deepEqual(retroLightsDrive(quiet).lamps,[0,0,0]);for(const [i,j] of [[0,0],[20,1],[63,2]]){const q=emptySignal();q.bands[i]=1;const a=retroLightsDrive(q).lamps;assert(a[j]>0);assert(a.every((v,k)=>k===j||v===0));}assert(retroLightsDrive(loud).flare>.5);
 const sustained=emptySignal();sustained.bass=.9;sustained.sub=.8;assert(retroLightsDrive(sustained).flare>.5);const bars=retroLightsDrive(loud).bars;assert(bars.every(b=>b.x>=282&&b.x<=798&&b.tail>=13));assert(Math.max(...bars.slice(5,13).map(b=>b.h))>2*Math.max(...bars.slice(27,37).map(b=>b.h)));
 for(let i=0;i<64;i++){const q=emptySignal();q.bands[i]=1;assert(retroLightsDrive(q).bars[i].h>retroLightsDrive(quiet).bars[i].h);}
 for(const [w,h] of [[1076,604],[720,1280],[720,720],[720,900]]){const l=retroLightsLayout(w,h);for(const b of [l.title,l.credit])assert(b.x-b.w/2>=0&&b.x+b.w/2<=w&&b.y-b.h/2>=0&&b.y+b.h/2<=h);}
 const can=new Canvas(640,360),g=can.getContext('2d'),p={scene:'retroLights'},m={track:'РЕТРО / RETRO',artist:'Әнші'};
 render(g,p,m,quiet,2,640,360);const a=can.toBufferSync('png');render(g,p,m,loud,2,640,360);const b=can.toBufferSync('png');assert(!a.equals(b));render(g,p,m,loud,2,640,360);assert(b.equals(can.toBufferSync('png')));
 render(g,p,{track:'RETRO LIGHTS',artist:'Music Visualizer'},loud,2,640,360);assert(can.toBufferSync('png').length>0);
 console.log('Retro Lights: 64 bands, silence, headlamp attack, layouts and deterministic raster PASS');
}

{
 const {sunsetVinylLayout,sunsetVinylIntro,sunsetVinylPose,sunsetVinylWave}=await import('../web/engine.js');
 const {vinylBandLevels,vinylAssetGeometry,vinylRecordSourceRect,vinylSpectrumBounds,vinylClockTrack,vinylClockReserve,sunsetVinylWaveOpacity,whiteReliefClock,prepareVinylTextures}=await import('../web/engine.js');
 const timingCanvas=new Canvas(720,720),timingCtx=timingCanvas.getContext('2d');timingCtx.font='12px Arial';
 for(const [w,h] of [[1280,720],[1920,1080],[720,1280],[720,720],[720,900]]){
  const l=sunsetVinylLayout(w,h);let last=0;
  for(let i=0;i<=180;i++){
   const p=sunsetVinylPose(l,i/60),opacity=sunsetVinylWaveOpacity(l,p);
   assert(opacity>=0&&opacity<=1);assert(opacity+1e-10>=last);last=opacity;
   if(opacity>0)assert(l.wave.progress-Math.max(p.y+p.size,p.recordY+p.size/2)>6*l.k);
  }
  assert.equal(last,1);
  const duration=600000,reference=vinylClockReserve(timingCtx,whiteReliefClock(0,duration),duration);
  for(const t of [59,60,5999,6000,599999,600000])assert.equal(vinylClockReserve(timingCtx,whiteReliefClock(t,duration),duration),reference);
 }
 const stopped=new AbortController();stopped.abort();
 await assert.rejects(()=>prepareVinylTextures(timingCtx,'sunsetVinyl',{},stopped.signal,async()=>{}),/отменена/);
 for(const [scene,files] of [['sunsetVinyl',['sunset-vinyl-cover.webp','sunset-vinyl-sleeve.webp','sunset-vinyl-record.webp']],['crimsonVinyl',['crimson-vinyl-record.webp','crimson-vinyl-label.webp','crimson-vinyl-portrait.webp']]]){
  const images=Object.fromEntries(files.map(name=>[name,new Canvas(384,384)]));
  for(const im of Object.values(images)){const x=im.getContext('2d');x.fillStyle='#7c4537';x.fillRect(0,0,384,384);}
  let yielded=0;await prepareVinylTextures(timingCtx,scene,images,null,async()=>{yielded++;});assert.equal(yielded,scene==='sunsetVinyl'?3:1);
  render(timingCtx,{scene},{artist:'Әнші',track:'Музыка'},emptySignal(),3,720,720,images);
  const first=timingCanvas.toBufferSync('png');await prepareVinylTextures(timingCtx,scene,images,null,async()=>{});
  render(timingCtx,{scene},{artist:'Әнші',track:'Музыка'},emptySignal(),3,720,720,images);assert(first.equals(timingCanvas.toBufferSync('png')));
 }
  for(const [w,h] of [[1280,720],[1920,1080],[720,1280],[720,720],[720,900]]){
   const l=sunsetVinylLayout(w,h),b=l.wave;
   for(const label of [0,60,120,300,1000]){
    const q=vinylClockTrack(b.x,b.w*.85,b.x+b.w,label*l.k,8*l.k);
    assert(q.width>=b.w*.85*.55-1e-8&&q.width<=b.w*.85+1e-8);
    assert(q.labelX>=b.x+q.width&&q.labelX+q.labelMax<=b.x+b.w+1e-8);
   }
  }
 for(const size of [384,512,1024,1254]){const q=vinylRecordSourceRect(size,size);assert(q.x>0&&q.y>0&&q.w===q.h&&q.x+q.w<size);}
 assert.equal(vinylAssetGeometry('sleeve',384).cx,.373);assert.equal(vinylAssetGeometry('sleeve',1024).cx,.495);
 for(const k of [.5,1,2])for(const n of [0,20,100]){const b=vinylSpectrumBounds(120*k,80*k,n*k,50*k,k);assert(b.up<=32*k&&b.up>=0&&b.down===50*k);}

 const opening=vinylAssetGeometry('sleeve');assert(opening.cx-opening.rx>0&&opening.cy-opening.ry>0);
 for(let j=0;j<64;j++){const input=emptySignal();input.bands[j]=.08;const v=vinylBandLevels(input);assert.equal(v.filter(p=>p.level>0).length,2);assert(v[2*j].level>0&&v[2*j+1].level>0);}
 for(const [w,h] of [[1280,720],[1920,1080],[720,1280],[720,720],[720,900]]){const l=sunsetVinylLayout(w,h);for(let frame=0;frame<=240;frame++){const p=sunsetVinylPose(l,frame/60);assert(Math.abs((p.x+p.recordX+p.size/2)/2-w/2)<1e-8);}}

 const q=emptySignal(),a=emptySignal();a.wave=Float32Array.from({length:64},(_,i)=>Math.sin(i*.42)*.7);a.bands.fill(.7);a.energy=.8;a.bass=.8;
 assert(sunsetVinylWave(q).every(p=>p.y===0));assert(sunsetVinylWave(a).some(p=>Math.abs(p.y)>1));
 assert.equal(sunsetVinylIntro(0).open,0);assert.equal(sunsetVinylIntro(4.1).open,1);
 assert(sunsetVinylWave(a).length===128);for(const [w,h] of [[1072,604],[720,1280],[720,720],[720,900]]){const l=sunsetVinylLayout(w,h),p=sunsetVinylPose(l,0),e=sunsetVinylPose(l,4.1);assert(p.size>=e.size);assert(Math.abs(e.x-l.coverX)<1e-8&&Math.abs(e.recordX-l.recordX)<1e-8);for(let i=0;i<=150;i++){const d=sunsetVinylPose(l,i/60);assert(d.x>=0&&d.y>=0&&d.x+d.size<=w&&d.y+d.size<=h);assert(d.recordX-d.size/2>=0&&d.recordX+d.size/2<=w);}}
 for(let i=0;i<64;i++){const x=emptySignal();x.bands[i]=1;assert(sunsetVinylWave(x).some(p=>Math.abs(p.y)>1e-9));}
 for(const [w,h] of [[1072,604],[720,1280],[720,720],[720,900]]){const l=sunsetVinylLayout(w,h);for(const b of [l.title])assert(b.x-b.w/2>=0&&b.x+b.w/2<=w&&b.y-b.h/2>=0&&b.y+b.h/2<=h);assert(l.coverX>=0&&l.coverY>=0&&l.recordX+l.side/2<=w&&l.coverY+l.side<=h);assert(l.wave.x>=0&&l.wave.x+l.wave.w<=w&&l.wave.y<h);}
 const can=new Canvas(640,360),g=can.getContext('2d'),p={scene:'sunsetVinyl'},m={artist:'Әнші',track:'МУЗЫКА / MUSIC',tracklist:'Intro - 1:51\nSecond - 2:12'};
 render(g,p,m,q,5,640,360);const quiet=can.toBufferSync('png');render(g,p,m,a,5,640,360);const loud=can.toBufferSync('png');assert(!quiet.equals(loud));render(g,p,m,a,5,640,360);assert(loud.equals(can.toBufferSync('png')));render(g,p,m,a,0,640,360);assert(!loud.equals(can.toBufferSync('png')));
 console.log('Summer Vinyl: 64 frequency bands, real waveform, intro, 4 layouts and deterministic raster PASS');
}

{
 const {crimsonVinylLayout,crimsonVinylAngle,crimsonVinylSpectrum}=await import('../web/engine.js');
 const q=emptySignal(),a=emptySignal();a.bands.fill(.8);a.bass=.9;a.onset=.8;
 assert(crimsonVinylSpectrum(q).every(v=>v.height===3));assert(crimsonVinylSpectrum(a).every(v=>v.height>3));
 for(let i=0;i<64;i++){const x=emptySignal();x.bands[i]=1;assert(crimsonVinylSpectrum(x).some(v=>v.height>3));}
 const full=emptySignal();full.bands.fill(1);const bars=crimsonVinylSpectrum(full);assert.equal(bars.length,128);assert.equal(bars[0].x,0);assert.equal(bars.at(-1).x,1);assert(bars.every(b=>b.height>3&&b.height<=105&&b.upper>1));
 assert(Math.abs(crimsonVinylAngle(1)-2.414)<1e-9);
 for(const [w,h] of [[1066,604],[720,1280],[720,720],[720,900]]){const l=crimsonVinylLayout(w,h);for(const b of [l.panel,l.portrait,l.disc,l.artist,l.track,l.meta,l.badge])assert(b.x-b.w/2>=-1e-8&&b.x+b.w/2<=w+1e-8&&b.y-b.h/2>=-1e-8&&b.y+b.h/2<=h+1e-8);assert(l.bar.x>=0&&l.bar.x+l.bar.w<=w);}
 const can=new Canvas(640,360),g=can.getContext('2d'),p={scene:'crimsonVinyl'},m={artist:'Әнші',track:'МУЗЫКА / MUSIC',label:'Independent',format:'Vinyl & Digital',release:'2026'};
 render(g,p,m,q,2,640,360);const quiet=can.toBufferSync('png');render(g,p,m,a,2,640,360);const loud=can.toBufferSync('png');assert(!quiet.equals(loud));render(g,p,m,a,2,640,360);assert(loud.equals(can.toBufferSync('png')));render(g,p,m,a,3,640,360);assert(!loud.equals(can.toBufferSync('png')));
 const photo=new Canvas(64,64),pg=photo.getContext('2d');pg.fillStyle='#ccc';pg.fillRect(0,0,64,64);
 m[APPEARANCE]={photo:{background:{opacity:0}}};render(g,p,m,a,2,640,360,{background:photo});assert(loud.equals(can.toBufferSync('png')));m[APPEARANCE].photo.background.opacity=100;render(g,p,m,a,2,640,360,{background:photo});assert(!loud.equals(can.toBufferSync('png')));delete m[APPEARANCE];
 console.log('Crimson Vinyl: 64 bands, downward spectrum, measured rotation, 4 layouts and deterministic raster PASS');
}

{
 const {cyanCrowdLayout,cyanCrowdSpectrum,cyanCrowdZoom,cyanCrowdClock,cyanCrowdCast,cyanCrowdPose,cyanCrowdDjPose,cyanCrowdPreviewBudget,cyanCrowdArmGeometry,cyanCrowdCall,cyanCrowdStageView,cyanCrowdVisible,cyanCrowdPeopleResolution,cyanCrowdPeopleMip}=await import('../web/engine.js');
 assert.equal(cyanCrowdPeopleResolution(87.9,true),'half');assert.equal(cyanCrowdPeopleResolution(88,true),'full');assert.equal(cyanCrowdPeopleResolution(30,false),'full');assert.equal(cyanCrowdPeopleResolution(NaN,true),'full');
 const {cyanCrowdFogPose,cyanCrowdFogTexture,prepareCyanCrowdTextures}=await import('../web/engine.js');
 const fogQ=cyanCrowdFogPose(1,emptySignal()),fogA=cyanCrowdFogPose(1,{bass:1});assert(fogA[0].alpha>fogQ[0].alpha);assert.notDeepEqual(fogQ,cyanCrowdFogPose(2,emptySignal()));
 const prepCanvas=new Canvas(320,180),prepCtx=prepCanvas.getContext('2d'),prepArt=new Canvas(512,384),prepImages={'cyan-crowd-art.webp':prepArt};let yields=0;
 await prepareCyanCrowdTextures(prepCtx,prepImages,null,async()=>{yields++});assert.equal(yields,4);
 const fog=cyanCrowdFogTexture(prepCtx,prepArt);assert.equal(fog,cyanCrowdFogTexture(prepCtx,prepArt));assert(fog.toBufferSync('png').length>1000);
 const aborted=new AbortController();await assert.rejects(prepareCyanCrowdTextures(prepCtx,prepImages,aborted.signal,async()=>aborted.abort()),/отменена/);
 const budget=cyanCrowdPreviewBudget(true),fullBudget=cyanCrowdPreviewBudget(false);assert(budget.stageW*budget.stageH<fullBudget.stageW*fullBudget.stageH*.4);assert.equal(budget.djSize,256);assert.equal(budget.batchedSpectrum,true);assert.equal(fullBudget.batchedSpectrum,true);
 const {cyanCrowdDetailAtlas,cyanCrowdFullStage,cyanCrowdDjArt,cyanCrowdSilhouette,cyanCrowdDjKnee}=await import('../web/engine.js');
 for(let n of [80,160]){const a=new Uint8ClampedArray(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const head=((x-n*.5)/(n*.16))**2+((y-n*.29)/(n*.22))**2<1,neck=Math.abs(x-n*.5)<n*.075&&y>n*.40&&y<n*.60,body=Math.abs(x-n*.5)<n*(.23+Math.max(0,y/n-.55)*.42)&&y>n*.53;if(head||neck||body)a[y*n+x]=255;}const real=a.slice();for(let y=Math.round(n*.25);y<Math.round(n*.30);y++)a.fill(255,y*n,(y+1)*n);const mask=cyanCrowdSilhouette(a,n,n);let before=0,after=0;for(let i=0;i<a.length;i++){assert(mask[i]<=a[i]);if(real[i]){before++;if(mask[i])after++;}}assert(after/before>.97);assert.equal(mask[Math.round(n*.27)*n+1],0);}
 for(let i=0;i<1800;i++){const d=cyanCrowdDjPose(i/60,{bass:1,onset:1});for(const f of d.feet){const k=cyanCrowdDjKnee(f);assert(Math.abs(Math.hypot(k.kx-k.hx,k.ky-k.hy)-k.bone)<1e-8);assert(Math.abs(Math.hypot(f.x-k.kx,f.y-k.ky)-k.bone)<1e-8);}}

 const detailProbe=new Canvas(320,240).getContext('2d'),detailSource=new Canvas(512,384);
 for(const [fn,w,h] of [[cyanCrowdDetailAtlas,1280,768],[cyanCrowdFullStage,1920,1080],[cyanCrowdDjArt,280,368]]){const surface=fn(detailProbe,detailSource);assert.equal(surface.width,w);assert.equal(surface.height,h);assert.equal(fn(detailProbe,detailSource),surface);assert(surface.toBufferSync('png').length>1000);}
 const detail=cyanCrowdDetailAtlas(detailProbe,detailSource),dg=detail.getContext('2d'),detailSnapshot=captureRaster(dg);for(let row=0;row<3;row++)for(let col=0;col<5;col++){const rgba=detailSnapshot(col*256,row*256,256,256).data;let opaque=0;for(let i=3;i<rgba.length;i+=4)if(rgba[i]>0)opaque++;assert(opaque>300&&opaque<256*256*.8,'joint art transparency');}
 for(let i=1;i<600;i++){const a=cyanCrowdDjPose((i-1)/60),b=cyanCrowdDjPose(i/60);for(let j=0;j<2;j++){assert(Number.isFinite(b.feet[j].x));if(a.feet[j].planted&&b.feet[j].planted)assert(Math.abs(a.feet[j].worldX-b.feet[j].worldX)<1e-8);}}
 const {cyanCrowdStageBlur,cyanCrowdSpectrumBlur}=await import('../web/engine.js');
 for(const [width,height] of [[648,364],[1920,1080]]){
  assert(Math.abs(cyanCrowdStageBlur(width,height)/Math.min(width/1078,height/604)-16)<1e-10);
 }
 assert.equal(cyanCrowdSpectrumBlur(0,1,3),0);assert.equal(cyanCrowdSpectrumBlur(1,1,2),10);
 assert.equal(cyanCrowdSpectrumBlur(.5,2,3),15);
 const {cyanCrowdDepthOrder,cyanCrowdLightLevel,cyanCrowdTrace}=await import('../web/engine.js');
 const depthInput=cyanCrowdCast(),depthOrder=cyanCrowdDepthOrder(depthInput);
 assert.equal(new Set(depthOrder.map(p=>p.id)).size,20);assert.equal(depthInput[0].id,0);
 for(let i=1;i<depthOrder.length;i++)assert(depthOrder[i-1].row<depthOrder[i].row||depthOrder[i-1].y<=depthOrder[i].y);
 for(let i=0;i<3;i++){assert.equal(cyanCrowdLightLevel(emptySignal(),i),.20);const hit=emptySignal();hit[['bass','mid','high'][i]]=1;assert.equal(cyanCrowdLightLevel(hit,i),.40);for(let j=0;j<3;j++)if(j!==i)assert(cyanCrowdLightLevel(hit,j)<.40);}
 const traceLayout=cyanCrowdLayout(1078,604),traceSamples=cyanCrowdSpectrum({bands:Array(64).fill(.7)}).samples,traceCurves=[];
 let firstTrace,closedTrace=0;
 cyanCrowdTrace({beginPath(){},moveTo(...p){firstTrace=p;},bezierCurveTo(...p){traceCurves.push(p);},closePath(){closedTrace++;}},traceLayout,traceSamples);
 assert.equal(traceCurves.length,64);assert.equal(closedTrace,1);assert.deepEqual(traceCurves.at(-1).slice(4),firstTrace);
 assert(traceCurves.every(p=>p.every(Number.isFinite)));
 const {cyanCrowdDetailMask,cyanCrowdDetailClean,cyanCrowdDjBuffers}=await import('../web/engine.js');
 const maskW=128,maskH=128,handMask=new Uint8ClampedArray(maskW*maskH);
 for(let y=48;y<112;y++)for(let x=40;x<88;x++)handMask[y*maskW+x]=255;
 for(let f=0;f<4;f++)for(let y=12+f*4;y<56;y++)for(let x=40+f*12;x<45+f*12;x++)handMask[y*maskW+x]=255;
 for(let y=20;y<24;y++)for(let x=7;x<13;x++)handMask[y*maskW+x]=255;
 const cleanedHand=cyanCrowdDetailMask(handMask,maskW,maskH);assert(cleanedHand.every((v,i)=>v<=handMask[i]));assert.equal(cleanedHand[21*maskW+10],0);assert.equal(cleanedHand[82*maskW+60],255);
 for(let f=0;f<4;f++)assert(cleanedHand[(20+f*4)*maskW+42+f*12]>0,'preserve thin fingers');
 const djBuffers=cyanCrowdDjBuffers(prepCtx,prepArt);assert.equal(djBuffers.dj.width,768);assert.equal(djBuffers.softDj.height,768);assert.equal(cyanCrowdDjBuffers(prepCtx,prepArt),djBuffers);
 const {cyanCrowdArmStyle}=await import('../web/engine.js');
 const styleCast=cyanCrowdCast(),depthTones=[0,0,0],depthCounts=[0,0,0],limbWidths=new Set();
 for(const p of styleCast)for(const side of [-1,1]){const style=cyanCrowdArmStyle(p,side);assert(style.width>=.78&&style.width<=1);assert(Number.isInteger(style.tone)&&style.tone>=0&&style.tone<=2);depthTones[p.row]+=style.tone;depthCounts[p.row]++;limbWidths.add(style.width.toFixed(4));}
 assert(depthTones[0]/depthCounts[0]>depthTones[1]/depthCounts[1]&&depthTones[1]/depthCounts[1]>depthTones[2]/depthCounts[2]);assert(limbWidths.size>25);
 const anchorSignal={bass:.55,energy:.6,onset:.2,bands:Array(64).fill(0)};
 for(const [id,side,anchor,sy,targetX,targetY] of [[14,1,.25,.62,105,260],[19,-1,.31,.61,920,155]]){
  const p=styleCast[id],v=cyanCrowdPose(p,6,anchorSignal),pose=side<0?v.left:v.right,chain=cyanCrowdArmGeometry(p.size*p.armScale,side,pose),[x,y]=chain.points[3],u=side*p.size*anchor+x,z=-p.size*(1-sy)+y,co=Math.cos(v.tilt),si=Math.sin(v.tilt);
  const tx=p.x+v.sway*p.size+co*u-si*z,ty=p.y+v.bob*p.size+si*u+co*z;
  assert(Math.hypot(tx-targetX,ty-targetY)<30,'foreground hand stays close to documented composition in representative signal');assert.equal(cyanCrowdArmStyle(p,side).width,1);
 }
 const {cyanCrowdEdgeAlpha}=await import('../web/engine.js');const mask=new Uint8ClampedArray(25);for(let y=1;y<=3;y++)for(let x=1;x<=3;x++)mask[y*5+x]=255;const soft=cyanCrowdEdgeAlpha(mask,5,5);assert.equal(soft[12],255);assert(soft[6]<255);assert.equal(soft[0],0);assert(soft.every((v,i)=>v<=mask[i]));
 let bothRaised=0;for(let i=0;i<900;i++){const p=cyanCrowdDjPose(i/60,{bass:.65});if(p.left<.6&&p.right<.6)bothRaised++;}assert(bothRaised>100,'DJ lifts both hands in independent phases');
 const hero=cyanCrowdCast().find(p=>p.id===19);assert.equal(hero.hero,1);for(let t=0;t<15;t+=.25){const v=cyanCrowdPose(hero,t,{bass:.55,energy:.6});assert(v.left.reach>=.82);assert(v.right.reach===0);}
 const cast=cyanCrowdCast();assert.equal(cast.length,20);assert.equal(new Set(cast.map(p=>p.id)).size,20);assert.equal(new Set(cast.map(p=>p.body)).size,20);assert.equal(new Set(cast.map(p=>p.rate)).size,20);assert.equal(new Set(cast.map(p=>p.role)).size,7);for(const p of cast){const a=cyanCrowdPose(p,1,emptySignal()),b=cyanCrowdPose(p,1.35,emptySignal());assert.notDeepEqual(a,b);assert.deepEqual(a,cyanCrowdPose(p,1,emptySignal()));assert.equal(a.pulse,0);for(let i=0;i<120;i++){const q=cyanCrowdPose(p,i/60,emptySignal()),next=cyanCrowdPose(p,(i+1)/60,emptySignal());for(const key of ['left','right']){assert.equal(q[key].lift,1);assert(Math.abs(q[key].angle-next[key].angle)<.24);const side=key==='left'?-1:1,g=cyanCrowdArmGeometry(p.size*p.armScale,side,q[key]),n=cyanCrowdArmGeometry(p.size*p.armScale,side,next[key]);assert(q[key].bend>=.025&&q[key].bend<=.65);for(let j=0;j<3;j++){assert(Math.abs(Math.hypot(g.points[j+1][0]-g.points[j][0],g.points[j+1][1]-g.points[j][1])-g.lengths[j])<1e-8);assert(g.points[j+1].every(Number.isFinite));}assert(Math.hypot(g.points[3][0]-n.points[3][0],g.points[3][1]-n.points[3][1])<p.size*.30);}}}assert(cyanCrowdDjPose(1.7).x>cyanCrowdDjPose(5.1).x);assert(new Set(cast.map(p=>cyanCrowdCall(p,1.4).toFixed(5))).size>=5);for(const p of cast){assert.equal(cyanCrowdCall(p,0),0);for(let i=0;i<120;i++){const t=i/60,q=cyanCrowdPose(p,t,emptySignal()),n=cyanCrowdPose(p,t+1/60,emptySignal());assert(q.call>=0&&q.call<=1);assert(Math.abs(q.call-n.call)<.1);assert.equal(q.pulse,0);assert(cyanCrowdVisible(p,q,null));}}const view=cyanCrowdStageView(720,1280,360,640,1.105,1280/604);assert(view.left>0&&view.right<1078);assert(cast.some(p=>!cyanCrowdVisible(p,cyanCrowdPose(p,1,emptySignal()),view)));
 const q=emptySignal(),a=emptySignal();a.bands.fill(.8);a.bass=.8;a.onset=.7;
 // Keep the previous per-needle formula and component traversal as exact references.
 {
 const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),TAU=Math.PI*2;
 function stageHash(x,y,seed){let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1442695041);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
 const cyanCrowdSpectrumGeometry=Array.from({length:128},(_,i)=>{
 const j=i<64?i:127-i,angle=-Math.PI/2+(i+.5)*TAU/128;
 const env=.20+.80*Math.exp(-Math.pow(j/19,1.55)),notch=.25+.75*clamp(j/3),variation=.68+.32*stageHash(j,3,2851);
 const quadrant=i%64,side=Math.min(Math.abs(quadrant-31.5),31.5),oj=Math.min(31,Math.floor(side));
 return {j,angle,cos:Math.cos(angle),sin:Math.sin(angle),env,notch,variation,oj,
  outerEnv:.19+.81*Math.exp(-Math.pow(oj/10.5,1.65)),rim:stageHash(i,4,2852)>.91?7:0,
  edgeNoise:i%2===0?stageHash(i/2,5,2853)*5:0};
});
 function referenceCrowdSpectrum(s){
 const b=Array.from({length:64},(_,i)=>clamp(Number(s.bands?.[i])||0)),attack=clamp(Number(s.onset)||0),bass=clamp(Number(s.bass)||0);
 const samples=cyanCrowdSpectrumGeometry.map(({j,angle,env,notch,variation,oj,outerEnv})=>{
  const v=b[j],local=.82*v+.09*(b[Math.max(0,j-1)]+b[Math.min(63,j+1)]);
  const ov=Math.max(b[2*oj],b[2*oj+1])*.72+(b[2*oj]+b[2*oj+1])*.14;
  return {angle,level:local,bar:4+env*notch*variation*95*Math.pow(v,1.13),edge:29+env*notch*variation*93*Math.pow(Math.max(v*.92,local),1.10),outer:3+outerEnv*72*Math.pow(ov,1.12)};
 });
 return {samples,pulse:clamp(Math.max(bass*.87,attack)),attack};
}
 function referenceCrowdSilhouette(alpha,w,h){
 const n=w*h,rx=Math.max(1,Math.round(w*.033)),ry=Math.max(2,Math.round(h*.052)),stride=w+1;
 const sum=new Int32Array(stride*(h+1));
 function integral(dst,src,threshold){dst.fill(0);for(let y=0;y<h;y++){let row=0;for(let x=0;x<w;x++){row+=src[y*w+x]>=threshold?1:0;dst[(y+1)*stride+x+1]=dst[y*stride+x+1]+row;}}}
 const area=(a,x0,y0,x1,y1)=>a[y1*stride+x1]-a[y0*stride+x1]-a[y1*stride+x0]+a[y0*stride+x0];
 integral(sum,alpha,96);
 const core=new Uint8Array(n),queue=new Int32Array(n);let coreCount=0;
 for(let y=0;y<h;y++)for(let x=rx;x<w-rx;x++){
  const x0=x-rx,x1=x+rx+1,y0=Math.max(0,y-ry),y1=Math.min(h,y+ry+1),count=(x1-x0)*(y1-y0);
  if(area(sum,x0,y0,x1,y1)>=count*.98){core[y*w+x]=1;coreCount++;}
 }
 if(coreCount<Math.max(8,n*.015))return alpha.slice();
 let best=[];for(let i=0;i<n;i++)if(core[i]===1){let head=0,tail=1;queue[0]=i;core[i]=2;
  while(head<tail){const j=queue[head++],x=j%w;for(const k of [x?j-1:-1,x+1<w?j+1:-1,j-w,j+w])if(k>=0&&k<n&&core[k]===1){core[k]=2;queue[tail++]=k;}}
  if(tail>best.length)best=Array.from(queue.subarray(0,tail));
 }
 if(best.length<n*.012)return alpha.slice();
 core.fill(0);for(const i of best)core[i]=1;
 integral(sum,core,1);
 const out=new Uint8ClampedArray(n),dx=rx+2,dy=ry+2;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x;if(!alpha[i])continue;
  if(area(sum,Math.max(0,x-dx),Math.max(0,y-dy),Math.min(w,x+dx+1),Math.min(h,y+dy+1)))out[i]=alpha[i];
 }
 return out;
}
 const {cyanCrowdSilhouette}=await import('../web/engine.js');
 for(let i=0;i<128;i++){
  const s={bands:Array.from({length:64},(_,j)=>i<64?Number(i===j):Math.sin(i*3.1+j*.72)*.8+.4),bass:(i%11)/10,onset:(i%7)/6};
  assert.deepEqual(cyanCrowdSpectrum(s),referenceCrowdSpectrum(s));
 }
 for(const [w,h] of [[1,1],[16,24],[64,64],[160,160]])for(let k=0;k<4;k++){
  const alpha=Uint8ClampedArray.from({length:w*h},(_,i)=>{const x=i%w,y=Math.floor(i/w);return k===0?255:k===1?0:k===2?Math.round((Math.sin(i*7.1)+1)*127):((x>w*.1&&x<w*.45||x>w*.56&&x<w*.91)&&y>h*.05&&y<h*.94)?255:0;});
  assert.deepEqual(cyanCrowdSilhouette(alpha,w,h),referenceCrowdSilhouette(alpha,w,h));
 }
 }
 const quiet=cyanCrowdSpectrum(q);assert.equal(quiet.samples.length,128);assert.equal(quiet.pulse,0);assert(quiet.samples.every(p=>p.bar===4&&p.edge===29&&p.outer===3));assert.equal(cyanCrowdZoom(q),1);assert.equal(cyanCrowdClock(6.9),'00 : 06');assert.equal(cyanCrowdClock(65.1),'01 : 05');
 for(let i=0;i<64;i++){const s=emptySignal();s.bands[i]=1;const d=cyanCrowdSpectrum(s);assert(d.samples.some(p=>p.bar>4));assert(d.samples.some(p=>p.outer>3));for(let j=0;j<64;j++)assert.equal(d.samples[j].bar,d.samples[127-j].bar);}
 const peak=emptySignal();peak.bass=1;peak.onset=1;peak.bands.fill(1);assert(Math.abs(cyanCrowdZoom(peak)-1.105)<1e-10);
 const low=emptySignal();low.bands[0]=1;const side=cyanCrowdSpectrum(low).samples;assert(side[31].outer>side[0].outer&&side[95].outer>side[64].outer);
 const flat=cyanCrowdSpectrum(peak).samples;assert(flat[0].bar<flat[5].bar);assert(flat.every(p=>p.bar<=99&&p.edge<=122&&p.outer<=75));
 for(const [w,h] of [[1078,604],[720,1280],[720,720],[720,900]]){const l=cyanCrowdLayout(w,h);for(const b of [l.artist,l.track])assert(b.x-b.w/2>=0&&b.x+b.w/2<=w&&b.y-b.h/2>=0&&b.y+b.h/2<=h);
 const c=new Canvas(w,h),g=c.getContext('2d'),p={scene:'cyanCrowd'},m={artist:'ӘНШІ / MUSIC',track:'Музыка'};render(g,p,m,q,2,w,h);const quiet=c.toBufferSync('png');render(g,p,m,a,2,w,h);const loud=c.toBufferSync('png');assert(!quiet.equals(loud));render(g,p,m,a,2,w,h);assert(loud.equals(c.toBufferSync('png')));}
 console.log('Cyan concert: 128 mirrored samples, 64 bands, silence, 4 layouts, deterministic raster PASS');
}

{
 const {violetOrbitLayout,violetOrbitPoint,violetOrbitDrive}=await import('../web/engine.js');
 const q=emptySignal(),a=emptySignal();a.bands.fill(.8);a.bass=.8;a.onset=.7;
 assert(violetOrbitDrive(q,0).levels.every(p=>p.outer===0&&p.inner===0&&p.secondary===0&&p.innerFill===0&&p.tick===0));
 for(let i=0;i<64;i++){const s=emptySignal();s.bands[i]=1;assert(violetOrbitDrive(s,1.3).levels.some(p=>p.inner>0),'band '+i);}
 const d=violetOrbitDrive(a,0),next=violetOrbitDrive(a,1);assert.equal(d.levels.length,192);assert.notDeepEqual(d.levels.map(p=>p.outer),next.levels.map(p=>p.outer));assert.equal(next.captionPhase,.84);assert(Math.abs(next.phase-d.phase-1.70)<1e-10);assert(d.levels.every(p=>p.outer>=0&&p.outer<=1&&p.secondary>=0&&p.secondary<=.68&&p.innerFill>=0&&p.innerFill<=1&&p.tick>=0&&p.tick<=1));
 for(const [w,h] of [[1080,604],[720,1280],[720,720],[720,900]]){
  const l=violetOrbitLayout(w,h);assert.equal(l.flatten,.433);assert.equal(l.tilt,-.462);assert(l.cx-l.disc>0&&l.cx+l.disc<w&&l.cy-l.disc>0&&l.cy+l.disc+l.depth<h);
  for(let i=0;i<64;i++)assert(violetOrbitPoint(l,i*Math.PI/32,l.disc).every(Number.isFinite));
  const c=new Canvas(w,h),g=c.getContext('2d'),p={scene:'violetOrbit'},m={artist:'ӘНШІ / MUSIC',track:'Музыка'};
  render(g,p,m,q,2,w,h);const quiet=c.toBufferSync('png');render(g,p,m,a,2,w,h);const loud=c.toBufferSync('png');assert(!quiet.equals(loud));render(g,p,m,a,2,w,h);assert(loud.equals(c.toBufferSync('png')));render(g,p,m,a,3,w,h);assert(!loud.equals(c.toBufferSync('png')));
 }
 console.log('Violet orbit: 192 samples, 64 bands, tilted projection, rotating captions and deterministic raster PASS');
}

{
 const {santaBeatPose,santaSleeve}=await import('../web/engine.js');
 // Check the joints used by the current atlas in addition to legacy poses.
 for(const side of [-1,1])for(let frame=1;frame<=960;frame++){
  const now=santaSleeve(frame/30,side),prev=santaSleeve((frame-1)/30,side);
  assert.deepEqual(now,santaSleeve(frame*2/60,side));
  assert(now.bend>0&&now.bend<Math.PI);
  for(const key of ['shoulder','bend','wrist'])assert(Math.abs(now[key]-prev[key])<.11);
 }
 for(let frame=1;frame<=300;frame++){
  const pose=santaBeatPose(frame/30),prev=santaBeatPose((frame-1)/30);
  assert.deepEqual(pose,santaBeatPose(frame*2/60));
  for(const key of ['left','right','tilt'])assert(Math.abs(pose[key]-prev[key])<.16);
  assert(Math.abs(pose.headX-prev.headX)<5);
 }
 const {santaBeatLayout,santaBeatDrive,santaBeatOverlay}=await import('../web/engine.js');
 const q=emptySignal(),a=emptySignal();a.bands.fill(.8);a.bass=.8;a.onset=.7;
 const quiet=santaBeatDrive(q,0),loud=santaBeatDrive(a,0);assert.equal(quiet.bars.length,104);assert(quiet.bars.every(p=>p.height===2));assert.equal(quiet.zoom,1);
 for(let i=0;i<64;i++){const s=emptySignal();s.bands[i]=1;assert(santaBeatDrive(s,1.3).bars.some(p=>p.height>2),'band '+i);}
 assert(loud.bars[6].height>2*loud.bars[0].height&&loud.bars[6].height>2*loud.bars[100].height);assert(loud.zoom>1);assert(loud.rise>0);const peak=emptySignal();peak.bass=1;peak.onset=1;peak.bands.fill(1);const p=santaBeatDrive(peak,0);assert.equal(p.bars[6].height,116);assert(p.bars[40].height>19&&p.bars[40].height<36);assert.equal(p.rise,62);const l0=santaBeatLayout(1082,604),o=santaBeatOverlay(l0,p);assert(Math.abs(o.w/l0.spectrum.w-1.025)<1e-10);assert.equal(o.y,l0.spectrum.y-62);assert.notEqual(santaBeatDrive(a,.4).tilt,loud.tilt);assert.notEqual(santaBeatDrive(a,.4).left,loud.left);
 for(const [w,h] of [[1082,604],[720,1280],[720,720],[720,900]]){
  const l=santaBeatLayout(w,h);assert(l.title.x-l.title.w/2>=0&&l.title.x+l.title.w/2<=w&&l.title.y-l.title.h/2>=0&&l.spectrum.x>=0&&l.spectrum.x+l.spectrum.w<=w&&l.brandY<h);
  const c=new Canvas(w,h),g=c.getContext('2d'),p={scene:'santaBeat'},m={title:'ӘНШІ / МУЗЫКА / MUSIC'};
  render(g,p,m,q,2,w,h);const quiet=c.toBufferSync('png');render(g,p,m,a,2,w,h);const loud=c.toBufferSync('png');assert(!quiet.equals(loud));render(g,p,m,a,2,w,h);assert(loud.equals(c.toBufferSync('png')));render(g,p,m,a,3,w,h);assert(!loud.equals(c.toBufferSync('png')));
 }
 console.log('Santa Beat: 104 bands, independent body/head/arms, camera pulse, 4 layouts and deterministic raster PASS');
}

{
 const {digitalFloorLayout,digitalFloorDrive,digitalFireTongue,digitalFireReflectionPlan}=await import('../web/engine.js');
 const q=emptySignal(),a=emptySignal();a.bands.fill(.8);a.bass=.9;a.onset=.8;a.energy=.7;
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){
  const l=digitalFloorLayout(w,h),d=digitalFloorDrive(a,2,l),z=digitalFloorDrive(q,2,l);
  assert.equal(d.bars.length,100);assert(z.bars.every(b=>b.height===2*l.k&&!b.flame));assert.equal(digitalFireReflectionPlan(l,z,2).length,0);
  for(let i=0;i<64;i++){const s=emptySignal();s.bands[i]=1;const v=digitalFloorDrive(s,2,l);assert(v.bars.some(b=>b.height>l.amp*.35),'band '+i);assert(v.bars.every(b=>b.level>0||b.height===2*l.k));}
  for(let j=0;j<180;j++){const v=digitalFloorDrive(a,j/30,l);assert(v.start>=0&&v.start+v.span<=w);for(const b of v.bars){const p=digitalFireTongue(b,v,l,j/30);assert(p.tip<=p.top&&p.tip>=l.base-l.amp*1.12-1e-9);}
   const rows=digitalFireReflectionPlan(l,v,j/30);assert.equal(rows.length,48);for(const p of rows)assert(p.y0>=l.base&&p.y1<=h&&p.sy1>p.sy0&&p.alpha>0&&p.alpha<=1);}
  const c=new Canvas(w,h),g=c.getContext('2d'),p={scene:'digitalFloor'},m={track:'ӘН / МУЗЫКА / MUSIC'};
  render(g,p,m,q,2,w,h);const quiet=c.toBufferSync('png');render(g,p,m,a,2,w,h);const loud=c.toBufferSync('png');assert(!quiet.equals(loud));render(g,p,m,a,2,w,h);assert(loud.equals(c.toBufferSync('png')));render(g,p,m,a,3,w,h);assert(!loud.equals(c.toBufferSync('png')));
 }
 console.log('Digital Resonance fire: all 64 bands, white silence, flame motion and projected reflections, four formats PASS');
}

// HUD: entire photo + visible live panel moves together, with safe space for text.
for(const [w,h] of [[1280,720],[1920,1080],[720,1280],[1080,1920],[720,720],[1080,1080],[720,900],[1080,1350]]){
 const p=w<=h,cover=hudCoverLayout(w,h),caps=hudCaptionBoxes(w,h,true);
 const x=cover.px-cover.iw/2,y=cover.py-cover.iw/2,bottom=cover.py+cover.iw/2+cover.iw*.91*.51;
 assert(y>=h*.05&&y<h*.08);assert(x>=w*.0245&&x+cover.iw<=w*.9755);
 assert(bottom<h*.952);assert(caps.title.y+caps.title.h/2<caps.track.y-caps.track.h/2);
 if(p)assert(bottom<caps.title.y-caps.title.h/2);
 else {assert(x>=caps.title.x+caps.title.w/2);assert(Math.abs((x+cover.iw)/w-.955)<1e-9);assert(caps.title.y-caps.title.h/2<h*.23);assert(caps.track.y<h*.72);}
}
console.log('HUD upper photo panel and raised text in all four aspect ratios: PASS');

{
 const {moonlitResonanceLayout,moonlitResonanceBars,moonlitPhotoRows}=await import('../web/engine.js');
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){
  const l=moonlitResonanceLayout(w,h);assert(Math.abs(l.moonR/l.u-.0275)<1e-10);
  for(const t of [0,1.2,7.6,15.3]){const rows=moonlitPhotoRows(l,t);assert.equal(rows.length,160);assert.deepEqual(rows,moonlitPhotoRows(l,t));assert(rows.every((a,i)=>a.sx>=0&&a.sx+a.sw<=256&&a.sy>=0&&a.sy+a.sh<=256&&a.sh>0&&a.width>0&&a.alpha>=0&&a.alpha<=1&&(i===0||a.sy>rows[i-1].sy)));assert(rows[0].sw>rows[159].sw&&rows[0].width<rows[159].width);assert.notDeepEqual(rows,moonlitPhotoRows(l,t+.1));}
  for(let band=0;band<64;band++){const s=emptySignal();s.bands[band]=.4;const bars=moonlitResonanceBars(w,h,s,2);assert.equal(bars.filter(b=>b.band===band&&b.height>0).length,2);assert(bars.filter(b=>b.band===band).every(b=>b.height<l.u*.18));}
 }
}

{
 const {alpineResonanceLayout,alpineResonanceSpectrum,alpinePhotoAtmosphere}=await import('../web/engine.js');
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){
  const l=alpineResonanceLayout(w,h);
  for(const k of [0,7,18,31,45,63]){
   const s=emptySignal();s.bands[k]=.65;
   for(let r=0;r<3;r++){const bars=alpineResonanceSpectrum(l,s,4,r);assert(bars.every(p=>p.height>p.base));assert(Math.max(...bars.map(p=>p.level))>Math.min(...bars.map(p=>p.level)));}
  }
 }
 const a=alpinePhotoAtmosphere(1),b=alpinePhotoAtmosphere(2);assert.deepEqual(a,alpinePhotoAtmosphere(1));
 assert(b.clouds[0].x>a.clouds[0].x&&b.fog[0].x>a.fog[0].x&&b.fog[0].y>a.fog[0].y);
 for(const t of [-1,0,1,15,40,1000])for(const p of [...alpinePhotoAtmosphere(t).clouds,...alpinePhotoAtmosphere(t).fog])assert(Object.values(p).every(Number.isFinite)&&p.alpha>=0&&p.alpha<=1&&p.width>0&&p.height>0);
 console.log('Alpine generated atmosphere: continuous full-ring spectral response, independent cloud advection and downhill fog PASS');
}

// Preserve exact mathematical output of optimized shared and scene spectra.
{
 const {clamp,spectrumLevels,violetOrbitDrive,santaBeatDrive}=await import('../web/engine.js');
 const TAU=Math.PI*2;
const spectrumPlans=new Map();
function spectrumPlan(lo,hi,count,mirror,reverse){
 const key=[lo,hi,count,Number(mirror),Number(reverse)].join(':');
 if(spectrumPlans.has(key)){const plan=spectrumPlans.get(key);spectrumPlans.delete(key);spectrumPlans.set(key,plan);return plan;}
 const length=hi-lo+1,half=mirror?Math.max(1,count/2):count,plan=[];
 for(let i=0;i<count;i++){
  // Integer numerators avoid rounding a frequency boundary to different
  // bins on opposite sides of an otherwise identical mirrored spectrum.
  if(mirror&&i>=Math.ceil(count/2)){plan.push(plan[count-1-i]);continue;}
  const den=mirror?count:2*count,center=mirror?Math.abs(2*i+1-count):2*i+1,u=reverse?den-center:center;
  if(length<=half){plan.push({index:lo+Math.min(length-1,Math.floor(u*length/den))});continue;}
  let a,b;
  if(mirror){const x=2*i-count,y=2*(i+1)-count;a=x*y<=0?0:Math.min(Math.abs(x),Math.abs(y));b=Math.max(Math.abs(x),Math.abs(y));}
  else{a=2*i;b=2*(i+1);}
  if(reverse)[a,b]=[den-b,den-a];
  a*=length;b*=length;
  const bins=[];
  for(let k=Math.floor(a/den);k<Math.min(length,Math.ceil(b/den));k++)bins.push([lo+k,Math.max(0,Math.min(b,(k+1)*den)-Math.max(a,k*den))]);
  plan.push({bins,divisor:b-a});
 }
 spectrumPlans.set(key,plan);
 while(spectrumPlans.size>128)spectrumPlans.delete(spectrumPlans.keys().next().value);
 return plan;
}
function oldspectrumLevels(s,options,count,mirror=false){
 const [lo,hi]=options.band??[0,63],values=new Float32Array(count),threshold=options.threshold??0,gain=options.gain??1;
 const plan=spectrumPlan(lo,hi,count,mirror,options.direction==='reverse');
 for(let i=0;i<count;i++){
  const cell=plan[i];let v=0;
  if(cell.index!==undefined)v=clamp(Number(s.bands[cell.index])||0);
  else{for(const [index,weight] of cell.bins)v+=clamp(Number(s.bands[index])||0)*weight;v/=cell.divisor;}
  if(threshold)v=clamp((v-threshold)/(1-threshold));
  switch(options.curve){case 'smooth':v=v*v*(3-2*v);break;case 'soft':v=Math.sqrt(v);break;case 'strong':v=v*v;break;}
  values[i]=clamp(v*gain);
 }
 return values;
}
function oldvioletOrbitDrive(s,t){
 const b=Array.from({length:64},(_,i)=>clamp(Number(s.bands?.[i])||0)),now=Math.max(0,Number.isFinite(t)?t:0);
 const pulse=clamp(Math.max(Number(s.bass)||0,(Number(s.onset)||0)*.85,(Number(s.beat)||0)*.58)),phase=now*1.70+3.72,captionPhase=now*.84;
 const levels=Array.from({length:192},(_,i)=>{
  const a=i*TAU/192,u=(i<96?i:191-i)*63/95,j=Math.floor(u),v=b[j]+(b[Math.min(63,j+1)]-b[j])*(u-j);
  const smooth=.52*v+.24*(b[Math.max(0,j-2)]+b[Math.min(63,j+2)]),lobe=Math.pow(Math.max(0,Math.cos(a-phase)),5),secondary=Math.pow(Math.max(0,Math.cos(a-phase-Math.PI)),9);
  const ripple=.30+.70*Math.pow(.5+.5*Math.cos((a-phase)*9),1.7);
  return {a,level:v,outer:lobe*Math.pow(smooth,.65)*ripple,secondary:.68*secondary*Math.pow(smooth,.75)*ripple,inner:v*(.28+.72*Math.pow(Math.max(0,Math.cos(a-phase+.7)),4)),innerFill:v*Math.pow(Math.max(0,Math.cos(a-phase+1.5)),8),tick:Math.pow(Math.max(0,Math.cos(a-phase-Math.PI+.35)),3)*v};
 });
 return {levels,pulse,phase,captionPhase};
}
function oldsantaBeatDrive(s,t){
 const n=Math.max(0,Number.isFinite(t)?t:0),b=Array.from({length:64},(_,i)=>clamp(Number(s.bands?.[i])||0)),pulse=clamp(Math.max((Number(s.bass)||0)*.87,Number(s.onset)||0,(Number(s.beat)||0)*.7)),energy=clamp(Number(s.energy)||0);
 const bars=Array.from({length:104},(_,i)=>{
  const u=i*63/103,j=Math.floor(u),v=b[j]+(b[Math.min(63,j+1)]-b[j])*(u-j);
  // Spatial envelope calibrated against the left bass peak and smaller midrange islands.
  const anchors=[[0,3],[1,6],[3,18],[5,90],[6,116],[7,91],[8,80],[10,52],[12,31],[15,23],[20,30],[25,23],[30,25],[35,13],[40,19],[50,7],[60,7],[70,9],[80,7],[90,4],[103,3]];
  let a=0;while(a<anchors.length-2&&i>anchors[a+1][0])a++;
  const [j0,h0]=anchors[a],[j1,h1]=anchors[a+1],cap=h0+(h1-h0)*(i-j0)/(j1-j0);
  return {x:i/103,height:2+(cap-2)*Math.pow(v,.72),level:v};
 });
 const phase=n*TAU/1.48,groove=(.56+.44*pulse)*(.84*Math.sin(phase)+.16*Math.sin(phase*2+.65)),nod=(.45+.55*pulse)*Math.sin(phase*2-.5);
 const accent=clamp(Math.max((Number(s.onset)||0),(Number(s.bass)||0)*.76));
 const leftPose=Math.pow(.5+.5*Math.sin(phase+.8),2),rightPose=Math.pow(.5+.5*Math.sin(phase+3.6),2);
 return {bars,pulse,energy,zoom:1+.20*accent*accent,rise:62*accent,tilt:.20*groove,headX:21*groove,headY:9*nod,bodyX:12*groove,bodyTilt:.052*groove,left:clamp(.05+.66*leftPose*(.48+.52*pulse)+.22*pulse),right:clamp(.05+.66*rightPose*(.48+.52*pulse)+.22*pulse),phase};
}
 for(let i=0;i<80;i++){
  const s=emptySignal();for(let j=0;j<64;j++)s.bands[j]=i===0?0:i===1?1:i<66?+(j===i-2):Math.sin(i*1.2+j*3.4)*.7+.5;
  s.bass=(i%11)/10;s.onset=(i%7)/6;s.beat=(i%5)/4;s.energy=(i%13)/12;
  for(const n of [1,2,3,8,9,16,31,48,63,64,65,127,128])for(const mirror of [false,true])for(const opts of [{},{band:[3,39],direction:'reverse',threshold:.2,gain:1.3,curve:'smooth'},{band:[0,63],curve:'soft'},{band:[12,12],curve:'strong'}])assert.deepEqual(spectrumLevels(s,opts,n,mirror),oldspectrumLevels(s,opts,n,mirror));
  for(const t of [0,.016,2.7,21600]){assert.deepEqual(violetOrbitDrive(s,t),oldvioletOrbitDrive(s,t));{const a=santaBeatDrive(s,t),b=oldsantaBeatDrive(s,t);assert.deepEqual({...a,bars:undefined},{...b,bars:undefined});for(let j=0;j<a.bars.length;j++){assert.equal(a.bars[j].x,b.bars[j].x);assert.equal(a.bars[j].level,b.bars[j].level);if(j*63/103<=23||b.bars[j].level===0)assert.deepEqual(a.bars[j],b.bars[j]);else assert(a.bars[j].height>b.bars[j].height);}}}
 }
 console.log('Shared spectrum, Violet Orbit and Santa Beat exact reference regression PASS');
}

// Compare optimized fixed cable geometry and spectrum to the original exact formulas.
{
 const {clamp,electricLayout,electricPulse,electricCable,electricPacket,electricSpectrum,electricDischarge}=await import('../web/engine.js');
 const TAU=Math.PI*2;
 function stageHash(x,y,seed){let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1442695041);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
 function stageNoise(x,y,seed){const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b);const A=stageHash(i,j,seed),B=stageHash(i+1,j,seed),C=stageHash(i,j+1,seed),D=stageHash(i+1,j+1,seed);return (A+(B-A)*u)*(1-v)+(C+(D-C)*u)*v;}
 function oldelectricSpectrum(w,h,s){const l=electricLayout(w,h),p=electricPulse(s),points=[];for(let i=0;i<128;i++){const a=i/128*TAU-Math.PI/2,j=i%64,v=clamp(Number(s.bands?.[j])||0),top=Math.pow(Math.max(0,-Math.sin(a)),5),spike=Math.pow(v,1.15)*(.32+.68*Math.pow(Math.abs(Math.sin(i*2.79+1)),5)),r=l.r*(1.025+(.17+.45*top)*spike*(.55+.45*p.ring));points.push([l.x+Math.cos(a)*r,l.y+Math.sin(a)*r]);}return points;}
 function oldelectricDischarge(w,h,s,t,side,vertical){
 const {u}=electricLayout(w,h),q=electricPulse(s),out=[],arm=(side<0?0:2)+(vertical<0?0:1),n=144;
 for(let i=0;i<=n;i++){
  const f=i/n,[x,y]=electricCable(w,h,side,vertical,f),a=electricCable(w,h,side,vertical,Math.max(0,f-.004)),b=electricCable(w,h,side,vertical,Math.min(1,f+.004)),dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
  const packet=electricPacket(f,t,arm),band=clamp(Number(s.bands?.[arm*16+Math.min(15,Math.floor(f*16))])||0);
  const flicker=.73+.27*stageNoise(f*18,t*28,2940+arm),edge=Math.min(1,f*22,(1-f)*22);
  // Irregular multi-scale ionization channel, without a sine-wave-shaped outline.
  const rough=(stageNoise(f*37,t*18,2950+arm)-.5)*1.25+(stageNoise(i,t*34,2960+arm)-.5)*.85+(stageNoise(f*11,t*8,2970+arm)-.5)*.65;
  const brightness=clamp(q.arc*(.045+.86*packet+.12*band)*flicker);
  const jitter=u*(.004+.019*q.arc)*rough*edge*(.28+.72*packet);
  out.push({x:x+nx*jitter,y:y+ny*jitter,brightness,f,nx,ny,tx:dx/len,ty:dy/len,packet});
 }
 return out;
}
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900],[1920,1080],[1280,720]])for(let k=0;k<66;k++){
  const s=emptySignal();for(let j=0;j<64;j++)s.bands[j]=k===0?0:k===1?1:+(j===k-2);s.bass=k%11/10;s.onset=k%9/8;s.beat=k%5/4;
  assert.deepEqual(electricSpectrum(w,h,s),oldelectricSpectrum(w,h,s));
  for(const side of [-1,1])for(const vertical of [-1,1]){const t=[0,.03,2.7,21600][k%4];assert.deepEqual(electricDischarge(w,h,s,t,side,vertical),oldelectricDischarge(w,h,s,t,side,vertical));}
 }
 console.log('Electric exact spectrum and four-arm geometry regression PASS');
}

// Exact regressions for shared water boundaries and independent musical scenes.
{
 const {clamp,moonlitPhotoRows,moonlitResonanceLayout,moonlitResonanceBands,moonlitResonanceBars,moonlitResonanceBandAt,moonlitResonanceHeight,alpineResonanceLayout,alpineResonanceBands,alpineResonancePoint,alpineResonanceSpectrum,digitalFloorLayout,digitalFloorDrive,silverOrbitLayout,silverOrbitBars,darkWatersLayout,darkWatersSpectrum}=await import('../web/engine.js');
 function stageHash(x,y,seed){let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1442695041);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
 function oldmoonlitPhotoRows(l,t,tile=256){
 const n=160,span=l.h-l.hy,rows=[];
 const curve=f=>.06+.88*Math.pow(f,.62)+Math.sin(Math.PI*f)*(.018*Math.sin(t*.9-f*8.5)+.008*Math.sin(t*1.6+f*13));
 for(let i=0;i<n;i++){
  const f=(i+.5)/n,phase=t*1.15-f*11.6,env=Math.sin(Math.PI*f);
  const sy=tile*curve(i/n),sh=tile*(curve((i+1)/n)-curve(i/n))+.35;
  const sw=tile*(.94-.29*Math.pow(f,.70));
  const sx=(tile-sw)*.5+tile*(.005+.022*f)*Math.sin(t*.38+f*5.6)+tile*.003*Math.sin(phase);
  const y=l.hy+span*i/n,dy=span/n+.45;
  const shift=l.u*(.002+.013*f)*Math.sin(phase*.8+t*.2);
  const width=Math.min(l.w*.64,l.u*(.28+.25*f));
  rows.push({f,sx,sw,sy,sh,y,dy,shift,width,alpha:.72+.14*Math.sin(phase)*env});
 }return rows;
}
function oldmoonlitResonanceBands(s){
 const b=Array.from({length:64},(_,i)=>clamp(Number(s.bands?.[i])||0));
 return b.map((v,i)=>{
  const prev=b[Math.max(0,i-1)],next=b[Math.min(63,i+1)],local=(v*2+prev+next)/4,peak=Math.max(0,v-(prev+next)*.5);
  return clamp(Math.pow(.69*local+.31*peak,.91)*(.46+.54*Math.exp(-i/32))*1.08);
 });
}
function oldmoonlitResonanceBars(w,h,s,t){
 const l=moonlitResonanceLayout(w,h),values=oldmoonlitResonanceBands(s),out=[];
 const bass=clamp(Number(s.bass)||0),sub=clamp(Number(s.sub)||0),mid=clamp(Number(s.mid)||0),onset=clamp(Number(s.onset)||0),beat=clamp(Number(s.beat)||0);
 // Competing frequency lobes, not a fixed brightest bar or a scripted beat.
 const frontGain=.31+.69*clamp(.60*bass+.35*sub+.27*beat);
 const rearGain=.38+.62*clamp(.60*mid+.44*onset+.25*bass);
 for(let arc=0;arc<2;arc++)for(let i=0;i<64;i++){
  const angle=(arc===0?Math.PI:0)+(i+.5)/64*Math.PI+.080*Math.sin(t*.43+(arc?1.8:.2));
  const band=moonlitResonanceBandAt(i,arc===0?17:44),depth=(Math.sin(angle)+1)/2;
  const x=l.cx+l.rx*Math.cos(angle),y=l.cy+l.ry*Math.sin(angle);
  const water=moonlitResonanceHeight((x-l.cx)/l.rx*2.5,3.5-depth*1.5,t),v=values[band];
  const secondary=arc===1?Math.exp(-Math.pow((i-14)/7,2))*.34:Math.exp(-Math.pow((i-55)/8,2))*.15;
  const high=clamp(Number(s.high)||0),range=band<24?0:band<45?mid:high;
  const gain=arc===1?frontGain:rearGain;
  const support=band<24?0:.055+.28*range;
  const level=clamp(v*(gain+(1-gain)*support)+secondary*values[band]*mid);
  const height=level*l.u*(arc===1?.172:.156)*(.78+.22*depth),baseline=y+water*l.u*.0020;
  out.push({arc,band,x,y:baseline,height,width:Math.max(.64,l.u*(.00105+.0019*depth)),depth,level});
 }return out.sort((a,b)=>a.depth-b.depth);
}
function oldalpineResonanceSpectrum(l,s,t,ring){
 const a=alpineResonanceBands(s),n=[356,256,180][ring],out=[];
 // Bright sectors stay mainly upper-right, upper-left, bottom and left.
 // Their strength follows separate frequency groups; the deformation evolves
 // independently and only drifts the light along the contour locally.
 const centers=[[5.30,4.05,1.39,2.93,5.91],[.85,4.38,1.55,2.90,5.60],[5.15,4.52,2.28,3.06,.92]][ring],gains=[1,.92,.74,.70,.88];
 for(let i=0;i<n;i++){
  const q=i/n*Math.PI*2,p=alpineResonancePoint(l,s,t,ring,q,a),prev=alpineResonancePoint(l,s,t,ring,q-.003,a),next=alpineResonancePoint(l,s,t,ring,q+.003,a);
  const dx=next.x-prev.x,dy=next.y-prev.y,len=Math.hypot(dx,dy)||1,nx=dy/len,ny=-dx/len;
  let local=0;
  for(let k=0;k<5;k++){
   const center=centers[k]+.17*Math.sin(t*.76+k*1.9+ring*.65)+ring*.13;
   const dist=Math.atan2(Math.sin(q-center),Math.cos(q-center));
   const strength=a.groups[k]*gains[k]*(.64+.36*a.bass+.35*a.attack);
   // A broad shoulder and a narrow bright crest follow the same frequency
   // group; the glow cannot travel independently of the actual bars.
   const width=.017+.010*(k%2),crest=Math.exp(-dist*dist/width),shoulder=Math.exp(-dist*dist/(width*3.2));
   local=Math.max(local,(.77*crest+.23*shoulder)*strength);
  }
  // Shared envelope comes only from measured bands, preserving silence and local accents.
  const level=clamp(.30*p.v+.16*a.bed+.54*local),peak=Math.pow(level,.92),base=l.u*[.0054,.0025,.0019][ring];
  const height=base+l.u*[.120,.059,.041][ring]*peak*(.76+.16*a.bass+.13*a.attack);
  out.push({x:p.x,y:p.y,nx,ny,height,level,base,ring,angle:q});
 }return out;
}

function oldsilverOrbitBars(w,h,s){
 const l=silverOrbitLayout(w,h),a=[],levels=[];
 for(let i=0;i<32;i++){
  const a0=clamp(Number(s.bands?.[i*2])||0),a1=clamp(Number(s.bands?.[i*2+1])||0);
  levels.push(.91*Math.max(a0,a1)+.09*(a0+a1)/2);
 }
 for(const near of [false,true])for(let i=0;i<32;i++){
  const angle=Math.PI*(i+.5)/32,depth=Math.sin(angle),theta=near?Math.PI-angle:Math.PI+angle,v=levels[i];
  let bed=0,n=0;for(let j=Math.max(0,i-4);j<=Math.min(31,i+4);j++)if(Math.abs(j-i)>=2){bed+=levels[j];n++;}
  bed/=Math.max(1,n);
  const focus=.065+.935*Math.pow(clamp((v-bed)/Math.max(.12,v)),.86),power=Math.pow(v,1.45)*focus;
  const scale=near?.27+.73*depth:.26+.43*depth,base=l.barCy+l.barRy*Math.sin(theta);
  const width=l.u*.020*scale,height=Math.min(base-h*.23,Math.max(width*.58,l.u*(.010+.75*power)*scale));
  a.push({index:(near?32:0)+i,lo:i*2,hi:i*2+2,x:l.cx+l.rx*.846*Math.cos(theta),y:base,height,width,depth:near?depth:-depth,near,power,v});
 }
 return a;
}
function olddarkWatersSpectrum(w,h,s){
 const l=darkWatersLayout(w,h);
 return Array.from({length:64},(_,i)=>{const f=i/63,v=clamp(Number(s.bands?.[i])||0),env=.22+.78*Math.pow(Math.abs(Math.cos(i*1.73)),5),peak=Math.pow(v,1.62);
 return {x:w*(.135+.73*f),y:l.hy-h*.010,height:h*.126*peak*env,width:Math.max(.85,l.u*.0021)};});
}
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){
  const l=moonlitResonanceLayout(w,h);for(const t of [0,.016,1.2,7.6,21600,-1])for(const tile of [128,256,512,1024])assert.deepEqual(moonlitPhotoRows(l,t,tile),oldmoonlitPhotoRows(l,t,tile));
  for(let i=0;i<66;i++){
   const s=emptySignal(),t=[0,.016,1.2,7.6,21600,-1][i%6];for(let j=0;j<64;j++)s.bands[j]=i===0?0:i===1?1:+(j===i-2);s.bass=i%11/10;s.onset=i%7/6;s.beat=i%5/4;s.mid=i%13/12;s.high=i%17/16;
   assert.deepEqual(moonlitResonanceBands(s),oldmoonlitResonanceBands(s));assert.deepEqual(moonlitResonanceBars(w,h,s,t),oldmoonlitResonanceBars(w,h,s,t));
   for(let ring=0;ring<3;ring++){const a=alpineResonanceLayout(w,h);assert.deepEqual(alpineResonanceSpectrum(a,s,t,ring),oldalpineResonanceSpectrum(a,s,t,ring));}
   assert.deepEqual(silverOrbitBars(w,h,s),oldsilverOrbitBars(w,h,s));assert.deepEqual(darkWatersSpectrum(w,h,s),olddarkWatersSpectrum(w,h,s));
   const d=digitalFloorLayout(w,h),a=digitalFloorDrive(s,t,d);assert.deepEqual(a,digitalFloorDrive(s,t,d));assert(a.bars.every(b=>Number.isFinite(b.height)&&b.height>=2*d.k&&b.height<=d.amp));
  }
 }
 console.log('Water, alpine, digital floor, silver orbit and dark waters exact regression PASS');
}

// Preserve exact water boundaries and shared symmetric/music envelopes.
{
 const {clamp,avatarSpectrumBars,avatarSpectrumLayout,avatarSpectrumAmplitude,prismWaterRows,prismLayout,nightDriveWave,nightDriveAudio,moonDriftSpectrum,midnightLyricsWave,neonHexSpectrum,miamiNeonBars,miamiLayout,miamiShoreline}=await import('../web/engine.js');
 function oldavatarSpectrumBars(w,h,r,s,peak){
 const count=w<h?96:144;
 return avatarSpectrumLayout(w,h,r).map(arm=>({...arm,bars:Array.from({length:count},(_,i)=>{
  const f=i/(count-1),x=arm.inner+(arm.edge-arm.inner)*f;
  return {x,f,a:avatarSpectrumAmplitude(s,f,peak)};
 })}));
}
function oldprismWaterRows(w,h,t,level=0){
 const {hy}=prismLayout(w,h),depth=h-hy,n=76,rows=[];
 const pos=i=>depth*(.23*i/n+.77*Math.pow(i/n,1.68));
 const source=y=>hy-Math.min(hy-.5,y*(.79+.32*y/depth));
 for(let i=0;i<n;i++){
  const y0=pos(i),y1=pos(i+1),f=(y0+y1)*.5/depth,sy=source(y1),sh=source(y0)-sy;
  const phase=f*62-t*2.15,phase2=f*139+t*3.1,phase3=f*221-t*1.43;
  const wave=.56*Math.sin(phase)+.29*Math.sin(phase2)+.15*Math.sin(phase3);
  const crest=.5+.5*Math.cos(phase+.46*Math.sin(phase2));
  rows.push({y:hy+y0,h:y1-y0,sy,sh,shift:w*(.0004+.024*Math.pow(f,1.12))*wave,spread:1+.08*f,alpha:Math.exp(-1.65*f)*(.37+.61*Math.pow(crest,.82)),blur:.12+f*1.6,f,phase,phase2,phase3});
 }
 return rows;
}
function oldnightDriveWave(s,t){
 const a=nightDriveAudio(s),wave=s.wave||[],points=[];
 for(let i=0;i<128;i++){
  const k=Math.min(63,Math.floor(i/2)),j=(k+1)%64,q=(i%2)*.5,v=Number(wave[k])||0,v2=Number(wave[j])||0;
  const envelope=.045+.955*Math.exp(-k/9.7),amp=(.86*a.bands[k]+.14*a.energy)*envelope;
  // Raw waveform plus alternating spectral lobes, zero in silence, no decorative random amplitude.
  points.push({x:i/127,y:clamp((v+(v2-v)*q)*.46*envelope+(i%2?1:-1)*amp*.83,-1,1)});
 }return points;
}
function oldmoonDriftSpectrum(s){
 const b=Array.from({length:64},(_,i)=>clamp(Number(s.bands?.[i])||0));
 const peaks=b.map((v,i)=>{const n=((b[Math.max(0,i-2)]+b[Math.max(0,i-1)]+b[Math.min(63,i+1)]+b[Math.min(63,i+2)])/4);return (.045*v+.955*Math.max(0,v-n))*(.075+.925*Math.exp(-i/16));});
 const points=[{x:0,y:0}];
 for(let i=0;i<64;i++){const x=(i+.5)/64,amp=peaks[i],prev=peaks[Math.max(0,i-1)],next=peaks[Math.min(63,i+1)];points.push({x:(i+.08)/64,y:.18*prev+.12*amp},{x,y:amp},{x:(i+.92)/64,y:.18*next+.12*amp});}
 points.push({x:1,y:0});return points;
}
function oldmidnightLyricsWave(s,layer=0){
 const b=Array.from({length:64},(_,i)=>clamp(Number(s.bands?.[i])||0)),raw=s.wave||[],out=[],n=128;
 const beat=clamp(.46*(s.onset||0)+.44*(s.bass||0)+.20*(s.beat||0)),gate=.13+.87*beat;
 for(let i=0;i<n;i++){
  const k=Math.min(63,Math.floor(i/2)),v=b[k],near=(b[Math.max(0,k-1)]+b[Math.min(63,k+1)])*.5,edge=Math.sin(Math.PI*i/(n-1))**.85;
  const a=.018*v+.38*Math.max(0,v-near),r=clamp(Number(raw[k])||0,-1,1),local=Math.exp(-Math.pow((i/(n-1)-.29)/.22,2));
  const y=edge*(a*(i%2?1:-1)*.26+r*(.12+.15*beat))*(.40+.60*local)*gate;
  out.push({x:i/(n-1),y:layer===0?y:y*(.64+layer*.12)-edge*local*beat*layer*.084});
 }return out;
}
function oldneonHexSpectrum(s,t){
 const bands=Array.from({length:64},(_,i)=>clamp(Number(s.bands?.[i])||0));
 const pulse=clamp(.58*(s.onset||0)+.42*(s.beat||0)),bass=clamp(.65*(s.bass||0)+.35*(s.sub||0));
 const groups=Array.from({length:16},(_,i)=>{const b=bands.slice(i*4,i*4+4);return .70*Math.max(...b)+.30*b.reduce((a,v)=>a+v,0)/4;});
 const ribs=[];
 for(let j=0;j<11;j++){
  const u=j/10,x=155*Math.pow(3.8,u),z=clamp((x-130)/430),spread=18+.35*x,rows=[];
  const wave=s.neonHexHistory?.length===11?clamp(s.neonHexHistory[j]||0):clamp(pulse*(.58+.42*bass));
  for(let i=0;i<32;i++){
   const v=groups[Math.min(i,31-i)],a=Math.abs(2*i-31)/31,lobe=.46+.54*Math.exp(-Math.pow((a-.48)/.34,2));
   rows.push({v:clamp(.70*Math.pow(v,.76)*(.65+.35*lobe)+(.08*bass+.36*wave)*lobe),dy:(2*i-31)/31*spread});
  }ribs.push({z,x,spread,rows,wave});
 }return {pulse,bass,ribs,energy:clamp(.53*(s.energy||0)+.22*bass+.25*pulse)};
}
function oldmiamiNeonBars(w,h,s){
 const {hy}=miamiLayout(w,h),u=Math.min(w,h),shore=miamiShoreline(w,h,s),n=192,left=w*.045,span=w*.91,step=span/n;
 return Array.from({length:n},(_,i)=>{
  const f=(i+.5)/n,q=f*63,k=Math.floor(q),a=q-k,e=a*a*(3-2*a);
  const v=shore[k].v*(1-e)+shore[Math.min(63,k+1)].v*e;
  const gain=.72+.28*Math.sin(Math.PI*f);
  return {x:left+i*step,y:hy-u*.075*v*gain,base:hy,v,width:step*.53,f};
 });
}
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){
  for(const t of [0,.016,1.2,7.6,21600,-1])assert.deepEqual(prismWaterRows(w,h,t),oldprismWaterRows(w,h,t));
  for(let i=0;i<66;i++){
   const s=emptySignal(),t=[0,.016,1.2,7.6,21600,-1][i%6];for(let j=0;j<64;j++){s.bands[j]=i===0?0:i===1?1:+(j===i-2);s.wave[j]=i===0?0:Math.sin(i*2.3+j*.9);}s.bass=i%11/10;s.onset=i%7/6;s.beat=i%5/4;s.energy=i%19/18;
   assert.deepEqual(avatarSpectrumBars(w,h,Math.min(w,h)*.18,s,100),oldavatarSpectrumBars(w,h,Math.min(w,h)*.18,s,100));assert.deepEqual(miamiNeonBars(w,h,s),oldmiamiNeonBars(w,h,s));
   {const a=nightDriveWave(s,t),b=oldnightDriveWave(s,t);for(let j=0;j<a.length;j++){assert.equal(a[j].x,b[j].x);if(Math.floor(j/2)<=23||!s.bands[Math.floor(j/2)])assert.deepEqual(a[j],b[j]);else assert(Math.abs(a[j].y)>=Math.abs(b[j].y));}}assert.deepEqual(moonDriftSpectrum(s),oldmoonDriftSpectrum(s));for(let k=0;k<4;k++)assert.deepEqual(midnightLyricsWave(s,k),oldmidnightLyricsWave(s,k));
   assert.deepEqual(neonHexSpectrum(s,t),oldneonHexSpectrum(s,t));s.neonHexHistory=Array.from({length:11},(_,k)=>.5+.5*Math.sin(i+k));assert.deepEqual(neonHexSpectrum(s,t),oldneonHexSpectrum(s,t));
  }
 }
 console.log('Prism water, avatar, Miami, night waves and Neon Hex exact regression PASS');
}

// Exact regression for bounded reusable particle seeds and peak selection.
{
 const {clamp,reactionValue,particlePositions,prismLayout,prismHue,prismBars,prismBeams,snowForestLayout,snowForestSpectrum,whiteReliefLayout,whiteReliefBars}=await import('../web/engine.js');
 function rnd(i){let v=Math.sin(i*127.1+311.7)*43758.5453;return v-Math.floor(v);}
 function oldparticlePositions(s,t,w,h,o,count){
 const speed=o.speed??.04,angle=o.angle??-Math.PI/2,seed=o.seed??0;
 const amount=o.response?clamp(reactionValue(o.response,s)*(o.response.gain??1)):0;
 const span=Math.min(w,h),size=o.size??.003,spread=o.spread??.4;
 const wrap=v=>v-Math.floor(v);
 const out=[];
 for(let i=0;i<count;i++){
  const k=i+seed*181,heading=angle+(rnd(k+101)-.5)*spread;
  const travel=t*speed*span*(.65+.7*rnd(k+73));
  // A bounded oscillating offset reacts to sound, without integrating frame history.
  const pulse=amount*(o.travel??.035)*span;
  const x=wrap(rnd(k+1)+(travel+pulse)*Math.cos(heading)/w)*w;
  const y=wrap(rnd(k+2)+(travel+pulse)*Math.sin(heading)/h)*h;
  const r=Math.max(.25,size*span*(.65+.7*rnd(k+9))*(1+(o.sizeGain??1)*amount));
  const alpha=clamp((o.opacity??.4)*(.65+.35*rnd(k+31))+(o.opacityGain??.45)*amount);
  out.push({x,y,r,alpha,heading});
 }
 return out;
}
function oldprismBars(s,w,h){
 const l=prismLayout(w,h),step=(l.right-l.left)/(l.count-1),out=[];
 for(let i=0;i<l.count;i++){
  const f=i/(l.count-1),p=f*63,j=Math.floor(p),k=p-j;
  const a=clamp(Number(s.bands?.[j])||0),b=clamp(Number(s.bands?.[Math.min(63,j+1)])||0),v=a+(b-a)*k;
  const low=clamp(.65*(s.bass||0)+.35*(s.sub||0));
  const taper=.055+.945*Math.exp(-f*5.9),mid=.57*Math.exp(-Math.pow((f-.615)/.068,2)),gain=clamp(taper+mid,.09,1);
  const before=clamp(Number(s.bands?.[Math.max(0,j-1)])||0),after=clamp(Number(s.bands?.[Math.min(63,j+2)])||0);
  const prominence=Math.max(0,v-(before+after)*.5),local=Math.pow(v,1.9)*gain,attack=Math.pow(v,1.25)*Math.exp(-f*22)*low*.22;
  const level=clamp(local+attack+Math.pow(prominence,1.4)*(.22+.53*Math.exp(-Math.pow((f-.615)/.08,2)))),height=level*l.reach;
  out.push({x:l.left+i*step,y:l.hy-height,height,level,hue:prismHue(f),width:step*.31});
 }
 return out;
}
function oldprismBeams(bars,w,h){
 const zones=[[0,.15,-1],[.15,.43,-1],[.43,.52,-1],[.52,.77,1],[.77,1.001,1]],out=[];
 for(const [lo,hi,side] of zones){
  const candidates=bars.map((b,i)=>({b,i,f:i/(bars.length-1)})).filter(x=>x.f>=lo&&x.f<hi&&x.b.level>.025).sort((a,b)=>b.b.level-a.b.level||a.i-b.i);
  const top=candidates[0];if(!top)continue;
  const chosen=[top],second=candidates.find(x=>Math.abs(x.i-top.i)>=5&&x.b.level>top.b.level*.72);if(second)chosen.push(second);
  for(let k=0;k<chosen.length;k++){
   const {b}=chosen[k],outer=side<0?Math.max(0,b.x-w*(.22+.28*b.level)):Math.min(w,b.x+w*(.22+.28*b.level));
   const reach=Math.abs(outer-b.x),tipY=Math.max(0,b.y-reach*(.27+.62*b.level));
   out.push({x:b.x,y:b.y,outer,tipY,base:b.y+b.height,hue:b.hue,level:b.level,alpha:(k?.54:1)*(.07+.29*b.level)});
  }
 }
 return out;
}
function oldsnowForestSpectrum(w,h,s){
 const b=snowForestLayout(w,h).spectrum,out=[];
 for(let i=0;i<64;i++){
  const f=i/63,v=clamp(Number(s.bands?.[i])||0);
  const left=Math.exp(-Math.pow((f-.055)/.069,2)),mid=Math.exp(-Math.pow((f-.30)/.065,2)),mid2=Math.exp(-Math.pow((f-.59)/.064,2)),tail=Math.exp(-Math.pow((f-.86)/.071,2));
  const weight=.09+.78*left+.36*mid+.26*mid2+.20*tail;
  out.push({x:b.x-b.w/2+b.w*f,y:b.y,height:b.amp*Math.pow(v,1.45)*weight,width:b.w/64*.40});
 }return out;
}
function oldwhiteReliefBars(w,h,s){
 const l=whiteReliefLayout(w,h),out=[],n=60,levels=[];
 for(let i=0;i<n;i++){
  const lo=Math.floor(i*64/n),hi=Math.floor((i+1)*64/n);let peak=0,sum=0;
  for(let j=lo;j<hi;j++){const a=clamp(Number(s.bands?.[j])||0);peak=Math.max(peak,a);sum+=a;}
  levels.push({lo,hi,v:.90*peak+.10*sum/(hi-lo)});
 }
 for(let i=0;i<n;i++){
  const f=i/(n-1),{lo,hi,v}=levels[i];let bed=0,count=0;
  // Compare with surrounding spectral bed outside the immediate peak.
  // Keep a positive response for every input; no synthetic audio or timed peaks.
  for(let j=Math.max(0,i-5);j<=Math.min(n-1,i+5);j++)if(Math.abs(i-j)>=2){bed+=levels[j].v;count++;}
  bed/=Math.max(1,count);const contrast=clamp((v-bed)/Math.max(.12,v)),focus=.15+.85*Math.pow(contrast,.95);
  const low=Math.exp(-Math.pow((f-.052)/.062,2)),mid=.76*Math.exp(-Math.pow((f-.355)/.064,2)),upper=.62*Math.exp(-Math.pow((f-.475)/.067,2));
  const weight=.42+.58*Math.max(low,mid,upper);
  // Preserve moderate frequencies and accent only energy actually present.
  const attack=clamp(.62*(Number(s.onset)||0)+.38*(Number(s.beat)||0));
  const accent=1+.24*attack*(.25+.75*Math.max(low,mid,upper));
  const height=h*(.006+.754*clamp(Math.pow(v,1.58)*weight*focus*accent));
  out.push({x:l.left+(l.right-l.left)*f,y:l.baseline,height,width:Math.max(.85,l.u*.0034),lo,hi,value:v,contrast});
 }return out;
}
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]])for(let i=0;i<66;i++){
  const s=emptySignal();for(let j=0;j<64;j++)s.bands[j]=i===0?0:i===1?1:+(j===i-2);s.bass=i%11/10;s.onset=i%7/6;s.beat=i%5/4;
  {const a=prismBars(s,w,h),b=oldprismBars(s,w,h);for(let j=0;j<a.length;j++){assert.equal(a[j].x,b[j].x);assert.equal(a[j].width,b[j].width);assert.equal(a[j].hue,b[j].hue);if(j*63/(a.length-1)<=23)assert.deepEqual(a[j],b[j]);else assert(a[j].height>=b[j].height);}}const b=prismBars(s,w,h);assert.deepEqual(prismBeams(b,w,h),oldprismBeams(b,w,h));{const a=snowForestSpectrum(w,h,s),b=oldsnowForestSpectrum(w,h,s);for(let j=0;j<a.length;j++){assert.equal(a[j].x,b[j].x);assert.equal(a[j].y,b[j].y);assert.equal(a[j].width,b[j].width);if(j<=23||!s.bands[j])assert.deepEqual(a[j],b[j]);else assert(a[j].height>b[j].height);}}assert.deepEqual(whiteReliefBars(w,h,s),oldwhiteReliefBars(w,h,s));
  const o={seed:i%21,angle:-1.4,spread:.6,speed:.08,size:.004,response:{source:'bass',gain:.9},travel:.04,opacity:.6},t=[0,.016,1.2,7.6,21600,-1][i%6];for(const n of [1,40,180,12,181])assert.deepEqual(particlePositions(s,t,w,h,o,n),oldparticlePositions(s,t,w,h,o,n));
 }
 const tied=Array.from({length:72},(_,i)=>({x:i*3,y:i%7,height:2,hue:i,level:.5}));assert.deepEqual(prismBeams(tied,1280,720),oldprismBeams(tied,1280,720));
 console.log('Particle seed cache, Prism peaks, Snow Forest and White Relief exact regression PASS');
}

// Exact projection for all camera modes, including frame and clip boundaries.
{
 const {moonDriftCamera,moonDriftProjection,moonDriftLayout,midnightLyricsCamera,midnightLyricsProject}=await import('../web/engine.js');
 function oldmoonDriftProjection(camera,p){
 const [x,y,z]=p,sy=Math.sin(camera.yaw),cy=Math.cos(camera.yaw),sp=Math.sin(camera.pitch),cp=Math.cos(camera.pitch),yy=y-.68,forward=x*sy+z*cy,depth=8.6-forward*cp-yy*sp;
 if(depth<.35)return null;
 const px=(z*sy-x*cy)/depth,py=-(yy*cp-forward*sp)/depth,roll=camera.mode==='top'?-.34:0,cr=Math.cos(roll),sr=Math.sin(roll);return [px*cr-py*sr,px*sr+py*cr,depth];
}
 function oldmidnightLyricsProject(cam,p){
 const [x,y,z]=p,sy=Math.sin(cam.yaw),cy=Math.cos(cam.yaw),sp=Math.sin(cam.pitch),cp=Math.cos(cam.pitch),yy=y-.73,d=x*sy+z*cy,depth=8.8-d*cp-yy*sp;
 if(depth<=.4)return null;const px=(z*sy-x*cy)/depth,py=-(yy*cp-d*sp)/depth,roll=cam.roll||0,cr=Math.cos(roll),sr=Math.sin(roll);return [px*cr-py*sr,px*sr+py*cr,depth];
}
 for(const t of [0,.016,1.2,7.6,15,21,30,42,55,60,90,120,21600,-1]){
  const a=moonDriftCamera(t),b=midnightLyricsCamera(t);
  for(let x=-2;x<=2;x+=.5)for(let y=0;y<=2;y+=.5)for(let z=-3;z<=3;z+=.5){const p=[x,y,z];assert.deepEqual(moonDriftProjection(a,p),oldmoonDriftProjection(a,p));assert.deepEqual(midnightLyricsProject(b,p),oldmidnightLyricsProject(b,p));}
  for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){const l=moonDriftLayout(w,h,t),p=l.project([0,.4,1.36]);assert(p.every(Number.isFinite));}
 }
 console.log('Exact car camera projection regression PASS');
}

// Preserve causal history, Float32 accumulation and editable color results.
{
 const {clamp,NIGHT_DRIVE_TAIL_HISTORY,nightDriveTailLevelsAt,neonHexPulseHistory,reactionColor,reactionValue}=await import('../web/engine.js');
 const nightDriveTailRows=[
 {lo:45,hi:64,attack:.90,release:.58,gamma:.82,glow:.95},
 {lo:24,hi:45,attack:.61,release:.30,gamma:.96,glow:1},
 {lo:0,hi:24,attack:.76,release:.16,gamma:1.10,glow:1.12}
];

 function oldnightDriveTailTargets(bands,offset=0,sub=0,bass=0,mid=0,high=0){
 const out=[];
 const groups=[high,mid,Math.max(sub,bass)];
 for(const side of [-1,1])for(let row=0;row<3;row++){
  const d=nightDriveTailRows[row];let peak=0,sum=0,weight=0;
  for(let i=d.lo;i<d.hi;i++){
   const v=clamp(Number(bands?.[offset+i])||0),position=(i-d.lo+.5)/(d.hi-d.lo);
   const w=.55+.45*(side<0?1-position:position);
   peak=Math.max(peak,v*w);sum+=v*w;weight+=w;
  }
  // Group signal comes from the same frequency range; no beat/onset injection into unrelated rows.
  const group=clamp(Number(groups[row])||0);
  const raw=clamp(1.16*(.67*peak+.23*sum/weight+.10*group));
  out.push(raw<.012?0:Math.pow(raw,d.gamma));
 }
 return out;
}
 function oldnightDriveTailLevelsAt(data,t,previous=null){
 const levels=[0,0,0,0,0,0];
 if(!data?.frames||!data.n||data.stride<68)return levels;
 const frame=clamp(Math.round(t*60),0,data.n-1);
 for(let i=frame-NIGHT_DRIVE_TAIL_HISTORY+1;i<=frame;i++){
  const d=i<0?previous:data,j=i<0?(previous?.n||0)+i:i;
  if(!d?.frames||j<0||j>=d.n)continue;
  const off=j*d.stride,a=d.frames;
  const target=oldnightDriveTailTargets(a,off,a[off+64],a[off+65],a[off+66],a[off+67]);
  for(let k=0;k<6;k++){const row=nightDriveTailRows[k%3],rate=target[k]>levels[k]?row.attack:row.release;levels[k]+=(target[k]-levels[k])*rate;}
 }
 return levels.map(v=>v<.012?0:clamp(v));
}
 function oldneonHexPulseHistory(data,t){
 const out=new Float32Array(11);
 if(!data?.frames||!(data.n>0)||!(data.stride>=71)||!Number.isFinite(t)||t<0)return out;
 const now=Math.min(data.n-1,Math.floor(t*60+1e-7)),a=data.frames;
 for(let j=0;j<11;j++)for(let q=0;q<7;q++){
  const frame=now-j*3-q;if(frame<0||frame>=data.n)continue;
  const o=frame*data.stride,hit=clamp(.60*(a[o+69]||0)+.40*(a[o+70]||0)),bass=clamp(.70*(a[o+65]||0)+.30*(a[o+64]||0));
  out[j]=Math.max(out[j],clamp((hit-.12)/.88)*(.58+.42*bass)*Math.exp(-q*.25));
 }return out;
}
 function oldreactionColor(base,rule,s){
 if(!rule)return base;
 const parse=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
 const a=parse(rule.from),b=parse(rule.to),v=clamp(reactionValue(rule,s)*(rule.gain??1));
 return '#'+a.map((x,i)=>Math.round(x+(b[i]-x)*v).toString(16).padStart(2,'0')).join('');
}
 const make=(n,offset,mode)=>{const stride=71,frames=new Float32Array(n*stride);for(let i=0;i<n;i++)for(let j=0;j<stride;j++)frames[i*stride+j]=mode===0?0:mode===1?1:mode===2?+(j===(i+offset)%64):.5+.5*Math.sin((i+offset)*.13+j*1.73);return {n,stride,frames,frameOffset:offset};};
 for(const mode of [0,1,2,3]){const prev=make(600,0,mode),data=make(600,600,mode);for(let i=0;i<600;i++){assert.deepEqual(nightDriveTailLevelsAt(data,i/60,prev),oldnightDriveTailLevelsAt(data,i/60,prev));assert.deepEqual(neonHexPulseHistory(data,i/60),oldneonHexPulseHistory(data,i/60));}}
 const s=emptySignal();s.bands.fill(.6);for(let i=0;i<150;i++){const r={from:'#'+(i*12345%16777216).toString(16).padStart(6,'0'),to:'#'+(i*54321%16777216).toString(16).padStart(6,'0'),channel:'band',band:[0,31],gain:1.1};assert.equal(reactionColor('#fff',r,s),oldreactionColor('#fff',r,s));}
 console.log('Exact causal audio history and editable color regression PASS');
}

// Exact original wave, reflection and spectrum formulas.
{
 const {clamp,paperDrive,interpolatedWave,paperWavePoints,lakeLayout,lakeWave,lakeReflectionRows,christmasLayout,christmasBars,turbineSpectrum}=await import('../web/engine.js');
function old_paperWavePoints(s,b,t){
 const q=paperDrive(s),n=128;
 return Array.from({length:n},(_,i)=>{
  const f=i/(n-1),a=interpolatedWave(s,f),idx=Math.min(63,Math.floor(f*64)),band=clamp(s.bands?.[idx]||0);
  const env=.07+.93*Math.exp(-f*8.2),burst=Math.exp(-Math.pow((f-.095)/.077,2));
  const tail=Math.pow(Math.abs(Math.sin(f*23.5+1.2)),15)*band*.11*(.4+.6*q.energy);
  const v=env*(a*(.34+.36*q.body)+Math.sin(i*2.37+t*14)*band*.16)+burst*q.hit*(.48*Math.sin(i*2.73)+.32*Math.sin(i*1.43))+tail*Math.sin(i*2.13);
  return [b.x+f*b.w,b.y+b.h*clamp(v,-1,1)];
 });
}
function old_lakeWave(s,w,h){const b=lakeLayout(w,h).wave,out=[],n=128,bass=clamp(.72*(s.bass||0)+.28*(s.sub||0)),attack=clamp(.7*(s.onset||0)+.4*(s.beat||0));for(let i=0;i<n;i++){const f=i/(n-1),k=f*63,j=Math.floor(k),d=k-j,raw=(Number(s.wave?.[j])||0)*(1-d)+(Number(s.wave?.[Math.min(j+1,63)])||0)*d,band=clamp((Number(s.bands?.[j])||0)*(1-d)+(Number(s.bands?.[Math.min(j+1,63)])||0)*d),env=Math.pow(Math.max(0,Math.sin(f*Math.PI)),1.2),peak=Math.exp(-Math.pow((f-.615)/.044,2)),point=Math.pow(Math.abs(Math.sin(i*2.17)),5),v=clamp(env*(Math.pow(Math.min(1,Math.abs(raw)),2)*(.035+.15*bass)+Math.pow(band,2)*.075+peak*attack*(.09+.83*point)));out.push([b.x-b.w/2+b.w*f,b.y+b.amp*v]);}return out}
function old_lakeReflectionRows(w,h,t){const hy=lakeLayout(w,h).hy,d=h-hy,n=60,out=[];for(let i=0;i<n;i++){const f=i/n,g=(i+1)/n,y=hy+d*f,dy=d/n,src=hy-d*g*(.98+.42*g),end=hy-d*f*(.98+.42*f),phase=Math.sin(f*23+t*.94)+.23*Math.sin(f*79-t*1.15);out.push({y,dy,src,sh:end-src,shift:w*(.00005+.0017*f)*phase,alpha:(.94-.18*f)*(.96+.035*Math.sin(f*51+t*.85)**2)});}return out}
function old_christmasBars(w,h,s){const l=christmasLayout(w,h),out=[];for(let side=0;side<2;side++)for(let i=0;i<11;i++){const f=(i+.5)/11,x=w*(side===0?.045+.265*f:.69+.265*f),bin=side===0?i:10-i,lo=Math.floor(bin*64/11),hi=Math.floor((bin+1)*64/11),bass=clamp(s.bass||0);let value=0;for(let j=lo;j<hi;j++)value=Math.max(value,clamp(Number(s.bands?.[j])||0));const focus=Math.exp(-Math.pow((f-.50)/.17,2)),peak=Math.pow(value,1.16)*(.16+.84*focus),attack=clamp(Math.max(s.onset||0,s.beat||0));out.push({x,y:l.ground+l.u*.012+l.u*.004*Math.sin(i*1.7+side),height:l.u*(.004+.318*peak*(.68+.24*bass+.08*attack)),lean:l.u*.0035*(side===0?1:-1)});}return out;}
function old_turbineSpectrum(s){return Array.from({length:64},(_,i)=>{const v=clamp(Number(s.bands?.[i])||0);return {i,v,height:.0018+.043*Math.pow(v,1.5)*(.15+.85*Math.exp(-i/15))};});}
const sizes=[[1920,1080],[1080,1920],[1080,1080],[1080,1350],[640,360],[321,719]],times=[0,.01,.77,3.2,59.99,600,21600];const signals=Array.from({length:68},(_,m)=>({...emptySignal(),bands:Float32Array.from({length:64},(_,i)=>m===0?0:m===1?1:m===2?.5+.5*Math.sin(i*.7):m===3?Math.cos(i*.8):+(i===m-4)),wave:Float32Array.from({length:64},(_,i)=>m===0?0:Math.sin(i*.31+m)),bass:m===0?0:(m%7)/6,sub:(m%3)/2,onset:(m%5)/4,beat:(m%4)/3,energy:(m%9)/8,high:(m%8)/7}));signals.push(emptySignal());
for(const s of signals){assert.deepEqual(turbineSpectrum(s),old_turbineSpectrum(s));for(const [w,h] of sizes){{const a=lakeWave(s,w,h),b=old_lakeWave(s,w,h);for(let j=0;j<a.length;j++){assert.equal(a[j][0],b[j][0]);if(j*63/(a.length-1)<=23)assert.deepEqual(a[j],b[j]);else assert(a[j][1]>=b[j][1]);}}assert.deepEqual(christmasBars(w,h,s),old_christmasBars(w,h,s));for(const t of times){const b={x:w*.3,y:h*.6,w:w*.4,h:h*.11};{const a=paperWavePoints(s,b,t),previous=old_paperWavePoints(s,b,t);for(let j=0;j<a.length;j++){assert.equal(a[j][0],previous[j][0]);if(j*63/(a.length-1)<=23||!(s.bands[Math.min(63,Math.floor(j/(a.length-1)*64))]>0))assert.deepEqual(a[j],previous[j]);else assert(Math.abs(a[j][1]-b.y)>=Math.abs(previous[j][1]-b.y)-1e-10);}}}}}for(const [w,h] of sizes)for(const t of times)assert.deepEqual(lakeReflectionRows(w,h,t),old_lakeReflectionRows(w,h,t));
 console.log('Exact static wave, reflection and spectrum plans PASS');
}

// Exact final spectrum optimization regression.
{
const {clamp,blueRockDrive,blueRockTrace,retroLightsDrive,digitalFloorLayout,digitalFloorDrive}=await import('../web/engine.js');

function stageHash(x,y,seed){let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1442695041);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}

function old_blueRockTrace(s,t,n=320){
 const d=blueRockDrive(s),out=[];
 const high=d.bands.slice(54).reduce((a,b)=>a+b,0)/10,low=d.bands.slice(0,7).reduce((a,b)=>a+b,0)/7;
 const lobe=(u,center,width)=>Math.pow(Math.max(0,1-Math.abs(u-center)/width),2);
 for(let i=0;i<n;i++){
  const u=i/(n-1),q=u*63,j=Math.floor(q),v=d.bands[j]*(1-(q-j))+d.bands[Math.min(63,j+1)]*(q-j);
  const envelope=Math.max(v,d.bands[Math.max(0,j-1)]*.46,d.bands[Math.min(63,j+1)]*.46);
  // Keep the fine horizontal line with separately growing lobes, not a solid bar.
  const left=lobe(u,.045,.046),right=lobe(u,.95,.050),secondary=lobe(u,.16,.044);
  const middle=lobe(u,.42,.046)+lobe(u,.63,.040)+lobe(u,.85,.046);
  const fine=.82+.18*Math.abs(Math.sin(i*1.73+t*14)*Math.sin(i*.47-t*8.2));
  const waveform=clamp(Math.abs(Number(s.wave?.[Math.min(63,Math.floor(u*64))])||0));
  const crest=Math.pow(envelope,1.85)*(.18+.38*left+.23*right+.15*secondary+.17*middle);
  const localAttack=d.attack*((.84*left+.35*secondary)*low+.88*right*high+(.15+.28*middle)*envelope);
  const amp=clamp(.105*waveform+crest*fine+localAttack);
  out.push({u,amp});
 }return out;
}
function old_retroLightsDrive(s){
 const bands=Array.from({length:64},(_,i)=>clamp(Number(s.bands?.[i])||0));
 const bass=clamp(s.bass||0),sub=clamp(s.sub||0),beat=clamp(s.beat||0),onset=clamp(s.onset||0);
 const attack=clamp(.50*beat+.32*onset+.25*bass+.12*sub);
 const sustain=.58*bass+.42*sub;
 const flare=Math.pow(clamp((Math.max(attack,.78*sustain)-.12)/.53),.86);
 // Sparse tall peaks flank the centre; the low field remains discontinuous.
 const bars=bands.map((v,i)=>{const x=i/63,edge=Math.max(Math.exp(-Math.pow((x-.14)/.037,2)),Math.exp(-Math.pow((x-.86)/.041,2))),shoulder=Math.max(Math.exp(-Math.pow((x-.22)/.13,2)),Math.exp(-Math.pow((x-.78)/.13,2))),ir=.58+.42*stageHash(i,0,3966);return {x:282+516*x,h:10+ir*(20+29*shoulder+152*edge)*Math.pow(v,.88)+edge*24*attack,tail:13+16*v,a:.055+.16*Math.pow(v,.85)+.065*attack};});
 const clearBars=bars.map(b=>({...b,h:10+(b.h-10)*1.21,tail:b.tail+2,a:Math.min(.64,b.a*1.65)}));
 const avg=(a,b)=>bands.slice(a,b).reduce((sum,v)=>sum+v,0)/(b-a);
 return {bars:clearBars,flare,attack,lamps:[clamp(.55*avg(0,16)+.45*attack),clamp(.72*avg(16,40)+.28*attack),clamp(.83*avg(40,64)+.17*attack)]};
}

const sizes=[[1920,1080],[1080,1920],[1080,1080],[1080,1350],[640,360],[321,719]],times=[0,.01,.77,3.2,59.99,600,21600];
const signals=Array.from({length:68},(_,m)=>({...emptySignal(),bands:Float32Array.from({length:64},(_,i)=>m===0?0:m===1?1:m===2?.5+.5*Math.sin(i*.7):m===3?Math.cos(i*.8):+(i===m-4)),wave:Float32Array.from({length:64},(_,i)=>m===0?0:Math.sin(i*.31+m)),bass:m===0?0:(m%7)/6,sub:(m%3)/2,onset:(m%5)/4,beat:(m%4)/3,energy:(m%9)/8}));
signals.push(emptySignal(),{...emptySignal(),bands:[NaN,Infinity,-Infinity,-1,2,undefined],wave:[NaN,-1,1]});
for(const s of signals){{const actual=retroLightsDrive(s),expected=old_retroLightsDrive(s);assert.deepEqual({...actual,lamps:expected.lamps},expected);assert(actual.lamps.every((v,i)=>v>=expected.lamps[i]-1e-12&&v<=1));}for(const t of times){for(const n of [0,1,2,127,320,321])assert.deepEqual(blueRockTrace(s,t,n),old_blueRockTrace(s,t,n));for(const [w,h] of sizes){const l=digitalFloorLayout(w,h),actual=digitalFloorDrive(s,t,l);assert.deepEqual(actual,digitalFloorDrive(s,t,l));assert(actual.bars.every(b=>Number.isFinite(b.height)&&b.height>=2*l.k&&b.height<=l.amp));}}}

console.log('Exact blue-rock and retro-light optimization; new digital fire determinism PASS');
}


{
 const {violetOrbitLiveSpectrum,violetOrbitLayout,violetOrbitPuckPose}=await import('../web/engine.js');
 const quiet=emptySignal();
 for(const time of [0,.1,1.3,3.7,15,21600]){
  assert(violetOrbitLiveSpectrum(quiet,time).levels.every(q=>q.tick===0&&q.outer===0&&q.secondary===0&&q.inner===0&&q.innerFill===0));
  for(let i=0;i<64;i++){
   const s=emptySignal();s.bands[i]=.35;
   const d=violetOrbitLiveSpectrum(s,time),peak=Math.max(...d.levels.map(q=>q.tick));
   assert.equal(d.levels.length,192);assert(peak>0,'violet live band '+i);
   assert(d.levels.every(q=>Object.values(q).every(Number.isFinite)&&q.tick>=0&&q.tick<=1&&q.outer>=0&&q.outer<=1));
   assert.deepEqual(d,violetOrbitLiveSpectrum(s,time));
   for(const [w,h] of [[1080,604],[720,1280],[720,720],[720,900]]){
    const l=violetOrbitLayout(w,h),p=violetOrbitPuckPose(l,d,time);
    assert(p.x>=0&&p.y>=0&&p.x+p.width<=w&&p.y+p.height<=h);
   }
  }
  const low=emptySignal(),mid=emptySignal(),high=emptySignal();low.bands[4]=mid.bands[30]=high.bands[56]=.35;
  const peak=s=>Math.max(...violetOrbitLiveSpectrum(s,time).levels.map(q=>q.tick));
  assert(peak(mid)>peak(low)&&peak(high)>peak(mid));
 }
 console.log('Violet live: 64 measured bands, mid/high gain, silence, deterministic time and 4 layouts PASS');
}


{
 const {violetOrbitLiveSpectrum,violetOrbitLayout,violetOrbitWaveContour,violetOrbitPoint,violetOrbitPuckPose}=await import('../web/engine.js');
 for(const t of [0,.016,1.3,3.7,14.9,21600]){
  for(let bin=0;bin<64;bin++){
   let last=-1;
   for(const amp of [0,.02,.15,.35,.6,.8,.95,1]){
    const s=emptySignal();s.bands[bin]=amp;
    const d=violetOrbitLiveSpectrum(s,t),max=Math.max(...d.levels.map(q=>q.tick));
    assert(max>last,'monotonic non-clipping bin '+bin);last=max;
    for(let i=0;i<96;i++)assert.equal(d.levels[i].tick,d.levels[191-i].tick);
    assert(d.levels.every(q=>Object.values(q).every(Number.isFinite)&&q.tick>=0&&q.tick<=1));
   }
  }
  const s=emptySignal(),l=violetOrbitLayout(1080,604),d=violetOrbitLiveSpectrum(s,t);
  const quiet=violetOrbitWaveContour(l,s,d);assert.equal(quiet.length,192);
  assert.deepEqual(quiet,d.levels.map(q=>violetOrbitPoint(l,q.a,234*l.k,l.plane)));
  s.wave[20]=1;const live=violetOrbitWaveContour(l,s,d);assert.notDeepEqual(live,quiet);
  assert.deepEqual(live,violetOrbitWaveContour(l,s,d));
  for(const [w,h] of [[1080,604],[720,1280],[720,720],[720,900]]){const z=violetOrbitPuckPose(violetOrbitLayout(w,h),d,t);assert(z.x>=0&&z.y>=0&&z.x+z.width<=w&&z.y+z.height<=h);}
 }
 console.log('Violet non-clipping 64-band drive, mirror, real waveform and composition PASS');
}


{
 const {violetOrbitRibbonProfile,violetOrbitLiveSpectrum,violetOrbitLayout,violetOrbitPuckPose,violetOrbitEmblemPose}=await import('../web/engine.js');
 const keys=['outer','secondary','innerFill'];
 for(const time of [0,.016,.5,1.3,3.7,14.9,21600]){
  for(let bin=-1;bin<64;bin++){
   const s=emptySignal();if(bin>=0){s.bands[bin]=.65;s.bass=.6;s.high=.5;s.onset=.8;}
   const d=violetOrbitLiveSpectrum(s,time);
   for(const key of keys){const p=violetOrbitRibbonProfile(d,key);assert.equal(p.length,192);
    assert(p.every(x=>Number.isFinite(x)&&x>=0&&x<=1));
    const sum=d.levels.reduce((a,q)=>a+q[key],0),smoothed=p.reduce((a,v)=>a+v,0);assert(Math.abs(sum-smoothed)<1e-9);
    assert.deepEqual(p,violetOrbitRibbonProfile(d,key));
    if(bin<0)assert(p.every(x=>x===0));
   }
   const l=violetOrbitLayout(1080,604),p=violetOrbitPuckPose(l,d,time),q=violetOrbitEmblemPose(p,d,s,time);
   assert(Object.values(q).every(Number.isFinite));
   assert(q.x-q.rx>=p.x&&q.x+q.rx<=p.x+p.width&&q.y-q.ry>=p.y&&q.y+q.ry<=p.y+p.height);
   assert(q.light>=0&&q.light<=.18&&q.scan>=0&&q.scan<=.19);
   if(bin<0)assert(q.light===0&&q.scan===0&&q.shift===0);else assert(q.light>0);
  }
 }
 // A single peak near the seam is smoothed across the same closed ring, not a cut edge.
 const sample={levels:Array.from({length:192},(_,i)=>({outer:i===0?1:0}))};
 const smooth=violetOrbitRibbonProfile(sample,'outer');assert.equal(smooth[191],.2);assert.equal(smooth[1],.2);assert.equal(smooth[190],.1);assert.equal(smooth[0],.4);
 console.log('Violet: continuous closed ribbon, conserved spectral energy and beat-gated emblem PASS');
}


{
 const {violetOrbitLayout,violetOrbitLiveSpectrum,violetOrbitTickGeometry,violetOrbitPuckPose,violetOrbitShadowPose,violetOrbitPoint}=await import('../web/engine.js');
 const times=[0,.016,1.3,3.7,14.9,21600];
 for(const [w,h] of [[1920,1080],[1280,720],[720,1280],[720,720],[720,900]]){
  const l=violetOrbitLayout(w,h);
  if(w/h<1.4)for(let i=0;i<192;i++){const p=violetOrbitPoint(l,i*Math.PI/96,550*l.k,l.plane);assert(p[0]>=0&&p[0]<=w&&p[1]>=0&&p[1]<=h);}
  for(let bin=-1;bin<64;bin++){
   const s=emptySignal();if(bin>=0)s.bands[bin]=.5;
   const first=violetOrbitTickGeometry(l,violetOrbitLiveSpectrum(s,0));
   for(const time of times){
    const d=violetOrbitLiveSpectrum(s,time),g=violetOrbitTickGeometry(l,d);
    assert.equal(g.length,192);
    for(let i=0;i<192;i++){const q=g[i],old=first[i];assert.equal(q.level,old.level);assert.deepEqual(q.start,old.start);assert.deepEqual(q.end,old.end);assert(q.visibility>=.32&&q.visibility<=1&&q.bin>=0&&q.bin<=3);}
    if(bin<0)assert(g.every(q=>q.level===0));else assert(g.some(q=>q.level>0));
    const pose=violetOrbitPuckPose(l,d,time),shadow=violetOrbitShadowPose(l,pose,d);
    assert(Object.values(shadow).every(Number.isFinite));
    assert(pose.x>=0&&pose.x+pose.width<=w&&pose.y>=0&&pose.y+pose.height<=h);
    assert(shadow.alpha>=.36&&shadow.alpha<=.48);
   }
  }
  const quiet=emptySignal(),loud=emptySignal();loud.bass=1;loud.bands.fill(1);
  const q=violetOrbitLiveSpectrum(quiet,0),d=violetOrbitLiveSpectrum(loud,0);
  const near=violetOrbitShadowPose(l,violetOrbitPuckPose(l,q,0),q),far=violetOrbitShadowPose(l,violetOrbitPuckPose(l,d,0),d);
  assert(far.rx>near.rx&&far.ry>near.ry&&far.alpha<near.alpha);
 }
 console.log('Violet final framing, independent frequency geometry, moving optical emphasis and contact shadow PASS');
}

{
 const {violetOrbitLayout,violetOrbitLiveSpectrum,violetOrbitRibbonProfile,violetOrbitPoint,violetOrbitOpticalPose}=await import('../web/engine.js');
 for(const [w,h] of [[1920,1080],[1280,720],[1080,1920],[720,1280],[1080,1080],[720,720],[1080,1350],[720,900]]){
  const l=violetOrbitLayout(w,h),wide=w/h>=1.4;
  if(wide)assert.equal(l.k,Math.min(w/1080,h/604));
  else for(let i=0;i<192;i++){
   const p=violetOrbitPoint(l,i*Math.PI/96,728*l.k,l.plane);
   assert(p[0]>=25*l.k&&p[0]<=w-25*l.k&&p[1]>=25*l.k&&p[1]<=h-25*l.k,'maximum violet crest and halo');
  }
  for(const t of [0,.016,1.3,3.7,14.9,21600]){
   const s=emptySignal();s.bands.fill(1);s.bass=1;
   const d=violetOrbitLiveSpectrum(s,t);
   for(const [kind,key,amp,r,up,offset] of [['blue','outer',178,550,38,0],['pink','secondary',92,550,19,Math.PI],['inner','innerFill',37,210,12,-1.5]]){
    const profile=violetOrbitRibbonProfile(d,key),p=violetOrbitOpticalPose(l,d,r*l.k,l.plane,kind);
    assert.deepEqual(p.a,violetOrbitPoint(l,d.phase+offset-.92,r*l.k,l.plane));
    assert.deepEqual(p.b,violetOrbitPoint(l,d.phase+offset+.92,r*l.k,l.plane));
    assert.equal(p.angle,Math.atan2(p.b[1]-p.a[1],p.b[0]-p.a[0]));
    if(!wide)for(let i=0;i<192;i++){const v=profile[i],q=violetOrbitPoint(l,d.levels[i].a,(r+amp*v)*l.k,l.plane-up*l.k*v);assert(q[0]>=0&&q[0]<=w&&q[1]>=0&&q[1]<=h,'live violet crest');}
   }
  }
 }
 console.log('Violet full crest framing and phase-aligned optical atlas PASS');
}

{
 const {violetOrbitLayout,violetOrbitPoint,violetOrbitSamplePoint}=await import('../web/engine.js');
 for(const [w,h] of [[1920,1080],[720,1280],[720,720],[720,900]]){
  const l=violetOrbitLayout(w,h);
  for(const tilt of [-.462,0,.1,-.8])for(let i=-1;i<=192;i++)for(const r of [0,210*l.k,468*l.k,728*l.k]){
   const layout={...l,tilt},a=i*(Math.PI*2)/192;
   for(const angle of [a,a+.002])assert.deepEqual(violetOrbitSamplePoint(layout,i,angle,r,l.plane),violetOrbitPoint(layout,angle,r,l.plane));
  }
 }
 console.log('Violet fixed-angle projection: exact geometry and arbitrary angle fallback PASS');
}

// Recovery atlas: legacy pixel coordinates stay exact and HD crops preserve normalized geometry.
{
 const {recoveryAtlasRect,recoveryAtlasSize}=await import('../web/engine.js');
 for(const [bw,bh,w,h] of [[512,256,1024,512],[512,336,1024,672],[448,576,896,1152],[512,512,1254,1254],[400,264,1536,1024],[448,252,896,504],[320,160,640,320],[384,256,768,512],[256,128,512,256],[384,192,768,384]]){
  assert(recoveryAtlasSize({width:w,height:h},bw,bh));assert(!recoveryAtlasSize({width:0,height:h},bw,bh));assert(!recoveryAtlasSize({width:9999,height:9999},bw,bh));
  for(let i=0;i<128;i++){const r=[bw*i/256,bh*i/512,bw*(128-i)/256,bh*(128-i)/256];assert.deepEqual(recoveryAtlasRect({width:bw,height:bh},bw,bh,r),r);const v=recoveryAtlasRect({width:w,height:h},bw,bh,r);assert(Math.abs(v[0]/w-r[0]/bw)<1e-12&&Math.abs(v[1]/h-r[1]/bh)<1e-12&&Math.abs(v[2]/w-r[2]/bw)<1e-12&&Math.abs(v[3]/h-r[3]/bh)<1e-12);}
 }
}


// Selected recovery scenes: weak-signal response, foreground focus and frequency isolation.
{
 const M=await import('../web/engine.js');
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){
  const q=M.emptySignal();
  assert(M.sunsetDisplayBars(q,0,h,w,h).every(b=>b.height===0));
  assert(M.radioDisplayBars(q,0,0,w,h).every(b=>b.height===0));
  assert(M.cassetteWindowSpectrum(q,w,h).every(b=>b.height===0));
  assert(M.miamiShoreline(w,h,q).every(p=>p.v===0));
  assert.equal(M.walkFocusOpacity(w/2,w/2,Math.min(w,h),.52,.25),.52);
  assert.equal(M.walkFocusOpacity(w/2+Math.min(w,h),w/2,Math.min(w,h),.52,.25),1);
  for(let k=0;k<64;k++){
   const s=M.emptySignal();s.bands[k]=.12;
   assert(M.sunsetDisplayBars(s,0,h,w,h).some(b=>b.height>h*.20));
   assert(M.radioDisplayBars(s,0,0,w,h).some(b=>b.height>h*.06));
   assert(M.cassetteWindowSpectrum(s,w,h).some(b=>b.height>0));
   assert(M.hudPeakProfile(s)[k]>0);
   const side=k<32?-1:1;
   assert(M.haloSpectrum(s,side).lines.some(v=>v>0));
   assert(M.haloSpectrum(s,-side).lines.every(v=>v===0));
   const group=k<16?0:k<40?1:2,lamps=M.retroLightsDrive(s).lamps;
   assert(lamps[group]>.02&&lamps.every((v,j)=>j===group||v===0));
  }
 }
}


// Recovery scenes: continuous animation, exact shared gait and weak lighting.
{
 const M=await import('../web/engine.js'),q=M.emptySignal(),s={...M.emptySignal(),bass:.24,sub:.15,beat:.25,onset:.18,energy:.3,mid:.32,high:.25};
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){
  for(let i=0;i<180;i++){const time=i/60;
   assert.deepEqual(M.walkStepPair(time),[M.walkStep(time,-1),M.walkStep(time,1)]);
   assert(M.stageLampPose(w,h,time,s,1).power>M.stageLampPose(w,h,time,q,1).power);
   assert(M.sunsetWaterRings(w,h,q,time).length===0);
   assert(M.sunsetWaterRings(w,h,s,time).every(r=>r.alpha<=.14));
   assert(M.clubLightCue(time,s).level>M.clubLightCue(time,q).level);
   assert(M.radioFogState(s,time).left>M.radioFogState(q,time).left);
   assert.equal(M.glitchPulse(q,time).field,0);
   const loud={...s,beat:1,onset:1},a=M.cassetteTrackingTransform(w,h,loud,time),b=M.cassetteTrackingTransform(w,h,loud,time+1e-6);
   assert(Math.abs(a.shift-b.shift)<.02&&a.scale<=1.015);
  }
  for(let k=0;k<64;k++){const z=M.emptySignal();z.bands[k]=.13;assert(M.miamiWindowLevels(z).some(v=>v>0));assert(M.hudPeakProfile(z)[k]>0);}
 }
 for(const time of [0,2.4,5.5,8,16]){
  const a=M.retroLightsLampBase(time-1e-6),b=M.retroLightsLampBase(time+1e-6);
  assert(a.every((v,i)=>Math.abs(v-b[i])<1e-7));
  assert(Math.abs(b.reduce((x,y)=>x+y,0)-.29)<1e-10);
 }
}


// Actual visible elements of selected unfinished scenes.
{
 const M=await import('../web/engine.js'),q=M.emptySignal();
 for(const a of [M.sunsetDeckSegments(q),M.clubPortLevels(q),M.hudPanelLevels(q)])assert(a.every(v=>v===0));
 for(let k=0;k<64;k++){const s=M.emptySignal();s.bands[k]=.13;for(const a of [M.sunsetDeckSegments(s),M.clubPortLevels(s),M.hudPanelLevels(s)])assert(a.some(v=>v>0)&&a.every(Number.isFinite));}
 assert(M.avatarRimLight({...q,high:.7}).alpha>M.avatarRimLight(q).alpha);
 assert(M.radioMembranePulse({...q,mid:1},-1)>M.radioMembranePulse({...q,mid:1},1));
 assert(M.radioMembranePulse({...q,high:1},1)>M.radioMembranePulse({...q,high:1},-1));
 for(let i=0;i<500;i++){const p=M.cassetteWaxPose({...q,bass:i/500},i/60,i%3);assert(p.fade>=0&&p.fade<=1&&p.x>=.41-1e-9&&p.x<=.59+1e-9);}
 assert(M.retroRoadReflection(613,425,1,0).every(x=>x.alpha===0));
 assert(M.retroRoadReflection(613,425,1,1).every(x=>x.alpha>0&&x.y>425&&x.y<604));
}


// Selected scenes: preserve every original PCM sample and reuse exact trail samples.
{
 const M=await import('../web/engine.js');
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){
  for(let k=0;k<64;k++){const s=M.emptySignal();s.wave[k]=.75;const pts=M.stageWavePoints(s,w,h);assert.equal(pts.length,127);assert.equal(pts[2*k][1],h*.5+.75*Math.min(w,h)*.078);}
  const s=M.emptySignal();s.bass=.7;for(let j=0;j<64;j++)s.wave[j]=Math.sin(j*.23);const a=M.glitchWaveSamples(s);
  for(let j=0;j<6;j++)assert.deepEqual(M.glitchWaveCurve(s,w,h,1.25,j,a),M.glitchWaveCurve(s,w,h,1.25,j));
 }
 assert.equal(M.haloSample([0,1],.5),.5);assert.equal(M.walkRasterScale(1,1),3.2);assert.equal(M.walkRasterScale(10,2),6.4);
}


// Selected recovery scene data and stable raster density.
{
 const M=await import('../web/engine.js'),q=M.emptySignal();
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){
  const a=M.miamiBuildingPlan(w,h);assert.equal(a,M.miamiBuildingPlan(w,h));assert.deepEqual(a.map(x=>x.length),[19,25,18]);
  for(const layer of a)for(const b of layer)for(const p of b.windows)assert(p.x>=b.x&&p.y>=b.y&&p.x+p.w<=b.x+b.bw&&p.y+p.h<=b.y+b.bh);
  const s={...q,bass:.7,sub:.2,beat:.4};
  for(const p of M.sunsetPools(w,h))for(const r of M.sunsetWaterRings(w,h,s,1.2)){const x=M.sunsetLocalRipple(p,r);assert(x.alpha<=r.alpha);if(p.index!==0)assert.equal(x.x,p.cx);else assert.equal(x,r);}
 }
 assert.equal(M.cassetteBaseDensity({a:1.5,b:0,c:0,d:1.5}),1.5);
 assert.equal(M.cassetteBaseDensity({a:0,b:2,c:-2,d:0}),2);
 assert(M.hudCurveSegments([[0,0],[0,1],[1,2]]).flat(2).every(Number.isFinite));
 for(let i=0;i<3;i++){assert.equal(M.retroLampRoadGlow(0,i).alpha,0);assert(M.retroLampRoadGlow(1,i).alpha>0);}
}

// Selected scene local lighting, bounded motion and exact PCM regression.
{
 const M=await import('../web/engine.js');

let count=0;
const ok=(v,msg)=>{count++;if(!v)throw Error(msg||'scene detail regression');};
const eq=(a,b,msg)=>ok(a===b,msg);
for(let j=0;j<=100;j++){const v=j/100;
  for(const z of [0,.25,.5,1]){const a=M.stageDebrisMotion(z,v);ok(a>=1&&a<=1.22+1e-12);ok(a>=M.stageDebrisMotion(z,0));}
  eq(M.sunsetRippleShimmer(0,v),0);ok(M.sunsetRippleShimmer(.14,v)>=.14&&M.sunsetRippleShimmer(.14,v)<=.174);
  ok(M.walkContactShadow(v)>=1&&M.walkContactShadow(v)<=1.12+1e-12);ok(M.clubDisplayDetail(v)>=.25&&M.clubDisplayDetail(v)<=1);
  ok(M.haloGuideAlpha(v,v,v)>=M.haloGuideAlpha(v,v,0));ok(M.haloGuideAlpha(v,v,v)<=1);
  ok(M.miamiWaterLight(v)>=v-1e-12&&M.miamiWaterLight(v)<=1);ok(M.avatarTipLength(v*720,720)>=0&&M.avatarTipLength(v*720,720)<=1.8+1e-12);
  for(const spec of [0,.05,.3,.9,1]){ok(M.radioConeSpec(spec,v)>=spec-1e-12);ok(M.radioConeSpec(spec,v)<=1);}
  const h=v*12;ok(M.cassetteWindowTip(h)>=0&&M.cassetteWindowTip(h)<=h&&M.cassetteWindowTip(h)<=1.3+1e-12);
}
eq(M.stageDebrisMotion(1,0),1);eq(M.walkContactShadow(0),1);eq(M.miamiWaterLight(0),0);eq(M.avatarTipLength(0,720),0);eq(M.cassetteWindowTip(0),0);
for(let i=0;i<32;i++){const b=Array(32).fill(0);b[i]=.2;const l=M.hudIndicatorLevels(b);eq(l.filter(x=>x>0).length,1);ok(l.every(x=>x>=0&&x<=1));const group=l.findIndex(x=>x>0);ok(i>=Math.floor(group*32/5)&&i<Math.floor((group+1)*32/5));}
ok(M.hudIndicatorLevels(Array(32).fill(0)).every(x=>x===0));ok(M.hudIndicatorLevels(Array(32).fill(1)).every(x=>Math.abs(x-1)<1e-12));
const oldSamples=s=>{const sample=f=>{const p=M.clamp(f)*63,i=Math.floor(p),q=p-i;const a=M.clamp(Number(s.wave?.[i])||0,-1,1),b=M.clamp(Number(s.wave?.[Math.min(63,i+1)])||0,-1,1);return a+(b-a)*q;};return Array.from({length:160},(_,i)=>{const f=i/159;return (sample(f-.021)+2*sample(f)+sample(f+.021))/4;});};
for(let k=0;k<128;k++){const s=M.emptySignal();for(let i=0;i<64;i++)s.wave[i]=Math.sin(i*.3+k*.77)*(k%3);const a=M.glitchWaveSamples(s),b=oldSamples(s);for(let i=0;i<160;i++)eq(a[i],b[i],'PCM must remain bit-identical');}
eq(M.retroHeadlightSpeckPlan.length,140);
for(const p of M.retroHeadlightSpeckPlan){ok(p.q>=0&&p.q<=1);ok(p.dy>=0&&p.dy<=70);ok(p.width>=1&&p.width<=4);ok(Math.abs(p.dx)<=59.5);}
console.log('Selected scene detail regressions: '+count+' assertions PASS');
}

// Selected scenes: independent local light, bounded optical ticks and stable geometry.
{
 const M=await import('../web/engine.js');

let count=0;
const ok=(v,msg)=>{count++;if(!v)throw Error(msg||'selected scene regression');};
const near=(a,b)=>ok(Math.abs(a-b)<1e-10);
const eq=(a,b)=>ok(JSON.stringify(a)===JSON.stringify(b),'exact output changed');
for(let i=0;i<=100;i++){const v=i/100;
 ok(M.stageWaveInk(v)>=.8&&M.stageWaveInk(v)<=1.25+1e-12,'stage');
 ok(M.sunsetWaterSpark(.08,v,v)>=.08-1e-12&&M.sunsetWaterSpark(.08,v,v)<=.104+1e-12,'sunset');
 ok(M.clubPortInnerLight(v)>=0&&M.clubPortInnerLight(v)<=.36+1e-12,'club');
 ok(M.haloTickLight(v)>=0&&M.haloTickLight(v)<=1+1e-12,'halo');
 ok(M.hudCrestMarker(v,0,0)>=0&&M.hudCrestMarker(v,0,0)<=2+1e-12,'hud');
 ok(M.miamiRoofLight(v)>=0&&M.miamiRoofLight(v)<=.4+1e-12,'miami');
 ok(M.radioDisplayTip(v*5,v)>=0&&M.radioDisplayTip(v*5,v)<=v*5,'radio');
 ok(M.cassetteWaxHighlight(v,v)>=0&&M.cassetteWaxHighlight(v,v)<=.3+1e-12,'wax');
 ok(M.retroBarCoreAlpha(v)>=0&&M.retroBarCoreAlpha(v)<=.24+1e-12,'retro');
}
near(M.stageWaveInk(0),.8);near(M.sunsetWaterSpark(.08,0,.2),.08);near(M.clubPortInnerLight(0),0);near(M.hudCrestMarker(.12,0,0),0);near(M.miamiRoofLight(0),0);near(M.cassetteWaxHighlight(0,1),0);near(M.retroBarCoreAlpha(.13),0);
const sizes=[[1280,720],[720,1280],[720,720],[720,900]];
for(const [w,h] of sizes)for(const side of [-1,1]){
  eq(M.haloTickPlan(w,h,side,Array(34).fill(0),0),[]);
  for(let k=0;k<34;k++){const a=Array(34).fill(0);a[k]=1;const p=M.haloTickPlan(w,h,side,a,.8);ok(p.length>0&&p.length<=48,'band '+k+' '+w+'x'+h);for(const t of p){ok(t.alpha>0&&t.alpha<=1);ok(t.x>=-1e-9&&t.x<=w+1e-9&&t.y>=-1e-9&&t.y<=h+1e-9);ok(t.ex>=-1e-9&&t.ex<=w+1e-9&&t.ey>=-1e-9&&t.ey<=h+1e-9);}}
}
eq(M.sunsetWaterStrokePlan.map(p=>p.length),[22,22,22]);eq(M.miamiShoreReedPlan.length,270);
for(let j=0;j<3;j++)for(let i=0;i<22;i++){const p=M.sunsetWaterStrokePlan[j][i];eq(p.seed,i+j*83);near(p.f,(i+.5)/22);ok(p.span>=.5&&p.span<=1);ok(Math.abs(p.offset)<=.5);}
for(const p of M.miamiShoreReedPlan){ok(p.x>0&&p.x<270);ok(p.height>=.006&&p.height<=.029+1e-12);ok(Math.abs(p.lean)<=.5+1e-12);}
console.log('Selected scene optics and geometry: '+count+' assertions PASS');
}

// Selected scene optical details, segmented display and blocking vinyl intro geometry.
{
 const M=await import('../web/engine.js');

let count=0;const ok=(v,msg)=>{count++;if(!v)throw Error(msg||'scene regression');};
for(let i=0;i<=1500;i++){const h=i/100,{whole,part}=M.sunsetSegmentFill(h);ok(whole===Math.floor(h)&&part>=0&&part<1);ok(whole+part===h);}
for(let i=0;i<=100;i++){const v=i/100;ok(M.stageIgnitionLight(v,v)>=.64&&M.stageIgnitionLight(v,v)<=.82+1e-12);ok(M.clubConeEdgeLight(v)>=0&&M.clubConeEdgeLight(v)<=.22+1e-12);ok(M.hudPanelTip(v,40)>=0&&M.hudPanelTip(v,40)<=3.6+1e-12);const a=M.avatarLocalRim({mid:v,high:0});ok(a[0]>=0&&a[0]<=.34&&a[1]===0);ok(M.cassetteWaxHighlight(v,v)>=0&&M.cassetteWaxHighlight(v,v)<=.30);}
ok(M.stageIgnitionLight(0,1)===.64);ok(M.clubConeEdgeLight(0)===0);ok(M.hudPanelTip(0,40)===0);
for(const [w,h] of [[1072,604],[1280,720],[1920,1080],[720,1280],[1080,1920],[720,720],[720,900]]){const l=M.sunsetVinylLayout(w,h),start=M.sunsetVinylPose(l,0),end=M.sunsetVinylPose(l,4.1);ok(start.size>=end.size);ok(Math.abs(end.x-l.coverX)<1e-8&&Math.abs(end.recordX-l.recordX)<1e-8);let previous=start.size;
for(let i=0;i<=246;i++){const p=M.sunsetVinylPose(l,i/60);ok(p.size<=previous+1e-8,'size must not grow');previous=p.size;ok(p.x>=-1e-8&&p.y>=-1e-8&&p.x+p.size<=w+1e-8&&p.y+p.size<=h+1e-8,'cover bounds');ok(p.recordX-p.size/2>=-1e-8&&p.recordX+p.size/2<=w+1e-8&&p.recordY-p.size/2>=-1e-8&&p.recordY+p.size/2<=h+1e-8,'record bounds');ok(Math.abs((p.x+p.recordX+p.size/2)/2-w/2)<1e-8,'center');}}
console.log('Selected scene detail and vinyl intro geometry: '+count+' assertions PASS');
}

// Selected scene optical envelopes, exact PCM and local light batches.
{
 const M=await import('../web/engine.js');

let count=0;const ok=(v,msg)=>{count++;if(!v)throw Error(msg||'selected scene detail');};
for(let j=0;j<=100;j++){const v=j/100,p=M.stageFloorPool(300,v);ok(p.span>=180&&p.span<=216+1e-10);ok(p.depth>=.70&&p.depth<=.78+1e-10);ok(p.alpha>=0&&p.alpha<=.65);ok(M.sunsetSegmentTip(v*15)>=0&&M.sunsetSegmentTip(v*15)<=.42+1e-12);ok(M.walkShoeFlex({lift:v*12.5})>=0&&M.walkShoeFlex({lift:v*12.5})<=1);ok(M.clubTipOpacity(v,v*20)>=0&&M.clubTipOpacity(v,v*20)<=1);ok(M.miamiNeonTip(v,20,720)>=0&&M.miamiNeonTip(v,20,720)<=2.16+1e-12);ok(M.cassetteCupSpec(v)>=0&&M.cassetteCupSpec(v)<=.15+1e-12);ok(M.retroLensSpec(v)>=0&&M.retroLensSpec(v)<=.38+1e-12);let prev=0;for(let i=0;i<7;i++){const r=M.radioGrooveRadius(i,v);ok(r>prev&&r<.83);prev=r;}}
ok(M.sunsetSegmentTip(0)===0);ok(M.clubTipOpacity(0,20)===0);ok(M.miamiNeonTip(0,10,720)===0);ok(M.cassetteCupSpec(0)===0);ok(M.retroLensSpec(0)===0);
for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]])for(const side of [-1,1]){
const zero=M.haloTickBatch(M.haloTickPlan(w,h,side,Array(34).fill(0),0));ok(zero.every(x=>x.alpha===0&&x.points.length===0));
for(const v of [.0001,.1,.4,.8,1]){const p=M.haloTickPlan(w,h,side,Array(34).fill(v),v),b=M.haloTickBatch(p);ok(b.flatMap(x=>x.points).length===p.length);ok(b.every(x=>x.alpha>=0&&x.alpha<=.57+1e-12));ok(b.every(x=>!x.points.length||x.alpha>0));}}
for(let j=0;j<64;j++){const s=M.emptySignal();s.bands[j]=1;ok(M.hudPeakProfile(s)[j]>0);for(const n of [96,144]){s.wave[j]=.8;const a=M.avatarPcmSamples(s,n);ok(a.length===n);for(let i=0;i<n;i++)ok(a[i]===M.interpolatedWave(s,i/(n-1)),'PCM exact');}}
console.log('Selected scene optical envelopes: '+count+' assertions PASS');
}

// Scene-local optical geometry and silence regressions.
{
 const M=await import('../web/engine.js');
let n=0;const ok=(v,msg)=>{n++;if(!v)throw Error(msg||'scene range');};const q=M.emptySignal();
ok(M.sunsetDriverPulse(q,-1)===0);ok(M.haloCoverRays(q,100).every(p=>p.alpha===0&&p.inner===p.outer));ok(M.hudReliefLight(q).every(v=>v===0));ok(M.avatarWingLight(q).every(v=>v===0));ok(M.cassetteDeskGlints(1280,720,240,q,1).length===0);ok(M.retroHeadlightStreaks(613,425,1,0,1).length===0);
for(let i=0;i<64;i++){const s=M.emptySignal();s.bands[i]=1;const rays=M.haloCoverRays(s,100);ok(rays.length===64&&rays.filter(x=>x.alpha>0).length===1&&rays[i].outer>rays[i].inner);}
for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]])for(const v of [0,.01,.25,.5,1]){const s=M.emptySignal();s.bands.fill(v);s.bass=v;s.mid=v;s.high=v;s.energy=v;s.beat=v;for(const time of [0,.2,4.1]){
for(const side of [-1,1]){const l=M.stageLampPose(w,h,time,s,side),p=M.stageAirDust(l,Math.min(w,h),time,v);ok(p.length===24&&p.every(q=>Number.isFinite(q.x)&&Number.isFinite(q.y)&&q.alpha>=0&&q.alpha<=1&&q.r>0));ok(M.sunsetDriverPulse(s,side)>=0&&M.sunsetDriverPulse(s,side)<=1);}
const d=M.walkDepthLight(2,v);ok(d.alpha>=0&&d.spread>=1);const optics=M.clubLensOptics(v,1+v);ok(optics.core<=1&&optics.halo<=1);const bars=M.miamiNeonBars(w,h,s),hy=bars[0].base,ref=M.miamiReflectionStrands(bars,w,h,hy,time);ok(ref.every(p=>p.y>=hy&&p.y<=h&&p.alpha>=0&&p.alpha<=1));const g=M.cassetteDeskGlints(w,h,h*.34,s,time);ok(g.every(p=>p.y>=h*.34&&p.y<h&&p.alpha>=0&&p.alpha<=1));const pts=M.glitchWaveCurve(s,w,h,time),c=M.glitchChromaticTrace(pts,s,h,time);ok(c.every(p=>Number.isFinite(p.d)&&p.d>=0&&p.d<=h*.007+1e-9));if(!v)ok(c.every(p=>p.d===0));const a=M.radioCapOptics(v);ok(a.offset<=.028&&a.alpha<=.52+1e-9);const road=M.retroHeadlightStreaks(613,425,1,v,time);ok(road.every(p=>p.y>425&&p.alpha>=0&&p.alpha<=.13));}}
console.log('Selected scene optical geometry: '+n+' assertions PASS');
}

// Scene-local visual layers, all-band response and bounded opacity.
{
 const M=await import('../web/engine.js');
let n=0;const ok=(v,msg)=>{n++;if(!v)throw Error(msg||'selected scene geometry');};const q=M.emptySignal();
ok(M.haloCoverWave(q,100).every(x=>x.alpha===0));ok(M.hudLocalRibLight(q).every(x=>x===0));ok(M.avatarRingSegments(q,100).every(x=>x.alpha===0));ok(M.cassetteWindowReflections(q,1280,720).every(x=>x.alpha===0));ok(M.glitchWavePeaks(M.glitchWaveCurve(q,1280,720,1),q,720).length===0);
for(let i=0;i<64;i++){const s=M.emptySignal();s.bands[i]=1;s.wave[i]=.8;const a=M.avatarRingSegments(s,100);ok(a.length===64&&a.filter(x=>x.alpha>0).length===1&&a[i].outer>a[i].inner);ok(M.hudLocalRibLight(s)[i]>0);ok(M.haloCoverWave(s,100)[i].alpha>0);ok(M.glitchWavePeaks(M.glitchWaveCurve(s,1280,720,1),s,720).length===1);}
for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]])for(const v of [0,.01,.3,.7,1]){const s=M.emptySignal();s.bands.fill(v);s.bass=v;s.mid=v;s.high=v;s.energy=v;s.beat=v;const p=M.sunsetDeckIndicators(s);ok(p.length===5&&p.every(x=>x.alpha>=.16&&x.alpha<=.84+1e-9));const c=M.clubBeamCore({level:v,spread:70},{level:v},1+v);ok(c.width>=0&&c.width<=10&&c.alpha>=0&&c.alpha<=1);const floor=M.radioFloorStrands(w,h,h*.6,s,1);ok(floor.length===16&&floor.every(x=>x.y>=h*.6&&x.y<h&&x.alpha>=0&&x.alpha<=.2));const glass=M.cassetteWindowReflections(s,w,h);ok(glass.length===8&&glass.every(x=>x.alpha>=0&&x.alpha<=.13+1e-9&&x.height>0));for(const age of [0,.03,.2,.8,1]){const ev={seed:23,age,life:1,strength:v,high:v},pose=M.stagePigmentPose(ev,w,h),a=M.stagePigmentFragments(ev,pose);ok(a.length===0||a.length===32);ok(a.every(x=>Number.isFinite(x.x)&&Number.isFinite(x.y)&&x.alpha>=0&&x.alpha<=1&&x.r>0));if(age===0||age===1)ok(a.length===0);}}
ok(M.retroRoadRidges().length===92&&M.retroRoadRidges().every(x=>x.y>=434&&x.y<=604&&x.alpha<=.09+1e-9));console.log('Selected scene geometry: '+n+' assertions PASS');
}

// Scene-local directional optical details, frequency isolation and bounded geometry.
{
 const M=await import('../web/engine.js');
 const count=(()=>{let n=0;const ok=(v,msg)=>{n++;if(!v)throw Error(msg||'scene detail '+n);};
const q=M.emptySignal();ok(M.haloWaveEdges(q,100).every(x=>x.alpha===0));ok(M.hudCrestLocal(q).every(x=>x===0));ok(M.retroSignalRoadGlints([0,0,0]).every(x=>x.alpha===0));ok(M.clubBeamDust({x:0,y:0,tx:100,ty:0,spread:20,level:0},{level:0}).length===0);
for(let i=0;i<64;i++){const s=M.emptySignal();s.bands[i]=1;s.wave[i]=.8;const edges=M.haloWaveEdges(s,100);ok(edges.length===64&&edges.filter(x=>x.alpha>0).length===2,'local PCM '+i);const crest=M.hudCrestLocal(s);ok(crest.length===63&&crest.filter(x=>x>0).length===(i===0||i===63?1:2),'local crest '+i);const ring=M.avatarRingSegments(s,100);const cap=M.avatarRingCap(ring[i]);ok(cap.start<ring[i].a&&cap.end>ring[i].a&&cap.end-cap.start<Math.PI/32&&cap.r===ring[i].outer);}
for(const v of [0,.01,.2,.5,1]){const a=M.sunsetIndicatorOptics(v);ok(a.radius>=1.7&&a.radius<=4.1+1e-9&&a.alpha>=0&&a.alpha<=.24);const p={x:10,y:-20,r:1,alpha:v},r=M.stageFragmentTrail(p);ok(Math.hypot(r.x,r.y)<Math.hypot(p.x,p.y)&&r.alpha===v*.42);const dust=M.clubBeamDust({x:0,y:0,tx:100,ty:0,spread:20,level:v},{level:v});ok(dust.length===(v?12:0)&&dust.every(x=>x.x>0&&x.x<100&&Math.abs(x.y)<20&&x.alpha>=0&&x.alpha<=.23));const bark=M.miamiBarkGlints(10,v);ok(bark.length===12&&bark.every(p=>p.y<0&&p.alpha>=0&&p.alpha<=.22));const core=M.glitchPeakCore({r:4,alpha:v*.48});ok(core.r<4&&core.alpha>=0&&core.alpha<=1);const road=M.retroSignalRoadGlints([v,0,0]);ok(road.length===18&&road.every(p=>p.y>=435&&p.y<=604&&p.alpha>=0&&p.alpha<=.17));ok(road.filter(p=>p.alpha>0).length===(v?6:0));for(const d of [-3,0,3])ok(M.walkHemStitch(d).every(p=>p.y>=-71.5&&p.y<=-70.1));for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){const s=M.emptySignal();s.bands.fill(v);s.mid=v;s.high=v;s.bass=v;s.energy=v;const hy=h*.6;const floor=M.radioFloorStrands(w,h,hy,s,1);for(const p of floor){const r=M.radioFloorGlint(p,w,hy,h);ok(r.y>=p.y&&r.y<=h&&r.length<=p.length&&r.alpha<=p.alpha);}for(const p of M.cassetteWindowReflections(s,w,h)){const r=M.cassetteGlassHighlight(p);ok(r.x>=p.x&&r.x+r.dx<=p.x+p.width&&r.y>=p.y&&r.y+r.dy<=p.y+p.height&&r.alpha<=p.alpha);}}}
return n;})();
 console.log('Selected scene optical details: '+count+' assertions PASS');
}

// Local optical layers: measured-band isolation, geometry and silence.
{
 const M=await import('../web/engine.js');
 const count=(()=>{let n=0;const ok=(a,msg)=>{n++;if(!a)throw Error(msg||'scene optics '+n);};
for(const v of [0,.001,.03,.1,.25,.5,.9,1]){
const s=M.emptySignal();s.bands.fill(v);s.wave.fill(v);s.bass=v;s.mid=v;s.high=v;s.energy=v;
const dust=M.stageDustCore({r:2,alpha:v},v);ok(dust.r>0&&dust.r<=2&&dust.alpha<=v);if(!v)ok(dust.alpha===0);
const glass=M.sunsetDisplayGlass(Array(24).fill(v*15));ok(glass.length===24&&glass.every(p=>p.x>=133&&p.x<267&&p.y>=24&&p.y<=84.65&&p.height>=0&&p.height<=2.65&&p.alpha>=0&&p.alpha<=.24));if(!v)ok(glass.every(p=>p.alpha===0));
for(const lift of [0,3,12.5]){const p=M.walkTrouserCreases([1,-35],[4,-7],lift);ok(p.length===3&&p.every(q=>q.y>-35&&q.y<-7&&q.alpha>=.26&&q.alpha<=.53+1e-9));}
const cap=M.clubCapReflection({drive:v,scale:1+.135*v,offset:.018*v});ok(cap.rx<=.24&&cap.alpha===.31*v);
const tick=M.haloTickCore({x:2,y:4,ex:8,ey:10,alpha:v});ok(tick.x>=2&&tick.x<=8&&tick.y>=4&&tick.y<=10&&tick.alpha<=v);
const cells=M.hudMatrixCells(M.hudPanelLevels(s));ok(cells.length===25&&cells.every(p=>p.x>=0&&p.x<5&&p.y>=0&&p.y<5&&p.alpha>=0&&p.alpha<=.72));if(!v)ok(cells.every(p=>p.alpha===0));
const water=M.miamiWaterCore({x:4,y:70,length:12,alpha:v},72);ok(water.y<=72&&water.length<=12&&water.alpha<=v);
const ridge=M.radioConeRidgeLight(v,v);ok(ridge.length===7&&ridge.every((p,i)=>p.radius===M.radioGrooveRadius(i,v)&&p.alpha<=.24));if(!v)ok(ridge.every(p=>p.alpha===0));
const road=M.retroSignalRoadGlints([v,0,0]);for(const p of road){const q=M.retroRoadGlintCore(p);ok(q.y>=435&&q.y<=604&&q.alpha<=p.alpha&&q.length<=p.length);}
for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){const u=Math.min(w,h),wing=M.avatarSpectrumBars(w,h,u*.15,s,u*.19)[0].bars,tips=M.avatarLocalWingTips(wing,s,u);ok(tips.length===wing.length&&tips.every(p=>p.span>=0&&p.span<=u*.004&&p.alpha<=.58));if(!v)ok(tips.every(p=>p.alpha===0));
const bars=M.cassetteWindowSpectrum(s,w,h),glass=M.cassetteGlassSpectrum(bars);ok(glass.length===(v?80:0));for(let i=0;i<glass.length;i++){const p=glass[i],b=bars[i];ok(p.x>=b.x&&p.x+p.width<=b.x+b.width&&p.y>=b.y&&p.y+p.height<=b.base&&p.alpha<=.38);}
const pts=M.glitchWaveCurve(s,w,h,1),p=M.glitchChromaticTrace(pts,s,h,1),q=M.glitchChromaticEdges(p);ok(q.length===p.length-1&&q.every(x=>x.power>=0&&x.power<=h*.007+1e-9));if(!v)ok(q.every(x=>x.power===0));}}
for(let i=0;i<64;i++){const s=M.emptySignal();s.bands[i]=1;s.mid=1;s.high=1;const wing=M.avatarSpectrumBars(1280,720,100,s,100)[0].bars,tips=M.avatarLocalWingTips(wing,s,720);ok(tips.some(p=>p.alpha>0)&&tips.filter(p=>p.alpha>0).length<=5);const pts=M.glitchWaveCurve(s,1280,720,1),edges=M.glitchChromaticEdges(M.glitchChromaticTrace(pts,s,720,1));ok(edges.filter(p=>p.power>0).length<=5);}
return n;})();
 console.log('Selected scene localized materials: '+count+' assertions PASS');
}

// Local material highlights: scene bounds, real spectral isolation, silence.
{
 const M=await import('../web/engine.js');
 const count=(()=>{let n=0;const ok=(a,msg)=>{n++;if(!a)throw Error(msg||'scene material '+n);};
for(const v of [0,.001,.03,.1,.25,.5,.9,1]){
const s=M.emptySignal();s.bands.fill(v);s.wave.fill(v);s.bass=v;s.mid=v;s.high=v;s.energy=v;
const cap=M.sunsetConeCapLight(v);ok(cap.radius>=.26&&cap.radius<=.295+1e-9&&cap.alpha===.37*v&&cap.offset<=.045);
const shoe=M.walkShoeMesh({lift:v*12.5});ok(shoe.length===5&&shoe.every(q=>q.x>=5&&q.x<=12&&q.y>=-4&&q.y<0&&q.alpha<=.52));
const lens=M.clubBeamLens({level:v},{level:v});ok(lens.radius>=2&&lens.radius<=5.5&&lens.alpha<=.56);
const tip=M.haloLobeTip(v,20,2);ok(tip.length<=4.4+1e-9&&tip.alpha<=.72);if(!v)ok(tip.length===0&&tip.alpha===0);
const r=M.radioSuspensionLight(v);ok(r.radius>=.875&&r.radius<=.883+1e-9&&r.alpha<=.31);
const wax=M.cassetteWaxCore(v,v);ok(wax.radius>=.021&&wax.radius<=.035+1e-9&&wax.alpha<=.45);
const sh=M.glitchPeakShoulder({r:3,alpha:v*.48});ok(sh.rx>3&&sh.ry<3&&sh.alpha<=.48);
for(const p of M.retroLensRibs(v))ok(p.half>0&&p.half*p.half+p.y*p.y<=3.2*3.2+1e-8&&p.alpha<=.23);
for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){
const u=Math.min(w,h),hy=.7*h,p=M.stageFloorLightGrain({power:v,footprint:w*.5},w,h,hy);ok(p.length===12&&p.every(q=>q.y>=hy&&q.y<h&&q.alpha<=.15&&q.length>0));if(!v)ok(p.every(q=>q.alpha===0));
const mesh=M.hudTerrainRows(w,w*.9,s,h*.8,h*.12,h*.3),j=M.hudRibJunctions(mesh,s);ok(j.length===(v?64:0)&&j.every(q=>Number.isFinite(q.x)&&Number.isFinite(q.y)&&q.alpha<=.3096+1e-7));
const bars=M.miamiNeonBars(w,h,s),base=M.miamiBarBaseInk(bars,u);ok(base.every(q=>q.height>=0&&q.height<=u*.004&&q.alpha<=.42));if(!v)ok(base.length===0);
const pcm=M.avatarPcmLocalInk([{x:1,a:3},{x:3,a:5},{x:6,a:2}],[v,-v,0],u);ok(pcm.length===2&&pcm.every(q=>q.alpha<=.46&&Number.isFinite(q.y)));if(!v)ok(pcm.every(q=>q.alpha===0));}}
for(let i=0;i<64;i++){const s=M.emptySignal();s.bands[i]=1;const mesh=M.hudTerrainRows(1280,1100,s,550,90,200),j=M.hudRibJunctions(mesh,s);ok(j.length===1&&j[0].x===mesh[6][i][0]&&j[0].y===mesh[6][i][1]);}
return n;})();
 console.log('Selected scene material refinements: '+count+' assertions PASS');
}

// Scene motion details: phase continuity, frequency localization and bounded optics.
{
 const M=await import('../web/engine.js');
 const count=(()=>{let n=0;const ok=(a,msg)=>{n++;if(!a)throw Error(msg||'scene motion '+n);};
for(const v of [0,.001,.03,.1,.25,.5,.9,1]){
const s=M.emptySignal();s.bands.fill(v);s.wave.fill(v);s.bass=v;s.mid=v;s.high=v;s.energy=v;
for(const time of [0,.27,1.4,8.2]){const p=M.sunsetRippleCrests({alpha:v*.14,phase:.5},time);ok(p.length===5&&p.every(q=>q.start>=0&&q.end<=Math.PI&&q.alpha<=v*.14));
const beam={x:20,y:30,tx:160,ty:90,spread:40,level:v},dust=M.clubBeamDust(beam,{level:v},1,time);ok(dust.length===(v?12:0)&&dust.every(q=>q.x>20&&q.x<160&&q.y>20&&q.y<100&&q.alpha<=.23));const motion=M.miamiPalmMotion(time,3,v);ok(motion.tip>=5.3-1e-8&&motion.tip<=12.7+1e-8&&Math.abs(motion.angle)<=.032+1e-8&&motion.stretch>=.989-1e-9&&motion.stretch<=1.011+1e-9);}
for(const p of M.walkDrawstringPose(v*2-1))ok(p.ey>=-109&&p.ey<=-107&&p.ex>=8&&p.ex<=13);
const r=M.retroHeadlightLensRays(613,425,1,v);ok(r.length===4&&r.every(p=>Math.hypot(p.ex-613,p.ey-425)<=18+1e-9&&p.alpha<=.27));if(!v)ok(r.every(p=>p.alpha===0));
const wax=M.cassetteWaxCore(v,.5);ok(wax.alpha<=.45&&wax.radius<=.035);
for(const p of M.haloCoverRays(s,100)){const q=M.haloRayBead(p);ok(q.r===p.outer&&q.alpha<=p.alpha&&q.size>0);}
for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){const u=Math.min(w,h),stage=M.stageWaveAccents(M.stageWavePoints(s,w,h),s);ok(stage.length===126&&stage.every(q=>q.alpha<=.48));if(!v)ok(stage.every(q=>q.alpha===0));const mesh=M.hudTerrainRows(w,w*.9,s,h*.8,h*.12,h*.3),j=M.hudRibJunctionTails(mesh,s);ok(j.length===(v?64:0)&&j.every(q=>Number.isFinite(q.ey)&&q.alpha<=.2592+1e-7));
const fog=M.radioFogStreaks(w,h*.65,s,1);ok(fog.length===10&&fog.every(q=>q.x>0&&q.x<w&&q.y>0&&q.y<h*.65&&q.alpha<=.14));
const nodes=M.avatarPcmNodes([{x:1,a:2},{x:4,a:5}],[v,-v],u);ok(nodes.length===(v>=.45?2:0)&&nodes.every(q=>q.alpha<=.55));
const pts=M.glitchWaveCurve(s,w,h,1),local=M.glitchPeakLocalTrace(pts,s);ok(local.length===159&&local.every(q=>q.alpha<=.37));if(!v)ok(local.every(q=>q.alpha===0));}}
const beam={x:20,y:30,tx:160,ty:90,spread:40,level:1};ok(JSON.stringify(M.clubBeamDust(beam,{level:1},1,0))!==JSON.stringify(M.clubBeamDust(beam,{level:1},1,1)));
for(let i=0;i<64;i++){const s=M.emptySignal();s.bands[i]=1;s.wave[i]=1;const j=M.hudRibJunctionTails(M.hudTerrainRows(1280,1100,s,550,90,200),s);ok(j.length===1);const a=M.stageWaveAccents(M.stageWavePoints(s,1280,720),s);ok(a.filter(p=>p.alpha>0).length<=4);const g=M.glitchPeakLocalTrace(M.glitchWaveCurve(s,1280,720,1),s);ok(g.filter(p=>p.alpha>0).length<=3);}
return n;})();
 console.log('Selected scene motion details: '+count+' assertions PASS');
}

// Independent animated tree sprites, projected floor contacts and localized optical surfaces.
{
 const M=await import('../web/engine.js');
 const count=(()=>{let n=0;const ok=(a,msg)=>{n++;if(!a)throw Error(msg||'selected larger scene '+n);};
for(const v of [0,.01,.1,.5,1]){
const s=M.emptySignal();s.bands.fill(v);s.bass=v;s.mid=v;s.high=v;s.energy=v;
for(const time of [0,.7,3.1,9.7]){
const event={seed:23,age:.22,life:.82,strength:v,high:v},pose=M.stagePigmentPose(event,1280,720),p=M.stagePigmentLobes(event,pose);ok(p.length===2&&p.every(q=>q.scale>=.4&&q.scale<=.58&&q.alpha>=0&&q.alpha<=.39));if(!v)ok(p.every(q=>q.alpha===0));
const tree=[212,402,308,68,158,33],b=M.sunsetTreeBounds(tree),m=M.sunsetTreeMotion(tree,time,v);ok(b.x<212&&b.y<68&&b.x+b.w>308&&b.y+b.h>402&&Math.abs(m.angle)<=.008+1e-9&&m.stretch>=.9975-1e-9&&m.stretch<=1.0025+1e-9);
const steps=M.walkStepPair(time),contacts=M.walkFootContacts(steps,640,500,2,-1,v);ok(contacts.length===steps.filter(q=>q.stance).length&&contacts.every(q=>q.r===28&&q.alpha<=.43&&Number.isFinite(q.x)));
const floor=M.clubFloorSpecular({tx:530,ty:554,spread:30,level:v});ok(floor.length<=12&&floor.every(q=>q.y>=M.clubFloorEdge(q.x)&&q.y<=600&&q.alpha<=.28));
const caustics=M.retroRoadCaustics(613,425,1,v,time);ok(caustics.length<=24&&caustics.every(q=>q.y>=435&&q.y<604&&q.alpha<=.19));if(!v)ok(caustics.length===0);
for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){const u=Math.min(w,h),a=M.haloCoverBandArcs(s,u*.15);ok(a.length===64&&a.every(q=>q.span<Math.PI/32&&q.alpha<=.48));const mesh=M.hudTerrainRows(w,w*.9,s,h*.8,h*.12,h*.3),f=M.hudLocalFacets(mesh,s);ok(f.length===(v?63:0)&&f.every(q=>q.alpha<=.2448+1e-8));
const mirror=M.radioMirrorStrips(w,Math.ceil(h*.24),s,time);ok(mirror[0].y===0&&mirror.at(-1).y+mirror.at(-1).h===Math.ceil(h*.24)&&mirror.every((q,i)=>q.h>0&&Math.abs(q.shift)<=w*.007&&(!i||q.y===mirror[i-1].y+mirror[i-1].h)));if(!v)ok(mirror.every(q=>q.shift===0));
const lamp=M.cassetteLampReflection(M.cassetteDeskLayout(w,h),w,h,s,time);ok(lamp.length===9&&lamp.every(q=>q.y>=0&&q.y<h&&q.rx>0&&q.ry>0&&q.alpha<=.235));
const pane=M.miamiPaneLight({x:w*.5,y:h*.6,w:w*.01},w,h,s);ok(pane.index>=0&&pane.index<64&&pane.alpha<=.34);
const g=M.glitchParticleAudio({x:2,y:5,size:3,alpha:.4,depth:.7,softness:.5},v,1);ok(g.x===2&&g.y===5&&g.size>=3&&g.size<=3.36+1e-9&&g.alpha>=.4&&g.alpha<=.48+1e-9);}}}
for(let i=0;i<64;i++){const s=M.emptySignal();s.bands[i]=1;ok(M.haloCoverBandArcs(s,100).filter(q=>q.alpha>0).length===1);const mesh=M.hudTerrainRows(1280,1100,s,550,90,200);ok(M.hudLocalFacets(mesh,s).length===(i===0||i===63?1:2));}
ok(JSON.stringify(M.avatarActiveRuns([0,1,1,0,0,2,0].map(a=>({a}))))==='[[0,3],[4,6]]');ok(M.avatarActiveRuns([{a:0},{a:0}]).length===0);ok(JSON.stringify(M.avatarActiveRuns([{a:1},{a:1}]))==='[[0,1]]');
return n;})();
 console.log('Selected substantial scene development: '+count+' assertions PASS');
}

{ const count=(M=>{let n=0;const ok=v=>{if(!v)throw Error('scene material assertion '+n);n++;};for(const v of [0,.15,.5,1])for(const t of [0,.45,2.1,8.5]){const s=M.emptySignal();s.bands.fill(v);s.bass=s.mid=s.high=v;
const p=M.stageFragmentMotion({x:12,y:5,r:4,alpha:.7},{high:v},{q:.5,r:100});ok(p.x>=12&&p.y>=5&&p.r<4&&p.alpha<.7);
const water=M.sunsetSpectralWater({cx:500,top:400,depth:100,rx:220},s,t);ok(water.length===(v?12:0)&&water.every(q=>q.y>400&&q.y<500&&q.span>0&&q.alpha<=.23));
const steps=M.walkStepPair(t),contacts=M.walkSolePressure(steps,200,400,2,-1,.7);ok(contacts.length===steps.filter(p=>p.stance).length&&contacts.every(q=>q.r>0&&q.alpha<=.35+1e-9&&q.y>400));
const floor=M.clubFloorCaustic({tx:530,ty:550,spread:45,level:v});ok(floor.length===(v?9:0)&&floor.every(q=>q.y>=M.clubFloorEdge(q.x)&&q.y<=600&&q.rx>0&&q.alpha<=.25));
const ring=M.haloCoverBandDepth(M.haloCoverBandArcs(s,100),100);ok(ring.length===(v?64:0)&&ring.every(q=>q.outer>q.inner&&q.alpha<=.2304+1e-9));
const mesh=M.hudTerrainRows(1280,1100,s,550,90,200);const f=M.hudLowerFacets(mesh,s);ok(f.length===(v?63:0)&&f.every(q=>q.alpha<=.1656+1e-9&&q.top===mesh[5][q.i]&&q.bottom===mesh[2][q.i]));
const pane={x:100,y:140,w:10,h:15},g=M.miamiPaneGlass(pane,M.miamiPaneLight(pane,1280,720,s),t);ok(g.x>=pane.x&&g.x+g.w<=pane.x+pane.w&&g.y+g.h<=pane.y+pane.h&&g.alpha<=.20);
const bars=[0,10,20,0,15,0].map((a,i)=>({a,x:i*10,f:i/5}));const wing=M.avatarWingInnerRuns(bars,s);ok(wing.length===(v?1:0)&&wing.every(q=>q.x===10&&q.ex===20&&q.a>0&&q.b>0&&q.alpha<=.2262+1e-9));
const mirror=M.radioSpectralMirror(1280,170,s,t);ok(mirror.length===12&&mirror.every(q=>Math.abs(q.shift)<=1280*.0105&&q.alpha>=.76&&q.alpha<=1));if(!v)ok(mirror.every(q=>q.shift===0&&q.alpha===1));
for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){const q=M.cassetteDeskLayout(w,h),d=M.cassetteDeskSpectrum(q,w,h,s,t);ok(d.length===(v?16:0)&&d.every(p=>p.y>=q.desk&&p.y<h&&p.x-p.span>=0&&p.x+p.span<=w&&p.alpha<=.25));}
const peak=M.glitchPeakSpectralHalo([{x:1,y:2,r:4,alpha:.48*v}])[0];ok(peak.rx>4&&peak.ry<4&&peak.alpha<=.1488+1e-9);
const road=M.retroWetAsphalt(613,425,1,v,t);ok(road.length===(v?13:0)&&road.every(q=>q.y>435&&q.y<604&&q.alpha<=.21&&q.rx>0&&q.ry>0));}
for(let i=0;i<64;i++){const s=M.emptySignal();s.bands[i]=1;ok(M.haloCoverBandDepth(M.haloCoverBandArcs(s,100),100).length===1);const mesh=M.hudTerrainRows(1280,1100,s,550,90,200);ok(M.hudLowerFacets(mesh,s).length===(i===0||i===63?1:2));}return n;})(await import('../web/engine.js'));console.log('Independent scene material responses: '+count+' assertions PASS'); }

{ const count=(M=>{let n=0;const ok=v=>{if(!v)throw Error('scene motion assertion '+n);n++;};const dims=[[1280,720],[720,1280],[720,720],[720,900]];
for(const v of [0,.1,.4,1])for(const t of [0,.24,1.7,9.3]){const s=M.emptySignal();s.bands.fill(v);s.bass=s.mid=s.high=s.energy=v;
const event={seed:23,age:.24,life:.82,strength:v,high:v},pose=M.stagePigmentPose(event,1280,720),cloud=M.stagePigmentVolumes(event,pose);ok(cloud.length===4&&cloud.every(p=>p.phase>=0&&p.phase<=24&&p.alpha>=0&&p.alpha<=.23&&p.scale>0));ok(M.stagePigmentVolumes(event,{...pose,q:1}).length===0);
const sea=M.sunsetSeaMotion(t,s);ok(sea.length===24&&sea.every(p=>p.y>=350&&p.y<=387&&p.span>0&&p.alpha<=.37+1e-9));ok(JSON.stringify(sea)!==JSON.stringify(M.sunsetSeaMotion(t+.5,s)));
for(const side of [-1,1]){const arms=Array.from({length:6},(_,i)=>M.walkCrowdArmPose(t,side,i,v));ok(arms.every(p=>Math.abs(Math.hypot(p.elbow[0]-p.shoulder[0],p.elbow[1]-p.shoulder[1])-22)<1e-8&&Math.abs(Math.hypot(p.hand[0]-p.elbow[0],p.hand[1]-p.elbow[1])-21)<1e-8));ok(new Set(arms.map(p=>JSON.stringify(p.hand))).size===6);}
const beam=M.clubBeamCrossSections({x:380,y:48,tx:540,ty:550,spread:62,level:v},t);ok(beam.length===(v?7:0)&&beam.every(p=>p.points.length===4&&p.alpha<=.12&&p.points.every(q=>q.every(Number.isFinite))));
for(const side of [-1,1]){const p=M.haloTunnelPanels(M.haloDrive(s),side,M.haloSpectrum(s,side).arcs);ok(p.length<=24&&p.every(q=>q.outer>q.inner&&q.end>q.start&&q.alpha<=.17));if(!v)ok(p.length===0);}
for(const [w,h] of dims){const clouds=M.sunsetMovingCloudPlan(w,h,t,s);ok(clouds.length===6&&clouds.every(p=>p.alpha<=.41+1e-9&&p.rx>0&&p.ry>0));
const mesh=M.hudTerrainRows(w,w*.9,s,h*.8,h*.12,h*.3),crest=M.hudMeasuredCrest(mesh,s);ok(crest.length===64&&crest.every((p,i)=>p.top>=mesh[9][i][1]-1e-9&&p.top<=p.base&&p.alpha<=.48));
const {hy}=M.miamiLayout(w,h),r=M.miamiBuildingReflections(M.miamiBuildingPlan(w,h),w,h,hy,s,t);ok(r.length<=215&&r.every(p=>p.y>hy&&p.y<h&&p.alpha<=.29));if(!v)ok(r.length===0);
const wings=M.avatarMeasuredWings(w,h,Math.min(w,h)*.15,s,100),before=M.avatarSpectrumBars(w,h,Math.min(w,h)*.15,s,100);ok(wings.every((a,j)=>a.bars.every((b,i)=>b.a===before[j].bars[i].a)));
const fog=M.radioVolumetricFog(w,h*.65,s,t);ok(fog.length===(v?12:0)&&fog.every(p=>p.x>0&&p.x<w&&p.y>0&&p.y<h*.65&&p.alpha<=.2));}
const wax=M.cassetteWaxVolume(t%1,v);ok(wax.rx>=1&&wax.ry>=.82&&wax.alpha<=.64+1e-9);
const p={x:640,y:450,depth:.8},g=M.glitchLocalDisplacement(p,1280,720,1,v,t,30,12);ok(Math.abs(g.x-p.x)<=1280*.008+1e-8&&Math.abs(g.y-p.y)<=720*.017+1e-8&&g.y>=720*.601);if(!v)ok(g===p);
const d=M.retroLightsDrive(s),b=M.retroMeasuredSpectrum(d,s);ok(b.length===64&&b.every((q,i)=>q.h>=d.bars[i].h&&q.tail>=d.bars[i].tail&&q.alpha<=.48));}
for(let i=0;i<64;i++){const s=M.emptySignal();s.bands[i]=1;s.energy=s.bass=1;for(const [w,h] of dims){const r=M.avatarMeasuredWings(w,h,100,s,100);ok(r.every(a=>a.bars.filter(b=>b.a>0).length>0&&a.bars.filter(b=>b.a>0).length<=5));}const d=M.retroLightsDrive(s),b=M.retroMeasuredSpectrum(d,s);ok(b.filter((q,j)=>q.h>d.bars[j].h).length===1);}
return n;})(await import('../web/engine.js'));console.log('Independent scene motion: '+count+' assertions PASS'); }

{const count=(M=>{let n=0;const ok=v=>{if(!v)throw Error('scene structure assertion '+n);n++;};for(const v of [0,.1,.5,1])for(const t of [0,.4,2,8.6]){const s=M.emptySignal();s.bands.fill(v);s.wave.fill(v);s.bass=s.mid=s.high=s.energy=v;
const floor=M.stagePigmentFloorScatter({x:600,y:230,r:50,expand:1.2,fade:v,color:'#ffffff'},1280,720,504);ok(floor.length===(v?8:0)&&floor.every(q=>q.y>=504&&q.y<720&&q.rx>0&&q.alpha<=.21));
const clouds=M.sunsetDetailedCloudMotion(t,s);ok(clouds.length===12&&clouds.every(p=>p.stretch>=.975-1e-9&&p.stretch<=1.025+1e-9));ok(JSON.stringify(clouds)!==JSON.stringify(M.sunsetDetailedCloudMotion(t+1,s)));
for(const kind of [4,5]){const p=M.walkBagPose(t,kind);ok(p.x===8&&p.y===-103&&Math.abs(p.angle)<=.1+1e-9&&p.stretch>=.988-1e-9);}
const cone=M.clubFallbackConePose({scale:1+.135*v,offset:.018*v,shade:.19*v});ok(cone.scale>=1&&cone.scale<=1.15&&cone.offset<=.025);
for(const side of [-1,1]){const p=M.haloTunnelFlow(M.haloDrive(s),side,M.haloSpectrum(s,side).arcs,t);ok(p.length<=26&&p.every(q=>q.end>q.start&&q.alpha<=.48));if(!v)ok(p.length===0);}
const pcm=M.hudPanelPcm(s,10,20,200,50);ok(pcm.length===64&&pcm[0].x===10&&pcm[63].x===210&&pcm.every(p=>p.y>=20&&p.y<=70));
for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){const {hy}=M.miamiLayout(w,h),b=M.miamiBarWaterMirror(M.miamiNeonBars(w,h,s),w,h,hy,t);ok(b.length<=768&&b.every(q=>q.y>=hy&&q.y+q.height<=h&&q.alpha<=.22));if(!v)ok(b.length===0);}
const bars=[0,10,0,0,10,15,0].map((a,i)=>({a,x:i*10})),samples=bars.map(()=>v);const edges=M.avatarMeasuredPcmEdges(bars,samples,720);ok(edges.length===1&&edges[0].x===40&&edges[0].ex===50);const surf=M.avatarWingSurface(bars,samples);ok(surf.length===3&&surf.every(q=>q.top<=q.core&&q.core<=q.bottom));
const tr=M.cassetteTransportPose(t,10);ok(tr.radii.every(q=>q>=.45-1e-9&&q<=.82+1e-9)&&Math.abs(tr.radii[0]**2+tr.radii[1]**2-.45**2-.82**2)<1e-8);ok(tr.angles.every(Number.isFinite));const no=M.cassetteTransportPose(t,0);ok(no.angles[0]===-t*1.8&&no.angles[1]===t*1.8);
const q=M.glitchParticleShape({x:1,y:2,size:3,depth:.8},v,t);ok(q.x===1&&q.y===2&&q.stretch>=1&&q.stretch<=1.4&&Math.abs(q.angle)<=.36);
const road=M.retroRoadBeam(613,425,1,v);ok(road.length===(v?3:0)&&road.every(q=>q.points.every(p=>p[1]>=435&&p[1]<=604)&&q.alpha<=.13));}
for(let i=0;i<100;i++){const a=M.cassetteTransportPose(i/10,10),b=M.cassetteTransportPose((i+1)/10,10);ok(a.radii[0]>=b.radii[0]&&a.radii[1]<=b.radii[1]&&a.angles[0]>=b.angles[0]&&a.angles[1]<=b.angles[1]);}return n;})(await import('../web/engine.js'));console.log('Scene structure and transport: '+count+' assertions PASS');}

{const count=(M=>{let n=0;const ok=v=>{if(!v)throw Error('scene feature assertion '+n);n++;};for(const v of [0,.03,.3,1])for(const t of [0,.3,2,9]){const s=M.emptySignal();s.bands.fill(v);s.wave.fill(v*.7);s.bass=s.mid=s.high=s.energy=v;
const tree=[212,380,308,68,158,33],p=M.sunsetTreeReflection(tree,t,v),base=M.sunsetTreeMotion(tree,t,v);ok(p.angle===base.angle&&p.stretch===base.stretch&&p.x===212&&p.y===380&&p.alpha<=.27+1e-9);
const garment=M.walkGarmentMotion(t,5);ok(Math.abs(garment.hem)<=2.1+1e-9&&Math.abs(garment.hair)<=3.05+1e-9);
const b=M.clubDisplaySpectrum(s,10,200,100,60);ok(b.length===96&&b.every(q=>q.height>=0&&q.height<=60&&q.y<=100));if(!v)ok(b.every(q=>q.height===0));else ok(b[95].height>b[0].height*.8);
const halo=M.haloPlaceholderTrace(s,100,100,50);ok(halo.length===64&&halo.every(q=>q.y>=83.5&&q.y<=116.5));if(!v)ok(halo.every(q=>q.y===100));
for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){const stage=M.stageWaveLobes(s,w,h);ok(stage.every(q=>q.alpha<=.32&&q.width>0));if(!v)ok(stage.length===0);
const m=M.hudMeasuredTerrain(w,w*.9,s,h*.8,h*.12,h*.3),a=M.hudTerrainRows(w,w*.9,s,h*.8,h*.12,h*.3);ok(m.every((row,j)=>row.every(([x,y],i)=>x===a[j][i][0]&&y<=a[j][i][1]+1e-8&&y>=h*.8-h*.3*j/9-h*.12*(j/9)**2-1e-8)));
const hy=M.miamiLayout(w,h).hy,ref=M.miamiWindowWaterPlan(M.miamiBuildingPlan(w,h),w,h,hy,s,t);ok(ref.length<=172&&ref.every(q=>q.y>=hy&&q.y<h&&q.alpha<=.187+1e-9));if(!v)ok(ref.length===0);
const arms=M.avatarMeasuredWings(w,h,100,s,100);for(const arm of arms){const peaks=M.avatarWingPeaks(arm.bars,s,720);ok(peaks.every(q=>q.alpha<=.62&&q.r>0));if(!v)ok(peaks.length===0);}
const glow=M.radioDisplayGlowPlan(M.radioDisplayBars(s,0,0,w,h));ok(glow.every(q=>q.alpha<=.27&&q.ry>0));if(!v)ok(glow.length===0);}
const hue=M.glitchGroupHue(320,[v,v,v],0,3);ok(hue>=0&&hue<360);if(!v)ok(hue===320);}
for(let i=1;i<99;i++){const t=i/10,dt=.0001,a=M.cassetteTransportPose(t-dt,10),b=M.cassetteTransportPose(t+dt,10),m=M.cassetteTransportPose(t,10),v0=(a.angles[0]-b.angles[0])/(2*dt)*m.radii[0],v1=(b.angles[1]-a.angles[1])/(2*dt)*m.radii[1];ok(Math.abs(v0-v1)<1e-7&&v0>0);}
return n;})(await import('../web/engine.js'));console.log('Selected scene visual response and transport: '+count+' assertions PASS');}

{const count=(M=>{let n=0;const ok=v=>{if(!v)throw Error('selected scene feature assertion '+n);n++;};for(const v of [0,.1,.5,1])for(const t of [0,.4,1.7,8.5]){const s=M.emptySignal();s.bands.fill(v);s.wave.fill(v*.4);s.bass=s.mid=s.high=s.energy=v;
for(const side of [-1,1]){const p=M.stageIndependentLamp(1280,720,t,s,side),base=M.stageLampPose(1280,720,t,s,side);ok(p.power>=base.power&&p.power<=1&&p.spread>=base.spread);}
const clouds=M.sunsetFarCloudMotion(t,s);ok(clouds.length===24&&clouds.every(q=>q.stretch>=.96-1e-9&&q.stretch<=1.04+1e-9));ok(JSON.stringify(clouds)!==JSON.stringify(M.sunsetFarCloudMotion(t+1,s)));
for(let i=0;i<6;i++){const a=M.walkEyeOpening(t,i);ok(a>=.07&&a<=1);}
const rings=M.clubSuspensionProfile({scale:1+.13*v,offset:.018*v,drive:v});ok(rings.length===5&&rings.every(q=>q.radius<=.91+1e-9&&q.radius>0&&q.alpha<=.35+1e-9));
for(const side of [-1,1]){const p=M.haloRimSpectrum(Array(12).fill(v),.84,side);ok(p.length===(v?24:0)&&p.every(q=>q.a>=side*Math.PI/2-.84&&q.b<=side*Math.PI/2+.84&&q.alpha<=.52));}
for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){const mesh=M.hudTerrainRows(w,w*.9,s,h*.8,h*.12,h*.3),d=M.hudMeasuredDiagonals(mesh,s);ok(d.length===(v?93:0)&&d.every(q=>q.alpha<=.38+1e-9));const sky=M.miamiSkylineBuffer(w,h);ok(sky.width<=1600&&sky.height>0&&sky.logicalHeight===M.miamiLayout(w,h).hy+2);const arms=M.avatarRenderWings(w,h,100,s,100),before=M.avatarMeasuredWings(w,h,100,s,100);ok(arms.every((a,j)=>a.bars.every((b,i)=>b.a>=before[j].bars[i].a-1e-9&&b.a<=100+1e-9&&(before[j].bars[i].a>0||b.a===0))));}
const r=M.radioDiaphragm(v);ok(r.cone>=.83&&r.cone<=.852+1e-9&&r.ribs.every(q=>q<r.cone));const mir=M.cassetteArtMirrorSlices(1000,400,s,t);ok(mir.length===10&&mir.every(q=>q.alpha>=.72&&q.alpha<=1&&Math.abs(q.offset)<=3.5&&q.y+q.height<=400));if(!v)ok(mir.every(q=>q.offset===0&&q.alpha===1));const levels=M.glitchMeasuredGroupLevels([0,v,0],[0,1,2]);ok(levels[0]===0&&levels[1]===v&&levels[2]===0);const p={x:400,y:480,depth:.7},q=M.glitchWaveRipple(p,1280,720,1,v,t,9,3);ok(q.x===p.x&&Math.abs(q.y-p.y)<=720*.007+1e-8&&q.y>=720*.601);if(!v)ok(q===p);const grid=M.retroLampLensGrid(v);ok(grid.length===7&&grid.every(q=>q.y*q.y+q.half*q.half<=3.18**2+1e-9&&q.alpha<=.18));}
return n;})(await import('../web/engine.js'));console.log('Selected scene animated surfaces: '+count+' assertions PASS');}

{const M=await import('../web/engine.js');const count=((M)=>{let n=0;const ok=(x,msg)=>{if(!x)throw Error(msg);n++;};
for(const t of [0,.13,1.7,10,600,21600])for(const v of [0,.03,.27,.65,1]){
const s=M.emptySignal();s.bands.fill(v);s.bass=s.mid=s.high=s.energy=v;
const q=M.localOpticalSweep(v,t,3,4);ok(q.start>=0&&q.end<=4+1e-9&&q.end>q.start&&q.alpha===.38*v,'sweep');
const lamp=M.stageIndependentLamp(1280,720,t,s,-1),beam=M.stageBeamFilaments(lamp,s,t);ok(beam.length===(v&&lamp.power?6:0)&&beam.every(p=>p.alpha>0&&p.alpha<=.21&&[...p.a,...p.b].every(Number.isFinite)),'stage');
const sea=M.sunsetSeaCrests(t,s);ok(sea.length===(v?24:0)&&sea.every(p=>p.b>p.a&&p.alpha<=.25),'sea');
for(let i=0;i<6;i++){const p=M.walkFaceDetail(t,i);ok(p.open>=.07&&p.open<=1&&p.iris<=.78&&Math.abs(p.brow)<=.28,'walk');}
const rings=M.clubSuspensionSegments({scale:1+.13*v,offset:.018*v,drive:v},t);ok(rings.length===(v?5:0)&&rings.every(p=>p.radius<=.91+1e-9&&p.a<p.b&&p.alpha<=.38),'club');
for(const side of [-1,1]){const rim=M.haloRimTravel(Array(12).fill(v),.84,side,t);ok(rim.length===(v?24:0)&&rim.every(p=>p.a>=side*Math.PI/2-.84-1e-9&&p.b<=side*Math.PI/2+.84+1e-9&&p.a<p.b),'halo');const cone=M.radioLocalConeArcs(v,s,side);ok(cone.length===(v?7:0)&&cone.every(p=>p.radius<M.radioDiaphragm(v).cone&&p.alpha<=.35),'radio');}
for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){const mesh=M.hudTerrainRows(w,w*.9,s,h*.8,h*.12,h*.3),facets=M.hudFacetHighlights(mesh,s,t);ok(facets.length===M.hudMeasuredDiagonals(mesh,s).length&&facets.every(p=>[...p.a,...p.b].every(Number.isFinite)&&p.alpha<=.38),'hud');for(const a of M.avatarRenderWings(w,h,100,s,100)){const p=M.avatarWingSheen(a.bars,t,Math.min(w,h));ok(p.length===a.bars.filter(b=>b.a>0).length&&p.every(q=>q.inner>=0&&q.outer>=q.inner&&q.alpha<=.38),'avatar');}}
const roof=M.miamiRoofSegments(48,v,t,7);ok(roof.length===(v?1:0)&&roof.every(p=>p.x>=0&&p.x+p.width<=48&&p.alpha<=.38),'miami');
const mirror=M.cassetteMirrorOptics(1000,400,s,t);ok(mirror.length===10&&mirror.every(p=>p.stretch>=.988-1e-8&&p.stretch<=1.012+1e-8&&p.y+p.height<=400&&p.alpha>=.72),'cassette');if(!v)ok(mirror.every(p=>p.stretch===1),'cassette silence');
const g={depth:.7,angle:.15,stretch:1.2,alpha:.5,x:20,y:30},p=M.glitchParticleOptics(g,v,t);ok(p.x===g.x&&p.y===g.y&&p.stretch>=g.stretch&&p.alpha<=1&&(!v?p===g:true),'glitch');
const grid=M.retroLensCrossGrid(v);ok(grid.length===5&&grid.every(p=>p.x*p.x+p.half*p.half<=3.18**2+1e-9&&p.alpha<=.13),'retro');}
for(let i=0;i<64;i++){const s=M.emptySignal();s.bands[i]=1;ok(M.sunsetSeaCrests(.7,s).length>0,'sea coverage');ok([-1,1].some(side=>M.radioLocalConeArcs(.4,s,side).length>0),'radio coverage');}return n;})(M);console.log('Local scene optical geometry: '+count+' assertions PASS');}

{const M=await import('../web/engine.js');const count=((M)=>{
let n=0;const ok=(x,msg)=>{if(!x)throw Error(msg);n++;};
for(const t of [0,.12,1.6,7,600,21600])for(const v of [0,.03,.25,.65,1]){
 const s=M.emptySignal();s.bands.fill(v);s.wave.fill(v*.5);s.bass=s.mid=s.high=s.energy=s.beat=v;s.duration=240;
 for(const q of [0,.1,.5,.9,1]){const a=M.stagePigmentStretch({seed:14,high:v},{q});ok(a.x>=1-1e-9&&a.x<=1.38+1e-9&&a.y>=.84-1e-9&&a.y<=1+1e-9,'pigment');}
 for(let i=0;i<2;i++){const a=M.sunsetReelGeometry(t,240,i),b=M.cassetteTransportPose(t,240);ok(a.radius===b.radii[i]&&a.angle===b.angles[i],'sunset');const p=M.cassetteTapeWinding(t,240,i);ok(p.length===8&&p.every(q=>q.radius>=.34&&q.radius<=a.radius&&q.b>q.a&&q.alpha<=.21),'tape');}
 for(let i=0;i<6;i++){const p=M.walkClothingFolds(t,i);ok(p.length===4&&p.every(q=>q.ey>q.y&&q.alpha>=.24-1e-9&&q.alpha<=.36+1e-9),'walk');}
 for(const kind of ['pink','blue'])for(let i=0;i<4;i++){const p=M.clubMeasuredMembrane(s,kind,t,i,0),base=M.clubMembrane(s,kind,t,i);ok(p.drive>=base.drive&&p.drive<=1&&p.scale>=base.scale-1e-9&&p.scale<=1.15+1e-9&&p.offset<=.024&&p.shade<=.23,'club');}
 const facets=M.haloCoverFacets(s,100,t);ok(facets.length===(v?64:0)&&facets.every(q=>q.inner<=q.mid&&q.mid<=q.outer&&q.alpha<=.202),'halo');
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){const rows=M.hudAnimatedTerrain(w,w*.9,s,h*.8,h*.12,h*.3,t),base=M.hudMeasuredTerrain(w,w*.9,s,h*.8,h*.12,h*.3);ok(rows.length===base.length&&rows.every((row,j)=>row.every((p,i)=>p[0]===base[j][i][0]&&p[1]<=h*.8+1e-9&&p[1]>=h*.8-h*.3*j/9-h*.12*(j/9)**2-1e-9)),'hud');if(!v)ok(JSON.stringify(rows)===JSON.stringify(base),'hud silence');
 const hy=M.miamiLayout(w,h).hy,bars=M.miamiNeonBars(w,h,s),water=M.miamiWaterFacetPlan(bars,w,h,hy,t);ok(water.every(p=>p.y>hy&&p.y<h&&p.alpha>0&&p.alpha<=.18),'miami');
 for(const a of M.avatarRenderWings(w,h,100,s,100)){const p=M.avatarWingFacets(a.bars,a.bars.map(()=>v));ok(p.every(q=>q.a.a>0&&q.b.a>0&&q.k>=.38&&q.k<=.62&&q.alpha<=.29+1e-9),'avatar');if(!v)ok(!p.length,'avatar silence');}}
 for(const side of [-1,1]){const p=M.radioConeSurface(v,s,side);ok(p.length===(v?6:0)&&p.every(q=>q.inner<q.outer&&q.outer<M.radioDiaphragm(v).cone&&q.alpha<=.18),'radio');}
 const pts=Array.from({length:127},(_,i)=>[i*8,300+Math.sin(i)]),g=M.glitchWaveFacetPlan(pts,s,720);ok(g.length===(v?126:0)&&g.every(q=>q.d>0&&q.d<=8.64+1e-9&&q.alpha<=.20),'glitch');
 const road=M.retroRoadReflectivePatches({flare:v},t);ok(road.length===(v?18:0)&&road.every(p=>p.y>435&&p.y<604&&p.alpha<=.15),'retro');
}
for(let i=0;i<64;i++){const s=M.emptySignal();s.bands[i]=1;ok(M.haloCoverFacets(s,100,1).length>0,'halo coverage');ok(M.glitchWaveFacetPlan(Array.from({length:127},(_,i)=>[i,20]),s,720).length>0,'wave coverage');}
return n;})(M);console.log('Active scene material geometry: '+count+' assertions PASS');}

{const M=await import('../web/engine.js');const count=((M)=>{
let n=0;const ok=(x,msg)=>{if(!x)throw Error(msg);n++;};
for(const t of [0,.1,1.7,8,600,21600])for(const v of [0,.03,.25,.65,1]){
const s=M.emptySignal();s.bands.fill(v);s.wave.fill(v*.5);s.bass=s.mid=s.high=s.energy=s.beat=v;s.duration=240;
const event={seed:17,high:v},pose={q:.4},a={x:9,y:7,r:2,alpha:.3},b=M.stageFragmentAligned(a,event,pose),d=M.stagePigmentStretch(event,pose);ok(Math.abs(Math.hypot(b.x,b.y)-Math.hypot(a.x*d.x,a.y*d.y))<1e-9&&b.r===a.r,'stage alignment');
for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){for(const p of M.sunsetPools(w,h)){const a=M.sunsetWaterRefraction(p,t,s);ok(a.length===16&&a.every(q=>Math.abs(q.shift)<=p.rx*.035+1e-9&&q.stretch>=.975&&q.stretch<=1.025),'water');if(!v)ok(a.every(q=>q.shift===0&&q.stretch===1),'water silence');}}
for(const side of [-1,1]){const p=M.walkStep(t,side),q=M.walkSoleShape(p);ok(q.toe>=17.3&&q.toe<=18&&q.top>=-1.05-1e-9&&q.top<=.2&&q.sole<=.7,'shoe');}
const mesh=M.clubConeMesh({drive:v,scale:1+.13*v,offset:.018*v});ok(mesh.length===24&&mesh.every(q=>Math.hypot(q.ex,q.ey)<=.74+1e-9&&q.alpha<=.175+1e-9),'club');
const hud=M.hudPanelSegments(v,64);ok(hud.length===8&&hud.every(q=>q.y>=0&&q.y+q.h<=64&&q.alpha>=0&&q.alpha<=1)&&Math.abs(hud.reduce((s,q)=>s+q.alpha,0)-v*8)<1e-8,'hud');
const fr=M.miamiPalmFronds(9,t,v);ok(fr.length===7&&fr.every(q=>q.alpha===.16*v&&[q.x,q.y,q.ex,q.ey].every(Number.isFinite)),'palm');
const ar=M.avatarRingSurfaces(s,100);ok(ar.length===(v?64:0)&&ar.every(q=>q.a<q.b&&q.outer>=q.inner&&q.end>=q.inner&&q.alpha<=.224+1e-9),'avatar');
for(const [w,h] of [[1000,400],[64,6],[720,900]]){const a=M.radioMirrorStretchPlan(w,h,s,t);ok(a.reduce((n,p)=>n+p.h,0)===h&&a.every(q=>q.stretch>=.98&&q.stretch<=1.02),'radio');}
for(let i=0;i<7;i++)ok(Math.abs(M.cassetteGlobeTileDrive(s,i,3)-v)<1e-7,'globe');
for(const layer of [0,1]){const q={x:2,y:3,depth:.7,softness:.4,size:1.2,alpha:.85},a=M.glitchParticleCombined(q,v,layer,t),b=M.glitchParticleOptics(M.glitchParticleShape(M.glitchParticleAudio(q,v,layer),v,t),v,t);ok(Object.keys(b).every(k=>Math.abs(a[k]-b[k])<1e-12),'glitch exact');}
for(const side of [0,1]){const a=M.retroHeadlightLocal(s,side,v);ok(a>=0&&a<=1&&(!v?a===0:true),'retro');}
}
for(let i=0;i<64;i++){const s=M.emptySignal();s.bands[i]=1;const a=M.retroHeadlightLocal(s,0,0),b=M.retroHeadlightLocal(s,1,0);ok(a>0||b>0,'headlight spectrum');}
return n;})(M);console.log('Active scene surface and motion: '+count+' assertions PASS');}

{const M=await import('../web/engine.js');const count=((M)=>{
let n=0;const ok=(x,m)=>{if(!x)throw Error(m);n++;};
for(const t of [0,.13,1.7,9,600,21600])for(const v of [0,.03,.25,.65,1]){
const s=M.emptySignal();s.bands.fill(v);s.wave.fill(v*.4);s.bass=s.mid=s.high=s.energy=s.beat=v;s.duration=240;
for(const side of [-1,1]){const l=M.stageIndependentLamp(1280,720,t,s,side);ok(M.stageBeamFilaments(l,s,t,side).every(q=>q.alpha<=.21),'stage');}
const rings=M.sunsetSuspensionGeometry(v);ok(rings.length===5&&rings.every(q=>q.radius>=.71&&q.radius<=.83+1e-9&&q.alpha<=.3+1e-9),'suspension');
const tape=M.sunsetTapePath(t,240);ok(tape.r0>=2.925-1e-9&&tape.r1>=2.925-1e-9&&tape.points[0][1]===142+tape.r0,'tape');
ok(M.walkSleeveFoldPlan(t).length===3&&M.walkSleeveFoldPlan(t).every(q=>[...q.a,...q.b,...q.c].every(Number.isFinite)),'sleeve');
const c=M.clubDisplayCells({x:10,y:20,width:3,height:40*v});ok(c.length===(v?10:0)&&c.every(q=>q.y>=20&&q.y+q.h<=20+40*v+1e-9),'display');
for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){
for(const p of M.sunsetPools(w,h)){const a=M.sunsetReflectiveWaveEdges(p,s,t);ok(a.length===(v?16:0)&&a.every(q=>q.y>=p.top&&q.y<=p.bottom&&q.alpha<=.20),'water');}
const mesh=M.hudAnimatedTerrain(w,w*.9,s,h*.8,h*.12,h*.3,t),rb=M.hudTerrainRibSegments(mesh,s);ok(rb.length===(v?32:0)&&rb.every(q=>q.points.length===8&&q.alpha<=.20),'terrain');
const bars=M.miamiNeonBars(w,h,s);ok(bars.every(b=>{const q=M.miamiSpectrumCore(b,720);return q.height<=b.base-b.y+1e-8&&q.alpha<=.48;}),'miami');
const a=M.avatarRenderWings(w,h,100,s,100),b=M.avatarMeasuredWings(w,h,100,s,100);ok(a.every((arm,j)=>arm.bars.every((p,i)=>{const q=b[j].bars[i],x=clampTest(q.a/100);return Math.abs(p.a-Math.min(100,q.a*(1+(.10+.27*q.f)*(1-x))))<1e-8&&p.x===q.x;})),'avatar equivalence');
}
for(const [w,h] of [[100,60],[31,39],[250,240]]){const g=M.radioGrilleGeometry(w,h);ok(g.holes.length>0&&g.holes.every(([x,y])=>x>0&&x<w&&y>0&&y<h),'grille');}
const g={x:100,y:100,bw:300,bh:200,dx:20,dy:20,tilt:10,taper:5};const a=M.cassetteCableLocalPose(g,s,t,1280,720),b=M.cassetteCablePose(g,s,t,1280,720);ok(a.end.every((x,i)=>x===b.end[i])&&a.points.slice(4).every((q,i)=>q.every((x,j)=>x===b.points[i+4][j])),'cable endpoints');
const batch=M.glitchParticleBatches([{alpha:.1},{alpha:.9}],1);ok(batch.batches[1].length===1&&batch.batches[2].length===1&&batch.sums[1]+batch.sums[2]===1,'batch');
ok(M.retroHeadlightPair(s,v).every(x=>x>=0&&x<=1),'headlights');
}
function clampTest(v){return Math.max(0,Math.min(1,v));}
for(let i=0;i<64;i++){const s=M.emptySignal();s.bands[i]=1;const a=M.avatarRenderWings(1280,720,100,s,100),b=M.avatarMeasuredWings(1280,720,100,s,100);ok(a.every((arm,j)=>arm.bars.every((p,i)=>{const q=b[j].bars[i];return Math.abs(p.a-Math.min(100,q.a*(1+(.10+.27*q.f)*(1-clampTest(q.a/100)))))<1e-8;})),'isolated band');}
return n;})(M);console.log('Active scene material and shared geometry: '+count+' assertions PASS');}

{const M=await import('../web/engine.js');const count=((M)=>{
let n=0;const ok=(x,m)=>{if(!x)throw Error(m);n++;};
for(const t of [0,.12,1.7,9,600,21600])for(const v of [0,.03,.25,.65,1]){
const s=M.emptySignal();s.bands.fill(v);s.wave.fill(v*.4);s.bass=s.mid=s.high=s.energy=s.beat=v;s.duration=240;
const a=M.stageFloorPigmentPose({seed:7,high:v},{q:.5,r:10,fade:.5,expand:1});ok(a.r>=9&&a.r<=12&&a.fade===.5,'stage');
for(const side of [-1,1]){const a=M.sunsetDriverLocalPulse(s,side);ok(a>=M.sunsetDriverPulse(s,side)&&a<=1,'sunset driver');const ribs=M.haloConnectedRibs({body:v,flash:v},side,Array(12).fill(v)),b=M.haloRibEdgeBatches({body:v,flash:v},side,Array(12).fill(v));ok(b.reduce((n,q)=>n+q.items.length,0)===ribs.length&&b.every(q=>q.alpha<=.24+1e-9),'halo');}
ok(M.sunsetGlassReelReflection(t,240).every(q=>q.r>=2.925-1e-9&&q.r<=5.33+1e-9),'reels');
for(let i=0;i<6;i++){const p=M.walkCrowdCoatContour(t,i);ok(p.left>=-16&&p.right<=18&&p.bottom>=-67,'coat');}
const cells=M.clubFixedDisplayCells({x:10,y:60-40*v,width:3,height:40*v},40);ok(cells.length<=10&&cells.every(q=>q.y>=60-40*v-1e-8&&q.y+q.h<=60+1e-8&&q.alpha<=1),'club cells');
for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){const a=M.hudAnimatedTerrain(w,w*.9,s,h*.8,h*.12,h*.3,t),b=M.hudOrderedTerrain(a);ok(b.every((r,j)=>r.every((p,i)=>p[0]===a[j][i][0]&&(!j||p[1]<=b[j-1][i][1]))),'hud ordered');
const hy=M.miamiLayout(w,h).hy,bars=M.miamiNeonBars(w,h,s),water=M.miamiMirrorWavePlan(bars,w,h,hy,t);ok(water.every(q=>Math.abs(q.shear)<=q.width*.45+1e-9&&q.y>=hy),'miami');
for(const a of M.avatarRenderWings(w,h,100,s,100)){const pcm=a.bars.map(()=>v),p=M.avatarWingFacets(a.bars,pcm),b=M.avatarFacetBatches(a.bars,pcm);ok(b.reduce((n,q)=>n+q.items.length,0)===p.length&&b.every(q=>q.alpha>=.13-1e-9&&q.alpha<=.29+1e-8),'avatar');}
const b2=M.cassetteWindowColorCells(M.cassetteWindowSpectrum(s,w,h));ok(b2.length===(v?80:0)&&b2.every(q=>q.core<=q.width&&q.alpha<=.4),'cassette');}
const b={x:10,y:20,width:5,height:10*v,level:v},d=M.radioDisplayCellPlan(b);ok(d.length===(v?8:0)&&d.every(q=>q.height>0&&q.y+q.height<=b.y+b.height+1e-9),'radio');
for(const stride of [1,2]){const q={size:1.2,depth:.7,softness:.5,stretch:1+.4*v,angle:t},a=M.glitchParticleEllipse(q,stride);for(const k of [a.halo,.86]){const r=q.size*(stride===2?1.17:1)*k;ok(Math.abs(a.rx*k-r*q.stretch)<1e-9&&Math.abs(a.ry*k-r*(.83+.17*q.depth)/Math.sqrt(q.stretch))<1e-9,'ellipse equivalent');}}
const retro=M.retroMeasuredSpectrum(M.retroLightsDrive(s),s);ok(retro.every(b=>M.retroSpectrumCoreSegments(b).every(q=>q.y<=q.end&&q.alpha<=.45)),'retro');
}
return n;})(M);console.log('Active recovery scene geometry: '+count+' assertions PASS');}

{const M=await import('../web/engine.js');const count=(function check(M){
let n=0;const ok=(x,m)=>{if(!x)throw Error(m);n++;};
for(const t of [0,.13,.73,2.4,45,21600])for(const v of [0,.02,.23,.52,1]){
 const s=M.emptySignal();s.bands.fill(v);s.wave.fill(v);s.bass=s.mid=s.high=s.energy=s.beat=v;
 const p=M.stageFloorPigmentPose({seed:7,high:v},{q:.5,r:10,expand:1,fade:.7,x:300,y:100,color:'#aa7733'}),f=M.stagePigmentFloorScatter(p,1280,720,400);ok(f.length===8&&p.floorAspect>=1&&f.every(q=>q.rx>0&&q.y>=400&&q.alpha<=.21),'pigment reflection');
 for(const side of [-1,1]){const a=M.sunsetDriverLocalPulse(s,side);ok(a>=0&&a<=1&&(!v?a===0:a>0),'reel light');}
 for(let i=0;i<6;i++){const p=M.walkCrowdCoatContour(t,i),a=M.walkCoatHemSeam(p);ok(a[0][0]>p.left&&a[2][0]<p.right&&a[0][1]<p.bottom&&a[2][1]<p.bottom,'coat seam');}
 const b={x:10,y:60-40*v,width:4,height:40*v,base:60,level:v};for(const q of M.clubFixedDisplayCells(b,40)){const k=M.clubCellCore(q);ok(k.x>=q.x&&k.y>=q.y&&k.x+k.w<=q.x+q.w+1e-8&&k.y+k.h<=q.y+q.h+1e-8,'club cell');}
 for(const side of [-1,1])for(const q of M.haloConnectedRibs({body:v,flash:v},side,Array(12).fill(v))){const z=M.haloRibInset(q);ok(z.a>=0&&z.a<=q.a&&z.b>=0&&z.b<=q.b,'halo inset');}
 const mesh=[[[0,40]],[[0,40]],[[0,40]],[[0,10]]],ord=M.hudOrderedTerrain(mesh);ok(ord[0][0][1]===40&&ord[3][0][1]===10&&ord.every((r,j)=>!j||r[0][1]<ord[j-1][0][1]),'terrain separation');
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){const hy=M.miamiLayout(w,h).hy;const water=M.miamiMirrorWavePlan(M.miamiNeonBars(w,h,s),w,h,hy,t);ok(water.every(q=>q.taper>=.7&&q.taper<=1&&Math.abs(q.shear)<=q.width*.45+1e-9),'water perspective');for(const arm of M.avatarRenderWings(w,h,100,s,100)){const p=M.avatarWingFacets(arm.bars,arm.bars.map((_,i)=>i%2?v:0));ok(p.every(q=>q.kA>=.38&&q.kA<=.62&&q.kB>=.38&&q.kB<=.62&&(!v||q.kA!==q.kB)),'wing facets');}
 const cores=M.cassetteWindowColorCells(M.cassetteWindowSpectrum(s,w,h)).map(M.cassetteCoreTaper);ok(cores.length===(v?80:0)&&cores.every(q=>q.bottom<=q.w&&q.alpha<=.4),'cassette taper');}
 const cells=M.radioFixedDisplayCells(b,40);ok(cells.length===Math.ceil(v*8)&&cells.every(q=>q.y>=b.y-1e-8&&q.y+q.height<=b.base+1e-8&&q.alpha<=1),'radio grid');
 const lo=M.glitchParticleBatchTone(200,1,v),hi=M.glitchParticleBatchTone(200,2,v);ok(lo.hue<=hi.hue&&lo.light<hi.light&&hi.light<=79,'particle contrast');
 const retro=M.retroMeasuredSpectrum(M.retroLightsDrive(s),s);ok(retro.every(b=>M.retroSpectrumCoreSegments(b).every(q=>q.y<=q.end&&q.alpha<=.45)),'retro measured');
}
return n;
})(M);console.log('Active scene surface refinement: '+count+' assertions PASS');}

{const M=await import('../web/engine.js');const count=(function check(M){
 let n=0;const ok=(x,m)=>{if(!x)throw Error(m);n++;};
 for(const t of [0,.27,1.4,8,600,21600])for(const v of [0,.03,.3,.7,1]){
 const s=M.emptySignal();s.bands.fill(v);s.wave.fill(v);s.bass=s.mid=s.high=s.energy=v;
 const p=M.stageFragmentReflectionPlan({seed:7,high:v,strength:v},{q:.5,fade:.8,r:20,expand:1,angle:t,x:250,y:150},1280,720,400);ok(p.every(q=>q.y>=400&&q.y<=720&&q.x>=0&&q.x<=1280&&q.rx>0&&q.ry>0&&q.alpha<=.19),'stage reflection');
 ok(M.sunsetRefractionDrive(v,s,.8)>=v&&M.sunsetRefractionDrive(v,s,.8)<=1,'sunset bass refraction');
 for(let i=0;i<6;i++)for(const q of M.walkClothingFolds(t,i)){const z=M.walkFoldSurface(q);ok(z.x>q.x&&z.cx>q.cx&&z.alpha<=q.alpha,'cloth');}
 const bars=M.clubDisplaySpectrum(s,0,200,50,40),cells=M.clubDisplayPlan(bars,40);ok(cells.length<=960&&cells.every(q=>q.coreAlpha<=.25&&q.alpha<=1&&q.y+q.h<=50+1e-8)&&(!v?cells.length===0:true),'club');
 for(const sign of [-1,1])for(const p of M.haloConnectedRibs({body:v,flash:v},sign,Array(12).fill(v))){const a=M.haloRibFacet(p,sign*Math.PI/2,sign);ok(a.length===4&&a.every(q=>q.every(Number.isFinite))&&a[0][0]===a[3][0]&&a[1][0]===a[2][0],'halo');}
 const mesh=Array.from({length:10},(_,j)=>Array.from({length:64},(_,i)=>[i,40-j]));
 const ribs=M.hudFullRibPlan(mesh,s);ok(ribs.length===(v?64:0)&&ribs.every(q=>q.points.length===8&&q.alpha<=.20),'hud');
 const z=M.miamiReflectionCrest({x:20,y:50,width:5,height:20,shear:2,alpha:v*.22},t);ok(z.y>=50&&z.y<=70&&z.span<=2.5&&z.alpha<=.15,'miami');
 const b=M.radioDisplayBars(s,0,0,200,80),batch=M.radioCellBatches(b,24);ok(batch.length<=6&&batch.reduce((n,z)=>n+z.items.length,0)===b.reduce((n,z)=>n+M.radioFixedDisplayCells(z,24).length,0)&&batch.every(z=>z.alpha<=.36),'radio batches');
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]])ok(M.cassetteWindowReflections(s,w,h).every(q=>q.alpha<=.13&&q.width>0&&q.height>0),'window glass');
 const pts=Array.from({length:64},(_,i)=>[i,100+Math.sin(i)*10]);const f=M.glitchWaveFacetBatches(pts,s,720),edges=new Map();for(const q of f.flatMap(b=>b.items)){for(const [k,d] of [[q.a,q.da],[q.b,q.db]]){ok(!edges.has(k)||edges.get(k)===d,'connected wave');edges.set(k,d);}}ok(f.length<=4&&(!v?f.length===0:true),'wave bins');
 const road=M.retroSignalReflectionPatches([0,v,0]);ok(road.length===(v?6:0)&&road.every(q=>q.i===1&&q.alpha<=.17&&q.depth>0),'traffic reflection');
 }
 for(let i=0;i<64;i++){const s=M.emptySignal();s.bands[i]=1;const a=M.avatarRingIsolatedFacets(s,100);ok(a.length>0&&a.every(q=>q.outer>q.inner&&q.b>q.a&&q.alpha>0),'ring single band');}
 return n;
})(M);console.log('Active scene reflected and connected surfaces: '+count+' assertions PASS');}

{const M=await import('../web/engine.js');const count=(function check(M){
 let n=0;const ok=(x,m)=>{if(!x)throw Error(m);n++;};
 for(const t of [0,.13,.87,3,600,21600])for(const v of [0,.03,.28,.7,1]){
 const s=M.emptySignal();s.bands.fill(v);s.wave.fill(v);s.bass=s.mid=s.high=s.energy=v;
 const event={seed:7,high:v,strength:v},p={q:.5,fade:.8,r:20,expand:1,angle:t,x:250,y:150},f=M.stageLiveFragments(event,p);
 ok(JSON.stringify(M.stageFragmentReflectionPlan(event,p,1280,720,400,f))===JSON.stringify(M.stageFragmentReflectionPlan(event,p,1280,720,400)),'shared pigment');
 const style=M.sunsetBrushStyle(null,32),custom=M.sunsetBrushStyle('custom',32);ok(style.font.includes('Bad Script')&&style.brushWidth>0&&custom.font==='custom'&&!custom.brushWidth,'brush');
 for(const far of [false,true])ok(M.walkCrowdTrouserFolds([10,20],[20,40],v*12.5,far).every(q=>q.alpha>0&&q.alpha<.54),'trousers');
 const bars=M.clubDisplaySpectrum(s,0,200,50,40),g=M.clubDisplayGlassPlan(bars,50,40);ok(g.length===(v?12:0)&&g.every(q=>q.width>0&&q.alpha<=.085&&q.y===10),'club glass');
 for(const sign of [-1,1])for(const p of M.haloConnectedRibs({body:v,flash:v},sign,Array(12).fill(v))){const q=M.haloFacetCap(p,sign*Math.PI/2,sign);ok(q.radius===p.outer&&q.b>=q.a&&q.b-q.a<=.026+1e-9,'halo cap');}
 const mesh=Array.from({length:10},(_,j)=>Array.from({length:64},(_,i)=>[i,40-j-v*Math.sin(i*.2)]));const cells=M.hudSlopeCells(mesh,s);ok(cells.length===(v?252:0)&&cells.every(q=>q.points.length===4&&q.alpha<=.10),'hud cells');
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){
 const b=M.miamiNeonBars(w,h,s),z=M.miamiCoreBatches(b,Math.min(w,h));ok(z.length<=5&&z.reduce((n,q)=>n+q.items.length,0)===b.filter(q=>q.v>0&&q.base>q.y).length,'miami cores');
 const a=M.cassetteWindowSpectrum(s,w,h);ok(M.cassetteWindowActiveBars(a).length===(v?80:0),'cassette active');}
 const a=M.avatarRingSurfaceBatches(s,100);ok(a.length<=5&&a.reduce((n,q)=>n+q.items.length,0)===M.avatarRingIsolatedFacets(s,100).length+M.avatarRingSurfaces(s,100).length,'avatar surfaces');
 const b=M.radioDisplayBars(s,0,0,200,80),scale=M.radioDisplayScale(b,24);ok(scale.length===48&&scale.every(q=>q.width>0),'radio scale');
 const pts=Array.from({length:64},(_,i)=>[i,100+Math.sin(i*.3)*10]);for(const q of M.glitchWaveNormals(pts).values())ok(Math.abs(Math.hypot(...q)-1)<1e-10,'wave normal');
 const road=M.retroHeadlightRoadPlan([0,v],t,true);ok(road.length===(v?7:0)&&road.every(q=>q.x>690&&q.y>435&&q.y+q.height<604&&q.alpha<=.15),'headlight reflection');
 }
 return n;
})(M);console.log('Active scene shared graphics and optical refinement: '+count+' assertions PASS');}

{const M=await import('../web/engine.js');const count=(function check(M){
 let n=0;const ok=(x,m)=>{if(!x)throw Error(m);n++;};
 for(const t of [0,.13,.87,3,600,21600])for(const v of [0,.03,.28,.7,1]){
 const s=M.emptySignal();s.bands.fill(v);s.wave.fill(v);s.bass=s.mid=s.high=s.energy=v;
 const dust=M.stageDustOptics({x:30,y:20,aimX:400,aimY:500,power:v,spread:70},720,t,v);ok(dust.length<=24&&dust.every(p=>p.core.r<=p.r&&p.trailAlpha<=p.alpha&&Number.isFinite(p.ex)&&Number.isFinite(p.ey)),'dust optics');
 const water=M.sunsetWaterFacets({cx:200,top:400,depth:100,rx:180},s,t);ok(water.length===(v?16:0)&&water.every(q=>q.y>=400&&q.y<=500&&q.thickness>0&&q.alpha<=.084+1e-9),'water facets');
 ok(M.walkHoodCords(t).every(q=>q.end[1]>q.b[1]&&q.b[1]>q.a[1]&&Math.abs(q.end[0]-q.a[0])<=5),'hood cords');
 const bars=M.clubDisplaySpectrum(s,0,200,50,40),g=M.clubDisplayGrid(bars,50,40);ok(g.length===960&&g.every(q=>q.y>=10&&q.y+q.h<=50),'club etched positions');
 for(const sign of [-1,1])for(const p of M.haloConnectedRibs({body:v,flash:v},sign,Array(12).fill(v))){const q=M.haloFacetMidline(p,sign*Math.PI/2,sign);ok(q[0][0]===p.inner&&q[1][0]===p.outer&&q.every(z=>z.every(Number.isFinite)),'halo midline');}
 const mesh=M.hudOrderedTerrain(Array.from({length:10},(_,j)=>Array.from({length:64},(_,i)=>[i,40-j+v*Math.sin(i*.4+j*.8)])));const curves=M.hudOrderedCurves(mesh);ok(curves.every((row,j)=>!j||row.every((q,i)=>q.every((p,k)=>p[1]<=curves[j-1][i][k][1]+1e-9))),'ordered bezier controls');
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){
 const b=M.miamiNeonBars(w,h,s),z=M.miamiLocalPeaks(b,Math.min(w,h));ok(z.every(q=>q.alpha<=.30&&q.r>0)&&(!v?z.length===0:true),'miami peaks');
 const a=M.cassetteWindowSpectrum(s,w,h);ok(M.cassetteWindowPeaks(a,Math.min(w,h)).every(q=>q.r>0&&q.alpha<=.42),'cassette peaks');}
 const wings=[{x:1,a:10*v},{x:2,a:20*v},{x:3,a:0},{x:4,a:10*v}],seg=M.avatarWingCenterSegments(wings,[v,-v,v,v]);ok(seg.length===(v?1:0)&&seg.every(q=>q.a[1]>=0&&q.b[1]<=0),'avatar center trace');
 const b=M.radioDisplayBars(s,0,0,200,80),groups=M.radioBarGroups(b,24);ok(groups.length<=12&&groups.reduce((n,q)=>n+q.items.length,0)===b.filter(q=>q.height>0).length,'radio gradients');
 const pts=Array.from({length:64},(_,i)=>[i,100+Math.sin(i*.3)*10]);const lim=M.glitchWaveOffsetLimits(pts);ok(pts.every((p,i)=>lim.get(p)>=0&&(!i||lim.get(p)<=.75*Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1])+1e-9)),'wave offsets');
 const road=M.retroHeadlightRoadPlan([0,v],t,true);ok(road.every(q=>{const p=M.retroHeadlightRoadCore(q);return p.width<q.width&&p.y>=q.y&&p.y<=q.y+q.height&&p.alpha<=q.alpha;}),'road cores');
 }
 return n;
})(M);console.log('Active scene optical and geometry completion: '+count+' assertions PASS');}

{const M=await import('../web/engine.js');const count=(function check(M){
 let n=0;const ok=(x,m)=>{if(!x)throw Error(m);n++;};
 const eq=(a,b)=>Math.abs(a-b)<1e-9;
 for(const t of [0,.13,.87,3,600,21600])for(const v of [0,.03,.28,.7,1]){
 const s=M.emptySignal();s.bands.fill(v);s.wave.fill(v);s.bass=s.mid=s.high=s.energy=v;
 const pts=M.stageWavePoints(s,1280,720);ok(JSON.stringify(M.stageWaveLobes(s,1280,720,pts))===JSON.stringify(M.stageWaveLobes(s,1280,720)),'shared stage PCM');
 const p={cx:200,top:400,depth:100,rx:180},edge=M.sunsetReflectiveWaveEdges(p,s,t);ok(JSON.stringify(M.sunsetWaterFacets(p,s,t,edge))===JSON.stringify(M.sunsetWaterFacets(p,s,t)),'shared water');
 ok(M.walkHoodCords(t).every(q=>q.end[1]>q.b[1]&&Math.abs(q.end[0]-q.a[0])<=5),'hood cords');
 const b=M.clubDisplaySpectrum(s,0,200,50,40);ok(M.clubDisplayGrid(b,50,40).length===960,'club grid');
 for(let i=0;i<12;i++){const a=Array(12).fill(0);a[i]=v;const p=M.haloIsolatedRibs({body:v,flash:v},1,a);ok(p.length===(v?1:0)&&p.every(q=>q.alpha<=.18&&q.radius>0),'halo isolated');}
 const mesh=M.hudOrderedTerrain(Array.from({length:10},(_,j)=>Array.from({length:64},(_,i)=>[i,40-j+v*Math.sin(i*.4+j*.8)])));const c=M.hudOrderedCurves(mesh);ok(c.every((row,j)=>row.every((q,i)=>q.every((p,k)=>p[1]>=Math.min(mesh[j][i][1],mesh[j][i+1][1])-1e-9&&p[1]<=Math.max(mesh[j][i][1],mesh[j][i+1][1])+1e-9&&(!j||p[1]<=c[j-1][i][k][1]+1e-9)))),'bounded curves');
 const z=M.miamiReflectionCrest({x:20,y:50,width:5,height:20,shear:2,alpha:v*.22},t);ok(z.y>=50&&z.y<=70&&z.alpha<=.15,'miami crest');
 const bars=[{x:1,a:10*v},{x:2,a:20*v},{x:3,a:0},{x:4,a:10*v}],pcm=[v,-v,v,v],a=M.avatarWingCenterSegments(bars,pcm),d=M.avatarWingCenterFromSurface(bars,M.avatarWingSurface(bars,pcm));ok(a.length===d.length&&a.every((q,i)=>eq(q.alpha,d[i].alpha)&&eq(q.a[1],d[i].a[1])&&eq(q.b[1],d[i].b[1])),'avatar shared cores');
 const radio=M.radioDisplayGlassPlan(M.radioDisplayBars(s,0,0,200,80),24);ok(radio.length===(v?12:0)&&radio.every(q=>q.alpha<=.07&&q.width>0),'radio glass');
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){const b=M.cassetteWindowLayout(w,h);for(const p of M.cassetteWindowReflections(s,w,h)){const q=M.cassetteClipReflection(p,b);if(q)ok(q.width<=p.width+1e-8&&q.x>=p.x-1e-8&&(q.x+q.width<=b.x+b.width*.455+1e-8||q.x>=b.x+b.width*.515-1e-8),'window panes');}}
 for(const q of M.glitchWaveNormals([[0,0],[0,0],[0,0],[1,1]]).values())ok(Math.abs(Math.hypot(...q)-1)<1e-9,'degenerate normals');
 for(const q of M.retroHeadlightRoadPlan([0,v],t,true))ok(M.retroHeadlightRoadSplit(q).every(z=>Math.abs(z.x-q.x)+z.width<=q.width+1e-9&&z.alpha<=q.alpha),'road splits');
 }
 return n;
})(M);console.log('Active scene shared geometry and material refinement: '+count+' assertions PASS');}

{const M=await import('../web/engine.js');let count=0;const ok=(v,m)=>{if(!v)throw Error(m);count++;};const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
for(const time of [0,.17,.7,3,60,3600])for(const v of [0,.01,.25,.65,1]){
 const s=M.emptySignal();s.bands.fill(v);s.wave.fill(v);s.high=s.mid=s.bass=s.energy=v;
 for(const side of [-1,1])for(const q of M.stageBeamFilaments(M.stageIndependentLamp(1280,720,time,s,side),s,time,side)){const p=M.stageFilamentCore(q);ok(p.alpha===q.alpha&&p.a.every((x,i)=>Math.abs(x-q.a[i]-(q.b[i]-q.a[i])*.16)<1e-9),'stage core');}
 for(const p of M.sunsetPools(1280,720))for(const q of M.sunsetWaterFacets(p,s,time)){const a=M.sunsetFacetHighlight(q);ok(a.span<=q.span&&a.alpha<=q.alpha&&a.y<=q.y+q.thickness,'water highlight');}
 for(const q of M.walkHoodCords(time)){const f=M.walkCordFiber(q);ok(f.a[1]>q.a[1]&&f.a[1]<f.b[1]&&f.b[1]<f.c[1]&&f.c[1]<q.end[1],'cord fiber');}
 const club=M.clubDisplaySpectrum(s,0,200,50,40),radio=M.radioDisplayBars(s,0,0,200,80);for(const [bars,base,max] of [[club,50,40],[radio,radio[0].base,24]]){const p=M.localGlassColumns(bars,base,max,.16);ok(p.length===bars.filter(b=>b.height>0).length&&p.every(q=>q.y>=base-max-1e-9&&q.y+q.height<=base+1e-9&&q.alpha<=.16),'glass');}
 for(let i=0;i<12;i++){const a=Array(12).fill(0);a[i]=v;for(const p of M.haloIsolatedRibs({body:v,flash:v},1,a)){const z=M.haloRibCapGeometry(p,0,1);ok(z.inner<=z.r&&z.r<=z.outer&&z.alpha===p.alpha,'cap');}}
 const mesh=Array.from({length:10},(_,j)=>Array.from({length:64},(_,i)=>[i,100-j*2]));for(let i=0;i<64;i++){const b=Array(64).fill(0);b[i]=v;const a=M.hudIsolatedCrestPlan(mesh,b,720);ok(a.length===(v>.008?1:0)&&a.every(q=>q.end>=q.y&&q.end<=mesh[8][i][1]),'hud isolated');}
 for(const b of M.miamiNeonBars(1280,720,s)){const p=M.miamiSpectrumCore(b,720),q=M.miamiCoreFacet(p);ok(q.x>=p.x&&q.x+q.width<=p.x+p.width+1e-9&&q.height<=p.height&&q.alpha<=p.alpha,'miami facet');}
 const segments=M.avatarRingSegments(s,100);ok(equal(M.avatarRingSurfaceBatches(s,100),M.avatarRingSurfaceBatches(s,100,segments)),'avatar shared geometry');
 for(const p of M.cassetteWindowColorCells(M.cassetteWindowSpectrum(s,1280,720)).map(M.cassetteCoreTaper)){const q=M.cassetteCoreGlint(p);ok(q.x>=p.x&&q.x+q.width<=p.x+p.w+1e-9&&q.y+q.height<=p.y+p.h+1e-9&&q.alpha<=p.alpha,'cassette glint');}
 const points=[[0,0],[0,0],[0,0],[4,3],[4,3]];const normals=M.glitchWaveNormals(points);ok([...normals.values()].every(n=>Math.abs(n[0]+.6)<1e-9&&Math.abs(n[1]-.8)<1e-9),'continuous coincident normals');
 for(const q of M.retroHeadlightRoadPlan([v,0],time,true))ok(M.retroHeadlightRoadSplit(q).every(z=>Math.abs(z.x-q.x)+z.width<=q.width*(1-.30*.68)+1e-9),'road glints within taper');
}
for(let i=0;i<96;i++){const bars=Array.from({length:96},(_,j)=>({x:j*2,width:1,height:j===i?12:0,v:j===i?.5:0}));const p=M.localGlassColumns(bars,30,20,.16);ok(p.length===1&&p[0].x>=bars[i].x&&p[0].x+p[0].width<=bars[i].x+1,'no glass light across silence');}
console.log('Active scene localized optical geometry: '+count+' assertions PASS');}

{const M=await import('../web/engine.js');let n=0;const ok=(x,m)=>{if(!x)throw Error(m);n++;};
for(const t of [0,.13,.7,3,60,3600])for(const v of [0,.01,.2,.65,1]){
const s=M.emptySignal();s.bands.fill(v);s.bass=s.mid=s.high=s.energy=v;
const q={rx:2+v,ry:.7,alpha:v*.19};const g=M.stageReflectedGrain(q);ok(g.rx<q.rx&&g.ry<q.ry&&g.alpha<=q.alpha,'stage reflection core');
for(const p of M.sunsetPools(1280,720)){const l=M.spectrumLevels(s,{curve:'soft'},16);ok(JSON.stringify(M.sunsetWaterRefraction(p,t,s,l))===JSON.stringify(M.sunsetWaterRefraction(p,t,s)),'water reuse');}
for(let i=0;i<6;i++){const p=M.walkCrowdCoatContour(t,i);for(const q of M.walkCoatSeamPlan(t,i))ok(q.a[1]<q.b[1]&&q.b[1]<q.c[1]&&q.c[1]<p.bottom&&q.c[0]>p.left&&q.c[0]<p.right,'coat');}
for(const q of M.clubConeMesh({drive:v,scale:1+v*.1,offset:v*.02})){const p=M.clubConeRidge(q);ok(p.alpha<=q.alpha&&Math.abs(p.a[0]-q.x-(q.ex-q.x)*.12)<1e-9,'cone ridge');}
for(const q of M.haloCoverFacets(s,100,t)){const p=M.haloCoverFacetVertices(q);ok(p.length===5&&p.every(([r,a])=>r>=q.inner&&r<=q.outer&&a>=q.a&&a<=q.b),'halo facet');}
const mesh=Array.from({length:10},(_,j)=>Array.from({length:64},(_,i)=>[i*5,100-j*2]));for(let i=0;i<64;i++){const b=Array(64).fill(0);b[i]=v;const p=M.hudCrestSurfacePlan(mesh,b,720);ok(p.length===(v>.008?1:0)&&p.every(q=>q.b[1]<=mesh[8][i][1]&&q.c[1]<=mesh[8][i][1]&&q.a[0]===i*5),'hud crest');}
for(let i=0;i<8;i++){const bars=Array.from({length:8},(_,j)=>({x:j*10,width:5,y:j===i?80:100,base:100,v:j===i?v:0,f:j/7}));const p=M.miamiWaterFacetPlan(bars,1280,720,400,t);ok(p.length===(v>.008?3:0)&&p.every(q=>q.index===i&&q.y>400&&q.y+q.thickness<410&&q.alpha<=.18),'miami each band');}
const a=M.avatarRingSegments(s,100),p=M.avatarRingEdgePlan(a);ok(p.length===a.filter(q=>q.alpha>0).length&&p.every(q=>q.alpha<=.208+1e-9),'avatar edge');
for(const side of [-1,1])for(const q of M.radioConeSurface(v,s,side)){const p=M.radioConeRidge(q);ok(p.radius>=q.inner&&p.radius<=q.outer&&p.a>=q.a&&p.b<=q.b&&p.alpha<=q.alpha,'radio ridge');}
for(const i of [0,1])for(const q of M.cassetteTapeWinding(t,200,i)){const p=M.cassetteWindingEdge(q);ok(p.radius===q.radius&&p.a>=q.a&&p.b<=q.b&&p.alpha<=q.alpha,'cassette winding');}
for(const stride of [1,2]){const q={x:-100,y:20,size:3,depth:.7,softness:.5,stretch:1+v*.4,angle:t},p=M.glitchParticleEllipse(q,stride);ok(!M.glitchParticleVisible(q,p,100,100)&&M.glitchParticleVisible({...q,x:0},p,100,100),'particle bounds');}
for(const q of M.retroHeadlightRoadPlan([v,0],t,true)){const p=M.retroHeadlightRoadCore(q);ok(p.width<=q.width*(1-.30*.35)&&p.alpha<=q.alpha,'road taper');}
}console.log('Active scene material and individual reflection geometry: '+n+' assertions PASS');}

{const M=await import('../web/engine.js');let n=0;const ok=(x,m)=>{if(!x)throw Error(m);n++;};
for(const t of [0,.13,.7,3,60,3600])for(const v of [0,.01,.2,.65,1]){
const s=M.emptySignal();s.bands.fill(v);s.bass=s.mid=s.high=s.energy=v;
const fragments=[{x:-200,y:0,r:2,alpha:.3},{x:0,y:0,r:2,alpha:.3},{x:200,y:0,r:2,alpha:.3}];const reflected=M.stageFragmentReflectionPlan({}, {x:100,y:80,angle:0},200,200,100,fragments);ok(reflected.length===1&&reflected[0].x===100,'stage no edge pileup');
const bands=M.spectrumLevels(s,{curve:'soft'},24),sea=M.sunsetSeaMotion(t,s,bands);ok(JSON.stringify(sea)===JSON.stringify(M.sunsetSeaMotion(t,s))&&JSON.stringify(M.sunsetSeaCrests(t,s,bands,sea))===JSON.stringify(M.sunsetSeaCrests(t,s)),'sea shared');
const shoe=M.walkSoleShape({lift:v*12.5});ok(shoe.tip>=shoe.toe&&shoe.tip<=18&&shoe.top<=shoe.sole,'shoe connected');
for(const [kind,bars,max] of [['club',M.clubDisplaySpectrum(s,0,200,50,40),40],['radio',M.radioDisplayBars(s,0,0,200,80),24]]){const q=M.segmentedGlassCells(bars,max,.16,kind);ok(q.every(p=>p.width>0&&p.height>0&&p.alpha<=.16),'glass cells');ok(v>0?q.length>0:q.length===0,'glass silence');}
const drive={body:v,flash:v};for(let i=0;i<12;i++){const a=Array(12).fill(0);a[i]=v;ok(M.haloConnectedRibs(drive,1,a).length===0&&M.haloTunnelPanels(drive,1,a).length===0,'isolated halo no bridge');}
for(let i=0;i<11;i++){const a=Array(12).fill(0);a[i]=a[i+1]=v;ok(M.haloContinuousSpan(a,i/11,(i+1)/11)===(v>0),'halo span');}
const mesh=Array.from({length:10},(_,j)=>Array.from({length:64},(_,i)=>[i*5,100-j*2]));for(const q of M.hudCrestSurfacePlan(mesh,Array(64).fill(v),720))ok(q.b[0]>=0&&q.c[0]<=315&&q.b[1]<=84,'hud bounds');
const b=[{x:0,width:2,base:100,y:50,v:0,f:0},{x:10,width:2,base:100,y:50,v:1,f:1}],b2=[{...b[0],v:1},b[1]],p=M.miamiMirrorWavePlan(b,100,200,100,t),p2=M.miamiMirrorWavePlan(b2,100,200,100,t).filter(x=>x.phaseIndex>=4);ok(JSON.stringify(p)===JSON.stringify(p2),'reflection phase independent');
for(let i=0;i<64;i++){const s=M.emptySignal();s.bands[i]=v;const a=M.avatarRingSegments(s,100);for(const q of M.avatarRingIsolatedFacets(s,100,a))ok(q.b>q.a&&q.b-q.a<=Math.PI/64+1e-9,'avatar edge');}
const panes=M.cassetteSplitReflection({x:0,width:100,y:0,height:20,alpha:v},{x:0,width:100});ok(panes.length===2&&panes[0].x+panes[0].width<=45.5+1e-9&&panes[1].x>=51.5-1e-9,'two panes');
const pts=[[0,0],[0,0],[4,0],[4,0],[8,0]],limits=M.glitchWaveOffsetLimits(pts);ok([...limits.values()].every(x=>x===3),'repeated point limits');ok(M.glitchWaveFacetPlan(pts,s,720).every(q=>Math.hypot(q.a[0]-q.b[0],q.a[1]-q.b[1])>0),'no zero facet');
ok(M.retroSpectrumCoreSegments({alpha:v,h:-1,tail:0}).length===0,'invalid light segments');
}console.log('Active scenes continuity and geometry: '+n+' assertions PASS');}

{const M=await import('../web/engine.js');let n=0;const ok=(x,m)=>{if(!x)throw Error(m);n++;};const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
for(const t of [0,.13,.7,3,60,3600])for(const v of [0,.01,.2,.65,1]){
const s=M.emptySignal();s.bands.fill(v);s.bass=s.mid=s.high=s.energy=v;
const fragments=[{x:-100,y:0,r:10,alpha:.5},{x:-99,y:0,r:10,alpha:.5},{x:0,y:0,r:10,alpha:.5}];const p=M.stageFragmentReflectionPlan({}, {x:100,y:80,angle:0},200,200,100,fragments);ok(p.length===2&&p[0].alpha<p[1].alpha&&p[0].x===1,'stage edge fade');
for(const q of M.sunsetPools(1280,720)){ok(eq(M.sunsetSpectralWater(q,s,t,M.spectrumLevels(s,{curve:'soft'},12)),M.sunsetSpectralWater(q,s,t)),'shared water');ok(eq(M.sunsetReflectiveWaveEdges(q,s,t,M.spectrumLevels(s,{curve:'soft'},16)),M.sunsetReflectiveWaveEdges(q,s,t)),'shared crests');}
const steps=M.walkStepPair(t),contacts=M.walkFootContacts(steps,200,400,2,-1,v);ok(contacts.every((q,i)=>{const p=steps.filter(x=>x.stance)[i],a=200-2*p.ankle[0],b=200-2*M.walkSupportCenter(p);return q.x>=Math.min(a,b)-1e-9&&q.x<=Math.max(a,b)+1e-9;}),'contact follows sole');
const club=M.clubDisplaySpectrum(s,0,200,50,40),radio=M.radioDisplayBars(s,0,0,200,80),cc=M.clubDisplayPlan(club,40),rc=M.radioSharedDisplayCells(radio,24);ok(eq(M.glassFromDisplayCells(cc,.16),M.segmentedGlassCells(club,40,.16,'club')),'shared club');ok(eq(M.glassFromDisplayCells(rc,.15),M.segmentedGlassCells(radio,24,.15,'radio')),'shared radio');ok(eq(M.radioCellBatches(radio,24,rc),M.radioCellBatches(radio,24)),'shared radio batches');ok(v>0?rc.length>0:rc.length===0,'radio actual cells');
const drive={body:v,flash:v};const a=Array(12).fill(0);a[4]=a[5]=v;for(const q of M.haloIsolatedRibs(drive,1,a)){const z=M.haloRibCapGeometry(q,0,1);ok((q.left?z.inner<z.r:z.inner===z.r)&&(q.right?z.outer>z.r:z.outer===z.r),'halo free edge');}
const measured=M.spectrumLevels(s,{curve:'soft'},64);ok(eq(M.hudAnimatedTerrain(1280,1100,s,550,90,200,t,measured),M.hudAnimatedTerrain(1280,1100,s,550,90,200,t)),'shared hud');
const b=[{x:30,width:2,base:100,y:50,v,f:0}];for(const q of M.miamiBarWaterMirror(b,1280,720,400,t))ok(Math.abs(q.x-31)<=3+1e-9,'local water drift');
const r=M.avatarRingSegments(s,100);ok(M.avatarRingEdgePlan(r).every(q=>q.alpha<=.208+1e-9),'ring');
const pane=M.cassetteSplitReflection({x:0,y:-10,width:100,height:40,alpha:v},{x:0,y:0,width:100,height:20});ok(pane.length===2&&pane.every(q=>q.y===0&&q.height===20),'glass vertical clip');
const pts=[[0,0],[5,0],[5,0],[10,0]],sig=M.emptySignal();sig.bands.fill(v);const edges=M.glitchWaveFacetBatches(pts,sig,720).flatMap(q=>q.items);if(edges.length===2)ok(edges[0].db===edges[1].da,'duplicate seam');
ok(eq(M.retroHeadlightPair(s,v),[M.retroHeadlightLocal(s,0,v),M.retroHeadlightLocal(s,1,v)]),'shared headlights');
}
for(let i=0;i<64;i++){const s=M.emptySignal();s.bands[i]=1;const b=M.spectrumLevels(s,{curve:'soft'},64),m=M.hudOrderedTerrain(M.hudAnimatedTerrain(1280,1100,s,550,90,200,.4,b));const p=M.hudCrestSurfacePlan(m,b,720);ok(p.length<=1,'isolated measured crest');}
for(let i=0;i<180;i++){const a=-.09+i*.001,b=a+.001,p={ankle:[0,-4],footAngle:a},q={...p,footAngle:b};ok(Math.abs(M.walkSupportCenter(q)-M.walkSupportCenter(p))<.25,'smooth support transfer');}
for(let i=0;i<64;i++){const s=M.emptySignal();s.bands[i]=1;const p=M.avatarRingEdgePlan(M.avatarRingSegments(s,100));ok(p.length===1&&p[0].edgeLeft&&p[0].edgeRight&&p[0].r>=p[0].inner,'ring open edges');}
console.log('Active scene shared geometry and boundary continuity: '+n+' assertions PASS');}

{const M=await import('../web/engine.js');let n=0;const ok=(v,m)=>{if(!v)throw Error(m);n++;};
for(let i=0;i<=100;i++){const x=-20+i*.4,vis=M.stageFloorVisibility(x,20,200);ok(vis>=0&&vis<=1,'floor visibility');if(i)ok(vis+1e-12>=M.stageFloorVisibility(x-.4,20,200),'floor fade monotonic');}
for(const w of [720,1280]){const p={x:-500,y:230,r:20,expand:1.2,fade:1,color:'#ffffff'};ok(M.stagePigmentFloorScatter(p,w,720,504).length===0,'offscreen floor light');ok(M.stagePigmentFloorScatter({...p,x:w+500},w,720,504).length===0,'offscreen right');ok(M.stagePigmentFloorScatter({...p,x:0},w,720,504).every(q=>q.x<50&&q.alpha<=.21),'actual floor center');}
for(let i=0;i<=620;i++){const phase=i/1000,q=M.walkContactEnvelope({phase,stance:true});ok(q>=0&&q<=1,'contact load range');if(i)ok(Math.abs(q-M.walkContactEnvelope({phase:(i-1)/1000,stance:true}))<.03,'continuous shadow');}
ok(M.walkContactEnvelope({phase:0,stance:true})===0&&M.walkContactEnvelope({phase:.62,stance:true})===0&&M.walkContactEnvelope({phase:.8,stance:false})===0,'contact endpoints');
for(let i=0;i<=1500;i++){const h=i/100,p=M.sunsetFractionalCell(h);ok(p.whole===Math.floor(h)&&p.height>=0&&p.height<=2.65&&Math.abs(p.y+p.height-(82-p.whole*3.7+2.65))<1e-9,'fractional cell geometry');}
const pts=Array.from({length:65},(_,i)=>[i*8,100]);for(const v of [0,.001,.01,.04,.2,.5,1]){const s=M.emptySignal();s.bands.fill(v);const q=M.glitchWaveFacetBatches(pts,s,720).flatMap(b=>b.items);ok(q.every(p=>p.da>=0&&p.db>=0&&p.alpha<=.2),'wave limits');if(q.length){const a=q.find(p=>p.a===pts[0]),b=q.find(p=>p.b===pts[64]);ok(Math.abs(a.da-a.d*.28)<1e-9&&Math.abs(b.db-b.d*.28)<1e-9,'free edge taper');const ends=new Map();for(const p of q)for(const [k,d] of [[p.a,p.da],[p.b,p.db]]){ok(!ends.has(k)||Math.abs(ends.get(k)-d)<1e-9,'connected taper');ends.set(k,d);}}}
for(let i=0;i<65;i++)for(let j=1;j<12;j++){const t=j/8,a=M.retroGrainOpacity(i,t-1e-6),b=M.retroGrainOpacity(i,t+1e-6);ok(a>=.018&&a<=.055+1e-12&&Math.abs(a-b)<1e-8,'continuous grain');}
console.log('Five active scenes continuous motion: '+n+' assertions PASS');}

{const M=await import('../web/engine.js');let n=0;const ok=(v,m)=>{if(!v)throw Error(m);n++;};
for(let i=0;i<=2400;i++){const p=M.stageAtlasBlend(i/100);ok(p.lo>=0&&p.hi<=24&&p.first>=0&&p.second>=0&&Math.abs(p.first+p.second-1)<1e-12,'atlas weights');ok(Math.abs(p.lo*p.first+p.hi*p.second-i/100)<1e-9,'continuous atlas pose');}
for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]])for(const len of [1,5,20]){ok(M.stageDebrisEdge(0,h/2,w,h,len)===0&&M.stageDebrisEdge(w,h/2,w,h,len)===0&&M.stageDebrisEdge(w/2,0,w,h,len)===0&&M.stageDebrisEdge(w/2,h,w,h,len)===0,'debris wrap');ok(M.stageDebrisEdge(w/2,h/2,w,h,len)===1,'debris center');for(let i=0;i<=20;i++)ok(M.stageDebrisEdge(i*len/10,h/2,w,h,len)<=1,'debris fade');}
for(const depth of [0,1,2])for(const v of [0,.01,.5,1]){const a={depth,alpha:.9};ok(M.walkShadowOpacity(a,v,0)===0&&M.walkShadowOpacity(a,v,.2)<M.walkShadowOpacity(a,v),'matching focus');ok(Math.abs(M.walkShadowOpacity(a,v)-a.alpha*M.walkDepthLight(depth,v).alpha)<1e-12,'original focus');}
for(let i=0;i<=1500;i++){const h=i/100,p=M.sunsetDisplayGlassPlan([h]);ok(p.length<=2&&p.every(q=>q.alpha>0&&q.alpha<=.24&&q.height>0&&q.height<=2.65&&q.y>=24&&q.y+q.height<=84.65+1e-9),'glass within cell');ok(Math.abs(p.reduce((a,q)=>a+q.alpha,0)-.24*h/15*Math.min(1,h))<1e-9,'glass crossfade energy');}
for(const slope of [-3,-1,0,1,3]){const pts=Array.from({length:160},(_,i)=>[i*2,100+i*2*slope]);const s=M.emptySignal();s.bands.fill(1);const peaks=M.glitchWavePeaks(pts,s,720);ok(peaks.length===64&&peaks.every(p=>Math.abs(p.angle-Math.atan(slope))<1e-9),'peak tangent');ok(M.glitchPeakSpectralHalo(peaks).every((p,i)=>p.angle===peaks[i].angle),'halo tangent');}
for(const t of [0,.2,1,30,3600]){const d={flare:1},a=M.retroRoadReflectivePatches(d,t),b=M.retroRoadReflectivePatches(d,t,[1,1]),c=M.retroRoadReflectivePatches(d,t,[0,0]);ok(JSON.stringify(a)===JSON.stringify(b),'full power');ok(c.every(p=>p.alpha===0),'dark road');const left=M.retroRoadReflectivePatches(d,t,[1,0]),right=M.retroRoadReflectivePatches(d,t,[0,1]);ok(left.every((p,i)=>Math.abs(p.alpha+right[i].alpha-a[i].alpha)<1e-9),'independent headlights');}
console.log('Final five scenes optics and motion: '+n+' assertions PASS');}

{const M=await import('../web/engine.js');let n=0;const ok=(v,m)=>{if(!v)throw Error(m);n++;};
for(const size of [192,384,768,1152,1536,2048]){const texture={width:size,height:size/2};let end=0;for(let i=0;i<3;i++)for(let j=0;j<16;j++){const [x,y,w,h]=M.sunsetWaterSource(texture,i,j);ok(x===0&&w===size&&Math.abs(y-end)<1e-9&&h>0,'texture contiguous');end=y+h;}ok(Math.abs(end-texture.height)<1e-9,'whole atlas covered');}
for(const t of [null,{}, {width:190,height:95},{width:192,height:97},{width:NaN,height:96}])ok(M.sunsetWaterSource(t,0,0)===null,'invalid texture');ok(M.sunsetWaterSource({width:192,height:96},3,0)===null,'invalid index');
for(const text of ['  Sunset   Lights  ','Қазақша   мәтін','Русский  текст','A\u00a0B','One\tTwo','  ']){const measure=x=>Array.from(x).length*8,p=M.sunsetWordLayout(text,measure),total=measure(text);ok(p.length===(text.match(/\S+/gu)||[]).length,'word count');let end=-total/2;for(const q of p){ok(q.x-q.width/2>=end&&q.x+q.width/2<=total/2+1e-9,'word layout');end=q.x+q.width/2;}}
for(let i=0;i<=800;i++){const time=i/100,s=M.emptySignal(),d=M.retroLightsDrive(s),p=M.retroLampPowers(d,time);ok(p.length===3&&p.every(v=>v>=.025&&v<=1)&&Math.abs(p.reduce((a,b)=>a+b,0)-.29)<1e-9,'signal light');const q=M.retroSignalRoadGlints(p);ok(q.length===18&&q.every(v=>v.alpha>0),'physical reflection');ok(JSON.stringify(M.retroSignalReflectionPatches(p,q))===JSON.stringify(M.retroSignalReflectionPatches(p)),'shared optical geometry');}
for(let i=0;i<64;i++){const s=M.emptySignal();s.bands[i]=1;const d=M.retroLightsDrive(s),p=M.retroHeadlightPair(s,d.flare),q=M.retroRoadReflectivePatches(d,1,p);ok(d.flare===0&&p.some(x=>x>0)&&q.some(x=>x.alpha>0),'weak isolated frequency reaches road');ok(q.every(x=>x.alpha>=0&&x.alpha<=.15),'reflection bounds');}
const silent=M.emptySignal(),drive=M.retroLightsDrive(silent);ok(M.retroRoadReflectivePatches(drive,0,M.retroHeadlightPair(silent,drive.flare)).length===0,'no artificial headlights');
console.log('Remaining two scenes source and optical contracts: '+n+' assertions PASS');}


{const M=await import('../web/engine.js');let n=0;const ok=(x,m)=>{assert(x,m);n++;};
 for(const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZАБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯӘҒҚҢӨҰҮҺІabcdefghijklmnopqrstuvwxyzабвгдеёжзийклмнопрстуфхцчшщъыьэюяәғқңөұүһі0123456789'){const p=M.sunsetBrushLayout(ch);ok(p?.words.length===1&&p.words[0].glyphs.length===1&&p.width>0,'brush '+ch);}
 const p=M.sunsetBrushLayout("IT'S  SUNSET\tҚАЗАҚША РУССКИЙ");ok(p.words.length===4&&p.words.every((w,i)=>!i||w.x>p.words[i-1].x+p.words[i-1].width),'brush spacing');
 for(const v of ['','   ','A\nB','🎵','a'.repeat(121)])ok(M.sunsetBrushLayout(v)===null,'brush fallback');
 const compact=new Canvas(384,192),ctx=compact.getContext('2d');ctx.fillStyle='#485b75';ctx.fillRect(10,10,170,75);ctx.fillStyle='#525b65';ctx.fillRect(192,0,192,192);ctx.fillStyle='#a7a4aa';ctx.beginPath();ctx.arc(48,144,43,0,Math.PI*2);ctx.fill();
 const hd=M.retroReconstructAtlas(ctx,compact),g=hd.getContext('2d');ok(hd.width===1536&&hd.height===768,'native HD dimensions');ok(M.retroReconstructAtlas(ctx,compact)===hd,'atlas cached');ok(M.retroReconstructAtlas(ctx,hd)===hd,'HD passthrough');
 const raw=g.getImageData(0,0,1536,768).data;ok(raw[3]===0,'transparent corner preserved');ok(raw[(500*1536+1000)*4+3]===255,'road opaque');
 let min=255,max=0;for(let y=500;y<700;y+=3)for(let x=900;x<1400;x+=3){const i=(y*1536+x)*4;min=Math.min(min,raw[i]);max=Math.max(max,raw[i]);}ok(max>min,'native asphalt detail');
 console.log('Final two directions: '+n+' native brush / HD atlas assertions PASS');
}


{const M=await import('../web/engine.js');
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){
  const l=M.digitalFloorLayout(w,h),s=M.emptySignal();s.bands[47]=1;
  const d=M.digitalFloorDrive(s,2,l),b=d.bars.find(q=>q.flame>.5),a=M.digitalFireShape(b,d,l,2),z=M.digitalFireShape(b,d,l,2.1);
  assert(a.points.every((p,i)=>!i||p.y<=a.points[i-1].y));assert.equal(a.points.at(-1).r,0);assert.notDeepEqual(a,z);
  s.bands.fill(.000001);assert.equal(M.digitalFireReflectionPlan(l,M.digitalFloorDrive(s,2,l),2).length,0);
 }
 console.log('Digital fire continuous filaments, taper and silent reflection gate PASS');
}


// The owner's S emblem: preserve its proportions at all preview/export sizes.
{
 const {drawSonoMark,sonoMarkScenes,violetOrbitCleanPuck}=await import('../web/engine.js');
 assert.equal(sonoMarkScenes.length,8);
 for(const theme of ['snow','backstage','relief','amber','storm','crimson','cyan','violet']){
  for(const [w,h] of [[180,220],[38,42],[220,90]]){
   const cv=new Canvas(260,260),g=cv.getContext('2d');drawSonoMark(g,130,130,w,h,theme);
   const im=g.getImageData(0,0,260,260).data;let n=0,left=260,right=0,top=260,bottom=0;
   for(let y=0;y<260;y++)for(let x=0;x<260;x++)if(im[(y*260+x)*4+3]>100){n++;left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
   assert(n>100&&right-left<=w+2&&bottom-top<=h+2,theme+' fitted mark');
   assert(Math.abs((right-left)/(bottom-top)-.847)<.10,theme+' original aspect');
  }
 }
 const old=new Canvas(600,480),g=old.getContext('2d');g.fillStyle='#282130';g.fillRect(0,0,600,480);g.fillStyle='#00c9ff';g.fillRect(260,145,32,32);
 const cleaned=violetOrbitCleanPuck(g,old);assert(cleaned&&cleaned!==old);assert.equal(violetOrbitCleanPuck(g,old),cleaned);
 const a=cleaned.getContext('2d').getImageData(275,160,1,1).data;assert(a[1]<100&&a[2]<100&&a[3]===255,'old cyan symbol removed');
 assert.deepEqual(Array.from(cleaned.getContext('2d').getImageData(0,0,1,1).data),Array.from(g.getImageData(0,0,1,1).data),'outer material unchanged');
 console.log('Official SONOMOTION emblem: eight scene palettes, 24 raster size checks, violet cleanup/cache PASS');
}

{
 const M=await import('../web/engine.js'),s=M.emptySignal();Object.assign(s,{bass:.8,mid:.6,high:.7,energy:.7,beat:.8,onset:.5});s.bands.fill(.7);
 const moves=new Set(),heads=new Set();for(let i=0;i<30;i++){const p=M.neonDancePose(s,i*2.4+1.2);moves.add(p.index);heads.add(p.headIndex);assert(p.p.some(v=>Math.abs(v)>3));}assert.equal(moves.size,30);assert.equal(heads.size,10);
 for(let i=0;i<4320;i++){const p=M.neonDancePose(s,i/60),sk=M.neonDanceSkeleton(p);assert(Object.values(sk.parts).every(q=>[...q.at,...q.src,q.angle,q.sx,q.sy].every(Number.isFinite)));assert(Math.abs(Math.max(...sk.feet.map(f=>f.y))-345)<1e-7);assert(M.neonDancePose(M.emptySignal(),i/60).p.every(v=>v===0));}
 for(let j=0;j<64;j++){const s=M.emptySignal();s.bands[j]=.8;const b=M.neonDanceSpectrum(s);assert.equal(b.filter(x=>x.value>0).length,2);assert(b.every((v,i)=>v.value===b[127-i].value));}
 const data={n:300,stride:71,frames:new Float32Array(300*71)};for(let i=0;i<300;i++){data.frames[i*71+65]=.5;data.frames[i*71+68]=.5;if(i%30===0)data.frames[i*71+70]=1;}
 const whole=M.neonDanceMusicAt(data,4.7),old={n:180,stride:71,frameOffset:0,frames:data.frames.subarray(0,180*71)},next={n:120,stride:71,frameOffset:180,frames:data.frames.subarray(180*71)};assert.deepEqual(whole,M.neonDanceMusicAt(next,1.7,old));
 console.log('Neon Dance: 30 full-body and 10 head patterns, supporting feet, quiet, symmetric frequencies, chunk history PASS');
}

 
// Letter impacts, ten variants, two origins and seek-safe measured events.
{
 const M=await import('../web/engine.js'),variants=new Set(),letters=new Set(),sides=new Set();
 for(let id=0;id<1000;id++){const q=M.thunderStrike(M.thunderLayout(1280,720),{id,age:.2,strength:.8});variants.add(q.variant);sides.add(q.side);assert([1,2].includes(q.contacts.length));if(q.contacts.length===2)assert.equal(Math.abs(q.letters[0]-q.letters[1]),1);assert.equal(new Set(q.letters).size,q.letters.length);assert(q.segments[0][0][0]<0||q.segments[0][0][0]>1280||q.segments[0][0][1]===0);for(let j=0;j<q.contacts.length;j++){letters.add(q.letters[j]);assert.deepEqual(q.segments[j].at(-1),q.contacts[j]);if(j)assert.deepEqual(q.segments[j][0],q.contacts[j-1]);}}
 assert.equal(variants.size,20);assert.equal(letters.size,10);assert.equal(sides.size,2);
 const data={n:1200,stride:71,frames:new Float32Array(1200*71)};
 for(let f=0;f<data.n;f++){const i=f*71;data.frames[i+68]=.4;if(f%45===0){data.frames[i+65]=.85;data.frames[i+69]=.9;data.frames[i+70]=.9;}}
 const prev={n:600,stride:71,frameOffset:0,frames:data.frames.subarray(0,600*71)},block={n:600,stride:71,frameOffset:600,frames:data.frames.subarray(600*71)};
 for(let f=600;f<1200;f++)assert.deepEqual(M.thunderEventsAt(data,f/60),M.thunderEventsAt(block,(f-600)/60,prev));
 assert.deepEqual(M.thunderEventsAt({n:600,stride:71,frames:new Float32Array(600*71)},5),[]);
 const rapid={n:100,stride:71,frames:new Float32Array(7100)};
 for(let f=0;f<100;f++){rapid.frames[f*71+68]=.4;if([60,68,76,84,92].includes(f)){rapid.frames[f*71+69]=.95;rapid.frames[f*71+65]=.85;}}
 assert.deepEqual(M.thunderEventsAt(rapid,92/60).map(e=>e.id),[60,68,76,84,92]);
 const cg=new Canvas(640,360).getContext('2d'),layout=M.thunderLayout(640,360);
 for(const value of ['A','AB','Қазақ ӘҒҚҢӨҰҮҺІ','Русский текст','Artist Әнші','']){const head=M.thunderTitle(cg,{title:value},layout,null);assert.equal(head.anchors.length,[...M.textClusters(value)].filter(x=>!/\s/u.test(x)).length);const local={...layout,title:head.box,anchors:head.anchors};const q=M.thunderStrike(local,{id:8,age:.2,strength:.95});assert(q.contacts.length>=Math.min(1,head.anchors.length)&&q.contacts.length<=Math.min(2,head.anchors.length));for(const [j,pt] of q.contacts.entries()){assert(pt.every(Number.isFinite));assert.deepEqual(q.segments[j].at(-1),pt);}}

 console.log('Thunder letters: contacts, branching variants, silence, analysis block parity PASS');
}

{
 const M=await import('../web/engine.js');assert.equal(new Set(M.BEAM_TITLE_COLORS).size,12);
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){const b=M.beamTitleLayout(w,h);assert(b.title.x-b.title.w/2>=0&&b.title.x+b.title.w/2<=w&&b.artist.y+b.artist.h/2<b.title.y-b.title.h/2);assert(b.ground<h);}
 const zero=M.beamTitleSpectrum({bands:new Float32Array(64)});assert(zero.every(x=>x===0));
 const flat=M.beamTitleSpectrum({bands:Float32Array.from({length:64},()=>.13)});assert(flat[25]>flat[5]&&flat[60]>flat[25]);
 for(let i=0;i<12;i++){const p=M.beamTitleLight({bass:.8},(i+.01)/1.7);assert.equal(p.variant,i);assert(p.strength>0);}
 for(const a of [.05,.13,.30,.8]){const v=M.beamTitleSpectrum({bands:Float32Array.from({length:64},()=>a)});assert(v[60]>v[30]&&v[30]>v[2]);}
 for(let i=0;i<64;i++){const bands=new Float32Array(64);bands[i]=.6;const v=M.beamTitleSpectrum({bands});assert.equal(v.filter(x=>x>0).length,1);assert(v[i]>0);}
 assert(M.beamTitlePose(.5,0).scale>M.beamTitlePose(0,0).scale);
 for(let i=0;i<12;i++){const a=M.BEAM_TITLE_COLORS[i],b=M.BEAM_TITLE_COLORS[(i+1)%12];assert.equal(M.beamTitleColor(a,b,0),a);assert.equal(M.beamTitleColor(a,b,1),b);}
 console.log('Beam metal: 12 colors, 4 layouts, enhanced mid/high bands, silence, individual frequencies and perspective PASS');
}

{
 const {beamTitleEmitters,beamTitleFloorProjection,beamTitleLayout,BEAM_TITLE_COLORS}=await import('../web/beam_title.js');
 const points=Array.from({length:28},(_,i)=>({x:(Math.floor(i/2)+.5)/14,y:i%2?.72:.25}));
 const signal={bass:.85,mid:.6,high:.4,onset:.75,bands:Array.from({length:64},(_,i)=>i/64)};
 for(const col of BEAM_TITLE_COLORS){const rgb=[1,3,5].map(i=>parseInt(col.slice(i,i+2),16));assert(Math.max(...rgb)-Math.min(...rgb)<=3,'Reference is near monochrome');}
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){
  const l=beamTitleLayout(w,h);
  for(let j=0;j<480;j++){
   const t=j/30,a=beamTitleEmitters(points,signal,t),next=new Map(beamTitleEmitters(points,signal,t+1e-5).map(v=>[v.i,v.power]));
   assert(a.length<=9);assert.deepEqual(a,beamTitleEmitters(points,signal,t));assert.equal(beamTitleEmitters(points,{},t).length,0);assert.equal(beamTitleEmitters(points,signal,t,0).length,0);
   for(const v of a){assert(v.power>0&&v.power<=1);assert(Math.abs(v.power-(next.get(v.i)||0))<.001,'Emitter exchange is continuous');
    const p=beamTitleFloorProjection(l,{x:w*v.x,y:l.ground-l.title.h*(1-v.y),angle:v.angle});assert(Object.values(p).every(Number.isFinite));assert(p.y>=l.ground&&p.poolY>p.y&&p.poolY<h&&p.length>0);assert.equal(Math.sign(p.poolX-p.x),Math.sign(v.angle));}
  }
 }
 console.log('Beam metal: continuous synchronized near-white emitters and projected floor PASS');
}

{
 const {beamTitleSpectrumPaths,beamTitleLayout,beamTitleRayGeometry,beamTitleContactShadow,beamTitleSpectrum}=await import('../web/beam_title.js');
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){
  const l=beamTitleLayout(w,h);
  for(const span of [null,{left:w*.25,right:w*.75},{left:w*.12,right:w*.31},{left:-20,right:w*.2},{left:w*.9,right:w+20}]){
   for(let k=-1;k<64;k++){
    const bands=new Float32Array(64);if(k>=0)bands[k]=.8;
    const paths=beamTitleSpectrumPaths(l,{bands},span);
    assert.equal(paths.length,2);
    for(const [i,path] of paths.entries()){
     const start=span?Math.max(0,Math.min(w,i?span.right:span.left)):w*.5;
     const end=i?w:0;
     if(Math.abs(end-start)<.5){assert.equal(path.points.length,0);continue;}
     assert.equal(path.points.length,66);assert.equal(path.segments.length,65);
     assert.deepEqual(path.points[0],[start,l.ground]);assert.deepEqual(path.points.at(-1),[end,l.ground]);
     if(k>=0)assert(path.points[64-k][1]<l.ground);else assert(path.points.every(p=>p[1]===l.ground));
     for(let j=0;j<path.segments.length;j++){
      const [x0,y0]=path.points[j],[x1,y1]=path.points[j+1],b=path.segments[j];
      assert(b.every(Number.isFinite));assert.equal(b[4],x1);assert.equal(b[5],y1);
      for(const x of [b[0],b[2]])assert(x>=Math.min(x0,x1)-1e-8&&x<=Math.max(x0,x1)+1e-8);
      for(const y of [b[1],b[3]])assert(y>=Math.min(y0,y1)-1e-8&&y<=Math.max(y0,y1)+1e-8);
     }
    }
   }
  }
  const span={left:w*.25,width:w*.5,base:l.ground,opacity:1},shadow=beamTitleContactShadow(l,span);
  assert(shadow.y>=l.ground&&shadow.width===span.width&&shadow.alpha>0);
  assert(beamTitleContactShadow(l,{...span,base:l.ground-l.u*.2}).alpha<shadow.alpha);
  assert.equal(beamTitleContactShadow(l,{...span,opacity:0}).alpha,0);
  assert.equal(beamTitleContactShadow(l,null),null);
  for(let i=0;i<=20;i++){const p=beamTitleRayGeometry(l,{mx:i/20,my:.3});assert(p.width>0&&p.height>0);assert(Math.abs(p.width-beamTitleRayGeometry(l,{mx:1-i/20,my:.3}).width)<1e-8);}
 }
 console.log('Beam metal: measured smooth spectrum, live title gap, optical profiles and contact shadow PASS');
}

{
 const {beamTitleEnvelope,beamTitleCellPlan,beamTitleLayout,createBeamTitleGlyphCache}=await import('../web/beam_title.js');
 const {FontLibrary}=createRequire(import.meta.url)('skia-canvas');
 if(process.env.CI)assert(FontLibrary.has('SonoFont-oswald'),'Native shipped font must have been registered');
 for(let k=0;k<64;k++){
  const a=Array(64).fill(0);a[k]=.8;const b=beamTitleEnvelope(a);assert.equal(b[k],.8);
  for(let i=0;i<64;i++){assert(b[i]>=a[i]&&b[i]<=.8);assert(Math.abs(i-k)>4?b[i]===0:b[i]>0);}
 }
 assert(beamTitleEnvelope(Array(64).fill(0)).every(x=>!x));
 const glyphs=createBeamTitleGlyphCache({stageCanvas:(_c,w,h)=>new Canvas(w,h),fontEpoch:()=>0});
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){
  const l=beamTitleLayout(w,h),aspect=l.title.w/l.title.h;
  for(const r of [.1,.2,.35,.65,.8,1,1.6,2,3,4,5,8,12]){
   const a=Math.min(aspect,r*1.22),p=beamTitleCellPlan(960,240,a);assert(Math.abs(p.halfX*a/4/p.halfY-1)<.001);assert(p.stepX>p.rimX*2);
  }
  for(const text of ['SONOMOTION','SonoMotion','Русский текст','Қазақша ӘҒҚҢӨҰҮҺІ','I','A','Один длинный текст English Қазақша','']){
   const g=glyphs(null,text,'"SonoFont-oswald", "Arial Narrow", "Noto Sans", sans-serif',null,aspect);
   if(!text){assert.equal(g,null);continue;}
   assert(g);assert(g.emitters.length<=28);if(text==='SONOMOTION')assert(g.emitters.length>0);
   const back=g.back.getContext('2d').getImageData(0,0,960,240).data,front=g.front.getContext('2d').getImageData(0,0,960,240).data,holes=g.holes.getContext('2d').getImageData(0,0,960,240).data;
   for(let i=3;i<holes.length;i+=4)if(holes[i]>220){assert(back[i]>220,'Hole remains in opaque glyph');assert(front[i]<=35,'Bevel cannot cover hole');}
   for(const p of g.emitters){const i=(Math.floor(p.y*240)*960+Math.floor(p.x*960))*4+3;assert(holes[i]>220,'Emitter corresponds to real opening');}
   assert.equal(glyphs(null,text,'"SonoFont-oswald", "Arial Narrow", "Noto Sans", sans-serif',null,aspect),g,'Cached identical mask');
  }
 }
 console.log('Beam metal: native perforated glyphs, physical cell proportions and broad measured spectrum PASS');
}

// Violet tree: actual native raster with separately generated layers; exact seek and audio tests.
{
 const V=await import('../web/violet_tree.js');
 const graph=V.violetTreeGraph();assert.equal(graph.edges.length,175);assert.equal(graph.clusters.length,63);
 const kinds=new Set(graph.edges.map(e=>e.kind));assert.deepEqual([...kinds],['root','trunk','branch','twig']);
 for(const e of graph.edges)assert(e.start<e.end&&e.width>0);
 assert.equal(V.VIOLET_TREE_LEAVES,15);assert.equal(new Set(Array.from({length:55},(_,i)=>V.violetTreeLeafPose(i,2).type)).size,15);
 for(let k=0;k<64;k++){const b=new Float32Array(64);b[k]=.6;const a=V.violetTreeBands({bands:b});assert.equal(a.filter(v=>v>0).length,2);assert.equal(a[63-k],a[64+k]);}
 assert(V.violetTreeBands({}).every(v=>!v));
 for(const d of [0,.22,.5,.85,1]){assert(V.violetTreePulse([{age:d*.99+.12,strength:1}],d)>.99);if(d)assert.equal(V.violetTreePulse([{age:d*.99-.01,strength:1}],d),0);}
 const n=1200,stride=71,frames=new Float32Array(n*stride);for(const f of [590,610,650]){frames[f*stride+65]=.9;frames[f*stride+68]=.8;frames[f*stride+70]=1;}
 const data={n,stride,frames},before={n:600,stride,frameOffset:0,frames:frames.subarray(0,600*stride)},after={n:600,stride,frameOffset:600,frames:frames.subarray(600*stride)};
 for(let f=600;f<680;f++)assert.deepEqual(V.violetTreeEvents(data,f/60),V.violetTreeEvents(after,(f-600)/60,before));
 const preset={id:'46-violet-tree',scene:'violetTree',texts:[],images:[]};
 for(const [w,h] of [[640,360],[360,640],[480,480],[480,600]]){
  const l=V.violetTreeLayout(w,h);assert(l.left>=0&&l.top>=0&&l.ground<h);
  const c=new Canvas(w,h),g=c.getContext('2d'),silent=emptySignal(),active={...emptySignal(),bass:.9,energy:.7,bands:Float32Array.from({length:64},()=>.5),violetTreeEvents:[{age:.5,strength:1}]};
  render(g,preset,{},silent,1,w,h);const a=c.toBufferSync('png');render(g,preset,{},active,1,w,h);const b=c.toBufferSync('png');assert(!a.equals(b));
  render(g,preset,{},active,2,w,h);assert(!b.equals(c.toBufferSync('png')));render(g,preset,{},active,1,w,h,{}, {preview:true});assert(b.equals(c.toBufferSync('png')));
  const pixels=readRaster(g,0,0,w,h).data;assert(pixels.some((v,i)=>i%4!==3&&v>160));
 }
 console.log('Violet tree: connected geometry, 15 leaf designs, 64 measured bands, history across blocks, native raster and deterministic preview/export PASS');
}

{
 const V=await import('../web/violet_tree.js'),graph=V.violetTreeGraph();
 for(const e of graph.edges){assert.deepEqual(V.violetTreePoint(e,0),e.a);assert.deepEqual(V.violetTreePoint(e,1),e.b);assert(e.start<e.end);}
 for(const o of graph.clusters){
  assert(o.x-o.r*1.2-12>=0&&o.x+o.r*1.2+12<=900&&o.y-o.r*.64-12>=0,'Crown must remain inside art');
  assert(graph.edges.some(e=>e.kind==='twig'&&e.end===o.delay&&e.b[0]===o.x&&e.b[1]===o.y),'Connected blossom');
 }
 assert.equal(V.violetTreeLightBins([]).flat().length,0);
 const roots=V.violetTreeLightBins([{age:.10,strength:1}]).flat(),tips=V.violetTreeLightBins([{age:1.04,strength:1}]).flat();
 assert(roots.length>0&&roots.every(e=>e.delay<.102));assert(tips.length>0&&tips.every(e=>e.delay>.8));
 for(const [w,h] of [[1280,720],[1920,1080],[720,1280],[1080,1920],[720,720],[1080,1080],[720,900],[1080,1350]]){
  const l=V.violetTreeLayout(w,h),sw=Math.min(1280,Math.max(720,Math.round(w*.8))),sh=Math.round(sw*h/w),gy=l.ground*sh/h;
  assert(l.left>=0&&l.top>=0&&l.ground<h);
  assert(Math.abs(l.top+l.treeH*548/560-l.ground)<1e-8);
  for(let i=0;i<64;i++){
   const row=V.violetTreeWaterRow(i,64,gy,h-l.ground,w,2,.7,l.ground);
   assert(row.sy>=0&&row.sy+row.sourceH<=gy+1e-7);
   assert(row.y>=l.ground&&row.y+row.height<=h+1e-7,'Use output coordinates, not source coordinates for water');
   assert(row.alpha>=0&&row.alpha<=1);
  }
 }
 // Real raster: isolate a musical travelling pulse with the spectrum held silent.
 const renderTree=V.createVioletTreeRenderer({stageCanvas:(_c,w,h)=>new Canvas(w,h)});
 const c=new Canvas(640,360),g=c.getContext('2d'),t=3,quiet={bands:new Float32Array(64),violetTreeEvents:[]};
 const capture=signal=>{g.clearRect(0,0,640,360);renderTree(g,640,360,signal,t);return Buffer.from(readRaster(g,0,0,640,360).data);};
 const a=capture(quiet),b=capture({...quiet,violetTreeEvents:[{age:.12,strength:1}]}),d=capture({...quiet,violetTreeEvents:[{age:1.04,strength:1}]});
 assert(!a.equals(b)&&!a.equals(d)&&!b.equals(d),'Root and canopy pulses must be distinct');
 assert(b.equals(capture({...quiet,violetTreeEvents:[{age:.12,strength:1}]})),'Absolute-time pulse is repeatable');
 const y=Math.ceil(V.violetTreeLayout(640,360).ground),offset=y*640*4;
 assert(!a.subarray(offset).equals(b.subarray(offset)),'Root light must also reach water reflection');
 console.log('Violet tree: curved connections, safe crown, progressive light and reflected native root pulse PASS');
}

// Violet tree: reference composition, detached leaves, overlapping travelling light and continuous water mapping.
{
 const V=await import('../web/violet_tree.js');
 for(const d of [0,.22,.5,.85,1]){const e={age:d*.99+.12,strength:.5};assert(Math.abs(V.violetTreePulse([e,e],d)-.75)<1e-9);}
 assert.equal(V.violetTreeWaterEnergy([{age:0,strength:1}],0),0);
 assert(V.violetTreeWaterEnergy([{age:.3,strength:1}],0)>.7);
 assert.equal(V.violetTreeWaterEnergy([{age:1,strength:1}],0),0);
 assert.equal(V.violetTreeSway(548,100),0);
 for(const t of [-3600,-1,0,1,100,3600,1e6])for(const y of [548,549,560,1000])for(const w of [100,720,900,1920])assert.equal(V.violetTreeSway(y,t,w),0,'Anchored trunk returns positive zero at all times and sizes');
 const graph=V.violetTreeGraph();for(let i=0;i<63;i++){const b=new Float32Array(64);b[42+i%22]=1;assert.equal(V.violetTreeCrownLevel(graph.clusters[i],[],{high:1,bands:b},i),.14);assert.equal(V.violetTreeCrownLevel(graph.clusters[i],[],{high:0,bands:b},i),0);}
 for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){const l=V.violetTreeLayout(w,h);assert(l.top>=0&&l.left>=0);assert(l.ground/h>=.65&&l.ground/h<=.785+1e-9);let edge=l.ground;for(let i=0;i<64;i++){const r=V.violetTreeWaterRow(i,64,l.ground,h-l.ground,w,3,.7,l.ground,.8);assert(Math.abs(r.sy+r.sourceH-edge)<1e-7);assert(r.alpha>=0&&r.alpha<=1);edge=r.sy;}}
 for(let i=0;i<55;i++)for(const t of [-23,0,1,9.75,30,9000]){const a=V.violetTreeLeafPose(i,t);assert.deepEqual(a,V.violetTreeLeafPose(i,t));assert(Object.values(a).every(Number.isFinite));assert(a.alpha>=0&&a.alpha<=1&&a.y<=548);}
 const renderTree=V.createVioletTreeRenderer({stageCanvas:(_c,w,h)=>new Canvas(w,h)}),c=new Canvas(640,360),g=c.getContext('2d'),quiet={bands:new Float32Array(64),violetTreeEvents:[]};
 const capture=s=>{g.clearRect(0,0,640,360);renderTree(g,640,360,s,3);return Buffer.from(readRaster(g,0,0,640,360).data);};
 const a=capture(quiet),b=capture({...quiet,high:1,bands:Float32Array.from({length:64},(_,i)=>i>=42?.8:0)});assert(!a.equals(b));assert(a.equals(capture(quiet)));
 console.log('Violet tree: detached leaves, overlapping pulses, water continuity and high-band raster PASS');
}

// Violet tree: tapered material and composition measured from the still reference.
{
 const V=await import('../web/violet_tree.js'),graph=V.violetTreeGraph();
 assert.equal(V.violetTreeLayout(1280,720).ground/720,.785);
 for(const e of graph.edges){const a=V.violetTreeBarkSection(e,0),b=V.violetTreeBarkSection(e,1);assert(e.kind==='root'?b.r>a.r:b.r<a.r);for(let i=0;i<=16;i++){const q=V.violetTreeBarkSection(e,i/16);assert(q.r>0&&Object.values(q).flat().every(Number.isFinite));}}
 assert(V.violetTreeLightWidths({width:30})[2]>V.violetTreeLightWidths({width:2})[2]);assert.equal(V.violetTreeLightBins([]).length,16);
 const renderer=V.createVioletTreeRenderer({stageCanvas:(_c,w,h)=>new Canvas(w,h)}),c=new Canvas(640,360),g=c.getContext('2d'),quiet={bands:new Float32Array(64),violetTreeEvents:[]};
 const capture=s=>{g.clearRect(0,0,640,360);renderer(g,640,360,s,5);return Buffer.from(readRaster(g,0,0,640,360).data);};
 const a=capture(quiet),b=capture({...quiet,violetTreeEvents:[{age:.5,strength:1}]});assert(!a.equals(b));assert(a.equals(capture(quiet)));
 console.log('Violet tree: tapered bark, layered blossoms and thickness-scaled light PASS');
}

// Violet tree: projected water, quiet cache and equivalent event grouping.
{
 const V=await import('../web/violet_tree.js');const l=V.violetTreeLayout(640,360),depth=360-l.ground;
 let edge=l.ground;for(let i=0;i<64;i++){const r=V.violetTreeWaterRow(i,64,l.ground,depth,640,2,.8,l.ground,.6);assert(Math.abs(r.sy+r.sourceH-edge)<1e-7);edge=r.sy;}
 assert(Math.abs(l.ground-edge-depth*1.08)<1e-7);assert.equal(V.violetTreeBarStyle(0,1,100).haloAlpha,0);assert.equal(V.violetTreeBarStyle(1,1,100).height,100);
 for(let i=0;i<=125;i++){const events=[{age:i/100,strength:.8},{age:i/100+.12,strength:.6}],bins=V.violetTreeLightBins(events,.5),groups=V.violetTreeLightGroups(events,.5);for(let j=0;j<16;j++){assert.equal(bins[j].length,groups[j].flat().length);assert(groups[j].every((g,k)=>g.every(e=>(e.width>=24?2:e.width>=6?1:0)===k)));}}
 const renderer=V.createVioletTreeRenderer({stageCanvas:(_c,w,h)=>new Canvas(w,h)}),c=new Canvas(640,360),g=c.getContext('2d'),quiet={bands:new Float32Array(64),violetTreeEvents:[]};
 const capture=s=>{g.clearRect(0,0,640,360);renderer(g,640,360,s,5);return Buffer.from(readRaster(g,0,0,640,360).data);};
 const a=capture(quiet),b=capture({...quiet,violetTreeEvents:[{age:.12,strength:1}]});assert(!a.equals(b));assert(a.equals(capture(quiet)));
 console.log('Violet tree: projected reflection, grouped light and reusable quiet composition PASS');
}

// Violet tree: inner and outer branch attachment and safe expanded crown.
{
 const V=await import('../web/violet_tree.js'),graph=V.violetTreeGraph();
 for(const e of graph.edges){if(e.kind!=='twig')continue;const prior=graph.edges.some(p=>p!==e&&p.end===e.start&&p.b[0]===e.a[0]&&p.b[1]===e.a[1]);if(prior)continue;assert(graph.edges.some(p=>p.kind==='branch'&&p.start<e.start&&p.end>e.start&&Math.hypot(...V.violetTreePoint(p,(e.start-p.start)/(p.end-p.start)).map((v,i)=>v-e.a[i]))<1e-7),'Twig must attach to its actual curved parent');}
 assert.equal(V.violetTreeBarStyle(1,1,100).haloAlpha,.33);
 for(const [w,h] of [[1280,720],[1920,1080],[720,1280],[1080,1920],[720,720],[1080,1080],[720,900],[1080,1350]]){const l=V.violetTreeLayout(w,h);let edge=l.ground;for(let i=0;i<64;i++){const q=V.violetTreeWaterRow(i,64,l.ground,h-l.ground,w,3,.7,l.ground,.8);assert(Math.abs(q.sy+q.sourceH-edge)<1e-7);assert(q.alpha>=0&&q.alpha<=1);edge=q.sy;}assert(Math.abs(l.ground-edge-Math.min(l.ground*.98,(h-l.ground)*1.08))<1e-7);}
 console.log('Violet tree: curved inner branches and calibrated water projection PASS');
}

 // Violet tree: continuous sheared strips, shore lock and time-varying surface glints.
{
 const V=await import('../web/violet_tree.js');
 for(const [w,h] of [[1280,720],[1920,1080],[720,1280],[1080,1920],[720,720],[1080,1080],[720,900],[1080,1350]]){
  const l=V.violetTreeLayout(w,h),depth=h-l.ground;
  for(const t of [0,.016,2.3,3600]) {
   let edge=null;
   for(let i=0;i<28;i++){const p=V.violetTreeSwayStrip(i,28,t,l.treeW,l.treeH,l.top);assert(Object.values(p).every(Number.isFinite));if(edge!==null)assert(Math.abs(p.offset-edge)<1e-9,'Adjacent sway strips share endpoints');edge=p.offset+p.shear*p.height;}
   assert(Math.abs(edge)<1e-9,'Trunk base remains anchored');
   for(const energy of [0,.5,1]){const shore=V.violetTreeWaterRow(0,64,l.ground,depth,w,t,energy,l.ground,.8);assert.equal(shore.dx,0);assert(Math.abs(shore.alpha-V.violetTreeWaterRow(0,64,l.ground,depth,w,t+1,energy,l.ground,.8).alpha)<1e-12);for(let i=0;i<38;i++){const p=V.violetTreeWaterGlint(i,38,w,l.ground,depth,t,energy,.8,Array(128).fill(.5));assert(p.x-p.len>=0&&p.x+p.len<=w+1e-9&&p.y>l.ground&&p.y<h&&p.alpha>=0&&p.alpha<=1);}}
  }
  assert.notDeepEqual(V.violetTreeWaterGlint(17,38,w,l.ground,depth,0,.7,.8,[]),V.violetTreeWaterGlint(17,38,w,l.ground,depth,1,.7,.8,[]));
 }
 console.log('Violet tree: continuous sway boundaries, anchored shoreline and bounded moving glints PASS');
}

// Violet tree: continuous reflected geometry and independent deterministic leaf flights.
{
 const V=await import('../web/violet_tree.js'),ok=(condition,message)=>assert(condition,message);

 for(const d of [0,.22,.5,.85,1]){
  const p=a=>V.violetTreePulse([{age:d*.99+a,strength:1}],d);
  ok(p(.001)<.001&&p(.239)<.001&&p(.12)>.9999,'pulse edge and maximum');
  ok(Math.abs(p(.02)-p(.22))<1e-9,'symmetric pulse');
  const e={age:d*.99+.12,strength:.5};ok(Math.abs(V.violetTreePulse([e,e],d)-.75)<1e-9,'overlap');
 }
 for(let i=0;i<55;i++){
  let prior=null,changes=0;
  for(let j=0;j<=1200;j++){const t=j/30,p=V.violetTreeLeafPose(i,t),f=V.violetTreeLeafFlight(i,t);
   ok(Object.values(p).every(Number.isFinite)&&p.x>=12&&p.x<=888&&p.y<=548&&p.alpha>=0&&p.alpha<=1,'leaf bounds');
   ok(JSON.stringify(p)===JSON.stringify(V.violetTreeLeafPose(i,t)),'repeatable');
   if(prior&&prior.flight.cycle===f.cycle){ok(p.y>=prior.pose.y-1e-7,'monotonic fall '+i+' '+t);ok(Math.abs(p.x-prior.pose.x)<15,'horizontal continuity');}
   if(prior&&prior.flight.cycle!==f.cycle){changes++;ok(p.alpha<.025&&prior.pose.alpha<.025,'invisible loop seam '+i+' '+t+' '+p.alpha+' '+prior.pose.alpha);ok(f.phase!==prior.flight.phase,'flight variation');}
   prior={pose:p,flight:f};
  }
  ok(changes>=2,'cycles');
 }
 for(const [w,h] of [[1280,720],[1920,1080],[720,1280],[1080,1920],[720,720],[1080,1080],[720,900],[1080,1350]]){
  const l=V.violetTreeLayout(w,h),depth=h-l.ground;
  for(const t of [0,.016,2,3600])for(const energy of [0,.5,1]){
   const get=i=>V.violetTreeWaterRow(i,64,l.ground,depth,w,t,energy,l.ground,.8);
   for(let i=0;i<64;i++){const row=get(i),next=get(i+1),p=V.violetTreeWaterStrip(row,next.dx);ok(Math.abs(-row.y*p.shear+p.translate-row.dx)<1e-8,'near reflection');ok(Math.abs(-(row.y+row.height)*p.shear+p.translate-next.dx)<1e-8,'far reflection');}
  }
 }

 const renderer=V.createVioletTreeRenderer({stageCanvas:(_c,w,h)=>new Canvas(w,h)}),canvas=new Canvas(640,360),g=canvas.getContext('2d'),s={bands:new Float32Array(64),violetTreeEvents:[{age:.4,strength:1}]};
 const capture=t=>{g.clearRect(0,0,640,360);renderer(g,640,360,s,t);return canvas.toBufferSync('png');};
 const a=capture(2),b=capture(2.5);assert(!a.equals(b));assert(a.equals(capture(2)));assert.deepEqual([g.getTransform().a,g.getTransform().d,g.getTransform().e,g.getTransform().f],[1,1,0,0]);
 console.log('Violet tree: soft pulse, variable leaf flights, continuous reflection shear and deterministic native raster PASS');
}

// Violet tree: independent organic material detail and exact mirrored spectrum.
{
 const V=await import('../web/violet_tree.js'),ok=(v,m)=>assert(v,m);
 
 const graph=V.violetTreeGraph();
 ok(graph.edges.length===175&&graph.clusters.length===63,'original graph');
 for(let i=0;i<graph.clusters.length;i++){const o=graph.clusters[i],p=V.violetTreeBlossomPlan(o,i);
  ok(p.groups.length===7&&p.flowers.length===174,'foliage count');
  ok(JSON.stringify(p)===JSON.stringify(V.violetTreeBlossomPlan(o,i)),'deterministic foliage');
  for(const f of p.flowers){ok(Object.values(f).filter(v=>typeof v==='number').every(Number.isFinite),'finite flower');ok(f.x-f.r*1.1>=0&&f.x+f.r*1.1<=900&&f.y-f.r*1.1>=0&&f.y+f.r*1.1<=560,'flower bounds');ok(f.light>=0&&f.light<=1&&f.r>0,'flower material');}
 }
 for(let i=0;i<graph.edges.length;i++){const e=graph.edges[i],p=V.violetTreeBarkGrain(e,i);
  ok(JSON.stringify(p)===JSON.stringify(V.violetTreeBarkGrain(e,i)),'grain deterministic');
  ok(e.width<4?p.length===0:p.length>=8&&p.length<=84,'grain count');
  for(const f of p)ok([...f.a,...f.b,f.width].every(Number.isFinite)&&f.width>0,'finite grain');
 }
 for(let i=0;i<64;i++)for(const v of [0,.01,.2,.5,.8,1,2,-1,NaN]){
  const bands=new Float32Array(64);bands[i]=v;const a=V.violetTreeBands({bands}),g=i<14?2:i<42?3:4.3,x=Math.max(0,Math.min(1,Number(bands[i])||0)),expected=(1-Math.exp(-g*x))/(1-Math.exp(-g));
  ok(a.length===128&&a[63-i]===expected&&a[64+i]===expected,'exact mirror gain');
  ok(a.every((b,j)=>j===63-i||j===64+i||b===0),'no fake frequency');
 }

 const renderer=V.createVioletTreeRenderer({stageCanvas:(_c,w,h)=>new Canvas(w,h)}),canvas=new Canvas(640,360),g=canvas.getContext('2d');
 const s={bands:Float32Array.from({length:64},(_,i)=>i/63),high:.7,energy:.6,violetTreeEvents:[{age:1.04,strength:.95}]};
 const capture=t=>{g.clearRect(0,0,640,360);renderer(g,640,360,s,t);return canvas.toBufferSync('png');};
 const a=capture(2),b=capture(3);assert(!a.equals(b));assert(a.equals(capture(2)));
 console.log('Violet tree: deterministic layered blossom and bark detail, exact 64-band mirroring and native repeatability PASS');
}

// Violet tree: parent-synchronized side veins, measured water pulses and full history.
{
 const V=await import('../web/violet_tree.js'),ok=(v,m)=>assert(v,m);
 
 const sizes=[[1280,720],[1920,1080],[720,1280],[1080,1920],[720,720],[1080,1080],[720,900],[1080,1350]];
 for(const [w,h] of sizes){const l=V.violetTreeLayout(w,h),depth=h-l.ground,r=a=>V.violetTreeWaterRipples([{age:a,strength:1}],w,l.ground,depth,l.treeW);
  ok(r(0).length===0&&r(1.2).length===0,'zero outside actual pulse');
  ok(V.violetTreeWaterRipples([],w,l.ground,depth,l.treeW).length===0,'silence');
  ok(r(.6).length===3&&r(.6)[0].rx>r(.3)[0].rx,'outward propagation');
  for(let i=0;i<=120;i++){const a=i/100,ps=r(a);ok(JSON.stringify(ps)===JSON.stringify(r(a)),'repeatable ripples');for(const p of ps){ok(Object.values(p).every(Number.isFinite)&&p.x-p.rx>=0&&p.x+p.rx<=w&&p.y-p.ry>=l.ground-1e-9&&p.y+p.ry<=h&&p.alpha>=0&&p.alpha<=.25,'ripple bounds');}}
 }
 let veinCount=0;for(const e of V.violetTreeLightBins([{age:.3,strength:1},{age:.5,strength:1},{age:.8,strength:1},{age:1.02,strength:1}]).flat()){
  const veins=V.violetTreeVeins(e);ok(veins.length===(e.width>=9&&e.kind!=='twig'?2:0),'eligible veins');
  for(const p of veins){veinCount++;ok(p.delay===e.delay&&p.kind===e.kind&&Math.hypot(p.a[0]-e.a[0],p.a[1]-e.a[1])<=e.width*.18&&Math.hypot(p.b[0]-e.b[0],p.b[1]-e.b[1])<=e.width*.18,'veins stay near original conductor');}
 }ok(veinCount>0,'actual vein detail');
 // Previous-block data must be supplied for all 83 frames where a peak can depend on it.
 const n=1800,stride=71,frames=new Float32Array(n*stride);let seed=48321;
 for(let i=0;i<n;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const v=seed/4294967296;frames[i*stride+65]=v;frames[i*stride+68]=.7;frames[i*stride+69]=(v>.74?v:0);frames[i*stride+70]=(v>.87?v:0);}
 const full={n,stride,frames};let compared=0;ok(V.VIOLET_TREE_HISTORY===83,'history length');
 for(const start of [600,1200]){const block={n:600,stride,frameOffset:start,frames:frames.subarray(start*stride,(start+600)*stride)},previous={n:600,stride,frameOffset:start-600,frames:frames.subarray((start-600)*stride,start*stride)};
  for(let i=0;i<100;i++){const a=V.violetTreeEvents(full,(start+i)/60),b=V.violetTreeEvents(block,i/60,i<V.VIOLET_TREE_HISTORY?previous:null);ok(JSON.stringify(a)===JSON.stringify(b),'block boundary '+start+' '+i);compared++;}
 }ok(compared===200,'all boundary cases');

 const renderer=V.createVioletTreeRenderer({stageCanvas:(_c,w,h)=>new Canvas(w,h)}),canvas=new Canvas(640,360),g=canvas.getContext('2d');
 const silent={bands:new Float32Array(64),violetTreeEvents:[]};
 const capture=s=>{g.clearRect(0,0,640,360);renderer(g,640,360,s,2);return canvas.toBufferSync('png');};
 const a=capture(silent),b=capture({...silent,violetTreeEvents:[{age:.5,strength:1}]});assert(!a.equals(b));assert(a.equals(capture(silent)));
 console.log('Violet tree: synchronized side veins, expanding water fronts and previous-block continuity PASS');
}

// Violet tree: neural water source bounds, time and measured-energy deformation.
{
 const V=await import('../web/violet_tree.js'),ok=(v,m)=>assert(v,m);
 
 const sizes=[[1280,720],[1920,1080],[720,1280],[1080,1920],[720,720],[1080,1080],[720,900],[1080,1350]];
 for(const [w,h] of sizes){const l=V.violetTreeLayout(w,h),depth=h-l.ground;
  for(const t of [0,.01,1.5,600,9000])for(const energy of [0,.5,1]){
   let edge=l.ground;
   for(let i=0;i<16;i++){const p=V.violetTreeWaterTextureRow(i,16,w,l.ground,depth,t,energy,.8);
    ok(Object.values(p).every(Number.isFinite)&&p.sx>=0&&p.sx+p.sourceW<=320+1e-8&&p.sy>=0&&p.sy+p.sourceH<=180+1e-8,'valid source texture');
    ok(Math.abs(p.y-edge)<1e-8&&p.x===0&&p.w===w&&p.h>0,'continuous destination');edge=p.y+p.h;
    ok(JSON.stringify(p)===JSON.stringify(V.violetTreeWaterTextureRow(i,16,w,l.ground,depth,t,energy,.8)),'deterministic');
   }ok(Math.abs(edge-h)<1e-8,'whole water region');
  }
  const get=(t,e)=>V.violetTreeWaterTextureRow(12,16,w,l.ground,depth,t,e,.8);
  ok(get(.5,0).sx!==get(1,0).sx,'time movement');ok(get(.5,0).sx!==get(.5,1).sx,'music movement');
 }
 const a={width:320,height:180};
 ok(V.violetTreeWaterAsset({[V.VIOLET_TREE_WATER_ASSET]:a})===a,'actual asset');
 ok(V.violetTreeWaterAsset({})===null,'legacy fallback');
 ok(V.violetTreeWaterAsset({[V.VIOLET_TREE_WATER_ASSET]:{width:319,height:180}})===null,'invalid dimensions');

 console.log('Violet tree: independent neural water texture motion and valid source sampling PASS');
}

{
 const V=await import('../web/violet_tree.js'),g=V.violetTreeGeneratedGraph(),key=(p,d)=>p.join(',')+'@'+d;
 const ends=new Set(g.edges.map(e=>key(e.b,e.end)));
 for(const e of g.edges){assert(e.start<e.end&&e.start>=0&&e.end<=1);if(e.start>0)assert(ends.has(key(e.a,e.start)),'traced branch is connected at the same arrival delay');}
 for(const e of g.segments){assert(e.delay>=0&&e.delay<=1&&e.width>0);assert([...e.a,...e.b].every(Number.isFinite));}
 assert(g.segments.length>100&&g.clusters.length===16);
 const active=(age)=>V.violetTreeLightGroups([{age,strength:1}],.5,g.segments).flat(2);
 assert(active(.10).length>0&&active(.10).every(e=>e.kind==='root'));assert(active(.48).some(e=>e.kind==='trunk'));assert(active(1.04).some(e=>e.kind==='twig'||e.kind==='branch'));
 assert.equal(V.violetTreeLightGroups([],0,g.segments).flat(2).length,0);
 for(let i=0;i<55;i++)for(const t of [0,1.1,15,600]){const pose=V.violetTreeLeafPose(i,t,true);assert.deepEqual(pose,V.violetTreeLeafPose(i,t,true));assert(Object.values(pose).every(Number.isFinite)&&pose.y<=548);}
 const im={width:448,height:224};assert.equal(V.violetTreeArtAsset({[V.VIOLET_TREE_ART_ASSET]:im}),im);assert.equal(V.violetTreeArtAsset({}),null);assert.equal(V.violetTreeArtAsset({[V.VIOLET_TREE_ART_ASSET]:{width:449,height:224}}),null);
 console.log('Violet tree: traced generated art graph, root-to-crown pulse and image-specific leaves PASS');
}

{
 const V=await import('../web/violet_tree.js'),r=V.VIOLET_TREE_ROOT_RECT,w=V.VIOLET_TREE_ROOT_W,h=V.VIOLET_TREE_ROOT_H;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const d=V.violetTreeRootDelay(r.x+(x+.5)*r.w/w,r.y+(y+.5)*r.h/h),q=V.violetTreeRootWeights(d);assert(d>=0&&d<=.22);assert(q.lo<=q.hi&&q.hi<V.VIOLET_TREE_ROOT_BINS);assert.equal(q.low+q.high,255);assert(Math.abs(.22*(q.lo*q.low+q.hi*q.high)/255/(V.VIOLET_TREE_ROOT_BINS-1)-d)<.00005);}
 const root=V.violetTreeGeneratedGraph().edges.filter(e=>e.kind==='root');for(const e of root){assert(Math.abs(V.violetTreeRootDelay(...e.a)-e.start)<1e-10||e.start===0);assert(Math.abs(V.violetTreeRootDelay(...e.b)-e.end)<1e-10);}
 const l=(age)=>V.violetTreeRootLevels([{age,strength:1}]);assert(l(.12)[0]>.99&&l(.12).at(-1)===0);assert(l(.22*.99+.12).at(-1)>.99&&l(.22*.99+.12)[0]===0);assert(V.violetTreeRootLevels([]).every(v=>!v));assert(l(1).every(v=>!v));
 const im={width:192,height:64};assert.equal(V.violetTreeRootAsset({[V.VIOLET_TREE_ROOT_ASSET]:im}),im);assert.equal(V.violetTreeRootAsset({}),null);assert.equal(V.violetTreeRootAsset({[V.VIOLET_TREE_ROOT_ASSET]:{width:192,height:63}}),null);
 console.log('Violet tree: independent generated root texture, spatial pulse interpolation and silence PASS');
}

{
 const V=await import('../web/violet_tree.js');
 for(const t of [0,.1,1,15,600,9000])for(const e of [0,.5,1])for(const high of [0,.5,1]){
  let prev=null;for(let i=0;i<16;i++){const p=V.violetTreeWaterTextureTransform(i,16,t,e,high);const x0=p.shear*p.sy+p.translate,x1=p.shear*(p.sy+p.sourceH)+p.translate;
   assert(Object.values(p).every(Number.isFinite));assert(x0<=0&&x1<=0&&x0+320*p.scale>=320&&x1+320*p.scale>=320);if(prev!==null)assert(Math.abs(prev-x0)<1e-9,'Adjacent water strips share a boundary');prev=x1;
  }
 }
 assert.equal(V.violetTreeBlossomAnchors(new Uint8ClampedArray(8),448,224).size,0);
 const data=new Uint8ClampedArray(448*224*4);for(let i=0;i<data.length;i+=4){data[i]=160;data[i+1]=80;data[i+2]=210;data[i+3]=255;}const anchors=V.violetTreeBlossomAnchors(data,448,224);assert.equal(anchors.size,16);
 for(let i=0;i<55;i++)for(const t of [0,1.1,15,600,9000]){const a=V.violetTreeLeafFlight(i,t,true,anchors),b=V.violetTreeLeafFlight(i,t,true,anchors);assert.deepEqual(a,b);assert(Number.isFinite(a.startX)&&Number.isFinite(a.startY));}
 console.log('Violet tree: visible blossom emission and continuous independent water texture PASS');
}

{
 const V=await import('../web/violet_tree.js');
 for(const [w,h] of [[1280,720],[1920,1080],[720,1280],[1080,1920],[720,720],[1080,1080],[720,900],[1080,1350]]){
  const l=V.violetTreeLayout(w,h),sw=Math.min(1280,Math.max(720,Math.round(w*.8))),sh=Math.round(sw*h/w),gy=Math.floor(l.ground*sh/h),top=l.top*sh/h,rh=Math.ceil((h-l.ground)*sh/h);
  for(const [t,e,hi] of [[0,0,0],[1.5,1,1],[600,.5,.7]]){let prev=gy;for(let i=0;i<64;i++){const a=V.violetTreeReflectionRow(i,64,gy,top,sw,rh,t,e,hi);assert(a.sourceH>0&&a.sy>=0&&a.alpha>=0&&a.alpha<=1);assert(Math.abs(a.sy+a.sourceH-prev)<1e-7);prev=a.sy;}assert(Math.abs(prev-top)<1e-7,'Reflection must reach the top of the tree in every layout');}
 }
 // A red crown and a blue root band expose a reversed or truncated source,
 // even with the water and music layers held fixed.
 const source=new Canvas(200,200),s=source.getContext('2d'),out=new Canvas(200,60),g=out.getContext('2d');s.fillStyle='#ff0000';s.fillRect(0,0,200,100);s.fillStyle='#0000ff';s.fillRect(0,100,200,100);
 V.paintVioletTreeReflection(g,source,200,60,200,0,0,0,0);const a=readRaster(g,100,3,1,1).data,b=readRaster(g,100,54,1,1).data;assert(a[2]>a[0]&&b[0]>b[2]&&b[3]>0,'Both reflected roots and crown must be visible, in reverse order');
 for(const time of [0,1.5,600]){V.paintVioletTreeReflection(g,source,200,60,200,0,time,1,1);const d=readRaster(g,0,0,200,60).data;for(let i=3;i<d.length;i+=4)if(!(d[i]>0))assert(d[i]>0,'No empty reflection strips or side edges at pixel '+(i>>2));const png=out.toBufferSync('png');V.paintVioletTreeReflection(g,source,200,60,200,0,time,1,1);assert(png.equals(out.toBufferSync('png')),'Same absolute time produces the same reflection');}
 console.log('Violet tree: complete perspective reflection, continuous opacity and native edge coverage PASS');
}

// Generated tree: separate flower illumination and lazy legacy graphics.
{
 const V=await import('../web/violet_tree.js');
 const colors=[[150,65,210,255],[60,45,30,255],[130,130,130,255],[150,65,210,0],[110,40,170,160],[255,255,255,255]],gw=6,gh=100;
 const raw=Uint8ClampedArray.from(Array.from({length:gh},()=>colors.flat()).flat()),graded=V.violetTreeGradeArt(raw,gw,gh);
 for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){const i=(y*gw+x)*4;assert.equal(graded[i+3],raw[i+3]);for(let k=0;k<3;k++){assert(graded[i+k]>=raw[i+k]);if(x===1||x===2||x===3||x===5||y>=78)assert.equal(graded[i+k],raw[i+k]);}}
 assert(graded[0]>raw[0]&&graded[1]>raw[1]&&graded[2]>raw[2]);
 assert(graded[70*gw*4]-raw[70*gw*4]<graded[0]-raw[0]);
 assert.deepEqual(raw,Uint8ClampedArray.from(Array.from({length:gh},()=>colors.flat()).flat()));
 assert.deepEqual(graded,V.violetTreeGradeArt(raw,gw,gh));
 assert.equal(V.violetTreePetalOpacity(180,80,220,0),0);
 assert.equal(V.violetTreePetalOpacity(60,45,30,255),0);
 assert.equal(V.violetTreePetalOpacity(130,130,130,255),0);
 assert(V.violetTreePetalOpacity(150,65,210,255)>200);
 const m=V.violetTreePetalMask(Uint8ClampedArray.from([150,65,210,255,60,45,30,255,150,65,210,0]));
 assert.deepEqual(Array.from(m),[255,255,255,255,255,255,255,0,255,255,255,0]);
 const full=Object.fromEntries([['violet-tree-art.webp',[448,224]],['violet-tree-roots.webp',[192,64]],['violet-tree-water.webp',[320,180]],['violet-tree-leaves.png',[360,24]]].map(([name,[w,h]])=>{const a=new Canvas(w,h),g=a.getContext('2d');g.fillStyle='#9641d2';g.fillRect(0,0,w,h);return [name,a];}));
 let ellipses=0;const stage=(_c,w,h)=>{const a=new Canvas(w,h),g=a.getContext('2d'),ellipse=g.ellipse.bind(g);g.ellipse=(...args)=>{ellipses++;return ellipse(...args);};return a;};
 const render=V.createVioletTreeRenderer({stageCanvas:stage}),c=new Canvas(640,360),g=c.getContext('2d'),s={bands:new Float32Array(64),violetTreeEvents:[]};
 render(g,640,360,s,3,{},full);const first=ellipses;
 assert(first<2000,'Generated preset must not construct the procedural tree');
 render(g,640,360,s,3,{},{});assert(ellipses-first>10000,'Legacy graphics remain available');
 const second=ellipses;render(g,640,360,s,3,{},{});assert(ellipses-second<2000,'Legacy graphics are cached');
 console.log('Violet tree: petal-only mask and lazy legacy rendering PASS');
}

// Direction 13: scoped spectrum scratch reuse, isolation and reset.
{
 const {spectrumLevels:fresh,withSpectrumLevels:borrow}=await import('../web/engine.js');
 const s={bands:Float32Array.from({length:64},(_,i)=>(i*13%63)/63)};
 for(const n of [1,3,32,48,64,65,96,180,181])for(const mirror of [false,true])for(const o of [{},{band:[3,17],threshold:.2,gain:2,curve:'smooth'},{direction:'reverse',curve:'soft'},{band:[-1,63]},{gain:NaN}])borrow(s,o,n,mirror,v=>assert.deepEqual(v,fresh(s,o,n,mirror)));
 let first;borrow(s,{},48,false,v=>{first=v;const expected=v.slice();borrow({}, {},48,false,w=>{assert.notEqual(w,v);assert(w.every(x=>x===0));});assert.deepEqual(v,expected);});
 borrow({}, {},48,false,v=>{assert.equal(v,first);assert(v.every(x=>x===0));});
 assert.throws(()=>borrow(s,{},48,false,()=>{throw new Error('borrow-test');}),/borrow-test/);
 borrow(s,{},48,false,v=>assert.equal(v,first));
 assert.notEqual(fresh(s,{},48),fresh(s,{},48));
 console.log('Optimization: scoped spectrum scratch PASS');
}

// Packed seed/direction plans preserve the original double-precision particle formula.
{
 const {particlePositions}=await import('../web/engine.js');
 const rnd=i=>{const v=Math.sin(i*127.1+311.7)*43758.5453;return v-Math.floor(v);},wrap=v=>v-Math.floor(v);
 const reference=(seed,t,w,h,count,angle,spread)=>Array.from({length:count},(_,i)=>{const k=i+seed*181,heading=angle+(rnd(k+101)-.5)*spread,span=Math.min(w,h),travel=t*.04*span*(.65+.7*rnd(k+73));return {x:wrap(rnd(k+1)+travel*Math.cos(heading)/w)*w,y:wrap(rnd(k+2)+travel*Math.sin(heading)/h)*h,r:Math.max(.25,.003*span*(.65+.7*rnd(k+9))),alpha:.4*(.65+.35*rnd(k+31)),heading};});
 for(const seed of [-2,0,1,5.5,30])for(const count of [1,20,180,4,181])for(const t of [-2,0,.5,18])for(const [angle,spread] of [[-Math.PI/2,.4],[.7,0],[2,1.2]])assert.deepEqual(particlePositions({},t,1280,720,{seed,angle,spread},count),reference(seed,t,1280,720,count,angle,spread));
 for(let seed=0;seed<40;seed++)particlePositions({},2,720,1280,{seed},180);
 assert.deepEqual(particlePositions({},1,1280,720,{seed:0},180),reference(0,1,1280,720,180,-Math.PI/2,.4));
 console.log('Optimization: packed particle plans PASS');
}

// Glitch's draw-local particle pool must not leak into the public helper API or across frames.
{
 const M=await import('../web/engine.js');
 const a=M.glitchParticlePoint(640,360,1,3,5,1,.7,0),copy={...a};
 const b=M.glitchParticlePoint(640,360,1,3,5,2,.2,0);assert.notEqual(a,b);assert.deepEqual(a,copy);
 const shifted=M.glitchLocalDisplacement(a,640,360,1,.7,1,5,3);assert.notEqual(a,shifted);assert.deepEqual(a,copy);
 assert.equal(M.glitchLocalDisplacement(a,640,360,1,0,1,5,3),a);
 const ripple=M.glitchWaveRipple(shifted,640,360,1,.7,1,5,3);assert.notEqual(shifted,ripple);
 const q=M.glitchParticleCombined(ripple,.7,0,1),ellipse=M.glitchParticleEllipse(q,1);
 assert.notEqual(M.glitchParticleEllipse(q,1),ellipse);
 const pts=[{alpha:.1},{alpha:.9}],batch=M.glitchParticleBatches(pts,1);
 assert.deepEqual(batch.sums,[1,.1,.9]);assert.deepEqual(M.glitchParticleBatches([],0),{batches:[[],[],[]],sums:[0,0,0]});
 M.glitchParticleBatches([{alpha:.3}],.3);assert.deepEqual(batch.sums,[1,.1,.9]);assert.equal(batch.batches[0],pts);
 const w=480,h=480,c=new Canvas(w,h),g=c.getContext('2d'),p={scene:'glitch'},m={title:'',artist:'',track:''};
 const s=emptySignal();s.bands.fill(.72);s.bass=.8;s.high=.5;s.energy=.8;
 render(g,p,m,s,1.5,w,h);const first=c.toBufferSync('png');
 render(g,p,m,emptySignal(),12,w,h);render(g,p,m,s,1.5,w,h);assert(first.equals(c.toBufferSync('png')));
 console.log('Optimization: draw-local glitch particle pool isolation PASS');
}

// Direction 13: graphically expensive atlas preparation uses a bounded worker protocol.
{
 const {requestStageAtlasFrames}=await import('../web/engine.js');
 function fake(mode='ok'){
  const state={terminated:0,closed:0,posted:[],accepted:[]};
  const bitmap=()=>({width:384,height:384,close(){state.closed++;}});
  const worker={postMessage({variant,phase}){state.posted.push([variant,phase]);if(mode==='ok')this.onmessage({data:{variant,phase,bitmap:bitmap()}});else if(mode==='bad')this.onmessage({data:{variant,phase:phase+1,bitmap:bitmap()}});else if(mode==='error')this.onerror();else if(mode==='throw')throw Error('post failed');},terminate(){state.terminated++;}};
  return {state,worker,bitmap};
 }
 let x=fake();await requestStageAtlasFrames(x.worker,[[0,0],[0,1],[7,24]],null,(v,p,b)=>x.state.accepted.push([v,p,b.width]));
 assert.deepEqual(x.state.accepted,[[0,0,384],[0,1,384],[7,24,384]]);assert.equal(x.state.terminated,1);assert.equal(x.state.closed,0);
 for(const mode of ['bad','error','throw']){x=fake(mode);await assert.rejects(requestStageAtlasFrames(x.worker,[[1,2]],null,()=>assert.fail('accepted invalid reply')));assert.equal(x.state.terminated,1);assert.equal(x.state.closed,mode==='bad'?1:0);}
 x=fake('wait');const controller=new AbortController(),job=requestStageAtlasFrames(x.worker,[[0,0],[0,1]],controller.signal,()=>assert.fail('accepted cancelled reply'));controller.abort();await assert.rejects(job,/отменена/);assert.equal(x.state.terminated,1);assert.equal(x.state.posted.length,1);x.worker.onmessage({data:{variant:0,phase:0,bitmap:x.bitmap()}});assert.equal(x.state.closed,1);
 x=fake('wait');await assert.rejects(requestStageAtlasFrames(x.worker,[[0,0]],null,()=>assert.fail('accepted timeout'),2),/timed out/);assert.equal(x.state.terminated,1);
 x=fake();await assert.rejects(requestStageAtlasFrames(x.worker,[[0,0]],null,()=>{throw Error('accept failed');}),/accept failed/);assert.equal(x.state.closed,1);assert.equal(x.state.terminated,1);
 console.log('Optimization: stage atlas graphics worker protocol PASS');
}

// Packed downsample plans: range, symmetry and DC preservation.
{
 const {spectrumLevels}=await import('../web/engine.js');
 for(let lo=0;lo<64;lo+=3)for(let hi=lo;hi<64;hi+=3)for(const n of [1,3,8,16,31,63,65,127])for(const mirror of [false,true])for(const direction of ['forward','reverse']){
  const signal={bands:Float32Array.from({length:64},(_,i)=>(i*13%63)/63)};
  const x=spectrumLevels(signal,{band:[lo,hi],direction},n,mirror);
  assert.equal(x.length,n);assert(x.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
  if(mirror)for(let i=0;i<n;i++)assert.equal(x[i],x[n-1-i]);
  signal.bands.fill(.375);assert(spectrumLevels(signal,{band:[lo,hi],direction},n,mirror).every(v=>v===.375));
 }
 console.log('Optimization: packed frequency plan PASS');
}

// Exact endpoints of inline halo tick draw path.
{
 const {haloTickCore}=await import('../web/engine.js');
 for(let i=0;i<1000;i++){const p={x:Math.sin(i)*2000,y:Math.cos(i)*2000,ex:Math.sin(i*.7)*2000,ey:Math.cos(i*.3)*2000,alpha:(i%100)/100};const q=haloTickCore(p);assert.deepEqual([q.x,q.y,q.ex,q.ey],[p.x+(p.ex-p.x)*.68,p.y+(p.ey-p.y)*.68,p.ex,p.ey]);}
 console.log('Optimization: halo tick endpoints PASS');
}

// Glitch uses the scoped 128-bin soft spectrum for both field layers.
{
 const {spectrumLevels,withSpectrumLevels}=await import('../web/engine.js');
 for(let j=0;j<64;j++){const s={bands:Float32Array.from({length:64},(_,i)=>(i*13+j*7)%67/67)};const expected=spectrumLevels(s,{curve:'soft'},128);withSpectrumLevels(s,{curve:'soft'},128,false,outer=>{assert.deepEqual(outer,expected);withSpectrumLevels(s,{curve:'soft'},128,false,inner=>{assert.notEqual(inner,outer);assert.deepEqual(inner,expected);});assert.deepEqual(outer,expected);});}
 console.log('Optimization: Glitch spectrum scratch PASS');
}

// Glitch row scratch: same double-precision values and isolated, bounded reuse.
{
 const {withGlitchFieldScratch,fillGlitchFieldLevels,glitchMeasuredGroupLevels}=await import('../web/engine.js');
 let outer;withGlitchFieldScratch(s=>{outer=s;for(const n of [127,99]){const bands=Float32Array.from({length:128},(_,i)=>(i*13%129)/128),indices=Array.from({length:n},(_,i)=>Math.min(127,Math.round(i*127/(n-1))));fillGlitchFieldLevels(bands,indices,.7,s);const local=glitchMeasuredGroupLevels(bands,indices);assert.deepEqual(Array.from(s.localLevels.slice(0,n)),local);assert.deepEqual(Array.from(s.levels.slice(0,n)),local.map(v=>Math.min(1,Math.max(0,.72*v+.28*.7))));}s.pts.push(s.pool[0]);withGlitchFieldScratch(inner=>assert.notEqual(inner,s));assert.equal(s.pts.length,1);});
 assert.throws(()=>withGlitchFieldScratch(s=>{assert.equal(s,outer);s.pts.push(s.pool[0]);throw Error('scratch test');}),/scratch test/);
 withGlitchFieldScratch(s=>{assert.equal(s,outer);assert(s.batches.every(b=>b.length===0));assert(s.sums.every(v=>v===0));});
 console.log('Optimization: Glitch field scratch PASS');
}

// Stage spectrum scratch: compare to independently owned spectrum arrays.
{
 const {stageWaveLobes,stageIndependentLamp,stageLampPose,spectrumLevels}=await import('../web/engine.js');
 for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[1080,1350]])for(const level of [0,.03,.5,1]){
 const s={bass:level,mid:level,high:level,rms:level,beat:0,bands:Array.from({length:64},(_,i)=>level*i/63)};
 const pts=Array.from({length:33},(_,i)=>[i,Math.sin(i)]),bands=spectrumLevels(s,{curve:'soft'},64);
 const expected=pts.slice(0,-1).flatMap((a,i)=>{const v=bands[Math.min(63,Math.floor(i*64/(pts.length-1)))];return v<=.008?[]:[{a,b:pts[i+1],alpha:.32*v,width:Math.max(.6,Math.min(w,h)*(.0012+.0022*v))}];});
 assert.deepEqual(stageWaveLobes(s,w,h,pts),expected);
 const lamps=spectrumLevels(s,{curve:'soft'},2);
 for(const side of [-1,1]){const p=stageLampPose(w,h,1,s,side),v=lamps[side<0?0:1];assert.deepEqual(stageIndependentLamp(w,h,1,s,side),{...p,power:Math.max(0,Math.min(1,p.power+.22*v*(1-p.power))),spread:p.spread*(1+.12*v)});}
 }
}

// Scoped spectrum buffers: exact geometry on six additional scenes, with the production analyser path.
{
 const {clubDisplaySpectrum,haloCoverRays,haloCoverBandArcs,hudMeasuredDiagonals,avatarRingSegments,radioVolumetricFog,spectrumLevels,clamp}=await import('../web/engine.js');
 const TAU=Math.PI*2;
 function old_clubDisplaySpectrum(s,x,w,base,h){const levels=spectrumLevels(s,{curve:'soft'},96),step=w/levels.length;return Array.from(levels,(v,i)=>{const f=i/(levels.length-1),height=v>0?Math.pow(v,.66)*h*(1-.19*f):0;return {x:x+i*step,y:base-height,width:Math.max(.5,step*.63),height,v};});}
function old_haloCoverRays(s,ir){const levels=spectrumLevels(s,{curve:'soft'},64);return Array.from(levels,(v,i)=>({a:i*TAU/64,inner:ir*1.055,outer:ir*(1.055+.12*v),alpha:.46*v}));}
function old_haloCoverBandArcs(s,ir){return Array.from(spectrumLevels(s,{curve:'soft'},64),(v,i)=>({a:i*TAU/64,span:TAU/64*(.28+.55*v),radius:ir*(1.19+.04*v),alpha:.48*v}));}
function old_hudMeasuredDiagonals(mesh,s){const bands=spectrumLevels(s,{curve:'soft'},64),out=[];for(let j=2;j<8;j+=2)for(let i=0;i<62;i+=2){const v=Math.max(bands[i],bands[i+2]);if(v<=.016)continue;const k=j%4?i:i+2;out.push({a:mesh[j][k],b:mesh[j+1][j%4?i+2:i],alpha:.10+.28*v});}return out;}
function old_avatarRingSegments(s,r){return Array.from(spectrumLevels(s,{curve:'soft'},64),(v,i)=>({a:i*TAU/64,inner:r*1.047,outer:r*(1.047+.055*v),alpha:.32*v}));}
function old_radioVolumetricFog(w,hy,s,t){const bands=spectrumLevels(s,{curve:'soft'},12),u=Math.min(w,hy);return Array.from(bands,(v,i)=>{const side=i<6?-1:1,f=(i%6+.5)/6,phase=t*(.28+.16*f)+i*.72;return {side,x:w*(.5+side*(.12+.24*f))+.035*w*Math.sin(phase),y:hy*(.19+.57*f)+hy*.04*Math.cos(phase*.81),radius:u*(.12+.15*f),squash:.19+.12*f,alpha:.20*v*(.64+.36*Math.sin(phase)**2)};}).filter(p=>p.alpha>0);}
 const mesh=Array.from({length:10},(_,j)=>Array.from({length:64},(_,i)=>[i,j]));
 for(let k=0;k<16;k++)for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[1080,1350]]){
 const s={bands:Float32Array.from({length:64},(_,i)=>k===0?0:k===1?1:((i*13+k*7)%67)/67)},radius=w/4;
 const args=[[s,12,w,h*.7,h*.3],[s,radius],[s,radius],[mesh,s],[s,radius],[w,h*.6,s,k/9]];
 const before=[old_clubDisplaySpectrum,old_haloCoverRays,old_haloCoverBandArcs,old_hudMeasuredDiagonals,old_avatarRingSegments,old_radioVolumetricFog],after=[clubDisplaySpectrum,haloCoverRays,haloCoverBandArcs,hudMeasuredDiagonals,avatarRingSegments,radioVolumetricFog];
 for(let i=0;i<after.length;i++)assert.deepEqual(after[i](...args[i]),before[i](...args[i]));
 }
 console.log('Optimization: six scoped spectrum geometry paths PASS');
}

// Scoped spectrum scratch: nine additional geometry paths, exact independent output.
{
 const {sunsetFarCloudMotion,hudLocalRibLight,hudMeasuredCrest,cassetteArtMirrorSlices,cassetteDeskSpectrum,glitchWaveFacetPlan,hudTerrainRibSegments,hudSlopeCells,hudFullRibPlan,spectrumLevels,clamp}=await import('../web/engine.js');
function rnd(i){let v=Math.sin(i*127.1+311.7)*43758.5453;return v-Math.floor(v);}
function old_sunsetFarCloudMotion(t,s){const levels=spectrumLevels(s,{curve:'soft'},24);return Array.from(levels,(v,i)=>{const x=rnd(83+i*19)*1120-20,y=166+rnd(133+i*17)*146,rx=30+rnd(i+601)*95,ry=4+rnd(i+75)*10,phase=t*(.045+.006*(i%4))+i*.52;return {x:x+12*Math.sin(phase),y:y+1.8*Math.sin(phase*.8),rx,ry,i,stretch:1+.04*v*Math.sin(phase)};});}
function old_hudLocalRibLight(s){return Array.from(spectrumLevels(s,{curve:'soft'},64),v=>.36*v);}
function old_hudMeasuredCrest(mesh,s){const a=mesh[0],b=mesh[9],levels=spectrumLevels(s,{curve:'soft'},64);return Array.from(levels,(v,i)=>{const height=Math.max(0,a[i][1]-b[i][1]);return {x:a[i][0],base:a[i][1],top:a[i][1]-height*(.38+.62*Math.sqrt(v)),alpha:.48*v};});}
function old_cassetteArtMirrorSlices(width,height,s,t){const levels=spectrumLevels(s,{curve:'soft'},10);return Array.from(levels,(v,i)=>{const z=(i+.5)/10;return {y:height*i/10,height:height/10,offset:width*.0035*v*z*Math.sin(t*1.4+i*.72),alpha:1-.28*v*z};});}
function old_cassetteDeskSpectrum(q,w,h,s,t){return Array.from(spectrumLevels(s,{curve:'soft'},16),(v,i)=>{const f=(i+1)/17,x=w*(.16+.70*f),z=.18+.57*rnd(i+711);return {x,y:q.desk+(h-q.desk)*z,span:w*(.012+.038*z)*Math.sqrt(v),alpha:.25*v*(.65+.35*Math.sin(t*1.13+i*.41)**2),warm:i<6};}).filter(p=>p.alpha>0);}
function old_glitchWaveFacetPlan(pts,s,u){const b=spectrumLevels(s,{curve:'soft'},64),out=[];for(let i=0;i<pts.length-1;i++){const v=b[Math.min(63,Math.floor(i*64/(pts.length-1)))];if(v<=.015)continue;const gain=clamp((v-.015)/.06),a=pts[i],q=pts[i+1],d=u*.012*v*gain;if(Math.hypot(q[0]-a[0],q[1]-a[1])<=1e-9)continue;out.push({a,b:q,d,alpha:.20*v*gain});}return out;}
function old_hudTerrainRibSegments(mesh,s){const b=spectrumLevels(s,{curve:'soft'},64),out=[];for(let i=0;i<64;i+=2){const v=b[i];if(!v)continue;out.push({points:[2,3,4,5,6,7,8,9].map(j=>mesh[j][i]),alpha:.20*v});}return out;}
function old_hudSlopeCells(mesh,s){const b=spectrumLevels(s,{curve:'soft'},64),out=[];for(let j=2;j<mesh.length-1;j+=2)for(let i=0;i<63;i++){const v=Math.min(b[i],b[i+1]);if(v<=0)continue;const a=mesh[j][i],z=mesh[j][i+1],p=mesh[j+1][i],q=mesh[j+1][i+1],dy=Math.abs(z[1]-a[1]),dx=Math.abs(z[0]-a[0]);out.push({points:[a,z,q,p],alpha:.10*v*(.35+.65*dy/(dy+dx+1e-9))});}return out;}
function old_hudFullRibPlan(mesh,s){const b=spectrumLevels(s,{curve:'soft'},64),out=[];for(let i=0;i<64;i++){const v=b[i];if(v>0)out.push({points:mesh.slice(2).map(row=>row[i]),alpha:.20*v*(i%2?.65:1),index:i});}return out;}
function compareGeometry(old,now,names){let count=0;const mesh=Array.from({length:10},(_,j)=>Array.from({length:64},(_,i)=>[i*13,j*17+Math.sin(i*.3+j)])),pts=Array.from({length:129},(_,i)=>[i%9===0?0:i,Math.sin(i/4)]);for(let k=0;k<32;k++)for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[1080,1350]]){const s=k===0?{}:{bands:Float32Array.from({length:64},(_,i)=>k===1?0:k===2?1:k===3?(i%2?NaN:Infinity):((i*13+k*7)%67)/67)},t=k*.17,args=[[t,s],[s],[mesh,s],[w,h,s,t],[{desk:h*.7},w,h,s,t],[pts,s,Math.min(w,h)],[mesh,s],[mesh,s],[mesh,s]];for(let i=0;i<names.length;i++){const expected=old[i](...args[i]),actual=now[i](...args[i]);if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error(names[i]);count++;now[i](...args[i]);if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error(names[i]+" owned");count++}}return count}
 const count=compareGeometry([old_sunsetFarCloudMotion,old_hudLocalRibLight,old_hudMeasuredCrest,old_cassetteArtMirrorSlices,old_cassetteDeskSpectrum,old_glitchWaveFacetPlan,old_hudTerrainRibSegments,old_hudSlopeCells,old_hudFullRibPlan],[sunsetFarCloudMotion,hudLocalRibLight,hudMeasuredCrest,cassetteArtMirrorSlices,cassetteDeskSpectrum,glitchWaveFacetPlan,hudTerrainRibSegments,hudSlopeCells,hudFullRibPlan],["sunsetFarCloudMotion","hudLocalRibLight","hudMeasuredCrest","cassetteArtMirrorSlices","cassetteDeskSpectrum","glitchWaveFacetPlan","hudTerrainRibSegments","hudSlopeCells","hudFullRibPlan"]);
 console.log('Optimization: '+count+' exact geometry assertions PASS');
}

// Scoped spectrum scratch: exact outputs including nested same-size borrows.
{
 const {sunsetDetailedCloudMotion,radioSpectralMirror,cassetteWindowReflections,stageBeamFilaments,radioLocalConeArcs,cassetteMirrorOptics,clubMeasuredMembrane,radioConeSurface,radioMirrorStretchPlan,retroHeadlightPair,sunsetDriverLocalPulse,radioMirrorStrips,cassetteWindowLayout,localOpticalSweep,radioDiaphragm,clubMembrane,retroHeadlightLocal,sunsetDriverPulse,spectrumLevels,clamp}=await import('../web/engine.js');
 const TAU=Math.PI*2;
const sunsetDetailedCloudPlan=[[-15,38,100,37,31],[86,98,160,37,5],[479,36,128,42,12],[581,28,170,50,22],[692,90,143,37,42],[888,119,120,30,62],[1080,36,144,53,71],[1046,97,143,43,89],[338,117,132,26,90],[195,145,120,22,92],[700,190,85,18,99],[503,61,105,23,503]];
function old_cassetteArtMirrorSlices(width,height,s,t){const levels=spectrumLevels(s,{curve:'soft'},10);return Array.from(levels,(v,i)=>{const z=(i+.5)/10;return {y:height*i/10,height:height/10,offset:width*.0035*v*z*Math.sin(t*1.4+i*.72),alpha:1-.28*v*z};});}
function old_sunsetDetailedCloudMotion(t,s){const levels=spectrumLevels(s,{curve:'soft'},12);return sunsetDetailedCloudPlan.map(([x,y,rx,ry,seed],i)=>{const v=levels[i],phase=t*(.085+.015*(i%3))+seed*.21;return {x:x+(9+5*v)*Math.sin(phase),y:y+2.6*Math.sin(phase*.71),rx,ry,seed,stretch:1+.025*v*Math.sin(phase),alpha:1};});}
function old_radioSpectralMirror(width,height,s,t){const bands=spectrumLevels(s,{curve:'soft'},12);return radioMirrorStrips(width,height,s,t).map((p,i)=>{const z=(p.y+p.h*.5)/height,v=bands[i]||0;return {...p,shift:p.shift+width*.0035*v*z*Math.sin(t*2.1+i*.92),alpha:1-.24*v*z};});}
function old_cassetteWindowReflections(s,w,h){const q=cassetteWindowLayout(w,h),bands=spectrumLevels(s,{curve:'soft'},8);return Array.from(bands,(v,i)=>({x:q.x+q.width*(.08+.12*i),y:q.y+q.height*.12,width:q.width*.023,height:q.height*(.27+.36*v),alpha:.13*v}));}
function old_stageBeamFilaments(l,s,t,side=l.x<l.aimX?-1:1){const bands=spectrumLevels(s,{curve:'soft'},12),dx=l.aimX-l.x,dy=l.aimY-l.y,out=[];for(let i=0;i<6;i++){const v=bands[i+(side<0?0:6)];if(!v||!l.power)continue;const q=localOpticalSweep(v,t,i,.78),k=(i-2.5)*.065,at=f=>[l.x+dx*f-dy*k*f,l.y+dy*f+dx*k*f];out.push({a:at(.08+q.start),b:at(.08+q.end),alpha:q.alpha*l.power*.55});}return out;}
function old_radioLocalConeArcs(pulse,s,side){const b=spectrumLevels(s,{curve:'soft'},14),d=radioDiaphragm(pulse),out=[];for(let i=0;i<7;i++){const v=b[i+(side<0?0:7)];if(!v)continue;const start=(side<0?3.25:4.2)+i*.075;out.push({radius:d.ribs[i],a:start,b:start+.18+.30*v,alpha:.35*v});}return out;}
function old_cassetteMirrorOptics(width,height,s,t){const levels=spectrumLevels(s,{curve:'soft'},10);return old_cassetteArtMirrorSlices(width,height,s,t).map((p,i)=>({...p,stretch:1+.012*levels[i]*Math.sin(t*1.6+i*.8)}));}
function old_clubMeasuredMembrane(s,kind,t,band,box){const p=clubMembrane(s,kind,t,band),a=spectrumLevels(s,{curve:'soft'},8),v=a[(Math.max(0,box)*4+Math.max(0,band))%8],local=clamp(v),flex=local*(1+.22*(1-local))*(.72+.28*Math.sin(t*TAU*7.2+band*.38));return {...p,drive:clamp(p.drive+.28*local*(1-p.drive)),scale:Math.min(kind==='pink'?1.15:1.105,p.scale+.026*flex*(1-p.drive)),offset:Math.min(.024,p.offset+.006*flex),shade:Math.min(.23,p.shade+.04*flex)};}
function old_radioConeSurface(pulse,s,side){const d=radioDiaphragm(pulse),bands=spectrumLevels(s,{curve:'soft'},14);return d.ribs.slice(0,-1).flatMap((r,i)=>{const v=bands[i+(side<0?0:7)];if(!v)return [];return [{inner:r,outer:d.ribs[i+1],a:side<0?3.45:4.5,b:(side<0?3.45:4.5)+.35+.53*v,alpha:.18*v}];});}
function old_radioMirrorStretchPlan(width,height,s,t){const b=spectrumLevels(s,{curve:'soft'},12);return old_radioSpectralMirror(width,height,s,t).map((p,i)=>{const z=(p.y+p.h*.5)/height,v=b[Math.min(11,Math.floor(p.y*12/height))];return {...p,stretch:1+.020*v*z*Math.sin(t*1.5+i*.84)};});}
function old_retroHeadlightPair(s,flare){const b=spectrumLevels(s,{curve:'soft'},2);return [retroHeadlightLocal(s,0,flare,b),retroHeadlightLocal(s,1,flare,b)];}
function old_sunsetDriverLocalPulse(s,side){const base=sunsetDriverPulse(s,side),b=spectrumLevels(s,{curve:'soft'},8),start=side<0?0:4;let max=0,sum=0;for(let i=start;i<start+4;i++){max=Math.max(max,b[i]);sum+=b[i];}return clamp(base+.28*(.6*max+.4*sum/4)*(1-base));}
function equal(a,b){if(Object.is(a,b))return true;if(!a||!b||typeof a!=="object"||typeof b!=="object")return false;const ka=Object.keys(a),kb=Object.keys(b);return ka.length===kb.length&&ka.every((k,i)=>k===kb[i]&&equal(a[k],b[k]))}
function compare(old,now,names){
 let count=0;for(let k=0;k<32;k++)for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[1080,1350]]){
 const s={bass:k/31,mid:(k%7)/6,high:(k%9)/8,beat:(k%5)/4,...(k===0?{}:{bands:Float32Array.from({length:64},(_,i)=>k===1?0:k===2?1:k===3?(i%2?NaN:Infinity):((i*13+k*7)%67)/67)})},t=k*.17,p=k/31,side=k%2?-1:1;
 const args=[[t,s],[w,h,s,t],[s,w,h],[{x:w*.3,y:h*.2,aimX:w*.8,aimY:h*.9,power:p},s,t,side],[p,s,side],[w,h,s,t],[s,k%2?"pink":"blue",t,k%4,k%2],[p,s,side],[w,h,s,t],[s,p],[s,side]];
 for(let i=0;i<names.length;i++){const expected=old[i](...args[i]),actual=now[i](...args[i]);if(!equal(actual,expected))throw Error(names[i]);count++;now[i](...args[i]);if(!equal(actual,expected))throw Error(names[i]+" ownership");count++}
 }return count;
}
 console.log('Optimization: '+compare([old_sunsetDetailedCloudMotion,old_radioSpectralMirror,old_cassetteWindowReflections,old_stageBeamFilaments,old_radioLocalConeArcs,old_cassetteMirrorOptics,old_clubMeasuredMembrane,old_radioConeSurface,old_radioMirrorStretchPlan,old_retroHeadlightPair,old_sunsetDriverLocalPulse],[sunsetDetailedCloudMotion,radioSpectralMirror,cassetteWindowReflections,stageBeamFilaments,radioLocalConeArcs,cassetteMirrorOptics,clubMeasuredMembrane,radioConeSurface,radioMirrorStretchPlan,retroHeadlightPair,sunsetDriverLocalPulse],["sunsetDetailedCloudMotion","radioSpectralMirror","cassetteWindowReflections","stageBeamFilaments","radioLocalConeArcs","cassetteMirrorOptics","clubMeasuredMembrane","radioConeSurface","radioMirrorStretchPlan","retroHeadlightPair","sunsetDriverLocalPulse"])+' exact geometry assertions PASS');
}

// Borrowed spectrum geometry preserves the allocating implementation.
{
 const {spectrumLevels,sunsetRefractionDrive,sunsetDisplayBars,sunsetDeckSegments,sunsetDeckIndicators,sunsetSpectralWater,sunsetSeaMotion,sunsetWaterRefraction,sunsetReflectiveWaveEdges,retroHeadlightLocal}=await import('../web/engine.js');
function stageHash(x,y,seed){let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1442695041);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
 const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
function old_sunsetDisplayBars(s,x,y,w,h){
 const step=w/32;
 return Array.from(spectrumLevels(s,{curve:'soft'},32),(v,i)=>({x:x+step*i,y:y-h*v,height:h*v,width:step*.63,color:i<8?'#ffb051':i<16?'#ef6a79':i<24?'#d872fa':'#73c4ff'}));
}
function old_sunsetDeckSegments(s){return Array.from(spectrumLevels(s,{curve:'soft'},24),v=>15*v);}
function old_sunsetDeckIndicators(s){return Array.from(spectrumLevels(s,{curve:'soft'},5),v=>({v,alpha:.16+.68*v}));}
function old_sunsetSpectralWater(p,s,t,levels=spectrumLevels(s,{curve:'soft'},12)){return Array.from(levels,(v,i)=>{const z=(i+1)/13,phase=t*(.95+.22*z)+i*.83;return {x:p.cx+p.rx*.35*Math.sin(phase),y:p.top+p.depth*z,span:p.rx*(.08+.35*z)*Math.sqrt(v),bend:p.depth*.015*(1+v)*Math.sin(phase),alpha:.23*v*(.65+.35*Math.cos(phase))};}).filter(q=>q.alpha>0);}
function old_sunsetSeaMotion(t,s,levels=spectrumLevels(s,{curve:'soft'},24)){return Array.from(levels,(v,i)=>{const f=(i+1)/25,x=180+520*stageHash(i,1,751),y=351+34*f,span=(10+46*f)*(.65+.35*stageHash(i,2,752));return {x:x+Math.sin(t*(.34+.2*f)+i)*16*f,y:y+Math.sin(t*.9+i*.48)*1.5,span,alpha:(.07+.30*v)*(.68+.32*Math.sin(t*.83+i*.78)**2)};});}
function old_sunsetWaterRefraction(p,t,s,levels=spectrumLevels(s,{curve:'soft'},16)){return Array.from(levels,(v,i)=>{const f=(i+.5)/16,phase=t*(1.05+.35*f)+i*.71;const q=sunsetRefractionDrive(v,s,f);return {shift:p.rx*.035*q*f*Math.sin(phase),stretch:1+.025*q*f*Math.cos(phase)};});}
function old_sunsetReflectiveWaveEdges(p,s,t,levels=spectrumLevels(s,{curve:'soft'},16)){return Array.from(levels,(v,i)=>{const f=(i+.5)/16,phase=t*1.2+i*.83,y=p.top+p.depth*f,x=p.cx+p.rx*.22*Math.sin(phase),span=p.rx*(.035+.23*f)*Math.sqrt(v);return {x,y,span,alpha:.20*v*(.5+.5*f),bend:p.depth*.008*v*Math.cos(phase)};}).filter(q=>q.alpha>0);}
function old_retroHeadlightLocal(s,side,flare,b=spectrumLevels(s,{curve:'soft'},2)){const v=b[side===0?0:1];return clamp(flare*(.82+.18*v)+.12*v*(1-flare));}
function compare(before,after){let count=0;function same(a,b){if(Object.is(a,b))return true;if(!a||!b||typeof a!=='object'||typeof b!=='object')return false;const k=Object.keys(a),j=Object.keys(b);return k.length===j.length&&k.every((x,i)=>x===j[i]&&same(a[x],b[x]));}
for(let k=0;k<48;k++)for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[1080,1350]]){
const s={bass:k/47,...(k===0?{}:{bands:Float32Array.from({length:64},(_,i)=>k===1?0:k===2?1:k===3?(i%2?NaN:Infinity):((i*13+k*7)%67)/67)})},t=k*.17,p={cx:w*.5,rx:w*.3,top:h*.6,depth:h*.3};
const cases=[[s,0,0,w,h],[s],[s],[p,s,t],[t,s],[p,t,s],[p,s,t],[s,k%2,k/47]];
for(let i=0;i<cases.length;i++){const a=before[i](...cases[i]),b=after[i](...cases[i]);if(!same(a,b))throw Error('geometry '+i);count++;after[i](...cases[i]);if(!same(a,b))throw Error('ownership '+i);count++;}
for(const [i,args,n] of [[3,cases[3],12],[4,cases[4],24],[5,cases[5],16],[6,cases[6],16],[7,cases[7],2]]){const v=Float32Array.from({length:n},(_,j)=>j/n);if(!same(before[i](...args,v),after[i](...args,v)))throw Error('explicit levels '+i);count++;}
}return count;}
console.log('Additional spectrum geometry: '+compare([old_sunsetDisplayBars,old_sunsetDeckSegments,old_sunsetDeckIndicators,old_sunsetSpectralWater,old_sunsetSeaMotion,old_sunsetWaterRefraction,old_sunsetReflectiveWaveEdges,old_retroHeadlightLocal],[sunsetDisplayBars,sunsetDeckSegments,sunsetDeckIndicators,sunsetSpectralWater,sunsetSeaMotion,sunsetWaterRefraction,sunsetReflectiveWaveEdges,retroHeadlightLocal])+' assertions PASS');
}

// Scoped spectrum storage: preserve explicit inputs and nested borrows.
{
 const M=await import('../web/engine.js');
 for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[864,1080]])for(let j=0;j<65;j++){
  let s=M.emptySignal();s.bands=Float32Array.from({length:64},(_,i)=>j===64?NaN:(i*17+j*13)%71/70);if(j===63)s={};const t=j/9,b=M.spectrumLevels(s,{curve:'soft'},64),b24=M.spectrumLevels(s,{curve:'soft'},24);
  for(const k of ['hudMeasuredTerrain','hudAnimatedTerrain']){const args=[w,w*.74,s,h*.64,h*.19,h*.13,...(k==='hudAnimatedTerrain'?[t]:[])],expected=M[k](...args,b);assert.deepEqual(M[k](...args),expected);M.withSpectrumLevels(s,{curve:'soft'},64,false,()=>assert.deepEqual(M[k](...args),expected));}
  const expected=M.sunsetSeaCrests(t,s,b24),motion=M.sunsetSeaMotion(t,s,b24);assert.deepEqual(M.sunsetSeaCrests(t,s),expected);assert.deepEqual(M.sunsetSeaCrests(t,s,undefined,motion),expected);
  const g={x:100,y:100,bw:300,bh:200,dx:20,dy:20,tilt:10,taper:5},pose=M.cassetteCablePose(g,s,t,w,h),v=M.spectrumLevels(s,{curve:'soft'},4),cable={...pose,points:pose.points.map(([x,y],i)=>i<4?[x,y+h*.004*v[i]*Math.sin(t*2.1-i*.75)]:[x,y])};assert.deepEqual(M.cassetteCableLocalPose(g,s,t,w,h),cable);M.withSpectrumLevels(s,{curve:'soft'},4,false,()=>assert.deepEqual(M.cassetteCableLocalPose(g,s,t,w,h),cable));
 }
}

// Scoped spectrum in water and shoreline; preserve complete geometry and Canvas command trace.
{
 const M=await import('../web/engine.js');
 for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[864,1080]])for(let j=0;j<65;j++){
  const s=M.emptySignal();s.bands=Float32Array.from({length:64},(_,i)=>j===64?NaN:(i*17+j*13)%71/70);if(j===63)delete s.bands;s.energy=.2;s.bass=.7;s.high=.5;
  const expected=M.miamiShoreline(w,h,s);M.withSpectrumLevels(s,{},64,false,()=>assert.deepEqual(M.miamiShoreline(w,h,s),expected));
  const levels=M.spectrumLevels(s,{},64);for(let i=0;i<64;i++){const smooth=.14*levels[Math.max(0,i-2)]+.21*levels[Math.max(0,i-1)]+.30*levels[i]+.21*levels[Math.min(63,i+1)]+.14*levels[Math.min(63,i+2)];assert.equal(expected[i].v,M.clamp(smooth*(1+.40*(1-smooth))));}
  const trace=()=>{const calls=[];return new Proxy({calls},{get(o,k){return k==='calls'?calls:(...a)=>calls.push([k,...a]);},set(o,k,v){calls.push([k,v]);return true;}});};
  const a=trace(),b=trace();M.perspectiveWater(a,w,h,h*.56,j/9,'#fff',s);M.withSpectrumLevels(s,{},60,false,()=>M.perspectiveWater(b,w,h,h*.56,j/9,'#fff',s));assert.deepEqual(a.calls,b.calls);
 }
}

// The shared spectrum remains identical when drawing holds a scoped borrow.
{
 const M=await import('../web/engine.js');
 for(const count of [9,23,24])for(let j=0;j<65;j++){
  const s=j===0?{}:{bands:Float32Array.from({length:64},(_,i)=>j===1?NaN:(i*17+j*13)%71/70)};
  const opts=count===9?{}:{curve:'soft'},expected=M.spectrumLevels(s,opts,count);
  M.withSpectrumLevels(s,opts,count,false,v=>{assert.deepEqual(v,expected);M.withSpectrumLevels(s,opts,count,false,inner=>{assert.notEqual(inner,v);assert.deepEqual(inner,expected);});assert.deepEqual(v,expected);});
 }
}

// Sunset water/tree/cloud spectrum ownership, same numerical data under nested borrows.
{
 const M=await import('../web/engine.js');
 for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[864,1080]])for(let j=0;j<48;j++){
  const s=j===0?{}:{bands:Float32Array.from({length:64},(_,i)=>j===1?NaN:(i*17+j*13)%67/66)};
  const cloud=M.sunsetMovingCloudPlan(w,h,j/9,s);M.withSpectrumLevels(s,{},24,false,()=>assert.deepEqual(M.sunsetMovingCloudPlan(w,h,j/9,s),cloud));
  const p=M.sunsetPools(w,h)[0],a=M.spectrumLevels(s,{curve:'soft'},16),b=M.spectrumLevels(s,{curve:'soft'},12);
  M.withSpectrumLevels(s,{curve:'soft'},16,false,x=>M.withSpectrumLevels(s,{curve:'soft'},12,false,y=>{assert.deepEqual(x,a);assert.deepEqual(y,b);assert.deepEqual(M.sunsetWaterRefraction(p,j/9,s,x),M.sunsetWaterRefraction(p,j/9,s,a));assert.deepEqual(M.sunsetSpectralWater(p,s,j/9,y),M.sunsetSpectralWater(p,s,j/9,b));}));
 }
}

// Drawing paths borrow these fixed-size spectra without altering public owned arrays.
{
 const M=await import('../web/engine.js');
 for(let j=0;j<64;j++){
  const s=j===0?{}:{bands:Float32Array.from({length:64},(_,i)=>j===1?NaN:(i*17+j*13)%67/66)};
  for(const [count,opts,read] of [[24,{},M.cityWindowLevels],[32,{curve:'soft'},M.hudPanelLevels],[2,{},M.cassetteHeadphoneLevels],[16,{curve:'soft'},M.clubPortLevels]]){
   const expected=read(s);M.withSpectrumLevels(s,opts,count,false,v=>{assert.deepEqual(v,expected);M.withSpectrumLevels(s,opts,count,false,inner=>{assert.notEqual(v,inner);assert.deepEqual(inner,expected);});assert.deepEqual(v,expected);});
  }
 }
}

// HUD terrain, isolated crest and surface share one scoped spectrum. The native
// catalog test above renders the entire scene, including both formerly failing paths.
{
 const M=await import('../web/engine.js');
 for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[864,1080]])for(let j=0;j<66;j++){
  const s=M.emptySignal();if(j===0)delete s.bands;else if(j===1)s.bands.fill(NaN);else if(j===2)s.bands.fill(0);else{s.bands.fill(0);s.bands[(j-3)%64]=.8;}
  const args=[w,w*.896,s,h*.68,h*.2,h*.24,j*.13],owned=M.spectrumLevels(s,{curve:'soft'},64),expected=M.hudOrderedTerrain(M.hudAnimatedTerrain(...args)),u=Math.min(w,h);
  M.withSpectrumLevels(s,{curve:'soft'},64,false,measured=>{
   const actual=M.hudOrderedTerrain(M.hudAnimatedTerrain(...args,measured));assert.deepEqual(actual,expected);
   assert.deepEqual(M.hudCrestSurfacePlan(actual,measured,u),M.hudCrestSurfacePlan(expected,owned,u));
   M.withSpectrumLevels(s,{curve:'soft'},64,false,inner=>assert.notEqual(inner,measured));assert.deepEqual(measured,owned);
   assert.deepEqual(M.hudIsolatedCrestPlan(actual,measured,u),M.hudIsolatedCrestPlan(expected,owned,u));
  });
 }
}

 // Halo: both spectral halves remain independent for both optical passes.
{
 const M=await import('../web/engine.js');
 for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[864,1080]])for(let j=0;j<67;j++){
  const s=M.emptySignal();if(j===0)delete s.bands;else if(j===1)s.bands.fill(NaN);else if(j===2)s.bands.fill(0);else{s.bands.fill(0);s.bands[j-3]=.83;}
  const l=M.haloSpectrum(s,-1),r=M.haloSpectrum(s,1);
  M.withHaloSpectrum(s,-1,a=>M.withHaloSpectrum(s,1,b=>{
   for(const k of Object.keys(l)){assert.deepEqual(a[k],l[k]);assert.deepEqual(b[k],r[k]);assert.notEqual(a[k],b[k]);}
   assert.deepEqual(M.haloTickPlan(w,h,-1,a.lines,.4),M.haloTickPlan(w,h,-1,l.lines,.4));
   assert.deepEqual(M.haloTickPlan(w,h,1,b.lines,.4),M.haloTickPlan(w,h,1,r.lines,.4));
   M.withHaloSpectrum(s,-1,c=>{for(const k of Object.keys(l)){assert.notEqual(c[k],a[k]);assert.notEqual(c[k],b[k]);assert.deepEqual(c[k],l[k]);}});
   assert.deepEqual(a,l);assert.deepEqual(b,r);
  }));
  assert.throws(()=>M.withHaloSpectrum(s,-1,()=>{throw Error('sentinel')}),/sentinel/);
  M.withHaloSpectrum(s,-1,c=>assert.deepEqual(c,l));
 }
}

// Headphones keep owned public spectrum separate from the synchronous draw pool.
{
 const M=await import('../web/engine.js');
 for(let j=0;j<67;j++){
  const s=M.emptySignal();if(j===0)delete s.bands;else if(j===1)s.bands.fill(NaN);else if(j===2)s.bands.fill(0);else{s.bands.fill(0);s.bands[j-3]=.83;}
  const owned=M.cassetteHeadphoneLevels(s);
  M.withSpectrumLevels(s,{},2,false,v=>{assert.deepEqual(v,owned);M.withSpectrumLevels(s,{},2,false,w=>{assert.notEqual(v,w);assert.deepEqual(w,owned);});assert.deepEqual(v,owned);});
 }
}

// Direct vinyl geometry must preserve every original band and independent public array.
{
 const M=await import('../web/engine.js');
 for(let j=0;j<67;j++){
  const s=M.emptySignal();if(j===0)delete s.bands;else if(j===1)s.bands.fill(NaN);else if(j===2)s.bands.fill(0);else{s.bands.fill(0);s.bands[j-3]=.83;}
  const v=M.vinylBandLevels(s),w=M.sunsetVinylWave(s),c=M.crimsonVinylSpectrum(s);
  assert.deepEqual(w,v.map((p,i)=>({x:p.x,y:p.level*(.68+.32*Math.sin(Math.PI*i/127))*48})));
  assert.deepEqual(c,v.map((p,i)=>({x:p.x,height:3+102*p.level*(i<32?1:i<80?.92:.82),upper:1+40*p.level})));
  v[0].level=-100;assert.notEqual(M.vinylBandLevels(s)[0].level,-100);
 }
}

// Reuse one spectrum for each optical reflection.
{
 const M=await import('../web/engine.js');
 for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[864,1080]])for(let j=0;j<68;j++){
  const s=M.emptySignal();if(j===0)delete s.bands;else if(j===1)s.bands.fill(NaN);else{s.bands.fill(0);if(j>2)s.bands[(j-3)%64]=.8;}const t=j*.13;
  const b=M.spectrumLevels(s,{curve:'soft'},12),l=M.spectrumLevels(s,{curve:'soft'},10);
  assert.deepEqual(M.radioMirrorStretchPlan(w,h,s,t),M.radioSpectralMirror(w,h,s,t).map((p,i)=>{const z=(p.y+p.h*.5)/h,v=b[Math.min(11,Math.floor(p.y*12/h))];return {...p,stretch:1+.020*v*z*Math.sin(t*1.5+i*.84)};}));
  assert.deepEqual(M.cassetteMirrorOptics(w,h,s,t),M.cassetteArtMirrorSlices(w,h,s,t).map((p,i)=>({...p,stretch:1+.012*l[i]*Math.sin(t*1.6+i*.8)})));
 }
}

// Halo waveform and sparse HUD facets retain identical independent public geometry.
{
 const M=await import('../web/engine.js');
 for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[864,1080]])for(let j=0;j<68;j++){
  const s=M.emptySignal();if(j===0){delete s.bands;delete s.wave;}else if(j===1){s.bands.fill(NaN);s.wave.fill(NaN);}else{s.bands.fill(0);if(j>2)s.bands[(j-3)%64]=.8;for(let i=0;i<64;i++)s.wave[i]=Math.sin(i+j);}
  const mesh=Array.from({length:10},(_,row)=>Array.from({length:64},(_,i)=>[i*w/64,row*h/10])),a=M.hudLocalRibLight(s);
  assert.deepEqual(M.hudLocalFacets(mesh,s),Array.from({length:63},(_,i)=>({i,alpha:.68*Math.max(a[i],a[i+1]),top:mesh[8][i],bottom:mesh[5][i]})).filter(p=>p.alpha>0));
  assert.deepEqual(M.hudLowerFacets(mesh,s),Array.from({length:63},(_,i)=>({i,alpha:.46*Math.max(a[i],a[i+1]),top:mesh[5][i],bottom:mesh[2][i]})).filter(p=>p.alpha>0));
  const q=M.haloCoverWave(s,Math.min(w,h)*.3);assert.equal(q.length,64);assert.deepEqual(M.haloCoverWave(s,Math.min(w,h)*.3),q);assert.notEqual(M.haloCoverWave(s,Math.min(w,h)*.3)[0],q[0]);
 }
}

// Numeric spectrum cache key must separate band, count, direction and mirror; default band stays equivalent.
{
 const M=await import('../web/engine.js'),s=M.emptySignal();for(let i=0;i<64;i++)s.bands[i]=i/63;
 for(const count of [1,2,7,64,127,180,4096]){assert.deepEqual(M.spectrumLevels(s,{},count),M.spectrumLevels(s,{band:[0,63]},count));for(const mirror of [false,true])for(const direction of ['forward','reverse'])for(const band of [[0,0],[63,63],[0,63],[2,18]]){const options={band,direction,curve:'soft'},expected=M.spectrumLevels(s,options,count,mirror);for(let j=0;j<8;j++)M.spectrumLevels(s,{band:[j,j+30]},count,!mirror);assert.deepEqual(M.spectrumLevels(s,options,count,mirror),expected);if(band[0]===band[1])assert(expected.every(v=>Math.abs(v-Math.sqrt(s.bands[band[0]]))<1e-7));}}
}

// Legacy wave path comparison with previous algorithm.
{
 const {readFileSync}=await import('node:fs');
const source=readFileSync(new URL('../web/engine.js',import.meta.url),'utf8');
const from=source.indexOf('const legacyWaveScratch=[];'),to=source.indexOf('export function musicalParticleLevels',from);
assert(from>=0&&to>from);
const stub=`const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));function visualWaveSample(s,i){const v=Number(s?.wave?.[i]);return Number.isFinite(v)?clamp(v,-1,1):0;}function line(c,pts,color,width=1){if(!pts.length)return;c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke()}
`;
const old=`function wave(c,s,x,y,w,h,color,mirror=false){
 const pts=Array.from({length:64},(_,i)=>[x+i/63*w,y+visualWaveSample(s,i)*h]);
 c.save();try{c.shadowColor=color;c.shadowBlur=7;line(c,pts,color,2);if(mirror){c.beginPath();c.moveTo(pts[0][0],2*y-pts[0][1]);for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],2*y-pts[i][1]);c.strokeStyle=color;c.lineWidth=1;c.lineJoin='round';c.lineCap='round';c.stroke();}}finally{c.restore();}
}`;
const a=new Function(stub+old+'\nreturn wave')(),b=new Function(stub+source.slice(from,to)+'\nreturn wave')();
function capture(f,args,throwOn=0){const ops=[];let j=0;const c=new Proxy({}, {get(t,k){return (...v)=>{ops.push([k,...v]);if(k==='lineTo'&&++j===throwOn)throw Error('sentinel');}},set(t,k,v){ops.push([k,v]);return true;}});try{f(c,...args);}catch(e){ops.push(['error',e.message]);}return ops;}
for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[864,1080]])for(let k=0;k<67;k++)for(const mirror of [false,true]){const s=k===0?{}:{wave:Float64Array.from({length:k===1?1:64},(_,i)=>k===2?NaN:k===3?Infinity:Math.sin(i+k)*1.6)};const args=[s,w*.1,h*.2,w*.8,h*.3,'#fff',mirror];for(const ex of [0,12,70])assert.deepEqual(capture(a,args,ex),capture(b,args,ex));}
console.log('Legacy wave command equivalence PASS');

}

// Styled waveform packed scratch retains Canvas commands and public point arrays.
{
 const {readFileSync}=await import('node:fs');
 const source=readFileSync(new URL('../web/engine.js',import.meta.url),'utf8');
const from=source.indexOf('const styledWaveScratch=[];'),to=source.indexOf('// Convert an inclusive source band range',from);assert(from>=0&&to>from);
const stub="const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));function visualWaveSample(s,i){const v=Number(s?.wave?.[i]);return Number.isFinite(v)?clamp(v,-1,1):0;}function circle(c,...p){c.dot(...p);}\n",publicFn="function waveformPoints(s,w,h,options={}){\n const inputGain=options.gain??1,gain=Number.isFinite(inputGain)?inputGain:0,count=64,points=[];\n for(let i=0;i<count;i++){\n  const index=options.direction==='reverse'?count-1-i:i;\n  const v=visualWaveSample(s,index),value=options.rectified?Math.abs(v):v;\n  points.push([-w/2+i/(count-1)*w,clamp(value*gain,-1,1)*h/2]);\n }\n return points;\n}\n",old="function styledWave(c,s,a,w,h,col){\n const o=a.waveform,pts=waveformPoints(s,w,h,o),width=o.thickness??2;\n c.save();try{\n  c.shadowColor=col;c.shadowBlur=o.glow??7;\n  const paint=mirror=>{\n   const y=value=>mirror?-value:value;\n   if(o.style==='dots'){for(const [x,v] of pts)circle(c,x,y(v),width/2,col);return;}\n   c.beginPath();\n   if(o.style==='fill'){\n    c.moveTo(-w/2,0);for(const [x,v] of pts)c.lineTo(x,y(v));c.lineTo(w/2,0);\n    c.closePath();c.fillStyle=col;c.fill();\n   }else{\n    c.moveTo(pts[0][0],y(pts[0][1]));\n    for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],y(pts[i][1]));\n    c.strokeStyle=col;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke();\n   }\n  };\n  paint(false);if(a.mirror)paint(true);\n }finally{c.restore();}\n}\n";
const a=new Function(stub+publicFn+old+'\nreturn styledWave')(),b=new Function(stub+source.slice(from,to)+'\nreturn styledWave')();
function capture(fn,args,fail){const ops=[];let j=0;const c=new Proxy({}, {get(t,k){return (...v)=>{ops.push([k,...v]);if((k==='lineTo'||k==='dot')&&++j===fail)throw Error('sentinel');}},set(t,k,v){ops.push([k,v]);return true;}});try{fn(c,...args);}catch(e){ops.push(['error',e.message]);}return ops;}
let count=0;for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[864,1080]])for(let k=0;k<8;k++)for(const mirror of [false,true])for(const style of ['line','fill','dots'])for(const direction of ['forward','reverse'])for(const rectified of [false,true])for(const fail of [0,12,70]){
 const s=k===0?{}:{wave:Float64Array.from({length:k===1?1:64},(_,i)=>k===2?NaN:k===3?Infinity:Math.sin(i+k)*1.6)},args=[s,{mirror,waveform:{style,direction,rectified,gain:[1,0,-2,NaN,2,.3,1,4][k],thickness:3}},w,h,'#fff'];assert.deepEqual(capture(a,args,fail),capture(b,args,fail));count++;
}console.log('Styled wave: '+count+' command comparisons PASS');
}

 // Electric spectrum must retain exact double-precision geometry and independent public points.
 {
  const M=await import('../web/engine.js');
  for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[864,1080]])for(let k=0;k<68;k++){
   const s={bass:.5,sub:.2,onset:.1,beat:.9,energy:.3};
   if(k)s.bands=Array.from({length:k===1?1:64},(_,i)=>k===2?NaN:k===3?Infinity:Math.sin(i+k));
   const l=M.electricLayout(w,h),p=M.electricPulse(s),levels=Array.from({length:64},(_,i)=>Math.pow(Math.min(1,Math.max(0,Number(s.bands?.[i])||0)),1.15));
   const expected=Array.from({length:128},(_,i)=>{const a=i/128*(Math.PI*2)-Math.PI/2,top=Math.pow(Math.max(0,-Math.sin(a)),5),envelope=.32+.68*Math.pow(Math.abs(Math.sin(i*2.79+1)),5),spike=levels[i%64]*envelope,r=l.r*(1.025+(.17+.45*top)*spike*(.55+.45*p.ring));return [l.x+Math.cos(a)*r,l.y+Math.sin(a)*r];});
   const actual=M.electricSpectrum(w,h,s);assert.deepEqual(actual,expected);actual[0][0]=-999;assert.deepEqual(M.electricSpectrum(w,h,s),expected);
  }
 }

 // Local packed spectrum scratch for moon and midnight wave: compare previous formulas exactly.
 {
 const M=await import('../web/engine.js'),clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
 const moonDriftEnvelope=Array.from({length:64},(_,i)=>.075+.925*Math.exp(-i/16));
 const midnightWaveShape=Array.from({length:128},(_,i)=>({edge:Math.sin(Math.PI*i/127)**.85,local:Math.exp(-Math.pow((i/127-.29)/.22,2))}));
 function priorMoon(s){
 const b=Array.from({length:64},(_,i)=>clamp(Number(s.bands?.[i])||0));
 const peaks=b.map((v,i)=>{const n=((b[Math.max(0,i-2)]+b[Math.max(0,i-1)]+b[Math.min(63,i+1)]+b[Math.min(63,i+2)])/4);return (.045*v+.955*Math.max(0,v-n))*moonDriftEnvelope[i];});
 const points=[{x:0,y:0}];
 for(let i=0;i<64;i++){const x=(i+.5)/64,amp=peaks[i],prev=peaks[Math.max(0,i-1)],next=peaks[Math.min(63,i+1)];points.push({x:(i+.08)/64,y:.18*prev+.12*amp},{x,y:amp},{x:(i+.92)/64,y:.18*next+.12*amp});}
 points.push({x:1,y:0});return points;
}
 function priorMidnight(s,layer=0){
 const b=Array.from({length:64},(_,i)=>clamp(Number(s.bands?.[i])||0)),raw=s.wave||[],out=[],n=128;
 const beat=clamp(.46*(s.onset||0)+.44*(s.bass||0)+.20*(s.beat||0)),gate=.13+.87*beat;
 for(let i=0;i<n;i++){
  const k=Math.min(63,Math.floor(i/2)),v=b[k],near=(b[Math.max(0,k-1)]+b[Math.min(63,k+1)])*.5,{edge,local}=midnightWaveShape[i];
  const a=.018*v+.38*Math.max(0,v-near),r=clamp(Number(raw[k])||0,-1,1);
  const y=edge*(a*(i%2?1:-1)*.26+r*(.12+.15*beat))*(.40+.60*local)*gate;
  out.push({x:i/(n-1),y:layer===0?y:y*(.64+layer*.12)-edge*local*beat*layer*.084});
 }return out;
}
 for(let j=0;j<132;j++){const s={onset:.3,bass:.6,beat:.8};if(j){s.bands=Array.from({length:j===1?1:64},(_,i)=>j===2?NaN:j===3?Infinity:j===4?-Infinity:j<69?(i===j-5?.9:0):Math.sin(i+j));s.wave=Array.from({length:64},(_,i)=>Math.cos(i+j));}assert.deepEqual(M.moonDriftSpectrum(s),priorMoon(s));for(let k=0;k<3;k++){const actual=M.midnightLyricsWave(s,k),expected=priorMidnight(s,k);assert.deepEqual(actual,expected);actual[0].y=999;assert.deepEqual(M.midnightLyricsWave(s,k),expected);}}
 const s={bands:new Proxy(new Array(64).fill(.5),{get(o,k){if(k==='3')M.moonDriftSpectrum({bands:new Array(64).fill(.9)});return o[k]}})};
 assert.deepEqual(M.moonDriftSpectrum(s),priorMoon({bands:new Array(64).fill(.5)}));assert.throws(()=>M.moonDriftSpectrum({get bands(){throw Error('sentinel')}}),/sentinel/);assert.deepEqual(M.moonDriftSpectrum({}),priorMoon({}));
 }

 // Neon Hex spectrum: use prior formulas, not the new scratch implementation.
 {
 const M=await import('../web/engine.js'),clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
 const neonHexRibPlan=Array.from({length:11},(_,j)=>{const u=j/10,x=155*Math.pow(3.8,u);return {x,z:clamp((x-130)/430),spread:18+.35*x};});
const neonHexRowPlan=Array.from({length:32},(_,i)=>{const a=Math.abs(2*i-31)/31;return {group:Math.min(i,31-i),lobe:.46+.54*Math.exp(-Math.pow((a-.48)/.34,2)),offset:(2*i-31)/31};});
 function priorNeonHex(s,t){
 const bands=Array.from({length:64},(_,i)=>clamp(Number(s.bands?.[i])||0));
 const pulse=clamp(.58*(s.onset||0)+.42*(s.beat||0)),bass=clamp(.65*(s.bass||0)+.35*(s.sub||0));
 const groups=Array.from({length:16},(_,i)=>{const b=bands.slice(i*4,i*4+4);return .70*Math.max(...b)+.30*b.reduce((a,v)=>a+v,0)/4;});
 const powers=groups.map(v=>Math.pow(v,.76)),ribs=[];
 for(let j=0;j<11;j++){
  const {x,z,spread}=neonHexRibPlan[j],rows=[];
  const wave=s.neonHexHistory?.length===11?clamp(s.neonHexHistory[j]||0):clamp(pulse*(.58+.42*bass));
  for(let i=0;i<32;i++){
   const {group,lobe,offset}=neonHexRowPlan[i];
   rows.push({v:clamp(.70*powers[group]*(.65+.35*lobe)+(.08*bass+.36*wave)*lobe),dy:offset*spread});
  }ribs.push({z,x,spread,rows,wave});
 }return {pulse,bass,ribs,energy:clamp(.53*(s.energy||0)+.22*bass+.25*pulse)};
}
 for(let j=0;j<132;j++)for(const history of [undefined,Array(11).fill(0),Array.from({length:11},(_,i)=>Math.sin(i+j)),Array(11).fill(NaN)]){const sig={bass:.5,sub:.2,onset:.3,beat:.7,energy:.6,neonHexHistory:history};if(j)sig.bands=Array.from({length:j===1?1:64},(_,i)=>j===2?NaN:j===3?Infinity:j===4?-Infinity:j<69?(i===j-5?.9:0):Math.sin(i+j));const expected=priorNeonHex(sig,0),actual=M.neonHexSpectrum(sig,0);assert.deepEqual(actual,expected);actual.ribs[0].rows[0].v=999;assert.deepEqual(M.neonHexSpectrum(sig,0),expected);}
 const nested={bands:new Proxy(Array(64).fill(.4),{get(o,k){if(k==='3')M.neonHexSpectrum({bands:Array(64).fill(.8)},0);return o[k]}})};assert.deepEqual(M.neonHexSpectrum(nested,0),priorNeonHex({bands:Array(64).fill(.4)},0));assert.throws(()=>M.neonHexSpectrum({get bands(){throw Error('sentinel')}},0),/sentinel/);assert.deepEqual(M.neonHexSpectrum({},0),priorNeonHex({},0));
 }

// Turbine spectrum scratch: exact heights, nested borrowing and exceptions.
{
 const {turbineSpectrum,withTurbineHeights}=await import("../web/engine.js");
 let checks=0;const ok=(x)=>{assert(x,'turbine height');checks++};for(let j=0;j<140;j++){const s=j===0?{}:{bands:Array.from({length:j===1?1:64},(_,i)=>j===2?NaN:j===3?Infinity:j===4?-Infinity:Math.sin(i+j))};const expected=turbineSpectrum(s).map(b=>b.height);withTurbineHeights(s,a=>{ok(a.every((v,i)=>Object.is(v,expected[i])));withTurbineHeights({bands:Array(64).fill(.9)},b=>{ok(a!==b);ok(b.every((v,i)=>Object.is(v,turbineSpectrum({bands:Array(64).fill(.9)})[i].height)));});ok(a.every((v,i)=>Object.is(v,expected[i])));});}let caught=false;try{withTurbineHeights({},()=>{throw Error('sentinel')})}catch(e){caught=e.message==='sentinel'}ok(caught);withTurbineHeights({},a=>ok(a.every((v,i)=>Object.is(v,turbineSpectrum({})[i].height))));console.log('Turbine: '+checks+' assertions PASS');
}

// Film doll spectrum scratch: exact values and nested calls.
{
 const {filmDollSpectrum,withFilmDollLevels}=await import('../web/engine.js');
let n=0;const ok=v=>{assert(v,'film spectrum');n++};for(let j=0;j<140;j++){const s=j===0?{}:{bands:Array.from({length:j===1?1:64},(_,i)=>j===2?NaN:j===3?Infinity:j===4?-Infinity:Math.sin(i+j))};const expected=filmDollSpectrum(s);withFilmDollLevels(s,a=>{ok(a.every((v,i)=>Object.is(v,expected[i])));withFilmDollLevels({bands:Array(64).fill(.8)},b=>{ok(a!==b);ok(b.every((v,i)=>Object.is(v,filmDollSpectrum({bands:Array(64).fill(.8)})[i])));});ok(a.every((v,i)=>Object.is(v,expected[i])));});}let caught=false;try{withFilmDollLevels({},()=>{throw Error('sentinel')})}catch(e){caught=e.message==='sentinel'}ok(caught);withFilmDollLevels({},a=>ok(a.every((v,i)=>Object.is(v,filmDollSpectrum({})[i]))));console.log('Film doll: '+n+' assertions PASS');
}

{const {neonDanceSpectrum,withNeonDanceLevels}=await import('../web/engine.js');
let n=0;const ok=v=>{assert(v,'neon dance spectrum');n++};for(let j=0;j<140;j++){const s=j===0?{}:{bands:Array.from({length:j===1?1:64},(_,i)=>j===2?NaN:j===3?Infinity:j===4?-Infinity:Math.sin(i+j))};const expected=neonDanceSpectrum(s);withNeonDanceLevels(s,a=>{ok(expected.every((v,i)=>Object.is(v.value,a[i<64?63-i:i-64])));withNeonDanceLevels({bands:Array(64).fill(.8)},b=>{ok(a!==b);ok(neonDanceSpectrum({bands:Array(64).fill(.8)}).every((v,i)=>Object.is(v.value,b[i<64?63-i:i-64])));});ok(expected.every((v,i)=>Object.is(v.value,a[i<64?63-i:i-64])));});}let caught=false;try{withNeonDanceLevels({},()=>{throw Error('sentinel')})}catch(e){caught=e.message==='sentinel'}ok(caught);withNeonDanceLevels({},a=>ok(a.every(v=>v===0)));console.log('Neon dance levels: '+n+' assertions PASS');
}

{const {darkWatersSpectrum,visitDarkWatersBars,snowForestSpectrum,visitSnowForestBars}=await import('../web/engine.js');
let n=0;const ok=v=>{assert(v,'spectrum visitor');n++};for(const [w,h] of [[1920,1080],[1080,1920],[1080,1080],[1080,1350],[1,1],[853,480]])for(let j=0;j<80;j++){const s=j===0?{}:{bands:Array.from({length:j===1?2:64},(_,i)=>j===2?NaN:j===3?Infinity:j===4?-Infinity:j===5?0:j===6?1:j===7?(i===32?.9:0):Math.sin(i+j))};for(const [original,visit] of [[darkWatersSpectrum,visitDarkWatersBars],[snowForestSpectrum,visitSnowForestBars]]){const expected=original(w,h,s),result=[];visit(w,h,s,(x,y,height,width,i)=>{ok(i===result.length);result.push({x,y,height,width});});ok(result.length===64);for(let i=0;i<64;i++)for(const key of ['x','y','height','width'])ok(Object.is(result[i][key],expected[i][key]));}}let nested=0;visitDarkWatersBars(1920,1080,{},(x,y,h,w,i)=>{if(i===0)visitDarkWatersBars(1,1,{},()=>nested++);});ok(nested===64);let caught=false;try{visitSnowForestBars(1,1,{},()=>{throw Error('sentinel')});}catch(e){caught=e.message==='sentinel'}ok(caught);console.log('Spectrum visitors: '+n+' assertions PASS');
}

{const {crimsonVinylSpectrum,withCrimsonVinylLevels}=await import('../web/engine.js');for(let j=0;j<300;j++){const s=j===0?{}:{bands:Array.from({length:j===1?3:64},(_,i)=>j===2?NaN:j===3?Infinity:j===4?-Infinity:Math.sin(i+j)),wave:Array.from({length:64},(_,i)=>Math.cos(i-j)),sub:j/300,bass:.3,mid:.6,high:.9};const expected=crimsonVinylSpectrum(s);withCrimsonVinylLevels(s,v=>{for(let i=0;i<128;i++){assert(Object.is(v[i*2],expected[i].height));assert(Object.is(v[i*2+1],expected[i].upper));}withCrimsonVinylLevels({},w=>assert(w!==v));});}assert.throws(()=>withCrimsonVinylLevels({},()=>{throw Error('sentinel')}),/sentinel/);}

{const {retroMeasuredSpectrum,visitRetroMeasuredBars,retroSpectrumCoreSegments,visitRetroCoreSegments,sunsetVinylWave,visitSunsetVinylWave}=await import('../web/engine.js');
let n=0;const ok=v=>{assert(v);n++};for(let j=0;j<300;j++){const s=j===0?{}:{bands:Array.from({length:j===1?2:64},(_,i)=>j===2?NaN:j===3?Infinity:j===4?-Infinity:Math.sin(i+j)),wave:Array.from({length:64},(_,i)=>Math.cos(i-j)),sub:j/300,bass:.3,mid:.6,high:.9};const d={bars:Array.from({length:64},(_,i)=>({x:i*2.1,h:10+i*.9,tail:i*.3,a:i/64}))},expected=retroMeasuredSpectrum(d,s);let k=0;visitRetroMeasuredBars(d,s,(x,h,tail,alpha,a,i)=>{ok(i===k++);const b=expected[i];for(const [actual,expectedValue] of [[x,b.x],[h,b.h],[tail,b.tail],[alpha,b.alpha],[a,b.a]])ok(Object.is(actual,expectedValue));const cores=retroSpectrumCoreSegments(b),out=[];visitRetroCoreSegments(h,tail,alpha,(y,end,alpha)=>out.push({y,end,alpha}));ok(JSON.stringify(out)===JSON.stringify(cores));});ok(k===64);const wave=sunsetVinylWave(s);k=0;visitSunsetVinylWave(s,(x,y,i)=>{ok(i===k++);ok(Object.is(x,wave[i].x));ok(Object.is(y,wave[i].y));});ok(k===128);}
let nested=0;visitSunsetVinylWave({},(x,y,i)=>{if(i===0)visitSunsetVinylWave({},()=>nested++);});ok(nested===128);let caught=false;try{visitRetroCoreSegments(10,20,1,()=>{throw Error('sentinel')});}catch(e){caught=e.message==='sentinel'}ok(caught);console.log('Two spectrum visitors: '+n+' assertions PASS');
}

{const {thunderWave}=await import('../web/engine.js');let n=0;const ok=v=>{assert(v);n++};for(let j=0;j<400;j++){const s=j===0?{}:{wave:Array.from({length:j===1?2:64},(_,i)=>j===2?NaN:j===3?Infinity:j===4?-Infinity:Math.sin(i+j)),bands:Array.from({length:64},(_,i)=>Math.cos(i-j))},l={wave:{x:j-10,y:5,w:100+j,h:25}},b=l.wave,clamp=v=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0));const expected=Array.from({length:64},(_,i)=>{const v=Number(s.wave?.[i])||0,band=clamp(Number(s.bands?.[i])||0),a=Math.max(Math.abs(v),Math.pow(band,.82)*.62),sign=v===0?(i%2?1:-1):Math.sign(v),envelope=Math.sin(Math.PI*(i+.2)/63.4)**.55;return [b.x+b.w*i/63,b.y+sign*clamp(a)*b.h*envelope];});const actual=thunderWave(s,l);for(let i=0;i<64;i++)for(let k=0;k<2;k++)ok(Object.is(actual[i][k],expected[i][k]));}console.log('Thunder envelope: '+n+' assertions PASS');}

{const {withHaloWaveGeometry,haloWaveEdges}=await import('../web/engine.js');let n=0;const ok=v=>{assert(v);n++};for(let j=0;j<300;j++){const s=j===0?{}:{wave:Array.from({length:j===1?2:64},(_,i)=>j===2?NaN:j===3?Infinity:j===4?-Infinity:Math.sin(i+j)*1.3)},ir=j*.41;const edges=haloWaveEdges(s,ir);withHaloWaveGeometry(s,ir,(p,active)=>{ok(active===edges.some(q=>q.alpha>0));for(let i=0;i<64;i++){const a=i*3,b=((i+1)%64)*3,q=edges[i];for(const [actual,expected] of [[p[a],Math.cos(q.a.a)*q.a.r],[p[a+1],Math.sin(q.a.a)*q.a.r],[p[b],Math.cos(q.b.a)*q.b.r],[p[b+1],Math.sin(q.b.a)*q.b.r],[Math.max(p[a+2],p[b+2]),q.alpha]])ok(Object.is(actual,expected));}const before=p.slice();withHaloWaveGeometry({wave:[1]},99,q=>ok(q!==p));ok(p.every((v,i)=>Object.is(v,before[i])));});}let caught=false;try{withHaloWaveGeometry({},1,()=>{throw Error('sentinel')});}catch(e){caught=e.message==='sentinel'}ok(caught);console.log('Halo packed wave: '+n+' assertions PASS');}

{const {radioDisplayScale,visitRadioDisplayScale}=await import('../web/engine.js');let n=0;const ok=v=>{assert(v);n++};for(let j=0;j<500;j++){const bars=Array.from({length:j%140},(_,i)=>({x:i*1.37,width:.2+i*.1,base:100+i*.05})),max=j*.7,expected=bars.filter((_,i)=>i%8===0).flatMap(b=>[.25,.5,.75,1].map(f=>({x:b.x,y:b.base-max*f,width:b.width*.55}))),actual=[];visitRadioDisplayScale(bars,max,(x,y,width)=>actual.push({x,y,width}));ok(actual.length===expected.length);for(let i=0;i<actual.length;i++)for(const k of ['x','y','width'])ok(Object.is(actual[i][k],expected[i][k]));ok(JSON.stringify(radioDisplayScale(bars,max))===JSON.stringify(expected));}console.log('Radio display visitor: '+n+' assertions PASS');}

{const {hudCrestSurfacePlan,visitHudCrestSurface,hudIsolatedCrestPlan,visitHudIsolatedCrest,cassetteWindowColorCells,cassetteCoreTaper,withCassetteCoreGeometry}=await import('../web/engine.js');let n=0;const eq=(a,b)=>{assert(JSON.stringify(a)===JSON.stringify(b));n++};for(let j=0;j<500;j++){const count=j%137,bands=Array.from({length:count},(_,i)=>j%3===0?(i%9===0?.5:0):Math.sin(i+j)*1.5),a=Array.from({length:count},(_,i)=>[i*1.17,Math.sin(i+j)*10]),b=a.map(([x,y],i)=>[x,y+Math.cos(i-j)*20]),mesh=[b,a],u=j*.7,crest=[],isolated=[];visitHudCrestSurface(mesh,bands,u,(ax,ay,bx,by,cx,cy,alpha)=>crest.push({a:[ax,ay],b:[bx,by],c:[cx,cy],alpha}));visitHudIsolatedCrest(mesh,bands,u,(x,y,end,alpha)=>isolated.push({x,y,end,alpha}));eq(crest,hudCrestSurfacePlan(mesh,bands,u));eq(isolated,hudIsolatedCrestPlan(mesh,bands,u));const bars=Array.from({length:count},(_,i)=>({x:i*1.3,y:100-i*.2,width:.5+i*.03,height:j%4===0?0:Math.sin(i+j)*12}));const expected=cassetteWindowColorCells(bars).map(cassetteCoreTaper);withCassetteCoreGeometry(bars,(v,count)=>{eq(count,expected.length);for(let i=0;i<count;i++)eq(Array.from(v.subarray(i*6,i*6+6)),['x','y','w','h','bottom','alpha'].map(k=>expected[i][k]));withCassetteCoreGeometry(bars,w=>assert(v!==w));});}console.log('HUD and cassette geometry: '+n+' assertions PASS');}

{const {hudTerrainRibInk,hudFullRibPlan,cassetteGlassSpectrumInk,cassetteGlassSpectrum}=await import('../web/engine.js');function ctx(){const out=[];const c={out};for(const k of ['save','restore','beginPath','moveTo','lineTo','stroke','rect','fill'])c[k]=(...v)=>out.push([k,...v]);for(const k of ['strokeStyle','fillStyle','lineWidth','globalAlpha','globalCompositeOperation'])Object.defineProperty(c,k,{set:v=>out.push([k,v])});return c;}
let n=0;for(let j=0;j<250;j++){const s={bands:Array.from({length:64},(_,i)=>j%7===0?0:Math.max(0,Math.sin(i+j))),energy:.3,bass:.4,mid:.5,high:.6},mesh=Array.from({length:10},(_,k)=>Array.from({length:64},(_,i)=>[i*1.27+k*.3,Math.sin(i+j+k)*30])),bars=Array.from({length:j%140},(_,i)=>({x:i*1.4,base:100+i*.1,width:1+i*.02,height:Math.sin(i+j)*20})),u=j+.1;
const a=ctx(),b=ctx();hudTerrainRibInk(a,mesh,s,u);b.save();b.strokeStyle='#e4f5ff';b.lineWidth=Math.max(.45,u*.001);const ribs=hudFullRibPlan(mesh,s);for(let bin=0;bin<4;bin++){let count=0,sum=0;b.beginPath();for(const q of ribs){if(Math.min(3,Math.floor(q.alpha/.20*4))!==bin)continue;b.moveTo(...q.points[0]);for(const p of q.points.slice(1))b.lineTo(...p);sum+=q.alpha;count++;}if(count){b.globalAlpha=sum/count;b.stroke();}}b.restore();assert.deepEqual(a.out,b.out);n++;
const x=ctx(),y=ctx();cassetteGlassSpectrumInk(x,s,320,180,bars);y.save();y.globalCompositeOperation='screen';y.fillStyle='#fff0d0';const cells=cassetteGlassSpectrum(bars);for(let bin=0;bin<3;bin++){let sum=0,count=0;y.beginPath();for(const q of cells){if(Math.min(2,Math.floor(q.alpha/.38*3))!==bin)continue;y.rect(q.x,q.y,q.width,q.height);sum+=q.alpha;count++;}if(count){y.globalAlpha=sum/count;y.fill();}}y.restore();assert.deepEqual(x.out,y.out);n++;}console.log('HUD ribs and cassette glass: '+n+' comparisons PASS');}

{const {hudMeasuredCrestInk,hudMeasuredDiagonalInk,miamiCoreInk,hudMeasuredDiagonals,miamiCoreBatches,miamiCoreFacet,spectrumLevels}=await import('../web/engine.js');
function makeContext(){const out=[],c={out};for(const k of ['save','restore','beginPath','moveTo','lineTo','stroke','rect','fill'])c[k]=(...v)=>out.push([k,...v]);for(const k of ['strokeStyle','fillStyle','lineWidth','globalAlpha','globalCompositeOperation'])Object.defineProperty(c,k,{set:v=>out.push([k,v])});return c;}
function referenceCrest(mesh,s){const a=mesh[0],b=mesh[9],levels=spectrumLevels(s,{curve:'soft'},64,false);return Array.from(levels,(v,i)=>{const height=Math.max(0,a[i][1]-b[i][1]);return {x:a[i][0],base:a[i][1],top:a[i][1]-height*(.38+.62*Math.sqrt(v)),alpha:.48*v};});}
function before_hudMeasuredCrestInk(c,mesh,s,u){const p=referenceCrest(mesh,s);c.save();c.globalCompositeOperation='screen';c.strokeStyle='#e3f7ff';c.lineWidth=Math.max(.6,u*.0017);for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const q of p){if(q.alpha<=0||q.base<=q.top||Math.min(2,Math.floor(q.alpha/.48*3))!==bin)continue;c.moveTo(q.x,q.base);c.lineTo(q.x,q.top);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
function before_hudMeasuredDiagonalInk(c,mesh,s,h){const p=hudMeasuredDiagonals(mesh,s);c.save();c.strokeStyle='#c4d8f1';c.lineWidth=Math.max(.45,h*.0008);for(let bin=0;bin<3;bin++){let n=0,sum=0;c.beginPath();for(const q of p){if(Math.min(2,Math.floor(q.alpha/.38*3))!==bin)continue;c.moveTo(...q.a);c.lineTo(...q.b);n++;sum+=q.alpha;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
function before_miamiCoreInk(c,bars,u){c.save();c.fillStyle='#ffffff';for(const q of miamiCoreBatches(bars,u)){c.globalAlpha=q.alpha;c.beginPath();for(const p of q.items)c.rect(p.x,p.y,p.width,p.height);c.fill();c.globalAlpha=q.alpha*.64;c.beginPath();for(const p of q.items){const z=miamiCoreFacet(p);c.rect(z.x,z.y,z.width,z.height);}c.fill();}c.restore();}
let n=0;for(let j=0;j<200;j++){const s={bands:Array.from({length:64},(_,i)=>j%9===0?0:Math.max(0,Math.sin(j+i)))},mesh=Array.from({length:10},(_,k)=>Array.from({length:64},(_,i)=>[i*1.2+k*.3,100-k*3+Math.sin(i+j+k)*8])),bars=Array.from({length:j%181},(_,i)=>({x:i*1.2,y:100-Math.sin(i+j)*50,base:100,width:.4+i*.03,v:j%9===0?0:Math.sin(i+j)*1.4}));for(const [before,after,args] of [[before_hudMeasuredCrestInk,hudMeasuredCrestInk,[mesh,s,j+.5]],[before_hudMeasuredDiagonalInk,hudMeasuredDiagonalInk,[mesh,s,j+.5]],[before_miamiCoreInk,miamiCoreInk,[bars,j+.5]]]){const a=makeContext(),b=makeContext();before(a,...args);after(b,...args);if(a.out.length!==b.out.length)throw Error('length '+j);n++;for(let i=0;i<a.out.length;i++){if(a.out[i].length!==b.out[i].length||!a.out[i].every((v,k)=>Object.is(v,b.out[i][k])))throw Error('command '+j+' '+i);n++;}}}console.log('HUD measured geometry and Miami core: '+n+' assertions PASS');
}

{const {hudSlopeCellInk,radioLocalConeInk,radioConeSurfaceInk,hudSlopeCells,radioLocalConeArcs,radioConeSurface,radioConeRidge}=await import('../web/engine.js');
function before_hudSlopeCellInk(c,mesh,s){const a=hudSlopeCells(mesh,s);c.save();c.fillStyle='#d0ecff';for(let bin=0;bin<3;bin++){let n=0,sum=0;c.beginPath();for(const q of a){if(Math.min(2,Math.floor(q.alpha/.10*3))!==bin)continue;c.moveTo(...q.points[0]);for(const p of q.points.slice(1))c.lineTo(...p);c.closePath();n++;sum+=q.alpha;}if(n){c.globalAlpha=sum/n;c.fill();}}c.restore();}
function before_radioLocalConeInk(c,x,y,r,pulse,s,side){c.save();c.strokeStyle=side<0?'#ffd6e3':'#cbe5ff';c.lineWidth=Math.max(.45,r*.007);for(const q of radioLocalConeArcs(pulse,s,side)){c.globalAlpha=q.alpha;c.beginPath();c.arc(x,y,r*q.radius,q.a,q.b);c.stroke();}c.restore();}
function before_radioConeSurfaceInk(c,x,y,r,pulse,s,side){c.save();c.globalCompositeOperation='screen';c.fillStyle=side<0?'#e6a5b8':'#a3caff';for(const q of radioConeSurface(pulse,s,side)){c.globalAlpha=q.alpha;c.beginPath();c.arc(x,y,r*q.outer,q.a,q.b);c.arc(x,y,r*q.inner,q.b,q.a,true);c.closePath();c.fill();const z=radioConeRidge(q);c.globalAlpha=z.alpha;c.strokeStyle=side<0?'#ffe0e9':'#dcf0ff';c.lineWidth=Math.max(.35,r*.004);c.beginPath();c.arc(x,y,r*z.radius,z.a,z.b);c.stroke();}c.restore();}

function makeCtx(){const out=[],c={out};for(const k of ['save','restore','beginPath','moveTo','lineTo','stroke','arc','closePath','fill'])c[k]=(...v)=>out.push([k,...v]);for(const k of ['strokeStyle','fillStyle','lineWidth','globalAlpha','globalCompositeOperation'])Object.defineProperty(c,k,{set:v=>out.push([k,v])});return c;}
let n=0;for(let j=0;j<256;j++){const s={bands:Array.from({length:64},(_,i)=>j%7===0?0:j%5===0?(i%8===0?.5:0):Math.max(0,Math.sin(i+j))),energy:.3,bass:.4,mid:.5,high:.6},mesh=Array.from({length:2+j%13},(_,k)=>Array.from({length:64},(_,i)=>[i*1.27+k*.3,Math.sin(i+j+k)*30])),pulse=(j%97)/96;const cases=[[before_hudSlopeCellInk,hudSlopeCellInk,[mesh,s]],[before_radioLocalConeInk,radioLocalConeInk,[4,7,20+j,pulse,s,-1]],[before_radioLocalConeInk,radioLocalConeInk,[4,7,20+j,pulse,s,1]],[before_radioConeSurfaceInk,radioConeSurfaceInk,[4,7,20+j,pulse,s,-1]],[before_radioConeSurfaceInk,radioConeSurfaceInk,[4,7,20+j,pulse,s,1]]];for(const [a,b,args] of cases){const x=makeCtx(),y=makeCtx();a(x,...args);b(y,...args);if(x.out.length!==y.out.length)throw Error('length '+j);n++;for(let i=0;i<x.out.length;i++){if(x.out[i].length!==y.out[i].length||!x.out[i].every((v,k)=>Object.is(v,y.out[i][k])))throw Error('command '+j+' '+i);n++;}}}
console.log('HUD slope and radio cone direct drawing: '+n+' assertions PASS');
}

{const {miamiWaterFacetInk,stageBeamFilamentInk,haloRimTravelInk,avatarWingSheenInk,clubSuspensionSegmentInk,clubDisplayGridInk,miamiWaterFacetPlan,stageBeamFilaments,stageFilamentCore,haloRimTravel,avatarWingSheen,clubSuspensionSegments,clubDisplayGrid}=await import('../web/engine.js');
function line(c,pts,color,width=1){if(!pts.length)return;c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke()}
function haloStroke(c,cx,cy,r,a,b,col,width,alpha){
 if(r<=0||b<=a||alpha<=0)return;c.save();c.strokeStyle=col;c.lineWidth=width;c.globalAlpha=clamp(alpha);c.lineCap='round';c.beginPath();c.arc(cx,cy,r,a,b);c.stroke();c.restore();
}
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
function before_miamiWaterFacetInk(c,bars,w,h,hy,t){c.save();c.beginPath();c.rect(0,hy,w,h-hy);c.clip();c.globalCompositeOperation='screen';const facets=miamiWaterFacetPlan(bars,w,h,hy,t);for(const warm of [false,true]){c.fillStyle=warm?'#ffd4e6':'#a6edff';for(let bin=0;bin<4;bin++){let n=0,sum=0;c.beginPath();for(const p of facets){if(p.warm!==warm||Math.min(3,Math.floor(p.alpha/.18*4))!==bin)continue;c.moveTo(p.x-p.span,p.y);c.lineTo(p.x+p.span,p.y-p.thickness);c.lineTo(p.x+p.span*.46,p.y+p.thickness);c.lineTo(p.x-p.span*.75,p.y+p.thickness*.65);c.closePath();n++;sum+=p.alpha;}if(n){c.globalAlpha=sum/n;c.fill();}}}c.restore();}
function before_stageBeamFilamentInk(c,l,s,t,side){c.save();c.globalCompositeOperation='screen';for(const q of stageBeamFilaments(l,s,t,side)){c.globalAlpha=q.alpha*.48;line(c,[q.a,q.b],'#e0e8ff',2.5);const p=stageFilamentCore(q);c.globalAlpha=p.alpha;line(c,[p.a,p.b],'#f4f7ff',.85);}c.restore();}
function before_haloRimTravelInk(c,cx,cy,r,arcs,span,side,t){for(const p of haloRimTravel(arcs,span,side,t))haloStroke(c,cx,cy,r,p.a,p.b,'#ffffff',Math.max(.6,r/335*p.width*1.35),p.alpha);}
function before_avatarWingSheenInk(c,bars,t,cy,u){c.save();c.globalCompositeOperation='screen';c.strokeStyle='#e8ffff';c.lineWidth=Math.max(.55,u*.0011);for(const q of avatarWingSheen(bars,t,u)){c.globalAlpha=q.alpha;c.beginPath();c.moveTo(q.x,cy-q.inner);c.lineTo(q.x,cy-q.outer);c.moveTo(q.x,cy+q.inner);c.lineTo(q.x,cy+q.outer);c.stroke();}c.restore();}
function before_clubSuspensionSegmentInk(c,rx,ry,p,t){c.save();c.strokeStyle='#e8ddeb';c.lineWidth=.85;for(const q of clubSuspensionSegments(p,t)){c.globalAlpha=q.alpha;c.beginPath();c.ellipse(0,ry*q.y,rx*q.radius,ry*q.radius,0,q.a,q.b);c.stroke();}c.restore();}

function makeContext(){const out=[],c={out};for(const k of ['save','restore','beginPath','moveTo','lineTo','stroke','arc','ellipse','rect','clip','closePath','fill'])c[k]=(...v)=>out.push([k,...v]);for(const k of ['strokeStyle','fillStyle','lineWidth','globalAlpha','globalCompositeOperation','lineJoin','lineCap'])Object.defineProperty(c,k,{set:v=>out.push([k,v])});return c;}
let n=0;
function compare(a,b){if(a.out.length!==b.out.length)throw Error('length '+a.out.length+' '+b.out.length);n++;for(let i=0;i<a.out.length;i++){if(a.out[i].length!==b.out[i].length||!a.out[i].every((v,k)=>Object.is(v,b.out[i][k])))throw Error('command '+i+' '+JSON.stringify(a.out[i])+' '+JSON.stringify(b.out[i]));n++;}}
for(let j=0;j<320;j++){const s={bands:Array.from({length:64},(_,i)=>j%7===0?0:j%5===0?(i%8===0?.5:0):Math.max(0,Math.sin(i+j))),energy:.3,bass:.4,mid:.5,high:.6},bars=Array.from({length:j%181},(_,i)=>({x:i*1.7,y:100-Math.sin(i+j)*50,base:100,width:.4+i*.03,v:j%9===0?0:Math.sin(i+j)*1.4,f:i/180,a:j%9===0?0:Math.sin(i+j)*20})),l={x:j%2?30:400,y:20,aimX:200,aimY:500,power:j%9===0?0:.73},p={drive:j%9===0?0:(j%97)/96,scale:.85+j%30*.01,offset:(j%9-4)*.01},arcs=Array.from({length:j%39},(_,i)=>j%5===0?(i%4===0?.3:0):Math.max(0,Math.sin(i+j))),t=j*.127,u=j+.5;const cases=[[before_miamiWaterFacetInk,miamiWaterFacetInk,[bars,320+j,180,j%11===0?180:100,t]],[before_stageBeamFilamentInk,stageBeamFilamentInk,[l,s,t,undefined]],[before_stageBeamFilamentInk,stageBeamFilamentInk,[l,s,t,j%2?1:-1]],[before_haloRimTravelInk,haloRimTravelInk,[4,7,20+j,arcs,j*.01,j%2?1:-1,t]],[before_avatarWingSheenInk,avatarWingSheenInk,[bars,t,100,u]],[before_clubSuspensionSegmentInk,clubSuspensionSegmentInk,[100+j,120+j,p,t]]];for(const [a,b,args] of cases){const x=makeContext(),y=makeContext();a(x,...args);b(y,...args);compare(x,y);}
const grid=Array.from({length:8},(_,i)=>({x:i*2,width:1.5}));for(let k=0;k<4;k++){if(k===1)grid[3].width=2.3;if(k===2)grid[4].x+=.4;if(k===3){grid[3].width=1.5;grid[4].x-=.4;}const x=makeContext(),y=makeContext(),base=100+j%7,max=10+j%13;clubDisplayGridInk(x,grid,base,max);y.save();y.fillStyle='#4b2136';y.globalAlpha=.23;y.beginPath();for(const q of clubDisplayGrid(grid,base,max))y.rect(q.x,q.y,q.w,q.h);y.fill();y.restore();compare(x,y);}}
console.log('Optical drawing and grid cache: '+n+' assertions PASS');
}

{const {prepareGraphicsBuild,prepareEnvironmentTextures}=await import('../web/engine.js');let ended=0,ticks=0;function* builder(){try{yield;yield;return 7;}finally{ended++;}}const eq=(a,b)=>{if(!Object.is(a,b))throw Error('graphics preparation mismatch');};eq(await prepareGraphicsBuild(builder(),null,async()=>{ticks++;}),7);eq(ticks,2);eq(ended,1);const ctl=new AbortController();let rejected=false;try{await prepareGraphicsBuild(builder(),ctl.signal,async()=>ctl.abort());}catch{rejected=true;}eq(rejected,true);eq(ended,2);let error=false;try{await prepareGraphicsBuild(builder(),null,async()=>{throw Error('yield failure');});}catch{error=true;}eq(error,true);eq(ended,3);await prepareEnvironmentTextures(null,'unrelated',{},null,async()=>{throw Error('unrelated scene must not prepare');});console.log('Cooperative texture preparation: cancellation, completion and scene scope PASS');}

{const {stageTexture,buildStageTexture,prepareGraphicsBuild,prepareEnvironmentTextures,stageTextureMemory}=await import('../web/engine.js');
const paint=(d,i,x,y)=>{d[i]=x*255;d[i+1]=y*255;d[i+2]=(x+y)*127;d[i+3]=255;};
const c=new Canvas(128,96).getContext('2d'),eq=(a,b)=>{if(!Object.is(a,b))throw Error('cooperative raster mismatch');};
const old=stageTexture(c,'coop-reference',128,96,paint);let ticks=0;const next=await prepareGraphicsBuild(buildStageTexture(c,'coop-new',128,96,paint,8),null,async()=>{ticks++;});
eq(ticks,11);const x=old.getContext('2d').getImageData(0,0,128,96).data,y=next.getContext('2d').getImageData(0,0,128,96).data;for(let i=0;i<x.length;i++)eq(x[i],y[i]);
eq(stageTexture(c,'coop-new',128,96,()=>{throw Error('unexpected cache miss');}),next);
const ctl=new AbortController(),before=stageTextureMemory();let cancelled=false;try{await prepareGraphicsBuild(buildStageTexture(c,'coop-cancel',64,64,paint,8),ctl.signal,async()=>ctl.abort());}catch{cancelled=true;}eq(cancelled,true);eq(stageTextureMemory().entries,before.entries);eq(stageTextureMemory().bytes,before.bytes);
for(const [scene,key,w,h,expected] of [['moonlitResonance','moonlit-art.webp',320,320,0],['stormHaze','storm-art.webp',400,264,4],['mysticCandle','mystic-weather.webp',384,256,16]]){const art=new Canvas(w,h);art.getContext('2d').fillRect(0,0,w,h);let count=0;await prepareEnvironmentTextures(c,scene,{[key]:art},null,async()=>{count++;});eq(count,expected);await prepareEnvironmentTextures(c,scene,{[key]:art},null,async()=>{throw Error('unexpected cache miss');});}
console.log('Cooperative cached raster and three scene preparations PASS');}

{const {prepareEnvironmentTextures,moonlitPhotoRows}=await import('../web/engine.js');
const c=new Canvas(128,96).getContext('2d');
for(const [scene,key,w,h,expected] of [['alpineResonance','alpine-art.webp',512,512,20],['moonDrift','moon-drift-art.webp',512,336,13],['midnightLyrics','midnight-lyrics-art.webp',448,576,20]]){
 const art=new Canvas(w,h);art.getContext('2d').fillRect(0,0,w,h);let count=0;
 await prepareEnvironmentTextures(c,scene,{[key]:art},null,async()=>{count++;});assert.equal(count,expected);
 await prepareEnvironmentTextures(c,scene,{[key]:art},null,async()=>{throw Error('unexpected cache miss');});
}
for(const [w,h] of [[1920,1080],[1080,1920],[1080,1080],[1080,1350]]){
 const l={w,h,u:Math.min(w,h),hy:h*.43};for(const t of [0,.25,19,1200]){
  const rows=moonlitPhotoRows(l,t,256),next=moonlitPhotoRows(l,t,256);assert.deepEqual(rows,next);assert.notEqual(rows[0],next[0]);
  for(let i=0;i<159;i++)assert(Math.abs(rows[i].sy+rows[i].sh-.35-rows[i+1].sy)<1e-9);
 }
}
console.log('Cooperative alpine and vehicle sprite preparation, independent water rows PASS');}


// Compare direct drawing with the prior command sequence using the production spectrum.
{const {stageWaveLobeInk,haloCoverDepthInk,haloCoverBandInk,haloCoverLight,haloCoverFacetInk,cassetteDeskSpectrumInk,stageWaveLobes,haloCoverBandArcs,haloCoverBandDepth,haloCoverRays,haloRayBead,haloCoverFacets,haloCoverFacetVertices,cassetteDeskSpectrum}=await import('../web/engine.js');
const TAU=Math.PI*2;
function line(c,pts,color,width=1){if(!pts.length)return;c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke()}
function old_stageWaveLobeInk(c,s,w,h,pts){const p=stageWaveLobes(s,w,h,pts);c.save();c.globalCompositeOperation='screen';c.strokeStyle='#c9ddff';for(let i=0;i<4;i++){let n=0,sum=0,width=0;c.beginPath();for(const q of p){if(Math.min(3,Math.floor(q.alpha/.32*4))!==i)continue;c.moveTo(...q.a);c.lineTo(...q.b);n++;sum+=q.alpha;width+=q.width;}if(n){c.globalAlpha=sum/n;c.lineWidth=width/n;c.stroke();}}c.restore();}
function old_haloCoverDepthInk(c,cx,cy,ir,s){const p=haloCoverBandDepth(haloCoverBandArcs(s,ir),ir);c.save();c.globalCompositeOperation='screen';c.fillStyle='#65caff';for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const q of p){if(Math.min(2,Math.floor(q.alpha/.2304*3))!==bin)continue;const a=q.a-q.span/2,b=q.a+q.span/2;c.moveTo(cx+Math.cos(a)*q.outer,cy+Math.sin(a)*q.outer);c.arc(cx,cy,q.outer,a,b);c.lineTo(cx+Math.cos(b)*q.inner,cy+Math.sin(b)*q.inner);c.arc(cx,cy,q.inner,b,a,true);c.closePath();sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}c.restore();}
function old_haloCoverBandInk(c,cx,cy,ir,s){const arcs=haloCoverBandArcs(s,ir);c.save();c.globalCompositeOperation='screen';c.strokeStyle='#b6f6ff';c.lineWidth=Math.max(.55,ir*.013);for(let bin=0;bin<3;bin++){let n=0,sum=0;c.beginPath();for(const p of arcs){if(p.alpha<=0||Math.min(2,Math.floor(p.alpha/.48*3))!==bin)continue;const a=p.a-p.span/2;c.moveTo(cx+Math.cos(a)*p.radius,cy+Math.sin(a)*p.radius);c.arc(cx,cy,p.radius,a,a+p.span);sum+=p.alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
function old_haloCoverLight(c,cx,cy,ir,s){const rays=haloCoverRays(s,ir);c.save();c.globalCompositeOperation='screen';for(let bin=0;bin<3;bin++){let total=0,n=0;c.beginPath();for(const p of rays){if(p.alpha<=0||Math.min(2,Math.floor(p.alpha/.46*3))!==bin)continue;const x=Math.cos(p.a),y=Math.sin(p.a);c.moveTo(cx+x*p.inner,cy+y*p.inner);c.lineTo(cx+x*p.outer,cy+y*p.outer);total+=p.alpha;n++;}if(n){c.globalAlpha=total/n;c.strokeStyle='#d8f9ff';c.lineWidth=Math.max(.6,ir*.016);c.stroke();}}c.fillStyle='#f8ffff';for(let bin=0;bin<3;bin++){let n=0,sum=0;c.beginPath();for(const p of rays){if(p.alpha<=0||Math.min(2,Math.floor(p.alpha/.46*3))!==bin)continue;const q=haloRayBead(p),x=cx+Math.cos(q.a)*q.r,y=cy+Math.sin(q.a)*q.r;c.moveTo(x+q.size,y);c.arc(x,y,q.size,0,TAU);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}c.restore();}
function old_haloCoverFacetInk(c,cx,cy,ir,s,t){c.save();c.globalCompositeOperation='screen';c.fillStyle='#dcf8ff';for(const q of haloCoverFacets(s,ir,t)){c.globalAlpha=q.alpha;c.beginPath();const v=haloCoverFacetVertices(q);for(let i=0;i<v.length;i++){const [r,a]=v[i],x=cx+r*Math.cos(a),y=cy+r*Math.sin(a);if(i)c.lineTo(x,y);else c.moveTo(x,y);}c.closePath();c.fill();c.globalAlpha=q.alpha*.65;c.strokeStyle='#f0fcff';c.lineWidth=Math.max(.35,ir*.0025);c.beginPath();c.moveTo(cx+q.mid*Math.cos(q.a),cy+q.mid*Math.sin(q.a));c.lineTo(cx+q.outer*Math.cos((q.a+q.b)/2),cy+q.outer*Math.sin((q.a+q.b)/2));c.stroke();}c.restore();}
function old_cassetteDeskSpectrumInk(c,q,w,h,s,t){c.save();c.beginPath();c.rect(0,q.desk,w,h-q.desk);c.clip();c.globalCompositeOperation='screen';for(const p of cassetteDeskSpectrum(q,w,h,s,t)){c.globalAlpha=p.alpha;line(c,[[p.x-p.span,p.y],[p.x+p.span,p.y]],p.warm?'#ffd2a2':'#b3dfff',Math.max(.5,Math.min(w,h)*.0014));}c.restore();}

const trace=()=>{const log=[];return new Proxy({}, {get(o,k){if(k==='log')return log;if(k==='globalAlpha')return o[k]??1;if(k in o)return o[k];return (...a)=>log.push([k,...a]);},set(o,k,v){o[k]=v;log.push(['set',k,v]);return true;}});};
let compared=0;const pts=Array.from({length:129},(_,i)=>[i*7.2,Math.sin(i*.37)*90]);
for(let k=0;k<40;k++)for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[1080,1350]]){
 const s=k===0?{}:{bands:Float32Array.from({length:64},(_,i)=>k===1?0:k===2?1:k===3?(i%2?NaN:Infinity):k===4?((i%3===0)?1:0):((i*13+k*7)%67)/67)},t=k*.173,ir=Math.min(w,h)*.19,cx=w*.5,cy=h*.4;
 const calls=[[old_stageWaveLobeInk,stageWaveLobeInk,[s,w,h,pts]],[old_haloCoverDepthInk,haloCoverDepthInk,[cx,cy,ir,s]],[old_haloCoverBandInk,haloCoverBandInk,[cx,cy,ir,s]],[old_haloCoverLight,haloCoverLight,[cx,cy,ir,s]],[old_haloCoverFacetInk,haloCoverFacetInk,[cx,cy,ir,s,t]],[old_cassetteDeskSpectrumInk,cassetteDeskSpectrumInk,[{desk:h*.72},w,h,s,t]]];
 for(const [a,b,args] of calls){const x=trace(),y=trace();a(x,...args);b(y,...args);if(x.log.length!==y.log.length)throw Error(a.name+' length '+x.log.length+' '+y.log.length);for(let j=0;j<x.log.length;j++){const A=x.log[j],B=y.log[j];if(A.length!==B.length||A.some((v,i)=>!Object.is(v,B[i])))throw Error(a.name+' '+j+' '+JSON.stringify([A,B]));compared+=A.length;}}
}

console.log('Stage/Halo/Cassette direct ink comparisons PASS:',compared);}

// Seven requested equalizers: local measured bands, no added movement in silence.
{const M=await import('../web/engine.js');
const views=[
 ['glitch',(s,w,h,t)=>M.glitchWaveCurve(s,w,h,t).map(p=>p[1]-M.glitchWaveLayout(w,h).y)],
 ['paper',(s,w,h,t)=>M.paperWavePoints(s,M.paperLayout(w,h).wave,t).map(p=>Math.abs(p[1]-M.paperLayout(w,h).wave.y))],
 ['prism',(s,w,h)=>M.prismBars(s,w,h).map(p=>p.height)],
 ['lake',(s,w,h)=>M.lakeWave(s,w,h).map(p=>p[1]-M.lakeLayout(w,h).wave.y)],
 ['snow',(s,w,h)=>M.snowForestSpectrum(w,h,s).map(p=>p.height)],
 ['night',(s,w,h,t)=>M.nightDriveWave(s,t).map(p=>Math.abs(p.y))],
 ['santa',(s,w,h,t)=>M.santaBeatDrive(s,t).bars.map(p=>p.height-2)]];
for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[1080,1350]])for(const t of [0,.23,3.7,21600])for(const [name,view] of views){
 assert(view(emptySignal(),w,h,t).every(v=>v===0),name+' silence');
 for(let i=24;i<64;i++){const s=emptySignal();s.bands[i]=.04;const weak=view(s,w,h,t);s.bands[i]=.24;const strong=view(s,w,h,t);assert(weak.some(v=>v>0),name+' weak band '+i);assert(Math.max(...strong)>Math.max(...weak),name+' amplitude '+i);assert(strong.every(Number.isFinite));assert.deepEqual(strong,view(s,w,h,t));}
}
assert.equal(M.equalizerBandBoost(23,.08,.34),0);
assert(M.equalizerBandBoost(55,.08,.34)>M.equalizerBandBoost(35,.08,.34)*3);
assert(M.equalizerBandBoost(55,.035,.055)<M.equalizerBandBoost(55,.24,.32)/4);
console.log('Seven requested equalizers PASS');}

// Optimization: exact Canvas command parity for six hot paths, including sparse spectra.
{const M=await import('../web/engine.js');const {avatarFacetBatches,hudFacetHighlights,clubConeMesh,clubConeRidge,radioSharedDisplayCells,radioCellBatches,haloTunnelPanels,haloPanelTravel}=M;const TAU=Math.PI*2;
function line(c,pts,color,width=1){if(!pts.length)return;c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke()}
function old_avatarWingFacetInk(c,bars,pcm,cy){c.save();c.globalCompositeOperation='screen';c.fillStyle='#38ccff';for(const batch of avatarFacetBatches(bars,pcm)){c.globalAlpha=batch.alpha;c.beginPath();for(const q of batch.items)for(const side of [-1,1]){c.moveTo(q.a.x,cy+side*q.a.a*.28);c.lineTo(q.a.x,cy+side*q.a.a*q.kA);c.lineTo(q.b.x,cy+side*q.b.a*q.kB);c.lineTo(q.b.x,cy+side*q.b.a*.28);c.closePath();}c.fill();}c.restore();}
function old_hudFacetHighlightInk(c,mesh,s,h,t){c.save();c.strokeStyle='#f4f9ff';c.lineWidth=Math.max(.55,h*.0011);for(const p of hudFacetHighlights(mesh,s,t)){c.globalAlpha=p.alpha;c.beginPath();c.moveTo(...p.a);c.lineTo(...p.b);c.stroke();}c.restore();}
function old_clubConeMeshInk(c,rx,ry,p){c.save();c.beginPath();c.ellipse(0,0,rx*.735,ry*.735,0,0,TAU);c.clip();for(const q of clubConeMesh(p)){c.globalAlpha=q.alpha;line(c,[[q.x*rx,q.y*ry],[q.ex*rx,q.ey*ry]],'#b8b3c3',.65);const z=clubConeRidge(q);c.globalAlpha=z.alpha;line(c,[[z.a[0]*rx,z.a[1]*ry],[z.b[0]*rx,z.b[1]*ry]],'#e9e1f4',.35);}c.restore();}
function old_radioDisplayCellsInk(c,bars,max,cells=radioSharedDisplayCells(bars,max)){c.save();c.fillStyle='#ffedb4';for(const b of radioCellBatches(bars,max,cells)){c.globalAlpha=b.alpha;c.beginPath();for(const q of b.items)c.rect(q.x,q.y,q.width,q.height);c.fill();}c.restore();}
function old_haloTunnelPanelInk(c,cx,cy,r,q,side,arcs,col){const mid=side*Math.PI/2;c.save();c.globalCompositeOperation='screen';c.fillStyle=col;for(const p of haloTunnelPanels(q,side,arcs))for(const sign of [-1,1]){const a=sign<0?mid-p.end:mid+p.start,b=sign<0?mid-p.start:mid+p.end,ri=r*p.inner,ro=r*p.outer;c.globalAlpha=p.alpha;c.beginPath();c.moveTo(cx+ro*Math.cos(a),cy+ro*Math.sin(a));c.arc(cx,cy,ro,a,b);c.lineTo(cx+ri*Math.cos(b),cy+ri*Math.sin(b));c.arc(cx,cy,ri,b,a,true);c.closePath();c.fill();}c.restore();}
function old_haloPanelTravelInk(c,cx,cy,r,q,side,arcs,t,col){const mid=side*Math.PI/2;c.save();c.globalCompositeOperation='screen';c.fillStyle=col;for(const p of haloPanelTravel(q,side,arcs,t))for(const sign of [-1,1]){const a=sign<0?mid-p.end:mid+p.start,b=sign<0?mid-p.start:mid+p.end,ri=r*p.inner,ro=r*p.outer;c.globalAlpha=p.alpha;c.beginPath();c.arc(cx,cy,ro,a,b);c.arc(cx,cy,ri,b,a,true);c.closePath();c.fill();}c.restore();}
const trace=()=>{const log=[],c={log};for(const k of ['save','restore','beginPath','moveTo','lineTo','stroke','rect','fill','closePath','arc','ellipse','clip'])c[k]=(...v)=>log.push([k,...v]);for(const k of ['strokeStyle','fillStyle','lineWidth','globalAlpha','globalCompositeOperation','lineJoin','lineCap'])Object.defineProperty(c,k,{set:v=>log.push([k,v])});return c;};
const run=function run(M,Old){let compared=0;for(let j=0;j<192;j++){const s={bands:Array.from({length:64},(_,i)=>j%7===0?0:j%5===0?(i%8===0?.5:0):Math.max(0,Math.sin(i+j))),energy:.3,bass:.4,mid:.5,high:.6},bars=Array.from({length:j%181},(_,i)=>({x:i*1.7,a:j%9===0?0:Math.sin(i+j)*20})),pcm=Array.from({length:j%177},(_,i)=>Math.sin(i*1.3+j)*1.4),mesh=Array.from({length:10},(_,k)=>Array.from({length:64},(_,i)=>[i*2+j*.01,k*8+Math.sin(i+j+k)])),cells=Array.from({length:j%127},(_,i)=>({x:i*2,y:i%9,width:1+i*.01,height:2,alpha:j%7===0?0:Math.abs(Math.sin(i+j))*.36})),arcs=Array.from({length:24},(_,i)=>j%7===0?0:j%5===0?(i%4?.5:0):Math.abs(Math.sin(i*.16+j))*.8),p={drive:Math.sin(j),scale:1+.2*Math.sin(j),offset:.08*Math.cos(j)},side=j%2?1:-1,t=j===191?21600:j*.17,drive={body:.2+.8*Math.abs(Math.sin(j)),flash:.3+.5*Math.abs(Math.cos(j))},r=30+j;const calls=[[Old.avatarWingFacetInk,M.avatarWingFacetInk,[bars,pcm,50+j]],[Old.hudFacetHighlightInk,M.hudFacetHighlightInk,[mesh,s,720+j,t]],[Old.clubConeMeshInk,M.clubConeMeshInk,[r,r*.8,p]],[Old.radioDisplayCellsInk,M.radioDisplayCellsInk,[[],24,cells]],[Old.haloTunnelPanelInk,M.haloTunnelPanelInk,[40,50,r,drive,side,arcs,'#fff']],[Old.haloPanelTravelInk,M.haloPanelTravelInk,[40,50,r,drive,side,arcs,t,'#fff']]];for(const [a,b,args] of calls){const x=trace(),y=trace();a(x,...args);b(y,...args);if(x.log.length!==y.log.length)throw Error(a.name+' length '+x.log.length+' '+y.log.length);for(let i=0;i<x.log.length;i++){const A=x.log[i],B=y.log[i];if(A.length!==B.length||A.some((v,k)=>!Object.is(v,B[k])))throw Error(a.name+' '+j+' '+i+' '+JSON.stringify([A,B]));compared+=A.length;}}}return compared;};
const count=run(M,{avatarWingFacetInk:old_avatarWingFacetInk,hudFacetHighlightInk:old_hudFacetHighlightInk,clubConeMeshInk:old_clubConeMeshInk,radioDisplayCellsInk:old_radioDisplayCellsInk,haloTunnelPanelInk:old_haloTunnelPanelInk,haloPanelTravelInk:old_haloPanelTravelInk});console.log('Six direct ink paths PASS:',count);}

// Six further direct-render paths; require nonempty geometry.
{const M=await import('../web/engine.js');const {haloIsolatedRibs,haloRibCapGeometry,haloTunnelFlow,clubSuspensionProfile,cassetteTapeWinding,cassetteWindingEdge,sunsetWaterFacets,sunsetFacetHighlight,retroRoadReflectivePatches,clamp}=M;const TAU=Math.PI*2;
function haloStroke(c,cx,cy,r,a,b,col,width,alpha){
 if(r<=0||b<=a||alpha<=0)return;c.save();c.strokeStyle=col;c.lineWidth=width;c.globalAlpha=clamp(alpha);c.lineCap='round';c.beginPath();c.arc(cx,cy,r,a,b);c.stroke();c.restore();
}
function poly(c,pts,col){c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.closePath();c.fillStyle=col;c.fill()}
function old_haloIsolatedRibInk(c,cx,cy,r,q,side,arcs){c.save();c.strokeStyle='#9defff';c.lineWidth=Math.max(.5,r*.002);const mid=side*Math.PI/2;for(const p of haloIsolatedRibs(q,side,arcs)){c.globalAlpha=p.alpha;for(const sign of [-1,1]){const z=haloRibCapGeometry(p,mid,sign),a=(z.a+z.b)/2;c.beginPath();c.arc(cx,cy,r*z.r,z.a,z.b);c.moveTo(cx+r*z.inner*Math.cos(a),cy+r*z.inner*Math.sin(a));c.lineTo(cx+r*z.outer*Math.cos(a),cy+r*z.outer*Math.sin(a));c.stroke();}}c.restore();}
function old_haloTunnelFlowInk(c,cx,cy,r,q,side,arcs,t,col){const mid=side*Math.PI/2;for(const p of haloTunnelFlow(q,side,arcs,t)){haloStroke(c,cx,cy,r*p.r,mid+p.start,mid+p.end,col,Math.max(.6,r*.0028),p.alpha);haloStroke(c,cx,cy,r*p.r,mid-p.end,mid-p.start,col,Math.max(.6,r*.0028),p.alpha);}}
function old_clubSuspensionInk(c,rx,ry,p){c.save();c.strokeStyle='#a6a2ad';c.lineWidth=.75;for(const q of clubSuspensionProfile(p)){c.globalAlpha=q.alpha;c.beginPath();c.ellipse(0,ry*q.y,rx*q.radius,ry*q.radius,0,0,TAU);c.stroke();}c.restore();}
function old_cassetteTapeWindingInk(c,x,y,r,t,s,i){c.save();for(const q of cassetteTapeWinding(t,s.duration,i)){c.strokeStyle='#d8aa82';c.lineWidth=Math.max(.25,r*.018);c.globalAlpha=q.alpha;c.beginPath();c.arc(x,y,r*q.radius,q.a,q.b);c.stroke();const z=cassetteWindingEdge(q);c.strokeStyle='#fff0c9';c.globalAlpha=z.alpha;c.lineWidth=Math.max(.2,r*.009);c.beginPath();c.arc(x,y,r*z.radius,z.a,z.b);c.stroke();}c.restore();}
function old_sunsetWaterFacetInk(c,p,s,t,u,edges){c.save();c.globalCompositeOperation='screen';c.fillStyle='#ffd8b8';for(const q of sunsetWaterFacets(p,s,t,edges)){c.globalAlpha=q.alpha;c.beginPath();c.moveTo(q.x-q.span,q.y);c.bezierCurveTo(q.x-q.span*.5,q.y+q.bend,q.x+q.span*.5,q.y-q.bend,q.x+q.span,q.y);c.quadraticCurveTo(q.x,q.y+q.thickness,q.x-q.span,q.y);c.closePath();c.fill();const z=sunsetFacetHighlight(q);c.globalAlpha=z.alpha;c.strokeStyle='#fff2d5';c.lineWidth=Math.max(.35,u*.0007);c.beginPath();c.moveTo(z.x-z.span,z.y);c.quadraticCurveTo(z.x,z.y+z.bend,z.x+z.span,z.y);c.stroke();}c.restore();}
function old_retroRoadPatchInk(c,d,t,powers=null){c.save();c.beginPath();c.rect(0,435,1076,169);c.clip();c.globalCompositeOperation='screen';for(const p of retroRoadReflectivePatches(d,t,powers)){if(p.alpha<=0)continue;c.globalAlpha=p.alpha;poly(c,[[p.x-p.span,p.y],[p.x+p.span,p.y-p.depth],[p.x+p.span*.62,p.y+p.depth],[p.x-p.span*.82,p.y+p.depth]],'#3aabff');}c.restore();}
function trace(){
 const log=[],c={log};
 for(const k of ["save","restore","beginPath","moveTo","lineTo","stroke","rect","fill","closePath","arc","ellipse","clip","bezierCurveTo","quadraticCurveTo"])c[k]=(...v)=>log.push([k,...v]);
 for(const k of ["strokeStyle","fillStyle","lineWidth","globalAlpha","globalCompositeOperation","lineJoin","lineCap"])Object.defineProperty(c,k,{set:v=>log.push([k,v])});
 return c;
}
function run(M,Old){
 let compared=0,nonEmpty=0;
 const drawn=new Set();
 for(let j=0;j<256;j++){
  const t=j===255?21600:j*.19,r=30+j,side=j%2?1:-1,q={body:Math.abs(Math.sin(j)),flash:Math.abs(Math.cos(j))};
  const arcs=Array.from({length:j%2?24:48},(_,i)=>j%7===0?0:j%5===0?(i%3===0?.5:0):Math.abs(Math.sin(i*.16+j))*.8);
  const p={drive:Math.sin(j),scale:1+.2*Math.sin(j),offset:.08*Math.cos(j)};
  const edges=Array.from({length:j%17},(_,i)=>({x:i*6,y:i*3,span:1+i*.7,bend:Math.sin(i+j),alpha:Math.abs(Math.sin(i+j))*.2}));
  const d={flare:j%7===0?0:Math.abs(Math.sin(j))},powers=j%3===0?null:j%7===0?[0,0]:[Math.abs(Math.sin(j)),Math.abs(Math.cos(j))];
  const args={haloIsolatedRibInk:[40,50,r,q,side,arcs],haloTunnelFlowInk:[40,50,r,q,side,arcs,t,"#fff"],clubSuspensionInk:[r,r*.8,p],cassetteTapeWindingInk:[30,20,r,t,{duration:j%4===0?0:j%4===1?120:21600},j%2],sunsetWaterFacetInk:[{depth:r},null,t,r,edges],retroRoadPatchInk:[d,t,powers]};
  for(const [n,a] of Object.entries(args)){
   const x=trace(),y=trace();Old[n](x,...a);M[n](y,...a);
   if(x.log.length!==y.log.length)throw Error(n+" length "+j);
   if(x.log.some(z=>["arc","ellipse","lineTo","bezierCurveTo"].includes(z[0]))){nonEmpty++;drawn.add(n);}
   for(let i=0;i<x.log.length;i++){const A=x.log[i],B=y.log[i];if(A.length!==B.length||A.some((v,k)=>!Object.is(v,B[k])))throw Error(n+" "+j+" "+i+" "+JSON.stringify([A,B]));compared+=A.length;}
  }
 }
 if(drawn.size!==6)throw Error("Missing active path");
 return {compared,nonEmpty};
}
const result=run(M,{haloIsolatedRibInk:old_haloIsolatedRibInk,haloTunnelFlowInk:old_haloTunnelFlowInk,clubSuspensionInk:old_clubSuspensionInk,cassetteTapeWindingInk:old_cassetteTapeWindingInk,sunsetWaterFacetInk:old_sunsetWaterFacetInk,retroRoadPatchInk:old_retroRoadPatchInk});console.log('Six further direct ink paths PASS:',result);}

// Final eight direct paths of the fixed twenty-path optimization package.
{const M=await import('../web/engine.js');const {stageFragmentReflectionPlan,stageReflectedGrain,radioBarGroups,radioDisplayTip,radioDisplayGlowPlan,sunsetGlassReelReflection,sunsetDriverLocalPulse,retroHeadlightRoadPlan,retroHeadlightRoadCore,retroHeadlightRoadSplit,retroSignalRoadGlints,retroSignalReflectionPatches,retroRoadGlintCore,haloRibEdgeBatches,haloIsolatedRibInk,haloRibFacet,haloFacetMidline,haloRibInset,haloFacetCap,glassFromDisplayCells}=M;const TAU=Math.PI*2;
function grad(c,x,y,x2,y2,stops){let g=c.createLinearGradient(x,y,x2,y2);for(const [p,v] of stops)g.addColorStop(p,v);return g;}
function line(c,pts,color,width=1){if(!pts.length)return;c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke()}
function poly(c,pts,col){c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.closePath();c.fillStyle=col;c.fill()}
function old_stageFragmentReflectionInk(c,poses,w,h,hy){c.save();for(const [event,p,fragments] of poses){const items=stageFragmentReflectionPlan(event,p,w,h,hy,fragments);c.fillStyle=p.color;for(let bin=0;bin<3;bin++){let n=0,sum=0;c.beginPath();for(const q of items){if(Math.min(2,Math.floor(q.alpha/.19*3))!==bin)continue;c.moveTo(q.x+q.rx,q.y);c.ellipse(q.x,q.y,q.rx,q.ry,0,0,TAU);n++;sum+=q.alpha;}if(n){c.globalAlpha=sum/n;c.fill();c.globalAlpha=sum/n*.65;c.beginPath();for(const q of items){if(Math.min(2,Math.floor(q.alpha/.19*3))!==bin)continue;const g=stageReflectedGrain(q);c.moveTo(q.x+g.rx*Math.cos(g.angle),q.y+g.rx*Math.sin(g.angle));c.ellipse(q.x,q.y,g.rx,g.ry,g.angle,0,TAU);}c.fill();}}}c.restore();}
function old_radioDisplayBarsInk(c,bars,max){c.save();c.fillStyle='#b46c3a80';c.beginPath();for(const b of bars)c.rect(b.x,b.base-1,b.width,1);c.fill();for(const q of radioBarGroups(bars,max)){const base=q.items[0].base;c.fillStyle=grad(c,0,base,0,base-q.height,[[0,'#96542b'],[.65,'#df8a42'],[1,'#ffcc80']]);c.beginPath();for(const b of q.items)c.rect(b.x,b.y,b.width,b.height);c.fill();}c.fillStyle='#ffe0a1';c.beginPath();for(const b of bars)if(b.height>0)c.rect(b.x,b.y,b.width,radioDisplayTip(b.height,b.level));c.fill();c.restore();}
function old_radioDisplayGlowInk(c,bars){const p=radioDisplayGlowPlan(bars);c.save();c.globalCompositeOperation='screen';c.fillStyle='#f4ab5a';for(let bin=0;bin<3;bin++){let n=0,sum=0;c.beginPath();for(const q of p){if(Math.min(2,Math.floor(q.alpha/.27*3))!==bin)continue;c.rect(q.x-q.rx,q.y-q.ry,q.rx*2,q.ry*2);n++;sum+=q.alpha;}if(n){c.globalAlpha=sum/n;c.fill();}}c.restore();}
function old_sunsetGlassReelInk(c,t,duration,s){c.save();c.beginPath();c.rect(144,125,111,30);c.clip();for(const q of sunsetGlassReelReflection(t,duration)){c.globalAlpha=q.alpha;c.beginPath();c.arc(q.x,q.y,q.r,q.angle,q.angle+Math.PI*.65);c.strokeStyle='#e8c29d';c.lineWidth=.8;c.stroke();const v=sunsetDriverLocalPulse(s,q.x<200?-1:1);if(v>0){c.globalAlpha=.25*v;c.beginPath();c.arc(q.x,q.y,q.r*.76,q.angle+Math.PI,q.angle+Math.PI*(1.3+.3*v));c.lineWidth=.5;c.strokeStyle='#fff0cd';c.stroke();}}c.restore();}
function old_retroHeadlightRoadInk(c,powers,t,art){c.save();c.beginPath();c.rect(0,435,1076,169);c.clip();c.globalCompositeOperation='screen';for(const q of retroHeadlightRoadPlan(powers,t,art)){c.globalAlpha=q.alpha;poly(c,[[q.x-q.width,q.y],[q.x+q.width,q.y],[q.x+q.width*.70,q.y+q.height],[q.x-q.width*.70,q.y+q.height]],'#7bd8ff');const p=retroHeadlightRoadCore(q);c.globalAlpha=p.alpha;line(c,[[p.x-p.width,p.y],[p.x+p.width,p.y]],'#e2f8ff',.65);for(const z of retroHeadlightRoadSplit(q)){c.globalAlpha=z.alpha;line(c,[[z.x-z.width,z.y],[z.x+z.width,z.y]],'#8edbff',.45);}}c.restore();}
function old_retroSignalRoadInk(c,lamps){const colors=['#ff705b','#ffdc81','#6bffa9'];c.save();c.beginPath();c.rect(0,435,1076,169);c.clip();c.globalCompositeOperation='screen';const glints=retroSignalRoadGlints(lamps);for(const q of retroSignalReflectionPatches(lamps,glints)){c.globalAlpha=q.alpha;poly(c,[[q.x-q.length,q.y],[q.x+q.length,q.y],[q.x+q.length*.68,q.y+q.depth],[q.x-q.length*.68,q.y+q.depth]],colors[q.i]);}for(const p of glints){if(p.alpha<=0)continue;c.globalAlpha=p.alpha;line(c,[[p.x-p.length,p.y],[p.x+p.length,p.y]],colors[p.i],.8);}for(const p of glints){if(p.alpha<=0)continue;const q=retroRoadGlintCore(p);c.globalAlpha=q.alpha;line(c,[[q.x-q.length,q.y],[q.x+q.length,q.y]],'#f4e9db',.55);}c.restore();}
function old_haloConnectedRibInk(c,cx,cy,r,q,side,arcs){const mid=side*Math.PI/2;c.save();c.fillStyle='#9defff';const batches=haloRibEdgeBatches(q,side,arcs);haloIsolatedRibInk(c,cx,cy,r,q,side,arcs);for(const batch of batches){c.globalAlpha=batch.alpha*.48;c.beginPath();for(const p of batch.items)for(const sign of [-1,1]){const a=haloRibFacet(p,mid,sign);for(let i=0;i<a.length;i++){const [rad,ang]=a[i],x=cx+r*rad*Math.cos(ang),y=cy+r*rad*Math.sin(ang);if(i)c.lineTo(x,y);else c.moveTo(x,y);}c.closePath();}c.fill();}c.strokeStyle='#a7eaff';c.lineWidth=Math.max(.35,r*.0011);for(const batch of batches){c.globalAlpha=batch.alpha*.44;c.beginPath();for(const p of batch.items)for(const sign of [-1,1]){const a=haloFacetMidline(p,mid,sign);c.moveTo(cx+r*a[0][0]*Math.cos(a[0][1]),cy+r*a[0][0]*Math.sin(a[0][1]));c.lineTo(cx+r*a[1][0]*Math.cos(a[1][1]),cy+r*a[1][0]*Math.sin(a[1][1]));}c.stroke();}c.strokeStyle='#f1fbff';c.lineWidth=Math.max(.45,r*.0018);for(const batch of batches){c.globalAlpha=batch.alpha;c.beginPath();for(const p of batch.items)for(const sign of [-1,1]){const a=mid+sign*p.a,b=mid+sign*p.b;c.moveTo(cx+r*p.inner*Math.cos(a),cy+r*p.inner*Math.sin(a));c.lineTo(cx+r*p.outer*Math.cos(b),cy+r*p.outer*Math.sin(b));const z=haloRibInset(p);const aa=mid+sign*z.a,bb=mid+sign*z.b;c.moveTo(cx+r*p.inner*Math.cos(aa),cy+r*p.inner*Math.sin(aa));c.lineTo(cx+r*p.outer*Math.cos(bb),cy+r*p.outer*Math.sin(bb));const cap=haloFacetCap(p,mid,sign);c.moveTo(cx+r*cap.radius*Math.cos(cap.a),cy+r*cap.radius*Math.sin(cap.a));c.arc(cx,cy,r*cap.radius,cap.a,cap.b);}c.stroke();}c.restore();}
function old_localGlassInk(c,columns,base,max,tint,gain){if(!columns.length)return;c.save();c.globalCompositeOperation='screen';c.fillStyle=grad(c,0,base-max,0,base,[[0,'transparent'],[.22,tint],[.72,tint],[1,'transparent']]);for(let i=0;i<4;i++){let sum=0,n=0;c.beginPath();for(const q of columns){if(Math.min(3,Math.floor(q.alpha/gain*4))!==i)continue;c.rect(q.x,q.y,q.width,q.height);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}c.restore();}
function trace(){const log=[],c={log};for(const k of ["save","restore","beginPath","moveTo","lineTo","stroke","rect","fill","closePath","arc","ellipse","clip"])c[k]=(...v)=>log.push([k,...v]);for(const k of ["strokeStyle","fillStyle","lineWidth","globalAlpha","globalCompositeOperation","lineJoin","lineCap"])Object.defineProperty(c,k,{set:v=>log.push([k,v===gradient?"gradient":v])});const gradient={addColorStop:(...v)=>log.push(["stop",...v])};c.createLinearGradient=(...v)=>{log.push(["gradient",...v]);return gradient;};return c;}
function run(M,Old){let count=0;const active=new Set();for(let j=0;j<180;j++){const t=j===179?21600:j*.19,r=30+j,side=j%2?1:-1,q={body:Math.abs(Math.sin(j)),flash:Math.abs(Math.cos(j))},arcs=Array.from({length:j%2?24:48},(_,i)=>j%7===0?0:j%5===0?(i%3===0?.5:0):Math.abs(Math.sin(i*.16+j))*.8),s={bands:Array.from({length:64},(_,i)=>j%7===0?0:Math.abs(Math.sin(i+j))),energy:.3,bass:.4,mid:.5,high:.6},bars=Array.from({length:j%90},(_,i)=>({x:i*2,base:100+i%2,y:100-Math.max(0,Math.sin(i+j)*40),width:1+i*.02,height:Math.max(0,Math.sin(i+j)*40),level:Math.abs(Math.sin(i+j))})),cells=bars.map((b,i)=>({x:b.x,y:b.y,w:i%2?b.width:0,width:b.width,h:b.height,level:b.level,alpha:.2+i*.001})),poses=[[{}, {x:j-30,y:40,angle:t,color:"#abc"},Array.from({length:j%65},(_,i)=>({x:i*4,y:Math.sin(i+j)*60,r:1+i*.1,alpha:i%3===0?0:.7}))]],powers=j%7===0?[0,0]:[Math.abs(Math.sin(j)),Math.abs(Math.cos(j))],lamps=[powers[0],powers[1],j%3?.3:0];const calls={stageFragmentReflectionInk:[poses,240,160,j%9===0?160:100],radioDisplayBarsInk:[bars,40],radioDisplayGlowInk:[bars],sunsetGlassReelInk:[t,120,s],retroHeadlightRoadInk:[powers,t,j%2],retroSignalRoadInk:[lamps],haloConnectedRibInk:[40,50,r,q,side,arcs],localGlassInk:[cells,100,40,"#abc",.16,true]};for(const [n,a] of Object.entries(calls)){const x=trace(),y=trace();if(n==="localGlassInk")Old[n](x,M.glassFromDisplayCells(cells,.16),100,40,"#abc",.16);else Old[n](x,...a);M[n](y,...a);if(x.log.length!==y.log.length)throw Error(n+" length "+j+" "+x.log.length+" "+y.log.length);if(x.log.some(z=>["arc","ellipse","rect","lineTo"].includes(z[0])))active.add(n);for(let k=0;k<x.log.length;k++){const A=x.log[k],B=y.log[k];if(A.length!==B.length||A.some((v,i)=>!Object.is(v,B[i])))throw Error(n+" "+j+" "+k+" "+JSON.stringify([A,B]));count+=A.length;}}}if(active.size!==8)throw Error("Inactive "+[...active]);return count;}
const count=run(M,{stageFragmentReflectionInk:old_stageFragmentReflectionInk,radioDisplayBarsInk:old_radioDisplayBarsInk,radioDisplayGlowInk:old_radioDisplayGlowInk,sunsetGlassReelInk:old_sunsetGlassReelInk,retroHeadlightRoadInk:old_retroHeadlightRoadInk,retroSignalRoadInk:old_retroSignalRoadInk,haloConnectedRibInk:old_haloConnectedRibInk,localGlassInk:old_localGlassInk});console.log('Final eight direct paths PASS:',count);}

// One-pass stable buckets: parity and measured input reads.
{const M=await import('../web/engine.js');const {radioDisplayTip,radioSharedDisplayCells,clamp}=M;
function grad(c,x,y,x2,y2,stops){let g=c.createLinearGradient(x,y,x2,y2);for(const [p,v] of stops)g.addColorStop(p,v);return g;}
function old_radioDisplayBarsInk(c,bars,max){c.save();try{c.fillStyle='#b46c3a80';c.beginPath();for(const b of bars)c.rect(b.x,b.base-1,b.width,1);c.fill();const den=Math.max(1e-9,max);for(let bin=0;bin<12;bin++){let n=0,sum=0,base;for(const b of bars){if(b.height<=0||Math.min(11,Math.max(0,Math.floor(b.height/den*12)))!==bin)continue;if(!n)base=b.base;n++;sum+=b.height;}if(!n)continue;c.fillStyle=grad(c,0,base,0,base-sum/n,[[0,'#96542b'],[.65,'#df8a42'],[1,'#ffcc80']]);c.beginPath();for(const b of bars)if(b.height>0&&Math.min(11,Math.max(0,Math.floor(b.height/den*12)))===bin)c.rect(b.x,b.y,b.width,b.height);c.fill();}c.fillStyle='#ffe0a1';c.beginPath();for(const b of bars)if(b.height>0)c.rect(b.x,b.y,b.width,radioDisplayTip(b.height,b.level));c.fill();}finally{c.restore();}}
function old_radioDisplayCellsInk(c,bars,max,cells=radioSharedDisplayCells(bars,max)){c.save();try{c.fillStyle='#ffedb4';for(let bin=0;bin<6;bin++){let n=0,sum=0;for(const q of cells){if(Math.min(5,Math.floor(q.alpha/.36*6))!==bin)continue;sum+=q.alpha;n++;}if(!n)continue;c.globalAlpha=sum/n;c.beginPath();for(const q of cells){if(Math.min(5,Math.floor(q.alpha/.36*6))!==bin)continue;c.rect(q.x,q.y,q.width,q.height);}c.fill();}}finally{c.restore();}}
function old_radioDisplayGlowInk(c,bars){c.save();try{c.globalCompositeOperation='screen';c.fillStyle='#f4ab5a';for(let bin=0;bin<3;bin++){let n=0,sum=0;c.beginPath();for(const b of bars){if(!(b.height>0))continue;const alpha=.27*b.level;if(Math.min(2,Math.floor(alpha/.27*3))!==bin)continue;const x=b.x+b.width*.5,y=b.base-b.height*.5,rx=b.width*.95,ry=b.height*.5;c.rect(x-rx,y-ry,rx*2,ry*2);n++;sum+=alpha;}if(n){c.globalAlpha=sum/n;c.fill();}}}finally{c.restore();}}
function old_avatarWingFacetInk(c,bars,pcm,cy){c.save();try{c.globalCompositeOperation='screen';c.fillStyle='#38ccff';for(let bin=0;bin<4;bin++){let n=0,sum=0;for(let i=0;i<bars.length-1;i++){const a=bars[i],b=bars[i+1];if(!(a.a>0&&b.a>0))continue;const alpha=.13+.16*clamp(Math.abs((Number(pcm[i])||0)+(Number(pcm[i+1])||0))*.5);if(Math.max(0,Math.min(3,Math.floor((alpha-.13)/.16*4)))!==bin)continue;sum+=alpha;n++;}if(!n)continue;c.globalAlpha=sum/n;c.beginPath();for(let i=0;i<bars.length-1;i++){const a=bars[i],b=bars[i+1];if(!(a.a>0&&b.a>0))continue;const alpha=.13+.16*clamp(Math.abs((Number(pcm[i])||0)+(Number(pcm[i+1])||0))*.5);if(Math.max(0,Math.min(3,Math.floor((alpha-.13)/.16*4)))!==bin)continue;const kA=.38+.24*clamp(Math.abs(Number(pcm[i])||0)),kB=.38+.24*clamp(Math.abs(Number(pcm[i+1])||0));for(let side=-1;side<=1;side+=2){c.moveTo(a.x,cy+side*a.a*.28);c.lineTo(a.x,cy+side*a.a*kA);c.lineTo(b.x,cy+side*b.a*kB);c.lineTo(b.x,cy+side*b.a*.28);c.closePath();}}c.fill();}}finally{c.restore();}}
function old_localGlassInk(c,columns,base,max,tint,gain,raw=false){if(!columns.length)return;if(raw&&!columns.some(q=>clamp(q.level||0)&&(q.w??q.width)>0&&(q.h??q.height)>0))return;c.save();try{c.globalCompositeOperation='screen';c.fillStyle=grad(c,0,base-max,0,base,[[0,'transparent'],[.22,tint],[.72,tint],[1,'transparent']]);for(let i=0;i<4;i++){let sum=0,n=0;c.beginPath();for(const q of columns){let x=q.x,y=q.y,w=q.width,h=q.height,alpha=q.alpha;if(raw){const v=clamp(q.level||0);w=q.w??q.width;h=q.h??q.height;if(!v||!(w>0&&h>0))continue;alpha=gain*v*clamp(q.alpha);x+=w*.16;y+=h*.12;w*=.68;h*=.76;}if(Math.min(3,Math.floor(alpha/gain*4))!==i)continue;c.rect(x,y,w,h);sum+=alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}}finally{c.restore();}}
function trace(){const log=[],c={log};for(const k of ["save","restore","beginPath","moveTo","lineTo","stroke","rect","fill","closePath"])c[k]=(...v)=>log.push([k,...v]);const g={addColorStop:(...v)=>log.push(["stop",...v])};for(const k of ["strokeStyle","fillStyle","lineWidth","globalAlpha","globalCompositeOperation"])Object.defineProperty(c,k,{set:v=>log.push([k,v===g?"gradient":v])});c.createLinearGradient=(...v)=>{log.push(["gradient",...v]);return g;};return c;}
function run(M,Old){let count=0;const reads={};for(let j=0;j<200;j++){const bars=Array.from({length:j%130},(_,i)=>({x:i*2,base:100+i%2,y:100-Math.max(0,Math.sin(i+j)*40),width:1+i*.02,height:Math.max(0,Math.sin(i+j)*40),level:Math.abs(Math.sin(i+j)),a:j%7===0?0:Math.sin(i+j)*40})),cells=bars.map((b,i)=>({x:b.x,y:b.y,w:i%2?b.width:0,width:b.width,h:b.height,height:b.height,level:b.level,alpha:.2+i*.001})),pcm=Array.from({length:j%120},(_,i)=>Math.sin(i+j)*1.4);const cases=[["radioDisplayBarsInk",[bars,40]],["radioDisplayCellsInk",[bars,40,cells]],["radioDisplayGlowInk",[bars]],["avatarWingFacetInk",[bars,pcm,100]],["localGlassInk",[cells,100,40,"#abc",.16,true]],["localGlassInk",[cells,100,40,"#abc",.16,false]]];for(const [n,args] of cases){const x=trace(),y=trace();Old[n](x,...args);M[n](y,...args);if(x.log.length!==y.log.length)throw Error(n+" length "+j);for(let k=0;k<x.log.length;k++){const A=x.log[k],B=y.log[k];if(A.length!==B.length||A.some((v,i)=>!Object.is(v,B[i])))throw Error(n+" "+j+" "+k+" "+JSON.stringify([A,B]));count+=A.length;}}}
for(const [n,field] of [["radioDisplayBarsInk","height"],["radioDisplayCellsInk","alpha"],["radioDisplayGlowInk","level"],["avatarWingFacetInk","a"],["localGlassInk","level"]]){const totals=[];for(const mod of [Old,M]){let hits=0;const items=Array.from({length:120},(_,i)=>{const q={x:i*2,y:30,width:2,height:1+i%40,base:100,a:1+i%20,alpha:.1+i%8*.03,level:.2+i%10*.07};const v=q[field];Object.defineProperty(q,field,{get(){hits++;return v;}});return q;});const args=n==="radioDisplayBarsInk"?[items,40]:n==="radioDisplayCellsInk"?[[],40,items]:n==="radioDisplayGlowInk"?[items]:n==="avatarWingFacetInk"?[items,Array(120).fill(.5),100]:[items,100,40,"#abc",.16,true];mod[n](trace(),...args);totals.push(hits);}if(totals[1]>=totals[0])throw Error(n+" no reduction "+totals);reads[n]=totals;}return {count,reads};}
const result=run(M,{radioDisplayBarsInk:old_radioDisplayBarsInk,radioDisplayCellsInk:old_radioDisplayCellsInk,radioDisplayGlowInk:old_radioDisplayGlowInk,avatarWingFacetInk:old_avatarWingFacetInk,localGlassInk:old_localGlassInk});console.log('Stable buckets PASS',result);}
{const M=await import('../web/engine.js');const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error('bucket mismatch');};const test=M.withInkBuckets(8,4,(add)=>{add(3,1,.5);add(0,0,.2);add(5,1,.4);add(2,0,.3);},p=>{const read=()=>{const out=[];for(let b=0;b<4;b++){let ids=[];for(let i=p.head[b];i>=0;i=p.next[i])ids.push(i);out.push([ids,p.count[b],p.sum[b]]);}return out;};const a=read();M.withInkBuckets(3,4,add=>add(1,2,.7),inner=>eq([inner.head[2],inner.sum[2]],[1,.7]));eq(read(),a);return a;});eq(test,[[[0,2],2,.5],[[3,5],2,.9],[[],0,0],[[],0,0]]);try{M.withInkBuckets(4,4,()=>{throw Error('expected');},()=>{});}catch(e){if(e.message!=='expected')throw e;}M.withInkBuckets(2,4,()=>{},p=>eq(Array.from(p.head),Array(12).fill(-1)));}

// Stable one-pass grouping, package 13.3: HUD and Miami.
{const M=await import('../web/engine.js');const TAU=Math.PI*2;const {hudLocalFacets,hudLowerFacets,hudRibJunctions,hudRibJunctionTails,miamiWindowWaterPlan,miamiBuildingReflections}=M;
function old_hudLocalFacetInk(c,mesh,curves,s){const facets=hudLocalFacets(mesh,s);c.save();c.fillStyle='#d9eeff';for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const p of facets){if(Math.min(2,Math.floor(p.alpha/.2448*3))!==bin)continue;const i=p.i,[a,b,q]=curves[8][i],[d,f]=curves[5][i];c.moveTo(...p.top);c.bezierCurveTo(...a,...b,...q);c.lineTo(...mesh[5][i+1]);c.bezierCurveTo(...f,...d,...p.bottom);c.closePath();sum+=p.alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}c.restore();}
function old_hudLowerFacetInk(c,mesh,curves,s){const facets=hudLowerFacets(mesh,s);c.save();c.fillStyle='#9bcdf3';for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const p of facets){if(Math.min(2,Math.floor(p.alpha/.1656*3))!==bin)continue;const i=p.i,[a,b,q]=curves[5][i],[d,f]=curves[2][i];c.moveTo(...p.top);c.bezierCurveTo(...a,...b,...q);c.lineTo(...mesh[2][i+1]);c.bezierCurveTo(...f,...d,...p.bottom);c.closePath();sum+=p.alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}c.restore();}
function old_hudRibJunctionInk(c,mesh,s,u){const points=hudRibJunctions(mesh,s);if(!points.length)return;c.save();c.fillStyle='#eefaff';const r=Math.max(.48,u*.0011);for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const p of points){if(Math.min(2,Math.floor(p.alpha/.3096*3))!==bin)continue;c.moveTo(p.x+r,p.y);c.arc(p.x,p.y,r,0,TAU);sum+=p.alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}c.strokeStyle='#f1f8ff';c.lineWidth=Math.max(.5,u*.0012);const tails=hudRibJunctionTails(mesh,s);for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const p of tails){if(Math.min(2,Math.floor(p.alpha/.2592*3))!==bin)continue;c.moveTo(p.x,p.y);c.lineTo(p.ex,p.ey);sum+=p.alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
function old_miamiWindowWaterInk(c,buildings,w,h,hy,s,t){const p=miamiWindowWaterPlan(buildings,w,h,hy,s,t);c.save();c.beginPath();c.rect(0,hy,w,h-hy);c.clip();c.globalCompositeOperation='screen';c.strokeStyle='#ffe4b6';c.lineWidth=Math.max(.55,Math.min(w,h)*.0012);for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const q of p){if(Math.min(2,Math.floor(q.alpha/.187*3))!==bin)continue;c.moveTo(q.x-q.span,q.y);c.lineTo(q.x+q.span,q.y);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
function old_miamiBuildingReflectionInk(c,buildings,w,h,hy,s,t){c.save();c.beginPath();c.rect(0,hy,w,h-hy);c.clip();c.globalCompositeOperation='screen';c.strokeStyle='#ffd6b7';c.lineWidth=Math.max(.6,Math.min(w,h)*.0017);const reflections=miamiBuildingReflections(buildings,w,h,hy,s,t);for(let bin=0;bin<3;bin++){let n=0,sum=0;c.beginPath();for(const p of reflections){if(Math.min(2,Math.floor(p.alpha/.29*3))!==bin)continue;c.moveTo(p.x-p.span,p.y);c.lineTo(p.x+p.span,p.y);n++;sum+=p.alpha;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
function regression(M,Old){let checks=0;const active=new Set();function recorder(){const calls=[];const c=new Proxy({}, {get(o,k){return (...args)=>calls.push([k,...args]);},set(o,k,v){calls.push(["set",k,v]);return true;}});return {c,calls};}for(let j=0;j<240;j++){const w=[1280,720,1080,864][j%4],h=[720,1280,1080,1080][j%4],hy=h*.6,t=j===239?21600:j*.27;const s={bands:Array.from({length:64},(_,i)=>j%9===0?0:j%5===0?(i%3===0?1:0):Math.abs(Math.sin(i*.27+j)))},mesh=Array.from({length:10},(_,k)=>Array.from({length:64},(_,i)=>[i*w/64,k*h/12+Math.sin(i+j)])),curves=Array.from({length:9},(_,k)=>Array.from({length:63},(_,i)=>[[i+.1,k+.2],[i+.4,k+.5],[i+1,k+.9]])),buildings=Array.from({length:3},(_,k)=>Array.from({length:j%11},(_,i)=>({i,x:i*w/12-w*.03,bw:w/14,bh:h*(.12+k*.04),windows:Array.from({length:1+j%19},(_,p)=>({lit:(p+j)%3!==0,x:i*w/12+p%3*3,y:hy-h*.1+p*2,w:3,h:5}))})));const cases=[["hudLocalFacetInk",[mesh,curves,s]],["hudLowerFacetInk",[mesh,curves,s]],["hudRibJunctionInk",[mesh,s,Math.min(w,h)]],["miamiWindowWaterInk",[buildings,w,h,hy,s,t]],["miamiBuildingReflectionInk",[buildings,w,h,hy,s,t]]];for(const [name,args] of cases){const a=recorder(),b=recorder();Old[name](a.c,...args);M[name](b.c,...args);if(a.calls.length!==b.calls.length)throw Error(name+" length "+j);for(let i=0;i<a.calls.length;i++){if(JSON.stringify(a.calls[i])!==JSON.stringify(b.calls[i]))throw Error(name+" command "+j+"/"+i);checks+=a.calls[i].length;}if(b.calls.some(c=>c[0]==="fill"||c[0]==="stroke"))active.add(name);}}if(active.size!==5)throw Error("inactive "+[...active]);return checks;}
const count=regression(M,{hudLocalFacetInk:old_hudLocalFacetInk,hudLowerFacetInk:old_hudLowerFacetInk,hudRibJunctionInk:old_hudRibJunctionInk,miamiWindowWaterInk:old_miamiWindowWaterInk,miamiBuildingReflectionInk:old_miamiBuildingReflectionInk});console.log('HUD/Miami stable buckets PASS:',count);}

// Package 13.4: stable batches with original command order.
{const M=await import('../web/engine.js');const TAU=Math.PI*2;const {stageWaveAccents,hudCrestLocal,miamiBarBaseInk,miamiLocalPeaks,avatarRingEdgePlan,stageFragmentTrail}=M;
function circle(c,x,y,r,fill,stroke=null,sw=1){if(r<=0)return;c.beginPath();c.arc(x,y,r,0,TAU);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=sw;c.stroke()}}
function old_stageWaveAccentInk(c,points,s,u){const p=stageWaveAccents(points,s);c.save();c.strokeStyle='#ffffff';c.lineWidth=Math.max(.7,u*.0018);for(let bin=0;bin<3;bin++){let n=0,sum=0;c.beginPath();for(const q of p){if(q.alpha<=0||Math.min(2,Math.floor(q.alpha/.48*3))!==bin)continue;c.moveTo(...q.p);c.lineTo(...q.q);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
function old_hudCrestLocalInk(c,crest,curves,s,u){const a=hudCrestLocal(s);c.save();c.strokeStyle='#f8fdff';c.lineWidth=Math.max(.7,u*.0024);for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(let i=0;i<a.length;i++){const v=a[i];if(v<=0||Math.min(2,Math.floor(v/.2592*3))!==bin)continue;c.moveTo(...crest[i]);const [b,d,q]=curves[i];c.bezierCurveTo(...b,...d,...q);sum+=v;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
function old_miamiBaseAndPeakInk(c,bars,u){c.save();c.fillStyle='#fff2e9';const a=miamiBarBaseInk(bars,u);for(let bin=0;bin<4;bin++){let n=0,sum=0;c.beginPath();for(const q of a){if(Math.min(3,Math.floor(q.alpha/.42*4))!==bin)continue;c.rect(q.x,q.y,q.width,q.height);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}for(const p of miamiLocalPeaks(bars,u)){c.globalAlpha=p.alpha;circle(c,p.x,p.y,p.r,'#fff9ec');}c.restore();}
function old_avatarRingEdgeInk(c,cx,cy,segments,u){c.save();c.strokeStyle='#edffff';c.lineWidth=Math.max(.35,u*.00085);const p=avatarRingEdgePlan(segments);for(let bin=0;bin<4;bin++){let n=0,sum=0;c.beginPath();for(const q of p){if(Math.min(3,Math.floor(q.alpha/.208*4))!==bin)continue;c.moveTo(cx+q.r*Math.cos(q.a),cy+q.r*Math.sin(q.a));c.arc(cx,cy,q.r,q.a,q.b);for(const a of [q.edgeLeft?q.a:null,q.edgeRight?q.b:null])if(a!==null){c.moveTo(cx+q.inner*Math.cos(a),cy+q.inner*Math.sin(a));c.lineTo(cx+q.r*Math.cos(a),cy+q.r*Math.sin(a));}n++;sum+=q.alpha;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
function old_stageFragmentInk(c,event,pose,fragments=stageLiveFragments(event,pose)){if(!fragments.length)return;c.save();c.translate(pose.x,pose.y);c.rotate(pose.angle);c.globalCompositeOperation='screen';for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const p of fragments){if(p.alpha<=0||Math.min(2,Math.floor(p.alpha*9))!==bin)continue;c.moveTo(p.x+p.r,p.y);c.arc(p.x,p.y,p.r,0,TAU);sum+=p.alpha;n++;}if(n){c.fillStyle=pose.color;c.globalAlpha=sum/n;c.fill();}}c.strokeStyle=pose.color;c.lineWidth=Math.max(.45,pose.r*.006);for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const p of fragments){if(p.alpha<=0||Math.min(2,Math.floor(p.alpha*9))!==bin)continue;const q=stageFragmentTrail(p);c.moveTo(q.x,q.y);c.lineTo(p.x,p.y);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
function parity(M,Old){let checks=0;const active=new Set();function rec(){const calls=[];const c=new Proxy({}, {get(o,k){return (...args)=>calls.push([k,...args]);},set(o,k,v){calls.push(["set",k,v]);return true;}});return {c,calls};}for(let j=0;j<200;j++){const u=[720,1080,864,720][j%4],s={bands:Array.from({length:64},(_,i)=>j%7===0?0:Math.abs(Math.sin(i+j))),wave:Array.from({length:64},(_,i)=>j%7===0?0:Math.sin(i*.2+j))},points=Array.from({length:64},(_,i)=>[i*u/64,Math.sin(i+j)*u]),curves=Array.from({length:63},(_,i)=>[[i+.1,1],[i+.4,2],[i+1,3]]),bars=Array.from({length:j%120},(_,i)=>({x:i*2,width:2,y:30+Math.sin(i+j)*20,base:90,v:j%7===0?0:Math.abs(Math.sin(i+j))})),segments=bars.map((q,i)=>({a:i*.04,inner:40,outer:45+i%8,alpha:q.v*.32})),frags=bars.map((q,i)=>({x:i-50,y:Math.sin(i+j)*30,r:1+i%5,alpha:q.v*.3})),cases=[["stageWaveAccentInk",[points,s,u]],["hudCrestLocalInk",[points,curves,s,u]],["miamiBaseAndPeakInk",[bars,u]],["avatarRingEdgeInk",[30,30,segments,u]],["stageFragmentInk",[{}, {x:10,y:20,angle:j*.1,color:"#123456",r:u*.1},frags]]];for(const [name,args] of cases){const a=rec(),b=rec();Old[name](a.c,...args);M[name](b.c,...args);if(a.calls.length!==b.calls.length)throw Error(name+" length "+j);for(let i=0;i<a.calls.length;i++){if(JSON.stringify(a.calls[i])!==JSON.stringify(b.calls[i]))throw Error(name+" command "+j+"/"+i);checks+=a.calls[i].length;}if(b.calls.some(c=>c[0]==="fill"||c[0]==="stroke"))active.add(name);}}if(active.size!==5)throw Error("inactive "+[...active]);return checks;}
console.log('Package 13.4 parity PASS:',parity(M,{stageWaveAccentInk:old_stageWaveAccentInk,hudCrestLocalInk:old_hudCrestLocalInk,miamiBaseAndPeakInk:old_miamiBaseAndPeakInk,avatarRingEdgeInk:old_avatarRingEdgeInk,stageFragmentInk:old_stageFragmentInk}));}

{const {readFileSync}=await import('node:fs');const {verifyHandMarkers}=await import('../references/human-animation/dfki/hand-markers.mjs');const result=verifyHandMarkers(readFileSync(new URL('../references/human-animation/dfki/hand-markers-frames-1-600.tsv',import.meta.url),'utf8'));assert.equal(result.frames,600);assert.equal(result.markers,21);console.log('DFKI hand markers PASS',result.checks);}

// Optimization package 13.5: stable grouping of existing numeric records.
{const M=await import('../web/engine.js');const {clamp,withSpectrumLevels}=M;const TAU=Math.PI*2;const miamiCoreScratch=[],miamiFacetScratch=[],stageReflectionScratch=[];
function old_miamiCoreInk(c,bars,u){const size=bars.length*5;let data=miamiCoreScratch.pop();if(!data||data.length<size)data=new Float64Array(size);let count=0;c.save();try{c.fillStyle='#ffffff';for(const b of bars){const v=clamp(b.v||0),alpha=.48*v,height=Math.max(0,b.base-b.y)*(.55+.45*v);if(alpha<=0||height<=0)continue;const i=count++*5;data[i]=b.x+b.width*.28;data[i+1]=b.base-height;data[i+2]=b.width*.44;data[i+3]=height;data[i+4]=alpha;}for(let bin=0;bin<5;bin++){let sum=0,n=0;for(let i=0;i<count*5;i+=5){const a=data[i+4];if(Math.min(4,Math.floor(a/.48*5))!==bin)continue;sum+=a;n++;}if(!n)continue;const opacity=sum/n;c.globalAlpha=opacity;c.beginPath();for(let i=0;i<count*5;i+=5){if(Math.min(4,Math.floor(data[i+4]/.48*5))!==bin)continue;c.rect(data[i],data[i+1],data[i+2],data[i+3]);}c.fill();c.globalAlpha=opacity*.64;c.beginPath();for(let i=0;i<count*5;i+=5){if(Math.min(4,Math.floor(data[i+4]/.48*5))!==bin)continue;c.rect(data[i]+data[i+2]*.18,data[i+1],data[i+2]*.30,data[i+3]*.72);}c.fill();}}finally{try{c.restore();}finally{if(data.length<=4096&&miamiCoreScratch.length<2)miamiCoreScratch.push(data);}}}
function old_miamiWaterFacetInk(c,bars,w,h,hy,t){const size=bars.length*21;let data=miamiFacetScratch.pop();if(!data||data.length<size)data=new Float64Array(size);let count=0;try{const depth=h-hy;if(depth>0)for(let i=0;i<bars.length;i++){const b=bars[i],v=clamp(b.v||0),reach=Math.min(depth*.83,Math.max(0,b.base-b.y)*.49);if(v<=.008||reach<=0)continue;for(let j=0;j<3;j++){const z=(j+1)/4,y=hy+reach*z,x=b.x+b.width*.5+Math.sin(t*1.25+i*.32+j)*Math.min(b.width*.65,w*.003)*z,span=b.width*(.38+.38*z)*Math.sqrt(v),alpha=.18*v*(1-z),k=count++*7;data[k]=x;data[k+1]=y;data[k+2]=span;data[k+3]=Math.max(.25,reach*.026*(1+z));data[k+4]=alpha;data[k+5]=b.f<.5?1:0;data[k+6]=Math.min(3,Math.floor(alpha/.18*4));}}c.save();try{c.beginPath();c.rect(0,hy,w,h-hy);c.clip();c.globalCompositeOperation='screen';for(let warm=0;warm<=1;warm++){c.fillStyle=warm?'#ffd4e6':'#a6edff';for(let bin=0;bin<4;bin++){let n=0,sum=0;c.beginPath();for(let k=0;k<count*7;k+=7){if(data[k+5]!==warm||data[k+6]!==bin)continue;const x=data[k],y=data[k+1],span=data[k+2],thickness=data[k+3];c.moveTo(x-span,y);c.lineTo(x+span,y-thickness);c.lineTo(x+span*.46,y+thickness);c.lineTo(x-span*.75,y+thickness*.65);c.closePath();n++;sum+=data[k+4];}if(n){c.globalAlpha=sum/n;c.fill();}}}}finally{c.restore();}}finally{if(data.length<=8192&&miamiFacetScratch.length<2)miamiFacetScratch.push(data);}}
function old_stageFragmentReflectionInk(c,poses,w,h,hy){c.save();try{for(const [event,p,fragments=stageLiveFragments(event,p)] of poses){let data=stageReflectionScratch.pop();const size=fragments.length*5;if(!data||data.length<size)data=new Float64Array(size);try{let count=0;const d=h-hy,ca=Math.cos(p.angle||0),sa=Math.sin(p.angle||0);if(d>0)for(const q of fragments){if(!(q.alpha>0))continue;const x=p.x+q.x*ca-q.y*sa,y=p.y+q.x*sa+q.y*ca,z=clamp((hy-y)/Math.max(1,hy)),rx=Math.max(.35,q.r*(.65+.6*z)),edge=clamp(Math.min(x,w-x)/rx),alpha=q.alpha*.19*edge*edge*(3-2*edge);if(!(x>=0&&x<=w&&alpha>0))continue;const k=count++*5;data[k]=x;data[k+1]=hy+d*(.10+.63*z);data[k+2]=rx;data[k+3]=Math.max(.25,q.r*.18);data[k+4]=alpha;}c.fillStyle=p.color;for(let bin=0;bin<3;bin++){let n=0,sum=0;c.beginPath();for(let k=0;k<count*5;k+=5){const alpha=data[k+4];if(Math.min(2,Math.floor(alpha/.19*3))!==bin)continue;const x=data[k],y=data[k+1],rx=data[k+2],ry=data[k+3];c.moveTo(x+rx,y);c.ellipse(x,y,rx,ry,0,0,TAU);n++;sum+=alpha;}if(n){c.globalAlpha=sum/n;c.fill();c.globalAlpha=sum/n*.65;c.beginPath();for(let k=0;k<count*5;k+=5){if(Math.min(2,Math.floor(data[k+4]/.19*3))!==bin)continue;const x=data[k],y=data[k+1],rx=data[k+2],ry=data[k+3],angle=.18*Math.min(1,Math.max(.01,ry/rx)),gx=rx*.55,gy=ry*.54;c.moveTo(x+gx*Math.cos(angle),y+gx*Math.sin(angle));c.ellipse(x,y,gx,gy,angle,0,TAU);}c.fill();}}}finally{if(data.length<=8192&&stageReflectionScratch.length<2)stageReflectionScratch.push(data);}}}finally{c.restore();}}
function old_hudTerrainRibInk(c,mesh,s,u){c.save();try{c.strokeStyle='#e4f5ff';c.lineWidth=Math.max(.45,u*.001);withSpectrumLevels(s,{curve:'soft'},64,false,b=>{for(let bin=0;bin<4;bin++){let n=0,sum=0;c.beginPath();for(let i=0;i<64;i++){const v=b[i];if(!(v>0))continue;const alpha=.20*v*(i%2?.65:1);if(Math.min(3,Math.floor(alpha/.20*4))!==bin)continue;c.moveTo(...mesh[2][i]);for(let j=3;j<mesh.length;j++)c.lineTo(...mesh[j][i]);sum+=alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}});}finally{c.restore();}}
function parity(M,Old){let checks=0;const active=new Set();function rec(){const calls=[];const c=new Proxy({}, {get(o,k){return (...args)=>calls.push([k,...args]);},set(o,k,v){calls.push(["set",k,v]);return true;}});return {c,calls};}for(let j=0;j<240;j++){const w=[1280,720,1080,864][j%4],h=[720,1280,1080,1080][j%4],hy=j%13===0?h:h*.60,t=j===239?21600:j*.27;const bars=Array.from({length:j%137},(_,i)=>({x:i*w/137,width:2+i*.025,y:h*.4+Math.sin(i+j)*h*.2,base:h*.52,v:j%7===0?0:j%5===0?(i%3===0?1:0):Math.abs(Math.sin(i+j)),f:i%2?.25:.75}));const frags=bars.map((q,i)=>({x:i*w/137-w*.5,y:Math.sin(i+j)*h*.4,r:1+i%5,alpha:q.v*.8}));const poses=[[{}, {x:w*.5,y:hy*.5,angle:t,color:"#123456"},frags],[{}, {x:w*.2,y:hy*.7,angle:-t,color:"#abcdef"},frags.slice(0,17)]];const s={bands:Array.from({length:64},(_,i)=>j%7===0?0:j%5===0?(i%3===0?1:0):Math.abs(Math.sin(i+j))),energy:.5};const mesh=Array.from({length:3+j%8},(_,k)=>Array.from({length:64},(_,i)=>[i*w/64,k*h/12+Math.sin(i+j)]));const cases=[["miamiCoreInk",[bars,w]],["miamiWaterFacetInk",[bars,w,h,hy,t]],["stageFragmentReflectionInk",[poses,w,h,hy]],["hudTerrainRibInk",[mesh,s,Math.min(w,h)]]];for(const [name,args] of cases){const x=rec(),y=rec();Old[name](x.c,...args);M[name](y.c,...args);if(x.calls.length!==y.calls.length)throw Error(name+" length "+j+" "+x.calls.length+" "+y.calls.length);for(let i=0;i<x.calls.length;i++){const A=x.calls[i],B=y.calls[i];if(A.length!==B.length||A.some((v,k)=>!Object.is(v,B[k])))throw Error(name+" "+j+"/"+i+" "+JSON.stringify([A,B]));checks+=A.length;}if(y.calls.some(q=>q[0]==="fill"||q[0]==="stroke"))active.add(name);}}if(active.size!==4)throw Error("inactive "+[...active]);return checks;}
console.log('Optimization package 13.5 PASS:',parity(M,{miamiCoreInk:old_miamiCoreInk,miamiWaterFacetInk:old_miamiWaterFacetInk,stageFragmentReflectionInk:old_stageFragmentReflectionInk,hudTerrainRibInk:old_hudTerrainRibInk}));}

// O05 stage-two inventory, stable one-pass groups (seven render paths).
{const M=await import('../web/engine.js');const {clamp,withSpectrumLevels}=M;const TAU=Math.PI*2,hudSlopeScratch=[];
function old_stageWaveLobeInk(c,s,w,h,pts){c.save();try{c.globalCompositeOperation='screen';c.strokeStyle='#c9ddff';withSpectrumLevels(s,{curve:'soft'},64,false,bands=>{const u=Math.min(w,h);for(let bin=0;bin<4;bin++){let n=0,sum=0,width=0;c.beginPath();for(let i=0;i<pts.length-1;i++){if(!(i in pts))continue;const v=bands[Math.min(63,Math.floor(i*64/(pts.length-1)))];if(v<=.008)continue;const alpha=.32*v;if(Math.min(3,Math.floor(alpha/.32*4))!==bin)continue;c.moveTo(...pts[i]);c.lineTo(...pts[i+1]);n++;sum+=alpha;width+=Math.max(.6,u*(.0012+.0022*v));}if(n){c.globalAlpha=sum/n;c.lineWidth=width/n;c.stroke();}}});}finally{c.restore();}}
function old_haloCoverDepthInk(c,cx,cy,ir,s){c.save();try{c.globalCompositeOperation='screen';c.fillStyle='#65caff';withSpectrumLevels(s,{curve:'soft'},64,false,levels=>{const inner=ir*1.16;for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(let i=0;i<64;i++){const v=levels[i],alpha=.48*v*.48;if(!(alpha>0)||Math.min(2,Math.floor(alpha/.2304*3))!==bin)continue;const center=i*TAU/64,span=TAU/64*(.28+.55*v)*.68,outer=ir*(1.19+.04*v),a=center-span/2,b=center+span/2;c.moveTo(cx+Math.cos(a)*outer,cy+Math.sin(a)*outer);c.arc(cx,cy,outer,a,b);c.lineTo(cx+Math.cos(b)*inner,cy+Math.sin(b)*inner);c.arc(cx,cy,inner,b,a,true);c.closePath();sum+=alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}});}finally{c.restore();}}
function old_haloCoverBandInk(c,cx,cy,ir,s){c.save();try{c.globalCompositeOperation='screen';c.strokeStyle='#b6f6ff';c.lineWidth=Math.max(.55,ir*.013);withSpectrumLevels(s,{curve:'soft'},64,false,levels=>{for(let bin=0;bin<3;bin++){let n=0,sum=0;c.beginPath();for(let i=0;i<64;i++){const v=levels[i],alpha=.48*v;if(alpha<=0||Math.min(2,Math.floor(alpha/.48*3))!==bin)continue;const span=TAU/64*(.28+.55*v),radius=ir*(1.19+.04*v),a=i*TAU/64-span/2;c.moveTo(cx+Math.cos(a)*radius,cy+Math.sin(a)*radius);c.arc(cx,cy,radius,a,a+span);sum+=alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}});}finally{c.restore();}}
function old_hudMeasuredCrestInk(c,mesh,s,u){c.save();try{c.globalCompositeOperation='screen';c.strokeStyle='#e3f7ff';c.lineWidth=Math.max(.6,u*.0017);withSpectrumLevels(s,{curve:'soft'},64,false,b=>{const a=mesh[0],z=mesh[9];for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(let i=0;i<64;i++){const v=b[i],alpha=.48*v;if(alpha<=0||Math.min(2,Math.floor(alpha/.48*3))!==bin)continue;const base=a[i][1],height=Math.max(0,base-z[i][1]),top=base-height*(.38+.62*Math.sqrt(v));if(base<=top)continue;c.moveTo(a[i][0],base);c.lineTo(a[i][0],top);sum+=alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}});}finally{c.restore();}}
function old_hudMeasuredDiagonalInk(c,mesh,s,h){c.save();try{c.strokeStyle='#c4d8f1';c.lineWidth=Math.max(.45,h*.0008);withSpectrumLevels(s,{curve:'soft'},64,false,b=>{for(let bin=0;bin<3;bin++){let n=0,sum=0;c.beginPath();for(let j=2;j<8;j+=2)for(let i=0;i<62;i+=2){const v=Math.max(b[i],b[i+2]);if(v<=.016)continue;const alpha=.10+.28*v;if(Math.min(2,Math.floor(alpha/.38*3))!==bin)continue;const k=j%4?i:i+2;c.moveTo(...mesh[j][k]);c.lineTo(...mesh[j+1][j%4?i+2:i]);n++;sum+=alpha;}if(n){c.globalAlpha=sum/n;c.stroke();}}});}finally{c.restore();}}
function old_cassetteGlassSpectrumInk(c,s,w,h,source=cassetteWindowSpectrum(s,w,h)){c.save();try{c.globalCompositeOperation='screen';c.fillStyle='#fff0d0';for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const p of source){if(!(p.height>0))continue;const alpha=.38*clamp(p.height/12);if(Math.min(2,Math.floor(alpha/.38*3))!==bin)continue;c.rect(p.x+p.width*.22,p.base-p.height*.55,p.width*.56,p.height*.30);sum+=alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}}finally{c.restore();}}
function old_hudSlopeCellInk(c,mesh,s){const size=Math.max(0,Math.floor((mesh.length-2)/2))*63;let data=hudSlopeScratch.pop();if(!data||data.length<size)data=new Float64Array(size);try{withSpectrumLevels(s,{curve:'soft'},64,false,b=>{let k=0;for(let j=2;j<mesh.length-1;j+=2)for(let i=0;i<63;i++){const v=Math.min(b[i],b[i+1]);if(v<=0){data[k++]=0;continue;}const a=mesh[j][i],z=mesh[j][i+1],dy=Math.abs(z[1]-a[1]),dx=Math.abs(z[0]-a[0]);data[k++]=.10*v*(.35+.65*dy/(dy+dx+1e-9));}c.save();try{c.fillStyle='#d0ecff';for(let bin=0;bin<3;bin++){let n=0,sum=0,k=0;c.beginPath();for(let j=2;j<mesh.length-1;j+=2)for(let i=0;i<63;i++){const alpha=data[k++];if(alpha===0||Math.min(2,Math.floor(alpha/.10*3))!==bin)continue;c.moveTo(...mesh[j][i]);c.lineTo(...mesh[j][i+1]);c.lineTo(...mesh[j+1][i+1]);c.lineTo(...mesh[j+1][i]);c.closePath();n++;sum+=alpha;}if(n){c.globalAlpha=sum/n;c.fill();}}}finally{c.restore();}});}finally{if(data.length<=4096&&hudSlopeScratch.length<2)hudSlopeScratch.push(data);}}
function parity(M,Old){let checks=0;const active=new Set();function rec(){const calls=[];const c=new Proxy({}, {get(o,k){return (...args)=>calls.push([k,...args]);},set(o,k,v){calls.push(["set",k,v]);return true;}});return {c,calls};}for(let j=0;j<240;j++){const w=[1280,720,1080,864][j%4],h=[720,1280,1080,1080][j%4],u=Math.min(w,h),s={bands:Float32Array.from({length:64},(_,i)=>j%7===0?0:j%5===0?(i%3===0?1:0):Math.abs(Math.sin(i+j))),wave:Float32Array.from({length:64},(_,i)=>Math.sin(i+j)),energy:.5};const pts=Array.from({length:j%131},(_,i)=>[i*5,Math.sin(i+j)*30]);const mesh=Array.from({length:10+j%5},(_,k)=>Array.from({length:64},(_,i)=>[i*w/64,(10-k)*h/12+Math.sin(i+j+k)]));const bars=Array.from({length:j%137},(_,i)=>({x:i*4,width:2+i*.02,height:j%7===0?0:Math.max(0,Math.sin(i+j)*40),base:h*.5}));const cases=[["stageWaveLobeInk",[s,w,h,pts]],["haloCoverDepthInk",[w/2,h/2,u*.22,s]],["haloCoverBandInk",[w/2,h/2,u*.22,s]],["hudMeasuredCrestInk",[mesh,s,u]],["hudMeasuredDiagonalInk",[mesh,s,h]],["cassetteGlassSpectrumInk",[s,w,h,bars]],["hudSlopeCellInk",[mesh,s]]];for(const [name,args] of cases){const x=rec(),y=rec();Old[name](x.c,...args);M[name](y.c,...args);if(x.calls.length!==y.calls.length)throw Error(name+" length "+j+" "+x.calls.length+" "+y.calls.length);for(let i=0;i<x.calls.length;i++){const A=x.calls[i],B=y.calls[i];if(A.length!==B.length||A.some((v,k)=>!Object.is(v,B[k])))throw Error(name+" "+j+"/"+i+" "+JSON.stringify([A,B]));checks+=A.length;}if(y.calls.some(q=>q[0]==="fill"||q[0]==="stroke"))active.add(name);}}if(active.size!==7)throw Error("inactive "+[...active]);return checks;}
console.log('O05 seven paths PASS:',parity(M,{stageWaveLobeInk:old_stageWaveLobeInk,haloCoverDepthInk:old_haloCoverDepthInk,haloCoverBandInk:old_haloCoverBandInk,hudMeasuredCrestInk:old_hudMeasuredCrestInk,hudMeasuredDiagonalInk:old_hudMeasuredDiagonalInk,cassetteGlassSpectrumInk:old_cassetteGlassSpectrumInk,hudSlopeCellInk:old_hudSlopeCellInk}));}

// O05 final twelve listed repeated-bin render paths, exact Canvas command parity.
{const M=await import('../web/engine.js');const {withHaloWaveGeometry,hudLocalRibLight,miamiMirrorWavePlan,miamiReflectionCrest,avatarRingSegments,avatarRingCap,avatarWingInnerRuns,avatarWingSurface,avatarWingCenterFromSurface,avatarWingPeaks,glitchPeakLocalTrace,glitchPeakSpectralHalo,glitchWavePeaks,glitchPeakShoulder,glitchPeakCore,clubDisplayPlan,clubCellCore,clubTipOpacity,withCassetteCoreGeometry}=M;const TAU=Math.PI*2;function rect(c,x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h);}
function old_haloWaveInk(c,cx,cy,ir,s){withHaloWaveGeometry(s,ir,(p,active)=>{if(!active)return;c.save();c.globalCompositeOperation='screen';c.strokeStyle='#d7faff';c.lineWidth=Math.max(.5,ir*.012);for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(let i=0;i<64;i++){const a=i*3,b=((i+1)%64)*3,alpha=Math.max(p[a+2],p[b+2]);if(alpha<=0||Math.min(2,Math.floor(alpha/.32*3))!==bin)continue;c.moveTo(cx+p[a],cy+p[a+1]);c.lineTo(cx+p[b],cy+p[b+1]);sum+=alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();});}
function old_hudLocalRibInk(c,mesh,s,u){const levels=hudLocalRibLight(s);c.save();c.strokeStyle='#f2f9ff';c.lineWidth=Math.max(.6,u*.0011);for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(let i=0;i<64;i++){const v=levels[i];if(v<=0||Math.min(2,Math.floor(v/.36*3))!==bin)continue;const a=mesh[3][i],b=mesh[9][i];if(Math.abs(a[1]-b[1])<.1)continue;c.moveTo(...a);c.lineTo(...b);sum+=v;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
function old_miamiBarMirrorInk(c,bars,w,h,hy,t){c.save();c.beginPath();c.rect(0,hy,w,h-hy);c.clip();c.globalCompositeOperation='screen';const p=miamiMirrorWavePlan(bars,w,h,hy,t);for(const warm of [true,false])for(let bin=0;bin<3;bin++){let n=0,sum=0;c.beginPath();for(const q of p){if(q.warm!==warm||Math.min(2,Math.floor(q.alpha/.22*3))!==bin)continue;c.moveTo(q.x-q.width/2,q.y);c.lineTo(q.x+q.width/2,q.y);c.lineTo(q.x+q.width*q.taper/2+q.shear,q.y+q.height);c.lineTo(q.x-q.width*q.taper/2+q.shear,q.y+q.height);c.closePath();n++;sum+=q.alpha;}if(n){c.globalAlpha=sum/n;c.fillStyle=warm?'#f7a1c9':'#9deaff';c.fill();}}c.strokeStyle='#e1f4ff';c.lineWidth=Math.max(.35,Math.min(w,h)*.0007);const crests=p.map(q=>miamiReflectionCrest(q,t));for(let bin=0;bin<3;bin++){let n=0,sum=0;c.beginPath();for(const z of crests){if(Math.min(2,Math.floor(z.alpha/.15*3))!==bin||z.alpha<=0)continue;c.moveTo(z.x-z.span,z.y);c.lineTo(z.x+z.span,z.y);n++;sum+=z.alpha;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
function old_avatarRingInk(c,cx,cy,r,s,u,p=avatarRingSegments(s,r)){c.save();c.globalCompositeOperation='screen';c.strokeStyle='#bcf7ff';c.lineWidth=Math.max(.55,u*.0011);for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const q of p){if(q.alpha<=0||Math.min(2,Math.floor(q.alpha/.32*3))!==bin)continue;const x=Math.cos(q.a),y=Math.sin(q.a);c.moveTo(cx+x*q.inner,cy+y*q.inner);c.lineTo(cx+x*q.outer,cy+y*q.outer);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const q of p){if(q.alpha<=0||Math.min(2,Math.floor(q.alpha/.32*3))!==bin)continue;const a=avatarRingCap(q);c.moveTo(cx+Math.cos(a.start)*a.r,cy+Math.sin(a.start)*a.r);c.arc(cx,cy,a.r,a.start,a.end);sum+=a.alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
function old_avatarWingInnerInk(c,bars,s,cy){const runs=avatarWingInnerRuns(bars,s);c.save();c.globalCompositeOperation='screen';c.fillStyle='#59edff';for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const q of runs){if(Math.min(2,Math.floor(q.alpha/.2262*3))!==bin)continue;c.moveTo(q.x,cy-q.a);c.lineTo(q.ex,cy-q.b);c.lineTo(q.ex,cy+q.b);c.lineTo(q.x,cy+q.a);c.closePath();sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}c.restore();}
function old_avatarWingSurfaceInk(c,bars,pcm,cy,u){const p=avatarWingSurface(bars,pcm);c.save();c.strokeStyle='#c7fbff';c.lineWidth=Math.max(.55,u*.0012);for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const q of p){if(q.alpha<=0||Math.min(2,Math.floor(q.alpha/.33*3))!==bin)continue;const span=(q.bottom-q.top)*.15;c.moveTo(q.x,cy+q.core-span);c.lineTo(q.x,cy+q.core+span);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}const seg=avatarWingCenterFromSurface(bars,p);for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const q of seg){if(Math.min(2,Math.floor(q.alpha/.22*3))!==bin)continue;c.moveTo(q.a[0],cy+q.a[1]);c.lineTo(q.b[0],cy+q.b[1]);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
function old_avatarWingPeakInk(c,bars,s,cy,u){const p=avatarWingPeaks(bars,s,u);c.save();c.globalCompositeOperation='screen';c.fillStyle='#f4ffff';for(let bin=0;bin<3;bin++){let n=0,sum=0;c.beginPath();for(const q of p){if(Math.min(2,Math.floor(q.alpha/.62*3))!==bin)continue;for(const sign of [-1,1]){c.moveTo(q.x+q.r,cy+sign*q.y);c.arc(q.x,cy+sign*q.y,q.r,0,TAU);}n++;sum+=q.alpha;}if(n){c.globalAlpha=sum/n;c.fill();}}c.restore();}
function old_glitchPeakLocalInk(c,pts,s,u){const p=glitchPeakLocalTrace(pts,s);c.save();c.strokeStyle='#ffffff';c.lineWidth=Math.max(.6,u*.009);for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const q of p){if(q.alpha<=0||Math.min(2,Math.floor(q.alpha/.37*3))!==bin)continue;c.moveTo(...q.p);c.lineTo(...q.q);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
function old_glitchPeakHaloInk(c,peaks){const p=glitchPeakSpectralHalo(peaks);c.save();c.globalCompositeOperation='screen';c.fillStyle='#7f9fff';for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const q of p){if(Math.min(2,Math.floor(q.alpha/.1488*3))!==bin)continue;c.moveTo(q.x+q.rx*Math.cos(q.angle),q.y+q.rx*Math.sin(q.angle));c.ellipse(q.x,q.y,q.rx,q.ry,q.angle,0,TAU);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}c.restore();}
function old_glitchPeakInk(c,pts,s,u){const peaks=glitchWavePeaks(pts,s,u);if(!peaks.length)return;old_glitchPeakHaloInk(c,peaks);c.save();c.globalCompositeOperation='screen';c.fillStyle='#e9f6ff';for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const p of peaks){if(Math.min(2,Math.floor(p.alpha/.48*3))!==bin)continue;c.moveTo(p.x+p.r,p.y);c.arc(p.x,p.y,p.r,0,TAU);sum+=p.alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}c.fillStyle='#b6dfff';for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const p of peaks){if(Math.min(2,Math.floor(p.alpha/.48*3))!==bin)continue;const q=glitchPeakShoulder(p),a=p.angle||0;c.moveTo(p.x+q.rx*Math.cos(a),p.y+q.rx*Math.sin(a));c.ellipse(p.x,p.y,q.rx,q.ry,a,0,TAU);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}c.fillStyle='#ffffff';for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const p of peaks){if(Math.min(2,Math.floor(p.alpha/.48*3))!==bin)continue;const q=glitchPeakCore(p);c.moveTo(p.x+q.r,p.y);c.arc(p.x,p.y,q.r,0,TAU);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}c.restore();}
function old_clubDisplayInk(c,bars,max,cells=clubDisplayPlan(bars,max)){c.save();for(const tone of [0,1]){c.fillStyle=tone===0?'#d83f77':'#8a274d';c.beginPath();for(const q of cells)if(q.tone===tone&&q.alpha===1)c.rect(q.x,q.y,q.w,q.h);c.fill();for(const q of cells)if(q.tone===tone&&q.alpha<1){c.globalAlpha=q.alpha;c.fillRect(q.x,q.y,q.w,q.h);}c.globalAlpha=1;}c.fillStyle='#ffc1d9';for(let bin=0;bin<4;bin++){let sum=0,n=0;c.beginPath();for(const q of cells){if(q.coreAlpha<=0||Math.min(3,Math.floor(q.coreAlpha/.25*4))!==bin)continue;const k=clubCellCore(q);c.rect(k.x,k.y,k.w,k.h);sum+=q.coreAlpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}for(const b of bars){const tip=clubTipOpacity(b.v,b.height);if(tip>0){c.globalAlpha=tip;rect(c,b.x,b.y,b.width,Math.min(.9,b.height),'#ffc1d9');}}c.restore();}
function old_cassetteWindowColorInk(c,bars){c.save();c.globalCompositeOperation='screen';c.fillStyle='#fff5d2';withCassetteCoreGeometry(bars,(cores,count)=>{for(let bin=0;bin<4;bin++){let n=0,sum=0;c.beginPath();for(let i=0;i<count*6;i+=6){const alpha=cores[i+5];if(Math.min(3,Math.floor(alpha/.4*4))!==bin)continue;const x=cores[i],y=cores[i+1],w=cores[i+2],h=cores[i+3],bottom=cores[i+4],mid=x+w/2;c.moveTo(x,y);c.lineTo(x+w,y);c.lineTo(mid+bottom/2,y+h);c.lineTo(mid-bottom/2,y+h);c.closePath();sum+=alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();c.globalAlpha=sum/n*.60;c.beginPath();for(let i=0;i<count*6;i+=6){if(Math.min(3,Math.floor(cores[i+5]/.4*4))!==bin)continue;const x=cores[i],y=cores[i+1],w=cores[i+2],h=cores[i+3];c.rect(x+w*.38,y+h*.08,w*.24,h*.58);}c.fill();}}});c.restore();}
function parity(M,Old){let checks=0;const active=new Set();function rec(){const calls=[];const c=new Proxy({}, {get(o,k){return (...args)=>calls.push([k,...args]);},set(o,k,v){calls.push(["set",k,v]);return true;}});return {c,calls};}for(let j=0;j<220;j++){const w=[1280,720,1080,864][j%4],h=[720,1280,1080,1080][j%4],u=Math.min(w,h),hy=j%13===0?h:h*.6,t=j===219?21600:j*.21;const s={bands:Float32Array.from({length:64},(_,i)=>j%7===0?0:j%5===0?(i%3===0?1:0):Math.abs(Math.sin(i+j))),wave:Float32Array.from({length:64},(_,i)=>j%7===0?0:Math.sin(i+j)),energy:.5};const pts=Array.from({length:j%129},(_,i)=>[i*5,Math.sin(i+j)*30]);const mesh=Array.from({length:10},(_,k)=>Array.from({length:64},(_,i)=>[i*w/64,(10-k)*h/12+Math.sin(i+j+k)]));const bars=Array.from({length:j%137},(_,i)=>({x:i*4,width:2+i*.02,height:j%7===0?0:Math.max(0,Math.sin(i+j)*40),y:h*.4+Math.sin(i+j)*20,base:h*.6,v:j%7===0?0:Math.abs(Math.sin(i+j)),a:j%7===0?0:Math.max(0,Math.sin(i+j)*40),f:i/137}));const segments=bars.map((q,i)=>({a:i*.04,inner:40,outer:45+i%8,alpha:q.v*.32}));const cells=bars.map((b,i)=>({x:b.x,y:b.y,w:b.width,h:b.height,tone:i%2,alpha:i%3?1:.5,coreAlpha:b.v*.25}));const pcm=bars.map((_,i)=>Math.sin(i+j));const peaks=bars.map(b=>({x:b.x,y:b.y,r:Math.max(1,b.height*.1),alpha:b.v*.48,angle:j*.05}));const cases=[["haloWaveInk",[w/2,h/2,u*.22,s]],["hudLocalRibInk",[mesh,s,u]],["miamiBarMirrorInk",[bars,w,h,hy,t]],["avatarRingInk",[w/2,h/2,u*.22,s,u,segments]],["avatarWingInnerInk",[bars,s,h*.5]],["avatarWingSurfaceInk",[bars,pcm,h*.5,u]],["avatarWingPeakInk",[bars,s,h*.5,u]],["glitchPeakLocalInk",[pts,s,u]],["glitchPeakHaloInk",[peaks]],["glitchPeakInk",[pts,s,u]],["clubDisplayInk",[bars,40,cells]],["cassetteWindowColorInk",[bars]]];for(const [name,args] of cases){const x=rec(),y=rec();Old[name](x.c,...args);M[name](y.c,...args);if(x.calls.length!==y.calls.length)throw Error(name+" length "+j+" "+x.calls.length+" "+y.calls.length);for(let i=0;i<x.calls.length;i++){const A=x.calls[i],B=y.calls[i];if(A.length!==B.length||A.some((v,k)=>!Object.is(v,B[k])))throw Error(name+" "+j+"/"+i+" "+JSON.stringify([A,B]));checks+=A.length;}if(y.calls.some(q=>q[0]==="fill"||q[0]==="stroke"))active.add(name);}}if(active.size!==12)throw Error("inactive "+[...active]);return checks;}
console.log('O05 twelve paths PASS:',parity(M,{haloWaveInk:old_haloWaveInk,hudLocalRibInk:old_hudLocalRibInk,miamiBarMirrorInk:old_miamiBarMirrorInk,avatarRingInk:old_avatarRingInk,avatarWingInnerInk:old_avatarWingInnerInk,avatarWingSurfaceInk:old_avatarWingSurfaceInk,avatarWingPeakInk:old_avatarWingPeakInk,glitchPeakLocalInk:old_glitchPeakLocalInk,glitchPeakHaloInk:old_glitchPeakHaloInk,glitchPeakInk:old_glitchPeakInk,clubDisplayInk:old_clubDisplayInk,cassetteWindowColorInk:old_cassetteWindowColorInk}));}

// O05 final coverage: exact Canvas command order for six additional grouped paths.
{const M=await import('../web/engine.js');
function run(M){const {stageDustOptics,withSpectrumLevels,clamp,avatarWingLight,avatarLocalWingTips,avatarMeasuredPcmEdges,avatarPcmNodes,glitchChromaticEdges,glitchChromaticTrace,violetOrbitTickGeometry,violetOrbitLayout,violetOrbitLiveSpectrum}=M,TAU=Math.PI*2;
function stageBeamDust(c,l,u,t,s){const dust=stageDustOptics(l,u,t,s.high);c.save();c.globalCompositeOperation='screen';for(const kind of [0,1,2]){c.fillStyle=kind===0?'#e9e6df':'#ffffff';c.strokeStyle='#e9e6df';c.lineWidth=Math.max(.35,u*.00065);for(let bin=0;bin<4;bin++){let sum=0,n=0;c.beginPath();for(const p of dust){const a=kind===0?p.alpha:kind===1?p.core.alpha:p.trailAlpha;if(a<=0||Math.min(3,Math.floor(a*4))!==bin)continue;if(kind===2){c.moveTo(p.x,p.y);c.lineTo(p.ex,p.ey);}else{const r=kind===0?p.r:p.core.r;c.moveTo(p.x+r,p.y);c.arc(p.x,p.y,r,0,TAU);}sum+=a;n++;}if(n){c.globalAlpha=sum/n;if(kind===2)c.stroke();else c.fill();}}}c.restore();}
function haloCoverLight(c,cx,cy,ir,s){c.save();try{c.globalCompositeOperation='screen';withSpectrumLevels(s,{curve:'soft'},64,false,levels=>{const inner=ir*1.055;for(let bin=0;bin<3;bin++){let total=0,n=0;c.beginPath();for(let i=0;i<64;i++){const v=levels[i],alpha=.46*v;if(alpha<=0||Math.min(2,Math.floor(alpha/.46*3))!==bin)continue;const a=i*TAU/64,x=Math.cos(a),y=Math.sin(a),outer=ir*(1.055+.12*v);c.moveTo(cx+x*inner,cy+y*inner);c.lineTo(cx+x*outer,cy+y*outer);total+=alpha;n++;}if(n){c.globalAlpha=total/n;c.strokeStyle='#d8f9ff';c.lineWidth=Math.max(.6,ir*.016);c.stroke();}}c.fillStyle='#f8ffff';for(let bin=0;bin<3;bin++){let n=0,sum=0;c.beginPath();for(let i=0;i<64;i++){const v=levels[i],alpha=.46*v;if(alpha<=0||Math.min(2,Math.floor(alpha/.46*3))!==bin)continue;const a=i*TAU/64,outer=ir*(1.055+.12*v),size=Math.max(.35,(outer-inner)*.10),x=cx+Math.cos(a)*outer,y=cy+Math.sin(a)*outer;c.moveTo(x+size,y);c.arc(x,y,size,0,TAU);sum+=alpha*.72*clamp(alpha/.46);n++;}if(n){c.globalAlpha=sum/n;c.fill();}}});}finally{c.restore();}}
function avatarWingOptics(c,side,cy,r,u,bars,s){const colors=['#3bd8ef','#a8faff','#f2fdff'],a=avatarWingLight(s);c.save();c.globalCompositeOperation='screen';for(let group=0;group<3;group++){if(a[group]<=0)continue;c.globalAlpha=a[group];c.strokeStyle=colors[group];c.lineWidth=Math.max(.7,u*.0018);c.beginPath();for(let i=group* Math.floor(bars.length/3);i<(group===2?bars.length:(group+1)*Math.floor(bars.length/3));i++){const b=bars[i];if(b.a<=0)continue;const tip=Math.min(u*.006,b.a*.13);c.moveTo(b.x,cy-b.a);c.lineTo(b.x,cy-b.a-tip);c.moveTo(b.x,cy+b.a);c.lineTo(b.x,cy+b.a+tip);}c.stroke();}const tips=avatarLocalWingTips(bars,s,u);c.strokeStyle='#efffff';c.lineWidth=Math.max(.55,u*.0012);for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const p of tips){if(p.span<=0||Math.min(2,Math.floor(p.alpha/.58*3))!==bin)continue;c.moveTo(p.x,cy-p.a);c.lineTo(p.x,cy-p.a-p.span);c.moveTo(p.x,cy+p.a);c.lineTo(p.x,cy+p.a+p.span);sum+=p.alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
function avatarPcmCore(c,bars,pcm,cy,u){const p=avatarMeasuredPcmEdges(bars,pcm,u);c.save();c.strokeStyle='#f5ffff';c.lineWidth=Math.max(.5,u*.0015);for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const q of p){if(q.alpha<=0||Math.min(2,Math.floor(q.alpha/.46*3))!==bin)continue;c.moveTo(q.x,cy+q.y);c.lineTo(q.ex,cy+q.ey);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}const nodes=avatarPcmNodes(bars,pcm,u);c.fillStyle='#ffffff';for(let bin=0;bin<3;bin++){let n=0,sum=0;c.beginPath();for(const q of nodes){if(Math.min(2,Math.floor(q.alpha/.55*3))!==bin)continue;c.moveTo(q.x+q.r,cy+q.y);c.arc(q.x,cy+q.y,q.r,0,TAU);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}c.restore();}
function glitchColorTrace(c,pts,s,h,u,t){const p=glitchChromaticEdges(glitchChromaticTrace(pts,s,h,t));if(!p.some(v=>v.power>0))return;c.save();c.globalCompositeOperation='screen';c.lineWidth=Math.max(.6,u*.0022);for(const side of [-1,1]){c.strokeStyle=side<0?'#8ce4ff':'#ff83bd';for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const q of p){const v=clamp(q.power/(h*.007));if(v<=0||Math.min(2,Math.floor(v*3))!==bin)continue;c.moveTo(q.a.x,q.a.y+side*q.a.d);c.lineTo(q.b.x,q.b.y+side*q.b.d);sum+=v;n++;}if(n){c.globalAlpha=.45*sum/n;c.stroke();}}}c.restore();}
function violetOrbitTickInk(c,l,d){const k=l.k;
 const strokes=violetOrbitTickGeometry(l,d);
 for(let group=0;group<3;group++)for(let bin=0;bin<4;bin++){
  c.save();c.beginPath();let count=0;
  for(const q of strokes){if(q.group!==group||q.bin!==bin||q.level<=.001)continue;
   c.moveTo(...q.start);c.lineTo(...q.end);count++;
  }
  if(count){c.globalAlpha*=.32+.68*(bin+.5)/4;
   c.strokeStyle=group===0?'rgba(193,240,255,.95)':group===1?'rgba(237,193,255,.72)':'rgba(236,113,248,.74)';
   c.lineWidth=(group===0?2.4:1.55)*k;c.shadowColor=group===0?'#91d9ff':'#d344e8';c.shadowBlur=(group===0?5:3)*k;c.stroke();}
  c.restore();
 }
}

const old={stageBeamDust,haloCoverLight,avatarWingOptics,avatarPcmCore,glitchColorTrace,violetOrbitTickInk};
let cases=0,values=0;const ctx=()=>{const log=[],state={globalAlpha:1},stack=[];const c=new Proxy(state,{get(o,k){if(k==='save')return()=>{stack.push({...o});log.push(['save']);};if(k==='restore')return()=>{const p=stack.pop();for(const key of Object.keys(o))delete o[key];Object.assign(o,p);log.push(['restore']);};if(k in o)return o[k];return(...a)=>log.push([k,...a]);},set(o,k,v){o[k]=v;log.push(['set',k,v]);return true;}});return {c,log};};
const check=(name,args)=>{const a=ctx(),b=ctx();old[name](a.c,...args);M[name](b.c,...args);if(a.log.length!==b.log.length)throw Error(name+' length '+a.log.length+' '+b.log.length);for(let i=0;i<a.log.length;i++){const x=a.log[i],y=b.log[i];if(x.length!==y.length||x.some((v,j)=>!Object.is(v,y[j])))throw Error(name+' case '+cases+' command '+i+' '+JSON.stringify(x)+' vs '+JSON.stringify(y));values+=x.length;}cases++;};
for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[1080,1350]])for(let j=0;j<16;j++){const u=Math.min(w,h),t=j===15?21600:j*.337,n=[0,1,7,31,64,89,128,180][j%8],bands=Array.from({length:64},(_,i)=>j===0?0:j===1?(i%9===0?.8:0):j===2?1:(Math.sin(i*1.13+j*.73)+1)/2),spec={bands,bass:bands[2],mid:bands[24],high:bands[55],beat:bands[3],onset:bands[9]},bars=Array.from({length:n},(_,i)=>({x:i*w/Math.max(1,n),a:(i%7===0?0:bands[i%64])*h*.1,f:i/Math.max(1,n-1)})),pcm=bars.map((_,i)=>j===0?0:Math.sin(i*.77+j)),pts=bars.map(q=>[q.x,h*.5+q.a]);
check('stageBeamDust',[{x:w*.2,y:h*.1,aimX:w*.7,aimY:h*.8,spread:u*.3,power:j===0?0:.8},u,t,spec]);
check('haloCoverLight',[w*.5,h*.5,u*.2,spec]);
check('avatarWingOptics',[1,h*.5,u*.2,u,bars,spec]);
check('avatarPcmCore',[bars,pcm,h*.5,u]);
check('glitchColorTrace',[pts,spec,h,u,t]);
const l=violetOrbitLayout(w,h),d=violetOrbitLiveSpectrum(spec,t);check('violetOrbitTickInk',[l,d]);}
return {cases,values};}
console.log('O05 additional stable grouping PASS',run(M));}

// O01 static coefficients and O02 allocation-free effect traversal: previous formulas and Canvas command parity.
{const M=await import('../web/engine.js');
function run(M){const {clamp,withSpectrumLevels,clubFloorEdge}=M,TAU=Math.PI*2;
function rnd(i){let v=Math.sin(i*127.1+311.7)*43758.5453;return v-Math.floor(v);}
function stageHash(x,y,seed){let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1442695041);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
function opticalLine(c,ax,ay,bx,by,color,width){c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke();}
function radial(c,x,y,r,col){let g=c.createRadialGradient(x,y,0,x,y,Math.max(1,r));g.addColorStop(0,col);g.addColorStop(1,'transparent');return g;}
function rect(c,x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h);}
function glow(c,x,y,r,col){rect(c,x-r,y-r,r*2,r*2,radial(c,x,y,r,col));}
function circle(c,x,y,r,fill,stroke=null,sw=1){if(r<=0)return;c.beginPath();c.arc(x,y,r,0,TAU);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=sw;c.stroke()}}
function stageAirDust(l,u,t,high){
 const v=clamp(high||0),out=[],dx=l.aimX-l.x,dy=l.aimY-l.y,len=Math.hypot(dx,dy)||1;
 for(let i=0;i<24;i++){const z=((rnd(i+174)+t*(.09+.025*(i%4)))%1+1)%1,spread=l.spread*(.12+.8*z),offset=(rnd(i+731)-.5)*spread,fade=Math.sin(Math.PI*z);out.push({x:l.x+dx*z-dy/len*offset,y:l.y+dy*z+dx/len*offset,r:u*(.0007+.0012*rnd(i+315)),alpha:clamp(l.power*fade*(.12+.52*v))});}return out;
}
function clubFloorSpecular(p){const a=clamp(p.level||0),out=[];if(!a)return out;for(let i=0;i<12;i++){const f=(i+1)/13,x=p.tx+(rnd(i+1197)-.5)*p.spread*2.3*f,y=p.ty+(rnd(i+1298)-.5)*p.spread*.50;if(x<0||x>1074||y<clubFloorEdge(x)||y>600)continue;out.push({x,y,length:p.spread*(.07+.17*f),alpha:.28*a*(1-.65*f)});}return out;}
function cassetteDeskGlints(w,h,desk,s,t){const v=clamp(.58*(s.high||0)+.42*(s.mid||0)),out=[];if(!v)return out;for(let i=0;i<12;i++){const phase=t*.73+i*.53,z=.16+.74*rnd(i+813);out.push({x:w*(.43+.53*rnd(i+502)) + Math.sin(phase)*w*.025,y:desk+(h-desk)*z,rx:w*(.003+.011*z),ry:Math.min(w,h)*(.0015+.004*z),alpha:v*(.055+.14*Math.pow(.5+.5*Math.sin(phase),3)),warm:i%2===0});}return out;}
function cassetteDeskSpectrumInk(c,q,w,h,s,t){c.save();try{c.beginPath();c.rect(0,q.desk,w,h-q.desk);c.clip();c.globalCompositeOperation='screen';withSpectrumLevels(s,{curve:'soft'},16,false,levels=>{const width=Math.max(.5,Math.min(w,h)*.0014);for(let i=0;i<16;i++){const v=levels[i],f=(i+1)/17,x=w*(.16+.70*f),z=.18+.57*rnd(i+711),y=q.desk+(h-q.desk)*z,span=w*(.012+.038*z)*Math.sqrt(v),alpha=.25*v*(.65+.35*Math.sin(t*1.13+i*.41)**2);if(!(alpha>0))continue;c.globalAlpha=alpha;c.beginPath();c.moveTo(x-span,y);c.lineTo(x+span,y);c.strokeStyle=i<6?'#ffd2a2':'#b3dfff';c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke();}});}finally{c.restore();}}
function retroHeadlightStreaks(x,y,r,f,t){const v=clamp(f||0),out=[];if(!v)return out;for(let i=0;i<16;i++){const z=(i+1)/17,shift=Math.sin(t*2.7+i*1.3)*r*(2+8*z);out.push({x:x+(12+38*z)*r+shift,y:y+(29+91*z)*r,length:r*(3+22*z)*( .35+.65*rnd(i+76)),alpha:v*(.13-.085*z)});}return out;}
function retroSignalRoadGlints(lamps){const out=[];for(let i=0;i<3;i++){const v=clamp(lamps?.[i]||0);for(let j=0;j<6;j++){const z=(j+1)/7;out.push({i,x:516+(rnd(i*13+j+911)-.5)*z*48,y:435+z*130,length:2+z*16,alpha:.17*v*(1-z)});}}return out;}
function retroSignalRoadInk(c,lamps){const colors=['#ff705b','#ffdc81','#6bffa9'];c.save();try{c.beginPath();c.rect(0,435,1076,169);c.clip();c.globalCompositeOperation='screen';for(let pass=0;pass<3;pass++)for(let i=0;i<3;i++){const v=clamp(lamps?.[i]||0);if(!v)continue;for(let j=0;j<6;j++){const z=(j+1)/7,x=516+(rnd(i*13+j+911)-.5)*z*48,y=435+z*130,length=2+z*16,alpha=.17*v*(1-z);if(alpha<=0)continue;if(pass===0){const depth=1.3+(y-435)*.023;c.globalAlpha=alpha*.53;c.beginPath();c.moveTo(x-length,y);c.lineTo(x+length,y);c.lineTo(x+length*.68,y+depth);c.lineTo(x-length*.68,y+depth);c.closePath();c.fillStyle=colors[i];c.fill();}else if(pass===1){c.globalAlpha=alpha;opticalLine(c,x-length,y,x+length,y,colors[i],.8);}else{const l=length*.38,yy=y+.65;c.globalAlpha=alpha*.65;opticalLine(c,x-l,yy,x+l,yy,'#f4e9db',.55);}}}}finally{c.restore();}}
function retroRoadPatchInk(c,d,t,powers=null){c.save();try{c.beginPath();c.rect(0,435,1076,169);c.clip();c.globalCompositeOperation='screen';const v=clamp(d.flare||0);if(!v&&!(powers?.some(p=>p>0)))return;for(let i=0;i<18;i++){const z=(i+1)/19,x0=590+z*180+(stageHash(i,3,889)-.5)*z*105,y=439+z*155,span=4+z*26,f=clamp((x0-613)/91),local=powers?clamp((1-f)*powers[0]+f*powers[1]):v,x=x0+Math.sin(t*1.35+i)*z*4,depth=1+z*3,alpha=.15*local*(1-z);if(alpha<=0)continue;c.globalAlpha=alpha;c.beginPath();c.moveTo(x-span,y);c.lineTo(x+span,y-depth);c.lineTo(x+span*.62,y+depth);c.lineTo(x-span*.82,y+depth);c.closePath();c.fillStyle='#3aabff';c.fill();}}finally{c.restore();}}
function retroRoadCaustics(x,y,r,f,t){const v=clamp(f||0);if(!v)return [];return Array.from({length:24},(_,i)=>{const z=(i+1)/25,yy=Math.max(435,y+12)+z*142*r,xx=x+(14+54*z)*r+(rnd(i+916)-.5)*r*(12+70*z)+Math.sin(t*1.45+i*.7)*r*3*z;return {x:xx,y:yy,length:r*(3+17*z),alpha:v*.19*(1-z),width:Math.max(.45,r*(.6+z))};}).filter(p=>p.y<604);}
function clubFloorCaustic(p){const v=clamp(p.level||0);if(!v||!(p.spread>0))return [];return Array.from({length:9},(_,i)=>{const z=(i+1)/10,x=p.tx+(rnd(i+2331)-.5)*p.spread*1.4*z,y=p.ty+(rnd(i+2332)-.5)*p.spread*.63*z;return {x,y,rx:p.spread*(.08+.12*z),ry:1+3*z,alpha:.25*v*(1-z)};}).filter(q=>q.x>=0&&q.x<=1074&&q.y>=clubFloorEdge(q.x)&&q.y<=600);}
function clubFloorCausticInk(c,p){c.save();c.globalCompositeOperation='screen';for(const q of clubFloorCaustic(p)){c.save();c.translate(q.x,q.y);c.scale(1,q.ry/q.rx);c.globalAlpha=q.alpha;glow(c,0,0,q.rx,'#f7d8ff');c.restore();}c.restore();}
function cassetteLampReflection(q,w,h,s,t){const v=clamp(s.bass||0),depth=h-q.desk;return Array.from({length:9},(_,i)=>{const z=(i+1)/10,rx=q.lamp.w*(.16+.58*z),ry=Math.min(w,h)*(.0018+.0035*z);return {x:q.lamp.x+Math.sin(t*.82+i*.66)*rx*.22,y:q.desk+depth*z*.84,rx,ry,alpha:(.045+.19*v)*(1-z)};});}
function cassetteLampReflectionInk(c,q,w,h,s,t){c.save();c.beginPath();c.rect(0,q.desk,w,h-q.desk);c.clip();c.globalCompositeOperation='screen';for(const p of cassetteLampReflection(q,w,h,s,t)){c.save();c.translate(p.x,p.y);c.scale(1,p.ry/p.rx);c.globalAlpha=p.alpha;glow(c,0,0,p.rx,'#ffba77');c.restore();}c.restore();}
function retroWetAsphalt(x,y,r,f,t){const a=clamp(f||0);if(!a||!(r>0))return [];return Array.from({length:13},(_,i)=>{const z=(i+1)/14,yy=Math.max(435,y+12)+z*150,xx=x+(22+64*z)*r+(rnd(i+3661)-.5)*r*(25+80*z);return {x:xx,y:yy,rx:r*(5+22*z),ry:r*(1+2*z),alpha:.21*a*(1-z)*(.72+.28*Math.sin(t*1.8+i*.51)**2)};}).filter(p=>p.x>=0&&p.x<=1076&&p.y<604);}
function retroWetAsphaltInk(c,x,y,r,f,t){c.save();c.globalCompositeOperation='screen';for(const p of retroWetAsphalt(x,y,r,f,t)){c.save();c.translate(p.x,p.y);c.scale(1,p.ry/p.rx);c.globalAlpha=p.alpha;glow(c,0,0,p.rx,'#67cfff');c.restore();}c.restore();}
function sunsetSpectralWater(p,s,t,levels=undefined){if(levels===undefined)return withSpectrumLevels(s,{curve:'soft'},12,false,values=>sunsetSpectralWater(p,s,t,values));return Array.from(levels,(v,i)=>{const z=(i+1)/13,phase=t*(.95+.22*z)+i*.83;return {x:p.cx+p.rx*.35*Math.sin(phase),y:p.top+p.depth*z,span:p.rx*(.08+.35*z)*Math.sqrt(v),bend:p.depth*.015*(1+v)*Math.sin(phase),alpha:.23*v*(.65+.35*Math.cos(phase))};}).filter(q=>q.alpha>0);}
function sunsetSpectralWaterInk(c,p,s,t,u,levels){c.save();c.lineWidth=Math.max(.55,u*.0012);c.lineCap='round';c.strokeStyle='#ffe2cd';for(const q of sunsetSpectralWater(p,s,t,levels)){c.globalAlpha=q.alpha;c.beginPath();c.moveTo(q.x-q.span,q.y);c.quadraticCurveTo(q.x,q.y+q.bend,q.x+q.span,q.y);c.stroke();}c.restore();}
function cassetteWindowPeaks(bars,u){return bars.flatMap((b,i)=>{const l=i%40===0?0:(bars[i-1]?.height||0),r=i%40===39?0:(bars[i+1]?.height||0);if(b.height<=0||b.height<l||b.height<=r)return [];return [{x:b.x+b.width/2,y:b.y,r:Math.min(Math.max(.35,b.width*.75),u*.003),alpha:.42*clamp(b.height/(u*.006))}];});}
function cassetteWindowPeaksInk(c,bars,u){c.save();c.globalCompositeOperation='screen';for(const q of cassetteWindowPeaks(bars,u)){c.globalAlpha=q.alpha;circle(c,q.x,q.y,q.r,'#fff5d2');}c.restore();}
const old={stageAirDust,clubFloorSpecular,cassetteDeskGlints,cassetteDeskSpectrumInk,retroHeadlightStreaks,retroSignalRoadGlints,retroSignalRoadInk,retroRoadPatchInk,retroRoadCaustics,clubFloorCaustic,clubFloorCausticInk,cassetteLampReflection,cassetteLampReflectionInk,retroWetAsphalt,retroWetAsphaltInk,sunsetSpectralWater,sunsetSpectralWaterInk,cassetteWindowPeaks,cassetteWindowPeaksInk};let cases=0,values=0;
function equal(a,b,path){if(Array.isArray(a)){if(!Array.isArray(b)||a.length!==b.length)throw Error(path+' length');for(let i=0;i<a.length;i++)equal(a[i],b[i],path+' '+i);return;}if(a&&typeof a==='object'){if(!b||typeof b!=='object')throw Error(path+' object');equal(Object.keys(a),Object.keys(b),path+' keys');for(const k of Object.keys(a))equal(a[k],b[k],path+' '+k);return;}if(!Object.is(a,b))throw Error(path+' '+String(a)+' != '+String(b));values++;}
const ctx=()=>{let log=[],state={globalAlpha:1},stack=[],id=0;const c=new Proxy(state,{get(o,k){if(k==='save')return()=>{stack.push({...o});log.push(['save']);};if(k==='restore')return()=>{const p=stack.pop();for(const key of Object.keys(o))delete o[key];Object.assign(o,p);log.push(['restore']);};if(k==='createRadialGradient')return(...args)=>{const i=++id;log.push([k,i,...args]);return {id:i,addColorStop:(...v)=>log.push(['stop',i,...v])};};if(k in o)return o[k];return(...a)=>log.push([k,...a]);},set(o,k,v){o[k]=v;log.push(['set',k,v&&typeof v==='object'?v.id:v]);return true;}});return {c,log};};
const check=(n,args,ink=false)=>{if(ink){const a=ctx(),b=ctx();old[n](a.c,...args);M[n](b.c,...args);equal(a.log,b.log,n);}else equal(old[n](...args),M[n](...args),n);cases++;};
for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[1080,1350]])for(let j=0;j<20;j++){const u=Math.min(w,h),v=j===0?0:j===1?1:(j%13)/12,t=j===19?21600:j===18?-1:j*.337,bands=Array.from({length:64},(_,i)=>j===0?0:j===1?1:j===2?(i%9===0?.8:0):(Math.sin(i*1.13+j*.73)+1)/2),spec={bands,bass:v,mid:bands[24],high:bands[55],beat:v},p={tx:j%2?250+j*25:20+j*10,ty:490+j*8,spread:j===3?0:20+j*5,level:v},q={desk:h*.7,lamp:{w:w*.2,x:w*.7}},lamps=[v,bands[9],bands[45]],r=j===3?0:.1+j*.13,x=400+j*25,y=430+j*3,water={cx:w*.5,rx:w*.3,top:h*.5,depth:h*.3},levels=j===4?undefined:bands.slice(0,12),bars=Array.from({length:[0,1,40,80,81][j%5]},(_,i)=>({x:i*3,y:100-i,width:2,height:(i%7===0?0:bands[i%64])*h*.1}));
check('stageAirDust',[{x:w*.2,y:h*.1,aimX:w*.7,aimY:h*.8,spread:u*.3,power:v},u,t,spec.high]);check('clubFloorSpecular',[p]);check('cassetteDeskGlints',[w,h,q.desk,spec,t]);check('cassetteDeskSpectrumInk',[q,w,h,spec,t],true);check('retroHeadlightStreaks',[x,y,r,v,t]);check('retroSignalRoadGlints',[lamps]);check('retroSignalRoadInk',[lamps],true);check('retroRoadPatchInk',[{flare:v},t,j%2?null:lamps],true);check('retroRoadCaustics',[x,y,r,v,t]);
check('clubFloorCaustic',[p]);check('clubFloorCausticInk',[p],true);check('cassetteLampReflection',[q,w,h,spec,t]);check('cassetteLampReflectionInk',[q,w,h,spec,t],true);check('retroWetAsphalt',[x,y,r,v,t]);check('retroWetAsphaltInk',[x,y,r,v,t],true);check('sunsetSpectralWater',[water,spec,t,levels]);check('sunsetSpectralWaterInk',[water,spec,t,u,levels],true);check('cassetteWindowPeaks',[bars,u]);check('cassetteWindowPeaksInk',[bars,u],true);}
return {cases,values};}
console.log('O01/O02 static coefficients and direct effect traversal PASS',run(M));}

// O01/O02 exact water geometry and bounded scoped reuse.
{const M=await import('../web/engine.js');
const {prismLayout,darkWatersLayout,clamp}=M;
const prismWaterDepthPlan=Array.from({length:77},(_,i)=>.23*i/76+.77*Math.pow(i/76,1.68));
function prismWaterRows(w,h,t,level=0){
 const {hy}=prismLayout(w,h),depth=h-hy,n=76,rows=[];
 const positions=prismWaterDepthPlan.map(value=>depth*value),sources=positions.map(y=>hy-Math.min(hy-.5,y*(.79+.32*y/depth)));
 for(let i=0;i<n;i++){
  const y0=positions[i],y1=positions[i+1],f=(y0+y1)*.5/depth,sy=sources[i+1],sh=sources[i]-sy;
  const phase=f*62-t*2.15,phase2=f*139+t*3.1,phase3=f*221-t*1.43;
  const wave=.56*Math.sin(phase)+.29*Math.sin(phase2)+.15*Math.sin(phase3);
  const crest=.5+.5*Math.cos(phase+.46*Math.sin(phase2));
  rows.push({y:hy+y0,h:y1-y0,sy,sh,shift:w*(.0004+.024*Math.pow(f,1.12))*wave,spread:1+.08*f,alpha:Math.exp(-1.65*f)*(.37+.61*Math.pow(crest,.82)),blur:.12+f*1.6,f,phase,phase2,phase3});
 }
 return rows;
}
function darkWatersRows(w,h,t){
 const hy=darkWatersLayout(w,h).hy,d=h-hy,n=240,mod=(v,m)=>((v%m)+m)%m,out=[];
 for(let i=0;i<n;i++){
 const y=hy+d*i/n,dy=d/n,f=(i+.5)/n,depth=1/(.16+.84*f),span=w*(.24+1.64*f),sy=mod(512*(.81*depth+t*.033),512),offset=mod(span*(.50+t*.018)-w*.5,span);
 // Near horizon the source footprint covers several world rows: attenuate
 // unresolved high-frequency details instead of allowing flickering stripes.
 const footprint=512*.81*.84/(.16+.84*f)**2/n,alpha=clamp(.14+f*4.8,.14,1);
 out.push({y,dy,sy,span,offset,f,footprint,alpha});
 }return out;
}
let checks=0;function eq(a,b){if(Array.isArray(a)){if(!Array.isArray(b)||a.length!==b.length)throw Error('row count');for(let i=0;i<a.length;i++)eq(a[i],b[i]);return;}if(a&&typeof a==='object'){if(!b||JSON.stringify(Object.keys(a))!==JSON.stringify(Object.keys(b)))throw Error('row shape');for(const k of Object.keys(a))eq(a[k],b[k]);return;}if(!Object.is(a,b))throw Error('row value '+a+' != '+b);checks++;}
for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[1080,1350],[1920,1080],[320,240],[1280,720]])for(let j=0;j<18;j++){const t=j===17?21600:j===16?-1:j*.337;const p=prismWaterRows(w,h,t),q=[];M.withPrismWaterRows(w,h,t,r=>q.push({...r}));eq(p,q);eq(p,M.prismWaterRows(w,h,t));const d=darkWatersRows(w,h,t),e=[];M.visitDarkWatersRows(w,h,t,(y,dy,sy,span,offset,f,footprint,alpha)=>e.push({y,dy,sy,span,offset,f,footprint,alpha}));eq(d,e);eq(d,M.darkWatersRows(w,h,t));const l={x:w*.2,y:h*.1,aimX:w*.7,aimY:h*.8,spread:w*.3,power:j===0?0:j/17};for(const v of [0,.3,1])M.withStageDustOptics(l,Math.min(w,h),t,v,a=>eq(a,M.stageDustOptics(l,Math.min(w,h),t,v)));}
const l={x:10,y:20,aimX:100,aimY:200,spread:70,power:1};M.withStageDustOptics(l,720,1,.9,a=>{const snap=a.map(q=>({...q,core:{...q.core}}));M.withStageDustOptics(l,720,2,.2,b=>{if(a===b)throw Error('nested dust');});eq(a,snap);});try{M.withStageDustOptics(l,720,1,.9,()=>{throw Error('expected');});}catch(e){if(e.message!=='expected')throw e;}M.withStageDustOptics({...l,power:0},720,0,0,a=>eq(a,[]));let first=true;M.withPrismWaterRows(1280,720,0,r=>{if(first){first=false;const snap={...r};M.withPrismWaterRows(720,1280,2,q=>{if(q===r)throw Error('nested prism');});eq(r,snap);}});
console.log('Water and particle reuse PASS',checks);}


// O01/O02: fixed optical geometry and allocation-free reflection traversal.
{const M=await import('../web/engine.js'),{clamp,lakeLayout}=M,TAU=Math.PI*2;
function rnd(i){let v=Math.sin(i*127.1+311.7)*43758.5453;return v-Math.floor(v);}
const cassetteDeskSeed=Array.from({length:12},(_,i)=>[rnd(i+813),rnd(i+502)]);
const lakeReflectionPlan=Array.from({length:60},(_,i)=>{const f=i/60,g=(i+1)/60;return {f,g,gFactor:.98+.42*g,fFactor:.98+.42*f,phaseA:f*23,phaseB:f*79,phaseC:f*51,shift:.00005+.0017*f,alpha:.94-.18*f};});
const retroStreakSeed=Array.from({length:16},(_,i)=>[rnd(i+76)]);
const retroCausticSeed=Array.from({length:24},(_,i)=>[rnd(i+916)]);
function clubConeMesh(p){const a=clamp(p.drive||0),scale=clamp(p.scale||1,.85,1.15),offset=clamp(p.offset||0,-.04,.04);return Array.from({length:24},(_,i)=>{const f=i*TAU/24,r0=.30*scale,r1=Math.min(.73,.66*scale),dx=Math.cos(f),dy=Math.sin(f);return {x:dx*r0,y:dy*r0+offset,ex:dx*r1,ey:dy*r1+offset*.32,alpha:.045+.13*a*(.45+.55*Math.max(0,-dy))};});}
function retroHeadlightLensRays(x,y,r,f){const a=clamp(f||0);return Array.from({length:4},(_,i)=>{const angle=(i+.5)*Math.PI/2,span=r*(4+14*a);return {x:x+Math.cos(angle)*r*3,y:y+Math.sin(angle)*r*3,ex:x+Math.cos(angle)*span,ey:y+Math.sin(angle)*span,alpha:.27*a};});}
function retroRoadReflection(x,y,r,f){const a=clamp(f);return Array.from({length:5},(_,i)=>{const z=(i+1)/5;return {x:x+(18+32*z)*r,y:y+(22+74*z)*r,rx:(14+58*z)*r,ry:(1.4+3.4*z)*r,alpha:a*(.23-.12*z)};});}
function cassetteDeskGlints(w,h,desk,s,t){const v=clamp(.58*(s.high||0)+.42*(s.mid||0)),out=[];if(!v)return out;for(let i=0;i<12;i++){const phase=t*.73+i*.53,z=.16+.74*cassetteDeskSeed[i][0];out.push({x:w*(.43+.53*cassetteDeskSeed[i][1]) + Math.sin(phase)*w*.025,y:desk+(h-desk)*z,rx:w*(.003+.011*z),ry:Math.min(w,h)*(.0015+.004*z),alpha:v*(.055+.14*Math.pow(.5+.5*Math.sin(phase),3)),warm:i%2===0});}return out;}
function lakeReflectionRows(w,h,t){const hy=lakeLayout(w,h).hy,d=h-hy,dy=d/60,out=[];for(const p of lakeReflectionPlan){const y=hy+d*p.f,src=hy-d*p.g*p.gFactor,end=hy-d*p.f*p.fFactor,phase=Math.sin(p.phaseA+t*.94)+.23*Math.sin(p.phaseB-t*1.15);out.push({y,dy,src,sh:end-src,shift:w*p.shift*phase,alpha:p.alpha*(.96+.035*Math.sin(p.phaseC+t*.85)**2)});}return out;}
function retroHeadlightStreaks(x,y,r,f,t){const v=clamp(f||0),out=[];if(!v)return out;for(let i=0;i<16;i++){const z=(i+1)/17,shift=Math.sin(t*2.7+i*1.3)*r*(2+8*z);out.push({x:x+(12+38*z)*r+shift,y:y+(29+91*z)*r,length:r*(3+22*z)*( .35+.65*retroStreakSeed[i][0]),alpha:v*(.13-.085*z)});}return out;}
function retroRoadCaustics(x,y,r,f,t){const v=clamp(f||0);if(!v)return [];return Array.from({length:24},(_,i)=>{const z=(i+1)/25,yy=Math.max(435,y+12)+z*142*r,xx=x+(14+54*z)*r+(retroCausticSeed[i][0]-.5)*r*(12+70*z)+Math.sin(t*1.45+i*.7)*r*3*z;return {x:xx,y:yy,length:r*(3+17*z),alpha:v*.19*(1-z),width:Math.max(.45,r*(.6+z))};}).filter(p=>p.y<604);}
function darkWatersReflectionRows(b,t,sourceHeight=238){
 const n=28,out=[];
 for(let i=0;i<n;i++){const f=i/n,dy=b.h*.42/n,sh=sourceHeight/n,dx=b.w*(.004+.020*f)*Math.sin(i*.61+t*.83);
 out.push({sy:i*sh,sh,y:i*dy,dy,dx,alpha:.84*Math.pow(1-f,1.8)});}
 return out;
}
let checked=0;
function equal(a,b){if(a&&typeof a==='object'){if(!b||typeof b!=='object'||JSON.stringify(Object.keys(a))!==JSON.stringify(Object.keys(b)))throw Error('reflection shape');for(const k of Object.keys(a))equal(a[k],b[k]);return;}if(!Object.is(a,b))throw Error('reflection value '+a+' != '+b);checked++;}
function visitCheck(old,fn,args,keys){const expected=old(...args),actual=[];fn(...args,(...values)=>actual.push(Object.fromEntries(keys.map((k,i)=>[k,values[i]]))));equal(expected,actual);}
for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[1080,1350],[1920,1080],[320,240]])for(let j=0;j<24;j++){
 const t=j===23?21600:j===22?-2:j*.377,v=j===0?0:j===1?1:(j%13)/12,r=j===2?0:j===3?-.2:.1+j*.09,x=400+j*29,y=410+j*7,s={high:v,mid:(j%5)/4},p={drive:v,scale:.75+j*.027,offset:(j-12)*.008},b={w:w*.2,h:h*.16},sh=j===3?1:238;
 equal(clubConeMesh(p),M.clubConeMesh(p));equal(retroHeadlightLensRays(x,y,r,v),M.retroHeadlightLensRays(x,y,r,v));equal(retroRoadReflection(x,y,r,v),M.retroRoadReflection(x,y,r,v));
 visitCheck(cassetteDeskGlints,M.visitCassetteDeskGlints,[w,h,h*.7,s,t],['x','y','rx','ry','alpha','warm']);
 visitCheck(lakeReflectionRows,M.visitLakeReflectionRows,[w,h,t],['y','dy','src','sh','shift','alpha']);
 visitCheck(retroHeadlightStreaks,M.visitRetroHeadlightStreaks,[x,y,r,v,t],['x','y','length','alpha']);
 visitCheck(retroRoadCaustics,M.visitRetroRoadCaustics,[x,y,r,v,t],['x','y','length','alpha','width']);
 visitCheck(darkWatersReflectionRows,M.visitDarkWatersReflectionRows,[b,t,sh],['sy','sh','y','dy','dx','alpha']);
}
console.log('O01/O02 optical plan and reflection visitor PASS',checked);}


// O01/O02: exact sunset motion and streaming Prism tiles.
{const M=await import('../web/engine.js'),{clamp,withSpectrumLevels}=M;
function rnd(i){let v=Math.sin(i*127.1+311.7)*43758.5453;return v-Math.floor(v);}
function stageHash(x,y,seed){let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1442695041);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
function sunsetSeaMotion(t,s,levels=undefined){if(levels===undefined)return withSpectrumLevels(s,{curve:'soft'},24,false,values=>sunsetSeaMotion(t,s,values));return Array.from(levels,(v,i)=>{const f=(i+1)/25,x=180+520*stageHash(i,1,751),y=351+34*f,span=(10+46*f)*(.65+.35*stageHash(i,2,752));return {x:x+Math.sin(t*(.34+.2*f)+i)*16*f,y:y+Math.sin(t*.9+i*.48)*1.5,span,alpha:(.07+.30*v)*(.68+.32*Math.sin(t*.83+i*.78)**2)};});}
function sunsetFarCloudMotion(t,s){return withSpectrumLevels(s,{curve:'soft'},24,false,spectrum=>{const levels=spectrum;return Array.from(levels,(v,i)=>{const x=rnd(83+i*19)*1120-20,y=166+rnd(133+i*17)*146,rx=30+rnd(i+601)*95,ry=4+rnd(i+75)*10,phase=t*(.045+.006*(i%4))+i*.52;return {x:x+12*Math.sin(phase),y:y+1.8*Math.sin(phase*.8),rx,ry,i,stretch:1+.04*v*Math.sin(phase)};});});}
function prismWaterTiles(row,w,t){
 const count=8,nodes=[];
 for(let i=0;i<=count;i++){
  const x=i/count,edge=Math.sin(Math.PI*x);
  const local=.54*Math.sin(x*13+row.phase)+.29*Math.sin(x*31-row.phase2)+.17*Math.sin(x*53+row.phase3);
  const warp=edge*(row.shift/w+.035*Math.pow(row.f,1.18)*local);
  nodes.push({x,src:i===0?0:i===count?1:clamp(x+warp)});
 }
 const out=[];
 for(let i=0;i<count;i++){
  const a=nodes[i],b=nodes[i+1],x=(a.x+b.x)*.5;
  const slope=.5+.5*Math.sin(x*21+row.phase+.38*Math.sin(x*11+row.phase2));
  const crest=.5+.5*Math.cos(x*9-row.phase2);
  out.push({x:a.x*w,w:(b.x-a.x)*w,sx:a.src*w,sw:(b.src-a.src)*w,alpha:clamp(row.alpha*(.66+.30*slope+.20*crest)),shine:Math.pow(crest,3)});
 }
 return out;
}
let checks=0;function eq(a,b){if(a&&typeof a==='object'){if(!b||typeof b!=='object'||JSON.stringify(Object.keys(a))!==JSON.stringify(Object.keys(b)))throw Error('stream shape');for(const k of Object.keys(a))eq(a[k],b[k]);return;}if(!Object.is(a,b))throw Error('stream value '+a+' != '+b);checks++;}
for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[1080,1350],[1920,1080],[320,240]])for(let j=0;j<18;j++){
 const t=j===17?21600:j===16?-2:j*.37,bands=Array.from({length:64},(_,i)=>j===0?0:j===1?1:(Math.sin(i*.31+j)+1)/2),s={bands};
 for(const levels of [undefined,bands.slice(0,24),bands.slice(0,31)])eq(sunsetSeaMotion(t,s,levels),M.sunsetSeaMotion(t,s,levels));
 eq(sunsetFarCloudMotion(t,s),M.sunsetFarCloudMotion(t,s));
 for(const row of M.prismWaterRows(w,h,t)){const actual=[];M.visitPrismWaterTiles(row,w,t,(x,w,sx,sw,alpha,shine)=>actual.push({x,w,sx,sw,alpha,shine}));eq(prismWaterTiles(row,w,t),actual);}
}
console.log('Sunset and Prism streaming PASS',checks);}

// O10: a fresh module isolates the scene preparation cache from earlier renders.
{const M=await import('../web/engine.js?sunset-preparation-regression'),c=new Canvas(1280,720).getContext('2d'),ctl=new AbortController();let ticks=0;
await assert.rejects(M.prepareEnvironmentTextures(c,'sunset',{},ctl.signal,async()=>{if(++ticks===5)ctl.abort();}),/отменена/);
assert.equal(ticks,5);
await M.prepareEnvironmentTextures(c,'sunset',{},null,async()=>{ticks++;});assert.equal(ticks,49);
await M.prepareEnvironmentTextures(c,'sunset',{},null,async()=>{throw Error('unexpected sprite cache miss');});
console.log('Sunset sprite preparation and cancellation PASS');}

 
// O09: compact Chrome DJ geometry preserves the independent public geometry and exact path order.
{const M=await import('../web/engine.js');
function context(){const out=[];return {out,beginPath(){out.push('begin')},rect(...args){out.push(...args)},fill(){out.push('fill')},set fillStyle(v){out.push(v)},set globalAlpha(v){out.push(v)}};}
function reference(c,l,s,t){const rows=M.chromeDjSpectrum(s,t),colors=['#2140ee','#286cff','#94b5ff','#fff6ff'],pts=[[],[],[],[]];for(const r of rows)for(let j=0;j<64;j++){const p=M.chromeDjParticlePoint(r,j,t,l);pts[p.color].push(p);}for(let k=0;k<4;k++){c.beginPath();for(const p of pts[k])c.rect(p.x,p.y,p.size,p.size*.78);c.fillStyle=colors[k];c.globalAlpha=[.89,.94,.94,1][k];c.fill();}for(let layer=0;layer<3;layer++){c.beginPath();for(let i=0;i<780;i++){const p=M.chromeDjSprayPoint(i,layer,t,l,rows[i%64].v);if(p.size>.05)c.rect(p.x,p.y,p.size,p.size);}c.globalAlpha=.43+M.clamp(s.high||0)*.40;c.fillStyle=layer===2?'#b28af5':'#f7efff';c.fill();}c.globalAlpha=1;}
for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[1080,1350]])for(const t of [0,.3,1.8,21600,-2])for(const v of [0,.5,1]){const l={w,h,u:Math.min(w,h),floor:h*.8,cx:w/2},s={bands:Array.from({length:64},(_,i)=>v===.5?(Math.sin(i)+1)/2:v),high:v},a=context(),b=context();reference(a,l,s,t);M.chromeDjParticles(b,l,s,t);assert.deepEqual(a.out,b.out);}
const l={w:1280,h:720,u:720,floor:576,cx:640},s={bands:Array(64).fill(.5),high:.5};const a=context(),b=context();reference(a,l,s,1);const orig=b.rect;let nested=false;b.rect=(...args)=>{if(!nested){nested=true;M.chromeDjParticles(context(),l,s,2);}orig(...args);};M.chromeDjParticles(b,l,s,1);assert.deepEqual(a.out,b.out);
console.log('Chrome DJ compact geometry PASS');}

// O08: bounded parallel worker traversal, ownership and fallback barrier.
{const M=await import('../web/engine.js');let made=0,ended=0,flight=0,max=0;const received=[];
const factory=()=>{made++;return {postMessage(d){flight++;max=Math.max(max,flight);Promise.resolve().then(()=>{flight--;this.onmessage({data:{...d,bitmap:{width:384,height:384,close(){}}}});});},terminate(){ended++;}};};
await M.requestStageAtlasParallel(factory,[[0,0],[0,1],[0,2],[1,0],[1,1]],null,(v,p)=>received.push(v+':'+p));assert.equal(made,2);assert.equal(ended,2);assert.equal(max,2);assert.equal(new Set(received).size,5);
let attempts=0;await assert.rejects(M.requestStageAtlasParallel(()=>{if(++attempts===1)throw Error('worker unavailable');return factory();},[[0,0],[0,1]],null,()=>{}),/worker unavailable/);assert.equal(ended,3);
console.log('Stage parallel workers PASS');}

// O10: electric prewarming cancellation and cache reuse.
{const M=await import('../web/engine.js?electric-preparation-regression'),c=new Canvas(1280,720).getContext('2d'),ctl=new AbortController();let ticks=0;
await assert.rejects(M.prepareEnvironmentTextures(c,'electric',{},ctl.signal,async()=>{if(++ticks===5)ctl.abort();}),/отменена/);
assert.equal(ticks,5);await M.prepareEnvironmentTextures(c,'electric',{},null,async()=>{ticks++;});assert.equal(ticks,85);await M.prepareEnvironmentTextures(c,'electric',{},null,async()=>{throw Error('unexpected metal cache miss');});
console.log('Electric texture preparation PASS');}

// O04/O06: conservative scene-space clipping, disabled for unknown transforms/effects.
{const M=await import('../web/engine.js');
const make=(w,h)=>{const out=[];return {out,canvas:{width:w,height:h},getTransform(){return {a:1,b:0,c:0,d:1,e:0,f:0}},filter:'none',shadowColor:'rgba(0, 0, 0, 0)',globalCompositeOperation:'source-over',beginPath(){out.push('begin')},rect(...args){out.push(args)},fill(){out.push('fill')},set fillStyle(v){out.push(v)},set globalAlpha(v){out.push(v)}};};
let skipped=0;
for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[1080,1350]])for(const t of [-2,0,.3,1.8,21600])for(const v of [0,.5,1]){
 const l={w,h,u:Math.min(w,h),floor:h*.8,cx:w/2},s={bands:Array.from({length:64},(_,i)=>v===.5?(Math.sin(i)+1)/2:v),high:v},a=make(w,h),b=make(w,h),c=make(w,h);
 M.chromeDjParticles(a,l,s,t);M.chromeDjParticles(b,l,s,t,true);c.filter='blur(2px)';M.chromeDjParticles(c,l,s,t,true);assert.deepEqual(a.out,c.out);
 let group=-1;const expected=a.out.filter(p=>{if(p==='begin')group++;if(group<4||!Array.isArray(p))return true;const [x,y,pw,ph]=p,visible=!(x+pw< -2||y+ph< -2||x>w+2||y>h+2);if(!visible)skipped++;return visible;});assert.deepEqual(expected,b.out);
 a.globalCompositeOperation='screen';const [x,y,rw,rh]=M.chromeDjFlareRect(a,w,h,w/2);assert.ok(x<=Math.max(0,w/2-h*.61)&&x+rw>=Math.min(w,w/2+h*.61)&&y<=0&&y+rh>=Math.min(h,h*.92));a.filter='blur(2px)';assert.deepEqual(M.chromeDjFlareRect(a,w,h,w/2),[0,0,w,h]);
}
assert.ok(skipped>0);console.log('Chrome DJ culling and bounded flare PASS',skipped);
}
// O07: same absolute-time spark motion, independent of painter and nested render.
{const M=await import('../web/engine.js');
function rnd(i){let v=Math.sin(i*127.1+311.7)*43758.5453;return v-Math.floor(v);}
function reference(l,t,arc){const {x,y,r,u}=l,out=[];for(let i=0;i<42;i++){const seed=i+2900,a=rnd(seed)*Math.PI*2,phase=((t*(.35+.9*rnd(seed+2))+rnd(seed+3))%1+1)%1,rr=r*(1.04+phase*2.6),xx=x+Math.cos(a)*rr,yy=y+Math.sin(a)*rr,tail=u*(.012+.105*Math.pow(rnd(seed+5),3))*(.4+.6*phase),alpha=(.08+.92*arc)*.74*Math.pow(Math.sin(Math.PI*phase),2)*Math.pow(rnd(seed+7),.6),width=Math.max(.5,u*(.001+.0021*rnd(seed+8)));out.push(xx-Math.cos(a)*tail,yy-Math.sin(a)*tail,xx,yy,alpha,width);}return out;}
for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[1080,1350]])for(const t of [-2,0,.3,1.8,21600])for(const v of [0,.5,1]){const l={x:w/2,y:h/2,r:Math.min(w,h)*.2,u:Math.min(w,h)};M.withElectricSparkMotion(l,t,v,d=>assert.deepEqual(Array.from(d),reference(l,t,v)));}
const l={x:300,y:300,r:120,u:720};M.withElectricSparkMotion(l,1,.5,d=>{const snap=Array.from(d);M.withElectricSparkMotion(l,2,.2,q=>assert.notEqual(d,q));assert.deepEqual(Array.from(d),snap);});console.log('Electric separated motion PASS');
}
// O02: cloud streaming retains independent public records.
{const M=await import('../web/engine.js');for(const t of [-2,0,.3,1.8,21600])for(const v of [0,.5,1]){const s={bands:Array.from({length:64},(_,i)=>v===.5?(Math.sin(i)+1)/2:v)},a=[],b=[];M.visitSunsetFarCloudMotion(t,s,(x,y,rx,ry,i,stretch)=>a.push({x,y,rx,ry,i,stretch}));M.visitSunsetDetailedCloudMotion(t,s,(x,y,rx,ry,seed,stretch,alpha)=>b.push({x,y,rx,ry,seed,stretch,alpha}));assert.deepEqual(a,M.sunsetFarCloudMotion(t,s));assert.deepEqual(b,M.sunsetDetailedCloudMotion(t,s));}console.log('Cloud motion streaming PASS');}

// O03: no expensive blur for empty amber lighting; visible lighting retains the pass.
{const M=await import('../web/engine.js'),c=new Canvas(320,240).getContext('2d');const l={u:240,cx:160,cy:120};let n=0;const orig=c.drawImage.bind(c);c.drawImage=(...args)=>{n++;return orig(...args);};
M.amberTunnelLighting(c,320,240,l,[{drive:0,plane:'side',depth:.9,x:100,y:100}],{bloom:.4});assert.equal(n,0);
M.amberTunnelLighting(c,320,240,l,[{drive:.8,plane:'side',depth:.9,x:100,y:100,width:20,height:30,sign:1}],{bloom:.4});assert.equal(n,1);
console.log('Amber empty blur PASS');}
// O08: validated worker handoff and resource ownership.
{const M=await import('../web/engine.js');let ended=0,closed=0;const bitmap={width:1024,height:514,close(){closed++;}};
const worker=data=>({postMessage(d){assert.equal(d.kind,'dark-water');Promise.resolve().then(()=>this.onmessage({data}));},terminate(){ended++;}});
assert.equal(await M.requestDarkWatersTexture(worker({kind:'dark-water',bitmap}),null),bitmap);
await assert.rejects(M.requestDarkWatersTexture(worker({kind:'wrong',bitmap}),null),/Invalid dark water/);assert.equal(ended,2);assert.equal(closed,1);
const ctl=new AbortController();const w={postMessage(){ctl.abort();Promise.resolve().then(()=>this.onmessage({data:{kind:'dark-water',bitmap}}));},terminate(){ended++;}};await assert.rejects(M.requestDarkWatersTexture(w,ctl.signal),/отменена/);assert.equal(ended,3);assert.equal(closed,2);
console.log('Dark water worker lifecycle PASS');}

 // O01/O02/O07: cached Night Drive rows, streamed fire reflection and separate dust motion.
{const M=await import('../web/engine.js');
 function hash(x,y,seed){let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1442695041);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
 for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[1080,1350]])for(const t of [-2,0,.3,1.8,21600])for(const v of [0,.5,1]){
  const depth=h*.219,expected=[];for(let j=0;j<45;j++){const q=j/45;expected.push([600-(j+1)*600/45,Math.sin(j*.91)*q*2.5,.23*Math.pow(1-q,1.75)*(.57+.43*hash(j,8,1540)),j,depth/45]);}
  const actual=[];M.visitNightDriveReflectionRows(depth,(...args)=>actual.push(args));assert.deepEqual(actual,expected);
  const l={w,h,base:h*.6,amp:h*.4},d={bars:[{flame:v},{flame:0}],start:w*.1,span:w*.8,step:w/48},rows=[];M.visitDigitalFireReflectionRows(l,d,t,(sy0,sy1,y0,y1,x,width,alpha)=>rows.push({sy0,sy1,y0,y1,x,width,alpha}));assert.deepEqual(rows,M.digitalFireReflectionPlan(l,d,t));
  const dust=[];for(let i=0;i<92;i++){const x=150+778*hash(i,1,3241)+14*Math.sin(t*.18+i*1.3),y=18+((hash(i,2,3242)*550-t*(3+5*hash(i,3,3243)))%550+550)%550,r=.42+Math.pow(hash(i,4,3244),5)*12,dist=Math.hypot((x-540)/330,(y-220)/260),light=Math.exp(-dist*dist*1.4),fade=Math.max(0,Math.min(1,Math.min((y-18)/22,(568-y)/22))),alpha=(.028+.24*light+.14*v*light+.20*(1-v)*light)*(.60+.40*Math.sin(t*.37+i)**2)*fade;dust.push(x,y,r,alpha);}
  M.withMysticDustMotion(t,{flame:v,flare:1-v},q=>assert.deepEqual(Array.from(q),dust));
 }
 M.withMysticDustMotion(1,{flame:.5,flare:.5},d=>{const snap=Array.from(d);M.withMysticDustMotion(2,{flame:0,flare:1},q=>assert.notEqual(q,d));assert.deepEqual(Array.from(d),snap);});assert.throws(()=>M.withMysticDustMotion(0,{flame:0,flare:0},()=>{throw Error('dust test');}),/dust test/);
}

 // O01/O02/O04/O10: Night Drive lamp seeds and safe bounds, silver rows and cancellable raster.
{const M=await import('../web/engine.js');
 function hash(x,y,seed){let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1442695041);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
 for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[1080,1350]])for(const side of [-1,1])for(let i=0;i<12;i++){
  const p=[w*(i-2)/8,h*(i-2)/8],rx=w*.1,ry=h*.2,fade=.5,actual=[],expected=[];
  M.visitNightDriveLampReflection(p,rx,ry,fade,i,side,(...args)=>actual.push(args));for(let j=0;j<16;j++){const a=hash(i*17+j,side,1514);expected.push([p[0]+(a-.5)*rx*.95,p[1]+ry*(j/15-.37),Math.max(1,rx*(.25+.57*a)),Math.max(1,ry*.12),fade*(.49-.017*j)]);}assert.deepEqual(actual,expected);
  for(const [x,y,rx,ry] of actual){if(!M.nightDriveLampGlowVisible(x,y,rx,ry,w,h,2))assert.ok(x+rx< -2||y+ry< -2||x-rx>w+2||y-ry>h+2);assert.ok(M.nightDriveLampGlowVisible(x,y,rx,ry,w,h,null));}
 }
 const l={cy:360,ry:90,h:720},bars=Array.from({length:64},(_,i)=>({near:i>=32,x:i*3,height:i,width:5,power:.5})),rows=[];M.visitSilverOrbitReflectionBars(l,bars,(x,y,height,width,alpha)=>rows.push({x,y,height,width,alpha}));assert.deepEqual(rows,M.silverOrbitReflectionBars(l,bars));
 const c=new Canvas(320,240).getContext('2d');let yields=0;await M.prepareEnvironmentTextures(c,'nightDrive',{},null,async()=>{yields++;});const tex=M.buildNightDriveRoadTexture(c).next();assert.ok(tex.done);assert.equal(tex.value.width,512);assert.equal(tex.value.height,256);
 const ctl=new AbortController();ctl.abort();await assert.rejects(M.prepareEnvironmentTextures(c,'nightDrive',{},ctl.signal),/отменена/);
}

 // O01/O02/O04/O07: road sheen, Violet ticks and independent Sunset motion.
{const M=await import('../web/engine.js');
 function hash(x,y,seed){let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1442695041);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
 const logCanvas=()=>{const log=[],stack=[];let state={globalAlpha:1};return new Proxy({}, {get(o,p){if(p==='log')return log;if(p==='save')return ()=>{stack.push({...state});log.push(['save']);};if(p==='restore')return ()=>{state=stack.pop();log.push(['restore']);};if(p in state)return state[p];return (...args)=>log.push([p,...args]);},set(o,p,v){state[p]=v;log.push([p,v]);return true;}});};
 function referenceVioletTickInk(c,l,d){const k=l.k,strokes=M.violetOrbitTickGeometry(l,d);M.withInkBuckets(strokes.length,12,add=>{for(let i=0;i<strokes.length;i++){const q=strokes[i];if(q.level<=.001)continue;add(i,q.group*4+q.bin,0);}},groups=>{for(let group=0;group<3;group++)for(let bin=0;bin<4;bin++){const bucket=group*4+bin;c.save();c.beginPath();for(let i=groups.head[bucket];i>=0;i=groups.next[i]){const q=strokes[i];c.moveTo(...q.start);c.lineTo(...q.end);}if(groups.count[bucket]){c.globalAlpha*=.32+.68*(bin+.5)/4;c.strokeStyle=group===0?'rgba(193,240,255,.95)':group===1?'rgba(237,193,255,.72)':'rgba(236,113,248,.74)';c.lineWidth=(group===0?2.4:1.55)*k;c.shadowColor=group===0?'#91d9ff':'#d344e8';c.shadowBlur=(group===0?5:3)*k;c.stroke();}c.restore();}});}
 function referenceSeaInk(c,w,h,art,srcW,t,s,motion=M.sunsetSeaMotion(t,s)){c.save();c.scale(w/srcW,h/art.height);c.translate(-(art.width-srcW)/2,0);c.scale(art.width/1080,art.height/606);c.beginPath();c.rect(174,351,563,36);c.clip();for(const p of motion){c.globalAlpha=p.alpha;c.strokeStyle='#ffc18a';c.lineWidth=.55+p.span*.014;c.beginPath();c.moveTo(p.x-p.span,p.y);c.quadraticCurveTo(p.x,p.y-1.4,p.x+p.span,p.y);c.stroke();}c.restore();}
 function referenceCrestInk(c,w,h,art,srcW,t,s,crests=M.sunsetSeaCrests(t,s)){c.save();c.scale(w/srcW,h/art.height);c.translate(-(art.width-srcW)/2,0);c.scale(art.width/1080,art.height/606);c.beginPath();c.rect(174,351,563,36);c.clip();c.globalCompositeOperation='screen';for(const p of crests){c.globalAlpha=p.alpha;c.strokeStyle='#fff0be';c.lineWidth=.85;c.beginPath();c.moveTo(p.a,p.y);c.quadraticCurveTo((p.a+p.b)/2,p.y-.9,p.b,p.y);c.stroke();}c.restore();}
 for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[1080,1350]])for(const t of [-2,0,.1,1,3.9,30,21600])for(const v of [0,.001,.3,1]){
  const l={w,h,vx:w*.517,vy:h*.425,f:Math.min(w,h)*.94,eye:1.62},expected=[],actual=[];
  for(const side of [-1,1])for(let k=0;k<22;k++){const z=M.nightDriveTraffic(t,k*.63,side),x=side*(.35+hash(k,side,1532)*5.6),p=M.nightDriveProject(l,x,z.z);if(!p||z.fade<=0)continue;const scale=l.f/z.z,rx=Math.min(w*.16,scale*(.24+.63*hash(k,side,1533))),ry=Math.min(h*.13,scale*(.11+.16*hash(k,side,1534)));if(p[1]>h+ry)continue;expected.push([p[0],p[1],rx,ry,z.fade*.07]);}
  M.visitNightDriveRoadSheen(l,t,(...args)=>actual.push(args));assert.deepEqual(actual,expected);
  for(const [x,y,rx,ry] of actual){if(!M.nightDriveLampGlowVisible(x,y,rx,ry,w,h,2))assert.ok(x+rx< -2||y+ry< -2||x-rx>w+2||y-ry>h+2);assert.ok(M.nightDriveLampGlowVisible(x,y,rx,ry,w,h,null));}
  const q={cx:w*.5,cy:h*.46,k:Math.min(w,h)/720,plane:60,flatten:.433,tilt:-.462},d={phase:t*1.7,levels:Array.from({length:192},(_,i)=>({a:i*Math.PI*2/192+(i%7===0?.01:0),tick:i%4===0?0:v*(i%11)/10}))},a=logCanvas(),b=logCanvas();referenceVioletTickInk(a,q,d);M.violetOrbitTickInk(b,q,d);assert.deepEqual(a.log,b.log);
  const bands=Array.from({length:24},(_,i)=>i%3===0?0:v*(i%11)/10),art={width:1080,height:606},sw=art.height*w/h,motion=M.sunsetSeaMotion(t,null,bands);M.withSunsetSeaMotion(t,bands,(data,n)=>assert.deepEqual(Array.from(data.slice(0,n*4)),motion.flatMap(p=>[p.x,p.y,p.span,p.alpha])));
  const c=logCanvas(),e=logCanvas();referenceSeaInk(c,w,h,art,sw,t,null,motion);referenceCrestInk(c,w,h,art,sw,t,null,M.sunsetSeaCrests(t,null,bands,motion));M.sunsetSeaLayersInk(e,w,h,art,sw,t,bands);assert.deepEqual(c.log,e.log);
 }
 M.withSunsetSeaMotion(1,[1,0],(a,n)=>{const snap=Array.from(a.slice(0,n*4));M.withSunsetSeaMotion(2,[0,1],b=>assert.notEqual(a,b));assert.deepEqual(Array.from(a.slice(0,n*4)),snap);});assert.throws(()=>M.withSunsetSeaMotion(0,[1],()=>{throw Error('expected');}),/expected/);
}

 // O06/O08/O09/O10: local horizon bounds, fog worker, compact rain and fallback wall.
{const M=await import('../web/engine.js');
 function rnd(i){let v=Math.sin(i*127.1+311.7)*43758.5453;return v-Math.floor(v);}
 function referenceRain(w,h,t,rnd){const expected=[],u=Math.min(w,h);for(let i=0;i<330;i++){const f=rnd(i+279),rx=rnd(i+902),ry=rnd(i+215),xx=w*((rx+t*(.003+.004*f))%1),yy=h*((ry+t*(.19+.38*f))%1),len=u*(.018+.054*f);expected.push([xx,yy,xx+u*.0006*f,yy+len,(.035+.14*f)*Math.min(1,yy/(u*.04),(h-yy)/(u*.04)),Math.max(.40,u*.00055*f)]);}return expected;}
 for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[1080,1350]])for(const t of [-1,0,.1,1,60,21600]){const actual=[];M.visitLakeRain(w,h,t,(...args)=>actual.push(args));assert.deepEqual(actual,referenceRain(w,h,t,rnd));}
 for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[1080,1350]])for(const hy of [h*.2,h*.52,h*.75])for(const cx of [w*.2,w*.5,w*.8]){
  const c={canvas:{width:w,height:h},getTransform:()=>({a:1,b:0,c:0,d:1,e:0,f:0}),filter:'none',shadowColor:'transparent',globalCompositeOperation:'source-over'},q=M.moonlitHorizonGlowRect(c,w,h,hy,cx),r=w*.55;
  assert.ok(q[0]===0||q[0]<=cx-r);assert.ok(q[0]+q[2]>=w||q[0]+q[2]>=cx+r);assert.ok(q[1]+q[3]>=h||q[1]+q[3]>=hy+r);
  assert.deepEqual(M.moonlitHorizonGlowRect({...c,filter:'blur(4px)'},w,h,hy,cx),[0,hy,w,h-hy]);assert.deepEqual(M.moonlitHorizonGlowRect({...c,globalCompositeOperation:'copy'},w,h,hy,cx),[0,hy,w,h-hy]);
 }
 for(const layer of [0,1])for(let y=0;y<256;y+=7)for(let x=0;x<1024;x+=11){const a=new Uint8ClampedArray(4),nx=(x+.5)/1024,ny=(y+.5)/256;M.paintDarkWatersFogPixel(a,0,nx,ny,layer);assert.deepEqual(Array.from(a),[layer===0?111:89,layer===0?166:137,layer===0?200:171,Math.round(M.darkWatersFogDensity(nx,ny,layer)*255)]);}
 let ended=0,closed=0;const bitmap=(height=256)=>({width:1024,height,close(){closed++;}}),mock=(response,layer)=>({postMessage(d){assert.deepEqual(d,{kind:'dark-fog',layer});Promise.resolve().then(()=>this.onmessage({data:response}));},terminate(){ended++;}});
 for(const layer of [0,1]){const b=bitmap();assert.equal(await M.requestDarkWatersTexture(mock({kind:'dark-fog',layer,bitmap:b},layer),null,1000,layer),b);}
 for(const response of [{kind:'dark-fog',layer:1,bitmap:bitmap()},{kind:'dark-fog',layer:0,bitmap:bitmap(514)},{kind:'dark-water',bitmap:bitmap()}])await assert.rejects(M.requestDarkWatersTexture(mock(response,0),null,1000,0),/Invalid dark fog/);
 const ctl=new AbortController(),late=bitmap();await assert.rejects(M.requestDarkWatersTexture({postMessage(){ctl.abort();Promise.resolve().then(()=>this.onmessage({data:{kind:'dark-fog',layer:0,bitmap:late}}));},terminate(){ended++;}},ctl.signal,1000,0),/отменена/);assert.equal(ended,6);assert.equal(closed,4);
 const c=new Canvas(320,240).getContext('2d');await M.prepareEnvironmentTextures(c,'midnightLyrics',{},null,async()=>{});const tile=M.buildMidnightLyricsStreetTile(c).next();assert.ok(tile.done);assert.equal(tile.value.width,768);assert.equal(tile.value.height,384);
}

 // O01/O02/O07/O09/O10: static moonlit coefficients, direct retro reflections,
 // independent trough geometry and cooperative asphalt preparation.
{const M=await import('../web/engine.js');
 for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[1080,1350]])for(const t of [-1,0,.1,1,60,21600]){
  const l={w,h,hy:h*.5,cx:w*.5,u:Math.min(w,h)},n=200,spanY=l.h-l.hy,mod=(v,m)=>((v%m)+m)%m,expected=[];
  for(let i=0;i<n;i++){const f=(i+.5)/n,y=l.hy+spanY*i/n,z=1/(.085+.915*f),span=l.w*(.32+1.64*f),source=mod(z*78.5+t*9.3+2.1*Math.sin(z*.9+t*.52),510),offset=mod(span*.5-l.w*.5+span*.016*Math.sin(z*.63+t*.44),span);expected.push({f,y,dy:spanY/n+.45,z,span,source,offset,alpha:.25+.63*Math.sqrt(f)});}
  assert.deepEqual(M.moonlitResonanceRows(l,t),expected);
  M.withMoonlitTroughMotion(l,t,data=>{for(let i=0;i<38;i++){const f=(i+.8)/38,y=l.hy+(h-l.hy)*Math.pow(f,1.65),amp=l.u*(.001+.013*f);for(let j=0;j<=64;j++){const x=j*w/64,xx=(x-l.cx)/l.u,z=3/(.19+f),k=(i*65+j)*2;assert.equal(data[k],x);assert.equal(data[k+1],y+amp*M.moonlitResonanceHeight(xx*(4.2-2*f),z,t));}}});
 }
 for(const r of [0,.86,1,2])for(const f of [-1,0,.1,1,2]){const x=613,y=425,a=M.clamp(f),ref=[],rays=[];M.visitRetroRoadReflection(x,y,r,f,(x,y,rx,ry,alpha)=>ref.push({x,y,rx,ry,alpha}));M.visitRetroHeadlightLensRays(x,y,r,f,(x,y,ex,ey,alpha)=>rays.push({x,y,ex,ey,alpha}));
  assert.deepEqual(ref,Array.from({length:5},(_,i)=>{const z=(i+1)/5;return {x:x+(18+32*z)*r,y:y+(22+74*z)*r,rx:(14+58*z)*r,ry:(1.4+3.4*z)*r,alpha:a*(.23-.12*z)};}));
  assert.deepEqual(rays,Array.from({length:4},(_,i)=>{const angle=(i+.5)*Math.PI/2,dx=Math.cos(angle),dy=Math.sin(angle),span=r*(4+14*a);return {x:x+dx*r*3,y:y+dy*r*3,ex:x+dx*span,ey:y+dy*span,alpha:.27*a};}));
 }
 const l={w:320,h:240,hy:120,cx:160,u:240};M.withMoonlitTroughMotion(l,1,a=>{const snap=a.slice();M.withMoonlitTroughMotion(l,2,b=>assert.notEqual(a,b));assert.deepEqual(a,snap);});assert.throws(()=>M.withMoonlitTroughMotion(l,0,()=>{throw Error('expected');}),/expected/);
 const c=new Canvas(320,240).getContext('2d');await M.prepareEnvironmentTextures(c,'moonDrift',{},null,async()=>{});let q=M.buildMoonDriftAsphalt(c).next();assert.ok(q.done);assert.equal(q.value.width,640);assert.equal(q.value.height,384);
 await M.prepareEnvironmentTextures(c,'midnightLyrics',{},null,async()=>{});q=M.buildMidnightLyricsAsphalt(c).next();assert.ok(q.done);assert.equal(q.value.width,512);assert.equal(q.value.height,256);
}

 // O01/O04/O06/O09/O10: silver arc coefficients, conservative radial bounds,
 // compact lamp seeds and cooperative cassette materials.
{const M=await import('../web/engine.js');
 for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[1080,1350]])for(const v of [0,.1,.5,1]){
  const s={bands:Array.from({length:64},(_,i)=>v*(i%13)/12)},l=M.silverOrbitLayout(w,h),bars=M.silverOrbitBars(w,h,s);
  for(const b of bars){const i=b.index%32,angle=Math.PI*(i+.5)/32,depth=Math.sin(angle),theta=b.near?Math.PI-angle:Math.PI+angle,scale=b.near?.27+.73*depth:.26+.43*depth;
   assert.equal(b.x,l.cx+l.rx*.846*Math.cos(theta));assert.equal(b.y,l.barCy+l.barRy*Math.sin(theta));assert.equal(b.width,l.u*.020*scale);assert.equal(b.depth,b.near?depth:-depth);}
  const c={canvas:{width:w,height:h},getTransform:()=>({a:1,b:0,c:0,d:1,e:0,f:0}),filter:'none',shadowColor:'transparent',globalCompositeOperation:'source-over'};
  for(const x of [0,w*.5,w])for(const y of [0,h*.5,h]){const r=Math.min(w,h)*.36,base=[0,0,w,h],q=M.localRadialFillRect(c,w,h,x,y,r,...base);assert.ok(q[0]<=Math.max(0,x-r)&&q[1]<=Math.max(0,y-r));assert.ok(q[0]+q[2]>=Math.min(w,x+r)&&q[1]+q[3]>=Math.min(h,y+r));assert.deepEqual(M.localRadialFillRect({...c,filter:'blur(2px)'},w,h,x,y,r,...base),base);assert.deepEqual(M.localRadialFillRect({...c,globalCompositeOperation:'copy'},w,h,x,y,r,...base),base);}
 }
 function hash(x,y,seed){let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1442695041);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
 for(const side of [-1,1])for(let i=0;i<12;i++){const actual=[];M.visitNightDriveLampReflection([10,30],12,24,.7,i,side,(...v)=>actual.push(v));assert.deepEqual(actual,Array.from({length:16},(_,j)=>{const a=hash(i*17+j,side,1514);return [10+(a-.5)*12*.95,30+24*(j/15-.37),Math.max(1,12*(.25+.57*a)),Math.max(1,24*.12),.7*(.49-.017*j)];}));}
 const c=new Canvas(320,240).getContext('2d');await M.prepareEnvironmentTextures(c,'cassette',{},null,async()=>{});for(const [key,w,h] of [['wood',768,320],['foam',256,256],['paper',512,160],['metal',768,320]]){const q=M.buildCassetteMaterial(c,key).next();assert.ok(q.done);assert.equal(q.value.width,w);assert.equal(q.value.height,h);}
}

 // Bounded snow pool, independent lake motion and worker water pixels.
{const M=await import('../web/engine.js');
 for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[1080,1350]])for(const t of [-1,0,.1,1,60,21600]){
  const snow=M.christmasSnow(w,h,t);M.withChristmasSnow(w,h,t,a=>assert.deepEqual(a,snow));assert.equal(snow.length,450);
  M.withLakeSurfaceMotion(w,h,h*.52,t,a=>{assert.equal(a.length,746);assert.ok(a.every(Number.isFinite));});
 }
 M.withChristmasSnow(10,20,1,a=>{const snap=a.map(p=>({...p}));M.withChristmasSnow(20,10,2,b=>{assert.notEqual(a,b);assert.notEqual(a[0],b[0]);});assert.deepEqual(a,snap);});
 M.withLakeSurfaceMotion(10,20,10,1,a=>{const snap=a.slice();M.withLakeSurfaceMotion(20,10,5,2,b=>assert.notEqual(a,b));assert.deepEqual(a,snap);});
 assert.throws(()=>M.withChristmasSnow(10,20,0,()=>{throw Error('expected');}),/expected/);
 const pixels=M.moonlitWaterWorkerPixels();assert.equal(pixels.length,1024*512*4);for(let y=0;y<512;y+=13)for(let x=0;x<1024;x+=17){const p=new Uint8ClampedArray(4);M.paintMoonlitWaterPixel(p,0,(x+.5)/1024,(y+.5)/512);assert.deepEqual(p,pixels.slice((y*1024+x)*4,(y*1024+x)*4+4));}
 let ended=0;const mock=data=>({postMessage(d){assert.deepEqual(d,{kind:'moon-water'});Promise.resolve().then(()=>this.onmessage({data}));},terminate(){ended++;}}),valid={kind:'moon-water',width:1024,height:512,pixels};
 assert.equal(await M.requestMoonlitWaterPixels(mock(valid),null,1000),pixels);
 for(const data of [{...valid,width:1},{...valid,pixels:new Uint8ClampedArray(4)},{...valid,kind:'dark-water'}])await assert.rejects(M.requestMoonlitWaterPixels(mock(data),null,1000),/Invalid moon water/);
 const ctl=new AbortController();ctl.abort();await assert.rejects(M.requestMoonlitWaterPixels(mock(valid),ctl.signal,1000),/отменена/);assert.equal(ended,5);
 const c=new Canvas(320,240).getContext('2d');await M.prepareEnvironmentTextures(c,'moonlitResonance',{},null,async()=>{});const moon=M.buildMoonlitMoon(c).next();assert.ok(moon.done);assert.equal(moon.value.width,160);
}

 // O01/O02/O09/O10: fixed grain, direct beams, packed samples, cooperative hull.
{const M=await import('../web/engine.js');
 const hash=(x,y,seed)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1442695041);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};
 for(let n=0;n<180;n++){const wave=n===0?undefined:n===1?[]:Array.from({length:n%3===0?29:64},(_,i)=>n%7===0?NaN:Math.sin(i*.41+n*.9)*(n%5)),v=Array.from({length:64},(_,i)=>M.clamp(Number(wave?.[i])||0,-1,1)),sample=x=>{const p=M.clamp(x)*63,k=Math.floor(p);return v[k]+(v[Math.min(63,k+1)]-v[k])*(p-k);};assert.deepEqual(M.glitchWaveSamples({wave}),Array.from({length:160},(_,i)=>{const f=i/159;return (sample(f-.021)+2*sample(f)+sample(f+.021))/4;}));}
 for(const t of [-1,0,.01,.125,.9,1,60,21600]){const rows=[],c={save(){},restore(){},fillRect(...v){rows.push([this.globalAlpha,...v]);}};M.retroGrainInk(c,t);assert.deepEqual(rows,Array.from({length:65},(_,i)=>[M.retroGrainOpacity(i,t),hash(i,0,3992)*1076,hash(i,0,3993)*604,1,1]));}
 for(const x of [-30,0,613,1100])for(const y of [0,425,700])for(const r of [-1,0,.86,1,3])for(const f of [-1,0,.01,.5,1,2,NaN]){const rows=[];let points=[];const c={save(){},restore(){},createLinearGradient(){return {addColorStop(){}};},beginPath(){points=[];},moveTo(...v){points.push(v);},lineTo(...v){points.push(v);},closePath(){},fill(){rows.push({points,alpha:this.globalAlpha});}};M.retroRoadBeamInk(c,x,y,r,f);assert.deepEqual(rows,M.retroRoadBeam(x,y,r,f));}
 const c=new Canvas(320,240).getContext('2d');const boat=await M.prepareGraphicsBuild(M.buildDarkWatersBoatTexture(c),null,async()=>{});assert.equal(boat.width,512);assert.equal(boat.height,238);const cached=M.buildDarkWatersBoatTexture(c).next();assert.ok(cached.done);assert.equal(cached.value,boat);
}

 // Shared Glitch frame data, packed reflection tables, bounded snow culling,
 // direct suspension strokes and cooperative stage floor textures.
{const M=await import('../web/engine.js');
 for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[1080,1350]])for(const t of [-1,0,.1,1,60,21600])for(const v of [0,.1,.5,1]){
  const s={bands:Array.from({length:64},(_,i)=>v*Math.abs(Math.sin(i*.37))),wave:Array.from({length:64},(_,i)=>v*Math.sin(i*.6)),bass:v,mid:v,high:v,energy:v,beat:v,onset:v};
  M.withGlitchWaveFrame(s,w,h,t,curve=>{for(let j=5;j>=0;j--)assert.deepEqual(curve(j),M.glitchWaveCurve(s,w,h,t,j));});
  const l=M.lakeLayout(w,h),d=h-l.hy,rows=[];M.visitLakeReflectionRows(w,h,t,(...a)=>rows.push(a));
  assert.deepEqual(rows,Array.from({length:60},(_,i)=>{const f=i/60,g=(i+1)/60,src=l.hy-d*g*(.98+.42*g),end=l.hy-d*f*(.98+.42*f);return [l.hy+d*f,d/60,src,end-src,w*(.00005+.0017*f)*(Math.sin(f*23+t*.94)+.23*Math.sin(f*79-t*1.15)),(.94-.18*f)*(.96+.035*Math.sin(f*51+t*.85)**2)];}));
  for(const p of M.christmasSnow(w,h,t)){assert.equal(M.christmasSnowVisible(p,w,h,null),true);if(!M.christmasSnowVisible(p,w,h,2)){const r=p.depth<.65?p.r:p.r*(p.depth>.94?3.4:2);assert.ok(p.x+r< -2||p.y+r< -2||p.x-r>w+2||p.y-r>h+2);}}
 }
 const s={bands:[.3,.6],wave:[.2,.5],bass:.5};M.withGlitchWaveFrame(s,1280,720,1,curve=>{const pts=curve(0),copy=pts.map(p=>p.slice());M.withGlitchWaveFrame(s,720,1280,2,other=>assert.notEqual(pts,other(0)));assert.deepEqual(pts,copy);});assert.throws(()=>M.withGlitchWaveFrame(s,1,1,0,()=>{throw Error('expected');}),/expected/);
 for(const pulse of [-1,0,.5,1,2]){const rows=[],c={save(){},restore(){},beginPath(){},arc(x,y,r){this.r=r;},stroke(){rows.push({radius:this.r,alpha:this.globalAlpha});}};M.sunsetSuspensionInk(c,0,0,1,pulse);assert.deepEqual(rows,M.sunsetSuspensionGeometry(pulse));}
 const c=new Canvas(320,240).getContext('2d');for(const [kind,w] of [['base',896],['light',320]]){const a=await M.prepareGraphicsBuild(M.buildStageGround(c,kind),null,async()=>{});assert.equal(a.width,w);assert.equal(a.height,240);const q=M.buildStageGround(c,kind).next();assert.ok(q.done);assert.equal(q.value,a);}
}

 // Storm cloud worker, bounded water rows and transparent gradient intervals.
{const M=await import('../web/engine.js');
 for(let j=0;j<5;j++){const pixels=M.stormHazeWorkerPixels(j);assert.equal(pixels.length,256*256*4);for(let y=0;y<256;y+=11)for(let x=0;x<256;x+=13){const p=new Uint8ClampedArray(4);M.paintStormHazePixel(p,0,(x+.5)/256,(y+.5)/256,j);assert.deepEqual(p,pixels.slice((y*256+x)*4,(y*256+x)*4+4));}}
 let ended=0;const valid={kind:'storm-cloud',layer:2,width:256,height:256,pixels:new Uint8ClampedArray(256*256*4)},mock=d=>({postMessage(v){assert.deepEqual(v,{kind:'storm-cloud',layer:2});Promise.resolve().then(()=>this.onmessage({data:d}));},terminate(){ended++;}});
 assert.equal(await M.requestStormHazePixels(mock(valid),2,null,1000),valid.pixels);for(const d of [{...valid,layer:1},{...valid,width:2},{...valid,pixels:new Uint8ClampedArray(1)},{...valid,kind:'moon-water'}])await assert.rejects(M.requestStormHazePixels(mock(d),2,null,1000),/Invalid storm cloud/);const ctl=new AbortController();ctl.abort();await assert.rejects(M.requestStormHazePixels(mock(valid),2,ctl.signal,1000),/отменена/);assert.equal(ended,6);
 for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[1080,1350]])for(const t of [-1,0,.1,1,60,21600]){const l={w,h,hy:h*.52,cx:w*.5,u:Math.min(w,h)},p=M.moonlitResonanceRows(l,t);M.withMoonlitResonanceRows(l,t,rows=>{assert.deepEqual(rows,p);M.withMoonlitResonanceRows(l,t+1,other=>{assert.notEqual(rows,other);assert.notEqual(rows[0],other[0]);});assert.deepEqual(rows,p);});const rr=[];M.visitDarkWatersReflectionRows({w,h},t,238,(...v)=>rr.push(v));assert.deepEqual(rr,Array.from({length:28},(_,i)=>{const f=i/28,dy=h*.42/28,sh=238/28;return [i*sh,sh,i*dy,dy,w*(.004+.020*f)*Math.sin(i*.61+t*.83),.84*Math.pow(1-f,1.8)];}));}
 for(const [lo,hi] of [[.18,.76],[.30,.72]]){const rows=[],w=1280,h=720,c={canvas:{width:w,height:h},getTransform:()=>({a:1,b:0,c:0,d:1,e:0,f:0}),filter:'none',shadowColor:'transparent',globalCompositeOperation:'source-over',fillRect:(...r)=>rows.push(r)};M.fillTransparentMiddle(c,w,h,lo,hi);assert.equal(rows.length,2);assert.ok(rows[0][3]>=h*lo&&rows[1][1]<=h*hi);rows.length=0;c.globalCompositeOperation='copy';M.fillTransparentMiddle(c,w,h,lo,hi);assert.deepEqual(rows,[[0,0,w,h]]);}
}

 // O01/O02/O07/O09: cached lunar angles, pooled lake wave, direct Christmas strokes and shared storm drive.
{const M=await import('../web/engine.js');
 for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[1080,1350]])for(const t of [-1,0,.1,1,60,21600])for(const v of [0,.2,.65,1]){
  const s={bands:Array.from({length:64},(_,i)=>v*Math.abs(Math.sin(i*.37+t*.01))),wave:Array.from({length:64},(_,i)=>v*Math.sin(i*.6)),bass:v,sub:v*.4,mid:v*.8,high:v*.5,energy:v,beat:v,onset:v};
  const wave=M.lakeWave(s,w,h);M.withLakeWave(s,w,h,pts=>{assert.deepEqual(pts,wave);M.withLakeWave(s,h,w,other=>{assert.notEqual(pts,other);assert.notEqual(pts[0],other[0]);});assert.deepEqual(pts,wave);});
  const record=()=>{const log=[];return {log,c:new Proxy({},{get:(o,k)=>(...args)=>log.push([k,...args]),set:(o,k,v)=>{log.push([k,v]);return true;}})};};
  const stroke=(c,p,color,width)=>{c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke();};
  const u=Math.min(w,h),y=M.lakeLayout(w,h).wave.y,a=record(),b=record(),c=a.c;c.save();c.globalAlpha=.56;c.beginPath();c.moveTo(wave[0][0],y);for(const p of wave)c.lineTo(...p);c.lineTo(wave.at(-1)[0],y);c.closePath();c.fillStyle='#d4e1e4';c.fill();stroke(c,wave,'#e6eff0',u*.0011);stroke(c,[[wave[0][0],y],[wave.at(-1)[0],y]],'#c5d8de',u*.0008);c.restore();M.lakeWaveInk(b.c,w,h,s);assert.deepEqual(a.log,b.log);
  const x=record(),z=record(),d=x.c;d.save();for(const p of M.christmasBars(w,h,s)){const pts=[[p.x,p.y],[p.x+p.lean,p.y-p.height]];d.globalAlpha=.30;d.shadowColor='#c3deff';d.shadowBlur=u*.012;stroke(d,pts,'#e2efff',u*.009);d.globalAlpha=.94;d.shadowBlur=u*.0035;stroke(d,pts,'#f7f8ff',u*.0042);}d.restore();M.christmasBarInk(z.c,w,h,s);assert.deepEqual(x.log,z.log);
  const l=M.moonlitResonanceLayout(w,h);for(let k=0;k<3;k++)assert.deepEqual(M.moonlitOrbitPoints(l,t,k),Array.from({length:129},(_,j)=>{const a=j/128*Math.PI*2,f=1.035+k*.014;return [l.cx+l.rx*f*Math.cos(a),l.cy+l.ry*f*Math.sin(a)+l.u*.0018*Math.sin(a*8+t*1.15+k*.2)];}));
  for(let k=0;k<5;k++){const energy=M.clamp(.45*s.energy+.38*s.bass+.17*s.onset),packet=k<3?0:1,rail=k<3?k:k-3,phase=((t*.22+packet*.53)%1+1)%1,factor=1.24+.39*phase+rail*.038,fade=Math.sin(Math.PI*phase)*(.28+.72*energy)*(packet?.55:1);const points=Array.from({length:181},(_,j)=>{const a=j/180*Math.PI*2,distort=.021*Math.sin(a*9+t*1.3)+.012*Math.sin(a*17-t*.92)+.007*Math.sin(a*27+t*1.9)+energy*.007*Math.sin(a*23+t*2.1),r=factor+distort;return [l.cx+l.rx*r*Math.cos(a),l.cy+l.ry*r*Math.sin(a)+l.u*.0025*Math.sin(a*9+t*1.2)];});assert.deepEqual(M.moonlitResonanceRipple(l,s,t,k),{phase,fade,points});}
  assert.deepEqual(M.stormHazePacketsFromDrive(M.stormHazeDrive(s),t),M.stormHazePackets(s,t));
 }
 assert.throws(()=>M.withLakeWave({},1,1,()=>{throw Error('expected');}),/expected/);
}

 // Cooperative fallback textures and conservative offscreen glow rejection.
{const M=await import('../web/engine.js');
 const c=new Canvas(320,240).getContext('2d');
 for(const [builder,w,h] of [[M.buildMoonDriftMoon,96,96],[M.buildDigitalFloorTexture,640,220]]){const a=await M.prepareGraphicsBuild(builder(c),null,async()=>{});assert.equal(a.width,w);assert.equal(a.height,h);const q=builder(c).next();assert.ok(q.done);assert.equal(q.value,a);}
 for(const mode of ['screen','source-over','copy'])for(const x of [-500,0,640,1500]){
  let fills=0;const c={canvas:{width:1280,height:720},filter:'none',shadowColor:'transparent',globalCompositeOperation:mode,getTransform:()=>({a:1,b:0,c:0,d:1,e:0,f:0}),save(){},restore(){},translate(){},scale(){},createRadialGradient(){return {addColorStop(){}};},fillRect(){fills++;}};
  M.viewportGlow(c,1280,720,x,350,90,70,'1,2,3',.4);assert.equal(fills,mode!=='copy'&&(x+90< -2||x-90>1282)?0:1);
 }
 for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[1080,1350]])for(const t of [-1,0,.1,1,60,21600])for(const v of [0,.2,.65,1]){
  const l=M.digitalFloorLayout(w,h),s={bands:Array.from({length:64},(_,i)=>v*Math.abs(Math.sin(i*.37))),wave:Array(64).fill(v),bass:v,mid:v,high:v,energy:v,beat:v,onset:v},d=M.digitalFloorDrive(s,t,l),rows=[];M.visitDigitalFireReflectionRows(l,d,t,(...r)=>rows.push(r));
  const ref=M.digitalFireReflectionPlan(l,d,t);
  assert.equal(rows.length,ref.length);
 }
}

// Retro optical plans, packed seeds, direct strokes and shared Violet/grain calculations.
{const M=await import('../web/engine.js');
const R=(()=>{const TAU=Math.PI*2,clamp=M.clamp,retroRoadRidgePlan=M.retroRoadRidges(),retroRoadBeamInk=M.retroRoadBeamInk,retroWetAsphaltInk=M.retroWetAsphaltInk,violetOrbitPoint=M.violetOrbitPoint,violetOrbitSamplePoint=M.violetOrbitSamplePoint;
const violetLiveHalfPlan=Array.from({length:96},(_,i)=>{
 const u=i*63/95,j=Math.floor(u);
 return {j,mix:u-j,gain:1+.34*clamp((u-12)/18)+.48*clamp((u-36)/22)};
});
const violetLivePlan=Array.from({length:192},(_,i)=>{const a=i*TAU/192;return {a,half:i<96?i:191-i,cos:Math.cos(a),sin:Math.sin(a)};});

function rnd(i){let v=Math.sin(i*127.1+311.7)*43758.5453;return v-Math.floor(v);}
function stageHash(x,y,seed){let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1442695041);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
function line(c,pts,color,width=1){if(!pts.length)return;c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke()}
function opticalLine(c,ax,ay,bx,by,color,width){c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke();}
const retroStreakSeed=Array.from({length:16},(_,i)=>[rnd(i+76)]);
const retroCausticSeed=Array.from({length:24},(_,i)=>[rnd(i+916)]);
const retroAsphaltSeed=Array.from({length:13},(_,i)=>[rnd(i+3661)]);
const retroSignalSeed=Array.from({length:18},(_,i)=>[rnd(Math.floor(i/6)*13+i%6+911)]);
const retroPatchSeed=Array.from({length:18},(_,i)=>[stageHash(i,3,889)]);
const retroGrainPositions=Array.from({length:65},(_,i)=>[stageHash(i,0,3992)*1076,stageHash(i,0,3993)*604]);
function visitRetroHeadlightStreaks(x,y,r,f,t,visit){const v=clamp(f||0);if(!v)return;for(let i=0;i<16;i++){const z=(i+1)/17,shift=Math.sin(t*2.7+i*1.3)*r*(2+8*z);visit(x+(12+38*z)*r+shift,y+(29+91*z)*r,r*(3+22*z)*( .35+.65*retroStreakSeed[i][0]),v*(.13-.085*z));}}
function visitRetroRoadCaustics(x,y,r,f,t,visit){const v=clamp(f||0);if(!v)return;for(let i=0;i<24;i++){const z=(i+1)/25,yy=Math.max(435,y+12)+z*142*r,xx=x+(14+54*z)*r+(retroCausticSeed[i][0]-.5)*r*(12+70*z)+Math.sin(t*1.45+i*.7)*r*3*z;if(yy<604)visit(xx,yy,r*(3+17*z),v*.19*(1-z),Math.max(.45,r*(.6+z)));}}
function visitRetroWetAsphalt(x,y,r,f,t,visit){const a=clamp(f||0);if(!a||!(r>0))return;for(let i=0;i<13;i++){const z=(i+1)/14,yy=Math.max(435,y+12)+z*150,xx=x+(22+64*z)*r+(retroAsphaltSeed[i][0]-.5)*r*(25+80*z);if(xx>=0&&xx<=1076&&yy<604)visit(xx,yy,r*(5+22*z),r*(1+2*z),.21*a*(1-z)*(.72+.28*Math.sin(t*1.8+i*.51)**2));}}
function retroSignalRoadGlints(lamps){const out=[];for(let i=0;i<3;i++){const v=clamp(lamps?.[i]||0);for(let j=0;j<6;j++){const z=(j+1)/7;out.push({i,x:516+(retroSignalSeed[i*6+j][0]-.5)*z*48,y:435+z*130,length:2+z*16,alpha:.17*v*(1-z)});}}return out;}
function retroSignalRoadInk(c,lamps){const colors=['#ff705b','#ffdc81','#6bffa9'];c.save();try{c.beginPath();c.rect(0,435,1076,169);c.clip();c.globalCompositeOperation='screen';for(let pass=0;pass<3;pass++)for(let i=0;i<3;i++){const v=clamp(lamps?.[i]||0);if(!v)continue;for(let j=0;j<6;j++){const z=(j+1)/7,x=516+(retroSignalSeed[i*6+j][0]-.5)*z*48,y=435+z*130,length=2+z*16,alpha=.17*v*(1-z);if(alpha<=0)continue;if(pass===0){const depth=1.3+(y-435)*.023;c.globalAlpha=alpha*.53;c.beginPath();c.moveTo(x-length,y);c.lineTo(x+length,y);c.lineTo(x+length*.68,y+depth);c.lineTo(x-length*.68,y+depth);c.closePath();c.fillStyle=colors[i];c.fill();}else if(pass===1){c.globalAlpha=alpha;opticalLine(c,x-length,y,x+length,y,colors[i],.8);}else{const l=length*.38,yy=y+.65;c.globalAlpha=alpha*.65;opticalLine(c,x-l,yy,x+l,yy,'#f4e9db',.55);}}}}finally{c.restore();}}
function retroRoadPatchInk(c,d,t,powers=null){c.save();try{c.beginPath();c.rect(0,435,1076,169);c.clip();c.globalCompositeOperation='screen';const v=clamp(d.flare||0);if(!v&&!(powers?.some(p=>p>0)))return;for(let i=0;i<18;i++){const z=(i+1)/19,x0=590+z*180+(retroPatchSeed[i][0]-.5)*z*105,y=439+z*155,span=4+z*26,f=clamp((x0-613)/91),local=powers?clamp((1-f)*powers[0]+f*powers[1]):v,x=x0+Math.sin(t*1.35+i)*z*4,depth=1+z*3,alpha=.15*local*(1-z);if(alpha<=0)continue;c.globalAlpha=alpha;c.beginPath();c.moveTo(x-span,y);c.lineTo(x+span,y-depth);c.lineTo(x+span*.62,y+depth);c.lineTo(x-span*.82,y+depth);c.closePath();c.fillStyle='#3aabff';c.fill();}}finally{c.restore();}}
function retroHeadlightStreaks(x,y,r,f,t){const out=[];visitRetroHeadlightStreaks(x,y,r,f,t,(x,y,length,alpha)=>out.push({x,y,length,alpha}));return out;}
function retroRoadCaustics(x,y,r,f,t){const out=[];visitRetroRoadCaustics(x,y,r,f,t,(x,y,length,alpha,width)=>out.push({x,y,length,alpha,width}));return out;}
function retroWetAsphalt(x,y,r,f,t){const out=[];visitRetroWetAsphalt(x,y,r,f,t,(x,y,rx,ry,alpha)=>out.push({x,y,rx,ry,alpha}));return out;}
function retroRoadMaterial(c){c.save();c.beginPath();c.rect(0,434,1076,170);c.clip();for(const p of retroRoadRidgePlan){c.globalAlpha=p.alpha;line(c,[[p.x-p.span,p.y],[p.x+p.span,p.y-.4]],'#b7b3b0',.55);}c.restore();}
function retroRoadScattering(c,x,y,r,f,t){c.save();c.beginPath();c.rect(0,435,1076,169);c.clip();retroRoadBeamInk(c,x,y,r,f);visitRetroHeadlightStreaks(x,y,r,f,t,(xx,yy,length,alpha)=>{c.globalAlpha=alpha;line(c,[[xx-length,yy],[xx+length,yy]],'#73cbff',Math.max(.5,r*.85));});visitRetroRoadCaustics(x,y,r,f,t,(xx,yy,length,alpha,width)=>{c.globalAlpha=alpha;line(c,[[xx-length,yy],[xx+length,yy]],'#b9edff',width);});c.globalAlpha=1;retroWetAsphaltInk(c,x,y,r,f,t);c.restore();}
function violetOrbitArc(c,l,r,z,a0,a1,color,width){const pts=[],count=Math.max(2,Math.ceil((a1-a0)*45));for(let i=0;i<=count;i++)pts.push(violetOrbitPoint(l,a0+(a1-a0)*i/count,r,z));line(c,pts,color,width);}
function retroGrainOpacity(i,t){const frame=t*8,j=Math.floor(frame),f=frame-j,a=stageHash(i,j,3990),b=stageHash(i,j+1,3990),q=f*f*(3-2*f);return .018+.037*(a+(b-a)*q);}
function retroGrainInk(c,t){c.save();try{c.fillStyle='#b6b4cf';for(let i=0;i<retroGrainPositions.length;i++){const [x,y]=retroGrainPositions[i];c.globalAlpha=retroGrainOpacity(i,t);c.fillRect(x,y,1,1);}}finally{c.restore();}}
function violetOrbitWaveContour(l,s,d){
 const wave=Array.from({length:64},(_,i)=>{const v=Number(s.wave?.[i]);return Number.isFinite(v)?clamp(v,-1,1):0;});
 return violetLivePlan.map(({a,half},i)=>{
  const {j,mix}=violetLiveHalfPlan[half],v=wave[j]+(wave[Math.min(63,j+1)]-wave[j])*mix,q=d.levels[i];
  return violetOrbitSamplePoint(l,i,a,(234+q.inner*25+v*13)*l.k,l.plane-(q.inner*12+v*7)*l.k);
 });
}

return {retroSignalRoadGlints,retroSignalRoadInk,retroRoadPatchInk,retroHeadlightStreaks,retroRoadCaustics,retroWetAsphalt,retroRoadMaterial,retroRoadScattering,violetOrbitArc,retroGrainOpacity,retroGrainInk,violetOrbitWaveContour};})();
(function verify(M,R,equal){
 const record=()=>{const log=[];const gradient=(k,args)=>{log.push([k,...args]);return {addColorStop(...a){log.push(["addColorStop",...a]);}};};return {log,c:new Proxy({},{get:(o,k)=>k==="createLinearGradient"||k==="createRadialGradient"?(...args)=>gradient(k,args):(...args)=>log.push([k,...args]),set:(o,k,v)=>{log.push([k,typeof v==="object"&&v!==null?"gradient":v]);return true;}})};};
 const compareInk=(name,...args)=>{const a=record(),b=record();R[name](a.c,...args);M[name](b.c,...args);equal(a.log,b.log,name);};
 compareInk("retroRoadMaterial");
 for(const t of [-1,0,.017,.125,1.3,60,21600])for(const v of [0,.01,.2,.65,1])for(const [x,y,r] of [[-100,420,.35],[515,390,1],[900,550,2],[1060,604,.6]]){
  const lamps=[v,v*.45,v*.8],d={flare:v},powers=[v*.8,v*.4];
  for(const n of ["retroHeadlightStreaks","retroRoadCaustics","retroWetAsphalt"])equal(R[n](x,y,r,v,t),M[n](x,y,r,v,t),n);
  equal(R.retroSignalRoadGlints(lamps),M.retroSignalRoadGlints(lamps),"glints");
  compareInk("retroSignalRoadInk",lamps);compareInk("retroRoadPatchInk",d,t,powers);compareInk("retroRoadPatchInk",d,t,null);compareInk("retroRoadScattering",x,y,r,v,t);compareInk("retroGrainInk",t);
  for(const i of [0,17,64])equal(R.retroGrainOpacity(i,t),M.retroGrainOpacity(i,t),"grain");
 }
 for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[1080,1350]])for(const t of [0,.1,1,60,21600])for(const v of [0,.1,.6,1]){
  const l=M.violetOrbitLayout(w,h),s={wave:Array.from({length:64},(_,i)=>v*Math.sin(i*.37+t)),bands:Array.from({length:64},(_,i)=>v*Math.abs(Math.sin(i*.17))),bass:v,onset:v*.5,beat:v*.7},d=M.violetOrbitLiveSpectrum(s,t);
  equal(R.violetOrbitWaveContour(l,s,d),M.violetOrbitWaveContour(l,s,d),"violet wave");
  compareInk("violetOrbitArc",l,438*l.k,l.plane,0,Math.PI*2,"#abc",1.5);compareInk("violetOrbitArc",l,220*l.k,0,t-.2,t+Math.PI+.12,"#def",3);
 }
})(M,R,(a,b,label)=>assert.deepEqual(a,b,label));
}

// Alpine ring geometry: compare the public spectrum against the original independent formulas.
{const M=await import('../web/engine.js');const clamp=M.clamp,alpineResonanceBands=M.alpineResonanceBands;
const old=(()=>{function alpineResonancePoint(l,s,t,ring,angle,prepared=null){
 const a=prepared||alpineResonanceBands(s),q=angle,scale=[1,.646,.375][ring],phase=t*(.34+ring*.037)+ring*.94;
 // Persistent asymmetry plus independent bending; phase changes deform the
 // outline rather than rotating its whole tilted silhouette.
 const harmonic=[.078,.083,.071][ring]*Math.sin(q*3+phase)+.041*Math.sin(q*2-phase*.62+ring*.87)+.024*Math.sin(q*5+phase*.56+ring)+[.039,.059,.048][ring]*Math.cos(2*q+1.04)+.022*Math.cos(4*q+.38*ring);
 const f=((q/(Math.PI*2)%1+1)%1)*64,i=Math.floor(f)%64,j=(i+1)%64,v=a.bands[i]*(1-(f-Math.floor(f)))+a.bands[j]*(f-Math.floor(f));
 const reactive=(.031*a.bass*Math.sin(q*3-phase*1.2)+.050*v+.015*a.attack*Math.sin(q*4+phase))*([1,.84,.72][ring]);
 const r=scale*(1+harmonic+reactive),ry=l.r*[.773,.834,.955][ring];
 const dx=l.r*r*Math.cos(q),dy=ry*r*Math.sin(q);
 return {x:l.cx+dx-dy*[.035,.13,.10][ring]+l.r*.010*ring*Math.sin(q*2+phase),y:l.ringCenters[ring]+dy+l.ry*.010*ring*Math.cos(q*3-phase),v};
}
function alpineResonanceSpectrum(l,s,t,ring){
 const a=alpineResonanceBands(s),n=[356,256,180][ring],out=[];
 // Bright sectors stay mainly upper-right, upper-left, bottom and left.
 // Their strength follows separate frequency groups; the deformation evolves
 // independently and only drifts the light along the contour locally.
 const centers=[[5.30,4.05,1.39,2.93,5.91],[.85,4.38,1.55,2.90,5.60],[5.15,4.52,2.28,3.06,.92]][ring],gains=[1,.92,.74,.70,.88];
 const sectors=centers.map((value,k)=>({center:value+.17*Math.sin(t*.76+k*1.9+ring*.65)+ring*.13,strength:a.groups[k]*gains[k]*(.64+.36*a.bass+.35*a.attack),width:.017+.010*(k%2)}));
 for(let i=0;i<n;i++){
  const q=i/n*Math.PI*2,p=alpineResonancePoint(l,s,t,ring,q,a),prev=alpineResonancePoint(l,s,t,ring,q-.003,a),next=alpineResonancePoint(l,s,t,ring,q+.003,a);
  const dx=next.x-prev.x,dy=next.y-prev.y,len=Math.hypot(dx,dy)||1,nx=dy/len,ny=-dx/len;
  let local=0;
  for(let k=0;k<5;k++){
   const {center,strength,width}=sectors[k];
   const dist=Math.atan2(Math.sin(q-center),Math.cos(q-center));
   // A broad shoulder and a narrow bright crest follow the same frequency
   // group; the glow cannot travel independently of the actual bars.
   const crest=Math.exp(-dist*dist/width),shoulder=Math.exp(-dist*dist/(width*3.2));
   local=Math.max(local,(.77*crest+.23*shoulder)*strength);
  }
  // Shared envelope comes only from measured bands, preserving silence and local accents.
  const level=clamp(.30*p.v+.16*a.bed+.54*local),peak=Math.pow(level,.92),base=l.u*[.0054,.0025,.0019][ring];
  const height=base+l.u*[.120,.059,.041][ring]*peak*(.76+.16*a.bass+.13*a.attack);
  out.push({x:p.x,y:p.y,nx,ny,height,level,base,ring,angle:q});
 }return out;
}

return {alpineResonancePoint,alpineResonanceSpectrum};})();
for(const [w,h] of [[1280,720],[720,1280],[1080,1080],[1080,1350]])for(const t of [-1,0,.1,1,60,21600])for(const v of [0,.2,.65,1]){const l=M.alpineResonanceLayout(w,h),sig={bands:Array.from({length:64},(_,i)=>v*Math.abs(Math.sin(i*.37+t*.01))),bass:v,sub:v*.4,mid:v*.8,high:v*.5,energy:v,beat:v,onset:v};for(let ring=0;ring<3;ring++){assert.deepEqual(M.alpineResonanceSpectrum(l,sig,t,ring),old.alpineResonanceSpectrum(l,sig,t,ring));for(const q of [-8,-.003,0,1,6.28,8])assert.deepEqual(M.alpineResonancePoint(l,sig,t,ring,q),old.alpineResonancePoint(l,sig,t,ring,q));}}
}
