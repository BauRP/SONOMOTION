import {snow} from './snow_globe.js';
import {halo} from './glow_meadow.js';
export function prismBars(bands){
 return Array.from({length:64},(_,i)=>{
  const f=i/63;
  return {x:.496+.337*(f-.5),y:.575,height:.005+.16*Math.sin(Math.PI*(.035+.93*f))**.65*bands[i]};
 });
}
export function prismBauble(c,w,h,s,t,m,img,caption){
 const bg=img['bauble.webp'],H=Math.min(h,1.31*w),W=H*16/9,left=(w-W)/2;
 c.fillStyle='#133448';c.fillRect(0,0,w,h);
 if(bg){
  c.drawImage(bg,left,0,W,H);
  if(h>H){
   c.drawImage(bg,0,bg.height-4,bg.width,4,left,H-1,W,h-H+1);
   const fade=c.createLinearGradient(0,H,0,h);fade.addColorStop(0,'#12374a00');fade.addColorStop(1,'#102b41');
   c.fillStyle=fade;c.fillRect(0,H,w,h-H);
  }
 }
 const x=left+.496*W,y=H*.575;
 c.save();c.beginPath();c.rect(0,0,w,h);c.moveTo(x+.328*H,y);
 c.arc(x,y,.328*H,0,Math.PI*2);c.clip('evenodd');snow(c,w,h,t,false);c.restore();
 c.save();c.beginPath();c.arc(x,y,.312*H,0,Math.PI*2);c.clip();
 c.globalCompositeOperation='lighter';c.lineCap='round';
 const g=c.createLinearGradient(x-.30*H,0,x+.30*H,0);
 ['#ff63b7','#ba56ff','#478eff','#24ebef','#54f6a8','#ffed48','#ff9939'].forEach((v,i)=>g.addColorStop(i/6,v));
 c.beginPath();
 for(const b of prismBars(s.bands)){
  const px=left+b.x*W;c.moveTo(px,y-b.height*H);c.lineTo(px,y+b.height*H);
 }
 for(const d of [7,3,1,.45]){
  c.strokeStyle=d<1?'#f6ffff':g;c.lineWidth=d*H*.005;
  c.globalAlpha=d===1?.82:d<1?.39:.45/d;c.stroke();
 }
 c.globalAlpha=.15+.31*s.bass;
 halo(c,x-.22*H,y,.17*H,'#ff44ca');halo(c,x+.22*H,y,.17*H,'#ffbe48');
 c.restore();
 const size=Math.min(.057*w,.047*h);
 caption(c,m,'title',{x:.5*w,y:.957*h,w:.8*w,h:1.18*size,size},[{color:'#edfcff',weight:'500'}]);
}
