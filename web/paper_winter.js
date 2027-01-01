import {drawAnimal,stagMotion} from './animals.js';
const {sin,cos,PI}=Math;
export function paperBars(bands){
 return Array.from({length:64},(_,i)=>{
  const x=.125+.75*i/63,y=.866-.055*cos((x-.19)*PI*2.8);
  return {x,y,height:.008+(.052+.14*sin(2*PI*x)**2)*bands[i]};
 });
}
function fold(c,color,points){
 c.beginPath();for(const p of points)c.lineTo(...p);
 c.closePath();c.fillStyle=color;c.fill();
}
export function paperWinter(c,w,h,s,t,m,img,caption){
 const bg=img['paper-hills.webp'],H=Math.min(h,w*.9),top=(h-H)*.46;
 c.fillStyle='#a7d6e4';c.fillRect(0,0,w,h);
 c.fillStyle='#eef3f8';c.fillRect(0,h*.5,w,h*.5);
 if(bg)c.drawImage(bg,0,top,w,H);
 c.save();c.translate(0,top);
 if(top>0){
  for(const [from,to,color] of [[0,.12*H,"#a7d6e4"],[H,.926*H,"#eef3f8"]]){
   const fade=c.createLinearGradient(0,from,0,to);fade.addColorStop(0,color);fade.addColorStop(1,color+"00");
   c.fillStyle=fade;c.fillRect(0,from,w,to-from);
  }
 }
 const span=Math.min(w*.192,H*.34);
 drawAnimal(c,w*.518,H*.724,span*.78,'russet',...stagMotion(t,1),.29);
 drawAnimal(c,w*.706,H*.716,span,'cedar',...stagMotion(t,2),-.42);
 const d=.0108*w;
 for(const b of paperBars(s.bands)){
  const x=w*b.x,y=H*b.y,dy=b.height*H;
  fold(c,'#3245561a',[[x,y],[x+d,y],[x+d+dy*.41,y+dy*.16],[x+dy*.41,y+dy*.16]]);
  c.fillStyle='#d5b794';c.fillRect(x,y-dy,d,dy);
  c.fillStyle='#fff0d8';c.fillRect(x,y-dy,d*.52,dy);
  fold(c,'#ac8b70',[[x+d,y-dy],[x+d,y],[x+1.25*d,y-d*.16],[x+1.25*d,y-dy-d*.16]]);
 }
 c.restore();
 const size=Math.min(.068*w,.084*h);
 caption(c,m,'title',{x:.5*w,y:.108*h,w:.84*w,h:1.18*size,size},[{color:'#326175',weight:'600'}]);
}
