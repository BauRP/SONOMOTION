// Screen7000. Cached, live perforated typography; all motion is absolute-time.
const C=x=>Math.max(0,Math.min(1,Number(x)||0)),TAU=Math.PI*2;
export const BEAM_TITLE_COLORS=Object.freeze(['#f7f7f7','#f3f4f5','#fafafa','#f4f4f4','#f9f9f8','#f5f5f5','#fcfcfb','#f6f6f5','#f8f8f8','#f1f2f2','#fdfdfd','#f4f5f5']);
export function beamTitleLayout(w,h){const u=Math.min(w,h),ground=h*.596,tw=w*(w/h>1.3?.52:w/h> .9?.69:.83),th=Math.min(h*.179,tw*.29);return {w,h,u,ground,title:{x:w*.5,y:ground-th*.5,w:tw,h:th,size:th},artist:{x:w*.5,y:h*.165,w:Math.min(w*.57,h*1.1),h:h*.105,size:Math.min(u*.09,h*.085),safeInk:true}};}
export function beamTitleSpectrum(s){return Array.from({length:64},(_,i)=>{const v=C((C(s.bands?.[i])-.014)/.986),f=i/63,g=f<.22?1.35:f<.65?2.65:3.9;return (1-Math.exp(-g*Math.pow(v,.78)))/(1-Math.exp(-g));});}
export function beamTitleLight(s,t){const a=C(Math.max((s.onset||0)*1.2,(s.beat||0)*.92,(s.bass||0)*.88,(s.mid||0)*.66,(s.high||0)*.65)),p=Math.max(0,t)*1.7,k=Math.floor(p),f=p-k;return {strength:Math.pow(a,1.2),variant:k%12,next:(k+1)%12,mix:f*f*(3-2*f)};}
export function beamTitlePose(x,t,mid=0){x=C(x);return {scale:1-.17*(2*x-1)**2,rise:Math.sin(x*TAU*1.25-t*4.4)*(.012+.026*C(mid))};}
export function beamTitleColor(a,b,f){return '#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-f)+parseInt(b.slice(i,i+2),16)*f).toString(16).padStart(2,'0')).join('');}
// A bounded absolute-time lighting plan. The tenth candidate is a continuous
// cutoff, so exchanging equally bright emitters cannot cause a hard pop.
export function beamTitleEmitters(points,s,t,opacity=1){
 const light=beamTitleLight(s,t),power=light.strength*C(opacity);
 const candidates=points.map((v,i)=>{
  const centre=1-.56*Math.pow(Math.abs(2*v.x-1),1.5);
  const cell=Math.floor(v.x*11);
  const phase=TAU*Math.sin(71.93*cell+4*v.y)+t*(4.4+2.7*Math.cos(cell*13.4));
  const pulse=Math.pow(.5+.5*Math.cos(phase),2.5);
  const band=C(s.bands?.[Math.min(63,Math.floor(v.x*64))]);
  return {...v,i,power:power*centre*(.16+.84*pulse)*(.36+.64*band),
    angle:(v.x-.5)*1.25+.095*Math.sin(t*2.1+v.y*3.8)};
 }).sort((a,b)=>b.power-a.power||a.i-b.i);
 const cutoff=candidates[9]?.power||0;
 return candidates.slice(0,9).map(v=>({...v,power:C((v.power-cutoff)*1.85)})).filter(v=>v.power>0);
}
export function beamTitleFloorProjection(l,v){
 const depth=l.h-l.ground,elevation=C((l.ground-v.y)/Math.max(1,l.title.h)),angle=Math.max(-.8,Math.min(.8,v.angle));
 const x=v.x+Math.tan(angle)*l.u*.045*elevation;
 return {x,y:l.ground+depth*.012,angle,width:l.u*(.31+.30*elevation),length:depth*(.48+.50*elevation),
  poolX:x+Math.tan(angle)*depth*.21,poolY:l.ground+depth*(.075+.095*elevation),poolRadius:l.u*(.12+.12*elevation)};
}
// Preserve measured peak heights while removing the sharp polygonal joints.
// Both ends return to the horizon; the editable title determines the actual gap.
export function beamTitleEnvelope(a){
 const weights=[1,.82,.50,.23,.075];
 return Array.from({length:64},(_,i)=>{
  let v=0;for(let j=Math.max(0,i-4);j<=Math.min(63,i+4);j++)v=Math.max(v,C(a[j])*weights[Math.abs(j-i)]);
  return v;
 });
}
// A physical square in the displayed title, even for short words and narrow layouts.
export function beamTitleCellPlan(w,h,displayAspect){
 const stretch=Math.max(.5,Math.min(40,(w/h)/Math.max(.1,displayAspect)));
 return {stepX:18*stretch,stepY:17,halfX:4.2*stretch,halfY:4.2,rimX:5.4*stretch,rimY:5.4};
}
export function beamTitleSpectrumPaths(l,s,span=null){
 const a=beamTitleEnvelope(beamTitleSpectrum(s)),{w,h,ground}=l;
 const left=span?Math.max(0,Math.min(w,span.left)):w*.5,right=span?Math.max(0,Math.min(w,span.right)):w*.5;
 return [-1,1].map(side=>{
  const start=side<0?left:right,end=side<0?0:w,range=Math.abs(end-start);
  if(range<.5)return {points:[],segments:[]};
  const points=[[start,ground]];
  for(let i=0;i<64;i++){
   const k=63-i,amp=C(a[k]*.92+(a[Math.max(0,k-1)]+a[Math.min(63,k+1)])*.04);
   points.push([start+(end-start)*(i+1)/65,ground-amp*h*.39]);
  }
  points.push([end,ground]);
  // Monotone piecewise cubic in index space: no overshoot at quiet bins or peaks.
  const d=points.slice(1).map((p,i)=>p[1]-points[i][1]);
  const slopes=points.map((_,i)=>i===0||i===points.length-1?0:d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]));
  const segments=points.slice(1).map((p,i)=>{const a=points[i],dx=(p[0]-a[0])/3;return [a[0]+dx,a[1]+slopes[i]/3,p[0]-dx,p[1]-slopes[i+1]/3,p[0],p[1]];});
  return {points,segments};
 });
}
export function beamTitleRayGeometry(l,v){
 const centre=1-Math.abs(2*v.mx-1),height=C(1-v.my);
 return {width:l.u*(.29+.22*centre),height:l.u*(.32+.20*centre+.08*height)};
}
export function beamTitleContactShadow(l,span){
 if(!span)return null;
 const lift=Math.max(0,l.ground-span.base),alpha=.64*Math.exp(-lift/Math.max(1,l.u*.08))*C(span.opacity);
 return {x:span.left,y:l.ground+l.u*.002,width:span.width,height:l.u*(.038+.07*C(lift/(l.u*.2))),alpha};
}
const W=960,H=240;
export function createBeamTitleGlyphCache({stageCanvas,fontEpoch}){
 const cache=new Map(),ids=new WeakMap();let serial=0;
 function layer(c,w=W,h=H){return stageCanvas(c,w,h);}
 function textureId(im){if(!im)return 0;if(!ids.has(im))ids.set(im,++serial);return ids.get(im);}
 function glyphs(c,value,font,texture,maxAspect){
  const key=JSON.stringify([value,font,fontEpoch(),textureId(texture),maxAspect]);if(cache.has(key)){const hit=cache.get(key);cache.delete(key);cache.set(key,hit);return hit;}
  const raw=layer(c,1200,320),r=raw.getContext('2d'),label=value.replace(/\s+/gu,' ').trim();
  r.font='700 248px '+font;r.textAlign='left';r.textBaseline='alphabetic';
  const total=r.measureText(label).width,sx=Math.min(1,1100/Math.max(1,total)),x=(1200-total*sx)/2/sx;
  r.save();r.scale(sx,1);r.fillStyle='#fff';r.fillText(label,x,268);r.restore();
  const p=r.getImageData(0,0,1200,320).data;let x0=1200,y0=320,x1=-1,y1=-1;
  for(let y=0;y<320;y++)for(let x=0;x<1200;x++)if(p[(y*1200+x)*4+3]>40){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  if(x1<x0)return null;const iw=x1-x0+1,ih=y1-y0+1,ratio=iw/ih;
  const mask=layer(c),g=mask.getContext('2d');g.drawImage(raw,x0,y0,iw,ih,10,8,W-20,H-16);const ink=g.getImageData(0,0,W,H).data;
  const holes=layer(c),hg=holes.getContext('2d'),rim=layer(c),rg=rim.getContext('2d'),points=[];
  const solid=(x,y)=>ink[(y*W+x)*4+3]>220;
  hg.fillStyle='#fff';
  const cell=beamTitleCellPlan(W,H,Math.min(maxAspect,ratio*1.22));
  // Check every pixel of the actual opening, not just a handful of samples.
  const fullySolid=(x,y)=>{for(let yy=Math.floor(y-cell.rimY);yy<=Math.ceil(y+cell.rimY);yy++)for(let xx=Math.floor(x-cell.rimX);xx<=Math.ceil(x+cell.rimX);xx++)if(!solid(xx,yy))return false;return true;};
  for(let y=15;y<H-12;y+=cell.stepY)for(let x=10+cell.rimX+(Math.floor(y/cell.stepY)%2)*cell.stepX/3;x<W-10-cell.rimX;x+=cell.stepX){
   if(!fullySolid(x,y))continue;hg.fillRect(x-cell.halfX,y-cell.halfY,2*cell.halfX,2*cell.halfY);
   rg.fillStyle='#a5a8aa';rg.fillRect(x-cell.rimX,y-cell.rimY,2*cell.rimX,2*cell.rimY);
   rg.fillStyle='#4c4f52';rg.fillRect(x-cell.rimX,y+cell.halfY,2*cell.rimX,cell.rimY-cell.halfY);
   points.push({x:x/W,y:y/H});
  }
  hg.globalCompositeOperation='destination-in';hg.drawImage(mask,0,0);hg.globalCompositeOperation='source-over';
  const front=layer(c),fg=front.getContext('2d'),gr=fg.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#9a9da0');gr.addColorStop(.18,'#43464a');gr.addColorStop(.64,'#303337');gr.addColorStop(1,'#85888a');fg.fillStyle=gr;fg.fillRect(0,0,W,H);
  if(texture){fg.globalAlpha=.56;fg.drawImage(texture,0,0,W,H);fg.globalAlpha=1;}
  fg.globalCompositeOperation='destination-in';fg.drawImage(mask,0,0);fg.globalCompositeOperation='source-over';rg.globalCompositeOperation='destination-in';rg.drawImage(mask,0,0);rg.globalCompositeOperation='source-over';fg.globalAlpha=.78;fg.drawImage(rim,0,0);fg.globalAlpha=1;fg.globalCompositeOperation='destination-out';fg.drawImage(holes,0,0);fg.globalCompositeOperation='source-over';
  // Thin bevel from opposing offsets of the true glyph silhouette.
  const bevel=layer(c),bg=bevel.getContext('2d');bg.drawImage(mask,0,-2);bg.globalCompositeOperation='destination-out';bg.drawImage(mask,0,2);bg.globalCompositeOperation='source-in';bg.fillStyle='#b0b3b6';bg.fillRect(0,0,W,H);bg.globalCompositeOperation='source-over';fg.drawImage(bevel,0,0);const edge=layer(c),eg=edge.getContext('2d'),inner=layer(c),ig=inner.getContext('2d');ig.drawImage(mask,0,0);ig.globalCompositeOperation='destination-in';for(const [dx,dy] of [[2,0],[-2,0],[0,2],[0,-2]])ig.drawImage(mask,dx,dy);eg.drawImage(mask,0,0);eg.globalCompositeOperation='destination-out';eg.drawImage(inner,0,0);eg.globalCompositeOperation='source-in';eg.fillStyle='#b6b9bd';eg.fillRect(0,0,W,H);eg.globalCompositeOperation='source-over';fg.globalAlpha=.66;fg.drawImage(edge,0,0);fg.globalAlpha=1;fg.globalCompositeOperation='destination-out';fg.drawImage(holes,0,0);fg.globalCompositeOperation='source-over';
  const depth=layer(c),dg=depth.getContext('2d');dg.drawImage(mask,0,0);dg.globalCompositeOperation='source-in';dg.fillStyle='#45474a';dg.fillRect(0,0,W,H);dg.globalCompositeOperation='source-over';
  const back=layer(c),bk=back.getContext('2d');bk.fillStyle='#08090a';bk.fillRect(0,0,W,H);bk.globalCompositeOperation='destination-in';bk.drawImage(mask,0,0);bk.globalCompositeOperation='source-over';
  // Two actual openings per horizontal sector, at different heights.
  const emitters=[];for(let j=0;j<14;j++)for(const ty of [.25,.72]){let best=null,d=Infinity;for(const q of points){if(q.x<j/14||q.x>=(j+1)/14)continue;const v=(q.x-(j+.5)/14)**2*4+(q.y-ty)**2;if(v<d){best=q;d=v;}}if(best&&!emitters.some(q=>q===best))emitters.push(best);}
  const hit={front,depth,back,holes,emitters,ratio,lit:layer(c)};cache.set(key,hit);while(cache.size>4)cache.delete(cache.keys().next().value);return hit;
 }
 return glyphs;
}
export function createBeamTitleRenderer({stageCanvas,fontEpoch,textStyle,appearanceFont,withTextField,sceneCaption}){
 const glyphs=createBeamTitleGlyphCache({stageCanvas,fontEpoch}),tints=new WeakMap();
 function layer(c,w=W,h=H){return stageCanvas(c,w,h);}
 function tint(c,img,col){if(!img)return null;let m=tints.get(img);if(!m){m=new Map();tints.set(img,m);}if(m.has(col))return m.get(col);const a=layer(c,img.width,img.height),g=a.getContext('2d');g.drawImage(img,0,0);g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,a.width,a.height);g.globalCompositeOperation='source-over';m.set(col,a);return a;}
 function rays(c,img,variant,x,y,width,height,col,power,angle=0,down=false){if(power<=0)return;c.save();c.translate(x,y);if(down)c.scale(1,-1);c.rotate(angle);c.globalCompositeOperation='screen';c.globalAlpha*=C(power);
  if(img){const a=tint(c,img,col),sw=img.width/4,sh=img.height/3;c.drawImage(a,variant%4*sw,Math.floor(variant/4)*sh,sw,sh,-width*.5,-height,width,height);}
  // Soft volumetric skirt around the existing optical profile, fading into the air/floor.
  const fan=c.createLinearGradient(0,0,0,-height);fan.addColorStop(0,col+'70');fan.addColorStop(.24,col+'3d');fan.addColorStop(.62,col+'15');fan.addColorStop(1,col+'00');c.fillStyle=fan;c.beginPath();c.moveTo(-width*.012,0);c.lineTo(-width*.22,-height);c.lineTo(width*.22,-height);c.lineTo(width*.012,0);c.closePath();c.fill();
  c.scale(1,height/Math.max(1,width));const g=c.createRadialGradient(0,0,0,0,0,width*.22);g.addColorStop(0,col+'c9');g.addColorStop(.16,col+'63');g.addColorStop(1,col+'00');c.fillStyle=g;c.fillRect(-width*.22,-width*.22,width*.44,width*.44);c.restore();}
 function floorDraw(c,l,im,atlas,p,q,light,points,shadow,back,grain){const {w,h,ground,u}=l,depth=h-ground;c.save();c.beginPath();c.rect(0,ground,w,depth);c.clip();const gr=c.createLinearGradient(0,ground,0,h);gr.addColorStop(0,'#333438');gr.addColorStop(1,'#101112');c.fillStyle=gr;c.fillRect(0,ground,w,depth);if(im){c.globalAlpha=.92;c.drawImage(im,0,im.height*.632,im.width,im.height*.368,0,ground,w,depth);c.globalAlpha=1;}
  const pool=(x,y,r,col,alpha)=>{c.save();c.translate(x,y);c.scale(1,.38);const g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,col+'b0');g.addColorStop(.25,col+'48');g.addColorStop(1,col+'00');c.globalCompositeOperation='screen';c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore();};
  pool(w*.5,ground+depth*.07,w*.31,'#b5b6b8',.58);
  if(shadow&&back&&shadow.alpha>.001){c.save();c.globalAlpha=shadow.alpha;c.shadowColor='#08090a';c.shadowBlur=u*.012;c.drawImage(back,shadow.x,shadow.y,shadow.width,shadow.height);c.restore();}
  for(const v of points){const f=beamTitleFloorProjection(l,v);rays(c,atlas,light.variant,f.x,f.y,f.width,f.length,p,v.power*(1-light.mix),f.angle,true);rays(c,atlas,light.next,f.x,f.y,f.width,f.length,q,v.power*light.mix,f.angle,true);pool(f.poolX,f.poolY,f.poolRadius,beamTitleColor(p,q,light.mix),v.power);}
  if(grain||im){c.globalCompositeOperation='multiply';c.globalAlpha=.18;c.drawImage(grain||im,0,ground,w,depth);}c.restore();}
 function spectrum(c,l,s,tex,span){const {u}=l;c.save();c.lineJoin='round';c.lineCap='round';
  const values=beamTitleSpectrum(s);
  for(const side of [-1,1]){
   const edge=span?(side<0?span.left:l.w-span.right):l.w*.42;
   const pitch=edge/24;
   for(let i=0;i<23;i++){
    const f=(i+.5)/24,v=values[Math.floor(i*32/23)+(side>0?32:0)];
    const x=side<0?edge*f:l.w-edge*f,y=l.ground-u*.006;
    const height=u*(.008+.169*v*(.24+.76*Math.sin(Math.PI*f)**.71));
    if(tex&&v>0){
     const r=Math.max(1.5,Math.min(pitch*1.08,u*.018));
     c.save();c.globalCompositeOperation='screen';c.globalAlpha=.7*v;
     c.drawImage(tex,x-r,y-height-r*.5,r*2,r);c.restore();
    }
    const g=c.createLinearGradient(x,y,x,y-height);
    g.addColorStop(0,'#83bbd5');g.addColorStop(.72,'#f0fcff');g.addColorStop(1,'#fff6d7');
    const step=Math.max(2,u*.009),n=Math.max(1,Math.ceil(height/step));
    c.fillStyle=g;c.beginPath();
    for(let j=0;j<n;j++)c.rect(x-pitch*.32,y-j*step,pitch*.64,-step*.67);
    c.fill();
    c.save();c.globalAlpha=.32*v;c.translate(0,y*1.48);c.scale(1,-.48);
    c.beginPath();for(let j=0;j<n;j++)c.rect(x-pitch*.32,y-j*step,pitch*.64,-step*.67);
    c.fill();c.restore();
   }
  }
  c.restore();
 }
 return function beamTitle(c,w,h,s,t,m,images={}){
  const l=beamTitleLayout(w,h),b=l.title,light=beamTitleLight(s,t),p=BEAM_TITLE_COLORS[light.variant],q=BEAM_TITLE_COLORS[light.next],col=beamTitleColor(p,q,light.mix),atlas=images['beam-title-rays.png'],metal=images['beam-title-metal.png'],floor=images['beam-stage.webp']||images['beam-title-floor.png'],wave=images['beam-title-spectrum.png'];
  const style=textStyle(m,'title')||{},opacity=C((style.opacity??100)/100),size=Math.max(.5,Math.min(2,(style.size??100)/100)),font=appearanceFont(style.font)||'"Trebuchet MS", "DejaVu Sans", sans-serif',value=String(m.title??'SonoMotion').trim(),g=value&&opacity?glyphs(c,value,font,metal,b.w/b.h):null;
  const tw=Math.min(b.w,b.h*(g?.ratio||4)*1.22)*size,th=b.h*size,cx=b.x+(style.x??0)*b.w/100,base=b.y+b.h*.5+(style.y??0)*b.h/100,left=cx-tw*.5;
  const pose=x=>beamTitlePose(x,t,s.mid),project=(x,y)=>{const v=pose(x);return [left+x*tw,base-th*v.scale*(1-y)+v.rise*th];};
  const lights=g?beamTitleEmitters(g.emitters,s,t,opacity).map(v=>{const [x,y]=project(v.x,v.y);return {...v,mx:v.x,my:v.y,x,y};}):[];
  const sky=c.createLinearGradient(0,0,0,l.ground);sky.addColorStop(0,'#171719');sky.addColorStop(1,'#242426');c.fillStyle=sky;c.fillRect(0,0,w,h);const haze=c.createRadialGradient(w*.5,l.ground,1,w*.5,l.ground,Math.max(w,h)*.53);haze.addColorStop(0,'#85868a2b');haze.addColorStop(1,'#0000');c.fillStyle=haze;c.fillRect(0,0,w,h);
  if(images['beam-stage.webp'])c.drawImage(floor,0,0,floor.width,floor.height*.632,0,0,w,l.ground);
  const span=g?{left:left+tw*.0105,right:left+tw*.9895,width:tw,base,opacity}:null;
  floorDraw(c,l,floor,atlas,p,q,light,lights,beamTitleContactShadow(l,span),g?.back,images['beam-title-floor.png']);spectrum(c,l,s,wave,span);
  for(const v of lights){const f=beamTitleRayGeometry(l,v);rays(c,atlas,light.variant,v.x,v.y,f.width,f.height,p,v.power*(1-light.mix),v.angle);rays(c,atlas,light.next,v.x,v.y,f.width,f.height,q,v.power*light.mix,v.angle);}
  if(g){const z=g.lit.getContext('2d');z.clearRect(0,0,W,H);z.globalCompositeOperation='screen';for(const v of lights){const x=v.mx*W,y=v.my*H,rad=H*.36;const shine=z.createRadialGradient(x,y,0,x,y,rad);shine.addColorStop(0,'#ffffff');shine.addColorStop(.18,col+'d0');shine.addColorStop(1,col+'00');z.globalAlpha=v.power;z.fillStyle=shine;z.fillRect(x-rad,y-rad,rad*2,rad*2);}z.globalAlpha=1;z.globalCompositeOperation='destination-in';z.drawImage(g.holes,0,0);z.globalCompositeOperation='source-over';
   c.save();c.globalAlpha*=opacity;const strips=48;for(let i=0;i<strips;i++){const x=(i+.5)/strips,v=pose(x),dw=tw/strips,sw=W/strips,dx=left+i*dw,y=base-th*v.scale+v.rise*th,hh=th*v.scale,offset=th*.034*(2*x-1);c.drawImage(g.back,i*sw,0,sw,H,dx+offset,y+th*.037,dw+.35,hh);c.drawImage(g.depth,i*sw,0,sw,H,dx+offset*.62,y+th*.023,dw+.35,hh);}
   for(let i=0;i<strips;i++){const x=(i+.5)/strips,v=pose(x),dw=tw/strips,sw=W/strips,dx=left+i*dw,y=base-th*v.scale+v.rise*th,hh=th*v.scale;c.globalAlpha=opacity;c.drawImage(g.front,i*sw,0,sw,H,dx,y,dw+.35,hh);c.globalAlpha=1;c.drawImage(g.lit,i*sw,0,sw,H,dx,y,dw+.35,hh);}c.restore();
   // Forward glow originates on the same animated holes; no fixed flash.
   for(const v of lights){c.save();c.globalCompositeOperation='screen';c.globalAlpha=v.power*.91;const radius=l.u*.045,gr=c.createRadialGradient(v.x,v.y,0,v.x,v.y,radius);gr.addColorStop(0,'#fff');gr.addColorStop(.12,col+'b0');gr.addColorStop(1,col+'00');c.fillStyle=gr;c.fillRect(v.x-radius,v.y-radius,radius*2,radius*2);c.restore();}}
  if(m.artist)withTextField(c,m,'artist',l.artist,f=>sceneCaption(c,m.artist,l.artist,[{font:f||'"Bad Script", "Segoe Script", cursive',italic:true,weight:'400',color:'#f5f4f2',glow:'#d9d9d9',blur:l.u*.008}]));
  const vignette=c.createRadialGradient(w*.5,h*.52,l.u*.2,w*.5,h*.52,Math.hypot(w,h)*.57);vignette.addColorStop(0,'#0000');vignette.addColorStop(1,'#0009');c.fillStyle=vignette;c.fillRect(0,0,w,h);
 };
}
