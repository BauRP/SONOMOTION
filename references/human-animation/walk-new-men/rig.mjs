// Independent texture-rig rehearsal. These generated silhouettes are not
// stock resources until the concealed limb artwork and raster motion pass review.
import {walkStepPair,walkerArmPose} from '../../../web/engine.js';
export const MEN=Object.freeze([
 {file:'male-1.webp',width:156,height:248,center:80,hip:[80,141],front:{j:[[76,141],[52,184],[32,224]],cut:[[[55,131],[94,133],[91,158],[72,182],[61,195],[35,191],[43,164]],[[36,177],[67,178],[55,205],[43,233],[23,239],[22,221]],[[0,215],[38,215],[49,229],[40,247],[0,247]]]},back:{j:[[87,141],[104,181],[133,220]],cut:[[[77,133],[103,133],[113,163],[121,182],[99,194],[77,165]],[[91,173],[121,176],[145,209],[153,224],[120,236],[111,209]],[[116,212],[155,210],[155,247],[115,247]]]},arm:{pivot:[65,74],poly:[[60,67],[73,73],[70,94],[57,108],[48,118],[43,132],[21,135],[18,115],[34,99],[50,83]],edge:[[56,72],[55,91],[52,106],[56,119],[57,137]]},upper:[[0,0],[155,0],[155,139],[123,147],[108,149],[96,138],[55,137],[0,139]]},
 {file:'male-2.webp',width:158,height:243,center:81,hip:[81,137],front:{j:[[77,137],[51,181],[31,218]],cut:[[[54,127],[94,130],[91,154],[72,177],[61,194],[34,190],[44,164]],[[35,174],[67,175],[55,202],[42,230],[22,236],[21,218]],[[0,212],[39,212],[48,228],[40,242],[0,242]]]},back:{j:[[88,136],[105,177],[134,212]],cut:[[[78,128],[103,128],[115,161],[122,178],[99,190],[76,160]],[[90,169],[123,171],[146,203],[155,216],[122,232],[111,205]],[[120,206],[157,204],[157,242],[119,242]]]},arm:{pivot:[65,72],poly:[[60,65],[73,72],[70,91],[57,105],[47,115],[39,131],[20,132],[18,115],[32,99],[48,83]],edge:[[56,70],[54,88],[51,104],[53,118],[54,135]]},upper:[[0,0],[157,0],[157,135],[121,140],[105,142],[95,134],[53,132],[0,136]]}
]);
// Annotated full trouser/cuff contours and independently articulated sleeve.
export const MEN_MESH_MASKS=Object.freeze([{"front":{"leg":[[55,137],[82,137],[85,153],[76,169],[70,186],[68,201],[57,219],[43,235],[20,232],[0,220],[22,204],[35,177]],"shoe":[[0,216],[22,216],[28,222],[42,227],[51,233],[48,248],[0,248]]},"back":{"leg":[[78,138],[103,138],[109,152],[156,187],[156,217],[143,220],[121,228],[108,209],[90,193],[76,172],[72,160]],"shoe":[[114,220],[143,211],[156,209],[156,248],[109,248]]},"arm":[[65,74],[48,101],[34,118]]},{"front":{"leg":[[54,133],[81,133],[85,150],[77,165],[70,184],[61,204],[48,230],[20,229],[0,219],[23,204],[34,177]],"shoe":[[0,213],[22,213],[28,219],[44,224],[50,230],[48,243],[0,243]]},"back":{"leg":[[79,134],[102,134],[116,155],[158,186],[158,206],[144,211],[122,222],[110,204],[91,188],[76,169],[74,155]],"shoe":[[115,214],[143,204],[158,203],[158,243],[112,243]]},"arm":[[65,72],[49,97],[34,115]]}]);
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
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},PERIOD=1.12,STANCE=.62;
function rotate(p,a){return [p[0]*Math.cos(a)-p[1]*Math.sin(a),p[0]*Math.sin(a)+p[1]*Math.cos(a)]}
function lengths(l){return [len(l.j[0],l.j[1]),len(l.j[1],l.j[2])]}
function footTarget(def,leg,step,index,side,scale){
 const floor=def.height-2,q=step.stance?step.phase/STANCE:(step.phase-STANCE)/(1-STANCE);
 const x=step.stance?61*(q-.5):30.5-61*smooth(q)+61*(1-STANCE)/STANCE*q*(1-q)*(1-2*q);
 const points=SOLES[index][side],toe=points[0],heel=points.at(-1);
 const base=Math.atan2(heel[1]-toe[1],heel[0]-toe[0]),angle=-step.footAngle-base;
 const sole=points.map(p=>rotate([p[0]-leg.j[2][0],p[1]-leg.j[2][1]],angle));
 const lowest=Math.max(...sole.map(p=>p[1])),blend=smooth((step.footAngle+.13)/.26);
 const pivotX=sole.at(-1)[0]+(sole[0][0]-sole.at(-1)[0])*blend;
 return {ankle:[def.center+x*scale-pivotX,floor-step.lift*scale-lowest],angle,stance:step.stance,lift:step.lift*scale,sole,referenceX:def.center+x*scale};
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
 const phase=t*(index===0?1:.93)+(index===0?0:.31),[a,b]=walkStepPair(phase);
 const legs=[def.front,def.back],sizes=legs.map(lengths),scale=sizes.flat().reduce((s,v)=>s+v,0)/170;
 const targets=[footTarget(def,legs[0],a,index,0,scale),footTarget(def,legs[1],b,index,1,scale)];
 const px=def.hip[0]-.6*Math.sin(4*Math.PI*phase/PERIOD),off=legs.map(l=>[l.j[0][0]-def.hip[0],l.j[0][1]-def.hip[1]]);
 const bounds=targets.map((target,i)=>{
  const dx=target.ankle[0]-px-off[i][0],reach=sizes[i][0]+sizes[i][1]-2.8;
  return target.ankle[1]-Math.sqrt(Math.max(1,reach*reach-dx*dx))-off[i][1];
 });
 const py=(bounds[0]+bounds[1]+Math.hypot(bounds[0]-bounds[1],.65))/2,hip=i=>[px+off[i][0],py+off[i][1]];
 const front=solveLeg(legs[0],hip(0),targets[0]),back=solveLeg(legs[1],hip(1),targets[1]);
 const arm=walkerArmPose(phase,-1),swing=Math.atan2(arm.elbow[0]-arm.shoulder[0],arm.elbow[1]-arm.shoulder[1]);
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
function sections(j,width,shrink=1,tail=.42){
 const u=unit(sub(j[1],j[0])),v=unit(sub(j[2],j[1])),nu=normal(u),nv=normal(v);
 const mid=unit(add(nu,nv)),half=Math.min(width,Math.min(len(j[0],j[1]),len(j[1],j[2]))*.52/Math.max(.05,Math.abs(dot(mid,u))));
 const knee=mul(mid,half*shrink),a=mul(nu,width),b=mul(nv,width);
 const centers=[add(j[0],mul(sub(j[0],j[1]),.45)),j[0],j[1],j[2],add(j[2],mul(sub(j[2],j[1]),tail))];
 const normals=[a,a,knee,b,b];
 return centers.map((p,i)=>[add(p,normals[i]),p,sub(p,normals[i])]);
}
const area=(a,b,c)=>cross(sub(b,a),sub(c,a));
function makeTriangles(source,dest){
 const triangles=[];
 for(let i=0;i<source.length-1;i++)for(let k=0;k<2;k++){
  for(const nodes of [[[i,k],[i+1,k],[i,k+1]],[[i,k+1],[i+1,k],[i+1,k+1]]]){
   const a=nodes.map(([r,c])=>source[r][c]),b=nodes.map(([r,c])=>dest[r][c]);
   triangles.push({source:a,dest:b,folded:area(...a)*area(...b)<=1e-5});
  }
 }return triangles;
}
export function menTextureMesh(sourceJoints,targetJoints,width=30,tail=.42){
 const source=sections(sourceJoints,width,1,tail);
 // A highly bent elbow or knee is allowed to compress locally rather than
 // fold an entire strip over itself. The centers and bone lengths never move.
 for(const q of [1,.85,.7,.55,.4,.25,.1,.035]){
  const dest=sections(targetJoints,width,q,tail),triangles=makeTriangles(source,dest);
  if(triangles.every(t=>!t.folded))return {source,dest,triangles,compression:q};
 }
 return null;
}
export function menLegMesh(leg,p){return menTextureMesh(leg.j,[p.hip,p.knee,p.ankle],30)}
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
   const center=mul(tri.dest.reduce(add,[0,0]),1/3),expanded=tri.dest.map(p=>add(p,mul(unit(sub(p,center)),.35)));
   polygon(c,expanded);c.clip();c.transform(...m);polygon(c,mask);c.clip();c.drawImage(img,0,0);
  }finally{c.restore();}
 }
 return true;
}
function legDraw(c,img,l,p,mask){
 // Preserve the existing rigid-segment route as a fallback for damaged
 // geometry; never omit a leg or a shoe.
 if(!drawTextureMesh(c,img,mask.leg,menLegMesh(l,p))){
  patch(c,img,l.cut[0],l.j[0],l.j[1],p.hip,p.knee);
  patch(c,img,l.cut[1],l.j[1],l.j[2],p.knee,p.ankle);
 }
 rotated(c,img,mask.shoe,l.j[2],p.ankle,p.angle);
}
export function menArmJoints(index,p){
 const src=MEN_MESH_MASKS[index].arm,shoulder=add(src[0],[p.bodyX,p.bodyY]);
 const elbow=add(shoulder,rotate(sub(src[1],src[0]),p.armAngle));
 const bend=.09*Math.sin(2*Math.PI*p.phase/PERIOD+.55+index*.35);
 const wrist=add(elbow,rotate(sub(src[2],src[1]),p.armAngle+bend));
 return [shoulder,elbow,wrist];
}
export function drawMenCandidate(c,img,index,t,x,ground,height,dir=-1){
 const d=MEN[index];if(!d||img.width!==d.width||img.height!==d.height||!Number.isFinite(t)||!Number.isFinite(height)||height<=0)return false;
 const p=menPose(d,t,index),s=height/d.height;
 c.save();try{
  c.translate(x,ground);c.scale(dir===-1?s:-s,s);c.translate(-d.center,-d.height+2);
  const masks=MEN_MESH_MASKS[index];
  legDraw(c,img,d.back,p.back,masks.back);legDraw(c,img,d.front,p.front,masks.front);
  // Paint the far arm once, behind the torso; exclude its old silhouette.
  if(!drawTextureMesh(c,img,d.arm.poly,menTextureMesh(masks.arm,menArmJoints(index,p),18,.9)))rotated(c,img,d.arm.poly,d.arm.pivot,[d.arm.pivot[0]+p.bodyX,d.arm.pivot[1]+p.bodyY],p.armAngle);
  const edge=d.arm.edge,first=edge[0],last=edge.at(-1);
  c.save();try{
   c.translate(p.bodyX,p.bodyY);polygon(c,d.upper);c.clip();
   polygon(c,[[0,0],[d.width,0],[d.width,d.height],[last[0],d.height],...edge.slice().reverse(),[0,first[1]]]);c.clip();c.drawImage(img,0,0);
  }finally{c.restore();}
 }finally{c.restore();}
 return true;
}
