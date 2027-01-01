const clamp=v=>Math.max(0,Math.min(v||0,1));
export function canyonBars(bands,aspect=16/9){
 const gap=.045+.128*clamp((16/9-aspect)/1.22);
 return Array.from({length:64},(_,i)=>{
  const right=i>=32,u=right?(i-32)/31:(31-i)/31;
  const x=.5+(right?1:-1)*(gap+(.402-gap)*u);
  const y=.786-.107*u**1.66+(right?.012:-.011)+.009*Math.sin(7*u+(right?.8:0));
  const level=.82*clamp(bands[i])+.09*(clamp(bands[i-1])+clamp(bands[i+1]));
  const edge=.1+.9*Math.min(1,4*u,4*(1-u));
  return {x,y,height:.004+edge*level*.255,right,level};
 });
}
function pool(c,x,y,rx,ry,rgb,power){
 c.save();c.translate(x,y);c.scale(rx,ry);
 const gradient=c.createRadialGradient(0,0,0,0,0,1);
 gradient.addColorStop(0,'rgba('+rgb+','+power+')');
 gradient.addColorStop(.4,'rgba('+rgb+','+power*.37+')');
 gradient.addColorStop(1,'rgba('+rgb+',0)');
 c.fillStyle=gradient;c.fillRect(-1,-1,2,2);c.restore();
}
export function neonCanyon(c,w,h,s,t,m,img,caption){
 const plate=img['canyon.webp'],u=Math.min(w,h);
 c.fillStyle='#211b34';c.fillRect(0,0,w,h);
 if(plate){
  const scale=Math.max(w/plate.width,h/plate.height);
  c.drawImage(plate,(w-plate.width*scale)*.5,(h-plate.height*scale)*.6,plate.width*scale,plate.height*scale);
 }
 c.save();c.globalCompositeOperation='screen';
 for(let i=0;i<78;i++){
  const x=(.5+.49*Math.cos(i*67.84)),y=.014+.31*(.5+.5*Math.sin(i*119.3));
  if(y>.104+.5*Math.min(x,1-x))continue;
  const a=.5+.46*Math.cos(1.1*t+i*.86);
  pool(c,x*w,y*h,u*.004,u*.004,'195,224,255',a);
 }
 // Project glints in source coordinates, so they stay on the river through crops.
 if(plate){
  const scale=Math.max(w/plate.width,h/plate.height);
  const points=[[880,598],[790,611],[881,635],[742,670],[853,710],[723,772],[1027,866],[946,912]];
  for(let i=0;i<points.length;i++){
   const [x,y]=points[i],k=.5+.5*Math.cos(t*2.8-i*1.6);
   pool(c,(x-plate.width*.5)*scale+w*.5,(y-plate.height*.6)*scale+h*.6,
    scale*(19+i*3),scale*(3+i),i<5?'36,217,255':'255,82,206',k*(.2+.36*clamp(s.bands[i*8])));
  }
 }
 const d=Math.min(.0061*w,.011*h);
 c.lineCap='round';
 for(const {x,y,height,right,level} of canyonBars(s.bands,w/h)){
  const rgb=right?'255,42,196':'8,214,255',px=x*w,py=y*h,top=py-height*h;
  pool(c,px,py,w*.037,h*(.023+.05*level),rgb,.039+.115*level);
  c.beginPath();c.moveTo(px,py);c.lineTo(px,top);
  for(const k of [5,3,1.85]){
   c.lineWidth=k*d;c.strokeStyle='rgba('+rgb+','+.32/k+')';c.stroke();
  }
  const g=c.createLinearGradient(px,py,px,top);
  g.addColorStop(0,'rgba('+rgb+',.65)');g.addColorStop(.7,'rgb('+rgb+')');
  g.addColorStop(1,right?'#ffbbfb':'#b3ffff');
  c.lineWidth=d;c.strokeStyle=g;c.stroke();
  c.lineWidth=d*.34;c.strokeStyle='#fffcff91';c.stroke();
 }
 c.restore();
 const size=Math.min(w*.068,h*.106);
 caption(c,m,'title',{x:w*.5,y:h*.17,w:w*.82,h:1.18*size,size},[{color:'#ffcff7',weight:'500'}]);
}
