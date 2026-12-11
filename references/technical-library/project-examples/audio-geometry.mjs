// Original SONOMOTION reference examples; no external dependencies or audio modification.
// All input spectra are linear amplitudes; geometry is normalized. Wave samples are [-1,1].
const TAU=2*Math.PI,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,Number.isFinite(x)?x:0)),lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const values=(a,lo=0)=>Array.from(a||[],x=>clamp(x,lo,1));
export function spectrumGeometry(input,kind,history=[]){
 const a=values(input),n=a.length;if(!n)return [];
 return a.map((v,i)=>{const x=(i+.5)/n,angle=kind==='half'?Math.PI+x*Math.PI:x*TAU;
 switch(kind){
 case 'bars':return {x,y0:1,y1:1-v,width:.8/n};
 case 'mirror':return {x,y0:.5-v*.5,y1:.5+v*.5,width:.8/n};
 case 'circle':case 'half':case 'rays':{const inner=kind==='rays'?0:.24,outer=inner+v*(.5-inner);return {x0:.5+inner*Math.cos(angle),y0:.5+inner*Math.sin(angle),x1:.5+outer*Math.cos(angle),y1:.5+outer*Math.sin(angle)};}
 case 'grid':return {column:i,cells:Array.from({length:16},(_,j)=>({row:j,lit:v>=(j+1)/16}))};
 case 'waterfall':return {column:i,levels:[...history.slice(-63).map(row=>clamp(row[i])),v]};
 default:throw Error('Unknown spectrum geometry');
 }});
}
function sample(a,x){if(!a.length)return 0;const q=clamp(x)*(a.length-1),i=Math.floor(q);return lerp(a[i],a[Math.min(i+1,a.length-1)],q-i);}
export function waveGeometry(left,right,kind,history=[]){
 const l=values(left,-1),r=values(right,-1),n=l.length;if(!n)return [];
 if(kind==='surface')return [...history.slice(-31).map(row=>values(row,-1)),l].map((row,j)=>Array.from({length:n},(_,i)=>[i/Math.max(1,n-1),sample(row,i/Math.max(1,n-1)),j/31]));
 return l.map((v,i)=>{const x=i/Math.max(1,n-1),q=sample(r,x);
 switch(kind){
 case 'oscilloscope':return [x,.5+.45*v];
 case 'stereo':return [[x,.25+.22*v],[x,.75+.22*q]];
 case 'ribbon':return [[x,.5+.25*v-.06],[x,.5+.25*v+.06]];
 case 'contour':{const a=i*TAU/n,rad=.32+.12*v;return [.5+rad*Math.cos(a),.5+rad*Math.sin(a)];}
 case 'lissajous':return [.5+.45*v,.5+.45*q];
 default:throw Error('Unknown waveform geometry');
 }});
}
export function beatVisuals(age,strength,seed=0,count=32){
 const a=clamp(strength),t=Math.max(0,Number.isFinite(age)?age:0),fall=Math.exp(-t*9),life=clamp(1-t/.8),impulse=a*fall;
 const n=Math.min(128,Math.max(0,Math.floor(count)||0));
 return {bassScale:1+.14*impulse,ring:{radius:.04+t*.7,opacity:a*life},
 shake:[a*fall*.012*Math.sin(t*95),a*fall*.008*Math.cos(t*117)],
 outline:a*fall,deformation:1+.08*a*Math.sin(t*35)*fall,
 particles:Array.from({length:n},(_,i)=>{const angle=(i+seed*.618)*2.399963229728653,speed=.18+.35*((Math.sin((i+seed)*37.1)*43758.5453)%1+1)%1;return {x:.5+Math.cos(angle)*speed*t,y:.5+Math.sin(angle)*speed*t+.24*t*t,opacity:a*life};})};
}
// Frequency bins are obtained independently for each channel from FFT, not duplicated mono.
export function frequencyVisuals(left,right,sampleRate,fftSize,time=0){
 if(!Number.isFinite(sampleRate)||sampleRate<=0||!Number.isFinite(fftSize)||fftSize<2)throw Error('Invalid FFT parameters');
 const bands=a=>{a=values(a);const mean=(lo,hi)=>{let sum=0,n=0;for(let i=0;i<a.length;i++){const hz=i*sampleRate/fftSize;if(hz>=lo&&hz<hi){sum+=a[i]*a[i];n++;}}return n?Math.sqrt(sum/n):0;};return [mean(20,250),mean(250,4000),mean(4000,16000)];};
 const l=bands(left),r=bands(right),avg=i=>(l[i]+r[i])*.5;
 return {speakerScale:1+.12*avg(0),figureOffset:.08*avg(1),sparkOpacity:avg(2)*(.65+.35*Math.sin(time*29)),left:l,right:r};
}
