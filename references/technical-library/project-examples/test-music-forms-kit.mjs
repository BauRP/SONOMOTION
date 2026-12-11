import assert from 'node:assert/strict';
import {musicModes,musicGeometry} from './music-forms-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++;},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
for(const count of [1,2,7,64,128,4096]){
 const pcm=Float32Array.from({length:count},(_,i)=>Math.sin(i)),right=Float32Array.from(pcm,v=>-v),spectrum=Float32Array.from(pcm,v=>Math.abs(v)),history=[Float32Array.from(spectrum,v=>v*.5),Float32Array.from(spectrum,v=>v*.25)];
 const args={pcm,left:pcm,right,spectrum,history,t:.4,beat:.7},copy=JSON.stringify(args);
 for(const mode of musicModes){const q=musicGeometry(mode,args);ok(q.vertices.length>0,'geometry');for(const v of q.vertices)ok(v.length===3&&v.every(Number.isFinite),'finite');for(const e of q.edges)ok(e.length===2&&e[0]!==e[1]&&e.every(i=>Number.isInteger(i)&&i>=0&&i<q.vertices.length),'edges');for(const i of q.triangles)ok(Number.isInteger(i)&&i>=0&&i<q.vertices.length,'triangles');ok(q.triangles.length%3===0,'triangles count');ok(eq(q,musicGeometry(mode,args)),'determinism');ok(JSON.stringify(args)===copy,'immutable');
 if(mode==='wave')for(let i=0;i<count;i++)ok(q.vertices[i][1]===.5+.45*pcm[i],'PCM');
 if(mode==='stereo')for(let i=0;i<count;i++)ok(q.vertices[i][1]===.25+.2*pcm[i]&&q.vertices[count+i][1]===.75+.2*right[i],'independent channels');
 if(mode==='spectrogram'||mode==='relief'){ok(q.values.length===count*3,'all history');for(let i=0;i<count;i++)ok(q.values[2*count+i]===spectrum[i],'current spectrum');}
 if(mode==='radial')for(let i=0;i<count;i++)ok(Math.abs(Math.hypot(q.vertices[2*i+1][0]-.5,q.vertices[2*i+1][1]-.5)-(.2+.27*spectrum[i]))<1e-12,'measured radius');
 }
}
for(const f of [()=>musicGeometry('wave',{pcm:[NaN]}),()=>musicGeometry('stereo',{left:[0,0],right:[0]}),()=>musicGeometry('relief',{spectrum:[.5],history:[[.1,.2]]}),()=>musicGeometry('tunnel',{spectrum:[0],history:Array(16).fill([0])}),()=>musicGeometry('bass',{beat:2})]){let caught=false;try{f();}catch(e){caught=e instanceof RangeError;}ok(caught,'bad input');}
console.log('Music forms kit: '+n+' assertions PASS');
