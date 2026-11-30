import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const src=fs.readFileSync(new URL('../web/audio-worker.js',import.meta.url),'utf8');
function analyse(samples,rate=24000){let result;const self={postMessage(v){if(v.error)throw Error(v.error);if(v.done)result=v;}};vm.runInNewContext(src,{self,Math,Float32Array,Float64Array,Array,Number});self.onmessage({data:{samples,rate,duration:samples.length/rate}});return result;}
const sr=24000,seconds=5,samples=new Float32Array(sr*seconds);
for(let i=0;i<samples.length;i++){const t=i/sr,u=(t-.5)% .5;samples[i]=.08*Math.sin(t*2*Math.PI*440)+(t>=.5&&u<.075?.8*Math.sin(2*Math.PI*70*u)*Math.exp(-u*27):0);}
const r=analyse(samples),peaks=[];for(let i=0;i<r.n;i++)if(r.frames[i*r.stride+70]===1)peaks.push(i/60);
for(let i=1;i<=9;i++)assert(peaks.some(t=>Math.abs(t-i*.5)<=.05),`Missed accent ${i}`);
assert(peaks.length<=10,`Extra accents: ${peaks}`);
const steady=analyse(Float32Array.from({length:sr*3},(_,i)=>.3*Math.sin(i/sr*2*Math.PI*440)));let falsePeaks=0;for(let i=30;i<steady.n;i++)if(steady.frames[i*steady.stride+70]===1)falsePeaks++;assert.equal(falsePeaks,0);
const silence=analyse(new Float32Array(sr));assert(silence.frames.every(x=>x===0));
console.log('9/9 bass accents within 50 ms; steady tone: no false peaks; silence: zero');

const doubled=Float32Array.from({length:samples.length*2},(_,i)=>samples[Math.floor(i/2)]);
const resampled=analyse(doubled,48000);assert.deepEqual(resampled.frames,r.frames);assert.deepEqual(resampled.wave,r.wave);
console.log('24 kHz direct path matches 48 kHz downsampling');
