import {halo} from './glow_meadow.js';
const {sin,cos,PI,sqrt}=Math;
export function globeBars(bands){
 return Array.from({length:64},(_,i)=>{
  const u=i/63*2-1;
  return {x:.5+.175*u,y:.592+.119*sqrt(1-u*u*.94),
   height:.006+(.033+.051*sin(PI*u)**2)*bands[i]};
 });
}
// Seeded by particle index and media time. Snow settles into the ground.
export function snow(c,w,h,t,inside){
 c.save();
 for(let i=0;i<(inside?120:164);i++){
  const kind=i%20,depth=(kind+.5)/20;
  const phase=(t*(.063+.072*depth)+i*.618033989)%1;
  const floor=inside?.595+.017*cos(i*3.7):.99;
  const x=(inside?.5+.22*sin(i*34.98):(i*.754877666)%1)+.013*sin(t*.9+i*2.73)+.008*sin(t*.52+i);
  const y=phase*floor;
  const r=Math.min(w,h)*(.0012+.0032*depth**2);
  c.globalAlpha=Math.min(1,phase*15,(1-phase)*12)*(.43+.55*depth);
  c.fillStyle='#f3fbff';c.beginPath();c.ellipse(x*w,y*h,r,r*(.68+.31*depth),i+t*.46,0,2*PI);c.fill();
  if(kind>15){
   c.strokeStyle='#cfeaff';c.lineWidth=r*.38;c.beginPath();
   for(let j=0;j<6;j++){
    const a=j*PI/3+t*.65+i;
    c.moveTo(x*w,y*h);c.lineTo(x*w+cos(a)*r*1.85,y*h+sin(a)*r*1.85);
   }
   c.stroke();
  }
 }
 c.restore();
}
export function snowGlobe(c,w,h,s,t,m,img,caption){
 const bg=img['globe-village.webp'],H=Math.min(h,w*1.11),W=H*16/9,top=(h-H)/2;
 c.fillStyle='#13263d';c.fillRect(0,0,w,h);
 c.save();c.translate((w-W)/2,top);
 if(bg){
  if(top>0){
   c.drawImage(bg,0,0,bg.width,1,0,-top,W,top+1);
   c.drawImage(bg,0,bg.height-1,bg.width,1,0,H-1,W,top+1);
   for(const [start,end,color] of [[0,-top,"#102139"],[H,H+top,"#506987"]]){
    const g=c.createLinearGradient(0,start,0,end);g.addColorStop(0,color+"00");g.addColorStop(.65,color);
    c.fillStyle=g;c.fillRect(0,start,W,end-start);
   }
  }
  c.drawImage(bg,0,0,W,H);
 }
 c.beginPath();c.arc(W*.498,H*.427,H*.393,0,PI*2);c.clip();
 snow(c,W,H,t,true);
 c.globalCompositeOperation='lighter';
 for(let i=0;i<38;i++){
  const f=(i+.5)/38;
  c.globalAlpha=.31+.2*cos(2*t+i)+.43*s.bands[i];
  halo(c,W*(.5+.061*f*sin(27*i)),H*(.26+.324*f),H*.028,'#ffae34');
 }
 c.globalAlpha=.42+.52*s.bass;halo(c,W*.5,H*.207,H*.09,'#ffbe57');
 c.globalCompositeOperation='source-over';c.lineCap='round';
 for(const b of globeBars(s.bands)){
  const x=b.x*W,y=b.y*H;
  c.strokeStyle=b.x<.5?'#378bc5':'#db644b';
  c.beginPath();c.moveTo(x,y);c.lineTo(x,y-b.height*H);
  for(const d of [4,2,1]){
   c.globalAlpha=.83/d;c.lineWidth=H*.007*d;c.stroke();
  }
  c.strokeStyle='#fffde4';c.globalAlpha=1;c.lineWidth=.0045*H;c.stroke();
 }
 c.restore();
 const size=Math.min(.046*w,.047*h);
 caption(c,m,'title',{x:.5*w,y:top>0?Math.max(size,.5*top):.965*h,w:.8*w,h:1.18*size,size},[{color:top>0?'#eaf8ff':'#16293c',weight:'600'}]);
}
