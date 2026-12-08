// Start the same loopback engine as the desktop launcher and bound every wait.
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

function within(promise,ms){
 let timer;return Promise.race([promise,new Promise(resolve=>{timer=setTimeout(()=>resolve(null),ms);})]).finally(()=>clearTimeout(timer));
}
export function startChildServer(command,args,{env=process.env,startupTimeout=45000,stopTimeout=15000,killTimeout=5000}={}){
 const child=spawn(command,args,{env,stdio:['pipe','pipe','inherit']});
 let startupDone=false,started=false,buffer='',startupTimer,stopPromise,spawnError;
 let resolveReady,rejectReady;
 const ready=new Promise((resolve,reject)=>{resolveReady=resolve;rejectReady=reject;});
 // A child can fail before the caller starts awaiting readiness.
 ready.catch(()=>{});
 function finish(error,value){
  if(startupDone)return;startupDone=true;clearTimeout(startupTimer);
  if(error)rejectReady(error);else{started=true;resolveReady(value);}
 }
 child.stdout.setEncoding('utf8');
 child.stdout.on('data',chunk=>{
  if(startupDone)return;
  buffer+=chunk;
  const newline=buffer.indexOf('\n');
  if(newline>4096||(newline<0&&buffer.length>4096)){finish(Error('Engine startup line too long'));return;}
  if(newline<0)return;
  const line=buffer.slice(0,newline).trim(),match=/^http:\/\/127\.0\.0\.1:(\d{1,5})\/?$/.exec(line);
  if(!match||Number(match[1])<1||Number(match[1])>65535)finish(Error('Invalid engine startup address: '+line.slice(0,200)));
  else finish(null,line.replace(/\/$/,''));
 });
 child.stdin.on('error',()=>{});
 child.on('error',error=>{spawnError=error;finish(Error('Engine process failed: '+error.message));});
 const closed=new Promise(resolve=>child.once('close',(code,signal)=>{
  finish(Error('Engine exited before startup: '+(spawnError?.message??signal??code)));
  resolve({code,signal,error:spawnError});
 }));
 startupTimer=setTimeout(()=>finish(Error('Engine startup timed out')),startupTimeout);
 function stop(){
  if(!stopPromise)stopPromise=(async()=>{
   if(!child.stdin.destroyed)child.stdin.end();
   let result=await within(closed,stopTimeout);
   if(!result){child.kill('SIGKILL');result=await within(closed,killTimeout);if(!result)throw Error('Engine could not be stopped');throw Error('Engine did not stop when its launcher pipe closed');}
   if(started&&(result.code!==0||result.signal||result.error))throw Error('Engine shutdown failed: '+(result.error?.message??result.signal??result.code));
   return result;
  })();
  return stopPromise;
 }
 return {ready,stop};
}
export function startTestServer(home){
 return startChildServer(process.env.PYTHON||'python',[fileURLToPath(new URL('../server.py',import.meta.url)),'--desktop-child'],{env:{...process.env,SONOMOTION_HOME:home,PYTHONIOENCODING:'utf-8'}});
}
