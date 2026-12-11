// Original standalone reference graphics; no third-party dependencies, assets or audio.
import {shape,glass,city} from './scene-geometry.mjs';
import {lightGeometry,morphGeometry,backgroundPose} from './environment-geometry.mjs';
export const visualModes={F25:['neon','led','bulb','sign','headlights','beacon','window'],F32:['portrait','break','letters','morph','edge'],F34:['polyhedron','rings','torus','stairs','voronoi','hex','cloud'],F47:['window','frosted','stained','condensed','scratched','resin'],F53:['wet','windows','traffic','cars','indicator','wheel','wiper','tunnel'],F57:['city','mountains','clouds','window','panorama']};
const T=Math.PI*2,C=x=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0)),F=x=>x-Math.floor(x),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const blue=[65,190,250],white=[235,245,255],gold=[255,185,75],pink=[245,100,180];
function raster(w,h){if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||w*h>262144)throw RangeError('raster size');const out=new Uint8ClampedArray(w*h*4);
 const pixel=(x,y,col,a=1)=>{if(x<0||x>=w||y<0||y>=h||!(a>0))return;const k=(y*w+x)*4,sa=C(a),da=out[k+3]/255,oa=sa+da*(1-sa);if(Math.round(255*oa)===0)return;for(let j=0;j<3;j++)out[k+j]=(col[j]*sa+out[k+j]*da*(1-sa))/oa;out[k+3]=255*oa;};
 const disc=(x,y,r,col,a=1)=>{const px=x*(w-1),py=y*(h-1),pr=Math.max(.8,r*Math.min(w,h));for(let j=Math.max(0,Math.floor(py-pr));j<=Math.min(h-1,Math.ceil(py+pr));j++)for(let i=Math.max(0,Math.floor(px-pr));i<=Math.min(w-1,Math.ceil(px+pr));i++){const d=Math.hypot(i-px,j-py)/pr;if(d<=1)pixel(i,j,col,a*(1-d*.5));}};
 const line=(a,b,col,alpha=1,r=.004)=>{const n=Math.max(1,Math.min(2048,Math.ceil(Math.hypot((b[0]-a[0])*w,(b[1]-a[1])*h))));for(let i=0;i<=n;i++)disc(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,r,col,alpha);};
 const curve=(fn,col,a=1,r=.004,n=64)=>{let p=fn(0);for(let i=1;i<=n;i++){const q=fn(i/n);line(p,q,col,a,r);p=q;}};
 const rect=(x,y,X,Y,col,a=1)=>{for(let j=Math.max(0,Math.ceil(y*(h-1)));j<=Math.min(h-1,Math.floor(Y*(h-1)));j++)for(let i=Math.max(0,Math.ceil(x*(w-1)));i<=Math.min(w-1,Math.floor(X*(w-1)));i++)pixel(i,j,col,a);};
 const ring=(x,y,r,col,a=1)=>curve(u=>[x+r*Math.cos(T*u),y+r*Math.sin(T*u)],col,a);
 return {out,pixel,disc,line,curve,rect,ring};
}
const isFrame=(a,n)=>a instanceof Uint8ClampedArray&&a.length===4*n;
const points=a=>Array.isArray(a)&&a.length>0&&a.length<=2048&&a.every(p=>Array.isArray(p)&&p.length===2&&p.every(x=>Number.isFinite(x)&&x>=0&&x<=1));
const project=([x,y,z])=>[.5+.29*(x+.35*z),.5-.29*(y-.25*z)];
export function renderVisual(group,mode,w,h,{time=0,seed=0,progress=0,from,to,rgba,reflection,mask,angle=.3,depth=1,heading=0}={}){
 if(!visualModes[group]?.includes(mode)||![time,seed,progress,angle,depth,heading].every(Number.isFinite)||depth<=0)throw RangeError('visual inputs');
 const {out,pixel,disc,line,curve,rect,ring}=raster(w,h),n=w*h;
 if(group==='F25'){
  const q=lightGeometry(mode,time),col=q.color.map(v=>v*255);
  if(mode==='neon')for(const [x,y,X,Y] of q.segments){line([.15+.7*x,.5+y],[.15+.7*X,.5+Y],col,q.glow*.25,.04);line([.15+.7*x,.5+y],[.15+.7*X,.5+Y],col,q.glow,.009);}
  else if(mode==='led')for(const [x,y,a] of q.points)disc(.08+.84*x,.5+y,.018,col,a);
  else if(mode==='bulb'){for(let i=4;i>0;i--)disc(.5,.5,q.radius*i,col,q.glow*.12);disc(.5,.5,q.radius,col,q.glow);}
  else if(mode==='sign'){rect(.22,.25,.78,.75,col,q.glow*.18);for(const [a,b] of [[[.22,.25],[.78,.25]],[[.78,.25],[.78,.75]],[[.78,.75],[.22,.75]],[[.22,.75],[.22,.25]]])line(a,b,col,q.glow,.012);}
  else if(q.cones)for(const p of q.cones){const x=.5+p.origin[0],y=.65+p.origin[1];for(let i=0;i<=24;i++){const a=p.angle+p.spread*(i/12-1);line([x,y],[x+.48*Math.cos(a),y+.48*Math.sin(a)],col,q.glow*.18,.01);}disc(x,y,.025,col,q.glow);}
  else{const a=q.polygon.map(([x,y])=>[.5+.7*x,.15+.8*y]);for(let i=0;i<4;i++)line(a[i],a[(i+1)%4],col,q.glow,.02);for(let i=0;i<24;i++){const u=i/23;line([a[0][0]+(a[1][0]-a[0][0])*u,a[0][1]],[a[3][0]+(a[2][0]-a[3][0])*u,a[3][1]],col,q.glow*.12,.008);}}
 }else if(group==='F32'){
  if(!points(from)||(['portrait','letters','morph'].includes(mode)&&(!points(to)||to.length!==from.length)))throw RangeError('paired real geometry required');
  for(const p of morphGeometry(mode,from,to??[],C(progress)))disc(p.x,p.y,.012,blue,p.alpha);
 }else if(group==='F34'){
  if(mode==='polyhedron')for(let i=0;i<6;i++){const p=shape(mode,time,(i+.5)/6);line(project(p[0]),project(p[1]),blue);}
  else if(mode==='rings'||mode==='torus')for(let j=0;j<12;j++)curve(u=>project(shape(mode,time,u,j/12)),j%2?blue:pink,.8);
  else if(mode==='stairs'){let prev=null;for(let j=0;j<24;j++){const p=project(shape(mode,time,(j+.5)/24));line([p[0]-.05,p[1]],[p[0]+.05,p[1]],gold,1,.009);if(prev)line(prev,p,blue,.7);prev=p;}}
  else if(mode==='cloud')for(let j=0;j<180;j++){const u=F(j*.61803398875+time*.05),v=(j+.5)/180;disc(...project(shape(mode,time,u,v)),.006,white,.8);}
  else if(mode==='hex')for(let j=0;j<36;j++){const p=Array.from({length:6},(_,i)=>{const [x,y]=shape(mode,time,(i+.2)/6,(j+.2)/36);return [.08+.09*x,.08+.088*y];});for(let i=0;i<6;i++)line(p[i],p[(i+1)%6],blue,.85);}
  else for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=shape(mode,time,x/Math.max(1,w-1),y/Math.max(1,h-1));pixel(x,y,blue,C(1-p.edge*45));}
 }else if(group==='F47'){
  if(!isFrame(rgba,n)||!isFrame(reflection,n)||!mask||mask.length!==n)throw RangeError('glass inputs');
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,k=i*4,q=glass(mode,x/Math.max(1,w-1),y/Math.max(1,h-1),angle),m=C(mask[i]);if(!m){for(let j=0;j<4;j++)out[k+j]=rgba[k+j];continue;}
   const radius=Math.round(q.roughness*3),sx=clamp(Math.round(x+q.normal[0]*w*.08),0,w-1),sy=clamp(Math.round(y+q.normal[1]*h*.08),0,h-1),sum=[0,0,0],alpha={v:0};let count=0;
   for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){const a=(clamp(sy+dy,0,h-1)*w+clamp(sx+dx,0,w-1))*4,weight=rgba[a+3]/255;for(let j=0;j<3;j++)sum[j]+=rgba[a+j]*weight;alpha.v+=weight;count++;}
   const base=rgba[k+3]/255*(1-m),trans=alpha.v/count*m*q.transmission*(1-q.reflection),refl=reflection[k+3]/255*m*q.reflection,total=base+trans+refl;if(Math.round(total*255)===0)continue;for(let j=0;j<3;j++)out[k+j]=(rgba[k+j]*base+(alpha.v?sum[j]/alpha.v:0)*q.tint[j]*trans+reflection[k+j]*refl)/total;out[k+3]=255*total;
  }
 }else if(group==='F53'){
  if(mode==='wet'){for(let i=0;i<48;i++){const q=city(mode,time,i/48,seed);line([q.reflectX,q.reflectY],[q.reflectX,.99],i%2?blue:pink,q.alpha,.004);}}
  else if(mode==='windows'){for(let j=0;j<8;j++)for(let i=0;i<12;i++){const q=city(mode,time,(j*12+i)/95,seed),x=.1+i*.067,y=.1+j*.1;rect(x,y,x+.035,y+.06,q.lit?gold:[35,43,65],q.lit?q.brightness:1);}}
  else if(mode==='traffic'){const q=city(mode,time,0,seed);rect(.38,.06,.62,.94,[28,33,42]);for(const [i,active,col] of [[0,q.red,[255,55,65]],[1,q.amber,gold],[2,q.green,[60,245,120]]])disc(.5,.24+i*.26,.09,col,active?1:.15);}
  else if(mode==='cars'){for(let i=0;i<12;i++){const q=city(mode,time,i/12,seed),y=.4+q.lane*.3;rect(q.x-.035,y-.025,q.x+.035,y+.025,[80,90,115]);disc(q.x+.035,y,.013,gold);disc(q.x-.035,y,.01,pink);}}
  else if(mode==='indicator'){const q=city(mode,time,0,seed);rect(.2,.32,.8,.68,[35,40,55]);disc(.72,.5,.08,gold,.1+.9*q.intensity);}
  else if(mode==='wheel'){const q=city(mode,time,0,seed);ring(.5,.5,.3,white);for(let i=0;i<8;i++){const a=q.angle+i*T/8;line([.5,.5],[.5+.3*Math.cos(a),.5+.3*Math.sin(a)],blue,1,.009);}}
  else if(mode==='wiper'){const q=city(mode,time,0,seed),p=[.5,.9];rect(.1,.1,.9,.85,[28,55,80],.7);line(p,[.5+.5*Math.sin(q.angle),.9-.5*Math.cos(q.angle)],white,1,.012);}
  else for(let i=0;i<24;i++){const q=city(mode,time,i/24,seed),r=.06+.4*q.scale;line([.5-r,.5-r],[.5-r,.5+r],blue,q.scale,.008);line([.5+r,.5-r],[.5+r,.5+r],pink,q.scale,.008);}
 }else{
  if(!isFrame(rgba,n))throw RangeError('source texture required');const q=backgroundPose(mode,time,depth,heading);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=F(x/w/q.scale+q.offset),v=clamp(Math.floor((y/h+(q.altitude??0)*.12)*h),0,h-1),i=(v*w+Math.min(w-1,Math.floor(u*w)))*4;const k=(y*w+x)*4;for(let j=0;j<4;j++)out[k+j]=rgba[i+j];}
 }
 return out;
}
