import assert from 'node:assert/strict';
import {renderAudio,renderColor,modes as audioModes} from './reference-raster.mjs';
import {renderNature,modes as natureModes} from './nature-raster.mjs';
let checks=0;const ok=(v,m)=>{assert(v,m);checks++},eq=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]),visible=a=>a.some((v,i)=>i%4===3&&v>0),clean=a=>a.every((v,i)=>i%4===3||a[i-i%4+3]>0||v===0);
const reject=fn=>{try{fn();return false}catch{return true}};
const groups={};
for(const [w,h] of [[79,45],[45,79],[63,63],[56,70]]){
 const n=w*h,mask=Float32Array.from({length:n},(_,i)=>(i%w)/(w-1)),zero=new Float32Array(n),one=zero.map(()=>1),emitter=t=>[.5+.25*Math.sin(t*2),.5+.25*Math.cos(t*2)];
 const spectrum=Float32Array.from({length:64},(_,i)=>.2+.8*(i%7)/6),pcm=Float32Array.from({length:128},(_,i)=>Math.sin(i*.29)),right=pcm.map((_,i)=>Math.cos(i*.37)),fft=Float32Array.from({length:512},(_,i)=>i===2||i===50||i===150?1:.1),silent=fft.map(()=>0);
 const rgba=Uint8ClampedArray.from({length:n*4},(_,i)=>i%4===3?(i%251):[210,70,35][i%4]),previous=rgba.map((v,i)=>i%4===3?v:255-v),before=rgba.slice(),prevBefore=previous.slice(),maskBefore=mask.slice();
 for(const [group,modes] of Object.entries(audioModes))for(const mode of modes){
  const options={spectrum,left:group==='F04'?fft:pcm,right:group==='F04'?silent:right,history:[pcm,pcm],age:.15,strength:.9,seed:13,time:1.1,mask,previous};
  const render=opts=>group==='F30'?renderColor(mode,w,h,rgba,opts):renderAudio(group,mode,w,h,opts);
  const a=render(options);render({...options,age:.6,time:2.5,seed:19});const b=render(options);
  ok(a instanceof Uint8ClampedArray&&a.length===n*4,group+mode+' shape');ok(a!==b&&eq(a,b),group+mode+' seek');ok(visible(a),group+mode+' visible');
  if(group!=='F30')ok(clean(a),group+mode+' clear pixels');else ok(a.every((v,i)=>i%4!==3||v===rgba[i]),mode+' alpha');
  if(group==='F01')ok(!visible(render({spectrum:spectrum.map(()=>0)})),mode+' silence');
  if(group==='F03'&&['ring','outline','particles'].includes(mode))ok(!visible(render({...options,strength:0})),mode+' zero hit');
  if(group==='F04'&&mode==='stereo'){const left=render(options),r=render({...options,left:silent,right:fft});ok(!eq(left,r),'independent stereo');ok(!visible(render({...options,left:silent,right:silent})),'stereo silence');}
  if(group==='F30'&&['hero','selective'].includes(mode)){ok(eq(render({...options,mask:one}),rgba),'full mask');const grey=render({...options,mask:zero});ok(grey.every((v,i)=>i%4===3||v===grey[i-i%4]),'zero mask');}
  if(group==='F30'&&mode==='colorTrail')ok(!eq(a,render({...options,previous:rgba})),'previous matters');
  groups[group]=(groups[group]||0)+1;
 }
 ok(eq(rgba,before)&&eq(previous,prevBefore)&&eq(mask,maskBefore),'color input unchanged');
 for(const [group,modes] of Object.entries(natureModes))for(const mode of modes){
  const input={time:1.15,seed:7,mask,depth:1.5,emitter},render=opts=>renderNature(group,mode,w,h,opts);
  const a=render(input);render({...input,time:2.9,seed:8});const b=render(input);
  ok(a instanceof Uint8ClampedArray&&a.length===n*4,group+mode+' shape');ok(a!==b&&eq(a,b),group+mode+' seek');ok(visible(a)&&clean(a),group+mode+' alpha');
  const single=renderNature(group,mode,1,1,{...input,mask:new Float32Array([.5])});ok(single.length===4&&clean(single),'single pixel '+mode);
  ok(reject(()=>render({...input,mask:new Float32Array(n+1)})),'wrong mask '+mode);
  if(group==='F33')ok(!eq(a,render({...input,emitter:t=>[.23+.05*Math.cos(t),.22+.05*Math.sin(t)]})),mode+' trajectory');
  groups[group]=(groups[group]||0)+1;
 }
 ok(eq(mask,maskBefore),'nature mask unchanged');
}
for(const [group,ms] of Object.entries({...audioModes,...natureModes}))ok(groups[group]===ms.length*4,group+' full mode matrix');
for(const size of [[0,20],[20,0],[1.5,2],[-1,3],[2048,2048]]){ok(reject(()=>renderAudio('F01','bars',...size)),'audio invalid size');ok(reject(()=>renderNature('F07','candle',...size)),'nature invalid size');}
console.log('Full reference kit acceptance: '+checks+' assertions PASS');
