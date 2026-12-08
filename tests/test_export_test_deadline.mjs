import assert from 'node:assert/strict';
import {exportDeadlineError as check,HARD_LIMIT_MS,FRAME_IDLE_MS,FINALIZE_IDLE_MS} from './export_test_deadline.mjs';
const state={started:0,advanced:419000,finishing:false};
assert.equal(check({...state,now:420000}),null);
assert.equal(check({...state,now:450000}),null);
assert.match(check({...state,now:419000+FRAME_IDLE_MS}),/stopped/);
assert.equal(check({...state,finishing:true,now:419000+FINALIZE_IDLE_MS-1}),null);
assert.match(check({...state,finishing:true,now:419000+FINALIZE_IDLE_MS}),/stopped/);
assert.match(check({...state,advanced:HARD_LIMIT_MS-1,now:HARD_LIMIT_MS}),/hard limit/);
console.log('Export test deadline: slow progress allowed, stalls and absolute limit rejected PASS');

import {runMedia,MEDIA_TIMEOUT_MS,startMediaEncoder} from './test_media_process.mjs';
assert.equal(MEDIA_TIMEOUT_MS,180000);
assert.equal(runMedia(process.execPath,['-e','process.stdout.write("fixture")']).toString(),'fixture');
assert.throws(()=>runMedia(process.execPath,['-e','process.exit(7)']),error=>error.status===7);
const started=Date.now();
assert.throws(()=>runMedia(process.execPath,['-e','setInterval(()=>{},1000)'],{timeout:150}),error=>error.code==='ETIMEDOUT');
assert(Date.now()-started<5000,'Timed-out process must terminate promptly');
for(const timeout of [0,-1,NaN,Infinity,1.5])assert.throws(()=>runMedia(process.execPath,[],{timeout}),RangeError);
console.log('Media subprocess deadline: successful output, nonzero status, forced timeout, invalid deadlines PASS');

const node=process.execPath;
let encoder=startMediaEncoder(node,['-e','process.stdin.resume()'],{timeout:3000,label:'normal'});
try{await encoder.write(Buffer.alloc(64));await encoder.finish();}finally{await encoder.close();}
encoder=startMediaEncoder(node,['-e','setInterval(()=>{},1000)'],{timeout:150,label:'stalled write'});
try{await assert.rejects(encoder.write(Buffer.alloc(16*1024*1024)),/timed out/);}finally{await encoder.close();}
encoder=startMediaEncoder(node,['-e','process.stdin.resume();setInterval(()=>{},1000)'],{timeout:150,label:'stalled close'});
try{await assert.rejects(encoder.finish(),/finalization timed out/);}finally{await encoder.close();}
encoder=startMediaEncoder(node,['-e','process.exit(7)'],{timeout:3000,label:'failed'});
try{await assert.rejects(encoder.finish(),/encoder exited: 7/);}finally{await encoder.close();}
encoder=startMediaEncoder(process.execPath+'.missing-sono-encoder',[],{timeout:3000,label:'missing'});
try{await assert.rejects(encoder.finish(),/encoder exited/);}finally{await encoder.close();}
console.log('Streaming encoder: success, blocked stdin, stalled finalization, failed and missing child PASS');

import {ChildProcess} from 'node:child_process';
{
 const orig=ChildProcess.prototype.once;let peak=0,calls=0;
 ChildProcess.prototype.once=function(event,fn){const result=orig.call(this,event,fn);if(event==='close'){calls++;peak=Math.max(peak,this.listenerCount('close'));}return result;};
 const stream=startMediaEncoder(process.execPath,['-e','let n=0;process.stdin.on("data",b=>n+=b.length);process.stdin.on("end",()=>{if(n!==2048*4096)process.exitCode=3})'],{timeout:3000});
 try{for(let i=0;i<2048;i++)await stream.write(Buffer.alloc(4096));await stream.finish();assert.equal(calls,2049);assert.equal(peak,2);await assert.rejects(stream.write(Buffer.alloc(1)),/already closed/);}
 finally{try{await stream.close();}finally{ChildProcess.prototype.once=orig;}}
}
console.log('Long streaming encoder: 2048 writes, exact input length, maximum two close listeners PASS');
