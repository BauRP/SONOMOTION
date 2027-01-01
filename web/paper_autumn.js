import {terrain,heading,ridge} from './landscape.js';
import {pose} from './luminous_stag.js';
import {buck} from './paper_winter.js';
const {sin,cos,PI}=Math;
const hill=[.91,.87,.824,.782,.759,.737,.71];
export function paperAutumnBars(bands){
 return Array.from({length:64},(_,i)=>{
  const u=i/63;
  return {x:.46+.534*u,y:ridge(hill,u),height:.008+(.036+.166*sin(2*PI*u)**2)*bands[i]};
 });
}
export function leafState(i,t){
 const f=(t/(6.4+.29*i)+i*.618034)%1;
 return {x:.13+.78*(i*.382%1)+.072*cos(f*10+i*7)-.118*f,
  y:-.09+f*(1+.025*sin(i))+.024*sin(f*16+i),angle:.9*sin(f*17+i)+f*5+i,
  alpha:Math.min(1,(1-f)*9)};
}
function falling(c,i,t,w,h){
 const {x,y,angle,alpha}=leafState(i,t);
 const k=h*(.022+.023*(i*.754%1));
 c.save();c.translate(x*w,y*h);c.rotate(angle);c.scale(k,k);c.globalAlpha=alpha;
 const colors=['#b53e20','#de7722','#f2ac33','#eab855','#ab5628'];
 const width=.27+.25*sin(i*3.7)**2;
 for(const side of [1,-1]){
  c.beginPath();c.moveTo(0,-1);
  const lobes=1+i%3;
  for(let j=0;j<lobes;j++){
   c.lineTo(side*width*(1+.2*cos(i+j)),-.66+1.34*(j+.5)/lobes);
   c.lineTo(side*width*.45,-.66+1.34*(j+1)/lobes);
  }
  c.lineTo(0,.88);c.fillStyle=colors[i%5];c.fill();
  if(side<0){c.fillStyle='#6326004d';c.fill();}
 }
 c.fillStyle='#874426';c.fillRect(-.026,.6,.052,.64);c.restore();
}
export function paperAutumn(c,w,h,s,t,m,img,caption){
 const H=terrain(c,w,h,img['autumn.webp'],'#ffeac6','#b95817');
 c.save();c.translate(.346*w,.84*H);c.scale(-1,1);
 buck(c,0,0,Math.min(.00083*w,.00155*H),pose(t),false);c.restore();
 for(const [i,b] of paperAutumnBars(s.bands).entries()){
  const x=w*b.x,y=H*b.y,d=.0063*w,l=b.height*H;
  c.fillStyle='#84350e50';c.beginPath();c.moveTo(x,y);c.lineTo(x+d,y);c.lineTo(x+d+l*.36,y+l*.19);c.lineTo(x+l*.36,y+l*.19);c.fill();
  c.fillStyle='#b26022';c.fillRect(x,y-l,d*1.15,l);
  c.fillStyle=i%2?'#fff4ca':'#ffdf9f';c.fillRect(x,y-l,d*.91,l);
  c.fillStyle='#fffef0';c.fillRect(x,y-l,d*.39,l);
 }
 c.beginPath();c.rect(0,0,w,H);c.clip();
 for(let i=0;i<15;i++)falling(c,i,t,w,H);
 c.restore();heading(c,w,h,m,caption,'#6a3418');
}
