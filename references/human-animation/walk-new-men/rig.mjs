// Independent texture-rig rehearsal. These generated silhouettes are not
// stock resources until the concealed limb artwork and raster motion pass review.
import {walkStepPair,walkerArmPose} from '../../../web/engine.js';
export const MEN=Object.freeze([
 {file:'male-1.webp',width:156,height:248,center:80,hip:[80,141],front:{j:[[76,141],[52,184],[32,224]],cut:[[[55,131],[94,133],[91,158],[72,182],[61,195],[35,191],[43,164]],[[36,177],[67,178],[55,205],[43,233],[23,239],[22,221]],[[0,215],[38,215],[49,229],[40,247],[0,247]]]},back:{j:[[87,141],[104,181],[133,220]],cut:[[[77,133],[103,133],[113,163],[121,182],[99,194],[77,165]],[[91,173],[121,176],[145,209],[153,224],[120,236],[111,209]],[[116,212],[155,210],[155,247],[115,247]]]},arm:{pivot:[49,98],poly:[[47,88],[57,100],[45,116],[36,132],[24,132],[25,119],[33,106]]},upper:[[0,0],[155,0],[155,139],[123,147],[108,149],[96,138],[55,137],[0,139]]},
 {file:'male-2.webp',width:158,height:243,center:81,hip:[81,137],front:{j:[[77,137],[51,181],[31,218]],cut:[[[54,127],[94,130],[91,154],[72,177],[61,194],[34,190],[44,164]],[[35,174],[67,175],[55,202],[42,230],[22,236],[21,218]],[[0,212],[39,212],[48,228],[40,242],[0,242]]]},back:{j:[[88,136],[105,177],[134,212]],cut:[[[78,128],[103,128],[115,161],[122,178],[99,190],[76,160]],[[90,169],[123,171],[146,203],[155,216],[122,232],[111,205]],[[120,206],[157,204],[157,242],[119,242]]]},arm:{pivot:[49,94],poly:[[44,84],[57,96],[45,111],[36,129],[24,129],[26,116],[35,103]]},upper:[[0,0],[157,0],[157,135],[121,140],[105,142],[95,134],[53,132],[0,136]]}
]);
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
// Retarget each source limb using its own measured bone lengths; solve the
// two-link knee rather than stretching a leg. Source is left-facing.
export function menLegPose(def,leg,step){
 const upper=len(leg.j[0],leg.j[1]),lower=len(leg.j[1],leg.j[2]),scale=(upper+lower)/85;
 const x=def.center-step.hip[0]*scale,y=def.height-2+step.hip[1]*scale;
 const hip=[x+(leg.j[0][0]-def.hip[0]),y+(leg.j[0][1]-def.hip[1])];
 const wanted=[def.center-step.ankle[0]*scale,def.height-2+step.ankle[1]*scale];
 const dx=wanted[0]-hip[0],dy=wanted[1]-hip[1],dist=Math.hypot(dx,dy)||1;
 const d=Math.max(Math.abs(upper-lower)+.01,Math.min(upper+lower-.01,dist)),ux=dx/dist,uy=dy/dist;
 const ankle=[hip[0]+ux*d,hip[1]+uy*d],along=(upper*upper-lower*lower+d*d)/(2*d),bend=Math.sqrt(Math.max(0,upper*upper-along*along));
 const knee=[hip[0]+ux*along-uy*bend,hip[1]+uy*along+ux*bend];
 return {hip,knee,ankle,angle:-step.footAngle,stance:step.stance};
}
export function menPose(def,t,index){
 const phase=t*(index===0?1:.93)+(index===0?0:.31);
 const [a,b]=walkStepPair(phase),front=menLegPose(def,def.front,a),back=menLegPose(def,def.back,b);
 const avg=(front.hip[1]+back.hip[1])/2,bodyY=avg-def.hip[1];
 const arm=walkerArmPose(phase,-1),swing=Math.atan2(arm.elbow[0]-arm.shoulder[0],arm.elbow[1]-arm.shoulder[1]);
 return {front,back,bodyY,armAngle:.45*swing-.12};
}
function legDraw(c,img,l,p){
 patch(c,img,l.cut[0],l.j[0],l.j[1],p.hip,p.knee);
 patch(c,img,l.cut[1],l.j[1],l.j[2],p.knee,p.ankle);
 const old=Math.atan2(l.j[2][1]-l.j[1][1],l.j[2][0]-l.j[1][0]);
 // Shoe is a separate rigid patch, with the original sole preserved.
 const sourceFootAngle=l.j[2][0]>l.j[1][0]?-.22:.08;
 rotated(c,img,l.cut[2],l.j[2],p.ankle,p.angle-sourceFootAngle);
}
export function drawMenCandidate(c,img,index,t,x,ground,height,dir=-1){
 const d=MEN[index];if(!d||img.width!==d.width||img.height!==d.height)return false;
 const p=menPose(d,t,index),s=height/d.height;
 c.save();c.translate(x,ground);c.scale(dir===-1?s:-s,s);c.translate(-d.center,-d.height+2);
 legDraw(c,img,d.back,p.back);legDraw(c,img,d.front,p.front);
 c.save();c.translate(0,p.bodyY);polygon(c,d.upper);c.clip();c.drawImage(img,0,0);c.restore();
 // Draw a bounded sleeve overlay; full independently reconstructed hidden
 // arms must replace this rehearsal before shipping.
 rotated(c,img,d.arm.poly,d.arm.pivot,[d.arm.pivot[0],d.arm.pivot[1]+p.bodyY],p.armAngle);
 c.restore();return true;
}
