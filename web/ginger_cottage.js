import {snow} from './snow_globe.js';
import {halo} from './glow_meadow.js';
const {sin,cos,PI}=Math;
export function cottageBars(bands){
 return Array.from({length:16},(_,i)=>{
  const f=i%8;
  return {x:.045+.051*f+(i>=8?.553:0),y:.92+.013*sin(i*1.23),
   height:.042+.151*Math.max(...bands.slice(i*4,i*4+4))};
 });
}
function steam(c,x,y,u,t,chimney){
 for(let i=0;i<32;i++){
  const a=(t*(chimney?.34:.52)+i/32)%1,b=t*1.5-a*8;
  const drift=chimney?.063*a*a+.015*sin(b):.017*sin(b+.62)*a;
  c.globalAlpha=(chimney?.44:.23)*sin(a*PI)**.8;
  halo(c,x+u*(drift+.006*cos(i*7)),y-u*a*(chimney?.236:.16),u*(.011+a*(chimney?.059:.023)),'#fffefa');
 }
}
const hues=[9,29,161,173,43,18,351,150];
export function gingerCottage(c,w,h,s,t,m,img,caption){
 const bg=img['cookie-house.webp'],H=Math.min(h,.82*w),top=(h-H)*.52;
 c.fillStyle='#e2d3ce';c.fillRect(0,0,w,h);
 if(bg){
  if(top>0){
   c.drawImage(bg,0,0,bg.width,1,0,0,w,top+1);
   c.drawImage(bg,0,bg.height-2,bg.width,2,0,top+H-1,w,h-top-H+1);
  }
  c.drawImage(bg,0,top,w,H);
 }
 c.save();
 steam(c,w*.615,top+.16*H,H,t,true);
 steam(c,w*.757,top+.63*H,H,t,false);
 c.globalAlpha=.26+.18*s.mid;
 for(const [x,y] of [[.44,.39],[.506,.587],[.634,.582]])halo(c,x*w,top+y*H,.126*H,'#ffb53f');
 c.restore();
 snow(c,w,h,t,false);
 const bars=cottageBars(s.bands);
 for(const [i,b] of bars.entries()){
  const x=b.x*w,y=top+b.y*H,d=w*.036,r=d/2,len=Math.max(r*1.4,b.height*H);
  c.fillStyle='#72423738';c.beginPath();c.ellipse(x+r*.46,y,r*1.34,r*.32,0,0,2*PI);c.fill();
  const g=c.createLinearGradient(x-r,0,x+r,0);
  [75,88,78,69,56].forEach((l,k)=>g.addColorStop(k/4,'hsl('+hues[(i+(i>=8?3:0))%8]+',60%,'+l+'%)'));
  c.fillStyle=g;c.beginPath();c.moveTo(x-r,y);c.lineTo(x-r,y-len+r);
  c.arc(x,y-len+r,r,PI,2*PI);c.lineTo(x+r,y);c.ellipse(x,y,r,r*.23,0,0,PI);c.fill();
 }
 const size=Math.min(.057*w,.055*h);
 caption(c,m,'title',{x:.36*w,y:.073*h,w:.53*w,h:1.18*size,size},[{color:'#6f392e',weight:'600'}]);
}
