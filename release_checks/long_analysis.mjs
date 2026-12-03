// Opt-in release evidence: native 6-hour decoding, actual disk worker,
 // and exact first/middle/last block reads without loading all PCM in JS.
import assert from 'node:assert/strict';
import {execFileSync, spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtempSync, openAsBlob, readFileSync, rmSync, statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';

const duration=Number(process.argv[2]??21600),rate=24000;
assert(Number.isSafeInteger(duration)&&duration>=30&&duration<=21600);
const samples=duration*rate,frames=duration*60,half=Math.floor(duration/2);
const home=mkdtempSync(join(tmpdir(),'sono-long-analysis-'));
const source=join(home,'long-analysis.flac');
let child,base,token,meta;
const post=(path,body,signal)=>fetch(base+path,{method:'POST',headers:{'X-MVS-Token':token},body,signal});
async function checked(path,body,signal){
 const response=await post(path,body,signal);
 if(!response.ok)throw Error(path.split('?')[0]+' HTTP '+response.status+': '+await response.text());
 return response;
}
try{
 const started=Date.now();
 // Integer-second periodic tones keep the compressed fixture bounded.
 // Low and mid groups distinguish distant blocks without inventing beats.
 execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','sine=frequency=120:sample_rate=24000:duration='+half,
  '-f','lavfi','-i','sine=frequency=480:sample_rate=24000:duration='+(duration-half),
  '-filter_complex','[0:a][1:a]concat=n=2:v=0:a=1','-c:a','flac','-sample_fmt','s16',source],{stdio:'inherit'});
 const sourceBytes=statSync(source).size;
 assert(sourceBytes>0&&sourceBytes<=512*1024*1024,'Compressed fixture exceeds upload limit');
 child=spawn(process.env.PYTHON||'python',[fileURLToPath(new URL('../server.py',import.meta.url)),'--no-browser'],
  {env:{...process.env,SONOMOTION_HOME:home},stdio:['ignore','pipe','inherit']});
 const [chunk]=await once(child.stdout,'data',{signal:AbortSignal.timeout(45000)});
 base=chunk.toString().trim().split(/\r?\n/)[0].replace(/\/$/,'');
 assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);
 const info=await (await fetch(base+'/api/info')).json();
 assert(info.audioDecode&&info.ffmpeg);
 token=info.token;
 // Node streams the actual file with known Content-Length, not a full RAM buffer.
 meta=await (await checked('/api/audio/prepare',await openAsBlob(source),AbortSignal.timeout(35*60*1000))).json();
 assert.equal(meta.samples,samples);assert.equal(meta.rate,rate);assert.equal(meta.duration,duration);
 console.log('Native decode complete:',JSON.stringify({duration,samples,sourceBytes}));
 const src=readFileSync(new URL('../web/audio-worker.js',import.meta.url),'utf8');
 let nextProgress=0;
 const result=await new Promise((resolve,reject)=>{
  const self={postMessage(r){
   if(r.error)reject(Error(r.error));
   else if(r.done)resolve(r);
   else if(Number.isFinite(r.progress)&&r.progress>=nextProgress){
    console.log('Disk analysis progress '+(r.progress*100).toFixed(1)+'%');
    nextProgress=r.progress+.05;
   }
  }};
  vm.runInNewContext(src,{self,Math,Float32Array,Float64Array,Uint16Array,Array,Number,
   URLSearchParams,AbortController,setTimeout,clearTimeout,fetch:(p,o)=>fetch(base+p,o)});
  self.onmessage({data:{remote:{id:meta.id,samples,token,disk:true},rate,duration}});
 });
 assert.equal(result.disk,true);assert.equal(result.n,frames);assert.equal(result.stride,71);
 assert.equal(result.frames,undefined);assert.equal(result.wave,undefined);
 assert.equal(result.tempoSections.sectionFrames,1200);
 assert.equal(result.tempoSections.sections.length,Math.ceil(frames/1200));
 async function inspect(frame,group){
  const start=Math.floor(frame/600)*600,count=Math.min(600,frames-start);
  const response=await checked('/api/audio/analysis/read?'+new URLSearchParams({id:meta.id,phase:'normalized',start,count}));
  const data=new Float32Array(await response.arrayBuffer());
  assert.equal(data.length,count*135);
  assert(data.every(Number.isFinite));
  const local=frame-start,channels=data.subarray(local*71,local*71+71);
  const wave=data.subarray(count*71+local*64,count*71+(local+1)*64);
  assert(channels[group]>.8&&channels[68]>.8,'Expected measured frequency and energy at '+frame);
  assert(channels[group===65?66:65]<.15,'Wrong frequency group at '+frame);
  assert(wave.some(v=>Math.abs(v)>.05),'Missing waveform at '+frame);
  return {frame,start,count,group,energy:channels[68]};
 }
 const early=await inspect(120,65);
 const before=await inspect(half*60-120,65);
 const after=await inspect(half*60+120,66);
 const late=await inspect(frames-120,66);
 // Read the final actual block and verify its exact length even when partial.
 const finalStart=Math.floor((frames-1)/600)*600,finalCount=frames-finalStart;
 const final=await checked('/api/audio/analysis/read?'+new URLSearchParams({id:meta.id,phase:'normalized',start:finalStart,count:finalCount}));
 assert.equal((await final.arrayBuffer()).byteLength,finalCount*135*4);
 assert((await checked('/api/audio/release?id='+meta.id)).ok);
 const released=await post('/api/audio/analysis/read?'+new URLSearchParams({id:meta.id,phase:'normalized',start:finalStart,count:finalCount}));
 assert.equal(released.status,400);
 meta=null;
 console.log('Long native disk analysis PASS '+JSON.stringify({duration,samples,frames,sections:result.tempoSections.sections.length,early,before,after,late,finalStart,finalCount,elapsedSeconds:Math.round((Date.now()-started)/1000)}));
}finally{
 if(meta&&base&&token)try{await post('/api/audio/release?id='+meta.id,undefined,AbortSignal.timeout(10000));}catch{}
 if(child&&child.exitCode===null&&child.signalCode===null){const stopped=once(child,'exit');child.kill();await stopped;}
 rmSync(home,{recursive:true,force:true});
}
