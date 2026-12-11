import assert from 'node:assert/strict';
import {musicModes,musicGeometry} from './music-forms-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++;},near=(a,b)=>Math.abs(a-b)<1e-10;
for(const size of [1,2,3,17,64,128,4096])for(const level of [0,.5,1]){
 const s=Float32Array.from({length:size},(_,i)=>level*(i%7)/6),p=Float32Array.from(s,v=>2*v-1),r=Float32Array.from(p,v=>-v);
 for(const mode of musicModes){
  const h=mode==='spectrogram'?31:15,history=Array.from({length:h},(_,j)=>Float32Array.from(s,v=>v*j/h));
  const q=musicGeometry(mode,{pcm:p,left:p,right:r,spectrum:s,history,beat:level,t:1e6});
  if(mode==='bass'){ok(q.vertices.length===64&&q.edges.length===64,'closed ring');for(const v of q.vertices)ok(near(Math.hypot(v[0]-.5,v[1]-.5),.12+.2*level),'beat radius');}
  if(mode==='ribbon'){ok(q.triangles.length===6*(size-1),'strip triangles');for(let i=0;i<size;i++)ok(near(q.vertices[i*2+1][1]-q.vertices[i*2][1],s[i]*.5),'measured thickness');}
  if(mode==='stereo'){ok(q.edges.length===2*(size-1),'separate paths');for(const [a,b] of q.edges)ok((a<size)===(b<size),'no cross-channel connector');}
  if(mode==='spectrogram'||mode==='relief'||mode==='tunnel'){
   const rows=[...history,s];ok(q.vertices.length===rows.length*size,'all rows');
   for(let j=0;j<rows.length;j++)for(let i=0;i<size;i++){const v=q.vertices[j*size+i],z=j/h;if(mode==='tunnel')ok(near(Math.hypot(v[0],v[1]),.1+.15*rows[j][i])&&near(v[2],z),'tunnel radius');else ok(near(v[1],z)&&near(v[2],mode==='relief'?.2*rows[j][i]:0)&&q.values[j*size+i]===rows[j][i],'measured history');}
   if(mode!=='tunnel'){ok(q.triangles.length===6*h*(size-1),'mesh triangles');ok(q.edges.length===rows.length*(size-1)+h*size,'horizontal and vertical connections');}
  }
  if(mode==='grid')for(let i=0;i<size;i++)ok(q.values[i]===(s[i]>=.4+.2*Math.sin(1e6*6-i*.2)?1:0),'grid input');
  ok(q.vertices.every(v=>v.every(Number.isFinite)),'finite');
 }
}
for(const f of [()=>musicGeometry('wave',{pcm:Array(2)}),()=>musicGeometry('wave',{pcm:[-1.01]}),()=>musicGeometry('spectrogram',{spectrum:[0],history:Array(32).fill([0])}),()=>musicGeometry('tunnel',{spectrum:[0],history:Array(2)}),()=>musicGeometry('radial',{spectrum:[Infinity]})]){let caught=false;try{f();}catch(e){caught=e instanceof RangeError;}ok(caught,'invalid inputs');}
console.log('Music acceptance: '+n+' assertions PASS');
