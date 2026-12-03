// Use the existing average except for a nearly silent entire stereo mix
// with a clearly audible side signal. Never change playback/export audio.
export function mixAnalysisChannels(buffer){
 const count=buffer.numberOfChannels,mono=new Float32Array(buffer.length);
 for(let j=0;j<count;j++){
  const ch=buffer.getChannelData(j);
  for(let i=0;i<mono.length;i++)mono[i]+=ch[i]/count;
 }
 if(count!==2||mono.some(v=>Math.abs(v)>.0001))return mono;
 const left=buffer.getChannelData(0),right=buffer.getChannelData(1);
 for(let i=0;i<mono.length;i++){
  if(Math.abs((left[i]-right[i])*.5)>.001){
   for(let k=0;k<mono.length;k++)mono[k]=(left[k]-right[k])*.5;
   break;
  }
 }
 return mono;
}
