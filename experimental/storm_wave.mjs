// Photo 1. Stateless offline draft for Canvas2D. Time in seconds, audio at 60 Hz.
const clamp=x=>Math.min(1,Math.max(0,x));
const noise=n=>{const v=Math.sin(n*78.233+4.17)*43758.5453;return v-Math.floor(v)};
export function strike(data,t){
  if(!data?.frames || !Number.isFinite(t))return null;
  const now=Math.floor(t*60+1e-6),offset=data.frameOffset||0;
  const bass=i=>i<offset||i>=offset+data.n?0:data.frames[(i-offset)*data.stride+65]||0;
  // Require a new attack. Sustained bass, percussion in other bands and
  // seeking into a held note must not create repeated bolts.
  const attack=i=>i>=0&&(offset===0||i>=offset+5)&&bass(i)>.42&&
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
    const n=depth?28:10;
    let ax=px,ay=py;
    c.beginPath();c.moveTo(ax,ay);
    const branches=[];
    for(let j=1;j<=n;j++){
      ax+=dx/n+(noise(++seed)-.5)*dy*.085;ay+=dy/n;
      c.lineTo(ax,ay);
      if(depth&&j<n*.68&&noise(++seed)<.22)
        branches.push([ax,ay,(noise(++seed)-.5)*dy*.56,dy*.32,width*.46,depth-1]);
    }
    for(const [size,a] of [[10,.08],[3,.32],[1,1]]){
      c.lineWidth=size*width;c.strokeStyle='rgba(228,232,255,'+a+')';c.stroke();
    }
    for(const b of branches)fork(...b);
    return ax;
  }
  const hit=fork(x*w,.31*h,(noise(id+8)-.5)*.12*w,.43*h,h*.0033,2);
  glow(c,hit,.74*h,h*.19,'#e5e1ff');
  c.restore();return hit;
}
const masks=new WeakMap();
function bank(c,image){
  if(masks.has(image))return masks.get(image);
  const w=image.width,h=image.height;
  const tile=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):
    typeof document==='object'?document.createElement('canvas'):new c.canvas.constructor(w,h);
  tile.width=w;tile.height=h;
  const g=tile.getContext('2d');
  g.drawImage(image,0,0);
  g.globalCompositeOperation='destination-in';
  for(const [x,y] of [[w,0],[0,h]]){
    const ramp=g.createLinearGradient(0,0,x,y);
    for(const stop of [0,.26,.74,1])ramp.addColorStop(stop,stop===0||stop===1?'#0000':'#000');
    g.fillStyle=ramp;g.fillRect(0,0,w,h);
  }
  masks.set(image,tile);
  return tile;
}
export function storm(c,w,h,t,signal,images,event){
  c.save();
  const horizon=.74*h;
  c.fillStyle='#213e54';c.fillRect(0,0,w,h);
  c.drawImage(images['thunder-sky.webp'],0,0,w,horizon);
  // Twelve banks on different wind tracks. Wrap outside the visible area.
  for(let i=0;i<12;i++){
    const span=w*(.54+noise(i+1)*.48),left=((noise(i+30)+t*(.003+i*.00031))%1)*(w+span)-span;
    c.globalAlpha=.26+noise(i)*.22;
    c.drawImage(bank(c,images['thunder-cloud.webp']),left,(-.34+.41*noise(i+9))*h,span,h*(.58+.21*noise(i+22)));
  }
  c.globalAlpha=1;
  const fog=c.createLinearGradient(0,.36*h,0,horizon);
  fog.addColorStop(0,'#5975a000');fog.addColorStop(1,'#54738b');
  c.fillStyle=fog;c.fillRect(0,.36*h,w,horizon-.36*h);
  const hit=event?flash(c,w,h,event):0;
  c.fillStyle='#213e54';c.fillRect(0,horizon,w,h-horizon);
  // Perspective wave fronts with shorter cross-wind ripples and broken foam.
  for(let j=0;j<=15;j++){
    // Ordered by depth, including when the first row crosses the horizon.
    const u=(j+(t*.63)%1)/15;
    const y=horizon+h*.32*u*u,amp=h*.028*u*u;
    const row=j-Math.floor(t*.63);
    c.beginPath();
    const foam=[];
    for(let i=0;i<=220;i++){
      const x=i/220*w,k=x/h/(u+.24);
      const slope=Math.sin(k*6+row*1.65+t*.84)+.53*Math.sin(k*13-row+t*1.9)
        +.26*Math.sin(k*39+row*2.3-t*2.5)+.13*Math.sin(k*117+row-t*3);
      const py=y-amp*slope;
      c.lineTo(x,py);
      if(slope>.85)foam.push([x,py,slope]);
    }
    const sea=c.createLinearGradient(0,y-amp*1.6,0,y+amp+.5);
    sea.addColorStop(0,'#779baa');sea.addColorStop(.5,'#23485d');sea.addColorStop(1,'#102638');
    c.lineTo(w,h*1.25);c.lineTo(0,h*1.25);c.closePath();c.fillStyle=sea;c.fill();
    c.fillStyle='#dcf6ff';
    for(const [x,py,v] of foam){
      c.globalAlpha=clamp((v-.75)*u*2);
      c.fillRect(x,py,w/200,Math.max(.6,amp*.31*(v-.8)));
    }
    if(event){
      c.globalAlpha=event.alpha*(.28+.55*noise(row));
      const cx=hit+amp*(noise(row+11)-.5)*4;
      c.fillStyle='#dedfff';c.fillRect(cx-w*.04*noise(row),y,w*.07*noise(row+1),.002*h);
    }
    c.globalAlpha=1;
  }
  const n=Math.min(64,signal.bands.length),step=w*.82/n;
  for(const [width,a] of [[1.7,.14],[.86,.33],[.52,1]]){
    c.lineCap='round';c.lineWidth=step*width;c.globalAlpha=a;
    const tint=c.createLinearGradient(0,.49*h,0,horizon);
    tint.addColorStop(0,'#f5ffff');tint.addColorStop(1,'#8ddaff');
    c.strokeStyle=tint;c.beginPath();
    for(let i=0;i<n;i++){
      const x=w*.09+step*(i+.5),v=clamp(signal.bands[i]||0);
      c.moveTo(x,horizon-step*.4);c.lineTo(x,horizon-step*.4-h*.27*v);
    }
    c.stroke();
  }
  c.restore();
}
