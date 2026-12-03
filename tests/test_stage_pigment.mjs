import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {stageEventsAt,stagePigmentPose,signalAt,render,emptySignal} from '../web/engine.js';
const {Canvas}=createRequire(import.meta.url)('skia-canvas');
const n=760,frames=new Float32Array(n*71),wave=new Float32Array(n*64);
const full={n,stride:71,frames,wave};
function cue(at){
 frames[at*71+65]=.93;frames[at*71+67]=.85;frames[at*71+68]=.86;frames[at*71+69]=.95;frames[at*71+70]=1;
}
cue(70);cue(595);cue(685);
const before=stageEventsAt(full,69/60),born=stageEventsAt(full,70/60),peak=stageEventsAt(full,76/60),dark=stageEventsAt(full,155/60);
assert.equal(before.length,0);assert(born.length>=2);assert(peak.length>=2);assert.equal(dark.length,0);
assert(peak.every(x=>stagePigmentPose(x,1280,720).fade>0));
const block=(start,count)=>({n:count,stride:71,frameOffset:start,frames:frames.subarray(start*71,(start+count)*71),wave:wave.subarray(start*64,(start+count)*64)});
for(let frame=600;frame<710;frame++){
 assert.deepEqual(stageEventsAt(full,frame/60),stageEventsAt(block(600,160),(frame-600)/60,block(0,600)));
}
const continuous={n:180,stride:71,frames:new Float32Array(180*71),wave:new Float32Array(180*64)};
for(let i=0;i<180;i++){continuous.frames[i*71+68]=.8;continuous.frames[i*71+65]=.7;continuous.frames[i*71+69]=.7;}
assert.equal(stageEventsAt(continuous,2).length,0,'Sustained sound must not leave permanent blobs');
const p={scene:'stage'},model={title:'Ән / Song',subtitle:'Музыкальная визуализация'};
for(const [w,h] of [[640,360],[360,640]]){
 const canvas=new Canvas(w,h),c=canvas.getContext('2d');
 function draw(at){const s=signalAt(full,at/60);s.stageEvents=stageEventsAt(full,at/60);render(c,p,model,s,at/60,w,h);return canvas.toBufferSync('png');}
 const a=draw(76),b=draw(155);assert(!a.equals(b));draw(604);assert(a.equals(draw(76)),'Seeking must reproduce the exact same pigment frame');
 function saturated(){const a=c.getImageData(0,0,w,h).data;let count=0;for(let i=0;i<a.length;i+=4){const hi=Math.max(a[i],a[i+1],a[i+2]),lo=Math.min(a[i],a[i+1],a[i+2]);if(hi>75&&hi-lo>45)count++;}return count;}
 draw(76);const lit=saturated();draw(155);assert(lit>100,'Visible coloured pigment required');assert.equal(saturated(),0,'No coloured remnants after lifetime');
}
console.log('Stage pigment: real cue births, finite decay, no persistent colour, block boundary and deterministic seek PASS');
