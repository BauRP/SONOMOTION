const sat=v=>Math.min(1,Math.max(0,v||0));
export function bambooBars(bands){
 return Array.from({length:64},(_,i)=>{
  const x=.025+.95*i/63;
  const envelope=.1+.9*Math.sin(2*Math.PI*x)**2;
  const a=.84*sat(bands[i])+.08*(sat(bands[i-1])+sat(bands[i+1]));
  return {x,height:.006+.244*envelope*a};
 });
}
// The wind passes from left to right. Each culm rotates around its own root.
export function lean(t,i){
 const phase=t-.17*i;
 return (.008*Math.sin(phase*1.36)+.005*Math.sin(phase*2.12+i))*(.55+.45*Math.cos(phase*.59));
}
function culm(c,x,y,h,r,angle,i,t){
 c.save();c.translate(x,y);c.rotate(angle+lean(t,i));
 const sign=i%2?-1:1;
 const g=c.createLinearGradient(-sign*r,0,sign*r,0);
 for(const [k,color] of [[0,'#06170e'],[.22,'#102917'],[.56,'#284323'],[.84,'#556939'],[.93,'#788448'],[1,'#344124']])g.addColorStop(k,color);
 const section=h*(.128+.037*Math.sin(i*14)**2);
 c.fillStyle=g;c.fillRect(-r,-h*1.23,2*r,h*1.23);
 for(let k=0;k<12;k++){
  const x=r*Math.sin(39*k);
  c.fillStyle=k%2?'#beef9812':'#041b0d29';c.fillRect(x,-h*1.23,r*.046,h*1.23);
 }
 for(let j=0;j*section<h*1.22;j++){
  const y=-section*(j+.53);
  c.fillStyle='#081e10';c.beginPath();c.ellipse(0,y,r*1.11,r*.22,.04,0,2*Math.PI);c.fill();
  c.fillStyle=g;c.beginPath();c.ellipse(0,y-r*.13,r*1.09,r*.17,.04,0,2*Math.PI);c.fill();
  c.strokeStyle='#b3c16c85';c.lineWidth=.073*r;c.beginPath();c.moveTo(-.76*r,y-r*.19);
  c.quadraticCurveTo(0,y-r*.06,.96*r,y-r*.19);c.stroke();
 }
 const shade=c.createLinearGradient(0,0,0,-h);
 shade.addColorStop(0,'#081407dc');shade.addColorStop(.35,'#08180e56');shade.addColorStop(.74,'#10261411');shade.addColorStop(1,'#031711a3');
 c.fillStyle=shade;c.fillRect(-r,-1.2*h,2*r,1.2*h);
 c.restore();
}
function shafts(c,w,h,t){
 c.save();c.globalCompositeOperation='screen';
 for(let i=0;i<9;i++){
  const x=.53*w,dx=w*(.52-.13*i+.76*lean(t,i)),dy=h*(.76+.22*Math.cos(i*4));
  const size=w*(.023+.035*Math.sin(i*4)**2);
  const light=c.createLinearGradient(x,0,x+dx,dy);
  light.addColorStop(0,'#fffbbb2e');light.addColorStop(.62,'#fff4a814');light.addColorStop(1,'#fff9b600');
  c.fillStyle=light;c.globalAlpha=.11;
  for(let k=1;k<=7;k++){
   const r=size*k/7;
   c.beginPath();c.moveTo(x-r*.25,0);c.lineTo(x+dx-r,dy);
   c.lineTo(x+dx+r,dy);c.lineTo(x+r*.25,0);c.fill();
  }
 }
 c.globalAlpha=1;
 for(let j=0;j<47;j++){
  const f=(Math.sin(13.94*j+t*.26)+1)*.5,x=w*(.27+.48*f),y=h*(.42+.32*Math.cos(t*.24+j*12));
  c.fillStyle='rgba(255,249,191,'+(.26+.25*Math.cos(j*3+t*2))+')';
  c.beginPath();c.arc(x,y,h*(.0007+.00135*f),0,Math.PI*2);c.fill();
 }
 c.restore();
}
export function bambooZen(c,w,h,s,t,m,img,caption){
 const bg=img['grove-path.webp'],span=Math.max(w,h*1.36),u=Math.min(w,h);
 c.fillStyle='#14200d';c.fillRect(0,0,w,h);
 if(bg)c.drawImage(bg,(w-span)*.52,0,span,h);
 for(const [i,[f,y,r,angle]] of [[.178,.716,.011,.115],[.78,.692,.012,-.079],
   [.122,.751,.016,.048],[.866,.748,.016,-.107],[.036,.806,.022,.072],[.965,.813,.026,-.04]].entries()){
  const x=f*w;
  c.save();c.translate(x,y*h);c.scale(r*u*4,u*.019);
  const shade=c.createRadialGradient(0,0,0,0,0,1);
  shade.addColorStop(0,'#020900ef');shade.addColorStop(1,'#02100000');
  c.fillStyle=shade;c.fillRect(-1,-1,2,2);c.restore();
  culm(c,x,y*h,h,u*r,angle*Math.min(1,w/h),i,t);
 }
 shafts(c,w,h,t);
 c.save();c.lineCap='round';
 const d=Math.min(w*.007,h*.013),root=h*.819;
 for(const b of bambooBars(s.bands)){
  const x=b.x*w,y=root-b.height*h;
  const g=c.createLinearGradient(0,root,0,y);
  g.addColorStop(0,'#d08d2d');g.addColorStop(.75,'#ffe396');g.addColorStop(1,'#fffad3');
  c.beginPath();c.moveTo(x,root);c.lineTo(x,y);
  for(const k of [6,3.1,1.85,1]){
   c.globalAlpha=k===1?1:.51/k;c.strokeStyle=k===1?g:'#ffc64f';c.lineWidth=k*d;c.stroke();
  }
 }
 c.restore();
 const size=Math.min(.072*w,.094*h);
 caption(c,m,'title',{x:w*.815,y:.211*h,w:w*.28,h:.31*h,size},
  [{align:'right',color:'#fffce9',weight:'700'}]);
}
