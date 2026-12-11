// Original SONOMOTION digital reference kit: real RGBA/depth input; no runtime imports.
export const digitalModes=Object.freeze(['voxel','pointCloud','pixelFlow','hologram','scanlines','glitch','mosaic','contour','streak','trail','afterimage']);
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),wrap=(v,n)=>((v%n)+n)%n;
function inputs(frame,w,h){if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||w*h>4194304||!(frame instanceof Uint8ClampedArray)||frame.length!==w*h*4)throw RangeError('RGBA dimensions');}
function clock(t){if(!Number.isFinite(t)||t<0||t>1e6)throw RangeError('absolute time');}
function mixPixel(out,i,frame,j,previous,k,weight){
 const a=frame[j+3]/255,b=previous[k+3]/255*weight*(1-a),sum=a+b;
 if(sum>0){for(let c=0;c<3;c++)out[i+c]=(frame[j+c]*a+previous[k+c]*b)/sum;out[i+3]=sum*255;}
 if(!out[i+3])out.fill(0,i,i+4);
}
export function digitalFrame(mode,frame,w,h,t,{previous,block=8,seed=0}={}){
 inputs(frame,w,h);clock(t);if(!digitalModes.includes(mode)||mode==='voxel'||mode==='pointCloud'||!Number.isSafeInteger(block)||block<1||block>64||!Number.isSafeInteger(seed)||Math.abs(seed)>1e6)throw RangeError('digital options');
 if(mode==='trail'||mode==='afterimage')inputs(previous,w,h);
 const out=new Uint8ClampedArray(frame.length),at=(x,y)=>4*(clamp(y,0,h-1)*w+clamp(x,0,w-1)),phase=Math.floor(t*12),shift=Math.floor(t*w*.12),tint=[.35,.9,1];
 const lum=i=>(.2126*frame[i]+.7152*frame[i+1]+.0722*frame[i+2])*frame[i+3]/255;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=4*(y*w+x);let j=i,brightness=1;
  switch(mode){
   case 'pixelFlow':j=at(wrap(x-shift,w),y);break;
   case 'hologram':j=at(x+Math.round(Math.sin(y*.8+t*5)*Math.min(3,w/100)),y);brightness=.4+.6*Math.sin(y*.9-t*8)**2;break;
   case 'scanlines':brightness=y%2?1:.4;break;
   case 'glitch':{const z=Math.sin(y*127.1+phase*311.7+seed)*43758.5453,r=z-Math.floor(z);if(r>.84)j=at(wrap(x+Math.round(w*.09*Math.sin(phase)),w),y);break;}
   case 'mosaic':{const bx=Math.floor(x/block)*block,by=Math.floor(y/block)*block;j=at(bx+Math.floor(Math.min(block,w-bx)/2),by+Math.floor(Math.min(block,h-by)/2));}break;
   case 'contour':{const l=at(x-1,y),r=at(x+1,y),u=at(x,y-1),d=at(x,y+1);const a=Math.max(Math.abs(lum(l)-lum(r)),Math.abs(lum(u)-lum(d)),Math.abs(frame[l+3]-frame[r+3]),Math.abs(frame[u+3]-frame[d+3]));out[i+3]=a*(.55+.45*Math.sin(t*3+(x+y)*.1)**2);if(out[i+3])out[i]=out[i+1]=out[i+2]=255;continue;}
   case 'streak':brightness=.5+.5*Math.exp(-Math.abs(wrap((x+.5)/w-t*.3,1)-.5)*35);break;
   case 'trail':{const px=x-Math.max(1,Math.round(w*.025));if(px>=0)mixPixel(out,i,frame,i,previous,at(px,y),.82);else if(frame[i+3])out.set(frame.subarray(i,i+4),i);continue;}
   case 'afterimage':mixPixel(out,i,frame,i,previous,i,.7);continue;
  }
  const alpha=frame[j+3];if(!alpha)continue;out[i+3]=alpha;
  for(let c=0;c<3;c++)out[i+c]=frame[j+c]*brightness*(mode==='hologram'?tint[c]:1);
 }
 return out;
}
// Sample actual source pixels and depth. Voxel mode quantizes their z to 8 levels;
// this is a surface sample, not a volumetric reconstruction or physics solver.
export function digitalPoints(mode,frame,w,h,depth,step=4){
 inputs(frame,w,h);if(!['voxel','pointCloud'].includes(mode)||!(depth instanceof Float32Array)||depth.length!==w*h||!Number.isSafeInteger(step)||step<1||step>64||Math.ceil(w/step)*Math.ceil(h/step)>262144)throw RangeError('point inputs');
 for(const z of depth)if(!Number.isFinite(z)||z<0||z>1)throw RangeError('depth range');
 const positions=[],colors=[];
 for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){
  const j=y*w+x,i=j*4;if(!frame[i+3])continue;
  const z=depth[j];positions.push((x+.5)/w,(y+.5)/h,mode==='voxel'?(Math.min(7,Math.floor(z*8))+.5)/8:z);
  colors.push(frame[i],frame[i+1],frame[i+2],frame[i+3]);
 }
 return {positions:Float32Array.from(positions),colors:Uint8ClampedArray.from(colors)};
}
