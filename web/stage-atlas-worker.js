import {stageAtlasWorkerFrame,darkWatersWorkerTexture,darkWatersFogWorkerTexture,moonlitWaterWorkerPixels,stormHazeWorkerPixels} from './engine.js';
// Each request transfers a single immutable atlas bitmap. No audio or DOM.
self.onmessage=event=>{
 const {variant,phase,kind,layer}=event.data||{};
 if(kind==='storm-cloud'){
  try{const pixels=stormHazeWorkerPixels(layer);self.postMessage({kind,layer,width:256,height:256,pixels},[pixels.buffer]);}catch(error){self.postMessage({kind,layer,error:String(error?.message||error)});}return;
 }
 if(kind==='moon-water'){
  try{const pixels=moonlitWaterWorkerPixels();self.postMessage({kind,width:1024,height:512,pixels},[pixels.buffer]);}catch(error){self.postMessage({kind,error:String(error?.message||error)});}return;
 }
 if(kind==='dark-fog'){
  let bitmap;try{bitmap=darkWatersFogWorkerTexture(layer);self.postMessage({kind,layer,bitmap},[bitmap]);}catch(error){bitmap?.close?.();self.postMessage({kind,layer,error:String(error?.message||error)});}return;
 }
 if(kind==='dark-water'){
  let bitmap;try{bitmap=darkWatersWorkerTexture();self.postMessage({kind,bitmap},[bitmap]);}catch(error){bitmap?.close?.();self.postMessage({kind,error:String(error?.message||error)});}return;
 }
 let bitmap;
 try{
  bitmap=stageAtlasWorkerFrame(variant,phase);
  self.postMessage({variant,phase,bitmap},[bitmap]);
 }catch(error){
  bitmap?.close?.();
  self.postMessage({variant,phase,error:String(error?.message||error)});
 }
};
