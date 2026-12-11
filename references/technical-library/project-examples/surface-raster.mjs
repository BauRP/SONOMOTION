// Original SONOMOTION standalone reference renderer; no runtime or third-party dependencies.
import {underwater,materialSample,optics} from './physical-motion.mjs';
export const surfaceModes={F21:['bubbles','suspension','sunrays','caustics','kelp','distortion'],F46:['steel','aluminum','copper','rust','obsidian','stone','crystal'],F50:['color','normal','height','roughness','metalness','alpha','emissive'],F59:['focus','bokeh','motion','exposure','flare','fisheye']};
const clip=x=>Math.max(0,Math.min(1,x)),dims=(w,h)=>{if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||w*h>262144)throw RangeError('raster dimensions');},vector=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite);
const frameOk=(v,n)=>v instanceof Uint8ClampedArray&&v.length===n*4;
const fieldOk=(v,n,min=0,max=1)=>v instanceof Float32Array&&v.length===n&&v.every(x=>Number.isFinite(x)&&x>=min&&x<=max);
function put(out,i,rgb,a=1){const k=4*i,alpha=Math.round(255*clip(a));if(!alpha){out.fill(0,k,k+4);return;}out[k]=rgb[0];out[k+1]=rgb[1];out[k+2]=rgb[2];out[k+3]=alpha;}
export function materialMaps(w,h,{material='steel',z=0,opacity,emission}={}){
 dims(w,h);const n=w*h;
 if(!surfaceModes.F46.includes(material)||!Number.isFinite(z)||Math.abs(z)>1000||opacity!==undefined&&!fieldOk(opacity,n)||emission!==undefined&&!fieldOk(emission,n))throw RangeError('material inputs');
 const maps=Object.fromEntries(surfaceModes.F50.map(k=>[k,new Uint8ClampedArray(n*4)])),height=new Float64Array(n);
 const gray=(k,i,x)=>put(maps[k],i,[255*x,255*x,255*x]);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x,q=materialSample(material,x/Math.max(1,w-1),y/Math.max(1,h-1),z),rgb=q.color.map(v=>255*clip(v));height[i]=q.height;
  put(maps.color,i,rgb);gray('height',i,clip(q.height/.04));gray('roughness',i,q.roughness);gray('metalness',i,q.metalness);gray('alpha',i,opacity?.[i]??1);put(maps.emissive,i,rgb.map(v=>v*(emission?.[i]??0)));
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x,x0=Math.max(0,x-1),x1=Math.min(w-1,x+1),y0=Math.max(0,y-1),y1=Math.min(h-1,y+1),dx=(height[y*w+x1]-height[y*w+x0])*Math.max(1,w-1)/Math.max(1,x1-x0),dy=(height[y1*w+x]-height[y0*w+x])*Math.max(1,h-1)/Math.max(1,y1-y0),len=Math.hypot(dx,dy,1);
  put(maps.normal,i,[127.5*(1-dx/len),127.5*(1-dy/len),127.5*(1+1/len)]);
 }
 return maps;
}
export function renderSurface(group,mode,w,h,{time=1,seed=1,z=0,rgba,depth,velocity=[0,0],light=[.7,.3],opacity,emission,material='steel'}={}){
 dims(w,h);if(!surfaceModes[group]?.includes(mode)||!Number.isFinite(time)||Math.abs(time)>1e6||!Number.isFinite(seed)||Math.abs(seed)>1e9||!Number.isFinite(z)||Math.abs(z)>1000)throw RangeError('surface inputs');
 const t=Math.max(0,time),n=w*h,out=new Uint8ClampedArray(n*4),dx=Math.max(1,w-1),dy=Math.max(1,h-1),u=Math.min(w,h);
 if(group==='F50')return materialMaps(w,h,{material,z,opacity,emission})[mode];
 const source=group==='F59'||mode==='distortion';if(source&&!frameOk(rgba,n))throw RangeError('actual source frame required');
 if(group==='F59'&&(!vector(velocity,2)||velocity.some(x=>Math.abs(x)>4)||!vector(light,2)||light.some(x=>x<0||x>1)))throw RangeError('optical vectors');
 if(group==='F59'&&['focus','bokeh'].includes(mode)&&!fieldOk(depth,n,Math.fround(.01),100))throw RangeError('actual positive depth field required');
 const read=(x,y)=>4*(Math.round(clip(y)*(h-1))*w+Math.round(clip(x)*(w-1))),sample=(i,x,y)=>{const k=read(x,y);put(out,i,[rgba[k],rgba[k+1],rgba[k+2]],rgba[k+3]/255);};
 const each=fn=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)fn(y*w+x,x/dx,y/dy);};
 const dot=(x,y,r,col,a=1)=>{const px=x*(w-1),py=y*(h-1),rr=Math.max(.8,r*u);for(let j=Math.max(0,Math.floor(py-rr));j<=Math.min(h-1,Math.ceil(py+rr));j++)for(let i=Math.max(0,Math.floor(px-rr));i<=Math.min(w-1,Math.ceil(px+rr));i++){const q=Math.hypot(i-px,j-py)/rr;if(q<=1){const k=j*w+i,v=a*(1-q*.5);if(Math.round(255*clip(v))>=out[k*4+3])put(out,k,col,v);}}};
 const line=(x,y,X,Y,col,a=1,r=.006)=>{const steps=Math.max(1,Math.min(2048,Math.ceil(Math.hypot((X-x)*w,(Y-y)*h))));for(let j=0;j<=steps;j++)dot(x+(X-x)*j/steps,y+(Y-y)*j/steps,r,col,a);};
 if(group==='F21'){
  if(mode==='bubbles'||mode==='suspension'){for(let j=0;j<80;j++){const x=mode==='bubbles'?.25+.5*(j%5)/4:(j*.6180339)%1,y=mode==='bubbles'?1:(j*.41421356)%1,q=underwater(mode,x,y,t,seed+j);dot(q.x,q.y,q.radius??.004,[173,224,255],q.alpha);}}
  else if(mode==='kelp'){for(let j=0;j<9;j++){const x=.1+.1*j;let old=[x,1];for(let k=1;k<=32;k++){const v=k/32,q=underwater(mode,x,v,t,seed+j),p=[q.x,1-v*(.25+.055*j)];line(...old,...p,[34,154,104],.9,.012*(1-v)+.003);old=p;}}}
  else if(mode==='distortion')each((i,x,y)=>{const q=underwater(mode,x,y,t,seed);sample(i,q.x,q.y);});
  else each((i,x,y)=>{const q=underwater(mode,mode==='sunrays'?x+.018*Math.sin(t*.7):x,y,t,seed);put(out,i,[120,205,255],q.intensity);});
 }else if(group==='F46'){
  each((i,x,y)=>{const q=materialSample(mode,x,y,z),a=materialSample(mode,Math.min(1,x+.005),y,z),b=materialSample(mode,x,Math.min(1,y+.005),z),nx=(a.height-q.height)/.005,ny=(b.height-q.height)/.005,len=Math.hypot(nx,ny,1),v=clip((1-.35*nx-.2*ny)/len),highlight=Math.exp(-Math.pow((x-.45-y*.25)*9,2))*(1-q.roughness)*(.2+.8*q.metalness);put(out,i,q.color.map(c=>255*clip(c*(.25+.75*v)+highlight*.4)));});
 }else{
  each((i,x,y)=>{
   if(mode==='fisheye'){sample(i,...optics(mode,{x,y}));return;}
   if(mode==='flare'){const k=i*4;let glow=0;for(const [X,Y,a] of optics(mode,{light}))glow+=a*Math.exp(-Math.pow(Math.hypot(x-X,y-Y)*15,2));put(out,i,[rgba[k]+glow*255,rgba[k+1]+glow*170,rgba[k+2]+glow*90],rgba[k+3]/255);return;}
   let taps;if(mode==='focus'){const q=optics(mode,{x,y,depth:depth[i],t:Math.min(1,t)}),r=q.blur;taps=[[x,y,1],[x-r,y,1],[x+r,y,1],[x,y-r,1],[x,y+r,1]];}else taps=optics(mode,{x,y,depth:depth?.[i]??1,t,velocity});
   let total=0,a=0,r=0,g=0,b=0;for(const [X,Y,weight] of taps){const k=read(X,Y),q=weight*rgba[k+3]/255;total+=weight;a+=q;r+=q*rgba[k];g+=q*rgba[k+1];b+=q*rgba[k+2];}if(a>0)put(out,i,[r/a,g/a,b/a],a/total);
  });
 }
 return out;
}
