// Photo 1. Offline renderer for Canvas2D. Time in seconds, audio at 60 Hz.
const clamp=x=>Math.min(1,Math.max(0,x));
const noise=n=>{const v=Math.sin(n*78.233+4.17)*43758.5453;return v-Math.floor(v)};
export function strike(data,t,previous=null){
  if(!data?.frames || !Number.isFinite(t))return null;
  const now=Math.floor(t*60+1e-6),offset=data.frameOffset||0;
  const bass=i=>{
    const block=i<offset?previous:data;
    if(!block)return 0;
    const k=i-(block.frameOffset||0);
    return k>=0&&k<block.n?block.frames[k*block.stride+65]||0:0;
  };
  // Require a new attack. Sustained bass, percussion in other bands and
  // seeking into a held note must not create repeated bolts.
  const attack=i=>i>=0&&(offset===0||previous||i>=offset+5)&&bass(i)>.42&&
    bass(i-1)<=.42&&bass(i)-bass(i-5)>.20;
  for(let i=now;i>=now-21;i--){
    if(!attack(i))continue;
    let isolated=true;
    for(let j=i-1;j>=i-24;j--)if(attack(j)){isolated=false;break}
    if(!isolated)continue;
    const age=(now-i)/60;
    const power=Math.max(bass(i),bass(Math.min(i+1,now)));
    return {id:i,x:.18+.64*noise(i),alpha:power*(Math.exp(-12*age)+.46*Math.exp(-1400*(age-.118)**2))};
  }
  return null;
}
function glow(c,x,y,r,color){
  const light=c.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,color);light.addColorStop(1,'rgba(124,163,255,0)');
  c.fillStyle=light;c.fillRect(x-r,y-r,2*r,2*r);
}
function flash(c,w,h,event){
  const {id,x,alpha}=event;
  c.save();c.globalAlpha=clamp(alpha);c.globalCompositeOperation='lighter';
  glow(c,x*w,h*.31,h*.46,'#655d87');
  let seed=id*19;
  function fork(px,py,dx,dy,width,depth){
    const n=depth?46:12;
    let ax=px,ay=py;
    c.beginPath();c.moveTo(ax,ay);
    const branches=[];
    for(let j=1;j<=n;j++){
      ax+=dx/n+(noise(++seed)-.5)*dy*.045;ay+=dy/n;
      c.lineTo(ax,ay);
      if(depth&&j<n*.68&&noise(++seed)<.135)
        branches.push([ax,ay,(noise(++seed)-.5)*dy*.56,dy*.32,width*.46,depth-1]);
    }
    for(const [size,a] of [[10,.08],[3,.32],[1,1]]){
      c.lineWidth=size*width;c.strokeStyle='rgba(228,232,255,'+a+')';c.stroke();
    }
    for(const b of branches)fork(...b);
    return ax;
  }
  const hit=fork(x*w,.31*h,(noise(id+8)-.5)*.12*w,.43*h,Math.min(w,h)*.0028,2);
  glow(c,hit,.74*h,h*.19,'#e5e1ff');
  c.restore();return hit;
}
const masks=new WeakMap();
function bank(c,image,i){
  if(!masks.has(image))masks.set(image,[]);
  const tiles=masks.get(image);
  if(tiles[i])return tiles[i];
  const w=448,h=224,tile=surface(c,w,h),g=tile.getContext('2d');
  const sw=image.width*(.43+.36*noise(42+i)),sh=image.height*(.48+.4*noise(71+i));
  g.drawImage(image,(image.width-sw)*noise(i+91),(image.height-sh)*noise(i+131),sw,sh,0,0,w,h);
  g.globalCompositeOperation='destination-in';
  for(const [x,y] of [[w,0],[0,h]]){
    const ramp=g.createLinearGradient(0,0,x,y);
    for(const stop of [0,.26,.74,1])ramp.addColorStop(stop,stop===0||stop===1?'#0000':'#000');
    g.fillStyle=ramp;g.fillRect(0,0,w,h);
  }
  // Carve a distinct wind-sheared silhouette into each cloud, once.
  const layer=g.getImageData(0,0,w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/w,v=y/h;
    const edge=.35*chop(4*u+i*9,5*v)+.16*chop(14*u,11*v+i*7)+.06*chop(37*u,34*v-i);
    const contour=1-((u-.5)*1.86)**2-((v-.48+.16*(u-.5))*2.15)**2;
    layer.data[4*(y*w+x)+3]*=clamp((contour+edge)*2.7);
  }
  g.putImageData(layer,0,0);
  tiles[i]=tile;
  return tile;
}
// Sample the wave field in world space. Project rows back to front so a
// breaking crest can actually hide the trough behind it.
const buffers=new WeakMap();
// Continuous, repeatable small-scale wavelets break up the crest creases.
const lattice=Float32Array.from({length:65536},(_,k)=>noise(k)*2-1);
function chop(x,y){
  const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;
  const row=(j&255)<<8,next=((j+1)&255)<<8,left=i&255,right=(i+1)&255;
  return (1-b)*((1-a)*lattice[row+left]+a*lattice[row+right])
    +b*((1-a)*lattice[next+left]+a*lattice[next+right]);
}
function surface(c,w,h){
  const tile=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):
    typeof document==='object'?document.createElement('canvas'):new c.canvas.constructor(w,h);
  tile.width=w;tile.height=h;
  return tile;
}
function ocean(c,w,h,t,hit,event,preview){
  const scale=Math.min(preview?720:1920,Math.round(w*c.getTransform().a),Math.ceil((preview?1000:1920)*w/h))/w;
  const W=Math.max(2,Math.round(w*scale)),H=Math.max(2,Math.round(h*.26*scale));
  let buf=buffers.get(c);
  if(!buf||buf.W!==W||buf.H!==H){
    const tile=surface(c,W,H),g=tile.getContext('2d');
    buf={tile,g,W,H,pixels:g.createImageData(W,H),last:new Int32Array(W)};
    buffers.set(c,buf);
  }
  const {tile,g,pixels,last}=buf,out=pixels.data;
  last.fill(0);
  const aspect=w/h,light=event?.alpha||0;
  const rows=Math.ceil(H*1.55);
  for(let j=0;j<=rows;j++){
    const u=j/rows*1.58,z=1.32/(u+.056);
    const base=u*H,amp=u*u*H*.158;
    for(let i=0;i<W;i++){
      const fx=i/W,x=(fx-.5)*aspect*z*1.53;
      const a=Math.sin(3.7*z+.94*x+2.55*t+.54*Math.sin(2*x-z+t*.73));
      const b=Math.sin(7.6*z-2.12*x+t*3.4);
      const rip=Math.sin(17*z+5*x+t*4.4)+.52*Math.sin(31*z-13*x+6*t);
      const fine=chop(x*28+t*1.2,z*62+t*6)+.6*chop(x*72-t,z*109+t*7);
      const swell=chop(x*2+t*.37,z*3+t*.79);
      const wave=.79*a+.32*b+.14*rip+.085*fine+.44*swell;
      const y=j===rows?H:Math.min(H,Math.max(0,Math.round(base-amp*wave)));
      const prev=last[i];last[i]=y;
      if(y<=prev)continue;
      const slope=.55+.39*Math.cos(3.7*z+.94*x+2.55*t)+.21*Math.cos(7.6*z-2.12*x+t*3.4);
      const breaker=clamp((wave+.29*fine+.09*rip-.62)*2.35);
      const wash=clamp(chop(x*7,z*18+t*3)+.28*fine)*clamp(wave+.12);
      const white=clamp(breaker+.36*wash)*clamp(u*2-.16);
      const glint=clamp(.89-slope*.88+.23*fine+.15*rip);
      const dx=(fx-hit/w+.045*u*rip)*aspect;
      const spec=light*glint*185/(1+dx*dx*145);
      const value=glint*47+white*129+spec+fine*6+14*(1-u);
      for(let row=prev;row<y;row++){
        const k=4*(row*W+i);
        out[k]=8+value;out[k+1]=32+value;out[k+2]=48+value;out[k+3]=255;
      }
    }
  }
  g.putImageData(pixels,0,0);
  c.drawImage(tile,0,.74*h,w,.26*h);
}
export function storm(c,w,h,t,signal,images,event){
  c.save();
  const horizon=.74*h;
  c.fillStyle='#213e54';c.fillRect(0,0,w,h);
  const sky=images['squall.webp']||images['thunder-sky.webp'];
  if(sky){
    const span=Math.max(w,horizon*sky.width/sky.height);
    c.drawImage(sky,(w-span)*.64,0,span,horizon);
  }
  // Twelve banks on different wind tracks. Wrap outside the visible area.
  for(let i=0;i<12 && images['thunder-cloud.webp'];i++){
    const span=w*(.54+noise(i+1)*.48),left=((noise(i+30)+t*(.003+i*.00031))%1)*(w+span)-span;
    c.globalAlpha=.10+noise(i)*.16;
    c.drawImage(bank(c,images['thunder-cloud.webp'],i),
      left,(-.22+.49*noise(i+9))*h,span,h*(.27+.18*noise(i+22)));
  }
  c.globalAlpha=1;
  const fog=c.createLinearGradient(0,.36*h,0,horizon);
  fog.addColorStop(0,'#5975a000');fog.addColorStop(1,'#54738b80');
  c.fillStyle=fog;c.fillRect(0,.36*h,w,horizon-.36*h);
  let hit=0;
  if(event){
    c.save();c.beginPath();c.rect(0,0,w,horizon);c.clip();
    hit=flash(c,w,h,event);c.restore();
  }

  ocean(c,w,h,t,hit,event,signal.previewPerformance);
  const bands=signal.bands||[],n=Math.min(64,bands.length),step=w*.82/Math.max(1,n);
  if(!n){c.restore();return;}
  for(const [width,a] of [[1.7,.14],[.86,.33],[.52,1]]){
    c.lineCap='round';c.lineWidth=step*width;c.globalAlpha=a;
    const tint=c.createLinearGradient(0,.49*h,0,horizon);
    tint.addColorStop(0,'#f5ffff');tint.addColorStop(1,'#8ddaff');
    c.strokeStyle=tint;c.beginPath();
    for(let i=0;i<n;i++){
      const x=w*.09+step*(i+.5),v=clamp(.52*bands[i]+.24*(bands[i-1]??bands[i])+.24*(bands[i+1]??bands[i]));
      c.moveTo(x,horizon-step*.4);c.lineTo(x,horizon-step*.4-h*.27*v);
    }
    c.stroke();
  }
  c.restore();
}
