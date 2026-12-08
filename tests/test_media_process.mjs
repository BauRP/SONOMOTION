// Bound external media checks independently of the overall CI job.
import {execFileSync,spawn} from 'node:child_process';

export const MEDIA_TIMEOUT_MS = 180000;
export function runMedia(command, args, {timeout=MEDIA_TIMEOUT_MS}={}) {
    if (!Number.isSafeInteger(timeout) || timeout <= 0) throw new RangeError('Invalid media process timeout');
    return execFileSync(command, args, {timeout, killSignal:'SIGKILL', windowsHide:true});
}

// Use independent progress deadlines, not a short deadline for a complete movie.
export function startMediaEncoder(command,args,{timeout=MEDIA_TIMEOUT_MS,label=command}={}){
 if(!Number.isSafeInteger(timeout)||timeout<=0)throw new RangeError('Invalid media process timeout');
 const child=spawn(command,args,{stdio:['pipe','ignore','inherit'],windowsHide:true});
 let closed=false, failure=null, ended=false, closedResult=null;
 const done=new Promise(resolve=>{
  child.on('error',e=>{failure=e;});
  child.once('close',(code,signal)=>{closed=true;closedResult={code,signal,error:failure};resolve(closedResult);});
 });
 child.stdin.on('error',()=>{});
 const stop=()=>{if(!closed&&child.exitCode===null&&child.signalCode===null)child.kill('SIGKILL');};
 function bounded(promise,phase){
  let timer;
  const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>{stop();reject(Error(label+' '+phase+' timed out'));},timeout);});
  return Promise.race([promise,deadline]).finally(()=>clearTimeout(timer));
 }
 const exited=result=>Error(label+' encoder exited: '+(result.error?.message??result.signal??result.code));
 return {
  async write(bytes){
   if(ended)throw Error(label+' encoder input already closed');
   if(closedResult)throw exited(closedResult);
   let onClose;
   // Remove this frame's listener immediately; no pending promise per old frame.
   try{await bounded(new Promise((resolve,reject)=>{
    onClose=()=>reject(exited(closedResult));child.once('close',onClose);
    child.stdin.write(bytes,e=>e?reject(e):resolve());
   }),'frame write');}
   catch(e){stop();throw e;}
   finally{if(onClose)child.removeListener('close',onClose);}
  },
  async finish(){
   if(!ended){ended=true;child.stdin.end();}
   try{const result=await bounded(done,'finalization');if(result.error||result.signal||result.code!==0)throw exited(result);}
   catch(e){stop();throw e;}
  },
  async close(){stop();await bounded(done,'shutdown');}
 };
}
