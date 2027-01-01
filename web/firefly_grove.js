import {terrain,heading,ridge,light} from './landscape.js';
import {spectrum} from './glow_meadow.js';
const {PI,sin,cos}=Math;
const slopes=[.81,.763,.73,.746,.816,.859,.824,.78,.755,.711,.66];
export function fireflyGroveBars(bands){
 return Array.from({length:64},(_,i)=>{
  const u=i/63;
  return {x:.017+.704*u,y:ridge(slopes,u),height:.006+(.063+.232*sin(PI*1.55*u)**4)*bands[i]};
 });
}
export function gust(t,i){
 const phase=(t*.126+.021*i+.06*sin(i*4))%1;
 return phase<.39?sin(phase*PI/.39)**2*sin(t*3.1+.4*i):0;
}
function branch(c,x,y,k,i,t){
 const a=gust(t,i);
 c.save();c.translate(x,y);c.scale(k,Math.abs(k));c.rotate(.067*a);
 c.lineWidth=1.8;c.strokeStyle='#1d2712';c.beginPath();c.moveTo(0,0);
 c.quadraticCurveTo(31,14,72,8);c.stroke();
 for(let j=0;j<21;j++){
  const u=j/21,d=j%2?1:-1;
  c.save();c.translate(62*u+10,28*u-20*u*u);
  c.rotate(d*(.37+.55*sin(j*5+i)**2)+.22*a*cos(j));
  c.fillStyle=['#4b591e','#283614','#39491a','#666c27'][(i+j)%4];
  c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(8,-6,16,0);c.quadraticCurveTo(8,6,0,0);c.fill();c.restore();
 }
 c.restore();
}
export function fireflyGrove(c,w,h,s,t,m,img,caption){
 const H=terrain(c,w,h,img['firefly-canopy.webp'],'#101d11','#242310');
 const trees=[[.05,.31,1],[.142,.21,1],[.231,.43,-1],[.305,.32,1],[.387,.26,-1],[.447,.39,1],[.664,.36,-1],[.80,.306,1],[.93,.21,-1],[1,.41,-1]];
 trees.forEach(([x,y,d],i)=>branch(c,x*w,y*H,d*w*(.00064+.00055*cos(i*.65)**2),i,t));
 spectrum(c,w,H,fireflyGroveBars(s.bands),[[0,'#db8631'],[.27,'#ffda61'],[.55,'#f19930'],[1,'#fff08d']],false);
 c.globalCompositeOperation='lighter';
 for(let i=0;i<78;i++){
  const z=.22+.78*sin(7.17*i)**4,f=t*(.39+.3*z)+i*47;
  const x=w*(.5+.475*sin(i*91)+z*.048*cos(f)),y=H*(.58+.33*cos(3.68*i)+.069*sin(f*1.45)+.019*cos(f*4));
  const a=.12+.88*(.5+.5*sin(f*2.4+i))**2,r=H*.006*z;
  light(c,x,y,r*7,'#ffac24',a*.65);c.fillStyle='#fff8a2';c.globalAlpha=a;
  c.beginPath();c.arc(x,y,r,0,PI*2);c.fill();c.globalAlpha=1;
 }
 c.restore();heading(c,w,h,m,caption,'#fffce3');
}
