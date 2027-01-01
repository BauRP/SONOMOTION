import {halo} from './glow_meadow.js';
import {snow} from './snow_globe.js';
// Subtle low-frequency pools of light and individual bulbs replace the rail.
export function hamletLights(bands){
 return Array.from({length:64},(_,i)=>{
  const f=(i+.5)/64,a=26*f;
  return {x:.5+(.015+.09*f)*Math.sin(a),y:.367+.439*f+.011*Math.cos(a),power:.14+.86*bands[i]};
 });
}
export function snowHamlet(c,w,h,s,t,m,img,caption){
 const bg=img['hamlet.webp'],span=Math.max(w,.95*h),left=(w-span)/2;
 c.fillStyle='#27134a';c.fillRect(0,0,w,h);
 if(bg)c.drawImage(bg,left,0,span,h);
 c.save();
 // Keep the snowfall behind the centrepiece and the nearer rooftops.
 c.beginPath();
 for(const [x,y] of [[0,0],[1,0],[1,.5],[.88,.476],[.823,.555],[.77,.49],[.62,.727],[.5,.278],[.38,.727],[.19,.424],[0,.485]]){
  c.lineTo(left+x*span,y*h);
 }
 c.closePath();c.clip();snow(c,w,h,t,false);c.restore();
 c.save();c.globalCompositeOperation='lighter';
 for(const b of hamletLights(s.bands)){
  const x=left+b.x*span,y=b.y*h;
  c.globalAlpha=b.power;
  halo(c,x,y,h*(.014+.052*b.power),'#ff9f39');
  c.fillStyle='#ffe9a0';c.beginPath();c.arc(x,y,h*(.001+.004*b.power),0,Math.PI*2);c.fill();
 }
 c.globalAlpha=.24+.5*s.bass;halo(c,w*.5,h*.29,h*.125,'#ffb52e');
 c.restore();
 const size=Math.min(.065*w,.066*h);
 caption(c,m,'title',{x:.5*w,y:.111*h,w:.86*w,h:1.18*size,size},[{color:'#fff6da',weight:'500'}]);
}
