import assert from 'node:assert/strict';
import {renderSurface,materialMaps,surfaceModes} from './surface-raster.mjs';
import {materialSample,optics} from './physical-motion.mjs';
let count=0;const ok=(v,m)=>{assert(v,m);count++},same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]),C=x=>Math.max(0,Math.min(1,x));
const byte=x=>new Uint8ClampedArray([x])[0];
const checkPixel=(a,i,rgb,alpha=1)=>{const k=i*4,A=Math.round(255*C(alpha));for(let j=0;j<3;j++)ok(a[k+j]===(A?byte(rgb[j]):0),'RGB '+i+' '+j);ok(a[k+3]===A,'alpha '+i);};
for(const [w,h] of [[48,27],[27,48],[32,32],[32,40],[1,1],[1,17],[17,1]]){
 const n=w*h,dx=Math.max(1,w-1),dy=Math.max(1,h-1),mask=Float32Array.from({length:n},(_,i)=>(i%7)/6),emission=mask.map(x=>1-x);
 for(const material of surfaceModes.F46)for(const z of [0,.37]){
  const opts={material,z,opacity:mask,emission},maps=materialMaps(w,h,opts),shade=renderSurface('F46',material,w,h,{z}),grid=Array.from({length:n},(_,i)=>materialSample(material,i%w/dx,Math.floor(i/w)/dy,z));
  for(let i=0;i<n;i++){
   const x=i%w,y=Math.floor(i/w),q=grid[i],u=x/dx,v=y/dy,x0=Math.max(0,x-1),x1=Math.min(w-1,x+1),y0=Math.max(0,y-1),y1=Math.min(h-1,y+1),hx=(grid[y*w+x1].height-grid[y*w+x0].height)*dx/Math.max(1,x1-x0),hy=(grid[y1*w+x].height-grid[y0*w+x].height)*dy/Math.max(1,y1-y0),len=Math.hypot(hx,hy,1);
   checkPixel(maps.color,i,q.color.map(c=>255*C(c)));for(const [k,val] of [['height',C(q.height/.04)],['roughness',q.roughness],['metalness',q.metalness],['alpha',mask[i]]])checkPixel(maps[k],i,[255*val,255*val,255*val]);
   checkPixel(maps.emissive,i,q.color.map(c=>255*C(c)*emission[i]));checkPixel(maps.normal,i,[127.5*(1-hx/len),127.5*(1-hy/len),127.5*(1+1/len)]);
   const nx=(materialSample(material,Math.min(1,u+.005),v,z).height-q.height)/.005,ny=(materialSample(material,u,Math.min(1,v+.005),z).height-q.height)/.005,lit=C((1-.35*nx-.2*ny)/Math.hypot(nx,ny,1)),glow=Math.exp(-Math.pow((u-.45-v*.25)*9,2))*(1-q.roughness)*(.2+.8*q.metalness);
   checkPixel(shade,i,q.color.map(c=>255*C(c*(.25+.75*lit)+glow*.4)));
  }
  for(const k of surfaceModes.F50){ok(same(maps[k],renderSurface('F50',k,w,h,opts)),'single map equivalence');ok(maps[k]!==maps.color||k==='color','map ownership');}
 }
 const rgba=Uint8ClampedArray.from({length:n*4},(_,i)=>i%4===3?[0,1,64,128,255][Math.floor(i/4)%5]:(i*43)%256),depth=Float32Array.from({length:n},(_,i)=>[.01,.5,2,8,100][i%5]),snapshot=rgba.slice(),ds=depth.slice();
 const at=(x,y)=>4*(Math.round(C(y)*(h-1))*w+Math.round(C(x)*(w-1)));
 for(const mode of surfaceModes.F59)for(const time of [0,.4,1,3])for(const velocity of [[0,0],[1.3,-.8],[-4,4]]){
  const light=[.18,.74],a=renderSurface('F59',mode,w,h,{rgba,depth,time,velocity,light});
  for(let i=0;i<n;i++){
   const x=i%w/dx,y=Math.floor(i/w)/dy,k=i*4;
   if(mode==='fisheye'){const j=at(...optics(mode,{x,y}));checkPixel(a,i,[rgba[j],rgba[j+1],rgba[j+2]],rgba[j+3]/255);continue;}
   if(mode==='flare'){let g=0;for(const [X,Y,A] of optics(mode,{light}))g+=A*Math.exp(-Math.pow(Math.hypot(x-X,y-Y)*15,2));checkPixel(a,i,[rgba[k]+g*255,rgba[k+1]+g*170,rgba[k+2]+g*90],rgba[k+3]/255);continue;}
   let taps;if(mode==='focus'){const r=optics(mode,{x,y,depth:depth[i],t:Math.min(1,time)}).blur;taps=[[x,y,1],[x-r,y,1],[x+r,y,1],[x,y-r,1],[x,y+r,1]];}else taps=optics(mode,{x,y,depth:depth[i],t:time,velocity});
   let total=0,alpha=0,r=0,g=0,b=0;for(const [X,Y,weight] of taps){const j=at(X,Y),a=weight*rgba[j+3]/255;total+=weight;alpha+=a;r+=a*rgba[j];g+=a*rgba[j+1];b+=a*rgba[j+2];}
   checkPixel(a,i,alpha?[r/alpha,g/alpha,b/alpha]:[0,0,0],alpha/total);
  }
 }
 ok(same(rgba,snapshot)&&same(depth,ds),'input ownership');
}
for(const bad of [0,.009,100.01,NaN,Infinity]){let failed=false;try{renderSurface('F59','focus',1,1,{rgba:new Uint8ClampedArray(4),depth:new Float32Array([bad])});}catch(e){failed=e instanceof RangeError;}ok(failed,'invalid depth');}
console.log('Surface acceptance: '+count+' assertions PASS');
