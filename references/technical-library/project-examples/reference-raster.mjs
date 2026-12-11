// Original SONOMOTION reference raster kit. No dependencies, audio output or runtime integration.
import {spectrumGeometry,waveGeometry,beatVisuals,frequencyVisuals} from './audio-geometry.mjs';
import {colorEffect} from './color-effects.mjs';
const limit=(v,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:0));
export const modes={F01:['bars','mirror','circle','half','rays','grid','waterfall'],F02:['oscilloscope','stereo','ribbon','contour','lissajous','surface'],F03:['bassScale','ring','shake','outline','particles','deformation'],F04:['speakerScale','figureOffset','sparkOpacity','stereo'],F30:['duotone','hueShift','movingBoundary','interference','colorTrail','selective','hero']};
function frame(w,h){if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>1048576)throw RangeError('invalid reference raster size');return new Uint8ClampedArray(w*h*4);}
export function renderAudio(group,mode,w,h,input={}){
 if(!modes[group]?.includes(mode)||group==='F30')throw RangeError('unknown audio mode');
 const out=frame(w,h),{spectrum=[],left=[],right=[],history=[],age=0,strength=0,seed=0,sampleRate=48000,fftSize=1024,time=0}=input;
 const dot=(x,y,c=[80,210,255],alpha=1)=>{x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=w||y>=h)return;const a=Math.round(limit(alpha)*255);if(!a)return;const i=(y*w+x)*4;out[i]=c[0];out[i+1]=c[1];out[i+2]=c[2];out[i+3]=a;};
 const line=(x0,y0,x1,y1,c,a=1)=>{x0=limit(x0,-1,2)*(w-1);x1=limit(x1,-1,2)*(w-1);y0=limit(y0,-1,2)*(h-1);y1=limit(y1,-1,2)*(h-1);const n=Math.max(1,Math.ceil(Math.max(Math.abs(x1-x0),Math.abs(y1-y0))));for(let i=0;i<=n;i++)dot(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n,c,a);};
 const rect=(x0,y0,x1,y1,c,a=1)=>{const loX=Math.max(0,Math.ceil(Math.min(x0,x1)*(w-1))),hiX=Math.min(w-1,Math.floor(Math.max(x0,x1)*(w-1))),loY=Math.max(0,Math.ceil(Math.min(y0,y1)*(h-1))),hiY=Math.min(h-1,Math.floor(Math.max(y0,y1)*(h-1)));for(let y=loY;y<=hiY;y++)for(let x=loX;x<=hiX;x++)dot(x,y,c,a);};
 const ring=(x,y,rx,ry,c,a=1)=>{for(let i=0;i<96;i++){const p=i*Math.PI/48,q=(i+1)*Math.PI/48;line(x+rx*Math.cos(p),y+ry*Math.sin(p),x+rx*Math.cos(q),y+ry*Math.sin(q),c,a);}};
 const trace=(p,c,closed=false)=>{for(let i=1;i<p.length;i++)line(...p[i-1],...p[i],c);if(closed&&p.length>1)line(...p.at(-1),...p[0],c);};
 const cyan=[80,210,255],pink=[255,95,160],gold=[255,210,80];
 if(group==='F01'){
  const g=spectrumGeometry(Array.from(spectrum).slice(0,512),mode,history.slice(-63));const n=g.length;
  for(const p of g){if(mode==='bars'||mode==='mirror'){if(p.y0!==p.y1)rect(p.x-p.width/2,p.y0,p.x+p.width/2,p.y1,cyan);}
   else if(['circle','half','rays'].includes(mode)){if(p.x0!==p.x1||p.y0!==p.y1)line(p.x0,p.y0,p.x1,p.y1,cyan);}
   else if(mode==='grid'){for(const cell of p.cells)if(cell.lit)rect(p.column/n,1-(cell.row+1)/16,(p.column+.8)/n,1-(cell.row+.2)/16,cyan);}
   else for(let j=0;j<p.levels.length;j++){const v=p.levels[j];if(v)rect(p.column/n,j/p.levels.length,(p.column+1)/n,(j+1)/p.levels.length,[Math.round(v*255),Math.round(v*120),255],v);}}
 }else if(group==='F02'){
  const g=waveGeometry(Array.from(left).slice(0,512),Array.from(right).slice(0,512),mode,history.slice(-31));
  if(mode==='surface'){for(const row of g)trace(row.map(([x,y,z])=>[.1+.8*x,.8-.55*z-.13*y]),cyan);}
  else if(mode==='stereo'||mode==='ribbon'){trace(g.map(p=>p[0]),cyan);trace(g.map(p=>p[1]),pink);if(mode==='ribbon')for(const p of g)line(...p[0],...p[1],cyan,.35);}
  else trace(g,cyan,mode==='contour');
 }else if(group==='F03'){
  const g=beatVisuals(age,strength,seed);
  if(mode==='bassScale')ring(.5,.5,.15*g.bassScale,.15*g.bassScale,cyan);
  if(mode==='ring'&&g.ring.opacity>0)ring(.5,.5,g.ring.radius,g.ring.radius,cyan,g.ring.opacity);
  if(mode==='shake')rect(.35+g.shake[0],.35+g.shake[1],.65+g.shake[0],.65+g.shake[1],cyan);
  if(mode==='outline'&&g.outline>0)ring(.5,.5,.24,.24,gold,g.outline);
  if(mode==='particles')for(const p of g.particles)if(p.opacity>0)line(p.x,p.y,p.x+.01,p.y+.01,gold,p.opacity);
  if(mode==='deformation')ring(.5,.5,.2*g.deformation,.2/g.deformation,pink);
 }else{
  const g=frequencyVisuals(left,right,sampleRate,fftSize,time);
  if(mode==='speakerScale')ring(.5,.5,.2*g.speakerScale,.2*g.speakerScale,cyan);
  if(mode==='figureOffset')rect(.4+g.figureOffset,.25,.6+g.figureOffset,.75,pink);
  if(mode==='sparkOpacity'&&g.sparkOpacity>0)for(let i=0;i<16;i++){const a=i*Math.PI/8;line(.5+.18*Math.cos(a),.5+.18*Math.sin(a),.5+.29*Math.cos(a),.5+.29*Math.sin(a),gold,g.sparkOpacity);}
  if(mode==='stereo')for(let i=0;i<3;i++){if(g.left[i])rect(.05+i*.14,.9-.7*g.left[i],.15+i*.14,.9,cyan);if(g.right[i])rect(.55+i*.14,.9-.7*g.right[i],.65+i*.14,.9,pink);}
 }
 return out;
}
export function renderColor(mode,w,h,rgba,{mask,previous,time=0,a,b}={}){
 if(!modes.F30.includes(mode))throw RangeError('unknown color mode');const out=frame(w,h),n=w*h;
 if(!(rgba instanceof Uint8ClampedArray)||rgba.length!==n*4)throw RangeError('RGBA size');
 if(['selective','hero'].includes(mode)&&(!mask||mask.length!==n))throw RangeError('object mask required');
 if(mode==='colorTrail'&&(!(previous instanceof Uint8ClampedArray)||previous.length!==rgba.length))throw RangeError('previous frame required');
 for(let i=0;i<n;i++){const k=i*4,p=[rgba[k]/255,rgba[k+1]/255,rgba[k+2]/255],prev=previous?[previous[k]/255,previous[k+1]/255,previous[k+2]/255]:undefined;
  const v=colorEffect(mode,p,{x:(i%w)/Math.max(1,w-1),y:Math.floor(i/w)/Math.max(1,h-1),t:time,mask:mask?limit(mask[i]):0,previous:prev,a,b});out[k]=255*v[0];out[k+1]=255*v[1];out[k+2]=255*v[2];out[k+3]=rgba[k+3];}
 return out;
}
