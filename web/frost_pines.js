import {lights} from './neon_cove.js';
import {snow} from './snow_globe.js';
const colors=['#7bc9ff','#daf6ff','#ffffff'];
export function frostBars(bands){
 return Array.from({length:64},(_,i)=>{
  const f=i/63;
  return {x:.163+.674*f,y:.766,height:.005+(.045+.196*Math.sin(2*Math.PI*f)**2)*bands[i],colors};
 });
}
// Ice has fixed imperfections: only the reflected signal changes over time.
export function ice(c,w,h,strip,base){
 const rows=72,dy=(h-base)/rows,src=strip.height/rows;
 c.save();c.globalCompositeOperation='screen';
 for(let i=0;i<rows;i++){
  const z=i/rows,grain=Math.sin(i*72.819)*Math.cos(i*6.73);
  c.globalAlpha=(.65-.49*z)*(.84+.16*grain);
  c.drawImage(strip,0,strip.height-src*(i+1),w,src,w*.004*z*grain,base+i*dy,w,dy+.45);
 }
 c.restore();
}
export function frostPines(c,w,h,s,t,m,img,caption,canvas){
 const bg=img['frozen-pond.webp'],span=Math.max(w,h*16/9);
 c.fillStyle='#11264a';c.fillRect(0,0,w,h);
 if(bg)c.drawImage(bg,(w-span)/2,0,span,h);
 const bars=frostBars(s.bands),base=bars[0].y*h;
 const strip=lights(c,w,h,bars,canvas);
 ice(c,w,h,strip,base);
 c.drawImage(strip,0,base-strip.height);
 snow(c,w,h,t,false);
 const size=Math.min(.07*w,.058*h);
 caption(c,m,'title',{x:.5*w,y:.052*h,w:.83*w,h:1.18*size,size},[{color:'#e0faff',weight:'500'}]);
}
