import {heading,terrain,light,ridge} from './landscape.js';
import {spectrum} from './glow_meadow.js';
const {sin,cos,PI,exp}=Math;
const tau=PI*2;
const fract=x=>x-Math.floor(x);
const hash=i=>fract(sin(i*127.1+311.7)*43758.5453);
export function stormBeaconBars(bands){
 return Array.from({length:64},(_,i)=>{
  const u=i/63;
  return {x:.46+.537*u,y:.609,height:.004+(.063+.096*sin(PI*2*u)**4+.148*exp(-(((u-.65)*18)**2)))*bands[i]};
 });
}
export function beamDirection(t){
 const angle=t*tau/9;
 return {x:cos(angle),depth:sin(angle)};
}
function lantern(c,w,h,t){
 const {x,depth}=beamDirection(t),front=Math.max(0,depth)**10;
 c.save();c.translate(.266*w,.314*h);c.globalCompositeOperation='screen';
 const dx=x*w,dy=depth*.106*h;
 const beam=c.createLinearGradient(0,0,dx,dy);
 beam.addColorStop(0,'#fff5d7');beam.addColorStop(.25,'#fff4d8a0');beam.addColorStop(.86,'#fff8dc00');
 c.fillStyle=beam;
 for(let j=1;j<=9;j++){
  const r=h*(.045+j*.017);
  c.globalAlpha=.098*(.87+.13*depth);
  c.beginPath();c.moveTo(0,-.009*h);c.lineTo(dx,dy-r);c.lineTo(dx,dy+r);c.lineTo(0,.009*h);c.fill();
 }
 c.globalAlpha=1;
 light(c,0,0,h*(.094+front*.36),'#ffdba3',.63+.35*front);
 light(c,0,0,h*.043,'#fffbe6',1);
 c.fillStyle='#fffde4';c.beginPath();c.ellipse(0,0,.011*w,.009*h,0,0,tau);c.fill();
 c.restore();
}
// Independent crest periods, wave heights and wind. Absolute time also
// reproduces the spray on an arbitrary frame during export or a seek.
export const breakers=Array.from({length:18},(_,i)=>({
 period:5+i*.317,phase:fract(i*.618),height:.063+.156*hash(7*i),
 speed:.12+.19*hash(i+39),wind:.04+.13*hash(i+98)
}));
const impact=[[.438,.701],[.341,.736],[.181,.756],[.302,.876],[.077,.805],[.314,.924]];
function surf(c,w,h,t,bg){
 c.save();c.beginPath();
 for(const [x,y] of [[.377,.611],[1,.611],[1,1],[.222,1],[.325,.923],[.27,.822],[.213,.801],[.154,.855],[.024,.771],[.19,.764],[.17,.744],[.364,.741],[.318,.706],[.477,.707],[.392,.64]])c.lineTo(x*w,y*h);
 c.closePath();c.clip();
 if(bg){
  const count=116;
  for(let j=0;j<count;j++){
   const z=j/count,y=.61+z*.395,d=.395/count;
   const sway=.045*sin(3*t+7*z)+.019*sin(4.2*t+26*z);
   const lift=.009*sin(3*t+z*15)+.005*cos(5*t+28*z);
   const k=sin(PI*z),dx=k*sway*w;
   c.drawImage(bg,0,(y+lift*k)*bg.height,bg.width,d*bg.height,
    dx-.076*k*w,y*h,w*(1+.152*k),d*h+1);
  }
 }
 c.restore();
 for(const [i,b] of breakers.entries()){
  const [sx,sy]=impact[i%impact.length];
  const age=fract(t/b.period+b.phase)*b.period-1.42;
  if(age< -1.3||age>1.65)continue;
  const swell=1-Math.abs(age)/1.7;
  // Advect a curling foam ridge towards each impact point, then drain away.
  const travel=age<0?-age*b.speed:.064*age;
  c.fillStyle='#d6f5ff';c.beginPath();
  for(let j=0;j<180;j++){
   const a=hash(241*i+j)-.5,q=hash(j+771);
   const x=sx+travel+.112*a,y=sy+.064*travel-.043*exp(-a*a*9)*swell+.037*q*q+.008*sin(a*26+age*7);
   const r=(.001+.005*q)*h;
   c.moveTo(x*w+r,y*h);c.arc(x*w,y*h,r,0,tau);
  }
  c.globalAlpha=.37*Math.max(0,1-Math.abs(age)/1.3);c.fill();
  if(age<0||age>1.45)continue;
  for(let layer=0;layer<3;layer++){
   c.beginPath();
   for(let j=0;j<190;j++){
    const seed=i*374+j*17+layer*7,u=age-.27*hash(seed);
    if(u<=0)continue;
    const v=hash(seed+1),speed=Math.sqrt(3.5*b.height)*(.25+.8*v);
    const y=sy-u*(speed-.875*u)+.023*hash(seed+2);
    if(y>sy+.023)continue;
    const x=sx+.045*(hash(seed+3)-.5)+u*(.22*(hash(seed+4)-.6)-b.wind*u);
    const r=h*(.0011+.0037*(2-layer))*(.35+hash(seed+5))*(1-.42*u);
    c.moveTo(x*w+r,y*h);c.arc(x*w,y*h,r,0,tau);
   }
   c.globalAlpha=[.092,.32,.87][layer]*Math.min(1,age*8)*(1-age/1.45);
   c.fill();
  }
 }
 c.globalAlpha=1;
}
export function stormBeacon(c,w,h,s,t,m,img,caption){
 const bg=img['beacon.webp'],H=terrain(c,w,h,bg,'#112436','#0d232e');
 surf(c,w,H,t,bg);
 lantern(c,w,H,t);
 const bars=stormBeaconBars(s.bands);
 spectrum(c,w,H,bars,[[0,'#6cbeed'],[.64,'#98eaff'],[1,'#beaaff']],false);
 c.fillStyle='#bdedff';
 for(const [i,b] of bars.entries()){
  for(let k=1;k<=5;k++){
   c.globalAlpha=(6-k)*.064;
   c.fillRect((b.x+.005*sin(3*t+k+i*.38))*w,(b.y+.008+k*b.height*.064)*H,.007*w,.002*H);
  }
 }
 c.restore();heading(c,w,h,m,caption,'#f8fafc');
}
