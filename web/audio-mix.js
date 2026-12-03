// Recover sustained opposite-phase passages for analysis only. Preserve
// the original mono samples elsewhere, and never change playback/export.
export function mixAnalysisChannels(buffer){
 const count=buffer.numberOfChannels,mono=new Float32Array(buffer.length);
 for(let j=0;j<count;j++){
  const ch=buffer.getChannelData(j);
  for(let i=0;i<mono.length;i++)mono[i]+=ch[i]/count;
 }
 if(count!==2||!mono.length)return mono;
 const left=buffer.getChannelData(0),right=buffer.getChannelData(1);
 const window=Math.max(1,Math.round((buffer.sampleRate||24000)/10));
 const fade=Math.max(1,Math.round(window/10));
 let start=-1,sidePeak=0;
 function finish(end){
  if(start<0)return;
  const whole=start===0&&end===mono.length;
  if((whole||end-start>=3*window)&&sidePeak>.001){
   for(let i=start;i<end;i++){
    const w=whole?1:Math.min(1,start===0?1:(i-start)/fade,end===mono.length?1:(end-1-i)/fade);
    const side=(left[i]-right[i])*.5;
    mono[i]+=w*(side-mono[i]);
   }
  }
  start=-1;sidePeak=0;
 }
 for(let from=0;from<mono.length;from+=window){
  const end=Math.min(mono.length,from+window);
  let quiet=true;
  for(let i=from;i<end;i++)if(Math.abs(mono[i])>.0001){quiet=false;break;}
  if(!quiet){finish(from);continue;}
  if(start<0)start=from;
  for(let i=from;i<end;i++)sidePeak=Math.max(sidePeak,Math.abs((left[i]-right[i])*.5));
 }
 finish(mono.length);
 return mono;
}
