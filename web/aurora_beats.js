// Sixteen-by-nine source space, horizontal crop on narrow displays.
const sat=x=>Math.min(1,Math.max(0,x||0)),tau=2*Math.PI;
const forms=[
 // height, slope, folds, curl, phase, ray length, violet fraction
 [.31,-.28,1.5,.045,.2,.29,.15],[.33,-.17,2.2,.067,1,.32,.23],
 [.32,.08,2.8,.063,2,.25,.36],[.35,.25,1.3,.051,3,.31,.22],
 [.32,.1,2.1,.089,4,.26,.13],[.30,-.19,3.3,.033,5,.24,.38],
 [.34,-.24,1.9,.058,6,.34,.15],[.30,-.06,2.6,.064,7,.28,.28],
 [.32,.19,1.4,.065,8,.23,.25],[.33,.18,2.7,.04,9,.31,.11],
 [.31,-.1,3.2,.052,10,.27,.33],[.35,-.26,1.8,.062,11,.34,.19]
];
export function auroraProfile(t){
 const n=t/6,i=((Math.floor(n)%12)+12)%12,u=n-Math.floor(n),v=u*u*(3-2*u);
 return forms[i].map((x,j)=>x+(forms[(i+1)%12][j]-x)*v);
}
const planes=new WeakMap();
function sheet(c,t,bass,canvas){
 const W=512,H=160;
 let a=planes.get(c);
 if(!a){
  const layer=canvas(c,W,H),p=layer.getContext('2d');
  a={layer,p,im:p.createImageData(W,H)};planes.set(c,a);
 }
 const pixels=a.im.data;
 pixels.fill(0);
 const [y0,tilt,freq,curl,phase,len,purple]=auroraProfile(t);
 for(let x=0;x<W;x++){
  const u=x/W,b=u*tau*freq+.46*t+phase,fold=b+.48*Math.sin(1.7*b-.63*t);
  const base=y0+tilt*(u-.5)+curl*Math.sin(fold)+.009*Math.cos(4*b-t);
  const intensity=(.56+.26*Math.sin(b*.72)+.18*Math.cos(3*fold+t))*(.88+.12*bass);
  const rays=.84+.08*Math.cos(111*u+fold*3)+.05*Math.sin(526*u+5*t)+.03*Math.sin(1173*u-3*t);
  const size=len*(.86+.22*Math.sin(b*2+t)+.09*Math.cos(u*124-t*3));
  const hue=sat(purple+.43*Math.cos(u*6.9+t*.17));
  for(let y=0;y<H;y++){
   const z=(base-.58*y/H)/size;
   if(z<-.4||z>1.32)continue;
   const f=z<0?Math.exp(z*13):Math.exp(-z*3)*(1+.86*z);
   const amount=255*f*intensity*rays*sat((1.32-z)*4);
   const violet=sat(hue+z*.68),p=(y*W+x)*4;
   pixels[p]=amount*(.24+.38*violet);
   pixels[p+1]=amount*(1.47-1.08*violet);
   pixels[p+2]=amount*(.79+.69*violet);
   pixels[p+3]=255;
  }
 }
 a.p.putImageData(a.im,0,0);return a.layer;
}
export function iceBars(bands){
 return Array.from({length:64},(_,i)=>{
  const f=i/63,level=sat(bands[i])*.76+.12*(sat(bands[i-1])+sat(bands[i+1]));
  return {x:.097+.806*f,height:.006+level*.238*(.29+.71*Math.sin(tau*f)**2),
   hue:154+115*Math.sin(f*Math.PI*1.61)**4};
 });
}
export function auroraBeats(c,w,h,s,t,m,img,caption,canvas){
 const plate=img['arctic.webp'],shore=.7*h,width=Math.max(w,h*1.777),left=(w-width)/2;
 c.fillStyle='#051326';c.fillRect(0,0,w,h);
 if(plate)c.drawImage(plate,left,0,width,h);
 const sky=sheet(c,t,sat(s.bass),canvas);
 c.save();c.globalCompositeOperation='screen';
 c.save();c.beginPath();c.moveTo(0,0);c.lineTo(w,0);
 const edge=[.353,.38,.448,.437,.421,.444,.515,.565,.559,.553,.48,.498,.397,.414,.384,.324,.294];
 for(let i=edge.length-1;i>=0;i--)c.lineTo(left+width*i/16,h*edge[i]);
 c.closePath();c.clip();
 c.transform(1,0,-.25*Math.min(1,w/h),1,Math.min(w,h)*.08,0);
 c.drawImage(sky,-w*.12,0,w*1.24,.58*h);c.restore();
 // Frozen surface compresses the reflection vertically. Reuse the exact sky sample.
 c.save();c.translate(0,shore);c.scale(1,-.46);c.translate(0,-shore);
 c.globalAlpha=.32;c.transform(1,0,-.25*Math.min(1,w/h),1,Math.min(w,h)*.08,0);
 c.drawImage(sky,-w*.12,0,w*1.24,.58*h);c.restore();
 const d=Math.min(.0063*w,.011*h);
 c.lineCap='round';
 for(const b of iceBars(s.bands)){
  const x=w*b.x,y=shore-h*.009;
  for(const mirror of [false,true]){
   const start=mirror?shore+.009*h:y,end=start+h*b.height*(mirror?.81:-1);
   const g=c.createLinearGradient(0,start,0,end);
   g.addColorStop(0,'hsla('+b.hue+',94%,56%,'+(mirror?.42:.68)+')');
   g.addColorStop(.69,'hsla('+b.hue+',94%,71%,'+(mirror?.2:.96)+')');
   g.addColorStop(1,mirror?'#598cc107':'#e5ffff');
   c.strokeStyle=g;c.beginPath();c.moveTo(x,start);c.lineTo(x,end);
   for(const k of [4.8,2.4,1]){
    c.lineWidth=k*d*(mirror?1.4:1);c.globalAlpha=k===1?.96:.36/k;c.stroke();
   }
  }
 }
 c.restore();
 const size=Math.min(.068*w,.094*h);
 caption(c,m,'title',{x:.5*w,y:.145*h,w:.85*w,h:size*1.2,size},[{color:'#acffec',weight:'500'}]);
}
