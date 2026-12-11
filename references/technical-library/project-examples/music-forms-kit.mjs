// Original reference music geometry. Actual PCM, spectrum, and history; no audio output.
export const musicModes=Object.freeze(['wave','spectrogram','ribbon','radial','tunnel','stereo','bass','grid','relief']);
const TAU=2*Math.PI,finite=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
function vector(v,a,b,n){if(!(Array.isArray(v)||ArrayBuffer.isView(v))||!Number.isSafeInteger(v.length)||v.length<1||v.length>4096||(n!==undefined&&v.length!==n)||!Array.from(v).every(x=>finite(x,a,b)))throw RangeError('signal vector');}
function historyRows(h,s,max){if(!Array.isArray(h)||h.length>max-1)throw RangeError('history budget');for(const row of h)vector(row,0,1,s.length);return [...h,s];}
export function musicGeometry(mode,{pcm,left,right,spectrum,history=[],beat=0,t=0}={}){
 if(!musicModes.includes(mode)||!finite(t,0,1e6)||!finite(beat,0,1))throw RangeError('music options');
 const vertices=[],edges=[],triangles=[],values=[];
 const path=(points,closed=false)=>{const start=vertices.length;vertices.push(...points);for(let j=1;j<points.length;j++)edges.push([start+j-1,start+j]);if(closed&&points.length>2)edges.push([start+points.length-1,start]);};
 const x=(i,n)=>i/Math.max(1,n-1);
 if(mode==='bass'){const r=.12+.2*beat;path(Array.from({length:64},(_,i)=>[.5+r*Math.cos(i*TAU/64),.5+r*Math.sin(i*TAU/64),0]),true);return {vertices,edges,triangles,values:[beat]};}
 if(mode==='wave'||mode==='stereo'){
  const a=mode==='wave'?pcm:left;vector(a,-1,1);if(mode==='stereo')vector(right,-1,1,a.length);
  path(Array.from(a,(v,i)=>[x(i,a.length),(mode==='wave'?.5:.25)+(mode==='wave'?.45:.2)*v,0]));
  if(mode==='stereo')path(Array.from(right,(v,i)=>[x(i,a.length),.75+.2*v,0]));
  return {vertices,edges,triangles,values};
 }
 vector(spectrum,0,1);const n=spectrum.length;
 if(mode==='grid'){for(let i=0;i<n;i++){vertices.push([x(i,n),.5,0]);values.push(spectrum[i]>=.4+.2*Math.sin(t*6-i*.2)?1:0);}}
 if(mode==='radial'){for(let i=0;i<n;i++){const a=i*TAU/n,r=.2+.27*spectrum[i];path([[.5+.2*Math.cos(a),.5+.2*Math.sin(a),0],[.5+r*Math.cos(a),.5+r*Math.sin(a),0]]);}}
 if(mode==='ribbon'){for(let i=0;i<n;i++){const a=.25*spectrum[i];vertices.push([x(i,n),.5-a,0],[x(i,n),.5+a,0]);if(i){let k=2*i;triangles.push(k-2,k-1,k,k,k-1,k+1);edges.push([k-2,k],[k-1,k+1]);}}}
 if(['spectrogram','tunnel','relief'].includes(mode)){
  const rows=historyRows(history,spectrum,mode==='spectrogram'?32:16);
  for(let j=0;j<rows.length;j++){
   const row=rows[j],z=x(j,rows.length);
   if(mode==='tunnel'){path(Array.from(row,(v,i)=>{const a=i*TAU/n,r=.1+.15*v;return [r*Math.cos(a),r*Math.sin(a),z];}),true);}
   else for(let i=0;i<n;i++){vertices.push([x(i,n),z,mode==='relief'?.2*row[i]:0]);values.push(row[i]);if(i)edges.push([j*n+i-1,j*n+i]);}
   if(j)for(let i=0;i<n;i++){let k=j*n+i;edges.push([k-n,k]);if(i&&mode!=='tunnel')triangles.push(k-n-1,k-n,k-1,k-1,k-n,k);}
  }
 }
 return {vertices,edges,triangles,values};
}
