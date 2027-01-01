import {halo} from './glow_meadow.js';
const {sin,cos,PI}=Math;
const random=i=>{const x=sin(i*75.734+31)*9137;return x-Math.floor(x);};
const palette=['#ff9852','#ffc65f','#63efff','#ff6bad','#a572ff','#69ffd2'];
export function starBars(bands){
 return Array.from({length:64},(_,i)=>{
  const f=(i%32+.5)/32;
  return {x:.075+.296*f+(i>=32?.554:0),y:.674,height:.003+.159*bands[i]*(.38+.62*sin(PI*f)**2)};
 });
}
function star(c,x,y,r,points,color){
 halo(c,x,y,3.8*r,color);
 c.beginPath();
 for(let i=0;i<2*points;i++){
  const a=PI*i/points,d=i%2?r*(points===5?.45:.21):r;
  c.lineTo(x+d*sin(a),y-d*cos(a));
 }
 c.closePath();c.fillStyle=color;c.fill();c.fillStyle='#fffdfa';
 c.beginPath();c.arc(x,y,r*.23,0,PI*2);c.fill();
}
function ribbon(v,w,h,t){
 const a=v*PI*8.35-.33+.19*sin(t*.57);
 return [w*.5+Math.min(w*.184,h*.337)*v*sin(a),h*(.205+.675*v+.045*v*cos(a)),cos(a)];
}
export function starlitFir(c,w,h,s,t,m,img,caption){
 const u=Math.min(w,h),g=c.createRadialGradient(w*.49,h*.58,0,w*.5,h*.55,Math.max(w,h)*.7);
 g.addColorStop(0,'#341747');g.addColorStop(.47,'#0e153a');g.addColorStop(1,'#030819');
 c.fillStyle=g;c.fillRect(0,0,w,h);c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
 for(let i=0;i<380;i++){
  const x=random(i)*w,y=random(i+400)*h;
  const power=.62+.35*sin(i+t*(.51+random(i)*2));
  c.globalAlpha=power;
  if(i%12===0)star(c,x,y,u*(.003+.008*random(i+9)),[4,5,6][i/12%3],palette[i/12%6]);
  else{c.fillStyle='#cfe2ff';c.beginPath();c.arc(x,y,u*(.0006+.0016*random(i+14)),0,2*PI);c.fill();}
 }
 for(const b of starBars(s.bands)){
  const x=b.x*w,y=b.y*h,d=b.height*u;
  const color=b.x<.5?'#ff8454':'#69d7ff';
  c.globalAlpha=.58;halo(c,x,y,d*.75,color);
  c.beginPath();c.moveTo(x,y-d);c.lineTo(x,y+d);
  c.strokeStyle=color;c.lineWidth=.005*w;c.stroke();
  c.strokeStyle='#fff8ea';c.lineWidth=.0024*w;c.globalAlpha=.91;c.stroke();
 }
 // Front and rear turns differ in brightness so the spiral reads in depth.
 for(let i=0;i<288;i++){
  const v=i/288,[x,y,z]=ribbon(v,w,h,t),[dx,dy]=ribbon((i+1)/288,w,h,t);
  const light=(.58+.29*z)+.13*s.bands[i%64];
  const color=palette[Math.floor(v*6)];
  c.beginPath();c.moveTo(x,y);c.lineTo(dx,dy);
  for(const k of [6,2.5,1]){
   c.strokeStyle=k===1?'#fff7db':color;c.lineWidth=u*.0045*k;c.globalAlpha=light/(k*(v<.23?1.65:1.12));c.stroke();
  }
  c.globalAlpha=light*(.58+.41*sin(i*4-3*t));
  if(i%3===0)halo(c,x,y,.035*u,color);
  if(i%29===9)star(c,x,y,.015*u,4,color);
 }
 for(let i=0;i<165;i++){
  const v=random(i+821),[x,y]=ribbon(v,w,h,t),q=random(i)*2*PI+t*.47;
  c.globalAlpha=.53+.46*cos(i+t*2.6);
  c.fillStyle=palette[Math.floor(v*6)];c.beginPath();c.arc(x+u*.031*sin(q),y+u*.035*cos(q),u*.0028,0,2*PI);c.fill();
 }
 c.globalAlpha=1;star(c,w*.5,h*.158,u*(.052+.009*s.bass),5,'#ffbe40');c.restore();
 const size=Math.min(.05*w,.042*h);
 caption(c,m,'title',{x:.5*w,y:.055*h,w:.83*w,h:1.15*size,size},[{color:'#ffeac5',weight:'500'}]);
}
