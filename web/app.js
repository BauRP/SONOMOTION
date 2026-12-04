import {render,signalAt,emptySignal,fmtTime,invalidateTextMetrics,layerMedia,stageEventsAt,STAGE_HISTORY_FRAMES,prepareStageTextures,sunsetPulseAt} from './engine.js';
import {streamExportFrames,waitForExportValue,confirmExportCancel,boundedExportRequest} from './export-pipeline.js';
import {mixAnalysisChannels} from './audio-mix.js';
const $=id=>document.getElementById(id),audio=$('audio'),cv=$('preview'),ctx=cv.getContext('2d',{alpha:false});
const analysisBlocks=new Map(),analysisPending=new Map(),analysisControllers=new Map();let analysisError=false;
let audioSession=null,candidateSession=null,preparePending=false,playbackSession=null,playbackPending=false,playbackFailed=false;
let seekResume=null;
let readyAssets=false;let info,all=[],selected=null,models=new Map(),images=new Map(),assets=new Map(),data=null,musicFile=null,musicURL=null,analysisWorker=null,loadGeneration=0,exporting=false,abortExport=false,job=null,signature='',frameTime=-1,raf=0,scanBusy=false,assetGen=0,previewStamp=0;
function status(s,error=false){$('status').textContent=s;$('status').title=s;$('status').className=error?'error':'';}
function playbackClock(t){return fmtTime(t);}
function tempoDescription(d){
 const reliable=x=>x&&x.confidence>=.65&&Number.isFinite(x.bpm)&&x.bpm>0;
 const sections=d.tempoSections?.sections?.filter(reliable)||[];
 const values=sections.flatMap(x=>x.trend?[3600/x.trend.startPeriodFrames,3600/x.trend.endPeriodFrames]:x.change?[3600/x.change.beforePeriodFrames,3600/x.change.afterPeriodFrames]:Array.isArray(x.changes)?x.changes.flatMap(c=>[3600/c.beforePeriodFrames,3600/c.afterPeriodFrames]):[x.bpm]).filter(Number.isFinite);
 if(values.length>1){const lo=Math.min(...values),hi=Math.max(...values);if(hi-lo>=10||sections.some(x=>x.trend||x.change||x.changes?.length))return ' · Темп меняется: около '+Math.round(lo)+'–'+Math.round(hi)+' BPM';}
 if(reliable(d.tempo))return ' · Темп около '+Math.round(d.tempo.bpm)+' BPM';
 if(values.length)return ' · Темп на отдельных участках: около '+Math.round(values.reduce((a,b)=>a+b,0)/values.length)+' BPM';
 return '';
}
function progress(v){$('progressBox').hidden=v===null;$('progress').value=v||0;}
async function api(path,body,signal){let opt=body===undefined?{}:{method:'POST',headers:{'X-MVS-Token':info.token},body};if(signal)opt.signal=signal;let r=await fetch(path,opt);let j=await r.json();if(!r.ok)throw Error(j.error||`HTTP ${r.status}`);return j;}
function url(path,q){return path+'?'+new URLSearchParams(q)}
// Bound individual local API waits with budgets appropriate to the operation.
// A timeout on a mutating request is an unknown outcome, never a retry.
async function libraryRequest(path,body,timeout,message){
 const controller=new AbortController();let timer;
 const deadline=new Promise((resolve,reject)=>{
  timer=setTimeout(()=>{reject(Error(message));controller.abort();},timeout);
 });
 try{return await Promise.race([api(path,body,controller.signal),deadline]);}
 finally{clearTimeout(timer);}
}
// The local server uses a different port at each launch, so persist only
// the two existing output choices in its private application directory.
function outputSettingsWriter(send,onError){
 let pending=null,running=false;
 return async function save(value){
  pending=value;
  if(running)return;
  running=true;
  try{
   while(pending){
    const next=pending;pending=null;
    try{await send(next)}catch(e){if(!pending)onError(e);}
   }
  }finally{running=false;}
 };
}
const saveOutputSettings=outputSettingsWriter(async value=>{
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
 try{await api(url('/api/output-settings',value),new Blob(),controller.signal)}
 finally{clearTimeout(timer);}
},()=>status('Не удалось сохранить формат и разрешение. Текущий экспорт доступен.',true));
function rememberOutputSettings(){
 if(info&&!exporting)void saveOutputSettings({aspect:$('aspect').value,resolution:$('res').value});
}
function restoreOutputSettings(value){
 if(['landscape','portrait'].includes(value?.aspect))$('aspect').value=value.aspect;
 if(['720','1080'].includes(value?.resolution))$('res').value=value.resolution;
}
let choosingOutputFolder=false;
function showOutputFolder(path){
 $('outputPath').textContent=path||'';
 $('outputPath').title=path||'';
}
async function applyOutputFolder(path){
 try{
  if(path){
   const result=await libraryRequest('/api/output-folder',JSON.stringify({path}),30000,'Не получено подтверждение выбора папки. Проверьте текущую папку.');
   info.output=result.output;showOutputFolder(info.output);
   status('Папка сохранения видео изменена.');
  }
 }catch(e){
  // Read the committed preference if the response was interrupted.
  try{const current=await libraryRequest('/api/info',undefined,10000,'Папка недоступна');info.output=current.output;showOutputFolder(info.output);}catch{}
  status(e.message,true);
 }finally{choosingOutputFolder=false;updateControls();}
}
const desktopBridge=window.chrome?.webview;
if(desktopBridge)desktopBridge.addEventListener('message',event=>{
 if(!choosingOutputFolder||typeof event.data!=='string')return;
 if(event.data.startsWith('output-folder:'))void applyOutputFolder(event.data.slice('output-folder:'.length));
 else if(event.data.startsWith('output-folder-error:')){
  choosingOutputFolder=false;updateControls();status(event.data.slice('output-folder-error:'.length),true);
 }
});
$('chooseOut').onclick=()=>{
 if(!info||exporting||choosingOutputFolder)return;
 choosingOutputFolder=true;updateControls();
 try{
  if(desktopBridge){desktopBridge.postMessage('choose-output-folder');return;}
  // Standalone source/browser mode has no native WebView host.
  void applyOutputFolder(window.prompt('Укажите полный путь к папке сохранения видео',info.output));
 }catch(e){choosingOutputFolder=false;updateControls();status(e.message,true);}
};
const textEdits=new Map();
function fieldKey(f){return (f.type||'text')+':'+f.id}
// A valid v1 text may have explicit line breaks even when it is not LRC.
// A single-line HTML input silently strips them from the visible value.
function multilineField(f,value){
 return f.type==='lyrics'||/[\r\n]/.test(value)||/[\r\n]/.test(f.default||'');
}
function model(p){
 let cached=models.get(p.id);
 if(!cached||cached.revision!==p._revision){
  const edits=textEdits.get(p.id),values=Object.create(null);
  for(const f of p.texts||[])values[f.id]=edits?.get(fieldKey(f))??f.default??'';
  cached={revision:p._revision,values};models.set(p.id,cached);
 }
 return cached.values;
}
function editText(p,f,value){
 if(!textEdits.has(p.id))textEdits.set(p.id,new Map());
 textEdits.get(p.id).set(fieldKey(f),value);model(p)[f.id]=value;
}
function imgs(p){if(!images.has(p.id))images.set(p.id,Object.create(null));return images.get(p.id)}
function sceneImages(p){
 const a=assets.get(p.id),photos=imgs(p),result=Object.assign(Object.create(null),a?.revision===p._revision?a.items:{});
 for(const f of p.images||[])if(Object.hasOwn(photos,f.id))result[f.id]=photos[f.id];
 return result;
}
// Match renderer layer selection and field precedence, so inactive orientation
// video assets cannot block a current frame. Resources remain preloaded.
function sceneVideoSources(p,im,portrait){
 const values=p.scene==='layers'?(p.layers||[]).map(l=>{
  const a={...l,...(portrait?l.portrait:l.landscape)};
  return a.type==='image'||a.type==='video'?layerMedia(a,im):null;
 }):Object.values(im);
 return [...new Set(values.filter(v=>v instanceof HTMLVideoElement))];
}
function dims(preview=false){let h=Number($('res').value),land=$('aspect').value==='landscape';let w=Math.round(h*16/9);if(preview){h=540;w=960;}return land?[w,h]:[h,w]}
function resize(){
 const [w,h]=dims(true),changed=cv.width!==w||cv.height!==h;
 if(changed){seekResume=null;cancelPreviewRecovery();resetPreviewVideoWaits();cv.width=w;cv.height=h;}
 $('shapeTag').textContent=$('aspect').value==='landscape'?'16:9':'9:16';frameTime=-1;
 if(changed&&!audio.paused&&data&&readyAssets&&!playbackPending&&!preparePending&&!exporting){
  void resumeBufferedPreview(data);buildCatalog();return;
 }
 if(changed)buildCatalog();
 draw(true);
}
function resetAnalysisCache(){for(const controller of analysisControllers.values())controller.abort();analysisControllers.clear();analysisBlocks.clear();analysisPending.clear();analysisError=false;frameTime=-1;}
function frameIndex(d,t){return Math.max(0,Math.min(d.n-1,Math.round(t*60)))}
function analysisBlockStart(d,t){return Math.floor(frameIndex(d,t)/600)*600;}
async function readAnalysisBlock(d,start,id,controller=new AbortController()){
 const count=Math.min(600,d.n-start);
 const timer=setTimeout(()=>controller.abort(),30000);
 try{
  const r=await fetch(url('/api/audio/analysis/read',{id,phase:'normalized',start,count}),{method:'POST',headers:{'X-MVS-Token':info.token},signal:controller.signal});
  if(!r.ok)throw Error('Не удалось прочитать музыкальный анализ');
  const buf=await r.arrayBuffer();if(buf.byteLength!==count*135*4)throw Error('Неполный блок анализа');
  const values=new Float32Array(buf);
  for(const value of values)if(!Number.isFinite(value))throw Error('Повреждённый музыкальный анализ');
  return {n:count,stride:71,tempo:d.tempo,tempoSections:d.tempoSections,frameOffset:start,frames:values.subarray(0,count*71),wave:values.subarray(count*71)};
 }catch(e){if(controller.signal.aborted)throw Error('Истекло время чтения музыкального анализа');throw e;}
 finally{clearTimeout(timer);}
}
function getBlock(d,start){
 if(analysisBlocks.has(start)){const b=analysisBlocks.get(start);analysisBlocks.delete(start);analysisBlocks.set(start,b);return Promise.resolve(b)}
 if(analysisPending.has(start))return analysisPending.get(start);
 const id=audioSession,controller=new AbortController();
 analysisControllers.set(start,controller);
 const request=(async()=>{
  let block;
  try{block=await readAnalysisBlock(d,start,id,controller);}
  catch(e){if(controller.obsolete)throw Object.assign(Error('Запрос заменён новой позицией'),{name:'ObsoleteAnalysisRead'});throw e;}
  if(controller.obsolete)throw Object.assign(Error('Запрос заменён новой позицией'),{name:'ObsoleteAnalysisRead'});
  if(controller.signal.aborted||id!==audioSession||data!==d)throw Error('Музыка изменена');
  analysisBlocks.set(start,block);while(analysisBlocks.size>3)analysisBlocks.delete(analysisBlocks.keys().next().value);
  return block;
 })();
 analysisPending.set(start,request);
 const clear=()=>{if(analysisPending.get(start)===request)analysisPending.delete(start);if(analysisControllers.get(start)===controller)analysisControllers.delete(start)};
 request.then(clear,clear);
 return request;
}
// A rapid seek must not wait behind two obsolete prefetch/read requests.
function prioritizePreviewBlock(start){
 if(exporting||analysisPending.has(start)||analysisPending.size<2)return;
 const stale=[...analysisControllers.keys()].filter(key=>key!==start).sort((a,b)=>Math.abs(b-start)-Math.abs(a-start))[0];
 const controller=analysisControllers.get(stale);
 if(!controller)return;
 controller.obsolete=true;analysisControllers.delete(stale);analysisPending.delete(stale);controller.abort();
}
// Keep sound and frame time together when the next analysis block is late.
async function resumeBufferedPreview(d){
 if(data!==d||exporting||playbackPending||preparePending||analysisError||!readyAssets||audio.paused)return;
 const generation=assetGen,portrait=cv.width<cv.height;
 audio.pause();
 if(!await recoverPreviewAnalysis())return;
 if(data!==d||generation!==assetGen||(cv.width<cv.height)!==portrait||exporting||!readyAssets||audio.seeking||analysisError||frameTime!==audio.currentTime)return;
 try{await audio.play()}catch(e){status('Не удалось продолжить воспроизведение: '+e.message+'. Нажмите ▶.',true);}
}
// A range drag can emit many input events. Hold the song once, prepare
// the final real position on change, and never resume an obsolete scene.
async function finishPreviewSeek(intent){
 const current=()=>data===intent.data&&assetGen===intent.generation&&loadGeneration===intent.load&&(cv.width<cv.height)===intent.portrait&&!exporting&&readyAssets;
 if(!current()||!await recoverPreviewAnalysis()||!current()||audio.seeking||analysisError||frameTime!==audio.currentTime)return;
 try{await audio.play()}catch(e){status('Не удалось продолжить воспроизведение: '+e.message+'. Нажмите ▶.',true);}
}
function seekPreview(t,commit=false){
 if(!data||!readyAssets||exporting||preparePending||playbackPending||!Number.isFinite(t))return;
 if(!audio.paused&&!seekResume){
  seekResume={data,generation:assetGen,load:loadGeneration,portrait:cv.width<cv.height};
  audio.pause();
 }
 analysisError=false;frameTime=-1;
 audio.currentTime=Math.max(0,Math.min(Number.isFinite(audio.duration)?audio.duration:t,t));
 draw(true);
 if(commit){const intent=seekResume;seekResume=null;if(intent)void finishPreviewSeek(intent);}
}
function stageSignal(d,t,previous=null){
 const s=signalAt(d,t);s.stageEvents=stageEventsAt(d,t,previous);return s;
}
function stagePreviousStart(d,t){
 const f=frameIndex(d,t),start=analysisBlockStart(d,t);
 return start>0&&f-start<STAGE_HISTORY_FRAMES?start-600:null;
}
function sunsetCameraSignal(s,d,t,scene){
 if(scene==='sunset')s.sunsetPulse=sunsetPulseAt(d,t);
 if(scene==='club')s.clubBassPulse=sunsetPulseAt(d,t);
 if(scene==='avatar')s.avatarBassPulse=sunsetPulseAt(d,t);
 return s;
}
function previewSignal(d,t){
 const scene=selected?.scene,stage=scene==='stage';
 if(!d?.disk)return sunsetCameraSignal(stage?stageSignal(d,t):signalAt(d,t),d,t,scene);
 const f=frameIndex(d,t),start=analysisBlockStart(d,t),block=analysisBlocks.get(start);
 const previous=stage?stagePreviousStart(d,t):null;
 const missing=!block?start:previous!==null&&!analysisBlocks.has(previous)?previous:null;
 if(missing!==null){frameTime=-1;if(!analysisError&&!audio.paused&&!playbackPending){void resumeBufferedPreview(d);return null;}if(!analysisError)prioritizePreviewBlock(missing);if(!analysisError&&!analysisPending.has(missing)&&analysisPending.size<2)getBlock(d,missing).then(()=>{if(data===d&&!exporting){frameTime=-1;draw(true)}}).catch(e=>{if(e.name!=='ObsoleteAnalysisRead'&&data===d&&!exporting&&analysisBlockStart(d,audio.currentTime||0)===start){analysisError=true;audio.pause();status(e.message,true)}});return null;}
 analysisBlocks.delete(start);analysisBlocks.set(start,block);if(f-start>=480&&start+600<d.n&&!analysisBlocks.has(start+600)&&!analysisPending.has(start+600)&&analysisPending.size<2)getBlock(d,start+600).catch(()=>{});
 return sunsetCameraSignal(stage?stageSignal(block,t-start/60,previous===null?null:analysisBlocks.get(previous)):signalAt(block,(f-start)/60),d,t,scene);
}
// Media seeking can outlive currentTime's synchronous update.
function waitPreviewAudioSeek(media,signal){
 if(signal?.aborted)return Promise.reject(Error('Подготовка кадра отменена'));
 if(!media.seeking)return Promise.resolve();
 return new Promise((resolve,reject)=>{
  let done=false,timer;
  function finish(err){if(done)return;done=true;clearTimeout(timer);media.removeEventListener('seeked',check);media.removeEventListener('error',bad);media.removeEventListener('emptied',bad);signal?.removeEventListener('abort',cancel);err?reject(err):resolve();}
  function check(){if(!media.seeking)finish();}
  function bad(){finish(Error('Не удалось перемотать музыку'));}
  function cancel(){finish(Error('Подготовка кадра отменена'));}
  timer=setTimeout(()=>finish(Error('Музыка не отвечает при перемотке')),8000);
  media.addEventListener('seeked',check);media.addEventListener('error',bad);media.addEventListener('emptied',bad);
  signal?.addEventListener('abort',cancel,{once:true});if(signal?.aborted)cancel();else if(media.error)bad();else check();
 });
}
// The selection owns its recovery, so disposal cannot leave a pending media wait.
let previewRecovery=null;
function cancelPreviewRecovery(){previewRecovery?.abort();}
async function recoverPreviewAnalysis(){
 const d=data,preset=selected,g=assetGen,portrait=cv.width<cv.height;let t=audio.currentTime||0;
 if(!d||!preset||exporting||playbackPending||preparePending||!readyAssets)return false;
 let start=d.disk?analysisBlockStart(d,t):null;
 const videos=()=>sceneVideoSources(preset,sceneImages(preset),portrait);
 if(!analysisError&&!audio.seeking&&frameTime===t&&(!d.disk||analysisBlocks.has(start))&&previewVideosReady(videos(),t))return true;
 const recovering=analysisError;
 const controller=new AbortController();previewRecovery=controller;const signal=controller.signal;
 const sameScene=()=>!signal.aborted&&data===d&&g===assetGen&&(cv.width<cv.height)===portrait&&!exporting&&readyAssets&&selected?.id===preset.id&&selected?._revision===preset._revision;
 const current=()=>sameScene()&&audio.currentTime===t;
 // Keep the failed state until the requested analysis and video frames are ready.
 playbackPending=true;updateControls();
 status(recovering?'Восстановление музыкального анализа…':'Подготовка кадра для воспроизведения…');
 try{
  if(audio.seeking)await waitPreviewAudioSeek(audio,signal);
  if(!sameScene()||audio.seeking)return false;
  // The browser may clamp the requested seek to a real decodable position.
  t=audio.currentTime||0;start=d.disk?analysisBlockStart(d,t):null;
  if(d.disk){prioritizePreviewBlock(start);await waitForExportValue(getBlock(d,start),signal);const previous=preset.scene==='stage'?stagePreviousStart(d,t):null;if(previous!==null){prioritizePreviewBlock(previous);await waitForExportValue(getBlock(d,previous),signal);}}
  if(!current()||audio.seeking)return false;
  await seekExportVideos(videos(),t,signal);
  if(!current())return false;
  analysisError=false;frameTime=-1;draw(true);
  if(!current()||audio.seeking||analysisError||frameTime!==t||!previewVideosReady(videos(),t)){if(current())analysisError=true;return false;}
  status(recovering?'Музыкальный анализ восстановлен.':'Кадр готов к воспроизведению.');
  return true;
 }catch(e){if(current()){analysisError=true;audio.pause();status((recovering?'Не удалось восстановить анализ: ':'Не удалось подготовить кадр: ')+e.message+'. Нажмите ▶ для повторной попытки.',true);}return false;}
 finally{if(previewRecovery===controller)previewRecovery=null;playbackPending=false;updateControls();}
}
function createExportSignal(d,signal,scene){
 const stage=scene==='stage';
 let currentStart=-1,currentBlock=null,previousBlock=null;
 return async t=>{
  if(signal?.aborted)throw Error('Экспорт отменён');
  if(!d.disk)return sunsetCameraSignal(stage?stageSignal(d,t):signalAt(d,t),d,t,scene);
  const f=frameIndex(d,t),start=Math.floor(f/600)*600;
  if(start!==currentStart){
   previousBlock=stage&&currentStart===start-600?currentBlock:null;
   currentBlock=await waitForExportValue(getBlock(d,start),signal);currentStart=start;
   if(stage&&start>0&&!previousBlock)previousBlock=await waitForExportValue(getBlock(d,start-600),signal);
   // Prefetch exactly one next block; failure is retried at its actual boundary.
   if(start+600<d.n)getBlock(d,start+600).catch(()=>{});
  }
  return sunsetCameraSignal(stage?stageSignal(currentBlock,t-start/60,previousBlock):signalAt(currentBlock,(f-start)/60),d,t,scene);
 };
}
// Reset the bitmap and entire context state after a failed render.
// A scene can throw after an inner save(), leaving a clip/transform on the stack.
function resetFailedCanvas(canvas){canvas.width=canvas.width;}
function failPreview(message){
 resetFailedCanvas(cv);readyAssets=false;frameTime=-1;audio.pause();updateControls();
 status(message+' Нажмите «Обновить» для повторной загрузки.',true);
}
function draw(force=false){
 if(!selected||exporting||!readyAssets)return;let t=audio.currentTime||0;
 const im=sceneImages(selected),videos=sceneVideoSources(selected,im,cv.width<cv.height);
 if(videos.some(v=>v.error)){
  disposeAssets(selected.id);failPreview('Видеофон недоступен.');return;
 }
 if(force||t!==frameTime){
  const signal=previewSignal(data,t);
  if(signal){
   const precise=audio.paused||audio.seeking;
   try{if(syncPreviewVideos(videos,t,precise)){render(ctx,selected,model(selected),(selected.scene==='club'||selected.scene==='halo')?{...signal,duration:data?Number($('seek').max):undefined}:signal,t,cv.width,cv.height,im);frameTime=t;}
   else frameTime=-1;}catch(e){failPreview('Ошибка предпросмотра: '+e.message);return;}
  }
 }
 const elapsed=$('elapsed'),clock=playbackClock(t);if(elapsed.textContent!==clock)elapsed.textContent=clock;
 const seek=$('seek');if(Number.isFinite(audio.duration)&&Math.abs(Number(seek.value)-t)>=.01)seek.value=t;
}
function loop(ms){
 if(!exporting&&selected&&readyAssets&&(selected.scene==='stage'||ms-previewStamp>=32)){
  previewStamp=ms;
  const videoError=sceneVideoSources(selected,sceneImages(selected),cv.width<cv.height).some(v=>v.error);
  if(videoError||(!analysisError&&(!audio.paused||audio.seeking||frameTime!==audio.currentTime)))draw();
 }
 raf=requestAnimationFrame(loop);
}
// A thumbnail caches identity, never a strong reference to a decoded media resource.
const mediaIdentities=new WeakMap();let mediaSequence=0;
function mediaIdentity(value){if(!mediaIdentities.has(value))mediaIdentities.set(value,++mediaSequence);return mediaIdentities.get(value);}
function requiredPresetAssets(p){
 const declared=p.assets||[];
 // Built-in scene implementations may address their own declared resources.
 if(p.scene!=='layers')return declared;
 const used=new Set(Object.keys(p.fonts||{}));
 for(const layer of p.layers||[]){
  for(const overlay of [{},layer.landscape||{},layer.portrait||{}]){
   const a={...layer,...overlay};
   if((a.type==='image'||a.type==='video')&&a.asset)used.add(a.asset);
  }
 }
 return declared.filter(name=>used.has(name));
}
function releaseMedia(obj){
 for(const v of Object.values(obj)){
  if(v instanceof HTMLVideoElement){cancelVideoRefresh(v);v.onseeked=null;v.pause();v.removeAttribute('src');v.load();}
  else if(v instanceof HTMLImageElement)v.removeAttribute('src');
 }
}
function disposeAssets(id){const old=assets.get(id);if(old){releaseMedia(old.items);for(const f of old.fonts||[])document.fonts.delete(f);if(old.fonts?.length){invalidateTextMetrics();catalogFontVersion++;}assets.delete(id)}}
let assetLoad=null;const photoLoads=new Set();
function pendingPhoto(){return [...photoLoads].some(x=>x.generation===assetGen&&!x.controller.signal.aborted);}
function cancelPhotoLoads(){for(const pending of photoLoads)pending.controller.abort();}
function cancelAssetLoad(){assetLoad?.controller.abort();assetLoad=null;}
function waitAsset(promise,signal,ms=15000){
 return new Promise((resolve,reject)=>{
  let done=false;
  const timer=setTimeout(()=>finish(Error('Ресурс не отвечает')),ms);
  function finish(err,value){if(done)return;done=true;clearTimeout(timer);signal.removeEventListener('abort',cancel);err?reject(err):resolve(value);}
  function cancel(){finish(Error('Выбор визуализации изменён'));}
  // Always observe the underlying promise, even if the selection is already obsolete.
  Promise.resolve(promise).then(v=>finish(null,v),finish);
  signal.addEventListener('abort',cancel,{once:true});if(signal.aborted)cancel();
 });
}
function loadVideoAsset(v,src,signal){
 let ok,bad;
 const loaded=new Promise((resolve,reject)=>{ok=resolve;bad=()=>reject(Error('Не удалось открыть видеофон'));v.addEventListener('loadeddata',ok);v.addEventListener('error',bad);});
 const waiting=waitAsset(loaded,signal);
 try{v.src=src;v.load();}catch(e){bad();}
 return waiting.finally(()=>{v.removeEventListener('loadeddata',ok);v.removeEventListener('error',bad);});
}
async function checkLocalVideo(file){
 if(!file.size||file.size>128*1024*1024)throw Error('Выберите видео размером до 128 МБ');
 const source=URL.createObjectURL(file),video=document.createElement('video');
 video.muted=true;video.preload='auto';video.playsInline=true;
 try{
  await loadVideoAsset(video,source,new AbortController().signal);
  if(!Number.isFinite(video.duration)||video.duration<=0||!video.videoWidth||!video.videoHeight)
   throw Error('Не удалось открыть видеофон');
 }finally{
  video.removeAttribute('src');video.load();URL.revokeObjectURL(source);
 }
}
function loadAssets(p){
 if(assets.get(p.id)?.revision===p._revision)return Promise.resolve();
 const key=p.id+'\u0000'+p._revision;
 if(assetLoad?.key===key&&!assetLoad.controller.signal.aborted)return assetLoad.promise;
 cancelAssetLoad();const controller=new AbortController();
 const task={key,controller,promise:null};
 task.promise=loadAssetsOnce(p,controller.signal);assetLoad=task;
 const clear=()=>{if(assetLoad===task)assetLoad=null;};task.promise.then(clear,clear);
 return task.promise;
}
async function loadAssetsOnce(p,signal){
 let obj=Object.create(null),fonts=[];
 try{
  if(p.scene==='stage'){status('Подготовка световых эффектов…');await prepareStageTextures(ctx,signal);if(signal.aborted)throw Error('Выбор визуализации изменён');}
  for(const name of requiredPresetAssets(p)){
   if(signal.aborted)throw Error('Выбор визуализации изменён');
   try{
    const src='/asset/'+encodeURIComponent(p.id)+'/'+name.split('/').map(encodeURIComponent).join('/')+'?rev='+encodeURIComponent(p._revision);
    if(/\.(png|jpg|jpeg|webp)$/i.test(name)){
     const i=new Image();obj[name]=i;i.src=src;await waitAsset(i.decode(),signal);
    }else if(/\.(mp4|webm)$/i.test(name)){
     const v=document.createElement('video');v.preload='auto';v.muted=true;v.playsInline=true;obj[name]=v;
     await loadVideoAsset(v,src,signal);
     if(!Number.isFinite(v.duration)||v.duration<=0||!v.videoWidth||!v.videoHeight)throw Error('Некорректная длительность видеофона');
    }else if(/\.(ttf|otf|woff2)$/i.test(name)){
     const family=(p.fonts||{})[name];
     if(family){const font=new FontFace(family,`url("${src}")`);await waitAsset(font.load(),signal);fonts.push(font);}
    }
   }catch(e){throw Error('Не удалось загрузить ресурс '+name+': '+e.message);}
  }
  if(!signal.aborted&&selected?.id===p.id&&selected?._revision===p._revision&&all.some(x=>x.id===p.id&&x._revision===p._revision)){
   disposeAssets(p.id);for(const f of fonts)document.fonts.add(f);
   if(fonts.length){invalidateTextMetrics();catalogFontVersion++;}
   assets.set(p.id,{revision:p._revision,items:obj,fonts});
  }
 }finally{if(assets.get(p.id)?.items!==obj)releaseMedia(obj);}
}
function videoTime(v,t){return Number.isFinite(v.duration)&&v.duration>0?Math.max(0,Math.min(v.duration-.001,Math.max(0,t%v.duration))):0;}
function previewVideosReady(videos,t){
 return videos.every(v=>!v.error&&v.readyState>=2&&!v.seeking&&Math.abs(v.currentTime-videoTime(v,t))<.002);
}
// Track decoder inactivity, not total playback time. Reset on successful
// decoding, explicit recovery, or a new layout/selection.
let previewVideoWaits=new WeakMap();
// A completed native seek is not necessarily a newly presented video
// texture. Redraw once on presentation and once on the next paint for
// a paused preview. Neither callback changes the clock or seeks again.
const previewVideoRefresh=new WeakMap();
function cancelVideoRefresh(v){
 const old=previewVideoRefresh.get(v);if(!old)return;
 previewVideoRefresh.delete(v);
 if(old.frame!=null)cancelAnimationFrame(old.frame);
 if(old.media!=null&&typeof v.cancelVideoFrameCallback==='function')v.cancelVideoFrameCallback(old.media);
}
function refreshDecodedPreview(v,target,generation,portrait){
 cancelVideoRefresh(v);
 const pending={frame:null,media:null};previewVideoRefresh.set(v,pending);
 const current=()=>previewVideoRefresh.get(v)===pending&&!exporting&&generation===assetGen&&(cv.width<cv.height)===portrait&&audio.paused&&readyAssets&&!v.seeking&&v.readyState>=2&&Math.abs(v.currentTime-target)<.002&&Math.abs(videoTime(v,audio.currentTime||0)-target)<.002;
 const redraw=()=>{if(current()){frameTime=-1;draw(true);}};
 pending.frame=requestAnimationFrame(()=>{pending.frame=null;redraw();});
 if(typeof v.requestVideoFrameCallback==='function'){
  pending.media=v.requestVideoFrameCallback(()=>{pending.media=null;redraw();});
 }
}
function resetPreviewVideoWaits(){previewVideoWaits=new WeakMap();}
function pendingPreviewVideo(v,now){
 const started=previewVideoWaits.get(v);
 if(started===undefined)previewVideoWaits.set(v,now);
 else if(now-started>=8000)throw Error('Видеофон не отвечает при подготовке кадра');
}
function syncPreviewVideos(videos,t,precise=false){
 let ready=true;const now=performance.now();
 for(const v of videos){
  const target=videoTime(v,t),tolerance=precise?.002:.055;
  // Metadata is sufficient to request a new position. A decoder with no
  // current frame must not wait indefinitely for the previous position.
  if(v.error)throw Error('Ошибка видеофона');
  if(v.readyState<1||v.seeking){pendingPreviewVideo(v,now);ready=false;continue;}
  if(v.readyState<2){pendingPreviewVideo(v,now);ready=false;}
  else previewVideoWaits.delete(v);
  if(Math.abs(v.currentTime-target)>tolerance){
   // currentTime changes synchronously, but the decoded pixels do not.
   // Keep the last complete composition until all active videos are ready.
   ready=false;pendingPreviewVideo(v,now);
   const generation=assetGen,portrait=cv.width<cv.height;
   cancelVideoRefresh(v);
   v.onseeked=()=>{v.onseeked=null;if(!exporting&&generation===assetGen&&(cv.width<cv.height)===portrait){
    frameTime=-1;draw(true);
    if(audio.paused&&!v.seeking&&Math.abs(v.currentTime-target)<.002)refreshDecodedPreview(v,target,generation,portrait);
   }};
   v.currentTime=target;
  }
 }
 return ready;
}
function seekVideoFrame(v,target,signal){
 const ready=()=>!v.seeking&&v.readyState>=2&&Math.abs(v.currentTime-target)<.002;
 if(signal?.aborted)return Promise.reject(Error('Экспорт отменён'));
 if(v.error)return Promise.reject(Error('Ошибка видеофона'));
 if(ready())return Promise.resolve();
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>finish(Error('Видеофон не отвечает')),8000);
  let done=false;
  function finish(err){if(done)return;done=true;clearTimeout(timer);for(const event of ['seeked','loadeddata','canplay'])v.removeEventListener(event,check);v.removeEventListener('error',bad);v.removeEventListener('emptied',bad);signal?.removeEventListener('abort',cancel);err?reject(err):resolve();}
  function cancel(){finish(Error('Экспорт отменён'));}
  function check(){if(v.error)bad();else if(ready())finish();}
  function bad(){finish(Error('Ошибка видеофона'))}
  for(const event of ['seeked','loadeddata','canplay'])v.addEventListener(event,check);
  v.addEventListener('error',bad);v.addEventListener('emptied',bad);
  signal?.addEventListener('abort',cancel,{once:true});
  if(signal?.aborted){cancel();return;}
  try{if(Math.abs(v.currentTime-target)>=.002)v.currentTime=target;check();}catch(e){finish(e)}
 });
}
async function seekExportVideos(videos,t,signal){await Promise.all(videos.map(v=>{previewVideoWaits.delete(v);cancelVideoRefresh(v);v.onseeked=null;return seekVideoFrame(v,videoTime(v,t),signal)}));}
const catalogEntries=new Map();let catalogFontVersion=0;
function catalogDimensions(portrait){return portrait?[135,240]:[240,135];}
function buildCatalog(){
 const [tw,th]=catalogDimensions($('aspect').value==='portrait');
 const cat=$('catalog'),live=new Set(all.map(p=>p.id)),count=$('count');if(count.textContent!==String(all.length))count.textContent=String(all.length);
 for(const [id,e] of catalogEntries)if(!live.has(id)){e.button.remove();catalogEntries.delete(id);}
 for(let index=0;index<all.length;index++){
  const p=all[index];let e=catalogEntries.get(p.id);
  if(!e){const button=document.createElement('button'),thumb=document.createElement('canvas'),label=document.createElement('span');thumb.width=tw;thumb.height=th;button.dataset.id=p.id;button.append(thumb,label);e={button,thumb,label,key:null,refs:[]};catalogEntries.set(p.id,e);}
  const {button,thumb,label}=e,pressed=String(selected?.id===p.id),className='preset'+(pressed==='true'?' selected':'');if(button.className!==className)button.className=className;if(button.getAttribute('aria-pressed')!==pressed)button.setAttribute('aria-pressed',pressed);if(button.disabled!==exporting)button.disabled=exporting;if(label.textContent!==p.name)label.textContent=p.name;button.onclick=()=>{if(readyAssets&&selected?.id===p.id&&selected?._revision===p._revision)return;return select(p);};
  if(cat.children[index]!==button)cat.insertBefore(button,cat.children[index]??null);
  const m=model(p),im=sceneImages(p),refs=Object.entries(im).map(([k,v])=>[k,mediaIdentity(v)]).sort(([a],[b])=>a.localeCompare(b)),key=JSON.stringify([p._revision,p.scene,m,catalogFontVersion,tw,th]);
  const same=e.key===key&&e.refs.length===refs.length&&refs.every(([k,v],i)=>e.refs[i][0]===k&&e.refs[i][1]===v);
  if(same)continue;
  if(thumb.width!==tw||thumb.height!==th){thumb.width=tw;thumb.height=th;}
  const s=emptySignal();s.bass=.54;s.mid=.43;s.high=.48;s.energy=.5;s.beat=.35;s.bands=Float32Array.from({length:64},(_,i)=>.15+.46*Math.abs(Math.sin(i*.34))*Math.exp(-i/95));s.wave=Float32Array.from({length:64},(_,i)=>Math.sin(i*.65)*.23);
  try{render(thumb.getContext('2d'),p,m,s,1.4,tw,th,im);button.removeAttribute('title');e.key=key;e.refs=refs;}catch(err){resetFailedCanvas(thumb);button.title='Ошибка миниатюры: '+err.message;e.key=null;e.refs=[];}
 }
}
let catalogUpdateTimer=null;
function refreshEditedPreset(){draw(true);clearTimeout(catalogUpdateTimer);catalogUpdateTimer=setTimeout(()=>{if(!exporting)buildCatalog()},160);}
// Preserve a running song across a scene load, never play an obsolete scene.
let selectionResume=null;
async function resumeScenePlayback(intent,g){
 const current=()=>selectionResume===intent&&g===assetGen&&intent.data===data&&intent.load===loadGeneration;
 if(!current())return;
 if(preparePending||playbackPending||exporting||!readyAssets){selectionResume=null;return;}
 const ok=await recoverPreviewAnalysis();
 if(!current())return;
 selectionResume=null;
 if(!ok||!readyAssets||exporting||audio.seeking||analysisError||frameTime!==audio.currentTime)return;
 try{await audio.play()}catch(e){status('Не удалось продолжить воспроизведение: '+e.message+'. Нажмите ▶.',true);}
}
async function select(p){if(exporting)return;resetPreviewVideoWaits();cancelPhotoLoads();seekResume=null;cancelPreviewRecovery();if(!audio.paused)selectionResume={data,load:loadGeneration};const resume=selectionResume;if(selected?.id!==p.id||selected?._revision!==p._revision)cancelAssetLoad();let g=++assetGen;if(selected?.id===p.id&&!readyAssets)disposeAssets(p.id);readyAssets=false;if(!audio.paused)audio.pause();selected=p;for(const id of [...assets.keys()])if(id!==p.id)disposeAssets(id);frameTime=-1;ctx.clearRect(0,0,cv.width,cv.height);updateControls();buildCatalog();$('sceneName').textContent=p.name;$('description').textContent=p.description||'';let el=$('fields');el.textContent='';let m=model(p),im=imgs(p);for(let f of p.texts||[]){let l=document.createElement('label');l.className='field';let title=document.createElement('span');title.textContent=f.label;l.append(title);const value=m[f.id]||'',sunsetTitle=p.scene==='sunset'&&f.id==='title',multiline=sunsetTitle||multilineField(f,value),inp=document.createElement(multiline?'textarea':'input');if(f.type==='lyrics'||sunsetTitle){inp.placeholder='[00:05.20] Первая строка\n[00:10.00] Вторая строка';inp.maxLength=f.maxLength||30000;}else{if(multiline)inp.className='multiline-text';else inp.type='text';inp.maxLength=f.maxLength||160;}inp.value=value;inp.dataset.field=f.id;inp.oninput=()=>{editText(p,f,inp.value);refreshEditedPreset()};l.append(inp);el.append(l)}for(let f of p.images||[]){let l=document.createElement('div');l.className='field';let title=document.createElement('span');title.textContent=f.label;l.append(title);let row=document.createElement('div');row.className='image-field';let thumb=document.createElement('img');thumb.alt='';if(im[f.id])thumb.src=im[f.id].src;let input=document.createElement('input');input.type='file';input.accept='image/png,image/jpeg,image/webp';input.hidden=true;input.id='img_'+f.id;let choose=document.createElement('button');choose.type='button';choose.className='button secondary';choose.textContent='Фото';choose.setAttribute('aria-label','Выбрать: '+f.label);choose.onclick=()=>{if(!input.disabled)input.click()};let photoVersion=0,photoController=null;let remove=document.createElement('button');remove.className='secondary';remove.textContent='×';remove.title='Убрать фото';remove.setAttribute('aria-label','Убрать: '+f.label);remove.onclick=()=>{if(exporting)return;photoVersion++;photoController?.abort();input.value='';if(im[f.id])URL.revokeObjectURL(im[f.id].src);delete im[f.id];thumb.removeAttribute('src');updateControls();refreshEditedPreset()};input.onchange=async()=>{let file=input.files[0];if(!file||exporting)return;input.value='';const version=++photoVersion;photoController?.abort();const controller=new AbortController();photoController=controller;const signal=controller.signal,pending={generation:g,controller};photoLoads.add(pending);updateControls();try{if(file.size>30*1024*1024)throw Error('Изображение больше 30 МБ');let i=new Image();i.src=URL.createObjectURL(file);try{await waitAsset(i.decode(),signal,60000)}catch(e){URL.revokeObjectURL(i.src);throw e}if(g!==assetGen||exporting||version!==photoVersion){URL.revokeObjectURL(i.src);return}if(i.naturalWidth*i.naturalHeight>16000000){const ratio=Math.sqrt(16000000/(i.naturalWidth*i.naturalHeight));const scaled=document.createElement('canvas');scaled.width=Math.max(1,Math.floor(i.naturalWidth*ratio));scaled.height=Math.max(1,Math.floor(i.naturalHeight*ratio));try{scaled.getContext('2d').drawImage(i,0,0,scaled.width,scaled.height);const b=await waitAsset(new Promise((resolve,reject)=>scaled.toBlob(v=>v?resolve(v):reject(Error('Не удалось уменьшить фото')),'image/png')),signal,60000);const reduced=new Image();reduced.src=URL.createObjectURL(b);try{await waitAsset(reduced.decode(),signal,60000)}catch(e){URL.revokeObjectURL(reduced.src);throw e}URL.revokeObjectURL(i.src);i=reduced;}catch(e){URL.revokeObjectURL(i.src);throw e}finally{scaled.width=1;scaled.height=1;}if(g!==assetGen||exporting||version!==photoVersion){URL.revokeObjectURL(i.src);return}}if(im[f.id])URL.revokeObjectURL(im[f.id].src);im[f.id]=i;thumb.src=i.src;refreshEditedPreset()}catch(e){if(g===assetGen&&version===photoVersion)status('Ошибка изображения: '+e.message,true)}finally{photoLoads.delete(pending);if(photoController===controller)photoController=null;if(version===photoVersion)input.value='';updateControls()}};row.append(thumb,choose,remove,input);l.append(row);el.append(l)}if(!el.children.length)el.textContent='В этом пресете нет редактируемых полей.';draw(true);try{await loadAssets(p);if(g===assetGen){readyAssets=true;for(const id of [...assets.keys()])if(id!==p.id)disposeAssets(id);buildCatalog();draw(true);if(resume)await resumeScenePlayback(resume,g)}}catch(e){if(g===assetGen){selectionResume=null;readyAssets=false;status(e.message,true)}}finally{updateControls()}}
let scanTask=null,importPending=false;
function scan(force=false){if(exporting||importPending&&!force)return Promise.resolve(false);if(scanTask)return force?scanTask.then(()=>scan(true)):scanTask;const task=scanOnce(force);scanTask=task;const clear=()=>{if(scanTask===task)scanTask=null};task.then(clear,clear);return task;}
async function scanOnce(force=false){if(scanBusy||exporting)return false;scanBusy=true;try{let r=await libraryRequest('/api/presets',undefined,30000,'Библиотека не отвечает. Нажмите «Обновить».');if(exporting)return false;let next=JSON.stringify(r);if(next!==signature||force){signature=next;let current=selected?.id;for(let p of r.presets){let old=all.find(x=>x.id===p.id);if(old&&old._revision!==p._revision){disposeAssets(p.id);models.delete(p.id)}}for(const id of assets.keys())if(!r.presets.some(p=>p.id===id))disposeAssets(id);all=r.presets;$('presetErrors').textContent=r.errors.map(x=>x.file+': '+x.error).join(' · ');let p=all.find(x=>x.id===current)||all[0];if(p){if(selected?.id!==p.id||selected?._revision!==p._revision||!readyAssets){await select(p)}else{selected=p;buildCatalog()}}else{cancelPhotoLoads();++assetGen;selectionResume=null;seekResume=null;cancelPreviewRecovery();cancelAssetLoad();readyAssets=false;selected=null;frameTime=-1;audio.pause();$('description').textContent='';ctx.clearRect(0,0,cv.width,cv.height);buildCatalog();$('fields').textContent='Добавьте пресет';$('sceneName').textContent='Нет визуализаций'};}return true;}catch(e){if(!exporting)status('Ошибка библиотеки: '+e.message,true);return false}finally{scanBusy=false;updateControls()}}
function updateControls(){let ready=!!data&&!!musicFile&&!!selected&&readyAssets&&!preparePending;$('play').disabled=!ready||exporting||playbackPending;$('seek').disabled=!ready||exporting||playbackPending;$('export').disabled=!ready||!info?.ffmpeg||exporting||playbackPending||pendingPhoto()||importPending||choosingOutputFolder;$('chooseOut').disabled=!info||exporting||choosingOutputFolder;$('openOut').disabled=!info||choosingOutputFolder;$('cancel').hidden=!exporting;$('music').disabled=exporting||preparePending||playbackPending;$('chooseMusic').disabled=$('music').disabled;$('chooseMusicTop').disabled=$('music').disabled;$('aspect').disabled=exporting||!info;$('res').disabled=exporting||!info;document.querySelectorAll('#fields input,#fields textarea,#fields button,#catalog button').forEach(x=>x.disabled=exporting);for(const id of ['refresh','presetFile','choosePreset'])$(id).disabled=exporting||importPending;}
// Cleanup is idempotent; do not lock the UI on a lost response.
async function releaseSession(path,id){if(id)try{await libraryRequest(url(path,{id}),new Blob(),10000,'Не получено подтверждение освобождения ресурса')}catch{}}
async function releaseAudioId(id){await releaseSession('/api/audio/release',id)}
async function releaseAudio(){const id=audioSession;audioSession=null;resetAnalysisCache();await releaseAudioId(id)}
async function releasePlayback(){const id=playbackSession;playbackSession=null;await releaseSession('/api/playback/release',id)}
async function fallbackPlayback(resume=false){
 if(!musicFile||preparePending||!(info?.audioDecode??info?.ffmpeg)||playbackPending||playbackFailed||playbackSession||exporting)return false;
 const gen=loadGeneration,f=musicFile,t=audio.currentTime||0;
 playbackPending=true;playbackFailed=true;updateControls();status('Подготовка совместимого звука для воспроизведения…');
 try{
  const cached=audioSession&&data?.disk;
  const r=await libraryRequest(cached?url('/api/playback/prepare',{audio_session:audioSession}):'/api/playback/prepare',cached?new Blob():f,2400000,'Не получено подтверждение подготовки совместимого звука');
  if(gen!==loadGeneration){await releaseSession('/api/playback/release',r.id);return false}
  playbackSession=r.id;audio.pause();audio.src=r.url;
  await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>done(Error('Не удалось загрузить совместимый звук')),15000);
   function done(err){clearTimeout(timer);audio.removeEventListener('loadedmetadata',ok);audio.removeEventListener('error',bad);err?reject(err):resolve()}
   function ok(){done()}function bad(){done(Error('Браузер не открыл совместимый звук'))}
   audio.addEventListener('loadedmetadata',ok,{once:true});audio.addEventListener('error',bad,{once:true});audio.load();
  });
  if(gen!==loadGeneration)return false;
  if(t>0)audio.currentTime=Math.min(t,audio.duration||t);
  frameTime=-1;
  status('Совместимое воспроизведение готово. Экспорт использует оригинал.');
 }catch(e){audio.removeAttribute('src');audio.load();await releasePlayback();status('Воспроизведение недоступно: '+e.message+'. Экспорт исходной музыки доступен.',true);return false}
 finally{playbackPending=false;updateControls()}
 // Keep the compatible source even if preparing the current frame fails.
 if(resume&&await recoverPreviewAnalysis()){
  try{await audio.play()}catch{status('Нажмите ▶ для воспроизведения.')}
 }
 return true;
}
$('chooseMusic').onclick=$('chooseMusicTop').onclick=()=>{if(!$('music').disabled)$('music').click()};
$('choosePreset').onclick=()=>{if(!$('presetFile').disabled)$('presetFile').click()};
$('music').onchange=async()=>{
 const f=$('music').files[0];$('music').value='';
 if(!f||exporting||preparePending||playbackPending)return;
 if(!f.size||f.size>512*1024*1024){status(f.size?'Максимальный размер аудио — 512 МБ':'Пустой аудиофайл',true);return;}
 selectionResume=null;seekResume=null;const gen=++loadGeneration;let candidate=null,worker=null,finished=false,newURL=null,analysisTimer=null;
 audio.pause();preparePending=true;updateControls();status('Подготовка аудио…');progress(0);
 async function finish(error,result,duration){
  if(finished)return;finished=true;clearTimeout(analysisTimer);
  if(worker)worker.terminate();analysisWorker=null;
  let first=null;
  try{
   if(!error){
    if(!result||!Number.isInteger(result.n)||result.n<1)throw Error('Неверный результат анализа');
    if(result.disk)first=await readAnalysisBlock(result,0,candidate);
    newURL=URL.createObjectURL(f);
   }
  }catch(e){error=e.message;}
  if(error||gen!==loadGeneration){
   if(newURL)URL.revokeObjectURL(newURL);
   await releaseAudioId(candidate);candidateSession=null;preparePending=false;progress(null);updateControls();
   status('Не удалось открыть аудио: '+(error||'выбор изменён')+(musicFile?'. Предыдущая песня сохранена.':''),true);
   return;
  }
  // Commit only after analysis and first block have succeeded. Old playback and source stay intact until this point.
  const oldSession=audioSession,oldURL=musicURL;
  audio.removeAttribute('src');audio.load();
  await releasePlayback();
  resetAnalysisCache();audioSession=candidate;candidateSession=null;data=result;musicFile=f;musicURL=newURL;
  if(first)analysisBlocks.set(0,first);
  playbackFailed=false;$('trackFile').textContent=f.name;$('seek').value=0;$('seek').max=duration;
  $('elapsed').textContent='0:00';$('duration').textContent=playbackClock(duration);
  audio.src=musicURL;audio.load();if(oldURL)URL.revokeObjectURL(oldURL);
  await releaseAudioId(oldSession);
  preparePending=false;progress(null);status('Музыка готова'+tempoDescription(result)+'. Выберите пресет и нажмите ▶.');updateControls();draw(true);if(audio.error)void fallbackPlayback();
 }
 try{
  let payload,transfer=[],duration;
  if(info.audioDecode??info.ffmpeg){
   const path=audioSession?url('/api/audio/prepare',{replace:audioSession}):'/api/audio/prepare';
   // Allow the native decoder and its optional phase-cancellation rescue
   // their full server budgets, but do not wait forever for a lost reply.
   const r=await libraryRequest(path,f,4200000,'Не получено подтверждение подготовки аудио');candidate=r.id;candidateSession=candidate;duration=r.duration;
   payload={remote:{id:candidate,samples:r.samples,token:info.token,disk:true},rate:r.rate,duration};
  }else{
   // Analysis does not need a playback device. The decoder resamples at
   // 24 kHz and retains the source channels for the analysis mix.
   const decoder=new OfflineAudioContext(1,1,24000);
   const decoded=await decoder.decodeAudioData(await f.arrayBuffer());
   duration=decoded.duration;if(duration>3600)throw Error('Без FFmpeg максимальная длительность — 60 минут');
   const rate=decoded.sampleRate,mono=mixAnalysisChannels(decoded);
   payload={samples:mono,rate,duration};transfer=[mono.buffer];
  }
  status('Анализ частот, ритма и музыкальных акцентов…');worker=new Worker('audio-worker.js');analysisWorker=worker;
  // Inactivity deadline, not a total song duration limit.
  function armAnalysisTimeout(){clearTimeout(analysisTimer);analysisTimer=setTimeout(()=>void finish('Обработчик музыки перестал отвечать',null,duration),120000);}
  worker.onerror=e=>finish(e.message||'Ошибка обработчика музыки',null,duration);
  worker.onmessageerror=()=>finish('Не удалось прочитать результат анализа',null,duration);
  worker.onmessage=({data:r})=>{if(finished||gen!==loadGeneration)return;if(r.error)return finish(r.error,null,duration);if(r.progress!==undefined){if(Number.isFinite(r.progress)&&r.progress>=0&&r.progress<=1){armAnalysisTimeout();progress(r.progress);}return;}if(r.done)void finish(null,r,duration);};
  armAnalysisTimeout();worker.postMessage(payload,transfer);
 }catch(e){await finish(e.message,null,0);}
};
$('play').onclick=async()=>{seekResume=null;if(audio.paused){if(!await recoverPreviewAnalysis())return;try{await audio.play()}catch(e){if(audio.error||e.name==='NotSupportedError'){if(!await fallbackPlayback(true)&&!playbackPending)status('Не удалось воспроизвести звук. Экспорт доступен.',true)}else status(e.message,true)}}else audio.pause()};audio.onplay=()=>{$('play').textContent='Ⅱ'};audio.onpause=()=>{$('play').textContent='▶';draw(true)};audio.onended=()=>{audio.pause();draw(true)};audio.onerror=()=>{if(musicFile&&!exporting&&!playbackPending&&!playbackFailed)void fallbackPlayback();};$('seek').oninput=()=>seekPreview(Number($('seek').value));$('seek').onchange=()=>seekPreview(Number($('seek').value),true);audio.onseeked=()=>draw(true);$('aspect').onchange=()=>{resize();rememberOutputSettings()};$('res').onchange=rememberOutputSettings;

 // Preview volume is deliberately independent of the source PCM and MP4 export.
 const volumeControl=$('volumeControl'),volumeButton=$('volumeButton'),volumePopup=$('volumePopup'),volumeSlider=$('volumeSlider');
 function syncPreviewVolume(){
  const value=Math.round(audio.volume*100);
  volumeSlider.value=String(value);$('volumeValue').textContent=value+'%';
  volumeButton.title='Громкость: '+value+'%';volumeButton.setAttribute('aria-label',volumeButton.title);
  volumeButton.dataset.silent=String(value===0||audio.muted);
 }
 function setVolumeOpen(open,restoreFocus=false){
  volumePopup.hidden=!open;volumeButton.setAttribute('aria-expanded',String(open));
  if(open)volumeSlider.focus({preventScroll:true});else if(restoreFocus)volumeButton.focus({preventScroll:true});
 }
 volumeButton.addEventListener('click',()=>setVolumeOpen(volumePopup.hidden));
 volumeSlider.addEventListener('input',()=>{audio.volume=Number(volumeSlider.value)/100;syncPreviewVolume();});
 audio.addEventListener('volumechange',syncPreviewVolume);
 document.addEventListener('pointerdown',e=>{if(!volumePopup.hidden&&!volumeControl.contains(e.target))setVolumeOpen(false);});
 volumeControl.addEventListener('keydown',e=>{if(e.key==='Escape'&&!volumePopup.hidden){e.preventDefault();e.stopPropagation();setVolumeOpen(false,true);}});
 volumeControl.addEventListener('focusout',e=>{if(!volumePopup.hidden&&e.relatedTarget&&!volumeControl.contains(e.relatedTarget))setVolumeOpen(false);});
 syncPreviewVolume();

$('refresh').onclick=()=>scan(true);$('openLib').onclick=()=>api('/api/open-folder',new Blob()).catch(e=>status(e.message,true));$('openOut').onclick=()=>api('/api/open-folder?kind=output',new Blob()).catch(e=>status(e.message,true));$('presetFile').onchange=async()=>{
 const input=$('presetFile'),f=input.files[0];input.value='';
 if(!f||exporting||importPending)return;
 const video=/\.(mp4|webm)$/i.test(f.name);
 importPending=true;updateControls();status(video?'Добавление видео…':'Добавление пресета…');
 try{
  if(video)await checkLocalVideo(f);
  const imported=await libraryRequest(url('/api/import',{name:f.name}),f,600000,'Подтверждение импорта не получено. Проверьте каталог через «Обновить» перед повторной попыткой.');
  if(await scan(true)){
   const added=all.find(p=>p.id===imported.imported_video);
   if(added)await select(added);
   if(!selected||readyAssets)status(video?'Видео добавлено.':'Пресет добавлен.');
   else status('Пресет сохранён, но выбранная сцена не загрузилась. Нажмите «Обновить».',true);
  }
  else status('Пресет сохранён, но каталог не обновлён. Нажмите «Обновить».',true);
 }catch(e){status(e.message,true)}
 finally{importPending=false;updateControls();}
};
function blobFrame(canvas,signal){return waitAsset(new Promise((res,rej)=>canvas.toBlob(b=>b?res(b):rej(Error('Не удалось получить кадр')),'image/jpeg',.94)),signal,60000)}
function exportAudioRequest(params,source,d,session){
 if(d?.disk&&session)return {path:url('/api/export/start',{...params,audio_session:session}),body:new Blob()};
 return {path:url('/api/export/start',params),body:source};
}
let cancelRequest=null,exportAbortController=null;
function requestExportCancel(){
 if(!job)return Promise.resolve(false);
 if(!cancelRequest){const id=job;cancelRequest=confirmExportCancel(signal=>api(url('/api/export/cancel',{id}),new Blob(),signal));}
 return cancelRequest;
}
$('cancel').onclick=()=>{abortExport=true;exportAbortController?.abort();$('cancel').disabled=true;status('Останавливаем экспорт…');void requestExportCancel();};
$('export').onclick=async()=>{if(exporting||choosingOutputFolder||preparePending||playbackPending||pendingPhoto()||importPending||!data||!musicFile||!selected||!readyAssets)return;seekResume=null;exporting=true;abortExport=false;cancelRequest=null;exportAbortController=new AbortController();$('cancel').disabled=false;let can=null;try{audio.pause();updateControls();let [w,h]=dims(),n=data.n;can=document.createElement('canvas');can.width=w;can.height=h;let cx=can.getContext('2d',{alpha:false});if(!cx)throw Error('Не удалось создать холст экспорта');let p=selected,m=Object.assign(Object.create(null),model(p)),im=Object.assign(Object.create(null),sceneImages(p)),f=musicFile;progress(0);status('Подготовка экспорта…');if(p.scene==='miami'){const loaded=await waitAsset(document.fonts.load('400 32px "Bad Script"','Artist ӘҒҚҢӨҰҮҺІ Русский'),exportAbortController.signal);if(!loaded.some(font=>font.status==='loaded'))throw Error('Не удалось загрузить шрифт неоновой сцены');invalidateTextMetrics();}const request=exportAudioRequest({w,h,frames:n,title:(m.track||m.title||f.name.replace(/\.[^.]+$/,''))},f,data,audioSession);let r=await boundedExportRequest(s=>api(request.path,request.body,s),600000,'Не получено подтверждение запуска экспорта. Повторите попытку после освобождения предыдущего задания.');job=r.id;if(abortExport){await requestExportCancel();throw Error('Экспорт отменён');}const signal=exportAbortController.signal,frameSignal=createExportSignal(data,signal,p.scene),exportId=job,videos=sceneVideoSources(p,im,w<h);
await streamExportFrames(n,async index=>{const t=index/60;await seekExportVideos(videos,t,signal);const values=await frameSignal(t);if(signal.aborted)throw Error('Экспорт отменён');render(cx,p,m,(p.scene==='club'||p.scene==='halo')?{...values,duration:Number($('seek').max)}:values,t,w,h,im);return blobFrame(can,signal);},(start,batch)=>boundedExportRequest(s=>api(url('/api/export/frames',{id:exportId,start,count:batch.length}),new Blob(batch,{type:'application/octet-stream'}),s),420000,'Не получено подтверждение записи кадров. Экспорт остановлен.',signal),()=>abortExport,written=>{progress(written/n);status(`Экспорт: ${Math.floor(written/n*100)}% · ${playbackClock(written/60)} / ${playbackClock(n/60)} · ${w}×${h}, 60 FPS`);},signal);if(abortExport)throw Error('Экспорт отменён');status('Завершение MP4…');let res=await boundedExportRequest(s=>api(url('/api/export/finish',{id:exportId}),new Blob(),s),2400000,'Не получено подтверждение сохранения MP4. Проверьте папку готовых видео.',signal);job=null;status('Видео сохранено: '+res.file);progress(1);}catch(e){exportAbortController?.abort();let cancelled=false;if(job)cancelled=await requestExportCancel();job=null;status(abortExport?(cancelled?'Экспорт отменён':'Отмена не подтверждена: '+e.message+'. Проверьте папку готовых видео.'):e.message,!abortExport||!cancelled);progress(null)}finally{exportAbortController?.abort();exportAbortController=null;cancelRequest=null;if(can){can.width=1;can.height=1;}exporting=false;$('cancel').disabled=false;frameTime=-1;updateControls();draw(true)}};
window.addEventListener('pagehide',e=>{if(!e.persisted&&job)fetch(url('/api/export/cancel',{id:job}),{method:'POST',headers:{'X-MVS-Token':info.token},keepalive:true}).catch(()=>{});if(!e.persisted&&candidateSession)fetch(url('/api/audio/release',{id:candidateSession}),{method:'POST',headers:{'X-MVS-Token':info.token},keepalive:true}).catch(()=>{});if(!e.persisted&&audioSession)fetch(url('/api/audio/release',{id:audioSession}),{method:'POST',headers:{'X-MVS-Token':info.token},keepalive:true}).catch(()=>{});if(!e.persisted&&playbackSession)fetch(url('/api/playback/release',{id:playbackSession}),{method:'POST',headers:{'X-MVS-Token':info.token},keepalive:true}).catch(()=>{})});
window.addEventListener('beforeunload',e=>{if(exporting){e.preventDefault();e.returnValue='';}});
document.fonts?.addEventListener('loadingdone',()=>{invalidateTextMetrics();catalogFontVersion++;if(!exporting)buildCatalog();frameTime=-1;draw(true)});
(async()=>{try{info=await api('/api/info');
 // Preload the bundled multilingual scene-07 font before the catalog renders.
 try{await document.fonts.load('400 32px "Bad Script"','Artist ӘҒҚҢӨҰҮҺІ Русский');invalidateTextMetrics();}catch{}
 restoreOutputSettings(info.outputSettings);showOutputFolder(info.output);updateControls();resize();const scanned=await scan();loop();if(scanned&&(!selected||readyAssets))status(info.ffmpeg?'Выберите визуализацию и добавьте музыку.':'Предпросмотр доступен. Экспорт недоступен: '+(info.ffmpegError||'установите FFmpeg рядом с программой.'));setInterval(()=>scan(),3500);setInterval(()=>{if(exporting&&job)api(url('/api/export/touch',{id:job}),new Blob()).catch(()=>{});if(candidateSession)api(url('/api/audio/touch',{id:candidateSession}),new Blob()).catch(()=>{});if(audioSession)api(url('/api/audio/touch',{id:audioSession}),new Blob()).catch(()=>{});if(playbackSession)api(url('/api/playback/touch',{id:playbackSession}),new Blob()).catch(()=>{})},60000)}catch(e){status(e.message,true)}})();
