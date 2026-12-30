import {walkLeg,walkSleeve} from './expansion_scenes.js';
import {WALK_RIG,WALK_RIG_ASSETS} from './walk-rig-data.js';
import {WALK_CAPTURE_GAITS} from './walk-gait-data.js';
export {WALK_RIG_ASSETS};
const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,u)=>a+(b-a)*u;
const smooth=x=>{x=clamp(x);return x*x*x*(10+x*(-15+6*x));};
const frac=v=>v-Math.floor(v);
// Original, individually authored gait signatures. Dimensions are in each
// source character's pixels; periods are seconds for a complete two-step cycle.
// Reference: normal heel/flat/toe contact sequence and the measured variation
// in step length and speed in van der Zee et al., Scientific Data (2022).
// These parameters are artistic calibration, not imported patient/mocap data.
const gaitRows=[
 // stride, period, stance, lift, strike, push, swing skew, leg phase,
 // sway, bob, lean, rock, arm swing, arm delay, elbow bias, elbow swing
 [69,1.17,.620,7.7,.135,.165,-.10,.507,1.0,1.2,-.031,.013,.28,.10,.14,.13], // hero: steady, purposeful
 [56,.91,.590,8.9,.15,.22,.17,.489,.8,.9,-.045,.013,.25,.02,.22,.17], // brisk short steps
 [52.5,1.09,.648,6.4,.13,.15,-.22,.513,1.1,.6,-.012,.011,.15,.19,.09,.09], // gentle, relaxed
 [68,1.02,.601,9.3,.17,.25,.06,.496,1.2,1.2,-.033,.018,.34,.04,.15,.16], // longer swinging steps
 [49,1.23,.658,5.8,.12,.16,-.15,.485,.6,.5,.006,.009,.11,.26,.08,.06], // measured, restrained
 [62,.98,.610,8.1,.16,.21,.25,.518,1.5,1.0,-.026,.016,.24,.13,.19,.14], // springy, quick
 [61,1.08,.604,9.4,.15,.15,-.07,.492,1.3,.7,-.042,.019,.33,.06,.17,.14], // long confident steps
 [54,1.16,.637,7.4,.12,.13,.12,.511,.8,.5,-.014,.012,.19,.22,.23,.09] // unhurried, compact arm swing
];
const gaitKeys=['stride','period','stance','lift','strike','push','skew','legPhase','sway','bob','lean','rock','armSwing','armDelay','elbowBias','elbowSwing'];
const captureByKind=[0,2,1,0,1,3,2,1];
const baseGaits=gaitRows.map((row,kind)=>({...Object.fromEntries(gaitKeys.map((key,i)=>[key,row[i]])),stride:row[0]*.836,stance:row[2]-.043,capture:captureByKind[kind]}));
// Twelve crowd lanes include several repeated art identities. Give every
// instance a separate stable, deterministic gait; never sample random per frame.
const laneVariation=[
 [-.035,.035,-.012,-.06], [.036,-.024,.010,.04], [.040,-.038,.008,.06],
 [-.03,.047,-.008,-.04], [.020,-.03,-.010,.05], [.055,-.045,.006,.07],
 [-.045,.036,-.013,-.07], [.017,.022,.004,.03], [.065,-.017,.012,.09],
 [-.040,-.02,.003,-.05], [-.025,.043,-.006,-.03], [.028,-.045,.011,.06]
];
const gaits=baseGaits.map((g,kind)=>[Object.freeze({...g,seed:kind*1.271,drift:.026+kind*.003}),...laneVariation.map(([ds,dt,da,arm],slot)=>Object.freeze({...g,stride:g.stride*(1+ds),period:g.period*(1+dt),legPhase:g.legPhase+da,armSwing:g.armSwing*(1+arm),armDelay:g.armDelay+da*3,lift:g.lift*(1+ds*.9),sway:g.sway*(1+arm),seed:kind*1.271+(slot+1)*2.399,drift:.024+((kind*3+slot*5)%7)*.004}))]);
export function walkRigGait(kind,slot=-1){return gaits[kind]?.[slot+1]??gaits[kind]?.[0];}
export function walkRigClock(kind,t,slot=-1){
 const g=walkRigGait(kind,slot),omega=.56+((kind*7+(slot+1)*3)%9)*.077;
 // Differentiable small speed variations over several steps. The same
 // integrated clock drives the person's travel AND planted-foot trajectory.
 return t+g.drift/omega*(Math.sin(t*omega+g.seed)-Math.sin(g.seed));
}
export function walkRigImages(images){
 const tiles=WALK_RIG.map(d=>images?.[d.name]);
 return tiles.every((im,i)=>im?.width===WALK_RIG[i].width&&im?.height===WALK_RIG[i].height)?tiles:null;
}
const soleGuides=WALK_RIG.map(d=>d.legs.map(l=>{
 const left=Math.min(...l.sole.map(p=>p[0])),right=Math.max(...l.sole.map(p=>p[0])),bottom=Math.max(...l.sole.map(p=>p[1]));
 return {left,right,center:(left+right)/2,bottom};
}));
// Compact measured signals: use a continuous cubic rather than stepping
// through the reference poses. All rendered art is still the original sprite.
const cubic=(a,b,c,d,u)=>b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)));
function periodic(track,p){
 const n=track.length,x=frac(p)*n,i=Math.floor(x),u=x-i,a=track[(i+n-1)%n],b=track[i],c=track[(i+1)%n],d=track[(i+2)%n];
 return b.map((v,j)=>cubic(a[j],v,c[j],d[j],u));
}
// Zero-phase low pass on the cyclic capture only. Do not filter a planted
// foot or its ground transform, which must travel at exactly the lane speed.
const filteredTracks=WALK_CAPTURE_GAITS.map(({track})=>track.map((row,i)=>row.map((v,k)=>{
 const at=j=>track[(i+j+track.length)%track.length][k];
 return (at(-2)+4*at(-1)+6*v+4*at(1)+at(2))/16;
})));
function swingSample(track,q){
 const x=clamp(q)*(track.length-1),i=Math.min(track.length-2,Math.floor(x)),u=x-i,a=track[Math.max(0,i-1)],b=track[i],c=track[i+1],d=track[Math.min(track.length-1,i+2)];
 return b.map((v,j)=>clamp(cubic(a[j],v,c[j],d[j],u),0,1));
}
function capturePhase(p,g){
 // Align the measured opposite contact with this actor's asymmetric step.
 const half=1-g.legPhase,delta=(.5-half)/Math.sin(Math.PI*half)**2;
 return frac(p+delta*Math.sin(Math.PI*p)**2);
}
// The horizontal compensation of a rigid convex sole rolling on the floor
// is the integral of its lowest rotated point. Tabulate once, not per pose.
// No heel or toe drags around a fictitious fixed center during weight transfer.
const rollingSoles=WALK_RIG.map(d=>d.legs.map(l=>{
 const step=.002,N=200,integral=new Float64Array(2*N+1);
 const height=a=>{const sa=Math.sin(a),ca=Math.cos(a);let y=-Infinity;for(const [x,v] of l.sole)y=Math.max(y,x*sa+v*ca);return y;};
 for(let i=1;i<=N;i++){integral[N+i]=integral[N+i-1]+step*(height((i-1)*step)+height(i*step))*.5;integral[N-i]=integral[N-i+1]-step*(height(-(i-1)*step)+height(-i*step))*.5;}
 return {height,offset:a=>{const x=clamp(a/step+N,0,2*N),i=Math.min(2*N-1,Math.floor(x));return mix(integral[i],integral[i+1],x-i);}};
}));
export function walkRigFoot(phase,g,sole,guide,variation=0,side=0,rolling=null){
 const p=frac(phase),stance=p<g.stance,q=stance?p/g.stance:(p-g.stance)/(1-g.stance);
 const v=g.stride*(1-g.stance)/g.stance;
 const u=q+(g.skew*.40+variation*.06)*4*q*q*(1-q)*(1-q);
 const sample=swingSample(WALK_CAPTURE_GAITS[g.capture].swing[side],u);
 // Ankle moves backwards briefly after push-off and follows the recorded
 // acceleration through swing, without jumps at the planted transitions.
 const envelope=Math.sin(Math.PI*u)**2;
 const measured=(v*u+g.stride*sample[0])/(g.stride+v);
 // Minimum-jerk swing preserves stance velocity at both contacts.
 const ease=smooth(u)+.08*envelope*(measured-smooth(u));
 const x=stance?g.stride*(q-.5):g.stride/2+v*q-(g.stride+v)*ease;
 // Leave flexion for the softer pelvic drop at toe-off.
 const lift=stance?0:g.lift*.91*(1+variation*.045)*(.12*sample[1]*Math.sin(Math.PI*u)+.88*Math.sin(Math.PI*u)**2);
 // Heel rocker, flat weight-bearing, then forefoot rocker starting at
 // terminal stance. Peak plantar flexion follows toe-off so the ankle
 // continues the push instead of reversing on the release frame.
 const rise=g.stance*.62,peak=g.stance+.052,flat=g.stance+(1-g.stance)*.62;
 const angle=g.strike*(1-smooth(p/.15))-g.push*smooth((p-rise)/(peak-rise))
  +g.push*smooth((p-peak)/(flat-peak))+g.strike*smooth((p-flat)/(1-flat));
 const ca=Math.cos(angle),sa=Math.sin(angle);let bottom=-Infinity;for(const [sx,sy] of sole)bottom=Math.max(bottom,sx*sa+sy*ca);
 const centerX=guide.center*ca-guide.bottom*sa;
 return {phase:p,stance,lift,angle,x,ankle:[x+(rolling?rolling.offset(angle):guide.center-centerX),-lift-bottom],bottom};
}
function kneeAt(hip,ankle,L,M){
 const dx=ankle[0]-hip[0],dy=ankle[1]-hip[1],dist=Math.hypot(dx,dy);
 if(dist<=1e-8||dist>=L+M||dist<=Math.abs(L-M))return null;
 const ux=dx/dist,uy=dy/dist,a=(L*L-M*M+dist*dist)/(2*dist),h=Math.sqrt(Math.max(0,L*L-a*a));
 // Both knees always bend towards the toes, not backwards or sideways.
 return [hip[0]+ux*a-uy*h,hip[1]+uy*a+ux*h];
}
function pointAt(p,len,a){return [p[0]-len*Math.sin(a),p[1]+len*Math.cos(a)];}
export function walkRigScale(kind){return 244/(WALK_RIG[kind].sourceHeight-12);}
export function walkRigSpeed(kind,slot=-1){const g=walkRigGait(kind,slot);return g.stride/(g.stance*g.period)*walkRigScale(kind)*180/244;}
function bodyMap(d,pelvis,torsoAngle,headAngle,headRise,chestMotion){
 const hem=d.parts.body[3]/d.scale,H=d.hips[1],neck=Math.max(40,Math.round(d.shoulder[1]-13)),chest=Math.round(d.shoulder[1]+12),waist=Math.round(H-22);
 const baseX=pelvis[0]-d.hips[0],baseY=pelvis[1]-H;
 // Independently moving pelvis, spine/chest and neck. Horizontal bands
 // share both endpoints, so the original coat and face remain connected.
 // The neck steadies the head instead of rocking the full silhouette.
 const upperX=torsoAngle*(H-chest)+chestMotion;
 const neckX=upperX+torsoAngle*(chest-neck)*.65;
 const nodes=[
  [0,baseX+neckX+headAngle*neck,baseY+headRise],
  [neck,baseX+neckX,baseY+headRise*.45],
  [chest,baseX+upperX,baseY],
  [waist,baseX+upperX*.27,baseY],
  [hem,baseX,baseY]
 ];
 const bands=nodes.slice(0,-1).map((n,i)=>{const next=nodes[i+1],h=next[0]-n[0],sx=(next[1]-n[1])/h,sy=(next[2]-n[2])/h;
  return {lo:n[0],hi:next[0],sx,sy,tx:n[1]-sx*n[0],ty:n[2]-sy*n[0]};
 });
 const at=(x,y)=>{const b=bands.find(b=>y<=b.hi)??bands.at(-1);return [x+b.sx*y+b.tx,(1+b.sy)*y+b.ty];};
 return {bands,at};
}
// The head is a rigid drawing, hinged at its own neck rather than sheared
// with the chest. A continuous neck bridge joins the rotated head to the
// unmodified trunk at two rows; long hair stays attached to the same mesh.
function headRig(d,map,angle){
 const [x,y,top,bottom,,sink]=d.headJoint,fit=d.neckFit,ca=Math.cos(angle),sa=Math.sin(angle);
 // The reserve original has a pronounced forward head and an oblique
 // neckline. Use the measured collar base instead of the old head's
 // forward pivot. Its anatomical neck axis is almost vertical, with a
 // small forward offset, and the existing collar is the fixed lower seam.
 const collar=fit?map.at(...fit.collar):null;
 const base=fit?[collar[0]-fit.forward,collar[1]-fit.length]:map.at(x,y);
 const a=ca,b=sa,c=-sa,e=ca,tx=base[0]-a*x-c*y,ty=base[1]+sink-b*x-e*y;
 const matrix=[a,b,c,e,tx,ty],at=(x,y)=>[a*x+c*y+tx,b*x+e*y+ty];
 const triangles=[],line=fit?.line??[[d.headBridge[0],bottom],[x,bottom],[d.headBridge[1],bottom]];
 for(let i=0;i<line.length-1;i++){
  const bl=line[i],br=line[i+1],tl=[bl[0],top],tr=[br[0],top];
  const tl2=at(...tl),tr2=at(...tr),bl2=map.at(...bl),br2=map.at(...br);
  triangles.push({src:[tl,tr,bl],dst:[tl2,tr2,bl2]},{src:[tr,br,bl],dst:[tr2,br2,bl2]});
 }
 const contour=fit?{front:at(fit.topEdges[0],top),nape:at(fit.topEdges[1],top),
  frontBase:map.at(...fit.frontBase),midBase:map.at(67,59),napeBase:map.at(...fit.napeBase)}:null;
 return {matrix,top,bottom,triangles,pivot:[base[0],base[1]+sink],angle,collar,neckLine:fit?line:null,contour};
}
// Precompute the lowest feasible pelvis trajectory from both leg chains.
// Anticipate weight transfer on either side of heel contact. This is a
// periodic filter, so seeking directly to a frame gives the same pose.
const pelvisCycles=new WeakMap();
function support(kind,d,g,p,t){
 const phase=capturePhase(p,g),v=periodic(filteredTracks[g.capture],phase);
 const [L,M]=d.legs[0].lengths,len=L+M;
 // Actual forward acceleration relative to mean travel and a small
 // projected component of the measured lateral weight shift.
 const pelvisX=clamp(v[16]*len*.45,-2.0,2.0)+v[14]*g.sway*13*.25;
 const feet=d.legs.map((l,i)=>walkRigFoot(p+i*g.legPhase,g,l.sole,soleGuides[kind][i],t===null?0:Math.sin(t*.83+g.seed+i*1.8),i,rollingSoles[kind][i]));
 // Front/rear capture supplies pelvic drop, and side view supplies the
 // alternating forward hip position. Both leg roots remain on one pelvis.
 const hipF=v[1]*len*.80,hipD=v[2]*len*.57;
 const hipX=[pelvisX-1.6+hipF,pelvisX+1.6-hipF],hipDrop=[hipD,-hipD];
 const flatY=Math.max(...d.legs.map((l,i)=>-soleGuides[kind][i].bottom-(l.lengths[0]+l.lengths[1])*.997));
 const desired=flatY+clamp(v[0]*len*.60,-1.9,1.9)+g.bob*.30;
 const bounds=feet.map((f,i)=>{
  const [a,b]=d.legs[i].lengths,reach=(a+b)*.998,dx=f.ankle[0]-hipX[i];
  return f.ankle[1]-Math.sqrt(Math.max(1,reach*reach-dx*dx))-hipDrop[i];
 });
 return {phase,v,len,pelvisX,feet,hipX,hipDrop,desired,limit:Math.max(...bounds)};
}
function pelvisCycle(kind,d,g){
 if(pelvisCycles.has(g))return pelvisCycles.get(g);
 const n=96;
 const samples=Array.from({length:n},(_,i)=>support(kind,d,g,i/n,null));
 const raw=samples.map(({limit,desired})=>{
  return Math.max(limit,desired);
 });
 // Dilate the reach constraints before filtering so a support knee
 // never has to flip or stretch to meet the ground.
 const envelope=raw.map((v,i)=>{
  for(let j=-14;j<=14;j++)v=Math.max(v,raw[(i+j+n)%n]-.012*j*j);
  return v;
 });
 const curve=envelope.map((_,i)=>{
  let sum=0,total=0;
  for(let j=-14;j<=14;j++){
   const w=Math.exp(-j*j/40);
   sum+=w*envelope[(i+j+n)%n];total+=w;
  }
  return [sum/total+.61];
 });
 // Keep a constant knee reserve for this entire stride. Limit it from
 // the most flexed stance and swing of either leg to avoid adding a bob at contact.
 let reserve=.48;
 for(const [j,{feet,hipX,hipDrop}] of samples.entries())for(const [i,foot] of feet.entries()){
  const [a,b]=d.legs[i].lengths,[x,y]=foot.ankle;
  const minReach2=a*a+b*b+2*a*b*Math.cos((foot.stance?35:57.5)*Math.PI/180);
  const clearance=y-hipDrop[i]-Math.sqrt(Math.max(0,minReach2-(x-hipX[i])**2));
  reserve=Math.min(reserve,clearance-curve[j][0]-(foot.stance?.12:g.lift*.05));
 }
 for(const row of curve)row[0]+=Math.max(0,reserve);
 pelvisCycles.set(g,curve);
 return curve;
}
export function walkRigPose(kind,t,slot=-1){
 const d=WALK_RIG[kind],g=walkRigGait(kind,slot);if(!d||!g||!Number.isFinite(t))return null;
 const p=frac(walkRigClock(kind,t,slot)/g.period),variation=Math.sin(t*.83+g.seed);
 const {phase,v,len,pelvisX,feet,hipX,hipDrop,limit}=support(kind,d,g,p,t);
 const target=periodic(pelvisCycle(kind,d,g),p)[0];
 const pelvisY=.5*(target+limit+Math.hypot(target-limit,.38));
 const legs=feet.map((f,i)=>{
  const hip=[hipX[i],pelvisY+hipDrop[i]],ankle=f.ankle,[a,b]=d.legs[i].lengths,knee=kneeAt(hip,ankle,a,b);
  return {...f,hip,knee,ankle,lengths:[a,b]};
 });
 const torsoAngle=g.lean+v[5]*.64,headStabilizer=clamp(v[6]*.38,-.032,.032);
 // Different resting gaze for every drawing and each repeated crowd
 // identity. Slow, subtle individual changes are not tied to every step.
 const headBias=slot<0?0:(((slot*7+kind*3)%13)-6)*.004;
 // Brief weight-independent glances. Offset the timing for each pedestrian.
 const gazePeriod=8.9+1.7*Math.sin(g.seed),time=frac((t+g.seed)/gazePeriod)*gazePeriod;
 const glance=(smooth((time-.6)/.63)-smooth((time-1.93)/.84))*.034
  -(smooth((time-4.04)/.82)-smooth((time-5.35)/.71))*.026;
 const headAngle=d.headJoint[4]+headBias+headStabilizer*.62+glance+
   .018*Math.sin(t*(.43+kind*.023)+g.seed)+.009*Math.sin(t*.19+g.seed*1.7);
 const pelvis=[pelvisX,pelvisY],headRise=clamp(v[7]*len*.6,-.55,.55);
 const map=bodyMap(d,pelvis,torsoAngle,headStabilizer,headRise,v[15]*len*.12),head=headRig(d,map,headAngle);
 // Let wrist and elbow settle in sequence as the upper arm reverses.
 // Sample absolute capture time so a seek has no warm-up frame.
 const track=filteredTracks[g.capture],armTime=phase-g.armDelay/TAU;
 const av=periodic(track,armTime),distal=periodic(track,armTime-.032/g.period);
 const arms=[0,1].map(i=>{
  const side=i?-1:1;
  const shoulder=map.at(d.shoulder[0]+(i?1.9:-1.5)+side*v[3]*len*.65,d.shoulder[1]+(i?.7:0)+side*v[4]*len*.48);
  // Measured individual arm acceleration and elbow flexion, independently
  // retargeted to the drawing's exact bone lengths, with relaxed wrist.
  const upper=.012+g.armSwing*(1+.025*variation)*av[8+i]+(i?-.014:.014);
  const flex=clamp(g.elbowBias+g.elbowSwing*.55+(g.elbowSwing+.045)*distal[10+i],.035,.62);
  const fore=upper+flex,wristAngle=fore+clamp(distal[12+i]*.075+.28*(distal[8+i]-av[8+i]),-.09,.09);
  const elbow=pointAt(shoulder,d.armLengths[0],upper),wrist=pointAt(elbow,d.armLengths[1],fore);
  return {shoulder,elbow,wrist,upper,fore,wristAngle,lengths:d.armLengths};
 });
 return {phase:p,pelvis,body:[pelvisX-d.hips[0],pelvisY-d.hips[1]],torsoAngle,headAngle,head,bodyBands:map.bands,weightShift:v[14],legs,arms};
}
const pieceCache=new WeakMap(),faceReferences=new WeakMap();
export function releaseWalkRig(images){
 for(const name of WALK_RIG_ASSETS){const image=images?.[name];if(!image)continue;
  const p=pieceCache.get(image);if(p){for(const tile of Object.values(p)){tile.close?.();}pieceCache.delete(image);}faceReferences.delete(image);
 }
}
// Pieces are roughly 2x native sprite density. Crop only the small body
// pieces, never a complete timed sequence. This is shared by preview/export.
export async function prepareWalkRig(images,makeCanvas,signal){
 const refs=walkRigImages(images);if(!refs)return false;
 const check=()=>{if(signal?.aborted)throw Error('Walk preparation cancelled');};check();
 async function prepare(ref,i){
  if(pieceCache.has(ref))return;
  check();
  // One compact GPU-friendly bitmap per person. Start all eight independent
  // requests together, not eight sequential decoder/texture waits.
  if(typeof createImageBitmap==='function'){
   let bitmap;
   try{bitmap=await createImageBitmap(ref);}catch{}
   if(signal?.aborted){bitmap?.close();check();}
   if(bitmap){
    if(pieceCache.has(ref))bitmap.close();
    else pieceCache.set(ref,{atlas:bitmap});
    return;
   }
  }
  if(pieceCache.has(ref))return;
  const tiles={};
  for(const [name,r] of Object.entries(WALK_RIG[i].parts)){
   if(name==='faceRef')continue;
   const [sx,sy,w,h]=r,tile=makeCanvas(w,h),g=tile.getContext('2d');g.drawImage(ref,sx,sy,w,h,0,0,w,h);tiles[name]=tile;
  }
  check();pieceCache.set(ref,tiles);
 }
 // Await every job on cancellation as well; no abandoned late textures.
 const results=await Promise.allSettled(refs.map(prepare));check();
 const failed=results.find(r=>r.status==='rejected');if(failed)throw failed.reason;
 return true;
}
export function walkRigFaceReference(image,kind,makeCanvas){
 if(faceReferences.has(image))return faceReferences.get(image);
 const d=WALK_RIG[kind],r=d?.parts.faceRef;if(!r)return null;
 const ref=makeCanvas(d.sourceWidth,d.sourceHeight),g=ref.getContext('2d');
 g.imageSmoothingEnabled=false;g.drawImage(image,...r.slice(0,4),0,0,d.sourceWidth,72);
 faceReferences.set(image,ref);return ref;
}
function part(c,im,d,name,x,y,angle=0){
 const [sx,sy,w,h,px,py]=d.parts[name],sc=d.scale,cache=pieceCache.get(im),tile=cache?.[name];
 c.save();try{c.translate(x,y);if(angle)c.rotate(angle);
  if(tile)c.drawImage(tile,-px,-py,w/sc,h/sc);
  else c.drawImage(cache?.atlas??im,sx,sy,w,h,-px,-py,w/sc,h/sc);
 }finally{c.restore();}
}
function legOutline(c,a,dimensions){
 const [w0,w1,w2]=dimensions.widths,A=a.hip,B=a.knee,C=a.ankle;
 const norm=(p,q)=>{const dx=q[0]-p[0],dy=q[1]-p[1],L=Math.hypot(dx,dy);return [dy/L,-dx/L];};
 const n=norm(A,B),m=norm(B,C),at=(p,q,t)=>[mix(p[0],q[0],t),mix(p[1],q[1],t)],off=(p,v,w)=>[p[0]+v[0]*w,p[1]+v[1]*w];
 const upper=at(A,B,.82),lower=at(B,C,.18),joint=[(n[0]+m[0])*.5,(n[1]+m[1])*.5];
 const top=off(A,n,w0),u1=off(upper,n,w1),k1=off(B,joint,w1*1.08),d1=off(lower,m,w1),bot=off(C,m,w2);
 const top2=off(A,n,-w0),u2=off(upper,n,-w1),k2=off(B,joint,-w1*1.08),d2=off(lower,m,-w1),bot2=off(C,m,-w2);
 c.beginPath();c.moveTo(...top);c.lineTo(...u1);c.quadraticCurveTo(...k1,...d1);c.lineTo(...bot);
 c.quadraticCurveTo(C[0],C[1]+2,...bot2);c.lineTo(...d2);c.quadraticCurveTo(...k2,...u2);c.lineTo(...top2);c.closePath();
}
function withBodyBand(c,b,draw){
 c.save();try{c.transform(1,0,b.sx,1+b.sy,b.tx,b.ty);draw();}finally{c.restore();}
}
function withHead(c,head,draw){
 c.save();try{c.transform(...head.matrix);draw();}finally{c.restore();}
}
function neckTriangle(c,triangle,draw){
 const [[x0,y0],[x1,y1],[x2,y2]]=triangle.src,[[u0,v0],[u1,v1],[u2,v2]]=triangle.dst;
 const dx1=x1-x0,dy1=y1-y0,dx2=x2-x0,dy2=y2-y0,det=dx1*dy2-dy1*dx2;
 const a=((u1-u0)*dy2-(u2-u0)*dy1)/det,b=((v1-v0)*dy2-(v2-v0)*dy1)/det;
 const k=((u2-u0)*dx1-(u1-u0)*dx2)/det,e=((v2-v0)*dx1-(v1-v0)*dx2)/det;
 c.save();try{
  c.transform(a,b,k,e,u0-a*x0-k*y0,v0-b*x0-e*y0);
  // Subpixel bleed overlaps the clip boundaries, preventing hairline cracks
  // at the neck even when a character is magnified or mirrored.
  const mx=(x0+x1+x2)/3,my=(y0+y1+y2)/3;
  c.beginPath();for(let i=0;i<3;i++){const [x,y]=triangle.src[i],len=Math.hypot(x-mx,y-my)||1,pt=[x+(x-mx)/len*.85,y+(y-my)/len*.85];if(i)c.lineTo(...pt);else c.moveTo(...pt);}
  c.closePath();c.clip();draw();
 }finally{c.restore();}
}
function drawBody(c,im,d,pose){
 const [sx,sy,w,h]=d.parts.body,cache=pieceCache.get(im),tile=cache?.body,sc=d.scale,source=tile??cache?.atlas??im,X=tile?0:sx,Y=tile?0:sy;
 const drawRows=(lo,hi)=>{const y0=Math.max(0,lo*sc),y1=Math.min(h,hi*sc);if(y1>y0)c.drawImage(source,X,Y+y0,w,y1-y0,0,y0/sc,w/sc,(y1-y0)/sc);};
 // Keep the lower bands and shoulder attachment geometry intact.
 const line=pose.head.neckLine,lower=line?Math.min(...line.map(p=>p[1])):pose.head.bottom;
 for(const b of pose.bodyBands){
  if(b.hi<=lower)continue;
  withBodyBand(c,b,()=>{
   if(line){
    // Preserve the actual oblique collar, not an arbitrary horizontal
    // cut through the sweater. The neck bridge follows exactly this seam.
    c.save();try{
     c.beginPath();c.moveTo(0,line[0][1]-.5);
     for(const [x,y] of line)c.lineTo(x,y-.5);
     c.lineTo(w/sc,line.at(-1)[1]-.5);c.lineTo(w/sc,h/sc);c.lineTo(0,h/sc);c.closePath();c.clip();
     drawRows(Math.max(lower,b.lo)-.5,b.hi+.5);
    }finally{c.restore();}
   }else drawRows(Math.max(lower,b.lo)-.5,b.hi+.5);
  });
 }
 const paintNeck=()=>{for(const triangle of pose.head.triangles)neckTriangle(c,triangle,()=>drawRows(pose.head.top-1,pose.head.bottom+1));};
 if(pose.head.contour){
  // Keep one smooth front/nape outline across the original textured neck.
  // The narrow triangle clips alone used to leave small serrations where
  // the source alpha edge fell on two different affine surfaces.
  const {front:F,nape:N,frontBase:B,midBase:M,napeBase:R}=pose.head.contour;
  c.save();try{
   c.beginPath();c.moveTo(...F);c.lineTo(...N);
   c.quadraticCurveTo((N[0]+R[0])*.5-.35,(N[1]+R[1])*.5,...R);
   c.lineTo(...M);c.lineTo(...B);
   c.quadraticCurveTo((B[0]+F[0])*.5+.5,(B[1]+F[1])*.5,...F);c.closePath();
   c.clip();
   // Sampled source skin tone is used only beneath antialias seams; the
   // original neck shading/texture is drawn over it, not substituted.
   c.fillStyle='rgb(188,188,188)';c.fill();
   paintNeck();
  }finally{c.restore();}
 }else paintNeck();
 withHead(c,pose.head,()=>drawRows(0,pose.head.top+.5));
}
export function drawWalkRig(c,im,kind,t,faceTime=t,offset=0,face=null,pose=null,paintFace=null){
 const d=WALK_RIG[kind],p=pose??walkRigPose(kind,t);if(!d||!im||!p||p.legs.some(l=>!l.knee))return false;
 const arm=i=>walkSleeve(c,im,d,p.arms[i],i===1);
 // Far arm and both legs behind the coat. Identity/depth order never flips
 // when a foot passes the other foot, so no hidden new limb can pop in.
 arm(1);
 for(const i of [1,0]){
  const a=p.legs[i],dim=d.legs[i];
  c.save();try{legOutline(c,a,dim);c.fillStyle='rgb('+dim.base.join(',')+')';c.fill();c.clip();
   walkLeg(c,im,d,a,i);
  }finally{c.restore();}
  part(c,im,d,'shoe'+i,...a.ankle,a.angle);
 }
 drawBody(c,im,d,p);
 // Face animation follows the independently stabilised head band.
 withHead(c,p.head,()=>{
  if(paintFace){
   c.save();try{c.translate(d.hips[0],d.headScalePivot);c.scale(d.head,d.head);c.translate(-d.hips[0],-d.headScalePivot);paintFace(c);}finally{c.restore();}
  }else if(face?.blink>0.005&&d.eye){
   const [x,y,r,g,b]=d.eye;
   c.save();try{c.globalAlpha*=clamp(face.blink);c.fillStyle='rgb('+[r,g,b].join(',')+')';
    c.beginPath();c.ellipse(x,y+.45,2.7,1.9,0,0,TAU);c.fill();
    c.strokeStyle='rgb('+[r*.3|0,g*.3|0,b*.3|0].join(',')+')';c.lineWidth=.65;c.beginPath();c.moveTo(x-2.1,y+.3);c.quadraticCurveTo(x,y+1.15,x+2.1,y+.1);c.stroke();
   }finally{c.restore();}
  }
 });
 arm(0);
 return true;
}
