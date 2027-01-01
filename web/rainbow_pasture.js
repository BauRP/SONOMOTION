import {drawAnimal} from './animals.js';
import {spectrum} from './glow_meadow.js';
const {PI,sin,cos}=Math;
export function pastureBars(bands){
 return Array.from({length:64},(_,i)=>{
  const x=(i+.5)/64;
  return {x,y:.607+.085*sin(x*PI)+.017*sin(5*PI*x),height:.005+(.049+.151*sin(2*PI*x)**2)*bands[i]};
 });
}
export function grazing(i,t){
 const u=t*[.74,.61,.93,.76][i]+[1.37,1.4,3.8,.22][i];
 return [i===1||i===3?'Idle_Eating':'Idle',u,0];
}
export function rainbowPasture(c,w,h,s,t,m,img,caption){
 const bg=img['pasture.webp'],H=Math.min(h,w*.94),top=(h-H)*.48;
 c.fillStyle='#525e6f';c.fillRect(0,0,w,h);c.fillStyle='#536421';c.fillRect(0,.5*h,w,.5*h);
 c.save();c.translate(0,top);
 if(bg)c.drawImage(bg,0,0,w,H);
 if(top>0){
  for(const [start,end,color] of [[0,H*.085,'#525e6f'],[H,.94*H,'#536421']]){
   const g=c.createLinearGradient(0,start,0,end);g.addColorStop(0,color);g.addColorStop(1,color+'00');
   c.fillStyle=g;c.fillRect(0,start,w,end-start);
  }
 }
 for(let i=0;i<38;i++){
  const f=(t*.92+i*.618)%1,x=.841-.031*Math.sqrt(f)+.008*cos(i);
  c.strokeStyle='rgba(248,254,255,'+(.42*sin(f*PI))+')';c.lineWidth=.0015*w;
  c.beginPath();c.moveTo(x*w,(.387+.165*f)*H);c.lineTo((x-.002)*w,(.404+.165*f)*H);c.stroke();
 }
 spectrum(c,w,H,pastureBars(s.bands),[[0,'#ba48ff'],[.15,'#ff5533'],[.27,'#fadd38'],[.46,'#67ef85'],[.62,'#41eeed'],[.76,'#648bff'],[.91,'#ff69cd'],[1,'#ffde54']]);
 const flock=[[.487,.857,.82],[.629,.91,1],[.752,.805,.78],[.886,.921,1.16]];
 for(const [i,[x,y,k]] of flock.entries()){
  drawAnimal(c,x*w,y*H,Math.min(.124*w,H*.222)*k,'wool',...grazing(i,t),
   [-.24,.28,-.43,-.33][i],i===2,i===0);
 }
 c.restore();
 const size=Math.min(.066*w,.076*h);
 caption(c,m,'title',{x:.5*w,y:top>0?.11*h:.195*h,w:.74*w,h:1.16*size,size},[{color:'#fffef3',weight:'600'}]);
}
