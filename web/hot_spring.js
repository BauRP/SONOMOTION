import {halo,spectrum} from './glow_meadow.js';
import {wave} from './neon_cove.js';
const {sin,cos,PI}=Math;
export function springBars(bands){
 return Array.from({length:64},(_,i)=>{
  const x=(i+.5)/64;
  return {x,y:.827-.04*(x-.5)**2+.008*sin(PI*4*x),
   height:.004+.24*Math.min(1,Math.max(0,bands[i]||0))*(.25+.75*sin(2*PI*x)**2)};
 });
}
// Phase and age depend on media time, so scrubbing and offline export agree.
export function plume(side,i,t){
 const seed=i*9.73+side*2.9,smoke=side===2;
 const age=(t/(4.9+sin(seed)*1.4)+i/12)%1;
 const lift=.29+.115*sin(seed*3.3),drift=age*(.036*sin(t*.87+seed)+.035*cos(seed*2.8));
 const x=[.28,.625,.737][side]+(smoke?.015:.075)*sin(seed)+drift+(smoke?.084*age:0);
 const y=[.56,.604,.451][side]+.015*cos(seed)-age*lift;
 return {x,y,r:.013+age*(.09+.034*cos(seed)),opacity:sin(age*PI)**1.4};
}
function vapor(c,w,h,t,side){
 for(let i=0;i<12;i++){
  const {x,y,r,opacity}=plume(side,i,t);
  c.globalAlpha=opacity*(side===2?.35:.25);
  for(let j=0;j<5;j++){
   const a=i*4.91+j*2.4+t*.63;
   halo(c,x*w+r*h*.52*cos(a),y*h+r*h*.84*sin(a),r*h*(.68+.22*sin(a*3)),side===2?'#a891a3':'#c9faff');
  }
 }
}
export function hotSpring(c,w,h,s,t,m,img,caption){
 const bg=img['thermal.webp'];
 c.fillStyle='#141625';c.fillRect(0,0,w,h);
 if(bg)c.drawImage(bg,0,0,w,h);
 c.save();
 c.globalCompositeOperation='screen';
 c.save();c.translate(.487*w,.61*h);c.scale(w/h,.27);
 c.globalAlpha=.45+.09*sin(t*1.6)+.18*s.bass;
 halo(c,0,0,.28*h,'#35fff8');c.restore();
 for(let i=0;i<65;i++){
  const z=(i*.618034)%1,x=.49+.155*cos(i*8.52),y=.552+.064*z;
  const a=wave(z,t+i*.12);
  c.globalAlpha=.1+.10*sin(t*2+i);c.strokeStyle='#a9ffff';c.lineWidth=.002*h;
  c.beginPath();c.moveTo(x*w,y*h);c.lineTo(w*(x+.021+.014*a),y*h);c.stroke();
 }
 c.globalAlpha=.65+.24*sin(4*t);
 halo(c,.738*w,.454*h,h*.118,'#ff5319');
 for(let i=0;i<9;i++){
  const a=(i/9+t*.26)%1;c.globalAlpha=.8*sin(a*PI);
  halo(c,(.254-.151*a+.027*sin(a*6.28))*w,(.812+.19*a)*h,.036*h,'#ff4613');
 }
 vapor(c,w,h,t,0);vapor(c,w,h,t,1);
 c.globalCompositeOperation='source-over';vapor(c,w,h,t,2);c.restore();
 spectrum(c,w,h,springBars(s.bands),[[0,'#794afa'],[.11,'#bf80ff'],[.24,'#ff5038'],[.47,'#ff7266'],[.74,'#c180ff'],[1,'#657fff']]);
 const size=Math.min(.071*w,.103*h);
 caption(c,m,'title',{x:.5*w,y:.15*h,w:.87*w,h:1.18*size,size},[{color:'#fff3ed',weight:'500'}]);
}
