import {stageAtlasWorkerFrame} from './engine.js';
// Each request transfers a single immutable atlas bitmap. No audio or DOM.
self.onmessage=event=>{
 const {variant,phase}=event.data||{};
 let bitmap;
 try{
  bitmap=stageAtlasWorkerFrame(variant,phase);
  self.postMessage({variant,phase,bitmap},[bitmap]);
 }catch(error){
  bitmap?.close?.();
  self.postMessage({variant,phase,error:String(error?.message||error)});
 }
};
