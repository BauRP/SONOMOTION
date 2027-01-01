import {halo} from './glow_meadow.js';
const {PI,sin,cos}=Math;
export function noelBars(bands){
 return Array.from({length:64},(_,i)=>{
  const f=i/63,x=.13+.74*f;
  return {x,y:.91-.022*(2*f-1)**2,height:.009+(.06+.22*sin(2*PI*f)**2)*bands[i]};
 });
}
function tube(c,color,d){
 for(const [width,opacity] of [[8,.08],[4,.16],[2,.32],[1,.96],[.4,.85]]){
  c.lineWidth=d*width;c.globalAlpha=opacity;c.strokeStyle=width<1?'#ffffff':color;c.stroke();
 }
}
const signs=[[.18,.25],[.18,.45],[.046,.57],[.31,.57],[.71,.325],[.82,.417],[.865,.51],[.967,.315]];
export function neonNoel(c,w,h,s,t,m,img,caption){
 const u=Math.min(w,h),bg=img['avenue.webp'];
 c.fillStyle='#071326';c.fillRect(0,0,w,h);
 if(bg)c.drawImage(bg,0,0,w,h);
 c.save();c.globalCompositeOperation='lighter';c.lineJoin='round';c.lineCap='round';
 signs.forEach(([x,y],i)=>{
  c.globalAlpha=.19+.14*sin(t*2+i*7)+.51*s.bands[i*8];
  halo(c,x*w,y*h,.119*u,i===2||i===7?'#14d8ff':'#ff1585');
 });
 const bass=s.bass,rx=Math.min(.124*w,.215*h);
 c.translate(w/2,0);
 c.globalAlpha=.28+.46*bass;halo(c,0,h*.56,rx*1.6,'#13abfa');
 c.save();c.translate(0,h*.825);c.scale(1,.12);
 halo(c,0,0,rx,'#00ceff');c.restore();
 c.beginPath();c.moveTo(0,h*.711);c.lineTo(0,h*.811);
 c.moveTo(-rx*.39,h*.811);c.lineTo(rx*.39,h*.811);tube(c,'#f53fad',u*.006);
 for(let j=0;j<5;j++){
  const y=(.196+j*.099)*h,r=rx*(.24+.19*j);
  c.beginPath();c.moveTo(0,y);c.lineTo(r,y+.139*h);c.quadraticCurveTo(0,y+.162*h,-r,y+.139*h);c.closePath();
  c.globalCompositeOperation='source-over';c.globalAlpha=.84;c.fillStyle='#062b48';c.fill();
  c.globalCompositeOperation='lighter';tube(c,'#15d7f9',u*(.004+.005*s.bands[6+j*12]));
 }
 for(let j=0;j<4;j++){
  const y=(.322+.119*j)*h,r=rx*(.28+.17*j);
  c.beginPath();c.moveTo(-r,y+.049*h);c.bezierCurveTo(-.67*r,y-.014*h,.74*r,y+.004*h,.87*r,y-.072*h);
  tube(c,'#ff44b4',u*(.004+.003*s.mid));
 }
 for(let i=0;i<84;i++){
  const f=.09+.91*(i*.618034%1),x=rx*f*sin(i*21.32)*.91,y=h*(.238+.476*f);
  const v=s.bands[i%64];c.globalAlpha=.42+.22*sin(3*t+i)+.36*v;
  halo(c,x,y,u*(.011+.021*v),i%3?'#fff0ad':'#ff4dd3');
  c.fillStyle='#fffddf';c.beginPath();c.arc(x,y,u*(.002+.003*v),0,PI*2);c.fill();
 }
 c.beginPath();
 for(let i=0;i<10;i++){
  const a=i*PI/5,r=u*(i%2?.019:.042);
  c.lineTo(r*sin(a),.156*h-r*cos(a));
 }
 c.closePath();tube(c,'#ff4da5',(.006+.004*bass)*u);
 c.translate(-w/2,0);
 const bars=noelBars(s.bands);
 for(const [i,b] of bars.entries()){
  const x=b.x*w,y=b.y*h;
  c.beginPath();c.moveTo(x,y);c.lineTo(x,y-b.height*h);
  const color=i<32?'#20cfff':'#ff389f';tube(c,color,Math.min(w*.0065,h*.012));
  c.globalAlpha=.23;c.lineWidth=w*.007;c.strokeStyle=color;c.beginPath();c.moveTo(x,y);c.lineTo(x,y+.33*h*b.height);c.stroke();
 }
 c.restore();
 const size=Math.min(.044*w,.055*h);
 caption(c,m,'title',{x:.5*w,y:.061*h,w:.58*w,h:1.18*size,size},[{color:'#cefcff',weight:'500'}]);
}
