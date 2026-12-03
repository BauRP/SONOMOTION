// One ordered upload plus at most one prepared batch; exact frame times stay with the caller.
const MIB=1024*1024;
export async function streamExportFrames(n,makeFrame,sendBatch,aborted,onProgress,signal){
 let start=0,carry=null,pending=null,pendingFailure=null,failure=null;
 const check=()=>{if(signal?.aborted||aborted())throw Error('Экспорт отменён');if(failure)throw failure;};
 const wait=value=>signal?waitForExportValue(value,signal):value;
 function renderFrame(index){
  const frame=makeFrame(index);
  return wait(pendingFailure?Promise.race([frame,pendingFailure]):frame);
 }
 async function acknowledge(){
  if(!pending)return;
  const result=await wait(pending);pending=null;check();
  onProgress(result.written);
 }
 while(start<n){
  check();
  const batch=[];let bytes=0;
  while(batch.length<12&&start+batch.length<n){
   check();
   const frame=carry??await renderFrame(start+batch.length);carry=null;
   check();
   if(!frame||!Number.isInteger(frame.size)||frame.size<=0||frame.size>32*MIB)throw Error('Недопустимый размер кадра');
   // A large single frame remains valid under the original 32 MiB server limit.
   if(batch.length&&bytes+frame.size>12*MIB){carry=frame;break;}
   batch.push(frame);bytes+=frame.size;
   if(bytes>=12*MIB)break;
  }
  await acknowledge();check();
  const count=batch.length,offset=start;
  // One rejection signal per upload bounds retained waiters to one batch.
  let failRender;
  pendingFailure=new Promise((_,reject)=>failRender=reject);
  pendingFailure.catch(()=>{});
  pending=Promise.resolve().then(()=>{check();return sendBatch(offset,batch)}).then(ack=>{
   if(ack?.written!==offset+count)throw Error('Не подтверждена запись кадров');
   pendingFailure=null;
   return ack;
  }).catch(e=>{
   failure=e instanceof Error?e:Error(String(e));
   failRender(failure);
   return null;
  });
  start+=count;
 }
 await acknowledge();check();
}

// Stop waiting for a shared analysis read without cancelling it for preview.
export function waitForExportValue(value,signal){
 if(!signal)return Promise.resolve(value);
 return new Promise((resolve,reject)=>{
  let done=false;
  function finish(error,result){if(done)return;done=true;signal.removeEventListener('abort',cancel);error?reject(error):resolve(result);}
  function cancel(){finish(Error('Экспорт отменён'));}
  signal.addEventListener('abort',cancel,{once:true});
  Promise.resolve(value).then(v=>finish(null,v),e=>finish(e instanceof Error?e:Error(String(e))));
  if(signal.aborted)cancel();
 });
}


// A lost cancellation acknowledgement must not leave the entire UI locked.
// Server-side cleanup/watchdog still owns the encoder and temporary files.
export function confirmExportCancel(send,timeout=30000){
 const controller=new AbortController();
 let timer;
 const deadline=new Promise(resolve=>{
  timer=setTimeout(()=>{controller.abort();resolve(false);},timeout);
 });
 const response=Promise.resolve().then(()=>send(controller.signal)).then(r=>r?.ok===true,()=>false);
 return Promise.race([response,deadline]).finally(()=>clearTimeout(timer));
}

// A request may be committed on the server even when its response is lost.
// Never retry a mutation here. Abort the local wait and report the unknown
// outcome; server-side cancellation and expiration still own cleanup.
export function boundedExportRequest(send,timeout,message,signal){
 const controller=new AbortController();
 return new Promise((resolve,reject)=>{
  let done=false,timer;
  function finish(error,value){
   if(done)return;done=true;clearTimeout(timer);
   signal?.removeEventListener('abort',cancel);
   if(error){controller.abort();reject(error);}else resolve(value);
  }
  function cancel(){finish(Error('Экспорт отменён'));}
  signal?.addEventListener('abort',cancel,{once:true});
  if(signal?.aborted){cancel();return;}
  timer=setTimeout(()=>finish(Error(message)),timeout);
  Promise.resolve().then(()=>{if(!done)return send(controller.signal);}).then(v=>finish(null,v),e=>finish(e instanceof Error?e:Error(String(e))));
 });
}
