// Continuous side-view retargeting, offline reference only.
// Periodic monotone cubic sampling, rigid shoe contacts, forward-bending knees.
export function sampleWalk(data,phase){
 if(!Number.isFinite(phase))throw Error('Invalid phase');
 const N=24,s=data.samples,whole=Math.floor(phase),f=(phase-whole)*N,i=Math.floor(f),u=f-i,scale=data.scale;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
 const lerp=(a,b,t)=>a+(b-a)*t;
 const value=(k,j,c)=>s[(j%N+N)%N].joints[k][c];
 const root=j=>s[(j%N+N)%N].rootTravel+Math.floor(j/N)*data.rootTravel;
 const tangent=(a,b)=>a*b<=0?0:2*a*b/(a+b);
 const cubic=(a,b,c,d,t)=>{const m=tangent(b-a,c-b),n=tangent(c-b,d-c),q=t*t;return (2*q*t-3*q+1)*b+(q*t-2*q+t)*m+(-2*q*t+3*q)*c+(q*t-q)*n;};
 const rt=cubic(root(i-1),root(i),root(i+1),root(i+2),u),keys=Object.keys(s[0].joints);
 const joints=Object.fromEntries(keys.map(k=>[k,[0,1,2].map(c=>cubic(value(k,i-1,c),value(k,i,c),value(k,i+1,c),value(k,i+2,c),u))]));
 const contacts={},targets={};let pelvis=0;
 const floor=247;
 for(const side of ['Left','Right']){
  const p=joints,H=p[side+'UpLeg'],A=p[side+'Foot'],T=p[side+'ToeBase'],[l1,l2,foot]=data.lengths[side];
  const [start,end]=data.metrics[side].stance,anchor=data.metrics[side].anchor;
  const w=smooth((f-start+2)/2)*smooth((end+2-f)/2);
  const rawAngle=Math.atan2(T[1]-A[1],T[0]-A[0]);
  const angles=s.slice(start,end+1).map(q=>{const a=q.joints[side+'Foot'],b=q.joints[side+'ToeBase'];return Math.atan2(b[1]-a[1],-(b[0]-a[0]));}).sort((a,b)=>a-b);
  const flat=Math.PI-angles[Math.floor(angles.length/2)],delta=Math.atan2(Math.sin(rawAngle-flat),Math.cos(rawAngle-flat));
  const pitch=delta*(1-w),angle=flat+pitch,fx=foot*Math.cos(angle),fy=foot*Math.sin(angle);
  const worldAnkle=anchor[0]-foot*Math.cos(flat);
  let ax=lerp(T[0]-fx,worldAnkle+rt*scale,w),ay=lerp(T[1]-fy,floor-7,w);
  const shoe=(x,y)=>[x*Math.cos(pitch)-y*Math.sin(pitch),x*Math.sin(pitch)+y*Math.cos(pitch)];
  const heel=shoe(6,7),toe=shoe(-19,7);
  ay=Math.min(ay,floor-Math.max(heel[1],toe[1]));
  const dx=ax-H[0],dy=ay-H[1],max=l1+l2-.05;
  if(Math.abs(dx)>=max)throw Error('Unreachable horizontal leg');
  pelvis=Math.max(pelvis,dy-Math.sqrt(max*max-dx*dx));
  targets[side]={ax,ay,fx,fy,pitch,heel,toe,w,l1,l2};
 }
 if(pelvis>8)throw Error('Excessive pelvis correction');
 for(const p of Object.values(joints))p[1]+=pelvis;
 for(const side of ['Left','Right']){
  const H=joints[side+'UpLeg'],K=joints[side+'Leg'],A=joints[side+'Foot'],T=joints[side+'ToeBase'],q=targets[side];
  const {ax,ay,fx,fy,pitch,heel,toe,w,l1,l2}=q,dx=ax-H[0],dy=ay-H[1],r=Math.hypot(dx,dy);
  if(r<1e-8)throw Error('Invalid projected leg');
  const reach=clamp(r,Math.abs(l1-l2)+1e-6,l1+l2-1e-6),ux=dx/r,uy=dy/r;
  const along=(l1*l1-l2*l2+reach*reach)/(2*reach),height=Math.sqrt(Math.max(0,l1*l1-along*along));
  // Fixed forward knee branch for the left-facing rig.
  joints[side+'Leg']=[H[0]+ux*along-uy*height,H[1]+uy*along+ux*height,K[2]];
  const ankle=[H[0]+ux*reach,H[1]+uy*reach,A[2]],tip=[ankle[0]+fx,ankle[1]+fy,T[2]];
  joints[side+'Foot']=ankle;joints[side+'ToeBase']=tip;
  contacts[side]={weight:w,pitch,heel:[ankle[0]+heel[0],ankle[1]+heel[1]],toe:[ankle[0]+toe[0],ankle[1]+toe[1]],reachError:Math.abs(r-reach)};
 }
 return {phase:phase-whole,rootTravel:rt+whole*data.rootTravel,joints,contacts,pelvis,floor};
}
export function verifyContinuous(data){
 let checks=0;const ok=v=>{checks++;if(!v)throw Error('Continuous check '+checks);};
 const metrics={leftSlip:0,rightSlip:0,reach:0,seam:0,maxStep:0,seamVelocityDifference:0,pelvis:0,penetration:0,bone:0};
 const anchors={};let prev=null;
 for(let i=0;i<=2400;i++){
  const x=sampleWalk(data,i/2400);metrics.pelvis=Math.max(metrics.pelvis,x.pelvis);
  if(prev)ok(x.rootTravel>prev.rootTravel);
  for(const side of ['Left','Right']){
   const c=x.contacts[side],p=['UpLeg','Leg','Foot','ToeBase'].map(k=>x.joints[side+k]);
   metrics.reach=Math.max(metrics.reach,c.reachError);
   metrics.penetration=Math.max(metrics.penetration,c.heel[1]-x.floor,c.toe[1]-x.floor);
   for(let j=0;j<3;j++){const error=Math.abs(Math.hypot(p[j][0]-p[j+1][0],p[j][1]-p[j+1][1])-data.lengths[side][j]);metrics.bone=Math.max(metrics.bone,error);ok(error<1e-8);}
   const dx=p[2][0]-p[0][0],dy=p[2][1]-p[0][1];
   ok((p[1][0]-p[0][0])*(-dy)+(p[1][1]-p[0][1])*dx>=-1e-8);
   ok(c.heel[1]<=x.floor+1e-8&&c.toe[1]<=x.floor+1e-8);
   if(c.weight===1){
    const pos=[c.heel[0]-x.rootTravel*data.scale,c.heel[1],c.toe[0]-x.rootTravel*data.scale,c.toe[1]];
    if(!anchors[side])anchors[side]=pos;
    const error=Math.max(...pos.map((v,j)=>Math.abs(v-anchors[side][j])));
    const key=side==='Left'?'leftSlip':'rightSlip';metrics[key]=Math.max(metrics[key],error);ok(error<1e-8);
    ok(Math.abs(c.heel[1]-x.floor)<1e-8&&Math.abs(c.toe[1]-x.floor)<1e-8);
   }
  }
  for(const k of Object.keys(x.joints)){
   const p=x.joints[k];ok(p.every(Number.isFinite)&&p[0]>=0&&p[0]<=160&&p[1]>=0&&p[1]<=260);
   if(prev)metrics.maxStep=Math.max(metrics.maxStep,Math.hypot(p[0]-prev.joints[k][0],p[1]-prev.joints[k][1]));
  }prev=x;
 }
 const x=sampleWalk(data,0),y=sampleWalk(data,1),m=sampleWalk(data,-.00001),p=sampleWalk(data,.00001);
 for(const k of Object.keys(x.joints)){
  metrics.seam=Math.max(metrics.seam,Math.hypot(x.joints[k][0]-y.joints[k][0],x.joints[k][1]-y.joints[k][1]));
  for(let c=0;c<2;c++)metrics.seamVelocityDifference=Math.max(metrics.seamVelocityDifference,Math.abs((x.joints[k][c]-m.joints[k][c])/.00001-(p.joints[k][c]-x.joints[k][c])/.00001));
 }
 ok(metrics.seam<1e-8);ok(metrics.seamVelocityDifference<.25);ok(metrics.maxStep<.35);ok(metrics.pelvis<2.1);ok(metrics.reach<1e-8);
 return {checks,metrics};
}
