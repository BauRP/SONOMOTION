import {strike as stormStrike} from '../web/storm_wave.js';
import {NEW_SCENES} from '../web/new_scenes.js';
import {startTestServer} from './test_server_process.mjs';
import {violetTreeEvents} from '../web/violet_tree.js';
import {loadBeamTitleAssets} from './beam_title_asset.mjs';
import {loadThunderAssets} from './thunder_asset.mjs';
import {loadNeonDanceAssets} from './neon_dance_asset.mjs';
import {loadFilmDollsAssets} from './film_dolls_asset.mjs';
import {loadAlienChamberAssets} from './alien_chamber_asset.mjs';
import {loadVioletAssets} from './violet_assets.mjs';
import {readRaster,captureFrame} from './raster_snapshot.mjs';
import {installBitmapCanvasSources,loadMissingReviewImages} from './review_bitmap.mjs';
import {loadVinylAssets} from './vinyl_assets.mjs';
import {loadCyanCrowdArt} from './cyan_crowd_art.mjs';
import {loadRetroArt} from './retro_art.mjs';
import {loadDigitalFloorArt} from './digital_floor_art.mjs';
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
// Continuous production-renderer review of each social scene, with the exact
// offline audio worker and absolute output time. The clips are evidence, not
// an automatic verdict on artistic similarity to a reference or target-PC FPS.
import assert from 'node:assert/strict';
import {startMediaEncoder,runMedia} from './test_media_process.mjs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {mkdirSync,writeFileSync,readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {speakerBurstAt,glitchBassEnvelopeAt,render,signalAt,emptySignal,stageEventsAt,sunsetPulseAt,prepareStageTextures,sceneCaption,miamiCaptionBoxes,nightDriveTailLevelsAt,MOON_DRIFT_CAMERA_CYCLE,neonHexPulseHistory,desertPulseHistory,filmDollMotionAt,neonDanceMusicAt,thunderEventsAt} from '../web/engine.js';
const {Canvas,FontLibrary,Image,loadImage}=createRequire(import.meta.url)('skia-canvas');
const bitmapSources=installBitmapCanvasSources(Canvas,Image),reviewImages=new Map();
const shape=process.argv[2],group=Number(process.argv[3]),groupCount=Number(process.argv[4]??2);
// Manual two-group review remains supported; CI uses six smaller shards.
// Collection landscape jobs start after the 36 existing dedicated reviews.
const collectionStart=36,collectionShardSize=3;
const collectionShards=Array.from({length:Math.ceil(NEW_SCENES.length/collectionShardSize)},(_,i)=>NEW_SCENES.slice(i*collectionShardSize,(i+1)*collectionShardSize).map(e=>e.id));
collectionShards[collectionShards.length-1].push('82-storm-wave','83-echo-woods','84-misty-valley','85-lava-sound','86-flora-beat','118-storm-beacon','117-poly-peak','116-terra-sound','115-paper-autumn','114-neon-oasis','113-firefly-grove','112-vector-canyon','111-rainbow-pasture','110-paper-winter','109-starlit-fir','108-midnight-castle','107-ice-fireworks','106-luminous-stag','105-snow-hamlet','104-prism-bauble','103-spectrum-fir','102-ginger-cottage','101-winter-woofer','100-frost-pines','99-snow-globe','98-neon-noel','97-neon-summit','96-hot-spring','95-glow-meadow','94-sakura-lake','93-bamboo-zen','92-neon-cove','91-jungle-glow','90-aurora-beats','89-neon-canyon','88-neon-woods','87-terra-gold');
const collectionIds=collectionShards.flat();
assert.deepEqual(collectionIds,[...NEW_SCENES.map(e=>e.id),'82-storm-wave','83-echo-woods','84-misty-valley','85-lava-sound','86-flora-beat','118-storm-beacon','117-poly-peak','116-terra-sound','115-paper-autumn','114-neon-oasis','113-firefly-grove','112-vector-canyon','111-rainbow-pasture','110-paper-winter','109-starlit-fir','108-midnight-castle','107-ice-fireworks','106-luminous-stag','105-snow-hamlet','104-prism-bauble','103-spectrum-fir','102-ginger-cottage','101-winter-woofer','100-frost-pines','99-snow-globe','98-neon-noel','97-neon-summit','96-hot-spring','95-glow-meadow','94-sakura-lake','93-bamboo-zen','92-neon-cove','91-jungle-glow','90-aurora-beats','89-neon-canyon','88-neon-woods','87-terra-gold'],'Landscape collection coverage');
assert.equal(new Set(collectionIds).size,collectionIds.length,'Each collection preset has exactly one landscape job');
assert(['square','social','landscape'].includes(shape)&&[2,6].includes(groupCount)&&Number.isInteger(group)&&group>=0&&group<(shape==='landscape'?collectionStart+collectionShards.length:groupCount));
const expectedCollection=shape==='landscape'&&group>=collectionStart?collectionShards[group-collectionStart]:null;
const landscape=shape==='landscape',w=landscape?960:720,h=landscape?540:shape==='square'?720:900,fps=60,seconds=landscape?(group>=36?4:group===35?15.5:group===34?476/30:group===33?16:group===32?16.067:group===31?15:group===30?15:group===29?15.3:group===28?16:group===27?14.9:group===26?14.866666666666667:group===25?15.2:group===24?16.67:group===23?14.87:group===22?15.3:group===21?17.4:group===20?15.4:group===19?15.8:group===18?15.6:group===17?15.37:group===16?15.27:group===15?MOON_DRIFT_CAMERA_CYCLE:group===14?15.6:group===13?17.8:group===12?17.2:group===11?15.3:group===10?15.3:group===9?15.9:group===8?15.1:group===7?15.8:group===6?15.2:group===5?15.2:group===4?16.5:group===3?17.5:group===2?15.3:group===1?16.5:15.3):3,sr=24000;
const out='social-motion-'+shape+'-'+group;mkdirSync(out,{recursive:true});
const home=mkdtempSync(join(tmpdir(),'sono-motion-'));
const css=readFileSync(new URL('../web/style.css',import.meta.url),'utf8');
const embedded=css.match(/@font-face\{font-family:'Bad Script';src:url\(data:font\/ttf;base64,([A-Za-z0-9+/=]+)\)/);
assert(embedded,'Missing embedded Bad Script');
const font=join(home,'BadScript.ttf');writeFileSync(font,Buffer.from(embedded[1],'base64'));
FontLibrary.use('Bad Script',[font]);assert(FontLibrary.has('Bad Script'));
for(const [width,height] of [[720,720],[1080,1080],[720,900],[1080,1350]]){
 const boxes=miamiCaptionBoxes(width,height),real=new Canvas(width,height).getContext('2d'),calls=[];
 const context=new Proxy(real,{get(target,key){
  if(key==='fillText')return (...args)=>{calls.push(args);return target.fillText(...args)};
  const value=Reflect.get(target,key,target);return typeof value==='function'?value.bind(target):value;
 },set(target,key,value){return Reflect.set(target,key,value,target)}});
 for(const box of [boxes.artist,boxes.track]){
  assert(box.safeInk);
  for(const title of ['Имя исполнителя','Әнші Ғажап Құнды әуен','Artist Name']){
   calls.length=0;sceneCaption(context,title,box,[{font:'"Bad Script", Arial, sans-serif',weight:'400',color:'#fff'}]);
   assert.equal(calls.map(args=>args[0]).join('').replace(/\s/g,''),title.replace(/\s/g,''),'Lost caption '+title);
   assert(calls.every(args=>args.length===3),'Unexpected secondary width limit');
  }
 }
}
function checkMovie(filename,fps){
 const {streams}=JSON.parse(runMedia('ffprobe',['-v','error','-show_streams','-of','json',filename]).toString('utf8'));
 const v=streams.find(s=>s.codec_type==='video'),a=streams.find(s=>s.codec_type==='audio');
 assert(v&&a,filename+' missing stream');assert.equal(v.width,w);assert.equal(v.height,h);assert.equal(v.codec_name,'h264');
 const [num,den]=v.avg_frame_rate.split('/').map(Number);assert.equal(num/den,fps);
 const count=frameCount(fps),duration=count/fps;
 assert.equal(Number(v.nb_frames),count,filename+' frame count');assert.equal(a.codec_name,'aac');
 assert(Math.abs(Number(v.duration)-duration)<.001&&Math.abs(Number(a.duration)-duration)<.05,filename+' duration mismatch');
}
const samples=new Float32Array(Math.round(sr*seconds));
// Match the production analysis/export contract: integer PCM sample count,
// ceil at 60 Hz, then ceil(n/2) for 30 FPS. Never compare to fractional frames.
const analysisFrames=Math.ceil(samples.length/(sr/60));
const frameCount=rate=>Math.ceil(analysisFrames*rate/60);
const audioPad=rate=>'apad=whole_len='+Math.round(frameCount(rate)*sr/rate);

const accents=landscape?Array.from({length:(group===15||group>=36)?Math.floor((seconds-.8)/.5):28},(_,i)=>.5+i*.5):[.5,1,1.5,2];
for(let i=0;i<samples.length;i++){
 const t=i/sr;
 const end=landscape?seconds-.65:2.35;
 if(t>=.25&&t<end){
  const fade=Math.min(1,(t-.25)/.06,(end-t)/.09);
  samples[i]=fade*(.065*Math.sin(2*Math.PI*440*t)+.035*Math.sin(2*Math.PI*2300*t));
  for(const a of accents){const u=t-a;if(u>=0&&u<.09)samples[i]+=.72*Math.sin(2*Math.PI*70*u)*Math.exp(-u*26);}
 }
}
const wav=Buffer.alloc(44+samples.length*2);
wav.write('RIFF',0);wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(sr,24);wav.writeUInt32LE(sr*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(samples.length*2,40);
for(let i=0;i<samples.length;i++){const n=Math.round(Math.max(-1,Math.min(1,samples[i]))*32767);wav.writeInt16LE(n,44+i*2);samples[i]=n/32768;}
const audio=join(out,'review.wav');writeFileSync(audio,wav);
const source=readFileSync(new URL('../web/audio-worker.js',import.meta.url),'utf8');
let data;const self={postMessage(v){if(v.error)throw Error(v.error);if(v.done)data=v;}};
vm.runInNewContext(source,{self,Math,Float32Array,Float64Array,Array,Number});
self.onmessage({data:{samples,rate:sr,duration:seconds}});
assert.equal(data.n,analysisFrames);
const beats=[];for(let i=0;i<data.n;i++)if(data.frames[i*data.stride+70]===1)beats.push(i/60);
for(const a of accents)assert(beats.some(t=>Math.abs(t-a)<=.075),'Missing bass accent '+a);
function sceneSignal(p,t){
 const s=signalAt(data,t);s.duration=seconds;
 if(p.scene==='glitch')s.glitchBassEnvelope=glitchBassEnvelopeAt(data,t,null,p.reactivity);
 if(p.scene==='violetTree')s.violetTreeEvents=violetTreeEvents(data,t);
 if(p.scene==='stage')s.stageEvents=stageEventsAt(data,t);
 if(p.scene==='sunset')s.sunsetPulse=sunsetPulseAt(data,t);
 if(p.scene==='club')s.clubBassPulse=sunsetPulseAt(data,t);
 if(p.scene==='avatar')s.avatarBassPulse=sunsetPulseAt(data,t);
 if(p.scene==='nightDrive')s.nightDriveTailLevels=nightDriveTailLevelsAt(data,t);
 if(p.scene==='blueSpeaker')s.speakerBurst=speakerBurstAt(data,t);
 if(p.scene==='desertResonance')s.desertRings=desertPulseHistory(data,t);
 if(p.scene==='neonHex')s.neonHexHistory=neonHexPulseHistory(data,t);
 if(p.scene==='filmDolls')s.filmDollMotion=filmDollMotionAt(data,t);
 if(p.scene==='stormWave')s.stormStrike=stormStrike(data,t);
 if(p.scene==='thunderLetters')s.thunderEvents=thunderEventsAt(data,t);
 if(p.scene==='neonDance')s.neonDanceMusic=neonDanceMusicAt(data,t);
 return s;
}
const child=startTestServer(home);
const report=[];
function hash(bytes){return createHash('sha256').update(bytes).digest('hex');}
function difference(a,b){let sum=0,n=0;for(let i=0;i<a.length;i+=4*11){sum+=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);n+=3;}return sum/n;}
try{
 const base=await child.ready;
 const response=await fetch(base+'/api/presets');assert(response.ok);
 const {presets,errors}=await response.json();assert.equal(errors.length,0);assert.equal(presets.length,116);assert(!presets.some(p=>p.id==='13-skull'||p.scene==='skull'));
 const cover=new Canvas(256,256),g=cover.getContext('2d'),grad=g.createLinearGradient(0,0,256,256);
 grad.addColorStop(0,'#0b4368');grad.addColorStop(1,'#ec9067');g.fillStyle=grad;g.fillRect(0,0,256,256);
 g.fillStyle='#f5d09f';g.beginPath();g.arc(128,96,54,0,Math.PI*2);g.fill();g.fillStyle='#162638';g.fillRect(45,175,166,60);
 const socialGroups=Array.from({length:groupCount},(_,shard)=>presets.filter((_,i)=>i%groupCount===shard));
 const allSharded=socialGroups.flat();assert.equal(allSharded.length,presets.length);assert.equal(new Set(allSharded.map(p=>p.id)).size,presets.length,'Every stock preset belongs to exactly one shard');
 const selected=expectedCollection?presets.filter(p=>expectedCollection.includes(p.id)):landscape?presets.filter(p=>p.id===(group===35?'46-violet-tree':group===34?'45-beam-title':group===33?'44-thunder-letters':group===32?'43-neon-dance':group===31?'42-film-dolls':group===30?'41-alien-chamber':group===29?'40-digital-floor':group===28?'39-santa-beat':group===27?'38-violet-orbit':group===26?'37-cyan-crowd':group===25?'36-crimson-vinyl':group===24?'35-sunset-vinyl':group===23?'34-retro-lights':group===22?'33-neon-hex':group===21?'32-blue-rock':group===20?'31-mystic-candle':group===19?'30-storm-haze':group===18?'29-alpine-resonance':group===17?'28-moonlit-resonance':group===14?'25-night-drive':group===13?'24-turbine-corridor':group===12?'23-chrome-dj':group===11?'22-silver-orbit':group===10?'21-amber-tunnel':group===9?'20-white-relief':group===8?'19-dark-waters':group===7?'18-electric':group===6?'17-backstage':group===5?'16-snow-forest':group===4?'15-christmas':group===3?'14-lake':group===2?'07-miami':group===1?'11-paper':'12-prism')):socialGroups[group];
 if(expectedCollection)assert.deepEqual(selected.map(p=>p.id).sort(),[...expectedCollection].sort(),'Every assigned collection preset must exist before rendering');
 for(const p of selected){
  const model=Object.fromEntries(p.texts.map(f=>[f.id,f.type==='lyrics'?'[00:00.00] Әуен / Music / Музыка\n[00:01.50] Жаңа ән / New song':f.default||'Әуен / Music']));
  if(landscape){model.artist='ARTIST NAME';model.track='SONG NAME';if(p.id==='12-prism')model.title='MUSIC';if(p.id==='15-christmas'){model.title='Christmas';model.subtitle='Wish';}if(p.id==='17-backstage'){model.artist='AUTHOR NAME';model.title='SONG NAME';model.extra='REMIX';}}
  if(p.id==='46-violet-tree'){model.artist='';model.track='';}
  const images=landscape?{}:Object.fromEntries((p.images||[]).map(f=>[f.id,cover]));if(p.id==='45-beam-title')Object.assign(images,await loadBeamTitleAssets(base,p));if(p.id==='17-backstage')images[BACKSTAGE_ASSET]=await loadBackstageAsset(base,p);if(p.id==='19-dark-waters')Object.assign(images,await loadDarkWatersAssets(base,p));if(p.id==='09-cassette')images[CASSETTE_ASSET]=await loadCassetteAsset(base,p);if(p.id==='14-lake')images[LAKE_PERSON_ASSET]=await loadLakePersonAsset(base,p);if(p.id==='15-christmas')images[CHRISTMAS_ART_ASSET]=await loadChristmasArt(base,p);if(p.id==='23-chrome-dj')images[CHROME_DJ_ASSET]=await loadChromeDjArt(base,p);if(p.id==='02-sunset')images[SUNSET_WATER_ASSET]=await loadSunsetWater(base,p);if(p.id==='04-club')images[CLUB_DRIVER_ASSET]=await loadClubDriver(base,p);if(p.id==='06-hud')images[HUD_BACKGROUND_ASSET]=await loadHudBackground(base,p);if(p.id==='22-silver-orbit'){delete images.cover;delete images.background;images[SILVER_ORBIT_ASSET]=await loadSilverOrbitAsset(base,p);}if(p.id==='24-turbine-corridor')images[TURBINE_ATLAS_ASSET]=await loadTurbineAtlas(base,p);if(p.id==='25-night-drive')images[NIGHT_DRIVE_ASSET]=await loadNightDriveArt(base,p);if(p.id==='28-moonlit-resonance')images[MOONLIT_ASSET]=await loadMoonlitArt(base,p);if(p.id==='29-alpine-resonance')images[ALPINE_ASSET]=await loadAlpineArt(base,p);if(p.id==='30-storm-haze')images[STORM_ASSET]=await loadStormArt(base,p);if(p.id==='31-mystic-candle')Object.assign(images,await loadMysticAssets(base,p));if(p.id==='32-blue-rock'){delete images.cover;images[BLUE_ROCK_ASSET]=await loadBlueRockArt(base,p);}if(p.id==='33-neon-hex'){delete images.cover;Object.assign(images,await loadNeonHexAssets(base,p));}if(p.id==='34-retro-lights')Object.assign(images,await loadRetroArt(base,p));if(p.id==='40-digital-floor')Object.assign(images,await loadDigitalFloorArt(base,p));if(p.id==='41-alien-chamber')Object.assign(images,await loadAlienChamberAssets(base,p));if(p.id==='42-film-dolls')Object.assign(images,await loadFilmDollsAssets(base,p));if(p.id==='43-neon-dance')Object.assign(images,await loadNeonDanceAssets(base,p));if(p.id==='44-thunder-letters')Object.assign(images,await loadThunderAssets(base,p));if(p.id==='38-violet-orbit')Object.assign(images,await loadVioletAssets(base,p));if(p.id==='37-cyan-crowd'){delete images.background;Object.assign(images,await loadCyanCrowdArt(base,p));}if(p.id==='35-sunset-vinyl'||p.id==='36-crimson-vinyl'){delete images.cover;delete images.background;Object.assign(images,await loadVinylAssets(base,p));}
  await loadMissingReviewImages(base,p,images,loadImage,reviewImages);
  const frame=new Canvas(w,h),ctx=frame.getContext('2d');
  const renderFrame=(signal,time)=>{ctx.reset();render(ctx,p,model,signal,time,w,h,images);};
  if(p.scene==='stage')await prepareStageTextures(ctx);
  const filename=join(out,p.id+'-60fps.mp4');
  const encoder=startMediaEncoder('ffmpeg',['-hide_banner','-loglevel','error','-nostdin','-f','rawvideo','-pixel_format','rgba','-video_size',w+'x'+h,'-framerate','60','-i','pipe:0','-i',audio,'-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-af',audioPad(60),'-c:a','aac','-y',filename],{label:p.id+' 60fps'});
  let previous=null,identical=0;const deltas=[],samplesAt={},reference=new Map();
  try{
   for(let i=0;i<frameCount(fps);i++){
    const t=i/fps;renderFrame(sceneSignal(p,t),t);
    const bytes=captureFrame(ctx);
    if(previous){const delta=difference(previous,bytes);deltas.push(delta);if(previous.equals(bytes))identical++;}
    if(i%2===0||i===frameCount(fps)-1)reference.set(i,hash(bytes));
    if(i%120===0)console.log(p.id+' 60fps '+i+'/'+frameCount(60));
    if([30,60,90,120].includes(i)){
     const quiet=emptySignal();quiet.duration=seconds;renderFrame(quiet,t);
     samplesAt[i]=difference(bytes,readRaster(ctx,0,0,w,h).data);
    }
    previous=bytes;
    await encoder.write(bytes);
   }
   await encoder.finish();
  }finally{await encoder.close();}
  assert(identical<deltas.length*.9,p.id+' almost entirely frozen');
  assert(Object.values(samplesAt).some(x=>x>0),p.id+' no measured audio response');
  for(const [i,expected] of [...reference].filter(([i])=>[0,30,60,90,120,frameCount(fps)-1].includes(i)).reverse()){
   const t=i/fps;renderFrame(sceneSignal(p,t),t);
   assert.equal(hash(readRaster(ctx,0,0,w,h).data),expected,p.id+' seek frame '+i);
  }
  // Render 30 FPS independently at the same absolute timestamps; verify
  // every even frame against the original 60 FPS sequence before encoding.
  const half=startMediaEncoder('ffmpeg',['-hide_banner','-loglevel','error','-nostdin','-f','rawvideo','-pixel_format','rgba','-video_size',w+'x'+h,'-framerate','30','-i','pipe:0','-i',audio,'-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-af',audioPad(30),'-c:a','aac','-y',join(out,p.id+'-30fps.mp4')],{label:p.id+' 30fps'});
  try{
   for(let i=0;i<frameCount(30);i++){
    const t=i/30;renderFrame(sceneSignal(p,t),t);
    const bytes=captureFrame(ctx);
    assert.equal(hash(bytes),reference.get(i*2),p.id+' 30/60 FPS mismatch '+i);
    if(i%120===0)console.log(p.id+' 30fps '+i+'/'+frameCount(30));
    await half.write(bytes);
   }
   await half.finish();
  }finally{await half.close();}
  checkMovie(filename,60);checkMovie(join(out,p.id+'-30fps.mp4'),30);
  const sorted=[...deltas].sort((a,b)=>a-b),item={id:p.id,shape,w,h,frames:frameCount(fps),identical,medianDelta:sorted[Math.floor(sorted.length/2)],p95Delta:sorted[Math.floor(sorted.length*.95)],maxDelta:sorted.at(-1),audioContrast:samplesAt,seekDeterministic:true,matching30FpsFrames:frameCount(30)};
  report.push(item);writeFileSync(join(out,'metrics.json'),JSON.stringify({beats,scenes:report},null,2));console.log(JSON.stringify(item));
 }
 assert.equal(report.length,landscape?(expectedCollection?expectedCollection.length:1):Math.floor((presets.length+groupCount-1-group)/groupCount));
 assert.deepEqual(report.map(item=>item.id),selected.map(p=>p.id),'Each selected scene must produce its own checked movies');
}finally{try{await child.stop();rmSync(home,{recursive:true,force:true});}finally{console.log('Native bitmap source statistics',bitmapSources.stats());bitmapSources.restore();}}
