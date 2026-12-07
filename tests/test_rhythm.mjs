import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {mixAnalysisChannels} from '../web/audio-mix.js';
import {sunsetPulseAt} from '../web/engine.js';
const src=fs.readFileSync(new URL('../web/audio-worker.js',import.meta.url),'utf8');
function analyse(samples,rate=24000){let result;const self={postMessage(v){if(v.error)throw Error(v.error);if(v.done)result=v;}};vm.runInNewContext(src,{self,Math,Float32Array,Float64Array,Array,Number});self.onmessage({data:{samples,rate,duration:samples.length/rate}});return result;}
// Original FFT butterfly arithmetic is retained exactly.
{
 const context={self:{},Math,Float32Array,Float64Array,Uint16Array,Array,Number};vm.createContext(context);vm.runInContext(src,context);
 const fft=vm.runInContext('fft',context),reference=vm.runInContext('('+"function fft(re,im){for(let k=0;k<fftSwaps.length;k+=2){const i=fftSwaps[k],j=fftSwaps[k+1];let r=re[i],v=im[i];re[i]=re[j];im[i]=im[j];re[j]=r;im[j]=v;}for(let [len,rs,is] of twiddles){for(let i=0;i<N;i+=len){for(let j=0;j<len/2;j++){let p=i+j,q=p+len/2,ur=re[p],ui=im[p],wr=rs[j],wi=is[j],vr=re[q]*wr-im[q]*wi,vi=re[q]*wi+im[q]*wr;re[p]=ur+vr;im[p]=ui+vi;re[q]=ur-vr;im[q]=ui-vi;}}}}"+')',context);
 for(let mode=0;mode<4;mode++){
  const re=Float64Array.from({length:2048},(_,i)=>mode===0?0:Math.sin(i*.17)*mode),im=Float64Array.from({length:2048},(_,i)=>mode===3?Math.cos(i*.23):0),rr=re.slice(),ii=im.slice();
  fft(re,im);reference(rr,ii);assert.deepEqual(re,rr);assert.deepEqual(im,ii);
 }
}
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
const pauseContext={self:{},Math,Float32Array,Float64Array,Uint16Array,Array,Number};vm.createContext(pauseContext);vm.runInContext(src,pauseContext);
const paused=vm.runInContext('tempoTracker()',pauseContext);for(let j=0;j<4;j++){for(let i=0;i<3;i++)paused.push(j*200+i*30);paused.pause();}
assert.equal(paused.result().bpm,120);
for(const [hz,period] of [[180,.4],[1600,.6],[5000,.75]]){
 const input=Float32Array.from({length:sr*7},(_,i)=>{const t=i/sr,u=(t-.5)%period;return .04*Math.sin(2*Math.PI*330*t)+(t>=.5&&u<.065?.65*Math.sin(2*Math.PI*hz*u)*Math.exp(-u*50):0)});
 const out=analyse(input),hits=[];for(let i=0;i<out.n;i++)if(out.frames[i*71+70]===1)hits.push(i/60);
 assert(out.tempo&&Math.abs(out.tempo.bpm-60/period)<3);
 for(let t=.5;t<6.95;t+=period)assert(hits.some(v=>Math.abs(v-t)<.06),'Missed transient '+hz+' Hz at '+t);
}
console.log('Tempo across silent breaks and synthetic mid/high transients: PASS');

const resamplerContext={self:{},Math,Float32Array,Float64Array,Uint16Array,Array,Number};vm.createContext(resamplerContext);vm.runInContext(src,resamplerContext);
const resample=vm.runInContext('resampleMono',resamplerContext);
const constant=new Float32Array(44100).fill(.25);assert(resample(constant,44100,24000).every(x=>x===.25));
const input=Float32Array.from([0,1,0,1,0,1,0]);const mixed=resample(input,36000,4);assert(Math.abs(mixed[0]-1/3)<1e-6&&Math.abs(mixed[1]-1/3)<1e-6&&Math.abs(mixed[2]-2/3)<1e-6);
const up=resample(Float32Array.from([0,1,0]),12000,6);assert.deepEqual(Array.from(up),[0,.5,1,.5,0,0]);
for(const rate of [44100,32000,16000]){const pcm=Float32Array.from({length:rate*5},(_,i)=>{const t=i/rate,u=(t-.5)%.5;return .08*Math.sin(t*2*Math.PI*440)+(t>=.5&&u<.075?.8*Math.sin(2*Math.PI*70*u)*Math.exp(-u*27):0)});const out=analyse(pcm,rate);assert.equal(out.n,300);assert(out.tempo&&Math.abs(out.tempo.bpm-120)<8);assert(out.frames.every(Number.isFinite));}
console.log('Fractional and low-rate resampling: constant, interpolation and musical cadence PASS');

const swing=track(Array.from({length:18},(_,i)=>i%2?18:12));
assert(swing&&Math.abs(swing.bpm-120)<.1&&swing.confidence>=.8);
assert.equal(track(Array(20).fill(15)),null);
assert.equal(track([9,20,11,41,16,25,10,19,15,42,9,35]),null);
console.log('Unequal rhythmic subdivisions: stable alternating pattern and ambiguous rejection PASS');

const silentBreak=Float32Array.from({length:sr*8},(_,i)=>{const t=i/sr;return t>=3&&t<5?0:.22*Math.sin(t*2*Math.PI*440);});
const silentBreakResult=analyse(silentBreak);
for(let i=200;i<290;i++){assert(silentBreakResult.frames.subarray(i*71,(i+1)*71).every(v=>v===0));assert(silentBreakResult.wave.subarray(i*64,(i+1)*64).every(v=>v===0));}
assert(silentBreakResult.frames.every(Number.isFinite));
console.log('Silent windows: zero spectrum/wave and finite analysis after sound returns');

const sparse=track([30,30,90,30,90,30,90,30,30,90]);assert(sparse&&sparse.bpm===120&&sparse.confidence>=.65);
assert.equal(track([30,90,42,60,75,90,31,30,25,90,64,30]),null);
console.log('Sparse accents: stable triple-period recovery and ambiguous rejection PASS');

const segmentContext={self:{},Math,Float32Array,Float64Array,Uint16Array,Array,Number};vm.createContext(segmentContext);vm.runInContext(src,segmentContext);
const segment=vm.runInContext('sectionTempoTracker(3600)',segmentContext);
for(let i=30;i<1200;i+=30)segment.push(i);
for(let i=1230;i<2400;i+=45)segment.push(i);
const segments=segment.result();
assert.equal(segments.sectionFrames,1200);assert.equal(segments.sections.length,3);
assert.equal(segments.sections[0].bpm,120);assert.equal(segments.sections[1].bpm,80);assert.equal(segments.sections[2],null);
assert.equal(vm.runInContext('sectionTempoTracker(1200).result()',segmentContext),null);
const changing=Float32Array.from({length:sr*40},(_,i)=>{const t=i/sr,period=t<20?.5:.75,local=t<20?t:t-20,u=(local-.5)%period;return .04*Math.sin(2*Math.PI*330*t)+(local>=.5&&u<.065?.65*Math.sin(2*Math.PI*70*u)*Math.exp(-u*50):0)});
const variable=analyse(changing);
assert(variable.tempoSections.sections.every(x=>x&&x.confidence>=.65));
assert(Math.abs(variable.tempoSections.sections[0].bpm-120)<3);
assert(Math.abs(variable.tempoSections.sections[1].bpm-80)<3);
console.log('Local rhythm: variable tempo, uncertain section and unchanged short-song path PASS');

for(const hz of [70,5000]){
 const input=Float32Array.from({length:sr*12},(_,i)=>{let t=i/sr,k=Math.floor((t-.5)/.5),u=(t-.5)-k*.5;return .01*Math.sin(t*2*Math.PI*330)+(t>=.5&&u<.065?(k<12?.8:.015)*Math.sin(2*Math.PI*hz*u)*Math.exp(-u*45):0)});
 const out=analyse(input),hits=[];for(let i=0;i<out.n;i++)if(out.frames[i*71+70]===1)hits.push(i/60);
 const quiet=Array.from({length:11},(_,i)=>6.5+i*.5);
 assert(quiet.filter(t=>hits.some(v=>Math.abs(v-t)<.065)).length>=10,'Quiet accents lost at '+hz+' Hz');
 assert(out.tempo&&Math.abs(out.tempo.bpm-120)<3);
 assert(hits.filter(h=>h>.1&&h<11.95&&!Array.from({length:23},(_,i)=>.5+i*.5).some(t=>Math.abs(h-t)<.065)).length===0);
}
for(const amp of [.015,.3]){
 const out=analyse(Float32Array.from({length:sr*3},(_,i)=>amp*Math.sin(2*Math.PI*440*i/sr)));
 for(let i=30;i<out.n;i++)assert(out.frames[i*71+70]!==1,'False accent in steady tone');
}
console.log('Quiet rhythmic accents after loud sections and steady-tone guard: PASS');

for(const invalid of [NaN,Infinity,-Infinity]){
 assert.throws(()=>analyse(Float32Array.from([0,invalid,0])),/Повреждённые отсчёты/);
}
console.log('Invalid non-finite PCM rejected before FFT: PASS');

for(const period of [20,24,30,45,60,90]){
 const gaps=[period,period,4*period,period,4*period,period,period,4*period,period,4*period];
 const out=track(gaps);
 assert(out&&Math.abs(out.bpm-3600/period)<.1&&out.confidence>=.65,'Four-period gap '+period);
}
assert.equal(track(Array(12).fill(120)),null);
assert.equal(track([30,120,30,120,30,120,30,120,30,120]),null);
assert.equal(track([30,120,30,120,30,30,30,30,7,8]),null);
console.log('Sparse four-period accent recovery and ambiguous rejection PASS');

const normContext={self:{},Math,Float32Array,Float64Array,Uint16Array,Uint32Array,Int16Array,Array,Number};
vm.createContext(normContext);vm.runInContext(src,normContext);
const levels=vm.runInContext('normalizationLevels',normContext),sampleFrame=vm.runInContext('normalizationSampleFrame',normContext);
for(const [n,stride] of [[1,1],[601,1],[12001,2],[25001,3]]){
 const raw=Float32Array.from({length:n*71},(_,i)=>((i*17)%103)/1000),count=Math.ceil(n/stride);
 const disk=new Float32Array(count*70);
 for(let i=0;i<count;i++){const frame=sampleFrame(n,stride,i);disk.set(raw.subarray(frame*71,frame*71+70),i*70);}
 const a=levels(raw,n,stride,null),b=levels(null,n,stride,disk);
 for(let j=0;j<70;j++){
  const values=Array.from({length:count},(_,i)=>raw[sampleFrame(n,stride,i)*71+j]).sort((x,y)=>x-y);
  const expected=Math.max(j<64?.012:.0002,values[Math.floor(count*.96)]||0);
  assert.equal(a[j],expected);assert.equal(b[j],expected);
 }
}
console.log('Exact sampled normalization, reusable typed buffer and disk/direct equivalence: PASS');

for(const gap of [20,30,45,90]){
 const c={self:{},Math,Float32Array,Float64Array,Uint16Array,Array,Number};vm.createContext(c);vm.runInContext(src,c);
 const make=()=>vm.runInContext('sectionTempoTracker(1800)',c);
 const cross=make(),paused=make();
 const prior=1200-gap;cross.push(prior);paused.push(prior);paused.pause(1199);
 for(let i=0;i<6;i++){cross.push(1200+i*gap);paused.push(1200+i*gap);}
 assert.equal(cross.result().sections[1].bpm,Math.round(36000/gap)/10);
 assert.equal(paused.result().sections[1],null);
}
console.log('Measured boundary intervals retained; no crossing silent breaks: PASS');

for(const p of [40,60,80]){
 const gaps=Array.from({length:2},()=>[-4,-3,-2,0,2,3,4,0].map(x=>p+x)).flat();
 const elastic=track(gaps);assert(elastic&&Math.abs(elastic.bpm-3600/p)<.1&&elastic.confidence>=.85);
}
for(const g of [[36,44,36,44,36,44,36,44,36,44],[36,37,38,39,51,52,53,54,36,37,51,52]])assert.equal(track(g),null);
console.log('Elastic live cadence and ambiguous interval rejection: PASS');

const damagedContext={self:{postMessage(){}},Math,Float32Array,Float64Array,Uint16Array,Array,Number};
vm.createContext(damagedContext);vm.runInContext(src,damagedContext);
const damagedAnalyse=vm.runInContext('analyse',damagedContext);
const generator=damagedAnalyse({remote:{samples:800,disk:true},rate:24000,duration:800/24000});
let step=generator.next();assert.equal(step.value.count,800);
step=generator.next(new Float32Array(800));assert.equal(step.value.phase,'raw');
step=generator.next();assert.equal(step.value.action,'read');
const corrupted=new Float32Array(2*135);corrupted[100]=NaN;
assert.throws(()=>generator.next(corrupted),/Повреждённые отсчёты/);
console.log('Corrupted disk analysis rejected before normalization: PASS');

const fastContext={self:{},Math,Float32Array,Float64Array,Uint16Array,Array,Number};
vm.createContext(fastContext);vm.runInContext(src,fastContext);
const fill=vm.runInContext('fillFFTWindow',fastContext),windowHann=vm.runInContext('hann',fastContext);
const source=Float32Array.from({length:4096},(_,i)=>i%19===0?0:Math.sin(i*.17)*.3);
for(const offset of [0,1,400,1024,2048]){
 const re=new Float64Array(2048),im=new Float64Array(2048).fill(2);let rms=0,sum=0;
 for(let i=0;i<2048;i++)sum+=source[offset+i]||0;
 const mean=sum/2048;
 for(let i=0;i<2048;i++)rms+=((source[offset+i]||0)-mean)**2;
 assert.equal(fill(source,offset,re,im),rms);
 for(let i=0;i<2048;i++)assert.equal(re[i],((source[offset+i]||0)-mean)*windowHann[i]);
 assert(im.every(x=>x===0));
}
console.log('Interior FFT window rejects DC, retains centered RMS and zero imaginary input: PASS');

for(const cycle of [[9,12,15],[11,15,18],[10,13,19]]){
 const gaps=Array.from({length:6},()=>cycle).flat(),result=track(gaps);
 assert(result&&Math.abs(result.bpm-3600/cycle.reduce((a,b)=>a+b,0))<.1&&result.confidence>=.8);
}
assert.equal(track([9,12,15,10,19,11,17,9,13,18,12,16,10,19,12,15]),null);
assert.equal(track(Array(20).fill(12)),null);
console.log('Repeating unequal three-part subdivisions: PASS');

const swapContext={self:{},Math,Float32Array,Float64Array,Uint16Array,Array,Number};
vm.createContext(swapContext);vm.runInContext(src,swapContext);
const swaps=vm.runInContext('fftSwaps',swapContext),reverse=vm.runInContext('reversed',swapContext);
const reference=[];
for(let i=0;i<reverse.length;i++)if(i<reverse[i])reference.push(i,reverse[i]);
assert.deepEqual(Array.from(swaps),reference);
console.log('Precomputed FFT swaps preserve the exact original permutation: PASS');

for(const p of [20,30,45,60,90]){
 const gaps=[p,p,5*p,p,2*p,p,5*p,p,p,3*p],v=track(gaps);
 assert(v&&Math.abs(v.bpm-3600/p)<.1&&v.confidence>=.65);
}
assert.equal(track([30,150,21,150,70,90,24,40,60,51]),null);
console.log('Sparse five-period gaps require strong direct evidence: PASS');

function referenceResample(pcm,ratio,length){
 const expected=new Float32Array(length);
 for(let i=0;i<length;i++){const from=i*ratio,to=Math.min(pcm.length,(i+1)*ratio);if(to<=from)continue;let sum=0;for(let j=Math.floor(from);j<Math.ceil(to);j++){const weight=Math.max(0,Math.min(to,j+1)-Math.max(from,j));if(weight)sum+=(pcm[j]||0)*weight;}expected[i]=sum/(to-from);}
 return expected;
}
for(const ratio of [1,2,3,4,8])for(const size of [1,9,1201]){
 const pcm=Float32Array.from({length:size},(_,i)=>Math.sin(i*.21)*.7),length=Math.ceil(size/ratio)+2;
 assert.deepEqual(resample(pcm,24000*ratio,length),referenceResample(pcm,ratio,length));
}
console.log('Integer sample rate optimization: exact partial windows PASS');

for(const cycle of [[9,12,15,18],[10,13,16,19],[9,13,16,19]]){
 const result=track(Array.from({length:8},()=>cycle).flat());
 assert(result&&Math.abs(result.bpm-3600/cycle.reduce((a,b)=>a+b,0))<.1&&result.confidence>=.8);
}
assert.equal(track(Array(32).fill(12)),null);
assert.equal(track([9,12,15,18,13,19,10,16,9,16,19,12,10,18,13,15,19,10,12,16,9,15,18,13]),null);
console.log('Four-part repeating motif, ambiguous patterns rejected: PASS');

{
 const self={postMessage(){}},make=new Function('self',src+'\nreturn analyse;')(self);
 const samples=600*2*400+1,g=make({remote:{samples,disk:true},rate:24000,duration:samples/24000});
 let step=g.next(),rawBuffer=null,rawCount=0,blocks=new Map();
 while(!step.done){
  const q=step.value;
  if(!q.action){step=g.next(new Float32Array(q.count));continue;}
  if(q.action==='read'){step=g.next(blocks.get(q.start).slice());continue;}
  if(q.phase==='raw'){
   if(rawBuffer===null)rawBuffer=q.body.buffer;else assert.equal(q.body.buffer,rawBuffer);
   assert.equal(q.body.length,q.count*135);blocks.set(q.start,q.body.slice());rawCount++;
  }else assert(q.body.every(x=>x===0));
  step=g.next();
 }
 assert.equal(rawCount,3);
}
console.log('Raw disk upload uses one bounded buffer, including final partial block: PASS');

for(const [full,left,right] of [[26,9,17],[30,12,18],[32,13,19]]){
 const gaps=Array.from({length:8},()=>[full,left,right]).flat(),result=track(gaps);
 assert(result&&Math.abs(result.bpm-3600/full)<.1&&result.confidence>=.85);
}
assert.equal(track([30,12,18,30,9,10,30,13,15,30,11,12,30,16,19]),null);
console.log('Mixed full and disjoint subdivided beats: PASS');

for(const [full,x,y,z] of [[36,9,12,15],[42,11,14,17],[48,13,16,19]]){
 const result=track(Array.from({length:8},()=>[full,x,y,z]).flat());
 assert(result&&Math.abs(result.bpm-3600/full)<.1&&result.confidence>=.8);
}
assert.equal(track([42,11,14,17,42,9,10,11,42,12,13,18,42,10,11,12,42,13,14,19]),null);
console.log('Mixed full and unequal triplet rhythm: PASS');

for(const p of [24,28,32]){
 const gaps=Array.from({length:2},()=>[-4,-3,-2,0,2,3,4,0].map(x=>p+x)).flat();
 const v=track(gaps);assert(v&&Math.abs(v.bpm-3600/p)<.1&&v.confidence>=.85);
}
assert.equal(track([24,32,24,32,24,32,24,32,24,32]),null);
console.log('Fast live cadence and alternating-cluster rejection: PASS');

{
 const get=new Function('self',src+'\nreturn {bandRanges,bandPlan,writeBandPeaks};')({});
 assert(get.bandPlan.length<64);
 for(let sample=0;sample<16;sample++){
  const mags=Float64Array.from({length:1025},(_,i)=>sample===0?0:Math.abs(Math.sin((i+sample)*.031)*Math.cos(i*.23+sample)));
  const expected=Float32Array.from(get.bandRanges,([lo,hi])=>{let max=0;for(let k=lo;k<hi;k++)max=Math.max(max,mags[k]);return Math.sqrt(max);});
  const out=new Float32Array(71);get.writeBandPeaks(mags,out,0);assert.deepEqual(out.subarray(0,64),expected);
 }
}
console.log('Deduplicated band peaks retain exact FFT range results: PASS');

for(const p of [87,88,90]){
 const gaps=Array.from({length:2},()=>[-4,-3,-2,0,2,3,4,0].map(x=>p+x)).flat();
 const v=track(gaps);assert(v&&Math.abs(v.bpm-3600/p)<.1&&v.confidence>=.85);
}
assert.equal(track([82,90,82,90,82,90,82,90,82,90]),null);
console.log('Slow live cadence and alternating-cluster rejection: PASS');

for(const cycle of [[48,9,11,13,15],[56,11,13,15,17],[64,13,15,17,19]]){
 const v=track(Array.from({length:10},()=>cycle).flat());
 assert(v&&Math.abs(v.bpm-3600/cycle[0])<.1&&v.confidence>=.8);
}
assert.equal(track(Array.from({length:10},()=>[48,12,12,12,12]).flat()),null);
console.log('Mixed full and unequal four-part rhythm: PASS');

{
 const select=new Function('self',src+'\nreturn selectPercentile;')({});
 for(const n of [1,2,3,64,601,12000])for(let mode=0;mode<6;mode++){
  const input=Float32Array.from({length:n},(_,i)=>mode===0?0:mode===1?i:mode===2?n-i:mode===3?i%7:mode===4?Math.sin(i*71.35):Math.abs(i-n/2));
  const sorted=input.slice().sort();
  for(const k of [0,Math.floor(n*.5),Math.floor(n*.96),n-1])assert.equal(select(input.slice(),k),sorted[k]);
 }
}
console.log('Exact bounded percentile selection for ordered, duplicate and irregular inputs: PASS');

for(const p of [32,48,72]){
 const gaps=Array.from({length:2},()=>[-4,-3,-2,0,2,3,4,0].map(x=>p+x)).flat().concat([2*p-6,2*p,2*p+6]);
 const result=track(gaps);assert(result&&Math.abs(result.bpm-3600/p)<.1&&result.confidence>=.8);
}
assert.equal(track([28,36,28,36,28,36,28,36,28,36,58,64,70]),null);
console.log('Live varying cadence with missing accents: PASS');

for(const p of [32,48,72]){
 const gaps=Array.from({length:2},()=>[-4,-3,-2,0,2,3,4,0].map(x=>p+x)).flat().concat([3*p-9,3*p,3*p+9]);
 const result=track(gaps);assert(result&&Math.abs(result.bpm-3600/p)<.1&&result.confidence>=.8);
}
assert.equal(track([28,36,28,36,28,36,28,36,28,36,28,36,87,96,105]),null);
console.log('Live varying cadence with triple gaps: PASS');

for(const p of [32,48,72,90]){
 const direct=Array.from({length:2},()=>[-4,-3,-2,0,2,3,4,0].map(x=>p+x)).flat();
 for(const missed of [[4*p-12,4*p,4*p+12],[5*p-15,5*p,Math.min(454,5*p+15)],[4*p,5*p-10,4*p+8]]){
  const result=track(direct.concat(missed));assert(result&&Math.abs(result.bpm-3600/p)<1.5&&result.confidence>=.75&&result.confidence<=1,'Live long gaps '+p);
 }
}
assert.equal(track([28,36,28,36,28,36,28,36,28,36,28,36,116,128,140]),null);
console.log('Live cadence with four/five-period omissions and ambiguous rejection PASS');

// Fixed-stride sampling would see only phase zero of this periodic signal.
for(const stride of [2,3,7,108]){
 const n=stride*1200-1,count=Math.ceil(n/stride),raw=new Float32Array(n*71),disk=new Float32Array(count*70);let active=0;
 for(let i=0;i<count;i++){const frame=sampleFrame(n,stride,i);assert(frame>=i*stride&&frame<Math.min(n,(i+1)*stride));const value=frame%stride===0?0:0.8;raw[frame*71]=value;disk[i*70]=value;if(value)active++;}
 assert(active/count>.35);assert.equal(levels(raw,n,stride,null)[0],Math.fround(.8));assert.deepEqual(levels(raw,n,stride,null),levels(null,n,stride,disk));
}
for(let i=0;i<12000;i++)assert.equal(sampleFrame(12000,1,i),i);
console.log('Stratified normalization avoids rhythmic phase lock and preserves direct/disk equality: PASS');

// DC is not sound. It must not create bass, energy or a beat at the file edges.
for(const offset of [.02,.1,.3,-.25]){
 const pcm=new Float32Array(sr*2+17).fill(offset),out=analyse(pcm);
 assert(out.frames.every(x=>x===0));assert.equal(out.tempo,null);
 assert.equal(out.wave[100],Math.fround(offset)); // signed waveform remains original
}
for(const [hz,period] of [[70,.5],[180,.4],[1600,.6],[5000,.75]]){
 const pcm=Float32Array.from({length:sr*7},(_,i)=>{const t=i/sr,u=(t-.5)%period;return .04*Math.sin(2*Math.PI*330*t)+(t>=.5&&u<.065?.65*Math.sin(2*Math.PI*hz*u)*Math.exp(-u*50):0)});
 const clean=analyse(pcm),biased=analyse(Float32Array.from(pcm,x=>x+.2));
 assert.equal(biased.tempo.bpm,clean.tempo.bpm);
 const hits=[];for(let i=0;i<biased.n;i++)if(biased.frames[i*71+70]===1)hits.push(i/60);
 for(let t=.5;t<6.95;t+=period)assert(hits.some(v=>Math.abs(v-t)<.06));
}
{
 const re=new Float64Array(2048).fill(9),im=re.slice(),source=new Float32Array(731).fill(.25);
 assert.equal(fill(source,-1000,re,im,1000,1731),0);assert(re.every(x=>x===0));assert(im.every(x=>x===0));
}
console.log('DC bias rejection, file boundaries and real mid/high/bass accent timing: PASS');

{
 // Verify meaningful tones and mixtures rather than only the shape of FFT bins.
 const pure=[[30,0],[110,1],[220,1],[440,2],[1000,2],[3000,3],[8000,3]];
 for(const [hz,group] of pure){
  const pcm=Float32Array.from({length:sr*2},(_,i)=>.3*Math.sin(2*Math.PI*hz*i/sr)),out=analyse(pcm);
  const g=out.frames.subarray(60*71+64,60*71+68);
  assert(g[group]>.95,'Dominant group at '+hz);
  for(let j=0;j<4;j++)if(j!==group)assert(g[j]<.04,'Leakage at '+hz+' group '+j);
 }
 for(const amp of [.03,.015,.009]){
  const pcm=Float32Array.from({length:sr*2},(_,i)=>.3*Math.sin(2*Math.PI*110*i/sr)+amp*Math.sin(2*Math.PI*3000*i/sr)),out=analyse(pcm);
  assert(out.frames[60*71+65]>.95);
  assert(out.frames[60*71+67]>.75,'Lost genuine secondary group');
 }
 const presence=new Function('self',src+'\nreturn groupPresence;')({});
 assert.equal(presence(0,1),0);assert.equal(presence(.005,1),0);
 assert.equal(presence(.04,1),1);assert.equal(presence(0,0),0);
 let prior=0;for(let i=0;i<=100;i++){const v=presence(i/1000,1);assert(v>=prior&&v<=1);prior=v;}
}
console.log('Frequency group separation, substantial secondary tones and smooth bounded presence: PASS');

{
 // Abrupt endings of sustained notes must not double the beat count.
 for(const hz of [70,110,440,1600,5000]){
  const pcm=Float32Array.from({length:sr*8},(_,i)=>{const t=i/sr,u=(t-.5)%.5;return .08*Math.sin(t*2*Math.PI*330)+(t>=.5&&u<.22?.3*Math.sin(2*Math.PI*hz*u):0)});
  const out=analyse(pcm),hits=[];
  for(let i=0;i<out.n;i++)if(out.frames[i*71+70]===1)hits.push(i/60);
  const expected=Array.from({length:15},(_,i)=>.5+i*.5);
  assert(expected.every(t=>hits.some(v=>Math.abs(v-t)<.065)),'Lost attack '+hz);
  assert(!hits.some(v=>v>.1&&v<7.9&&!expected.some(t=>Math.abs(v-t)<.065)),'False release beat '+hz);
  assert(out.tempo&&Math.abs(out.tempo.bpm-120)<3);
 }
}
console.log('Sustained notes: 75 attacks retained, no false internal release beats across five frequencies: PASS');

{
 const left=Float32Array.from({length:sr*2},(_,i)=>.3*Math.sin(i*2*Math.PI*220/sr));
 const invert=Float32Array.from(left,v=>-v),zero=new Float32Array(left.length);
 const mix=(...channels)=>mixAnalysisChannels({numberOfChannels:channels.length,length:left.length,getChannelData:i=>channels[i]});
 const nearlyInverted=Float32Array.from(invert,v=>v+.00003);
 assert.deepEqual(mix(left),left);
 assert.deepEqual(mix(left,left),left);
 assert.deepEqual(mix(left,zero),Float32Array.from(left,v=>v*.5));
 assert.deepEqual(mix(zero,zero),zero);
 assert.deepEqual(mix(left,invert),left);
 assert.deepEqual(mix(left,nearlyInverted),Float32Array.from(left,(v,i)=>(v-nearlyInverted[i])*.5));
 const quiet=Float32Array.from(left,v=>v*.0001);
 assert(mix(quiet,Float32Array.from(quiet,v=>-v)).every(v=>v===0));
 assert.deepEqual(mix(left,invert,left),Float32Array.from(left,v=>v/3));
 const recovered=analyse(mix(left,invert));
 assert(recovered.frames[60*71+65]>.9&&recovered.frames[60*71+68]>.9);
}
console.log('Browser fallback: ordinary mono/stereo preserved; opposite phase recovered, genuine silence stays zero PASS');

{
 // A fixed absolute beat gate loses all accents in a globally quiet track.
 for(const amp of [.003,.001])for(const hz of [70,1600,5000]){
  const input=Float32Array.from({length:sr*6},(_,i)=>{const t=i/sr,u=(t-.5)%.5;return amp*(.08*Math.sin(t*2*Math.PI*440)+(t>=.5&&u<.075?.8*Math.sin(2*Math.PI*hz*u)*Math.exp(-u*27):0));});
  const out=analyse(input),hits=[];
  for(let i=0;i<out.n;i++)if(out.frames[i*71+70]===1)hits.push(i/60);
  assert.equal(hits.length,11);
  for(let i=1;i<=11;i++)assert(hits.some(t=>Math.abs(t-i*.5)<.065),'Quiet accent '+hz+' '+amp);
  assert(out.tempo&&Math.abs(out.tempo.bpm-120)<3);
 }
 for(const amp of [.00005,.0001,.0002,.0004,.001]){
  const out=analyse(Float32Array.from({length:sr*5},(_,i)=>amp*Math.sin(i*2*Math.PI*440/sr)));
  for(let i=10;i<out.n;i++)assert(out.frames[i*71+70]!==1);
  assert.equal(out.tempo,null);
 }
 for(const amp of [.0002,.0004,.001,.003]){
  let seed=12;
  const out=analyse(Float32Array.from({length:sr*8},()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return amp*(seed/4294967296*2-1);}));
  for(let i=10;i<out.n;i++)assert(out.frames[i*71+70]!==1);
  assert.equal(out.tempo,null);
 }
}
console.log('Quiet music: 66 measured attacks recovered; steady quiet tones and seeded noise do not create repeated beats: PASS');

{
 for(const parts of [2,3])for(const sub of [10,12,15,18,19]){
  const period=parts*sub,gaps=Array.from({length:10},()=>[period,...Array(parts).fill(sub)]).flat();
  const out=track(gaps);
  assert(out&&Math.abs(out.bpm-3600/period)<.1&&out.confidence>=.8&&out.confidence<=1);
 }
 for(const sub of [9,12,15,19])assert.equal(track(Array(40).fill(sub)),null);
 for(const [parts,sub] of [[2,15],[3,15]]){
  const gaps=Array.from({length:12},()=>[parts*sub,...Array(parts).fill(sub)]).flat();
  let frame=30;const starts=[frame];for(const gap of gaps)starts.push(frame+=gap);
  const duration=(frame+30)/60;let ix=0;
  const pcm=Float32Array.from({length:Math.round(duration*sr)},(_,i)=>{
   const t=i/sr;while(ix+1<starts.length&&t>=starts[ix+1]/60)ix++;
   const u=t-starts[ix]/60;return .04*Math.sin(2*Math.PI*330*t)+(u>=0&&u<.065?.65*Math.sin(2*Math.PI*70*u)*Math.exp(-u*50):0);
  });
  const out=analyse(pcm);assert(out.tempo&&Math.abs(out.tempo.bpm-3600/(parts*sub))<1);
 }
}
console.log('Measured full beats and equal subdivisions: 10 interval patterns, 4 ambiguous cadences and 2 PCM tracks PASS');

{
 const get=new Function('self',src+'\nreturn {analysisSampleCount,bandRanges,groupRanges,writeBandPeaks};')({});
 // Reproduce actual floating-point boundary failures, and preserve the
 // exact duration at native and resampled rates including partial frames.
 for(const rate of [16000,24000,32000,44100,48000,96000]){
  for(const frames of [1,3,31,33,62,77,124,125,1001]){
   const length=Math.round(frames*rate/60);
   for(const delta of [-1,0,1]){
    const input={length:length+delta};
    const expected=Math.ceil(input.length*24000/rate);
    assert.equal(get.analysisSampleCount(input,rate,null),expected);
    assert.equal(Math.ceil(expected/400),Math.ceil(input.length*60/rate));
   }
  }
 }
 for(const count of [12400,13200,24800,50000,50001]){
  const pcm=Float32Array.from({length:count},(_,i)=>.2*Math.sin(i*.1));
  const out=analyse(pcm);assert.equal(out.n,Math.ceil(count/400));
  assert.equal(out.frames.length,out.n*71);assert.equal(out.wave.length,out.n*64);
 }
 assert.equal(get.analysisSampleCount(null,24000,{samples:518400000}),518400000);
 assert.throws(()=>get.analysisSampleCount(null,24000,{samples:518400001}),/Неверная длительность/);
 assert.equal(get.bandRanges[63][1],1025);assert.equal(get.groupRanges[3][1],1025);
 const mags=new Float64Array(1025),raw=new Float32Array(71);
 mags[1024]=.09;get.writeBandPeaks(mags,raw,0);
 assert.equal(raw[63],Math.fround(.3));assert(raw.subarray(0,63).every(v=>v===0));
 // True PCM exactly at the representable upper edge must reach high,
 // not create bass or spurious repeated beats.
 const pcm=Float32Array.from({length:sr*2},(_,i)=>i%2?-.3:.3),out=analyse(pcm);
 assert(out.frames[60*71+63]>.95);assert(out.frames[60*71+67]>.95);
 assert(out.frames.subarray(60*71+64,60*71+67).every(v=>v<.04));
 assert.equal(out.tempo,null);
}
console.log('Exact PCM frame count and Nyquist bin coverage: PASS');

{
 // Independent band normalization used to amplify leakage far from
 // a real tone. Cover the full logarithmic range and preserve quiet
 // simultaneous tones, not just the dominant frequency group.
 const cases=[[30,11],[70,6],[110,7],[440,2],[1000,2],[3000,1],[8000,1]];
 for(const [hz,maximum] of cases){
  const pcm=Float32Array.from({length:sr*2},(_,i)=>.3*Math.sin(2*Math.PI*hz*i/sr)),out=analyse(pcm);
  const bands=out.frames.subarray(60*71,60*71+64);
  assert(bands.filter(v=>v>.2).length<=maximum,'Leakage at '+hz);
  assert(Math.max(...bands)>.95,'Lost dominant band '+hz);
  assert.equal(out.tempo,null);
 }
 for(const [lo,hi] of [[110,3000],[440,8000],[70,1000]]){
  for(const amplitude of [.03,.015,.009]){
   const pcm=Float32Array.from({length:sr*2},(_,i)=>.3*Math.sin(2*Math.PI*lo*i/sr)+amplitude*Math.sin(2*Math.PI*hi*i/sr)),out=analyse(pcm);
   const idx=Math.floor(Math.log(hi/25)/Math.log(12000/25)*64);
   assert(out.frames.subarray(60*71+Math.max(0,idx-1),60*71+Math.min(64,idx+2)).some(v=>v>.7),'Lost secondary tone '+hi+' '+amplitude);
   assert.equal(out.tempo,null);
  }
 }
}
console.log('All 64 visual bands: leakage suppression and genuine secondary tones PASS');

{
 // Real tempo drift in an individual section, including native PCM attacks.
 const get=new Function('self',src+'\nreturn {sectionTempoTracker,tempoTrendTracker};')({});
 for(const [from,to] of [[55,30],[30,55],[70,45],[45,70],[45,25]]){
  const tracker=get.sectionTempoTracker(2400),starts=[];let frame=30;
  while(frame<1160){tracker.push(frame);starts.push(frame);frame+=Math.round(from+(to-from)*frame/1200);}
  const expected=tracker.result().sections[0];assert(expected?.trend&&expected.confidence>=.9);
  assert.equal(Math.sign(expected.trend.endPeriodFrames-expected.trend.startPeriodFrames),Math.sign(to-from));
  let ix=0;const pcm=Float32Array.from({length:sr*21},(_,i)=>{
   const t=i/sr;while(ix+1<starts.length&&t>=starts[ix+1]/60)ix++;
   const u=t-starts[ix]/60;return .04*Math.sin(2*Math.PI*330*t)+(u>=0&&u<.065?.65*Math.sin(2*Math.PI*70*u)*Math.exp(-u*50):0);
  });
  const out=analyse(pcm),actual=out.tempoSections.sections[0];assert(actual?.trend&&actual.confidence>=.9);
  assert(Math.abs(actual.trend.startPeriodFrames-expected.trend.startPeriodFrames)<1);
  assert(Math.abs(actual.trend.endPeriodFrames-expected.trend.endPeriodFrames)<1);
  assert.equal(out.tempoSections.sections[1],null);
  const hits=Array.from({length:out.n},(_,i)=>i).filter(i=>out.frames[i*71+70]===1);
  assert(starts.every(f=>hits.some(h=>Math.abs(h-f)<=3)));
  assert(hits.every(h=>h===0||starts.some(f=>Math.abs(h-f)<=3)));
 }
 // No trend for stable beats, abrupt changes, alternating clusters,
 // subdivisions, incomplete evidence or a silence-interrupted sequence.
 for(const gaps of [Array(24).fill(40),[...Array(12).fill(30),...Array(12).fill(60)],Array.from({length:24},(_,i)=>i%2?35:55),Array.from({length:24},(_,i)=>i%2?15:17),[40,41,42,43,44,45,46,47,48,49]]){
  const t=get.tempoTrendTracker();let f=20;for(const gap of gaps){t.push(f,f+gap);f+=gap;}assert.equal(t.result(),null);
 }
 const paused=get.tempoTrendTracker();let f=30;for(let i=0;i<20;i++){const g=60-i;paused.push(f,f+g);f+=g;if(i===10)paused.pause();}assert.equal(paused.result(),null);
}
console.log('Local measured tempo drift: five PCM tracks, trend guard and no invented beats PASS');

// A short track can contain enough measured full beats to show tempo drift.
for(const [seconds,from,to] of [[15,48,25],[19,68,57],[20,28,49]]){
 const frames=seconds*60,starts=[];
 for(let frame=25;frame<frames-18;frame+=Math.round(from+(to-from)*frame/frames))starts.push(frame);
 let index=0;
 const pcm=Float32Array.from({length:sr*seconds},(_,i)=>{
  const time=i/sr;
  while(index+1<starts.length&&time>=starts[index+1]/60)index++;
  const elapsed=time-starts[index]/60;
  const kick=elapsed>=0&&elapsed<.065?.65*Math.sin(2*Math.PI*70*elapsed)*Math.exp(-elapsed*50):0;
  return .04*Math.sin(2*Math.PI*330*time)+kick;
 });
 const out=analyse(pcm);
 assert.equal(out.tempoSections?.sections.length,1,`Expected one measured section at ${seconds} seconds`);
 const {trend}=out.tempoSections.sections[0];
 assert(trend&&trend.startFrame>=0&&trend.endFrame<frames);
 assert.equal(Math.sign(trend.endPeriodFrames-trend.startPeriodFrames),Math.sign(to-from));
 const hits=Array.from({length:out.n},(_,i)=>i).filter(i=>out.frames[i*71+70]===1);
 assert(starts.every(f=>hits.some(h=>Math.abs(h-f)<=3)));
 assert(hits.every(h=>h===0||starts.some(f=>Math.abs(h-f)<=3)));
}
assert.equal(r.tempoSections,null);
assert.equal(steady.tempoSections,null);
assert.equal(silence.tempoSections,null);
console.log('Measured short-track tempo drift: 15, 19 and 20 seconds PASS');

// Leading and trailing silence are outside the measured passage. A new
// passage after an internal pause must not be joined to the previous trend.
for(const [start,end] of [[2.5,20],[0,17],[2.5,17]]){
 const first=Math.max(25,Math.round(start*60)),last=Math.round(end*60)-20,attacks=[];
 for(let frame=first;frame<last;frame+=Math.round(48-20*(frame-first)/(last-first)))attacks.push(frame);
 let next=0;
 const pcm=Float32Array.from({length:sr*20},(_,i)=>{
  const t=i/sr;
  if(t<start||t>=end)return 0;
  while(next+1<attacks.length&&t>=attacks[next+1]/60)next++;
  const u=t-attacks[next]/60;
  const kick=u>=0&&u<.065?.65*Math.sin(2*Math.PI*70*u)*Math.exp(-u*50):0;
  return .04*Math.sin(2*Math.PI*330*t)+kick;
 });
 const drift=analyse(pcm).tempoSections?.sections[0]?.trend;
 assert(drift,`Expected measurable tempo drift with silence outside ${start}–${end}`);
 assert(drift.startFrame>=start*60&&drift.endFrame<end*60);
 assert(drift.startPeriodFrames>drift.endPeriodFrames);
 if(start>0&&end<20){
  const offset=Math.round((end+2)*sr);
  for(let i=0;i<sr*.15;i++)pcm[offset+i]=.5*Math.sin(2*Math.PI*70*i/sr)*Math.exp(-35*i/sr);
  assert.equal(analyse(pcm).tempoSections,null,'A resumed accent must not reuse a trend from before the pause');
 }
}
console.log('Measured drift with silent starts and tails; resumed passage remains separate PASS');

{
 // Long silent intervals must not turn quiet notes into full-scale visuals.
 const pcm=Float32Array.from({length:sr*20},(_,i)=>{
  const t=i/sr,amp=t>=2&&t<2.3?.3:t>=10&&t<10.3?.03:0;
  return amp*Math.sin(2*Math.PI*440*t);
 });
 const result=analyse(pcm),loud=129*71,quiet=609*71;
 assert(result.frames[loud+68]>.98&&result.frames[loud+66]>.98);
 assert(result.frames[quiet+68]>.07&&result.frames[quiet+68]<.13);
 assert(result.frames[quiet+66]>.07&&result.frames[quiet+66]<.13);
 assert(Math.max(...result.frames.subarray(quiet,quiet+64))>.25&&Math.max(...result.frames.subarray(quiet,quiet+64))<.4);
 assert(result.frames.subarray(300*71,301*71).every(v=>v===0));
 // Drive the actual disk generator across a 600-frame boundary.
 let done;const make=new Function('self',src+'\nreturn analyse;')({postMessage(v){if(v.done)done=v;}});
 const raw=new Map(),normalized=new Map(),g=make({remote:{samples:pcm.length,disk:true},rate:sr,duration:20});
 let step=g.next();
 while(!step.done){
  const q=step.value;let reply;
  if(q.action==='write')(q.phase==='raw'?raw:normalized).set(q.start,q.body.slice());
  else if(q.action==='read')reply=raw.get(q.start).slice();
  else reply=pcm.slice(q.start,q.start+q.count);
  step=g.next(reply);
 }
 assert.equal(done.n,result.n);assert.deepEqual(done.tempo,result.tempo);assert.deepEqual(done.tempoSections,result.tempoSections);
 assert.deepEqual(Array.from(done.sunsetAttacks),Array.from(result.sunsetAttacks));
 for(const [start,block] of normalized){
  const count=block.length/135;
  assert.deepEqual(block.subarray(0,count*71),result.frames.subarray(start*71,(start+count)*71));
  assert.deepEqual(block.subarray(count*71),result.wave.subarray(start*64,(start+count)*64));
 }
 const helper=new Function('self',src+'\nreturn {normalizationLevels,visualNormalizationLevels,normalizationSampleFrame};')({});
 for(const fraction of [0,.01,.2,.35,.5,1]){
  const n=12001,stride=2,count=Math.ceil(n/stride),raw=new Float32Array(n*71),disk=new Float32Array(count*70);
  for(let i=0;i<count;i++){
   const offset=helper.normalizationSampleFrame(n,stride,i)*71;
   if(i<count*fraction){raw[offset]=.2;raw[offset+68]=.1;raw[offset+69]=.3;}
   disk.set(raw.subarray(offset,offset+70),i*70);
  }
  const original=helper.normalizationLevels(raw,n,stride,null);
  const a=helper.visualNormalizationLevels(raw,n,stride,null,original),b=helper.visualNormalizationLevels(null,n,stride,disk,original);
  assert.deepEqual(a,b);assert.equal(a[69],original[69]);
  if(fraction===0||fraction>=.5)assert.equal(a,original);
  else assert(a[0]>=original[0]&&a[68]>=original[68]);
 }
}
console.log('Silence-aware visual dynamics: measured loud/quiet notes, bounded samples and exact disk/direct equality PASS');

{
 // A short song may contain two distinct stable tempos inside a single
 // twenty-second section. Keep the measured change and every actual hit.
 const get=new Function('self',src+'\nreturn {sectionTempoTracker,tempoTrendTracker};')({});
 for(const [before,after] of [[30,45],[45,30],[24,40],[60,30]]){
  const tracker=get.sectionTempoTracker(1200),starts=[];
  for(let frame=30;frame<1160;frame+=frame<550?before:after){tracker.push(frame);starts.push(frame);}
  const local=tracker.result()?.sections[0];
  assert(local?.change&&!local.trend);
  assert(Math.abs(local.change.beforePeriodFrames-before)<.1);
  assert(Math.abs(local.change.afterPeriodFrames-after)<.1);
  let i=0;
  const pcm=Float32Array.from({length:sr*20},(_,j)=>{
   const t=j/sr;while(i+1<starts.length&&t>=starts[i+1]/60)i++;
   const u=t-starts[i]/60;
   return .04*Math.sin(2*Math.PI*330*t)+(u>=0&&u<.065?.65*Math.sin(2*Math.PI*70*u)*Math.exp(-u*50):0);
  });
  const out=analyse(pcm),actual=out.tempoSections?.sections[0]?.change;
  assert(actual,'Missing actual tempo change '+before+'/'+after);
  assert(Math.abs(actual.beforePeriodFrames-before)<1);
  assert(Math.abs(actual.afterPeriodFrames-after)<1);
  assert(Math.abs(actual.frame-local.change.frame)<=3);
  const hits=Array.from({length:out.n},(_,i)=>i).filter(i=>out.frames[i*71+70]===1);
  assert(starts.every(f=>hits.some(h=>Math.abs(h-f)<=3)));
  assert(hits.every(h=>h===0||starts.some(f=>Math.abs(h-f)<=3)));
 }
 for(const gaps of [Array(25).fill(30),Array.from({length:30},(_,i)=>i%2?30:45),Array.from({length:24},(_,i)=>30+i),[...Array(12).fill(30),...Array(12).fill(35)],[...Array(12).fill(30),...Array(6).fill(45)],[...Array(8).fill(30),...Array(8).fill(45),...Array(8).fill(60)]]){
  const t=get.tempoTrendTracker();let f=30;for(const gap of gaps){t.push(f,f+gap);f+=gap;}assert.equal(t.change(),null);
 }
 const interrupted=get.tempoTrendTracker();let f=30;
 for(let i=0;i<24;i++){const g=i<12?30:45;interrupted.push(f,f+g);f+=g;if(i===11)interrupted.pause();}
 assert.equal(interrupted.change(),null);
}
console.log('Measured intra-section tempo changes: four PCM tracks and ambiguity guards PASS');

{
 const get=new Function('self',src+'\nreturn {sectionTempoTracker,tempoTrendTracker};')({});
 for(const [periods,count] of [[[30,45,30],8],[[45,30,48],8],[[24,36,24,36],9]]){
  let frame=30;const starts=[frame],tracker=get.sectionTempoTracker(1200);tracker.push(frame);
  for(const period of periods)for(let i=0;i<count;i++){frame+=period;starts.push(frame);tracker.push(frame);}
  const measured=tracker.result()?.sections[0]?.changes;
  assert.equal(measured?.length,periods.length-1);
  for(let i=0;i<measured.length;i++){assert.equal(measured[i].beforePeriodFrames,periods[i]);assert.equal(measured[i].afterPeriodFrames,periods[i+1]);}
  let i=0;const pcm=Float32Array.from({length:sr*20},(_,j)=>{
   const t=j/sr;while(i+1<starts.length&&t>=starts[i+1]/60)i++;
   const u=t-starts[i]/60;
   return .04*Math.sin(2*Math.PI*330*t)+(u>=0&&u<.065?.65*Math.sin(2*Math.PI*70*u)*Math.exp(-u*50):0);
  });
  const out=analyse(pcm),actual=out.tempoSections?.sections[0]?.changes;
  assert.equal(actual?.length,measured.length);
  for(let i=0;i<actual.length;i++){
   assert(Math.abs(actual[i].beforePeriodFrames-measured[i].beforePeriodFrames)<1);
   assert(Math.abs(actual[i].afterPeriodFrames-measured[i].afterPeriodFrames)<1);
   assert(Math.abs(actual[i].frame-measured[i].frame)<=3);
  }
  const hits=Array.from({length:out.n},(_,i)=>i).filter(i=>out.frames[i*71+70]===1);
  assert(starts.every(f=>hits.some(h=>Math.abs(h-f)<=3)));
  assert(hits.every(h=>h===0||starts.some(f=>Math.abs(h-f)<=3)));
 }
 for(const gaps of [Array(30).fill(30),Array.from({length:30},(_,i)=>i%2?30:45),Array.from({length:30},(_,i)=>30+i),[...Array(8).fill(30),...Array(6).fill(45),...Array(8).fill(30)],[...Array(8).fill(30),...Array(8).fill(35),...Array(8).fill(30)],[...Array(9).fill(30),...Array(9).fill(45),...Array(9).fill(30),...Array(9).fill(45),...Array(9).fill(30)]]){
  const t=get.tempoTrendTracker();let f=30;for(const gap of gaps){t.push(f,f+gap);f+=gap;}assert.equal(t.sequence(),null);
 }
 const interrupted=get.tempoTrendTracker();let f=30;
 for(const [i,g] of [...Array(8).fill(30),...Array(8).fill(45),...Array(8).fill(30)].entries()){interrupted.push(f,f+g);f+=g;if(i===12)interrupted.pause();}
 assert.equal(interrupted.sequence(),null);
}
console.log('Three and four measured tempo passages: PCM changes and ambiguity guards PASS');

{
 const get=new Function('self',src+'\nreturn {sectionTempoTracker,tempoTrendTracker};')({});
 const gapsFor=periods=>periods.flatMap((p,i)=>[...(i?[Math.round((p+periods[i-1])/2)]:[]),...Array(p===36?8:9).fill(p)]);
 for(const periods of [[30,45],[45,30],[24,36,24],[24,36,24,36]]){
  const tracker=get.sectionTempoTracker(1200);let frame=30;const starts=[frame];tracker.push(frame);
  for(const gap of gapsFor(periods)){frame+=gap;starts.push(frame);tracker.push(frame);}
  assert(frame<1200,'All passages fit the section');
  const measured=tracker.result()?.sections[0],changes=measured?.changes??(measured?.change?[measured.change]:[]);
  assert.equal(changes.length,periods.length-1);
  for(let j=0;j<changes.length;j++){assert.equal(changes[j].beforePeriodFrames,periods[j]);assert.equal(changes[j].afterPeriodFrames,periods[j+1]);}
  let i=0;const pcm=Float32Array.from({length:sr*20},(_,j)=>{
   const t=j/sr;while(i+1<starts.length&&t>=starts[i+1]/60)i++;
   const u=t-starts[i]/60;
   return .04*Math.sin(2*Math.PI*330*t)+(u>=0&&u<.065?.65*Math.sin(2*Math.PI*70*u)*Math.exp(-u*50):0);
  });
  const out=analyse(pcm),actual=out.tempoSections?.sections[0],boundaries=actual?.changes??(actual?.change?[actual.change]:[]);
  assert.equal(boundaries.length,changes.length);
  for(let j=0;j<changes.length;j++){
   assert(Math.abs(boundaries[j].beforePeriodFrames-periods[j])<1,'before period');
   assert(Math.abs(boundaries[j].afterPeriodFrames-periods[j+1])<1,'after period');
   assert(Math.abs(boundaries[j].frame-changes[j].frame)<=3,'boundary frame');
  }
  const hits=Array.from({length:out.n},(_,j)=>j).filter(j=>out.frames[j*71+70]===1);
  assert(starts.every(f=>hits.some(h=>Math.abs(h-f)<=3)),'all hits retained');
  assert(hits.every(h=>h===0||starts.some(f=>Math.abs(h-f)<=3)),'no fabricated hits');
 }
 for(const gaps of [[...Array(9).fill(30),70,...Array(9).fill(45)],[...Array(9).fill(30),37,38,...Array(9).fill(45)],Array.from({length:30},(_,i)=>i%2?30:45),[...Array(9).fill(30),37,...Array(6).fill(45)],gapsFor([30,45,30,45,30])]){
  const t=get.tempoTrendTracker();let f=30;for(const g of gaps){t.push(f,f+g);f+=g;}assert.equal(t.sequence(2,true),null);
 }
 const paused=get.tempoTrendTracker();let frame=30;
 for(const [i,gap] of gapsFor([30,45]).entries()){paused.push(frame,frame+gap);frame+=gap;if(i===9)paused.pause();}
 assert.equal(paused.sequence(2,true),null);
}
console.log('Measured transition intervals: actual PCM, ambiguity and pause guards PASS');

{
 // Mixed phase must not turn the middle of an audible stereo song into silence.
 const mix=(...channels)=>mixAnalysisChannels({numberOfChannels:channels.length,length:channels[0].length,sampleRate:sr,getChannelData:i=>channels[i]});
 const left=Float32Array.from({length:sr*8},(_,i)=>{
  const t=i/sr,u=t%.5;
  return .04*Math.sin(t*2*Math.PI*330)+.45*Math.sin(2*Math.PI*70*u)*Math.exp(-u*40);
 });
 const right=Float32Array.from(left,(v,i)=>i>=2*sr&&i<6*sr?-v:v),mono=mix(left,right);
 assert.deepEqual(mono.subarray(0,2*sr),left.subarray(0,2*sr));
 assert.deepEqual(mono.subarray(6*sr),left.subarray(6*sr));
 assert.deepEqual(mono.subarray(2*sr+240,6*sr-240),left.subarray(2*sr+240,6*sr-240));
 assert.equal(mono[2*sr],0);assert.equal(mono[6*sr-1],0);
 const out=analyse(mono),hits=Array.from({length:out.n},(_,i)=>i).filter(i=>out.frames[i*71+70]===1);
 assert(out.frames[240*71+68]>.8);
 assert(out.tempo&&Math.abs(out.tempo.bpm-120)<2);
 assert.equal(hits.length,16);
 assert(Array.from({length:16},(_,i)=>i*30).every(f=>hits.some(h=>Math.abs(h-f)<=3)));
 const short=Float32Array.from(left,(v,i)=>i>=2*sr&&i<2*sr+sr/10?-v:v);
 assert.deepEqual(mix(left,short),Float32Array.from(left,(v,i)=>(v+short[i])*.5));
 const silent=Float32Array.from(left,(v,i)=>i>=2*sr&&i<6*sr?0:v);
 assert.deepEqual(mix(silent,silent),silent);
 for(const rate of [44100,48000]){
  const l=Float32Array.from({length:rate*2},(_,i)=>.2*Math.sin(i*2*Math.PI*440/rate));
  const r=Float32Array.from(l,(v,i)=>i>=rate/2&&i<rate*1.5?-v:v);
  const m=mixAnalysisChannels({numberOfChannels:2,length:l.length,sampleRate:rate,getChannelData:i=>[l,r][i]});
  assert.deepEqual(m.subarray(0,rate/2),l.subarray(0,rate/2));
  assert.deepEqual(m.subarray(rate*.6,rate*1.4),l.subarray(rate*.6,rate*1.4));
 }
}
console.log('Sustained mixed-phase stereo: preserved ordinary PCM, measured accents and real silence PASS');

{
// Scene 02 must use the actual production analysis, not broadband beat/onset.
const rate=24000,length=rate*5;
const input=(mode)=>Float32Array.from({length},(_,i)=>{
 const t=i/rate,u=(t-.5)%.5,hit=t>=.5&&u>=0&&u<.075;
 const kick=hit?.8*Math.sin(2*Math.PI*70*u)*Math.exp(-u*27):0;
 const hat=hit?.65*Math.sin(2*Math.PI*5000*u)*Math.exp(-u*50):0;
 const mid=hit?.65*Math.sin(2*Math.PI*1600*u)*Math.exp(-u*50):0;
 return mode==='kick'?kick:mode==='mixed'?kick+hat:mode==='steady-hat'?.15*Math.sin(2*Math.PI*70*t)+hat:mode==='mid'?mid:hat;
});
for(const mode of ['hat','mid','steady-hat','kick','mixed']){
 const d=analyse(input(mode)),events=new Set();
 for(let f=0;f<d.n;f++){const p=sunsetPulseAt(d,f/60);if(p)events.add(p.frame);}
 const measured=[...events].filter(f=>f>=20);
 if(mode==='hat'||mode==='mid'||mode==='steady-hat'){
  assert.equal(measured.length,0,mode+' must not move camera: '+measured);
 }else{
  assert.equal(measured.length,9,mode+' attack count '+measured);
  for(let j=1;j<=9;j++)assert(measured.some(f=>Math.abs(f/60-j*.5)<=.065),mode+' missed kick '+j);
  for(let j=1;j<=9;j++)assert.equal(sunsetPulseAt(d,j*.5+.32),null,mode+' camera must settle');
 }
}
console.log('Scene 02 real PCM: bass kicks, mixed kick/hat, hat-only, mid-only and steady bass with hats PASS');
}
