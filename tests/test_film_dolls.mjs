import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const {Canvas,loadImage}=createRequire(import.meta.url)('skia-canvas');
import {filmDollMotionAt,filmDollPose,filmDollSkeleton,filmDollLayout,filmDollSpectrum,filmDollFallback,FILM_DOLL_HISTORY_FRAMES,render} from '../web/engine.js';
let checks=0;const check=(v,m)=>{assert(v,m);checks++};
const keys=['mid','bass','high'],channels=[66,65,67],str=71;
const signal=()=>({bands:new Float32Array(64),mid:0,bass:0,high:0,duration:300});
const all={n:18000,stride:str,frameOffset:0,frames:new Float32Array(18000*str)};
// Diverse staggered attacks throughout a complete five-minute simulated timeline.
for(let i=0;i<3;i++){for(let at=3+i*6;at<all.n;at+=27){for(let j=0;j<9&&at+j<all.n;j++)all.frames[(at+j)*str+channels[i]]=.5;}}
const seen=keys.map(()=>new Set());
for(let f=0;f<all.n;f+=3){const events=filmDollMotionAt(all,f/60);for(let i=0;i<3;i++){const e=events[i];if(e.index)seen[i].add(e.index);const angles=filmDollPose(i,e);check(angles.every(Number.isFinite),'angle finite');const r=filmDollSkeleton(i,angles);check(Object.keys(r.parts).length===13,'13 separate parts');check(Math.abs(Math.max(...r.toes.map(t=>t[1]))+r.shift-530)<1e-7,'foot contact');check(r.shift>-40&&r.shift<40,'foot correction');}if(f%21===0){const offset=Math.floor(f/600)*600,block={n:Math.min(600,all.n-offset),stride:str,frameOffset:offset,frames:all.frames.subarray(offset*str,(offset+600)*str)};const prev=offset?{n:600,stride:str,frameOffset:offset-600,frames:all.frames.subarray((offset-600)*str,offset*str)}:null;assert.deepEqual(filmDollMotionAt(block,(f-offset)/60,prev),events);checks++;}}
// Film dolls have 15 distinct authored active poses per frequency, plus neutral.
// The number of newly added catalog scenes is unrelated to this motion contract.
const expectedPoseIds=Array.from({length:15},(_,i)=>i+1);
for(let side=0;side<keys.length;side++){
 assert.deepEqual([...seen[side]].sort((a,b)=>a-b),expectedPoseIds,`${keys[side]}: all 15 authored active poses`);checks++;
}
for(let side=0;side<3;side++){const d={n:600,stride:str,frames:new Float32Array(600*str)};for(let f=30;f<45;f++)d.frames[f*str+channels[side]]=.7;for(const f of [0,29,30,36,60,130,450,599]){const events=filmDollMotionAt(d,f/60);for(let i=0;i<3;i++)if(i!==side)check(events[i].index===0&&events[i].strength===0,'cross frequency');if(f>=30&&f<450)check(events[side].index>0,'active pose');}check(filmDollMotionAt(d,599/60).every(x=>x.index===0),'long silence neutral');}
const imgs={};for(const k of keys)for(const kind of ['doll','stage']){const file=`film-${kind}-${k}.webp`;imgs[file]=await loadImage(fileURLToPath(new URL('../web/'+file,import.meta.url)));}
const m={track:'SONG NAME / ӘН',artist:'Artist / Исполнитель'};const sig=signal();sig.mid=.7;sig.bass=.8;sig.high=.5;for(let i=0;i<64;i++)sig.bands[i]=.08+.6*Math.abs(Math.sin(i*.37));
for(const [w,h] of [[1280,720],[720,1280],[720,720],[720,900]]){const l=filmDollLayout(w,h);check(l.y>=0&&l.y+l.total<=h+1e-8,'layout height');check(l.panels.every(p=>p.x>=0&&p.x+p.w<=w),'panels fit');const cv=new Canvas(w,h),ctx=cv.getContext('2d');const draw=(s,t,images=imgs)=>{render(ctx,{scene:'filmDolls'},m,s,t,w,h,images);return cv.toBufferSync('png')};const loud=draw(sig,2.06),quiet=draw(signal(),2.06);check(!loud.equals(quiet),'music response');check(loud.equals(draw(sig,2.06)),'deterministic render');for(const k of Object.keys(imgs)){const copy={...imgs};delete copy[k];check(!loud.equals(draw(sig,2.06,copy)),'independent '+k);}}
for(let i=0;i<64;i++){const s=signal();s.bands[i]=.4;const v=filmDollSpectrum(s);check(v.filter(x=>x>0).length===1&&v[Math.floor(i/2)]>0,'band '+i);}
console.log('PASS',checks,'assertions; 15 poses each; deterministic full-track/block; 4 formats; six generated layers');

// Two attacks only three frames apart on opposite sides of a slot boundary.
// The second must start at the interrupted gesture, also after a seek.
{
 const d={n:120,stride:str,frames:new Float32Array(120*str)};
 for(const channel of channels)d.frames[24*str+channel]=.45;
 const pose=(f,i)=>filmDollPose(i,filmDollMotionAt(d,f/60)[i]);
 const before=channels.map((_,i)=>pose(27,i));
 for(const channel of channels)d.frames[27*str+channel]=.95;
 for(let i=0;i<3;i++){
  assert(pose(27,i).every((v,j)=>Math.abs(v-before[i][j])<1e-10));
  const frames=Array.from({length:38},(_,k)=>pose(24+k,i));
  assert(new Set(frames.map(v=>v.join(','))).size>=22);
  for(let k=1;k<frames.length;k++)
   assert(frames[k].every((v,j)=>Math.abs(v-frames[k-1][j])<.16));
 }
 console.log('Interrupted doll gestures preserve joint positions PASS');
}

// The lower pointe must stay at its authored horizontal anchor in single support.
for(let side=0;side<3;side++){
 const neutral=filmDollSkeleton(side,Array(13).fill(0));
 for(let index=1;index<=15;index++)for(let f=0;f<=30;f++){
  const pose=filmDollPose(side,{from:index-1,index,age:f/60});
  const {travel,toes}=filmDollSkeleton(side,pose);
  assert(Number.isFinite(travel));
  const gap=toes[1][1]-toes[0][1];
  if(Math.abs(gap)<7)continue;
  const foot=gap>0?1:0;
  assert(Math.abs(toes[foot][0]+travel-neutral.toes[foot][0])<1e-7);
 }
 // Some authored sequences stay in double support throughout.
 for(const leg of [0,1]){
  const pose=Array(13).fill(0);pose[9+leg*2]=.85;
  const {toes,travel}=filmDollSkeleton(side,pose),foot=1-leg;
  assert(toes[foot][1]-toes[leg][1]>=7);
  assert(Math.abs(toes[foot][0]+travel-neutral.toes[foot][0])<1e-7);
 }
}
console.log('Doll pointe anchors in single support PASS');
