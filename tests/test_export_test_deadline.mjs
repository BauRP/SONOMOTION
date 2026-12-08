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
