// Original standalone visual references; no runtime imports or third-party assets.
import {ember,dust,ice,glowSample,treeBranches,lorenz,spiro,reactionStep,mathematical,flexible,softMaterial} from './animation-and-materials.mjs';
export const materialModes={
 F08:['coal','veins','edge','sparks','ash','shimmer'],F15:['beam','foot','road','vortex','drift','deposit'],F22:['frost','crystal','crack','chips','melt','drip'],F27:['sun','blinds','halo','rim','diffuse','outline'],F35:['tree','attractor','spiro','moire','kaleido','reaction','contour'],F43:['hair','beard','fur','feather','sleeve','hem','scarf'],F48:['skin','velvet','wool','silk','fur','bark','moss','soil']
};
const C=x=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0)),F=x=>x-Math.floor(x),T=2*Math.PI;
function raster(w,h){
 if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||w*h>262144)throw RangeError('raster size');
 const out=new Uint8ClampedArray(w*h*4),u=Math.min(w,h);
 const pixel=(x,y,col,a=1)=>{if(x<0||x>=w||y<0||y>=h||!(a>0))return;const k=4*(y*w+x),sa=C(a),da=out[k+3]/255,oa=sa+da*(1-sa);if(255*oa<=.5)return;for(let j=0;j<3;j++)out[k+j]=(col[j]*sa+out[k+j]*da*(1-sa))/oa;out[k+3]=255*oa;};
 const disc=(x,y,r,col,a=1)=>{const px=x*(w-1),py=y*(h-1),rr=Math.max(.8,r*u);for(let j=Math.max(0,Math.floor(py-rr));j<=Math.min(h-1,Math.ceil(py+rr));j++)for(let i=Math.max(0,Math.floor(px-rr));i<=Math.min(w-1,Math.ceil(px+rr));i++){const d=Math.hypot(i-px,j-py)/rr;if(d<=1)pixel(i,j,col,a*(1-d*.65));}};
 const line=(a,b,col,alpha=1,r=.003)=>{const n=Math.max(1,Math.min(2048,Math.ceil(Math.hypot((b[0]-a[0])*w,(b[1]-a[1])*h))));for(let i=0;i<=n;i++)disc(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,r,col,alpha);};
 const curve=(fn,col,a=1,r=.003,n=64)=>{let p=fn(0);for(let i=1;i<=n;i++){const q=fn(i/n);line(p,q,col,a,r);p=q;}};
 return {out,pixel,disc,line,curve};
}
const warm=[255,135,45],ash=[155,160,167],sand=[204,174,128],cold=[175,222,255],white=[240,247,255],blue=[70,185,255];
const frame=(a,n)=>a instanceof Uint8ClampedArray&&a.length===4*n;
const maskOk=(a,n)=>ArrayBuffer.isView(a)&&typeof a.every==='function'&&a.length===n&&a.every(x=>Number.isFinite(x)&&x>=0&&x<=1);
export function renderMaterial(group,mode,w,h,{time=1,seed=0,turn=.5,rgba,mask,edge,light=.7}={}){
 if(!materialModes[group]?.includes(mode)||![time,seed,turn,light].every(Number.isFinite)||Math.abs(time)>1e6||Math.abs(seed)>1e9)throw RangeError('material inputs');
 const {out,pixel,disc,line,curve}=raster(w,h),n=w*h,dx=Math.max(1,w-1),dy=Math.max(1,h-1),t=Math.max(0,time);
 const each=fn=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)fn(x,y,x/dx,y/dy);};
 if(group==='F08'){
  if(mode==='shimmer'){if(!frame(rgba,n))throw RangeError('source frame required');each((x,y,X,Y)=>{const [a,b]=ember(mode,X,Y,t,seed),i=(Math.round(C(b)*(h-1))*w+Math.round(C(a)*(w-1)))*4,k=(y*w+x)*4;if(rgba[i+3])for(let j=0;j<4;j++)out[k+j]=rgba[i+j];});}
  else if(mode==='sparks'||mode==='ash'){for(let i=0;i<72;i++){const [x,y,a]=ember(mode,.2+.6*F(i*.618),mode==='sparks'?.8:.18,t,seed+i);disc(x,y,mode==='ash'?.007:.005,mode==='ash'?ash:warm,a);}}
  else each((x,y,X,Y)=>{const q=ember(mode,X,Y,t,seed);pixel(x,y,mode==='coal'?[255,65+130*C(q.heat),28]:warm,q.glow??q.heat);});
 }else if(group==='F15'){
  for(let i=0;i<128;i++){const q=dust(mode,t,F(i*.61803398875),seed+i);disc(q.x,q.y,mode==='deposit'?.012:mode==='beam'?.004:.009,sand,C(q.alpha));}
 }else if(group==='F22'){
  if(mode==='crystal'){const p=C(t/5);for(let j=0;j<6;j++){const a=j*T/6,point=(r,b=a)=>[.5+r*Math.cos(b),.5+r*Math.sin(b)],end=ice(mode,...point(.45),t,seed);line([.5,.5],end.slice(0,2),cold,p,.008);for(let k=1;k<=4;k++){const r=.09*k*p;for(const side of [-1,1])line(point(r),[.5+r*Math.cos(a)+.07*p*Math.cos(a+side*.9),.5+r*Math.sin(a)+.07*p*Math.sin(a+side*.9)],cold,p,.004);}}}
  else if(mode==='chips'||mode==='drip'){for(let i=0;i<52;i++){const [x,y,a]=ice(mode,.2+.6*F(i*.618),.2+.18*F(i*.414),t,seed+i);disc(x,y,mode==='chips'?.012:.008,cold,a);}}
  else each((x,y,X,Y)=>{const q=ice(mode,X,Y,t,seed);pixel(x,y,cold,mode==='melt'?C(q.alpha*.55+q.edge*.45):q.alpha);});
 }else if(group==='F27'){
  if((mode==='rim'||mode==='outline')&&(!maskOk(mask,n)||!maskOk(edge,n)))throw RangeError('silhouette and edge masks required');
  each((x,y,X,Y)=>{const i=y*w+x;pixel(x,y,white,C(glowSample(mode,X,Y,t,mask?.[i]??0,edge?.[i]??0))*C(light));});
 }else if(group==='F35'){
  if(mode==='tree'){for(const [a,b] of treeBranches(7,.35,seed))line([.5+a[0],.94-a[1]],[.5+b[0],.94-b[1]],blue,.9);}
  else if(mode==='spiro'){curve(u=>{const p=spiro(u*T*23+t*.4);return [.5+.48*p[0],.5+.48*p[1]];},blue,.8,.003,768);}
  else if(mode==='attractor'){let p=[.1,.2,.3];for(let i=0;i<4800;i++){const q=lorenz(p);if(i>400)line([.5+p[0]/58,.95-p[2]/56],[.5+q[0]/58,.95-q[2]/56],blue,.35,.002);p=q;}}
  else if(mode==='reaction'){const size=40,a=new Float64Array(size*size).fill(1),b=new Float64Array(size*size);for(let y=16;y<24;y++)for(let x=16;x<24;x++){a[y*size+x]=.5;b[y*size+x]=.8;}let A=a,B=b;for(let i=0;i<Math.min(180,Math.round(t*30)+20);i++)[A,B]=reactionStep(A,B,size,size);each((x,y,X,Y)=>{const z=B[Math.round(Y*(size-1))*size+Math.round(X*(size-1))];pixel(x,y,blue,C(z*4));});}
  else each((x,y,X,Y)=>pixel(x,y,blue,mathematical(mode,X-.5,Y-.5,t)));
 }else if(group==='F43'){
  if(mode==='feather'){for(let j=0;j<21;j++){const q=flexible(mode,t,j/20,C(turn)),a=q.angle;line([.5,.86],[.5+q.length*.55*Math.sin(a),.86-q.length*.55*Math.cos(a)],cold,.85,.007);}}
  else{const count=mode==='scarf'?9:mode==='hair'||mode==='fur'?28:16;for(let i=0;i<count;i++){const shift=(i/(count-1)-.5)*(mode==='scarf'?.12:.44);curve(u=>{const q=flexible(mode,t+i*.041,u,C(turn));return mode==='scarf'?[.12+q[0]*.74,.42+shift+q[1]]:[.5+shift+q[0],.17+.66*q[1]];},mode==='hair'||mode==='beard'||mode==='fur'?sand:cold,.85,.005);}}
 }else{
  // A local height-derived normal and simple diffuse/specular/sheen approximation.
  each((x,y,X,Y)=>{const q=softMaterial(mode,X,Y,seed),nx=(softMaterial(mode,Math.min(1,X+.005),Y,seed).height-q.height)/.005,ny=(softMaterial(mode,X,Math.min(1,Y+.005),seed).height-q.height)/.005,normal=1/Math.hypot(nx,ny,1),lambert=C((1-.35*nx-.25*ny)*normal),spec=Math.pow(C(normal),2+30*(1-q.roughness))*(1-q.roughness)*C(light),sheen=q.sheen*Math.pow(1-normal,.5)*.3,base=.25+.65*lambert*C(light)+.12*q.subsurface;pixel(x,y,q.color.map(v=>255*C(v*base+spec*.25+sheen)),1);});
 }
 return out;
}
