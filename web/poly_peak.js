import {heading,terrain,ridge,ripples} from './landscape.js';
import {spectrum} from './glow_meadow.js';
const profile=[.873,.902,.907,.893,.939,.888,.828,.81,.753];
export function polyPeakBars(bands){
 return Array.from({length:64},(_,i)=>{
  const u=i/63;
  return {x:.038+.947*u,y:ridge(profile,u),height:.006+(.057+.136*Math.sin(1.96*Math.PI*u+.14)**4)*bands[i]};
 });
}
export function polyPeak(c,w,h,s,t,m,img,caption){
 const bg=img['poly.webp'],H=terrain(c,w,h,bg,'#85cfd9','#154f53');
 c.save();
 c.beginPath();
 for(const [x,y] of [[.423,.618],[.563,.618],[.936,.777],[.467,.901],[.033,.791]])c.lineTo(x*w,y*H);
 c.closePath();c.clip();
 ripples(c,bg,w,H,t,.61,.92,.003+.003*s.mid);
 for(let j=0;j<37;j++){
  const x=(.5+.34*Math.sin(74*j)+.018*Math.sin(t*.7+j))*w,y=(.654+.208*(j*.618%1))*H;
  const a=.5+.5*Math.cos(j+t*1.3);
  c.fillStyle='rgba(217,255,255,'+.44*a+')';
  c.beginPath();c.moveTo(x,y);c.lineTo(x+.053*w*a,y);c.lineTo(x+.02*w*a,y+.005*H);c.fill();
 }
 c.restore();
 spectrum(c,w,H,polyPeakBars(s.bands),[[0,'#33aeda'],[.31,'#7bfeff'],[.53,'#8cead7'],[.79,'#efffad'],[1,'#3cf5dd']],false);
 c.restore();heading(c,w,h,m,caption,'#143849');
}
