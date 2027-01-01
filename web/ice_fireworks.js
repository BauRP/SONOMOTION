import {lights} from './neon_cove.js';
import {ice} from './frost_pines.js';
import {halo} from './glow_meadow.js';
import {snow} from './snow_globe.js';
const {sin,cos,PI}=Math;
const rand=n=>{const a=sin(172.37*n+48.91)*8431;return a-Math.floor(a);};
// One launch per 5 s window, allowed only during its first 1.5 s.
// Replay the same onset after a seek, including across audio block boundaries.
export function fireworkAt(data,t,previous=null){
 if(!data?.frames||!Number.isFinite(t)||t<0)return null;
 const frame=Math.floor(t*60+1e-6),start=frame-frame%300;
 if(frame-start>228)return null;
 function bass(i){
  const d=i<(data.frameOffset||0)?previous:data;
  if(!d)return 0;
  const j=i-(d.frameOffset||0);
  return j>=0&&j<d.n?d.frames[j*d.stride+65]:0;
 }
 for(let i=start;i<=Math.min(frame,start+89);i++){
  if(bass(i)>.43&&bass(i-1)<=.43&&bass(i)-bass(i-5)>.2){
   return frame-i<139?{id:i,age:(frame-i)/60,power:bass(i)}:null;
  }
 }
 return null;
}
export function iceFireBars(bands){
 return Array.from({length:64},(_,i)=>{
  const f=i/63,hue=310-294*f;
  return {x:.105+.79*f,y:.792,height:.005+(.051+.165*sin(2*PI*f)**2)*bands[i],
   colors:[48,63,83].map(l=>'hsl('+hue+',99%,'+l+'%)')};
 });
}
const shades=['#ffc471','#f76abe','#8bf8ff','#b797ff','#89ffcb'];
function shell(c,w,h,id,age,power){
 if(age<0||age>1.92)return;
 const x=w*(.18+.64*rand(id)),y=h*(.276+.092*rand(id+6));
 const color=shades[Math.floor(rand(id+19)*5)],u=Math.min(w,h);
 const rise=.53,r=u*(.149+.073*rand(id+71))*(.8+.2*power);
 c.lineCap='round';c.save();c.globalCompositeOperation='lighter';
 if(age<rise+.25){
  for(let j=0;j<24;j++){
   const t=(age-j*.011)/rise;
   if(t<0||t>1)continue;
   const px=x+(1-t)*w*(.51-x/w)*.41,py=y+(.695*h-y)*(1-t)**1.6;
   c.globalAlpha=.95-j*.039;halo(c,px,py,u*.009,color);
  }
 }
 if(age>=rise){
  const a=(age-rise)/(1.92-rise);
  c.globalAlpha=(1-a)**5;halo(c,x,y,r*.83,color);
  for(let j=0;j<74;j++){
   const k=j*2.39996+id,speed=.39+.63*rand(id*97+j);
   const p=t=>[x+r*cos(k)*speed*(1-Math.exp(-4*t)),y+r*(sin(k)*speed*(1-Math.exp(-4*t))+.39*t*t)];
   c.globalAlpha=(1-a)**1.35*(.65+.35*sin(j+18*a)**2);
   c.beginPath();c.moveTo(...p(Math.max(0,a-.16)));c.lineTo(...p(a));
   c.strokeStyle=color;c.lineWidth=u*.012;c.globalAlpha*=.26;c.stroke();c.globalAlpha/=.26;c.lineWidth=u*.004;c.stroke();
   c.strokeStyle='#fffde7';c.lineWidth=u*.0014;c.stroke();
  }
  c.globalAlpha=.28*(1-a);
  c.translate(x,h*.92);c.scale(1,.34);halo(c,0,0,r*.88,color);
 }
 c.restore();
}
export function iceFireworks(c,w,h,s,t,m,img,caption,canvas){
 const bg=img['frozen-dusk.webp'];
 c.fillStyle='#121933';c.fillRect(0,0,w,h);
 if(bg)c.drawImage(bg,0,0,w,h);
 c.save();c.globalAlpha=.31;snow(c,w,h,t,false);c.restore();
 if(s.firework){
  const {age,id,power}=s.firework;
  shell(c,w,h,id,age,power);
  if(rand(id+28)>.43)shell(c,w,h,id+32,age-.31,power*.76);
 }
 const bars=iceFireBars(s.bands),strip=lights(c,w,h,bars,canvas),base=bars[0].y*h;
 ice(c,w,h,strip,base);c.drawImage(strip,0,base-strip.height);
 const size=Math.min(.065*w,.055*h);
 caption(c,m,'title',{x:.5*w,y:.065*h,w:.82*w,h:1.18*size,size},[{color:'#fff3ed',weight:'500'}]);
}
