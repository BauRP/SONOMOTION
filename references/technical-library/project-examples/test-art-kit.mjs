import assert from 'node:assert/strict';
import {artModes,illustrate,textGeometry} from './art-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++;},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
for(const [w,h] of [[1,1],[1,11],[13,1],[31,19],[19,31],[24,24],[20,25]]){
 const f=Uint8ClampedArray.from({length:w*h*4},(_,i)=>i%4===3?[0,64,128,255][Math.floor(i/4)%4]:(i*31)%256),g=f.slice().reverse(),copy=f.slice(),other=g.slice();
 for(const mode of artModes.F60)for(const t of [0,.1,.9,23,1e6]){
  const a=illustrate(mode,f,w,h,t,{frames:[g],fps:10}),b=illustrate(mode,f,w,h,t,{frames:[g],fps:10});ok(a.length===f.length&&eq(a,b)&&a!==b,'owned deterministic frame');
  for(let i=0;i<a.length;i+=4){if(!a[i+3])ok(a[i]===0&&a[i+1]===0&&a[i+2]===0,'transparent');if(mode==='frames'){const s=Math.floor(t*10)%2?g:f;ok(a[i+3]===s[i+3]&&(!s[i+3]||a.slice(i,i+4).every((v,j)=>v===s[i+j])),'actual frame');}else if(mode!=='outline')ok(a[i+3]===f[i+3],'source alpha');}
  ok(eq(f,copy)&&eq(g,other),'input unchanged');
 }
}
const glyphs=[{path:[[0,0],[3,0],[3,1]],start:0,end:.5},{path:[[0,0],[0,0],[0,4]],start:.5,end:1}],copy=JSON.stringify(glyphs);
for(const mode of artModes.F62)for(const t of [0,.125,.25,.5,.75,1,23])for(const beat of [0,.5,1]){
 const q=textGeometry(mode,glyphs,t,{beat}),r=textGeometry(mode,glyphs,t,{beat});ok(eq(q,r)&&q!==r,'seek');
 for(let i=0;i<q.length;i++){const o=q[i];ok([o.alpha,o.highlight,o.shine,o.x,o.y,o.rotation,o.scale].every(Number.isFinite),'finite');ok(o.alpha>=0&&o.alpha<=1&&o.highlight>=0&&o.highlight<=1,'range');if(mode==='extrude')ok(o.back.length===glyphs[i].path.length&&o.edges.length===o.back.length,'extrusion');if(mode==='draw'&&t>=1)ok(eq(o.path,glyphs[i].path),'complete stroke');if(mode==='bounce'&&beat===0)ok(o.y===0&&o.scale===1,'silence');}
 q[0].path[0][0]=99;ok(JSON.stringify(glyphs)===copy,'no source mutation');
}
ok(eq(textGeometry('draw',glyphs,.25)[0].path,[[0,0],[2,0]]),'arc length drawing');
ok(textGeometry('karaoke',glyphs,.25)[0].highlight===.5&&textGeometry('karaoke',glyphs,.25)[1].highlight===0,'timed highlight');
for(const f of [()=>illustrate('frames',new Uint8ClampedArray(4),1,1,0,{frames:[new Uint8ClampedArray(8)]}),()=>textGeometry('draw',[{path:[[NaN,0]]}],0),()=>textGeometry('draw',[{path:[[,0]]}],0),()=>textGeometry('draw',glyphs,0,{start:1,end:0}),()=>textGeometry('shine',Array(1),0)]){let caught=false;try{f();}catch(e){caught=e instanceof RangeError;}ok(caught,'bad input');}
console.log('Art kit: '+n+' assertions PASS');
