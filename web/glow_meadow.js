const {sin,cos,PI}=Math;
export function halo(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color+'cc');g.addColorStop(.3,color+'55');g.addColorStop(1,color+'00');
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
const slope=x=>.745+.045*sin(x*PI)-.033*sin(9*PI*x)-.065*x*x;
export function meadowBars(bands){
 return Array.from({length:64},(_,i)=>{
  const x=(i+.5)/64;
  return {x,y:slope(x),height:.003+.192*Math.min(1,Math.max(0,bands[i]||0))};
 });
}
export function spectrum(c,w,h,bars,palette,extend=true){
 c.save();c.lineCap='round';c.lineJoin='round';
 const g=c.createLinearGradient(0,0,w,0);
 palette.forEach(([f,color])=>g.addColorStop(f,color));
 c.strokeStyle=g;
 const d=Math.min(.0068*w,.013*h);
 for(const line of [true,false]){
  c.beginPath();
  if(line){
   c.moveTo(extend?0:w*bars[0].x,bars[0].y*h);
   for(const b of bars)c.lineTo(b.x*w,b.y*h);
   if(extend)c.lineTo(w,bars.at(-1).y*h);
  }else for(const b of bars){
   c.moveTo(w*b.x,h*b.y);c.lineTo(w*b.x,h*(b.y-b.height));
  }
  for(const k of [6,3,1.7,1,.42]){
   c.globalAlpha=k<1?.61:k===1?1:.5/k;
   c.lineWidth=d*k*(line?.55:1);
   c.strokeStyle=k<1?'#ffffff':g;c.stroke();
  }
 }
 c.restore();
}
function flowers(c,w,h,t){
 for(let i=0;i<58;i++){
  const x=(i*.618034%1)*w,z=(i/58)**2;
  const y=h*(.66+.32*z+.061*sin(i*45)),r=Math.min(w,h)*(.005+.017*z);
  if(Math.abs(slope(x/w)-y/h)<.035)continue;
  const color=['#ffd345','#55d9ff','#ff9bdb','#fff298','#b29aff'][i%5];
  const bend=Math.max(0,sin(t*.75-x/w*2))**3*sin(3*t+i*.54);
  c.save();c.translate(x,y+5*r);c.rotate(.26*sin(i*6.7)+.15*bend);
  c.strokeStyle='#649965';c.lineWidth=.13*r;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-.6*r,-3*r,0,-5*r);c.stroke();
  c.translate(0,-5*r);halo(c,0,0,3.1*r,color);
  c.fillStyle=color;
  for(let k=0;k<7;k++){
   c.beginPath();c.ellipse(.68*r*cos(k*2*PI/7),.51*r*sin(k*2*PI/7),r*.52,r*.29,k*2*PI/7,0,2*PI);c.fill();
  }
  halo(c,0,0,r,'#fffde2');c.fillStyle='#fffceb';c.beginPath();c.arc(0,0,.34*r,0,2*PI);c.fill();c.restore();
 }
}
export function firefly(i,t){
 const a=t*(.43+.023*i)+i*13.2;
 return {x:.11+.78*(i*.618034%1)+.084*cos(a),y:.21+.48*(i*.38197%1)+.085*sin(1.6*a+i)+.026*cos(a*3.1),
 power:.25+.75*(.5+.5*sin(3.2*a+i))**2};
}
export function glowMeadow(c,w,h,s,t,m,img,caption){
 const bg=img['glade.webp'],span=Math.max(w,h*1.12);
 c.fillStyle='#08182c';c.fillRect(0,0,w,h);
 if(bg)c.drawImage(bg,(w-span)/2,0,span,h);
 flowers(c,w,h,t);
 c.save();c.globalCompositeOperation='lighter';
 for(let i=0;i<12;i++){
  const {x,y,power}=firefly(i,t),r=Math.min(w,h)*(.003+.003*(i%5)/4);
  c.globalAlpha=power;halo(c,w*x,h*y,r*7,i%3?'#ffcf45':'#cfff63');
  c.fillStyle='#fffed0';c.beginPath();c.ellipse(w*x,h*y,r*1.34,r,.6*sin(t+i),0,PI*2);c.fill();
 }
 c.restore();
 spectrum(c,w,h,meadowBars(s.bands),[[0,'#44bcff'],[.27,'#4bfafa'],[.39,'#ffef88'],[1,'#ffbb50']]);
 const size=Math.min(.084*w,.096*h);
 caption(c,m,'title',{x:.5*w,y:.18*h,w:.84*w,h:1.16*size,size},[{color:'#e1ffff',weight:'500'}]);
}
