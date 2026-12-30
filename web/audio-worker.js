/* Offline deterministic analysis: log bands, onsets, envelope and signed waveform. */
const N=2048, H=400, SR=24000, B=64;
// Exact order statistic: partition only the range containing the requested
// sample. Three-way partition handles repeated values and silence efficiently.
// Bound the worst case with a native typed-array sort fallback.
function selectPercentile(values,k){
 let lo=0,hi=values.length-1,budget=2*Math.ceil(Math.log2(values.length+1));
 while(lo<hi){
  if(budget--<=0){values.subarray(lo,hi+1).sort();return values[k];}
  const a=values[lo],b=values[(lo+hi)>>>1],c=values[hi];
  const pivot=Math.max(Math.min(a,b),Math.min(Math.max(a,b),c));
  let left=lo,i=lo,right=hi;
  while(i<=right){
   const v=values[i];
   if(v<pivot){values[i++]=values[left];values[left++]=v;}
   else if(v>pivot){values[i]=values[right];values[right--]=v;}
   else i++;
  }
  if(k<left)hi=left-1;else if(k>right)lo=right+1;else return values[k];
 }
 return values[lo];
}
// One deterministic sample per stratum. A fixed stride can lock onto
// the same rhythmic phase for an entire long recording. Mix the stratum
// index and bound its offset, including the final partial stratum.
function normalizationSampleFrame(n,stride,index){
 const start=index*stride,width=Math.min(stride,n-start);
 if(width<=1)return start;
 let hash=(index+1)>>>0;
 hash=Math.imul(hash^(hash>>>16),0x7feb352d);
 hash=Math.imul(hash^(hash>>>15),0x846ca68b);
 hash=(hash^(hash>>>16))>>>0;
 return start+hash%width;
}
// Reuse one typed buffer for the exact sampled 96th percentile.
function normalizationLevels(raw,n,stride,diskSamples){
 const count=Math.ceil(n/stride),scratch=new Float32Array(count),levels=new Float64Array(B+6);
 const indices=diskSamples?null:Uint32Array.from({length:count},(_,i)=>normalizationSampleFrame(n,stride,i));
 for(let j=0;j<B+6;j++){
  const floor=j<B?.012:.0002,k=Math.min(count-1,Math.floor(count*.96));
  let below=0;
  for(let i=0;i<count;i++){
   const v=diskSamples?diskSamples[i*(B+6)+j]:raw[indices[i]*(B+7)+j];
   scratch[i]=v;if(scratch[i]<=floor)below++;
  }
  levels[j]=below>k?floor:Math.max(floor,selectPercentile(scratch,k)||0);
 }
 return levels;
}
// Silence-heavy recordings should not drive the 96th percentile of
// visual levels down to the noise floor. Preserve the original onset/beat
// normalization; adapt only the displayed bands, groups and RMS.
function visualNormalizationLevels(raw,n,stride,diskSamples,norms){
 const count=Math.ceil(n/stride),source=diskSamples||raw,active=[];
 for(let i=0;i<count;i++){
  const off=diskSamples?i*(B+6):normalizationSampleFrame(n,stride,i)*(B+7);
  if(source[off+B+4]>=.0001)active.push(off);
 }
 // Smoothly retain the established reference for ordinary recordings.
 const weight=Math.max(0,Math.min(1,(.5-active.length/count)*4));
 if(active.length<12||!weight)return norms;
 const scratch=new Float32Array(active.length),levels=norms.slice(),k=Math.min(active.length-1,Math.floor(active.length*.96));
 for(let j=0;j<B+5;j++){
  for(let i=0;i<active.length;i++)scratch[i]=source[active[i]+j];
  const reference=Math.max(norms[j],selectPercentile(scratch,k));
  levels[j]=norms[j]+(reference-norms[j])*weight;
 }
 return levels;
}
const waveOffsets=Int16Array.from({length:64},(_,j)=>-400+Math.round(j*800/63));
const reversed=Uint16Array.from({length:N},(_,i)=>{let v=0;for(let bit=N>>1;bit;bit>>=1){v=(v<<1)|(i&1);i>>=1;}return v;});
// Bit-reversal swaps are identical for every FFT window.
const fftSwaps=Uint16Array.from(Array.from(reversed,(j,i)=>i<j?[i,j]:[]).flat());
const twiddles=[];for(let len=2;len<=N;len*=2){let angle=-2*Math.PI/len,wr0=Math.cos(angle),wi0=Math.sin(angle),wr=1,wi=0,rs=new Float64Array(len/2),is=new Float64Array(len/2);for(let j=0;j<len/2;j++){rs[j]=wr;is[j]=wi;let z=wr*wr0-wi*wi0;wi=wr*wi0+wi*wr0;wr=z;}twiddles.push([len,rs,is]);}
function fft(re,im){
 for(let k=0;k<fftSwaps.length;k+=2){const i=fftSwaps[k],j=fftSwaps[k+1];let r=re[i],v=im[i];re[i]=re[j];im[i]=im[j];re[j]=r;im[j]=v;}
 for(let stage=0;stage<twiddles.length;stage++){
  const [len,rs,is]=twiddles[stage],half=rs.length;
  for(let i=0;i<N;i+=len)for(let j=0;j<half;j++){
   let p=i+j,q=p+half,ur=re[p],ui=im[p],wr=rs[j],wi=is[j],vr=re[q]*wr-im[q]*wi,vi=re[q]*wi+im[q]*wr;
   re[p]=ur+vr;im[p]=ui+vi;re[q]=ur-vr;im[q]=ui-vi;
  }
 }
}
function tempoTracker(){
 const counts=new Uint32Array(455),pairs=new Uint32Array(91),triples=new Uint32Array(91),quadruples=new Uint32Array(91),mixedPairs=new Uint32Array(39),mixedTriples=new Uint32Array(58),mixedFour=new Uint32Array(77),evenPairs=new Uint32Array(39),evenTriples=new Uint32Array(58),shortFour=new Int32Array(4),shortRun=new Int32Array(3),recent=new Int32Array(4);
 let previous=-1,previousGap=0,olderGap=0,total=0,pairTotal=0,tripleTotal=0,quadTotal=0,history=0,shortPending=0,shortCount=0,fourCount=0;
 return {
  pause(){previous=-1;previousGap=0;olderGap=0;history=0;shortPending=0;shortCount=0;fourCount=0;},
  push(frame){if(!Number.isInteger(frame)||frame<0||frame<=previous)return;if(previous>=0){const gap=frame-previous;total++;if(gap>=20&&gap<counts.length)counts[gap]++;
    if(previousGap){pairTotal++;const combined=previousGap+gap;
     if(Math.min(gap,previousGap)>=9&&Math.min(gap,previousGap)<20&&Math.abs(gap-previousGap)>=4&&combined>=20&&combined<=90)pairs[combined]++;
    }
    // Pair only disjoint short gaps. A directly measured full beat cannot
    // be counted again as part of a subdivision.
    if(gap>=9&&gap<20){
     if(shortPending){const difference=Math.abs(gap-shortPending);if(difference>=4)mixedPairs[gap+shortPending]++;else if(difference<=2)evenPairs[gap+shortPending]++;shortPending=0;}
     else shortPending=gap;
    }else shortPending=0;
    if(gap>=9&&gap<20){
     shortRun[shortCount++]=gap;
     if(shortCount===3){
      const [x,y,z]=shortRun,lo=Math.min(x,y,z),hi=Math.max(x,y,z);
      if(hi-lo>=5&&Math.abs(x-y)>=2&&Math.abs(x-z)>=2&&Math.abs(y-z)>=2)mixedTriples[x+y+z]++;
      else if(hi-lo<=2)evenTriples[x+y+z]++;
      shortCount=0;
     }
    }else shortCount=0;
    if(gap>=9&&gap<20){
     shortFour[fourCount++]=gap;
     if(fourCount===4){
      const v=Array.from(shortFour).sort((a,b)=>a-b);
      if(v[3]-v[0]>=6&&v.every((x,i)=>!i||x-v[i-1]>=2))mixedFour[v[0]+v[1]+v[2]+v[3]]++;
      fourCount=0;
     }
    }else fourCount=0;
    if(olderGap&&previousGap){
     tripleTotal++;
     const combined=olderGap+previousGap+gap,lo=Math.min(olderGap,previousGap,gap),hi=Math.max(olderGap,previousGap,gap);
     // Three unequal subdivisions, all shorter than a directly estimated beat.
     if(lo>=9&&hi<20&&hi-lo>=5&&Math.abs(gap-previousGap)>=2&&Math.abs(gap-olderGap)>=2&&Math.abs(previousGap-olderGap)>=2)triples[combined]++;
    }
    // Only recognize a four-part motif when each measured interval repeats
    // its counterpart one cycle later; equal subdivisions remain ambiguous.
    const slot=history%4,prior=recent[slot];recent[slot]=gap;
    if(history>=4){quadTotal++;
     if(gap>=9&&gap<20&&Math.abs(gap-prior)<=1){const sorted=Array.from(recent).sort((a,b)=>a-b);
      if(sorted[0]>=9&&sorted[3]<20&&sorted[3]-sorted[0]>=6&&sorted.every((v,i)=>i===0||v-sorted[i-1]>=2))quadruples[sorted.reduce((a,b)=>a+b,0)]++;
     }
    }
    history++;olderGap=previousGap;previousGap=gap;}previous=frame;},
  result(){if(total<6)return null;let best=0,center=0;
   for(let i=20;i<=90;i++){let score=0;for(let j=Math.max(20,i-2);j<=Math.min(90,i+2);j++)score+=counts[j];if(score>best){best=score;center=i;}}
   // Retain the regular estimator; recover missed accents only with a dominant direct period.
   if(best/total>=.65){let sum=0;for(let j=Math.max(20,center-2);j<=Math.min(90,center+2);j++)sum+=j*counts[j];
    const periodFrames=sum/best;return {bpm:Math.round(36000/periodFrames)/10,confidence:best/total,periodFrames};}
   let candidate=null;
   for(let p=20;p<=90;p++){let direct=0,missed=0,sum=0;
    for(let j=Math.max(20,p-2);j<=Math.min(90,p+2);j++){direct+=counts[j];sum+=j*counts[j];}
    for(let j=2*p-4;j<=2*p+4;j++){missed+=counts[j];sum+=j*.5*counts[j];}
    if(direct<4||direct/total<.5||(direct+missed)/total<.75||!missed)continue;
    const score=direct+.65*missed,periodFrames=sum/(direct+missed);
    if(!candidate||score>candidate.score||(score===candidate.score&&Math.abs(p-periodFrames)<candidate.error))candidate={score,error:Math.abs(p-periodFrames),periodFrames};
   }
   if(candidate){const {periodFrames,score}=candidate;
    return {bpm:Math.round(36000/periodFrames)/10,confidence:score/total,periodFrames};}
   let sparse=null;
   for(let p=20;p<=90;p++){
    let direct=0,twice=0,thrice=0,sum=0;
    for(let j=Math.max(20,p-2);j<=Math.min(90,p+2);j++){direct+=counts[j];sum+=j*counts[j];}
    for(let j=2*p-4;j<=2*p+4;j++){twice+=counts[j];sum+=j*.5*counts[j];}
    for(let j=3*p-4;j<=3*p+4;j++){thrice+=counts[j];sum+=j/3*counts[j];}
    if(direct<4||direct/total<.5||thrice<2||(direct+twice+thrice)/total<.85)continue;
    const periodFrames=sum/(direct+twice+thrice),score=direct+.65*twice+.45*thrice;
    if(!sparse||score>sparse.score||(score===sparse.score&&Math.abs(p-periodFrames)<sparse.error))sparse={score,periodFrames,error:Math.abs(p-periodFrames)};
   }
   if(sparse)return {bpm:Math.round(36000/sparse.periodFrames)/10,confidence:sparse.score/total,periodFrames:sparse.periodFrames};
   // Recover four-period gaps only with strong direct evidence.
   let extended=null;
   for(let p=20;p<=90;p++){
    let direct=0,twice=0,thrice=0,four=0,sum=0;
    for(let j=Math.max(20,p-2);j<=Math.min(90,p+2);j++){direct+=counts[j];sum+=j*counts[j];}
    for(let j=2*p-4;j<=2*p+4;j++){twice+=counts[j];sum+=j*.5*counts[j];}
    for(let j=3*p-4;j<=3*p+4;j++){thrice+=counts[j];sum+=j/3*counts[j];}
    for(let j=4*p-4;j<=4*p+4;j++){four+=counts[j];sum+=j*.25*counts[j];}
    if(direct<6||direct/total<.6||four<2||(direct+twice+thrice+four)/total<.9)continue;
    const score=direct+.65*twice+.45*thrice+.35*four,periodFrames=sum/(direct+twice+thrice+four);
    if(!extended||score>extended.score||(score===extended.score&&Math.abs(p-periodFrames)<extended.error))extended={score,periodFrames,error:Math.abs(p-periodFrames)};
   }
   if(extended)return {bpm:Math.round(36000/extended.periodFrames)/10,confidence:extended.score/total,periodFrames:extended.periodFrames};
   // Very sparse accents: a five-beat gap is accepted only alongside
   // at least six directly measured beats and two such gaps.
   let longGap=null;
   for(let p=20;p<=90;p++){
    let direct=0,count=0,sum=0,score=0,five=0;
    for(let multiple=1;multiple<=5;multiple++){
     const lo=multiple===1?Math.max(20,p-2):multiple*p-4;
     const hi=multiple===1?Math.min(90,p+2):multiple*p+4;
     let hits=0;
     for(let j=lo;j<=hi;j++){hits+=counts[j];sum+=j/multiple*counts[j];}
     if(multiple===1)direct=hits;
     if(multiple===5)five=hits;
     count+=hits;score+=hits*[1,.65,.45,.35,.25][multiple-1];
    }
    if(direct<6||direct/total<.6||five<2||count/total<.9)continue;
    const periodFrames=sum/count,error=Math.abs(p-periodFrames);
    if(!longGap||score>longGap.score||(score===longGap.score&&error<longGap.error))longGap={score,periodFrames,error};
   }
   if(longGap)return {bpm:Math.round(36000/longGap.periodFrames)/10,confidence:longGap.score/total,periodFrames:longGap.periodFrames};
   // Elastic live pulse: keep strict estimators first and reject alternating clusters.
   let elastic=null;
   if(total>=8)for(let p=24;p<=90;p++){
    let count=0,sum=0,left=0,right=0,core=0,occupied=0;
    for(let j=p-4;j<=p+4;j++){
     const n=counts[j];count+=n;sum+=j*n;if(n)occupied++;
     if(j<p)left+=n;else if(j>p)right+=n;
     if(Math.abs(j-p)<=2)core+=n;
    }
    if(count/total<.85||left<2||right<2||core<2||occupied<5||count-core<3)continue;
    const periodFrames=sum/count,score=core+.85*(count-core);
    if(Math.abs(periodFrames-p)>1.5)continue;
    if(!elastic||score>elastic.score||(score===elastic.score&&Math.abs(p-periodFrames)<elastic.error))
     elastic={periodFrames,score,error:Math.abs(p-periodFrames)};
   }
   if(elastic)return {bpm:Math.round(36000/elastic.periodFrames)/10,confidence:elastic.score/total,periodFrames:elastic.periodFrames};
   // Unequal, repeating short/long subdivisions can hide the underlying period.
   // Only accept the combined period when adjacent pairs agree overwhelmingly.
   let paired=0,pairedSum=0;
   for(let p=20;p<=90;p++){
    let count=0,sum=0;for(let j=Math.max(20,p-2);j<=Math.min(90,p+2);j++){count+=pairs[j];sum+=j*pairs[j];}
    if(count>paired){paired=count;pairedSum=sum;}
   }
   if(pairTotal>=6&&paired/pairTotal>=.85){
    const periodFrames=pairedSum/paired;
    return {bpm:Math.round(36000/periodFrames)/10,confidence:.85*paired/pairTotal,periodFrames};
   }
   // Recover a repeating three-part subdivision only after the existing
   // regular and paired estimators fail. Never create additional accents.
   let tripled=0,tripledSum=0;
   if(tripleTotal>=10){
    for(let p=27;p<=57;p++){
     let count=0,sum=0;for(let j=p-1;j<=p+1;j++){count+=triples[j];sum+=j*triples[j];}
     if(count>tripled){tripled=count;tripledSum=sum;}
    }
    if(tripled/tripleTotal>=.9){
     const periodFrames=tripledSum/tripled;
     return {bpm:Math.round(36000/periodFrames)/10,confidence:.85*tripled/tripleTotal,periodFrames};
    }
   }
   if(quadTotal>=12){
    let bestQuad=0,quadSum=0;
    for(let p=36;p<=76;p++){
     let count=0,sum=0;for(let j=p-1;j<=p+1;j++){count+=quadruples[j];sum+=j*quadruples[j];}
     if(count>bestQuad){bestQuad=count;quadSum=sum;}
    }
    if(bestQuad/quadTotal>=.9){
     const periodFrames=quadSum/bestQuad;
     return {bpm:Math.round(36000/periodFrames)/10,confidence:.85*bestQuad/quadTotal,periodFrames};
    }
   }
   // Mixed full and subdivided beats: require both independent kinds of
   // evidence and reject unrelated patterns. No generated beat grid.
   let mixed=null;
   for(let p=22;p<=34;p++){
    let direct=0,split=0,sum=0;
    for(let j=p-2;j<=p+2;j++){direct+=counts[j];split+=mixedPairs[j];sum+=j*(counts[j]+mixedPairs[j]);}
    if(direct<4||direct/total<.25||split<3||(direct+2*split)/total<.9)continue;
    const periodFrames=sum/(direct+split),score=direct+1.6*split,error=Math.abs(p-periodFrames);
    if(!mixed||score>mixed.score||(score===mixed.score&&error<mixed.error))mixed={periodFrames,score,error};
   }
   if(mixed)return {bpm:Math.round(36000/mixed.periodFrames)/10,confidence:mixed.score/total,periodFrames:mixed.periodFrames};
   // Full beats alternating with measured unequal triplets. Count
   // disjoint triples only; a regular estimator always takes priority.
   let mixedThree=null;
   for(let p=29;p<=55;p++){
    let direct=0,split=0,sum=0;
    for(let j=p-2;j<=p+2;j++){direct+=counts[j];split+=mixedTriples[j];sum+=j*(counts[j]+mixedTriples[j]);}
    if(direct<4||direct/total<.25||split<3||(direct+3*split)/total<.95)continue;
    const periodFrames=sum/(direct+split),score=direct+2.4*split,error=Math.abs(p-periodFrames);
    if(!mixedThree||score>mixedThree.score||(score===mixedThree.score&&error<mixedThree.error))mixedThree={periodFrames,score,error};
   }
   if(mixedThree)return {bpm:Math.round(36000/mixedThree.periodFrames)/10,confidence:mixedThree.score/total,periodFrames:mixedThree.periodFrames};
   // Require independently measured full beats and distinct, disjoint
   // four-part subdivisions. Ambiguous equal divisions remain unknown.
   let mixed4=null;
   for(let p=42;p<=64;p++){
    let direct=0,split=0,sum=0;
    for(let j=p-2;j<=p+2;j++){direct+=counts[j];split+=mixedFour[j];sum+=j*(counts[j]+mixedFour[j]);}
    if(direct<5||direct/total<.19||split<4||(direct+4*split)/total<.96)continue;
    const periodFrames=sum/(direct+split),score=direct+3.2*split,error=Math.abs(p-periodFrames);
    if(!mixed4||score>mixed4.score||(score===mixed4.score&&error<mixed4.error))mixed4={periodFrames,score,error};
   }
   if(mixed4)return {bpm:Math.round(36000/mixed4.periodFrames)/10,confidence:mixed4.score/total,periodFrames:mixed4.periodFrames};
   // A live performer can vary the beat length and occasionally omit
   // an accent. Require a broad, populated direct cluster, independently
   // confirmed doubled intervals, and near-total coverage. Never add beats.
   let elasticSparse=null;
   for(let p=24;p<=90;p++){
    let direct=0,missed=0,sum=0,left=0,right=0,core=0,occupied=0;
    for(let j=p-4;j<=p+4;j++){
     const hits=counts[j];direct+=hits;sum+=j*hits;
     if(hits)occupied++;
     if(j<p)left+=hits;else if(j>p)right+=hits;
     if(Math.abs(j-p)<=2)core+=hits;
    }
    for(let j=2*p-8;j<=2*p+8;j++){missed+=counts[j];sum+=j*.5*counts[j];}
    if(direct<8||direct/total<.65||missed<3||(direct+missed)/total<.95||left<2||right<2||core<2||occupied<5||direct-core<3)continue;
    const periodFrames=sum/(direct+missed),score=core+.85*(direct-core)+.65*missed,error=Math.abs(p-periodFrames);
    if(error>1.5)continue;
    if(!elasticSparse||score>elasticSparse.score||(score===elasticSparse.score&&error<elasticSparse.error))elasticSparse={periodFrames,score,error};
   }
   if(elasticSparse)return {bpm:Math.round(36000/elasticSparse.periodFrames)/10,confidence:elasticSparse.score/total,periodFrames:elasticSparse.periodFrames};
   // Uneven direct intervals plus independently measured triple gaps.
   // The previous stricter estimators have priority; never synthesize beats.
   let elasticTriple=null;
   for(let p=24;p<=90;p++){
    let direct=0,twice=0,thrice=0,sum=0,left=0,right=0,core=0,occupied=0;
    for(let j=p-4;j<=p+4;j++){
     const hits=counts[j];direct+=hits;sum+=j*hits;
     if(hits)occupied++;if(j<p)left+=hits;else if(j>p)right+=hits;
     if(Math.abs(j-p)<=2)core+=hits;
    }
    for(let j=2*p-8;j<=2*p+8;j++){twice+=counts[j];sum+=j*.5*counts[j];}
    for(let j=3*p-12;j<=3*p+12;j++){thrice+=counts[j];sum+=j/3*counts[j];}
    if(direct<10||direct/total<.65||thrice<3||(direct+twice+thrice)/total<.96||left<2||right<2||core<2||occupied<5||direct-core<3)continue;
    const periodFrames=sum/(direct+twice+thrice),score=core+.85*(direct-core)+.65*twice+.45*thrice,error=Math.abs(p-periodFrames);
    if(error>1.5)continue;
    if(!elasticTriple||score>elasticTriple.score||(score===elasticTriple.score&&error<elasticTriple.error))elasticTriple={periodFrames,score,error};
   }
   if(elasticTriple)return {bpm:Math.round(36000/elasticTriple.periodFrames)/10,confidence:elasticTriple.score/total,periodFrames:elasticTriple.periodFrames};
   // Longer omissions in a live cadence: retain all earlier estimators.
   // Require independently observed long gaps and a wide direct cluster.
   let elasticLong=null;
   for(let p=24;p<=90;p++){
    let direct=0,totalHits=0,sum=0,score=0,left=0,right=0,core=0,occupied=0,long=0;
    for(let j=p-4;j<=p+4;j++){
     const hits=counts[j];direct+=hits;sum+=j*hits;
     if(hits)occupied++;if(j<p)left+=hits;else if(j>p)right+=hits;
     if(Math.abs(j-p)<=2)core+=hits;
    }
    if(direct<10||direct/total<.65||left<2||right<2||core<2||occupied<5||direct-core<3)continue;
    totalHits=direct;score=core+.85*(direct-core);
    for(let multiple=2;multiple<=5;multiple++){
     let hits=0;
     // Nonoverlapping bins: avoid crediting one gap to two multiples.
     const lo=Math.max(multiple*(p-4),Math.floor((multiple-.5)*p)+1);
     const hi=Math.min(counts.length-1,multiple*(p+4),Math.floor((multiple+.5)*p));
     for(let j=lo;j<=hi;j++){hits+=counts[j];sum+=j/multiple*counts[j];}
     totalHits+=hits;score+=hits*[0,0,.65,.45,.35,.25][multiple];
     if(multiple>=4)long+=hits;
    }
    if(long<3||totalHits/total<.96)continue;
    const periodFrames=sum/totalHits,error=Math.abs(p-periodFrames);
    if(error>1.5)continue;
    if(!elasticLong||score>elasticLong.score||(score===elasticLong.score&&error<elasticLong.error))elasticLong={periodFrames,score,error};
   }
   if(elasticLong)return {bpm:Math.round(36000/elasticLong.periodFrames)/10,confidence:elasticLong.score/total,periodFrames:elasticLong.periodFrames};
   // Equal subdivisions alone are ambiguous. Accept pairs or triplets
   // only with independent full beats; retain four-part ambiguity.
   let even=null;
   for(const [parts,hist] of [[2,evenPairs],[3,evenTriples]]){
    for(let p=Math.max(20,parts*9);p<=parts*19;p++){
     let direct=0,split=0,sum=0;
     for(let j=p-2;j<=p+2;j++){
      const d=j>=20?counts[j]:0,v=hist[j]||0;
      direct+=d;split+=v;sum+=j*(d+v);
     }
     if(direct<6||split<4||direct/total<.18||(direct+parts*split)/total<.95)continue;
     const periodFrames=sum/(direct+split),score=direct+.8*parts*split,error=Math.abs(p-periodFrames);
     if(periodFrames<20||periodFrames>90)continue;
     if(!even||score>even.score||(score===even.score&&error<even.error))even={periodFrames,score,error};
    }
   }
   return even?{bpm:Math.round(36000/even.periodFrames)/10,confidence:even.score/total,periodFrames:even.periodFrames}:null;
  }
 };
}
// Local tempo is estimated from actual detected accents, never a generated beat grid.
// Fit a local accelerando/ritardando only from ordered measured full beats.
// Bounded per-section storage; no fabricated beats or silent-gap bridging.
function tempoTrendTracker(){
 const points=[];let invalid=false,ended=false;
 return {
  push(previous,frame){
   // Once a measured passage has ended, new accents in the same section
   // belong to a different passage. Keep the conservative tempo fallback.
   if(ended){invalid=true;return;}
   // Frame zero can be the initial sound onset, not the first musical beat.
   if(previous<=0)return;
   const gap=frame-previous;
   if(gap<20||gap>90||points.length>=64){invalid=true;return;}
   points.push([(previous+frame)/2,gap]);
  },
  pause(){if(points.length)ended=true;},
  // A single abrupt change inside a section is not a linear trend.
  // Require two sustained, directly measured, tightly clustered passages.
  change(){
   if(invalid||points.length<14)return null;
   let best=null;
   for(let split=7;split<=points.length-7;split++){
    const left=points.slice(0,split),right=points.slice(split);
    if(left.at(-1)[0]-left[0][0]<180||right.at(-1)[0]-right[0][0]<180)continue;
    const mean=a=>a.reduce((sum,p)=>sum+p[1],0)/a.length;
    const before=mean(left),after=mean(right);
    if(Math.abs(before-after)<8||Math.max(before,after)/Math.min(before,after)<1.2)continue;
    if(left.some(p=>Math.abs(p[1]-before)>2)||right.some(p=>Math.abs(p[1]-after)>2))continue;
    const error=left.reduce((sum,p)=>sum+(p[1]-before)**2,0)+right.reduce((sum,p)=>sum+(p[1]-after)**2,0);
    if(!best||error<best.error)best={error,before,after,frame:Math.round((left.at(-1)[0]+right[0][0])/2)};
   }
   if(!best)return null;
   const {before,after,frame}=best;
   // The average is a compatibility summary, not the local tempo.
   const periodFrames=points.reduce((sum,p)=>sum+p[1],0)/points.length;
   return {bpm:Math.round(36000/periodFrames)/10,confidence:1,periodFrames,change:{frame,beforePeriodFrames:before,afterPeriodFrames:after}};
  },
  // Multiple abrupt changes: at most four independently supported
  // passages. Search only bounded, measured interval groups, never a beat grid.
  sequence(minimum=3,allowTransition=false){
   const count=points.length;
   if(invalid||count<7*minimum)return null;
   const groups=Array.from({length:count},()=>[]);
   for(let start=0;start<=count-7;start++){
    let sum=0,squares=0,lo=Infinity,hi=-Infinity;
    for(let end=start+1;end<=count;end++){
     const gap=points[end-1][1];sum+=gap;squares+=gap*gap;lo=Math.min(lo,gap);hi=Math.max(hi,gap);
     // No subsequent mean can fit a wider measured range.
     if(hi-lo>4)break;
     const length=end-start,mean=sum/length;
     if(length<7||points[end-1][0]-points[start][0]<180||mean-lo>2||hi-mean>2)continue;
     groups[start].push({start,end,mean,error:Math.max(0,squares-sum*mean)});
    }
   }
   let best=null;
   function search(start,parts,error,limit,transitions=0){
    if(start===count){
     if(parts.length===limit&&(!allowTransition||transitions>0)&&(!best||error<best.error))best={parts:[...parts],error};
     return;
    }
    if(parts.length>=limit||count-start<7*(limit-parts.length)||best&&error>best.error)return;
    const previous=parts.at(-1);
    // One measured interval may straddle a real tempo boundary.
    // Never accept arbitrary outliers or synthesize missing beats.
    for(let skip=0;skip<=(allowTransition&&previous?1:0);skip++){
     if(start+skip>=count)continue;
     for(const group of groups[start+skip]){
      if(previous&&(Math.abs(previous.mean-group.mean)<8||Math.max(previous.mean,group.mean)/Math.min(previous.mean,group.mean)<1.2))continue;
      if(skip){
       const gap=points[start][1],lo=Math.min(previous.mean,group.mean),hi=Math.max(previous.mean,group.mean);
       if(gap<=lo+2||gap>=hi-2)continue;
      }
      parts.push(group);search(group.end,parts,error+group.error+skip*4,limit,transitions+skip);parts.pop();
     }
    }
   }
   for(let limit=minimum;limit<=4&&!best;limit++)search(0,[],0,limit);
   if(!best)return null;
   const changes=best.parts.slice(1).map((group,i)=>{
    const prior=best.parts[i];
    return {frame:Math.round((points[prior.end-1][0]+points[group.start][0])/2),beforePeriodFrames:prior.mean,afterPeriodFrames:group.mean};
   });
   const periodFrames=points.reduce((sum,p)=>sum+p[1],0)/count;
   return {bpm:Math.round(36000/periodFrames)/10,confidence:1,periodFrames,...(changes.length===1?{change:changes[0]}:{changes})};
  },
  result(){
   if(invalid||points.length<12)return null;
   const count=points.length,first=points[0][0],last=points[count-1][0],span=last-first;
   if(span<480)return null;
   let sx=0,sy=0;for(const [frame,gap] of points){sx+=(frame-first)/span;sy+=gap;}
   const mx=sx/count,my=sy/count;let xx=0,xy=0,yy=0;
   for(const [frame,gap] of points){const x=(frame-first)/span-mx,y=gap-my;xx+=x*x;xy+=x*y;yy+=y*y;}
   if(!xx||!yy||xy*xy/(xx*yy)<.9)return null;
   const slope=xy/xx,start=my-slope*mx,end=start+slope;
   if(Math.abs(slope)<8||start<20||start>90||end<20||end>90)return null;
   let close=0;for(const [frame,gap] of points){const error=Math.abs(gap-(start+slope*(frame-first)/span));if(error>4)return null;if(error<=2)close++;}
   if(close/count<.9)return null;
   return {bpm:Math.round(36000/my)/10,confidence:close/count,periodFrames:my,trend:{startFrame:first,endFrame:last,startPeriodFrames:start,endPeriodFrames:end}};
  }
 };
}
function sectionTempoTracker(n){
 const sectionFrames=1200,sectionCount=Math.ceil(n/sectionFrames),sections=[];
 let current=0,tracker=sectionCount>1?tempoTracker():null,trend=tempoTrendTracker(),lastFrame=-1;
 function advance(frame){
  const index=Math.min(sectionCount-1,Math.floor(frame/sectionFrames));
  while(current<index){sections.push(trend.result()||trend.change()||trend.sequence()||trend.sequence(2,true)||tracker.result());tracker=tempoTracker();trend=tempoTrendTracker();current++;}
 }
 return {
  push(frame){
   if(!Number.isInteger(frame)||frame<0||frame<=lastFrame)return;
   const previousSection=current;
   advance(frame);
   // Preserve one measured interval across an adjacent section boundary,
   // never bridge silence or invent an accent.
   if(current===previousSection+1&&lastFrame>=0&&frame-lastFrame<=90)tracker.push(lastFrame);
   if(current===previousSection)trend.push(lastFrame,frame);
   tracker?.push(frame);lastFrame=frame;
  },
  pause(frame){advance(frame);tracker?.pause();trend.pause();lastFrame=-1;},
  result(){
   advance(n-1);
   const last=trend.result()||trend.change()||trend.sequence()||trend.sequence(2,true)||tracker?.result()||null;
   // Keep the global-tempo path for a short track without measured drift.
   if(sectionCount===1&&!last)return null;
   sections.push(last);
   return {sectionFrames,sections};
  }
 };
}
const edges=Array.from({length:B+1},(_,j)=>25*Math.pow(12000/25,j/B)*N/SR);
const bandRanges=Array.from({length:B},(_,j)=>{let a=Math.max(1,Math.floor(edges[j])),b=j===B-1?N/2+1:Math.min(N/2,Math.max(a+1,Math.ceil(edges[j+1])));return [a,b]});
// Adjacent low-frequency bands can resolve to the exact same FFT bins.
// Evaluate each identical range once, preserving the previous peak and rounding.
const bandPlan=(()=>{
 const unique=new Map(),plan=[];
 for(let j=0;j<B;j++){
  const [a,b]=bandRanges[j],key=a+':'+b;
  let cell=unique.get(key);
  if(!cell){cell={a,b,indices:[]};unique.set(key,cell);plan.push(cell);}
  cell.indices.push(j);
 }
 return plan;
})();
function writeBandPeaks(mags,raw,off){
 for(const {a,b,indices} of bandPlan){
  let v=0;for(let k=a;k<b;k++)v=Math.max(v,mags[k]);
  const peak=Math.sqrt(v);for(const j of indices)raw[off+j]=peak;
 }
}
const groupRanges=[[20,60],[60,250],[250,2000],[2000,12000]].map(([lo,hi])=>{let a=Math.max(1,Math.ceil(lo*N/SR)),b=hi===SR/2?N/2+1:Math.min(N/2,Math.max(a+1,Math.ceil(hi*N/SR)));return [a,b]});
const hann=Float64Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(N-1)));
function validatePCM(samples){
 for(let i=0;i<samples.length;i++)if(!Number.isFinite(samples[i]))throw Error('Повреждённые отсчёты аудио');
 return samples;
}
function resampleMono(samples,rate,length){
 const mono=new Float32Array(length),ratio=rate/SR;
 if(Number.isInteger(ratio)&&ratio>=1){
  for(let i=0;i<length;i++){
   const from=i*ratio,to=Math.min(samples.length,from+ratio);
   if(to<=from)continue;
   let sum=0;for(let j=from;j<to;j++)sum+=samples[j]||0;
   mono[i]=sum/(to-from);
  }
 }else if(ratio>=1){
  for(let i=0;i<length;i++){
   const from=i*ratio,to=Math.min(samples.length,(i+1)*ratio);
   if(to<=from)continue;
   let sum=0;
   for(let j=Math.floor(from);j<Math.ceil(to);j++){
    const weight=Math.max(0,Math.min(to,j+1)-Math.max(from,j));
    if(weight)sum+=(samples[j]||0)*weight;
   }
   mono[i]=sum/(to-from);
  }
 }else{
  for(let i=0;i<length;i++){
   const pos=i*ratio,j=Math.floor(pos),fraction=pos-j;
   if(j>=samples.length)continue;
   const a=samples[j]||0,b=j+1<samples.length?(samples[j+1]||0):a;
   mono[i]=a+(b-a)*fraction;
  }
 }
 return mono;
}
// Remove the DC component before measuring audible energy and applying Hann.
// Only actual samples contribute to the mean; zero padding stays zero.
// Full windows avoid per-sample bounds checks; waveform output stays original.
function fillFFTWindow(source,offset,re,im,from=0,to=N){
 let sum=0;for(let i=from;i<to;i++)sum+=source[offset+i]||0;
 const mean=to>from?sum/(to-from):0;
 let rms=0;
 if(from===0&&to===N){
  for(let i=0;i<N;i++){const x=(source[offset+i]||0)-mean;rms+=x*x;re[i]=x*hann[i];im[i]=0;}
 }else{
  re.fill(0);im.fill(0);
  for(let i=from;i<to;i++){const x=(source[offset+i]||0)-mean;rms+=x*x;re[i]=x*hann[i];}
 }
 return rms;
}
// Independent group normalization can amplify tiny FFT leakage into
// a strong visual channel. Fade the weakest relative group energies;
// keep substantial secondary groups, spectrum, RMS and beat logic intact.
// Separate scene-02 camera cues from the visual normalization and broadband
// beat. Read unmodified low-band energy, reject leakage relative to mid/high,
// and keep a small raw history across both direct and disk analysis.
function sunsetAttackTracker(reference){
 const history=new Float32Array(11);let lastCandidate=-100;
 const scale=Math.max(.0002,reference);
 return (frame,sub,bass,mid,high,rms)=>{
  const low=Math.hypot(sub,bass),previous=frame?history[(frame-1)%11]:0;
  let baseline=0;
  for(let j=4;j<=10;j++)if(frame>=j)baseline=Math.max(baseline,history[(frame-j)%11]);
  history[frame%11]=low;
  const rise=low-baseline;
  if(rms<.0001||low<.18*Math.max(mid,high)||low<.18*scale||
     low-previous<.025*scale||rise<Math.max(.12*scale,.18*baseline))return 0;
  const fresh=frame-lastCandidate>4;lastCandidate=frame;
  return fresh?Math.round(255*Math.min(1,.35+.65*rise/scale)):0;
 };
}
function groupPresence(value,peak){
 if(!(peak>0))return 0;
 const q=Math.max(0,Math.min(1,(value/peak-.005)/.035));
 return q*q*(3-2*q);
}
// Derive both sample and frame counts from the actual integer PCM length.
// Multiplying floating-point seconds can add an entire frame at a boundary.
function analysisSampleCount(samples,rate,remote){
 const length=remote?remote.samples:Math.ceil(samples.length*SR/rate);
 if(!Number.isSafeInteger(length)||length<1||length>SR*21600)throw Error('Неверная длительность');
 return length;
}
function* analyse(data){let {samples,rate,duration,remote}=data;if(!Number.isFinite(rate)||rate<8000||!Number.isFinite(duration)||duration<=0||(!remote&&!samples?.length))throw Error('Неверные данные аудио');let length=analysisSampleCount(samples,rate,remote),n=Math.ceil(length/H),mono=samples;if(!remote)validatePCM(samples);if(!remote&&(rate!==SR||samples.length!==length)){mono=resampleMono(samples,rate,length);}let disk=!!remote?.disk,capacity=disk?Math.min(600,n):n,raw=new Float32Array(capacity*(B+7)),wave=new Float32Array(capacity*64),re=new Float64Array(N),im=new Float64Array(N),prev=new Float64Array(N/2);let mags=new Float64Array(N/2+1);
const stride=Math.max(1,Math.ceil(n/12000)),normSamples=disk?new Float32Array(Math.ceil(n/stride)*(B+6)):null;
// The raw upload is awaited before the next block is filled.
const rawPacket=disk?new Float32Array(capacity*135):null;
let normIndex=0,nextNormFrame=disk?normalizationSampleFrame(n,stride,0):-1;
let block=null,base=0;
for(let f=0;f<n;f++){let center=f*H,start=center-N/2,rms=0;if(remote&&(!block||center+N/2>base+block.length&&base+block.length<length)){base=Math.max(0,start);let count=Math.min(240000,length-base);block=validatePCM(yield {start:base,count});if(block.length!==count)throw Error('Неполные аудиоданные');}
const source=remote?block:mono,offset=start-(remote?base:0);
rms=fillFFTWindow(source,offset,re,im,Math.max(0,-start,-offset),Math.min(N,length-start,source.length-offset));
let flux=0;if(rms===0){mags.fill(0);prev.fill(0);}else{fft(re,im);for(let k=1;k<N/2;k++){let v=Math.sqrt(re[k]*re[k]+im[k]*im[k])/N;mags[k]=v;flux+=Math.max(0,v-prev[k]);prev[k]=v;}
// The real Nyquist bin has no conjugate partner. Give it half the
// energy of an ordinary positive-frequency bin; leave onset flux intact.
mags[N/2]=Math.abs(re[N/2])/N*Math.SQRT1_2;}let local=disk?f%600:f,off=local*(B+7);if(rms===0){raw.fill(0,off,off+B+4);}else{writeBandPeaks(mags,raw,off);for(let j=0;j<4;j++){let [a,b]=groupRanges[j],v=0;for(let k=a;k<b;k++)v+=mags[k]*mags[k];raw[off+B+j]=Math.sqrt(v);}}raw[off+B+4]=Math.sqrt(rms/N);raw[off+B+5]=flux;raw[off+B+6]=0;const waveStart=center-(remote?base:0),waveOut=local*64;
if(center>=400&&center+400<length&&waveStart>=400&&waveStart+400<source.length){for(let j=0;j<64;j++)wave[waveOut+j]=source[waveStart+waveOffsets[j]]||0;}
else{for(let j=0;j<64;j++){const p=center+waveOffsets[j];wave[waveOut+j]=p<0||p>=length?0:(source[waveStart+waveOffsets[j]]||0);}}if(disk){if(f===nextNormFrame){normSamples.set(raw.subarray(off,off+B+6),normIndex*(B+6));normIndex++;nextNormFrame=normIndex<Math.ceil(n/stride)?normalizationSampleFrame(n,stride,normIndex):-1;}if(local===capacity-1||f===n-1){const count=local+1,body=rawPacket.subarray(0,count*135);body.set(raw.subarray(0,count*71));body.set(wave.subarray(0,count*64),count*71);yield {action:'write',phase:'raw',start:f-local,count,body};}}if(f%300===0)self.postMessage({progress:f/n*.85});}
let norms=normalizationLevels(raw,n,stride,normSamples);const visualNorms=visualNormalizationLevels(raw,n,stride,normSamples,norms);const tempo=tempoTracker(),localTempo=sectionTempoTracker(n);let smooth=new Float32Array(B+5),lastBeat=-100,beat=0,fluxAvg=0,fluxVar=0,prevBass=0,prevRms=0,quiet=0,localPeak=1,localAvg=0,localVar=0;
let firstBeatFrame=null,normalizationBlock=null,priorGroups=new Float32Array(4),priorEnergy=0;
// One byte per 60 Hz frame (at most 1,296,000 bytes for a six-hour song).
const sunsetAttacks=new Uint8Array(n),sunsetAttack=sunsetAttackTracker(Math.hypot(visualNorms[B],visualNorms[B+1]));
// Keep the established gate on normal recordings; scale it down for
// globally quiet music, above the silence floor, without amplifying PCM.
const beatFloor=Math.max(.00015,Math.min(.001,norms[B+4]*.20));
for(let f=0;f<n;f++){
  let local=disk?f%600:f;if(disk&&local===0){const count=Math.min(600,n-f),body=yield {action:'read',phase:'raw',start:f,count};if(body.length!==count*135)throw Error('Неполный блок анализа');normalizationBlock=validatePCM(body);raw=body.subarray(0,count*71);wave=body.subarray(count*71);}
  let off=local*(B+7),r=raw[off+B+4];
  sunsetAttacks[f]=sunsetAttack(f,raw[off+B],raw[off+B+1],raw[off+B+2],raw[off+B+3],r);
  let bassRaw=Math.min(2,(raw[off+B]/norms[B]+raw[off+B+1]/norms[B+1])/2);
  let rms=Math.min(2,r/norms[B+4]),flux=Math.min(3,raw[off+B+5]/norms[B+5]);
  // A falling sustained note can create positive FFT flux from its
  // trailing edge. Reject that release only when no frequency group has
  // a substantial new rise relative to the preceding strongest group.
  let rise=0,peak=0;
  for(let j=0;j<4;j++){
   const v=raw[off+B+j];rise=Math.max(rise,v-priorGroups[j]);peak=Math.max(peak,priorGroups[j]);priorGroups[j]=v;
  }
  const release=priorEnergy>0&&r<priorEnergy*.94&&rise<peak*.08;
  priorEnergy=r;
  let threshold=Math.max(.22,fluxAvg*1.55,fluxAvg+1.65*Math.sqrt(Math.max(0,fluxVar)));
  // Adapt accent sensitivity to local dynamics without changing the spectrum.
  let localFlux=flux/Math.max(.025,localPeak);
  let localThreshold=Math.max(.22,localAvg*1.8,localAvg+2*Math.sqrt(Math.max(0,localVar)));
  // Require absolute spectral change relative to signal energy, to reject
  // small FFT fluctuations of steady notes after the peak has decayed.
  let localAccent=localFlux>localThreshold&&localFlux-localAvg>.12&&flux>.004&&raw[off+B+5]>r*.04&&f*H+N/2<length;
  let ld=Math.min(3,localFlux)-localAvg;localAvg+=.045*ld;localVar=.955*localVar+.045*ld*ld;
  localPeak=Math.max(flux,localPeak*.94);
  let kick=bassRaw-prevBass>.18&&bassRaw>.25&&rms-prevRms>-.04;
  let accent=flux>threshold&&flux-fluxAvg>.12&&(f*H+N/2<length||rms>prevRms+.025);
  if(r<.0001){quiet++;beat=0;if(quiet===90){tempo.pause();localTempo.pause(f);}}else{quiet=0;if(!release&&(accent||kick||localAccent)&&f-lastBeat>=9&&r>beatFloor){beat=1;lastBeat=f;if(firstBeatFrame===null)firstBeatFrame=f;tempo.push(f);localTempo.push(f);}else beat*=.80;}
  let delta=Math.min(2,flux)-fluxAvg;fluxAvg+=.045*delta;fluxVar=.955*fluxVar+.045*delta*delta;
  prevBass=bassRaw;prevRms=rms;
  if(quiet>=12){if(quiet===12)smooth.fill(0);raw.fill(0,off,off+B+5);}
  else {
   // The visual bands store sqrt(FFT magnitude), so compare squared
   // peaks before independently normalizing each band. Otherwise very
   // small Hann sidelobes appear as strong unrelated frequency bands.
   let bandPeak=0;for(let j=0;j<B;j++)bandPeak=Math.max(bandPeak,raw[off+j]);
   const magnitudePeak=bandPeak*bandPeak,peak=Math.max(raw[off+B],raw[off+B+1],raw[off+B+2],raw[off+B+3]);
   for(let j=0;j<B+5;j++){
    let v=Math.min(1.25,raw[off+j]/visualNorms[j]);
    if(j<B)v*=groupPresence(raw[off+j]*raw[off+j],magnitudePeak);
    else if(j<B+4)v*=groupPresence(raw[off+j],peak);
    if(r<.0001)v=0;
    const a=v>smooth[j]?.65:.16;smooth[j]+=(v-smooth[j])*a;raw[off+j]=Math.min(1,smooth[j]);
   }
  }
  raw[off+B+5]=r<.0001?0:Math.min(1,flux);raw[off+B+6]=beat;
  if(disk&&(local===599||f===n-1)){const count=local+1;yield {action:'write',phase:'normalized',start:f-local,count,body:normalizationBlock};normalizationBlock=null;self.postMessage({progress:.85+.15*(f+1)/n});}
  else if(!disk&&(f%600===599||f===n-1))self.postMessage({progress:.85+.15*(f+1)/n});
}

const estimatedTempo=tempo.result(),tempoSections=localTempo.result();if(disk)self.postMessage({done:true,disk:true,n,stride:B+7,firstBeatFrame,tempo:estimatedTempo,tempoSections,sunsetAttacks},[sunsetAttacks.buffer]);else self.postMessage({done:true,frames:raw,wave,n,stride:B+7,firstBeatFrame,tempo:estimatedTempo,tempoSections,sunsetAttacks},[raw.buffer,wave.buffer,sunsetAttacks.buffer]);}
async function requestAnalysisBlock(remote,{action,phase,start,count,body}){
 const q=new URLSearchParams({id:remote.id,start,count});if(phase)q.set('phase',phase);
 const path=action?'/api/audio/analysis/'+action:'/api/audio/chunk';
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),30000);
 try{
  const r=await fetch(path+'?'+q,{method:'POST',headers:{'X-MVS-Token':remote.token},body,signal:controller.signal});
  if(!r.ok)throw Error('Не удалось обработать блок аудио');
  if(action==='write'){
   const ack=await r.json();if(ack.written!==start+count)throw Error('Блок не сохранён');
   return undefined;
  }
  const b=await r.arrayBuffer();if(b.byteLength!==count*4*(action?135:1))throw Error('Неполные аудиоданные');
  return new Float32Array(b);
 }catch(e){if(controller.signal.aborted)throw Error('Истекло время обработки блока аудио');throw e;}
 finally{clearTimeout(timer);}
}
self.onmessage=({data})=>{try{
 const g=analyse(data);let step=g.next();
 if(data.remote){(async()=>{while(!step.done)step=g.next(await requestAnalysisBlock(data.remote,step.value));})().catch(e=>self.postMessage({error:e.message}));}
 else if(!step.done)throw Error('Неожиданный запрос аудио');
}catch(e){self.postMessage({error:e.message});}};
