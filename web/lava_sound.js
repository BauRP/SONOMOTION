// Local coordinates match the 960 x 540 caldera plate.
const clamp=x=>Math.max(0,Math.min(1,x));
const frac=x=>x-Math.floor(x);
const smooth=x=>x*x*(3-2*x);
function hash(x,y){
 let k=Math.imul(x,97481)^Math.imul(y,199999);
 k=Math.imul(k^(k>>>16),0x45d9f3b);
 return ((k^(k>>>16))>>>0)/4294967296;
}
function noise(x,y){
 const a=Math.floor(x),b=Math.floor(y),u=smooth(x-a),v=smooth(y-b);
 return (1-v)*((1-u)*hash(a,b)+u*hash(a+1,b))+v*((1-u)*hash(a,b+1)+u*hash(a+1,b+1));
}
function fbm(x,y){
 let out=0;
 for(let k=0;k<5;k++){
  out+=noise(x,y)*(.51/2**k);
  [x,y]=[1.61*x-1.27*y+6,1.27*x+1.61*y+13];
 }
 return out;
}
function ashTile(c,make,i){
 const n=160,tile=make(c,n,n),g=tile.getContext('2d'),pixels=g.createImageData(n,n);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x/n-.5,v=y/n-.5,k=4*(x+y*n);
  const field=fbm(x*.033+53*i,y*.033);
  const density=clamp((.29+field*.34-Math.hypot(u,v))*6);
  const light=6+35*field**2+Math.max(0,u)*31;
  pixels.data[k]=light;pixels.data[k+1]=light+.8;pixels.data[k+2]=light+5;
  pixels.data[k+3]=255*density*density*(.53+.47*field);
 }
 g.putImageData(pixels,0,0);
 return tile;
}
// Age, diameter and opacity start at zero. Overlapping emissions widen downstream.
export function plume(t,i,far){
 const age=frac(t/(far?6.9:7.65)+i/36);
 const seed=i+(far?50:0),k=far?.54:1;
 const dx=age*(109+43*Math.sin(seed*3.7))+18*Math.sin(9*age+seed)*age;
 return {
  x:(far?685:292)+k*dx,y:(far?262:221)-age*k*(317+23*Math.cos(seed*7)),
  width:k*(86*Math.sqrt(age)+age*296)*(.9+.18*Math.cos(seed*1.31)),
  alpha:smooth(clamp(age*10))*smooth(clamp((1-age)*4))*(far?.38:.72),
  angle:.7*Math.sin(i*1.3+age*4)
 };
}
// Map river cross sections to length along the current, including the two bends.
const channel=[[321,559,5],[333,669,21],[348,709,31],[359,664,53],[374,531,77],
 [392,478,60],[405,507,76],[429,566,82],[443,545,77],[456,493,90],
 [472,391,117],[490,308,119],[504,260,113],[521,219,117],[540,176,126]];
function riverMap(c,make,bg){
 const w=700,h=220,tile=make(c,w,h),g=tile.getContext('2d');
 g.drawImage(bg,180,640,1400,440,0,0,w,h);
 const pixels=g.getImageData(0,0,w,h),d=pixels.data;
 const cells=[];
 // Hermite interpolation avoids a visible kink where the flow changes direction.
 function sample(j,col,f){
  const a=channel[j-1],b=channel[j],prev=channel[Math.max(0,j-2)],next=channel[Math.min(channel.length-1,j+1)];
  const left=(b[col]-prev[col])/(b[0]-prev[0]);
  const right=(next[col]-a[col])/(next[0]-a[0]);
  return a[col]+(b[col]-a[col])*smooth(f)+f*(1-f)*(b[0]-a[0])*((1-f)*left-f*right);
 }
 let j=1,distance=0,previous=channel[0][1];
 for(let y=0;y<h;y++){
  while(channel[j][0]<y+320)j++;
  const y0=channel[j-1][0],y1=channel[j][0];
  const f=clamp((y+320-y0)/(y1-y0)),center=sample(j,1,f),r=sample(j,2,f);
  distance+=Math.hypot(1,center-previous)/(25+r*.59);
  previous=center;
  for(let x=0;x<w;x++){
   const p=(y*w+x)*4;
   const k=(x+90-center)/r;
   const mask=clamp((d[p]-d[p+2]-42)/113)*clamp((1.44-Math.abs(k))*3);
   d[p+3]=0;
   if(mask>0)cells.push(p,mask,k*5,distance+.27*noise(x*.057,y*.1));
  }
 }
 return {tile,g,pixels,cells:new Float32Array(cells)};
}
function flow(c,r,t,bass){
 const {cells:a,pixels,g,tile}=r,d=pixels.data;
 for(let i=0;i<a.length;i+=4){
  const p=a[i],u=a[i+2],v=a[i+3]-t*.81;
  const heat=noise(u*2.8,v*2)+.51*noise(u*9,v*6)+.19*noise(u*25,v*14);
  const molten=clamp((heat-.44)*1.42);
  d[p]=78+177*molten;d[p+1]=10+molten*molten*(175+49*bass);d[p+2]=molten**4*85;
  d[p+3]=a[i+1]*(119+58*Math.abs(molten-.5));
 }
 g.putImageData(pixels,0,0);c.drawImage(tile,90,320);
}
function flare(c,x,y,r,intensity){
 const a=c.createRadialGradient(x,y,0,x,y,r);
 a.addColorStop(0,'#fff6aa');a.addColorStop(.23,'#ff6b0b99');a.addColorStop(1,'#f3220000');
 c.globalAlpha=intensity;c.fillStyle=a;c.fillRect(x-r,y-r,2*r,2*r);
}
export function lavaBars(bands){
 return Array.from({length:56},(_,i)=>{
  const a=i*64/56,b=(i+1)*64/56;
  let e=0;
  for(let k=Math.floor(a);k<Math.ceil(b);k++)e+=clamp(bands[k]||0)**2*(Math.min(k+1,b)-Math.max(k,a));
  const u=i/55;
  return {x:.095+.81*u,y:.737+.011*Math.sin(u*Math.PI),height:.009+.225*(e/(b-a))**.34};
 });
}
let tiles;
const rivers=new WeakMap();
export function lava(c,w,h,s,t,m,images,make,caption){
 const bg=images?.['caldera.webp'],bass=clamp(s.bass||0);
 const W=Math.max(w,Math.min(1.44*w,1.78*h)),H=Math.min(h,W*.89);
 c.save();
 if(bg){
  if(H<h){
   c.save();c.translate((w-W)/2,h-H+1);c.scale(1,-1);
   c.drawImage(bg,0,0,bg.width,Math.min(300,(h-H)*bg.height/H),0,0,W,h-H+1);
   c.restore();
  }
  if(!rivers.has(bg))rivers.set(bg,riverMap(c,make,bg));
 }else{c.fillStyle='#141820';c.fillRect(0,0,w,h);}
 c.save();c.translate((w-W)/2,h-H);c.scale(W/960,H/540);
 if(bg){c.drawImage(bg,0,0,960,540);flow(c,rivers.get(bg),t,bass);}
 if(!tiles)tiles=Array.from({length:6},(_,i)=>ashTile(c,make,i));
 for(const far of [true,false]){
  const list=Array.from({length:36},(_,i)=>({...plume(t,i,far),i})).sort((a,b)=>a.y-b.y);
  for(const {x,y,width,alpha,angle,i} of list){
   if(width<.2||y+width<0)continue;
   c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha=alpha;
   c.drawImage(tiles[i%6],-width/2,-width/2,width,width);c.restore();
  }
  const x=far?685:292,y=far?261:220,k=far?.52:1;
  c.globalCompositeOperation='screen';
  flare(c,x,y,95*k,.49+.22*bass+.06*Math.sin(8*t));
  flare(c,x+6*k,y-34*k,61*k,.25+.18*bass);
  for(let i=0;i<56;i++){
   const a=frac(t*(.41+.53*hash(i,9))+hash(i,15)),speed=54+hash(i,3)*110;
   c.globalAlpha=Math.sin(Math.PI*a)*(.54+.4*bass);
   c.fillStyle=i%3?'#ff7628':'#ffdea7';
   c.fillRect(x+(hash(i,6)-.5)*k*(24+94*a),y-k*speed*a*(1-.48*a),k*(1+hash(i,2)),k*2.3);
  }
  c.globalAlpha=1;c.globalCompositeOperation='source-over';
 }
 c.restore();
 const bars=lavaBars(s.bands);
 const floor=1-H/h*.256;
 c.lineCap='round';
 const fire=c.createLinearGradient(0,floor*h,0,(floor-.18)*h);
 fire.addColorStop(0,'#b43023');fire.addColorStop(.45,'#ff6c37');fire.addColorStop(1,'#ffd890');
 for(const [r,alpha] of [[4,.04],[3,.06],[2,.09],[1.5,.13],[1,1]]){
  c.strokeStyle=r===1?fire:'#fe4217';c.globalAlpha=alpha;c.lineWidth=w*.0069*r;c.beginPath();
  for(const b of bars){
   const y=(floor+b.y-.748)*h;
   c.moveTo(b.x*w,y);c.lineTo(b.x*w,y-b.height*h);
  }
  c.stroke();
 }
 const size=Math.min(w*.065,h*.108);
 c.shadowColor='#290e05';c.shadowBlur=size*.16;
 caption(c,m,'title',{x:w*.5,y:h*.16,w:w*.84,h:size*1.18,size},[{color:'#ff946b',weight:'500'}]);
 c.restore();
}
