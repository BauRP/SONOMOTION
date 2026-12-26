import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {render,emptySignal,APPEARANCE,violetTreeCaptionBoxes} from '../web/engine.js';
import {captureFrame,readRaster} from './raster_snapshot.mjs';
const {Canvas,loadImage}=createRequire(import.meta.url)('skia-canvas');
const assets=['violet-tree-art.webp','violet-tree-roots.webp','violet-tree-core.webp','violet-tree-arms.webp','violet-tree-water.webp','violet-tree-leaves.png'];
const images=Object.fromEntries(await Promise.all(assets.map(async name=>[name,await loadImage(fileURLToPath(new URL('../web/'+name,import.meta.url)))])));
for(const [w,h] of [[640,360],[360,640],[480,480],[480,600]]){
 const c=new Canvas(w,h),g=c.getContext('2d'),p={scene:'violetTree'},s=emptySignal(),t=.8;
 const shot=m=>{render(g,p,m,s,t,w,h,images);return captureFrame(g);};
 const base=shot({}),empty=shot({artist:'',track:''});
 assert(base.equals(empty),'Blank optional captions must not change the art');
 const top=readRaster(g,0,0,w,Math.floor(h*.86)).data.slice();
 const a=shot({artist:'Әнші / Исполнитель / Artist'}),b=shot({track:'Әуен / Песня / Track'}),both=shot({artist:'Әнші / Artist',track:'Песня / Track'});
 assert(!base.equals(a)&&!base.equals(b)&&!a.equals(b)&&!both.equals(a)&&!both.equals(b),'Each optional caption must be visible');
 assert.deepEqual(readRaster(g,0,0,w,Math.floor(h*.86)).data,top,'Text must stay below the tree');
 assert(base.equals(shot({artist:'Hide',track:'Hide me',[APPEARANCE]:{text:{artist:{opacity:0},track:{opacity:0}}}})),'Standard opacity controls must affect the captions');
 const boxes=violetTreeCaptionBoxes(w,h,true);assert(boxes.artist.y+boxes.artist.h/2<boxes.track.y-boxes.track.h/2&&boxes.track.y+boxes.track.h/2<h);
 console.log('Violet tree '+w+'x'+h+': real fields, blank default, bounded placement and opacity PASS');
}
// Exercise the shipped tree in silence and with one band at a time.
// Equal timestamps must not depend on the caller's playback cadence.
for(const [w,h] of [[640,360],[360,640],[480,480],[480,600]]){
 const g=new Canvas(w,h).getContext('2d');
 function shot(time,bin,media=images,preview=false){
  const sig={...emptySignal(),bands:new Float32Array(64)};
  if(bin!=null)sig.bands[bin]=1;
  render(g,{scene:'violetTree'},{},sig,time,w,h,media,{preview});
  return captureFrame(g);
 }
 const idle=shot(.8);
 assert(!idle.equals(shot(1.6)),'No idle movement');
 for(const bin of [5,30,61]){
  const active=shot(24/30,bin);
  assert(!idle.equals(active),'Missing isolated frequency '+bin);
  assert(active.equals(shot(48/60,bin,images,true)),'Preview mismatch');
 }
 for(const part of ['core','arms']){
  const copy={...images};delete copy['violet-tree-'+part+'.webp'];
  assert(!idle.equals(shot(.8,null,copy)),'Missing '+part);
 }
 assert(idle.equals(shot(.8)),'Changed after seek');
 console.log('Neural tree '+w+'x'+h+' isolated bands, silent motion, layers, seek PASS');
}
