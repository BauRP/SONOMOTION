// Exercise the actual CPU rasterizer with the supplied textures. Include
// mirrored passes, source replacement, nonsequential seeks and GL failure.
import assert from 'node:assert/strict';
import {Canvas,Image,loadImage} from 'skia-canvas';
import {fileURLToPath} from 'node:url';
import {configureMeshGPU,danceActor,coatActor,podActor} from '../web/expansion_scenes.js';
import {installBitmapCanvasSources} from './review_bitmap.mjs';
installBitmapCanvasSources(Canvas,Image);
const names=['dance-star','dance-arm','dance-leg','santa-dance','santa-sleeve','live-arm','live-dj',
 ...['hair','face','arm','wrist','hand','shin','body','thigh'].map(n=>'pod-'+n),
 ...['63-neon-wanderer','69-pigment-tide'].flatMap(id=>[id+'-figure',id+'-sleeve'])];
const images={};
for(const n of names)images[n+'.webp']=await loadImage(fileURLToPath(new URL('../web/'+n+'.webp',import.meta.url)));
const canvas=new Canvas(380,360),ctx=canvas.getContext('2d');
function frame(actor,t,media=images,mirror=false){
 ctx.reset();ctx.save();
 if(mirror){ctx.translate(380,0);ctx.scale(-1,1);}
 if(actor==='pod')podActor(ctx,media,{x:90,y:10,w:200,h:340},t);
 else if(actor.includes('-'))coatActor(ctx,n=>media[actor+'-'+n+'.webp'],190,260,205,t,actor.startsWith('69'));
 else danceActor(ctx,media,t,190,actor==='dance'?314:272,actor==='dance'?126:156,actor);
 ctx.restore();
 return Buffer.from(ctx.getImageData(0,0,380,360).data);
}
for(const actor of ['dance','santa','live','pod','63-neon-wanderer','69-pigment-tide']){
 const a=frame(actor,2.54);
 let area=0;
 for(let i=3;i<a.length;i+=4)if(a[i]>128)area++;
 assert(area>5500,actor+' missing geometry');
 assert(!a.equals(frame(actor,2.54,images,true)),actor+' mirrored pass');
 assert(!a.equals(frame(actor,.13)),actor+' frozen');
 assert(a.equals(frame(actor,2.54)),actor+' seek mismatch');
 console.log(actor,'visible, mirrored, animated, seek PASS');
}
const before=frame('dance',1.07);
const replacement={...images,'dance-leg.webp':new Canvas(24,128)};
assert(!before.equals(frame('dance',1.07,replacement)),'cached old artwork');
assert(before.equals(frame('dance',1.07)),'restoring texture changed pose');
const original=Canvas.prototype.getContext;
let requests=0;
try{
 Canvas.prototype.getContext=function(kind,...args){
  if(kind==='webgl2'){requests++;return null;}
  return original.call(this,kind,...args);
 };
 configureMeshGPU(true);
 assert(before.equals(frame('dance',1.07)),'missing GPU changed pixels');
 frame('dance',1.11);
 assert.equal(requests,1,'retrying a failed context per frame');
}finally{configureMeshGPU(false);Canvas.prototype.getContext=original;}
console.log('Texture replacement and unavailable WebGL fallback PASS');
// Freeze crowd placement and verify the raised arms themselves. The
// previous whole-person sway could pass an overall frame-difference test.
{
 const {gestureFan,audienceGesture}=await import('../web/expansion_scenes.js');
 const art=await loadImage(fileURLToPath(new URL('../web/live-gestures.webp',import.meta.url)));
 const image=(i,t)=>{
  ctx.reset();ctx.save();ctx.translate(190,258);ctx.scale(180,180);
  gestureFan(ctx,art,i,t,0);ctx.restore();
  return Buffer.from(ctx.getImageData(0,0,380,360).data);
 };
 let actors=0,limbs=0;
 for(let i=0;i<20;i++){
  if(!audienceGesture(i,1,0))continue;
  actors++;
  const a=image(i,.12),b=image(i,1.37),row=380*4;
  assert(a.equals(image(i,.12)),'seek changed the gesture');
  assert(a.subarray(row*173).equals(b.subarray(row*173)),'motion leaked into shirt');
  assert(!a.subarray(0,row*128).equals(b.subarray(0,row*128)),'static hands '+i);
  for(const side of [-1,1]){
   if(!audienceGesture(i,side,0))continue;
   limbs++;
   for(let j=0;j<480;j++){
    const {root,elbow,wrist,hinge,cuff}=audienceGesture(i,side,j/60);
    assert(Math.abs(root.distanceTo(elbow)-root.distanceTo(hinge))<1e-6);
    assert(Math.abs(elbow.distanceTo(wrist)-hinge.distanceTo(cuff))<1e-6);
   }
  }
 }
 // When the fist sweeps wide, no knuckle should stay baked into
 // the background. The entire top band must travel with the wrist.
 const fist=Array.from({length:32},(_,k)=>image(7,k*.31).subarray(0,380*39*4));
 for(let k=3;k<fist[0].length;k+=4)
  assert(fist.some(frame=>frame[k]<48),'stationary fist fragment '+k);
 assert.equal(actors,9);assert.equal(limbs,11);
 console.log('Nine audience gestures, eleven bound arms, stable shirts and seeking PASS');
}
