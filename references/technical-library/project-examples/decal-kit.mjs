// Standalone surface decal masks driven by real surface/contact data.
export const markModes=Object.freeze(['scratch','fingerprint','dust','peel','drip','crack','shoe','wet']);
const clamp=x=>Math.max(0,Math.min(1,x)),valid=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
const point=p=>Array.isArray(p)&&p.length===2&&Array.from(p).every(v=>valid(v,-2,3));
function distance(x,y,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],u=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1));return Math.hypot(x-a[0]-u*dx,y-a[1]-u*dy);}
function random(x,y,seed){let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1274126177);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;}
export function surfaceDecal(mode,width,height,{surface,contact,points=[[.15,.2],[.8,.75]],center=[.5,.5],radius=.3,thickness=.015,time=0,strength=1,seed=0}={}){
 const size=width*height;if(!markModes.includes(mode)||!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||size>4194304||!(surface instanceof Float32Array)||surface.length!==size||!(contact instanceof Uint8ClampedArray)||contact.length!==size||!surface.every(v=>valid(v,0,1))||!Array.isArray(points)||points.length<2||points.length>64||!Array.from(points).every(point)||!point(center)||!valid(radius,.001,2)||!valid(thickness,.001,1)||!valid(time,0,1e6)||!valid(strength,0,1)||!Number.isSafeInteger(seed)||Math.abs(seed)>1e6)throw RangeError('surface decal');
 const out=new Uint8ClampedArray(size),roughness=new Float32Array(size),heightDelta=new Float32Array(size);
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){const k=j*width+i,x=(i+.5)/width,y=(j+.5)/height,r=Math.hypot(x-center[0],y-center[1]),mask=contact[k]/255,depth=surface[k],noise=random(i,j,seed);let a=0,h=0,rough=0;
  if(mode==='scratch'||mode==='crack'){let d=Infinity;for(let n=1;n<points.length;n++)d=Math.min(d,distance(x,y,points[n-1],points[n]));a=clamp(1-d/thickness);h=-a*(mode==='crack'?.05:.012);rough=a*.7;}
  if(mode==='fingerprint'){const envelope=clamp(1-r/radius);a=envelope*(.5+.5*Math.cos(r*130+Math.atan2(y-center[1],x-center[0])*2))**5;rough=a*.15;}
  if(mode==='dust'){a=(1-depth)**2*(.4+.6*noise);rough=a*.8;h=a*.008;}
  if(mode==='peel'){a=clamp((.5-depth+.08*noise)*3)*clamp(1-r/radius);h=-a*.025;rough=a*.65;}
  if(mode==='drip'){const age=clamp((time-(y-center[1]))*8);a=y>=center[1]?Math.exp(-((x-center[0]-.015*Math.sin(y*16))**2)/(thickness*thickness))*age:0;rough=-a*.45;}
  if(mode==='shoe'){a=mask*(.25+.75*(Math.floor(y*40)%2===0?1:0));h=-a*.007;rough=a*.5;}
  if(mode==='wet'){a=mask*Math.exp(-time*.5);rough=-a*.65;}
  const f=strength*(mode==='shoe'||mode==='wet'?1:mask);out[k]=255*a*f;heightDelta[k]=h*f;roughness[k]=rough*f;
 }return {alpha:out,heightDelta,roughnessDelta:roughness};
}
