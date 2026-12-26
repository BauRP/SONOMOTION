import './test_device_modes.mjs';
import assert from 'node:assert/strict';
import {streamExportFrames,waitForExportValue,confirmExportCancel,boundedExportRequest} from '../web/export-pipeline.js';
const M=1024*1024;
const ids=[],sent=[],confirmed=[];
let active=0,maxActive=0,release;
const gate=new Promise(r=>release=r);
const sizes=[6,6,10,4,20,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1].map(x=>x*M);
const run=streamExportFrames(sizes.length,async i=>{ids.push(i);return {id:i,size:sizes[i]};},async(start,batch)=>{
 assert.equal(active,0);active++;maxActive=Math.max(active,maxActive);
 assert.equal(start,sent.length);sent.push(...batch.map(x=>x.id));
 assert(batch.length<=12);assert(batch.length===1||batch.reduce((a,b)=>a+b.size,0)<=12*M);
 if(start===0)await gate;
 active--;return {written:start+batch.length};
},()=>false,n=>confirmed.push(n));
for(let i=0;i<10;i++)await Promise.resolve();
assert(ids.length>=4,'next batch must render during first upload');
release();await run;
assert.deepEqual(ids,Array.from({length:sizes.length},(_,i)=>i));
assert.deepEqual(sent,ids);assert.equal(confirmed.at(-1),sizes.length);assert.equal(maxActive,1);
await assert.rejects(streamExportFrames(1,async()=>({size:33*M}),async()=>{throw Error('unexpected')},()=>false,()=>{}),/размер/);
await assert.rejects(streamExportFrames(1,async()=>({size:1}),async()=>({written:0}),()=>false,()=>{}),/Не подтверждена/);
let sends=0;
await assert.rejects(streamExportFrames(25,async()=>({size:1}),async()=>{sends++;throw Error('network failed')},()=>false,()=>{}),/network failed/);
assert.equal(sends,1);
let stop=false;
await assert.rejects(streamExportFrames(25,async i=>{if(i===13)stop=true;return {size:1}},async(start,batch)=>({written:start+batch.length}),()=>stop,()=>{}),/отменён/);
console.log('Ordered overlapping frame pipeline, byte limits, carry, errors and cancellation: PASS');

{
 let rendering,failUpload,timer,sends=0;
 const started=new Promise(resolve=>rendering=resolve);
 const upload=new Promise((_,reject)=>failUpload=reject);
 const task=streamExportFrames(24,i=>{
  if(i===12){rendering();return new Promise(()=>{});}
  return {size:1};
 },()=>{sends++;return upload;},()=>false,()=>{});
 await started;
 failUpload(Error('encoder stopped during render'));
 try{
  const deadline=new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('frame still blocking export')),1000));
  await assert.rejects(Promise.race([task,deadline]),/encoder stopped during render/);
 }finally{clearTimeout(timer);}
 assert.equal(sends,1);
}
console.log('A rejected upload interrupts a stalled callback from the next batch: PASS');

let checks=0,queuedSends=0;
await assert.rejects(streamExportFrames(1,async()=>({size:1}),async()=>{queuedSends++;return {written:1}},()=>++checks>=5,()=>{}),/отменён/);
assert.equal(queuedSends,0);
console.log('Queued upload is suppressed after cancellation: PASS');

const controller=new AbortController();let releaseRead;
const sharedRead=new Promise(resolve=>releaseRead=resolve);
const waiting=waitForExportValue(sharedRead,controller.signal);
controller.abort();
await assert.rejects(waiting,/отменён/);
releaseRead(123);assert.equal(await sharedRead,123);
assert.equal(await waitForExportValue(Promise.resolve(42),new AbortController().signal),42);
await assert.rejects(waitForExportValue(Promise.reject(Error('read failed')),new AbortController().signal),/read failed/);
await assert.rejects(waitForExportValue(Promise.reject(Error('late read')),controller.signal),/отменён/);
console.log('Export cancellation releases shared analysis wait without invalidating preview: PASS');

{
 // Full six-hour frame count with synthetic frame objects; tests ordering,
 // batching and bounded concurrent uploads, not a six-hour encoded video.
 const n=1296000;let produced=0,acknowledged=0,sent=0,inFlight=0,peak=0;
 await streamExportFrames(n,async i=>{assert.equal(i,produced++);return {id:i,size:4096};},async(start,batch)=>{
  assert.equal(start,sent);assert.equal(inFlight++,0);peak=Math.max(peak,inFlight);
  for(const frame of batch)assert.equal(frame.id,sent++);
  inFlight--;return {written:sent};
 },()=>false,n=>{assert(n>acknowledged);acknowledged=n;});
 assert.equal(produced,n);assert.equal(sent,n);assert.equal(acknowledged,n);assert.equal(peak,1);
}
console.log('Six-hour synthetic frame pipeline: exact ordered count, one upload at a time PASS');

{
 assert.equal(await confirmExportCancel(async signal=>({ok:!signal.aborted}),1000),true);
 assert.equal(await confirmExportCancel(async()=>({ok:false}),1000),false);
 assert.equal(await confirmExportCancel(async()=>{throw Error('network failure')},1000),false);
 let cancelledSignal;
 const result=await confirmExportCancel(signal=>{cancelledSignal=signal;return new Promise(()=>{});},15);
 assert.equal(result,false);assert(cancelledSignal.aborted);
}
console.log('Export cancellation acknowledgement is bounded and never falsely reports success: PASS');

{
 // Cancellation must release waits even when a browser callback or an
 // already-started upload never settles. Late results cannot publish progress.
 for(const phase of ['frame','upload']){
  const ctrl=new AbortController();
  let entered,settle,produced=0,sent=0,confirmed=0;
  const started=new Promise(resolve=>entered=resolve);
  const stalled=new Promise(resolve=>settle=resolve);
  const task=streamExportFrames(1,async()=>{
   produced++;
   if(phase==='frame'){entered();return stalled;}
   return {size:1};
  },async()=>{
   sent++;entered();return stalled;
  },()=>false,()=>confirmed++,ctrl.signal);
  await started;ctrl.abort();
  await assert.rejects(task,/отменён/);
  settle(phase==='frame'?{size:1}:{written:1});
  await Promise.resolve();
  assert.equal(produced,1);assert.equal(sent,phase==='frame'?0:1);assert.equal(confirmed,0);
 }
}
console.log('Cancellation releases a stalled frame callback and a stalled upload without late progress: PASS');

{
 // A lost response must release the caller even when fetch ignores abort.
 let observed,late;
 const pending=boundedExportRequest(signal=>{observed=signal;return new Promise(r=>late=r);},15,'unknown outcome');
 await assert.rejects(pending,/unknown outcome/);
 assert(observed.aborted);late({file:'late.mp4'});
 assert.deepEqual(await boundedExportRequest(async()=>({written:12}),1000,'timeout'),{written:12});
 await assert.rejects(boundedExportRequest(async()=>{throw Error('server rejection')},1000,'timeout'),/server rejection/);
 const parent=new AbortController();let started,enter;
 const entered=new Promise(r=>enter=r);
 const waiting=boundedExportRequest(signal=>{started=signal;enter();return new Promise(()=>{});},1000,'timeout',parent.signal);
 await entered;parent.abort();await assert.rejects(waiting,/отменён/);assert(started.aborted);
 let sends=0;
 await assert.rejects(boundedExportRequest(()=>{sends++;},1000,'timeout',parent.signal),/отменён/);
 assert.equal(sends,0);
 const immediate=new AbortController();
 const queued=boundedExportRequest(()=>{sends++;},1000,'timeout',immediate.signal);
 immediate.abort();await assert.rejects(queued,/отменён/);assert.equal(sends,0);
}
console.log('Bounded export requests: lost acknowledgement, late success, normal result, rejection and cancellation PASS');
