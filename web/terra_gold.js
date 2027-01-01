// Profile traced in normalized photo coordinates. No clock or audio in the rail.
const knots=[[0,.716],[.066,.699],[.17,.76],[.32,.603],[.43,.674],[.525,.576],
 [.58,.547],[.648,.438],[.697,.416],[.846,.506],[.935,.435],[1,.465]];
export function ridge(x){
 let i=1;
 while(i<knots.length-1&&knots[i][0]<x)i++;
 const [a,y]=knots[i-1],[b,z]=knots[i],u=(x-a)/(b-a);
 const tangent=j=>{
  const l=knots[Math.max(0,j-1)],r=knots[Math.min(knots.length-1,j+1)];
  return (r[1]-l[1])/(r[0]-l[0]);
 };
 return y+(z-y)*u*u*(3-2*u)+(b-a)*u*(1-u)*((1-u)*tangent(i-1)-u*tangent(i));
}
const clamp=v=>Math.min(1,Math.max(0,v||0));
const roots=Array.from({length:64},(_,i)=>{
 const x=.065+.82*i/63;
 return {x,y:ridge(x),taper:Math.min(1,i/7,(63-i)/7)};
});
export function goldBars(bands){
 return roots.map(({x,y,taper},i)=>{
  const level=.74*clamp(bands[i])+.13*(clamp(bands[i-1])+clamp(bands[i+1]));
  return {x,y,height:.004+(.13+.097*y)*(.25+.75*taper)*level};
 });
}
const samples=Array.from({length:201},(_,i)=>ridge(i/200));
export function goldOffset(x,j,t,level){
 const a=.39*j+t*(.55+.095*(j%5)),p=2*Math.PI*x;
 return (.003+.015*level)*(.72*Math.sin(2*p-a)+.28*Math.sin(5*p+a*1.23));
}
export function terraGold(c,w,h,s,t,m,img,caption){
 const u=Math.min(w,h),bars=goldBars(s.bands);
 const bg=c.createRadialGradient(w*.49,h*.55,0,w*.49,h*.55,Math.hypot(w,h)*.65);
 bg.addColorStop(0,'#342030');bg.addColorStop(.53,'#1a1327');bg.addColorStop(1,'#09091b');
 c.fillStyle=bg;c.fillRect(0,0,w,h);
 c.save();c.lineCap='round';c.lineJoin='round';
 function stroke(color,width,alpha){
  c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=u*width;c.stroke();
 }
 // Nested contours flow around two offscreen hills.
 for(const side of [0,1])for(let j=0;j<13;j++){
  const level=clamp(s.bands[(side?36:0)+j*2]);
  c.beginPath();
  for(let i=0;i<=80;i++){
   const a=i*.021-.06,r=.071+.019*j+.016*Math.sin(6*a+.2*j+side*2)+.011*Math.cos(11*a+side*3+1)
    +goldOffset(a,j+side*4,t,level)*.56;
   const x=r*Math.cos(a)-.036,y=r*Math.sin(a)-.05;
   c.lineTo(w*(side?1-x:x),h*(y*1.46-(side?.083:0)));
  }
  stroke('#ffce89',.003,.065+.24*Math.sin(j*.35)**2+.09*level);
 }
 // Each contour responds to its own band group. Limit displacement near the rail.
 for(let j=0;j<25;j++){
  const level=clamp(s.bands[j*2])+clamp(s.bands[63-j])*.28;
  const depth=j/24,a=.21*j+t*.14;
  c.beginPath();
  for(let i=0;i<=200;i++){
   const x=i/200,p=Math.PI*x;
   const dx=depth*(.031*Math.cos(7*p+a)+.008*Math.sin(13*p-a));
   const dy=depth*(.055*Math.sin(7*p+a)+.035*Math.cos(14*p-a)+.019*Math.sin(23*p+a));
   c.lineTo(w*(x+dx*Math.sin(p)),h*(samples[i]+.014+j*(.013+.00066*j)+dy+
    Math.min(1,.21+j*.12)*goldOffset(x,j,t,level)));
  }
  stroke('#ffd99a',.0026+.001*Math.sin(.54*j)**2,.13+.23*Math.cos(j*.49)**2+.15*level);
 }
 c.beginPath();samples.forEach((y,i)=>c.lineTo(w*i/200,h*y));
 for(const [width,a] of [[.19,.018],[.136,.027],[.095,.04],[.063,.068],[.037,.12],[.019,.23],[.012,.38]])
  stroke('#ffa732',width,a);
 stroke('#ffd474',.008,1);stroke('#fff1b0',.0035,1);
 const diameter=Math.min(w*.0079,h*.016);
 for(const {x,y,height} of bars){
  const top=h*(y-height);
  c.beginPath();c.moveTo(x*w,h*y-diameter*.52);c.lineTo(x*w,Math.min(top,h*y-diameter*.53));
  stroke('#ffc154',diameter/u*3.7,.065);stroke('#ffc65a',diameter/u*1.95,.18);
  const g=c.createLinearGradient(0,h*y,0,top);
  g.addColorStop(0,'#b97636');g.addColorStop(.45,'#efb961');g.addColorStop(1,'#fff4b0');
  stroke(g,diameter/u,1);stroke('#fff9d8',diameter/u*.24,.44);
 }
 c.restore();
 const size=Math.min(w*.067,h*.111);
 caption(c,m,'title',{x:w*.5,y:h*.16,w:w*.62,h:size*1.2,size},[{color:'#ffe0a4',weight:'500'}]);
}
