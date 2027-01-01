import {wave,reflectBars} from './neon_cove.js';
const {sin,cos,PI}=Math;
const colors=['#eb648d','#ffb9ab','#fff6cf'];
export function sakuraBars(bands){
 return Array.from({length:64},(_,i)=>{
  const f=i/63,a=Math.min(1,Math.max(0,bands[i]||0));
  return {x:.012+.976*f,y:.824,height:.006+.21*a*(.33+.67*sin(2*PI*f)**2),colors};
 });
}
// Each spray pivots at the right edge. Sample this same transform at release.
function branch(i,f,t,w,h){
 const gust=Math.max(0,sin(t*.84-.4+i*.19))**3;
 const dx=[.34,.24,.32,.18,.15][i],dy=[-.17,.13,.26,.36,-.09][i];
 const a=.036*gust*sin(3*t+i),x=-dx*f*w,y=h*(dy*f+.022*sin(6*f+2*i)*f);
 return [1.012*w+x*cos(a)-y*sin(a),h*(.12+i*.011)+x*sin(a)+y*cos(a)];
}
function blossom(c,x,y,r,seed){
 c.fillStyle=['#f195b4','#f9b7c9','#ffe3e3','#ffcad7'][seed%4];
 c.beginPath();
 for(let k=0;k<5;k++){
  const a=seed+k*2*PI/5,u=x+.57*r*cos(a),v=y+.57*r*sin(a);
  c.moveTo(u+.63*r*cos(a),v+.63*r*sin(a));c.ellipse(u,v,.63*r,.47*r,a,0,2*PI);
 }
 c.fill();c.fillStyle='#b74269';c.beginPath();c.arc(x,y,.27*r,0,2*PI);c.fill();
}
function sprays(c,w,h,t){
 const scale=Math.min(w,h);
 c.lineCap='round';
 for(let i=0;i<5;i++){
  let prev=branch(i,0,t,w,h);
  for(let j=1;j<=24;j++){
   const f=j/24,p=branch(i,f,t,w,h);
   c.strokeStyle='#54303e';c.lineWidth=(.002+.012*(1-f))*scale;
   c.beginPath();c.moveTo(...prev);c.lineTo(...p);c.stroke();prev=p;
   if(j<5||j%2)continue;
   const x=p[0]-.023*scale,y=p[1]+.045*scale*sin(j*2+i);
   c.lineWidth=scale*.002;c.beginPath();c.moveTo(...p);c.lineTo(x,y);c.stroke();
   for(let k=0;k<6;k++){
    const seed=i*89+j*7+k;
    blossom(c,x+.018*scale*cos(seed*16),y+.017*scale*sin(seed*9),(.009+.004*sin(seed))*scale,seed);
   }
  }
 }
}
export function petal(id,t,w,h){
 const age=t-id*.93,fall=3.5+.8*cos(id),u=Math.min(1,age/fall);
 const [x,y]=branch((id%5+5)%5,.78+.18*sin(id*52),id*.93,w,h);
 const drift=Math.max(0,age-fall),surface=h*(.85+.10*sin(7*id));
 return {x:x+w*(-.074*u+.046*sin(u*10)*sin(PI*u)+.048*drift),
 y:y+(surface-y)*u**1.18+h*.003*sin(drift*6),drift};
}
export function sakuraLake(c,w,h,s,t,m,img,caption,canvas){
 const bg=img['fuji.webp'],span=Math.max(w,h*1.1),left=(w-span)/2;
 c.fillStyle='#e0c8ca';c.fillRect(0,0,w,h);
 if(bg){
  c.drawImage(bg,left,0,span,h);
  for(let i=0;i<90;i++){
   const z=i/90,y=.69+.31*z,d=wave(z,t);
   c.drawImage(bg,0,y*bg.height,bg.width,.31*bg.height/90,left-5+d*z*4,h*y,span+10,.31*h/90+.6);
  }
 }
 c.save();reflectBars(c,w,h,sakuraBars(s.bands),t,.824*h,canvas);c.restore();
 sprays(c,w,h,t);
 for(let id=Math.floor(t/.93)-18;id<=Math.floor(t/.93);id++){
  const {x,y,drift}=petal(id,t,w,h),r=Math.min(w,h)*.009;
  if(x>w+r)continue;
  if(drift>0&&drift<1.2){
   c.strokeStyle='rgba(255,246,235,'+(.65*(1-drift/1.2))+')';c.lineWidth=r*.15;
   c.beginPath();c.ellipse(x-w*.048*drift,y,r*6*drift,r*1.3*drift,0,0,2*PI);c.stroke();
  }
  c.fillStyle='#ffb1cb';c.strokeStyle='#ffedf4';c.lineWidth=.16*r;
  c.beginPath();c.ellipse(x,y,r,r*(.22+.44*cos(4*t+id)**2),drift?.12*sin(t+id):t*3+id,0,2*PI);c.fill();c.stroke();
 }
 const size=Math.min(.066*w,.097*h);
 caption(c,m,'title',{x:.46*w,y:.155*h,w:.65*w,h:1.18*size,size},[{color:'#83344e',weight:'600'}]);
}
