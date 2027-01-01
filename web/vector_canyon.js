import {terrain,heading,light,ridge} from './landscape.js';
const slope=[.78,.805,.85,.89,.94,.897,.852,.82,.782];
export function vectorCanyonBars(bands){
 return Array.from({length:64},(_,i)=>{
  const u=i/63;
  return {x:.05+.9*u,y:ridge(slope,u),height:.009+(.083+.216*Math.sin(2*Math.PI*u)**2)*bands[i]};
 });
}
export function vectorCanyon(c,w,h,s,t,m,img,caption){
 const H=terrain(c,w,h,img['mesa.webp'],'#d6b7b9','#411529');
 light(c,.5*w,.49*H,.34*H,'#fff2af',.19+.06*Math.sin(t*.66)+s.bass*.24);
 const gradient=c.createLinearGradient(0,.53*H,0,.94*H);
 gradient.addColorStop(0,'#fff6ba');gradient.addColorStop(.5,'#ffb25e');gradient.addColorStop(1,'#ba70bb');
 const bars=vectorCanyonBars(s.bands);
 c.lineCap='round';c.beginPath();
 for(const b of bars){c.moveTo(w*b.x,H*b.y);c.lineTo(w*b.x,H*(b.y-b.height));}
 for(const [d,a] of [[.031,.09],[.017,.22],[.008,1],[.003,.62]]){
  c.strokeStyle=d<.004?'#fffada':gradient;c.lineWidth=w*d;c.globalAlpha=a;c.stroke();
 }
 c.restore();heading(c,w,h,m,caption,'#512641',.179);
}
