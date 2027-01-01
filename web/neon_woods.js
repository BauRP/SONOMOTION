const pi=Math.PI;
const unit=x=>Math.min(1,Math.max(0,x||0));
function glow(c,x,y,rx,ry,rgb,alpha){
 c.save();c.translate(x,y);c.scale(rx,ry);
 const g=c.createRadialGradient(0,0,0,0,0,1);
 for(const [p,f] of [[0,1],[.22,.66],[.57,.18],[1,0]])g.addColorStop(p,'rgba('+rgb+','+alpha*f+')');
 c.globalCompositeOperation='screen';c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
// Contact patches, stems, radial gills and translucent caps have different light falloff.
function mushroom(c,x,y,size,lean,cyan,pulse,seed){
 const light=cyan?'25,244,255':'255,52,193',tip=cyan?'#baffff':'#ffe0fd',
 edge=cyan?'#0bc4e5':'#ef4eae',dark=cyan?'#08416c':'#802879';
 c.save();c.translate(x,y);c.scale(size,size);
 glow(c,0,0,2.6,.78,light,.54*pulse);
 glow(c,0,-.05,.62,.14,light,.65*pulse);c.rotate(lean);
 glow(c,.04,-1,2.1,1.85,light,.49*pulse);
 const stalk=c.createLinearGradient(-.17,0,.19,0);
 [dark,edge,tip,edge,dark].forEach((s,i)=>stalk.addColorStop(i/4,s));
 c.beginPath();c.moveTo(-.15,0);c.bezierCurveTo(-.035,-.28,-.24,-.68,-.13,-1);
 c.lineTo(.19,-1);c.bezierCurveTo(.05,-.62,.23,-.36,.14,0);c.fillStyle=stalk;c.fill();
 c.beginPath();c.ellipse(0,-.94,.78,.17,0,0,2*pi);c.fillStyle=dark;c.fill();
 for(let j=-9;j<=9;j++){
  c.beginPath();c.moveTo(j*.014,-.88);c.quadraticCurveTo(j*.048,-.82,j*.081,-.94);
  c.strokeStyle=tip;c.lineWidth=.017;c.stroke();
 }
 const cap=c.createRadialGradient(-.24,-1.33,.01,0,-1.1,.81);
 cap.addColorStop(0,tip);cap.addColorStop(.48,edge);cap.addColorStop(1,dark);
 c.beginPath();c.moveTo(-.8,-.92);c.bezierCurveTo(-.64,-1.72,.5,-1.84,.8,-.94);
 c.bezierCurveTo(.48,-1.04,-.32,-1.13,-.8,-.92);
 c.fillStyle=cap;c.fill();c.lineWidth=.035;c.strokeStyle=tip;c.stroke();
 c.fillStyle=tip;
 for(let j=0;j<12;j++){
  const dx=.57*Math.sin(j*7+seed);
  c.beginPath();c.arc(dx,-1.14-(.3-.74*dx*dx)*(.5+.48*Math.cos(j*4)),.012+.017*(j%4)/3,0,pi*2);c.fill();
 }
 glow(c,0,-1.1,1.18,.7,light,.46*pulse);
 c.restore();
}
export function groveBars(bands){
 return Array.from({length:64},(_,i)=>{
  const right=i>=32,f=(i%32)/31;
  const x=(right?.57:.18)+.325*f;
  const y=right?.77-.105*f+.024*Math.sin(f*pi):.675+.116*f+.013*Math.sin(2*f*pi);
  const envelope=Math.sin(pi*f)**.58;
  const level=unit(bands[i])*.8+.1*(unit(bands[i-1])+unit(bands[i+1]));
  return {x,y,height:.005+(.036+.207*envelope)*level,right};
 });
}
export function neonWoods(c,w,h,s,t,m,img,caption){
 const bg=img['grove.webp'],u=Math.min(w,h),bass=unit(s.bass);
 c.fillStyle='#061527';c.fillRect(0,0,w,h);
 if(bg){
  const scale=Math.max(w/bg.width,h/bg.height);
  c.drawImage(bg,(w-bg.width*scale)/2,(h-bg.height*scale)*.6,bg.width*scale,bg.height*scale);
 }
 glow(c,.5*w,.515*h,w*.196,h*.33,'40,220,255',.08+.31*bass);
 glow(c,.117*w,.54*h,.102*w,.32*h,"222,42,154",.15+.08*unit(s.mid));
 glow(c,.89*w,.62*h,.092*w,.31*h,"20,173,255",.15+.09*unit(s.high));
 const pink='255,68,206',blue='36,208,255';
 for(const [x,y,size,lean,cyan] of [[.065,.843,.05,.12,0],[.133,.94,.042,-.09,1],[.182,.875,.021,.26,1],
  [.139,.729,.043,-.26,0],[.26,.905,.019,-.11,0],[.875,.895,.042,.23,0],[.936,.82,.049,-.17,1],
  [.843,.916,.019,-.32,0],[.91,.704,.024,.19,1],[.72,.92,.016,.25,1]]){
  mushroom(c,x*w,y*h,u*size,lean,cyan,.89+.14*Math.sin(1.6*t+72*x)+.26*unit(s.bands[Math.floor(x*63)]),100*x);
 }
 c.save();c.lineCap='round';
 for(const b of groveBars(s.bands)){
  const x=b.x*w,y=b.y*h,top=y-h*b.height,rgb=b.right?blue:pink,d=w*.0057;
  const g=c.createLinearGradient(0,y,0,top);
  g.addColorStop(0,'rgba('+rgb+',.4)');g.addColorStop(.51,'rgb('+rgb+')');g.addColorStop(1,b.right?'#bcffff':'#ffcefc');
  c.beginPath();c.moveTo(x,y);c.lineTo(x,top);
  for(const k of [4.6,2.6,1.55]){
   c.lineWidth=d*k;c.strokeStyle='rgba('+rgb+','+(.28/k)+')';c.stroke();
  }
  c.lineWidth=d;c.strokeStyle=g;c.stroke();
  c.lineWidth=.3*d;c.strokeStyle='#ffffff87';c.stroke();
 }
 for(let i=0;i<39;i++){
  const x=.5+.47*Math.sin(i*123.7)+.016*Math.cos(i+t*.53),y=.63+.22*Math.cos(7*i+.24*t);
  const k=(.5+.5*Math.sin(i*24.1+t*1.54))**3;
  glow(c,x*w,y*h,.011*u,.011*u,x<.5?pink:blue,k*.72);
 }
 c.restore();
 const size=Math.min(.069*w,.103*h);
 caption(c,m,'title',{x:.5*w,y:.184*h,w:.82*w,h:1.18*size,size},[{color:'#ffcbfd',weight:'500'}]);
}
