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

assert(r.tempo&&Math.abs(r.tempo.bpm-120)<8,'Expected approximate 120 BPM');
assert.equal(silence.tempo,null);
assert.equal(steady.tempo,null);
assert.deepEqual(JSON.parse(JSON.stringify(resampled.tempo)),JSON.parse(JSON.stringify(r.tempo)));
function track(gaps){const context={self:{},Math,Float32Array,Float64Array,Uint16Array,Array,Number};vm.createContext(context);vm.runInContext(src,context);const tracker=vm.runInContext('tempoTracker()',context);let f=0;tracker.push(f);for(const gap of gaps){f+=gap;tracker.push(f)}return tracker.result();}
for(const p of [20,24,30,40,48,60,90])assert(Math.abs(track(Array(14).fill(p)).bpm-3600/p)<.06);
assert.equal(track([30,30]),null);
assert.equal(track([20,30,50,22,45,70,21,60,35,28,80,41,52,65]),null);
console.log('Approximate tempo: regular cadences, uncertain intervals and silence');

const recovered=track([30,30,60,30,60,30,60,30,60,30]);
assert(recovered&&Math.abs(recovered.bpm-120)<.1&&recovered.confidence>=.75);
assert.equal(track([30,60,45,60,70,30,90,25,30,60,41,55]),null);
assert.equal(track([120,120,120,120,120,120,120]),null);
console.log('Tempo recovery with missed accents and rejection of ambiguous cadences');
