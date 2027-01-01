const tau=2*Math.PI,sat=v=>Math.max(0,Math.min(1,v||0));
export function jungleBars(bands){
 return Array.from({length:64},(_,i)=>{
  const u=i/63,x=.098+.804*u;
  const y=.766-.034*Math.sin(u*tau+.31)-.016*Math.sin(2.17*tau*u)+.009*Math.cos(3*tau*u);
  const taper=.19+.81*Math.min(1,u*5,(1-u)*5)*(.15+.85*Math.sin(tau*(u+.081))**2);
  return {x,y,height:.005+.28*taper*(.76*sat(bands[i])+.12*(sat(bands[i-1])+sat(bands[i+1])))};
 });
}
export function gust(t,i){
 const time=t-i*.043,k=Math.floor(time/8.9),phase=(time-k*8.9)/(2.8+.43*Math.sin(4*k));
 if(phase>=1)return 0;
 return Math.sin(phase*Math.PI)**2*(.048*Math.sin(phase*tau+i*.29)+.027*Math.sin(phase*2*tau));
}
function leaf(c,x,y,length,angle,i,t){
 c.save();c.translate(x,y);c.rotate(angle+gust(t,i));c.scale(length,length);
 const wide=.105+.053*Math.cos(i*13)**2,bend=.047*Math.sin(i*19);
 for(const d of [-1,1]){
  const g=c.createLinearGradient(0,0,0,-1);
  g.addColorStop(0,'#031d1c');g.addColorStop(.58,d>0?'#083328':'#0b392f');
  g.addColorStop(1,d>0?'#267352':'#4a9058');
  c.beginPath();c.moveTo(0,0);
  c.bezierCurveTo(d*wide,-.3,d*wide*1.4+bend,-.54,bend,-1);
  c.quadraticCurveTo(bend*1.5,-.62,0,0);c.fillStyle=g;c.fill();
  c.strokeStyle='#96d3883b';c.lineWidth=.005;
  for(let j=1;j<11;j++){
   const f=j*.074;
   c.beginPath();c.moveTo(bend*(3*f-2*f*f),-f);
   c.quadraticCurveTo(bend+.047*d,-f-.05,bend+d*wide*.75*Math.sin(Math.PI*(f+.13)),-f-.146);c.stroke();
  }
 }
 c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(bend*1.5,-.62,bend,-1);
 c.strokeStyle='#72bf805c';c.lineWidth=.009;c.stroke();c.restore();
}
function foliage(c,w,h,t){
 const u=Math.min(w,h);
 for(let j=0;j<2;j++){
  c.save();if(j){c.translate(w,0);c.scale(-1,1);}
  for(let i=0;i<11;i++){
   const length=u*(.112+.111*Math.sin(1.97*i+.6+j)**2);
   leaf(c,u*(.017+.042*Math.sin(i*42+j)),h+u*(.01+.022*Math.cos(i*13)),length,.11+i*.135+.065*Math.cos(i*2.6+j),i+j*11,t);
  }
  for(let i=0;i<6;i++)leaf(c,w*.048,-u*.04,u*(.117+.047*Math.sin(2*i+j)),2.08+i*.18,22+j*6+i,t);
  c.restore();
 }
}
function spectrum(c,w,h,bands){
 const d=Math.min(.0067*w,.012*h);
 c.lineCap='round';
 for(const b of jungleBars(bands)){
  const x=w*b.x,y=h*b.y,top=y-h*b.height,hue=154+141*sat((b.x-.22)*3.2);
  const g=c.createLinearGradient(0,y,0,top);
  g.addColorStop(0,'hsla('+hue+',80%,47%,.54)');g.addColorStop(.75,'hsl('+hue+',98%,75%)');g.addColorStop(1,'#dbfff7');
  c.strokeStyle=g;c.beginPath();c.moveTo(x,y);c.lineTo(x,top);
  for(const k of [5.5,3,1.75,1]){
   c.lineWidth=d*k;c.globalAlpha=k===1?.93:.38/k;c.stroke();
  }
 }
 c.globalAlpha=1;
}
const fract=v=>v-Math.floor(v);
function waterfall(c,t){
 c.save();c.globalCompositeOperation='screen';
 // Falling streaks accelerate under gravity. Spread the jet into spray at the pool.
 for(let i=0;i<106;i++){
  const f=fract(t*(.77+.19*Math.cos(37*i))+i*.618034),k=2*fract(i*.3891)-1;
  const point=u=>[1210-36*(1-Math.exp(-u*9))-27*u+k*(20+14*u)+2*Math.sin(i+7*u),295-k*4+358*(.27*u+.73*u*u)];
  const a=point(f),b=point(Math.min(1,f+.025+.078*f));
  c.beginPath();c.moveTo(...a);c.lineTo(...b);
  c.lineWidth=1+5*fract(i*.881);c.strokeStyle='rgba(175,233,255,'+(.24*Math.sin(f*Math.PI))+')';c.stroke();
 }
 for(let i=0;i<56;i++){
  const f=fract(t*1.7+i*.787),v=Math.sin(i*37);
  c.fillStyle='rgba(214,255,255,'+(.46*(1-f))+')';
  c.beginPath();c.arc(1149+v*(23+52*f),650-143*f*(1-f)*(.56+.44*Math.cos(i*2)),1+2*fract(i*.438),0,tau);c.fill();
 }
 for(let i=0;i<6;i++){
  const f=fract(.45*t+i*.16667),x=1145-115*f,y=640-39*f;
  const g=c.createRadialGradient(x,y,0,x,y,84);
  g.addColorStop(0,'rgba(187,239,255,'+(.19*Math.sin(Math.PI*f))+')');g.addColorStop(1,'#bcfbff00');
  c.fillStyle=g;c.fillRect(x-84,y-84,168,168);
 }
 c.restore();
}
// Piecewise cubic stream centreline in background pixels. Width follows the banks.
const flow=[[1110,658,9],[943,674,7],[816,701,10],[964,744,16],[1043,781,19],[907,815,15],[797,856,45],[775,941,95]];
function streamPoint(u,k){
 const z=u*(flow.length-1),j=Math.floor(z),a=z-j;
 const p=flow[Math.max(0,j-1)],b=flow[j],d=flow[j+1],q=flow[Math.min(flow.length-1,j+2)];
 const x=b[0]+.5*a*(d[0]-p[0]+a*(2*p[0]-5*b[0]+4*d[0]-q[0]+a*(3*(b[0]-d[0])+q[0]-p[0])));
 return [x+k*(b[2]+a*(d[2]-b[2])),b[1]+a*(d[1]-b[1])];
}
function stream(c,t){
 for(let i=0;i<156;i++){
  const f=fract(i*.618+t*(.18+.07*fract(i*.48))),k=Math.sin(i*37);
  const [x,y]=streamPoint(f,k),[dx,dy]=streamPoint(Math.min(.99999,f+.008),k);
  c.lineWidth=.8+2*fract(i*.57);
  c.strokeStyle='rgba(194,249,253,'+(.44*Math.sin(Math.PI*f)*(.6+.4*Math.sin(13*t+i)))+')';
  c.beginPath();c.moveTo(x,y);c.lineTo(dx,dy);c.stroke();
 }
}
export function jungleGlow(c,w,h,s,t,m,img,caption){
 const plate=img['jungle.webp'],width=Math.max(w,h*1.19),left=(w-width)*.66;
 c.fillStyle='#071f21';c.fillRect(0,0,w,h);
 c.save();c.translate(left,0);c.scale(width/1672,h/941);
 if(plate)c.drawImage(plate,0,0,1672,941);
 c.lineCap='round';waterfall(c,t);stream(c,t);c.restore();
 c.save();foliage(c,w,h,t);spectrum(c,w,h,s.bands);c.restore();
 const size=Math.min(w*.064,h*.092);
 caption(c,m,'title',{x:.5*w,y:.154*h,w:.8*w,h:1.2*size,size},[{color:'#99ffd0',weight:'500'}]);
}
