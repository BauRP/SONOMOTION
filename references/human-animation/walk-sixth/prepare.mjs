// Offline preparation of the sixth 03-walk identity. Not runtime code.
// CMU 07_01.bvh: https://mocap.cs.cmu.edu/ (NSF EIA-0196217).
// Preserve measured 3D joint offsets; project only after forward kinematics.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
export function prepare(source){
 const [hierarchy,motion]=source.split(/\bMOTION\b/);
 if(!motion)throw Error('Missing BVH motion');
 const tokens=hierarchy.match(/[{}]|[^\s{}]+/g);let cursor=1,channels=0;
 const names=new Set();
 function node(parent=null){
  const type=tokens[cursor++];let name=tokens[cursor++];
  if(type==='End'){if(name!=='Site'||!parent)throw Error('Invalid end site');name=parent.name+'_end';}
  else if(type!=='ROOT'&&type!=='JOINT')throw Error('Invalid node '+type);
  if(names.has(name)||tokens[cursor++]!=='{')throw Error('Invalid hierarchy '+name);names.add(name);
  const n={name,parent,offset:null,channels:[],children:[]};
  while(cursor<tokens.length&&tokens[cursor]!=='}'){
   const key=tokens[cursor];
   if(key==='OFFSET'){cursor++;n.offset=tokens.slice(cursor,cursor+3).map(Number);cursor+=3;}
   else if(key==='CHANNELS'){
    cursor++;const count=Number(tokens[cursor++]);
    if(!Number.isInteger(count)||count<0||count>6)throw Error('Invalid channel count');
    n.channels=tokens.slice(cursor,cursor+count).map(key=>{if(!/^[XYZ](position|rotation)$/.test(key))throw Error('Invalid channel');return [key,channels++];});cursor+=count;
   }else n.children.push(node(n));
  }
  if(tokens[cursor++]!=='}'||!n.offset||!n.offset.every(Number.isFinite))throw Error('Invalid node offset');
  return n;
 }
 const root=node(),lines=motion.trim().split(/\r?\n/);
 const count=Number(lines[0].split(':')[1]),dt=Number(lines[1].split(':')[1]);
 const frames=lines.slice(2).filter(l=>l.trim()).map(l=>l.trim().split(/\s+/).map(Number));
 if(count!==frames.length||count<187||Math.abs(dt-1/120)>1e-6||frames.some(f=>f.length!==channels||!f.every(Number.isFinite)))throw Error('Invalid motion frames');
 const identity=[1,0,0,0,1,0,0,0,1],mul=(a,b)=>Array.from({length:9},(_,i)=>{const r=Math.floor(i/3),c=i%3;return a[r*3]*b[c]+a[r*3+1]*b[c+3]+a[r*3+2]*b[c+6];});
 const vector=(a,b)=>[0,1,2].map(i=>a[i*3]*b[0]+a[i*3+1]*b[1]+a[i*3+2]*b[2]);
 const add=(a,b)=>a.map((x,i)=>x+b[i]);
 function rot(axis,d){const a=d*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return axis==='X'?[1,0,0,0,c,-s,0,s,c]:axis==='Y'?[c,0,s,0,1,0,-s,0,c]:[c,-s,0,s,c,0,0,0,1];}
 let boneChecks=0,maxBoneError=0;
 function fk(f){
  const out={};
  function go(n,R,p){
   let r=identity,o=n.offset.slice();
   for(const [k,j] of n.channels){if(k.endsWith('position'))o['XYZ'.indexOf(k[0])]+=frames[f][j];else r=mul(r,rot(k[0],frames[f][j]));}
   const pos=add(p,vector(R,o)),q=mul(R,r);
   if(n.parent&&!n.channels.some(([k])=>k.endsWith('position'))){
    const error=Math.abs(Math.hypot(...pos.map((x,i)=>x-p[i]))-Math.hypot(...n.offset));
    maxBoneError=Math.max(maxBoneError,error);boneChecks++;
    if(error>1e-8)throw Error('Bone length drift '+n.name);
   }
   out[n.name]=pos;for(const c of n.children)go(c,q,pos);
  }
  go(root,identity,[0,0,0]);return out;
 }
 const first=55,last=186,poses=Array.from({length:last-first+1},(_,i)=>fk(i+first));
 const a=poses[0].Hips,b=poses.at(-1).Hips,heading=[b[0]-a[0],b[2]-a[2]],distance=Math.hypot(...heading);
 if(distance<1e-8)throw Error('Stationary reference');
 const u=heading.map(x=>x/distance);
 const keys=['Hips','Spine','Spine1','Neck1','Head','Head_end',...['Left','Right'].flatMap(s=>['UpLeg','Leg','Foot','ToeBase','Arm','ForeArm','Hand','HandIndex1'].map(j=>s+j))];
 const floor=Math.min(...poses.flatMap(p=>['LeftToeBase','RightToeBase','LeftToeBase_end','RightToeBase_end'].map(k=>p[k][1])));
 const scale=7.6,round=x=>Math.round(x*10000)/10000;
 const samples=Array.from({length:25},(_,j)=>{
  const sourceFrame=first+Math.round((last-first)*j/24),p=poses[sourceFrame-first],hip=p.Hips;
  const joints=Object.fromEntries(keys.map(k=>{
   const [x,y,z]=p[k],dx=x-hip[0],dz=z-hip[2];
   return [k,[round(80-scale*(dx*u[0]+dz*u[1])),round(247-scale*(y-floor)),round(dx*u[1]-dz*u[0])]];
  }));
  if(Object.values(joints).some(p=>!p.every(Number.isFinite)||p[0]<0||p[0]>160||p[1]<0||p[1]>260))throw Error('Projected joint outside atlas');
  return {phase:round(j/24),sourceFrame,rootTravel:round((hip[0]-a[0])*u[0]+(hip[2]-a[2])*u[1]),joints};
 });
 if(new Set(samples.slice(0,24).map(p=>JSON.stringify(p.joints))).size!==24)throw Error('Duplicate poses');
 const closure=samples[0].joints,endpoint=samples[24].joints;
 const endpointError=round(Math.max(...keys.map(k=>Math.hypot(endpoint[k][0]-closure[k][0],endpoint[k][1]-closure[k][1]))));
 return {schema:1,source:'../cmu/07_01.bvh',sourceAttribution:'CMU Graphics Lab Motion Capture Database, NSF EIA-0196217',sourceFrames:count,channelCount:channels,frameTime:dt,firstFrame:first,lastFrame:last,contactFrame:121,contactSplit:66/131,rootTravel:round(distance),heading:u.map(round),floor:round(floor),scale,cell:[160,260],grid:[6,4],boneChecks,maxBoneError,endpointError,samples};
}
// Close the measured side-view cycle and retarget the two projected legs.
// No runtime or source BVH changes. The toe marker is not a raster sole.
export function closeWalkCycle(data){
 const N=24,src=data.samples,scale=data.scale,keys=Object.keys(src[0].joints),round=x=>Math.round(x*10000)/10000;
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 const lerp=(a,b,t)=>a+(b-a)*t,dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const median=a=>{a=a.slice().sort((x,y)=>x-y);return (a[Math.floor((a.length-1)/2)]+a[Math.ceil((a.length-1)/2)])/2;};
 const drift=Object.fromEntries(keys.map(k=>[k,src[N].joints[k].map((v,i)=>v-src[0].joints[k][i])]));
 const samples=src.map((s,j)=>({phase:j/N,sourceFrame:s.sourceFrame,rootTravel:s.rootTravel,joints:Object.fromEntries(keys.map(k=>[k,s.joints[k].map((v,i)=>v-drift[k][i]*j/N)])),contacts:{}}));
 const lengths={},metrics={};
 for(const side of ['Left','Right']){
  const upper=side+'UpLeg',knee=side+'Leg',ankle=side+'Foot',toe=side+'ToeBase';
  const l1=median(samples.slice(0,N).map(s=>dist(s.joints[upper],s.joints[knee])));
  const l2=median(samples.slice(0,N).map(s=>dist(s.joints[knee],s.joints[ankle])));
  const foot=median(samples.slice(0,N).map(s=>dist(s.joints[ankle],s.joints[toe])));
  lengths[side]=[l1,l2,foot];
  // Flat stance excludes heel strike and toe-off. Feather into the swing.
  const [start,end]=side==='Left'?[3,10]:[15,22];
  const anchorX=median(samples.slice(start,end+1).map(s=>s.joints[toe][0]-s.rootTravel*scale));
  const anchorY=median(samples.slice(start,end+1).map(s=>s.joints[toe][1]));
  let before=0,after=0,maxReachError=0,maxBoneError=0,maxCorrection=0;
  for(let j=0;j<=N;j++){
   const s=samples[j],p=s.joints,H=p[upper],K=p[knee],A=p[ankle],T=p[toe];
   const w=smooth((j-start+2)/2)*smooth((end+2-j)/2);
   const fdx=T[0]-A[0],fdy=T[1]-A[1],fl=Math.hypot(fdx,fdy);
   if(fl<1e-8)throw Error('Invalid foot');
   const fx=fdx*foot/fl,fy=fdy*foot/fl;
   const tx=lerp(T[0],anchorX+s.rootTravel*scale,w),ty=lerp(T[1],anchorY,w);
   const ax=tx-fx,ay=ty-fy,dx=ax-H[0],dy=ay-H[1],r=Math.hypot(dx,dy);
   if(r<1e-8)throw Error('Invalid leg');
   const reach=Math.max(Math.abs(l1-l2)+1e-6,Math.min(l1+l2-1e-6,r));
   const ux=dx/r,uy=dy/r,newA=[H[0]+ux*reach,H[1]+uy*reach];
   const along=(l1*l1-l2*l2+reach*reach)/(2*reach),height=Math.sqrt(Math.max(0,l1*l1-along*along));
   const sign=((K[0]-H[0])*(-uy)+(K[1]-H[1])*ux)>=0?1:-1;
   const newK=[H[0]+ux*along-uy*height*sign,H[1]+uy*along+ux*height*sign];
   const newT=[newA[0]+fx,newA[1]+fy];
   maxReachError=Math.max(maxReachError,Math.abs(r-reach));
   maxCorrection=Math.max(maxCorrection,dist(A,newA));
   maxBoneError=Math.max(maxBoneError,Math.abs(dist(H,newK)-l1),Math.abs(dist(newK,newA)-l2),Math.abs(dist(newA,newT)-foot));
   if(w===1){before=Math.max(before,Math.hypot(T[0]-s.rootTravel*scale-anchorX,T[1]-anchorY));after=Math.max(after,Math.hypot(newT[0]-s.rootTravel*scale-anchorX,newT[1]-anchorY));}
   p[knee]=[...newK,K[2]];p[ankle]=[...newA,A[2]];p[toe]=[...newT,T[2]];
   s.contacts[side]={weight:w,anchor:[round(anchorX),round(anchorY)]};
  }
  metrics[side]={anchor:[round(anchorX),round(anchorY)],stance:[start,end],before:round(before),after:round(after),maxReachError:round(maxReachError),maxCorrection:round(maxCorrection),maxBoneError};
 }
 const endpointError=Math.max(...keys.map(k=>dist(samples[0].joints[k],samples[N].joints[k])));
 if(endpointError>1e-8)throw Error('Cycle did not close');
 for(const s of samples)for(const k of keys)s.joints[k]=s.joints[k].map(round);
 return {...data,schema:2,sourceEndpointError:data.endpointError,endpointError:round(endpointError),lengths,metrics,samples};
}
// Editable original drawing draft. Each segment is attached to the measured
// joints; this is an offline vector prototype, not the approved raster style.
export function draftAtlas(data){
 const n=x=>Math.round(x*100)/100,xy=p=>p.slice(0,2).map(n).join(' '),pt=(p,x,y)=>[p[0]+x,p[1]+y];
 const line=(a,b,stroke,w)=>'<path d="M '+xy(a)+' L '+xy(b)+'" fill="none" stroke="'+stroke+'" stroke-width="'+w+'" stroke-linecap="round"/>';
 const path=(d,fill,stroke='#333',w=1)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"/>';
 function limb(a,b,c,w1,w2,w3,fill,edge){
  function side(p,q,w,s){const dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy)||1;return [p[0]-dy/l*w*s,p[1]+dx/l*w*s];}
  const normal=(p,q,r,w,s)=>{const x=side(q,p,w,-s),y=side(q,r,w,s);return [(x[0]+y[0])/2,(x[1]+y[1])/2];};
  const l=[side(a,b,w1,1),normal(a,b,c,w2,1),side(c,b,w3,-1)],r=[side(a,b,w1,-1),normal(a,b,c,w2,-1),side(c,b,w3,1)];
  return path('M '+xy(l[0])+' Q '+xy(l[1])+' '+xy(l[2])+' L '+xy(r[2])+' Q '+xy(r[1])+' '+xy(r[0])+' Z',fill,edge,1.1);
 }
 function shoe(a,b,far){
  const dx=b[0]-a[0],dy=b[1]-a[1],ang=n(Math.atan2(dy,dx)*180/Math.PI+180);
  return '<g transform="translate('+xy(a)+') rotate('+ang+')">'+path('M -17 -4 Q -14 -8 -7 -7 L 0 -6 Q 5 -5 6 2 L 6 6 Q -5 8 -19 5 Q -22 2 -17 -4 Z',far?'#8d8d8d':'#c5c5c5','#383838',1.1)+path('M -20 3 Q -6 6 6 3 L 6 7 Q -7 10 -20 6 Z','#dedede','#4a4a4a',.8)+path('M -12 -4 L -5 -2 M -10 -6 L -3 -4','none','#686868',.8)+'</g>';
 }
 function person(s){
  const p=s.joints,h=p.Hips,neck=p.Neck1,head=p.Head;
  function leg(side,far){const a=p[side+'UpLeg'],b=p[side+'Leg'],c=p[side+'Foot'];return limb(a,b,c,11,9,6,far?'#393939':'#545454','#303030')+line(pt(a,2,6),pt(b,2,0),far?'#4b4b4b':'#737373',.7)+shoe(c,p[side+'ToeBase'],far);}
  function arm(side,far){const a=p[side+'Arm'],b=p[side+'ForeArm'],c=p[side+'Hand'],tip=p[side+'HandIndex1'];return limb(a,b,c,8.5,7.1,5.4,far?'#6c6c6c':'#929292','#4b4b4b')+path('M '+xy(pt(c,-4,-3))+' Q '+xy(pt(tip,-5,3))+' '+xy(pt(tip,0,7))+' Q '+xy(pt(tip,6,3))+' '+xy(pt(c,4,-1))+' Z','#d4d4d4','#757575',.9)+line(pt(c,-4,-4),pt(c,4,-4),'#555',1.4);}
  const far=p.LeftArm[2]>p.RightArm[2]?'Left':'Right',near=far==='Left'?'Right':'Left';
  const torso='M '+xy(pt(neck,-8,-6))+' Q '+xy(pt(neck,-17,6))+' '+xy(pt(h,-17,-4))+' L '+xy(pt(h,-15,15))+' Q '+xy(pt(h,2,20))+' '+xy(pt(h,18,13))+' Q '+xy(pt(h,17,-19))+' '+xy(pt(neck,16,3))+' L '+xy(pt(neck,5,-7))+' Z';
  const headArt='<g transform="translate('+xy(head)+')">'+
   path('M -8 8 L -9 20 L 5 24 L 10 8 Z','#bcbcbc','#696969',1)+
   path('M -13 -22 Q -25 -16 -20 -5 L -25 0 L -19 3 L -20 8 L -14 14 Q -8 17 2 11 L 11 3 L 12 -15 Q 5 -28 -13 -22 Z','#d8d8d8','#585858',1.05)+
   path('M -23 -10 Q -26 -23 -15 -29 Q -6 -35 6 -31 Q 20 -29 22 -13 Q 19 1 10 8 L 7 -6 L 2 -12 L -1 -6 L -7 -17 L -12 -8 L -14 -19 L -19 -10 Z','#303030','#242424',1.1)+
   path('M -21 -18 Q -9 -30 6 -25 M -12 -26 Q 2 -31 14 -20 M 3 -23 Q 12 -21 15 -11','none','#575757',.9)+
   path('M -19 -4 Q -15 -7 -11 -4 M -18 -1 L -16 -1 M -19 8 L -15 9','none','#555',.85)+
   path('M 3 -3 Q 10 -7 10 0 Q 9 6 4 5','none','#8d8d8d',.8)+'</g>';
  return leg(far,true)+arm(far,true)+leg(near,false)+path(torso,'#858585','#444',1.3)+
   path('M '+xy(pt(neck,-9,-4))+' L '+xy(pt(neck,5,5))+' L '+xy(pt(neck,14,-1))+' L '+xy(pt(neck,6,-8))+' Z','#585858','#3d3d3d',1)+
   line(pt(neck,-9,6),pt(h,-11,15),'#4d4d4d',1.2)+
   path('M '+xy(pt(h,-13,8))+' Q '+xy(pt(h,0,16))+' '+xy(pt(h,17,9))+' L '+xy(pt(h,18,14))+' Q '+xy(pt(h,0,22))+' '+xy(pt(h,-15,15))+' Z','#696969','#464646',.8)+
   line(pt(h,-4,-6),pt(h,9,-2),'#595959',1)+headArt+arm(near,false);
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="1040" viewBox="0 0 960 1040">'+data.samples.slice(0,24).map((s,i)=>'<svg x="'+(i%6*160)+'" y="'+(Math.floor(i/6)*260)+'" width="160" height="260" viewBox="0 0 160 260" overflow="hidden">'+person(s)+'</svg>').join('')+'</svg>\n';
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
 const here=dirname(fileURLToPath(import.meta.url)),data=prepare(readFileSync(join(here,'../cmu/07_01.bvh'),'utf8'));
 writeFileSync(join(here,'poses.json'),JSON.stringify(data,null,2)+'\n');
 const closed=closeWalkCycle(data);
 writeFileSync(join(here,'cycle.json'),JSON.stringify(closed,null,2)+'\n');
 writeFileSync(join(here,'draft-atlas.svg'),draftAtlas(closed));
 console.log('Prepared',data.samples.length-1,'frames; bone checks',data.boneChecks,'endpoint discrepancy',closed.endpointError);
}
