import {halo,spectrum} from './glow_meadow.js';
import {snow} from './snow_globe.js';
const {cos,sin,PI,hypot}=Math;
const pulse=(t,start,d)=>t<start||t>start+d?0:sin(PI*(t-start)/d)**2;
export function stagBars(bands){
 return Array.from({length:64},(_,i)=>{
  const f=i/63;
  return {x:.11+.78*f,y:.907+.01*sin(PI*f),height:.005+(.039+.202*sin(2*PI*f)**2)*bands[i]};
 });
}
// Screen-space two-link solve. The first bend is driven by the shoulder/hip;
// the carpus and hock stay on opposite sides of their respective chains.
function joint(a,b,l,r,side){
 const dx=b[0]-a[0],dy=b[1]-a[1],d=hypot(dx,dy);
 const u=(d*d+l*l-r*r)/(2*d),v=side*Math.sqrt(Math.max(0,l*l-u*u));
 return [a[0]+(u*dx-v*dy)/d,a[1]+(u*dy+v*dx)/d];
}
export function pose(time){
 const t=time%16,step=pulse(t,1.8,1.65),rear=pulse(t,9.3,1.7);
 const shift=3*pulse(t,1.4,2.6)-2.6*pulse(t,8.9,2.5);
 const dip=pulse(t,.55,3.9)+.61*pulse(t,11,2.6);
 const turn=pulse(t,5,3.4);
 const legs=[[-59,-125,-73], [48,-127,25],[-43,-125,-42],[63,-127,70]].map(([x,y,foot],i)=>{
  const hind=i%2===1,move=i===2?step:i===1?rear:0;
  const root=[x+shift,y],a=(hind?-.56:.34)+(hind?-.24:.29)*move;
  const len=hind?49:36,upper=[root[0]+len*sin(a),y+len*cos(a)];
  const hoof=[foot-(hind?8:11)*move,-9*move];
  const angle=.24+.35*move;
  const ankle=[hoof[0]+12*sin(angle),hoof[1]-12*cos(angle)];
  const bend=joint(upper,ankle,hind?46:44,40,hind?-1:1);
  return [root,upper,bend,ankle,hoof];
 });
 return {legs,shift,neck:-.24*dip+.095*turn,head:-.15*pulse(t,.78,3.75)+.17*turn,
  ears:[pulse(t,4,.61),pulse(t,4.28,.64)+pulse(t,13.6,.48)]};
}
function shape(c,path,color,edge='#fff9c7',width=1.4){
 c.beginPath();
 for(const p of path){
  if(p.length===6)c.bezierCurveTo(...p);
  else if(p.length===4)c.quadraticCurveTo(...p);
  else c.lineTo(...p);
 }
 c.closePath();c.fillStyle=color;c.fill();c.lineWidth=width;c.strokeStyle=edge;c.stroke();
}
function limb(c,chain,hind,far){
 const size=hind?[22,11,5,3,4]:[15,8,4,3,4];
 const sides=[-1,1].map(sign=>chain.map(([x,y],i)=>{
  const a=chain[Math.max(i-1,0)],b=chain[Math.min(i+1,4)],d=hypot(b[0]-a[0],b[1]-a[1]);
  return [x+sign*size[i]*(b[1]-a[1])/d,y-sign*size[i]*(b[0]-a[0])/d];
 }));
 const [x,y]=chain[4];
 shape(c,[...sides[0].slice(0,4),[x-7,y],[x+3,y],...sides[1].slice(0,4).reverse()],far?'#c2af84':'#f2dc9f');
}
function crown(c,side){
 c.save();c.scale(side,1);
 const forks=[[[6,-10],[13,-29,41,-25,45,-62],[53,-32,24,-26,9,-8]],
 [[14,-20],[16,-30,12,-38],[20,-31,18,-21]],[[28,-27],[34,-38,29,-47],[38,-39,32,-28]],
 [[39,-39],[39,-51,34,-57],[43,-52,43,-39]],[[44,-46],[52,-54,51,-64],[56,-51,45,-41]],
 [[36,-31],[52,-35,58,-45],[53,-33,35,-27]]];
 for(const path of forks)shape(c,path,'#fff4b1','#fffbdc',1);
 c.restore();
}
function deer(c,p,t){
 c.lineJoin='round';c.lineCap='round';c.shadowColor='#ffdb79';c.shadowBlur=6;
 for(const i of [0,1,3,2])limb(c,p.legs[i],i%2,i<2);
 c.translate(p.shift,0);
 const coat=c.createLinearGradient(0,-168,0,-82);
 ['#fff9cd','#e8d39d','#cdb88a','#ffebae'].forEach((color,i)=>coat.addColorStop(i/3,color));
 shape(c,[[71,-144],[96,-145,93,-124],[88,-111,83,-120],[81,-133,71,-144]],coat);
 shape(c,[[-72,-154],[-36,-146,9,-155,54,-154],[88,-154,92,-127,77,-105],
 [56,-78,42,-108,13,-96],[-12,-85,-25,-94,-47,-88],[-75,-86,-90,-121,-72,-154]],coat);
 c.save();c.translate(-55,-131);c.rotate(p.neck);
 const mane=c.createLinearGradient(-21,-53,-2,0);mane.addColorStop(0,"#fff4b9");mane.addColorStop(1,"#ecd49e");
 shape(c,[[-22,21],[-42,-9,-38,-48,-28,-73],[-10,-75],[-13,-34,11,-21,21,-12],[10,7,-7,20,-22,21]],mane,"#0000",.7);
 c.translate(-19,-73);c.rotate(p.head);
 for(const side of [-1,1]){
  crown(c,side);c.save();c.scale(side,1);c.rotate(p.ears[side<0?0:1]*.53);
  shape(c,[[9,0],[19,-14,30,-10],[24,4,10,5]],'#efce90');c.restore();
 }
 shape(c,[[-18,-2],[-15,-18,12,-18,17,-2],[17,12,9,16,7,25],[4,30,-8,29,-10,23],[-12,13,-19,8,-18,-2]],'#f6d99b');
 c.shadowBlur=0;c.fillStyle='#574134';
 for(const x of [-11,9]){c.beginPath();c.ellipse(x,6,2.2,1.6,0,0,2*PI);c.fill();}
 c.beginPath();c.ellipse(-2,22,4.7,2.8,0,0,2*PI);c.fill();c.restore();
 c.shadowBlur=0;c.fillStyle='#fffeda';
 for(let i=0;i<54;i++){
  c.globalAlpha=.55+.4*sin(t*2+i);
  c.beginPath();c.arc(-43+111*(i*.618%1),-143+35*(i*.753%1),1.2,0,PI*2);c.fill();
 }
}
export function luminousStag(c,w,h,s,t,m,img,caption){
 const bg=img['stag-woods.webp'],span=Math.max(w,h),k=Math.min(.00235*h,.00307*w);
 c.fillStyle='#17304a';c.fillRect(0,0,w,h);
 if(bg)c.drawImage(bg,(w-span)/2,0,span,h);
 snow(c,w,h,t,false);
 c.save();c.translate(.53*w,.811*h);c.scale(k,k);
 c.globalAlpha=.46+.36*s.bass;halo(c,-24,-127,184,'#ffe48d');
 c.save();c.scale(1,.13);halo(c,0,0,156,'#ffdb84');c.restore();c.globalAlpha=1;
 deer(c,pose(t),t);c.restore();
 spectrum(c,w,h,stagBars(s.bands),[[0,'#ff875a'],[.32,'#ffdf76'],[.53,'#fff9cf'],[.73,'#30ffdd'],[1,'#54d4ff']]);
 const size=Math.min(.057*w,.05*h);
 caption(c,m,'title',{x:.5*w,y:.053*h,w:.8*w,h:1.18*size,size},[{color:'#fffade',weight:'500'}]);
}
