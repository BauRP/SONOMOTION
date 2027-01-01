import {terrain,heading,light,ripples} from './landscape.js';
import {spectrum} from './glow_meadow.js';
const {sin,cos,PI}=Math;
export function neonOasisBars(bands){
 return Array.from({length:64},(_,i)=>{
  const u=i/63;
  return {x:.176+.648*u,y:.784+.085*sin(PI*u),height:.007+(.046+.153*sin(PI*2*u)**2)*bands[i]};
 });
}
export function neonOasis(c,w,h,s,t,m,img,caption){
 const bg=img['oasis.webp'],H=terrain(c,w,h,bg,'#030a26','#331c26');
 c.save();c.beginPath();c.ellipse(.5*w,.785*H,.373*w,.122*H,0,0,2*PI);c.clip();
 ripples(c,bg,w,H,t,.66,.915,.006+.004*s.bass);
 const bars=neonOasisBars(s.bands);
 c.globalCompositeOperation='lighter';
 for(const [i,b] of bars.entries()){
  c.fillStyle=i<32?'#49fffb':'#ffaaff';
  for(let j=0;j<9;j++){
   const d=j/9;
   c.globalAlpha=(1-d)*(.25+.14*sin(3*t+41*j+i));
   c.fillRect((b.x+.008*d*cos(t*4+j+i*.54))*w,(b.y+.01+b.height*d*.48)*H,.009*w,H*.003);
  }
 }
 c.restore();c.globalCompositeOperation='screen';
 for(const [x,y] of [[.17,.306],[.086,.464],[.22,.522],[.301,.399],[.38,.482],[.634,.478],[.71,.425],[.783,.54],[.844,.33],[.92,.51]]){
  const color=x<.5?'#1bf7ff':'#ff4fda',peak=s.bands[Math.floor(64*x)];
  light(c,x*w,y*H,.158*H,color,.11+.56*peak);
  light(c,x*w,.687*H,.128*H,color,.17+.4*peak);
 }
 for(let i=0;i<68;i++){
  const a=.5+.48*cos(t*(.69+.038*i)+7*i);
  light(c,(i*.618%1)*w,(.015+.363*(i*.457%1))*H,(.002+.005*a)*H,'#c5e7ff',a);
 }
 c.globalCompositeOperation='source-over';
 spectrum(c,w,H,bars,[[0,'#19ffff'],[.26,'#50ffcc'],[.48,'#7bcdff'],[.71,'#fc74ff'],[1,'#ae72ff']],false);
 c.restore();heading(c,w,h,m,caption,'#efffff');
}
