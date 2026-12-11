import assert from 'node:assert/strict';
import {renderAudio,renderColor,modes} from './reference-raster.mjs';
const w=96,h=64,spectrum=Array.from({length:64},(_,i)=>(i+1)/64),left=Array.from({length:512},(_,i)=>.5+.5*Math.sin(i*.13)),right=Array.from({length:512},(_,i)=>.5+.5*Math.cos(i*.21));
let count=0;const ok=(v,m)=>{assert(v,m);count++};
const input={spectrum,left,right,history:[spectrum,spectrum],age:.12,strength:1,seed:7,time:1};
for(const group of ['F01','F02','F03','F04'])for(const mode of modes[group]){
 const a=renderAudio(group,mode,w,h,input),b=renderAudio(group,mode,w,h,input);ok(a.length===w*h*4,mode);ok(a.some((v,i)=>i%4===3&&v>0),mode);ok(a.every((v,i)=>v===b[i]),mode);ok(a!==b,mode);
}
for(const mode of modes.F01)ok(!renderAudio('F01',mode,w,h,{spectrum:Array(64).fill(0)}).some(Boolean),'silent '+mode);
for(const mode of ['ring','outline','particles'])ok(!renderAudio('F03',mode,w,h,{strength:0}).some(Boolean),'silent '+mode);
const rgba=Uint8ClampedArray.from({length:w*h*4},(_,i)=>i%4===3?(i%253):i%4===0?210:i%4===1?80:25),previous=new Uint8ClampedArray(rgba.length).fill(90),mask=Float64Array.from({length:w*h},(_,i)=>i%2);
for(const mode of modes.F30){const a=renderColor(mode,w,h,rgba,{previous,mask,time:1}),b=renderColor(mode,w,h,rgba,{previous,mask,time:1});ok(a!==rgba,mode);ok(a.every((v,i)=>v===b[i]),mode);ok(a.every((v,i)=>i%4!==3||v===rgba[i]),mode);ok(a.some((v,i)=>i%4!==3&&v!==rgba[i]),mode);}
const hero=renderColor('hero',w,h,rgba,{mask});for(let i=0;i<w*h;i++){const k=i*4;if(mask[i])ok(hero[k]===rgba[k]&&hero[k+1]===rgba[k+1]&&hero[k+2]===rgba[k+2],'hero retained');else ok(hero[k]===hero[k+1]&&hero[k+1]===hero[k+2],'background grayscale');}
const selective=renderColor('selective',w,h,rgba,{mask});ok(selective.every((v,i)=>v===hero[i]),'binary mask');
for(const [mode,opts] of [['hero',{}],['selective',{}],['colorTrail',{}]]){let rejected=false;try{renderColor(mode,w,h,rgba,opts)}catch{rejected=true}ok(rejected,'required input');}
console.log('Reference raster: '+count+' assertions PASS');
