import {fireworkAt} from '../web/ice_fireworks.js';
import {startTestServer} from './test_server_process.mjs';
import assert from 'node:assert/strict';
import {Canvas,loadImage} from 'skia-canvas';
import {mkdtempSync,rmSync,readFileSync,copyFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {runMedia} from './test_media_process.mjs';
import vm from 'node:vm';
import {render,signalAt,emptySignal} from '../web/engine.js';
import {strike} from '../web/storm_wave.js';

const variant=[
 ['--storm-beacon','118-storm-beacon','stormBeacon','STORM BEACON'],
 ['--poly-peak','117-poly-peak','polyPeak','POLY PEAK'],
 ['--terra-sound','116-terra-sound','terraSound','TERRA SOUND'],
 ['--paper-autumn','115-paper-autumn','paperAutumn','PAPER AUTUMN'],
 ['--neon-oasis','114-neon-oasis','neonOasis','NEON OASIS'],
 ['--firefly-grove','113-firefly-grove','fireflyGrove','FIREFLY GROVE'],
 ['--vector-canyon','112-vector-canyon','vectorCanyon','VECTOR CANYON'],
 ['--rainbow-pasture','111-rainbow-pasture','rainbowPasture','RAINBOW VALLEY'],
 ['--paper-winter','110-paper-winter','paperWinter','PAPER NATURE'],
 ['--starlit-fir','109-starlit-fir','starlitFir','STARLIGHT'],
 ['--midnight-castle','108-midnight-castle','midnightCastle','MIDNIGHT'],
 ['--ice-fireworks','107-ice-fireworks','iceFireworks','FIREWORKS'],
 ['--luminous-stag','106-luminous-stag','luminousStag','LUMINOUS STAG'],
 ['--snow-hamlet','105-snow-hamlet','snowHamlet','WINTER NIGHT'],
 ['--prism-bauble','104-prism-bauble','prismBauble','PRISM'],
 ['--spectrum-fir','103-spectrum-fir','spectrumFir','SPECTRUM FIR'],
 ['--ginger-cottage','102-ginger-cottage','gingerCottage','GINGERBREAD'],
 ['--winter-woofer','101-winter-woofer','winterWoofer','WINTER BASS'],
 ['--frost-pines','100-frost-pines','frostPines','FROST PINES'],
 ['--snow-globe','99-snow-globe','snowGlobe','SNOW GLOBE'],
 ['--neon-noel','98-neon-noel','neonNoel','NEON NOEL'],
 ['--neon-summit','97-neon-summit','neonSummit','TERRA GRID'],
 ['--hot-spring','96-hot-spring','hotSpring','VOLCANIC ECHO'],
 ['--glow-meadow','95-glow-meadow','glowMeadow','GLOW MEADOW'],
 ['--sakura-lake','94-sakura-lake','sakuraLake','SAKURA LAKE'],
 ['--bamboo-zen','93-bamboo-zen','bambooZen','BAMBOO ZEN'],
 ['--neon-cove','92-neon-cove','neonCove','NEON COVE'],
 ['--jungle-glow','91-jungle-glow','jungleGlow','JUNGLE GLOW'],
 ['--aurora-beats','90-aurora-beats','auroraBeats','AURORA BEATS'],
 ['--neon-canyon','89-neon-canyon','neonCanyon','NEON CANYON'],
 ['--neon-woods','88-neon-woods','neonWoods','NEON WOODS'],
 ['--terra-gold','87-terra-gold','terraGold','TERRA GOLD'],
 ['--dj','23-chrome-dj','chromeDj',''],
 ['--flora','86-flora-beat','floraBeat','FLORA'],
 ['--lava','85-lava-sound','lavaSound','LAVA SOUND'],
 ['--valley','84-misty-valley','mistyValley','MISTY VALLEY'],
 ['--woods','83-echo-woods','echoWoods','ECHO WOODS']
].find(([flag])=>process.argv.includes(flag));
const [,id,scene,title]=variant||['','82-storm-wave','stormWave',''];
const home=mkdtempSync(join(tmpdir(),'sono-storm-'));
const server=startTestServer(home);
try {
 const base=await server.ready;
 const info=await (await fetch(base+'/api/info')).json();
 const catalog=await (await fetch(base+'/api/presets')).json();
 const p=catalog.presets.find(p=>p.id===id);
 assert.equal(p.scene,scene);
 const images={};
 for(const name of p.assets){
  const response=await fetch(base+'/asset/'+p.id+'/'+name+'?rev='+p._revision);
  assert(response.ok);
  images[name]=await loadImage(Buffer.from(await response.arrayBuffer()));
 }
 if(scene==='chromeDj'){
  const sheets=[images['dj-dance-0.webp'],images['dj-dance-1.webp']];
  assert(sheets.every(im=>im.width===3072&&im.height===3840));
  for(const [w,h] of [[960,540],[540,960],[540,540],[540,675]]){
   const c=new Canvas(w,h).getContext('2d'),draw=c.drawImage.bind(c);
   let calls=[];
   c.drawImage=(im,...params)=>{if(sheets.includes(im))calls.push([sheets.indexOf(im),...params,c.getTransform()]);draw(im,...params);};
   for(const n of [59,60,119,120,0,59]){
    calls=[];
    render(c,p,{},emptySignal(),n/30,w,h,images);
    assert.equal(calls.length,1);
    const [page,sx,sy,sw,sh,x,y,dw,dh,m]=calls[0];
    assert.deepEqual([page,sx,sy],[Math.floor(n/60)%2,n%6*512,Math.floor(n%60/6)*384]);
    assert(Math.abs(dw/dh-sw/sh)<1e-6 && x*m.a+m.e>=-.01 && (x+dw)*m.a+m.e<=w+.01 && y*m.d+m.f>=-.01 && (y+dh)*m.d+m.f<=h+.01);
   }
  }
 }
 const post=async(path,body=Buffer.alloc(0))=>{
  const r=await fetch(base+path,{method:'POST',headers:{'X-MVS-Token':info.token},body});
  const result=await r.json();assert(r.ok,JSON.stringify(result));return result;
 };
 const sr=24000,duration=process.env.STORM_REVIEW?4:1,n=sr*duration;
 const pcm=new Float32Array(n),wav=Buffer.alloc(44+n*2);
 wav.write('RIFF');wav.writeUInt32LE(36+n*2,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);
 wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(sr,24);wav.writeUInt32LE(sr*2,28);
 wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(n*2,40);
 const pulses=[.32,1.62,2.95].filter(t=>t<duration);
 for(const t of pulses)for(let i=0;i<sr*.27;i++){
  const at=Math.round(sr*t)+i;
  pcm[at]=.82*Math.sin(i*2*Math.PI*69/sr)*Math.exp(-14*i/sr);
  wav.writeInt16LE(Math.round(32767*pcm[at]),44+2*at);
 }
 let analysis;
 const self={postMessage(r){if(r.error)throw Error(r.error);if(r.done)analysis=r;}};
 vm.runInNewContext(readFileSync(new URL('../web/audio-worker.js',import.meta.url),'utf8'),{self,Float32Array,Float64Array,Uint16Array});
 self.onmessage({data:{samples:pcm,rate:sr,duration}});
 let maxBand=0;
 const strikes=new Set(),frames=duration*30;
 const job=await post('/api/export/start?w=1280&h=720&fps=30&frames='+frames+'&title=storm',wav);
 for(let start=0;start<frames;start+=6){
  const batch=[];
  for(let i=start;i<start+6;i++){
   const t=i/30,s=signalAt(analysis,t);
   if(scene==='iceFireworks')s.firework=fireworkAt(analysis,t);
   if(variant)maxBand=Math.max(maxBand,...s.bands);
   else s.stormStrike=strike(analysis,t);
   if(s.stormStrike)strikes.add(s.stormStrike.id);
   const c=new Canvas(1280,720);
   render(c.getContext('2d'),p,scene==='floraBeat'?{artist:title,track:'BEAT'}:variant?{title}:{artist:'STORM',track:'WAVE'},s,t,1280,720,images);
   batch.push(c.toBufferSync('jpg',{quality:.96}));
  }
  await post('/api/export/frames?id='+job.id+'&start='+start+'&count=6',Buffer.concat(batch));
 }
 const result=await post('/api/export/finish?id='+job.id);
 const video=join(info.output,result.file);
 if(process.env.STORM_REVIEW)copyFileSync(video,process.env.STORM_REVIEW);
 const streams=JSON.parse(runMedia('ffprobe',['-v','error','-show_streams','-of','json',video])).streams;
 assert(streams.some(s=>s.codec_name==='aac'));
 assert(streams.some(s=>s.codec_name==='h264'&&+s.nb_frames===frames&&s.width===1280&&s.height===720));
 if(variant){
  assert(maxBand>0);
  console.log(p.scene,'export PASS',frames);
 }else{
 console.log('Storm strikes',Array.from(strikes),'MP4 frames',frames);
 assert.equal(strikes.size,pulses.length);
 for(const t of pulses)assert([...strikes].some(f=>Math.abs(f/60-t)<.085));
 }
} finally {
 await server.stop();
 rmSync(home,{recursive:true,force:true});
}
