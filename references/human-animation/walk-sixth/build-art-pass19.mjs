// Corrected adult proportions and measured gait retargeting. Independent artwork; shorter, slimmer legs, longer torso, smaller stride and shoes, fixed contact.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import {inflateSync} from 'node:zlib';
// Round selected contour corners with quadratic arcs; preserve pointed hair tips
// and the exact rigid sole geometry by leaving those specific paths unrounded.
function rounded(points,amount=.23){
 const out=[];
 for(let i=0;i<points.length;i++){
  const p=points[i],a=points[(i+points.length-1)%points.length],b=points[(i+1)%points.length];
  const t=Math.min(amount,3/Math.max(1,Math.hypot(a[0]-p[0],a[1]-p[1])),3/Math.max(1,Math.hypot(b[0]-p[0],b[1]-p[1])));
  const u=p.map((v,j)=>v+(a[j]-v)*t),w=p.map((v,j)=>v+(b[j]-v)*t);
  for(let k=0;k<=5;k++){const q=k/5,m=1-q;out.push([m*m*u[0]+2*m*q*p[0]+q*q*w[0],m*m*u[1]+2*m*q*p[1]+q*q*w[1]]);}
 }
 return out;
}
// Periodic, causal low-pass response to relative joint accelerations, baked
// at preparation time. No independent music-driven oscillation or time state.
function secondaryMotion(data){
 const N=96,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),at=i=>data.samples[(i%N+N)%N].joints;
 const relative=(i,a,b,k)=>at(i)[a][k]-at(i)[b][k];
 const acc=(i,a,b,k)=>relative(i+1,a,b,k)-2*relative(i,a,b,k)+relative(i-1,a,b,k);
 const vel=(i,a,b,k)=>.5*(relative(i+1,a,b,k)-relative(i-1,a,b,k));
 const filter=(fn,i)=>{let sum=0,w=0;for(let j=0;j<12;j++){const q=Math.exp(-j/3.5);sum+=fn(i-j-2)*q;w+=q;}return sum/w;};
 return Array.from({length:N+1},(_,j)=>{const i=j%N;
  const hairX=clamp(filter(k=>-65*acc(k,'Head','Neck1',0)-.8*vel(k,'Head','Neck1',0),i),-1.1,1.1);
  const hairY=clamp(filter(k=>-48*acc(k,'Head','Neck1',1),i),-.8,.8);
  const hemX=clamp(filter(k=>-24*acc(k,'Spine1','Hips',0)-1.6*vel(k,'Spine1','Hips',0),i),-1.3,1.3);
  const hemY=clamp(filter(k=>-36*acc(k,'Spine1','Hips',1),i),-.9,.9);
  const fingers=Object.fromEntries(['Left','Right'].map(side=>[side,clamp(filter(k=>-.12*vel(k,side+'Hand',side+'ForeArm',0)-.65*acc(k,side+'Hand',side+'ForeArm',0),i),-.28,.28)]));
  return {hairX,hairY,hemX,hemY,fingers};
 });
}
function frameShapes(s,blink=0,motion={hairX:0,hairY:0,hemX:0,hemY:0,fingers:{Left:0,Right:0}},expression=0){
 const p=s.joints, shapes=[], poly=(g,pts,curve=.23,material=null)=>shapes.push({g,pts:curve?rounded(pts,curve):pts,material}), add=(a,x,y)=>[a[0]+x,a[1]+y], mean=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
 const norm=(a,b)=>{let x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y);if(l<.001)throw Error("zero segment");return [-y/l,x/l];};
 const off=(a,n,v)=>add(a,n[0]*v,n[1]*v);
 function limb(a,b,c,wa,wb,wc,base,shade,light){
  const n=norm(a,b),m=norm(b,c);
  const q0=mean(n,m),ql=Math.hypot(...q0)||1,q=q0.map(v=>v/ql);
  const mix=(p,r,t)=>p.map((v,i)=>v+(r[i]-v)*t);
  const stations=[a,mix(a,b,.30),mix(a,b,.76),b,mix(b,c,.23),mix(b,c,.70),c];
  const normals=[n,n,n,q,m,m,m];
  const bend=Math.abs(n[0]*m[1]-n[1]*m[0]);
  const trousers=wa>9.8;
  const widths=trousers?[wa*.98,wa*1.025,wb*1.12,wb*(1.02+.035*bend),wb*1.07,wc*1.36,wc]:[wa*1.055,wa*1.10,wb*1.08,wb*(1.02+.04*bend),wb*1.025,wc*1.30,wc];
  const outline=(sign,scale=1,inset=0)=>stations.map((p,i)=>off(p,normals[i],sign*(widths[i]-inset)*scale));
  const L=outline(1),R=outline(-1);
  poly(36,[...L,...R.slice().reverse()],.42);
  // Broad cloth shading follows upper/lower bone axes, blended at the joint.
  poly(base,[...outline(1,1,.68),...outline(-1,1,.68).reverse()],.42,{kind:'cloth',joints:[a,b,c].map(q=>q.slice(0,2)),widths:[widths[0],widths[3],widths[6]],bend});
  // Break the long, uniform highlight into tapered folds; preserve the darker outer seam.
  const facet=(g,sign,a0,a1,b0,b1,scaleA,scaleB)=>{
   const ix=[a0,a1,b0,b1],pts=ix.map((j,k)=>off(stations[j],normals[j],sign*widths[j]*(k<2?scaleA:scaleB)));
   poly(g,pts,.38,{kind:'cloth',joints:[a,b,c].map(q=>q.slice(0,2)),widths:[widths[0],widths[3],widths[6]],bend});
  };
  facet(Math.round((shade+base)*.5),1,0,2,2,0,.88,.69);
  facet(Math.round((shade+base)*.5),1,4,6,6,4,.83,.63);
  facet(Math.round((base+light)*.5),-1,1,3,2,1,.44,.20);
  facet(Math.round((base+light)*.5),-1,4,6,5,4,.52,.30);
  // Short tapered fabric creases near the hinge, attached to the segments.
  const f=mix(a,b,.81),e=mix(b,c,.18);
  poly(shade,[off(f,n,-wb*.67),off(b,q,-wb*.24),off(e,m,-wb*.52),off(b,q,-wb*.42)],.15);
  poly(light,[off(e,m,wb*.32),off(b,q,wb*.68),off(f,n,wb*.55),off(b,q,wb*.51)],.14);
  // Anchored cloth facets vary with the hinge.
  const angle=Math.abs(n[0]*m[1]-n[1]*m[0]),fold=.35+.35*angle;
  const q1=mix(a,b,.58),q2=mix(a,b,.91),q3=mix(b,c,.38);
  poly(Math.round((base+light)/2),[off(q1,n,-wb*.26),off(q2,n,-wb*.08),off(q2,n,-wb*.26),off(q1,n,-wb*.42)],.18);
  poly(Math.round((shade+base)/2),[off(f,n,wb*.68),off(b,q,wb*.12),off(e,m,wb*.55),off(b,q,wb*.12+fold)],.13);
  poly(Math.round((light+base)/2),[off(e,m,-wc*.23),off(q3,m,-wc*.42),off(q3,m,-wc*.20),off(e,m,-wc*.08)],.12);
  // Tapered stitched outer seam and a short compression fold on the lower segment.
  const seam=stations.map((p,i)=>off(p,normals[i],-widths[i]*.81));
  const seamIn=stations.map((p,i)=>off(p,normals[i],-widths[i]*.70));
  poly(Math.round((base+shade)/2),[...seam,...seamIn.reverse()],.18);
  const k1=mix(a,b,.63),k2=mix(a,b,.82),k3=mix(b,c,.14);
  poly(Math.round((base+shade)*.5),[off(k1,n,wb*.53),off(k2,n,wb*.20),off(k3,m,wb*.35),off(k2,n,wb*.31)],.24);
  const u=mix(b,c,.50),v=mix(b,c,.66);
  poly(Math.round(shade+(base-shade)*.25),[off(u,m,-wc*.75),off(v,m,-wc*.18),off(v,m,-wc*.40),off(u,m,-wc*.89)],.23);
  // Compression folds remain close to the hinge and grow only with measured flexion.
  const inside=(n[0]*m[1]-n[1]*m[0])>=0?1:-1;
  for(let i=0;i<2;i++){
   const aa=mix(a,b,.88-i*.09),bb=mix(b,c,.09+i*.09),depth=.16+bend*.34;
   poly(Math.round(base-(base-shade)*(.45+.45*bend)),[off(aa,n,inside*wb*.62),off(b,q,inside*wb*(.62-depth)),off(bb,m,inside*wb*.60),off(b,q,inside*wb*(.52-depth))],.25);
  }
  const lower=mix(b,c,.84),end=mix(b,c,.96);
  poly(Math.round((base+light)*.5),[off(lower,m,-wc*.58),off(end,m,-wc*.75),off(end,m,-wc*.45),off(lower,m,-wc*.35)],.28);
 }
 function shoe(side,far){
  const a=p[side+"Foot"],pitch=s.contacts[side].pitch,c=Math.cos(pitch),sn=Math.sin(pitch);
  const shape=(g,pts,material=null)=>poly(g,pts.map(([x,y])=>{x*=PROPORTION;y*=PROPORTION;let yy=a[1]+x*sn+y*c;if(yy>247.0001)throw Error("shoe beyond floor");return [a[0]+x*c-y*sn,Math.min(247,yy)];}),0,material);
  shape(28,[[-19,3],[-18,0],[-12,-2],[-7,-6],[-3,-8],[3,-7],[6,-2],[6,7],[-19,7]]);
  shape(far?150:185,[[-18,3],[-16,1],[-11,-1],[-6,-5],[-3,-7],[2,-6],[5,-2],[5,3],[-17,4]],{kind:'shoe',origin:a.slice(0,2),axis:[c,sn],far});
  shape(far?175:218,[[-18,4],[-4,4],[5,3],[5,6],[-18,6]],{kind:'shoe',origin:a.slice(0,2),axis:[c,sn],far});
  shape(far?132:174,[[-17,4.5],[-4,4.6],[4,3.8],[4,4.5],[-4,5.3],[-17,5.3]]);
  shape(far?107:143,[[-16,1.6],[-13,-.1],[-12,.2],[-15,2.3]]);
  shape(far?105:141,[[-7,-5],[-3,-6],[1,-4],[3,1],[-2,2]]);
  shape(far?165:228,[[-10,-1],[-5,-3],[-4,-2],[-9,0]]);
  shape(far?165:228,[[-7,-4],[-3,-5],[-2,-4],[-6,-3]]);
  shape(55,[[-18,6],[-11,6],[-11,7],[-18,7]]);
  shape(55,[[0,6],[5,6],[5,7],[0,7]]);
  shape(far?112:151,[[-16,2],[-11,0],[-12,2],[-15,3]]);
  shape(far?184:220,[[-8,-2],[-4,-4],[-3,-3],[-7,-1]]);
  shape(far?94:122,[[1,-4],[3,-2],[3,0],[1,-1]]);
  shape(far?192:232,[[-8.8,-2.2],[-6.1,-3.8],[-5.6,-3.1],[-8.3,-1.6]]);
  shape(far?185:223,[[-5.9,-4.4],[-3.7,-5.5],[-3.1,-4.8],[-5.4,-3.8]]);
  shape(far?126:168,[[3,-2],[4,-1],[4,2],[3,2]]);
 }
 function leg(side,far){const a=p[side+"UpLeg"],b=p[side+"Leg"],c=p[side+"Foot"];limb(a,b,c,10.6,8.7,6.6,far?51:73,far?39:58,far?65:88);
  const n=norm(b,c),along=t=>add(c,(b[0]-c[0])*t,(b[1]-c[1])*t),u=along(.15),v=along(.035);
  poly(far?42:59,[off(u,n,7.1),off(v,n,6.7),off(v,n,-6.7),off(u,n,-7.1)],.16);
  poly(far?63:88,[off(u,n,-5.8),off(v,n,-5.4),off(v,n,-4.8),off(u,n,-5.1)],.12);
  shoe(side,far);
 }
 function arm(side,far){const a=p[side+"Arm"],b=p[side+"ForeArm"],c=p[side+"Hand"],tip=p[side+"HandIndex1"];const n=norm(b,c),t=norm(c,tip);limb(a,b,c,9.6,8.6,6.0,far?79:109,far?60:89,far?93:127);
  const back=add(c,(b[0]-c[0])*.13,(b[1]-c[1])*.13);
  const cuffStart=add(c,(b[0]-c[0])*.20,(b[1]-c[1])*.20);
  const cuffEnd=add(c,(b[0]-c[0])*.045,(b[1]-c[1])*.045);
  poly(far?47:59,[off(cuffStart,n,6.4),off(cuffEnd,n,5.7),off(cuffEnd,n,-5.7),off(cuffStart,n,-6.4)],.19);
  for(const t of [-3.6,-1.8,0,1.8,3.6])poly(far?75:100,[off(cuffStart,n,t),off(cuffEnd,n,t*.91),off(cuffEnd,n,t*.91+.46),off(cuffStart,n,t+.50)],.12);
  poly(38,[off(c,n,5.6),off(c,n,-5.6),off(back,n,-5.8),off(back,n,5.8)]);
  // Four tapered digits have individual proximal and distal segments in
  // the local hand plane. Their bases remain on the same measured palm.
  // The BVH provides wrist/index-base movement; finger flex is authored.
  const fx=tip[0]-c[0],fy=tip[1]-c[1],length=Math.hypot(fx,fy),u=[fx/length,fy/length];
  const angle=motion.fingers[side],rot=(v,a)=>[v[0]*Math.cos(a)-v[1]*Math.sin(a),v[0]*Math.sin(a)+v[1]*Math.cos(a)];
  const advance=(p,v,l)=>add(p,v[0]*l,v[1]*l);
  const palmEnd=advance(tip,u,.08*length);
  poly(75,[off(c,t,3.9),off(tip,t,4.1),off(palmEnd,t,3.2),off(palmEnd,t,-3.1),off(tip,t,-3.9),off(c,t,-3.6)]);
  poly(far?163:215,[off(c,t,2.9),off(tip,t,3.0),off(palmEnd,t,2.3),off(palmEnd,t,-2.2),off(tip,t,-2.9),off(c,t,-2.7)]);
  poly(far?122:173,[off(c,t,2.7),off(tip,t,2.9),off(palmEnd,t,1.8),off(tip,t,.8)]);
  const handMid=advance(c,u,length*.56);
  poly(far?177:231,[off(handMid,t,-1.8),off(tip,t,-1.55),off(palmEnd,t,-.7),off(handMid,t,-.6)],.22);
  poly(far?130:177,[off(handMid,t,1.7),off(tip,t,.4),off(tip,t,1.1),off(handMid,t,2.1)],.18);
  // Draw the visible fingers back to front, using the same wrist-relative
  // axes and slightly different relaxation angles and lengths.
  const specs=[[-2.25,.39,1.04,.08,.76],[-.77,.51,1.10,.06,.94],[.72,.48,1.06,.09,1.04],[2.12,.37,.90,.14,1.14]];
  // Fingers have three actual linked segments. Distal flex follows the
  // middle joint; lengths are invariant, not independent oscillations.
  const perpendicular=v=>[-v[1],v[0]],average=(v,w)=>[(v[0]+w[0])*.5,(v[1]+w[1])*.5];
  for(let k=0;k<specs.length;k++){
   const [offset,relative,width,rest,response]=specs[k],base=off(tip,t,offset);
   const flex=Math.max(-.06,Math.min(.30,.12+angle*.60)),a0=rest+angle*response;
   const v0=rot(u,a0),v1=rot(u,a0+flex),v2=rot(u,a0+flex+flex*.67);
   const L=length*relative,j1=advance(base,v0,L*.46),j2=advance(j1,v1,L*.32),last=advance(j2,v2,L*.22);
   const n0=perpendicular(v0),n1=perpendicular(v1),n2=perpendicular(v2),m1=average(n0,n1),m2=average(n1,n2);
   const outline=(g,scale)=>poly(g,[off(base,n0,width*scale),off(j1,m1,width*.88*scale),off(j2,m2,width*.70*scale),off(last,n2,width*.48*scale),advance(last,v2,width*.18),off(last,n2,-width*.48*scale),off(j2,m2,-width*.70*scale),off(j1,m1,-width*.88*scale),off(base,n0,-width*scale)],.25);
   outline(75,1);outline(far?155+k*3:204+k*3,.72);
   poly(far?118:160,[off(j1,m1,width*.30),off(j1,m1,width*.57),off(j2,m2,width*.45),off(last,n2,width*.24),off(j2,m2,width*.12)],.12);
   const nail=advance(last,v2,-width*.32);
   poly(far?169:225,[off(nail,n2,-width*.20),off(nail,n2,width*.19),off(last,n2,width*.14),off(last,n2,-width*.17)],.18);
  }
  // Opposable thumb: two fixed-length phalanges, each with its own
  // local normal. The base remains attached to the palm's thenar side.
  const thumbRoot=off(advance(c,u,length*.34),t,2.2),tv0=rot(u,.43+angle*.30),tv1=rot(u,-.26-angle*.45);
  const thumbJoint=advance(thumbRoot,tv0,length*.31),thumbEnd=advance(thumbJoint,tv1,length*.28);
  const tn0=perpendicular(tv0),tn1=perpendicular(tv1),tm=average(tn0,tn1);
  poly(75,[off(thumbRoot,tn0,1.1),off(thumbJoint,tm,1.1),off(thumbEnd,tn1,.85),advance(thumbEnd,tv1,.35),off(thumbEnd,tn1,-.70),off(thumbJoint,tm,-.65),off(thumbRoot,tn0,-.45)],.24);
  poly(far?154:203,[thumbRoot,off(thumbJoint,tm,.65),off(thumbEnd,tn1,.35),off(thumbEnd,tn1,-.35),off(thumbJoint,tm,-.30)],.18);
  poly(far?115:158,[off(c,t,-2.2),off(tip,t,-2.7),off(palmEnd,t,-1.9),off(tip,t,-1.4)],.16);
 }
 const far=p.LeftArm[2]>p.RightArm[2]?"Left":"Right",near=far==="Left"?"Right":"Left",h=p.Hips,n=p.Neck1,head=p.Head;
 // The jacket's attachment at the hips is fixed; only its loose lower
 // edge follows the delayed upper-body acceleration.
 const torsoAngle=Math.atan2(h[0]-n[0],h[1]-n[1]),tc=Math.cos(torsoAngle),ts=Math.sin(torsoAngle);
 const torsoPoint=(p,x,y)=>add(p,x*1.15*tc+y*ts,-x*1.15*ts+y*tc);
 const hem=(x,y)=>{const w=Math.max(0,Math.min(1,(y-3)/13));return torsoPoint(h,x+w*motion.hemX,y+w*motion.hemY);};
 leg(far,true);arm(far,true);leg(near,false);
 const torso=[torsoPoint(n,-9,-5),torsoPoint(n,-14,1),torsoPoint(n,-16.6,9),hem(-16,-9),hem(-18,4),hem(-17,12),hem(-10,16),hem(-6,18),hem(15,15),hem(18,9),hem(17,-7),torsoPoint(n,16,5),torsoPoint(n,12,-2),torsoPoint(n,8,-7)];
 poly(36,torso,.42);poly(111,[torsoPoint(n,-8,-4),torsoPoint(n,-13,2),torsoPoint(n,-15.6,9),hem(-15,-8),hem(-17,4),hem(-16,11),hem(-10,15),hem(-6,16),hem(14,13),hem(17,8),hem(16,-7),torsoPoint(n,15,5),torsoPoint(n,11,-1),torsoPoint(n,7,-5)],.42,{kind:'cloth',joints:[n,mean(n,h),h].map(q=>q.slice(0,2)),widths:[15,16,17]});
 // The jacket's front and back panels share the torso's local lighting.
 const cloth={kind:'cloth',joints:[n,mean(n,h),h].map(q=>q.slice(0,2)),widths:[15,16,17]};
 const mid=(x,y,t)=>{const a=torsoPoint(n,x,y),b=hem(x,y);return a.map((v,i)=>v+(b[i]-v)*t);};
 poly(94,[torsoPoint(n,7,1),torsoPoint(n,15,5),hem(17,8),hem(13,13),hem(5,14),mid(6,0,.44)],.29,cloth);
 poly(122,[torsoPoint(n,-13,6),torsoPoint(n,-7,8),mid(-8,0,.45),hem(-11,11),hem(-15,10)],.28,cloth);
 // Shoulder yoke and folded collar, with the inner shirt visible.
 poly(72,[torsoPoint(n,-9,-6),torsoPoint(n,-16,5),torsoPoint(n,-8,12),torsoPoint(n,0,5),torsoPoint(n,9,11),torsoPoint(n,16,4),torsoPoint(n,8,-7)],.22);
 poly(145,[torsoPoint(n,-6,-5),torsoPoint(n,6,-5),torsoPoint(n,3,4),torsoPoint(n,-3,5)],.20);
 poly(99,[torsoPoint(n,-14,5),torsoPoint(n,-8,10),torsoPoint(n,-2,5),torsoPoint(n,-7,14),torsoPoint(n,-15,9)],.21);
 poly(62,[torsoPoint(n,3,5),torsoPoint(n,8,10),torsoPoint(n,15,5),torsoPoint(n,10,13),torsoPoint(n,6,12)],.21);
 // Long structural placket, narrow zipper and layered stitching.
 poly(65,[torsoPoint(n,-7,11),torsoPoint(n,-3.5,11),mid(-4,0,.55),hem(-4,14),hem(-7,15),mid(-7,0,.55)],.18);
 poly(154,[torsoPoint(n,-5.9,12),torsoPoint(n,-5.0,12),mid(-5,0,.55),hem(-5.0,14),hem(-5.8,14),mid(-5.8,0,.55)],.12);
 for(let i=1;i<=13;i++){const t=.16+i*.045,a=mid(-5,0,t),b=mid(-5,0,t+.015),v=[b[0]-a[0],b[1]-a[1]],len=Math.hypot(...v),along=v.map(x=>x/len),across=[along[1],-along[0]],pt=(u,w)=>add(a,across[0]*u+along[0]*w,across[1]*u+along[1]*w);poly(i%2?83:112,[pt(-.65,-.32),pt(.55,-.32),pt(.55,.32),pt(-.65,.32)],.10);}
 // Tailored yoke seam and restrained panel highlights share the torso frame.
 poly(78,[torsoPoint(n,-13,7),torsoPoint(n,-8,11),torsoPoint(n,-3,8),torsoPoint(n,-8,12),torsoPoint(n,-13,8)],.14);
 poly(137,[torsoPoint(n,-12,13),mid(-10,0,.30),mid(-10,0,.42),mid(-11,0,.28)],.22,cloth);
 poly(76,[torsoPoint(n,12,9),mid(13,0,.30),mid(14,0,.58),mid(13,0,.35)],.20,cloth);
 // Chest and hip folds taper toward their load-bearing attachment.
 poly(133,[torsoPoint(n,-13,10),mid(-10,0,.25),mid(-11,0,.55),mid(-13,0,.40)],.25,cloth);
 poly(89,[torsoPoint(n,9,12),mid(7,0,.39),hem(10,-7),mid(9,0,.45)],.24,cloth);
 poly(132,[hem(-13,3),hem(-8,1),hem(-2,0),hem(-8,3),hem(-12,5)],.26,cloth);
 poly(85,[hem(7,1),hem(14,3),hem(15,7),hem(10,5)],.23,cloth);
 // Welt pocket with dark slit and a rim, plus a ribbed waistband.
 poly(69,[hem(-14,-3),hem(-3,-4),hem(-2,-1),hem(-13,0)],.16);
 poly(145,[hem(-14,-3),hem(-3,-4),hem(-3,-3),hem(-14,-2)],.13);
 poly(81,[hem(-13,0),hem(-3,-1),hem(-4,2),hem(-12,3)],.20);
 poly(64,[hem(-15,11),hem(-6,14),hem(14,12),hem(16,14),hem(12,17),hem(-6,19),hem(-16,14)],.24);
 for(const x of [-12,-9,-6,-3,0,3,6,9,12])poly(91,[hem(x,14),hem(x+.55,14),hem(x+.45,16),hem(x-.10,16)],.08);
 // Short pocket seam and reflected fabric edge (not a moving screen overlay).
 poly(102,[hem(-12,1),hem(-5,0),hem(-5,.5),hem(-12,1.5)],.12);
 poly(125,[hem(8,7),hem(13,8),hem(13,8.8),hem(8,7.8)],.12);
 // Soft drape at the lower back and ribbed cuff of the jacket, in the same articulated frame.
 poly(83,[hem(12,-9),hem(16,-4),hem(15,3),hem(11,6),hem(13,-1)],.32,cloth);
 poly(126,[hem(-14,6),hem(-10,8),hem(-6,9),hem(-9,10),hem(-14,8)],.28,cloth);
 poly(100,[hem(4,11),hem(11,10),hem(14,12),hem(8,13)],.24,cloth);
 // Small zipper pull with a dark recessed centre.
 poly(158,[hem(-6,4),hem(-3.7,4),hem(-3.7,7.2),hem(-6,7.2)],.20);
 poly(73,[hem(-5.5,4.7),hem(-4.2,4.7),hem(-4.2,6.2),hem(-5.5,6.2)],.15);
 // Orient the head in the neck/head axis while keeping the profile consistent.
// This rotates only the head art, not the whole torso or limb positions.
 const lean=Math.max(-.14,Math.min(.14,Math.atan2(head[0]-n[0],n[1]-head[1])-.18));
 const hc=Math.cos(lean),hs=Math.sin(lean);
 const profileScale=.86,profilePivot=13;
 const headPoint=([x,y])=>{x*=profileScale;y=profilePivot+(y-profilePivot)*profileScale;return add(head,x*hc-y*hs,x*hs+y*hc);};
 const local=(g,pts,curve=.24,material=null)=>poly(g,pts.map(headPoint),curve,material);
 // Neck and adult anime profile; face planes and tapered strand highlights.
 local(55,[[-7,2],[-10,14],[-5,20],[6,18],[10,4]]);
 local(190,[[-6,4],[-8,14],[-4,18],[5,16],[8,4]],.24,{kind:'skin',origin:headPoint([0,-5]),axis:[hc,hs],scale:profileScale});
 local(147,[[-7,8],[-7,15],[-3,18],[3,16],[-1,13]],.25);
 local(176,[[-5,10],[-4,15],[-1,17],[1,15],[-1,13]],.22);
 local(48,[[-12,-23],[-18.7,-17],[-20.8,-10],[-21,-5],[-23.4,-.2],[-21.4,1.5],[-20,2.6],[-19.7,5],[-18.1,7.5],[-17.4,10.2],[-14,12.5],[-10.7,14.5],[-6.4,15.8],[1,14.8],[9,9],[13,1],[14,-16],[7,-25],[-3,-27]],.24);
 local(211,[[-11,-22],[-17.8,-16],[-19.8,-9],[-20,-5],[-22.5,-.1],[-20.5,1],[-19,2.3],[-18.9,4.6],[-17.1,7.4],[-16.5,9.6],[-13.2,11.8],[-10,13.7],[-6.4,14.8],[0,13.8],[8,8],[12,1],[13,-16],[6,-24],[-3,-26]],.32,{kind:'skin',origin:headPoint([0,-5]),axis:[hc,hs],scale:profileScale});
 local(188,[[-18.6,2],[-16.6,7],[-11,11.5],[-5,12.5],[2,11],[8,5],[11,-3],[12,2],[8,8],[0,13.4],[-6.4,14.5],[-10.5,13],[-16.2,9.5],[-18.5,4.6]],.32,{kind:'skin',origin:headPoint([0,-5]),axis:[hc,hs],scale:profileScale});
 local(216,[[-19,-9],[-15,-14],[-10,-12],[-11,-3],[-17,-1]],.32);
 local(202,[[-17,4],[-14,5],[-11,9],[-9,12],[-13,11],[-16,8]],.28);
 local(197,[[-20,-5],[-22.7,0],[-20,0],[-18,-2]],.24);
 local(207,[[-18,1],[-14,0],[-10,2],[-12,4],[-17,4]],.24);
 local(160,[[-15,11],[-9,14],[-5,14],[-9,15],[-13,13]],.16);
 local(155,[[-20.8,1],[-19.8,1.7],[-18,1.5],[-19.5,2.3]],.20);
 // Narrow nose and cheek planes in the same profile coordinates.
 local(226,[[-18,-5],[-17,-3],[-20,-.5],[-21,-.4]],.14);
 local(155,[[-22,.3],[-20.7,.9],[-19.7,.6],[-20.8,1.5]],.16);
 local(208,[[-16.6,9.4],[-12.6,10.5],[-9.5,11.4],[-12.1,11.7]],.22);
 local(198,[[-16,3],[-13,2],[-9,4],[-12,5]],.20);
 local(194,[[-15.8,6.6],[-13.2,7.5],[-10.6,10.4],[-13.7,9.3]],.22);
 local(222,[[-14.8,2.8],[-12.5,2.9],[-11.1,4],[-13.7,4.1]],.20);
 local(177,[[-12,11],[-8,12],[-5,12],[-8,13]],.14);
 // Blink is a separate selectable state, never repeated with the gait.
 const eye=(g,pts,curve)=>local(g,pts.map(([x,y])=>[x,-5.5+(y+5.5)*(1-blink)*(1-Math.abs(expression)*.12)]),curve);
 if(blink<1){
  eye(224,[[-18,-7],[-13,-10],[-8,-7],[-11,-3],[-16,-3]],.18);
  eye(55,[[-19,-8],[-14,-10],[-8,-8],[-11,-6],[-16,-7]],.10);
  // Iris, pupil and highlight remain separate in the visible profile;
  // their compression follows the lid, not a displaced whole eye tile.
  eye(105,[[-15.7,-8.1],[-11.2,-7.5],[-10.8,-5.3],[-12.2,-3.5],[-14.8,-3.8],[-16,-5.5]],.23);
  eye(53,[[-14.8,-7.7],[-12.7,-7.4],[-12,-5.4],[-13.5,-4.4],[-15,-5.5]],.22);
  eye(235,[[-15,-7.4],[-13.7,-7.4],[-13.6,-6.3],[-14.7,-6.2]],.12);
  eye(165,[[-12.5,-4.9],[-11.8,-5.5],[-12,-4.6]],.10);
 }else{
  local(57,[[-19,-5.7],[-15,-4.8],[-11,-4.9],[-8,-6.2],[-11,-5.2],[-15,-3.9],[-19,-4.7]],.12);
 }
 local(86,[[-19,-13-expression*.35],[-14,-15-expression*.8],[-9,-13-expression*.25],[-11,-12-expression*.45],[-15,-13-expression*.65]],.12);
 local(102,[[-19.6,5],[-17,5-expression*.35],[-14,6-expression*.85],[-17,6-expression*.35],[-18.8,5.9]],.22);
 local(191,[[-18,8],[-15,8-expression*.25],[-14,9-expression*.35],[-17,9]],.12);
 // A restrained cheek response reinforces the mouth/brow expression;
 // the neutral state has no added mark, and the silhouette is untouched.
 if(expression) local(expression>0?218:194,[[-16,1.6],[-13,1.0-expression*.4],[-10,2.1],[-12,3.0],[-15,2.8]],.22);
 local(173,[[4,-4],[8,-6],[11,-3],[10,3],[7,6],[4,3]],.30,{kind:'skin',origin:headPoint([0,-5]),axis:[hc,hs],scale:profileScale});
 local(106,[[6,-2],[9,-3],[9,1],[7,3],[7,0]]);
 local(213,[[7,-3],[9,-2],[8,0],[7,-1]],.16);
 local(142,[[5,1],[7,2],[8,4],[6,3]],.21);
 local(188,[[5,-3],[7,-4],[8,-3],[6,-2]],.22);
 local(203,[[-11,10],[-8,11],[-4,11],[-7,12]],.17);
 // Hair roots stay attached to the head. The lower free strands
 // inherit delayed head acceleration, attenuated towards their roots.
 const hair=(g,pts,curve)=>local(g,pts.map(([x,y])=>{const w=Math.max(0,Math.min(1,(y+20)/25));return [x+w*motion.hairX,y+w*motion.hairY];}),curve,{kind:'hair',origin:headPoint([0,-5]),axis:[hc,hs],scale:profileScale,g});
 // Swept asymmetric fringe and longer nape, with carefully retained sharp tips.
 hair(24,[[-22,-6],[-24,-14],[-24,-21],[-21,-26],[-16,-30],[-11,-32],[-5,-34.5],[1,-33.7],[7,-32.5],[13,-29],[17,-24],[20,-19],[20.4,-13],[19,-7],[17,-3],[14.2,2],[10,7],[8,4],[11,-5],[8,-13],[4,-9],[1,-5],[2,-14],[-4,-10],[-8,-5],[-7,-16],[-12,-12],[-15,-7],[-15,-17],[-19,-11]],.17);
 hair(53,[[-23,-19],[-20,-25],[-15,-29],[-10,-31.5],[-3,-32],[5,-30],[-5,-28],[-14,-24],[-19,-17]],.35);
 hair(57,[[-15,-27],[-7,-31],[3,-30],[10,-27],[4,-28],[-4,-27],[-10,-24]],.24);
 hair(47,[[6,-30],[14,-26],[18.4,-19],[19,-12],[15.8,-3],[11.5,2],[13.5,-7],[13,-16]],.23);
 hair(62,[[-20,-23],[-15,-27],[-10,-28],[-15,-25],[-18,-21]],.14);
 hair(65,[[-7,-26],[-1,-27],[5,-26],[0,-24],[-6,-23]],.18);
 hair(56,[[6,-26],[12,-24],[15,-20],[11,-22],[7,-23]],.17);
 hair(43,[[-13,-20],[-8,-23],[-5,-23],[-9,-17],[-12,-13]],.13);
 hair(41,[[-3,-21],[3,-23],[8,-21],[5,-16],[1,-10]],.13);
 hair(34,[[12,-15],[17,-13],[17,-7],[13,-1]],.15);
 // Individual tapered highlights follow the swept hair mass rather than the face.
 hair(67,[[-17,-26],[-12,-29],[-7,-30],[-12,-28],[-16,-25]],.16);
 hair(59,[[-9,-30],[-3,-31],[3,-30],[-2,-29],[-6,-28]],.14);
 hair(53,[[8,-28],[13,-25],[16,-21],[12,-24],[9,-25]],.13);
 hair(49,[[14.5,-19],[17.4,-15],[16.4,-9],[15.4,-13]],.12);
 hair(58,[[-12,-19],[-10,-23],[-7,-24],[-9,-20],[-11,-16]],.10);
 hair(52,[[0,-21],[4,-22],[6,-20],[3,-19],[1,-16]],.12);
 // Tapered strands retain the established hair inertia.
 hair(72,[[-20,-24],[-16,-28],[-13,-29],[-17,-26],[-19,-23]],.13);
 hair(47,[[-3,-29],[2,-29],[8,-26],[3,-27]],.12);
 hair(64,[[10,-25],[14,-22],[15,-19],[12,-22]],.12);
 hair(37,[[16.2,-16],[18.2,-12],[17,-7],[16,-10]],.12);
 hair(63,[[-21,-22],[-18,-26],[-14,-28],[-16,-25],[-19,-23]],.15);
 hair(54,[[-11,-30],[-5,-32],[1,-31],[-5,-30],[-9,-27]],.14);
 hair(75,[[-13,-26],[-8,-28],[-2,-29],[-6,-27],[-11,-24]],.16);
 hair(62,[[2,-28],[7,-27],[12,-23],[8,-25],[3,-26]],.15);
 hair(39,[[10,-19],[13,-16],[14,-10],[11,-13]],.16);
 hair(43,[[15,-12],[16,-7],[13,-2],[14,-7]],.14);
 hair(48,[[-6,-20],[-3,-22],[0,-21],[-4,-15],[-6,-14]],.15);
 hair(32,[[-14,-24],[-11,-22],[-14,-17],[-16,-13],[-15,-18]],.17);
 hair(37,[[3,-29],[7,-26],[10,-20],[7,-24]],.17);
 hair(74,[[-18,-25],[-15,-27],[-11,-28],[-15,-25],[-17,-23]],.17);
 hair(58,[[9,-25],[12,-22],[13,-18],[11,-22]],.15);
 hair(31,[[-20,-21],[-16,-25],[-12,-26],[-16,-22],[-19,-17]],.28);
 hair(66,[[-10,-30],[-5,-32],[1,-31],[-4,-30],[-8,-28]],.25);
 hair(35,[[13,-27],[17,-23],[18,-19],[15,-22]],.24);
 hair(49,[[17,-15],[18,-11],[16,-5],[15,-8]],.22);
 arm(near,false);return shapes;
}

// Use full polygon bounds in both full raster and expression crop.
function toneModel(g,pts,material=null){
 if(material?.kind==='cloth'){
  const segments=material.joints.slice(0,-1).map((p,i)=>{
   const q=material.joints[i+1],dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy);
   return {p,dx:dx/l,dy:dy/l,l,w0:material.widths[i],w1:material.widths[i+1]};
  });
  if(segments.every(s=>s.l>0))return {kind:'cloth',segments,bend:material.bend??0};
 }
 if(['skin','hair','shoe'].includes(material?.kind))return material;
 const x=pts.map(p=>p[0]),y=pts.map(p=>p[1]),left=Math.min(...x),right=Math.max(...x),top=Math.min(...y),bottom=Math.max(...y);
 const w=right-left,h=bottom-top;
 if(w<5||h<8||g<35||g>235)return null;
 const amp=Math.min(11,w*.42,h*.30);
 return {left,top,w,h,amp};
}
function shadeSample(g,m,x,y){
 if(m.kind==='cloth'){
  const px=x/3,py=y/3;
  let total=0,weights=0;
  for(const s of m.segments){
   const rx=px-s.p[0],ry=py-s.p[1],along=rx*s.dx+ry*s.dy,across=-rx*s.dy+ry*s.dx;
   const u=Math.max(0,Math.min(1,along/s.l)),width=s.w0+(s.w1-s.w0)*u;
   const radial=Math.max(-1,Math.min(1,across/width));
   const outside=Math.max(0,-along,along-s.l),w=1/(1+(outside/3)**2+(across/width)**2*.12);
   const light=Math.max(0,Math.sqrt(Math.max(0,1-(radial+.27)**2)));
   const lit=light*(g<95?24:29)-radial*13-14;
   const terminator=-7/(1+Math.exp(-20*(radial-.36)));
   const reflected=5*Math.exp(-(((radial-.81)/.18)**2));
   // Baked, subtle longitudinal twill in material coordinates, not time or random noise.
   const twill=1.25*Math.sin(along*2.1+across*2.6)+.65*Math.sin(along*4.2-across*1.6);
   const softEdge=3*Math.max(0,Math.abs(radial)-.63)/.37;
   const crease=(4+4*m.bend)*Math.exp(-(((u-.93-.05*radial)*10)**2))*Math.max(0,1-Math.abs(radial)*.55);
   const ridge=3*Math.exp(-(((u-.79-.08*radial)*9)**2))*Math.max(0,1-Math.abs(radial));
   total+=(lit+terminator+reflected-crease+ridge+twill*.65-softEdge)*w;weights+=w;
  }
  return Math.max(1,Math.min(255,Math.round(g+total/weights)));
 }
 if(m.kind==='hair'){
  const rx=x/3-m.origin[0],ry=y/3-m.origin[1],u=(rx*m.axis[0]+ry*m.axis[1])/m.scale,v=(-rx*m.axis[1]+ry*m.axis[0])/m.scale;
  // A broad curved band follows the swept volume, with a softer crown and occluded nape.
  const band=Math.exp(-(((v+19-.012*(u+3)**2)/5.6)**2)),crown=Math.exp(-(((u+10)/19)**2)-(((v+20)/19)**2));
  const nape=Math.max(0,Math.min(1,(u-4)/17))*Math.max(0,Math.min(1,(v+10)/13));
  const response=g<35?.78:1.06;
  const strand=2.0*Math.sin(u*.82+v*.32+.018*u*u)*Math.exp(-(((v+20)/13)**2));
  const rim=5*Math.exp(-(((u-13)/4)**2)-(((v+15)/10)**2));
  return Math.max(1,Math.min(255,Math.round(g+response*(21*band+9*crown-10*nape-6+strand+rim))));
 }
 if(m.kind==='shoe'){
  const rx=x/3-m.origin[0],ry=y/3-m.origin[1],u=rx*m.axis[0]+ry*m.axis[1],v=-rx*m.axis[1]+ry*m.axis[0];
  const toe=19*Math.exp(-(((u+12)/6)**2)-(((v+1)/3.1)**2)),instep=13*Math.exp(-(((u+3)/5)**2)-(((v+5)/2.8)**2));
  const edge=8*Math.max(0,Math.min(1,(v+1)/5));
  return Math.max(1,Math.min(255,Math.round(g+(m.far?.76:1)*(toe+instep-edge-2))));
 }
 if(m.kind==='skin'){
  const rx=x/3-m.origin[0],ry=y/3-m.origin[1],u=(rx*m.axis[0]+ry*m.axis[1])/m.scale,v=(-rx*m.axis[1]+ry*m.axis[0])/m.scale;
  const cheek=9*Math.exp(-(((u+11)/8)**2)-(((v-6)/8)**2)),temple=5*Math.exp(-(((u+7)/10)**2)-(((v+6)/9)**2));
  const jaw=15*Math.max(0,Math.min(1,(v-8)/9)),rear=12*Math.max(0,Math.min(1,(u+1)/12));
  const eyeSocket=5*Math.exp(-(((u+13)/5)**2)-(((v+1)/3)**2));
  const reflected=4*Math.exp(-(((u-2)/7)**2)-(((v-12)/4)**2));
  return Math.max(1,Math.min(255,Math.round(g+cheek+temple-jaw-rear-eyeSocket+reflected-3)));
 }
 const u=(x/3-m.left)/m.w,v=(y/3-m.top)/m.h;
 const light=1-2*Math.min(1,Math.abs(u-.32)/.72);
 return Math.max(1,Math.min(255,Math.round(g+m.amp*(light*.82+(1-v)*.24-.12))));
}
function fillTone(raw,start,end,row,xOrigin,y,g,m){
 if(!m){raw.fill(g+1,row+start,row+end);return;}
 for(let i=start;i<end;i++)raw[row+i]=shadeSample(g,m,i+xOrigin+.5,y+.5)+1;
}
function renderAtlas(data,blink=0,page=0){
 const W=960,H=1040,SS=3,out=new Uint8Array(W*H*4),frames=[],secondary=secondaryMotion(data);
 if(data.samples.length!==97||data.displaySamples!==96)throw Error("unexpected continuous data");
 for(let f=0;f<24;f++){
  const index=page*24+f,s=data.samples[index],shapes=frameShapes(s,blink,secondary[index]),w=160*SS,h=260*SS,raw=new Uint16Array(w*h);
  for(const {g,pts,material} of shapes){
   if(pts.some(([x,y])=>!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>160||y<0||y>247))throw Error("outside safe cell "+f+" "+JSON.stringify(pts));
   const tone=toneModel(g,pts,material),ys=pts.map(p=>p[1]*SS),min=Math.max(0,Math.floor(Math.min(...ys))),max=Math.min(h-1,Math.ceil(Math.max(...ys)));
   for(let y=min;y<=max;y++){
    const scan=y+.5,xx=[];
    for(let i=0,j=pts.length-1;i<pts.length;j=i++){
     const [ax,ay]=pts[j].map(v=>v*SS),[bx,by]=pts[i].map(v=>v*SS);
     if((ay>scan)!==(by>scan))xx.push(ax+(scan-ay)*(bx-ax)/(by-ay));
    }
    xx.sort((a,b)=>a-b);
    for(let i=0;i+1<xx.length;i+=2)fillTone(raw,Math.max(0,Math.ceil(xx[i]-.5)),Math.min(w,Math.ceil(xx[i+1]-.5)),y*w,0,y,g,tone);
   }
  }
  let visible=0,clear=0,bottom=-1,left=160,right=-1,hash=2166136261;
  for(let y=0;y<260;y++)for(let x=0;x<160;x++){
   let n=0,sum=0;
   for(let dy=0;dy<SS;dy++)for(let dx=0;dx<SS;dx++){const v=raw[(y*SS+dy)*w+x*SS+dx];if(v){n++;sum+=v-1;}}
   const a=Math.round(n*255/(SS*SS)),g=n?Math.round(sum/n):0,j=((Math.floor(f/6)*260+y)*W+f%6*160+x)*4;
   out[j]=out[j+1]=out[j+2]=g;out[j+3]=a;
   hash=Math.imul(hash^g,16777619);hash=Math.imul(hash^a,16777619);
   if(a>=128){visible++;bottom=y;left=Math.min(left,x);right=Math.max(right,x);}
   if(!a)clear++;
   if(y>=247&&a)throw Error("raster floor penetration "+f);
   if((x===0||x===159||y===0||y===259)&&a)throw Error("clipped frame "+f);
  }
  if(visible<3000||clear<10000||bottom<242||bottom>246)throw Error("invalid silhouette "+f+" "+visible+" "+bottom);
  frames.push({frame:index,phase:index/96,visible,clear,bottom,left,right,hash:(hash>>>0).toString(16),contacts:s.contacts,secondary:secondary[index]});
 }
 if(new Set(frames.map(f=>f.hash)).size!==24)throw Error("duplicate raster frame");
 return {width:W,height:H,pixels:out,frames};
}

function pngEncode(w,h,pixels){
 const raw=new Uint8Array((w*4+1)*h);for(let y=0;y<h;y++)raw.set(pixels.subarray(y*w*4,(y+1)*w*4),y*(w*4+1)+1);
 const compressed=[0x78,0x01];let bits=0,count=0;
 function put(v,n){bits|=v<<count;count+=n;while(count>=8){compressed.push(bits&255);bits>>>=8;count-=8;}}
 function reverse(v,n){let r=0;while(n--){r=(r<<1)|(v&1);v>>>=1;}return r;}
 function symbol(s){let c,n;if(s<=143){c=48+s;n=8;}else if(s<=255){c=400+s-144;n=9;}else if(s<=279){c=s-256;n=7;}else{c=192+s-280;n=8;}put(reverse(c,n),n);}
 const lb=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],le=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
 const db=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],de=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
 put(1,1);put(1,2);
 const recent=new Int32Array(65536);recent.fill(-1);
 const key=i=>((raw[i]*251+raw[i+1])*251+raw[i+2])&65535;
 for(let i=0;i<raw.length;){
  let best=0,dist=0;
  if(i+2<raw.length){const k=key(i),j=recent[k];if(j>=0&&i-j<=32768){let n=0,max=Math.min(258,raw.length-i);while(n<max&&raw[i+n]===raw[j+n])n++;if(n>=3){best=n;dist=i-j;}}}
  if(best>=3){let l=lb.length-1;while(lb[l]>best)l--;symbol(257+l);if(le[l])put(best-lb[l],le[l]);let d=db.length-1;while(db[d]>dist)d--;put(reverse(d,5),5);if(de[d])put(dist-db[d],de[d]);}
  else{best=1;symbol(raw[i]);}
  for(let j=0;j<best&&i+j+2<raw.length;j++)recent[key(i+j)]=i+j;i+=best;
 }
 symbol(256);if(count)compressed.push(bits&255);
 let a=1,b=0;for(const v of raw){a=(a+v)%65521;b=(b+a)%65521;}
 const u32=x=>[(x>>>24)&255,(x>>>16)&255,(x>>>8)&255,x&255];compressed.push(...u32((b<<16)|a));
 const crcTable=Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
 const chunks=[[137,80,78,71,13,10,26,10]];
 function chunk(type,bytes){let crc=0xffffffff,t=Array.from(type,c=>c.charCodeAt(0));for(const v of t)crc=crcTable[(crc^v)&255]^(crc>>>8);for(const v of bytes)crc=crcTable[(crc^v)&255]^(crc>>>8);chunks.push(u32(bytes.length),t,bytes,u32((crc^0xffffffff)>>>0));}
 chunk("IHDR",[...u32(w),...u32(h),8,6,0,0,0]);chunk("IDAT",compressed);chunk("IEND",[]);
 const out=new Uint8Array(chunks.reduce((n,c)=>n+c.length,0));let pos=0;for(const c of chunks){out.set(c,pos);pos+=c.length;}return out;
}


const FW=24,FH=32,AW=144,AH=4096;
function crop(shapes,x0,y0,coverage=null){
 const SS=3,w=FW*SS,h=FH*SS,raw=new Uint16Array(w*h),pixels=new Uint8Array(FW*FH*4);
 for(const {g,pts,material} of shapes){
  const tone=toneModel(g,pts,material),ys=pts.map(p=>p[1]*SS),min=Math.max(y0*SS,Math.floor(Math.min(...ys))),max=Math.min((y0+FH)*SS-1,Math.ceil(Math.max(...ys)));
  for(let y=min;y<=max;y++){
   const scan=y+.5,xx=[];
   for(let i=0,j=pts.length-1;i<pts.length;j=i++){
    const [ax,ay]=pts[j].map(v=>v*SS),[bx,by]=pts[i].map(v=>v*SS);
    if((ay>scan)!==(by>scan))xx.push(ax+(scan-ay)*(bx-ax)/(by-ay));
   }
   xx.sort((a,b)=>a-b);
   for(let i=0;i+1<xx.length;i+=2){
    const a=Math.max(0,Math.ceil(xx[i]-.5)-x0*SS),b=Math.min(w,Math.ceil(xx[i+1]-.5)-x0*SS);
    if(a<b)fillTone(raw,a,b,(y-y0*SS)*w,x0*SS,y,g,tone);
   }
  }
 }
 if(coverage){if(coverage.length!==raw.length)throw Error('invalid neutral coverage');for(let i=0;i<raw.length;i++)raw[i]=coverage[i]?(raw[i]||coverage[i]):0;}
 for(let y=0;y<FH;y++)for(let x=0;x<FW;x++){
  let n=0,sum=0;
  for(let dy=0;dy<SS;dy++)for(let dx=0;dx<SS;dx++){const v=raw[(y*SS+dy)*w+x*SS+dx];if(v){n++;sum+=v-1;}}
  const a=Math.round(n*255/9),g=n?Math.round(sum/n):0,j=(y*FW+x)*4;
  pixels[j]=pixels[j+1]=pixels[j+2]=g;pixels[j+3]=a;
 }
 return {pixels,coverage:raw};
}
function expressionOutputs(data){
 const motion=secondaryMotion(data),atlas=new Uint8Array(AW*AH*4),locations=[],counts=Array(8).fill(0),pages=[];let checks=0;
 const ok=(v,msg)=>{checks++;if(!v)throw Error(msg+' check '+checks);};
 for(let page=0;page<4;page++){
  const base=renderAtlas(data,0,page);pages.push({page,png:pngEncode(base.width,base.height,base.pixels),frames:base.frames});
  for(let f=0;f<24;f++){
   const index=page*24+f,s=data.samples[index],h=s.joints.Head,n=s.joints.Neck1;
   const lean=Math.max(-.14,Math.min(.14,Math.atan2(h[0]-n[0],n[1]-h[1])-.18)),c=Math.cos(lean),sn=Math.sin(lean);
   const point=(x,y)=>{x*=.86;y=13+(y-13)*.86;return [h[0]+x*c-y*sn,h[1]+x*sn+y*c];};
   const eye=point(-14,-5.5),x0=Math.floor(eye[0])-12,y0=Math.floor(eye[1])-12;
   ok(x0>=0&&y0>=0&&x0+FW<=160&&y0+FH<=260,'crop');
   locations.push([x0,y0]);
   const neutralShapes=frameShapes(s,0,motion[index],0),neutralCrop=crop(neutralShapes,x0,y0),neutral=neutralCrop.pixels;
   for(let y=0;y<FH;y++)for(let x=0;x<FW;x++){
    const a=((Math.floor(f/6)*260+y0+y)*960+f%6*160+x0+x)*4,b=(y*FW+x)*4;
    ok([0,1,2,3].every(k=>base.pixels[a+k]===neutral[b+k]),'exact base crop');
   }
   for(let expr=0;expr<3;expr++)for(let blink=0;blink<3;blink++){
    const state=expr*3+blink;if(!state)continue;
    const shapes=frameShapes(s,blink/2,motion[index],[0,1,-1][expr]);
    // Prove changed geometry is fully covered, including removed shapes.
    const outside=arr=>JSON.stringify(arr.filter(o=>o.pts.some(([x,y])=>x<x0||x>x0+FW||y<y0||y>y0+FH)));
    ok(outside(shapes)===outside(neutralShapes),'outside geometry');
    const p=crop(shapes,x0,y0,neutralCrop.coverage).pixels,px=index%6*FW,py=(Math.floor(index/6)+(state-1)*16)*FH;
    let diff=0;
    for(let y=0;y<FH;y++)for(let x=0;x<FW;x++){
     const a=(y*FW+x)*4,b=((py+y)*AW+px+x)*4;
     ok(p[a+3]===neutral[a+3],'alpha invariant');
     if(p[a]!==neutral[a])diff++;
     atlas.set(p.subarray(a,a+4),b);
    }
    ok(diff>0,'active state');counts[state-1]+=diff;
   }
  }
 }
 return {pages,png:pngEncode(AW,AH,atlas),meta:JSON.stringify({schema:1,size:[AW,AH],tile:[FW,FH],locations,states:['neutral/open','neutral/half','neutral/closed','soft/open','soft/half','soft/closed','focused/open','focused/half','focused/closed'],checks,counts},null,2)+'\n',checks,counts};
}


// Preserve every measured knee angle and planted sole. The lower-body
// skeleton, shoe geometry and root displacement use the same fixed scale.
const PROPORTION=.86;
function correctedData(data){
 const transform=([x,y,...z])=>[80+(x-80)*PROPORTION,247+(y-247)*PROPORTION,...z];
 const samples=data.samples.map(s=>{
  const j=Object.fromEntries(Object.entries(s.joints).map(([k,v])=>[k,v.slice()]));
  const h=transform(j.Hips),dy=h[1]-j.Hips[1];
  j.Hips=h;j.Spine[1]+=dy*.67;j.Spine1[1]+=dy*.34;
  for(const side of ['Left','Right'])for(const name of ['UpLeg','Leg','Foot','ToeBase'])j[side+name]=transform(j[side+name]);
  const contacts=Object.fromEntries(Object.entries(s.contacts).map(([side,p])=>[side,{...p,heel:transform(p.heel),toe:transform(p.toe)}]));
  return {...s,rootTravel:s.rootTravel*PROPORTION,joints:j,contacts};
 });
 return {...data,rootTravel:data.rootTravel*PROPORTION,samples};
}

function buildPass19(data,oldBase,oldFace){
 const result=expressionOutputs(correctedData(data)),frames=result.pages.flatMap(p=>p.frames),face=JSON.parse(result.meta);
 if(JSON.stringify(face.locations)!==JSON.stringify(oldFace.locations))throw Error('face landmarks changed');
 if(frames.length!==96||frames.some((f,i)=>f.hash===oldBase.frames[i].hash||f.bottom!==oldBase.frames[i].bottom||Object.keys(f.contacts).some(side=>['heel','toe'].some(key=>Math.abs(f.contacts[side][key][1]-(247+(oldBase.frames[i].contacts[side][key][1]-247)*PROPORTION))>1e-6))))throw Error('unexpected contact or raster result');
 if(new Set(frames.map(f=>f.hash)).size!==96)throw Error('duplicate phase');
 return {...result,baseMeta:JSON.stringify({schema:1,artPass:19,source:'art-pass17.json',compact:'candidate-compact19.json',size:oldBase.size,cell:oldBase.cell,frames,expressionChecks:result.checks},null,2)+'\n'};
}
const here=dirname(fileURLToPath(import.meta.url)),read=name=>JSON.parse(readFileSync(join(here,name),'utf8'));
const result=buildPass19(read('continuous-poses.json'),read('art-pass17.json'),read('expression-pass17.json'));
const files=[...result.pages.map(p=>['art-pass19-'+p.page+'.png',Buffer.from(p.png)]),['expression-pass19.png',Buffer.from(result.png)],['expression-pass19.json',Buffer.from(result.meta)],['art-pass19.json',Buffer.from(result.baseMeta)]];
for(const [name,bytes] of files){
 if(name.endsWith('.png')){const w=bytes.readUInt32BE(16),h=bytes.readUInt32BE(20),raw=inflateSync(bytes.subarray(41,41+bytes.readUInt32BE(33)));if(raw.length!==(w*4+1)*h)throw Error('PNG roundtrip size');}
 const path=join(here,name);
 if(process.argv.includes('--write'))writeFileSync(path,bytes);else if(!readFileSync(path).equals(bytes))throw Error('Generated output differs: '+name);
}
console.log(result.checks,'pass19 expression and raster checks passed');
