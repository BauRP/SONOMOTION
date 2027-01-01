// All motion is sampled at absolute time so seeking and exports share the same gusts.
const trees=[
 [.158,1.02,.46,.70],[.83,1.02,.43,.67],[.013,1.09,.66,.8],
 [.982,1.1,.54,.79],[.068,1.055,.76,.98],[.928,1.07,.61,.96]
];
export function gust(t,i){
 const x=t-.61-trees[i][0]*.94;
 const cycle=Math.floor(x/8.8),u=(x-cycle*8.8)/(3.35+.48*Math.sin(cycle*2.36));
 if(u>=1)return 0;
 return Math.sin(Math.PI*u)**2*(.75+.4*Math.cos(cycle*3.1))*
        (.019+.009*Math.sin(8.8*u+i*.9)+.005*Math.sin(18*u+i));
}
function vapor(c,make){
 const img=make(c,512,160),g=img.getContext('2d');
 for(let i=0;i<49;i++){
  const x=256+Math.sin(73*i)*155,y=80+Math.sin(13*i)*30;
  const a=g.createRadialGradient(x,y,0,x,y,38+9*Math.sin(i));
  a.addColorStop(0,'#faf3db35');a.addColorStop(1,'#f5f6f000');
  g.fillStyle=a;g.fillRect(x-48,y-48,96,96);
 }
 return img;
}
let cache;
export function valleyBars(bands){
 return Array.from({length:51},(_,i)=>{
  const start=i*64/51,end=(i+1)*64/51;
  let power=0;
  for(let j=Math.floor(start);j<Math.ceil(end);j++){
   const level=Math.min(1,Math.max(0,bands[j]||0));
   power+=level*level*(Math.min(end,j+1)-Math.max(start,j));
  }
  const f=i/50;
  return {x:.136+.744*f,y:.745+.021*Math.sin(Math.PI*f),
          height:.009+.22*(power/(end-start))**.34*(.35+.65*Math.sin(Math.PI*f)**.47)};
 });
}
export function valley(c,w,h,s,t,m,images,make,caption){
 const bg=images?.['valley.webp'];
 if(bg){
  const k=Math.max(w/bg.width,h/bg.height);
  c.drawImage(bg,(w-bg.width*k)/2,(h-bg.height*k)/2,bg.width*k,bg.height*k);
 }else{
  const shade=c.createLinearGradient(0,0,0,h);
  shade.addColorStop(0,'#f5eadd');shade.addColorStop(1,'#16383b');
  c.fillStyle=shade;c.fillRect(0,0,w,h);
 }
 if(!cache)cache={fog:vapor(c,make)};
 c.save();
 for(let i=0;i<5;i++){
  c.globalAlpha=.19+.035*Math.sin(t*.41+i);
  c.drawImage(cache.fog,w*(-.43+i*.24+.17*Math.sin(t*.115+i*3)),h*(.402+i*.091+.024*Math.cos(t*.18+i)),w*.96,h*.245);
 }
 const tree=i=>{
  const [x,y,height,opacity]=trees[i],size=Math.min(height*h,w*1.04);
  c.save();c.globalAlpha=opacity;c.translate(w*x,h*y);c.rotate(gust(t,i));
  const atlas=images?.['valley-firs.webp'];
  const width=size*496/1024;
  if(atlas)c.drawImage(atlas,i%3*496,Math.floor(i/3)*1024,496,1024,-width/2,-size,width,size);
  c.restore();
 };
 tree(0);tree(1);
 const bars=valleyBars(s.bands);
 c.lineCap='round';
 for(const [scale,alpha,color] of [[3.3,.09,'#ffe1a2'],[1.9,.24,'#ffdb91'],[1,.98,'#fff2d2']]){
  c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=w*.0071*scale;c.beginPath();
  for(const {x,y,height} of bars){c.moveTo(x*w,y*h);c.lineTo(x*w,(y-height)*h);}
  c.stroke();
 }
 for(let i=2;i<6;i++)tree(i);
 c.globalAlpha=1;
 const size=Math.min(w*.065,h*.11);
 caption(c,m,'title',{x:w*.5,y:h*.159,w:w*.87,h:size*1.22,size},[{color:'#2d393b',weight:'500'}]);
 c.restore();
}
