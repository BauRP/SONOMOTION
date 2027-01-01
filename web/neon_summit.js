import {halo} from './glow_meadow.js';
const {sin,cos,exp}=Math;
const clamp=x=>Math.max(0,Math.min(1,x||0));
const hill=(u,r)=>exp(-((u/r)**2));
// Static wire mesh in perspective. Audio modulates only the light travelling on it.
function terrain(x,z){
 const crest=.418-.22*z+.024*sin(z*14);
 const peaks=.215*hill(x-crest,.111)+.058*hill(x-.135,.052)+.06*hill(x-.8,.08);
 const folds=.035*cos(52*x-8*z)+.017*cos(107*x+11*z)+.007*sin(159*x);
 return .515+.51*z-(1-z)**1.6*(peaks+folds*(.36+2*peaks))
  -.104*hill(x-.28,.12)*hill(z-.49,.18)-.106*hill(x-.73,.16)*hill(z-.51,.27);
}
const rows=Array.from({length:39},(_,j)=>{
 const z=(j/38)**1.55;
 return Array.from({length:201},(_,k)=>terrain(k/200,z));
});
export function summitBars(bands){
 return Array.from({length:64},(_,i)=>{
  const f=i/63,x=.408+.556*f;
  const y=.767-.089*f-.123*hill(f-.512,.225);
  return {x,y,height:.005+(.088+.22*sin(f*Math.PI)**2)*clamp(bands[i])};
 });
}
function gradient(c,w,stops){
 const g=c.createLinearGradient(0,0,w,0);
 for(const [x,color] of stops)g.addColorStop(x,color);
 return g;
}
export function neonSummit(c,w,h,s,t,m,img,caption){
 const u=Math.min(w,h),bg=c.createRadialGradient(w*.41,h*.48,0,w*.43,h*.43,.76*Math.max(w,h));
 bg.addColorStop(0,'#124860');bg.addColorStop(.45,'#181a37');bg.addColorStop(1,'#0e061e');
 c.fillStyle=bg;c.fillRect(0,0,w,h);
 c.save();c.lineJoin='round';c.lineCap='round';
 const mesh=gradient(c,w,[[0,'#738aff'],[.39,'#51ffff'],[.67,'#8b8bff'],[1,'#fc56fd']]);
 function trace(row){
  c.beginPath();row.forEach((y,k)=>c.lineTo(k*w/200,y*h));
 }
 function stroke(color,a,width){
  c.strokeStyle=color;c.globalAlpha=a;c.lineWidth=u*width;c.stroke();
 }
 trace(rows[0]);c.lineTo(w,h);c.lineTo(0,h);c.closePath();c.fillStyle='#090e23';c.fill();
 for(let j=-18;j<=18;j++){
  c.beginPath();
  for(let i=0;i<=56;i++){
   const z=i/56,x=.5+j*(.026+.054*z);
   c.lineTo(w*x,h*terrain(x,z));
  }
  stroke(mesh,.23,.00145);
 }
 c.globalCompositeOperation='lighter';
 rows.forEach((row,j)=>{
  trace(row);
  const a=clamp(s.bands[(j*13)%64]),power=.37+.19*cos(j*.4-t*1.3)+.39*a;
  stroke(mesh,power*.19,.009);stroke(mesh,power,.0017);
  if(j%8===0||j===11){
   const drive=clamp(.52*a+.48*[s.bass,s.mid,s.high][j%3]);
   const light=j===11||j===24?'#ffbb57':mesh;
   stroke(light,.07+.15*drive,.036);stroke(light,.13+.24*drive,.012);
   stroke(light,.49+.5*drive,.003);
   const x=.5+.49*sin(t*(.57+j*.006)+j*.87);
   halo(c,w*x,h*row[Math.round(x*200)],u*(.044+.091*drive),j===11||j===24?'#ffaf4a':'#50cfff');
  }
 });
 const bars=summitBars(s.bands);
 const colors=gradient(c,w,[[.41,'#21dffc'],[.62,'#49fff4'],[.7,'#ffc44b'],[.8,'#e85cff'],[.96,'#9266ff']]);
 c.beginPath();
 for(const b of bars){
  c.moveTo(w*b.x,h*b.y);c.lineTo(w*b.x,h*(b.y-b.height));
 }
 const d=Math.min(w*.005/h,.009);
 stroke(colors,.11,d*6);stroke(colors,.24,d*2.6);stroke(colors,.93,d);stroke('#ffffff',.6,d*.45);
 c.restore();
 const size=Math.min(.075*w,.094*h);
 caption(c,m,'title',{x:.5*w,y:.145*h,w:.8*w,h:1.18*size,size},[{color:'#c7fdff',weight:'600'}]);
}
