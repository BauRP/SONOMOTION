// Floral illustration in a 560 by 306 design space. Only the stem and its
// attached petals catch the breeze. Spectrum roots never follow the wind.
const pi=Math.PI;
export function breeze(t,delay=0){
 const time=t-.7-delay,cycle=Math.floor(time/9.4);
 const f=(time-cycle*9.4)/(3.7+.43*Math.cos(cycle*2.2));
 if(f>=1)return 0;
 return Math.sin(pi*f)**2*(.72*Math.sin(2*pi*f)+.28*Math.sin(4*pi*f))*(.9+.1*Math.cos(cycle*3));
}
export function floralBars(bands){
 return Array.from({length:54},(_,i)=>{
  const left=i<25,u=left?i/24:(i-25)/28;
  const x=left?67+186*u:277+220*u;
  const y=left?238-44*(.5-.5*Math.cos(pi*Math.min(1,1.18*u)))+5*Math.cos(3*pi*u+.9):
   229-25*Math.sin(pi*u)-7*Math.sin(2*pi*u);
  const lo=i*64/54,hi=(i+1)*64/54;
  let energy=0;
  for(let j=Math.floor(lo);j<Math.ceil(hi);j++){
   const a=Math.min(1,Math.max(0,bands[j]||0));
   energy+=a*a*(Math.min(j+1,hi)-Math.max(j,lo));
  }
  const taper=.08+.92*Math.sin(pi*u)**.72;
  // The sloping stem above the right bank and the two small leaves on the
  // left define a clearance envelope, including the rounded ends of the bars.
  const limit=left?Math.max(7,62-Math.max(0,x-184)*1.48):
    Math.min(46,6+(x-277)*.26,25+Math.abs(x-389)*.25,9+(497-x)*.72);
  return {x,y,height:3+Math.min(limit,58*taper)*(energy/(hi-lo))**.35};
 });
}

export function flora(c,w,h,s,t,m,caption){
 c.save();
 const sky=c.createRadialGradient(w*.48,h*.52,0,w*.45,h*.48,Math.max(w,h)*.75);
 sky.addColorStop(0,'#23394e');sky.addColorStop(1,'#0c1c30');
 c.fillStyle=sky;c.fillRect(0,0,w,h);
 const sy=Math.min(h/306,w/372),sx=w/560,offset=h-306*sy;
 c.translate(0,offset);c.scale(sx,sy);
 function path(x,y,curves,color,width=1,fill=null){
  c.beginPath();c.moveTo(x,y);
  for(const a of curves)c.bezierCurveTo(...a);
  if(fill){c.fillStyle=fill;c.fill();}
  if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke();}
 }
 function grad(x,y,a,b,...colors){
  const g=c.createLinearGradient(x,y,a,b);
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
  return g;
 }
 function dot(x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,2*pi);c.fillStyle=color;c.fill();
 }
 function leaf(x,y,dx,dy,r,color,vein){
  c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));
  const l=Math.hypot(dx,dy);
  path(0,0,[[.29*l,-r*1.35,.6*l,-r,l,0],[.6*l,r*.34,.34*l,r*1.2,0,0]],vein,.8,color);
  path(0,0,[[.4*l,-r*.28,.6*l,-r*.32,l,0]],vein,.85);
  for(let i=1;i<6;i++){
   const u=i/7,b=r*Math.sin(u*pi);
   path(l*u,-.19*b,[[l*(u+.1),-.24*b,l*(u+.13),-.59*b,l*(u+.17),-.62*b]],vein,.52);
  }
  c.restore();
 }
 // Marbled borders. Continue the upper paint beyond the portrait crop.
 const gold="#e3a696",rose="#d38683",dim="#a6767c";
 const top=-offset/sy-8;
 if(top<-20){
  leaf(313,36,65,top*.69,30,'#384d61','#907983');
  path(270,66,[[161,top*.67,411,top*.55,283,top]],rose,1.6);
  leaf(272,top*.48,-68,top*.33,27,'#462f47','#bc7778');
  leaf(404,25,98,top*.56,39,'#bf6668','#ec978b');
  dot(153,top*.74,6,rose);dot(138,top*.69,2.5,gold);
 }
 path(297,82,[[207,84,222,16,148,top],[240,top,267,top,317,top],[273,30,243,28,297,82]],'#cc87856b',1,'#68455b');
 path(160,top,[[184,68,240,10,293,85]],'#f1b3a8',1.1);
 path(195,top,[[234,78,244,27,310,93]],'#b2747b',2);
 path(385,89,[[358,24,419,25,397,top],[474,top,516,top,568,top],[570,16,570,80,565,92],[491,87,508,154,437,139]],'#fa9289',1,grad(382,112,550,0,'#623c58','#dc6263','#ffbb9d'));
 path(418,94,[[493,41,385,57,470,top],[493,top,520,top,564,top],[557,34,482,24,484,81]],'#fcb498',1,'#ffbc9d80');
 path(-6,182,[[70,180,20,292,132,240],[199,208,222,243,204,314], [139,316,67,318,-6,313]],'#ffb29c',1.4,grad(0,264,216,300,'#fa967d','#e5716a','#874353'));
 path(-7,198,[[76,222,36,294,150,241],[190,220,199,267,178,316]],'#ffc3a3',3);
 path(-5,270,[[45,220,69,346,136,271],[163,241,185,267,168,315]],'#a84555',2);
 path(47,313,[[78,270,130,313,160,239]],'#ffb099',2);
 path(412,315,[[439,252,486,306,500,244],[508,213,534,196,568,210],[566,269,568,290,566,315]],'#c26772',1,grad(438,295,552,212,'#bf5965','#713950'));
 path(440,309,[[469,272,497,305,511,258],[525,216,546,226,565,235]],'#e4877a',2);
 path(470,306,[[507,289,516,243,565,247]],'#c86a6b',1.5);
 path(210,319,[[226,229,263,215,296,188],[335,155,374,174,405,75]],gold,2.3);
 path(215,309,[[232,240,290,209,339,217],[397,221,446,273,487,240]],gold,1.5);
 path(248,257,[[320,184,423,281,483,272]],dim,1.1);
 path(214,114,[[245,145,213,160,231,168]],rose,1.4);
 path(295,189,[[347,132,325,90,263,76]],gold,1.4);
 path(281,201,[[314,160,294,151,296,139]],dim,1.5);
 path(488,194,[[509,166,514,135,567,122]],gold,1.5);
 path(487,194,[[516,189,524,165,564,170]],rose,1.6);
 path(-3,134,[[58,137,28,216,68,227]],gold,1.4);
 path(1,156,[[47,162,43,178,49,202]],dim,1.4);
 leaf(295,166,-17,-83,21,'#775966',gold);
 leaf(283,53,23,-72,19,'#406071','#b3ada1');
 leaf(222,147,-34,-48,15,'#2d3042',rose);
 leaf(230,165,11,-47,10,'#233143',dim);
 leaf(312,222,61,40,24,'#524557',dim);
 leaf(234,285,111,-14,21,'#c36b64','#f7a489');
 leaf(510,165,46,-65,19,'#243649','#aea8a5');
 leaf(420,260,41,27,14,'#3a4c57','#60848e');
 leaf(394,250,9,38,10,'#f9b199',gold);
 leaf(272,180,-6,-27,6,'#ef9983',rose);
 for(const [x,y,r,col] of [[64,170,10,'#d96368'],[263,138,3,'#ffc6b4'],[453,162,8,'#af4c5a'],[299,42,3,rose]])dot(x,y,r,col);
 // All petals share one receptacle. Each has its own hinge and phase delay.
 const sway=breeze(t),x=350+9*sway,y=148+3*sway;
 path(289,194,[[310,174,337,172,x,y]],gold,2);
 c.save();c.translate(x,y);c.rotate(sway*.083);
 for(let i=0;i<7;i++){
  const a=-.87+.115*i,len=163+20*Math.sin(i*2.7);
  const xx=len*Math.cos(a),yy=len*Math.sin(a);
  path(0,0,[[39,-12,xx*.9,yy*.61,xx,yy]],'#94404d',1.2);
  dot(xx,yy,2.4,'#ffe2be');
 }
 const petals=[
  [-.39,109,16,'#b76c78','#ecaba4'],[.15,122,24,'#a93549','#ee7262'],
  [.47,129,24,'#d85455','#ffbc9e'],[1.11,128,33,'#d95751','#ffc9a6'],
  [.79,95,19,'#622e47','#b95861'],[-.08,114,22,'#d94f51','#ffc5a7'],
  [.26,88,17,'#922f43','#ff8370'],[1.32,95,23,'#ac3548','#f88c76'],
  [1.45,93,19,'#b54249','#ffb097']
 ];
 for(const [i,[angle,l,r,base,tip]] of petals.entries()){
  c.save();c.rotate(angle+.072*breeze(t,i*.08));
  path(0,0,[[-r*.22,-l*.5,-r*1.57,-l*.77,-r*.32,-l],
    [r*.56,-l*1.11,r*1.47,-l*.78,r*.88,-l*.58],[r*.24,-l*.38,r*.12,-l*.17,0,0]],
    '#ffc2a3bc',.92,grad(0,0,r*.38,-l,base,base,tip));
  path(0,0,[[r*.03,-l*.36,r*.68,-l*.73,-r*.32,-l]],'#ffe1bf83',1);
  path(0,0,[[-r*.08,-l*.46,-r*.45,-l*.76,-r*.32,-l]],'#ffd4b555',.8);
  c.restore();
 }
 c.restore();
 const bars=floralBars(s.bands);
 c.lineCap='round';
 for(const b of bars){
  const y=b.y-b.height;
  c.strokeStyle='#ff967927';c.lineWidth=7.1;c.beginPath();c.moveTo(b.x,b.y);c.lineTo(b.x,y);c.stroke();
  c.strokeStyle=grad(0,b.y,0,y,'#a2505d','#f59383','#ffdfc3');c.lineWidth=4.4;c.stroke();
 }
 c.restore();
 const size=Math.min(.061*w,.111*h);
 for(const [i,key] of ['artist','track'].entries()){
  caption(c,m,key,{x:w*.22,y:offset*.4+sy*72+i*size*1.05,w:w*.305,h:size*1.2,size},
   [{color:'#ffb8aa',weight:'600',align:'left'}]);
 }
}
