const sat=v=>Math.min(1,Math.max(0,v||0)),pi=Math.PI;
export function coveBars(bands){
 return Array.from({length:64},(_,i)=>{
  const f=i/63,u=.02+.96*f;
  const a=.78*sat(bands[i])+.11*(sat(bands[i-1])+sat(bands[i+1]));
  const envelope=.12+.88*Math.sin(2*pi*f)**2;
  return {x:u,height:.006+.246*a*envelope,hue:181+116*sat((f-.18)*3.5)};
 });
}
// Apparent displacement grows with distance from the root of the reflection.
export function wave(z,t){
 const phase=18*Math.log(1+7*z);
 return .52*Math.sin(phase-2.4*t)+.32*Math.sin(phase*2.4+3.1*t)+.16*Math.sin(phase*4.7-4.2*t);
}
const cache=new WeakMap();
export function lights(c,w,h,bars,canvas){
 let l=cache.get(c);
 const height=Math.ceil(h*.29);
 if(!l||l.width!==w||l.height!==height){
  l=canvas(c,w,height);cache.set(c,l);
 }
 const p=l.getContext('2d'),d=Math.min(w*.0072,h*.013);
 p.clearRect(0,0,w,height);p.lineCap='round';
 for(const b of bars){
  const x=w*b.x,y=height-d,top=y-b.height*h;
  const g=p.createLinearGradient(0,y,0,top);
  if(b.colors){b.colors.forEach((color,i)=>g.addColorStop(i/(b.colors.length-1),color));}else{
  g.addColorStop(0,'hsla('+b.hue+',93%,49%,.64)');
  g.addColorStop(.63,'hsl('+b.hue+',96%,70%)');
  g.addColorStop(1,'hsl('+b.hue+',95%,89%)');
  }
  p.beginPath();p.moveTo(x,y);p.lineTo(x,top);p.strokeStyle=g;
  for(const k of [5.2,3.3,2,1,.38]){
   p.globalAlpha=k<1?.48:k===1?.95:.39/k;p.lineWidth=d*k;p.stroke();
  }
 }
 p.globalAlpha=1;return l;
}
function glints(c,w,h,t){
 c.lineCap='round';
 for(let i=0;i<148;i++){
  const f=i*.618034%1,x=.5+.5*Math.sin(i*93.7),y=.6+.398*f*f;
  const d=wave(f,t+x*.73),power=(.5+.49*Math.sin(i*7.3+2*t+d))**3;
  if(power<.04||Math.abs(x-.5)>.09+.57*f*f)continue;
  c.globalAlpha=(.14+.14*f)*power;c.lineWidth=(.0007+.0014*f)*h;
  c.strokeStyle=x>.61?'#e39bff':'#86ffff';
  const len=w*(.004+.021*f)*(.65+.35*d);
  c.beginPath();c.moveTo(w*x-len,h*y);c.quadraticCurveTo(x*w,h*(y+.003*d),x*w+len,y*h);c.stroke();
 }
}
export function neonCove(c,w,h,s,t,m,img,caption,canvas){
 const bg=img['inlet.webp'];
 c.fillStyle='#041b28';c.fillRect(0,0,w,h);
 if(bg){
  const span=Math.max(w,h*1.04),x=(w-span)*.5;
  c.drawImage(bg,x,0,span,h);
  // Shifting slopes refract the reflected roots below the shore only.
  const rows=80,sy=.30*bg.height/rows;
  for(let i=0;i<rows;i++){
   const z=i/rows,a=wave(z,t),y=.70+.30*z;
   const dx=(1+.004*w)*z*a;
   c.drawImage(bg,0,y*bg.height, bg.width,sy,x+dx-2,y*h,span+4,.30*h/rows+.5);
  }
 }
 c.save();c.globalCompositeOperation='screen';
 glints(c,w,h,t);
 reflectBars(c,w,h,coveBars(s.bands),t,.819*h,canvas);
 c.restore();
 const size=Math.min(.067*w,.10*h);
 caption(c,m,'title',{x:.5*w,y:.168*h,w:.85*w,h:1.18*size,size},[{color:'#ffcdf9',weight:'500'}]);
}

export function reflectBars(c,w,h,bars,t,base,canvas){
 const strip=lights(c,w,h,bars,canvas);
 c.globalAlpha=1;c.drawImage(strip,0,base-strip.height);
 // Sample the same luminous columns from the bottom up with a moving wave slope.
 const rows=64,dy=(h-base)/rows,src=strip.height/rows;
 for(let i=0;i<rows;i++){
  const z=i/rows,a=wave(z,t);
  c.globalAlpha=(.55-.39*z)*(.82+.18*a);
  const dx=w*z*.014*a,sy=Math.max(0,strip.height-src*(i+1+z*a*1.8));
  c.drawImage(strip,0,sy,w,Math.min(src,strip.height-sy),dx,base+i*dy,w,dy+.5);
 }
}
