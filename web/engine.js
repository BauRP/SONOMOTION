export const APPEARANCE=Symbol('appearance');
export function appearanceFont(id){return id==='bad-script'?'"Bad Script"':id&&id!=='original'&&/^[a-z0-9-]+$/.test(id)?'"SonoFont-'+id+'"':null;}
function textStyle(m,k){return m?.[APPEARANCE]?.text?.[k];}
function withTextField(c,m,k,b,fn,alpha=true){const a=textStyle(m,k);if(!a)return fn(null,1);const opacity=clamp((a.opacity??100)/100);if(!opacity)return;const scale=clamp((a.size??100)/100,.5,2);c.save();try{c.translate(b.x+(a.x??0)*b.w/100,b.y+(a.y??0)*b.h/100);c.scale(scale,scale);c.translate(-b.x,-b.y);if(alpha)c.globalAlpha*=opacity;return fn(appearanceFont(a.font),opacity);}finally{c.restore();}}
function styledCaption(c,m,k,b,passes,value=m[k]){return withTextField(c,m,k,b,font=>sceneCaption(c,value,b,font?passes.map(p=>({...p,font})):passes));}
function combinedCaption(c,m,keys,sep,b,passes){if(!keys.some(k=>textStyle(m,k)))return sceneCaption(c,keys.map(k=>m[k]).filter(Boolean).join(sep),b,passes);const live=keys.filter(k=>m[k]);live.forEach((k,i)=>{const w=b.w/live.length;styledCaption(c,m,k,{...b,w,x:b.x-b.w/2+w*(i+.5)},passes);});}
let activePhotoOpacity=null;
function photoOpacity(img){return activePhotoOpacity?.get(img)??1;}
function drawPhoto(c,img,...args){const opacity=photoOpacity(img);if(opacity===1)return c.drawImage(img,...args);if(!opacity)return;c.save();try{c.globalAlpha*=opacity;c.drawImage(img,...args);}finally{c.restore();}}
function socialShape(w,h){return Math.abs(w/h-1)<.001?'square':Math.abs(w/h-.8)<.001?'social':null;}
/* Canvas scene renderer. Same time-based rendering in preview and export. No external resources. */
export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const TAU=Math.PI*2;
export function rhythmEnvelope(beat,tempo){
 if(!Number.isFinite(beat)||beat<=0)return 0;
 const b=Math.min(1,beat);
 if(!tempo||tempo.confidence<.65||!Number.isFinite(tempo.periodFrames)||tempo.periodFrames<20||tempo.periodFrames>90)return b;
 return Math.pow(b,30/tempo.periodFrames);
}
export const emptySignal=()=>({bands:new Float32Array(64),wave:new Float32Array(64),sub:0,bass:0,mid:0,high:0,energy:0,onset:0,beat:0,rhythm:0});
function measuredTempoAt(tempo,absolute){
 const validChange=c=>c&&[c.frame,c.beforePeriodFrames,c.afterPeriodFrames].every(Number.isFinite)&&c.frame>=0&&c.beforePeriodFrames>=20&&c.beforePeriodFrames<=90&&c.afterPeriodFrames>=20&&c.afterPeriodFrames<=90;
 const changes=tempo?.changes;
 let change=tempo?.change;
 if(Array.isArray(changes)&&changes.length>=2&&changes.length<=3&&changes.every((c,i)=>validChange(c)&&(!i||(c.frame-changes[i-1].frame>=60&&c.beforePeriodFrames===changes[i-1].afterPeriodFrames)))){
  // Before, between and after changes use the appropriate measured period.
  change=changes.find(c=>absolute<=c.frame+30)||changes.at(-1);
 }
 if(validChange(change)){
  // Blend only the envelope's period near the measured boundary.
  const u=clamp((absolute-change.frame+30)/60),v=u*u*(3-2*u);
  const periodFrames=change.beforePeriodFrames+(change.afterPeriodFrames-change.beforePeriodFrames)*v;
  return {...tempo,periodFrames,bpm:Math.round(36000/periodFrames)/10};
 }
 const t=tempo?.trend;
 if(!t||![t.startFrame,t.endFrame,t.startPeriodFrames,t.endPeriodFrames].every(Number.isFinite)||t.endFrame<=t.startFrame||t.startPeriodFrames<20||t.startPeriodFrames>90||t.endPeriodFrames<20||t.endPeriodFrames>90)return tempo;
 const u=clamp((absolute-t.startFrame)/(t.endFrame-t.startFrame));
 const periodFrames=t.startPeriodFrames+(t.endPeriodFrames-t.startPeriodFrames)*u;
 return {...tempo,periodFrames,bpm:Math.round(36000/periodFrames)/10};
}
export function tempoAtFrame(data,frame){
 const local=data.tempoSections;
 if(!local||!Array.isArray(local.sections)||local.sectionFrames!==1200)return data.tempo;
 const index=Math.floor((frame+(data.frameOffset??0))/local.sectionFrames);
 // Uncertain sections deliberately use the observed beat envelope, not a guessed tempo.
 return measuredTempoAt(local.sections[index]??null,frame+(data.frameOffset??0));
}
// Blend two measured envelopes across a section boundary. Do not generate beats.
export function localRhythm(beat,data,frame){
 const local=data.tempoSections,primary=rhythmEnvelope(beat,tempoAtFrame(data,frame));
 if(!local||local.sectionFrames!==1200||!Array.isArray(local.sections)||!beat)return primary;
 const absolute=frame+(data.frameOffset??0),boundary=Math.round(absolute/1200)*1200;
 const index=boundary/1200;
 if(index<1||index>=local.sections.length||Math.abs(absolute-boundary)>=30)return primary;
 const a=rhythmEnvelope(beat,measuredTempoAt(local.sections[index-1],absolute)),b=rhythmEnvelope(beat,measuredTempoAt(local.sections[index],absolute));
 const u=clamp((absolute-boundary+30)/60),v=u*u*(3-2*u);
 return a+(b-a)*v;
}
export function signalAt(data,t){if(!data)return emptySignal();let f=clamp(Math.round(t*60),0,data.n-1),o=f*data.stride,a=data.frames;return {bands:a.subarray(o,o+64),wave:data.wave.subarray(f*64,f*64+64),sub:a[o+64],bass:a[o+65],mid:a[o+66],high:a[o+67],energy:a[o+68],onset:a[o+69],beat:a[o+70],rhythm:localRhythm(a[o+70],data,f)};}
function fx(s,key,fallback=0){return s.fx?.[key]??fallback;}
function rnd(i){let v=Math.sin(i*127.1+311.7)*43758.5453;return v-Math.floor(v);}
function grad(c,x,y,x2,y2,stops){let g=c.createLinearGradient(x,y,x2,y2);for(const [p,v] of stops)g.addColorStop(p,v);return g;}
function radial(c,x,y,r,col){let g=c.createRadialGradient(x,y,0,x,y,Math.max(1,r));g.addColorStop(0,col);g.addColorStop(1,'transparent');return g;}
function rect(c,x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h);}
function circle(c,x,y,r,fill,stroke=null,sw=1){if(r<=0)return;c.beginPath();c.arc(x,y,r,0,TAU);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=sw;c.stroke()}}
function line(c,pts,color,width=1){if(!pts.length)return;c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke()}
function poly(c,pts,col){c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.closePath();c.fillStyle=col;c.fill()}
function glow(c,x,y,r,col){rect(c,x-r,y-r,r*2,r*2,radial(c,x,y,r,col));}
function rounded(c,x,y,w,h,r,fill,stroke){c.beginPath();c.roundRect(x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.stroke()}}
function shade(c,w,h){let g=c.createRadialGradient(w/2,h*.46,h*.13,w/2,h*.46,Math.max(w,h)*.7);g.addColorStop(0,'transparent');g.addColorStop(1,'rgba(0,0,0,.65)');rect(c,0,0,w,h,g)}
let textMeasureCaches=new WeakMap();
let textLayoutCaches=new WeakMap();
export function invalidateTextMetrics(){textMeasureCaches=new WeakMap();textLayoutCaches=new WeakMap();glitchTitleFontEpoch++;}
function fittedSize(c,txt,sz,max,prefix,weight,family){
 let cache=textMeasureCaches.get(c);if(!cache){cache=new Map();textMeasureCaches.set(c,cache);}
 const key=JSON.stringify([txt,sz,max,prefix,weight,family]);
 if(cache.has(key)){const size=cache.get(key);cache.delete(key);cache.set(key,size);return size;}
 let size=sz;c.font=`${prefix}${weight} ${size}px ${family}`;
 if(c.measureText(txt).width>max&&size>10){let lo=10,hi=size;for(let i=0;i<10;i++){let mid=(lo+hi)/2;c.font=`${prefix}${weight} ${mid}px ${family}`;if(c.measureText(txt).width<=max)lo=mid;else hi=mid;}size=lo;}
 cache.set(key,size);if(cache.size>128)cache.delete(cache.keys().next().value);return size;
}
function label(c,txt,x,y,sz,opts={}){if(!txt)return;c.save();try{c.textAlign=opts.align||'center';c.textBaseline='middle';let family=opts.font||'Arial, sans-serif',max=opts.max||1000,weight=opts.weight||'600',prefix=opts.italic?'italic ':'';
 let size=fittedSize(c,txt,sz,max,prefix,weight,family);c.font=`${prefix}${weight} ${size}px ${family}`;
 c.globalAlpha*=opts.alpha??1;if(opts.glow){c.shadowColor=opts.glow;c.shadowBlur=opts.blur||14;}if(opts.outline){c.strokeStyle=opts.color||'#fff';c.lineWidth=opts.width||1.5;c.strokeText(txt,x,y,max)}else{c.fillStyle=opts.color||'#fff';c.fillText(txt,x,y,max)}}finally{c.restore()}}
// Keep combining marks and emoji sequences attached to their base.
const graphemeSegmenter=typeof Intl!=='undefined'&&typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
export function* textClusters(value){
 if(graphemeSegmenter){for(const part of graphemeSegmenter.segment(value))yield part.segment;}
 else yield* Array.from(value);
}
// Fit text in the declared rectangle, with a bounded cache.
export function layoutText(c,value,w,h,maxSize,options={}){
 const txt=String(value),lineHeight=options.lineHeight??1.2,family=options.font||'Arial,sans-serif',weight=options.weight||'600',prefix=options.italic?'italic ':'',wrap=options.wrap!==false;
 let cache=textLayoutCaches.get(c);if(!cache){cache=new Map();textLayoutCaches.set(c,cache);}
 const key=JSON.stringify([txt,w,h,maxSize,lineHeight,family,weight,prefix,wrap,options.ink?c.textAlign:null]);
 if(cache.has(key)){const result=cache.get(key);cache.delete(key);cache.set(key,result);return result;}
 const paragraphs=txt.split(/\r\n|\r|\n/);
 function at(size){
  c.font=prefix+weight+' '+size+'px '+family;
  const lines=[];
  for(const paragraph of paragraphs){
   if(!wrap){lines.push(paragraph);continue;}
   let row='';
   for(const word of paragraph.match(/\s+|\S+/gu)||[]){
    if(c.measureText(row+word).width<=w){row+=word;continue;}
    if(row){lines.push(row);row='';}
    if(c.measureText(word).width<=w){row=word;continue;}
    for(const ch of textClusters(word)){if(row&&c.measureText(row+ch).width>w){lines.push(row);row='';}row+=ch;}
   }
   lines.push(row);
  }
  const step=size*lineHeight;
  if(!options.ink){
   const fits=lines.length*step<=h+1e-7&&lines.every(line=>c.measureText(line).width<=w+1e-7);
   return {lines,size,fits,lineHeight};
  }
  const first=-(lines.length-1)*step/2;
  let fits=lines.length*step<=h+1e-7;
  const ink={lines:[],top:0,bottom:0};
  for(const [i,line] of lines.entries()){
   const metrics=c.measureText(line);
   const left=metrics.actualBoundingBoxLeft||0,right=metrics.actualBoundingBoxRight||0;
   const y=first+i*step;
   ink.lines.push({left,right,advance:metrics.width});
   ink.top=Math.max(ink.top,(metrics.actualBoundingBoxAscent||0)-y);
   ink.bottom=Math.max(ink.bottom,(metrics.actualBoundingBoxDescent||0)+y);
   if(Math.max(metrics.width,left+right)>w+1e-7)fits=false;
  }
  if(ink.top+ink.bottom>h+1e-7)fits=false;
  return {lines,size,fits,lineHeight,ink};
 }
 let result=at(maxSize);
 if(!result.fits){
  let lo=Math.min(maxSize,1),hi=maxSize;result=at(lo);
  // A very small declared region or many explicit lines can require a
  // fractional font size. Keep the text intact instead of clipping lines.
  if(!result.fits){
   hi=lo;
   for(let i=0;i<12&&!result.fits;i++){lo/=2;result=at(lo);}
  }
  if(result.fits){for(let i=0;i<11;i++){const mid=(lo+hi)/2,test=at(mid);if(test.fits){lo=mid;result=test;}else hi=mid;}}
 }
 cache.set(key,result);while(cache.size>24)cache.delete(cache.keys().next().value);
 return result;
}
// Advance width alone does not include italic overhangs or combining marks.
// Keep the existing fast path only when the actual ink fits its region.
function captionInkFits(c,text,w,h,dx=0,dy=0,stroke=0){
 const m=c.measureText(text);
 if(m.width>w)return false;
 const {actualBoundingBoxLeft:l,actualBoundingBoxRight:r,actualBoundingBoxAscent:a,actualBoundingBoxDescent:d}=m;
 if(![l,r,a,d].every(Number.isFinite))return true;
 return dx-l-stroke>=-w/2-1e-7&&dx+r+stroke<=w/2+1e-7&&dy-a-stroke>=-h/2-1e-7&&dy+d+stroke<=h/2+1e-7;
}
function shortCaptionFits(c,text,w,h,size,passes){
 c.textBaseline='middle';
 return passes.every(o=>{
  c.textAlign=o.align||'center';
  c.font=(o.italic?'italic ':'')+(o.weight||'600')+' '+size+'px '+(o.font||'Arial, sans-serif');
  const x=(o.align==='left'?-w/2:o.align==='right'?w/2:0)+(o.dx||0);
  return captionInkFits(c,text,w,h,x,o.dy||0,o.outline?(o.width||1.5)/2:0);
 });
}
function legacyTextFits(c,value,a,w,h,size){
 c.save();try{
  c.textAlign='center';c.textBaseline='middle';
  const family=a.font||'Arial,sans-serif',weight=a.weight||'600',prefix=a.italic?'italic ':'';
  const fitted=fittedSize(c,value,size,w,prefix,weight,family);
  c.font=prefix+weight+' '+fitted+'px '+family;
  return captionInkFits(c,value,w,h);
 }finally{c.restore();}
}
// Built-in captions retain their original one-line appearance when they fit.
// Otherwise use a bounded multiline layout, shared by all colour/glow passes.
export function sceneCaption(c,value,box,passes){
 if(!value)return;
 const text=String(value),{x,y,w,h,size}=box,style=passes[0],font=style.font||'Arial, sans-serif',weight=style.weight||'600',prefix=style.italic?'italic ':'';
 c.save();try{
  c.font=prefix+weight+' '+size+'px '+font;
  if(!box.safeInk&&!/[\r\n]/.test(text)&&size*1.08<=h&&shortCaptionFits(c,text,w,h,size,passes)){
   for(const opts of passes)label(c,text,x+(opts.align==='left'?-w/2:opts.align==='right'?w/2:0)+(opts.dx||0),(box.shortY??y)+(opts.dy||0),size,{...opts,max:w});
   return;
  }
  c.textAlign='center';c.textBaseline='middle';
  const pad=Math.max(box.safeInk?Math.min(w,h)*.045:0,...passes.map(o=>o.outline?(o.width||1.5)/2:0));
  const innerW=Math.max(.001,w-2*pad),innerH=Math.max(.001,h-2*pad);
  const layout=layoutText(c,text,innerW,innerH,Math.min(size,innerH),{font,weight,italic:!!style.italic,lineHeight:1.08,ink:true}),ink=layout.ink;
  c.translate(x,y);c.beginPath();c.rect(-w/2,-h/2,w,h);c.clip();
  c.font=prefix+weight+' '+layout.size+'px '+font;c.textAlign='center';c.textBaseline='middle';
  const step=layout.size*layout.lineHeight,first=-(layout.lines.length-1)*step/2;
  for(const opts of passes){c.save();try{
   c.fillStyle=opts.color||'#fff';c.globalAlpha*=opts.alpha??1;
   if(opts.glow){c.shadowColor=opts.glow;c.shadowBlur=opts.blur||14;}
   c.textAlign=opts.align||'center';
   const anchor=opts.align==='left'?-w/2:opts.align==='right'?w/2:0;
   const offsetY=clamp(opts.dy||0,-h/2+pad+ink.top,h/2-pad-ink.bottom);
   for(let i=0;i<layout.lines.length;i++){
    const {left,right,advance}=ink.lines[i];
    const centerOffset=opts.align==='left'?advance/2:opts.align==='right'?-advance/2:0;
    const px=clamp(anchor+(opts.dx||0)+centerOffset,-w/2+pad+left,w/2-pad-right)-centerOffset;
    const py=first+i*step+offsetY;
    // Social neon captions are already fitted against actual glyph bounds.
    // A second width-limited draw can drop the last word in some Canvas
    // backends at rounding boundaries. Keep the clip, not another fit.
    if(opts.outline){c.strokeStyle=opts.color||'#fff';c.lineWidth=opts.width||1.5;if(box.safeInk)c.strokeText(layout.lines[i],px,py);else c.strokeText(layout.lines[i],px,py,w);}
    else if(box.safeInk)c.fillText(layout.lines[i],px,py);
    else c.fillText(layout.lines[i],px,py,w);
   }
  }finally{c.restore();}}
 }finally{c.restore();}
}
export function haloCaptionBoxes(w,h){
 const q=haloLayout(w,h),{cx,r,artistY,artistSize,trackY,trackSize}=q,gap=trackY-artistY;
 return {artist:{x:cx,y:artistY,w:r*1.74,h:gap*1.10,size:artistSize},
  track:{x:cx,y:trackY,w:r*1.68,h:gap*.72,size:trackSize}};
}
export function miamiCaptionBoxes(w,h,scale=1){
 const q=miamiLayout(w,h),gap=q.trackY-q.artistY;
 const social=!!socialShape(w,h);
 return {artist:{x:w/2,y:q.artistY,w:w*.84,h:gap*(social?1.22:1.10),size:q.artistSize*scale,safeInk:true},
  track:{x:w/2,y:q.trackY,w:w*.82,h:gap*.78,size:q.trackSize,safeInk:true}};
}
export function avatarCaptionBox(w,h){
 return {x:w/2,y:h*(socialShape(w,h)?.755:.74),w:w*.88,h:h*.09,size:Math.min(w,h)*(socialShape(w,h)?.045:.046)};
}
function drawLayerText(c,value,a,w,h,baseSize,color,sig){
 if(!value)return;
 const opts={...a.textLayout,font:a.font||'Arial,sans-serif',weight:a.weight||'600',italic:!!a.italic,ink:true};
 c.save();try{
  const align=opts.align||'center',anchor=align==='left'?-w/2:align==='right'?w/2:0;
  c.textAlign=align;c.textBaseline='middle';
  const layout=layoutText(c,value,w,h,baseSize,opts),ink=layout.ink;
  c.beginPath();c.rect(-w/2,-h/2,w,h);c.clip();
  c.font=(opts.italic?'italic ':'')+opts.weight+' '+layout.size+'px '+opts.font;
  c.fillStyle=color;if(a.glow){c.shadowColor=a.glow;c.shadowBlur=8+sig*15;}
  const step=layout.size*layout.lineHeight,first=-(layout.lines.length-1)*step/2+clamp(0,-h/2+ink.top,h/2-ink.bottom);
  for(let i=0;i<layout.lines.length;i++){
   const {left,right}=ink.lines[i],x=clamp(anchor,-w/2+left,w/2-right),y=first+i*step;
   if(y+step/2>=-h/2&&y-step/2<=h/2)c.fillText(layout.lines[i],x,y,w);
  }
 }finally{c.restore();}
}
function picture(c,img,x,y,w,h,shape='rect',scale=1,fit='cover'){c.save();try{c.beginPath();if(shape==='circle')c.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,TAU);else c.roundRect(x,y,w,h,Math.min(w,h)*.035);c.clip();if(!img||photoOpacity(img)===1)rect(c,x,y,w,h,grad(c,x,y,x+w,y+h,[[0,'#283c63'],[.6,'#713f69'],[1,'#141826']]));let iw0=img?.videoWidth||img?.naturalWidth||img?.width,ih0=img?.videoHeight||img?.naturalHeight||img?.height;if(iw0&&ih0){let s=(fit==='contain'?Math.min(w/iw0,h/ih0):Math.max(w/iw0,h/ih0))*scale;let iw=iw0*s,ih=ih0*s;drawPhoto(c,img,x+(w-iw)/2,y+(h-ih)/2,iw,ih)}else{circle(c,x+w*.5,y+h*.35,w*.12,'#a9bbd9');c.beginPath();c.ellipse(x+w*.5,y+h*.86,w*.27,h*.32,0,0,TAU);c.fillStyle='#a9bbd9';c.fill()}}finally{c.restore()}}
// Legacy v1 bars use the same complete frequency mapping as configured spectra.
function bands(c,s,x,y,w,h,color,mirror=false,n=48){const levels=spectrumLevels(s,{},n,mirror),step=w/n;for(let i=0;i<n;i++){const bh=Math.max(1,levels[i]*h);rect(c,x+i*step,y-bh,Math.max(1,step*.65),mirror?bh*2:bh,color)}}
// Integrate all source bands, even with fewer display bars.
function musicalBands(c,s,x,y,w,h,color,n){
 const levels=spectrumLevels(s,{},n),step=w/n;
 for(let i=0;i<n;i++){const bh=Math.max(1,levels[i]*h);rect(c,x+i*step,y-bh,Math.max(1,step*.65),bh,color);}
}
// Audio decoders may return floating-point PCM beyond full scale.
export function visualWaveSample(s,index){
 const value=Number(s.wave[index]);return Number.isFinite(value)?clamp(value,-1,1):0;
}
function wave(c,s,x,y,w,h,color,mirror=false){
 const pts=Array.from({length:64},(_,i)=>[x+i/63*w,y+visualWaveSample(s,i)*h]);
 c.save();try{c.shadowColor=color;c.shadowBlur=7;line(c,pts,color,2);if(mirror)line(c,pts.map(p=>[p[0],2*y-p[1]]),color,1);}finally{c.restore();}
}
export function musicalParticleLevels(s,n){return spectrumLevels(s,{},n);}
const legacyParticleSeed=i=>[rnd(i+1),rnd(i+44),rnd(i+2),rnd(i+88),rnd(i),rnd(i+9)];
const legacyParticleSeeds=Array.from({length:180},(_,i)=>legacyParticleSeed(i));
function particle(c,s,t,w,h,col,n=50){const alpha=c.globalAlpha,levels=musicalParticleLevels(s,n);try{for(let i=0;i<n;i++){const [rx,vx,ry,vy,a,r]=legacyParticleSeeds[i]||legacyParticleSeed(i);let x=(rx*w+t*(10+25*vx))%w,y=(ry*h-t*(7+15*vy))%h;if(y<0)y+=h;const v=levels[i];c.globalAlpha=alpha*clamp(.15+.55*s.high*a+.25*v);circle(c,x,y,(.8+2*r)*(1+.4*v),col)}}finally{c.globalAlpha=alpha;}}
export function cassettePalmLevels(s){return spectrumLevels(s,{},9);}
function palm(c,x,y,s,angle,t,levels=null){c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);let bend=Math.sin(t*.42+x)*4;c.beginPath();c.moveTo(-8,0);c.quadraticCurveTo(10,-85,bend+22,-170);c.lineTo(bend+28,-170);c.quadraticCurveTo(22,-80,5,0);c.fillStyle='#160e2c';c.fill();c.translate(bend+25,-170);for(let j=0;j<9;j++){c.save();c.rotate(-2.8+j*.59+Math.sin(t*.65+j)*(.035+.035*(levels?.[j]||0)));c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(53,-35,112,5);c.quadraticCurveTo(61,-6,0,0);c.fillStyle='#18102b';c.fill();for(let k=0;k<10;k++){let a=k/10,xx=15+a*80,yy=-13*Math.sin(a*Math.PI);poly(c,[[xx,yy],[xx+12,yy-12-8*Math.sin(a*Math.PI)],[xx+21,yy+3]],'#18102b')}c.restore()}c.restore()}
function sky(c,w,h,t,pink=false){let horizon=h*.63;rect(c,0,0,w,h,grad(c,0,0,0,h,[[0,pink?'#46317c':'#10254b'],[.26,pink?'#a64f9b':'#9c245d'],[.6,'#ff9872'],[.72,'#ef8c6e'],[1,'#3b3158']]));for(let i=0;i<15;i++){let x=(rnd(i+11)*w+t*(1+i%3))%(w+240)-100,y=h*(.08+rnd(i+77)*.32),r=45+rnd(i+111)*100;c.globalAlpha=.35;glow(c,x,y,r,pink?'#ffa7d5':'#ff6c5b')}c.globalAlpha=1;circle(c,w*.68,horizon-28,h*.11,'#ffcc8a');rect(c,0,horizon,w,h-horizon,grad(c,0,horizon,0,h,[[0,'#bc617e'],[.4,'#403756'],[1,'#18192e']]));for(let i=0;i<55;i++){let y=horizon+rnd(i+49)*(h-horizon),x=rnd(i+100)*w,ww=15+rnd(i+7)*100;line(c,[[x,y],[x+ww,y]],i%3?'rgba(255,143,142,.17)':'rgba(255,203,151,.25)',1.5)}return horizon;}
export function cityWindowLevels(s){return spectrumLevels(s,{},24);}
function city(c,w,h,y,s=emptySignal()){
 const levels=cityWindowLevels(s);
 for(let i=0;i<24;i++){let x=i*w/24,bw=w/24+1,bh=25+rnd(i+4)*110;rect(c,x,y-bh,bw,bh,i%2?'#ad6d94':'#8e648e');for(let a=0;a<Math.floor(bw/13);a++)for(let b=0;b<Math.floor(bh/13);b++)if(rnd(i*100+a*17+b)>.4){
  rect(c,x+4+a*13,y-bh+4+b*13,5,7,'#f4c1a4');
  if(levels[i]>0)rect(c,x+4+a*13,y-bh+4+b*13,5,7,`rgba(255,239,210,${.65*levels[i]})`);
 }}
}
export function speakerPulse(s,driver='bass'){
 const bass=clamp(fx(s,'speaker',s.bass));
 if(driver==='high')return clamp(.30*bass+.70*s.high);
 if(driver==='mid')return clamp(.35*bass+.65*s.mid);
 return bass;
}
function speaker(c,x,y,r,s,light='#ec3a91',pulse=speakerPulse(s)){let bounce=1+.065*pulse+.018*s.beat;circle(c,x,y,r,'#070a10','#555763',2);circle(c,x,y,r*.90,grad(c,x-r,y-r,x+r,y+r,[[0,'#49515e'],[.45,'#101118'],[1,'#07080d']]),'#121621',3);circle(c,x,y,r*.72*bounce,grad(c,x-r,y-r,x+r,y+r,[[0,'#55515b'],[.45,'#25252d'],[1,'#121217']]),'#111',2);for(let i=0;i<6;i++)circle(c,x,y,r*(.35+i*.065)*bounce,null,'rgba(255,255,255,.055)',1);circle(c,x,y,r*.30*bounce,grad(c,x-r*.25,y-r*.25,x+r*.25,y+r*.25,[[0,'#5b5d68'],[.35,'#292b36'],[1,'#080910']]),'#53535c',1.5);for(let i=0;i<8;i++){let a=i*TAU/8,xx=x+Math.cos(a)*r*.965,yy=y+Math.sin(a)*r*.965;circle(c,xx,yy,Math.max(1,r*.026),'#90919b','#0a0a11',.8);line(c,[[xx-r*.012,yy],[xx+r*.012,yy]],'#26272f',.8)}if(light){c.save();c.globalAlpha=.15+.50*pulse;c.shadowColor=light;c.shadowBlur=12;circle(c,x,y,r*.93,null,light,2);c.restore();}}
export function sunsetDisplayBars(s,x,y,w,h){
 const step=w/32;
 return Array.from(spectrumLevels(s,{curve:'soft'},32),(v,i)=>({x:x+step*i,y:y-h*v,height:h*v,width:step*.63,color:i<8?'#ffb051':i<16?'#ef6a79':i<24?'#d872fa':'#73c4ff'}));
}
function sunsetDisplay(c,s,x,y,w,h){
 for(const b of sunsetDisplayBars(s,x,y,w,h)){
  rect(c,b.x,y-h,b.width,h,'#181820');
  if(b.height>0){rect(c,b.x,b.y,b.width,b.height,b.color);rect(c,b.x,b.y,b.width,Math.min(1.4,b.height),'#fff3d2');}
 }
 line(c,[[x,y+1],[x+w,y+1]],'#d9a273',.8);
}
function boombox(c,cx,cy,w,h,s,m,imgs,retro=false){let x=cx-w/2,y=cy-h/2;let br=retro?'#b2a18d':'#687482';c.save();c.shadowColor='#000';c.shadowBlur=25;rounded(c,x,y,w,h,10,'#181b26');c.restore();rounded(c,x+3,y+3,w-6,h-6,7,grad(c,x,y,x+w,y+h,[[0,br],[.23,'#343944'],[.5,retro?'#a9a29a':'#333b50'],[1,'#0d111a']]),'#80818a');rounded(c,cx-w*.23,y-h*.16,w*.46,h*.18,6,null,'#929baa');line(c,[[cx+w*.24,y-h*.02],[cx+w*.40,y-h*.16]],'#b7b7c8',2);for(let i=0;i<Math.min(90,Math.floor(w/4));i++){let yy=y+6+(h-12)*i/90;line(c,[[x+8,yy],[x+w-8,yy]],i%3===0?'rgba(255,255,255,.055)':'rgba(0,0,0,.06)',.65)}for(let j of [-1,1]){let xx=cx+j*w*.43;for(let i=0;i<5;i++)line(c,[[xx-w*.026,y+h*(.08+i*.025)],[xx+w*.026,y+h*(.08+i*.025)]],'#25242c',2);circle(c,xx,y+h*.06,h*.014,'#252731','#9f9da6',1)}let r=h*.32;speaker(c,x+w*.23,y+h*.60,r,s,retro?'#de6394':'#d55088');speaker(c,x+w*.77,y+h*.60,r,s,'#7096ef');let dx=cx-w*.24,dy=y+h*.09,dw=w*.48,dh=h*.20;rounded(c,dx,dy,dw,dh,3,'#17151b','#717077');if(retro){label(c,m.artist,dx+9,dy+dh*.33,dh*.26,{align:'left',max:dw-18,color:'#ffc576'});label(c,m.track,dx+9,dy+dh*.67,dh*.20,{align:'left',max:dw-18,color:'#f2a34b'});}else{sunsetDisplay(c,s,dx+8,dy+dh*.88,dw-16,dh*.75);glassSheen(c,dx,dy,dw,dh,.12);}let vx=cx-w*.14,vy=y+h*.34,vw=w*.135,vh=h*.14;for(let j=0;j<2;j++){let xx=vx+j*(vw+5);rect(c,xx,vy,vw,vh,'#da995d');for(let i=0;i<9;i++){let a=Math.PI*.2+i/8*Math.PI*.6;line(c,[[xx+vw*.5+Math.cos(a)*vw*.34,vy+vh*.85-Math.sin(a)*vh*.7],[xx+vw*.5+Math.cos(a)*vw*.42,vy+vh*.85-Math.sin(a)*vh*.84]],'#603a28',1)}let a=Math.PI*(.82-.64*clamp((j?s.mid:s.bass)*.9));line(c,[[xx+vw*.5,vy+vh*.84],[xx+vw*.5+Math.cos(a)*vw*.38,vy+vh*.84-Math.sin(a)*vh*.74]],'#542c24',2)}rounded(c,cx-w*.13,y+h*.53,w*.26,h*.28,3,'#12151c','#62616a');if(imgs.cover)picture(c,imgs.cover,cx-w*.07,y+h*.55,w*.14,h*.24);else{for(let i of [-1,1])circle(c,cx+i*w*.065,y+h*.65,h*.065,'#51515b','#17171b',2);line(c,[[cx-w*.07,y+h*.65],[cx+w*.07,y+h*.65]],'#9c9393',2)}for(let i=0;i<5;i++)circle(c,cx+(i-2)*w*.045,y+h*.91,h*.026,'#656673','#111',2);}
// Procedural atmospheric scattering, no external textures or random frame state.
function atmospheric(c,x,y,r,col,opacity=1,squash=1){
 c.save();c.translate(x,y);c.scale(1,squash);c.globalAlpha=clamp(opacity);c.globalCompositeOperation='screen';glow(c,0,0,r,col);c.restore();
}
export function perspectiveWater(c,w,h,hy,t,col,s){
 const {energy,bass,high}=s,levels=spectrumLevels(s,{},60),depth=h-hy;
 if(depth<=0)return;
 c.save();c.beginPath();c.rect(0,hy,w,depth);c.clip();
 for(let i=0;i<60;i++){
  const f=(i+.7)/60,y=hy+depth*f*f,x=(rnd(i+211)*w+t*(1+3*f))%(w*1.2)-w*.1,len=w*(.012+.12*f)*(.4+.6*rnd(i+39));
  const level=levels[i];
  c.globalAlpha=(.08+.18*f)*(.55+.45*energy)*(.85+.15*high)+.16*level*(.25+.75*f);
  const span=len*(1+.20*bass+.25*level),ripple=.3+f*(2.5*bass+3*level)*Math.sin(t*2.5+i*.7);
  line(c,[[x,y],[x+span*.35,y+ripple],[x+span,y]],col,Math.max(.6,f*2)*(1+.25*level));
 }
 c.restore();
}
// Discrete peak groups preserve short, narrow impulses in the plasma effect.
export function plasmaPeaks(s){
 const peaks=new Float32Array(5);
 for(let k=0;k<64;k++){const j=Math.floor(k*5/64);peaks[j]=Math.max(peaks[j],clamp(Number(s.bands[k])||0));}
 return peaks;
}
export function stageBurstLayout(w,h,j,t,v){
 const u=Math.min(w,h),portrait=w<h;
 let x=w*(.13+j*.185)+Math.sin(t*.56+j*2)*w*.055,y=h*(.39+.15*Math.sin(t*.83+j*1.8));
 let r=u*(.026+v*.145);
 if(portrait){
  const anchors=[[.26,.28],[.74,.28],[.50,.42],[.26,.56],[.74,.56]],a=anchors[j];
  x=w*(a[0]+.025*Math.sin(t*.56+j*2));y=h*(a[1]+.025*Math.sin(t*.83+j*1.8));
  // Keep the moving luminous cores and their fine sparks inside the portrait.
  r=Math.min(r,(Math.min(x,w-x)-u*.015)/1.55);
 }
 return {x,y,r};
}
// Cache static floor coefficients, not rendered frames.
const stageFloor=Array.from({length:240},(_,i)=>[rnd(i+91),rnd(i+123),rnd(i+8),rnd(i+77)]);
export function stageFloorStroke(w,h,hy,i){
 const [f,x0,length,alpha]=stageFloor[i],u=Math.min(w,h),x=x0*w,y=hy+(h-hy)*f*f;
 return {x,y,end:x+u*(.018+.12*f)*length,alpha:.018+.06*alpha,width:.6+f*1.5};
}
export function stageCaptionBoxes(w,h){
 const u=Math.min(w,h),social=socialShape(w,h);
 return {title:{x:w/2,y:h*(social?.49:.50),w:w*.85,h:h*.15,size:Math.min(u*(social?.044:.035),w*.07)},
  subtitle:{x:w/2,y:h*(social?.84:.81),w:w*.83,h:h*.12,size:u*(social?.026:.022)}};
}
// Branch topology is stable across frames; only curvature and reach move.
const plasmaSeeds=Array.from({length:5},(_,j)=>Array.from({length:26},(_,k)=>{
 const n=j*97+k;
 return [rnd(n+17)*TAU,.46+.49*rnd(n+71),rnd(n+113),rnd(n+191),rnd(n+263)];
}));
export function plasmaBranches(j,x,y,r,t){
 return plasmaSeeds[j].map(([a,len,twist,fork,side],k)=>{
  const angle=a+.16*Math.sin(t*.86+k*.53),points=[[x,y]];
  for(let q=1;q<=5;q++){
   const f=q/5,d=r*len*f,b=angle+(twist-.5)*f*1.2+.17*Math.sin(t*2.1+k+q)*f;
   points.push([x+Math.cos(b)*d,y+Math.sin(b)*d*.72]);
  }
  const [bx,by]=points[3],a2=angle+(side>.5?1:-1)*(.38+fork*.72),reach=r*(.14+.16*fork);
  const twig=[[bx,by],[bx+Math.cos(a2)*reach*.53,by+Math.sin(a2)*reach*.38],
   [bx+Math.cos(a2+.22)*reach,by+Math.sin(a2+.22)*reach*.72]];
  return {points,twig,weight:.35+.65*fork};
 });
}
// Measured local bands select each burst; global accents enhance rather than duplicate it.
export function stagePlasmaIntensity(band,accent){
 const v=clamp(band),a=clamp(accent);
 return clamp(v*(.66+.34*a)+.12*a*(.18+.82*v));
}
// Stage 01: measured transient births, finite lifetimes and deterministic pigment advection.
// The lookback spans two analysis blocks at most; no mutable particle state or generated beats.
export const STAGE_HISTORY_FRAMES=108;
export function stageEventsAt(data,t,previous=null){
 if(!data||!data.n)return [];
 const offset=data.frameOffset??0;
 // Use the audio clock, not a rounded future frame or a fixed grouping grid.
 // Fractional age keeps expansion continuous between 60 Hz analysis samples.
 const absolute=Math.round(clamp(offset+t*60,0,offset+data.n-1)*1e6)/1e6;
 const frame=Math.floor(absolute),read=(at,k)=>{
  if(at<0)return 0;
  const block=at>=offset?data:previous;
  if(!block)return 0;
  const i=at-(block.frameOffset??0);
  return i>=0&&i<block.n?clamp(Number(block.frames[i*block.stride+k])||0):0;
 };
 const out=[];
 // Audio analysis already detects and debounces real accents (>=9 frames).
 // Do not suppress the second measured beat merely because both share a cell.
 for(let at=Math.max(0,frame-44);at<=frame;at++){
  const beat=read(at,70);
  if(beat<.94||read(at-1,70)>=.94)continue;
  const energy=read(at,68),onset=read(at,69),bass=read(at,65),high=read(at,67);
  const strength=clamp(.29+.40*onset+.25*bass+.19*energy);
  const count=strength>.60?5:3;
  for(let j=0;j<count;j++){
   const seed=at*17+j*131+23,life=.32+.19*strength+.17*rnd(seed+2),age=(absolute-at)/60;
   if(age>=0&&age<life)out.push({seed,age,life,strength,high});
  }
 }
 return out.slice(-8);
}
const stageColors=['#ff3808','#eaff00','#ff0072','#bb18ff','#009dff','#00ffe4','#65ff00','#ff7900'];
export function stagePigmentPose(event,w,h){
 const {seed,age,life,strength}=event,q=clamp(age/life),u=Math.min(w,h);
 const rawRise=clamp(age/.026),rise=rawRise*rawRise*(3-2*rawRise),decay=Math.pow(1-clamp((q-.20)/.80),1.18);
 const fade=rise*decay,expand=.78+.64*(1-Math.exp(-4.7*q));
 const r=u*(.065+.138*strength)*(.70+.58*rnd(seed+4));
 const a=rnd(seed+5)*TAU,drift=u*(.075+.18*rnd(seed+6))*q;
 const margin=Math.min(w*.25,r*1.05);
 return {q,fade,r,expand,x:margin+(w-2*margin)*rnd(seed+7)+Math.cos(a)*drift,
  y:h*(.065+.86*rnd(seed+8))+Math.sin(a)*drift*.72,
  angle:rnd(seed+9)*TAU+q*.35,color:stageColors[Math.floor(rnd(seed+10)*stageColors.length)]};
}
// Two independently panning and tilting moving heads. Their lens, beam and floor
// footprint are derived from the same direction, not unrelated animated dots.
export function stageLampPose(w,h,t,s,side){
 const u=Math.min(w,h),beat=clamp(s.beat||0),onset=clamp(s.onset||0),energy=clamp(s.energy||0);
 const rawCue=clamp(.72*beat+.48*onset),cue=rawCue*(1+.22*(1-rawCue)),phase=t*(side<0?1.16:.94)+side*1.7;
 const x=w*(.5+side*(.194+.052*Math.sin(t*.68+side))),y=h*(.468+.022*Math.sin(t*.92+side));
 const a=-Math.PI/2+Math.sin(phase)*1.49+Math.sin(phase*.43+side)*.53+side*cue*.24;
 const dx=Math.cos(a),dy=Math.sin(a),length=u*(.47+.25*cue);
 const aimX=x+dx*length,aimY=y+dy*length;
 const footprint=clamp((x+dx*u*(.21+.15*cue))/w,.035,.965)*w;
 return {x,y,angle:a,aimX,aimY,footprint,power:clamp(.045+.88*cue+.08*energy),spread:u*(.12+.13*cue)};
}
// Scene 01 procedural material textures; created once and reused across frames.
// Independent of the audio clock and of all other scene renderers.
const stageTextureCache=new Map();
const STAGE_TEXTURE_BYTES=96*1024*1024;
let stageTextureBytes=0;
export function stageTextureMemory(){return {bytes:stageTextureBytes,limit:STAGE_TEXTURE_BYTES,entries:stageTextureCache.size};}
function stageCanvas(c,w,h){
 let a;
 if(typeof OffscreenCanvas!=='undefined')a=new OffscreenCanvas(w,h);
 else if(typeof document!=='undefined'){a=document.createElement('canvas');a.width=w;a.height=h;}
 else a=new c.canvas.constructor(w,h);
 return a;
}
function stageHash(x,y,seed){let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1442695041);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
function stageNoise(x,y,seed){const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b);const A=stageHash(i,j,seed),B=stageHash(i+1,j,seed),C=stageHash(i,j+1,seed),D=stageHash(i+1,j+1,seed);return (A+(B-A)*u)*(1-v)+(C+(D-C)*u)*v;}
function stageTexture(c,key,w,h,paint){
 if(stageTextureCache.has(key)){const a=stageTextureCache.get(key);stageTextureCache.delete(key);stageTextureCache.set(key,a);return a;}
 const a=stageCanvas(c,w,h),g=a.getContext('2d'),im=g.createImageData(w,h),d=im.data;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)paint(d,(y*w+x)*4,(x+.5)/w,(y+.5)/h);
 g.putImageData(im,0,0);
 const bytes=w*h*4;
 if(bytes<=STAGE_TEXTURE_BYTES){
  stageTextureCache.set(key,a);stageTextureBytes+=bytes;
  while(stageTextureCache.size>256||stageTextureBytes>STAGE_TEXTURE_BYTES){
   const first=stageTextureCache.keys().next().value,old=stageTextureCache.get(first);
   stageTextureBytes-=old.width*old.height*4;stageTextureCache.delete(first);
  }
 }
 return a;
}
// Projected rough wet ground: anisotropic multi-frequency normal/roughness field.
function stageGround(c,kind){return stageTexture(c,'ground:'+kind,kind==='base'?896:320,240,(d,i,x,y)=>{
 const z=1/(.08+y*.92),X=(x-.5)*z,Y=z*2.65;
 const broad=stageNoise(X*13,Y*6,29),mid=stageNoise(X*27,Y*30,71),fine=stageNoise(X*76,Y*116,91);
 const ridge=Math.pow(clamp(.24+.48*broad+.48*mid+.33*fine),3.4);
 const pit=stageNoise(X*54,Y*55,35),grain=stageNoise(X*130,Y*177,19);
 let v;
 if(kind==='base')v=(8+34*broad+20*mid+14*fine)*(1-.58*y)*(1-.60*clamp((.43-pit)*3));
 else {const width=.13+.20*y,fall=Math.exp(-Math.pow((x-.5+(mid-.5)*.032)/width,2)*1.6);v=255*fall*(.16+.84*ridge)*Math.exp(-y*1.35)*Math.min(1,y*21);}
 v=clamp(v+(grain-.5)*5,0,255);d[i]=d[i+1]=d[i+2]=v;d[i+3]=kind==='base'?255*clamp(y*9):255;
});}
export function stageFloorPool(span,power){const p=clamp(power||0);return {span:span*(.60+.12*p),depth:.70+.08*p,alpha:p*.65};}
export function stageFloorLightGrain(l,w,h,hy){const u=Math.min(w,h),p=clamp(l.power||0),depth=h-hy;return Array.from({length:12},(_,i)=>{const f=(i+1)/13;return {x:l.footprint+(rnd(i+2250)-.5)*u*.22*f,y:hy+depth*f,length:u*(.005+.021*f),alpha:.15*p*(1-f)};});}
export function stageFloorVisibility(x,r,w){if(!(r>0&&w>0))return 0;const a=clamp((Math.min(x,w-x)+r)/r);return a*a*(3-2*a);}
export function stagePigmentFloorScatter(p,w,h,hy){const depth=h-hy;if(!(p.fade>0&&depth>0))return [];const x=p.x,z=clamp((hy-p.y)/Math.max(1,hy)),reach=depth*(.15+.55*z),r=p.r*p.expand;return Array.from({length:8},(_,i)=>{const f=(i+.5)/8,cx=x+(i%2?1:-1)*r*f*.36+(p.floorTurn||0)*r*f,rx=r*(.38+.75*f)*(p.floorAspect||1),edge=stageFloorVisibility(cx,rx,w);return {x:cx,y:hy+reach*f,rx,ry:Math.max(.7,depth*(.006+.018*f)),alpha:p.fade*.21*(1-f)*edge,color:p.color};}).filter(q=>q.alpha>0&&q.rx>0);}
function stagePigmentFloorInk(c,poses,w,h,hy){for(const [event,p] of poses){const points=stagePigmentFloorScatter(stageFloorPigmentPose(event,p),w,h,hy);if(!points.length)continue;const color=p.color,rr=parseInt(color.slice(1,3),16),gg=parseInt(color.slice(3,5),16),bb=parseInt(color.slice(5,7),16);const texture=stageTexture(c,'pigment-floor:'+color,96,32,(d,i,x,y)=>{const z=(2*x-1)**2+(2*y-1)**2;d[i]=rr;d[i+1]=gg;d[i+2]=bb;d[i+3]=Math.round(255*Math.max(0,1-z)**2.4);});c.save();for(const q of points){c.globalAlpha=q.alpha;c.drawImage(texture,q.x-q.rx,q.y-q.ry,2*q.rx,2*q.ry);}c.restore();}}
function stageFloorSurface(c,w,h,hy,lamps,poses){
 const u=Math.min(w,h),depth=h-hy;
 c.save();try{
  c.beginPath();c.rect(0,hy,w,depth);c.clip();c.drawImage(stageGround(c,'base'),0,hy,w,depth);
  const pools=[{x:w*.06,power:.88,span:u*.49},{x:w*.94,power:.88,span:u*.49},...lamps.map(l=>({x:l.footprint,power:.10+.90*l.power,span:u*.45}))];
  c.globalCompositeOperation='screen';
  const lightTexture=stageGround(c,'light');for(const v of pools){c.globalAlpha=v.power;c.drawImage(lightTexture,v.x-v.span/2,hy,v.span,depth);const p=stageFloorPool(v.span,v.power);c.globalAlpha=p.alpha;c.drawImage(lightTexture,v.x-p.span/2,hy,p.span,depth*p.depth);}
  c.globalAlpha=1;
   for(const l of lamps){for(const p of stageFloorLightGrain(l,w,h,hy)){if(p.alpha<=0)continue;c.globalAlpha=p.alpha;line(c,[[p.x-p.length,p.y],[p.x+p.length,p.y]],'#e2dfd8',Math.max(.4,u*.001));}}c.globalAlpha=1;
  for(const [,p] of poses){const yy=hy+depth*(.10+.65*clamp((hy-p.y)/hy)),visibility=stageFloorVisibility(p.x,p.r*2.25,w);if(visibility>0)atmospheric(c,p.x,yy,p.r*2.25,p.color+'60',p.fade*.22*visibility,.16);}
  stagePigmentFloorInk(c,poses,w,h,hy);stageFragmentReflectionInk(c,poses,w,h,hy);
  c.globalCompositeOperation='source-over';
  rect(c,0,hy,w,depth,grad(c,0,hy,0,h,[[0,'#101010ee'],[.14,'#10101025'],[.35,'#00000000'],[1,'#00000055']]));
 }finally{c.restore();}
}
// Lens flare and scattering around an independently moving beam axis.
function stageBeam(c,l){
 const {x,y,aimX,aimY,spread,power}=l,dx=aimX-x,dy=aimY-y,len=Math.hypot(dx,dy)||1;
 c.save();try{
  c.translate(x,y);c.rotate(l.angle);c.globalCompositeOperation='screen';
  const beam=stageTexture(c,'beam',256,256,(d,i,x,y)=>{
   const wide=.018+.36*x,axis=(y-.5)/wide;
   const a=Math.exp(-axis*axis*2.5)*Math.pow(1-x,1.6)*clamp(x*35);
   d[i]=d[i+1]=d[i+2]=255;d[i+3]=255*a;
  });
  c.globalAlpha=power;
  c.drawImage(beam,0,-spread*1.9,len*1.22,spread*3.8);
  c.globalAlpha=power*.82;c.scale(1,.70);glow(c,len*.20,0,len*.46,'#ffffffa0');
  c.globalAlpha=power;const u=spread/(.12+.13*clamp((power-.045)/.88));glow(c,0,0,u*.085,'#ffffffd0');glow(c,0,0,u*.025,'#ffffff');
  c.beginPath();c.ellipse(0,0,u*.0045,u*.0065,0,0,TAU);c.fillStyle='#fff';c.fill();
 }finally{c.restore();}
}
// Stage 01: advected granular pigment with finite, fragmented streamers.
// Fixed palette atlas: eight independent shapes, 25 phases each. A bounded
// complete bank replaces the 1600-key LRU, which regenerated textures on beats.
const stageBurstCache=new Map();
const STAGE_PHASES=25,STAGE_ATLAS_COUNT=stageColors.length*STAGE_PHASES;
let stageTextureBuilds=0;
export function stageTextureDiagnostics(){return {built:stageTextureBuilds,cached:stageBurstCache.size,ready:stageBurstCache.size===STAGE_ATLAS_COUNT};}
function stageBurstTexture(c,variant,phase,color){
 variant=stageColors.indexOf(color);
 if(variant<0||!Number.isInteger(phase)||phase<0||phase>=STAGE_PHASES)throw Error('Invalid stage atlas key');
 const key=variant+':'+phase;
 if(stageBurstCache.has(key))return stageBurstCache.get(key);
 const N=384,a=stageCanvas(c,N,N),g=a.getContext('2d'),q=phase/24,seed=1949+variant*173;
 const hot=Math.pow(1-clamp((q-.12)/.30),2),expand=.27+.73*Math.pow(q,.60),R=N*.43;
 g.translate(N/2,N/2);g.globalCompositeOperation='lighter';g.lineCap='round';g.lineJoin='round';
 // A brief overexposed mass, split into irregular lobes rather than a circular ball.
 if(hot>.01){
  for(let j=0;j<12;j++){
   const id=seed+j*197,ang=j*2.399963,rr=R*expand*(.12+.38*rnd(id+3)),x=Math.cos(ang)*rr,y=Math.sin(ang)*rr,rad=R*expand*(.14+.19*rnd(id+5));
   const bloom=g.createRadialGradient(x,y,0,x,y,rad);bloom.addColorStop(0,'#ffffff');bloom.addColorStop(.27,'#ffffff');bloom.addColorStop(.48,color);bloom.addColorStop(1,color+'00');
   g.globalAlpha=hot*.90;g.fillStyle=bloom;g.fillRect(x-rad,y-rad,rad*2,rad*2);
  }
 }
 // Unequal coherent jets, each with a local turbulent flow and independently dying strands.
 for(let j=0;j<13;j++){
  const id=seed+j*197,heading=j*2.399963+(rnd(id+1)-.5)*.8,reach=R*(.28+.65*rnd(id+2))*expand;
  const skew=(rnd(id+3)-.5)*1.5,spread=R*(.08+.16*rnd(id+4))*expand;
  const vx=Math.cos(heading),vy=Math.sin(heading),nx=-vy,ny=vx;
  for(let k=0;k<52;k++){
   const n=id+k*59,ttl=.29+.71*rnd(n+5);if(q>=ttl)continue;
   const s=rnd(n+6),cross=(rnd(n+7)+rnd(n+8)-1)*spread;
   const length=reach*(.23+.90*s),curl=Math.sin(s*6+skew+q*2.2)*spread*.75;
   const slip=(rnd(n+10)-.5)*R*q*.30;
   const x=vx*length+nx*(cross+curl+slip),y=vy*length+ny*(cross+curl+slip);
   const tangent=heading+Math.sin(s*5+skew+q*2.7)*1.18+(rnd(n+11)-.5)*1.2;
   const len=(1.3+9*rnd(n+12))*expand*(1-.53*q),width=(.65+3.1*rnd(n+13))*(1-.68*q);
   const alpha=clamp((.23+.77*rnd(n+14))*Math.pow(1-q/ttl,.72));
   g.strokeStyle=color;g.globalAlpha=alpha*.88;g.lineWidth=width;
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(tangent+.52)*len*.48,y+Math.sin(tangent+.52)*len*.48,x+Math.cos(tangent)*len,y+Math.sin(tangent)*len);g.stroke();
   // Fine discontinuous grains are transported by the same local flow, not a circular contour.
   if(k%3===0){g.globalAlpha=alpha*.75;g.fillStyle=color;g.fillRect(x+nx*len*.7,y+ny*len*.7,Math.max(.65,width*.64),Math.max(.65,width*.64));}
   if(hot>.015&&rnd(n+15)<.72){g.strokeStyle='#ffffff';g.globalAlpha=hot*alpha*.90;g.lineWidth=width*.82;g.stroke();}
  }
 }
 // Separate small ejecta continue outwards after the luminous mass breaks apart.
 for(let k=0;k<160;k++){
  const n=seed+k*113,ttl=.20+.80*rnd(n+21);if(q>=ttl)continue;
  const ang=rnd(n+22)*TAU,rr=R*(.10+.82*rnd(n+23))*expand,x=Math.cos(ang)*rr,y=Math.sin(ang)*rr;
  const width=.5+1.6*rnd(n+24);g.globalAlpha=.65*Math.pow(1-q/ttl,.85);g.fillStyle=k%9===0&&hot>.25?'#fff':color;
  g.fillRect(x,y,width*(1+q*1.6),width);
 }
 // OffscreenCanvas transfer finalizes the texture before playback. The
 // Skia/DOM fallback retains the canvas, with the same deterministic pixels.
 const image=typeof a.transferToImageBitmap==='function'?a.transferToImageBitmap():a;
 stageBurstCache.set(key,image);stageTextureBuilds++;return image;
}
// Explicitly prepare while playback is stopped. Yield between small batches so
// selecting a different preset or closing the application remains responsive.
export async function prepareStageTextures(c,signal){
 if(signal?.aborted)throw Error('Подготовка визуализации отменена');
 if(stageTextureDiagnostics().ready)return;
 for(let variant=0;variant<stageColors.length;variant++){
  for(let phase=0;phase<STAGE_PHASES;phase++){
   if(signal?.aborted)throw Error('Подготовка визуализации отменена');
   stageBurstTexture(c,variant,phase,stageColors[variant]);
   if(phase%2===1)await new Promise(resolve=>setTimeout(resolve,0));
  }
 }
 if(signal?.aborted)throw Error('Подготовка визуализации отменена');
}
export function stageIgnitionLight(high,peak){return .64+.18*clamp(high||0)*clamp(peak||0);}
const stageFragmentSeeds=Array.from({length:32},(_,i)=>({a:rnd(i+845)*TAU,d:.65+.55*rnd(i+934),r:.006+.012*rnd(i+655),j:rnd(i+562)}));
export function stagePigmentFragments(event,pose){const {q,fade,r,expand,angle}=pose;if(!(fade>0)||q>=1)return [];const high=clamp(event.high||0),strength=clamp(event.strength||0),phase=clamp((q-.05)/.95);return stageFragmentSeeds.map(p=>{const a=p.a+angle*.14+phase*.38*(p.j-.5),d=r*expand*p.d*(.85+.28*phase);return {x:Math.cos(a)*d,y:Math.sin(a)*d*.86,r:r*p.r*(1+.3*high),alpha:clamp(fade*(.16+.34*strength)*Math.sin(Math.PI*phase)*( .55+.45*p.j))};});}
export function stageFragmentTrail(p){const d=Math.hypot(p.x,p.y),span=Math.min(d*.24,p.r*4.5),k=d>0?span/d:0;return {x:p.x*(1-k),y:p.y*(1-k),alpha:p.alpha*.42};}
export function stageFragmentMotion(p,event,pose){const q=clamp(pose.q),v=clamp(event.high||0);return {...p,x:p.x*(1+.17*q*v),y:p.y*(1+.12*q*v)+pose.r*.11*q*q,r:p.r*(1-.34*q),alpha:p.alpha*(1-.23*q)};}
export function stageLiveFragments(event,pose){return stagePigmentFragments(event,pose).map(p=>stageFragmentAligned(stageFragmentMotion(p,event,pose),event,pose));}
function stageFragmentInk(c,event,pose,fragments=stageLiveFragments(event,pose)){if(!fragments.length)return;c.save();c.translate(pose.x,pose.y);c.rotate(pose.angle);c.globalCompositeOperation='screen';for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const p of fragments){if(p.alpha<=0||Math.min(2,Math.floor(p.alpha*9))!==bin)continue;c.moveTo(p.x+p.r,p.y);c.arc(p.x,p.y,p.r,0,TAU);sum+=p.alpha;n++;}if(n){c.fillStyle=pose.color;c.globalAlpha=sum/n;c.fill();}}c.strokeStyle=pose.color;c.lineWidth=Math.max(.45,pose.r*.006);for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const p of fragments){if(p.alpha<=0||Math.min(2,Math.floor(p.alpha*9))!==bin)continue;const q=stageFragmentTrail(p);c.moveTo(q.x,q.y);c.lineTo(p.x,p.y);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
export function stagePigmentLobes(event,pose){const {q,fade,r,expand}=pose;if(!(fade>0)||q>=1)return [];const strength=clamp(event.strength||0),high=clamp(event.high||0),a=clamp(fade*Math.sin(Math.PI*q)*strength);return [-1,1].map((side,i)=>({x:side*r*expand*(.31+.42*q),y:r*expand*(i?.20:-.17)*q,scale:.40+.18*q,angle:side*(.16+.38*q),alpha:a*(.27+.12*high)}));}
export function stagePigmentVolumes(event,pose){const {q,fade,r,expand}=pose;if(!(fade>0)||q>=1)return [];const a=clamp(event.strength||0),high=clamp(event.high||0),life=Math.sin(Math.PI*q),seed=event.seed||0;return Array.from({length:4},(_,i)=>{const angle=i*TAU/4+stageHash(seed,i,601)*.55+q*(.6+.7*high),distance=r*expand*(.14+q*(.38+.22*stageHash(seed,i,602))),phase=clamp(q*(.72+.24*stageHash(seed,i,603))+.09*i,0,1)*24;return {x:Math.cos(angle)*distance,y:Math.sin(angle)*distance*.78,angle:angle*.65,scale:.31+.27*q,phase,alpha:fade*life*a*(.13+.10*high)*(1-.10*i)};});}
export function stageAtlasBlend(phase){const p=clamp(phase,0,24),lo=Math.floor(p),hi=Math.min(24,lo+1),mix=p-lo;return {lo,hi,first:1-mix,second:mix};}
function stagePigmentVolumeInk(c,event,pose,size,variant,color){for(const p of stagePigmentVolumes(event,pose)){if(p.alpha<=0)continue;const blend=stageAtlasBlend(p.phase),k=size*p.scale;c.save();c.translate(p.x,p.y);c.rotate(p.angle);c.globalAlpha=p.alpha*blend.first;c.drawImage(stageBurstTexture(c,variant,blend.lo,color),-k/2,-k*.43,k,k*.86);if(blend.second>0){c.globalAlpha=p.alpha*blend.second;c.drawImage(stageBurstTexture(c,variant,blend.hi,color),-k/2,-k*.43,k,k*.86);}c.restore();}}
function stagePigment(c,event,pose){
 const {seed,strength}=event,{q,fade,r,expand,x,y,angle,color}=pose;if(fade<=0||q>=1)return;
 const {lo,hi,first,second}=stageAtlasBlend(q*24),variant=seed%8,size=r*expand*3.25;
 const peak=clamp(1-Math.abs(q-.14)/.14),alpha=clamp(fade*(.82+.48*strength));
 c.save();try{
  c.translate(x,y);c.rotate(angle);const deformation=stagePigmentStretch(event,pose);c.rotate(deformation.turn);c.scale(deformation.x,deformation.y);c.globalCompositeOperation='screen';
  // Only the brief ignition blooms. No persistent halo or complete reflected sprite.
  if(peak>.01){c.globalAlpha=alpha*peak*stageIgnitionLight(event.high,peak);glow(c,0,0,r*1.1,color+'a0');}
  c.globalCompositeOperation='lighter';
  const tex=stageBurstTexture(c,variant,lo,color),next=second>0?stageBurstTexture(c,variant,hi,color):null;
  c.globalAlpha=alpha*first;c.drawImage(tex,-size/2,-size*.43,size,size*.86);
  if(next){c.globalAlpha=alpha*second;c.drawImage(next,-size/2,-size*.43,size,size*.86);}
   stagePigmentVolumeInk(c,event,pose,size,variant,color);
   for(const p of stagePigmentLobes(event,pose)){if(p.alpha<=0)continue;c.save();c.translate(p.x,p.y);c.rotate(p.angle);const k=size*p.scale;c.globalAlpha=p.alpha*first;c.drawImage(tex,-k/2,-k*.43,k,k*.86);if(next){c.globalAlpha=p.alpha*second;c.drawImage(next,-k/2,-k*.43,k,k*.86);}c.restore();}
 }finally{c.restore();}
}
// End stage 01 granular pigment.
// Time and measured musical envelopes drive both editable captions. Silence
// has exactly zero displacement; the lower caption is independently phased.
export function stageCaptionMotion(s,t,u,lower=false){
 const beat=clamp(s.beat||0),onset=clamp(s.onset||0),bass=clamp(s.bass||0),energy=clamp(s.energy||0);
 const a=clamp(.60*beat+.62*onset+.26*bass)*clamp(energy*4),phase=lower?2.13:0;
 return {x:Math.sin(t*39+phase)*u*.0085*a,y:Math.cos(t*47+phase)*u*.0053*a,rotation:Math.sin(t*33+phase)*.015*a,scale:1+.045*a,glow:a};
}
function stageText(c,value,box,s,t,u,lower,customFont=null){
 if(!value)return;
 const move=stageCaptionMotion(s,t,u,lower),text=String(value),size=box.size*(lower?.92:.89);
 c.save();try{
  c.translate(box.x+move.x,box.y+move.y);c.rotate(move.rotation);c.scale(move.scale,move.scale);
  const safeW=box.w*.90,safeH=box.h*.78,weight='400',color=lower?'#c4c4c4':'#f2f2f2';
  c.font=weight+' '+size+'px '+(customFont||'Arial, sans-serif');c.textAlign='left';c.textBaseline='middle';
  const gap=size*(lower?.48:.43),chars=/[\r\n]/.test(text)?[]:Array.from(textClusters(text));
  const advances=chars.map(ch=>c.measureText(ch).width),width=advances.reduce((a,b)=>a+b,0)+Math.max(0,chars.length-1)*gap;
  if(chars.length&&width<=safeW){
   let x=-width/2;c.fillStyle=color;c.shadowColor='#eeeeee';c.shadowBlur=lower?2+move.glow*4:4+move.glow*11;
   for(let i=0;i<chars.length;i++){c.fillText(chars[i],x,0);x+=advances[i]+gap;}
  }else{
   sceneCaption(c,text,{...box,x:0,y:0,w:safeW,h:safeH,size},[{color,weight,font:customFont||'Arial, sans-serif',glow:'#dddddd',blur:3+move.glow*8}]);
  }
 }finally{c.restore();}
}
export function stageWavePoints(s,w,h){const u=Math.min(w,h),wave=Array.from({length:64},(_,i)=>clamp(Number(s.wave?.[i])||0,-1,1));return Array.from({length:127},(_,i)=>{const f=i/126,k=Math.floor(i/2),a=wave[k],b=wave[Math.min(63,k+1)];return [w*(.035+.93*f),h*.50+(i%2?(a+b)*.5:a)*u*.078];});}
const stageDebrisPlan=Array.from({length:72},(_,i)=>{const z=rnd(i+800);return {z,x:rnd(i+500),y:rnd(i+600),width:.55+z*z*2,alpha:.035+.16*z*z};});
export function stageDebrisEdge(x,y,w,h,len){const pad=Math.max(1,len*2),a=clamp(Math.min(x,w-x,y,h-y)/pad);return a*a*(3-2*a);}
export function stageDebrisMotion(z,high){return 1+.22*clamp(high||0)*z;}
export function stageWaveInk(high){return .8+.45*clamp(high||0);}
export function stageAirDust(l,u,t,high){
 const v=clamp(high||0),out=[],dx=l.aimX-l.x,dy=l.aimY-l.y,len=Math.hypot(dx,dy)||1;
 for(let i=0;i<24;i++){const z=((rnd(i+174)+t*(.09+.025*(i%4)))%1+1)%1,spread=l.spread*(.12+.8*z),offset=(rnd(i+731)-.5)*spread,fade=Math.sin(Math.PI*z);out.push({x:l.x+dx*z-dy/len*offset,y:l.y+dy*z+dx/len*offset,r:u*(.0007+.0012*rnd(i+315)),alpha:clamp(l.power*fade*(.12+.52*v))});}return out;
}
export function stageDustCore(p,high){const v=clamp(high||0);return {r:p.r*(.4+.25*v),alpha:p.alpha*.54*v};}
export function stageDustOptics(l,u,t,high){const dx=l.aimX-l.x,dy=l.aimY-l.y,d=Math.hypot(dx,dy)||1,a=clamp(high||0);return stageAirDust(l,u,t,high).filter(p=>p.alpha>=.005).map(p=>{const z=stageDustCore(p,high),len=p.r*(1.6+2.8*a);return {...p,core:z,ex:p.x-dx/d*len,ey:p.y-dy/d*len,trailAlpha:p.alpha*.26*a};});}
function stageBeamDust(c,l,u,t,s){const dust=stageDustOptics(l,u,t,s.high);c.save();c.globalCompositeOperation='screen';for(const kind of [0,1,2]){c.fillStyle=kind===0?'#e9e6df':'#ffffff';c.strokeStyle='#e9e6df';c.lineWidth=Math.max(.35,u*.00065);for(let bin=0;bin<4;bin++){let sum=0,n=0;c.beginPath();for(const p of dust){const a=kind===0?p.alpha:kind===1?p.core.alpha:p.trailAlpha;if(a<=0||Math.min(3,Math.floor(a*4))!==bin)continue;if(kind===2){c.moveTo(p.x,p.y);c.lineTo(p.ex,p.ey);}else{const r=kind===0?p.r:p.core.r;c.moveTo(p.x+r,p.y);c.arc(p.x,p.y,r,0,TAU);}sum+=a;n++;}if(n){c.globalAlpha=sum/n;if(kind===2)c.stroke();else c.fill();}}}c.restore();}
export function stageWaveAccents(points,s){return points.slice(0,-1).map((p,i)=>{const q=points[i+1],v=Math.max(Math.abs(visualWaveSample(s,Math.floor(i/2))),Math.abs(visualWaveSample(s,Math.min(63,Math.ceil((i+1)/2)))));return {p,q,alpha:.48*v};});}
function stageWaveAccentInk(c,points,s,u){const p=stageWaveAccents(points,s);c.save();c.strokeStyle='#ffffff';c.lineWidth=Math.max(.7,u*.0018);for(let bin=0;bin<3;bin++){let n=0,sum=0;c.beginPath();for(const q of p){if(q.alpha<=0||Math.min(2,Math.floor(q.alpha/.48*3))!==bin)continue;c.moveTo(...q.p);c.lineTo(...q.q);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
export function stageWaveLobes(s,w,h,pts=stageWavePoints(s,w,h)){const bands=spectrumLevels(s,{curve:'soft'},64);return pts.slice(0,-1).flatMap((a,i)=>{const b=pts[i+1],k=Math.min(63,Math.floor(i*64/(pts.length-1))),v=bands[k];if(v<=.008)return [];return [{a,b,alpha:.32*v,width:Math.max(.6,Math.min(w,h)*(.0012+.0022*v))}];});}
function stageWaveLobeInk(c,s,w,h,pts){const p=stageWaveLobes(s,w,h,pts);c.save();c.globalCompositeOperation='screen';c.strokeStyle='#c9ddff';for(let i=0;i<4;i++){let n=0,sum=0,width=0;c.beginPath();for(const q of p){if(Math.min(3,Math.floor(q.alpha/.32*4))!==i)continue;c.moveTo(...q.a);c.lineTo(...q.b);n++;sum+=q.alpha;width+=q.width;}if(n){c.globalAlpha=sum/n;c.lineWidth=width/n;c.stroke();}}c.restore();}
export function stageIndependentLamp(w,h,t,s,side){const p=stageLampPose(w,h,t,s,side),bands=spectrumLevels(s,{curve:'soft'},2),v=bands[side<0?0:1];return {...p,power:clamp(p.power+.22*v*(1-p.power)),spread:p.spread*(1+.12*v)};}
function stage(c,w,h,s,t,m,img,p){
 const hy=h*.70,u=Math.min(w,h),light=clamp(fx(s,'lights',s.beat));
 rect(c,0,0,w,h,grad(c,0,0,0,h,[[0,'#0b0b0b'],[.50,'#151515'],[.70,'#101010'],[1,'#080808']]));
 // Broad overhead white haze, black central depth and moving rear heads.
 for(const side of [-1,1]){
  const x=w*(side<0?.02:.98);
  atmospheric(c,x,h*.018,u*.52,'#dddddd9c',.68+.28*light);
  atmospheric(c,x+side*u*.05,h*.19,u*.47,'#b8b8b845',.66);
 }
 const lamps=[stageIndependentLamp(w,h,t,s,-1),stageIndependentLamp(w,h,t,s,1)];
 const strength=clamp(Math.max(s.onset||0,s.beat||0));
 const events=s.stageEvents??(strength>.30&&s.energy>.055?[{seed:23,age:.12,life:.82,strength,high:s.high||0}]:[]);
 const poses=events.map(event=>{const pose=stagePigmentPose(event,w,h);return [event,pose,stageLiveFragments(event,pose)];});
 stageFloorSurface(c,w,h,hy,lamps,poses);
 for(const l of lamps){atmospheric(c,l.x,l.y,u*.16,'#eeeeee65',l.power*.68);stageBeam(c,l);stageBeamFilamentInk(c,l,s,t,l===lamps[0]?-1:1);stageBeamDust(c,l,u,t,s);}
 // In-air debris traverses the full scene; brighter, longer near-camera streaks.
 for(const p of stageDebrisPlan){
  const {z}=p,xx=((p.x*w+t*(3+z*18))%(w+40))-20,yy=(p.y*h+t*(5+z*17))%h;
  const len=u*(.002+.017*z*z)*stageDebrisMotion(z,s.high),a=p.alpha*(1+.45*clamp(s.high||0)*z)*stageDebrisEdge(xx,yy,w,h,len);
  if(a>0)line(c,[[xx,yy],[xx-len*.62,yy-len]],'rgba(205,205,205,'+a+')',p.width);
 }
 // Pigment lighting on the ground is diffuse only; never draw a second cloud there.
 const pts=stageWavePoints(s,w,h);
 const echo=pts.map(([x,y])=>[x,h*.50-(y-h*.50)*.56]);
 line(c,echo,'#bdbdbd36',.8);line(c,pts,'#c8c8c843',1.7);line(c,pts,'#e5e5e583',stageWaveInk(s.high));stageWaveAccentInk(c,pts,s,u);stageWaveLobeInk(c,s,w,h,pts);
 for(const [event,pose,fragments] of poses){stagePigment(c,event,pose);stageFragmentInk(c,event,pose,fragments);}
 const captions=stageCaptionBoxes(w,h);
 withTextField(c,m,'title',captions.title,font=>stageText(c,m.title,captions.title,s,t,u,false,font));
 if(socialShape(w,h))rect(c,0,h*.79,w,h*.12,grad(c,0,h*.79,0,h*.91,[[0,'transparent'],[.48,'#080808a8'],[1,'transparent']]));
 withTextField(c,m,'subtitle',captions.subtitle,font=>stageText(c,m.subtitle,captions.subtitle,s,t,u,true,font));
 // Softer edges than the old global shade, preserving highlights at the sides.
 const v=c.createRadialGradient(w/2,h*.46,u*.25,w/2,h*.46,Math.max(w,h)*.74);
 v.addColorStop(0,'#00000000');v.addColorStop(1,'#00000042');rect(c,0,0,w,h,v);
}
export function sunsetCloudLevels(s){return spectrumLevels(s,{},24);}
const sunsetCloudSeeds=Array.from({length:24},(_,j)=>[rnd(j+5),rnd(j+9),rnd(j+14),rnd(j+151)]);
export function sunsetCloudShape(w,h,j,t){
 const u=Math.min(w,h),[px,py,size,tilt]=sunsetCloudSeeds[j],span=w+u*1.2;
 return {x:((px*span+t*(2+j%3))%span+span)%span-u*.6,y:h*(.055+py*.36),
  rx:u*(.08+size*.19),ry:u*(.015+tilt*.038),tilt};
}
function sunsetCloud(c,w,h,j,t,v){
 const {x,y,rx,ry,tilt}=sunsetCloudShape(w,h,j,t);
 const col=j%3===0?'#dc6446':'#6b304f',rim=j%3===0?'#ffb36b':'#bf5360';
 c.save();c.translate(x,y);
 for(let k=0;k<4;k++){
  const f=k/3,xx=(f-.5)*rx*1.2,yy=-Math.sin(f*Math.PI)*ry*.45;
  c.beginPath();c.ellipse(xx,yy,rx*(.36+.18*rnd(j*13+k)),ry*(.50+.42*rnd(j*17+k)),(tilt-.5)*.18,0,TAU);
  c.fillStyle=grad(c,0,yy-ry,0,yy+ry,[[0,col],[.68,col],[1,rim]]);c.globalAlpha=.66+.20*v;c.fill();
 }
 c.globalAlpha=.14+.22*v;line(c,[[-rx*.75,ry*.27],[-rx*.2,ry*.46],[rx*.37,ry*.39],[rx*.81,ry*.13]],rim,Math.max(.6,ry*.1));
 c.restore();
}
export function sunsetPuddle(w,h,j){
 const u=Math.min(w,h),f=(j+1)/13,y=h*(.73+.25*f),x=w*(.13+.74*rnd(j+711));
 return {x,y,rx:u*(.045+.18*f)*(.6+.4*rnd(j+417)),ry:u*(.004+.013*f)};
}
// Scene 02: original deterministic painted artwork; no reference frames.
const sunsetArtCache=new Map();
function sunsetPath(c,p,color){
 c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i];c.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2);}
 c.lineTo(...p[p.length-1]);c.closePath();c.fillStyle=color;c.fill();
}
function sunsetPaintCloud(c,x,y,rx,ry,seed,top,base,rim){
 const p=[];for(let i=0;i<=48;i++){const a=i/48*TAU,k=.79+.09*rnd(seed+i*13)+.12*Math.sin(a*7+seed)+.06*Math.sin(a*13);p.push([x+Math.cos(a)*rx*k,y+Math.sin(a)*ry*k]);}
 sunsetPath(c,p,grad(c,x,y-ry,x,y+ry,[[0,top],[.59,base],[1,rim]]));
 for(let j=0;j<7;j++){const q=(j-3)/3,xx=x+q*rx*.79,yy=y+ry*(.18+.22*rnd(seed+j+19)),rr=rx*(.15+.13*rnd(seed+j*11)),hh=ry*(.30+.30*rnd(seed+j*7));const a=[];
  for(let i=0;i<=20;i++){const v=i/20*TAU,k=.84+.18*rnd(seed+j*101+i);a.push([xx+Math.cos(v)*rr*k,yy+Math.sin(v)*hh*k]);}
  sunsetPath(c,a,grad(c,xx,yy-hh,xx,yy+hh,[[0,base],[.64,base],[.87,rim],[1,rim]]));
  // Broken warm edge, rather than a continuous smooth oval highlight.
  const edge=a.slice(2,10).map(([px,py],i)=>[px,py-(.4+1.5*rnd(seed+j*7+i))]);line(c,edge,rim+'70',Math.max(.45,hh*.09));}
}
// Curved tapered trunk, individually curved lanceolate leaflets, irregular crown.
function sunsetPalm(c,bx,by,tx,ty,spread,seed,col,detail=true){
 const dx=tx-bx,dy=ty-by,L=Math.hypot(dx,dy),width=Math.max(.85,L*.027),trunk=v=>[bx+dx*(.46*v+.54*v*v),by+dy*v];
 const left=[],right=[];for(let i=0;i<=48;i++){const v=i/48,[x,y]=trunk(v),r=width*(1-.69*v)*(1+.035*Math.sin(i*3));left.push([x-r,y]);right.push([x+r,y]);}
 poly(c,left.concat(right.reverse()),detail?grad(c,bx-width,by,tx+width,ty,[[0,'#151c2a'],[.55,col],[1,'#342538']]):col);
 if(detail){for(let i=1;i<85;i++){const v=i/85,[x,y]=trunk(v),r=width*(1-.69*v);line(c,[[x-r*.9,y+1],[x-r*.15,y-1],[x+r*.85,y-2]],'#9a66772c',Math.max(.4,width*.07));}line(c,left,'#b66c5529',Math.max(.45,width*.09));}
 const angles=[-2.99,-2.57,-2.08,-1.54,-.95,-.38,.17,.83,1.48,2.15,2.66];
 for(let j=0;j<angles.length;j++){
  const a=angles[j]+(rnd(seed+j*7)-.5)*.28,len=spread*(.68+.36*rnd(seed+j*31))*(Math.sin(a)>.55?.72:1),ux=Math.cos(a),uy=Math.sin(a),droop=spread*(.30+.34*rnd(seed+j*53));
  const path=v=>[tx+ux*len*v,ty+uy*len*v-droop*.49*Math.sin(Math.PI*v)+droop*v*v];
  const tone=detail?(j%4===0?'#202637':j%3===0?'#252133':col):col,n=detail?47:17;
  const edge=(v,sign)=>{const p=path(v),q=path(Math.min(1,v+.005)),ang=Math.atan2(q[1]-p[1],q[0]-p[0]),blade=spread*.022*Math.pow(Math.sin(Math.PI*v),.65);return [p[0]-Math.sin(ang)*blade*sign,p[1]+Math.cos(ang)*blade*sign];};
  const e1=[],e2=[];for(let k=0;k<=30;k++){e1.push(edge(k/30,1));e2.push(edge(k/30,-1));}poly(c,e1.concat(e2.reverse()),tone);
  for(let k=1;k<n;k++){
   const v=k/n,[x,y]=path(v),q=path(v+.004),a2=Math.atan2(q[1]-y,q[0]-x),ux=Math.cos(a2),uy=Math.sin(a2),nx=-uy,ny=ux;
   const span=spread*(.30+.055*rnd(seed+j*47+k))*Math.pow(Math.sin(Math.PI*v),.68)*(1-.32*v);
   for(const sign of [-1,1]){const side=sign*(sign*ny<0?.56:1),xx=nx*side,yy=ny*side,tipX=x+ux*span*.62+xx*span*.87,tipY=y+uy*span*.62+yy*span*.87+span*.44,px=x+ux*span*.26+xx*span*.53,py=y+uy*span*.26+yy*span*.53+span*.14,thick=Math.max(.45,spread*.030*(1-.6*v));
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(px-xx*thick,py-yy*thick,tipX,tipY);c.quadraticCurveTo(px+xx*thick+ux*thick,py+yy*thick+uy*thick,x+ux*thick,y+uy*thick);c.fillStyle=tone;c.fill();}
  }
  const p=[];for(let k=0;k<=32;k++)p.push(path(k/32));line(c,p,tone,Math.max(.55,spread*.012));
 }
 circle(c,tx,ty,spread*.045,col);
}
const sunsetTrees=[[15,369,14,155,68,18],[37,394,119,205,65,23],[212,402,308,68,158,33],[309,402,344,248,49,41],[374,402,416,184,77,44],[798,400,715,218,66,52],[847,405,702,-7,165,63],[938,402,870,94,110,75],[1034,403,975,199,74,80],[1076,382,1041,239,39,82],[57,344,60,270,29,93]];
// Scene 02 foreground: a single shallow, irregular, perspective-flattened
// puddle. Cubic shore segments join tangentially; no polygon shards.
export function sunsetPuddleGeometry(w,h,index=0){
 const {reflectionStart}=sunsetDeckLayout(w,h),portrait=w<h;
 const k=Math.max(0,Math.min(2,Math.floor(index))),compact=w/h<1.4;
 const cx=w*[.50,.085,.915][k],rx=w*(k===0?(compact?.225:.235):(compact?.125:.135)),
 top=reflectionStart+h*(k===0?.027:k===1?.052:.041),bottom=h*(k===0?1.035:k===1?.993:.980),depth=bottom-top;
 const map=([x,y])=>[cx+x*rx*(k===2?-1:1),top+y*depth];
 const start=map([-.22,.025]);
 const curves=[
  [[.08,-.015],[.24,.055],[.47,.075]],
  [[.70,.095],[.91,.12],[.96,.25]],
  [[1.01,.38],[.76,.40],[.73,.52]],
  [[.70,.64],[.98,.73],[.90,.86]],
  [[.82,.99],[.49,1.06],[.14,1.04]],
  [[-.21,1.02],[-.51,1.08],[-.76,.93]],
  [[-1.01,.78],[-.75,.67],[-.83,.53]],
  [[-.91,.39],[-1.02,.31],[-.91,.20]],
  [[-.80,.09],[-.52,.065],[-.22,.025]]
 ].map(seg=>seg.map(map));
 return {start,curves,cx,rx,top,bottom,depth,index:k};
}
export function sunsetPools(w,h){return [0,1,2].map(i=>sunsetPuddleGeometry(w,h,i));}
function sunsetPuddlePath(c,p){
 c.beginPath();c.moveTo(...p.start);
 for(const [a,b,d] of p.curves)c.bezierCurveTo(...a,...b,...d);
 c.closePath();
}
const sunsetTreeSprites=new Map();
function sunsetForegroundTrees(portrait){return portrait?sunsetTrees.concat([[382,405,394,71,118,177],[692,402,687,19,132,183]]):sunsetTrees;}
export function sunsetTreeBounds(tree){const [bx,by,tx,ty,spread]=tree,pad=spread*2.25+10;const x=Math.floor(Math.min(bx,tx-pad)-8),y=Math.floor(Math.min(by,ty-pad)-8),right=Math.ceil(Math.max(bx,tx+pad)+8),bottom=Math.ceil(Math.max(by,ty+pad)+8);return {x,y,w:right-x,h:bottom-y};}
export function sunsetTreeMotion(tree,t,level){const v=clamp(level||0),seed=tree[5];return {angle:(.0035+.0045*v)*Math.sin(t*.68+seed*.37),stretch:1+.0025*v*Math.sin(t*.75+seed*.21)};}
function sunsetTreeSprite(c,tree){const seed=tree[5];if(sunsetTreeSprites.has(seed))return sunsetTreeSprites.get(seed);const b=sunsetTreeBounds(tree),scale=1.25,a=stageCanvas(c,Math.ceil(b.w*scale),Math.ceil(b.h*scale)),g=a.getContext('2d');g.scale(a.width/b.w,a.height/b.h);g.translate(-b.x,-b.y);sunsetPalm(g,...tree,seed===33||seed===63?'#172032':'#202030',true);const p={a,...b};sunsetTreeSprites.set(seed,p);return p;}
export function sunsetTreeReflection(tree,t,level){const p=sunsetTreeMotion(tree,t,level);return {x:tree[0],y:tree[1],angle:p.angle,stretch:p.stretch,compression:.27,alpha:.19+.08*clamp(level||0)};}
function sunsetTreeReflectionInk(c,w,h,art,srcW,t,s,portrait){const trees=sunsetForegroundTrees(portrait),levels=spectrumLevels(s,{curve:'soft'},trees.length);c.save();c.scale(w/srcW,h/art.height);c.translate(-(art.width-srcW)/2,0);c.scale(art.width/1080,art.height/606);c.beginPath();c.rect(0,350,1080,47);c.clip();for(let i=0;i<trees.length;i++){const tree=trees[i];if(tree[1]<345||tree[1]>397)continue;const p=sunsetTreeReflection(tree,t,levels[i]),b=sunsetTreeSprite(c,tree);c.save();c.globalAlpha=p.alpha;c.translate(p.x,p.y);c.scale(1,-p.compression);c.rotate(p.angle);c.scale(1,p.stretch);c.translate(-p.x,-p.y);c.drawImage(b.a,b.x,b.y,b.w,b.h);c.restore();}c.restore();}
function sunsetTreeInk(c,w,h,art,srcW,t,s,portrait){const trees=sunsetForegroundTrees(portrait),levels=spectrumLevels(s,{curve:'soft'},trees.length),srcX=(art.width-srcW)/2;c.save();c.scale(w/srcW,h/art.height);c.translate(-srcX,0);c.scale(art.width/1080,art.height/606);for(let i=0;i<trees.length;i++){const tree=trees[i],b=sunsetTreeSprite(c,tree),q=sunsetTreeMotion(tree,t,levels[i]);c.save();c.translate(tree[0],tree[1]);c.rotate(q.angle);c.scale(1,q.stretch);c.translate(-tree[0],-tree[1]);c.drawImage(b.a,b.x,b.y,b.w,b.h);c.restore();}c.restore();}
function sunsetBackground(c,portrait){
 const key=portrait?'portrait':'landscape';if(sunsetArtCache.has(key))return sunsetArtCache.get(key);
 const a=stageCanvas(c,1440,808),g=a.getContext('2d');g.scale(1440/1080,808/606);
 rect(g,0,0,1080,606,grad(g,0,0,0,606,[[0,'#142747'],[.16,'#34304f'],[.34,'#c14f47'],[.48,'#f89226'],[.57,'#ff791b'],[.67,'#ad423d'],[1,'#172339']]));
 for(let i=0;i<44;i++){let x=rnd(412+i*7)*1080,y=rnd(810+i*19)*114;if(rnd(i+19)>.36)circle(g,x,y,.38+1.1*rnd(i+2),'#b6c9d490');}
 // Distant cloud silhouettes are composited independently.
 // Large foreground clouds are now composited separately from the cached panorama.
 // The smaller warm cloud is included in the same animated cloud layer.
 rect(g,0,344,1080,94,grad(g,0,344,0,438,[[0,'#e96b31'],[.29,'#ff8b27'],[.70,'#b34436'],[1,'#4c3248']]));
 for(let i=0;i<340;i++){const v=rnd(231+i*9),x=rnd(823+i*17)*1080,y=346+v*88,len=4+(10+65*v)*rnd(i*71+6);line(g,[[x,y],[x+len,y]],i%3===0?'#ffaf4d6b':'#54293c68',.45+v*1.05);}
 poly(g,[[0,303],[25,312],[52,329],[105,326],[132,338],[153,338],[166,348],[0,350]],'#39263d');
 poly(g,[[0,332],[42,334],[88,328],[125,339],[152,345],[0,354]],'#27263a');
 poly(g,[[738,348],[790,340],[825,328],[850,330],[877,318],[900,325],[930,310],[950,311],[978,295],[1008,307],[1032,290],[1080,279],[1080,358]],'#342437');
 poly(g,[[760,348],[814,345],[869,332],[906,335],[941,326],[992,316],[1044,302],[1080,306],[1080,358]],'#201f32');
 poly(g,[[172,348],[185,339],[194,329],[201,331],[206,341],[219,350]],'#52313d');
 for(let i=0;i<32;i++){const right=i>=7,v=right?(i-7)/24:i/6,x=right?773+v*310:42+v*245,y=right?349-44*v:348-4*Math.sin(v*3.14),height=13+36*rnd(661+i*5),lean=(rnd(i+273)-.5)*19;sunsetPalm(g,x,y,x+lean,y-height,height*.43,801+i,'#493043',false);}
 // Distant palms have narrow, vertically broken reflections at the same roots.
 g.save();g.beginPath();g.rect(0,346,1080,53);g.clip();
 for(let i=0;i<32;i++){const right=i>=7,v=right?(i-7)/24:i/6,x=right?773+v*310:42+v*245,y=right?349-44*v:348-4*Math.sin(v*3.14),height=13+36*rnd(661+i*5),lean=(rnd(i+273)-.5)*19;
  g.save();g.translate(0,y*1.64);g.scale(1,-.64);g.globalAlpha=.36;sunsetPalm(g,x,y,x+lean,y-height,height*.43,801+i,'#493043',false);g.restore();}
 for(let i=0;i<115;i++){const y=347+rnd(i+809)*50,x=rnd(i*19+120)*1080;line(g,[[x,y],[x+4+28*rnd(i+30),y]],i%3?'#d96a3760':'#ffb35a66',.6);}
 g.restore();
 const trees=sunsetForegroundTrees(portrait);
 g.save();g.beginPath();g.rect(0,350,1080,67);g.clip();
 // Foreground palm reflections are composited from the current tree pose, not baked into the panorama.
 g.restore();
 poly(g,[[0,389],[110,396],[228,400],[377,395],[680,395],[861,400],[986,392],[1080,382],[1080,606],[0,606]],'#252332');
 rect(g,0,407,1080,199,grad(g,0,407,0,606,[[0,'#493040'],[.34,'#322936'],[1,'#141b2c']]));
 const rows=[399,412,429,451,481,526,606];for(let j=0;j<rows.length-1;j++){
  const ya=rows[j],yb=rows[j+1],fa=(ya-344)/262,fb=(yb-344)/262;
  for(let i=-12;i<13;i++){const n=i+(j%2)*.49,xa=540+n*fa*166,xb=540+n*fb*166,wa=fa*166,wb=fb*166,seed=1400+j*47+i;
   const p=[[xa+2,ya+1],[xa+wa-2,ya+2+rnd(seed)*3],[xb+wb-3,yb-2],[xb+2,yb-1]];poly(g,p,['#312731','#3a2d37','#292630','#482e37','#252530'][Math.floor(rnd(seed)*5)]);line(g,[p[0],p[1]],'#82524a65',1.2);line(g,[p[0],p[3]],'#0e1725a8',1.4);
   if(rnd(seed+88)>.45)line(g,[[xa+wa*.18,ya+4],[xa+wa*.55,(ya+yb)/2],[xb+wb*.40,yb-3]],'#14192690',.9);
  }
 }
 for(let i=0;i<2;i++){let x=58+i*37,y=366+i*5;poly(g,[[x,y],[x+17,y-3],[x+34,y+20],[x+49,y+19],[x+46,y+23],[x+25,y+23]],'#151c2a');line(g,[[x+5,y],[x-4,y+32],[x+43,y+31],[x+33,y+20]],'#111724',3);}
 for(const [bx,by,tx,ty,spread,seed] of trees){poly(g,[[bx-5,by],[bx+5,by],[bx+(bx<540?83:-78),by+17],[bx+(bx<540?54:-53),by+19]],'#14182475');}
 // Static fine material grain is generated once, never as frame noise.
 g.save();g.globalAlpha=.15;for(let i=0;i<14000;i++){const x=rnd(i*17+290)*1080,y=rnd(i*29+709)*606;rect(g,x,y,.6+rnd(i+8)*1.1,.55,i%2?'#d88371':'#172034');}g.restore();
 sunsetArtCache.set(key,a);return a;
}
export function sunsetDeckLayout(w,h){
 const portrait=w<h,bw=socialShape(w,h)?w*(w===h?.68:.78):portrait?w*.88:w*.36,bh=bw*.49,cy=h*(socialShape(w,h)?.56:portrait?.55:.573);
 return {bw,bh,cy,reflectionStart:cy+bh*.5,reflectionEnd:h*(portrait?.94:.985)};
}
export function sunsetDeckSegments(s){return Array.from(spectrumLevels(s,{curve:'soft'},24),v=>15*v);}
export function sunsetSegmentFill(height){const h=clamp(height,0,15),whole=Math.floor(h);return {whole,part:h-whole};}
export function sunsetFractionalCell(height){const {whole,part}=sunsetSegmentFill(height);return {whole,part,y:82-whole*3.7+2.65*(1-part),height:2.65*part};}
export function sunsetSegmentTip(height){return .42*clamp(height/3)*clamp(height,0,1);}
export function sunsetDriverPulse(s,side){const low=clamp(s.bass||0),local=clamp(side<0?s.mid||0:s.high||0);return clamp(.82*low+.18*local);}
export function sunsetConeCapLight(p){const a=clamp(p||0);return {radius:.26+.035*a,alpha:.37*a,offset:.045*a};}
function sunsetDriver(c,x,y,r,s,side){
 const p=sunsetDriverLocalPulse(s,side),cap=r*(.26+.035*p),cone=r*(.71+.035*p);
 circle(c,x,y,r,'#080e1a','#737583',1.2);circle(c,x,y,r*.94,grad(c,x-r,y-r,x+r,y+r,[[0,'#626878'],[.27,'#161d2a'],[.73,'#080f1c'],[1,'#3b3440']]),'#0b111a',1.3);
 circle(c,x,y,r*.83,'#111623','#3a4050',1);const g=c.createRadialGradient(x-r*.18,y-r*.25,r*.10,x,y,cone);g.addColorStop(0,'#67616e');g.addColorStop(.48,'#343748');g.addColorStop(1,'#121b29');circle(c,x,y,cone,g,'#090e18',1);
 c.save();c.beginPath();c.arc(x,y,cone,0,TAU);c.clip();c.strokeStyle='#b9b6c124';c.lineWidth=.45;c.beginPath();for(let j=0;j<24;j++){const a=j*TAU/24;c.moveTo(x+cap*Math.cos(a),y+cap*Math.sin(a));c.lineTo(x+cone*Math.cos(a),y+cone*Math.sin(a));}c.stroke();c.restore();
 circle(c,x,y,cap,grad(c,x-cap,y-cap,x+cap,y+cap,[[0,'#79717c'],[.42,'#343744'],[1,'#0d1420']]),'#575362',.65);
 if(p>0){c.save();c.globalAlpha=.42*p;c.beginPath();c.arc(x,y,cone*.96,3.55,5.25);c.strokeStyle='#e8b69c';c.lineWidth=1.4;c.stroke();c.restore();}
 sunsetSuspensionInk(c,x,y,r,p);const shine=sunsetConeCapLight(p);if(shine.alpha>0){c.save();c.globalAlpha=shine.alpha;c.beginPath();c.arc(x+side*r*shine.offset,y-r*shine.offset,cap*.78,3.6,5.05);c.strokeStyle='#f0c9b3';c.lineWidth=.8;c.stroke();c.restore();}
}
export function sunsetDeckIndicators(s){return Array.from(spectrumLevels(s,{curve:'soft'},5),v=>({v,alpha:.16+.68*v}));}
export function sunsetIndicatorOptics(v){const a=clamp(v||0);return {radius:1.7+2.4*a,alpha:.24*a};}
function sunsetDeckHardware(c,s){const levels=sunsetDeckIndicators(s);for(let i=0;i<5;i++){const x=73.5+i*21,v=levels[i];circle(c,x,-1.4,1.55,'#181520','#9c7569',.35);c.save();c.globalAlpha=v.alpha;circle(c,x,-1.4,1.0,i<2?'#ff9961':'#ffd09d');const halo=sunsetIndicatorOptics(v.v);if(halo.alpha>0){c.globalAlpha=halo.alpha;glow(c,x,-1.4,halo.radius,'#ffbf86');}c.restore();}for(const px of [76,323]){for(let j=0;j<8;j++){const a=j*TAU/8,x=px+Math.cos(a)*47.6,y=92+Math.sin(a)*47.6;circle(c,x,y,1.45,'#7e7882','#141725',.45);line(c,[[x-.65,y+.25],[x+.65,y-.25]],'#343340',.45);}}for(const x of [130,265])line(c,[[x,104],[x,157]],'#aba0a54d',.6);}
export function sunsetDisplayGlass(levels){return Array.from(levels,(height,i)=>{const a=clamp(height/15),q=sunsetFractionalCell(height),partial=q.part>0,h=partial?q.height:q.whole>0?2.65:0,y=partial?q.y:82-Math.max(0,q.whole-1)*3.7;return {x:133+i*5.46,y,height:h,alpha:.24*a*(partial?q.part:1)};});}
export function sunsetDisplayGlassPlan(levels){return Array.from(levels,(height,i)=>{const a=clamp(height/15),q=sunsetFractionalCell(height),x=133+i*5.46,out=[];if(q.whole>0)out.push({x,y:82-(q.whole-1)*3.7,height:2.65,alpha:.24*a*(1-q.part)});if(q.part>0)out.push({x,y:q.y,height:q.height,alpha:.24*a*q.part});return out;}).flat().filter(q=>q.alpha>0&&q.height>0);}
function sunsetDeck(c,cx,cy,w,h,s,t=0){
 c.save();c.translate(cx-w/2,cy-h/2);c.scale(w/390,h/190);
 rounded(c,0,2,390,184,4,'#111927','#5a5261');
 rounded(c,5,7,380,173,3,grad(c,0,0,390,190,[[0,'#343444'],[.24,'#1c2333'],[.69,'#232a39'],[1,'#101b2b']]),'#404656');
 rounded(c,130,-12,133,17,4,'#17202b','#49505b');rounded(c,138,-7,117,7,2,'#bc7844');
 for(let j=0;j<5;j++)rounded(c,67+j*21,-4,13,6,1,'#26303a','#5a4b4c');
 rect(c,12,16,366,6,'#282b39');line(c,[[7,9],[380,9]],'#9b666b50',1.5);
 for(let i=0;i<27;i++){const yy=26+i*5.25;line(c,[[14,yy],[376,yy]],i%3===0?'#3c4151':'#0c1524',1.1);}
 for(const px of [76,323]){
  circle(c,px,92,49,'#0d1423','#4d5265',2);circle(c,px,92,46,'#131c2d','#7a7681',1.3);sunsetDriver(c,px,92,43,s,px<200?-1:1);
  c.beginPath();c.arc(px,92,47,Math.PI*.21,Math.PI*.92);c.strokeStyle='#b7b2b9a0';c.lineWidth=1.3;c.stroke();c.beginPath();c.arc(px,92,47,Math.PI*1.14,Math.PI*1.66);c.strokeStyle='#5d5266';c.stroke();
 }
 rounded(c,126,20,145,69,1,'#181925','#82513e');rect(c,130,24,137,61,'#191925');
 const levels=sunsetDeckSegments(s);for(let i=0;i<24;i++){const px=133+i*5.46,height=levels[i],color=i<7?'#e03b9b':i<14?'#b73765':i<19?'#c65a32':'#d48d31';const cell=sunsetFractionalCell(height),{whole,part}=cell;c.fillStyle=color;c.beginPath();for(let j=0;j<whole;j++)c.rect(px,82-j*3.7,4.2,2.65);if(part>0)c.rect(px,cell.y,4.2,cell.height);if(whole||part>0)c.fill();const tip=sunsetSegmentTip(height);if(tip>0){c.save();if(whole>0){c.globalAlpha=tip*(1-part);rect(c,px,82-(whole-1)*3.7,4.2,.65,'#ffe3c0');}if(part>0){c.globalAlpha=tip*part;rect(c,px,cell.y,4.2,Math.min(.65,cell.height),'#ffe3c0');}c.restore();}rect(c,px,82,4.2,1.2,'#9a4d39');}
 c.save();c.beginPath();c.rect(130,24,137,61);c.clip();c.globalCompositeOperation='screen';for(const p of sunsetDisplayGlassPlan(levels)){if(p.alpha<=0)continue;c.globalAlpha=p.alpha;rect(c,p.x,p.y,1.15,p.height,'#ffe7cb');}c.restore();
 line(c,[[130,86],[267,86]],'#bf7746',.9);
 rounded(c,132,101,136,61,2,'#111929','#626575');rect(c,138,106,124,17,grad(c,0,106,0,123,[[0,'#303a4a'],[1,'#141b29']]));rect(c,144,125,111,30,'#444451');
 for(let i=0;i<11;i++)rect(c,161+i*6.1,126,3.3,5,'#141a25');rounded(c,174,137,52,12,2,'#1a2331','#77717a');
 sunsetTapePathInk(c,t,s.duration);for(const [j,px] of [[-1,151],[1,246]]){circle(c,px,142,7,'#202838','#6b6874',.9);c.save();c.translate(px,142);const reel=sunsetReelGeometry(t,s.duration,j<0?0:1);c.rotate(reel.angle);circle(c,0,0,6.5*reel.radius,'#51413d','#2a2328',.6);for(let i=0;i<3;i++){c.rotate(TAU/3);rounded(c,1.8,-.9,3.5,1.8,.5,'#9b9092');}c.restore();circle(c,px,142,2.1,'#0e1928');}sunsetGlassReelInk(c,t,s.duration,s);
 for(let i=0;i<4;i++)circle(c,i%2?378:11,i<2?12:173,1.8,'#687080','#161b24',.5);
 rect(c,15,184,23,6,'#111b29');rect(c,344,184,23,6,'#101b28');sunsetDeckHardware(c,s);c.restore();
}
// Absolute, compact camera cue track from the raw PCM analysis. The same
// measured event and fractional time produce the same preview/export pose.
export function sunsetPulseAt(data,t){
 if(!data?.n||data.sunsetAttacks?.length!==data.n)return null;
 const clock=clamp(t*60,0,data.n-.5),frame=Math.floor(clock+1e-7);
 let best=null;
 for(let i=frame;i>=Math.max(0,frame-13);i--){
  const strength=data.sunsetAttacks[i]/255;if(!strength)continue;
  const age=Math.max(0,clock-i),u=age/13;
  if(u>=1)continue;
  const amount=strength*(1-u)*(1-u);
  if(!best||amount>best.amount)best={amount,age,frame:i};
 }
 return best;
}
export function sunsetMotion(s,t,w,h){
 const pulse=s.sunsetPulse,amount=clamp(pulse?.amount||0);
 if(!amount)return {z:1,dx:0,dy:0};
 const z=1+.068*amount;
 // Direction belongs to the measured attack, never the running clock.
 const direction=pulse.frame%2===0?1:-1,phase=clamp(pulse.age/13);
 const dx=(z-1)*w*.32*direction*(1-.8*phase);
 const dy=-(z-1)*h*.28*(1-.6*phase);
 return {z,dx,dy};
}
// Separate line timing from the camera/audio clock. Untimed text is stable.
export function sunsetLyricPhase(value,t){
 const text=String(value??'');
 if(!/\[\d+:\d+(?:\.\d+)?\]/.test(text))return {text,elapsed:Infinity,remaining:Infinity,duration:Infinity,timed:false};
 lyricAt(text,t);
 const entries=lyricCache.get(text)||[];
 let lo=0,hi=entries.length;while(lo<hi){const mid=(lo+hi)>>>1;if(entries[mid][0]<=t)lo=mid+1;else hi=mid;}
 if(!lo)return {text:'',elapsed:0,remaining:Infinity,duration:Infinity,timed:true};
 const [at,line]=entries[lo-1],end=entries[lo]?.[0]??Infinity;
 return {text:line,elapsed:Math.max(0,t-at),remaining:Math.max(0,end-t),duration:end-at,timed:true};
}
export function sunsetWordProgress(phase,index,count){
 if(!phase.timed)return 1;
 const step=Math.min(.17,phase.duration/Math.max(2,count+1)*.65);
 return clamp((phase.elapsed-index*step)/Math.max(.025,step*.9));
}
export function sunsetFlash(s){return Math.pow(clamp(s.onset||0),5)*Math.pow(clamp(s.beat||0),3)*.34;}
export function sunsetBrushStyle(customFont,size){return {font:customFont||'"Bad Script", Segoe UI, sans-serif',weight:customFont?'900':'400',italic:!!customFont,color:'#fff5ef',glow:'#7b343b',blur:4,brushWidth:customFont?0:Math.max(.65,size*.048)};}
export function sunsetWordLayout(text,measure){const words=Array.from(String(text).matchAll(/\S+/gu)),total=Math.max(0,measure(String(text)));return words.map(m=>{const start=measure(text.slice(0,m.index)),end=measure(text.slice(0,m.index+m[0].length)),width=Math.max(0,end-start);return {word:m[0],x:start+width/2-total/2,width};});}
// Original vector brush lettering, offline and independent of an external font.
// Each glyph uses normalized handwritten strokes, including every Kazakh letter.
const sunsetBrushGlyphs=(()=>{
 const g={
 A:'0,10 4,0 8,10|2,6 6,6',B:'0,10 0,0 4,0 7,2 4,5 0,5|4,5 8,7 6,10 0,10',C:'8,1 4,0 1,2 0,6 2,10 7,10 8,9',D:'0,10 0,0 4,0 8,3 8,7 4,10 0,10',E:'8,0 0,0 0,10 8,10|0,5 6,5',F:'0,10 0,0 8,0|0,5 6,5',G:'8,1 4,0 1,2 0,7 3,10 8,9 8,5 5,5',H:'0,0 0,10|8,0 8,10|0,5 8,5',I:'1,0 1,10',J:'1,0 7,0 7,7 5,10 1,9 0,7',K:'0,0 0,10|8,0 0,6 8,10',L:'0,0 0,10 8,10',M:'0,10 0,0 5,6 10,0 10,10',N:'0,10 0,0 8,10 8,0',O:'4,0 1,1 0,5 1,9 4,10 7,9 8,5 7,1 4,0',P:'0,10 0,0 5,0 8,2 7,5 0,5',Q:'4,0 1,1 0,5 1,9 4,10 7,9 8,5 7,1 4,0|5,7 9,11',R:'0,10 0,0 5,0 8,2 7,5 0,5|4,5 8,10',S:'8,1 5,0 1,1 0,3 2,5 6,6 8,8 6,10 1,10 0,9',T:'0,0 9,0|4,0 4,10',U:'0,0 0,7 2,10 6,10 8,7 8,0',V:'0,0 4,10 8,0',W:'0,0 3,10 6,3 9,10 12,0',X:'0,0 8,10|8,0 0,10',Y:'0,0 4,5 8,0|4,5 4,10',Z:'0,0 8,0 0,10 8,10',
 '0':'4,0 1,1 0,5 1,9 4,10 7,9 8,5 7,1 4,0','1':'0,2 3,0 3,10','2':'0,2 2,0 6,0 8,2 7,4 0,10 8,10','3':'0,1 3,0 7,1 8,3 5,5 8,7 7,9 3,10 0,9','4':'6,10 6,0 0,7 8,7','5':'8,0 1,0 0,5 5,4 8,6 7,9 4,10 0,9','6':'7,0 3,1 0,5 0,8 3,10 7,9 8,6 5,4 0,5','7':'0,0 8,0 2,10','8':'4,0 1,1 0,3 4,5 8,7 7,9 4,10 1,9 0,7 4,5 8,3 7,1 4,0','9':'8,5 3,6 0,4 1,1 5,0 8,2 8,6 5,10 1,10',
 'Б':'8,0 0,0 0,10 5,10 8,8 7,5 0,5','Г':'0,10 0,0 8,0','Д':'0,10 2,9 3,0 7,0 8,10|0,12 0,10 10,10 10,12','Ж':'5,0 5,10|0,0 5,5 0,10|10,0 5,5 10,10','З':'0,1 3,0 7,1 8,3 5,5 8,7 7,9 3,10 0,9','И':'0,0 0,10 8,0 8,10','Й':'0,0 0,10 8,0 8,10|2,-2 4,-1 6,-2','Л':'0,10 2,9 4,0 8,0 8,10','П':'0,10 0,0 8,0 8,10','У':'0,0 4,6 8,0|4,6 2,10','Ф':'5,0 5,10|5,1 1,2 0,5 2,8 5,9 8,8 10,5 9,2 5,1','Ц':'0,0 0,10 8,10 8,0|8,10 10,10 10,12','Ч':'0,0 0,4 2,6 8,6|8,0 8,10','Ш':'0,0 0,10 10,10 10,0|5,0 5,10','Щ':'0,0 0,10 10,10 10,0|5,0 5,10|10,10 12,10 12,12','Ъ':'0,0 3,0 3,10 7,10 10,8 9,5 3,5','Ы':'0,0 0,10 4,10 7,8 6,5 0,5|10,0 10,10','Ь':'0,0 0,10 5,10 8,8 7,5 0,5','Э':'0,1 4,0 7,2 8,5 7,8 4,10 0,9|2,5 8,5','Ю':'0,0 0,10|0,5 3,5|7,0 4,1 3,5 4,9 7,10 10,9 11,5 10,1 7,0','Я':'8,10 8,0 3,0 0,2 1,5 8,5|4,5 0,10',
 'Ә':'0,1 4,0 7,2 8,5 0,5 1,8 4,10 7,9 8,5','Ғ':'0,10 0,0 8,0|-1,4 5,4','Қ':'0,0 0,10|8,0 0,6 8,10 9,12','Ң':'0,0 0,10|8,0 8,10 10,10 10,12|0,5 8,5','Ө':'4,0 1,1 0,5 1,9 4,10 7,9 8,5 7,1 4,0|0,5 8,5','Ұ':'0,0 4,5 8,0|4,5 4,10|1,7 7,7','Ү':'0,0 4,5 8,0|4,5 4,10','Һ':'0,0 0,10|0,5 4,4 7,5 8,7 8,10','І':'1,0 1,10',
 '-':'0,5 5,5','–':'0,5 7,5','—':'0,5 9,5',"'":'2,0 1,2','’':'2,0 1,2','!':'1,0 1,7|1,9 1,10','?':'0,2 2,0 6,0 8,2 7,4 4,6 4,7|4,9 4,10','.':'1,9 1,10',',':'2,9 0,12',':':'1,3 1,4|1,9 1,10',';':'1,3 1,4|2,9 0,12','/':'0,10 7,0','(':'3,0 0,4 0,7 3,11',')':'0,0 3,4 3,7 0,11'
 };
 for(const [a,b] of Object.entries({'А':'A','В':'B','Е':'E','К':'K','М':'M','Н':'H','О':'O','Р':'P','С':'C','Т':'T','Х':'X'}))g[a]=g[b];
 g['Ё']=g.E+'|2,-2 2,-1|6,-2 6,-1';
 const out=Object.create(null);
 for(const [ch,raw] of Object.entries(g)){const strokes=raw.split('|').map(p=>p.split(' ').map(v=>v.split(',').map(Number))),xs=strokes.flat().map(p=>p[0]),min=Math.min(...xs),max=Math.max(...xs);out[ch]={strokes,advance:Math.max(3,max-min+2)/10,min};}
 return out;
})();
export function sunsetBrushLayout(value){
 const text=String(value??'').normalize('NFC').toUpperCase();if(!text||/[\r\n]/.test(text)||text.length>120)return null;
 let x=0;const words=[];
 for(const token of text.match(/\s+|\S+/gu)||[]){
  if(/^\s+$/u.test(token)){for(const ch of token)x+=ch==='\t'?1.36:.34;continue;}
  const start=x,glyphs=[];
  for(const ch of token){const glyph=sunsetBrushGlyphs[ch];if(!glyph)return null;glyphs.push({glyph,x:x-start});x+=glyph.advance;}
  words.push({glyphs,x:start,width:x-start});
 }
 return words.length?{width:x,words}:null;
}
function sunsetBrushInk(c,word){
 c.beginPath();
 for(const {glyph,x} of word.glyphs)for(const stroke of glyph.strokes){
  const points=stroke.map(([a,b])=>[x+(a-glyph.min)/10+.24*(1-b/10),b/10-.5]);
  for(let i=1;i<points.length;i++){
   const [ax,ay]=points[i-1],[bx,by]=points[i],dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy);if(!len)continue;
   const nx=-dy/len,ny=dx/len,base=.042+.039*Math.abs(dy/len),ra=base*(i===1?.64:1),rb=base*(i===points.length-1?.38:1);
   c.moveTo(ax+nx*ra,ay+ny*ra);c.lineTo(ax-nx*ra,ay-ny*ra);c.lineTo(bx-nx*rb,by-ny*rb);c.lineTo(bx+nx*rb,by+ny*rb);c.closePath();
   if(i<points.length-1){c.moveTo(bx+base,by);c.arc(bx,by,base,0,TAU);}
  }
 }
 c.fill();
}
function sunsetDrawBrush(c,layout,phase,box,alpha){
 const size=Math.min(box.size,box.w*.86/Math.max(.5,layout.width+.30),box.h*.65);
 c.save();try{
  c.beginPath();c.rect(box.x-box.w/2,box.y-box.h/2,box.w,box.h);c.clip();
  for(let i=0;i<layout.words.length;i++){
   const word=layout.words[i],q=sunsetWordProgress(phase,i,layout.words.length),v=q*q*(3-2*q);if(v<=0)continue;
   c.save();try{c.translate(box.x+(word.x+word.width/2-layout.width/2)*size,box.y+size*.09*(1-v));c.scale(size*(.65+.35*v),size*(.65+.35*v));c.translate(-word.width/2,0);c.globalAlpha*=alpha*v;c.fillStyle='#fff5ef';c.shadowColor='#7b343b';c.shadowBlur=3;sunsetBrushInk(c,word);}finally{c.restore();}
  }
 }finally{c.restore();}
}

function sunsetTitle(c,value,t,w,h,customFont=null){
 const phase=sunsetLyricPhase(value,t);if(!phase.text)return;
 const {text}=phase,box={x:w/2,y:h*.20,w:w*.83,h:h*.17,size:Math.min(w*.048,h*.064)};
 const style=sunsetBrushStyle(customFont,box.size);
 const alpha=phase.timed?clamp(phase.remaining/Math.min(.32,phase.duration*.23)):1;
 const brush=!customFont&&sunsetBrushLayout(text);if(brush){sunsetDrawBrush(c,brush,phase,box,alpha);return;}
 const words=text.match(/\S+/gu)||[];
 if(!phase.timed||words.length===0||/[\r\n]/.test(text)||text.length>120){sceneCaption(c,text,{...box,safeInk:true},style.brushWidth?[{...style,alpha,outline:true,width:style.brushWidth},{...style,alpha}]:[{...style,alpha}]);return;}
 c.save();try{
  const prefix=style.italic?'italic ':'',font=style.font;
  const size=fittedSize(c,text,box.size,box.w*.94,prefix,style.weight,font);
  c.font=prefix+style.weight+' '+size+'px '+font;c.textAlign='left';c.textBaseline='middle';
  const total=c.measureText(text).width;if(total>box.w*.94){sceneCaption(c,text,{...box,safeInk:true},style.brushWidth?[{...style,alpha,outline:true,width:style.brushWidth},{...style,alpha}]:[{...style,alpha}]);return;}
  const layout=sunsetWordLayout(text,value=>c.measureText(value).width);
  for(let j=0;j<layout.length;j++){const {word,x,width:ww}=layout[j],q=sunsetWordProgress(phase,j,layout.length),v=q*q*(3-2*q);
   if(v>0){c.save();c.translate(box.x+x,box.y+size*.09*(1-v));c.scale(.65+.35*v,.65+.35*v);c.globalAlpha*=alpha*v;c.shadowColor=style.glow;c.shadowBlur=style.blur;c.fillStyle=style.color;if(style.brushWidth){c.strokeStyle=style.color;c.lineJoin='round';c.lineWidth=style.brushWidth*size/box.size;c.strokeText(word,-ww/2,0);}c.fillText(word,-ww/2,0);c.restore();}
  }
 }finally{c.restore();}
}
// No inverted cabinet or reflected spectrum buffer.
// Continuous low-amplitude displacement, in source pixels. Independent
// of beat/onset: the previously approved bass-only camera is untouched.
export function sunsetWaterShift(depth,t){
 const f=clamp(depth);
 return (1.4+2.4*f)*(Math.sin(f*TAU*2.3-t*1.7)+.32*Math.sin(f*TAU*5.1+t*.9));
}
// Small, perspective-correct waves start at the cabinet, then spread and fade.
export function sunsetWaterRings(w,h,s,t){
 const l=sunsetDeckLayout(w,h),u=Math.min(w,h),bass=clamp(Number(s.bass)||0),sub=clamp(Number(s.sub)||0),beat=clamp(Number(s.beat)||0),pulse=s.sunsetPulse;
 const rawDrive=clamp(.67*bass+.20*sub+.13*beat),drive=rawDrive*(1+.35*(1-rawDrive)),measured=clamp(Number(pulse?.amount)||0),age=clamp((Number(pulse?.age)||0)/13),out=[];
 for(let i=0;i<3;i++){
  const phase=measured?age-i*.13:((Math.max(0,t)*1.45-i/3)%1+1)%1;
  if(phase<=0||phase>=1)continue;
  const alpha=(measured?Math.max(drive*.35,measured):drive)*Math.pow(Math.sin(Math.PI*phase),.78)*(.14-.025*i);
  if(alpha<.001)continue;
  const rx=u*(.017+.29*phase),ry=rx*(.13+.075*phase);
  out.push({x:w*.5,y:l.reflectionStart+h*.033,rx,ry,alpha,phase,width:u*(.0008+.0007*phase)});
 }
 return out;
}
export function sunsetLocalRipple(p,r){if(p.index===0)return r;const k=.57;return {...r,x:p.cx,y:p.top+p.depth*.30,rx:r.rx*k,ry:r.ry*k,alpha:r.alpha*.55,width:r.width*.8};}
export function sunsetRippleShimmer(alpha,phase){return clamp(alpha*(1+.24*Math.sin(Math.PI*clamp(phase))));}
export const sunsetWaterStrokePlan=Object.freeze(Array.from({length:3},(_,index)=>Object.freeze(Array.from({length:22},(_,j)=>{const f=(j+.5)/22,seed=j+index*83;return Object.freeze({f,seed,span:.50+.50*rnd(177+seed),offset:rnd(601+seed*17)-.5});}))));
export function sunsetWaterSpark(alpha,bass,depth){return clamp(alpha*(1+.30*clamp(bass||0)*(1-clamp(depth))));}
export function sunsetRippleCrests(r,t){const a=clamp(r.alpha||0),f=clamp(r.phase||0);return Array.from({length:5},(_,i)=>{const angle=.30+i*.62+.05*Math.sin(t*2+i),span=.09+.13*f;return {start:angle-span,end:angle+span,alpha:a*(.35+.40*Math.sin(Math.PI*f))};});}
export function sunsetSpectralWater(p,s,t,levels=spectrumLevels(s,{curve:'soft'},12)){return Array.from(levels,(v,i)=>{const z=(i+1)/13,phase=t*(.95+.22*z)+i*.83;return {x:p.cx+p.rx*.35*Math.sin(phase),y:p.top+p.depth*z,span:p.rx*(.08+.35*z)*Math.sqrt(v),bend:p.depth*.015*(1+v)*Math.sin(phase),alpha:.23*v*(.65+.35*Math.cos(phase))};}).filter(q=>q.alpha>0);}
function sunsetSpectralWaterInk(c,p,s,t,u,levels){c.save();c.lineWidth=Math.max(.55,u*.0012);c.lineCap='round';c.strokeStyle='#ffe2cd';for(const q of sunsetSpectralWater(p,s,t,levels)){c.globalAlpha=q.alpha;c.beginPath();c.moveTo(q.x-q.span,q.y);c.quadraticCurveTo(q.x,q.y+q.bend,q.x+q.span,q.y);c.stroke();}c.restore();}
export function sunsetWaterSource(texture,index,strip){const w=texture?.width,h=texture?.height;if(!Number.isFinite(w)||!Number.isFinite(h)||w<192||h<96||w!==2*h||!Number.isInteger(index)||index<0||index>2||!Number.isInteger(strip)||strip<0||strip>15)return null;const k=h/96;return [0,(index*32+strip*2)*k,w,2*k];}
export function sunsetWater(c,w,h,s,t,layout,texture){
 const u=Math.min(w,h),rings=sunsetWaterRings(w,h,s,t),refractionLevels=spectrumLevels(s,{curve:'soft'},16),waterLevels=spectrumLevels(s,{curve:'soft'},12);
 for(const p of sunsetPools(w,h)){
  const {cx,top,bottom,depth,rx,index}=p;
  c.save();try{
   c.save();c.translate(cx,top+depth*.54);c.scale(1.018,1.035);c.translate(-cx,-(top+depth*.54));
   sunsetPuddlePath(c,p);c.fillStyle='#111b2975';c.fill();c.restore();
   sunsetPuddlePath(c,p);c.clip();
   rect(c,cx-rx*1.1,top-depth*.05,rx*2.2,depth*1.15,grad(c,0,top,0,bottom,[[0,'#986a79'],[.24,'#9a7488'],[.55,'#626d8c'],[.84,'#3f5871'],[1,'#34485d']]));
   // Three independent generated textures, reduced to indistinct colour.
   if(sunsetWaterSource(texture,index,0)){
    c.save();c.globalAlpha*=.24;
    const waves=sunsetWaterRefraction(p,t,s,refractionLevels);for(let j=0;j<16;j++){const f=(j+.5)/16,q=waves[j],shift=h*.00060*sunsetWaterShift(f,t)+q.shift,ww=rx*2.20*q.stretch;
     c.drawImage(texture,...sunsetWaterSource(texture,index,j),cx-ww/2+shift,top+depth*j/16,ww,depth/16+.4);}
    c.restore();
   }
   c.save();c.translate(cx,top+depth*.22);c.scale(1,.24);glow(c,0,0,rx*.82,'#f3aa8250');c.restore();
   // Only very soft, low contrast luminance from the cabinet, no mirror image.
   if(index===0){
    c.save();c.translate(w*.50,top+depth*.22);c.scale(1,.38);glow(c,0,0,Math.min(layout.bw*.47,rx*.68),'#292d4b38');c.restore();
    for(const side of [-1,1]){c.save();c.translate(w*.5+side*layout.bw*.23,top+depth*.35);c.scale(1,.40);glow(c,0,0,Math.min(rx*.28,layout.bw*.19),'#b5a0b528');c.restore();}
   }
   for(const stroke of sunsetWaterStrokePlan[index]){
    const {f,seed}=stroke,y=top+depth*f+depth*.012*Math.sin(t*1.4+seed),
     span=rx*(.035+.22*f)*stroke.span,x=cx+rx*stroke.offset*1.73+rx*.023*Math.sin(t*1.25+seed),
     dy=depth*(.006+.006*f),alpha=sunsetWaterSpark(.025+.055*(.5+.5*Math.sin(t*1.45+seed*.9)),s.bass,f);
    c.beginPath();c.moveTo(x-span,y);c.quadraticCurveTo(x,y-dy,x+span,y+dy*.2);
    c.strokeStyle=grad(c,x-span,y,x+span,y,[[0,'transparent'],[.5,'rgba(248,205,197,'+alpha+')'],[1,'transparent']]);c.lineWidth=Math.max(.45,u*.0010*(.5+f));c.lineCap='round';c.stroke();
   }
   sunsetSpectralWaterInk(c,p,s,t,u,waterLevels);const crests=sunsetReflectiveWaveEdges(p,s,t,refractionLevels);sunsetReflectiveWaveInk(c,p,s,t,u,crests);sunsetWaterFacetInk(c,p,s,t,u,crests);
   for(const source of rings){const r=sunsetLocalRipple(p,source);
    c.save();c.globalAlpha*=sunsetRippleShimmer(r.alpha,r.phase);c.beginPath();c.ellipse(r.x,r.y,r.rx,r.ry,0,.08,Math.PI-.08);c.strokeStyle='#ffe2cb';c.lineWidth=Math.max(.55,r.width);c.stroke();
    c.globalAlpha*=.60;c.beginPath();c.ellipse(r.x,r.y+u*.0016,r.rx,r.ry,0,.13,Math.PI-.13);c.strokeStyle='#27394e';c.stroke();c.restore();c.save();c.strokeStyle='#fff0d8';c.lineWidth=Math.max(.55,r.width*.65);for(const q of sunsetRippleCrests(r,t)){if(q.alpha<=0)continue;c.globalAlpha=q.alpha;c.beginPath();c.ellipse(r.x,r.y,r.rx,r.ry,0,q.start,q.end);c.stroke();}c.restore();
   }
  }finally{c.restore();}
  c.save();sunsetPuddlePath(c,p);c.strokeStyle='#53465045';c.lineWidth=Math.max(.6,h*.0009);c.lineJoin='round';c.stroke();c.restore();
 }
}

export function sunsetSeaMotion(t,s,levels=spectrumLevels(s,{curve:'soft'},24)){return Array.from(levels,(v,i)=>{const f=(i+1)/25,x=180+520*stageHash(i,1,751),y=351+34*f,span=(10+46*f)*(.65+.35*stageHash(i,2,752));return {x:x+Math.sin(t*(.34+.2*f)+i)*16*f,y:y+Math.sin(t*.9+i*.48)*1.5,span,alpha:(.07+.30*v)*(.68+.32*Math.sin(t*.83+i*.78)**2)};});}
function sunsetSeaInk(c,w,h,art,srcW,t,s,motion=sunsetSeaMotion(t,s)){c.save();c.scale(w/srcW,h/art.height);c.translate(-(art.width-srcW)/2,0);c.scale(art.width/1080,art.height/606);c.beginPath();c.rect(174,351,563,36);c.clip();for(const p of motion){c.globalAlpha=p.alpha;c.strokeStyle='#ffc18a';c.lineWidth=.55+p.span*.014;c.beginPath();c.moveTo(p.x-p.span,p.y);c.quadraticCurveTo(p.x,p.y-1.4,p.x+p.span,p.y);c.stroke();}c.restore();}
export function sunsetMovingCloudPlan(w,h,t,s){const levels=sunsetCloudLevels(s);return [0,3,5,8,12,17].map(i=>{const p=sunsetCloudShape(w,h,i,t*.52);return {...p,i,alpha:.19+.22*levels[i]};});}
function sunsetMovingCloudInk(c,w,h,t,s){for(const p of sunsetMovingCloudPlan(w,h,t,s)){c.save();c.globalAlpha=p.alpha;const g=grad(c,p.x,p.y-p.ry,p.x,p.y+p.ry,[[0,'#5b344b00'],[.48,'#a0545960'],[.80,'#f5a16d70'],[1,'#ee9b5700']]);c.fillStyle=g;c.beginPath();c.ellipse(p.x,p.y,p.rx,p.ry,0,0,TAU);c.fill();c.restore();}}
const sunsetDetailedCloudPlan=[[-15,38,100,37,31],[86,98,160,37,5],[479,36,128,42,12],[581,28,170,50,22],[692,90,143,37,42],[888,119,120,30,62],[1080,36,144,53,71],[1046,97,143,43,89],[338,117,132,26,90],[195,145,120,22,92],[700,190,85,18,99],[503,61,105,23,503]];
const sunsetDetailedCloudCache=new Map();
export function sunsetDetailedCloudMotion(t,s){const levels=spectrumLevels(s,{curve:'soft'},12);return sunsetDetailedCloudPlan.map(([x,y,rx,ry,seed],i)=>{const v=levels[i],phase=t*(.085+.015*(i%3))+seed*.21;return {x:x+(9+5*v)*Math.sin(phase),y:y+2.6*Math.sin(phase*.71),rx,ry,seed,stretch:1+.025*v*Math.sin(phase),alpha:1};});}
function sunsetDetailedCloudSprite(c,p){if(sunsetDetailedCloudCache.has(p.seed))return sunsetDetailedCloudCache.get(p.seed);const w=Math.ceil(p.rx*2.5+8),h=Math.ceil(p.ry*2.8+8),a=stageCanvas(c,w,h),g=a.getContext('2d');sunsetPaintCloud(g,w/2,h/2,p.rx,p.ry,p.seed,p.seed===503?'#dc503e':'#492846',p.seed===503?'#ed612f':'#a63c50',p.seed===503?'#fb9234':'#ed633b');sunsetDetailedCloudCache.set(p.seed,a);return a;}
const sunsetFarCloudCache=new Map();
export function sunsetFarCloudMotion(t,s){const levels=spectrumLevels(s,{curve:'soft'},24);return Array.from(levels,(v,i)=>{const x=rnd(83+i*19)*1120-20,y=166+rnd(133+i*17)*146,rx=30+rnd(i+601)*95,ry=4+rnd(i+75)*10,phase=t*(.045+.006*(i%4))+i*.52;return {x:x+12*Math.sin(phase),y:y+1.8*Math.sin(phase*.8),rx,ry,i,stretch:1+.04*v*Math.sin(phase)};});}
function sunsetFarCloudInk(c,w,h,art,srcW,t,s){c.save();c.scale(w/srcW,h/art.height);c.translate(-(art.width-srcW)/2,0);c.scale(art.width/1080,art.height/606);c.beginPath();c.rect(0,0,1080,331);c.clip();for(const p of sunsetFarCloudMotion(t,s)){let a=sunsetFarCloudCache.get(p.i);if(!a){a=stageCanvas(c,Math.ceil(p.rx*2.5+8),Math.ceil(p.ry*2.8+8));sunsetPaintCloud(a.getContext('2d'),a.width/2,a.height/2,p.rx,p.ry,10+p.i,'#d05e40','#d56732','#fa9c37');sunsetFarCloudCache.set(p.i,a);}c.drawImage(a,p.x-a.width*p.stretch/2,p.y-a.height/2,a.width*p.stretch,a.height);}c.restore();}
function sunsetDetailedCloudInk(c,w,h,art,srcW,t,s){c.save();c.scale(w/srcW,h/art.height);c.translate(-(art.width-srcW)/2,0);c.scale(art.width/1080,art.height/606);c.beginPath();c.rect(0,0,1080,290);c.clip();for(const p of sunsetDetailedCloudMotion(t,s)){const a=sunsetDetailedCloudSprite(c,p);c.drawImage(a,p.x-a.width*p.stretch/2,p.y-a.height/2,a.width*p.stretch,a.height);}c.restore();}
function sunset(c,w,h,s,t,m,img){
 const cx=w/2,portrait=w<h,art=sunsetBackground(c,portrait||!!socialShape(w,h)),srcW=portrait||socialShape(w,h)?art.height*w/h:art.width;
 const motion=sunsetMotion(s,t,w,h);c.save();c.translate(cx+motion.dx,h*.5+motion.dy);c.scale(motion.z,motion.z);c.translate(-cx,-h*.5);
 c.drawImage(art,(art.width-srcW)/2,0,srcW,art.height,0,0,w,h);sunsetFarCloudInk(c,w,h,art,srcW,t,s);sunsetDetailedCloudInk(c,w,h,art,srcW,t,s);sunsetMovingCloudInk(c,w,h,t,s);const seaBands=spectrumLevels(s,{curve:'soft'},24),seaMotion=sunsetSeaMotion(t,s,seaBands);sunsetSeaInk(c,w,h,art,srcW,t,s,seaMotion);sunsetSeaCrestInk(c,w,h,art,srcW,t,s,sunsetSeaCrests(t,s,seaBands,seaMotion));sunsetTreeReflectionInk(c,w,h,art,srcW,t,s,portrait||!!socialShape(w,h));sunsetTreeInk(c,w,h,art,srcW,t,s,portrait||!!socialShape(w,h));
 const layout=sunsetDeckLayout(w,h),{bw,bh,cy,reflectionStart}=layout;
 sunsetWater(c,w,h,s,t,layout,img?.['sunset-water.jpg']);
 c.save();c.translate(cx,reflectionStart);c.scale(1,.12);glow(c,0,0,bw*.66,'#060914c0');c.restore();
 sunsetDeck(c,cx,cy,bw,bh,s,t);c.restore();
 const flash=sunsetFlash(s);if(flash>0){c.save();c.globalCompositeOperation='screen';rect(c,0,0,w,h,'rgba(255,210,172,'+flash+')');c.restore();}
 withTextField(c,m,'title',{x:w/2,y:h*.20,w:w*.83,h:h*.17},font=>sunsetTitle(c,m.title,t,w,h,font));
 if(socialShape(w,h))rect(c,0,h*.85,w,h*.15,grad(c,0,h*.85,0,h,[[0,'transparent'],[.48,'#231a3088'],[1,'transparent']]));
 combinedCaption(c,m,['artist','track'],' - ',{x:cx,y:h*.905,w:w*.90,h:h*.10,size:Math.min(w*(socialShape(w,h)?.030:.024),h*.037)},[{weight:socialShape(w,h)?'600':'400',color:'#f1e4e5',glow:'#412b48',blur:2}]);
}

function person(c,x,y,k,t,col,front=false,accent=0){c.save();c.translate(x,y);c.scale(k,k);const hit=clamp(accent);if(hit>0)c.translate(0,-3*hit);let a=Math.sin(t*4.6)*(1+.12*hit),b=Math.sin(t*4.6+Math.PI)*(1+.12*hit);c.lineCap='round';circle(c,0,-137,17,front?'#b97d5b':col);c.beginPath();c.ellipse(-3,-146,17,10,-.35,0,TAU);c.fillStyle=front?'#2b2426':col;c.fill();rounded(c,-24,-117,44,70,14,col);line(c,[[-12,-55],[-13+a*24,-28],[-13+a*42,0]],front?'#202329':col,17);line(c,[[10,-55],[10+b*24,-28],[10+b*42,0]],front?'#292c34':col,17);line(c,[[-12,-1],[-4+a*42,2]],front?'#aeb1b9':col,10);line(c,[[11+b*42,-1],[20+b*42,2]],front?'#aeb1b9':col,10);line(c,[[-17,-101],[-26+a*9,-60]],col,12);c.restore()}
// Scene 03 only. All joints and traffic are evaluated from absolute audio time.
// Stance moves at exactly the opposite speed of the figure's root.
const walkPeriod=1.12,walkTravel=61,walkStance=.62;
const walkUnitSpeed=walkTravel/(walkPeriod*walkStance);
function walkFrac(x){return x-Math.floor(x);}
function walkSmooth(x){x=clamp(x);return x*x*(3-2*x);}
function walkFoot(t,side){
 const phase=walkFrac(t/walkPeriod+(side===1?.5:0)),stance=phase<walkStance;
 let x,lift,angle;
 if(stance){const q=phase/walkStance;x=walkTravel*(.5-q);lift=0;
  angle=-0.28*(1-walkSmooth(q/.23))+.30*walkSmooth((q-0.74)/0.26);
 }else{const q=(phase-walkStance)/(1-walkStance),v=walkTravel*(1-walkStance)/walkStance;
  x=-walkTravel/2+walkTravel*walkSmooth(q)-v*q*(1-q)*(1-2*q);
  lift=15*Math.sin(Math.PI*q)**2*(1+.27*Math.sin(TAU*q));
  angle=.30*(1-walkSmooth(q/.52))-0.28*walkSmooth((q-.57)/.43);
 }
 // Keep the heel or toe contact anchored while the shoe rotates.
 const pivot=angle<0?-8:18,cs=Math.cos(angle),sn=Math.sin(angle);
 const ankleX=x+pivot-pivot*cs+4*sn;
 const sole=Math.max(...[[-8,4],[18,4],[-7,-7],[9,-1]].map(([u,v])=>u*sn+v*cs));
 return {phase,stance,lift,angle,x,pivot,ankle:[ankleX,-sole-lift]};
}
export function walkStep(t,side){return walkStepFromFeet(t,side,walkFoot(t,side),walkFoot(t,-side));}
export function walkStepPair(t){const left=walkFoot(t,-1),right=walkFoot(t,1);return [walkStepFromFeet(t,-1,left,right),walkStepFromFeet(t,1,right,left)];}
function walkStepFromFeet(t,side,foot,other){
 const {phase,stance,lift,angle,x,pivot,ankle}=foot;
 const shift=.85*Math.sin(TAU*2*t/walkPeriod);
 // At double support both feet constrain one pelvis. Ease the transfer
 // between the two support heights so the shoulders never snap on contact.
 const height=(f,leg)=>{
  const dx=f.ankle[0]-(leg*.5+shift);
  return f.ankle[1]-Math.sqrt(Math.max(1,84.56**2-dx*dx));
 };
 const a=height(foot,side),b=height(other,-side);
 const hipY=(a+b+Math.hypot(a-b,1.1))*.5;
 const bob=hipY+87.22,hip=[side*.5+shift,hipY];
 const dx=ankle[0]-hip[0],dy=ankle[1]-hip[1],len=Math.hypot(dx,dy),upper=42,lower=43,d=Math.min(upper+lower-.001,Math.max(Math.abs(upper-lower)+.001,len));
 const proj=(upper*upper-lower*lower+d*d)/(2*d),bend=Math.sqrt(Math.max(0,upper*upper-proj*proj)),ux=dx/len,uy=dy/len;
 const knee=[hip[0]+ux*proj+uy*bend,hip[1]+uy*proj-ux*bend];
 return {phase,hip,knee,ankle,lift,stance,footAngle:angle,speed:walkUnitSpeed,bob,contactX:x+pivot};
}
export function walkerLegPose(t,side){const a=walkStep(t,side);return {px:a.hip[0],kx:a.knee[0],fx:a.ankle[0],fy:-a.lift};}
export function walkerArmPose(t,side,accent=0){
 const phase=walkFrac(t/walkPeriod+(side===1?.5:0)),swing=Math.cos(TAU*phase),a=-.26*swing-.035*Math.sin(TAU*phase),b=a+.19+.10*Math.sin(TAU*phase+.8),shoulder=[side*2,-119];
 const elbow=[shoulder[0]+22*Math.sin(a),shoulder[1]+22*Math.cos(a)],hand=[elbow[0]+21*Math.sin(b),elbow[1]+21*Math.cos(b)];
 return {shoulder,elbow,hand};
}
// Irregular spacing and multiple silhouettes at distinct perspective depths.
// Each track advances continuously. A wrap happens outside the visible fade zone.
const walkLanes=[
 {depth:0,scale:.54,y:.655,dir:1,offset:.12,kind:1,rate:.88},
 {depth:0,scale:.58,y:.67,dir:-1,offset:.74,kind:2,rate:.94},
 {depth:0,scale:.61,y:.68,dir:-1,offset:.40,kind:3,rate:1.05},
 {depth:1,scale:.79,y:.745,dir:1,offset:.27,kind:2,rate:.96},
 {depth:1,scale:.83,y:.76,dir:-1,offset:.80,kind:4,rate:.92},
 {depth:1,scale:.88,y:.78,dir:1,offset:.57,kind:1,rate:1.09},
 {depth:1,scale:.96,y:.88,dir:-1,offset:.49,kind:3,rate:.94},
 {depth:1,scale:.89,y:.85,dir:1,offset:.91,kind:5,rate:.90},
 {depth:2,scale:1.54,y:1.10,dir:1,offset:.24,kind:3,rate:1.03},
 {depth:2,scale:1.49,y:1.08,dir:-1,offset:.69,kind:4,rate:.98},
 {depth:2,scale:1.62,y:1.13,dir:-1,offset:.08,kind:5,rate:1.06}
];
export function walkTraffic(w,h,t,i,leadScale=walkLayout(w,h).leadScale){
 const lane=walkLanes[i],scale=leadScale*lane.scale,pad=scale*57,gap=w*(lane.depth===2?.51:lane.depth===0?.25:.32),span=w+2*pad+gap,rate=lane.rate*.83;
 const phase=walkFrac(lane.offset+t*walkUnitSpeed*scale*rate/span),x=lane.dir===1?-pad+phase*span:w+pad-phase*span;
 // Smooth fade from zero outside the frame to a stable interior visibility.
 const edge=Math.min(x,w-x),fade=walkSmooth((edge+pad*.72)/(pad*.72+w*.21));
 return {...lane,index:i,x,ground:h*lane.y,scale,alpha:fade*[.37,.94,.97][lane.depth],blur:lane.depth===2?Math.min(8,h*.0085):lane.depth===0?.65:0,phaseTime:t*rate+i*.237};
}
// Smooth filled paths with thin hand-drawn outlines, not stick joints.
function walkShape(c,fill,ink,draw,width=1){
 c.beginPath();draw(c);c.closePath();c.fillStyle=fill;c.fill();
 if(ink){c.strokeStyle=ink;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke();}
}
// Rounded swept garment: construct the two sides of one continuous silhouette
// from the local tangent of a softened anatomical joint. No miter joins.
export function walkLimbOutline(a,b,d,wa,wb,wd){
 const mix=(p,q,f)=>[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f];
 const before=mix(b,a,.38),after=mix(b,d,.38);
 const nodes=[a,mix(a,b,.30),before];
 for(let i=1;i<=7;i++){const u=i/8;nodes.push(mix(mix(before,b,u),mix(b,after,u),u));}
 nodes.push(after,mix(b,d,.78),d);
 const widths=[wa,wa*.91,wb*1.04,...Array(7).fill(wb),wb*.99,wd+(wb-wd)*.42,wd];
 const left=[],right=[];
 for(let i=0;i<nodes.length;i++){
  const p=nodes[i],lo=nodes[Math.max(0,i-1)],hi=nodes[Math.min(nodes.length-1,i+1)];
  const dx=hi[0]-lo[0],dy=hi[1]-lo[1],length=Math.hypot(dx,dy)||1,r=widths[i];
  const nx=-dy/length*r,ny=dx/length*r;
  left.push([p[0]+nx,p[1]+ny]);right.push([p[0]-nx,p[1]-ny]);
 }
 return {left,right,nodes};
}
function walkContour(c,shape){
 const {left,right}=shape,mid=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2];
 c.beginPath();c.moveTo(...left[0]);
 for(let i=1;i<left.length-1;i++)c.quadraticCurveTo(...left[i],...mid(left[i],left[i+1]));
 c.lineTo(...left.at(-1));c.quadraticCurveTo(...shape.nodes.at(-1),...right.at(-1));
 for(let i=right.length-2;i>0;i--)c.quadraticCurveTo(...right[i],...mid(right[i],right[i-1]));
 c.lineTo(...right[0]);c.quadraticCurveTo(...shape.nodes[0],...left[0]);c.closePath();
}
function walkLimb(c,a,b,d,wa,wb,wd,color,ink,detail=null){
 const shape=walkLimbOutline(a,b,d,wa,wb,wd);
 walkContour(c,shape);c.fillStyle=color;c.fill();
 if(detail){
  c.save();try{
   // Folds and seam strokes can NEVER protrude outside the garment.
   c.clip();
   const {left,right,nodes}=shape,mid=(p,q,f)=>[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f];
   walkShape(c,detail.shade,null,c=>{
    c.moveTo(...right[0]);for(const p of right.slice(1))c.lineTo(...p);
    for(let i=nodes.length-1;i>=0;i--)c.lineTo(...mid(nodes[i],right[i],.38));
   });
   line(c,[mid(nodes[1],left[1],.55),mid(nodes[3],left[3],.53),mid(nodes[7],left[7],.45),mid(nodes[10],left[10],.6)],detail.seam,.65);
   // Broken folds at the knee and cuff, rather than exposed skeletal lines.
   for(const i of [4,7,10]){
    const p=mid(nodes[i],right[i],.72),q=mid(nodes[i],left[i],.16);
    c.beginPath();c.moveTo(...p);c.quadraticCurveTo(nodes[i][0],nodes[i][1]+1.5,...q);
    c.strokeStyle=detail.fold;c.lineWidth=.85;c.lineCap='round';c.stroke();
   }
  }finally{c.restore();}
 }
 walkContour(c,shape);c.strokeStyle=ink;c.lineWidth=.85;c.lineJoin='round';c.lineCap='round';c.stroke();
}
// Secondary motion is analytical: the same timestamp produces the same pose
// in thumbnail, preview, seek and either export FPS. No music-driven speed jumps.
export function walkBodyPose(t){
 const a=TAU*t/walkPeriod,b=2*a;
 return {sway:.68*Math.sin(b-.25),lean:.021+.018*Math.sin(a-.48),chest:.78*Math.sin(a-.8),head:.57*Math.sin(b-.65),headTilt:-.012-.016*Math.sin(a-.95),hood:.8*Math.sin(a-1.0),cloth:Math.sin(a-.65),hair:.58*Math.sin(a-1.2)};
}
export function walkShoeFlex(pose){return clamp((Number(pose.lift)||0)/12.5);}
export function walkShoeMesh(pose){const v=walkShoeFlex(pose);return Array.from({length:5},(_,i)=>({x:5+i*1.7,y:-3.4+i*.49-v*.32*Math.sin(i*Math.PI/4),length:1.2,alpha:.36+.16*v}));}
function walkShoe(c,pose,hero,ink,far){
 const [x,y]=pose.ankle;c.save();c.translate(x,y);c.rotate(pose.footAngle);
 const upper=hero?(far?'#545459':'#85817e'):'#494f57',sole=hero?'#a29f99':'#717981',shape=walkSoleShape(pose);
 walkShape(c,upper,ink,c=>{c.moveTo(-8,2);c.quadraticCurveTo(-8,-2,-7,-7);c.lineTo(-5,-9);c.quadraticCurveTo(-2,-10,0,-7);c.lineTo(4,-6);c.quadraticCurveTo(8,-4,11,-3.5);c.quadraticCurveTo(17,-3.5,shape.toe,shape.top);c.lineTo(shape.tip,4);c.lineTo(-8,4);},.72);
 walkShape(c,sole,ink,c=>{c.moveTo(-8,.6);c.quadraticCurveTo(-1,1.4,4,1);c.quadraticCurveTo(11,shape.arch,shape.toe,shape.sole);c.lineTo(shape.tip,4);c.lineTo(-8,4);},.55);
 if(hero){
  walkShape(c,far?'#777477':'#aaa6a0',ink,c=>{c.moveTo(-7,-5);c.lineTo(-4,-7.3);c.lineTo(.5,-4);c.lineTo(-1,-1.7);c.lineTo(-5,1);},.45);
  walkShape(c,far?'#646064':'#777574',ink,c=>{c.moveTo(2,-5.5);c.lineTo(7,-4.1);c.lineTo(12,-1.5);c.lineTo(7,.6);c.lineTo(1,-1);},.48);
  walkShape(c,far?'#79767a':'#a19b93',ink,c=>{c.moveTo(11,-3);c.quadraticCurveTo(16,-3.1,17,0);c.lineTo(11,.5);c.lineTo(9,-1.5);},.45);
  for(let j=0;j<4;j++)line(c,[[.3+j*1.8,-4.9+j*.55],[3+j*1.8,-3.5+j*.45]],'#d0cdc5',.5);
  line(c,[[-7,2.3],[-1,2.8],[7,2.7],[16,2]],'#6d6967',.48);
  const flex=walkShoeFlex(pose);c.beginPath();c.moveTo(5,-4.3);c.quadraticCurveTo(8,-2.8-flex*.65,10,-2.1);c.strokeStyle=far?'#8c8889':'#d3cec5';c.lineWidth=.40;c.stroke();c.beginPath();c.moveTo(-6,-1.5);c.quadraticCurveTo(-4,-.8,-2,-1.2);c.strokeStyle='#45434a';c.lineWidth=.45;c.stroke();
   for(const p of walkShoeMesh(pose))line(c,[[p.x,p.y],[p.x+p.length,p.y+.32]],'rgba(224,220,213,'+p.alpha+')',.4);
  for(let j=0;j<5;j++)line(c,[[-5+j*4.5,3],[-4+j*4.5,3.7]],'#514e4c',.45);
 }
 c.restore();
}
// Original vector artwork for the lead: layered cel-shaded fabric, a
// relaxed profile and distinct hair locks; no captured video or external art.
export function walkHemStitch(cloth){return Array.from({length:9},(_,i)=>{const f=i/8;return {x:-14.4+3.45*i,y:-70.8+Math.sin(Math.PI*f)*clamp(cloth,-3,3)*.22};});}
export function walkDrawstringPose(cloth){const v=clamp(cloth,-1,1);return [{x:7,y:-128,cx:9.7-v*.55,cy:-117,ex:9+v*.25,ey:-107},{x:11,y:-128,cx:13.3+v*.4,cy:-117,ex:12+v*.3,ey:-109}];}
function walkHeroUpper(c,t,ink){
 const v=walkBodyPose(t),d=v.cloth,H=v.hood;
 const P=(fill,draw,width=.72)=>walkShape(c,fill,ink,draw,width);
 const F=(fill,draw)=>walkShape(c,fill,null,draw);
 // Neck and the hood behind the shoulder, not a flat orange oval.
 P('#efbd96',c=>{c.moveTo(-5,-145);c.lineTo(7,-145);c.lineTo(8,-134);c.lineTo(13,-129);c.quadraticCurveTo(0,-125,-9,-133);c.lineTo(-6,-138);});
 F('#ce946e',c=>{c.moveTo(-5,-145);c.lineTo(4,-142);c.lineTo(5,-133);c.lineTo(-6,-135);});
 P('#bd480f',c=>{c.moveTo(-8,-134);c.bezierCurveTo(-18,-139-H*.3,-27,-139-H,-29,-132);c.quadraticCurveTo(-31,-126,-25,-118);c.quadraticCurveTo(-22,-111,-14,-116);c.lineTo(-8,-125);c.lineTo(7,-130);});
 F('#ef741f',c=>{c.moveTo(-27,-133);c.quadraticCurveTo(-19,-137-H,-10,-132);c.lineTo(-14,-126);c.quadraticCurveTo(-21,-127,-25,-119);c.quadraticCurveTo(-29,-125,-27,-133);});
 line(c,[[-27,-130],[-23,-132],[-16,-130],[-13,-126]],'#82340f',.8);
 c.beginPath();c.moveTo(-24,-134);c.quadraticCurveTo(-18,-135-H*.45,-13,-131);c.strokeStyle='#f4a06195';c.lineWidth=.64;c.stroke();
 c.save();c.translate(v.chest*.4,0);
 // Loose sweatshirt: broad shoulder, slight belly bulge, hanging ribbed hem.
 P(grad(c,-24,-130,21,-66,[[0,'#e87927'],[.49,'#d95b13'],[1,'#b54812']]),c=>{
  c.moveTo(-12,-132);c.quadraticCurveTo(-20,-130,-23,-119);c.bezierCurveTo(-24,-108,-19,-98,-20,-88);c.quadraticCurveTo(-24,-80-d*.6,-20,-74);c.quadraticCurveTo(-15,-67,-5,-67);c.quadraticCurveTo(6,-65,17,-69);c.quadraticCurveTo(23,-73,19,-83);c.quadraticCurveTo(15,-91,17,-103);c.quadraticCurveTo(18,-118,11,-126);c.quadraticCurveTo(2,-132,-12,-132);
 });
 F('#b74611',c=>{c.moveTo(-20,-121);c.quadraticCurveTo(-19,-106,-17,-98);c.lineTo(-13,-84);c.quadraticCurveTo(-8,-77,-15,-72);c.quadraticCurveTo(-22,-75,-20,-88);c.lineTo(-23,-113);});
 F('#f08129',c=>{c.moveTo(5,-127);c.quadraticCurveTo(15,-122,15,-109);c.lineTo(11,-99);c.lineTo(12,-110);c.quadraticCurveTo(10,-120,5,-127);});
 // Kangaroo pocket and the bent sleeve: the wrist stays inside the opening.
 P('#c95110',c=>{c.moveTo(-1,-92);c.quadraticCurveTo(7,-93,13,-91);c.lineTo(18,-81);c.quadraticCurveTo(14,-74,4,-75);c.lineTo(-9,-77);c.lineTo(-5,-84);},.66);
 line(c,[[7,-91],[12,-85],[14,-81]],'#74320f',.9);
 c.beginPath();c.moveTo(-16,-122);c.quadraticCurveTo(-10,-111+d*.4,-8,-104);c.quadraticCurveTo(-7,-99,-4,-95+d*.3);c.strokeStyle='#ad471e';c.lineWidth=.52;c.stroke();
 c.beginPath();c.moveTo(-13,-121);c.quadraticCurveTo(-9,-112,-8,-108+d*.2);c.strokeStyle='#f3a05b70';c.lineWidth=.55;c.stroke();
 // Fine pocket stitching follows the already animated garment, not the screen.
 c.beginPath();c.moveTo(-7,-78);c.quadraticCurveTo(4,-74+d*.25,15,-79);c.strokeStyle='#f28b42a0';c.lineWidth=.48;c.stroke();
 F('#eb7524',c=>{c.moveTo(0,-89);c.lineTo(5,-87);c.quadraticCurveTo(3,-82,10,-78);c.lineTo(-4,-79);});
 P(grad(c,-17,-125,13,-81,[[0,'#ef7b22'],[.65,'#dc5b13'],[1,'#b74510']]),c=>{
  c.moveTo(-12,-126);c.bezierCurveTo(-2,-130,6,-122,6,-114);
  c.quadraticCurveTo(3,-103,-3+d*.85,-96);
  c.quadraticCurveTo(1+d*.8,-94,10,-89);
  c.quadraticCurveTo(13,-85,8,-82);
  c.quadraticCurveTo(2,-79,-4,-85);
  c.quadraticCurveTo(-20,-89-d,-18,-100);
  c.quadraticCurveTo(-17,-114,-12,-126);
 });
 walkSleeveFoldInk(c,t);walkHoodCordInk(c,t);F('#b84b11',c=>{c.moveTo(-15,-114);c.quadraticCurveTo(-12,-103,-9,-99);c.quadraticCurveTo(-9,-93,1,-87);c.lineTo(7,-83);c.quadraticCurveTo(0,-81,-8,-89);c.quadraticCurveTo(-15,-96,-15,-114);});
 line(c,[[-11,-121],[-8,-111],[-10+d*.4,-102]],'#a63b0c',.82);
 c.beginPath();c.moveTo(-12,-102);c.quadraticCurveTo(-9+d,-96,-5,-97);c.strokeStyle='#8b3511';c.lineWidth=.83;c.stroke();
 line(c,[[1,-116],[1,-108],[-2,-103]],'#f69b43',.75);
 line(c,[[-5,-92],[1,-88],[5,-87]],'#f27d2b',.7);
 P('#b84912',c=>{c.moveTo(4,-87);c.quadraticCurveTo(8,-89,11,-86);c.lineTo(13,-82);c.quadraticCurveTo(9,-79,5,-81);},.56);
 for(let i=0;i<3;i++)line(c,[[6+i*1.7,-86],[8+i*1.7,-82]],'#973a11',.42);
 // Fold shadows follow the bend of the sleeve into the pocket.
 F('#a94314',c=>{c.moveTo(-16,-102);c.quadraticCurveTo(-13,-98,-6,-98+d*.35);c.lineTo(-11,-96);c.lineTo(-5,-92);c.quadraticCurveTo(-14,-95,-16,-102);});
 F('#ed7824',c=>{c.moveTo(-12,-91);c.quadraticCurveTo(-7,-90,-2,-84);c.lineTo(-6,-85);c.closePath();});
 F('#ad4615',c=>{c.moveTo(14,-80);c.quadraticCurveTo(6,-75,-1,-75);c.quadraticCurveTo(9,-73,16,-77);});
 // Ribbing, hood opening, drawstrings and irregular compression folds.
 P('#c14c13',c=>{c.moveTo(-19,-73);c.quadraticCurveTo(-2,-69+d*.3,18,-73);c.lineTo(17,-67);c.quadraticCurveTo(2,-64,-17,-67);},.68);
 for(let i=0;i<9;i++)line(c,[[-15+i*3.6,-70.8],[-15+i*3.6,-67.8]],'#91360e',.47);
 for(const p of walkHemStitch(d))line(c,[[p.x,p.y],[p.x+.65,p.y+2.2]],'#f29446',.40);
 line(c,[[-17,-71],[0,-69],[17,-71]],'#e4772a',.67);
 line(c,[[-7,-132],[1,-127],[5,-126],[11,-129]],'#8a3510',1.05);
 for(const p of walkDrawstringPose(d)){c.beginPath();c.moveTo(p.x,p.y);c.quadraticCurveTo(p.cx,p.cy,p.ex,p.ey);c.strokeStyle='#803310';c.lineWidth=.93;c.stroke();c.beginPath();c.moveTo(p.x+.35,p.y);c.quadraticCurveTo(p.cx+.35,p.cy,p.ex+.35,p.ey);c.strokeStyle='#e18a42';c.lineWidth=.35;c.stroke();}
 circle(c,9+d*.25,-107,.8,'#73300f');circle(c,12+d*.3,-109,.75,'#73300f');
 line(c,[[-17,-82],[-12,-77],[-8,-76]],'#ee7a26',.75);
 c.beginPath();c.moveTo(12,-125);c.quadraticCurveTo(17,-116,14,-106+d*.22);c.strokeStyle='#f5a06496';c.lineWidth=.55;c.stroke();
 c.beginPath();c.moveTo(-19,-75);c.quadraticCurveTo(-1,-72+d*.24,16,-75);c.strokeStyle='#87370f80';c.lineWidth=.52;c.stroke();
 c.restore();
 // Head counter-rotates gently relative to chest; pivot at neck.
 c.save();c.translate(0,-139);c.rotate(v.headTilt);c.translate(v.head*.35,139+v.head*.30);
 P(grad(c,-10,-172,17,-139,[[0,'#f5cca7'],[.68,'#efb88c'],[1,'#d48c67']]),c=>{
  c.moveTo(-9,-166);c.bezierCurveTo(-6,-174,6,-175,11,-169);
  c.quadraticCurveTo(14,-165,13,-159);c.lineTo(14,-155);c.quadraticCurveTo(16,-153,18,-151);
  c.quadraticCurveTo(17,-149.5,14,-149);c.lineTo(14.6,-147.4);
  c.quadraticCurveTo(15.6,-146.4,13.4,-145.5);c.quadraticCurveTo(13,-141,9,-139.5);
  c.quadraticCurveTo(4,-138,-3,-143);c.quadraticCurveTo(-10,-147,-11,-156);c.lineTo(-9,-166);
 },.78);
 F('#d69570',c=>{c.moveTo(-9,-164);c.quadraticCurveTo(-5,-153,0,-148);c.lineTo(5,-140);c.quadraticCurveTo(-6,-143,-9,-151);});
 line(c,[[9,-160.3],[12,-160.7],[14,-159.8]],'#684335',.68);
 // Downcast closed eye is the expression in the supplied reference.
 c.beginPath();c.moveTo(8.2,-156.4);c.quadraticCurveTo(11.2,-154.9,14.1,-156.8);c.strokeStyle='#45302b';c.lineWidth=.95;c.lineCap='round';c.stroke();
 line(c,[[13.7,-156.5],[14.9,-157.1]],'#45302b',.55);
 line(c,[[12.3,-146.1],[14,-146.3]],'#985d50',.58);
 F('#edaa85',c=>{c.moveTo(9,-152);c.quadraticCurveTo(13,-151,14,-150);c.lineTo(9,-149);});
 // Layered pointed locks and crown, individual highlights follow the curved mass.
 P('#352827',c=>{c.moveTo(-16,-150);c.quadraticCurveTo(-20,-155,-17,-162);c.quadraticCurveTo(-22,-169,-14,-173);c.quadraticCurveTo(-15,-180,-5,-178);c.quadraticCurveTo(0,-183,7,-179);c.quadraticCurveTo(13,-181,17,-176);c.quadraticCurveTo(23,-174,19,-168);c.quadraticCurveTo(22,-161,14,-158);c.lineTo(12,-154);c.lineTo(7,-160);c.lineTo(5,-153);c.lineTo(1,-160);c.lineTo(-3,-154);c.lineTo(-8,-155);c.quadraticCurveTo(-10,-147,-16,-150);},.9);
 for(const [fill,draw] of [
 ['#634332',c=>{c.moveTo(-15,-172);c.quadraticCurveTo(-10,-180,-3,-177);c.quadraticCurveTo(-7,-172,-8,-164);c.lineTo(-13,-158);c.quadraticCurveTo(-11,-166,-15,-172);}],
 ['#72503b',c=>{c.moveTo(-6,-176);c.quadraticCurveTo(0,-180,6,-177);c.quadraticCurveTo(2,-172,4,-167);c.lineTo(0,-159);c.quadraticCurveTo(-1,-170,-6,-176);}],
 ['#57392c',c=>{c.moveTo(5,-177);c.quadraticCurveTo(11,-179,17,-174);c.quadraticCurveTo(14,-172,15,-168);c.lineTo(11,-160);c.quadraticCurveTo(11,-172,5,-177);}],
 ['#51372d',c=>{c.moveTo(-18,-165);c.quadraticCurveTo(-18,-170,-13,-171);c.quadraticCurveTo(-11,-164,-12,-160);c.lineTo(-15,-152);c.quadraticCurveTo(-19,-156,-18,-165);}],
 ['#4d3429',c=>{c.moveTo(16,-173);c.quadraticCurveTo(22,-170,17,-164);c.lineTo(14,-159);c.lineTo(13,-166);}]
 ])F(fill,draw);
 for(const p of [[[-14,-172],[-10,-176],[-6,-176]],[[-5,-175],[-1,-177],[3,-176]],[[5,-176],[9,-175],[12,-172]],[[-3,-172],[-2,-166],[-4,-161]],[[12,-174],[16,-171],[16,-167]]])line(c,p,'#987052',.62);
 F('#493128',c=>{c.moveTo(2,-170);c.quadraticCurveTo(8,-166,10,-159);c.lineTo(12,-157+v.hair*.45);c.lineTo(11,-163);c.quadraticCurveTo(16,-159,18,-159);c.quadraticCurveTo(16,-167,12,-171);});
 F('#392923',c=>{c.moveTo(-14,-160);c.lineTo(-19,-154+v.hair*.55);c.lineTo(-16,-155);c.lineTo(-17,-151+v.hair*.5);c.quadraticCurveTo(-12,-153,-11,-158);});
 // Hair tips have a small delayed displacement, never moving the whole face.
 line(c,[[-14,-158],[-15+v.hair*.65,-154],[-13,-151]],'#563a2d',.7);
 // Over-ear headphones: curved headband, padded earpiece and matte rim.
 c.beginPath();c.moveTo(-10,-158);c.bezierCurveTo(-13,-175,-8,-180,1,-177.5);c.strokeStyle='#25262b';c.lineWidth=2.65;c.stroke();
 c.beginPath();c.moveTo(-10,-166);c.quadraticCurveTo(-11,-176,-5,-177);c.strokeStyle='#67605b';c.lineWidth=.72;c.stroke();
 c.beginPath();c.ellipse(-6.5,-155,7.4,9.3,.10,0,TAU);c.fillStyle='#242328';c.fill();c.strokeStyle='#19191e';c.lineWidth=.95;c.stroke();
 c.beginPath();c.ellipse(-6.5,-155,5.9,7.5,.10,0,TAU);c.fillStyle=grad(c,-11,-162,-1,-148,[[0,'#67615d'],[.55,'#3c3a3c'],[1,'#28262a']]);c.fill();c.strokeStyle='#363236';c.lineWidth=.65;c.stroke();
 c.beginPath();c.ellipse(-6.5,-155,3.7,5.1,.10,0,TAU);c.strokeStyle='#77706b';c.lineWidth=.65;c.stroke();
 c.beginPath();c.ellipse(-6.5,-155,5.0,6.6,.10,Math.PI*.93,Math.PI*1.70);c.strokeStyle='#aaa19a88';c.lineWidth=.55;c.stroke();
 c.restore();
}
export function walkTrouserCreases(knee,cuff,lift){const a=clamp(lift/12.5),dx=cuff[0]-knee[0],dy=cuff[1]-knee[1],n=Math.hypot(dx,dy)||1,nx=-dy/n,ny=dx/n;return [.24,.47,.70].map((f,i)=>{const x=knee[0]+dx*f,y=knee[1]+dy*f,span=3.0-i*.4;return {x:x+nx*span,y:y+ny*span,cx:x+dx/n*(1+2*a),cy:y+dy/n*(1+2*a),ex:x-nx*span*.65,ey:y-ny*span*.65,alpha:.26+.27*a};});}
export function walkCrowdArmPose(t,side,kind,accent=0){const phase=TAU*walkFrac(t/walkPeriod+(side===1?.5:0)),style=((kind%6)+6)%6,range=[.24,.17,.29,.12,.19,.31][style],bias=[0,.045,-.035,.09,-.06,.025][style],a=-range*Math.cos(phase)-.035*Math.sin(phase)+bias,b=a+[.19,.25,.16,.37,.28,.21][style]+.10*Math.sin(phase+.8)+.035*clamp(accent||0)*Math.sin(phase),shoulder=[side*2,-119],elbow=[shoulder[0]+22*Math.sin(a),shoulder[1]+22*Math.cos(a)],hand=[elbow[0]+21*Math.sin(b),elbow[1]+21*Math.cos(b)];return {shoulder,elbow,hand};}
export function walkBagPose(t,kind){const q=TAU*t/walkPeriod,phase=q-.72+kind*.19;return {x:8,y:-103,angle:.075*Math.sin(phase)+.025*Math.sin(2*phase),stretch:1+.012*Math.sin(phase)};}
export function walkGarmentMotion(t,kind){const a=TAU*t/walkPeriod,lag=.45+kind*.08;return {hem:1.7*Math.sin(a-lag)+.40*Math.sin(2*a-lag),hair:2.5*Math.sin(a-lag-.35)+.55*Math.sin(2*a),fold:Math.sin(a-lag)};}
export function walkEyeOpening(t,kind){const period=3.15+((kind%6+6)%6)*.32,phase=walkFrac((t+kind*.47)/period)*period,dist=Math.min(phase,period-phase),q=clamp(dist/.105);return .07+.93*q*q*(3-2*q);}
export function walkProfile(c,t,hero,kind,accent,steps=null){
 const ink=hero?'#382b29':'#383f45',hair=hero?'#49332b':kind%2?'#343a40':'#3f464e',skin=hero?'#e8ae80':'#96a2ac';
 const coat=hero?'#dd611b':['#606a73','#4e565e','#5f6a73','#454e57','#4d5660','#3e464d'][kind%6];
 const pants=hero?'#29292e':'#3b4349',skirt=!hero&&(kind===2||kind===4),longHair=!hero&&(kind===4||kind===5);
 const [far,near]=steps||walkStepPair(t),bob=near.bob;
 const legWidth=hero?1.10:kind===3?1.07:kind===1?.86:kind===5?.93:.94;
 // Foot, ankle, trousers and pelvis share one rig. The leg begins INSIDE
 // the pelvis, not at its exposed edge; the hoodie is painted over it.
 const leg=(p,isFar)=>{
  const root=[p.hip[0],p.hip[1]-6],dx=p.ankle[0]-p.knee[0],dy=p.ankle[1]-p.knee[1],len=Math.hypot(dx,dy)||1;
  const cuff=[p.ankle[0]-dx/len*6.5,p.ankle[1]-dy/len*6.5];
  // Back of the shoe and sock are overlapped by the trouser cuff.
  walkShoe(c,p,hero,ink,isFar);
  if(skirt){walkLimb(c,root,p.knee,p.ankle,4.8,3.9,3.0,isFar?'#75818a':skin,ink);}
  else{
   c.save();c.translate(...p.ankle);c.rotate(p.footAngle);
   walkShape(c,hero?(isFar?'#898891':'#c4c3c1'):'#5b6369',ink,c=>{c.moveTo(-4.5,-12);c.lineTo(4,-12);c.quadraticCurveTo(4,-7,3,-4);c.lineTo(-4,-4);c.quadraticCurveTo(-5,-7,-4.5,-12);},.55);c.restore();
   const color=isFar?(hero?'#202126':'#333a40'):pants;
   walkLimb(c,root,p.knee,cuff,11.8*legWidth,9.6*legWidth,6.2*legWidth,color,ink,
    {shade:hero?(isFar?'#17191e':'#202127'):'#2e353b',seam:hero?'#45444b':'#5a6168',fold:hero?'#191a20':'#2f363c'});
   if(!hero){const o=walkLimbOutline(root,p.knee,cuff,11.8*legWidth,9.6*legWidth,6.2*legWidth);c.save();walkContour(c,o);c.clip();c.lineWidth=.55;for(const q of walkCrowdTrouserFolds(p.knee,cuff,p.lift,isFar)){c.globalAlpha=q.alpha;c.strokeStyle='#8a949d';c.beginPath();c.moveTo(q.x,q.y);c.quadraticCurveTo(q.cx,q.cy,q.ex,q.ey);c.stroke();}c.restore();}
   if(hero){
    const sx=p.knee[0],sy=p.knee[1],flex=clamp(p.lift/12.5),o=walkLimbOutline(root,p.knee,cuff,11.8*legWidth,9.6*legWidth,6.2*legWidth);
    c.save();walkContour(c,o);c.clip();
    c.beginPath();c.moveTo(sx-6,sy-5);c.quadraticCurveTo(sx+2,sy-1+3*flex,sx+5,sy+2);c.strokeStyle='#535059';c.lineWidth=.65;c.stroke();
    const ax=cuff[0],ay=cuff[1];
     for(const q of walkTrouserCreases(p.knee,cuff,p.lift)){c.beginPath();c.moveTo(q.x,q.y);c.quadraticCurveTo(q.cx,q.cy,q.ex,q.ey);c.strokeStyle='rgba(117,112,123,'+q.alpha+')';c.lineWidth=.45;c.stroke();}
    for(let i=0;i<3;i++){c.beginPath();c.moveTo(ax-5+i*.4,ay-7+i*2);c.quadraticCurveTo(ax+1,ay-4+i*2,ax+5-i*.4,ay-6+i*2);c.strokeStyle=i===1?'#48464c':'#17181e';c.lineWidth=.7;c.stroke();}
    c.restore();
   }
  }
 };
 leg(far,true);
 if(!skirt)walkShape(c,hero?'#29292c':'#3b4349',ink,c=>{
  c.moveTo(-15,-97+bob);c.quadraticCurveTo(0,-100+bob,14,-96+bob);
  c.quadraticCurveTo(17,-85+bob,11,-76+bob);c.quadraticCurveTo(0,-71+bob,-11,-76+bob);
  c.quadraticCurveTo(-16,-84+bob,-15,-97+bob);
 },.85);
 leg(near,false);
 const body=walkBodyPose(t);
 c.save();c.translate(body.sway,bob-18.5);c.translate(0,-94);c.rotate(body.lean);c.translate(0,94);c.scale(hero?1.04:kind===3?1.06:kind===1?.91:1,.90);
 if(hero){walkHeroUpper(c,t,ink);c.restore();return;}
 const arm=walkCrowdArmPose(t,-1,kind,accent);
 if(!hero){walkLimb(c,[arm.shoulder[0],arm.shoulder[1]-5],arm.elbow,arm.hand,7,5.4,3.8,'#3f474f',ink);circle(c,arm.hand[0],arm.hand[1]+1.5,3.6,skin,ink,.65);}
 // Neck connects the face to shoulders; the silhouette has a real nose,
 // jaw, ear, hairline, shoulder slope, cuffs and clothing folds.
 walkShape(c,skin,ink,c=>{c.moveTo(-5,-146);c.lineTo(6,-143);c.lineTo(7,-132);c.quadraticCurveTo(1,-126,-8,-133);c.lineTo(-7,-141);});
 const garment=walkGarmentMotion(t,kind);
 if(longHair)walkShape(c,hair,ink,c=>{c.moveTo(-17,-165);c.quadraticCurveTo(-22,-143,-16,-124);c.quadraticCurveTo(-7+garment.hair,-109,2+garment.hair*.45,-125);c.quadraticCurveTo(1,-143,7,-151);c.lineTo(6,-168);});
 if(skirt){const sway=(near.ankle[0]-far.ankle[0])*.10+body.cloth*.7+garment.hem;
  walkShape(c,kind===4?'#535c65':'#414951',ink,c=>{c.moveTo(-13,-94);c.quadraticCurveTo(-15,-77,-19+sway,-34);c.quadraticCurveTo(-10+sway,-30,-2+sway,-32);c.quadraticCurveTo(8+sway,-29,18+sway,-35);c.quadraticCurveTo(13,-63,11,-95);});
  c.save();c.beginPath();c.moveTo(-8,-88);c.quadraticCurveTo(-9,-64,-12+sway,-37);c.strokeStyle='#656d75';c.lineWidth=.9;c.stroke();c.beginPath();c.moveTo(7,-87);c.quadraticCurveTo(8,-62,10+sway,-38);c.strokeStyle='#343b41';c.lineWidth=.8;c.stroke();c.restore();
 }
 const coatContour=walkCrowdCoatContour(t,kind),torso=grad(c,-18,-130,18,-67,[[0,coat],[.60,coat],[1,kind===3?'#3d444c':'#495159']]);
 walkShape(c,torso,ink,c=>{c.moveTo(-9,-134);c.bezierCurveTo(-17,-134,-23,-127,-22,-116);c.quadraticCurveTo(-21,-96,-18,-82);c.quadraticCurveTo(-21,-72,coatContour.left,coatContour.bottom);c.quadraticCurveTo(1,-63,coatContour.right,coatContour.bottom);c.quadraticCurveTo(21,-71,17,-83);c.quadraticCurveTo(18,-104,14,-120);c.quadraticCurveTo(9,-132,-2,-134);});
 {
  const p=walkCrowdArmPose(t,1,kind,accent);
  if(skirt){if(kind===4){walkLimb(c,[-5,-124],[4,-105],[7,-91],6.4,4.3,2.8,coat,ink);circle(c,7,-90,3,skin,ink,.7);}else{walkLimb(c,[p.shoulder[0],p.shoulder[1]-5],p.elbow,p.hand,6.5,4.8,3.3,coat,ink);circle(c,p.hand[0],p.hand[1]+1.5,3.5,skin,ink,.65);}}
  else if(kind===3){walkLimb(c,[-8,-122],[-7,-97],[10,-82],7.1,5.5,3.6,coat,ink);line(c,[[8,-91],[13,-83]],ink,.9);}
  else{walkLimb(c,[p.shoulder[0],p.shoulder[1]-5],p.elbow,p.hand,7.5,5.6,3.8,coat,ink);circle(c,p.hand[0],p.hand[1]+1.5,4,skin,ink,.65);}
  const hem=walkCoatHemSeam(coatContour);c.save();c.strokeStyle='#68717b';c.lineWidth=.65;c.beginPath();c.moveTo(...hem[0]);c.quadraticCurveTo(...hem[1],...hem[2]);c.stroke();c.restore();
  line(c,[[-14,-116],[-11,-96],[-12,-73]],'#363c44',.9);
  walkShape(c,'#3a4148',null,c=>{c.moveTo(-19,-117);c.quadraticCurveTo(-15,-101,-14,-88);c.lineTo(-10,-74);c.quadraticCurveTo(-19,-72,-19,-84);});
  line(c,[[11,-114],[10+body.cloth*.4,-100],[14,-91]],'#6a737c',.65);walkClothingFoldInk(c,t,kind);walkCoatSeamInk(c,t,kind);
  if(kind===1){walkShape(c,'#8b969e',ink,c=>{c.moveTo(-8,-133);c.lineTo(2,-127);c.lineTo(7,-132);c.lineTo(9,-119);c.lineTo(0,-123);c.lineTo(-7,-118);},.75);line(c,[[5,-121],[8,-109],[8,-85]],'#3c434a',.8);for(let z=0;z<4;z++)circle(c,8,-114+z*8,.7,'#3c434a');}
  else{line(c,[[-13,-129],[-2,-123],[8,-126]],'#717a83',1.1);}
  if(kind===5){line(c,[[-16,-81],[-10,-86],[-4,-86]],'#2c343a',1.2);line(c,[[8,-116],[11,-109]],'#7e8991',.85);}
  if(kind===4||kind===5){const bag=walkBagPose(t,kind);line(c,[[-2,-130],[bag.x,bag.y]],ink,1.9);c.save();c.translate(bag.x,bag.y);c.rotate(bag.angle);c.scale(1,bag.stretch);c.translate(-bag.x,-bag.y);walkShape(c,'#394047',ink,c=>{c.moveTo(4,-102);c.lineTo(15,-101);c.quadraticCurveTo(22,-82,18,-77);c.lineTo(1,-78);c.quadraticCurveTo(-1,-87,4,-102);});line(c,[[4,-96],[14,-95],[17,-89]],'#78808a',.65);c.restore();}
 }
 // Compact, distinct anime profiles: forehead, bridge of nose, lips,
 // jaw and ear are not a single round mannequin head.
 const headShift=kind===2?1:kind===4?-1:0;
 c.save();c.translate(headShift+body.head*.35,-139);c.rotate(body.headTilt*.7);c.translate(0,139+body.head*.22);
 const face=skin;
 walkShape(c,face,ink,c=>{c.moveTo(-10,-164);c.bezierCurveTo(-9,-173,1,-176,9,-171);c.quadraticCurveTo(14,-167,13,-160);c.lineTo(14,-156);c.quadraticCurveTo(15,-154,18,-151);c.lineTo(14,-149);c.lineTo(15,-147);c.lineTo(13,-145);c.quadraticCurveTo(13,-140,8,-139);c.quadraticCurveTo(1,-139,-5,-145);c.quadraticCurveTo(-12,-150,-10,-164);},.88);
 walkShape(c,hero?'#c58d6a':'#7c8791',null,c=>{c.moveTo(-9,-162);c.quadraticCurveTo(-6,-153,-2,-149);c.lineTo(1,-141);c.quadraticCurveTo(-6,-143,-9,-148);c.lineTo(-11,-159);});
 if(kind===2){
  walkShape(c,hair,ink,c=>{c.moveTo(-17,-149);c.quadraticCurveTo(-20,-162,-14,-171);c.quadraticCurveTo(-4,-180,8,-172);c.quadraticCurveTo(16,-169,14,-159);c.quadraticCurveTo(9,-160,6,-166);c.lineTo(5,-159);c.quadraticCurveTo(1,-158,-2,-152);c.lineTo(1,-144);c.quadraticCurveTo(-9,-140,-17,-149);},.9);
 }else if(longHair){
  walkShape(c,hair,ink,c=>{c.moveTo(-13,-146);c.quadraticCurveTo(-20,-159,-13,-172);c.quadraticCurveTo(-3,-180,10,-172);c.quadraticCurveTo(17,-165,13,-158);c.quadraticCurveTo(8,-160,7,-166);c.quadraticCurveTo(5,-157,0,-154);c.quadraticCurveTo(-3,-150,-1,-139);c.quadraticCurveTo(-9,-136,-13,-146);},.9);
  line(c,[[-13,-167],[-15,-155],[-12,-144]],'#6a7279',.8);
 }else{
  walkShape(c,hair,ink,c=>{c.moveTo(-14,-149);c.quadraticCurveTo(-19,-158,-13,-168);c.quadraticCurveTo(-15,-174,-4,-176);c.quadraticCurveTo(5,-179,12,-173);c.quadraticCurveTo(19,-170,15,-162);c.lineTo(11,-159);c.lineTo(9,-166);c.quadraticCurveTo(4,-169,-2,-165);c.lineTo(-5,-155);c.lineTo(-10,-153);},.9);
  line(c,[[-11,-169],[-3,-174],[8,-173]],'#6e777e',.8);
 }
 // Taper the near fringe across the temple; vary the cut between walkers.
 if(kind===1||kind===3){
  walkShape(c,hair,null,c=>{c.moveTo(-11,-168);c.quadraticCurveTo(-4,-177,8,-170);
   c.lineTo(14,-164);c.quadraticCurveTo(9,-165,6,-161);c.lineTo(4,-164);
   c.quadraticCurveTo(1,-157,-4,-155);c.lineTo(-3,-161);c.lineTo(-8,-157);});
 }else if(kind===5){
  const trail=body.hair+garment.hair*.45;
  walkShape(c,hair,ink,c=>{c.moveTo(-14,-160);c.quadraticCurveTo(-24,-161,-23,-148);
   c.quadraticCurveTo(-22,-136,-27+trail,-129);c.quadraticCurveTo(-18,-131,-15,-143);
   c.quadraticCurveTo(-12,-149,-12,-156);},.65);
 }
 // Narrow anime eye with upper lash, iris and brow, no cartoon dot.
 const faceDetail=walkFaceDetail(t,kind),opening=faceDetail.open;c.save();c.translate(0,-156);c.scale(1,opening);c.translate(0,156);
 walkShape(c,hero?'#f9e8d8':'#a6b0b8',null,c=>{c.moveTo(8,-156);c.quadraticCurveTo(11,-158,14,-156);c.quadraticCurveTo(12,-153,9,-154);});
 circle(c,12,-155.5,.85,'#3b424a');if(faceDetail.iris>.12){c.save();c.globalAlpha=faceDetail.iris;circle(c,12.25,-155.8,.28,'#e8edf2');c.restore();}
 line(c,[[8,-156],[11,-157],[14,-156]],ink,.8);c.restore();
 line(c,[[9,-159.5],[12,-160+faceDetail.brow],[14,-159]],ink,.65);
 line(c,[[12,-146],[14,-146]],hero?'#9e5c4b':ink,.65);
 c.beginPath();c.ellipse(-3,-153,3.1,4.2,-.18,0,TAU);c.fillStyle=face;c.fill();c.strokeStyle=ink;c.lineWidth=.7;c.stroke();
 line(c,[[-3,-155],[-1,-153],[-3,-151]],hero?'#b97757':'#5f6870',.7);

 c.restore();
 c.restore();
}
const walkLayerSurfaces=new Map();
export function walkRasterScale(k,density){return Math.min(6.4,Math.max(3.2,Math.ceil(k*density/1.6)*1.6));}
function streetWalker(c,x,y,k,t,front,dir,variant=0,accent=0,alpha=1,blur=0,steps=null){
 if(alpha<=0)return;
 // Composite an entire person once; per-path alpha/filter would create seams.
 const tr=c.getTransform(),density=Math.max(Math.hypot(tr.a,tr.b),Math.hypot(tr.c,tr.d)),scale=walkRasterScale(k,density),rw=Math.round(90*scale),rh=Math.round(200*scale);
 if(!walkLayerSurfaces.has(scale))walkLayerSurfaces.set(scale,stageCanvas(c,rw,rh));
 const surface=walkLayerSurfaces.get(scale),g=surface.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,rw,rh);g.save();g.translate(45*scale,190*scale);g.scale(scale,scale);walkProfile(g,t,front,variant,accent,steps);g.restore();
 c.save();c.globalAlpha*=alpha;if(blur>0)c.filter='blur('+blur+'px)';
 c.translate(x,y);c.scale(dir,1);c.drawImage(surface,-45*k,-190*k,90*k,200*k);c.restore();
}
export function walkLayout(w,h){
 const u=Math.min(w,h),k=u*.00305;
 return {ground:h*.823,k,leadScale:k*(socialShape(w,h)?(w===h?1.09:1.16):w<h?1.28:1)};
}
export function foregroundWalkerLevels(s){return spectrumLevels(s,{},2);}
// Keep a dedicated text rectangle clear of the lead character and foreground.
// The existing short-title treatment remains unchanged.
export function walkLyricLayout(w,h){
 const u=Math.min(w,h),portrait=w<h;
 return {x:w/2,y:h*(portrait?.103:.102),w:w*.86,h:h*.145,size:Math.min(u*.062,w*.067)};
}
export function lyricLineProgress(str,t){
 if(lyricAt(str,t)===null)return null;
 const entries=lyricCache.get(str);
 let lo=0,hi=entries.length;
 while(lo<hi){const mid=(lo+hi)>>>1;if(entries[mid][0]<=t)lo=mid+1;else hi=mid;}
 if(!lo||lo===entries.length)return null;
 const start=entries[lo-1][0],end=entries[lo][0];
 return end>start?clamp((t-start)/(end-start)):null;
}
function walkLyricInk(c,value,x,y,max,progress,size){
 const width=Math.min(max,c.measureText(value).width);
 c.fillStyle='#f6f7fb';c.fillText(value,x,y,max);
 if(progress===null||progress<=0||width<=0)return;
 c.save();try{
  c.beginPath();c.rect(x-width/2,y-size,width*clamp(progress),2*size);c.clip();
  c.fillStyle='#ed873d';c.fillText(value,x,y,max);
 }finally{c.restore();}
}
function drawWalkLyric(c,value,w,h,s,progress=null,alpha=1,customFont=null){
 if(!value)return;
 const box=walkLyricLayout(w,h),font=customFont||'Segoe Print, Segoe Script, Noto Serif, DejaVu Serif, Times New Roman, serif';
 c.save();try{c.globalAlpha*=alpha;
  c.font='italic 400 '+box.size+'px '+font;
  if(!/[\r\n]/.test(value)&&c.measureText(value).width<=box.w){
   c.textAlign='center';c.textBaseline='middle';c.shadowColor='#315b88';c.shadowBlur=2+2*s.energy;
   walkLyricInk(c,value,w/2,h*.15,box.w,progress,box.size);
   return;
  }
  c.translate(box.x,box.y);
  const layout=layoutText(c,value,box.w,box.h,box.size,{font,italic:true,weight:'400',lineHeight:1.12});
  c.beginPath();c.rect(-box.w/2,-box.h/2,box.w,box.h);c.clip();
  c.font='italic 400 '+layout.size+'px '+font;c.textAlign='center';c.textBaseline='middle';
  c.shadowColor='#315b88';c.shadowBlur=2+2*s.energy;
  const step=layout.size*layout.lineHeight,first=-(layout.lines.length-1)*step/2;
  const widths=layout.lines.map(line=>Math.min(box.w,c.measureText(line).width));
  let travelled=progress===null?0:progress*widths.reduce((a,b)=>a+b,0);
  for(let i=0;i<layout.lines.length;i++){
   walkLyricInk(c,layout.lines[i],0,first+i*step,box.w,progress===null?null:clamp(travelled/Math.max(1,widths[i])),layout.size);
   travelled-=widths[i];
  }
 }finally{c.restore();}
}
export function walkCreditBoxes(w,h){
 const u=Math.min(w,h);
 const social=socialShape(w,h);
 return {artist:{x:w/2,y:h*.875,shortY:h*.88,w:w*.9,h:h*.06,size:u*(social?.025:.022)},
  track:{x:w/2,y:h*.945,shortY:h*(social?.94:.91),w:w*.9,h:h*.06,size:u*(social?.021:.018)}};
}
export function walkFocusOpacity(x,cx,u,minOpacity,span){return minOpacity+(1-minOpacity)*walkSmooth((Math.abs(x-cx)-u*.055)/(u*span));}
export function walkContactShadow(level){return 1+.12*clamp(level||0);}
export function walkDepthLight(depth,level){const v=clamp(level||0),d=clamp(depth/2);return {alpha:(.14+.12*v)*(1-.55*d),spread:1+.14*v};}
export function walkShadowOpacity(a,level,visible=a.alpha){return clamp(visible)*walkDepthLight(a.depth,level).alpha;}
function walkDepthShadow(c,a,level,visible=a.alpha){const q=walkDepthLight(a.depth,level);c.save();c.globalAlpha=walkShadowOpacity(a,level,visible);c.translate(a.x,a.ground-a.scale*4);c.scale(1,.19);glow(c,0,0,a.scale*25*q.spread,'#14365a');c.restore();}
export function walkSupportCenter(p){const angle=Number(p.footAngle)||0,f=walkSmooth(clamp((angle+.09)/.18)),pivot=-8+26*f;return p.ankle[0]+pivot*Math.cos(angle)-4*Math.sin(angle);}
export function walkContactEnvelope(p){if(!p.stance)return 0;if(!Number.isFinite(p.phase))return 1;const q=clamp(p.phase/walkStance);return walkSmooth(q/.12)*walkSmooth((1-q)/.16);}
export function walkFootContacts(steps,x,y,k,dir,alpha=1){return steps.filter(p=>p.stance).map(p=>{const center=p.ankle[0]+(walkSupportCenter(p)-p.ankle[0])*.55;return {x:x+dir*center*k,y:y+Math.max(0,p.ankle[1]+8)*k,r:k*14,alpha:clamp(alpha)*.43*walkContactEnvelope(p)};});}
export function walkSolePressure(steps,x,y,k,dir,alpha=1){return steps.filter(p=>p.stance).map(p=>{const a=clamp((p.footAngle+.28)/.58),toe=clamp((a-.48)/.52),heel=clamp((.52-a)/.52);return {x:x+dir*walkSupportCenter(p)*k,y:y+k*.8,r:k*(6+3*(1-toe-heel)),alpha:clamp(alpha)*(.28+.22*Math.max(heel,toe))*walkContactEnvelope(p)};});}
function walkContactInk(c,steps,x,y,k,dir,alpha){for(const q of walkFootContacts(steps,x,y,k,dir,alpha)){if(q.alpha<=0)continue;c.save();c.globalAlpha=q.alpha;c.translate(q.x,q.y);c.scale(1,.12);glow(c,0,0,q.r,'#123b697f');c.restore();}for(const q of walkSolePressure(steps,x,y,k,dir,alpha)){if(q.alpha<=0)continue;c.save();c.globalAlpha=q.alpha;c.translate(q.x,q.y);c.scale(1,.15);glow(c,0,0,q.r,'#142d50c0');c.restore();}}
function walk(c,w,h,s,t,m,img,p){
 const {ground,k,leadScale}=walkLayout(w,h),u=Math.min(w,h),cx=w/2,leadTime=t*.48;
 rect(c,0,0,w,h,grad(c,0,0,0,h,[[0,'#4d8dcc'],[.36,'#509ce5'],[.72,'#4485c7'],[1,'#224b76']]));
 const sky=c.createRadialGradient(cx,h*.27,u*.05,cx,h*.33,Math.max(w,h)*.68);
 sky.addColorStop(0,'#65b1ff75');sky.addColorStop(.55,'#458acf12');sky.addColorStop(1,'#17375b75');rect(c,0,0,w,h,sky);
 const floor=grad(c,0,h*.70,0,h,[[0,'#22476e00'],[.65,'#22476e24'],[1,'#102b4b55']]);rect(c,0,h*.70,w,h*.30,floor);
 const bands=spectrumLevels(s,{},11),frontBands=foregroundWalkerLevels(s),hit=clamp(Math.max(fx(s,'walk',s.beat),(s.rhythm||0)*.65));
 const people=walkLanes.map((_,i)=>walkTraffic(w,h,t,i,leadScale)).filter(a=>a.alpha>0);
 // Occlusion is determined by ground/depth, never by direction or list order.
 const social=socialShape(w,h),focusFade=a=>a.ground>ground?walkFocusOpacity(a.x,cx,u,social?.18:.64,.23):1;
 const draw=(a,i)=>{const level=bands[i]||0,alpha=a.alpha*(.95+.05*level)*focusFade(a);
  c.save();c.globalAlpha=alpha*.42;c.translate(a.x,a.ground+2);c.scale(1,.13);glow(c,0,0,a.scale*29*walkContactShadow(level),'#193d6675');c.restore();
  const steps=walkStepPair(a.phaseTime);walkDepthShadow(c,a,level,alpha);walkContactInk(c,steps,a.x,a.ground,a.scale,a.dir,alpha);streetWalker(c,a.x,a.ground,a.scale,a.phaseTime,false,a.dir,a.kind,level*.3,alpha,a.blur,steps);};
 const behind=[],ahead=[],foreground=[];
 for(const a of people)(a.depth===2?foreground:a.ground<=ground?behind:ahead).push(a);
 for(const group of [behind,ahead,foreground])group.sort((a,b)=>a.ground-b.ground);
 for(const a of behind)draw(a,a.index);
 c.save();c.translate(cx,ground+u*.007);c.scale(1,.13);glow(c,0,0,leadScale*(35+2*hit),'#193b657f');c.restore();
 // Lead faces left and walks in place in the image; the imaginary moving
 // ground preserves the same stance as translating passers-by.
 const leadSteps=walkStepPair(leadTime);walkContactInk(c,leadSteps,cx,ground,leadScale,-1,1);
 streetWalker(c,cx,ground,leadScale,leadTime,true,-1,0,hit,1,0,leadSteps);
 for(const a of ahead)draw(a,a.index);
 for(const a of foreground){
  const alpha=a.alpha*(.94+.06*frontBands[a.dir===1?0:1])*walkFocusOpacity(a.x,cx,u,social?.12:.52,.25);
  c.save();c.globalAlpha=alpha*.29;c.translate(a.x,a.ground+u*.002);c.scale(1,.12);glow(c,0,0,a.scale*33*walkContactShadow(frontBands[a.dir===1?0:1]),'#193d6660');c.restore();
  const steps=walkStepPair(a.phaseTime);walkContactInk(c,steps,a.x,a.ground,a.scale,a.dir,alpha*.6);streetWalker(c,a.x,a.ground,a.scale,a.phaseTime,false,a.dir,a.kind,0,alpha,a.blur,steps);
 }
 const lyric=walkLyric(m,t),phase=sunsetLyricPhase(m.lyrics,t),fade=phase.timed&&phase.text===lyric?walkSmooth(phase.elapsed/.15)*walkSmooth(phase.remaining/.18):1;
 withTextField(c,m,lyricAt(m.lyrics,t)===null?'title':'lyrics',walkLyricLayout(w,h),font=>drawWalkLyric(c,lyric,w,h,s,lyricLineProgress(m.lyrics,t),fade,font));const credits=walkCreditBoxes(w,h);
 c.save();let wraps;try{wraps=[['artist',credits.artist],['track',credits.track]].some(([key,box])=>{const value=String(m[key]??'');c.font='400 '+box.size+'px Arial, sans-serif';return /[\r\n]/.test(value)||c.measureText(value).width>box.w;});}finally{c.restore();}
 if(wraps){delete credits.artist.shortY;delete credits.track.shortY;}
 styledCaption(c,m,'artist',credits.artist,[{weight:'400'}]);styledCaption(c,m,'track',credits.track,[{color:'#e0eefb',weight:'400'}]);
}
function studioSpeaker(c,x,y,r,s,light,neon=false,driver='bass'){
 const pulse=speakerPulse(s,driver);
 speaker(c,x,y,r,s,light,pulse);
 const accent=clamp(Math.max(s.beat,s.rhythm||0)),rr=r*(1+.038*pulse);
 c.save();
 c.beginPath();c.arc(x,y,r*.72,0,TAU);c.clip();
 for(let j=0;j<24;j++){let a=j*TAU/24;line(c,[[x+Math.cos(a)*r*.34,y+Math.sin(a)*r*.34],[x+Math.cos(a)*r*.70,y+Math.sin(a)*r*.70]],'rgba(160,166,182,.075)',.65);}
 let g=c.createRadialGradient(x-r*.13,y-r*.16,r*.03,x,y,r*.34);g.addColorStop(0,'#4e505e');g.addColorStop(.52,'#22232a');g.addColorStop(1,'#0a0b12');
 circle(c,x,y,r*.29*(1+.04*pulse),g,'#11121a',1.4);
 c.restore();
 circle(c,x,y,rr*.78,null,'#07090d',Math.max(1,r*.045));
 c.save();c.globalAlpha=.34+.44*pulse;
 if(neon){c.shadowColor=light;c.shadowBlur=Math.min(18,r*.14)*(1+.35*accent);circle(c,x,y,r*.91,null,light,Math.max(1.2,r*.042));c.shadowBlur=0;circle(c,x,y,r*.91,null,'#f8edff',Math.max(.55,r*.009));}
 else{c.beginPath();c.arc(x,y,r*.91,-2.85,-.35);c.strokeStyle=light;c.lineWidth=Math.max(1,r*.016);c.stroke();}
 c.restore();
}
function glassSheen(c,x,y,w,h,strength=.12){
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
 const g=grad(c,x,y,x+w,y+h,[[0,'rgba(255,255,255,0)'],[.25,'rgba(255,255,255,0)'],[.42,'rgba(235,246,255,.6)'],[.48,'rgba(255,255,255,.04)'],[1,'transparent']]);
 c.globalAlpha=strength;poly(c,[[x-w*.1,y],[x+w*.72,y],[x+w*.18,y+h],[x-w*.35,y+h]],g);c.restore();
}
// Scene 04: fixed architectural surfaces in a shared projected coordinate system.
const clubArt=new Map(),clubSurfaces=new Map();
const clubLerp=(a,b,t)=>a+(b-a)*t;
function clubProject(q,u,v){
 return [clubLerp(clubLerp(q[0][0],q[1][0],u),clubLerp(q[3][0],q[2][0],u),v),clubLerp(clubLerp(q[0][1],q[1][1],u),clubLerp(q[3][1],q[2][1],u),v)];
}
function clubFace(q,u,v,du,dv){return [clubProject(q,u,v),clubProject(q,u+du,v),clubProject(q,u+du,v+dv),clubProject(q,u,v+dv)];}
const clubPanels=[
 [[292,137],[438,138],[426,494],[250,494]],
 [[639,138],[783,137],[824,494],[650,494]],
 [[160,0],[292,137],[250,494],[62,537]],
 [[783,137],[914,0],[1016,537],[824,494]]
];
const clubRacks=[[[0,0],[160,0],[62,537],[0,559]],[[914,0],[1074,0],[1074,559],[1016,537]]];
// Measured screen-space silhouettes at the fixed reference viewpoint.
// Side rows occupy different heights and have tilted ellipses, not a uniform grid.
const clubBackRings=[
 [317,161,15,13,0,'port'],[350,161,15,13,0,'port'],[383,161,15,13,0,'port'],[416,161,15,13,0,'port'],
 [318,269,32,31,0,'cyan'],[392,269,32,31,0,'cyan'],
 [348,351,37,38,0,'pink'],[342,445,40,41,0,'pink']
];
const clubSideRings=[
 [179,31,9,17,-.33,'port'],[199,53,9,16,-.32,'port'],[216,73,8,15,-.29,'port'],[231,94,7,13,-.27,'port'],
 [161,189,21,33,-.16,'cyan'],[202,217,17,29,-.13,'cyan'],[248,238,14,26,-.08,'cyan'],
 [162,311,34,51,.12,'pink'],[241,341,22,44,.04,'pink'],[140,446,35,58,.16,'pink'],[226,445,24,45,.08,'pink']
];
function clubDriverSpecs(index){
 const side=index>=2,mirror=index%2===1;
 return (side?clubSideRings:clubBackRings).map(([x,y,rx,ry,angle,kind],i)=>({x:mirror?1074-x:x,y,rx,ry,angle:mirror?-angle:angle,kind,band:i<4?i:i-4}));
}
export function clubRingGeometry(index){return clubDriverSpecs(index).map(d=>({...d}));}
export function clubCabinetLayout(w,h){
 const portrait=w<h,pw=w*(portrait?.32:.21),sw=w*(portrait?.15:.145),front=pw/2+sw*.51,rear=front+sw*.91;
 return {pw,sw,cabinets:[-1,1].map(side=>({side,frontX:w/2+side*front,rearX:w/2+side*rear}))};
}
export function clubPortLevels(s){return spectrumLevels(s,{curve:'soft'},16);}
export function clubPhotoLayout(w,h){
 const social=socialShape(w,h),portrait=w<h||!!social,scale=social?Math.min(w/1074,h/730):portrait?w/700:Math.min(w/1074,h/600)*1.055,ox=(w-1074*scale)/2,oy=portrait?h*.46-300*scale:(h-600*scale)/2;
 const x=portrait?397:458,ww=portrait?280:167,yy=portrait?143:181,hh=portrait?270:159;
 return {x:ox+x*scale,y:oy+yy*scale,w:ww*scale,h:hh*scale,panelX:ox+(portrait?386:440)*scale,panelY:oy+(portrait?428:359)*scale,panelW:(portrait?302:204)*scale,panelH:(portrait?104:116)*scale,scale,ox,oy,portrait};
}
export function clubCaptionBoxes(w,h){
 const f=clubPhotoLayout(w,h),size=Math.min(f.panelW*.072,f.panelH*.17);
 return {artist:{x:f.panelX+f.panelW*.375,y:f.panelY+f.panelH*.22,w:f.panelW*.64,h:f.panelH*.14,size},
 track:{x:f.panelX+f.panelW*.375,y:f.panelY+f.panelH*.34,w:f.panelW*.64,h:f.panelH*.088,size:size*.66}};
}
export function clubLightCue(t,s){
 const cycle=5.15,phase=((t%cycle)+cycle)%cycle,fade=.30,sm=x=>{x=clamp(x);return x*x*(3-2*x);};
 const mix=1-sm((phase-3.56)/fade)*sm((cycle-phase)/fade);
 const energy=clamp(s.energy||0),accent=clamp(Math.max(s.beat||0,s.rhythm||0));
 return {mix,hot:mix>=.5,level:clamp(.28+.44*energy*(1+.18*(1-energy))+.28*accent)};
}
// Extra light only on measured bass attacks; retain the independent color cycle.
export function clubSpotGain(s){
 const amount=s.clubBassPulse?.amount;
 return 1+.34*clamp(Number.isFinite(amount)?amount:0);
}
export function clubLightColor(mix){
 const f=clamp(mix),a=[96,137,239],b=[247,51,119];
 return '#'+a.map((v,i)=>Math.round(v+(b[i]-v)*f).toString(16).padStart(2,'0')).join('');
}
export function clubBeamPose(t,i,level=0){
 const x=[279,380,480,591,692,795][i],y=48,side=i<3?-1:1;
 const tx=clamp(x+side*58+Math.sin(t*1.55+i*.87)*155+Math.sin(t*.71-i*.48)*57,65,1009);
 const floorY=clubFloorEdge(tx);
 return {x,y,tx,ty:Math.max(floorY+10,529+17*Math.sin(t*.69+i*.97)),spread:48+22*clamp(level),level:clamp(level)};
}
function clubLocalEllipse(c,x,y,rx,ry,fill,stroke,width=1){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
// A fixed mounting ring and elastic diaphragm: no motion of the cabinet.
export function clubMembrane(s,kind,t=0,band=0){
 const bass=clamp(Number(s.bass)||0),sub=clamp(Number(s.sub)||0),beat=clamp(Number(s.beat)||0);
 const hit=clamp(Number(s.clubBassPulse?.amount)||0);
 const drive=clamp(.58*bass+.22*sub+.20*beat+.30*hit);
 const phase=Number.isFinite(t)?t:0,flex=drive*(1+.25*(1-drive))*(.72+.28*Math.sin(phase*TAU*7.2+band*.38));
 const range=kind==='pink'?.135:.092;
 return {drive,scale:1+range*flex,offset:.018*flex,shade:.19*flex};
}
export function clubConeEdgeLight(drive){const v=clamp(drive||0);return .22*v*(1+.25*(1-v));}
function clubDriverArt(c,rx,ry,im,pose=null){
 if(!im||im.width!==128||im.height!==128)return false;
 c.save();
 // The outer image is stationary. Only the inner cone is resampled.
 c.beginPath();c.ellipse(0,0,rx*.925,ry*.925,0,0,TAU);c.clip();
 if(!pose)c.drawImage(im,-rx,-ry,rx*2,ry*2);
 else{
  c.beginPath();c.ellipse(0,0,rx*.735,ry*.735,0,0,TAU);c.clip();
  const k=pose.scale;c.drawImage(im,-rx*k,-ry*k+ry*pose.offset,rx*2*k,ry*2*k);
  if(pose.drive>0){
   const g=c.createRadialGradient(-rx*.22,-ry*.27,0,0,0,Math.max(rx,ry)*.75);
   g.addColorStop(0,'rgba(221,217,235,'+pose.shade+')');g.addColorStop(1,'rgba(0,0,0,0)');
   clubLocalEllipse(c,0,0,rx*.735,ry*.735,g,null);
  }
 }
 c.restore();return true;
}
export function clubPortInnerLight(drive){return .36*clamp(drive||0);}
export function clubCapReflection(pose){const v=clamp(pose.drive||0);return {rx:.21*pose.scale,ry:.21*pose.scale,y:pose.offset,alpha:.31*v};}
export function clubFallbackConePose(p){return {scale:clamp(p.scale,1,1.15),offset:clamp(p.offset,0,.025),shade:clamp(p.shade,0,.19)};}
function clubFallbackConeInk(c,rx,ry,pose){const p=clubFallbackConePose(pose);c.save();c.beginPath();c.ellipse(0,0,rx*.83,ry*.83,0,0,TAU);c.clip();c.scale(rx,ry);c.translate(0,p.offset);c.scale(p.scale,p.scale);const g=c.createRadialGradient(-.18,-.23,.025,0,0,.76);g.addColorStop(0,'#5a5560');g.addColorStop(.40,'#34313c');g.addColorStop(1,'#0b0e17');clubLocalEllipse(c,0,0,.71,.71,g,null);c.strokeStyle='#a8a0ad38';c.lineWidth=.007;c.beginPath();for(let j=0;j<48;j++){const a=j*TAU/48;c.moveTo(Math.cos(a)*.33,Math.sin(a)*.33);c.lineTo(Math.cos(a)*.69,Math.sin(a)*.69);}c.stroke();c.restore();}
export function clubSuspensionProfile(p){const scale=clamp(p.scale||1,.85,1.15),offset=clamp(p.offset||0,-.04,.04),v=clamp(p.drive||0);return Array.from({length:5},(_,i)=>{const f=i/4;return {radius:.735*scale*(1-f)+.91*f,y:offset*(1-f),alpha:(.08+.27*v)*(1-.35*f)};});}
function clubSuspensionInk(c,rx,ry,p){c.save();c.strokeStyle='#a6a2ad';c.lineWidth=.75;for(const q of clubSuspensionProfile(p)){c.globalAlpha=q.alpha;c.beginPath();c.ellipse(0,ry*q.y,rx*q.radius,ry*q.radius,0,0,TAU);c.stroke();}c.restore();}
function clubRing(c,q,d,index,signal,ports,im=null,t=0){
 const {x,y,rx,ry,angle,kind}=d,port=kind==='port',col=port?'#d99c40':kind==='cyan'?'#48b6d7':'#e94983';
 c.save();c.translate(x,y);c.rotate(angle);
 if(!signal){
  // Recessed cabinet opening, metal surround, rubber roll, cone and dust cap.
  const rim=grad(c,-rx,-ry,rx,ry,[[0,'#77727b'],[.22,'#383840'],[.55,'#131722'],[.80,'#4a3a47'],[1,'#15141d']]);
  clubLocalEllipse(c,0,1,rx*1.11,ry*1.10,'#101018','#38333f',1.2);
  clubLocalEllipse(c,0,0,rx*1.045,ry*1.045,rim,'#76636c65',.9);
  clubLocalEllipse(c,0,0,rx*.99,ry*.99,'#201b24',col,port?1.6:3.2);
  clubLocalEllipse(c,0,0,rx*.89,ry*.89,'#13151e','#7e536d75',1);
  if(port){
   const g=c.createRadialGradient(-rx*.24,-ry*.28,0,0,0,Math.max(rx,ry)*.94);g.addColorStop(0,'#29252a');g.addColorStop(1,'#12141c');
   clubLocalEllipse(c,0,0,rx*.81,ry*.82,g,'#7a5c33',.65);
  }else if(!clubDriverArt(c,rx,ry,im)){
   // Elliptical shading follows the same transform as the membrane.
   c.save();c.scale(rx,ry);
   const roll=c.createRadialGradient(-.16,-.24,.12,0,0,1);roll.addColorStop(0,'#292a31');roll.addColorStop(.52,'#20212a');roll.addColorStop(.72,'#11151d');roll.addColorStop(.91,'#382b37');roll.addColorStop(1,'#16151e');
   clubLocalEllipse(c,0,0,.82,.82,roll,null);
   const cone=c.createRadialGradient(-.22,-.25,.04,0,0,.72);cone.addColorStop(0,'#41404a');cone.addColorStop(.35,'#30313a');cone.addColorStop(.76,'#171923');cone.addColorStop(1,'#0c1019');
   clubLocalEllipse(c,0,0,.71,.71,cone,null);
   for(let j=0;j<56;j++){const a=j*TAU/56;line(c,[[Math.cos(a)*.37,Math.sin(a)*.37],[Math.cos(a)*.70,Math.sin(a)*.70]],j%3===0?'#c0b3bf12':'#0b0e171c',.009);}
   const cap=c.createRadialGradient(-.10,-.12,.015,0,0,.34);cap.addColorStop(0,'#4a4954');cap.addColorStop(.50,'#292a32');cap.addColorStop(1,'#10141d');
   clubLocalEllipse(c,0,0,.30,.30,cap,'#0c1018',.018);c.restore();
  }
  c.beginPath();c.ellipse(0,0,rx*1.035,ry*1.035,0,Math.PI*1.04,Math.PI*1.77);c.strokeStyle='#d0b9c04d';c.lineWidth=port?.7:1.2;c.stroke();
 }else{
  const pose=clubMeasuredMembrane(signal,kind,t,d.band,index),drive=port?ports[index*4+d.band]:pose.drive;
  if(!port){if(!clubDriverArt(c,rx,ry,im,pose))clubFallbackConeInk(c,rx,ry,pose);clubConeMeshInk(c,rx,ry,pose);clubSuspensionInk(c,rx,ry,pose);clubSuspensionSegmentInk(c,rx,ry,pose,t);const edge=clubConeEdgeLight(pose.drive);if(edge>0){c.save();c.globalAlpha=edge;c.beginPath();c.ellipse(0,0,rx*.71*pose.scale,ry*.71*pose.scale,0,Math.PI*1.05,Math.PI*1.72);c.strokeStyle='#f7e7ef';c.lineWidth=.85;c.stroke();c.restore();}}
  if(port&&drive>0){c.save();c.globalAlpha=clubPortInnerLight(drive);c.shadowColor='#ffc66b';c.shadowBlur=4+3*drive;clubLocalEllipse(c,0,0,rx*.79,ry*.80,null,'#ffd39a',.8);c.restore();}
   if(!port){const p=clubCapReflection(pose);if(p.alpha>0){c.save();c.globalAlpha=p.alpha;c.beginPath();c.ellipse(0,ry*p.y,rx*p.rx,ry*p.ry,0,3.7,5.25);c.strokeStyle='#f8f0ff';c.lineWidth=.75;c.stroke();c.restore();}}
  c.globalAlpha=port?.38+.45*drive:.52+.46*drive;c.shadowColor=col;c.shadowBlur=port?5:10+7*drive;
  clubLocalEllipse(c,0,0,rx*.99,ry*.99,null,col,port?1.4:3.6+drive*.7);c.shadowBlur=0;
  c.globalAlpha=port?.27:.45+.26*drive;
  clubLocalEllipse(c,0,0,rx*.99,ry*.99,null,port?'#ffca67':kind==='cyan'?'#b6eaff':'#ff9ab9',port?.55:.8);
  if(!port&&!im){
   const cap=c.createRadialGradient(-rx*.08,-ry*.1,0,0,0,Math.max(rx,ry)*.35);cap.addColorStop(0,'#46424b');cap.addColorStop(1,'#141720');
   c.globalAlpha=.72;clubLocalEllipse(c,0,0,rx*.29*pose.scale,ry*.29*pose.scale,cap,'#1b1922',.8);
   c.globalAlpha=.26+.3*drive;clubLocalEllipse(c,0,0,rx*.73*pose.scale,ry*.73*pose.scale,null,'#9b687f',.9);
  }
 }
 c.restore();
}
function clubRoomArt(c,rw,rh,im=null){
 const key=rw+':'+(im?.width===128&&im?.height===128?'photo':'fallback');if(clubArt.has(key))return clubArt.get(key);
 const a=stageCanvas(c,rw,rh),g=a.getContext('2d');g.scale(rw/1074,rh/600);
 rect(g,0,0,1074,600,grad(g,0,0,0,600,[[0,'#14151d'],[.3,'#24232c'],[.79,'#171823'],[1,'#100b14']]));
 poly(g,[[160,0],[914,0],[783,137],[292,137]],grad(g,0,0,0,137,[[0,'#0b111c'],[.42,'#22232c'],[1,'#191c25']]));
 for(const f of [.12,.47,.78]){const lx=clubLerp(160,292,f),rx=clubLerp(914,783,f),y=137*f;poly(g,[[lx,y],[rx,y],[rx-5,y+11],[lx+5,y+11]],grad(g,0,y,0,y+11,[[0,'#4d4140'],[.24,'#282c36'],[1,'#0c1018']]));}
 for(const f of [0,.17,.34,.57,.81,1]){const lx=clubLerp(160,292,f),rx=clubLerp(914,783,f),y=137*f;rect(g,lx,y,rx-lx,5+4*(1-f),'#303844');line(g,[[lx,y],[rx,y]],'#68717a',1.2);}
 for(const f of [.06,.25,.41,.59,.75,.94]){const x=clubLerp(160,914,f),xx=clubLerp(292,783,f);line(g,[[x,0],[xx,137]],'#0a101a',10);line(g,[[x,0],[xx,137]],'#294955',6);line(g,[[x-2,0],[xx-2,137]],'#487386',1.4);}
 for(const [x0,x1,y0,y1,n] of [[207,867,18,43,14],[296,778,40,62,10]]){
  for(const y of [y0,y1]){line(g,[[x0,y+2],[x1,y+2]],'#0d121d',7);line(g,[[x0,y],[x1,y]],'#555b66',5);line(g,[[x0,y-1],[x1,y-1]],'#a9aeb5',1.4);}
  for(let j=0;j<n;j++){let x=clubLerp(x0,x1,j/n),xx=clubLerp(x0,x1,(j+1)/n);line(g,[[x,y0],[xx,y1]],'#171d29',4);line(g,[[x,y0],[xx,y1]],'#a0a2ab',1.7);line(g,[[x,y1],[xx,y0]],'#252a35',3.5);line(g,[[x,y1],[xx,y0]],'#67717b',1.3);circle(g,x,y0,1.6,'#adb1bb');}
 }
 for(let i=0;i<6;i++){const p=clubBeamPose(0,i);rounded(g,p.x-14,p.y-6,28,25,3,'#262933','#4a4752');rect(g,p.x-8,p.y+12,16,24,'#1d2028');}
 rect(g,290,98,494,39,grad(g,290,98,290,137,[[0,'#1c2028'],[1,'#30323b']]));
 for(const q of clubRacks){
  poly(g,q,'#262630');
  for(let j=0;j<23;j++){const v=j/23,hh=1/23;poly(g,clubFace(q,.025,v+.004,.95,hh-.009),j%2?'#33313b':'#2a2b34');line(g,[clubProject(q,.025,v+.006),clubProject(q,.975,v+.006)],'#79758055',.8);line(g,[clubProject(q,0,v),clubProject(q,1,v)],'#10151f',1.8);
   for(let k=0;k<17;k++){const p=clubProject(q,.055+k*.054,v+.019),r=.65+rnd(j*71+k)*.8;circle(g,p[0],p[1]+.65,r+ .3,'#10131b');circle(g,p[0],p[1],r,k%7===0?'#9a8990':'#53525c');if(k%7===0)circle(g,p[0]-.25,p[1]-.3,r*.32,'#e0cad0');}
   if(j%3!==2)for(let k=0;k<13;k++)poly(g,clubFace(q,.12+k*.034,v+.029,.022,.006),k<10?'#35b5db':'#236580');
  }
 }
 for(let i=0;i<clubPanels.length;i++){
  const q=clubPanels[i];poly(g,q,grad(g,0,0,0,537,[[0,'#29272e'],[.45,'#25242e'],[1,'#171a24']]));
  for(const v of [.15,.27,.49,.75]){line(g,[clubProject(q,0,v),clubProject(q,1,v)],'#0c1019',4);line(g,[clubProject(q,.02,v+.007),clubProject(q,.98,v+.007)],'#6d5a66',1.2);}
  // One connected cabinet: retain outside frame, suppress doubled corner dividers.
  const inside=i===0||i===3?0:1;for(const u of [.018,.982]){const seam=Math.abs(u-inside)<.05;line(g,[clubProject(q,u,0),clubProject(q,u,1)],seam?'#282730':'#11141e',seam?1.2:3.5);if(!seam)line(g,[clubProject(q,u+.008,0),clubProject(q,u+.008,1)],'#75636e50',.8);}
  for(let j=0;j<4;j++)for(const u of [.035,.965]){if(Math.abs(u-inside)<.06)continue;const v=.11+j*.25,p=clubProject(q,u,v);poly(g,clubFace(q,u-.022,v-.015,.044,.035),'#665866');line(g,[[p[0]-2,p[1]-2],[p[0]+2,p[1]+2]],'#a296a0',.7);circle(g,p[0],p[1],.9,'#282630');}
  line(g,[clubProject(q,.17,.25),clubProject(q,.83,.25)],'#9a6a35',1.8);
  for(const d of clubDriverSpecs(i))clubRing(g,q,d,i,null,null,im);
 }
 for(const p of [[[160,0],[62,537]],[[914,0],[1016,537]],[[438,137],[426,494]],[[639,137],[650,494]],[[292,137],[783,137]]]){
  g.save();g.shadowColor='#34c7ec';g.shadowBlur=9;line(g,p,'#2e98b9',3);g.shadowBlur=0;line(g,p,'#69c1d7',1);g.restore();}
 poly(g,[[438,138],[639,138],[650,494],[426,494]],grad(g,426,140,650,494,[[0,'#42404b'],[.07,'#181b25'],[.9,'#1d1b25'],[1,'#503345']]));poly(g,[[443,144],[634,144],[636,174],[441,174]],'#151820');
 line(g,[[445,144],[632,144]],'#54616c',1.4);poly(g,[[445,147],[537,147],[529,168],[454,168]],grad(g,0,147,0,168,[[0,'#34343e'],[1,'#0c1018']]));poly(g,[[544,147],[631,147],[623,168],[552,168]],grad(g,0,147,0,168,[[0,'#34343e'],[1,'#0c1018']]));line(g,[[540,144],[540,173]],'#54545e',2);
 for(const [x,y] of [[442,141],[638,141],[429,491],[649,491]])rect(g,x-3,y-2,7,5,'#6d7880');
 g.save();g.globalAlpha=.12;for(let i=0;i<7800;i++){let x=rnd(442+i*17)*1074,y=rnd(567+i*31)*492;rect(g,x,y,.65,.65,i%2?'#727887':'#03040a');}g.restore();
 clubArt.set(key,a);while(clubArt.size>4)clubArt.delete(clubArt.keys().next().value);return a;
}
function clubTime(t){const z=fmtTime(t);return z.length===4?'0'+z:z;}
export function clubTrackProgress(t,duration){return Number.isFinite(duration)&&duration>0&&Number.isFinite(t)?clamp(t/duration):0;}
export function clubDisplayDetail(v){return .25+.75*Math.sqrt(clamp(v||0));}
export function clubTipOpacity(v,height){return v>0?clubDisplayDetail(v)*clamp((height-.4)/1.2):0;}
export function clubDisplaySpectrum(s,x,w,base,h){const levels=spectrumLevels(s,{curve:'soft'},96),step=w/levels.length;return Array.from(levels,(v,i)=>{const f=i/(levels.length-1),height=v>0?Math.pow(v,.66)*h*(1-.19*f):0;return {x:x+i*step,y:base-height,width:Math.max(.5,step*.63),height,v};});}
function clubDisplay(c,s,t,m,img,portrait,duration){
 const photo=portrait?{x:397,y:143,w:280,h:270}:{x:458,y:181,w:167,h:159},panel=portrait?{x:386,y:428,w:302,h:104}:{x:440,y:359,w:204,h:116};
 rounded(c,photo.x-9,photo.y-9,photo.w+18,photo.h+18,3,grad(c,photo.x-9,photo.y-9,photo.x+photo.w+9,photo.y+photo.h+9,[[0,'#87929c'],[.09,'#363e49'],[.27,'#161b25'],[.76,'#10151c'],[1,'#765166']]),'#252a34');
 line(c,[[photo.x-7,photo.y+photo.h+7],[photo.x-7,photo.y-7],[photo.x+photo.w+7,photo.y-7]],'#8ca2b272',1.2);
 rect(c,photo.x-3,photo.y-3,photo.w+6,photo.h+6,'#0d111a');
 picture(c,img.cover,photo.x,photo.y,photo.w,photo.h,'rect',1,'cover');
 line(c,[[photo.x,photo.y],[photo.x+photo.w,photo.y]],'#78899565',1);
 const {x,y,w,h}=panel;rounded(c,x-3,y-3,w+6,h+6,1,grad(c,x,y,x,y+h,[[0,'#4f4653'],[.18,'#191721'],[.85,'#211823'],[1,'#6f354c']]),'#744a5d');rect(c,x+5,y+5,w-10,h-10,grad(c,x,y,x,y+h,[[0,'#16131c'],[.8,'#100d17'],[1,'#301122']]));
 c.save();c.shadowBlur=8;c.shadowColor='#d32b65';line(c,[[x+5,y+h-5],[x+w-5,y+h-5]],'#9d315a',1.1);c.restore();
 for(const [xx,yy,dx,dy] of [[x+7,y+7,1,1],[x+w-7,y+7,-1,1],[x+7,y+h-7,1,-1],[x+w-7,y+h-7,-1,-1]])line(c,[[xx,yy+dy*8],[xx,yy],[xx+dx*13,yy]],'#a52d5a',1.2);
 const tx=x+w*.055,tw=w*.64,size=Math.min(w*.072,h*.17);
 styledCaption(c,m,'artist',{x:tx+tw/2,y:y+h*.22,w:tw,h:h*.14,size},[{align:'left',weight:'600',color:'#f0f4f8'}]);
 styledCaption(c,m,'track',{x:tx+tw/2,y:y+h*.34,w:tw,h:h*.088,size:size*.66},[{align:'left',weight:'400',color:'#d7a1b6'}]);
 label(c,clubTime(t),x+w*.85,y+h*.22,size*.85,{color:'#e6edf5',max:w*.24,weight:'600'});
 const known=Number.isFinite(duration)&&duration>0,progress=clubTrackProgress(t,duration);
 if(known)label(c,clubTime(duration),x+w*.91,y+h*.33,size*.44,{color:'#ad718a',max:w*.18});
 const xx=x+w*.055,yy=y+h*.46,ww=w*.89;line(c,[[xx,yy],[xx+ww,yy]],'#543048',1.15);
 if(known){line(c,[[xx,yy],[xx+ww*progress,yy]],'#d34980',1.35);circle(c,xx+ww*progress,yy,1.7,'#ecb6d1','#ad4574',.6);}
 const base=y+h*.90,bars=clubDisplaySpectrum(s,xx,ww,base,h*.35),cells=clubDisplayPlan(bars,h*.35);clubDisplayGridInk(c,bars,base,h*.35);clubDisplayInk(c,bars,h*.35,cells);clubDisplayGlassInk(c,bars,base,h*.35,cells);
 line(c,[[xx,base],[xx+ww,base]],'#9e365c',.8);
}
// The wall/floor junction varies across the room. The same function bounds
// light spots and anchors every reflection column.
export function clubFloorEdge(x){return 494+66*Math.max(0,(250-x)/250,(x-824)/250);}
export function clubReflectionColumn(x,depth){
 const edge=clubFloorEdge(x),f=clamp(depth);
 return {edge,sourceY:edge-f*190,destinationY:edge+f*(600-edge),opacity:.64*Math.pow(1-f,.90)};
}
export function clubFloorSpecular(p){const a=clamp(p.level||0),out=[];if(!a)return out;for(let i=0;i<12;i++){const f=(i+1)/13,x=p.tx+(rnd(i+1197)-.5)*p.spread*2.3*f,y=p.ty+(rnd(i+1298)-.5)*p.spread*.50;if(x<0||x>1074||y<clubFloorEdge(x)||y>600)continue;out.push({x,y,length:p.spread*(.07+.17*f),alpha:.28*a*(1-.65*f)});}return out;}
export function clubFloorCaustic(p){const v=clamp(p.level||0);if(!v||!(p.spread>0))return [];return Array.from({length:9},(_,i)=>{const z=(i+1)/10,x=p.tx+(rnd(i+2331)-.5)*p.spread*1.4*z,y=p.ty+(rnd(i+2332)-.5)*p.spread*.63*z;return {x,y,rx:p.spread*(.08+.12*z),ry:1+3*z,alpha:.25*v*(1-z)};}).filter(q=>q.x>=0&&q.x<=1074&&q.y>=clubFloorEdge(q.x)&&q.y<=600);}
function clubFloorCausticInk(c,p){c.save();c.globalCompositeOperation='screen';for(const q of clubFloorCaustic(p)){c.save();c.translate(q.x,q.y);c.scale(1,q.ry/q.rx);c.globalAlpha=q.alpha;glow(c,0,0,q.rx,'#f7d8ff');c.restore();}c.restore();}
function clubFloor(c,room,cue,beams){
 c.save();c.beginPath();c.moveTo(250,494);c.lineTo(824,494);c.lineTo(1074,560);c.lineTo(1074,600);c.lineTo(0,600);c.lineTo(0,560);c.closePath();c.clip();
 rect(c,0,490,1074,110,grad(c,0,490,0,600,[[0,'#311d2a'],[.17,'#201522'],[.73,'#101019'],[1,'#090a12']]));
 // Each reflected column uses its own floor contact and one raster sample.
 // A cached attenuation mask replaces eight separate alpha draws per column.
 let refl=clubSurfaces.get('floor');if(!refl){refl=stageCanvas(c,768,80);clubSurfaces.set('floor',refl);}
 const fctx=refl.getContext('2d');fctx.setTransform(1,0,0,1,0,0);fctx.clearRect(0,0,768,80);
 let mask=clubSurfaces.get('floor-mask');
 if(!mask){mask=stageCanvas(c,768,80);const mg=mask.getContext('2d');mg.scale(768/1074,80/110);mg.translate(0,-490);
  for(let k=0;k<36;k++){const x=k*1074/36,ww=1074/36+.25,a=clubReflectionColumn(x+ww/2,0),b=clubReflectionColumn(x+ww/2,1);
   const fade=mg.createLinearGradient(0,a.edge,0,b.destinationY);
   for(const f of [0,.25,.50,.75,1])fade.addColorStop(f,'rgba(255,255,255,'+clubReflectionColumn(x+ww/2,f).opacity+')');
   rect(mg,x,a.edge,ww,b.destinationY-a.edge,fade);}
  clubSurfaces.set('floor-mask',mask);
 }
 fctx.save();fctx.scale(768/1074,80/110);fctx.translate(0,-490);
 for(let k=0;k<36;k++){
  const x=k*1074/36,ww=Math.min(1074-x,1074/36+.25),a=clubReflectionColumn(x+ww/2,0),b=clubReflectionColumn(x+ww/2,1),depth=b.destinationY-a.edge;
  fctx.save();fctx.translate(0,a.edge);fctx.scale(1,-1);
  fctx.drawImage(room,x*room.width/1074,b.sourceY*room.height/600,ww*room.width/1074,(a.sourceY-b.sourceY)*room.height/600,x,-depth,ww,depth);
  fctx.restore();
 }fctx.restore();
 fctx.save();fctx.globalCompositeOperation='destination-in';fctx.drawImage(mask,0,0);fctx.restore();
 c.save();c.filter='blur(2px)';c.drawImage(refl,0,490,1074,110);c.restore();
 // Grazing reflections broaden and fade on polished material.
 for(const [x,ex] of [[426,414],[650,670],[62,35],[1016,1040]]){
  const y=clubFloorEdge(x);c.save();c.globalCompositeOperation='screen';c.globalAlpha=.72;c.shadowColor='#2ea7d9';c.shadowBlur=9;
  line(c,[[x,y],[ex,600]],grad(c,x,y,ex,600,[[0,'#64cced'],[.42,'#287a9f'],[1,'#152a3700']]),2.4);c.restore();
 }
 for(const [x,ex] of [[250,0],[824,1074]]){const y=clubFloorEdge(x);c.save();c.shadowColor='#f33778';c.shadowBlur=11;line(c,[[x,y],[ex,560]],'#ec396e',4.5);line(c,[[x,y+2],[ex,562]],'#642941',2);c.restore();}
 c.save();c.shadowColor='#e82f69';c.shadowBlur=12;line(c,[[250,495],[824,495]],'#d43970',5);
 line(c,[[250,499],[824,499]],'#733048',2);c.restore();
 // Short seams are subtle, not a bright grid competing with reflections.
 for(const j of [-3,-2,-1,0,1,2,3])line(c,[[537+j*93,494],[537+j*164,600]],'#85727a30',.8);
 for(const y of [512,542,584])line(c,[[0,y],[1074,y]],'#88708022',.8);
 const col=clubLightColor(cue.mix);
 for(const p of beams){c.save();c.translate(p.tx,p.ty);c.scale(1,.22);
  c.globalCompositeOperation='screen';c.globalAlpha=.39+.32*p.level;
  glow(c,0,0,p.spread*1.40,col+'ba');
  c.globalAlpha=.18+.20*p.level;clubLocalEllipse(c,0,0,p.spread*.8,p.spread*.75,col,null);c.restore();c.save();c.globalCompositeOperation='screen';for(const q of clubFloorSpecular(p)){c.globalAlpha=q.alpha;line(c,[[q.x-q.length,q.y],[q.x+q.length,q.y]],'#f1e6ff',.85);}c.restore();clubFloorCausticInk(c,p);}
 c.restore();
}
// A soft volumetric core and a wider haze envelope on a single light layer.
// Architecture receives a broad, low-frequency color wash while the photo
// remains an independent display with its original colors.
export function clubBeamCore(p,cue,gain){const v=clamp(p.level||0),a=clamp(cue.level||0);return {width:p.spread*(.065+.075*v),alpha:clamp((.025+.10*v+.065*a)*gain)};}
const clubDustSeeds=Array.from({length:12},(_,i)=>({z:.18+.64*rnd(i+1607),x:2*rnd(i+1608)-1,size:.6+.9*rnd(i+1609)}));
export function clubBeamDust(p,cue,gain=1,t=0){const dx=p.tx-p.x,dy=p.ty-p.y,len=Math.hypot(dx,dy);if(!(len>0))return [];const v=clamp(.65*(p.level||0)+.35*(cue.level||0));if(!v)return [];return clubDustSeeds.map((q,i)=>{const z=q.z+.045*Math.sin(t*.8+i*.73),side=q.x+.09*Math.sin(t*.63+i*1.7),offset=p.spread*z*side*.66;return {x:p.x+dx*z-dy/len*offset,y:p.y+dy*z+dx/len*offset,r:q.size,alpha:clamp(v*gain*.23*(1-z))};});}
export function clubBeamLens(p,cue){const v=clamp(.65*(p.level||0)+.35*(cue.level||0));return {radius:2+3.5*v,alpha:.56*v};}
export function clubBeamCrossSections(p,t){const dx=p.tx-p.x,dy=p.ty-p.y,len=Math.hypot(dx,dy),v=clamp(p.level||0);if(!len||!v)return [];const nx=-dy/len,ny=dx/len;return Array.from({length:7},(_,i)=>{const f=.13+.68*(i+.5)/7,phase=t*1.15+i*.84,w=p.spread*f*(.46+.24*Math.sin(phase)**2),thick=.023+.016*v,x=p.x+dx*f,y=p.y+dy*f;return {points:[[x+nx*w,y+ny*w],[x+dx*thick+nx*w*1.06,y+dy*thick+ny*w*1.06],[x+dx*thick-nx*w*1.06,y+dy*thick-ny*w*1.06],[x-nx*w,y-ny*w]],alpha:.12*v*(.45+.55*Math.sin(phase)**2)*(1-f)};});}
function clubBeamSectionInk(g,p,t,col){g.save();g.globalCompositeOperation='screen';for(const q of clubBeamCrossSections(p,t)){g.globalAlpha=q.alpha;poly(g,q.points,col);}g.restore();}
function clubLighting(c,beams,cue,gain=1,t=0){
 let layer=clubSurfaces.get('light');if(!layer){layer=stageCanvas(c,640,358);clubSurfaces.set('light',layer);}
 const g=layer.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,640,358);g.save();g.scale(640/1074,358/600);
 const col=clubLightColor(cue.mix);
 for(const p of beams){
  const dx=p.tx-p.x,dy=p.ty-p.y,len=Math.hypot(dx,dy),nx=-dy/len,ny=dx/len,lx=p.x+dx/len*8,ly=p.y+dy/len*8;
  const stop=.88,ex=clubLerp(lx,p.tx,stop),ey=clubLerp(ly,p.ty,stop),beamGradient=grad(g,lx,ly,ex,ey,[[0,col],[.12,col],[.50,col+'da'],[.78,col+'76'],[1,col+'00']]);
  g.save();g.globalCompositeOperation='screen';
  for(let j=0;j<8;j++){
   const f=1-j/9,spread=p.spread*f,alpha=(.052+.039*cue.level+.022*p.level)*(1.1-f*.45);
   g.globalAlpha=alpha*gain;
   poly(g,[[lx+nx*2,ly+ny*2],[ex+nx*spread,ey+ny*spread],[ex-nx*spread,ey-ny*spread],[lx-nx*2,ly-ny*2]],beamGradient);
  }
  clubBeamSectionInk(g,p,t,col);
  const core=clubBeamCore(p,cue,gain);g.globalAlpha=core.alpha;poly(g,[[lx+nx*.8,ly+ny*.8],[ex+nx*core.width,ey+ny*core.width],[ex-nx*core.width,ey-ny*core.width],[lx-nx*.8,ly-ny*.8]],beamGradient);
   const dust=clubBeamDust(p,cue,gain,t);if(dust.length){g.beginPath();let sum=0;for(const q of dust){g.moveTo(q.x+q.r,q.y);g.arc(q.x,q.y,q.r,0,TAU);sum+=q.alpha;}g.fillStyle=col;g.globalAlpha=sum/dust.length;g.fill();}
  // Haze grows around the beam on its receiving side; it is not a hard triangle.
  g.globalAlpha=(.23+.12*p.level)*gain;glow(g,clubLerp(lx,p.tx,.66),clubLerp(ly,p.ty,.66),p.spread*1.44,col+'8a');const lens=clubBeamLens(p,cue);if(lens.alpha>0){g.globalAlpha=lens.alpha*gain;circle(g,lx,ly,lens.radius,'#fff4f2');}g.restore();
 }
 g.restore();
 c.save();c.globalCompositeOperation='screen';c.globalAlpha=.76;c.filter='blur(3px)';c.drawImage(layer,0,0,1074,600);c.filter='none';c.globalAlpha=.68;c.drawImage(layer,0,0,1074,600);c.restore();
}

export function clubLensOptics(level,gain){const v=clamp(level||0),a=clamp(gain-1);return {halo:.20+.48*v,core:.25+.55*v,reach:1+.22*a};}
function club(c,w,h,s,t,m,img){
 const {scale,ox,oy,portrait}=clubPhotoLayout(w,h),cue=clubLightCue(t,s),rw=Math.max(c.canvas.width,c.canvas.height)>1400?1920:1280,rh=Math.round(rw*600/1074),driver=img?.['club-driver.jpg'],art=clubRoomArt(c,rw,rh,driver),roomColor=clubLightColor(cue.mix),levels=spectrumLevels(s,{},6),ports=clubPortLevels(s);
 let room=clubSurfaces.get('room');if(!room||room.width!==rw){room=stageCanvas(c,rw,rh);clubSurfaces.set('room',room);}
 const g=room.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,room.width,room.height);g.scale(room.width/1074,room.height/600);
 g.drawImage(art,0,0,1074,600);
 // The rack meters are independent of the stationary metal texture.
 const rackLevels=spectrumLevels(s,{curve:'soft'},23);
 for(const q of clubRacks)for(let j=0;j<23;j++){const v=rackLevels[j],n=v*12;if(j%3!==2&&n>0){g.save();for(let k=0;k<n;k++){g.globalAlpha=(.5+.45*v)*clamp(n-k);poly(g,clubFace(q,.12+k*.034,j/23+.029,.022,.006),'#7ce4ff');}g.restore();}}
 for(let i=0;i<clubPanels.length;i++)for(const d of clubDriverSpecs(i))clubRing(g,clubPanels[i],d,i,s,ports,driver,t);
 // Apply a low-frequency wash to the side surfaces, then the beams.
 const spotGain=clubSpotGain(s),beams=Array.from({length:6},(_,i)=>clubBeamPose(t,i,clamp(levels[i]+.28*(spotGain-1))));
 g.save();g.globalCompositeOperation='screen';
 for(const [x,y,r] of [[190,344,248],[884,344,248],[340,452,180],[734,452,180]]){
  g.globalAlpha=.26+.19*cue.level;glow(g,x,y,r,clubLightColor(cue.mix)+'80');
 }
 g.restore();
 clubLighting(g,beams,cue,spotGain,t);
 // Fixture geometry is painted after the haze; lens orientation follows beam.
 for(const p of beams){const vx=p.tx-p.x,vy=p.ty-p.y;
  g.save();g.translate(p.x,p.y);g.rotate(Math.atan2(vy,vx)-Math.PI/2);
  rounded(g,-10,-6,20,18,4,grad(g,-10,-6,10,12,[[0,'#53515a'],[.35,'#292630'],[1,'#12131d']]),'#68616d');
  const optics=clubLensOptics(p.level,spotGain);g.save();g.globalAlpha=optics.halo;glow(g,0,8,17*optics.reach,roomColor+'b0');g.restore();g.shadowColor=roomColor;g.shadowBlur=9*spotGain;g.beginPath();g.ellipse(0,8,6.1,3.9,0,0,TAU);g.fillStyle=roomColor;g.fill();g.shadowBlur=0;g.globalAlpha=optics.core;g.beginPath();g.ellipse(0,7.4,3.4,1.55,0,0,TAU);g.fillStyle='#f9efff';g.fill();g.restore();
 }
 // The framed image and display are not tinted by the room's haze.
 if(!portrait)clubDisplay(g,s,t,m,img,false,s.duration);
 rect(c,0,0,w,h,grad(c,0,0,0,h,[[0,'#101820'],[.45,'#24222d'],[1,'#0a0b14']]));
 if(portrait){
  // Continue the architecture above and below the reframed landscape,
  // rather than stretching the album image or the circular membranes.
  const top=oy,bottom=oy+600*scale;
  rect(c,0,0,w,Math.max(0,top),grad(c,0,0,0,Math.max(1,top),[[0,'#0b0e17'],[1,'#242a35']]));
  for(let j=0;j<7;j++){const q=j/6,x=w*q;line(c,[[w*.5+(x-w*.5)*1.8,0],[x,top]],'#354554',3);line(c,[[0,top*j/7],[w,top*j/7]],'#333945',2);}
  rect(c,0,bottom,w,Math.max(0,h-bottom),grad(c,0,bottom,0,h,[[0,'#241725'],[1,'#080a12']]));
  for(let j=0;j<=6;j++){const x=w*j/6;line(c,[[x,bottom],[w*.5+(x-w*.5)*2.4,h]],'#61506450',1.1);}
  for(const q of [.23,.55,.85])line(c,[[0,bottom+(h-bottom)*q],[w,bottom+(h-bottom)*q]],'#70566338',1);
  for(const x of [.23,.77]){c.save();c.shadowBlur=10;c.shadowColor='#38c5ee';line(c,[[w*x,bottom],[w*(.5+(x-.5)*1.7),h]],'#247b9b',2);c.restore();}
  if(socialShape(w,h)){c.save();c.beginPath();c.rect(0,bottom,w,h-bottom);c.clip();for(const side of [-1,1]){c.save();c.translate(w*(.5+side*.26),bottom+(h-bottom)*.12);c.scale(1,.32);glow(c,0,0,w*.43,side<0?'#f4429462':'#5cdfff42');c.restore();}c.restore();}
 }
 c.save();c.translate(ox,oy);c.scale(scale,scale);
 c.drawImage(room,0,0,room.width,room.height,0,0,1074,600);clubFloor(c,room,cue,beams);
 if(portrait){rounded(c,382,134,310,410,4,'#171b24','#449bb5');clubDisplay(c,s,t,m,img,true,s.duration);}
 c.restore();
}

export function haloLayout(w,h){
 const social=socialShape(w,h),cx=w/2,cy=h*(social==='square'?.475:.50),portrait=w<h,r=social?Math.min(w*(social==='square'?.365:.385),h*.385):portrait?w*.405:Math.min(w*.37,h*.532);
 return {cx,cy,r,portrait,ir:r*(portrait?.23:.165),iy:cy-r*(portrait?.30:.175+ .006),
  artistY:cy+r*.145,artistSize:r*(social?.175:portrait?.19:.157),
  trackY:cy+r*(portrait?.37:.307),trackSize:r*(social?.118:portrait?.12:.099)};
}
// Independent low/high spectral halves retain the same geometry in both layouts.
export function haloSpectrum(s,side){
 const band=side<0?[0,31]:[32,63];
 return {arcs:spectrumLevels(s,{band,curve:'soft'},12),lines:spectrumLevels(s,{band,curve:'soft'},34),sparks:spectrumLevels(s,{band,curve:'soft'},24),edges:spectrumLevels(s,{band,curve:'soft',direction:'reverse'},22)};
}
// Radial ticks originate on the ring; cap travel before the visible frame edge.
export function haloRadialTick(w,h,side,j,v,accent){
 const {cx,cy,r}=haloLayout(w,h),mid=side*Math.PI/2,a=mid-1.31+2.62*j/47;
 const dx=Math.cos(a),dy=Math.sin(a),margin=Math.min(w,h)*.009;
 const maxX=dx>0?(w-margin-cx)/dx:dx<0?(margin-cx)/dx:Infinity;
 const maxY=dy>0?(h-margin-cy)/dy:dy<0?(margin-cy)/dy:Infinity;
 const outer=Math.min(maxX,maxY,r*(1.015+.075*clamp(v)+.03*clamp(accent)));
 const inner=Math.min(r*.986,outer);
 return {a,x:cx+dx*inner,y:cy+dy*inner,ex:cx+dx*outer,ey:cy+dy*outer};
}
// Equatorial jets keep the central text clear and stay inside either frame.
export function haloSideJet(w,h,side,index,level,accent){
 const {cx,cy,r}=haloLayout(w,h),u=Math.min(w,h),v=clamp(level),a=clamp(accent);
 const q=(index-8)/8,offset=q*r*.105,profile=1-Math.abs(q)*.7;
 const start=r*(.77+.17*Math.abs(q));
 const reach=Math.min(w/2-u*.012,r*(.96+profile*(.18*v+.09*a*v)));
 return {x:cx+side*Math.min(start,reach),y:cy+offset,ex:cx+side*reach,ey:cy+offset*(1+.2*v),alpha:v*profile};
}
// Scene 05: layered optical tunnel and transient musical bloom.
const haloArt=new Map(),haloLayers=new Map();
const haloSmooth=x=>{x=clamp(x);return x*x*(3-2*x);};
export function haloDrive(s){
 const bands=s.bands||[],peak=(lo,hi)=>{let max=0,avg=0;for(let i=lo;i<=hi;i++){const v=clamp(bands[i]||0);max=Math.max(max,v);avg+=v;}return .55*max+.45*avg/(hi-lo+1);};
 const bass=clamp(Math.max(fx(s,'ring',s.bass||0),.82*(s.sub||0),.85*peak(0,15)));
 const hit=clamp(Math.max(s.beat||0,(s.onset||0)*.85)),energy=clamp(s.energy||0),high=clamp(Math.max(s.high||0,peak(32,63)));
 const body=haloSmooth(.82*bass+.27*hit+.15*energy),flash=haloSmooth((.76*bass+.38*hit+.20*energy-.26)/.72);
 return {bass,hit,energy,high,body,flash,zoom:1+.045*body+.025*flash,tilt:.025*flash};
}
function haloArcFrom(q,band,f){
 const v=clamp(band),local=v*(1+.30*(1-v));
 return {span:Math.min(Math.PI/2-.026,.035+(1-f)*.025+f*f*(.18+1.37*q.body)+.32*local*f),alpha:clamp(.055+.15*f+.56*q.body+.28*local),width:.65+2.1*f+1.5*q.flash*f};
}
export function haloArcState(s,side,depth){
 const f=clamp(depth);return haloArcFrom(haloDrive(s),haloSample(haloSpectrum(s,side).arcs,f),f);
}
function haloStroke(c,cx,cy,r,a,b,col,width,alpha){
 if(r<=0||b<=a||alpha<=0)return;c.save();c.strokeStyle=col;c.lineWidth=width;c.globalAlpha=clamp(alpha);c.lineCap='round';c.beginPath();c.arc(cx,cy,r,a,b);c.stroke();c.restore();
}
function haloBackground(c,w,h){
 const portrait=w<h,key=socialShape(w,h)||(portrait?'p':'l');if(haloArt.has(key))return haloArt.get(key);
 const aw=socialShape(w,h)?720:portrait?720:1280,ah=socialShape(w,h)?720*h/w:portrait?1280:720,a=stageCanvas(c,aw,ah),g=a.getContext('2d'),{cx,cy,r}=haloLayout(aw,ah);
 rect(g,0,0,aw,ah,grad(g,0,0,aw,ah,[[0,'#06151e'],[.42,'#0b222f'],[1,'#06131b']]));glow(g,cx,cy,r*1.9,'#15394b95');
 for(const side of [-1,1])for(let j=0;j<9;j++){
  const x=cx+side*r*(1.38+.095*(j%3)),y=cy+(j-4)*r*.39,ww=r*(.09+.045*(j%2)),hh=r*.29;
  rounded(g,x-ww/2,y-hh/2,ww,hh,3,grad(g,x-ww/2,y,x+ww/2,y,[[0,'#081923'],[.44,'#14303e'],[1,'#091923']]));
  line(g,[[x-ww*.34,y-hh*.38],[x+ww*.34,y-hh*.38]],'#2c5a6950',1.5);
 }
 for(let j=0;j<4;j++){const rr=r*(1.35+j*.052);
  haloStroke(g,cx,cy,rr,-Math.PI*.98,Math.PI*.98,'#21414d',j===0?8:2,.22);
  for(const [u,v] of [[-.98,-.62],[-.57,-.22],[.22,.55],[.61,.89]])haloStroke(g,cx,cy,rr,u*Math.PI,v*Math.PI,'#477d8d',j===0?4:1,.13);
 }
 for(let j=0;j<7;j++){const f=j/6,rr=r*(.43+.61*f);haloStroke(g,cx,cy,rr,-Math.PI+.04,-.04,'#87314d',.65,.025+.035*f);haloStroke(g,cx,cy,rr,.04,Math.PI-.04,'#1a7682',.65,.025+.035*f);}
 rect(g,cx-r*.032,cy-r*1.2,r*.064,r*2.4,'#07172145');
 g.save();g.globalAlpha=.13;for(let j=0;j<7000;j++)rect(g,rnd(j*11+711)*aw,rnd(j*23+519)*ah,1,1,j%2?'#51818c':'#020910');g.restore();
 // Soft outer housing remains defocused relative to the sharp spectrum.
 const soft=stageCanvas(c,aw,ah),sg=soft.getContext('2d');sg.filter='blur(2.6px)';sg.drawImage(a,0,0);sg.filter='none';sg.globalAlpha=.36;sg.drawImage(a,0,0);sg.globalAlpha=1;shade(sg,aw,ah);haloArt.set(key,soft);return soft;
}
export function haloLightBufferSize(w,h){const social=socialShape(w,h),portrait=w<h;return {width:social||portrait?540:960,height:social?Math.max(1,Math.round(540*h/w)):portrait?960:540};}
function haloSurface(c,key,w,h){let a=haloLayers.get(key);if(!a||a.width!==w||a.height!==h){a=stageCanvas(c,w,h);haloLayers.set(key,a);}return a;}
// Distinct physical-looking elements: one main rim, recessed axial ribs,
// horizontal paired spectral lobes. The center stays unobstructed.
export function haloRibGeometry(depth,side,drive,band=0){
 const f=clamp(depth),q=drive,v=clamp(band);
 // Project equal depth steps through a pinhole-like reciprocal mapping.
 const radius=.29+.79*(1/(1+2.7*(1-f))-1/3.7)/(1-1/3.7);
 const gap=.047+.025*(1-f),span=Math.max(gap+.005,Math.min(.84,gap+.045+.42*f*f+(.20+.12*f)*q.body+.11*v));
 return {radius,gap,span,alpha:clamp(.12+.21*f+.46*q.body+.20*v),width:.6+2.5*f+q.flash*f,side};
}
export function haloLobe(s,side,i){
 const q=haloDrive(s),f=clamp(i/39),v=haloSample(haloSpectrum(s,side).edges,f);
 return haloLobeFrom(q,f,v);
}
function haloLobeFrom(q,f,v){
 const envelope=Math.pow(Math.sin(Math.PI*f*.72),1.4)*haloSmooth(f/.27);
 const active=haloSmooth((q.body-.16)/.64),local=clamp(v);
 return {radius:.46+.65*f,height:(.0015+.055*local+.15*q.flash+.025*q.high)*envelope*(.16+.84*Math.max(active,.28*local)),alpha:clamp(.09+.48*local+.56*q.flash)*(.25+.75*envelope)};
}
export function haloSample(values,f){const p=clamp(f)*(values.length-1),i=Math.floor(p),q=p-i;return values[i]+(values[Math.min(values.length-1,i+1)]-values[i])*q;}
export function haloGuideAlpha(body,high,local){return clamp(.09+.16*clamp(body||0)+.15*clamp(high||0)+.23*clamp(local||0));}
export function haloTickLight(v){const x=clamp(v||0);return x*(.60+.40*x);}
export function haloTickPlan(w,h,side,levels,accent){const out=[],{cx,cy,r}=haloLayout(w,h),margin=Math.min(w,h)*.035;for(let j=0;j<48;j++){const v=haloSample(levels,j/47),alpha=haloTickLight(v);if(alpha<=0)continue;const p=haloRadialTick(w,h,side,j,v,accent),dx=Math.cos(p.a),dy=Math.sin(p.a),limit=Math.min(dx>0?(w-margin-cx)/dx:dx<0?(margin-cx)/dx:Infinity,dy>0?(h-margin-cy)/dy:dy<0?(margin-cy)/dy:Infinity),outer=Math.min(limit,r*(1.015+.075*clamp(v)+.03*clamp(accent))),inner=Math.max(0,Math.min(r*.986,outer-r*(.012+.022*v)));if(outer>inner)out.push({a:p.a,x:cx+dx*inner,y:cy+dy*inner,ex:cx+dx*outer,ey:cy+dy*outer,alpha});}return out;}
export function haloTickBatch(ticks){const out=Array.from({length:3},()=>({points:[],alpha:0}));for(const p of ticks){const b=out[Math.min(2,Math.floor(p.alpha*3))];b.points.push(p);b.alpha+=p.alpha;}return out.map(b=>({...b,alpha:b.points.length?.57*b.alpha/b.points.length:0}));}
export function haloTickCore(p){return {x:p.x+(p.ex-p.x)*.68,y:p.y+(p.ey-p.y)*.68,ex:p.ex,ey:p.ey,alpha:p.alpha*.52};}
export function haloLobeTip(v,amp,unit){const a=clamp(v||0);return {length:Math.min(amp*.22,unit*5)*a,alpha:.72*a};}
export function haloContinuousSpan(arcs,f,g){if(arcs.length<2||g<=f)return false;const n=arcs.length-1,lo=Math.floor(clamp(f)*n+1e-9),hi=Math.ceil(clamp(g)*n-1e-9);for(let i=lo;i<=hi;i++)if(!(arcs[i]>0))return false;return true;}
export function haloTunnelPanels(q,side,arcs){const out=[];for(let j=1;j<25;j++){const f=j/25,n=(j+1)/25,v=Math.min(haloSample(arcs,f),haloSample(arcs,n));if(v<=0||!haloContinuousSpan(arcs,f,n))continue;const a=haloRibGeometry(f,side,q,haloSample(arcs,f)),b=haloRibGeometry(n,side,q,haloSample(arcs,n)),start=Math.max(a.gap,b.gap)+.018,end=Math.min(a.span,b.span)-.018;if(end>start&&b.radius>a.radius)out.push({inner:a.radius,outer:b.radius,start,end,alpha:.17*v*(.4+.6*f)});}return out;}
function haloTunnelPanelInk(c,cx,cy,r,q,side,arcs,col){const mid=side*Math.PI/2;c.save();c.globalCompositeOperation='screen';c.fillStyle=col;for(const p of haloTunnelPanels(q,side,arcs))for(const sign of [-1,1]){const a=sign<0?mid-p.end:mid+p.start,b=sign<0?mid-p.start:mid+p.end,ri=r*p.inner,ro=r*p.outer;c.globalAlpha=p.alpha;c.beginPath();c.moveTo(cx+ro*Math.cos(a),cy+ro*Math.sin(a));c.arc(cx,cy,ro,a,b);c.lineTo(cx+ri*Math.cos(b),cy+ri*Math.sin(b));c.arc(cx,cy,ri,b,a,true);c.closePath();c.fill();}c.restore();}
export function haloTunnelFlow(q,side,arcs,t){const out=[];for(let j=0;j<26;j++){const f=j/25,v=clamp(haloSample(arcs,f));if(v<=0)continue;const p=haloRibGeometry(f,side,q,v),a=p.gap+.008,b=p.span-.008;if(b<=a)continue;const phase=.5+.5*Math.sin(t*(1.5+.6*f)-f*9+side*.7),length=(b-a)*(.15+.18*v),start=a+(b-a-length)*phase;out.push({r:p.radius,start,end:start+length,alpha:.48*v*(.45+.55*f)});}return out;}
function haloTunnelFlowInk(c,cx,cy,r,q,side,arcs,t,col){const mid=side*Math.PI/2;for(const p of haloTunnelFlow(q,side,arcs,t)){haloStroke(c,cx,cy,r*p.r,mid+p.start,mid+p.end,col,Math.max(.6,r*.0028),p.alpha);haloStroke(c,cx,cy,r*p.r,mid-p.end,mid-p.start,col,Math.max(.6,r*.0028),p.alpha);}}
export function haloRimSpectrum(arcs,span,side){return Array.from({length:24},(_,i)=>{const f=(i+.5)/24,v=clamp(haloSample(arcs,f)),a=side*Math.PI/2+(f*2-1)*span,half=span/24*.86;return {a:a-half,b:a+half,alpha:.52*v,width:.7+1.5*v};}).filter(p=>p.alpha>0);}
function haloRimSpectrumInk(c,cx,cy,r,arcs,span,side){for(const p of haloRimSpectrum(arcs,span,side))haloStroke(c,cx,cy,r,p.a,p.b,'#f2ffff',Math.max(.55,r/335*p.width),p.alpha);}
function haloLight(c,w,h,s,q,spectra,tickPlans,t=0){
 const {cx,cy,r}=haloLayout(w,h),hot='#ff4a92',cold='#20e8e7',unit=r/335;
 for(const side of [-1,1]){
  const {arcs,lines,sparks,edges}=spectra[side<0?0:1],col=side<0?hot:cold,mid=side*Math.PI/2;
  // Broad reflected colored atmosphere is visible even between musical peaks.
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=.43+.52*q.body;
  glow(c,cx,cy+side*r*.43,r*.94,col+'52');
  c.globalAlpha=.18+.48*q.flash;glow(c,cx,cy+side*r*.72,r*.67,col+'8a');c.restore();
  // The dominant rim is continuous through the pole. Its ends warm to white
  // near the equator as the circle opens; no dark slit across the main rim.
  const outer=haloArcFrom(q,arcs[11]||0,1),span=outer.span;
  const rim=c.createLinearGradient(cx,cy+side*r,cx,cy);rim.addColorStop(0,col);rim.addColorStop(.60,col);rim.addColorStop(1,q.flash>.22?'#f7fbff':col);
  haloStroke(c,cx,cy,r,mid-span,mid+span,rim,(3.1+2*q.flash)*unit,.22+.75*q.body);
  haloStroke(c,cx,cy,r,mid-span,mid+span,'#f5ffff',(1.0+.85*q.flash)*unit,.08+.77*q.flash);haloRimSpectrumInk(c,cx,cy,r,arcs,span,side);haloRimTravelInk(c,cx,cy,r,arcs,span,side,t);
  haloTunnelPanelInk(c,cx,cy,r,q,side,arcs,col);haloPanelTravelInk(c,cx,cy,r,q,side,arcs,t,'#eafaff');haloConnectedRibInk(c,cx,cy,r,q,side,arcs);haloTunnelFlowInk(c,cx,cy,r,q,side,arcs,t,'#e7f9ff');
  // Secondary rings are shorter and independently modulated, not 23 copies
  // of the main arc. They widen with depth and split at the central channel.
  for(let j=0;j<26;j++){
   const f=j/25,v=haloSample(arcs,f),p=haloRibGeometry(f,side,q,v),rr=r*p.radius;
   const alpha=p.alpha*(.40+.60*f);
   haloStroke(c,cx,cy,rr,mid-p.span,mid-p.gap,col,p.width*unit,alpha);
   haloStroke(c,cx,cy,rr,mid+p.gap,mid+p.span,col,p.width*unit,alpha);
   if(q.flash>.10&&f>.45){
    haloStroke(c,cx,cy,rr,mid-p.span,mid-p.gap,'#fff4fc',p.width*.30*unit,q.flash*.68*f);
    haloStroke(c,cx,cy,rr,mid+p.gap,mid+p.span,'#fff4fc',p.width*.30*unit,q.flash*.68*f);
   }
   const v2=sparks[j%24]||0;
   for(const sign of [-1,1]){const aa=mid+sign*(p.span+.045+.03*f);c.save();c.globalAlpha=.12+.42*v2+.36*q.body;circle(c,cx+Math.cos(aa)*rr,cy+Math.sin(aa)*rr,(.55+1.45*f+.55*v2)*unit,col);c.restore();}
  }
  // Fine optical ticks illuminate independently, including the clipped poles.
  const ticks=tickPlans[side<0?0:1];
  const batches=haloTickBatch(ticks);for(const batch of batches){if(!batch.points.length)continue;c.save();c.globalAlpha=batch.alpha;c.strokeStyle=col;c.lineWidth=Math.max(.5,unit*.8);c.beginPath();for(const p of batch.points){c.moveTo(p.x,p.y);c.lineTo(p.ex,p.ey);}c.stroke();c.restore();}
   for(const batch of batches){if(!batch.points.length)continue;c.save();c.globalAlpha=batch.alpha*.78;c.strokeStyle='#f4ffff';c.lineWidth=Math.max(.45,unit*.55);c.beginPath();for(const p of batch.points){const q=haloTickCore(p);c.moveTo(q.x,q.y);c.lineTo(q.ex,q.ey);}c.stroke();c.restore();}
  // Axial micro-indicators and dotted diagonal guides converge towards the cover.
  for(let j=0;j<42;j++){
   const f=j/41,rr=r*(.24+.88*f*f),y=cy+side*rr,v=lines[j%34]||0,xx=r*(.014+.024*f),ww=r*(.005+.017*f+.023*v*f);
   c.save();c.globalAlpha=.12+.34*v+.24*q.body;line(c,[[cx-xx-ww,y],[cx-xx,y]],col,(.55+f)*unit);line(c,[[cx+xx,y],[cx+xx+ww,y]],col,(.55+f)*unit);c.restore();
  }
  for(const lr of [-1,1]){
   for(let j=0;j<35;j++){const f=j/34,x=cx+lr*r*(.28+.85*f),y=cy+side*r*.19*f;
    c.save();c.globalAlpha=haloGuideAlpha(q.body,q.high,haloSample(sparks,f));circle(c,x,y,(.35+.48*f)*unit,col);c.restore();}
   for(let j=0;j<40;j++){
    const f=j/39,v=haloSample(edges,f),p=haloLobeFrom(q,f,v),x=cx+lr*r*p.radius,amp=r*p.height;
    c.save();c.globalAlpha=p.alpha;circle(c,x,cy+side*r*.008,(.50+.85*f)*unit,col);
    if(amp>.65*unit){line(c,[[x,cy+side*r*.014],[x,cy+side*(r*.014+amp)]],col,(.8+2.2*f)*unit);
     if(q.flash>.18)line(c,[[x,cy+side*r*.014],[x,cy+side*(r*.014+amp*.67)]],'#fff7ff',(1.0+f)*unit);const tip=haloLobeTip(v,amp,unit);if(tip.length>0){c.globalAlpha=tip.alpha;line(c,[[x,cy+side*(r*.014+amp-tip.length)],[x,cy+side*(r*.014+amp)]],'#faffff',Math.max(.45,unit*.65));}}
    c.restore();
   }
  }
 }
 // The two white flare cores are tied to the dominant rim and grow only
 // during the audio envelope. Long horizontal glow follows the same center.
 for(const lr of [-1,1]){
  const x=cx+lr*r*.99;
  c.save();c.translate(x,cy);c.scale(1,.27);c.globalCompositeOperation='screen';c.globalAlpha=.04+.96*q.flash;
  glow(c,0,0,r*(.13+.31*q.flash),'#effdffdd');c.restore();
  if(q.flash>.04){c.save();c.translate(x,cy);c.scale(.62,1);c.globalCompositeOperation='screen';c.globalAlpha=q.flash*.92;glow(c,0,0,r*(.038+.105*q.flash),'#ffffffef');c.restore();}
 }
}

export function haloCoverRays(s,ir){const levels=spectrumLevels(s,{curve:'soft'},64);return Array.from(levels,(v,i)=>({a:i*TAU/64,inner:ir*1.055,outer:ir*(1.055+.12*v),alpha:.46*v}));}
export function haloRayBead(p){const v=clamp(p.alpha/.46);return {a:p.a,r:p.outer,size:Math.max(.35,(p.outer-p.inner)*.10),alpha:p.alpha*.72*v};}
export function haloCoverBandArcs(s,ir){return Array.from(spectrumLevels(s,{curve:'soft'},64),(v,i)=>({a:i*TAU/64,span:TAU/64*(.28+.55*v),radius:ir*(1.19+.04*v),alpha:.48*v}));}
export function haloCoverBandDepth(arcs,ir){return arcs.filter(q=>q.alpha>0).map(q=>({a:q.a,inner:ir*1.16,outer:q.radius,span:q.span*.68,alpha:q.alpha*.48}));}
function haloCoverDepthInk(c,cx,cy,ir,s){const p=haloCoverBandDepth(haloCoverBandArcs(s,ir),ir);c.save();c.globalCompositeOperation='screen';c.fillStyle='#65caff';for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const q of p){if(Math.min(2,Math.floor(q.alpha/.2304*3))!==bin)continue;const a=q.a-q.span/2,b=q.a+q.span/2;c.moveTo(cx+Math.cos(a)*q.outer,cy+Math.sin(a)*q.outer);c.arc(cx,cy,q.outer,a,b);c.lineTo(cx+Math.cos(b)*q.inner,cy+Math.sin(b)*q.inner);c.arc(cx,cy,q.inner,b,a,true);c.closePath();sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}c.restore();}
function haloCoverBandInk(c,cx,cy,ir,s){const arcs=haloCoverBandArcs(s,ir);c.save();c.globalCompositeOperation='screen';c.strokeStyle='#b6f6ff';c.lineWidth=Math.max(.55,ir*.013);for(let bin=0;bin<3;bin++){let n=0,sum=0;c.beginPath();for(const p of arcs){if(p.alpha<=0||Math.min(2,Math.floor(p.alpha/.48*3))!==bin)continue;const a=p.a-p.span/2;c.moveTo(cx+Math.cos(a)*p.radius,cy+Math.sin(a)*p.radius);c.arc(cx,cy,p.radius,a,a+p.span);sum+=p.alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
function haloCoverLight(c,cx,cy,ir,s){const rays=haloCoverRays(s,ir);c.save();c.globalCompositeOperation='screen';for(let bin=0;bin<3;bin++){let total=0,n=0;c.beginPath();for(const p of rays){if(p.alpha<=0||Math.min(2,Math.floor(p.alpha/.46*3))!==bin)continue;const x=Math.cos(p.a),y=Math.sin(p.a);c.moveTo(cx+x*p.inner,cy+y*p.inner);c.lineTo(cx+x*p.outer,cy+y*p.outer);total+=p.alpha;n++;}if(n){c.globalAlpha=total/n;c.strokeStyle='#d8f9ff';c.lineWidth=Math.max(.6,ir*.016);c.stroke();}}c.fillStyle='#f8ffff';for(let bin=0;bin<3;bin++){let n=0,sum=0;c.beginPath();for(const p of rays){if(p.alpha<=0||Math.min(2,Math.floor(p.alpha/.46*3))!==bin)continue;const q=haloRayBead(p),x=cx+Math.cos(q.a)*q.r,y=cy+Math.sin(q.a)*q.r;c.moveTo(x+q.size,y);c.arc(x,y,q.size,0,TAU);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}c.restore();}
export function haloCoverWave(s,ir){const wave=Array.from({length:64},(_,i)=>visualWaveSample(s,i));return wave.map((v,i)=>({a:i*TAU/64,r:ir*(1.035+.045*v),alpha:.32*Math.abs(v)}));}
export function haloWaveEdges(s,ir){const p=haloCoverWave(s,ir);return p.map((a,i)=>{const b=p[(i+1)%p.length];return {a,b,alpha:Math.max(a.alpha,b.alpha)};});}
function haloWaveInk(c,cx,cy,ir,s){const p=haloWaveEdges(s,ir);if(!p.some(q=>q.alpha>0))return;c.save();c.globalCompositeOperation='screen';c.strokeStyle='#d7faff';c.lineWidth=Math.max(.5,ir*.012);for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const q of p){if(q.alpha<=0||Math.min(2,Math.floor(q.alpha/.32*3))!==bin)continue;c.moveTo(cx+Math.cos(q.a.a)*q.a.r,cy+Math.sin(q.a.a)*q.a.r);c.lineTo(cx+Math.cos(q.b.a)*q.b.r,cy+Math.sin(q.b.a)*q.b.r);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
export function haloPlaceholderTrace(s,cx,cy,r){return Array.from({length:64},(_,i)=>({x:cx-r*.66+i*r*1.32/63,y:cy-visualWaveSample(s,i)*r*.33*Math.sin(Math.PI*i/63)}));}
function halo(c,w,h,s,t,m,img){
 const {cx,cy,r,portrait,ir,iy}=haloLayout(w,h),q=haloDrive(s),art=haloBackground(c,w,h);
 rect(c,0,0,w,h,'#07151f');c.save();c.translate(cx,cy);c.rotate(q.tilt*Math.sin(t*7.3));c.scale(q.zoom,q.zoom);c.translate(-cx,-cy);c.drawImage(art,0,0,w,h);
 c.save();c.globalCompositeOperation='screen';c.globalAlpha=.48*q.flash;glow(c,cx,cy,r*2.1,'#428cb6a0');c.restore();
 const {width:lw,height:lh}=haloLightBufferSize(w,h),layer=haloSurface(c,socialShape(w,h)|| (portrait?'light-p':'light-l'),lw,lh),g=layer.getContext('2d');
 const spectra=[haloSpectrum(s,-1),haloSpectrum(s,1)],tickPlans=[-1,1].map((side,i)=>haloTickPlan(w,h,side,spectra[i].lines,q.flash));
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,lw,lh);g.save();g.scale(lw/w,lh/h);haloLight(g,w,h,s,q,spectra,tickPlans,t);g.restore();
 c.save();c.globalCompositeOperation='screen';c.filter='blur('+Math.max(2,r*.061)+'px)';c.globalAlpha=.32+.68*q.flash;c.drawImage(layer,0,0,w,h);
 c.filter='blur('+Math.max(1,r*.018)+'px)';c.globalAlpha=.30+.58*q.flash;c.drawImage(layer,0,0,w,h);c.restore();haloLight(c,w,h,s,q,spectra,tickPlans,t);
 for(const side of [-1,1])for(let j=0;j<35;j++){const f=j/34,x=cx+side*r*(.25+.75*f);c.save();c.globalAlpha=.08+.24*f+.30*q.flash;circle(c,x,cy,Math.max(.45,r*.0025*f),'#e2faff');c.restore();}
 const coverGradient=c.createRadialGradient(cx-ir*.28,iy-ir*.36,0,cx,iy,ir);coverGradient.addColorStop(0,'#344c5d');coverGradient.addColorStop(1,'#142936');
 circle(c,cx,iy,ir,coverGradient,'#f1faff',Math.max(1.6,r*.006));
 if(img.cover)picture(c,img.cover,cx-ir*.95,iy-ir*.95,ir*1.90,ir*1.90,'circle',1+.025*q.body);
 else{const pts=haloPlaceholderTrace(s,cx,iy,ir).map(p=>[p.x,p.y]);line(c,pts,'#f2fbff',Math.max(1.5,ir*.042));}
 circle(c,cx,iy,ir,null,'#ecf9ff',Math.max(1.4,r*.005));haloCoverLight(c,cx,iy,ir,s);haloWaveInk(c,cx,iy,ir,s);haloCoverDepthInk(c,cx,iy,ir,s);haloCoverFacetInk(c,cx,iy,ir,s,t);haloCoverBandInk(c,cx,iy,ir,s);
 const captions=haloCaptionBoxes(w,h),font='"Segoe UI", "Noto Sans", Arial, sans-serif';
 styledCaption(c,m,'artist',captions.artist,[{font,weight:'700',color:'#f6fbff',glow:'#28556a',blur:2}]);
 styledCaption(c,m,'track',captions.track,[{font,color:socialShape(w,h)?'#d4e5eb':'#a7b9c1',weight:'400'}]);c.restore();
 const bottomClock=portrait||!!socialShape(w,h),tx=bottomClock?cx:w*.938,ty=bottomClock?(socialShape(w,h)?Math.min(h*.89,cy+r*1.25):Math.min(h*.91,cy+r*1.35)):cy;
 const known=Number.isFinite(s.duration)&&s.duration>0,progress=known?clamp(t/s.duration):0,tw=bottomClock?r*.33:w*.045,start=bottomClock?tx-tw/2:w*.842;
 const clock=x=>{const v=fmtTime(x);return v.length===4?'0'+v:v;};
 line(c,[[start,ty],[start+tw,ty]],'#617a856e',Math.max(2,r*.018));if(known)line(c,[[start,ty],[start+tw*progress,ty]],'#e4f5ff',Math.max(1,r*.009));
 label(c,clock(t)+(known?' - '+clock(s.duration):''),tx,ty+(bottomClock?r*.085:0),r*.046,{color:'#dce9ee',max:bottomClock?r*.65:w*.115,weight:'600'});
}

export function hudTitleLines(value){
 const artist=String(value??'');
 const matches=[...artist.matchAll(/\S+/gu)];
 if(matches.length<2||artist.length<=9)return [artist];
 let cut=0,best=Infinity;
 for(let i=1;i<matches.length;i++){
  const at=matches[i].index,diff=Math.abs(artist.slice(0,at).length-artist.slice(at).length);
  if(diff<best){best=diff;cut=at;}
 }
 return [artist.slice(0,cut),artist.slice(cut)];
}
// Scene 06: editorial techno typography and a vertical wireframe spectral relief.
export function hudTextTerrainLayout(w,h,two){
 const social=socialShape(w,h),p=w<h||!!social,sz=h*(social?.09:p?.105:.174),ty=h*(social?.479:p?.455:.31),trackY=h*(social?.615:p?.665:.704),trackSize=h*(social?.049:p?.043:.079),base=h*(social?.92:.90);
 const top=h*(social?.68:p?.39:.165),depth=h*.009,amplitude=base-top-depth;
 return {ty,sz,trackY,trackSize,base,top,depth,amplitude};
}
export function hudCoverLayout(w,h){
 const p=w<h||!!socialShape(w,h),iw=socialShape(w,h)?Math.min(w*.34,h*.205):p?w*.38:h*.297;
 // Anchor the complete photo + live instrument panel to the upper frame.
 return {px:p?w*.5:w*.955-iw/2,py:h*(p?.058:.075)+iw/2,iw};
}
export function hudCaptionBoxes(w,h,two){
 const p=w<h||!!socialShape(w,h),l=hudTextTerrainLayout(w,h,two),left=w*.051,width=w*(p?.898:.716);
 const social=socialShape(w,h),top=p?h*.382:h*.215,bottom=social?h*.575:p?h*.61:h*.65;
 return {title:{x:left+width/2,y:(top+bottom)/2,w:width,h:bottom-top,size:l.sz},
 track:{x:left+(p?w*.898:w*.70)/2,y:l.trackY,w:p?w*.898:w*.70,h:l.trackSize,size:l.trackSize},
 extra:{x:w*.20,y:h*.111,w:w*.30,h:h*.05,size:h*.015}};
}
// Three frequency regions can form high crests, but the entire spectrum
// forms one continuous moving relief. A weak, broad hill is not a cone.
const hudNeighborPlan=Array.from({length:64},(_,i)=>({a:Math.max(0,i-2),b:Math.max(0,i-1),c:Math.min(63,i+1),d:Math.min(63,i+2),e:Math.max(0,i-5),f:Math.max(0,i-3),g:Math.min(63,i+3),h:Math.min(63,i+5)}));
export function hudPeakProfile(s){
 const bands=Array.from({length:64},(_,i)=>clamp(Number(s.bands?.[i])||0));
 const smooth=bands.map((v,i)=>{const {a,b,c,d}=hudNeighborPlan[i];return .08*bands[a]+.22*bands[b]+.40*v+.22*bands[c]+.08*bands[d];});
 const groups=[[0,16,.155,1],[16,37,.483,.55],[37,64,.795,.45]];
 const lobes=groups.map(([lo,hi,center,gain])=>{
  let peak=0,sum=0,weighted=0;for(let i=lo;i<hi;i++){peak=Math.max(peak,bands[i]);sum+=smooth[i];weighted+=smooth[i]*(i-lo)/(hi-lo-1);}
  const mean=sum/(hi-lo),centroid=sum?weighted/sum:.5;
  const raw=.76*peak+.24*mean,v=Math.pow(raw,lo===0?1.12:1.02);
  // Wide rolling hills at lower levels; high isolated attacks keep a
  // narrower rounded crest, rather than three identical steep cones.
  const width=.026+.043*(1-v)+.035*mean;
  return {center:center+(centroid-.5)*.065,width,value:v*gain};
 });
 return bands.map((b,i)=>{
  const f=i/63;
  // Full-width, independently responding secondary relief. No artificial
  // floor: all components are exactly zero during silence.
  const {e,f:g0,g,h}=hudNeighborPlan[i],near=smooth[i],wide=(smooth[e]+2*smooth[g0]+3*near+2*smooth[g]+smooth[h])/9;
  const local=.115*Math.pow(near,.76)+.075*Math.pow(wide,.76)+.068*b;
  let primary=0;
  for(const p of lobes){
   const d=(f-p.center)/p.width;
   primary+=p.value*Math.exp(-.5*d*d);
  }
  return clamp(primary+(1-primary)*local);
 });
}
export function hudTerrainRows(w,cw,s,base,depth,amplitude){
 const profile=hudPeakProfile(s),left=(w-cw)/2;
 return Array.from({length:10},(_,j)=>{
  const q=j/9;
  return profile.map((v,i)=>[left+i*cw/63,base-v*(amplitude*q+depth*q*q)]);
 });
}
// Shape-preserving cubic interpolation: derivative is zero at extrema,
// harmonic mean elsewhere. No overshoot above a crest or below the base.
export function hudCurveSegments(points){
 const slopes=points.slice(1).map((p,i)=>{const dx=p[0]-points[i][0];return dx?(p[1]-points[i][1])/dx:0;});
 const tangent=points.map((_,i)=>{
  if(i===0||i===points.length-1)return 0;
  const a=slopes[i-1],b=slopes[i];return a*b>0?2*a*b/(a+b):0;
 });
 return points.slice(1).map((p,i)=>{
  const a=points[i],dx=(p[0]-a[0])/3;
  return [[a[0]+dx,a[1]+dx*tangent[i]],[p[0]-dx,p[1]-dx*tangent[i+1]],p];
 });
}
function hudCurve(c,points,segments){
 c.moveTo(...points[0]);for(const [a,b,d] of segments)c.bezierCurveTo(...a,...b,...d);
}
function hudCrestStroke(c,points,segments,color,width){
 c.beginPath();hudCurve(c,points,segments);c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke();
}
// Original angular glyph outlines, designed on a 10×10 grid. Counters are
// separate contours, so both the filled and hollow versions share geometry.
const hudGlyphs={
 A:'0,10 0,3 3,0 7,0 10,3 10,10 7.4,10 7.4,7.5 2.6,7.5 2.6,10|2.6,5 7.4,5 7.4,3.9 6,2.5 4,2.5 2.6,3.9',
 B:'0,0 7.5,0 10,2 10,4 8.7,5 10,6 10,8 7.8,10 0,10|2.6,2.5 2.6,4 7,4 7.5,3.2 7,2.5|2.6,6 2.6,7.5 7,7.5 7.5,6.8 7,6',
 C:'2.5,0 8,0 10,2 10,3 7.3,3 6.7,2.5 3.5,2.5 2.6,3.4 2.6,6.6 3.5,7.5 6.7,7.5 7.3,7 10,7 10,8 8,10 2.5,10 0,7.5 0,2.5',
 D:'0,0 7,0 10,3 10,7 7,10 0,10|2.6,2.5 2.6,7.5 6,7.5 7.4,6 7.4,4 6,2.5',
 E:'0,0 10,0 10,2.5 2.6,2.5 2.6,3.8 8.5,3.8 8.5,6.2 2.6,6.2 2.6,7.5 10,7.5 10,10 0,10',
 F:'0,0 10,0 10,2.5 2.6,2.5 2.6,4 8.5,4 8.5,6.4 2.6,6.4 2.6,10 0,10',
 G:'2.5,0 8,0 10,2 10,3 7.3,3 6.7,2.5 3.5,2.5 2.6,3.4 2.6,6.6 3.5,7.5 7.4,7.5 7.4,6.3 5.5,6.3 5.5,4.2 10,4.2 10,8 8,10 2.5,10 0,7.5 0,2.5',
 H:'0,0 2.6,0 2.6,3.8 7.4,3.8 7.4,0 10,0 10,10 7.4,10 7.4,6.2 2.6,6.2 2.6,10 0,10',
 I:'3.7,0 6.3,0 6.3,10 3.7,10',
 J:'7.4,0 10,0 10,7.5 7.5,10 2.5,10 0,7.5 0,6 2.6,6 2.6,6.8 3.3,7.5 6.6,7.5 7.4,6.7',
 K:'0,0 2.6,0 2.6,4 6.8,0 10,0 10,1 5.8,5 10,9 10,10 6.7,10 2.6,6 2.6,10 0,10',
 L:'0,0 2.6,0 2.6,7.5 10,7.5 10,10 0,10',
 M:'0,10 0,0 2.7,0 5,3 7.3,0 10,0 10,10 7.4,10 7.4,4.4 5,7 2.6,4.4 2.6,10',
 N:'0,10 0,0 2.6,0 7.4,5.8 7.4,0 10,0 10,10 7.4,10 2.6,4.2 2.6,10',
 O:'2.6,0 7.4,0 10,2.6 10,7.4 7.4,10 2.6,10 0,7.4 0,2.6|3.7,2.6 2.6,3.7 2.6,6.3 3.7,7.4 6.3,7.4 7.4,6.3 7.4,3.7 6.3,2.6',
 P:'0,0 7.7,0 10,2.2 10,5.1 7.7,7.1 2.6,7.1 2.6,10 0,10|2.6,2.5 2.6,4.6 6.7,4.6 7.4,4 7.4,3.2 6.7,2.5',
 Q:'2.6,0 7.4,0 10,2.6 10,7.4 8.9,8.5 10,9.5 10,10 7.2,10 6.5,9.5 2.6,10 0,7.4 0,2.6|3.7,2.6 2.6,3.7 2.6,6.3 3.7,7.4 5,7.4 4,6.2 6.8,6.2 7.4,6.8 7.4,3.7 6.3,2.6',
 R:'0,0 7.7,0 10,2.2 10,4.7 8,6.5 10,9 10,10 7,10 4.5,7 2.6,7 2.6,10 0,10|2.6,2.5 2.6,4.5 6.7,4.5 7.4,3.5 6.7,2.5',
 S:'2,0 8,0 10,2 10,3 7.3,3 6.6,2.5 3.1,2.5 2.6,3.1 3.3,3.8 7.8,3.8 10,6 10,8 8,10 2,10 0,8 0,7 2.7,7 3.4,7.5 6.8,7.5 7.4,6.8 6.7,6.2 2.2,6.2 0,4 0,2',
 T:'0,0 10,0 10,2.6 6.3,2.6 6.3,10 3.7,10 3.7,2.6 0,2.6',
 U:'0,0 2.6,0 2.6,6.5 3.6,7.5 6.4,7.5 7.4,6.5 7.4,0 10,0 10,7.4 7.4,10 2.6,10 0,7.4',
 V:'0,0 2.8,0 5,6.6 7.2,0 10,0 10,1 6.4,10 3.6,10 0,1',
 W:'0,0 2.5,0 3.4,6 5,2.7 6.6,6 7.5,0 10,0 10,2 8.3,10 6,10 5,7.1 4,10 1.7,10 0,2',
 X:'0,0 3.1,0 5,3.1 6.9,0 10,0 10,1 6.7,5 10,9 10,10 6.9,10 5,6.9 3.1,10 0,10 0,9 3.3,5 0,1',
 Y:'0,0 3,0 5,3.5 7,0 10,0 10,1 6.3,6 6.3,10 3.7,10 3.7,6 0,1',
 Z:'0,0 10,0 10,2.2 3.6,7.5 10,7.5 10,10 0,10 0,7.8 6.4,2.5 0,2.5',
 '»':'0,0 2.5,0 6.4,4 6.4,6 2.5,10 0,10 0,8 3.5,5 0,2|5.6,0 7.5,0 11.4,4 11.4,6 7.5,10 5.6,10 5.6,8 9,5 5.6,2',
 'Б':'0,0 9,0 9,2.5 2.6,2.5 2.6,3.8 7.7,3.8 10,6 10,8 7.7,10 0,10|2.6,6.2 2.6,7.5 6.8,7.5 7.4,6.8 6.8,6.2',
 'Г':'0,0 10,0 10,2.6 2.6,2.6 2.6,10 0,10',
 'И':'0,0 2.6,0 2.6,5.8 7.4,0 10,0 10,10 7.4,10 7.4,4.2 2.6,10 0,10',
 'П':'0,0 10,0 10,10 7.4,10 7.4,2.6 2.6,2.6 2.6,10 0,10',
 'Ч':'0,0 2.6,0 2.6,3.5 3.5,4.4 7.4,4.4 7.4,0 10,0 10,10 7.4,10 7.4,7 2.5,7 0,4.5',
 'Ь':'0,0 2.6,0 2.6,3.8 7.7,3.8 10,6 10,8 7.7,10 0,10|2.6,6.2 2.6,7.5 6.8,7.5 7.4,6.8 6.8,6.2',
 'Ш':'0,0 2.2,0 2.2,7.5 3.9,7.5 3.9,0 6.1,0 6.1,7.5 7.8,7.5 7.8,0 10,0 10,10 0,10',
 'У':'0,0 2.8,0 5.1,4.4 7.2,0 10,0 10,1 5,10 2,10 2,8.5 3.7,6.7 0,1',
 'Ү':'0,0 3,0 5,3.5 7,0 10,0 10,1 6.3,6 6.3,10 3.7,10 3.7,6 0,1',
 'Ө':'2.6,0 7.4,0 10,2.6 10,7.4 7.4,10 2.6,10 0,7.4 0,2.6|3.7,2.6 2.6,3.7 2.6,4 7.4,4 7.4,3.7 6.3,2.6|2.6,6 2.6,6.3 3.7,7.4 6.3,7.4 7.4,6.3 7.4,6'
};
// Additional Cyrillic/Kazakh glyphs use the same angular design.
// Descenders are kept within the cap-height box for consistent rows.
Object.assign(hudGlyphs,{
 'Ә':'2.5,0 7.5,0 10,2.5 10,7.5 7.5,10 2.5,10 0,7.5 0,4 7.4,4 7.4,3.5 6.5,2.5 3.5,2.5 2.6,3 0,3 0,2.5|2.6,6.1 2.6,6.7 3.5,7.5 6.5,7.5 7.4,6.7 7.4,6.1',
 'Ғ':'0,0 10,0 10,2.6 3.2,2.6 3.2,4.4 6.6,4.4 6.6,6.3 3.2,6.3 3.2,10 .7,10 .7,6.3 0,6.3 0,4.4 .7,4.4 .7,0',
 'Қ':'0,0 2.5,0 2.5,3.8 6.7,0 10,0 10,1 5.7,4.8 9.1,7.8 10,7.8 10,10 7.6,10 7.6,9 5.8,9 2.5,6 2.5,9 0,9',
 'Ң':'0,0 2.5,0 2.5,3.5 6.9,3.5 6.9,0 9.4,0 9.4,7.5 10,7.5 10,10 7.4,10 7.4,9 6.9,9 6.9,6 2.5,6 2.5,9 0,9',
 'Ұ':'0,0 3,0 5,3.5 7,0 10,0 10,1 6.3,6 6.3,6.5 8,6.5 8,8 6.3,8 6.3,10 3.7,10 3.7,8 2,8 2,6.5 3.7,6.5 3.7,6 0,1',
 'Һ':'0,0 2.6,0 2.6,3.7 7.4,3.7 10,6.1 10,10 7.4,10 7.4,7.1 6.5,6.2 2.6,6.2 2.6,10 0,10',
 'Д':'2,0 8.5,0 8.5,7.3 10,7.3 10,10 7.5,10 7.5,9.2 2.5,9.2 2.5,10 0,10 0,7.3 1,7.3|4,2.4 3.2,7.3 6,7.3 6,2.4',
 'Л':'2.7,0 10,0 10,10 7.4,10 7.4,2.6 4.7,2.6 2.7,10 0,10 0,8.8',
 'Ж':'0,0 2.8,0 3.8,3.4 3.8,0 6.2,0 6.2,3.4 7.2,0 10,0 10,1 7.5,5 10,9 10,10 7.2,10 6.2,6.6 6.2,10 3.8,10 3.8,6.6 2.8,10 0,10 0,9 2.5,5 0,1',
 'З':'0,0 7.7,0 10,2.2 10,4 8.7,5 10,6 10,7.8 7.7,10 0,10 0,7.5 6.8,7.5 7.4,6.8 6.8,6.1 3,6.1 3,3.9 6.8,3.9 7.4,3.2 6.8,2.5 0,2.5',
 'Ц':'0,0 2.6,0 2.6,7 6.7,7 6.7,0 9.3,0 9.3,7 10,7 10,10 7.4,10 7.4,9.3 0,9.3',
 'Щ':'0,0 2,0 2,7 3.6,7 3.6,0 5.6,0 5.6,7 7.2,7 7.2,0 9.2,0 9.2,7 10,7 10,10 7.7,10 7.7,9.3 0,9.3',
 'Ъ':'0,0 4,0 4,3.8 7.7,3.8 10,6 10,8 7.7,10 1.5,10 1.5,2.5 0,2.5|4,6.2 4,7.5 6.8,7.5 7.4,6.8 6.8,6.2',
 'Ы':'0,0 2.4,0 2.4,3.8 5.8,3.8 7.2,5.4 7.2,8.4 5.8,10 0,10|2.4,6.1 2.4,7.7 4.8,7.7 5.1,7.3 5.1,6.5 4.8,6.1|7.8,0 10,0 10,10 7.8,10',
 'Э':'0,0 7.5,0 10,2.5 10,7.5 7.5,10 0,10 0,7.5 6.4,7.5 7.4,6.5 7.4,6.1 3,6.1 3,3.9 7.4,3.9 7.4,3.5 6.4,2.5 0,2.5',
 'Ю':'0,0 2.3,0 2.3,3.9 3.5,3.9 3.5,2 5.5,0 8,0 10,2 10,8 8,10 5.5,10 3.5,8 3.5,6.1 2.3,6.1 2.3,10 0,10|5.7,2.9 5.7,7.1 6.3,7.7 7.2,7.7 7.8,7.1 7.8,2.9 7.2,2.3 6.3,2.3',
 'Я':'2.3,0 10,0 10,10 7.4,10 7.4,6.8 5.6,6.8 2.8,10 0,10 0,9 2.7,6.3 0,4.7 0,2.3|2.6,3.1 2.6,4.3 3.2,4.7 7.4,4.7 7.4,2.5 3.2,2.5',
 'Ф':'3.7,0 6.3,0 6.3,1.3 8.3,1.3 10,3 10,7 8.3,8.7 6.3,8.7 6.3,10 3.7,10 3.7,8.7 1.7,8.7 0,7 0,3 1.7,1.3 3.7,1.3|2.2,3.7 2.2,6.3 3,6.8 3.7,6.8 3.7,3.2 3,3.2|6.3,3.2 6.3,6.8 7,6.8 7.8,6.3 7.8,3.7 7,3.2',
 'Й':'0,2.1 2.6,2.1 2.6,6.2 7.4,2.1 10,2.1 10,10 7.4,10 7.4,5.9 2.6,10 0,10|2.7,0 4,0 4.5,.65 5.5,.65 6,0 7.3,0 6.6,1.5 3.4,1.5',
 'Ё':'0,2 10,2 10,4 2.6,4 2.6,5.1 8.5,5.1 8.5,7 2.6,7 2.6,8 10,8 10,10 0,10|2,0 4,0 4,1.3 2,1.3|6,0 8,0 8,1.3 6,1.3'
});
Object.assign(hudGlyphs,{
 '0':'2.5,0 7.5,0 10,2.5 10,7.5 7.5,10 2.5,10 0,7.5 0,2.5|3.5,2.5 2.5,3.5 2.5,6.5 3.5,7.5 6.5,7.5 7.5,6.5 7.5,3.5 6.5,2.5',
 '1':'2,2.4 4.2,0 6.7,0 6.7,7.5 9,7.5 9,10 1.5,10 1.5,7.5 4.1,7.5 4.1,3.3 2,3.3',
 '2':'0,2 2.2,0 7.8,0 10,2.2 10,4.5 2.7,7.5 10,7.5 10,10 0,10 0,6.4 7.4,3.4 6.8,2.5 3.2,2.5 2.6,3.5 0,3.5',
 '3':'0,0 7.8,0 10,2.2 10,4 8.8,5 10,6 10,7.8 7.8,10 0,10 0,7.5 6.8,7.5 7.4,6.8 6.8,6.1 3.2,6.1 3.2,3.9 6.8,3.9 7.4,3.2 6.8,2.5 0,2.5',
 '4':'0,0 2.6,0 2.6,4.8 7.4,4.8 7.4,0 10,0 10,10 7.4,10 7.4,7.3 0,7.3',
 '5':'0,0 10,0 10,2.5 2.6,2.5 2.6,3.8 7.8,3.8 10,6 10,8 8,10 0,10 0,7.5 6.8,7.5 7.4,6.8 6.8,6.2 0,6.2',
 '6':'2.5,0 10,0 10,2.5 3.5,2.5 2.6,3.5 7.8,3.5 10,5.7 10,8 8,10 2.5,10 0,7.5 0,2.5|2.6,6 2.6,6.8 3.4,7.5 6.6,7.5 7.4,6.8 6.6,6',
 '7':'0,0 10,0 10,2.4 5.5,10 2.3,10 6.8,2.5 0,2.5',
 '8':'2.2,0 7.8,0 10,2.2 10,4 8.8,5 10,6 10,7.8 7.8,10 2.2,10 0,7.8 0,6 1.2,5 0,4 0,2.2|2.6,3.2 3.3,4 6.7,4 7.4,3.2 6.7,2.5 3.3,2.5|2.6,6.8 3.3,7.5 6.7,7.5 7.4,6.8 6.7,6 3.3,6',
 '9':'2.2,0 7.8,0 10,2.2 10,7.5 7.5,10 0,10 0,7.5 6.5,7.5 7.4,6.5 2.2,6.5 0,4.3 0,2.2|2.6,3 2.6,3.7 3.4,4.2 7.4,4.2 7.4,3.2 6.6,2.5 3.4,2.5',
 '-':'0,4.1 6,4.1 6,6.1 0,6.1',
 '.':'0,7.5 2.5,7.5 2.5,10 0,10',
 ':':'0,2.5 2.5,2.5 2.5,5 0,5|0,7.5 2.5,7.5 2.5,10 0,10',
 '/':'0,10 5.5,0 8.4,0 2.9,10',
 '+':'0,4 3.8,4 3.8,0 6.2,0 6.2,4 10,4 10,6.3 6.2,6.3 6.2,10 3.8,10 3.8,6.3 0,6.3',
 '!':'0,0 2.5,0 2.5,6.7 0,6.7|0,7.7 2.5,7.7 2.5,10 0,10'
});
function hudAdvance(ch){return ch===' '?5:ch==='»'?12.5:'.:!'.includes(ch)?3.8:ch==='-'?7.1:ch==='/'?9.5:ch==='I'||ch==='І'?5.3:11.1;}
const hudAliases={'А':'A','В':'B','Е':'E','К':'K','М':'M','Н':'H','О':'O','Р':'P','С':'C','Т':'T','Х':'X','І':'I'};
const hudGlyphCache=new Map();
function hudGlyph(ch){
 const k=hudAliases[ch]||ch;if(!hudGlyphs[k])return null;
 if(!hudGlyphCache.has(k))hudGlyphCache.set(k,hudGlyphs[k].split('|').map(v=>v.split(' ').map(p=>p.split(',').map(Number))));
 return hudGlyphCache.get(k);
}
export function hudGlyphAvailable(ch){return !!hudGlyph(String(ch).toUpperCase());}
function hudTechText(c,value,x,y,width,height,outline,aspect=outline?1.01:.96,customFont=null,contrast=false){
 const text=String(value??'').toLocaleUpperCase('en-US');if(!text.trim())return;
 // Preserve unsupported glyphs through a locally available multilingual font.
 const chars=Array.from(text),custom=chars.every(ch=>ch===' '||hudGlyph(ch));
 const col=outline?(contrast?'#84e6c9':'#4bcfa7'):'#f4f7fb';
 if(!custom||customFont){sceneCaption(c,text,{x:x+width/2,y:y+height/2,w:width,h:height,size:height*.90},[{font:customFont||'"Bahnschrift", "Segoe UI", "Noto Sans", Arial, sans-serif',align:'left',weight:'900',outline,width:Math.max(.8,height*.013),color:col}]);return;}
 const units=chars.reduce((sum,ch)=>sum+hudAdvance(ch),0)-1.1;
 const safeWidth=Math.max(1,width-2),cap=Math.min(height,safeWidth/Math.max(1,units)*10/.68),sx=Math.min(cap*aspect,safeWidth/units*10)/10,sy=cap/10;
 y+=(height-cap)*.5;
 c.save();c.translate(x+1,y);c.scale(sx,sy);
 let pos=0;for(const ch of chars){if(ch===' '){pos+=5;continue;}const paths=hudGlyph(ch),shift=ch==='I'||ch==='І'?-3.7:0;c.beginPath();for(const contour of paths){c.moveTo(pos+shift+contour[0][0],contour[0][1]);for(let i=1;i<contour.length;i++)c.lineTo(pos+shift+contour[i][0],contour[i][1]);c.closePath();}
  if(outline){c.strokeStyle=col;c.lineWidth=contrast?.20:.115;c.lineJoin='miter';c.stroke();}else{c.fillStyle=col;c.fill('evenodd');}
  pos+=hudAdvance(ch);
 }c.restore();
}
const hudCache=new Map();
function hudAtmosphere(c,w,h){
 const p=w<h,key=socialShape(w,h)||(p?'p':'l');if(hudCache.has(key))return hudCache.get(key);
 const aw=socialShape(w,h)?540:p?540:1080,ah=socialShape(w,h)?Math.max(1,Math.round(540*h/w)):p?960:546,a=stageCanvas(c,aw,ah),g=a.getContext('2d');
 rect(g,0,0,aw,ah,grad(g,0,0,aw,ah,[[0,'#101416'],[.38,'#303637'],[.67,'#5c6060'],[1,'#172326']]));
 // Deterministic layered smoke and film grain, generated only once.
 for(let i=0;i<65;i++){const x=rnd(i*19+6)*aw,y=rnd(i*31+8)*ah,rr=ah*(.07+.32*rnd(i*7+3));glow(g,x,y,rr,i%3?'#a5b0ae19':'#060a0d55');}
 g.save();g.globalAlpha=.17;for(let i=0;i<18000;i++)rect(g,rnd(i*11+33)*aw,rnd(i*37+5)*ah,1,1,i%2?'#b4c0c1':'#020607');g.restore();
 hudCache.set(key,a);return a;
}
function hudPhoto(c,img,x,y,w,h,zoom=1){
 if(!img){picture(c,null,x,y,w,h);return;}
 const iw=img.videoWidth||img.naturalWidth||img.width,ih=img.videoHeight||img.naturalHeight||img.height;if(!iw||!ih)return;
 const z=Math.max(w/iw,h/ih)*zoom;
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();drawPhoto(c,img,x+(w-iw*z)/2,y+(h-ih*z)/2,iw*z,ih*z);c.restore();
}
export function hudPanelLevels(s){return spectrumLevels(s,{curve:'soft'},32);}
export function hudIndicatorLevels(bands){return Array.from({length:5},(_,j)=>{const lo=Math.floor(j*32/5),hi=Math.floor((j+1)*32/5);let peak=0,sum=0;for(let i=lo;i<hi;i++){const v=clamp(bands[i]||0);peak=Math.max(peak,v);sum+=v;}return .65*peak+.35*sum/(hi-lo);});}
export function hudPanelTip(v,lh){const a=clamp(v||0);return Math.min(lh*.09,lh*.10*a);}
export function hudMatrixCells(bands){return Array.from({length:25},(_,i)=>{const k=Math.round(i*31/24),v=clamp(bands[k]||0);return {x:i%5,y:Math.floor(i/5),alpha:.72*v};});}
export function hudPanelPcm(s,x,y,w,h){return Array.from({length:64},(_,i)=>({x:x+w*i/63,y:y+h*.5-visualWaveSample(s,i)*h*.42}));}
function hudPanelPcmInk(c,s,x,y,w,h){const pts=hudPanelPcm(s,x,y,w,h);c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.strokeStyle='#a7ffe3';c.lineWidth=Math.max(.5,h*.045);c.beginPath();c.moveTo(pts[0].x,pts[0].y);for(const p of pts.slice(1))c.lineTo(p.x,p.y);c.stroke();c.restore();}
function hudPanel(c,x,y,w,h,s,t){
 const mint='#36cba0',dim='#2b8c73',bands=hudPanelLevels(s),indicators=hudIndicatorLevels(bands);
 const yy=y+h*.08;
 rect(c,x,yy,w,h*.43,'#061612c9');line(c,[[x,yy-1],[x+w,yy-1]],'#143a31',.7);
 rect(c,x,yy,w*.10,h*.12,mint);line(c,[[x+w*.025,yy+h*.085],[x+w*.047,yy+h*.025],[x+w*.063,yy+h*.08]],'#071b15',1.4);
 for(let j=0;j<3;j++)line(c,[[x+w*.13,yy+h*(.03+j*.026)],[x+w*.35,yy+h*(.03+j*.026)]],dim,Math.max(.45,h*.009));
 for(let j=0;j<5;j++){const cx=x+w*(.43+j*.083),cy=yy+h*.06,r=h*.052;circle(c,cx,cy,r,null,mint,.9);circle(c,cx,cy,r*.5,null,dim,.7);c.save();c.globalAlpha=.28+.72*indicators[j];circle(c,cx,cy,r*.23,mint);c.restore();}
 const bx=x+w*.86,bw=w*.14;rounded(c,bx,yy,bw,h*.115,2,null,mint);label(c,'06',bx+bw/2,yy+h*.058,h*.075,{color:'#dbffed',weight:'700'});
 line(c,[[x,yy+h*.158],[x+w,yy+h*.158]],mint,.8);
 const lx=x+w*.36,ly=yy+h*.19,lh=h*.21;
 c.strokeStyle=dim;c.lineWidth=.75;c.strokeRect(x,ly,w*.33,lh);
 label(c,'SOUND',x+w*.165,ly+lh*.31,h*.075,{color:mint,weight:'900',max:w*.30});
 label(c,'SPECTRUM',x+w*.165,ly+lh*.76,h*.039,{color:mint,weight:'600',max:w*.30});
 // Abstract diagnostic matrix, not a fake QR code or reference branding.
 for(let j=0;j<5;j++)for(let i=0;i<5;i++)if(rnd(i*17+j*37+9)>.48)rect(c,lx+i*w*.024,ly+j*lh*.19,w*.018,lh*.14,dim);
 c.save();for(const p of hudMatrixCells(bands)){if(p.alpha<=0)continue;c.globalAlpha=p.alpha;rect(c,lx+p.x*w*.024,ly+p.y*lh*.19,w*.018,lh*.14,'#b7ffe9');}c.restore();
 const start=x+w*.52,span=w*.48;
 for(let i=0;i<32;i++){const xx=start+i*span/32,v=bands[i],bw=Math.max(.6,span/48);for(const q of hudPanelSegments(v,lh)){rect(c,xx,ly+q.y,bw,q.h,'#15392e');if(q.alpha>0){c.save();c.globalAlpha=q.alpha;rect(c,xx,ly+q.y,bw,q.h,i%4?mint:'#b7ffe9');c.restore();}}}
 for(let i=0;i<3;i++){const y0=ly+lh*(.05+i*.085);line(c,[[start,y0],[x+w,y0]],'#309f7855',.5);}hudPanelPcmInk(c,s,x+w*.02,yy+h*.174,w*.29,h*.027);
}
export function hudCrestMarker(v,left,right){if(v<left||v<=right)return 0;return clamp((v-.12)/.18)*(1+v);}
export function hudReliefLight(s){return [.12*clamp(s.bass||0),.13*clamp(s.mid||0),.14*clamp(s.high||0)];}
export function hudLocalFacets(mesh,s){const levels=hudLocalRibLight(s);return Array.from({length:63},(_,i)=>{const v=Math.max(levels[i],levels[i+1]);return {i,alpha:.68*v,top:mesh[8][i],bottom:mesh[5][i]};}).filter(p=>p.alpha>0);}
function hudLocalFacetInk(c,mesh,curves,s){const facets=hudLocalFacets(mesh,s);c.save();c.fillStyle='#d9eeff';for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const p of facets){if(Math.min(2,Math.floor(p.alpha/.2448*3))!==bin)continue;const i=p.i,[a,b,q]=curves[8][i],[d,f]=curves[5][i];c.moveTo(...p.top);c.bezierCurveTo(...a,...b,...q);c.lineTo(...mesh[5][i+1]);c.bezierCurveTo(...f,...d,...p.bottom);c.closePath();sum+=p.alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}c.restore();}
export function hudLowerFacets(mesh,s){const a=hudLocalRibLight(s);return Array.from({length:63},(_,i)=>({i,alpha:.46*Math.max(a[i],a[i+1]),top:mesh[5][i],bottom:mesh[2][i]})).filter(q=>q.alpha>0);}
function hudLowerFacetInk(c,mesh,curves,s){const facets=hudLowerFacets(mesh,s);c.save();c.fillStyle='#9bcdf3';for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const p of facets){if(Math.min(2,Math.floor(p.alpha/.1656*3))!==bin)continue;const i=p.i,[a,b,q]=curves[5][i],[d,f]=curves[2][i];c.moveTo(...p.top);c.bezierCurveTo(...a,...b,...q);c.lineTo(...mesh[2][i+1]);c.bezierCurveTo(...f,...d,...p.bottom);c.closePath();sum+=p.alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}c.restore();}
function hudReliefFill(c,mesh,curves,s){const a=hudReliefLight(s),colors=['#9ac8ff','#d5eaff','#f1f8ff'];for(let j=0;j<3;j++){if(a[j]<=0)continue;const top=3+j*3,bottom=top-3;c.save();c.globalAlpha=a[j];c.beginPath();hudCurve(c,mesh[top],curves[top]);for(let i=mesh[bottom].length-1;i>=0;i--)c.lineTo(...mesh[bottom][i]);c.closePath();c.fillStyle=colors[j];c.fill();c.restore();}}
export function hudLocalRibLight(s){return Array.from(spectrumLevels(s,{curve:'soft'},64),v=>.36*v);}
export function hudCrestLocal(s){const a=hudLocalRibLight(s);return Array.from({length:63},(_,i)=>Math.max(a[i],a[i+1])*.72);}
function hudCrestLocalInk(c,crest,curves,s,u){const a=hudCrestLocal(s);c.save();c.strokeStyle='#f8fdff';c.lineWidth=Math.max(.7,u*.0024);for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(let i=0;i<a.length;i++){const v=a[i];if(v<=0||Math.min(2,Math.floor(v/.2592*3))!==bin)continue;c.moveTo(...crest[i]);const [b,d,q]=curves[i];c.bezierCurveTo(...b,...d,...q);sum+=v;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
export function hudRibJunctions(mesh,s){const levels=hudLocalRibLight(s);return levels.flatMap((v,i)=>v>0?[{x:mesh[6][i][0],y:mesh[6][i][1],alpha:v*.86}]:[]);}
export function hudRibJunctionTails(mesh,s){return hudLocalRibLight(s).flatMap((v,i)=>{if(v<=0)return [];const a=mesh[6][i],b=mesh[7][i];return [{x:a[0],y:a[1],ex:b[0],ey:a[1]+(b[1]-a[1])*.55,alpha:.72*v}];});}
function hudRibJunctionInk(c,mesh,s,u){const points=hudRibJunctions(mesh,s);if(!points.length)return;c.save();c.fillStyle='#eefaff';const r=Math.max(.48,u*.0011);for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const p of points){if(Math.min(2,Math.floor(p.alpha/.3096*3))!==bin)continue;c.moveTo(p.x+r,p.y);c.arc(p.x,p.y,r,0,TAU);sum+=p.alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}c.strokeStyle='#f1f8ff';c.lineWidth=Math.max(.5,u*.0012);const tails=hudRibJunctionTails(mesh,s);for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const p of tails){if(Math.min(2,Math.floor(p.alpha/.2592*3))!==bin)continue;c.moveTo(p.x,p.y);c.lineTo(p.ex,p.ey);sum+=p.alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
function hudLocalRibInk(c,mesh,s,u){const levels=hudLocalRibLight(s);c.save();c.strokeStyle='#f2f9ff';c.lineWidth=Math.max(.6,u*.0011);for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(let i=0;i<64;i++){const v=levels[i];if(v<=0||Math.min(2,Math.floor(v/.36*3))!==bin)continue;const a=mesh[3][i],b=mesh[9][i];if(Math.abs(a[1]-b[1])<.1)continue;c.moveTo(...a);c.lineTo(...b);sum+=v;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
export function hudMeasuredCrest(mesh,s){const a=mesh[0],b=mesh[9],levels=spectrumLevels(s,{curve:'soft'},64);return Array.from(levels,(v,i)=>{const height=Math.max(0,a[i][1]-b[i][1]);return {x:a[i][0],base:a[i][1],top:a[i][1]-height*(.38+.62*Math.sqrt(v)),alpha:.48*v};});}
function hudMeasuredCrestInk(c,mesh,s,u){const p=hudMeasuredCrest(mesh,s);c.save();c.globalCompositeOperation='screen';c.strokeStyle='#e3f7ff';c.lineWidth=Math.max(.6,u*.0017);for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const q of p){if(q.alpha<=0||q.base<=q.top||Math.min(2,Math.floor(q.alpha/.48*3))!==bin)continue;c.moveTo(q.x,q.base);c.lineTo(q.x,q.top);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
export function hudMeasuredTerrain(w,cw,s,base,depth,amplitude,bands=spectrumLevels(s,{curve:'soft'},64)){const mesh=hudTerrainRows(w,cw,s,base,depth,amplitude);return mesh.map((row,j)=>row.map(([x,y],i)=>{const gain=i<16?.035:i<37?.105:.145,local=gain*Math.sqrt(bands[i]),q=j/9,extra=amplitude*q*local;return [x,Math.max(base-(amplitude*q+depth*q*q),y-extra)];}));}
export function hudMeasuredDiagonals(mesh,s){const bands=spectrumLevels(s,{curve:'soft'},64),out=[];for(let j=2;j<8;j+=2)for(let i=0;i<62;i+=2){const v=Math.max(bands[i],bands[i+2]);if(v<=.016)continue;const k=j%4?i:i+2;out.push({a:mesh[j][k],b:mesh[j+1][j%4?i+2:i],alpha:.10+.28*v});}return out;}
function hudMeasuredDiagonalInk(c,mesh,s,h){const p=hudMeasuredDiagonals(mesh,s);c.save();c.strokeStyle='#c4d8f1';c.lineWidth=Math.max(.45,h*.0008);for(let bin=0;bin<3;bin++){let n=0,sum=0;c.beginPath();for(const q of p){if(Math.min(2,Math.floor(q.alpha/.38*3))!==bin)continue;c.moveTo(...q.a);c.lineTo(...q.b);n++;sum+=q.alpha;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
function hud(c,w,h,s,t,m,img){
 const p=w<h||!!socialShape(w,h),u=Math.min(w,h),l=hudTextTerrainLayout(w,h,true),cover=hudCoverLayout(w,h),caps=hudCaptionBoxes(w,h,true),left=w*.051,right=w*.947,cw=right-left;
 const bass=clamp(Math.max(s.bass||0,s.sub||0)),hit=clamp(Math.max(s.beat||0,s.onset||0)),energy=clamp(s.energy||0);
 c.drawImage(hudAtmosphere(c,w,h),0,0,w,h);
 const generated=img['hud-generated.jpg'],photo=img.background||generated||img.cover;
 if(photo){c.save();c.filter='grayscale(1)';c.globalAlpha=photo===generated?1:.88;const drift=photo===generated?.012*(1+Math.sin(t*.23)):0;hudPhoto(c,photo,0,0,w,h,1.045+drift+.012*bass+.008*hit);c.restore();}
 rect(c,0,0,w,h,grad(c,0,0,w,h,[[0,'#070d0c55'],[.42,'#080b0b62'],[1,'#151b1e26']]));
 // Slowly travelling broad shadows and haze, independent of the text and cover.
 for(let j=0;j<3;j++){const f=.5+.5*Math.sin(t*(.31+j*.073)+j*2.1),xx=w*(.12+.39*j+.18*(f-.5)),yy=h*(.26+.22*j);c.save();c.translate(xx,yy);c.rotate(-.30+j*.19);c.scale(1.25,.70);c.globalAlpha=.30+.09*bass;glow(c,0,0,h*(.42+.12*j),'#02070bc4');c.restore();}
 c.save();c.globalAlpha=(photo?.17:.34)+.10*energy;glow(c,w*(.74+.08*Math.sin(t*.19)),h*.22,h*.78,'#c0c8c85e');c.restore();
 // A wide soft bank drifts over the lower background, behind the text.
 c.save();c.translate(w*(.52+.13*Math.sin(t*.24)),h*.72);c.scale(1.65,.47);c.globalAlpha=.30;glow(c,0,0,h*.69,'#030609d0');c.restore();
 rect(c,0,0,w,h,grad(c,0,0,0,h,[[0,'#09100c15'],[.65,'transparent'],[1,'#071014d9']]));
 // Small airborne particles drift continuously and brighten with high frequencies.
 for(let i=0;i<56;i++){const f=rnd(i+771),x=(rnd(i*13+21)*w+t*(2+5*f))%w,y=(rnd(i*23+54)*h-t*(3+7*f)%h+h)%h;
  const edge=Math.min(x/w,(w-x)/w,y/h,(h-y)/h),fade=clamp(edge/.055);
  c.save();c.globalAlpha=fade*(.055+.17*f)*(.75+.25*(s.high||0));circle(c,x,y,(.45+2.1*f)*u/546,'#d4dfe0');c.restore();}
 shade(c,w,h);
 c.strokeStyle='#3ab68e';c.lineWidth=Math.max(.8,h*.0017);c.strokeRect(w*.0245,h*.05,w*.951,h*.902);
 const microY=h*.103,microX=left,green='#39caa1';
 withTextField(c,m,'extra',{x:microX,y:microY,w:w*.3,h:h*.05},font=>label(c,m.extra||'AUDIO SYSTEM',microX,microY,h*.016,{align:'left',color:green,weight:'700',max:w*.30,font:font||'Arial'}));
 for(let i=0;i<5;i++){const yy=h*(.132+i*.010);for(let k=0;k<22-i*2;k++){const x=microX+k*w*.0051;line(c,[[x,yy],[x+w*(.002+.002*rnd(i*31+k)),yy]],'#31bc928e',Math.max(.45,h*.0013));}}
 const {px,py,iw}=cover;
 hudPhoto(c,img.cover,px-iw/2,py-iw/2,iw,iw);
 c.strokeStyle='#4bb49b50';c.lineWidth=1;c.strokeRect(px-iw/2,py-iw/2,iw,iw);
 hudPanel(c,px-iw/2,py+iw*.50,iw,iw*.91,s,t);
 const rows=hudTitleLines(m.artist),titleTop=caps.title.y-caps.title.h/2;
 const gap=caps.title.h*.18,rowHeight=rows.length===2?(caps.title.h-gap)/2:caps.title.h*.61;
 const rowStart=rows.length===2?titleTop:titleTop+caps.title.h*.15;
 for(let i=0;i<rows.length;i++){
  const add=i===0&&!p&&rows[i].trim().length>0&&rows[i].trim().length<=9?' »':'';
  withTextField(c,m,'artist',caps.title,font=>hudTechText(c,rows[i].trim()+add,left,rowStart+i*(rowHeight+gap),caps.title.w,rowHeight,true,i===0?1.01:.94,font,!!socialShape(w,h)));
 }
 // The fill, contour rows and bright crest use identical smooth curves.
 const measured=spectrumLevels(s,{curve:'soft'},64),mesh=hudOrderedTerrain(hudAnimatedTerrain(w,cw,s,l.base,l.depth,l.amplitude,t,measured)),crest=mesh[9],curves=hudOrderedCurves(mesh);
 const peak=crest.map(p=>(l.base-p[1])/(l.amplitude+l.depth));
 c.save();c.beginPath();c.rect(left,h*.055,cw,l.base-h*.055+5);c.clip();
 c.globalCompositeOperation='screen';
 c.beginPath();hudCurve(c,crest,curves[9]);c.lineTo(right,l.base);c.lineTo(left,l.base);c.closePath();
 c.fillStyle=grad(c,0,l.top,0,l.base,[[0,'#dceaff46'],[.5,'#c5d7f23e'],[1,'#9bb7d81b']]);c.fill();hudReliefFill(c,mesh,curves,s);hudLowerFacetInk(c,mesh,curves,s);hudLocalFacetInk(c,mesh,curves,s);hudLocalRibInk(c,mesh,s,u);hudRibJunctionInk(c,mesh,s,u);hudMeasuredCrestInk(c,mesh,s,u);
 // Smooth horizontal ribs; fewer diagonals so the relief reads as flowing
 // white terrain rather than a collection of pointed triangular cages.
 c.beginPath();
 for(let j=1;j<9;j++){
  const row=mesh[j];let pen=false;
  for(let i=0;i<63;i++){
   if(Math.max(peak[i],peak[i+1])<.008){pen=false;continue;}
   if(!pen)c.moveTo(...row[i]);
   const [a,b,d]=curves[j][i];c.bezierCurveTo(...a,...b,...d);pen=true;
  }
 }
 for(let i=0;i<64;i+=2)if(peak[i]>.012){c.moveTo(...mesh[0][i]);c.lineTo(...crest[i]);}
 c.strokeStyle='#d7e6ffb3';c.lineWidth=Math.max(.62,h*.00125);c.lineJoin='round';c.shadowColor='#d0e3ff';c.shadowBlur=h*(.006+.005*energy);c.stroke();c.shadowBlur=0;
 hudMeasuredDiagonalInk(c,mesh,s,h);hudTerrainRibInk(c,mesh,s,u);hudSlopeCellInk(c,mesh,s);hudFacetHighlightInk(c,mesh,s,h,t);hudIsolatedCrestInk(c,mesh,measured,u);hudCrestSurfaceInk(c,mesh,measured,u);
 // Thin highlighted vertices follow the actual crest, with no markers in silence.
 c.beginPath();for(let i=1;i<63;i++){const v=peak[i],size=hudCrestMarker(v,peak[i-1],peak[i+1]);if(size<=0)continue;const [x,y]=crest[i],r=Math.max(.55,u*.0018)*size;c.moveTo(x+r,y);c.arc(x,y,r,0,TAU);}c.fillStyle='#e7f4ffb3';c.fill();
 // Wider, neutral white-blue halo; the fine white core is still legible.
 c.save();c.shadowColor='#c2dcff';c.shadowBlur=h*(.023+.010*energy);
 hudCrestStroke(c,crest,curves[9],'#dceaffaf',Math.max(1.5,h*.0042));
 line(c,mesh[0],'#b7cdef8f',Math.max(1,h*.003));c.restore();
 c.save();c.shadowColor='#e1edff';c.shadowBlur=h*(.005+.004*hit);
 hudCrestStroke(c,crest,curves[9],'#f6f9ff',Math.max(1,h*.0019));hudCrestLocalInk(c,crest,curves[9],s,u);
 line(c,mesh[0],'#f0f6ff',Math.max(.8,h*.0014));c.restore();
 c.restore();
 const tr=caps.track;withTextField(c,m,'track',tr,font=>hudTechText(c,m.track,left,tr.y-tr.h*.5,tr.w,tr.h,false,.96,font));
}
// The leaf geometry is fixed. Only wind and measured musical accent
// change the transform; do not rebuild hundreds of identical points per tree.
const palmFronds=Array.from({length:9},(_,j)=>{
 const len=105+22*rnd(j),leaves=[];
 for(let i=1;i<25;i++){const f=i/25,xx=len*f,yy=-54*f*(1-f)+22*f*f,leaf=29*Math.sin(f*Math.PI)+5;
  leaves.push([[xx,yy],[xx+leaf*.58,yy-leaf],[xx+leaf*.82,yy-leaf*.8]],[[xx,yy],[xx+leaf*.5,yy+leaf*.80],[xx+leaf*.77,yy+leaf]]);
 }
 return {len,leaves};
});
export function featherPalm(c,x,y,k,lean,t,color,accent=0){
 const hit=clamp(accent);
 c.save();c.translate(x,y);c.rotate(lean);c.scale(k,k);let sway=Math.sin(t*.48+x*.01)*(8+4*hit);c.beginPath();c.moveTo(-9,0);c.quadraticCurveTo(3,-110,sway+8,-205);c.lineTo(sway+20,-205);c.quadraticCurveTo(9,-107,8,0);c.fillStyle=color;c.fill();c.translate(sway+14,-205);
 for(let j=0;j<9;j++){const {len,leaves}=palmFronds[j];c.save();c.rotate(-2.9+j*.68+Math.sin(t*.7+j)*(.035+.025*hit));c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(len*.55,-27,len,22);c.strokeStyle=color;c.lineWidth=2;c.stroke();for(let i=0;i<leaves.length;i++)line(c,leaves[i],color,i%2?1.1:1.3);c.restore();}c.restore();
}
export function miamiLayout(w,h){
 const u=Math.min(w,h),portrait=w<h;
 return {hy:h*(socialShape(w,h)?(w===h?.80:.76):portrait?.71:.875),artistY:h*(socialShape(w,h)?.255:portrait?.27:.285),trackY:h*(socialShape(w,h)?.43:portrait?.43:.49),
  artistSize:Math.min(w*(portrait?.16:.15),u*(portrait?.16:.218)),
  trackSize:Math.min(w*(portrait?.095:.083),u*(portrait?.095:.112))};
}
export function miamiWindowLevels(s){return spectrumLevels(s,{curve:'soft'},43);}
export function miamiShoreline(w,h,s){
 const u=Math.min(w,h),{hy}=miamiLayout(w,h),levels=spectrumLevels(s,{},64);
 return Array.from({length:64},(_,i)=>{
  const smooth=.14*levels[Math.max(0,i-2)]+.21*levels[Math.max(0,i-1)]+.30*levels[i]+.21*levels[Math.min(63,i+1)]+.14*levels[Math.min(63,i+2)];
  const v=clamp(smooth*(1+.40*(1-smooth)));
  return {x:w*i/63,y:hy-u*.075*v,base:hy,v};
 });
}
// Interpolate the measured 64-band profile into a dense row of neon tubes.
// No motion or peaks are invented in silence.
const miamiNeonPlan=Array.from({length:192},(_,i)=>{const f=(i+.5)/192,q=f*63,k=Math.floor(q),a=q-k,e=a*a*(3-2*a);return {f,k,e,gain:.72+.28*Math.sin(Math.PI*f)};});
export function miamiNeonBars(w,h,s){
 const {hy}=miamiLayout(w,h),u=Math.min(w,h),shore=miamiShoreline(w,h,s),n=192,left=w*.045,span=w*.91,step=span/n;
 return Array.from({length:n},(_,i)=>{
  const {f,k,e,gain}=miamiNeonPlan[i];
  const v=shore[k].v*(1-e)+shore[Math.min(63,k+1)].v*e;
  return {x:left+i*step,y:hy-u*.075*v*gain,base:hy,v,width:step*.53,f};
 });
}
const miamiPalmCache=new Map();
function miamiPalmCrown(c,color,variant){
 const key=color+'|'+variant;if(miamiPalmCache.has(key))return miamiPalmCache.get(key);
 const a=stageCanvas(c,640,640),g=a.getContext('2d');g.translate(320,250);g.scale(1.65,1.65);
 // Real tapered leaflets grow from curved rachises, with drooping tips.
 // Open, feathered silhouettes: individual rachises and narrow leaflets.
 const angles=[-1.12,-.58,-.06,.48,.98,2.19,2.76,3.30,3.86,4.42];
 for(let j=0;j<angles.length;j++){
  const len=87+48*rnd(j+variant*37),dir=angles[j]+.16*(rnd(j+45+variant)-.5),droop=27+25*rnd(j+31);
  g.save();g.rotate(dir);g.fillStyle=color;
  const point=f=>[len*f,-88*(1-f)*f+droop*f*f];
  g.beginPath();for(let i=1;i<=32;i++){
   const f=i/34,[x,y]=point(f),leaf=(5+33*Math.sin(Math.PI*f)**.85)*(1-.40*f);
   for(const sign of [-1,1]){
    const tx=x+leaf*(.38+.31*f),ty=y+sign*leaf*.83+leaf*.27,base=.46+.70*Math.sin(Math.PI*f);
    g.moveTo(x-base,y);g.quadraticCurveTo(x+leaf*.12, y+sign*leaf*.40,tx,ty);
    g.quadraticCurveTo(x+leaf*.34,y+sign*leaf*.18,x+base,y+.6);g.closePath();
   }
  }g.fill();
  g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(len*.50,-44,len,droop);g.strokeStyle=color;g.lineWidth=1.05;g.lineCap='round';g.stroke();g.restore();
 }
 miamiPalmCache.set(key,a);return a;
}
export function miamiBarkGlints(tip,accent){const v=clamp(accent||0);return Array.from({length:12},(_,i)=>{const f=(i+1)/13,span=8.6-5.4*f;return {x:tip*f*f-span*.56,y:-205*f+1,length:span*.64,alpha:.22*v*(.45+.55*f)};});}
export function miamiPalmMotion(t,variant,accent){const v=clamp(accent||0);return {tip:9+Math.sin(t*.54+variant*.9)*(2.2+1.5*v),angle:(.022+.010*v)*Math.sin(t*.69+variant),stretch:1+.011*v*Math.sin(t*.69+variant-.5)};}
function miamiPalm(c,x,y,k,lean,t,color,variant,accent=0){
 const motion=miamiPalmMotion(t,variant,accent),tip=motion.tip;
 c.save();c.translate(x,y);c.rotate(lean);c.scale(k,k);
 c.beginPath();c.moveTo(-8.5,0);c.bezierCurveTo(-5,-70,3,-142,tip-3,-205);c.lineTo(tip+3,-205);c.bezierCurveTo(10,-142,9,-75,8.5,0);c.closePath();c.fillStyle=color;c.fill();
 c.save();c.beginPath();c.moveTo(-8.5,0);c.bezierCurveTo(-5,-70,3,-142,tip-3,-205);c.lineTo(tip+3,-205);c.bezierCurveTo(10,-142,9,-75,8.5,0);c.closePath();c.clip();
 for(let j=1;j<13;j++){const f=j/13,yy=-205*f,xx=tip*f*f,span=8.6-5.4*f;line(c,[[xx-span,yy+2],[xx,yy-1],[xx+span,yy+1]],'#562c6650',1.1);} for(const p of miamiBarkGlints(tip,accent)){if(p.alpha<=0)continue;c.globalAlpha=p.alpha;line(c,[[p.x,p.y],[p.x+p.length,p.y-1]],'#ffc0d3',.85);}
 c.restore();const v=clamp(accent||0);if(v>0){c.save();c.globalAlpha=.26*v;c.beginPath();c.moveTo(-8,0);c.bezierCurveTo(-5,-70,3,-142,tip-3,-205);c.strokeStyle='#ffb6c5';c.lineWidth=1.05;c.stroke();c.restore();}c.translate(tip,-205);c.rotate(motion.angle);c.scale(1,motion.stretch);c.drawImage(miamiPalmCrown(c,color,variant),-320/1.65,-250/1.65,640/1.65,640/1.65);miamiPalmFrondInk(c,variant,t,v);if(v>0){c.save();c.globalAlpha=.16*v;glow(c,0,0,26,'#ffc9d4');c.restore();}c.restore();
}
// Four independently placed silhouettes frame the neon lettering.
export function miamiPalmLayout(w,h){
 const u=Math.min(w,h),wide=w/h>=1.4,hy=miamiLayout(w,h).hy;
 return [
  {x:w*(wide?.225:.105),y:hy-u*.013,k:u*(wide?.00232:.00195),lean:-.065,variant:9,color:'#8d4b8cba'},
  {x:w*(wide?.776:.875),y:hy-u*.012,k:u*(wide?.00302:.0021),lean:.105,variant:10,color:'#8b4a8cc7'},
  {x:w*(wide?.009:-.045),y:h*1.025,k:u*(wide?.00502:.00315),lean:.155,variant:7,color:'#71347da8'},
  {x:w*(wide?.938:1.045),y:h*1.025,k:u*(wide?.00516:.00312),lean:.105,variant:8,color:'#783d85b8'}
 ];
}
export function miamiWaterLight(v){const a=clamp(v||0);return a*(1+.30*(1-a));}
const miamiWaterPlan=Array.from({length:110},(_,j)=>({j,f:(j+.5)/110,seed:rnd(j+709),offset:rnd(j*13+12),tone:j%3===0?'255,211,191':j%3===1?'244,159,213':'155,216,240'}));
function miamiWater(c,w,h,hy,t,s,bars){
 const d=h-hy,u=Math.min(w,h);
 rect(c,0,hy,w,d,grad(c,0,hy,0,h,[[0,'#9f6b98'],[.18,'#c69aa7'],[.55,'#a87997'],[1,'#775574']]));
 c.save();c.beginPath();c.rect(0,hy,w,d);c.clip();
 // Horizontal reflected light from the real spectrum, spreading into water.
 for(let j=0;j<bars.length;j+=8){
  let b=bars[j];for(let i=j+1;i<Math.min(j+8,bars.length);i++)if(bars[i].v>b.v)b=bars[i];if(b.v<.008)continue;const depth=d*(.23+.55*b.v);
  c.save();c.translate(b.x,hy+d*.21);c.scale(1,.29);c.globalAlpha=.19*miamiWaterLight(b.v);
  glow(c,0,0,Math.max(u*.018,depth*1.6),b.f<.5?'#ff83ccbb':'#81e8ffbb');c.restore();
 }
 for(const p of miamiWaterPlan){
  const {j,f,seed,tone}=p,y=hy+d*f*f,x=((p.offset*w+t*(.7+5*f))%(w*1.2))-w*.1;
  const span=w*(.018+.14*f)*(.35+.65*seed),v=bars[Math.min(191,Math.floor(clamp(x/w)*192))].v;
  const alpha=(.05+.12*seed)*(.8+.2*f)+.17*miamiWaterLight(v)*(1-f);
  const g=grad(c,x,y,x+span,y,[[0,'transparent'],[.45,'rgba('+tone+','+alpha+')'],[1,'transparent']]);
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+span*.5,y+Math.sin(t*1.9+j)*d*.012*f,x+span,y);c.strokeStyle=g;c.lineWidth=Math.max(.55,u*.002*(.35+f));c.lineCap='round';c.stroke();
 }
 c.restore();
}
export function miamiNeonTip(v,height,u){return Math.min(height,u*.003*clamp(v||0));}
export function miamiReflectionStrands(bars,w,h,hy,t){const out=[],d=h-hy;for(let i=0;i<bars.length;i+=4){let b=bars[i];for(let j=i+1;j<Math.min(i+4,bars.length);j++)if(bars[j].v>b.v)b=bars[j];if(b.v<.008)continue;for(let j=0;j<3;j++){const z=(j+1)/4,dx=Math.sin(t*1.5+i*.23+j*.71)*w*.004*z;out.push({x:b.x+dx,y:hy+d*z*.82,length:w*(.004+.009*z)*b.v,alpha:.27*b.v*(1-z),warm:b.f<.5});}}return out;}
export function miamiWaterCore(p,depth){return {x:p.x,y:Math.min(depth,p.y+.8),length:p.length*.46,alpha:p.alpha*.68};}
export function miamiBarWaterMirror(bars,w,h,hy,t){const out=[],depth=h-hy;for(let i=0;i<bars.length;i++){const b=bars[i];if(b.v<.012)continue;const reach=Math.min(depth*.83,(b.base-b.y)*.49);if(reach<=0)continue;for(let j=0;j<4;j++){const z=(j+.5)/4,shift=Math.min(w*.0038,b.width*1.5)*z*Math.sin(t*1.4+i*.19+j*.87);out.push({x:b.x+b.width*.5+shift,y:hy+reach*z,width:b.width*(1+z*.7),height:reach*.18,alpha:.22*b.v*(1-z),warm:b.f<.5,phaseIndex:i*4+j});}}return out;}
function miamiBarMirrorInk(c,bars,w,h,hy,t){c.save();c.beginPath();c.rect(0,hy,w,h-hy);c.clip();c.globalCompositeOperation='screen';const p=miamiMirrorWavePlan(bars,w,h,hy,t);for(const warm of [true,false])for(let bin=0;bin<3;bin++){let n=0,sum=0;c.beginPath();for(const q of p){if(q.warm!==warm||Math.min(2,Math.floor(q.alpha/.22*3))!==bin)continue;c.moveTo(q.x-q.width/2,q.y);c.lineTo(q.x+q.width/2,q.y);c.lineTo(q.x+q.width*q.taper/2+q.shear,q.y+q.height);c.lineTo(q.x-q.width*q.taper/2+q.shear,q.y+q.height);c.closePath();n++;sum+=q.alpha;}if(n){c.globalAlpha=sum/n;c.fillStyle=warm?'#f7a1c9':'#9deaff';c.fill();}}c.strokeStyle='#e1f4ff';c.lineWidth=Math.max(.35,Math.min(w,h)*.0007);const crests=p.map(q=>miamiReflectionCrest(q,t));for(let bin=0;bin<3;bin++){let n=0,sum=0;c.beginPath();for(const z of crests){if(Math.min(2,Math.floor(z.alpha/.15*3))!==bin||z.alpha<=0)continue;c.moveTo(z.x-z.span,z.y);c.lineTo(z.x+z.span,z.y);n++;sum+=z.alpha;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
function miamiReflectedSpectrum(c,w,h,hy,t,bars){c.save();c.beginPath();c.rect(0,hy,w,h-hy);c.clip();c.globalCompositeOperation='screen';const strands=miamiReflectionStrands(bars,w,h,hy,t);for(const p of strands){c.globalAlpha=p.alpha;line(c,[[p.x-p.length,p.y],[p.x+p.length,p.y]],p.warm?'#ffb9dc':'#b0eaff',Math.max(.5,Math.min(w,h)*.0016));}for(const p of strands){const q=miamiWaterCore(p,h);c.globalAlpha=q.alpha;line(c,[[q.x-q.length,q.y],[q.x+q.length,q.y]],'#fff3ef',Math.max(.45,Math.min(w,h)*.0009));}c.restore();}
export function miamiLocalPeaks(bars,u){return bars.flatMap((b,i)=>{const v=clamp(b.v||0),h=b.base-b.y;if(v<=.015||h<=0||v<(bars[i-1]?.v||0)||v<=(bars[i+1]?.v||0))return [];return [{x:b.x+b.width/2,y:b.y,r:Math.min(u*.004,Math.max(.45,b.width*.80)),alpha:.30*v}];});}
function miamiBaseAndPeakInk(c,bars,u){c.save();c.fillStyle='#fff2e9';const a=miamiBarBaseInk(bars,u);for(let bin=0;bin<4;bin++){let n=0,sum=0;c.beginPath();for(const q of a){if(Math.min(3,Math.floor(q.alpha/.42*4))!==bin)continue;c.rect(q.x,q.y,q.width,q.height);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}for(const p of miamiLocalPeaks(bars,u)){c.globalAlpha=p.alpha;circle(c,p.x,p.y,p.r,'#fff9ec');}c.restore();}
export function miamiBarBaseInk(bars,u){return bars.filter(b=>b.v>=.006).map(b=>({x:b.x,y:b.base-Math.min(b.base-b.y,u*.004),width:b.width,height:Math.min(b.base-b.y,u*.004),alpha:.42*clamp(b.v)}));}
function miamiSpectrum(c,w,h,s,bars){
 const {hy}=miamiLayout(w,h),u=Math.min(w,h);
 c.save();c.globalCompositeOperation='screen';
 const tint=grad(c,0,0,w,0,[[0,'#ff93df'],[.44,'#ffb4e9'],[.53,'#b8b6ff'],[.69,'#81eaff'],[1,'#a0f2ff']]);
 c.fillStyle=tint;c.shadowColor='#ffd3f8';c.shadowBlur=u*.015;
 c.beginPath();for(const b of bars){if(b.v<.006)continue;c.rect(b.x,b.y,b.width,b.base-b.y);}c.fill();
 c.shadowBlur=0;c.fillStyle='#f4f7ff';c.globalAlpha=.80;
 c.beginPath();for(const b of bars){if(b.v<.006)continue;c.rect(b.x+b.width*.16,b.y,b.width*.68,b.base-b.y);}c.fill();
 miamiCoreInk(c,bars,u);c.globalAlpha=.88;c.fillStyle='#fff9ed';c.beginPath();for(const b of bars){if(b.v<.006)continue;const tip=miamiNeonTip(b.v,b.base-b.y,u);if(tip>0)c.rect(b.x,b.y,b.width,tip);}c.fill();
 miamiBaseAndPeakInk(c,bars,u);
 c.globalAlpha=1;c.shadowColor='#ffbdf2';c.shadowBlur=u*.012;line(c,[[0,hy],[w,hy]],'#ffbed7',Math.max(1,u*.004));
 c.shadowBlur=0;line(c,[[0,hy],[w,hy]],'#fff3dc',Math.max(.7,u*.0019));c.restore();
}
function miamiNeonText(c,text,box,pink,customFont=null){
 const font=customFont||'"Bad Script", "Segoe Script", "Segoe UI", Arial, sans-serif',style={font,weight:'400'},u=box.size;
 const glow=pink?'#ff45b0':'#46dcef',mid=pink?'#ff9ad9':'#95f5ff',core=pink?'#fff3fb':'#eaffff';
 // Reuse the exact text layout for all layers; leave margin for the halo.
 sceneCaption(c,text,box,[{...style,color:mid,glow,blur:u*.22,alpha:.75},{...style,color:mid,glow,blur:u*.095},{...style,color:core,glow:mid,blur:u*.028},{...style,color:core}]);
}
let miamiPlanCache=null;
export function miamiBuildingPlan(w,h){if(miamiPlanCache?.w===w&&miamiPlanCache?.h===h)return miamiPlanCache.layers;const u=Math.min(w,h),{hy}=miamiLayout(w,h),layers=[];
 for(let depth=0;depth<3;depth++){const n=[19,25,18][depth],ground=hy-(2-depth)*u*.009,layer=[];for(let i=0;i<n;i++){const bw=w/n*1.03,x=i*w/n+(depth-1)*w/n*.27,bh=u*(.05+rnd(i+depth*77)*(.13+depth*.035)+(depth>0&&i%6===4?.105:0)+(depth===1&&i%9===5?.105:0)),y=ground-bh,windows=[];
 if(depth>0){const nx=Math.max(2,Math.floor(bw/(u*.016))),ny=Math.max(2,Math.floor(bh/(u*.019)));for(let a=0;a<nx;a++)for(let b=0;b<ny;b++)if(rnd(i*97+a*13+b)>.22)windows.push({x:x+bw*(.08+.84*a/nx),y:y+bh*(.10+.85*b/ny),w:bw*.50/nx,h:bh*.45/ny,lit:rnd(a*17+b+i)>.72});}
 layer.push({i,bw,x,bh,y,windows});}layers.push(layer);}miamiPlanCache={w,h,layers};return layers;}
export const miamiShoreReedPlan=Object.freeze(Array.from({length:270},(_,i)=>Object.freeze({x:i+.5,height:.006+.023*rnd(i+318),lean:rnd(i)-.5})));
export function miamiRoofLight(v){return .40*clamp(v||0);}
export function miamiPaneLight(p,w,h,s){const i=Math.min(63,Math.max(0,Math.floor(clamp((p.x+p.w*.5)/w)*63))),v=clamp(Number(s.bands?.[i])||0),f=clamp(p.y/h);return {index:i,alpha:.34*Math.sqrt(v)*(.72+.28*f)};}
export function miamiPaneGlass(p,q,t){const f=.5+.5*Math.sin(t*.72+q.index*.39+p.y*.021);return {x:p.x+p.w*.12,y:p.y+p.h*.12,w:p.w*(.22+.24*f),h:p.h*.76,alpha:q.alpha*(.36+.20*f)};}
export function miamiBuildingReflections(buildings,w,h,hy,s,t){const out=[],depth=h-hy;for(const layer of buildings.slice(1))for(const b of layer){const x=b.x+b.bw*.5,band=Math.min(63,Math.max(0,Math.floor(clamp(x/w)*63))),v=clamp(Number(s.bands?.[band])||0),reach=Math.min(depth*.78,b.bh*.32);if(!v||reach<=0||x<0||x>w)continue;for(let i=0;i<5;i++){const f=(i+.5)/5,span=b.bw*(.22+.43*f),shift=Math.sin(t*1.2+i*.91+b.i)*b.bw*.25*f;out.push({x:x+shift,y:hy+reach*f,span,alpha:.29*v*(1-f),band});}}return out;}
export function miamiWindowWaterPlan(buildings,w,h,hy,s,t){const d=h-hy,out=[];for(const layer of buildings.slice(1))for(const b of layer){const panes=b.windows.filter(p=>p.lit);if(!panes.length)continue;const stride=Math.max(1,Math.ceil(panes.length/4));for(let i=0;i<panes.length;i+=stride){const p=panes[i],v=miamiPaneLight(p,w,h,s).alpha;if(v<=0)continue;const z=clamp((hy-p.y)/Math.max(1,b.bh)),y=hy+Math.min(d*.72,b.bh*.27)*z,x=p.x+p.w*.5+Math.sin(t*1.3+i*.71+b.i)*b.bw*.16*z;out.push({x,y,span:p.w*(.7+z*.65),alpha:v*.55*(1-.6*z)});}}return out;}
function miamiWindowWaterInk(c,buildings,w,h,hy,s,t){const p=miamiWindowWaterPlan(buildings,w,h,hy,s,t);c.save();c.beginPath();c.rect(0,hy,w,h-hy);c.clip();c.globalCompositeOperation='screen';c.strokeStyle='#ffe4b6';c.lineWidth=Math.max(.55,Math.min(w,h)*.0012);for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const q of p){if(Math.min(2,Math.floor(q.alpha/.187*3))!==bin)continue;c.moveTo(q.x-q.span,q.y);c.lineTo(q.x+q.span,q.y);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
function miamiBuildingReflectionInk(c,buildings,w,h,hy,s,t){c.save();c.beginPath();c.rect(0,hy,w,h-hy);c.clip();c.globalCompositeOperation='screen';c.strokeStyle='#ffd6b7';c.lineWidth=Math.max(.6,Math.min(w,h)*.0017);for(let bin=0;bin<3;bin++){let n=0,sum=0;c.beginPath();for(const p of miamiBuildingReflections(buildings,w,h,hy,s,t)){if(Math.min(2,Math.floor(p.alpha/.29*3))!==bin)continue;c.moveTo(p.x-p.span,p.y);c.lineTo(p.x+p.span,p.y);n++;sum+=p.alpha;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
const miamiSkylineCache=new Map();
export function miamiSkylineBuffer(w,h){const {hy}=miamiLayout(w,h),scale=Math.min(1,1600/Math.max(w,h));return {width:Math.max(1,Math.ceil(w*scale)),height:Math.max(1,Math.ceil((hy+2)*scale)),logicalHeight:hy+2};}
function miamiStaticSkyline(c,w,h,buildings){const key=w+':'+h;if(miamiSkylineCache.has(key))return miamiSkylineCache.get(key);const u=Math.min(w,h),b=miamiSkylineBuffer(w,h),layers=[];for(let depth=0;depth<3;depth++){const a=stageCanvas(c,b.width,b.height),g=a.getContext('2d');g.scale(b.width/w,b.height/b.logicalHeight);for(const {i,bw,x,bh,y,windows:panes} of buildings[depth]){const colors=[['#dca3a4','#eab5ad'],['#f1c1af','#c28da3'],['#f5c4b2','#bd8da0']][depth];rect(g,x,y,bw,bh,grad(g,x,y,x+bw,y,[[0,colors[0]],[.72,colors[0]],[1,colors[1]]]));rect(g,x+bw*.07,y-2,bw*.87,Math.max(.9,u*.004),'#ffe5cf90');if(depth>0&&i%3===1){rect(g,x+bw*.12,y-u*.021,bw*.71,u*.021,'#d59fa6');rect(g,x+bw*.08,y-u*.024,bw*.79,u*.004,'#ffdbc6b0');}if(depth>0){for(const p of panes)rect(g,p.x,p.y,p.w,p.h,p.lit?'rgba(255,242,205,.55)':'#9e6e8b9e');if(i%3===0){g.save();g.shadowColor='#ffbae8';g.shadowBlur=u*.009;line(g,[[x,y+bh*.46],[x+bw,y+bh*.46]],'#ffe4e2cc',Math.max(.7,u*.0017));g.restore();}}}layers.push(a);}const result={layers,logicalHeight:b.logicalHeight};miamiSkylineCache.set(key,result);while(miamiSkylineCache.size>3)miamiSkylineCache.delete(miamiSkylineCache.keys().next().value);return result;}
function miamiSkylineInk(c,w,h,s,t,buildings,windows){const u=Math.min(w,h),cache=miamiStaticSkyline(c,w,h,buildings);for(let depth=0;depth<3;depth++){c.drawImage(cache.layers[depth],0,0,w,cache.logicalHeight);if(!depth)continue;for(const {i,bw,x,y,windows:panes} of buildings[depth]){const v=windows[(depth===1?0:25)+i];if(v>0){c.save();c.globalAlpha=miamiRoofLight(v);rect(c,x+bw*.07,y-2,bw*.87,Math.max(.9,u*.004),'#fff4dc');for(const q of miamiRoofSegments(bw,v,t,i)){c.globalAlpha=q.alpha;rect(c,x+q.x,y-2,q.width,Math.max(.65,u*.002),'#ffffff');}c.restore();}for(const p of panes){const q=miamiPaneLight(p,w,h,s);if(q.alpha<=0&&(!p.lit||v<=0))continue;c.save();if(p.lit&&v>0){c.globalAlpha=.42*v;rect(c,p.x,p.y,p.w,p.h,'#fff2cd');}if(q.alpha>0){c.globalAlpha=q.alpha;rect(c,p.x,p.y,p.w,p.h,'#fff1cf');const a=miamiPaneGlass(p,q,t);c.globalAlpha=a.alpha;rect(c,a.x,a.y,a.w,a.h,'#fff8e8');}c.restore();}}}}
function miami(c,w,h,s,t,m,img){
 const u=Math.min(w,h),{hy}=miamiLayout(w,h),cx=w/2;
 rect(c,0,0,w,h,grad(c,0,0,0,h,[[0,'#554ca7'],[.26,'#a765b1'],[.49,'#f69eb5'],[.73,'#ffcca1'],[.875,'#e6a18f'],[1,'#97768e']]));
 glow(c,cx,hy-u*.23,u*.78,'#ffd6a977');atmospheric(c,cx,hy-u*.14,u*.78,'#ffc48b66',.60,.43);
 const windows=miamiWindowLevels(s);
 // Distant silhouettes first, then warm detailed building fronts.
 for(let j=0;j<7;j++)miamiPalm(c,w*(.06+j*.15),hy,u*(.00085+rnd(j+2)*.0008),(j%2?-.09:.10),t,'#b16f9470',j,windows[j]);
 const buildings=miamiBuildingPlan(w,h);
 miamiSkylineInk(c,w,h,s,t,buildings,windows);
 rect(c,0,hy-u*.043,w,u*.043,grad(c,0,hy-u*.043,0,hy,[[0,'#ad619100'],[1,'#90588d']]));
 for(const p of miamiShoreReedPlan){const x=w*p.x/270,hh=u*p.height;line(c,[[x,hy],[x+u*.006*p.lean,hy-hh]],'#8a568d91',Math.max(.5,u*.0009));}
 const bars=miamiNeonBars(w,h,s);miamiWater(c,w,h,hy,t,s,bars);miamiWaterFacetInk(c,bars,w,h,hy,t);miamiBuildingReflectionInk(c,buildings,w,h,hy,s,t);miamiWindowWaterInk(c,buildings,w,h,hy,s,t);miamiBarMirrorInk(c,bars,w,h,hy,t);miamiReflectedSpectrum(c,w,h,hy,t,bars);miamiSpectrum(c,w,h,s,bars);
 const palms=spectrumLevels(s,{},9);
 for(const p of miamiPalmLayout(w,h))miamiPalm(c,p.x,p.y,p.k,p.lean,t,p.color,p.variant,palms[p.variant%9]);
 particle(c,s,t,w,h,'#ffd9df',25);
 // Keep neon ink in front of foliage and particles in every output format.
 const captions=miamiCaptionBoxes(w,h,1+.012*clamp(s.bass||0));
 withTextField(c,m,'artist',captions.artist,font=>miamiNeonText(c,m.artist,captions.artist,true,font));
 withTextField(c,m,'track',captions.track,font=>miamiNeonText(c,m.track,captions.track,false,font));
}
// Full visible width, mirrored around the avatar; no inactive outer tails.
export function avatarSpectrumLayout(w,h,r){
 const cx=w/2;
 return [-1,1].map(side=>({side,inner:cx+side*r,outer:cx+side*cx,edge:cx+side*cx}));
}
export function interpolatedWave(s,f){
 const pos=clamp(f)*63,i=Math.floor(pos),mix=pos-i;
 const a=visualWaveSample(s,i),b=visualWaveSample(s,Math.min(63,i+1));
 return a+(b-a)*mix;
}

export function avatarWingProfile(f){
 const x=clamp(f);
 return .55+.45*Math.exp(-Math.pow((x-.48)/.29,2));
}
export function avatarSpectrumAmplitude(s,f,peak){
 const pos=clamp(f)*63,i=Math.floor(pos),mix=pos-i;
 const a=clamp(Number(s.bands[i])||0),b=clamp(Number(s.bands[Math.min(63,i+1)])||0);
 const local=a+(b-a)*mix;
 const energy=clamp(Number(s.energy)||0),bass=clamp(Number(s.bass)||0);
 return peak*avatarWingProfile(f)*(.79*Math.pow(local,.44)+.15*Math.sqrt(energy)+.06*Math.sqrt(bass));
}
const avatarBarPlans=new Map([96,144].map(n=>[n,Array.from({length:n},(_,i)=>{const f=i/(n-1),pos=clamp(f)*63,k=Math.floor(pos);return {f,k,mix:pos-k,profile:avatarWingProfile(f)};})]));
export function avatarSpectrumBars(w,h,r,s,peak){
 const count=w<h?96:144,plan=avatarBarPlans.get(count),bands=Array.from({length:64},(_,i)=>clamp(Number(s.bands[i])||0)),energy=clamp(Number(s.energy)||0),bass=clamp(Number(s.bass)||0),es=.15*Math.sqrt(energy),bs=.06*Math.sqrt(bass),amplitudes=plan.map(({k,mix,profile})=>{const a=bands[k],b=bands[Math.min(63,k+1)],local=a+(b-a)*mix;return peak*profile*(.79*Math.pow(local,.44)+es+bs);});
 return avatarSpectrumLayout(w,h,r).map(arm=>({...arm,bars:Array.from({length:count},(_,i)=>{
  const f=i/(count-1),x=arm.inner+(arm.edge-arm.inner)*f;
  return {x,f,a:amplitudes[i]};
 })}));
}
export function avatarPortraitLayout(w,h,pulse=0){
 const u=Math.min(w,h),portrait=w<h,r=u*(socialShape(w,h)?.17:portrait?.18:.147)*(1+.025*clamp(pulse));
 return {cx:w/2,cy:h*.50,u,portrait,r,peak:u*(portrait?.15:.19)};
}
export function avatarCrowdLevels(s){return spectrumLevels(s,{},8);}

export function avatarCameraEffect(s,w=1280,h=720){
 const pulse=s.avatarBassPulse,amount=clamp(Number(pulse?.amount)||0);
 if(!amount)return {scale:1,dx:0,dy:0,blur:0};
 const scale=1+.024*amount,dir=pulse.frame%2===0?1:-1,phase=clamp((Number(pulse.age)||0)/13);
 return {scale,dx:(scale-1)*w*.24*dir*(1-.6*phase),dy:-(scale-1)*h*.22*(1-.5*phase),blur:.85*amount};
}
export function avatarRimLight(s){const hit=clamp(Math.max(s.beat||0,s.rhythm||0)),high=clamp(s.high||0);return {alpha:clamp(.10+.36*hit+.16*high),blur:8+6*high,width:1.2+1.5*hit+.35*high};}
export function avatarTipLength(a,u){if(!(u>0))return 0;return u*.0025*clamp((a/u-.010)/.025);}
const avatarCrowdPlan=Array.from({length:8},(_,i)=>({i,x:rnd(i+4),scale:1+rnd(i)}));
export function avatarLocalRim(s){return [clamp(s.mid||0),clamp(s.high||0)].map(v=>.34*v);}
export function avatarPcmSamples(s,count){const plan=avatarBarPlans.get(count);if(!plan)return Array.from({length:count},(_,i)=>interpolatedWave(s,i/Math.max(1,count-1)));const wave=Array.from({length:64},(_,i)=>visualWaveSample(s,i));return plan.map(({k,mix})=>{const a=wave[k],b=wave[Math.min(63,k+1)];return a+(b-a)*mix;});}
export function avatarWingLight(s){return [clamp(s.bass||0),clamp(s.mid||0),clamp(s.high||0)].map(v=>.22*v);}
export function avatarLocalWingTips(bars,s,u){const bands=s.bands||[];return bars.map(b=>{const pos=clamp(b.f)*63,k=Math.floor(pos),f=pos-k,v=clamp((Number(bands[k])||0)*(1-f)+(Number(bands[Math.min(63,k+1)])||0)*f);return {x:b.x,a:b.a,span:Math.min(u*.004,b.a*.10)*Math.sqrt(v),alpha:.58*Math.sqrt(v)};});}
function avatarWingOptics(c,side,cy,r,u,bars,s){const colors=['#3bd8ef','#a8faff','#f2fdff'],a=avatarWingLight(s);c.save();c.globalCompositeOperation='screen';for(let group=0;group<3;group++){if(a[group]<=0)continue;c.globalAlpha=a[group];c.strokeStyle=colors[group];c.lineWidth=Math.max(.7,u*.0018);c.beginPath();for(let i=group* Math.floor(bars.length/3);i<(group===2?bars.length:(group+1)*Math.floor(bars.length/3));i++){const b=bars[i];if(b.a<=0)continue;const tip=Math.min(u*.006,b.a*.13);c.moveTo(b.x,cy-b.a);c.lineTo(b.x,cy-b.a-tip);c.moveTo(b.x,cy+b.a);c.lineTo(b.x,cy+b.a+tip);}c.stroke();}const tips=avatarLocalWingTips(bars,s,u);c.strokeStyle='#efffff';c.lineWidth=Math.max(.55,u*.0012);for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const p of tips){if(p.span<=0||Math.min(2,Math.floor(p.alpha/.58*3))!==bin)continue;c.moveTo(p.x,cy-p.a);c.lineTo(p.x,cy-p.a-p.span);c.moveTo(p.x,cy+p.a);c.lineTo(p.x,cy+p.a+p.span);sum+=p.alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
export function avatarRingEdgePlan(segments){const n=segments.length;if(!n)return [];return segments.flatMap((q,i)=>{if(!q.alpha)return [];const before=segments[(i+n-1)%n],after=segments[(i+1)%n],half=TAU/320;return [{a:q.a-half,b:q.a+half,r:q.inner+(q.outer-q.inner)*.76,alpha:q.alpha*.65,inner:q.inner,edgeLeft:!before.alpha,edgeRight:!after.alpha}];});}
function avatarRingEdgeInk(c,cx,cy,segments,u){c.save();c.strokeStyle='#edffff';c.lineWidth=Math.max(.35,u*.00085);const p=avatarRingEdgePlan(segments);for(let bin=0;bin<4;bin++){let n=0,sum=0;c.beginPath();for(const q of p){if(Math.min(3,Math.floor(q.alpha/.208*4))!==bin)continue;c.moveTo(cx+q.r*Math.cos(q.a),cy+q.r*Math.sin(q.a));c.arc(cx,cy,q.r,q.a,q.b);for(const a of [q.edgeLeft?q.a:null,q.edgeRight?q.b:null])if(a!==null){c.moveTo(cx+q.inner*Math.cos(a),cy+q.inner*Math.sin(a));c.lineTo(cx+q.r*Math.cos(a),cy+q.r*Math.sin(a));}n++;sum+=q.alpha;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
export function avatarRingSegments(s,r){return Array.from(spectrumLevels(s,{curve:'soft'},64),(v,i)=>({a:i*TAU/64,inner:r*1.047,outer:r*(1.047+.055*v),alpha:.32*v}));}
export function avatarRingCap(q){const half=.018+.016*clamp(q.alpha/.32);return {start:q.a-half,end:q.a+half,r:q.outer,alpha:q.alpha*.82};}
export function avatarPcmLocalInk(bars,pcm,u){return bars.slice(0,-1).map((b,i)=>{const q=bars[i+1],a=Math.min(1,Math.max(Math.abs(pcm[i]||0),Math.abs(pcm[i+1]||0)));return {x:b.x,y:(pcm[i]||0)*b.a*.52,ex:q.x,ey:(pcm[i+1]||0)*q.a*.52,alpha:.46*a,width:Math.max(.5,u*.0015)};});}
export function avatarPcmNodes(bars,pcm,u){return bars.flatMap((b,i)=>{const v=clamp(Math.abs(pcm[i]||0));if(v<.45||b.a<=0)return [];return [{x:b.x,y:pcm[i]*b.a*.52,r:Math.max(.45,u*.0013*v),alpha:.55*v}];});}
export function avatarMeasuredPcmEdges(bars,pcm,u){return avatarPcmLocalInk(bars,pcm,u).filter((q,i)=>bars[i].a>1e-7&&bars[i+1].a>1e-7);}
function avatarPcmCore(c,bars,pcm,cy,u){const p=avatarMeasuredPcmEdges(bars,pcm,u);c.save();c.strokeStyle='#f5ffff';c.lineWidth=Math.max(.5,u*.0015);for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const q of p){if(q.alpha<=0||Math.min(2,Math.floor(q.alpha/.46*3))!==bin)continue;c.moveTo(q.x,cy+q.y);c.lineTo(q.ex,cy+q.ey);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}const nodes=avatarPcmNodes(bars,pcm,u);c.fillStyle='#ffffff';for(let bin=0;bin<3;bin++){let n=0,sum=0;c.beginPath();for(const q of nodes){if(Math.min(2,Math.floor(q.alpha/.55*3))!==bin)continue;c.moveTo(q.x+q.r,cy+q.y);c.arc(q.x,cy+q.y,q.r,0,TAU);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}c.restore();}
function avatarRingInk(c,cx,cy,r,s,u,p=avatarRingSegments(s,r)){c.save();c.globalCompositeOperation='screen';c.strokeStyle='#bcf7ff';c.lineWidth=Math.max(.55,u*.0011);for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const q of p){if(q.alpha<=0||Math.min(2,Math.floor(q.alpha/.32*3))!==bin)continue;const x=Math.cos(q.a),y=Math.sin(q.a);c.moveTo(cx+x*q.inner,cy+y*q.inner);c.lineTo(cx+x*q.outer,cy+y*q.outer);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const q of p){if(q.alpha<=0||Math.min(2,Math.floor(q.alpha/.32*3))!==bin)continue;const a=avatarRingCap(q);c.moveTo(cx+Math.cos(a.start)*a.r,cy+Math.sin(a.start)*a.r);c.arc(cx,cy,a.r,a.start,a.end);sum+=a.alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
export function avatarActiveRuns(bars){const runs=[];let start=-1;for(let i=0;i<=bars.length;i++){const active=i<bars.length&&bars[i].a>1e-7;if(active&&start<0)start=i;if(!active&&start>=0){runs.push([Math.max(0,start-1),Math.min(bars.length-1,i)]);start=-1;}}return runs;}
export function avatarWingInnerRuns(bars,s){const tips=avatarLocalWingTips(bars,s,1);return avatarActiveRuns(bars).flatMap(([lo,hi])=>{const out=[];for(let i=lo;i<hi;i++){const p=bars[i],q=bars[i+1],v=Math.min(tips[i].alpha,tips[i+1].alpha);if(p.a>0&&q.a>0&&v>0)out.push({x:p.x,ex:q.x,a:p.a*.48,b:q.a*.48,alpha:.39*v});}return out;});}
function avatarWingInnerInk(c,bars,s,cy){const runs=avatarWingInnerRuns(bars,s);c.save();c.globalCompositeOperation='screen';c.fillStyle='#59edff';for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const q of runs){if(Math.min(2,Math.floor(q.alpha/.2262*3))!==bin)continue;c.moveTo(q.x,cy-q.a);c.lineTo(q.ex,cy-q.b);c.lineTo(q.ex,cy+q.b);c.lineTo(q.x,cy+q.a);c.closePath();sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}c.restore();}
export function avatarMeasuredWings(w,h,r,s,peak){const spectrum=avatarSpectrumBars(w,h,r,s,peak),bands=s.bands||[];return spectrum.map(arm=>({...arm,bars:arm.bars.map(b=>{const pos=clamp(b.f)*63,i=Math.floor(pos),mix=pos-i,v=clamp((Number(bands[i])||0)*(1-mix)+(Number(bands[Math.min(63,i+1)])||0)*mix),a=clamp(v/.035),gate=a*a*(3-2*a);return {...b,a:b.a*gate};})}));}
export function avatarWingSurface(bars,pcm){return bars.flatMap((b,i)=>{if(b.a<=1e-7)return [];const v=clamp(Number(pcm[i])||0,-1,1),a=b.a;return [{x:b.x,top:-a,bottom:a,core:v*a*.52,alpha:.33*Math.abs(v)}];});}
export function avatarWingCenterSegments(bars,pcm){const out=[];for(let i=0;i<bars.length-1;i++){const p=bars[i],q=bars[i+1];if(p.a<=1e-7||q.a<=1e-7)continue;const v=clamp(Number(pcm[i])||0,-1,1),z=clamp(Number(pcm[i+1])||0,-1,1),alpha=.22*Math.max(Math.abs(v),Math.abs(z));if(alpha>0)out.push({a:[p.x,p.a*.52*v],b:[q.x,q.a*.52*z],alpha});}return out;}
export function avatarWingCenterFromSurface(bars,surface){const byX=new Map(surface.map(p=>[p.x,p])),out=[];for(let i=0;i<bars.length-1;i++){const a=byX.get(bars[i].x),b=byX.get(bars[i+1].x);if(!a||!b)continue;const alpha=.22/.33*Math.max(a.alpha,b.alpha);if(alpha>0)out.push({a:[a.x,a.core],b:[b.x,b.core],alpha});}return out;}
function avatarWingSurfaceInk(c,bars,pcm,cy,u){const p=avatarWingSurface(bars,pcm);c.save();c.strokeStyle='#c7fbff';c.lineWidth=Math.max(.55,u*.0012);for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const q of p){if(q.alpha<=0||Math.min(2,Math.floor(q.alpha/.33*3))!==bin)continue;const span=(q.bottom-q.top)*.15;c.moveTo(q.x,cy+q.core-span);c.lineTo(q.x,cy+q.core+span);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}const seg=avatarWingCenterFromSurface(bars,p);for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const q of seg){if(Math.min(2,Math.floor(q.alpha/.22*3))!==bin)continue;c.moveTo(q.a[0],cy+q.a[1]);c.lineTo(q.b[0],cy+q.b[1]);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
export function avatarWingPeaks(bars,s,u){return bars.flatMap((b,i)=>{const v=clamp(Number(s.bands?.[Math.round(clamp(b.f)*63)])||0);if(b.a<=0||v<=.015||b.a<(bars[i-1]?.a||0)||b.a<(bars[i+1]?.a||0))return [];return [{x:b.x,y:b.a,r:Math.max(.55,u*.0022*Math.sqrt(v)),alpha:.62*v}];});}
function avatarWingPeakInk(c,bars,s,cy,u){const p=avatarWingPeaks(bars,s,u);c.save();c.globalCompositeOperation='screen';c.fillStyle='#f4ffff';for(let bin=0;bin<3;bin++){let n=0,sum=0;c.beginPath();for(const q of p){if(Math.min(2,Math.floor(q.alpha/.62*3))!==bin)continue;for(const sign of [-1,1]){c.moveTo(q.x+q.r,cy+sign*q.y);c.arc(q.x,cy+sign*q.y,q.r,0,TAU);}n++;sum+=q.alpha;}if(n){c.globalAlpha=sum/n;c.fill();}}c.restore();}
export function avatarRenderWings(w,h,r,s,peak){const count=w<h?96:144,plan=avatarBarPlans.get(count),a=avatarSharedAmplitudes(s,plan,peak);return avatarSpectrumLayout(w,h,r).map(arm=>({...arm,bars:plan.map(({f},i)=>({x:arm.inner+(arm.edge-arm.inner)*f,f,a:a[i]}))}));}
function avatar(c,w,h,s,t,m,img){
 const {cx,cy,u,portrait,r,peak}=avatarPortraitLayout(w,h,fx(s,'avatar',s.bass)),pulse=clamp(Math.max(s.beat,s.rhythm||0));
 const camera=avatarCameraEffect(s,w,h);
 c.save();try{
 // Move the complete composition together. Overscan is larger than the
 // displacement, so the original canvas is covered throughout the impulse.
 c.translate(cx+camera.dx,cy+camera.dy);c.scale(camera.scale,camera.scale);c.translate(-cx,-cy);
 rect(c,0,0,w,h,grad(c,0,0,w,h,[[0,'#1b1d20'],[.55,'#42464a'],[1,'#111316']]));
 if(img.background){c.save();
 c.filter='grayscale(1)'+(camera.blur>.02?' blur('+camera.blur.toFixed(2)+'px)':'');
 c.globalAlpha=.74;picture(c,img.background,0,0,w,h,'rect',1.015);c.restore();}
 else{const crowd=avatarCrowdLevels(s);for(const p of avatarCrowdPlan){c.save();c.globalAlpha=.24+.10*crowd[p.i];person(c,w*p.x,h*.78,u/720*p.scale,t+p.i,'#15191c',false,crowd[p.i]);c.restore();}}
 rect(c,0,0,w,h,'#080b1038');
 const spectrum=avatarRenderWings(w,h,r,s,peak),pcm=avatarPcmSamples(s,spectrum[0].bars.length);
 // Thin white core remains across the screen; all active bands rise above
 // and below it, including the outermost frequencies.
 c.save();c.shadowColor='#46e5ff';c.shadowBlur=12;line(c,[[0,cy],[w,cy]],'#63dfff',2.2);c.restore();
 for(const {bars,side} of spectrum){
  if(!bars.some(b=>b.a>0))continue;
  const pts=[],top=[],bottom=[];
  c.save();
  c.beginPath();
  for(const {x,a} of bars){if(a<=0)continue;c.moveTo(x,cy-a);c.lineTo(x,cy+a);}
  c.strokeStyle='#28d5f4b0';c.lineWidth=1.2;c.lineCap='round';c.stroke();
  c.beginPath();
  for(const {x,a} of bars){if(a<=0)continue;c.moveTo(x,cy-a*.64);c.lineTo(x,cy+a*.64);}
  c.strokeStyle='#9cf6ffd0';c.lineWidth=.8;c.stroke();
  for(let i=0;i<bars.length;i++){const {x,a}=bars[i];
   top.push([x,cy-a*.32]);bottom.push([x,cy+a*.32]);
   pts.push([x,cy+pcm[i]*a*.52]);
  }
  // A fine peak trace follows the individual bars without filling the quiet gaps.
  c.beginPath();for(const {x,a} of bars){const tip=avatarTipLength(a,u);if(tip<=0)continue;c.moveTo(x,cy-a);c.lineTo(x,cy-a-tip);c.moveTo(x,cy+a);c.lineTo(x,cy+a+tip);}c.strokeStyle='#bcefff9c';c.lineWidth=.65;c.stroke();
  c.globalCompositeOperation='screen';
  c.shadowColor='#18c9ff';c.shadowBlur=14;
  for(const [lo,hi] of avatarActiveRuns(bars)){const a=top.slice(lo,hi+1),b=bottom.slice(lo,hi+1);poly(c,[...a,...b.slice().reverse()],'#1bd7ff35');line(c,a,'#6cecffaa',1.15);line(c,b,'#6cecffaa',1.15);line(c,pts.slice(lo,hi+1),'#a8faff',2.1);}
  c.restore();avatarWingFacetInk(c,bars,pcm,cy);avatarWingInnerInk(c,bars,s,cy);avatarWingSurfaceInk(c,bars,pcm,cy,u);avatarWingPeakInk(c,bars,s,cy,u);avatarWingSheenInk(c,bars,t,cy,u);avatarWingOptics(c,side,cy,r,u,bars,s);avatarPcmCore(c,bars,pcm,cy,u);
 }
 c.save();c.shadowColor='#91eaff';c.shadowBlur=6;line(c,[[0,cy],[w,cy]],'#e8fbff',1.15);c.restore();
 glow(c,cx,cy,r*1.65,'#35cfe922');
 picture(c,img.cover,cx-r,cy-r,r*2,r*2,'circle',1+.025*fx(s,'avatar',s.bass));circle(c,cx,cy,r,null,'#effaff',2.2);
 const rim=avatarRimLight(s);c.save();c.globalAlpha=rim.alpha;c.shadowColor='#61e6ff';c.shadowBlur=rim.blur;circle(c,cx,cy,r*1.035,null,'#7beeff',rim.width);c.restore();const localRim=avatarLocalRim(s);for(let i=0;i<2;i++){if(localRim[i]<=0)continue;c.save();c.globalAlpha=localRim[i];c.beginPath();c.arc(cx,cy,r*1.035,i*Math.PI+.18,(i+1)*Math.PI-.18);c.strokeStyle='#ddfaff';c.lineWidth=Math.max(.6,u*.0016);c.stroke();c.restore();}
 const ringSegments=avatarRingSegments(s,r);avatarRingSurfaceInk(c,cx,cy,r,s,ringSegments);avatarRingInk(c,cx,cy,r,s,u,ringSegments);avatarRingEdgeInk(c,cx,cy,ringSegments,u);
 combinedCaption(c,m,['artist','track'],'  —  ',avatarCaptionBox(w,h),[{weight:'900',glow:'#000000',blur:4}]);
 const ww=w*(socialShape(w,h)?.61:portrait?.72:.30),wy=h*.855,wh=u*.045;wave(c,s,cx-ww/2,wy,ww,wh,'#edf4f5');
 label(c,fmtTime(t),cx,h*.935,u*.020,{color:'#d3d7dd',weight:'600'});shade(c,w,h);
 }finally{c.restore();}
}
function metal(c,x,y,w,h,warm=false){rounded(c,x,y,w,h,Math.min(w,h)*.025,grad(c,x,y,x,y+h,[[0,warm?'#e2ccb0':'#a6a5af'],[.12,warm?'#a38b70':'#535663'],[.48,warm?'#c3aa8e':'#777780'],[.88,warm?'#7f6958':'#35353e'],[1,'#24232c']]),'#22232a');for(let i=1;i<50;i++){let yy=y+h*i/50;line(c,[[x+w*.015,yy],[x+w*.985,yy]],i%3?'rgba(0,0,0,.07)':'rgba(255,255,255,.10)',.65)}}
function screw(c,x,y,r){circle(c,x,y,r,'#2a2b32','#a3a2a6',.6);line(c,[[x-r*.6,y+r*.3],[x+r*.6,y-r*.3]],'#8c8790',1)}
function meter(c,x,y,w,h,v){rounded(c,x,y,w,h,3,'#15131b','#84746b');rect(c,x+w*.055,y+h*.09,w*.89,h*.82,grad(c,x,y,x,y+h,[[0,'#c67643'],[.45,'#edb27c'],[1,'#a9613f']]));let cx=x+w*.5,cy=y+h*.92,r=Math.min(w*.40,h*.69);for(let i=0;i<13;i++){let a=Math.PI*(1.13+.74*i/12);line(c,[[cx+Math.cos(a)*r*.87,cy+Math.sin(a)*r*.87],[cx+Math.cos(a)*r,cy+Math.sin(a)*r]],i>9?'#a9302b':'#473124',i%3===0?1.5:.7)}let a=Math.PI*(1.13+.74*clamp(v));line(c,[[cx,cy],[cx+Math.cos(a)*r,cy+Math.sin(a)*r]],'#542e2b',1.8);circle(c,cx,cy,2,'#372521');rect(c,x+w*.08,y+h*.12,w*.84,h*.06,'rgba(255,255,255,.20)')}
function tapeRibbon(c,x1,x2,y,r,s){
 const level=clamp(s.energy),accent=clamp(s.high);
 line(c,[[x1,y-r*.28],[x1+r*.52,y],[x2-r*.52,y],[x2,y-r*.28]],'#171419',Math.max(1,r*.15));
 line(c,[[x1+r*.52,y-r*.025],[x2-r*.52,y-r*.025]],`rgba(209,156,104,${.20+.40*level})`,Math.max(.5,r*.035));
 c.save();c.globalAlpha=.15+.45*accent;line(c,[[x1+r*.7,y+r*.035],[x2-r*.7,y+r*.035]],'#e9d2b3',Math.max(.5,r*.025));c.restore();
}
const tapeGrooveRadii=[.72,.79,.86,.93];
function tapeReel(c,x,y,r,t,dir=1,s=emptySignal(),transportAngle=null){const angle=transportAngle??dir*t*1.8;circle(c,x,y,r,'#1a1b21','#a39c8d',2);circle(c,x,y,r*.66,'#53504c','#19191b',1);for(const radius of tapeGrooveRadii)circle(c,x,y,r*radius,null,'#95786245',Math.max(.5,r*.024));c.save();c.globalAlpha=.18+.42*clamp(s.high);c.strokeStyle='#f2d8b5';c.lineWidth=Math.max(.65,r*.045);c.beginPath();c.arc(x,y,r*.88,-2.4,-.85);c.stroke();c.restore();for(let k=0;k<6;k++){let a=angle+k*TAU/6;poly(c,[[x+Math.cos(a-.22)*r*.34,y+Math.sin(a-.22)*r*.34],[x+Math.cos(a-.12)*r*.66,y+Math.sin(a-.12)*r*.66],[x+Math.cos(a+.12)*r*.66,y+Math.sin(a+.12)*r*.66],[x+Math.cos(a+.22)*r*.34,y+Math.sin(a+.22)*r*.34]],'#d4c8ad')}circle(c,x,y,r*.17,'#121217')}
export function radioCaptionBoxes(dx,dy,dw,dh){
 const width=dw*.90,x=dx+dw*.05+width/2;
 return {artist:{x,y:dy+dh*.245,w:width,h:dh*.235,size:dh*.255},
 track:{x,y:dy+dh*.465,w:width,h:dh*.17,size:dh*.165}};
}
const radioDisplayPlan=Array.from({length:96},(_,i)=>{const p=i*63/95,k=Math.floor(p);return {k,f:p-k};});
export function radioDisplayTip(height,level){return Math.min(height,1.05+.35*clamp(level||0));}
export function radioDisplayBars(s,dx,dy,dw,dh){
 const n=96,x=dx+dw*.045,width=dw*.91,base=dy+dh*.91,max=dh*.30,step=width/n,bands=Array.from({length:64},(_,i)=>clamp(Number(s.bands[i])||0));
 return radioDisplayPlan.map(({k,f},i)=>{
  const a=bands[k],b=bands[Math.min(63,k+1)];
  const level=Math.pow(a+(b-a)*f,.43),height=max*level;
  return {x:x+i*step,y:base-height,width:step*.72,height,base,level};
 });
}
export function radioCassetteLayout(tx,ty,tw,th){
 const cx=tx+tw/2,side=th*.68,cy=ty+th*.43;
 return {x:cx-side/2,y:cy-side/2,size:side,reelY:cy,reelRadius:th*.13,reelX:[cx-tw*.31,cx+tw*.31]};
}
export function radioFogState(s,t){
 const energy=clamp(Number(s.energy)||0),bass=clamp(Number(s.bass)||0),mid=clamp(Number(s.mid)||0),high=clamp(Number(s.high)||0);
 const beat=clamp(Number(s.beat)||0),onset=clamp(Number(s.onset)||0),hit=Math.max(beat,onset*.65);
 return {left:.20+.34*mid*(1+.25*(1-mid))+.16*energy+.12*bass,right:.20+.34*high*(1+.25*(1-high))+.16*energy+.12*bass,
 white:.07+.31*energy+.32*hit+.16*bass,drift:Math.sin(t*.43),rise:Math.sin(t*.27+.8)};
}
export function deckReflectionStrength(s){
 return {left:.20+.34*clamp(s.mid)+.20*clamp(s.energy),right:.20+.34*clamp(s.high)+.20*clamp(s.energy)};
}
function deckBevel(c,x,y,w,h,s){
 const {left,right}=deckReflectionStrength(s),edge=Math.min(w,h)*.034;
 c.save();c.beginPath();c.roundRect(x,y,w,h,8);c.clip();
 rect(c,x,y,w,edge,grad(c,x,y,x,y+edge,[[0,'#edf0f5'],[.40,'#aeb4be'],[1,'#4d515a']]));
 rect(c,x,y+h-edge,w,edge,grad(c,x,y+h-edge,x,y+h,[[0,'#292d37'],[.76,'#606673'],[1,'#151821']]));
 for(const side of [-1,1]){
  const xx=side<0?x:x+w-edge,col=side<0?'#ff64a9':'#589bff';
  c.globalAlpha=side<0?left:right;
  rect(c,xx,y+edge,edge,h-2*edge,grad(c,xx,y,xx+edge,y,[[0,side<0?col:'transparent'],[1,side<0?'transparent':col]]));
 }
 c.globalAlpha=.18;line(c,[[x+w*.03,y+h*.25],[x+w*.97,y+h*.25]],'#edf5ff',.8);c.restore();
}
// Original brushed-metal case and recessed hardware. No textures from reference videos.
export function deckStudioLighting(s){
 const energy=clamp(s.energy||0),accent=clamp(Math.max(s.beat||0,s.onset||0));
 return {left:.14+.48*clamp(s.mid||0)+.16*energy,right:.14+.48*clamp(s.high||0)+.16*energy,
  front:.12+.42*energy+.24*accent};
}
function deckBodyLight(c,x,y,w,h,s){
 const l=deckStudioLighting(s);
 c.save();c.beginPath();c.roundRect(x,y,w,h,8);c.clip();
 rect(c,x,y,w,h,grad(c,x,y,x+w,y,[[0,`rgba(248,84,145,${l.left*.38})`],[.40,'transparent'],[.60,'transparent'],[1,`rgba(74,143,255,${l.right*.38})`]]));
 rect(c,x,y,w,h,grad(c,x,y,x,y+h,[[0,`rgba(255,248,231,${l.front*.48})`],[.28,'transparent'],[.7,'transparent'],[1,'rgba(0,0,0,.20)']]));
 c.restore();
}
function deckDriverFinish(c,x,y,r,s,side){
 const l=deckStudioLighting(s),light=side<0?l.left:l.right,col=side<0?'255,158,184':'150,195,255';
 c.save();c.beginPath();c.arc(x,y,r*.86,0,TAU);c.clip();
 const metal=c.createRadialGradient(x-r*.22,y-r*.28,r*.03,x,y,r*.89);
 metal.addColorStop(0,`rgba(255,242,213,${l.front*.33})`);
 metal.addColorStop(.51,`rgba(${col},${light*.20})`);
 metal.addColorStop(.78,'transparent');metal.addColorStop(1,'rgba(0,0,0,.44)');
 circle(c,x,y,r*.86,metal);
 c.restore();
 c.save();c.strokeStyle=`rgba(${col},${light*.67})`;c.lineWidth=Math.max(.65,r*.016);
 c.beginPath();c.arc(x,y,r*.93,side<0?2.4:4.0,side<0?4.0:5.9);c.stroke();
 c.strokeStyle='rgba(218,220,226,.25)';c.lineWidth=Math.max(.5,r*.008);
 c.beginPath();c.arc(x,y,r*.82,Math.PI*1.10,Math.PI*1.73);c.stroke();c.restore();
}
export function deckFootLayout(w,h){
 const {hy,bw,bh,cy}=radioLayout(w,h),bottom=cy+bh*.5,footH=hy-bottom;
 return [-1,1].map(side=>({x:w/2+side*bw*.32-bw*.065,y:bottom,width:bw*.13,height:footH}));
}

export function radioDisplayGlowPlan(bars){return bars.filter(b=>b.height>0).map(b=>({x:b.x+b.width*.5,y:b.base-b.height*.5,rx:b.width*.95,ry:b.height*.5,alpha:.27*b.level}));}
function radioDisplayGlowInk(c,bars){const p=radioDisplayGlowPlan(bars);c.save();c.globalCompositeOperation='screen';c.fillStyle='#f4ab5a';for(let bin=0;bin<3;bin++){let n=0,sum=0;c.beginPath();for(const q of p){if(Math.min(2,Math.floor(q.alpha/.27*3))!==bin)continue;c.rect(q.x-q.rx,q.y-q.ry,q.rx*2,q.ry*2);n++;sum+=q.alpha;}if(n){c.globalAlpha=sum/n;c.fill();}}c.restore();}
function radioDisplay(c,s,dx,dy,dw,dh){
 const bars=radioDisplayBars(s,dx,dy,dw,dh),cells=radioSharedDisplayCells(bars,dh*.30);
 c.save();c.beginPath();c.rect(dx+4,dy+4,dw-8,dh-8);c.clip();
 radioDisplayBarsInk(c,bars,dh*.30);
 radioDisplayCellsInk(c,bars,dh*.30,cells);radioDisplayGlowInk(c,bars);radioDisplayScaleInk(c,bars,dh*.30);radioDisplayGlassInk(c,bars,dh*.30,cells);
 // A restrained etched scale at the top of the amber glass.
 for(let i=0;i<64;i++){const x=dx+dw*(.045+.91*i/63);line(c,[[x,dy+dh*.07],[x,dy+dh*(i%8===0?.135:.105)]],'#d58b485c',.65);}
 c.restore();
}
function radioGrille(c,x,y,w,h){
 c.save();c.beginPath();c.roundRect(x,y,w,h,3);c.clip();
 const step=Math.max(2.5,Math.min(w,h)*.022);
 c.fillStyle='#4c4e5260';c.beginPath();
 for(let yy=y+step*.5;yy<y+h;yy+=step)for(let xx=x+step*.5;xx<x+w;xx+=step){c.moveTo(xx+step*.18,yy);c.arc(xx,yy,step*.18,0,TAU);}
 c.fill();c.restore();
}
export function radioMembranePulse(s,side,small=false){const low=clamp(fx(s,'speaker',s.bass||0)),local=clamp((side<0?s.mid:s.high)||0);const v=small?(.28*low+.72*local):(.72*low+.28*local);return v*(1+.28*(1-v));}
export function radioConeSpec(spec,pulse){return clamp(spec+.18*clamp(pulse||0)*(1-spec));}
export function radioGrooveRadius(k,pulse){const f=clamp(k/6);return .31+k*.073+.011*clamp(pulse||0)*Math.sin(Math.PI*f);}
export function radioCapOptics(pulse){const v=clamp(pulse||0);return {offset:.028*v,alpha:.17+.35*v,shadow:.21*v};}
export function radioConeRidgeLight(pulse,spec){const v=clamp(pulse||0),a=clamp(spec||0);return Array.from({length:7},(_,i)=>({radius:radioGrooveRadius(i,v),alpha:.24*v*(.35+.65*a)*(1-i*.072)}));}
export function radioSuspensionLight(pulse){const v=clamp(pulse||0);return {radius:.875+.008*v,alpha:.31*v};}
export function radioDiaphragm(pulse){const v=clamp(pulse||0);return {cone:.83+.022*v,ribs:Array.from({length:7},(_,i)=>radioGrooveRadius(i,v)+.009*v*Math.sin(Math.PI*(i+1)/8)),offset:.012*v};}
function radioDriver(c,x,y,r,s,side,small=false){
 const pulse=radioMembranePulse(s,side,small),color=side<0?'#ff427e':'#478cff',diaphragm=radioDiaphragm(pulse);
 // Stable flange and cone geometry; only the membrane's light and central cap respond.
 circle(c,x,y,r,'#08090e','#8c8990',Math.max(.8,r*.009));
 circle(c,x,y,r*.955,grad(c,x-r,y-r,x+r,y+r,[[0,'#65626a'],[.30,'#111219'],[.65,'#24242b'],[1,'#08090e']]),'#06080e',Math.max(.8,r*.022));
 circle(c,x,y,r*.88,'#0b0c12','#46454c',Math.max(.7,r*.012));
 const cone=c.createRadialGradient(x-r*.18,y-r*(.22+diaphragm.offset),r*.025,x,y,r*diaphragm.cone);
 cone.addColorStop(0,'#55545b');cone.addColorStop(.35,'#303037');cone.addColorStop(.72,'#24242b');cone.addColorStop(1,'#090a10');
 circle(c,x,y,r*diaphragm.cone,cone,'#16161d',Math.max(.7,r*.008));
 for(const radius of diaphragm.ribs)circle(c,x,y,r*radius,null,'#a9a3a61d',Math.max(.55,r*.004));
 radioConeSurfaceInk(c,x,y,r,pulse,s,side);radioLocalConeInk(c,x,y,r,pulse,s,side);const l=radioLightState(s),spec=radioConeSpec(side<0?l.leftSpec:l.rightSpec,pulse);
 c.save();c.strokeStyle=side<0?'#ffd4df':'#d6e5ff';c.lineWidth=Math.max(.45,r*.006);for(const q of radioConeRidgeLight(pulse,spec)){if(q.alpha<=0)continue;c.globalAlpha=q.alpha;c.beginPath();c.arc(x,y,r*q.radius,side<0?3.5:4.55,side<0?4.65:5.7);c.stroke();}c.restore();
 // Soft directional highlight, recessed cone and a fixed material response.
 c.save();c.beginPath();c.arc(x,y,r*.83,0,TAU);c.clip();
 const key=c.createRadialGradient(x-side*r*.33,y-r*.28,r*.015,x,y,r*.91);
 key.addColorStop(0,`rgba(255,240,206,${.13+.55*spec})`);
 key.addColorStop(.46,`rgba(238,222,192,${.04+.23*spec})`);
 key.addColorStop(1,'transparent');circle(c,x,y,r*.83,key);
 c.restore();
 c.save();c.globalAlpha=.20+.60*spec;c.strokeStyle='#f0d8b5';c.lineWidth=Math.max(.65,r*.017);
 c.beginPath();c.arc(x,y,r*.855,side<0?3.45:4.6,side<0?4.95:6.12);c.stroke();c.restore();
 const surround=radioSuspensionLight(pulse);if(surround.alpha>0){c.save();c.globalAlpha=surround.alpha;c.beginPath();c.arc(x,y,r*surround.radius,side<0?3.4:4.5,side<0?4.8:5.9);c.strokeStyle='#e8e3e7';c.lineWidth=Math.max(.45,r*.008);c.stroke();c.restore();}
 const cap=r*(.235+.024*pulse);
 const capOptics=radioCapOptics(pulse),capX=x+side*r*capOptics.offset,capY=y-r*capOptics.offset*.45;
 if(capOptics.shadow>0){c.save();c.globalAlpha=capOptics.shadow;glow(c,x-side*r*.055,y+r*.045,r*.40,'#000000b0');c.restore();}
 circle(c,capX,capY,cap,grad(c,capX-cap,capY-cap,capX+cap,capY+cap,[[0,'#71717b'],[.34,'#393a43'],[.60,'#111219'],[1,'#020309']]),'#77737a',Math.max(.7,r*.011));c.save();c.globalAlpha=capOptics.alpha;c.beginPath();c.arc(capX,capY,cap*.82,3.65,5.05);c.strokeStyle='#e5ddd4';c.lineWidth=Math.max(.55,r*.009);c.stroke();c.restore();
 c.save();c.globalAlpha=.18+.70*pulse;c.shadowColor=color;c.shadowBlur=Math.min(20,r*.19)*(1+.35*pulse);
 c.strokeStyle=color;c.lineWidth=Math.max(1,r*.023);c.beginPath();c.arc(x,y,r*.915,side<0?1.5:3.9,side<0?4.6:7.0);c.stroke();
 c.lineWidth=Math.max(.65,r*.012);c.beginPath();c.arc(capX,capY,cap,side<0?1.7:4.1,side<0?4.4:6.9);c.stroke();c.restore();
 c.save();c.globalAlpha=.10+.30*pulse;const tint=c.createRadialGradient(x+side*r*.42,y-r*.12,0,x,y,r*.86);tint.addColorStop(0,color);tint.addColorStop(1,'transparent');circle(c,x,y,r*.82,tint);c.restore();
}
export function cassetteTransportPose(t,duration){const time=Number.isFinite(t)?Math.max(0,t):0,known=Number.isFinite(duration)&&duration>0,q=known?clamp(time/duration):.5,lo=.45,hi=.82,k=hi*hi-lo*lo,r0=Math.sqrt(hi*hi-k*q),r1=Math.sqrt(lo*lo+k*q),speed=1.8*Math.sqrt((hi*hi+lo*lo)*.5);const a=known?duration*2*speed*(hi-r0)/k:time*1.8,b=known?duration*2*speed*(r1-lo)/k:time*1.8;return {radii:[r0,r1],angles:[-a,b]};}
function cassetteTransportReel(c,x,y,r,t,i,s){const p=cassetteTransportPose(t,s.duration),rr=p.radii[i],angle=p.angles[i];circle(c,x,y,r,'#1a1b21','#a39c8d',Math.max(.7,r*.06));circle(c,x,y,r*.89,'#24232a','#4e4947',Math.max(.5,r*.025));circle(c,x,y,r*rr,grad(c,x-r,y-r,x+r,y+r,[[0,'#79513a'],[.45,'#2b1d1a'],[1,'#583926']]),'#1a1415',Math.max(.4,r*.025));c.save();c.strokeStyle='#bd92715a';c.lineWidth=Math.max(.25,r*.013);c.beginPath();for(let j=.34;j<rr;j+=.042){c.moveTo(x+r*j,y);c.arc(x,y,r*j,0,TAU);}c.stroke();c.restore();cassetteTapeWindingInk(c,x,y,r,t,s,i);circle(c,x,y,r*.28,'#73706a','#19191b',Math.max(.5,r*.025));for(let k=0;k<6;k++){const a=angle+k*TAU/6;poly(c,[[x+Math.cos(a-.21)*r*.23,y+Math.sin(a-.21)*r*.23],[x+Math.cos(a-.10)*r*.42,y+Math.sin(a-.10)*r*.42],[x+Math.cos(a+.10)*r*.42,y+Math.sin(a+.10)*r*.42],[x+Math.cos(a+.21)*r*.23,y+Math.sin(a+.21)*r*.23]],'#d4c8ad');}circle(c,x,y,r*.13,'#121217');}
function radioCassette(c,tx,ty,tw,th,s,t,img){
 const q=radioCassetteLayout(tx,ty,tw,th);
 rounded(c,tx,ty,tw,th,4,'#08090d','#7e787b');
 rounded(c,tx+tw*.025,ty+th*.04,tw*.95,th*.92,3,'#24232a','#111217');
 rounded(c,tx+tw*.06,ty+th*.08,tw*.88,th*.84,3,grad(c,tx,ty,tx,ty+th,[[0,'#6b6861'],[.42,'#45433f'],[1,'#292a30']]),'#858077');
 tapeRibbon(c,q.reelX[0],q.reelX[1],q.reelY,th*.13,s);
 for(let i=0;i<2;i++)cassetteTransportReel(c,q.reelX[i],q.reelY,q.reelRadius,t,i,s);
 rounded(c,q.x-2,q.y-2,q.size+4,q.size+4,2,'#08090d','#b3a9a2');
 c.save();try{
 c.beginPath();c.rect(q.x,q.y,q.size,q.size);c.clip();
 if(img.cover){const iw=img.cover.naturalWidth||img.cover.videoWidth||img.cover.width,ih=img.cover.naturalHeight||img.cover.videoHeight||img.cover.height;
  if(iw>0&&ih>0){const side=Math.min(iw,ih);drawPhoto(c,img.cover,(iw-side)/2,(ih-side)/2,side,side,q.x,q.y,q.size,q.size);}
  else picture(c,null,q.x,q.y,q.size,q.size);
 }else picture(c,null,q.x,q.y,q.size,q.size);
 }finally{c.restore();}
 rect(c,tx+tw*.12,ty+th*.79,tw*.76,th*.10,'#15151b');
 for(const xx of [tx+tw*.09,tx+tw*.91])for(const yy of [ty+th*.13,ty+th*.85])screw(c,xx,yy,Math.max(.9,th*.014));
 // Keep the glass sheen off the square photo itself.
 c.save();c.beginPath();c.rect(tx+tw*.04,ty+th*.06,tw*.92,th*.88);c.rect(q.x,q.y,q.size,q.size);c.clip('evenodd');
 glassSheen(c,tx+tw*.04,ty+th*.06,tw*.92,th*.88,.10);c.restore();
}
export function radioFloorStrands(w,h,hy,s,t){const l=radioLightState(s),out=[],u=Math.min(w,h);for(const side of [-1,1]){const v=clamp(side<0?l.left:l.right);for(let j=0;j<8;j++){const f=(j+1)/9,x=w/2+side*w*.45+Math.sin(t*1.1+j*.74+side)*u*.004*f;out.push({x,y:hy+(h-hy)*f,length:u*(.003+.018*f),alpha:.20*v*(1-f),side});}}return out;}
export function radioFloorGlint(p,w,hy,h){const f=clamp((p.y-hy)/Math.max(1,h-hy)),offset=p.side*p.length*.65;return {x:p.x+offset,y:Math.min(h,p.y+Math.max(.8,(h-hy)*.006*f)),length:p.length*(.42+.25*f),alpha:p.alpha*.58};}
function radioFloorInk(c,w,h,hy,s,t){c.save();c.beginPath();c.rect(0,hy,w,h-hy);c.clip();c.globalCompositeOperation='screen';const strands=radioFloorStrands(w,h,hy,s,t);for(const q of strands){if(q.alpha<=0)continue;c.globalAlpha=q.alpha;line(c,[[q.x-q.length,q.y],[q.x+q.length,q.y]],q.side<0?'#ffc0d6':'#b9d5ff',Math.max(.5,Math.min(w,h)*.0014));}for(const q of strands){if(q.alpha<=0)continue;const p=radioFloorGlint(q,w,hy,h);c.globalAlpha=p.alpha;line(c,[[p.x-p.length,p.y],[p.x+p.length,p.y]],q.side<0?'#ffe0ea':'#dbeaff',Math.max(.4,Math.min(w,h)*.0009));}c.restore();}
export function radioFogStreaks(w,hy,s,t){const out=[],u=Math.min(w,hy);for(const side of [-1,1]){const v=clamp(side<0?s.mid||0:s.high||0);for(let i=0;i<5;i++){const f=(i+1)/6;out.push({side,x:w*(.5+side*(.32+.06*f))+.015*w*Math.sin(t*.42+i),y:hy*(.27+.52*f),radius:u*(.036+.044*f),alpha:.14*v*(1-.45*f)});}}return out;}
export function radioVolumetricFog(w,hy,s,t){const bands=spectrumLevels(s,{curve:'soft'},12),u=Math.min(w,hy);return Array.from(bands,(v,i)=>{const side=i<6?-1:1,f=(i%6+.5)/6,phase=t*(.28+.16*f)+i*.72;return {side,x:w*(.5+side*(.12+.24*f))+.035*w*Math.sin(phase),y:hy*(.19+.57*f)+hy*.04*Math.cos(phase*.81),radius:u*(.12+.15*f),squash:.19+.12*f,alpha:.20*v*(.64+.36*Math.sin(phase)**2)};}).filter(p=>p.alpha>0);}
function radioVolumetricFogInk(c,w,hy,s,t){for(const p of radioVolumetricFog(w,hy,s,t))atmospheric(c,p.x,p.y,p.radius,p.side<0?'#f5b7d6':'#b6caff',p.alpha,p.squash);}
function radioAtmosphere(c,w,h,hy,s,t){
 const l=radioFogState(s,t),lights=radioLightState(s);
 rect(c,0,0,w,h,grad(c,0,0,w,h,[[0,'#260d20'],[.48,'#19171f'],[1,'#0b1530']]));
 c.save();c.beginPath();c.rect(0,0,w,hy);c.clip();
 // Overlapping smooth radial fields create drifting fog, never opaque blobs.
 atmospheric(c,w*(.13+.034*l.drift),hy*.24,h*.68,'#fbaac33d',l.left,.80);
 atmospheric(c,w*(.88-.034*l.drift),hy*.27,h*.71,'#94baff58',l.right,.84);
 atmospheric(c,w*(.50+.13*l.drift),hy*(.13+.06*l.rise),h*.80,'#e2e6efb0',l.white,.58);
 atmospheric(c,w*(.21+.055*l.rise),hy*.76,h*.52,'#f2d5df93',l.white,.43);
 atmospheric(c,w*(.81+.045*l.drift),hy*.79,h*.58,'#c6dcffb0',l.white,.44);
 radioVolumetricFogInk(c,w,hy,s,t);
 for(const p of radioFogStreaks(w,hy,s,t)){if(p.alpha>0)atmospheric(c,p.x,p.y,p.radius,p.side<0?'#ffc6d7':'#c3d9ff',p.alpha,.22);}
 // Deep backlight: narrow bright source, broad soft scattering and low fog.
 // The fixed bars stay at their own coordinates while only light changes.
 for(const side of [-1,1]){
  const x=w/2+side*w*.45,amount=side<0?lights.left:lights.right;
  atmospheric(c,x-side*w*.034,hy*.40,h*.72,side<0?'#ffd8e7dd':'#d9e7ffec',lights.white*.86,.86);
  atmospheric(c,x-side*w*.07,hy*.86,h*.43,side<0?'#ffd1e2c7':'#deecffd9',lights.white*.78,.27);
  atmospheric(c,x+side*w*.016,hy*.14,h*.38,side<0?'#ee6b9777':'#6ca3ff99',amount*.48,.68);
 }
 c.restore();
 rect(c,0,hy,w,h-hy,grad(c,0,hy,0,h,[[0,'#44414b'],[.36,'#23222b'],[1,'#0a0b11']]));
 for(const j of [-1,1]){
  const x=w/2+j*w*.45,col=j<0?'#ff398d':'#397aff',level=j<0?l.left:l.right,bar=Math.max(2,w*.0065);
  atmospheric(c,x,hy*.55,h*.60,j<0?'#ff296c88':'#326eff88',level,.86);
  c.save();c.shadowColor=col;c.shadowBlur=20+25*level;rect(c,x-bar/2,0,bar,hy,col);c.shadowBlur=0;c.globalAlpha=.45+.40*level;rect(c,x-bar*.16,0,bar*.32,hy,'#e8eaff');c.restore();
  atmospheric(c,x,hy+h*.022,h*.27,j<0?'#ff4b9dba':'#579affb0',.34+.50*level,.24);
 }
 atmospheric(c,w*.5,hy,h*.52,'#e6e1ec65',l.white,.17);
 for(const side of [-1,1]){
  const x=w/2+side*w*.45,level=side<0?lights.left:lights.right;
  c.save();c.beginPath();c.rect(0,hy,w,h-hy);c.clip();
  const col=side<0?'255,72,135':'75,135,255';
  const floor=grad(c,x,hy,x,h,[[0,`rgba(${col},${.40+.37*level})`],[1,'transparent']]);
  poly(c,[[x-w*.003,hy],[x+w*.003,hy],[x+w*.014,h],[x-w*.014,h]],floor);
  c.restore();
 }
}

function retroDeck(c,cx,cy,w,h,s,t,m,img,social=false){let x=cx-w/2,y=cy-h/2; c.save();c.shadowColor='#000';c.shadowBlur=25;rounded(c,x,y,w,h,8,'#11121a');c.restore();rounded(c,cx-w*.38,y-h*.19,w*.76,h*.26,16,null,'#13141d');c.lineWidth=5;rounded(c,cx-w*.38,y-h*.19,w*.76,h*.26,16,null,'#79737e');c.lineWidth=1;rounded(c,cx-w*.15,y-h*.205,w*.30,h*.055,5,'#26262c');for(let i=0;i<18;i++){const xx=cx-w*.145+i*w*.016;rect(c,xx,y-h*.20,w*.006,h*.045,'#46414a');line(c,[[xx,y-h*.197],[xx,y-h*.158]],'#9b979c70',.75);}metal(c,x,y,w,h);const fixed=emptySignal();deckBodyLight(c,x,y,w,h,fixed);deckBevel(c,x,y,w,h,fixed);rounded(c,x+w*.018,y+h*.018,w*.964,h*.964,6,null,'#c6b4bc55');for(let i=0;i<7;i++){const xx=cx-w*.17+i*w*.051;rounded(c,xx,y-h*.030,w*.041,h*.032,2,grad(c,xx,y-h*.03,xx,y,[[0,'#5d5c62'],[.28,'#24252b'],[1,'#090a0e']]));}line(c,[[cx+w*.40,y],[cx+w*.14,y-h*.11]],'#33323c',3.3);line(c,[[cx+w*.40,y-1],[cx+w*.14,y-h*.11-1]],'#c6c2ca',1.2);let band=h*.28;for(const sign of [-1,1]){let xx=cx+sign*w*.385;rounded(c,xx-w*.085,y+h*.055,w*.17,h*.20,4,'#14151d','#50505b');radioCachedGrille(c,xx-w*.082,y+h*.060,w*.164,h*.19);radioDriver(c,xx,y+h*.155,h*.073,s,sign,true);let sx=cx+sign*w*.31,sw=w*.30,sy=y+band;rounded(c,sx-sw/2,sy,sw,h*.68,4,'#080a11','#64606b');radioCachedGrille(c,sx-sw*.48,sy+h*.015,sw*.96,h*.65);radioDriver(c,sx,sy+h*.34,Math.min(sw*.47,h*.315),s,sign);for(const xx of [sx-sw*.46,sx+sw*.46])for(const yy of [sy+h*.035,sy+h*.645])screw(c,xx,yy,h*.008)}let dx=cx-w*.225,dy=y+h*.048,dw=w*.45,dh=h*.21;rounded(c,dx,dy,dw,dh,4,'#101017','#65616c');rect(c,dx+5,dy+5,dw-10,dh-10,grad(c,dx,dy,dx,dy+dh,[[0,'#4e352a'],[1,'#241b1a']]));const captions=radioCaptionBoxes(dx,dy,dw,dh);if(social){captions.artist.size*=1.08;captions.track.size*=1.10;}styledCaption(c,m,'artist',captions.artist,[{align:'left',color:'#ffce84',glow:'#b7632e'}]);styledCaption(c,m,'track',captions.track,[{align:'left',color:'#e7a45e'}]);radioDisplay(c,s,dx,dy,dw,dh);glassSheen(c,dx+5,dy+5,dw-10,dh-10,.18);let mw=w*.143;meter(c,cx-mw-w*.006,y+h*.305,mw,h*.14,s.bass);meter(c,cx+w*.006,y+h*.305,mw,h*.14,s.mid);glassSheen(c,cx-mw-w*.006,y+h*.305,mw,h*.14,.22);glassSheen(c,cx+w*.006,y+h*.305,mw,h*.14,.22);let tx=cx-w*.147,ty=y+h*.47,tw=w*.294,th=h*.34;radioCassette(c,tx,ty,tw,th,s,t,img);for(let i=0;i<3;i++){let xx=cx+w*(.012+i*.047);circle(c,xx,y+h*.887,h*.035,'#14151c','#a6a3a8',2);line(c,[[xx,y+h*.87],[xx,y+h*.853]],'#bdb8b8',1.5)}for(let i=0;i<12;i++)rect(c,tx+i*tw*.037,y+h*.85,tw*.024,h*.09, i%2?'#32323a':'#8b8785');for(const j of [-1,1]){c.save();c.globalAlpha=.30;line(c,[[cx+j*w*.49,y+h*.04],[cx+j*w*.49,y+h*.96]],j<0?'#f05d9c':'#5289ff',2);c.restore()}}
export function radioLayout(w,h){
 const portrait=w<h,hy=h*(socialShape(w,h)?(w===h?.80:.77):portrait?.72:.92);
 const bw=Math.min(w*(socialShape(w,h)?.84:portrait?.88:.73),h*1.32,(hy-h*.045)/(1.205*.52)),bh=bw*.52,cy=hy-bh*.5-h*(portrait?.03:.025);
 return {hy,bw,bh,cy};
}
export function radioReflectionLayout(w,h){
 const {hy,bw,bh,cy}=radioLayout(w,h),x=w/2-bw/2,y=cy-bh/2;
 const pad=bh*.035,top=y-bh*.235-pad,bottom=hy;
 return {x:x-pad,y:top,width:bw+2*pad,height:bottom-top,hy,depth:h-hy,footY:hy,compression:.72};
}
export function radioLightState(s){
 const energy=clamp(Number(s.energy)||0),bass=clamp(Number(s.bass)||0),mid=clamp(Number(s.mid)||0),high=clamp(Number(s.high)||0);
 const hit=clamp(Math.max(Number(s.beat)||0,(Number(s.onset)||0)*.75));
 const white=clamp(.07+.22*energy+.26*bass+.40*hit);
 return {white,left:clamp(.10+.52*mid+.19*bass+.14*energy),right:clamp(.10+.52*high+.19*bass+.14*energy),
 leftSpec:clamp(.05+.45*mid+.23*bass+.27*hit),rightSpec:clamp(.05+.45*high+.23*bass+.27*hit)};
}
let radioDeckSurface=null,radioMirrorSurface=null;
function radioSurfaces(c,w,h,q){
 // Match the actual render density, up to a bounded 1600-pixel cabinet.
 const tr=c.getTransform(),density=Math.max(Math.abs(tr.a),Math.abs(tr.d),.5);
 const dw=Math.max(1,Math.min(1600,Math.ceil(q.width*density))),dh=Math.max(1,Math.ceil(dw*q.height/q.width));
 const mw=dw,mh=Math.max(1,Math.ceil(q.depth*dw/q.width));
 if(!radioDeckSurface||radioDeckSurface.width!==dw||radioDeckSurface.height!==dh)radioDeckSurface=stageCanvas(c,dw,dh);
 if(!radioMirrorSurface||radioMirrorSurface.width!==mw||radioMirrorSurface.height!==mh)radioMirrorSurface=stageCanvas(c,mw,mh);
 return {deck:radioDeckSurface,mirror:radioMirrorSurface};
}
function radioContact(c,w,h){
 for(const foot of deckFootLayout(w,h)){
  c.save();c.translate(foot.x+foot.width*.5,foot.y+foot.height);c.scale(1,.13);glow(c,0,0,foot.width*.82,'#000000c8');c.restore();
 }
}
let radioMaskSurface=null;
function radioReflectionMask(c,w,h){if(!radioMaskSurface||radioMaskSurface.width!==w||radioMaskSurface.height!==h){radioMaskSurface=stageCanvas(c,w,h);const g=radioMaskSurface.getContext('2d');rect(g,0,0,w,h,grad(g,0,0,0,h,[[0,'#ffffffba'],[.30,'#ffffff6a'],[.72,'#ffffff21'],[1,'#ffffff00']]));}return radioMaskSurface;}
export function radioMirrorStrips(width,height,s,t){const v=clamp(.55*(s.bass||0)+.45*(s.mid||0));return Array.from({length:12},(_,i)=>{const y=Math.floor(i*height/12),end=Math.floor((i+1)*height/12),f=(y+end)/(2*height),shift=width*.007*v*f*f*Math.sin(t*1.7+i*.72);return {y,h:end-y,shift};}).filter(p=>p.h>0);}
export function radioSpectralMirror(width,height,s,t){const bands=spectrumLevels(s,{curve:'soft'},12);return radioMirrorStrips(width,height,s,t).map((p,i)=>{const z=(p.y+p.h*.5)/height,v=bands[i]||0;return {...p,shift:p.shift+width*.0035*v*z*Math.sin(t*2.1+i*.92),alpha:1-.24*v*z};});}
function radio(c,w,h,s,t,m,img){
 const {hy,bw,bh,cy}=radioLayout(w,h),q=radioReflectionLayout(w,h);
 radioAtmosphere(c,w,h,hy,s,t);radioFloorInk(c,w,h,hy,s,t);
 const {deck,mirror}=radioSurfaces(c,w,h,q),g=deck.getContext('2d'),r=mirror.getContext('2d'),light=radioLightState(s);
 // Render the cabinet and its feet once. The exact current visual state
 // becomes both the foreground and the reflection, with no second redraw.
 g.save();try{
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,deck.width,deck.height);
  g.setTransform(deck.width/q.width,0,0,deck.height/q.height,-q.x*deck.width/q.width,-q.y*deck.height/q.height);
  for(const foot of deckFootLayout(w,h))rounded(g,foot.x,foot.y,foot.width,foot.height,Math.min(4,foot.height*.28),grad(g,foot.x,foot.y,foot.x,hy,[[0,'#484651'],[.38,'#14141b'],[1,'#08090e']]));
  retroDeck(g,w/2,cy,bw,bh,s,t,m,img,!!socialShape(w,h));
 }finally{g.restore();}
 r.save();try{
  r.setTransform(1,0,0,1,0,0);r.clearRect(0,0,mirror.width,mirror.height);
  r.scale(1,-1);
  r.drawImage(deck,0,-q.height*q.compression*mirror.height/q.depth,mirror.width,q.height*q.compression*mirror.height/q.depth);
  r.setTransform(1,0,0,1,0,0);
  r.globalCompositeOperation='destination-in';
  const mask=radioReflectionMask(r,mirror.width,mirror.height);r.drawImage(mask,0,0);
 }finally{r.restore();}
 c.save();try{c.beginPath();c.rect(0,hy,w,h-hy);c.clip();const alpha=c.globalAlpha*.50;c.filter='blur('+Math.max(.7,bw*.0015)+'px)';for(const p of radioMirrorStretchPlan(mirror.width,mirror.height,s,t)){const yy=hy+p.y*q.depth/mirror.height,hh=p.h*q.depth/mirror.height,ww=q.width*p.stretch;c.globalAlpha=alpha*p.alpha;c.drawImage(mirror,0,p.y,mirror.width,p.h,q.x+p.shift*q.width/mirror.width+(q.width-ww)/2,yy,ww,hh);}}finally{c.restore();}
 radioContact(c,w,h);
 c.drawImage(deck,q.x,q.y,q.width,q.height);
 for(const side of [-1,1]){c.save();c.translate(w/2+side*bw*.37,hy+h*.025);c.scale(1,.19);c.globalAlpha=.38+.52*(side<0?light.leftSpec:light.rightSpec);glow(c,0,0,bw*.20,side<0?'#ff378f40':'#3875ff40');c.restore();}
 shade(c,w,h);
}
export function cassetteHeadphoneLayout(w,h,cy,bh){
 const portrait=w<h;
 return {hx:w*(portrait?.15:.13),hy:cy+bh*(portrait?.58:.31),hr:Math.min(w*(portrait?.075:.095),bh*.31)};
}
export function cassetteHeadphoneLevels(s){return spectrumLevels(s,{},2);}
const timberSeeds=Array.from({length:54},(_,i)=>[rnd(i+801),rnd(i+917),rnd(i+1031)]);
export function timberGrain(w,h,desk,i){
 const [depth,offset,shape]=timberSeeds[i],y=desk+(h-desk)*depth;
 return {x:offset*w,y,length:w*(.09+.31*shape),bend:Math.min(w,h)*(.001+.004*depth)*shape};
}
export function cassetteTrace(s,t){
 const hit=clamp(Math.max(s.onset||0,s.beat||0,(s.rhythm||0)*.65));
 return {strength:clamp((hit-.68)/.32)*.32,y:.33+.31*rnd(Math.floor(t*8)+41)};
}
// Perspective shell faces and a bounded, measured VHS tracking displacement.
export function cassetteShellGeometry(w,h){
 const portrait=w<h,bw=Math.min(w*(socialShape(w,h)?(w===h?.53:.59):portrait?.65:.35),h*.72),bh=bw*.77,cx=w*(portrait?.48:.49),cy=h*(socialShape(w,h)?.54:portrait?.56:.495);
 const x=cx-bw/2,y=cy-bh/2,dx=bw*.09,dy=bh*.035,tilt=bw*.028,taper=bh*.080;
 return {bw,bh,cx,cy,x,y,dx,dy,tilt,taper,top:[[x,y],[x+dx,y-dy],[x+bw+dx,y+tilt-dy],[x+bw,y+tilt]],
 side:[[x+bw,y+tilt],[x+bw+dx,y+tilt-dy],[x+bw+dx,y+tilt+bh+taper-dy],[x+bw,y+tilt+bh+taper]]};
}
export function cassetteProject(g,x,y){
 // Face height increases toward the right, matching the measured front plane.
 // The same map positions the case, tape, buttons, side socket and cable.
 const v=clamp(x/g.bw),sx=g.x+x,sy=g.y+g.tilt*x/g.bw+y*(1+g.taper/g.bh*v);
 return [sx,sy];
}
export function cassetteCablePose(g,s,t,w,h){
 const end=cassetteProject(g,g.bw+g.dx*.77+g.bw*.15,g.bh*.175);
 const energy=clamp(Number(s.energy)||0),bass=clamp(Number(s.bass)||0),v=(.004+.019*bass+.005*energy)*h;
 return {end,points:[[w*.27,h*.754+Math.sin(t*2.2)*v],[w*.30,h*.865+Math.sin(t*2.2-.6)*v],[w*.46,h*.852+Math.sin(t*2.2-1.3)*v],[w*.62,h*.857+Math.sin(t*2.2-2)*v],[end[0]-w*.025,h*.82],[end[0]+w*.017,end[1]+h*.06]]};
}
export function cassetteWindowLayout(w,h){
 const portrait=w<h,social=socialShape(w,h);
 return {x:w*(social?.43:portrait?.38:.605),y:h*(social?.045:portrait?.055:0),width:w*(social?.54:portrait?.59:.395),height:h*.25};
}
const cassetteWindowBandPlan=Array.from({length:80},(_,i)=>{const p=i*63/79,k=Math.floor(p);return {k,m:p-k};});
export function cassetteWindowSpectrum(s,w,h){
 const q=cassetteWindowLayout(w,h);
 const base=q.y+q.height*.90,peak=q.height*.15,bands=Array.from({length:64},(_,i)=>clamp(Number(s.bands[i])||0));
 return cassetteWindowBandPlan.map(({k,m},i)=>{
  const a=bands[k],b=bands[Math.min(63,k+1)],v=Math.pow(a+(b-a)*m,.43);
  // Split at the central mullion so it cannot hide any frequency band.
  const left=i<40,j=left?i:i-40,start=left?.025:.515,span=left?.43:.46,step=q.width*span/40;
  return {x:q.x+q.width*start+j*step,y:base-peak*v,width:step*.72,height:peak*v,base};
 });
}
export function cassetteDeskLayout(w,h){
 const p=w<h||!!socialShape(w,h),g=cassetteShellGeometry(w,h),u=Math.min(w,h);
 return {desk:h*(p?.39:.34),lamp:{x:w*.105,y:h*(p?.29:.318),h:h*(p?.22:.31),w:u*.163},
 left:{x:w*(p?-.035:-.032),y:h*(p?.47:.43),w:w*(p?.31:.225),h:u*.062},
 right:{x:w*(p?.71:.775),y:h*(p?.66:.51),w:w*(p?.34:.24),h:u*.081},
 headphones:{x:w*(p?.14:.146),y:h*(p?.68:.624),r:u*(p?.073:.133)},
 cube:{x:w*(p?.79:.74),y:h*(p?.49:.385),size:u*(p?.11:.166)},
 globe:{x:w*.98,y:h*(p?.36:.21),r:u*.15},
 glasses:{x:w*(p?.72:.89),y:h*(p?.87:.88),r:u*.128},shell:g};
}
export function cassetteTrackingTransform(w,h,s,t){
 const trace=cassetteTrace(s,t),strength=trace.strength,phase=t*8,cell=Math.floor(phase),q=phase-cell;
 const a=rnd(cell+71)<.5?-1:1,b=rnd(cell+72)<.5?-1:1,mix=q*q*(3-2*q),direction=a+(b-a)*mix;
 const shift=strength===0?0:direction*Math.min(w,h)*.023*strength;
 return {shift,scale:1+2*Math.abs(shift)/w,strength};
}
function cassetteShellDepth(c,g,s){
 const {x,y,bw,bh,dx,dy,top,side}=g;
 poly(c,top,grad(c,x,y-dy,x+bw,y,[[0,'#e4c3a3'],[.35,'#b79e8d'],[1,'#817b89']]));
 poly(c,side,grad(c,x+bw,y,x+bw+dx,y,[[0,'#80695e'],[.65,'#3d3644'],[1,'#1c2437']]));
 line(c,[top[1],top[2],side[2]],'#c2a38d80',Math.max(.7,dy*.10));
 for(let j=1;j<5;j++){
  const f=j/5;line(c,[[x+bw+dx*f,y-dy*f+bh*.09],[x+bw+dx*f,y-dy*f+bh*.91]],'rgba(28,21,24,.27)',.8);
 }
 c.save();c.globalAlpha=.18+.40*clamp(s.high||0);line(c,[side[1],side[2]],'#81abff',Math.max(.8,dx*.10));c.restore();
}
function cassette(c,w,h,s,t,m,img){
 const tracking=cassetteTrackingTransform(w,h,s,t),baseDensity=cassetteBaseDensity(c.getTransform());
 c.save();try{
  c.translate(w*.5+tracking.shift,h*.5);c.scale(tracking.scale,tracking.scale);c.translate(-w*.5,-h*.5);
  cassetteRoom(c,w,h,s,t,m,img,baseDensity);
 }finally{c.restore();}
 if(tracking.strength>0){
  const yy=h*cassetteTrace(s,t).y,u=Math.min(w,h);
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=tracking.strength*.46;
  rect(c,0,yy,w,u*.004,'#f367ad');rect(c,0,yy+u*.007,w,u*.003,'#71dfff');c.restore();
 }
}

function cassetteMaterial(c,key){
 if(key==='wood')return stageTexture(c,'cassette-wood-v2',768,320,(d,i,x,y)=>{
  const broad=stageNoise(x*5,y*26,301),grain=stageNoise(x*15,y*175,302),fine=stageNoise(x*60,y*410,303);
  const v=(broad-.5)*32+(grain-.5)*42+(fine-.5)*16;
  d[i]=94+v;d[i+1]=55+v*.7;d[i+2]=42+v*.55;d[i+3]=255;
 });
 if(key==='foam')return stageTexture(c,'cassette-foam-v2',256,256,(d,i,x,y)=>{
  const p=stageNoise(x*98,y*98,311),q=stageNoise(x*37,y*42,312),pore=stageHash(Math.floor(x*181),Math.floor(y*181),313),v=(p-.5)*94+(q-.5)*36-(pore>.83?47:0);
  d[i]=218+v;d[i+1]=104+v*.64;d[i+2]=24+v*.30;d[i+3]=255;
 });
 if(key==='paper')return stageTexture(c,'cassette-paper-v2',512,160,(d,i,x,y)=>{
  const v=(stageNoise(x*6,y*155,321)-.5)*27+(stageNoise(x*96,y*90,322)-.5)*10;
  d[i]=192+v;d[i+1]=157+v;d[i+2]=122+v*.8;d[i+3]=255;
 });
 return stageTexture(c,'cassette-brushed-v2',768,320,(d,i,x,y)=>{
  const v=(stageNoise(x*3,y*310,331)-.5)*65+(stageNoise(x*26,y*190,332)-.5)*19+(stageHash(0,Math.floor(y*320),333)-.5)*16;
  d[i]=192+v;d[i+1]=171+v;d[i+2]=147+v;d[i+3]=255;
 });
}
function cassetteShadow(c,x,y,rx,ry,alpha=.8){
 c.save();c.translate(x,y);c.scale(1,ry/rx);glow(c,0,0,rx,'rgba(7,4,9,'+alpha+')');c.restore();
}
export function cassetteWindowTip(height){return Math.min(Math.max(0,height),.65+.65*clamp(height/5));}
function cassetteWindow(c,w,h,s,t){
 const {x,y,width:a,height:b}=cassetteWindowLayout(w,h),u=Math.min(w,h);
 c.save();c.beginPath();c.rect(x,y,a,b);c.clip();
 rect(c,x,y,a,b,grad(c,x,y,x+a,y+b,[[0,'#7235b7'],[.44,'#d83d99'],[.77,'#f57987'],[1,'#fdac74']]));
 for(let i=0;i<9;i++){const yy=y+b*(.08+i*.083),xx=x+a*(.12+.09*rnd(300+i));atmospheric(c,xx,yy,a*.31,'#ec67c23d',.35,.11);}
 c.save();c.translate(x,y);city(c,a,b,b*.87,s);c.restore();
 // Distant palms, behind the window mullions. No palm crosses the room.
 for(const [px,scale,seed] of [[.14,.63,2],[.37,.84,4],[.68,.61,7],[.91,.88,9]]){
  c.save();c.translate(x+a*px,y+b*.86);c.scale(scale*b/245,scale*b/245);c.globalAlpha=.83;
  c.beginPath();c.moveTo(-8,0);c.quadraticCurveTo(8,-105,24,-170);c.lineTo(32,-170);c.quadraticCurveTo(14,-90,4,0);c.fillStyle='#130e22';c.fill();c.translate(28,-170);
  for(let j=0;j<8;j++){c.save();c.rotate(-2.85+j*.63);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(40,-27,91,6);c.quadraticCurveTo(50,-3,0,0);c.fill();for(let k=0;k<9;k++){const xx=9+k*8;poly(c,[[xx,-5],[xx+8,-16],[xx+5,2]],'#130e22');}c.restore();}
  c.restore();
 }
 const bars=cassetteWindowSpectrum(s,w,h);
 c.save();c.shadowColor='#ffd96e';c.shadowBlur=u*.005;
 for(const p of bars)if(p.height>0){rect(c,p.x,p.y,p.width,p.height,'#ffbc54');rect(c,p.x,p.y,p.width,cassetteWindowTip(p.height),'#fff4c8');}
 c.restore();
 for(let i=0;i<7;i++){const yy=y+i*b/7;rect(c,x,yy,a,u*.004,'#170f23');line(c,[[x,yy+u*.004],[x+a,yy+u*.004]],'#ef8da838',.8);}
 rect(c,x+a*.47,y,a*.035,b,grad(c,x+a*.47,y,x+a*.505,y,[[0,'#3c2636'],[.3,'#100c16'],[1,'#080911']]));
 c.restore();
 rect(c,x-u*.018,y,a+u*.018,u*.011,'#221c26');rect(c,x-u*.018,y,u*.018,b,'#201922');
 rect(c,x-u*.02,y+b,a+u*.02,u*.025,grad(c,x,y+b,x,y+b+u*.025,[[0,'#50363d'],[.3,'#211823'],[1,'#080911']]));
}
function cassettePoster(c,w,h){
 const x=w*.215,y=h*.009,a=w*.194,b=h*.20,u=Math.min(w,h);
 c.save();c.shadowColor='#07040a';c.shadowBlur=u*.018;rounded(c,x,y,a,b,2,'#43272c');c.restore();
 rounded(c,x+u*.004,y+u*.004,a-u*.008,b-u*.008,2,'#b57565','#6a4247');
 rect(c,x+a*.041,y+b*.055,a*.918,b*.89,grad(c,x,y,x,y+b,[[0,'#331d31'],[.48,'#9e4244'],[1,'#251b33']]));
 c.save();c.beginPath();c.rect(x+a*.05,y+b*.06,a*.90,b*.87);c.clip();
 atmospheric(c,x+a*.5,y+b*.38,a*.43,'#ff785c99',.8,.85);
 for(let j=0;j<6;j++){const px=x+a*(.18+j*.12),yy=y+b*.78,r=b*(.24+.09*rnd(452+j));line(c,[[px,yy],[px+r*.12,yy-r]],'#352332',Math.max(1,b*.026));
  for(let k=0;k<7;k++){const z=-Math.PI+k*Math.PI/3;line(c,[[px+r*.12,yy-r],[px+r*.12+Math.cos(z)*r*.40,yy-r+Math.sin(z)*r*.35]],'#352332',Math.max(1,b*.025));}}
 c.restore();
}
export function cassetteWaxVolume(phase,bass){const q=clamp(phase),v=clamp(bass||0),neck=Math.sin(Math.PI*q)**2;return {rx:1+.16*v*neck,ry:1-.18*v*neck,tail:.32+.35*neck,alpha:neck*(.34+.30*v)};}
function cassetteWaxVolumeInk(c,w,phase,bass){const p=cassetteWaxVolume(phase,bass);if(p.alpha<=0)return;c.save();c.globalAlpha*=p.alpha;c.scale(p.rx,p.ry);c.fillStyle='#ffbd68';c.beginPath();c.moveTo(-w*.067,0);c.bezierCurveTo(-w*.075,w*.085,-w*.025,w*p.tail*.18,0,w*p.tail*.24);c.bezierCurveTo(w*.045,w*p.tail*.18,w*.075,w*.045,w*.067,0);c.closePath();c.fill();c.restore();}
function cassetteLamp(c,q,s,t){
 const {x,y,h,w}=q,light=.62+.38*clamp(Math.max(s.energy||0,s.bass||0));
 atmospheric(c,x,y-h*.52,h*.77,'#ff534a9c',light,.95);
 const L=x-w*.61,R=x+w*.61,T=y-h;
 poly(c,[[L,y],[x-w*.29,T],[x+w*.29,T],[R,y]],grad(c,L,T,R,y,[[0,'#612334'],[.22,'#f24c65'],[.52,'#ed5470'],[.83,'#b12349'],[1,'#631b3b']]));
 c.save();c.beginPath();c.moveTo(L+w*.07,y-h*.04);c.lineTo(x-w*.24,T+h*.04);c.lineTo(x+w*.24,T+h*.04);c.lineTo(R-w*.07,y-h*.04);c.closePath();c.clip();
 glow(c,x,y-h*.07,w*.83,'#ffe29f');
 for(let i=0;i<3;i++){
  const phase=((t*.095+i*.32)%1+1)%1,fade=Math.sin(Math.PI*phase)**.6,yy=y-h*(.13+.78*phase),xx=x+Math.sin(t*.4+i*2)*w*.10;
  c.save();c.globalAlpha=fade*(.70+.30*light);c.translate(xx,yy);c.scale(.75,1.1);
  glow(c,0,0,w*.29,'#ffcf85');cassetteWaxVolumeInk(c,w,phase,s.bass);circle(c,0,0,w*.105,'#ffc77dc0');const highlight=cassetteWaxHighlight(s.bass,fade);if(highlight>0){c.globalAlpha*=highlight;circle(c,-w*.025,-w*.032,w*.044,'#fff0b8');}const core=cassetteWaxCore(s.bass,fade);if(core.alpha>0){c.globalAlpha=fade*(.70+.30*light)*core.alpha;circle(c,-w*.012,-w*.015,w*core.radius,'#fff7d4');}c.restore();
 }
 line(c,[[x-w*.22,T+h*.05],[L+w*.10,y-h*.045]],'#ffd3c76b',Math.max(1,w*.045));c.restore();
 rounded(c,L-w*.04,y-h*.025,w*1.30,h*.095,3,grad(c,x,y-h*.025,x,y+h*.07,[[0,'#80545b'],[.3,'#2e232d'],[1,'#15121e']]));
 cassetteShadow(c,x,y+h*.075,w*.85,w*.18,.85);
}
function cassetteBook(c,x,y,w,h,depth,color){
 const dx=depth*.53,dy=-depth*.34;
 cassetteShadow(c,x+w*.53,y+h,w*.57,h*.30,.66);
 poly(c,[[x,y],[x+dx,y+dy],[x+w+dx,y+dy],[x+w,y]],grad(c,x,y+dy,x+w,y,[[0,color],[.40,'#866b65'],[1,'#24202e']]));
 poly(c,[[x+w,y],[x+w+dx,y+dy],[x+w+dx,y+h+dy],[x+w,y+h]],grad(c,x+w,y,x+w+dx,y,[[0,'#5c4545'],[1,'#1e1b27']]));
 rounded(c,x,y,w,h,2,'#211923','#4e3543');
 c.save();c.beginPath();c.rect(x+w*.017,y+h*.10,w*.965,h*.79);c.clip();c.drawImage(cassetteMaterial(c,'paper'),x,y,w,h);
 rect(c,x,y,w,h,grad(c,x,y,x+w,y+h,[[0,'#f8c58d46'],[.45,'transparent'],[1,'#25202d75']]));c.restore();
 line(c,[[x,y+h*.045],[x+w,y+h*.045],[x+w+dx,y+h*.045+dy]],color,Math.max(1,h*.09));
 line(c,[[x,y+h*.95],[x+w,y+h*.95],[x+w+dx,y+h*.95+dy]],color,Math.max(1,h*.09));
}
function cassetteBooks(c,q){
 for(let j=2;j>=0;j--){const xx=q.x+(j%2)*q.w*.035,yy=q.y+j*q.h*1.07;cassetteBook(c,xx,yy,q.w*(1-.028*j),q.h,q.w*.20,['#69505c','#583b4b','#493b49'][j]);}
}
function cassetteCube(c,q){
 const {x,y,size:z}=q,a=z*.18,b=z*.13,colors=['#267ac9','#e4c14d','#b94435','#3f9355','#ded6ca','#1e5d99'];
 cassetteShadow(c,x+z*.56,y+z,z*.75,z*.16,.85);
 poly(c,[[x,y],[x+a,y-b],[x+z+a,y-b],[x+z,y]],'#83a6bb');poly(c,[[x+z,y],[x+z+a,y-b],[x+z+a,y+z-b],[x+z,y+z]],'#1b3a4a');
 for(let i=0;i<3;i++)for(let j=0;j<3;j++){
  const p=x+i*z/3,r=y+j*z/3;rounded(c,p+z*.013,r+z*.013,z*.307,z*.307,z*.014,grad(c,p,r,p+z*.3,r+z*.3,[[0,colors[(i*3+j*2)%6]],[1,'#29404c']]),'#17222a');
  const f=i/3,g=j/3;poly(c,[[x+z*f+a*g,y-b*g],[x+z*(f+.31)+a*g,y-b*g],[x+z*(f+.31)+a*(g+.31),y-b*(g+.31)],[x+z*f+a*(g+.31),y-b*(g+.31)]],colors[(i+j+4)%6]);}
}
export function cassetteMirrorFacets(r,phase){
 const faces=[],rows=15,cols=24,view=0.05;
 const project=(lat,lon)=>[r*Math.cos(lat)*Math.sin(lon),r*Math.sin(lat),Math.cos(lat)*Math.cos(lon)];
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const a=-Math.PI/2+j*Math.PI/rows,b=-Math.PI/2+(j+1)*Math.PI/rows,l=-Math.PI/2+i*Math.PI/cols,rr=-Math.PI/2+(i+1)*Math.PI/cols;
  const lat=(a+b)/2,lon=(l+rr)/2,normal=[Math.cos(lat)*Math.sin(lon),Math.sin(lat),Math.cos(lat)*Math.cos(lon)];
  const pts=[project(a,l),project(a,rr),project(b,rr),project(b,l)].map(p=>[p[0]*(1-view+view*p[2]),p[1]*(1-view+view*p[2])]);
  const az=lon+phase*.11,lit=Math.pow(Math.max(0,Math.cos(az+1.1)*Math.cos(lat+.22)),18),cool=Math.pow(Math.max(0,Math.cos(az-1.0)*Math.cos(lat+.1)),23);
  const stripe=Math.pow(Math.max(0,Math.cos(az*3.8+lat*.8)),24)*Math.pow(Math.max(0,Math.cos(lat+.15)),8);
  faces.push({pts,lit,cool,stripe,depth:normal[2],row:j,col:i});
 }
 return faces;
}
function cassetteGlobe(c,q,s,t){
 const {x,y,r}=q;
 circle(c,x,y,r,grad(c,x-r,y-r,x+r,y+r,[[0,'#432e39'],[.42,'#10111a'],[.82,'#342534'],[1,'#080911']]),'#6b4f59',1.5);
 const e=clamp(s.energy||0),hi=clamp(s.high||0);
 c.save();c.translate(x,y);c.beginPath();c.arc(0,0,r*.99,0,TAU);c.clip();
 for(const tile of cassetteMirrorFacets(r,t)){
  const {lit,cool,stripe,depth,pts,row,col}=tile,glint=stripe*(.45+.35*hi+.32*cassetteGlobeTileDrive(s,row,col)),shade=.30+.70*depth;
  const seed=stageHash(col,row,421),base=12+seed*19;
  const R=(base+lit*205+cool*98+glint*188)*shade,G=(base+lit*142+cool*135+glint*170)*shade,B=(base+lit*69+cool*220+glint*190)*shade;
  poly(c,pts,'rgb('+Math.min(255,Math.round(R))+','+Math.min(255,Math.round(G))+','+Math.min(255,Math.round(B))+')');
  line(c,[pts[0],pts[1],pts[2]],'rgba(9,8,16,.58)',Math.max(.55,r*.008));
 }
 c.restore();
 atmospheric(c,x-r*.38,y-r*.22,r*.48,'#ffc99e35',.45+.35*e,.82);
}
function cassettePlayerArt(c,g,s,t,m){
 const {bw:w,bh:h,dx,dy}=g;
 c.save();try{
 poly(c,[[0,0],[dx,-dy],[w+dx,-dy],[w,0]],grad(c,0,-dy,w,0,[[0,'#ebd0ad'],[.55,'#a48168'],[1,'#4d5368']]));
 poly(c,[[w,0],[w+dx,-dy],[w+dx,h-dy],[w,h]],grad(c,w,0,w+dx,h,[[0,'#7b4832'],[.35,'#322a2e'],[.85,'#1d283b'],[1,'#597ba3']]));
 rounded(c,-1,0,w+2,h,Math.max(3,h*.018),'#382a26','#30222a');
 c.save();c.beginPath();c.roundRect(0,0,w,h,h*.017);c.clip();c.drawImage(cassetteMaterial(c,'metal'),0,0,w,h);
 rect(c,0,0,w,h,grad(c,0,0,w,h,[[0,'#fff6d9ed'],[.23,'#f3bd7e59'],[.56,'#482c202b'],[1,'#271e2db0']]));
 rect(c,0,0,w,h,grad(c,0,0,0,h,[[0,'#fff2da42'],[.22,'transparent'],[.61,'#281a1824'],[1,'#16121b88']]));
 rect(c,w*.98,0,w*.02,h,grad(c,w*.98,0,w,0,[[0,'#ad6038'],[1,'#341c22']]));
 rect(c,0,h*.72,w,h*.28,grad(c,0,h*.72,0,h,[[0,'transparent'],[1,'#251a1c90']]));
 rect(c,w*.97,0,w*.03,h,grad(c,w*.97,0,w,0,[[0,'#33202630'],[1,'#7d342c']]));
 c.restore();
 line(c,[[w*.015,h*.018],[w*.985,h*.018]],'#fff2d0bb',Math.max(1,h*.007));
 line(c,[[w*.015,h*.985],[w*.985,h*.985]],'#2e2029',Math.max(1,h*.009));
 for(let k=0;k<6;k++){let bx=w*(.21+k*.113),by=-h*.065,ww=w*(k===5?.077:.098),hh=h*(k===5?.039:.063);rounded(c,bx,by,ww,hh,2,grad(c,bx,by,bx,by+hh,[[0,k===0?'#b48965':'#ded0b5'],[.4,'#897a6e'],[1,'#352b2d']]),'#34272d');line(c,[[bx+1,by+1],[bx+ww-1,by+1]],'#eee1ca9c',.8);}
 // Engraved artist name, physically bounded to the metal fascia.
 styledCaption(c,m,'artist',{x:w*.50,y:h*.17,w:w*.91,h:h*.22,size:w*.112},[{font:'Arial, sans-serif',weight:'500',italic:true,dx:1.2,dy:1.4,color:'#6c493d'},{font:'Arial, sans-serif',weight:'500',italic:true,dy:-1,color:'#fff3dc'},{font:'Arial, sans-serif',weight:'500',italic:true,dy:.25,color:g.social?'#674b3c':'#785347'}]);
 const tx=w*.09,ty=h*.35,tw=w*.84,th=h*.60;
 rounded(c,tx-2,ty-2,tw+4,th+4,h*.017,'#4d3b32','#bda58a');
 rounded(c,tx,ty,tw,th,h*.015,'#141219','#3a2c27');
 rounded(c,tx+tw*.04,ty+th*.045,tw*.92,th*.90,3,grad(c,tx,ty,tx+tw,ty+th,[[0,'#b49a7c'],[.36,'#8b7867'],[1,'#493d36']]));
 const ix=tx+tw*.075,iy=ty+th*.04,iw=tw*.85,ih=th*.65;
 rounded(c,ix,iy,iw,ih,2,'#c8a67d','#51443a');c.save();c.beginPath();c.rect(ix+2,iy+2,iw-4,ih-4);c.clip();c.drawImage(cassetteMaterial(c,'paper'),ix,iy,iw,ih);c.restore();
 for(let j=0;j<5;j++)line(c,[[ix+iw*.04,iy+ih*(.12+j*.12)],[ix+iw*.96,iy+ih*(.12+j*.12)]],'#70503c40',.6);
 styledCaption(c,m,'track',{x:ix+iw*.50,y:iy+ih*.235,w:iw*.90,h:ih*.24,size:iw*.07},[{font:'Bad Script, Segoe Script, Georgia, serif',italic:true,weight:g.social?'600':'400',color:g.social?'#30241b':'#514234'}]);
 const rx=ix+iw*.12,ry=iy+ih*.37,rw=iw*.76,rh=ih*.40;
 rounded(c,rx,ry,rw,rh,2,'#241e1b','#8d7156');
 rect(c,rx+rw*.40,ry+rh*.08,rw*.20,rh*.84,grad(c,rx,ry,rx+rw,ry,[[0,'#211b18'],[.5,'#71604a'],[1,'#201a17']]));
 tapeRibbon(c,rx+rw*.16,rx+rw*.84,ry+rh*.50,rh*.43,s);
 for(const j of [-1,1]){const xx=rx+rw*(j<0?.16:.84),yy=ry+rh*.50;circle(c,xx,yy,rh*.48,'#100e11','#c1ad90',1.15);cassetteTransportReel(c,xx,yy,rh*.43,t,j<0?0:1,s);}
 rect(c,ix,iy+ih*.79,iw,ih*.21,grad(c,ix,iy+ih*.79,ix,iy+ih,[[0,'#cb5034'],[.55,'#a93826'],[1,'#722c24']]));
 poly(c,[[tx+tw*.27,ty+th*.74],[tx+tw*.76,ty+th*.74],[tx+tw*.82,ty+th*.96],[tx+tw*.20,ty+th*.96]],grad(c,tx,ty+th*.74,tx,ty+th*.96,[[0,'#887d71'],[1,'#50483f']]));
 for(const px of [.17,.30,.55,.68,.83])circle(c,tx+tw*px,ty+th*.79,th*.025,'#302721','#a89987',.85);
 for(const px of [.12,.88])rounded(c,tx+tw*px,ty+th*.83,tw*.035,th*.085,2,'#29251f','#81705e');
 for(const xx of [tx+tw*.07,tx+tw*.93])for(const yy of [ty+th*.09,ty+th*.88])screw(c,xx,yy,th*.024);
 glassSheen(c,tx+tw*.035,ty+th*.04,tw*.93,th*.90,.11);
 // Side control wheel and headphone socket physically attach to the case.
 rounded(c,w+dx*.10,h*.13,dx*.73,h*.22,3,grad(c,w,h*.13,w+dx,h*.13,[[0,'#16151b'],[.45,'#51545c'],[1,'#090c17']]),'#111019');
 for(let k=0;k<12;k++)line(c,[[w+dx*.15,h*(.145+k*.016)],[w+dx*.76,h*(.145+k*.016)]],'#88867b74',.65);
 rounded(c,w+dx*.10,h*.43,dx*.69,h*.48,3,'#251d23','#677083');
 rect(c,w+dx*.25,h*.47,dx*.21,h*.39,grad(c,w,h,w+dx,h,[[0,'#1c161a'],[1,'#799cc2']]));
 rounded(c,w+dx*.77,h*.145,w*.15,h*.059,3,grad(c,w,h*.145,w,h*.204,[[0,'#9a9c91'],[.25,'#24242c'],[1,'#10131d']]),'#10111b');
 for(let k=1;k<7;k++)line(c,[[w+dx*.77+w*.15*k/7,h*.15],[w+dx*.77+w*.15*k/7,h*.20]],'#727d8680',.6);
 }finally{c.restore();}
}

export function cassetteProjectionPlan(g,density,rw,rh,pad,top){
 const {bw:w,bh:h,taper}=g,ref=rh/2,step=Math.max(1,Math.floor(4*.40*w*density*h/(Math.max(taper,1e-9)*rh)));
 const x0=clamp(pad*density,0,rw),x1=clamp((pad+w)*density,0,rw),cuts=[0,x0,x1,rw],project=[];
 const yAt=(px,py)=>(cassetteProject(g,px/density-pad,top+py/density)[1]-g.y-top)*density;
 for(let j=0;j<3;j++){
  const begin=cuts[j],end=cuts[j+1];if(end<=begin)continue;
  const nParts=j===1?Math.ceil((end-begin)/step):1;
  for(let i=0;i<nParts;i++){
   const px=begin+(end-begin)*i/nParts,right=begin+(end-begin)*(i+1)/nParts,n=right-px,mid=(px+right)/2;
   const scale=1+taper/h*clamp((mid/density-pad)/w),slope=(yAt(right,ref)-yAt(px,ref))/n;
   const offset=yAt(mid,ref)-scale*ref-slope*mid;
   project.push({px,n,scale,slope,offset});
  }
 }
 const reflect=[];
 for(let j=0;j<3;j++){
  const px=cuts[j],right=cuts[j+1],n=right-px;if(n<=0)continue;
  const contact=p=>cassetteProject(g,p/density-pad,h)[1],a=contact(px),b=contact(right);
  const start=(a-g.y-h)*density,end=(b-g.y-h)*density;
  const slope=(end-start)/n,intercept=start+.64*(a-g.y-top)*density-1.64*slope*px;
  reflect.push({px,n,start,end,slope:1.64*slope,offset:intercept});
 }
 return {project,reflect};
}
let cassetteFaceSurface=null,cassetteProjectedSurface=null,cassetteReflectionSurface=null;
export function cassetteBaseDensity(tr){return Math.max(Math.hypot(tr.a,tr.b),Math.hypot(tr.c,tr.d));}
function cassettePlayer(c,g,s,t,m,baseDensity){
 const {x,y,bw:w,bh:h,dx,tilt,taper}=g,pad=h*.095,right=w+dx+w*.16+pad,top=-pad,bottom=h+tilt+taper+pad;
 const density=Math.max(.65,Math.min(2,baseDensity));
 const rw=Math.ceil((right+pad)*density),rh=Math.ceil((bottom-top)*density);
 function get(a){return a&&a.width===rw&&a.height===rh?a:stageCanvas(c,rw,rh);}
 cassetteFaceSurface=get(cassetteFaceSurface);cassetteProjectedSurface=get(cassetteProjectedSurface);
 const reflectionHeight=Math.ceil(h*.48*density);
 if(!cassetteReflectionSurface||cassetteReflectionSurface.width!==rw||cassetteReflectionSurface.height!==reflectionHeight)cassetteReflectionSurface=stageCanvas(c,rw,reflectionHeight);
 const face=cassetteFaceSurface,projected=cassetteProjectedSurface,fg=face.getContext('2d'),pg=projected.getContext('2d'),rg=cassetteReflectionSurface.getContext('2d');
 const plan=cassetteProjectionPlan(g,density,rw,rh,pad,top);
 fg.save();try{fg.setTransform(1,0,0,1,0,0);fg.clearRect(0,0,rw,rh);fg.setTransform(density,0,0,density,pad*density,-top*density);cassettePlayerArt(fg,g,s,t,m);}finally{fg.restore();}
 pg.save();try{
  pg.setTransform(1,0,0,1,0,0);pg.clearRect(0,0,rw,rh);
  // Affine shear follows the continuous sloping edge; adaptive strip
  // width bounds the remaining bilinear error to 0.4 working pixels.
  for(const p of plan.project){
   pg.setTransform(1,p.slope,0,p.scale,0,p.offset);
   pg.drawImage(face,p.px,0,p.n,rh,p.px,0,p.n,rh);
  }
 }finally{pg.restore();}
 const base=cassetteProject(g,w*.5,h)[1];
 // Same current image, inverted at the actual support plane with isolated
 // distance fade. The foreground is never rendered twice.
 rg.save();try{
  rg.setTransform(1,0,0,1,0,0);rg.clearRect(0,0,rw,reflectionHeight);
  // The support is piecewise linear: three affine reflections are
  // exact at every horizontal coordinate, rather than hundreds of snapshots.
  for(const p of plan.reflect){
   rg.save();try{
    rg.setTransform(1,0,0,1,0,0);
    rg.beginPath();rg.moveTo(p.px,p.start);rg.lineTo(p.px+p.n,p.end);rg.lineTo(p.px+p.n,reflectionHeight);rg.lineTo(p.px,reflectionHeight);rg.closePath();rg.clip();
    rg.setTransform(1,p.slope,0,-.64,0,p.offset);
    rg.drawImage(projected,p.px,0,p.n,rh,p.px,0,p.n,rh);
   }finally{rg.restore();}
  }
  rg.setTransform(1,0,0,1,0,0);rg.globalCompositeOperation='destination-in';
  rect(rg,0,0,rw,reflectionHeight,grad(rg,0,0,0,reflectionHeight,[[0,'#ffffffa6'],[.25,'#ffffff85'],[.55,'#ffffff38'],[1,'#ffffff00']]));
 }finally{rg.restore();}
 c.save();try{
  // The reflection stays on the desk below the physical support edge.
  const edge=[-pad,0,w,right].map(px=>cassetteProject(g,px,h));
  c.beginPath();c.moveTo(...edge[0]);for(const point of edge.slice(1))c.lineTo(...point);
  c.lineTo(edge.at(-1)[0],y+h+reflectionHeight/density);c.lineTo(edge[0][0],y+h+reflectionHeight/density);c.closePath();c.clip();
  c.globalAlpha=.45;c.filter='blur('+Math.max(1,w*.004)+'px)';
  c.drawImage(cassetteReflectionSurface,x-pad,y+h,rw/density,reflectionHeight/density);
 }finally{c.restore();}
 cassetteShadow(c,x+w*.54,base+h*.035,w*.68,h*.10,.90);
 c.drawImage(projected,x-pad,y+top,rw/density,rh/density);
}

// A single projected headset: both acoustic faces point toward each other.
export function cassetteHeadphoneGeometry(q){
 const {x,y,r}=q,centers=[[-1.14,.36],[1.13,-.08]],dx=centers[1][0]-centers[0][0],dy=centers[1][1]-centers[0][1],len=Math.hypot(dx,dy);
 const ux=dx/len,uy=dy/len;
 const cups=centers.map(([cx,cy],i)=>{
  const sign=i===0?1:-1,n=[ux*sign,uy*sign],at=d=>[cx+n[0]*d,cy+n[1]*d];
  const outer=at(-.27),inner=at(.30),hinge=[outer[0],outer[1]-.61];
  // Camera sees the left outer cover and the right inward-facing earpad.
  return {center:[cx,cy],normal:n,outer,inner,hinge,visible:i===0?'outer':'inner',rx:i===0?.43:.49,ry:.72,angle:.13};
 });
 const a=cups[0],port=[a.outer[0]+.14,a.outer[1]+.62];
 return {cups,port,cable:[x+port[0]*r,y+port[1]*r],band:[cups[0].hinge,[-1.52,-1.66],[.67,-2.02],cups[1].hinge]};
}
function cassetteHeadphones(c,q,s){
 const {x,y,r}=q,levels=cassetteHeadphoneLevels(s),pose=cassetteHeadphoneGeometry(q);
 // Independent soft contact shadows below the cups, on the same desktop.
 for(const cup of pose.cups)cassetteShadow(c,x+cup.center[0]*r,y+(cup.center[1]+.73)*r,r*.77,r*.22,.90);
 cassetteShadow(c,x,y+r*.78,r*1.74,r*.38,.42);
 c.save();try{
 c.translate(x,y);c.scale(r,r);
 const [a,b,d,z]=pose.band;
 const bandPath=()=>{c.beginPath();c.moveTo(...a);c.bezierCurveTo(...b,...d,...z);};
 c.lineCap='round';c.lineJoin='round';
 // Layered spring-steel arch, dark padded underside, warm edge highlight.
 bandPath();c.strokeStyle='#10111b';c.lineWidth=.224;c.stroke();
 bandPath();c.strokeStyle=grad(c,-1.45,-1.6,1.45,-.35,[[0,'#573941'],[.23,'#be8e77'],[.40,'#ffe2b7'],[.57,'#9d7567'],[.77,'#4d4957'],[1,'#27364d']]);c.lineWidth=.127;c.stroke();
 bandPath();c.strokeStyle='#30242c';c.lineWidth=.057;c.stroke();
 c.beginPath();c.moveTo(a[0]+.055,a[1]-.05);c.bezierCurveTo(-1.43,-1.71,.69,-1.99,z[0]+.04,z[1]-.055);c.strokeStyle='#f8d2a9b8';c.lineWidth=.021;c.stroke();
 const oval=(p,rx,ry,angle,fill,stroke=null,lw=.018)=>{
  c.beginPath();c.ellipse(p[0],p[1],rx,ry,angle,0,TAU);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke();}
 };
 for(let i=0;i<2;i++){
  const cup=pose.cups[i],{center,normal,outer,inner,hinge,rx,ry,angle}=cup,at=d=>[center[0]+normal[0]*d,center[1]+normal[1]*d],v=levels[i];
  const metal=grad(c,center[0]-.6,center[1]-.8,center[0]+.6,center[1]+.8,[[0,'#b6a396'],[.16,'#55444a'],[.40,'#141721'],[.76,'#272a38'],[1,'#090e19']]);
  // Hinged extension joins the outer shell rather than the foam.
  c.beginPath();c.moveTo(...hinge);c.quadraticCurveTo(hinge[0]-normal[0]*.12,hinge[1]+.19,outer[0]-normal[0]*.11,outer[1]-.19);c.strokeStyle='#11131b';c.lineWidth=.155;c.stroke();
  c.strokeStyle=grad(c,hinge[0]-.1,hinge[1],outer[0]+.1,outer[1],[[0,'#d6a783'],[.35,'#80716e'],[1,'#252a36']]);c.lineWidth=.079;c.stroke();
  // Draw the actual cylindrical housing and cushion in camera-depth order.
  for(let j=0;j<=24;j++){
   const u=j/24,d=i===0?.36-u*.70:-.34+u*.70,p=at(d),pad=d>.035;
   const taper=pad?1-.045*Math.abs(d-.19)/.17:1-.065*Math.abs(d+.14)/.20;
   const col=pad?grad(c,p[0]-.5,p[1]-.7,p[0]+.5,p[1]+.7,[[0,'#ffc27d'],[.25,'#d88735'],[.60,'#a44f1c'],[1,'#4e2418']]):metal;
   oval(p,rx*taper,ry*taper,angle,col);
  }
  // A narrow seam where the replaceable earpad meets the rigid shell.
  oval(at(.043),rx*.99,ry*.99,angle,null,'#2b2228b0',.021);
  if(cup.visible==='outer'){
   const face=at(-.34);
   oval(face,rx*.91,ry*.94,angle,metal,'#c4a88b',.026);
   oval(face,rx*.76,ry*.80,angle,grad(c,face[0]-.35,face[1]-.55,face[0]+.32,face[1]+.6,[[0,'#54515a'],[.28,'#272631'],[.69,'#171a24'],[1,'#0b101b']]),'#10131c',.018);
   // Fine concentric stamped rings and a small pivot disk, not a fake speaker.
   for(let j=1;j<=4;j++)oval(face,rx*(.29+j*.085),ry*(.29+j*.088),angle,null,'#d2ad8c21',.009);
   oval(face,rx*.20,ry*.20,angle,'#32303a','#807569',.017);
   const pivot=[outer[0]-.015,outer[1]-.34];oval(pivot,.080,.091,angle,'#1b1e29','#938177',.018);
  }else{
   const face=at(.36);
   // Real annular cushion, textured only on its visible upholstered surface.
   c.save();c.beginPath();c.ellipse(face[0],face[1],rx*.98,ry*.99,angle,0,TAU);c.clip();
   c.drawImage(cassetteMaterial(c,'foam'),face[0]-rx*1.20,face[1]-ry*1.10,rx*2.4,ry*2.2);
   rect(c,face[0]-rx*1.25,face[1]-ry*1.15,rx*2.5,ry*2.3,grad(c,face[0]-.5,face[1]-.7,face[0]+.5,face[1]+.8,[[0,'#ffe0a86a'],[.30,'transparent'],[.68,'#54291d30'],[1,'#251422bf']]));
   c.restore();
   const recess=[face[0]+.037,face[1]-.008];
   oval(recess,rx*.65,ry*.69,angle,'#572a1b','#f6a95899',.019);
   oval(recess,rx*.51,ry*.57,angle,grad(c,recess[0]-.3,recess[1]-.38,recess[0]+.3,recess[1]+.38,[[0,'#12101a'],[.38,'#2b2630'],[.78,'#17131c'],[1,'#080b13']]),'#2e1718',.026);
   // Recessed acoustic mesh, restrained and physically inside the pad.
   c.save();c.beginPath();c.ellipse(recess[0],recess[1],rx*.48,ry*.54,angle,0,TAU);c.clip();
   for(let row=-6;row<=6;row++)for(let col=-4;col<=4;col++){const xx=recess[0]+col*.043,yy=recess[1]+row*.055;oval([xx,yy],.006,.007,0,'#a69b9b35');}c.restore();
   c.beginPath();c.ellipse(face[0],face[1],rx*.94,ry*.95,angle,Math.PI*1.02,Math.PI*1.55);c.strokeStyle='rgba(255,201,135,'+(.32+.26*v)+')';c.lineWidth=.024;c.stroke();
  }
  // Local warm/cool rim lights respond to the same two spectral groups;
  // they never rotate, deform or flip the physical earcup.
  const face=i===0?at(-.34):at(.36);
  c.beginPath();c.ellipse(face[0],face[1],rx*.97,ry*.96,angle,-2.65,-1.15);c.strokeStyle='rgba(255,220,174,'+(.44+.32*v)+')';c.lineWidth=.019;c.stroke();
  c.beginPath();c.ellipse(face[0],face[1],rx*.98,ry*.95,angle,.15,1.25);c.strokeStyle='rgba(111,156,235,'+(.27+.25*v)+')';c.lineWidth=.015;c.stroke();
 }
 // Molded strain relief follows the physical cable exit, not an arbitrary point.
 const p=pose.port;
 c.beginPath();c.moveTo(p[0]-.035,p[1]-.13);c.quadraticCurveTo(p[0]-.02,p[1]-.045,p[0],p[1]);c.strokeStyle='#11131e';c.lineWidth=.088;c.stroke();
 c.strokeStyle='#9a8b82';c.lineWidth=.019;c.stroke();
 }finally{c.restore();}
 return pose;
}
function cassetteGlasses(c,q){
 const {x,y,r}=q;cassetteShadow(c,x,y+r*.3,r*2.6,r*.43,.68);
 c.save();c.translate(x,y);c.rotate(.10);
 for(const j of [-1,1]){const xx=j*r*1.12;c.beginPath();c.moveTo(xx-r,-r*.43);c.bezierCurveTo(xx-r*.92,-r*.73,xx+r*.74,-r*.66,xx+r,-r*.35);c.bezierCurveTo(xx+r*.83,r*.65,xx-r*.52,r*.91,xx-r*.91,r*.30);c.closePath();c.fillStyle=grad(c,xx-r,-r,xx+r,r,[[0,'#2b2832'],[.42,'#111622'],[1,'#342b3e']]);c.fill();c.strokeStyle='#d4c0a2';c.lineWidth=r*.045;c.stroke();
 line(c,[[xx-r*.7,-r*.37],[xx+r*.35,-r*.47]],'#d3d6d34f',Math.max(1,r*.023));}
 c.beginPath();c.moveTo(-r*.18,-r*.12);c.quadraticCurveTo(0,-r*.33,r*.18,-r*.12);c.strokeStyle='#d8bfa1';c.lineWidth=r*.045;c.stroke();
 line(c,[[r*2,-r*.35],[r*2.8,-r*.63]],'#9c8d86',r*.045);c.restore();
}
// Independently generated transparent props, packed offline in one local WebP.
// Animated text, tape reels, lava, spectrum and cable are still rendered live.
export const CASSETTE_ART='cassette-art.webp';
export const CASSETTE_SPRITES=Object.freeze({
 headphones:[0,0,420,397],lamp:[430,0,180,282],poster:[620,0,338,180],
 window:[620,190,430,181],cube:[430,300,175,180],books:[620,385,253,190],
 glasses:[0,410,410,128],player:[0,555,620,513]
});
export function cassetteSpriteLayout(w,h){
 const q=cassetteDeskLayout(w,h),g=q.shell,z=q.headphones,l=q.lamp,v=q.glasses,k=q.cube,win=cassetteWindowLayout(w,h);
 const box=(x,y,w,h)=>({x,y,w,h});
 const book=b=>box(b.x,b.y,b.w*1.18,b.h*3.14);
 const player=box(g.x,g.y-g.bh*.075,g.bw+g.dx,g.bh*(1.075)+g.tilt+g.taper);
 return {window:box(win.x,win.y,win.width,win.height),poster:box(w*.215,h*.009,w*.194,h*.20),
 lamp:box(l.x-l.w*.61,l.y-l.h,l.w*1.22,l.h*1.07),left:book(q.left),right:book(q.right),
 cube:box(k.x-k.size*.5,k.y-k.size*.50,k.size,k.size),
 headphones:box(z.x-z.r*2.02,z.y-z.r*1.74,z.r*4.02,z.r*2.90),
 glasses:box(v.x-v.r*2.26,v.y-v.r*.66,v.r*4.52,v.r*1.45),player};
}
function cassetteSprite(c,atlas,key,b){
 const r=CASSETTE_SPRITES[key];c.drawImage(atlas,...r,b.x,b.y,b.w,b.h);
}
export function cassetteWindowReflections(s,w,h){const q=cassetteWindowLayout(w,h),bands=spectrumLevels(s,{curve:'soft'},8);return Array.from(bands,(v,i)=>({x:q.x+q.width*(.08+.12*i),y:q.y+q.height*.12,width:q.width*.023,height:q.height*(.27+.36*v),alpha:.13*v}));}
export function cassetteSplitReflection(p,box){if(!(p.width>0&&p.height>0&&box.width>0))return [];const top=Number.isFinite(box.y)&&box.height>0?Math.max(p.y,box.y):p.y,bottom=Number.isFinite(box.y)&&box.height>0?Math.min(p.y+p.height,box.y+box.height):p.y+p.height;if(bottom<=top)return [];return [[.025,.455],[.515,.975]].flatMap(([a,b])=>{const x=Math.max(p.x,box.x+box.width*a),end=Math.min(p.x+p.width,box.x+box.width*b);return end>x?[{...p,x,y:top,width:end-x,height:bottom-top}]:[];});}
export function cassetteClipReflection(p,box){const left=p.x<box.x+box.width*.5,lo=box.x+box.width*(left?.025:.515),hi=box.x+box.width*(left?.455:.975),x=Math.max(lo,p.x),end=Math.min(hi,p.x+p.width);return end>x?{...p,x,width:end-x}:null;}
export function cassetteGlassHighlight(p){return {x:p.x+p.width*.22,y:p.y+p.height*.16,dx:p.width*.56,dy:p.height*.63,alpha:p.alpha*.78};}
export function cassetteGlassSpectrum(bars){return bars.filter(p=>p.height>0).map(p=>({x:p.x+p.width*.22,y:p.base-p.height*.55,width:p.width*.56,height:p.height*.30,alpha:.38*clamp(p.height/12)}));}
function cassetteGlassSpectrumInk(c,s,w,h,source=cassetteWindowSpectrum(s,w,h)){const bars=cassetteGlassSpectrum(source);c.save();c.globalCompositeOperation='screen';c.fillStyle='#fff0d0';for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const p of bars){if(Math.min(2,Math.floor(p.alpha/.38*3))!==bin)continue;c.rect(p.x,p.y,p.width,p.height);sum+=p.alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}c.restore();}
function cassetteWindowGlass(c,w,h,s,bars){c.save();c.globalCompositeOperation='screen';const box=cassetteWindowLayout(w,h),reflections=cassetteWindowReflections(s,w,h).flatMap(p=>cassetteSplitReflection(p,box));for(const p of reflections){if(p.alpha<=0)continue;c.globalAlpha=p.alpha;rect(c,p.x,p.y,p.width,p.height,grad(c,p.x,p.y,p.x,p.y+p.height,[[0,'transparent'],[.35,'#ffe1ca'],[1,'transparent']]));}for(const p of reflections){if(p.alpha<=0)continue;const q=cassetteGlassHighlight(p);c.globalAlpha=q.alpha;line(c,[[q.x,q.y],[q.x+q.dx,q.y+q.dy]],'#fff0dd',Math.max(.5,p.width*.12));}c.restore();cassetteGlassSpectrumInk(c,s,w,h,bars);}
export function cassetteWindowPeaks(bars,u){return bars.flatMap((b,i)=>{const l=i%40===0?0:(bars[i-1]?.height||0),r=i%40===39?0:(bars[i+1]?.height||0);if(b.height<=0||b.height<l||b.height<=r)return [];return [{x:b.x+b.width/2,y:b.y,r:Math.min(Math.max(.35,b.width*.75),u*.003),alpha:.42*clamp(b.height/(u*.006))}];});}
function cassetteWindowPeaksInk(c,bars,u){c.save();c.globalCompositeOperation='screen';for(const q of cassetteWindowPeaks(bars,u)){c.globalAlpha=q.alpha;circle(c,q.x,q.y,q.r,'#fff5d2');}c.restore();}
export function cassetteWindowActiveBars(bars){return bars.filter(b=>b.height>0);}
function cassetteWindowBarsInk(c,bars,u){const a=cassetteWindowActiveBars(bars);if(!a.length)return;c.save();c.fillStyle='#ffbc54';c.shadowColor='#ffca64';c.shadowBlur=u*.004;c.beginPath();for(const b of a)c.rect(b.x,b.y,b.width,b.height);c.fill();c.shadowBlur=0;c.fillStyle='#fff5d2';c.beginPath();for(const b of a)c.rect(b.x,b.y,b.width,cassetteWindowTip(b.height));c.fill();c.restore();}
function cassetteArtWindow(c,w,h,s,t,atlas,b){
 cassetteSprite(c,atlas,'window',b);
 c.save();c.beginPath();c.rect(b.x+b.w*.025,b.y+b.h*.07,b.w*.95,b.h*.85);c.clip();
 // Keep the actual 64-band spectrum on the lower window strip only.
 const glassBars=cassetteWindowSpectrum(s,w,h);cassetteWindowBarsInk(c,glassBars,Math.min(w,h));cassetteWindowPeaksInk(c,glassBars,Math.min(w,h));cassetteWindowColorInk(c,glassBars);cassetteWindowGlass(c,w,h,s,glassBars);
 c.restore();
}
export function cassetteWaxPose(s,t,i){const phase=((t*.095+i*.32)%1+1)%1,fade=Math.pow(Math.sin(Math.PI*phase),.65),bass=clamp(s.bass||0);return {phase,fade,x:.5+(.065+.025*bass)*Math.sin(t*.42+i*2),y:.79-.62*phase,scaleX:.83+.10*bass*fade,scaleY:1.25-.12*bass*fade};}
export function cassetteWaxHighlight(bass,fade){return .30*clamp(bass||0)*clamp(fade||0);}
export function cassetteWaxCore(bass,fade){const v=clamp(bass||0)*clamp(fade||0);return {radius:.021+.014*v,alpha:.45*v};}
function cassetteArtLamp(c,b,s,t,atlas){
 const {x,y,w,h}=b,light=.62+.38*clamp(Math.max(s.energy||0,s.bass||0));
 atmospheric(c,x+w*.5,y+h*.52,h*.77,'#ff534a9c',light,.95);
 cassetteSprite(c,atlas,'lamp',b);
 // Replace the baked wax with a live translucent liquid surface; preserve
 // generated cap, base, glass rim and side highlights.
 c.save();c.beginPath();c.moveTo(x+w*.32,y+h*.12);c.lineTo(x+w*.68,y+h*.12);c.lineTo(x+w*.88,y+h*.83);c.lineTo(x+w*.12,y+h*.83);c.closePath();c.clip();
 rect(c,x,y,w,h,grad(c,x,y,x+w,y+h,[[0,'#c52258'],[.43,'#e73865'],[.72,'#a51e46'],[1,'#f96354']]));
 glow(c,x+w*.5,y+h*.81,w*.65,'#ffbb59');
 for(let i=0;i<3;i++){const p=cassetteWaxPose(s,t,i);c.save();c.globalAlpha=p.fade*light;c.translate(x+w*p.x,y+h*p.y);c.scale(p.scaleX,p.scaleY);glow(c,0,0,w*.19,'#ffcf85');cassetteWaxVolumeInk(c,w,p.phase,s.bass);circle(c,0,0,w*.085,'#ffd079d6');const highlight=cassetteWaxHighlight(s.bass,p.fade);if(highlight>0){c.globalAlpha*=highlight;circle(c,-w*.022,-w*.027,w*.041,'#fff0b8');}const core=cassetteWaxCore(s.bass,p.fade);if(core.alpha>0){c.globalAlpha=p.fade*light*core.alpha;circle(c,-w*.012,-w*.015,w*core.radius,'#fff7d4');}c.restore();}
 c.restore();
}
let cassetteArtSurface=null;
let cassetteArtMirror=null,cassetteArtMirrorMask=null;
function cassetteArtReflection(c,source){const {width:w,height:h}=source;if(!cassetteArtMirror||cassetteArtMirror.width!==w||cassetteArtMirror.height!==h){cassetteArtMirror=stageCanvas(c,w,h);cassetteArtMirrorMask=stageCanvas(c,w,h);const g=cassetteArtMirrorMask.getContext('2d');rect(g,0,0,w,h,grad(g,0,0,0,h,[[0,'#ffffff00'],[.35,'#ffffff24'],[.7,'#ffffffa0'],[1,'#ffffffff']]));}const g=cassetteArtMirror.getContext('2d');g.save();try{g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);g.drawImage(source,0,0);g.globalCompositeOperation='destination-in';g.drawImage(cassetteArtMirrorMask,0,0);}finally{g.restore();}return cassetteArtMirror;}
export function cassetteArtMirrorSlices(width,height,s,t){const levels=spectrumLevels(s,{curve:'soft'},10);return Array.from(levels,(v,i)=>{const z=(i+.5)/10;return {y:height*i/10,height:height/10,offset:width*.0035*v*z*Math.sin(t*1.4+i*.72),alpha:1-.28*v*z};});}
function cassetteArtMirrorInk(c,mirror,b,s,t){c.save();c.translate(b.x,b.y+b.h);c.scale(1,-.23);for(const p of cassetteMirrorOptics(mirror.width,mirror.height,s,t)){const y=p.y/mirror.height*b.h-b.h,h=p.height/mirror.height*b.h,sw=b.w*p.stretch;c.globalAlpha=.16*p.alpha;c.drawImage(mirror,0,p.y,mirror.width,p.height,p.offset*b.w/mirror.width+(b.w-sw)/2,y,sw,h);}c.restore();}
function cassetteArtPlayer(c,g,s,t,m,atlas,b,baseDensity){
 const density=Math.max(1,Math.min(2,baseDensity));
 const rw=Math.max(1,Math.ceil(b.w*density)),rh=Math.max(1,Math.ceil(b.h*density));
 if(!cassetteArtSurface||cassetteArtSurface.width!==rw||cassetteArtSurface.height!==rh)cassetteArtSurface=stageCanvas(c,rw,rh);
 const fg=cassetteArtSurface.getContext('2d');fg.setTransform(1,0,0,1,0,0);fg.clearRect(0,0,rw,rh);
 fg.save();try{
 fg.scale(rw,rh);cassetteSprite(fg,atlas,'player',{x:0,y:0,w:1,h:1});
 // The illustration has sample text. Cover it with matching panel material
 // before drawing the user's live labels, including when a field is hidden.
 rect(fg,.065,.158,.765,.168,grad(fg,.065,.158,.83,.326,[[0,'#efd1a4'],[.5,'#e0be91'],[1,'#c5a27d']]));
 for(let i=0;i<15;i++)line(fg,[[.065+i*.051,.158],[.065+i*.051,.326]],'#a17f5735',.001);
 for(let i=0;i<4;i++)line(fg,[[.065,.158+i*.042],[.83,.158+i*.042]],'#a17f5735',.001);
 rect(fg,.157,.435,.585,.096,grad(fg,.157,.435,.742,.531,[[0,'#f3d09d'],[1,'#cfa77a']]));
 fg.restore();
 fg.save();fg.setTransform(rw/b.w,0,0,rh/b.h,0,0);
 const title={x:b.w*.4475,y:b.h*.242,w:b.w*.733,h:b.h*.140,size:b.w*.087,safeInk:true};
 const track={x:b.w*.4495,y:b.h*.483,w:b.w*.55,h:b.h*.079,size:b.w*.049,safeInk:true};
 styledCaption(fg,m,'artist',title,[{font:'Arial, sans-serif',italic:true,weight:'500',color:'#fff0d5',dy:1},{font:'Arial, sans-serif',italic:true,weight:'500',color:'#72503b'}]);
 styledCaption(fg,m,'track',track,[{font:'Bad Script, Segoe Script, Georgia, serif',italic:true,weight:'400',color:'#553725'}]);
 // Actual rotating tape reels occlude the still illustration's hubs.
 for(const [j,x] of [[-1,.282],[1,.618]]){const y=j<0?.612:.636,r=Math.min(b.w*.061,b.h*.076);circle(fg,b.w*x,b.h*y,r*1.06,'#18161b','#d2b68d',Math.max(.7,r*.09));cassetteTransportReel(fg,b.w*x,b.h*y,r*.91,t,j<0?0:1,s);}
 }finally{fg.restore();}
 cassetteShadow(c,b.x+b.w*.52,b.y+b.h,b.w*.64,b.h*.095,.9);
 // Mirror the composed (including moving reels and editable text) image,
 // with a bounded opacity falloff via the existing desktop shadow.
 const mirror=cassetteArtReflection(c,cassetteArtSurface);cassetteArtMirrorInk(c,mirror,b,s,t);
 c.drawImage(cassetteArtSurface,b.x,b.y,b.w,b.h);
 // Match the original physically connected cable socket.
 const end=cassetteCablePose(g,s,t,1,1).end,px=b.x+b.w*.91,py=end[1],u=g.bh;
 rounded(c,px,py-u*.027,Math.max(u*.05,end[0]-px),u*.054,u*.01,grad(c,px,py-u*.027,px,py+u*.027,[[0,'#aa9c8b'],[.4,'#24212b'],[1,'#10121b']]),'#11121b');
}
export function cassetteCupSpec(v){const a=clamp(v||0);return .15*a*(1+.25*(1-a));}
function cassetteArtHeadphones(c,q,s,atlas,b){
 const levels=cassetteHeadphoneLevels(s);
 cassetteShadow(c,b.x+b.w*.5,b.y+b.h*.95,b.w*.51,b.h*.105,.87);
 cassetteSprite(c,atlas,'headphones',b);
 // Independent localized rim illumination; no movement of the solid shell.
 c.save();c.globalCompositeOperation='screen';
 for(let i=0;i<2;i++){const x=b.x+b.w*(i?.76:.20),y=b.y+b.h*.72;c.globalAlpha=.09*levels[i];glow(c,x,y,b.w*.21,i?'#fbb353':'#f4b588');const spec=cassetteCupSpec(levels[i]);if(spec>0){c.globalAlpha=spec;glow(c,x-b.w*.023,y-b.h*.035,b.w*.078,'#ffe9c9');}}
 c.restore();
 // Strain relief is placed at the actual lower edge of the left housing.
 return {cable:[b.x+b.w*.24,b.y+b.h*.94]};
}
export function cassetteDeskGlints(w,h,desk,s,t){const v=clamp(.58*(s.high||0)+.42*(s.mid||0)),out=[];if(!v)return out;for(let i=0;i<12;i++){const phase=t*.73+i*.53,z=.16+.74*rnd(i+813);out.push({x:w*(.43+.53*rnd(i+502)) + Math.sin(phase)*w*.025,y:desk+(h-desk)*z,rx:w*(.003+.011*z),ry:Math.min(w,h)*(.0015+.004*z),alpha:v*(.055+.14*Math.pow(.5+.5*Math.sin(phase),3)),warm:i%2===0});}return out;}
function cassetteDeskReflection(c,w,h,desk,s,t){c.save();c.beginPath();c.rect(0,desk,w,h-desk);c.clip();c.globalCompositeOperation='screen';for(const p of cassetteDeskGlints(w,h,desk,s,t)){c.globalAlpha=p.alpha;c.save();c.translate(p.x,p.y);c.scale(1,p.ry/p.rx);glow(c,0,0,p.rx,p.warm?'#ffe0a9':'#95d8ff');c.restore();}c.restore();}
export function cassetteLampReflection(q,w,h,s,t){const v=clamp(s.bass||0),depth=h-q.desk;return Array.from({length:9},(_,i)=>{const z=(i+1)/10,rx=q.lamp.w*(.16+.58*z),ry=Math.min(w,h)*(.0018+.0035*z);return {x:q.lamp.x+Math.sin(t*.82+i*.66)*rx*.22,y:q.desk+depth*z*.84,rx,ry,alpha:(.045+.19*v)*(1-z)};});}
function cassetteLampReflectionInk(c,q,w,h,s,t){c.save();c.beginPath();c.rect(0,q.desk,w,h-q.desk);c.clip();c.globalCompositeOperation='screen';for(const p of cassetteLampReflection(q,w,h,s,t)){c.save();c.translate(p.x,p.y);c.scale(1,p.ry/p.rx);c.globalAlpha=p.alpha;glow(c,0,0,p.rx,'#ffba77');c.restore();}c.restore();}
export function cassetteDeskSpectrum(q,w,h,s,t){return Array.from(spectrumLevels(s,{curve:'soft'},16),(v,i)=>{const f=(i+1)/17,x=w*(.16+.70*f),z=.18+.57*rnd(i+711);return {x,y:q.desk+(h-q.desk)*z,span:w*(.012+.038*z)*Math.sqrt(v),alpha:.25*v*(.65+.35*Math.sin(t*1.13+i*.41)**2),warm:i<6};}).filter(p=>p.alpha>0);}
function cassetteDeskSpectrumInk(c,q,w,h,s,t){c.save();c.beginPath();c.rect(0,q.desk,w,h-q.desk);c.clip();c.globalCompositeOperation='screen';for(const p of cassetteDeskSpectrum(q,w,h,s,t)){c.globalAlpha=p.alpha;line(c,[[p.x-p.span,p.y],[p.x+p.span,p.y]],p.warm?'#ffd2a2':'#b3dfff',Math.max(.5,Math.min(w,h)*.0014));}c.restore();}
function cassetteRoom(c,w,h,s,t,m,img,baseDensity){
 const q=cassetteDeskLayout(w,h),u=Math.min(w,h),g=q.shell,atlas=img?.[CASSETTE_ART],sprites=atlas?cassetteSpriteLayout(w,h):null;g.social=!!socialShape(w,h);
 rect(c,0,0,w,h,grad(c,0,0,w,h,[[0,'#462332'],[.43,'#261925'],[.70,'#12111d'],[1,'#0a1022']]));
 atmospheric(c,w*.12,h*.19,h*.52,'#ff5b6a54',.60,.86);
 if(atlas){cassetteArtWindow(c,w,h,s,t,atlas,sprites.window);cassetteWindowGlass(c,w,h,s);cassetteSprite(c,atlas,'poster',sprites.poster);}else{cassetteWindow(c,w,h,s,t);cassetteWindowGlass(c,w,h,s);cassettePoster(c,w,h);}
 rect(c,0,h*.295,w*.29,h*.04,grad(c,0,h*.295,0,h*.335,[[0,'#794048'],[1,'#171321']]));
 if(atlas)cassetteArtLamp(c,sprites.lamp,s,t,atlas);else cassetteLamp(c,q.lamp,s,t);
 // Back of the desk and anisotropic varnished wood grain. Texture is fixed
 // in material coordinates; only the illumination and foreground move.
 const desk=q.desk;rect(c,0,desk,w,h-desk,'#523329');c.drawImage(cassetteMaterial(c,'wood'),0,desk,w,h-desk);
 rect(c,0,desk,w,h-desk,grad(c,0,desk,0,h,[[0,'#150f17a0'],[.28,'transparent'],[.74,'#100d1670'],[1,'#110b1699']]));
 c.save();c.beginPath();c.rect(0,desk,w,h-desk);c.clip();
 atmospheric(c,w*.12,desk+h*.17,w*.38,'#e94d6b90',.54+.23*clamp(s.bass||0),.62);
 atmospheric(c,w*.74,desk+h*.25,w*.21,'#3a77ffca',.64+.23*clamp(s.high||0),1.25);
 atmospheric(c,w*.49,h*.82,w*.24,'#e6c294a0',.80,.28);
 atmospheric(c,w*.73,desk+h*.30,w*.095,'#5093ffda',.86,3.2);
 atmospheric(c,w*.10,desk+h*.22,w*.22,'#f26160a0',.74,.85);
 c.restore();cassetteDeskReflection(c,w,h,desk,s,t);cassetteLampReflectionInk(c,q,w,h,s,t);cassetteDeskSpectrumInk(c,q,w,h,s,t);
 if(atlas){for(const k of ['left','right']){const v=sprites[k];cassetteShadow(c,v.x+v.w*.5,v.y+v.h,v.w*.5,v.h*.09,.7);}cassetteSprite(c,atlas,'books',sprites.left);cassetteSprite(c,atlas,'cube',sprites.cube);cassetteSprite(c,atlas,'books',sprites.right);}else{cassetteBooks(c,q.left);cassetteCube(c,q.cube);cassetteBooks(c,q.right);}cassetteGlobe(c,q.globe,s,t);
 // Additional upper stack beneath the mirrored globe.
 if(!atlas)cassetteBook(c,q.right.x+q.right.w*.30,q.right.y-q.right.h*1.12,q.right.w*.74,q.right.h*.74,q.right.w*.12,'#4c3646');
 if(atlas)cassetteArtPlayer(c,g,s,t,m,atlas,sprites.player,baseDensity);else cassettePlayer(c,g,s,t,m,baseDensity);
 const headset=atlas?cassetteArtHeadphones(c,q.headphones,s,atlas,sprites.headphones):cassetteHeadphones(c,q.headphones,s);
 // Cable connects both actual strain relief and the projected player socket.
 const cable=cassetteCableLocalPose(g,s,t,w,h),[sx,sy]=cable.end;
 c.save();c.beginPath();c.moveTo(...headset.cable);
 c.bezierCurveTo(...cable.points[0],...cable.points[1],...cable.points[2]);c.bezierCurveTo(...cable.points[3],...cable.points[4],...cable.points[5]);c.quadraticCurveTo(sx+w*.024,sy,sx,sy);
 c.lineCap='round';c.shadowColor='#030309';c.shadowBlur=u*.005;c.shadowOffsetY=u*.004;c.strokeStyle='#080810';c.lineWidth=u*.009;c.stroke();
 c.shadowBlur=0;c.shadowOffsetY=0;c.strokeStyle=grad(c,0,0,w,h,[[0,'#edb9a7'],[.40,'#7a5264'],[.68,'#384164'],[1,'#8192ab']]);c.lineWidth=u*.0019;c.stroke();c.restore();
 if(atlas){const v=sprites.glasses;cassetteShadow(c,v.x+v.w*.5,v.y+v.h,v.w*.50,v.h*.17,.68);cassetteSprite(c,atlas,'glasses',v);}else cassetteGlasses(c,q.glasses);
 // Local soft vignette, no global colour wash over the artist text.
 const edge=c.createRadialGradient(w*.49,h*.47,h*.24,w*.49,h*.47,Math.max(w,h)*.72);edge.addColorStop(0,'transparent');edge.addColorStop(1,'#09061077');rect(c,0,0,w,h,edge);
}

export function glitchWaveLayout(w,h){
 const width=w*(socialShape(w,h)?.74:w<h?.80:.60),y=h*.578;
 return {x:(w-width)/2,width,y,amplitude:h*.148,upward:h*.012};
}
export function glitchRippleY(w,h,sign,j,i,t,level){
 const u=Math.min(w,h),cy=h*.50;
 const distance=h*(.22+j*.014)+Math.sin(i*.20+t*1.3+j*.43)*u*.036+Math.sin(i*.6-j*.8+t*2)*u*.017+level*u*.04;
 // Preserve the interior wave and smoothly compress its edge travel,
 // leaving room for the stroke/glow at both frame boundaries.
 const limit=h*.475,knee=h*.40;
 const bounded=distance<=knee?distance:knee+(limit-knee)*Math.tanh((distance-knee)/(limit-knee));
 return cy+sign*bounded;
}
export function glitchTitleLayout(w,h){
 const u=Math.min(w,h);
 return {x:w/2,y:h*.455,w:w*.82,h:h*(socialShape(w,h)?.12:.105),size:Math.min(u*(socialShape(w,h)?.076:.071),w*(socialShape(w,h)?.081:.074))};
}
export function glitchPulse(s,t){
 const a=clamp(Math.max(Number(s.beat)||0,(Number(s.onset)||0)*.85,(Number(s.rhythm)||0)*.70)),energy=clamp(Number(s.energy)||0),bass=clamp(Number(s.bass)||0);
 const phase=((t*.81)%1+1)%1,gate=Math.pow(.5+.5*Math.cos(phase*Math.PI*2),3.1);
 const cycle=((t/6.35)%1+1)%1,angle=200+360*(cycle-.10*Math.sin(2*Math.PI*cycle)/(2*Math.PI));
 const field=clamp(.42*energy+.34*bass+.24*a),detail=clamp(.55*(s.mid||0)+.45*(s.high||0));
 return {title:clamp(.018+.42*gate+.52*a+.18*energy),wave:clamp(.78*bass+.22*a),field:field+(1-field)*.16*detail,palette:((angle+14*clamp(s.mid||0)-12*clamp(s.high||0))%360+360)%360};
}
export function glitchPerspectivePoint(w,h,side,row,col,t,level=0){
 const u=Math.min(w,h),f=row/26,z=.04+.96*Math.pow(f,1.36),q=(col-40)/40,phase=t*.72;
 const wave=(Math.sin(q*7+phase+f*5)*.012+Math.sin(q*15-phase*.83+f*7)*.007)*(1+.85*level);
 const focus=w*(.5+.028*Math.sin(t*.36+side*.65));
 return {x:focus+q*w*.82*z+u*.021*Math.sin(f*8+phase)*z,y:h*.5+side*(h*(.253+.29*Math.pow(f,1.43))+u*wave),size:u*(.00075+.0046*z),depth:z,alpha:clamp(.12+.64*z+.24*level)};
}
export function glitchNebulaPoint(w,h,side,row,col,t,level=0){
 const u=Math.min(w,h),f=col/95,q=row/25-.5,x=f*w,phase=t*.86;
 const wave=Math.sin(f*13+phase+q*4)*.032+Math.sin(f*25-phase*.7+q*6)*.018+Math.sin(f*43+phase*.38)*.009;
 const dist=h*(.245+q*.19)+u*(wave*(.72+.60*level)+q*.018*Math.sin(f*8-phase));
 return {x,y:h*.5+side*dist};
}
export function glitchTitleSlices(t,hit,count=28){
 const out=[],a=clamp(hit),amount=clamp((a-.09)/.91);
 for(let i=0;i<count;i++){
  const chunk=Math.sin(t*17+Math.floor(i/3)*2.7),gate=Math.pow(Math.abs(chunk),5);
  const shift=amount*(.012*Math.sin(t*31+i*1.93)+.047*gate*Math.sign(chunk)),stretch=1+amount*.10*Math.sin(t*22+i*.86);
  const dropout=amount>.48&&Math.sin(t*43+i*7.3)>.56;
  out.push({from:i/count,to:(i+1)/count,shift,stretch,alpha:dropout?.12:1-amount*.30*gate,chroma:amount*(.003+.010*gate)});
 }
 return out;
}
export function glitchPixelCells(t,hit,cols=72,rows=8){
 const amount=clamp((hit-.16)/.84),out=[];
 if(amount===0)return out;
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const phase=Math.floor(t*15),n=Math.imul(x+101*y+phase*313,1597334677)>>>0;
  const hash=((n^(n>>>16))>>>0)/4294967295;
  const ripple=.5+.5*Math.sin(x*.32-y*.81+t*13),damage=amount*(.25+.75*ripple);
  if(hash>damage*.68)continue;
  out.push({x:x/cols,y:y/rows,w:1/cols,h:1/rows,dx:amount*.016*Math.sin(x*.9+t*24+y),dy:amount*.065*Math.sin(y*2.4+x*.7+t*19),alpha:clamp(.25+.65*hash),channel:(x+y+phase)%3});
 }
 return out;
}
const glitchSamplePlan=Array.from({length:160},(_,i)=>{const f=i/159;return [f-.021,f,f+.021].map(x=>{const p=clamp(x)*63,k=Math.floor(p);return [k,Math.min(63,k+1),p-k];});});
export function glitchWaveSamples(s){const wave=Array.from({length:64},(_,i)=>clamp(Number(s.wave?.[i])||0,-1,1));const sample=([i,j,q])=>wave[i]+(wave[j]-wave[i])*q;return glitchSamplePlan.map(([a,b,c])=>(sample(a)+2*sample(b)+sample(c))/4);}
const glitchWaveEnvelope=Array.from({length:160},(_,i)=>Math.pow(Math.max(0,Math.sin(Math.PI*(i/159))),.70));
export function glitchWaveCurve(s,w,h,t,trail=0,samples=null){
 const l=glitchWaveLayout(w,h),pulse=glitchPulse(s,t),n=160,values=samples||glitchWaveSamples(s);
 const bass=clamp(Number(s.bass)||0),energy=clamp(Number(s.energy)||0),attack=clamp(Math.max(Number(s.onset)||0,Number(s.beat)||0));
 const group=clamp(.77*bass+.15*attack+.08*energy);
 const center=.16+.065*(1-group)*Math.sin(t*1.9)+.009*trail,detail=.11+.035*clamp(Number(s.mid)||0)+.025*clamp(Number(s.high)||0),spread=.049+trail*.004,bodyGain=.94-trail*.055;
 return Array.from({length:n},(_,i)=>{
  const f=i/(n-1),d=(f-center)/spread,notch=Math.exp(-d*d);
  const tail=Math.max(0,f-center-.04),ring=tail>0?Math.sin(tail*35)*Math.exp(-tail*8)*group*.15:0;
  const env=glitchWaveEnvelope[i],v=values[i];
  const body=group*notch*bodyGain+ring+v*detail*env;
  const wobble=group*notch*pulse.wave*.025*Math.sin(f*23-t*8+trail*.8);
  const depth=clamp(body+wobble,-l.upward/l.amplitude,1);
  return [l.x+f*l.width,l.y+l.amplitude*depth];
 });
}
let glitchTitleMask=null,glitchTitleTint=null,glitchTitleKey=null,glitchTitleFontEpoch=0;
function glitchSurface(c,old,w,h){return old&&old.width===w&&old.height===h?old:stageCanvas(c,w,h);}
// Draw the real source glyphs in local mask coordinates. This is also
// the layout/ink contract independently of the optical raster compositor.
export function drawGlitchTitleMask(c,value,w,h,customFont=null){
 const b=glitchTitleLayout(w,h);
 sceneCaption(c,value,{x:b.w/2,y:b.h/2,w:b.w*.91,h:b.h*.86,size:b.size},[{font:customFont||'Arial Black, Arial, sans-serif',weight:'900',color:'#ffffff'}]);
}
export function drawGlitchTitle(c,value,w,h,t,hit,palette=190,customFont=null,opacity=1){
 if(!value)return;
 const b=glitchTitleLayout(w,h),mw=Math.ceil(Math.min(1400,b.w*1.5)),mh=Math.ceil(Math.max(1,b.h*mw/b.w));
 glitchTitleMask=glitchSurface(c,glitchTitleMask,mw,mh);glitchTitleTint=glitchSurface(c,glitchTitleTint,mw,mh);
 const g=glitchTitleMask.getContext('2d'),q=glitchTitleTint.getContext('2d'),sx=mw/b.w,sy=mh/b.h;
 const key=JSON.stringify([value,mw,mh,b.w,b.h,b.size,glitchTitleFontEpoch,customFont]);
 if(key!==glitchTitleKey){
  g.save();try{g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,mw,mh);g.setTransform(sx,0,0,sy,0,0);
  drawGlitchTitleMask(g,value,w,h,customFont);
  glitchTitleKey=key;
  }finally{g.restore();}
 }
 const left=b.x-b.w/2,top=b.y-b.h/2,parts=glitchTitleSlices(t,hit);
 function tint(col){q.save();try{q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,mw,mh);q.drawImage(glitchTitleMask,0,0);q.globalCompositeOperation='source-in';rect(q,0,0,mw,mh,col);}finally{q.restore();}}
 function paint(surface,offset,alpha,primary){
  c.save();try{
   c.beginPath();c.rect(w*.04,top-b.h*.09,w*.92,b.h*1.18);c.clip();
   for(const p of parts){
    const y0=Math.floor(p.from*mh),y1=Math.floor(p.to*mh),n=y1-y0;if(n<=0)continue;
    const y=top+y0/sy,shift=p.shift*b.w,ww=b.w*p.stretch;
    c.globalAlpha=opacity*(alpha*p.alpha);
    const chroma=primary?0:p.chroma*b.w*offset;
    c.drawImage(surface,0,y0,mw,n,b.x-ww/2+shift+chroma,y,ww,n/sy+.12);
   }
  }finally{c.restore();}
 }
 // A clean phase remains fully legible. The distorted phases use actual
 // displaced glyph raster fragments, not a whole-word lateral RGB shift.
 c.save();try{
  c.globalAlpha=opacity*(.15+.28*(1-hit));c.filter='blur('+Math.max(1,b.size*.055)+'px)';c.drawImage(glitchTitleMask,left,top,b.w,b.h);
 }finally{c.restore();}
 if(hit>.10){tint('hsl('+((palette+92)%360)+',100%,61%)');paint(glitchTitleTint,-1,hit*.78,false);tint('hsl('+((palette+230)%360)+',100%,65%)');paint(glitchTitleTint,1,hit*.70,false);}
 if(hit>.56){tint('hsl('+palette+',94%,66%)');paint(glitchTitleTint,0,.66,true);}else paint(glitchTitleMask,0,1,true);
 const cells=glitchPixelCells(t,hit);
 if(cells.length){
  const hues=[palette,(palette+115)%360,(palette+238)%360];
  c.save();try{
   c.beginPath();c.rect(w*.04,top-b.h*.09,w*.92,b.h*1.18);c.clip();
   for(let k=0;k<3;k++){
    tint('hsl('+hues[k]+',100%,70%)');
    for(const p of cells){if(p.channel!==k)continue;
     const x0=Math.floor(p.x*mw),y0=Math.floor(p.y*mh),x1=Math.min(mw,Math.ceil((p.x+p.w)*mw)),y1=Math.min(mh,Math.ceil((p.y+p.h)*mh));
     if(x1<=x0||y1<=y0)continue;
     c.globalAlpha=opacity*(p.alpha);c.imageSmoothingEnabled=false;
     c.drawImage(glitchTitleTint,x0,y0,x1-x0,y1-y0,left+x0/sx+p.dx*b.w,top+y0/sy+p.dy*b.h,(x1-x0)/sx,(y1-y0)/sy);
    }
   }
  }finally{c.restore();}
 }
 // Small broken pieces remain inside the title region and never modify
 // the original text string or the separate artist/track credits.
 if(hit>.50){
  c.save();try{c.beginPath();c.rect(w*.04,top,w*.92,b.h);c.clip();
   for(let i=0;i<18;i++){const yy=Math.floor((.14+.72*rnd(i+317))*mh),xx=Math.floor((.20+.60*rnd(i+451))*mw),sw=Math.max(1,Math.min(mw-xx,Math.floor(mw*(.008+.04*rnd(i+601))))),sh=Math.min(mh-yy,Math.max(1,Math.floor(mh*.08)));
    c.globalAlpha=opacity*(hit*.48);c.drawImage(glitchTitleMask,xx,yy,sw,sh,left+xx/sx+Math.sin(t*34+i)*b.w*.04,top+yy/sy,sw/sx,sh/sy);}
  }finally{c.restore();}
 }
}
export function glitchCreditBox(w,h){
 return {x:w/2,y:h*.94,w:w*.9,h:h*.09,size:Math.min(w,h)*(socialShape(w,h)?.038:.034)};
}
export function glitchGridPoint(w,h,side,row,col,t){
 const f=row/13,u=Math.min(w,h),depth=.54+.46*f;
 return {x:w/2+(col-17)*w/34*depth,
  y:h*.50+side*(h*(.18+.275*f)+Math.sin(col*.35+row*.4+t)*u*.008),
  size:.42+1.22*f};
}
// A shared palette gives coherent changes to the near and far planes.
export function glitchFieldHue(t,s,side,row,col){
 const phase=Number.isFinite(t)?t:0;
 const hue=phase*23+45*clamp(s.mid||0)-28*clamp(s.high||0)+side*14+row*5+col*1.8;
 return ((hue%360)+360)%360;
}
// Use measured waveform magnitude for the reference's downward-only trails.
export function glitchWaveDeflection(s,i){
 const index=Math.max(0,Math.min(63,i));
 return .18*Math.abs(visualWaveSample(s,Math.max(0,index-1)))+
 .64*Math.abs(visualWaveSample(s,index))+
 .18*Math.abs(visualWaveSample(s,Math.min(63,index+1)));
}
// Two independently projected point sheets; no clouds, atmospheric fill,
// connecting strokes or full-field bloom. A small halo belongs to each dot.
let glitchFieldSurface=null;
// Fixed point identities are shared by both sheets' mirrored sides and all frames.
// Populate only visited cells: preview need not prepare full-resolution points.
const glitchPointSeeds=[new Array(45*127),new Array(27*99)];
const glitchRowShapes=[Array.from({length:45},(_,i)=>{const f=i/44;return {a:Math.pow(f,.88),b:Math.sin(Math.PI*f*.85)};}),Array.from({length:27},(_,i)=>{const f=i/26;return {a:Math.pow(f,1.12),b:Math.pow(f,1.33)};})];
function glitchPointSeed(row,col,far){
 const rows=far?45:27,cols=far?127:99;
 if(!Number.isInteger(row)||!Number.isInteger(col)||row<0||row>=rows||col<0||col>=cols)return null;
 const cache=glitchPointSeeds[far?0:1],i=row*cols+col;
 return cache[i]??(cache[i]={r:stageHash(col,row,far?1810:1811),j:stageHash(row,col,far?1812:1813)});
}
const glitchCoordinatePlan=[{rows:45,cols:127},{rows:27,cols:99}].map(({rows,cols})=>({rows:Array.from({length:rows},(_,i)=>i/(rows-1)),cols:Array.from({length:cols},(_,i)=>i/(cols-1))}));
export function glitchParticlePoint(w,h,side,row,col,t,level=0,layer=0){
 const u=Math.min(w,h),far=layer===0,rows=far?45:27,cols=far?127:99;
 const plan=glitchCoordinatePlan[far?0:1],f=plan.rows[row]??row/(rows-1),q=plan.cols[col]??col/(cols-1),z=far?.12+.38*f:.40+.60*f;
 const rowShape=Number.isInteger(row)&&row>=0&&row<rows?glitchRowShapes[far?0:1][row]:null;
 const seed=glitchPointSeed(row,col,far),r=seed?seed.r:stageHash(col,row,far?1810:1811),j=seed?seed.j:stageHash(row,col,far?1812:1813);
 const phase=t*(far?.69:.53)+side*.31,amp=.65+.75*clamp(level);
 let x,y;
 if(far){
  // The distant granular surface fills the space between the projected
  // grid and the thin central channel. Its contours are never painted solid.
  const bend=.026*Math.sin(q*15+f*6+phase)+.018*Math.sin(q*29-f*9-phase*.81);
  x=w*(q+(.004+.003*amp)*Math.sin(f*8+phase+q*12)+(r-.5)*.010);
  const raw=.105+.236*(rowShape?rowShape.a:Math.pow(f,.88))+amp*bend*(.32+.68*(rowShape?rowShape.b:Math.sin(Math.PI*f*.85)))+(j-.5)*.012;
  const d=raw-.101,edge=.101+.5*(d+Math.sqrt(d*d+.00038));
  y=h*(.5+side*Math.min(edge,.395));
 }else{
  // A shallow three-dimensional grid converges near the inner field,
  // spreading to the full width and continuing past the outer frame.
  const k=2*q-1,span=.40+.39*(rowShape?rowShape.a:Math.pow(f,1.12)),focus=.5+.038*Math.sin(phase*.56+side*.72);
  const warp=(.022*Math.sin(k*7+f*8-phase)+.012*Math.sin(k*17-f*11+phase*.84))*amp;
  x=w*(focus+k*span+.023*Math.sin(f*9+phase)*z);
  y=h*(.5+side*(.192+.343*(rowShape?rowShape.b:Math.pow(f,1.33))+warp));
 }
 const taper=far?clamp((Math.abs(y/h-.5)-.10)/.065+.06):1;
 const twinkle=.78+.22*Math.sin(t*(1.1+1.6*j)+row*.31+col*.77);
 const size=u*(far?(.00165+.00175*z):(.00105+.0049*z*z))*(.70+.62*r)*(1+.16*level);
 const alpha=clamp((far?.34+.52*z:.29+.56*z)*(.75+.35*r)*taper*twinkle*(.84+.28*level));
 return {x,y,size,alpha,depth:z,softness:far?1.6-.45*f:.78-.51*f};
}
export function glitchFieldBudget(w,h,preview=false){
 const scale=Math.min(1,preview?720/Math.max(w,h):1280/w);
 return {width:Math.max(1,Math.round(w*scale)),height:Math.max(1,Math.round(h*scale)),step:preview?2:1};
}
const glitchFieldBandIndices=[127,99].map(cols=>Array.from({length:cols},(_,i)=>Math.min(127,Math.round(i*127/(cols-1)))));
export function glitchParticleAudio(q,level,layer){const v=clamp(level||0),z=clamp(q.depth||0);return {size:q.size*(1+.12*v*(.45+.55*z)),alpha:clamp(q.alpha*(1+.20*v*(layer===0?.65:1))),depth:q.depth,softness:q.softness,x:q.x,y:q.y};}
export function glitchLocalDisplacement(q,w,h,side,level,t,col,row){const v=clamp(level||0),depth=clamp(q.depth||0);if(!v)return q;const dy=h*.017*v*depth*Math.sin(t*(1.5+depth)+col*.18+row*.11),dx=w*.008*v*depth*Math.sin(t*1.17+col*.24-row*.09);return {...q,x:q.x+dx,y:h*.5+side*Math.max(h*.101,Math.abs(q.y-h*.5)+dy)};}
export function glitchParticleShape(q,level,phase){const v=clamp(level||0),z=clamp(q.depth||0),stretch=1+.40*v*z,angle=.36*v*Math.sin(phase);return {...q,stretch,angle};}
export function glitchGroupHue(base,levels,lo,hi){let sum=0,peak=0;for(let i=lo;i<hi;i++){const v=clamp(levels[i]||0);sum+=v;peak=Math.max(peak,v);}const level=hi>lo?.65*sum/(hi-lo)+.35*peak:0;return ((base+42*level)%360+360)%360;}
export function glitchMeasuredGroupLevels(bands,indices){return indices.map(i=>clamp(Number(bands[i])||0));}
export function glitchWaveRipple(q,w,h,side,v,t,i,row){const a=clamp(v||0);if(!a)return q;const f=clamp(q.depth||0),phase=t*1.75-i*.09+row*.19,dy=h*.007*a*f*Math.sin(phase);return {...q,y:h*.5+side*Math.max(h*.101,Math.abs(q.y-h*.5)+dy)};}
function glitchField(c,w,h,s,t,p){
 const budget=glitchFieldBudget(w,h,s.previewPerformance===true),fw=budget.width,fh=budget.height,sx=fw/w,sy=fh/h,u=Math.min(w,h),stride=budget.step;
 glitchFieldSurface=glitchSurface(c,glitchFieldSurface,fw,fh);
 const g=glitchFieldSurface.getContext('2d'),bands=spectrumLevels(s,{curve:'soft'},128);
 for(const layer of [0,1]){
  const rows=layer===0?45:27,cols=layer===0?127:99,groups=9,localLevels=glitchMeasuredGroupLevels(bands,glitchFieldBandIndices[layer]),levels=localLevels.map(v=>clamp(.72*v+.28*p.field));
  g.save();try{
   g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,fw,fh);g.setTransform(sx,0,0,sy,0,0);
   g.globalCompositeOperation='source-over';
   for(const side of [-1,1])for(let row=0;row<rows;row+=stride)for(let group=0;group<groups;group++){
    const lo=Math.floor(group*cols/groups),hi=Math.floor((group+1)*cols/groups),f=row/(rows-1);
    const hue=glitchGroupHue(p.palette+group*25+row*(layer===0?4.1:2.8)+side*10+36*Math.sin(t*.81+group*.68+f*4),localLevels,lo,hi);
    const pts=[];let total=0;
    for(let i=lo+((stride===2&&(row/stride+group)%2)?1:0);i<hi;i+=stride){
     const level=levels[i];
     const local=bands[glitchFieldBandIndices[layer][i]],base=glitchParticlePoint(w,h,side,row,i,t,level,layer),q=glitchParticleCombined(glitchWaveRipple(glitchLocalDisplacement(base,w,h,side,local,t,i,row),w,h,side,local,t,i,row),local,layer,t*1.6+i*.19+row*.24);
     q.ellipse=glitchParticleEllipse(q,stride);if(!glitchParticleVisible(q,q.ellipse,w,h))continue;pts.push(q);total+=q.alpha;
    }
    if(!pts.length)continue;
    // A dim, finite halo followed by the smaller luminous core. Both use
    // the same projected point and depth; no blur creates a connecting band.
    const {batches,sums}=glitchParticleBatches(pts,total);
    for(let mode=0;mode<3;mode++){
     const halo=mode===0,selected=batches[mode];if(!selected.length)continue;
     g.beginPath();
     for(const q of selected){const a=q.ellipse,k=halo?a.halo:.86,rx=a.rx*k,ry=a.ry*k;g.moveTo(q.x+a.cos*rx,q.y+a.sin*rx);g.ellipse(q.x,q.y,rx,ry,q.angle,0,TAU);}
     const alpha=sums[mode]/selected.length;
     const tone=glitchParticleBatchTone(hue,mode,alpha);g.fillStyle='hsla('+tone.hue+',97%,'+tone.light+'%,'+(alpha*(halo?.29:1))+')';g.fill();
    }
   }
  }finally{g.restore();}
  // Depth of field: the distant layer alone receives a sub-pixel softening.
  // Near points remain individually visible and sharply separated.
  c.save();try{c.globalCompositeOperation='screen';c.globalAlpha=1;c.filter=layer===0?'blur('+Math.max(.45,u*.00125)+'px)':'none';c.drawImage(glitchFieldSurface,0,0,w,h);}finally{c.restore();}
 }
}
export function glitchChromaticTrace(pts,s,h,t){const high=clamp(s.high||0),mid=clamp(s.mid||0),a=clamp(.6*high+.4*mid);return pts.map(([x,y],i)=>{const f=i/Math.max(1,pts.length-1),v=clamp(Number(s.bands?.[Math.min(63,Math.floor(f*64))])||0),d=h*.007*a*v*Math.sin(Math.PI*f)*(.75+.25*Math.sin(t*11+i*.31));return {x,y,d};});}
export function glitchChromaticEdges(p){return p.slice(0,-1).map((a,i)=>({a,b:p[i+1],power:Math.max(a.d,p[i+1].d)}));}
export function glitchPeakLocalTrace(pts,s){return pts.slice(0,-1).map((p,i)=>{const f=i/Math.max(1,pts.length-1),v=clamp(Number(s.bands?.[Math.min(63,Math.floor(f*64))])||0);return {p,q:pts[i+1],alpha:.37*v};});}
function glitchPeakLocalInk(c,pts,s,u){const p=glitchPeakLocalTrace(pts,s);c.save();c.strokeStyle='#ffffff';c.lineWidth=Math.max(.6,u*.009);for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const q of p){if(q.alpha<=0||Math.min(2,Math.floor(q.alpha/.37*3))!==bin)continue;c.moveTo(...q.p);c.lineTo(...q.q);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
function glitchColorTrace(c,pts,s,h,u,t){const p=glitchChromaticEdges(glitchChromaticTrace(pts,s,h,t));if(!p.some(v=>v.power>0))return;c.save();c.globalCompositeOperation='screen';c.lineWidth=Math.max(.6,u*.0022);for(const side of [-1,1]){c.strokeStyle=side<0?'#8ce4ff':'#ff83bd';for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const q of p){const v=clamp(q.power/(h*.007));if(v<=0||Math.min(2,Math.floor(v*3))!==bin)continue;c.moveTo(q.a.x,q.a.y+side*q.a.d);c.lineTo(q.b.x,q.b.y+side*q.b.d);sum+=v;n++;}if(n){c.globalAlpha=.45*sum/n;c.stroke();}}}c.restore();}
export function glitchPeakAngle(pts,i){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];if(!a||!b)return 0;const dx=b[0]-a[0],dy=b[1]-a[1];return Math.hypot(dx,dy)>1e-9?Math.atan2(dy,dx):0;}
export function glitchWavePeaks(pts,s,u){const bands=s.bands||[],out=[];for(let j=0;j<64;j++){const v=clamp(Number(bands[j])||0),a=clamp((v-.25)/.75);if(!a)continue;const i=Math.round(j*(pts.length-1)/63),p=pts[i];if(p)out.push({x:p[0],y:p[1],r:u*(.001+.002*a),alpha:.48*a,angle:glitchPeakAngle(pts,i)});}return out;}
export function glitchPeakCore(p){return {r:p.r*.43,alpha:Math.min(1,p.alpha*1.4)};}
export function glitchPeakShoulder(p){return {rx:p.r*1.85,ry:p.r*.48,alpha:p.alpha*.36};}
export function glitchPeakSpectralHalo(peaks){return peaks.map(p=>({x:p.x,y:p.y,rx:p.r*2.7,ry:p.r*.78,alpha:p.alpha*.31,angle:p.angle||0}));}
function glitchPeakHaloInk(c,peaks){const p=glitchPeakSpectralHalo(peaks);c.save();c.globalCompositeOperation='screen';c.fillStyle='#7f9fff';for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const q of p){if(Math.min(2,Math.floor(q.alpha/.1488*3))!==bin)continue;c.moveTo(q.x+q.rx*Math.cos(q.angle),q.y+q.rx*Math.sin(q.angle));c.ellipse(q.x,q.y,q.rx,q.ry,q.angle,0,TAU);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}c.restore();}
function glitchPeakInk(c,pts,s,u){const peaks=glitchWavePeaks(pts,s,u);if(!peaks.length)return;glitchPeakHaloInk(c,peaks);c.save();c.globalCompositeOperation='screen';c.fillStyle='#e9f6ff';for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const p of peaks){if(Math.min(2,Math.floor(p.alpha/.48*3))!==bin)continue;c.moveTo(p.x+p.r,p.y);c.arc(p.x,p.y,p.r,0,TAU);sum+=p.alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}c.fillStyle='#b6dfff';for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const p of peaks){if(Math.min(2,Math.floor(p.alpha/.48*3))!==bin)continue;const q=glitchPeakShoulder(p),a=p.angle||0;c.moveTo(p.x+q.rx*Math.cos(a),p.y+q.rx*Math.sin(a));c.ellipse(p.x,p.y,q.rx,q.ry,a,0,TAU);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}c.fillStyle='#ffffff';for(let bin=0;bin<3;bin++){let sum=0,n=0;c.beginPath();for(const p of peaks){if(Math.min(2,Math.floor(p.alpha/.48*3))!==bin)continue;const q=glitchPeakCore(p);c.moveTo(p.x+q.r,p.y);c.arc(p.x,p.y,q.r,0,TAU);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}c.restore();}
function glitch(c,w,h,s,t,m,img){
 const u=Math.min(w,h),p=glitchPulse(s,t);
 rect(c,0,0,w,h,'#05040b');
 glitchField(c,w,h,s,t,p);
 // The narrow dark channel is produced by the point geometry, not a wide
 // opaque gradient. Preserve the editable title and separate white trace.
 withTextField(c,m,'title',glitchTitleLayout(w,h),(font,opacity)=>drawGlitchTitle(c,m.title,w,h,t,p.title,p.palette,font,opacity),false);
 const samples=glitchWaveSamples(s);
 c.save();try{
  c.lineCap='round';c.lineJoin='round';
  // Slightly offset trails separate only during musical peaks. The main
  // trace remains white, continuous and much less corrupted than the text.
  if(p.wave>0)for(let j=5;j>=1;j--){
   const pts=glitchWaveCurve(s,w,h,t,j,samples);
   c.globalAlpha=p.wave*(.16+.095*(6-j));
   line(c,pts,j%2?'#c7dff9':'#f8d4e4',Math.max(.65,u*.0023));
  }
  const pts=glitchWaveCurve(s,w,h,t,0,samples);glitchColorTrace(c,pts,s,h,u,t);
  c.globalAlpha=.74;c.shadowColor='#c9dfff';c.shadowBlur=u*.012;line(c,pts,'#e5edff',u*.0125);
  c.shadowBlur=0;c.globalAlpha=1;line(c,pts,'#fffaff',u*.0072);glitchWaveFacetInk(c,pts,s,u);glitchPeakInk(c,pts,s,u);glitchPeakLocalInk(c,pts,s,u);
 }finally{c.restore();}
 if(socialShape(w,h))rect(c,0,h*.86,w,h*.14,grad(c,0,h*.86,0,h,[[0,'transparent'],[.62,'#05030ccf'],[1,'#05030cee']]));
 combinedCaption(c,m,['artist','track'],'  —  ',glitchCreditBox(w,h),[{font:'Arial, sans-serif',color:socialShape(w,h)?'#f3f1fa':'#c8c3d3',weight:socialShape(w,h)?'600':'400',alpha:socialShape(w,h)?1:.76}]);
}
export function fmtTime(t){const n=Number.isFinite(t)?Math.max(0,Math.floor(t)):0,seconds=String(n%60).padStart(2,'0');if(n<3600)return Math.floor(n/60)+':'+seconds;return Math.floor(n/3600)+':'+String(Math.floor(n/60)%60).padStart(2,'0')+':'+seconds;}
const lyricCache=new Map();
function lyricAt(str,t){
 if(typeof str!=='string'||!str)return null;
 let entries=lyricCache.get(str);
 if(entries){lyricCache.delete(str);lyricCache.set(str,entries);}
 else{
  entries=[];const offset=Number(str.match(/^\s*\[offset:([+-]?\d+)\]/im)?.[1]||0)/1000;
  for(const line of str.split(/\r\n|\r|\n/)){const prefix=line.match(/^\s*((?:\[\d+:\d+(?:\.\d+)?\])+)/);if(!prefix)continue;const text=line.slice(prefix[0].length).trim();for(const mark of prefix[1].matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)){const time=Number(mark[1])*60+Number(mark[2])+offset;if(Number.isFinite(time))entries.push([time,text]);}}
  entries.sort((a,b)=>a[0]-b[0]);lyricCache.set(str,entries);while(lyricCache.size>8)lyricCache.delete(lyricCache.keys().next().value);
 }
 let lo=0,hi=entries.length;while(lo<hi){const mid=(lo+hi)>>>1;if(entries[mid][0]<=t)lo=mid+1;else hi=mid;}
 return lo?entries[lo-1][1]:null;
}
export function activeLyric(str,t){return lyricAt(str,t)??'';}
export function walkLyric(model,t){
 return lyricAt(model.lyrics,t)??model.title??'';
}
// Manifest keys are data, not inherited JavaScript object properties.
function ownField(values,key){
 return typeof key==='string'&&values!=null&&Object.hasOwn(values,key)?values[key]:undefined;
}
export function layerMedia(a,images){
 return ownField(images,a.field)||ownField(images,a.asset);
}
export function layerText(p,a,m,t){
 const value=ownField(m,a.field)??a.text??'';
 return p.texts?.some(field=>field.id===a.field&&field.type==='lyrics')?activeLyric(value,t):value;
}
export function reactionValue(rule,s){
 let v=0;
 if(rule.channel==='band'){const [lo,hi]=rule.band;for(let i=lo;i<=hi;i++)v+=clamp(Number(s.bands?.[i])||0);v/=hi-lo+1;}
 else if(typeof s[rule.channel]==='number'&&Number.isFinite(s[rule.channel]))v=clamp(s[rule.channel]);
 const threshold=rule.threshold??0;
 if(threshold)v=clamp((v-threshold)/(1-threshold));
 switch(rule.curve){case 'smooth':v=v*v*(3-2*v);break;case 'soft':v=Math.sqrt(v);break;case 'strong':v=v*v;break;}
 return v;
}
// Musical colour mixing is deterministic, with no mutable per-frame state.
const reactionColorCache=new Map();
function reactionColorChannels(hex){
 if(typeof hex!=='string')return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
 let channels=reactionColorCache.get(hex);
 if(channels){reactionColorCache.delete(hex);reactionColorCache.set(hex,channels);return channels;}
 channels=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));reactionColorCache.set(hex,channels);
 if(reactionColorCache.size>128)reactionColorCache.delete(reactionColorCache.keys().next().value);
 return channels;
}
export function reactionColor(base,rule,s){
 if(!rule)return base;
 const a=reactionColorChannels(rule.from),b=reactionColorChannels(rule.to),v=clamp(reactionValue(rule,s)*(rule.gain??1));
 return '#'+a.map((x,i)=>Math.round(x+(b[i]-x)*v).toString(16).padStart(2,'0')).join('');
}
export function waveformPoints(s,w,h,options={}){
 const gain=options.gain??1,count=64,points=[];
 for(let i=0;i<count;i++){
  const index=options.direction==='reverse'?count-1-i:i;
  const v=visualWaveSample(s,index),value=options.rectified?Math.abs(v):v;
  points.push([-w/2+i/(count-1)*w,clamp(value*gain,-1,1)*h/2]);
 }
 return points;
}
function styledWave(c,s,a,w,h,col){
 const o=a.waveform,pts=waveformPoints(s,w,h,o),width=o.thickness??2;
 c.save();try{
  c.shadowColor=col;c.shadowBlur=o.glow??7;
  const paint=points=>{
   if(o.style==='fill'){poly(c,[[-w/2,0],...points,[w/2,0]],col);}
   else if(o.style==='dots'){for(const [x,y] of points)circle(c,x,y,width/2,col);}
   else line(c,points,col,width);
  };
  paint(pts);if(a.mirror)paint(pts.map(([x,y])=>[x,-y]));
 }finally{c.restore();}
}
// Convert an inclusive source band range to equally spaced display bins.
const spectrumPlans=new Map();
function spectrumPlan(lo,hi,count,mirror,reverse){
 const key=[lo,hi,count,Number(mirror),Number(reverse)].join(':');
 if(spectrumPlans.has(key)){const plan=spectrumPlans.get(key);spectrumPlans.delete(key);spectrumPlans.set(key,plan);return plan;}
 const length=hi-lo+1,half=mirror?Math.max(1,count/2):count,plan=[];
 for(let i=0;i<count;i++){
  // Integer numerators avoid rounding a frequency boundary to different
  // bins on opposite sides of an otherwise identical mirrored spectrum.
  if(mirror&&i>=Math.ceil(count/2)){plan.push(plan[count-1-i]);continue;}
  const den=mirror?count:2*count,center=mirror?Math.abs(2*i+1-count):2*i+1,u=reverse?den-center:center;
  if(length<=half){plan.push({index:lo+Math.min(length-1,Math.floor(u*length/den))});continue;}
  let a,b;
  if(mirror){const x=2*i-count,y=2*(i+1)-count;a=x*y<=0?0:Math.min(Math.abs(x),Math.abs(y));b=Math.max(Math.abs(x),Math.abs(y));}
  else{a=2*i;b=2*(i+1);}
  if(reverse)[a,b]=[den-b,den-a];
  a*=length;b*=length;
  const bins=[];
  for(let k=Math.floor(a/den);k<Math.min(length,Math.ceil(b/den));k++)bins.push([lo+k,Math.max(0,Math.min(b,(k+1)*den)-Math.max(a,k*den))]);
  plan.push({bins,divisor:b-a});
 }
 spectrumPlans.set(key,plan);
 while(spectrumPlans.size>128)spectrumPlans.delete(spectrumPlans.keys().next().value);
 return plan;
}
export function spectrumLevels(s,options,count,mirror=false){
 const [lo,hi]=options.band??[0,63],values=new Float32Array(count),threshold=options.threshold??0,gain=options.gain??1;
 const plan=spectrumPlan(lo,hi,count,mirror,options.direction==='reverse');
 for(let i=0;i<count;i++){
  // Mirrored cells are identical; retain the exact rounded Float32 result.
  if(mirror&&i>=Math.ceil(count/2)){values[i]=values[count-1-i];continue;}
  const cell=plan[i];let v=0;
  if(cell.index!==undefined)v=clamp(Number(s.bands[cell.index])||0);
  else{for(const [index,weight] of cell.bins)v+=clamp(Number(s.bands[index])||0)*weight;v/=cell.divisor;}
  if(threshold)v=clamp((v-threshold)/(1-threshold));
  switch(options.curve){case 'smooth':v=v*v*(3-2*v);break;case 'soft':v=Math.sqrt(v);break;case 'strong':v=v*v;break;}
  values[i]=clamp(v*gain);
 }
 return values;
}
function spectrumLayer(c,s,a,w,h,col){
 const count=Math.floor(clamp(a.count??(a.type==='ring'?64:48),8,128)),v=spectrumLevels(s,a.spectrum,count,!!a.mirror);
 if(a.type==='ring'){
  // An explicitly requested physical ratio describes the base ellipse.
  // Without it retain the historical inscribed circular ring.
  const r=Math.min(w,h)/2,rx=a.aspectRatio?w/2:r,ry=a.aspectRatio?h/2:r,reach=a.spectrum.reach??.24;
  for(let i=0;i<count;i++){
   const ang=i/count*TAU,k=1+reach*v[i],x=Math.cos(ang)*rx,y=Math.sin(ang)*ry;
   line(c,[[x,y],[x*k,y*k]],col,a.spectrum.thickness??2);
  }
 }else{
  const step=w/count,gap=a.spectrum.gap??.35,reach=a.spectrum.reach??1;
  for(let i=0;i<count;i++){const bh=Math.max(1,v[i]*h*reach),bw=Math.max(1,step*(1-gap));rect(c,-w/2+i*step+(step-bw)/2,-bh,bw,a.mirror?bh*2:bh,col);}
 }
}
// Fit a fixed physical aspect inside the declared layer rectangle.
export function layerSize(a,w,h){
 let ww=(a.w??1)*w,hh=(a.h??1)*h;
 if(a.aspectRatio){ww=Math.min(ww,hh*a.aspectRatio);hh=Math.min(hh,ww/a.aspectRatio);}
 return [ww,hh];
}
// Bound the shared particle seed cache to the editor's supported density.
const particleSeedPlans=new Map();
function particleSeedValues(k){return {heading:rnd(k+101),travel:rnd(k+73),x:rnd(k+1),y:rnd(k+2),size:rnd(k+9),alpha:rnd(k+31)};}
function particleSeedPlan(seed,count){
 if(!Number.isFinite(seed)||!Number.isInteger(count)||count<1||count>180)return null;
 let plan=particleSeedPlans.get(seed);
 if(plan){particleSeedPlans.delete(seed);particleSeedPlans.set(seed,plan);}
 else{plan=[];particleSeedPlans.set(seed,plan);if(particleSeedPlans.size>16)particleSeedPlans.delete(particleSeedPlans.keys().next().value);}
 for(let i=plan.length;i<count;i++)plan.push(particleSeedValues(i+seed*181));
 return plan;
}
export function particlePositions(s,t,w,h,o,count){
 const speed=o.speed??.04,angle=o.angle??-Math.PI/2,seed=o.seed??0;
 const amount=o.response?clamp(reactionValue(o.response,s)*(o.response.gain??1)):0;
 const span=Math.min(w,h),size=o.size??.003,spread=o.spread??.4;
 const wrap=v=>v-Math.floor(v);
 const out=[],plan=particleSeedPlan(seed,count),pulse=amount*(o.travel??.035)*span;
 for(let i=0;i<count;i++){
  const q=plan?plan[i]:particleSeedValues(i+seed*181),heading=angle+(q.heading-.5)*spread;
  const travel=t*speed*span*(.65+.7*q.travel);
  // A bounded oscillating offset reacts to sound, without integrating frame history.
  const x=wrap(q.x+(travel+pulse)*Math.cos(heading)/w)*w;
  const y=wrap(q.y+(travel+pulse)*Math.sin(heading)/h)*h;
  const r=Math.max(.25,size*span*(.65+.7*q.size)*(1+(o.sizeGain??1)*amount));
  const alpha=clamp((o.opacity??.4)*(.65+.35*q.alpha)+(o.opacityGain??.45)*amount);
  out.push({x,y,r,alpha,heading});
 }
 return out;
}
function styledParticles(c,s,t,w,h,col,a){
 const o=a.particleStyle,count=Math.floor(clamp(a.count??40,1,180)),alpha=c.globalAlpha;
 c.save();try{
  c.beginPath();c.rect(0,0,w,h);c.clip();
  for(const p of particlePositions(s,t,w,h,o,count)){
   c.globalAlpha=alpha*p.alpha;
   if(o.shape==='streak'){
    const length=p.r*(o.length??4);
    line(c,[[p.x-Math.cos(p.heading)*length,p.y-Math.sin(p.heading)*length],[p.x,p.y]],col,p.r*2);
   }else circle(c,p.x,p.y,p.r,col);
  }
 }finally{c.restore();}
}
// Honor explicit physical proportions even for the original light style.
function legacyLayerLight(c,w,h,col,ratio){
 if(!ratio){glow(c,0,0,Math.max(w,h)/2,col);return;}
 c.save();try{c.scale(w/2,h/2);glow(c,0,0,1,col);}finally{c.restore();}
}
function legacyLayerParticles(c,s,t,w,h,col,count,ratio){
 if(!ratio){particle(c,s,t,w,h,col,count);return;}
 c.save();try{
  c.beginPath();c.rect(0,0,w,h);c.clip();
  particle(c,s,t,w,h,col,count);
 }finally{c.restore();}
}
function styledLight(c,s,w,h,col,o){
 const amount=o.response?clamp(reactionValue(o.response,s)*(o.response.gain??1)):0;
 const power=clamp((o.intensity??.7)+(o.intensityGain??.3)*amount);
 const r=1+(o.radiusGain??.25)*amount;
 c.save();try{
  c.scale(w*r/2,h*r/2);
  c.globalAlpha*=power;
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,col);g.addColorStop(o.core??.12,col);g.addColorStop(1,'transparent');
  rect(c,-1,-1,2,2,g);
 }finally{c.restore();}
}
export function layerMotion(a,s,t){
 const clip=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
 const level=key=>typeof s[key]==='number'&&Number.isFinite(s[key])?clip(s[key]):0;
 const legacy=level(a.signal);
 function reaction(name,fallback){
  const r=a.modulations?.[name];if(!r)return legacy*(a[fallback]??0);
  return reactionValue(r,s)*r.gain;
 }
 function idle(name){
  const r=a.animation?.[name];if(!r)return 0;
  const cycles=t/r.period+(r.phase??0),phase=cycles-Math.floor(cycles);
  const v=r.wave==='triangle'?1-4*Math.abs(phase-.5):r.wave==='cosine'?Math.cos(phase*TAU):Math.sin(phase*TAU);
  return v*r.amplitude;
 }
 return {scale:clip(1+reaction('scale','scaleGain')+idle('scale'),.2,3),opacity:clip((a.opacity??1)+reaction('opacity','opacityGain')+idle('opacity')),x:reaction('moveX','moveX')+idle('moveX'),y:reaction('moveY','moveY')+idle('moveY'),rotation:(a.rotation??0)+(a.spin??0)*t+reaction('rotation','rotationGain')+idle('rotation'),signal:legacy};
}
function layers(c,w,h,s,t,m,imgs,p){for(let l of p.layers||[]){let cfg=(w<h?l.portrait:l.landscape)||{},a={...l,...cfg};let x=(a.x??.5)*w,y=(a.y??.5)*h;const [ww,hh]=layerSize(a,w,h);const motion=layerMotion(a,s,t),sig=motion.signal,style=a.type==='text'?textStyle(m,a.field):null;if(style){x+=(style.x??0)*ww/100;y+=(style.y??0)*hh/100;motion.scale*=clamp((style.size??100)/100,.5,2);motion.opacity*=clamp((style.opacity??100)/100);a.font=appearanceFont(style.font)||a.font;}c.save();try{c.globalAlpha=motion.opacity;c.globalCompositeOperation=a.blend||'source-over';c.translate(x+motion.x*w,y+motion.y*h);c.rotate(motion.rotation);c.scale(motion.scale,motion.scale);let col=reactionColor(a.color||'#fff',a.colorReaction,s);switch(a.type){case 'background':{let fill=col;if(a.gradient){let ang=a.gradientAngle??Math.PI/2,dx=Math.cos(ang),dy=Math.sin(ang),r=(Math.abs(dx)*ww+Math.abs(dy)*hh)/2;if(a.gradientMode==='radial'){fill=c.createRadialGradient(0,0,0,0,0,Math.max(1,Math.hypot(ww,hh)/2));for(const stop of a.gradient)fill.addColorStop(stop.at,stop.color);}else fill=grad(c,-dx*r,-dy*r,dx*r,dy*r,a.gradient.map(v=>[v.at,v.color]));}rect(c,-ww/2,-hh/2,ww,hh,fill);break;}case 'video':case 'image':{let im=layerMedia(a,imgs);if(im)picture(c,im,-ww/2,-hh/2,ww,hh,a.shape,1,a.fit);break;}case 'text':{const value=layerText(p,a,m,t);if(a.textLayout||/[\r\n]/.test(value))drawLayerText(c,value,a,ww,hh,(a.size??.05)*h,col,sig);else if((a.h!==undefined&&(a.size??.05)*h*1.2>hh)||((a.w!==undefined||a.h!==undefined||a.aspectRatio)&&!legacyTextFits(c,value,a,ww,hh,(a.size??.05)*h)))drawLayerText(c,value,{...a,textLayout:{wrap:false}},ww,hh,(a.size??.05)*h,col,sig);else label(c,value,0,0,(a.size??.05)*h,{max:ww,color:col,glow:a.glow,blur:8+sig*15,weight:a.weight||'600',font:a.font||'Arial,sans-serif',italic:!!a.italic});break;}case 'bars':if(a.spectrum)spectrumLayer(c,s,a,ww,hh,col);else bands(c,s,-ww/2,0,ww,hh,col,!!a.mirror,Math.floor(clamp(a.count??48,8,128)));break;case 'wave':if(a.waveform)styledWave(c,s,a,ww,hh,col);else wave(c,s,-ww/2,0,ww,hh,col,!!a.mirror);break;case 'ring':{if(a.spectrum){spectrumLayer(c,s,a,ww,hh,col);break;}spectrumLayer(c,s,{...a,spectrum:{reach:.24,thickness:2}},ww,hh,col);break;}case 'light':if(a.lightStyle)styledLight(c,s,ww,hh,col,a.lightStyle);else legacyLayerLight(c,ww,hh,col,a.aspectRatio);break;case 'particles':c.translate(-ww/2,-hh/2);if(a.particleStyle)styledParticles(c,s,t,ww,hh,col,a);else legacyLayerParticles(c,s,t,ww,hh,col,Math.floor(clamp(a.count??40,1,180)),a.aspectRatio);break;}}finally{c.restore();}}}

// Scene 11: layered distressed paper, cyan photo, torn phosphor border,
// chromatic impulses and a transient waveform. Only original procedural art.
export function paperLayout(w,h){
 const p=w<h||!!socialShape(w,h),u=Math.min(w,h),d=p?Math.min(w*.64,h*.43):h*.65,x=p?w*.5:w*.744,tw=p?w*.86:w*.445;
 return {photo:{x:p?w*.5:w*.293,y:p?h*.285:h*.50,w:d,h:d},
 artist:{x,y:p?h*.605:h*.365,w:tw,h:h*.145,size:u*.118,safeInk:true},
 track:{x,y:p?h*.716:h*.483,w:tw*.92,h:h*.092,size:u*.077,safeInk:true},
 wave:{x:x-tw*.42,y:p?h*.815:h*.676,w:tw*.84,h:u*.125},
 clock:{x,y:p?h*.91:h*.795,size:u*.022}};
}
function paperPoly(c,pts){c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.closePath();}
export function paperEdge(b,t,hit=0){
 const pts=[],n=30,half=b.w/2;
 for(let side=0;side<4;side++)for(let i=0;i<n;i++){
  const f=i/n,j=side*n+i,a=(f*2-1)*half,e=half+b.w*(.008*Math.sin(f*17+side*2)+.006*(rnd(j+820)-.5)+(.0025+.009*hit)*Math.sin(t*8.5+f*12+side)+.010*Math.sin(f*7+side*1.65));
  pts.push(side===0?[b.x+a,b.y-e]:side===1?[b.x+e,b.y+a]:side===2?[b.x-a,b.y+e]:[b.x-e,b.y-a]);
 }return pts;
}
export function paperDrive(s){const attack=clamp(.8*(s.onset||0)+.5*(s.beat||0)),body=clamp(.75*(s.bass||0)+.25*(s.sub||0));return {hit:attack,body,energy:clamp(s.energy||0),high:clamp(s.high||0),split:Math.pow(clamp((attack-.16)/.84),1.25)};}
const paperBackgrounds=new Map();
function paperBackground(c,w,h){
 const ratio=w/h,key=ratio.toFixed(4);if(paperBackgrounds.has(key))return paperBackgrounds.get(key);
 const bw=ratio>=1?1024:Math.round(768*ratio),bh=ratio>=1?Math.round(1024/ratio):768,u=Math.min(bw,bh),a=stageCanvas(c,bw,bh),g=a.getContext('2d');
 const base=stageTexture(c,'paper:wall:v2:'+key,bw,bh,(d,i,x,y)=>{
  const v=26*(stageNoise(x*7,y*5,219)-.5)+18*(stageHash(Math.floor(x*bw),Math.floor(y*bh),17)-.5)+11*(stageNoise(x*175,y*58,66)-.5);
  d[i]=clamp(105+v,0,255);d[i+1]=clamp(53+v*.85,0,255);d[i+2]=clamp(104+v*1.05,0,255);d[i+3]=255;
 });g.drawImage(base,0,0);
 const panels=[[-.07,-.08,.21,.18],[.09,-.03,.30,.20],[.35,-.08,.23,.19],[.58,-.08,.22,.16],[.80,-.06,.26,.28],[-.06,.10,.20,.21],[.07,.12,.47,.18],[.55,.09,.15,.16],[.70,.10,.13,.15],[.82,.18,.24,.18],[-.06,.30,.22,.19],[.11,.26,.29,.32],[.39,.26,.18,.28],[.55,.25,.28,.22],[.82,.31,.22,.30],[-.06,.56,.18,.22],[.10,.57,.41,.29],[.49,.54,.19,.17],[.63,.56,.23,.20],[.80,.70,.26,.21],[.10,.83,.35,.23],[.46,.86,.33,.22]];
 for(let i=0;i<panels.length;i++){
  const [px,py,pw,ph]=panels[i],x=px*bw,y=py*bh,ww=pw*bw,hh=ph*bh;
  g.save();g.translate(x,y);g.rotate((rnd(i+84)-.5)*.065);
  const top=Array.from({length:15},(_,j)=>[ww*j/14,(rnd(i*83+j)-.5)*u*.014]),bottom=Array.from({length:15},(_,j)=>[ww*(14-j)/14,hh+(rnd(i*61+j+13)-.5)*u*.026]);
  paperPoly(g,[...top,...bottom]);g.shadowColor='#24152690';g.shadowBlur=u*.014;g.shadowOffsetY=u*.009;g.shadowOffsetX=u*.004;
  g.fillStyle=grad(g,0,0,ww,hh,[[0,'#b37cae80'],[.45,'#9252868b'],[1,'#4a294f80']]);g.fill();g.shadowBlur=0;g.shadowOffsetY=0;g.shadowOffsetX=0;
  line(g,bottom,'#20182c8a',u*.003);line(g,bottom.map(([x,y])=>[x,y-u*.004]),'#cfa2c254',u*.002);
  for(let k=0;k<9;k++){const xx=ww*rnd(i*23+k),yy=hh*rnd(i*31+k);line(g,[[xx,yy],[xx+ww*.16,yy+hh*.08],[xx+ww*.32,yy+hh*.04]],'#ddbac521',u*.002);}
  g.restore();
 }
 for(let i=0;i<21;i++)line(g,[[bw*i/20,0],[bw*i/20,bh]],'#e7b8e31c',.6);
 for(let i=0;i<9;i++)line(g,[[0,bh*i/8],[bw,bh*i/8]],'#b9a3c814',.7);
 for(let i=0;i<5;i++){g.save();g.translate(bw*(.08+i*.22),bh*(.26+i*.11));g.rotate(-.31);rect(g,-bw*.15,-u*.027,bw*.43,u*.054,'#a9c4de18');g.restore();}
 const marks=[[.030,.405,'x','#e7cf53'],[.033,.516,'x','#e7cf53'],[.154,.081,'zig','#f05b9b'],[.568,.101,'x','#f05b9b'],[.704,.086,'+','#e7cf53'],[.746,.136,'+','#e7cf53'],[.951,.112,'star','#f05b9b'],[.984,.254,'x','#f09c50'],[.982,.703,'bolt','#e7cf53'],[.088,.938,'oval','#f05b9b'],[.268,.943,'slash','#f0a052'],[.387,.947,'star','#e7cf53'],[.822,.908,'x','#e7cf53'],[.862,.908,'x','#e7cf53'],[.901,.908,'x','#e7cf53']];
 for(let i=0;i<marks.length;i++){
  const [xx,yy,type,col]=marks[i],r=u*(type==='star'?.045:type==='zig'?.038:.026);
  g.save();g.translate(bw*xx,bh*yy);g.rotate((rnd(i+808)-.5)*.35);g.shadowColor=col;g.shadowBlur=1.4;
  if(type==='oval'){g.beginPath();g.ellipse(0,0,r*1.7,r*.67,-.16,0,TAU);g.strokeStyle=col;g.lineWidth=u*.002;g.stroke();}
  else if(type==='bolt')line(g,[[-r,-r*1.7],[r*.3,-r*.42],[-r*.23,0],[r*.5,0],[-r*.8,r*1.6]],col,u*.002);
  else if(type==='zig')line(g,Array.from({length:8},(_,j)=>[(j-3.5)*r*.7,(j%2?1:-1)*r*.38]),col,u*.002);
  else if(type==='slash')for(let k=0;k<4;k++)line(g,[[k*r*.47-r,r],[k*r*.47-r*.5,-r]],col,u*.002);
  else{const n=type==='star'?4:2;for(let k=0;k<n;k++){const angle=k*Math.PI/n+(type==='x'?.785:0);line(g,[[-r*Math.cos(angle),-r*Math.sin(angle)],[r*Math.cos(angle),r*Math.sin(angle)]],col,u*.0022);}}
  g.restore();
 }
 if(ratio>1.4){
  // Crossed dark adhesive strips below the clock and a hand-drawn curved arrow.
  g.save();g.translate(bw*.714,bh*.86);for(const a of [-.7,.69]){g.save();g.rotate(a);rect(g,-u*.105,-u*.025,u*.21,u*.05,'#231a35ad');g.restore();}g.restore();
  const arrow=Array.from({length:32},(_,i)=>{const f=i/31;return [bw*(.654-.174*f),bh*(.862+.032*Math.sin(f*Math.PI)-.042*f)];});
  line(g,arrow,'#e0a158',u*.004);const end=arrow[arrow.length-1];line(g,[[end[0]+u*.029,end[1]+u*.003],end,[end[0]+u*.009,end[1]+u*.033]],'#e0a158',u*.0035);
 }
 const vg=g.createRadialGradient(bw*.5,bh*.45,u*.18,bw*.5,bh*.48,Math.max(bw,bh)*.67);vg.addColorStop(0,'#00000000');vg.addColorStop(1,'#190d2b9c');rect(g,0,0,bw,bh,vg);
 paperBackgrounds.set(key,a);if(paperBackgrounds.size>6)paperBackgrounds.delete(paperBackgrounds.keys().next().value);return a;
}
let paperDefault=null;
function paperPortrait(c){
 if(paperDefault)return paperDefault;
 const a=stageCanvas(c,512,512),g=a.getContext('2d');
 rect(g,0,0,512,512,grad(g,0,0,512,512,[[0,'#09232e'],[.47,'#124b63'],[1,'#060e23']]));
 for(let i=0;i<32;i++){g.globalAlpha=.17;glow(g,rnd(i+900)*512,rnd(i+901)*512,25+rnd(i+902)*95,i%2?'#187ba5':'#287b8f');}g.globalAlpha=1;
 const shape=(pts,fill)=>{paperPoly(g,pts);g.fillStyle=fill;g.fill()};
 shape([[20,512],[72,365],[152,300],[210,282],[292,292],[357,326],[428,410],[475,512]],grad(g,40,300,460,490,[[0,'#0c263a'],[.46,'#22738a'],[.8,'#0c2940'],[1,'#070e1c']]));
 shape([[202,270],[210,329],[249,355],[291,315],[285,240]],'#1c6477');
 g.beginPath();g.ellipse(246,179,77,106,-.18,0,TAU);g.fillStyle=grad(g,166,112,318,250,[[0,'#123141'],[.5,'#3888a0'],[1,'#103347']]);g.fill();
 g.beginPath();g.ellipse(220,116,74,48,-.31,Math.PI*.9,TAU);g.fillStyle='#081c2c';g.fill();
 shape([[192,142],[205,118],[270,118],[306,153],[297,91],[241,66],[189,89],[163,130]],'#0c2030');
 line(g,[[188,185],[205,183]],'#102434',5);line(g,[[253,181],[274,178]],'#102434',5);line(g,[[235,187],[229,213],[243,219]],'#1c4d61',4);line(g,[[218,243],[251,245]],'#123c50',4);
 g.beginPath();g.ellipse(240,165,93,108,-.12,Math.PI*.92,Math.PI*2.06);g.strokeStyle='#183447';g.lineWidth=16;g.stroke();g.strokeStyle='#3c9fba';g.lineWidth=4;g.stroke();
 for(const [x,y] of [[158,179],[318,167]]){g.beginPath();g.ellipse(x,y,19,35,-.14,0,TAU);g.fillStyle='#0b2538';g.fill();g.strokeStyle='#308ba5';g.lineWidth=4;g.stroke();}
 shape([[360,490],[327,418],[310,357],[289,342],[283,367],[307,431],[317,512]],'#236b80');line(g,[[298,346],[315,305]],'#132a38',11);
 g.beginPath();g.ellipse(318,298,11,19,.36,0,TAU);g.fillStyle='#73aebd';g.fill();
 g.globalAlpha=.20;for(let i=0;i<1700;i++)rect(g,rnd(i+5000)*512,rnd(i+9100)*512,1.5,1.5,i%2?'#5eb1c9':'#07172c');g.globalAlpha=1;
 paperDefault=a;return a;
}
// Cache actual distressed glyph masks; custom fonts still use the shared
// multilingual layout. Three tinted rasters are reused, never read back per frame.
const paperTitleCache=new Map();
function paperTitleMasks(c,value,b,font){
 const key=JSON.stringify([value,b.w,b.h,b.size,font,glitchTitleFontEpoch]);if(paperTitleCache.has(key))return paperTitleCache.get(key);
 const mw=Math.max(1,Math.ceil(b.w*1.8)),mh=Math.max(1,Math.ceil(b.h*1.8)),a=stageCanvas(c,mw,mh),g=a.getContext('2d'),wide=font.startsWith('Impact,')?1.48:1.10;
 g.save();g.scale(mw/(b.w*wide),mh/b.h);
 sceneCaption(g,value,{...b,x:b.w*wide/2,y:b.h/2,w:b.w*wide*.96,h:b.h*.97,size:b.size*1.12,safeInk:true},[{font,weight:'900',color:'#fff'}]);g.restore();
 // Fine vertical worn-ink marks are clipped to actual glyph alpha.
 g.save();g.globalCompositeOperation='destination-out';
 for(let i=0;i<260;i++){const x=rnd(i+1171)*mw,y=rnd(i+1933)*mh,ww=.8+rnd(i+2731)*2.2,hh=mh*(.025+.38*rnd(i+2837));rect(g,x,y,ww,hh,i%5===0?'#000d':'#0008');}g.restore();
 const tint=col=>{const surface=stageCanvas(c,mw,mh),q=surface.getContext('2d');q.drawImage(a,0,0);q.globalCompositeOperation='source-in';rect(q,0,0,mw,mh,col);return surface;};
 const result={warm:tint('#fff4d7'),red:tint('#ff3c66'),cyan:tint('#58eaff'),green:tint('#c4ff48')};
 paperTitleCache.set(key,result);if(paperTitleCache.size>8)paperTitleCache.delete(paperTitleCache.keys().next().value);return result;
}
function paperTitle(c,m,k,b,q,t,small=false){
 const family='Impact, "Arial Narrow", "DejaVu Sans Condensed", "Segoe UI", Arial, sans-serif';
 withTextField(c,m,k,b,custom=>{
  const value=String(m[k]??'').toUpperCase();if(!value)return;
  const mask=paperTitleMasks(c,value,b,custom||family),split=q.split*b.size*.23;
  c.save();try{
   c.translate(b.x,b.y);c.scale(1+.015*q.body,1+.022*q.hit);c.translate(-b.x,-b.y);
   const x=b.x-b.w/2,y=b.y-b.h/2;
   function paint(surface,dx,dy,alpha){c.save();c.globalAlpha*=alpha;c.drawImage(surface,x+dx,y+dy,b.w,b.h);c.restore();}
   if(split>.15){paint(mask.red,split,.045*split,.83);paint(mask.cyan,-split,-.14*split,.86);paint(mask.green,-.22*split,.08*split,.45);}
   c.shadowColor='#ffd3a0';c.shadowBlur=small?4:7;paint(mask.warm,0,0,1);c.shadowBlur=0;
   // Brief horizontal fragments, derived from the same raster, not new text.
   if(q.split>.38){for(let i=0;i<5;i++){const f=(i+.3)/5,sh=b.h*.035,dy=y+f*b.h,dx=split*.64*Math.sin(t*22+i*2.9);c.save();c.beginPath();c.rect(x-b.size*.22,dy,b.w+b.size*.44,sh);c.clip();paint(mask.cyan,dx,0,q.split*.68);c.restore();}}
  }finally{c.restore();}
 });
}
const paperWavePlan=Array.from({length:128},(_,i)=>{const f=i/127;return {f,idx:Math.min(63,Math.floor(f*64)),env:.07+.93*Math.exp(-f*8.2),burst:Math.exp(-Math.pow((f-.095)/.077,2)),tail:Math.pow(Math.abs(Math.sin(f*23.5+1.2)),15),hit:.48*Math.sin(i*2.73)+.32*Math.sin(i*1.43),tailSin:Math.sin(i*2.13)};});
export function paperWavePoints(s,b,t){const q=paperDrive(s);return paperWavePlan.map((p,i)=>{const {f,idx,env,burst}=p,a=interpolatedWave(s,f),band=clamp(s.bands?.[idx]||0);const tail=p.tail*band*.11*(.4+.6*q.energy);const v=env*(a*(.34+.36*q.body)+Math.sin(i*2.37+t*14)*band*.16)+burst*q.hit*p.hit+tail*p.tailSin;return [b.x+f*b.w,b.y+b.h*clamp(v,-1,1)];});}
function paperFront(c,w,h,b,edge,t,q){
 const u=Math.min(w,h);
 // Semi-transparent crossed tape and fine scratches follow the paper corners.
 for(const [sx,sy] of [[-1,-1],[1,1]]){
  const x=b.x+sx*b.w*.48,y=b.y+sy*b.h*.48;c.save();c.translate(x,y);c.rotate(sx*.78);
  rect(c,-u*.075,-u*.035,u*.15,u*.07,'#ced2db15');
  line(c,[[-u*.075,-u*.035],[u*.075,-u*.035]],'#e4e8f03c',.8);
  for(let i=0;i<8;i++){const f=rnd(i+1190),yy=(rnd(i+1234)-.5)*u*.062;line(c,[[-u*.085*f,yy],[u*.09*f,yy+u*.022*(f-.5)]],'#d8e9ea5c',.55+f*.7);}c.restore();
 }
 // Translucent diagonal light bands travel continuously across the paper and portrait.
 for(let i=0;i<3;i++){const phase=t*.19+i*1.93,cy=h*(.5+.39*Math.sin(phase)),strength=(.023+.085*q.energy+.14*q.split)*(.55+.45*Math.cos(phase));
  c.save();c.translate(w*.5,cy);c.rotate(-.29+.14*Math.sin(phase*.73));
  rect(c,-w*.86,-u*.073,w*1.72,u*.146,grad(c,0,-u*.073,0,u*.073,[[0,'#b9d7f200'],[.35,'rgba(184,212,235,'+strength+')'],[.62,'rgba(233,190,143,'+(strength*.76)+')'],[1,'#e1c4b500']]));c.restore();}
 // Registration lines cross every optical layer, including the portrait.
 c.save();for(let i=1;i<24;i++){const x=w*i/24;line(c,[[x,0],[x,h]],i%5===0?'#cbd4e02c':'#cbd4e016',.55);}
 for(let i=1;i<10;i++)line(c,[[0,h*i/10],[w,h*i/10]],'#decce514',.45);
 c.restore();
 // Low-density moving dust / lens bokeh with stable seeded trajectories.
 for(let i=0;i<14;i++){const f=rnd(i+381),x=w*((rnd(i+121)+t*(.006+.006*f))%1),y=h*((rnd(i+545)+t*(.003+.003*f))%1);c.save();c.globalAlpha=(.11+.23*q.energy+.24*q.hit)*(.3+.7*f);glow(c,x,y,u*(.006+.036*f),i%3===0?'#f9cf9c':i%3===1?'#b4deec':'#f5a3cd');c.restore();}
}
function paperBody(c,w,h,s,t,m,img){
 const q=paperDrive(s),l=paperLayout(w,h),u=Math.min(w,h),b=l.photo,edge=paperEdge(b,t,q.hit),drift=u*.0035*Math.sin(t*.82);
 c.drawImage(paperBackground(c,w,h),0,0,w,h);
 for(let i=0;i<4;i++){const x=w*(.1+.27*i)+Math.sin(t*.44+i)*u*.05,y=h*(.15+.22*(i%3));c.save();c.globalAlpha=.08+.20*q.energy+.09*q.hit;glow(c,x,y,u*(.16+.10*rnd(i+75)),i%2?'#fba44f':'#66b9ea');c.restore();}
 c.save();c.translate(drift,-drift*.35);
 paperPoly(c,edge);c.shadowColor='#180e2bcd';c.shadowBlur=u*.034;c.shadowOffsetY=u*.012;c.fillStyle='#15232a';c.fill();c.shadowBlur=0;c.shadowOffsetY=0;
 c.save();paperPoly(c,edge);c.clip();
 const photo=img.cover||paperPortrait(c),iw=photo.naturalWidth||photo.videoWidth||photo.width,ih=photo.naturalHeight||photo.videoHeight||photo.height,scale=Math.max(b.w/iw,b.h/ih)*(1.06+.045*q.body),dw=iw*scale,dh=ih*scale;
 if(img.cover)drawPhoto(c,photo,b.x-dw/2,b.y-dh/2,dw,dh);else c.drawImage(photo,b.x-dw/2,b.y-dh/2,dw,dh);
 c.globalCompositeOperation='multiply';rect(c,b.x-b.w/2,b.y-b.h/2,b.w,b.h,'#84c3db');c.globalCompositeOperation='source-over';
 rect(c,b.x-b.w/2,b.y-b.h/2,b.w,b.h,grad(c,b.x,b.y-b.h/2,b.x,b.y+b.h/2,[[0,'#15395a28'],[.52,'#2e8f9d12'],[1,'#07122785']]));
 for(let i=0;i<10;i++){const x=b.x-b.w/2+b.w*rnd(i+723),y=b.y-b.h/2+b.h*rnd(i+849);line(c,[[x,y],[x+b.w*.18,y-b.h*.06]],'#e3faff22',.8);}
 c.restore();
 if(q.split>.025)for(const [col,sign] of [['#ff546a',1],['#32d8ff',-1],['#c6ff43',.35]]){c.save();c.translate(sign*q.split*u*.007,sign*q.split*u*.003);paperPoly(c,edge);c.strokeStyle=col;c.globalAlpha=.36+.50*q.split;c.lineWidth=u*.003;c.shadowColor=col;c.shadowBlur=u*.011;c.stroke();c.restore();}
 paperPoly(c,edge);c.strokeStyle='#f5fcf3';c.lineWidth=u*.0028;c.shadowColor='#acecff';c.shadowBlur=u*.005;c.stroke();c.shadowBlur=0;
 for(let i=0;i<edge.length;i+=2){const [x,y]=edge[i],r=rnd(i+200)*u*.003;line(c,[[x,y],[x+r,y-r*.6]],'#ffffffa0',.7);}
 c.restore();
 paperTitle(c,m,'artist',l.artist,q,t);paperTitle(c,m,'track',l.track,q,t,true);
 const pts=paperWavePoints(s,l.wave,t),width=u*.0018;
 c.save();c.globalCompositeOperation='screen';const upper=pts.map(([x,y])=>[x,l.wave.y-Math.abs(y-l.wave.y)]),lower=pts.map(([x,y])=>[x,l.wave.y+Math.abs(y-l.wave.y)]);paperPoly(c,[...upper,...lower.reverse()]);c.fillStyle='#ffb5e9bd';c.shadowColor='#ff358f';c.shadowBlur=u*.025;c.fill();line(c,pts,'#ff6bbf7a',width*6);c.shadowBlur=u*.009;line(c,pts,'#ff8bcc',width*2.6);
 if(q.split>.03){line(c,pts.map(([x,y])=>[x-q.split*u*.005,y+q.split*u*.004]),'#ffce56',width);line(c,pts.map(([x,y])=>[x+q.split*u*.005,y-q.split*u*.004]),'#61d8ff',width);}
 line(c,upper,'#fff9f3',width*.75);line(c,lower,'#fff9f3',width*.75);line(c,pts,'#fff9f3',width);c.restore();
 label(c,fmtTime(t)+(Number.isFinite(s.duration)&&s.duration>0?' - '+fmtTime(s.duration):''),l.clock.x,l.clock.y,l.clock.size,{font:'monospace',weight:'400',color:'#dbcbd8',max:l.wave.w});
 paperFront(c,w,h,b,edge,t,q);
 for(let i=0;i<28;i++){const f=rnd(i+451),x=((rnd(i+452)*w+t*(2+f*7))%w),y=((rnd(i+453)*h+t*(1+f*4))%h);c.globalAlpha=(.05+.2*q.high)*f;circle(c,x,y,.55+f*u*.0025,'#fff0df');}c.globalAlpha=1;
}

// On a real attack, chromatic displacement belongs to the whole optical
// image, including handwritten marks, paper edges, clock and photo. Channel
// reconstruction uses two reusable surfaces, no getImageData in the renderer.
let paperComposite=null,paperChannel=null;
export function paperChromaticOffsets(s,w,h,t){
 const q=paperDrive(s),u=Math.min(w,h),a=q.split*u*.014;
 return [[a,.16*a*Math.sin(t*13)],[-.16*a,.06*a],[-a,-.12*a*Math.sin(t*13)]];
}
function paper(c,w,h,s,t,m,img){
 const q=paperDrive(s);if(q.split<.035)return paperBody(c,w,h,s,t,m,img);
 const pw=Math.max(1,Math.round(w)),ph=Math.max(1,Math.round(h));
 paperComposite=glitchSurface(c,paperComposite,pw,ph);paperChannel=glitchSurface(c,paperChannel,pw,ph);
 const g=paperComposite.getContext('2d'),k=paperChannel.getContext('2d');
 g.save();try{g.setTransform(pw/w,0,0,ph/h,0,0);g.clearRect(0,0,w,h);paperBody(g,w,h,s,t,m,img);}finally{g.restore();}
 const offsets=paperChromaticOffsets(s,w,h,t);
 c.save();try{
  rect(c,0,0,w,h,'#000');c.globalCompositeOperation='lighter';
  for(let i=0;i<3;i++){
   k.save();try{k.setTransform(1,0,0,1,0,0);k.globalCompositeOperation='source-over';k.drawImage(paperComposite,0,0);k.globalCompositeOperation='multiply';rect(k,0,0,pw,ph,['#ff0000','#00ff00','#0000ff'][i]);}finally{k.restore();}
   const [dx,dy]=offsets[i],pad=Math.max(Math.abs(dx),Math.abs(dy));
   // Extend by a small amount to avoid introducing black strips at the edge.
   c.drawImage(paperChannel,dx-pad,dy-pad,w+2*pad,h+2*pad);
  }
 }finally{c.restore();}
}

 // Scene 12: chromatic frequency pillars, volumetric projection, rippling water.
 // The source bars and their reflection use the same optical surface.
export function prismLayout(w,h){
 const u=Math.min(w,h),compact=w/h<1.4,hy=h*(compact?.60:.646),left=w*(compact?.065:.092),right=w*(compact?.935:.908);
 return {hy,left,right,reach:hy-h*.12,count:72,artist:{x:w/2,y:h*.829,w:w*.76,h:h*.068,size:u*.054,safeInk:true},track:{x:w/2,y:h*.873,w:w*.76,h:h*.052,size:u*.035,safeInk:true},title:{x:w/2,y:h*.073,w:w*.72,h:h*.070,size:u*.052,safeInk:true},clock:{x:w/2,y:h*.951,w:w*.72,h:h*.035,size:u*.025,safeInk:true}};
}
export function prismHue(f){
 const stops=[[0,54],[.12,64],[.20,110],[.36,110],[.43,48],[.49,20],[.57,-14],[.72,-26],[.81,-160],[1,-174]];
 for(let i=1;i<stops.length;i++){const [x,b]=stops[i], [a,c]=stops[i-1];if(f<=x)return ((c+(b-c)*clamp((f-a)/(x-a)))%360+360)%360;}return 186;
}
const prismBarPlan=Array.from({length:72},(_,i)=>{
 const f=i/71,p=f*63,j=Math.floor(p),k=p-j,taper=.055+.945*Math.exp(-f*5.9),mid=.57*Math.exp(-Math.pow((f-.615)/.068,2));
 return {j,k,gain:clamp(taper+mid,.09,1),attack:Math.exp(-f*22),prominence:.22+.53*Math.exp(-Math.pow((f-.615)/.08,2)),hue:prismHue(f)};
});
export function prismBars(s,w,h){
 const l=prismLayout(w,h),step=(l.right-l.left)/(l.count-1),out=[],low=clamp(.65*(s.bass||0)+.35*(s.sub||0));
 for(let i=0;i<l.count;i++){
  const q=prismBarPlan[i],{j,k,gain}=q;
  const a=clamp(Number(s.bands?.[j])||0),b=clamp(Number(s.bands?.[Math.min(63,j+1)])||0),v=a+(b-a)*k;
  const before=clamp(Number(s.bands?.[Math.max(0,j-1)])||0),after=clamp(Number(s.bands?.[Math.min(63,j+2)])||0);
  const prominence=Math.max(0,v-(before+after)*.5),local=Math.pow(v,1.9)*gain,attack=Math.pow(v,1.25)*q.attack*low*.22;
  const level=clamp(local+attack+Math.pow(prominence,1.4)*q.prominence),height=level*l.reach;
  out.push({x:l.left+i*step,y:l.hy-height,height,level,hue:q.hue,width:step*.31});
 }
 return out;
}
// Select a small number of actual peaks. Beam geometry is attached to the
// corresponding bar top; no pile of 72 full-width translucent polygons.
export function prismBeams(bars,w,h){
 const zones=[[0,.15,-1],[.15,.43,-1],[.43,.52,-1],[.52,.77,1],[.77,1.001,1]],out=[];
 for(const [lo,hi,side] of zones){
  let top=null,second=null;
  // Only the two strongest eligible peaks are needed; ties retain the first index.
  for(let i=0;i<bars.length;i++){const b=bars[i],f=i/(bars.length-1);if(f>=lo&&f<hi&&b.level>.025&&(!top||b.level>top.b.level))top={b,i};}
  if(!top)continue;
  for(let i=0;i<bars.length;i++){const b=bars[i],f=i/(bars.length-1);if(f>=lo&&f<hi&&b.level>.025&&Math.abs(i-top.i)>=5&&b.level>top.b.level*.72&&(!second||b.level>second.b.level))second={b,i};}
  const chosen=second?[top,second]:[top];
  for(let k=0;k<chosen.length;k++){
   const {b}=chosen[k],outer=side<0?Math.max(0,b.x-w*(.22+.28*b.level)):Math.min(w,b.x+w*(.22+.28*b.level));
   const reach=Math.abs(outer-b.x),tipY=Math.max(0,b.y-reach*(.27+.62*b.level));
   out.push({x:b.x,y:b.y,outer,tipY,base:b.y+b.height,hue:b.hue,level:b.level,alpha:(k?.54:1)*(.07+.29*b.level)});
  }
 }
 return out;
}
// A continuous perspective surface refracts the actual reflected light raster.
const prismWaterDepthPlan=Array.from({length:77},(_,i)=>.23*i/76+.77*Math.pow(i/76,1.68));
export function prismWaterRows(w,h,t,level=0){
 const {hy}=prismLayout(w,h),depth=h-hy,n=76,rows=[];
 const positions=prismWaterDepthPlan.map(value=>depth*value),sources=positions.map(y=>hy-Math.min(hy-.5,y*(.79+.32*y/depth)));
 for(let i=0;i<n;i++){
  const y0=positions[i],y1=positions[i+1],f=(y0+y1)*.5/depth,sy=sources[i+1],sh=sources[i]-sy;
  const phase=f*62-t*2.15,phase2=f*139+t*3.1,phase3=f*221-t*1.43;
  const wave=.56*Math.sin(phase)+.29*Math.sin(phase2)+.15*Math.sin(phase3);
  const crest=.5+.5*Math.cos(phase+.46*Math.sin(phase2));
  rows.push({y:hy+y0,h:y1-y0,sy,sh,shift:w*(.0004+.024*Math.pow(f,1.12))*wave,spread:1+.08*f,alpha:Math.exp(-1.65*f)*(.37+.61*Math.pow(crest,.82)),blur:.12+f*1.6,f,phase,phase2,phase3});
 }
 return rows;
}
export function prismWaterTiles(row,w,t){
 const count=8,nodes=[];
 for(let i=0;i<=count;i++){
  const x=i/count,edge=Math.sin(Math.PI*x);
  const local=.54*Math.sin(x*13+row.phase)+.29*Math.sin(x*31-row.phase2)+.17*Math.sin(x*53+row.phase3);
  const warp=edge*(row.shift/w+.035*Math.pow(row.f,1.18)*local);
  nodes.push({x,src:i===0?0:i===count?1:clamp(x+warp)});
 }
 const out=[];
 for(let i=0;i<count;i++){
  const a=nodes[i],b=nodes[i+1],x=(a.x+b.x)*.5;
  const slope=.5+.5*Math.sin(x*21+row.phase+.38*Math.sin(x*11+row.phase2));
  const crest=.5+.5*Math.cos(x*9-row.phase2);
  out.push({x:a.x*w,w:(b.x-a.x)*w,sx:a.src*w,sw:(b.src-a.src)*w,alpha:clamp(row.alpha*(.66+.30*slope+.20*crest)),shine:Math.pow(crest,3)});
 }
 return out;
}
let prismLightSurface=null,prismBeamSurface=null,prismReflectionSource=null,prismWaterSurface=null;
function prismWater(c,w,h,l,t,energy,light,beam){
 const hy=l.hy,depth=h-hy;
 // Bounded resolution, two reusable surfaces, no per-frame pixel readback.
 const rw=Math.max(1,Math.min(960,Math.ceil(w))),rh=Math.max(1,Math.ceil(rw*hy/w)),wh=Math.max(1,Math.ceil(rw*depth/w));
 prismReflectionSource=glitchSurface(c,prismReflectionSource,rw,rh);
 prismWaterSurface=glitchSurface(c,prismWaterSurface,rw,wh);
 const src=prismReflectionSource.getContext('2d'),dst=prismWaterSurface.getContext('2d');
 src.save();try{
  src.setTransform(1,0,0,1,0,0);src.clearRect(0,0,rw,rh);src.translate(0,rh);src.scale(1,-1);
  src.globalAlpha=.43;src.drawImage(beam,0,0,rw,rh);
  src.globalAlpha=1;src.globalCompositeOperation='screen';src.drawImage(light,0,0,rw,rh);
 }finally{src.restore();}
 dst.save();try{
  dst.setTransform(1,0,0,1,0,0);dst.clearRect(0,0,rw,wh);
  rect(dst,0,0,rw,wh,grad(dst,0,0,0,wh,[[0,'#0d111b'],[.26,'#121724'],[.65,'#111723'],[1,'#080c13']]));
  dst.globalCompositeOperation='screen';
  for(const row of prismWaterRows(w,h,t,energy)){
   const y=(row.y-hy)*wh/depth,dy=row.h*wh/depth;
   const sy=Math.max(0,(hy-row.sy-row.sh)*rh/hy),sh=Math.min(row.sh*rh/hy,rh-sy);
   // Shared integer destination boundaries prevent gaps and double bright seams.
   const ya=Math.round(y),yb=Math.min(wh,Math.round(y+dy));if(yb<=ya||sh<=0)continue;
   for(const tile of prismWaterTiles(row,w,t)){
    const dx=tile.x*rw/w,dw=tile.w*rw/w,sx=tile.sx*rw/w,sw=tile.sw*rw/w;
    dst.globalAlpha=tile.alpha;dst.drawImage(prismReflectionSource,sx,sy,sw,sh,dx,ya,dw,yb-ya);
    // Same-source specular stretch, localized to wave crests.
    if(row.f>.055&&tile.shine>.45){
     dst.globalAlpha=tile.alpha*.22*tile.shine;
     const extra=rw*.013*row.f,lo=Math.max(0,sx-extra),hi=Math.min(rw,sx+sw+extra);
     dst.drawImage(prismReflectionSource,lo,sy,hi-lo,sh,dx,ya,dw,Math.max(.6,(yb-ya)*.47));
    }
   }
  }
  dst.globalAlpha=1;dst.globalCompositeOperation='source-over';
  // Small neutral grazing highlights, never artificial black bands.
  for(let i=0;i<72;i++){
   const d=(i+.7)/72,f=d*d,x=rw*(stageHash(i,2,1451)*1.14-.07),yy=wh*f+wh*.008*Math.sin(t*(1.05+.40*f)+i*2.1);
   const len=rw*(.045+.21*stageHash(i,3,1452))*(.38+.62*f);
   const ribbon=grad(dst,x,yy,x+len,yy,[[0,'rgba(113,144,170,0)'],[.40,'rgba(113,144,170,'+(.018+.065*f)+')'],[1,'rgba(113,144,170,0)']]);
   dst.beginPath();dst.moveTo(x,yy);dst.quadraticCurveTo(x+len*.43,yy-wh*.003*(.25+f),x+len,yy+.2);dst.strokeStyle=ribbon;dst.lineWidth=.35+f*.85;dst.stroke();
  }
 }finally{dst.restore();}
 c.drawImage(prismWaterSurface,0,hy,w,depth);
}
const prismBackdropCache=new Map();
function prismBackdrop(c,w,h){
 const key=(w/h).toFixed(4);if(prismBackdropCache.has(key))return prismBackdropCache.get(key);
 const bw=768,bh=Math.max(1,Math.round(bw*h/w)),a=stageCanvas(c,bw,bh),g=a.getContext('2d');
 const t=stageTexture(c,'prism:back:v2:'+key,bw,bh,(d,i,x,y)=>{
  const n=stageNoise(x*8,y*9,991)*.62+stageNoise(x*42,y*28,992)*.28+stageHash(Math.floor(x*bw),Math.floor(y*bh),993)*.10;
  const folds=Math.pow(Math.max(0,Math.sin(x*22+y*1.3)),5)*Math.exp(-Math.pow((x-.80)/.31,2));
  const v=Math.exp(-Math.pow((x-.64)/.42,2)-Math.pow((y-.38)/.48,2));
  d[i]=Math.round(7+v*(13+17*n+8*folds));d[i+1]=Math.round(8+v*(15+19*n+9*folds));d[i+2]=Math.round(11+v*(22+32*n+22*folds));d[i+3]=255;
 });g.drawImage(t,0,0);
 // An abstract, original dim fabric silhouette, not a copied photograph.
 const u=Math.min(bw,bh);g.save();g.globalAlpha=.28;
 for(let i=0;i<9;i++){const x=bw*(.52+i*.061);g.beginPath();g.moveTo(x-bw*.12,0);g.bezierCurveTo(x+bw*.07,bh*.18,x-bw*.09,bh*.46,x+bw*.04,bh*.69);g.lineTo(x+bw*.14,bh*.69);g.bezierCurveTo(x+bw*.04,bh*.41,x+bw*.17,bh*.13,x+bw*.04,0);g.closePath();g.fillStyle=grad(g,x-bw*.05,0,x+bw*.12,0,[[0,'#0a111f'],[.53,'#34415b'],[1,'#090a10']]);g.fill();}g.restore();
 // Broad irregular fabric volumes, kept barely visible behind the light.
 g.save();g.globalAlpha=.36;
 g.beginPath();g.moveTo(bw*.63,-bh*.04);g.bezierCurveTo(bw*.63,bh*.12,bw*.59,bh*.23,bw*.50,bh*.39);g.bezierCurveTo(bw*.48,bh*.49,bw*.51,bh*.61,bw*.54,bh*.65);g.lineTo(bw*.90,bh*.65);g.bezierCurveTo(bw*.96,bh*.49,bw*.87,bh*.22,bw*.88,-bh*.04);g.closePath();
 g.fillStyle=grad(g,bw*.50,0,bw*.92,bh*.45,[[0,'#111725'],[.50,'#3b374e'],[.74,'#232b42'],[1,'#0a0b13']]);g.fill();g.restore();
 const v=g.createRadialGradient(bw*.60,bh*.44,u*.1,bw*.55,bh*.48,Math.max(bw,bh)*.69);v.addColorStop(0,'#00000000');v.addColorStop(1,'#030305ce');rect(g,0,0,bw,bh,v);
 prismBackdropCache.set(key,a);if(prismBackdropCache.size>4)prismBackdropCache.delete(prismBackdropCache.keys().next().value);return a;
}
function prismColor(h,a=1,l=62){return 'hsla('+h+',100%,'+l+'%,'+a+')'}
function prism(c,w,h,s,t,m,img){
 const l=prismLayout(w,h),u=Math.min(w,h),hy=l.hy,bars=prismBars(s,w,h),pw=Math.ceil(w),ph=Math.ceil(hy),energy=clamp(s.energy||0);
 c.drawImage(prismBackdrop(c,w,h),0,0,w,h);
 if(img.background){
  const im=img.background,iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height,scale=Math.max(w/iw,hy/ih);
  if(iw>0&&ih>0){c.save();c.beginPath();c.rect(0,0,w,hy);c.clip();c.globalAlpha=.47;drawPhoto(c,im,(w-iw*scale)/2,(hy-ih*scale)/2,iw*scale,ih*scale);c.restore();rect(c,0,0,w,hy,grad(c,0,0,0,hy,[[0,'#03050aaa'],[.57,'#070a1788'],[1,'#05061188']]));}
 }
 rect(c,0,hy,w,h-hy,grad(c,0,hy,0,h,[[0,'#060711'],[.45,'#10121e'],[1,'#08090e']]));
 prismLightSurface=glitchSurface(c,prismLightSurface,pw,ph);
 const g=prismLightSurface.getContext('2d');g.save();
 try{
  g.setTransform(pw/w,0,0,ph/hy,0,0);g.clearRect(0,0,w,hy);
  // Beam light is a separate translucent optical plane. Only selected
  // local peaks cast rays, preventing a solid curtain during dense audio.
  prismBeamSurface=glitchSurface(c,prismBeamSurface,pw,ph);
  const bg=prismBeamSurface.getContext('2d');bg.save();
  try{
   bg.setTransform(pw/w,0,0,ph/hy,0,0);bg.clearRect(0,0,w,hy);
   for(const b of prismBeams(bars,w,h)){
    const beam=bg.createLinearGradient(b.x,b.y,b.outer,b.tipY);
    beam.addColorStop(0,prismColor(b.hue,b.alpha,50));beam.addColorStop(.68,prismColor(b.hue,b.alpha*.68,43));beam.addColorStop(1,prismColor(b.hue,b.alpha*.22,40));
    bg.beginPath();bg.moveTo(b.x,hy);bg.lineTo(b.x,b.y);bg.lineTo(b.outer,b.tipY);bg.lineTo(b.outer,hy);bg.closePath();bg.fillStyle=beam;bg.fill();
    bg.save();bg.globalAlpha=b.level*.18;glow(bg,b.x,b.y,u*(.024+.07*b.level),prismColor(b.hue,1,52));bg.restore();
   }
  }finally{bg.restore();}
  for(let i=0;i<bars.length;i++){
   const b=bars[i],bh=Math.max(u*.010,b.height),x=b.x-b.width/2,y=hy-bh-u*.004;
   if(b.level>.008){g.save();g.globalAlpha=.13+.50*b.level;glow(g,b.x,hy-u*.013,u*(.016+.11*b.level),prismColor(b.hue,1,53));g.restore();}
   g.beginPath();g.roundRect(x,y,b.width,bh,Math.min(b.width*.45,bh*.5));
   g.lineWidth=Math.max(.7,u*.00165);g.shadowColor=prismColor(b.hue,1,55);g.shadowBlur=u*(.005+.011*b.level);
   g.strokeStyle=prismColor(b.hue,.86,63);g.stroke();g.shadowBlur=0;
   g.fillStyle=prismColor(b.hue,.035+.12*b.level,53);g.fill();
   g.strokeStyle=prismColor(b.hue,.7,79);g.lineWidth=Math.max(.35,u*.0005);g.stroke();
  }
 }finally{g.restore();}
 // Upper light plane and lower water share the same current sources.
 c.save();try{c.globalCompositeOperation='screen';c.drawImage(prismBeamSurface,0,0,w,hy);c.drawImage(prismLightSurface,0,0,w,hy);}finally{c.restore();}
 prismWater(c,w,h,l,t,energy,prismLightSurface,prismBeamSurface);
 rect(c,0,hy-u*.0012,w,u*.0025,'#060810b8');
 const caption=(k,b,weight,color)=>withTextField(c,m,k,b,font=>sceneCaption(c,m[k],b,[{font:font||'Arial, "Segoe UI", sans-serif',weight,color,glow:'#080a10',blur:2}]));
 caption('title',l.title,'800','#f6f7fc');caption('artist',l.artist,'800','#f6f6f8');caption('track',l.track,'400','#e4e4ed');
 const clock=fmtTime(t)+(Number.isFinite(s.duration)&&s.duration>0?' - '+fmtTime(s.duration):'');
 sceneCaption(c,clock,l.clock,[{font:'Arial, sans-serif',weight:'400',color:'#9b9da8'}]);
}


 // Scene 14: a rainy, foggy lake, original procedural landscape and dock.
export function lakeLayout(w,h){const compact=w/h<1.4,u=Math.min(w,h),hy=h*.83;return {hy,deck:h*.879,personX:w*(compact?.30:.287),personY:h*.868,personScale:u*.131,artist:{x:w*.5,y:h*.245,w:w*(compact?.75:.40),h:h*.053,size:u*.027,safeInk:true},track:{x:w*.5,y:h*.278,w:w*(compact?.70:.35),h:h*.031,size:u*.013,safeInk:true},wave:{x:w*.5,y:h*.303,w:w*(compact?.38:.117),amp:u*.065}}}
const lakeWavePlan=Array.from({length:128},(_,i)=>{const f=i/127,k=f*63,j=Math.floor(k);return {f,j,d:k-j,next:Math.min(j+1,63),env:Math.pow(Math.max(0,Math.sin(f*Math.PI)),1.2),peak:Math.exp(-Math.pow((f-.615)/.044,2)),point:Math.pow(Math.abs(Math.sin(i*2.17)),5)};});
export function lakeWave(s,w,h){const b=lakeLayout(w,h).wave,out=[],bass=clamp(.72*(s.bass||0)+.28*(s.sub||0)),attack=clamp(.7*(s.onset||0)+.4*(s.beat||0));for(const p of lakeWavePlan){const {f,j,d,next,env,peak,point}=p,raw=(Number(s.wave?.[j])||0)*(1-d)+(Number(s.wave?.[next])||0)*d,band=clamp((Number(s.bands?.[j])||0)*(1-d)+(Number(s.bands?.[next])||0)*d),v=clamp(env*(Math.pow(Math.min(1,Math.abs(raw)),2)*(.035+.15*bass)+Math.pow(band,2)*.075+peak*attack*(.09+.83*point)));out.push([b.x-b.w/2+b.w*f,b.y+b.amp*v]);}return out;}
const lakeReflectionPlan=Array.from({length:60},(_,i)=>{const f=i/60,g=(i+1)/60;return {f,g,gFactor:.98+.42*g,fFactor:.98+.42*f,phaseA:f*23,phaseB:f*79,phaseC:f*51,shift:.00005+.0017*f,alpha:.94-.18*f};});
export function lakeReflectionRows(w,h,t){const hy=lakeLayout(w,h).hy,d=h-hy,dy=d/60,out=[];for(const p of lakeReflectionPlan){const y=hy+d*p.f,src=hy-d*p.g*p.gFactor,end=hy-d*p.f*p.fFactor,phase=Math.sin(p.phaseA+t*.94)+.23*Math.sin(p.phaseB-t*1.15);out.push({y,dy,src,sh:end-src,shift:w*p.shift*phase,alpha:p.alpha*(.96+.035*Math.sin(p.phaseC+t*.85)**2)});}return out;}
export function lakePostLayout(w,h){const u=Math.min(w,h),coords=[[.009,.180,.033,.952],[.035,.169,.023,.953],[.065,.173,.026,.950],[.090,.200,.037,.951],[.140,.164,.026,.950],[.181,.187,.037,.956],[.250,.185,.030,.952],[.264,.162,.021,.950],[.319,.141,.024,.954],[.345,.119,.023,.955],[.373,.137,.024,.956],[.401,.093,.022,.956],[.428,.137,.021,.955],[.464,.102,.024,.955],[.648,.126,.022,.956],[.686,.164,.022,.954],[.929,.142,.026,.959]];return coords.slice(0,8).map(([f,height,width,contact],i)=>({x:w*f,contact:h*contact,height:h*Math.max(.048,height-.052),width:u*width*.83,seed:i+400,ring:i===1||i===5})).filter(p=>p.x+p.width*.8<lakeLayout(w,h).personX);}
const lakeCache=new Map();
function lakeTree(c,x,y,h,w,col,seed){
 const lean=w*(stageHash(seed,0,963)-.5)*.24,at=f=>x+lean*(1-f);
 c.fillStyle=col;paperPoly(c,[[x-w*.035,y],[x+w*.035,y],[at(0)+w*.012,y-h],[at(0)-w*.012,y-h]]);c.fill();
 c.beginPath();
 for(let k=0;k<28;k++){const f=(k+.65)/28,cy=y-h+h*f,cx=at(f),span=w*(.032+.49*Math.pow(f,.77))*(.66+.60*stageHash(seed,k,964));
  for(const side of [-1,1]){const wing=span*(.68+.45*stageHash(seed,k+side*31,965)),drop=h*(.014+.034*stageHash(seed,k,966));
   c.moveTo(cx,cy-h*.026);c.quadraticCurveTo(cx+side*wing*.50,cy-drop*.24,cx+side*wing,cy+drop);
   c.lineTo(cx+side*wing*.68,cy+drop*.88);c.lineTo(cx+side*wing*.83,cy+drop*1.28);c.lineTo(cx+side*wing*.42,cy+drop*.94);
   c.quadraticCurveTo(cx+side*wing*.22,cy+drop*1.05,cx,cy+h*.035);c.closePath();
  }
 }c.fill();
 for(let k=0;k<20;k++){const z=.12+.83*stageHash(seed,k,969),side=k%2?1:-1,xx=at(z)+side*w*z*(.29+.20*stageHash(seed,k,970)),yy=y-h+h*z;c.fillRect(xx,yy,Math.max(.35,w*.025),Math.max(.45,h*.018));}
}
export function lakeSunLight(x,y){
 const dx=(x-.866)/.125,dy=(y-.633)/.145,r2=dx*dx+dy*dy;
 return .56*Math.exp(-r2*.56)+.44*Math.exp(-r2*2.6);
}
export function lakeFogDensity(x,y,layer=0){
 const warp=(stageNoise(x*4.2,y*5.1,1170+layer)-.5)*.08;
 const n=clamp(.52*stageNoise(x*4.6,(y+warp)*21,1173+layer*13)+.32*stageNoise(x*10.5,(y+warp)*37,1174+layer*13)+.16*stageNoise(x*27,(y+warp)*71,1175+layer*13));
 const cy=[.75,.825,.62][layer]+.022*(stageNoise(x*5,layer,1185)-.5),width=[.115,.045,.18][layer];
 return clamp(Math.exp(-Math.pow((y-cy)/width,2))*Math.pow(n,1.45)*1.46*(.70+.30*stageNoise(x*3.5,layer*.8,1183)));
}
function lakeFogTexture(c,key,layer,bw,bh){
 return stageTexture(c,'lake:fog:v6:'+key+':'+layer,bw,bh,(d,i,x,y)=>{
  const v=lakeFogDensity(x,y,layer),sun=lakeSunLight(x,y);
  d[i]=157+47*sun;d[i+1]=181+33*sun;d[i+2]=194+22*sun;d[i+3]=255*v*[.56,.68,.23][layer];
 });
}
function lakeBackground(c,w,h){
 const key=(w/h).toFixed(4);if(lakeCache.has(key))return lakeCache.get(key);
 const bw=Math.max(480,Math.min(1200,Math.round(w))),bh=Math.max(300,Math.round(bw*h/w)),l=lakeLayout(bw,bh),hy=l.hy,im=stageCanvas(c,bw,bh),g=im.getContext('2d');
 const tex=stageTexture(c,'lake:sky:v6:'+key,bw,bh,(d,i,x,y)=>{
  const yy=y+.025*Math.sin(x*8)+.035*stageNoise(x*8,y*5,286),n=.48*stageNoise(x*4.8,yy*6.8,271)+.26*stageNoise(x*9,yy*13,272)+.15*stageNoise(x*22,yy*29,273)+.065*stageNoise(x*51,yy*65,275)+.045*stageHash(Math.floor(x*bw),Math.floor(y*bh),274);
  const ambient=clamp(.31+.49*n+.11*y),light=lakeSunLight(x,y)*(.76+.24*stageNoise(x*10,y*13,1190));
  const exposure=clamp(light*1.19+lakeFogDensity(x,y,2)*.18);
  const base=[43+111*ambient,64+110*ambient,85+106*ambient],white=[251,253,246];
  for(let k=0;k<3;k++)d[i+k]=base[k]+(white[k]-base[k])*exposure;d[i+3]=255;
 });g.drawImage(tex,0,0);
 const fogs=[0,1,2].map(i=>lakeFogTexture(c,key,i,Math.min(bw,640),Math.min(bh,420)));
 g.drawImage(fogs[2],0,0,bw,bh);
 // Several spatial layers of conifers; each has its own ground height,
 // luminance, irregular silhouette and distance haze.
 for(let layer=0;layer<3;layer++){
  const count=[156,132,94][layer],base=hy-bh*(.070-layer*.026),color=['#778c9d','#5e788b','#456274'][layer];
  g.save();g.globalAlpha=[.38,.53,.70][layer];
  g.beginPath();g.moveTo(0,base+bh*.014);
  for(let i=0;i<=160;i++){const f=i/160,yy=base-bh*(.013+.031*stageNoise(f*13,layer,931)+.015*stageNoise(f*30,layer,932));g.lineTo(bw*f,yy);}
  g.lineTo(bw,hy+bh*.005);g.lineTo(0,hy+bh*.005);g.closePath();g.fillStyle=color;g.fill();
  for(let i=0;i<count;i++){
   const f=(i+.83*stageHash(i,layer,1201))/count,crest=.36+.78*stageNoise(f*12,layer,474),opening=1-.78*Math.exp(-Math.pow((f-.865)/.073,2)),hh=bh*(.025+.193*Math.pow(stageHash(i,layer,1204),2.6))*crest*opening,xx=f*bw,yy=base-bh*(.013+.031*stageNoise(f*13,layer,931)+.015*stageNoise(f*30,layer,932))+bh*.014;
   // Far-right silhouettes stand taller against the bright opening.
   lakeTree(g,xx,yy,hh,hh*(.24+.28*rnd(i+17)),color,i+layer*117);
  }g.restore();
  if(layer<2){g.save();g.globalAlpha=layer===0?.54:.44;g.drawImage(fogs[0],0,0,bw,bh);g.restore();}
 }
 // The near right-hand island has broad-crowned deciduous trees and trunks,
 // irregular clearings with transmitted backlight, and a thin water contact.
 g.save();g.globalAlpha=.86;
 const col='#496778';
 for(let i=0;i<23;i++){const f=.742+i*.0118,x=bw*f,y=hy-bh*.003,hh=bh*(.046+.074*rnd(i+921)),rw=hh*(.27+.38*rnd(i+541));
  g.fillStyle=col;g.fillRect(x-rw*.040,y-hh,rw*.08,hh);
  for(let k=0;k<3;k++){const dx=(rnd(i*37+k)-.5)*rw*.85;line(g,[[x,y-hh*.24],[x+dx,y-hh*.70]],col,Math.max(.5,rw*.055));}
  for(let k=0;k<65;k++){const a=stageHash(i,k,1213)*TAU,r=Math.sqrt(stageHash(i,k,1214)),dx=Math.cos(a)*rw*r,dy=Math.sin(a)*hh*.24*r,sz=rw*(.055+.115*stageHash(i,k,1215));g.fillStyle=k%7===0?'#577787':col;g.beginPath();g.ellipse(x+dx,y-hh*.85+dy,sz,sz*.80,0,0,TAU);g.fill();}
 }
 for(const [f,hh] of [[.758,.157],[.815,.205],[.904,.224],[.982,.176]])lakeTree(g,bw*f,hy,bh*hh,bh*.052,col,Math.round(f*1000));
 g.fillStyle='#405a65';g.fillRect(bw*.71,hy-bh*.003,bw*.29,bh*.008);g.restore();
 g.save();g.globalAlpha=.82;g.drawImage(fogs[0],0,0,bw,bh);g.globalAlpha=.52;g.drawImage(fogs[1],0,0,bw,bh);g.restore();
 const result={im,bw,bh,fogs};lakeCache.set(key,result);if(lakeCache.size>4)lakeCache.delete(lakeCache.keys().next().value);return result;
}
function lakePost(c,x,y,h,w,seed){
 const lean=(rnd(seed)-.5)*w*.56;
 paperPoly(c,[[x-w*.5,y],[x+w*.5,y],[x+w*.45+lean,y-h*.97],[x+w*.22+lean,y-h],[x-w*.13+lean,y-h*1.02],[x-w*.46+lean,y-h*.98]]);
 c.fillStyle=grad(c,x-w*.5,y,x+w*.5,y,[[0,'#405868'],[.31,'#607887'],[.66,'#536b7c'],[1,'#3c5465']]);c.fill();
 for(let i=0;i<12;i++){const xx=x+(rnd(seed+i*9)-.5)*w*.82,yy=y-h*(.27+.68*rnd(seed*7+i));line(c,[[xx,yy],[xx+lean*.45,yy+h*.13],[xx+lean*.62,Math.min(y,yy+h*.34)]],i%3?'#293f4c55':'#b1bfc04c',Math.max(.45,w*.022));}
 paperPoly(c,[[x-w*.46+lean,y-h*.98],[x-w*.27+lean,y-h*1.015],[x+w*.35+lean,y-h*1.02],[x+w*.46+lean,y-h]]);c.fillStyle='#697e8b';c.fill();
}
export function lakePersonPose(t){
 const hip=[-.095,.015],breath=.021*Math.sin(t*1.48),nod=.032*Math.sin(t*.87+.8),lean=.025*Math.sin(t*1.12+.3)+.012*Math.sin(t*1.48);
 const legs=[0,1].map(i=>{const knee=[.245-i*.065,.112+i*.046],swing=.16+.32*Math.sin(t*2.65+i*1.48)+.07*Math.sin(t*4.9+i*.8),length=.34-i*.013,ankle=[knee[0]+length*Math.sin(swing),knee[1]+length*Math.cos(swing)],footAngle=-.13+.23*swing;
 return {hip:[hip[0]-i*.035,hip[1]+i*.035],knee,ankle,toe:[ankle[0]+.145*Math.cos(footAngle),ankle[1]+.145*Math.sin(footAngle)],length,swing};});
 return {hip,breath,nod,lean,legs};
}
function lakePersonFallback(c,l,t){
 const s=l.personScale,p=lakePersonPose(t);
 c.save();try{c.translate(l.personX,l.personY);c.scale(s*.91,s);
 const shape=(points,col)=>{c.beginPath();for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;if(i===0){const z=points.at(-1);c.moveTo((z[0]+a[0])/2,(z[1]+a[1])/2);}c.quadraticCurveTo(a[0],a[1],mx,my);}c.closePath();c.fillStyle=col;c.fill();};
 const limb=(a,b,wa,wb,col)=>{const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),nx=-dy/len,ny=dx/len;shape([[a[0]+nx*wa,a[1]+ny*wa],[b[0]+nx*wb,b[1]+ny*wb],[b[0]-nx*wb,b[1]-ny*wb],[a[0]-nx*wa,a[1]-ny*wa]],col);};
 for(const i of [1,0]){
  const {hip,knee,ankle,toe}=p.legs[i],near=i===0,cloth=grad(c,hip[0]-.14,hip[1],knee[0]+.12,ankle[1],[[0,near?'#536879':'#344a5c'],[.37,near?'#3d5567':'#2d4354'],[1,'#203545']]);
  limb(hip,knee,.112,.091,cloth);limb(knee,ankle,.087,.061,cloth);
  c.beginPath();c.ellipse(knee[0],knee[1],.085,.085,0,0,TAU);c.fillStyle=near?'#3d5364':'#2b4051';c.fill();
  line(c,[[hip[0]+.01,hip[1]-.065],[knee[0]-.04,knee[1]-.047],[ankle[0]-.026,ankle[1]-.075]],'#9caab042',.013);
  for(let k=0;k<4;k++){const z=.18+k*.18,xx=knee[0]+(ankle[0]-knee[0])*z,yy=knee[1]+(ankle[1]-knee[1])*z;line(c,[[xx-.045,yy-.025],[xx+.037,yy+.008]],'#1a2f4070',.011);}
  shape([[ankle[0]-.065,ankle[1]-.035],[ankle[0]+.05,ankle[1]-.025],[toe[0]-.025,toe[1]+.018],[toe[0]+.035,toe[1]+.05],[toe[0]+.017,toe[1]+.077],[ankle[0]-.067,ankle[1]+.068]],grad(c,ankle[0]-.04,ankle[1]-.05,toe[0],toe[1]+.07,[[0,'#384b58'],[.45,'#263744'],[1,'#101d29']]));
  line(c,[[ankle[0]-.045,ankle[1]+.055],[toe[0],toe[1]+.059]],'#84929a78',.012);
 }
 const b=p.breath,n=p.nod;c.save();c.translate(0,b);
 shape([[-.265,.052],[-.32,-.06],[-.305,-.22],[-.22,-.37],[-.075,-.47],[.095,-.49],[.168,-.39],[.115,-.25],[.04,-.115],[.12,.005],[-.03,.072]],grad(c,-.28,-.44,.17,.07,[[0,'#ad5155'],[.24,'#873943'],[.58,'#643039'],[1,'#382c39']]));
 shape([[-.25,-.14],[-.16,-.10],[-.06,-.075],[.085,.004],[-.02,.047],[-.20,.022]],'#50313b');
 c.save();c.translate(.17,-.45+n);c.rotate(.40+n);
 shape([[-.17,.025],[-.19,-.105],[-.115,-.19],[.015,-.208],[.126,-.16],[.168,-.035],[.119,.105],[.018,.148],[-.12,.111]],grad(c,-.16,-.20,.16,.14,[[0,'#a64b50'],[.40,'#73313c'],[1,'#3c2c37']]));
 shape([[.074,-.096],[.14,-.052],[.135,.060],[.094,.121],[.034,.071]],'#352831');
 shape([[.109,-.025],[.16,.024],[.143,.055],[.145,.078],[.095,.109],[.073,.048]],grad(c,.10,-.03,.15,.10,[[0,'#ae8c7f'],[1,'#56484a']]));
 line(c,[[-.145,-.08],[-.08,-.16],[.034,-.177],[.111,-.123]],'#d07c765e',.015);c.restore();
 const shoulder=[-.075,-.33],elbow=[.06,-.12],wrist=[.275,-.015-b*.35];
 limb(shoulder,elbow,.094,.071,grad(c,-.19,-.36,.16,-.05,[[0,'#a14a50'],[.48,'#79343d'],[1,'#4f2c37']]));
 limb(elbow,wrist,.069,.043,grad(c,.025,-.15,.29,.025,[[0,'#7b363f'],[.53,'#6a303a'],[1,'#462a34']]));
 shape([[wrist[0]-.03,wrist[1]-.025],[wrist[0]+.065,wrist[1]-.003],[wrist[0]+.090,wrist[1]+.038],[wrist[0]+.056,wrist[1]+.055],[wrist[0]-.007,wrist[1]+.028]],grad(c,.23,-.04,.37,.06,[[0,'#bda094'],[1,'#765b57']]));
 for(const a of [[[-.27,-.18],[-.18,-.13],[-.10,-.09]],[[-.19,-.34],[-.08,-.41],[.02,-.45]],[[-.22,-.08],[-.09,-.04],[.02,-.04]],[[.03,-.21],[.08,-.16],[.12,-.12]],[[.10,-.11],[.19,-.064],[.26,-.044]]])line(c,a,'#bc6b6a65',.014);
 c.restore();}finally{c.restore();}
}
// Original generated art: separately cut upper silhouette and articulated shin/boot.
export const LAKE_PERSON_ASSET='lake-person.webp';
export function lakePersonArtPose(t){
 const p=lakePersonPose(t);
 // Seat stays fixed at the dock. The thighs remain fixed; upper torso moves
 // above the hip, and each shin rotates independently about its own knee.
 return {hip:p.hip,lean:p.lean,breath:p.breath,legs:p.legs.map((leg,i)=>({knee:[.235-i*.075,.105+i*.018],rotation:-leg.swing,scale:i===0?1:.94}))};
}
function lakePerson(c,l,t,photo){
 if(!photo||photo.width!==160||photo.height!==140){lakePersonFallback(c,l,t);return;}
 const p=lakePersonArtPose(t),s=l.personScale;
 c.save();try{
  c.translate(l.personX,l.personY);c.scale(s*.91,s);
  // Draw the rear leg first; use the same painted fabric with a cooler shadow.
  for(const i of [1,0]){const leg=p.legs[i];c.save();c.translate(...leg.knee);c.rotate(leg.rotation);c.scale(leg.scale,leg.scale);
   if(i===1)c.filter='brightness(0.76)';
   c.drawImage(photo,105,0,52,100,-.092,-.068,.263,.507);c.restore();}
  // The raster includes the thighs. A smooth upper-body-only deformation,
  // tapering to zero at the seated pelvis, leaves the knees and seat anchored.
  const sx=0,sy=0,sw=101,sh=137,x=-.43,y=-.755,dw=.794,dh=.933,n=24;
  for(let i=0;i<n;i++){
   const f=i/n,g=(i+1)/n,upper=Math.pow(1-(f+g)*.5,2);
   const shift=p.lean*upper,dy=p.breath*upper;
   c.drawImage(photo,sx,sy+f*sh,sw,(g-f)*sh,x+shift,y+f*dh+dy,dw,(g-f)*dh+.002);
  }
 }finally{c.restore();}
}
function lakeRing(c,x,deck,u){const yy=deck+u*.013,rx=u*.026,ry=u*.034;c.beginPath();c.ellipse(x,yy,rx,ry,0,0,TAU);c.strokeStyle='#3e5667';c.lineWidth=u*.010;c.stroke();c.beginPath();c.ellipse(x,yy,rx*.82,ry*.82,0,0,TAU);c.strokeStyle='#768b96';c.lineWidth=u*.0035;c.stroke();for(let k=0;k<4;k++){const a=k*Math.PI/2;line(c,[[x+Math.cos(a)*rx*.80,yy+Math.sin(a)*ry*.80],[x+Math.cos(a)*rx*1.11,yy+Math.sin(a)*ry*1.11]],'#536e7b',u*.0045);}}
function lakeDock(c,w,h,l,t,photo){
 const u=Math.min(w,h),deck=l.deck,end=l.personX+u*.045;
 c.save();
 const surface=[[-w*.02,deck-u*.022],[end-u*.012,deck-u*.019],[end,deck+u*.001],[-w*.02,deck+u*.011]];
 paperPoly(c,surface);c.fillStyle=grad(c,0,deck-u*.022,0,deck+u*.011,[[0,'#9babb0'],[.45,'#788b94'],[1,'#455d6c']]);c.fill();
 c.save();paperPoly(c,surface);c.clip();
 for(let i=0;i<28;i++){const x=end*i/28;line(c,[[x-u*.009,deck-u*.022],[x+u*.009,deck+u*.011]],'#344c596e',Math.max(.5,u*.0015));for(let k=0;k<3;k++){const xx=x+end/28*stageHash(i,k,1232);line(c,[[xx,deck-u*.018+k*u*.006],[xx+end/32,deck-u*.017+k*u*.006]],'#c3cfcf33',Math.max(.35,u*.0007));}}
 c.restore();
 paperPoly(c,[[-w*.02,deck+u*.009],[end,deck+u*.001],[end,deck+u*.021],[-w*.02,deck+u*.030]]);c.fillStyle=grad(c,0,deck,0,deck+u*.030,[[0,'#6e8490'],[.37,'#465e6e'],[1,'#304957']]);c.fill();
 line(c,[[0,deck+u*.009],[end,deck+u*.001]],'#b2c2c58e',u*.0022);
 for(let i=0;i<5;i++){const x=w*(.025+i*.061);if(x>end)continue;rect(c,x-u*.015,deck+u*.020,u*.030,u*.029,'#2c4352');line(c,[[x-u*.012,deck+u*.025],[x+u*.010,deck+u*.025]],'#80949d60',u*.001);}

 const posts=lakePostLayout(w,h);
 // Each pole is reflected about its own water contact, never about the bottom edge.
 for(const post of posts){const {x,contact,height,width,seed,ring}=post;
  const extent=ring?u*.044:width;c.save();c.beginPath();c.rect(x-extent,contact,extent*2,h-contact);c.clip();c.globalAlpha=.42;
  c.translate(u*.0007*Math.sin(t*1.1+seed),2*contact);c.scale(1,-1);lakePost(c,x,contact,height,width,seed);if(ring)lakeRing(c,x,deck,u);c.restore();
 }
 for(const post of posts){const {x,contact,height,width,seed,ring}=post;lakePost(c,x,contact,height,width,seed);
  if(ring)lakeRing(c,x,deck,u);
 }
 const contact=Math.min(h,l.personY+l.personScale*.58);
 c.save();c.beginPath();c.rect(l.personX-u*.065,contact,u*.15,h-contact);c.clip();c.globalAlpha=.36;c.translate(u*.001*Math.sin(t*1.6),contact*2);c.scale(1,-1);lakePerson(c,l,t,photo);c.restore();
 lakePerson(c,l,t,photo);c.restore();
}
export function lakeBirdLayout(w,h,t){const u=Math.min(w,h),phase=((t%16)+16)%16,lead=1.30-.093*phase;return [[0,0],[.007,.012],[.022,.057],[.025,.070],[.039,.119]].map(([dx,dy],i)=>({x:w*(lead+dx),y:h*(.420+dy+.006*Math.sin(t*1.8+i)),size:u*(.0065-.0005*i),flap:.32+.55*Math.sin(t*6.4+i*.82)}));}
// Fixed particle identities; no per-frame random seed calculations.
const lakeWaterSeeds=Array.from({length:130},(_,i)=>[rnd(i+171),rnd(i+412),rnd(i+642)]);
const lakeRingSeeds=Array.from({length:24},(_,i)=>[rnd(i+233),rnd(i+609),rnd(i+851),rnd(i+310)]);
const lakeRainSeeds=Array.from({length:330},(_,i)=>[rnd(i+279),rnd(i+902),rnd(i+215)]);
let lakeDockSurface=null;
function lake(c,w,h,s,t,m,images){
 const l=lakeLayout(w,h),u=Math.min(w,h),{hy}=l,{im,bw,bh,fogs}=lakeBackground(c,w,h);
 c.drawImage(im,0,0,w,h);
 rect(c,0,hy,w,h-hy,grad(c,0,hy,0,h,[[0,'#a2b6bf'],[.40,'#9eb4bf'],[1,'#839eac']]));
 // Reflect the actual sky and tree raster; depth-dependent ripples preserve
 // the island's contact line and dissolve reflected silhouettes.
 c.save();c.beginPath();c.rect(0,hy,w,h-hy);c.clip();
 for(const row of lakeReflectionRows(w,h,t)){c.globalAlpha=row.alpha;c.save();c.translate(row.shift,row.y+row.dy);c.scale(1,-1);c.drawImage(im,0,row.src*bh/h,bw,row.sh*bh/h,-w*.006,0,w*1.012,row.dy+.25);c.restore();}
 c.restore();
 rect(c,0,hy,w,h-hy,grad(c,0,hy,0,h,[[0,'rgba(192,214,222,.27)'],[.45,'rgba(192,214,222,.09)'],[1,'rgba(192,214,222,0)']]));
 // Weather remains independent of music; only the waveform reacts.
 // Fine grazing water texture and expanding rain impact rings.
 for(let i=0;i<130;i++){const [f,rx,rw]=lakeWaterSeeds[i],x=w*rx,y=hy+(h-hy)*f,ww=w*(.008+.038*rw)*(.35+f),yy=y+u*.0015*Math.sin(t*1.7+i);
  c.globalAlpha=.035+.105*f;line(c,[[x,yy],[x+ww*.47,yy-u*.0006],[x+ww,yy]],i%3?'#c5d4d7':'#536e80',u*(.00055+.00065*f));}
 c.globalAlpha=1;
 for(let i=0;i<24;i++){const [f,rx,rs,rp]=lakeRingSeeds[i],x=w*rx,y=hy+(h-hy)*f,phase=(t*(.52+.32*rs)+rp)%1,r=u*(.002+.017*phase)*(.25+.75*f);
  c.globalAlpha=(1-phase)*.15;c.beginPath();c.ellipse(x,y,r,r*.24,0,0,TAU);c.strokeStyle='#d6e4e8';c.lineWidth=u*.00065;c.stroke();}
 c.globalAlpha=1;
 // Advect continuous textured layers without radial puffs.
 c.save();c.beginPath();c.rect(0,0,w,hy+(h-hy)*.30);c.clip();
 for(let i=0;i<2;i++){const shift=w*.022*Math.sin(t*(.16+i*.065)+i*2.3);c.globalAlpha=i===0?.36:.23;c.drawImage(fogs[i],-w*.055+shift,0,w*1.11,h);}
 c.restore();
 const pw=Math.ceil(w),ph=Math.ceil(h);lakeDockSurface=glitchSurface(c,lakeDockSurface,pw,ph);
 const dg=lakeDockSurface.getContext('2d');dg.save();try{dg.setTransform(pw/w,0,0,ph/h,0,0);dg.clearRect(0,0,w,h);lakeDock(dg,w,h,l,t,images?.[LAKE_PERSON_ASSET]);}finally{dg.restore();}
 // Local post and figure reflections were already painted onto this layer.
 c.drawImage(lakeDockSurface,0,0,w,h);
 // Near and distant rain streaks; positions depend on absolute time.
 for(let i=0;i<330;i++){const [f,rx,ry]=lakeRainSeeds[i],xx=w*((rx+t*(.003+.004*f))%1),yy=h*((ry+t*(.19+.38*f))%1),len=u*(.018+.054*f);
  c.globalAlpha=(.035+.14*f)*Math.min(1,yy/(u*.04),(h-yy)/(u*.04));line(c,[[xx,yy],[xx+u*.0006*f,yy+len]],'#cedce2',Math.max(.40,u*.00055*f));}
 c.globalAlpha=1;
 // A small flock crosses the bright sky, with phase-shifted wingbeats.
 for(const {x,y,size:sz,flap} of lakeBirdLayout(w,h,t)){
  if(x+sz<0||x-sz>w)continue;c.globalAlpha=.70;c.beginPath();c.moveTo(x-sz,y-flap*sz*.5);c.quadraticCurveTo(x-sz*.45,y-flap*sz,x,y);c.quadraticCurveTo(x+sz*.4,y-flap*sz,x+sz,y-flap*sz*.45);c.strokeStyle='#3b5665';c.lineWidth=Math.max(.65,u*.0014);c.stroke();}
 c.globalAlpha=1;
 const caption=(key,box,weight)=>withTextField(c,m,key,box,font=>sceneCaption(c,m[key],box,[{font:font||'"Courier New", "DejaVu Sans Mono", monospace',weight,color:'#f0f3f1',glow:'#9fb7c2',blur:2}]));
 caption('artist',l.artist,'400');caption('track',l.track,'400');
 const wave=lakeWave(s,w,h),base=l.wave.y;
 c.save();c.globalAlpha=.56;paperPoly(c,[[wave[0][0],base],...wave,[wave.at(-1)[0],base]]);c.fillStyle='#d4e1e4';c.fill();line(c,wave,'#e6eff0',u*.0011);line(c,[[wave[0][0],base],[wave.at(-1)[0],base]],'#c5d8de',u*.0008);c.restore();
}


 // Scene 15: original snowy forest, illuminated spruce and seated viewer.
export function christmasLayout(w,h){const u=Math.min(w,h),compact=w/h<1.4;return {u,ground:h*.845,treeX:w*.5,treeTop:h*.202,treeBase:h*.965,treeWidth:Math.min(w*.44,h*.84),personX:w*.5,personScale:Math.min(h*.405,w*.55),personBase:h*1.012,topperY:h*.202-u*.039,title:{x:w*.5,y:h*.345,w:w*(compact?.91:.53),h:h*.292,size:u*.245,safeInk:true},subtitle:{x:w*.5,y:h*.650,w:w*(compact?.73:.32),h:h*.292,size:u*.255,safeInk:true}};}
export function christmasPulse(s){return clamp(.62*(s.onset||0)+.30*(s.beat||0)+.28*(s.bass||0)+.08*(s.sub||0));}
const christmasBarPlan=Array.from({length:22},(_,k)=>{const side=Math.floor(k/11),i=k%11,f=(i+.5)/11,bin=side===0?i:10-i;return {side,bin,x:side===0?.045+.265*f:.69+.265*f,focus:.16+.84*Math.exp(-Math.pow((f-.50)/.17,2)),sway:Math.sin(i*1.7+side)};});
const christmasBarBins=Array.from({length:11},(_,bin)=>[Math.floor(bin*64/11),Math.floor((bin+1)*64/11)]);
export function christmasBars(w,h,s){const l=christmasLayout(w,h),out=[],bass=clamp(s.bass||0),attack=clamp(Math.max(s.onset||0,s.beat||0));const peaks=christmasBarBins.map(([lo,hi])=>{let value=0;for(let j=lo;j<hi;j++)value=Math.max(value,clamp(Number(s.bands?.[j])||0));return Math.pow(value,1.16);});for(const p of christmasBarPlan){const peak=peaks[p.bin]*p.focus;out.push({x:w*p.x,y:l.ground+l.u*.012+l.u*.004*p.sway,height:l.u*(.004+.318*peak*(.68+.24*bass+.08*attack)),lean:l.u*.0035*(p.side===0?1:-1)});}return out;}
// Keep the original 450 particles and exact arithmetic; random properties do not vary with time.
const christmasSnowSeeds=Array.from({length:450},(_,i)=>{
 const depth=rnd(i+592);
 return {depth,speed:.025+.23*depth*depth,y:rnd(i+442),x:rnd(i+310),radius:.00045+.0049*Math.pow(depth,3.5),size:.72+.48*rnd(i+781),tail:depth>.70?.002+.012*Math.pow(depth,3):0};
});
export function christmasSnow(w,h,t){
 const u=Math.min(w,h),out=[];
 for(let i=0;i<christmasSnowSeeds.length;i++){
  const {depth,speed,y,x,radius,size,tail}=christmasSnowSeeds[i];
  const phase=((y+t*speed)%1+1)%1,xphase=((x+t*.009*(.4+depth)+(.004+.012*depth)*Math.sin(t*(.48+.35*depth)+i))%1+1)%1;
  out.push({x:w*xphase,y:h*(phase*1.12-.06),r:u*radius*size,alpha:(.18+.77*depth)*Math.min(1,phase*16,(1-phase)*16),depth,tail:depth>.70?u*tail:0,angle:.12+.24*Math.sin(t*.9+i),twinkle:.86+.14*Math.sin(t*2.1+i*1.91)});
 }return out;
}
export const CHRISTMAS_ART_ASSET='christmas-art.webp';
export const christmasArtFrames=Object.freeze({tree:[0,0,250,311],forest:[260,0,220,313],santa:[0,368,220,192]});
export function christmasArtLayout(w,h){
 const l=christmasLayout(w,h),height=l.treeBase-l.treeTop,tw=Math.min(l.treeWidth,height*.90),s=l.personScale;
 return {tree:{x:l.treeX-tw/2,y:l.treeTop,w:tw,h:height},santa:{x:l.personX-s*.65,y:l.personBase-s*1.02,w:s*1.30,h:s*1.02},star:{x:l.treeX,y:l.topperY,r:l.u*.052}};
}
function christmasSprite(c,art,key,x,y,w,h,flip=false){
 const frame=christmasArtFrames[key];if(!art||art.width!==480||art.height!==560)return false;
 c.save();if(flip){c.translate(x+w,y);c.scale(-1,1);c.drawImage(art,...frame,0,0,w,h);}else c.drawImage(art,...frame,x,y,w,h);c.restore();return true;
}
function christmasForestTree(c,art,x,y,height,width,seed,warm=false){
 if(!christmasSprite(c,art,warm?'tree':'forest',x-width/2,y-height,width,height,!warm&&seed%2===0))christmasSpruce(c,x,y,height,width,seed,warm);
}
const christmasCache=new Map();
// Original layered evergreen: no horizontal tier bands. Each bough has
// an irregular silhouette, branchlets, dark undergrowth and local snow caps.
function christmasSpruce(c,x,y,height,width,seed,warm=false){
 const top=y-height,rand=(j,k)=>stageHash(j,k,seed),levels=warm?26:height>180?22:15,lean=(rand(1,9)-.5)*width*.13;
 const cx=f=>x+lean*(1-f),snow=warm?['#4d443d','#73685e','#a19a8d','#c5b5a0']:['#172335','#26374d','#384b65','#64768c'];
 const needles=warm?['#2a2420','#44362a','#5e4933','#786347']:['#080e1a','#101a29','#192a3b','#294055'];
 line(c,[[cx(0),top],[cx(.5),top+height*.5],[x,y]],warm?'#352820':'#090f1b',Math.max(.7,width*.022));
 // Paint overlapping rear, lateral and near-facing boughs. Each independently
 // positioned branch has a different slope and hangs under accumulated snow.
 for(let j=levels-1;j>=0;j--){
  const f=(j+.75)/levels,by=top+height*(.035+.91*f),root=cx(f),reach=width*.50*Math.pow(f,.90),n=warm?7:height>200?6:4;
  const order=Array.from({length:n},(_,i)=>i).sort((a,b)=>Math.sin(a*2.399+j*.91)-Math.sin(b*2.399+j*.91));
  for(const k of order){
   const a=k*TAU/n+j*2.399+rand(j,k)*.58,side=Math.cos(a),near=.5+.5*Math.sin(a),dx=reach*side*(.60+.46*rand(j,k+41)),ey=by+height*(.014+.065*near+.027*(rand(j,k+61)-.5)),ex=root+dx,th=height*(.018+.023*rand(j,k+101))*(.68+.32*f);
   const mx=root+dx*.48,my=by-height*(.012+.025*rand(j,k+11)),shade=near>.58?1:0;
   c.beginPath();c.moveTo(root,by-th*.65);c.quadraticCurveTo(mx,my-th,ex,ey);c.quadraticCurveTo(mx,my+th*1.55,root,by+th*.88);c.closePath();c.fillStyle=needles[shade];c.fill();
   const count=warm?18:height>200?13:8;
   for(let v=0;v<count;v++){
    const q=(v+.35)/count,px=root+dx*q,py=by*(1-q)+ey*q-height*.026*Math.sin(Math.PI*q),len=th*(.8+1.3*rand(j*33+k,v))*(1-.51*q),dir=dx<0?-1:1;
    for(let z=0;z<3;z++){
     const jitter=(rand(j*71+v,k*7+z)-.5)*th,tx=px+dir*len*(.52+.43*z)+jitter,ty=py+len*(z===0?-1.02:z===1?-.28:.73)+jitter*.32;
     line(c,[[px,py],[tx,ty]],needles[(v+z+k)%needles.length],Math.max(.35,height*(.0013+.0016*rand(j+z,v+k))));
    }
    if(rand(j*11+k,v+204)>.24){
     const rx=len*(.38+.49*rand(j*41+k,v+401)),ry=rx*(.24+.22*rand(j*17+k,v+77)),sx=px+dir*len*.40,sy=py-len*.34;
     // Broken, scalloped snow ridge follows individual twig surfaces.
     c.beginPath();c.moveTo(sx-rx,sy);c.quadraticCurveTo(sx-rx*.65,sy-ry*.87,sx-rx*.21,sy-ry*.60);c.quadraticCurveTo(sx+rx*.25,sy-ry*1.18,sx+rx*.65,sy-ry*.31);c.quadraticCurveTo(sx+rx,sy-ry*.12,sx+rx,sy+ry*.15);c.quadraticCurveTo(sx+rx*.11,sy+ry*.72,sx-rx,sy);c.fillStyle=snow[near>.55?2:1];c.fill();
     if(rand(j*19+v,k+79)>.49){c.beginPath();c.moveTo(sx-rx*.74,sy-ry*.16);c.quadraticCurveTo(sx-rx*.05,sy-ry*.70,sx+rx*.57,sy-ry*.20);c.strokeStyle=snow[3];c.lineWidth=Math.max(.34,ry*.36);c.lineCap='round';c.stroke();}
    }
   }
   // Sparse finer needle tips and occasional warm snow reflections.
   for(let v=0;v<5;v++){const q=.50+.49*rand(j*29+k,v+12),px=root+dx*q,py=by+(ey-by)*q-height*.026*Math.sin(Math.PI*q);line(c,[[px,py],[px+dx*.12,py+th*(.3+rand(j,v+k))]],needles[2],Math.max(.35,height*.0016));}
  }
 }
}
function christmasBackground(c,w,h,art){const key=(w/h).toFixed(5)+':'+(art?'art-v1':'procedural');if(christmasCache.has(key))return christmasCache.get(key);const bw=Math.round(Math.min(1280,Math.max(720,w))),bh=Math.round(bw*h/w),q=christmasLayout(bw,bh),g=q.ground,im=stageCanvas(c,bw,bh),ctx=im.getContext('2d');
 const sky=stageTexture(c,'christmas:sky:v3:'+key,bw,bh,(d,i,x,y)=>{const n=stageNoise(x*8,y*7,911)+.27*stageNoise(x*34,y*24,913),v=clamp(y*.67+n*.12),glow=Math.exp(-Math.pow((x-.5)/.11,2)-Math.pow((y-.18)/.20,2));d[i]=Math.round(6+9*v+8*glow);d[i+1]=Math.round(9+22*v+3*glow);d[i+2]=Math.round(19+48*v);d[i+3]=255;});ctx.drawImage(sky,0,0);
 for(let layer=0;layer<3;layer++){const count=[23,16,9][layer];ctx.save();ctx.globalAlpha=[.35,.60,.86][layer];for(let i=0;i<count;i++){const f=(i+.3*rnd(i+layer*125))/count,edge=Math.pow(Math.abs(f-.5)*2,1.8),height=bh*(.075+.17*Math.pow(rnd(i+layer*79),1.6)+edge*(.10+.19*layer)),x=bw*f,y=g+bh*(.01+.018*layer);christmasForestTree(ctx,art,x,y,height,height*(.40+.29*rnd(i+48)),i+layer*331,false);}ctx.restore();}
 for(const [f,ht,wd] of [[-.025,.86,.35],[.085,.71,.25],[.19,.40,.16],[.92,.63,.25],[.83,.39,.19],[1.04,.86,.35]])christmasForestTree(ctx,art,bw*f,g+bh*.028,bh*ht,Math.min(bw*wd,bh*.53),Math.round(f*1000)+940,false);
 rect(ctx,0,g,bw,bh-g,grad(ctx,0,g,0,bh,[[0,'#102a49'],[.54,'#15263e'],[1,'#27252a']]));
 const snowGround=stageTexture(ctx,'christmas:ground:v3:'+key,Math.min(900,bw),Math.max(24,Math.round(bh*.155)),(d,i,x,y)=>{const z=1/(.14+.86*y),X=(x-.5)*z,Y=z*.6,n=stageNoise(X*13,Y*8,1511)*.62+stageNoise(X*48,Y*31,1512)*.27+stageNoise(X*151,Y*71,1513)*.11,drift=.5+.5*Math.sin(Y*13+stageNoise(X*9,Y*8,1514)*4),v=(.28+.72*n)*(.55+.45*drift),warm=Math.exp(-Math.pow((x-.5)/.19,2))*.65*y;d[i]=10+36*v+36*warm;d[i+1]=21+37*v+10*warm;d[i+2]=37+54*v-10*warm;d[i+3]=Math.round(190*Math.min(1,y*12));});ctx.drawImage(snowGround,0,g,bw,bh-g);
 for(let i=0;i<220;i++){const f=rnd(i+710),x=bw*rnd(i+122),y=g+(bh-g)*f,r=bw*(.008+.061*rnd(i+59))*(.25+f);line(ctx,[[x,y],[x+r*.6,y-bh*.002],[x+r,y]],i%4?'#48617b38':'#b39b8150',Math.max(.5,bh*.003*f));}
 ctx.fillStyle=radial(ctx,q.treeX,bh*.92,bh*.31,'#bc692c38');ctx.fillRect(0,g,bw,bh-g);
 for(let i=0;i<180;i++){const f=rnd(i+370),x=bw*rnd(i+721),y=g+(bh-g)*f,rx=bw*(.005+.027*rnd(i+175))*(.25+.75*f);ctx.beginPath();ctx.ellipse(x,y,rx,bh*(.001+.004*f),-.04,0,TAU);ctx.fillStyle=i%5?'#49617d19':'#b18e6a28';ctx.fill();}const tree=christmasArtLayout(bw,bh).tree;christmasForestTree(ctx,art,q.treeX,q.treeBase,tree.h,tree.w,776,true);
 const result={im,bw,bh};christmasCache.set(key,result);while(christmasCache.size>4)christmasCache.delete(christmasCache.keys().next().value);return result;
}
export function christmasLighting(s){const p=christmasPulse(s);return {halo:.035+.85*p,tree:.12+.78*p,ground:.02+.29*p,rim:.04+.48*p,topper:.24+.76*p};}
function christmasLights(c,l,s,t){const {u,treeX,treeTop,treeBase,treeWidth}=l,p=christmasPulse(s),light=christmasLighting(s);
 c.save();c.globalCompositeOperation='screen';c.globalAlpha=light.tree*.35;circle(c,treeX,treeTop+(treeBase-treeTop)*.51,u*.42,radial(c,treeX,treeTop+(treeBase-treeTop)*.51,u*.42,'#d87822'));c.globalAlpha=light.ground;circle(c,treeX,treeBase,u*.54,radial(c,treeX,treeBase,u*.54,'#e19a52'));c.restore();
 c.save();c.globalCompositeOperation='screen';for(let i=0;i<64;i++){const f=.07+.88*rnd(i+225),side=2*rnd(i+822)-1,x=treeX+side*Math.min(treeWidth,(treeBase-treeTop)*.90)*.32*Math.pow(f,.90),y=treeTop+(treeBase-treeTop)*f;const local=clamp(Number(s.bands?.[i%64])||0),a=clamp(.07+.58*p+.25*local+.10*Math.sin(t*2.2+i*5.3)),r=u*(.006+.033*a);c.globalAlpha=a;circle(c,x,y,r,radial(c,x,y,r,'#ff8b1c'));c.globalAlpha=.24+.73*a;circle(c,x,y,u*(.0012+.0032*a),'#ffe0a1');}
 c.globalAlpha=light.halo;circle(c,treeX,l.topperY,u*.18,radial(c,treeX,l.topperY,u*.18,'#ff9b12'));c.restore();
 c.save();c.translate(treeX,l.topperY);line(c,[[0,u*.024],[0,u*.060]],'#b08b48',u*.006);c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=u*(i%2?.025:.052);if(i===0)c.moveTo(Math.cos(a)*r,Math.sin(a)*r);else c.lineTo(Math.cos(a)*r,Math.sin(a)*r);}c.closePath();c.fillStyle=grad(c,-u*.04,-u*.04,u*.04,u*.04,[[0,'#ffe486'],[.55,'#d69024'],[1,'#98601d']]);c.globalAlpha=light.topper;c.shadowColor='#ffbc30';c.shadowBlur=u*.055*p;c.fill();c.restore();
}
const christmasLettering={
 title:[
 ['M',126,132],['C',-11,74,-5,203,105,181],['C',186,165,326,0,215,3],['C',158,6,91,121,102,212],['C',112,272,160,267,204,213],['C',223,193,238,163,250,149],
 ['M',208,237],['C',228,199,271,78,286,92],['C',313,114,242,180,232,185],['C',262,150,280,170,258,207],['C',243,244,267,230,285,206],
 ['M',278,215],['C',295,188,307,168,305,155],['C',291,168,310,185,330,166],['C',318,187,307,225,324,230],['C',337,233,354,213,366,193],
 ['M',365,174],['C',355,195,338,225,352,232],['C',367,238,385,211,395,194],['M',372,145],['L',374,143],
 ['M',389,200],['C',411,178,424,156,420,153],['C',404,159,412,187,428,205],['C',447,242,406,249,395,225],['C',388,209,419,201,448,204],['C',462,195,471,182,478,166],
 ['M',493,122],['C',481,157,451,227,468,232],['C',479,235,498,214,513,194],['M',455,161],['C',479,153,506,153,531,159],
 ['M',510,228],['C',524,188,546,159,554,171],['C',563,180,547,210,540,224],['C',567,188,584,160,594,173],['C',603,184,585,213,580,226],['C',600,197,621,168,631,180],['C',644,195,609,234,631,234],['C',647,234,660,214,672,199],
 ['M',701,184],['C',680,153,649,193,654,218],['C',660,254,696,212,708,179],['C',692,214,684,235,699,235],['C',713,235,726,214,738,194],
 ['M',729,207],['C',752,181,763,161,760,155],['C',743,161,753,188,768,204],['C',788,239,749,253,736,227],['C',727,209,761,207,794,199]
 ],
 subtitle:[
 ['M',65,7],['C',3,68,84,133,172,75],['C',235,34,253,76,202,103],['C',148,130,120,207,144,248],['C',162,283,211,171,237,101],['C',220,162,204,251,230,245],['C',258,246,309,131,320,51],['C',329,-5,308,-11,290,16],
 ['M',327,222],['C',342,198,355,166,358,157],['C',347,181,319,243,338,247],['C',353,250,370,225,385,203],['M',364,132],['L',366,130],
 ['M',375,211],['C',396,188,409,161,407,155],['C',390,160,402,188,418,205],['C',436,244,392,255,385,227],['C',379,211,415,213,444,203],
 ['M',440,242],['C',462,200,499,88,519,92],['C',543,103,483,180,466,188],['C',501,154,520,170,500,211],['C',483,242,503,247,532,219]
 ]};
function christmasScript(c,key,b,value,font){
 const expected=key==='title'?'Christmas':'Wish';
 if(font||String(value??'')!==expected){sceneCaption(c,value,b,[{font:font||'"Bad Script", "Segoe Script", cursive',weight:'400',color:'#fff8f3'}]);return;}
 const sx=b.w/(key==='title'?816:550),sy=b.h/270,k=Math.min(sx,sy);
 // Nonuniform scaling is deliberately avoided: pen strokes stay round.
 c.save();c.translate(b.x-(key==='title'?400:270)*k,b.y-135*k);c.scale(k,k);c.lineCap='round';c.lineJoin='round';
 blueRockPath(c,christmasLettering[key],null,'#fff8f3',Math.max(3.0,3.8));c.restore();
}
let christmasInk=null,christmasTint=null;
function christmasText(c,w,h,l,m,s,t){const pw=Math.ceil(w),ph=Math.ceil(h),p=christmasPulse(s);christmasInk=glitchSurface(c,christmasInk,pw,ph);christmasTint=glitchSurface(c,christmasTint,pw,ph);const k=christmasInk.getContext('2d'),a=christmasTint.getContext('2d');
 k.save();try{k.setTransform(pw/w,0,0,ph/h,0,0);k.clearRect(0,0,w,h);for(const [key,b] of [['title',l.title],['subtitle',l.subtitle]])withTextField(k,m,key,b,font=>christmasScript(k,key,b,m[key],font));}finally{k.restore();}
 if(p>.002){a.save();try{a.setTransform(pw/w,0,0,ph/h,0,0);a.clearRect(0,0,w,h);for(let i=0;i<19;i++){const b=i<12?l.title:l.subtitle,j=i<12?i:i-12,n=i<12?12:7,x=b.x-b.w*.46+b.w*.92*((j/n+t*.13)%1),y=b.y+b.h*.36*Math.sin(j*1.7+t*.83),r=l.u*(.018+.033*p);circle(a,x,y,r,radial(a,x,y,r,'#ff161b'));}a.globalCompositeOperation='destination-in';a.drawImage(christmasInk,0,0,w,h);}finally{a.restore();}
 c.save();c.globalAlpha=.42+.54*p;c.shadowColor='#ff160c';c.shadowBlur=l.u*.034*p;c.drawImage(christmasTint,0,0,w,h);c.restore();}
 c.save();c.shadowColor='#e3e9ff';c.shadowBlur=l.u*.004;c.drawImage(christmasInk,0,0,w,h);c.restore();
 if(p>.002){c.save();c.globalAlpha=p*.91;c.shadowColor='#ff1f10';c.shadowBlur=l.u*.018;c.drawImage(christmasTint,0,0,w,h);c.restore();}
}
// Cached rear-view Santa illustration: curved cloth panels, velvet pile,
// directional knitted/fur fibres, seam occlusion and settled snow.
function christmasPerson(c,l){
 const s=l.personScale;c.save();c.translate(l.personX,l.personBase);c.scale(s,s);
 const P=(p,f,stroke=null,sw=1)=>blueRockPath(c,p,f,stroke,sw),rand=(i,k)=>stageHash(i,k,1671);
 const coat=[['M',-.65,.045],['C',-.63,-.13,-.52,-.33,-.34,-.405],['C',-.17,-.49,.14,-.49,.31,-.405],['C',.49,-.36,.60,-.20,.65,.045],['Z']];
 P(coat,grad(c,-.60,-.42,.53,.06,[[0,'#813b27'],[.21,'#51231b'],[.48,'#2b1718'],[.75,'#1d1117'],[1,'#391919']]));
 c.save();c.clip();
 // Folds use wide shadow masses with thin warm lit ridges, not uniform stripes.
 for(const side of [-1,1])for(let j=0;j<5;j++){
  const x=side*(.08+j*.095),y=-.42+j*.019,dx=side*(.11+j*.012);
  P([['M',x,y],['C',x+dx*.55,y+.09,x+dx,-.13,x+dx*1.65,.06],['C',x+dx*1.3,.02,x+dx*.52,-.25,x,y],['Z']],j%2?'#140d126e':'#170f147d');
  P([['M',x+side*.012,y+.015],['C',x+dx*.65,y+.10,x+dx*1.05,-.11,x+dx*1.45,.04]],null,j%2?'#b956344f':'#d0774650',.008);
 }
 for(let i=0;i<9200;i++){
  const x=(rand(i,1)-.5)*1.33,y=-.51+.57*rand(i,2),n=stageNoise(x*14,y*17,1673),light=clamp(.69-x*.46-y*.24+n*.28);
  const len=.002+.008*rand(i,3);
  P([['M',x,y],['Q',x+len*.34,y+len*.2,x+len*(.2+x*.75),y+len]],null,light>.72?'#b8714d48':light>.49?'#99503539':'#110b145b',.0011+.0014*rand(i,4));
  if(rand(i,5)>.87&&y<-.08){const rr=.001+.0025*rand(i,6);c.beginPath();c.ellipse(x,y,rr,rr*.70,rand(i,7)*TAU,0,TAU);c.fillStyle=light>.65?'#e5d6bdad':'#b3a3a280';c.fill();}
 }c.restore();
 // Raised curved coat collar, separate from the white hair at the nape.
 const collar=[['M',-.42,-.34],['C',-.35,-.48,-.17,-.51,.06,-.48],['C',.27,-.46,.36,-.41,.43,-.32],['C',.24,-.40,-.18,-.42,-.42,-.34],['Z']];
 P(collar,grad(c,-.39,-.48,.37,-.35,[[0,'#9c4b2e'],[.32,'#71301f'],[.72,'#281519'],[1,'#30171a']]));
 c.save();c.clip();for(let i=0;i<2100;i++){const x=(rand(i,8)-.5)*.88,y=-.51+.21*rand(i,9),v=rand(i,10);P([['M',x,y],['L',x+.004,y+.006]],null,v>.72?'#eddcc0a5':'#b57b5559',.0018+v*.0014);}c.restore();
 const hair=[['M',-.31,-.69],['C',-.36,-.61,-.39,-.48,-.38,-.405],['C',-.31,-.47,-.28,-.43,-.18,-.455],['C',-.04,-.44,.17,-.43,.32,-.415],['C',.30,-.54,.27,-.64,.24,-.70],['Z']];
 P(hair,grad(c,-.36,-.65,.26,-.41,[[0,'#dfd9cb'],[.28,'#aba69c'],[.61,'#77746e'],[1,'#4d4b4b']]));
 c.save();c.clip();
 for(let i=0;i<6200;i++){const x=(rand(i,11)-.5)*.80,y=-.72+.34*rand(i,12),n=stageNoise(x*31,y*29,1675),len=.009+.020*rand(i,13),curl=(.004+.007*n)*Math.sin(i*2.399),v=clamp(.64-x*.65+n*.35-(y+.68)*.38);
  P([['M',x,y],['C',x+curl,y+len*.12,x+curl,y+len*.62,x-curl*.2,y+len]],null,v>.73?'#f4eee2ba':v>.49?'#d1c9b199':'#4e494885',.0011+.0019*rand(i,14));}c.restore();
 // Slumped cap has a high folded crown and long tip falling on the right.
 const hat=[['M',-.295,-.70],['C',-.33,-.83,-.205,-.993,-.10,-1.00],['C',.04,-1.015,.28,-.925,.345,-.85],['C',.42,-.77,.37,-.62,.46,-.515],['L',.337,-.515],['C',.30,-.60,.295,-.67,.245,-.728],['C',.09,-.68,-.095,-.65,-.295,-.70],['Z']];
 P(hat,grad(c,-.28,-.99,.36,-.63,[[0,'#c24927'],[.18,'#8c311f'],[.48,'#48211d'],[.73,'#211318'],[1,'#39171a']]));
 c.save();c.clip();
 for(let j=0;j<7;j++){const x=-.28+j*.071;P([['M',x,-.97+j*.014],['C',x+.015,-.86,x+.12,-.77,x+.24,-.735]],null,'#1b1116a8',.018-j*.001);P([['M',x+.018,-.966+j*.014],['C',x+.045,-.862,x+.13,-.795,x+.22,-.748]],null,'#e07b405f',.005);}
 for(let i=0;i<6000;i++){const x=-.34+.83*rand(i,21),y=-1.02+.52*rand(i,22),v=rand(i,23),grain=stageNoise(x*18,y*20,1676);P([['M',x,y],['L',x+.002+v*.003,y+.004]],null,v>.55?'#a85b3b50':'#24141750',.0015);if(y<-.89+grain*.07&&v>.53){circle(c,x,y,.0015+.0021*rand(i,24),v>.83?'#f6e7d2d0':'#b8ab9f9b');}}
 c.restore();
 // Thick rolled fur brim, uneven edge and natural curled fibres.
 const brim=[['M',-.293,-.775],['C',-.31,-.733,-.24,-.699,-.15,-.687],['C',.02,-.650,.16,-.666,.253,-.721],['C',.266,-.678,.257,-.624,.218,-.599],['C',.071,-.557,-.14,-.583,-.263,-.635],['C',-.303,-.657,-.328,-.723,-.293,-.775],['Z']];
 P(brim,grad(c,-.28,-.76,.24,-.60,[[0,'#eee5d6'],[.36,'#ccc4b5'],[.70,'#a19c93'],[1,'#777470']]));
 c.save();c.clip();for(let i=0;i<6300;i++){const x=-.33+.64*rand(i,31),y=-.78+.21*rand(i,32),n=stageNoise(x*53,y*51,1677),v=clamp(.73-x*.51+n*.27-(y+.75)*.7),len=.004+.009*rand(i,33),dx=(rand(i,34)-.5)*.009;
  P([['M',x,y],['C',x+dx,y-len*.40,x+dx+len*.45,y+len*.50,x-dx*.30,y+len]],null,v>.72?'#f8f2e6a8':v>.46?'#d3cbbdb0':'#706b6685',.0012+.0018*rand(i,35));
 }c.restore();
 const px=.425,py=-.50;circle(c,px,py,.083,grad(c,px-.07,py-.06,px+.07,py+.07,[[0,'#e9dfd0'],[.55,'#c6beb1'],[1,'#77736e']]));
 for(let i=0;i<1300;i++){const a=rand(i,41)*TAU,r=.084*Math.sqrt(rand(i,42)),x=px+Math.cos(a)*r,y=py+Math.sin(a)*r,len=.004+.010*rand(i,43),v=rand(i,44);P([['M',x,y],['Q',x+Math.cos(a+.6)*len,y+Math.sin(a+.6)*len,x+Math.cos(a)*len,y+Math.sin(a)*len]],null,v>.64?'#f3e8d8a8':v>.29?'#cfc6b6a2':'#746f688a',.0015+v*.0014);}
 c.restore();
}
const christmasFlakeCache=new Map();
function christmasFlake(c,soft){
 if(christmasFlakeCache.has(soft))return christmasFlakeCache.get(soft);
 const im=stageCanvas(c,48,48),g=im.getContext('2d'),r=24,grad=g.createRadialGradient(r,r,0,r,r,r);
 grad.addColorStop(0,soft?'#eef5ffd6':'#ffffff');grad.addColorStop(soft?.26:.30,soft?'#e2edff91':'#edf5ffcf');grad.addColorStop(soft?.62:.54,'#d5e7ff34');grad.addColorStop(1,'#d5e7ff00');g.fillStyle=grad;g.fillRect(0,0,48,48);
 christmasFlakeCache.set(soft,im);return im;
}
let christmasPersonSurface=null,christmasPersonLight=null,christmasPersonKey=null;
function christmas(c,w,h,s,t,m,images){const l=christmasLayout(w,h),art=images?.[CHRISTMAS_ART_ASSET],valid=art?.width===480&&art?.height===560?art:null,bg=christmasBackground(c,w,h,valid);c.drawImage(bg.im,0,0,w,h);christmasLights(c,l,s,t);
 const snow=christmasSnow(w,h,t);for(const p of snow)if(p.depth<.65){c.globalAlpha=p.alpha*p.twinkle;circle(c,p.x,p.y,p.r,'#e2efff');}c.globalAlpha=1;
 c.save();for(const b of christmasBars(w,h,s)){const pts=[[b.x,b.y],[b.x+b.lean,b.y-b.height]];c.globalAlpha=.30;c.shadowColor='#c3deff';c.shadowBlur=l.u*.012;line(c,pts,'#e2efff',l.u*.009);c.globalAlpha=.94;c.shadowBlur=l.u*.0035;line(c,pts,'#f7f8ff',l.u*.0042);}c.restore();
 christmasText(c,w,h,l,m,s,t);
 const pw=Math.ceil(w),ph=Math.ceil(h),key=pw+'x'+ph+':'+w+':'+h+':'+(valid?'art-v1':'procedural');if(christmasPersonKey!==key){christmasPersonSurface=glitchSurface(c,christmasPersonSurface,pw,ph);const g=christmasPersonSurface.getContext('2d');g.save();try{g.setTransform(pw/w,0,0,ph/h,0,0);g.clearRect(0,0,w,h);const r=christmasArtLayout(w,h).santa;if(!christmasSprite(g,valid,'santa',r.x,r.y,r.w,r.h))christmasPerson(g,l);}finally{g.restore();}christmasPersonLight=glitchSurface(c,christmasPersonLight,pw,ph);const lg=christmasPersonLight.getContext('2d');lg.save();try{lg.setTransform(pw/w,0,0,ph/h,0,0);lg.clearRect(0,0,w,h);const r=l.personScale;lg.fillStyle=radial(lg,l.personX-r*.37,l.personBase-r*.80,r*.80,'#ec8a35');lg.fillRect(l.personX-r,l.personBase-r*1.2,r*2,r*1.3);lg.globalCompositeOperation='destination-in';lg.drawImage(christmasPersonSurface,0,0,w,h);}finally{lg.restore();}christmasPersonKey=key;}c.drawImage(christmasPersonSurface,0,0,w,h);c.save();c.globalCompositeOperation='screen';c.globalAlpha=christmasLighting(s).rim;c.drawImage(christmasPersonLight,0,0,w,h);c.restore();
 for(const p of snow)if(p.depth>=.65){c.save();c.globalAlpha=p.alpha*p.twinkle;const r=p.r*(p.depth>.94?3.4:2.0);c.drawImage(christmasFlake(c,p.depth>.94),p.x-r,p.y-r,r*2,r*2);if(p.depth>.72&&p.depth<.94){c.globalAlpha*=.45;line(c,[[p.x-Math.sin(p.angle)*p.tail,p.y-Math.cos(p.angle)*p.tail],[p.x,p.y]],'#e7effe',Math.max(.5,p.r*.62));}c.restore();}
}

// Scene 16: original dark winter woodland, low fog and wind-driven snow.
export function snowForestLayout(w,h){const u=Math.min(w,h),compact=w/h<1.4;return {u,mark:{x:w*.5,y:h*.274,r:u*.103},spectrum:{x:w*.5,y:h*.769,w:compact?w*.49:w*.177,amp:u*.058},title:{x:w*.5,y:h*.804,w:compact?w*.82:w*.32,h:h*.049,size:u*.034,safeInk:true}};}
const snowForestSpectrumWeights=Array.from({length:64},(_,i)=>{
 const f=i/63,left=Math.exp(-Math.pow((f-.055)/.069,2)),mid=Math.exp(-Math.pow((f-.30)/.065,2)),mid2=Math.exp(-Math.pow((f-.59)/.064,2)),tail=Math.exp(-Math.pow((f-.86)/.071,2));
 return .09+.78*left+.36*mid+.26*mid2+.20*tail;
});
export function snowForestSpectrum(w,h,s){
 const b=snowForestLayout(w,h).spectrum,out=[];
 for(let i=0;i<64;i++){
  const f=i/63,v=clamp(Number(s.bands?.[i])||0);
  const weight=snowForestSpectrumWeights[i];
  out.push({x:b.x-b.w/2+b.w*f,y:b.y,height:b.amp*Math.pow(v,1.45)*weight,width:b.w/64*.40});
 }return out;
}
// The 420 particle identities and immutable coefficients are independent of time.
const snowForestSeeds=Array.from({length:420},(_,i)=>{
 const d=rnd(1261+i*11),kind=rnd(i*61+817),v=.014+.145*d*d*(.62+.72*kind);
 const slope=.28+.51*rnd(i*73+127),near=d>.87,point=kind<.33||d<.30;
 return {d,kind,v,slope,near,point,px:rnd(811+i*17),py:rnd(911+i*13),soft:near?2:d<.36?1:0};
});
export function snowForestFlakes(w,h,t){
 const u=Math.min(w,h),out=[],wrap=v=>((v%1)+1)%1;
 for(let i=0;i<snowForestSeeds.length;i++){
  const {d,kind,v,slope,near,point,px:initialX,py:initialY,soft}=snowForestSeeds[i];
  const gust=.0032*Math.sin(t*.72+i*.13)+.0016*Math.sin(t*1.35+i*.61);
  const py=wrap(initialY-t*v*slope+gust*.37),px=wrap(initialX+t*v*u/w+gust*u/w);
  const fade=Math.min(1,px*28,(1-px)*28,py*24,(1-py)*24);
  const twinkle=.72+.28*Math.sin(t*(.7+kind*1.8)+i*3.1);
  const r=u*(.00040+.00185*d*d)*(near?1.18:1);
  out.push({x:px*w,y:py*h,depth:d,alpha:(.038+.45*d*d)*fade*twinkle,r,tail:point?0:u*(.0012+.017*d*d*d)*(.72+.50*kind),slope,point,soft});
 }return out;
}
export function snowForestTrunks(w,h){
 const out=[],front=[-.012,.038,.105,.196,.283,.345,.469,.605,.661,.778,.908,1.013];
 for(let layer=0;layer<4;layer++){
  const count=[92,59,31,12][layer];
  for(let i=0;i<count;i++){
   const seed=5309+layer*701+i*31,f=(i+.1+.8*rnd(seed))/count,cluster=.025*Math.sin(f*31+layer*2)+.018*Math.sin(f*69-layer);
   const x=w*(layer===3?front[i]:f*1.12-.06+cluster),base=h*(.66+.071*layer+.12*rnd(seed+3));
   const width=h*(.0016+.0037*layer+.014*Math.pow(rnd(seed+9),2.6)*(1+layer*.62));
   out.push({x,base,width,layer,seed,lean:(rnd(seed+5)-.5)*h*(.012+.012*layer),top:-h*(.04+.18*rnd(seed+4))});
  }
 }return out;
}
export function snowForestMistDensity(x,y,layer=0){
 const warp=.065*(stageNoise(x*4.2,y*5.1,582+layer)-.5);
 const noise=.52*stageNoise(x*4.1,(y+warp)*13,583+layer*11)+.32*stageNoise(x*9.6,(y+warp)*29,584+layer*11)+.16*stageNoise(x*22,(y+warp)*55,585+layer*11);
 const center=[.81,.88,.775][layer]+.021*(stageNoise(x*5.7,layer,591)-.5),width=[.15,.105,.073][layer];
 return clamp(Math.exp(-Math.pow((y-center)/width,2))*(.28+.85*noise));
}
const snowForestCache=new Map();
function snowForestMist(c,key,bw,bh,layer){
 return stageTexture(c,'snowforest:mist:v3:'+key+':'+layer,bw,bh,(d,i,x,y)=>{
  const density=snowForestMistDensity(x,y,layer);
  d[i]=94+6*layer;d[i+1]=109+6*layer;d[i+2]=113+6*layer;d[i+3]=255*density*[.57,.48,.30][layer];
 });
}
function snowForestBackground(c,w,h){
 const key=(w/h).toFixed(5);if(snowForestCache.has(key))return snowForestCache.get(key);
 const scale=Math.min(1,1200/Math.max(w,h)),bw=Math.max(1,Math.round(w*scale)),bh=Math.max(1,Math.round(h*scale)),im=stageCanvas(c,bw,bh),g=im.getContext('2d');
 const tex=stageTexture(c,'snowforest:ground:v4:'+key,Math.min(bw,640),Math.min(bh,640),(d,i,x,y)=>{
  const broad=stageNoise(x*7.3,y*5.2,550),fine=stageNoise(x*44,y*37,551),grain=stageHash(Math.floor(x*bw),Math.floor(y*bh),552);
  const vertical=stageNoise(x*83,y*3.3,554),mass=stageNoise(x*16,y*9,559),fog=Math.exp(-Math.pow((y-.835)/.18,2));
  const v=clamp(.16+.17*broad+.045*fine+.025*grain+.10*vertical+.055*mass+.36*fog);
  d[i]=10+74*v;d[i+1]=13+77*v;d[i+2]=14+80*v;d[i+3]=255;
 });g.drawImage(tex,0,0,bw,bh);
 const mist=[0,1,2].map(i=>snowForestMist(c,key,Math.min(bw,480),Math.min(bh,320),i));
 const trunks=snowForestTrunks(bw,bh);
 // Snow-covered uneven forest floor, fading into the distant trunks.
 const terrain=stageTexture(c,'snowforest:terrain:v3:'+key,Math.min(768,bw),Math.max(1,Math.round(bh*.32)),(d,i,x,y)=>{
  const scale=1/(.13+y*.87),n=.60*stageNoise(x*scale*7,y*scale*6,597)+.30*stageNoise(x*scale*18,y*scale*17,598)+.10*stageNoise(x*65,y*47,599);
  d[i]=41+43*n;d[i+1]=51+46*n;d[i+2]=55+47*n;d[i+3]=Math.round(255*Math.min(1,y*4)*(.32+.24*n));
 });g.drawImage(terrain,0,bh*.68,bw,bh*.32);
 for(let layer=0;layer<4;layer++){
  const plane=stageCanvas(c,bw,bh),q=plane.getContext('2d'),col=['#465052','#394446','#2d3638','#1b2224'][layer];
  for(const {x,base,width,seed,lean,top} of trunks.filter(p=>p.layer===layer)){
   const span=base-top,stem=f=>x+lean*(1-f)+width*.15*Math.sin(f*8+seed),extent=f=>width*(.27+.70*f);
   q.beginPath();
   for(let j=0;j<=18;j++){const f=j/18,xx=stem(f)-extent(f)*(.50+.075*stageHash(seed,j,601));if(j===0)q.moveTo(xx,top+span*f);else q.lineTo(xx,top+span*f);}
   for(let j=18;j>=0;j--){const f=j/18;q.lineTo(stem(f)+extent(f)*(.47+.07*stageHash(seed,j,602)),top+span*f);}q.closePath();
   q.fillStyle=grad(q,x-width*.7,0,x+width*.7,0,[[0,'#161d20'],[.32,col],[.61,col],[1,'#11181b']]);q.fill();
   // Bark fissures follow the taper and bend rather than detached straight lines.
   for(let j=0;j<(layer<2?8:23);j++){
    const f=.03+.93*stageHash(seed,j,603),z=Math.min(1,f+.03+.13*stageHash(seed,j,604)),off=(stageHash(seed,j,605)-.5)*.81;
    line(q,[[stem(f)+extent(f)*off,top+span*f],[stem((f+z)*.5)+extent((f+z)*.5)*(off+.035),top+span*(f+z)*.5],[stem(z)+extent(z)*off,top+span*z]],j%4?'#8a959347':'#0b141980',Math.max(.34,width*(.025+.045*stageHash(seed,j,606))));
   }
   // Staggered drooping boughs with tapered forks, fine needles and sparse snow.
   const branches=[8,11,16,21][layer],needleBatches=[[],[],[]];
   for(let j=0;j<branches;j++){
    const f=.035+.57*Math.pow(stageHash(seed,j,611),1.7),yy=top+span*f,side=stageHash(seed,j,612)>.5?1:-1;
    const reach=bh*(.018+.080*stageHash(seed,j,613))*(.55+layer*.19),xx=stem(f),drop=bh*(.010+.047*stageHash(seed,j,614));
    q.beginPath();q.moveTo(xx,yy);q.quadraticCurveTo(xx+side*reach*.52,yy-bh*.008,xx+side*reach,yy+drop);q.strokeStyle=col;q.lineWidth=Math.max(.4,width*.09);q.stroke();
    for(let k=0;k<10;k++){
     const z=(k+.4)/10,px=xx+side*reach*z,py=yy+drop*z*z,dx=reach*(.12+.18*stageHash(seed+j,k,615))*(1-.45*z),dy=bh*(.008+.022*stageHash(seed+j,k,616));
     const tip=[px+side*dx,py+dy];
     line(q,[[px,py],[px+side*dx*.5,py+dy*.24],tip],col,Math.max(.36,width*.044*(1-z*.5)));
     for(let n=0;n<4;n++){
      const a=(n+.6)/4,tx=px+(tip[0]-px)*a,ty=py+(tip[1]-py)*a,needle=bh*(.002+.005*stageHash(seed+j*31,k*9+n,617))*(1-a*.48);
      needleBatches[n%3?0:1].push(tx,ty,tx+side*needle*.72,ty-needle);
      needleBatches[2].push(tx,ty,tx-side*needle*.28,ty+needle*.76);
     }
     if(layer>=2&&stageHash(seed+j,k,618)>.77)line(q,[[px,py-bh*.0009],[px+side*dx*.40,py+dy*.12]],'#b1c0be36',Math.max(.4,width*.037));
    }
   }
   // One stroke per needle material per tree, not thousands of tiny strokes.
   for(let k=0;k<3;k++){
    const batch=needleBatches[k];if(!batch.length)continue;
    q.beginPath();for(let z=0;z<batch.length;z+=4){q.moveTo(batch[z],batch[z+1]);q.lineTo(batch[z+2],batch[z+3]);}
    q.strokeStyle=['#222b2da8','#6a777439','#182225a0'][k];q.lineWidth=Math.max(.29,width*(k===2?.018:.022));q.lineCap='round';q.stroke();
   }
  }
  // Atmosphere obscures lower trunks gradually, different for each distance.
  q.save();q.globalCompositeOperation='destination-in';q.fillStyle=grad(q,0,bh*.43,0,bh,[[0,'#ffffffff'],[.31,'#ffffffff'],[.58,layer===3?'#ffffffb0':'#ffffff75'],[.86,'#ffffff24'],[1,'#ffffff00']]);q.fillRect(0,0,bw,bh);q.restore();
  g.save();g.globalAlpha=[.32,.47,.64,.81][layer];g.filter='blur('+Math.max(.55,bh*[.0038,.0027,.00145,.00075][layer])+'px)';g.drawImage(plane,0,0);g.restore();
  if(layer<3){g.save();g.globalAlpha=[.38,.30,.22][layer];g.drawImage(mist[0],0,0,bw,bh);g.restore();}
 }
 // Textured continuous atmosphere, never radial fog circles.
 g.save();g.globalAlpha=.65;g.drawImage(mist[0],0,0,bw,bh);g.globalAlpha=.60;g.drawImage(mist[1],0,0,bw,bh);g.restore();
 const floor=grad(g,0,bh*.78,0,bh,[[0,'rgba(18,25,28,0)'],[.66,'rgba(18,25,28,.06)'],[1,'rgba(10,17,21,.40)']]);rect(g,0,bh*.78,bw,bh*.22,floor);
 const result={im,bw,bh,mist};snowForestCache.set(key,result);while(snowForestCache.size>4)snowForestCache.delete(snowForestCache.keys().next().value);return result;
}

// S emblem traced from owner's transparent WEBP, SHA256 9146a3919f48e18c812f6faae0d3aabd8efc4c18de79f5edfadff51d3d306523.
const sonoMarkContours=[[[17,577],[1,593],[0,792],[9,810],[25,814],[41,793],[41,599],[31,580]],[[54,324],[23,352],[14,399],[35,450],[68,471],[73,466],[73,332],[67,325]],[[74,610],[57,629],[57,840],[68,858],[84,862],[98,853],[103,840],[103,630],[92,613]],[[111,273],[99,276],[86,296],[86,475],[99,494],[135,508],[142,499],[142,297],[129,276]],[[133,646],[122,653],[115,670],[115,886],[124,904],[142,911],[157,905],[166,885],[166,669],[155,650]],[[179,227],[165,233],[155,250],[155,511],[163,523],[206,537],[212,530],[212,255],[201,233]],[[200,672],[184,681],[179,694],[179,932],[191,952],[210,957],[221,953],[233,933],[233,694],[221,675]],[[392,91],[378,97],[367,116],[367,349],[358,360],[354,160],[349,148],[330,136],[308,141],[296,159],[293,564],[283,556],[282,206],[271,188],[258,183],[239,187],[227,200],[225,532],[241,552],[459,620],[488,638],[485,656],[449,684],[449,885],[462,904],[483,907],[501,891],[507,843],[525,870],[551,872],[568,852],[571,807],[582,810],[585,825],[597,836],[620,838],[638,819],[643,767],[651,770],[663,795],[685,800],[706,781],[712,739],[736,756],[757,746],[780,705],[781,664],[759,616],[701,573],[597,518],[415,438],[359,403],[354,387],[362,375],[423,342],[428,327],[427,115],[417,97]],[[270,691],[254,699],[247,716],[247,973],[260,995],[279,999],[297,989],[303,973],[303,717],[293,697]],[[342,694],[325,700],[317,716],[317,953],[327,970],[348,975],[361,970],[371,954],[372,746],[368,707]],[[426,686],[392,692],[383,707],[383,914],[390,932],[405,941],[425,938],[438,917],[438,698]],[[475,48],[452,53],[440,72],[440,322],[457,338],[485,334],[498,318],[499,76],[490,56]],[[540,0],[521,10],[512,33],[513,311],[524,328],[548,334],[568,326],[575,310],[575,25],[565,7]],[[611,51],[594,62],[588,78],[588,314],[602,340],[629,345],[640,339],[646,325],[646,76],[632,55]],[[681,105],[664,117],[659,133],[659,340],[668,359],[700,369],[717,350],[717,127],[703,108]],[[748,164],[729,186],[729,373],[740,391],[764,400],[777,394],[783,381],[783,185],[770,166]],[[814,208],[796,227],[796,414],[807,431],[832,441],[842,434],[847,419],[847,233],[836,213]]];
const sonoMarkPalettes={snow:['#fff','#dce7eb','#9eaeb6','#f4fcff','#c4d5de'],backstage:['#fff','#d9e9f1','#94abbc','#ecf8ff','#b7dfff'],relief:['#fff','#fafafa','#e0e0e0','#fff','#fff'],amber:['#fffce4','#ffdf83','#d99327','#fff7d2','#ffc35e'],storm:['#81eaff','#199bd7','#23569b','#8ee8ff','#168fd4'],crimson:['#fff3ed','#ff8a76','#eb362e','#ffdfd6','#ff5446'],cyan:['#fff','#b5faff','#58bac9','#e4ffff','#84f4ff'],violet:['#b9f9ff','#39ccff','#7476fa','#dbf8ff','#56c5ff']};
export const sonoMarkScenes=Object.freeze(['snowForest','backstage','whiteRelief','amberTunnel','stormHaze','crimsonVinyl','cyanCrowd','violetOrbit']);
const sonoMarkRounded=sonoMarkContours.map(points=>points.map((p,j)=>{
 const a=points[(j+points.length-1)%points.length],b=points[(j+1)%points.length],da=Math.min(.22,5/Math.max(1,Math.hypot(a[0]-p[0],a[1]-p[1]))),db=Math.min(.22,5/Math.max(1,Math.hypot(b[0]-p[0],b[1]-p[1])));
 return [p[0]+(a[0]-p[0])*da,p[1]+(a[1]-p[1])*da,p[0],p[1],p[0]+(b[0]-p[0])*db,p[1]+(b[1]-p[1])*db];
}));
function sonoMarkPath(c){
 c.beginPath();
 for(const points of sonoMarkRounded){for(let j=0;j<points.length;j++){const [x,y,px,py,bx,by]=points[j];if(j===0)c.moveTo(x,y);else c.lineTo(x,y);c.quadraticCurveTo(px,py,bx,by);}c.closePath();}
}
export function drawSonoMark(c,x,y,w,h,theme,options={}){
 if(![x,y,w,h].every(Number.isFinite)||w<=0||h<=0)return;
 const palette=sonoMarkPalettes[theme];if(!palette)throw Error('Unknown emblem palette: '+theme);
 const scale=Math.min(w/847,h/1000);
 c.save();try{
  c.translate(x-847*scale/2,y-1000*scale/2);c.scale(scale,scale);sonoMarkPath(c);
  if(options.flat){c.fillStyle=options.flat;c.fill();return;}
  c.lineJoin='round';c.lineCap='round';c.shadowColor=palette[4];c.shadowBlur=Math.max(0,options.glow||0);
  c.fillStyle=grad(c,160,0,640,1000,[[0,palette[0]],[.48,palette[1]],[1,palette[2]]]);c.fill();
  c.shadowBlur=0;c.strokeStyle=palette[3];c.lineWidth=4.5;c.globalAlpha*=.67;c.stroke();
 }finally{c.restore();}
}
// Remove the baked-in legacy lightning only in the puck face region.
// Preserve rim, side, alpha, size; cache the cleaned decoded asset.
const violetCleanPucks=new WeakMap();
export function violetOrbitCleanPuck(c,img){
 if(!img)return null;if(violetCleanPucks.has(img))return violetCleanPucks.get(img);
 const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;if(!w||!h||w*h>4000000)return null;
 try{
  const out=stageCanvas(c,w,h),g=out.getContext('2d');g.drawImage(img,0,0,w,h);
  const p=g.getImageData(0,0,w,h),src=new Uint8ClampedArray(p.data),a=p.data,cx=w*.46,cy=h*.337,rx=w*.29,ry=h*.15,ct=Math.cos(-.53),st=Math.sin(-.53);
  const samples=[],count=96,mean=[0,0,0];
  for(let i=0;i<count;i++){
   const t=i*TAU/count,u=rx*1.10*Math.cos(t),v=ry*1.10*Math.sin(t),x=Math.max(0,Math.min(w-1,Math.round(cx+ct*u-st*v))),y=Math.max(0,Math.min(h-1,Math.round(cy+st*u+ct*v))),j=4*(y*w+x);
   const r=src[j],q=src[j+3]>200?[r,Math.min(src[j+1],r+12),Math.min(src[j+2],r+29)]:[35,28,43];samples.push(q);for(let k=0;k<3;k++)mean[k]+=q[k]/count;
  }
  const bound=1.1*Math.max(rx,ry);
  for(let y=Math.max(0,Math.floor(cy-bound));y<Math.min(h,Math.ceil(cy+bound));y++)for(let x=Math.max(0,Math.floor(cx-bound));x<Math.min(w,Math.ceil(cx+bound));x++){
   const dx=x-cx,dy=y-cy,u=(ct*dx+st*dy)/rx,v=(-st*dx+ct*dy)/ry,r=Math.hypot(u,v);if(r>1.1)continue;
   const j=4*(y*w+x);if(!src[j+3])continue;
   const t=(Math.atan2(v,u)+TAU)%TAU*count/TAU,i=Math.floor(t),f=t-i,radial=clamp(r/1.1),edge=clamp((1.1-r)/.22),smooth=edge*edge*(3-2*edge),weight=src[j+1]>src[j]+25&&src[j+2]>src[j]+25?1:smooth;
   for(let k=0;k<3;k++){const sample=samples[i][k]*(1-f)+samples[(i+1)%count][k]*f,clean=mean[k]*(1-radial)+sample*radial;a[j+k]=src[j+k]*(1-weight)+clean*weight;}
  }
  g.putImageData(p,0,0);violetCleanPucks.set(img,out);return out;
 }catch{return null;}
}

function snowForestMark(c,l){const {x,y,r}=l.mark;drawSonoMark(c,x,y,r*1.75,r*1.83,'snow');}

let snowForestFlakeAtlas=null;
export function snowForestAtlasGeometry(){
 return {cellW:80,cellH:64,cols:21,rows:20,anchorX:54,anchorY:18,scale:2};
}
function snowForestSpriteAtlas(c){
 if(snowForestFlakeAtlas)return snowForestFlakeAtlas;
 const a=snowForestAtlasGeometry(),{cellW,cellH,cols,rows,anchorX,anchorY,scale}=a;
 const atlas=stageCanvas(c,cellW*cols,cellH*rows),g=atlas.getContext('2d'),scratch=stageCanvas(c,cellW,cellH),q=scratch.getContext('2d');
 const flakes=snowForestFlakes(720,720,0);
 for(let i=0;i<flakes.length;i++){
  const p=flakes[i],color=p.depth>.76?'#e2e5e3':'#b8c3c2';
  q.save();try{
   q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,cellW,cellH);
   q.translate(anchorX,anchorY);q.scale(scale,scale);
   if(p.point){
    q.filter=p.soft?'blur('+Math.max(.25,p.r*(p.soft===2?.72:.48))*scale+'px)':'none';
    circle(q,0,0,p.r,color);
   }else{
    const x=-p.tail,y=p.tail*p.slope;
    q.filter='blur('+Math.max(.22,p.r*(p.soft===2?.86:.32))*scale+'px)';
    const streak=grad(q,x,y,0,0,[[0,'rgba(184,195,194,0)'],[.28,'rgba(184,195,194,.29)'],[.78,color],[1,'rgba(220,229,226,.65)']]);
    q.beginPath();q.moveTo(x,y);q.quadraticCurveTo(x+p.tail*.52,y-p.tail*p.slope*.42,0,0);q.strokeStyle=streak;q.lineWidth=p.r*(p.soft===2?1.85:1.40);q.lineCap='round';q.stroke();
   }
  }finally{q.restore();}
  g.drawImage(scratch,(i%cols)*cellW,Math.floor(i/cols)*cellH);
 }
 snowForestFlakeAtlas={im:atlas,...a};return snowForestFlakeAtlas;
}
function snowForest(c,w,h,s,t,m){
 const l=snowForestLayout(w,h),u=l.u,bg=snowForestBackground(c,w,h);c.drawImage(bg.im,0,0,w,h);
 const flakes=snowForestFlakes(w,h,t),atlas=snowForestSpriteAtlas(c),factor=u/720/atlas.scale;
 function drawFlake(p,i){
  if(p.alpha<.002)return;
  c.globalAlpha=p.alpha;
  c.drawImage(atlas.im,(i%atlas.cols)*atlas.cellW,Math.floor(i/atlas.cols)*atlas.cellH,atlas.cellW,atlas.cellH,p.x-atlas.anchorX*factor,p.y-atlas.anchorY*factor,atlas.cellW*factor,atlas.cellH*factor);
 }
 c.save();for(let i=0;i<flakes.length;i++)if(flakes[i].depth<.62)drawFlake(flakes[i],i);c.restore();
 // Two gently drifting noise textures retain coherent mist over time, in silence too.
 c.save();for(let i=0;i<2;i++){const shift=w*.036*Math.sin(t*(.105+.047*i)+i*1.8);c.globalAlpha=i===0?.44:.29;c.drawImage(bg.mist[i+1],-w*.06+shift,0,w*1.12,h);}c.restore();
 c.save();for(let i=0;i<flakes.length;i++)if(flakes[i].depth>=.62)drawFlake(flakes[i],i);c.restore();
 snowForestMark(c,l);
 const bars=snowForestSpectrum(w,h,s);c.save();c.globalAlpha=.81;for(const b of bars){line(c,[[b.x,b.y],[b.x,b.y-Math.max(u*.0013,b.height)]],'#d5dcda',Math.max(.42,b.width*.87));}c.restore();
 styledCaption(c,m,'title',l.title,[{font:'"Segoe UI Light", "Segoe UI", "DejaVu Sans", sans-serif',weight:'300',color:'#d9dfdd'}]);
}

// Scene 17: original backstage truss corridor, bold reactive typography.
export function backstageLayout(w,h){const u=Math.min(w,h),compact=w/h<1.4;return {u,mark:{x:w*.5,y:h*.114,r:u*.037},artist:{x:w*.5,y:h*.226,w:w*(compact?.82:.39),h:h*.048,size:u*.035,safeInk:true},title:{x:w*.5,y:h*.500,w:w*(compact?.87:.54),h:h*.48,size:u*.283,safeInk:true},extra:{x:w*.5,y:h*.779,w:w*.45,h:h*.041,size:u*.026,safeInk:true},bar:{x:w*.5,y:h*.838,w:w*(compact?.82:.49)},clock:{x:w*.5,y:h*.887,w:w*.32,h:h*.039,size:u*.023,safeInk:true}};}
export function backstagePulse(s){return clamp(.50*(s.bass||0)+.24*(s.sub||0)+.48*(s.onset||0)+.28*(s.beat||0));}
export function backstageGlyphs(s,total){const n=Math.max(1,Math.floor(total)),pulse=backstagePulse(s),out=Array(n).fill(0),scores=[];for(let i=0;i<n;i++){const lo=Math.min(63,Math.floor(i*64/n)),hi=Math.min(64,Math.max(lo+1,Math.floor((i+1)*64/n)));let peak=0,sum=0;for(let j=lo;j<hi;j++){const v=clamp(Number(s.bands?.[j])||0);peak=Math.max(peak,v);sum+=v;}const score=(.64*peak+.36*sum/(hi-lo))*(.85+.15*Math.exp(-i/Math.max(1,n*.36)));scores.push({i,score});}scores.sort((a,b)=>b.score-a.score||a.i-b.i);const count=Math.min(Math.max(1,Math.ceil(n*.50)),Math.max(1,Math.round(1+3*pulse)));for(const {i,score} of scores.slice(0,count))out[i]=clamp((score*(.62+.70*pulse)-.37)*2.3);return out;}
export function backstageGlyph(s,index,total){return backstageGlyphs(s,total)[index]||0;}
export function backstageScale(s){return .82+.18*backstagePulse(s);}
export function backstageProgress(t,duration){const time=Math.max(0,Number.isFinite(t)?t:0),seconds=Math.floor(time+1e-7),minutes=Math.floor(seconds/60);return {fraction:Number.isFinite(duration)&&duration>0?clamp(time/duration):0,text:String(minutes).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')};}
export function backstageTruss(w,h,side,index){const f=index/9,depth=Math.pow(f,1.37),u=Math.min(w,h),x=w*(.5+side*(.58-.44*depth)),top=h*(-.30+.52*depth),bottom=h*(1.24-.43*depth),width=u*(.092-.066*depth);return {x,top,bottom,width,depth};}
// Original generated photograph; preserve its aspect ratio in every format.
export function backstagePhotoCrop(w,h,iw,ih){
 const sw=Math.min(iw,ih*w/h),sh=Math.min(ih,iw*h/w);
 return {sx:(iw-sw)*.5,sy:(ih-sh)*.36,sw,sh};
}
const backstagePhotoCache=new WeakMap();
function backstagePhoto(c,w,h,photo){
 const iw=photo?.naturalWidth||photo?.width,ih=photo?.naturalHeight||photo?.height;
 if(!(iw>0&&ih>0&&Number.isFinite(iw)&&Number.isFinite(ih)))return null;
 let variants=backstagePhotoCache.get(photo);
 if(!variants){variants=new Map();backstagePhotoCache.set(photo,variants);}
 const key=(w/h).toFixed(5);if(variants.has(key))return variants.get(key);
 const bw=Math.max(1,Math.round(1440*Math.min(1,w/h))),bh=Math.max(1,Math.round(1440*Math.min(1,h/w)));
 const im=stageCanvas(c,bw,bh),g=im.getContext('2d'),{sx,sy,sw,sh}=backstagePhotoCrop(bw,bh,iw,ih);
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(photo,sx,sy,sw,sh,0,0,bw,bh);
 // Cool, dark tonal grading like the reference; metal retains its detail.
 g.fillStyle=grad(g,0,0,0,bh,[[0,'#0b12228a'],[.35,'#050b1457'],[.70,'#03070e55'],[1,'#020407a6']]);g.fillRect(0,0,bw,bh);
 const result={im,bw,bh};variants.set(key,result);while(variants.size>4)variants.delete(variants.keys().next().value);return result;
}
const backstageCache=new Map();
function backstageBackground(c,w,h){
 const key=(w/h).toFixed(5);if(backstageCache.has(key))return backstageCache.get(key);const bw=Math.round(Math.min(1440,Math.max(720,w))),bh=Math.round(bw*h/w),im=stageCanvas(c,bw,bh),g=im.getContext('2d'),u=Math.min(bw,bh);
 const tex=stageTexture(c,'backstage:metal:v2:'+key,bw,bh,(d,i,x,y)=>{const n=.51*stageNoise(x*7,y*6,830)+.27*stageNoise(x*28,y*17,831)+.13*stageNoise(x*83,y*65,832)+.09*stageHash(Math.floor(x*bw),Math.floor(y*bh),833),top=Math.exp(-Math.pow((x-.48)/.29,2)-Math.pow((y-.08)/.30,2)),v=clamp(.06+.40*n+.43*top-.14*y);d[i]=Math.round(3+69*v);d[i+1]=Math.round(6+77*v);d[i+2]=Math.round(12+92*v);d[i+3]=255;});g.drawImage(tex,0,0);
 // Roof fabric and receding structural beams converge behind the typography.
 for(let i=0;i<13;i++){const f=i/12,y=bh*(.035+.62*f*f),left=bw*(.17+.23*f),right=bw*(.79-.20*f),skew=bh*(.17-.08*f),th=bh*(.014+.016*(1-f));paperPoly(g,[[left,y],[right,y-skew],[right,y-skew+th],[left,y+th]]);g.fillStyle=i%3?'#111720ba':'#43505c64';g.fill();line(g,[[left,y],[right,y-skew]],'#58606a58',u*.0035);line(g,[[left,y+th],[right,y-skew+th]],'#070d13',u*.003);}
 // Broad overhead fabric folds and crossmembers, asymmetrical like a real rig.
 for(let i=0;i<7;i++){const x=bw*(.19+i*.09),y=-bh*.06,ex=bw*(.42+i*.017),ey=bh*.62;paperPoly(g,[[x,y],[x+bw*.030,y],[ex+bw*.016,ey],[ex,ey]]);g.fillStyle=i%2?'#0d152073':'#29374641';g.fill();}
 function pipe(x1,y1,x2,y2,width,alpha){g.save();g.globalAlpha=alpha;line(g,[[x1,y1],[x2,y2]],'#080e15',width);line(g,[[x1-width*.17,y1],[x2-width*.17,y2]],'#394654',width*.29);line(g,[[x1+width*.22,y1],[x2+width*.22,y2]],'#0a0e15',width*.17);g.restore();}
 for(const side of [-1,1]){for(let j=9;j>=0;j--){const p=backstageTruss(bw,bh,side,j),{x,top,bottom,width,depth}=p,slant=-side*bw*(side===1?(.30-.16*depth):(.12-.085*depth)),back=x-side*width*.95,alpha=.56+.36*(1-depth),th=u*(.015-.011*depth);
  pipe(x,top,x+slant,bottom,th,alpha);pipe(back,top,back+slant,bottom,th,alpha);const third=back-side*width*.46;pipe(third,top,third+slant,bottom,th*.74,alpha*.85);const count=10;for(let k=0;k<count;k++){const f=k/count,z=(k+1)/count,yy=top+(bottom-top)*f,ey=top+(bottom-top)*z,ax=x+slant*f,bx=back+slant*f;pipe(ax,yy,bx,yy,th*.58,alpha);pipe(k%2?ax:bx,yy,k%2?back+slant*z:x+slant*z,ey,th*.76,alpha);pipe(bx,yy,third+slant*z,ey,th*.47,alpha*.8);if(j%3===0){circle(g,ax,yy,th*.30,'#4e596452');circle(g,bx,yy,th*.25,'#66717b3a');}}
  if((side===-1&&j%2===0)||(side===1&&j===5)){const y=bh*(.045+.32*depth),cx=x-side*width*.60+slant*.18,ww=u*(.105-.045*depth),hh=ww*.92;g.save();g.translate(cx,y);g.rotate(side*.12);g.fillStyle=grad(g,-ww/2,0,ww/2,0,[[0,'#090e15'],[.4,'#293441'],[1,'#0a1018']]);g.fillRect(-ww/2,-hh/2,ww,hh);g.strokeStyle='#39434c55';g.lineWidth=u*.002;g.strokeRect(-ww/2,-hh/2,ww,hh);circle(g,-side*ww*.20,0,hh*.38,'#080d14','#48515b74',u*.003);circle(g,-side*ww*.20,0,hh*.26,radial(g,-side*ww*.20,0,hh*.26,'#27313d'));for(let rib=0;rib<5;rib++)line(g,[[ww*.15+ww*.065*rib,-hh*.36],[ww*.15+ww*.065*rib,hh*.36]],'#0a0f16',u*.0025);g.restore();}
 }}
 // Lateral cables, curtain panels and faint metal highlights are stationary.
 for(let i=0;i<24;i++){const side=i%2?-1:1,f=rnd(i+881),x=bw*(.5+side*(.23+.30*f));g.beginPath();g.moveTo(x,-bh*.04);g.bezierCurveTo(x-side*bw*.038,bh*.28,x+side*bw*.033,bh*.62,x-side*bw*.010,bh*1.04);g.strokeStyle=i%3?'#141e29a0':'#49556336';g.lineWidth=u*(.0014+.003*rnd(i+21));g.stroke();}
 // Dark side curtains, structural recesses and grain in the backlit upper fabric.
 for(const side of [-1,1])for(let i=0;i<8;i++){const x=bw*(.5+side*(.28+i*.034)),y=bh*(.35+.19*rnd(i+side*33)),width=bw*(.026+.014*rnd(i+301));paperPoly(g,[[x,y],[x+side*width,y-bh*.12],[x+side*width*.9,bh],[x-side*width*.15,bh]]);g.fillStyle=i%3?'#090e17a1':'#1b232c78';g.fill();}
 const fade=g.createLinearGradient(0,0,0,bh);fade.addColorStop(0,'#04081008');fade.addColorStop(.49,'#05090f12');fade.addColorStop(1,'#0305079e');g.fillStyle=fade;g.fillRect(0,0,bw,bh);
 const vig=g.createRadialGradient(bw*.5,bh*.42,u*.10,bw*.5,bh*.42,Math.hypot(bw,bh)*.56);vig.addColorStop(0,'#02050a00');vig.addColorStop(.60,'#02050a15');vig.addColorStop(1,'#02050ab5');g.fillStyle=vig;g.fillRect(0,0,bw,bh);
 const result={im,bw,bh};backstageCache.set(key,result);while(backstageCache.size>4)backstageCache.delete(backstageCache.keys().next().value);return result;
}
function backstageLines(value){const text=String(value||'').trim();if(!text)return [];const lines=text.split(/\r?\n/).map(v=>v.trim()).filter(Boolean);if(lines.length>1)return lines.slice(0,2).map((v,i)=>i===1?lines.slice(1).join(' '):v);const words=text.split(/\s+/);if(words.length<2)return [text];let best=1,cost=Infinity;for(let i=1;i<words.length;i++){const a=words.slice(0,i).join(' '),b=words.slice(i).join(' '),v=Math.abs(a.length-b.length);if(v<cost){cost=v;best=i;}}return [words.slice(0,best).join(' '),words.slice(best).join(' ')];}
function backstageTitle(c,l,m,s){const b=l.title,lines=backstageLines(m.title);if(!lines.length)return;const fontDefault='"Arial Black", "DejaVu Sans", Arial, sans-serif',scale=backstageScale(s);withTextField(c,m,'title',b,font=>{c.save();try{c.translate(b.x,b.y);c.scale(scale,scale);c.beginPath();c.rect(-b.w/2,-b.h/2,b.w,b.h);c.clip();c.textBaseline='alphabetic';c.textAlign='left';const family=font||fontDefault,weight='900',clusters=lines.map(v=>typeof Intl!=='undefined'&&Intl.Segmenter?Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(v),g=>g.segment):Array.from(v)),n=clusters.reduce((v,a)=>v+a.length,0),reactions=backstageGlyphs(s,n);
 let size=Math.min(b.size,b.h/(lines.length===2?1.98:1.1)),gap=size*.063,measured;for(let pass=0;pass<5;pass++){c.font=weight+' '+size+'px '+family;gap=size*.063;measured=clusters.map(a=>a.map(ch=>c.measureText(ch)));const max=Math.max(...measured.map(row=>row.reduce((v,m)=>v+m.width,0)+gap*Math.max(0,row.length-1)));if(max<=b.w*.94)break;size*=b.w*.94/max;}
 c.font=weight+' '+size+'px '+family;gap=size*.063;measured=clusters.map(a=>a.map(ch=>c.measureText(ch)));let index=0;const step=size*1.04;
 for(let row=0;row<clusters.length;row++){const arr=clusters[row],ms=measured[row],width=ms.reduce((v,m)=>v+m.width,0)+gap*Math.max(0,arr.length-1),asc=Math.max(...ms.map(m=>Number.isFinite(m.actualBoundingBoxAscent)?m.actualBoundingBoxAscent:size*.72)),desc=Math.max(...ms.map(m=>Number.isFinite(m.actualBoundingBoxDescent)?m.actualBoundingBoxDescent:0));let x=-width/2;const y=(row-(clusters.length-1)/2)*step+(asc-desc)/2;
  for(let i=0;i<arr.length;i++){const glyph=arr[i],m=ms[i],v=reactions[index++];c.fillStyle='rgba(255,255,255,'+(1-.86*v)+')';c.fillText(glyph,x,y);if(v>.015){c.strokeStyle='rgba(255,255,255,'+(.18+.80*v)+')';c.lineWidth=Math.max(.65,size*.011);c.lineJoin='round';c.strokeText(glyph,x,y);}x+=m.width+gap;}
 }
 }finally{c.restore();}});}
function backstageMark(c,l){const {x,y,r}=l.mark;drawSonoMark(c,x,y,r*1.65,r*1.82,'backstage');}

function backstage(c,w,h,s,t,m,images){const l=backstageLayout(w,h),bg=backstagePhoto(c,w,h,images?.['backstage-generated.jpg'])||backstageBackground(c,w,h);c.drawImage(bg.im,0,0,w,h);backstageMark(c,l);styledCaption(c,m,'artist',l.artist,[{font:'"Segoe UI", "DejaVu Sans", sans-serif',weight:'600',color:'#e8eaed'}]);backstageTitle(c,l,m,s);styledCaption(c,m,'extra',l.extra,[{font:'"Segoe UI", "DejaVu Sans", sans-serif',weight:'400',color:'#d9dce0'}]);const p=backstageProgress(t,s.duration),x=l.bar.x-l.bar.w/2,y=l.bar.y;line(c,[[x,y],[x+l.bar.w,y]],'#d3d8df',Math.max(.8,l.u*.002));if(p.fraction>0)line(c,[[x,y],[x+l.bar.w*p.fraction,y]],'#969ca4',l.u*.0028);sceneCaption(c,p.text,l.clock,[{font:'"Segoe UI", "DejaVu Sans", sans-serif',weight:'400',color:'#e2e5e7'}]);}

// Scene 18: original electric loudspeaker on a rough dark wall.
export function electricLayout(w,h){const u=Math.min(w,h),r=u*.241;return {u,x:w*.502,y:h*.505,r,title:{x:w*.5,y:h*.182,w:Math.min(w*.86,u*.49),h:u*.125,size:u*.112,safeInk:true},subtitle:{x:w*.5,y:h*.829,w:Math.min(w*.88,u*.51),h:u*.125,size:u*.112,safeInk:true}};}
export function electricPulse(s){const bass=clamp(.68*(s.bass||0)+.32*(s.sub||0)),hit=clamp(.67*(s.onset||0)+.43*(s.beat||0)),power=clamp(.52*bass+.59*hit+.12*(s.energy||0));return {bass,hit,power,cone:1+.021*bass+.026*hit,cap:.234+.089*power,arc:Math.pow(clamp((.76*hit+.38*bass+.08*(s.energy||0)-.30)*2.05),1.15),ring:.25+.75*clamp(.54*bass+.46*hit)};}
export function electricCable(w,h,side,vertical,f){const l=electricLayout(w,h),p=clamp(f),sign=side<0?-1:1,up=vertical<0?-1:1,edge=sign<0?0:w,x0=l.x+sign*l.r*.88,y0=l.y+up*l.r*.51,xm=l.x+sign*w*.29,ym=l.y+up*h*.200,xe=edge,ye=up<0?0:h;if(p===1)return [xe,ye];const a=p<.58,tt=a?p/.58:(p-.58)/(1-.58),z=1-tt,pts=a?[[x0,y0],[x0+sign*w*.065,y0+up*h*.078],[xm-sign*w*.075,ym],[xm,ym]]:[[xm,ym],[xm+sign*w*.075*(1-.58)/.58,ym],[xe-sign*w*.038,l.y+up*h*.36],[xe,ye]];return [z*z*z*pts[0][0]+3*z*z*tt*pts[1][0]+3*z*tt*tt*pts[2][0]+tt*tt*tt*pts[3][0],z*z*z*pts[0][1]+3*z*z*tt*pts[1][1]+3*z*tt*tt*pts[2][1]+tt*tt*tt*pts[3][1]];}
const electricSpectrumPlan=Array.from({length:128},(_,i)=>{const a=i/128*TAU-Math.PI/2;return {cos:Math.cos(a),sin:Math.sin(a),top:Math.pow(Math.max(0,-Math.sin(a)),5),envelope:.32+.68*Math.pow(Math.abs(Math.sin(i*2.79+1)),5)};});
export function electricSpectrum(w,h,s){const l=electricLayout(w,h),p=electricPulse(s),points=[],levels=Array.from({length:64},(_,j)=>Math.pow(clamp(Number(s.bands?.[j])||0),1.15));for(let i=0;i<128;i++){const q=electricSpectrumPlan[i],spike=levels[i%64]*q.envelope,r=l.r*(1.025+(.17+.45*q.top)*spike*(.55+.45*p.ring));points.push([l.x+q.cos*r,l.y+q.sin*r]);}return points;}
// The cable parameter runs from the speaker (0) to the corner (1).
// Increasing time moves every luminous packet towards smaller f, i.e. into the speaker.
export function electricPacket(f,t,arm){
 const phase=((f+t*1.85+arm*.047)%1+1)%1;
 const distance=(center)=>Math.min(Math.abs(phase-center),1-Math.abs(phase-center));
 const head=Math.exp(-Math.pow(distance(.31)/.105,2));
 const tail=Math.exp(-Math.pow(distance(.44)/.205,2));
 const second=Math.exp(-Math.pow(distance(.81)/.14,2));
 return clamp(.90*head+.48*tail+.62*second);
}
// One exact canvas size and four cable arms. Never quantize coordinates.
let electricChannelGeometry=null;
function electricChannelPlan(w,h,side,vertical){
 if(!electricChannelGeometry||electricChannelGeometry.w!==w||electricChannelGeometry.h!==h)electricChannelGeometry={w,h,arms:new Array(4)};
 const arm=(side<0?0:2)+(vertical<0?0:1);
 if(electricChannelGeometry.arms[arm])return electricChannelGeometry.arms[arm];
 const n=144,points=[];
 for(let i=0;i<=n;i++){
  const f=i/n,[x,y]=electricCable(w,h,side,vertical,f),a=electricCable(w,h,side,vertical,Math.max(0,f-.004)),b=electricCable(w,h,side,vertical,Math.min(1,f+.004)),dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
  points.push({f,x,y,nx,ny,tx:dx/len,ty:dy/len,band:arm*16+Math.min(15,Math.floor(f*16)),edge:Math.min(1,f*22,(1-f)*22)});
 }
 electricChannelGeometry.arms[arm]=points;return points;
}
export function electricDischarge(w,h,s,t,side,vertical){
 const {u}=electricLayout(w,h),q=electricPulse(s),out=[],arm=(side<0?0:2)+(vertical<0?0:1),plan=electricChannelPlan(w,h,side,vertical);
 for(let i=0;i<plan.length;i++){
  const {f,x,y,nx,ny,tx,ty,band:bandIndex,edge}=plan[i],packet=electricPacket(f,t,arm),band=clamp(Number(s.bands?.[bandIndex])||0);
  const flicker=.73+.27*stageNoise(f*18,t*28,2940+arm);
  // Irregular multi-scale ionization channel, without a sine-wave-shaped outline.
  const rough=(stageNoise(f*37,t*18,2950+arm)-.5)*1.25+(stageNoise(i,t*34,2960+arm)-.5)*.85+(stageNoise(f*11,t*8,2970+arm)-.5)*.65;
  const brightness=clamp(q.arc*(.045+.86*packet+.12*band)*flicker);
  const jitter=u*(.004+.019*q.arc)*rough*edge*(.28+.72*packet);
  out.push({x:x+nx*jitter,y:y+ny*jitter,brightness,f,nx,ny,tx,ty,packet});
 }
 return out;
}
// At most three short, irregular filaments per active cable. Roots are exact
// channel points, their tips fade as the travelling packet passes.
export function electricBranches(w,h,s,t,side,vertical,channel=electricDischarge(w,h,s,t,side,vertical)){
 const {u}=electricLayout(w,h),q=electricPulse(s),arm=(side<0?0:2)+(vertical<0?0:1);
 if(q.arc<.20)return [];
 const candidates=[];
 for(let i=12;i<channel.length-12;i++){
  const p=channel[i],v=p.packet;
  if(v>.35&&v>=channel[i-1].packet&&v>=channel[i+1].packet)candidates.push(i);
 }
 // A third filament can peel away just behind a sufficiently intense packet.
 const peaks=candidates.slice();for(const i of peaks){const j=i+10;if(j<channel.length-10&&channel[j].packet>.40)candidates.push(j);}
 candidates.sort((a,b)=>channel[b].brightness-channel[a].brightness||a-b);
 const selected=[],out=[];
 for(const i of candidates){
  if(selected.some(j=>Math.abs(j-i)<8))continue;
  const p=channel[i],strength=clamp((p.brightness-.12)*1.5);if(strength<.08)continue;
  const slot=out.length,seed=3020+arm*23+slot*7,life=stageNoise(t*3.8,slot,seed);
  const sign=slot%2===0?1:-1,extent=u*(.022+.050*life)*(.65+.35*strength),run=u*(.018+.045*stageNoise(t*3.1,slot,seed+1));
  const points=[{x:p.x,y:p.y,alpha:strength}];
  for(let k=1;k<=7;k++){
   const z=k/7,zig=(stageNoise(k,t*17,seed+2)-.5)*u*.013*Math.sin(Math.PI*z),
     outward=sign*(extent*Math.pow(z,.83)+zig),inward=-run*z+(stageNoise(k,t*13,seed+3)-.5)*u*.010*Math.sin(Math.PI*z);
   points.push({x:p.x+p.nx*outward+p.tx*inward,y:p.y+p.ny*outward+p.ty*inward,alpha:strength*Math.pow(1-z,1.25)});
  }
  selected.push(i);out.push({index:i,points,strength});
  if(out.length>=(q.arc>.72?3:2))break;
 }
 return out;
}
// Batch by intensity and cable position: a thick colored envelope, hot
// conducting body, and sharp white-blue core. No full-screen filter per segment.
function electricPlasma(c,w,h,s,t){
 const {u}=electricLayout(w,h),q=electricPulse(s);if(q.arc<=.001)return;
 c.save();c.globalCompositeOperation='screen';c.lineCap='round';c.lineJoin='round';
 for(const side of [-1,1])for(const v of [-1,1]){
  const a=electricDischarge(w,h,s,t,side,v),groups=Array.from({length:12},()=>[]);
  for(let i=0;i<a.length-1;i++){
   const p=a[i],z=a[i+1],alpha=(p.brightness+z.brightness)/2;if(alpha<.035)continue;
   const k=Math.min(5,Math.floor(alpha*6)),color=p.f<.61?0:1;groups[color*6+k].push([p,z]);
  }
  // Local wall illumination follows the travelling charge, not the whole cable.
  for(let i=4;i<a.length;i+=12){const p=a[i];if(p.brightness<.17)continue;
   const radius=u*(.038+.078*p.brightness);c.globalAlpha=p.brightness*.57;
   circle(c,p.x,p.y,radius,radial(c,p.x,p.y,radius,p.f<.61?'#36cffa':'#3c50fc'));
  }
  const stroke=(segments,color,width,alpha)=>{c.beginPath();let prev=null;for(const [p,z] of segments){if(prev!==p)c.moveTo(p.x,p.y);c.lineTo(z.x,z.y);prev=z;}c.strokeStyle=color;c.lineWidth=width;c.globalAlpha=alpha;c.stroke();};
  for(let pass=0;pass<3;pass++)for(let g=0;g<groups.length;g++){
   const segments=groups[g];if(!segments.length)continue;const f=(g%6+.5)/6,blue=g>=6;
   if(pass===0)stroke(segments,blue?'#283fec':'#159bdf',u*(.015+.033*f),f*.33);
   if(pass===1)stroke(segments,blue?'#7291ff':'#39cfff',u*(.005+.013*f),f*.82);
   if(pass===2)stroke(segments,blue?'#d6dcff':'#ddffff',u*(.0018+.0065*f),Math.min(1,f*1.22));
  }
  for(const branch of electricBranches(w,h,s,t,side,v,a)){
   const points=branch.points,root=points[0];c.globalAlpha=branch.strength*.28;
   line(c,points.map(p=>[p.x,p.y]),'#559bff',u*.008);
   for(let i=0;i<points.length-1;i++){const p=points[i],z=points[i+1],f=1-i/(points.length-1);c.globalAlpha=(p.alpha+z.alpha)*.5;line(c,[[p.x,p.y],[z.x,z.y]],'#d7f9ff',u*(.0008+.0026*f));}
   c.globalAlpha=branch.strength*.78;circle(c,root.x,root.y,u*.003,'#e7ffff');
  }
 }
 c.restore();
}
const electricCache=new Map();
function electricWall(c,w,h){const key=(w/h).toFixed(5);if(electricCache.has(key))return electricCache.get(key);const bw=Math.round(Math.min(1440,Math.max(720,w))),bh=Math.round(bw*h/w),im=stageCanvas(c,bw,bh),g=im.getContext('2d'),l=electricLayout(bw,bh),u=l.u;
 const tex=stageTexture(c,'electric:wall:v3:'+key,bw,bh,(d,i,x,y)=>{const X=x*bw,Y=y*bh,n=stageNoise(X*.32,Y*.32,1542),n2=stageNoise(X*.093,Y*.093,1543),n3=stageNoise(X*.009,Y*.009,1544),grain=stageHash(Math.floor(X),Math.floor(Y),1547),nx=stageNoise((X+1.0)*.32,(Y-.9)*.32,1542),ny=stageNoise((X-.6)*.32,(Y+1.3)*.32,1542),relief=(n-nx)*28+(n-ny)*17,lit=Math.exp(-Math.pow((x-.50)/.32,2)-Math.pow((y-.20)/.53,2)),pore=grain<.055?-11:0,v=clamp(11+48*lit+13*n+8*n2+8*n3+17*grain+relief+pore,4,115);d[i]=Math.round(v*.985);d[i+1]=Math.round(v);d[i+2]=Math.round(v*1.012);d[i+3]=255;});g.drawImage(tex,0,0);
 // Fine branching hairline cracks, not a repeated tile.
 for(let i=0;i<11;i++){let x=bw*rnd(2241+i*17),y=bh*(.12+.75*rnd(2242+i*17));const pts=[[x,y]],dir=rnd(i+2310)*TAU;for(let j=0;j<12;j++){const a=dir+(rnd(i*71+j+2500)-.5)*1.6,step=u*(.009+.020*rnd(i*37+j+2510));x+=Math.cos(a)*step;y+=Math.sin(a)*step;pts.push([x,y]);}line(g,pts,'#080b0d83',Math.max(.5,u*.0012));line(g,pts.map(([x,y])=>[x+.7,y+.7]),'#9aa5a530',Math.max(.4,u*.0006));}
 const vig=g.createRadialGradient(l.x,l.y,u*.20,l.x,l.y,Math.hypot(bw,bh)*.53);vig.addColorStop(0,'#02040600');vig.addColorStop(.55,'#02040612');vig.addColorStop(1,'#000000b2');g.fillStyle=vig;g.fillRect(0,0,bw,bh);
 // Four stationary recessed rubber cables, with a thin upper-edge highlight.
 for(const side of [-1,1])for(const v of [-1,1]){const pts=Array.from({length:97},(_,i)=>electricCable(bw,bh,side,v,i/96));line(g,pts.map(([x,y])=>[x,y+u*.003]),'#020406a0',u*.017);line(g,pts,'#080a0b',u*.012);line(g,pts.map(([x,y])=>[x,y-u*.0020]),'#3b3c3d',u*.0020);line(g,pts.map(([x,y])=>[x,y+u*.0023]),'#111417',u*.0020);}
 const result={im,bw,bh};electricCache.set(key,result);while(electricCache.size>4)electricCache.delete(electricCache.keys().next().value);return result;
}
let electricConeImage=null,electricCapImage=null;
function electricMetal(c,kind){let cached=kind==='cone'?electricConeImage:electricCapImage;if(cached)return cached;const n=640;const im=stageCanvas(c,n,n),g=im.getContext('2d'),id=g.createImageData(n,n),d=id.data;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=(i+.5-n/2)/(n/2),y=(j+.5-n/2)/(n/2),r=Math.hypot(x,y),a=Math.atan2(y,x),k=(j*n+i)*4;if(r>1)continue;let v;if(kind==='cone'){const brushed=stageNoise(a*56,r*20,2571),sector=Math.pow(Math.max(0,Math.cos(a*3.0+r*.23-.2)),29),fine=stageHash(i,j,2572),wear=stageNoise(i*.041,j*.041,2579);v=clamp(148+15*(1-r)+8*Math.cos(a-.8)+34*sector+10*(brushed-.5)+13*(fine-.5)+10*(wear-.5)-22*Math.pow(r,12),87,220);}else{const diffuse=Math.max(0,1-r*r),spec=Math.exp(-((x+.23)**2+(y+.58)**2)/.047),fine=stageNoise(i*.09,j*.09,2580),wear=stageNoise(i*.026,j*.026,2583),rim=Math.pow(r,13)*Math.max(0,-y);v=clamp(6+21*diffuse+112*spec+14*fine+9*wear+32*rim-8*y,5,158);}d[k]=v;d[k+1]=v;d[k+2]=v*(kind==='cap'?.96:1.018);d[k+3]=Math.round(255*clamp((1-r)*n/2));}g.putImageData(id,0,0);if(kind==='cone')electricConeImage=im;else electricCapImage=im;return im;}
function electricSpeaker(c,l,s){const {x,y,r,u}=l,p=electricPulse(s);c.save();c.shadowColor='#000b11';c.shadowBlur=r*.12;c.shadowOffsetY=r*.055;circle(c,x,y,r*1.015,'#080d12');c.restore();
 const rings=[[1,'#263d4c'],[.986,'#9ab6c5'],[.974,'#0a1521'],[.946,'#527489'],[.928,'#111e2a'],[.899,'#608395'],[.884,'#0b1119'],[.848,'#28343d']];for(const [f,col] of rings)circle(c,x,y,r*f,col);
 const surround=c.createRadialGradient(x,y,r*.67,x,y,r*.856);[[0,'#07090c'],[.18,'#161b20'],[.35,'#4a5056'],[.51,'#242b31'],[.72,'#11181e'],[1,'#66717a']].forEach(([f,col])=>surround.addColorStop(f,col));circle(c,x,y,r*.854,surround);
 const cr=r*.665*p.cone;circle(c,x,y,cr+r*.016,'#a4a6a7');c.drawImage(electricMetal(c,'cone'),x-cr,y-cr,cr*2,cr*2);
 const cap=r*p.cap;circle(c,x,y,cap+r*.004,'#686968');c.drawImage(electricMetal(c,'cap'),x-cap,y-cap,cap*2,cap*2);
 for(let i=0;i<8;i++){const a=i*TAU/8+Math.PI/8,xx=x+Math.cos(a)*r*.927,yy=y+Math.sin(a)*r*.927;circle(c,xx,yy,r*.015,'#0c141b','#8a9eaa',r*.0035);line(c,[[xx-r*.009,yy-r*.005],[xx+r*.009,yy+r*.005]],'#596c76',r*.004);}
 c.save();c.globalAlpha=.32+.58*p.ring;circle(c,x,y,r*1.004,null,'#87dcff',Math.max(1,u*.0021));for(let i=0;i<5;i++){const a=-2.65+i*1.14;c.beginPath();c.arc(x,y,r*(i%2?.952:.986),a,a+.36+.18*rnd(i+381),false);c.strokeStyle='#b5d2e2';c.lineWidth=r*.007;c.stroke();}c.restore();
}
const electricTextCache=new Map();
function electricTextSurface(c,value,b,font){const text=String(value||''),key=JSON.stringify([text,b.w,b.h,b.size,font]);if(electricTextCache.has(key))return electricTextCache.get(key);const w=Math.ceil(b.w+12),h=Math.ceil(b.h+12),im=stageCanvas(c,w,h),g=im.getContext('2d'),box={...b,x:0,y:0,w:b.w/(font?1:.78)},family=font||'Impact, "Arial Black", "DejaVu Sans Condensed", sans-serif',weight='900';g.save();g.translate(w/2,h/2);g.scale(font?1:.78,1);sceneCaption(g,text,box,[{font:family,weight,color:'#fff'}]);g.restore();g.globalCompositeOperation='source-in';g.fillStyle=grad(g,0,h*.1,0,h*.9,[[0,'#e8ecee'],[.30,'#bbc1c4'],[.48,'#f0f1f1'],[.76,'#92999d'],[1,'#d1d9dc']]);g.fillRect(0,0,w,h);g.globalCompositeOperation='source-atop';g.save();g.translate(w/2,h/2);g.scale(font?1:.78,1);sceneCaption(g,text,box,[{font:family,weight,color:'#fff'},{font:family,weight,outline:true,width:1.4,color:'#f3f5f6',alpha:.83,dy:-.65},{font:family,weight,outline:true,width:1.0,color:'#41484c',alpha:.60,dy:.85}].slice(1));g.restore();for(let i=0;i<Math.min(12000,w*h*.23);i++){const x=rnd(i*11+801)*w,y=rnd(i*17+802)*h;g.fillStyle=i%3?'#1f262b75':'#ffffff94';g.fillRect(x,y,.65+rnd(i+811),.65+rnd(i+813));}g.globalCompositeOperation='source-over';electricTextCache.set(key,im);while(electricTextCache.size>12)electricTextCache.delete(electricTextCache.keys().next().value);return im;}
function electricText(c,m,key,b,l,s){if(!m[key])return;const q=electricPulse(s),dy=l.u*.005;withTextField(c,m,key,b,font=>{const im=electricTextSurface(c,m[key],b,font),x=b.x-im.width/2,y=b.y-im.height/2;c.save();c.shadowColor='#03070b';c.shadowBlur=l.u*.004;c.shadowOffsetY=dy*1.4;c.drawImage(im,x,y+dy*.65);c.restore();c.save();c.shadowColor='#5ed8ff';c.shadowBlur=l.u*(.006+.024*q.arc);c.globalAlpha*=.20+.80*q.arc;c.drawImage(im,x,y);c.restore();c.drawImage(im,x,y);if(q.arc>.02){c.save();c.globalCompositeOperation='screen';c.globalAlpha*=q.arc*.46;c.shadowColor='#6ce4ff';c.shadowBlur=l.u*.013;c.drawImage(im,x,y);c.restore();}});}
function electric(c,w,h,s,t,m){const l=electricLayout(w,h),{x,y,r,u}=l,q=electricPulse(s),bg=electricWall(c,w,h);c.drawImage(bg.im,0,0,w,h);
 c.save();c.globalCompositeOperation='screen';c.globalAlpha=.16+.68*q.arc;circle(c,x,y,r*2.45,radial(c,x,y,r*2.45,'#2698d0'));c.globalAlpha=.15+.52*q.ring;circle(c,x,y,r*1.45,radial(c,x,y,r*1.45,'#71d8ff'));c.restore();
 electricPlasma(c,w,h,s,t);
 const points=electricSpectrum(w,h,s),closed=[...points,points[0]];c.save();c.globalCompositeOperation='screen';c.globalAlpha=q.ring*.36;c.shadowColor='#21bcff';c.shadowBlur=u*.022;line(c,closed,'#129de9',u*.009);c.shadowBlur=0;for(let i=0;i<points.length;i++){const [px,py]=points[i],dx=px-x,dy=py-y,len=Math.hypot(dx,dy);if(len-r*1.025<u*.001)continue;const a=[x+dx/len*r*1.025,y+dy/len*r*1.025];c.globalAlpha=q.ring*.23;line(c,[a,[px,py]],'#2aaaff',u*.009);c.globalAlpha=q.ring*.83;line(c,[a,[px,py]],'#8beaff',u*.0015);}c.globalAlpha=q.ring*.66;line(c,closed,'#61ddff',u*.0011);c.restore();
 electricSpeaker(c,l,s);electricText(c,m,'title',l.title,l,s);electricText(c,m,'subtitle',l.subtitle,l,s);
 // Brief, depth-varied radial sparks. Absolute time gives the same frame at 30/60 FPS.
 c.save();c.globalCompositeOperation='screen';for(let i=0;i<42;i++){const seed=i+2900,a=rnd(seed)*TAU,phase=((t*(.35+.9*rnd(seed+2))+rnd(seed+3))%1+1)%1,rr=r*(1.04+phase*2.6),xx=x+Math.cos(a)*rr,yy=y+Math.sin(a)*rr,tail=u*(.012+.105*Math.pow(rnd(seed+5),3))*(.4+.6*phase),alpha=(.08+.92*q.arc)*.74*Math.pow(Math.sin(Math.PI*phase),2)*Math.pow(rnd(seed+7),.6),width=Math.max(.5,u*(.001+.0021*rnd(seed+8))),x0=xx-Math.cos(a)*tail,y0=yy-Math.sin(a)*tail;const fade=c.createLinearGradient(x0,y0,xx,yy);fade.addColorStop(0,'#cde9f500');fade.addColorStop(.68,'#cde9f57a');fade.addColorStop(1,'#e5f6ffdd');c.globalAlpha=alpha*.28;line(c,[[x0,y0],[xx,yy]],fade,width*3);c.globalAlpha=alpha;line(c,[[x0,y0],[xx,yy]],fade,width);}c.restore();
}

// Scene 19: original cinematic dark water, distant mountains and abandoned boat.
export function darkWatersLayout(w,h){
 const u=Math.min(w,h),hy=h*.476,scale=Math.min(w*.163,h*.345);
 return {hy,u,boat:{x:w*.512,y:h*.704,w:scale,h:Math.min(h*.152,scale*.46)},
  title:{x:w*.5,y:h*.53,w:w*.83,h:h*.083,size:u*.049,safeInk:true},
  subtitle:{x:w*.5,y:h*.325,w:w*.86,h:h*.058,size:u*.022,safeInk:true}};
}
const darkWatersEnvelope=Array.from({length:64},(_,i)=>.22+.78*Math.pow(Math.abs(Math.cos(i*1.73)),5));
export function darkWatersSpectrum(w,h,s){
 const l=darkWatersLayout(w,h);
 return Array.from({length:64},(_,i)=>{const f=i/63,v=clamp(Number(s.bands?.[i])||0),env=darkWatersEnvelope[i],peak=Math.pow(v,1.62);
 return {x:w*(.135+.73*f),y:l.hy-h*.010,height:h*.126*peak*env,width:Math.max(.85,l.u*.0021)};});
}
export function darkWatersBoatPose(w,h,t){
 const b=darkWatersLayout(w,h).boat;
 return {...b,x:b.x+b.w*.004*Math.sin(t*.55),y:b.y+b.h*.020*Math.sin(t*.94)+b.h*.009*Math.sin(t*1.63+.7),angle:.012*Math.sin(t*.85+.3)+.004*Math.sin(t*1.71)};
}
const darkWatersSkyCache=new Map();
function darkWatersSky(c,w,h){
 const key=(w/h).toFixed(5);if(darkWatersSkyCache.has(key))return darkWatersSkyCache.get(key);
 const bw=Math.round(Math.min(1440,Math.max(720,w))),bh=Math.round(bw*h/w),hy=darkWatersLayout(bw,bh).hy,im=stageCanvas(c,bw,Math.ceil(hy)+2),g=im.getContext('2d'),sh=im.height;
 const tex=stageTexture(c,'dark-waters-sky:v2:'+key,bw,sh,(d,i,x,y)=>{
 const X=x*bw,Y=y*sh,cloud=stageNoise(X*.0038,Y*.006,671)*.52+stageNoise(X*.012,Y*.017,672)*.30+stageNoise(X*.035,Y*.032,673)*.18;
 const opening=Math.exp(-Math.pow((x-.50)/.39,2)-Math.pow((y-.72)/.48,2)),upper=Math.pow(1-y,1.65),noise=(cloud-.50)*38+(stageHash(Math.floor(X),Math.floor(Y),676)-.5)*4;
 d[i]=clamp(62+92*opening-26*upper+noise,0,255);d[i+1]=clamp(82+126*opening-36*upper+noise,0,255);d[i+2]=clamp(106+143*opening-40*upper+noise,0,255);d[i+3]=255;});g.drawImage(tex,0,0);
 // Separate ridge planes with soft atmospheric edges and no bright cut-out seams.
 const profiles=[
 [[0,.70],[.11,.73],[.23,.68],[.34,.78],[.45,.84],[.55,.86],[.65,.72],[.73,.57],[.82,.62],[.91,.73],[1,.71]],
 [[0,.69],[.09,.72],[.19,.67],[.28,.71],[.39,.83],[.47,.91],[.55,.95],[.64,.85],[.73,.60],[.82,.67],[.92,.73],[1,.70]],
 [[0,.69],[.08,.72],[.16,.68],[.23,.71],[.34,.80],[.43,.89],[.52,.98],[.63,.94],[.73,.86],[.85,.78],[.94,.70],[1,.72]]
 ];
 for(let layer=0;layer<profiles.length;layer++){
 const anchors=profiles[layer],pts=[[0,sh+3]];
 for(let i=0;i<=320;i++){const f=i/320;let j=0;while(j<anchors.length-2&&f>anchors[j+1][0])j++;const a=anchors[j],b=anchors[j+1],k=(f-a[0])/(b[0]-a[0]),base=a[1]+(b[1]-a[1])*k,rough=(stageNoise(f*53,layer*4.2,680)-.5)*.035+(stageNoise(f*135,layer*5.1,681)-.5)*.012;pts.push([f*bw,(base+rough)*sh]);}
 pts.push([bw,sh+3]);g.save();g.globalAlpha=[.44,.60,.85][layer];g.filter='blur('+Math.max(.65,bw*[.0036,.0022,.0008][layer])+'px)';
 poly(g,pts,grad(g,0,sh*.57,0,sh,layer===0?[[0,'#759dc7'],[1,'#8ab9d7']]:layer===1?[[0,'#6087ae'],[1,'#779bbf']]:[[0,'#5b7594'],[1,'#7894ac']]));g.restore();
 }
 darkWatersSkyCache.set(key,im);while(darkWatersSkyCache.size>4)darkWatersSkyCache.delete(darkWatersSkyCache.keys().next().value);return im;
}
// Independent generated landscape; fog, water and spectral bars remain animated.
export function darkWatersSkyCrop(w,h,iw,ih){
 const aspect=w/h,source=iw/ih;
 if(aspect>source){const sh=iw/aspect;return {sx:0,sy:(ih-sh)*.68,sw:iw,sh};}
 const sw=ih*aspect;return {sx:(iw-sw)*.50,sy:0,sw,sh:ih};
}
function darkWatersDrawSky(c,w,h,photo){
 const hy=darkWatersLayout(w,h).hy;
 if(photo&&photo.width>0&&photo.height>0){
  const {sx,sy,sw,sh}=darkWatersSkyCrop(w,hy,photo.width,photo.height);
  c.drawImage(photo,sx,sy,sw,sh,0,0,w,hy+1);
 }else c.drawImage(darkWatersSky(c,w,h),0,0,w,hy+1);
}
const darkWatersFogCache=new Map();
function darkWatersFogNoise(x,y,frequency,seed){
 const f=x-Math.floor(x),blend=f*f*(3-2*f);
 return stageNoise(f*frequency,y,seed)*(1-blend)+stageNoise((f-1)*frequency,y,seed)*blend;
}
export function darkWatersFogDensity(x,y,layer){
 // Continuous vertical falloff, not a clipped rectangle or horizon stripe.
 if(y<=0||y>=1)return 0;
 const seed=7200+layer*31,warp=(darkWatersFogNoise(x,y*3,5,seed)-.5)*.21;
 const q=y+warp,n=.54*darkWatersFogNoise(x,q*5,8,seed+1)+.30*darkWatersFogNoise(x,q*12,19,seed+2)+.16*darkWatersFogNoise(x,q*24,37,seed+3);
 const center=layer===0?.48:.59,spread=layer===0?.29:.22;
 const envelope=Math.pow(Math.sin(Math.PI*y),1.4)*Math.exp(-Math.pow((q-center)/spread,2));
 return clamp(envelope*(.12+.88*Math.pow(clamp((n-.16)/.70),1.45))*(layer===0?.83:.53));
}
function darkWatersFogTexture(c,layer){
 if(darkWatersFogCache.has(layer))return darkWatersFogCache.get(layer);
 const im=stageTexture(c,'dark-waters-fog:v3:'+layer,1024,256,(d,i,x,y)=>{
  const a=darkWatersFogDensity(x,y,layer);d[i]=layer===0?111:89;d[i+1]=layer===0?166:137;d[i+2]=layer===0?200:171;d[i+3]=Math.round(a*255);
 });darkWatersFogCache.set(layer,im);return im;
}
export function darkWatersFogPose(w,h,t,layer){
 const hy=darkWatersLayout(w,h).hy,span=w*(layer===0?1.42:1.14),speed=layer===0?.021:-.032;
 const offset=((t*speed%1+1)%1)*span;
 return {span,offset,y:hy-h*(layer===0?.29:.16),height:h*(layer===0?.40:.25)};
}
function darkWatersFog(c,w,h,t){
 for(const layer of [0,1]){
  const im=darkWatersFogTexture(c,layer),a=darkWatersFogPose(w,h,t,layer);
  c.save();c.globalAlpha=layer===0?.76:.66;
  for(let x=-a.offset;x<w;x+=a.span)c.drawImage(im,x,a.y,a.span,a.height);
  c.restore();
 }
}
// Continuous periodic wave field. Several oblique families create bent crests,
// not parallel screen-space lines. Source texture is padded at its periodic seam.
export function darkWatersHeight(x,z){
 const a=TAU*x,b=TAU*z;
 return .38*Math.sin(8*b+2*a+2.4*Math.sin(3*a+2*b))+.25*Math.sin(13*b-3*a+1.7*Math.sin(2*a-b))+.17*Math.sin(19*b+5*a+1.15*Math.sin(4*a+2*b))+.10*Math.sin(28*b-8*a+.6*Math.sin(5*a-b))+.065*Math.sin(43*b+13*a)+.035*Math.sin(57*b-17*a);
}
let darkWatersWaterTile=null;
function darkWatersWaterTexture(c){
 if(darkWatersWaterTile)return darkWatersWaterTile;
 const im=stageCanvas(c,1024,514),g=im.getContext('2d'),id=g.createImageData(1024,514),d=id.data;
 for(let j=0;j<514;j++)for(let i=0;i<1024;i++){
 const x=i/1024,z=j/512,h0=darkWatersHeight(x,z),dx=(darkWatersHeight(x+.0015,z)-darkWatersHeight(x-.0015,z))/.003,dz=(darkWatersHeight(x,z+.0015)-darkWatersHeight(x,z-.0015))/.003;
 const normal=dz*.82+dx*.42,shine=Math.pow(clamp((normal+18)/102),2.3),crest=Math.pow(clamp((h0+.47)*.96),3),shadow=clamp(.48+h0*.31-normal*.0015),rough=.5+.5*Math.sin(TAU*(29*x+17*z)+1.5*Math.sin(TAU*(7*x-5*z)));
 const shade=clamp(.075+.25*shadow+.64*shine+.10*crest+.035*rough,0,1),k=(j*1024+i)*4;
 d[k]=7+Math.round(75*shade);d[k+1]=12+Math.round(98*shade);d[k+2]=19+Math.round(122*shade);d[k+3]=255;
 }g.putImageData(id,0,0);darkWatersWaterTile=im;return im;
}
export function darkWatersRows(w,h,t){
 const hy=darkWatersLayout(w,h).hy,d=h-hy,n=240,mod=(v,m)=>((v%m)+m)%m,out=[];
 for(let i=0;i<n;i++){
 const y=hy+d*i/n,dy=d/n,f=(i+.5)/n,depth=1/(.16+.84*f),span=w*(.24+1.64*f),sy=mod(512*(.81*depth+t*.033),512),offset=mod(span*(.50+t*.018)-w*.5,span);
 // Near horizon the source footprint covers several world rows: attenuate
 // unresolved high-frequency details instead of allowing flickering stripes.
 const footprint=512*.81*.84/(.16+.84*f)**2/n,alpha=clamp(.14+f*4.8,.14,1);
 out.push({y,dy,sy,span,offset,f,footprint,alpha});
 }return out;
}
function darkWatersWater(c,w,h,t){
 const l=darkWatersLayout(w,h),tex=darkWatersWaterTexture(c);
 c.fillStyle=grad(c,0,l.hy,0,h,[[0,'#36536b'],[.15,'#30495f'],[.62,'#172938'],[1,'#101d2b']]);c.fillRect(0,l.hy,w,h-l.hy);
 c.save();
 for(const a of darkWatersRows(w,h,t)){
 const dy=a.dy+.22,sh=Math.min(514-a.sy,Math.max(1.4,Math.min(7,a.footprint*.55)));c.globalAlpha=a.alpha;
 for(let x=-a.offset;x<w;x+=a.span)c.drawImage(tex,0,a.sy,1024,sh,x,a.y,a.span,dy);
 }
 c.restore();
 // Subtle depth tint; continuous animated fog is composited across the horizon.
 c.fillStyle=grad(c,0,l.hy,0,h,[[0,'#527c9b30'],[.16,'#37596e15'],[.55,'#060c1308'],[1,'#01070d20']]);c.fillRect(0,l.hy,w,h-l.hy);
}
let darkWatersHull=null;
function darkWatersBoatTexture(c){
 if(darkWatersHull)return darkWatersHull;
 const im=stageCanvas(c,512,238),g=im.getContext('2d');g.save();g.scale(512,238);
 // Oblique open wooden hull, with high left stern and rounded right bow.
 const outline=()=>{g.beginPath();g.moveTo(.04,.035);g.bezierCurveTo(.14,.09,.59,.36,.985,.385);g.bezierCurveTo(.99,.56,.96,.82,.91,.91);g.bezierCurveTo(.70,.99,.28,.87,.065,.65);g.bezierCurveTo(.025,.47,.018,.19,.04,.035);g.closePath();};
 outline();g.fillStyle=grad(g,0,.15,0,1,[[0,'#263a45'],[.34,'#18252e'],[.65,'#080f16'],[1,'#04090e']]);g.fill();g.save();g.clip();
 // A few warped structural seams and broken wet highlights, not uniform slats.
 for(let j=0;j<4;j++){const f=j/3;g.beginPath();g.moveTo(.045,.19+.35*f);g.bezierCurveTo(.22,.32+.40*f,.61,.58+.25*f,.96,.49+.36*f);g.strokeStyle=j===1?'#687e8666':j===2?'#02080dcc':'#3a4c555e';g.lineWidth=j===1?.014:.007;g.stroke();}
 for(let i=0;i<1350;i++){const x=stageHash(i,1,710),y=stageHash(i,2,711),z=.003+.028*stageHash(i,3,712);g.strokeStyle=i%4?'#71858c33':'#00070c9c';g.lineWidth=.0015;g.beginPath();g.moveTo(x,y);g.lineTo(x+z,y+.10*z);g.stroke();}
 g.restore();
 const inside=()=>{g.beginPath();g.moveTo(.04,.035);g.bezierCurveTo(.16,.035,.46,.29,.985,.385);g.bezierCurveTo(.82,.49,.38,.37,.075,.19);g.closePath();};
 inside();g.fillStyle=grad(g,0,.05,0,.47,[[0,'#101e28'],[.5,'#09131b'],[1,'#030a10']]);g.fill();g.strokeStyle='#42545d';g.lineWidth=.009;g.stroke();
 g.save();inside();g.clip();
 for(let i=0;i<9;i++){const x=.12+i*.091;line(g,[[x,.08+x*.28],[x-.014,.19+x*.23],[x+.013,.28+x*.13]],i%2?'#3c4f58':'#233640',.008);}
 for(const x of [.34,.61]){poly(g,[[x-.10,.15+x*.20],[x+.12,.20+x*.20],[x+.115,.255+x*.20],[x-.11,.205+x*.20]],'#1c2c34');line(g,[[x-.10,.15+x*.20],[x+.12,.20+x*.20]],'#4f636b',.005);}
 g.restore();
 g.beginPath();g.moveTo(.04,.035);g.bezierCurveTo(.16,.23,.67,.49,.985,.385);g.strokeStyle='#4d606b';g.lineWidth=.009;g.stroke();
 g.beginPath();g.moveTo(.065,.65);g.bezierCurveTo(.30,.86,.71,.98,.91,.91);g.strokeStyle='#263b46';g.lineWidth=.010;g.stroke();
 g.restore();darkWatersHull=im;return im;
}
const darkWatersMirrors=new WeakMap();
function darkWatersMirrorTexture(c,im){
 if(darkWatersMirrors.has(im))return darkWatersMirrors.get(im);
 const a=stageCanvas(c,im.width,im.height),g=a.getContext('2d');g.translate(0,im.height);g.scale(1,-1);g.drawImage(im,0,0);g.setTransform(1,0,0,1,0,0);
 g.globalCompositeOperation='source-in';g.fillStyle='#030910';g.fillRect(0,0,a.width,a.height);g.globalCompositeOperation='source-over';darkWatersMirrors.set(im,a);return a;
}
export function darkWatersReflectionRows(b,t,sourceHeight=238){
 const n=28,out=[];
 for(let i=0;i<n;i++){const f=i/n,dy=b.h*.42/n,sh=sourceHeight/n,dx=b.w*(.004+.020*f)*Math.sin(i*.61+t*.83);
 out.push({sy:i*sh,sh,y:i*dy,dy,dx,alpha:.84*Math.pow(1-f,1.8)});}
 return out;
}
export function darkWatersRope(b){
 const lx=b.w*.485,ly=-b.h*.615,cs=Math.cos(b.angle),sn=Math.sin(b.angle);
 const x=b.x+lx*cs-ly*sn,y=b.y+lx*sn+ly*cs;
 return [[x,y],[x+b.w*.09,y+b.h*.37],[x+b.w*.27,b.y+b.h*.22]];
}
function darkWatersBoat(c,w,h,t,photo){
 const b=darkWatersBoatPose(w,h,t),im=photo&&photo.width>0&&photo.height>0?photo:darkWatersBoatTexture(c),mirror=darkWatersMirrorTexture(c,im);
 c.save();c.translate(b.x,b.y);c.rotate(b.angle);
 const shadow=c.createRadialGradient(0,0,0,0,0,b.w*.56);shadow.addColorStop(0,'#02070cc8');shadow.addColorStop(1,'#02070c00');c.save();c.scale(1,.12);circle(c,0,0,b.w*.59,shadow);c.restore();
 // Mirror the actual silhouette at its water contact; keep the strongest
 // dark mass near the hull and ripple the lower reflection independently.
 for(const a of darkWatersReflectionRows(b,t,mirror.height)){c.globalAlpha=a.alpha;c.drawImage(mirror,0,a.sy,mirror.width,a.sh,-b.w/2+a.dx,a.y-b.h*.035,b.w,a.dy+.3);}
 c.globalAlpha=1;c.drawImage(im,-b.w/2,-b.h,b.w,b.h);c.restore();
 const [a,q,z]=darkWatersRope(b);c.beginPath();c.moveTo(...a);c.quadraticCurveTo(...q,...z);c.strokeStyle='#0c171fba';c.lineWidth=Math.max(.6,b.w*.004);c.stroke();
}
function darkWatersCaption(c,m,k,b,small,s){
 if(!m[k])return;
 withTextField(c,m,k,b,font=>{
 const text=String(m[k]),family=font||'Georgia, "Times New Roman", "DejaVu Serif", serif',color=small?'#273d4d':'#eef5fa',spacing=b.size*(small?.55:.18),size=b.size;
 c.save();c.font='400 '+size+'px '+family;c.textAlign='left';c.textBaseline='middle';
 const glyphs=Array.from(text),widths=glyphs.map(v=>c.measureText(v).width),total=widths.reduce((a,v)=>a+v,0)+Math.max(0,glyphs.length-1)*spacing;
 if(total>b.w*.94||/[\r\n]/.test(text)){c.restore();sceneCaption(c,text,b,[{font:family,weight:'400',color,glow:small?null:'#d2e8f6',blur:3}]);return;}
 if(!small){c.shadowColor='#b3d7ee';c.shadowBlur=b.size*(.13+.065*clamp(Number(s.energy)||0));}c.fillStyle=color;let x=b.x-total/2;
 for(let i=0;i<glyphs.length;i++){c.fillText(glyphs[i],x,b.y);x+=widths[i]+spacing;}c.restore();
 });
}
function darkWaters(c,w,h,s,t,m,images){
 const l=darkWatersLayout(w,h);darkWatersDrawSky(c,w,h,images?.['dark-sky.jpg']);darkWatersWater(c,w,h,t);
 darkWatersFog(c,w,h,t);
 for(const a of darkWatersSpectrum(w,h,s)){if(a.height<=0)continue;c.fillStyle=grad(c,0,a.y-a.height,0,a.y,[[0,'#b1daefb3'],[.30,'#89bad895'],[.76,'#729eba58'],[1,'#557e970d']]);c.fillRect(a.x-a.width/2,a.y-a.height,a.width,a.height);}
 darkWatersBoat(c,w,h,t,images?.['dark-boat.webp']);
 darkWatersCaption(c,m,'subtitle',l.subtitle,true,s);darkWatersCaption(c,m,'title',l.title,false,s);
}

// Scene 20: original white-on-white relief spectrum, directional light and long soft shadows.
export function whiteReliefLayout(w,h){
 const u=Math.min(w,h),compact=w/h<1.4;
 return {u,baseline:h*.503,left:w*.131,right:w*.883,
  title:{x:w*.508,y:h*.109,w:w*(compact?.86:.66),h:h*.051,size:u*.031,safeInk:true},
  artist:{x:w*.508,y:h*.153,w:w*(compact?.84:.64),h:h*.047,size:u*.029,safeInk:true},
  mark:{x:w*.508,y:h*.227,r:u*.024},progress:{x:w*.508,y:h*.834,r:u*.012},
  clock:{x:w*.508,y:h*.883,w:Math.min(w*.76,u*.154),h:u*.032,size:u*.020,safeInk:true}};
}
// 60 observed positions, with a complete, disjoint mapping of all 64 source bands.
const whiteReliefEnvelope=Array.from({length:60},(_,i)=>{
 const f=i/59,low=Math.exp(-Math.pow((f-.052)/.062,2)),mid=.76*Math.exp(-Math.pow((f-.355)/.064,2)),upper=.62*Math.exp(-Math.pow((f-.475)/.067,2)),peak=Math.max(low,mid,upper);
 return {weight:.42+.58*peak,accent:.25+.75*peak};
});
export function whiteReliefBars(w,h,s){
 const l=whiteReliefLayout(w,h),out=[],n=60,levels=[],attack=clamp(.62*(Number(s.onset)||0)+.38*(Number(s.beat)||0));
 for(let i=0;i<n;i++){
  const lo=Math.floor(i*64/n),hi=Math.floor((i+1)*64/n);let peak=0,sum=0;
  for(let j=lo;j<hi;j++){const a=clamp(Number(s.bands?.[j])||0);peak=Math.max(peak,a);sum+=a;}
  levels.push({lo,hi,v:.90*peak+.10*sum/(hi-lo)});
 }
 for(let i=0;i<n;i++){
  const f=i/(n-1),{lo,hi,v}=levels[i];let bed=0,count=0;
  // Compare with surrounding spectral bed outside the immediate peak.
  // Keep a positive response for every input; no synthetic audio or timed peaks.
  for(let j=Math.max(0,i-5);j<=Math.min(n-1,i+5);j++)if(Math.abs(i-j)>=2){bed+=levels[j].v;count++;}
  bed/=Math.max(1,count);const contrast=clamp((v-bed)/Math.max(.12,v)),focus=.15+.85*Math.pow(contrast,.95);
  const q=whiteReliefEnvelope[i],weight=q.weight;
  // Preserve moderate frequencies and accent only energy actually present.
  const accent=1+.24*attack*q.accent;
  const height=h*(.006+.754*clamp(Math.pow(v,1.58)*weight*focus*accent));
  out.push({x:l.left+(l.right-l.left)*f,y:l.baseline,height,width:Math.max(.85,l.u*.0034),lo,hi,value:v,contrast});
 }return out;
}
export function whiteReliefClock(t,duration){
 const now=Math.max(0,Number.isFinite(t)?t:0),valid=Number.isFinite(duration)&&duration>0,elapsed=valid?Math.min(now,duration):now;
 const fmt=value=>{const n=Math.max(0,Math.floor(value+1e-7));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');};
 return {fraction:valid?clamp(elapsed/duration):0,text:fmt(elapsed)+' - '+(valid?fmt(duration):'--:--')};
}
export function whiteReliefShadow(l,height){
 const f=clamp(height/(l.u*.60)),length=l.u*(.009+.222*Math.pow(f,.62));
 return {dx:length*.91,dy:length*.99,blur:l.u*(.0035+.032*Math.pow(f,.65)),opacity:.10+.29*Math.pow(f,.55)};
}
// Matte neutral material; no localized illumination or gradient.
const whiteReliefTextCache=new Map();
function whiteReliefBackground(c,w,h){
 c.fillStyle='#dedede';c.fillRect(0,0,w,h);
}
// Reused shadow layer: one spatial blur per frame, not 60 full-canvas blurs.
let whiteReliefShadowLayer=null;
function whiteReliefShadows(c,w,h,l,bars){
 const scale=Math.min(1,960/w,960/h),sw=Math.max(1,Math.ceil(w*scale)),sh=Math.max(1,Math.ceil(h*scale));
 if(!whiteReliefShadowLayer||whiteReliefShadowLayer.width!==sw||whiteReliefShadowLayer.height!==sh)whiteReliefShadowLayer=stageCanvas(c,sw,sh);
 const g=whiteReliefShadowLayer.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,sw,sh);g.setTransform(sw/w,0,0,sh/h,0,0);
 for(const b of bars)whiteReliefBarShadow(g,l,b,false);
 c.save();c.filter='blur('+Math.max(.8,l.u*.012)+'px)';c.drawImage(whiteReliefShadowLayer,0,0,w,h);c.filter='none';c.restore();
 for(const b of bars)whiteReliefBarShadow(c,l,b,true);
}
function whiteReliefBarShadow(c,l,b,contact){
 const {x,y,height,width}=b,top=y-height/2,bottom=y+height/2,sh=whiteReliefShadow(l,height),edge=x+width*.22;
 const path=(dx,dy,spread)=>{c.beginPath();c.moveTo(edge,top);c.lineTo(edge+dx-spread*.45,top+dy-spread);c.lineTo(edge+dx+spread,bottom+dy+spread*.5);c.lineTo(edge,bottom);c.closePath();};
 if(!contact){
  const g=c.createLinearGradient(edge,top,edge+sh.dx*.87,top+sh.dy*.87);
  g.addColorStop(0,'rgba(91,91,91,'+sh.opacity+')');g.addColorStop(.24,'rgba(105,105,105,'+(sh.opacity*.73)+')');g.addColorStop(.64,'rgba(130,130,130,'+(sh.opacity*.20)+')');g.addColorStop(1,'rgba(130,130,130,0)');
  path(sh.dx,sh.dy,sh.blur);c.fillStyle=g;c.fill();return;
 }
 const reach=.25+.12*clamp(height/(l.u*.60)),dx=sh.dx*reach,dy=sh.dy*reach;
 const g=c.createLinearGradient(edge,top,edge+dx*.82,top+dy*.82);
 g.addColorStop(0,'rgba(103,103,103,.23)');g.addColorStop(.28,'rgba(110,110,110,.12)');g.addColorStop(1,'rgba(120,120,120,0)');
 path(dx,dy,sh.blur*.18);c.fillStyle=g;c.fill();
}
function whiteReliefBarFace(c,b){
 const x=b.x-b.width/2,y=b.y-b.height/2;
 const radius=Math.min(b.width,b.height)*.5;
 c.fillStyle=grad(c,x,y,x+b.width,y,[[0,'#ffffff'],[.46,'#ffffff'],[.78,'#f5f5f5'],[1,'#c6c6c6']]);
 c.beginPath();c.roundRect(x,y,b.width,b.height,radius);c.fill();
}
function whiteReliefTextSurface(c,value,b,font,weight,u){
 const text=String(value||''),key=JSON.stringify([text,b.w,b.h,b.size,font,weight,u]);if(whiteReliefTextCache.has(key))return whiteReliefTextCache.get(key);
 const mw=Math.ceil(b.w+4),mh=Math.ceil(b.h+4),pad=Math.ceil(u*.25),mask=stageCanvas(c,mw,mh),g=mask.getContext('2d'),box={...b,x:mw/2,y:mh/2},family=font||'"Segoe UI", "DejaVu Sans", Arial, sans-serif';
 sceneCaption(g,text,box,[{font:family,weight,color:'#ffffff'}]);
 const dark=stageCanvas(c,mw,mh),dg=dark.getContext('2d');dg.drawImage(mask,0,0);dg.globalCompositeOperation='source-in';dg.fillStyle='#7c7c7c';dg.fillRect(0,0,mw,mh);
 const shadow=stageCanvas(c,mw+2*pad,mh+2*pad),sg=shadow.getContext('2d'),length=u*.190;
 for(let i=40;i>=1;i--){const f=i/40;sg.globalAlpha=.052*Math.pow(1-f,1.35);sg.drawImage(dark,pad+length*.91*f,pad+length*f);}
 const output=stageCanvas(c,shadow.width,shadow.height),og=output.getContext('2d');og.filter='blur('+Math.max(1,u*.019)+'px)';og.drawImage(shadow,0,0);og.filter='none';og.globalAlpha=.22;og.drawImage(dark,pad+u*.002,pad+u*.003);og.globalAlpha=1;og.drawImage(mask,pad,pad);
 whiteReliefTextCache.set(key,output);while(whiteReliefTextCache.size>12)whiteReliefTextCache.delete(whiteReliefTextCache.keys().next().value);return output;
}
function whiteReliefCaption(c,m,k,b,l,weight){
 if(!m[k])return;withTextField(c,m,k,b,font=>{const im=whiteReliefTextSurface(c,m[k],b,font,weight,l.u);c.drawImage(im,b.x-im.width/2,b.y-im.height/2);});
}
function whiteReliefMark(c,l){
 const {x,y,r}=l.mark,draw=(dx,dy,color)=>drawSonoMark(c,x+dx,y+dy,r*1.7,r*1.84,'relief',color?{flat:color}:{});
 c.save();c.filter='blur('+Math.max(1,r*.49)+'px)';for(let i=24;i>=1;i--){const f=i/24;c.globalAlpha=.065*Math.pow(1-f,1.25);draw(r*5.5*f,r*5.9*f,'#777777');}c.filter='none';c.globalAlpha=.24;draw(r*.09,r*.13,'#999999');c.globalAlpha=1;draw(0,0);c.restore();
}

function whiteReliefFooter(c,l,t,s){
 const p=whiteReliefClock(t,s.duration),{x,y,r}=l.progress,b=l.clock;
 c.save();c.shadowColor='#99999970';c.shadowBlur=l.u*.019;c.shadowOffsetX=l.u*.016;c.shadowOffsetY=l.u*.019;
 circle(c,x,y,r,null,'#fafafa99',Math.max(.9,l.u*.002));c.beginPath();c.arc(x,y,r,-Math.PI/2,-Math.PI/2+TAU*p.fraction);c.strokeStyle='#ffffff';c.lineWidth=Math.max(1,l.u*.003);c.stroke();
 c.beginPath();c.roundRect(b.x-b.w/2,b.y-b.h/2,b.w,b.h,l.u*.006);c.strokeStyle='#ffffffc0';c.lineWidth=Math.max(.8,l.u*.002);c.stroke();c.restore();
 sceneCaption(c,p.text,b,[{font:'"Segoe UI", "DejaVu Sans", Arial, sans-serif',weight:'400',color:'#ffffff'}]);
}
function whiteRelief(c,w,h,s,t,m){
 const l=whiteReliefLayout(w,h);whiteReliefBackground(c,w,h);
 const bars=whiteReliefBars(w,h,s);
 whiteReliefShadows(c,w,h,l,bars);
 for(const b of bars)whiteReliefBarFace(c,b);
 whiteReliefCaption(c,m,'title',l.title,l,'700');whiteReliefCaption(c,m,'artist',l.artist,l,'400');whiteReliefMark(c,l);whiteReliefFooter(c,l,t,s);
}

// Scene 21: original amber perspective spectrum over a defocused DJ desk.
export function amberTunnelLayout(w,h){
 const u=Math.min(w,h);return {w,h,u,cx:w*.504,cy:h*.495,
  mark:{x:w*.504,y:h*.504,r:u*.103},
  artist:{x:w*.504,y:h*.885,w:w*.82,h:u*.065,size:u*.043,safeInk:true},
  track:{x:w*.504,y:h*.932,w:w*.80,h:u*.043,size:u*.026,safeInk:true}};
}
// Each plane samples the complete 64-band spectrum in 16 disjoint groups.
// Near-plane bass is wider and taller; treble remains visible deeper in the tunnel.
// Calibrated screen-space locations: the near edge and three separated
// groups of increasingly narrow bars. Frequencies never change position.
const AMBER_TUNNEL_POSITIONS=[.007,.032,.057,.078,.097,.117,.153,.191,.214,.236,.258,.287,.299,.310,.332,.351];
export function amberTunnelBars(w,h,s){
 const l=amberTunnelLayout(w,h),levels=[],out=[];
 for(let i=0;i<16;i++){
  let sum=0,peak=0;for(let j=i*4;j<i*4+4;j++){const v=clamp(Number(s.bands?.[j])||0);sum+=v;peak=Math.max(peak,v);}
  levels.push(.91*peak+.09*sum/4);
 }
 const bass=clamp(.65*(s.bass||0)+.35*(s.sub||0));
 for(let i=0;i<16;i++){
  const position=AMBER_TUNNEL_POSITIONS[i],dist=(.351-position)/(.351-.007),v=levels[i];
  let bed=0,n=0;
  for(let j=Math.max(0,i-4);j<=Math.min(15,i+4);j++)if(Math.abs(j-i)>=2){bed+=levels[j];n++;}
  bed/=Math.max(1,n);
  const prominence=clamp((v-bed)/Math.max(.18,v)),gate=.16+.84*Math.pow(prominence,.95);
  // A quiet broadband bed stays short, not a solid wall of equal-height bars.
  // A genuine bass or isolated frequency peak retains a strong response.
  const drive=clamp(Math.pow(v,1.65)*gate+Math.pow(v,1.85)*bass*.52*Math.pow(dist,3));
  const px=w*(.504-position),py=h*(.242+.282*dist),
   sideHeight=h*drive*(.19+1.64*Math.pow(dist,1.7)),sideWidth=l.u*(.005+.039*Math.pow(dist,2.1)),
   crossWidth=Math.min(w*.53,l.u*drive*(.19+.67*Math.pow(dist,1.6))),crossHeight=l.u*(.0035+.012*dist);
  for(const sign of [-1,1]){
   out.push({plane:'side',sign,index:i,lo:i*4,hi:i*4+4,x:l.cx+sign*px,y:l.cy,height:sideHeight,width:sideWidth,drive,depth:dist});
   out.push({plane:'cross',sign,index:i,lo:i*4,hi:i*4+4,x:l.cx,y:l.cy+sign*py,height:crossHeight,width:crossWidth,drive,depth:dist});
  }
 }
 return out;
}
export function amberTunnelPulse(s){
 const b=clamp(.58*(s.bass||0)+.42*(s.sub||0)),a=clamp(.65*(s.onset||0)+.35*(s.beat||0)),e=clamp(Number(s.energy)||0);
 const p=clamp(.58*b+.32*a+.16*e);return {scale:1+.36*Math.pow(clamp(.67*a+.33*b),1.6),bloom:clamp(.78*b+.35*a+.12*e),power:p,attack:a};
}
export function amberTunnelQuad(b){
 const {x,y,width:w,height:h,depth:d,sign}=b;
 if(b.plane==='side'){const skew=Math.min(h*.11,w*.42)*sign;return [[x-w/2,y-h/2+skew],[x+w/2,y-h/2-skew],[x+w/2,y+h/2+skew],[x-w/2,y+h/2-skew]];}
 const skew=Math.min(w*.035,h*.45)*sign;return [[x-w/2+skew,y-h/2],[x+w/2-skew,y-h/2],[x+w/2+skew,y+h/2],[x-w/2-skew,y+h/2]];
}
const amberTunnelBackdropCache=new Map();
// Original illustration of a blurred mixing desk and hands, no source pixels.
function amberTunnelBackdrop(c,w,h){
 const key=(w/h).toFixed(5);if(amberTunnelBackdropCache.has(key))return amberTunnelBackdropCache.get(key);
 const bw=960,bh=Math.round(bw*h/w),im=stageCanvas(c,bw,bh),g=im.getContext('2d');
 g.save();g.scale(bw,bh);g.fillStyle=grad(g,0,0,0,1,[[0,'#24170f'],[.47,'#292017'],[1,'#08090a']]);g.fillRect(0,0,1,1);
 // Defocused room, dark-clothed torso and isolated colored equipment lights.
 const ellipse=(x,y,rx,ry,color,angle=0)=>{g.save();g.translate(x,y);g.rotate(angle);g.beginPath();g.ellipse(0,0,rx,ry,0,0,TAU);g.fillStyle=color;g.fill();g.restore();};
 ellipse(.32,.10,.15,.20,'#39243a',-.3);ellipse(.53,.18,.31,.31,'#1e1915',.1);ellipse(.78,.26,.22,.31,'#272019');
 g.fillStyle='#5b2020';g.fillRect(.16,.19,.09,.071);g.fillStyle='#8d2420';g.fillRect(.205,.21,.052,.065);g.fillStyle='#594839';g.fillRect(.12,.22,.09,.037);
 // Main forearm descending diagonally from upper right, wrist over faders.
 g.beginPath();g.moveTo(.655,.107);g.bezierCurveTo(.703,.071,.752,.13,.75,.21);g.bezierCurveTo(.746,.30,.697,.37,.668,.48);g.bezierCurveTo(.646,.54,.637,.59,.613,.63);g.bezierCurveTo(.579,.65,.550,.61,.565,.56);g.bezierCurveTo(.591,.49,.607,.42,.618,.33);g.bezierCurveTo(.629,.22,.625,.14,.655,.107);g.closePath();
 g.fillStyle=grad(g,.60,.22,.75,.34,[[0,'#352a23'],[.30,'#715744'],[.63,'#856751'],[1,'#3e3026']]);g.fill();
 ellipse(.685,.17,.043,.078,'#826953',.15);ellipse(.716,.29,.029,.12,'#45372d',.45);
 // Wrist, palm and four separated fingers reaching the console.
 g.beginPath();g.moveTo(.568,.526);g.bezierCurveTo(.592,.51,.633,.54,.643,.59);g.bezierCurveTo(.662,.64,.64,.70,.604,.72);g.lineTo(.551,.677);g.bezierCurveTo(.536,.638,.536,.569,.568,.526);g.closePath();g.fillStyle=grad(g,.55,.55,.65,.73,[[0,'#8e6b53'],[.55,'#714a36'],[1,'#3e2b23']]);g.fill();
 for(let i=0;i<4;i++){const x=.558+i*.024,y=.668+i*.007;g.save();g.translate(x,y);g.rotate(.25-i*.09);g.beginPath();g.roundRect(-.012,0,.025,.133-i*.012,.011);g.fillStyle=grad(g,-.012,0,.013,0,[[0,'#493126'],[.40,'#976745'],[1,'#5a392a']]);g.fill();g.restore();}
 // Second hand near the left-center bank and colored mixer controls.
 ellipse(.35,.372,.048,.030,'#70503e',.22);ellipse(.42,.50,.074,.05,'#5b4937',-.24);
 g.fillStyle=grad(g,0,.65,0,1,[[0,'#181b1d00'],[.33,'#181b1d30'],[1,'#181b1d9a']]);g.fillRect(0,.65,1,.35);
 g.fillStyle='#244459';g.fillRect(.66,.46,.052,.23);g.fillStyle='#3b6373';g.fillRect(.67,.49,.031,.142);g.fillStyle='#285663';g.fillRect(.348,.592,.031,.065);
 g.fillStyle='#393832';g.fillRect(.115,.438,.10,.112);g.fillStyle='#77624b';g.fillRect(.13,.46,.048,.061);g.fillStyle='#353434';g.fillRect(.783,.43,.115,.145);
 for(let i=0;i<13;i++){const x=.04+i*.072;g.fillStyle='#252421';g.fillRect(x,.76,.056,.016);g.fillStyle=i%4===0?'#46545c':'#161a1a';g.fillRect(x+.012,.79,.018,.10);ellipse(x+.028,.82,.011,.012,'#46413a');}
 for(let i=0;i<18;i++){const x=.06+i*.051,y=.71+.034*Math.sin(i*1.7);ellipse(x,y,.023,.011,i%5===0?'#5e4b39':'#3b3328',-.05);}
 g.restore();
 const result=stageCanvas(c,bw,bh),r=result.getContext('2d');r.fillStyle='#20150f';r.fillRect(0,0,bw,bh);r.filter='blur('+Math.max(7,Math.min(bw,bh)*.034)+'px)';r.drawImage(im,0,0);r.filter='none';
 const vignette=r.createRadialGradient(bw*.51,bh*.48,bh*.15,bw*.51,bh*.48,Math.max(bw,bh)*.69);vignette.addColorStop(0,'#00000000');vignette.addColorStop(.65,'#08050030');vignette.addColorStop(1,'#070504bf');r.fillStyle=vignette;r.fillRect(0,0,bw,bh);
 r.fillStyle=grad(r,0,bh*.68,0,bh,[[0,'#08060400'],[1,'#03030398']]);r.fillRect(0,bh*.68,bw,bh*.32);
 const tint=r.createRadialGradient(bw*.49,bh*.47,0,bw*.49,bh*.47,Math.max(bw,bh)*.67);tint.addColorStop(0,'#61401916');tint.addColorStop(1,'#56311738');r.fillStyle=tint;r.fillRect(0,0,bw,bh);
 amberTunnelBackdropCache.set(key,result);while(amberTunnelBackdropCache.size>4)amberTunnelBackdropCache.delete(amberTunnelBackdropCache.keys().next().value);return result;
}
let amberTunnelGlowLayer=null;
function amberTunnelLighting(c,w,h,l,bars,p){
 const scale=Math.min(1,640/w,640/h),bw=Math.max(1,Math.ceil(w*scale)),bh=Math.max(1,Math.ceil(h*scale));
 if(!amberTunnelGlowLayer||amberTunnelGlowLayer.width!==bw||amberTunnelGlowLayer.height!==bh)amberTunnelGlowLayer=stageCanvas(c,bw,bh);
 const g=amberTunnelGlowLayer.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,bw,bh);g.setTransform(bw/w,0,0,bh/h,0,0);
 let edge=0;
 g.globalCompositeOperation='source-over';for(const b of bars){
  if(b.drive<.008)continue;
  if(b.plane==='side'&&b.depth>.72)edge=Math.max(edge,b.drive);
  const floor=b.plane==='cross'&&b.sign>0;
  g.globalAlpha=clamp(b.drive*(b.plane==='side'?.92:floor?.15:.48));const r=l.u*(.10+.36*b.depth);
  circle(g,b.x,b.y,r,radial(g,b.x,b.y,r,b.plane==='side'?'#ff9c00':'#ffad0a'));
  g.globalAlpha=clamp(b.drive*(floor?.30:.86));poly(g,amberTunnelQuad(b),'#ffad00');
 }
 g.globalAlpha=1;c.save();c.globalCompositeOperation='screen';c.globalAlpha=.56+.35*p.bloom;c.filter='blur('+Math.max(2,l.u*.040)+'px)';c.drawImage(amberTunnelGlowLayer,0,0,w,h);c.filter='none';
 // Edge illumination depends on the emitting near bars as well as the bass.
 // Light reaches into the room, while the floor and center stay darker.
 const spill=clamp(.18*p.bloom+.88*edge);
 for(const sign of [-1,1]){const x=l.cx+sign*w*.49,r=l.u*1.05;c.globalAlpha=spill*.78;circle(c,x,l.cy,r,radial(c,x,l.cy,r,'#ff9900'));}
 c.restore();
}
function amberTunnelFace(c,b){
 if(b.drive<.006||b.width<.5||b.height<.5)return;
 const x=b.x,y=b.y,hot=clamp(b.drive*2.2),a=Math.round(153+102*hot),color='rgb(255,'+a+','+Math.round(3+16*hot)+')',floor=b.plane==='cross'&&b.sign>0;
 c.save();c.globalAlpha=clamp(.18+b.drive*2.4)*(b.plane==='side'?1:floor?.34:.83);
 const paint=b.plane==='side'?grad(c,x,y-b.height/2,x,y+b.height/2,[[0,color],[.47,'#ffd421'],[1,'#e18b20']]):grad(c,x-b.width/2,y,x+b.width/2,y,[[0,'#df800d'],[.5,color],[1,'#ec9714']]);
 poly(c,amberTunnelQuad(b),paint);c.restore();
}
function amberTunnelMark(c,l,p){const {x,y,r}=l.mark;drawSonoMark(c,x,y,r*1.9*p.scale,r*1.9*p.scale,'amber',{glow:l.u*.006});}

function amberTunnelCaption(c,m,k,b,weight,color,spacing){
 if(!m[k])return;withTextField(c,m,k,b,font=>{
 const family=font||'"Segoe UI", "DejaVu Sans", Arial, sans-serif',text=String(m[k]),glyphs=typeof Intl!=='undefined'&&Intl.Segmenter?Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text),x=>x.segment):Array.from(text);
 c.save();c.font=weight+' '+b.size+'px '+family;c.textAlign='left';c.textBaseline='middle';
 const gap=b.size*spacing,widths=glyphs.map(g=>c.measureText(g).width),total=widths.reduce((a,b)=>a+b,0)+Math.max(0,glyphs.length-1)*gap;
 if(total>b.w*.94||/[\r\n]/.test(text)){c.restore();sceneCaption(c,text,b,[{font:family,weight,color}]);return;}
 c.fillStyle=color;let x=b.x-total/2;for(let i=0;i<glyphs.length;i++){c.fillText(glyphs[i],x,b.y);x+=widths[i]+gap;}c.restore();
 });
}
function amberTunnel(c,w,h,s,t,m){
 const l=amberTunnelLayout(w,h),p=amberTunnelPulse(s),bars=amberTunnelBars(w,h,s);
 c.drawImage(amberTunnelBackdrop(c,w,h),0,0,w,h);amberTunnelLighting(c,w,h,l,bars,p);
 for(const b of bars)amberTunnelFace(c,b);
 amberTunnelMark(c,l,p);
 amberTunnelCaption(c,m,'artist',l.artist,'700','#f7f3ef',.14);
 amberTunnelCaption(c,m,'track',l.track,'400','#b6aaa1',.16);
}

// Scene 22: original silver elliptical spectrum with a square portrait and floor reflection.
export function silverOrbitLayout(w,h){
 const u=Math.min(w,h),compact=w/h<1.4,cx=w*.5,cy=h*.754,rx=Math.min(w*(compact?.34:.273),u*.49),ry=rx*.097,side=Math.min(w*(compact?.40:.252),h*.45);
 return {w,h,u,cx,cy,rx,ry,side,barCy:cy-h*.025,barRy:rx*.103,cover:{x:cx-side/2,y:cy-side*1.025,w:side,h:side},
 mark:{x:cx,y:h*.031,w:w*.30,h:h*.035,size:u*.026,safeInk:true},
 artist:{x:cx,y:h*.121,w:w*.85,h:h*.065,size:u*.046,safeInk:true},
 track:{x:cx,y:h*.191,w:w*.84,h:h*.052,size:u*.039,safeInk:true},
 clock:{x:cx,y:h*.921,w:Math.min(w*.70,side),h:h*.027,size:u*.017,safeInk:true},
 progress:{x:cx-side/2,y:h*.891,w:side,h:u*.008}};
}
// Two 32-position arcs. Every pair of original frequency bins is represented
// on the visible front arc as well as the partly occluded rear arc.
export function silverOrbitBars(w,h,s){
 const l=silverOrbitLayout(w,h),a=[],levels=[];
 for(let i=0;i<32;i++){
  const a0=clamp(Number(s.bands?.[i*2])||0),a1=clamp(Number(s.bands?.[i*2+1])||0);
  levels.push(.91*Math.max(a0,a1)+.09*(a0+a1)/2);
 }
 const powers=levels.map((v,i)=>{
  let bed=0,n=0;for(let j=Math.max(0,i-4);j<=Math.min(31,i+4);j++)if(Math.abs(j-i)>=2){bed+=levels[j];n++;}
  bed/=Math.max(1,n);
  const focus=.065+.935*Math.pow(clamp((v-bed)/Math.max(.12,v)),.86);return Math.pow(v,1.45)*focus;
 });
 for(const near of [false,true])for(let i=0;i<32;i++){
  const angle=Math.PI*(i+.5)/32,depth=Math.sin(angle),theta=near?Math.PI-angle:Math.PI+angle,v=levels[i],power=powers[i];
  const scale=near?.27+.73*depth:.26+.43*depth,base=l.barCy+l.barRy*Math.sin(theta);
  const width=l.u*.020*scale,height=Math.min(base-h*.23,Math.max(width*.58,l.u*(.010+.75*power)*scale));
  a.push({index:(near?32:0)+i,lo:i*2,hi:i*2+2,x:l.cx+l.rx*.846*Math.cos(theta),y:base,height,width,depth:near?depth:-depth,near,power,v});
 }
 return a;
}
export function silverOrbitClock(t,duration){
 const valid=Number.isFinite(duration)&&duration>0,elapsed=Math.max(0,Number.isFinite(t)?t:0),now=valid?Math.min(elapsed,duration):elapsed;
 const fmt=x=>{const n=Math.floor(Math.max(0,x)+1e-7);return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(v=>String(v).padStart(2,'0')).join(':');};
 return {fraction:valid?clamp(now/duration):0,text:fmt(now)+' - '+(valid?fmt(duration):'--:--:--')};
}
const silverOrbitBackgroundCache=new Map();
let silverOrbitArt=null;
function silverOrbitDefault(c){
 if(silverOrbitArt)return silverOrbitArt;
 const a=stageCanvas(c,640,640),g=a.getContext('2d');g.scale(640,640);
 // Original fictional musician: cap, beard, textured jacket and thoughtful
 // seated pose, with an industrial structure in the background.
 g.fillStyle=grad(g,0,0,1,1,[[0,'#c9cdd0'],[.38,'#94999b'],[1,'#363b40']]);g.fillRect(0,0,1,1);
 for(let i=0;i<8;i++){const x=i*.135-.12;g.fillStyle=i%2?'#b6b9ba':'#72787a';g.fillRect(x,.33,.075,.38);line(g,[[x,.33],[x+.15,.24]],'#e4e6e6',.018);}
 // Crossing beams and braces, recessed under the roof.
 for(let i=0;i<5;i++){const y=.12+i*.16;line(g,[[.43,y+.10],[1,y-.12]],'#42484d',.062);line(g,[[.43,y+.072],[1,y-.148]],'#b0b3b3',.016);}
 poly(g,[[.65,0],[.75,0],[1,.37],[1,.47]],'#61686b');line(g,[[.66,0],[1,.45]],'#c1c3c2',.019);
 // Jacket body, shoulder and seams.
 g.beginPath();g.moveTo(.23,1);g.bezierCurveTo(.24,.71,.31,.59,.44,.52);g.bezierCurveTo(.58,.47,.75,.49,.86,.61);g.bezierCurveTo(.95,.74,.98,.90,1,1);g.closePath();g.fillStyle=grad(g,.23,.54,.96,.92,[[0,'#363b3e'],[.30,'#73797a'],[.62,'#535a5d'],[1,'#292e32']]);g.fill();
 g.save();g.clip();for(let i=0;i<1800;i++){const x=stageHash(i,1,940),y=.48+stageHash(i,2,941)*.52,len=.004+stageHash(i,3,942)*.024;line(g,[[x,y],[x+len*.38,y+len]],i%3?'#d0d1d018':'#10151937',.0018);}g.restore();
 line(g,[[.68,.54],[.79,.65],[.83,.90],[.89,1]],'#282e32',.015);line(g,[[.70,.54],[.81,.65],[.85,.90],[.91,1]],'#b4b7b76b',.005);
 poly(g,[[.40,.54],[.48,.61],[.41,.76],[.29,.62]],'#4b5154');poly(g,[[.58,.54],[.66,.60],[.55,.78],[.47,.62]],'#6d7375');
 poly(g,[[.45,.64],[.52,.69],[.57,1],[.39,1]],'#a9a9a4');line(g,[[.45,.69],[.46,1]],'#282b2b',.009);
 // Neck, ear and face, partially obscured by the visor.
 g.beginPath();g.moveTo(.48,.43);g.bezierCurveTo(.58,.42,.63,.43,.63,.54);g.lineTo(.57,.63);g.lineTo(.47,.57);g.closePath();g.fillStyle='#78655a';g.fill();
 g.beginPath();g.moveTo(.37,.23);g.bezierCurveTo(.42,.15,.57,.15,.64,.23);g.bezierCurveTo(.70,.31,.63,.42,.60,.50);g.bezierCurveTo(.54,.57,.43,.53,.39,.47);g.lineTo(.36,.40);g.lineTo(.32,.37);g.lineTo(.36,.34);g.closePath();g.fillStyle=grad(g,.34,.22,.66,.48,[[0,'#c3afa0'],[.43,'#a38c7c'],[1,'#63584f']]);g.fill();
 g.beginPath();g.ellipse(.626,.341,.032,.056,-.19,0,TAU);g.fillStyle='#ae8e7c';g.fill();line(g,[[.626,.316],[.615,.342],[.626,.364]],'#705c50',.009);
 g.beginPath();g.moveTo(.37,.385);g.bezierCurveTo(.42,.40,.43,.38,.47,.42);g.bezierCurveTo(.52,.46,.56,.41,.61,.375);g.bezierCurveTo(.60,.51,.55,.55,.48,.55);g.bezierCurveTo(.41,.53,.38,.47,.37,.385);g.closePath();g.fillStyle=grad(g,.36,.40,.61,.54,[[0,'#44413d'],[.5,'#282a29'],[1,'#14191b']]);g.fill();
 for(let i=0;i<170;i++){const x=.39+stageHash(i,7,949)*.18,y=.43+stageHash(i,8,950)*.10;line(g,[[x,y],[x+.003,y+.008]],i%3?'#9a8c7c33':'#14181980',.0018);}
 line(g,[[.376,.337],[.43,.329]],'#342e2a',.011);line(g,[[.366,.403],[.413,.413]],'#382d29',.008);
 // Curved crown, visor, panels and an original understated red stitch mark.
 g.beginPath();g.moveTo(.29,.24);g.bezierCurveTo(.29,.11,.43,.075,.55,.092);g.bezierCurveTo(.64,.107,.69,.16,.68,.25);g.lineTo(.54,.267);g.closePath();g.fillStyle=grad(g,.28,.10,.68,.26,[[0,'#282b30'],[.40,'#4c4e50'],[1,'#22262a']]);g.fill();
 g.beginPath();g.moveTo(.29,.23);g.bezierCurveTo(.39,.192,.54,.21,.61,.26);g.bezierCurveTo(.50,.259,.33,.27,.22,.332);g.bezierCurveTo(.15,.341,.20,.268,.29,.23);g.closePath();g.fillStyle=grad(g,.19,.20,.52,.32,[[0,'#55585a'],[.57,'#333638'],[1,'#16191b']]);g.fill();
 line(g,[[.47,.10],[.44,.15],[.44,.22]],'#777b7d66',.006);line(g,[[.35,.17],[.37,.14],[.40,.16],[.38,.18]],'#89504b',.011);
 // Bent wrist and fingers near the mouth, with visible knuckle planes.
 g.beginPath();g.moveTo(.27,.73);g.bezierCurveTo(.28,.62,.29,.55,.35,.51);g.lineTo(.38,.46);g.bezierCurveTo(.40,.43,.43,.43,.44,.46);g.lineTo(.42,.50);g.bezierCurveTo(.45,.53,.44,.56,.41,.60);g.lineTo(.39,.73);g.closePath();g.fillStyle=grad(g,.28,.48,.44,.72,[[0,'#c3ad9b'],[.55,'#8a7162'],[1,'#574c44']]);g.fill();
 for(let i=0;i<3;i++)line(g,[[.35+i*.022,.53+i*.014],[.405+i*.006,.50+i*.025]],'#59483d',.006);
 g.beginPath();g.moveTo(.23,1);g.lineTo(.24,.73);g.lineTo(.39,.69);g.lineTo(.43,1);g.closePath();g.fillStyle=grad(g,.23,.74,.43,1,[[0,'#62686b'],[1,'#31363b']]);g.fill();line(g,[[.25,.75],[.38,.72]],'#c0c3c366',.008);
 // Small original material grain on the whole illustration.
 const grain=stageTexture(c,'silver-orbit-grain',320,320,(d,i,x,y)=>{const v=stageHash(Math.floor(x*320),Math.floor(y*320),922);d[i]=d[i+1]=d[i+2]=v>.5?255:0;d[i+3]=Math.round(Math.abs(v-.5)*24);});g.drawImage(grain,0,0,1,1);
 silverOrbitArt=a;return a;
}
function silverOrbitPhoto(c,img,x,y,w,h){
 const iw=img?.naturalWidth||img?.videoWidth||img?.width,ih=img?.naturalHeight||img?.videoHeight||img?.height;
 if(!iw||!ih)return;
 const scale=Math.max(w/iw,h/ih),sw=w/scale,sh=h/scale;
 drawPhoto(c,img,(iw-sw)/2,(ih-sh)/2,sw,sh,x,y,w,h);
}
function silverOrbitBackground(c,w,h,l,img){
 const key=(w/h).toFixed(5);let a=silverOrbitBackgroundCache.get(key);
 if(!a){const bw=960,bh=Math.round(bw*h/w);a=stageCanvas(c,bw,bh);const g=a.getContext('2d');
 g.fillStyle=grad(g,0,0,0,bh,[[0,'#202330'],[.46,'#0d101a'],[.71,'#0d1017'],[1,'#090a0e']]);g.fillRect(0,0,bw,bh);
 silverOrbitBackgroundCache.set(key,a);while(silverOrbitBackgroundCache.size>4)silverOrbitBackgroundCache.delete(silverOrbitBackgroundCache.keys().next().value);}
 c.drawImage(a,0,0,w,h);
 c.save();c.globalAlpha=.34;c.filter='grayscale(1) blur('+Math.max(1,l.u*.0038)+'px)';silverOrbitPhoto(c,img,0,-h*.29,w,h*1.15);c.restore();
 c.fillStyle=grad(c,0,0,0,h,[[0,'#12162648'],[.30,'#10142270'],[.54,'#0b0e18bd'],[.74,'#101018ff'],[1,'#08090dff']]);c.fillRect(0,0,w,h);
 const fog=grad(c,0,h*.55,0,h*.77,[[0,'#b9c4da00'],[.26,'#a8adc31a'],[.45,'#c6c9d02b'],[.54,'#dce0e735'],[.70,'#b7bdcc19'],[1,'#dfe6ff00']]);c.fillStyle=fog;c.fillRect(0,h*.55,w,h*.22);
}
function silverOrbitReflection(c,l,img){
 const b=l.cover,start=l.cy+l.ry*.72,depth=l.h*.151,n=48,iw=img?.naturalWidth||img?.videoWidth||img?.width,ih=img?.naturalHeight||img?.videoHeight||img?.height;if(!iw||!ih)return;
 const sw=Math.min(iw,ih),sx=(iw-sw)/2,sy=(ih-sw)/2;
 c.save();c.beginPath();c.rect(b.x,start,b.w,depth);c.clip();
 for(let i=0;i<n;i++){const f=i/n,dy=depth/n; c.globalAlpha=.50*Math.pow(1-f,1.25);c.save();c.translate(b.x,start+i*dy+dy);c.scale(1,-1);drawPhoto(c,img,sx,sy+sw*(1-(i+1)/n),sw,sw/n,0,0,b.w,dy+.25);c.restore();}
 c.restore();
}
function silverOrbitDisc(c,l){
 const {cx,cy,rx,ry,u}=l;
 const ellipse=(r,y,fill,stroke,width)=>{c.beginPath();c.ellipse(cx,y,rx*r,ry*r,0,0,TAU);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}};
 c.save();c.shadowColor='#e5eaff90';c.shadowBlur=u*.011;ellipse(1,cy+u*.010,'#45464b','#999fa8',u*.002);c.restore();
 ellipse(1,cy,grad(c,0,cy-ry,0,cy+ry,[[0,'#53565e'],[.31,'#a8aaae'],[.63,'#c7c9cc'],[1,'#73767d']]),'#f5f5f5',u*.004);
 ellipse(.868,cy-u*.004,'#15171c','#777a83',u*.0016);
 c.save();c.beginPath();c.ellipse(cx,cy+u*.010,rx*.992,ry*.99,0,.12,Math.PI-.12);c.strokeStyle='#e4e7efac';c.lineWidth=u*.002;c.stroke();c.restore();
}
function silverOrbitCapsule(c,b,l,glowOnly=false){
 const x=b.x,y=b.y-b.height,w=b.width,h=b.height,r=w/2;
 c.beginPath();c.roundRect(x-w/2,y,w,h,Math.min(r,h/2));
 if(glowOnly){c.fillStyle='rgba(240,244,255,'+(.10+.82*b.power)+')';c.fill();return;}
 if(h<=w*1.08){c.fillStyle='#fcfdff';c.fill();return;}
 c.fillStyle=grad(c,x-w/2,y,x+w/2,y,[[0,'#c9ccd233'],[.48,'#20232a44'],[1,'#dbdfe780']]);c.fill();c.strokeStyle='#f8f9fb';c.lineWidth=Math.max(.65,l.u*.0030*(b.near?.88:.57));c.stroke();
 const inset=w*.19,ih=Math.min(h*.88,Math.max(w*.48,h*(.67+.21*b.v)));
 c.beginPath();c.roundRect(x-w/2+inset,b.y-ih-w*.10,w-2*inset,ih,Math.min((w-2*inset)/2,ih*.3));c.fillStyle='#ffffff';c.fill();
 if(h>w*2){circle(c,x,y+w*.60,w*.115,'#ffffff');}
}
// Floor receives the visible spectrum's actual silhouette and power, fading
// away from the ring. This is not a second independent visualizer.
export function silverOrbitReflectionBars(l,bars){
 return bars.filter(b=>b.near).map(b=>({x:b.x,y:l.cy+l.ry*.84,height:Math.min(l.h*.13,b.height*.62),width:b.width*.82,alpha:.025+.24*b.power}));
}
function silverOrbitSpectrumReflection(c,l,bars){
 c.save();c.filter='blur('+Math.max(1,l.u*.003)+'px)';
 for(const b of silverOrbitReflectionBars(l,bars)){if(b.height<=0)continue;c.fillStyle=grad(c,b.x,b.y,b.x,b.y+b.height,[[0,'rgba(224,229,239,'+b.alpha+')'],[1,'rgba(224,229,239,0)']]);c.fillRect(b.x-b.width/2,b.y,b.width,b.height);}
 c.restore();
}
let silverOrbitGlow=null;
function silverOrbitBloom(c,l,bars,near){
 const {w,h,u}=l,scale=Math.min(1,720/w,720/h),bw=Math.ceil(w*scale),bh=Math.ceil(h*scale);
 if(!silverOrbitGlow||silverOrbitGlow.width!==bw||silverOrbitGlow.height!==bh)silverOrbitGlow=stageCanvas(c,bw,bh);
 const g=silverOrbitGlow.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,bw,bh);g.setTransform(bw/w,0,0,bh/h,0,0);
 for(const b of bars)if(b.near===near)silverOrbitCapsule(g,b,l,true);
 c.save();c.globalCompositeOperation='screen';c.globalAlpha=.72;c.filter='blur('+Math.max(1,u*.015)+'px)';c.drawImage(silverOrbitGlow,0,0,w,h);c.restore();
}
export function silverOrbitCover(img){return img.cover||img['silver-orbit-cover.webp']||null;}
function silverOrbit(c,w,h,s,t,m,img){
 const l=silverOrbitLayout(w,h),cover=silverOrbitCover(img)||silverOrbitDefault(c),back=img.background||cover,bars=silverOrbitBars(w,h,s);
 silverOrbitBackground(c,w,h,l,back);silverOrbitReflection(c,l,cover);silverOrbitSpectrumReflection(c,l,bars);silverOrbitDisc(c,l);
 silverOrbitBloom(c,l,bars,false);for(const b of bars.filter(b=>!b.near).sort((a,b)=>a.depth-b.depth))silverOrbitCapsule(c,b,l);
 const b=l.cover;silverOrbitPhoto(c,cover,b.x,b.y,b.w,b.h);
 silverOrbitBloom(c,l,bars,true);for(const b of bars.filter(b=>b.near).sort((a,b)=>a.depth-b.depth))silverOrbitCapsule(c,b,l);
 const font='"Segoe UI", "DejaVu Sans", Arial, sans-serif';
 sceneCaption(c,'SONOMOTION',l.mark,[{font,weight:'700',color:'#f2f3f5'}]);
 styledCaption(c,m,'artist',l.artist,[{font,weight:'700',color:'#f9f9fa'}]);styledCaption(c,m,'track',l.track,[{font,weight:'400',color:'#d0d2d7'}]);
 const p=silverOrbitClock(t,s.duration),z=l.progress;c.beginPath();c.roundRect(z.x,z.y-z.h/2,z.w,z.h,z.h/2);c.strokeStyle='#a4a7ae65';c.lineWidth=Math.max(.7,l.u*.0015);c.stroke();
 if(p.fraction>0){c.beginPath();c.roundRect(z.x,z.y-z.h/2,z.w*p.fraction,z.h,z.h/2);c.fillStyle='#dedee1a8';c.fill();}
 sceneCaption(c,p.text,l.clock,[{font,weight:'400',color:'#a6a7ae'}]);
}


/* Original articulated 2.5D DJ, separate optical and spectral layers. */
export function chromeDjLayout(w,h){
 const compact=w/h<1.4,u=Math.min(w,h),scale=Math.min(h/608,w/(compact?940:1080)),cx=w*.5,floor=h*(compact?.88:.905);
 return {w,h,u,scale,cx,floor};
}
// Original generated transparent atlas. Coordinates are pixel-verified after
// compression. The shoulder, elbow and wrist artwork follows the existing IK.
export const CHROME_DJ_ART={body:[41,2,310,537],upper:[422,52,118,279],fore:[619,67,86,259],glove:[783,105,106,228],deck:[364,376,591,153]};
function chromeDjSprite(c,img,key,x,y,w,h){
 c.drawImage(img,...CHROME_DJ_ART[key],x,y,w,h);
}
function chromeDjSpriteArm(c,img,side,a,front=false){
 c.save();c.translate(side*147,220);c.scale(side,1);c.rotate(-a.upper*side);
 if(!front){chromeDjSprite(c,img,'upper',-40,-21,80,188);c.restore();return;}
 c.translate(0,155);c.rotate(-a.lower*side);chromeDjSprite(c,img,'fore',-33,-14,66,160);
 c.translate(0,135);c.rotate(-a.hand*side);chromeDjSprite(c,img,'glove',-23,-10,46,77);c.restore();
}
function chromeDjSpriteBody(c,img,pose){
 c.save();c.translate(pose.sway,pose.nod);c.rotate(pose.turn*.19);
 chromeDjSpriteArm(c,img,-1,pose.left);chromeDjSpriteArm(c,img,1,pose.right);
 chromeDjSprite(c,img,'body',-170,-20,340,568);
 chromeDjSpriteArm(c,img,-1,pose.left,true);chromeDjSpriteArm(c,img,1,pose.right,true);
 c.restore();
}
// Same transform as the rendered arms: moving light is attached to actual joints.
export function chromeDjHandAnchor(l,pose,side){
 const a=side<0?pose.left:pose.right,q=chromeDjArmPoints(side*147,220,a).wrist,
  angle=pose.turn*.19,cs=Math.cos(angle),sn=Math.sin(angle);
 return {x:l.cx+l.scale*1.13*(pose.sway+q.x*cs-q.y*sn),y:l.floor-548*l.scale+l.scale*(pose.nod+q.x*sn+q.y*cs)};
}
export function chromeDjHandSpark(l,pose,side,i,t,s){
 const a=chromeDjHandAnchor(l,pose,side),f=((stageHash(i,side,1901)+t*(.68+.42*stageHash(i,side,1902)))%1+1)%1,
  noise=stageHash(i,side,1903)-.5,band=clamp(Number(s.bands?.[i%64])||0),
  hit=clamp(.48*(s.bass||0)+.58*(s.onset||0)+.31*(s.beat||0)),fade=Math.sin(Math.PI*f)**1.4;
 return {x:a.x+side*l.u*(.32*f+.10*f*f)+noise*l.u*.21*f,y:a.y-l.u*(.18*f+.20*f*f)+noise*l.u*.13*f,
  r:l.u*(.00065+.0022*stageHash(i,side,1904))*(.6+.65*band),alpha:fade*(.04+.62*hit+.34*band)};
}
function chromeDjHandLight(c,l,pose,s,t){
 c.save();c.globalCompositeOperation='screen';
 for(const side of [-1,1]){
  const a=chromeDjHandAnchor(l,pose,side),hit=clamp(.70*(s.onset||0)+.36*(s.bass||0)+.18*(s.beat||0)),r=l.u*(.055+.07*hit);
  c.globalAlpha=.10+.68*hit;circle(c,a.x,a.y,r,radial(c,a.x,a.y,r,'#a5c9ff'));
  for(let k=0;k<3;k++){
   c.beginPath();for(let i=k;i<210;i+=3){const p=chromeDjHandSpark(l,pose,side,i,t,s);if(p.alpha<.08)continue;c.moveTo(p.x,p.y);c.rect(p.x,p.y,p.r,p.r);}
   c.globalAlpha=(.20+.65*hit)*[.52,.74,1][k];c.fillStyle=['#5a85ff','#b0caff','#f8f4ff'][k];c.fill();
  }
 }
 c.restore();
}
// Analytic two-bone IK; elbow stays on the outside of the body.
export function chromeDjReach(side,x,y,hand=0){
 const sx=side*147,sy=220,L=155,F=135,dx=x-sx,dy=y-sy,d=Math.min(L+F-.01,Math.max(Math.abs(L-F)+.01,Math.hypot(dx,dy))),theta=Math.atan2(dx,dy);
 const upper=theta+side*Math.acos(clamp((L*L+d*d-F*F)/(2*L*d),-1,1));
 const lower=-side*Math.acos(clamp((d*d-L*L-F*F)/(2*L*F),-1,1));
 return {upper,lower,hand:hand-upper-lower};
}
export function chromeDjPose(t,s){
 t=Number.isFinite(t)?Math.max(0,t):0;
 const beat=clamp(s.beat||0),bass=clamp(s.bass||0),onset=clamp(s.onset||0),phase=(t/7.6)%1;
 const pulse=(center,width)=>{const d=Math.abs(phase-center),q=Math.min(d,1-d)/width;return q>=1?0:Math.pow(Math.cos(q*Math.PI/2),2);};
 const raise=pulse(.03,.18),spread=pulse(.46,.15),bend=pulse(.77,.12),mix=(a,b,k)=>a+(b-a)*k;
 const sway=Math.sin(t*1.54)*4+Math.sin(t*.76)*3,nod=Math.sin(t*3.8)*2+beat*3;
 // The deck is at y=548; fingertips end near y=542 during the resting gesture.
 const restY=493-nod,restX=112,restMotion=Math.sin(t*3.2)*6;
 const lx=mix(mix(-restX-restMotion,-343,raise),-393,spread),ly=mix(mix(restY,25,raise),219,spread);
 const rx=mix(mix(restX-restMotion,395,spread),240,bend),ry=mix(mix(restY,233,spread),345,bend);
 const left=chromeDjReach(-1,lx,ly,mix(0,-2.4,raise)-spread*.9),right=chromeDjReach(1,rx,ry,spread*1.05+bend*.38);
 return {sway,nod,turn:Math.sin(t*1.07)*.115,light:clamp(.055+.22*bass+.20*beat+.66*onset),left,right,lift:beat*3};
}
export function chromeDjSpectrum(s,t){
 const rows=[];t=Number.isFinite(t)?t:0;
 for(let i=0;i<64;i++){const v=clamp(Number(s.bands?.[i])||0),x=(i+.5)/64;
  rows.push({i,x,v,height:.024+.23*Math.pow(v,.72),phase:x*TAU*2-t*.65});
 }return rows;
}
function chromeDjShape(c,fill,path,stroke=null,width=1){c.beginPath();path(c);c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}}
function chromeDjMetal(c,x,y,w,h){return grad(c,x,y,x+w,y+h,[[0,'#080809'],[.13,'#171618'],[.23,'#474448'],[.30,'#8b8585'],[.36,'#302d30'],[.48,'#0c0c0e'],[.68,'#171719'],[.80,'#595658'],[.85,'#a5a09f'],[.91,'#333033'],[1,'#070809']]);}
function chromeDjShine(c,x,y,rx,ry,angle,alpha=.36){c.save();c.translate(x,y);c.rotate(angle);c.scale(rx,ry);const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(228,219,215,'+alpha+')');g.addColorStop(.22,'rgba(199,190,190,'+(alpha*.52)+')');g.addColorStop(1,'rgba(145,140,148,0)');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();}
export function chromeDjArmPoints(x,y,a){
 const ex=x+155*Math.sin(a.upper),ey=y+155*Math.cos(a.upper),angle=a.upper+a.lower;
 return {elbow:{x:ex,y:ey},wrist:{x:ex+135*Math.sin(angle),y:ey+135*Math.cos(angle)}};
}
function chromeDjArm(c,x,y,side,a,front=false){
 c.save();c.translate(x,y);c.scale(side,1);c.rotate(-a.upper*side);
 if(!front){c.save();c.scale(1,155/133);
 // Jointed shoulder, sleeve and elbow. Sleeve volume has distinct highlights and folds.
 chromeDjShape(c,chromeDjMetal(c,-36,0,82,25),p=>{p.moveTo(-35,-16);p.bezierCurveTo(-57,27,-46,82,-33,134);p.quadraticCurveTo(0,157,38,132);p.bezierCurveTo(42,79,46,29,30,-12);},'#121316',2);
 chromeDjShine(c,-19,48,10,48,-.12,.37);chromeDjShine(c,17,106,19,9,-.32,.27);
 line(c,[[-33,10],[-27,45],[-22,89],[-30,124]],'#b0b3b566',2);
 for(let j=0;j<4;j++){let yy=77+j*14;line(c,[[-37,yy],[0,yy+9],[31,yy-3]],'#04050799',3);line(c,[[-30,yy+3],[2,yy+12],[25,yy+2]],'#85878b55',1.7);}
 c.restore();}
 if(!front){c.restore();return;}
 c.translate(0,155);c.rotate(-a.lower*side);c.save();c.scale(1,135/108);
 chromeDjShape(c,chromeDjMetal(c,-31,0,68,15),p=>{p.moveTo(-34,-10);p.bezierCurveTo(-40,29,-26,82,-22,103);p.quadraticCurveTo(0,115,26,100);p.bezierCurveTo(35,64,37,22,31,-8);},'#121316',2);
 chromeDjShine(c,-12,45,12,36,.15,.28);chromeDjShine(c,15,78,20,8,-.33,.45);
 for(let j=0;j<4;j++){const yy=27+j*18;line(c,[[-29,yy],[2,yy+7],[28,yy-3]],'#06070988',3);line(c,[[-24,yy+4],[5,yy+10],[24,yy+1]],'#92949866',1.6);}
 c.fillStyle='#17191c';c.fillRect(-24,94,49,16);for(let j=0;j<9;j++)line(c,[[-21+j*5,96],[-21+j*5,109]],'#595b5e66',1.3);
 c.restore();c.translate(0,135);c.rotate(-a.hand*side);
 chromeDjShape(c,chromeDjMetal(c,-22,0,45,20),p=>{p.moveTo(-20,0);p.quadraticCurveTo(-25,15,-18,34);p.quadraticCurveTo(0,47,19,31);p.lineTo(21,3);},'#15171a',1.5);
 for(let j=0;j<4;j++){const xx=-16+j*10,ln=24+(j===1?11:j===2?7:0);chromeDjShape(c,chromeDjMetal(c,xx-3,22,8,5),p=>{p.moveTo(xx-4,24);p.quadraticCurveTo(xx-6,ln+30,xx,ln+32);p.quadraticCurveTo(xx+5,ln+30,xx+4,24);},'#16191b',.9);}
 chromeDjShape(c,'#292b2e',p=>{p.moveTo(-18,10);p.quadraticCurveTo(-32,16,-29,34);p.lineTo(-21,38);p.lineTo(-12,24);});
 c.restore();
}
function chromeDjBody(c,pose){
 c.save();c.translate(pose.sway,pose.nod);c.rotate(pose.turn*.19);
 // Left/right arms behind torso, with articulated sleeve-to-wrist continuity.
 chromeDjArm(c,-147,220,-1,pose.left);chromeDjArm(c,147,220,1,pose.right);
 chromeDjShape(c,chromeDjMetal(c,-185,180,340,85),p=>{p.moveTo(-72,171);p.quadraticCurveTo(-141,173,-177,223);p.bezierCurveTo(-190,288,-174,388,-166,526);p.lineTo(-86,548);p.lineTo(95,548);p.lineTo(168,526);p.bezierCurveTo(181,390,186,281,171,220);p.quadraticCurveTo(140,179,69,172);},'#121315',2);
 // Fitted matte black inner garment with shaped seams and softer curved highlights.
 chromeDjShape(c,grad(c,-92,210,108,390,[[0,'#0a0b0c'],[.3,'#414347'],[.49,'#141619'],[.7,'#2c2e31'],[1,'#08090a']]),p=>{p.moveTo(-61,186);p.bezierCurveTo(-100,244,-113,290,-100,349);p.quadraticCurveTo(-74,417,-83,521);p.quadraticCurveTo(0,552,88,521);p.quadraticCurveTo(74,424,101,346);p.bezierCurveTo(111,285,92,238,63,186);},'#08090a',2);
 for(const side of [-1,1]){
  c.save();c.scale(side,1);
  chromeDjShape(c,grad(c,7,259,94,324,[[0,'#111315'],[.32,'#4b4e51'],[.55,'#1b1d20'],[1,'#090b0c']]),p=>{p.moveTo(4,275);p.bezierCurveTo(32,230,87,242,98,296);p.bezierCurveTo(90,339,34,348,4,308);},'#101113',1.8);
  chromeDjShape(c,chromeDjMetal(c,73,176,102,42),p=>{p.moveTo(67,174);p.lineTo(151,197);p.lineTo(114,251);p.lineTo(153,273);p.lineTo(81,418);p.quadraticCurveTo(100,290,67,174);},'#0a0b0d',2);
  line(c,[[69,178],[111,246],[153,273],[81,418]],'#a6a9ab70',2);
  chromeDjShine(c,57,292,35,13,-.52,.49);chromeDjShine(c,27,268,19,24,-.32,.15);
  chromeDjShine(c,124,340,11,95,.10,.28);chromeDjShine(c,128,470,17,38,-.12,.18);
  line(c,[[30,340],[45,403],[39,472],[15,501]],'#71747888',1.7);
  line(c,[[103,382],[121,462],[114,532]],'#b5b7b844',2);
  line(c,[[160,265],[153,358],[165,451]],'#060708aa',4);
  c.restore();
 }
 chromeDjShine(c,-30,403,14,72,-.13,.13);chromeDjShine(c,29,414,10,66,.10,.12);
 line(c,[[0,314],[0,400],[0,492]],'#08090a',2);
 line(c,[[-83,470],[-49,487],[0,508],[49,487],[83,470]],'#83868a88',2);
 // Forearms and hands are foreground, allowing visible contact with the mixer.
 chromeDjArm(c,-147,220,-1,pose.left,true);chromeDjArm(c,147,220,1,pose.right,true);
 // Neck and headphones, separately shaded cups and rim.
 chromeDjShape(c,grad(c,-41,119,42,176,[[0,'#151617'],[.45,'#292b2d'],[1,'#090a0a']]),p=>{p.moveTo(-35,113);p.lineTo(35,113);p.lineTo(48,185);p.quadraticCurveTo(0,220,-48,185);});
 c.beginPath();c.ellipse(0,183,55,29,0,0,TAU);c.strokeStyle='#090a0b';c.lineWidth=12;c.stroke();
 for(const side of [-1,1]){c.save();c.translate(side*50,188);c.rotate(side*.29);c.beginPath();c.ellipse(0,0,21,31,0,0,TAU);c.fillStyle=chromeDjMetal(c,-24,-30,48,14);c.fill();c.strokeStyle='#050607';c.lineWidth=3;c.stroke();c.beginPath();c.ellipse(side*5,0,12,25,0,0,TAU);c.strokeStyle='#93969a77';c.lineWidth=2;c.stroke();c.restore();}
 // Faceless shadowed head and individually layered glossy black hair.
 c.save();c.translate(0,4);c.rotate(pose.turn);
 chromeDjShape(c,grad(c,-57,28,65,125,[[0,'#282b2d'],[.40,'#151617'],[1,'#060708']]),p=>{p.moveTo(-66,45);p.bezierCurveTo(-77,0,-37,-18,8,-14);p.bezierCurveTo(62,-11,79,30,70,86);p.quadraticCurveTo(63,141,8,169);p.quadraticCurveTo(-43,146,-63,108);});
 chromeDjShape(c,chromeDjMetal(c,-80,0,146,40),p=>{p.moveTo(-76,62);p.bezierCurveTo(-86,10,-52,-23,1,-22);p.bezierCurveTo(59,-22,81,6,86,62);p.lineTo(101,91);p.lineTo(73,85);p.lineTo(82,124);p.lineTo(54,106);p.lineTo(42,145);p.lineTo(23,122);p.lineTo(-6,141);p.lineTo(-3,92);p.lineTo(-40,107);p.lineTo(-39,61);p.lineTo(-69,111);});
 for(let j=0;j<13;j++){
  const a=j/12,x=-68+136*a,root=-33+62*a,tip=-74+165*a,end=70+55*Math.sin(a*Math.PI*.88),bend=10+23*a;
  const fill=grad(c,x-9,8,x+23,41,[[0,'#09090b'],[.25,'#27262a'],[.45,'#706c6d'],[.55,'#aaa5a4'],[.67,'#403d40'],[.86,'#161619'],[1,'#08080a']]);
  chromeDjShape(c,fill,p=>{p.moveTo(root,-17+12*Math.abs(a-.5));p.bezierCurveTo(x-27,3,x-17,48,tip,end);p.bezierCurveTo(tip-27,end-13,x-bend,64,x-8,30);p.quadraticCurveTo(x-6,-4,root+8,-16);});
  c.beginPath();c.moveTo(root+2,-15);c.bezierCurveTo(x-20,6,x-12,50,tip-3,end-5);c.strokeStyle=j%3===0?'#d1cbca91':'#77717488';c.lineWidth=j%3===0?2.1:1.1;c.stroke();
 }

 c.restore();c.restore();
}
// Fixed particle identities: bounded, lazy and independent of frame/audio state.
const chromeDjPointSeeds=new Array(64*64),chromeDjSpraySeeds=new Array(3*780);
function makeChromeDjPointSeed(i,j){const n=i*79+j;return {rand:stageHash(n,7,1321),depth:(j+.2+stageHash(n,8,1322)*.6)/64,offset:stageHash(n,9,1323)-.5};}
function chromeDjPointSeed(i,j){
 if(!Number.isInteger(i)||i<0||i>=64||!Number.isInteger(j)||j<0||j>=64)return makeChromeDjPointSeed(i,j);
 const index=i*64+j;return chromeDjPointSeeds[index]??(chromeDjPointSeeds[index]=makeChromeDjPointSeed(i,j));
}
function makeChromeDjSpraySeed(i,layer){return {q:stageHash(i,layer,1330),r:stageHash(i,layer,1331),offset:stageHash(i,layer,1332)-.5};}
function chromeDjSpraySeed(i,layer){
 if(!Number.isInteger(i)||i<0||i>=780||!Number.isInteger(layer)||layer<0||layer>=3)return makeChromeDjSpraySeed(i,layer);
 const index=layer*780+i;return chromeDjSpraySeeds[index]??(chromeDjSpraySeeds[index]=makeChromeDjSpraySeed(i,layer));
}
export function chromeDjParticlePoint(r,j,t,l){
 const seed=chromeDjPointSeed(r.i,j),rand=seed.rand,depth=seed.depth,x=clamp(r.x+(rand-.5)*.017),z=clamp(depth);
 const ridge=.5+.5*Math.sin(x*TAU*2.2+z*9-t*.82),crest=Math.pow(ridge,3),wave=.034+.175*crest+.23*r.v*(.3+.7*crest);
 const y=l.floor-l.h*(.018+.235*z+wave*(.45+.55*z))+seed.offset*l.h*.016;
 return {x:x*l.w,y,z,crest,size:l.u*(.0010+.0025*rand)*(1.18-.48*z),color:crest>.65?(j%3===0?3:2):j%3===0?1:0};
}
export function chromeDjSprayPoint(i,layer,t,l,band){
 const seed=chromeDjSpraySeed(i,layer),q=seed.q,r=seed.r,phase=(q+t*(.083+layer*.012))%1,side=layer===1?1:-1;
 const fade=Math.sin(Math.PI*phase)**.65,spread=(r-.5)*l.w*(.014+.059*phase);
 const x=l.cx+side*l.w*(.08+.39*phase)+spread;
 const y=l.h*(.37-.51*phase+.09*Math.sin(phase*Math.PI*1.25))+seed.offset*l.h*(.018+.10*phase);
 return {x,y,size:l.u*(.00065+.0019*r)*(1+.45*band)*fade,fade};
}
function chromeDjParticles(c,l,s,t){
 const rows=chromeDjSpectrum(s,t),colors=['#2140ee','#286cff','#94b5ff','#fff6ff'],pts=[[],[],[],[]];
 // Dense coherent wave surface, grouped paths rather than thousands of draw calls.
 for(const r of rows)for(let j=0;j<64;j++){const p=chromeDjParticlePoint(r,j,t,l);pts[p.color].push(p);}
 for(let k=0;k<4;k++){c.beginPath();for(const p of pts[k])c.rect(p.x,p.y,p.size,p.size*.78);c.fillStyle=colors[k];c.globalAlpha=[.89,.94,.94,1][k];c.fill();}
 // Bright moving sprays with opacity/size fading to zero on wrap.
 for(let layer=0;layer<3;layer++){c.beginPath();for(let i=0;i<780;i++){const p=chromeDjSprayPoint(i,layer,t,l,rows[i%64].v);if(p.size>.05)c.rect(p.x,p.y,p.size,p.size);}
 c.globalAlpha=.43+clamp(s.high||0)*.40;c.fillStyle=layer===2?'#b28af5':'#f7efff';c.fill();}c.globalAlpha=1;
}
function chromeDjDeck(c,l,s,t,img){
 const {w,h,floor}=l,top=floor-h*.008,hh=h-top;
 if(img){
  chromeDjSprite(c,img,'deck',-w*.015,top,w*1.03,hh*1.12);
  c.save();c.globalCompositeOperation='screen';
  for(const side of [-1,1]){const x=w*(.5+side*.28),y=top+hh*.37,rx=w*.115,ry=hh*.24,hit=clamp(.72*(s.bass||0)+.40*(s.onset||0));c.globalAlpha=.17+.67*hit;c.beginPath();c.ellipse(x,y,rx,ry,0,t*1.8+side,t*1.8+side+Math.PI*1.2);c.strokeStyle='#72d6ff';c.lineWidth=Math.max(1,l.u*.003);c.stroke();}
  for(let i=0;i<64;i++){const v=clamp(Number(s.bands?.[i])||0);if(v<=0)continue;const x=w*(.374+i*.004);c.globalAlpha=.45+.55*v;c.fillStyle=v>.8?'#ffc577':'#62d8ff';c.fillRect(x,top+hh*.58-hh*.29*v,w*.0022,hh*.29*v);}
  c.restore();return;
 }
 c.save();c.beginPath();c.moveTo(w*.12,top);c.lineTo(w*.88,top);c.lineTo(w*1.04,h);c.lineTo(-w*.04,h);c.closePath();c.clip();
 c.fillStyle=grad(c,0,top,0,h,[[0,'#24272c'],[.38,'#101419'],[1,'#03070d']]);c.fillRect(0,top,w,hh);
 for(const side of [-1,1]){const x=w*(.5+side*.32),y=top+hh*.37,rx=w*.12,ry=hh*.28;
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle='#121619';c.fill();c.strokeStyle='#687680';c.lineWidth=l.u*.004;c.stroke();
  for(let k=1;k<6;k++){c.beginPath();c.ellipse(x,y,rx*(1-k*.13),ry*(1-k*.13),0,0,TAU);c.strokeStyle=k%2?'#858d8d66':'#05080c';c.lineWidth=1;c.stroke();}
  c.beginPath();c.ellipse(x,y,rx*.31,ry*.31,0,0,TAU);c.fillStyle=grad(c,x-rx*.31,y,x+rx*.31,y,[[0,'#4e5459'],[.32,'#b7b7b2'],[.53,'#767d7e'],[1,'#333b43']]);c.fill();
  const a=t*.85*side;c.beginPath();c.moveTo(x+rx*.35*Math.cos(a),y+ry*.35*Math.sin(a));c.lineTo(x+rx*.83*Math.cos(a),y+ry*.83*Math.sin(a));c.strokeStyle='#a9b3b9';c.stroke();
 }
 for(let i=0;i<10;i++)for(let j=0;j<5;j++){const x=w*(.37+i*.029),y=top+hh*(.14+j*.17),v=stageHash(i,j,1340);c.fillStyle='#080b0e';c.fillRect(x,y,w*.018,hh*.095);c.fillStyle=j===4?'#6c8186':v>.6?'#1c5d7e':'#373c40';c.fillRect(x+w*.002,y,w*.014,hh*.041);}
 for(let i=0;i<42;i++){const x=w*(.04+.92*stageHash(i,5,1341)),y=top+hh*stageHash(i,6,1342);c.fillStyle=i%5?'#2176a255':'#f4a235';c.fillRect(x,y,w*.007,hh*.035);}
 // Reflected blue particle field on the dark equipment, not an independent spectrum.
 c.save();c.globalCompositeOperation='screen';for(let k=0;k<550;k++){const x=w*stageHash(k,11,1343),y=top+hh*stageHash(k,12,1344),a=.07+.22*stageHash(k,13,1345);c.fillStyle='rgba(42,149,218,'+a+')';c.fillRect(x,y,w*(.001+.005*stageHash(k,14,1346)),Math.max(.6,hh*.025));}c.restore();
 for(let i=0;i<64;i++){const v=clamp(s.bands?.[i]||0),x=w*(.36+i*.0043);c.fillStyle=v>.8?'#ffb452':'#36b5eb';c.fillRect(x,top+hh*.07,w*.002,hh*.28*v);}
 c.restore();
}
function chromeDj(c,w,h,s,t,m,img={}){
 const l=chromeDjLayout(w,h),pose=chromeDjPose(t,s),{u,cx,floor,scale}=l,photo=img['chrome-dj-art.webp'],asset=photo?.width===959&&photo?.height===540?photo:null;
 c.fillStyle=grad(c,0,0,0,h,[[0,'#45202b'],[.18,'#502347'],[.34,'#56205d'],[.49,'#73216a'],[.66,'#4d2395'],[.83,'#3214bd'],[1,'#1420d0']]);c.fillRect(0,0,w,h);
 const horizon=h*.49;c.fillStyle=grad(c,0,horizon-h*.11,0,horizon+h*.105,[[0,'#f5153300'],[.31,'rgba(240,0,54,'+(.08+.40*pose.light)+')'],[.49,'rgba(255,19,57,'+(.39+.50*pose.light)+')'],[.53,'rgba(255,44,65,'+(.50+.40*pose.light)+')'],[.69,'#f6175d42'],[1,'#d1154300']]);c.fillRect(0,horizon-h*.12,w,h*.215);
 c.save();c.globalCompositeOperation='screen';const flare=c.createRadialGradient(cx,h*.31,0,cx,h*.31,h*.61);flare.addColorStop(0,'rgba(255,25,22,'+(.045+.82*pose.light)+')');flare.addColorStop(.28,'rgba(255,9,42,'+(.025+.53*pose.light)+')');flare.addColorStop(1,'#ff124300');c.fillStyle=flare;c.fillRect(0,0,w,h);c.restore();
 chromeDjParticles(c,l,s,t);
 chromeDjHandLight(c,l,pose,s,t);
 c.save();c.translate(cx,floor-548*scale);c.scale(scale*1.13,scale);if(asset)chromeDjSpriteBody(c,asset,pose);else chromeDjBody(c,pose);c.restore();
 // Local shoulder rim and narrow lens flare, not a full-screen opacity jump.
 c.save();c.globalCompositeOperation='screen';for(const x of [cx-scale*74,cx+scale*62]){const y=floor-scale*378,r=u*.115,g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,32,8,'+pose.light*.93+')');g.addColorStop(1,'#ff321000');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}c.restore();
 chromeDjDeck(c,l,s,t,asset);
}


// Original perspective industrial corridor. All geometry shares a moving camera;
// no source footage or pre-recorded lighting timeline is used.
export function turbineCamera(w,h,t){
 t=Number.isFinite(t)?Math.max(0,t):0;
 const u=Math.min(w,h),f=u*.92,travel=2.15*(1-Math.cos(t*TAU/19.6)),yaw=.036*Math.sin(t*TAU/19.6);
 return {w,h,u,f,x:-.12+.11*Math.sin(t*.31),y:1.72,z:travel,cx:w*(w/h<1.4?.65:.695)+yaw*f,cy:h*.435,near:.48};
}
export function turbineProject(c,x,y,z){
 const d=z-c.z;if(!Number.isFinite(d)||d<c.near-1e-8)return null;
 return [c.cx+(x-c.x)*c.f/d,c.cy-(y-c.y)*c.f/d];
}
export function turbineLights(s){
 const bands=Array.from({length:64},(_,i)=>clamp(Number(s.bands?.[i])||0)),out=[];
 for(let k=0;k<3;k++){
  const lo=[0,12,32][k],hi=[12,32,64][k],a=bands.slice(lo,hi),mean=a.reduce((x,y)=>x+y,0)/a.length,peak=Math.max(...a),on=clamp(s.onset||0),beat=clamp(s.beat||0);
  // A sustained frequency bed alone must not leave a lamp permanently on.
  const attack=Math.max(on,beat),transient=clamp((attack-.22)/.78);
  const isolated=clamp((peak-.91)/.09)*clamp((peak-mean-.55)/.35);
  const level=Math.pow(clamp((.78*peak+.22*mean-.21)/.79),1.12);
  const drive=Math.max(Math.pow(transient,1.55),isolated);
  const raw=clamp(level*drive*1.65),gate=raw<.045?0:raw;
  out.push({lo,hi,level:gate,color:['#d22bfa','#1477ff','#f5a847'][k],rgb:['211,34,250','23,109,255','255,166,55'][k]});
 }return out;
}
const turbineSpectrumEnvelope=Array.from({length:64},(_,i)=>.15+.85*Math.exp(-i/15));
export function turbineSpectrum(s){return Array.from({length:64},(_,i)=>{const v=clamp(Number(s.bands?.[i])||0);return {i,v,height:.0018+.043*Math.pow(v,1.5)*turbineSpectrumEnvelope[i]};});}
function turbineFace(c,cam,points,fill,stroke,width=1){
 // Clip in world space against the near plane before projecting.
 const z=cam.z+cam.near,out=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],ia=a[2]>=z,ib=b[2]>=z;if(ia)out.push(a);if(ia!==ib){const k=(z-a[2])/(b[2]-a[2]);out.push([a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,z+1e-7]);}}
 if(out.length<3)return;const pts=out.map(p=>turbineProject(cam,...p));if(pts.some(p=>!p))return;poly(c,pts,fill);if(stroke){c.beginPath();c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p);c.closePath();c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
function turbineLine(c,cam,a,b,col,width=1){
 const z=cam.z+cam.near;if(a[2]<z&&b[2]<z)return;
 if(a[2]<z||b[2]<z){const k=(z-a[2])/(b[2]-a[2]),p=[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,z+1e-7];if(a[2]<z)a=p;else b=p;}
 const p=turbineProject(cam,...a),q=turbineProject(cam,...b);if(p&&q)line(c,[p,q],col,width);
}
function turbineBox(c,cam,x,y,z,dx,dy,dz,colors){
 const a=[x,y,z],b=[x+dx,y,z],d=[x,y+dy,z],e=[x+dx,y+dy,z],f=[x,y,z+dz],g=[x+dx,y,z+dz],h=[x,y+dy,z+dz],i=[x+dx,y+dy,z+dz];
 turbineFace(c,cam,[f,g,i,h],colors[2]);turbineFace(c,cam,[a,f,h,d],colors[1]);turbineFace(c,cam,[b,g,i,e],colors[1]);turbineFace(c,cam,[d,e,i,h],colors[2]);turbineFace(c,cam,[a,b,e,d],colors[0]);
}
// Six independent generated source tiles in one compact local atlas.
export function turbineAtlasRect(index){
 if(!Number.isInteger(index)||index<0||index>5)return null;
 return index===4?[128,205,128,150]:[128*(index%3),192*Math.floor(index/3),128,192];
}
function turbineImageTriangle(c,img,src,p,q,r,reverse=false){
 c.save();c.beginPath();c.moveTo(...p);c.lineTo(...q);c.lineTo(...r);c.closePath();c.clip();
 if(reverse){c.transform(p[0]-q[0],p[1]-q[1],p[0]-r[0],p[1]-r[1],q[0]+r[0]-p[0],q[1]+r[1]-p[1]);}
 else c.transform(q[0]-p[0],q[1]-p[1],r[0]-p[0],r[1]-p[1],p[0],p[1]);
 c.drawImage(img,...src,0,0,1,1);c.restore();
}
function turbineTextureQuad(c,cam,img,index,points,alpha=1){
 if(!img||alpha<=0)return;
 const src=turbineAtlasRect(index),p=points.map(x=>turbineProject(cam,...x));
 if(!src||p.some(x=>!x))return;
 if(p.every(x=>x[0]<0)||p.every(x=>x[0]>cam.w)||p.every(x=>x[1]<0)||p.every(x=>x[1]>cam.h))return;
 c.save();c.globalAlpha*=alpha;
 turbineImageTriangle(c,img,src,p[0],p[1],p[3]);
 turbineImageTriangle(c,img,src,p[2],p[3],p[1],true);
 c.restore();
}
function turbineRoomMaterials(c,cam,img,L,R,H,Z){
 if(!img)return;
 // Geometry is anchored in world space, not a stationary screen overlay.
 // Fixed strip boundaries keep the surface still while the camera travels.
 for(let end=Z;end>cam.z+cam.near;end-=2.4){
  const start=Math.max(end-2.4,cam.z+cam.near+.001);
  if(end<=start)continue;
  const shade=.82/(1+Math.max(0,(start-cam.z)-5)*.085);
  for(let x=L;x<R-.001;x+=2.47){
   const x2=Math.min(R,x+2.47);
   turbineTextureQuad(c,cam,img,1,[[x,0,start],[x2,0,start],[x2,0,end],[x,0,end]],shade*.86);
   turbineTextureQuad(c,cam,img,2,[[x,H,start],[x2,H,start],[x2,H,end],[x,H,end]],shade*.63);
  }
  turbineTextureQuad(c,cam,img,0,[[L,H,start],[L,H,end],[L,0,end],[L,0,start]],shade*.78);
  turbineTextureQuad(c,cam,img,0,[[R,H,end],[R,H,start],[R,0,start],[R,0,end]],shade*.72);
 }
}
const turbineFogCache=new WeakMap();
function turbineFogTile(c,img,rgb){
 if(!img)return null;let cache=turbineFogCache.get(img);if(!cache){cache=new Map();turbineFogCache.set(img,cache);}
 if(cache.has(rgb))return cache.get(rgb);
 const a=stageCanvas(c,128,192),g=a.getContext('2d');
 g.drawImage(img,...turbineAtlasRect(5),0,0,128,192);
 g.globalCompositeOperation='multiply';g.fillStyle='rgb('+rgb+')';g.fillRect(0,0,128,192);
 g.globalCompositeOperation='destination-in';
 const mask=g.createRadialGradient(64,96,15,64,96,64);mask.addColorStop(0,'#fff');mask.addColorStop(.68,'#ffffffdc');mask.addColorStop(1,'#ffffff00');
 g.save();g.translate(64,96);g.scale(1,1.5);g.translate(-64,-96);
 // Mask the full rectangular raster with transparent outer edges.
 g.fillStyle=mask;g.fillRect(0,32,128,128);g.restore();
 g.globalCompositeOperation='source-over';cache.set(rgb,a);return a;
}
function turbineGeneratedFog(c,cam,img,z,y,r,g,rgb,t,idx){
 if(g<=0||!img)return;
 const tile=turbineFogTile(c,img,rgb);if(!tile)return;
 for(let k=0;k<7;k++){
  const phase=((t*.24+k/7+idx*.173)%1+1)%1;
  const x=-3.45+phase*6.55,wy=.12+(y-.12)*(1-phase),wz=z+.25+phase*1.05;
  const p=turbineProject(cam,x,wy,wz);if(!p)continue;
  const scale=Math.min(cam.u*.42,cam.f/(wz-cam.z)*(.39+.86*phase)*r);
  if(scale<1)continue;
  c.save();c.translate(...p);c.rotate(.13+.07*Math.sin(t*.8+k));c.scale(1,.50+.21*phase);
  c.globalAlpha=g*Math.sin(Math.PI*phase)*.85;
  c.drawImage(tile,-scale,-scale,scale*2,scale*2);c.restore();
 }
}
function turbinePipe(c,cam,x,z,r,top,bottom,art){
 const p=turbineProject(cam,x,top,z),q=turbineProject(cam,x,bottom,z);if(!p||!q)return;const rw=r*cam.f/(z-cam.z),hh=q[1]-p[1],left=p[0]-rw;
 if(rw<.6)return;
 const metal=grad(c,left,0,left+2*rw,0,[[0,'#070a0e'],[.15,'#171c22'],[.30,'#444b51'],[.40,'#333b43'],[.59,'#1a2028'],[.84,'#10141b'],[1,'#05070a']]);
 c.fillStyle=metal;c.fillRect(left,p[1],2*rw,hh);
 for(const k of [.13,.43,.74,.94]){const y=p[1]+hh*k;c.fillStyle='#090c10';c.fillRect(left-rw*.15,y-rw*.10,rw*2.30,rw*.31);c.fillStyle=metal;c.fillRect(left-rw*.14,y-rw*.09,rw*2.28,rw*.20);c.beginPath();c.ellipse(p[0],y-rw*.09,rw*1.14,rw*.18,0,0,TAU);c.strokeStyle='#515a62';c.lineWidth=Math.max(.6,rw*.035);c.stroke();for(let j=0;j<5;j++){const a=Math.PI*(j+.5)/5;circle(c,p[0]+Math.cos(a)*rw*1.03,y+Math.sin(a)*rw*.15,Math.max(.55,rw*.045),'#525b61','#12161a',.5);}}
 c.fillStyle=grad(c,left,0,left+2*rw,0,[[0,'#ffffff00'],[.27,'#8997a100'],[.34,'#9eabb34d'],[.44,'#ffffff00'],[1,'#ffffff00']]);c.fillRect(left,p[1]+hh*.1,rw*2,hh*.8);
 c.beginPath();c.ellipse(p[0],p[1],rw,rw*.21,0,0,TAU);c.fillStyle='#252b31';c.fill();
 // Lower curved junction into the transverse floor pipe.
 c.beginPath();c.moveTo(p[0],q[1]-rw);c.quadraticCurveTo(p[0],q[1]+rw,p[0]+rw*2.4,q[1]+rw*.55);c.strokeStyle='#080a0d';c.lineWidth=rw*1.86;c.stroke();c.beginPath();c.moveTo(p[0]-rw*.12,q[1]-rw);c.quadraticCurveTo(p[0]-rw*.12,q[1]+rw*.65,p[0]+rw*2.4,q[1]+rw*.55);c.strokeStyle='#222930';c.lineWidth=rw*1.40;c.stroke();c.beginPath();c.moveTo(p[0]-rw*.26,q[1]-rw);c.quadraticCurveTo(p[0]-rw*.16,q[1]+rw*.35,p[0]+rw*2.3,q[1]+rw*.12);c.strokeStyle='#59636b88';c.lineWidth=Math.max(1,rw*.17);c.stroke();
 if(art){c.save();c.globalCompositeOperation='screen';c.globalAlpha=.85/(1+Math.max(0,z-cam.z-5)*.08);c.drawImage(art,...turbineAtlasRect(3),left-rw*.4,p[1]-rw*.30,rw*3.7,hh+rw*1.25);c.restore();}
}
function turbineFanRing(c,cam,z,y,r,light,t,idx,art){
 const X=-3.65,P=(a,rr,offset=0)=>[X+offset,y+Math.sin(a)*rr,z+Math.cos(a)*rr];
 if(z+1.12*r<=cam.z+cam.near)return;
 const ring=(rr,fill,stroke,lw)=>{const pts=Array.from({length:64},(_,i)=>P(i/64*TAU,rr));turbineFace(c,cam,pts,fill,stroke,lw);};
 const rad=cam.f*r/Math.max(cam.near,z-cam.z),g=light.level;
 ring(r*1.12,'#15191d','#454c53',Math.max(.7,rad*.025));ring(r*1.04,'#343b41','#11161c',Math.max(.7,rad*.029));
 if(art&&z-r*1.1>cam.z+cam.near){
  const pts=Array.from({length:64},(_,i)=>turbineProject(cam,...P(i/64*TAU,r*1.10,.012)));
  if(pts.every(Boolean)){c.save();c.beginPath();c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p);c.closePath();c.clip();
   turbineTextureQuad(c,cam,art,4,[[X+.012,y+r*1.10,z-r*1.10],[X+.012,y+r*1.10,z+r*1.10],[X+.012,y-r*1.10,z+r*1.10],[X+.012,y-r*1.10,z-r*1.10]],.93);c.restore();}
 }
 ring(r*.88,'#151b20','#4c5660',Math.max(.6,rad*.011));
 const bright=light.rgb==='23,109,255'?'50,180,255':light.rgb;
 if(g>0)ring(r*.875,'rgba('+bright+','+(.90*g)+')',null,0);
 const angle=t*(1.45+idx*.11)+idx*1.8;
 for(let k=0;k<12;k++){
  const a=angle+k*TAU/12;
  const pts=[P(a,.13*r),P(a+.08,.44*r),P(a-.10,.83*r),P(a+.18,.88*r),P(a+.32,.45*r),P(a+.24,.14*r)];
  turbineFace(c,cam,pts,g>0?'rgba(27,33,38,'+(.68+.18*g)+')':'#343b42','#8594a04a',Math.max(.4,rad*.004));
  if(art){const pr=pts.map(p=>turbineProject(cam,...p));if(pr.every(Boolean)){const x=Math.min(...pr.map(p=>p[0])),y0=Math.min(...pr.map(p=>p[1])),ww=Math.max(...pr.map(p=>p[0]))-x,hh=Math.max(...pr.map(p=>p[1]))-y0;
   if(ww>.2&&hh>.2){c.save();c.beginPath();c.moveTo(...pr[0]);for(const p of pr.slice(1))c.lineTo(...p);c.closePath();c.clip();c.globalAlpha=.34;c.drawImage(art,150,252,23,32,x,y0,ww,hh);c.restore();}}}
  turbineLine(c,cam,pts[1],pts[2],g>.05?'rgba(199,225,239,'+(.27+.43*g)+')':'#83939d28',Math.max(.4,rad*.007));
 }
 ring(r*.18,'#20282f','#6d788044',Math.max(.5,rad*.011));ring(r*.10,g>.05?'rgba('+bright+','+(.18+.36*g)+')':'#303840',null,0);
 for(let k=-9;k<=9;k++){const a=k/10*r*.88,b=Math.sqrt(Math.max(0,r*r*.80-a*a));turbineLine(c,cam,[X+.055,y+a,z-b],[X+.055,y+a,z+b],'#141b2388',Math.max(.45,rad*.0045));turbineLine(c,cam,[X+.056,y-b,z+a],[X+.056,y+b,z+a],'#141b2388',Math.max(.45,rad*.0045));}
 for(let k=0;k<12;k++){const p=turbineProject(cam,...P(k*TAU/12,r*1.035,.06));if(p)circle(c,p[0],p[1],Math.max(.5,rad*.013),'#5a6268','#080a0b',.7);}
}
function turbineBeam(c,cam,z,y,r,light,t,idx,art){
 if(light.level<=0||z+r<=cam.z+cam.near)return;
 const g=light.level,rad=cam.f*r/Math.max(cam.near,z-cam.z),reach=6.7+g*.65,src=turbineProject(cam,-3.56,y,z);
 const blue=light.rgb==='23,109,255',rgb=blue?'25,111,255':light.rgb,core=blue?'78,228,255':light.rgb;
 c.save();c.globalCompositeOperation='screen';
 if(src){
  const R=Math.min(cam.u*.90,Math.max(5,rad*1.85)),bloom=c.createRadialGradient(src[0],src[1],0,src[0],src[1],R);
  bloom.addColorStop(0,'rgba('+core+','+(.92*g)+')');bloom.addColorStop(.12,'rgba('+rgb+','+(.69*g)+')');bloom.addColorStop(.40,'rgba('+rgb+','+(.13*g)+')');bloom.addColorStop(1,'rgba('+rgb+',0)');c.fillStyle=bloom;c.fillRect(src[0]-R,src[1]-R,R*2,R*2);
 }
 // The shaft envelope is projected from the circular aperture to the floor/right wall.
 // Soft broad fog and individual blade gaps share the same world-space endpoints.
 for(let k=0;k<16;k++){
  const a=t*(1.45+idx*.11)+idx*1.8+k*TAU/16,rr=r*(.43+.46*stageHash(k,idx,1401)),sy=y+Math.sin(a)*rr,sz=z+Math.cos(a)*rr;
  const A=[-3.56,sy,sz],B=[-3.56,sy+.14,sz+.18],E=[-3.56+reach,.04+Math.max(0,Math.sin(a)*.36),sz+.70],F=[-3.56+reach,.64+Math.max(0,Math.sin(a)*.74),sz+1.65];
  const p=turbineProject(cam,...A),e=turbineProject(cam,...E);if(!e)continue;
  const q=p||turbineProject(cam,A[0],A[1],cam.z+cam.near+.001);
  if(!q)continue;
  const b=grad(c,q[0],q[1],e[0],e[1],[[0,'rgba('+core+','+(.32*g)+')'],[.14,'rgba('+rgb+','+(.23*g)+')'],[.48,'rgba('+rgb+','+(.12*g)+')'],[.84,'rgba('+rgb+','+(.038*g)+')'],[1,'rgba('+rgb+',0)']]);
  turbineFace(c,cam,[A,B,F,E],b);
 }
 turbineGeneratedFog(c,cam,art,z,y,r,g,rgb,t,idx);
 for(let j=0;j<16;j++){
  const x=-3.15+j*.42,zp=z+.12+j*.047+(stageHash(j,idx,1402)-.5)*1.05;
  const p=turbineProject(cam,x,.019,zp);if(!p)continue;
  const ww=Math.min(cam.u*.28,cam.f/(zp-cam.z)*(.22+.49*stageHash(j,idx,1403)));
  c.save();c.translate(...p);c.rotate(-.13);c.scale(1,.28+.18*stageHash(j,idx,1404));const rgrad=c.createRadialGradient(0,0,0,0,0,ww);rgrad.addColorStop(0,'rgba('+rgb+','+(.37*g*(1-j/19))+')');rgrad.addColorStop(.34,'rgba('+rgb+','+(.19*g)+')');rgrad.addColorStop(1,'rgba('+rgb+',0)');c.fillStyle=rgrad;c.fillRect(-ww,-ww,ww*2,ww*2);c.restore();
 }
 c.restore();
}
// Bounded world-space plan; projection and visibility still follow the live camera.
let turbineGroundCache=null;
function turbineGroundPlan(L,R,Z){
 if(turbineGroundCache&&turbineGroundCache.L===L&&turbineGroundCache.R===R&&turbineGroundCache.Z===Z)return turbineGroundCache;
 const marks=Array.from({length:4600},(_,k)=>{
  const x=L+(R-L)*stageHash(k,1,1410),z=.5+(Z-.5)*stageHash(k,2,1411),size=.008+.125*Math.pow(stageHash(k,3,1412),2),n=stageHash(k,4,1413),cell=Math.sin(x*2.3+z*.8)*Math.sin(z*1.9-x*.4),g=cell>.24?3+Math.floor(n*2):cell<-.24?Math.floor(n*2):2+Math.floor(n*6);
  return {x,z,size,g,aspect:.14+.32*n};
 });
 const patches=Array.from({length:200},(_,k)=>({x:L+(R-L)*stageHash(k,11,1450),z:1+(Z-1)*stageHash(k,12,1451),width:.10+.7*stageHash(k,13,1452),aspect:.06+.13*stageHash(k,14,1453)}));
 return turbineGroundCache={L,R,Z,marks,patches};
}
const turbineWallSeeds=Array.from({length:2200},(_,k)=>[stageHash(k,4,1413),stageHash(k,5,1414),stageHash(k,6,1415)]);
const turbineDustSeeds=Array.from({length:150},(_,k)=>[stageHash(k,8,1415),stageHash(k,9,1416),stageHash(k,10,1417)]);
function turbineGround(c,cam,L,R,Z){
 // Irregular multi-scale concrete marks and wet patches in world coordinates.
 const groups=Array.from({length:8},()=>[]),colors=['#080b0e55','#11171d88','#282e35a0','#41495160','#56616d30','#10151b85','#20283290','#6b77802a'];
 const plan=turbineGroundPlan(L,R,Z);
 for(const {x,z,size,g,aspect} of plan.marks){
  const p=turbineProject(cam,x,.008,z);if(!p)continue;
  const d=z-cam.z,sz=cam.f/d*size;
  if(p[0]<-50||p[0]>cam.w+50||p[1]>cam.h+50)continue;
  groups[g].push([p[0],p[1],Math.max(.5,Math.min(38,sz)),Math.max(.4,Math.min(10,sz*aspect))]);
 }
 for(let g=0;g<groups.length;g++){c.beginPath();for(const [x,y,w,h] of groups[g]){c.moveTo(x-w*.48,y);c.lineTo(x-w*.21,y-h*.35);c.lineTo(x+w*.43,y-h*.15);c.lineTo(x+w*.51,y+h*.26);c.lineTo(x-w*.16,y+h*.54);c.closePath();}c.fillStyle=colors[g];c.fill();}
 for(let k=0;k<200;k++){
  const {x,z,width,aspect}=plan.patches[k],p=turbineProject(cam,x,.01,z);if(!p||p[0]<-100||p[0]>cam.w+100||p[1]>cam.h+100)continue;
  const d=z-cam.z,ww=Math.min(cam.u*.25,cam.f/d*width),hh=ww*aspect;c.save();c.translate(...p);c.scale(1,hh/ww);const a=c.createRadialGradient(0,0,0,0,0,ww);a.addColorStop(0,k%3?'#72849b1c':'#02040790');a.addColorStop(1,'#00000000');c.fillStyle=a;c.fillRect(-ww,-ww,ww*2,ww*2);c.restore();
 }
}
function turbineCorridor(c,w,h,s,t,m,img={}){
 const cam=turbineCamera(w,h,t),lights=turbineLights(s),u=cam.u,z0=cam.z+cam.near+.001,Z=34,L=-3.7,R=3.7,H=4.35,art=img['turbine-atlas.webp'];
 c.fillStyle='#080b10';c.fillRect(0,0,w,h);
 // All surfaces meet at the shared vanishing point.
 turbineFace(c,cam,[[L,0,z0],[R,0,z0],[R,0,Z],[L,0,Z]],grad(c,0,h*.45,0,h,[[0,'#080e14'],[.38,'#1a232c'],[.78,'#151a21'],[1,'#090e15']]));
 turbineFace(c,cam,[[L,0,z0],[L,H,z0],[L,H,Z],[L,0,Z]],grad(c,0,0,w*.65,h*.5,[[0,'#181a1e'],[.30,'#181c21'],[.75,'#0a1016'],[1,'#070b10']]));
 turbineFace(c,cam,[[R,0,z0],[R,H,z0],[R,H,Z],[R,0,Z]],'#10151b');
 turbineFace(c,cam,[[L,H,z0],[R,H,z0],[R,H,Z],[L,H,Z]],grad(c,0,0,0,h*.47,[[0,'#11161d'],[1,'#090d13']]));
 turbineRoomMaterials(c,cam,art,L,R,H,Z);
 if(!art)turbineGround(c,cam,L,R,Z);
 // Wall material marks, streaks and seams are anchored to the same perspective.
 for(let k=0;k<(art?500:2200);k++){const [ry,rz,rs]=turbineWallSeeds[k],y=H*ry,z=.6+(Z-.6)*rz,p=turbineProject(cam,L+.005,y,z);if(!p||p[0]<-30||p[0]>w+30||p[1]<-30||p[1]>h+30)continue;const a=Math.min(13,cam.f/(z-cam.z)*(.018+.09*rs));c.fillStyle=k%4===0?'#89939c16':k%3===0?'#02040755':'#555c6215';c.fillRect(p[0],p[1],Math.max(.5,a*.45),Math.max(.5,a));}
 for(let z=2.5;z<Z;z+=3.7){turbineLine(c,cam,[L+.006,0,z],[L+.006,H,z],'#06090c99',1);for(let k=0;k<3;k++){const zz=z+.15+k*.045;turbineLine(c,cam,[L+.008,H*.86,zz],[L+.008,H*(.35+.1*k),zz+.025],'#737d8516',1.2);}}
 // Concrete expansion joints, crossbeams and wall pillars; far to near.
 for(let z=32.1;z>=2;z-=3.7){if(z<cam.z+.7)continue;
  turbineBox(c,cam,L,0,z,.27,H,.46,['#343a3e','#20272d','#252c32']);
  turbineBox(c,cam,L,H-.30,z,7.4,.30,.46,['#383f45','#20272e','#272e35']);
  turbineLine(c,cam,[L,0,z],[R,0,z],'#090d13aa',1);
 }
 for(const y of [.43,3.10,3.18])turbineLine(c,cam,[L+.04,y,z0],[L+.04,y,Z],'#5b646d60',Math.max(1,u*.0018));
 // Drooping cable loops follow the left wall depth.
 for(let z=2.8;z<Z;z+=3.7){let last=null;for(let k=0;k<=18;k++){const q=k/18,p=[L+.055,3.15-.75*Math.sin(q*Math.PI),z+q*1.55];if(last)turbineLine(c,cam,last,p,'#48505977',Math.max(.7,u*.0012));last=p;}}
 const fans=[];for(let i=0;i<7;i++)fans.push({z:3.55+i*3.7,y:2.00,r:1.00,idx:i});
 for(let i=6;i>=0;i--){const z=3.05+i*3.7;if(z>cam.z+.85)turbinePipe(c,cam,3.10,z,.43,3.72,.47,art);}
 const active=fans.map(fan=>{const l=lights[[1,0,2][fan.idx%3]],fall=1/(1+Math.max(0,fan.z-cam.z-6)*.17);return {...fan,light:{...l,level:l.level*fall}};}).reverse();
 for(const f of active)turbineFanRing(c,cam,f.z,f.y,f.r,f.light,t,f.idx,art);
 for(const f of active)turbineBeam(c,cam,f.z,f.y,f.r,f.light,t,f.idx,art);
 // Deep atmospheric darkness and a soft vignette, then sparse moving dust.
 const dark=c.createRadialGradient(w*.58,h*.53,u*.10,w*.58,h*.53,Math.max(w,h)*.73);dark.addColorStop(0,'#00000000');dark.addColorStop(.65,'#00000012');dark.addColorStop(1,'#00000070');c.fillStyle=dark;c.fillRect(0,0,w,h);
 c.beginPath();for(let k=0;k<150;k++){const [rz,rx,ry]=turbineDustSeeds[k],z=2+34*rz,x=L+7.4*rx+.10*Math.sin(t*.3+k),y=.12+3.7*ry+.06*Math.sin(t*.8+k),p=turbineProject(cam,x,y,z);if(!p)continue;const d=Math.max(.5,cam.f/(z-cam.z)*.008);c.rect(p[0],p[1],d,d);}c.fillStyle='#b9cddd46';c.fill();
 // Original editable lower-centre typography and actual track timing.
 const compact=w/h<1.4,boxW=w*(compact?.72:.254),cx=w*.5,font='"Segoe UI", "DejaVu Sans", Arial, sans-serif';
 const title={x:cx,y:h*.751,w:w*.85,h:h*.067,size:u*.051,safeInk:true};
 if(textStyle(m,'track'))styledCaption(c,m,'track',title,[{font,weight:'900',color:'#f6f7f9'}]);else{c.save();c.translate(cx,0);c.scale(.66,1);c.translate(-cx,0);styledCaption(c,m,'track',{...title,w:title.w/.66},[{font,weight:'900',color:'#f6f7f9'}]);c.restore();}
 styledCaption(c,m,'artist',{x:cx,y:h*.803,w:w*.80,h:h*.033,size:u*.022,safeInk:true},[{font,weight:'400',color:'#326db5'}]);
 const base=h*.878,left=cx-boxW/2,step=boxW/64;
 for(const b of turbineSpectrum(s)){const bh=b.height*h;c.fillStyle='#e0e5e9';c.fillRect(left+b.i*step,base-bh,Math.max(.65,step*.43),bh);}
 const progress=silverOrbitClock(t,s.duration),py=h*.907;c.fillStyle='#888e98';c.fillRect(left,py,boxW,Math.max(1,u*.0017));c.fillStyle='#e8edf3';c.fillRect(left,py,boxW*progress.fraction,Math.max(1,u*.0017));circle(c,left+boxW*progress.fraction,py,Math.max(1.7,u*.0042),'#e8edf3');
 const clock=progress.text.split(' - ').map(x=>x.startsWith('00:')?x.slice(3):x);sceneCaption(c,clock[0],{x:left+boxW*.12,y:h*.934,w:boxW*.24,h:h*.024,size:u*.013,safeInk:true},[{font,weight:'700',color:'#2864b7'}]);sceneCaption(c,clock[1],{x:left+boxW*.88,y:h*.934,w:boxW*.24,h:h*.024,size:u*.013,safeInk:true},[{font,weight:'700',color:'#2864b7'}]);
}


// Night highway: original angular retro-futuristic car, moving world and optical reflections.
// Road travel and suspension are derived from absolute time, not frame count.
export function nightDriveSuspension(t){
 t=Number.isFinite(t)?Math.max(0,t):0;
 const period=1.37,cycle=Math.floor(t/period),age=t-cycle*period;
 const bump=a=>a<0?0:Math.exp(-a*5.4)*Math.sin(a*21)*(1-Math.exp(-a*28));
 const impulse=(.55+.45*stageHash(cycle,2,1580))*bump(age)+(.55+.45*stageHash(cycle-1,2,1580))*bump(age+period);
 return {heave:.0021*Math.sin(t*8.9)+.0010*Math.sin(t*16.7)+.0062*impulse,roll:.0032*Math.sin(t*4.4)+.0028*Math.sin(t*10.3)+.012*impulse,sway:.0015*Math.sin(t*3.7)};
}
// Artwork recovery: keep compact atlas coordinates, but sample the original pixels.
export function recoveryAtlasSize(art,w,h){
 const aw=art?.naturalWidth||art?.width,ah=art?.naturalHeight||art?.height;
 return Number.isInteger(aw)&&Number.isInteger(ah)&&aw>=w&&ah>=h&&aw<=2048&&ah<=2048&&Math.abs(aw*h-ah*w)<=ah*w*.02;
}
export function recoveryAtlasRect(art,w,h,rect){
 const aw=art?.naturalWidth||art?.width||w,ah=art?.naturalHeight||art?.height||h;
 if(aw===w&&ah===h)return rect.slice();
 return [rect[0]*aw/w,rect[1]*ah/h,rect[2]*aw/w,rect[3]*ah/h];
}
function recoveryAtlasDraw(c,art,w,h,sx,sy,sw,sh,x,y,dw,dh){c.drawImage(art,...recoveryAtlasRect(art,w,h,[sx,sy,sw,sh]),x,y,dw,dh);}

export function nightDriveAtlasRect(key){
 return ({car:[0,0,256,155],road:[0,160,128,96],sky:[256,0,256,128],city:[128,160,128,96],lamp:[256,128,128,128],shoulder:[384,128,128,128]})[key]||null;
}
// Real logarithmic FFT bands: approximately 25–250 Hz, 250–2000 Hz, 2000–12000 Hz.
// Each side weights opposite halves of its own frequency range, not invented stereo channels.
const nightDriveTailRows=[
 {lo:45,hi:64,attack:.90,release:.58,gamma:.82,glow:.95},
 {lo:24,hi:45,attack:.61,release:.30,gamma:.96,glow:1},
 {lo:0,hi:24,attack:.76,release:.16,gamma:1.10,glow:1.12}
];
export const NIGHT_DRIVE_TAIL_HISTORY=32;
const nightDriveTailPlan=[-1,1].flatMap(side=>nightDriveTailRows.map(d=>{
 const weights=[];let weight=0;
 for(let i=d.lo;i<d.hi;i++){const position=(i-d.lo+.5)/(d.hi-d.lo),w=.55+.45*(side<0?1-position:position);weights.push(w);weight+=w;}
 return {weights,weight};
}));
function nightDriveTailTargets(bands,offset=0,sub=0,bass=0,mid=0,high=0){
 const out=[];
 const groups=[high,mid,Math.max(sub,bass)],values=Array.from({length:64},(_,i)=>clamp(Number(bands?.[offset+i])||0));
 for(let side=0;side<2;side++)for(let row=0;row<3;row++){
  const d=nightDriveTailRows[row],{weights,weight}=nightDriveTailPlan[side*3+row];let peak=0,sum=0;
  for(let i=d.lo;i<d.hi;i++){
   const weighted=values[i]*weights[i-d.lo];
   peak=Math.max(peak,weighted);sum+=weighted;
  }
  // Group signal comes from the same frequency range; no beat/onset injection into unrelated rows.
  const group=clamp(Number(groups[row])||0);
  const raw=clamp(1.16*(.67*peak+.23*sum/weight+.10*group));
  out.push(raw<.012?0:Math.pow(raw,d.gamma));
 }
 return out;
}
// Reconstruct a bounded causal envelope from the actual 60 Hz analysis history.
// Pure function: no render-order dependency, no artificial sine modulation, seek/export stable.
export function nightDriveTailLevelsAt(data,t,previous=null){
 const levels=[0,0,0,0,0,0];
 if(!data?.frames||!data.n||data.stride<68)return levels;
 const frame=clamp(Math.round(t*60),0,data.n-1);
 for(let i=frame-NIGHT_DRIVE_TAIL_HISTORY+1;i<=frame;i++){
  const d=i<0?previous:data,j=i<0?(previous?.n||0)+i:i;
  if(!d?.frames||j<0||j>=d.n)continue;
  const off=j*d.stride,a=d.frames;
  const target=nightDriveTailTargets(a,off,a[off+64],a[off+65],a[off+66],a[off+67]);
  for(let k=0;k<6;k++){const row=nightDriveTailRows[k%3],rate=target[k]>levels[k]?row.attack:row.release;levels[k]+=(target[k]-levels[k])*rate;}
 }
 return levels.map(v=>v<.012?0:clamp(v));
}
export function nightDriveTailSegments(s){
 const levels=s.nightDriveTailLevels?.length===6?s.nightDriveTailLevels:nightDriveTailTargets(s.bands,0,s.sub,s.bass,s.mid,s.high),out=[];
 // From behind: each of the three left rows grows right-to-left, right rows left-to-right.
 for(const side of [-1,1])for(let row=0;row<3;row++){
  const level=clamp(Number(levels[(side<0?0:3)+row])||0);
  for(let i=0;i<12;i++){
   const fill=clamp(level*12-i),step=8.4,x=side<0?143-i*step:286+i*step;
   out.push({side,row,index:i,x,y:120+row*11.6,w:7.3,h:10.2,fill,glow:nightDriveTailRows[row].glow});
  }
 }
 return out;
}
function nightDriveArtImage(c,art,key,x,y,w,h){
 const rect=nightDriveAtlasRect(key);if(art&&rect&&w>0&&h>0)c.drawImage(art,...recoveryAtlasRect(art,512,256,rect),x,y,w,h);
}
export function nightDriveLayout(w,h,t,s={}){
 const u=Math.min(w,h),compact=w/h<1.4,bass=clamp(s.bass||0),beat=clamp(s.beat||0),time=Number.isFinite(t)?Math.max(0,t):0;
 const pose=nightDriveSuspension(time),cw=Math.min(w*(compact?.78:.390),h*.705)*(1+.007*Math.sin(time*1.6)+.004*bass),ch=cw*155/256;
 const cx=w*(compact?.5:.522)+w*.004*Math.sin(time*.73)+u*pose.sway,floor=h*(compact?.70:.728)+u*pose.heave-u*.0013*beat;
 return {w,h,u,cx,floor,cw,ch,roll:pose.roll,carX:cx-cw/2,carY:floor-ch,vx:w*.517,vy:h*.425,f:u*.94,eye:1.62,
 title:{x:w*.5,y:h*.115,w:w*(compact?.87:.58),h:h*.105,size:u*.094,safeInk:true},subtitle:{x:w*.5,y:h*.198,w:w*(compact?.88:.56),h:h*.082,size:u*.077,safeInk:true},wave:{x:w*.5,y:h*.825,w:w*(compact?.88:.59),amp:h*.062}};
}
export function nightDriveProject(l,x,z,y=0){
 if(!Number.isFinite(z)||z<.65)return null;
 return [l.vx+x*l.f/z,l.vy+(l.eye-y)*l.f/z];
}
export function nightDriveTraffic(t,i,side){
 const d=((i*11.4-t*17.5+side*3.2)%125+125)%125;
 const z=.65+d,fade=clamp(d/5)*clamp((125-d)/15);
 return {z,fade};
}
export function nightDriveAudio(s){
 const bands=Array.from({length:64},(_,i)=>clamp(Number(s.bands?.[i])||0));
 const bass=clamp(s.bass||0),sub=clamp(s.sub||0),high=clamp(s.high||0),on=clamp(s.onset||0),beat=clamp(s.beat||0),energy=clamp(s.energy||0);
 const arc=Math.pow(clamp((.47*bass+.24*sub+.26*on+.23*beat+.10*high-.20)/.91),1.35);
 const tailSegments=nightDriveTailSegments(s),tailSides=[0,0];
 for(const p of tailSegments)tailSides[p.side<0?0:1]+=p.fill/36;
 return {bands,arc,tail:(tailSides[0]+tailSides[1])/2,tailSides,tailSegments,glitch:Math.pow(clamp(.55*on+.37*beat+.16*high-.20),2),energy,bass,sub,high,on,beat};
}
const nightDriveWaveEnvelope=Array.from({length:64},(_,k)=>.045+.955*Math.exp(-k/9.7));
export function nightDriveWave(s,t){
 const a=nightDriveAudio(s),wave=s.wave||[],points=[];
 for(let i=0;i<128;i++){
  const k=Math.min(63,Math.floor(i/2)),j=(k+1)%64,q=(i%2)*.5,v=Number(wave[k])||0,v2=Number(wave[j])||0;
  const envelope=nightDriveWaveEnvelope[k],amp=(.86*a.bands[k]+.14*a.energy)*envelope;
  // Raw waveform plus alternating spectral lobes, zero in silence, no decorative random amplitude.
  points.push({x:i/127,y:clamp((v+(v2-v)*q)*.46*envelope+(i%2?1:-1)*amp*.83,-1,1)});
 }return points;
}
function nightDriveShape(c,fill,draw,stroke=null,width=1){c.beginPath();draw(c);c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}}
function nightDriveGlow(c,x,y,rx,ry,rgb,alpha){
 if(alpha<=0||rx<=0||ry<=0)return;c.save();c.translate(x,y);c.scale(rx,ry);const a=c.createRadialGradient(0,0,0,0,0,1);a.addColorStop(0,'rgba('+rgb+','+clamp(alpha)+')');a.addColorStop(.21,'rgba('+rgb+','+clamp(alpha*.66)+')');a.addColorStop(.60,'rgba('+rgb+','+clamp(alpha*.19)+')');a.addColorStop(1,'rgba('+rgb+',0)');c.fillStyle=a;c.fillRect(-1,-1,2,2);c.restore();
}
function nightDriveSky(c,l,t,art){
 const {w,h,vy,u}=l;c.fillStyle=grad(c,0,0,0,vy+30,[[0,'#161a30'],[.20,'#171f36'],[.50,'#161e2a'],[.83,'#172129'],[1,'#343037']]);c.fillRect(0,0,w,h);
 // Keep the generated sky and distant city separate; a subtle drift creates depth.
 if(art){
  const drift=Math.sin(t*.12)*w*.013;
  nightDriveArtImage(c,art,'sky',-w*.06+drift,0,w*1.12,vy+12);
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=.82;
  const cityW=w*.82,cityH=h*.16;for(let i=-1;i<=1;i++)nightDriveArtImage(c,art,'city',w*.09+i*cityW+drift*.25,vy-cityH*.76,cityW,cityH);c.restore();
  c.fillStyle=grad(c,0,0,0,vy,[[0,'#080c1920'],[.75,'#0b142000'],[1,'#11142033']]);c.fillRect(0,0,w,vy);
 }else{
 for(let k=0;k<3;k++){c.beginPath();c.moveTo(0,vy+15);for(let j=0;j<=64;j++){const x=j/64*w,v=stageNoise(j*.13+k*13,k*1.4,1501),y=vy-h*(.018+k*.021+.059*v);c.lineTo(x,y);}c.lineTo(w,vy+18);c.closePath();c.fillStyle=['#141920','#10161f','#0d131b'][k];c.fill();}
 for(let j=0;j<180;j++){const x=stageHash(j,3,1502)*w,bh=h*(.004+.024*stageHash(j,4,1503)),bw=w*(.003+.011*stageHash(j,5,1504));c.fillStyle=j%3?'#11171d':'#272626';c.fillRect(x,vy-bh,bw,bh+4);
  for(let k=0;k<3;k++){if(stageHash(j,k,1505)>.42){const xx=x+bw*(.15+.29*k),yy=vy-bh*.42;c.fillStyle=j%7?'#b9a68c':'#f4dbb6';const r=u*(.0008+.0015*stageHash(j,k,1530));if(j%8===0)nightDriveGlow(c,xx,yy,r*3,r*2,'255,211,160',.25);c.fillRect(xx,yy,Math.max(.6,r),Math.max(.6,r*.83));}}
 }
 }
 // Fine distant utility wires.
 for(const side of [-1,1])for(let i=0;i<5;i++){const z=9+i*13.5,p=nightDriveProject(l,side*9,z,4.6),q=nightDriveProject(l,side*9,z,0);if(!p||!q)continue;line(c,[p,q],'#080d14',Math.max(.7,u*.006/(1+i)));line(c,[[p[0]-u*.015/(1+i),p[1]+u*.01],[p[0]+u*.022/(1+i),p[1]+u*.01]],'#0b1017',Math.max(.6,2/(1+i)));if(i<4){const next=nightDriveProject(l,side*9,z+13.5,4.6);c.beginPath();c.moveTo(...p);c.quadraticCurveTo((p[0]+next[0])/2,(p[1]+next[1])/2+u*.025,next[0],next[1]);c.strokeStyle='#10121a';c.lineWidth=.9;c.stroke();}}
}
function nightDriveRoad(c,l,t,a,art){
 const {w,h,vy,vx,u}=l;c.fillStyle=grad(c,0,vy,0,h,[[0,'#1d2027'],[.24,'#2f2c2e'],[.62,'#333137'],[1,'#252329']]);c.fillRect(0,vy,w,h-vy);
 // World-space pavement, moving texture anchored to perspective depth.
 const surface=art||stageTexture(c,'night-drive-asphalt-v2',512,256,(d,i,x,y)=>{const v=stageNoise(x*49,y*68,1506),n=stageNoise(x*9,y*13,1507),q=stageHash(Math.floor(x*512),Math.floor(y*256),1508),wet=stageNoise(x*18,y*4,1531);const b=Math.round(12+22*v+25*n+10*q+16*Math.pow(wet,3));d[i]=b+3;d[i+1]=b;d[i+2]=b+5;d[i+3]=255;});
 c.save();c.beginPath();c.rect(0,vy,w,h-vy);c.clip();
 // Perspective-sliced repeating asphalt; identical absolute timestamps in preview/export.
 const roadSource=art?recoveryAtlasRect(art,512,256,nightDriveAtlasRect('road')):[0,0,512,256],sliceHeight=art?2*(art.height||256)/256:2;
 for(let j=0;j<108;j++){const q=j/108,r=(j+1)/108,y=vy+(h-vy)*q,dy=(h-vy)*(r-q)+.8,depth=l.eye*l.f/Math.max(1,y-vy),phase=((depth*.085+t*1.45)%1+1)%1,src=roadSource,sy=src[1]+phase*(src[3]-sliceHeight),tileW=Math.max(w*.13,w*(.23+q*.96));c.globalAlpha=art?.88:.56;for(let x=l.vx-tileW*.5;x>-tileW;x-=tileW)c.drawImage(surface,src[0],sy,src[2],sliceHeight,x,y,tileW+.6,dy);for(let x=l.vx+tileW*.5;x<w;x+=tileW)c.drawImage(surface,src[0],sy,src[2],sliceHeight,x,y,tileW+.6,dy);}c.restore();
 // Independent roadside material projected along both edges; world depth controls travel.
 if(art){const src=recoveryAtlasRect(art,512,256,nightDriveAtlasRect('shoulder'));for(let j=0;j<66;j++){
  const q=j/66,y=vy+(h-vy)*q,dy=(h-vy)/66+.8,z=l.eye*l.f/Math.max(1,y-vy),phase=((z*.11+t*1.85)%1+1)%1,sy=src[1]+phase*(src[3]-sliceHeight);
  for(const side of [-1,1]){const p=nightDriveProject(l,side*7.0,Math.max(.65,z));if(!p)continue;const x=side<0?0:Math.max(0,p[0]),end=side<0?Math.min(w,p[0]):w,span=end-x;if(span<=0)continue;c.save();c.globalAlpha=.92;c.drawImage(art,src[0],sy,src[2],sliceHeight,x,y,span,dy);c.restore();}
 }}
 // Low-frequency water sheen, coherent projected roughness and longitudinal reflection ribbons.
 for(const side of [-1,1])for(let k=0;k<22;k++){const z=nightDriveTraffic(t,k*.63,side),x=side*(.35+stageHash(k,side,1532)*5.6),p=nightDriveProject(l,x,z.z);if(!p||z.fade<=0)continue;const scale=l.f/z.z,rx=Math.min(w*.16,scale*(.24+.63*stageHash(k,side,1533))),ry=Math.min(h*.13,scale*(.11+.16*stageHash(k,side,1534)));if(p[1]>h+ry)continue;c.save();c.globalCompositeOperation='screen';nightDriveGlow(c,p[0],p[1],rx,ry,'174,164,168',z.fade*.07);c.restore();}
 // Continuous amber lane boundaries and white outer edges, with highlighted wet ridges.
 for(const side of [-1,1])for(const [x,ww,col] of [[2.76,.10,'#d08c3f'],[6.85,.042,'#a5a3a1']]){
  const zNear=Math.max(.65,l.eye*l.f/Math.max(1,h-vy)),zFar=125,p=nightDriveProject(l,side*(x-ww),zNear),q=nightDriveProject(l,side*(x+ww),zNear),r=nightDriveProject(l,side*(x+ww),zFar),v=nightDriveProject(l,side*(x-ww),zFar);
  if(p&&q&&r&&v)poly(c,[p,q,r,v],grad(c,vx,vy,p[0],h,[[0,'#514239'],[.34,col],[.72,x<3?'#e7a254':col],[1,x<3?'#9e5b24':col]]));
  for(let j=0;j<10;j++){const z=nightDriveTraffic(t,j,side).z,p=nightDriveProject(l,side*x,z),q=nightDriveProject(l,side*x,z+1.6);if(p&&q){c.save();c.globalAlpha=.25+stageHash(j,side,1511)*.57;line(c,[p,q],x<3?'#ffd197':'#efedf0',Math.min(8,u*.023/z));c.restore();}}
 }
 // Guardrails converge to the same vanishing point; posts move with street.
 for(const side of [-1,1]){const z0=1.2,z1=125,x=side*7.3;for(const [y,col,wd] of [[.69,'#151b20',11],[.75,'#55585a',7],[.79,'#a1a09b',1.6],[.57,'#080b10',4]]){const p=nightDriveProject(l,x,z0,y),q=nightDriveProject(l,x,z1,y);if(p&&q)line(c,[p,q],col,wd*u/606);}
 for(let j=0;j<24;j++){const z=nightDriveTraffic(t,j*.46,side).z,p=nightDriveProject(l,x,z,.67),q=nightDriveProject(l,x,z,0);if(p&&q){const f=nightDriveTraffic(t,j*.46,side).fade;c.save();c.globalAlpha=f;line(c,[p,q],'#191c20',Math.min(12,Math.max(.5,u*.035/z)));c.restore();}}
 }
}
function nightDriveLamps(c,l,t,art){
 const all=[];for(const side of [-1,1])for(let i=0;i<12;i++){const {z,fade}=nightDriveTraffic(t,i,side);all.push({side,z,fade,i});}all.sort((a,b)=>b.z-a.z);
 // Reflections are attached to the same world light and floor point.
 for(const {side,z,fade,i} of all){if(fade<=0)continue;const x=side*6.52,p=nightDriveProject(l,x,z),q=nightDriveProject(l,x,z,4.64);if(!p||!q)continue;const k=l.f/z,rx=Math.min(l.u*.22,k*1.10),ry=Math.min(l.u*.43,k*2.45);
  c.save();c.globalCompositeOperation='screen';for(let j=0;j<16;j++){const a=stageHash(i*17+j,side,1514),xx=p[0]+(a-.5)*rx*.95,yy=p[1]+ry*(j/15-.37);nightDriveGlow(c,xx,yy,Math.max(1,rx*(.25+.57*a)),Math.max(1,ry*.12),'255,218,190',fade*(.49-.017*j));}
  nightDriveGlow(c,p[0],p[1]+ry*.20,rx*.23,ry*.79,'255,239,222',fade*.78);nightDriveGlow(c,p[0],p[1]+ry*.25,rx*.09,ry*.48,'255,252,244',fade*.82);c.restore();
 }
 for(const {side,z,fade} of all){const x=side*6.9,p=nightDriveProject(l,x,z,4.55),q=nightDriveProject(l,x,z,0),tip=nightDriveProject(l,x-side*.38,z,4.64);if(!p||!q||!tip||fade<=0)continue;const k=l.f/z;if(q[0]<-l.w*.4||q[0]>l.w*1.4)continue;c.save();c.globalAlpha=fade;line(c,[q,p,tip],'#514943',Math.max(.6,k*.031));line(c,[[q[0]-k*.014,q[1]],[p[0]-k*.014,p[1]]],'#9a8170',Math.max(.45,k*.009));if(art){c.save();c.globalCompositeOperation='screen';c.translate(q[0],q[1]);c.scale(side<0?1:-1,1);nightDriveArtImage(c,art,'lamp',-k*.20,-k*4.64,k*2.10,k*4.64);c.restore();}nightDriveGlow(c,tip[0],tip[1],Math.max(2,k*.66),Math.max(2,k*.61),'255,210,167',.68);nightDriveGlow(c,tip[0],tip[1],Math.max(1,k*.20),Math.max(1,k*.16),'255,249,232',.98);nightDriveGlow(c,tip[0],tip[1],Math.max(1,k*.095),Math.max(1,k*.073),'255,255,250',1);c.restore();}
}
let nightDriveCarArt=null,nightDriveCarFrame=null;
function nightDriveCarBase(c){
 if(nightDriveCarArt)return nightDriveCarArt;
 const a=stageCanvas(c,880,600),g=a.getContext('2d');g.scale(2,2);
 const steel=(x,y,x2,y2)=>grad(g,x,y,x2,y2,[[0,'#0b0d12'],[.12,'#33353d'],[.23,'#b6a69d'],[.28,'#e0d3c5'],[.35,'#555259'],[.47,'#242a34'],[.68,'#111820'],[.85,'#68666c'],[.93,'#a99c93'],[1,'#181b21']]);
 // Rubber tires, tapered angular cabin, dark glazing.
 for(const side of [-1,1]){const x=220+side*169;nightDriveShape(g,grad(g,x-21,0,x+21,0,[[0,'#090b10'],[.25,'#22262b'],[.5,'#0d1117'],[1,'#05080c']]),p=>{p.moveTo(x-23,206);p.quadraticCurveTo(x-30,241,x-23,288);p.quadraticCurveTo(x,300,x+23,288);p.lineTo(x+25,214);});for(let j=0;j<6;j++)line(g,[[x-16+j*6,259],[x-17+j*6,286]],'#30323966',1.1);}
 nightDriveShape(g,steel(60,43,365,146),p=>{p.moveTo(105,32);p.lineTo(335,32);p.lineTo(384,89);p.lineTo(416,164);p.lineTo(24,164);p.lineTo(56,89);},'#b8b4ae',1.5);
 nightDriveShape(g,grad(g,80,38,300,121,[[0,'#393d46'],[.25,'#0c111a'],[.67,'#171e28'],[1,'#2c323b']]),p=>{p.moveTo(113,40);p.lineTo(327,40);p.lineTo(364,98);p.lineTo(76,98);},'#7d858d',1.6);
 for(const side of [-1,1]){g.save();g.translate(220,0);g.scale(side,1);nightDriveShape(g,steel(128,60,199,125),p=>{p.moveTo(122,41);p.lineTo(167,84);p.lineTo(199,158);p.lineTo(183,165);p.lineTo(150,91);});line(g,[[126,43],[161,81],[191,151]],'#e0d9d3b5',1.8);nightDriveShape(g,'#242831',p=>{p.moveTo(172,92);p.lineTo(205,88);p.lineTo(218,95);p.lineTo(217,107);p.lineTo(184,109);},'#60656b',1.3);g.restore();}
 // Rear fascia and layered stainless-steel edges.
 nightDriveShape(g,steel(0,99,0,262),p=>{p.moveTo(60,96);p.lineTo(380,96);p.bezierCurveTo(402,116,421,159,422,187);p.bezierCurveTo(423,227,407,257,390,264);p.lineTo(50,264);p.bezierCurveTo(25,258,17,229,18,187);p.bezierCurveTo(20,156,40,119,60,96);},'#8b8b90',1.8);
 nightDriveShape(g,grad(g,0,119,0,192,[[0,'#262a33'],[.16,'#11141c'],[.75,'#090c12'],[1,'#484b53']]),p=>{p.moveTo(57,122);p.lineTo(383,122);p.lineTo(408,183);p.quadraticCurveTo(220,191,32,183);},'#7b7b82',1.6);
 nightDriveShape(g,grad(g,0,187,0,245,[[0,'#2c303a'],[.09,'#55535b'],[.18,'#23262e'],[.72,'#141820'],[.91,'#10131a'],[1,'#76747c']]),p=>{p.moveTo(31,193);p.lineTo(410,193);p.lineTo(405,233);p.quadraticCurveTo(220,246,35,233);},'#0a0e12',1.5);
 line(g,[[34,201],[405,201]],'#aaa6a471',1.4);line(g,[[38,229],[402,229]],'#78798580',1.3);
 // Thin curved stainless-steel perimeter catches the street lights, inner bumper remains black.
 for(const side of [-1,1]){g.save();g.translate(220,0);g.scale(side,1);g.beginPath();g.moveTo(154,100);g.bezierCurveTo(188,134,205,168,204,196);g.bezierCurveTo(204,230,191,253,168,258);g.strokeStyle='#0a0b10';g.lineWidth=7;g.stroke();g.strokeStyle='#8c8580';g.lineWidth=3.8;g.stroke();g.strokeStyle='#f3d6bd';g.lineWidth=1.4;g.stroke();g.restore();}
 nightDriveShape(g,grad(g,0,231,0,266,[[0,'#252b36'],[.40,'#151a24'],[.85,'#10141a'],[1,'#6e6864']]),p=>{p.moveTo(39,234);p.lineTo(401,234);p.lineTo(388,261);p.lineTo(52,261);},'#35383f',1.2);
 for(let j=0;j<4;j++){const y=205+j*6;line(g,[[41,y],[399,y]],j===1?'#64717e55':'#070a1099',1.3);}
 for(const side of [-1,1]){g.save();g.translate(220,0);g.scale(side,1);
  nightDriveShape(g,grad(g,0,130,0,180,[[0,'#33242a'],[.3,'#2a191c'],[1,'#090c13']]),p=>{p.moveTo(83,135);p.lineTo(160,135);p.lineTo(182,176);p.lineTo(83,176);},'#7d7372',1.6);
  for(let j=0;j<6;j++)for(let k=0;k<3;k++){const x=86+j*14,y=138+k*12;g.fillStyle=j<1?'#b2b0ae':j<4?'#bc3d23':'#9b5c28';g.fillRect(x,y,12,10);g.fillStyle='#ffffff35';g.fillRect(x+1,y+1,10,1.5);for(let n=0;n<3;n++)line(g,[[x+2+n*3,y+2],[x+2+n*3,y+9]],'#19141838',.65);g.strokeStyle='#181417';g.lineWidth=.8;g.strokeRect(x,y,12,10);}
  g.restore();}
 // Original identification plate, screws and lower mechanical equipment.
 rounded(g,182,137,76,38,2,grad(g,182,137,182,175,[[0,'#b8ada1'],[.35,'#999599'],[1,'#666a72']]),'#171c22');g.font='bold 10px Arial';g.textAlign='center';g.fillStyle='#242831';g.fillText('SONO 85',220,160);circle(g,188,142,1.6,'#262a2d');circle(g,252,142,1.6,'#262a2d');
 for(let j=0;j<12;j++){const x=82+j*24;g.fillStyle=j%2?'#292d33':'#40434a';g.fillRect(x,253,19,23);line(g,[[x,256],[x+19,257],[x+19,274]],'#76767b66',1.2);}
 for(const side of [-1,1]){const x=220+side*120;rounded(g,x-17,244,34,16,2,'#7a7774','#25272d');circle(g,x,251,3,'#22252b');line(g,[[x,259],[220+side*55,273],[220+side*33,268]],'#96939a',3);}
 rounded(g,154,260,132,15,3,'#272a30','#7b7576');for(let j=0;j<15;j++)line(g,[[158+j*8,263],[158+j*8,273]],'#4e5057',1.5);
 for(const side of [-1,1]){g.save();g.translate(220,0);g.scale(side,1);nightDriveShape(g,'#16191f',p=>{p.moveTo(92,273);p.lineTo(156,267);p.lineTo(170,284);p.lineTo(117,288);},'#55565b');for(let j=0;j<9;j++){const x=98+j*7;circle(g,x,277+2*Math.sin(j),2,'#88807a','#1a1d23',.7);}line(g,[[75,276],[128,273],[152,286]],'#77706b',3);g.restore();}
 // Twin radiator banks and a central exposed fictional reactor.
 for(const side of [-1,1]){const x=220+side*94;rounded(g,x-36,26,72,100,2,grad(g,x-36,26,x+36,126,[[0,'#52535b'],[.15,'#14171c'],[1,'#070a10']]),'#8d8c91');for(let j=0;j<4;j++)for(let k=0;k<2;k++){const xx=x-34+k*35,yy=29+j*24;g.fillStyle=grad(g,xx,yy,xx+34,yy+23,[[0,'#191a1d'],[.72,'#080a0e'],[1,'#25272a']]);g.fillRect(xx+1,yy+1,32,21);g.strokeStyle='#666368';g.lineWidth=1;g.strokeRect(xx,yy,34,23);for(let z=0;z<6;z++)line(g,[[xx+2+z*5,yy+2],[xx+2+z*5,yy+21]],'#181a1f',.65);}}
 for(let j=0;j<8;j++){const y=43+j*10;g.fillStyle=j%2?'#7a787a':'#323842';g.fillRect(179,y,82,7);g.fillStyle='#d2c9bd66';g.fillRect(182,y,76,1);}
 rounded(g,199,62,42,48,7,'#191d22','#66686d');for(let j=0;j<9;j++)line(g,[[201+j*4,68],[201+j*4,104]],'#77777b',1.2);
 for(const side of [-1,1]){g.beginPath();g.moveTo(220+side*19,77);g.bezierCurveTo(220+side*50,65,220+side*43,42,220+side*20,37);g.strokeStyle='#a9a4a2';g.lineWidth=5;g.stroke();g.strokeStyle='#343942';g.lineWidth=2;g.stroke();}
 rounded(g,210,0,20,71,3,steel(210,0,230,60),'#98969a');rounded(g,213,13,14,25,3,'#14191f','#74797e');g.fillStyle='#ac632f';g.fillRect(214,51,12,17);
 // Tiny material scratches and fasteners, cached.
 for(let k=0;k<160;k++){const x=43+354*stageHash(k,2,1518),y=195+38*stageHash(k,3,1519);line(g,[[x,y],[x+1+6*stageHash(k,4,1520),y+.18]],'#e4d7cd12',.55);}
 nightDriveCarArt=a;return a;
}
export function nightDriveBoltPoints(t,side,kind,energy){
 const f=Math.max(0,t)*29,step=Math.floor(f),qf=f-step,blend=qf*qf*(3-2*qf),pts=[],N=23;
 for(let j=0;j<N;j++){const q=j/(N-1),noise=((1-blend)*stageHash(step,j+kind*31,1521+side)+blend*stageHash(step+1,j+kind*31,1521+side)-.5)*Math.sin(Math.PI*q),x=kind===0?220+side*(42+q*128):220+side*(147+q*49),y=kind===0?255+11*Math.sin(q*Math.PI)+noise*(7+8*energy):70+q*147+noise*8;
 pts.push([x+noise*9,y]);}return pts;
}
// Each row is rendered exactly once, with a separate fill and a tightly confined halo.
export function nightDrivePaintTailLights(g,segments,yOffset=0){
 const y=120+yOffset,colors=[
  ['#ffdbb0','#ff9253','#ba351b','255,132,72'],
  ['#ffc993','#ff6534','#ad2417','255,92,38'],
  ['#ffbc80','#ff4a27','#981a13','255,63,22']
 ];
 for(const side of [-1,1]){
  const x=side<0?43:281;
  rounded(g,x-3,y-3,112,40,4,'#1b1114','#716168');
  for(let row=0;row<3;row++){
   const ry=y+row*11.6,col=colors[row];
   const fillStyle=grad(g,0,ry,0,ry+10.2,[[0,col[0]],[.35,col[1]],[1,col[2]]]);
   g.save();g.beginPath();g.rect(x-3,ry-.35,112,10.9);g.clip();
   for(const p of segments){
    if(p.side!==side||p.row!==row)continue;
    g.fillStyle='#422019';g.fillRect(p.x,ry,p.w,p.h);
    if(p.fill<=0)continue;
    const ww=p.w*p.fill,xx=p.side<0?p.x+p.w-ww:p.x;
    g.fillStyle=fillStyle;g.fillRect(xx,ry,ww,p.h);
    g.fillStyle='#ffdfa78c';g.fillRect(xx,ry+.7,ww,1.4);
    g.save();g.globalCompositeOperation='screen';
    nightDriveGlow(g,xx+ww/2,ry+p.h/2,Math.max(2,ww*.85),5.2,col[3],p.fill*.40*p.glow);
    g.restore();
   }
   g.restore();
  }
 }
}
function nightDriveCar(c,t,a,art,roll=0){
 if(!nightDriveCarFrame)nightDriveCarFrame=stageCanvas(c,880,600);
 const g=nightDriveCarFrame.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,880,600);g.save();g.scale(2,2);
 g.translate(220,268);g.rotate(roll);g.translate(-220,-268);
 if(art)nightDriveArtImage(g,art,'car',0,0,440,300);else g.drawImage(nightDriveCarBase(c),0,0,440,300);
 nightDrivePaintTailLights(g,a.tailSegments,art?0:17);
 if(a.arc>.008){g.save();g.globalCompositeOperation='screen';for(const side of [-1,1])for(const kind of [0,1]){const phase=.5+.5*Math.sin(t*(kind?8.2:11.4)+side*1.7+kind*2.1),gate=kind===0?(.35+.65*phase)*(.48+.52*a.bass):(.13+.87*phase)*(.27+.73*Math.max(a.on,a.high));if(a.arc*gate<.07)continue;const pts=nightDriveBoltPoints(t,side,kind,a.arc);g.globalAlpha=a.arc*gate;g.shadowColor='#1978ff';g.shadowBlur=11;line(g,pts,'#1755ff',5.3);g.shadowBlur=4;line(g,pts,'#47aaff',2.5);g.shadowBlur=0;line(g,pts,'#eff7ff',.95);for(let j=3;j<pts.length-2;j+=6){const p=pts[j],q=pts[j+1],dir=side*(j%2?1:-1);line(g,[p,[p[0]+dir*6,p[1]+3],[q[0]+dir*9,q[1]+7]],'#8ac9ff',.65);}}g.restore();}
 g.restore();return nightDriveCarFrame;
}
function nightDriveReflection(c,l,car,a){
 // Mirror the *same rendered car*, including changing tail lamps and discharges.
 const {carX,cw,floor,ch}=l,depth=l.h*.219;
 c.save();c.beginPath();c.rect(carX-cw*.10,floor,cw*1.20,depth);c.clip();
 for(let j=0;j<45;j++){const q=j/45,dy=depth/45,srcY=600-(j+1)*600/45,offset=Math.sin(j*.91)*q*2.5;const fade=.23*Math.pow(1-q,1.75)*(.57+.43*stageHash(j,8,1540));c.globalAlpha=fade;c.save();c.translate(carX+offset,floor+j*dy+dy);c.scale(1,-1);c.drawImage(car,0,srcY,880,600/45,cw*0,0,cw,dy+.5);c.restore();}
 c.restore();c.save();c.globalCompositeOperation='screen';for(const side of [-1,1]){const x=l.cx+side*cw*.27,tail=a.tailSides[side<0?0:1];nightDriveGlow(c,x,floor+depth*.44,cw*.036,depth*.74,'255,45,13',tail*.57);nightDriveGlow(c,x,floor+depth*.19,cw*.08,depth*.25,'255,90,32',tail*.33);nightDriveGlow(c,x,floor+depth*.66,cw*.10,depth*.59,'255,103,45',tail*.11);if(a.arc>.01)nightDriveGlow(c,l.cx+side*cw*.22,floor+depth*.14,cw*.16,depth*.28,'28,93,255',a.arc*.38);}c.restore();
}
function nightDrive(c,w,h,s,t,m,img={}){
 const a=nightDriveAudio(s),l=nightDriveLayout(w,h,t,s),{u,cx,floor,cw,ch}=l;
 const art=img['night-drive-art.webp'];nightDriveSky(c,l,t,art);nightDriveRoad(c,l,t,a,art);nightDriveLamps(c,l,t,art);
 // Speed streaks approach the camera and vanish gradually; no full-screen jumps.
 c.save();c.beginPath();for(let i=0;i<84;i++){const z=nightDriveTraffic(t,i*.43,i%2?1:-1),x=(stageHash(i,1,1524)-.5)*23,y=2.1+4*stageHash(i,2,1525),p=nightDriveProject(l,x,z.z,y),q=nightDriveProject(l,x,z.z+1.3,y);if(p&&q&&z.fade>.3){c.moveTo(...p);c.lineTo(...q);}}c.strokeStyle='#d6dde13c';c.lineWidth=Math.max(.6,u*.002);c.stroke();c.restore();
 nightDriveGlow(c,cx,floor-u*.006,cw*.65,u*.074,'0,0,0',.98);nightDriveGlow(c,cx-cw*.39,floor+u*.009,cw*.78,u*.064,'0,0,0',.72);
 const car=nightDriveCar(c,t,a,art,l.roll);nightDriveReflection(c,l,car,a);c.drawImage(car,l.carX,l.carY,cw,ch);
 // Foreground mist around tires catches the reflected road lighting.
 for(const side of [-1,1])nightDriveGlow(c,cx+side*cw*.39,floor-u*.012,cw*.12,u*.041,'176,171,165',.14+.07*a.energy);
 // Main waveform below the car, replacing the former credit.
 const points=nightDriveWave(s,t),waveW=l.wave.w,base=l.wave.y;const coords=points.map(p=>[l.wave.x-waveW/2+p.x*waveW,base+p.y*l.wave.amp]);
 c.save();c.shadowColor='#ff6622';c.shadowBlur=u*.013;line(c,coords,'#ec7225',Math.max(1,u*.0023));c.shadowBlur=0;line(c,coords,'#ffb270',Math.max(.6,u*.0011));c.restore();
 const font='"Segoe UI", "DejaVu Sans", Arial, sans-serif';
 // Title gradient is constructed in the translated local caption space. A separate fill pass is mandatory.
 const titleColor=grad(c,0,-l.title.size*.42,0,l.title.size*.40,[[0,'#ffde9e'],[.20,'#ff993f'],[.48,'#e14d17'],[.56,'#ffb269'],[.84,'#bd4e19'],[1,'#76351b']]);
 const subColor=grad(c,0,-l.subtitle.size*.40,0,l.subtitle.size*.40,[[0,'#ffc17b'],[.34,'#ff8a31'],[.65,'#d65b1c'],[1,'#77371f']]);
 const pass=(color,extra={})=>({font,weight:'900',italic:true,color,...extra});
 styledCaption(c,m,'artist',l.title,[pass('#101b33',{outline:true,width:u*.013,dx:u*.008,dy:u*.006}),pass('#65321f',{dx:u*.006,dy:u*.005}),pass('#ed9458',{outline:true,width:u*.0032}),pass(titleColor),pass('#ffe0aa',{outline:true,width:u*.0009})]);
 styledCaption(c,m,'track',l.subtitle,[pass('#11192b',{outline:true,width:u*.010,dx:u*.006,dy:u*.005}),pass('#713119',{dx:u*.003,dy:u*.004}),pass(subColor),pass('#d9874d',{outline:true,width:u*.0008})]);
 // No lower brand caption: this space is reserved for the music waveform.
 // VHS-like subtle color fringes and scanlines are reactive, not hard-cut frames.
 if(a.glitch>.01){c.save();c.globalCompositeOperation='screen';for(let j=0;j<5;j++){const yy=h*stageHash(Math.floor(t*12),j,1527);c.fillStyle=j%2?'rgba(38,55,180,'+(a.glitch*.10)+')':'rgba(185,31,42,'+(a.glitch*.085)+')';c.fillRect(0,yy,w,h*(.009+.02*stageHash(j,2,1528)));}c.restore();}
 // Very subtle vintage scanline grain, stable between 30/60 fps and independent of output size.
 c.save();c.globalAlpha=.032;for(let y=0;y<h;y+=3){c.fillStyle='#03050b';c.fillRect(0,y,w,1);}c.restore();
 c.fillStyle=grad(c,0,0,0,h,[[0,'#0b0b2430'],[.18,'#00000000'],[.76,'#00000000'],[1,'#08070d45']]);c.fillRect(0,0,w,h);
}


// 26 — Moonlight drift: original generated coupe views and separate moving components.
const moonDriftRects={
 side:[3,43,122,39],front:[142,33,102,60],top:[292,2,56,108],wide:[386,38,124,51],
 wheel:[12,116,105,105],tread:[164,117,57,105],lights:[268,139,115,40],
 moon:[414,123,75,86],fog:[0,224,128,112],road:[194,224,62,112],
 pole:[258,224,69,112],sign:[330,273,48,62],lightning:[384,224,128,112]
};
export function moonDriftAtlasRect(key){return moonDriftRects[key]?.slice()||null;}
// Approximate a powered turn with rear slip, independent wheel speeds and countersteering.
// Absolute-time integration keeps rotation and motion consistent at 30/60 FPS and on seeking.
export function moonDriftPose(t){
 t=Number.isFinite(t)?Math.max(0,t):0;
 const q=t*Math.PI*2/7.8,slip=.22+.10*Math.sin(q)+.035*Math.sin(2*q+.4);
 const travel=13.8*t+1.35*Math.sin(q),speed=13.8+1.35*Math.PI*2/7.8*Math.cos(q);
 const steer=-.78*slip+.045*Math.sin(q+.7),roll=.012*Math.sin(q+.3)+.003*Math.sin(t*11.2);
 const heave=.0020*Math.sin(t*9.7)+.0014*Math.sin(t*15.3+.7),lateral=.026*Math.sin(q)+.008*Math.sin(2*q);
 const wheels=[];for(const side of [-1,1])for(const front of [false,true]){
  const distance=travel*(front?1:1.15)*(1+side*.045)+side*.18*Math.sin(q);
  wheels.push({side,front,angle:distance/.43,steer:front?steer*(1+side*.11):0});
 }
 return {travel,speed,slip,steer,roll,heave,lateral,wheels};
}
export function moonDriftFlash(s){
 const bass=clamp(Number(s.bass)||0),beat=clamp(Number(s.beat)||0),on=clamp(Number(s.onset)||0);
 return Math.pow(clamp((Math.max(beat,.85*on)*(.48+.52*bass)-.32)/.68),1.45);
}
const moonDriftArtCache=new WeakMap();
function moonDriftTile(c,img,key){
 let cache=moonDriftArtCache.get(img);if(!cache){cache=new Map();moonDriftArtCache.set(img,cache);}
 if(cache.has(key))return cache.get(key);
 const rect=moonDriftAtlasRect(key);if(!rect)return null;
 const [x,y,sw,sh]=recoveryAtlasRect(img,512,336,rect),w=Math.max(1,Math.round(sw)),h=Math.max(1,Math.round(sh)),a=stageCanvas(c,w,h),g=a.getContext('2d');
 g.drawImage(img,x,y,sw,sh,0,0,w,h);
 if(['side','front','top','wide','wheel','tread','pole','sign'].includes(key)){
  // Remove only dark background connected to the edge. Preserve black windows, tires and grille.
  const data=g.getImageData(0,0,w,h),d=data.data,seen=new Uint8Array(w*h),queue=new Int32Array(w*h);
  let read=0,write=0;
  const visit=i=>{if(i<0||i>=w*h||seen[i])return;seen[i]=1;const j=i*4;
   if(Math.max(d[j],d[j+1],d[j+2])<=23){d[j+3]=0;queue[write++]=i;}
  };
  for(let i=0;i<w;i++){visit(i);visit((h-1)*w+i);}for(let j=0;j<h;j++){visit(j*w);visit(j*w+w-1);}
  while(read<write){const i=queue[read++];if(i%w>0)visit(i-1);if(i%w<w-1)visit(i+1);visit(i-w);visit(i+w);}
  // Remove the square corners of the isolated wheel, independent of the dark tire tread.
  if(key==='wheel')for(let j=0;j<h;j++)for(let i=0;i<w;i++){const dx=(i+.5-w*.5)/(w*.49),dy=(j+.5-h*.5)/(h*.49);if(dx*dx+dy*dy>1.03)d[(j*w+i)*4+3]=0;}
  g.putImageData(data,0,0);
 }
 cache.set(key,a);return a;
}
function moonDriftDrawTile(c,art,key,x,y,w,h,alpha=1,screen=false){
 if(!art||w<=0||h<=0||alpha<=0)return;
 const tile=moonDriftTile(c,art,key);if(!tile)return;
 c.save();c.globalAlpha*=alpha;if(screen)c.globalCompositeOperation='screen';c.drawImage(tile,x,y,w,h);c.restore();
}
export function moonDriftSpriteLayout(l,t){
 const pose=moonDriftPose(t),mode=l.cam.mode,top=mode==='top';
 const width=l.target*(mode==='front'?.93:1),cx=l.cx+l.u*pose.lateral,bottom=l.bottom+l.u*pose.heave;
 const ratio=mode==='side'?39/122:mode==='wide'?51/124:mode==='front'?60/102:108/56;
 if(top){
  const len=Math.min(l.h*.46,width*.96),bw=len/ratio,front=l.project([0,0,2.4]),rear=l.project([0,0,-2.4]);
  const angle=Math.atan2(front[1]-rear[1],front[0]-rear[0])+Math.PI/2+pose.slip*.28;
  return {mode,cx,cy:bottom-len*.48,w:bw,h:len,angle,pose,wheels:pose.wheels.map(v=>({...v,x:v.side*bw*.49,y:(v.front?-.29:.29)*len,rx:bw*.13,ry:len*.105}))};
 }
 const bh=width*ratio,ry=width*(mode==='front'?.115:mode==='wide'?.106:.094);
 const wheelDefs=mode==='front'?[[.12,true],[.88,true]]:mode==='side'?[[.22,false],[.78,true]]:[[.12,false],[.36,true]];
 const wy=bottom-ry,cy=wy-bh*.47;
 const angle=pose.roll+(mode==='wide'?pose.slip*.035:0);
 return {mode,cx,cy,w:width,h:bh,angle,pose,wheels:wheelDefs.map(([x,front],i)=>{
  const state=pose.wheels.find(v=>v.side===(mode==='front'?(i===0?-1:1):-1)&&v.front===front);
  return {...state,x:(x-.5)*width,y:wy-cy,rx:ry*(mode==='front'?.55:front?(.84+.14*Math.cos(pose.steer)):.97),ry};
 })};
}
function moonDriftRotatingWheel(c,art,wheel,mode){
 c.save();c.translate(wheel.x,wheel.y);
 if(mode==='top'||mode==='front'){
  c.rotate(wheel.steer||0);c.beginPath();c.ellipse(0,0,wheel.rx,wheel.ry,0,0,TAU);c.clip();
  const tex=moonDriftTile(c,art,'tread'),phase=((wheel.angle/TAU)%1+1)%1,dy=wheel.ry*2;
  c.drawImage(tex,-wheel.rx,-wheel.ry+phase*dy,wheel.rx*2,dy);
  c.drawImage(tex,-wheel.rx,-wheel.ry+(phase-1)*dy,wheel.rx*2,dy);
 }else{
  c.rotate((wheel.steer||0)*.12);c.scale(wheel.rx,wheel.ry);c.rotate(wheel.angle);moonDriftDrawTile(c,art,'wheel',-1,-1,2,2);
 }
 c.restore();
}
function moonDriftGeneratedCar(c,l,t,art){
 const q=moonDriftSpriteLayout(l,t),{w,h,cx,cy,mode,angle,pose}=q,top=mode==='top';
 // Contact patch and rear smoke use the same body/axle transform as the wheel sprites.
 nightDriveGlow(c,cx,l.bottom,w*.58,l.u*(top?.075:.035),'0,0,0',.97);
 c.save();c.translate(cx,cy);c.rotate(angle);
 for(const wheel of q.wheels)moonDriftRotatingWheel(c,art,wheel,mode);
 if(mode==='side'||mode==='wide'){c.save();c.scale(-1,1);moonDriftDrawTile(c,art,mode,-w/2,-h/2,w,h);c.restore();}
 else moonDriftDrawTile(c,art,mode,-w/2,-h/2,w,h);
 // Reflections travel over the roof and glass, rather than changing the complete body color.
 const glint=.14+.13*Math.pow(.5+.5*Math.sin(pose.travel*.24),3);
 if(top){
  c.save();c.beginPath();c.roundRect(-w*.32,-h*.27,w*.64,h*.25,w*.05);c.clip();c.globalCompositeOperation='screen';
  const x=w*.31*Math.sin(pose.travel*.24),g=grad(c,x-w*.16,0,x+w*.16,0,[[0,'#00000000'],[.5,'rgba(150,191,239,'+glint+')'],[1,'#00000000']]);c.fillStyle=g;c.fillRect(-w*.34,-h*.28,w*.68,h*.27);c.restore();
 }else{
  const gx=mode==='front'?0:mode==='side'?-w*.10:-w*.12;
  c.save();c.globalCompositeOperation='screen';nightDriveGlow(c,gx+w*.13*Math.sin(pose.travel*.21),-h*.35,w*.13,h*.12,'107,166,226',glint);c.restore();
 }
 // Generated lamp assembly is a separate optical layer, with warm and cold light sources.
 if(mode==='front')moonDriftDrawTile(c,art,'lights',-w*.43,-h*.08,w*.86,h*.39,.48,true);
 else if(mode!=='top')moonDriftDrawTile(c,art,'lights',w*.36,-h*.03,w*.13,h*.30,.45,true);
 c.restore();
 // Fine drift smoke expands and dissipates behind the driven rear tires, not the front.
 for(const wheel of q.wheels.filter(v=>!v.front)){
  const x=cx+Math.cos(angle)*wheel.x-Math.sin(angle)*wheel.y,y=cy+Math.sin(angle)*wheel.x+Math.cos(angle)*wheel.y;
  for(let i=0;i<8;i++){const phase=((t*.58+i/8+wheel.side*.13)%1+1)%1,fade=Math.sin(Math.PI*phase)*(.10+.27*pose.slip);
   const dx=top?-Math.sin(angle)*l.u*.22*phase:-l.u*.29*phase,dy=top?Math.cos(angle)*l.u*.22*phase:-l.u*.07*phase;
   const r=l.u*(.035+.10*phase);moonDriftDrawTile(c,art,'fog',x+dx-r,y+dy-r*.6,r*2,r*1.2,fade,true);
  }
 }
}

// Preserve shot order; extend each hold by 1.5 seconds without slowing the music or car.
const MOON_DRIFT_SHOT_EXTENSION_MS=1500;
const moonDriftOriginalEnds=[933,4467,5200,6433,8567,9900,11333,13267,14767,15467,17400];
const moonDriftShotModes=['side','wide','front','top','side','top','front','wide','front','top','side'];
const moonDriftShots=moonDriftOriginalEnds.map((end,i)=>({
 start:i===0?0:moonDriftOriginalEnds[i-1]+i*MOON_DRIFT_SHOT_EXTENSION_MS,
 end:end+(i+1)*MOON_DRIFT_SHOT_EXTENSION_MS,mode:moonDriftShotModes[i]
}));
const moonDriftCycleMs=moonDriftShots.at(-1).end;
export const MOON_DRIFT_CAMERA_CYCLE=moonDriftCycleMs/1000;
export function moonDriftCamera(t){
 const ms=(Number.isFinite(t)?t:0)*1000;
 let q=Number.isFinite(ms)?ms%moonDriftCycleMs:0;if(q<0)q+=moonDriftCycleMs;
 const shot=moonDriftShots.find(x=>q>=x.start&&q<x.end)||moonDriftShots[0],mode=shot.mode;
 // The final and initial side views are one continuous camera hold across the loop.
 const last=moonDriftShots.at(-1);
 const phase=(q-shot.start+(shot===moonDriftShots[0]?last.end-last.start:0))/1000,v=Math.sin(phase*.85);
 const values={side:[1.23,.045,.85,.535],wide:[.88,.085,.44,.58],front:[.005,.025,.415,.50],top:[1.42,1.48,.55,.48]}[mode];
 return {mode,phase,yaw:values[0]+.027*v,pitch:values[1]+.015*Math.sin(phase*.7),width:values[2],center:values[3],t:q/1000};
}
const moonDriftEnvelope=Array.from({length:64},(_,i)=>.075+.925*Math.exp(-i/16));
export function moonDriftSpectrum(s){
 const b=Array.from({length:64},(_,i)=>clamp(Number(s.bands?.[i])||0));
 const peaks=b.map((v,i)=>{const n=((b[Math.max(0,i-2)]+b[Math.max(0,i-1)]+b[Math.min(63,i+1)]+b[Math.min(63,i+2)])/4);return (.045*v+.955*Math.max(0,v-n))*moonDriftEnvelope[i];});
 const points=[{x:0,y:0}];
 for(let i=0;i<64;i++){const x=(i+.5)/64,amp=peaks[i],prev=peaks[Math.max(0,i-1)],next=peaks[Math.min(63,i+1)];points.push({x:(i+.08)/64,y:.18*prev+.12*amp},{x,y:amp},{x:(i+.92)/64,y:.18*next+.12*amp});}
 points.push({x:1,y:0});return points;
}
// Shared camera projection for every body, wheel, light and ground contact vertex.
function moonDriftProjector(camera){
 const sy=Math.sin(camera.yaw),cy=Math.cos(camera.yaw),sp=Math.sin(camera.pitch),cp=Math.cos(camera.pitch),roll=camera.mode==='top'?-.34:0,cr=Math.cos(roll),sr=Math.sin(roll);
 return p=>{const [x,y,z]=p,yy=y-.68,forward=x*sy+z*cy,depth=8.6-forward*cp-yy*sp;
 if(depth<.35)return null;
 const px=(z*sy-x*cy)/depth,py=-(yy*cp-forward*sp)/depth;return [px*cr-py*sr,px*sr+py*cr,depth];};
}
export function moonDriftProjection(camera,p){return moonDriftProjector(camera)(p);}
let moonDriftMesh=null;
function moonDriftBody(){
 if(moonDriftMesh)return moonDriftMesh;
 const f=[],face=(v,m,bias=0)=>f.push({v,m,bias}),side=(a,k)=>a.map(([x,y,z])=>[x*k,y,z]);
 // Long hood, rear deck, broad shoulders, inset rocker panels and separate wheel arches.
 const stations=[[-2.43,.78,.83,.52],[-2.31,.90,.92,.39],[-1.90,.96,.97,.32],[-1.48,.99,.99,.32],[-1.10,.97,.98,.32],[-.64,.94,.96,.31],[.24,.94,.96,.31],[.83,.98,.97,.32],[1.25,1.01,.99,.32],[1.70,1.01,.98,.32],[2.13,.98,.91,.38],[2.39,.86,.82,.48]];
 const arch=z=>Math.max(.31,...[-1.48,1.36].map(k=>{const d=(z-k)/.48;return Math.abs(d)<1?.45+.48*Math.sqrt(1-d*d):.31;}));
 const sample=z=>{let i=0;while(i<stations.length-2&&stations[i+1][0]<z)i++;const a=stations[i],b=stations[i+1],q=clamp((z-a[0])/(b[0]-a[0]));return [z,...[1,2,3].map(j=>a[j]+(b[j]-a[j])*q)];};
 const zs=[...new Set([...stations.map(a=>a[0]),...[-1.48,1.36].flatMap(k=>Array.from({length:13},(_,i)=>k-.48+i*.08))])].sort((a,b)=>a-b);
 for(let i=0;i<zs.length-1;i++){
  const a=sample(zs[i]),b=sample(zs[i+1]),[z,x,y]=a,[Z,X,Y]=b;
  for(const k of [-1,1]){
   const A=[k*x,y,z],B=[k*X,Y,Z],C=[k*(X-.055),Math.max(b[3],arch(Z)),Z],D=[k*(x-.055),Math.max(a[3],arch(z)),z];
   const e=[k*(x-.006),y-.12,z],E=[k*(X-.006),Y-.12,Z];face([A,B,E,e],'blueBelt');face([e,E,C,D],'blueSide');
   face([[k*x*.88,y+.055,z],[k*X*.88,Y+.055,Z],B,A],'shoulder');const ridge=.73+.1*Math.sin((z+2.43)/4.86*Math.PI),ridgeB=.73+.1*Math.sin((Z+2.43)/4.86*Math.PI);face([[k*x*ridge,y+.059,z],[k*X*ridgeB,Y+.059,Z],[k*X*(ridgeB+.035),Y+.059,Z],[k*x*(ridge+.035),y+.059,z]],'ridge',.006);
   face([D,C,[k*(X-.14),C[1]-.035,Z],[k*(x-.14),D[1]-.035,z]],'dark');
  }
  face([[-x*.88,y+.055,z],[x*.88,y+.055,z],[X*.88,Y+.055,Z],[-X*.88,Y+.055,Z]],'blueTop');
 }
 // Cabin geometry: fastback rear window, curved roof and slanted windshield.
 const cabin=[[-1.58,.74,1.01],[-1.02,.71,1.40],[-.77,.69,1.46],[.19,.68,1.46],[.40,.72,1.41],[.99,.79,1.02]];
 for(let i=0;i<cabin.length-1;i++){
  const [z,x,y]=cabin[i],[Z,X,Y]=cabin[i+1];const mat=i===0||i===4?'glass':'roof';face([[-x,y,z],[x,y,z],[X,Y,Z],[-X,Y,Z]],mat);if(mat==='glass'){const inset=.035;face([[-x+inset,y+.003,z+.013],[x-inset,y+.003,z+.013],[X-inset,Y+.003,Z-.013],[-X+inset,Y+.003,Z-.013]],'glassBlack',.016);}
 }
 for(const k of [-1,1]){
  const windows=[[[.80,1.03,-1.48],[.70,1.44,-.91],[.70,1.44,-.68],[.81,1.03,-.74]],[[.81,1.03,-.66],[.69,1.45,-.60],[.68,1.45,.22],[.78,1.03,.86]]];
  for(const win of windows){face(side(win,k),'chrome');const mid=win.reduce((v,p)=>v.map((n,j)=>n+p[j]/4),[0,0,0]);face(side(win.map(p=>p.map((v,j)=>mid[j]+(v-mid[j])*.94)),k),'glass',.002);}
  face(side([[.80,1.03,-.76],[.70,1.47,-.69],[.68,1.47,-.59],[.81,1.03,-.64]],k),'dark',.004);
  face(side([[.956,.80,-.55],[.956,.80,-.35],[.96,.77,-.35],[.96,.77,-.55]],k),'chrome',.004);
  // Mirror, door seam, side skirt and small metallic belt-line.
  face(side([[.86,1.03,.69],[1.04,1.08,.69],[1.10,1.04,.60],[.90,1.00,.59]],k),'shoulder',.003);
  face(side([[.947,.94,-.67],[.949,.94,-.66],[.928,.36,-.66],[.926,.36,-.67]],k),'dark',.004);
  face(side([[.955,.94,.85],[.956,.94,.86],[.935,.43,.86],[.934,.43,.85]],k),'dark',.004);
  face(side([[.95,.37,-.95],[.95,.37,.82],[.92,.30,.82],[.92,.30,-.95]],k),'dark',.005);
 }
 const front=2.405,back=-2.435;
 face([[-.86,.82,front],[.86,.82,front],[.86,.48,front],[-.86,.48,front]],'dark');
 face([[-.68,.79,front+.012],[.68,.79,front+.012],[.68,.55,front+.012],[-.68,.55,front+.012]],'grille',.003);
 for(let i=0;i<9;i++){const y=.56+i*.025;face([[-.55,y,front+.02],[.55,y,front+.02],[.55,y+.004,front+.02],[-.55,y+.004,front+.02]],'chromeDim',.005);}for(let i=0;i<19;i++){const x=-.55+i*1.1/18;face([[x,.56,front+.022],[x+.005,.56,front+.022],[x+.005,.768,front+.022],[x,.768,front+.022]],'chromeDim',.005);}
 face([[-.94,.52,front+.026],[.94,.52,front+.026],[.83,.44,front+.045],[-.83,.44,front+.045]],'chrome',.003);
 face([[-.78,.44,front+.015],[.78,.44,front+.015],[.75,.25,front-.03],[-.75,.25,front-.03]],'blueSide');
 face([[-.82,.85,back],[.82,.85,back],[.78,.44,back],[-.78,.44,back]],'dark');
 face([[-.83,.49,back-.012],[.83,.49,back-.012],[.78,.41,back-.012],[-.78,.41,back-.012]],'chrome');
 const disk=(x,y,z,r,m,bias=0)=>face(Array.from({length:24},(_,i)=>{const a=i*Math.PI/12;return [x+Math.cos(a)*r,y+Math.sin(a)*r,z];}),m,bias);
 for(const k of [-1,1]){disk(k*.70,.68,front+.033,.145,'chrome',.01);disk(k*.70,.68,front+.038,.116,'lamp',.012);disk(k*.36,.38,front+.047,.086,'chrome',.01);disk(k*.36,.38,front+.052,.065,'warmLamp',.013);
 face([[k*.40,.65,back-.016],[k*.75,.65,back-.016],[k*.75,.56,back-.016],[k*.40,.56,back-.016]],'tail',.01);}
 moonDriftMesh=f;return f;
}
const moonDriftWheelCache=new Map();
function moonDriftWheels(t){
 const f=[],put=(v,m,bias=0)=>f.push({v,m,bias}),rot=t*8.7;
 for(const k of [-1,1])for(const z0 of [-1.48,1.36]){
  const steer=z0>0?.31:0,co=Math.cos(steer),si=Math.sin(steer),point=(x,r,a)=>[k*.87+x*co+Math.cos(a)*r*si,.435+Math.sin(a)*r,z0-x*si+Math.cos(a)*r*co];
  const n=40,outer=k*.18,inner=-k*.12,key=k+':'+z0;
  let fixed=moonDriftWheelCache.get(key);
  if(!fixed){const start=f.length;
  for(let i=0;i<n;i++){
   const a=i*Math.PI*2/n,b=(i+1)*Math.PI*2/n;
   put([point(inner,.435,a),point(outer,.435,a),point(outer,.435,b),point(inner,.435,b)],i%2?'tread':'rubber');
   put([point(outer,.435,a),point(outer,.435,b),point(outer+k*.006,.285,b),point(outer+k*.006,.285,a)],'rubberSide',.001);
   put([point(outer+k*.009,.285,a),point(outer+k*.009,.285,b),point(outer+k*.009,0,b)],'rim',.002);put([point(outer+k*.011,.285,a),point(outer+k*.011,.285,b),point(outer+k*.011,.257,b),point(outer+k*.011,.257,a)],'rimLip',.003);
  }
  fixed={faces:f.slice(start),hub:{v:Array.from({length:16},(_,i)=>point(outer+k*.016,.075,i*Math.PI/8)),m:'hub',bias:.005}};moonDriftWheelCache.set(key,fixed);
  }else f.push(...fixed.faces);
  for(let i=0;i<6;i++){const a=rot+i*Math.PI/3;put([point(outer+k*.014,.07,a-.25),point(outer+k*.014,.257,a-.12),point(outer+k*.014,.257,a+.12),point(outer+k*.014,.07,a+.25)],'spoke',.004);}
  f.push(fixed.hub);
 }
 return f;
}
export function moonDriftLayout(w,h,t){
 const cam=moonDriftCamera(t),u=Math.min(w,h),compact=w/h<1.4,projectRaw=moonDriftProjector(cam);
 const points=moonDriftBody().flatMap(f=>f.v).concat([[-1.1,0,-1.48],[1.1,0,-1.48],[-1.1,0,1.36],[1.1,0,1.36]]).map(projectRaw);
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
 const target=Math.min(w*(compact?Math.min(.88,cam.width*1.35):cam.width),h*(cam.mode==='top'?.43:cam.mode==='side'?.46:.40)*(maxX-minX)/(maxY-minY)),scale=target/(maxX-minX);
 const cx=w*(compact?.5:cam.center)+w*.009*Math.sin(cam.phase*.8),bottom=h*(cam.mode==='top'?.75:cam.mode==='side'?.64:cam.mode==='front'?.69:.70),ox=cx-(minX+maxX)*scale/2,oy=bottom-maxY*scale;
 const project=p=>{const a=projectRaw(p);return a?[ox+a[0]*scale,oy+a[1]*scale,a[2]]:null;};
 const left=w*(compact?.075:.155),right=w*(compact?.925:.85);
 return {w,h,u,cam,project,cx,bottom,scale,target,left,right,base:h*.818,
 artist:{x:left+(right-left)*.22,y:h*.860,w:(right-left)*.44,h:h*.032,size:u*.023,safeInk:true},
 track:{x:left+(right-left)*.22,y:h*.894,w:(right-left)*.44,h:h*.046,size:u*.034,safeInk:true}};
}
function moonDriftPolygon(c,p,fill){
 if(p.length<3||p.some(v=>!v))return;
 c.beginPath();c.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)c.lineTo(p[i][0],p[i][1]);c.closePath();c.fillStyle=fill;c.fill();
}
export function moonDriftLightPool(l){
 const {w,h,u,cam}=l,front=l.project([0,.015,2.65]),next=l.project([0,.015,3.4]);
 const top=cam.mode==='top',wide=cam.mode==='wide',direct=cam.mode==='front';
 if(direct)return {x:l.cx,y:Math.min(h*.91,l.bottom+h*.085),rx:w*.48,ry:h*.205};
 const x=clamp(front[0]+(next[0]-front[0])*.7,w*.10,w*.99),y=clamp(front[1]+(next[1]-front[1])*.55,top?h*.30:l.bottom-h*.025,top?h*.65:h*.91);
 return {x:top?clamp(x+w*.06,w*.2,w*.94):x,y:wide?Math.max(y,l.bottom+h*.055):y,rx:top?u*.17:wide?w*.30:w*.26,ry:top?h*.33:h*.13};
}
function moonDriftEnvironment(c,l,t,s,art){
 const {w,h,u,cam}=l,top=cam.mode==='top',horizon=top?0:h*(cam.mode==='side'?.57:.55);
 c.fillStyle=grad(c,0,0,0,h,[[0,'#242328'],[.34,'#292a33'],[.64,'#20222c'],[1,'#16161b']]);c.fillRect(0,0,w,h);
 if(!top){
  // Moon surface generated independently, diffuse halo, cloud layers and distant terrain.
  const mx=w*.842,my=h*.137,r=u*.043;
  nightDriveGlow(c,mx,my,r*3.4,r*3.4,'179,192,218',.22);
  const moon=stageTexture(c,'moon-drift-moon-v1',96,96,(d,i,x,y)=>{const dx=(x-.5)*2,dy=(y-.5)*2,rr=dx*dx+dy*dy,n=stageNoise(x*12,y*12,2601),fine=stageNoise(x*39,y*39,2602);const light=clamp(158+74*n+32*fine-52*Math.max(0,dx)-32*rr,0,255);d[i]=light;d[i+1]=light;d[i+2]=Math.min(255,light+8);d[i+3]=Math.round(255*clamp((1-rr)*24)*clamp((.87-dx)*7));});
  if(art)moonDriftDrawTile(c,art,'moon',mx-r,my-r,r*2,r*2,1,true);else c.drawImage(moon,mx-r,my-r,r*2,r*2);
  for(let k=0;k<3;k++){const pts=[[0,horizon]];for(let i=0;i<=32;i++)pts.push([i*w/32,horizon-h*(.018+k*.014+.081*stageNoise(i*.18+k*8+cam.phase*.03,k,2603))]);pts.push([w,horizon]);moonDriftPolygon(c,pts,['#292c34','#242933','#20252d'][k]);}
  for(let i=0;i<7;i++){const x=w*(i/6),y=h*(.19+.25*stageHash(i,1,2604));nightDriveGlow(c,x,y,w*.16,h*.10,'83,94,113',.09);}
  if(art){
   // Lightning is drawn first, then the independently moving fog obscures its branches.
   const flash=moonDriftFlash(s),x=w*(.12+.36*stageHash(Math.floor(t*2),1,2691));
   if(flash>0){moonDriftDrawTile(c,art,'lightning',x-w*.17,h*.08,w*.43,h*.47,flash*.86,true);nightDriveGlow(c,x,h*.32,w*.24,h*.19,'79,131,218',flash*.26);}
   for(let i=0;i<3;i++){const dx=((t*.014+i/3)%1+1)%1;moonDriftDrawTile(c,art,'fog',-w*.35+dx*w*1.35,h*.20+i*h*.045,w*.70,h*.34,.20+.12*flash,true);}
   c.fillStyle='rgba(15,18,25,'+(.10+.05*(1-flash))+')';c.fillRect(0,h*.25,w,horizon-h*.25);
  }
 }
 c.fillStyle=grad(c,0,horizon,0,h,[[0,'#23242b'],[.4,'#242329'],[1,'#28262a']]);c.fillRect(0,horizon,w,h-horizon);
 const tex=stageTexture(c,'moon-drift-asphalt-v2',640,384,(d,i,x,y)=>{const b=clamp(22+10*stageNoise(x*14,y*19,2605)+15*stageNoise(x*120,y*150,2615)+30*stageHash(Math.floor(x*640),Math.floor(y*384),2606),0,255);d[i]=b;d[i+1]=b;d[i+2]=b+3;d[i+3]=255;});
 c.save();c.globalAlpha=.40;c.drawImage(tex,0,horizon,w,h-horizon);c.restore();
 if(art){const road=moonDriftTile(c,art,'road'),pose=moonDriftPose(t);c.save();c.globalAlpha=.70;
  // Moving perspective slices from the asphalt texture, bounded to the road.
  for(let j=0;j<36;j++){const q=j/36,y=horizon+(h-horizon)*q,dy=(h-horizon)/36+.7,phase=((pose.travel*.13+(top?q*2:1/(q+.09)*.18))%1+1)%1;
   c.drawImage(road,0,phase*(road.height-2),road.width,2,0,y,w,dy);
  }c.restore();}
 if(top){
  c.save();c.translate(w*.49,h*.42);c.rotate(-.54);for(const [x,color,wd] of [[-u*.41,'#a07d3d',u*.005],[u*.41,'#9f7736',u*.006],[-u*.027,'#6c717c',u*.006],[u*.005,'#7c818b',u*.007]]){c.beginPath();c.moveTo(x-u*.12,-h);c.bezierCurveTo(x-u*.08,-h*.2,x+u*.08,h*.2,x+u*.17,h);c.strokeStyle=color;c.lineWidth=wd;c.stroke();}c.restore();
 }else{
  // Curved guardrail remains behind the vehicle and road markings share the bend.
  for(const [off,col,wd] of [[0,'#0c1017',u*.021],[-.009,'#48505b',u*.004],[.015,'#111820',u*.009]]){c.beginPath();c.moveTo(0,horizon+off*u);c.bezierCurveTo(w*.33,horizon-u*.02+off*u,w*.73,horizon-u*.064+off*u,w,horizon-u*.078+off*u);c.strokeStyle=col;c.lineWidth=wd;c.stroke();}
  for(let i=0;i<12;i++){const x=i*w/11,y=horizon-u*.075*i/11;line(c,[[x,y],[x,y+u*.029]],'#121720',u*.006);}
  if(cam.mode==='wide'){for(const [dx,col,wd] of [[0,'#a0a0a0',.006],[.015,'#787e85',.008]]){c.beginPath();c.moveTo(w*(.30+dx),h);c.bezierCurveTo(w*(.13+dx),h*.79,w*(.53+dx),h*.57,w*(.82+dx),h*.53);c.strokeStyle=col;c.lineWidth=u*wd;c.stroke();}}
  else if(cam.mode==='side'){c.beginPath();c.moveTo(0,h*.84);c.lineTo(w*.36,h);c.strokeStyle='#6d562f';c.lineWidth=u*.015;c.stroke();}
  if(cam.mode!=='front'){const x=w*.62;
   if(art){const p=moonDriftPose(t),phase=((p.travel*.025)%1+1)%1;moonDriftDrawTile(c,art,'pole',x+w*.08*phase,h*.035,w*.16,horizon-h*.025,.82);if(cam.mode==='wide')moonDriftDrawTile(c,art,'sign',w*.84,horizon-h*.105,w*.08,h*.12,.70);}
   else{line(c,[[x,horizon],[x,h*.097],[x+w*.074,h*.055]],'#20242a',u*.009);line(c,[[x+w*.057,h*.059],[x+w*.088,h*.050]],'#d2d4d2',u*.005);}
  }
 }
 // Ground light anchored to the same projected front of the car, not a fixed overlay.
 const pool=moonDriftLightPool(l);
 c.save();c.globalCompositeOperation='screen';
 nightDriveGlow(c,pool.x,pool.y,pool.rx,pool.ry,'198,158,128',.58);
 nightDriveGlow(c,pool.x,pool.y,pool.rx*.72,pool.ry*.72,'241,215,187',.76);
 nightDriveGlow(c,pool.x,pool.y,pool.rx*.51,pool.ry*.49,'255,244,225',.67);
 c.restore();
 // Recover granular surface in the light rather than rendering a featureless luminous ellipse.
 c.save();c.beginPath();c.ellipse(pool.x,pool.y,pool.rx*.72,pool.ry*.76,0,0,Math.PI*2);c.clip();c.globalCompositeOperation='soft-light';c.globalAlpha=.30;c.drawImage(tex,0,horizon,w,h-horizon);c.restore();
}
function moonDriftCar(c,l,t){
 const faces=moonDriftBody().concat(moonDriftWheels(t)),draw=[];
 for(const f of faces){const p=f.v.map(l.project);if(p.some(v=>!v))continue;draw.push({p,m:f.m,depth:p.reduce((n,v)=>n+v[2],0)/p.length-f.bias});}
 draw.sort((a,b)=>b.depth-a.depth);
 const {u,cam}=l;
 const ground=l.project([0,0,0]),front=l.project([0,0,1.36]),rear=l.project([0,0,-1.48]);
 if(ground&&front&&rear){const dx=front[0]-rear[0],dy=front[1]-rear[1];c.save();c.translate(ground[0],ground[1]);c.rotate(Math.atan2(dy,dx));nightDriveGlow(c,0,u*.009,Math.max(u*.10,Math.hypot(dx,dy)*.94),u*(cam.mode==='top'?.11:.060),'0,0,0',.98);nightDriveGlow(c,0,u*.004,Math.max(u*.075,Math.hypot(dx,dy)*.77),u*.026,'0,0,0',.98);c.restore();}
 const y0=l.bottom-u*.34,y1=l.bottom;
 const mats={
 blueSide:grad(c,0,y0,0,y1,[[0,'#12253d'],[.29,'#0c2948'],[.42,'#0b2037'],[.57,'#030d1b'],[.76,'#02070c'],[1,'#020306']]),
 blueBelt:grad(c,0,y0,0,y1,[[0,'#132a45'],[.26,'#193c5b'],[.42,'#0c365d'],[.52,'#0a223e'],[.69,'#050d19'],[1,'#02070b']]),
 blueTop:grad(c,0,y0,0,y1,[[0,'#101c2c'],[.27,'#0a1b30'],[.49,'#143652'],[.59,'#0d2643'],[.79,'#061323'],[1,'#040b13']]),
 shoulder:grad(c,0,y0,0,y1,[[0,'#20354b'],[.24,'#223e58'],[.45,'#142d48'],[.52,'#265776'],[.58,'#102945'],[.72,'#081528'],[1,'#0b1421']]),
 ridge:grad(c,0,y0,0,y1,[[0,'#16283d'],[.36,'#285775'],[.51,'#285777'],[.68,'#0b2035'],[1,'#081019']]),
 roof:grad(c,0,y0,0,y1,[[0,'#0c1827'],[.45,'#101e30'],[1,'#050c16']]),
 glass:grad(c,0,y0,0,y1,[[0,'#080b13'],[.28,'#030509'],[.7,'#030509'],[1,'#0b1420']]),glassBlack:'#03060b',
 chrome:'#535e68',chromeDim:'#20272d',grille:'#06090d',dark:'#05070b',rubber:'#101014',rubberSide:'#17181d',tread:'#0d0f13',rim:'#080a0e',rimLip:'#2c3037',spoke:'#22262e',hub:'#0d1015',lamp:'#f9fbf6',warmLamp:'#ffe5c4',tail:'#662522'};
 for(const f of draw)moonDriftPolygon(c,f.p,mats[f.m]||'#111');
 if(Math.cos(cam.yaw)>.17&&cam.mode!=='top'){
  const intensity=clamp(Math.cos(cam.yaw)*1.1);
  c.save();c.globalCompositeOperation='screen';
  for(const k of [-1,1])for(const [x,y,r] of [[.70,.68,.041],[.36,.38,.024]]){const p=l.project([k*x,y,2.47]);if(p){nightDriveGlow(c,p[0],p[1],u*r,u*r,'255,239,216',.38*intensity);nightDriveGlow(c,p[0],p[1],u*r*.48,u*r*.48,'255,255,246',.63*intensity);}}
  c.restore();
 }
 // Tire smoke follows the actual rear axle with deterministic advected particles.
 const p=l.project([0,.15,-1.48]);
 if(p&&cam.mode!=='front'){
  const direction=-Math.sign(Math.sin(cam.yaw)||1);
  for(let i=0;i<22;i++){const q=((t*.43+i/22)%1+1)%1,fade=Math.sin(Math.PI*q)*(.12+.11*stageHash(i,1,2671));const rx=u*(.035+.13*q),ry=u*(.022+.078*q),dx=direction*u*(.015+.38*q),dy=-u*(.006+.10*q)+u*.035*Math.sin(i*2.4+t);
   nightDriveGlow(c,p[0]+dx,p[1]+dy,rx,ry,'104,113,133',fade);
   nightDriveGlow(c,p[0]+dx*.92,p[1]+dy-u*.022,rx*.56,ry*.65,'132,139,155',fade*.45);
  }
 }
}
function moonDrift(c,w,h,s,t,m,img={}){
 const l=moonDriftLayout(w,h,t),art=img['moon-drift-art.webp'];moonDriftEnvironment(c,l,t,s,art);if(art)moonDriftGeneratedCar(c,l,t,art);else moonDriftCar(c,l,t);
 const {left,right,base,u}=l,points=moonDriftSpectrum(s);
 // Thin white left-weighted spectral trace, all 64 bands independently retained.
 line(c,points.map(p=>[left+(right-left)*p.x,base-p.y*u*.170]),'#a9adb6',Math.max(.65,u*.0013));
 const font='"Segoe UI","DejaVu Sans",Arial,sans-serif';
 styledCaption(c,m,'artist',l.artist,[{font,weight:'900',align:'left',color:'#dad9d7'}]);
 styledCaption(c,m,'track',l.track,[{font,weight:'900',align:'left',color:'#e14e48'}]);
 const clock=whiteReliefClock(t,s.duration),tx=left+(right-left)*.54,ty=h*.861;
 c.save();c.font='900 '+Math.round(u*.029)+'px '+font;c.textAlign='right';c.textBaseline='middle';c.fillStyle='#e1e0df';c.fillText(clock.text,right,ty);c.restore();
 line(c,[[tx,h*.916],[right,h*.916]],'#8d8d90',Math.max(.6,u*.0011));
 line(c,[[tx,h*.916],[tx+(right-tx)*clock.fraction,h*.916]],'#d7d7da',Math.max(.8,u*.0017));
 c.beginPath();c.arc(tx+(right-tx)*clock.fraction,h*.916,u*.009,0,Math.PI*2);c.fillStyle='#d7d7da';c.fill();
}


// 27 — Midnight lyrics. Original sedan and streets, no source video or external assets.
export function midnightLyricsCamera(t){
 const q=((Number.isFinite(t)?t:0)%15.27+15.27)%15.27;
 const cuts=[[0,.333,'detail'],[.333,3.79,'side'],[3.79,6.685,'rear'],[6.685,8.58,'detail'],[8.58,9.612,'window'],[9.612,10.81,'interior'],[10.81,13.36,'front'],[13.36,15.27,'detail']];
 const a=cuts.find(x=>q>=x[0]&&q<x[1])||cuts[0],phase=q-a[0],mode=a[2];
 const params={side:[1.55,.035,.375,.50,.68,0],rear:[Math.PI-.235,.16,.61,.47,.87,-.115],front:[.38,.075,.76,.405,.89,.035],detail:[.10,1.45,.43,.84,.79,.025],window:[1.52,.06,1.24,.72,.94,0],interior:[.35,.04,1.32,.78,.98,0]}[mode];
 const drift=mode==='front'?.065*Math.sin(phase*1.3):mode==='rear'?.038*Math.sin(phase*.95):.027*Math.sin(phase*.9);
 return {mode,phase,q,yaw:params[0]+drift,pitch:params[1],size:params[2],cx:params[3],bottom:params[4],roll:params[5]};
}
const midnightWaveShape=Array.from({length:128},(_,i)=>({edge:Math.sin(Math.PI*i/127)**.85,local:Math.exp(-Math.pow((i/127-.29)/.22,2))}));
export function midnightLyricsWave(s,layer=0){
 const b=Array.from({length:64},(_,i)=>clamp(Number(s.bands?.[i])||0)),raw=s.wave||[],out=[],n=128;
 const beat=clamp(.46*(s.onset||0)+.44*(s.bass||0)+.20*(s.beat||0)),gate=.13+.87*beat;
 for(let i=0;i<n;i++){
  const k=Math.min(63,Math.floor(i/2)),v=b[k],near=(b[Math.max(0,k-1)]+b[Math.min(63,k+1)])*.5,{edge,local}=midnightWaveShape[i];
  const a=.018*v+.38*Math.max(0,v-near),r=clamp(Number(raw[k])||0,-1,1);
  const y=edge*(a*(i%2?1:-1)*.26+r*(.12+.15*beat))*(.40+.60*local)*gate;
  out.push({x:i/(n-1),y:layer===0?y:y*(.64+layer*.12)-edge*local*beat*layer*.084});
 }return out;
}
// LRC timestamps, including explicitly blank lines, are never replaced with copied lyrics.
export function midnightLyricsCue(str,t,fallback=''){
 const value=lyricAt(str,t);
 if(typeof str!=='string'||!str.trim())return {text:String(fallback||''),opacity:1,reveal:1};
 if(value===null||value==='')return {text:'',opacity:0,reveal:0};
 const entries=lyricCache.get(str);let lo=0,hi=entries.length;
 while(lo<hi){const mid=(lo+hi)>>>1;if(entries[mid][0]<=t)lo=mid+1;else hi=mid;}
 const elapsed=Math.max(0,t-entries[lo-1][0]),duration=lo<entries.length?Math.max(.001,entries[lo][0]-entries[lo-1][0]):Infinity;
 const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
 return {text:value,opacity:smooth(elapsed/.16)*(Number.isFinite(duration)?smooth((duration-elapsed)/.23):1),reveal:smooth(elapsed/Math.min(.62,duration*.55))};
}
export function midnightLyricsLayout(w,h,t){
 const c=midnightLyricsCamera(t),u=Math.min(w,h),compact=w/h<1.3;
 const left=w*(compact?.06:.059),right=w*(compact?.94:.94);
 return {w,h,u,c,left,right,base:h*.905,waveLeft:w*(compact?.29:.34),waveRight:w*(compact?.71:.657),
 lyric:{x:w*.5,y:h*.494,w:w*.92,h:h*.21,size:Math.min(u*.103,w*.052),safeInk:true},
 artist:{x:left+w*(compact?.17:.13),y:h*.873,w:w*(compact?.34:.26),h:h*.027,size:u*.0105,safeInk:true},
 track:{x:left+w*(compact?.17:.13),y:h*.905,w:w*(compact?.34:.26),h:h*.047,size:u*.027,safeInk:true}};
}
let midnightLyricsMesh=null;
function midnightLyricsBody(){
 if(midnightLyricsMesh)return midnightLyricsMesh;
 const faces=[],put=(v,m,bias=0)=>faces.push({v,m,bias}),mirror=(a,k)=>a.map(([x,y,z])=>[x*k,y,z]);
 // Curved modern four-door silhouette. Independent arch, rocker, hood and roof sections.
 const stations=[[-2.55,.72,.81],[-2.46,.91,.91],[-2.22,1.01,1.02],[-1.91,1.04,1.05],[-1.55,1.04,1.04],[-1.1,1.02,1.03],[-.4,1.01,1.02],[.45,1.02,1.04],[1.10,1.035,1.05],[1.52,1.04,1.02],[1.91,1.025,.97],[2.28,.96,.86],[2.51,.81,.76]];
 const arch=z=>Math.max(.31,...[-1.58,1.54].map(k=>{const d=(z-k)/.48;return Math.abs(d)<1?.44+.49*Math.sqrt(1-d*d):.31;}));
 const sample=z=>{let i=0;while(i<stations.length-2&&stations[i+1][0]<z)i++;const a=stations[i],b=stations[i+1],r=clamp((z-a[0])/(b[0]-a[0]));return [z,a[1]+(b[1]-a[1])*r,a[2]+(b[2]-a[2])*r];};
 const zs=[...new Set([...stations.map(a=>a[0]),...[-1.58,1.54].flatMap(z=>Array.from({length:17},(_,i)=>z-.48+i*.06))])].sort((a,b)=>a-b);
 for(let i=0;i<zs.length-1;i++){
  const [z,x,y]=sample(zs[i]),[Z,X,Y]=sample(zs[i+1]);
  for(const k of [-1,1]){
   const a=[k*x,y-.10,z],b=[k*X,Y-.10,Z],c=[k*x*.94,y,z],d=[k*X*.94,Y,Z],e=[k*x*.95,Math.min(y-.11,arch(z)),z],g=[k*X*.95,Math.min(Y-.11,arch(Z)),Z];
   put([a,b,d,c],'shoulder');
   const v0=[k*x*.997,y-.24,z],v1=[k*X*.997,Y-.24,Z],v2=[k*x*.986,Math.max(e[1],y-.39),z],v3=[k*X*.986,Math.max(g[1],Y-.39),Z];
   if(e[1]<y-.245&&g[1]<Y-.245){put([a,b,v1,v0],'belt');put([v0,v1,v3,v2],'paint');put([v2,v3,g,e],'lowerPaint');}else put([a,b,g,e],'paint');
   put([e,g,[k*X*.88,g[1]-.045,Z],[k*x*.88,e[1]-.045,z]],'rocker');
   put([[k*x*.74,y+.035,z],[k*X*.74,Y+.035,Z],d,c],'hood');
   put([[k*x*.935,y+.002,z],[k*X*.935,Y+.002,Z],[k*X*.947,Y-.006,Z],[k*x*.947,y-.006,z]],'pin',.003);
  }
  put([[-x*.74,y+.035,z],[x*.74,y+.035,z],[X*.74,Y+.035,Z],[-X*.74,Y+.035,Z]],'hood');
 }
 const cabin=[[-1.81,.75,1.02],[-1.15,.74,1.42],[-.77,.68,1.59],[.31,.69,1.60],[.69,.75,1.45],[1.28,.83,1.06]];
 for(let i=0;i<cabin.length-1;i++){
  const [z,x,y]=cabin[i],[Z,X,Y]=cabin[i+1];const material=i===0||i===4?'glass':'roof';
  for(let j=0;j<12;j++){const a=-1+j/6,b=-1+(j+1)/6,curve=(u)=>.075*(1-u*u),rise=material==='glass'?.5:1;put([[a*x,y+curve(a)*rise,z],[b*x,y+curve(b)*rise,z],[b*X,Y+curve(b)*rise,Z],[a*X,Y+curve(a)*rise,Z]],material);}
  for(const k of [-1,1]){
   const p=[[k*x,y,z],[k*X,Y,Z],[k*.91,1.065,Z],[k*.91,1.065,z]];put(p,'frame');
   const mid=p.reduce((a,b)=>a.map((v,j)=>v+b[j]/4),[0,0,0]);put(p.map(v=>v.map((x,j)=>mid[j]+(x-mid[j])*.91)),'glass',.012);
  }
 }
 for(const k of [-1,1]){
  for(const z of [-.52,.56]){put(mirror([[.91,1.065,z],[.70,1.54,z],[.70,1.54,z+.065],[.91,1.065,z+.065]],k),'black',.018);put(mirror([[1.006,.91,z],[1.009,.91,z+.016],[.98,.36,z+.016],[.98,.36,z]],k),'black',.006);}
  for(const z of [-.95,.20])put(mirror([[1.024,.90,z],[1.024,.90,z+.20],[1.024,.87,z+.20],[1.024,.87,z]],k),'chromeDark',.012);
  put(mirror([[.90,1.12,1.03],[1.16,1.15,1.04],[1.19,1.08,.90],[.94,1.055,.89]],k),'paint',.02);
 }
 const z=2.525,b=-2.565;
 put([[-.81,.76,z],[.81,.76,z],[.87,.41,z],[-.87,.41,z]],'black');
 put([[-.57,.77,z+.012],[.57,.77,z+.012],[.48,.47,z+.026],[-.48,.47,z+.026]],'grille',.007);
 for(let i=0;i<15;i++){const x=-.52+i*1.04/14;put([[x,.75,z+.035],[x+.013,.75,z+.035],[x+.013,.49,z+.035],[x,.49,z+.035]],'chromeDark',.01);}
 put([[-.91,.40,z-.01],[.91,.40,z-.01],[.81,.27,z-.06],[-.81,.27,z-.06]],'paint');
 for(let j=0;j<16;j++){
  const a=-1+j/8,d=-1+(j+1)/8,curve=v=>b+.095*v*v;
  for(const [hi,lo,ww,mat] of [[.88,.72,.83,'shoulder'],[.72,.49,.86,'belt'],[.49,.37,.88,'lowerPaint']])put([[a*ww,hi,curve(a)],[d*ww,hi,curve(d)],[d*ww,lo,curve(d)+.015],[a*ww,lo,curve(a)+.015]],mat);
 }
 put([[-.40,.75,b-.026],[.40,.75,b-.026],[.35,.70,b-.029],[-.35,.70,b-.029]],'trim',.012);
 put([[-.75,.42,b-.01],[.75,.42,b-.01],[.72,.29,b],[-.72,.29,b]],'black');
 put([[-.35,.68,b-.017],[.35,.68,b-.017],[.35,.48,b-.017],[-.35,.48,b-.017]],'plate',.008);
 put([[-.30,.60,z+.046],[.30,.60,z+.046],[.30,.45,z+.046],[-.30,.45,z+.046]],'plate',.012);
 for(const k of [-1,1]){
  const lamp=mirror([[.52,.78,z+.016],[.89,.80,z-.052],[.97,.73,z-.15],[.83,.61,z-.07],[.57,.65,z+.02]],k);put(lamp,'lightHousing',.022);
  const ribbon=mirror([[.54,.76,z+.035],[.85,.77,z-.022],[.92,.72,z-.09],[.82,.66,z-.038],[.59,.69,z+.037],[.63,.71,z+.043],[.81,.70,z-.02],[.87,.73,z-.05],[.83,.746,z-.012]],k);put(ribbon,'whiteLamp',.032);
  for(const x of [.65,.79]){const r=.045;put(Array.from({length:18},(_,i)=>{const a=i*Math.PI/9;return [k*(x+r*Math.cos(a)),.718+r*Math.sin(a),z+.047-(x-.60)*.15];}),'whiteLamp',.038);}
  const tail=mirror([[.45,.79,b-.03],[.73,.97,b+.022],[.88,.91,b+.063],[.99,.68,b+.072],[.82,.62,b+.04],[.51,.65,b-.02]],k);put(tail,'redHousing',.033);
  for(let i=0;i<3;i++){const y=.67+i*.071,z0=b-.055;const a=.50+i*.055,d=.94-i*.04;
   put(mirror([[a,y,z0],[d,y+.017,b+.019],[d-.017,y+.053,b+.022],[d-.047,y+.032,b+.012],[a+.014,y+.024,z0]],k),'redLamp',.050);
   put(mirror([[a+.018,y+.008,z0-.003],[d-.035,y+.023,b+.013],[d-.044,y+.035,b+.016],[a+.024,y+.016,z0-.003]],k),'redCore',.054);
  }
 }
 put([[-.54,1.15,-1.69],[.54,1.15,-1.69],[.54,1.17,-1.69],[-.54,1.17,-1.69]],'redLamp',.030);
 midnightLyricsMesh=faces;return faces;
}
const midnightWheelCache=new Map();
function midnightLyricsWheels(t){
 const f=[],add=(v,m,bias=0)=>f.push({v,m,bias});
 for(const k of [-1,1])for(const z of [-1.58,1.54]){
  const p=(x,r,a)=>[k*.89+x,.44+Math.sin(a)*r,z+Math.cos(a)*r],n=32,a0=k*.19,key=k+':'+z;
  let fixed=midnightWheelCache.get(key);
  if(!fixed){const start=f.length;
  for(let i=0;i<n;i++){const a=i*Math.PI*2/n,b=(i+1)*Math.PI*2/n;add([p(-k*.11,.44,a),p(a0,.44,a),p(a0,.44,b),p(-k*.11,.44,b)],'tire');add([p(a0,.44,a),p(a0,.44,b),p(a0+k*.009,.29,b),p(a0+k*.009,.29,a)],'tireSide',.002);add([p(a0+k*.013,.29,a),p(a0+k*.013,.29,b),p(a0+k*.013,0,b)],'rim',.004);}
  fixed=f.slice(start);midnightWheelCache.set(key,fixed);
  }else f.push(...fixed);
  for(let i=0;i<7;i++){const a=t*10.3+i*Math.PI*2/7;add([p(a0+k*.016,.07,a-.18),p(a0+k*.016,.27,a-.07),p(a0+k*.016,.27,a+.07),p(a0+k*.016,.07,a+.18)],'spoke',.006);}
 }return f;
}
function midnightLyricsProjector(cam){
 const sy=Math.sin(cam.yaw),cy=Math.cos(cam.yaw),sp=Math.sin(cam.pitch),cp=Math.cos(cam.pitch),roll=cam.roll||0,cr=Math.cos(roll),sr=Math.sin(roll);
 return p=>{const [x,y,z]=p,yy=y-.73,d=x*sy+z*cy,depth=8.8-d*cp-yy*sp;
 if(depth<=.4)return null;const px=(z*sy-x*cy)/depth,py=-(yy*cp-d*sp)/depth;return [px*cr-py*sr,px*sr+py*cr,depth];};
}
export function midnightLyricsProject(cam,p){return midnightLyricsProjector(cam)(p);}
function midnightLyricsPolygon(c,points,fill){
 if(points.some(p=>!p)||points.length<3)return;c.beginPath();c.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)c.lineTo(points[i][0],points[i][1]);c.closePath();c.fillStyle=fill;c.fill();
}
function midnightLyricsCarGeometry(l,t){
 const cam=l.c,mesh=midnightLyricsBody(),projectRaw=midnightLyricsProjector(cam),q=mesh.flatMap(f=>f.v).map(projectRaw),xs=q.map(p=>p[0]),ys=q.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
 const compact=l.w/l.h<1.3,close=['detail','window','interior'].includes(cam.mode),size=Math.min(l.w*(compact&&!close?Math.min(.9,cam.size*1.35):cam.size),l.h*(close?.91:cam.mode==='side'?.26:.87)*(maxX-minX)/(maxY-minY)),scale=size/(maxX-minX);
 const cx=l.w*(compact&&!close?.5:cam.cx),floor=l.h*cam.bottom,ox=cx-(minX+maxX)*scale/2,oy=floor-maxY*scale;
 const project=p=>{const a=projectRaw(p);return a?[ox+a[0]*scale,oy+a[1]*scale,a[2]]:null;};
 return {project,cx,floor,scale,close};
}
function midnightLyricsDrawCar(c,l,g,t,m){
 const {u,c:cam}=l,faces=midnightLyricsBody().concat(midnightLyricsWheels(t)).map(f=>({m:f.m,p:f.v.map(g.project),bias:f.bias})).filter(f=>f.p.every(Boolean));
 for(const f of faces)f.depth=f.p.reduce((a,v)=>a+v[2],0)/f.p.length-f.bias;
 faces.sort((a,b)=>b.depth-a.depth);
 const y=g.floor-u*.65,b=g.floor,metal=grad(c,0,y,0,b,[[0,'#030405'],[.22,'#101214'],[.35,'#030405'],[.41,'#26292c'],[.45,'#08090b'],[.68,'#020304'],[.82,'#101113'],[1,'#010203']]),top=grad(c,0,y,0,b,[[0,'#07080a'],[.24,'#15171a'],[.32,'#373a3f'],[.38,'#0a0b0c'],[.65,'#030405'],[1,'#070809']]);
 const materials={paint:metal,belt:grad(c,0,y,0,b,[[0,'#080a0d'],[.23,'#121619'],[.42,'#303439'],[.51,'#080b0d'],[.76,'#101215'],[1,'#020305']]),lowerPaint:grad(c,0,y,0,b,[[0,'#050608'],[.47,'#0d0e10'],[.67,'#25272a'],[.76,'#090a0d'],[1,'#030406']]),trim:'#7c8185',redCore:'#ffbb59',shoulder:top,hood:top,roof:top,glass:grad(c,0,y,0,b,[[0,'#090b10'],[.25,'#191c23'],[.34,'#030508'],[.76,'#010203'],[1,'#090a0d']]),frame:'#13151a',rocker:'#030406',pin:'#171a1d',black:'#010203',chromeDark:'#45464a',grille:'#08090a',plate:'#171819',tire:'#090a0b',tireSide:'#151619',rim:'#0b0c0e',spoke:'#34373b',lightHousing:'#353b40',whiteLamp:'#fbfcff',redHousing:'#3b0a06',redLamp:'#ff3c12'};
 for(const f of faces)midnightLyricsPolygon(c,f.p,materials[f.m]||'#090a0b');
 // Reflected streetlights constrained to the body silhouette, not a rectangular overlay.
 c.save();c.globalCompositeOperation='source-atop';
 const k=(.5+.5*Math.sin(t*2.7));
 for(const [px,py,rx,ry,rgb,a] of [[-.47,.35,.075,.22,'235,242,255',.32], [.44,.33,.08,.19,'202,218,248',.42], [.05,.18,.20,.052,'219,223,227',.24],[-.36,.59,.12,.036,'255,153,81',.16]]){
  nightDriveGlow(c,g.cx+px*l.w*.52+(k-.5)*u*.028,g.floor-u*py,u*rx,u*ry,rgb,a);
 }
 c.restore();
 // Highlights and plate use the same perspective as the visible end of the car.
 const front=Math.cos(cam.yaw)>.35,rear=Math.cos(cam.yaw)<-.35;
 if(front||rear){for(const k of [-1,1]){const p=g.project([k*.75,.75,front?2.59:-2.59]);if(!p)continue;c.save();c.globalCompositeOperation='screen';nightDriveGlow(c,p[0],p[1],u*(front?.047:.055),u*(front?.029:.042),front?'218,231,255':'255,65,17',front?.82:.92);nightDriveGlow(c,p[0],p[1],u*.018,u*.017,front?'255,255,255':'255,179,63',.77);c.restore();}}
 if((front||rear)&&!g.close&&m.artist){
  const z=front?2.59:-2.61,a=g.project([-.29,.57,z]),b=g.project([.29,.57,z]);
  if(a&&b){const left=a[0]<b[0]?a:b,right=a[0]<b[0]?b:a,x=(left[0]+right[0])/2,y=(left[1]+right[1])/2,w=Math.hypot(right[0]-left[0],right[1]-left[1]);
   if(w>2){c.save();c.translate(x,y);c.rotate(Math.atan2(right[1]-left[1],right[0]-left[0]));sceneCaption(c,String(m.artist),{x:0,y:0,w:w*.94,h:w*.25,size:w*.15,safeInk:true},[{font:'"Segoe UI",Arial,sans-serif',weight:'500',color:'#e0e0dd'}]);c.restore();}
  }
 }
}
function midnightLyricsStreetTile(c){
 return stageTexture(c,'midnight-lyrics-wall-v1',768,384,(d,i,x,y)=>{
  const n=stageNoise(x*18,y*18,2711),f=stageNoise(x*124,y*76,2712),row=Math.floor(y*31),bx=((x*38+(row%2)*.5)%1),by=(y*31)%1,mortar=bx<.035||by<.045;
  const v=clamp(25+20*n+11*f-(mortar?8:0),0,255);d[i]=v+5;d[i+1]=v+1;d[i+2]=v-2;d[i+3]=255;
 });
}

function midnightLyricsSign(c,x,y,w,h,id){
 if(w<=0||h<=0)return;
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.fillStyle=id%2?'#aa4d20':'#163caa';c.fillRect(x,y,w,h);
 for(let j=0;j<13;j++){const xx=x+w*stageHash(id,j,2777),yy=y+h*stageHash(j,id,2778),ww=w*(.20+.66*stageHash(j,4,2779));c.fillStyle=['#f6b24e','#df5935','#4d88f1','#e2d8ad'][j%4];c.fillRect(xx,yy,ww,h*.038);}
 c.restore();
}
function midnightLyricsCabin(c,l,t,tex){
 const {w,h,u,c:cam}=l,window=cam.mode==='window';
 c.fillStyle=grad(c,0,0,w,h,[[0,'#15130f'],[.58,'#211b17'],[1,'#07090c']]);c.fillRect(0,0,w,h);
 const shift=t*w*.48,bw=w*.42;
 for(let j=-1;j<5;j++){const x=j*bw-shift%bw,id=j+Math.floor(shift/bw);c.save();c.globalAlpha=window?.42:.19;c.drawImage(tex,x,0,bw,h*.78);c.restore();
  for(let k=0;k<2;k++){const xx=x+bw*(.19+k*.42),yy=h*.16;nightDriveGlow(c,xx,yy,w*.065,h*.21,'74,86,102',window?.24:.10);c.fillStyle=window?'#12171b':'#0d1015';c.fillRect(xx,yy,bw*.19,h*.36);}
  if(id%2===0)nightDriveGlow(c,x+bw*.40,h*.46,w*.24,h*.15,'166,100,55',window?.28:.14);
 }
 // Actual viewpoint inside cabin: black A-pillar, roof, door top, glass and right mirror.
 c.fillStyle='#07090c';c.beginPath();c.moveTo(0,0);c.lineTo(w*.73,0);c.lineTo(w,h*.30);c.lineTo(w,h*.48);c.lineTo(w*.62,h*.05);c.lineTo(w*.10,h*.05);c.lineTo(w*.17,h*.73);c.lineTo(w*.10,h);c.lineTo(0,h);c.closePath();c.fill();
 c.fillStyle=grad(c,0,h*.72,0,h,[[0,'#212226'],[.13,'#08090c'],[.38,'#16181b'],[1,'#050609']]);c.beginPath();c.moveTo(0,h*.73);c.bezierCurveTo(w*.30,h*.74,w*.72,h*.68,w,h*.73);c.lineTo(w,h);c.lineTo(0,h);c.closePath();c.fill();
 line(c,[[w*.12,h*.759],[w*.72,h*.739],[w,h*.765]],'#5b5b5938',u*.004);
 const mx=w*.87,my=h*.59,rx=w*.13,ry=h*.15;
 c.save();c.translate(mx,my);c.rotate(-.19);c.beginPath();c.ellipse(0,0,rx,ry,0,0,Math.PI*2);c.fillStyle='#040509';c.fill();c.clip();c.fillStyle=grad(c,-rx,-ry,rx,ry,[[0,'#171a1f'],[.52,'#292a2e'],[.79,'#b1b5b8'],[1,'#44474b']]);c.fillRect(-rx,-ry,rx*2,ry*2);nightDriveGlow(c,rx*.65,ry*.41,rx*.65,ry*.55,'241,243,245',.62);c.restore();
 c.fillStyle=grad(c,0,0,w,0,[[0,'#00000025'],[.25,'#00000000'],[.84,'#00000020'],[1,'#00000060']]);c.fillRect(0,0,w,h);
}

const midnightRoofSeeds=Array.from({length:220},(_,i)=>[stageHash(i,2,2722),stageHash(i,3,2723),stageHash(i,4,2724)]);
function midnightLyricsCity(c,l,t){
 const {w,h,u,c:cam}=l,side=cam.mode==='side',detail=['detail','window','interior'].includes(cam.mode),hz=h*(side?.65:.47);
 c.fillStyle=grad(c,0,0,0,h,[[0,'#09090c'],[.45,'#171719'],[.68,'#101113'],[1,'#08090b']]);c.fillRect(0,0,w,h);
 const tex=midnightLyricsStreetTile(c);
 if(detail){
  const isRoof=cam.mode==='detail';
  if(!isRoof){midnightLyricsCabin(c,l,t,tex);return;}
  c.fillStyle=grad(c,0,0,w,h,[[0,'#16161b'],[.38,'#25272c'],[.57,'#101115'],[1,'#07080b']]);c.fillRect(0,0,w,h);
  c.save();c.globalAlpha=.26;c.drawImage(tex,w*.27,0,w*.58,h);c.restore();
  for(let i=0;i<220;i++){const [rx,ry,a]=midnightRoofSeeds[i],x=w*(.18+.43*rx),y=((ry*h+t*u*(.78+a))%h+h)%h;line(c,[[x,y],[x+u*.002,y+u*(.025+.18*a)]],'rgba(166,178,199,'+(.012+.075*a)+')',Math.max(.5,u*.0015));}
  c.save();c.globalCompositeOperation='screen';nightDriveGlow(c,w*.15,h*.50,u*.10,u*.29,'255,49,8',.46*(.66+.34*Math.sin(t*2.5)**2));nightDriveGlow(c,w*.46,h*.74,u*.073,u*.39,'191,203,217',.31);nightDriveGlow(c,w*.46,h*.79,u*.024,u*.20,'247,250,255',.35);c.restore();return;
 }
 const lamps=[];
 if(side){
  const bw=w*.34,travel=t*w*.20,start=Math.floor(travel/bw)-2,offset=travel%bw;
  for(let j=0;j<6;j++){
   const id=start+j,x=(j-1)*bw-offset,seed=id+900,wall=stageHash(seed,1,2716),bh=h*(.59+.15*wall);
   c.drawImage(tex,x,hz-bh,bw+1,bh);c.fillStyle='rgba(32,26,23,'+(.20+.28*wall)+')';c.fillRect(x,hz-bh,bw,bh);
   for(let r=0;r<3;r++)for(let k=0;k<5;k++){const xx=x+bw*(.09+k*.185),yy=hz-bh*(.90-r*.26),ww=bw*.095,hh=bh*.17;
    c.fillStyle='#171719';c.fillRect(xx-2,yy-2,ww+4,hh+4);c.fillStyle=stageHash(seed*31+k,r,2717)>.88?'#51463a':'#090e15';c.fillRect(xx,yy,ww,hh);line(c,[[xx+ww/2,yy],[xx+ww/2,yy+hh]],'#4c4e52',Math.max(.5,u*.0016));line(c,[[xx,yy+hh],[xx+ww,yy+hh]],'#a2a3a0',u*.0017);}
   if(id%2===0){const sx=x+bw*.11,sy=hz-bh*.23;c.fillStyle='#241911';c.fillRect(sx,sy,bw*.72,bh*.19);c.fillStyle=id%4?'#d17b34':'#24529c';c.fillRect(sx,sy,bw*.72,bh*.026);lamps.push({x:sx+bw*.31,y:sy,rgb:id%4?'235,113,34':'49,99,255',power:.65});}
   // Recessed masonry joints, lintels, plinth and commercial frontage.
   for(let k=0;k<5;k++){const yy=hz-bh*(.03+k*.208);line(c,[[x,yy],[x+bw,yy]],'#4b4540',u*.003);line(c,[[x,yy+u*.003],[x+bw,yy+u*.003]],'#191719',u*.002);}
   const shopX=x+bw*.08,shopY=hz-bh*.22;c.fillStyle='#080b0f';c.fillRect(shopX,shopY,bw*.29,bh*.20);c.fillStyle='#3b3733';c.fillRect(shopX,shopY,bw*.29,bh*.023);
   if(id%2===0){const vx=x+bw*.12,vy=hz-bh*.45;midnightLyricsSign(c,vx,vy,bw*.08,bh*.24,id);lamps.push({x:vx+bw*.04,y:vy+bh*.12,rgb:'255,132,47',power:.95});}
   const lx=x+bw*.84,ly=h*.08;line(c,[[lx,hz],[lx,ly],[lx+bw*.08,ly]],'#202226',u*.006);lamps.push({x:lx+bw*.08,y:ly,rgb:'255,239,213',power:.82});
  }
 }else{
  const vp=w*(cam.mode==='rear'?.65:.37),scale=u*1.12,project=(x,z,y=0)=>[vp+x*scale/z,hz+(1.65-y)*scale/z];
  for(const k of [-1,1]){
   for(let j=13;j>=0;j--){const travel=t*3.8,unit=2.3,id=j+Math.floor(travel/unit),z=2.5+j*unit-(travel%unit),zz=z+unit;if(z<.8)continue;const x=k*4.25,bh=5.6+3.1*stageHash(id,k,2741),a=project(x,z),b=project(x,zz),p=project(x,z,bh),q=project(x,zz,bh);
    midnightLyricsPolygon(c,[a,b,q,p],id%3===0?'#433025':id%3===1?'#272526':'#302b29');
    for(let r=0;r<3;r++)for(let i=0;i<2;i++){const Z=z+.28+i*.96,Y=1.35+r*1.68;const win=[project(x-k*.01,Z,Y),project(x-k*.01,Z+.59,Y),project(x-k*.01,Z+.59,Y+1.04),project(x-k*.01,Z,Y+1.04)];midnightLyricsPolygon(c,win,'#090c11');line(c,[win[0],win[1]],'#5a5a58',Math.max(.55,scale/z*.008));}
    for(const Y of [.13,1.12,3.05,4.96]){line(c,[project(x-k*.025,z,Y),project(x-k*.025,zz,Y)],'#5b4c42',Math.max(.55,scale/z*.024));}
    for(let col=0;col<2;col++){const Z=z+.2+col*1.13;const frame=[project(x-k*.025,Z,.05),project(x-k*.025,Z+.81,.05),project(x-k*.025,Z+.81,1.21),project(x-k*.025,Z,1.21)];midnightLyricsPolygon(c,frame,col?'#0b1017':'#211a16');line(c,[frame[0],frame[3],frame[2]],'#685c51',Math.max(.6,scale/z*.018));}
    if(id%3===0){const a=project(x-k*.045,z+.4,2.35),b=project(x-k*.045,z+1.7,2.35),q=project(x-k*.045,z+1.7,2.7),p=project(x-k*.045,z+.4,2.7),rgb=k<0?'255,110,36':'60,111,255';midnightLyricsPolygon(c,[a,b,q,p],k<0?'#a94519':'#244b91');lamps.push({x:(a[0]+b[0])/2,y:a[1],rgb,power:clamp(7/z),sign:true});const lo=project(x-k*.09,z+.40,1.35),hi=project(x-k*.09,z+.40,3.4);midnightLyricsSign(c,Math.min(lo[0],hi[0])-scale/z*.07,hi[1],Math.max(2,scale/z*.14),Math.max(2,lo[1]-hi[1]),id);}
    if(id%2===0){const p=project(k*3.3,z,0),q=project(k*3.3,z,4.4),r=project(k*2.9,z,4.45);line(c,[p,q,r],'#3b3937',Math.max(.6,scale/z*.022));lamps.push({x:r[0],y:r[1],rgb:'255,221,178',power:clamp(7/z)});}
   }
  }
  // Curbs are drawn after road fill, so they remain visible.
 }
 c.fillStyle=grad(c,0,hz,0,h,[[0,'#242426'],[.22,'#171819'],[.8,'#0b0c0e'],[1,'#0a0b0c']]);c.fillRect(0,hz,w,h-hz);
 const asphalt=stageTexture(c,'midnight-lyrics-road-v1',512,256,(d,i,x,y)=>{const v=clamp(12+16*stageNoise(x*75,y*66,2761)+19*stageHash(Math.floor(x*512),Math.floor(y*256),2762),0,255);d[i]=v;d[i+1]=v;d[i+2]=v+1;d[i+3]=255;});
 c.save();c.globalAlpha=.33;c.drawImage(asphalt,0,hz,w,h-hz);c.restore();
 if(side){for(let i=0;i<4;i++){const y=hz+(h-hz)*(.04+i*.22);line(c,[[0,y],[w,y]],i===0?'#62605e':'#26282b',u*.003);}}
 else{const vp=w*(cam.mode==='rear'?.65:.37);for(const [k,color,wd] of [[-1,'#706f6b',.005],[1,'#a19b91',.007]]){const far=[vp+k*w*.024,hz],near=[vp+k*w*.70,h];line(c,[far,near],color,u*wd);line(c,[[far[0]+k*u*.01,far[1]],[near[0]+k*u*.045,near[1]]],'#242329',u*.012);}
  for(let i=0;i<18;i++){const z=1.3+i*2.1-(t*4%2.1);if(z<=.5)continue;const y=hz+u*1.65/z;if(y<h)line(c,[[vp-u*.035/z,y],[vp+u*.035/z,y+u*.25/z]],'#9b96902d',Math.max(.6,u*.008/z));}
 }
 for(const a of lamps){
  if(a.x<-w*.1||a.x>w*1.1)continue;const p=a.power; c.save();c.globalCompositeOperation='screen';nightDriveGlow(c,a.x,a.y,u*.082,u*.105,a.rgb,p*.46);nightDriveGlow(c,a.x,a.y,u*.023,u*.038,a.rgb,p*.82);nightDriveGlow(c,a.x,a.y,u*.009,u*.015,'255,244,227',p*.69);
  if(!side){const vx=a.x+(a.x-w*.5)*.18;for(let i=0;i<12;i++){const y=hz+(h-hz)*(.065+i*.080),j=stageNoise(i*.73+t*1.4,a.x/u,2763)-.5;nightDriveGlow(c,vx+j*u*.12,y,u*(.014+i*.006),u*.039,a.rgb,p*(.48-i*.029));if(i%3===0)nightDriveGlow(c,vx+j*u*.07,y,u*.015,u*.035,a.rgb,p*.45);}}c.restore();
 }
}

// Midnight lyrics: original generated photographic layers, no source frames.
const midnightArtRects=Object.freeze({side:[0,0,224,144],rear:[224,0,224,144],front:[0,144,224,144],top:[224,144,224,144],wheel:[0,288,112,96],headlight:[112,288,112,96],taillight:[224,288,112,96],cabin:[336,288,112,96],road:[0,384,112,96],shop0:[112,384,112,96],shop1:[224,384,112,96],shop2:[336,384,112,96],pole:[0,480,38,96],lantern:[38,480,37,96],signal:[75,480,37,96],peopleA:[112,480,56,96],peopleB:[168,480,56,96],treeA:[224,480,56,96],treeB:[280,480,56,96],sky:[336,480,112,96]});
export function midnightArtRect(key){return midnightArtRects[key]?.slice()||null;}
const midnightArtCache=new WeakMap();
function midnightArtTile(c,art,key){
 const rect=midnightArtRect(key);if(!rect||!recoveryAtlasSize(art,448,576))return null;
 let cache=midnightArtCache.get(art);if(!cache){cache=new Map();midnightArtCache.set(art,cache);}if(cache.has(key))return cache.get(key);
 const [x,y,sw,sh]=recoveryAtlasRect(art,448,576,rect),w=Math.max(1,Math.round(sw)),h=Math.max(1,Math.round(sh)),tile=stageCanvas(c,w,h),ctx=tile.getContext('2d');ctx.drawImage(art,x,y,sw,sh,0,0,w,h);
 if(!/^(road|shop[012]|sky)$/.test(key)){
  const pixels=ctx.getImageData(0,0,w,h),d=pixels.data,tree=key.startsWith('tree'),low=tree?70:key==='signal'?80:24,high=tree?125:key==='signal'?135:82;
  for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2],excess=g-Math.max(r,b);if(g>(tree?155:75)&&excess>low){const a=1-clamp((excess-low)/(high-low));d[i+3]=Math.round(d[i+3]*a);if(a<.98)d[i+1]=Math.min(g,Math.max(r,b)+12);}}
  ctx.putImageData(pixels,0,0);
 }cache.set(key,tile);return tile;
}
export function midnightArtPose(t){
 const time=Number.isFinite(t)?t:0,travel=13.4*time+.20*Math.sin(time*1.45),bounce=.68*Math.sin(time*12.1)+.32*Math.sin(time*19.7+.4);
 return {travel,bounce,roll:.012*Math.sin(time*2.2),wheels:Array.from({length:4},(_,i)=>({angle:travel/.36*(1+(i%2?.002:-.002)),bounce:.70*Math.sin(time*12.1+i*.92)+.30*Math.sin(time*19.7+i*.57)}))};
}
export function midnightArtLayout(l,t){
 const {w,h,u,c:cam}=l,p=midnightArtPose(t),mode=cam.mode,compact=w/h<1.3,close=['detail','window','interior'].includes(mode);
 if(mode==='detail'){const len=Math.min(h*.83,w*(compact?.94:.69)),ch=len*.456,cx=w*(compact?.70:.81),cy=h*.51+.011*h*Math.sin(cam.phase*1.1);return {mode,close,cx,cy,w:len,h:ch,floor:cy+len*.5,angle:Math.PI/2+p.roll,wheels:[],lights:[],pose:p};}
 const ratio=mode==='side'?.273:mode==='rear'?.447:.433,bw=Math.min(w*(compact?.91:cam.size),h*(mode==='side'?.25:.57)/ratio),bh=bw*ratio;
 const cx=w*(compact?.50:cam.cx)+u*.008*Math.sin(cam.phase*1.8),floor=h*cam.bottom+u*.0025*p.bounce,cy=floor-bh/2;
 const xs=mode==='side'?[[.17,.80,1],[.84,.80,1]]:mode==='rear'?[[.71,.77,.67],[.96,.64,.36]]:[[.64,.77,.67],[.94,.65,.38]];
 const wheels=xs.map(([x,y,s],i)=>({x:(x-.5)*bw,y:(y-.5)*bh+p.wheels[i].bounce*u*.0015,r:bh*(mode==='side'?.31:.32)*s,aspect:mode==='side'?1:.66,angle:p.wheels[i].angle}));
 const lights=mode==='rear'?[[.18,.37],[.46,.36]]:mode==='front'?[[.13,.35],[.58,.36]]:mode==='side'?[[.97,.52],[.04,.48]]:[];
 return {mode,close,cx,cy,w:bw,h:bh,floor,angle:cam.roll*.35+p.roll,wheels,lights,pose:p};
}
function midnightArtDraw(c,tile,x,y,w,h,flip=false){
 if(!tile||w<=0||h<=0)return;if(flip){c.save();c.translate(x+w,y);c.scale(-1,1);c.drawImage(tile,0,0,w,h);c.restore();}else c.drawImage(tile,x,y,w,h);
}
function midnightArtVehicle(c,l,g,t,m,art){
 const {mode,w:W,h:H,cx,cy,angle,wheels,lights}=g,top=mode==='detail',body=midnightArtTile(c,art,top?'top':mode);if(!body)return;
 c.save();c.translate(cx,cy);c.rotate(angle);c.drawImage(body,-W/2,-H/2,W,H);
 const wheel=midnightArtTile(c,art,'wheel');if(wheel)for(const q of wheels){c.save();c.translate(q.x,q.y);c.scale(q.aspect,1);c.rotate(q.angle);c.beginPath();c.ellipse(0,0,q.r,q.r,0,0,Math.PI*2);c.clip();c.drawImage(wheel,-q.r,-q.r,q.r*2,q.r*2);c.restore();}
 if(!top){
  const rear=mode==='rear',front=mode==='front';
  for(let i=0;i<lights.length;i++){const [x,y]=lights[i],red=rear||(mode==='side'&&i===1),xx=(x-.5)*W,yy=(y-.5)*H,optic=midnightArtTile(c,art,red?'taillight':'headlight');
   if((rear||front)&&optic){const ow=W*(rear?.18:.15),oh=H*.20;c.save();c.globalAlpha=.78;midnightArtDraw(c,optic,xx-ow/2,yy-oh/2,ow,oh,i===1);c.restore();}
   c.save();c.globalCompositeOperation='screen';nightDriveGlow(c,xx,yy,W*.059,H*.18,red?'255,45,14':'214,232,255',.69);nightDriveGlow(c,xx,yy,W*.023,H*.075,red?'255,130,42':'245,252,255',.64);c.restore();
  }
  if((rear||front)&&m.artist){const px=(rear?-.19:-.20)*W,py=H*(rear?.12:.25),pw=W*.29;c.save();c.fillStyle='#090b0d';c.fillRect(px-pw/2,py-H*.065,pw,H*.13);sceneCaption(c,String(m.artist),{x:px,y:py,w:pw*.94,h:H*.12,size:Math.min(H*.075,W*.030),safeInk:true},[{font:'"Segoe UI","DejaVu Sans",Arial,sans-serif',weight:'600',color:'#efefef'}]);c.restore();}
 }
 c.save();c.globalCompositeOperation='source-atop';const pulse=((g.pose.travel/6)%1+1)%1;
 nightDriveGlow(c,(pulse-.5)*W,-H*.19,W*.14,H*.31,'215,227,240',.25);nightDriveGlow(c,(pulse-.8)*W,H*.14,W*.13,H*.13,'255,148,77',.16);c.restore();c.restore();
}
const midnightSignNames=['LUMEN','NOCT','ATELIER','ORBIT','VANTA','NOVA','AFTER HOURS','ECHO','MIRA','SABLE','STUDIO','NIGHT MARKET'];
function midnightArtSign(c,x,y,w,h,id){
 if(w<9||h<4)return;const seed=Math.abs(id),rgb=seed%3===0?'#e67632':seed%3===1?'#d12a65':'#528bda';
 c.fillStyle='#111218';c.fillRect(x,y,w,h);c.strokeStyle=rgb;c.lineWidth=Math.max(.6,h*.07);c.strokeRect(x,y,w,h);
 c.fillStyle=rgb;c.textAlign='center';c.textBaseline='middle';c.font='600 '+Math.max(3,h*.55)+'px "Segoe UI",sans-serif';c.fillText(midnightSignNames[seed%midnightSignNames.length],x+w/2,y+h/2,w*.92);
}
function midnightArtFacade(c,art,id,x,y,w,h){
 if(w<=0||h<=0)return;const seed=Math.abs(id),tile=midnightArtTile(c,art,'shop'+seed%3);if(!tile)return;
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();const overscan=w*(1+.18*stageHash(seed,5,2891));
 midnightArtDraw(c,tile,x-(overscan-w)*.5,y,overscan,h,seed%2===0);c.fillStyle='rgba(8,10,15,'+(.10+.22*stageHash(seed,2,2892))+')';c.fillRect(x,y,w,h);
 c.fillStyle=seed%2?'#2a2725':'#343235';c.fillRect(x,y,w*.015,h);c.fillRect(x+w*.985,y,w*.015,h);
 if(seed%3!==1)midnightArtSign(c,x+w*.18,y+h*.58,w*.64,h*.075,id);c.restore();
}
function midnightArtLateral(c,l,t,art){
 const {w,h,u}=l,hz=h*.65,shift=midnightArtPose(t).travel*u*.025,bw=w*.37,start=Math.floor(shift/bw),off=((shift%bw)+bw)%bw;
 midnightArtDraw(c,midnightArtTile(c,art,'sky'),0,0,w,hz);
 for(let i=-1;i<=3;i++){const id=start+i,x=i*bw-off,bh=h*(.60+.21*stageHash(id,3,2893));midnightArtFacade(c,art,id,x,hz-bh,bw+1,bh);
  const pole=midnightArtTile(c,art,id%3===0?'signal':id%2?'pole':'lantern'),lx=x+bw*.82,ph=h*(.55+.08*stageHash(id,8,2896));midnightArtDraw(c,pole,lx-ph*.12,hz-ph,ph*.25,ph);
  if(id%2===0)midnightArtDraw(c,midnightArtTile(c,art,id%4?'peopleA':'peopleB'),x+bw*.28,hz-h*.20,h*.13,h*.20,id%4===0);
  if(id%4===1)midnightArtDraw(c,midnightArtTile(c,art,'treeA'),x+bw*.04,hz-h*.43,h*.27,h*.43);
  c.save();c.globalCompositeOperation='screen';nightDriveGlow(c,lx,hz-ph*.91,u*.038,u*.075,'255,192,117',.42);c.restore();
 }
 c.fillStyle='#17191c';c.fillRect(0,hz,w,h-hz);const road=midnightArtTile(c,art,'road');if(road){const rw=w*.85,rx=((shift*1.4%rw)+rw)%rw;c.save();c.globalAlpha=.54;for(let j=-1;j<=2;j++)c.drawImage(road,j*rw-rx,hz,rw,h-hz);c.restore();}
 c.fillStyle='#66615a';c.fillRect(0,hz,w,u*.006);for(let i=0;i<3;i++)line(c,[[0,hz+(h-hz)*(.18+i*.26)],[w,hz+(h-hz)*(.18+i*.26)]],'#343435',u*.003);
}
function midnightArtCabin(c,l,t,art){
 const {w,h}=l;midnightArtLateral(c,l,t,art);midnightArtDraw(c,midnightArtTile(c,art,'cabin'),0,0,w,h,true);
 const mx=w*.75,my=h*.40,rx=w*.145,ry=h*.105,shift=midnightArtPose(t).travel*.085;
 c.save();c.translate(mx,my);c.rotate(.075);c.beginPath();c.ellipse(0,0,rx,ry,0,0,Math.PI*2);c.fillStyle='#06080b';c.fill();c.clip();
 const f=((shift%1)+1)%1,id=Math.floor(shift);midnightArtDraw(c,midnightArtTile(c,art,'shop'+Math.abs(id)%3),-rx+2*rx*f,-ry,2*rx,2*ry,true);midnightArtDraw(c,midnightArtTile(c,art,'shop'+Math.abs(id+1)%3),-3*rx+2*rx*f,-ry,2*rx,2*ry,true);
 c.fillStyle='#09101955';c.fillRect(-rx,-ry,2*rx,2*ry);nightDriveGlow(c,rx*.56,ry*.24,rx*.46,ry*.6,'232,239,255',.29);c.restore();
 c.fillStyle=grad(c,0,0,w,h,[[0,'#00000042'],[.48,'#00000000'],[1,'#0000005c']]);c.fillRect(0,0,w,h);
}
function midnightArtOverhead(c,l,t,art){
 const {w,h,u}=l,travel=midnightArtPose(t).travel,road=midnightArtTile(c,art,'road'),dy=((travel*u*.13)%h+h)%h;
 c.fillStyle='#0b0d10';c.fillRect(0,0,w,h);if(road){c.save();c.globalAlpha=.61;for(let i=-1;i<=1;i++)c.drawImage(road,0,i*h+dy,w,h);c.restore();}c.fillStyle='#090c11aa';c.fillRect(0,0,w,h);
 for(let i=-1;i<=4;i++){const span=h*.33,y=i*span+((travel*u*.16)%span+span)%span;c.fillStyle='#b5b6b374';c.fillRect(w*.46,y,u*.012,span*.50);}
 const shift=((travel*.20)%1+1)%1;c.save();c.globalCompositeOperation='screen';nightDriveGlow(c,w*.15,h*(.2+.6*shift),u*.10,u*.25,'255,55,13',.65);nightDriveGlow(c,w*.48,h*(.9-.7*shift),u*.04,u*.23,'226,234,249',.38);c.restore();
}
function midnightArtPerspective(c,l,t,art){
 const {w,h,u,c:cam}=l,hz=h*.45,vp=w*(cam.mode==='rear'?.56:.43),travel=midnightArtPose(t).travel,unit=3.5;
 midnightArtDraw(c,midnightArtTile(c,art,'sky'),0,0,w,hz+h*.08);c.fillStyle='#121518';c.fillRect(0,hz,w,h-hz);
 const road=midnightArtTile(c,art,'road');if(road){c.save();c.globalAlpha=.70;for(let j=0;j<34;j++){const v=j/34,v1=(j+1)/34,y=hz+(h-hz)*v*v,y1=hz+(h-hz)*v1*v1,yy=((Math.floor(v*92+travel*3)%90)+90)%90;c.drawImage(road,0,yy,road.width,Math.min(4,road.height-yy),0,y,w,y1-y+.5);}c.restore();}
 const journey=travel*(cam.mode==='rear'?1:-1),idx=Math.floor(journey/unit),offset=journey-idx*unit,proj=(x,z,y=0)=>[vp+x*u*.91/z,hz+(1.75-y)*u*.91/z],lights=[];
 for(const k of [-1,1]){
  for(let j=17;j>=0;j--){const z=2.8+j*unit-offset;if(z<1.1)continue;const zz=z+unit,id=(idx+j)*2+(k===1?1:0),seed=Math.abs(id),bh=5.4+3.3*stageHash(seed,k,2897),x=k*4.0,a=proj(x,z),b=proj(x,zz),p=proj(x,z,bh),q=proj(x,zz,bh),minX=Math.min(a[0],b[0]),maxX=Math.max(a[0],b[0]),minY=Math.min(p[1],q[1]),maxY=Math.max(a[1],b[1]);
   if(maxX<0||minX>w||maxX-minX<.8)continue;
   c.save();c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.lineTo(q[0],q[1]);c.lineTo(p[0],p[1]);c.closePath();c.clip();midnightArtFacade(c,art,id,minX,minY,maxX-minX,maxY-minY);c.restore();
   const foot=proj(k*3.15,z),top=proj(k*3.15,z,4.4),ph=foot[1]-top[1];
   if(seed%2===0){midnightArtDraw(c,midnightArtTile(c,art,seed%6===0?'signal':seed%4?'pole':'lantern'),foot[0]-ph*.12,top[1],ph*.24,ph,k===1);lights.push({x:top[0],y:top[1]+ph*.1,foot:foot[1],power:clamp(6/z),rgb:seed%6===0?'255,73,20':'255,209,160'});}
   if(seed%3===0){const f=proj(k*3.75,z+.8),hh=u*1.75/z;midnightArtDraw(c,midnightArtTile(c,art,seed%2?'peopleA':'peopleB'),f[0]-hh*.36,f[1]-hh,hh*.72,hh,k===1);}
   if(seed%7===1){const f=proj(k*3.9,z+.5),hh=u*3.8/z;midnightArtDraw(c,midnightArtTile(c,art,seed%2?'treeA':'treeB'),f[0]-hh*.32,f[1]-hh,hh*.64,hh,k===1);}
  }
  const far=proj(k*3.05,60),near=proj(k*3.05,1.1);line(c,[far,near],'#c0b4a2',u*.004);line(c,[[far[0]+k*u*.009,far[1]],[near[0]+k*u*.024,near[1]]],'#383838',u*.013);
 }
 for(let i=0;i<18;i++){const z=1.8+i*2.5-((journey%2.5)+2.5)%2.5;if(z<1.1)continue;line(c,[proj(0,z),proj(0,z+.9)],'#d1c8b652',Math.max(.6,u*.009/z));}
 c.save();c.globalCompositeOperation='screen';for(const a of lights){if(a.x<-w*.1||a.x>w*1.1)continue;nightDriveGlow(c,a.x,a.y,u*.058,u*.088,a.rgb,a.power*.52);nightDriveGlow(c,a.x,a.y,u*.015,u*.027,'255,244,227',a.power*.76);const xx=a.x+(a.x-vp)*.17,yy=Math.min(h,a.foot+u*.025);nightDriveGlow(c,xx,yy,u*.028,u*.12,a.rgb,a.power*.45);nightDriveGlow(c,xx,yy+u*.045,u*.009,u*.075,a.rgb,a.power*.35);}c.restore();
}
function midnightArtCity(c,l,t,art){const mode=l.c.mode;if(mode==='window'||mode==='interior')midnightArtCabin(c,l,t,art);else if(mode==='detail')midnightArtOverhead(c,l,t,art);else if(mode==='side')midnightArtLateral(c,l,t,art);else midnightArtPerspective(c,l,t,art);}

let midnightLyricsCarLayer=null;
function midnightLyrics(c,w,h,s,t,m,img={}){
 const l=midnightLyricsLayout(w,h,t),art=img['midnight-lyrics-art.webp'],generated=recoveryAtlasSize(art,448,576),g=generated?midnightArtLayout(l,t):midnightLyricsCarGeometry(l,t),u=l.u,cam=l.c;
 if(generated)midnightArtCity(c,l,t,art);else midnightLyricsCity(c,l,t);
 // Render the sedan once, then use its exact alpha image for the wet-road reflection.
 const scale=Math.min(1,1280/w,900/h),sw=Math.ceil(w*scale),sh=Math.ceil(h*scale);
 if(!midnightLyricsCarLayer||midnightLyricsCarLayer.width!==sw||midnightLyricsCarLayer.height!==sh)midnightLyricsCarLayer=stageCanvas(c,sw,sh);
 const cc=midnightLyricsCarLayer.getContext('2d');cc.setTransform(scale,0,0,scale,0,0);cc.clearRect(0,0,w,h);const cabin=cam.mode==='window'||cam.mode==='interior';if(!cabin){if(generated)midnightArtVehicle(cc,l,g,t,m,art);else midnightLyricsDrawCar(cc,l,g,t,m);}
 if(!g.close){
  nightDriveGlow(c,g.cx,g.floor-u*.013,w*.30,u*.052,'0,0,0',.96);
  c.save();c.beginPath();c.rect(0,g.floor,w,h-g.floor);c.clip();
  const maxDepth=Math.min(h-g.floor,u*.25);
  for(let i=0;i<28;i++){const depth=i/28*maxDepth,dy=maxDepth/28+1,srcY=Math.max(0,(g.floor-depth*.96)*scale),srcH=Math.min(sh-srcY,Math.max(1,dy*scale));if(srcH<=0)continue;c.globalAlpha=.46*(1-i/28)**1.45;const dx=(stageNoise(i*.55,t*3.5,2771)-.5)*u*.019;c.drawImage(midnightLyricsCarLayer,0,srcY,sw,srcH,dx,g.floor+depth,w,dy);}
  c.restore();
  if(cam.mode==='rear'||cam.mode==='front'){for(const k of [-1,1]){const p=generated?[g.cx+(g.lights[k===-1?0:1][0]-.5)*g.w,g.floor]:g.project([k*.75,.03,cam.mode==='rear'?-2.5:2.5]);if(p){c.save();c.globalCompositeOperation='screen';nightDriveGlow(c,p[0],g.floor+u*.068,u*.068,u*.18,cam.mode==='rear'?'255,69,22':'228,239,255',.78);c.restore();}}}
 }
 if(!cabin)c.drawImage(midnightLyricsCarLayer,0,0,w,h);
 if(g.close&&!cabin){c.save();c.globalAlpha=.28;c.fillStyle=grad(c,0,0,w,h,[[0,'#00000000'],[.65,'#00000022'],[1,'#000000cc']]);c.fillRect(0,0,w,h);c.restore();}
 c.fillStyle=grad(c,0,0,0,h,[[0,'#00000022'],[.30,'#00000000'],[.72,'#00000000'],[1,'#000000a0']]);c.fillRect(0,0,w,h);
 const font='"Segoe UI","DejaVu Sans",Arial,sans-serif',cue=midnightLyricsCue(m.lyrics,t,m.title||m.track||'');
 if(cue.text&&cue.opacity>0){
  const b=l.lyric;
  withTextField(c,m,'title',b,custom=>{
   const face=custom||font,opts={font:face,weight:'600',color:'#f7f7f7',alpha:cue.opacity};
   // Draw a faint trailing line plus a soft advancing reveal in the actual fitted text area.
   c.save();try{
    c.font='600 '+b.size+'px '+face;
    const ink=Math.min(b.w*.95,c.measureText(cue.text).width),left=b.x-ink/2,edge=left+ink*cue.reveal;
    sceneCaption(c,cue.text,b,[{...opts,alpha:cue.opacity*(.18+.20*cue.reveal)}]);
    if(cue.reveal>=.999){sceneCaption(c,cue.text,b,[opts]);return;}
    const feather=Math.max(1,Math.min(ink*.12,u*.043));
    c.save();c.beginPath();c.rect(b.x-b.w/2,b.y-b.h/2,Math.max(0,edge-b.x+b.w/2-feather/2),b.h);c.clip();sceneCaption(c,cue.text,b,[opts]);c.restore();
    for(let i=0;i<5;i++){const x=edge-feather/2+i*feather/5;c.save();c.beginPath();c.rect(x,b.y-b.h/2,feather/5,b.h);c.clip();sceneCaption(c,cue.text,b,[{...opts,alpha:cue.opacity*(1-i/5)*.68}]);c.restore();}
   }finally{c.restore();}
  });
 }
 styledCaption(c,m,'artist',l.artist,[{font,weight:'500',align:'left',color:'#ceced0'}]);styledCaption(c,m,'track',l.track,[{font,weight:'400',align:'left',color:'#f3f3f4'}]);
 const width=l.waveRight-l.waveLeft,beat=clamp(.46*(s.onset||0)+.44*(s.bass||0)+.20*(s.beat||0));
 c.save();for(let k=3;k>=0;k--){if(k&&beat<.08)continue;const points=midnightLyricsWave(s,k);c.globalAlpha=k?beat*(.40-k*.06):1;line(c,points.map(p=>[l.waveLeft+p.x*width,l.base-p.y*u*.077]),'#e3e3e5',Math.max(.6,u*.0012));}c.restore();
 const clock=whiteReliefClock(t,s.duration);c.save();c.font='400 '+Math.round(u*.028)+'px '+font;c.textAlign='right';c.textBaseline='middle';c.fillStyle='#e2e2e4';c.fillText(clock.text,l.right,l.base);c.restore();
}


// 28 — Moonlit resonance. Procedural dark ocean, perspective spectrum and moon optics.
export function moonlitResonanceLayout(w,h){
 const u=Math.min(w,h),compact=w/h<1.3,cx=w*.5,hy=h*.347;
 const rx=Math.min(w*(compact?.405:.244),h*.445),ry=rx*.181;
 return {w,h,u,cx,hy,moonY:h*.218,moonR:u*.0275,rx,ry,cy:h*.606,
 title:{x:cx,y:h*.803,w:w*.83,h:h*.039,size:Math.min(u*.023,w*.034),safeInk:true},
 timerY:h*.841,barY:h*.868,barW:Math.min(w*.54,u*.396)};
}
// A continuous height field, not random frame-by-frame noise.
export function moonlitResonanceHeight(x,z,t){
 return .52*Math.sin(z*2.5+x*.18-t*1.26)+.26*Math.sin(z*5.8-x*.68+t*1.92)+.15*Math.sin(z*10.1+x*1.7-t*2.24)+.07*Math.sin(z*18.8-x*3.9+t*2.85);
}
const moonlitBandEnvelope=Array.from({length:64},(_,i)=>.46+.54*Math.exp(-i/32));
const moonlitBarPlan=Array.from({length:2},(_,arc)=>Array.from({length:64},(_,i)=>({band:moonlitResonanceBandAt(i,arc===0?17:44),secondary:arc===1?Math.exp(-Math.pow((i-14)/7,2))*.34:Math.exp(-Math.pow((i-55)/8,2))*.15})));
export function moonlitResonanceBands(s){
 const b=Array.from({length:64},(_,i)=>clamp(Number(s.bands?.[i])||0));
 return b.map((v,i)=>{
  const prev=b[Math.max(0,i-1)],next=b[Math.min(63,i+1)],local=(v*2+prev+next)/4,peak=Math.max(0,v-(prev+next)*.5);
  return clamp(Math.pow(.69*local+.31*peak,.91)*moonlitBandEnvelope[i]*1.08);
 });
}
// Fold the frequency order around each lobe, keeping every input exactly once
// on each arc, so the low-frequency crest is not cut in half by the band wrap.
export function moonlitResonanceBandAt(i,center){
 const d=((i-center+32)%64+64)%64-32;
 return d>=0?2*d:-2*d-1;
}
export function moonlitResonanceBars(w,h,s,t){
 const l=moonlitResonanceLayout(w,h),values=moonlitResonanceBands(s),out=[];
 const bass=clamp(Number(s.bass)||0),sub=clamp(Number(s.sub)||0),mid=clamp(Number(s.mid)||0),onset=clamp(Number(s.onset)||0),beat=clamp(Number(s.beat)||0);
 // Competing frequency lobes, not a fixed brightest bar or a scripted beat.
 const frontGain=.31+.69*clamp(.60*bass+.35*sub+.27*beat);
 const rearGain=.38+.62*clamp(.60*mid+.44*onset+.25*bass),high=clamp(Number(s.high)||0);
 for(let arc=0;arc<2;arc++){
  const sway=.080*Math.sin(t*.43+(arc?1.8:.2));
  for(let i=0;i<64;i++){
  const angle=(arc===0?Math.PI:0)+(i+.5)/64*Math.PI+sway,sa=Math.sin(angle);
  const {band,secondary}=moonlitBarPlan[arc][i],depth=(sa+1)/2;
  const x=l.cx+l.rx*Math.cos(angle),y=l.cy+l.ry*sa;
  const water=moonlitResonanceHeight((x-l.cx)/l.rx*2.5,3.5-depth*1.5,t),v=values[band];
  const range=band<24?0:band<45?mid:high;
  const gain=arc===1?frontGain:rearGain;
  const support=band<24?0:.055+.28*range;
  const level=clamp(v*(gain+(1-gain)*support)+secondary*values[band]*mid);
  const height=level*l.u*(arc===1?.172:.156)*(.78+.22*depth),baseline=y+water*l.u*.0020;
  out.push({arc,band,x,y:baseline,height,width:Math.max(.64,l.u*(.00105+.0019*depth)),depth,level});
 }}return out.sort((a,b)=>a.depth-b.depth);
}
export function moonlitResonanceRipple(l,s,t,index){
 const energy=clamp(.45*(s.energy||0)+.38*(s.bass||0)+.17*(s.onset||0));
 // Three tightly spaced lines ride the same outgoing wavefront. A fainter
 // second packet is offset in phase; opacity goes to zero at its wrap.
 const packet=index<3?0:1,rail=index<3?index:index-3,phase=((t*.22+packet*.53)%1+1)%1;
 const factor=1.24+.39*phase+rail*.038,fade=Math.sin(Math.PI*phase)*(.28+.72*energy)*(packet?.55:1),points=[];
 for(let j=0;j<=180;j++){
  const a=j/180*Math.PI*2,distort=.021*Math.sin(a*9+t*1.3)+.012*Math.sin(a*17-t*.92)+.007*Math.sin(a*27+t*1.9)+energy*.007*Math.sin(a*23+t*2.1);
  const r=factor+distort,x=l.cx+l.rx*r*Math.cos(a),y=l.cy+l.ry*r*Math.sin(a);
  points.push([x,y+l.u*.0025*Math.sin(a*9+t*1.2)]);
 }return {phase,fade,points};
}
function moonlitResonanceSky(c,l){
 const key=(l.w/l.h).toFixed(4),bw=768,bh=Math.max(80,Math.round(bw*l.hy/l.w));
 const sky=stageTexture(c,'moonlit-resonance-sky-v2:'+key,bw,bh,(d,i,x,y)=>{
  const dx=(x-.5)*(l.w/l.h),dy=(y*l.hy-l.moonY)/l.h,r=dx*dx+dy*dy;
  const glow=Math.exp(-dx*dx*2.8-dy*dy*16),halo=Math.exp(-r*42),core=Math.exp(-r*560),haze=Math.exp(-Math.pow((y-.90)/.35,2)),cloud=stageNoise(x*5.2,y*2.6,2817)-.5,grain=stageHash(Math.floor(x*bw),Math.floor(y*bh),2811)-.5;
  d[i]=clamp(8+12*glow+5*halo+13*core+6*haze+cloud*2.7+grain*1.3,0,255);
  d[i+1]=clamp(11+19*glow+8*halo+19*core+9*haze+cloud*3.1+grain*1.3,0,255);
  d[i+2]=clamp(19+36*glow+20*halo+35*core+14*haze+cloud*4.5+grain*1.7,0,255);d[i+3]=255;
 });
 c.drawImage(sky,0,0,l.w,l.hy+1);
 const moon=stageTexture(c,'moonlit-resonance-moon-v2',160,160,(d,i,x,y)=>{
  const X=(x-.5)*2,Y=(y-.5)*2,rr=X*X+Y*Y;
  const base=221+24*stageNoise(x*8,y*8,2813)+15*stageNoise(x*31,y*31,2814)-19*rr;
  const maria=35*Math.exp(-((X+.30)**2/.22+(Y+.12)**2/.31))+23*Math.exp(-((X-.22)**2/.10+(Y-.41)**2/.22));
  const rim=18*Math.exp(-Math.pow((Math.sqrt(rr)-.94)/.065,2)),lit=clamp(base-maria+11*X-4*Y+rim,0,255);
  d[i]=lit;d[i+1]=Math.min(255,lit+5);d[i+2]=Math.min(255,lit+9);d[i+3]=Math.round(255*clamp((1-rr)*46));
 });
 // Tiny sparse stars in the reference, not an added starfield.
 c.save();for(const [x,y,a] of [[.388,.202,.18],[.421,.120,.12],[.417,.278,.15],[.568,.235,.10]]){c.fillStyle='rgba(140,163,202,'+a+')';c.beginPath();c.arc(x*l.w,y*l.h,Math.max(.42,l.u*.0009),0,Math.PI*2);c.fill();}c.restore();
 c.drawImage(moon,l.cx-l.moonR,l.moonY-l.moonR,2*l.moonR,2*l.moonR);
}
// An anisotropic, seamless water texture with two distinct scales of wave ridges.
// The texture is sampled in perspective strips; each strip has an absolute-time phase.
function moonlitResonanceWaterTexture(c){
 return stageTexture(c,'moonlit-resonance-water-v2',1024,512,(d,i,x,y)=>{
  // Horizontally stretched ridges, perturbed by a slower, nonuniform surface.
  const X=x*Math.PI*2,Y=y*Math.PI*2;
  const long=Math.sin(24*Y+1.45*Math.sin(3*X+2*Y)+.75*Math.sin(5*X-Y));
  const middle=Math.sin(53*Y+1.8*Math.sin(6*X+3*Y)+2*X);
  const fine=Math.sin(96*Y-5*X+.70*Math.sin(11*X+2*Y));
  const crest=Math.pow(clamp(.51+.30*long+.13*middle+.06*fine),2.5);
  const noise=.5+.5*Math.sin(7*X+13*Y+.9*Math.sin(9*X-2*Y));
  const v=7+18*crest+5*noise;
  d[i]=Math.round(v*.80);d[i+1]=Math.round(v*1.04+1);d[i+2]=Math.round(v*1.61+2);d[i+3]=255;
 });
}
export function moonlitResonanceRows(l,t){
 const out=[],n=200,spanY=l.h-l.hy,mod=(v,m)=>((v%m)+m)%m;
 for(let i=0;i<n;i++){
  const f=(i+.5)/n,y=l.hy+spanY*i/n,z=1/(.085+.915*f),span=l.w*(.32+1.64*f);
  const source=mod(z*78.5+t*9.3+2.1*Math.sin(z*.9+t*.52),510);
  const offset=mod(span*.5-l.w*.5+span*.016*Math.sin(z*.63+t*.44),span);
  out.push({f,y,dy:spanY/n+.45,z,span,source,offset,alpha:.25+.63*Math.sqrt(f)});
 }return out;
}
export function moonlitResonanceReflection(l,a,t){
 const {u,cx}=l,f=a.f,z=a.z;
 const phase=z*6.1-t*2.55+.53*Math.sin(z*1.8+t*.69);
 const q=Math.pow(clamp(.51+.38*Math.sin(phase)+.17*Math.sin(phase*1.91+t*.73)),2.5);
 const far=Math.exp(-f*12),shift=u*(.002+.023*f)*Math.sin(z*1.1+t*.88)+u*.010*f*Math.sin(z*3.5-t*.83);
 const rw=u*(.027+.024*f)*(.71+.67*q),x=cx+shift,y=a.y+.5*a.dy;
 const strength=clamp((.085+.57*q+.18*far)*(.90-.47*f)*(.84+.16*Math.sin(z*4.1+t*1.7)));
 const thickness=Math.max(.45,a.dy*(.30+.75*q));
 return {x,y,rw,strength,thickness,q};
}
function moonlitResonanceWater(c,l,t){
 const {w,h,hy,cx,u}=l,tex=moonlitResonanceWaterTexture(c),rows=moonlitResonanceRows(l,t);
 c.fillStyle=grad(c,0,hy,0,h,[[0,'#172337'],[.13,'#141e2c'],[.36,'#0c111d'],[.72,'#090d15'],[1,'#070a11']]);c.fillRect(0,hy,w,h-hy);
 c.save();
 for(const a of rows){c.globalAlpha=a.alpha;for(let x=-a.offset;x<w;x+=a.span)c.drawImage(tex,0,a.source,1024,2,x,a.y,a.span,a.dy);}
 c.restore();
 // A broad dark-blue horizon glow, then near waves that occlude it.
 c.save();c.beginPath();c.rect(0,hy,w,h-hy);c.clip();
 const gl=c.createRadialGradient(cx,hy,0,cx,hy,w*.55);gl.addColorStop(0,'rgba(28,51,96,.29)');gl.addColorStop(.4,'rgba(25,45,82,.15)');gl.addColorStop(1,'rgba(15,24,45,0)');c.fillStyle=gl;c.fillRect(0,hy,w,h-hy);c.restore();
 c.fillStyle=grad(c,0,hy-h*.018,0,hy+h*.065,[[0,'#15213700'],[.26,'#1d2d474b'],[1,'#0f192500']]);c.fillRect(0,hy-h*.018,w,h*.083);
 // A thin continuous reflection under the broken surface crests, strongest
 // directly beneath the moon, decays naturally toward the foreground.
 c.save();c.globalCompositeOperation='screen';
 for(const a of rows){
  const r=moonlitResonanceReflection(l,a,t),{x,y,rw,strength,thickness,q}=r;
  const fill=grad(c,x-rw*1.45,0,x+rw*1.45,0,[[0,'rgba(46,83,131,0)'],[.24,'rgba(66,108,164,'+(strength*.20)+')'],[.50,'rgba(96,143,198,'+(strength*.31)+')'],[.76,'rgba(66,108,164,'+(strength*.20)+')'],[1,'rgba(46,83,131,0)']]);
  c.fillStyle=fill;c.fillRect(x-rw*1.45,a.y,rw*2.9,a.dy);
  const crest=grad(c,x-rw,0,x+rw,0,[[0,'rgba(82,124,170,0)'],[.19,'rgba(88,147,192,'+(strength*.43)+')'],[.46,'rgba(170,202,230,'+strength+')'],[.64,'rgba(127,171,213,'+(strength*.75)+')'],[1,'rgba(66,115,164,0)']]);
  c.fillStyle=crest;c.fillRect(x-rw,y-thickness*.5,rw*2,thickness);
  if(q>.54){const a2=strength*.29;c.fillStyle='rgba(174,207,232,'+a2+')';c.fillRect(x-rw*.35,y-thickness*.38,rw*.66,Math.max(.42,thickness*.23));}
 }
 c.restore();
 // Broad near-field troughs and crests; variable distance rather than a
 // regular grid of identical strips. Their motion follows the same surface.
 c.save();
 for(let i=0;i<38;i++){
  const f=(i+.8)/38,y=hy+(h-hy)*Math.pow(f,1.65),amp=u*(.001+.013*f),pts=[];
  for(let j=0;j<=64;j++){const x=j*w/64,xx=(x-cx)/u,z=3/(.19+f);pts.push([x,y+amp*moonlitResonanceHeight(xx*(4.2-2*f),z,t)]);}
  line(c,pts,'rgba(3,7,15,'+(.05+.18*f)+')',Math.max(.7,u*(.001+.0032*f)));
  line(c,pts.map(v=>[v[0],v[1]-u*(.0005+.002*f)]),'rgba(37,63,99,'+(.03+.055*f)+')',Math.max(.55,u*(.00065+.001*f)));
 }
 c.restore();
}
function moonlitResonanceRing(c,l,s,t){
 const bars=moonlitResonanceBars(l.w,l.h,s,t),energy=clamp(.50*(s.energy||0)+.50*(s.bass||0));
 // Separate traveling ripples and quiet orbit, with restrained deep-blue highlights.
 c.save();c.globalCompositeOperation='screen';
 for(let k=0;k<5;k++){const r=moonlitResonanceRipple(l,s,t,k);line(c,r.points,'rgba(34,105,159,'+(.23*r.fade)+')',Math.max(.55,l.u*.0015));}
 for(let k=0;k<3;k++){const pts=[];for(let j=0;j<=128;j++){const a=j/128*Math.PI*2,f=1.035+k*.014;pts.push([l.cx+l.rx*f*Math.cos(a),l.cy+l.ry*f*Math.sin(a)+l.u*.0018*Math.sin(a*8+t*1.15+k*.2)]);}line(c,pts,'rgba(35,99,143,'+(.026+energy*.025)+')',Math.max(.55,l.u*.001));}
 // The same upright bar and its local reflection on water; no full-screen bloom.
 for(const a of bars){
  if(a.height<=.0001)continue;
  const glow=clamp(.08+Math.sqrt(a.level)*.92)*(.46+.54*a.depth),x=a.x,y=a.y,bw=a.width,top=y-a.height;
  const reflected=a.height*(.30+.14*a.depth),off=l.u*.0025*Math.sin(a.band*1.8+t*2.3);
  for(let j=0;j<5;j++){const f=(j+.5)/5,dy=reflected/5,shift=off+l.u*.0038*f*Math.sin(a.band*.38+j*1.5-t*2.1);
   c.fillStyle='rgba(51,133,179,'+(glow*.33*(1-f)**1.4)+')';c.fillRect(x-bw*.65+shift,y+1+f*reflected,bw*(1.3+.65*f),Math.max(.4,dy*.68));}
  const halo=grad(c,x-bw*3.2,0,x+bw*3.2,0,[[0,'rgba(22,103,151,0)'],[.5,'rgba(54,157,194,'+(glow*.42)+')'],[1,'rgba(22,103,151,0)']]);
  c.fillStyle=halo;c.fillRect(x-bw*3.2,top-bw*.8,bw*6.4,a.height+bw*1.6);
  const body=grad(c,0,top,0,y,[[0,'rgba(99,191,217,'+(glow*.96)+')'],[.32,'rgba(88,175,208,'+glow+')'],[.8,'rgba(48,137,180,'+(glow*.85)+')'],[1,'rgba(40,103,149,'+(glow*.42)+')']]);
  c.fillStyle=body;c.fillRect(x-bw*.5,top,bw,a.height);
  c.fillStyle='rgba(191,230,240,'+(glow*.80)+')';c.fillRect(x-bw*.15,top,Math.max(.35,bw*.30),a.height*.82);
 }c.restore();
}

const moonlitPhotoCache=new WeakMap();
function moonlitReflectionTile(c,art){
 let tile=moonlitPhotoCache.get(art);if(tile)return tile;
 const a=art.width/2;
 tile=stageCanvas(c,a,a);const g=tile.getContext('2d');
 g.drawImage(art,a,a,a,a,0,0,a,a);
 g.globalCompositeOperation='destination-in';
 g.fillStyle=grad(g,0,0,a,0,[[0,'#00000000'],[.12,'#00000000'],[.31,'#00000080'],[.44,'#000000ef'],[.5,'#000000ff'],[.56,'#000000ef'],[.69,'#00000080'],[.88,'#00000000'],[1,'#00000000']]);
 g.fillRect(0,0,a,a);g.globalCompositeOperation='source-over';
 moonlitPhotoCache.set(art,tile);return tile;
}
// A bounded, continuous depth-to-texture mapping. Both water and reflected
// light sample the SAME moving vertical interval, not unrelated random strips.
// Each adjacent row shares its exact texture boundary with the next row.
const moonlitPhotoBoundaries=Array.from({length:161},(_,i)=>{const f=i/160;return {f,base:.06+.88*Math.pow(f,.62),env:Math.sin(Math.PI*f)};});
const moonlitPhotoRowPlan=Array.from({length:160},(_,i)=>{const f=(i+.5)/160;return {f,env:Math.sin(Math.PI*f),width:.94-.29*Math.pow(f,.70)};});
export function moonlitPhotoRows(l,t,tile=256){
 const n=160,span=l.h-l.hy,rows=[];
 const boundaries=moonlitPhotoBoundaries.map(({f,base,env})=>base+env*(.018*Math.sin(t*.9-f*8.5)+.008*Math.sin(t*1.6+f*13)));
 for(let i=0;i<n;i++){
  const {f,env,width:sourceWidth}=moonlitPhotoRowPlan[i],phase=t*1.15-f*11.6;
  const sy=tile*boundaries[i],sh=tile*(boundaries[i+1]-boundaries[i])+.35;
  const sw=tile*sourceWidth;
  const sx=(tile-sw)*.5+tile*(.005+.022*f)*Math.sin(t*.38+f*5.6)+tile*.003*Math.sin(phase);
  const y=l.hy+span*i/n,dy=span/n+.45;
  const shift=l.u*(.002+.013*f)*Math.sin(phase*.8+t*.2);
  const width=Math.min(l.w*.64,l.u*(.28+.25*f));
  rows.push({f,sx,sw,sy,sh,y,dy,shift,width,alpha:.72+.14*Math.sin(phase)*env});
 }return rows;
}
function moonlitPhotoSky(c,l,t,art){
 const a=art.width/2,u=l.u,r=l.moonR,sway=a*.009*Math.sin(t*.065);
 // The celestial disc stays fixed. Only the surrounding atmosphere drifts.
 c.fillStyle='#101520';c.fillRect(0,0,l.w,l.hy+1);c.save();c.globalAlpha=.58;c.drawImage(art,a+a*.018+sway,a*.012,a*.955,a*.965,0,0,l.w,l.hy+1);c.restore();
 const pulse=.97+.03*Math.sin(t*.42);
 const glow=c.createRadialGradient(l.cx,l.moonY,r*.35,l.cx,l.moonY,u*.36);
 glow.addColorStop(0,'rgba(125,170,255,'+(.48*pulse)+')');glow.addColorStop(.10,'rgba(78,119,229,'+(.34*pulse)+')');glow.addColorStop(.30,'rgba(46,81,169,.21)');glow.addColorStop(.67,'rgba(31,57,120,.065)');glow.addColorStop(1,'rgba(23,51,106,0)');
 c.fillStyle=glow;c.fillRect(0,0,l.w,l.hy+1);
 const inner=c.createRadialGradient(l.cx,l.moonY,r*.55,l.cx,l.moonY,u*.093);
 inner.addColorStop(0,'rgba(218,234,255,.54)');inner.addColorStop(.26,'rgba(141,189,255,.26)');inner.addColorStop(1,'rgba(94,149,244,0)');
 c.fillStyle=inner;c.fillRect(l.cx-u*.10,l.moonY-u*.10,u*.20,u*.20);
 // The newer atlas has a photographed-style disc inset from its tile border.
 const crop=art.width===320?a:a*.79, mx=(a-crop)*.5,my=a+(a-crop)*.5;
 c.save();c.beginPath();c.arc(l.cx,l.moonY,r,0,Math.PI*2);c.clip();
 c.fillStyle='#dbe6f6';c.fillRect(l.cx-r,l.moonY-r,r*2,r*2);
 c.drawImage(art,mx,my,crop,crop,l.cx-r,l.moonY-r,r*2,r*2);c.fillStyle='rgba(228,239,255,.22)';c.fillRect(l.cx-r,l.moonY-r,r*2,r*2);
 c.restore();
}
function moonlitPhotoWater(c,l,t,art){
 const tile=moonlitReflectionTile(c,art),a=art.width/2,rows=moonlitPhotoRows(l,t,a);
 c.save();c.beginPath();c.rect(0,l.hy,l.w,l.h-l.hy);c.clip();
 c.fillStyle='#081321';c.fillRect(0,l.hy,l.w,l.h-l.hy);
 for(const row of rows)c.drawImage(art,row.sx,row.sy,row.sw,row.sh,0,row.y,l.w,row.dy);
 // A subdued blue atmospheric reflection near the horizon, behind the bright
 // broken moonlight. The light texture is masked and deformed by the water.
 const ambient=c.createRadialGradient(l.cx,l.hy,0,l.cx,l.hy,l.u*.53);
 ambient.addColorStop(0,'rgba(37,71,133,.20)');ambient.addColorStop(.35,'rgba(23,46,88,.11)');ambient.addColorStop(1,'rgba(12,24,43,0)');
 c.fillStyle=ambient;c.fillRect(0,l.hy,l.w,l.h-l.hy);
 c.fillStyle=grad(c,0,l.hy,0,l.hy+l.h*.13,[[0,'rgba(16,24,39,.51)'],[.45,'rgba(12,20,34,.23)'],[1,'rgba(12,20,34,0)']]);c.fillRect(0,l.hy,l.w,l.h*.13);
 c.globalCompositeOperation='screen';
 for(const row of rows){c.globalAlpha=row.alpha;c.drawImage(tile,0,row.sy,a,row.sh,l.cx+row.shift-row.width*.5,row.y,row.width,row.dy);}
 c.globalAlpha=1;c.globalCompositeOperation='source-over';
 c.fillStyle=grad(c,0,l.hy,0,l.h,[[0,'rgba(13,25,44,.10)'],[.20,'rgba(5,9,19,.02)'],[.68,'rgba(4,8,16,.12)'],[1,'rgba(4,8,16,.25)']]);c.fillRect(0,l.hy,l.w,l.h-l.hy);
 c.restore();
 c.fillStyle=grad(c,0,l.hy-l.h*.012,0,l.hy+l.h*.035,[[0,'#101b2c00'],[.28,'#15243a24'],[1,'#101b2c00']]);c.fillRect(0,l.hy-l.h*.012,l.w,l.h*.047);
}
function moonlitResonance(c,w,h,s,t,m,img={}){
 const l=moonlitResonanceLayout(w,h),art=img['moonlit-art.webp'];
 if((art?.width===320&&art?.height===320)||recoveryAtlasSize(art,512,512)){moonlitPhotoSky(c,l,t,art);moonlitPhotoWater(c,l,t,art);}else{moonlitResonanceSky(c,l);moonlitResonanceWater(c,l,t);}moonlitResonanceRing(c,l,s,t);
 // Vignette preserves the central moonlight path and the dark outer water.
 const v=c.createRadialGradient(l.cx,h*.45,l.u*.16,l.cx,h*.45,Math.max(w,h)*.69);
 v.addColorStop(0,'#00000000');v.addColorStop(.58,'#00000000');v.addColorStop(1,'#00000045');c.fillStyle=v;c.fillRect(0,0,w,h);
 c.save();c.shadowColor='#c0d5f3';c.shadowBlur=l.u*.005;amberTunnelCaption(c,m,'title',l.title,'400','#d5d8e2',.48);c.restore();
 const clock=whiteReliefClock(t,s.duration),x=l.cx-l.barW/2,y=l.barY;
 c.save();c.font='500 '+Math.round(l.u*.0115)+'px "Segoe UI", "DejaVu Sans", Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#478ca4';c.fillText(clock.text,l.cx,l.timerY);c.restore();
 line(c,[[x,y],[x+l.barW,y]],'#173b49',Math.max(.65,l.u*.0018));
 if(clock.fraction>0){const xx=x+l.barW*clock.fraction;c.save();c.shadowColor='#3bd0ed';c.shadowBlur=l.u*.006;line(c,[[x,y],[xx,y]],'#4db4ce',Math.max(.8,l.u*.0023));c.shadowBlur=0;c.beginPath();c.arc(xx,y,Math.max(.6,l.u*.0021),0,Math.PI*2);c.fillStyle='#80dcf2';c.fill();c.restore();}
}


// 29 — Alpine resonance. Original procedural twilight landscape and three organic spectra.
export function alpineResonanceLayout(w,h){
 const u=Math.min(w,h),compact=w/h<1.3,cx=w*.502,cy=h*.463;
 const r=Math.min(w*(compact?.386:.239),h*.432);
 return {w,h,u,cx,cy,r,ry:r*.79,ringCenters:[h*.429,h*.463,h*.475],
 title:{x:cx,y:h*.455,w:Math.min(w*.72,r*1.24),h:h*.041,size:Math.min(u*.026,r*.082),safeInk:true},
 subtitle:{x:cx,y:h*.491,w:Math.min(w*.68,r*1.08),h:h*.031,size:Math.min(u*.019,r*.065),safeInk:true},
 progressY:h*.524,progressW:Math.min(w*.22,u*.133)};
}
function alpineNoise(x,y,seed){
 let a=0,k=.53;
 for(let i=0;i<5;i++){a+=k*stageNoise(x,y,seed+i*17);x=x*2.03+9.1;y=y*2.03-4.7;k*=.48;}return a;
}
const alpineMix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*clamp(t));
function alpineRidge(x,layer){
 const peaks=[
 [[0,.536],[.035,.510],[.056,.502],[.083,.475],[.095,.505],[.119,.521],[.145,.554],[.174,.560],[.204,.586],[.24,.584],[.29,.626],[.34,.635],[.42,.691],[.50,.739],[.58,.751],[.65,.717],[.72,.660],[.77,.618],[.80,.606],[.84,.583],[.855,.603],[.883,.611],[.92,.585],[.945,.594],[.970,.578],[.988,.591],[1,.569]],
 [[0,.635],[.065,.644],[.12,.665],[.24,.692],[.36,.732],[.49,.778],[.60,.795],[.69,.758],[.77,.714],[.82,.681],[.88,.660],[.94,.625],[1,.590]],
 [[0,.635],[.035,.649],[.06,.672],[.085,.688],[.112,.733],[.145,.743],[.165,.773],[.20,.775],[.225,.806],[.25,.790],[.28,.818],[.30,.818],[.34,.854],[.39,.886],[.44,.893],[.49,.895],[.54,.901],[.59,.885],[.65,.849],[.70,.832],[.75,.812],[.79,.810],[.83,.787],[.87,.789],[.91,.752],[.95,.718],[.975,.727],[1,.703]]
 ][layer];
 let i=0;while(i<peaks.length-2&&peaks[i+1][0]<x)i++;
 const a=peaks[i],b=peaks[i+1],q=clamp((x-a[0])/(b[0]-a[0]));
 const fine=stageNoise(x*123,layer*3.7,2911)-.5,medium=stageNoise(x*39,layer*3.7,2912)-.5;
 return a[1]+(b[1]-a[1])*q+fine*(.005+layer*.002)+medium*(.009+layer*.005);
}
// Cloud bottoms measured as broad diagonal boundaries, perturbed by multiscale
// turbulent texture. The gold belongs to lit edges rather than a global overlay.
function alpineCloudEdge(x,which){
 const X=x-.72;
 return (which===0?.377:which===1?.455:.527)-(which===0?.66:which===1?.39:.27)*X
  +.018*Math.sin(x*32+which*1.7)+.009*Math.sin(x*83+which*.7)+.018*(stageNoise(x*17,which,2929)-.5);
}
function alpineRockCell(x,y){
 const ix=Math.floor(x),iy=Math.floor(y);let nearest=Infinity,second=Infinity,idX=0,idY=0,dx=0,dy=0;
 for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
  const a=ix+k,b=iy+j,xx=a+.15+.70*stageHash(a,b,2979),yy=b+.15+.70*stageHash(a,b,2980),u=x-xx,v=y-yy,d=u*u+v*v;
  if(d<nearest){second=nearest;nearest=d;idX=a;idY=b;dx=u;dy=v;}else if(d<second)second=d;
 }
 const dir=stageHash(idX,idY,2982)*Math.PI*2;
 return {edge:clamp((Math.sqrt(second)-Math.sqrt(nearest))*4),face:clamp(.55+(dx*Math.cos(dir)+dy*Math.sin(dir))*.9),light:stageHash(idX,idY,2983)};
}
// Landscape is painted once per aspect ratio: layered fractal cloud extinction,
// illuminated cloud rims, angular ridge profiles, rock-face strata and scree.
export function alpineResonanceRockUV(X,Y,bank){
 // Ground has perspective compression; cliff faces use their own sloping
 // surface axes. A flat depth clamped above the valley caused vertical stripes.
 const z=1/(.095+Math.max(0,Y-.78)*3.0);
 if(!bank)return [(X-.5)*z,z*1.36];
 const side=X<.5?-1:1;
 return [(X-.5)*4.1+side*(Y-.63)*.92,(Y-.63)*5.9+(X-.5)*side*.73];
}
function alpineResonanceBackdrop(c,l){
 const aspect=l.w/l.h,key=aspect.toFixed(4),W=aspect>=1.3?1120:760,H=Math.round(W/aspect);
 const bg=stageTexture(c,'alpine-resonance-background-v4:'+key,W,H,(d,i,x,y)=>{
  const X=aspect<1.3?.13+x*.74:x,Y=y;
  const dx=(X-1.04)*1.42,dy=Y-.556,warm=Math.exp(-dx*dx*7.8-dy*dy*61),broad=Math.exp(-dx*dx*1.85-dy*dy*8.5);
  const blue=Math.exp(-((X-.16)**2*2.8+(Y-.41)**2*7.4));
  let col=alpineMix([5,15,31],[9,54,98],blue*.84);
  col=alpineMix(col,[61,59,65],broad*.78);
  col=alpineMix(col,[231,146,38],warm*.96);
  // Layered clouds: dark masses with a blue texture in the northwest and a
  // sharp warm underside where the setting sun hits the right-facing edges.
  const warp=alpineNoise(X*3.2,Y*4.3,2920)-.49,windY=Y+(X-.52)*.47;
  const n=alpineNoise(X*7.2+warp*1.9,windY*13.5+warp*2.7,2927);
  const coarse=alpineNoise(X*3.6,Y*5.4,2941),small=alpineNoise(X*14.6,windY*25.1,2947);
  const density=clamp((.58*n+.42*coarse-.34)*3.9);
  const dark=alpineMix([2,11,27],[47,46,55],broad*.84);
  col=alpineMix(col,dark,density*(.67+.29*small));
  const blueEdge=clamp((.56-n)*2.0)*clamp((small-.34)*2.8)*blue;
  col=alpineMix(col,[14,82,139],blueEdge*.44);
  // Irregular blue cloud openings, not uniform light over the entire sky.
  const opening=clamp((.49-n)*4.2)*clamp((small-.28)*3.4)*blue;
  const northwest=clamp((.65-X)*2.9)*Math.exp(-Math.pow((Y-.34)/.24,2));
  col=alpineMix(col,[10,65,119],opening*northwest*.52);
  for(let j=0;j<3;j++){
   const boundary=alpineCloudEdge(X,j)+.030*(alpineNoise(X*18.4,Y*12.1,2955+j)-.5)+.009*(stageNoise(X*76,Y*49,2959+j)-.5),offset=Y-boundary,side=clamp((X-(.61+j*.038))*5.5);
   const interruption=clamp((alpineNoise(X*12.1,Y*18.7,2950+j)-.27)*3.1);
   const edge=Math.exp(-Math.pow(offset/(.006+j*.002),2))*side*interruption;
   const body=Math.exp(-Math.pow((offset+.027)/(.047+j*.008),2))*side;
   col=alpineMix(col,[45,46,55],body*(.22+.52*density));
   col=alpineMix(col,[197,119,27],Math.exp(-Math.pow(offset/.019,2))*side*.54*interruption);
   col=alpineMix(col,[239,156,43],edge*.84);
  }
  const horizon=clamp((X-.77)*4.2)*Math.exp(-Math.pow((Y-.565)/.057,2));
  col=alpineMix(col,[247,193,87],horizon*(.45+.55*clamp((.62-n)*2.8)));
  const r0=alpineRidge(X,0),r1=alpineRidge(X,1),r2=alpineRidge(X,2);
  if(Y>=r0){
   const delta=Y-r0,fold=alpineNoise(X*17,Y*19,2961),lit=clamp((X-.52)*2.6);
   col=alpineMix([3,14,30],[75,67,65],lit);
   col=alpineMix(col,alpineMix([10,43,76],[105,90,78],lit),(.24+.27*fold)*Math.exp(-delta*5.5));
   const snow=Math.exp(-Math.pow((X-.085)/.031,2))*Math.exp(-Math.pow(delta/.027,2))*clamp((fold-.35)*4.4);
   col=alpineMix(col,[99,108,131],snow*.85);
  }
  if(Y>=r1){
   const z=Y-r1,fade=Math.exp(-z*9.1),f=alpineNoise(X*12,Y*17,2967),right=clamp((X-.55)*2.5);
   col=alpineMix([4,14,29],[77,64,61],right*.84);
   col=alpineMix(col,[12,48,82],(1-right)*fade*(.25+.35*f));
   col=alpineMix(col,[121,79,43],right*warm*.41*fade);
  }
  const ground=Y>=.805,bank=Y>=r2;
  if(ground||bank){
   const [U,V]=alpineResonanceRockUV(X,Y,bank);
   const stone=alpineNoise(U*6.8+2,V*5.7,2975),grit=alpineNoise(U*18,V*14,2971),fine=stageNoise(U*98,V*91,2973);
   const right=clamp((X-.64)*2.9),near=clamp((Y-.75)*4.4),bankWeight=bank?clamp((Y-r2)*15+.35):0;
   const cell=alpineRockCell(U*(bank?7.2:26)+V*.38,V*(bank?5.6:24));
   const crease=1-cell.edge,light=clamp((cell.face-.45)*3.1)*(.35+.65*cell.light);
   col=alpineMix([3,5,10],[14,19,30],.28+.42*stone+.18*fine);
   col=alpineMix(col,[20,43,78],light*grit*(.27+.48*bankWeight));
   col=alpineMix(col,[77,100,142],clamp((light-.40)*2.9)*(.26+.74*bankWeight)*(.35+.65*grit)*(1-right*.55));
   col=alpineMix(col,[125,69,37],right*light*(.33+.55*near));
   col=alpineMix(col,[1,3,7],crease*(.32+.46*bankWeight));
   const strata=clamp((stageNoise(U*8.1+V*9.2,V*19,2981)-.60)*4.8)*light;
   col=alpineMix(col,[95,91,108],strata*(.19+.54*bankWeight));
   if(!bank){const path=Math.exp(-Math.pow((X-.51)/(.06+.21*near),2));col=alpineMix(col,[13,20,33],path*(.35+.31*grit));}
  }
  const leak=Math.exp(-((X-1.02)**2*24+(Y-.80)**2*11));
  col=alpineMix(col,[136,65,24],leak*.31);
  const grain=(stageHash(Math.floor(x*W),Math.floor(y*H),2985)-.5)*2.2;
  for(let j=0;j<3;j++)d[i+j]=Math.round(clamp(col[j]+grain,0,255));d[i+3]=255;
 });return bg;
}
export function alpineResonanceBands(s){
 const raw=Array.from({length:64},(_,i)=>clamp(Number(s.bands?.[i])||0));
 const bass=clamp(.52*(s.bass||0)+.28*(s.sub||0)+.20*(s.beat||0)),attack=clamp(.55*(s.onset||0)+.45*(s.beat||0));
 const bands=raw.map((v,i)=>{const a=raw[Math.max(0,i-1)],b=raw[Math.min(63,i+1)];return clamp((.56*v+.22*(a+b)+.30*Math.max(0,v-(a+b)*.5))*(i<18?1.18:i>=45?1.24:1.08));});
 const ranges=[[0,7],[8,17],[18,30],[31,45],[46,63]];
 const groups=ranges.map(([lo,hi])=>{let max=0,sum=0;for(let i=lo;i<=hi;i++){max=Math.max(max,bands[i]);sum+=bands[i];}return .74*max+.26*sum/(hi-lo+1);});
 const bed=.68*Math.max(...bands)+.32*bands.reduce((n,v)=>n+v,0)/64;
 return {bands,groups,bass,attack,bed,energy:clamp(s.energy||0)};
}
export function alpineResonancePoint(l,s,t,ring,angle,prepared=null){
 const a=prepared||alpineResonanceBands(s),q=angle,scale=[1,.646,.375][ring],phase=t*(.34+ring*.037)+ring*.94;
 // Persistent asymmetry plus independent bending; phase changes deform the
 // outline rather than rotating its whole tilted silhouette.
 const harmonic=[.078,.083,.071][ring]*Math.sin(q*3+phase)+.041*Math.sin(q*2-phase*.62+ring*.87)+.024*Math.sin(q*5+phase*.56+ring)+[.039,.059,.048][ring]*Math.cos(2*q+1.04)+.022*Math.cos(4*q+.38*ring);
 const f=((q/(Math.PI*2)%1+1)%1)*64,i=Math.floor(f)%64,j=(i+1)%64,v=a.bands[i]*(1-(f-Math.floor(f)))+a.bands[j]*(f-Math.floor(f));
 const reactive=(.031*a.bass*Math.sin(q*3-phase*1.2)+.050*v+.015*a.attack*Math.sin(q*4+phase))*([1,.84,.72][ring]);
 const r=scale*(1+harmonic+reactive),ry=l.r*[.773,.834,.955][ring];
 const dx=l.r*r*Math.cos(q),dy=ry*r*Math.sin(q);
 return {x:l.cx+dx-dy*[.035,.13,.10][ring]+l.r*.010*ring*Math.sin(q*2+phase),y:l.ringCenters[ring]+dy+l.ry*.010*ring*Math.cos(q*3-phase),v};
}
export function alpineResonanceSpectrum(l,s,t,ring){
 const a=alpineResonanceBands(s),n=[356,256,180][ring],out=[];
 // Bright sectors stay mainly upper-right, upper-left, bottom and left.
 // Their strength follows separate frequency groups; the deformation evolves
 // independently and only drifts the light along the contour locally.
 const centers=[[5.30,4.05,1.39,2.93,5.91],[.85,4.38,1.55,2.90,5.60],[5.15,4.52,2.28,3.06,.92]][ring],gains=[1,.92,.74,.70,.88];
 const sectors=centers.map((value,k)=>({center:value+.17*Math.sin(t*.76+k*1.9+ring*.65)+ring*.13,strength:a.groups[k]*gains[k]*(.64+.36*a.bass+.35*a.attack),width:.017+.010*(k%2)}));
 for(let i=0;i<n;i++){
  const q=i/n*Math.PI*2,p=alpineResonancePoint(l,s,t,ring,q,a),prev=alpineResonancePoint(l,s,t,ring,q-.003,a),next=alpineResonancePoint(l,s,t,ring,q+.003,a);
  const dx=next.x-prev.x,dy=next.y-prev.y,len=Math.hypot(dx,dy)||1,nx=dy/len,ny=-dx/len;
  let local=0;
  for(let k=0;k<5;k++){
   const {center,strength,width}=sectors[k];
   const dist=Math.atan2(Math.sin(q-center),Math.cos(q-center));
   // A broad shoulder and a narrow bright crest follow the same frequency
   // group; the glow cannot travel independently of the actual bars.
   const crest=Math.exp(-dist*dist/width),shoulder=Math.exp(-dist*dist/(width*3.2));
   local=Math.max(local,(.77*crest+.23*shoulder)*strength);
  }
  // Shared envelope comes only from measured bands, preserving silence and local accents.
  const level=clamp(.30*p.v+.16*a.bed+.54*local),peak=Math.pow(level,.92),base=l.u*[.0054,.0025,.0019][ring];
  const height=base+l.u*[.120,.059,.041][ring]*peak*(.76+.16*a.bass+.13*a.attack);
  out.push({x:p.x,y:p.y,nx,ny,height,level,base,ring,angle:q});
 }return out;
}
// The reference has soft, spatially coherent flashes over adjacent ticks.
 // Locate strict local maxima on the closed ring, including its seam.
 export function alpineResonanceFlashPeaks(bars){
  const n=bars.length;if(n<3)return [];
  const peaks=[];
  for(let i=0;i<n;i++){
   const p=bars[i],prev=bars[(i+n-1)%n],next=bars[(i+1)%n];
   if(p.level>=.24&&p.level>prev.level&&p.level>=next.level)peaks.push(p);
  }
  const spacing=Math.max(2,Math.round(n*.032)),chosen=[];
  for(const p of peaks.sort((a,b)=>b.level-a.level)){
   if(chosen.every(q=>Math.abs(Math.atan2(Math.sin(p.angle-q.angle),Math.cos(p.angle-q.angle)))>=spacing*2*Math.PI/n))chosen.push(p);
   if(chosen.length===7)break;
  }
  return chosen;
 }
 function alpineResonanceRings(c,l,s,t){
 const audio=alpineResonanceBands(s);
 c.save();c.globalCompositeOperation='screen';
 for(let ring=0;ring<3;ring++){
  const bars=alpineResonanceSpectrum(l,s,t,ring),closed=bars.map(p=>[p.x,p.y]);closed.push(closed[0]);
  // Local contour fog is drawn in two broad passes, not one costly blur per bar.
  c.save();c.shadowColor='#287fc7';c.shadowBlur=l.u*(.023+.012*audio.energy);
  line(c,closed,'rgba(26,104,166,'+(.12+.09*audio.energy)+')',l.u*(ring===0?.013:.007));c.restore();
  line(c,closed,'rgba(58,141,195,.17)',Math.max(.48,l.u*.00085));
  // Draw compact tangent-aligned light pools behind the discrete white ticks.
  // Their positions derive from the same normals and audio envelope as the bars.
  for(const p of alpineResonanceFlashPeaks(bars)){
   const strength=clamp((p.level-.24)/.76),x=p.x+p.nx*p.height*.18,y=p.y+p.ny*p.height*.18;
   c.save();c.translate(x,y);c.rotate(Math.atan2(p.ny,p.nx)+Math.PI/2);
   const width=l.u*[.086,.059,.041][ring]*(.55+.55*strength),depth=l.u*[.043,.029,.021][ring]*(.65+.65*strength);
   nightDriveGlow(c,0,0,width,depth,'45,151,225',.24*strength);
   nightDriveGlow(c,0,0,width*.58,depth*.58,'164,225,255',.28*strength);
   c.restore();
  }
  // Batch bars by opacity; preserve fine cyan-white tick edges and the measured
  // soft body of strong flashes. Each bar grows both inward and outward.
  for(let bucket=0;bucket<8;bucket++){
   const group=bars.filter(p=>Math.min(7,Math.floor(p.level*8))===bucket);if(!group.length)continue;
   const level=(bucket+.5)/8,alpha=.46+.50*Math.sqrt(level);
   if(bucket>=2){
    c.save();c.beginPath();for(const {x,y,nx,ny,height} of group){c.moveTo(x-nx*height*.28,y-ny*height*.28);c.lineTo(x+nx*height*.72,y+ny*height*.72);}
    c.strokeStyle='rgba(44,154,222,'+(.38+.33*level)+')';c.lineWidth=l.u*.0062;c.shadowColor='#54b7f3';c.shadowBlur=l.u*(.014+.021*level);c.stroke();c.restore();
   }
   c.beginPath();for(const {x,y,nx,ny,height} of group){c.moveTo(x-nx*height*.29,y-ny*height*.29);c.lineTo(x+nx*height*.71,y+ny*height*.71);}
   c.strokeStyle='rgba(137,202,236,'+alpha+')';c.lineWidth=Math.max(.58,l.u*(ring===0?.00155:.00124));c.stroke();
   if(bucket>=2){c.beginPath();for(const {x,y,nx,ny,height} of group){c.moveTo(x-nx*height*.15,y-ny*height*.15);c.lineTo(x+nx*height*.52,y+ny*height*.52);}c.strokeStyle='rgba(223,245,255,'+(.46+.48*level)+')';c.lineWidth=Math.max(.44,l.u*.00084);c.stroke();}
  }
 }
 for(let i=0;i<104;i++){
  const a=stageHash(i,1,2991)*Math.PI*2+t*.018,rad=.16+stageHash(i,2,2992)*1.02,ph=t*(.26+.18*stageHash(i,3,2993))+i*1.7;
  const x=l.cx+l.r*rad*Math.cos(a),y=l.cy+l.ry*rad*Math.sin(a),alpha=(.045+.13*stageHash(i,4,2994))*(.56+.44*Math.sin(ph)**2);
  c.fillStyle='rgba(124,185,226,'+alpha+')';c.beginPath();c.arc(x,y,Math.max(.35,l.u*(.0006+.00075*stageHash(i,5,2995))),0,Math.PI*2);c.fill();
 }
 c.restore();
}

const alpinePhotoCache=new WeakMap();
function alpinePhotoPatch(c,art,sx,sy,sw,sh,bw=art.width,bh=art.height){
 const scale=Math.min(2,Math.max(1,art.width/bw)),w=Math.round(256*scale),h=Math.round(160*scale),tile=stageCanvas(c,w,h),g=tile.getContext('2d');
 recoveryAtlasDraw(g,art,bw,bh,sx,sy,sw,sh,0,0,w,h);
 g.globalCompositeOperation='destination-in';
 g.fillStyle=grad(g,0,0,w,0,[[0,'#0000'],[.20,'#000b'],[.42,'#000f'],[.62,'#000f'],[.82,'#000b'],[1,'#0000']]);g.fillRect(0,0,w,h);
 g.fillStyle=grad(g,0,0,0,h,[[0,'#0000'],[.22,'#000b'],[.48,'#000f'],[.68,'#000e'],[1,'#0000']]);g.fillRect(0,0,w,h);
 g.globalCompositeOperation='source-over';return tile;
}
function alpinePhotoLayers(c,art){
 let cached=alpinePhotoCache.get(art);if(cached)return cached;
 const size=Math.min(1254,Math.max(512,art.width)),base=stageCanvas(c,size,size),g=base.getContext('2d'),sky=stageCanvas(c,size,size),sk=sky.getContext('2d');
 recoveryAtlasDraw(g,art,512,512,0,0,256,256,0,0,size,size);
 // Generated sky and solar backlight are composited only behind the fixed mountain skyline.
 recoveryAtlasDraw(sk,art,512,512,256,0,256,224,0,0,size,size*.73);
 const sun=alpinePhotoPatch(c,art,384,306,128,116,512,512);
 sk.globalAlpha=.72;sk.drawImage(sun,size*.48,size*.15,size*.57,size*.48);sk.globalAlpha=1;
 const mask=stageCanvas(c,size,size),mg=mask.getContext('2d'),ridge=[.438,.409,.436,.482,.516,.534,.550,.548,.541,.548,.535,.548,.539,.539,.530,.542,.530];
 for(let i=0;i<128;i++){
  const u=(i+.5)/128*(ridge.length-1),j=Math.floor(u),f=u-j,y=(ridge[j]*(1-f)+ridge[Math.min(j+1,ridge.length-1)]*f)*size;
  mg.fillStyle=grad(mg,0,0,0,size,[[0,'#000f'],[Math.max(0,y/size-.045),'#000f'],[y/size,'#0000'],[1,'#0000']]);mg.fillRect(Math.floor(i*size/128),0,Math.floor((i+1)*size/128)-Math.floor(i*size/128),size);
 }
 sk.globalCompositeOperation='destination-in';sk.drawImage(mask,0,0);sk.globalCompositeOperation='source-over';g.drawImage(sky,0,0);
 const cloud=alpinePhotoPatch(c,art,256,12,184,152,512,512),fog=alpinePhotoPatch(c,art,0,350,256,148,512,512);
 cached={base,cloud,fog};alpinePhotoCache.set(art,cached);return cached;
}
export function alpinePhotoAtmosphere(t){
 const phase=(speed,offset)=>((t*speed+offset)%1+1)%1;
 const clouds=Array.from({length:2},(_,i)=>{const p=phase(.027,i*.50);return {x:-.66+1.72*p,y:.018+i*.073+.012*Math.sin(p*Math.PI*2),width:.76,height:.32,alpha:.24*Math.sin(Math.PI*p)**2};});
 const fog=Array.from({length:3},(_,i)=>{const p=phase(.065,i/3);return {x:.015+.36*p,y:.421+.205*p+.009*Math.sin(p*Math.PI*2+i),width:.29+.20*p,height:.092+.040*p,alpha:(.29+.10*p)*Math.sin(Math.PI*p)**2};});
 return {clouds,fog};
}
function alpinePhotoBackdrop(c,l,t,art){
 const layers=alpinePhotoLayers(c,art),{w,h}=l,a=alpinePhotoAtmosphere(t);
 c.drawImage(layers.base,0,0,w,h);
 c.save();c.beginPath();c.rect(0,0,w,h*.396);c.clip();
 for(const p of a.clouds){c.globalAlpha=p.alpha;c.drawImage(layers.cloud,w*p.x,h*p.y,w*p.width,h*p.height);}
 c.restore();c.save();c.globalCompositeOperation='screen';
 for(const p of a.fog){c.globalAlpha=p.alpha;c.drawImage(layers.fog,w*p.x,h*p.y,w*p.width,h*p.height);}
 c.restore();
}

function alpineResonance(c,w,h,s,t,m,img={}){
 const l=alpineResonanceLayout(w,h),art=img['alpine-art.webp'];
 if(recoveryAtlasSize(art,512,512))alpinePhotoBackdrop(c,l,t,art);else c.drawImage(alpineResonanceBackdrop(c,l),0,0,w,h);
 alpineResonanceRings(c,l,s,t);
 const v=c.createRadialGradient(l.cx,h*.44,l.u*.25,l.cx,h*.44,Math.max(w,h)*.73);v.addColorStop(0,'#00000000');v.addColorStop(.66,'#00000000');v.addColorStop(1,'#00000028');c.fillStyle=v;c.fillRect(0,0,w,h);
 c.save();c.shadowColor='#b7cbeb';c.shadowBlur=l.u*.004;amberTunnelCaption(c,m,'title',l.title,'400','#cbd7e8',.30);c.restore();
 amberTunnelCaption(c,m,'subtitle',l.subtitle,'400','#397f9f',.43);
 const clock=whiteReliefClock(t,s.duration),x=l.cx-l.progressW/2,y=l.progressY,xx=x+l.progressW*clock.fraction;
 line(c,[[x,y],[x+l.progressW,y]],'#174d66',Math.max(.65,l.u*.0014));
 if(clock.fraction>0){c.save();c.shadowColor='#29b8f3';c.shadowBlur=l.u*.009;line(c,[[x,y],[xx,y]],'#41add9',Math.max(.8,l.u*.0022));c.shadowBlur=0;c.restore();nightDriveGlow(c,xx,y,l.u*.012,l.u*.006,'66,192,245',.48);}
}


// 30 — Storm haze: original procedural cloud illumination and dark backlit mark.
export function stormHazeLayout(w,h){
 const u=Math.min(w,h),gw=Math.min(w*(w/h<1.3?.84:.49),h*.94),cx=w*.50,cy=h*.505,mark=gw*.29,gap=gw*.033,tw=gw-mark-gap;
 return {w,h,u,cx,cy,mark:{x:cx-gw/2+mark/2,y:cy,w:mark,h:mark},title:{x:cx+gw/2-tw/2,y:cy,w:tw,h:mark*.51,size:mark*.77}};
}
export function stormHazeDrive(s){
 const bands=Array.from({length:64},(_,i)=>clamp(Number(s.bands?.[i])||0));
 const groups=Array.from({length:5},(_,j)=>{const a=bands.slice(Math.floor(j*64/5),Math.floor((j+1)*64/5));return .72*Math.max(...a)+.28*a.reduce((n,v)=>n+v,0)/a.length;});
 return {groups,attack:clamp(.50*(s.onset||0)+.32*(s.beat||0)+.18*(s.bass||0)),energy:clamp(s.energy||0)};
}
// Five cloud regions; twenty independent original discharge images.
// Time chooses geometry, never creates musical energy.
const stormAnchors=[[.18,.20],[.79,.19],[.12,.72],[.83,.79],[.56,.12]];
export function stormHazeBoltRect(i){
 const j=((Math.floor(i)%20)+20)%20,row=Math.floor(j/5),edges=[109,146,182,220,264];
 return {sx:(j%5)*80+1,sy:edges[row]+1,sw:78,sh:edges[row+1]-edges[row]-2};
}
export function stormHazePackets(s,t){
 const a=stormHazeDrive(s),out=[],time=Math.max(0,Number(t)||0),slot=Math.floor(time/.32),phase=time/.32-slot;
 const pulse=clamp((a.attack-.30)/.52);
 const scores=a.groups.map((v,j)=>v*(.58+.42*Math.sin(time*.67+j*2.399)**2));
 const strongest=Math.max(...scores);
 for(let j=0;j<5;j++){
  const turn=time*(.20+j*.027)+j*1.71,angle=time*(.27+j*.043)+j*2.399,anchor=stormAnchors[j];
  const x=clamp(anchor[0]+.10*Math.sin(angle)),y=clamp(anchor[1]+.09*Math.cos(turn));
  const preference=strongest>0?Math.pow(scores[j]/strongest,5):0;
  const level=clamp(a.groups[j]*(.26+.33*preference)+.18*a.attack*preference);
  const flash=Math.pow(pulse,1.25)*preference*clamp(a.groups[j]*1.4);
  const bolt=(slot*7+j*3)%20,seed=stageHash(slot,j,3301);
  // Hold shape during each discharge; reduce brightness near the transition.
  const envelope=.56+.44*Math.sin(Math.PI*phase)**.65;
  const flicker=envelope*(.76+.24*Math.sin(phase*13+seed*6.28)**2);
  const strikeX=clamp(x+.15*(stageHash(slot,j,3302)-.5)),strikeY=clamp(y+.12*(stageHash(slot,j,3303)-.5));
  out.push({x,y,angle:.20*Math.sin(angle*.73+j),size:.32+.09*Math.sin(turn*.82+j),level,flash,bolt,strikeX,strikeY,flicker,flip:seed<.5?-1:1,rotation:(seed-.5)*.42});
 }return out;
}
function stormHazeTexture(c,j){
 return stageTexture(c,'storm-haze-cloud-v2:'+j,256,256,(d,i,x,y)=>{
  const X=x-.5,Y=y-.5,r=Math.hypot(X,Y)*2,warp=alpineNoise(x*3.1,y*3.1,3100+j*11)-.49;
  const wyWarp=alpineNoise(x*3.7+2,y*3.9,3109+j*11)-.49;
  const wx=x*6.4+warp*2.1,wy=y*6.4+wyWarp*2.3;
  const mass=alpineNoise(wx,wy,3101+j*11),coarse=alpineNoise(x*3.1+warp,y*3.4-wyWarp,3102+j*11),fine=alpineNoise(wx*3.1,wy*3.1,3103+j*11);
  const v=.66*mass+.34*coarse;
  // Thick dark cavities and broken narrow rims, rather than an even network.
  const rim=Math.exp(-Math.pow((v-.47)/.044,2))*(.32+.68*fine),body=clamp((v-.42)*3.2),edge=Math.pow(clamp(1-r*r),1.6);
  const crevice=clamp((coarse-.29)*3.1),a=(rim*.83+body*.38)*edge*crevice;
  d[i]=Math.round(3+rim*9);d[i+1]=Math.round(48+rim*116+body*22);d[i+2]=Math.round(97+rim*126+body*23);d[i+3]=Math.round(clamp(a)*255);
 });
}
// Cache decoded cloud tiles, not individual frame images.
const stormCloudCache=new WeakMap();
function stormHazePhotoTiles(c,art){
 let tiles=stormCloudCache.get(art);if(tiles)return tiles;
 tiles=Array.from({length:5},(_,j)=>alpinePhotoPatch(c,art,j*72,2,112,104,400,264));
 stormCloudCache.set(art,tiles);return tiles;
}
function stormHazeFallbackBolt(c,p,r,f){
 // Legacy imported presets still get a real branching channel.
 const points=[[0,-.54*r]];
 for(let i=1;i<=12;i++)points.push([(stageHash(p.bolt,i,3312)-.5)*r*.72,(-.54+i*.09)*r]);
 c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
 for(const k of [3,6,9]){const [x,y]=points[k],direction=stageHash(p.bolt,k,3313)<.5?-1:1;c.moveTo(x,y);for(let j=1;j<=4;j++)c.lineTo(x+direction*r*(.08*j+.055*stageHash(p.bolt,k+j,3314)),y+r*j*.065);}
 c.lineJoin='round';c.lineCap='round';c.strokeStyle='rgba(10,104,235,'+(.24*f)+')';c.lineWidth=r*.037;c.stroke();c.strokeStyle='rgba(165,232,255,'+(.86*f)+')';c.lineWidth=Math.max(.75,r*.007);c.stroke();
}
function stormHazeClouds(c,l,s,t,art){
 const {w,h,u}=l,packets=stormHazePackets(s,t);
 c.fillStyle='#081b32';c.fillRect(0,0,w,h);
 const v=c.createRadialGradient(w*.50,h*.48,u*.04,w*.50,h*.48,Math.max(w,h)*.63);
 v.addColorStop(0,'#0a223b');v.addColorStop(.57,'#0a1c32');v.addColorStop(1,'#08182d');c.fillStyle=v;c.fillRect(0,0,w,h);
 const generated=recoveryAtlasSize(art,400,264),tiles=generated?stormHazePhotoTiles(c,art):null;
 const cloud=(p,j,opacity,front=false)=>{
  const r=u*p.size,tex=tiles?tiles[j]:stormHazeTexture(c,j);
  c.save();c.translate(p.x*w,p.y*h);c.rotate(p.angle);c.globalAlpha=clamp(opacity);
  c.drawImage(tex,-r*1.55+(front?r*.10*Math.sin(t*.34+j):0),-r*.98,r*3.10,r*1.96);c.restore();
 };
 // Distant clouds, lightning and foreground clouds are independent layers.
 c.save();c.globalCompositeOperation='screen';
 for(let j=0;j<packets.length;j++)cloud(packets[j],j,.045+.48*packets[j].level);
 for(let j=0;j<packets.length;j++){
  const p=packets[j],r=u*p.size,f=p.flash*p.flicker;if(f<=0)continue;
  c.save();c.translate(p.strikeX*w,p.strikeY*h);c.rotate(p.rotation);c.scale(p.flip,1);
  if(generated){
   const {sx,sy,sw,sh}=stormHazeBoltRect(p.bolt);
   const bw=r*2.65,bh=bw*sh/sw;c.globalAlpha=clamp(f*1.12);recoveryAtlasDraw(c,art,400,264,sx,sy,sw,sh,-bw/2,-bh/2,bw,bh);
  }else stormHazeFallbackBolt(c,p,r,f);
  c.restore();
  // The same irregular cloud surface is illuminated, without a white disk.
  cloud(p,j,.65*f);
 }
 c.restore();
 c.save();
 for(let j=0;j<packets.length;j++){const p=packets[j];cloud(p,j,.09+.17*p.level+.26*p.flash*p.flicker,true);}
 c.globalCompositeOperation='screen';
 for(let j=0;j<packets.length;j++){const p=packets[j];cloud(p,j,.025+.12*p.level+.37*p.flash*p.flicker,true);}
 nightDriveGlow(c,l.cx,l.cy,l.title.w*.98,l.mark.h*1.04,'0,79,145',.21+.13*stormHazeDrive(s).energy);c.restore();
}
function stormHazeMark(c,b,a){drawSonoMark(c,b.x,b.y,b.w*.91,b.h*.94,'storm',{glow:b.w*(.09+.035*a.energy)});}

function stormHazeTitle(c,l,m,a){
 const b=l.title;if(!m.title)return;
 withTextField(c,m,'title',b,font=>{
  c.save();c.translate(b.x,b.y);c.font='900 '+b.size+'px '+(font||'"Arial Narrow", "DejaVu Sans", Arial, sans-serif');c.textAlign='center';c.textBaseline='middle';
  const text=String(m.title).replace(/[\r\n]+/g,' '),metrics=c.measureText(text),width=metrics.width||1;
  const ink=(metrics.actualBoundingBoxAscent||0)+(metrics.actualBoundingBoxDescent||0)||b.size*.74;
  const sx=Math.min(1,b.w*.99/width),sy=clamp(b.h/ink,.72,1.35);
  c.scale(sx,sy);
  // Actual glyph ink height is fitted separately from width; a condensed
  // headline must not turn into a short line when the title gets longer.
  c.lineJoin='round';c.lineWidth=l.u*.0041;c.strokeStyle='rgba(13,96,145,.58)';c.shadowColor='#087cbb';c.shadowBlur=l.u*(.032+.009*a.energy);
  c.fillStyle='#071827';c.strokeText(text,0,0);c.fillText(text,0,0);c.shadowBlur=0;
  const face=c.createLinearGradient(0,-b.size*.5,0,b.size*.5);face.addColorStop(0,'#081a29');face.addColorStop(.62,'#071827');face.addColorStop(1,'#0a2336');
  c.fillStyle=face;c.fillText(text,0,0);
  const rim=c.createLinearGradient(0,-b.size*.5,0,b.size*.5);rim.addColorStop(0,'rgba(42,147,201,.80)');rim.addColorStop(.53,'rgba(14,58,92,.58)');rim.addColorStop(1,'rgba(24,117,165,.80)');
  c.strokeStyle=rim;c.lineWidth=l.u*.0012;c.strokeText(text,0,0);c.restore();
 });
}
function stormHaze(c,w,h,s,t,m,img={}){const l=stormHazeLayout(w,h),a=stormHazeDrive(s);stormHazeClouds(c,l,s,t,img['storm-art.webp']);stormHazeMark(c,l.mark,a);stormHazeTitle(c,l,m,a);}


// 31 — Mystic candle. Independent generated room, wax, metal, flame and storm layers.
export function mysticCandleLayout(w,h){
 const k=Math.min(h/602,w/420),cx=w*.5,cy=h*.5;
 const box=(x,y,bw,bh)=>({x:cx+(x-539)*k,y:cy+(y-301)*k,w:bw*k,h:bh*k});
 return {w,h,k,cx,cy,window:box(535,192,180,256),wax:box(539,300,40,125),holder:box(539,436,150,176),base:box(539,499,149,40),title:{...box(539,447,330,48),size:48*k}};
}
export function mysticCandleDrive(s,t){
 const bands=Array.from({length:64},(_,i)=>clamp(Number(s.bands?.[i])||0));
 const groups=Array.from({length:4},(_,i)=>{const a=bands.slice(i*16,i*16+16);return .68*Math.max(...a)+.32*a.reduce((p,v)=>p+v,0)/16;});
 const avg=groups.reduce((p,v)=>p+v,0)/4,attack=clamp(.56*(s.onset||0)+.29*(s.beat||0)+.15*(s.bass||0));
 const flame=clamp(.22+.09*Math.sin(t*8.1)+.065*Math.sin(t*13.7+1.2)+.32*avg+.42*attack);
 const hit=Math.pow(clamp((attack-.24)/.72),1.15);
 // Strong low-frequency attacks also produce blue lightning, never a face.
 const onset=clamp(s.onset||0),low=(groups[0]+groups[1])*.5,high=(groups[2]+groups[3])*.5;
 const lightning=hit*clamp(.64+.25*low+.38*high);
 const flare=clamp(Math.pow(hit,1.5)*(.48+.52*onset));
 return {groups,flame,attack,hit,lightning,flare,avg,lean:2.2*Math.sin(t*5.9)+1.2*Math.sin(t*12.2)};
}
export function mysticBoltRect(i){
 const j=((Math.floor(i)%12)+12)%12;
 return {sx:(j%6)*64+1,sy:112+Math.floor(j/6)*72+1,sw:62,sh:70};
}
export function mysticStormState(t,d){
 const time=Math.max(0,Number(t)||0),slot=Math.floor(time/.34),phase=time/.34-slot;
 const j=slot%12,seed=stageHash(slot,3,3290);
 const envelope=Math.pow(Math.sin(Math.PI*phase),.65);
 const flash=d.lightning*(.30+.70*envelope)*(.80+.20*Math.sin(phase*12+seed*6.28)**2);
 const strikes=[{bolt:(j*5)%12,x:463+145*stageHash(slot,1,3291),y:112+71*stageHash(slot,2,3292),scale:.78+.42*seed,flip:seed<.5?-1:1,flash}];
 if(d.lightning>.7)strikes.push({bolt:(j*5+7)%12,x:605-130*stageHash(slot,3,3293),y:120+58*stageHash(slot,4,3294),scale:.62+.19*seed,flip:seed<.5?1:-1,flash:flash*.44});
 const clouds=Array.from({length:6},(_,i)=>{
  const q=time*(.027+i*.003)+i/6,phase=q-Math.floor(q);
  return {tile:i,x:414+phase*205,y:79+i%3*40+8*Math.sin(time*.29+i),w:115+16*(i%3),h:74+8*(i%2),alpha:.32*Math.sin(Math.PI*phase)**2};
 });
 return {strikes,clouds};
}
function mysticWindowTexture(c){
 return stageTexture(c,'mystic-candle-window-v2',256,360,(d,i,x,y)=>{
  const warp=alpineNoise(x*3,y*3,3210)-.5,n=alpineNoise(x*5+warp*2,y*6-warp,3211),f=stageNoise(x*61,y*82,3212);
  const haze=clamp((n-.23)*1.9),fade=1-.32*y,tree=stageNoise(x*41,0,3213),sil=y>.93-.12*tree-.04*stageNoise(x*97,0,3214);
  const grain=(stageHash(Math.floor(x*256),Math.floor(y*360),3215)-.5)*11;
  const streak=clamp((stageNoise(x*140,y*3,3216)-.69)*4)*9;
  const glass=stageNoise(x*17,y*22,3218),rim=Math.pow(Math.abs(x-.5)*2,5),q=(sil?.18+.13*f:1)*(1-.31*rim);
  d[i]=Math.round(clamp((28+64*haze*fade+grain+streak+glass*9)*q,0,255));
  d[i+1]=Math.round(clamp((36+71*haze*fade+grain+streak+glass*10)*q,0,255));
  d[i+2]=Math.round(clamp((43+83*haze*fade+grain+streak+glass*12)*q,0,255));d[i+3]=255;
 });
}
function mysticWindowCloud(c){
 return stageTexture(c,'mystic-candle-storm-v2',256,360,(d,i,x,y)=>{
  const a=alpineNoise(x*5+alpineNoise(x*3,y*4,3220)*2,y*7,3221),b=alpineNoise(x*18,y*22,3222);
  const edge=Math.exp(-Math.pow((a-.49)/.047,2)),mass=clamp((a-.35)*2.7),alpha=clamp((edge*.91+mass*.28)*(.4+.6*b)*Math.exp(-Math.pow((y-.18)/.33,2)));
  d[i]=Math.round(20+edge*115);d[i+1]=Math.round(84+edge*146);d[i+2]=Math.round(139+edge*116);d[i+3]=Math.round(alpha*255);
 });
}
// Legacy imported versions still get branching blue flashes without any apparition.
function mysticLightningChannel(c,strike){
 const {x,y,flash,bolt,scale,flip}=strike;if(flash<=0)return;
 c.save();c.translate(x,y);c.scale(flip*scale,scale);
 stormHazeFallbackBolt(c,{bolt},61,flash);c.restore();
}
const mysticCloudCache=new WeakMap();
function mysticCloudTiles(c,art){
 let tiles=mysticCloudCache.get(art);if(tiles)return tiles;
 tiles=Array.from({length:6},(_,i)=>alpinePhotoPatch(c,art,112+(i%3)*90+1,Math.floor(i/3)*56+1,88,54,384,256));
 mysticCloudCache.set(art,tiles);return tiles;
}
const mysticBoltCache=new WeakMap();
function mysticBoltTiles(c,art){
 let tiles=mysticBoltCache.get(art);if(tiles)return tiles;
 tiles=Array.from({length:12},(_,i)=>{
  const r=mysticBoltRect(i),scale=Math.min(3,Math.max(1,art.width/384)),w=Math.round(64*scale),h=Math.round(72*scale),tile=stageCanvas(c,w,h),g=tile.getContext('2d');
  recoveryAtlasDraw(g,art,384,256,r.sx,r.sy,r.sw,r.sh,0,0,w,h);
  g.globalCompositeOperation='destination-in';
  g.fillStyle=grad(g,0,0,w,0,[[0,'#0000'],[.14,'#000f'],[.86,'#000f'],[1,'#0000']]);g.fillRect(0,0,w,h);
  g.fillStyle=grad(g,0,0,0,h,[[0,'#0000'],[.12,'#000f'],[.88,'#000f'],[1,'#0000']]);g.fillRect(0,0,w,h);
  g.globalCompositeOperation='source-over';return tile;
 });mysticBoltCache.set(art,tiles);return tiles;
}
function mysticPaneClip(c,skyOnly=false){
 const bottom=skyOnly?278:313;c.beginPath();
 for(const [x,w] of [[446,89],[543,81]]){c.rect(x,79,w,116);c.rect(x,202,w,bottom-202);}c.clip();
}
function mysticPhotoWindow(c,t,d,art){
 const state=mysticStormState(t,d),tiles=mysticCloudTiles(c,art),bolts=mysticBoltTiles(c,art);
 recoveryAtlasDraw(c,art,384,256,0,0,112,112,431,58,208,274);
 // Preserve the wood frame and distant town; animate only the window glass.
 c.save();mysticPaneClip(c,true);
 c.fillStyle='rgba(5,12,20,.39)';c.fillRect(445,77,180,203);
 c.save();c.globalCompositeOperation='screen';
 for(const q of state.clouds.slice(0,3)){c.globalAlpha=q.alpha*.53;c.drawImage(tiles[q.tile],q.x,q.y,q.w,q.h);}
 for(const s of state.strikes){
  if(s.flash<=0)continue;
  const bw=124*s.scale,bh=140*s.scale;
  c.save();c.translate(s.x,s.y);c.scale(s.flip,1);c.globalAlpha=clamp(s.flash*1.12);
  c.drawImage(bolts[s.bolt],-bw/2,-bh/2,bw,bh);c.restore();
  nightDriveGlow(c,s.x,s.y,77,62,'57,130,219',s.flash*.26);
 }c.restore();
 // Dense, independently drifting foreground clouds obscure the channels.
 for(const q of state.clouds.slice(3)){c.globalAlpha=q.alpha*.90;c.drawImage(tiles[q.tile],q.x,q.y,q.w,q.h);}
 c.globalAlpha=1;c.save();c.globalCompositeOperation='screen';
 for(const q of state.clouds){
  const illumination=state.strikes.reduce((v,s)=>Math.max(v,s.flash*Math.exp(-Math.pow((q.x+q.w*.5-s.x)/80,2)-Math.pow((q.y+q.h*.5-s.y)/65,2))),0);
  c.globalAlpha=clamp(q.alpha*.43+illumination*.73);c.drawImage(tiles[q.tile],q.x,q.y,q.w,q.h);
 }c.restore();c.restore();
 // Low fog drifts above the skyline without covering the town entirely.
 c.save();mysticPaneClip(c);c.globalCompositeOperation='screen';
 for(let i=0;i<2;i++){const x=421+35*Math.sin(t*.19+i*2.3);c.globalAlpha=.065+.035*Math.sin(t*.27+i)**2;c.drawImage(tiles[(i+4)%6],x,266+i*11,224,43);}
 c.globalAlpha=1;nightDriveGlow(c,540,212,86,124,'155,104,55',.10+d.flame*.20);
 c.restore();
}
function mysticCandleWindow(c,t,d){
 c.fillStyle='#0a0c0e';c.fillRect(326,35,430,23);
 c.fillStyle=grad(c,326,35,326,58,[[0,'#10161b'],[.34,'#15191b'],[1,'#060708']]);c.fillRect(326,35,430,23);
 c.fillStyle='#090a0a';c.fillRect(432,58,204,274);
 c.drawImage(mysticWindowTexture(c),445,65,180,256);
 c.save();c.beginPath();c.rect(445,65,180,256);c.clip();
 const storm=mysticStormState(t,d);
 if(d.lightning>.002){
  c.save();c.globalCompositeOperation='screen';
  for(const strike of storm.strikes)mysticLightningChannel(c,strike);
  c.globalAlpha=d.lightning*.65;c.drawImage(mysticWindowCloud(c),439+12*Math.sin(t*.8),57,194,260);
  c.restore();
 }
 c.save();c.globalCompositeOperation='screen';nightDriveGlow(c,540,211,93,129,'172,120,62',.12+d.flame*.25);c.restore();
 c.restore();
 // Glass and timber occlude the lightning.
 c.fillStyle=grad(c,435,0,449,0,[[0,'#08090a'],[.64,'#202326'],[1,'#08090a']]);c.fillRect(435,60,12,266);
 c.fillStyle=grad(c,623,0,635,0,[[0,'#242628'],[.4,'#111213'],[1,'#050607']]);c.fillRect(623,60,12,266);
 c.fillStyle=grad(c,0,63,0,96,[[0,'#11171b'],[.67,'#1b2227'],[.92,'#3a4448'],[1,'#101518']]);c.fillRect(445,65,180,31);
 c.fillStyle=grad(c,537,0,544,0,[[0,'#11181b'],[.42,'#667075'],[.67,'#222a2e'],[1,'#0d1418']]);c.fillRect(537,94,5,228);
 c.fillStyle=grad(c,0,201,0,211,[[0,'#151b1f'],[.34,'#7d8179'],[.57,'#383c3c'],[1,'#101517']]);c.fillRect(445,202,180,8);
 c.fillStyle=grad(c,0,316,0,332,[[0,'#303033'],[.24,'#18191b'],[1,'#08090a']]);c.fillRect(433,317,203,15);
 const light=.12+d.flame*.24+d.flare*.30+d.lightning*.14;
 c.fillStyle='rgba(151,148,132,'+clamp(light)+')';c.fillRect(446,203,177,1.1);c.fillRect(539,95,1.2,222);
 c.fillStyle='rgba(134,166,188,'+clamp(.12+d.lightning*.45)+')';c.fillRect(449,94,172,1.1);
}
function mysticMetal(c,d){
 // One connected stem and foot, with narrow specular bands on the curved metal.
 c.save();c.beginPath();c.moveTo(524,348);c.quadraticCurveTo(531,364,514,377);c.quadraticCurveTo(508,382,518,387);
 c.quadraticCurveTo(515,418,526,442);c.quadraticCurveTo(536,465,520,484);c.quadraticCurveTo(509,493,490,494);
 c.lineTo(587,494);c.quadraticCurveTo(565,487,558,477);c.quadraticCurveTo(546,459,552,441);c.quadraticCurveTo(561,410,559,387);
 c.quadraticCurveTo(569,383,561,375);c.quadraticCurveTo(550,363,553,348);c.closePath();
 c.fillStyle=grad(c,491,0,587,0,[[0,'#0b0b0c'],[.18,'#262521'],[.33,'#72706a'],[.42,'#b0a58d'],[.49,'#373330'],[.66,'#181817'],[.83,'#44413d'],[1,'#070808']]);c.fill();
 c.strokeStyle='#161615';c.lineWidth=1.4;c.stroke();
 for(const [y,rx] of [[353,15],[379,23],[386,22],[399,22],[416,20],[477,20]]){c.beginPath();c.ellipse(539,y,rx,3.3,0,0,Math.PI);c.strokeStyle='rgba(165,154,128,.25)';c.lineWidth=1.1;c.stroke();}
 c.beginPath();c.ellipse(539,505,74,19,0,0,Math.PI*2);c.fillStyle=grad(c,0,489,0,524,[[0,'#54504a'],[.28,'#292827'],[.60,'#0b0c0d'],[1,'#1b1b1b']]);c.fill();
 c.beginPath();c.ellipse(539,493,74,17,0,0,Math.PI*2);c.fillStyle=grad(c,470,478,608,510,[[0,'#111315'],[.23,'#313234'],[.49,'#111417'],[.72,'#b7b6b1'],[.83,'#58595a'],[1,'#121416']]);c.fill();
 c.beginPath();c.ellipse(539,493,61,11,0,0,Math.PI*2);c.strokeStyle='#171719';c.lineWidth=2;c.stroke();
 c.save();c.globalCompositeOperation='screen';
 for(const [x,y,rx,ry,f] of [[526,371,5,17,.65],[543,411,3,22,.21],[536,469,5,17,.45],[521,488,15,4,.38],[573,492,23,4,.85],[584,501,13,3,.64]])nightDriveGlow(c,x,y,rx,ry,'227,218,194',f*(.27+d.flame*.45+d.flare*.35));
 c.beginPath();c.ellipse(539,503,70,14,0,.10,Math.PI*.93);c.strokeStyle='rgba(143,144,143,.34)';c.lineWidth=1.2;c.stroke();
 c.restore();c.restore();
}
function mysticWax(c,t,d){
 c.save();c.beginPath();c.moveTo(524,245);c.bezierCurveTo(522,240,532,237,546,240);c.quadraticCurveTo(557,239,555,247);
 c.lineTo(552,346);c.quadraticCurveTo(539,355,524,348);c.lineTo(525,341);c.quadraticCurveTo(516,340,521,334);c.lineTo(523,265);c.quadraticCurveTo(516,258,524,245);c.closePath();
 c.fillStyle=grad(c,519,0,556,0,[[0,'#84857e'],[.18,'#c9c7b9'],[.44,'#e9e6d8'],[.72,'#b6b3a7'],[1,'#666966']]);c.fill();
 c.save();c.clip();c.fillStyle=grad(c,0,239,0,345,[[0,'rgba(255,201,117,.94)'],[.32,'rgba(255,162,70,.35)'],[1,'rgba(0,0,0,0)']]);c.fillRect(518,237,40,115);
 c.fillStyle=grad(c,0,254,0,346,[[0,'rgba(255,255,242,.46)'],[.8,'rgba(255,255,242,.12)'],[1,'rgba(255,255,242,0)']]);c.fillRect(526,258,2.5,78);
 for(const [x,y,h] of [[525,249,34],[549,249,18],[531,258,19]]){c.beginPath();c.moveTo(x-1.7,y);c.quadraticCurveTo(x-2.1,y+h*.7,x,y+h);c.quadraticCurveTo(x+2.2,y+h*.9,x+1.7,y);c.fillStyle='rgba(255,250,226,.30)';c.fill();}
 c.restore();
 c.beginPath();c.ellipse(539,244,14.7,4.3,0,0,Math.PI*2);c.fillStyle='#eae3cc';c.fill();
 c.beginPath();c.moveTo(540,243);c.quadraticCurveTo(538,237,540,230);c.strokeStyle='#3a2716';c.lineWidth=2;c.stroke();
 const h=39+18*d.flame+18*d.flare,x=540+d.lean*.5,y=239;
 c.save();c.globalCompositeOperation='screen';
 nightDriveGlow(c,x,y-24,129+52*d.flame+45*d.flare,140+66*d.flame+65*d.flare,'145,70,21',.28+.34*d.flame+.28*d.flare);
 nightDriveGlow(c,x,y-22,54+39*d.flame+46*d.flare,66+36*d.flame+55*d.flare,'255,141,32',.48+.31*d.flame+.21*d.flare);
 nightDriveGlow(c,x,y-23,22+12*d.flame+22*d.flare,36+12*d.flame+37*d.flare,'255,211,95',.69+.18*d.flame+.13*d.flare);
 c.beginPath();c.moveTo(540,y);c.bezierCurveTo(527,y-15,535+d.lean,y-h*.68,x+d.lean,y-h);c.bezierCurveTo(551,y-h*.58,550,y-12,540,y);c.closePath();
 c.fillStyle=grad(c,0,y-h,0,y,[[0,'#ffbf42'],[.25,'#fff4ab'],[.62,'#fffef0'],[1,'#fff3a3']]);c.fill();
 nightDriveGlow(c,x,y-24,10+15*d.flare,20+30*d.flare,'255,255,227',.83);
 nightDriveGlow(c,x,y-19,48+20*d.flare,89+25*d.flare,'255,251,211',Math.pow(d.flare,1.6)*.94);
 c.restore();c.restore();
}
const mysticDustSeeds=Array.from({length:92},(_,i)=>({
 x:150+778*stageHash(i,1,3241),y:stageHash(i,2,3242)*550,speed:3+5*stageHash(i,3,3243),
 r:.42+Math.pow(stageHash(i,4,3244),5)*12
}));
function mysticDust(c,t,d){
 c.save();c.globalCompositeOperation='screen';
 for(let i=0;i<mysticDustSeeds.length;i++){
  const seed=mysticDustSeeds[i],x=seed.x+14*Math.sin(t*.18+i*1.3),y=18+((seed.y-t*seed.speed)%550+550)%550;
  const r=seed.r,dist=Math.hypot((x-540)/330,(y-220)/260),light=Math.exp(-dist*dist*1.4);
  const fade=clamp(Math.min((y-18)/22,(568-y)/22)),alpha=(.028+.24*light+.14*d.flame*light+.20*d.flare*light)*(.60+.40*Math.sin(t*.37+i)**2)*fade;
  if(r>2.4)nightDriveGlow(c,x,y,r*1.5,r*1.5,'150,122,77',alpha*.55);else{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle='rgba(224,204,157,'+alpha+')';c.fill();}
 }c.restore();
}
function mysticCandleTitle(c,l,m){
 if(!m.title)return;const b=l.title;
 withTextField(c,m,'title',b,font=>{
  const text=String(m.title).replace(/[\r\n]+/g,' '),glyphs=typeof Intl!=='undefined'&&Intl.Segmenter?Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text),v=>v.segment):Array.from(text);
  c.save();c.translate(b.x,b.y);c.font='400 '+b.size+'px '+(font||'"DejaVu Sans", "Segoe UI", Arial, sans-serif');c.textAlign='center';c.textBaseline='middle';
  const widths=glyphs.map(g=>c.measureText(g).width),sum=widths.reduce((a,v)=>a+v,0)||1,sx=Math.min(.59,b.w*.98/sum);let x=-sum*sx/2;
  for(let i=0;i<glyphs.length;i++){const g=glyphs[i],w=widths[i]*sx;c.save();c.translate(x+w/2,b.size*.038*Math.sin(i*3.9));c.rotate(.045*Math.sin(i*4.7));c.scale(sx,1.22+.085*Math.sin(i*2.2));c.fillStyle='#e8e5dc';c.shadowColor='#000';c.shadowBlur=2*l.k;c.fillText(g,0,0);c.restore();x+=w;}
  c.restore();
 });
}
function mysticPhotoObjects(c,t,d,art){
 // Real photographed-style pieces stay anchored to their physical contact points.
 nightDriveGlow(c,539,519,92,15,'0,0,0',.52);
 recoveryAtlasDraw(c,art,320,160,0,0,144,160,464,348,150,176);
 recoveryAtlasDraw(c,art,320,160,145,1,46,158,519,237,40,125);
 c.save();c.globalCompositeOperation='screen';
 c.globalAlpha=.11+d.flame*.20+d.flare*.16;
 recoveryAtlasDraw(c,art,320,160,0,0,144,160,464,348,150,176);
 c.globalAlpha=.07+d.flame*.15;recoveryAtlasDraw(c,art,320,160,145,1,46,158,519,237,40,125);
 c.globalAlpha=1;
 const fx=540+d.lean*.24,fy=237;
 nightDriveGlow(c,fx,fy-25,119+48*d.flame+34*d.flare,130+55*d.flame+46*d.flare,'139,66,21',.25+.30*d.flame+.24*d.flare);
 nightDriveGlow(c,fx,fy-25,51+24*d.flame+25*d.flare,62+25*d.flame+31*d.flare,'255,140,28',.32+.25*d.flame+.20*d.flare);
 // The flame alone changes width, height and lean; its root remains at the wick.
 const fh=77+22*d.flame+20*d.flare,fw=65+10*Math.sin(t*9.7)+9*d.flame;
 c.save();c.translate(540,237);c.rotate(d.lean*.012);c.globalAlpha=.91+.09*d.flame;
 recoveryAtlasDraw(c,art,320,160,193,1,126,158,-fw/2,-fh*.875,fw,fh);c.restore();
 c.globalAlpha=1;nightDriveGlow(c,fx,fy-fh*.43,17+10*d.flare,32+15*d.flare,'255,231,149',.22+.38*d.flare);
 c.restore();
}
function mysticPhotoRoom(c,l,room){
 const {w,h,k,cx,cy}=l,rw=Math.max(w,1078*k),rh=602*k,x=cx-rw/2,y=cy-rh/2;
 const top=y+rh*42/252,bottom=y+rh*220/252;
 // Keep the tabletop aligned to the candle in every aspect. Extend only the dark edges.
 recoveryAtlasDraw(c,room,448,252,0,0,448,42,x,0,rw,top);
 recoveryAtlasDraw(c,room,448,252,0,42,448,178,x,top,rw,bottom-top);
 recoveryAtlasDraw(c,room,448,252,0,220,448,32,x,bottom,rw,h-bottom);
}
function mysticCandle(c,w,h,s,t,m,img={}){
 const l=mysticCandleLayout(w,h),d=mysticCandleDrive(s,t),room=img['mystic-room.webp'],objects=img['mystic-objects.webp'],weather=img['mystic-weather.webp'];
 c.fillStyle='#080808';c.fillRect(0,0,w,h);
 if(recoveryAtlasSize(room,448,252))mysticPhotoRoom(c,l,room);
 c.save();c.translate(l.cx,l.cy);c.scale(l.k,l.k);c.translate(-539,-301);
 // Low ambient warm light and subtle cold spill reveal, not flatten, the room.
 c.save();c.globalCompositeOperation='screen';
 nightDriveGlow(c,540,285,430,315,'64,38,18',.12+.12*d.flame);
 nightDriveGlow(c,540,177,310,225,'22,59,97',.09+d.lightning*.19);
 nightDriveGlow(c,540,516,152,26,'121,64,24',.12+.23*d.flame+.17*d.flare);
 c.restore();
 if(recoveryAtlasSize(weather,384,256))mysticPhotoWindow(c,t,d,weather);else mysticCandleWindow(c,t,d);
 if(recoveryAtlasSize(objects,320,160))mysticPhotoObjects(c,t,d,objects);else{mysticMetal(c,d);mysticWax(c,t,d);}
 mysticDust(c,t,d);
 c.restore();mysticCandleTitle(c,l,m);
}


// 32 — Blue rock signal: generated concert photo, live technical overlay and beat motion; no badge.
export function blueRockLayout(w,h){
 const k=Math.min(w/1074,h/604),cx=w/2,cy=h/2;
 const box=(x,y,bw,bh)=>({x:cx+(x-537)*k,y:cy+(y-302)*k,w:bw*k,h:bh*k});
 return {w,h,k,cx,cy,photo:box(527,254,656,344),wave:box(537,426,638,72),artist:{...box(537,483,330,25),size:21*k},track:{...box(537,533,490,64),size:64*k}};
}
export function blueRockDrive(s){
 const bands=Array.from({length:64},(_,i)=>clamp(Number(s.bands?.[i])||0));
 const mean=bands.reduce((a,b)=>a+b,0)/64,attack=clamp(.60*(s.onset||0)+.40*(s.beat||0));
 return {bands,mean,attack,light:clamp(.40*(s.energy||0)+.32*mean+.28*attack)};
}
export function blueRockTitleLevels(s){return blueRockTitleFromDrive(blueRockDrive(s));}
function blueRockTitleFromDrive(d){
 return {artist:.26+.43*d.light,track:.22+.78*Math.pow(clamp(d.attack*.90+d.light*.25),2.2)};
}
export function blueRockMotion(s,t){
 const time=Number.isFinite(t)?t:0,attack=clamp(.58*(s.onset||0)+.42*(s.beat||0)),bass=clamp(.65*(s.bass||0)+.35*(s.sub||0));
 // Only a genuine hit excites the camera; sustained bass cannot create a free-running shake.
 const hit=Math.pow(clamp((attack-.14)/.86),1.2),power=hit*(.68+.32*bass);
 if(!hit)return {hit:0,dx:0,dy:0,zoom:1};
 return {hit,dx:3.0*power*Math.sin(time*27.1),dy:2.2*power*Math.cos(time*23.3),zoom:1+.013*power};
}
function blueRockTracePoint(i,n){
 const u=i/(n-1),q=u*63,j=Math.floor(q),lobe=(center,width)=>Math.pow(Math.max(0,1-Math.abs(u-center)/width),2);
 return {u,q,j,left:lobe(.045,.046),right:lobe(.95,.050),secondary:lobe(.16,.044),middle:lobe(.42,.046)+lobe(.63,.040)+lobe(.85,.046)};
}
const blueRockTracePlan=Array.from({length:320},(_,i)=>blueRockTracePoint(i,320));
export function blueRockTrace(s,t,n=320){return blueRockTraceFromDrive(s,t,n,blueRockDrive(s));}
function blueRockTraceFromDrive(s,t,n,d){
 const out=[];
 const high=d.bands.slice(54).reduce((a,b)=>a+b,0)/10,low=d.bands.slice(0,7).reduce((a,b)=>a+b,0)/7;
 for(let i=0;i<n;i++){
  const {u,q,j,left,right,secondary,middle}=n===320?blueRockTracePlan[i]:blueRockTracePoint(i,n);
  const v=d.bands[j]*(1-(q-j))+d.bands[Math.min(63,j+1)]*(q-j);
  const envelope=Math.max(v,d.bands[Math.max(0,j-1)]*.46,d.bands[Math.min(63,j+1)]*.46);
  // Keep the fine horizontal line with separately growing lobes, not a solid bar.
  const fine=.82+.18*Math.abs(Math.sin(i*1.73+t*14)*Math.sin(i*.47-t*8.2));
  const waveform=clamp(Math.abs(Number(s.wave?.[Math.min(63,Math.floor(u*64))])||0));
  const crest=Math.pow(envelope,1.85)*(.18+.38*left+.23*right+.15*secondary+.17*middle);
  const localAttack=d.attack*((.84*left+.35*secondary)*low+.88*right*high+(.15+.28*middle)*envelope);
  const amp=clamp(.105*waveform+crest*fine+localAttack);
  out.push({u,amp});
 }return out;
}
function blueRockPath(c,commands,fill,stroke=null,width=1){
 c.beginPath();for(const [op,...args] of commands){if(op==='M')c.moveTo(...args);else if(op==='L')c.lineTo(...args);else if(op==='C')c.bezierCurveTo(...args);else if(op==='Q')c.quadraticCurveTo(...args);else c.closePath();}
 if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
let blueRockArtwork=null;
function blueRockPortrait(c){
 if(blueRockArtwork)return blueRockArtwork;
 const a=stageCanvas(c,656,344),g=a.getContext('2d');
 // Work in the same composition coordinates as the reference. The artwork
 // is an original illustration, not extracted reference frames.
 g.save();g.translate(-199,-82);
 g.fillStyle=grad(g,200,82,855,426,[[0,'#07111b'],[.42,'#102c3b'],[.75,'#0a2435'],[1,'#040e17']]);g.fillRect(199,82,656,344);
 for(let j=0;j<22;j++){
  const x=235+stageHash(j,1,3401)*600,y=96+stageHash(j,2,3402)*305,rx=26+stageHash(j,3,3403)*108;
  nightDriveGlow(g,x,y,rx,rx*.70,'67,134,169',.06+.13*stageHash(j,4,3404));
 }
 // Defocused spotlights and smoke, stationary with respect to the portrait.
 for(const [x,y,r,power] of [[340,190,23,1],[682,176,25,1],[361,168,7,.45]]){
  nightDriveGlow(g,x,y,r*3.7,r*3.7,'103,198,235',.36*power);
  const spot=g.createRadialGradient(x,y,0,x,y,r*1.22);
  spot.addColorStop(0,'rgba(210,239,248,'+power+')');spot.addColorStop(.70,'rgba(183,226,243,'+(.92*power)+')');spot.addColorStop(.87,'rgba(143,201,228,'+(.72*power)+')');spot.addColorStop(1,'rgba(103,174,208,0)');
  g.fillStyle=spot;g.fillRect(x-r*1.3,y-r*1.3,r*2.6,r*2.6);
 }
 // The bright cloud occupies the space immediately behind the lifted face.
 for(const [x,y,rx,ry,angle,p] of [[589,151,37,70,-.72,.85],[612,182,49,83,-.81,.86],[646,217,45,88,-.66,.74],[601,214,32,49,-.8,.42],[576,142,29,43,-.4,.44]]){
  g.save();g.translate(x,y);g.rotate(angle);nightDriveGlow(g,0,0,rx,ry,'173,224,245',p);g.restore();
 }
 // Long textured hair with broad silhouette, locks and individually lit curls.
 const hair=[['M',491,101],['C',471,88,442,94,425,111],['C',405,113,406,127,390,145],['C',378,153,392,168,376,185],['C',367,198,381,213,369,227],['C',351,251,365,269,350,286],['C',340,309,359,324,351,351],['C',380,345,411,326,433,304],['C',467,281,501,255,526,233],['C',553,209,582,153,557,122],['C',544,103,515,89,491,101],['Z']];
 blueRockPath(g,hair,grad(g,366,104,563,337,[[0,'#173b50'],[.32,'#132e40'],[.55,'#06121b'],[.78,'#294d60'],[1,'#07131b']]));
 g.save();blueRockPath(g,hair,null);g.clip();
 // Layered dark locks under finer highlight strands, with distinct curl phases.
 for(let j=0;j<118;j++){
  const x=404+stageHash(j,1,3430)*144,y=97+stageHash(j,2,3431)*58,len=105+stageHash(j,3,3432)*153;
  const sweep=40+stageHash(j,4,3433)*77,phase=stageHash(j,5,3434)*6.283;
  g.beginPath();g.moveTo(x,y);
  for(let k=1;k<=32;k++){const u=k/32;g.lineTo(x-sweep*u+12*Math.sin(u*23+phase)*Math.sin(u*Math.PI),y+len*u);}
  g.lineWidth=2+stageHash(j,6,3435)*5;g.strokeStyle=j%3===0?'rgba(75,133,160,.18)':'rgba(3,13,22,.26)';g.stroke();
 }
 for(let j=0;j<360;j++){
  const r=stageHash(j,1,3405),x=390+r*160,y=100+stageHash(j,2,3406)*66,len=85+stageHash(j,3,3407)*174,dx=-30-62*stageHash(j,4,3408);
  const wig=5+10*stageHash(j,5,3409);g.beginPath();g.moveTo(x,y);
  for(let k=1;k<=30;k++){const u=k/30;g.lineTo(x+dx*u+(wig*Math.sin(u*25+j)+3*Math.sin(u*47+j*.7))*Math.sin(u*Math.PI),y+len*u);}
  g.strokeStyle='rgba('+ (j%5===0?'103,158,182':'48,92,117')+','+(.13+.25*stageHash(j,6,3410))+')';g.lineWidth=.55+1.2*stageHash(j,7,3411);g.stroke();
 }g.restore();
 // Loose individual backlit curls break the smooth hair silhouette.
 for(let j=0;j<110;j++){
  const u=stageHash(j,1,3441),x=397-u*38+stageHash(j,2,3442)*24,y=129+u*171,phase=stageHash(j,3,3443)*6.283,len=20+stageHash(j,4,3444)*48;
  g.beginPath();g.moveTo(x,y);
  for(let k=1;k<=24;k++){const v=k/24;g.lineTo(x-12*v+5*Math.sin(v*14+phase)*Math.sin(Math.PI*v),y+len*v);}
  g.strokeStyle='rgba(112,174,199,'+(.09+.34*stageHash(j,5,3445))+')';g.lineWidth=.45+.65*stageHash(j,6,3446);g.stroke();
 }
 // Dark stage shirt, shoulder silhouette and a textured folded collar.
 const torso=[['M',471,240],['C',432,244,409,256,392,288],['L',334,426],['L',616,426],['C',603,374,597,313,568,277],['L',542,239],['Z']];
 blueRockPath(g,torso,grad(g,395,248,604,412,[[0,'#34576b'],[.24,'#1a3649'],[.54,'#102333'],[.79,'#17374b'],[1,'#08141e']]));
 g.save();blueRockPath(g,torso,null);g.clip();
 for(const [x,y,rx,ry,p] of [[431,283,48,98,.42],[541,352,29,76,.38],[370,407,36,75,.22]])nightDriveGlow(g,x,y,rx,ry,'67,113,138',p);
 for(let y=249;y<427;y+=2.7)for(let x=336;x<615;x+=3){const n=stageHash(Math.floor(x),Math.floor(y),3412),xx=x+Math.sin(y*.033+x*.014)*3+(Math.round(y/2.7)%2)*1.4;if(n>.24){g.fillStyle='rgba(115,161,184,'+(.026+.18*n)+')';g.fillRect(xx,y,.8+1.15*n,.65+.3*n);}}
 for(const [x,y,ex,ey] of [[422,269,369,426],[471,258,421,418],[503,271,481,426],[557,271,589,425]]){
  g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+21,(y+ey)/2,ex,ey);g.strokeStyle='rgba(3,12,20,.42)';g.lineWidth=8;g.stroke();
  g.beginPath();g.moveTo(x+4,y);g.quadraticCurveTo(x+27,(y+ey)/2,ex+5,ey);g.strokeStyle='rgba(85,132,154,.18)';g.lineWidth=2.4;g.stroke();
 }
 g.restore();
 // Neck, lifted jaw and open mouth: fixed singing pose, no invented lip animation.
 blueRockPath(g,[['M',507,196],['L',501,250],['L',530,278],['L',568,249],['L',549,218],['Z']],grad(g,500,202,568,276,[[0,'#26485c'],[.42,'#6b9bac'],[.74,'#396278'],[1,'#0e2737']]));
 const face=[['M',493,131],['C',507,116,530,112,551,121],['C',563,126,565,138,569,147],['L',578,161],['Q',580,165,570,168],['L',572,177],['C',580,193,566,217,550,227],['C',527,235,507,218,498,199],['C',487,178,484,151,493,131],['Z']];
 blueRockPath(g,face,grad(g,491,128,573,218,[[0,'#24495f'],[.30,'#6698ae'],[.52,'#8eb5c5'],[.70,'#47768e'],[1,'#183448']]));
 // Soft facial planes rather than a uniformly bright flat shape.
 g.save();blueRockPath(g,face,null);g.clip();
 nightDriveGlow(g,532,131,28,13,'155,207,224',.36);
 nightDriveGlow(g,519,171,18,34,'6,25,38',.66);
 nightDriveGlow(g,542,162,15,18,'141,192,211',.23);
 nightDriveGlow(g,521,213,16,12,'10,27,38',.48);
 g.restore();
 // Recessed temple, closed/squinting eye, cheek and compressed singing expression.
 blueRockPath(g,[['M',496,160],['C',487,150,490,175,503,180],['Q',508,171,503,164],['Z']],grad(g,488,153,506,180,[[0,'#162f42'],[.5,'#547e91'],[1,'#24495d']]));
 blueRockPath(g,[['M',511,155],['Q',521,149,531,151],['Q',522,156,516,160]],null,'rgba(15,34,47,.57)',1.3);
 blueRockPath(g,[['M',531,146],['Q',544,138,558,142],['Q',560,144,564,147],['Q',548,143,535,151],['Z']],'#233f50');
 blueRockPath(g,[['M',536,151],['Q',548,147,559,151],['Q',549,153,540,155]],null,'#1b3343',1.7);
 blueRockPath(g,[['M',539,148],['Q',549,145,557,148]],null,'rgba(161,205,220,.55)',.85);
 blueRockPath(g,[['M',559,148],['Q',565,155,573,163],['Q',576,166,565,168],['Q',560,165,555,166]],null,'#345669',1.5);
 blueRockPath(g,[['M',555,167],['Q',558,163,565,166]],null,'#142a3b',1.8);
 blueRockPath(g,[['M',556,170],['C',565,164,574,172,573,189],['C',574,208,562,221,549,215],['C',534,210,529,191,538,180],['Q',545,173,556,170],['Z']],grad(g,534,169,574,217,[[0,'#456675'],[.22,'#10212e'],[.50,'#01080e'],[.81,'#08131c'],[1,'#334d5b']]),'#38596a',1.25);
 blueRockPath(g,[['M',542,180],['Q',552,168,566,174],['L',567,178],['Q',554,177,542,185],['Z']],'#a9c3cc');
 blueRockPath(g,[['M',540,205],['Q',551,215,564,207],['Q',558,219,547,214],['Z']],'#658a9d');
 blueRockPath(g,[['M',510,187],['Q',515,207,532,219],['Q',538,224,547,227]],null,'rgba(22,43,58,.62)',2);
 g.save();blueRockPath(g,face,null);g.clip();
 for(let j=0;j<1250;j++){const x=490+stageHash(j,1,3451)*87,y=116+stageHash(j,2,3452)*113;if(x>533&&y>170&&y<218)continue;const n=stageHash(j,3,3453);g.fillStyle=n>.54?'rgba(155,202,218,.10)':'rgba(9,27,39,.13)';g.fillRect(x,y,.6+1.15*n,.6+.7*n);}
 g.restore();
 // Stubble and facial texture are constrained to the jaw region.
 g.save();blueRockPath(g,face,null);g.clip();for(let j=0;j<550;j++){const x=499+stageHash(j,1,3413)*72,y=181+stageHash(j,2,3414)*49;if(x>545&&y<213)continue;g.fillStyle='rgba(8,25,36,.18)';g.fillRect(x,y,.7,1.4);}g.restore();
 // Open collar and buttons, rendered above the neck.
 blueRockPath(g,[['M',491,239],['L',502,263],['L',526,290],['L',487,276],['L',468,251],['Z']],'#142d40','#52758a',1);
 blueRockPath(g,[['M',551,241],['L',568,264],['L',542,286],['L',533,266],['Z']],'#173447','#52758a',1);
 for(let j=0;j<5;j++){const x=515+j*3,y=305+j*25;g.beginPath();g.arc(x,y,2.6,0,Math.PI*2);g.fillStyle='#102734';g.fill();g.beginPath();g.arc(x-.6,y-.5,1.65,0,Math.PI*2);g.fillStyle='#7296a7';g.fill();}
 // A dark cloth strap on the near shoulder, seated on the fabric.
 blueRockPath(g,[['M',447,254],['Q',459,246,467,250],['Q',476,316,507,426],['L',483,426],['Q',460,332,447,254],['Z']],grad(g,446,250,502,426,[[0,'#294658'],[.55,'#142a37'],[1,'#0b1b27']]),'rgba(106,148,164,.16)',.8);
 // Guitar body is largely below the photograph. Neck, frets, strings and
 // tuning pegs remain aligned with the player's hand and headstock.
 g.save();g.translate(594,426);g.rotate(-.68);g.scale(.94,1);
 g.fillStyle=grad(g,0,-18,0,17,[[0,'#6c9bac'],[.22,'#284b63'],[.62,'#315a72'],[1,'#7295a3']]);g.fillRect(0,-12,197,24);
 for(let j=0;j<15;j++){const x=10+j*11;g.fillStyle='rgba(137,185,201,.75)';g.fillRect(x,-12,1.2,24);}
 for(let j=0;j<6;j++){g.strokeStyle='rgba(188,211,216,.66)';g.lineWidth=.55;g.beginPath();g.moveTo(0,-9+j*3.6);g.lineTo(219,-9+j*3.6);g.stroke();}
 blueRockPath(g,[['M',191,-13],['L',218,-17],['Q',237,-19,244,-8],['Q',253,4,238,11],['L',217,12],['L',197,18],['Z']],grad(g,193,-16,244,16,[[0,'#6c93a7'],[.5,'#416b83'],[1,'#85a9b7']]));
 for(let j=0;j<6;j++){const x=200+j*7;g.beginPath();g.arc(x,-12,2.2,0,Math.PI*2);g.fillStyle='#16384c';g.fill();g.fillStyle='#83a5b6';g.fillRect(x-1,-21,3,10);}
 g.restore();
 const hand=[['M',605,426],['C',609,408,617,392,632,387],['Q',633,376,644,377],['Q',654,377,662,386],['L',675,391],['Q',681,396,673,401],['L',661,399],['Q',671,406,667,411],['Q',666,417,655,416],['Q',657,423,646,426],['Z']];
 blueRockPath(g,hand,grad(g,606,383,674,426,[[0,'#1b3648'],[.38,'#557d91'],[.60,'#34576c'],[1,'#0c2332']]));
 g.save();blueRockPath(g,hand,null);g.clip();
 for(const [x,y,ex,ey] of [[639,384,656,388],[634,393,666,400],[630,401,659,409],[623,411,650,418]]){
  g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+ex)/2,y-4,ex,ey);g.strokeStyle='rgba(7,22,33,.72)';g.lineWidth=2.2;g.stroke();
  g.beginPath();g.moveTo(x+2,y-2);g.quadraticCurveTo((x+ex)/2,y-6,ex,ey-2);g.strokeStyle='rgba(124,169,189,.26)';g.lineWidth=1;g.stroke();
 }g.restore();
 // Fixed monochrome film grain and darkening around the photograph.
 for(let j=0;j<13000;j++){const x=199+stageHash(j,1,3461)*656,y=82+stageHash(j,2,3462)*344,n=stageHash(j,3,3463);g.fillStyle=n>.5?'rgba(155,190,208,.045)':'rgba(2,10,17,.065)';g.fillRect(x,y,1,1);}
 g.fillStyle=grad(g,199,82,199,426,[[0,'rgba(3,11,18,.23)'],[.32,'rgba(3,11,18,0)'],[.75,'rgba(3,11,18,.10)'],[1,'rgba(3,11,18,.38)']]);g.fillRect(199,82,656,344);
 g.restore();blueRockArtwork=a;return a;
}
function blueRockData(c,t,d){
 c.save();c.font='8px monospace';c.textBaseline='middle';const words=['signal.frame','render.matrix','audio.band','phase.value','layer.index','vector.sample','time.offset','buffer.read','frame.sync','gain.value','data.stream','pixel.mask'];
 for(const [x,y,w,h] of [[0,24,184,510],[860,128,214,425],[205,471,651,97],[158,21,900,16]]){
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
  for(let j=0;j<Math.ceil(h/9);j++){let str='';for(let k=0;k<7;k++){const n=Math.floor(stageHash(j,k,3421)*words.length);str+=words[n]+(k%2?' = 0; ':' / ');}
   c.fillStyle='rgba(130,171,193,'+(.025+.105*stageHash(j,1,3422)+.065*d.light)+')';c.fillText(str,x-25+13*stageHash(j,3,3423),y+5+j*9);
  }c.restore();
 }
 // Rectangular translucent screen tiles, no extraneous moving camera.
 const tiles=[[0,352,184,214,.22],[25,355,101,109,.23],[0,467,57,99,.14],[126,102,58,39,.25],[344,319,73,73,.30],[417,352,73,72,.07],[380,32,39,38,.14],[821,71,36,69,.26],[856,30,71,72,.25],[858,350,35,112,.12],[897,392,107,143,.18],[653,426,203,76,.12],[557,452,91,60,.10],[276,447,105,56,.09],[74,212,108,70,.09],[748,0,73,34,.13]];
 for(let j=0;j<tiles.length;j++){const [x,y,ww,hh,a]=tiles[j],v=.5+.5*Math.sin(t*(.18+.04*(j%5))+j*1.7);
  c.fillStyle='rgba(55,116,151,'+(a*(.74+.26*v)+.035*d.light)+')';c.fillRect(x,y,ww,hh);
 }
 c.strokeStyle='rgba(127,178,199,.065)';c.lineWidth=.6;c.beginPath();for(let x=7;x<1074;x+=40){c.moveTo(x,0);c.lineTo(x,604);}for(let y=20;y<604;y+=40){c.moveTo(0,y);c.lineTo(1074,y);}c.stroke();c.restore();
}
function blueRockCaption(c,m,key,b,bright,weight){
 if(!m[key])return;withTextField(c,m,key,b,font=>{
  c.save();c.translate(b.x,b.y);c.font=weight+' '+b.size+'px '+(font||'"Arial Narrow","DejaVu Sans",Arial,sans-serif');c.textAlign='center';c.textBaseline='middle';
  const text=String(m[key]).replace(/[\r\n]+/g,' ').toUpperCase(),ww=c.measureText(text).width||1;c.scale(Math.min(key==='track'?.59:.74,b.w*.98/ww),1);
  const a=clamp(bright),tone=v=>'rgb('+Math.round(58+173*v)+','+Math.round(66+166*v)+','+Math.round(73+160*v)+')';
  // The title stays legible during quiet sections; illuminated letters retain a darker trailing edge.
  c.fillStyle=key==='track'?grad(c,-ww/2,0,ww/2,0,[[0,tone(clamp(a+.19))],[.30,tone(clamp(a+.09))],[.62,tone(a*.76)],[1,tone(a*.56)] ]):tone(a);
  c.fillText(text,0,0);c.restore();
 });
}
export function blueRockCover(img={}){
 return img.cover||img['blue-rock-art.webp']||null;
}
function blueRockPhoto(c,img,t,d,motion,stock=false){
 const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
 const x=199,y=82,w=656,h=344;
 // Aspect-preserving crop, with a tiny optical push on the same real musical accent.
 const scale=Math.max(w/iw,h/ih)*(1.018+.009*motion.hit),sw=w/scale,sh=h/scale;
 const sx=(iw-sw)*.5,sy=(ih-sh)*.47;
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
 // The generated portrait has extra photographic headroom and dissolves into
 // the dark interface; personal covers retain the standard aspect-safe crop.
 if(stock){
  const fit=Math.min(w/iw,h/ih)*(.94+.012*motion.hit),dw=iw*fit,dh=ih*fit,dx=x+(w-dw)*.5+16,dy=y+(h-dh)*.52;
  c.fillStyle='#07131d';c.fillRect(x,y,w,h);drawPhoto(c,img,0,0,iw,ih,dx,dy,dw,dh);
  const shade='rgba(7,19,29,';c.fillStyle=grad(c,dx,0,dx+dw,0,[[0,shade+'1)'],[.075,shade+'0)'],[.90,shade+'0)'],[1,shade+'1)']]);c.fillRect(dx,dy,dw,dh);
  c.fillStyle=grad(c,0,dy,0,dy+dh,[[0,shade+'1)'],[.045,shade+'0)'],[.92,shade+'0)'],[1,shade+'1)']]);c.fillRect(dx,dy,dw,dh);
 }else drawPhoto(c,img,sx,sy,sw,sh,x,y,w,h);
 // A restrained cold grade and the stage lights respond without warping the face.
 c.fillStyle=grad(c,x,y,x,y+h,[[0,'rgba(5,19,30,.10)'],[.43,'rgba(5,19,30,.03)'],[1,'rgba(3,12,21,.32)']]);c.fillRect(x,y,w,h);
 c.save();c.globalCompositeOperation='screen';
 nightDriveGlow(c,610+7*Math.sin(t*.48),163,110,76,'104,180,219',.045+.18*d.attack);
 nightDriveGlow(c,342,191,63,49,'77,157,202',.025+.09*d.light);
 c.restore();c.restore();
}
function blueRock(c,w,h,s,t,m,img={}){
 const l=blueRockLayout(w,h),d=blueRockDrive(s),motion=blueRockMotion(s,t);
 c.fillStyle='#07131d';c.fillRect(0,0,w,h);
 // One camera transform covers portrait, interface, waveform and both captions.
 c.save();c.translate(l.cx+motion.dx*l.k,l.cy+motion.dy*l.k);c.scale(motion.zoom,motion.zoom);c.translate(-l.cx,-l.cy);
 c.save();c.translate(l.cx,l.cy);c.scale(l.k,l.k);c.translate(-537,-302);
 c.fillStyle=grad(c,0,0,1074,604,[[0,'#050e16'],[.47,'#0b2333'],[1,'#07121c']]);c.fillRect(0,0,1074,604);
 for(const [x,y,rx,ry] of [[108,419,115,160],[916,348,164,225],[563,30,320,80]])nightDriveGlow(c,x,y,rx,ry,'44,101,140',.20+.08*d.light);
 const portrait=blueRockCover(img)||blueRockPortrait(c);blueRockPhoto(c,portrait,t,d,motion,!img.cover&&img['blue-rock-art.webp']===portrait);
 blueRockData(c,t,d);
 c.strokeStyle='rgba(174,205,219,.17)';c.lineWidth=.7;c.strokeRect(199,70,680,355);
 c.setLineDash([3,3]);c.beginPath();c.moveTo(198,75);c.lineTo(198,425);c.moveTo(879,75);c.lineTo(879,425);c.stroke();c.setLineDash([]);
 c.font='8px monospace';c.fillStyle='#9db1bd';c.textAlign='left';c.fillText('10 DB',177,77);c.fillText('0 DB',180,424);c.fillText('0 DB',883,77);c.fillText('10 DB',883,424);c.fillText('REC',232,413);c.fillText('2K',837,413);c.fillText('30 FPS',825,90);c.fillText('2560 × 1440',231,90);
 const duration=Number(s.duration)||0,progress=duration>0?clamp(t/duration):0;c.strokeStyle='rgba(177,205,217,.62)';c.beginPath();c.moveTo(221,59);c.lineTo(856,59);c.stroke();
 for(const x of [221,856,221+635*progress]){c.beginPath();c.arc(x,59,2,0,Math.PI*2);c.fillStyle='#b5d0dc';c.fill();}
 c.font='10px monospace';c.fillStyle='#abc1cd';c.fillText(fmtTime(t)+' · '+fmtTime(duration),399,48);
 const trace=blueRockTraceFromDrive(s,t,320,d);c.strokeStyle='rgba(203,226,239,.60)';c.lineWidth=.85;c.beginPath();c.moveTo(219,426);c.lineTo(857,426);c.stroke();
 // Two inexpensive strokes share the exact spectrum geometry: soft cyan edge and sharp pale core.
 c.beginPath();for(const p of trace){if(p.amp<=0)continue;const x=219+p.u*638,a=p.amp*35;c.moveTo(x,426-a);c.lineTo(x,426+a);}
 c.strokeStyle='rgba(85,181,230,'+(.16+.20*d.light)+')';c.lineWidth=2.45;c.stroke();
 c.strokeStyle='rgba(220,240,250,'+(.75+.25*d.light)+')';c.lineWidth=1.08;c.stroke();
 // Soft dark border behind the two text lines; no top-right emblem or watermark.
 c.fillStyle=grad(c,0,450,0,595,[[0,'rgba(5,13,21,.10)'],[1,'rgba(5,13,21,.38)']]);c.fillRect(0,450,1074,154);c.restore();
 const levels=blueRockTitleFromDrive(d);
 blueRockCaption(c,m,'artist',l.artist,levels.artist,'400');
 blueRockCaption(c,m,'track',l.track,levels.track,'900');c.restore();
}

export function neonHexLayout(w,h){
 const k=Math.min(w/1082,h/604),cx=w/2,cy=h/2-49*k;
 return {w,h,k,cx,cy,r:145*k,track:{x:cx,y:cy+250*k,w:372*k,h:65*k,size:66*k},artist:{x:cx,y:cy+301*k,w:220*k,h:36*k,size:35*k}};
}
// Propagate real past attacks through the perspective tunnel, independent of render FPS.
const neonHexHistoryDecay=Array.from({length:7},(_,q)=>Math.exp(-q*.25));
export function neonHexPulseHistory(data,t){
 const out=new Float32Array(11);
 if(!data?.frames||!(data.n>0)||!(data.stride>=71)||!Number.isFinite(t)||t<0)return out;
 const now=Math.min(data.n-1,Math.floor(t*60+1e-7)),a=data.frames,history=new Float64Array(37);
 // The eleven overlapping windows cover only 37 distinct analysis frames.
 for(let i=0;i<37;i++){
  const frame=now-i;if(frame<0||frame>=data.n)continue;
  const o=frame*data.stride,hit=clamp(.60*(a[o+69]||0)+.40*(a[o+70]||0)),bass=clamp(.70*(a[o+65]||0)+.30*(a[o+64]||0));
  history[i]=clamp((hit-.12)/.88)*(.58+.42*bass);
 }
 for(let j=0;j<11;j++)for(let q=0;q<7;q++){
  const frame=now-j*3-q;if(frame<0||frame>=data.n)continue;
  out[j]=Math.max(out[j],history[j*3+q]*neonHexHistoryDecay[q]);
 }return out;
}
const neonHexRibPlan=Array.from({length:11},(_,j)=>{const u=j/10,x=155*Math.pow(3.8,u);return {x,z:clamp((x-130)/430),spread:18+.35*x};});
const neonHexRowPlan=Array.from({length:32},(_,i)=>{const a=Math.abs(2*i-31)/31;return {group:Math.min(i,31-i),lobe:.46+.54*Math.exp(-Math.pow((a-.48)/.34,2)),offset:(2*i-31)/31};});
export function neonHexSpectrum(s,t){
 const bands=Array.from({length:64},(_,i)=>clamp(Number(s.bands?.[i])||0));
 const pulse=clamp(.58*(s.onset||0)+.42*(s.beat||0)),bass=clamp(.65*(s.bass||0)+.35*(s.sub||0));
 const groups=Array.from({length:16},(_,i)=>{const b=bands.slice(i*4,i*4+4);return .70*Math.max(...b)+.30*b.reduce((a,v)=>a+v,0)/4;});
 const powers=groups.map(v=>Math.pow(v,.76)),ribs=[];
 for(let j=0;j<11;j++){
  const {x,z,spread}=neonHexRibPlan[j],rows=[];
  const wave=s.neonHexHistory?.length===11?clamp(s.neonHexHistory[j]||0):clamp(pulse*(.58+.42*bass));
  for(let i=0;i<32;i++){
   const {group,lobe,offset}=neonHexRowPlan[i];
   rows.push({v:clamp(.70*powers[group]*(.65+.35*lobe)+(.08*bass+.36*wave)*lobe),dy:offset*spread});
  }ribs.push({z,x,spread,rows,wave});
 }return {pulse,bass,ribs,energy:clamp(.53*(s.energy||0)+.22*bass+.25*pulse)};
}
function neonHexPolygon(c,x,y,r){
 c.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;if(!i)c.moveTo(px,py);else c.lineTo(px,py);}c.closePath();
}
function neonHexPath(c,points,color,width){
 c.beginPath();for(let i=0;i<points.length;i++){const p=points[i];if(!i)c.moveTo(p[0],p[1]);else c.lineTo(p[0],p[1]);}c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
let neonHexBackground=null,neonHexPortrait=null;
function neonHexBackdrop(c){
 if(neonHexBackground)return neonHexBackground;
 const a=stageCanvas(c,1082,604),g=a.getContext('2d');
 g.fillStyle=grad(g,0,0,0,604,[[0,'#080e22'],[.42,'#10152e'],[.72,'#10152a'],[1,'#070b1a']]);g.fillRect(0,0,1082,604);
 nightDriveGlow(g,80,325,420,320,'231,44,137',.23);nightDriveGlow(g,1005,300,430,320,'0,148,240',.29);nightDriveGlow(g,541,253,240,250,'90,91,187',.13);
 neonHexBackground=a;return a;
}
function neonHexGrid(c,d,art){
 const hit=d.ribs.reduce((m,r)=>Math.max(m,r.wave),0);
 if(art){
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=.36+.24*hit;
  recoveryAtlasDraw(c,art,256,128,0,24,256,28,0,345,1082,259);
  c.save();c.translate(0,253);c.scale(1,-1);recoveryAtlasDraw(c,art,256,128,0,24,256,28,0,83,1082,170);c.restore();
  c.globalAlpha=.13+.20*hit;
  for(const side of [-1,1]){
   c.save();c.translate(541,253);c.scale(-side,1);
   recoveryAtlasDraw(c,art,256,128,128,56,128,22,140,-237,410,75);
   c.scale(1,-1);recoveryAtlasDraw(c,art,256,128,128,56,128,22,140,-327,410,75);c.restore();
  }c.restore();
 }
 c.save();
 for(const [end,near] of [[0,151],[604,350]]){
  for(let i=-7;i<=7;i++){
   const x=541+i*116,root=541+i*23,rgb=i<0?'255,65,169':i>0?'41,187,250':'202,202,255',pts=[[root,near],[x,end]];
   neonHexPath(c,pts,'rgba('+rgb+','+(.055+.12*hit)+')',13);
   neonHexPath(c,pts,'rgba('+rgb+','+(.19+.20*hit)+')',4.8);
   neonHexPath(c,pts,'rgba('+rgb+','+(.46+.24*hit)+')',1.4);
  }
  for(let j=0;j<9;j++){
   const u=(j+1)/9,v=u*u,y=near+(end-near)*v,wave=d.ribs[Math.min(10,Math.round(u*10))].wave;
   c.beginPath();c.moveTo(0,y);c.lineTo(1082,y);
   c.strokeStyle=grad(c,0,y,1082,y,[[0,'rgba(255,76,177,'+(.19+.36*wave)+')'],[.5,'rgba(188,176,255,'+(.15+.25*wave)+')'],[1,'rgba(43,194,255,'+(.22+.34*wave)+')']]);c.lineWidth=1+1.3*v+wave*1.7;c.stroke();
  }
 }c.restore();
}
function neonHexDj(c){
 if(neonHexPortrait)return neonHexPortrait;
 const a=stageCanvas(c,320,290),g=a.getContext('2d');
 g.fillStyle=grad(g,0,0,320,290,[[0,'#46345e'],[.3,'#603b81'],[.58,'#a94375'],[.85,'#f49148'],[1,'#211f30']]);g.fillRect(0,0,320,290);
 nightDriveGlow(g,259,122,134,135,'255,151,73',.88);nightDriveGlow(g,79,32,120,81,'195,165,255',.74);
 for(const pts of [[[65,0],[218,151]],[[236,0],[105,151]]]){
  neonHexPath(g,pts,'rgba(219,202,255,.13)',44);neonHexPath(g,pts,'rgba(215,200,255,.30)',25);neonHexPath(g,pts,'rgba(230,218,255,.77)',11);
 }
 nightDriveGlow(g,252,128,36,39,'255,196,105',.92);nightDriveGlow(g,252,128,8,8,'255,244,204',.95);
 for(const [x,y,rot] of [[51,31,-.8],[240,12,.8],[112,12,-.65]]){
  g.save();g.translate(x,y);g.rotate(rot);nightDriveGlow(g,0,0,18,113,'230,211,255',.88);g.restore();
 }
 const jacket=[['M',126,88],['Q',100,92,91,119],['L',76,202],['Q',96,220,116,214],['L',131,171],['L',123,239],['L',223,239],['Q',227,212,220,174],['L',205,122],['Q',194,98,164,91],['Z']];
 blueRockPath(g,jacket,grad(g,89,90,231,238,[[0,'#342a3a'],[.32,'#151523'],[.62,'#32242c'],[1,'#674034']]));
 g.save();blueRockPath(g,jacket,null);g.clip();
 for(let i=0;i<3400;i++){const x=77+stageHash(i,1,3491)*155,y=89+stageHash(i,2,3492)*151,n=stageHash(i,3,3493);g.fillStyle=n>.55?'rgba(216,155,134,.10)':'rgba(5,6,13,.18)';g.fillRect(x,y,1+n,1);}
 for(const [x,y,rx,ry] of [[105,138,11,55],[192,140,14,55],[177,199,20,40]])nightDriveGlow(g,x,y,rx,ry,'234,147,119',.39);
 g.restore();
 blueRockPath(g,[['M',133,83],['L',132,112],['Q',153,131,171,111],['L',167,83],['Z']],grad(g,130,83,172,128,[[0,'#3f2834'],[.5,'#98634e'],[1,'#31232b']]));
 g.save();g.translate(0,29);g.scale(1,.76);
 const head=[['M',125,49],['Q',129,30,153,31],['Q',178,32,181,53],['L',177,78],['Q',170,103,151,105],['Q',129,99,122,74],['Z']];
 blueRockPath(g,head,grad(g,121,35,181,103,[[0,'#a8826d'],[.38,'#87584e'],[.7,'#58363a'],[1,'#38252c']]));
 blueRockPath(g,[['M',123,62],['Q',118,35,141,29],['Q',169,22,180,44],['L',178,61],['Q',163,46,153,53],['Q',138,56,123,62],['Z']],grad(g,123,30,181,65,[[0,'#795b59'],[.45,'#382e39'],[1,'#241e29']]));
 for(let i=0;i<140;i++){const x=128+stageHash(i,1,3500)*46,y=34+stageHash(i,2,3501)*14;neonHexPath(g,[[x,y],[x+4,y+6]],'rgba(212,174,139,.20)',.5);}
 neonHexPath(g,[[133,72],[142,74],[147,73]],'#3d2630',1.4);neonHexPath(g,[[156,73],[164,76],[169,75]],'#3e2831',1.4);
 neonHexPath(g,[[151,73],[147,84],[154,85]],'#55323b',1.1);neonHexPath(g,[[145,93],[154,94],[160,91]],'#3f2731',1.3);
 blueRockPath(g,[['M',126,62],['Q',130,71,135,83],['Q',139,89,146,92],['L',143,78],['L',135,65],['Z']],'rgba(247,173,133,.24)');
 blueRockPath(g,[['M',154,60],['Q',166,59,176,65],['L',169,82],['L',160,78],['Z']],'rgba(53,32,42,.36)');
 for(let i=0;i<180;i++){const x=127+stageHash(i,1,3562)*48,y=34+stageHash(i,2,3563)*19;if((x-151)**2/620+(y-43)**2/115<1)neonHexPath(g,[[x,y],[x+1.5,y+3]],'rgba(247,180,136,.23)',.65);}
 g.restore();
 blueRockPath(g,[['M',130,105],['L',115,124],['L',136,152],['L',128,161],['L',151,192],['L',143,126],['Z']],'#3d303d','#aa7371',1.1);
 blueRockPath(g,[['M',172,104],['L',192,124],['L',175,155],['L',181,160],['L',153,197],['L',162,129],['Z']],'#2a2733','#a97165',1.2);
 for(let i=0;i<6;i++){g.fillStyle='#b7a48b';g.fillRect(153+i*.5,163+i*9,2,3);}
 for(const [pts,color,width] of [
  [[[100,128],[109,145],[103,167]],'rgba(239,155,114,.32)',2.2],
  [[[96,159],[112,173],[105,190]],'rgba(7,8,18,.62)',3],
  [[[189,117],[201,133],[211,164]],'rgba(246,159,101,.54)',2.4],
  [[[199,154],[191,170],[207,187]],'rgba(12,9,18,.72)',3.4],
  [[[166,184],[183,195],[190,212]],'rgba(239,150,113,.26)',2.4],
  [[[136,134],[148,164],[146,193]],'rgba(179,162,181,.42)',1.6],
  [[[174,151],[157,176],[155,197]],'rgba(235,180,148,.48)',1.4]
 ])neonHexPath(g,pts,color,width);
 blueRockPath(g,[['M',111,198],['Q',125,191,139,204],['L',151,217],['Q',152,223,145,225],['L',135,219],['Q',130,230,123,225],['L',112,216],['Z']],grad(g,112,196,152,225,[[0,'#6b4747'],[.45,'#b78268'],[1,'#68413d']]));
 blueRockPath(g,[['M',211,193],['Q',220,206,208,219],['L',190,232],['Q',176,231,173,224],['L',186,210],['Z']],grad(g,173,209,218,230,[[0,'#bb8870'],[.5,'#94604c'],[1,'#42303a']]));
 for(let i=0;i<4;i++){
  neonHexPath(g,[[127+i*4,209],[134+i*3,217],[132+i*3,222]],'rgba(70,42,44,.66)',.8);
  neonHexPath(g,[[188+i*4,217],[181+i*4,225],[184+i*4,230]],'rgba(67,43,44,.66)',.8);
 }
 g.save();g.translate(203,209);g.rotate(-.42);g.fillStyle='#4d4148';g.fillRect(-6,-3,12,7);g.beginPath();g.arc(0,0,5,0,Math.PI*2);g.fillStyle='#d7b9a0';g.fill();g.beginPath();g.arc(0,0,3.4,0,Math.PI*2);g.fillStyle='#312f3b';g.fill();g.restore();
 g.fillStyle='#1b1c2d';g.fillRect(55,238,228,27);
 g.save();g.translate(179,243);g.scale(1,.28);g.beginPath();g.arc(0,0,49,0,Math.PI*2);g.fillStyle='#7d6262';g.fill();g.beginPath();g.arc(0,0,40,0,Math.PI*2);g.fillStyle='#28232f';g.fill();g.beginPath();g.arc(0,0,8,0,Math.PI*2);g.fillStyle='#d4a57a';g.fill();g.restore();
 for(let i=0;i<10;i++){g.fillStyle=i%3?'#695966':'#f2ab64';g.fillRect(72+i*7,245+i%2*6,3,3);}
 blueRockPath(g,[['M',0,145],['Q',22,131,34,147],['L',42,180],['L',76,205],['L',69,245],['L',0,279],['Z']],grad(g,0,135,79,279,[[0,'#6b4d74'],[1,'#18172a']]));
 blueRockPath(g,[['M',320,133],['Q',287,118,281,151],['L',285,177],['L',263,210],['L',255,172],['L',247,151],['L',241,153],['L',248,174],['L',237,163],['L',232,166],['L',249,196],['L',259,248],['L',320,290],['Z']],grad(g,232,140,320,290,[[0,'#75566b'],[.65,'#292134'],[1,'#151523']]));
 blueRockPath(g,[['M',22,231],['Q',40,210,54,184],['L',60,158],['Q',58,151,65,145],['L',72,148],['L',74,176],['L',62,213],['L',47,250],['Z']],grad(g,26,184,74,213,[[0,'#3e3659'],[.5,'#99717c'],[1,'#27253c']]));
 g.save();g.translate(67,149);g.rotate(-.28);g.fillStyle='#252336';g.fillRect(-7,-14,13,24);g.fillStyle='#6a6e99';g.fillRect(-5,-12,9,17);g.restore();
 for(let i=0;i<4200;i++){const x=stageHash(i,1,3511)*320,y=stageHash(i,2,3512)*290;g.fillStyle=i%2?'rgba(237,207,186,.055)':'rgba(6,7,15,.07)';g.fillRect(x,y,1,1);}
 neonHexPortrait=a;return a;
}
function neonHexRibs(c,d,art){
 const frame=art?recoveryAtlasRect(art,256,128,[0,96,44,32]):null,glow=art?recoveryAtlasRect(art,256,128,[0,0,96,20]):null;
 for(const side of [-1,1])for(const rib of d.ribs){
   const {z,x,spread,rows,wave}=rib,baseX=541+side*x;
   c.save();c.translate(baseX+side*wave*(4+11*z),253);
   const bend=7+28*z+wave*(8+15*z),bw=1.5+5.5*z,gap=2*spread/31,barH=gap*.48;
   if(art){c.save();c.globalCompositeOperation='screen';c.globalAlpha=.10+.28*wave;
    c.scale(side<0?1:-1,1);c.drawImage(art,...frame,-bend-12,-spread,44+16*z,spread*2);c.restore();}
   // Draw all glow sprites in one blend pass, then crisp straight cores.
   if(art){c.save();c.globalCompositeOperation='screen';
    for(const row of rows){
     const v=row.v,y=row.dy,xx=-side*Math.abs(y)/spread*bend,len=4+v*(12+46*z)+wave*(4+12*z),left=side<0?xx:xx-len;
     c.globalAlpha=.39+.55*v;c.drawImage(art,...glow,left-bw,y-barH*1.1,len+2*bw,barH*2.2);
    }c.restore();}
   for(const row of rows){
    const v=row.v,y=row.dy,xx=-side*Math.abs(y)/spread*bend,len=4+v*(12+46*z)+wave*(4+12*z),left=side<0?xx:xx-len;
    if(!art){c.fillStyle='rgba(0,174,255,'+(.12+.20*v)+')';c.fillRect(left-bw,y-barH,len+bw*2,barH*2);}
    c.fillStyle='rgba(116,236,255,'+(.42+.55*v)+')';c.fillRect(left,y-barH*.42,len,barH*.84);
    c.fillStyle='rgba(216,255,255,'+(.26+.56*v)+')';c.fillRect(left,y-barH*.18,len,barH*.36);
   }
   const pts=[[-side*bend,-spread],[0,0],[-side*bend,spread]];
   neonHexPath(c,pts,'rgba(0,173,255,'+(.12+.17*wave)+')',bw*3.4);
   neonHexPath(c,pts,'rgba(65,221,255,'+(.32+.40*wave)+')',bw*.8);c.restore();
 }
}
export function neonHexCover(images={}){return images.cover||images['neon-hex-dj.webp']||null;}
const neonHexStarSeeds=Array.from({length:118},(_,i)=>({
 x:stageHash(i,1,3521)*1082,y:stageHash(i,2,3522)*604,r:.45+1.65*stageHash(i,4,3524),
 speed:.45+1.2*stageHash(i,3,3523),alpha:.14+.52*stageHash(i,5,3525)
}));
function neonHexStars(c,t,d,art){
 if(art){c.save();c.globalCompositeOperation='screen';c.globalAlpha=.24;recoveryAtlasDraw(c,art,256,128,0,56,128,36,235,36,612,418);c.restore();}
 for(let i=0;i<neonHexStarSeeds.length;i++){
  const {x,y,r,speed,alpha}=neonHexStarSeeds[i],twinkle=.55+.45*Math.sin(t*speed+i*2.4)**2;
  c.fillStyle='rgba(216,232,255,'+(alpha*twinkle*(.88+.12*d.energy))+')';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
 }
}
function neonHexText(c,m,key,b,weight){
 if(!m[key])return;withTextField(c,m,key,b,font=>{
  c.save();c.translate(b.x,b.y);c.font=weight+' '+b.size+'px '+(font||'Arial, sans-serif');c.textBaseline='middle';c.textAlign='center';
  const txt=String(m[key]).replace(/[\r\n]+/g,' ').toUpperCase(),ww=c.measureText(txt).width||1;
  c.scale(Math.min(1,b.w*.99/ww),1);
  c.fillStyle=key==='track'?'#fff2a5':'#d8d39c';c.strokeStyle='rgba(90,65,36,.30)';c.lineWidth=b.size*.045;c.strokeText(txt,0,2*b.size/66);c.fillText(txt,0,0);c.restore();
 });
}
function neonHex(c,w,h,s,t,m,images){
 const l=neonHexLayout(w,h),d=neonHexSpectrum(s,t),art=images?.['neon-hex-effects.webp'];
 c.fillStyle='#090d20';c.fillRect(0,0,w,h);
 c.save();c.translate(l.cx,l.cy);c.scale(l.k,l.k);c.translate(-541,-253);
 c.drawImage(neonHexBackdrop(c),0,0,1082,604);
 neonHexStars(c,t,d,art);neonHexGrid(c,d,art);neonHexRibs(c,d,art);
 nightDriveGlow(c,48,260,195,235,'3,201,255',.14+d.ribs[10].wave*.22);nightDriveGlow(c,1040,259,194,240,'3,192,255',.14+d.ribs[10].wave*.22);
 const r=145*(1+.035*d.pulse),x=541,y=253;
 c.save();neonHexPolygon(c,x,y,r*.875);c.clip();
 const portrait=neonHexCover(images)||neonHexDj(c),iw=portrait.naturalWidth||portrait.width,ih=portrait.naturalHeight||portrait.height;
 if(iw>0&&ih>0){
  const scale=Math.max(r*2/iw,r*1.8/ih)*(images?.cover?1:1.035)*(1+.012*d.pulse);
  c.save();c.globalAlpha*=photoOpacity(portrait);c.drawImage(portrait,x-iw*scale/2,y-ih*scale/2,iw*scale,ih*scale);c.restore();
 }
 c.save();c.globalCompositeOperation='screen';
 nightDriveGlow(c,x-r*.42,y-r*.55,r*.74,r*.63,'255,104,158',.055+.18*d.pulse);
 nightDriveGlow(c,x+r*.48,y-r*.19,r*.55,r*.63,'255,153,71',.045+.12*d.energy);
 c.restore();c.restore();
 for(const [rr,width,color] of [[1,31,'rgba(255,42,163,.09)'],[1,19,'rgba(255,54,183,.22)'],[1,9,'rgba(255,119,211,.57)'],[1,3,'#ffd9f3'],[.936,9,'rgba(255,72,188,.36)'],[.936,3,'#ffb9ee'],[.875,2.2,'#ffd5ee']]){
  neonHexPolygon(c,x,y,r*rr);c.strokeStyle=color;c.lineWidth=width;c.stroke();
 }
 c.fillStyle=grad(c,0,452,0,604,[[0,'rgba(5,8,19,0)'],[1,'rgba(4,7,18,.30)']]);c.fillRect(0,452,1082,152);
 c.restore();neonHexText(c,m,'track',l.track,'900');neonHexText(c,m,'artist',l.artist,'800');
}


export function retroLightsLayout(w,h){
 const k=Math.min(w/1076,h/604),cx=w/2,cy=h/2;
 return {w,h,k,cx,cy,title:{x:cx-9*k,y:cy-140*k,w:394*k,h:92*k,size:47*k},credit:{x:cx+8*k,y:cy+241*k,w:310*k,h:44*k,size:25*k}};
}
const retroLightsBarPlan=Array.from({length:64},(_,i)=>{const x=i/63,edge=Math.max(Math.exp(-Math.pow((x-.14)/.037,2)),Math.exp(-Math.pow((x-.86)/.041,2))),shoulder=Math.max(Math.exp(-Math.pow((x-.22)/.13,2)),Math.exp(-Math.pow((x-.78)/.13,2))),ir=.58+.42*stageHash(i,0,3966);return {x:282+516*x,edge,gain:ir*(20+29*shoulder+152*edge)};});
export function retroLightsDrive(s){
 const bands=Array.from({length:64},(_,i)=>clamp(Number(s.bands?.[i])||0));
 const bass=clamp(s.bass||0),sub=clamp(s.sub||0),beat=clamp(s.beat||0),onset=clamp(s.onset||0);
 const attack=clamp(.50*beat+.32*onset+.25*bass+.12*sub);
 const sustain=.58*bass+.42*sub;
 const flare=Math.pow(clamp((Math.max(attack,.78*sustain)-.12)/.53),.86);
 // Sparse tall peaks flank the centre; the low field remains discontinuous.
 const clearBars=bands.map((v,i)=>{const {x,edge,gain}=retroLightsBarPlan[i],h=10+gain*Math.pow(v,.88)+edge*24*attack,tail=13+16*v,a=.055+.16*Math.pow(v,.85)+.065*attack;return {x,h:10+(h-10)*1.21,tail:tail+2,a:Math.min(.64,a*1.65)};});
 const level=(a,b)=>{let sum=0,peak=0;for(let i=a;i<b;i++){sum+=bands[i];peak=Math.max(peak,bands[i]);}return .68*sum/(b-a)+.32*peak;};
 return {bars:clearBars,flare,attack,lamps:[clamp(.55*level(0,16)+.45*attack),clamp(.72*level(16,40)+.28*attack),clamp(.83*level(40,64)+.17*attack)]};
}
let retroLightsSkyCache=null,retroLightsCarCache=null;
function retroLightsSky(c){
 if(retroLightsSkyCache)return retroLightsSkyCache;
 const a=stageCanvas(c,1076,604),g=a.getContext('2d');
 g.fillStyle=grad(g,0,0,0,350,[[0,'#111018'],[.37,'#101322'],[.65,'#101e30'],[.80,'#192d43'],[.89,'#37333a'],[.96,'#131418'],[1,'#06080a']]);g.fillRect(0,0,1076,604);
 nightDriveGlow(g,744,308,590,35,'217,147,87',.43);nightDriveGlow(g,530,271,615,91,'58,115,176',.30);nightDriveGlow(g,662,144,143,135,'177,154,217',.43);
 // Subtle vertical light at the top edge, and long low-contrast sky bands.
 nightDriveGlow(g,538,-8,45,28,'158,182,246',.46);
 for(let i=0;i<7;i++){const y=42+i*36;g.fillStyle=grad(g,0,y,0,y+21,[[0,'rgba(59,60,113,0)'],[.44,'rgba(59,60,113,.045)'],[1,'rgba(59,60,113,0)']]);g.fillRect(0,y,1076,21);}
 for(let i=0;i<360;i++){const x=stageHash(i,1,3911)*1076,y=stageHash(i,2,3912)*302,n=stageHash(i,3,3913);circle(g,x,y,.22+Math.pow(n,4)*1.12,'rgba(216,217,239,'+(.05+.52*n*n*(1-y/400))+')');}
 const moon=stageCanvas(c,168,168),mg=moon.getContext('2d'),im=mg.createImageData(168,168),data=im.data;
 const craters=Array.from({length:31},(_,i)=>({x:(stageHash(i,1,3940)-.5)*1.75,y:(stageHash(i,2,3941)-.5)*1.75,r:.035+.20*Math.pow(stageHash(i,3,3942),2)}));
 for(let y=0;y<168;y++)for(let x=0;x<168;x++){
  const u=(x-83.5)/80,v=(y-83.5)/80,r=Math.hypot(u,v),j=(y*168+x)*4;if(r>1.012)continue;
  const z=Math.sqrt(Math.max(0,1-r*r)),n=stageNoise(u*5+11,v*5+14,3943),fine=stageNoise(u*38+20,v*38+20,3944),micro=stageNoise(u*96+100,v*96+100,3945);
  let crater=0;for(const p of craters){const d=Math.hypot(u-p.x,v-p.y)/p.r;if(d<1.3)crater+=.17*Math.exp(-Math.pow((d-.88)/.17,2))-.19*Math.exp(-d*d*3);}
  const mare=stageNoise(u*3.5+30,v*3.5+9,3946),rugged=stageNoise(u*18+60,v*18+34,3947);
  const l=clamp(.53+.27*n+.12*fine+.14*micro+.12*rugged-.23*Math.pow(1-mare,2)+crater+.19*(-u*.24-v*.54+z*.6)-.17*Math.pow(r,7));
  data[j]=Math.round(220*l+30);data[j+1]=Math.round(218*l+26);data[j+2]=Math.min(255,Math.round(255*l+17));data[j+3]=Math.round(255*clamp((1.012-r)*65));
 }
 mg.putImageData(im,0,0);g.drawImage(moon,585,71,154,146);
 g.fillStyle=grad(g,0,319,0,385,[[0,'rgba(5,7,9,0)'],[.46,'#090a0b'],[1,'#09090d']]);g.fillRect(0,319,1076,285);
 g.fillStyle=grad(g,0,378,0,604,[[0,'#0b0b10'],[.34,'#111217'],[.68,'#090c10'],[1,'#07090c']]);g.fillRect(0,378,1076,226);
 for(let i=0;i<34000;i++){const x=stageHash(i,1,3950)*1076,y=381+stageHash(i,2,3951)*223,n=stageHash(i,3,3952),p=(y-381)/223;g.fillStyle=n>.5?'rgba(146,139,135,'+(.025+.055*p)+')':'rgba(1,2,5,.18)';g.fillRect(x,y,.5+2*n*p,.6+p*.5);}
 for(const [pts,col,width] of [[[[0,400],[420,401]],'#5e52504f',1],[[[0,411],[376,412]],'#8e74643d',1],[[[132,438],[824,437]],'#b6b4aa6b',1.1],[[[677,386],[790,394],[1076,430]],'#b5a29565',1.6],[[[678,391],[795,401],[1076,426]],'#8f827756',.9],[[[0,498],[1076,498]],'#6b655036',2.2]])line(g,pts,col,width);
 g.fillStyle=grad(g,0,0,1076,0,[[0,'rgba(0,0,0,.22)'],[.12,'rgba(0,0,0,0)'],[.86,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,.18)']]);g.fillRect(0,0,1076,604);
 retroRoadMaterial(g);retroLightsSkyCache=a;return a;
}
function retroLightsCar(c){
 if(retroLightsCarCache)return retroLightsCarCache;
 const a=stageCanvas(c,760,284),g=a.getContext('2d');g.scale(2,2);const P=(p,f,s=null,w=1)=>blueRockPath(g,p,f,s,w);
 const metal=(x,y,x2,y2)=>grad(g,x,y,x2,y2,[[0,'#0d0e14'],[.18,'#2d2932'],[.39,'#6b5960'],[.48,'#302c32'],[.74,'#19191f'],[1,'#080a0e']]);
 nightDriveGlow(g,181,123,175,15,'0,0,0',.85);
 for(const [x,y,rx,ry] of [[48,89,12,17],[182,106,18,23]]){
  g.save();g.translate(x,y);g.scale(rx,ry);circle(g,0,0,1,'#07090d','#25232a',.07);circle(g,0,0,.76,'#111116','#62504a',.05);circle(g,0,0,.53,'#18171b','#9f8270',.035);
  for(let j=0;j<5;j++){const a=j*TAU/5;line(g,[[0,0],[.48*Math.cos(a),.48*Math.sin(a)]],'#796458',.075);}circle(g,0,0,.16,'#b1907d');g.beginPath();g.arc(0,0,.71,.12,1.7);g.strokeStyle='#b98e75';g.lineWidth=.09;g.stroke();g.restore();
 }
 const body=[['M',10,49],['Q',27,39,58,34],['Q',75,20,87,14],['Q',104,5,164,6],['Q',192,6,215,10],['Q',230,14,244,34],['Q',269,38,282,44],['Q',314,47,344,56],['Q',365,60,366,77],['L',362,96],['Q',338,108,298,111],['L',205,115],['Q',205,83,182,83],['Q',158,84,158,109],['L',68,99],['Q',66,73,49,73],['Q',33,73,32,94],['L',10,87],['Q',5,73,5,66],['Z']];
 P(body,metal(10,22,100,117),'#3d3036',.65);
 P([['M',75,36],['Q',87,20,94,16],['Q',111,10,156,12],['L',162,39],['Z']],grad(g,82,16,156,40,[[0,'#181820'],[.6,'#34272a'],[1,'#50332b']]),'#635057',.65);
 P([['M',168,12],['L',213,15],['Q',229,21,241,38],['L',177,40],['Z']],grad(g,174,13,222,40,[[0,'#302a32'],[.44,'#19171c'],[1,'#58403b']]),'#776369',.85);
 P([['M',178,39],['Q',181,29,187,26],['Q',194,21,204,27],['L',208,39],['Z']],grad(g,180,22,206,43,[[0,'#402820'],[.38,'#9c5938'],[1,'#35251f']]));
 P([['M',110,37],['Q',111,27,116,24],['Q',120,19,135,22],['L',144,37],['Z']],grad(g,110,20,141,40,[[0,'#392824'],[.48,'#ac633e'],[1,'#422b25']]));
 nightDriveGlow(g,128,29,25,11,'209,101,50',.16);nightDriveGlow(g,193,29,21,10,'216,114,51',.17);
 P([['M',177,41],['L',244,37],['L',284,46],['L',347,57],['L',326,67],['L',239,62],['Z']],metal(194,36,270,75),'#52434a',.65);
 P([['M',9,50],['L',85,38],['L',169,42],['L',239,62],['L',225,76],['L',7,65],['Z']],grad(g,10,41,10,83,[[0,'#413039'],[.29,'#201c22'],[.65,'#17171d'],[1,'#28252b']]));
 P([['M',232,69],['L',351,61],['Q',363,64,364,79],['L',360,91],['L',239,102],['L',227,93],['Z']],grad(g,238,62,238,101,[[0,'#b9aaa2'],[.10,'#574b4a'],[.20,'#15161b'],[.73,'#0b0c0f'],[.88,'#746866'],[1,'#211d22']]),'#a89b98',1.2);
 P([['M',249,73],['L',347,67],['L',348,84],['L',250,93],['Z']],'#080b0e','#777373',.6);
 for(let i=0;i<21;i++){const x=251+i*4.5;line(g,[[x,74-(x-251)*.065],[x,91-(x-251)*.075]],'#272b2f',.8);}
 for(const [x,y] of [[238,83],[251,81],[343,72],[353,71]]){g.save();g.translate(x,y);g.scale(1,.9);circle(g,0,0,6.3,'#242428','#bdb3aa',.9);circle(g,0,0,4.6,'#8b9298');circle(g,-.8,-.8,2.6,'#e5e9e6');g.restore();}
 line(g,[[232,100],[282,101],[359,91]],'#b4a198',1.6);line(g,[[229,105],[280,106],[358,96]],'#584541',1.3);
 line(g,[[87,40],[84,85],[151,95],[166,55],[162,42]],'#443a3b',.55);line(g,[[12,66],[72,67],[165,77],[223,83]],'#77605d',.65);line(g,[[178,42],[228,55],[286,56]],'#7d5050',.7);
 g.fillStyle='#9f4232';g.fillRect(213,82,10,3);g.fillStyle='#b86741';g.fillRect(235,111,5,3);
 P([['M',91,41],['Q',100,37,108,42],['L',106,46],['L',94,47],['Z']],'#705451','#ae8473',.6);line(g,[[112,55],[127,56]],'#92817b',1.4);
 // Bind irregular metal highlights and fine texture to the painted body.
 g.save();P(body,null);g.clip();
 nightDriveGlow(g,155,54,104,11,'190,113,89',.19);nightDriveGlow(g,285,48,69,6,'192,114,105',.28);
 nightDriveGlow(g,191,85,37,15,'82,98,131',.14);
 for(let i=0;i<10000;i++){const x=stageHash(i,1,3970)*370,y=stageHash(i,2,3971)*125,q=stageHash(i,3,3972);if(y<46)continue;g.fillStyle=q>.60?'rgba(198,158,139,.038)':'rgba(3,5,9,.07)';g.fillRect(x,y,.35+q,.4);}
 g.restore();
 line(g,[[237,64],[268,60],[302,59],[336,62]],'rgba(188,132,111,.31)',.7);
 line(g,[[18,59],[64,56],[113,55]],'rgba(186,116,98,.18)',.7);
 retroLightsCarCache=a;return a;
}
// Reconstruct a new HD working atlas; it is not the lost original HD source.
// Preserve the compact source's alpha, tile bounds, palette and light anchors.
const retroHDCache=new WeakMap(),retroHDTiles=[[0,0,192,96],[192,0,192,96],[0,96,96,96],[96,96,96,96],[192,96,192,96]];
export function retroHDSize(art){
 if(!recoveryAtlasSize(art,384,192))return null;
 const w=art.naturalWidth||art.width,h=art.naturalHeight||art.height;
 return w>=1152&&h>=576?{width:w,height:h,scale:w/384,rebuild:false}:{width:1536,height:768,scale:4,rebuild:true};
}
export function retroHDRelief(x,y,lum){
 const X=x/4,Y=y/4,car=X<192&&Y<96,moon=X<96&&Y>=96,road=X>=192&&Y>=96;
 const fine=stageHash(x,y,9811)-.5,medium=stageNoise(x*.19,y*.19,9812)-.5,strength=car?5.2:moon?9:road?6.6:1.8;
 const material=car?(.22+.78*Math.sin(clamp(lum/255)*Math.PI)):moon?(.30+.70*clamp(lum/160)):road?.6+.4*clamp(lum/80):.7;
 const ripple=road?1.8*Math.sin(x*.027+y*.64+stageNoise(x*.012,y*.024,9813)*2.4):0;
 return material*(strength*(fine*.65+medium*.8)+ripple);
}
export function retroReconstructAtlas(c,art){
 if(!art)return art;const size=retroHDSize(art);if(!size||!size.rebuild)return art;
 let cached=retroHDCache.get(art);if(cached)return cached;
 const a=stageCanvas(c,size.width,size.height),g=a.getContext('2d'),W=size.width,H=size.height;
 if(!g||typeof g.getImageData!=='function'||typeof g.putImageData!=='function')return art;
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 for(const [x,y,w,h] of retroHDTiles)recoveryAtlasDraw(g,art,384,192,x,y,w,h,x*4,y*4,w*4,h*4);
 const im=g.getImageData(0,0,W,H),d=im.data,src=new Uint8ClampedArray(d),stride=W*4;
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
  const i=(y*W+x)*4,alpha=src[i+3];if(alpha<16)continue;
  const seam=x===384||x===383||x===768||x===767||y===384||y===383,good=!seam&&src[i-1]>=alpha-8&&src[i+7]>=alpha-8&&src[i-stride+3]>=alpha-8&&src[i+stride+3]>=alpha-8;
  const lum=.2126*src[i]+.7152*src[i+1]+.0722*src[i+2],delta=retroHDRelief(x,y,lum);
  for(let k=0;k<3;k++){
   const j=i+k,average=good?(src[j-4]+src[j+4]+src[j-stride]+src[j+stride])/4:src[j];
   d[j]=clamp(src[j]+clamp((src[j]-average)*.42,-7,7)+delta,0,255);
  }
 }
 g.putImageData(im,0,0);
 // Native-scale detail is constrained to the original silhouette.
 g.save();try{
  g.globalCompositeOperation='source-atop';g.scale(4,4);
  g.save();g.beginPath();g.rect(0,96,96,96);g.clip();
  for(let i=0;i<22;i++){const angle=stageHash(i,1,9840)*TAU,dist=Math.sqrt(stageHash(i,2,9841))*37,x=48+Math.cos(angle)*dist,y=144+Math.sin(angle)*dist,rr=.8+4.2*stageHash(i,3,9842);g.strokeStyle='rgba(225,229,242,.08)';g.lineWidth=.30;g.beginPath();g.arc(x,y,rr,Math.PI*.85,Math.PI*1.85);g.stroke();g.strokeStyle='rgba(32,35,50,.09)';g.beginPath();g.arc(x,y,rr,.05,Math.PI*.85);g.stroke();}
  g.restore();
  g.save();g.beginPath();g.rect(192,96,192,96);g.clip();
  for(let i=0;i<240;i++){const x=194+188*stageHash(i,1,9843),y=98+92*stageHash(i,2,9844),z=(y-96)/96,len=(.35+2.6*z)*stageHash(i,3,9845);line(g,[[x,y],[Math.min(383,x+len),y-.10]],'rgba(144,150,161,.055)',.18+.18*z);}
  g.restore();
  g.save();g.beginPath();g.rect(0,0,192,96);g.clip();
  for(const pts of [[[23,35],[66,33],[95,35]],[[26,46],[66,48],[102,53]],[[94,20],[120,28],[147,37]],[[116,59],[148,61],[180,56]]])line(g,pts,'rgba(202,153,146,.075)',.35);
  g.restore();
 }finally{g.restore();}
 retroHDCache.set(art,a);return a;
}

const retroGeneratedCache=new WeakMap();
export function retroRoadRidges(){return Array.from({length:92},(_,i)=>{const z=rnd(i+670),x=1076*rnd(i+471),y=434+170*z,span=(2+18*z)*(.35+.65*rnd(i+415));return {x,y,span,alpha:.025+.065*z};});}
const retroRoadRidgePlan=retroRoadRidges();
function retroRoadMaterial(c){c.save();c.beginPath();c.rect(0,434,1076,170);c.clip();for(const p of retroRoadRidgePlan){c.globalAlpha=p.alpha;line(c,[[p.x-p.span,p.y],[p.x+p.span,p.y-.4]],'#b7b3b0',.55);}c.restore();}
function retroLightsGenerated(c,art){
 let cached=retroGeneratedCache.get(art);if(cached)return cached;
 const sky=stageCanvas(c,1076,604),g=sky.getContext('2d');
 g.fillStyle='#080a10';g.fillRect(0,0,1076,604);
 recoveryAtlasDraw(g,art,384,192,192,0,192,96,0,0,1076,329);
 g.fillStyle='rgba(14,11,21,.24)';g.fillRect(0,0,1076,299);
 nightDriveGlow(g,662,144,140,130,'171,155,221',.38);
 recoveryAtlasDraw(g,art,384,192,0,96,96,96,585,69,154,154);
 g.fillStyle=grad(g,0,310,0,382,[[0,'rgba(5,7,9,0)'],[.65,'#08090d'],[1,'#08090d']]);g.fillRect(0,310,1076,294);
 recoveryAtlasDraw(g,art,384,192,192,96,192,96,0,378,1076,226);
 g.fillStyle=grad(g,0,378,0,604,[[0,'rgba(0,0,0,.39)'],[.6,'rgba(0,0,0,.45)'],[1,'rgba(0,0,0,.72)']]);g.fillRect(0,378,1076,226);
 const grain=stageTexture(g,'retro-road-grain-v1',1076,226,(d,i,x,y)=>{const v=stageNoise(x*180,y*70,4501),f=stageNoise(x*370,y*140,4502),a=Math.round(17*(.35+.65*y)*Math.abs(v-.5)+9*Math.abs(f-.5));d[i]=v>.5?137:7;d[i+1]=v>.5?142:9;d[i+2]=v>.5?153:14;d[i+3]=a;});g.drawImage(grain,0,378,1076,226);retroRoadMaterial(g);
 for(const [pts,col,width] of [[[[0,400],[420,401]],'#5e52504f',1],[[[0,411],[376,412]],'#8e74643d',1],[[[132,438],[824,437]],'#b6b4aa6b',1.1],[[[677,386],[790,394],[1076,430]],'#b5a29565',1.6],[[[678,391],[795,401],[1076,426]],'#8f827756',.9],[[[0,498],[1076,498]],'#6b655036',2.2]])line(g,pts,col,width);
 g.fillStyle=grad(g,0,0,1076,0,[[0,'rgba(0,0,0,.22)'],[.12,'rgba(0,0,0,0)'],[.86,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,.18)']]);g.fillRect(0,0,1076,604);
 cached=sky;retroGeneratedCache.set(art,cached);return cached;
}
export function retroLightsLampBase(t){
 const phase=((t%8)+8)%8,active=phase<2.4?2:phase<5.5?0:1,start=active===2?0:active===0?2.4:5.5,previous=active===2?1:active===0?2:0;
 const q=clamp((phase-start)/.20),mix=q*q*(3-2*q);
 return [0,1,2].map(i=>.025+.215*((i===active?mix:0)+(i===previous?1-mix:0)));
}
export function retroLensSpec(power){const p=clamp(power||0);return .38*p*p;}
export function retroLensRibs(power){const v=clamp(power||0);return [-1,0,1].map(j=>({y:j*1.35,half:Math.sqrt(3.2*3.2-j*j*1.35*1.35),alpha:.23*v}));}
export function retroLampLensGrid(power){const v=clamp(power||0);return Array.from({length:7},(_,i)=>{const y=(i-3)*.79;return {y,half:Math.sqrt(Math.max(0,3.18**2-y*y)),alpha:.18*v*(1-Math.abs(i-3)/5)};});}
export function retroLampPowers(d,t,base=retroLightsLampBase(t)){return [0,1,2].map(i=>clamp(base[i]+.79*clamp(d?.lamps?.[i]||0)));}
function retroLightsSignal(c,t,d,art,powers=retroLampPowers(d,t)){
 c.fillStyle=grad(c,523,0,535,0,[[0,'#111116'],[.45,'#1b1b20'],[1,'#090b11']]);c.fillRect(525,183,8,174);
 c.fillStyle='#1c2024';c.fillRect(505,248,22,45);c.fillStyle='#12171d';c.fillRect(509,251,14,38);
 if(art){c.save();c.globalAlpha=.8;recoveryAtlasDraw(c,art,384,192,125,105,19,79,505,248,22,45);c.restore();}
// Cover baked lamp colours; all light is composed from live signal.
 c.fillStyle='#16191e';c.fillRect(508,251,16,39);
 const lamps=[['255,71,62','#ff8b70'],['255,211,96','#fff0b5'],['82,255,138','#b3ffca']];
 for(let i=0;i<3;i++){const y=259+i*11,power=powers[i];circle(c,516,y,4.6,'#14171c','#5a5557',.7);if(power>.03){nightDriveGlow(c,516,y,13+power*8,16+power*8,lamps[i][0],power*.88);c.save();c.globalAlpha=power;circle(c,516,y,3.7,lamps[i][1]);for(const p of retroLampLensGrid(power)){c.globalAlpha=p.alpha;line(c,[[516-p.half,y+p.y],[516+p.half,y+p.y]],'#fff1d9',.35);}for(const p of retroLensCrossGrid(power)){c.globalAlpha=p.alpha;line(c,[[516+p.x,y-p.half],[516+p.x,y+p.half]],'#fff1d9',.3);}c.globalAlpha=retroLensSpec(power);circle(c,515.2,y-1.1,1.25,'#ffffff');c.restore();}}
 c.fillStyle='#17171c';c.fillRect(539,256,13,31);for(let i=0;i<3;i++)line(c,[[539,258+i*10],[554,259+i*10]],'#414047',1);
 c.fillStyle='#302b28';c.fillRect(534,299,14,17);nightDriveGlow(c,541,308,13,16,'255,185,81',.32+.48*(d?.attack||0));circle(c,541,308,4,'#ffe5ac');
}
function retroLightsTitle(c,m,b,d){
 if(!m.track)return;withTextField(c,m,'track',b,font=>{
  c.save();c.translate(b.x,b.y);c.rotate(-.145);c.transform(1,0,-.31,1,0,0);
  const txt=String(m.track).replace(/[\r\n]+/g,' ').toUpperCase();c.font='italic 700 '+b.size+'px '+(font||'"Bad Script", "Segoe UI", sans-serif');c.textAlign='center';c.textBaseline='middle';
  if(!font&&txt==='RETRO LIGHTS'){
   // Original hand-built brush lettering for the stock title; other strings
   // retain the multilingual editable font path.
   const glyphs={R:[[[.06,1],[.27,.02]],[[.25,.09],[.67,.06],[.82,.23],[.65,.44],[.20,.52]],[[.28,.48],[.77,1]]],E:[[[.84,.04],[.25,.07],[.05,1],[.81,.9]],[[.16,.53],[.68,.48]]],T:[[[.05,.12],[.98,.02]],[[.57,.08],[.31,1]]],O:[[[.79,.07],[.40,.04],[.14,.28],[.05,.66],[.14,.91],[.44,.97],[.73,.75],[.87,.35],[.79,.07]]],L:[[[.34,.02],[.08,.95],[.80,.87]]],I:[[[.63,.02],[.30,1]]],G:[[[.86,.12],[.55,.03],[.24,.13],[.06,.58],[.12,.91],[.46,.96],[.80,.70],[.81,.52],[.50,.53]]],H:[[[.28,.02],[.04,1]],[[.94,.02],[.67,1]],[[.17,.54],[.80,.49]]],S:[[[.94,.10],[.68,.02],[.34,.12],[.19,.32],[.38,.47],[.64,.57],[.70,.75],[.51,.92],[.15,.98],[.03,.86]]]};
   const advance=b.size*.74,ht=b.size*.95,total=advance*10.5;
   c.scale(Math.min(1,b.w*.98/total),1);let px=-total/2;
   for(let gi=0;gi<txt.length;gi++){const ch=txt[gi];if(ch===' '){px+=advance*.5;continue;}
    for(const stroke of glyphs[ch]){const pts=stroke.map(([x,y])=>[px+x*advance,-ht/2+y*ht]);
     c.lineJoin='round';c.lineCap='round';c.shadowColor='#ad2eea';c.shadowBlur=9+d.attack*3;line(c,pts,'rgba(188,35,139,.70)',b.size*.15);c.shadowBlur=0;
     line(c,pts,'#f32722',b.size*.145);line(c,pts.map(([x,y])=>[x-.9,y-1.5]),'#ff795b',b.size*.044);
     for(const i of [0,pts.length-1]){const p=pts[i],q=pts[i===0?1:i-1],dx=p[0]-q[0],dy=p[1]-q[1],ll=Math.hypot(dx,dy)||1,ex=p[0]+dx/ll*b.size*.14,ey=p[1]+dy/ll*b.size*.14;poly(c,[[p[0]-dy/ll*b.size*.038,p[1]+dx/ll*b.size*.038],[ex,ey],[p[0]+dy/ll*b.size*.038,p[1]-dx/ll*b.size*.038]],'#f83022');}
    }px+=advance;
   }c.restore();return;
  }
  c.scale(Math.min(1,b.w*.95/(c.measureText(txt).width||1)),1);
  c.lineJoin='round';c.shadowColor='#a22cff';c.shadowBlur=12+d.attack*5;c.strokeStyle='#a12b8b';c.lineWidth=5;c.strokeText(txt,0,2);c.shadowBlur=0;
  c.strokeStyle='#ff7f64';c.lineWidth=1.7;c.strokeText(txt,0,0);c.fillStyle=grad(c,0,-b.size/2,0,b.size/2,[[0,'#ff754d'],[.28,'#ff3424'],[.72,'#f2100b'],[1,'#970b19']]);c.fillText(txt,0,0);c.restore();
 });
}
export function retroRoadReflection(x,y,r,f){const a=clamp(f);return Array.from({length:5},(_,i)=>{const z=(i+1)/5;return {x:x+(18+32*z)*r,y:y+(22+74*z)*r,rx:(14+58*z)*r,ry:(1.4+3.4*z)*r,alpha:a*(.23-.12*z)};});}
const retroStarPlan=Array.from({length:36},(_,i)=>({x:stageHash(i,0,4490)*1076,y:stageHash(i,1,4491)*280,r:.4+stageHash(i,3,4493)*.6,speed:.7+stageHash(i,2,4492),phase:i}));
export function retroLampRoadGlow(power,i){const p=clamp(power),colors=['255,71,62','255,211,96','82,255,138'];return {x:516,y:392+i*5,rx:18+22*p,ry:2+3*p,alpha:.20*p,rgb:colors[i]};}
export const retroHeadlightSpeckPlan=Object.freeze(Array.from({length:140},(_,i)=>{const q=stageHash(i,4,3980);return Object.freeze({q,dy:q*70,dx:(stageHash(i,5,3981)-.5)*(31+q*88),width:1+3*q});}));
export function retroBarCoreAlpha(a){const v=clamp(a||0);return v*.24*clamp((v-.13)/.07);}
export function retroHeadlightStreaks(x,y,r,f,t){const v=clamp(f||0),out=[];if(!v)return out;for(let i=0;i<16;i++){const z=(i+1)/17,shift=Math.sin(t*2.7+i*1.3)*r*(2+8*z);out.push({x:x+(12+38*z)*r+shift,y:y+(29+91*z)*r,length:r*(3+22*z)*( .35+.65*rnd(i+76)),alpha:v*(.13-.085*z)});}return out;}
export function retroRoadCaustics(x,y,r,f,t){const v=clamp(f||0);if(!v)return [];return Array.from({length:24},(_,i)=>{const z=(i+1)/25,yy=Math.max(435,y+12)+z*142*r,xx=x+(14+54*z)*r+(rnd(i+916)-.5)*r*(12+70*z)+Math.sin(t*1.45+i*.7)*r*3*z;return {x:xx,y:yy,length:r*(3+17*z),alpha:v*.19*(1-z),width:Math.max(.45,r*(.6+z))};}).filter(p=>p.y<604);}
export function retroWetAsphalt(x,y,r,f,t){const a=clamp(f||0);if(!a||!(r>0))return [];return Array.from({length:13},(_,i)=>{const z=(i+1)/14,yy=Math.max(435,y+12)+z*150,xx=x+(22+64*z)*r+(rnd(i+3661)-.5)*r*(25+80*z);return {x:xx,y:yy,rx:r*(5+22*z),ry:r*(1+2*z),alpha:.21*a*(1-z)*(.72+.28*Math.sin(t*1.8+i*.51)**2)};}).filter(p=>p.x>=0&&p.x<=1076&&p.y<604);}
function retroWetAsphaltInk(c,x,y,r,f,t){c.save();c.globalCompositeOperation='screen';for(const p of retroWetAsphalt(x,y,r,f,t)){c.save();c.translate(p.x,p.y);c.scale(1,p.ry/p.rx);c.globalAlpha=p.alpha;glow(c,0,0,p.rx,'#67cfff');c.restore();}c.restore();}
export function retroRoadBeam(x,y,r,f){const a=clamp(f||0);if(!a||!(r>0))return [];const start=Math.max(435,y+8);return Array.from({length:3},(_,i)=>{const z=(i+1)/3,near=x+9*r,far=x+72*r,ww=(29+49*z)*r;return {points:[[near-5*r,start],[near+5*r,start],[far+ww,604],[far-ww,604]],alpha:a*(.13-.025*i)};});}
function retroRoadBeamInk(c,x,y,r,f){c.save();c.globalCompositeOperation='screen';for(const q of retroRoadBeam(x,y,r,f)){c.globalAlpha=q.alpha;poly(c,q.points,grad(c,0,435,0,604,[[0,'#87dfff'],[.42,'#318de466'],[1,'#1663ab00']]));}c.restore();}
function retroRoadScattering(c,x,y,r,f,t){c.save();c.beginPath();c.rect(0,435,1076,169);c.clip();retroRoadBeamInk(c,x,y,r,f);for(const p of retroHeadlightStreaks(x,y,r,f,t)){c.globalAlpha=p.alpha;line(c,[[p.x-p.length,p.y],[p.x+p.length,p.y]],'#73cbff',Math.max(.5,r*.85));}for(const p of retroRoadCaustics(x,y,r,f,t)){c.globalAlpha=p.alpha;line(c,[[p.x-p.length,p.y],[p.x+p.length,p.y]],'#b9edff',p.width);}c.globalAlpha=1;retroWetAsphaltInk(c,x,y,r,f,t);c.restore();}
export function retroSignalRoadGlints(lamps){const out=[];for(let i=0;i<3;i++){const v=clamp(lamps?.[i]||0);for(let j=0;j<6;j++){const z=(j+1)/7;out.push({i,x:516+(rnd(i*13+j+911)-.5)*z*48,y:435+z*130,length:2+z*16,alpha:.17*v*(1-z)});}}return out;}
export function retroRoadGlintCore(p){return {x:p.x,y:p.y+.65,length:p.length*.38,alpha:p.alpha*.65};}
export function retroHeadlightRoadPlan(powers,t,art){const x=art?[613,704]:[608,710];return powers.flatMap((v,i)=>{const a=clamp(v||0);if(!a)return [];return Array.from({length:7},(_,j)=>{const f=(j+1)/8;return {x:x[i]+(i?1:-1)*f*12+Math.sin(t*1.6+j+i)*f*3,y:444+f*132,width:8+f*38,height:1.3+f*3,alpha:.15*a*(1-f)};});});}
export function retroHeadlightRoadSplit(q){const f=.68,span=q.width*(1-.30*f);return [-1,1].map(side=>({x:q.x+side*span*.66,y:q.y+q.height*f,width:span*.30,alpha:q.alpha*.44}));}
export function retroHeadlightRoadCore(q){const f=.35;return {x:q.x,y:q.y+q.height*f,width:q.width*(1-.30*f)*.48,alpha:q.alpha*.80};}
function retroHeadlightRoadInk(c,powers,t,art){c.save();c.beginPath();c.rect(0,435,1076,169);c.clip();c.globalCompositeOperation='screen';for(const q of retroHeadlightRoadPlan(powers,t,art)){c.globalAlpha=q.alpha;poly(c,[[q.x-q.width,q.y],[q.x+q.width,q.y],[q.x+q.width*.70,q.y+q.height],[q.x-q.width*.70,q.y+q.height]],'#7bd8ff');const p=retroHeadlightRoadCore(q);c.globalAlpha=p.alpha;line(c,[[p.x-p.width,p.y],[p.x+p.width,p.y]],'#e2f8ff',.65);for(const z of retroHeadlightRoadSplit(q)){c.globalAlpha=z.alpha;line(c,[[z.x-z.width,z.y],[z.x+z.width,z.y]],'#8edbff',.45);}}c.restore();}
export function retroSignalReflectionPatches(lamps,glints=retroSignalRoadGlints(lamps)){return glints.filter(q=>q.alpha>0).map(q=>({...q,depth:1.3+(q.y-435)*.023,alpha:q.alpha*.53}));}
function retroSignalRoadInk(c,lamps){const colors=['#ff705b','#ffdc81','#6bffa9'];c.save();c.beginPath();c.rect(0,435,1076,169);c.clip();c.globalCompositeOperation='screen';const glints=retroSignalRoadGlints(lamps);for(const q of retroSignalReflectionPatches(lamps,glints)){c.globalAlpha=q.alpha;poly(c,[[q.x-q.length,q.y],[q.x+q.length,q.y],[q.x+q.length*.68,q.y+q.depth],[q.x-q.length*.68,q.y+q.depth]],colors[q.i]);}for(const p of glints){if(p.alpha<=0)continue;c.globalAlpha=p.alpha;line(c,[[p.x-p.length,p.y],[p.x+p.length,p.y]],colors[p.i],.8);}for(const p of glints){if(p.alpha<=0)continue;const q=retroRoadGlintCore(p);c.globalAlpha=q.alpha;line(c,[[q.x-q.length,q.y],[q.x+q.length,q.y]],'#f4e9db',.55);}c.restore();}
export function retroGrainOpacity(i,t){const frame=t*8,j=Math.floor(frame),f=frame-j,a=stageHash(i,j,3990),b=stageHash(i,j+1,3990),q=f*f*(3-2*f);return .018+.037*(a+(b-a)*q);}
export function retroHeadlightLensRays(x,y,r,f){const a=clamp(f||0);return Array.from({length:4},(_,i)=>{const angle=(i+.5)*Math.PI/2,span=r*(4+14*a);return {x:x+Math.cos(angle)*r*3,y:y+Math.sin(angle)*r*3,ex:x+Math.cos(angle)*span,ey:y+Math.sin(angle)*span,alpha:.27*a};});}
export function retroMeasuredSpectrum(d,s){const bands=s.bands||[];return d.bars.map((b,i)=>{const v=clamp(Number(bands[i])||0),gain=i<16?.12:i<40?.32:.46;return {...b,h:b.h+(b.h-10)*gain*Math.sqrt(v),tail:b.tail+v*10,alpha:.48*v};});}
function retroCarPaintInk(c,d,art){if(art||d.flare<=0)return;const v=d.flare;c.save();c.beginPath();c.moveTo(443,392);c.lineTo(536,390);c.lineTo(600,407);c.lineTo(692,417);c.lineTo(703,425);c.lineTo(610,426);c.lineTo(523,414);c.lineTo(444,409);c.closePath();c.clip();c.globalCompositeOperation='screen';nightDriveGlow(c,615,413,116,14,'41,142,248',v*.43);nightDriveGlow(c,689,419,49,9,'110,213,255',v*.37);c.restore();}
function retroLights(c,w,h,s,t,m,images){
 const l=retroLightsLayout(w,h),d=retroLightsDrive(s),art=retroReconstructAtlas(c,images?.['retro-art.webp']);c.fillStyle='#080a10';c.fillRect(0,0,w,h);
 c.save();c.translate(l.cx,l.cy);c.scale(l.k,l.k);c.translate(-538,-302);c.drawImage(art?retroLightsGenerated(c,art):retroLightsSky(c),0,0,1076,604);
 for(const p of retroStarPlan){const a=.05+.20*(.5+.5*Math.sin(t*p.speed+p.phase));circle(c,p.x,p.y,p.r,'rgba(220,225,255,'+a+')');}
 for(const b of retroMeasuredSpectrum(d,s)){const y=316-b.h,bt=316+b.tail,a=clamp(b.a+.35*b.alpha);c.strokeStyle=grad(c,0,y,0,bt,[[0,'rgba(181,201,229,0)'],[.28,'rgba(181,201,229,'+a*.68+')'],[.76,'rgba(223,212,190,'+a+')'],[1,'rgba(207,179,141,0)']]);c.lineWidth=1.05;c.beginPath();c.moveTo(b.x,bt);c.lineTo(b.x,y);c.stroke();const core=retroBarCoreAlpha(a);if(core>0){c.strokeStyle='rgba(230,225,210,'+core+')';c.lineWidth=.45;c.beginPath();c.moveTo(b.x,316+b.tail*.4);c.lineTo(b.x,316-b.h*.74);c.stroke();}for(const q of retroSpectrumCoreSegments(b)){c.save();c.globalAlpha=q.alpha;line(c,[[b.x,q.y],[b.x,q.end]],'#edf5ff',.6);c.restore();}}
 const lampPowers=retroLampPowers(d,t);for(let i=0;i<3;i++){const p=retroLampRoadGlow(lampPowers[i],i);nightDriveGlow(c,p.x,p.y,p.rx,p.ry,p.rgb,p.alpha);}
 const headlightPowers=retroHeadlightPair(s,d.flare);retroRoadPatchInk(c,d,t,headlightPowers);retroSignalRoadInk(c,lampPowers);retroLightsSignal(c,t,d,art,lampPowers);
 if(art){nightDriveGlow(c,550,474,186,20,'0,0,0',.8);recoveryAtlasDraw(c,art,384,192,0,0,192,96,375,350,355,132);}else c.drawImage(retroLightsCar(c),369,350,368,137.5);
 retroCarPaintInk(c,d,art);
 const f=d.flare;
 if(f>0||headlightPowers.some(v=>v>0)){
  // Broad optical spill stays on the bass envelope; local lenses respond even without a global flare.
  c.save();c.globalCompositeOperation='screen';
  if(f>0){nightDriveGlow(c,646,409,216,78,'0,91,236',f*.61);
  nightDriveGlow(c,698,486,241,98,'0,103,247',f*.73);
  nightDriveGlow(c,640,464,120,39,'5,153,255',f*.70);}
  retroHeadlightRoadInk(c,headlightPowers,t,!!art);
  for(const [i,[x,y,r]] of (art?[[613,425,1],[704,424,.86]]:[[608,428,1],[710,417,.86]]).entries()){const f=headlightPowers[i];if(f<=0)continue;const speckStyles=retroHeadlightSpeckPlan.map(p=>'rgba(40,170,249,'+f*.18*(1-p.q)+')');
   nightDriveGlow(c,x,y,132*r,52*r,'0,108,255',f*.92);nightDriveGlow(c,x,y,51*r,27*r,'0,165,255',f);
   nightDriveGlow(c,x,y,18*r,13*r,'41,224,255',f);nightDriveGlow(c,x,y,7*r,5*r,'221,255,255',f);
   const streak=grad(c,x-137*r,y,x+137*r,y,[[0,'rgba(21,130,255,0)'],[.34,'rgba(21,130,255,'+f*.35+')'],[.5,'rgba(155,247,255,'+f*.85+')'],[.66,'rgba(21,130,255,'+f*.35+')'],[1,'rgba(21,130,255,0)']]);
   line(c,[[x-137*r,y],[x+137*r,y]],streak,1.8*r);
   circle(c,x,y,3.1*r,'rgba(234,255,255,'+f+')');
    c.save();for(const p of retroHeadlightLensRays(x,y,r,f)){c.globalAlpha=p.alpha;line(c,[[p.x,p.y],[p.ex,p.ey]],'#ddfaff',Math.max(.4,r*.65));}c.restore();
   for(let i=0;i<retroHeadlightSpeckPlan.length;i++){const p=retroHeadlightSpeckPlan[i];c.fillStyle=speckStyles[i];c.fillRect(x+p.dx,y+13+p.dy,p.width,.65);}
   for(const p of retroRoadReflection(x,y,r,f))nightDriveGlow(c,p.x,p.y,p.rx,p.ry,'30,156,255',p.alpha);retroRoadScattering(c,x,y,r,f,t);
  }
  if(f>0){nightDriveGlow(c,698,363,15,7,'14,182,255',f*.42);nightDriveGlow(c,799,353,10,5,'8,178,255',f*.29);}
  c.restore();
 }
 c.save();c.fillStyle='#b6b4cf';for(let i=0;i<65;i++){const x=stageHash(i,0,3992)*1076,y=stageHash(i,0,3993)*604;c.globalAlpha=retroGrainOpacity(i,t);c.fillRect(x,y,1,1);}c.restore();
 c.restore();retroLightsTitle(c,m,l.title,d);
 if(m.artist)withTextField(c,m,'artist',l.credit,font=>{c.save();c.font='italic '+l.credit.size+'px '+(font||'"Bad Script", cursive');c.textAlign='center';c.textBaseline='middle';c.fillStyle='#8e898d';c.translate(l.credit.x,l.credit.y);c.transform(1,0,-.20,1,0,0);const txt=String(m.artist).replace(/[\r\n]+/g,' ');c.scale(Math.min(1,l.credit.w/(c.measureText(txt).width||1)),.88);c.fillText(txt,0,0);c.restore();});
}


const vinylSmooth=(x)=>{x=clamp(x);return x*x*(3-2*x);};
export function sunsetVinylLayout(w,h){
 const wide=w/h>=1.4,k=wide?Math.min(w/1072,h/604):Math.min(w/640,h/720),cx=w/2,cy=h/2;
 const box=(x,y,bw,bh,size)=>({x:cx+x*k,y:cy+y*k,w:bw*k,h:bh*k,size:size*k,safeInk:true});
 const D=(wide?300:282)*k,top=cy-(wide?165:210)*k;
 return {w,h,k,wide,cx,cy,side:D,coverX:cx-D,coverY:top,recordX:cx+D/2,recordY:top+D/2,
 title:box(0,wide?-221:-275,wide?850:590,50,27),
 wave:{x:cx-(wide?430:287)*k,y:cy+(wide?224:175)*k,w:(wide?860:574)*k,progress:cy+(wide?170:110)*k,amp:(wide?48:58)*k}};
}
export function sunsetVinylIntro(t){
 const time=Math.max(0,Number.isFinite(t)?t:0);
 return {open:vinylSmooth((time-.67)/1.03),slide:vinylSmooth((time-.59)/1.12),title:clamp((time-1.18)/1.16),list:clamp((time-1.45)/2.6),wave:vinylSmooth((time-.64)/.50),settle:vinylSmooth((time-1.35)/.78)};
}
export function sunsetVinylPose(l,t){
 const a=sunsetVinylIntro(t),k=l.k,D=l.side,initial=Math.max(D,Math.min(D*1.46,l.w*.76,l.h*.48)),size=initial+(D-initial)*a.slide;
 // Motion is local to the paper stack. A small leftward overshoot settles.
 // Keep the visual bounds centered throughout the independent opening motion.
 const x=l.cx-(size+(l.recordX-l.coverX-D/2)*a.open)/2;
 const y=l.cy-initial/2+(l.coverY-(l.cy-initial/2))*a.slide;
 const recordX=x+size/2+(l.recordX-l.coverX-D/2)*a.open,recordY=y+size/2+(l.recordY-l.coverY-D/2)*a.open;
 return {x,y,size,recordX,recordY,sleeveX:x+D*.49*a.open,a};
}
// Each of the 64 measured frequency bands has two visible marks.
const vinylMarkX=Float64Array.from({length:128},(_,i)=>i/127);
const vinylWaveEnvelope=Float64Array.from({length:128},(_,i)=>.68+.32*Math.sin(Math.PI*i/127));
export function vinylBandLevels(s){
 const out=new Array(128);
 // Evaluate each measured band once; the two submarks keep the original independent heights.
 for(let j=0;j<64;j++){
  const v=clamp(Number(s.bands?.[j])||0),local=clamp(Math.abs(Number(s.wave?.[j])||0));
  const gain=j<8?1:j<24?1.06:j<43?1.22:1.45;
  const channel=j<8?'sub':j<20?'bass':j<43?'mid':'high',measured=clamp(Number(s[channel])||0);
  const base=(Math.pow(v,.49)*.90+local*.10+measured*.10)*gain,i=j*2;
  out[i]={x:vinylMarkX[i],level:Math.min(1,base)};
  out[i+1]={x:vinylMarkX[i+1],level:Math.min(1,base*(.86+.14*local))};
 }
 return out;
}
export function sunsetVinylWave(s){
 return vinylBandLevels(s).map((p,i)=>({x:p.x,y:p.level*vinylWaveEnvelope[i]*48}));
}
// Don't draw the progress strip over the still-opening artwork in portrait/square layouts.
export function sunsetVinylWaveOpacity(l,pose){
 const bottom=Math.max(pose.y+pose.size,pose.recordY+pose.size/2);
 return pose.a.wave*vinylSmooth((l.wave.progress-bottom-6*l.k)/(12*l.k));
}
// Keep low-resolution shipping textures usable while preserving native detail
// when the full-resolution source replaces them. All work is cached per asset.
export function vinylAssetGeometry(kind,width=0){
 // Compact and original-resolution assets have different printed windows.
 if(kind==='sleeve')return width>=768?{cx:.495,cy:.474,rx:.215,ry:.223}:{cx:.373,cy:.495,rx:.259,ry:.263};
 return {cx:.5,cy:.5,rx:.485,ry:.485};
}
export function vinylRecordSourceRect(width,height){
 const side=Math.min(width,height),trim=width>=768?.012:.028,cut=side*(1-2*trim);
 return {x:(width-cut)/2,y:(height-cut)/2,w:cut,h:cut};
}
// Keep the two spectrum halves away from the progress strip, including a
// full-height beat and the rounded end of each stroke.
export function vinylSpectrumBounds(base,progress,up,down,unit){
 return {up:Math.max(0,Math.min(up,base-progress-8*unit)),down:Math.max(0,down)};
}
// Keep the elapsed/duration label clear of the track, even for long recordings.
export function vinylClockTrack(x,nominalWidth,right,labelWidth,gap){
 const available=Math.max(0,right-x),minimum=Math.min(nominalWidth,available)*.55;
 const width=Math.max(0,Math.min(nominalWidth,Math.max(minimum,available-gap-Math.max(0,labelWidth))));
 return {width,labelX:x+width+gap,labelMax:Math.max(0,right-x-width-gap)};
}
// Reserve the final duration's digit count for the entire playback. The current
// label is fitted into that fixed slot, so the track cannot jump backwards.
export function vinylClockReserve(c,clock,duration){
 const text=Number.isFinite(duration)&&duration>0?whiteReliefClock(duration,duration).text:clock.text;
 return c.measureText(text.replace(/\d/g,'8')).width;
}
const vinylClippedCache=new WeakMap();
function vinylClipped(c,img,kind){
 let cache=vinylClippedCache.get(img);if(!cache){cache=new Map();vinylClippedCache.set(img,cache);}
 if(cache.has(kind))return cache.get(kind);
 const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height,n=Math.max(768,Math.min(1536,Math.max(iw,ih))),a=stageCanvas(c,n,n),g=a.getContext('2d'),mask=vinylAssetGeometry(kind,iw);
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 if(kind==='sleeve'){
  g.drawImage(img,0,0,n,n);
  // The restored original sleeve already contains the real, antialiased aperture.
  // Never cut its paper edge a second time; old opaque packs still get the geometric mask.
  const nativeOpening=iw>=768&&g.getImageData(Math.floor(n*mask.cx),Math.floor(n*mask.cy),1,1).data[3]<16;
  if(!nativeOpening){g.globalCompositeOperation='destination-out';g.beginPath();
   g.ellipse(n*mask.cx,n*mask.cy,n*mask.rx,n*mask.ry,0,0,TAU);g.fill();g.globalCompositeOperation='source-over';
  }
 }else{
  g.save();g.beginPath();g.arc(n/2,n/2,n*mask.rx,0,TAU);g.clip();const crop=vinylRecordSourceRect(iw,ih);g.drawImage(img,crop.x,crop.y,crop.w,crop.h,0,0,n,n);
  // Fine, deterministic concentric grooves, confined to the playing surface.
  // They add real high-resolution line detail without painting over the label.
  const inner=kind==='crimson-record'?.185:.223;
  for(let i=0;i<180;i++){
   const r=n*(inner+(.478-inner)*(i+.5)/180);
   circle(g,n/2,n/2,r,null,i%13===0?'rgba(190,190,190,.14)':i%2?'rgba(255,255,255,.045)':'rgba(0,0,0,.16)',Math.max(.65,n/1150));
  }
  circle(g,n/2,n/2,n*.482,null,'rgba(210,210,210,.23)',n/900);g.restore();
 }
 cache.set(kind,a);return a;
}
function vinylRecordArt(c,img,fallback,kind='record'){return img?vinylClipped(c,img,kind):fallback();}
// The window in the paper reveals the same rotating disc surface. A dark
// backing fills only the part of the opening outside the actual disc.
function sunsetVinylLitRecord(c,disc,rx,ry,D,angle){
 c.save();c.translate(rx,ry);c.save();c.rotate(angle);c.drawImage(disc,-D/2,-D/2,D,D);c.restore();
 // The exposed record and the sleeve window share the same world-space light.
 c.beginPath();c.arc(0,0,D*.485,0,TAU);c.clip();c.rotate(.63);
 const gloss=grad(c,0,-D*.18,0,D*.18,[[0,'rgba(255,255,255,0)'],[.39,'rgba(255,255,255,.045)'],[.50,'rgba(255,255,255,.16)'],[.62,'rgba(255,255,255,.052)'],[1,'rgba(255,255,255,0)']]);
 c.fillStyle=gloss;c.fillRect(0,-D*.18,D/2,D*.36);c.restore();
}
function vinylSleeveWindow(c,disc,x,y,D,rx,ry,angle,source){
 const a=source?vinylAssetGeometry('sleeve',source.naturalWidth||source.width):{cx:122/255,cy:125/255,rx:49/255,ry:49/255};
 const sx=x+D*a.cx,sy=y+D*a.cy;
 // Cover the original aperture's translucent fringe without changing the source alpha.
 const fringe=source&&(source.naturalWidth||source.width)>=768?.002:0;
 c.save();c.beginPath();c.ellipse(sx,sy,D*(a.rx+fringe),D*(a.ry+fringe),0,0,TAU);c.clip();
 c.fillStyle='#171717';c.fillRect(x,y,D,D);
 sunsetVinylLitRecord(c,disc,rx,ry,D,angle);c.restore();
}
const vinylCoverFinishCache=new WeakMap();
function vinylCoverFinish(c,img){
 let a=vinylCoverFinishCache.get(img);if(a)return a;
 const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
 if(iw>=768)return img; // full source already contains printed lettering
 const n=768;a=stageCanvas(c,n,n);const g=a.getContext('2d');g.drawImage(img,0,0,n,n);
 g.save();g.textAlign='center';g.textBaseline='middle';g.font='500 18px Arial, sans-serif';g.fillStyle='#98764f';
 const title='S U M M E R   V I N Y L   C O L L E C T I O N';
 g.fillText(title,n/2,n*.081,n*.74);g.fillText(title,n/2,n*.92,n*.74);
 for(const side of [-1,1]){g.save();g.translate(n*(side<0?.065:.935),n/2);g.rotate(side*Math.PI/2);g.fillText(title,0,0,n*.73);g.restore();}
 g.restore();vinylCoverFinishCache.set(img,a);return a;
}
let sunsetVinylPaperCache=null,sunsetVinylDiscCache=null;
function sunsetVinylPalm(g,x,y,k,flip=1){
 g.save();g.translate(x,y);g.scale(k*flip,k);
 const P=(cmds)=>blueRockPath(g,cmds,'#c49c66');
 P([['M',-4,0],['Q',1,-16,1,-32],['Q',0,-49,-6,-62],['L',1,-64],['Q',7,-51,8,-34],['Q',10,-16,6,0],['L',3,2],['L',1,-2],['Z']]);
 g.save();g.translate(-3,-61);
 P([['M',0,3],['C',-10,-10,-24,-15,-34,-6],['Q',-42,0,-40,8],['Q',-35,-1,-28,-3],['Q',-11,-7,0,7],['Z']]);
 P([['M',0,2],['C',-16,-4,-26,4,-29,21],['Q',-29,26,-25,27],['Q',-23,10,-12,9],['L',0,7],['Z']]);
 P([['M',-1,4],['C',-16,-12,-18,-25,-8,-26],['Q',-7,-14,1,-5],['L',3,3],['Z']]);
 P([['M',0,1],['C',5,-24,22,-29,32,-21],['Q',37,-17,35,-14],['C',19,-21,10,-12,5,4],['Z']]);
 P([['M',1,4],['C',16,-10,31,-9,33,0],['Q',23,-3,15,3],['L',4,9],['Z']]);
 P([['M',2,5],['C',14,1,26,9,25,16],['Q',17,9,6,11],['Z']]);
 g.restore();
 g.restore();
}
function sunsetVinylPaper(c){
 if(sunsetVinylPaperCache)return sunsetVinylPaperCache;
 const cover=stageCanvas(c,510,510),g=cover.getContext('2d');g.scale(2,2);
 g.fillStyle=grad(g,0,0,255,255,[[0,'#f4f0e9'],[.32,'#ece9df'],[.71,'#efe8d9'],[1,'#e8dfcf']]);g.fillRect(0,0,255,255);
 g.strokeStyle='rgba(141,130,111,.24)';g.lineWidth=.6;g.strokeRect(5,5,245,245);
 g.fillStyle='#d8cba0';g.fillRect(36,168,180,45);sunsetVinylPalm(g,99,187,1.20);sunsetVinylPalm(g,139,203,.81,-1);
 circle(g,182,85,10,'#c7a273','#b88f63',.8);circle(g,182,85,12,null,'#c29f6b',1.3);
 for(let i=0;i<16;i++){const a=i*TAU/16,r=i%2?17:15;line(g,[[182+Math.cos(a)*r,85+Math.sin(a)*r],[182+Math.cos(a)*(i%2?29:25),85+Math.sin(a)*(i%2?29:25)]],'#c49d69',.9);}
 // Spaced lettering around the border, original stock artwork.
 const phrase='S U M M E R   V I N Y L   C O L L E C T I O N';g.font='bold 8.4px Arial, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ad8e65';
 g.fillText(phrase,127.5,31,219);g.fillText(phrase,127.5,226,219);
 for(const side of [-1,1]){g.save();g.translate(side<0?21:234,127.5);g.rotate(side*Math.PI/2);g.fillText(phrase,0,0,208);g.restore();}
 for(let i=0;i<14000;i++){const x=stageHash(i,1,4101)*255,y=stageHash(i,2,4102)*255,n=stageHash(i,3,4103);g.fillStyle=n>.5?'rgba(255,255,250,.09)':'rgba(91,72,46,.045)';g.fillRect(x,y,.5+n,.45);}
 // Folded plastic and paper edges, no animated shine.
 for(let i=0;i<8;i++){const y=4+i*1.1;line(g,[[3,y],[74,y+stageHash(i,1,4104)*3],[192,y-1],[251,y+2]],'rgba(255,255,255,.35)',.8);}
 for(let i=0;i<12;i++){const y=244+i*.67;line(g,[[5,y],[72,y-2],[113,y-4-stageHash(i,0,4105)*3],[170,y+1],[249,y-1]],i%3?'rgba(255,255,255,.42)':'rgba(130,122,104,.15)',.8);}
 for(let i=0;i<5;i++){const y=5+i*1.25;line(g,[[7,y],[90,y+.4],[171,y-.5],[246,y+.8]],'rgba(126,126,110,.13)',.65);}
 const sleeve=stageCanvas(c,510,510),p=sleeve.getContext('2d');p.scale(2,2);
 p.fillStyle=grad(p,0,0,255,255,[[0,'#ebe3ca'],[.55,'#f1e5c8'],[1,'#ded2b5']]);p.fillRect(0,0,255,255);
 circle(p,122,125,63,'#d4a13b');circle(p,122,125,49,'#151515');for(let i=0;i<14;i++)circle(p,122,125,22+i*1.9,null,'rgba(68,64,57,.17)',.55);circle(p,122,125,49,null,'rgba(95,74,43,.54)',1);
 for(let i=0;i<9;i++){const a=-Math.PI*.84+i*Math.PI*1.32/8;p.save();p.translate(122+Math.cos(a)*87,125+Math.sin(a)*87);p.rotate(a);blueRockPath(p,[['M',-6,-3],['L',-2,-4],['L',6,-2],['L',5,3],['L',-5,3],['Z']],'#d7ab46');p.restore();}
 for(let i=0;i<30;i++){const row=Math.floor(i/5),col=i%5,x=25+col*41+stageHash(i,2,4110)*15,y=185+row*7+stageHash(i,3,4111)*4;p.fillStyle='rgba(116,141,159,.63)';p.fillRect(x,y,7+stageHash(i,1,4112)*7,2.5);}
 for(let i=0;i<16000;i++){const x=stageHash(i,1,4113)*255,y=stageHash(i,2,4114)*255;p.fillStyle=i%2?'rgba(255,255,244,.055)':'rgba(122,92,56,.04)';p.fillRect(x,y,.9,.7);}
 blueRockPath(p,[['M',216,0],['Q',232,10,235,22],['L',248,37],['L',235,33],['Q',228,21,216,0],['Z']],'rgba(255,255,251,.30)');line(p,[[224,3],[236,29],[245,37],[250,37]],'rgba(255,255,252,.52)',1.6);
 p.strokeStyle='#bdb49d';p.lineWidth=1;p.strokeRect(.5,.5,254,254);
 p.globalCompositeOperation='destination-out';p.beginPath();p.arc(122,125,49,0,TAU);p.fill();p.globalCompositeOperation='source-over';
 sunsetVinylPaperCache={cover,sleeve};return sunsetVinylPaperCache;
}
function sunsetVinylDisc(c){
 if(sunsetVinylDiscCache)return sunsetVinylDiscCache;
 const a=stageCanvas(c,512,512),g=a.getContext('2d');g.scale(2,2);const R=125;
 const black=g.createRadialGradient(128,128,50,128,128,R);black.addColorStop(0,'#242424');black.addColorStop(.70,'#202020');black.addColorStop(1,'#171717');circle(g,128,128,R,black,'#1c1b1a',1.2);
 for(let i=0;i<107;i++){const r=63+i*.56;circle(g,128,128,r,null,i%15===0?'rgba(95,94,92,.17)':'rgba(7,8,8,.11)',i%15===0?.75:.25);}
 for(const r of [69,79,90,102,114,122])circle(g,128,128,r,null,'rgba(102,100,99,.13)',.85);
 circle(g,128,128,63,'#e98557');circle(g,128,128,54,'#eab675','#efc387',1.7);
 g.save();g.beginPath();g.arc(128,128,52,0,TAU);g.clip();g.fillStyle='#a58b62';g.fillRect(76,144,104,34);sunsetVinylPalm(g,118,177,1.12);sunsetVinylPalm(g,146,168,.86,-1);circle(g,153,105,9,'#d4b671');g.restore();
 circle(g,128,128,3,'#34312c','#f4d299',.7);
 sunsetVinylDiscCache=a;return a;
}
function sunsetVinylText(c,m,key,b,weight,color,alpha,align='center'){
 if(!m[key]||alpha<=0)return;withTextField(c,m,key,b,font=>{
  c.save();c.globalAlpha*=alpha;c.font=weight+' '+b.size+'px '+(font||'Arial, sans-serif');c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;
  const txt=String(m[key]).replace(/[\r\n]+/g,' ');c.fillText(txt,b.x,b.y,b.w);c.restore();
 });
}
function sunsetVinylCombined(c,m,b,alpha,reveal=1){
 if(!m.artist&&!m.track)return;
 if(textStyle(m,'artist')||textStyle(m,'track')){const half={...b,w:b.w*.48};sunsetVinylText(c,m,'artist',{...half,x:b.x-b.w*.24},'400','#77634e',alpha);sunsetVinylText(c,m,'track',{...half,x:b.x+b.w*.24},'400','#77634e',alpha);return;}
 c.save();c.globalAlpha*=alpha;c.font='400 '+b.size+'px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#77634e';const txt=[m.artist,m.track].filter(Boolean).join(' - '),glyphs=Array.from(txt),full=c.measureText(txt).width||1,scale=Math.min(1,b.w/full);c.translate(b.x,b.y);c.scale(scale,1);c.textAlign='left';c.fillText(glyphs.slice(0,Math.ceil(glyphs.length*reveal)).join(''),-full/2,0);c.restore();
}
function sunsetVinyl(c,w,h,s,t,m,images){
 const l=sunsetVinylLayout(w,h),pose=sunsetVinylPose(l,t),{a,x,y,size:D,recordX:rx,recordY:ry}=pose,k=l.k;
 c.fillStyle=grad(c,0,0,w,h,[[0,'#e99a54'],[.37,'#f9aa60'],[.67,'#f9aa61'],[1,'#e99a55']]);c.fillRect(0,0,w,h);
 nightDriveGlow(c,w*.45,h*.48,w*.68,h*.70,'255,192,118',.29);
 const coverImage=images?.['sunset-vinyl-cover.webp'],cover=coverImage?vinylCoverFinish(c,coverImage):sunsetVinylPaper(c).cover,
 sleeveImage=images?.['sunset-vinyl-sleeve.webp'],
 sleeve=sleeveImage?vinylClipped(c,sleeveImage,'sleeve'):sunsetVinylPaper(c).sleeve,
 disc=vinylRecordArt(c,images?.['sunset-vinyl-record.webp'],()=>sunsetVinylDisc(c));
 nightDriveGlow(c,(x+rx+D/2)/2,y+D+4*k,(rx-x+D/2)*.79,13*k,'103,43,12',.46);
 nightDriveGlow(c,x+D*.64,y+D+2*k,D*.73,7*k,'91,40,14',.66);
 nightDriveGlow(c,rx,y+D+2*k,D*.61,6*k,'105,45,17',.47);
 const angle=Math.max(0,Number.isFinite(t)?t-.67:0)*.66;
 sunsetVinylLitRecord(c,disc,rx,ry,D,angle);
 vinylSleeveWindow(c,disc,pose.sleeveX,y,D,rx,ry,angle,sleeveImage);
 c.drawImage(sleeve,pose.sleeveX,y,D,D);
 c.save();c.shadowColor='rgba(104,63,25,.35)';c.shadowBlur=7*k;c.shadowOffsetX=4*k;c.shadowOffsetY=3*k;c.drawImage(cover,x,y,D,D);c.restore();
 if(images?.cover){const im=images.cover,iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height;if(iw>0&&ih>0){const edge=Math.min(iw,ih);drawPhoto(c,im,(iw-edge)/2,(ih-edge)/2,edge,edge,x+2*k,y+2*k,D-4*k,D-4*k);}}
 sunsetVinylCombined(c,m,l.title,Math.min(1,a.title*3),a.title);
 const b=l.wave,clock=whiteReliefClock(t,s.duration);
 c.save();c.globalAlpha*=sunsetVinylWaveOpacity(l,pose);c.font=12*k+'px Arial, sans-serif';
 const clockTrack=vinylClockTrack(b.x,b.w*.85,b.x+b.w,vinylClockReserve(c,clock,s.duration),8*k),progressW=clockTrack.width;
 line(c,[[b.x,b.progress],[b.x+progressW,b.progress]],'rgba(255,241,212,.46)',1.15*k);
 if(clock.fraction>0)line(c,[[b.x,b.progress],[b.x+progressW*clock.fraction,b.progress]],'#fff4db',1.6*k);
 circle(c,b.x+progressW*clock.fraction,b.progress,3*k,'#fff4db');
 c.textAlign='right';c.textBaseline='middle';c.fillStyle='#fff7e5';if(clockTrack.labelMax>0)c.fillText(clock.text,b.x+b.w,b.progress,clockTrack.labelMax);
 c.beginPath();for(const p of sunsetVinylWave(s)){const x=b.x+p.x*b.w,h=Math.max(1.3*k,p.y/48*b.amp),extent=vinylSpectrumBounds(b.y,b.progress,h*.67,h,k);c.moveTo(x,b.y-extent.up);c.lineTo(x,b.y+extent.down);}
 c.strokeStyle='#fff7e5';c.lineWidth=Math.max(.65,Math.min(2.9*k,b.w/127*.70));c.lineCap='round';c.stroke();c.restore();
}


export function crimsonVinylLayout(w,h){
 const wide=w/h>=1.4,k=wide?Math.min(w/1066,h/604):Math.min(w/640,h/960),cx=w/2,cy=h/2;
 const box=(x,y,bw,bh,size)=>({x:cx+x*k,y:cy+y*k,w:bw*k,h:bh*k,size:size*k,safeInk:true});
 if(wide)return {w,h,k,wide,cx,cy,panel:box(-254,1,460,492,0),portrait:box(373,0,320,604,0),disc:box(212,1,420,420,0),artist:box(-254,-83,436,67,65),track:box(-254,-18,436,55,53),meta:box(-254,215,436,45,11),badge:box(-94,222,114,26,11),bar:{x:cx-471*k,y:cy+91*k,w:434*k,h:122*k},progress:{x:cx-401*k,y:cy+35*k,w:289*k},mark:{x:cx-473*k,y:cy-236*k}};
 return {w,h,k,wide,cx,cy,panel:box(0,211,570,442,0),portrait:box(116,-247,340,466,0),disc:box(-29,-247,388,388,0),artist:box(0,79,534,65,62),track:box(0,139,534,54,50),meta:box(0,393,534,45,13),badge:box(194,405,114,26,11),bar:{x:cx-267*k,y:cy+248*k,w:534*k,h:127*k},progress:{x:cx-196*k,y:cy+193*k,w:327*k},mark:{x:cx-267*k,y:cy+4*k}};
}
export function crimsonVinylAngle(t){return Math.max(0,Number.isFinite(t)?t:0)*2.414;}
export function crimsonVinylSpectrum(s){
 return vinylBandLevels(s).map((p,i)=>({x:p.x,height:3+102*p.level*(i<32?1:i<80?.92:.82),upper:1+40*p.level}));
}
let crimsonPortraitCache=null,crimsonDiscCache=null;
function crimsonPortrait(c){
 if(crimsonPortraitCache)return crimsonPortraitCache;
 const a=stageCanvas(c,480,906),g=a.getContext('2d');g.scale(1.5,1.5);
 const P=(p,f,s=null,w=1)=>blueRockPath(g,p,f,s,w);
 g.fillStyle=grad(g,0,0,320,604,[[0,'#190706'],[.32,'#61100e'],[.67,'#130706'],[1,'#280a08']]);g.fillRect(0,0,320,604);
 // Close cropped portrait: eyebrow, single visible eye and fingers crossing the lower face.
 const skin=[['M',78,-20],['C',99,-34,214,-32,254,7],['C',285,36,321,83,336,133],['L',343,452],['C',328,525,295,587,259,616],['L',115,633],['C',54,597,49,518,43,461],['C',34,397,38,338,30,290],['C',17,204,31,92,78,-20],['Z']];
 P(skin,grad(g,31,0,316,540,[[0,'#7b100b'],[.25,'#ee311e'],[.42,'#fe4122'],[.62,'#b92115'],[.81,'#fb3c20'],[1,'#8c130c']]));
 g.save();P(skin,null);g.clip();
 nightDriveGlow(g,224,58,146,120,'255,75,32',.63);nightDriveGlow(g,284,295,108,116,'255,63,27',.40);nightDriveGlow(g,67,196,57,116,'64,5,3',.66);
 P([['M',48,116],['C',60,78,106,45,158,41],['C',201,37,222,56,234,83],['C',209,72,189,69,162,70],['C',115,72,84,93,67,121],['Z']],grad(g,70,43,200,116,[[0,'#4a0c07'],[.44,'#76160d'],[1,'#3b0805']]));
 nightDriveGlow(g,159,111,103,53,'74,8,5',.47);nightDriveGlow(g,214,55,113,55,'255,63,28',.57);
 for(let i=0;i<620;i++){const u=stageHash(i,1,4201),x=58+u*169,y=77-31*Math.sin(u*Math.PI)+stageHash(i,2,4202)*24;line(g,[[x,y],[x+3+stageHash(i,3,4203)*8,y-2-3*u]],'rgba(37,8,4,.30)',.55+stageHash(i,4,4204)*.45);}
 P([['M',72,157],['Q',120,115,180,130],['Q',216,137,235,156],['Q',208,185,163,187],['Q',108,184,72,157],['Z']],'#6c160e');
 P([['M',87,158],['Q',131,134,174,141],['Q',205,142,217,157],['Q',184,175,153,175],['Q',116,174,87,158],['Z']],grad(g,0,137,0,177,[[0,'#4a110b'],[.43,'#ec5639'],[1,'#a7291a']]));
 g.save();P([['M',87,158],['Q',131,134,174,141],['Q',205,142,217,157],['Q',184,175,153,175],['Q',116,174,87,158],['Z']],null);g.clip();
 circle(g,165,153,22,grad(g,147,133,181,171,[[0,'#270705'],[.42,'#68180f'],[1,'#a52918']]));
 for(let i=0;i<56;i++){const a=i*TAU/56,rr=15+stageHash(i,2,4231)*5;line(g,[[165+12*Math.cos(a),153+12*Math.sin(a)],[165+rr*Math.cos(a),153+rr*Math.sin(a)]],'rgba(26,4,2,.36)',.7);}
 circle(g,165,153,12,'#200504');nightDriveGlow(g,159,146,5.5,8,'255,147,105',.76);circle(g,159,146,2.8,'#f38b65');g.restore();
 P([['M',78,157],['Q',120,120,174,133],['Q',210,138,235,156]],null,'#3e0a06',5);
 P([['M',95,178],['Q',153,199,215,177]],null,'#8b1d10',2.3);
 P([['M',82,149],['Q',138,106,209,132]],null,'rgba(55,5,3,.60)',2.4);
 for(let i=0;i<25;i++){const u=i/24,x=86+u*140,y=156-22*Math.sin(u*Math.PI);line(g,[[x,y],[x-3+u*6,y-5-stageHash(i,3,4232)*4]],'rgba(44,5,3,.65)',.7);}
 P([['M',221,134],['C',222,188,205,222,199,251],['Q',201,264,227,266],['Q',244,262,256,249]],null,'#9e2012',5);
 nightDriveGlow(g,237,218,35,68,'255,78,32',.42);
 P([['M',166,330],['Q',209,304,265,321],['L',301,352],['Q',250,372,204,358],['Z']],'#78180e');
 P([['M',177,334],['Q',224,320,282,338],['Q',239,350,198,346],['Z']],'#d93620');
 // Foreground fingers overlap in different depths, with rounded knuckles.
 for(const [yy,xx,hh] of [[193,40,50],[266,58,47],[337,68,52],[410,91,58]]){
  const finger=[['M',-31,yy+hh],['Q',6,yy-5,xx+51,yy+1],['C',xx+110,yy-4,287,yy+5,339,yy+20],['L',345,yy+hh],['Q',287,yy+hh-12,232,yy+hh-3],['Q',120,yy+hh-4,68,yy+hh+9],['L',-28,yy+hh+35],['Z']];
  P(finger,grad(g,0,yy,0,yy+hh+17,[[0,'#74130e'],[.20,'#e33822'],[.47,'#fa4625'],[.72,'#bb2618'],[1,'#49100a']]));
  P([['M',xx+35,yy+12],['Q',xx+56,yy+3,xx+84,yy+13]],null,'rgba(86,12,7,.48)',2);
  P([['M',xx+116,yy+16],['Q',xx+134,yy+7,xx+151,yy+16]],null,'rgba(91,14,7,.45)',1.6);
  nightDriveGlow(g,xx+67,yy+17,37,14,'255,93,48',.31);nightDriveGlow(g,xx+140,yy+15,30,12,'255,89,42',.26);
  P([['M',285,yy+15],['Q',310,yy+11,332,yy+23],['L',335,yy+hh-10],['Q',307,yy+hh-15,288,yy+hh-6],['Q',278,yy+hh/2,285,yy+15],['Z']],grad(g,285,yy,330,yy+hh,[[0,'rgba(115,22,13,.45)'],[.55,'rgba(232,67,39,.40)'],[1,'rgba(95,13,8,.40)']]));
  for(let j=0;j<3;j++)P([['M',xx+110+j*4,yy+8],['Q',xx+118+j*4,yy+hh*.48,xx+112+j*4,yy+hh*.76]],null,'rgba(65,8,4,.25)',.75);
 }
 for(let i=0;i<28000;i++){const x=stageHash(i,1,4204)*320,y=stageHash(i,2,4205)*604,n=stageHash(i,3,4206);g.fillStyle=n>.57?'rgba(255,118,52,.07)':'rgba(24,3,1,.095)';g.fillRect(x,y,.5+1.3*n,.65+1.2*n);}
 for(let i=0;i<2400;i++){const x=40+stageHash(i,1,4210)*268,y=454+stageHash(i,2,4211)*153;line(g,[[x,y],[x-1.6,y+2+stageHash(i,3,4212)*3]],'rgba(31,5,2,.32)',.7);}
 g.restore();crimsonPortraitCache=a;return a;
}
function crimsonDisc(c){
 if(crimsonDiscCache)return crimsonDiscCache;
 const a=stageCanvas(c,840,840),g=a.getContext('2d');g.scale(2,2);
 const r=209,cx=210,cy=210;
 const v=g.createRadialGradient(cx,cy,70,cx,cy,210);v.addColorStop(0,'#050505');v.addColorStop(.78,'#050505');v.addColorStop(.93,'#111112');v.addColorStop(1,'#303133');circle(g,cx,cy,r,v,'#505153',.8);
 // Metallic anisotropic reflection follows the rotating vinyl surface.
 g.save();g.beginPath();g.arc(cx,cy,208,0,TAU);g.clip();
 const shine=g.createRadialGradient(cx,cy,77,cx,cy,208);
 for(const [p,a] of [[0,.04],[.12,.16],[.21,.32],[.28,.80],[.45,.98],[.60,1],[.78,.83],[.91,.69],[1,.73]])shine.addColorStop(p,'rgba(176,178,181,'+a+')');
 for(let i=0;i<360;i++){const a0=i*TAU/360,step=TAU/360+.001,alpha=.005+.81*Math.pow(Math.abs(Math.cos(a0-.26)),9);
  g.beginPath();g.moveTo(cx+78*Math.sin(a0),cy+78*Math.cos(a0));g.arc(cx,cy,208,Math.PI/2-a0,Math.PI/2-a0-step,true);g.lineTo(cx+78*Math.sin(a0+step),cy+78*Math.cos(a0+step));g.closePath();g.globalAlpha=alpha;g.fillStyle=shine;g.fill();}
 g.globalAlpha=1;
 for(let i=0;i<252;i++){const rr=80+i*.5,n=stageHash(i,1,4261);circle(g,cx,cy,rr,null,i%11===0?'rgba(180,181,183,.085)':'rgba(0,0,0,'+(.09+.28*n)+')',i%11===0?.62:.22+.27*n);}
 for(const rr of [87,96,103,113,126,148,171,190,205])circle(g,cx,cy,rr,null,'rgba(115,116,118,.11)',.65);
 g.restore();circle(g,cx,cy,78,'#171719');
 // Original monochrome label, distinct from the large red portrait.
 g.save();g.beginPath();g.arc(cx,cy,77,0,TAU);g.clip();
 // The label is a diagonal monochrome hand/face composition; crop cache pixels.
 g.translate(cx,cy);g.rotate(-.47);g.filter='grayscale(1) brightness(1.55) contrast(1.25)';
 g.drawImage(crimsonPortrait(c),0,105,480,480,-110,-110,220,220);g.filter='none';g.restore();
 circle(g,cx,cy,7.5,'#030303','#aaa',.4);
 crimsonDiscCache=a;return a;
}
function crimsonPhoto(c,img,x,y,w,h,raw=false){
 const iw=img?.naturalWidth||img?.width,ih=img?.naturalHeight||img?.height;if(!iw||!ih)return;
 const fit=Math.max(w/iw,h/ih),sw=w/fit,sh=h/fit,args=[(iw-sw)/2,(ih-sh)/2,sw,sh,x,y,w,h];if(raw)c.drawImage(img,...args);else drawPhoto(c,img,...args);
}
const crimsonTintCache=new WeakMap();
function crimsonTintedPhoto(c,img,x,y,w,h,pixelScale=1){
 const opacity=photoOpacity(img);if(!opacity)return;
 const iw=img?.naturalWidth||img?.width,ih=img?.naturalHeight||img?.height;if(!iw||!ih)return;
 // Match physical output rather than blur a large export through a fixed 480px image.
 const cw=Math.max(1,Math.min(1024,iw,Math.ceil(w*Math.max(.1,pixelScale)/64)*64)),ch=Math.max(1,Math.round(cw*h/w)),key=cw+'x'+ch+'@'+iw+'x'+ih;
 let cache=crimsonTintCache.get(img);if(!cache){cache=new Map();crimsonTintCache.set(img,cache);}
 let layer=cache.get(key);if(!layer){layer=stageCanvas(c,cw,ch);const g=layer.getContext('2d');crimsonPhoto(g,img,0,0,cw,ch,true);
 g.globalCompositeOperation='multiply';g.fillStyle='#ff3921';g.fillRect(0,0,cw,ch);
 g.globalCompositeOperation='destination-in';crimsonPhoto(g,img,0,0,cw,ch,true);g.globalCompositeOperation='source-over';
 cache.set(key,layer);if(cache.size>4)cache.delete(cache.keys().next().value);}
 c.save();c.globalAlpha*=opacity;c.drawImage(layer,x,y,w,h);c.restore();
}
function crimsonText(c,m,key,b,weight,color,align='left',prefix=''){
 if(!m[key])return;
 withTextField(c,m,key,b,font=>{c.save();c.font=weight+' '+b.size+'px '+(font||'"Segoe UI", Arial, sans-serif');c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;const txt=prefix+String(m[key]).replace(/[\r\n]+/g,' ');c.fillText(txt,align==='left'?b.x-b.w/2:b.x,b.y,b.w);c.restore();});
}
// Warm only the two vinyl renderers' immutable artwork before playback.
export async function prepareVinylTextures(c,scene,images,signal,yieldFrame=()=>new Promise(resolve=>setTimeout(resolve,0))){
 const check=()=>{if(signal?.aborted)throw Error('Подготовка визуализации отменена');};
 check();const im=images||{},jobs=[];
 if(scene==='sunsetVinyl'){
  const cover=im['sunset-vinyl-cover.webp'],sleeve=im['sunset-vinyl-sleeve.webp'],disc=im['sunset-vinyl-record.webp'];
  if(!cover||!sleeve)jobs.push(()=>sunsetVinylPaper(c));
  if(cover)jobs.push(()=>vinylCoverFinish(c,cover));
  if(sleeve)jobs.push(()=>vinylClipped(c,sleeve,'sleeve'));
  jobs.push(()=>vinylRecordArt(c,disc,()=>sunsetVinylDisc(c)));
 }else if(scene==='crimsonVinyl'){
  if(!im['crimson-vinyl-portrait.webp'])jobs.push(()=>crimsonPortrait(c));
  jobs.push(()=>vinylRecordArt(c,im['crimson-vinyl-record.webp'],()=>crimsonDisc(c),'crimson-record'));
 }
 for(const job of jobs){check();job();await yieldFrame();}
 check();
}
function crimsonVinyl(c,w,h,s,t,m,images){
 const l=crimsonVinylLayout(w,h),k=l.k,p=l.panel,f=l.portrait,d=l.disc;
 // Source background is nearly constant away from the record shadow.
 c.fillStyle='#f1f5f9';c.fillRect(0,0,w,h);
 // Oversized faint typography and thin editorial panel boundary.
 c.save();c.font='200 '+155*k+'px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';c.strokeStyle='rgba(106,117,128,.035)';c.lineWidth=.7*k;c.strokeText('AUDIO',p.x,p.y-110*k,p.w*1.4);c.strokeText('RECORD',p.x,p.y+115*k,p.w*1.4);c.restore();
 c.strokeStyle='rgba(93,107,117,.14)';c.lineWidth=.9*k;c.strokeRect(p.x-p.w/2,p.y-p.h/2,p.w,p.h);
 const fx=f.x-f.w/2,fy=f.y-f.h/2;
 c.save();c.beginPath();c.rect(fx,fy,f.w,f.h);c.clip();
 // Very subtle audio-driven parallax of the independent red artwork. No crop gaps.
 const lift=clamp((Number(s.bass)||0)*.65+(Number(s.onset)||0)*.35),zoom=1+.018*lift;
 crimsonPhoto(c,images?.['crimson-vinyl-portrait.webp']||crimsonPortrait(c),f.x-f.w*zoom/2,f.y-f.h*zoom/2,f.w*zoom,f.h*zoom,true);
 if(images?.background)crimsonTintedPhoto(c,images.background,fx,fy,f.w,f.h,(c.canvas?.width||w)/w);c.restore();
 nightDriveGlow(c,d.x-16*k,d.y+24*k,d.w*.80,d.h*.76,'63,70,77',.24);
 nightDriveGlow(c,d.x-12*k,d.y+8*k,d.w*.60,d.h*.60,'39,43,48',.13);
 c.save();c.translate(d.x,d.y);c.rotate(crimsonVinylAngle(t));c.drawImage(vinylRecordArt(c,images?.['crimson-vinyl-record.webp'],()=>crimsonDisc(c),'crimson-record'),-d.w/2,-d.h/2,d.w,d.h);
 const labelArt=images?.['crimson-vinyl-label.webp'];if(labelArt){c.save();c.beginPath();c.arc(0,0,d.w*.174,0,TAU);c.clip();crimsonPhoto(c,labelArt,-d.w*.19,-d.w*.19,d.w*.38,d.w*.38,true);c.restore();circle(c,0,0,d.w*.018,'#080808','#aaa',.4*k);}
 if(images?.cover&&photoOpacity(images.cover)>0){c.save();c.beginPath();c.arc(0,0,d.w*77/420,0,TAU);c.clip();const side=d.w*154/420;crimsonPhoto(c,images.cover,-side/2,-side/2,side,side);c.restore();circle(c,0,0,d.w*7.5/420,'#030303','#aaa',.4*k);}c.restore();
 // Studio highlight stays fixed relative to the scene while label and grooves rotate.
 c.save();c.translate(d.x,d.y);c.rotate(-.63);c.beginPath();c.arc(0,0,d.w*.484,0,TAU);c.arc(0,0,d.w*.185,0,TAU,true);c.clip('evenodd');
 const shine=grad(c,-d.w*.21,0,d.w*.21,0,[[0,'rgba(255,255,255,0)'],[.43,'rgba(255,255,255,.035)'],[.50,'rgba(255,255,255,.12)'],[.58,'rgba(255,255,255,.04)'],[1,'rgba(255,255,255,0)']]);
 c.fillStyle=shine;c.fillRect(-d.w*.21,-d.w/2,d.w*.42,d.w);c.restore();
 // Official emblem in existing dark badge.
 c.save();c.translate(l.mark.x,l.mark.y);c.scale(k,k);circle(c,27,27,25,'#292b2c');drawSonoMark(c,27,27,37,40,'crimson');c.restore();
 crimsonText(c,m,'artist',l.artist,'750','#292a2a');crimsonText(c,m,'track',l.track,'750','#292a2a','left','> ');
 const b=l.bar,pg=l.progress,clock=whiteReliefClock(t,s.duration);
 // Decorative play badge is part of the exported visual, not a player control.
 c.save();c.translate(pg.x-72*k,pg.y-11*k);c.scale(k,k);c.fillStyle='#f5220c';c.beginPath();c.roundRect(0,0,58,23,12);c.fill();poly(c,[[24,6],[24,17],[34,11.5]],'#fff');c.restore();
 c.font='600 '+11*k+'px Arial, sans-serif';
 const clockTrack=vinylClockTrack(pg.x,pg.w,b.x+b.w,vinylClockReserve(c,clock,s.duration),13*k);
 line(c,[[pg.x,pg.y],[pg.x+clockTrack.width,pg.y]],'#b7bcc1',1.5*k);
 const px=pg.x+clockTrack.width*clock.fraction;line(c,[[pg.x,pg.y],[px,pg.y]],'#e82916',3*k);circle(c,px,pg.y,4*k,'#e82916');
 c.textAlign='left';c.textBaseline='middle';c.fillStyle='#292c2e';if(clockTrack.labelMax>0)c.fillText(clock.text,clockTrack.labelX,pg.y,clockTrack.labelMax);
 c.save();c.lineCap='round';c.lineWidth=Math.min(2.35*k,b.w/127*.67);
 const bars=crimsonVinylSpectrum(s);c.beginPath();for(const q of bars){const x=b.x+q.x*b.w;c.moveTo(x,b.y);c.lineTo(x,b.y+q.height*k);}c.strokeStyle='#26282a';c.stroke();
 c.beginPath();for(const q of bars){const x=b.x+q.x*b.w,extent=vinylSpectrumBounds(b.y,pg.y,q.upper*k,0,k);c.moveTo(x,b.y-1*k);c.lineTo(x,b.y-extent.up);}c.strokeStyle='#eb2918';c.stroke();c.restore();
 // Neutral non-interactive pill replaces the original channel promotion.
 const z=l.badge;c.save();c.translate(z.x-z.w/2,z.y-z.h/2);c.scale(k,k);c.shadowColor='rgba(237,40,19,.27)';c.shadowBlur=7*k;c.fillStyle='#ee210e';c.beginPath();c.roundRect(0,0,z.w/k,z.h/k,13);c.fill();c.shadowBlur=0;c.font='700 10px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.fillText('SONOMOTION',z.w/(2*k),z.h/(2*k));c.restore();
}


export function cyanCrowdLayout(w,h){
 const wide=w/h>=1.4,k=wide?Math.min(w/1078,h/604):Math.min(w/604,h/680),cx=w/2,cy=h*(wide?.502:.45);
 const box=(y,bw,bh,size)=>({x:cx,y:cy+y*k,w:bw*k,h:bh*k,size:size*k,safeInk:true});
 return {w,h,wide,k,cx,cy,disc:267*k,inner:99*k,outer:529*k,artist:box(187,420,34,26),track:box(213,410,25,17)};
}
// Immutable geometry and frequency weights: computed once, not 60 times a second.
const cyanCrowdSpectrumGeometry=Array.from({length:128},(_,i)=>{
 const j=i<64?i:127-i,angle=-Math.PI/2+(i+.5)*TAU/128;
 const env=.20+.80*Math.exp(-Math.pow(j/19,1.55)),notch=.25+.75*clamp(j/3),variation=.68+.32*stageHash(j,3,2851);
 const quadrant=i%64,side=Math.min(Math.abs(quadrant-31.5),31.5),oj=Math.min(31,Math.floor(side));
 return {j,angle,cos:Math.cos(angle),sin:Math.sin(angle),env,notch,variation,oj,
  outerEnv:.19+.81*Math.exp(-Math.pow(oj/10.5,1.65)),rim:stageHash(i,4,2852)>.91?7:0,
  edgeNoise:i%2===0?stageHash(i/2,5,2853)*5:0};
});
export function cyanCrowdSpectrum(s){
 const b=Array.from({length:64},(_,i)=>clamp(Number(s.bands?.[i])||0)),attack=clamp(Number(s.onset)||0),bass=clamp(Number(s.bass)||0);
 // Both mirror halves and all four outer quadrants use the same measured bins.
 const levels=new Array(64),bars=new Array(64),edges=new Array(64),outer=new Array(32);
 for(let j=0;j<64;j++){
  const v=b[j],local=.82*v+.09*(b[Math.max(0,j-1)]+b[Math.min(63,j+1)]);
  levels[j]=local;bars[j]=Math.pow(v,1.13);edges[j]=Math.pow(Math.max(v*.92,local),1.10);
 }
 for(let j=0;j<32;j++){
  const ov=Math.max(b[2*j],b[2*j+1])*.72+(b[2*j]+b[2*j+1])*.14;
  outer[j]=Math.pow(ov,1.12);
 }
 const samples=cyanCrowdSpectrumGeometry.map(({j,angle,env,notch,variation,oj,outerEnv})=>({
  angle,level:levels[j],bar:4+env*notch*variation*95*bars[j],edge:29+env*notch*variation*93*edges[j],outer:3+outerEnv*72*outer[oj]
 }));
 return {samples,pulse:clamp(Math.max(bass*.87,attack)),attack};
}
export function cyanCrowdZoom(s){const pulse=clamp(Math.max((Number(s.bass)||0)*.87,Number(s.onset)||0));return 1+.105*pulse;}
export function cyanCrowdClock(t){return whiteReliefClock(t).text.split(' - ')[0].replace(':',' : ');
}
let cyanCrowdArtwork=null;
function cyanCrowdBackdrop(c){
 if(cyanCrowdArtwork)return cyanCrowdArtwork;
 const a=stageCanvas(c,1078,604),g=a.getContext('2d'),P=(p,f,s=null,w=1)=>blueRockPath(g,p,f,s,w);
 rect(g,0,0,1078,604,grad(g,0,0,0,604,[[0,'#b9b7bc'],[.39,'#e8e7e9'],[.69,'#77747b'],[1,'#191820']]));
 // Broad curved overhead shade and light masses in the reference photograph.
 P([['M',0,0],['L',237,0],['C',174,83,126,179,129,298],['Q',65,253,0,205],['Z']],grad(g,0,0,200,218,[[0,'#c2c0c6'],[.46,'#77737d'],[1,'rgba(119,116,125,.20)']]));
 P([['M',0,0],['L',99,0],['Q',25,110,0,249],['Z']],'rgba(255,255,255,.88)');
 for(const [x,y,rx,ry,col,alpha] of [[102,72,260,260,'28,27,35',.48],[346,28,228,171,'255,255,255',.97],[970,77,238,220,'255,255,255',1],[650,55,192,150,'45,44,52',.35],[68,293,235,116,'255,255,255',.95],[973,339,188,210,'255,255,255',.99],[476,240,258,147,'175,174,180',.75]])nightDriveGlow(g,x,y,rx,ry,col,alpha);
 g.save();g.filter='blur(19px)';
 for(const [x,y,xx,yy,ww,alpha] of [[320,-18,75,260,108,.74],[740,-15,1040,250,108,.93],[1030,10,701,298,165,.64],[205,0,439,251,88,.75]])P([['M',x-15,y],['L',xx-ww,yy],['L',xx+ww,yy],['L',x+15,y],['Z']],'rgba(255,255,255,'+alpha+')');
 g.restore();
 // Distant performer and raised arms in the diffuse stage light.
 g.save();g.filter='blur(4px)';
 P([['M',482,198],['Q',478,159,501,132],['Q',515,119,523,132],['L',525,169],['Q',545,173,567,163],['L',588,136],['Q',605,122,611,137],['L',593,191],['Q',591,230,617,278],['L',481,284],['Z']],'#48484e');
 g.beginPath();g.ellipse(548,124,20,27,-.15,0,TAU);g.fillStyle='#55565a';g.fill();nightDriveGlow(g,543,113,19,13,'233,233,236',.64);
 P([['M',504,154],['Q',470,125,458,77],['L',454,44],['L',441,38],['L',458,34],['Q',469,39,473,50],['L',486,91],['L',526,137],['Z']],'#62636a');
 P([['M',581,144],['Q',613,110,619,69],['L',626,29],['L',639,23],['L',643,46],['L',635,105],['L',609,170],['Z']],'#72737a');g.restore();
 const shade=v=>'rgb('+v+','+v+','+Math.min(255,v+5)+')';
 function head(x,y,rx,ry,seed,near=false){
  g.save();g.translate(x,y);g.rotate((stageHash(seed,7,2801)-.5)*.38);
  const v=near?37+Math.floor(stageHash(seed,4,2802)*24):57+Math.floor(stageHash(seed,4,2802)*42);
  P([['M',-rx*1.7,ry*2.8],['Q',-rx*1.75,ry*.9,-rx*.64,ry*.58],['L',rx*.64,ry*.58],['Q',rx*1.65,ry*.78,rx*1.8,ry*2.8],['Z']],grad(g,-rx,0,rx,ry,[[0,shade(v+24)],[.4,shade(v)],[1,shade(v+4)]]));
  // Non-elliptical skull contour, cheek/neck asymmetry and a bright backlit hairline.
  const contour=[['M',-rx*.92,ry*.30],['C',-rx*1.12,-ry*.17,-rx*.92,-ry*.90,-rx*.40,-ry*.99],['C',rx*.25,-ry*1.11,rx*.85,-ry*.80,rx*.96,-ry*.19],['Q',rx*1.08,ry*.28,rx*.62,ry*.78],['Q',rx*.28,ry*1.04,-rx*.23,ry*.92],['Q',-rx*.74,ry*.73,-rx*.92,ry*.30],['Z']];
  P(contour,grad(g,-rx,-ry,rx,ry,[[0,shade(Math.min(235,v+128))],[.18,shade(v+74)],[.43,shade(v+25)],[.73,shade(v+2)],[1,shade(v)]]));g.save();g.clip();
  nightDriveGlow(g,-rx*.42,-ry*.65,rx*.76,ry*.44,'231,231,239',.23);
  nightDriveGlow(g,rx*.23,ry*.56,rx*.76,ry*.52,'11,10,16',.38);
  for(let j=0;j<(near?90:20);j++){const u=stageHash(j,seed,2841),x=(u-.5)*1.8*rx,y=-ry*.89+stageHash(j,seed,2842)*ry*.65;P([['M',x,y],['Q',x+rx*.12,y+ry*.10,x+rx*.09,y+ry*.29]],null,u>.5?'rgba(246,244,249,.18)':'rgba(12,11,17,.31)',near?.8:.4);}
  
  for(let j=0;j<(near?280:55);j++){const u=stageHash(j,seed,2803),v0=stageHash(j,seed,2804),xx=(u-.5)*2*rx,yy=(v0-.5)*2*ry;line(g,[[xx,yy],[xx+(u-.5)*5,yy+2+v0*5]],v0>.54?'rgba(245,245,250,.15)':'rgba(13,13,19,.20)',near?.85:.5);}g.restore();g.restore();
 }
 function arm(x,y,len,angle,width,seed,pose=0){
  g.save();g.translate(x,y);g.rotate(angle);g.scale(width/36,width/36);
  const L=len*36/width,base=-L,light=stageHash(seed,1,2805),tone=d=>Math.min(245,Math.round(38+light*56+d)),skin=grad(g,-19,0,20,0,[[0,shade(tone(70))],[.26,shade(tone(24))],[.66,shade(tone(0))],[.9,shade(tone(27))],[1,shade(tone(92))]]);
  P([['M',-22,17],['C',-25,-L*.27,-16,-L*.63,-12,base+35],['Q',-15,base+22,-16,base+9],['Q',-19,base-2,-9,base-7],['L',9,base-7],['Q',19,base-4,15,base+15],['L',12,base+39],['C',17,-L*.60,23,-L*.26,27,17],['Z']],skin);
  P([['M',-12,base+20],['Q',-24,base+13,-32,base-3],['Q',-36,base-13,-30,base-16],['Q',-24,base-15,-17,base-1],['L',-9,base+1],['Z']],skin);
  const spread=pose===1?.17:pose===2?1.2:1;
  for(let j=0;j<4;j++){const fx=-11+j*8,fh=[34,48,44,30][j]*(pose===1&&j>0?.39:1),lean=(j-1.5)*8*spread;
   P([['M',fx-4,base+2],['C',fx-6,base-10,fx+lean-4,base-fh+9,fx+lean-3,base-fh],['Q',fx+lean+1,base-fh-6,fx+lean+5,base-fh+1],['C',fx+lean+7,base-fh+9,fx+5,base-12,fx+5,base+4],['Z']],skin);}
  nightDriveGlow(g,-5,base+20,12,21,'232,232,239',.19);
  P([['M',-6,base+27],['Q',-4,base+48,-8,base+78],['L',-9,base+110]],null,'rgba(240,240,245,.18)',1.6);
  // Distinct edge lighting and longitudinal tendon/shadow on the larger arms.
  P([['M',-12,base+45],['C',-13,base+90,-22,-L*.22,-19,4]],null,'rgba(252,251,255,.43)',2.8);
  P([['M',8,base+41],['C',8,base+89,17,-L*.30,19,7]],null,'rgba(9,8,15,.30)',3.5);
  for(let j=0;j<4;j++){const fx=-11+j*8;P([['M',fx-2,base-8],['Q',fx+1,base-5,fx+4,base-8]],null,'rgba(24,23,29,.25)',.9);}
  if(width>=35){nightDriveGlow(g,-8,base+L*.44,11,L*.32,'255,254,255',.17);nightDriveGlow(g,12,base+L*.63,10,L*.28,'15,13,20',.24);}
  if(seed%5===0)P([['M',-14,base+39],['L',13,base+38],['L',14,base+45],['L',-14,base+46],['Z']],'#24242b');g.restore();
 }
 for(let row=0;row<3;row++){const y=397+row*63,count=[7,7,6][row];
  for(let j=0;j<count;j++){const seed=row*100+j,x=(j+.2+stageHash(j,row,2806)*.6)*1078/count,yy=y+(stageHash(seed,2,2807)-.5)*62,rx=14+row*8+stageHash(seed,3,2808)*10;
   if(stageHash(seed,5,2809)>.23)arm(x+rx*.3,yy+37,64+row*36+stageHash(seed,6,2810)*105,(stageHash(seed,8,2811)-.5)*.75,12+row*5,seed,seed%3);head(x,yy,rx,rx*1.19,seed,row===2);}}
 for(let i=0;i<34000;i++){const x=stageHash(i,1,2821)*1078,y=stageHash(i,2,2822)*604,n=stageHash(i,3,2823);g.fillStyle=n>.5?'rgba(255,255,255,.055)':'rgba(0,0,0,.055)';g.fillRect(x,y,1.2,1.2);}
 cyanCrowdArtwork=a;return a;
}
function cyanCrowdPhoto(c,img,w,h){
 const iw=img?.naturalWidth||img?.width,ih=img?.naturalHeight||img?.height;if(!iw||!ih)return;
 const z=Math.max(w/iw,h/ih),sw=w/z,sh=h/z;drawPhoto(c,img,(iw-sw)/2,(ih-sh)/2,sw,sh,0,0,w,h);
}


export function cyanCrowdCast(){
 // Exactly twenty generated identities. Three depth rows, not a tiled sea of clones.
 const out=[],roles=[0,3,5,2,1,4,6,4,1,0,6,3,2,5,2,5,4,0,3,1];
 for(const [row,count] of [7,7,6].entries())for(let i=0;i<count;i++){
  const id=out.length,rand=n=>stageHash(id,n,2871),role=roles[id];
  out.push({id,row,role,body:id,phase:rand(1)*TAU,rate:.48+rand(2)*1.15+id*.001,
   strength:.48+rand(3)*.52,flip:1,
   x:(i+.5+(rand(5)-.5)*.47+(row===1?.24:0))*1078/count-(id===19?15:0),
   y:[508,602,720][row]+(rand(6)-.5)*37,
   size:[137,193,259][row]*(.88+rand(7)*.24),
   armScale:[1.04,1.24,1.48][row]*(.94+rand(8)*.14)*(id===19?1.23:id===14?.88:1),pausePhase:rand(9)*TAU,lean:.65+rand(10)*.7,
   hero:id===19?1:id===14?.65:0});
 }return out;
}
const cyanLiveCast=cyanCrowdCast();
// Stable back-to-front order within the three depth rows.
export function cyanCrowdDepthOrder(cast){
 return [...cast].sort((a,b)=>a.row-b.row||a.y-b.y||a.id-b.id);
}
const cyanCrowdPaintOrder=cyanCrowdDepthOrder(cyanLiveCast);
// Depth-specific skin exposure and individual limb thickness. The foreground
// anchor hands keep their full silhouette; the rest vary without changing bones.
export function cyanCrowdArmStyle(p,side){
 const tone=p.row===0?(p.id%4===0?1:2):p.row===2?(p.id%4===0?1:0):(p.id%3);
 const anchor=(p.id===14&&side===1)||(p.id===19&&side===-1);
 const width=anchor?1:.78+.20*stageHash(p.id,side<0?11:12,2871);
 return {tone,width};
}
const cyanLiveArmStyles=cyanLiveCast.map(p=>[cyanCrowdArmStyle(p,-1),cyanCrowdArmStyle(p,1)]);
const cyanSmooth=x=>{const v=clamp(x);return v*v*(3-2*v);};
const swingPhase=(phase,side)=>phase*.47+side*.54;
// Delayed audience response to the performer's alternating call, not an invented audio beat.
export function cyanCrowdCall(p,t){
 const delay=.22+(p.id%7)*.11+p.row*.12,dt=Math.max(0,t-delay);
 const request=.5+.5*Math.sin(dt*TAU/3.7),side=p.x<539?request:1-request;
 const both=cyanSmooth((.5+.5*Math.cos(dt*TAU/5.8+.15)-.48)/.40);
 return cyanSmooth((Math.max(side,both*.88)-.22)/.78)*cyanSmooth((t-delay)/.48);
}
const cyanCrowdRoles=[
 {rate:1,amp:.32,bend:.11,wrist:.15}, // right-hand wave
 {rate:.78,amp:.38,bend:.16,wrist:.12}, // left-hand wave
 {rate:.64,amp:.20,bend:.09,wrist:.07}, // both raised
 {rate:.46,amp:.13,bend:.06,wrist:.045}, // pointing
 {rate:1.18,amp:.17,bend:.20,wrist:.045}, // fist pump
 {rate:.39,amp:.045,bend:.035,wrist:.02}, // quiet dancer
 {rate:.82,amp:.27,bend:.13,wrist:.12} // alternating
];
export function cyanCrowdPose(p,t,s={}){
 const time=Number.isFinite(t)?Math.max(0,t):0,phase=time*p.rate*TAU+p.phase,
  bass=clamp(Number(s.bass)||0),attack=clamp(Number(s.onset)||0),
  band=clamp(Number(s.bands?.[(p.id*11)%64])||0),
  energy=clamp(Number(s.energy)||0),pulse=Math.max(bass*.72,attack*.85,band*.42),
  vigorous=p.role===4?1.38:p.role===5?.44:1,
  breath=.5+.5*Math.sin(phase*.19+p.pausePhase),
  active=.76+.24*cyanSmooth((breath-.10)/.60),
  sway=(Math.sin(phase*.51)*.055+Math.sin(phase*.23+.9)*.022)*p.strength*vigorous*p.lean,
  bob=(Math.sin(phase)*.021+Math.cos(phase*.5)*.013)*vigorous*active-pulse*.025*p.strength,
  raise=.5+.5*Math.sin(phase*.31+p.pausePhase);
 const wantsL=[0,1,1,0,1,0,1][p.role],wantsR=[1,0,1,1,1,0,1][p.role],
  role=cyanCrowdRoles[p.role],call=cyanCrowdCall(p,time);
 const arm=(side,wants)=>{
  const alternating=p.role===6?(side<0?raise:1-raise):1;
  const emphasis=p.role===4?.90+.10*Math.sin(phase*.82+side*.25):1;
  const response=call*(.16+.12*p.strength),music=Math.max(energy,pulse);
  const naturalReach=clamp(cyanSmooth(alternating)*active*(.79+.13*music+response)*emphasis);
  // The two foreground silhouettes are composition anchors in the reference.
  // Keep their raised hands readable without freezing their independent waves.
  const anchorReach=p.hero?(.86+.09*music+.04*Math.sin(swingPhase(phase,side)))*p.hero:0;
  const leftForeground=p.id===14&&side===1;
  const raisedFloor=leftForeground?.94+.025*Math.sin(swingPhase(phase,side)):0;
  const reach=wants?Math.max(naturalReach,anchorReach,raisedFloor):0;
  const swing=phase*role.rate+side*(p.role===2?.18:.6);
  const wave=Math.sin(swing)*role.amp*p.strength*vigorous*(1+.15*music+.20*call)*(1-.42*(p.hero||0));
  // Relaxed arm follows shoulder/body motion rather than locking at a single angle.
  const rest=2.65+.10*Math.sin(swing*.64+side*.7)*p.strength;
  // Continuous shoulder rotation and elbow bend; no teleporting hands or changing limb lengths.
  // Left foreground hand follows a compact near-vertical wave instead of
  // crossing toward the central spectrum. The right anchor remains independent.
  const raisedAngle=leftForeground?.12*Math.sin(swing*.48):.21+wave+.09*side;
  return {angle:rest*(1-reach)+reach*raisedAngle,
   lift:1,gesture:p.role===3?2:p.role===4?1:0,
   bend:clamp(.13+.34*(1-reach)+Math.sin(swing+.65)*role.bend*active,.025,.65),
   wrist:Math.sin(swing*1.31+.9)*role.wrist*reach,reach};
 };
 return {sway,bob,tilt:sway*.85,left:arm(-1,wantsL),right:arm(1,wantsR),pulse,call};
}
export function cyanCrowdDjPose(t,s={}){
 const time=Number.isFinite(t)?Math.max(0,t):0,phase=time*TAU/6.8,
  pulse=clamp(Math.max(Number(s.onset)||0,(Number(s.bass)||0)*.8)),
  velocity=Math.cos(phase),stepPhase=time*TAU*.86,
  stride=Math.sin(stepPhase)*Math.abs(velocity);
 const request=.5+.5*Math.sin(time*TAU/3.7),both=cyanSmooth((.5+.5*Math.cos(time*TAU/5.8+.15)-.48)/.40);
 const salute=clamp(both*(.76+.20*pulse));
 const left=.15+1.23*(1-cyanSmooth(request))+.12*Math.sin(time*2.2)-pulse*.12,
  right=.15+1.23*(1-cyanSmooth(1-request))+.14*Math.sin(time*1.9+1)-pulse*.12;
 const d={x:538+95*Math.sin(phase),step:stride,bob:Math.abs(stride)*3+pulse*2,
  left:left*(1-salute)+(.33+.07*Math.sin(time*1.8))*salute,
  right:right*(1-salute)+(.34+.08*Math.cos(time*1.7))*salute,
  direction:velocity,request,salute};d.feet=cyanCrowdDjFeet(time,d);return d;
}
function cyanCrowdCell(c,art,index,x,y,w,h,crop=[0,0,1,1]){
 const cw=(art.naturalWidth||art.width)/4,ch=(art.naturalHeight||art.height)/3;
 const [u,v,sw,sh]=crop;c.drawImage(art,(index%4+u)*cw,(Math.floor(index/4)+v)*ch,sw*cw,sh*ch,x,y,w,h);
}
// Use the actual high-resolution generated figures for full-size rendering.
// Only tiny preview sprites use one cached half-resolution atlas, never a per-person surface.
// Remove thin atlas seams/blocks without replacing the generated identities.
// Connected morphological core is computed once per decoded people atlas.
export function cyanCrowdSilhouette(alpha,w,h){
 const n=w*h,rx=Math.max(1,Math.round(w*.033)),ry=Math.max(2,Math.round(h*.052)),stride=w+1;
 const sum=new Int32Array(stride*(h+1));
 function integral(dst,src,threshold){dst.fill(0);for(let y=0;y<h;y++){let row=0;for(let x=0;x<w;x++){row+=src[y*w+x]>=threshold?1:0;dst[(y+1)*stride+x+1]=dst[y*stride+x+1]+row;}}}
 const area=(a,x0,y0,x1,y1)=>a[y1*stride+x1]-a[y0*stride+x1]-a[y1*stride+x0]+a[y0*stride+x0];
 integral(sum,alpha,96);
 const core=new Uint8Array(n),queue=new Int32Array(n);let coreCount=0;
 for(let y=0;y<h;y++)for(let x=rx;x<w-rx;x++){
  const x0=x-rx,x1=x+rx+1,y0=Math.max(0,y-ry),y1=Math.min(h,y+ry+1),count=(x1-x0)*(y1-y0);
  if(area(sum,x0,y0,x1,y1)>=count*.98){core[y*w+x]=1;coreCount++;}
 }
 if(coreCount<Math.max(8,n*.015))return alpha.slice();
 let best=new Int32Array(0);for(let i=0;i<n;i++)if(core[i]===1){let head=0,tail=1;queue[0]=i;core[i]=2;
  while(head<tail){
   const j=queue[head++],x=j%w;
   // Preserve left/right/up/down visitation and ties; no temporary neighbour array.
   if(x&&core[j-1]===1){core[j-1]=2;queue[tail++]=j-1;}
   if(x+1<w&&j+1<n&&core[j+1]===1){core[j+1]=2;queue[tail++]=j+1;}
   if(j>=w&&core[j-w]===1){core[j-w]=2;queue[tail++]=j-w;}
   if(j+w<n&&core[j+w]===1){core[j+w]=2;queue[tail++]=j+w;}
  }
  if(tail>best.length)best=queue.slice(0,tail);
 }
 if(best.length<n*.012)return alpha.slice();
 core.fill(0);for(const i of best)core[i]=1;
 integral(sum,core,1);
 const out=new Uint8ClampedArray(n),dx=rx+2,dy=ry+2;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x;if(!alpha[i])continue;
  if(area(sum,Math.max(0,x-dx),Math.max(0,y-dy),Math.min(w,x+dx+1),Math.min(h,y+dy+1)))out[i]=alpha[i];
 }
 return out;
}
export function cyanCrowdEdgeAlpha(mask,w,h){
 const out=new Uint8ClampedArray(mask);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x,v=mask[i];if(!v)continue;
  let sum=0,n=0;
  if(x>0){sum+=mask[i-1];n++;}if(x+1<w){sum+=mask[i+1];n++;}
  if(y>0){sum+=mask[i-w];n++;}if(y+1<h){sum+=mask[i+w];n++;}
  const avg=n?sum/n:v;out[i]=Math.round(Math.min(v,v*.76+avg*.24));
 }
 return out;
}
const cyanCrowdCleanCache=new WeakMap();
export function cyanCrowdPeopleClean(c,art){
 let cached=cyanCrowdCleanCache.get(art);if(cached)return cached;
 const w=art.naturalWidth||art.width,h=art.naturalHeight||art.height,cw=w/5,ch=h/4;
 if(!Number.isInteger(cw)||!Number.isInteger(ch)||cw<40||ch<40)return art;
 const a=stageCanvas(c,w,h),g=a.getContext('2d');g.drawImage(art,0,0);
 const pixels=g.getImageData(0,0,w,h),d=pixels.data,alpha=new Uint8ClampedArray(cw*ch);
 for(let row=0;row<4;row++)for(let col=0;col<5;col++){
  const ox=col*cw,oy=row*ch;let oldCount=0,newCount=0;
  for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){const i=y*cw+x;alpha[i]=d[((oy+y)*w+ox+x)*4+3];if(alpha[i])oldCount++;}
  const mask=cyanCrowdSilhouette(alpha,cw,ch);
  for(const v of mask)if(v)newCount++;
  // In ambiguous or tiny legacy silhouettes, never erase a person.
  const accepted=newCount&&newCount>=oldCount*.60?mask:alpha;
  const soft=cyanCrowdEdgeAlpha(accepted,cw,ch);
  const person=cyanLiveCast[row*5+col],depth=person.row,lightSide=person.x<539?-1:1;
  for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){
   const i=y*cw+x,k=((oy+y)*w+ox+x)*4;
   d[k+3]=soft[i];
   if(!soft[i])continue;
   const head=clamp(1-y/(ch*.74)),lift=[.12,.055,.015][depth]*head,
    lateral=clamp(.5+lightSide*(x/cw-.5)),
    edge=(1-soft[i]/255)*head*[.20,.16,.12][depth],
    rim=clamp((lateral-.48)/.52)*head*[.035,.048,.064][depth],
    shadow=clamp((y/ch-.58)/.42)*[.05,.10,.17][depth];
   for(let channel=0;channel<3;channel++){const v=d[k+channel];d[k+channel]=Math.round(clamp((v+(230-v)*(lift+edge+rim))/255*(1-shadow))*255);}
  }
 }
 g.putImageData(pixels,0,0);cyanCrowdCleanCache.set(art,a);return a;
}
const cyanCrowdPeopleMipCache=new WeakMap();
export function cyanCrowdPeopleResolution(projectedSize,preview=true){
 return preview&&Number.isFinite(projectedSize)&&projectedSize<88?'half':'full';
}
export function cyanCrowdPeopleMip(c,art){
 const w=art.naturalWidth||art.width,h=art.naturalHeight||art.height;
 if(!(w>=800&&h>=640))return art;
 let mip=cyanCrowdPeopleMipCache.get(art);if(mip)return mip;
 mip=stageCanvas(c,w/2,h/2);
 const g=mip.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 g.drawImage(cyanCrowdPeopleClean(c,art),0,0,mip.width,mip.height);
 cyanCrowdPeopleMipCache.set(art,mip);return mip;
}
function cyanCrowdBody(c,art,body,x,y,w,h){
 const cw=(art.naturalWidth||art.width)/5,ch=(art.naturalHeight||art.height)/4;
 c.drawImage(art,(body%5)*cw,Math.floor(body/5)*ch,cw,ch,x,y,w,h);
}
const cyanCrowdShoulderArt=[[.28,.30,.61],[.24,.24,.64],[.31,.30,.60],[.26,.28,.65],[.28,.27,.61],[.30,.30,.61],[.24,.24,.65],[.30,.30,.61],[.23,.24,.62],[.32,.31,.60],[.28,.30,.62],[.30,.29,.61],[.25,.28,.61],[.30,.31,.61],[.26,.25,.62],[.29,.28,.62],[.24,.24,.64],[.32,.32,.61],[.28,.29,.62],[.31,.30,.61]];
export function cyanCrowdArmGeometry(size,side,pose){
 const upper=size*.43,fore=size*.39,hand=size*.18,angle=pose.angle,bend=pose.bend||0,wrist=pose.wrist||0;
 const angles=[angle,angle-bend,angle-bend+wrist],lengths=[upper,fore,hand],points=[[0,0]];
 for(let i=0;i<3;i++){const p=points[i];points.push([p[0]+side*Math.sin(angles[i])*lengths[i],p[1]-Math.cos(angles[i])*lengths[i]]);}
 return {points,lengths,angles};
}
// Generate clean high-resolution transparent joint artwork once per decoded art.
const cyanCrowdDetailCache=new WeakMap(),cyanCrowdDetailCell=256;
function cyanCrowdHasDetail(detail){return !!detail&&(detail.naturalWidth||detail.width)===768&&(detail.naturalHeight||detail.height)===512;}
// Preserve the full connected hand (including narrow fingers), removing only
// detached fragments. Never expand the original alpha or fill transparent holes.
export function cyanCrowdDetailMask(alpha,w,h){
 const n=w*h;if(alpha.length!==n||!n)return alpha.slice();
 const seen=new Uint8Array(n),queue=new Int32Array(n);let largest=[],strong=0;
 for(let i=0;i<n;i++)if(alpha[i]>=96)strong++;
 if(strong<16)return alpha.slice();
 for(let i=0;i<n;i++)if(alpha[i]>=96&&!seen[i]){
  let head=0,tail=1;queue[0]=i;seen[i]=1;
  while(head<tail){
   const j=queue[head++],x=j%w,y=Math.floor(j/w);
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    if((!dx&&!dy)||x+dx<0||x+dx>=w||y+dy<0||y+dy>=h)continue;
    const k=j+dy*w+dx;if(!seen[k]&&alpha[k]>=96){seen[k]=1;queue[tail++]=k;}
   }
  }
  if(tail>largest.length)largest=Array.from(queue.subarray(0,tail));
 }
 // A legacy or naturally multipart silhouette must not lose substantial parts.
 if(largest.length<strong*.90)return cyanCrowdEdgeAlpha(alpha,w,h);
 const core=new Uint8Array(n);for(const i of largest)core[i]=1;
 const mask=new Uint8ClampedArray(n);
 for(let i=0;i<n;i++)if(alpha[i]){
  if(core[i]){mask[i]=alpha[i];continue;}
  const x=i%w,y=Math.floor(i/w);let close=false;
  for(let dy=-2;dy<=2&&!close;dy++)for(let dx=-2;dx<=2;dx++){
   if(dx*dx+dy*dy>5||x+dx<0||x+dx>=w||y+dy<0||y+dy>=h)continue;
   if(core[i+dy*w+dx]){close=true;break;}
  }
  if(close)mask[i]=alpha[i];
 }
 // Gentle two-pixel inward antialiasing, leaving opaque interiors unchanged.
 return cyanCrowdEdgeAlpha(cyanCrowdEdgeAlpha(mask,w,h),w,h);
}
const cyanCrowdDetailCleanCache=new WeakMap();
export function cyanCrowdDetailClean(c,detail){
 if(!cyanCrowdHasDetail(detail))return detail;
 let cached=cyanCrowdDetailCleanCache.get(detail);if(cached)return cached;
 const n=256,w=768,h=512,a=stageCanvas(c,w,h),g=a.getContext('2d');g.drawImage(detail,0,0);
 const image=g.getImageData(0,0,w,h),data=image.data,alpha=new Uint8ClampedArray(n*n);
 for(let cell=0;cell<6;cell++){
  const ox=(cell%3)*n,oy=Math.floor(cell/3)*n;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)alpha[y*n+x]=data[((oy+y)*w+ox+x)*4+3];
  const mask=cyanCrowdDetailMask(alpha,n,n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)data[((oy+y)*w+ox+x)*4+3]=mask[y*n+x];
 }
 g.putImageData(image,0,0);cyanCrowdDetailCleanCache.set(detail,a);return a;
}
export function cyanCrowdDetailBounds(size,index,len){
 const wide=[.24,.19,.24][index]*size;
 return {x:-wide/2,y:-len*1.16,w:wide,h:len*1.32};
}
function cyanCrowdPaintDetail(g,kind,tone){
 const v=[38,65,91][tone],shade=d=>'rgb('+[0,0,3].map(k=>Math.max(0,Math.min(255,v+d+k))).join(',')+')';
 const skin=grad(g,-.45,0,.48,0,[[0,shade(94)],[.14,shade(48)],[.42,shade(18)],[.71,shade(-13)],[.88,shade(6)],[1,shade(74)]]);
 const P=(p,f,s=null,w=.012)=>blueRockPath(g,p,f,s,w);
 if(kind<2){
  P([['M',-.30,.11],['C',-.47,-.10,-.43,-.48,-.30,-.66],['Q',-.23,-.85,-.22,-1.04],['Q',0,-1.13,.22,-1.04],['C',.27,-.85,.34,-.66,.37,-.48],['Q',.46,-.13,.30,.11],['Q',0,.17,-.30,.11],['Z']],skin);
  P([['M',-.29,.04],['C',-.39,-.27,-.32,-.56,-.23,-.89]],null,shade(96),.035);
  P([['M',.22,.04],['C',.32,-.26,.24,-.57,.17,-.91]],null,shade(-21),.041);
  P([['M',-.10,-.02],['C',-.16,-.29,-.08,-.54,-.11,-.80]],null,'rgba(235,235,238,.18)',.026);
  if(kind===0)P([['M',-.31,.06],['Q',0,-.10,.31,.06],['L',.29,.13],['Q',0,.18,-.29,.13],['Z']],shade(-4));
  else P([['M',-.21,-.91],['Q',0,-.87,.23,-.92]],null,'rgba(18,18,21,.30)',.027);
  return;
 }
 const gesture=kind-2;
 const finger=(x,y,tipX,tipY,r)=>{
  P([['M',x-r,y],['C',x-r*1.3,y-.15,tipX-r,tipY+.12,tipX-r,tipY+r],['Q',tipX,tipY-r*.55,tipX+r,tipY+r],['C',tipX+r,tipY+.14,x+r*1.1,y-.10,x+r,y],['Z']],skin);
  P([['M',x-r*.47,y-.06],['Q',tipX-r*.20,tipY+.20,tipX-r*.20,tipY+.09]],null,'rgba(247,247,249,.23)',.018);
 };
 if(gesture===0){
  finger(-.22,-.40,-.37,-.85,.066);finger(-.09,-.49,-.14,-1.07,.073);
  finger(.05,-.51,.08,-1.12,.073);finger(.18,-.42,.31,-.92,.066);
 }else if(gesture===2){
  finger(-.16,-.48,-.17,-1.12,.078);
  for(const [x,y] of [[-.02,-.66],[.12,-.63],[.24,-.56]])P([['M',x-.075,-.36],['Q',x-.13,y,x,y-.06],['Q',x+.13,y,x+.08,-.34],['Z']],skin);
 }else{
  for(const [x,y] of [[-.22,-.75],[-.07,-.84],[.08,-.83],[.23,-.74]])P([['M',x-.085,-.36],['Q',x-.13,y,x,y-.07],['Q',x+.14,y,x+.085,-.36],['Z']],skin);
 }
 P([['M',-.16,.10],['L',-.20,-.17],['Q',-.36,-.31,-.34,-.48],['Q',-.29,-.58,-.20,-.51],['Q',-.15,-.40,-.09,-.42],['Q',.10,-.58,.27,-.47],['Q',.37,-.33,.25,-.13],['L',.16,.10],['Q',0,.15,-.16,.10],['Z']],skin);
 P([['M',-.18,-.14],['Q',-.02,-.32,.16,-.32]],null,'rgba(24,24,26,.32)',.025);
 P([['M',-.08,-.06],['Q',-.16,-.27,-.21,-.35]],null,'rgba(249,249,250,.25)',.022);
 if(gesture===1)for(let i=0;i<3;i++)P([['M',-.15+i*.145,-.67],['L',-.13+i*.145,-.49]],null,'rgba(20,20,24,.40)',.025);
}
// Derive color variants from one raster to preserve the exact alpha mask.
export function cyanCrowdDetailTone(data,tone){
 const result=new Uint8ClampedArray(data);
 if(tone===1)return result;
 const strength=tone===0?.19:.16,target=tone===0?[0,0,0]:[235,235,238];
 for(let i=0;i<result.length;i+=4){
  if(!result[i+3])continue;
  for(let channel=0;channel<3;channel++)result[i+channel]=Math.round(data[i+channel]*(1-strength)+target[channel]*strength);
 }
 return result;
}
export function cyanCrowdDetailAtlas(c,art,detail=null){
 const generated=cyanCrowdHasDetail(detail),key=generated?detail:art;
 let atlas=cyanCrowdDetailCache.get(key);if(atlas)return atlas;
 const n=cyanCrowdDetailCell;
 atlas=stageCanvas(c,n*5,n*3);const g=atlas.getContext('2d'),source=generated?cyanCrowdDetailClean(c,detail):null;
 if(generated){
  const tile=stageCanvas(c,n,n),tg=tile.getContext('2d'),atlasPixels=g.createImageData(n*5,n*3);
  for(let kind=0;kind<5;kind++){
   tg.clearRect(0,0,n,n);tg.save();
   // Align the original elbow/wrist axes once, before creating the tones.
   tg.save();const shift=[-26.5,-17.2,-12.5,6.5,12.5][kind],shear=[.126,.085,0,0,0][kind];
   tg.transform(1,0,shear,1,shift,0);
   tg.drawImage(source,(kind%3)*n,Math.floor(kind/3)*n,n,n,0,0,n,n);tg.restore();
   tg.globalCompositeOperation='destination-in';
   const fade=tg.createLinearGradient(0,0,0,n),stops=kind<2?[[0,0],[.035,0],[.115,1],[.86,1],[.95,0],[1,0]]:[[0,1],[.86,1],[.95,0],[1,0]];
   for(const [p,a] of stops)fade.addColorStop(p,'rgba(255,255,255,'+a+')');tg.fillStyle=fade;tg.fillRect(0,0,n,n);
   if(kind===1){tg.beginPath();tg.moveTo(0,0);tg.lineTo(n,0);tg.lineTo(n,n*.72);tg.bezierCurveTo(n*.74,n*.81,n*.68,n*.91,n*.62,n);tg.lineTo(n*.38,n);tg.bezierCurveTo(n*.32,n*.91,n*.26,n*.81,0,n*.72);tg.closePath();tg.fillStyle='#fff';tg.fill();}
   tg.restore();
   const original=tg.getImageData(0,0,n,n);
   for(let tone=0;tone<3;tone++){
    const pixels=cyanCrowdDetailTone(original.data,tone);
    for(let y=0;y<n;y++){
     const offset=((tone*n+y)*n*5+kind*n)*4;
     atlasPixels.data.set(pixels.subarray(y*n*4,(y+1)*n*4),offset);
    }
   }
  }
  // One complete upload avoids backend-dependent partial canvas writes.
  g.putImageData(atlasPixels,0,0);
 }else{
  for(let tone=0;tone<3;tone++)for(let kind=0;kind<5;kind++){
   g.save();g.beginPath();g.rect(kind*n,tone*n,n,n);g.clip();
   g.translate((kind+.5)*n,(tone+1)*n-n*.16/1.32);
   g.scale(n,n/1.32);cyanCrowdPaintDetail(g,kind,tone);g.restore();
  }
 }
 cyanCrowdDetailCache.set(key,atlas);return atlas;
}
function cyanCrowdArmPart(c,atlas,kind,index,len,size,tone,widthScale){
 const n=cyanCrowdDetailCell,b=cyanCrowdDetailBounds(size,index,len);
 c.drawImage(atlas,kind*n,tone*n,n,n,b.x*widthScale,b.y,b.w*widthScale,b.h);
}
function cyanCrowdArm(c,art,x,y,size,side,pose,tone=1,detail=null,widthScale=1){
 if(!pose)return;
 const atlas=cyanCrowdDetailAtlas(c,art,detail),upper=size*.43,fore=size*.39,hand=size*.18;
 c.save();c.translate(x,y);c.scale(side,1);c.rotate(pose.angle);
 cyanCrowdArmPart(c,atlas,0,0,upper,size,tone,widthScale);
 c.translate(0,-upper);c.rotate(-(pose.bend||0));
 cyanCrowdArmPart(c,atlas,1,1,fore,size,tone,widthScale);
 c.translate(0,-fore);c.rotate(pose.wrist||0);
 cyanCrowdArmPart(c,atlas,2+(pose.gesture||0),2,hand,size,tone,widthScale);c.restore();
}
// A bounded preview cache keyed by decoded art; no growing per-frame or per-size maps.
const cyanCrowdPreviewCache=new WeakMap();
export function cyanCrowdPreviewBudget(preview=false){
 return preview?{stageW:648,stageH:364,glowSize:128,djSize:256,batchedSpectrum:true}:
 {stageW:1920,stageH:1080,glowSize:0,djSize:0,batchedSpectrum:true};
}
// One high-resolution generated stage per art, with a separate smaller preview.
const cyanCrowdFullStageCache=new WeakMap(),cyanCrowdFogCache=new WeakMap();
export function cyanCrowdFogPose(t,s={}){
 const time=Number.isFinite(t)?Math.max(0,t):0,drive=clamp(Math.max(Number(s.onset)||0,(Number(s.bass)||0)*.78));
 return [{x:360+Math.sin(time*.24+.2)*148,y:200+Math.cos(time*.19)*32,w:920,h:290,alpha:.12+.08*drive},
  {x:780+Math.sin(time*.17+2.1)*164,y:326+Math.sin(time*.23)*35,w:1020,h:238,alpha:.09+.045*drive}];
}
export function cyanCrowdFogTexture(c,art){
 let a=cyanCrowdFogCache.get(art);if(a)return a;
 a=stageCanvas(c,384,192);const g=a.getContext('2d');
 for(let i=0;i<23;i++){
  const x=30+stageHash(i,1,2890)*324,y=56+stageHash(i,2,2891)*80;
  nightDriveGlow(g,x,y,32+stageHash(i,3,2892)*80,13+stageHash(i,4,2893)*35,'247,247,250',.18+stageHash(i,5,2894)*.16);
 }
 // Fade every edge so movement never exposes a rectangular sprite boundary.
 g.globalCompositeOperation='destination-in';const gx=g.createLinearGradient(0,0,384,0);
 for(const [p,v] of [[0,0],[.16,1],[.84,1],[1,0]])gx.addColorStop(p,'rgba(255,255,255,'+v+')');g.fillStyle=gx;g.fillRect(0,0,384,192);
 const gy=g.createLinearGradient(0,0,0,192);for(const [p,v] of [[0,0],[.18,1],[.82,1],[1,0]])gy.addColorStop(p,'rgba(255,255,255,'+v+')');g.fillStyle=gy;g.fillRect(0,0,384,192);
 g.globalCompositeOperation='source-over';cyanCrowdFogCache.set(art,a);return a;
}
// Canvas filter/shadow radii are device pixels, not transformed scene units.
// Keep the same apparent stage softness at preview and export resolutions.
export function cyanCrowdStageBlur(width,height){
 return 16*Math.min(width/1078,height/604);
}
export function cyanCrowdSpectrumBlur(pulse,sceneScale,pixelScale){
 return clamp(Number(pulse)||0)*5*sceneScale*pixelScale;
}
function cyanCrowdPaintStage(c,art){
 const P=(p,f,s=null,w=1)=>blueRockPath(c,p,f,s,w);
 rect(c,0,0,1078,604,grad(c,0,0,0,604,[[0,'#d8d7da'],[.45,'#aaa9ae'],[.72,'#636168'],[1,'#24242a']]));
 c.save();c.globalAlpha=.32;cyanCrowdCell(c,art,11,0,-34,1078,638,[4/128,24/128,118/128,79/128]);c.restore();
 P([['M',0,0],['L',234,0],['C',155,89,106,190,86,308],['L',0,340],['Z']],grad(c,0,0,200,170,[[0,'#b1afb4'],[.55,'#747179'],[1,'rgba(83,80,89,.32)']]));
 P([['M',0,0],['L',95,0],['C',47,80,14,169,0,236],['Z']],'rgba(255,255,255,.70)');
 for(const [x,y,rx,ry,col,alpha] of [[350,27,315,246,'255,255,255',.99],[922,45,302,250,'255,255,255',1],[650,44,209,180,'60,57,65',.28],[76,286,210,179,'255,255,255',.91],[1008,297,218,230,'255,255,255',.98],[530,221,263,180,'235,234,238',.52]])nightDriveGlow(c,x,y,rx,ry,col,alpha);
 c.save();c.filter='blur('+cyanCrowdStageBlur(c.canvas.width,c.canvas.height)+'px)';
 for(const [x,y,xx,yy,w,a] of [[320,-25,74,332,105,.53],[790,-25,1040,330,120,.72],[1040,7,703,335,140,.48],[188,-8,439,287,80,.43]])P([['M',x-12,y],['L',xx-w,yy],['L',xx+w,yy],['L',x+12,y],['Z']],'rgba(255,255,255,'+a+')');
 c.restore();
 // Lower stage recedes behind the dark front row; preserve the bright upper
 // venue and the generated photographic light texture above the audience.
 rect(c,0,326,1078,278,grad(c,0,326,0,604,[[0,'rgba(20,20,25,0)'],[.48,'rgba(20,20,25,.10)'],[1,'rgba(12,12,16,.24)']]));
 for(let i=0;i<4400;i++){
  const x=stageHash(i,1,2878)*1078,y=stageHash(i,2,2879)*604,v=stageHash(i,3,2880);
  c.fillStyle=v>.5?'rgba(255,255,255,.045)':'rgba(10,10,15,.035)';c.fillRect(x,y,.7+v*.7,.7+v*.7);
 }
}
export function cyanCrowdFullStage(c,art){
 let a=cyanCrowdFullStageCache.get(art);if(a)return a;
 const {stageW,stageH}=cyanCrowdPreviewBudget(false);
 a=stageCanvas(c,stageW,stageH);const g=a.getContext('2d');g.scale(stageW/1078,stageH/604);cyanCrowdPaintStage(g,art);
 cyanCrowdFullStageCache.set(art,a);return a;
}
function cyanCrowdPreviewResources(c,art){
 let a=cyanCrowdPreviewCache.get(art);if(a)return a;
 const {stageW,stageH,glowSize,djSize}=cyanCrowdPreviewBudget(true);
 const stage=stageCanvas(c,stageW,stageH),g=stage.getContext('2d');
 g.scale(stageW/1078,stageH/604);cyanCrowdPaintStage(g,art);
 function glow(rgb){const im=stageCanvas(c,glowSize,glowSize),q=im.getContext('2d');nightDriveGlow(q,glowSize/2,glowSize/2,glowSize/2,glowSize/2,rgb,1);return im;}
 a={stage,white:glow('255,255,255'),cyan:glow('20,215,238'),
  dj:stageCanvas(c,djSize,djSize),softDj:stageCanvas(c,djSize,djSize)};
 cyanCrowdPreviewCache.set(art,a);return a;
}
function cyanCrowdStamp(c,im,x,y,rx,ry,alpha){
 if(alpha<=0)return;c.save();c.globalAlpha*=clamp(alpha);c.drawImage(im,x-rx,y-ry,rx*2,ry*2);c.restore();
}
const cyanCrowdDjArtCache=new WeakMap();
export function cyanCrowdDjArt(c,art,detail=null){
 const generated=cyanCrowdHasDetail(detail),key=generated?detail:art;
 let a=cyanCrowdDjArtCache.get(key);if(a)return a;
 a=stageCanvas(c,280,368);const g=a.getContext('2d');g.scale(4,4);g.translate(35,83);
 const P=(p,f,s=null,w=1)=>blueRockPath(g,p,f,s,w);
 const cloth=grad(g,-32,-35,32,-38,[[0,'#88898d'],[.17,'#515258'],[.53,'#35363c'],[.84,'#4d4e54'],[1,'#98999d']]);
 P([['M',-8,-57],['Q',-31,-56,-34,-39],['L',-23,-18],['L',-22,5],['Q',0,12,22,5],['L',23,-18],['L',34,-39],['Q',31,-56,8,-57],['Z']],cloth);
 for(const [x,y,xx,yy] of [[-26,-40,-13,-25],[-16,-52,-8,-30],[21,-43,11,-17],[-19,-13,-9,4],[14,-19,19,3]])P([['M',x,y],['Q',x*.7,(y+yy)/2,xx,yy]],null,'rgba(200,200,205,.20)',1.5);
 if(generated){
  // The generated bust is anchored at the shoulder line, then feathered into
  // the independently drawn lower shirt; no duplicated head or hard bottom edge.
  const head=stageCanvas(c,280,220),q=head.getContext('2d');
  q.drawImage(cyanCrowdDetailClean(c,detail),512,256,256,256,0,0,280,220);
  q.globalCompositeOperation='destination-in';
  q.fillStyle=grad(q,0,0,0,220,[[0,'#fff'],[.72,'#fff'],[1,'rgba(255,255,255,0)']]);q.fillRect(0,0,280,220);
  g.drawImage(head,-35,-83,70,55);
 }else{
 P([['M',-7,-68],['L',-8,-54],['Q',0,-50,8,-54],['L',7,-68],['Z']],'#62636a');
 P([['M',-13,-69],['C',-16,-82,-8,-83,0,-83],['C',11,-83,15,-78,13,-68],['Q',11,-58,0,-58],['Q',-10,-59,-13,-69],['Z']],grad(g,-14,-79,14,-64,[[0,'#b2b2b5'],[.35,'#77787e'],[.74,'#4d4e54'],[1,'#797a80']]));
 P([['M',-13,-71],['Q',-16,-82,-5,-83],['Q',8,-85,13,-78],['L',13,-72],['Q',2,-79,-13,-71],['Z']],'#3a3b42');
 P([['M',-11,-72],['Q',-8,-81,1,-81]],null,'rgba(226,226,230,.45)',1.2);
 }
 cyanCrowdDjArtCache.set(key,a);return a;
}
// Stationary support foot in world coordinates, smoothly swinging other foot.
export function cyanCrowdDjFeet(t,d){
 const time=Number.isFinite(t)?Math.max(0,t):0,period=1/.86,stance=.58,at=x=>538+95*Math.sin(x*TAU/6.8);
 return [-1,1].map(side=>{
  const offset=side<0?0:.5,u=time/period+offset,cycle=Math.floor(u),p=u-cycle;
  const a=at((cycle-offset+stance/2)*period)+side*12,b=at((cycle+1-offset+stance/2)*period)+side*12;
  const swing=clamp((p-stance)/(1-stance)),worldX=a+(b-a)*cyanSmooth(swing);
  return {side,worldX,x:(worldX-d.x)/1.55,y:55+d.bob/1.55-Math.sin(Math.PI*swing)**2*10,planted:p<stance};
 });
}
// Two fixed-length segments; lateral stance has consistent outward knee bend.
export function cyanCrowdDjKnee(foot){
 const hx=foot.side*11,hy=0,dx=foot.x-hx,dy=foot.y-hy,dist=Math.hypot(dx,dy),bone=32;
 const bend=Math.sqrt(Math.max(0,bone*bone-dist*dist/4))*foot.side;
 return {hx,hy,kx:(hx+foot.x)/2+dy/Math.max(1,dist)*bend,ky:(hy+foot.y)/2-dx/Math.max(1,dist)*bend,bone};
}
function cyanCrowdDrawDj(c,art,d,detail=null){
 for(const foot of d.feet){
  const {hx,hy,kx,ky}=cyanCrowdDjKnee(foot);
  c.save();c.lineCap='round';c.lineJoin='round';
  line(c,[[hx,hy],[kx,ky],[foot.x,foot.y]],'#35363c',15);
  line(c,[[hx-3,hy],[kx-3,ky],[foot.x-3,foot.y]],'#72737a',3.5);
  line(c,[[foot.x-5,foot.y+1],[foot.x+6,foot.y+1]],'#24252b',7);c.restore();
 }
 cyanCrowdArm(c,art,-24,-53,77,-1,{angle:d.left,gesture:0,bend:.24+d.step*.1-.07*d.salute,wrist:.08*d.salute},1,detail,.92);
 cyanCrowdArm(c,art,24,-53,77,1,{angle:d.right,gesture:0,bend:.24-d.step*.1-.07*d.salute,wrist:-.08*d.salute},1,detail,.92);
 c.drawImage(cyanCrowdDjArt(c,art,detail),-35,-83,70,92);
}
// Both modes first composite one opaque articulated performer, then apply
// atmospheric blur and opacity once. Per-limb blur on the main export canvas
// previously produced overlapping semi-transparent seams at the joints.
const cyanCrowdFullDjCache=new WeakMap();
export function cyanCrowdDjBuffers(c,art){
 let a=cyanCrowdFullDjCache.get(art);if(a)return a;
 a={dj:stageCanvas(c,768,768),softDj:stageCanvas(c,768,768)};
 cyanCrowdFullDjCache.set(art,a);return a;
}
function cyanCrowdCompositeDj(c,art,d,cache,detail=null){
 const im=cache.dj,soft=cache.softDj,n=im.width,k=n/256,x=128,y=150;
 const g=im.getContext('2d');g.save();try{
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,n,n);g.globalAlpha=1;g.filter='none';g.scale(k,k);g.translate(x,y);cyanCrowdDrawDj(g,art,d,detail);
 }finally{g.restore();}
 const q=soft.getContext('2d');q.save();try{
  q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,n,n);q.globalAlpha=1;q.filter='blur('+(2*k)+'px)';q.drawImage(im,0,0);
 }finally{q.restore();}
 c.save();c.globalAlpha*=.82;c.drawImage(soft,d.x-x*1.55,254-d.bob-y*1.55,256*1.55,256*1.55);c.restore();
}
// Conservative bounds of the actual transformed sprite corners, computed only for edge figures.
// This never changes the cast or pose, only avoids painting entirely invisible people.
export function cyanCrowdStageView(w,h,cx,cy,zoom,z){
 const ox=(w-1078*z)/2,oy=(h-604*z)/2;
 return {left:(cx-cx/zoom-ox)/z,right:(cx+(w-cx)/zoom-ox)/z,
  top:(cy-cy/zoom-oy)/z,bottom:(cy+(h-cy)/zoom-oy)/z};
}
export function cyanCrowdVisible(p,v,view,hasPeople=true){
 if(!view)return true;
 const z=p.size,x=p.x+v.sway*z,y=p.y+v.bob*z,armSize=z*p.armScale;
 // Whole-body sphere includes shoulder displacement, all limb lengths and crop padding.
 const bound=z+armSize*1.7+8;
 if(x-bound>view.right||x+bound<view.left||y-bound>view.bottom||y+bound<view.top)return false;
 if(x>=view.left&&x<=view.right&&y>=view.top&&y<=view.bottom)return true;
 const cos=Math.cos(v.tilt),sin=Math.sin(v.tilt);
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
 function point(px,py){const a=x+cos*px-sin*py,b=y+sin*px+cos*py;minX=Math.min(minX,a);maxX=Math.max(maxX,a);minY=Math.min(minY,b);maxY=Math.max(maxY,b);}
 for(const a of [-z*.5,z*.5])for(const b of [-z,0])point(a,b);
 const [la,ra,sy]=hasPeople?cyanCrowdShoulderArt[p.body]:[.27,.27,.61];
 for(const [side,pose,anchor] of [[-1,v.left,la],[1,v.right,ra]]){
  const g=cyanCrowdArmGeometry(armSize,side,pose);
  for(let i=0;i<3;i++){
   const b=cyanCrowdDetailBounds(armSize,i,g.lengths[i]),a=g.angles[i],co=Math.cos(a),si=Math.sin(a);
   for(const u of [b.x,b.x+b.w])for(const v0 of [b.y,b.y+b.h]){
    point(side*z*anchor+g.points[i][0]+side*(co*u-si*v0),-z*(1-sy)+g.points[i][1]+si*u+co*v0);
   }
  }
 }
 const pad=4;
 return !(maxX+pad<view.left||minX-pad>view.right||maxY+pad<view.top||minY-pad>view.bottom);
}
export async function prepareCyanCrowdTextures(c,images,signal,yieldFrame=()=>new Promise(resolve=>setTimeout(resolve,0))){
 const art=images?.['cyan-crowd-art.webp'],people=images?.['cyan-crowd-people.webp'],detail=images?.['cyan-crowd-detail.webp'];
 const check=()=>{if(signal?.aborted)throw Error('Подготовка визуализации отменена');};
 check();if(!art)return;
 const jobs=[()=>cyanCrowdPreviewResources(c,art),()=>cyanCrowdFogTexture(c,art),()=>cyanCrowdDetailAtlas(c,art,detail),()=>cyanCrowdDjArt(c,art,detail)];
 if(people)jobs.push(()=>cyanCrowdPeopleClean(c,people),()=>cyanCrowdPeopleMip(c,people));
 for(const job of jobs){check();job();await yieldFrame();}
 check();
}
// Constant ambient light plus an independent measured audio channel.
export function cyanCrowdLightLevel(s,index){
 const band=clamp(Number(s[['bass','mid','high'][index]])||0);
 const hit=clamp(Math.max(Number(s.onset)||0,(Number(s.bass)||0)*.78));
 return .20+.20*Math.max(hit*.65,band);
}
function cyanCrowdLive(c,art,people,t,s,cache,view,pixelScale=1,detail=null){
 const d=cyanCrowdDjPose(t,s),hit=clamp(Math.max(Number(s.onset)||0,(Number(s.bass)||0)*.78)),fullPeople=people?cyanCrowdPeopleClean(c,people):null;
 c.drawImage(cache?cache.stage:cyanCrowdFullStage(c,art),0,0,1078,604);
 for(let i=0;i<3;i++){const x=210+i*329+Math.sin(t*.29+i*1.7)*94,y=116+Math.sin(t*.47+i)*27;
  const alpha=cyanCrowdLightLevel(s,i);
  if(cache)cyanCrowdStamp(c,cache.white,x,y,210,215,alpha);
  else nightDriveGlow(c,x,y,210,215,'255,255,255',alpha);}
 // Subtle edge backlight behind the two large foreground silhouettes,
 // matching the reference's bright left/right margins rather than adding a new effect.
 for(const [x,y,rx,ry] of [[85,295,150,204],[1003,230,173,239]]){
  const alpha=.18+hit*.08;
  if(cache)cyanCrowdStamp(c,cache.white,x,y,rx,ry,alpha);
  else nightDriveGlow(c,x,y,rx,ry,'255,255,255',alpha);
 }
 const fog=cyanCrowdFogTexture(c,art);
 for(const q of cyanCrowdFogPose(t,s))cyanCrowdStamp(c,fog,q.x,q.y,q.w/2,q.h/2,q.alpha);
 cyanCrowdCompositeDj(c,art,d,cache||cyanCrowdDjBuffers(c,art),detail);
 for(const p of cyanCrowdPaintOrder){
  const v=cyanCrowdPose(p,t,s),z=p.size;if(!cyanCrowdVisible(p,v,view,!!people))continue;c.save();c.translate(p.x+v.sway*z,p.y+v.bob*z);
  c.rotate(v.tilt);
  const [leftAnchor,rightAnchor,shoulderY]=people?cyanCrowdShoulderArt[p.body]:[.27,.27,.61],shoulder=-z*(1-shoulderY),armSize=z*p.armScale;
  // Measured shoulder anchors and independent elbow/wrist axes; all twenty remain live.
  const [leftStyle,rightStyle]=cyanLiveArmStyles[p.id];
  cyanCrowdArm(c,art,-z*leftAnchor,shoulder,armSize,-1,v.left,leftStyle.tone,detail,leftStyle.width);
  cyanCrowdArm(c,art,z*rightAnchor,shoulder,armSize,1,v.right,rightStyle.tone,detail,rightStyle.width);
  if(people){const bodyArt=cyanCrowdPeopleResolution(z*pixelScale,!!cache)==='half'?cyanCrowdPeopleMip(c,people):fullPeople;cyanCrowdBody(c,bodyArt,p.body,-z*.5,-z,z,z);}
  else cyanCrowdCell(c,art,p.body%4,-z*.5,-z,z,z);
  c.restore();
 }
}

// Periodic cubic contour through the original 64 measured trace samples.
// All 128 independent needles remain unchanged.
const cyanCrowdContourTangent=4/3*Math.tan(TAU/64/4);
export function cyanCrowdTrace(c,l,samples){
 const {cx,cy,k,inner}=l;
 const radius=i=>inner+(samples[i].edge+8+cyanCrowdSpectrumGeometry[i].edgeNoise)*k;
 let g=cyanCrowdSpectrumGeometry[0],r=radius(0),x=cx+g.cos*r,y=cy+g.sin*r;
 c.beginPath();c.moveTo(x,y);
 for(let step=1;step<=64;step++){
  const i=(step*2)%128,h=cyanCrowdSpectrumGeometry[i],rr=radius(i);
  const xx=cx+h.cos*rr,yy=cy+h.sin*rr,a=r*cyanCrowdContourTangent,b=rr*cyanCrowdContourTangent;
  c.bezierCurveTo(x-g.sin*a,y+g.cos*a,xx+h.sin*b,yy-h.cos*b,xx,yy);
  g=h;r=rr;x=xx;y=yy;
 }
 c.closePath();
}
function cyanCrowd(c,w,h,s,t,m,images){
 const l=cyanCrowdLayout(w,h),{cx,cy,k}=l,drive=cyanCrowdSpectrum(s),zoom=cyanCrowdZoom(s),r=l.disc*zoom,inner=l.inner;
 // Source background landmarks move with the large cyan disc on strong hits.
 // Keep the text and small spectrum centered; only background/disc share the zoom.
 c.save();c.translate(cx,cy);c.scale(zoom,zoom);c.translate(-cx,-cy);
 const z=Math.max(w/1078,h/604),bw=1078*z,bh=604*z,art=images?.['cyan-crowd-art.webp'],preview=s.previewPerformance===true;
 const background=images?.background,backgroundOpacity=background?photoOpacity(background):0,showLive=backgroundOpacity<1;
 const cache=preview&&art&&showLive?cyanCrowdPreviewResources(c,art):null;
 if(art&&showLive){c.save();c.translate((w-bw)/2,(h-bh)/2);c.scale(z,z);cyanCrowdLive(c,art,images?.['cyan-crowd-people.webp'],t,s,cache,cyanCrowdStageView(w,h,cx,cy,zoom,z),Math.min(c.canvas.width/w,c.canvas.height/h)*z*zoom,images?.['cyan-crowd-detail.webp']);c.restore();}else if(showLive)c.drawImage(cyanCrowdBackdrop(c),(w-bw)/2,(h-bh)/2,bw,bh);
 if(background&&backgroundOpacity>0){c.save();c.filter='grayscale(1)';cyanCrowdPhoto(c,background,w,h);c.restore();}c.restore();
 c.save();c.beginPath();c.arc(cx,cy,r,0,TAU);c.clip();
 c.globalCompositeOperation='multiply';rect(c,cx-r,cy-r,2*r,2*r,'#20d9eb');c.globalCompositeOperation='source-over';
 const tint=grad(c,cx-r*.72,cy-r*.8,cx+r*.75,cy+r*.85,[[0,'rgba(7,190,214,.11)'],[.55,'rgba(0,136,166,.16)'],[1,'rgba(0,94,123,.24)']]);rect(c,cx-r,cy-r,2*r,2*r,tint);
 const edge=c.createRadialGradient(cx,cy,r*.83,cx,cy,r);edge.addColorStop(0,'rgba(0,44,61,0)');edge.addColorStop(.96,'rgba(0,44,61,.035)');edge.addColorStop(1,'rgba(0,44,61,.24)');circle(c,cx,cy,r,edge);c.restore();
 circle(c,cx,cy,r,null,'rgba(12,73,85,.42)',1.15*k);
 if(drive.pulse>0){c.save();c.globalCompositeOperation='screen';if(cache)cyanCrowdStamp(c,cache.cyan,cx,cy,r*.95,r*.95,drive.pulse*.16);else nightDriveGlow(c,cx,cy,r*.95,r*.95,'20,215,238',drive.pulse*.16);c.restore();}
 const outer=l.outer,pt=(a,rad)=>[cx+Math.cos(a)*rad,cy+Math.sin(a)*rad];
 circle(c,cx,cy,outer,null,'rgba(53,60,68,.32)',1.4*k);
 // Near-static gray boundary around radius 414, with occasional small irregular teeth.
 const rim=drive.samples.map((q,i)=>pt(q.angle,(414+cyanCrowdSpectrumGeometry[i].rim+q.level*5)*k));rim.push(rim[0]);line(c,rim,'rgba(68,65,75,.43)',1.15*k);
 c.save();c.beginPath();for(const q of drive.samples){const a=pt(q.angle,outer-2*k),b=pt(q.angle,outer-q.outer*k);c.moveTo(...a);c.lineTo(...b);}c.strokeStyle='rgba(40,220,234,'+(.58+.30*drive.pulse)+')';c.lineWidth=2.7*k;if(preview){if(drive.pulse>0){c.strokeStyle='rgba(28,220,240,'+(drive.pulse*.22)+')';c.lineWidth=(2.7+drive.pulse*5)*k;c.stroke();}c.strokeStyle='rgba(40,220,234,'+(.58+.30*drive.pulse)+')';c.lineWidth=2.7*k;}else{c.shadowColor='rgba(28,220,240,.72)';c.shadowBlur=cyanCrowdSpectrumBlur(drive.pulse,k,Math.min(c.canvas.width/w,c.canvas.height/h));}c.stroke();c.restore();
 // Transparent inner glass retains the DJ silhouette behind the emblem.
 const glass=c.createRadialGradient(cx,cy,0,cx,cy,inner);
 glass.addColorStop(0,'rgba(0,30,42,.40)');glass.addColorStop(.56,'rgba(0,35,47,.32)');glass.addColorStop(1,'rgba(0,35,47,.26)');
 circle(c,cx,cy,inner,glass,'rgba(223,252,255,.91)',1.75*k);
 for(const [a0,a1,offset,width] of [[-.93,.15,-8,2.1],[1.95,3.35,-8,1.4]]){c.beginPath();c.arc(cx,cy,inner+offset*k,a0,a1);c.strokeStyle='rgba(240,255,255,.93)';c.lineWidth=width*k;c.stroke();}
 c.save();cyanCrowdTrace(c,l,drive.samples);c.strokeStyle='rgba(235,255,255,.76)';c.lineWidth=1.1*k;c.lineJoin='round';c.stroke();c.restore();
 // Both modes keep every sample and round ends. Export no longer submits
 // 128 separate strokes and 128 separate fills for the inner spectrum.
 {
  const rr=inner+7*k;c.save();c.strokeStyle='rgba(236,255,255,.88)';c.lineCap='round';c.lineJoin='round';
  for(const thick of [false,true]){c.beginPath();c.lineWidth=(thick?1.55:.84)*k;
   for(let i=0;i<128;i++)if((i%4===0)===thick){const q=drive.samples[i],g=cyanCrowdSpectrumGeometry[i];c.moveTo(cx+g.cos*rr,cy+g.sin*rr);c.lineTo(cx+g.cos*(rr+q.bar*k),cy+g.sin*(rr+q.bar*k));}c.stroke();}
  // At 720p/1080p adjacent tip circles do not overlap (arc separation exceeds diameter).
  c.beginPath();for(let i=0;i<128;i++){const q=drive.samples[i],g=cyanCrowdSpectrumGeometry[i],rad=rr+q.bar*k+6*k,x=cx+g.cos*rad,y=cy+g.sin*rad,pr=(i%3===0?1.12:.55)*k;c.moveTo(x+pr,y);c.arc(x,y,pr,0,TAU);}c.fillStyle='rgba(226,255,255,.72)';c.fill();c.restore();
 }
 // Official emblem retains the original pulse.
 const scale=k*(1+.045*drive.pulse);drawSonoMark(c,cx,cy,84*scale,88*scale,'cyan',{glow:3*scale});

 label(c,cyanCrowdClock(t),cx,cy+70*k,10.5*k,{color:'#d8f4f7',weight:'600',max:90*k});
 withTextField(c,m,'artist',l.artist,font=>{if(font)return sceneCaption(c,m.artist,l.artist,[{font,weight:'800',color:'#f5ffff'}]);
  c.save();c.translate(l.artist.x,l.artist.y);c.scale(.76,1);c.translate(-l.artist.x,-l.artist.y);
  sceneCaption(c,m.artist,{...l.artist,w:l.artist.w/.76},[{font:'Arial, sans-serif',weight:'800',color:'#f5ffff'}]);c.restore();});
 withTextField(c,m,'track',l.track,font=>sceneCaption(c,m.track,l.track,[{font:font||'Arial, sans-serif',weight:'400',color:'#e5f7f8'}]));
}


export function violetOrbitLayout(w,h){
 // Reserve space for the maximum live crest (550 + 178) and optical halo.
 const wide=w/h>=1.4,k=wide?Math.min(w/1080,h/604):Math.min(w/1440,h/740);
 return {w,h,k,cx:w*(wide?.540:.5),cy:h*(wide?.450:.46),tilt:-.462,flatten:.433,depth:66*k,disc:163*k,plane:60*k};
}
const violetTiltCos=Math.cos(-.462),violetTiltSin=Math.sin(-.462);
function violetOrbitProjected(l,cos,sin,r,z){
 const x=cos*r,y=sin*r*l.flatten,ct=l.tilt===-.462?violetTiltCos:Math.cos(l.tilt),st=l.tilt===-.462?violetTiltSin:Math.sin(l.tilt);
 return [l.cx+x*ct-y*st,l.cy+x*st+y*ct+z];
}
export function violetOrbitPoint(l,a,r,z=0){
 return violetOrbitProjected(l,Math.cos(a),Math.sin(a),r,z);
}
export function violetOrbitDrive(s,t){
 const b=Array.from({length:64},(_,i)=>clamp(Number(s.bands?.[i])||0)),now=Math.max(0,Number.isFinite(t)?t:0);
 const pulse=clamp(Math.max(Number(s.bass)||0,(Number(s.onset)||0)*.85,(Number(s.beat)||0)*.58)),phase=now*1.70+3.72,captionPhase=now*.84;
 const half=Array.from({length:96},(_,i)=>{
  const u=i*63/95,j=Math.floor(u),v=b[j]+(b[Math.min(63,j+1)]-b[j])*(u-j);
  const smooth=.52*v+.24*(b[Math.max(0,j-2)]+b[Math.min(63,j+2)]);
  return {v,outerGain:Math.pow(smooth,.65),secondaryGain:Math.pow(smooth,.75)};
 });
 const levels=Array.from({length:192},(_,i)=>{
  const a=i*TAU/192,{v,outerGain,secondaryGain}=half[i<96?i:191-i],lobe=Math.pow(Math.max(0,Math.cos(a-phase)),5),secondary=Math.pow(Math.max(0,Math.cos(a-phase-Math.PI)),9);
  const ripple=.30+.70*Math.pow(.5+.5*Math.cos((a-phase)*9),1.7);
  return {a,level:v,outer:lobe*outerGain*ripple,secondary:.68*secondary*secondaryGain*ripple,inner:v*(.28+.72*Math.pow(Math.max(0,Math.cos(a-phase+.7)),4)),innerFill:v*Math.pow(Math.max(0,Math.cos(a-phase+1.5)),8),tick:Math.pow(Math.max(0,Math.cos(a-phase-Math.PI+.35)),3)*v};
 });
 return {levels,pulse,phase,captionPhase};
}
// Spectrum is independent of the rotating optical lobe: every real bin stays visible.
// The mirrored half shares measured amplitudes; only its optical phase is independent.
const violetLiveHalfPlan=Array.from({length:96},(_,i)=>{
 const u=i*63/95,j=Math.floor(u);
 return {j,mix:u-j,gain:1+.34*clamp((u-12)/18)+.48*clamp((u-36)/22)};
});
const violetLivePlan=Array.from({length:192},(_,i)=>{const a=i*TAU/192;return {a,half:i<96?i:191-i,cos:Math.cos(a),sin:Math.sin(a)};});
// Fixed spectral angles share exact trigonometry; arbitrary angles retain the direct path.
export function violetOrbitSamplePoint(l,i,a,r,z=0){
 const q=violetLivePlan[i];
 return q&&q.a===a?violetOrbitProjected(l,q.cos,q.sin,r,z):violetOrbitPoint(l,a,r,z);
}
function violetSoftGain(v,gain,power){const x=Math.pow(v,power);return clamp(x*gain/(1+(gain-1)*x));}
export function violetOrbitLiveSpectrum(s,t){
 const bands=Array.from({length:64},(_,i)=>clamp(Number(s.bands?.[i])||0));
 const now=Math.max(0,Number.isFinite(t)?t:0),phase=now*1.70+3.72,captionPhase=now*.84;
 const pulse=clamp(Math.max(Number(s.bass)||0,(Number(s.onset)||0)*.85,(Number(s.beat)||0)*.58));
 const measured=violetLiveHalfPlan.map(({j,mix,gain})=>{
  const v=bands[j]+(bands[Math.min(63,j+1)]-bands[j])*mix;
  const near=Math.max(v,bands[Math.max(0,j-1)]*.68,bands[Math.min(63,j+1)]*.68);
  return {v,live:violetSoftGain(v,gain,.68),lift:violetSoftGain(near,gain,.71)};
 });
 const levels=violetLivePlan.map(({a,half})=>{
  const {v,live,lift}=measured[half],angle=a-phase;
  const sweep=.035+.965*Math.pow(Math.max(0,Math.cos(angle)),3);
  const opposite=.045+.955*Math.pow(Math.max(0,Math.cos(angle-Math.PI)),5);
  const ripple=.62+.38*Math.pow(.5+.5*Math.cos(angle*7),2);
  return {a,level:v,outer:lift*sweep*ripple,secondary:.68*lift*opposite*ripple,
   inner:lift*(.36+.64*Math.pow(Math.max(0,Math.cos(angle+.7)),3)),
   innerFill:lift*Math.pow(Math.max(0,Math.cos(angle+1.5)),6),tick:live};
 });
 return {levels,pulse,phase,captionPhase};
}
export function violetOrbitWaveContour(l,s,d){
 const wave=Array.from({length:64},(_,i)=>{const v=Number(s.wave?.[i]);return Number.isFinite(v)?clamp(v,-1,1):0;});
 return violetLivePlan.map(({a,half},i)=>{
  const {j,mix}=violetLiveHalfPlan[half],v=wave[j]+(wave[Math.min(63,j+1)]-wave[j])*mix,q=d.levels[i];
  return violetOrbitSamplePoint(l,i,a,(234+q.inner*25+v*13)*l.k,l.plane-(q.inner*12+v*7)*l.k);
 });
}
export function violetOrbitPuckPose(l,d,t){
 const scale=1+.025*d.pulse, width=350*l.k*scale,height=width*749/940;
 return {x:l.cx+9*l.k-width/2,y:l.cy+30*l.k-height/2-12*l.k*d.pulse-1.6*l.k*Math.sin((Number.isFinite(t)?t:0)*1.4),width,height};
}
function violetOrbitArc(c,l,r,z,a0,a1,color,width){const pts=[],count=Math.max(2,Math.ceil((a1-a0)*45));for(let i=0;i<=count;i++)pts.push(violetOrbitPoint(l,a0+(a1-a0)*i/count,r,z));line(c,pts,color,width);}
function violetOrbitEllipse(c,l,r,z,fill,stroke=null,width=1){c.save();c.translate(l.cx,l.cy+z);c.rotate(l.tilt);c.scale(1,l.flatten);circle(c,0,0,r,fill,stroke,width);c.restore();}
// Keep frequency height independent of optical rotation, but illuminate the moving sector.
export function violetOrbitTickGeometry(l,d){
 return d.levels.map((q,i)=>{
  const group=i%3,sector=Math.pow(.5+.5*Math.cos(q.a-d.phase-Math.PI+.22),3);
  const visibility=.32+.68*sector;
  const len=q.tick<=.001?0:(2+q.tick*(group===0?112:76))*l.k;
  const start=violetOrbitSamplePoint(l,i,q.a,468*l.k,l.plane);
  const end=violetOrbitSamplePoint(l,i,q.a,468*l.k-len,l.plane-q.tick*26*l.k);
  return {group,start,end,level:q.tick,visibility,bin:Math.min(3,Math.floor(visibility*4))};
 });
}
export function violetOrbitShadowPose(l,p,d){
 const lift=clamp(d.pulse);
 return {x:p.x+p.width*.5+12*l.k,y:l.cy+l.plane+28*l.k,
  rx:207*l.k*(1+.08*lift),ry:120*l.k*(1+.07*lift),alpha:.48-.12*lift};
}
function violetOrbitRim(c,l,d,r,z){
 const a=violetOrbitPoint(l,d.phase,r,z),b=violetOrbitPoint(l,d.phase+Math.PI,r,z);
 const color=c.createLinearGradient(...a,...b);
 color.addColorStop(0,'#bceeff');color.addColorStop(.10,'#aad5ff');color.addColorStop(.18,'#ffca8a');color.addColorStop(.31,'#ff8dac');
 color.addColorStop(.44,'#ee4cda');color.addColorStop(.72,'#b529ef');color.addColorStop(1,'#fd6ddf');
 c.save();c.globalCompositeOperation='screen';c.beginPath();
 for(let i=0;i<192;i++){const q=violetOrbitSamplePoint(l,i,i*TAU/192,r,z);if(i)c.lineTo(...q);else c.moveTo(...q);}
 c.closePath();c.strokeStyle=color;c.shadowColor='#fc44e6';c.shadowBlur=18*l.k;c.lineWidth=5*l.k;c.globalAlpha=.56;c.stroke();
 c.shadowBlur=0;c.globalAlpha=.94;c.lineWidth=2.4*l.k;c.stroke();c.restore();
}
// Periodic five-tap smoothing is used only by the soft ribbon, not its crisp spectrum.
export function violetOrbitRibbonProfile(d,key){
 const n=d.levels.length;
 return d.levels.map((q,i)=>{
  const a=d.levels[(i+n-2)%n][key],b=d.levels[(i+n-1)%n][key],v=q[key],c=d.levels[(i+1)%n][key],f=d.levels[(i+2)%n][key];
  return (a+2*b+4*v+2*c+f)/10;
 });
}
function violetOrbitClosedCurve(c,pts){
 const n=pts.length,first=pts[0],last=pts[n-1];
 c.moveTo((first[0]+last[0])/2,(first[1]+last[1])/2);
 for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];c.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2);}
 c.closePath();
}
export function violetOrbitOpticalPose(l,d,r,z,kind){
 const phase=d.phase+(kind==='pink'?Math.PI:kind==='inner'?-1.5:0);
 const a=violetOrbitPoint(l,phase-.92,r,z),b=violetOrbitPoint(l,phase+.92,r,z);
 return {a,b,x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,angle:Math.atan2(b[1]-a[1],b[0]-a[0])};
}
function violetOrbitRibbon(c,l,d,r,z,kind,optics=null){
 const k=l.k,inner=kind==='inner',pink=kind==='pink',key=inner?'innerFill':pink?'secondary':'outer',amp=inner?37:pink?92:178;
 const profile=violetOrbitRibbonProfile(d,key);
 if(!profile.some(v=>v>.001))return;
 const base=[],crest=[];for(let i=0;i<d.levels.length;i++){const v=profile[i],a=d.levels[i].a;base.push(violetOrbitSamplePoint(l,i,a,r,z));crest.push(violetOrbitSamplePoint(l,i,a,r+amp*k*v,z-(inner?12:pink?19:38)*k*v));}
 c.save();c.globalCompositeOperation='screen';const col=inner?'#fc36cc':pink?'#ff28c2':'#afe5fc';c.shadowColor=col;c.shadowBlur=(inner?8:25)*k;
 // Fill one continuous strip; no per-segment seams or repeated alpha accumulation.
 c.beginPath();violetOrbitClosedCurve(c,crest);violetOrbitClosedCurve(c,base);
 const opticalPose=violetOrbitOpticalPose(l,d,r,z,kind);
 const optical=c.createLinearGradient(...opticalPose.a,...opticalPose.b);
 if(inner||pink){optical.addColorStop(0,'rgba(253,211,154,.86)');optical.addColorStop(.32,'rgba(255,65,204,.86)');optical.addColorStop(.68,'rgba(213,58,231,.83)');optical.addColorStop(1,'rgba(255,137,194,.80)');}
 else {optical.addColorStop(0,'rgba(255,214,157,.95)');optical.addColorStop(.26,'rgba(164,231,255,.98)');optical.addColorStop(.67,'rgba(113,211,255,.96)');optical.addColorStop(1,'rgba(253,205,165,.94)');}
 c.fillStyle=optical;c.fill('evenodd');c.shadowBlur=0;
 // Generated optical palette only, clipped to the measured moving ribbon. No baked peaks.
 if(optics){
  c.save();c.clip('evenodd');c.translate(opticalPose.x,opticalPose.y);c.rotate(opticalPose.angle);
  c.globalAlpha=.26;c.drawImage(optics,0,inner||pink?16:0,256,16,-r*1.6,-r*1.6,r*3.2,r*3.2);c.restore();
 }
 c.beginPath();violetOrbitClosedCurve(c,crest);c.strokeStyle=inner?'rgba(255,125,227,.38)':pink?'rgba(255,120,220,.36)':'rgba(173,239,255,.50)';c.lineWidth=(inner?.8:1.1)*k;c.stroke();c.restore();
}
function violetOrbitCaption(c,m,key,l,r,phase,color,size){
 if(!m[key])return;const k=l.k,b={x:l.cx,y:l.cy+l.plane,w:350*k,h:60*k,size:size*k};
 withTextField(c,m,key,b,font=>{const text=String(m[key]).replace(/[\r\n]+/g,' '),chars=Array.from(textClusters(text)).slice(0,160);if(!chars.length)return;
 c.save();c.font=(key==='artist'?'700 ':'400 ')+size*k+'px '+(font||'Arial, sans-serif');let widths=chars.map(ch=>Math.max(1,c.measureText(ch).width)),total=widths.reduce((a,b)=>a+b,0),shrink=Math.min(1,r*1.65/Math.max(1,total));widths=widths.map(w=>w*shrink*1.10);total*=shrink*1.10;
 c.font=(key==='artist'?'700 ':'400 ')+size*k*shrink+'px '+(font||'Arial, sans-serif');c.textAlign='center';c.textBaseline='middle';let offset=-total/2;
 for(let i=0;i<chars.length;i++){const a=phase-(offset+widths[i]/2)/r,pt=violetOrbitPoint(l,a,r,l.plane+2*k),next=violetOrbitPoint(l,a-.002,r,l.plane+2*k);c.save();c.translate(...pt);c.rotate(Math.atan2(next[1]-pt[1],next[0]-pt[0]));c.scale(Math.hypot(Math.sin(a),l.flatten*Math.cos(a)),.63+.30*Math.abs(Math.sin(a)));c.fillStyle=color;c.globalAlpha*=.48+.52*(.5+.5*Math.sin(a));c.shadowColor=color;c.shadowBlur=7*k;c.fillText(chars[i],0,0);c.restore();offset+=widths[i];}c.restore();});
}
// Static particle seed/radius is calculated once; rotating guides are drawn in opacity batches.
const violetOrbitDotPlan=[296,458,632].map(r=>({r,groups:Array.from({length:6},(_,group)=>Array.from({length:150},(_,i)=>{const v=stageHash(i,r,2860);return {a:i*TAU/150,size:.75+v*.85,group:Math.min(5,Math.floor(v*6))};}).filter(p=>p.group===group))}));
function violetOrbitDots(c,l,d){
 for(const {r,groups} of violetOrbitDotPlan){
  const offset=d.captionPhase*(r===296?.14:-.07);
  for(let j=0;j<groups.length;j++){
   c.beginPath();for(const q of groups[j]){const p=violetOrbitPoint(l,q.a+offset,r*l.k,l.plane),size=q.size*l.k;c.moveTo(p[0]+size,p[1]);c.arc(p[0],p[1],size,0,TAU);}
   c.fillStyle='rgba(211,145,249,'+(.12+(j+.5)/6*.25)+')';c.fill();
  }
 }
}
export function violetOrbitEmblemPose(p,d,s,t){
 const now=Number.isFinite(t)?Math.max(0,t):0,high=clamp(Number(s.high)||0),onset=clamp(Number(s.onset)||0);
 const hit=clamp(Math.max(d.pulse*.7,onset*.85,high*.55));
 return {x:p.x+p.width*.435,y:p.y+p.height*.338,rx:p.width*.235,ry:p.height*.135,angle:-.53,
  light:hit*.18,scan:hit*Math.max(0,Math.sin(now*21))*.19,shift:hit*p.width*.012};
}
function violetOrbitEmblem(c,p,d,s,t){
 const q=violetOrbitEmblemPose(p,d,s,t);
 c.save();c.translate(q.x,q.y);c.rotate(q.angle);c.scale(1,.57);drawSonoMark(c,0,0,q.rx*1.73,q.ry*1.78/.57,'violet',{glow:q.rx*(.095+q.light*.42)});
 if(q.scan>.025){c.save();c.globalCompositeOperation='screen';c.globalAlpha*=q.scan;drawSonoMark(c,q.shift,-q.shift*.35,q.rx*1.73,q.ry*1.78/.57,'violet',{flat:'#9eeaff'});c.restore();}c.restore();
}

function violetOrbit(c,w,h,s,t,m,images={}){
 const l=violetOrbitLayout(w,h),k=l.k,d=violetOrbitLiveSpectrum(s,t),z=l.plane;
 rect(c,0,0,w,h,grad(c,0,0,w,h,[[0,'#62157f'],[.43,'#65178a'],[.70,'#57158d'],[1,'#51117b']]));
 const atmosphere=images['violet-orbit-atmosphere.webp'];
 if(atmosphere){const ratio=Math.max(w/512,h/288),aw=512*ratio,ah=288*ratio;c.save();c.globalAlpha=.48;c.drawImage(atmosphere,(w-aw)/2,(h-ah)/2,aw,ah);c.restore();}
 const optics=images['violet-orbit-optics.webp'];
 nightDriveGlow(c,l.cx-210*k,l.cy+75*k,500*k,320*k,'167,35,188',.24);nightDriveGlow(c,l.cx+275*k,l.cy-175*k,460*k,300*k,'81,21,191',.32);
 for(const [r,alpha,thick] of [[738,.32,2.8],[610,.14,1.3],[443,.25,1.2],[343,.33,1.1],[280,.30,1.4],[218,.28,1]])violetOrbitArc(c,l,r*k,z,0,TAU,'rgba(205,100,234,'+alpha+')',thick*k);
 violetOrbitDots(c,l,d);
 violetOrbitRim(c,l,d,550*k,z);
 // Static guide marks are dim; separate live strokes stay legible even at high volume.
 c.save();c.beginPath();for(let i=0;i<d.levels.length;i++){const q=d.levels[i],p=violetOrbitSamplePoint(l,i,q.a,468*k,z),end=violetOrbitSamplePoint(l,i,q.a,465*k,z);c.moveTo(...p);c.lineTo(...end);}
 c.strokeStyle='rgba(201,156,244,.28)';c.lineWidth=1.1*k;c.stroke();c.restore();
 const strokes=violetOrbitTickGeometry(l,d);
 for(let group=0;group<3;group++)for(let bin=0;bin<4;bin++){
  c.save();c.beginPath();let count=0;
  for(const q of strokes){if(q.group!==group||q.bin!==bin||q.level<=.001)continue;
   c.moveTo(...q.start);c.lineTo(...q.end);count++;
  }
  if(count){c.globalAlpha*=.32+.68*(bin+.5)/4;
   c.strokeStyle=group===0?'rgba(193,240,255,.95)':group===1?'rgba(237,193,255,.72)':'rgba(236,113,248,.74)';
   c.lineWidth=(group===0?2.4:1.55)*k;c.shadowColor=group===0?'#91d9ff':'#d344e8';c.shadowBlur=(group===0?5:3)*k;c.stroke();}
  c.restore();
 }
 violetOrbitRibbon(c,l,d,550*k,z,'pink',optics);violetOrbitRibbon(c,l,d,550*k,z,'blue',optics);
 for(let layer=0;layer<2;layer++){const p=d.levels.map((q,i)=>violetOrbitSamplePoint(l,i,q.a,(218+layer*33+q.inner*39)*k,z-q.inner*(13+layer*12)*k));p.push(p[0]);line(c,p,layer?'rgba(199,132,247,.36)':'rgba(221,160,251,.53)',(layer?1.2:1.5)*k);}
 violetOrbitRibbon(c,l,d,210*k,z,'inner',optics);
 const contour=violetOrbitWaveContour(l,s,d);contour.push(contour[0]);line(c,contour,'rgba(182,207,255,.40)',1.2*k);
 const pose=violetOrbitPuckPose(l,d,t),shadow=violetOrbitShadowPose(l,pose,d);
 nightDriveGlow(c,shadow.x,shadow.y,shadow.rx,shadow.ry,'21,4,37',shadow.alpha);
 nightDriveGlow(c,shadow.x,shadow.y+14*k,shadow.rx*.61,shadow.ry*.56,'19,6,32',.22-d.pulse*.08);
 violetOrbitCaption(c,m,'artist',l,253*k,d.captionPhase+2.62,'#ffc56f',32);violetOrbitCaption(c,m,'track',l,253*k,d.captionPhase+2.62+Math.PI,'#e7c2f5',29);
 const top={...l,cx:l.cx-5*k*d.pulse,cy:l.cy-15*k*d.pulse},radius=l.disc*(1+.025*d.pulse),depth=l.depth;
 const edgeAngle=Math.atan2(-Math.sin(top.tilt)*top.flatten,Math.cos(top.tilt));
 const puck=violetOrbitCleanPuck(c,images['violet-orbit-puck.webp']);
 if(puck){c.drawImage(puck,pose.x,pose.y,pose.width,pose.height);
  violetOrbitEmblem(c,pose,d,s,t);
 }else{
 violetOrbitEllipse(c,top,radius,depth,'#261b30');
 const front=[],back=[];for(let i=0;i<=100;i++){const a=edgeAngle+i*Math.PI/100;front.push(violetOrbitPoint(top,a,radius,0));back.push(violetOrbitPoint(top,a,radius,depth));}
 poly(c,[...front,...back.reverse()],grad(c,top.cx,top.cy+12*k,top.cx,top.cy+depth+85*k,[[0,'#815146'],[.31,'#57313b'],[.66,'#352337'],[1,'#21182b']]));
 c.save();c.translate(top.cx,top.cy);c.rotate(top.tilt);c.scale(1,top.flatten);circle(c,0,0,radius,grad(c,-radius,-radius,radius,radius,[[0,'#3f344d'],[.5,'#352a40'],[1,'#2a2335']]));c.clip();nightDriveGlow(c,-25*k,115*k,180*k,90*k,'237,112,48',.26);c.restore();
 c.save();c.shadowColor='#ff9b35';c.shadowBlur=23*k;violetOrbitArc(c,top,radius,0,edgeAngle-.20,edgeAngle+Math.PI+.12,'rgba(255,126,47,.52)',14*k);violetOrbitArc(c,top,radius,0,edgeAngle-.20,edgeAngle+Math.PI+.12,'#ff9b42',8*k);c.restore();violetOrbitArc(c,top,radius,0,edgeAngle-.20,edgeAngle+Math.PI+.12,'#ffe18a',5.6*k);
 c.save();c.translate(top.cx-8*k,top.cy-8*k);c.rotate(top.tilt);c.scale(k,k*top.flatten);drawSonoMark(c,0,0,144,128,'violet',{glow:17*k});c.restore();

 }
 const nearTrace=d.levels.filter(q=>q.a>=edgeAngle&&q.a<=edgeAngle+Math.PI).map(q=>violetOrbitPoint(l,q.a,(188+q.inner*33)*k,z-q.inner*11*k));line(c,nearTrace,'rgba(193,157,238,.26)',1.6*k);
 const veil=c.createRadialGradient(l.cx,l.cy,100*k,l.cx,l.cy,Math.max(w,h)*.78);veil.addColorStop(0,'rgba(32,0,65,0)');veil.addColorStop(.72,'rgba(52,4,83,.01)');veil.addColorStop(1,'rgba(26,4,48,.19)');rect(c,0,0,w,h,veil);
}


export function santaBeatLayout(w,h){
 const wide=w/h>=1.4,k=wide?Math.min(w/1082,h/604):Math.min(w/640,h/650),cx=w*.493,cy=h*(wide?.525:.46);
 return {w,h,k,cx,cy,wide,title:{x:w*.5,y:cy-254*k,w:480*k,h:40*k,size:27*k,safeInk:true},spectrum:{x:cx-228*k,y:cy+220*k,w:456*k},brandY:cy+264*k};
}
// The 104 spatial envelope values do not depend on audio or time.
const santaBeatCaps=Array.from({length:104},(_,i)=>{
  const anchors=[[0,3],[1,6],[3,18],[5,90],[6,116],[7,91],[8,80],[10,52],[12,31],[15,23],[20,30],[25,23],[30,25],[35,13],[40,19],[50,7],[60,7],[70,9],[80,7],[90,4],[103,3]];
  let a=0;while(a<anchors.length-2&&i>anchors[a+1][0])a++;
  const [j0,h0]=anchors[a],[j1,h1]=anchors[a+1],cap=h0+(h1-h0)*(i-j0)/(j1-j0);
 return cap;
});
export function santaBeatDrive(s,t){
 const n=Math.max(0,Number.isFinite(t)?t:0),b=Array.from({length:64},(_,i)=>clamp(Number(s.bands?.[i])||0)),pulse=clamp(Math.max((Number(s.bass)||0)*.87,Number(s.onset)||0,(Number(s.beat)||0)*.7)),energy=clamp(Number(s.energy)||0);
 const bars=Array.from({length:104},(_,i)=>{
  const u=i*63/103,j=Math.floor(u),v=b[j]+(b[Math.min(63,j+1)]-b[j])*(u-j);
  return {x:i/103,height:2+(santaBeatCaps[i]-2)*Math.pow(v,.72),level:v};
 });
 const phase=n*TAU/1.48,groove=(.56+.44*pulse)*(.84*Math.sin(phase)+.16*Math.sin(phase*2+.65)),nod=(.45+.55*pulse)*Math.sin(phase*2-.5);
 const accent=clamp(Math.max((Number(s.onset)||0),(Number(s.bass)||0)*.76));
 const leftPose=Math.pow(.5+.5*Math.sin(phase+.8),2),rightPose=Math.pow(.5+.5*Math.sin(phase+3.6),2);
 return {bars,pulse,energy,zoom:1+.20*accent*accent,rise:62*accent,tilt:.20*groove,headX:21*groove,headY:9*nod,bodyX:12*groove,bodyTilt:.052*groove,left:clamp(.05+.66*leftPose*(.48+.52*pulse)+.22*pulse),right:clamp(.05+.66*rightPose*(.48+.52*pulse)+.22*pulse),phase};
}
export function santaBeatOverlay(l,d){
 const lift=(l.wide?1:.58)*d.rise*l.k,stretch=1+.025*d.pulse,w=l.spectrum.w*stretch,cy=l.spectrum.y-lift;
 return {x:l.cx-w/2,y:cy,w,brandY:l.brandY-lift};
}
let santaBeatHeadCache=null,santaBeatBodyCache=null;
function santaBeatFur(c,commands,x,y,rx,ry,seed,shade='blue',count=2200){
 const P=(p,f,s=null,w=1)=>blueRockPath(c,p,f,s,w);
 const cool=shade==='blue',beard=shade==='beard';
 const stops=beard?[[0,'#b6c5d1'],[.24,'#778b9e'],[.48,'#4b5e72'],[.72,'#303c50'],[1,'#202533']]:[[0,cool?'#f4ffff':'#ffffff'],[.22,cool?'#c3e1eb':'#e7f0f5'],[.48,cool?'#7893aa':'#a3b4c0'],[.75,cool?'#46586c':'#697585'],[1,cool?'#293547':'#374152']];
 P(commands,grad(c,x-rx*.65,y-ry,x+rx*.62,y+ry,stops));
 c.save();c.clip();
 for(let i=0;i<count;i++){
  const a=stageHash(i,seed,2901),b=stageHash(i,seed,2902),v=stageHash(i,seed,2903),xx=x+(a-.5)*2.2*rx,yy=y+(b-.5)*2.2*ry;
  const cluster=Math.sin(xx*.10+Math.sin(yy*.11)*1.6),length=3+v*(beard?21:15),dx=(xx-x)/rx*(beard?9:cool?3:10)+cluster*5+(stageHash(i,seed,2904)-.5)*5;
  const light=clamp(.78-b*.59+(a<.45?.17:0)+cluster*.09+v*.14);
  const col=beard?(light>.69?'rgba(186,212,230,.29)':light>.40?'rgba(116,147,176,.24)':'rgba(14,20,34,.38)'):(light>.62?'rgba(244,254,255,.56)':light>.39?'rgba(152,183,202,.40)':'rgba(24,40,59,.31)');
  P([['M',xx,yy],['Q',xx+dx*.5+cluster*3,yy+length*.44,xx+dx,yy+length]],null,col,.36+v*.78);
 }c.restore();
}
function santaBeatHead(c){
 if(santaBeatHeadCache)return santaBeatHeadCache;
 const a=stageCanvas(c,280,350),g=a.getContext('2d');g.translate(130,135);
 const P=(p,f,s=null,w=1)=>blueRockPath(g,p,f,s,w);
 // Slouching red cap and dark headphone band, behind the fur brim.
 P([['M',-78,-55],['C',-74,-115,-29,-136,20,-131],['C',65,-129,78,-97,90,-54],['Q',100,-20,111,17],['L',88,29],['Q',72,6,65,-15],['L',-70,-23],['Z']],grad(g,-70,-120,80,5,[[0,'#7b2726'],[.31,'#4c171a'],[.70,'#1c1017'],[1,'#300e15']]));
 P([['M',-69,-38],['C',-71,-95,-50,-125,5,-128],['C',52,-133,87,-102,89,-39]],null,'#121015',8);
 P([['M',-67,-41],['C',-66,-96,-34,-119,7,-121],['C',49,-126,81,-95,85,-39]],null,'rgba(96,79,87,.44)',2.2);
 const hat=[['M',-75,-65],['C',-71,-98,-43,-112,-16,-116],['C',15,-123,47,-107,58,-92],['Q',77,-87,77,-63],['L',76,-36],['Q',55,-30,38,-41],['Q',4,-46,-22,-37],['Q',-53,-32,-78,-30],['Z']];
 santaBeatFur(g,hat,-2,-76,82,46,2910,'white',3100);
 // Face and ear cups sit lower than the bright cap; preserve its upper silhouette.
 g.save();g.translate(0,18);
 // Ear cups; metallic edges stay subdued.
 for(const [x,y,sign] of [[-78,-29,-1],[76,-28,1]]){
  g.save();g.translate(x,y);g.rotate(sign*.14);g.beginPath();g.ellipse(0,0,17,29,0,0,TAU);g.fillStyle=grad(g,-17,-20,14,22,[[0,'#555157'],[.27,'#211f27'],[.66,'#07080d'],[1,'#201921']]);g.fill();g.beginPath();g.ellipse(sign*3,-1,11,22,0,0,TAU);g.strokeStyle='rgba(119,124,132,.28)';g.lineWidth=1.7;g.stroke();g.restore();
 }
 // Head, aged forehead, cheek planes and nose, with warm light from the left and cold fill.
 const face=[['M',-63,-39],['Q',-50,-57,-5,-55],['C',29,-56,55,-49,65,-28],['L',64,21],['Q',55,53,35,67],['Q',-1,84,-36,64],['Q',-60,46,-66,15],['Z']];
 P(face,grad(g,-60,-40,60,65,[[0,'#ad8582'],[.22,'#856e73'],[.46,'#594950'],[.74,'#2b252e'],[1,'#51424d']]));
 g.save();g.clip();nightDriveGlow(g,-30,-37,48,28,'225,188,173',.45);nightDriveGlow(g,39,23,34,48,'19,17,29',.65);
 for(let j=0;j<10;j++){const y=-36+j*2.2;P([['M',-43+j*.8,y],['Q',-10,y-6,31-j*.7,y+1]],null,j%2?'rgba(244,214,201,.16)':'rgba(35,24,30,.26)',1.3);}
 for(let j=0;j<340;j++){const x=(stageHash(j,1,2912)-.5)*127,y=(stageHash(j,2,2912)-.5)*100;circle(g,x,y,.45,stageHash(j,3,2912)>.5?'rgba(235,214,208,.12)':'rgba(21,16,23,.16)');}g.restore();
 P([['M',-14,-10],['Q',-11,1,-18,18],['Q',-19,26,-7,29],['Q',5,31,14,24],['Q',17,17,9,11],['L',5,-10],['Z']],grad(g,-17,3,16,20,[[0,'#3c3039'],[.36,'#b69592'],[.60,'#c5a5a1'],[1,'#372a34']]));
 P([['M',-9,24],['Q',-4,27,0,25],['Q',6,29,10,24]],null,'#302129',2.1);
 // Broad beard silhouette and curled moustache, independently textured.
 const beard=[['M',-61,8],['Q',-72,20,-70,45],['C',-63,84,-43,107,-15,117],['Q',3,127,21,117],['C',51,107,64,82,67,48],['Q',72,26,60,10],['Q',43,32,18,33],['Q',0,39,-20,31],['Q',-44,25,-61,8],['Z']];
 santaBeatFur(g,beard,0,67,72,63,2911,'beard',5600);
 g.save();g.clip();nightDriveGlow(g,32,53,54,74,'12,14,26',.49);nightDriveGlow(g,-42,38,24,55,'153,204,234',.24);g.restore();
 P([['M',-28,33],['Q',0,27,27,35],['Q',0,39,-22,38],['Z']],'#24202c');
 const moustache=[['M',-2,24],['Q',-19,18,-32,24],['Q',-51,35,-61,23],['Q',-55,43,-36,39],['Q',-13,35,-1,30],['Q',15,36,35,41],['Q',55,40,61,25],['Q',43,33,30,24],['Q',14,19,0,24],['Z']];
 santaBeatFur(g,moustache,0,31,64,14,2913,'blue',1400);
 // Aviator-like opaque dark glasses. Separate lens and bridge; no visible eyes.
 const lens=(sgn)=>{g.save();g.scale(sgn,1);P([['M',-56,-14],['Q',-34,-22,-12,-14],['Q',-8,-5,-12,8],['Q',-20,17,-36,16],['Q',-54,15,-59,-4],['Z']],grad(g,-53,-18,-22,16,[[0,'#26272e'],[.2,'#0e1118'],[.67,'#06080e'],[1,'#1e2028']]),'#5d565e',1.9);P([['M',-55,-12],['Q',-35,-17,-15,-12]],null,'rgba(183,177,183,.38)',1.5);g.restore();};
 lens(1);lens(-1);P([['M',-12,-10],['Q',0,-16,12,-10]],null,'#22222a',4);
 g.restore();
 // Hanging pom-pom, darker shadow side.
 const pom=[['M',88,20],['Q',104,12,117,28],['Q',126,44,113,55],['Q',91,64,83,47],['Q',79,32,88,20],['Z']];
 P(pom,grad(g,86,17,120,57,[[0,'#54404a'],[.4,'#30252e'],[1,'#140f17']]));
 g.save();g.clip();for(let i=0;i<360;i++){const x=80+stageHash(i,1,2914)*46,y=16+stageHash(i,2,2914)*48;line(g,[[x,y],[x+2,y+3]],'rgba(111,90,103,.17)',.65);}g.restore();
 santaBeatHeadCache=a;return a;
}
function santaBeatBody(c){
 if(santaBeatBodyCache)return santaBeatBodyCache;
 const a=stageCanvas(c,450,375),g=a.getContext('2d');g.translate(215,56);
 const P=(p,f,s=null,w=1)=>blueRockPath(g,p,f,s,w);
 const coat=[['M',-68,-13],['C',-114,-10,-143,18,-161,70],['Q',-187,132,-196,205],['L',-173,310],['L',179,310],['Q',204,211,189,156],['Q',165,58,132,20],['Q',105,-6,63,-13],['Z']];
 P(coat,grad(g,-185,25,190,140,[[0,'#35171e'],[.17,'#65181b'],[.34,'#481016'],[.50,'#250b11'],[.73,'#140d14'],[1,'#2c1217']]));
 g.save();g.clip();
 nightDriveGlow(g,-100,22,150,110,'215,49,35',.31);
 for(let i=0;i<28;i++){const x=-184+i*14;P([['M',x,12],['C',x-16,62,x+15,145,x-2,300]],null,i%3?'rgba(9,5,11,.19)':'rgba(155,38,32,.13)',3+stageHash(i,1,2920)*9);}
 for(let i=0;i<4400;i++){let x=(stageHash(i,1,2921)-.5)*420,y=stageHash(i,2,2921)*320;g.fillStyle=stageHash(i,3,2921)>.5?'rgba(235,74,53,.045)':'rgba(5,4,9,.075)';g.fillRect(x,y,1.1,2);}
 g.restore();
 const trim=[['M',-34,-6],['Q',-45,61,-40,118],['L',-44,302],['L',37,302],['Q',32,216,38,148],['L',42,2],['Z']];
 santaBeatFur(g,trim,0,148,46,158,2922,'blue',5200);
 const collar=[['M',-65,-19],['Q',-98,-25,-109,3],['Q',-122,31,-100,54],['Q',-86,66,-56,47],['L',-28,11],['Z']];
 santaBeatFur(g,collar,-74,19,49,47,2923,'white',1800);
 const collar2=[['M',52,-12],['Q',77,-25,95,-3],['Q',108,20,91,43],['L',50,32],['Z']];
 santaBeatFur(g,collar2,77,14,28,30,2924,'blue',850);
 santaBeatBodyCache=a;return a;
}
function santaBeatArm(c,side,lift,t){
 c.save();c.scale(side,1);
 const P=(p,f,s=null,w=1)=>blueRockPath(c,p,f,s,w),ex=153+24*lift,ey=231-48*lift,hx=104-23*lift,hy=236-136*lift;
 // Connected shoulder-elbow-wrist segments, rounded sleeve and cuff.
 P([['M',100,52],['Q',151,62,169,127],['Q',ex+28,ey-24,ex+18,ey+7],['Q',ex-8,ey+35,hx-10,hy+24],['L',hx-19,hy-6],['Q',ex-24,ey-31,ex-36,ey-22],['Q',102,131,83,95],['Z']],grad(c,100,60,ex+22,ey+20,[[0,'#4b1319'],[.37,'#361016'],[.72,'#210e15'],[1,'#180f19']]));
 const cuff=[['M',hx-27,hy+6],['Q',hx-6,hy-15,hx+18,hy-4],['L',hx+32,hy+14],['Q',hx+21,hy+37,hx-7,hy+35],['Q',hx-24,hy+26,hx-27,hy+6],['Z']];
 P(cuff,grad(c,hx-20,hy-10,hx+15,hy+30,[[0,'#b4d2df'],[.46,'#69879e'],[1,'#344254']]));
 c.save();c.clip();for(let i=0;i<120;i++){let x=hx-28+stageHash(i,side,2930)*60,y=hy-9+stageHash(i,side,2931)*47;line(c,[[x,y],[x+3,y+5]],'rgba(194,223,232,.25)',.65);}c.restore();
 c.save();c.translate(hx,hy);c.rotate(-.18-.23*lift);
 P([['M',-15,7],['Q',-23,-7,-13,-19],['Q',-8,-30,0,-27],['Q',8,-34,14,-25],['Q',23,-27,26,-16],['L',24,-2],['Q',15,14,6,19],['L',-10,17],['Z']],grad(c,-15,-25,24,12,[[0,'#b79796'],[.23,'#88696a'],[.51,'#53414b'],[1,'#26212a']]));
 for(let i=0;i<3;i++)P([['M',-3+i*8,-23],['Q',-6+i*8,-11,-1+i*8,-6]],null,'rgba(30,21,27,.43)',1.3);
 P([['M',-14,3],['Q',-22,-8,-14,-13],['Q',-5,-16,-2,-5],['L',-4,7]],grad(c,-19,-9,-1,7,[[0,'#ab8a89'],[1,'#49343c']]));c.restore();c.restore();
}
function santaPerformer(c,d,t,atlas){
 const santaRects=[[0,0,400,482],[420,0,390,500],[0,510,390,348],[420,510,390,343]];
 const breathe=Math.sin(t*2.1),turn=Math.sin(t*1.02+.4);
 c.translate(d.bodyX+19*turn,1.6*breathe+3*turn*turn);
 c.rotate(d.bodyTilt+.064*turn);
 c.drawImage(atlas,...santaRects[1],-181,-41,362,475);
 for(const side of [-1,1]){
  const lift=side<0?d.left:d.right;
  c.save();c.translate(side*123,34+side*3*turn);
  // Rotate around the shoulder seam. The forearm foreshortens as the fist rises.
  c.rotate(side*(-.20-.20*lift));
  const width=176+15*lift,height=286-65*lift;
  const [sx,sy,sw,sh]=santaRects[side<0?2:3];
  const origin=side<0?-width*.40:-width*.60;
  // Continuous shear bends the forearm down while the sleeve remains anchored.
  const drop=(u)=>{const f=clamp(((side<0?u:1-u)-.32)/.57);return (1-lift)*(f*f*(3-2*f))*158;};
  for(let j=0;j<12;j++){
   const u=j/12,end=(j+1)/12,y=drop(u);
   c.save();c.translate(origin+u*width,y);
   c.transform(1,(drop(end)-y)*12/width,0,1,0,0);
   c.drawImage(atlas,sx+sw*u,sy,sw/12,sh,0,-12,width/12+.25,height);c.restore();
  }
  c.restore();
 }
 c.save();c.translate(d.headX*.67+9*turn,-26+d.headY*.76);
 c.rotate(d.tilt+.095*turn);
 c.transform(1-.028*Math.abs(turn),0,.048*turn,1,0,0);
 // The neck pivot is inside the beard, which stays in front of the coat.
 c.drawImage(atlas,...santaRects[0],-92,-188,213,249);
 c.restore();
}
function santaBeat(c,w,h,s,t,m,img){
 const atlas=img?.['santa-art.webp'];
 const l=santaBeatLayout(w,h),d=santaBeatDrive(s,t),k=l.k,{cx,cy}=l,overlay=santaBeatOverlay(l,d),motion=l.wide?1:.58;
 rect(c,0,0,w,h,grad(c,0,0,0,h,[[0,'#170e14'],[.30,'#3c1117'],[.63,'#4b1518'],[1,'#1a1018']]));
 c.save();c.translate(cx,cy-d.rise*k*motion);c.scale(l.wide?d.zoom:1+(d.zoom-1)*.45,l.wide?d.zoom:1+(d.zoom-1)*.45);c.translate(-cx,-cy);
 // Broad saturated red core, not a small circular spot.
 const wash=c.createRadialGradient(cx,cy-65*k,90*k,cx,cy-35*k,505*k);
 wash.addColorStop(0,'#ff2a18');wash.addColorStop(.42,'rgba(255,36,17,.97)');wash.addColorStop(.76,'rgba(184,35,28,.58)');wash.addColorStop(1,'rgba(39,15,21,0)');
 rect(c,cx-550*k,cy-390*k,1100*k,780*k,wash);
 for(let side of [-1,1])for(let i=0;i<4;i++){
  const x=cx+side*(275+i*130)*k,y=cy-21*k+(i%2?1:-4)*k,p=d.bars[(i*9+2)%104].level,amp=clamp(p*.65+d.pulse*.48);
  const sway=Math.sin(d.phase*.54+i*.8+side*.4);
  const rx=(46+19*amp+4*sway)*k,ry=(57+i*20+33*amp+6*sway)*k;
  c.save();c.translate(x+side*sway*7*k,y);c.scale(rx,ry);
  if(atlas){c.drawImage(atlas,0,892,104,188,-1.8,-1.8,3.6,3.6);c.restore();continue;}
  const glow=c.createRadialGradient(0,0,0,0,0,1.8);
  for(const [p,col] of [[0,'rgba(255,255,103,1)'],[.30,'rgba(255,249,65,.98)'],[.51,'rgba(255,218,38,.92)'],[.73,'rgba(255,107,15,.52)'],[1,'rgba(255,45,8,0)']])glow.addColorStop(p,col);
  rect(c,-1.8,-1.8,3.6,3.6,glow);c.restore();
 }
 // Slow, low contrast haze below the light bank.
 for(let i=0;i<13;i++){const xx=cx+(stageHash(i,1,2940)-.5)*1160*k+Math.sin(t*.27+i)*29*k,yy=cy+(95+stageHash(i,2,2940)*210)*k;nightDriveGlow(c,xx,yy,(95+stageHash(i,3,2940)*130)*k,64*k,'133,49,51',.08);}
 c.save();c.translate(cx,cy+10*k);c.scale(k,k);if(atlas)santaPerformer(c,d,t,atlas);
 else {
  c.translate(d.bodyX,36);c.rotate(d.bodyTilt);
  c.drawImage(santaBeatBody(c),-215,-56);santaBeatArm(c,-1,d.left,t);santaBeatArm(c,1,d.right,t);
  c.translate(d.headX,-96+d.headY);c.rotate(d.tilt);c.drawImage(santaBeatHead(c),-130,-135);
 }
 c.restore();
 // Snow/dust travels independently with fixed seeds and smooth wrapping.
 for(let i=0;i<78;i++){
  const a=stageHash(i,1,2942),b=stageHash(i,2,2942),v=stageHash(i,3,2942),life=((b+t*(.019+.028*v))%1+1)%1;
  const x=cx+(a-.5)*Math.max(w,1082*k)+Math.sin(t*.59+i)*22*k,y=cy-320*k+life*680*k;
  const radius=(1.1+Math.pow(v,5)*14)*k,alpha=(.19+v*.43)*Math.min(1,life*9,(1-life)*9);
  if(atlas&&radius>4*k){c.save();c.globalAlpha*=alpha;c.drawImage(atlas,120,892,96,96,x-radius,y-radius,2*radius,2*radius);c.restore();}
  else if(radius>4*k)nightDriveGlow(c,x,y,radius*1.5,radius*1.5,'255,165,143',alpha);else circle(c,x,y,radius,'rgba(255,205,184,'+alpha+')');
 }
 c.restore(); // Background and figure zoom; the spectrum retains nearly constant width.
 const b=overlay;c.save();c.shadowColor='#ffb31d';c.shadowBlur=8*k;line(c,[[b.x,b.y],[b.x+b.w,b.y]],'rgba(255,181,37,.95)',1.4*k);
 const ink=grad(c,0,b.y,0,b.y-116*k,[[0,'#ffeb5a'],[.36,'#ffcf39'],[1,'#ff7620']]);for(const p of d.bars){const x=b.x+p.x*b.w;line(c,[[x,b.y],[x,b.y-p.height*k]],ink,Math.max(.8,1.7*k));}c.restore();
 const title={...l.title,y:l.wide?Math.max(l.title.h*.52,l.title.y-d.rise*k*.88):Math.max(l.title.h/2+6*k,l.title.y-d.rise*k*.22)};
 withTextField(c,m,'title',title,font=>{c.save();c.shadowColor='rgba(255,201,177,.55)';c.shadowBlur=6*k;sceneCaption(c,m.title,title,[{font:font||'Georgia, Times New Roman, serif',weight:'400',color:'#f6e8e0'}]);c.restore();});
 const mark={x:cx,y:overlay.brandY,w:220*k,h:28*k,size:18*k};sceneCaption(c,'SONOMOTION',mark,[{font:'Arial, sans-serif',weight:'700',color:'#a6b8bd'}]);
 // Soft vignette on the entire frame, never on the external player controls.
 const veil=c.createRadialGradient(cx,cy,170*k,cx,cy,Math.max(w,h)*.74);veil.addColorStop(0,'rgba(12,7,14,0)');veil.addColorStop(.6,'rgba(12,7,14,.08)');veil.addColorStop(1,'rgba(10,6,13,.76)');rect(c,0,0,w,h,veil);
}

export function digitalFloorLayout(w,h){
 const wide=w/h>1.3,k=Math.min(w/1078,h/453),span=wide?w*.645:w*.86,base=h*(wide?.55:.51),x=wide?w*.145:w*.07;
 return {w,h,wide,k,span,base,x,amp:Math.min(h*.365,span*.238),font:Math.max(11,14*k)};
}
// Reference 30: preserve the 100-stroke baseline, replace blue glitches with
// white-hot roots, orange bodies and red flame tips. Each of the 64 measured
// bands has independent amplitude; no bass envelope suppresses mids/highs.
const digitalFloorBandPlan=Array.from({length:100},(_,i)=>{const u=i/99,p=u*63,j=Math.floor(p);return {p,j,u};});
export function digitalFloorDrive(s,t,l){
 const finite=v=>Number.isFinite(v)?clamp(v):0,bands=Array.from({length:64},(_,i)=>finite(s.bands?.[i])),attack=Math.max(finite(s.onset),finite(s.beat)*.75);
 const time=Number.isFinite(t)?t:0,shift=l.wide?l.w*(.037*Math.sin(time*.42)-.016*Math.sin(time*.91)):l.w*.009*Math.sin(time*.42);
 const scale=1+.022*Math.sin(time*.38)+.012*attack,span=l.span*scale,start=l.x+shift,step=span/99,base=l.base;
 const bars=digitalFloorBandPlan.map(({p,j,u},i)=>{
  const v=bands[j]*(1-(p-j))+bands[Math.min(63,j+1)]*(p-j);
  // A broad floor instead of the previous .045 high-band envelope.
  const lowPeak=Math.exp(-Math.pow((u-.075)/.085,2)),zone=u<.28?.70:u<.65?.80:.88;
  const gain=zone+(1.06-zone)*lowPeak,curve=u<.28?.76:u<.65?.58:.49;
  const amount=clamp(Math.pow(v,curve)*gain),height=Math.max(2*l.k,l.amp*amount);
  return {i,x:start+i*step,height,level:v,power:amount,flame:clamp((height-3*l.k)/Math.max(1,l.amp*.34))};
 });
 return {start,span,step,base,bars,active:Math.max(...bars.map(b=>b.power))};
}
export function digitalFireTongue(b,d,l,t){
 const v=b.flame;if(v<=0)return null;
 const h=b.height,top=d.base-h,phase=t*(7.1+1.7*stageHash(b.i,1,4190))+b.i*1.67;
 const sway=(Math.sin(phase)*.55+Math.sin(phase*.59+1.2)*.45)*d.step*(.18+.58*v);
 const rise=Math.min(h*.42,l.amp*.19)*v*(.70+.30*Math.sin(phase*1.37+.4));
 const tip=Math.max(l.base-l.amp*1.12,top-rise);
 return {x:b.x,top,tip,sway,width:d.step*(.39+.27*v),power:v};
}
export function digitalFireReflectionPlan(l,d,t,n=48){
 if(!d.bars.some(b=>b.flame))return [];
 const floor=l.h-l.base,depth=Math.min(floor*.94,l.amp*1.25),vanish=d.start+d.span*.48;
 return Array.from({length:n},(_,i)=>{
  const z0=i/n,z1=(i+1)/n,z=(z0+z1)/2;
  const sy0=l.amp*1.14*z0,sy1=l.amp*1.14*z1;
  const y0=l.base+depth*z0,y1=l.base+depth*z1,stretch=1+.21*z;
  const grain=stageNoise(z*36,4.1,4195),ripple=(Math.sin(z*96+t*2.1)+.45*Math.sin(z*181-t*1.6))*d.step*(.09+.62*z);
  return {sy0,sy1,y0,y1,x:vanish*(1-stretch)+ripple,width:l.w*stretch,alpha:(.94*Math.pow(1-z,1.22)+.025)*(.55+.45*grain)};
 });
}
const digitalFireBuffers=new WeakMap();
function digitalFireBuffer(c,l){
 const scale=Math.min(1,900/l.w),W=Math.max(1,Math.round(l.w*scale)),H=Math.max(1,Math.ceil((l.base+3*l.k)*scale));
 let a=digitalFireBuffers.get(c);
 if(!a||a.width!==W||a.height!==H){a=stageCanvas(c,W,H);digitalFireBuffers.set(c,a);}
 return a;
}
const digitalFloorMasks=new WeakMap();
function digitalFloorMask(c,art){
 if(!art)return null;
 let a=digitalFloorMasks.get(art);if(a)return a;
 const W=384,H=160,mask=stageCanvas(c,W,H),g=mask.getContext('2d'),iw=art.naturalWidth||art.width,ih=art.naturalHeight||art.height,cut=Math.round(ih*.54);
 if(!iw||!ih||!g||!g.getImageData||!g.putImageData)return null;
 try{
  g.drawImage(art,0,cut,iw,ih-cut,0,0,W,H);
  const im=g.getImageData(0,0,W,H),d=im.data;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4,v=(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2])/255,rough=stageNoise(x*.21,y*.46,4198);d[i]=d[i+1]=d[i+2]=255;d[i+3]=Math.round(255*clamp(.32+v*3.5+rough*.33));}
  g.putImageData(im,0,0);digitalFloorMasks.set(art,mask);return mask;
 }catch{return null;}
}
// Flame body and fine, continuous turbulent filaments share the measured bar.
export function digitalFireShape(b,d,l,t){
 const p=digitalFireTongue(b,d,l,t);if(!p)return null;
 const h=b.height,v=b.flame,step=d.step,phase=b.i*2.399+t*(5.2+stageHash(b.i,0,4201)*3.4),rise=Math.max(0,p.top-p.tip);
 const bend=z=>step*v*(Math.sin(phase-z*6.4)*.75+Math.sin(phase*.63-z*11.1+1.7)*.36)*z*z;
 const width=z=>step*(.30+.20*v)*(1-z)**.7*(.82+.18*Math.sin(phase+z*8.7));
 const points=Array.from({length:9},(_,i)=>{const z=i/8;return {x:b.x+bend(z),y:p.top+h*.37-(h*.37+rise)*z,r:width(z)};});
 return {points,phase,power:v,tip:p.tip};
}
function digitalFireInk(g,d,l,t){
 const base=l.base,thickness=Math.max(1.15*l.k,d.step*.57);
 for(const b of d.bars){
  if(!b.flame)continue;
  const top=base-b.height,v=b.flame,shape=digitalFireShape(b,d,l,t),width=thickness;
  const heat=clamp((b.height-3*l.k)/(l.amp*.35));
  const fire=grad(g,0,base,0,top,[[0,'#fffffa'],[.19,'#fff9e1'],[.36,'#ffd470'],[.60,'#ff871d'],[.82,'#f43b13'],[1,heat>.55?'#c51b0b':'#ff6e24']]);
  g.save();g.globalAlpha=.12+.16*v;line(g,[[b.x,base],[b.x,top]],'#ff430c',width*(2.7+v));g.restore();
  if(shape){
   const pts=shape.points,flame=grad(g,0,pts[0].y,0,shape.tip,[[0,'rgba(255,184,64,.08)'],[.25,'rgba(255,111,14,.58)'],[.62,'rgba(235,47,9,.75)'],[1,'rgba(166,11,3,.06)']]);
   g.save();g.globalAlpha=.35+.62*v;g.fillStyle=flame;g.beginPath();g.moveTo(pts[0].x-pts[0].r,pts[0].y);
   for(const p of pts.slice(1))g.lineTo(p.x-p.r,p.y);for(const p of pts.slice().reverse())g.lineTo(p.x+p.r,p.y);g.closePath();g.fill();
   if(v>.27){
    g.globalAlpha=v*.48;g.strokeStyle=grad(g,0,top+b.height*.23,0,shape.tip,[[0,'rgba(255,212,107,.12)'],[.42,'rgba(255,113,24,.76)'],[1,'rgba(255,38,6,0)']]);g.lineWidth=Math.max(.45*l.k,width*.17);g.lineCap='round';g.beginPath();
    for(let j=0;j<pts.length;j++){const p=pts[j],x=p.x+p.r*.60*Math.sin(shape.phase+j*1.17);if(j)g.lineTo(x,p.y);else g.moveTo(x,p.y);}g.stroke();
   }g.restore();
  }
  line(g,[[b.x,base],[b.x,top]],fire,width);
  const root=Math.min(b.height*.29,Math.max(2*l.k,b.height*.16));line(g,[[b.x,base],[b.x,base-root]],'#fffffa',width*.64);
 }
}
const digitalReflectionBuffers=new WeakMap();
function digitalFireReflection(c,flame,d,l,t,art,crop){
 const rows=digitalFireReflectionPlan(l,d,t);if(!rows.length)return;
 const floor=l.h-l.base,W=flame.width,H=Math.max(1,Math.ceil(floor*W/l.w)),sx=W/l.w,sy=H/floor;
 let a=digitalReflectionBuffers.get(c);if(!a||a.width!==W||a.height!==H){a=stageCanvas(c,W,H);digitalReflectionBuffers.set(c,a);}
 const g=a.getContext('2d');g.save();try{
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);
  const fy=flame.height/(l.base+3*l.k),root=l.base*fy;
  // Reflect the actual rendered flames, strip by strip, with depth fade,
  // horizontal distortion and perspective; no independent light circles.
  for(const q of rows){
   const y1=Math.min(root,q.sy1*fy),y0=Math.min(root,q.sy0*fy),sh=y1-y0;
   if(sh<=0)continue;
   g.save();g.globalAlpha=q.alpha;g.translate(q.x*sx,(q.y1-l.base)*sy);g.scale(1,-1);
   g.drawImage(flame,0,root-y1,W,sh,0,0,q.width*sx,(q.y1-q.y0)*sy+.65);g.restore();
  }
  const mask=digitalFloorMask(c,art);
  if(mask){g.globalCompositeOperation='destination-in';g.drawImage(mask,crop*mask.width,0,(1-2*crop)*mask.width,mask.height,0,0,W,H);}
 }finally{g.restore();}
 c.save();c.beginPath();c.rect(0,l.base,l.w,floor);c.clip();c.globalCompositeOperation='screen';c.globalAlpha=.58;c.filter='blur('+Math.max(1,2.3*l.k)+'px)';c.drawImage(a,0,l.base,l.w,floor);c.filter='none';c.globalAlpha=.58;c.drawImage(a,0,l.base,l.w,floor);c.restore();
}
function digitalFloor(c,w,h,s,t,m,images){
 const l=digitalFloorLayout(w,h),d=digitalFloorDrive(s,t,l),{k,base}=l,floor=h-base,art=images?.['digital-floor-art.webp'];
 const iw=art&&(art.naturalWidth||art.width),ih=art&&(art.naturalHeight||art.height);let crop=0;
 if(iw&&ih){
  const cut=Math.round(ih*.54),sw=Math.min(iw,ih*w/h*1.25),x=(iw-sw)/2;crop=x/iw;
  c.drawImage(art,x,0,sw,cut,0,0,w,base);
  c.drawImage(art,x,cut,sw,ih-cut,0,base,w,floor);
  // Darken the static ambient plate, keeping its tile texture visible.
  rect(c,0,0,w,h,'rgba(1,4,8,.20)');
 }else{
  rect(c,0,0,w,h,grad(c,0,0,0,h,[[0,'#0a121d'],[.52,'#080e16'],[.56,'#0a1119'],[1,'#060b12']]));
  const ground=stageTexture(c,'digital-fire-floor:fallback',640,220,(p,i,u,v)=>{
   const z=1/(.13+.87*v),X=(u-.5)*z,Y=z*2.25,broad=stageNoise(X*8,Y*5,4150),grain=stageNoise(X*61,Y*103,4151),ridge=stageNoise(X*19,Y*37,4152),light=(4+17*broad+11*ridge+5*grain)*(1-v*.67);
   p[i]=light*.60;p[i+1]=light*.82;p[i+2]=light;p[i+3]=Math.round(120+65*broad);
  });c.drawImage(ground,0,base,w,floor);
  const vanish=w*.48;for(let j=-4;j<=4;j++){const end=vanish+j*w*.34;line(c,[[vanish+(end-vanish)*.09,base],[end,h]],'#03070b',Math.max(1,2*k));}
  for(const z of [.10,.21,.39,.64,.91])line(c,[[0,base+floor*z],[w,base+floor*z]],'rgba(2,5,9,.7)',1+2*z*k);
 }
 if(d.bars.some(b=>b.flame)){
  const fire=digitalFireBuffer(c,l),g=fire.getContext('2d');g.save();try{g.setTransform(fire.width/w,0,0,fire.height/(base+3*k),0,0);g.clearRect(0,0,w,base+3*k);digitalFireInk(g,d,l,t);}finally{g.restore();}
  digitalFireReflection(c,fire,d,l,t,art,crop);
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=.20;c.drawImage(fire,-1.5*k,-2*k,w+3*k,base+5*k);c.restore();
  c.drawImage(fire,0,0,w,base+3*k);
 }
 const thickness=Math.max(1.15*k,d.step*.57);
 for(const b of d.bars)if(!b.flame)line(c,[[b.x,base-b.height],[b.x,base]],'#fffdf5',thickness);
 const textY=base+18*k,box={x:d.start+d.span*.29,y:textY,w:d.span*.58,h:22*k,size:l.font};
 styledCaption(c,m,'track',box,[{font:'Arial, sans-serif',weight:'400',color:'#f1f2f4',align:'left'}]);
 const clock={x:d.start+d.span*.85,y:textY,w:d.span*.30,h:22*k,size:l.font};
 sceneCaption(c,backstageProgress(t,s.duration).text,clock,[{font:'Arial, sans-serif',weight:'400',color:'#f1f2f4',align:'right'}]);
 const veil=c.createRadialGradient(w*.43,h*.53,Math.min(w,h)*.22,w*.48,h*.53,Math.max(w,h)*.70);veil.addColorStop(0,'rgba(2,5,9,0)');veil.addColorStop(.65,'rgba(2,5,9,.05)');veil.addColorStop(1,'rgba(2,5,9,.48)');rect(c,0,0,w,h,veil);
}


export function localOpticalSweep(v,t,i,extent=1){const a=clamp(Number(v)||0),phase=.5+.5*Math.sin(t*1.65+i*.73),length=.16+.19*a;return {start:extent*(1-length)*phase,end:extent*((1-length)*phase+length),alpha:.38*a};}
export function stageBeamFilaments(l,s,t,side=l.x<l.aimX?-1:1){const bands=spectrumLevels(s,{curve:'soft'},12),dx=l.aimX-l.x,dy=l.aimY-l.y,out=[];for(let i=0;i<6;i++){const v=bands[i+(side<0?0:6)];if(!v||!l.power)continue;const q=localOpticalSweep(v,t,i,.78),k=(i-2.5)*.065,at=f=>[l.x+dx*f-dy*k*f,l.y+dy*f+dx*k*f];out.push({a:at(.08+q.start),b:at(.08+q.end),alpha:q.alpha*l.power*.55});}return out;}
export function stageFilamentCore(q){const mix=f=>q.a.map((v,i)=>v+(q.b[i]-v)*f);return {a:mix(.16),b:mix(.84),alpha:q.alpha};}
function stageBeamFilamentInk(c,l,s,t,side){c.save();c.globalCompositeOperation='screen';for(const q of stageBeamFilaments(l,s,t,side)){c.globalAlpha=q.alpha*.48;line(c,[q.a,q.b],'#e0e8ff',2.5);const p=stageFilamentCore(q);c.globalAlpha=p.alpha;line(c,[p.a,p.b],'#f4f7ff',.85);}c.restore();}
export function sunsetSeaCrests(t,s,bands=spectrumLevels(s,{curve:'soft'},24),motion=sunsetSeaMotion(t,s,bands)){return motion.flatMap((p,i)=>{const v=bands[i];if(!v)return [];const q=localOpticalSweep(v,t,i);return [{a:p.x-p.span+2*p.span*q.start,b:p.x-p.span+2*p.span*q.end,y:p.y-.7,alpha:q.alpha*.65}];});}
function sunsetSeaCrestInk(c,w,h,art,srcW,t,s,crests=sunsetSeaCrests(t,s)){c.save();c.scale(w/srcW,h/art.height);c.translate(-(art.width-srcW)/2,0);c.scale(art.width/1080,art.height/606);c.beginPath();c.rect(174,351,563,36);c.clip();c.globalCompositeOperation='screen';for(const p of crests){c.globalAlpha=p.alpha;c.strokeStyle='#fff0be';c.lineWidth=.85;c.beginPath();c.moveTo(p.a,p.y);c.quadraticCurveTo((p.a+p.b)/2,p.y-.9,p.b,p.y);c.stroke();}c.restore();}
export function walkFaceDetail(t,kind){const open=walkEyeOpening(t,kind),phase=TAU*t/walkPeriod+kind*.43;return {open,iris:.78*open,brow:.28*Math.sin(phase*.5)};}
export function clubSuspensionSegments(p,t){const v=clamp(p.drive||0);if(!v)return [];return clubSuspensionProfile(p).map((r,i)=>{const q=localOpticalSweep(v,t,i,Math.PI*.76);return {radius:r.radius,y:r.y,a:Math.PI*1.03+q.start,b:Math.PI*1.03+q.end,alpha:q.alpha*(1-i*.12)};});}
function clubSuspensionSegmentInk(c,rx,ry,p,t){c.save();c.strokeStyle='#e8ddeb';c.lineWidth=.85;for(const q of clubSuspensionSegments(p,t)){c.globalAlpha=q.alpha;c.beginPath();c.ellipse(0,ry*q.y,rx*q.radius,ry*q.radius,0,q.a,q.b);c.stroke();}c.restore();}
export function haloRimTravel(arcs,span,side,t){return haloRimSpectrum(arcs,span,side).map((p,i)=>{const q=localOpticalSweep(p.alpha/.52,t,i,p.b-p.a);return {a:p.a+q.start,b:p.a+q.end,alpha:q.alpha,width:p.width};});}
function haloRimTravelInk(c,cx,cy,r,arcs,span,side,t){for(const p of haloRimTravel(arcs,span,side,t))haloStroke(c,cx,cy,r,p.a,p.b,'#ffffff',Math.max(.6,r/335*p.width*1.35),p.alpha);}
export function hudFacetHighlights(mesh,s,t){return hudMeasuredDiagonals(mesh,s).map((p,i)=>{const q=localOpticalSweep((p.alpha-.10)/.28,t,i),at=f=>[p.a[0]+(p.b[0]-p.a[0])*f,p.a[1]+(p.b[1]-p.a[1])*f];return {a:at(q.start),b:at(q.end),alpha:q.alpha};});}
function hudFacetHighlightInk(c,mesh,s,h,t){c.save();c.strokeStyle='#f4f9ff';c.lineWidth=Math.max(.55,h*.0011);for(const p of hudFacetHighlights(mesh,s,t)){c.globalAlpha=p.alpha;c.beginPath();c.moveTo(...p.a);c.lineTo(...p.b);c.stroke();}c.restore();}
export function miamiRoofSegments(bw,v,t,index){if(!(bw>0)||!(v>0))return [];const q=localOpticalSweep(v,t,index,bw*.87);return [{x:bw*.07+q.start,width:q.end-q.start,alpha:q.alpha}];}
export function avatarWingSheen(bars,t,u){return bars.flatMap((b,i)=>{if(!(b.a>0))return [];const q=localOpticalSweep(clamp(b.a/Math.max(1,u*.17)),t,i,b.a*.83);return [{x:b.x,inner:q.start+b.a*.12,outer:q.end+b.a*.12,alpha:q.alpha}];});}
function avatarWingSheenInk(c,bars,t,cy,u){c.save();c.globalCompositeOperation='screen';c.strokeStyle='#e8ffff';c.lineWidth=Math.max(.55,u*.0011);for(const q of avatarWingSheen(bars,t,u)){c.globalAlpha=q.alpha;c.beginPath();c.moveTo(q.x,cy-q.inner);c.lineTo(q.x,cy-q.outer);c.moveTo(q.x,cy+q.inner);c.lineTo(q.x,cy+q.outer);c.stroke();}c.restore();}
export function radioLocalConeArcs(pulse,s,side){const b=spectrumLevels(s,{curve:'soft'},14),d=radioDiaphragm(pulse),out=[];for(let i=0;i<7;i++){const v=b[i+(side<0?0:7)];if(!v)continue;const start=(side<0?3.25:4.2)+i*.075;out.push({radius:d.ribs[i],a:start,b:start+.18+.30*v,alpha:.35*v});}return out;}
function radioLocalConeInk(c,x,y,r,pulse,s,side){c.save();c.strokeStyle=side<0?'#ffd6e3':'#cbe5ff';c.lineWidth=Math.max(.45,r*.007);for(const q of radioLocalConeArcs(pulse,s,side)){c.globalAlpha=q.alpha;c.beginPath();c.arc(x,y,r*q.radius,q.a,q.b);c.stroke();}c.restore();}
export function cassetteMirrorOptics(width,height,s,t){const levels=spectrumLevels(s,{curve:'soft'},10);return cassetteArtMirrorSlices(width,height,s,t).map((p,i)=>({...p,stretch:1+.012*levels[i]*Math.sin(t*1.6+i*.8)}));}
export function glitchParticleOptics(q,v,phase){const a=clamp(v||0),z=clamp(q.depth||0);if(!a)return q;return {...q,angle:q.angle+.15*a*z*Math.cos(phase),stretch:q.stretch*(1+.12*a*z*Math.sin(phase)**2),alpha:clamp(q.alpha*(1+.08*a*z))};}
export function retroLensCrossGrid(power){const v=clamp(power||0);return Array.from({length:5},(_,i)=>{const x=(i-2)*1.08;return {x,half:Math.sqrt(Math.max(0,3.18**2-x*x)),alpha:.13*v*(1-Math.abs(i-2)/4)};});}


/* Independent material geometry in the twelve active scenes. No new image assets. */
export function stagePigmentStretch(event,pose){const q=clamp(pose.q),v=clamp(event.high||0),life=Math.sin(Math.PI*q),a=stageHash(event.seed||0,3,971);return {x:1+(.15+.23*v)*life*(.6+.4*a),y:1-(.06+.10*v)*life,turn:(a-.5)*.36*life};}
export function sunsetReelGeometry(t,duration,index){const p=cassetteTransportPose(t,duration),i=index===0?0:1;return {radius:p.radii[i],angle:p.angles[i]};}
export function walkClothingFolds(t,kind){const p=walkGarmentMotion(t,kind);return Array.from({length:4},(_,i)=>{const x=-13+i*7,y=-112+i%2*4;return {x,y,cx:x+2.2*p.fold,cy:y+15,ex:x+1.4*p.hem,ey:-78+i%2*3,alpha:.24+.12*(.5+.5*Math.sin(t*TAU/walkPeriod+i*.73+kind))};});}
export function walkCrowdTrouserFolds(knee,cuff,lift,isFar){return walkTrouserCreases(knee,cuff,lift).map(q=>({...q,alpha:q.alpha*(isFar?.47:.72)}));}
export function walkFoldSurface(q){return {x:q.x+.75,cx:q.cx+1.55,ex:q.ex+.85,alpha:q.alpha*.72};}
export function walkCoatSeamPlan(t,kind){const p=walkGarmentMotion(t,kind),q=walkCrowdCoatContour(t,kind);return [-1,1].map(side=>({a:[side*8,-122],b:[side*10+p.fold*.9,-99],c:[side*10+p.hem*.45,q.bottom-6],side}));}
function walkCoatSeamInk(c,t,kind){c.save();c.lineCap='round';for(const q of walkCoatSeamPlan(t,kind)){c.strokeStyle='#293139';c.lineWidth=1.1;c.beginPath();c.moveTo(...q.a);c.quadraticCurveTo(...q.b,...q.c);c.stroke();c.strokeStyle='#879098';c.globalAlpha=.40;c.lineWidth=.38;c.beginPath();c.moveTo(q.a[0]+.65,q.a[1]);c.quadraticCurveTo(q.b[0]+.65,q.b[1],q.c[0]+.65,q.c[1]);c.stroke();c.globalAlpha=1;}c.restore();}
function walkClothingFoldInk(c,t,kind){c.save();for(const q of walkClothingFolds(t,kind)){const z=walkFoldSurface(q);c.globalAlpha=z.alpha;c.fillStyle='#172129';c.beginPath();c.moveTo(q.x,q.y);c.quadraticCurveTo(q.cx,q.cy,q.ex,q.ey);c.quadraticCurveTo(z.cx,q.cy,z.x,q.y);c.closePath();c.fill();c.globalAlpha=q.alpha;c.strokeStyle='#a1aab0';c.lineWidth=.65;c.beginPath();c.moveTo(q.x,q.y);c.quadraticCurveTo(q.cx,q.cy,q.ex,q.ey);c.stroke();}c.restore();}
export function clubMeasuredMembrane(s,kind,t,band,box){const p=clubMembrane(s,kind,t,band),a=spectrumLevels(s,{curve:'soft'},8),v=a[(Math.max(0,box)*4+Math.max(0,band))%8],local=clamp(v),flex=local*(1+.22*(1-local))*(.72+.28*Math.sin(t*TAU*7.2+band*.38));return {...p,drive:clamp(p.drive+.28*local*(1-p.drive)),scale:Math.min(kind==='pink'?1.15:1.105,p.scale+.026*flex*(1-p.drive)),offset:Math.min(.024,p.offset+.006*flex),shade:Math.min(.23,p.shade+.04*flex)};}
export function haloCoverFacets(s,ir,t){const p=haloCoverBandArcs(s,ir);return p.flatMap((q,i)=>{if(!q.alpha)return [];const f=.5+.5*Math.sin(t*1.15+i*.28),inner=ir*1.155,outer=q.radius,a=q.a-q.span*.34,b=q.a+q.span*.34;return [{a,b,inner,outer,mid:inner+(outer-inner)*(.3+.4*f),alpha:q.alpha*.42}];});}
export function haloCoverFacetVertices(q){const m=(q.a+q.b)/2;return [[q.inner,q.a],[q.mid,q.a],[q.outer,m],[q.mid,q.b],[q.inner,q.b]];}
function haloCoverFacetInk(c,cx,cy,ir,s,t){c.save();c.globalCompositeOperation='screen';c.fillStyle='#dcf8ff';for(const q of haloCoverFacets(s,ir,t)){c.globalAlpha=q.alpha;c.beginPath();const v=haloCoverFacetVertices(q);for(let i=0;i<v.length;i++){const [r,a]=v[i],x=cx+r*Math.cos(a),y=cy+r*Math.sin(a);if(i)c.lineTo(x,y);else c.moveTo(x,y);}c.closePath();c.fill();c.globalAlpha=q.alpha*.65;c.strokeStyle='#f0fcff';c.lineWidth=Math.max(.35,ir*.0025);c.beginPath();c.moveTo(cx+q.mid*Math.cos(q.a),cy+q.mid*Math.sin(q.a));c.lineTo(cx+q.outer*Math.cos((q.a+q.b)/2),cy+q.outer*Math.sin((q.a+q.b)/2));c.stroke();}c.restore();}
export function hudAnimatedTerrain(w,cw,s,base,depth,amplitude,t,bands=spectrumLevels(s,{curve:'soft'},64)){const rows=hudMeasuredTerrain(w,cw,s,base,depth,amplitude,bands);return rows.map((row,j)=>row.map(([x,y],i)=>{if(!j||!bands[i])return [x,y];const f=j/9,limit=base-amplitude*f-depth*f*f,dy=amplitude*.037*f*bands[i]*Math.sin(t*2.1-i*.20+j*.42);return [x,Math.min(base,Math.max(limit,y+dy))];}));}
export function miamiWaterFacetPlan(bars,w,h,hy,t){const depth=h-hy,out=[];if(!(depth>0))return out;for(let i=0;i<bars.length;i++){const b=bars[i],v=clamp(b.v||0),reach=Math.min(depth*.83,Math.max(0,b.base-b.y)*.49);if(v<=.008||reach<=0)continue;for(let j=0;j<3;j++){const z=(j+1)/4,y=hy+reach*z,x=b.x+b.width*.5+Math.sin(t*1.25+i*.32+j)*Math.min(b.width*.65,w*.003)*z,span=b.width*(.38+.38*z)*Math.sqrt(v);out.push({x,y,span,thickness:Math.max(.25,reach*.026*(1+z)),alpha:.18*v*(1-z),warm:b.f<.5,index:i});}}return out;}
function miamiWaterFacetInk(c,bars,w,h,hy,t){c.save();c.beginPath();c.rect(0,hy,w,h-hy);c.clip();c.globalCompositeOperation='screen';const facets=miamiWaterFacetPlan(bars,w,h,hy,t);for(const warm of [false,true]){c.fillStyle=warm?'#ffd4e6':'#a6edff';for(let bin=0;bin<4;bin++){let n=0,sum=0;c.beginPath();for(const p of facets){if(p.warm!==warm||Math.min(3,Math.floor(p.alpha/.18*4))!==bin)continue;c.moveTo(p.x-p.span,p.y);c.lineTo(p.x+p.span,p.y-p.thickness);c.lineTo(p.x+p.span*.46,p.y+p.thickness);c.lineTo(p.x-p.span*.75,p.y+p.thickness*.65);c.closePath();n++;sum+=p.alpha;}if(n){c.globalAlpha=sum/n;c.fill();}}}c.restore();}
export function avatarWingFacets(bars,pcm){const out=[];for(let i=0;i<bars.length-1;i++){const a=bars[i],b=bars[i+1];if(!(a.a>0&&b.a>0))continue;const v=clamp(Math.abs((Number(pcm[i])||0)+(Number(pcm[i+1])||0))*.5),k=.38+.24*v;out.push({a,b,k,kA:.38+.24*clamp(Math.abs(Number(pcm[i])||0)),kB:.38+.24*clamp(Math.abs(Number(pcm[i+1])||0)),alpha:.13+.16*v});}return out;}
function avatarWingFacetInk(c,bars,pcm,cy){c.save();c.globalCompositeOperation='screen';c.fillStyle='#38ccff';for(const batch of avatarFacetBatches(bars,pcm)){c.globalAlpha=batch.alpha;c.beginPath();for(const q of batch.items)for(const side of [-1,1]){c.moveTo(q.a.x,cy+side*q.a.a*.28);c.lineTo(q.a.x,cy+side*q.a.a*q.kA);c.lineTo(q.b.x,cy+side*q.b.a*q.kB);c.lineTo(q.b.x,cy+side*q.b.a*.28);c.closePath();}c.fill();}c.restore();}
export function radioConeSurface(pulse,s,side){const d=radioDiaphragm(pulse),bands=spectrumLevels(s,{curve:'soft'},14);return d.ribs.slice(0,-1).flatMap((r,i)=>{const v=bands[i+(side<0?0:7)];if(!v)return [];return [{inner:r,outer:d.ribs[i+1],a:side<0?3.45:4.5,b:(side<0?3.45:4.5)+.35+.53*v,alpha:.18*v}];});}
export function radioConeRidge(q){return {radius:q.inner+(q.outer-q.inner)*.70,a:q.a+(q.b-q.a)*.10,b:q.a+(q.b-q.a)*.82,alpha:q.alpha*.68};}
function radioConeSurfaceInk(c,x,y,r,pulse,s,side){c.save();c.globalCompositeOperation='screen';c.fillStyle=side<0?'#e6a5b8':'#a3caff';for(const q of radioConeSurface(pulse,s,side)){c.globalAlpha=q.alpha;c.beginPath();c.arc(x,y,r*q.outer,q.a,q.b);c.arc(x,y,r*q.inner,q.b,q.a,true);c.closePath();c.fill();const z=radioConeRidge(q);c.globalAlpha=z.alpha;c.strokeStyle=side<0?'#ffe0e9':'#dcf0ff';c.lineWidth=Math.max(.35,r*.004);c.beginPath();c.arc(x,y,r*z.radius,z.a,z.b);c.stroke();}c.restore();}
export function cassetteTapeWinding(t,duration,index){const p=cassetteTransportPose(t,duration),r=p.radii[index],a=p.angles[index];return Array.from({length:8},(_,i)=>{const f=(i+1)/9,angle=a+i*TAU/8;return {radius:.34+(r-.34)*f,a:angle,b:angle+.32+.20*f,alpha:.10+.11*f};});}
export function cassetteWindingEdge(q){return {radius:q.radius,a:q.a+(q.b-q.a)*.16,b:q.a+(q.b-q.a)*.64,alpha:q.alpha*.62};}
function cassetteTapeWindingInk(c,x,y,r,t,s,i){c.save();for(const q of cassetteTapeWinding(t,s.duration,i)){c.strokeStyle='#d8aa82';c.lineWidth=Math.max(.25,r*.018);c.globalAlpha=q.alpha;c.beginPath();c.arc(x,y,r*q.radius,q.a,q.b);c.stroke();const z=cassetteWindingEdge(q);c.strokeStyle='#fff0c9';c.globalAlpha=z.alpha;c.lineWidth=Math.max(.2,r*.009);c.beginPath();c.arc(x,y,r*z.radius,z.a,z.b);c.stroke();}c.restore();}
export function glitchWaveFacetPlan(pts,s,u){const b=spectrumLevels(s,{curve:'soft'},64),out=[];for(let i=0;i<pts.length-1;i++){const v=b[Math.min(63,Math.floor(i*64/(pts.length-1)))];if(v<=.015)continue;const gain=clamp((v-.015)/.06),a=pts[i],q=pts[i+1],d=u*.012*v*gain;if(Math.hypot(q[0]-a[0],q[1]-a[1])<=1e-9)continue;out.push({a,b:q,d,alpha:.20*v*gain});}return out;}
export function glitchWaveFacetBatches(pts,s,u){const p=glitchWaveFacetPlan(pts,s,u),ends=new Map(),degree=new Map();for(const q of p){for(const k of [q.a,q.b]){ends.set(k,Math.max(ends.get(k)||0,q.d));degree.set(k,(degree.get(k)||0)+1);}}for(let i=0;i<pts.length;){let end=i+1;while(end<pts.length&&Math.hypot(pts[end][0]-pts[i][0],pts[end][1]-pts[i][1])<=1e-9)end++;if(end>i+1){let width=0,count=0;for(let j=i;j<end;j++){width=Math.max(width,ends.get(pts[j])||0);count+=degree.get(pts[j])||0;}for(let j=i;j<end;j++){ends.set(pts[j],width);degree.set(pts[j],count);}}i=end;}const bins=Array.from({length:4},()=>({items:[],sum:0}));for(const q of p){const z=bins[Math.min(3,Math.floor(q.alpha/.20*4))];z.items.push({...q,da:ends.get(q.a)*(degree.get(q.a)===1?.28:1),db:ends.get(q.b)*(degree.get(q.b)===1?.28:1)});z.sum+=q.alpha;}return bins.filter(b=>b.items.length).map(b=>({items:b.items,alpha:b.sum/b.items.length}));}
export function glitchWaveOffsetLimits(pts){const result=new Map(),d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);for(let i=0;i<pts.length;){let end=i+1;while(end<pts.length&&d(pts[i],pts[end])<=1e-9)end++;const p=pts[i],a=i?d(p,pts[i-1]):Infinity,b=end<pts.length?d(p,pts[end]):Infinity,v=Math.min(a,b),limit=Number.isFinite(v)?.75*v:0;for(let j=i;j<end;j++)result.set(pts[j],limit);i=end;}return result;}
export function glitchWaveNormals(pts){const result=new Map(),same=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<=1e-9;for(let i=0;i<pts.length;){let end=i+1;while(end<pts.length&&same(pts[i],pts[end]))end++;const p=pts[i],a=pts[i-1]||p,b=pts[end]||p;let dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);if(d<=1e-9){dx=b[0]-p[0];dy=b[1]-p[1];d=Math.hypot(dx,dy);}const n=d>1e-9?[-dy/d,dx/d]:[0,1];for(let j=i;j<end;j++)result.set(pts[j],n);i=end;}return result;}
function glitchWaveFacetInk(c,pts,s,u){c.save();c.globalCompositeOperation='screen';const batches=glitchWaveFacetBatches(pts,s,u),norm=glitchWaveNormals(pts),limits=glitchWaveOffsetLimits(pts);for(const side of [-1,1]){c.fillStyle=side===1?'#a2dcff':'#e5a8ff';for(const batch of batches){c.globalAlpha=batch.alpha;c.beginPath();for(const q of batch.items){c.moveTo(...q.a);c.lineTo(...q.b);const a=norm.get(q.a),b=norm.get(q.b),da=Math.min(q.da,limits.get(q.a)),db=Math.min(q.db,limits.get(q.b));c.lineTo(q.b[0]+side*db*b[0],q.b[1]+side*db*b[1]);c.lineTo(q.a[0]+side*da*a[0],q.a[1]+side*da*a[1]);c.closePath();}c.fill();}}c.restore();}
export function retroRoadReflectivePatches(d,t,powers=null){const v=clamp(d.flare||0);if(!v&&!(powers?.some(p=>p>0)))return [];return Array.from({length:18},(_,i)=>{const z=(i+1)/19,x=590+z*180+(stageHash(i,3,889)-.5)*z*105,y=439+z*155,span=4+z*26;const f=clamp((x-613)/91),local=powers?clamp((1-f)*powers[0]+f*powers[1]):v;return {x:x+Math.sin(t*1.35+i)*z*4,y,span,depth:1+z*3,alpha:.15*local*(1-z)};});}
function retroRoadPatchInk(c,d,t,powers=null){c.save();c.beginPath();c.rect(0,435,1076,169);c.clip();c.globalCompositeOperation='screen';for(const p of retroRoadReflectivePatches(d,t,powers)){if(p.alpha<=0)continue;c.globalAlpha=p.alpha;poly(c,[[p.x-p.span,p.y],[p.x+p.span,p.y-p.depth],[p.x+p.span*.62,p.y+p.depth],[p.x-p.span*.82,p.y+p.depth]],'#3aabff');}c.restore();}


/* Motion of real scene surfaces, preserving fixed attachment points and silence. */
export function stageFragmentAligned(p,event,pose){const d=stagePigmentStretch(event,pose),x=p.x*d.x,y=p.y*d.y,a=d.turn;return {...p,x:x*Math.cos(a)-y*Math.sin(a),y:x*Math.sin(a)+y*Math.cos(a)};}
export function sunsetRefractionDrive(v,s,f){const b=clamp(s.bass||0),a=clamp(v||0);return clamp(a+.20*b*(1-a)*clamp(f));}
export function sunsetWaterRefraction(p,t,s,levels=spectrumLevels(s,{curve:'soft'},16)){return Array.from(levels,(v,i)=>{const f=(i+.5)/16,phase=t*(1.05+.35*f)+i*.71;const q=sunsetRefractionDrive(v,s,f);return {shift:p.rx*.035*q*f*Math.sin(phase),stretch:1+.025*q*f*Math.cos(phase)};});}
export function walkSoleShape(pose){const v=walkShoeFlex(pose),toe=18-.7*v;return {toe,top:.2-1.25*v,sole:.7-.9*v,arch:2.0-.45*v,tip:toe+.35*v};}
export function clubConeMesh(p){const a=clamp(p.drive||0),scale=clamp(p.scale||1,.85,1.15),offset=clamp(p.offset||0,-.04,.04);return Array.from({length:24},(_,i)=>{const f=i*TAU/24,r0=.30*scale,r1=Math.min(.73,.66*scale),dx=Math.cos(f),dy=Math.sin(f);return {x:dx*r0,y:dy*r0+offset,ex:dx*r1,ey:dy*r1+offset*.32,alpha:.045+.13*a*(.45+.55*Math.max(0,-dy))};});}
export function clubConeRidge(q){const at=f=>[q.x+(q.ex-q.x)*f,q.y+(q.ey-q.y)*f];return {a:at(.12),b:at(.82),alpha:q.alpha*.58};}
function clubConeMeshInk(c,rx,ry,p){c.save();c.beginPath();c.ellipse(0,0,rx*.735,ry*.735,0,0,TAU);c.clip();for(const q of clubConeMesh(p)){c.globalAlpha=q.alpha;line(c,[[q.x*rx,q.y*ry],[q.ex*rx,q.ey*ry]],'#b8b3c3',.65);const z=clubConeRidge(q);c.globalAlpha=z.alpha;line(c,[[z.a[0]*rx,z.a[1]*ry],[z.b[0]*rx,z.b[1]*ry]],'#e9e1f4',.35);}c.restore();}
export function haloPanelTravel(q,side,arcs,t){return haloTunnelPanels(q,side,arcs).map((p,i)=>{const a=localOpticalSweep(p.alpha/.17,t,i,p.end-p.start);return {...p,start:p.start+a.start,end:p.start+a.end,alpha:.65*p.alpha};});}
function haloPanelTravelInk(c,cx,cy,r,q,side,arcs,t,col){const mid=side*Math.PI/2;c.save();c.globalCompositeOperation='screen';c.fillStyle=col;for(const p of haloPanelTravel(q,side,arcs,t))for(const sign of [-1,1]){const a=sign<0?mid-p.end:mid+p.start,b=sign<0?mid-p.start:mid+p.end,ri=r*p.inner,ro=r*p.outer;c.globalAlpha=p.alpha;c.beginPath();c.arc(cx,cy,ro,a,b);c.arc(cx,cy,ri,b,a,true);c.closePath();c.fill();}c.restore();}
export function hudPanelSegments(v,lh){const a=clamp(v||0),n=8,step=lh/n;return Array.from({length:n},(_,i)=>({y:lh-(i+1)*step,h:step*.72,alpha:clamp(a*n-i)}));}
export function miamiPalmFronds(variant,t,v){const a=clamp(v||0);return Array.from({length:7},(_,i)=>{const angle=Math.PI*(1.03+i*.155)+.055*Math.sin(t*.8+variant+i*.67),r=43+stageHash(variant,i,780)*33;return {x:Math.cos(angle)*r,y:Math.sin(angle)*r,ex:Math.cos(angle+.08)*r*1.52,ey:Math.sin(angle+.08)*r*1.52+6*a,alpha:.16*a};});}
function miamiPalmFrondInk(c,variant,t,v){if(!v)return;c.save();c.globalCompositeOperation='screen';for(const p of miamiPalmFronds(variant,t,v)){c.globalAlpha=p.alpha;c.beginPath();c.moveTo(p.x,p.y);c.quadraticCurveTo(p.ex*.77,p.ey*.65,p.ex,p.ey);c.strokeStyle='#ffbed0';c.lineWidth=1.1;c.stroke();}c.restore();}
export function avatarRingSurfaces(s,r,a=avatarRingSegments(s,r)){return a.flatMap((q,i)=>{const b=a[(i+1)%a.length];if(!q.alpha||!b.alpha)return [];return [{a:q.a,b:i===a.length-1?TAU:b.a,inner:q.inner,outer:q.outer,end:b.outer,alpha:.70*Math.min(q.alpha,b.alpha)}];});}
export function avatarRingIsolatedFacets(s,r,a=avatarRingSegments(s,r)){const n=a.length;if(!n)return [];return a.flatMap((q,i)=>{if(!q.alpha)return [];const left=!a[(i+n-1)%n].alpha,right=!a[(i+1)%n].alpha;if(!left&&!right)return [];return [{a:q.a-(left?TAU/256:0),b:q.a+(right?TAU/256:0),inner:q.inner,outer:q.outer,alpha:q.alpha*.68}];});}
export function avatarRingSurfaceBatches(s,r,segments=avatarRingSegments(s,r)){const bins=Array.from({length:5},()=>({items:[],sum:0}));for(const q of [...avatarRingIsolatedFacets(s,r,segments).map(q=>({...q,arc:true})),...avatarRingSurfaces(s,r,segments)]){const z=bins[Math.min(4,Math.floor(q.alpha/.32*5))];z.items.push(q);z.sum+=q.alpha;}return bins.filter(z=>z.items.length).map(z=>({items:z.items,alpha:z.sum/z.items.length}));}
function avatarRingSurfaceInk(c,cx,cy,r,s,segments=avatarRingSegments(s,r)){c.save();c.globalCompositeOperation='screen';c.fillStyle='#36d9ff';for(const batch of avatarRingSurfaceBatches(s,r,segments)){c.globalAlpha=batch.alpha;c.beginPath();for(const q of batch.items){if(q.arc){c.moveTo(cx+q.outer*Math.cos(q.a),cy+q.outer*Math.sin(q.a));c.arc(cx,cy,q.outer,q.a,q.b);c.arc(cx,cy,q.inner,q.b,q.a,true);}else{c.moveTo(cx+q.inner*Math.cos(q.a),cy+q.inner*Math.sin(q.a));c.lineTo(cx+q.outer*Math.cos(q.a),cy+q.outer*Math.sin(q.a));c.lineTo(cx+q.end*Math.cos(q.b),cy+q.end*Math.sin(q.b));c.lineTo(cx+q.inner*Math.cos(q.b),cy+q.inner*Math.sin(q.b));}c.closePath();}c.fill();}c.restore();}
export function radioMirrorStretchPlan(width,height,s,t){const b=spectrumLevels(s,{curve:'soft'},12);return radioSpectralMirror(width,height,s,t).map((p,i)=>{const z=(p.y+p.h*.5)/height,v=b[Math.min(11,Math.floor(p.y*12/height))];return {...p,stretch:1+.020*v*z*Math.sin(t*1.5+i*.84)};});}
export function cassetteGlobeTileDrive(s,row,col){const i=((row*7+col*3)%64+64)%64;return clamp(Number(s.bands?.[i])||0);}
export function glitchParticleCombined(q,v,layer,phase){const a=clamp(v||0),z=clamp(q.depth||0),sn=Math.sin(phase);return {size:q.size*(1+.12*a*(.45+.55*z)),alpha:clamp(clamp(q.alpha*(1+.20*a*(layer===0?.65:1)))*(1+.08*a*z)),depth:q.depth,softness:q.softness,x:q.x,y:q.y,stretch:(1+.40*a*z)*(1+.12*a*z*sn**2),angle:.36*a*sn+.15*a*z*Math.cos(phase)};}
export function retroHeadlightLocal(s,side,flare,b=spectrumLevels(s,{curve:'soft'},2)){const v=b[side===0?0:1];return clamp(flare*(.82+.18*v)+.12*v*(1-flare));}


/* Surface animation shares the exact geometry of the source objects. */
export function sunsetSuspensionGeometry(pulse){const v=clamp(pulse||0),cone=.71+.035*v;return Array.from({length:5},(_,i)=>{const f=i/4;return {radius:cone*(1-f)+.83*f,alpha:.12+.18*v*(1-f)};});}
function sunsetSuspensionInk(c,x,y,r,pulse){c.save();c.lineWidth=.65;c.strokeStyle='#a7a5b2';for(const q of sunsetSuspensionGeometry(pulse)){c.globalAlpha=q.alpha;c.beginPath();c.arc(x,y,r*q.radius,0,TAU);c.stroke();}c.restore();}
export function sunsetTapePath(t,duration){const a=sunsetReelGeometry(t,duration,0),b=sunsetReelGeometry(t,duration,1),r0=6.5*a.radius,r1=6.5*b.radius;return {points:[[151,142+r0],[175,153],[222,153],[246,142+r1]],r0,r1};}
function sunsetTapePathInk(c,t,duration){const q=sunsetTapePath(t,duration);line(c,q.points,'#241b1a',1.45);line(c,q.points,'#9e7050a0',.55);}
export function sunsetReflectiveWaveEdges(p,s,t,levels=spectrumLevels(s,{curve:'soft'},16)){return Array.from(levels,(v,i)=>{const f=(i+.5)/16,phase=t*1.2+i*.83,y=p.top+p.depth*f,x=p.cx+p.rx*.22*Math.sin(phase),span=p.rx*(.035+.23*f)*Math.sqrt(v);return {x,y,span,alpha:.20*v*(.5+.5*f),bend:p.depth*.008*v*Math.cos(phase)};}).filter(q=>q.alpha>0);}
export function sunsetWaterFacets(p,s,t,edges=sunsetReflectiveWaveEdges(p,s,t)){return edges.map(q=>({...q,thickness:Math.max(.35,p.depth*.012),alpha:q.alpha*.42}));}
export function sunsetFacetHighlight(q){return {x:q.x,y:q.y+q.thickness*.2,span:q.span*.52,bend:q.bend*.52,alpha:q.alpha*.62};}
function sunsetWaterFacetInk(c,p,s,t,u,edges){c.save();c.globalCompositeOperation='screen';c.fillStyle='#ffd8b8';for(const q of sunsetWaterFacets(p,s,t,edges)){c.globalAlpha=q.alpha;c.beginPath();c.moveTo(q.x-q.span,q.y);c.bezierCurveTo(q.x-q.span*.5,q.y+q.bend,q.x+q.span*.5,q.y-q.bend,q.x+q.span,q.y);c.quadraticCurveTo(q.x,q.y+q.thickness,q.x-q.span,q.y);c.closePath();c.fill();const z=sunsetFacetHighlight(q);c.globalAlpha=z.alpha;c.strokeStyle='#fff2d5';c.lineWidth=Math.max(.35,u*.0007);c.beginPath();c.moveTo(z.x-z.span,z.y);c.quadraticCurveTo(z.x,z.y+z.bend,z.x+z.span,z.y);c.stroke();}c.restore();}
function sunsetReflectiveWaveInk(c,p,s,t,u,edges=sunsetReflectiveWaveEdges(p,s,t)){c.save();c.globalCompositeOperation='screen';c.strokeStyle='#ffd9b5';c.lineWidth=Math.max(.5,u*.0011);for(const q of edges){c.globalAlpha=q.alpha;c.beginPath();c.moveTo(q.x-q.span,q.y);c.bezierCurveTo(q.x-q.span*.5,q.y+q.bend,q.x+q.span*.5,q.y-q.bend,q.x+q.span,q.y);c.stroke();}c.restore();}
export function walkSleeveFoldPlan(t){const v=walkBodyPose(t),d=v.cloth;return [{a:[-14,-112],b:[-11,-103+d*.4],c:[-8,-98+d*.65]},{a:[-12,-108],b:[-8,-99+d*.6],c:[-4+d*.8,-96]},{a:[-8,-97+d*.5],b:[-3+d*.8,-91],c:[3,-87]}];}
export function walkHoodCords(t){const p=walkBodyPose(t),d=clamp(p.cloth,-4,4);return [-1,1].map((side,i)=>{const x=-3+i*7,y=-128+i*2,lag=.85*Math.sin(TAU*t/walkPeriod-i*.4-.6);return {a:[x,y],b:[x+side*1.6+d*.35,y+7],end:[x+side*2+d*.45+lag,y+13+i*2]};});}
export function walkCordFiber(q){const at=f=>q.a.map((v,i)=>(1-f)*(1-f)*v+2*(1-f)*f*q.b[i]+f*f*q.end[i]);return {a:at(.12),b:at(.43),c:at(.74)};}
function walkHoodCordInk(c,t){c.save();c.lineCap='round';for(const q of walkHoodCords(t)){circle(c,q.a[0],q.a[1],.9,'#85390f','#ec914e',.35);c.strokeStyle='#77370e';c.lineWidth=1.15;c.beginPath();c.moveTo(...q.a);c.quadraticCurveTo(...q.b,...q.end);c.stroke();c.strokeStyle='#f3b070';c.lineWidth=.5;c.beginPath();c.moveTo(q.end[0],q.end[1]-1.8);c.lineTo(...q.end);c.stroke();const z=walkCordFiber(q);c.strokeStyle='#d88b50';c.lineWidth=.42;c.beginPath();c.moveTo(...z.a);c.quadraticCurveTo(...z.b,...z.c);c.stroke();}c.restore();}
function walkSleeveFoldInk(c,t){c.save();c.lineWidth=.55;c.strokeStyle='#f5a56480';for(const q of walkSleeveFoldPlan(t)){c.beginPath();c.moveTo(...q.a);c.quadraticCurveTo(...q.b,...q.c);c.stroke();}c.restore();}
export function clubDisplayCells(b){const count=10,step=b.height/count;if(!(b.height>0))return [];return Array.from({length:count},(_,i)=>({x:b.x,y:b.y+i*step,w:b.width,h:step*.76}));}
export function haloConnectedRibs(q,side,arcs){const out=[];for(let j=0;j<25;j++){const f=j/25,g=(j+1)/25,va=haloSample(arcs,f),vb=haloSample(arcs,g),v=Math.min(va,vb);if(v<=0||!haloContinuousSpan(arcs,f,g))continue;const a=haloRibGeometry(f,side,q,va),b=haloRibGeometry(g,side,q,vb);out.push({inner:a.radius,outer:b.radius,a:a.span,b:b.span,alpha:.24*v});}return out;}
function haloConnectedRibInk(c,cx,cy,r,q,side,arcs){const mid=side*Math.PI/2;c.save();c.fillStyle='#9defff';const batches=haloRibEdgeBatches(q,side,arcs);haloIsolatedRibInk(c,cx,cy,r,q,side,arcs);for(const batch of batches){c.globalAlpha=batch.alpha*.48;c.beginPath();for(const p of batch.items)for(const sign of [-1,1]){const a=haloRibFacet(p,mid,sign);for(let i=0;i<a.length;i++){const [rad,ang]=a[i],x=cx+r*rad*Math.cos(ang),y=cy+r*rad*Math.sin(ang);if(i)c.lineTo(x,y);else c.moveTo(x,y);}c.closePath();}c.fill();}c.strokeStyle='#a7eaff';c.lineWidth=Math.max(.35,r*.0011);for(const batch of batches){c.globalAlpha=batch.alpha*.44;c.beginPath();for(const p of batch.items)for(const sign of [-1,1]){const a=haloFacetMidline(p,mid,sign);c.moveTo(cx+r*a[0][0]*Math.cos(a[0][1]),cy+r*a[0][0]*Math.sin(a[0][1]));c.lineTo(cx+r*a[1][0]*Math.cos(a[1][1]),cy+r*a[1][0]*Math.sin(a[1][1]));}c.stroke();}c.strokeStyle='#f1fbff';c.lineWidth=Math.max(.45,r*.0018);for(const batch of batches){c.globalAlpha=batch.alpha;c.beginPath();for(const p of batch.items)for(const sign of [-1,1]){const a=mid+sign*p.a,b=mid+sign*p.b;c.moveTo(cx+r*p.inner*Math.cos(a),cy+r*p.inner*Math.sin(a));c.lineTo(cx+r*p.outer*Math.cos(b),cy+r*p.outer*Math.sin(b));const z=haloRibInset(p);const aa=mid+sign*z.a,bb=mid+sign*z.b;c.moveTo(cx+r*p.inner*Math.cos(aa),cy+r*p.inner*Math.sin(aa));c.lineTo(cx+r*p.outer*Math.cos(bb),cy+r*p.outer*Math.sin(bb));const cap=haloFacetCap(p,mid,sign);c.moveTo(cx+r*cap.radius*Math.cos(cap.a),cy+r*cap.radius*Math.sin(cap.a));c.arc(cx,cy,r*cap.radius,cap.a,cap.b);}c.stroke();}c.restore();}
export function hudTerrainRibSegments(mesh,s){const b=spectrumLevels(s,{curve:'soft'},64),out=[];for(let i=0;i<64;i+=2){const v=b[i];if(!v)continue;out.push({points:[2,3,4,5,6,7,8,9].map(j=>mesh[j][i]),alpha:.20*v});}return out;}
export function hudSlopeCells(mesh,s){const b=spectrumLevels(s,{curve:'soft'},64),out=[];for(let j=2;j<mesh.length-1;j+=2)for(let i=0;i<63;i++){const v=Math.min(b[i],b[i+1]);if(v<=0)continue;const a=mesh[j][i],z=mesh[j][i+1],p=mesh[j+1][i],q=mesh[j+1][i+1],dy=Math.abs(z[1]-a[1]),dx=Math.abs(z[0]-a[0]);out.push({points:[a,z,q,p],alpha:.10*v*(.35+.65*dy/(dy+dx+1e-9))});}return out;}
function hudSlopeCellInk(c,mesh,s){const a=hudSlopeCells(mesh,s);c.save();c.fillStyle='#d0ecff';for(let bin=0;bin<3;bin++){let n=0,sum=0;c.beginPath();for(const q of a){if(Math.min(2,Math.floor(q.alpha/.10*3))!==bin)continue;c.moveTo(...q.points[0]);for(const p of q.points.slice(1))c.lineTo(...p);c.closePath();n++;sum+=q.alpha;}if(n){c.globalAlpha=sum/n;c.fill();}}c.restore();}
export function hudCrestSurfacePlan(mesh,bands,u){const a=mesh.at(-1),b=mesh.at(-2);if(!a||!b||a.length<2)return [];return a.flatMap((p,i)=>{const v=clamp(bands[i]||0),dy=b[i][1]-p[1];if(v<=.008||dy<=0)return [];const left=i?p[0]-a[i-1][0]:0,right=i+1<a.length?a[i+1][0]-p[0]:0,spanL=Math.max(0,left*.22),spanR=Math.max(0,right*.22),len=Math.min(dy,u*.009*v);return [{a:[p[0],p[1]],b:[p[0]-spanL,p[1]+len],c:[p[0]+spanR,p[1]+len],alpha:.18*v}];});}
function hudCrestSurfaceInk(c,mesh,bands,u){c.save();c.fillStyle='#d9f2ff';for(const q of hudCrestSurfacePlan(mesh,bands,u)){c.globalAlpha=q.alpha;c.beginPath();c.moveTo(...q.a);c.lineTo(...q.b);c.lineTo(...q.c);c.closePath();c.fill();}c.restore();}
export function hudIsolatedCrestPlan(mesh,bands,u){const a=mesh.at(-1),b=mesh.at(-2);if(!a||!b)return [];return a.flatMap((p,i)=>{const v=clamp(bands[i]||0);if(v<=.008||(bands[i-1]||0)>.008||(bands[i+1]||0)>.008)return [];const end=b[i],dy=end[1]-p[1],length=Math.min(Math.abs(dy),u*.012*v);return [{x:p[0],y:p[1],end:p[1]+Math.sign(dy)*length,alpha:.42*v}];});}
function hudIsolatedCrestInk(c,mesh,bands,u){c.save();c.lineCap='round';for(const q of hudIsolatedCrestPlan(mesh,bands,u)){c.globalAlpha=q.alpha;line(c,[[q.x,q.y],[q.x,q.end]],'#eaf6ff',Math.max(.65,u*.0014));}c.restore();}
export function hudFullRibPlan(mesh,s){const b=spectrumLevels(s,{curve:'soft'},64),out=[];for(let i=0;i<64;i++){const v=b[i];if(v>0)out.push({points:mesh.slice(2).map(row=>row[i]),alpha:.20*v*(i%2?.65:1),index:i});}return out;}
function hudTerrainRibInk(c,mesh,s,u){c.save();c.strokeStyle='#e4f5ff';c.lineWidth=Math.max(.45,u*.001);const ribs=hudFullRibPlan(mesh,s);for(let bin=0;bin<4;bin++){let n=0,sum=0;c.beginPath();for(const q of ribs){if(Math.min(3,Math.floor(q.alpha/.20*4))!==bin)continue;c.moveTo(...q.points[0]);for(const p of q.points.slice(1))c.lineTo(...p);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.stroke();}}c.restore();}
export function miamiCoreBatches(bars,u){const bins=Array.from({length:5},()=>({items:[],sum:0}));for(const b of bars){const q=miamiSpectrumCore(b,u);if(q.alpha<=0||q.height<=0)continue;const z=bins[Math.min(4,Math.floor(q.alpha/.48*5))];z.items.push(q);z.sum+=q.alpha;}return bins.filter(z=>z.items.length).map(z=>({items:z.items,alpha:z.sum/z.items.length}));}
export function miamiCoreFacet(p){return {x:p.x+p.width*.18,y:p.y,width:p.width*.30,height:p.height*.72,alpha:p.alpha*.64};}
function miamiCoreInk(c,bars,u){c.save();c.fillStyle='#ffffff';for(const q of miamiCoreBatches(bars,u)){c.globalAlpha=q.alpha;c.beginPath();for(const p of q.items)c.rect(p.x,p.y,p.width,p.height);c.fill();c.globalAlpha=q.alpha*.64;c.beginPath();for(const p of q.items){const z=miamiCoreFacet(p);c.rect(z.x,z.y,z.width,z.height);}c.fill();}c.restore();}
export function miamiSpectrumCore(b,u){const height=Math.max(0,b.base-b.y),v=clamp(b.v||0);return {x:b.x+b.width*.28,y:b.base-height*(.55+.45*v),width:b.width*.44,height:height*(.55+.45*v),alpha:.48*v};}
export function avatarSharedAmplitudes(s,plan,peak){const b=Array.from({length:64},(_,i)=>clamp(Number(s.bands[i])||0)),es=.15*Math.sqrt(clamp(Number(s.energy)||0)),bs=.06*Math.sqrt(clamp(Number(s.bass)||0));return plan.map(({k,mix,profile,f})=>{const a=b[k],z=b[Math.min(63,k+1)],local=a+(z-a)*mix,v=clamp(a*(1-mix)+z*mix),gate=clamp(v/.035),h=peak*profile*(.79*Math.pow(local,.44)+es+bs)*gate*gate*(3-2*gate);return Math.min(peak,h*(1+(.10+.27*f)*(1-clamp(h/Math.max(1e-9,peak)))));});}
export function radioGrilleGeometry(w,h){const step=Math.max(2.5,Math.min(w,h)*.022),holes=[];for(let y=step*.5;y<h;y+=step)for(let x=step*.5;x<w;x+=step)holes.push([x,y]);return {step,holes};}
const radioGrilleTextures=new Map();
function radioCachedGrille(c,x,y,w,h){const key=w+':'+h;let a=radioGrilleTextures.get(key);if(!a){const z=Math.min(2,512/Math.max(w,h)),aw=Math.max(1,Math.ceil(w*z)),ah=Math.max(1,Math.ceil(h*z));a=stageCanvas(c,aw,ah);const g=a.getContext('2d');g.scale(aw/w,ah/h);g.beginPath();g.roundRect(0,0,w,h,3);g.clip();const p=radioGrilleGeometry(w,h);g.fillStyle='#4c4e5260';g.beginPath();for(const [xx,yy] of p.holes){g.moveTo(xx+p.step*.18,yy);g.arc(xx,yy,p.step*.18,0,TAU);}g.fill();radioGrilleTextures.set(key,a);while(radioGrilleTextures.size>8)radioGrilleTextures.delete(radioGrilleTextures.keys().next().value);}c.drawImage(a,x,y,w,h);}
export function cassetteCableLocalPose(g,s,t,w,h){const q=cassetteCablePose(g,s,t,w,h),levels=spectrumLevels(s,{curve:'soft'},4);return {...q,points:q.points.map(([x,y],i)=>i<4?[x,y+h*.004*levels[i]*Math.sin(t*2.1-i*.75)]:[x,y])};}
export function glitchParticleBatches(pts,total){if(!pts.length)return {batches:[[],[],[]],sums:[0,0,0]};const mean=total/pts.length,low=[],high=[];let lo=0,hi=0;for(const q of pts){if(q.alpha>=mean){high.push(q);hi+=q.alpha;}else{low.push(q);lo+=q.alpha;}}return {batches:[pts,low,high],sums:[total,lo,hi]};}
export function retroHeadlightPair(s,flare){const b=spectrumLevels(s,{curve:'soft'},2);return [retroHeadlightLocal(s,0,flare,b),retroHeadlightLocal(s,1,flare,b)];}


export function stageFragmentReflectionPlan(event,p,w,h,hy,fragments=stageLiveFragments(event,p)){const d=h-hy;if(d<=0)return [];const ca=Math.cos(p.angle||0),sa=Math.sin(p.angle||0);return fragments.filter(q=>q.alpha>0).map(q=>{const x=p.x+q.x*ca-q.y*sa,y=p.y+q.x*sa+q.y*ca,z=clamp((hy-y)/Math.max(1,hy));const rx=Math.max(.35,q.r*(.65+.6*z)),edge=clamp(Math.min(x,w-x)/rx);return {x,y:hy+d*(.10+.63*z),rx,ry:Math.max(.25,q.r*.18),alpha:q.alpha*.19*edge*edge*(3-2*edge)};}).filter(q=>q.x>=0&&q.x<=w&&q.alpha>0);}
export function stageReflectedGrain(q){const z=Math.max(.01,q.ry/q.rx);return {rx:q.rx*.55,ry:q.ry*.54,angle:.18*Math.min(1,z),alpha:q.alpha*.65};}
function stageFragmentReflectionInk(c,poses,w,h,hy){c.save();for(const [event,p,fragments] of poses){const items=stageFragmentReflectionPlan(event,p,w,h,hy,fragments);c.fillStyle=p.color;for(let bin=0;bin<3;bin++){let n=0,sum=0;c.beginPath();for(const q of items){if(Math.min(2,Math.floor(q.alpha/.19*3))!==bin)continue;c.moveTo(q.x+q.rx,q.y);c.ellipse(q.x,q.y,q.rx,q.ry,0,0,TAU);n++;sum+=q.alpha;}if(n){c.globalAlpha=sum/n;c.fill();c.globalAlpha=sum/n*.65;c.beginPath();for(const q of items){if(Math.min(2,Math.floor(q.alpha/.19*3))!==bin)continue;const g=stageReflectedGrain(q);c.moveTo(q.x+g.rx*Math.cos(g.angle),q.y+g.rx*Math.sin(g.angle));c.ellipse(q.x,q.y,g.rx,g.ry,g.angle,0,TAU);}c.fill();}}}c.restore();}
export function stageFloorPigmentPose(event,pose){const q=stagePigmentStretch(event,pose);return {...pose,r:pose.r*Math.sqrt(q.x*q.y),floorAspect:Math.sqrt(q.x/q.y),floorTurn:q.turn};}
export function sunsetDriverLocalPulse(s,side){const base=sunsetDriverPulse(s,side),b=spectrumLevels(s,{curve:'soft'},8),start=side<0?0:4;let max=0,sum=0;for(let i=start;i<start+4;i++){max=Math.max(max,b[i]);sum+=b[i];}return clamp(base+.28*(.6*max+.4*sum/4)*(1-base));}
export function sunsetGlassReelReflection(t,duration){return [0,1].map(i=>{const a=sunsetReelGeometry(t,duration,i);return {x:i?246:151,y:142,r:6.5*a.radius,angle:a.angle,alpha:.17};});}
function sunsetGlassReelInk(c,t,duration,s){c.save();c.beginPath();c.rect(144,125,111,30);c.clip();for(const q of sunsetGlassReelReflection(t,duration)){c.globalAlpha=q.alpha;c.beginPath();c.arc(q.x,q.y,q.r,q.angle,q.angle+Math.PI*.65);c.strokeStyle='#e8c29d';c.lineWidth=.8;c.stroke();const v=sunsetDriverLocalPulse(s,q.x<200?-1:1);if(v>0){c.globalAlpha=.25*v;c.beginPath();c.arc(q.x,q.y,q.r*.76,q.angle+Math.PI,q.angle+Math.PI*(1.3+.3*v));c.lineWidth=.5;c.strokeStyle='#fff0cd';c.stroke();}}c.restore();}
export function walkCrowdCoatContour(t,kind){const a=walkGarmentMotion(t,kind),h=clamp(a.hem,-2.2,2.2);return {left:-14+h*.65,right:16+h*.48,bottom:-67+Math.abs(h)*.25};}
export function walkCoatHemSeam(q){return [[q.left+2,q.bottom-3],[1,-66],[q.right-2,q.bottom-3]];}
export function clubFixedDisplayCells(b,maxHeight){const step=Math.max(1e-9,maxHeight/10),h=clamp(b.height,0,maxHeight);if(!(h>0))return [];const base=b.y+b.height,full=Math.floor(h/step),out=[];for(let i=0;i<Math.min(10,full);i++)out.push({x:b.x,y:base-(i+1)*step,w:b.width,h:step*.76,alpha:1});const f=clamp(h/step-full);if(f>1e-9&&full<10)out.push({x:b.x,y:base-full*step-step*f,w:b.width,h:step*.76*f,alpha:f});return out;}
const clubDisplayGridCache=new Map();
function clubCachedDisplayGrid(bars,base,max){if(!bars.length)return [];const key=[bars.length,bars[0].x,bars[0].width,bars[bars.length-1].x,base,max].join(':');let a=clubDisplayGridCache.get(key);if(!a){a=clubDisplayGrid(bars,base,max);clubDisplayGridCache.set(key,a);if(clubDisplayGridCache.size>4)clubDisplayGridCache.delete(clubDisplayGridCache.keys().next().value);}return a;}
export function clubDisplayGrid(bars,base,max){if(!(max>0))return [];const step=max/10;return bars.flatMap(b=>Array.from({length:10},(_,i)=>({x:b.x,y:base-(i+1)*step,w:b.width,h:step*.76})));}
function clubDisplayGridInk(c,bars,base,max){c.save();c.fillStyle='#4b2136';c.globalAlpha=.23;c.beginPath();for(const q of clubCachedDisplayGrid(bars,base,max))c.rect(q.x,q.y,q.w,q.h);c.fill();c.restore();}
export function clubDisplayGlassPlan(bars,base,max){const out=[];for(let i=0;i<bars.length;i+=8){const a=bars.slice(i,i+8),v=a.reduce((n,b)=>n+b.v,0)/a.length;if(v<=0)continue;out.push({x:a[0].x,y:base-max,width:a[a.length-1].x+a[a.length-1].width-a[0].x,height:max,alpha:.085*v});}return out;}
export function localGlassColumns(bars,base,max,gain){if(!(max>0))return [];return bars.flatMap(b=>{const v=clamp(b.v??b.level??b.height/max),h=Math.min(max,Math.max(0,b.height));if(!v||!h||!(b.width>0))return [];return [{x:b.x+b.width*.16,y:base-h,width:b.width*.68,height:h,alpha:gain*v}];});}
function localGlassInk(c,columns,base,max,tint,gain){if(!columns.length)return;c.save();c.globalCompositeOperation='screen';c.fillStyle=grad(c,0,base-max,0,base,[[0,'transparent'],[.22,tint],[.72,tint],[1,'transparent']]);for(let i=0;i<4;i++){let sum=0,n=0;c.beginPath();for(const q of columns){if(Math.min(3,Math.floor(q.alpha/gain*4))!==i)continue;c.rect(q.x,q.y,q.width,q.height);sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}c.restore();}
export function radioSharedDisplayCells(bars,max){return bars.flatMap(b=>radioFixedDisplayCells(b,max).map(q=>({...q,level:b.level})));}
export function glassFromDisplayCells(cells,gain){return cells.flatMap(q=>{const v=clamp(q.level||0),w=q.w??q.width,h=q.h??q.height;if(!v||!(w>0&&h>0))return [];return [{x:q.x+w*.16,y:q.y+h*.12,width:w*.68,height:h*.76,alpha:gain*v*clamp(q.alpha)}];});}
export function segmentedGlassCells(bars,max,gain,kind){return glassFromDisplayCells(kind==='club'?clubDisplayPlan(bars,max):radioSharedDisplayCells(bars,max),gain);}
function clubDisplayGlassInk(c,bars,base,max,cells=clubDisplayPlan(bars,max)){localGlassInk(c,glassFromDisplayCells(cells,.16),base,max,'#d89dbc',.16);}
export function clubDisplayPlan(bars,max){return bars.flatMap((b,i)=>clubFixedDisplayCells(b,max).map(q=>({...q,level:b.v,tone:i%3===0?0:1,coreAlpha:.25*b.v*q.alpha})));}
function clubDisplayInk(c,bars,max,cells=clubDisplayPlan(bars,max)){c.save();for(const tone of [0,1]){c.fillStyle=tone===0?'#d83f77':'#8a274d';c.beginPath();for(const q of cells)if(q.tone===tone&&q.alpha===1)c.rect(q.x,q.y,q.w,q.h);c.fill();for(const q of cells)if(q.tone===tone&&q.alpha<1){c.globalAlpha=q.alpha;c.fillRect(q.x,q.y,q.w,q.h);}c.globalAlpha=1;}c.fillStyle='#ffc1d9';for(let bin=0;bin<4;bin++){let sum=0,n=0;c.beginPath();for(const q of cells){if(q.coreAlpha<=0||Math.min(3,Math.floor(q.coreAlpha/.25*4))!==bin)continue;const k=clubCellCore(q);c.rect(k.x,k.y,k.w,k.h);sum+=q.coreAlpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();}}for(const b of bars){const tip=clubTipOpacity(b.v,b.height);if(tip>0){c.globalAlpha=tip;rect(c,b.x,b.y,b.width,Math.min(.9,b.height),'#ffc1d9');}}c.restore();}
export function clubCellCore(q){return {x:q.x+q.w*.18,y:q.y+q.h*.20,w:q.w*.64,h:q.h*.27};}
export function haloIsolatedRibs(q,side,arcs){const out=[];for(let i=0;i<arcs.length;i++){const v=clamp(arcs[i]||0),left=i>0&&arcs[i-1]>0,right=i+1<arcs.length&&arcs[i+1]>0;if(!v||left&&right)continue;const p=haloRibGeometry(i/Math.max(1,arcs.length-1),side,q,v);out.push({radius:p.radius,span:p.span,alpha:.18*v,left:!left,right:!right});}return out;}
export function haloRibCapGeometry(p,mid,sign){const a=mid+sign*p.span;return {a:a-.013,b:a+.013,r:p.radius,alpha:p.alpha,inner:Math.max(0,p.radius-(p.left===false?0:.012)),outer:p.radius+(p.right===false?0:.012)};}
function haloIsolatedRibInk(c,cx,cy,r,q,side,arcs){c.save();c.strokeStyle='#9defff';c.lineWidth=Math.max(.5,r*.002);const mid=side*Math.PI/2;for(const p of haloIsolatedRibs(q,side,arcs)){c.globalAlpha=p.alpha;for(const sign of [-1,1]){const z=haloRibCapGeometry(p,mid,sign),a=(z.a+z.b)/2;c.beginPath();c.arc(cx,cy,r*z.r,z.a,z.b);c.moveTo(cx+r*z.inner*Math.cos(a),cy+r*z.inner*Math.sin(a));c.lineTo(cx+r*z.outer*Math.cos(a),cy+r*z.outer*Math.sin(a));c.stroke();}}c.restore();}
export function haloRibEdgeBatches(q,side,arcs){const bins=Array.from({length:3},()=>({items:[],sum:0}));for(const p of haloConnectedRibs(q,side,arcs)){const b=bins[Math.min(2,Math.floor(p.alpha/.24*3))];b.items.push(p);b.sum+=p.alpha;}return bins.filter(b=>b.items.length).map(b=>({items:b.items,alpha:Math.min(.24,b.sum/b.items.length)}));}
export function haloFacetMidline(p,mid,sign){const z=haloRibInset(p);return [[p.inner,mid+sign*(p.a+z.a)/2],[p.outer,mid+sign*(p.b+z.b)/2]];}
export function haloFacetCap(p,mid,sign){const q=haloRibInset(p),a=mid+sign*p.b,b=mid+sign*q.b;return {radius:p.outer,a:Math.min(a,b),b:Math.max(a,b)};}
export function haloRibFacet(p,mid,sign){const z=haloRibInset(p);return [[p.inner,mid+sign*p.a],[p.outer,mid+sign*p.b],[p.outer,mid+sign*z.b],[p.inner,mid+sign*z.a]];}
export function haloRibInset(p){return {a:Math.max(0,p.a-.018),b:Math.max(0,p.b-.026)};}
export function hudOrderedCurves(mesh){const all=mesh.map(hudCurveSegments);for(let j=0;j<all.length;j++)for(let i=0;i<all[j].length;i++){const a=mesh[j][i][1],b=mesh[j][i+1][1],lo=Math.min(a,b),hi=Math.max(a,b);for(let k=0;k<2;k++){let v=clamp(all[j][i][k][1],lo,hi);if(j)v=Math.min(v,all[j-1][i][k][1]);all[j][i][k][1]=v;}}return all;}
export function hudOrderedTerrain(mesh){const out=[];for(let j=0;j<mesh.length;j++)out.push(mesh[j].map(([x,y],i)=>[x,j?Math.min(y,out[j-1][i][1]):y]));if(out.length<3)return out;const n=out.length-1;for(let i=0;i<out[0].length;i++){const base=out[0][i][1],crest=out[n][i][1],span=base-crest;if(span<=0)continue;for(let j=1;j<n;j++){const ideal=base-span*j/n;out[j][i][1]=.96*out[j][i][1]+.04*ideal;}}return out;}
export function miamiReflectionCrest(q,t){const f=.35+.24*Math.sin(t*1.8+q.x*.04);return {x:q.x+q.shear*f,y:q.y+q.height*f,span:q.width*(.22+.13*(1-f)),alpha:q.alpha*.65};}
export function miamiMirrorWavePlan(bars,w,h,hy,t){return miamiBarWaterMirror(bars,w,h,hy,t).map(p=>({...p,shear:p.width*(.12+.33*clamp((p.y-hy)/Math.max(1,h-hy)))*Math.sin(t*1.3+p.phaseIndex*.37),taper:.70+.30*(1-clamp((p.y-hy)/Math.max(1,h-hy)))}));}
export function avatarFacetBatches(bars,pcm){const bins=Array.from({length:4},()=>({items:[],sum:0}));for(const q of avatarWingFacets(bars,pcm)){const b=bins[Math.max(0,Math.min(3,Math.floor((q.alpha-.13)/.16*4)))];b.items.push(q);b.sum+=q.alpha;}return bins.filter(b=>b.items.length).map(b=>({items:b.items,alpha:b.sum/b.items.length}));}
export function radioDisplayCellPlan(b){if(!(b.height>0))return [];const n=8,step=b.height/n;return Array.from({length:n},(_,i)=>({x:b.x+b.width*.20,y:b.y+i*step,width:b.width*.60,height:step*.66,alpha:.12+.24*(1-i/n)*b.level}));}
export function radioBarGroups(bars,max){const bins=Array.from({length:12},()=>({items:[],height:0}));for(const b of bars){if(b.height<=0)continue;const q=bins[Math.min(11,Math.max(0,Math.floor(b.height/Math.max(1e-9,max)*12)))];q.items.push(b);q.height+=b.height;}return bins.filter(q=>q.items.length).map(q=>({items:q.items,height:q.height/q.items.length}));}
function radioDisplayBarsInk(c,bars,max){c.save();c.fillStyle='#b46c3a80';c.beginPath();for(const b of bars)c.rect(b.x,b.base-1,b.width,1);c.fill();for(const q of radioBarGroups(bars,max)){const base=q.items[0].base;c.fillStyle=grad(c,0,base,0,base-q.height,[[0,'#96542b'],[.65,'#df8a42'],[1,'#ffcc80']]);c.beginPath();for(const b of q.items)c.rect(b.x,b.y,b.width,b.height);c.fill();}c.fillStyle='#ffe0a1';c.beginPath();for(const b of bars)if(b.height>0)c.rect(b.x,b.y,b.width,radioDisplayTip(b.height,b.level));c.fill();c.restore();}
export function radioDisplayGlassPlan(bars,max){const out=[];for(let i=0;i<bars.length;i+=8){const a=bars.slice(i,i+8),v=a.reduce((n,b)=>n+b.level,0)/a.length;if(v<=0)continue;const p=a[0],q=a[a.length-1];out.push({x:p.x,y:p.base-max,width:q.x+q.width-p.x,height:max,alpha:.07*v});}return out;}
function radioDisplayGlassInk(c,bars,max,cells=radioSharedDisplayCells(bars,max)){if(!bars.length)return;const base=bars[0].base;localGlassInk(c,glassFromDisplayCells(cells,.15),base,max,'#ffc790',.15);}
export function radioDisplayScale(bars,max){return bars.filter((_,i)=>i%8===0).flatMap(b=>[.25,.5,.75,1].map(f=>({x:b.x,y:b.base-max*f,width:b.width*.55})));}
function radioDisplayScaleInk(c,bars,max){c.save();c.globalAlpha=.20;c.strokeStyle='#b77c48';c.lineWidth=.5;c.beginPath();for(const p of radioDisplayScale(bars,max)){c.moveTo(p.x,p.y);c.lineTo(p.x+p.width,p.y);}c.stroke();c.restore();}
export function radioCellBatches(bars,max,cells=radioSharedDisplayCells(bars,max)){const bins=Array.from({length:6},()=>({items:[],sum:0}));for(const q of cells){const k=Math.min(5,Math.floor(q.alpha/.36*6));bins[k].items.push(q);bins[k].sum+=q.alpha;}return bins.filter(b=>b.items.length).map(b=>({items:b.items,alpha:b.sum/b.items.length}));}
function radioDisplayCellsInk(c,bars,max,cells=radioSharedDisplayCells(bars,max)){c.save();c.fillStyle='#ffedb4';for(const b of radioCellBatches(bars,max,cells)){c.globalAlpha=b.alpha;c.beginPath();for(const q of b.items)c.rect(q.x,q.y,q.width,q.height);c.fill();}c.restore();}
export function radioFixedDisplayCells(b,max){if(!(b.height>0&&max>0))return [];const step=max/8,n=Math.min(8,Math.ceil(b.height/step)),out=[];for(let i=0;i<n;i++){const f=clamp((b.height-i*step)/step);if(!f)continue;out.push({x:b.x+b.width*.20,y:b.base-i*step-step*f,width:b.width*.60,height:step*.66*f,alpha:(.12+.24*(i/8)*b.level)*f});}return out;}
export function cassetteWindowColorCells(bars){return bars.filter(b=>b.height>0).map(b=>({...b,core:b.width*.44,alpha:clamp(b.height/8)*.4}));}
export function cassetteCoreTaper(b){return {x:b.x+(b.width-b.core)/2,y:b.y,w:b.core,h:b.height,bottom:b.core*.42,alpha:b.alpha};}
export function cassetteCoreGlint(q){return {x:q.x+q.w*.38,y:q.y+q.h*.08,width:q.w*.24,height:q.h*.58,alpha:q.alpha*.60};}
function cassetteWindowColorInk(c,bars){c.save();c.globalCompositeOperation='screen';c.fillStyle='#fff5d2';const cores=cassetteWindowColorCells(bars).map(cassetteCoreTaper);for(let bin=0;bin<4;bin++){let n=0,sum=0;c.beginPath();for(const q of cores){if(Math.min(3,Math.floor(q.alpha/.4*4))!==bin)continue;const x=q.x+q.w/2;c.moveTo(q.x,q.y);c.lineTo(q.x+q.w,q.y);c.lineTo(x+q.bottom/2,q.y+q.h);c.lineTo(x-q.bottom/2,q.y+q.h);c.closePath();sum+=q.alpha;n++;}if(n){c.globalAlpha=sum/n;c.fill();c.globalAlpha=sum/n*.60;c.beginPath();for(const q of cores){if(Math.min(3,Math.floor(q.alpha/.4*4))!==bin)continue;const p=cassetteCoreGlint(q);c.rect(p.x,p.y,p.width,p.height);}c.fill();}}c.restore();}
export function glitchParticleVisible(q,e,w,h){const x=e.halo*Math.hypot(e.rx*e.cos,e.ry*e.sin),y=e.halo*Math.hypot(e.rx*e.sin,e.ry*e.cos);return q.x+x>=0&&q.x-x<=w&&q.y+y>=0&&q.y-y<=h;}
export function glitchParticleEllipse(q,stride){const r=q.size*(stride===2?1.17:1),rx=r*q.stretch,ry=r*(.83+.17*q.depth)/Math.sqrt(q.stretch);return {rx,ry,cos:Math.cos(q.angle),sin:Math.sin(q.angle),halo:1.42+.26*q.softness};}
export function glitchParticleBatchTone(hue,mode,alpha){const v=clamp(alpha);return {hue:hue+(mode===0?0:mode===1?-8*v:9*v),light:mode===0?53:mode===1?64+6*v:70+9*v};}
export function retroSpectrumCoreSegments(b){const a=clamp(b.alpha||0),v=clamp(a/.48),h=Math.max(0,b.h||0),tail=Math.max(0,b.tail||0);if(!a)return [];return [...(h?[{y:316-h*.92,end:316-h*(.68-.22*v),alpha:.45*a}]:[]),...(tail?[{y:316+tail*.12,end:316+tail*(.46+.32*v),alpha:.24*a}]:[])];}

// Alien chamber: screenshot-inspired original 2.5D scene. All motion is a pure function of track time.
const alienParts=Object.freeze({
 head:{center:[.48,.28],radius:[.33,.23],period:7.3,offset:1.2,moves:[[.010,-.012],[-.014,.006],[.017,.003],[-.006,-.016],[.008,.012]]},
 leftArm:{center:[.39,.47],radius:[.24,.16],period:8.1,offset:3.1,moves:[[.014,-.016],[-.017,.008],[.021,.004],[-.008,-.018],[.006,.018]]},
 rightArm:{center:[.66,.45],radius:[.26,.18],period:8.7,offset:5.2,moves:[[-.012,-.016],[.015,.009],[-.021,.004],[.008,-.018],[-.007,.016]]},
 torso:{center:[.65,.61],radius:[.33,.30],period:9.7,offset:2.2,moves:[[.012,-.008],[-.012,.009],[.006,-.014],[.017,.003],[-.007,.012]]},
 leftLeg:{center:[.38,.77],radius:[.22,.25],period:8.9,offset:4.8,moves:[[-.016,-.018],[.018,.006],[.005,.022],[-.010,.015],[.020,-.013]]},
 rightLeg:{center:[.58,.70],radius:[.24,.24],period:9.2,offset:1.7,moves:[[.014,-.012],[-.017,.004],[-.004,.018],[.011,.012],[-.019,-.011]]},
 hair:{center:[.44,.15],radius:[.48,.26],period:6.4,offset:.5,moves:[[.022,-.011],[-.025,.009],[.017,.016],[-.011,-.023],[.026,.003]]}
});
export function alienChamberLayout(w,h){
 const tw=Math.min(w*.42,h*.55),th=Math.min(h*.94,tw*(w<h?2.22:1.95)),x=(w-tw)/2,y=(h-th)/2;
 const inner={x:x+tw*.205,y:y+th*.155,w:tw*.59,h:th*.69};
 return {w,h,tw,th,x,y,inner,rows:7,columns:32,outer:w*.012,edge:x-w*.012,top:h*.13,bottom:h*.85};
}
export function alienChamberBands(s){return Array.from({length:32},(_,i)=>{
 const a=clamp(Number(s.bands?.[i*2])||0),b=clamp(Number(s.bands?.[i*2+1])||0),p=Math.max(a,b),u=i/31;
 // Equalizer uses the same measured 64 bands on both sides. Soft-knee lift keeps middle/high bands visible without synthetic signal in silence.
 return clamp(Math.pow(p,u<.24?.83:u<.67?.58:.47)*(u<.24?1.03:u<.67?1.22:1.36));
});}
export function alienChamberMotion(t){t=Math.max(0,Number.isFinite(t)?t:0);const result={};
 for(const [name,p] of Object.entries(alienParts)){
  const q=(t+p.offset)/p.period,n=Math.floor(q),u=q-n,index=n%5;
  // Smooth rest -> movement -> rest, zero velocity at both boundaries; distinct gestures for each region.
  const z=clamp((u-.13)/.73),e=(u>.13&&u<.86)?Math.sin(Math.PI*z)**2:0;
  const [dx,dy]=p.moves[index];result[name]={dx:dx*e,dy:dy*e,index,envelope:e};
 }
 return result;
}
export function alienChamberVertex(u,v,t,motion=alienChamberMotion(t)){
 let dx=0,dy=0;
 for(const [name,p] of Object.entries(alienParts)){
  const a=(u-p.center[0])/p.radius[0],b=(v-p.center[1])/p.radius[1],weight=Math.exp(-2.3*(a*a+b*b));
  dx+=motion[name].dx*weight;dy+=motion[name].dy*weight;
 }
 const hair=Math.exp(-15*(v-.16)**2)*Math.min(1,Math.abs(u-.5)*2.1+.16);
 dx+=hair*.012*Math.sin(t*1.48+u*6-v*9);dy+=hair*.008*Math.sin(t*1.1+u*11+v*3);
 // Restrict displacement at sprite boundaries to keep the silhouette within the glass.
 const border=Math.min(1,u*12,(1-u)*12,v*12,(1-v)*12);
 return [u+dx*border,v+dy*border];
}
export function alienChamberSteam(t,side,l){
 const dir=side===0?-1:1,x=l.w/2+dir*(l.tw*.5+(l.w-l.tw)*.24),h=l.h;
 return Array.from({length:3},(_,i)=>{const period=5.7+i*1.15,phase=((t/period+i/3+side*.137)%1+1)%1;
  return {x:x+Math.sin(t*.55+i*2.1+side)*l.w*.011+dir*phase*l.w*.014,y:-h*.38+phase*h*1.34,w:Math.min(l.w*.24,h*.35)*(1+phase*.18),h:h*(.67+phase*.09),alpha:(.22+.08*(1-i/3))*Math.sin(Math.PI*phase)**.65,phase};});
}
function alienChamberTriangle(c,img,src,a,b,d,reverse){
 // Draw a source rectangle through an affine triangle; slightly overlap adjacent opaque interiors to avoid subpixel seams.
 const cx=(a[0]+b[0]+d[0])/3,cy=(a[1]+b[1]+d[1])/3;
 c.save();c.beginPath();for(const [i,p] of [a,b,d].entries()){const vx=p[0]-cx,vy=p[1]-cy,z=Math.hypot(vx,vy)||1;const x=p[0]+vx/z*.30,y=p[1]+vy/z*.30;if(i)c.lineTo(x,y);else c.moveTo(x,y);}c.closePath();c.clip();
 if(reverse)c.transform(a[0]-b[0],a[1]-b[1],a[0]-d[0],a[1]-d[1],b[0]+d[0]-a[0],b[1]+d[1]-a[1]);
 else c.transform(b[0]-a[0],b[1]-a[1],d[0]-a[0],d[1]-a[1],a[0],a[1]);
 c.drawImage(img,-src[0]/src[2],-src[1]/src[3],img.width/src[2],img.height/src[3]);c.restore();
}
function alienChamberPerson(c,img,b,t){
 if(!img)return;
 const ratio=img.width/img.height,ph=Math.min(b.h*.88,b.w*.97/ratio),pw=ph*ratio,x=b.x+(b.w-pw)/2+Math.sin(t*.42)*b.w*.011,y=b.y+(b.h-ph)/2+Math.sin(t*.61)*b.h*.013;
 // 7 x 11 mesh, spatially independent head, each arm, torso, each leg and flowing hair, rather than rotating a flat cutout.
 const nx=7,ny=11,m=alienChamberMotion(t),points=Array.from({length:ny+1},(_,j)=>Array.from({length:nx+1},(_,i)=>{const p=alienChamberVertex(i/nx,j/ny,t,m);return [x+p[0]*pw,y+p[1]*ph];}));
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const x0=Math.round(i*img.width/nx),x1=Math.round((i+1)*img.width/nx),y0=Math.round(j*img.height/ny),y1=Math.round((j+1)*img.height/ny),src=[x0,y0,x1-x0,y1-y0];
  const a=points[j][i],b=points[j][i+1],d=points[j+1][i],e=points[j+1][i+1];alienChamberTriangle(c,img,src,a,b,d,false);alienChamberTriangle(c,img,src,e,d,b,true);
 }
}
function alienChamberGradient(c,x1,y1,x2,y2,stops){const g=c.createLinearGradient(x1,y1,x2,y2);for(const [p,col] of stops)g.addColorStop(p,col);return g;}
function alienChamber(c,w,h,s,t,m,images={}){
 const l=alienChamberLayout(w,h),b=l.inner,art=k=>images['alien-chamber-'+k+'.webp'],levels=alienChamberBands(s);
 c.fillStyle='#090a0a';c.fillRect(0,0,w,h);
 const room=art('room'),sideW=l.x-w*.004;
 if(room){const split=room.width*600/1576,center=room.width-2*split;c.drawImage(room,0,0,split,room.height,0,0,sideW,h);c.drawImage(room,split,0,center,room.height,sideW,0,w-2*sideW,h);c.drawImage(room,room.width-split,0,split,room.height,w-sideW,0,sideW,h);}
 // The two groups of physical lamp sockets are traced directly from the generated wall texture.
 // A column is a pair of real frequency bins; the same level lights both sides from the bottom up.
 const nearOuter=[83,119,154,190,225,259,293],nearInner=[110,138,167,195,225,255,285],farOuter=[49,93,134,176,218,258,300],farInner=[78,114,150,187,223,259,294];
 for(let row=0;row<l.rows;row++)for(let i=0;i<l.columns;i++){
  const near=i<20,k=near?i:i-20,n=near?20:12,u=(k+.5)/n,lo=near?230:19,hi=near?578:208,srcX=hi-(hi-lo)*u,step=(hi-lo)/n*sideW/600;
  const x=srcX/600*sideW-step*.46,y=((near?nearInner[row]:farInner[row])*(1-u)+(near?nearOuter[row]:farOuter[row])*u)*h/355,cellH=h*.020,cw=step*.83;
  const level=levels[i],a=clamp(level*l.rows-(l.rows-1-row));
  c.fillStyle='rgba(3,3,3,.83)';c.fillRect(x-step*.12,y-cellH*.85,cw+step*.24,cellH*1.7);c.fillRect(w-x-cw-step*.12,y-cellH*.85,cw+step*.24,cellH*1.7);
  c.fillStyle='rgba(105,74,37,.55)';c.fillRect(x,y-cellH*.5,cw,cellH);c.fillRect(w-x-cw,y-cellH*.5,cw,cellH);
  if(a>0){c.fillStyle=`rgba(255,179,66,${(.10+.20*a).toFixed(3)})`;c.fillRect(x-step*.10,y-cellH*.85,cw+step*.20,cellH*1.7);c.fillRect(w-x-cw-step*.10,y-cellH*.85,cw+step*.20,cellH*1.7);
   c.fillStyle=`rgba(255,${Math.round(172+67*a)},${Math.round(76+145*a)},${(.28+.72*a).toFixed(3)})`;c.fillRect(x,y-cellH*.5,cw,cellH);c.fillRect(w-x-cw,y-cellH*.5,cw,cellH);}
 }
 c.save();c.beginPath();c.roundRect(b.x,b.y,b.w,b.h,b.w*.06);c.clip();
 c.fillStyle=alienChamberGradient(c,b.x,0,b.x+b.w,0,[[0,'#25180e'],[.25,'#3b2a18'],[.5,'#534124'],[.75,'#3b2a18'],[1,'#231910']]);c.fillRect(b.x,b.y,b.w,b.h);
 const fluid=art('liquid');if(fluid){c.save();c.globalCompositeOperation='screen';c.globalAlpha=.46;c.drawImage(fluid,b.x-b.w*.035+Math.sin(t*.45)*b.w*.025,b.y-b.h*.025+Math.sin(t*.56)*b.h*.018,b.w*1.07,b.h*1.05);c.restore();}
 // Independent buoyant particles behind the figure, analytically advected upward with soft life boundaries.
 for(let i=0;i<28;i++){const q=((t*(.055+(i%7)*.009)+i*.381966)%1+1)%1,px=b.x+b.w*(.08+.84*((i*.618033)%1)) +Math.sin(t*.8+i*1.4)*b.w*.018,py=b.y+b.h*(1-q),r=Math.max(.7,b.w*(.006+(i%4)*.002));c.globalAlpha=.12+.38*Math.sin(Math.PI*q);c.strokeStyle='#ffd993';c.lineWidth=Math.max(.5,r*.27);c.beginPath();c.ellipse(px,py,r,r*.88,0,0,Math.PI*2);c.stroke();}c.globalAlpha=1;
 alienChamberPerson(c,art('person'),b,t);
 // Front liquid is translucent; moving caustics and soft ripples pass over the figure without replacing it.
 if(fluid){c.save();c.globalCompositeOperation='screen';c.globalAlpha=.11+.025*clamp(s.mid||0);c.drawImage(fluid,b.x-b.w*.025,b.y-b.h*.025+Math.sin(t*.51+.8)*b.h*.017,b.w*1.05,b.h*1.05);c.restore();}
 for(let i=0;i<13;i++){const q=((t*(.09+(i%4)*.014)+i*.236067)%1+1)%1,x=b.x+b.w*(.12+.76*((i*.754877)%1))+Math.sin(t+i)*b.w*.025,y=b.y+b.h*(1-q),r=Math.max(.6,b.w*(.005+(i%3)*.002));c.globalAlpha=.12+.25*Math.sin(Math.PI*q);c.strokeStyle='#ffe6ae';c.lineWidth=.8;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();}c.globalAlpha=1;
 c.fillStyle=alienChamberGradient(c,b.x,0,b.x+b.w,0,[[0,'#ffe3a33b'],[.10,'#ffe3a305'],[.42,'#ffffff00'],[.85,'#ffffff00'],[.96,'#ffe6b335'],[1,'#ffe6b370']]);c.fillRect(b.x,b.y,b.w,b.h);c.restore();
 const shell=art('shell');if(shell)c.drawImage(shell,l.x,l.y,l.tw,l.th);else{c.strokeStyle='#b98b48';c.lineWidth=Math.max(2,l.tw*.014);c.strokeRect(l.x,l.y,l.tw,l.th);}
 // Two continuous, independent downward steam streams from overhead ruptured pipes.
 for(let side=0;side<2;side++){
  const img=art(side===0?'steam-left':'steam-right');if(!img)continue;
  const nozzle=l.w/2+(side===0?-1:1)*(l.tw*.5+(l.w-l.tw)*.24);
  c.save();c.globalAlpha=.34;c.drawImage(img,nozzle-Math.min(w*.19,h*.25)/2,-h*.015,Math.min(w*.19,h*.25),h*.57);c.restore();
  for(const p of alienChamberSteam(t,side,l)){c.save();c.globalAlpha=p.alpha;c.drawImage(img,p.x-p.w/2,p.y,p.w,p.h);c.restore();}
 }
 // Subtle static lens falloff; no player chrome, text, or unrequested camera movement.
 const v=c.createRadialGradient(w/2,h/2,Math.min(w,h)*.27,w/2,h/2,Math.hypot(w,h)*.52);v.addColorStop(0,'#00000000');v.addColorStop(1,'#0000007a');c.fillStyle=v;c.fillRect(0,0,w,h);
}

const filmDollKeys=['mid','bass','high'];
const filmDollRigs={"mid":{"waist":[267,217],"neck":[264,139],"arms":[[[228,155],[174,151],[119,126],[79,117]],[[301,148],[359,124],[390,68],[407,30]]],"legs":[[[235,410],[235,461],[237,529]],[[277,410],[277,463],[284,530]]],"parts":{"head":[2,2,81,78,223,72],"torso":[86,2,92,103,220,132],"skirt":[181,2,332,238,99,208],"arm00":[516,2,82,30,162,140],"arm01":[601,2,79,43,109,118],"arm02":[683,2,53,20,79,115],"arm10":[2,243,86,52,286,112],"arm11":[91,243,57,76,345,60],"arm12":[151,243,28,53,385,30],"leg00":[182,243,37,84,217,392],"leg01":[222,243,32,94,219,446],"leg10":[257,243,37,86,259,392],"leg11":[297,243,34,92,265,448]}},"bass":{"waist":[253,219],"neck":[263,147],"arms":[[[228,145],[209,92],[229,36],[258,14]],[[293,165],[350,170],[402,148],[433,161]]],"legs":[[[240,411],[239,462],[246,530]],[[278,411],[274,462],[272,530]]],"parts":{"head":[2,2,60,73,241,83],"torso":[65,2,90,99,220,137],"skirt":[158,2,339,236,85,210],"arm00":[500,2,41,81,203,80],"arm01":[544,2,38,80,203,26],"arm02":[585,2,45,53,220,0],"arm10":[633,2,85,27,278,153],"arm11":[2,241,76,35,337,143],"arm12":[81,241,52,25,386,143],"leg00":[136,241,37,84,222,393],"leg01":[176,241,35,93,226,447],"leg10":[214,241,38,84,259,393],"leg11":[255,241,32,93,258,447]}},"high":{"waist":[251,217],"neck":[272,140],"arms":[[[236,155],[198,208],[146,247],[96,260]],[[302,151],[373,139],[405,86],[444,78]]],"legs":[[[240,411],[230,464],[226,530]],[[288,410],[320,463],[339,518]]],"parts":{"head":[2,2,66,81,245,71],"torso":[71,2,95,101,221,134],"skirt":[169,2,340,237,98,210],"arm00":[512,2,66,78,186,142],"arm01":[581,2,75,62,136,195],"arm02":[659,2,67,35,92,234],"arm10":[2,242,99,40,287,126],"arm11":[104,242,59,71,358,77],"arm12":[166,242,55,28,396,72],"leg00":[224,242,42,86,218,393],"leg01":[269,242,34,91,212,449],"leg10":[306,242,67,86,268,392],"leg11":[376,242,37,70,306,448]}}};
// Each row is a deliberately authored stop-motion pose: trunk, neck, skirt,
// left shoulder/elbow/wrist, right shoulder/elbow/wrist, left knee/ankle, right knee/ankle.
const filmDollPoses=[
 [[0,0,0,0,0,0,0,0,0,0,0,0,0],[-5,9,-4,22,-12,13,12,-22,-8,-7,3,7,-3],[4,-8,5,-24,17,-10,-20,12,12,8,-4,-4,6],[-2,7,-3,35,-24,7,-7,13,-12,-10,8,3,0],[5,-6,4,13,7,-14,-28,27,12,6,-3,-8,4],[-6,11,-5,-17,-10,10,18,-17,-9,-3,-3,8,3],[3,-12,2,25,9,-5,25,-18,6,4,7,-6,-3],[-4,6,-2,-31,25,14,8,12,-15,-8,4,4,-3],[6,5,6,8,-20,-8,-32,17,8,9,-6,-3,5],[-5,-10,-4,17,-26,11,31,-13,-6,-5,3,11,-7],[2,12,3,-12,28,-14,-13,-11,9,3,2,-11,6],[-3,-5,-5,32,-9,-11,-24,23,-10,-9,6,2,2],[5,-8,2,-28,-4,13,28,12,-14,7,-7,-4,3],[-4,10,-3,6,26,-9,-5,-30,16,-4,4,8,-5],[3,-3,4,-16,12,8,17,26,-12,10,-3,-5,4],[1,8,-6,11,19,-7,-29,-5,14,-6,-2,9,3]],
 [[0,0,0,0,0,0,0,0,0,0,0,0,0],[6,-10,7,18,18,-14,-26,13,11,10,-7,-5,5],[-5,9,-6,-22,15,10,21,-16,-8,-9,5,5,-4],[3,-6,4,27,-21,-10,30,-17,14,5,3,-10,6],[-7,12,-5,-16,-24,15,-21,24,-13,-11,9,4,-2],[6,-4,6,13,-25,11,8,28,-16,8,-5,-8,3],[-3,-10,-2,30,-11,9,-32,-5,13,-3,1,11,-6],[5,7,4,-28,23,-8,-10,17,-9,9,-5,-4,4],[-6,11,-6,7,19,-12,29,-28,11,-10,7,2,1],[2,-8,3,-24,-14,15,17,13,-12,3,2,-8,6],[-4,5,-3,25,22,-13,-15,-23,8,-8,7,5,-4],[6,-11,5,-12,26,11,26,-12,-10,11,-8,-3,2],[-5,8,-5,17,-22,-15,-28,27,14,-7,4,10,-8],[3,12,4,-25,14,6,12,21,-16,6,-3,-10,5],[-2,-7,-2,9,-18,14,-7,-28,12,-4,1,4,1],[-4,9,5,28,-15,9,11,24,-14,-7,5,9,-3]],
 [[0,0,0,0,0,0,0,0,0,0,0,0,0],[-3,7,-2,-18,23,14,16,-17,-11,-6,4,5,-3],[5,-9,4,24,-15,-12,-22,15,13,7,-4,-8,4],[-4,10,-4,28,12,10,-12,-22,8,-10,5,2,2],[4,-7,3,-25,17,-14,27,11,-13,4,5,-7,4],[-5,-4,-4,12,-22,16,-29,24,-10,-7,6,8,-5],[3,11,5,-31,26,-7,19,-24,13,8,-3,-4,3],[-3,-10,-3,20,-13,14,30,16,-11,-3,3,9,-6],[6,5,5,-14,-16,-12,-18,27,9,10,-6,-5,4],[-4,9,-3,32,9,9,-25,-14,-14,-8,5,3,2],[4,-11,3,-23,24,-14,11,18,10,7,-3,-9,5],[-6,5,-5,8,25,11,25,-29,-12,-10,6,4,-2],[5,-6,5,-29,-12,12,-14,-20,15,6,-4,-7,5],[-2,12,-2,17,-25,-8,29,12,-10,-4,4,10,-7],[3,-3,4,-9,18,15,-31,21,-13,9,-5,-3,2],[-5,6,3,22,17,-11,-27,-13,14,-8,4,6,-2]]
];
export const FILM_DOLL_HISTORY_FRAMES=540;
const filmDollChannels=[66,65,67],filmDollThreshold=[.035,.065,.026],filmDollStride=3,filmDollSlot=27;
// Deterministic causal cues, one per slot per frequency; no beat leakage between dolls.
export function filmDollMotionAt(data,t,previous=null){
 if(!data||!data.n)return filmDollKeys.map(()=>({index:0,from:0,age:0,strength:0}));
 const offset=data.frameOffset??0,absolute=Math.floor(clamp(offset+t*60,0,offset+data.n-1)+1e-7);
 const read=(at,k)=>{if(at<0)return 0;const block=at>=offset?data:previous;if(!block)return 0;const i=at-(block.frameOffset??0);return i>=0&&i<block.n?clamp(Number(block.frames[i*block.stride+k])||0):0;};
 return filmDollChannels.map((k,side)=>{
  const min=Math.max(0,absolute-FILM_DOLL_HISTORY_FRAMES+filmDollSlot+9),start=Math.floor(min/filmDollSlot)*filmDollSlot;
  let last=null,prior=null;
  for(let slot=start;slot<=absolute;slot+=filmDollSlot){
   for(let at=Math.max(0,slot);at<=Math.min(absolute,slot+filmDollSlot-1);at+=filmDollStride){
    const v=read(at,k),before=Math.max(read(at-3,k),read(at-6,k)),floor=filmDollThreshold[side];
    if(v>=floor&&(before<floor*.72||v-before>=Math.max(.016,v*.13))){
     const serial=Math.floor(slot/filmDollSlot),index=1+(serial*[7,11,13][side]+[2,5,8][side]+Math.floor(serial/15))%15;
     prior=last;last={index,at,strength:clamp(.35+v*.65)};break;
    }
   }
  }
  if(!last)return {index:0,from:0,age:0,strength:0};
  const age=(absolute-last.at)/60;
  const from=prior&&last.at-prior.at<420?prior.index:0;
  // Very long rests settle to the neutral pose before the finite lookback expires.
  if(age>=7)return {index:0,from:last.index,age:age-7,strength:last.strength};
  return {index:last.index,from,age,strength:last.strength};
 });
}
export function filmDollFallback(s,t){
 return ['mid','bass','high'].map((key,i)=>{const v=clamp(s[key]||0);if(v<filmDollThreshold[i])return {index:0,from:0,age:0,strength:0};const slot=Math.floor(Math.max(0,t)*60/filmDollSlot),index=1+(slot*[7,11,13][i]+[2,5,8][i]+Math.floor(slot/15))%15;return {index,from:0,age:Math.max(0,t)-slot*filmDollSlot/60,strength:clamp(.35+v*.65)};});
}
export function filmDollPose(side,event){
 const poses=filmDollPoses[side],a=poses[event.from]||poses[0],b=poses[event.index]||poses[0];
 // 4 intentionally stepped positions then a held still pose, no dance loop.
 const age=Math.max(0,event.age||0),duration=[.30,.24,.20][side],step=Math.min(4,Math.floor(age/duration*5+1e-7));
 const u=[0,.20,.81,1.10,1][step];
 const twitch=event.strength>0&&event.index>0?[0,3,-1.5,1,0][step]*event.strength:0;
 return b.map((v,i)=>(a[i]+(v-a[i])*u+twitch*(i===0?1:i===1?-1.5:i===3||i===6?2:0))*Math.PI/180);
}
function filmDollTurn(p,o,angle){const x=p[0]-o[0],y=p[1]-o[1],c=Math.cos(angle),s=Math.sin(angle);return [o[0]+x*c-y*s,o[1]+x*s+y*c];}
function filmDollMove(p,o,at,angle){const r=filmDollTurn(p,o,angle);return [r[0]+at[0]-o[0],r[1]+at[1]-o[1]];}
export function filmDollSkeleton(side,pose){
 const r=filmDollRigs[filmDollKeys[side]],waist=r.waist,trunk=pose[0],parts={},add=(key,src,at,angle)=>{parts[key]={src,at,angle};};
 add('torso',waist,waist,trunk);add('head',r.neck,filmDollTurn(r.neck,waist,trunk),trunk+pose[1]);add('skirt',waist,waist,pose[2]);
 for(let i=0;i<2;i++){
  const chain=r.arms[i];let at=filmDollTurn(chain[0],waist,trunk),ang=trunk;
  for(let j=0;j<3;j++){ang+=pose[3+i*3+j];add('arm'+i+j,chain[j],at,ang);at=filmDollMove(chain[j+1],chain[j],at,ang);}
 }
 let bottom=-Infinity;const toes=[];
 for(let i=0;i<2;i++){
  const chain=r.legs[i];let at=filmDollTurn(chain[0],waist,pose[2]*.28),ang=pose[2]*.28;
  for(let j=0;j<2;j++){ang+=pose[9+i*2+j];add('leg'+i+j,chain[j],at,ang);at=filmDollMove(chain[j+1],chain[j],at,ang);}
  toes.push(at);bottom=Math.max(bottom,at[1]);
 }
 return {parts,shift:530-bottom,toes};
}
export function filmDollLayout(w,h){
 const cw=Math.min(w*.968,h*1.59),gap=cw*.013,pw=(cw-4*gap)/3,ph=Math.min(h*.60,pw*1.36),rail=Math.min(cw*.046,ph*.14),footer=Math.min(h*.19,cw*.16),total=ph+2*rail+footer;
 const x=(w-cw)/2,y=(h-total)/2;
 const panels=Array.from({length:3},(_,i)=>({x:x+gap+i*(pw+gap),y:y+rail,w:pw,h:ph}));
 const footY=y+rail+ph+rail,eq={x:x+cw*.035,y:footY+footer*.16,w:cw*.275,h:footer*.68};
 const text={x:x+cw*.36,y:footY+footer*.18,w:cw*.59,h:footer*.64};
 return {x,y,cw,gap,pw,ph,rail,footer,total,panels,eq,text,footY};
}
const filmDollOrder=['leg00','leg01','leg10','leg11','arm00','arm01','arm02','arm10','arm11','arm12','torso','head','skirt'];
function filmDollPaint(c,img,side,skeleton){
 const rig=filmDollRigs[filmDollKeys[side]];
 for(const key of filmDollOrder){const p=skeleton.parts[key],a=rig.parts[key];c.save();c.translate(p.at[0],p.at[1]+skeleton.shift);c.rotate(p.angle);c.drawImage(img,a[0],a[1],a[2],a[3],a[4]-p.src[0],a[5]-p.src[1],a[2],a[3]);c.restore();}
}
function filmDollRand(i){let x=Math.imul(i|0,0x45d9f3b);x=Math.imul(x^(x>>>16),0x45d9f3b);return ((x^(x>>>16))>>>0)/4294967296;}
export function filmDollSpectrum(s){return Array.from({length:32},(_,i)=>{const v=Math.max(clamp(Number(s.bands?.[2*i])||0),clamp(Number(s.bands?.[2*i+1])||0));return clamp(Math.pow(v,.68)*(i<8?1.05:i<20?1.26:1.48));});}
function filmDolls(c,w,h,s,t,m,images={}){
 const l=filmDollLayout(w,h),events=s.filmDollMotion||filmDollFallback(s,t),time=Math.floor(Math.max(0,t)*18),u=l.cw/1280;
 c.fillStyle='#0b0a09';c.fillRect(0,0,w,h);
 c.fillStyle='#171411';c.fillRect(l.x,l.y,l.cw,l.total-l.footer);
 for(let side=0;side<3;side++){
  const p=l.panels[side],key=filmDollKeys[side],bg=images['film-stage-'+key+'.webp'],img=images['film-doll-'+key+'.webp'],skeleton=filmDollSkeleton(side,filmDollPose(side,events[side]));
  c.save();c.beginPath();c.rect(p.x,p.y,p.w,p.h);c.clip();
  c.fillStyle=side===1?'#6e4821':'#4a4a4a';c.fillRect(p.x,p.y,p.w,p.h);
  if(bg)c.drawImage(bg,p.x,p.y,p.w,p.h);
  const scale=Math.min(p.w/565,p.h*.86/540),ox=p.x+(p.w-scale*512)/2,ground=p.y+p.h*.89;
  const shadow=c.createRadialGradient(p.x+p.w*.5,ground,0,p.x+p.w*.5,ground,p.w*.34);shadow.addColorStop(0,'#0009');shadow.addColorStop(1,'#0000');c.save();c.translate(0,ground);c.scale(1,.16);c.translate(0,-ground);c.fillStyle=shadow;c.fillRect(p.x,ground-p.w*.35,p.w,p.w*.7);c.restore();
  if(img){
   c.save();c.beginPath();c.rect(p.x,ground,p.w,p.y+p.h-ground);c.clip();c.globalAlpha=.24;c.translate(ox,ground+530*scale*.24);c.scale(scale,-scale*.24);filmDollPaint(c,img,side,skeleton);c.restore();
   c.save();c.translate(ox,ground-530*scale);c.scale(scale,scale);filmDollPaint(c,img,side,skeleton);c.restore();
  }
  const vignette=c.createRadialGradient(p.x+p.w*.5,p.y+p.h*.46,p.w*.23,p.x+p.w*.5,p.y+p.h*.46,p.h*.75);vignette.addColorStop(0,'#0000');vignette.addColorStop(1,'#0009');c.fillStyle=vignette;c.fillRect(p.x,p.y,p.w,p.h);
  // Small film abrasion and exposure jitter, no frequency graphics behind the figures.
  c.fillStyle=side===1?`rgba(255,195,110,${.018+filmDollRand(time+side*31)*.025})`:`rgba(255,255,255,${.01+filmDollRand(time+side*31)*.02})`;c.fillRect(p.x,p.y,p.w,p.h);
  for(let j=0;j<12;j++){const seed=time*71+side*10007+j*19,xx=p.x+filmDollRand(seed)*p.w,yy=p.y+filmDollRand(seed+1)*p.h;c.fillStyle=j%3?'#fff2':'#0005';c.fillRect(xx,yy,Math.max(.55,u*(.5+filmDollRand(seed+2)*2)),Math.max(.55,u*(.5+filmDollRand(seed+3)*2)));}
  c.restore();c.strokeStyle='#262321';c.lineWidth=Math.max(1,u*2);c.strokeRect(p.x,p.y,p.w,p.h);
 }
 // Exposed film perforations and small frame markings (not the reference catalog number).
 const holes=21,step=l.cw/holes,hh=l.rail*.61,hw=step*.46;
 for(const yy of [l.y+l.rail*.18,l.y+l.rail+l.ph+l.rail*.18])for(let i=0;i<holes;i++){
  const xx=l.x+step*(i+.5)-hw/2;
  c.fillStyle=i>=7&&i<=13?'#705028':'#3a3834';c.fillRect(xx,yy,hw,hh);c.fillStyle='#ffffff0e';c.fillRect(xx,yy,hw,Math.max(.6,u));
 }
 c.fillStyle='#a38251';c.font=`${Math.max(8,l.rail*.38)}px Arial`;c.textAlign='center';c.textBaseline='middle';
 for(let i=0;i<3;i++)c.fillText(String(29+i),l.panels[i].x+l.panels[i].w*.5,l.y+l.rail+l.ph+l.rail*.82);
 c.fillStyle='#0b0b0b';c.fillRect(l.x,l.footY,l.cw,l.footer);c.fillStyle='#3c3932';c.fillRect(l.x,l.footY,l.cw,Math.max(1,u));
 const eq=l.eq,levels=filmDollSpectrum(s),bw=eq.w/levels.length,base=eq.y+eq.h*.80;
 for(let i=0;i<levels.length;i++){const a=levels[i],height=eq.h*.73*a,steps=9,n=Math.ceil(a*steps);for(let j=0;j<n;j++){const sy=base-(j+1)*eq.h*.73/steps;const alpha=.48+.48*j/steps;c.fillStyle=`rgba(223,221,211,${alpha})`;const segH=Math.min(eq.h*.73/steps*.72,Math.max(0,height-j*eq.h*.73/steps));if(segH>0)c.fillRect(eq.x+i*bw,sy+eq.h*.73/steps*.72-segH,bw*.72,segH);}c.fillStyle='#565451';c.fillRect(eq.x+i*bw,base+1,bw*.72,Math.max(1,u));}
 const tx=l.text,fs=Math.min(tx.h*.48,tx.w*.10),as=Math.min(tx.h*.32,tx.w*.065);
 c.fillStyle='#6c665c';c.fillRect(tx.x-l.cw*.022,tx.y,Math.max(1,u),tx.h);
 // Shared text styling, appearance settings and language fonts from SONOMOTION.
 filmDollCaption(c,m,'track',{x:tx.x,y:tx.y,w:tx.w,h:fs*1.2},fs,'#f3efe8',false);
 filmDollCaption(c,m,'artist',{x:tx.x,y:tx.y+tx.h*.57,w:tx.w,h:as*1.2},as,'#c5c2bd',true);
 c.fillStyle='#3d3a35';c.fillRect(tx.x,tx.y+tx.h*1.02,tx.w*.7,Math.max(1,u));
 if(s.duration>0){c.fillStyle='#dedbd5';c.fillRect(tx.x,tx.y+tx.h*1.02,tx.w*.7*clamp(t/s.duration),Math.max(1,u));}
}
function filmDollCaption(c,m,key,b,size,color,ital){
 const value=String(m?.[key]??'');if(!value)return;
 const draw=font=>{c.fillStyle=color;c.textAlign='left';c.textBaseline='top';c.font=`${ital?'italic ':''}${size}px ${font||'Arial'}`;c.fillText(value,b.x,b.y,b.w);};
 if(typeof withTextField==='function')withTextField(c,m,key,b,draw);else draw(null);
}

const scenes={stage,sunset,walk,club,halo,hud,miami,avatar,boombox:radio,cassette,glitch,paper,prism,lake,christmas,snowForest,backstage,electric,darkWaters,whiteRelief,amberTunnel,silverOrbit,chromeDj,turbineCorridor,nightDrive,moonDrift,midnightLyrics,moonlitResonance,alpineResonance,stormHaze,mysticCandle,blueRock,neonHex,retroLights,sunsetVinyl,crimsonVinyl,cyanCrowd,violetOrbit,santaBeat,digitalFloor,alienChamber,filmDolls,layers};
export function render(ctx,preset,model,signal,t,width,height,images={},options={}){let baseH=720,baseW=width/height*baseH; if(width<height){baseW=720;baseH=height/width*720;}let adjusted={...signal,previewPerformance:options.preview===true};for(let k of ['sub','bass','mid','high','energy','onset','beat','rhythm'])adjusted[k]=clamp((signal[k]||0)*(preset.reactivity?.[k]??1));adjusted.fx={};for(let [key,rule] of Object.entries(preset.bindings||{})){adjusted.fx[key]=clamp(reactionValue(rule,adjusted)*(rule.gain??1));}const previousOpacity=activePhotoOpacity;activePhotoOpacity=new Map();for(const [key,value] of Object.entries(model?.[APPEARANCE]?.photo||{}))if(images[key])activePhotoOpacity.set(images[key],clamp((value.opacity??100)/100));ctx.save();try{ctx.setTransform(width/baseW,0,0,height/baseH,0,0);ctx.clearRect(0,0,baseW,baseH);(scenes[preset.scene]||layers)(ctx,baseW,baseH,adjusted,t,model,images,preset);}finally{ctx.restore();activePhotoOpacity=previousOpacity;}}
