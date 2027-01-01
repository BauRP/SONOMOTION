import {halo} from './glow_meadow.js';
const {sin,cos,PI}=Math;
// Each tier consumes its own range of bins. The ornaments are independent.
export function firBars(bands){
 const bars=[];
 for(const [row,count] of [6,12,18,28].entries()){
  for(let j=0;j<count;j++){
   const f=j/(count-1),x=(f-.5)*[.22,.45,.71,1][row];
   const root=[.349,.487,.647,.796][row];
   const y=root-(row===3?0:row===0?.03*f:.061*f);
   bars.push({x,y,height:.025+(row===0?.68:1)*(.059+.033*sin(PI*f))*(.36+.64*bands[bars.length])});
  }
 }
 return bars;
}
function glow(c,color,width){
 for(const k of [8,4,2,1,.45]){
  c.strokeStyle=k<1?'#fffddb':color;c.lineWidth=width*k;
  c.globalAlpha=k===1?.95:k<1?.55:.42/k;c.stroke();
 }
 c.globalAlpha=1;
}
export function spectrumFir(c,w,h,s,t,m,img,caption){
 const span=Math.min(.78*w,.73*h),H=Math.min(h,w*1.34),top=(h-H)*.5;
 const bg=c.createRadialGradient(.5*w,.46*h,0,.5*w,.46*h,.66*Math.max(w,h));
 bg.addColorStop(0,'#174737');bg.addColorStop(.47,'#0d313b');bg.addColorStop(1,'#071426');
 c.fillStyle=bg;c.fillRect(0,0,w,h);
 c.save();c.translate(w/2,top);c.lineCap='round';c.globalCompositeOperation='lighter';
 const gradient=c.createLinearGradient(-span*.5,0,span*.5,0);
 gradient.addColorStop(0,'#41becc');gradient.addColorStop(.53,'#70dc8b');gradient.addColorStop(1,'#ffa851');
 c.beginPath();
 for(const b of firBars(s.bands)){
  c.moveTo(span*b.x,H*b.y);c.lineTo(span*b.x,H*(b.y-b.height));
 }
 glow(c,gradient,.012*H);
 c.beginPath();
 for(let i=0;i<4;i++){
  const x=span*(i-1.5)*.044;c.moveTo(x,H*.838);c.lineTo(x,H*.913);
 }
 glow(c,'#ffb744',H*.013);
 c.save();c.scale(1,.105);halo(c,0,H*.935/.105,span*.32,'#ed9d32');c.restore();
 halo(c,0,H*.118,H*.092,'#ffb143');
 c.beginPath();
 for(let j=0;j<10;j++){
  const r=H*(j%2?.022:.05);
  c.lineTo(r*sin(j*PI/5),H*.118-r*cos(j*PI/5));
 }
 c.closePath();c.fillStyle='#ffdb66';c.fill();glow(c,'#ffbe52',.006*H);
 c.restore();
 const size=Math.min(w*.047,h*.038);
 caption(c,m,'title',{x:.5*w,y:.965*h,w:.72*w,h:size*1.15,size},[{color:'#f6da9b',weight:'500'}]);
}
