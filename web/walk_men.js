// Independent anime walkers. Pure motion math avoids cyclic engine imports.
export const MEN=Object.freeze([
 {file:'male-1.webp',width:156,height:248,center:80,hip:[80,141],front:{j:[[76,141],[52,184],[32,224]],cut:[[[55,131],[94,133],[91,158],[72,182],[61,195],[35,191],[43,164]],[[36,177],[67,178],[55,205],[43,233],[23,239],[22,221]],[[0,215],[38,215],[49,229],[40,247],[0,247]]]},back:{j:[[87,141],[104,181],[133,220]],cut:[[[77,133],[103,133],[113,163],[121,182],[99,194],[77,165]],[[91,173],[121,176],[145,209],[153,224],[120,236],[111,209]],[[116,212],[155,210],[155,247],[115,247]]]},arm:{pivot:[65,74],poly:[[60,68],[72,74],[67,96],[58,110],[47,120],[40,134],[21,134],[18,115],[34,99],[50,83]],edge:[[55,72],[57,88],[56,102],[55,114],[56,137]]},upper:[[0,0],[156,0],[156,150],[106,150],[101,141],[58,141],[0,136]]},
 {file:'male-2.webp',width:158,height:243,center:81,hip:[81,137],front:{j:[[77,137],[51,181],[31,218]],cut:[[[54,127],[94,130],[91,154],[72,177],[61,194],[34,190],[44,164]],[[35,174],[67,175],[55,202],[42,230],[22,236],[21,218]],[[0,212],[39,212],[48,228],[40,242],[0,242]]]},back:{j:[[88,136],[105,177],[134,212]],cut:[[[78,128],[103,128],[115,161],[122,178],[99,190],[76,160]],[[90,169],[123,171],[146,203],[155,216],[122,232],[111,205]],[[120,206],[157,204],[157,242],[119,242]]]},arm:{pivot:[65,72],poly:[[60,66],[73,72],[68,92],[54,105],[47,115],[39,131],[20,132],[18,115],[32,99],[48,83]],edge:[[55,70],[55,87],[54,103],[53,115],[54,134]]},upper:[[0,0],[158,0],[158,141],[102,141],[96,140],[58,140],[54,134],[0,134]]}
]);
// Annotated full trouser/cuff contours and independently articulated sleeve.
export const MEN_MESH_MASKS=Object.freeze([{"front":{"leg":[[0,136],[78,136],[82,153],[79,164],[75,175],[68,195],[58,215],[43,233],[24,219],[0,224]],"shoe":[[0,219],[22,218],[25,217],[43,231],[44,248],[0,248]]},"back":{"leg":[[78,136],[100,136],[100,147],[114,163],[156,205],[156,216],[123,230],[100,204],[78,173],[79,164]],"shoe":[[118,229],[145,215],[156,212],[156,248],[110,248]]},"arm":[[65,74],[48,101],[34,118]]},{"front":{"leg":[[0,135],[78,135],[84,148],[76,162],[71,176],[63,200],[46,225],[43,232],[21,219],[0,224]],"shoe":[[0,219],[21,218],[24,216],[43,229],[45,243],[0,243]]},"back":{"leg":[[78,135],[96,135],[100,141],[112,163],[158,199],[158,207],[126,220],[100,197],[76,166],[76,162]],"shoe":[[120,220],[144,206],[158,203],[158,243],[111,243]]},"arm":[[65,72],[49,97],[34,115]]}]);
const mix=(a,b,u)=>a+(b-a)*u;
const len=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
function polygon(c,p){c.beginPath();for(let i=0;i<p.length;i++)i?c.lineTo(...p[i]):c.moveTo(...p[i]);c.closePath()}
function patch(c,img,poly,a,b,A,B){
 const v=len(a,b),w=len(A,B);if(v<.1||w<.1)return;
 const angle=Math.atan2(B[1]-A[1],B[0]-A[0])-Math.atan2(b[1]-a[1],b[0]-a[0]);
 c.save();c.translate(...A);c.rotate(angle);c.scale(w/v,w/v);c.translate(-a[0],-a[1]);polygon(c,poly);c.clip();c.drawImage(img,0,0);c.restore();
}
function rotated(c,img,poly,pivot,goal,angle){
 c.save();c.translate(...goal);c.rotate(angle);c.translate(-pivot[0],-pivot[1]);polygon(c,poly);c.clip();c.drawImage(img,0,0);c.restore();
}
// The real opaque outsole samples of the four source shoes, in source pixels.
const SOLES=[
 [[[1,230],[5,234],[15,240],[25,243],[35,246],[40,235]],[[120,244],[125,246],[130,246],[135,245],[145,236],[153,228]]],
 [[[1,230],[5,233],[15,238],[25,239],[35,241],[40,240]],[[125,237],[130,239],[135,239],[140,237],[150,225],[155,218]]]
];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},PERIOD=1.12,STANCE=.62,TRAVEL=64;
const rateOf=i=>i===0?1:.93,offsetOf=i=>i===0?0:.31;
// Remove acceleration jumps at the ends of the original cubic, without
// changing its central trajectory or the stance speed. The correction and
// its first two derivatives vanish at the inner edge of the short window.
function contactEase(q){
 q=clamp(q,0,1);const w=.16;
 if(q<w)return smooth(q)-3*q*q*(1-q/w)**3;
 if(q>1-w){const r=1-q;return smooth(q)+3*r*r*(1-r/w)**3;}
 return smooth(q);
}
// CMU 07_01.bvh: measured swing ankle height relative to support at
// 13 half-step keys. Remove endpoint drift and transfer only the small
// normalized left/right difference, keeping the established contact envelope.
const MEN_LIFT_TRACKS=[[.06,.66,1.14,1.64,2.47,3.08,3.17,2.79,1.92,1.08,.42,.32,.20],[-.20,.36,.85,1.44,2.19,2.83,2.82,2.23,1.44,.48,-.06,-.06,-.15]].map(rows=>{
 const v=rows.map((y,i)=>y-mix(rows[0],rows[12],i/12)),max=Math.max(...v);
 return v.map(y=>y/max);
});
// Shape-preserving tangents avoid artificial stops at the measured keys.
// The endpoints remain flat, and the original measured key values stay exact.
const liftDifference=MEN_LIFT_TRACKS[0].map((v,i)=>v-MEN_LIFT_TRACKS[1][i]);
const liftSlopes=liftDifference.map((v,i)=>{
 if(i===0||i===12)return 0;
 const a=v-liftDifference[i-1],b=liftDifference[i+1]-v;
 return a*b>0?2*a*b/(a+b):0;
});
export function menLiftVariation(q,index,side){
 if(!Number.isFinite(q)||![0,1].includes(index)||![0,1].includes(side))return 0;
 const f=clamp(q,0,1)*12,i=Math.min(11,Math.floor(f)),u=f-i,u2=u*u,u3=u2*u;
 const a=liftDifference[i],b=liftDifference[i+1],m=liftSlopes[i],n=liftSlopes[i+1];
 const v=clamp((2*u3-3*u2+1)*a+(u3-2*u2+u)*m+(-2*u3+3*u2)*b+(u3-u2)*n,Math.min(a,b),Math.max(a,b));
 return ((index+side)%2?-1:1)*.32*v;
}
export function menStepProfile(phase,identity=-1,side=-1){
 phase=phase-Math.floor(phase);const stance=phase<STANCE,q=stance?phase/STANCE:(phase-STANCE)/(1-STANCE);
 const v=TRAVEL*(1-STANCE)/STANCE;
 const x=stance?TRAVEL*(q-.5):TRAVEL/2+v*q-(TRAVEL+v)*contactEase(q);
 const edge=Math.min(q,1-q),lift=stance?0:15*Math.sin(Math.PI*q)**2*(1+.27*Math.sin(2*Math.PI*q))*(edge<.16?1-(1-edge/.16)**3:1)*(1+menLiftVariation(q,identity,side));
 const footAngle=stance?-.28*(1-contactEase(q/.23))+.30*contactEase((q-.74)/.26):.30*(1-contactEase(q/.52))-.28*contactEase((q-.57)/.43);
 return {phase,stance,lift,footAngle,x};
}
// CMU Graphics Lab Motion Capture Database, 07_01.bvh, frames 55..186.
// Projected wrist X relative to shoulder, endpoint drift removed.
// Opposite arm mirrored for the second identity; no hidden anatomy inferred.
const MEN_WRIST_TRACKS=[[-3.03,-3.389167,-3.498333,-3.2675,-2.666667,-1.875833,-0.735,0.415833,1.786667,2.7575,3.828333,4.419167,4.86,4.910833,4.781667,4.3125,3.883333,3.214167,2.525,1.595833,0.646667,-0.5525,-1.491667,-2.490833],[-3.1,-3.229583,-3.029167,-2.68875,-2.258333,-1.927917,-1.3975,-0.927083,-0.346667,0.13375,0.714167,1.194583,1.685,1.975417,2.105833,2.01625,1.786667,1.367083,0.8475,0.027917,-0.661667,-1.53125,-2.160833,-2.750417]].map(values=>{
 const lo=Math.min(...values),hi=Math.max(...values),v=values.map(x=>2*(x-lo)/(hi-lo)-1);
 const slopes=v.map((x,i)=>{const a=x-v[(i+23)%24],b=v[(i+1)%24]-x;return a*b>0?2*a*b/(a+b):0;});
 return {v,slopes};
});
export function menArmSwing(phase,index){
 const track=MEN_WRIST_TRACKS[index];if(!track||!Number.isFinite(phase))return NaN;
 const f=(phase-Math.floor(phase))*24,i=Math.min(23,Math.floor(f)),j=(i+1)%24,u=f-i,u2=u*u,u3=u2*u;
 const a=track.v[i],b=track.v[j],m=track.slopes[i],n=track.slopes[j];
 const measured=clamp((2*u3-3*u2+1)*a+(u3-2*u2+u)*m+(-2*u3+3*u2)*b+(u3-u2)*n,Math.min(a,b),Math.max(a,b));
 const original=-.26*Math.cos(2*Math.PI*phase)-.035*Math.sin(2*Math.PI*phase);
 return mix(original,.26*measured,.45);
}
function stepAt(t,side,index){return menStepProfile(t/PERIOD+side*.5,index,side);}
function rotate(p,a){return [p[0]*Math.cos(a)-p[1]*Math.sin(a),p[0]*Math.sin(a)+p[1]*Math.cos(a)]}
function lengths(l){return [len(l.j[0],l.j[1]),len(l.j[1],l.j[2])]}
function footTarget(def,leg,step,index,side,scale){
 const floor=def.height-2,x=step.x;
 const points=SOLES[index][side],toe=points[0],heel=points.at(-1);
 const base=-Math.atan2(heel[1]-toe[1],heel[0]-toe[0]),angle=-step.footAngle+base;
 const offset=p=>[p[0]-leg.j[2][0],p[1]-leg.j[2][1]],flat=points.map(p=>rotate(offset(p),base)),sole=points.map(p=>rotate(offset(p),angle));
 const lowest=Math.max(...sole.map(p=>p[1])),blend=smooth((step.footAngle+.13)/.26);
 const pivotX=sole.at(-1)[0]+(sole[0][0]-sole.at(-1)[0])*blend,flatPivot=flat.at(-1)[0]+(flat[0][0]-flat.at(-1)[0])*blend,center=(flat.at(-1)[0]+flat[0][0])/2;
 // Changing the rolling pivot must not translate the flat shoe.
 return {ankle:[def.center+x*scale-center+flatPivot-pivotX,floor-step.lift*scale-lowest],angle,stance:step.stance,lift:step.lift*scale,sole,referenceX:def.center+x*scale};
}
function solveLeg(leg,hip,target){
 const [upper,lower]=lengths(leg),dx=target.ankle[0]-hip[0],dy=target.ankle[1]-hip[1],dist=Math.hypot(dx,dy)||1;
 const d=clamp(dist,Math.abs(upper-lower)+.001,upper+lower-.001),ux=dx/dist,uy=dy/dist;
 const ankle=[hip[0]+ux*d,hip[1]+uy*d],along=(upper*upper-lower*lower+d*d)/(2*d),bend=Math.sqrt(Math.max(0,upper*upper-along*along));
 return {...target,hip,knee:[hip[0]+ux*along-uy*bend,hip[1]+uy*along+ux*bend],ankle};
}
// Both legs attach to the same pelvis; lower it before IK rather than
// stretching either leg. Preserve a flexion reserve near full extension.
export function menPose(def,t,index){
 const phase=t*rateOf(index)+offsetOf(index),a=stepAt(phase,0,index),b=stepAt(phase,1,index);
 const legs=[def.front,def.back],sizes=legs.map(lengths),scale=sizes.flat().reduce((s,v)=>s+v,0)/170;
 const targets=[footTarget(def,legs[0],a,index,0,scale),footTarget(def,legs[1],b,index,1,scale)];
 const px=def.hip[0]-.6*Math.sin(4*Math.PI*phase/PERIOD),off=legs.map(l=>[l.j[0][0]-def.hip[0],l.j[0][1]-def.hip[1]]);
 const bounds=targets.map((target,i)=>{
  const dx=target.ankle[0]-px-off[i][0],reach=sizes[i][0]+sizes[i][1]-2.8;
  return target.ankle[1]-Math.sqrt(Math.max(1,reach*reach-dx*dx))-off[i][1];
 });
 const py=(bounds[0]+bounds[1]+Math.hypot(bounds[0]-bounds[1],.65))/2,hip=i=>[px+off[i][0],py+off[i][1]];
 const front=solveLeg(legs[0],hip(0),targets[0]),back=solveLeg(legs[1],hip(1),targets[1]);
 const swing=menArmSwing(phase/PERIOD,index);
 return {front,back,bodyX:px-def.hip[0],bodyY:py-def.hip[1],armAngle:.82*swing-.12,phase};
}
export function menLegPose(def,leg,step){
 const index=MEN.indexOf(def),side=leg===def.front?0:1;
 if(index<0||!step||!Number.isFinite(step.phase))return null;
 const t=(step.phase-(side?.5:0))*PERIOD,phase=t<0?t+PERIOD:t;
 const p=menPose(def,(phase-(index===0?0:.31))/(index===0?1:.93),index);return side?p.back:p.front;
}
// Continuous texture skinning: a shared knee/elbow cross section joins both
// bones. Full fabric masks keep the original folds, color and outline.
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,s)=>[a[0]*s,a[1]*s],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],cross=(a,b)=>a[0]*b[1]-a[1]*b[0],unit=a=>mul(a,1/(Math.hypot(...a)||1)),normal=a=>[-a[1],a[0]];
function sections(j,width,shrink=1,tail=.42,fixedRoot=false,source=null,shoeAngle=0){
 const u=unit(sub(j[1],j[0])),v=unit(sub(j[2],j[1])),nu=normal(u),nv=normal(v);
 const mid=unit(add(nu,nv)),half=Math.min(width,Math.min(len(j[0],j[1]),len(j[1],j[2]))*.52/Math.max(.05,Math.abs(dot(mid,u))));
 const knee=mul(mid,half*shrink),a=mul(nu,width),b=mul(nv,width);
 const centers=[add(j[0],mul(sub(j[0],j[1]),.45)),j[0],j[1],j[2],add(j[2],mul(sub(j[2],j[1]),tail))],normals=[a,a,knee,b,b];
 if(fixedRoot){
  centers[0]=[j[0][0],j[0][1]-len(j[0],j[1])*.45];normals[0]=normals[1]=[-width,0];
  const original=source||j,axis=sub(original[2],original[1]),n=rotate(mul(normal(unit(axis)),width),shoeAngle);
  centers.splice(3,2,add(j[2],rotate(mul(axis,-.18),shoeAngle)),j[2],add(j[2],rotate(mul(axis,tail),shoeAngle)));
  normals.splice(3,2,n,n,n);
 }
 return centers.map((p,i)=>[add(p,normals[i]),p,sub(p,normals[i])]);
}
const area=(a,b,c)=>cross(sub(b,a),sub(c,a));
function makeTriangles(source,dest){
 const triangles=[];
 for(let i=0;i<source.length-1;i++)for(let k=0;k<source[i].length-1;k++){
  for(const nodes of [[[i,k],[i+1,k],[i,k+1]],[[i,k+1],[i+1,k],[i+1,k+1]]]){
   const a=nodes.map(([r,c])=>source[r][c]),b=nodes.map(([r,c])=>dest[r][c]);
   triangles.push({source:a,dest:b,folded:area(...a)*area(...b)<=1e-5});
  }
 }return triangles;
}
export function menTextureMesh(sourceJoints,targetJoints,width=30,tail=.42,shoeAngle=null){
 const fixedRoot=Number.isFinite(shoeAngle),source=sections(sourceJoints,width,1,tail,fixedRoot);
 // A highly bent elbow or knee is allowed to compress locally rather than
 // fold an entire strip over itself. The centers and bone lengths never move.
 for(const q of [1,.85,.7,.55,.4,.25,.1,.035]){
  const dest=sections(targetJoints,width,q,tail,fixedRoot,fixedRoot?sourceJoints:null,fixedRoot?shoeAngle:0),triangles=makeTriangles(source,dest);
  if(triangles.every(t=>!t.folded))return {source,dest,triangles,compression:q};
 }
 return null;
}
// Secondary trouser folds follow the measured knee/ankle flexion. Refine
// the existing thigh and shin strips without moving a joint or the shoe.
export function menLegFabricMesh(mesh,phase,index,side){
 if(!mesh||mesh.source.length!==6||!Number.isFinite(phase)||!MEN[index]||![0,1].includes(side))return null;
 const src=[],dst=[],q=2*Math.PI*phase/PERIOD+side*Math.PI;
 for(let i=0;i<mesh.source.length;i++){
  src.push(mesh.source[i]);dst.push(mesh.dest[i]);
  if(i!==1&&i!==2)continue;
  const a=mesh.dest[i][1],b=mesh.dest[i+1][1],axis=unit(sub(b,a)),n=normal(axis);
  const flex=clamp(Math.abs(cross(unit(sub(mesh.dest[2][1],mesh.dest[1][1])),unit(sub(mesh.dest[3][1],mesh.dest[2][1])))),0,1);
  for(const u of [1/3,2/3]){
   src.push(mesh.source[i].map((v,j)=>add(v,mul(sub(mesh.source[i+1][j],v),u))));
   const w=Math.sin(Math.PI*u),amount=(i===1?.72:1.05)*w*(.35+.65*flex)*Math.sin(q-.75-i*.48+index*.31);
   dst.push(mesh.dest[i].map((v,j)=>{
    const p=add(v,mul(sub(mesh.dest[i+1][j],v),u));
    return j===1?p:add(p,mul(n,amount*(j===0?1:-1)));
   }));
  }
 }
 const triangles=makeTriangles(src,dst);
 return triangles.every(t=>!t.folded)?{source:src,dest:dst,triangles}:null;
}
export function menLegMesh(leg,p,phase=NaN,index=-1,side=-1){
 const base=menTextureMesh(leg.j,[p.hip,p.knee,p.ankle],30,.42,p.angle);
 if(!base)return null;
 const fabric=menLegFabricMesh(base,phase,index,side);
 return fabric?{...base,triangles:fabric.triangles,fabric}:base;
}
function triangleTransform(a,b){
 const u=sub(a[1],a[0]),v=sub(a[2],a[0]),x=sub(b[1],b[0]),y=sub(b[2],b[0]),det=cross(u,v);
 if(Math.abs(det)<1e-7)return null;
 const A=(x[0]*v[1]-y[0]*u[1])/det,B=(x[1]*v[1]-y[1]*u[1])/det,C=(y[0]*u[0]-x[0]*v[0])/det,D=(y[1]*u[0]-x[1]*v[0])/det;
 return [A,B,C,D,b[0][0]-A*a[0][0]-C*a[0][1],b[0][1]-B*a[0][0]-D*a[0][1]];
}
function drawTextureMesh(c,img,mask,mesh){
 if(!mesh)return false;
 for(const tri of mesh.triangles){
  const m=triangleTransform(tri.source,tri.dest);if(!m)return false;
  c.save();try{
   const center=mul(tri.dest.reduce(add,[0,0]),1/3),expanded=tri.dest.map(p=>add(p,mul(unit(sub(p,center)),.5)));
   polygon(c,expanded);c.clip();c.transform(...m);polygon(c,mask);c.clip();c.drawImage(img,0,0);
  }finally{c.restore();}
 }
 return true;
}
// Independent lower-limb underpainting, built from original measured
// cross sections. Never copy a hidden third limb or extrapolate its length.
// It sits behind the original skin/fabric texture and supplies only the
// inside of the joint where the two original strips separate on flexion.
export function walkLegArtGuide(rgba,width,height,joints,mask,limit=20){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<=0||height<=0||rgba?.length!==width*height*4||!Array.isArray(joints)||joints.length!==3||!joints.flat().every(Number.isFinite)||!Array.isArray(mask)||mask.length<3||!Number.isFinite(limit)||limit<4||limit>32)return null;
 const inside=([x,y])=>{
  let yes=false;
  for(let i=0,k=mask.length-1;i<mask.length;k=i++){
   const a=mask[i],b=mask[k];
   if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])yes=!yes;
  }return yes;
 };
 const rows=[];
 for(let bone=0;bone<2;bone++){
  const a=joints[bone],b=joints[bone+1],axis=unit(sub(b,a)),n=normal(axis),length=len(a,b);
  if(length<10)return null;
  const segment=[];
  for(const t of [.12,.38,.65,.88]){
   const center=add(a,mul(axis,length*t)),samples=[];
   for(let d=-limit;d<=limit;d+=.5){
    const point=add(center,mul(n,d)),x=Math.floor(point[0]),y=Math.floor(point[1]);
    if(x<0||x>=width||y<0||y>=height||!inside([x+.5,y+.5]))continue;
    const i=(y*width+x)*4;if(rgba[i+3]<225)continue;
    const rgb=[rgba[i],rgba[i+1],rgba[i+2]];
    samples.push({d,rgb,l:(rgb[0]+rgb[1]+rgb[2])/3});
   }
   // Choose the connected band nearest the anatomical axis. A separated
   // hand, strap or other leg cannot become part of the new artwork.
   const runs=[];
   for(const s of samples){const last=runs.at(-1);if(!last||s.d-last.at(-1).d>.76)runs.push([s]);else last.push(s);}
   const band=runs.filter(v=>v.length>=7).sort((a,b)=>Math.min(...a.map(s=>Math.abs(s.d)))-Math.min(...b.map(s=>Math.abs(s.d))))[0];
   if(!band||Math.min(...band.map(s=>Math.abs(s.d)))>3)return null;
   const lo=band[0].d,hi=band.at(-1).d;
   if(hi-lo<3)return null;
   const colors=band.slice().sort((a,b)=>a.l-b.l),color=q=>colors[Math.floor((colors.length-1)*q)].rgb;
   segment.push({t,lo:lo*.80,hi:hi*.80,shade:color(.22),base:color(.48),light:color(.72)});
  }
  rows.push(segment);
 }
 return rows;
}
export function walkLegArtPlan(joints,guide){
 if(!Array.isArray(joints)||joints.length!==3||!joints.flat().every(Number.isFinite)||!Array.isArray(guide)||guide.length!==2||guide.some(a=>a.length!==4||a.some(v=>![v.t,v.lo,v.hi,...v.shade,...v.base,...v.light].every(Number.isFinite)||v.hi<=v.lo)))return null;
 const [a,b,c]=joints,u=unit(sub(b,a)),v=unit(sub(c,b)),n=normal(u),q=normal(v),mid=unit(add(n,q));
 if(len(a,b)<10||len(b,c)<10||Math.hypot(...mid)<.5)return null;
 const g0=guide[0],g1=guide[1],jlo=Math.max(g0[3].lo,g1[0].lo),jhi=Math.min(g0[3].hi,g1[0].hi);
 if(jhi-jlo<1)return null;
 const scale=Math.min(1.2,1/Math.max(.6,Math.abs(dot(n,mid))));
 const joint={left:add(b,mul(mid,jlo*scale)),right:add(b,mul(mid,jhi*scale))};
 const rows=(k,from,to,normal)=>{
  const specs=guide[k],section=(center,g)=>({left:add(center,mul(normal,g.lo)),right:add(center,mul(normal,g.hi))});
  const interior=specs.map(g=>section(add(from,mul(sub(to,from),g.t)),g));
  return k===0?[section(from,specs[0]),...interior,joint]:[joint,...interior,section(to,specs[3])];
 };
 const first=rows(0,a,b,n),second=rows(1,b,c,q),panels=[];
 for(const [k,sections] of [first,second].entries())for(let i=0;i<sections.length-1;i++){
  const A=sections[i],B=sections[i+1],g=guide[k][Math.min(3,i)],p=(r,t)=>add(r.left,mul(sub(r.right,r.left),t));
  panels.push({outline:[A.left,B.left,B.right,A.right],shadow:[p(A,.65),p(B,.59),B.right,A.right],highlight:[p(A,.19),p(B,.20),p(B,.40),p(A,.37)],colors:g});
 }
 return {joint,panels};
}
export function drawWalkLegArt(c,joints,guide){
 const p=walkLegArtPlan(joints,guide);if(!p)return false;
 const rgb=v=>'rgb('+v.map(x=>Math.round(x)).join(',')+')';
 c.save();try{
  for(const panel of p.panels){
   polygon(c,panel.outline);c.fillStyle=rgb(panel.colors.base);c.fill();
   polygon(c,panel.shadow);c.fillStyle=rgb(panel.colors.shade);c.fill();
   polygon(c,panel.highlight);c.fillStyle=rgb(panel.colors.light);c.fill();
  }
 }finally{c.restore();}
 return true;
}
// Share the already shipped two-bone texture skinning with the four
// original anime walkers. Each leg has its own source artwork and shoe.
export function drawWalkArticulatedLeg(c,img,mask,source,target,angle=0,parts=null){
 const mesh=menTextureMesh(source,target,34,.65,angle);
 if(!mesh)return false;
 // The shoe is its own rigid drawing, rather than a bent continuation
 // of the trouser/shin texture. A two-pixel overlap closes the cuff.
 if(parts?.guide)drawWalkLegArt(c,target,parts.guide);
 if(!drawTextureMesh(c,img,parts?.legMask??mask,mesh))return false;
 if(parts?.shoeMask)rotated(c,img,parts.shoeMask,source[2],target[2],angle);
 return true;
}
function legDraw(c,img,l,p,mask,phase,index,side,guide=null){
 if(guide)drawWalkLegArt(c,[p.hip,p.knee,p.ankle],guide);
 // Preserve the existing rigid-segment route as a fallback for damaged
 // geometry; never omit a leg or a shoe.
 if(!drawTextureMesh(c,img,mask.leg,menLegMesh(l,p,phase,index,side))){
  patch(c,img,l.cut[0],l.j[0],l.j[1],p.hip,p.knee);
  patch(c,img,l.cut[1],l.j[1],l.j[2],p.knee,p.ankle);
 }
 rotated(c,img,mask.shoe,l.j[2],p.ankle,p.angle);
}
// Keep the head steadier than the pelvis without shortening the neck or
// detaching the sleeve. Only subtle secondary motion over the IK gait.
// Measured mean pelvic heights from the two complete original cycles.
export function menUpperBands(index,p){
 const d=MEN[index];if(!d||!p)return [];
 const phase=2*Math.PI*p.phase/PERIOD,neutral=index===0?-4.17:-4.95;
 const headY=4.8*Math.tanh(.72*(neutral-p.bodyY)/4.8);
 const headX=.85*Math.sin(phase+.4+index*.29)-.48*p.bodyX;
 const shoulderX=1.1*Math.sin(phase+.8+index*.29),shoulderY=headY*.48;
 const nodes=[[0,headX,headY],[58,headX,headY],[index===0?74:72,shoulderX,shoulderY],[116,shoulderX*.20,shoulderY*.20],[135,0,0],[d.height,0,0]];
 // Smooth the torso deformation between the unchanged anatomical
 // anchors. Short affine bands approximate the curve during preparation.
 const slopes=nodes.map((n,i)=>[1,2].map(j=>{
  if(i===0||i===nodes.length-1)return 0;
  const a=(n[j]-nodes[i-1][j])/(n[0]-nodes[i-1][0]),b=(nodes[i+1][j]-n[j])/(nodes[i+1][0]-n[0]);
  return a*b>0?2*a*b/(a+b):0;
 }));
 const segments=[];let blend=.55;
 for(let i=0;i<nodes.length-1;i++){
  const a=nodes[i],b=nodes[i+1],h=b[0]-a[0],at=y=>{
   const u=(y-a[0])/h,u2=u*u,u3=u2*u;
   return [1,2].map((j,k)=>{
    const linear=mix(a[j],b[j],u),curve=(2*u3-3*u2+1)*a[j]+(u3-2*u2+u)*h*slopes[i][k]+(-2*u3+3*u2)*b[j]+(u3-u2)*h*slopes[i+1][k];
    return [linear,curve-linear];
   });
  };
  const cuts=a[1]===b[1]&&a[2]===b[2]?[a[0],b[0]]:[a[0],Math.round(a[0]+h/3),Math.round(a[0]+2*h/3),b[0]];
  for(let j=1;j<cuts.length;j++){
   const y=cuts[j-1],end=cuts[j],span=end-y,p0=at(y),p1=at(end);
   const base=1+(p1[1][0]-p0[1][0])/span,extra=(p1[1][1]-p0[1][1])/span;
   // One common blend preserves shared boundaries and scale limits.
   if(extra>0)blend=Math.min(blend,Math.max(0,(1.159-base)/extra));
   if(extra<0)blend=Math.min(blend,Math.max(0,(.881-base)/extra));
   segments.push({y,end,p0,p1});
  }
 }
 return segments.map(({y,end,p0,p1})=>{
  const [x,dy]=p0.map(([a,b])=>a+blend*b),[nx,ny]=p1.map(([a,b])=>a+blend*b),span=end-y,shear=(nx-x)/span,scaleY=1+(ny-dy)/span;
  return {y,end,shear,scaleY,xOffset:p.bodyX+x-shear*y,yOffset:p.bodyY+dy-(scaleY-1)*y};
 });
}
export function menUpperPoint(index,p,point,bands=menUpperBands(index,p)){
 const b=bands.find(v=>point[1]>=v.y&&point[1]<=v.end);
 return b?[point[0]+b.shear*point[1]+b.xOffset,point[1]*b.scaleY+b.yOffset]:add(point,[p.bodyX,p.bodyY]);
}
// Measured relative elbow flexion, CMU 07_01.bvh frames 55..186.
// Signed angle from projected upper arm to forearm, mirrored on the
// second identity, with the endpoint drift removed. Centering preserves
// each drawing's own resting elbow angle and its bone lengths.
const MEN_ELBOW_TRACKS=[[0.0942128,0.0705918,0.0589399,0.069934,0.0951352,0.1259787,0.1826852,0.2596501,0.3670053,0.4246864,0.5026163,0.5522191,0.6155711,0.6815182,0.7306958,0.7510041,0.7150049,0.6126256,0.502125,0.4244235,0.3661495,0.2964036,0.2343052,0.1388731],[-0.7471422,-0.7452835,-0.7447992,-0.7321111,-0.6861589,-0.6240269,-0.576981,-0.5607145,-0.573603,-0.600558,-0.5977158,-0.5662054,-0.5340082,-0.4301619,-0.313909,-0.2240767,-0.2121512,-0.2479176,-0.3242172,-0.3683033,-0.4708353,-0.5740501,-0.6339373,-0.7120259]].map(values=>{
 const mid=(Math.max(...values)+Math.min(...values))/2;
 const amplitude=Math.max(...values)-mid;
 const v=values.map(x=>(x-mid)/Math.max(amplitude,1e-6));
 const slopes=v.map((x,i)=>{const a=x-v[(i+23)%24],b=v[(i+1)%24]-x;return a*b>0?2*a*b/(a+b):0;});
 return {v,slopes};
});
export function menElbowBend(phase,index){
 const track=MEN_ELBOW_TRACKS[index];if(!track||!Number.isFinite(phase))return NaN;
 const f=(phase-Math.floor(phase))*24,i=Math.min(23,Math.floor(f)),j=(i+1)%24,u=f-i,u2=u*u,u3=u2*u;
 const a=track.v[i],b=track.v[j],m=track.slopes[i],n=track.slopes[j];
 const measured=clamp((2*u3-3*u2+1)*a+(u3-2*u2+u)*m+(-2*u3+3*u2)*b+(u3-u2)*n,Math.min(a,b),Math.max(a,b));
 const prior=.09*Math.sin(2*Math.PI*phase+.55+index*.35);
 return mix(prior,.09*measured,.8);
}
export function menArmJoints(index,p){
 const src=MEN_MESH_MASKS[index].arm,shoulder=menUpperPoint(index,p,src[0]);
 const elbow=add(shoulder,rotate(sub(src[1],src[0]),p.armAngle));
 const bend=menElbowBend(p.phase/PERIOD,index);
 const wrist=add(elbow,rotate(sub(src[2],src[1]),p.armAngle+bend));
 return [shoulder,elbow,wrist];
}
// The visible hand follows the forearm, with a small delayed wrist
// rotation. Rotate the wrist section and the distal hand as one connected
// part; keep the elbow, shoulder and hand length fixed. The original source
// pixels remain intact, and uncertain mesh geometry retains the old route.
export function menArmMesh(index,p,guide=null){
 const src=MEN_MESH_MASKS[index]?.arm;if(!src||!p)return null;
 const joints=menArmJoints(index,p),mesh=menTextureMesh(src,joints,18,.9);
 if(!mesh)return null;
 const phase=2*Math.PI*p.phase/PERIOD,angle=.055*Math.sin(phase-.42+index*.35)-.018*Math.sin(2*phase-.9+index*.35);
 const wrist=joints[2],flex=.04*Math.sin(phase-.95+index*.47)+.012*Math.sin(2*phase+.6);
 // Distal hand curl, independently of the wrist; no invented hidden digits.
 const build=amount=>mesh.dest.map((row,i)=>i<3?row:row.map(v=>add(wrist,rotate(sub(v,wrist),angle+(i===mesh.dest.length-1?amount:0)))));
 let dest=build(flex),triangles=makeTriangles(mesh.source,dest),handFlex=flex;
 if(triangles.some(t=>t.folded)){dest=build(0);triangles=makeTriangles(mesh.source,dest);handFlex=0;}
 if(!triangles.every(t=>!t.folded))return mesh;
 const fingers=menFingerMesh(mesh.source,dest,wrist,phase,index,guide);
 return {...mesh,dest,triangles:fingers?[...triangles.slice(0,12),...fingers.triangles]:triangles,wristAngle:angle,handFlex,...(fingers?{fingers}: {})};
}
// The authored profile art exposes curled fingertip groups rather than five
// isolated silhouettes. Articulate the distal regions without moving the wrist.
export function menFingerMesh(source,dest,wrist,phase,index,guide=null){
 if(!source||!dest||source.length!==5||dest.length!==5||!wrist||!Number.isFinite(phase)||!MEN[index])return null;
 const columns=guide?.digits?.length?[0,1/6,1/3,.5,2/3,5/6,1]:[0,.25,.5,.75,1],levels=guide?.digits?.length?[0,.2,.4,.6,.8,1]:[0,.28,.57,.8,1];
 const interp=(r,q)=>{if(q===0||q===.5||q===1)return r[q*2].slice();const i=Math.floor(q*2),u=q*2-i;return [mix(r[i][0],r[i+1][0],u),mix(r[i][1],r[i+1][1],u)];};
 const point=(rows,q,u)=>{const a=interp(rows[3],q),b=interp(rows[4],q);return u===0?a:u===1?b:[mix(a[0],b[0],u),mix(a[1],b[1],u)];};
 const src=levels.map(u=>columns.map(q=>point(source,q,u)));
 const amount=[.035*Math.sin(phase-.7+index*.46),.027*Math.sin(phase-1.3+index*.63)];
 const axis=unit(sub(dest[4][1],wrist)),side=normal(axis);
 const dst=levels.map((u,i)=>columns.map((q,j)=>{
  const p=point(dest,q,u),bend=mix(amount[0],amount[1],smooth(q))*smooth(u);
  if(u===0)return p;
  let target=add(wrist,rotate(sub(p,wrist),bend));
  // Each confirmed digit has its own proximal and distal joint. The root
  // stays attached to the hand; two linked rotations replace a tip-only shift.
  // Only individually identified tips receive an additional local flex.
  // A narrow smooth weight fades at the observed root and between digits.
  for(let k=0;k<(guide?.digits?.length??0);k++){
   const d=guide.digits[k],v=sub(src[i][j],guide.wrist),along=dot(v,guide.axis),across=dot(v,guide.normal);
   const delta=menDigitBend(d,along,across,phase,k,index);
   target=add(target,add(mul(axis,delta[0]),mul(side,delta[1])));
  }
  return target;
 }));
 const triangles=makeTriangles(src,dst);
 return triangles.every(t=>!t.folded)?{source:src,dest:dst,triangles,amount,visibleDigits:guide?.digits?.length??0}:null;
}
// Locate independently visible fingertips on the actual exposed hand.
// The source is monochrome; use opacity, a restrained luminance floor,
// the authored arm mask and the anatomical forearm projection together.
// A broad unbroken profile is not assigned imaginary individual digits.
export function menVisibleDigitGuide(rgba,index){
 const d=MEN[index],j=MEN_MESH_MASKS[index]?.arm;
 if(!d||!j||!rgba||rgba.length!==d.width*d.height*4)return null;
 const wrist=j[2],axis=unit(sub(j[2],j[1])),n=normal(axis),poly=d.arm.poly;
 const inside=(x,y)=>{
  let hit=false;for(let i=0,k=poly.length-1;i<poly.length;k=i++){
   const a=poly[i],b=poly[k];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit;
  }return hit;
 };
 const bins=new Array(25).fill(-Infinity),counts=new Array(25).fill(0);
 for(let y=Math.max(0,Math.floor(wrist[1]-6));y<=Math.min(d.height-1,Math.ceil(wrist[1]+19));y++)for(let x=Math.max(0,Math.floor(wrist[0]-19));x<=Math.min(d.width-1,Math.ceil(wrist[0]+9));x++){
  if(!inside(x+.5,y+.5))continue;
  const p=(y*d.width+x)*4,light=(rgba[p]+rgba[p+1]+rgba[p+2])/3;
  if(rgba[p+3]<225||light<105)continue;
  const v=sub([x+.5,y+.5],wrist),a=dot(v,axis),b=dot(v,n),k=Math.round(b)+12;
  if(a<2||a>19||k<0||k>=bins.length)continue;
  bins[k]=Math.max(bins[k],a);counts[k]++;
 }
 const digits=[];
 for(let k=2;k<bins.length-2;k++){
  if(!Number.isFinite(bins[k])||bins[k]<7||counts[k]<3||bins[k]<bins[k-1]||bins[k]<bins[k+1])continue;
  // Distinct tips must have a real indentation on both sides.
  const left=Math.min(bins[k-1],bins[k-2]),right=Math.min(bins[k+1],bins[k+2]);
  if(bins[k]-left<1.25||bins[k]-right<1.25)continue;
  if(!Number.isFinite(left)&&!Number.isFinite(right)&&counts[k]<4)continue;
  const candidate={side:k-12,tip:bins[k],root:Math.max(2,bins[k]-5),radius:2.5};
  if(digits.some(v=>Math.abs(v.side-candidate.side)<3))continue;
  digits.push(candidate);
 }
 return digits.length>=2&&digits.length<=4?{wrist,axis,normal:n,digits}:null;
}
// Articulate an exposed digit with two linked joints. The displacement is
// measured in the hand's local longitudinal and transverse coordinates.
// Interpolate only the part beyond the joint, with a fixed palm attachment.
export function menDigitBend(d,along,across,phase,k,index){
 if(!d||![d.root,d.tip,d.side,d.radius,along,across,phase,k,index].every(Number.isFinite)||d.tip-d.root<2||d.radius<=0)return [0,0];
 const length=d.tip-d.root,mid=length*.54,z=clamp(along-d.root,0,length),weight=1-smooth(Math.abs(across-d.side)/d.radius);
 if(z<=0||weight<=0)return [0,0];
 const a=(.10+.025*(index===0?1:0))*Math.sin(phase-.85-k*.83+index*.39);
 const b=.12*Math.sin(phase-1.42-k*.61+index*.52);
 const first=Math.min(z,mid),second=Math.max(0,z-mid);
 const x=first*Math.cos(a)+second*Math.cos(a+b)-z;
 const y=first*Math.sin(a)+second*Math.sin(a+b);
 return [clamp(x,-.35,.35)*weight,clamp(y,-1.05,1.05)*weight];
}
// Source windows hand-annotated from the two separate profile drawings.
// The first has a trailing exposed hand, the other a pocketed hand.
// Find light connected finger ridges only within these source windows.
// A missing or fused tip is never replaced with invented skin geometry.
export function menNearDigitGuide(rgba,index){
 const d=MEN[index];if(!d||!rgba||rgba.length!==d.width*d.height*4)return null;
 const spec=index===0?{wrist:[111,134],axis:[-.10,1],rect:[101,124,131,153]}:{wrist:[84,111],axis:[-.56,.83],rect:[70,91,109,130]};
 const axis=unit(spec.axis),n=normal(axis),wrist=spec.wrist,[x0,x1,y0,y1]=spec.rect;
 const bins=new Array(23).fill(-Infinity),counts=new Array(23).fill(0);
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
  const i=(y*d.width+x)*4,light=(rgba[i]+rgba[i+1]+rgba[i+2])/3;
  if(rgba[i+3]<225||light<116)continue;
  const v=sub([x+.5,y+.5],wrist),a=dot(v,axis),b=dot(v,n),k=Math.round(b)+11;
  if(k<0||k>=bins.length||a<1.5||a>18)continue;
  bins[k]=Math.max(bins[k],a);counts[k]++;
 }
 const digits=[];
 for(let k=2;k<bins.length-2;k++){
  const tip=bins[k];if(!Number.isFinite(tip)||tip<4.5||counts[k]<2||tip<bins[k-1]||tip<bins[k+1])continue;
  if(tip-Math.min(bins[k-1],bins[k-2])<.9||tip-Math.min(bins[k+1],bins[k+2])<.9)continue;
  if(digits.some(v=>Math.abs(v.side-(k-11))<2.5))continue;
  digits.push({side:k-11,tip,root:Math.max(1.5,tip-6),radius:1.9});
 }
 return digits.length>=1&&digits.length<=4?{wrist,axis,normal:n,digits,rect:spec.rect}:null;
}
// The near sleeve is part of the authored torso. Counter-swing only
// its measured region; preserve the pocket contact, hip and backpack.
const NEAR_ARM=[
 {xs:[86,110,136],ys:[64,92,116,136,148,160],weights:[0,.35,.75,1,1,0],gain:12},
 {xs:[80,99,130],ys:[62,86,105,124,139],weights:[0,.40,1,0,0],gain:8}
];
// The two visible near sleeves have different mechanics. The backpack
// walker has a free wrist, while the coat walker retains the pocket
// contact. Solve a two-bone chain from authored joint landmarks, then
// transfer the bounded joint displacements into the existing texture.
const MEN_NEAR_JOINTS=[
 [[90,72],[105,105],[112,132]],
 [[86,70],[103,98],[82,118]]
];
export function menNearJoints(index,p){
 const src=MEN_NEAR_JOINTS[index];if(!src||!p||!Number.isFinite(p.phase)||!Number.isFinite(p.armAngle))return null;
 const [root,elbow,wrist]=src,a=sub(elbow,root),b=sub(wrist,elbow),l1=len(root,elbow),l2=len(elbow,wrist);
 const phase=p.phase/PERIOD,angle=clamp(-.29*(p.armAngle+.12),-.12,.12);
 const bend=menElbowBend(phase+.5,index)*.70;
 let target,mid;
 if(index===0){
  mid=add(root,rotate(a,angle));
  target=add(mid,rotate(b,angle+bend));
 }else{
  // A pocketed hand remains in contact. Small shoulder rotation is
  // accommodated by the elbow and an almost fixed hand, never a pull
  // across the pocket or an independent rotation of the hand image.
  target=add(wrist,[.20*Math.sin(2*Math.PI*phase-.8),.15*Math.sin(2*Math.PI*phase-1.2)]);
  const ray=sub(target,root),d=Math.hypot(...ray);
  if(d<Math.abs(l1-l2)+.01||d>l1+l2-.01)return null;
  const u=unit(ray),x=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-x*x));
  const sign=Math.sign(cross(ray,a))||1;
  mid=add(add(root,mul(u,x)),mul(normal(u),sign*h));
 }
 return {source:src,joints:[root.slice(),mid,target],elbow:sub(mid,elbow),wrist:sub(target,wrist)};
}
export function menNearArmMesh(index,p,band,garment=false,handGuide=null){
 const guide=NEAR_ARM[index];
 if(!guide||!p||!band||!Number.isFinite(p.armAngle)||!Number.isFinite(band.y)||!Number.isFinite(band.end)||band.end<=band.y)return null;
 const {xs,ys,weights,gain}=guide;
 if(band.end<=ys[0]||band.y>=ys.at(-1))return null;
 const amount=clamp(-gain*(p.armAngle+.12),-3,3);
 // A small vertical counter-motion follows the recorded elbow cycle half a
 // stride later. Only the interior fabric moves; shoulder, pocket and
 // backpack boundaries retain their authored coordinates.
 const rise=Number.isFinite(p.phase)?clamp(7*menElbowBend(p.phase/PERIOD+.5,index),-.65,.65):0;
 if(!garment&&Math.abs(amount)<1e-8&&Math.abs(rise)<1e-8)return null;
 const weight=y=>{
  if(y<=ys[0]||y>=ys.at(-1))return 0;
  let i=0;while(y>ys[i+1])i++;
  const u=(y-ys[i])/(ys[i+1]-ys[i]);
  return mix(weights[i],weights[i+1],.45*u+.55*smooth(u));
 };
 // Subdivide only changing fabric, not the fixed pocket or flat intervals.
 const knots=ys.flatMap((y,i)=>{
  const next=ys[i+1];if(next===undefined||weights[i]===weights[i+1])return [y];
  return [y,Math.round(y+(next-y)/3),Math.round(y+2*(next-y)/3)];
 });
 // The backpack fabric / trailing coat have separate inertia, inside the
 // authored outline. The shoulder, sleeve control and pocket stay fixed.
 const cloth=index===0?{x:124,top:72,peak:105,end:137,ax:1.35,ay:.62}:{x:115,top:99,peak:125,end:139,ax:1.75,ay:.75};
 const phase=Number.isFinite(p.phase)?2*Math.PI*p.phase/PERIOD:0;
 const flutter=cloth.ax*Math.sin(2*phase-.75+index*.6),flutterY=cloth.ay*Math.sin(2*phase-1.4+index*.4);
 const clothWeight=y=>y<=cloth.top||y>=cloth.end?0:y<=cloth.peak?smooth((y-cloth.top)/(cloth.peak-cloth.top)):smooth((cloth.end-y)/(cloth.end-cloth.peak));
 // First man's trailing hand below cuff; second man's exposed pocket
 // hand. Independent small movement, taper to the original attachment.
 const hand=index===0?{left:103,x:113,right:123,top:130,peak:142,end:154}:{left:70,x:82,right:92,top:109,peak:121,end:132};
 const handX=(index===0?.72:.46)*Math.sin(phase-1.05+index*.7),handY=(index===0?.42:.28)*Math.sin(phase-1.42+index*.6);
 const bell=(v,lo,mid,hi)=>v<=lo||v>=hi?0:v<=mid?smooth((v-lo)/(mid-lo)):smooth((hi-v)/(hi-mid));
 const chain=garment?menNearJoints(index,p):null;
 const near=chain?chain.source.slice(1):[];
 // Refine only the visible hand window during preparation of the fixed
 // gait atlas. No extra per-frame canvas or additional animation phases.
 const fingerNodes=garment&&handGuide?handGuide.digits.flatMap(d=>{
  const a=add(handGuide.wrist,add(mul(handGuide.axis,d.root),mul(handGuide.normal,d.side)));
  const b=add(handGuide.wrist,add(mul(handGuide.axis,d.tip),mul(handGuide.normal,d.side)));
  return [a,mul(add(a,b),.5),b];
 }):[];
 const columns=garment?[...new Set([...xs,cloth.x,hand.left,hand.x,hand.right,...near.flatMap(v=>[v[0]-6,v[0],v[0]+6]),...fingerNodes.flatMap(v=>[Math.round(v[0])-2,Math.round(v[0]),Math.round(v[0])+2])])].sort((a,b)=>a-b):xs;
 const extra=garment?[cloth.top,Math.round((cloth.top+cloth.peak)/2),cloth.peak,Math.round((cloth.peak+cloth.end)/2),cloth.end,hand.top,Math.round((hand.top+hand.peak)/2),hand.peak,Math.round((hand.peak+hand.end)/2),hand.end,...near.flatMap(v=>[v[1]-8,v[1],v[1]+8]),...fingerNodes.flatMap(v=>[Math.round(v[1])-1,Math.round(v[1]),Math.round(v[1])+1])]:[];
 const rows=[band.y,...[...new Set([...knots,...extra])].filter(y=>y>band.y&&y<band.end).sort((a,b)=>a-b),band.end];
 const source=rows.map(y=>columns.map(x=>[x,y]));
 const dest=rows.map(y=>columns.map(x=>{
  const arm=x<xs[0]||x>xs[2]?0:x<=xs[1]?(x-xs[0])/(xs[1]-xs[0]):(xs[2]-x)/(xs[2]-xs[1]);
  const clothMix=garment?bell(x,xs[1],cloth.x,xs[2])*clothWeight(y):0;
  const grip=garment?bell(x,hand.left,hand.x,hand.right)*bell(y,hand.top,hand.peak,hand.end):0;
  // The joint chain controls the sleeve interior independently of its
  // outer fixed seam. Taper each influence in two dimensions and preserve
  // the authored shoulder, bag and pocket. Keep the previous local warp
  // as a reduced secondary fabric motion rather than double-counting it.
  const taper=bell(x,columns[0],xs[1],columns.at(-1));
  const ew=chain?bell(y,near[0][1]-20,near[0][1],near[0][1]+20)*bell(x,near[0][0]-16,near[0][0],near[0][0]+16)*taper:0;
  const ww=chain?bell(y,near[1][1]-13,near[1][1],near[1][1]+13)*bell(x,near[1][0]-14,near[1][0],near[1][0]+14)*taper:0;
  const jointX=chain?clamp(.65*(chain.elbow[0]*ew+chain.wrist[0]*ww),-2.2,2.2):0;
  const jointY=chain?clamp(.65*(chain.elbow[1]*ew+chain.wrist[1]*ww),-1.4,1.4):0;
  const secondary=chain?.72:1;
  let digitX=0,digitY=0;
  if(garment&&handGuide){
   const v=sub([x,y],handGuide.wrist),along=dot(v,handGuide.axis),across=dot(v,handGuide.normal);
   const [l,r,t,b]=handGuide.rect,edge=bell(x,l,(l+r)/2,r)*bell(y,t,(t+b)/2,b);
   // Pocketed fingers move less; keep the contact with the pocket seam.
   const strength=(index===0?1:.44)*edge;
   for(let i=0;i<handGuide.digits.length;i++){
    const delta=menDigitBend(handGuide.digits[i],along,across,phase+.24,i,index);
    digitX+=(handGuide.axis[0]*delta[0]+handGuide.normal[0]*delta[1])*strength;
    digitY+=(handGuide.axis[1]*delta[0]+handGuide.normal[1]*delta[1])*strength;
   }
  }
  return [x+amount*weight(y)*arm*secondary+flutter*clothMix+handX*grip+jointX+digitX,y+rise*weight(y)*arm*secondary+flutterY*clothMix+handY*grip+jointY+digitY];
 }));
 const triangles=makeTriangles(source,dest);
 return triangles.every(t=>!t.folded)?{source,dest,triangles,left:columns[0],right:columns.at(-1),amount,rise,flutter,flutterY,handX,handY,chain,visibleDigits:handGuide?.digits.length??0}:garment&&handGuide?menNearArmMesh(index,p,band,true):garment?menNearArmMesh(index,p,band,false):null;
}
// Offset the three clip edges outward by the same small distance.
// The enclosing existing band clip still owns the final raster rows.
function menExpandedTriangle(points){
 const sign=Math.sign(area(...points));
 return points.map((v,i)=>{
  const prev=points[(i+2)%3],next=points[(i+1)%3];
  const a=mul(normal(unit(sub(v,prev))),-sign),b=mul(normal(unit(sub(next,v))),-sign);
  return add(v,mul(add(a,b),.75/Math.max(.08,1+dot(a,b))));
 });
}
// CMU 07_01.bvh, centered local Head+Neck1 X rotation, 24
// periodic samples. Transfer a restrained planar nod onto the actual
// profile artwork; this is not a reconstructed 3D head.
const MEN_HEAD_TRACK=[-3.246,-3.233,-3.644,-2.657,-1.633,-1.476,-.474,.685,2.919,3.275,2.39,1.686,2.336,2.991,3.15,2.606,2.427,.479,1.094,1.15,.045,-1.381,-2.786,-3.174];
const headMean=MEN_HEAD_TRACK.reduce((a,b)=>a+b,0)/24;
const headSlopes=MEN_HEAD_TRACK.map((v,i)=>{
 const a=v-MEN_HEAD_TRACK[(i+23)%24],b=MEN_HEAD_TRACK[(i+1)%24]-v;
 return a*b>0?2*a*b/(a+b):0;
});
export function menHeadAngle(phase,index){
 if(!MEN[index]||!Number.isFinite(phase))return NaN;
 const q=phase+(index?.19:0),f=(q-Math.floor(q))*24,i=Math.min(23,Math.floor(f)),j=(i+1)%24,u=f-i,u2=u*u,u3=u2*u;
 const a=MEN_HEAD_TRACK[i],b=MEN_HEAD_TRACK[j],m=headSlopes[i],n=headSlopes[j];
 const v=clamp((2*u3-3*u2+1)*a+(u3-2*u2+u)*m+(-2*u3+3*u2)*b+(u3-u2)*n,Math.min(a,b),Math.max(a,b));
 return clamp((v-headMean)*(index?.40:.48)*Math.PI/180,-.032,.032);
}
export function menHeadMesh(index,p){
 const d=MEN[index];if(!d||!p)return null;
 const angle=menHeadAngle(p.phase/PERIOD,index);if(!Number.isFinite(angle))return null;
 // The two neck pivots were located on the original profile drawings.
 // The face and hair above row 36 rotate rigidly; the neck blends to the
 // unchanged row 58 before the shoulder and independent sleeve begin.
 const pivot=[index?67:68,43],xs=[0,pivot[0],d.width],ys=[0,36,43,50,58];
 const source=ys.map(y=>xs.map(x=>[x,y]));
 const dest=source.map(row=>row.map(v=>{
  const w=1-smooth((v[1]-36)/22);
  if(w===0)return v.slice();
  const r=add(pivot,rotate(sub(v,pivot),angle));
  return [mix(v[0],r[0],w),mix(v[1],r[1],w)];
 }));
 const triangles=makeTriangles(source,dest);
 return triangles.every(t=>!t.folded)?{source,dest,triangles,angle,pivot}:null;
}
// Only the authored hair cap above the face receives secondary motion.
 // The eye, jaw and neck remain on the exact established head transform.
export function menHairMesh(index,p){
 const base=menHeadMesh(index,p),d=MEN[index];if(!base||!d)return null;
 const phase=2*Math.PI*p.phase/PERIOD,dx=(index?.95:1.25)*Math.sin(2*phase-.85+index*.56),dy=.65*Math.sin(2*phase-1.28+index*.47);
 const xs=[0,43,56,69,86,99,115,d.width],ys=[0,7,13,20,28,36,43,50,58];
 const source=ys.map(y=>xs.map(x=>[x,y]));
 const dest=source.map(row=>row.map(([x,y])=>{
  const side=smooth((x-72)/14)*(1-smooth((x-86)/29)),weight=side*(1-smooth(y/20));
  const a=[x+dx*weight,y+dy*weight],w=1-smooth((y-36)/22);
  const v=add(base.pivot,rotate(sub(a,base.pivot),base.angle));
  return [mix(a[0],v[0],w),mix(a[1],v[1],w)];
 }));
 const triangles=makeTriangles(source,dest);
 return triangles.every(t=>!t.folded)?{source,dest,triangles,angle:base.angle,pivot:base.pivot,dx,dy}:base;
}
function drawMenUpper(c,img,d,band,index,p,handGuide=null){
 if(band.y===0&&band.end===58){
  const mesh=menHairMesh(index,p);
  if(mesh&&drawTextureMesh(c,img,[[0,0],[d.width,0],[d.width,58],[0,58]],mesh))return;
 }
 const edge=d.arm.edge,first=edge[0],last=edge.at(-1);
 const paint=()=>{
  polygon(c,d.upper);c.clip();
  polygon(c,[[0,0],[d.width,0],[d.width,d.height],[last[0],d.height],...edge.slice().reverse(),[0,first[1]]]);c.clip();c.drawImage(img,0,0);
 };
 const mesh=menNearArmMesh(index,p,band,true,handGuide);
 if(!mesh){paint();return;}
 const transforms=mesh.triangles.map(t=>triangleTransform(t.source,t.dest));
 if(transforms.some(v=>!v)){paint();return;}
 c.save();try{
  c.beginPath();c.rect(-24,-24,mesh.left+24+.75,d.height+48);
  c.rect(mesh.right-.75,-24,d.width+24-mesh.right+.75,d.height+48);c.clip();paint();
 }finally{c.restore();}
 for(let i=0;i<mesh.triangles.length;i++){
  c.save();try{polygon(c,menExpandedTriangle(mesh.triangles[i].dest));c.clip();c.transform(...transforms[i]);paint();}finally{c.restore();}
 }
}
// Reconstruct the narrow jacket strip hidden behind the swinging far sleeve.
// Artist-traced limits are separate for each walker. Sample only the
// original adjacent opaque coat, not a generic skin or costume color.
// The underlay cannot introduce a second silhouette or a third limb.
export function menGarmentUnderlay(rgba,index){
 const d=MEN[index];if(!d||!rgba||rgba.length!==d.width*d.height*4)return null;
 const bounds=index===0?[[70,53,65],[84,51,64],[102,50,60],[119,51,57],[128,55,55]]:[[68,53,65],[84,50,63],[101,49,58],[115,50,55],[124,54,54]];
 const out=new Uint8ClampedArray(rgba.length);let count=0;
 for(let j=1;j<bounds.length;j++){
  const a=bounds[j-1],b=bounds[j];
  for(let y=a[0];y<b[0];y++){
   const u=(y-a[0])/(b[0]-a[0]),lo=Math.ceil(mix(a[1],b[1],u)),hi=Math.floor(mix(a[2],b[2],u));
   for(let x=lo;x<=hi;x++){
    const k=(y*d.width+x)*4;if(rgba[k+3]<128)continue;
    let src=-1;
    for(const dx of [15,18,21,24,12]){
     const q=(y*d.width+x+dx)*4,l=(rgba[q]+rgba[q+1]+rgba[q+2])/3;
     if(rgba[q+3]>=250&&l>=24&&l<=155){src=q;break;}
    }
    if(src<0)continue;
    for(let c=0;c<3;c++)out[k+c]=rgba[src+c];
    // Keep the original coverage so this hidden patch never extends past
    // the authored figure. Narrow feather at the garment-side boundary.
    out[k+3]=Math.min(rgba[k+3],Math.round(255*Math.min(1,(hi-x+1)/2)));count++;
   }
  }
 }
 return count>=30?out:null;
}
// Authored hidden ring/little finger outlines. The reference shows a
// profile hand, not the back of all five fingers. Keep the visible hand
// texture in front and supply only the two occluded anatomical surfaces.
export function menHiddenHandGuide(rgba,index){
 const d=MEN[index],j=MEN_MESH_MASKS[index]?.arm;
 if(!d||!j||!rgba||rgba.length!==d.width*d.height*4)return null;
 const wrist=j[2],axis=unit(sub(wrist,j[1])),n=normal(axis),samples=[];
 for(let y=Math.max(0,Math.floor(wrist[1]-5));y<=Math.min(d.height-1,wrist[1]+17);y++)for(let x=Math.max(0,wrist[0]-17);x<=Math.min(d.width-1,wrist[0]+8);x++){
  const i=(y*d.width+x)*4,l=(rgba[i]+rgba[i+1]+rgba[i+2])/3;
  if(rgba[i+3]<240||l<125||l>250)continue;
  const v=sub([x+.5,y+.5],wrist),a=dot(v,axis),b=dot(v,n);
  if(a>=2&&a<=16&&Math.abs(b)<=6)samples.push({a,b,rgb:[rgba[i],rgba[i+1],rgba[i+2]],l});
 }
 if(samples.length<12)return null;
 const along=samples.map(v=>v.a).sort((a,b)=>a-b),across=samples.map(v=>v.b).sort((a,b)=>a-b);
 const length=along[Math.floor((along.length-1)*.90)],lo=across[Math.floor((across.length-1)*.10)],hi=across[Math.floor((across.length-1)*.90)];
 if(length<6||hi-lo<2.5||hi-lo>11)return null;
 const colors=samples.slice().sort((a,b)=>a.l-b.l);
 return {length,lo,hi,light:colors[Math.floor((colors.length-1)*.65)].rgb,shade:colors[Math.floor((colors.length-1)*.20)].rgb};
}
// Two independent new anatomical outlines, each built from two connected
// phalanges. They are intentionally behind the existing visible artwork.
// No new arm, palm, or duplicate silhouette is drawn.
export function menHiddenFingerPose(guide,phase,index){
 if(!guide||![guide.length,guide.lo,guide.hi,phase].every(Number.isFinite)||!MEN[index]||guide.length<6||guide.hi-guide.lo<2.5)return [];
 const span=guide.hi-guide.lo,open=.5+.5*Math.sin(phase-.9+index*.55);
 return [0,1].map(i=>{
  const root=[guide.length*.37,guide.lo+span*(.25+i*.23)],l=guide.length*(i===0?.56:.46);
  const a=(.12+.12*open)*(i===0?-1:1),b=a+(i===0?-.20:-.30)*(1-open);
  const middle=add(root,[l*.56*Math.cos(a),l*.56*Math.sin(a)]),tip=add(middle,[l*.44*Math.cos(b),l*.44*Math.sin(b)]);
  // A restrained, tapered silhouette matching the scale of the original hand.
  const width=Math.min(1.24,span*.23)*(i===0?1:.83),axis=unit(sub(tip,root)),n=normal(axis);
  const outline=[add(root,mul(n,width)),add(middle,mul(n,width*.9)),add(tip,mul(n,width*.44)),add(tip,mul(n,-width*.44)),add(middle,mul(n,-width*.75)),add(root,mul(n,-width))];
  return {root,middle,tip,outline,width};
 });
}
// Separate hidden palm and folded thumb: never add an exposed sixth digit.
export function menHiddenPalmPose(guide,phase,index){
 if(!guide||!MEN[index]||![guide.length,guide.lo,guide.hi,phase].every(Number.isFinite))return null;
 const l=guide.length,s=guide.hi-guide.lo;
 if(l<6||s<2.5||s>11)return null;
 const mid=(guide.lo+guide.hi)/2,w=s*.43,flex=.5+.5*Math.sin(phase-.75+index*.55);
 const palm=[[l*.10,mid-w*.42],[l*.28,mid-w],[l*.62,mid-w*.86],[l*.79,mid-w*.44],[l*.76,mid+w*.50],[l*.53,mid+w],[l*.25,mid+w*.86],[l*.10,mid+w*.42]];
 const root=[l*.29,mid-w*.60],joint=[l*(.47+.06*flex),mid-w*.68],tip=[l*(.64+.045*flex),mid-w*(.18+.25*flex)],r=Math.min(.85,s*.15),n=normal(unit(sub(tip,root)));
 const thumb=[add(root,mul(n,r)),add(joint,mul(n,r*.9)),add(tip,mul(n,r*.38)),add(tip,mul(n,-r*.38)),add(joint,mul(n,-r*.75)),add(root,mul(n,-r))].map(([x,y])=>[Math.max(l*.10,Math.min(l*.79,x)),Math.max(guide.lo,Math.min(guide.hi,y))]);
 return {palm,thumb,root,joint,tip,crease:[[l*.30,mid+w*.34],[l*.46,mid+w*.48],[l*.64,mid+w*.26]]};
}
// Register the independent hidden hand against the visible texture mesh.
export function menMeshPoint(mesh,point){
 if(!mesh?.triangles||!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite))return null;
 for(const tri of mesh.triangles){
  const [a,b,c]=tri.source,u=sub(b,a),v=sub(c,a),p=sub(point,a),det=cross(u,v);
  if(Math.abs(det)<1e-8)continue;
  const x=cross(p,v)/det,y=cross(u,p)/det;
  if(x< -1e-6||y< -1e-6||x+y>1+1e-6)continue;
  return add(tri.dest[0],add(mul(sub(tri.dest[1],tri.dest[0]),x),mul(sub(tri.dest[2],tri.dest[0]),y)));
 }
 return null;
}
export function menHandArtFrame(index,p,near,guide,visibleGuide=null){
 if(!MEN[index]||!p||!guide)return null;
 const source=MEN_MESH_MASKS[index].arm;
 const wrist=near?guide.wrist:source[2],axis=near?guide.axis:unit(sub(source[2],source[1]));
 if(!wrist||!axis||![...wrist,...axis].every(Number.isFinite))return null;
 const n=normal(axis);
 let map;
 if(near){
  const bands=menUpperBands(index,p),cache=new Map();
  map=point=>{
   const band=bands.find(b=>point[1]>=b.y&&point[1]<=b.end);
   if(!band)return menUpperPoint(index,p,point,bands);
   if(!cache.has(band))cache.set(band,menNearArmMesh(index,p,band,true,visibleGuide));
   const q=menMeshPoint(cache.get(band),point)??point;
   return [q[0]+band.shear*q[1]+band.xOffset,q[1]*band.scaleY+band.yOffset];
  };
 }else{
  const mesh=menArmMesh(index,p,visibleGuide),joints=menArmJoints(index,p),u=unit(sub(joints[2],joints[1])),v=normal(u);
  map=point=>menMeshPoint(mesh,point)??add(joints[2],add(mul(u,dot(sub(point,wrist),axis)),mul(v,dot(sub(point,wrist),n))));
 }
 const origin=map(wrist),forward=map(add(wrist,mul(axis,3))),across=map(add(wrist,mul(n,3)));
 const a=mul(sub(forward,origin),1/3),b=mul(sub(across,origin),1/3);
 if(![...origin,...a,...b].every(Number.isFinite)||cross(a,b)<.25||Math.hypot(...a)>1.8||Math.hypot(...b)>1.8)return null;
 return {origin,axis:a,normal:b};
}
function menDrawHiddenFingers(c,index,p,guide,visibleGuide=null){
 if(!guide)return;
 const frame=menHandArtFrame(index,p,false,guide,visibleGuide);if(!frame)return;
 const {origin:wrist,axis,normal:n}=frame,phase=2*Math.PI*p.phase/PERIOD;
 const fingers=menHiddenFingerPose(guide,phase,index);
 if(!fingers.length)return;
 c.save();try{
  c.transform(axis[0],axis[1],n[0],n[1],wrist[0],wrist[1]);
  // The muted original hand palette, with a separate shaded knuckle line.
  const rgb=v=>'rgb('+v.map(x=>Math.round(x)).join(',')+')';
  const palm=menHiddenPalmPose(guide,phase,index);
  if(palm){
   polygon(c,palm.palm);c.fillStyle=rgb(guide.shade);c.fill();
   polygon(c,palm.thumb);c.fillStyle=rgb(guide.light);c.fill();
   c.beginPath();c.moveTo(...palm.crease[0]);c.quadraticCurveTo(...palm.crease[1],...palm.crease[2]);
   c.lineWidth=.38;c.strokeStyle=rgb(guide.shade);c.stroke();
  }
  for(const f of fingers.slice().reverse()){
   polygon(c,f.outline);c.fillStyle=rgb(guide.shade);c.fill();
   const v=unit(sub(f.tip,f.root)),side=normal(v),inner=[f.root,add(f.middle,mul(side,f.width*.45)),f.tip,add(f.middle,mul(side,-f.width*.35))];
   polygon(c,inner);c.fillStyle=rgb(guide.light);c.fill();
  }
 }finally{c.restore();}
}
// Reconstruct the independently articulated inner sleeve from the actual
// outer fabric. Two separate bone-local panels cover the hidden shoulder,
// elbow and forearm without adding an extra arm or extending the source alpha.
export function menHiddenSleeveArt(rgba,index){
 const d=MEN[index],j=MEN_MESH_MASKS[index]?.arm;
 if(!d||!j||!rgba||rgba.length!==d.width*d.height*4)return null;
 const out=new Uint8ClampedArray(rgba.length),radii=index===0?[[8.5,7.2],[7.2,4.7]]:[[8,6.8],[6.8,4.4]];
 let count=0;
 for(let k=0;k<2;k++){
  const a=j[k],b=j[k+1],axis=unit(sub(b,a)),n=normal(axis),length=len(a,b);
  for(let y=Math.max(0,Math.floor(Math.min(a[1],b[1])-10));y<=Math.min(d.height-1,Math.ceil(Math.max(a[1],b[1])+10));y++)for(let x=Math.max(0,Math.floor(Math.min(a[0],b[0])-10));x<=Math.min(d.width-1,Math.ceil(Math.max(a[0],b[0])+10));x++){
   const v=sub([x+.5,y+.5],a),t=dot(v,axis)/length,side=-dot(v,n);
   if(t<-.05||t>1.03||side<-.5)continue;
   const radius=mix(...radii[k],clamp(t,0,1));
   if(side>radius)continue;
   const p=(y*d.width+x)*4;if(rgba[p+3]<128)continue;
   const base=add(a,mul(axis,clamp(t,0,1)*length));let chosen=-1;
   for(const factor of [.76,.56,.38,.18]){
    const q=add(base,mul(n,Math.max(1,side*factor))),sx=Math.floor(q[0]),sy=Math.floor(q[1]);
    if(sx<0||sx>=d.width||sy<0||sy>=d.height)continue;
    const z=(sy*d.width+sx)*4,l=(rgba[z]+rgba[z+1]+rgba[z+2])/3;
    if(rgba[z+3]>=230&&l>=15&&l<=145){chosen=z;break;}
   }
   if(chosen<0)continue;
   const alpha=Math.min(rgba[p+3],Math.round(255*smooth((radius-side)/1.4)*smooth((t+.05)/.13)*smooth((1.03-t)/.13)));
   if(alpha<=out[p+3])continue;
   // Inner seam and elbow shadow use the original fabric palette, not skin.
   const shade=.90+.07*smooth(side/radius)-.045*Math.exp(-(((t-.88)/.12)**2));
   for(let c=0;c<3;c++)out[p+c]=Math.round(rgba[chosen+c]*shade);
   if(!out[p+3])count++;out[p+3]=alpha;
  }
 }
 return count>=35?out:null;
}
// The near free hand and the pocketed hand are different drawings. Recover
// their own skin palette and dimensions independently of the far hand.
export function menHiddenNearHandGuide(rgba,index){
 const d=MEN[index];if(!d||!rgba||rgba.length!==d.width*d.height*4)return null;
 const spec=index===0?{wrist:[111,134],axis:[-.10,1],rect:[101,124,131,153]}:{wrist:[84,111],axis:[-.56,.83],rect:[70,91,109,130]};
 const axis=unit(spec.axis),n=normal(axis),samples=[],[x0,x1,y0,y1]=spec.rect;
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
  const i=(y*d.width+x)*4,l=(rgba[i]+rgba[i+1]+rgba[i+2])/3;
  if(rgba[i+3]<235||l<125||l>250)continue;
  const v=sub([x+.5,y+.5],spec.wrist),a=dot(v,axis),b=dot(v,n);
  if(a>=1&&a<=15&&Math.abs(b)<=6)samples.push({a,b,l,rgb:[rgba[i],rgba[i+1],rgba[i+2]]});
 }
 if(samples.length<14)return null;
 const sorted=(key)=>samples.map(v=>v[key]).sort((a,b)=>a-b),a=sorted('a'),b=sorted('b'),quant=(v,q)=>v[Math.floor((v.length-1)*q)];
 const length=quant(a,.9),lo=quant(b,.12),hi=quant(b,.88);
 if(length<6||hi-lo<2.5||hi-lo>11)return null;
 const color=samples.sort((a,b)=>a.l-b.l);
 return {wrist:spec.wrist,axis,normal:n,length,lo,hi,light:color[Math.floor((color.length-1)*.66)].rgb,shade:color[Math.floor((color.length-1)*.18)].rgb};
}
function menDrawHiddenNearHand(c,index,p,guide,visibleGuide=null){
 if(!guide)return;
 const frame=menHandArtFrame(index,p,true,guide,visibleGuide);if(!frame)return;
 const {origin:wrist,axis,normal:n}=frame;
 const phase=2*Math.PI*p.phase/PERIOD,nearPhase=index===0?phase+Math.PI:.35+.10*Math.sin(phase);
 // The pocket keeps its hidden fingers inside the original measured palm.
 const shape=index===1?{...guide,length:Math.max(6,guide.length*.78),lo:guide.lo*.85,hi:guide.hi*.85}:guide;
 const palm=menHiddenPalmPose(shape,nearPhase,index),digits=menHiddenFingerPose(shape,nearPhase,index);
 if(!palm)return;
 const rgb=v=>'rgb('+v.map(x=>Math.round(x)).join(',')+')';
 c.save();try{
  c.transform(axis[0],axis[1],n[0],n[1],wrist[0],wrist[1]);
  c.beginPath();c.rect(0,guide.lo,guide.length,guide.hi-guide.lo);c.clip();
  polygon(c,palm.palm);c.fillStyle=rgb(guide.shade);c.fill();
  polygon(c,palm.thumb);c.fillStyle=rgb(guide.light);c.fill();
  for(const f of digits.slice().reverse()){
   polygon(c,f.outline);c.fillStyle=rgb(guide.shade);c.fill();
   const v=normal(unit(sub(f.tip,f.root)));
   polygon(c,[f.root,add(f.middle,mul(v,f.width*.4)),f.tip,add(f.middle,mul(v,-f.width*.35))]);
   c.fillStyle=rgb(guide.light);c.fill();
  }
 }finally{c.restore();}
}
// Independently authored inner near sleeve. The measured source palette is
// used only for colour and width; the new connected panels are drawn rather
// than stretched from the visible sleeve. The pocket remains a fixed contact.
export function menNearSleeveGuide(rgba,index){
 const d=MEN[index],j=MEN_NEAR_JOINTS[index];
 if(!d||!j||!rgba||rgba.length!==d.width*d.height*4)return null;
 const panels=[];
 for(let k=0;k<2;k++){
  const a=j[k],b=j[k+1],axis=unit(sub(b,a)),n=normal(axis),l=len(a,b),samples=[];
  for(let y=Math.max(0,Math.floor(Math.min(a[1],b[1])-12));y<=Math.min(d.height-1,Math.ceil(Math.max(a[1],b[1])+12));y++)for(let x=Math.max(0,Math.floor(Math.min(a[0],b[0])-12));x<=Math.min(d.width-1,Math.ceil(Math.max(a[0],b[0])+12));x++){
   const v=sub([x+.5,y+.5],a),t=dot(v,axis)/l,s=dot(v,n),i=(y*d.width+x)*4;
   const light=(rgba[i]+rgba[i+1]+rgba[i+2])/3;
   if(t<.18||t>.80||Math.abs(s)>10||rgba[i+3]<235||light<12||light>145)continue;
   samples.push({s,light,rgb:[rgba[i],rgba[i+1],rgba[i+2]]});
  }
  if(samples.length<24)return null;
  const widths=samples.map(v=>Math.abs(v.s)).sort((a,b)=>a-b),w=widths[Math.floor((widths.length-1)*.65)];
  if(w<2)return null;
  const colors=samples.sort((a,b)=>a.light-b.light),at=q=>colors[Math.floor((colors.length-1)*q)].rgb;
  panels.push({width:clamp(w,2.8,index===0?6.0:5.5),shade:at(.20),mid:at(.48),light:at(.72)});
 }
 return panels;
}
export function menNearSleevePlan(index,p,guide){
 if(!Array.isArray(guide)||guide.length!==2||guide.some(g=>!Number.isFinite(g.width)||g.width<2||g.width>6||![g.shade,g.mid,g.light].every(c=>Array.isArray(c)&&c.length===3&&c.every(Number.isFinite))))return null;
 const chain=menNearJoints(index,p);if(!chain)return null;
 const [a,b,c]=chain.joints,first=unit(sub(b,a)),second=unit(sub(c,b)),n1=normal(first),n2=normal(second);
 const middle=unit(add(n1,n2)),w0=guide[0].width,w1=guide[1].width;
 const jointWidth=Math.min(w0,w1)*.88,cuffWidth=w1*(index===0?.70:.57);
 const cuff=add(c,mul(second,-(index===0?1.2:2.8)));
 // A continuous elbow section is shared exactly by both new fabric panels.
 // The free sleeve has a fuller cuff, the pocketed sleeve terminates early.
 const left=[add(a,mul(n1,w0*.65)),add(b,mul(middle,jointWidth)),add(cuff,mul(n2,cuffWidth))];
 const right=[add(a,mul(n1,-w0*.65)),add(b,mul(middle,-jointWidth)),add(cuff,mul(n2,-cuffWidth))];
 const map=v=>menUpperPoint(index,p,v);
 const sections=[left.map(map),right.map(map)];
 const panels=[0,1].map(k=>{
  const L=left[k],R=right[k],B=left[k+1],E=right[k+1],point=(u,v)=>add(mul(add(mul(L,1-v),mul(R,v)),1-u),mul(add(mul(B,1-v),mul(E,v)),u));
  return {outline:[L,B,E,R].map(map),shadow:[point(0,.60),point(1,.57),E,R].map(map),highlight:[point(.12,.24),point(.70,.22),point(.86,.40),point(.15,.43)].map(map),fold:[point(.58,.14),point(.72,.48),point(.62,.83)].map(map),colors:guide[k]};
 });
 return {panels,sections,cuff:map(cuff)};
}
function menDrawNearSleeve(c,index,p,guide){
 const plan=menNearSleevePlan(index,p,guide);if(!plan)return;
 const rgb=v=>'rgb('+v.map(x=>Math.round(x)).join(',')+')';
 c.save();try{
  for(const panel of plan.panels){
   polygon(c,panel.outline);c.fillStyle=rgb(panel.colors.mid);c.fill();
   polygon(c,panel.shadow);c.fillStyle=rgb(panel.colors.shade);c.fill();
   polygon(c,panel.highlight);c.fillStyle=rgb(panel.colors.light);c.globalAlpha*=.55;c.fill();c.globalAlpha/=.55;
   c.beginPath();c.moveTo(...panel.fold[0]);c.quadraticCurveTo(...panel.fold[1],...panel.fold[2]);c.lineWidth=.55;c.strokeStyle=rgb(panel.colors.shade);c.stroke();
  }
 }finally{c.restore();}
}
// Independently painted collar/hood lining and pelvic garment bridge.
// Their source palettes are taken from two separate annotated clothing
// regions; no facial skin or shoe is sampled as fabric. The original
// profile stays in front, so only a genuinely exposed seam shows.
const MEN_JOIN_ART=[
 {collar:[[58,47],[68,46],[79,55],[75,69],[61,65],[54,56]],neck:[60,44,82,66],waist:[[65,129],[92,130],[101,141],[90,150],[67,148],[59,138]],hip:[61,126,99,144]},
 {collar:[[57,46],[68,44],[79,53],[76,66],[63,66],[54,57]],neck:[57,45,81,65],waist:[[63,126],[91,125],[99,138],[90,145],[67,145],[58,135]],hip:[60,124,98,140]}
];
export function menJoinArtGuide(rgba,index){
 const d=MEN[index],s=MEN_JOIN_ART[index];if(!d||!s||rgba?.length!==d.width*d.height*4)return null;
 const palette=rect=>{
  const [x0,y0,x1,y1]=rect,samples=[];
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const k=(y*d.width+x)*4,l=(rgba[k]+rgba[k+1]+rgba[k+2])/3;
   if(rgba[k+3]>=235&&l>=12&&l<=130)samples.push({l,rgb:[rgba[k],rgba[k+1],rgba[k+2]]});
  }
  if(samples.length<30)return null;
  samples.sort((a,b)=>a.l-b.l);const at=q=>samples[Math.floor((samples.length-1)*q)].rgb;
  return {shade:at(.16),base:at(.43),light:at(.72)};
 };
 const neck=palette(s.neck),hip=palette(s.hip);
 return neck||hip?{neck,hip}:null;
}
export function menJoinArtPlan(index,p,guide){
 const s=MEN_JOIN_ART[index];if(!s||!p||!guide||![p.bodyX,p.bodyY,p.phase].every(Number.isFinite))return [];
 const h=menHeadMesh(index,p),bands=menUpperBands(index,p),result=[];
 const valid=g=>g&&[g.shade,g.base,g.light].every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite));
 const panel=(outline,colors,map)=>{
  if(!valid(colors))return;
  const center=mul(outline.reduce(add,[0,0]),1/outline.length);
  const inner=outline.map(v=>add(center,mul(sub(v,center),.68)));
  result.push({outline:outline.map(map),inner:inner.map(map),fold:[inner[0],center,inner[3]].map(map),colors});
 };
 if(h){
  const map=v=>{
   const turn=add(h.pivot,rotate(sub(v,h.pivot),h.angle)),w=1-smooth((v[1]-42)/19);
   return menUpperPoint(index,p,add(v,mul(sub(turn,v),w)),bands);
  };
  panel(s.collar,guide.neck,map);
 }
 // The top follows the registered torso, while the lower seam follows
 // the actual paired hip joints. Both legs keep their fixed bone lengths.
 const map=v=>{
  const body=menUpperPoint(index,p,v,bands),w=smooth((v[1]-128)/17);
  const hip=mul(add(p.front.hip,p.back.hip),.5),source=mul(add(MEN[index].front.j[0],MEN[index].back.j[0]),.5);
  return add(mul(body,1-w),mul(add(v,sub(hip,source)),w));
 };
 panel(s.waist,guide.hip,map);
 return result;
}
function menDrawJoinArt(c,index,p,guide){
 const panels=menJoinArtPlan(index,p,guide),rgb=v=>'rgb('+v.map(x=>Math.round(x)).join(',')+')';
 c.save();try{
  for(const a of panels){
   polygon(c,a.outline);c.fillStyle=rgb(a.colors.shade);c.fill();
   polygon(c,a.inner);c.fillStyle=rgb(a.colors.base);c.fill();
   c.beginPath();c.moveTo(...a.fold[0]);c.quadraticCurveTo(...a.fold[1],...a.fold[2]);
   c.strokeStyle=rgb(a.colors.light);c.lineWidth=.55;c.stroke();
  }
 }finally{c.restore();}
}
export function drawMenCandidate(c,img,index,t,x,ground,height,dir=-1,guide=null,nearGuide=null,underlay=null,hiddenHand=null,hiddenSleeve=null,hiddenNear=null,nearSleeve=null,legArt=null,joinArt=null){
 const d=MEN[index];if(!d||img.width!==d.width||img.height!==d.height||!Number.isFinite(t)||!Number.isFinite(height)||height<=0)return false;
 const p=menPose(d,t,index),s=height/d.height;
 c.save();try{
  c.translate(x,ground);c.scale(dir===-1?s:-s,s);c.translate(-d.center,-d.height+2);
  const masks=MEN_MESH_MASKS[index];
  legDraw(c,img,d.back,p.back,masks.back,p.phase,index,1,legArt?.[1]);legDraw(c,img,d.front,p.front,masks.front,p.phase,index,0,legArt?.[0]);
  menDrawJoinArt(c,index,p,joinArt);
  // The independently reconstructed hidden coat is behind both arm and
  // original torso. It becomes visible only when the far sleeve moves.
  if(underlay)for(const b of menUpperBands(index,p)){
   if(b.end<=68||b.y>=128)continue;
   c.save();try{
    const top=Math.round(b.y*b.scaleY+b.yOffset),bottom=Math.round(b.end*b.scaleY+b.yOffset);
    c.beginPath();c.rect(-24,top,d.width+48,bottom-top);c.clip();
    c.transform(1,0,b.shear,b.scaleY,b.xOffset,b.yOffset);c.drawImage(underlay,0,0);
   }finally{c.restore();}
  }
  // Draw the newly authored occluded finger surfaces behind the original
  // palm and sleeve, so the visible reference remains the primary artwork.
  if(hiddenSleeve){
   const mesh=menArmMesh(index,p);
   if(mesh)drawTextureMesh(c,hiddenSleeve,[[0,0],[d.width,0],[d.width,d.height],[0,d.height]],mesh);
  }
  menDrawHiddenFingers(c,index,p,hiddenHand,guide);
  // Paint the far arm once, behind the torso; exclude its old silhouette.
  if(!drawTextureMesh(c,img,d.arm.poly,menArmMesh(index,p,guide)))rotated(c,img,d.arm.poly,d.arm.pivot,menUpperPoint(index,p,d.arm.pivot),p.armAngle);
  menDrawNearSleeve(c,index,p,nearSleeve);
  menDrawHiddenNearHand(c,index,p,hiddenNear,nearGuide);
  for(const b of menUpperBands(index,p)){
   c.save();try{
    // Destination bands share exactly the same boundary. Round the clip
    // in source-pixel coordinates and overlap source sampling, not poses.
    const top=Math.round(b.y*b.scaleY+b.yOffset),bottom=Math.round(b.end*b.scaleY+b.yOffset);
    const clipTop=b.y===0?top-4:top;
    c.beginPath();c.rect(-24,clipTop,d.width+48,bottom-clipTop);c.clip();
    c.transform(1,0,b.shear,b.scaleY,b.xOffset,b.yOffset);
    drawMenUpper(c,img,d,b,index,p,nearGuide);
   }finally{c.restore();}
  }
 }finally{c.restore();}
 return true;
}

export const WALK_MEN_ASSETS=Object.freeze(['walk-male-1.webp','walk-male-2.webp']);
export const WALK_MEN_PHASES=120;
const CW=192,CH=272,CX=96,GROUND=264;
// One immutable source surface per phase. A lazy frame and a prepared
// frame use the identical source object and identical draw operation.
// No second compositing pass, neighboring atlas sampling or mutable scratch.
const frameCaches=new WeakMap(),failed=new WeakSet();
export function walkMenImages(images){
 const refs=WALK_MEN_ASSETS.map(name=>Object.hasOwn(images??{},name)?images[name]:null);
 return refs.every((im,i)=>im&&typeof im==='object'&&im.width===MEN[i].width&&im.height===MEN[i].height&&!failed.has(im))?refs:null;
}
export function walkMenSpeed(index){
 const d=MEN[index];if(!d)return 0;
 return TRAVEL*[...lengths(d.front),...lengths(d.back)].reduce((s,v)=>s+v,0)/170*180/d.height*rateOf(index)/(PERIOD*STANCE);
}
// The actor's world position is continuous, but a cached pose is rounded
// to the nearest cell. Register the planted shoe to the actual subframe
// time instead of allowing that rounding error to become ground slip.
export function walkMenFrameSample(t,index){
 const d=MEN[index];if(!d||!Number.isFinite(t))return null;
 const phase=(t*rateOf(index)+offsetOf(index))/PERIOD,frac=phase-Math.floor(phase);
 const position=frac*WALK_MEN_PHASES,nearest=Math.round(position);
 const scale=[...lengths(d.front),...lengths(d.back)].reduce((s,v)=>s+v,0)/170;
 return {frame:nearest%WALK_MEN_PHASES,dx:(position-nearest)*TRAVEL*scale/(WALK_MEN_PHASES*STANCE)};
}
export function walkMenFrame(t,index){return walkMenFrameSample(t,index)?.frame??NaN;}
export function walkMenFrameTime(frame,index){return (frame*PERIOD/WALK_MEN_PHASES-offsetOf(index))/rateOf(index)}
// Manually reviewed profile-face windows. Require opaque skin around a
// narrow dark stroke; reject broad hair, transparency and uncertain art.
export function menFaceGuide(rgba,index){
 const d=MEN[index];if(!d||!rgba||rgba.length!==d.width*d.height*4)return null;
 const pixel=(x,y)=>{const i=(y*d.width+x)*4;return [rgba[i],rgba[i+1],rgba[i+2],rgba[i+3]];};
 const light=p=>(p[0]+p[1]+p[2])/3;
 const windows=index===0?[[55,66,20,28,60,24],[53,63,29,36,57,32]]:[[54,66,19,28,59,23],[53,63,29,36,57,32]];
 const find=(rect,eye)=>{
  const [x0,x1,y0,y1,cx,cy]=rect;let best=null;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const area=[];for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)area.push({x:x+dx,y:y+dy,p:pixel(x+dx,y+dy)});
   if(area.some(v=>v.p[3]<247))continue;
   const surround=area.filter(v=>v.y>=y+1&&light(v.p)>=145);
   if(surround.length<5)continue;
   const skin=[0,1,2].map(k=>Math.round(surround.reduce((s,v)=>s+v.p[k],0)/surround.length)),l=light(skin);
   if(l<155)continue;
   const center=pixel(x,y);if(light(center)>l-32)continue;
   const ink=area.filter(v=>Math.abs(v.y-y)<=1&&Math.abs(v.x-x)<=2&&light(v.p)<l-25);
   if(ink.length<2||ink.length>9||!ink.some(v=>v.x!==x&&Math.abs(v.x-x)<=1&&Math.abs(v.y-y)<=1))continue;
   if(!area.some(v=>v.x<x&&light(v.p)>l-18)||!area.some(v=>v.x>x&&light(v.p)>l-18))continue;
   const line=ink.map(v=>{
    const nearby=area.filter(q=>q.y>v.y&&light(q.p)>l-18).sort((a,b)=>Math.hypot(a.x-v.x,a.y-v.y)-Math.hypot(b.x-v.x,b.y-v.y));
    return {x:v.x,y:v.y,rgb:v.p.slice(0,3),skin:nearby[0]?.p.slice(0,3)??skin};
   }),dark=center.slice(0,3);
   const score=(l-light(center))*.45+ink.length*1.5-5*Math.abs(x-cx)-5*Math.abs(y-cy);
   if(!best||score>best.score)best={x,y,skin,dark,ink:line,score};
  }
  if(!best)return null;
  const points=eye?[[-1,0],[0,0],[1,0]]:[[0,0],[1,-1]];
  return {...best,stroke:points.map(([dx,dy])=>[best.x+dx,best.y+dy])};
 };
 const eye=find(windows[0],true),mouth=find(windows[1],false);
 // Look for a separate eyebrow only when the eye itself was identified.
 // A stroke touching the eyelid or a dark hair patch is not an eyebrow.
 let brow=null;
 if(eye){
  const b=find([eye.x-2,eye.x+3,eye.y-7,eye.y-4,eye.x,eye.y-5],false);
  if(b&&b.ink.every(v=>v.y<eye.y-2)&&b.ink.every(v=>pixel(v.x,v.y-1)[3]>=247))brow=b;
 }
 // Preserve the eyelid and move only a verified inner dark pixel.
 let gaze=null;
 if(eye){
  const top=Math.min(...eye.ink.map(v=>v.y));
  const candidate=eye.ink.filter(v=>v.y>top&&[-1,1].every(dx=>{const p=pixel(v.x+dx,v.y);return p[3]>=247&&light(p)>light(v.rgb)+25;})).sort((a,b)=>light(a.rgb)-light(b.rgb))[0];
  if(candidate)gaze={...candidate,neighbors:[pixel(candidate.x-1,candidate.y).slice(0,3),pixel(candidate.x+1,candidate.y).slice(0,3)]};
 }
 // A fully opaque facial area below the visible eye can carry a subtle
 // cheek and jaw expression. Do not touch the silhouette or hair: cache
 // only the verified patch of original face pixels.
 let cheek=null;
 if(eye&&mouth){
  const x=Math.min(eye.x,mouth.x)-3,y=eye.y+2,w=10,h=Math.min(9,mouth.y-y);
  if(h>=4&&x>=0&&x+w<=d.width&&y+h<=d.height){
   const values=[];let valid=true;
   for(let v=0;v<h;v++)for(let u=0;u<w;u++){
    const p=pixel(x+u,y+v);if(p[3]<247||light(p)<105)valid=false;values.push(...p);
   }
   if(valid)cheek={x,y,w,h,pixels:new Uint8ClampedArray(values)};
  }
 }
 // Preserve the original mouth line, lower lip and surrounding skin as
 // one authored texture patch rather than repainting a generic stroke.
 let lips=null;
 if(mouth){
  const x=Math.min(...mouth.ink.map(v=>v.x))-2,y=Math.min(...mouth.ink.map(v=>v.y))-2;
  const w=Math.max(...mouth.ink.map(v=>v.x))-x+3,h=Math.max(...mouth.ink.map(v=>v.y))-y+3;
  if(w>=6&&h>=5&&x>=0&&y>=0&&x+w<=d.width&&y+h<=d.height&&(!eye||y>eye.y+1)){
   const pixels=new Uint8ClampedArray(w*h*4);let valid=true;
   for(let v=0;v<h;v++)for(let u=0;u<w;u++){const p=pixel(x+u,y+v);if(p[3]!==255)valid=false;pixels.set(p,(v*w+u)*4);}
   if(valid)lips={x,y,w,h,cx:mouth.x-x,cy:mouth.y-y,pixels};
  }
 }
 // Independent eyelid and eyebrow texture layers retain the original
 // line art rather than replacing the visible eye with a generic stroke.
 const texture=(feature,kind)=>{
  if(!feature)return null;
  const x=Math.min(...feature.ink.map(v=>v.x))-2,y=Math.min(...feature.ink.map(v=>v.y))-2;
  const w=Math.max(...feature.ink.map(v=>v.x))-x+3,h=Math.max(...feature.ink.map(v=>v.y))-y+3;
  if(w<6||h<5||x<0||y<0||x+w>d.width||y+h>d.height)return null;
  if(kind==='eye'&&mouth&&y+h>mouth.y-2)return null;
  if(kind==='brow'&&eye&&y+h>eye.y-1)return null;
  const pixels=new Uint8ClampedArray(w*h*4);
  for(let v=0;v<h;v++)for(let u=0;u<w;u++){
   const p=pixel(x+u,y+v);if(p[3]!==255)return null;pixels.set(p,(v*w+u)*4);
  }
  return {x,y,w,h,cx:feature.x-x,cy:feature.y-y,pixels};
 };
 return eye||mouth?{eye,mouth,brow,gaze,cheek,lips,eyeTexture:texture(eye,'eye'),browTexture:texture(brow,'brow')}:null;
}
// Absolute scene time, independent of gait and bass. Individual blink
// intervals plus a small closed-mouth expression.
export function menFaceMotion(time,index,offset=0){
 if(!MEN[index]||!Number.isFinite(time))return {blink:0,mouth:0,brow:0,gaze:0,cheek:0};
 const t=time+(Number.isFinite(offset)?offset:0)+index*.87,phase=t-Math.floor(t/16)*16;
 let blink=0;
 for(const at of index?[2.6,6.75,10.2,14.4]:[1.8,5.9,9.35,13.7]){
  const age=phase-at;
  if(age>=0&&age<.19)blink=age<.065?smooth(age/.065):age<.09?1:1-smooth((age-.09)/.10);
 }
 const local=(t/(index?7.1:8.3)+.21)%1,q=local<0?local+1:local;
 const mouth=q>.18&&q<.64?.38*Math.sin(Math.PI*(q-.18)/.46)**2:0;
 const look=(t/(index?5.8:6.9)+.39)%1,r=look<0?look+1:look;
 const brow=clamp(mouth*.8+(r>.28&&r<.57?.24*Math.sin(Math.PI*(r-.28)/.29)**2:0)+blink*.12,0,.55);
 const pulse=(q,a,b)=>q>a&&q<b?Math.sin(Math.PI*(q-a)/(b-a))**2:0;
 const gaze=(.55*pulse(r,.12,.36)-.42*pulse(r,.61,.89))*(1-blink);
 const cheek=mouth*.8+.12*Math.abs(gaze);
 // Distinct, slowly changing lip corner and lower-lip motion. Both are
 // independent of the gait; a closed profile never gains invented teeth.
 const lipCurve=clamp(mouth*1.35-.17*pulse(q,.72,.96),-.2,.55);
 const lipPress=.32*pulse(r,.38,.64);
 return {blink,mouth,brow,gaze,cheek,lipCurve,lipPress};
}
// A reversible inverse warp of the original cheek pixels, with exact
// unchanged borders and no artificial skin or painted contour.
export function menCheekPixels(patch,amount,out){
 if(!patch||!out||out.length!==patch.pixels.length||!Number.isFinite(amount))return false;
 const {w,h,pixels}=patch;amount=clamp(amount,0,.4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const k=(y*w+x)*4,weight=Math.sin(Math.PI*x/(w-1))*Math.sin(Math.PI*y/(h-1));
  const sy=clamp(y+amount*weight,0,h-1),a=Math.floor(sy),b=Math.min(h-1,a+1),q=sy-a;
  for(let c=0;c<4;c++)out[k+c]=Math.round(mix(pixels[(a*w+x)*4+c],pixels[(b*w+x)*4+c],q));
 }
 return true;
}
function menPaintCheek(c,patch,amount){
 if(!patch||amount<=.002)return;
 const color=(r,g,b)=>'rgb('+r+','+g+','+b+')';
 // Only interior pixels change. The transform is already the same one
 // used by the authored face and the other expression details.
 const {w,h,pixels}=patch;
 const out=patch.work??=new Uint8ClampedArray(pixels.length);
 if(!menCheekPixels(patch,amount,out))return;
 c.save();try{
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   const i=(y*w+x)*4;
   if(out[i]===pixels[i]&&out[i+1]===pixels[i+1]&&out[i+2]===pixels[i+2])continue;
   c.fillStyle=color(out[i],out[i+1],out[i+2]);c.fillRect(patch.x+x,patch.y+y,1,1);
  }
 }finally{c.restore();}
}
// Inverse bilinear transport of the actual lip texture. The patch border
// is exactly invariant; all samples are within the verified opaque art.
export function menLipPixels(patch,curve,press,out){
 if(!patch||!out||!Number.isFinite(curve)||!Number.isFinite(press))return false;
 const {w,h,cx,cy,pixels}=patch;
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<6||h<5||!Number.isFinite(cx)||!Number.isFinite(cy)||cx<=0||cx>=w-1||cy<=0||cy>=h-1||pixels?.length!==w*h*4||out.length!==pixels.length)return false;
 curve=clamp(curve,-.25,.65);press=clamp(press,0,.45);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const k=(y*w+x)*4;
  if(x===0||y===0||x===w-1||y===h-1){for(let c=0;c<4;c++)out[k+c]=pixels[k+c];continue;}
  const envelope=Math.sin(Math.PI*x/(w-1))*Math.sin(Math.PI*y/(h-1));
  const side=clamp(Math.abs(x-cx)/Math.max(1,Math.min(cx,w-1-cx)),0,1);
  const dy=envelope*(curve*(.25+.75*side)+press*clamp(y-cy,-1,1)*(1-.5*side));
  const sy=clamp(y+dy,0,h-1),a=Math.floor(sy),b=Math.min(h-1,a+1),q=sy-a;
  for(let c=0;c<4;c++)out[k+c]=Math.round(mix(pixels[(a*w+x)*4+c],pixels[(b*w+x)*4+c],q));
 }
 return true;
}
function menPaintLips(c,patch,curve,press){
 if(!patch)return false;
 if(Math.max(Math.abs(curve),press)<=.002)return true;
 const out=patch.work??=new Uint8ClampedArray(patch.pixels.length);
 if(!menLipPixels(patch,curve,press,out))return false;
 c.save();try{
  for(let y=1;y<patch.h-1;y++)for(let x=1;x<patch.w-1;x++){
   const k=(y*patch.w+x)*4;
   c.fillStyle='rgb('+out[k]+','+out[k+1]+','+out[k+2]+')';c.fillRect(patch.x+x,patch.y+y,1,1);
  }
 }finally{c.restore();}
 return true;
}
// Inverse two-dimensional resampling of the original facial line art.
// Keep all border pixels unchanged. Blink compresses the visible eye
// toward its own eyelid line; gaze and brow motion have separate axes.
export function menEyeTexturePixels(patch,blink,gaze,lift,out){
 if(!patch||!out||![blink,gaze,lift].every(Number.isFinite))return false;
 const {w,h,cx,cy,pixels}=patch;
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<6||h<5||!Number.isFinite(cx)||!Number.isFinite(cy)||cx<=0||cx>=w-1||cy<=0||cy>=h-1||pixels?.length!==w*h*4||out.length!==pixels.length)return false;
 blink=clamp(blink,0,1);gaze=clamp(gaze,-.65,.65);lift=clamp(lift,0,.7);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const k=(y*w+x)*4;
  if(!x||!y||x===w-1||y===h-1){for(let c=0;c<4;c++)out[k+c]=pixels[k+c];continue;}
  const envelope=Math.sin(Math.PI*x/(w-1))*Math.sin(Math.PI*y/(h-1));
  const sx=clamp(x-gaze*envelope*(1-blink)*smooth((y-cy+1)/2),0,w-1);
  const sy=clamp(cy+(y-cy)/(1-.72*blink*envelope)+lift*envelope,0,h-1);
  const x0=Math.floor(sx),x1=Math.min(w-1,x0+1),y0=Math.floor(sy),y1=Math.min(h-1,y0+1);
  for(let c=0;c<4;c++)out[k+c]=Math.round(mix(mix(pixels[(y0*w+x0)*4+c],pixels[(y0*w+x1)*4+c],sx-x0),mix(pixels[(y1*w+x0)*4+c],pixels[(y1*w+x1)*4+c],sx-x0),sy-y0));
 }
 return true;
}
function menPaintEyeTexture(c,patch,blink,gaze,lift){
 if(!patch)return false;
 if(Math.max(blink,Math.abs(gaze),lift)<=.002)return true;
 const out=patch.work??=new Uint8ClampedArray(patch.pixels.length);
 if(!menEyeTexturePixels(patch,blink,gaze,lift,out))return false;
 c.save();try{
  for(let y=1;y<patch.h-1;y++)for(let x=1;x<patch.w-1;x++){
   const k=(y*patch.w+x)*4;
   c.fillStyle='rgb('+out[k]+','+out[k+1]+','+out[k+2]+')';c.fillRect(patch.x+x,patch.y+y,1,1);
  }
 }finally{c.restore();}
 return true;
}
function menPaintGaze(c,feature,amount){
 if(!feature||Math.abs(amount)<=.002)return;
 const side=amount<0?-1:1,weight=Math.abs(amount),rgb=v=>'rgb('+v.join(',')+')';
 c.save();try{
  c.globalAlpha=weight;c.fillStyle=rgb(feature.neighbors[side===1?0:1]);c.fillRect(feature.x,feature.y,1,1);
  c.fillStyle=rgb(feature.rgb);c.fillRect(feature.x+side,feature.y,1,1);
 }finally{c.restore();}
}
function menPaintFeature(c,feature,amount,eye){
 if(!feature||amount<=.002)return;
 const color=v=>'rgb('+v.join(',')+')';
 c.save();try{
  c.globalAlpha=amount;
  for(const v of feature.ink){c.fillStyle=color(v.skin??feature.skin);c.fillRect(v.x,v.y,1,1);}
  c.globalAlpha=eye?amount:amount*.68;c.fillStyle=color(feature.dark);
  for(const [x,y] of feature.stroke)c.fillRect(x,y,1,1);
 }finally{c.restore();}
}
function menPaintBrow(c,feature,amount){
 if(!feature||amount<=.002)return;
 const color=v=>'rgb('+v.join(',')+')';
 c.save();try{
  c.globalAlpha=amount;
  for(const v of feature.ink){c.fillStyle=color(v.skin??feature.skin);c.fillRect(v.x,v.y,1,1);}
  for(const v of feature.ink){c.fillStyle=color(v.rgb);c.fillRect(v.x,v.y-1,1,1);}
 }finally{c.restore();}
}
function menExpressedFrame(cache,image,index,frame,faceTime,offset){
 const guide=cache.face,surface=cache.faceSurface;if(!guide||!surface)return image;
 const motion=menFaceMotion(faceTime,index,offset);
 if((!guide.eye||motion.blink<=.002)&&(!guide.mouth||motion.mouth<=.002)&&(!guide.brow||motion.brow<=.002)&&(!guide.gaze||Math.abs(motion.gaze)<=.002)&&(!guide.cheek||motion.cheek<=.002)&&(!guide.lips||Math.max(Math.abs(motion.lipCurve??0),motion.lipPress??0)<=.002))return image;
 try{
  const d=MEN[index];cache.faceTransforms??=new Array(WALK_MEN_PHASES);
  let transform=cache.faceTransforms[frame];
  if(!transform){
   const p=menPose(d,walkMenFrameTime(frame,index),index),band=menUpperBands(index,p)[0],mesh=menHeadMesh(index,p);
   if(!mesh||!band||band.y!==0||band.end!==58)return image;
   transform=cache.faceTransforms[frame]={band,mesh:{angle:mesh.angle,pivot:mesh.pivot}};
  }
  const {band,mesh}=transform;
  const g=surface.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,CW,CH);g.drawImage(image,0,0);
  g.save();try{
   g.translate(CX-d.center,GROUND-d.height+2);g.transform(1,0,band.shear,band.scaleY,band.xOffset,band.yOffset);
   g.translate(...mesh.pivot);g.rotate(mesh.angle);g.translate(-mesh.pivot[0],-mesh.pivot[1]);
   menPaintCheek(g,guide.cheek,motion.cheek);
   if(!menPaintEyeTexture(g,guide.browTexture,0,0,motion.brow))menPaintBrow(g,guide.brow,motion.brow);
   if(!menPaintEyeTexture(g,guide.eyeTexture,motion.blink,motion.gaze,0)){menPaintGaze(g,guide.gaze,motion.gaze);menPaintFeature(g,guide.eye,motion.blink,true);}if(!menPaintLips(g,guide.lips,motion.lipCurve??0,motion.lipPress??0))menPaintFeature(g,guide.mouth,motion.mouth,false);
  }finally{g.restore();}
  return surface;
 }catch{return image;}
}
// Draw only the independent, absolute-time face expression over a packaged
// neutral pose. No preparation of the other 119 frames is needed.
const atlasFaceGuides=new WeakMap();
export function drawWalkMenAtlasFace(c,img,index,frame,faceTime,offset,makeCanvas){
 const d=MEN[index];if(!d||!img||!Number.isFinite(faceTime))return;
 const motion=menFaceMotion(faceTime,index,offset);
 if(motion.blink<=.002&&motion.mouth<=.002&&motion.brow<=.002&&Math.abs(motion.gaze)<=.002&&motion.cheek<=.002&&Math.max(Math.abs(motion.lipCurve??0),motion.lipPress??0)<=.002)return;
 let guide=atlasFaceGuides.get(img);
 if(guide===undefined){
  try{const canvas=makeCanvas(d.width,d.height),g=canvas.getContext('2d');g.drawImage(img,0,0);guide=menFaceGuide(g.getImageData(0,0,d.width,d.height).data,index);}catch{guide=null;}
  atlasFaceGuides.set(img,guide||null);
 }
 if(!guide)return;
 const p=menPose(d,walkMenFrameTime(frame,index),index),band=menUpperBands(index,p)[0],mesh=menHeadMesh(index,p);
 if(!mesh||!band||band.y!==0||band.end!==58)return;
 const scale=244/d.height;
 c.save();try{
  c.translate(112,262);c.scale(scale,scale);c.translate(-d.center,-d.height+2);
  c.transform(1,0,band.shear,band.scaleY,band.xOffset,band.yOffset);
  c.translate(...mesh.pivot);c.rotate(mesh.angle);c.translate(-mesh.pivot[0],-mesh.pivot[1]);
  menPaintCheek(c,guide.cheek,motion.cheek);
  if(!menPaintEyeTexture(c,guide.browTexture,0,0,motion.brow))menPaintBrow(c,guide.brow,motion.brow);
  if(!menPaintEyeTexture(c,guide.eyeTexture,motion.blink,motion.gaze,0)){menPaintGaze(c,guide.gaze,motion.gaze);menPaintFeature(c,guide.eye,motion.blink,true);}
  if(!menPaintLips(c,guide.lips,motion.lipCurve??0,motion.lipPress??0))menPaintFeature(c,guide.mouth,motion.mouth,false);
 }finally{c.restore();}
}
export function drawWalkMenRigFace(c,img,index,time,offset,makeCanvas){
 const d=MEN[index];if(!d||!img||!Number.isFinite(time))return;
 const motion=menFaceMotion(time,index,offset);
 if(motion.blink<=.002&&motion.mouth<=.002&&motion.brow<=.002&&Math.abs(motion.gaze)<=.002&&motion.cheek<=.002&&Math.max(Math.abs(motion.lipCurve??0),motion.lipPress??0)<=.002)return;
 let guide=atlasFaceGuides.get(img);
 if(guide===undefined){
  try{const canvas=makeCanvas(d.width,d.height),g=canvas.getContext('2d');g.drawImage(img,0,0);guide=menFaceGuide(g.getImageData(0,0,d.width,d.height).data,index);}catch{guide=null;}
  atlasFaceGuides.set(img,guide||null);
 }
 if(!guide)return;
 menPaintCheek(c,guide.cheek,motion.cheek);
 if(!menPaintEyeTexture(c,guide.browTexture,0,0,motion.brow))menPaintBrow(c,guide.brow,motion.brow);
 if(!menPaintEyeTexture(c,guide.eyeTexture,motion.blink,motion.gaze,0)){menPaintGaze(c,guide.gaze,motion.gaze);menPaintFeature(c,guide.eye,motion.blink,true);}
 if(!menPaintLips(c,guide.lips,motion.lipCurve??0,motion.lipPress??0))menPaintFeature(c,guide.mouth,motion.mouth,false);
}
function walkMenCache(im,index){
 let cache=frameCaches.get(im);
 if(!cache||cache.index!==index){cache={index,frames:new Array(WALK_MEN_PHASES),count:0};frameCaches.set(im,cache);}
 return cache;
}
function walkMenCachedFrame(im,index,frame,makeCanvas,cache=walkMenCache(im,index)){
 const existing=cache.frames[frame];if(existing)return existing;
 const canvas=makeCanvas(CW,CH),c=canvas.getContext('2d');
 if(!cache.faceReady){
  cache.faceReady=true;
  if(typeof c.getImageData==='function'&&typeof c.clearRect==='function'){
   try{
    c.drawImage(im,0,0);const pixels=c.getImageData(0,0,MEN[index].width,MEN[index].height).data;
    cache.face=menFaceGuide(pixels,index);cache.digits=menVisibleDigitGuide(pixels,index);cache.nearDigits=menNearDigitGuide(pixels,index);cache.hiddenHand=menHiddenHandGuide(pixels,index);cache.hiddenNear=menHiddenNearHandGuide(pixels,index);cache.nearSleeve=menNearSleeveGuide(pixels,index);cache.joinArt=menJoinArtGuide(pixels,index);
    const d=MEN[index],masks=MEN_MESH_MASKS[index];cache.legArt=[walkLegArtGuide(pixels,d.width,d.height,d.front.j,masks.front.leg,22),walkLegArtGuide(pixels,d.width,d.height,d.back.j,masks.back.leg,22)];
    const sleeve=menHiddenSleeveArt(pixels,index);
    if(sleeve){const d=MEN[index],layer=makeCanvas(d.width,d.height),g=layer.getContext('2d'),art=g.createImageData(d.width,d.height);art.data.set(sleeve);g.putImageData(art,0,0);cache.hiddenSleeve=layer;}
    if(cache.face)cache.faceSurface=makeCanvas(CW,CH);
    const hidden=menGarmentUnderlay(pixels,index);
    if(hidden){const d=MEN[index],layer=makeCanvas(d.width,d.height),g=layer.getContext('2d'),im=g.createImageData(d.width,d.height);im.data.set(hidden);g.putImageData(im,0,0);cache.underlay=layer;}
   }catch{cache.face=null;cache.faceSurface=null;}
   finally{c.clearRect(0,0,CW,CH);}
  }
 }
 if(!drawMenCandidate(c,im,index,walkMenFrameTime(frame,index),CX,GROUND,MEN[index].height,-1,cache.digits,cache.nearDigits,cache.underlay,cache.hiddenHand,cache.hiddenSleeve,cache.hiddenNear,cache.nearSleeve,cache.legArt,cache.joinArt))throw Error('Invalid walker image');
 // On OffscreenCanvas, release the drawing surface into an immutable
 // bitmap when supported. Both lazy and prepared rendering do this.
 const image=typeof canvas.transferToImageBitmap==='function'?canvas.transferToImageBitmap():canvas;
 cache.frames[frame]=image;cache.count++;
 return image;
}
export async function prepareWalkMen(images,makeCanvas,signal,yieldFrame=()=>new Promise(resolve=>setTimeout(resolve,0))){
 const refs=walkMenImages(images);if(!refs)return false;
 const check=()=>{if(signal?.aborted)throw Error('Walk preparation cancelled')};
 check();
 for(let i=0;i<refs.length;i++){
  const im=refs[i],cache=walkMenCache(im,i);if(cache.count===WALK_MEN_PHASES)continue;
  try{
   let created=0;
   for(let f=0;f<WALK_MEN_PHASES;f++){
    check();if(cache.frames[f])continue;
    walkMenCachedFrame(im,i,f,makeCanvas,cache);
    if(++created%4===0){await yieldFrame();check();}
   }
  }catch(e){if(signal?.aborted)throw e;failed.add(im);frameCaches.delete(im);return false;}
 }
 return true;
}
export function drawWalkMan(c,im,index,t,x,y,k,dir,alpha,blur,makeCanvas,faceTime=t,faceOffset=0){
 const d=MEN[index];if(!d||!im||failed.has(im)||alpha<=0)return false;
 try{
  const sample=walkMenFrameSample(t,index);if(!sample)return false;
  const cache=walkMenCache(im,index),base=walkMenCachedFrame(im,index,sample.frame,makeCanvas,cache);
  const image=blur>1.5||faceTime===null?base:menExpressedFrame(cache,base,index,sample.frame,faceTime,faceOffset);
  const unit=180*k/d.height;
  c.save();try{c.translate(x,y);c.scale(-dir,1);c.globalAlpha*=alpha;if(blur>0)c.filter='blur('+blur+'px)';c.drawImage(image,0,0,CW,CH,(-CX+sample.dx)*unit,-GROUND*unit,CW*unit,CH*unit);}finally{c.restore()}
  return true;
 }catch{failed.add(im);frameCaches.delete(im);return false;}
}
