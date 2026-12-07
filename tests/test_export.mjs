import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {mkdtempSync,rmSync,readdirSync,mkdirSync,writeFileSync,readFileSync,realpathSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,isAbsolute} from 'node:path';
import {render,emptySignal,signalAt} from '../web/engine.js';
import {runInNewContext} from 'node:vm';
import {loadCyanCrowdArt} from './cyan_crowd_art.mjs';
const {Canvas}=createRequire(import.meta.url)('skia-canvas');
// Python Path.resolve() returns the actual Windows long path even when
// Node's TEMP contains an 8.3 alias. Compare physical directories, not
// spelling or lowercased paths (which can hide distinct directories).
function assertSameFolder(actual,expected){
  for(const path of [actual,expected]){
    assert.equal(typeof path,'string');assert(isAbsolute(path),'Expected absolute folder path');
    assert(statSync(path).isDirectory(),'Expected an existing directory');
  }
  assert.equal(realpathSync.native(actual),realpathSync.native(expected),'Output folder identity');
}
const home=mkdtempSync(join(tmpdir(),'sono-export-'));
const py=spawn(process.env.PYTHON||'python',[fileURLToPath(new URL('../server.py',import.meta.url)),'--no-browser'],{env:{...process.env,SONOMOTION_HOME:home},stdio:['ignore','pipe','inherit']});
try {
  const [chunk]=await once(py.stdout,'data');const base=chunk.toString().trim().replace(/\/$/,'');assert(base.startsWith('http://127.0.0.1:'));
  const info=await (await fetch(base+'/api/info')).json();assert(info.ffmpeg);
  const {presets}=await (await fetch(base+'/api/presets')).json();
  async function post(path,body=Buffer.alloc(0)){const r=await fetch(base+path,{method:'POST',headers:{'X-MVS-Token':info.token},body});const data=await r.json();assert(r.ok,JSON.stringify(data));return data;}
  const sr=24000,frames=24,n=sr*frames/60,wav=Buffer.alloc(44+n*2);
  wav.write('RIFF');wav.writeUInt32LE(36+n*2,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(sr,24);wav.writeUInt32LE(sr*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(n*2,40);
  for(let i=0;i<n;i++)wav.writeInt16LE(Math.round(8000*Math.sin(i*2*Math.PI*70/sr)),44+i*2);
  const defaultOutput=info.output,chosen=join(home,'Выбранная папка видео');mkdirSync(chosen);
  const sentinel=join(chosen,'existing.mp4');writeFileSync(sentinel,'original');
  const setOutput=await post('/api/output-folder',JSON.stringify({path:chosen}));assertSameFolder(setOutput.output,chosen);
  assertSameFolder(realpathSync.native(chosen),chosen);
  assert.throws(()=>assertSameFolder(defaultOutput,chosen),assert.AssertionError,'Different output folder must be rejected');
  console.log('Output folder identity: native realpath and distinct-directory rejection PASS');
  info.output=(await (await fetch(base+'/api/info')).json()).output;assertSameFolder(info.output,chosen);assert.equal(info.output,setOutput.output);
  for(const path of ['relative',join(home,'missing'),join(home,'.export-work')]){
    const bad=await fetch(base+'/api/output-folder',{method:'POST',headers:{'X-MVS-Token':info.token},body:JSON.stringify({path})});assert.equal(bad.status,400);await bad.text();
  }
  const noToken=await fetch(base+'/api/output-folder',{method:'POST',body:JSON.stringify({path:defaultOutput})});assert.equal(noToken.status,403);await noToken.text();
  const before=readdirSync(info.output);
  const cancelled=await post('/api/export/start?w=1280&h=720&frames=24&title=cancel-test',wav);
  assert.deepEqual(readdirSync(info.output),before,'No service directory in the destination during encoding');
  const busy=await fetch(base+'/api/output-folder',{method:'POST',headers:{'X-MVS-Token':info.token},body:JSON.stringify({path:defaultOutput})});assert.equal(busy.status,400);await busy.text();
  const cancelFrame=new Canvas(1280,720).toBufferSync('jpg',{quality:.92});
  await post('/api/export/frames?id='+cancelled.id+'&start=0&count=1',cancelFrame);
  assert.equal((await post('/api/export/cancel?id='+cancelled.id)).ok,true);
  assert.deepEqual(readdirSync(info.output),before);
  const late=await fetch(base+'/api/export/frames?id='+cancelled.id+'&start=1&count=1',{method:'POST',headers:{'X-MVS-Token':info.token},body:cancelFrame});assert.equal(late.status,400);await late.text();
  for(const [id,w,h] of [['08b-boombox',1280,720],['09-cassette',1080,1920],['05-halo',1920,1080],['08-avatar',720,1280]]){
    const p=presets.find(x=>x.id===id);assert(p,id);const c=new Canvas(w,h),ctx=c.getContext('2d'),s=emptySignal();s.energy=.6;s.bass=.75;s.mid=.4;s.bands.fill(.5);
    const j=await post(`/api/export/start?w=${w}&h=${h}&frames=${frames}&title=smoke`,wav);
    assert.equal((await post('/api/export/touch?id='+j.id)).ok,true);
    const single=c.toBufferSync('jpg',{quality:.92});
    async function rejectBatch(bytes,count){const bad=await fetch(base+'/api/export/frames?id='+j.id+'&count='+count+'&start=0',{method:'POST',headers:{'X-MVS-Token':info.token},body:bytes});assert.equal(bad.status,400);await bad.text();}
    await rejectBatch(Buffer.concat([single,single]),1);
    await rejectBatch(single,2);
    await rejectBatch(single.subarray(0,single.length-2),1);
    await rejectBatch(new Canvas(64,64).toBufferSync('jpg'),1);
    const incomplete=await fetch(base+'/api/export/finish?id='+j.id,{method:'POST',headers:{'X-MVS-Token':info.token},body:Buffer.alloc(0)});assert.equal(incomplete.status,400);await incomplete.text();
    for(let start=0;start<frames;start+=6){const batch=[];for(let i=start;i<start+6;i++){s.beat=i%12===0?1:0;render(ctx,p,{artist:'Artist',track:'Track'},s,i/60,w,h,{});batch.push(c.toBufferSync('jpg',{quality:.92}));}await post(`/api/export/frames?id=${j.id}&count=6&start=${start}`,Buffer.concat(batch));}
    const done=await post(`/api/export/finish?id=${j.id}`);const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',join(info.output,done.file)]));
    const v=probe.streams.find(x=>x.codec_type==='video'),a=probe.streams.find(x=>x.codec_type==='audio');assert.equal(v.codec_name,'h264');assert.equal(a.codec_name,'aac');assert.equal(v.width,w);assert.equal(v.height,h);assert.equal(v.r_frame_rate,'60/1');assert.equal(+v.nb_frames,frames);assert(Math.abs(+probe.format.duration-frames/60)<.07);console.log(id,w,h,'MP4 H264/AAC 60 FPS PASS');
    const stale=await fetch(base+'/api/export/touch?id='+j.id,{method:'POST',headers:{'X-MVS-Token':info.token}});assert.equal(stale.status,400);await stale.text();
  }
  for(const [w,h,quality] of [[720,720,'standard'],[720,900,'maximum']]){
    const fps=30,count=12,p=presets.find(x=>x.id==='05-halo'),c=new Canvas(w,h),ctx=c.getContext('2d');
    const j=await post('/api/export/start?w='+w+'&h='+h+'&frames='+count+'&fps='+fps+'&quality='+quality+'&title=social-test',wav);
    for(let start=0;start<count;start+=6){const batch=[];for(let i=start;i<start+6;i++){render(ctx,p,{artist:'Әнші',track:'Музыка'},emptySignal(),i/fps,w,h,{});batch.push(c.toBufferSync('jpg',{quality:.94}));}await post('/api/export/frames?id='+j.id+'&count=6&start='+start,Buffer.concat(batch));}
    const done=await post('/api/export/finish?id='+j.id),probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',join(info.output,done.file)])),v=probe.streams.find(x=>x.codec_type==='video');
    assert.equal(v.width,w);assert.equal(v.height,h);assert.equal(v.r_frame_rate,'30/1');assert.equal(+v.nb_frames,count);assert.equal(v.codec_name,'h264');assert.equal(probe.streams.find(x=>x.codec_type==='audio').codec_name,'aac');assert(Math.abs(+probe.format.duration-count/fps)<.07);
    console.log('Social format',w,h,quality,'30 FPS MP4 PASS');
  }
  // Exercise the actual shipped cyan concert through the HTTP export route.
  const cyanPreset=presets.find(x=>x.id==='37-cyan-crowd'),cyanMedia=await loadCyanCrowdArt(base,cyanPreset);
  const cyanModel={artist:'Әнші / ARTIST',track:'Музыка'};
  for(const [w,h,fps] of [[1280,720,60],[1080,1920,30]]){
    const count=Math.round(n/sr*fps),c=new Canvas(w,h),ctx=c.getContext('2d');
    const signal=emptySignal();signal.bass=.75;signal.energy=.65;signal.mid=.45;signal.high=.30;signal.bands.fill(.45);
    const filesBefore=readdirSync(info.output),job=await post('/api/export/start?w='+w+'&h='+h+'&frames='+count+'&fps='+fps+'&title=cyan-concert-'+fps,wav);
    let first,last;
    for(let start=0;start<count;start+=6){
      const batch=[],size=Math.min(6,count-start);
      for(let i=start;i<start+size;i++){
        signal.onset=i%Math.max(1,Math.round(fps/10))===0?.85:0;
        render(ctx,cyanPreset,cyanModel,signal,i/fps,w,h,cyanMedia);
        const jpg=c.toBufferSync('jpg',{quality:.92});if(i===0)first=jpg;last=jpg;batch.push(jpg);
      }
      const ack=await post('/api/export/frames?id='+job.id+'&start='+start+'&count='+size,Buffer.concat(batch));assert.equal(ack.written,start+size);
    }
    assert(!first.equals(last),'live concert must change during actual export');
    const done=await post('/api/export/finish?id='+job.id),movie=join(info.output,done.file);
    assert.deepEqual(readdirSync(info.output).filter(x=>!filesBefore.includes(x)),[done.file],'one final MP4 per export');
    const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_streams','-show_format','-of','json',movie]));
    const v=probe.streams.find(x=>x.codec_type==='video'),a=probe.streams.find(x=>x.codec_type==='audio');
    assert.equal(probe.streams.length,2);assert.equal(v.codec_name,'h264');assert.equal(a.codec_name,'aac');assert.equal(v.width,w);assert.equal(v.height,h);assert.equal(v.r_frame_rate,fps+'/1');assert.equal(+v.nb_read_frames,count);assert(Math.abs(+probe.format.duration-count/fps)<.07);
    execFileSync('ffmpeg',['-v','error','-xerror','-i',movie,'-f','null','-']);
    const pcm=execFileSync('ffmpeg',['-v','error','-i',movie,'-map','0:a:0','-ac','1','-ar',String(sr),'-f','s16le','pipe:1']);
    assert(pcm.length>=n*2*.95&&pcm.length<=n*2*1.25,'complete decoded audio duration');
    let maxSample=0;for(let i=0;i+1<pcm.length;i+=2)maxSample=Math.max(maxSample,Math.abs(pcm.readInt16LE(i)));
    assert(maxSample>1000,'decoded audio is not silent');
    console.log('Cyan concert: actual assets, moving frames, one MP4, decoded audio/video',w,h,fps,'FPS PASS');
  }
  // Exercise Violet Orbit with actual PCM analysis, real shipped graphics and the normal MP4 route.
  const violetPreset=presets.find(x=>x.id==='38-violet-orbit'),violetMedia={};
  assert.deepEqual(violetPreset.assets,['violet-orbit-puck.webp','violet-orbit-atmosphere.webp','violet-orbit-optics.webp']);
  for(const [name,width,height] of [['violet-orbit-puck.webp',640,510],['violet-orbit-atmosphere.webp',512,288],['violet-orbit-optics.webp',256,32]]){
    const response=await fetch(base+'/asset/'+violetPreset.id+'/'+name);assert(response.ok,name);
    const image=await createRequire(import.meta.url)('skia-canvas').loadImage(Buffer.from(await response.arrayBuffer()));
    assert.equal(image.width,width);assert.equal(image.height,height);violetMedia[name]=image;
  }
  const violetN=sr*.6,violetWav=Buffer.alloc(44+violetN*2),violetPCM=new Float32Array(violetN);
  wav.copy(violetWav,0,0,44);violetWav.writeUInt32LE(violetWav.length-8,4);violetWav.writeUInt32LE(violetWav.length-44,40);
  for(let i=0;i<violetN;i++){
    const t=i/sr,sample=Math.round(32767*(.22*Math.sin(t*2*Math.PI*70)+(.1+.08*Math.sin(t*2*Math.PI*3))*Math.sin(t*2*Math.PI*530)+(.1+.07*Math.cos(t*2*Math.PI*4))*Math.sin(t*2*Math.PI*4200)));
    violetWav.writeInt16LE(sample,44+i*2);violetPCM[i]=sample/32768;
  }
  let violetAnalysis;const self={postMessage(v){if(v.error)throw Error(v.error);if(v.done)violetAnalysis=v;}};
  runInNewContext(readFileSync(new URL('../web/audio-worker.js',import.meta.url),'utf8'),{self,Math,Float32Array,Float64Array,Array,Number});
  self.onmessage({data:{samples:violetPCM,rate:sr,duration:violetN/sr}});assert.equal(violetAnalysis.n,36);
  const measured=Array.from({length:violetAnalysis.n},(_,i)=>signalAt(violetAnalysis,i/60));
  assert(Math.max(...measured.map(s=>s.mid))>.1&&Math.max(...measured.map(s=>s.high))>.1,'real mid/high signal');
  for(const [w,h,fps] of [[1280,720,60],[1080,1920,30]]){
    const count=Math.round(violetN/sr*fps),canvas=new Canvas(w,h),ctx=canvas.getContext('2d'),model={artist:'ӘНШІ / ARTIST',track:'Музыка'};
    const filesBefore=readdirSync(info.output),job=await post('/api/export/start?w='+w+'&h='+h+'&frames='+count+'&fps='+fps+'&title=violet-orbit-'+fps,violetWav);
    let first,last;
    for(let start=0;start<count;start+=6){
      const batch=[],size=Math.min(6,count-start);
      for(let i=start;i<start+size;i++){
        render(ctx,violetPreset,model,signalAt(violetAnalysis,i/fps),i/fps,w,h,violetMedia);
        const jpg=canvas.toBufferSync('jpg',{quality:.92});if(i===0)first=jpg;last=jpg;batch.push(jpg);
      }
      const ack=await post('/api/export/frames?id='+job.id+'&start='+start+'&count='+size,Buffer.concat(batch));assert.equal(ack.written,start+size);
    }
    assert(!first.equals(last),'Violet live music must animate during export');
    const done=await post('/api/export/finish?id='+job.id),movie=join(info.output,done.file);
    assert.deepEqual(readdirSync(info.output).filter(x=>!filesBefore.includes(x)),[done.file],'one final Violet MP4');
    const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_streams','-show_format','-of','json',movie]));
    const v=probe.streams.find(x=>x.codec_type==='video'),a=probe.streams.find(x=>x.codec_type==='audio');
    assert.equal(probe.streams.length,2);assert.equal(v.codec_name,'h264');assert.equal(a.codec_name,'aac');assert.equal(v.width,w);assert.equal(v.height,h);assert.equal(v.r_frame_rate,fps+'/1');assert.equal(+v.nb_read_frames,count);assert(Math.abs(+probe.format.duration-count/fps)<.07);
    execFileSync('ffmpeg',['-v','error','-xerror','-i',movie,'-f','null','-']);
    const decoded=execFileSync('ffmpeg',['-v','error','-i',movie,'-map','0:a:0','-ac','1','-ar',String(sr),'-f','s16le','pipe:1']);
    assert(decoded.length>=violetN*2*.95&&decoded.length<=violetN*2*1.25,'complete Violet audio');
    let peak=0;for(let i=0;i+1<decoded.length;i+=2)peak=Math.max(peak,Math.abs(decoded.readInt16LE(i)));assert(peak>1000,'Violet audio is not silent');
    console.log('Violet Orbit: actual PCM analysis, three stock assets, one MP4, complete audio/video',w,h,fps,'FPS PASS');
  }
  const longFrames=1201,longSamples=longFrames*400,longWav=Buffer.alloc(44+longSamples*2);
  wav.copy(longWav,0,0,44);longWav.writeUInt32LE(longWav.length-8,4);longWav.writeUInt32LE(longWav.length-44,40);
  for(let i=0;i<longSamples;i++)longWav.writeInt16LE(Math.round(4000*Math.sin(i*2*Math.PI*440/sr)),44+i*2);
  const longJob=await post('/api/export/start?w=1280&h=720&frames='+longFrames+'&title=extended-smoke',longWav);
  const staticFrame=new Canvas(1280,720).toBufferSync('jpg',{quality:.92});
  for(let start=0;start<longFrames;start+=12){
    const count=Math.min(12,longFrames-start);
    const ack=await post('/api/export/frames?id='+longJob.id+'&start='+start+'&count='+count,Buffer.concat(Array(count).fill(staticFrame)));
    assert.equal(ack.written,start+count);
  }
  const longDone=await post('/api/export/finish?id='+longJob.id);
  const longProbe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',join(info.output,longDone.file)]));
  const lv=longProbe.streams.find(x=>x.codec_type==='video'),la=longProbe.streams.find(x=>x.codec_type==='audio');
  assert.equal(lv.codec_name,'h264');assert.equal(la.codec_name,'aac');assert.equal(lv.r_frame_rate,'60/1');assert.equal(+lv.nb_frames,longFrames);assert(Math.abs(+longProbe.format.duration-longFrames/60)<.08);
  assert.equal(readFileSync(sentinel,'utf8'),'original');
  assert.equal(readdirSync(info.output).length,before.length+11);
  assert(readdirSync(info.output).every(x=>x.endsWith('.mp4')));
  assert.deepEqual(readdirSync(defaultOutput),[]);
  assert.deepEqual(readdirSync(join(home,'.export-work')),[]);
  const storedOutput=JSON.parse(readFileSync(join(home,'.output-folder.json'),'utf8')).path;
  assertSameFolder(storedOutput,chosen);assert.equal(storedOutput,setOutput.output);
  console.log('Extended 1201-frame HTTP export: chosen destination contains only 11 new MP4 files, original intact, private workspace cleaned PASS');
} finally {const closed=once(py,'exit');py.kill();await closed;rmSync(home,{recursive:true,force:true});}
