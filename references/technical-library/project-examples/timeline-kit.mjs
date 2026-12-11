// Standalone vector timeline, animation layering and loops.
const finite=x=>typeof x==='number'&&Number.isFinite(x),vec=(v,n)=>Array.isArray(v)&&v.length===n&&Array.from(v).every(finite);
export function compileTimeline(keys,{loop=false,interpolation='linear'}={}){
 if(!Array.isArray(keys)||keys.length<2||keys.length>4096||typeof loop!=='boolean'||!['step','linear','smooth'].includes(interpolation))throw RangeError('timeline');
 const n=keys[0]?.value?.length;if(!Number.isInteger(n)||n<1||n>256)throw RangeError('channels');
 const frames=Array.from(keys,(k,i)=>{if(!k||!finite(k.time)||Math.abs(k.time)>1e6||!vec(k.value,n)||(i&&!(k.time>keys[i-1].time)))throw RangeError('key');return {time:k.time,value:k.value.slice()};});
 const start=frames[0].time,end=frames.at(-1).time,duration=end-start;
 return Object.freeze({start,end,duration,channels:n,sample(t){
  if(!finite(t)||Math.abs(t)>1e12)throw RangeError('time');
  if(loop&&(t<start||t>=end)){const offset=(t-start)%duration;t=start+(offset<0?offset+duration:offset);}
  if(t<=start)return frames[0].value.slice();if(t>=end)return frames.at(-1).value.slice();
  let lo=0,hi=frames.length-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(frames[mid].time<=t)lo=mid;else hi=mid;}
  const a=frames[lo],b=frames[hi];let u=(t-a.time)/(b.time-a.time);if(interpolation==='step')u=0;else if(interpolation==='smooth')u=u*u*(3-2*u);
  return a.value.map((v,i)=>{const x=v*(1-u)+b.value[i]*u;if(!finite(x))throw RangeError('sample overflow');return x;});
 }});
}
export function layerPose(base,layers){
 if(!Array.isArray(base)||base.length<1||base.length>256||!vec(base,base.length)||!Array.isArray(layers)||layers.length>64)throw RangeError('pose');
 const n=base.length,out=base.slice();
 for(const l of layers){if(!l||!vec(l.value,n)||!finite(l.weight)||l.weight<0||l.weight>1||!['override','additive'].includes(l.mode)||l.mask!==undefined&&(!vec(l.mask,n)||l.mask.some(v=>v<0||v>1))||l.mode==='additive'&&!vec(l.reference,n))throw RangeError('layer');
  for(let i=0;i<n;i++){const w=l.weight*(l.mask?.[i]??1);if(w===0)continue;out[i]=l.mode==='override'?out[i]*(1-w)+l.value[i]*w:out[i]+(l.value[i]-l.reference[i])*w;if(!finite(out[i]))throw RangeError('pose overflow');}
 }return out;
}
