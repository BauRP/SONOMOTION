import {heading,light} from './landscape.js';
import {spectrum} from './glow_meadow.js';
const {sin,cos,exp}=Math;
const stops=[[0,'#c59267'],[.254,'#ffce77'],[.46,'#60edce'],[.64,'#47dfee'],[.785,'#92a9ff'],[1,'#e879ed']];
const bell=d=>exp(-d*d);
// Project the same height field for the trace and its emitters.
export function contour(x,z,t,bands){
 const k=Math.max(0,Math.min(63,63*x)),i=Math.floor(k);
 const amp=bands[i]+(bands[Math.min(i+1,63)]-bands[i])*(k-i);
 const drift=.026*sin(7*z+t*.59)+.013*sin(z*27+2*t);
 const u=x+drift;
 const hills=.245*bell((u-.302)*9)*bell((z-.33)*6)
  +.214*bell((u-.633)*8)*bell((z-.132)*7)
  +.22*bell((u-.723)*9)*bell((z-.815)*6)
  +.123*bell((u-.085)*11)*bell((z-.74)*8)
  +.089*bell((u-.85)*12)*bell((z-.37)*8);
 const wind=sin(u*32+z*10+t*.84)+.53*cos(u*54-z*12-t*.63)+.26*sin(u*128+z*17+t);
 return .421+.46*z+.157*z*z-hills+(.015+.022*amp)*wind-.028*amp*sin(z*14+t*1.72);
}
const paths=[[0,18,.118,.392,.33],[18,32,.655,.893,.24],[32,64,.464,.994,.815]];
export function terraSoundBars(bands,t=0){
 const bars=[];
 for(const [a,b,l,r,z] of paths)for(let i=a;i<b;i++){
  const u=(i-a)/(b-a-1),x=l+(r-l)*u;
  bars.push({x,y:contour(x,z,t,bands),height:.005+(.042+.162*sin(Math.PI*u)**2)*bands[i]});
 }
 return bars;
}
export function terraSound(c,w,h,s,t,m,img,caption){
 c.save();c.fillStyle='#0d1726';c.fillRect(0,0,w,h);
 const g=c.createLinearGradient(0,0,w,0);
 for(const [x,color] of stops)g.addColorStop(x,color);
 c.globalCompositeOperation='lighter';
 for(const [x,color] of stops)light(c,x*w,(.45+.16*cos(x*9))*h,.41*Math.min(w,h),color,.13+.1*s.bands[Math.floor(63*x)]);
 c.strokeStyle=g;c.lineJoin='round';
 const steps=Math.min(272,Math.ceil(w*.28));
 for(let j=0;j<54;j++){
  const z=j/50;
  c.beginPath();
  for(let k=0;k<=steps;k++){
   const x=k/steps;
   c.lineTo(x*w,contour(x,z,t,s.bands)*h);
  }
  c.lineWidth=Math.max(.65,h*(.00078+.00066*z));
  c.globalAlpha=.16+.19*(.5+.5*sin(10*z-1.3*t))+.19*s.bands[j];
  c.stroke();
 }
 c.globalAlpha=1;c.globalCompositeOperation='source-over';
 const bars=terraSoundBars(s.bands,t);
 for(const [a,b] of paths)spectrum(c,w,h,bars.slice(a,b),stops,false);
 c.restore();heading(c,w,h,m,caption,'#eefcff');
}
