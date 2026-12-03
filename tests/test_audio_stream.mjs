import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createConnection} from 'node:net';
import vm from 'node:vm';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const home=mkdtempSync(join(tmpdir(),'sono-audio-test-'));
const child=spawn(process.env.PYTHON||'python',[fileURLToPath(new URL('../server.py',import.meta.url)),'--no-browser'],{env:{...process.env,SONOMOTION_HOME:home},stdio:['ignore','pipe','inherit']});
try {
  const [chunk]=await once(child.stdout,'data');const base=chunk.toString().trim().replace(/\/$/,'');assert(base.startsWith('http://127.0.0.1:'));
  const {token}=await (await fetch(base+'/api/info')).json();
  const post=(path,body)=>fetch(base+path,{method:'POST',headers:{'X-MVS-Token':token},body});
  const src=fs.readFileSync(new URL('../web/audio-worker.js',import.meta.url),'utf8');
  const sr=24000,duration=201.25,n=sr*duration,wav=Buffer.alloc(44+n*2);
  wav.write('RIFF');wav.writeUInt32LE(36+n*2,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(sr,24);wav.writeUInt32LE(sr*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(n*2,40);
  const pcm=new Float32Array(n);for(let i=0;i<n;i++){let t=i/sr;let x=t>=22&&t<27?0:Math.round((2500*Math.sin(t*2*Math.PI*(t<120?440:3000))+8000*Math.sin(t*2*Math.PI*70)*Math.exp(-(t%.5)*30)));wav.writeInt16LE(x,44+i*2);pcm[i]=x/32768;}
  function analyse(data){return new Promise((resolve,reject)=>{const self={postMessage(r){if(r.error)reject(Error(r.error));if(r.done)resolve(r);}};vm.runInNewContext(src,{self,Math,Float32Array,Float64Array,Uint16Array,Array,Number,URLSearchParams,AbortController,setTimeout,clearTimeout,fetch:(p,o)=>fetch(base+p,o)});self.onmessage({data});});}
  let r=await post('/api/audio/prepare',wav);assert(r.ok,await r.clone().text());const meta=await r.json();assert.equal(meta.samples,n);assert.equal(meta.duration,duration);
  const again=await post('/api/audio/prepare',wav);assert.equal(again.status,400);assert.match((await again.json()).error,/Предыдущий анализ/);
  const bad=await post('/api/audio/chunk?id='+meta.id+'&start=0&count=240001');assert.equal(bad.status,400);
  const noAuth=await fetch(base+'/api/audio/chunk?id='+meta.id+'&start=0&count=1',{method:'POST'});assert.equal(noAuth.status,403);
  // Simulated stalled response body must abort the worker request and never emit a completed analysis.
  const timeoutWorker=await new Promise((resolve,reject)=>{
    let requests=0;const self={postMessage(r){if(r.done)reject(Error('Unexpected completed analysis'));if(r.error)resolve({error:r.error,requests});}};
    vm.runInNewContext(src,{self,Math,Float32Array,Float64Array,Uint16Array,Array,Number,URLSearchParams,AbortController,setTimeout:fn=>setTimeout(fn,10),clearTimeout,fetch:async(p,o)=>{
      requests++;return {ok:true,arrayBuffer:()=>new Promise((res,rej)=>o.signal.addEventListener('abort',()=>rej(Error('aborted')),{once:true}))};
    }});
    self.onmessage({data:{remote:{id:meta.id,samples:meta.samples,token,disk:true},rate:sr,duration}});
  });
  assert.match(timeoutWorker.error,/Истекло время/);assert.equal(timeoutWorker.requests,1);
  const direct=await analyse({samples:pcm,rate:sr,duration});const streamed=await analyse({remote:{id:meta.id,samples:meta.samples,token},rate:sr,duration});
  assert.deepEqual(streamed.frames,direct.frames);assert.deepEqual(streamed.wave,direct.wave);
  const premature=await post('/api/audio/analysis/read?id='+meta.id+'&phase=normalized&start=0&count=600');assert.equal(premature.status,400);
  const cachedStart='/api/export/start?w=1280&h=720&frames='+direct.n+'&audio_session='+meta.id;
  assert.equal((await post(cachedStart)).status,400);
  const disk=await analyse({remote:{id:meta.id,samples:meta.samples,token,disk:true},rate:sr,duration});assert.equal(disk.disk,true);assert.equal(disk.n,direct.n);assert(direct.n>12000);assert.deepEqual(JSON.parse(JSON.stringify(disk.tempo)),JSON.parse(JSON.stringify(direct.tempo)));assert.deepEqual(JSON.parse(JSON.stringify(streamed.tempo)),JSON.parse(JSON.stringify(direct.tempo)));
  assert.deepEqual(JSON.parse(JSON.stringify(disk.tempoSections)),JSON.parse(JSON.stringify(direct.tempoSections)));
  assert.equal(disk.sunsetAttacks.length,disk.n);
  assert.deepEqual(Buffer.from(disk.sunsetAttacks),Buffer.from(direct.sunsetAttacks));
  assert.deepEqual(Buffer.from(streamed.sunsetAttacks),Buffer.from(direct.sunsetAttacks));
  assert.deepEqual(JSON.parse(JSON.stringify(streamed.tempoSections)),JSON.parse(JSON.stringify(direct.tempoSections)));
  assert.equal(disk.tempoSections.sections.length,Math.ceil(disk.n/1200));
  for(let start=0;start<disk.n;start+=600){const count=Math.min(600,disk.n-start);const response=await post('/api/audio/analysis/read?id='+meta.id+'&phase=normalized&start='+start+'&count='+count);assert(response.ok,await response.clone().text());const b=new Float32Array(await response.arrayBuffer());assert.deepEqual(b.subarray(0,count*71),direct.frames.subarray(start*71,(start+count)*71));assert.deepEqual(b.subarray(count*71),direct.wave.subarray(start*64,(start+count)*64));}
  assert.equal((await post('/api/audio/analysis/read?id='+meta.id+'&phase=normalized&start=1&count=600')).status,400);
  assert((await post('/api/audio/touch?id='+meta.id)).ok);
  const playbackStart='/api/playback/prepare?audio_session='+meta.id;
  assert.equal((await post(playbackStart,wav)).status,400);
  const compatible=await post(playbackStart);assert(compatible.ok,await compatible.clone().text());
  const preview=await compatible.json();const previewResponse=await fetch(base+preview.url);assert(previewResponse.ok);
  const previewBytes=await previewResponse.arrayBuffer();assert(previewBytes.byteLength>1000);
  assert((await post('/api/playback/release?id='+preview.id)).ok);
  assert.equal((await post(cachedStart,wav)).status,400);
  assert.equal((await post(cachedStart.replace('frames='+direct.n,'frames=1'))).status,400);
  for(let i=0;i<2;i++){
    const started=await post(cachedStart);assert(started.ok,await started.clone().text());
    const job=await started.json();assert((await post('/api/export/cancel?id='+job.id)).ok);
  }
  const replacement='/api/audio/prepare?replace='+meta.id;
  assert.equal((await post(replacement,Buffer.from('invalid audio'))).status,400);
  assert((await post('/api/audio/analysis/read?id='+meta.id+'&phase=normalized&start=0&count=600')).ok);
  const candidateResponse=await post(replacement,wav);assert(candidateResponse.ok,await candidateResponse.clone().text());
  const candidate=await candidateResponse.json();
  assert.notEqual(candidate.id,meta.id);
  assert.equal((await post(replacement,wav)).status,400);
  assert.equal((await post('/api/audio/prepare?replace='+candidate.id,wav)).status,400);
  // A slow analysis writer may not prevent other local operations or resurrect a released session.
  const endpoint=new URL(base),socket=createConnection({host:endpoint.hostname,port:Number(endpoint.port)});
  try{
    await once(socket,'connect');
    socket.write('POST /api/audio/analysis/write?id='+candidate.id+'&phase=raw&start=0&count=600 HTTP/1.0\r\nHost: '+endpoint.host+'\r\nX-MVS-Token: '+token+'\r\nContent-Length: 324000\r\n\r\n');
    await new Promise(resolve=>setTimeout(resolve,100));
    const release=await fetch(base+'/api/audio/release?id='+candidate.id,{method:'POST',headers:{'X-MVS-Token':token},signal:AbortSignal.timeout(3000)});
    assert(release.ok,await release.clone().text());
    const response=[];socket.on('data',b=>response.push(b));const ended=once(socket,'end');
    socket.end(Buffer.alloc(324000));
    const timer=setTimeout(()=>socket.destroy(Error('analysis response timeout')),5000);
    try{await ended;}finally{clearTimeout(timer);}
    assert(Buffer.concat(response).toString().startsWith('HTTP/1.0 400'));
  }finally{socket.destroy();}
  assert((await post('/api/audio/release?id='+candidate.id)).ok);
  assert((await post('/api/audio/analysis/read?id='+meta.id+'&phase=normalized&start=0&count=600')).ok);
  assert((await post('/api/audio/release?id='+meta.id)).ok);
  assert.equal((await post(playbackStart)).status,400);
  assert.equal((await post(cachedStart)).status,400);assert.equal((await post('/api/audio/chunk?id='+meta.id+'&start=0&count=1')).status,400);
  const input=join(home,'test.wav');fs.writeFileSync(input,wav);
  for(const [ext,codec] of [['mp3','libmp3lame'],['flac','flac'],['m4a','aac']]){const file=join(home,'test.'+ext);execFileSync('ffmpeg',['-v','error','-i',input,'-c:a',codec,file]);r=await post('/api/audio/prepare',readFileSync(file));assert(r.ok,await r.clone().text());const m=await r.json();assert(Math.abs(m.duration-duration)<.15);assert((await post('/api/audio/release?id='+m.id)).ok);}
  // Real native FFmpeg decode: normal tracks keep the original mono mix,
  // while a nearly silent opposite-phase track recovers its audible side.
  for(const mode of ['inphase','opposed','near','silent','leftOnly','mixed','mixedLoud','short','mixedSilence','weakSide']){
    const count=sr*2,stereo=Buffer.alloc(44+count*4);wav.copy(stereo,0,0,44);
    stereo.writeUInt32LE(36+count*4,4);stereo.writeUInt16LE(2,22);
    stereo.writeUInt32LE(sr*4,28);stereo.writeUInt16LE(4,32);stereo.writeUInt32LE(count*4,40);
    for(let i=0;i<count;i++){
      const middle=i>=sr/2&&i<sr*1.5;
      const amplitude=mode==='mixedLoud'?31000:mode==='weakSide'&&middle?30:12000;
      const mixed=['mixed','mixedLoud','weakSide'].includes(mode);
      const v=mode==='silent'||mode==='mixedSilence'&&middle?0:Math.round(amplitude*Math.sin(i*2*Math.PI*220/sr));
      const other=mode==='inphase'||mode==='mixedSilence'?v:mode==='opposed'||mixed&&middle||mode==='short'&&i>=sr/2&&i<sr*.6?-v:mode==='near'?-v+1:mixed||mode==='short'?v:0;
      stereo.writeInt16LE(v,44+i*4);stereo.writeInt16LE(other,46+i*4);
    }
    const source=join(home,'stereo-'+mode+'.wav');fs.writeFileSync(source,stereo);
    const baseline=execFileSync('ffmpeg',['-v','error','-i',source,'-map','0:a:0','-vn','-ac','1','-ar',String(sr),'-f','f32le','-']);
    const response=await post('/api/audio/prepare',stereo);assert(response.ok,await response.clone().text());
    const metadata=await response.json();assert.equal(metadata.samples,count);assert.equal(metadata.duration,2);
    try{
      const chunk=await post('/api/audio/chunk?id='+metadata.id+'&start=0&count='+count);assert(chunk.ok);
      const body=await chunk.arrayBuffer(),values=new Float32Array(body);
      if(mode==='opposed'||mode==='near'){
        assert(values.some(v=>Math.abs(v)>.3));
        const before=new Float32Array(baseline.buffer,baseline.byteOffset,baseline.length/4);
        assert(before.every(v=>Math.abs(v)<.0001));
        const recovered=await analyse({remote:{id:metadata.id,samples:count,token},rate:sr,duration:2});
        assert(recovered.frames[60*71+65]>.9&&recovered.frames[60*71+68]>.9);
      }else if(mode==='mixed'||mode==='mixedLoud'){
        const bytes=Buffer.from(body);
        assert(bytes.subarray(0,sr*2).equals(baseline.subarray(0,sr*2)));
        assert(bytes.subarray(sr*6).equals(baseline.subarray(sr*6)));
        const normalPeak=Math.max(...values.subarray(0,sr/2));
        const rescuedPeak=Math.max(...values.subarray(sr*.6,sr*1.4));
        assert(Math.abs(rescuedPeak-normalPeak)<.0001,'Restored stereo passage must match native downmix gain');
        if(mode==='mixedLoud')assert(rescuedPeak>1.3,'Float PCM must not be clipped before analysis');
        assert.equal(values[sr/2],0);assert.equal(values[sr*1.5-1],0);
        const recovered=await analyse({remote:{id:metadata.id,samples:count,token},rate:sr,duration:2});
        assert(recovered.frames[60*71+65]>.9&&recovered.frames[60*71+68]>.9);
      }else assert(Buffer.from(body).equals(baseline),mode+' ordinary PCM changed');
    }finally{assert((await post('/api/audio/release?id='+metadata.id)).ok);}
    assert(readFileSync(source).equals(stereo));
  }
  console.log('Real native stereo PCM: opposite-phase rescue, ordinary mono mix and original files preserved PASS');
  assert.equal((await post('/api/audio/prepare',Buffer.from('invalid audio'))).status,400);
  console.log('Native WAV/MP3/FLAC/M4A decode, block boundary exact FFT/wave, auth, bounds, release and invalid input: PASS');
} finally {const closed=once(child,'exit');child.kill();await closed;rmSync(home,{recursive:true,force:true});}
