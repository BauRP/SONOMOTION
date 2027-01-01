import {spectrum} from './glow_meadow.js';
const {PI,sin,cos}=Math;
export function pastureBars(bands){
 return Array.from({length:64},(_,i)=>{
  const x=(i+.5)/64;
  return {x,y:.607+.085*sin(x*PI)+.017*sin(5*PI*x),height:.005+(.049+.151*sin(2*PI*x)**2)*bands[i]};
 });
}
function oval(c,x,y,a,b,color,tilt=0){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,tilt,0,2*PI);c.fill();
}
export function grazing(i,t){
 if(i===0)return .19+.11*sin(t*.79);
 if(i===1)return -.87+.074*sin(4*t)+.78*Math.max(0,cos(.69*t))**5;
 if(i===2)return .26+.21*cos(t*1.21);
 return -.86+.059*cos(5.14*t)+1.02*Math.max(0,sin(t*.61-.4))**4;
}
function sheep(c,x,y,k,i,t){
 c.save();c.translate(x,y);c.scale(i===2?-k:k,k);
 const rest=i===0;
 oval(c,4,0,45,6,'#2a281984');oval(c,6,0,51,4,'#32290e59');
 if(!rest){
  for(const [a,b] of [[-19,-15],[20,23],[-26,-29],[26,31]]){
   c.beginPath();c.moveTo(a,-34);c.lineTo(b,-14);c.lineTo(b-1,-2);
   c.lineCap='round';c.lineWidth=4;c.strokeStyle='#3c2e20';c.stroke();
   oval(c,a,-26,5,10,'#c2ab84');
  }
 }
 c.translate(0,rest?-19:-39);
 const wool=c.createRadialGradient(-12,-16,2,0,-6,33);
 wool.addColorStop(0,'#fffce6');wool.addColorStop(.59,'#eadabc');wool.addColorStop(1,'#917a54');
 oval(c,0,0,37,21,wool);
 for(let n=0;n<32;n++)oval(c,32*cos(n*PI/16),16*sin(n*PI/16),6+sin(n*7),5,wool);
 for(let n=0;n<50;n++)oval(c,30*cos(n*3.7)*sin(n),15*sin(n*6.9),3.4,2.8,n%2?'#895e3012':'#fffce733');
 c.translate(-24,-3);c.rotate(grazing(i,t));
 oval(c,-10,1,19,13,'#aa926d');oval(c,-12,-4,17,10,'#eddbba');
 c.translate(-26,2);c.rotate(-.21+.06*sin(t*3+i));
 oval(c,-6,3,10,15,'#3b3227',.41);
 oval(c,-11,13+.68*sin(9*t+i),7,5,'#211f18');
 oval(c,6,-4,10,3.4,'#463629',.16+.47*Math.max(0,sin(2*t+i))**9);
 oval(c,-4,-9,10,5,'#e3ceac');
 oval(c,-9,0,1.8,1.8,'#090904');oval(c,-9.5,-.5,.63,.63,'#fff');
 c.restore();
}
export function rainbowPasture(c,w,h,s,t,m,img,caption){
 const bg=img['pasture.webp'],H=Math.min(h,w*.94),top=(h-H)*.48;
 c.fillStyle='#525e6f';c.fillRect(0,0,w,h);c.fillStyle='#536421';c.fillRect(0,.5*h,w,.5*h);
 c.save();c.translate(0,top);
 if(bg)c.drawImage(bg,0,0,w,H);
 if(top>0){
  for(const [start,end,color] of [[0,H*.085,'#525e6f'],[H,.94*H,'#536421']]){
   const g=c.createLinearGradient(0,start,0,end);g.addColorStop(0,color);g.addColorStop(1,color+'00');
   c.fillStyle=g;c.fillRect(0,start,w,end-start);
  }
 }
 for(let i=0;i<38;i++){
  const f=(t*.92+i*.618)%1,x=.841-.031*Math.sqrt(f)+.008*cos(i);
  c.strokeStyle='rgba(248,254,255,'+(.42*sin(f*PI))+')';c.lineWidth=.0015*w;
  c.beginPath();c.moveTo(x*w,(.387+.165*f)*H);c.lineTo((x-.002)*w,(.404+.165*f)*H);c.stroke();
 }
 spectrum(c,w,H,pastureBars(s.bands),[[0,'#ba48ff'],[.15,'#ff5533'],[.27,'#fadd38'],[.46,'#67ef85'],[.62,'#41eeed'],[.76,'#648bff'],[.91,'#ff69cd'],[1,'#ffde54']]);
 const flock=[[.51,.862,.78],[.639,.901,1],[.769,.811,.75],[.881,.912,1.2]];
 for(const [i,[x,y,k]] of flock.entries())sheep(c,x*w,y*H,Math.min(w*.00112,H*.00183)*k,i,t);
 c.restore();
 const size=Math.min(.066*w,.076*h);
 caption(c,m,'title',{x:.5*w,y:top>0?.11*h:.195*h,w:.74*w,h:1.16*size,size},[{color:'#fffef3',weight:'600'}]);
}
