// Keep the valley floor anchored when a tall frame reveals more sky.
const ridge=(x)=>.822+.036*Math.exp(-(((x-.51)/.108)**2))-.034*Math.exp(-(((x-.79)/.14)**2))-.009*Math.cos(9*x);
export function woodBars(bands){
 return Array.from({length:46},(_,i)=>{
  const x=.168+.635*i/45;
  const lo=i*64/46,hi=(i+1)*64/46;
  let energy=0;
  for(let j=Math.floor(lo);j<Math.ceil(hi);j++){
   const amp=Math.max(0,Math.min(1,bands[j]||0));
   energy+=amp*amp*(Math.min(j+1,hi)-Math.max(j,lo));
  }
  return {x,y:ridge(x),height:.009+.222*Math.pow(energy/(hi-lo),.34)};
 });
}

function hills(g,w,h){
 const depth=Math.min(1,.47+.30*w/h);
 const ground=.82;
 let seed=4613;
 function rand(){seed=seed*16807%2147483647;return seed/2147483647;}
 function poly(color,...points){
  g.fillStyle=color;g.beginPath();
  for(const [x,y] of points)g.lineTo(x*w,(y>=ground?y:ground+(y-ground)*depth)*h);
  g.closePath();g.fill();
 }
 const sky=g.createLinearGradient(0,0,0,h*(ground-.26*depth));
 for(const [u,color] of [[0,'#b0d5d8'],[.48,'#f4efd8'],[.75,'#ffe5ad'],[1,'#a0c7be']])sky.addColorStop(u,color);
 g.fillStyle=sky;g.fillRect(0,0,w,h);
 poly('#ffffff28',[0,-.6],[.28,-.6],[0,.37]);
 poly('#fffce638',[.56,.39],[.89,.1],[1,.28],[1,.44]);
 poly('#80b2ba20',[.69,-.6],[1,-.6],[1,.29]);
 function peak(x,y,r,a,b,d){
  const p=[x,y],l=[x-r,y+.38],m=[x+r*.09,y+.12],n=[x+r*.39,y+.38],q=[x+r,y+.38];
  poly(a,l,p,q);poly(b,p,m,n,q);poly(d,l,m,n);
 }
 peak(.5,.29,.265,'#b7cebe','#ffe7af','#c7d8c5');
 peak(.43,.37,.235,'#b6caba','#ebd5a5','#8ab7af');
 peak(.76,.29,.32,'#eac489','#cca580','#e4b780');
 peak(.65,.39,.27,'#d7b180','#edcd99','#98b9ac');
 peak(.35,.355,.245,'#7a9c93','#eac486','#8bb4ac');
 peak(.21,.24,.235,'#537f90','#e4c084','#6b979a');
 peak(.126,.33,.293,'#456f84','#709da5','#487883');
 peak(.704,.441,.29,'#8baca5','#60798a','#87a3a2');
 peak(.98,.37,.29,'#655f78','#413f57','#4d5a74');
 const sun=g.createRadialGradient(w*.51,h*(ground-.28*depth),0,w*.51,h*(ground-.28*depth),w*.37);
 sun.addColorStop(0,'#fff4cd94');sun.addColorStop(1,'#fff5d300');
 g.fillStyle=sun;g.fillRect(0,0,w,h);
 function fir(x,y,a,r,left,right){
  r*=Math.min(1.48,Math.max(1,depth*1.77*h/w));
  const end=[x,y],top=[x,y-a];
  poly(left,top,[x-r*.68,y], [x+r*.68,y]);
  for(let j=0;j<3;j++){
   const base=y-a*(.57-.285*j),tip=[x,y-a*(1-.242*j)],side=r*(.56+.22*j);
   poly(right,tip,[x+side,base],[x,base-.045*a]);
   poly(left,tip,[x-side,base],[x,base-.045*a]);
  }
  poly('#0c2b3938',top,end,[x-r*.67,y]);
 }
 for(let j=0;j<4;j++){
  const colors=[['#7db7b2','#99c7bd'],['#518f91','#65a49f'],['#28666e','#35747b'],['#184653','#20545a']][j];
  const base=x=>.717+j*.038-(.28+j*.05)*Math.abs(x-.51)+.02*Math.sin(x*15+j);
  const line=Array.from({length:101},(_,i)=>[i/100,base(i/100)]);
  poly(colors[0],...line,[1,1],[0,1]);
  for(let x=-.02;x<1.03;x+=.006+j*.002+rand()*.009){
   const k=Math.abs(x-.51);
   if(k<.02+j*.044)continue;
   const a=(.038+k*.41)*(.39+rand()*.68);
   fir(x,base(x)+.018,a,a*(.10+rand()*.065),...colors);
  }
 }
 poly('#387c74',[0,.69],[.44,.78],[.56,.78],[1,.68],[1,1],[0,1]);
 const row=[[0,.73],[.13,.819],[.24,.86],[.33,.809],[.53,.892],[.645,.837],[.73,.893],[.84,.844],[1,.76]];
 const bottom=[[0,1],[.16,1],[.29,1],[.382,1],[.51,1],[.64,1],[.79,1],[.88,1],[1,1]];
 const colors=['#134556','#102138','#296061','#163a45','#ae8044','#564a38','#e9ad57','#996f3e','#49888a','#1f535e','#276573','#243b53','#307071','#493e46','#5b4949','#252443'];
 for(let i=0;i<8;i++){
  poly(colors[i*2+1],row[i],row[i+1],bottom[i+1],bottom[i]);
  poly(colors[2*i],row[i],row[i+1],bottom[i+(i%2)]);
 }
 for(const [x,y,a,r,l,b] of [
  [.009,.76,.386,.053,'#1e3548','#294958'],[.054,.771,.48,.05,'#0e293b','#21515a'],
  [.122,.809,.404,.047,'#355359','#a18850'],[.97,.69,.35,.044,'#213148','#314458'],
  [.844,.838,.426,.045,'#977d4d','#284953'],[.91,.768,.49,.056,'#244e53','#0e2e3e']]){
  poly('#233843',[x-.003,y-.08],[x+.003,y-.08],[x+.003,y+.025],[x-.003,y+.025]);
  fir(x,y,a,r,l,b);
 }
}
let plate;
export function woods(c,w,h,s,t,m,canvas,caption){
 if(!plate||plate.width!==w||plate.height!==h){
  plate=canvas(c,w,h);hills(plate.getContext('2d'),w,h);
 }
 c.drawImage(plate,0,0,w,h);
 c.save();
 // Slow translucent facets of sunlight pass behind the spectrum.
 for(let i=0;i<3;i++){
  const x=.53+.066*i+.037*Math.sin(.27*t+i);
  const sun=c.createLinearGradient(0,.35*h,0,.8*h);
  sun.addColorStop(0,'#fff2bf00');sun.addColorStop(.59,'#fff4ce');sun.addColorStop(1,'#fff7d200');
  c.fillStyle=sun;c.globalAlpha=.06+.08*(s.mid||0);
  c.beginPath();c.moveTo(w*x,h*.33);c.lineTo(w*(x+.032),h*.33);
  c.lineTo(w*(x-.094),h*.82);c.lineTo(w*(x-.18),h*.82);c.fill();
 }
 c.globalAlpha=1;
 const size=Math.min(w*.067,h*.109);
 caption(c,m,'title',{x:w*.5,y:h*.154,w:w*.86,h:size*1.2,size},[{color:'#193944',weight:'500'}]);
 const bars=woodBars(s.bands),width=w*.0083;
 c.lineCap='round';
 for(const {x,y,height} of bars){
  const k=Math.min(1,Math.max(0,(x-.35)*3.6));
  const hue='rgb('+Math.round(255-126*k)+',222,'+Math.round(126+129*k)+')';
  const px=w*x,py=h*y,top=py-h*height;
  const glow=c.createLinearGradient(0,py+width,0,top);
  glow.addColorStop(0,hue);glow.addColorStop(1,k>.5?'#edffff':'#fff6db');
  for(const [radius,opacity] of [[3,.085],[1.9,.17],[1,.97]]){
   c.strokeStyle=radius===1?glow:hue;c.globalAlpha=opacity;c.lineWidth=width*radius;
   c.beginPath();c.moveTo(px,py);c.lineTo(px,top);c.stroke();
  }
 }
 c.restore();
}
