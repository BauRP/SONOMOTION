// Quaternius Stag and Sheep (CC0). The application needs no 3D driver or network.
import {Stag,Sheep} from './animal_data.js';
const {sin,cos,abs,PI}=Math;
const rigs=new Map();
function unpack(Type,s){
 const raw=atob(s),bytes=new Uint8Array(raw.length);
 for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i);
 return new Type(bytes.buffer);
}
function prepare(source){
 if(rigs.has(source))return rigs.get(source);
 const rig={faces:unpack(Uint16Array,source.faces),weights:unpack(Float32Array,source.weights),
  bones:source.bones,local:source.bones.map(b=>b.slice(2)),world:source.bones.map(()=>new Float64Array(12)),
  shade:new Float32Array(source.count),area:new Float32Array(source.count),points:new Float32Array(source.count*3),screen:new Float32Array(source.count*3),clips:{}};
 for(const [key,[frames,channels]] of Object.entries(source.clips)){
  rig.clips[key]={frames,channels:channels.map(([id,q,data])=>[id,q,unpack(Float32Array,data)])};
 }
 rigs.set(source,rig);return rig;
}
// Normalized shortest-arc quaternion interpolation avoids collapsing a joint
// when consecutive keys use different signs for the same orientation.
function mix(out,a,i,b,j,q,f){
 const n=q?4:3,k=q?3:0;
 if(q&&a[i]*b[j]+a[i+1]*b[j+1]+a[i+2]*b[j+2]+a[i+3]*b[j+3]<0)f=-Math.abs(f);
 const w=1-abs(f);
 for(let u=0;u<n;u++)out[k+u]=a[i+u]*w+b[j+u]*f;
 if(q){
  const r=1/Math.hypot(out[3],out[4],out[5],out[6]);
  for(let u=3;u<7;u++)out[u]*=r;
 }
}
function sample(rig,name,t){
 const {frames,channels}=rig.clips[name];
 const pos=(t*24)%frames,i=Math.floor(pos);
 for(const [bone,q,keys] of channels){
  const n=q?4:3;
  mix(rig.local[bone],keys,i*n,keys,(i+1)*n,q,pos-i);
 }
}
function compose(out,m,[u,v,w,x,y,z,r]){
 const xx=1-2*(y*y+z*z),xy=2*(x*y-z*r),xz=2*(x*z+y*r);
 const yx=2*(y*x+z*r),yy=1-2*(x*x+z*z),yz=2*(y*z-x*r);
 const zx=2*(z*x-y*r),zy=2*(z*y+x*r),zz=1-2*(x*x+y*y);
 for(let i=0;i<12;i+=4){
  const a=m[i],b=m[i+1],c=m[i+2];
  out[i]=a*xx+b*yx+c*zx;
  out[i+1]=a*xy+b*yy+c*zy;
  out[i+2]=a*xz+b*yz+c*zz;
  out[i+3]=a*u+b*v+c*w+m[i+3];
 }
}
function tilt(m,angle){
 const a=cos(angle),b=sin(angle);
 for(let k=0;k<3;k++){
  const y=m[4+k],z=m[8+k];
  m[4+k]=a*y-b*z;m[8+k]=b*y+a*z;
 }
}
export function stagMotion(time,variant){
 const u=time*[1,.84,1.07,.88][variant]+[0,5.44,1.08,3.8][variant];
 const index=Math.floor(u/4),f=u%4;
 const clips=['Idle','Idle_Headlow','Idle_2','Idle','Idle_2','Idle_Headlow'];
 const n=(index+variant)%6;
 // A glance, an inquisitive dip and a return over the other shoulder
 // differentiate the repeats of the three source clips.
 const turn=[0,.08,-.13,.32,.17,-.22][n]*sin(PI*f/4)**2;
 return [clips[n],f*(10/12)-.195*sin(PI*f/2),turn];
}
export function animalPose(species,name,time,turn=0,rest=false){
 const r=prepare(species==='stag'?Stag:Sheep);
 const {weights,world,local,points,bones}=r;
 for(let i=2;i<bones.length;i++)for(let j=0;j<7;j++)local[i][j]=bones[i][j+2];
 sample(r,name,time);
 world[1].set([1,0,0,0,0,1,0,0,0,0,1,0]);
 for(let i=2;i<bones.length;i++){
  if(bones[i][1]<1)continue;
  const m=world[i];
  compose(m,world[bones[i][1]],local[i]);
  if(species==='stag'&&i>=7&&i<=10&&turn){
   const a=cos(turn*.25),b=sin(turn*.25);
   for(let k=0;k<3;k++){
    const x=m[k],y=m[k+4];
    m[k]=a*x-b*y;m[k+4]=b*x+a*y;
   }
  }
  if(species==='sheep'){
   if(i===10&&name==='Idle_Eating'){
    const a=sin(PI*((time*24)%80)/80);
    const bend=Math.min(1,2*a*a);
    tilt(m,(.70+.032*cos(time*12))*bend);
    m[11]-=.00035*bend;
   }
   if(rest&&[3,6,16,19].includes(i))tilt(m,i===3||i===16?1.37:-1.41);
  }
 }
 points.fill(0);
 for(let i=0;i<weights.length;i+=6){
  const v=weights[i]*3,m=world[weights[i+1]],k=weights[i+2],x=weights[i+3],y=weights[i+4],z=weights[i+5];
  points[v]+=k*(m[0]*x+m[1]*y+m[2]*z+m[3]);
  points[v+1]+=k*(m[4]*x+m[5]*y+m[6]*z+m[7]);
  points[v+2]+=k*(m[8]*x+m[9]*y+m[10]*z+m[11]);
 }
 return r;
}
const palettes={
 gold:[0,0xffe8a4,0xffcb64,0xc17026,0x834824,0x32180e,0xfff3c4],
 cedar:[0,0xedd0a2,0xb57441,0x7f4423,0x573122,0x181019,0x67361e],
 russet:[0,0xffd591,0xc15c2a,0x934722,0x53311c,0x1f1310,0x773819],
 wool:[0xefe6d3,0x49392f,0x151311,0xf39983,0xfffdf5]
};
// Software z-buffer for WebView and headless MP4. Only the animal's bounds
// are sampled. Reuse one scratch surface per size, including the entire flock.
const buffers=new Map();
function surface(c,size){
 if(!buffers.has(size)){
  let a;
  if(typeof OffscreenCanvas!=='undefined')a=new OffscreenCanvas(size,size);
  else if(typeof document!=='undefined'){a=document.createElement('canvas');a.width=a.height=size;}
  else a=new c.canvas.constructor(size,size);
  const ctx=a.getContext('2d'),image=ctx.createImageData(size,size);
  buffers.set(size,{a,ctx,image,depth:new Float32Array(size*size)});
 }
 return buffers.get(size);
}
function paint(r,buf,size,scale,yaw,palette,rest){
 const {screen:p,points,faces}=r;
 const {image,depth}=buf,rgba=image.data;
 depth.fill(-Infinity);rgba.fill(0);
 const co=cos(yaw),si=sin(yaw);
 for(let i=0;i<p.length;i+=3){
  const x=points[i]*scale,y=points[i+1]*scale,z=points[i+2]*scale;
  p[i]=size*(palette==='wool'?.525:.59)+y*co-x*si;
  p[i+1]=size*(rest?1.106:.956)-z;
  p[i+2]=x*co+y*si;
 }
 const colors=palettes[palette],gold=palette==='gold';
 // Average incident lighting on adjacent triangles for the luminous coat.
 // Retain flat, folded-paper facets in the other two deer scenes.
 const {shade,area}=r;
 if(gold){
  shade.fill(0);area.fill(0);
  for(let i=0;i<faces.length;i+=4){
   const a=3*faces[i],b=3*faces[i+1],d=3*faces[i+2];
   const bx=p[b]-p[a],by=p[b+1]-p[a+1],bz=p[b+2]-p[a+2];
   const dx=p[d]-p[a],dy=p[d+1]-p[a+1],dz=p[d+2]-p[a+2];
   const nx=by*dz-bz*dy,ny=bz*dx-bx*dz,nz=bx*dy-by*dx;
   const len=Math.sqrt(nx*nx+ny*ny+nz*nz);
   const l=(-.32*nx-.82*ny+.36*nz)*Math.sign(nz);
   for(let j=i;j<i+3;j++){shade[faces[j]]+=l;area[faces[j]]+=len;}
  }
  for(let i=0;i<shade.length;i++)shade[i]=area[i]?shade[i]/area[i]:0;
 }
 for(let i=0;i<faces.length;i+=4){
  const a=3*faces[i],b=3*faces[i+1],d=3*faces[i+2];
  const x=p[a],y=p[a+1],z=p[a+2];
  const bx=p[b]-x,by=p[b+1]-y,bz=p[b+2]-z,dx=p[d]-x,dy=p[d+1]-y,dz=p[d+2]-z;
  const det=bx*dy-by*dx;
  if(abs(det)<.0001)continue;
  const xmin=Math.max(0,Math.ceil(x+Math.min(0,bx,dx))),xmax=Math.min(size-1,Math.floor(x+Math.max(0,bx,dx)));
  const ymin=Math.max(0,Math.ceil(y+Math.min(0,by,dy))),ymax=Math.min(size-1,Math.floor(y+Math.max(0,by,dy)));
  const nx=by*dz-bz*dy,ny=bz*dx-bx*dz;
  const dot=(-.33*nx-.81*ny+.44*det)*Math.sign(det)/Math.sqrt(nx*nx+ny*ny+det*det);
  const light=gold?1:.71+.43*Math.max(-.34,dot)+.14*z/size;
  const color=colors[faces[i+3]],red=(color>>16)*light,green=(color>>8&255)*light,blue=(color&255)*light;
  const inv=1/det;
  for(let j=ymin;j<=ymax;j++){
   let off=j*size+xmin;
   for(let k=xmin;k<=xmax;k++,off++){
    const u=((k-x)*dy-(j-y)*dx)*inv;
    if(u<0||u>1)continue;
    const v=((j-y)*bx-(k-x)*by)*inv;
    if(v<0||u+v>1)continue;
    const h=z+u*bz+v*dz;
    if(h<=depth[off])continue;
    depth[off]=h;
    const q=off*4;
    const lum=gold ? .91+.39*((1-u-v)*shade[a/3]+u*shade[b/3]+v*shade[d/3]):1;
    rgba[q]=red*lum;rgba[q+1]=green*lum;rgba[q+2]=blue*lum;rgba[q+3]=255;
   }
  }
 }
 if(gold){
  // A narrow backlight follows the actual moving silhouette, antlers included.
  const n=Math.ceil(size/265);
  for(let i=n*size;i<depth.length-n*size;i++){
   if(depth[i]===-Infinity)continue;
   if(depth[i-n]===-Infinity||depth[i+n]===-Infinity||depth[i-size*n]===-Infinity){
    const q=i*4;rgba[q]=255;rgba[q+1]=244;rgba[q+2]=184;
   }
  }
 }
 // Drop deferred draw commands before reusing this frame in the MP4 renderer.
 buf.ctx.reset?.();
 buf.ctx.putImageData(image,0,0);
}
export function drawAnimal(c,x,y,width,palette,name,time,turn,yaw=0,mirror=false,rest=false){
 const wool=palette==='wool',r=animalPose(wool?'sheep':'stag',name,time,turn,rest);
 const size=wool?192:width<235?320:width<460?576:832;
 const buf=surface(c,size);
 paint(r,buf,size,size/(wool ? .0305:.0605),yaw,palette,rest);
 c.save();c.translate(x,y);c.scale(mirror?-1:1,1);
 c.fillStyle=wool?'#34231d55':'#2c1a2540';c.beginPath();
 c.ellipse(.066*width,0,.323*width,.024*width,-.014,0,2*PI);c.fill();
 if(palette==='gold'){c.shadowColor='#ffdf88';c.shadowBlur=Math.min(28,width*.035);}
 c.drawImage(buf.a,0,0,size,rest?Math.round(size*.965):size,
  -width*.5,-width*(rest ? .965:.956),width,width*(rest ? .965:1));
 c.restore();
}
