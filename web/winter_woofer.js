import {snow} from './snow_globe.js';
import {halo} from './glow_meadow.js';
const {PI,sin,cos}=Math;
export function wooferBars(bands,edge=.30){
 return Array.from({length:64},(_,i)=>{
  const j=i<32?i:63-i,f=(j+.5)/32;
  const x=.018+(edge-.018)*f;
  return {x:i<32?x:1-x,y:.51,height:.004+(.045+.198*sin(f*PI)**2)*bands[i]};
 });
}
function speaker(c,r,power){
 c.save();c.scale(r,r);
 function disk(radius,paint){
  c.fillStyle=paint;c.beginPath();c.arc(0,0,radius,0,2*PI);c.fill();
 }
 function finish(g,colors){
  colors.forEach((hex,i)=>g.addColorStop(i/(colors.length-1),'#'+hex));return g;
 }
 function radial(r,colors){return finish(c.createRadialGradient(0,0,0,0,0,r),colors);}
 const metal=finish(c.createLinearGradient(-.65,-.8,.65,.8),['919eab','fafcff','9faab2','47505d','d1dce4','fff7df','67676e']);
 disk(1,'#152232');disk(.993,metal);disk(.981,'#59616c');disk(.975,metal);
 for(let i=0;i<8;i++){
  const a=i*PI/4;
  c.save();c.translate(.926*cos(a),.926*sin(a));
  disk(.035,'#e9ebed');disk(.031,radial(.031,['0c1017','667381','11131b']));
  c.rotate(a+.32);c.fillStyle='#070910';c.fillRect(-.019,-.004,.038,.008);c.restore();
 }
 disk(.875,'#e5e9ee');disk(.864,'#343b44');disk(.847,'#020508');
 // Fixed frame, suspension flexes as the cone advances.
 const cone=.677+.032*power;
 const rim=c.createRadialGradient(0,0,cone,0,0,.835);
 disk(.835,finish(rim,['030508','181e24','323842','151820','020509']));
 disk(cone,finish(c.createLinearGradient(-.41,-.52,.34,.61),['101015','373539','5c5c61','29272c','111115']));
 for(let j=0;j<29;j++){
  c.beginPath();c.arc(0,0,cone-j*.011,0,2*PI);
  c.strokeStyle='rgba(0,0,0,.19)';c.lineWidth=.004;c.stroke();
 }
 const cap=.26+.046*power;
 disk(cap+.038,'#12151a');disk(cap+.012,'#010307');
 disk(cap,finish(c.createRadialGradient(-.082,-.13,.008,0,0,cap),['99a2ac','5f656d','303639','17191e','030409']));
 c.restore();
}
export function winterWoofer(c,w,h,s,t,m,img,caption){
 const bg=img['holiday-snow.webp'],r=Math.min(w*.269,h*.365);
 c.fillStyle='#10293d';c.fillRect(0,0,w,h);
 if(bg){
  const H=Math.min(h,w*9/16),gap=h-H;
  c.drawImage(bg,0,0,bg.width,bg.height*.5,0,0,w,H*.5);
  if(gap>0)c.drawImage(bg,0,bg.height*.5,bg.width,1,0,H*.5-1,w,gap+2);
  c.drawImage(bg,0,bg.height*.5,bg.width,bg.height*.5,0,h-H*.5,w,H*.5);
 }
 snow(c,w,h,t,false);
 c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
 for(const b of wooferBars(s.bands,.5-r/w)){
  const x=b.x*w,y=b.y*h,d=b.height*Math.min(h,w*.79);
  const color=b.x<.5?'#49cbff':'#ffb64c';
  c.globalAlpha=.37;halo(c,x,y,d*.65,color);
  c.beginPath();c.moveTo(x,y-d);c.lineTo(x,y+d);
  for(const k of [5,2,1]){
   c.strokeStyle=k===1?'#fffceb':color;c.globalAlpha=.92/k;c.lineWidth=k*w*.003;c.stroke();
  }
 }
 c.restore();
 c.save();c.translate(.5*w,.51*h);
 speaker(c,r,Math.min(1,Math.max(0,s.bass,s.beat)));c.restore();
 const size=Math.min(.06*w,.06*h);
 caption(c,m,'title',{x:.5*w,y:.068*h,w:.63*w,h:1.18*size,size},[{color:'#f4fbff',weight:'500'}]);
}
