// Original standalone reference effects. No audio output, external resources or dependencies.
import {lightning,transition} from './scene-geometry.mjs';
export const extraModes={F10:['branch','cloud','arc','wire','letters','corona'],F63:['ink','silhouette','light','burn','points','reflection','match','loop']};
const sat=v=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0));
function size(w,h){if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||w*h>262144)throw RangeError('raster size');return w*h;}
function frame(a,n){if(!(a instanceof Uint8ClampedArray)||a.length!==n*4)throw RangeError('RGBA input');}
function point(p){return Array.isArray(p)&&p.length===2&&p.every(x=>Number.isFinite(x)&&x>=0&&x<=1);}
function maskOK(mask,n){if(!mask||mask.length!==n)throw RangeError('mask required');}
export function mixTransition(mode,w,h,from,to,{progress=0,mask,seed=0}={}){
 const n=size(w,h);frame(from,n);frame(to,n);if(!extraModes.F63.includes(mode)||!Number.isFinite(progress)||!Number.isFinite(seed))throw RangeError('transition input');if(['silhouette','match'].includes(mode)||mask!=null)maskOK(mask,n);
 const out=new Uint8ClampedArray(n*4);for(let i=0;i<n;i++){const k=i*4,p=transition(mode,(i%w)/Math.max(1,w-1),Math.floor(i/w)/Math.max(1,h-1),mode==='loop'?Math.min(sat(progress),1-sat(progress)):progress,mask?sat(mask[i]):0,seed);if(p===0){out.set(from.subarray(k,k+4),k);continue;}if(p===1){out.set(to.subarray(k,k+4),k);continue;}
 const a=from[k+3]/255*(1-p),b=to[k+3]/255*p,total=a+b;if(Math.round(total*255)===0)continue;for(let j=0;j<3;j++)out[k+j]=(from[k+j]*a+to[k+j]*b)/total;out[k+3]=Math.round(total*255);}
 return out;
}
export function renderLightning(mode,w,h,{time=0,seed=1,a,b,guide,mask}={}){
 const n=size(w,h);if(!extraModes.F10.includes(mode)||!Number.isFinite(time)||!Number.isFinite(seed)||!point(a)||!point(b))throw RangeError('lightning input');
 if(mode==='cloud')maskOK(mask,n);if(mode==='wire'&&(!Array.isArray(guide)||guide.length<2||guide.length>256||!guide.every(point)))throw RangeError('wire path required');
 const out=new Uint8ClampedArray(n*4),q=lightning(mode,time,a,b,guide,seed);
 for(const path of q.paths)for(let i=1;i<path.length;i++){const [x,y]=path[i-1],[X,Y]=path[i],steps=Math.max(1,Math.ceil(Math.hypot((X-x)*w,(Y-y)*h)));for(let j=0;j<=steps;j++){const px=Math.round((x+(X-x)*j/steps)*(w-1)),py=Math.round((y+(Y-y)*j/steps)*(h-1));for(let oy=-2;oy<=2;oy++)for(let ox=-2;ox<=2;ox++){const ix=px+ox,iy=py+oy;if(ix<0||iy<0||ix>=w||iy>=h)continue;const k=(iy*w+ix)*4,opacity=Math.round(255*sat(q.flash*(mode==='cloud'?sat(mask[iy*w+ix]):1)*Math.exp(-(ox*ox+oy*oy)*.75)));if(opacity<=out[k+3])continue;out[k]=ox===0&&oy===0?245:95;out[k+1]=ox===0&&oy===0?250:160;out[k+2]=255;out[k+3]=opacity;}}}
 return out;
}
