import {drawAnimal,stagMotion} from './animals.js';
import {halo,spectrum} from './glow_meadow.js';
import {snow} from './snow_globe.js';
const {sin,PI}=Math;

export function stagBars(bands){
 return Array.from({length:64},(_,i)=>{
  const f=i/63;
  return {x:.11+.78*f,y:.907+.01*sin(PI*f),height:.005+(.039+.202*sin(2*PI*f)**2)*bands[i]};
 });
}
export function luminousStag(c,w,h,s,t,m,img,caption){
 const bg=img['stag-woods.webp'],span=Math.max(w,h),k=Math.min(.00235*h,.00307*w);
 c.fillStyle='#17304a';c.fillRect(0,0,w,h);
 if(bg)c.drawImage(bg,(w-span)/2,0,span,h);
 snow(c,w,h,t,false);
 c.save();c.translate(.53*w,.811*h);c.scale(k,k);
 c.globalAlpha=.46+.36*s.bass;halo(c,-24,-127,184,'#ffe48d');
 c.save();c.scale(1,.13);halo(c,0,0,156,'#ffdb84');c.restore();c.globalAlpha=1;
 c.restore();
 drawAnimal(c,.53*w,.811*h,Math.min(.765*h,.95*w),'gold',...stagMotion(t,0),-.47);
 spectrum(c,w,h,stagBars(s.bands),[[0,'#ff875a'],[.32,'#ffdf76'],[.53,'#fff9cf'],[.73,'#30ffdd'],[1,'#54d4ff']]);
 const size=Math.min(.057*w,.05*h);
 caption(c,m,'title',{x:.5*w,y:.053*h,w:.8*w,h:1.18*size,size},[{color:'#fffade',weight:'500'}]);
}
