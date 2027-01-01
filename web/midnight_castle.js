import {spectrum} from './glow_meadow.js';
const {PI,sin}=Math;
const smooth=v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v);};
// Each traversal starts outside the window. Travel, not elapsed time, drives steps.
export function passage(t){
 const cycle=t%83,starts=[.65,16,35,48,68];
 const i=starts.findIndex((start,j)=>cycle>=start&&cycle<start+[4.8,3.1,4.2,2.44,5.2][j]);
 if(i<0)return null;
 const u=(cycle-starts[i])/[4.8,3.1,4.2,2.44,5.2][i];
 const wait=i===0||i===4;
 const look=wait?smooth((u-.29)/.14)*(1-smooth((u-.57)/.11)):0;
 let f=wait?.5*(smooth(u/.36)+smooth((u-.63)/.37)):u;
 if(i===2)f=.69*sin(u*PI);
 const dir=(i===0||i===3)?-1:1;
 return {i,x:.5+.11*look+dir*(f-.5)*1.66,dir:i===2&&u>.5?-1:dir,
  stride:sin(f*PI*6)* (1-look),look};
}
function walker(c,p,w,h){
 const {x,dir,stride,look}=p;
 c.save();c.translate(w*x,h*(.99-.016*stride**2));c.scale(h*dir,h);
 c.strokeStyle=c.fillStyle='#09070b';c.lineCap='round';c.lineJoin='round';
 for(const side of [-1,1]){
  const k=stride*side;
  c.lineWidth=.055;c.beginPath();c.moveTo(.024*side,-.279);
  c.lineTo(k*.065+.023,-.143);c.lineTo(k*.139,-.01-.041*Math.max(-k,0));c.lineTo(k*.139+.043,-.006);c.stroke();
  c.lineWidth=.041;c.beginPath();c.moveTo(.042*side,-.513);
  c.lineTo(-.042*k-.025,-.395);c.lineTo(-.095*k+.016,-.302);c.stroke();
 }
 c.beginPath();c.moveTo(-.093,-.225);c.lineTo(-.069,-.499);
 c.quadraticCurveTo(0,-.6,.078,-.493);c.lineTo(.096,-.225);c.fill();
 c.fillRect(-.023,-.598,.058,.1);
 c.beginPath();c.ellipse(.02,-.614,.052,.071,-.16,0,2*PI);c.fill();
 c.beginPath();c.moveTo(.058,-.633);c.lineTo(.093-.034*look,-.596);c.lineTo(.05,-.595);c.fill();
 c.restore();
}
export function castleBars(bands){
 return Array.from({length:64},(_,i)=>{
  const f=i/63;
  return {x:.157+.686*f,y:.831,height:.005+(.047+.199*sin(PI*2*f)**2)*bands[i]};
 });
}
export function midnightCastle(c,w,h,s,t,m,img,caption){
 const bg=img['keep-night.webp'],H=Math.min(h,w*.97),top=.56*(h-H);
 c.fillStyle='#081628';c.fillRect(0,0,w,h);
 c.save();c.translate(0,top);
 if(bg){
  c.drawImage(bg,0,0,w,H);
  if(top>0){
   for(const [from,to] of [[0,H*.125],[H,.89*H]]){
    const g=c.createLinearGradient(0,from,0,to);
    g.addColorStop(0,'#081628');g.addColorStop(1,'#08162800');
    c.fillStyle=g;c.fillRect(0,from,w,to-from);
   }
   for(let i=0;i<92;i++){
    c.fillStyle='rgba(210,225,255,'+(.39+.35*sin(14*i))+')';
    c.beginPath();c.arc((i*.618%1)*w,-top*(i*.37%1),w*(.001+.001*(i%3)),0,2*PI);c.fill();
   }
  }
 }
 const p=passage(t);
 if(p){
  c.save();c.beginPath();
  for(const [a,b] of [[878,897],[902,922],[929,950],[956,975]]){
   c.rect(w*a/1672,H*390/941,w*(b-a)/1672,H*83/941);
  }
  c.clip();c.translate(w*878/1672,H*367/941);
  walker(c,p,w*97/1672,H*107/941);c.restore();
 }
 c.save();c.beginPath();c.rect(.154*w,.5*H,.692*w,.35*H);c.clip();
 spectrum(c,w,H,castleBars(s.bands),[[0,'#ff374f'],[.33,'#ff6565'],[.54,'#a5c3ff'],[1,'#fcffff']]);
 c.restore();c.restore();
 const size=Math.min(.064*w,.051*h);
 caption(c,m,'title',{x:.5*w,y:.065*h,w:.72*w,h:1.18*size,size},[{color:'#e4edff',weight:'500'}]);
}
