import {profileActor,EXPANSION_SCENES,createExpansionRenderers} from './expansion_scenes.js';
// Original illustrated collection: deterministic, shared canvas rendering for
// previews, thumbnails and MP4. No animation state, timers or network requests.
const PI=Math.PI,TAU=2*PI;
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const num=v=>Number.isFinite(v)?v:0;
const frac=v=>v-Math.floor(v);
const seed=i=>frac(Math.sin(i*127.1+311.7)*43758.5453123);
const lerp=(a,b,s)=>a+(b-a)*s;
const wind=(t,i=0)=>Math.sin(t*.67+i*1.91)*.65+Math.sin(t*1.47+i*.83)*.35;
const smooth=(a,b,n)=>{const x=clamp((n-a)/(b-a));return x*x*(3-2*x);};
const FIRST_COLLECTION=Object.freeze([
 ['47-ink-sakura','inkSakura','japan','47 · Сакура тушью','47 · Sakura in ink','47 · Сиялы сакура',['bg','hero','branch','flower','petal','petals','sprigs','ink-art']],
 ['48-film-projector','filmProjector','retro','48 · Луч киноплёнки','48 · Cinema beam','48 · Кино сәулесі',['bg','hero','reel','light-art']],
 ['49-moon-wolf','moonWolf','fantasy','49 · Лунный волк','49 · Moon wolf','49 · Айлы қасқыр',['bg','hero','detail','frost-art','forest']],
 ['50-ice-dragon','iceDragon','fantasy','50 · Ледяной дракон','50 · Ice dragon','50 · Мұз айдаһары',['bg','hero','detail','detail2','detail3','detail4','crystal-art']],
 ['51-shattered-world','shatteredWorld','fantasy','51 · Расколотая планета','51 · Shattered world','51 · Жарылған ғаламшар',['bg','hero','fragment','fragment2','fragment3','fragment4','rocks','debris','crack-mask','magma-art']],
 ['52-sakura-katana','sakuraKatana','japan','52 · Катана сакуры','52 · Sakura katana','52 · Сакура катанасы',['bg','hero','branch','flower','flower2','flower3','petal','petal2','floor','petals','sprigs','optics']],
 ['53-moon-mountains','moonMountains','retro','53 · Горы под луной','53 · Moonlit mountains','53 · Айлы таулар',['bg','cloud','cloud2','cloud3','cloud4','water','portrait','medium-portrait','moonlight']],
 ['54-silk-echo','silkEcho','characters','54 · Шёлковое эхо','54 · Silk echo','54 · Жібек жаңғырығы',['bg','hero','ribbon','ribbon2','ribbon3','ribbon4','silk-optics']],
 ['55-ink-samurai','inkSamurai','japan','55 · Путь самурая','55 · Samurai path','55 · Самурай жолы',['bg','hero','portrait','scarf','scarf2','cloak','cloak2','ink-wave','ink-field']],
 ['56-violet-headphones','violetHeadphones','characters','56 · Фиолетовый ритм','56 · Violet rhythm','56 · Күлгін ырғақ',['bg','hero','hair','hair2','hair3','hair4','logo','violet-optics']],
 ['57-lantern-lake','lanternLake','japan','57 · Озеро фонарей','57 · Lantern lake','57 · Шамдар көлі',['bg','lantern','lantern2','lantern3','branch','branch2','branch3','branch4','flower','water','lights','petals','sprigs','portrait','lake-optics']],
 ['58-dj-deck','djDeck','tech','58 · Синий диджей-пульт','58 · Blue DJ deck','58 · Көк диджей пульті',['bg','hero','wheel','wheel2','button','button2','button3','knob','fader','controls','deck-optics']],
 ['59-neon-coupe','neonCoupe','neon','59 · Неоновое купе','59 · Neon coupe','59 · Неон купесі',['bg','hero','lamp','building','building2','building3','building4','floor','lamp2','window-mask','window-mask2','window-mask3','window-mask4','coupe-optics','sun']],
 ['60-rain-window','rainWindow','retro','60 · Дождь за стеклом','60 · Rain on glass','60 · Терезедегі жаңбыр',['bg','lantern','lantern2','lantern3','drop','floor','lights','beads','rain-optics']],
 ['61-crimson-rose','crimsonRose','fantasy','61 · Алая роза','61 · Crimson rose','61 · Алқызыл раушан',['bg','hero','leaf','leaf2','petal','petal2','petal3','floor','petals','leaves','stem','orb','rose-optics']]
].map(([id,scene,category,ru,en,kk,parts])=>Object.freeze({id,scene,category,ru,en,kk,parts:Object.freeze(parts),assets:Object.freeze([...parts.map(p=>id+'-'+p+'.webp'),id+'-poster.webp'])})));
export const NEW_SCENES=Object.freeze([...FIRST_COLLECTION,...EXPANSION_SCENES]);
export function collectionLevels(signal,count=64){
 return Float32Array.from({length:count},(_,i)=>{
  const x=i*(63/Math.max(1,count-1)),j=Math.floor(x),v=lerp(clamp(num(signal?.bands?.[j])),clamp(num(signal?.bands?.[Math.min(63,j+1)])),x-j);
  return clamp(Math.pow(v,.72)*(i<count*.2?1.04:i<count*.65?1.22:1.4));
 });
}
function image(im,id,n){const a=im[id+'-'+n+'.webp'];return a&&(a.width||a.naturalWidth)>0?a:null;}
function dims(a){return [a.naturalWidth||a.width,a.naturalHeight||a.height];}
function fit(a,maxW,maxH){if(!a)return [0,0];const [iw,ih]=dims(a),k=Math.min(maxW/iw,maxH/ih);return [iw*k,ih*k];}
function coverRect(a,w,h,fx=.5,fy=.5){const [iw,ih]=dims(a),k=Math.max(w/iw,h/ih),sw=w/k,sh=h/k;return [(iw-sw)*fx,(ih-sh)*fy,sw,sh];}
function backdrop(c,a,w,h,top='#070911',bottom='#101b32',fx=.5,fy=.5){
 const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,top);g.addColorStop(1,bottom);c.fillStyle=g;c.fillRect(0,0,w,h);
 if(a){const q=coverRect(a,w,h,fx,fy);c.drawImage(a,...q,0,0,w,h);}
}
function sprite(c,a,x,y,maxW,maxH,rot=0,alpha=1,ax=.5,ay=.5,flip=false){
 if(!a||alpha<=0)return [0,0];const [w,h]=fit(a,maxW,maxH);c.save();c.translate(x,y);c.rotate(rot);if(flip)c.scale(-1,1);c.globalAlpha*=alpha;c.drawImage(a,-w*ax,-h*ay,w,h);c.restore();return [w,h];
}
// Flexible strand / smoke / branch warp. Adjacent slices share the same offset,
// and overlap by a subpixel to avoid tearing when rendered at 60 Hz.
function flexible(c,a,x,y,maxW,maxH,t,amp,phase=0,alpha=1,anchor=.5){
 if(!a||alpha<=0)return;const [w,h]=fit(a,maxW,maxH),[iw,ih]=dims(a),N=16;
 const off=f=>amp*(f-anchor)*Math.sin(t*1.16+phase+f*2.1);
 c.save();c.translate(x-w*.5,y-h*.5);c.globalAlpha*=alpha;
 for(let i=0;i<N;i++){const f=i/N,y0=h*f,dy=h/N,dx=off(f),dx1=off((i+1)/N),sy=ih*f,sh=Math.min(ih-sy,ih/N+.25);
  c.save();c.transform(1,0,(dx1-dx)/dy,1,dx-y0*(dx1-dx)/dy,0);c.drawImage(a,0,sy,iw,sh,0,y0,w,dy+.45);c.restore();}
 c.restore();
}
// Packed sprite cells are individual transparent images. Sampling exactly one
// tile avoids per-object decode and keeps each position, angle and phase independent.
export const COLLECTION_TILES=Object.freeze({rocks:[6,24],debris:[4,12],lights:[4,8],petals:[5,10],sprigs:[5,5],grasses:[5,15],controls:[6,30],leaves:[5,5]});
function tile(c,a,index,cols,x,y,maxW,maxH,rot=0,alpha=1,ax=.5,ay=.5,flip=false){
 if(!a||alpha<=0)return;const [iw]=dims(a),cell=iw/cols,sx=index%cols*cell,sy=Math.floor(index/cols)*cell,k=Math.min(maxW,maxH);
 c.save();c.translate(x,y);c.rotate(rot);if(flip)c.scale(-1,1);c.globalAlpha*=alpha;c.drawImage(a,sx,sy,cell,cell,-k*ax,-k*ay,k,k);c.restore();
}
// Continuous, anchored head/neck flexion, plus tiny perspective change in the
// head. Base of the neck remains fixed; adjacent strips share exact endpoints.
function profile(c,a,x,y,maxW,maxH,t,amp,phase){
 if(!a)return;const [w,h]=fit(a,maxW,maxH),[iw,ih]=dims(a),N=24,q=wind(t,phase)*amp;
 const offset=f=>q*(1-smooth(.10,.87,f)),scale=f=>1+q/w*.65*(1-smooth(.10,.68,f));
 c.save();c.translate(x-w/2,y-h/2);
 for(let i=0;i<N;i++){const f=i/N,y0=f*h,dy=h/N,dx=offset(f),nx=offset((i+1)/N),sc=scale(f),sy=f*ih;
  c.save();c.transform(sc,0,(nx-dx)/dy,1,dx+(1-sc)*w*.43-y0*(nx-dx)/dy,0);c.drawImage(a,0,sy,iw,Math.min(ih-sy,ih/N+.2),0,y0,w,dy+.35);c.restore();}
 c.restore();
}
function glow(c,x,y,r,color,alpha=1){if(r<=0||alpha<=0)return;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#00000000');c.save();c.globalAlpha*=alpha;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();}
function ellipse(c,x,y,rx,ry,col,alpha=1){if(rx<=0||ry<=0)return;c.save();c.globalAlpha*=alpha;c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill();c.restore();}
function shade(c,w,h,alpha=.35){const g=c.createRadialGradient(w*.5,h*.46,Math.min(w,h)*.2,w*.5,h*.48,Math.hypot(w,h)*.59);g.addColorStop(0,'#00000000');g.addColorStop(1,'#000000');c.save();c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(0,0,w,h);c.restore();}
function spectrum(c,levels,path,{color='#a3eaff',core='#fff',width=2,mirror=0,halo=1,height=70,minimum=.55}={}){
 // A single batched path for all bars: independent frequencies, lightweight glow.
 c.save();const inheritedAlpha=c.globalAlpha;c.lineCap='round';c.beginPath();
 for(let i=0;i<levels.length;i++){const f=i/(levels.length-1),p=path(f),v=levels[i],len=minimum+height*v*(p.gain??1),dx=p.dx??0,dy=p.dy??-1;
  c.moveTo(p.x-dx*len*mirror,p.y-dy*len*mirror);c.lineTo(p.x+dx*len,p.y+dy*len);}
 if(halo){c.globalAlpha=inheritedAlpha*.13*halo;c.strokeStyle=color;c.lineWidth=width*5;c.stroke();c.globalAlpha=inheritedAlpha*.34*halo;c.lineWidth=width*2.2;c.stroke();}
 c.globalAlpha=inheritedAlpha;c.strokeStyle=core;c.lineWidth=width;c.stroke();c.restore();
}
function lineBars(c,L,x1,x2,y,height,colors={},curve=f=>0){spectrum(c,L,f=>({x:lerp(x1,x2,f),y:y+curve(f),gain:.56+.44*Math.sin(PI*f)}),{height,...colors});}
function dust(c,t,w,h,{count=70,color='#ffe5ad',speed=.055,top=.12,bottom=.8,span=.92,alpha=.6,seedOffset=0}={}){
 c.save();c.fillStyle=color;
 for(let i=0;i<count;i++){const j=i+seedOffset,v=seed(j+90),s=frac(seed(j+8)+t*speed*(.4+.9*v)),x=w*(.04+span*s),y=h*(top+(bottom-top)*seed(j+9)) + Math.sin(t*.62+j)*h*.012,r=Math.min(w,h)*(.0008+.0023*v);c.globalAlpha=alpha*(.25+.75*v)*Math.sin(PI*s)*(.65+.35*Math.sin(t*1.4+j)**2);c.beginPath();c.arc(x,y,r,0,TAU);c.fill();}
 c.restore();
}
function petals(c,a,t,w,h,count=22,shadeColor='#eaa2b0',atlas=null,variants=10){
 for(let i=0;i<count;i++){const p=frac(seed(i+281)+t*(.035+seed(i+11)*.052)),x=w*(seed(i+111)*.95+.025)+Math.sin(p*TAU*1.15+i)*w*.042,y=h*(-.09+1.18*p),size=Math.min(w,h)*(.009+.025*seed(i+29)),fade=smooth(0,.075,p)*(1-smooth(.81,1,p));
  if(atlas)tile(c,atlas,i%variants,5,x,y,size,size,Math.sin(t*.85+i)*1.25+p*TAU,fade*.83);
  else if(a)sprite(c,Array.isArray(a)?a[i%a.length]:a,x,y,size,size,Math.sin(t*.85+i)*1.25+p*TAU,fade*.83);
  else ellipse(c,x,y,size*.46,size*.22,shadeColor,fade*.75);
 }
}
function water(c,a,w,h,t,shore=.67,energy=0,fx=.5,fy=.5){
 if(!a)return;const [sx,sy,sw,sh]=coverRect(a,w,h,fx,fy),N=22,depth=h*(1-shore);
 c.save();c.beginPath();c.rect(0,h*shore,w,depth);c.clip();
 for(let i=0;i<N;i++){const f=i/N,y=h*shore+f*depth,dh=depth/N,sourceY=sy+(y/h)*sh,sourceH=Math.min(sy+sh-sourceY,sh*(dh+.6)/h),dx=(Math.sin(t*1.45+i*.69)+.4*Math.sin(t*2.05-i*.34))*w*.004*f*(.65+.35*energy);
  c.drawImage(a,sx,sourceY,sw,sourceH,-Math.abs(dx)-2+dx,y,w+2*Math.abs(dx)+4,dh+.7);}
 c.restore();
}
function surface(c,a,w,h,shore,t,alpha=.65,waves=false){
 if(!a)return;const [iw,ih]=dims(a),depth=(1-shore)*h,N=18;c.save();c.beginPath();c.rect(0,h*shore,w,depth);c.clip();
 for(let i=0;i<N;i++){const f=i/N,dh=depth/N,dx=waves?Math.sin(t*1.2+i*.53)*w*.006*f:0,sy=ih*f,sh=Math.min(ih-sy,ih/N+.6);c.globalAlpha=alpha*smooth(0,.32,f+.025);c.drawImage(a,0,sy,iw,sh,dx-Math.abs(dx)-1,h*shore+f*depth,w+2*Math.abs(dx)+2,dh+.6);}
 c.restore();
}
function reflection(c,a,x,y,maxW,maxH,rot,alpha=.3){c.save();c.translate(0,y);c.scale(1,-.48);sprite(c,a,x,0,maxW,maxH,-rot,alpha,.5,1);c.restore();}
function shimmer(c,w,h,y,t,col='#c0e4ff',amount=.25){
 c.save();c.lineCap='round';c.strokeStyle=col;for(let i=0;i<45;i++){const f=seed(i+310),x=w*seed(i+700),yy=y+(h-y)*f,len=w*(.005+.026*f)*(.35+.65*seed(i+12));c.globalAlpha=amount*(.25+.75*Math.sin(t*1.36+i)**2)*f;c.lineWidth=1+2*f;c.beginPath();c.moveTo(x-len,yy);c.lineTo(x+len,yy);c.stroke();}c.restore();
}
function inkStroke(c,w,h,t,L,y){
 const amp=h*.093;for(let k=0;k<5;k++){c.save();c.strokeStyle=k<2?'#191715':'#554a40';c.globalAlpha=1-k*.15;c.lineWidth=Math.max(1,Math.min(w,h)*(.020-k*.0034));c.lineCap='round';c.beginPath();for(let i=0;i<=100;i++){const f=i/100,x=w*f,yy=y+amp*Math.sin(f*TAU*1.53+k*.09)+amp*.33*Math.sin(f*TAU*3.4+k*.055)+h*.014*Math.sin(t*.9+f*9)*L[Math.min(63,Math.floor(f*63))]+(k-2)*h*.006+Math.min(w,h)*.002*Math.sin(i*4.19+k*2.1);if(i)c.lineTo(x,yy);else c.moveTo(x,yy);}c.stroke();c.restore();}
 spectrum(c,L,f=>({x:w*f,y:y+amp*Math.sin(f*TAU*1.53)+amp*.33*Math.sin(f*TAU*3.4),gain:.4+.6*Math.sin(PI*f)}),{height:h*.18,mirror:.7,core:'#241d1a',width:1.7,halo:0});
}
// Registered independent original ink strokes. All 64 measured bands deform
// their local piece of the hand-painted wave or visible bristle, never a
// generic recolored spectrum. No accumulated state or temporal random jitter.
export const SAKURA_INK_REGIONS=Object.freeze({
 swashes:[[20,22,1495,161],[17,190,1499,173],[19,370,1497,169]],
 marks:[[501,569,36,446],[563,569,48,446],[630,569,62,446],[705,559,79,456],[789,553,89,462],[895,569,66,446],[974,569,64,446],[1055,569,62,446]],
 sun:[17,556,456,467],seal:[1230,562,224,205],drops:[[1200,775,59,61],[1280,785,52,48],[1348,775,59,60],[1417,773,54,62],[1200,841,59,63],[1276,850,54,48],[1345,849,61,60],[1418,846,56,59],[1198,916,59,70],[1271,914,62,67],[1343,914,63,69],[1416,916,62,67]]
});
function inkAsset(c,a,r,x,y,w,h,alpha=1,rotation=0){if(!a||!r||alpha<=0||w<=0||h<=0)return;c.save();c.globalAlpha*=alpha;c.translate(x,y);if(rotation)c.rotate(rotation);c.drawImage(a,...r,-w/2,-h/2,w,h);c.restore();}
function sakuraInk(c,a,w,h,t,L,s,m,styledCaption){
 const u=Math.min(w,h),narrow=w<h*.9,base=h*(narrow?.555:.548),amp=u*.113;
 const vAt=f=>{const i=clamp(f)*63,j=Math.floor(i);return lerp(L[j],L[Math.min(63,j+1)],i-j);};
 const bell=(x,p,d)=>Math.exp(-(((x-p)/d)**2));
 const profile=f=>-.91*bell(f,.18,.105)+.86*bell(f,.422,.13)-1.15*bell(f,.671,.097)+.45*bell(f,.845,.07)-.33*bell(f,.975,.055);
 const crest=f=>.49+.51*bell(f,.645,.25);
 const center=f=>base+amp*(profile(f)+.092*Math.sin(t*.86+f*10)+.075*Math.sin(t*1.6-f*15)) - u*.085*vAt(f)*crest(f) + u*(.006+.012*vAt(f))*Math.sin(f*201)*bell(f,.67,.25);
 inkAsset(c,a,SAKURA_INK_REGIONS.sun,w*(narrow?.78:.854),h*.185,u*.209,u*.209,.98);
 // Marks have independent authentic brush textures, nonuniform widths and
 // asymmetrical tapered lengths, attached to the changing painted surface.
 for(let i=0;i<64;i++){
  const f=i/63,v=L[i],x=w*(.012+.976*f),p=(x/w),y=center(p),r=SAKURA_INK_REGIONS.marks[(i*5+Math.floor(seed(i+10)*8))%8],shape=.06+.94*bell(p,.642,.192),grain=.14+.94*seed(i+331);
  const above=Math.min(y-u*.043,u*(.002+.309*v*shape*grain)),below=u*(.001+.334*v*shape*(.3+.7*seed(i+123))),bw=u*(.0037+.0120*seed(i+198))*Math.pow(.16+.84*v,.65);
  if(v>.18){
   const d=u*.003*(1+.8*seed(i+555));
   inkAsset(c,a,SAKURA_INK_REGIONS.drops[(i+7)%12],x,y+below,d,d*(1+v*2),v*.88,0);
  }
  // A fine split nib continues through the heavy mark into the paper.
  if(v>.035){
   c.save();c.lineCap='round';c.strokeStyle='#1a100c';c.globalAlpha=.34+.62*v;
   c.lineWidth=Math.max(.45,bw*.23);
   c.beginPath();c.moveTo(x-bw*.15,Math.max(u*.035,y-above*1.05));
   c.lineTo(x,y+below*(.98+.43*seed(i+98)));c.stroke();
   c.restore();
  }
  if(shape>.42){
   c.save();c.lineWidth=Math.max(.53,bw*.27);
   c.strokeStyle='#150f0d';c.globalAlpha=shape*(.35+.6*v);
   c.beginPath();c.moveTo(x,y-above*.91);c.lineTo(x,y+below*.87);c.stroke();c.restore();
  }
  const length=above+below;inkAsset(c,a,r,x,y+(below-above)*.5,bw,length,.69+.31*v,0);
  if(v>.22&&i%3===0)inkAsset(c,a,SAKURA_INK_REGIONS.drops[(i+5)%12],x+u*.003, y-above-u*.006*(1+v),u*.0035*(.5+v),u*.005*(.3+v),v*.55);
 }
 // Three separately painted dry-brush strands remain separated by visible
 // paper channels. Each narrow strip follows the exact local tangent, keeping
 // original pigment texture and split bristles instead of drawing a smooth line.
 const N=112,scales=[.74,1.68,.37],offsets=[-.026,.004,.027],opacity=[.91,1,.74];
 for(let k=0;k<3;k++){
  const r=SAKURA_INK_REGIONS.swashes[k];c.save();c.globalAlpha*=opacity[k];
  for(let i=0;i<N;i++){
   const f=i/N,g=(i+1)/N,mid=(f+g)/2,x=w*f,dx=w/N,v=vAt(mid),offset=offsets[k]*u*(.7+.6*Math.sin(mid*12+k*.5)**2),shift=f=>offset + u*.019*Math.sin(f*TAU*1.25+k*1.6+t*.48)+u*.009*Math.sin(f*TAU*4.1+k*4.1),y0=center(f)+shift(f),y1=center(g)+shift(g),hh=u*(.046+.057*v+.049*bell(mid,.71,.17))*scales[k]*(.51+.49*lerp(seed((i>>2)+k*19),seed((i>>2)+1+k*19),(i%4)/4));
   c.save();c.transform(1,(y1-y0)/dx,0,1,x,y0);const sx=r[0]+(k===1?1-g:f)*r[2],sw=Math.min(r[0]+r[2]-sx,r[2]/N+1.0);if(k!==1)c.globalAlpha*=.43+.57*smooth(.17,.66,seed((i>>2)+k*31));if(k===1){c.translate(dx+.65,0);c.scale(-1,1);}c.drawImage(a,sx,r[1],sw,r[3],0,-hh*.5,dx+.65,hh);c.restore();
  }c.restore();
 }
 // Pigment deposits and fine split tips on the crest retain the jagged
 // silhouette of real brushwork as neighbouring frequencies differ.
 for(let i=0;i<64;i++){
  const f=(i+.5)/64,v=L[i],x=w*f,y=center(f),g=bell(f,.69,.18),r=SAKURA_INK_REGIONS.marks[(i*3)%8];
  // Broken bristles follow the local slope, with the driest edge on the crest.
  const slope=Math.atan2(center(f+.005)-center(f-.005),w*.01);
  c.save();c.translate(x,y);c.rotate(slope);c.fillStyle='#160f10';
  for(let j=0;j<5;j++){
   const n=5*i+j,d=(seed(n+73)-.5)*u*(.08+.14*g*v);
   c.globalAlpha=.37+.58*seed(n+503);
   c.fillRect(-w*.009,d,w*(.004+.029*seed(n+62)),u*(.001+.004*seed(n)));
  }
  c.restore();
  if(v>.08)inkAsset(c,a,r,x,y-u*(.012+.034*v*g),u*(.008+.014*seed(i+63))*v,u*(.025+.15*v*g),.43+.55*v,(seed(i+14)-.5)*.18);
 }
 // Pigment flecks detach and dissolve with non-synchronised phases.
 for(let i=0;i<25;i++){
  const f=seed(i+601),v=vAt(f),p=frac(seed(i+71)+t*(.09+.08*seed(i+44))),dir=i%2?1:-1,alpha=Math.sin(PI*p)*(.17+.72*v),r=SAKURA_INK_REGIONS.drops[i%12],d=u*(.003+.009*seed(i+78))*(1-.65*p);
  inkAsset(c,a,r,w*f+u*.016*p*Math.sin(i),center(f)+dir*u*(.047+p*(.049+.052*v)),d,d*.8,alpha,Math.sin(t+i)*.7);
 }
 // Red stamp and lower-left editable typography on clear paper.
 inkAsset(c,a,SAKURA_INK_REGIONS.seal,w*.909,h*.875,u*.125,u*.127,.98);
 const b={x:w*.267,y:h*.85,w:w*.43,h:h*.082,size:u*.046,safeInk:true},style={color:'#231b19',font:'Arial, sans-serif',weight:600,align:'left'};
 styledCaption(c,m,'track',b,[style]);styledCaption(c,m,'artist',{...b,y:h*.916,h:h*.055,size:u*.031},[{...style,weight:400,italic:true}]);
 if(m.track||m.artist){c.save();c.strokeStyle='#3e2825';c.globalAlpha=.66;c.lineWidth=Math.max(.7,u*.0012);c.beginPath();c.moveTo(w*.055,h*.951);c.lineTo(w*.34,h*.951);c.stroke();c.restore();}
}

export const PROJECTOR_LIGHT_REGIONS=Object.freeze({
 beam:[0,0,1536,493],columns:[[12,500,140,506],[157,500,146,506],[311,500,138,506],[463,500,150,506],[617,500,143,506],[769,500,150,506],[921,500,144,506],[1056,500,147,506]],
 dust:[[1224,530,264,148],[1224,688,264,113],[1224,815,264,77],[1224,902,264,114]]
});
// A solid, round-ended luminous filament inside the photographed light.
function filament(c,x,y,len,width,hue,alpha=1){
 if(len<=0)return;
 c.save();c.globalAlpha=alpha;c.lineCap='round';
 for(const [factor,pigment] of [[2.4,hue+'45'],[1.35,hue],[.65,'#fffbf6']]){
  c.strokeStyle=pigment;c.lineWidth=Math.max(.55,width*factor);
  c.beginPath();c.moveTo(x,y);c.lineTo(x,y-len);c.stroke();
 }
 c.restore();
}
function projectorOptics(c,A,w,h,t,L,bass,high,m,styledCaption){
 const u=Math.min(w,h),narrow=w<h*.9,P=A('hero'),R=A('reel'),art=A('light-art'),[pw,ph]=fit(P,w*(narrow?.90:.62),h*.88);
 const bx=w*(narrow?.43:.304),by=h*(narrow?.55:.544),left=bx-pw*.964,top=by-ph*.433,reach=w-bx+u*.015,slope=-h*(narrow?.060:.145);
 // Actual light cone and all 64 spectrum columns share the lens origin and perspective.
 const lens=ph*.091;
 c.save();c.globalCompositeOperation='screen';
 for(let j=0;j<12;j++){
  const k=j/11,near=lens*(.94+.16*k),far=near+h*(narrow?.19:.281)*(.3+.7*k);
  const g=c.createLinearGradient(bx,by,w,by+slope);
  g.addColorStop(0,'#ffe0aa');g.addColorStop(.36,'#ffb56086');g.addColorStop(1,'#f9954300');
  c.fillStyle=g;c.globalAlpha=.14;
  c.beginPath();c.moveTo(bx,by-near);c.lineTo(w,by+slope-far);c.lineTo(w,by+slope+far);c.lineTo(bx,by+near);c.fill();
 }c.restore();
 if(art){
  // Shafts originate across the full aperture. Dust density drifts
  // slowly while the optical spectrum brightens each sector.
  c.save();c.globalCompositeOperation='screen';
  for(let j=0;j<19;j++){
   const f=j/18,axis=f*2-1,edge=by+lens*.91*axis;
   const v=L[Math.round(f*63)],end=by+slope+h*(narrow?.18:.309)*axis;
   const g=c.createLinearGradient(bx,by,w,by+slope);
   g.addColorStop(0,'#fffad5');g.addColorStop(.62,'#ffcb7a8b');g.addColorStop(1,'#ffb76100');
   c.globalAlpha=(.049+.112*v)*(.71+.28*wind(t*.79,j));
   c.fillStyle=g;c.beginPath();c.moveTo(bx,edge-lens*.076);c.lineTo(w,end-h*.021);
   c.lineTo(w,end+h*.023);c.lineTo(bx,edge+lens*.076);c.fill();
  }
  c.restore();
  const bw=reach*1.045,bh=h*(narrow?.49:.86),r=PROJECTOR_LIGHT_REGIONS.beam;
  c.save();c.translate(bx,by);c.transform(1,slope/reach,0,1,0,0);c.globalAlpha=.62+.12*bass+.04*wind(t,8);
  // Feather the diffuse plate inside the aperture instead of letting
  // a rectangular texture light the housing behind the lens.
  c.beginPath();c.moveTo(0,-lens);c.lineTo(bw,-bh*.49);c.lineTo(bw,bh*.45);c.lineTo(0,lens);c.closePath();c.clip();
  c.drawImage(art,...r,-bw*.024,-bh*.594,bw,bh);c.restore();
  for(let i=0;i<64;i++){
   const f=(i+1)/65,v=spectrumSpill(L,i,.24),p=.13+.87*f,x=bx+reach*f,y=by+slope*f,env=.18+.82*Math.exp(-(((f-.81)/.231)**2)),len=u*(.004+.312*v*env*(.207+.88*seed(i+123)))*p,bw2=Math.max(.65,u*(.011+.022*p)*(.65+.35*seed(i+33))),index=(i*5)%8,r=PROJECTOR_LIGHT_REGIONS.columns[index],coreX=[84,236,379,536,684,846,995,1120][index];
   c.save();c.globalCompositeOperation='screen';c.globalAlpha=.18+.82*v;
   c.drawImage(art,...r,x-bw2*.5,y-len,bw2,len*1.26);
   c.globalAlpha=.17+.83*v;const coreW=Math.max(.6,u*(.0016+.0035*p));c.drawImage(art,coreX-6,506,12,388,x-coreW*.5,y-len,coreW,len);
   filament(c,x,y,len,u*(.0014+.0034*p),'#ffbe70',.38+.62*v);
   // Fine specular tips float just above the projected grain.
   if(v>.19){
    const peak=y-len-u*.006*p;
    ellipse(c,x,peak,u*.0021,u*.0037,'#fff4c0',v);
    glow(c,x,peak,u*.021*p,'#ffbd61',v*.41);
   }
   c.globalAlpha=.11+.29*v;c.drawImage(art,...r,x-bw2*.35,y,bw2*.7,len*.49);c.restore();
  }
  // The light interacts with actual original dust clouds and independent grains.
  c.save();c.globalCompositeOperation='screen';
  for(let i=0;i<17;i++){
   const p=frac(seed(i+321)+t*(.045+.045*seed(i+17))),x=bx+reach*p,y=by+slope*p+((seed(i+91)-.5)*2)*h*.29*p+Math.sin(t*.82+i)*u*.012*p;
   const sz=u*(.065+.15*p),opacity=Math.sin(PI*p)*(.24+.21*high);inkAsset(c,art,PROJECTOR_LIGHT_REGIONS.dust[i%4],x,y,sz,sz*.48,opacity,wind(t,i)*.15);
  }
  // Larger grains drift through the focal plane at different distances.
  for(let i=0;i<62;i++){
   const p=frac(seed(i+778)+t*(.039+.072*seed(i+53))),x=bx+reach*p;
   const y=by+slope*p+h*p*(.53*(seed(i+201)-.5)+.027*Math.sin(i+t*1.3));
   const sharp=.5+.5*Math.sin(i*1.68+t*1.52),r=u*(.001+.005*p*sharp);
   const a=Math.sin(PI*p)*(.32+.57*sharp);
   glow(c,x,y,r*4,'#ffae49',a*.67);
   ellipse(c,x,y,r,r,'#ffe2ad',a);
  }
  c.fillStyle='#ffe0a2';for(let i=0;i<310;i++){
   const p=frac(seed(i+905)+t*(.036+.047*seed(i+713))),f=seed(i+123),x=bx+reach*p,y=by+slope*p+(2*seed(i+992)-1)*h*.30*p+Math.sin(t*.92+i)*u*.012*p;
   c.globalAlpha=Math.sin(PI*p)*(.19+.71*f)*(.64+.36*Math.sin(t*1.34+i)**2);c.beginPath();c.arc(x,y,Math.max(.4,u*(.001+.0036*f)*p),0,TAU);c.fill();
  }c.restore();
 }else {const beam=c.createLinearGradient(bx,by,w,by);beam.addColorStop(0,'#fff2cc');beam.addColorStop(1,'#7e3a1410');c.fillStyle=beam;c.beginPath();c.moveTo(bx,by);c.lineTo(w,by+slope-h*.23);c.lineTo(w,by+slope+h*.24);c.closePath();c.fill();}
 // The wheel rotates around its central physical axle; body and lens remain fixed.
 const reel=u*(narrow?.58:.56);sprite(c,R,left+pw*.66,top-ph*.085,reel,reel,t*.66,1);
 sprite(c,P,left,top,pw,ph,0,1,0,0);
 glow(c,bx,by,lens*2.15,'#ffbb65dc',.8+.18*bass);
 ellipse(c,bx-ph*.007,by,lens*.39,lens,'#ffbd67',.98);
 ellipse(c,bx-ph*.005,by,lens*.326,lens*.952,'#fff8dc');
 const b={x:w*.245,y:h*.85,w:w*.40,h:h*.075,size:u*.043,safeInk:true},style={color:'#fff7eb',font:'Arial, sans-serif',weight:600,align:'left'};
 styledCaption(c,m,'track',b,[style]);styledCaption(c,m,'artist',{...b,y:h*.918,size:u*.031,h:h*.055},[{...style,weight:400,italic:true}]);
 if(m.track||m.artist){c.save();c.strokeStyle='#ffe7b0';c.globalAlpha=.49;c.lineWidth=Math.max(.7,u*.0013);c.beginPath();c.moveTo(w*.045,h*.957);c.lineTo(w*.30,h*.957);c.stroke();c.restore();}
}
export const WOLF_FROST_REGIONS=Object.freeze({
 spikes:[[21,14,180,660],[210,14,182,660],[402,14,184,660],[595,14,184,660],[787,14,184,660],[979,14,184,660],[1170,14,184,660],[1358,14,178,660]],
 mist:[[0,702,390,318],[404,702,365,318],[782,702,369,318],[1166,702,370,318]]
});
// Optical spill between adjacent stems, while preserving isolated peaks.
function spectrumSpill(L,i,amount){
 const v=L[i],left=L[Math.max(0,i-1)],right=L[Math.min(L.length-1,i+1)];
 return Math.max(v,amount*Math.sqrt((left*left+right*right)*.5));
}
// A narrow, asymmetric glass facet with a hot core and a separate foot.
// The two silhouettes use different taper, bevel and afterglow profiles.
function frostNote(c,x,y,width,height,foot,dragon){
 const tint=dragon?'#48dcff':'#91c6ff';
 c.save();c.translate(x,y);c.scale(width,height);
 const g=c.createLinearGradient(-.5,0,.5,0);
 for(const [f,color] of [[0,tint+'22'],[.23,tint+'bf'],[.43,'#ffffff'],[.62,'#e0ffff'],[1,tint+'33']])g.addColorStop(f,color);
 c.fillStyle=g;c.beginPath();c.moveTo(-.48,.03);c.lineTo(-.33,-.93);
 c.lineTo(dragon?.16:-.09,-1);c.lineTo(.33,dragon?-.79:-.97);c.lineTo(.48,.03);c.closePath();c.fill();
 c.restore();c.save();c.translate(x,y);
 const q=c.createLinearGradient(0,0,0,foot);
 q.addColorStop(0,'#edffff');q.addColorStop(.31,tint+'bc');q.addColorStop(1,tint+'00');
 c.fillStyle=q;c.beginPath();c.moveTo(-width*.45,-.3);c.lineTo(width*.45,-.3);
 c.lineTo(width*.12,foot);c.lineTo(-width*.18,foot*.67);c.fill();c.restore();
}
// Root, two tangents and tip in the 600×400 source frame. The blue
// undercoat stays on the neck while the tips lag behind each gust.
const maneLocks=[
 [354,44,312,47,290,94,251,80],[321,76,268,72,261,129,200,113],
 [299,105,237,132,213,92,148,135],[261,126,183,123,215,175,129,176],
 [231,156,156,220,134,146,76,192],[221,184,168,224,99,192,59,234],
 [190,221,113,206,138,290,55,278],[170,245,101,289,117,315,39,316]
];
function maneThreads(c,t,disp,pw,ph){
 c.save();c.scale(pw/600,ph/400);c.lineCap='round';
 for(let i=0;i<maneLocks.length;i++){
  const [x,y,bx,by,cx,cy,tx,ty]=maneLocks[i];
  const anchor=h=>disp(h/400)*600/pw;
  const gust=wind(t*.89,i)*8,tail=wind(t*.89-.38,i)*13;
  const sx=x+anchor(y),b=bx+anchor(by),m=cx+anchor(cy),end=tx+anchor(ty);
  for(let j=0;j<9;j++){
   const f=j/8-.5,k=i*11+j,spread=f*(14+8*seed(k));
   c.beginPath();c.moveTo(sx,y+spread*.37);
   c.bezierCurveTo(b,by+spread*.63+gust*.29,m,cy+spread+gust,end+17*seed(k+88),ty+spread+tail+3*wind(t,k));
   c.lineWidth=.35+.64*seed(k+2);c.strokeStyle=j%4?'#80bcff':'#d9f6ff';
   c.globalAlpha=(.1+.35*seed(k+51))*(1-.82*Math.abs(f));c.stroke();
  }
 }
 c.restore();
}
function wolfFrost(c,A,w,h,t,L,bass,mid,high){
 const u=Math.min(w,h),narrow=w<h*.90,P=A('hero'),F=A('frost-art'),forest=A('forest'),[pw,ph]=fit(P,w*(narrow?1.075:.98),h*(narrow?.98:.968)),x=w*(narrow?.355:.48),y=h*(narrow?.52:.554),left=x-pw*.5,top=y-ph*.5,q=wind(t,4)*u*.014;
 // The whole skull tilts slowly as the lower neck stays anchored. Fine mane
 // slices bend independently, without deforming the skull into a generic zoom.
 flexible(c,A('detail'),left+pw*.30,top+ph*.43,pw*.66,ph*.75,t,u*.024,4,.67);
 const gaze=portraitLook(t,13.8);
 const angle=wind(t,2)*.036-.106*gaze+.018*Math.sin(t*1.06);
 const disp=f=>(q+.016*u*gaze)*(1-smooth(.3,.95,f))-.026*u*Math.sin(PI*smooth(.42,.97,f));
 glow(c,w*.909,h*.154,u*.225,'#8ecaff',.27+.11*high);
 if(P){
  const [iw,ih]=dims(P),N=32;
  c.save();c.translate(x,y+ph*.30);c.rotate(angle);c.translate(-x,-y-ph*.30);
  for(let i=0;i<N;i++){const f=i/N,g=(i+1)/N,py=top+ph*f,dy=ph/N,sy=ih*f,sh=Math.min(ih-sy,ih/N+.25),d0=disp(f),d1=disp(g);c.save();c.transform(1,0,(d1-d0)/dy,1,left+d0,py);c.drawImage(P,0,sy,iw,sh,0,0,pw,dy+.5);c.restore();}
  c.save();c.translate(left,top);maneThreads(c,t,disp,pw,ph);c.restore();
  // Eye glow follows the actual original eye position under the same head transform.
  const ey=top+ph*(357/1024),ex=left+pw*(1218/1536)+disp(357/1024),blink= Math.max(0,1-Math.abs(frac((t+.8)/5.8)-.48)/.022);
  glow(c,ex,ey,u*.067,'#5fc9ffcb',(.68+.31*high)*(1-blink));
  if(blink>.01){c.save();c.globalAlpha=blink;c.beginPath();c.ellipse(ex,ey,pw*.016,ph*.009,-.17,0,TAU);c.clip();c.drawImage(P,iw*.757,ih*.315,iw*.039,ih*.026,ex-pw*.026,ey-ph*.014,pw*.052,ph*.028);c.restore();}
  c.restore();
 }
 if(F){
  // Round ice cores with textured halos trace the curve of the animal's mane.
  // Vary orientation, width, mirrored roots and bloom by frequency, not colour.
  // A shallow shelf below the shoulder falls away at the throat.
  // Keep the spectrum registered to the lower neck as the muzzle rises.
  c.save();c.translate(x,y+ph*.30);c.rotate(angle);c.translate(-x,-y-ph*.30);
  const ridge=f=>top+ph*(.662-.088*Math.sin(PI*f)+.046*smooth(.59,1,f));
  const start=Math.max(w*.018,left+pw*.023),end=Math.min(w*.89,left+pw*.713),pitch=(end-start)/40;
  for(let i=0;i<=40;i++){
   const f=i/40,xx=start+pitch*i,yy=ridge(f),v=spectrumSpill(L,Math.round(f*63),.44);
   const env=.11+.68*Math.sin(PI*f)+.37*Math.exp(-(((f-.84)/.13)**2));
   const ht=u*(.008+env*(.054+.31*v)*(.47+.64*seed(i+125)));
   const down=u*(.011+(.015+.131*smooth(.28,1,f))*(.41+.72*v));
   glow(c,xx,yy,u*.069,'#47a5ff',.14+.26*v);
   c.save();c.globalCompositeOperation='screen';c.globalAlpha=.45+.49*v;
   c.drawImage(F,...WOLF_FROST_REGIONS.spikes[i%8],xx-pitch*.86,yy-ht,pitch*1.72,ht);
   c.restore();frostNote(c,xx,yy,pitch*.72,ht,down,false);
  }
  c.restore();c.save();c.globalCompositeOperation='screen';
  // Diffuse light scattered behind the near trees.
  for(let j=0;j<9;j++){
   const f=j/8;
   glow(c,w*f,h*(.82+.045*wind(t*.47,j)),u*.199,'#93c9ed',.29+.09*wind(t*.3,j+11));
  }
  // Independent wind-borne frost, low fog and small breath wisps at the muzzle.
  for(let i=0;i<11;i++){const p=frac(seed(i+18)+t*(.04+.035*seed(i+31))),xx=w*(-.15+1.3*p),yy=h*((narrow?.73:.80)+.08*seed(i+123))+Math.sin(t*.37+i)*u*.035,sz=u*(.31+.38*seed(i+67));inkAsset(c,F,WOLF_FROST_REGIONS.mist[i%4],xx,yy,sz,sz*.47,Math.sin(PI*p)*(.48+.07*wind(t*.41,i)),wind(t,i)*.08);}
  // Exhaled vapour keeps the muzzle position at emission, then drifts.
  for(let i=0;i<4;i++){
   const p=frac(t/4.8-i*.047);if(p>.44)continue;
   const age=p*4.8,at=t-age,f=p/.44,look=portraitLook(at,13.8);
   const a=wind(at,2)*.036-.106*look+.018*Math.sin(at*1.06);
   const dx=pw*.448+u*(.014*wind(at,4)+.016*look)*(1-smooth(.3,.95,.542))-.026*u*Math.sin(PI*smooth(.42,.97,.542));
   const dy=ph*(.542-.8),sz=u*(.049+.202*f);
   const xx=x+dx*Math.cos(a)-dy*Math.sin(a)+u*.19*f;
   const yy=y+ph*.30+dx*Math.sin(a)+dy*Math.cos(a)-u*.074*f*f+u*.01*f*wind(t,i);
   inkAsset(c,F,WOLF_FROST_REGIONS.mist[i],xx,yy,sz,sz*.47,Math.sin(PI*f)*.34,-.2*f);
  }
  c.restore();
 }
 // Two layers of distant spruce give the lower mist a ragged skyline.
 for(let row=0;row<2;row++){
  c.save();c.fillStyle=row?'#091428':'#213750';c.globalAlpha=row?.81:.62;
  c.beginPath();
  for(let i=0;i<61;i++){
   const px=w*(i+seed(i+14*row))/61,py=h*(.946+.052*row);
   const height=u*(.023+.157*seed(i+149+row*73)**2)*(.61+.39*Math.cos(px/w*TAU)**2);
   for(let j=0;j<5;j++){
    const y=py-height*(1-.149*j),dx=height*(.041+.024*j);
    c.moveTo(px,y);c.lineTo(px-dx,y+height*.39);c.lineTo(px+dx,y+height*.37);c.closePath();
   }
  }
  c.fill();c.restore();
 }
 if(forest){c.save();c.globalAlpha=.96;c.drawImage(forest,0,h*(narrow?.65:.606),w,h*(narrow?.35:.394));c.restore();}
 dust(c,t,w,h,{count:57,color:'#a9defb',speed:.024,top:.21,bottom:.85,alpha:.26});shade(c,w,h,.15);
}
export const DRAGON_CRYSTAL_REGIONS=Object.freeze([
 [15,5,175,530],[190,5,140,530],[330,5,150,530],[480,5,135,530],[615,5,140,530],
 [755,5,145,530],[900,5,150,530],[1050,5,150,530],[1200,5,170,530],[1370,5,166,530]
]);
function silverDrift(c,art,x,y,maxW,maxH,t,phase,amp,angle,alpha){
 if(!art)return;const [w,h]=fit(art,maxW,maxH),[iw,ih]=dims(art),N=16;
 c.save();c.translate(x,y);c.rotate(angle+wind(t,phase)*.04);c.globalAlpha*=alpha;
 const off=f=>amp*Math.sin(t*.72+f*TAU*.65+phase)*(.25+.75*Math.sin(PI*f));
 for(let j=0;j<N;j++){const f=j/N,g=(j+1)/N,dx=w/N,dy=off(g)-off(f);c.save();c.transform(1,dy/dx,0,1,-w/2+w*f,-h/2+off(f));c.drawImage(art,iw*f,0,Math.min(iw-iw*f,iw/N+.3),ih,0,0,dx+.55,h);c.restore();}c.restore();
}
const hornRidges=[
 [213,55,160,47,151,1,109,9],[232,54,205,44,197,21,203,10],
 [267,56,255,32,230,33,235,15],[320,46,290,31,270,22,278,3],
 [361,75,332,55,324,25,306,20]
];
function dragonCrystals(c,A,w,h,t,L,bass,mid,high){
 const u=Math.min(w,h),narrow=w<h*.90,P=A('hero'),C=A('crystal-art'),[pw,ph]=fit(P,w*(narrow?1.11:.98),h*(narrow?.98:.971)),x=w*(narrow?.46:.503),y=h*(narrow?.52:.553),left=x-pw*.5,top=y-ph*.5;
 silverDrift(c,A('detail'),w*.19,h*(narrow?.46:.30),w*.78,u*.45,t,0.5,u*.035,-.53,.31);
 silverDrift(c,A('detail2'),w*.64,h*.42,w*.74,u*.36,t,2.1,u*.022,.26,.26);
 const bend=wind(t,4)*u*.019,angle=.084*Math.sin(.58*t+.27*Math.sin(t*.33))+.041*Math.sin(.861*t+.33),dx=f=>bend*smooth(.54,.98,f);
 c.save();c.translate(x,y+ph*.33);c.rotate(angle);c.translate(-x,-y-ph*.33);
 if(P){
  const [iw,ih]=dims(P),N=32;
  for(let j=0;j<N;j++){const f=j/N,g=(j+1)/N,py=top+ph*f,dh=ph/N,sy=ih*f,sh=Math.min(ih-sy,ih/N+.20);c.save();c.transform(1,0,(dx(g)-dx(f))/dh,1,left+dx(f),py);if(f<.34)c.filter='contrast('+(1+.43*(1-smooth(.14,.34,f)))+')';
   c.drawImage(P,0,sy,iw,sh,0,0,pw,dh+.5);c.restore();}
  // Five ridgelines share the same projected coordinates as the skull.
  // A narrow travelling glint follows each curved edge from root to tip.
  c.save();c.translate(left,top);c.scale(pw/600,ph/400);c.lineCap='round';
  for(let j=0;j<hornRidges.length;j++){
   const [ax,ay,bx,by,cx,cy,ex,ey]=hornRidges[j];
   const k=.5+.43*Math.sin(t*.94-j*.82);
   const light=c.createLinearGradient(ax,ay,ex,ey);
   light.addColorStop(0,'#7799c900');light.addColorStop(k-.065,'#88cfff24');
   light.addColorStop(k,'#e4fcffda');light.addColorStop(k+.065,'#98dfff33');light.addColorStop(1,'#ceecff70');
   c.beginPath();c.moveTo(ax,ay);c.bezierCurveTo(bx,by,cx,cy,ex,ey);
   c.lineWidth=j?1.35:2.3;c.strokeStyle=light;c.stroke();
  }
  c.restore();
  // Raking light catches the ridges, in the same transform as the skull.
  c.save();c.globalCompositeOperation='screen';
  for(const [f,g] of [[.26,.16],[.39,.18],[.52,.22],[.63,.25]]){
   glow(c,left+pw*f+dx(g),top+ph*g,u*.081,'#94cfff',.19+.06*wind(t*.48,f*7));
  }
  c.restore();
  const eyeF=369/1024,ex=left+pw*(1104/1536)+dx(eyeF),ey=top+ph*eyeF;glow(c,ex,ey,u*.065,'#19d9ffaf',.65+.34*high);
  glow(c,left+pw*.805+dx(.49),top+ph*.49,u*.075,'#36dfff7b',.22+.65*bass);
 }
 // Tangent-anchored, individually faceted crystal blades. The band arc follows
 // the curved neck, never crosses the eye or snout, and has no generic bars.
 const curve=f=>.79-.28*Math.sin(PI*f)+.044*f;
 // Each crystal shares the slow displacement of the mane.
 for(let i=0;i<26;i++){
  const f=i/25,fy=.36-.17*Math.sin(PI*f)+.078*f,px=left+pw*(.14+.49*f)+dx(fy),py=top+ph*fy;
  const tip=u*(.024+.096*seed(i+92)),slope=-.61+.88*f;
  c.save();c.translate(px,py);c.rotate(slope);
  c.beginPath();c.moveTo(-tip*.23,0);c.lineTo(-tip*.41,-tip);c.lineTo(tip*.13,0);
  c.fillStyle='#8ddfff30';c.fill();
  c.lineWidth=Math.max(.45,u*.0016);c.strokeStyle='#d5faff82';c.stroke();c.restore();
 }
 if(C){
  c.save();c.globalCompositeOperation='screen';
  for(let i=0;i<=39;i++){
   const f=i/39,v=spectrumSpill(L,Math.round(f*63),.39);
   const start=Math.max(.122,(w*.066-left)/pw),fx=lerp(start,.665,f);
   const fy=curve(f);
   const xx=left+pw*fx+dx(fy),yy=top+ph*fy,pitch=pw*(.665-start)/39;
   const env=.034+.966*Math.sin(PI*f)**1.3*(1-.62*f);
   const ht=u*(.006+env*(.07+.41*v)*(.55+.56*seed(86+i)));
   const foot=u*(.005+env*(.031+.192*v)*(.5+.49*seed(48+i)));
   c.globalAlpha=.33+.46*v;
   c.drawImage(C,...DRAGON_CRYSTAL_REGIONS[i%10],xx-pitch*.92,yy-ht,pitch*1.84,ht);
   c.globalAlpha=1;frostNote(c,xx,yy,pitch*.73,ht,foot,true);
   if(i%3===0)glow(c,xx,yy,pitch*3.8,'#49dcff',env*(.17+.32*v));
  }c.restore();
 }
 c.restore();
 silverDrift(c,A('detail3'),w*.23,h*(narrow?.75:.85),w*.82,u*.42,t,4.1,u*.036,.28,.33);
 silverDrift(c,A('detail4'),w*.71,h*(narrow?.85:.90),w*.82,u*.50,t,5.7,u*.041,-.17,.27);
 dust(c,t,w,h,{count:47,color:'#caefff',speed:.033,top:.15,bottom:.86,alpha:.22});shade(c,w,h,.19);
}
export const PLANET_MAGMA_REGIONS=Object.freeze({
 jets:[[42,40,145,605],[192,240,129,405],[334,3,153,642],[490,160,151,485],[652,331,115,314],[779,60,139,585],[922,245,143,400],[1069,0,163,645],[1243,300,109,345],[1362,75,151,570]],
 cracks:[[20,680,725,157],[772,680,755,157],[15,860,730,158],[770,862,760,155]]
});
function planetMagma(c,A,w,h,t,L,bass,mid,high,beat){
 const u=Math.min(w,h),narrow=w<h*.9,x=w*.5,y=h*.485,P=A('hero'),R=A('rocks'),F=A('magma-art'),M=A('crack-mask'),size=Math.min(w*(narrow?.93:.66),u*.862),rot=wind(t,4)*.043,burst=.34+.24*wind(t*.34,11);
 glow(c,x,y,size*.79,'#d8402135',.67+.09*wind(t,5));
 // Independent tumbling fragments: different depths, phases, paths and radius.
 const D=A('debris'),rocks=(front)=>{for(let i=0;i<78;i++){
  if((i%3===0)!==front)continue;
  const a=seed(i+303)*TAU+wind(t,i+3)*.04+t*(seed(i+19)-.5)*.037,depth=seed(i+505),rr=size*(.49+.378*depth)+u*(.012+.055*depth)*burst+u*.014*wind(t,i+5),xx=x+Math.cos(a)*rr,yy=y+Math.sin(a)*rr*(narrow?.98:.93),sz=u*(i<24?.019+.058*seed(i+12)**2:.012+.037*seed(i+111)**2),rot=seed(i+19)*TAU+t*(seed(i+89)-.5)*.22,al=(front?.95:.55+.35*depth);
  if(D&&i>=24)tile(c,D,(i-24)%12,4,xx,yy,sz,sz,rot,al);else if(R)tile(c,R,i%24,6,xx,yy,sz,sz,rot,al);
 }};
 rocks(false);
 // Backlit shards follow a tilted debris belt, even in silence.
 for(let j=0;j<135;j++){
  const z=seed(j+784),a=TAU*seed(j+214)+t*(.006+.014*z);
  const d=size*(.48+.33*seed(j+28)),radius=u*(.001+.014*z**4);
  const px=x+Math.cos(a)*d,py=y+Math.sin(a)*d*.66-(px-x)*.29;
  c.save();c.translate(px,py);c.rotate(a+.095*t*(z-.5));c.scale(radius,radius);
  c.beginPath();c.moveTo(-1,0);c.lineTo(-.25,-1);c.lineTo(.86,-.58);c.lineTo(.46,.71);c.closePath();
  c.fillStyle='#090911';c.fill();c.beginPath();c.moveTo(-1,0);c.lineTo(-.25,-1);c.lineTo(.29,-.79);
  c.strokeStyle=j%4?'#bbabb2':'#ff5a14';c.globalAlpha=.42+.5*z;c.lineWidth=.24;c.stroke();c.restore();
 }
 glow(c,x-size*.296,y-size*.27,size*.54,'#b8d6ff',.38);
 sprite(c,P,x,y,size,size,rot,1);
 c.save();c.globalCompositeOperation='screen';
 glow(c,x-size*.25,y-size*.315,size*.344,'#c4d3dc',.37+.03*wind(t*.46,3));
 c.restore();
 // The glowing surface is a pixel-registered mask of the authored magma veins.
 if(M){c.save();c.globalCompositeOperation='screen';sprite(c,M,x,y,size,size,rot,.58+.14*wind(t,3));c.restore();}
 // A second, closer field crosses the rim. The orbit uses scene time only.
 if(D)for(let j=0;j<18;j++){
  const a=seed(j+604)*TAU+.042*wind(t*.64,j),d=size*(.465+.086*seed(j+82));
  const span=size*(.048+.089*seed(j+71));
  tile(c,D,j%12,4,x+Math.cos(a)*d,y+Math.sin(a)*d,span,span,a+.13*wind(t,j),.96);
 }
 rocks(true);
 // Larger rupture fragments are released near opposite fissure ends, while
 // the distant dust field remains independently phased.
 if(D){const sites=[[.48,-.32],[.37,-.46],[.24,-.55],[.55,-.12],[.62,.09],[-.50,.26],[-.39,.43],[-.24,.54],[-.56,-.18],[.18,.54],[-.13,-.55],[.51,.32]];
 for(let i=0;i<sites.length;i++){const [rx,ry]=sites[i],p=1+.12*burst+.06*wind(t,i+65),xx=x+size*rx*p,yy=y+size*ry*p,sz=u*(.049+.068*seed(i+91));tile(c,D,i,4,xx,yy,sz,sz,t*(i%2?-.13:.16)+seed(i+31)*TAU,.90);}}
 for(let i=0;i<4;i++){const a=-.62+i*1.83+t*(i%2?-.012:.017)+wind(t,9+i)*.07,s=u*(.075+.075*seed(i+42)),vx=Math.cos(a),vy=Math.sin(a)*.94,rMax=Math.min((w*.48-s*.66)/Math.max(.01,Math.abs(vx)),(h*.46-s*.66)/Math.max(.01,Math.abs(vy))),r=Math.min(size*(.55+.11*seed(i+20))+u*.04*burst,rMax),q=x+vx*r,z=y+vy*r;sprite(c,A(['fragment','fragment2','fragment3','fragment4'][i]),q,z,s,s,t*(i%2?-.12:.18)+i*.8,.92);}
 if(F){
  c.save();c.globalCompositeOperation='screen';
  const half=w*.49,base=f=>y+u*(.021*Math.sin(f*TAU*.87+t*.23)+.013*(f-.5));
  // Four genuine molten fissures unite the horizontal energy band.
  for(let j=0;j<4;j++){const f=(j+.5)/4,r=PLANET_MAGMA_REGIONS.cracks[(j+2)%4],xx=x-half+2*half*f;inkAsset(c,F,r,xx,base(f),w*.26,u*(.022+.018*bass),.48+.36*bass,wind(t,j)*.009);}
  for(let i=0;i<64;i++){
   const f=i/63,v=spectrumSpill(L,i,0.19),xx=x-half+2*half*f,yy=base(f),env=.09+.91*Math.exp(-(((f-.52)/.207)**2)),height=u*(.003+.186*v*env*(.3+.74*seed(i+99))),width=u*(.010+.033*v)*(.67+.33*seed(i+16)),index=(i*7+Math.floor(seed(i+29)*10))%10,r=PLANET_MAGMA_REGIONS.jets[index],coreX=[113,257,414,565,709,847,997,1156,1299,1429][index];
   c.save();c.translate(xx,yy);c.rotate((seed(i+8)-.5)*.07);c.globalAlpha=.24+.75*v;c.drawImage(F,...r,-width*.5,-height,width,height+u*.004);c.globalAlpha=.20+.80*v;const coreW=u*(.0017+.0050*v);c.drawImage(F,coreX-8,r[1],16,r[3],-coreW*.5,-height,coreW,height);
   const down=height*(.08+.23*Math.sin(PI*f));c.globalAlpha=.11+.42*v;c.scale(1,-1);c.drawImage(F,...r,-width*.36,-down,width*.72,down);c.restore();
   // Hot centre and cooling debris share a single fissure.
   glow(c,xx,yy,u*.049,'#ff2211',v*env*.71);
   filament(c,xx,yy,height*.97,u*.0071,'#ff5738',.27+v*.73);
   const age=frac(seed(i+43)+t*(.49+.33*seed(i+24)));
   if(v>.1)glow(c,xx+u*.016*Math.sin(i+age*5),yy-height-u*.061*age,u*.009,'#ffb775',v*Math.sin(PI*age));
   if(v>.04&&(i%4===0||v>Math.max(L[Math.max(0,i-1)],L[Math.min(63,i+1)])+.27))glow(c,xx,yy,u*.036,'#ff3d1f6e',.21+.6*v);
  }
  // Independent hot debris leaves the suspension zone and cools/dissolves.
  c.fillStyle='#ffb37f';for(let i=0;i<132;i++){
   const f=frac(seed(i+10)+t*(.043+.11*seed(i+111))),a=seed(i+98)*TAU,r=size*(.40+.85*f)+u*.06*burst,xx=x+Math.cos(a)*r,yy=y+Math.sin(a)*r*.85;
   c.globalAlpha=Math.sin(PI*f)*(.18+.55*high)*(.55+.45*seed(i+100));c.beginPath();c.arc(xx,yy,Math.max(.30,u*(.0006+.0031*seed(i+21))*(1-.5*f)),0,TAU);c.fill();
  }c.restore();
 }
 shade(c,w,h,.22);
}
export const KATANA_OPTIC_REGIONS=Object.freeze({
 rays:[[27,8,152,690],[183,10,149,690],[338,14,131,684],[472,5,148,695],[626,3,140,697],[783,10,148,688],[936,5,143,695],[1088,3,149,695],[1240,6,144,692],[1389,8,147,690]],
 streaks:[[18,706,1310,79],[246,792,834,64],[26,860,1488,77],[242,946,746,70]]
});
// Authored blade registration measured on opaque steel pixels: source x,
// upper edge and cutting edge in the actual 1536×1024 original artwork.
export const KATANA_BLADE_EDGE=Object.freeze([[40,944,962],[100,915,959],[150,891,948],[200,867,932],[300,818,894],[400,767,850],[500,713,803],[600,657,752],[700,599,698],[800,538,640],[900,474,579],[1000,408,513],[1100,339,445],[1138,312,419]]);
function katanaOptics(c,A,w,h,t,L,bass,mid,high){
 const u=Math.min(w,h),narrow=w<h*.9,P=A('hero'),F=A('optics'),pw=w*(narrow?1.50:1.17),ph=pw*2/3,cx=w*(narrow?.43:.48),cy=h*(narrow?.51:.474)+u*.003*wind(t,2),rot=(narrow?.035:.14)+wind(t,5)*.009,cs=Math.cos(rot),sn=Math.sin(rot);
 const world=(sx,sy)=>{const x=(sx/1536-.5)*pw,y=(sy/1024-.5)*ph;return {x:cx+x*cs-y*sn,y:cy+x*sn+y*cs};};
 const edge=(sx)=>{let j=0;while(j<KATANA_BLADE_EDGE.length-2&&KATANA_BLADE_EDGE[j+1][0]<sx)j++;const a=KATANA_BLADE_EDGE[j],b=KATANA_BLADE_EDGE[j+1],f=clamp((sx-a[0])/(b[0]-a[0]));return [lerp(a[1],b[1],f),lerp(a[2],b[2],f)];};
 const point=(sx,inside=.05)=>{const [top,bottom]=edge(sx);return world(sx,lerp(bottom,top,inside));};
 let start=40;while(start<1100&&point(start).x<w*.023)start+=5;
 let end=1130;while(end>start+40&&point(end).x>w*.975)end-=5;
 // Reflective lacquer and separately anchored branches/flowers.
 // Far petals are occluded by the blade. Nearby petals land on the water.
 for(let i=0;i<24;i++){
  const f=frac(seed(i+52)+t*(.023+.045*seed(i+33))),z=seed(i+119);
  const px=w*(.061+.92*seed(i+11)+.061*Math.sin(TAU*f+i)),py=h*(.71*f-.02);
  const len=u*(.015+.039*z);
  sprite(c,A(i%2?'petal':'petal2'),px,py,len,len*(.52+.45*Math.sin(9*f+i)**2),f*5+i,.63*Math.sin(PI*f));
 }
 const shore=narrow?.69:.71;surface(c,A('floor'),w,h,shore,t,.88,true);
 sprite(c,A('branch'),-w*.03,h*(narrow?.28:.33),w*.56,u*.32,-.16+wind(t,5)*.025,.78,0,.70);
 for(let i=0;i<5;i++){const s=u*(.09+.015*(i%2));tile(c,A('sprigs'),i,5,w*(.09+.062*i),h*(.24+.019*Math.sin(i)),s,s,-.36+wind(t,i+2)*.055,.86,.18,.8);}
 // The blade is a real independent sprite, not a painted waveform overlay.
 if(P){c.save();c.translate(cx,cy);c.rotate(rot);c.drawImage(P,-pw*.5,-ph*.5,pw,ph);c.restore();}
 if(F){
  c.save();c.globalCompositeOperation='screen';
  c.save();c.beginPath();
  for(const side of [0,1])for(let j=0;j<=96;j++){
   const pt=point(lerp(start,end,side?1-j/96:j/96),side?.976:.014);
   if(!side&&!j)c.moveTo(pt.x,pt.y);else c.lineTo(pt.x,pt.y);
  }
  c.closePath();c.clip();
  for(let i=0;i<64;i++){
   const f=i/63,v=L[i],sx=lerp(start,end,f),p=point(sx,.048),[top,bottom]=edge(sx),face=(bottom-top)/1024*ph,env=.26+.74*Math.sin(PI*f)**.8,height=face*(.041+.92*Math.sqrt(v)*(.6+.4*env)*(.4+.6*seed(i+30))),width=u*(.008+.024*v)*(.74+.26*seed(i+18)),r=KATANA_OPTIC_REGIONS.rays[(i*7+Math.floor(seed(i+12)*10))%10];
   c.globalAlpha=.20+.80*v;c.drawImage(F,...r,p.x-width*.5,p.y-height,width,height+u*.004);
   filament(c,p.x,p.y,height,u*.0058,'#ff83cb',.6+.4*v);
   if(v>.04){
    const inner=point(sx,.043+.54*v);
    c.beginPath();c.moveTo(p.x,p.y);c.lineTo(inner.x,inner.y);c.lineWidth=u*.003;
    c.strokeStyle='#ffb7e4';c.globalAlpha=.63*v;c.stroke();
   }
   if(i%4===0&&v>.06)glow(c,p.x,p.y,u*.034,'#f6a8e36a',.23+.53*v);
   c.fillStyle='#fff6fc';c.globalAlpha=.72+.27*v;
   c.beginPath();c.arc(p.x,p.y-height,u*.0028,0,TAU);c.fill();
  }
  c.restore();
  for(let i=0;i<36;i++){
   const f=i/35,p=point(lerp(start,end,f)),ry=h*shore+(h*shore-p.y)*.54;
   if(ry>=h||p.y>=h*shore)continue;
   const v=L[Math.round(f*63)];
   c.globalAlpha=.28*v;c.drawImage(F,...KATANA_OPTIC_REGIONS.rays[i%10],p.x-u*.009,ry,u*.018,u*.078*v);
  }
  // Generated overlapping streaks make the exact cutting edge itself luminous.
  for(let i=0;i<8;i++){const a=point(lerp(start,end,i/8),.045),b=point(lerp(start,end,(i+1)/8),.045),angle=Math.atan2(b.y-a.y,b.x-a.x),span=Math.hypot(b.x-a.x,b.y-a.y)*1.44;inkAsset(c,F,KATANA_OPTIC_REGIONS.streaks[i%4],(a.x+b.x)/2,(a.y+b.y)/2,span,u*(.016+.011*bass),.63+.31*bass,angle);}
  // Actual optical glints travel along the measured cutting edge.
  for(let i=0;i<9;i++){const f=frac(seed(i+21)+t*(.065+.05*seed(i+99))),sx=lerp(start,end,f),p=point(sx,.08),q=point(Math.min(end,sx+15),.08),angle=Math.atan2(q.y-p.y,q.x-p.x),span=u*(.10+.24*seed(i+44));inkAsset(c,F,KATANA_OPTIC_REGIONS.streaks[i%4],p.x,p.y,span,u*(.011+.016*bass),Math.sin(PI*f)*(.42+.45*bass),angle);}
  c.restore();
 }
 // A glint runs along the metal collar at the end of the blade.
 const guard=point(1130,.72);
 for(let j=0;j<4;j++){
  const f=frac(.31*t+j*.25);
  const px=guard.x+u*(.006+.065*f),py=guard.y-u*.037*f;
  glow(c,px,py,u*.027,'#ffcf98',Math.sin(PI*f)*.59);
  ellipse(c,px,py,u*.003,u*.003,'#fff6e7',Math.sin(PI*f)*.85);
 }
 // Larger loose blossoms on the near reflective surface and their reflections.
 for(let i=0;i<3;i++){const f=A(['flower','flower2','flower3'][i]),xx=w*(.70+.14*i),yy=h*(.84+.045*i),sz=u*(.135+.067*i),r=-.18+i*.29+wind(t,i+11)*.025;reflection(c,f,xx,yy,sz,sz,r,.29);sprite(c,f,xx,yy,sz,sz,r,.98,.5,1);}
 for(let i=0;i<23;i++){const p=frac(seed(i+88)+t*(.032+.055*seed(i+19))),x=w*(seed(i+42)*.92+.04)+Math.sin(PI*p*2+i)*w*.048,land=h*(shore+.06+.19*seed(i+57)),fall=smooth(0,.82,p),yy=lerp(-h*.06,land,fall),sz=u*(.009+.024*seed(i+7)),a=smooth(0,.09,p)*(1-smooth(.91,1,p));tile(c,A('petals'),i%10,5,x,yy,sz,sz,Math.sin(t*.75+i)*.4+p*TAU,a*.97);}
 for(let i=0;i<2;i++){const f=A(i?'petal2':'petal'),xx=w*(.26+.25*i),yy=h*(.88+.05*i);sprite(c,f,xx,yy,u*.035,u*.035,i*.8,.90);reflection(c,f,xx,yy,u*.035,u*.035,i*.8,.23);}
 shimmer(c,w,h,h*shore,t,'#e9a4d3',.17+.12*high);shade(c,w,h,.16);
}
function sakuraBranches(c,A,w,h,u,t){
 const narrow=w<h*.9,span=w*(narrow?.83:.70),y=h*(narrow?.269:.361);
 sprite(c,A('hero'),-span*.025,y,span,u*.437,wind(t,2)*.017,1,0,.92);
 sprite(c,A('branch'),span*.15,y-u*.12,span*.61,u*.075,-.25+wind(t,5)*.06,.97,0,.82);
 const sites=[[.14,.19],[.25,.245],[.36,.28],[.48,.34],[.63,.42]];
 for(let i=0;i<sites.length;i++){
  const [x,dy]=sites[i],xx=span*x,yy=y-u*dy+wind(t,i+2)*u*.002;
  tile(c,A('sprigs'),i,5,xx,yy,u*(.053+.013*seed(i+51)),u*.057,wind(t,i+1)*.12,.95);
  for(let j=0;j<4;j++){
   const a=seed(i*4+j)*TAU+t*.16;
   sprite(c,A('flower'),xx+u*.028*Math.cos(a),yy+u*.014*Math.sin(a),u*.022,u*.021,a,.94);
  }
 }
 sprite(c,A('flower'),span*.27,y-u*.13,u*.031,u*.031,wind(t,5)*.16,.93);
}
// Moonlight is registered in normalized source coordinates, never to a
// generic baseline. The same physical ray is projected into the moving lake.
export const MOONLIGHT_REGIONS=Object.freeze({
 rays:[[38,0,287,380],[392,0,297,380],[755,0,295,380],[1110,0,300,380],[35,386,292,385],[395,386,295,385],[758,386,290,385],[1112,386,295,385]],ripples:[[2,836,357,190],[363,836,357,190],[725,836,357,190],[1086,836,359,190]]
});
export const MOON_RIDGE=Object.freeze({
 medium:{shore:.703,points:[[0.0,0.44437],[0.01159,0.44864],[0.03387,0.43866],[0.05526,0.4465],[0.07487,0.45007],[0.09537,0.4408],[0.11141,0.43367],[0.13458,0.42083],[0.15241,0.42582],[0.17558,0.43081],[0.19251,0.43509],[0.20766,0.44151],[0.22549,0.44294],[0.23975,0.45292],[0.26292,0.45863],[0.28431,0.4622],[0.29857,0.45649],[0.31283,0.46362],[0.32888,0.46933],[0.34759,0.46505],[0.36453,0.44936],[0.38503,0.44009],[0.39661,0.44722],[0.41444,0.45292],[0.43226,0.44579],[0.4492,0.44579],[0.46702,0.43581],[0.47772,0.42796],[0.4902,0.43509],[0.50624,0.42511],[0.51693,0.42867],[0.53119,0.41155],[0.54456,0.39444],[0.55793,0.38659],[0.5713,0.38659],[0.58734,0.37518],[0.6016,0.37946],[0.61586,0.39658],[0.63369,0.40514],[0.64617,0.40442],[0.66132,0.41512],[0.67469,0.42582],[0.69519,0.43509],[0.71301,0.44151],[0.72995,0.43866],[0.74421,0.43438],[0.76292,0.44151],[0.77986,0.45007],[0.79501,0.44223],[0.8164,0.43224],[0.83422,0.42796],[0.85205,0.4301],[0.87077,0.42083],[0.8877,0.41512],[0.90642,0.42653],[0.92424,0.43153],[0.94118,0.42653],[0.95811,0.43438],[0.97237,0.44223],[0.9893,0.43795],[1.0,0.43723]]},
 landscape:{shore:.746,points:[[0.0,0.46546],[0.01196,0.48247],[0.02632,0.48247],[0.05084,0.47078],[0.06639,0.46121],[0.07715,0.46227],[0.0927,0.44633],[0.10586,0.45909],[0.1238,0.47928],[0.13756,0.49947],[0.1555,0.48778],[0.16926,0.49841],[0.18301,0.50478],[0.19557,0.49309],[0.20873,0.49734],[0.21711,0.48778],[0.23266,0.47609],[0.2494,0.48778],[0.26495,0.48672],[0.27871,0.49947],[0.29187,0.50372],[0.30562,0.51966],[0.31938,0.52285],[0.33194,0.53985],[0.34689,0.53985],[0.36364,0.52497],[0.37859,0.51966],[0.38876,0.50797],[0.40251,0.51222],[0.41926,0.49097],[0.436,0.50478],[0.44856,0.50372],[0.46651,0.51435],[0.47967,0.50797],[0.49103,0.49097],[0.50419,0.49522],[0.51615,0.48034],[0.52512,0.47396],[0.53708,0.45271],[0.54725,0.43783],[0.5616,0.43464],[0.56938,0.41977],[0.58074,0.40383],[0.5951,0.38789],[0.61065,0.42402],[0.6256,0.43464],[0.63038,0.42827],[0.64354,0.45484],[0.65849,0.46865],[0.67644,0.47715],[0.69079,0.47396],[0.70215,0.48778],[0.7189,0.49734],[0.73266,0.50691],[0.75598,0.50053],[0.77033,0.49203],[0.7799,0.47821],[0.79486,0.49097],[0.80981,0.49203],[0.82596,0.50053],[0.84031,0.48034],[0.85167,0.47184],[0.86304,0.46121],[0.8744,0.46546],[0.89294,0.48353],[0.90849,0.4814],[0.92344,0.49097],[0.939,0.49309],[0.95754,0.50478],[0.97129,0.48565],[0.98385,0.48353],[1.0,0.46971]]},
 portrait:{shore:.674,points:[[0.0,0.47907],[0.02657,0.4701],[0.06057,0.45993],[0.09458,0.47129],[0.12115,0.46232],[0.14134,0.46651],[0.16791,0.45215],[0.18916,0.46053],[0.20298,0.4689],[0.22954,0.46711],[0.25717,0.47309],[0.27736,0.46292],[0.29649,0.45754],[0.31987,0.44856],[0.34431,0.44318],[0.37194,0.43421],[0.40064,0.44199],[0.42402,0.43361],[0.44633,0.436],[0.46546,0.42823],[0.47821,0.42344],[0.49734,0.42943],[0.5186,0.41687],[0.5441,0.40251],[0.56642,0.39234],[0.58236,0.38278],[0.60043,0.38995],[0.62062,0.39952],[0.64081,0.4061],[0.64825,0.41746],[0.67056,0.42464],[0.69182,0.43002],[0.71626,0.436],[0.73964,0.42763],[0.75877,0.4372],[0.77577,0.44498],[0.79915,0.44856],[0.82465,0.45754],[0.84272,0.45395],[0.87035,0.44737],[0.88204,0.44557],[0.90967,0.45574],[0.93411,0.45455],[0.93624,0.46053],[0.96493,0.45036],[0.97981,0.44677],[1.0,0.45335]]}
});
function lunarMountains(c,A,w,h,t,L,bass,mid,high,energy){
 const u=Math.min(w,h),medium=w/h>=.72&&w/h<.90&&!!A('medium-portrait'),portrait=w/h<.90&&!!A('portrait'),B=medium?A('medium-portrait'):portrait?A('portrait'):A('bg'),art=A('moonlight'),profile=MOON_RIDGE[medium?'medium':portrait?'portrait':'landscape'];
 const [iw,ih]=B?dims(B):[w,h],q=B?coverRect(B,w,h,.5,.5):[0,0,iw,ih],X=f=>(f*iw-q[0])*w/q[2],Y=f=>(f*ih-q[1])*h/q[3],sourceX=x=>(q[0]+x*q[2]/w)/iw;
 const ridge=f=>{const p=profile.points;let j=0;while(j<p.length-2&&p[j+1][0]<f)j++;return lerp(p[j][1],p[j+1][1],clamp((f-p[j][0])/(p[j+1][0]-p[j][0])));};
 const shore=clamp(Y(profile.shore),h*.5,h*.9),lake=h-shore;
 backdrop(c,B,w,h,'#07111c','#0b1521');
 if(B)water(c,B,w,h,t,shore/h,energy);
 // The near banks occlude moonlight, leaving the central channel open.
 const banks=c.createLinearGradient(0,0,w,0);
 for(const [f,col] of [[0,'#01050cc9'],[.27,'#03091445'],[.5,'#00061700'],[.75,'#03091445'],[1,'#01050cc9']])banks.addColorStop(f,col);
 c.save();c.beginPath();c.moveTo(0,h);
 for(let j=0;j<=66;j++){
  const f=j/66;c.lineTo(f*w,shore-u*(.018+.14*(2*f-1)**2+.019*seed(j+51)));
 }
 c.lineTo(w,h);c.closePath();c.fillStyle=banks;c.fill();c.restore();
 surface(c,A('water'),w,h,shore/h,t,.08+.03*bass,true);
 c.save();c.fillStyle='#040b16';c.globalAlpha=.23;c.fillRect(0,0,w,h);c.restore();
 // Wisps at the distant banks and independently drifting moonlit cloud layers.
 glow(c,w*.5,h*.154,u*.39,'#b7d8ff46',.51);
 // Broaden the corona only in the open sky above the mountain profile.
 if(w>1.53*h){
  c.save();c.beginPath();c.moveTo(0,0);c.lineTo(w,0);
  for(let j=80;j>=0;j--)c.lineTo(w*j/80,Y(ridge(sourceX(w*j/80))));
  c.clip();
  const disc=c.createRadialGradient(w*.5,h*.457,0,w*.5,h*.457,u*.49);
  for(const [stop,color] of [[0,'#04133777'],[.67,'#07153450'],[.82,'#adceff18'],[.86,'#e7f5ff61'],[.95,'#99ceff11'],[1,'#90baff00']])disc.addColorStop(stop,color);
  c.fillStyle=disc;c.fillRect(0,0,w,h);
  c.restore();
 }
 const sites=[[.14,.43,.37],[.80,.45,.37],[.38,.645,.50],[.92,.635,.38]];
 for(let i=0;i<sites.length;i++){
  const [x,y,width]=sites[i],a=A(['cloud','cloud2','cloud3','cloud4'][i]),dx=wind(t*.18,i+8)*w*.072,dy=Math.sin(t*.112+i*3)*u*.007;
  if(i<2)flexible(c,a,w*x+dx,h*y+dy,w*width,u*.23,t*.32,u*.005,2+i,.62+.10*mid);else sprite(c,a,w*x+dx,h*y+dy,w*width,u*.16,wind(t*.2,i)*.014,.49+.1*mid);
 }
 // Clip to sky above the measured outline. Each frequency uses a unique light
 // needle texture near the silhouette and the corresponding reflected texture.
 const sourceLeft=sourceX(w*((portrait||medium)?.048:.13)),sourceRight=sourceX(w*((portrait||medium)?.952:.87)),rays=[];
 c.save();c.beginPath();c.moveTo(0,0);c.lineTo(w,0);
 for(let i=0;i<=128;i++){const x=w*(1-i/128);c.lineTo(x,Y(ridge(sourceX(x)))+u*.0015);}
 c.closePath();c.clip();
 for(let i=0;i<64;i++){
  const f=i/63,v=L[i],sx=lerp(sourceLeft,sourceRight,f),x=X(sx),y=Y(ridge(sx)),envelope=.063+.937*Math.exp(-(((f-.53)/.194)**2));
  const len=u*(.003+.371*v*envelope)*(.27+.89*seed(i+73)),width=Math.min(w*.032,u*(.016+.026*v))*(.82+.27*seed(i+20)),a=(.15+.85*v)*smooth(0,.05,f)*smooth(0,.05,1-f);
  const idx=(i*5+Math.floor(seed(i+4)*8))%8,r=MOONLIGHT_REGIONS.rays[idx],core=r?[r[0]+r[2]*.44,r[1]+6,r[2]*.12,r[3]-13]:null;rays.push({x,y,len,width,a,v,r,core});
  if(art&&r){
   // A cool shadow separates each ray from the bright lunar disk.
   c.fillStyle='#06143288';c.fillRect(x-u*.006,y-len,u*.012,len);
   filament(c,x,y,len,u*.0072,'#9fcfff',a);
   c.globalCompositeOperation='screen';inkAsset(c,art,r,x,y-len*.51,width,len*1.1,a);if(v>.025)inkAsset(c,art,core,x,y-len*.46,Math.max(.8,u*.0042),len*.98,a*.94);c.globalCompositeOperation='source-over';}
 }
 c.restore();
 // Reflection is tied to the same silhouette positions and measured bands:
 // vertical mirror, compressed in perspective and broken into moving wave slices.
 c.save();c.beginPath();c.rect(0,shore,w,lake);c.clip();c.translate(0,h);c.scale(1,-1);c.globalCompositeOperation='screen';
 for(let i=0;i<rays.length;i++){
  const {x,y,len,width,a,v,r,core}=rays[i];if(!art||!r||v<.005)continue;
  const base=shore+(shore-y)*Math.min(.56,lake/(h*.61)),depth=Math.min(len*.61,Math.max(0,h-base)),rx=x+wind(t*.73,i)*u*.004;
  const opacity=a*(.75+.18*bass),cuts=6;if(depth<.1)continue;
  for(let k=0;k<cuts;k++){const f=k/cuts,dy=depth/cuts,offset=(Math.sin(t*2.2+k*1.42+i*.18)+.37*Math.sin(t*1.34+i*.51))*u*.0035*(.4+f),sy=r[1]+r[3]*(1-(k+1)/cuts);
   c.globalAlpha=opacity*(.90-.32*f)*(.70+.30*Math.sin(t*2.1+i*.6+k)**2);c.drawImage(art,r[0],sy,r[2],r[3]/cuts,rx+offset-width*.54,h-base-f*depth-dy,width*1.08,dy+.7);const cy=core[1]+core[3]*(1-(k+1)/cuts);c.drawImage(art,core[0],cy,core[2],core[3]/cuts,rx+offset-u*.0018,h-base-f*depth-dy,u*.0036,dy+.4);
  }
  if(i%3===0&&v>.04){const rip=MOONLIGHT_REGIONS.ripples[i%4];if(rip){c.globalAlpha=1;inkAsset(c,art,rip,rx,h-base-depth*(.38+.52*seed(i+3)),u*(.018+.026*v),u*.0065,opacity*.50);}}
 }
 c.restore();shade(c,w,h,.12);
}
// Independent transparent tissue forms and light optics. Each ring and
// frequency needle samples its own generated image, not a stroked bar.
export const SILK_OPTIC_REGIONS=Object.freeze({rings:[[0,0,362,362],[362,0,362,362],[724,0,362,362],[1086,0,362,362]],needles:[[50,365,265,350],[412,365,265,350],[774,365,265,350],[1136,365,265,350],[50,725,265,350],[412,725,265,350],[774,725,265,350],[1136,725,265,350]]});
// A look has a preparation, a hold and a slower return to neutral.
// Use the scene clock rather than the instantaneous signal.
function portraitLook(t,period){
 // Each phrase starts and ends at rest. Vary direction and dwell on replay.
 const phase=frac(t/period),cycle=Math.floor(t/period);
 const first=.66+.34*seed(cycle+117),second=.44+.33*seed(cycle+71);
 const hold=.18+.08*seed(cycle+53);
 return (cycle%2?-1:1)*(first*(smooth(.046,.143,phase)-smooth(hold,.39,phase))
  -second*(smooth(.539,.66,phase)-smooth(.766,.928,phase)));
}
// Direction and lag are sampled in absolute time. Renormalise each
// span after wind and root acceleration, as in a length-limited spring
// chain. No previous-frame state is needed for scrubbing or offline export.
export function portraitLock(t,id,period,amplitude=1){
 const path=[[0,0,0]],N=24,base=portraitLook(t,period);
 for(let k=1;k<=N;k++){
  const f=(k-.5)/N,drag=f*(.81+.072*id);
  const response=portraitLook(t-drag,period)-base;
  const bend=amplitude*smooth(0,.88,f)*(.24*Math.sin(1.56*t+id*1.49-3.3*f)
   +.11*Math.sin(2.38*t+id-5.2*f)+.32*response);
  const twist=f*(.14*Math.sin(t*1.17+id-2*f)+.17*response);
  const [x,y,z]=path[k-1],step=Math.cos(bend)/N;
  path.push([x+step*Math.cos(twist),y+Math.sin(bend)/N,z+step*Math.sin(twist)]);
 }
 return path;
}
function lockOffset(path,f){
 const q=24*clamp(f),i=Math.min(23,Math.floor(q)),u=q-i;
 return path[i].map((v,j)=>v+u*(path[i+1][j]-v)-(j===0?f:0));
}
const figureCanvas=(ctx,width,height)=>{
   if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(width,height);
   if(typeof document==='undefined')return new ctx.canvas.constructor(width,height);
   const surface=document.createElement('canvas');surface.width=width;surface.height=height;return surface;
  };
function drawProfile(c,model,x,y,ph,t,signal){
 c.save();c.translate(x,y);
 model.drawModel3D(c,ph*1.52,ph*1.2,{softLight:true,stageHeight:1.2,focusY:.5},t,signal,figureCanvas);
 c.restore();
}
function silkOptics(c,A,w,h,t,L,bass,mid,high,model,signal){
 const u=Math.min(w,h),narrow=w<h*.90,P=A('hero'),art=A('silk-optics');
 const maxW=narrow?w*1.26:w*.94,maxH=narrow?h*.89:h*1.34;
 const [pw,ph]=model?.drawModel3D&&w/h<1.5?[1.44*h,.96*h]:fit(P,maxW,maxH);
 const px=model?.drawModel3D?w*.916-ph*.717:Math.min(w*.52,w*.95-pw*.49);
 const py=model?.drawModel3D?Math.max(.55*h,h-.47*ph):h*(narrow?.505:.552);
 const breath=Math.sin(1.43*t-.4),incline=portraitLook(t,11.7);
 const settle=portraitLook(t-.38,11.7);
 const dx=u*(wind(t*.51,2)*.012+.015*settle),dy=u*(wind(t*.48,7)*.009-.005*breath+.007*settle*settle);
 const angle=wind(t*.43,5)*.025+.061*incline-.021*settle+.007*breath;
 // Rotate the optical centre around the same shoulder as the face.
 const anchor=model?.profilePoint?.(t,0);
 const earX=anchor?(.433*w-px)+ph*(anchor.x+32/1024):pw*(narrow?.072:-.055);
 const earY=-ph*.34+(anchor?ph*(622/1024-anchor.y):0);
 const cx=px+dx+earX*Math.cos(angle)-earY*Math.sin(angle);
 const cy=py+dy+ph*.36+earY*Math.cos(angle)+earX*Math.sin(angle);
 const r=u*(narrow?.205:.214)*(1+.013*bass);
 // A family of travelling fibres rolls around the lower lens before
 // unfurling above the brow. The face and the lens share a single pivot.
 const fibres=front=>{
  c.save();c.translate(cx,cy);c.scale(r,r);c.globalCompositeOperation='screen';
  for(let i=0;i<22;i++){
   const f=i/21,phase=.81*t+f*1.3,drift=.17*Math.sin(phase),d=f-.5;
   c.beginPath();
   if(front){
    c.moveTo(-3.43,-.63+d*.43+drift);
    c.bezierCurveTo(-2.39,1.64+drift,-1.07,.42+.43*d,0,.39+d*.19);
    c.bezierCurveTo(1.12,.34+d*.33,.94,1.62+drift,.36+d*.86,2.79);
   }else{
    c.moveTo(-3.39,.14+d*.56);
    c.bezierCurveTo(-2.42,-2.83+drift,-.53,-.69+.42*d,.04,-1.72+drift);
    c.bezierCurveTo(.37,-2.44+d*.51,1.19,-2.97+drift,1.82,-2.02+.14*d);
   }
   c.lineWidth=i%5===0?.016:.006;
   c.strokeStyle=i%5===0?'#e2f7ff':'#a6cbff';
   c.globalAlpha=(.16+.48*Math.sin(PI*f))*(.54+.3*Math.cos(i+t*.93)+.16*mid);c.stroke();
  }
  c.restore();
 };
 fibres(false);
 // Two silk forms remain behind the portrait and billow along their lengths.
 const float=(name,x,y,ww,hh,i,alpha)=>flexible(c,A(name),x+Math.sin(t*.46+i*2.3)*u*.025,y+Math.sin(t*.61+i)*u*.022,ww,hh,t*.77,u*(.029),i,alpha);
 float('ribbon',w*.25,py-ph*.22,w*(narrow?1.18:.9),u*.72,0,.96);
 float('ribbon2',w*.31,py+ph*.21,w*(narrow?1.22:.72),u*.56,1,.96);
 // Gentle head/neck sway is tied to the shoulder anchor, not an unrelated
 // rotation around the screen. Profile eyes stay serenely closed as authored.
 if(model?.drawModel3D){
  c.save();c.translate(px+dx,py+dy+ph*.36);c.rotate(angle);
  drawProfile(c,model,ph*(1170-768)/1024,-ph*.36,ph,t,signal);
  c.restore();
 }else if(P){
  c.save();c.translate(px+dx,py+dy+ph*.36);c.rotate(angle);c.translate(-pw/2,-ph*.86);
  // Only the trailing hair can flex. Keep the profile and ear rigid.
  const upper=portraitLock(t,1,11.7,.69),lower=portraitLock(t,3,11.7,.87);
  profileActor(c,P,0,0,pw,ph,.039*incline,(f,s)=>{
   const free=clamp((.64-s)/.61),a=lockOffset(upper,free),b=lockOffset(lower,free);
   const blend=smooth(.12,.85,f),length=.61*pw;
   const at=i=>length*(a[i]+(b[i]-a[i])*blend);
   return [-at(0),at(1),at(2)];
  });
  c.restore();
 }
 // Fine warp threads turn with the head. Light travels across the weave,
 // independently of the passing peaks in the lens.
 c.save();c.translate(cx,cy);c.rotate(angle);c.scale(u,u);
 c.globalCompositeOperation='screen';
 const sweep=.024*Math.sin(.82*t);
 for(let j=0;j<28;j++){
  const f=j/27,drift=.014*Math.sin(t*1.12+f*2.3);
  c.beginPath();c.moveTo(-1.14,-.084+.108*f+drift);
  c.bezierCurveTo(-.69,-.563+drift,-.21,-.11+.099*f,-.085,-.292+drift);
  c.bezierCurveTo(.014,-.457+.081*f,.155+sweep,-.665+.124*f,.239,-.535+drift);
  c.lineWidth=j%7===0?.0037:.0016;c.strokeStyle='#b6dfff';
  c.globalAlpha=.051+.34*Math.sin(PI*f)**2*(.56+.44*Math.sin(f*21+t*1.24));c.stroke();
 }
 glow(c,.214+sweep,-.531,.165,'#d6eaff',.74);
 c.restore();
 // Foreground translucent flowing ribbon partially envelops the optical field.
 float('ribbon3',cx-r*1.65,cy-r*1.48,w*(narrow?1.42:.79),u*.53,2,.98);
 glow(c,cx,cy,r*1.5,'#8bcaff23',.35+.38*bass);
 // Source ring has a transparent optical interior. Audio controls radius and
 // layered highlights; very slow opposing movement makes the ring read as silk.
 if(art){
  const rings=SILK_OPTIC_REGIONS.rings;
  if(rings.length){
   c.save();c.globalCompositeOperation='screen';
   inkAsset(c,art,rings[0],cx,cy,r*2.48,r*2.48,.85+.15*bass,t*.018);
   inkAsset(c,art,rings[1],cx,cy,r*2.54,r*2.54,.12+.17*mid,-t*.028);
   inkAsset(c,art,rings[2],cx,cy,r*2.42,r*2.42,.08+.22*high,t*.039);
   inkAsset(c,art,rings[3],cx,cy,r*2.31,r*2.31,.06+.16*high,-t*.046);
   c.restore();
  }
  c.save();c.beginPath();c.arc(cx,cy,r*.91,0,TAU);c.clip();c.globalCompositeOperation='screen';
  for(let i=0;i<32;i++){
   const f=i/31,v=(.7*L[i*2]+.3*L[i*2+1]),x=cx+r*(f*1.61-.805),baseline=cy+r*(.51-.157*Math.sin(f*PI)+.022*Math.sin(f*TAU+t*.49)),envelope=.23+.77*Math.sin(PI*f)**1.85;
   const height=r*(.018+1.17*v*envelope*(.27+.76*seed(i+47))),width=Math.max(1,r*(.021+.027*v))*(.8+.3*seed(i+34)),a=(.17+.83*v)*smooth(0,.035,f)*smooth(0,.035,1-f);
   const region=SILK_OPTIC_REGIONS.needles[(i*5+Math.floor(seed(i+8)*8))%8];
   if(region){inkAsset(c,art,region,x,baseline-height*.48,width,height,a);if(v>.03)inkAsset(c,art,[region[0]+region[2]*.42,region[1],region[2]*.16,region[3]],x,baseline-height*.48,Math.max(.7,r*.014),height,a*.85);}
   filament(c,x,baseline,height,r*.024,'#afd9ff',a);
   glow(c,x,baseline,r*.193,'#a8d6ff',.32*v);
  }
  c.restore();
 }
 // The forward curl intersects the bright foot of the spectrum rather than
 // hiding the face. A separate independent long tail flows off to the left.
 float('ribbon4',cx-r*.35,cy+r*.64,w*(narrow?1.06:.62),u*.47,3,.92);
 fibres(true);
 c.save();c.globalCompositeOperation='screen';
 const glint=Math.sin(.74*t)*.46;
 glow(c,cx+glint*r,cy+r*(.35+.15*glint*glint),r*.53,'#8fc9ff',.49+.32*mid);
 for(let i=0;i<7;i++){
  const f=i/6,d=(f-.5)*r;
  c.strokeStyle=i===3?'#e9f7ff':'#83bdff';
  c.globalAlpha=.22+.19*Math.sin(PI*f);
  c.lineWidth=r*(i===3?.014:.006);
  c.beginPath();c.moveTo(cx-r*3.13,cy-r*.78+d*.23);
  c.bezierCurveTo(cx-r*3.55,cy-r*2.67+d*.34,cx-r*.45,cy-r*1.41+d*.28,cx+r*.06,cy-r*2.26+d*.52);
  c.quadraticCurveTo(cx+r*.92,cy-r*(3.16+.22*Math.sin(t*.73))+d*.39,cx+r*1.74,cy-r*2.21+d*.06);
  c.stroke();
 }
 c.restore();
 // Tiny lit fibres follow their own phases around the ring and fade away.
 c.save();c.globalCompositeOperation='screen';for(let i=0;i<24;i++){
  const f=frac(seed(i+71)+t*(.02+.018*seed(i+42))),a=TAU*f+i*1.9,rr=r*(1.03+.40*seed(i+5)),xx=cx+rr*Math.cos(a),yy=cy+rr*.78*Math.sin(a),op=Math.sin(PI*f)**2*(.16+.35*high);
  ellipse(c,xx,yy,u*(.0008+.0013*seed(i+120)),u*.0012,'#c5e6ff',op);
 }c.restore();shade(c,w,h,.12);
}
// Samurai uses his own original ragged dry-ink stamps, field silhouettes,
 // and independent cloth. No shared lineBars or generic colored spectrum.
export const SAMURAI_WAVE_REGIONS=Object.freeze({"marks":[[95,8,168,350],[460,8,66,350],[733,13,196,342],[1096,11,97,345],[1397,7,127,351],[77,383,187,349],[441,374,101,361],[743,376,123,354],[1049,380,184,354],[1423,377,99,351]],"smears":[[16,808,279,80],[343,809,285,82],[668,810,278,79],[989,811,289,78],[1311,817,301,72]]});
export const SAMURAI_FIELD_REGIONS=Object.freeze({"reeds":[[30,34,308,318],[404,37,268,315],[760,38,290,314],[1122,25,306,327],[41,414,289,300],[393,401,303,313],[760,410,281,304],[1123,403,290,311]],"birds":[[117,838,167,141],[409,875,271,98],[805,884,197,101],[1201,821,161,166]]});
function groundedInk(c,a,r,x,y,w,h,rot,alpha,flip=false){
 if(!a||!r||alpha<=0)return;
 c.save();c.translate(x,y);c.rotate(rot);if(flip)c.scale(-1,1);c.globalAlpha*=alpha;c.drawImage(a,...r,-w*.5,-h,w,h);c.restore();
}
// Vertical cloth sections travel left from the fixed shoulder seam.
function billow(c,im,x,y,w,h,t,amp,phase,opacity){
 if(!im)return;
 const [iw,ih]=dims(im),[W,H]=fit(im,w,h),n=32;
 const wave=f=>amp*f**1.27*(.78*Math.sin(2.71*t-6*f+phase)+.34*Math.sin(4.03*t-9*f+phase)+.29*Math.sin(1.21*t-3*f));
 c.save();c.translate(x-W/2,y-H/2);c.globalAlpha*=opacity;
 for(let i=0;i<n;i++){
  const f=1-i/n,z=wave(f),slope=(wave(f-1/n)-z)*n/W;
  c.save();c.transform(1,slope,0,1,i*W/n,z);c.drawImage(im,i*iw/n,0,iw/n,ih,0,0,W/n+.46,H);c.restore();
 }
 c.restore();
}
// A grounded staff, two planted feet and a hat rotating around the
// neck. The cloth uses the exact same shoulder sample as the body.
export function samuraiPose(t,pw,ph,survey=portraitLook(t,12.6),transfer=portraitLook(t-.46,12.6),
 tilt=wind(t*.37,3)*.023+.037*transfer){
 const sway=.66*Math.sin(tilt)+.005*Math.sin(t*1.62);
 const roll=.052*survey-.025*transfer+.014*Math.sin(1.28*t);
 const cs=Math.cos(roll),sn=Math.sin(roll),hip=.011*portraitLook(t-.72,12.6);
 return (f,u)=>{
  const support=(1-smooth(.63,.85,f))*(1-smooth(.68,.79,u)*smooth(.29,.45,f));
  const hat=1-smooth(.14,.285,f),x=(u-.615)*pw,y=(f-.18)*ph;
  const lateral=sway*(1-smooth(.28,.55,f))+hip*smooth(.24,.53,f);
  return [support*(ph*lateral+hat*(x*(cs-1)-y*sn)),
   support*(hat*(y*(cs-1)+x*sn)+ph*.004*Math.sin(t*1.55)*smooth(.18,.35,f)),
   support*ph*.023*transfer];
 };
}
function samuraiInk(c,A,w,h,t,L,bass,mid,high,model,signal){
 const u=Math.min(w,h),narrow=w<h*.90,B=narrow&&A('portrait')?A('portrait'):A('bg'),P=A('hero'),wave=A('ink-wave'),field=A('ink-field');
 if(B&&w/h>1.38){
  // Retain the painted solar disk at its original aspect. Extend only the
  // empty margins of the paper so the sun stays behind the hat.
  const [iw,ih]=dims(B),scale=Math.min(.91*h/ih,.83*w/iw);
  const dw=iw*scale,dh=ih*scale,dx=w*.422-dw*.313,dy=h*.32-dh*.416;
  const xx=[0,dx+dw*.081,dx+dw*.8,w],yy=[0,dy+dh*.092,dy+dh*.79,h];
  const sx=[0,.081,.8,1],sy=[0,.092,.79,1];
  for(let j=0;j<3;j++)for(let i=0;i<3;i++)
   c.drawImage(B,iw*sx[i],ih*sy[j],iw*(sx[i+1]-sx[i]),ih*(sy[j+1]-sy[j]),
    xx[i],yy[j],xx[i+1]-xx[i]+.5,yy[j+1]-yy[j]+.5);
 }else backdrop(c,B,w,h,'#c9c8c6','#e6e1d9',narrow?.32:.09,.50);
 const ground=h*(narrow?.944:.902),px=w*(narrow?.183:.26),phLimit=narrow?u*1.31:h*.708,[pw,ph]=fit(P,w*(narrow?.66:.46),phLimit);
 const x0=w*(narrow?.53:.475),x1=w*.996,base=h*(narrow?.671:.667);
 // Each stamp's pigment texture, bristles, local angle, and amplitude vary.
 // The mirrored strokes are asymmetric and attached to the same ink baseline.
 if(wave){
  for(let i=0;i<8;i++){const f=i/7,x=lerp(x0,x1,f),y=base+u*.004*Math.sin(t*.7+i);inkAsset(c,wave,SAMURAI_WAVE_REGIONS.smears[i%5],x,y,w*(narrow?.083:.106),u*.018,.31+.23*bass,wind(t,i)*.025);}
  for(let i=0;i<64;i++){
   const f=i/63,v=L[i],x=lerp(x0,x1,f),crest=.05+.95*Math.sin(PI*f)**1.63,y=base+u*(.005*Math.sin(f*40)+.005*wind(t*.6,i)),len=u*(.004+.328*v*crest)*(.19+.84*seed(i+41)),ww=Math.max(1,Math.min((x1-x0)/64*1.14,u*(.008+.014*v))),idx=(i*7+Math.floor(seed(i+60)*10))%10,reg=SAMURAI_WAVE_REGIONS.marks[idx];
   if(!reg)continue;
   inkAsset(c,wave,reg,x,y-len*.37,ww,len*.72,.35,wind(t*.4,i)*.08);
   c.save();c.strokeStyle='#100d11';c.lineCap='round';c.lineWidth=Math.max(.72,(x1-x0)*.0065);
   c.beginPath();c.moveTo(x,y+len*.27);c.lineTo(x,y-len*.84);c.stroke();c.restore();
   if(v>.018)inkAsset(c,wave,SAMURAI_WAVE_REGIONS.marks[(idx+3)%10],x+u*.0015,y+len*(.18+.065*seed(i+1)),ww*.78,len*(.29+.27*seed(i+6)),.50+.46*v,PI-wind(t*.4,i)*.07);
  }
  for(let i=0;i<19;i++){
   const f=frac(seed(i+81)+t*(.032+.041*seed(i+30))),x=lerp(x0,x1,seed(i+102))+u*.019*Math.sin(t*.61+i),v=L[(i*13)%64],y=base+u*(.11*f+.008)*((i%2)?-1:1),a=Math.sin(PI*f)*v*.42;
   inkAsset(c,wave,SAMURAI_WAVE_REGIONS.marks[i%10],x,y,u*.0025,u*(.010+.017*seed(i+20)),a,wind(t,i)*.25);
  }
 }
 // Distant migrating birds have individual phase, path and wing artwork.
 if(field&&SAMURAI_FIELD_REGIONS.birds.length)for(let i=0;i<13;i++){
  const f=frac(seed(i+8)+t*(.009+.007*seed(i+40))),x=w*(.28+.76*f),y=h*(.17+.18*seed(i+65)) + u*.018*Math.sin(t*.91+i),size=u*(.024+.023*seed(i+25)),a=smooth(0,.09,f)*smooth(1,.87,f)*(.70+.27*seed(i+8));
  const wing=.5+.5*Math.cos(t*(4.2+seed(i*4))+i*2.61);
  const idx=i%4;
  c.save();c.translate(x,y);c.rotate(.23*wind(t,i));
  c.strokeStyle='#151116';c.globalAlpha=a;c.lineWidth=Math.max(.65,u*.0026);
  const rise=size*(.33*wing-.12);
  c.beginPath();c.moveTo(-size*.6,-rise);
  c.quadraticCurveTo(-size*.24,-size*.12,0,0);
  c.quadraticCurveTo(size*.27,-size*.23,size*.73,-rise-size*.04);
  c.stroke();c.restore();
  inkAsset(c,field,SAMURAI_FIELD_REGIONS.birds[idx],x,y,size*1.61,size*(.37+.48*wing),a,wind(t,4+i)*.14);
 }
 // Far reed groups and the ground silhouette. Each stalk bends at the root.
 if(field)for(let i=0;i<25;i++){
  const f=i/24,x=w*(f+.018*Math.sin(i*1.9)),height=u*(.072+.115*seed(i+10)),y=ground+u*.012*seed(i+40),width=height*(.73+.38*seed(i+28));
  groundedInk(c,field,SAMURAI_FIELD_REGIONS.reeds[i%8],x,y,width,height,wind(t*.8,i)*.12,.47+.25*seed(i+1),i%2===0);
 }
 // Independently billowing cloth components are anchored into the actual
 // shoulder area. The quiet traveller subtly sways, keeping his feet planted.
 const survey=portraitLook(t,12.6),transfer=portraitLook(t-.46,12.6);
 const tilt=wind(t*.37,3)*.023+.037*transfer;
 const actor=samuraiPose(t,pw,ph,survey,transfer,tilt);
 if(model?.drawModel3D){
  const unit=ph/1.95;
  c.save();c.translate(px+pw*.069,ground-unit*1.08);
  model.drawModel3D(c,unit*2.86,unit*2.16,{softLight:true,yaw:-106,stageHeight:2.16},t,signal,figureCanvas);
  c.restore();
 }else if(P){
  const [dx,dy]=actor(.30,.44);
  const attachX=px-pw*.06+dx,attachY=ground-ph*.70+dy;
  billow(c,A('cloak'),attachX-pw*.276,attachY+ph*.161,pw*.71,ph*.405,t*.71,ph*.132,0,.99);
  billow(c,A('scarf'),attachX-pw*.35,attachY-ph*.05,pw*.65,ph*.20,t*.93,ph*.105,2,.96);
  profileActor(c,P,px-pw/2,ground-ph,pw,ph,0,actor);
  glow(c,attachX-pw*.33,attachY+ph*.27,ph*.26,'#b75335',.19);
  billow(c,A('cloak2'),attachX-pw*.26,attachY+ph*.30,pw*.77,ph*.378,t*.69,ph*.157,5,.97);
  billow(c,A('scarf2'),attachX-pw*.21,attachY+ph*.01,pw*.57,ph*.17,t*1.05,ph*.125,7,.93);
 }
 // A denser bank of ink ties the grounded feet to the foreground reeds.
 const inkFloor=c.createLinearGradient(0,ground-u*.044,0,h);
 inkFloor.addColorStop(0,'#16101400');inkFloor.addColorStop(1,'#0a0609c9');
 c.fillStyle=inkFloor;c.fillRect(0,ground-u*.044,w,h-ground+u*.044);
 c.save();c.fillStyle='#120f11';c.globalAlpha=.87;
 for(let i=0;i<48;i++){
  const side=i%2?1:-1,x=w*(side<0?.11:.91)+w*(seed(i+32)-.5)*.26;
  const height=u*(.10+.21*seed(i+79)),bend=u*(.031+.13*seed(i+163)+.026*wind(t*.75,i));
  const y=h*1.018;
  c.beginPath();c.moveTo(x,y);
  c.quadraticCurveTo(x+side*bend*.32,y-height*.89,x+side*bend,y-height);
  c.quadraticCurveTo(x+side*bend*.37,y-height*.86,x+side*u*.013,y);c.fill();
  if(i%3===0){
   c.save();c.translate(x+side*bend,y-height);c.rotate(-side*.59);
   for(let n=0;n<6;n++){
    c.beginPath();c.ellipse((n%2-.5)*u*.011,-n*u*.008,u*.006,u*.014,(n%2-.5)*1.18,0,TAU);c.fill();
   }
   c.restore();
  }
 }
 c.restore();
 if(field)for(let i=0;i<16;i++){
  const side=i%2?1:-1,x=w*(side<0?.12:.88)+w*(seed(i+78)-.5)*.34;
  const len=u*(.157+.228*seed(i+19));
  groundedInk(c,field,SAMURAI_FIELD_REGIONS.reeds[i%8],x,h*1.016,len*1.03,len,wind(t*.85,i)*.14,.92,i%2===0);
 }
 // Foreground stalks frame the traveller without obscuring the spectrum.
 if(field)for(let i=0;i<29;i++){
  const f=i/28,x=w*(f+.019*Math.sin(i*2.1)),weight=.52+.48*Math.abs(f-.5)*2,height=u*(.13+.263*seed(i+8))*weight;
  groundedInk(c,field,SAMURAI_FIELD_REGIONS.reeds[(i*5)%8],x,h*1.012,height*(.70+.48*seed(i+62)),height,wind(t*1.07,i+32)*.21, .91,i%2===0);
 }
}
// Layered anime portrait with separately anchored horizontal hair deformation.
export const VIOLET_OPTIC_REGIONS=Object.freeze({rays:[[115,10,143,337],[425,11,152,336],[733,7,165,341],[1044,7,161,340],[1368,6,166,341],[95,357,163,349],[436,361,122,345],[724,368,175,338],[1057,370,143,336],[1375,365,145,341]],trails:[[17,807,306,92],[340,790,302,112],[661,788,302,106],[981,791,304,103],[1310,782,297,112]]});
export const VIOLET_FACE=Object.freeze({ear:[.537,.35,.087],eye:[.363,.286,.045,.025]});
// Local coordinates in the 1536×1024 portrait. The lower lock starts
// at (.62,.465). Project it above the shoulder while keeping each 3D
// span rigid. Preserve the outward direction and the depth component.
export function hoodLock(t,amplitude=1,aspect=1){
 const desired=portraitLock(t,3,9.7,amplitude),path=[[0,0,0]];
 for(let k=1;k<desired.length;k++){
  const [x,y,z]=path[k-1],dz=desired[k][2]-desired[k-1][2];
  const step=Math.sqrt(1/576-dz*dz);
  const limit=Math.min(hoodClearance(x,t,aspect),hoodClearance(x+step,t,aspect));
  const dy=clamp(Math.min(desired[k][1]-desired[k-1][1],limit-y),-.9*step,.9*step);
  path.push([x+Math.sqrt(step*step-dy*dy),y+dy,z+dz]);
 }
 return path;
}
export function hoodClearance(x,t,aspect=1){
 // Shoulder slopes away below the loose ends. Breathing and neck
 // rotation use the same clock as the hood displacement below.
 return (.011-.005*smooth(0,.34,x)+.16*smooth(.43,.82,x)-.29*hoodLift(t))/aspect;
}
function hoodLift(t){
 return .013*portraitLook(t-.33,9.7)+.007*Math.sin(t*1.57+.32*Math.sin(t*.42));
}
function trailingHair(c,a,x,y,maxW,maxH,t,amp,i){
 if(!a||maxW<=0||maxH<=0)return;
 const [w,h]=fit(a,maxW,maxH),[iw,ih]=dims(a),N=24;
 const strength=clamp(amp*16/w,.36,1);
 const path=i===3?hoodLock(t,strength,w/(maxH*4)):portraitLock(t,i,9.7,strength);
 c.save();c.translate(x,y-h*.5);
 for(let k=0;k<N;k++){
  const [x0,y0]=path[k],[x1,y1]=path[k+1],sx=iw*k/N;
  c.save();c.transform(N*(x1-x0),N*(y1-y0),0,1,w*x0,w*y0);
  c.drawImage(a,sx,0,Math.min(iw-sx,iw/N+.25),ih,0,0,w/N+.35,h);c.restore();
 }c.restore();
}
function violetRhythm(c,A,w,h,t,L,bass,mid,high,model,signal){
 const u=Math.min(w,h),narrow=w<h*.9,P=A('hero'),art=A('violet-optics');
 // Keep the illuminated left skyline beside the face in narrow crops.
 backdrop(c,A('bg'),w,h,'#080b22','#160a21',w<h*1.35?.065:.5,.55);
 // Stagger two skylines. Illuminated windows remain attached to their
 // building as the haze moves behind the nearer rooftops.
 for(let row=0;row<2;row++){
  for(let i=0;i<24;i++){
   const key=40*row+i,px=w*((i+.27*row)/24),bw=w*(.042+.021*seed(key+16));
   const py=h*(.78-.36*seed(key+1)**2-.18*(1-i/24)+row*.11);
   c.fillStyle=row?'#08061dcc':'#23113ba8';c.fillRect(px,py,bw,h-py);
   if(i%3===0){
    c.fillRect(px+.47*bw,py-u*.082,u*.002,u*.084);
    glow(c,px+.47*bw,py-u*.082,u*.017,'#d770fe',.65);
   }
   for(let k=0;k<12;k++){
    const light=seed(382+key*12+k);
    if(light<.49)continue;
    c.fillStyle=light>.84?'#f198ff8e':'#827df963';
    c.fillRect(px+bw*(.12+.22*(k%4)),py+u*(.023+.031*Math.floor(k/4)),bw*.084,u*.012);
   }
  }
 }
 // The city has depth: local far lights and independent slow foreground motes.
 for(let i=0;i<17;i++){
  const f=seed(i+271),x=w*(.035+.93*f),y=h*(.24+.53*seed(i+352)),r=u*(.007+.027*seed(i+91));
  glow(c,x,y,r,i%3===0?'#71a9ff4a':'#cf60ff57',(.18+.29*high)*(.3+.7*Math.sin(t*.77+i*1.83)**2));
 }
 c.fillStyle='#02031e54';c.fillRect(0,0,w,h);
 const compact=w/h<1.35,[pw,ph]=fit(P,w*(narrow?2.0:compact?1.38:.819),h*(compact?.93:1.08)),x=w*(narrow?.56:.563),y=compact?h*1.01-ph/2:h*.527,tx=x-pw/2,ty=y-ph/2,ang=wind(t*.64,4)*.017+.036*portraitLook(t,9.7);
 const neckX=tx+pw*.46,neckY=ty+ph*.58;
 const balance=portraitLook(t-.33,9.7),inhale=Math.sin(t*1.57+.32*Math.sin(t*.42));
 c.save();c.translate(u*.019*balance,u*(.006*balance*balance-.008*inhale));
 c.translate(neckX,neckY);c.rotate(ang+.031*portraitLook(t+.11,9.7)-.018*balance);c.translate(-neckX,-neckY);
 // Real independently generated strands are partly occluded by their root
 // behind the original head. The free ends deform, never the face.
 const locks=[[.57,.36,.46,.24],[.64,.28,.44,.19],[.62,.465,.43,.25],[.60,.18,.43,.18]];
 if(!model?.drawModel3D)for(let i=0;i<4;i++){
  const [px,py,sw,sh]=locks[i];
  trailingHair(c,A(i?'hair'+(i+1):'hair'),tx+pw*px,ty+ph*py,pw*sw,ph*sh,i===2?t:t+.25*i,ph*.024,i+1);
 }
 const centre=tx+ph*750/1024;
 if(model?.drawModel3D){
  drawProfile(c,model,centre,ty+ph*.5,ph,t,signal);
 }else if(P){
  c.save();c.filter='brightness(66%) contrast(124%)';
  // Eye, lid and ear cup share the rigid head projection. Restrict
  // independent motion to the free hair beyond the headphones.
  const path=portraitLock(t,2,9.7,.74);
  profileActor(c,P,tx,ty,pw,ph,0,(f,u)=>{
   const d=lockOffset(path,clamp((u-.64)/.36)),weight=.36*pw*(1-smooth(.54,.89,f));
   const hood=smooth(.535,.615,f)*(1-smooth(.66,.87,f))*smooth(.46,.61,u);
   return [d[0]*weight,d[1]*weight-ph*hoodLift(t)*hood,d[2]*weight];
  });c.restore();
 }
 // Glints on the flying strands trail the root near the crown.
 c.save();c.globalCompositeOperation='screen';
 if(!model?.drawModel3D)for(let j=0;j<17;j++){
  const f=j/16,dy=ph*.041*Math.sin(t*1.48-j*.18);
  c.beginPath();c.moveTo(tx+pw*.499,ty+ph*(.067+.16*f));
  c.bezierCurveTo(tx+pw*.65,ty+ph*(.012+.36*f),tx+pw*.792,ty+ph*(.31+.24*f)+dy,
   tx+pw*(.85+.14*seed(j+17)),ty+ph*(.145+.41*f)+dy*.8);
  c.strokeStyle=j%3?'#ba6dff':'#ffc8fe';c.lineWidth=u*(.001+.002*seed(j+41));
  c.globalAlpha=.14+.32*Math.sin(f*PI);c.stroke();
 }
 c.restore();
 // Reflected rim light stays fixed relative to the cheek and fringe.
 glow(c,tx+pw*.275,ty+ph*.30,ph*.134,'#ff85dd',.24);
 const ear=model?.profilePoint?.(t,0),eye=model?.profilePoint?.(t,1);
 const [eu,ev,er]=VIOLET_FACE.ear,ex=ear?centre+ph*ear.x:tx+pw*eu,ey=ear?ty+ph*(1-ear.y):ty+ph*ev,r=ph*er;
 const eyeX=eye?centre+ph*eye.x:tx+pw*VIOLET_FACE.eye[0],eyeY=eye?ty+ph*(1-eye.y):ty+ph*VIOLET_FACE.eye[1];
 glow(c,ex,ey,r*1.8,'#f09aff60',.5+.45*bass);
 c.save();c.beginPath();c.arc(ex,ey,r*.68,0,TAU);c.clip();
 if(A('logo'))c.drawImage(A('logo'),ex-r*.68,ey-r*.68,r*1.36,r*1.36);c.restore();
 c.save();c.strokeStyle='#e2a2ff';c.globalAlpha=.26+.59*bass;c.lineWidth=Math.max(.8,u*.003);c.beginPath();c.arc(ex,ey,r*(.84+.035*bass),0,TAU);c.stroke();c.restore();
 // A locally registered brief blink shares the exact head transform.
 const blink=phase=>smooth(-.082,0,phase)*(1-smooth(.026,.161,phase));
 const clock=t%12.9,b=Math.max(blink(clock-1.57),blink(clock-5.74),blink(clock-6.09),blink(clock-10.83));
 if(P){
  // Catchlight and the warm edge of the cheek use the head transform.
  // Fade the reflection under the moving upper lid before it reaches the iris.
  const open=1-smooth(.06,.63,b),light=.32+.37*mid+.21*high;
  const px=eyeX,py=eyeY;
  c.save();c.globalCompositeOperation='screen';
  glow(c,px,py,ph*.016,'#aa76ff',light*open);
  glow(c,px-ph*.004,py-ph*.005,ph*.0045,'#edddff',.89*open);
  glow(c,tx+pw*.31,ty+ph*.342,ph*.067,'#ff67a8',.27*light);
  glow(c,tx+pw*.274,ty+ph*.337,ph*.016,'#f782f5',.41*light);
  c.restore();
 }
 if(P&&b>.01){
  const [xu,yu,rw,rh]=VIOLET_FACE.eye,xx=eyeX,yy=eyeY,rx=ph*rw,ry=ph*rh,[iw,ih]=dims(P);
  // Sweep the upper lid over the iris. Preserve the original pixels
  // below the lash line instead of fading a second eye over the first.
  const lid=yy+ry*(-.77+1.39*b),left=xx-rx*.85,right=xx+rx*.91;
  const lash=()=>{c.moveTo(left,yy+.05*ry);c.quadraticCurveTo(xx,lid*2-yy+.19*ry,right,yy-.34*ry);};
  c.save();c.globalAlpha=smooth(.01,.27,b);
  c.beginPath();c.ellipse(xx,yy,rx,ry,-.15,0,TAU);c.clip();
  c.save();c.beginPath();lash();c.lineTo(right,yy-ry*1.2);c.lineTo(left,yy-ry*1.2);c.closePath();c.clip();
  c.filter='brightness(66%) contrast(124%)';
  c.drawImage(P,iw*(xu-.018),ih*(yu+.032),iw*.036,ih*.021,xx-rx,yy-ry*1.2,rx*2,ry*2.4);
  c.restore();
  c.strokeStyle='#2b1436';c.lineWidth=Math.max(.8,ph*.0045);c.lineCap='round';
  c.beginPath();lash();c.stroke();c.restore();
 }c.restore();
 // Genuine optical spire and filament textures are registered to a continuous
 // animated, locally displaced violet wave rather than a row of colored bars.
 const yAt=f=>h*.801+u*(-.082*Math.cos(TAU*(f-.057)*1.31)+.016*Math.sin(TAU*f*2.26-t*.44)+.025*bass*Math.sin(TAU*f*1.7+t*.85));
 if(art){
  for(let k=0;k<22;k++){
   const f=k/21,xx=w*f,yy=yAt(f),a=Math.atan2(yAt(Math.min(1,f+.012))-yAt(Math.max(0,f-.012)),w*(f===0||f===1?.012:.024));
   inkAsset(c,art,VIOLET_OPTIC_REGIONS.trails[k%5],xx,yy,w*.075,u*(.027+.02*bass),.64+.18*mid,a);
  }
  for(let i=0;i<64;i++){
   const f=i/63,v=L[i],xx=w*(.028+.944*f),yy=yAt(xx/w),len=u*(.008+.316*v*(.31+.79*seed(i+15))*(.52+.51*Math.cos(PI*f)**2)),width=Math.max(1.4,Math.min(w*.024,u*(.017+.012*v)));
   const region=VIOLET_OPTIC_REGIONS.rays[(i*7)%10];
   inkAsset(c,art,region,xx,yy-len*.48,width,len,.72+.28*v);
   filament(c,xx,yy,len,u*.0068,'#dd86ff',.54+.46*v);
   if(v>.02){c.save();c.globalCompositeOperation='screen';inkAsset(c,art,[region[0]+region[2]*.43,region[1],region[2]*.14,region[3]],xx,yy-len*.48,Math.max(.8,u*(.003+.002*v)),len,.62+.38*v);c.restore();}
   if(v>.04)inkAsset(c,art,VIOLET_OPTIC_REGIONS.rays[(i*7+3)%10],xx,yy+len*.11,width*.75,len*.34,.31+.3*v,PI);
  }
  for(let i=0;i<32;i++){
   const p=frac(seed(i+410)+t*(.065+.038*seed(i+83))),f=seed(i+70),xx=w*f+w*.028*Math.sin(t*.85+i),yy=yAt(f)-u*(.018+.12*p),r=u*(.013+.007*seed(i+35)),a=(.16+.7*high)*Math.sin(PI*p);
   inkAsset(c,art,VIOLET_OPTIC_REGIONS.rays[i%10],xx,yy,r*.7,r*2,a);
  }
 }
 dust(c,t,w,h,{count:40,color:'#d99bff',speed:.032,alpha:.36,seedOffset:56});
 shade(c,w,h,.13);
}

// Separate light and water artwork, registered to the real lake bank and torii.
// Gate pillars occlude the far light. Ripples grow and dissolve at the landing
// of each moving petal, while each lantern drifts and flickers independently.
export const LAKE_OPTIC_REGIONS=Object.freeze({rays:[[80,5,184,318],[400,11,181,313],[716,1,185,322],[1038,3,175,320],[1355,9,182,312],[76,339,194,329],[400,339,185,329],[711,340,193,329],[1033,341,188,328],[1349,341,193,328]],ripples:[[25,777,287,123],[345,778,282,121],[663,776,290,129],[985,779,286,118],[1309,778,287,120]]});
export const LAKE_LAYOUT=Object.freeze({wide:{shore:.65,pillars:[[.386,.415],[.585,.616]]},portrait:{shore:.65,pillars:[[.305,.364],[.636,.694]]}});
function lanternLakeLight(c,A,w,h,t,L,bass,mid,high,energy){
 const u=Math.min(w,h),narrow=w/h<.90,vertical=narrow&&!!A('portrait'),B=vertical?A('portrait'):A('bg'),art=A('lake-optics'),layout=LAKE_LAYOUT[vertical?'portrait':'wide'];
 // Project the painted shoreline and gate pillars through the exact cover crop.
 const q=B?coverRect(B,w,h,.50,.50):[0,0,w,h],[iw,ih]=B?dims(B):[w,h],X=f=>(f*iw-q[0])*w/q[2],Y=f=>(f*ih-q[1])*h/q[3],shore=clamp(Y(layout.shore)/h,.45,.82),sy=h*shore;
 backdrop(c,B,w,h,'#242038','#101725',.5,.5);
 water(c,B,w,h,t,shore,energy,.5,.5);
 surface(c,A('water'),w,h,shore+.07,t,.08,true);
 for(let i=0;i<12;i++){
  const f=frac(seed(i+45)+t*(.006+.007*seed(i)));
  const px=w*(f*1.62-.31),py=sy-u*(.017+.08*seed(i+78))+.009*u*wind(t*.48,i);
  c.save();c.translate(px,py);c.scale(1,.19);glow(c,0,0,w*.24,'#eabcd4',.16+.07*wind(t*.42,i));c.restore();
 }
 // Light shafts stay at the distant waterline, broken by the actual pillars.
 if(art){
  const pillar=layout.pillars.map(([a,b])=>[X(a),X(b)]);
  for(let i=0;i<64;i++){
   const f=i/63,v=spectrumSpill(L,i,.33),x=w*(.035+.93*f),y=sy-u*.012+u*.004*wind(t*.29,i),len=u*(.003+.119*v*(.185+.815*Math.sin(f*PI)**1.41))*(.31+.81*seed(i+32)),width=Math.max(1.2,Math.min(w*.022,u*(.009+.013*v))),region=LAKE_OPTIC_REGIONS.rays[i%10];
   const occluded=pillar.some(([a,b])=>x>=a&&x<=b);
   if(!occluded&&region){
    inkAsset(c,art,region,x,y-len*.48,width,len,.65+.35*v);
    filament(c,x,y,len,u*.0062,'#fface9',.52+.48*v);
    if(v>.05){c.save();c.globalCompositeOperation='screen';inkAsset(c,art,[region[0]+region[2]*.42,region[1],region[2]*.16,region[3]],x,y-len*.48,Math.max(.75,u*.0035),len,.68+.32*v);c.restore();}
   }
   if(v>.014&&!occluded){
    // The separate five reflection sprites stretch toward the viewer, split
    // into horizontal fragments rather than mirror the entire equalizer bar.
    for(let j=0;j<6;j++){
     const rr=LAKE_OPTIC_REGIONS.ripples[(i+j*3)%5],p=(j+.7)/6.7,depth=u*.008+len*p*.91,dx=u*.005*Math.sin(t*1.7+j*1.3+i*.51);
     inkAsset(c,art,rr,x+dx,sy+depth,w*(.012+.02*p)*(.5+.5*v),u*(.004+.006*p),v*(.64-.38*p)*( .45+.55*Math.sin(t*.9+i+j)**2));
    }
   }
  }
  glow(c,w*.5,sy,u*.28,'#e2a5f145',.15+.48*bass);
 }
 // Low mist diffuses the gate lamps close to the distant shore.
 c.save();c.globalCompositeOperation='screen';c.translate(w*.5,sy-u*.017);c.scale(1,.176);
 glow(c,0,0,w*.433,'#ffcfd9',.17+.04*wind(t*.34,4));c.restore();
 // Depth-sorted individual lanterns, realistic anchored bobbing and separate
 // reflections disturbed by the moving surface. Nothing glides in synchrony.
 const anchors=[[.28,.05],[.72,.06],[.07,.08],[.57,.11],[.19,.12],[.82,.13],[.37,.15],[.93,.16],[.44,.23],[.67,.30],[.12,.36],[.83,.37],[.32,.47],[.91,.61],[.195,.67],[.749,.72]];
 for(let i=0;i<anchors.length;i++){
  const [xi,f]=anchors[i],x=w*(xi+wind(t*.53,i)*.004*(.4+f)),y=sy+(h-sy)*(.063+.873*f)+wind(t,i)*u*.0046,sz=u*(.025+.352*f**1.84),r=wind(t*.89,i)*.036,flicker=.76+.20*Math.sin(t*(1.05+.4*seed(i+88))+i*1.8)**2+.04*bass;
  const a=A(['lantern','lantern2','lantern3'][i%3]),atlas=A('lights');
  // Tiny reflected streaks shift independently down the lake.
  if(art)for(let j=0;j<7;j++){
   const p=(j+.5)/7,ry=y+sz*(.11+1.32*p),rx=x+sz*.11*Math.sin(t*1.85+i*1.3+j*.72),op=flicker*(1-p)*(.64+.35*Math.sin(t*1.24+i+j)**2);
   inkAsset(c,art,LAKE_OPTIC_REGIONS.ripples[(i+j)%5],rx,ry,sz*(.75+.60*p),sz*(.075+.045*p),op);
  }
  if(atlas){
   const [iw]=dims(atlas),cell=iw/4,idx=i%8,sx=(idx%4)*cell,ystart=Math.floor(idx/4)*cell,N=10;
   for(let j=0;j<N;j++){
    const p=j/N,dy=sz*.83/N,crest=(y+j*dy-sy)/u*92+x/u*4;
    const dx=sz*(.02+.15*p)*Math.sin(t*1.84+crest),rw=sz*(1+.23*Math.sin(t*1.37+crest*1.3));
    c.save();c.globalAlpha=flicker*.93*(1-p)*(.64+.36*Math.sin(t*1.4+crest)**2);
    c.drawImage(atlas,sx,ystart+cell*(1-(j+1)/N),cell,cell/N,x+dx-rw/2,y+dy*j,rw,dy*.67);c.restore();
   }
   tile(c,atlas,i%8,4,x,y,sz,sz,r,flicker,.5,1);
  }
  else{reflection(c,a,x,y,sz,sz,r,.27);sprite(c,a,x,y,sz,sz,r,flicker,.5,1);}
  for(let j=0;j<17;j++){
   const f=j/17,dx=sz*f*(.23*Math.sin(j*1.72+t*2.2+i)+.18*wind(t,j));
   ellipse(c,x+dx,y+sz*(.05+f*.97),sz*(.14+.36*seed(j+i)),u*.0026,'#ffad53',flicker*(1-f)*.78);
  }
  glow(c,x,y-sz*.46,sz*.99,'#ffae5984',.44+.25*flicker);glow(c,x,y+sz*.18,sz*.52,'#ff9e4264',.42*flicker);
 }
 // Four separate moving boughs and five smaller sprigs. Root at the frame edge.
 // Thick branch starts beyond the left edge, with four distinct arcs.
 sprite(c,A('branch'),w*-.015,h*.045,w*(narrow?.96:.49),u*.39,.11+wind(t,0)*.034,1,1,.49,true);
 sprite(c,A('branch2'),w*.015,h*.112,w*(narrow?.86:.40),u*.37,.35+wind(t,6)*.044,.99,1,.62,true);
 sprite(c,A('branch3'),w*.015,h*.19,w*(narrow?.62:.32),u*.31,-.58+wind(t,3)*.048,1,0,.93);
 sprite(c,A('branch4'),w*.035,h*.04,w*(narrow?.53:.26),u*.29,.45+wind(t,7)*.049,1,0,.97);
 sprite(c,A('flower'),w*.145,h*.126,u*.06,u*.06,wind(t,7)*.11,1);
 sprigs(c,A('sprigs'),w,h,u,t);
 const petalsArt=A('petals');
 for(let i=0;i<30;i++){
  const p=frac(seed(i+281)+t*(.032+.043*seed(i+81))),flight=.78,startX=w*(.018+.55*seed(i+26)),endX=w*(.10+.85*seed(i+677)),landY=sy+(h-sy)*(.11+.86*seed(i+912)),s=clamp(p/flight),x=lerp(startX,endX,s)+u*.04*Math.sin(s*TAU*1.24+i)*Math.sin(PI*s),y=lerp(h*(.02+.19*seed(i+230)),landY,s),sz=u*(.01+.024*seed(i+82));
  if(p<flight)tile(c,petalsArt,i%10,5,x,y,sz,sz,p*TAU+wind(t,i),smooth(0,.06,p)*(1-smooth(flight-.04,flight,p)));
  else if(art){const age=(p-flight)/(1-flight);inkAsset(c,art,LAKE_OPTIC_REGIONS.ripples[i%5],endX,landY,sz*(1+age*6.2),sz*(.15+age*.22),.52*(1-age)**2);}
 }
 shade(c,w,h,.18);
}

// Detailed DJ instrument, real perspective-registered control locations and
// separate rotating top-view platters. Independent original volumetric optics.
export const DECK_OPTIC_REGIONS=Object.freeze({columns:[[117,29,179,323],[421,33,182,316],[718,27,193,325],[1027,33,189,318],[1331,34,178,317],[117,375,178,343],[426,386,177,331],[720,382,193,337],[1035,386,165,333],[1327,386,187,332]],halos:[[33,779,290,147],[323,777,323,152],[660,782,311,142],[971,778,324,149],[1295,784,288,139]]});
export const DECK_LAYOUT=Object.freeze({"wheels":[[0.2365,0.3612,0.1435,0.2091],[0.7624,0.3612,0.1435,0.2091]],"buttons":[[0.1576,0.7174,0.0459,0.0555],[0.2047,0.7174,0.0459,0.0555],[0.2506,0.7174,0.0459,0.0555],[0.2953,0.7174,0.0459,0.0555],[0.7059,0.7174,0.0459,0.0555],[0.7518,0.7174,0.0459,0.0555],[0.7988,0.7174,0.0459,0.0555],[0.8435,0.7174,0.0459,0.0555],[0.1576,0.7729,0.0459,0.0555],[0.2047,0.7729,0.0459,0.0555],[0.2506,0.7729,0.0459,0.0555],[0.2953,0.7729,0.0459,0.0555],[0.7059,0.7729,0.0459,0.0555],[0.7518,0.7729,0.0459,0.0555],[0.7988,0.7729,0.0459,0.0555],[0.8435,0.7729,0.0459,0.0555]],"knobs":[[0.1647,0.0377,0.0118,0.0147],[0.2082,0.0377,0.0118,0.0147],[0.3741,0.0737,0.0094,0.0131],[0.4329,0.0279,0.0118,0.0163],[0.4318,0.1292,0.0118,0.0163],[0.4318,0.224,0.0118,0.0163],[0.4329,0.3253,0.0118,0.0163],[0.5,0.0442,0.0118,0.0163],[0.5682,0.0279,0.0118,0.0163],[0.5682,0.1292,0.0118,0.0163],[0.5706,0.2272,0.0118,0.0163],[0.5694,0.3253,0.0118,0.0163],[0.6247,0.0802,0.0094,0.0131],[0.7906,0.041,0.0118,0.0147],[0.8341,0.0377,0.0118,0.0147],[0.36,0.5965,0.0153,0.018],[0.6412,0.5965,0.0153,0.018],[0.5,0.4658,0.0141,0.0196]],"faders":[[0.0471,0.6063,0.0282,0.2287],[0.4353,0.5899,0.0318,0.2091],[0.5671,0.5899,0.0318,0.2091],[0.9518,0.6063,0.0282,0.2287]]});
function deckLight(c,A,w,h,t,L,bass,mid,high){
 const u=Math.min(w,h),compact=w/h<1.35,narrow=w/h<.9,P=A('hero'),art=A('deck-optics'),controls=A('controls');
 backdrop(c,A('bg'),w,h,'#020711','#030e1b',.5,.51);
 const pw=P?w*(narrow?1.29:compact?1.12:1.17):0,ph=P?pw*dims(P)[1]/dims(P)[0]*(narrow?.89:compact?.77:.645):0,tx=(w-pw)/2,ty=h*(narrow?.92:1.022)-ph,sx=f=>tx+f*pw,sy=f=>ty+f*ph;
 const horizon=P?ty+ph*.045:h*.52;
 for(let i=0;i<32;i++){
  const f=seed(i+64),x=w*f,y=horizon-u*(.044+.35*seed(i+10));
  const z=.35+.65*seed(i+19),r=u*.057*z;
  c.save();c.translate(x,y);c.scale(1,1.5+2*z);
  glow(c,0,0,r,i%4?'#1479ff':'#bb5bff',(.32+.22*wind(t*.62,i))*z);c.restore();
 }
 // Defocused stage tubes behind the deck follow neighbourhood energy.
 // Keep their centres stable when a frequency peaks.
 c.save();c.globalCompositeOperation='screen';
 for(let j=0;j<57;j++){
  const k=Math.floor(j*64/57),v=spectrumSpill(L,k,.37),x=w*(j+.5)/57;
  const top=horizon-u*(.034+.286*seed(j+82))*(.47+.64*v);
  const width=u*(.009+.027*seed(j+113));
  const g=c.createLinearGradient(x-width,0,x+width,0);
  g.addColorStop(0,'#298bff00');g.addColorStop(.5,j%5?'#299bff':'#af6afc');g.addColorStop(1,'#327aff00');
  c.fillStyle=g;c.globalAlpha=.062+.28*v;
  c.fillRect(x-width,top,width*2,horizon-top);
  glow(c,x,top,width*1.39,'#66daff',.17+.34*v);
 }
 c.restore();
 // Long-exposure distant light clusters at distinct depths and slow phases.
 if(art){
  for(let i=0;i<34;i++){
   const f=seed(i+31),v=L[(i*13+21)%64],x=w*(.02+.96*f),y=horizon-u*(.09+.30*seed(i+60)),ww=u*(.05+.065*seed(i+9)),hh=u*(.028+.032*seed(i+59)),alpha=(.10+.18*v)*(.42+.58*Math.sin(t*.71+i)**2);
   inkAsset(c,art,DECK_OPTIC_REGIONS.halos[i%5],x,y,ww,hh,alpha,wind(t*.53,i)*.27);
  }
  // The secondary distant pillars and primary bright stage columns arise
  // from the actual spectrum. Optical texture, thickness and depth differ.
  for(let i=0;i<64;i++){
   const f=i/63,v=spectrumSpill(L,i,0.21),x=w*(.016+.968*f),center=.18+.20*Math.sin(PI*f)+.66*Math.exp(-(((f-.51)/.146)**2))+.28*Math.sin(f*PI*3)**8,base=horizon+u*.005*wind(t*.43,i),len=u*(.003+(narrow?.54:.438)*v*center)*(.28+.71*seed(i+120)),ww=Math.max(1.2,Math.min(w*.030,u*(.020+.024*v))),region=DECK_OPTIC_REGIONS.columns[(i*7)%10];
   if(!region)continue;
   if(i%3===0)glow(c,x,base-len*.51,u*.142,'#117dee8a',.38+.45*v);
   if(v>.025&&i%2===0)inkAsset(c,art,DECK_OPTIC_REGIONS.columns[(i+3)%10],x+u*.009,base-len*.55,ww*2,len*1.16,v*.23);
   inkAsset(c,art,region,x,base-len*.49,ww,len,.72+.28*v);
   filament(c,x,base,len,u*.013,i%4?'#26c5ff':'#718eff',.54+.46*v);
   if(v>.018){c.save();c.globalCompositeOperation='screen';inkAsset(c,art,[region[0]+region[2]*.41,region[1],region[2]*.18,region[3]],x,base-len*.49,Math.max(.8,u*(.0031+.0015*v)),len,.72+.28*v);c.restore();}
   if(v>.06&&i%2===0)inkAsset(c,art,DECK_OPTIC_REGIONS.halos[i%5],x,base,w*.04,u*.019,.28+.36*v);
  }
  for(let i=0;i<7;i++){const f=seed(i+94);inkAsset(c,art,DECK_OPTIC_REGIONS.halos[i%5],w*f,horizon+u*.02,u*.19,u*.026,.13+.25*mid);}
 }
 // Solid console is layered in front of the stage. Its actual controls stay
 // attached through normalized source coordinates as the format changes.
 if(P)c.drawImage(P,tx,ty,pw,ph);
 for(let i=0;i<2;i++){
  const [cx,cy,rx,ry]=DECK_LAYOUT.wheels[i],x=sx(cx),y=sy(cy),rX=rx*pw,rY=ry*ph,disc=A(i?'wheel2':'wheel'),rot=t*(i?-.36:.43)+i*.87;
  if(disc&&rX>0&&rY>0){
   c.save();c.translate(x,y);c.scale(1,rY/rX);c.rotate(rot);c.beginPath();c.arc(0,0,rX,0,TAU);c.clip();c.drawImage(disc,-rX,-rX,rX*2,rX*2);c.restore();
   glow(c,x,y,rX*.95,'#33dfff40',.18+.44*bass);
   // Two platter rims carry independent low and high frequency meters.
   c.save();c.translate(x,y);c.scale(rX,rY);
   for(let j=0;j<32;j++){
    const a=j*TAU/32+rot,level=L[i*32+j];
    c.beginPath();c.arc(0,0,.873,a,a+TAU/32*.82);
    c.strokeStyle='#82eaff';c.globalAlpha=.16+.84*level;c.lineWidth=.018+.033*level;c.stroke();
   }
   c.restore();
   // The polished rim catches two fixed lamps while the platter moves.
   c.save();c.globalCompositeOperation='screen';
   for(const side of [-1,1]){
    const a=-PI/2+side*.97+.046*wind(t,i+side);
    glow(c,x+rX*Math.cos(a),y+rY*Math.sin(a),rX*.26,'#0baaff',.65);
    c.beginPath();c.ellipse(x,y,rX*.994,rY*.994,0,a-.32,a+.32);
    c.strokeStyle='#dbfcff';c.lineWidth=u*.012;c.stroke();
   }
   c.restore();
   c.save();c.strokeStyle='#65eaff';c.globalAlpha=.76+.24*bass;c.shadowColor='#05bfff';c.shadowBlur=u*.018;c.lineWidth=Math.max(.9,u*.006);c.beginPath();c.ellipse(x,y,rX*.994,rY*.994,0,0,TAU);c.stroke();c.shadowBlur=0;c.strokeStyle='#dbf9ff';c.lineWidth=Math.max(.7,u*.0014);c.stroke();c.restore();
  }
 }
 DECK_LAYOUT.buttons.forEach(([x,y,sw,sh],i)=>{
  const v=L[(i*7+11)%64],xx=sx(x),yy=sy(y),bw=pw*sw,bh=ph*sh,btn=A(['button','button2','button3'][i%3]);
  if(controls){
   const [iw]=dims(controls),cell=iw/6,index=i%4<2?[0,1,4,5,6,8,9,11,12,13,15,16,17][i%13]:[2,10,14][i%3];
   c.save();c.globalCompositeOperation='screen';c.globalAlpha=.23+.69*v;
   c.drawImage(controls,(index%6+.065)*cell,(Math.floor(index/6)+.22)*cell,cell*.87,cell*.56,xx-bw*.44,yy-bh*.45,bw*.88,bh*.90);c.restore();
  }
  else sprite(c,btn,xx,yy,bw,bh,0,.28+.72*v);
  glow(c,xx,yy,Math.max(bw,bh)*.6,i%3===1?'#ffb04f70':'#27dfff70',.5*v);
 });
 DECK_LAYOUT.knobs.forEach(([x,y,rx,ry],i)=>{
  const v=L[(i*11+30)%64],xx=sx(x),yy=sy(y),rX=pw*rx,rY=ph*ry,knob=A('knob');
  if(knob&&rX>0&&rY>0){c.save();c.translate(xx,yy);c.scale(1,rY/rX);c.rotate(.5*wind(t*.31,i)+1.6*v);const [iw,ih]=dims(knob);c.beginPath();c.arc(0,0,rX,0,TAU);c.clip();c.drawImage(knob,0,0,iw,ih*.73,-rX,-rX,rX*2,rX*2);c.restore();}
 });
 DECK_LAYOUT.faders.forEach(([x,y,sw,sh],i)=>{
  const v=L[[7,31,53][i%3]],xx=sx(x),yy=sy(y),bw=pw*sw,bh=ph*sh,a=A('fader');
  if(a&&bw>0&&bh>0){
   const [iw,ih]=dims(a);
   c.save();c.fillStyle='#080d14';c.fillRect(xx-bw*.46,yy-bh*.46,bw*.92,bh*.92);
   c.drawImage(a,0,ih*.46,iw,ih*.51,xx-bw*.42,yy-bh*.47,bw*.84,bh*.94);
   c.drawImage(a,0,ih*.22,iw,ih*.22,xx-bw*.50,yy+(v-.5)*bh*.60-bh*.085,bw,bh*.17);c.restore();
  }
 });
 dust(c,t,w,h,{count:35,color:'#a0dcff',speed:.038,top:.05,bottom:.51,alpha:.21,seedOffset:58});
 shade(c,w,h,.16);
}

// City has four independent right/left foreground buildings, original
// frequency-light and wet-road textures, and perspective-correct reflections.
export const COUPE_OPTIC_REGIONS=Object.freeze({rays:[[58,1,222,387],[376,2,177,386],[645,0,247,388],[955,1,229,387],[1258,0,233,385],[57,392,216,396],[353,392,220,391],[666,392,209,392],[952,392,236,393],[1266,392,228,394]],ripples:[[11,847,283,143],[318,849,290,136],[629,848,285,136],[932,848,285,142],[1237,846,296,145]]});
export const COUPE_LAYOUT=Object.freeze({"shore":0.69,"sun":[0.5,0.315],"lamps":[[0.68917,0.42166,0.15815,0.13671],[0.92914,0.41398,0.1174,0.1275]],"wheels":[[0.09191,0.8776,0.04547],[0.46642,0.97731,0.08136],[0.8505,0.93199,0.07059]]});
// One sheet per canvas, with 16 fixed strips of wet asphalt per light
// colour. Pixel rows stay registered to the road as the lights pulse.
const roadSheets=new WeakMap();
function asphaltSheet(c){
 let surface=roadSheets.get(c);
 if(surface)return surface;
 const width=16*64,height=3*128;
 surface=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(width,height):
  typeof document!=='undefined'?document.createElement('canvas'):new c.canvas.constructor(width,height);
 surface.width=width;surface.height=height;
 const g=surface.getContext('2d'),im=g.createImageData(width,height);
 const colors=[[238,8,127],[255,104,196],[255,25,100]];
 for(let n=0;n<16;n++)for(let row=0;row<128;row++){
  const f=row/127,v=seed(n*157+row),broad=seed(n*133+Math.floor(row/3));
  const x0=32+(v-.5)*14+(broad-.5)*11,span=5+v*12+f*9;
  const fade=(1-f)**1.35;
  for(let x=1;x<63;x++){
   const d=(x-x0)/span,grain=seed(n*133+row*19+Math.floor(x/5));
   const sheen=.22*Math.exp(-(((x-32)/16)**2));
   const streak=Math.max(0,1-d*d)*(.14+.86*broad)*(.25+.75*grain);
   const a=Math.min(255,Math.round(255*fade*(sheen+streak)));
   for(let k=0;k<3;k++){
    const p=4*((row+k*128)*width+n*64+x);
    im.data[p]=colors[k][0];im.data[p+1]=colors[k][1];im.data[p+2]=colors[k][2];im.data[p+3]=a;
   }
  }
 }
 g.putImageData(im,0,0);roadSheets.set(c,surface);return surface;
}
function neonCoupeLight(c,A,w,h,t,L,bass,mid,high,energy){
 const u=Math.min(w,h),narrow=w/h<.9,B=A('bg'),P=A('hero'),art=A('coupe-optics');
 const q=B?coverRect(B,w,h,.50,.50):[0,0,w,h],[iw,ih]=B?dims(B):[w,h],X=f=>(f*iw-q[0])*w/q[2],Y=f=>(f*ih-q[1])*h/q[3],shore=clamp(Y(COUPE_LAYOUT.shore)/h,.46,.85),base=h*shore;
 backdrop(c,B,w,h,'#170721','#090817',.5,.5);
 // A separate original sun fills the composition independently of the background crop.
 const S=A('sun'),[sunX,sunY]=COUPE_LAYOUT.sun,sunSize=Math.min(w*(narrow?.94:.46),h*(narrow?.56:.628))*(1+.009*bass),sunCY=Math.max(sunSize*.5+h*.025,h*(narrow?.30:sunY));
 glow(c,w*sunX,sunCY,sunSize*.92,'#ff247c3b',.25+.39*bass);
 sprite(c,S,w*sunX,sunCY,sunSize,sunSize,0,.97+.03*bass);
 // The sun artwork already contains three cutouts. Continue their
 // spacing below the equator instead of overdrawing the upper hemisphere.
 if(S){
  c.save();c.beginPath();c.arc(w*sunX,sunCY,sunSize*.432,0,TAU);c.clip();
  c.fillStyle='#420439cf';
  for(const f of [.096,.223,.331])c.fillRect(w*sunX-sunSize*.5,sunCY+sunSize*f,sunSize,sunSize*.023);
  c.restore();
 }
 const road=A('floor');
 if(road)c.drawImage(road,0,base,w,h-base);
 // An asphalt microfacet stays in place as the reflected lights change.
 const asphalt=asphaltSheet(c);
 function roadLight(px,py,depth,width,band,alpha){
  if(depth<=0||alpha<=0)return;
  const slot=Math.floor(px*101/w)&15;
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=clamp(alpha);
  c.drawImage(asphalt,slot*64,128*band,64,128,px-width,py,width*2,depth);c.restore();
 }
 roadLight(w*.5,base,h-base,w*.39,0,.42);
 // Foreground towers have exact-window masks, preserving the drawn architecture.
 for(let i=0;i<4;i++){
  const side=i<2?-1:1,xx=w*(.5+side*(i%2?.465:.36)),yy=base+u*.011*(i%2),asset=A(['building','building2','building3','building4'][i]),[bw,bh]=fit(asset,w*(narrow?.23:.21),u*(.64+.09*(i%2)));
  if(!asset)continue;
  c.save();c.globalAlpha=.17;c.translate(xx,yy);c.scale(1,-.30);c.drawImage(asset,-bw/2,-bh,bw,bh);c.restore();
  sprite(c,asset,xx,yy,bw,bh,0,.89,.5,1);
  const mask=A(['window-mask','window-mask2','window-mask3','window-mask4'][i]);
  if(mask&&bw>0&&bh>0){
   const [mw,mh]=dims(mask),cols=4,rows=7;
   for(let k=0;k<cols*rows;k++){
    const col=k%cols,row=Math.floor(k/cols),sx=mw*col/cols,sy=mh*row/rows,f=smooth(.17,.83,Math.sin(t*(.15+.05*seed(k+57))+k*1.96+i)*.5+.5);
    c.save();c.globalAlpha=.92*(1-f);c.drawImage(mask,sx,sy,mw/cols,mh/rows,xx-bw/2+bw*col/cols,yy-bh+bh*row/rows,bw/cols,bh/rows);c.restore();
   }
  }
  glow(c,xx,yy+u*.027,u*.17,i%2?'#e71d9b66':'#1dcae74d',.18+.18*mid);
 }
 if(art){
  // A broad faint magenta bloom joins the individual light feet to the wet road.
  glow(c,w*.5,base-u*.028,u*.40,'#ea249f4d',.16+.34*bass);
  // A skyline of textured luminous pillars is recessed behind the car;
  // small and large reflective strips extend forward from each stem.
  for(let i=0;i<64;i++){
   const f=i/63,v=spectrumSpill(L,i,0.52),x=w*(.018+.964*f),y=base-u*(.009+(narrow?.091:.056)*smooth(.19,.41,f)*(1-smooth(.65,.87,f)))+u*.004*wind(t*.37,i),len=u*(.004+(narrow?.34:.31)*v*(.15+.85*Math.sin(PI*f)**1.05))*(.52+.61*seed(i+29)**1.3),width=Math.max(1.4,Math.min(w*.029,u*(.019+.024*v))),region=COUPE_OPTIC_REGIONS.rays[(i*7)%10];
   if(region){inkAsset(c,art,region,x,y-len*.49,width,len,.71+.29*v);if(v>.018){c.save();c.globalCompositeOperation='screen';inkAsset(c,art,[region[0]+region[2]*.41,region[1],region[2]*.18,region[3]],x,y-len*.49,u*.0037,len,.78+.22*v);c.restore();}}
   filament(c,x,y,len,u*.0096,'#ff4fbf',.53+.47*v);
   if(v>.025)roadLight(x,base,Math.min(h-base,(base-y+len)*.91),u*.027,1,v*.84);
  }
 }
 // Car is anchored to the tyre contact points. Subtle deterministic body
 // suspension compression leaves the lower silhouette fixed on the asphalt.
 const [pw,ph]=fit(P,w*(narrow?.95:.736),h*(narrow?.382:.389)),x=w*(narrow?.5:.538),ground=h*(narrow?.875:.925),tx=x-pw/2,ty=ground-ph;
 if(P&&pw>0&&ph>0){
  const [cw,ch]=dims(P),N=17,compression=u*.0021*wind(t*1.31,2),floorDepth=h-ground;
  // Mirror the actual vehicle image, widening and offsetting the reflected
  // slices along stationary pavement grain. It is faded at depth and remains on the road.
  c.save();c.beginPath();c.rect(0,ground,w,floorDepth);c.clip();
  for(let i=0;i<N;i++){
   const f=i/N,sy=ch*(1-(i+1)/N),sh=ch/N,dy=ph*.53/N,dx=u*(.001+.004*f)*Math.sin(i*.75),rw=pw*(1+.095*f);
   c.save();c.globalAlpha=.36*(1-f)*(.58+.42*seed(i+17));c.drawImage(P,0,sy,cw,sh,x-rw/2+dx,ground+dy*i,rw,dy*.74);c.restore();
  }c.restore();
  c.save();c.translate(x,ground-u*.003);c.scale(1,.21);glow(c,0,0,pw*.47,'#05040be9',.96);c.restore();
  for(const [wx,wy,wr] of COUPE_LAYOUT.wheels){
   const xx=tx+pw*wx,yy=ty+ph*wy;
   ellipse(c,xx,yy+u*.003,pw*wr,u*.014,'#020309',.81);
  }
  const off=f=>compression*(1-smooth(.12,.86,f));
  c.save();c.imageSmoothingQuality='high';
  for(let i=0;i<N;i++){
   const f=i/N,sy=ch*f,sh=Math.min(ch-sy,ch/N+.4),dy=ph/N,d=off(f),next=off((i+1)/N);
   c.drawImage(P,0,sy,cw,sh,tx,ty+ph*f+d,pw,dy+next-d+.35);
  }
  c.restore();
  COUPE_LAYOUT.lamps.forEach(([lx,ly,lw,lh],i)=>{
   const lamp=A(i?'lamp2':'lamp'),xx=tx+pw*lx,yy=ty+ph*ly+off(ly),ww=pw*lw,hh=ph*lh;
   if(lamp){c.save();c.globalCompositeOperation='screen';c.globalAlpha=.34+.66*bass;c.drawImage(lamp,xx-ww/2,yy-hh/2,ww,hh);c.restore();}
   glow(c,xx,yy,u*(.064+.029*bass),'#ff267d99',.45+.53*bass);
   roadLight(xx,ground,h-ground,ww*.91,2,.32+.58*bass);
  });
 }
 // Soft independent airborne droplets drifting past the illuminated skyline.
 dust(c,t,w,h,{count:36,color:'#ec6bea',speed:.058,top:.13,bottom:.75,alpha:.22+.21*high,seedOffset:59});
 shade(c,w,h,.17);
}

// The pane is between city and viewer. Refracted light samples the spectrum
// at the horizontal position of each bead. No previous frame is required.
export const RAIN_REGIONS={shafts:[[140,15,179,404],[431,16,182,403],[720,15,204,404],[1013,15,184,404],[1306,15,181,404],[140,425,182,402],[426,425,186,401],[722,425,182,402],[1017,425,180,402],[1308,425,182,401]],reflections:[[65,858,258,79],[323,858,324,78],[647,858,314,78],[986,859,309,77],[1295,859,258,78]],beads:[[55,43,265,259],[420,40,261,265],[777,42,266,264],[1121,42,273,266],[105,350,167,307],[475,349,140,308],[823,349,164,309],[1179,349,156,309],[152,708,71,317],[515,709,64,316],[870,708,67,317],[1231,708,63,317]]};
function rainGlass(c,A,w,h,t,L,bass,mid,high){
 const u=Math.min(w,h),narrow=w/h<.9,base=h*.772,art=A('rain-optics'),drops=A('beads'),lights=A('lights');
 backdrop(c,A('bg'),w,h,'#05101d','#1d293b',.5,.44);
 const street=[[.05,.39],[.125,.51],[.30,.53],[.416,.45],[.69,.53],[.80,.46],[.88,.38],[.958,.51]];
 // Two pairs of lamps sit at the kerbs behind the wet glass.
 for(const side of [-1,1]){
  const x=w*(.5+.376*side),y=h*(side<0?.382:.363);
  c.save();c.fillStyle='#0c1118ac';c.fillRect(x-u*.012,y,u*.024,base-y);
  for(const sign of [-1,1]){
   const px=x+sign*u*.038;
   glow(c,px,y,u*.127,'#ff9228',.54);
   ellipse(c,px,y,u*.021,u*.032,'#ffb05a',.76);
   glow(c,px,y,u*.046,'#fff2b6',.97);
  }
  c.restore();
 }
 // Only a defocused glow reaches the inside of the glass.
 for(let i=0;i<street.length;i++){
  const [px,py]=street[i],x=w*px,y=h*py,r=u*(.069+.056*seed(i+7))*(.85+.74*Math.abs(px-.5)),a=.78+.16*wind(t*1.2,i)+.11*mid;
  glow(c,x,y,r*1.5,'#ff8f279e',a);
  glow(c,x,y,r*.53,'#ffe196c0',a);
  if(lights)tile(c,lights,i,4,x,y,r*1.54,r*1.54,0,a);
  else sprite(c,A(['lantern','lantern2','lantern3'][i%3]),x,y,r,r,0,.36);
 }
 const sill=c.createLinearGradient(0,base,0,h);
 sill.addColorStop(0,'#02050a');sill.addColorStop(.29,'#060e19');sill.addColorStop(1,'#152434');
 c.fillStyle=sill;c.fillRect(0,base,w,h-base);
 surface(c,A('floor'),w,h,.786,t,.49,true);
 const inner=narrow?.088:.12,outer=narrow?.912:.88,step=w*(outer-inner)/41;
 const sample=f=>L[Math.round(clamp(f)*63)];
 if(art){
  for(let i=0;i<42;i++){
   const f=i/41,x=w*lerp(inner,outer,f),first=Math.floor(64*i/42),last=Math.floor(64*(i+1)/42),v=last-first===2?Math.max(L[first],L[first+1]):L[first];
   const height=u*(.008+v*(.016+.289*Math.sin(f*PI)**2.63)*(.28+.84*seed(i+27))),width=step*(1.04+.52*v),r=RAIN_REGIONS.shafts[(i*3)%10];
   inkAsset(c,art,r,x,base-height*.50,width,height,.40+.60*v);
   if(v>.01){
    c.save();c.globalCompositeOperation='screen';
    inkAsset(c,art,[r[0]+r[2]*.34,r[1],r[2]*.32,r[3]],x,base-height*.49,step*.44,height,.73+.26*v);
    for(let j=0;j<4;j++){
     const p=(j+.4)/4,y=base+u*.009+p*height*.64,dx=u*.005*wind(t*1.75,i+j);
     inkAsset(c,art,RAIN_REGIONS.reflections[(i+j)%5],x+dx,y,step*(1.5+2*p),u*(.006+.018*p),(.52-.35*p)*v);
    }c.restore();
   }
  }
  for(let i=0;i<26;i++){
   const f=i/25,x=w*f,v=sample(f);
   inkAsset(c,art,RAIN_REGIONS.reflections[i%5],x,base-u*.001,w*.06,u*.009,.30+.49*v);
  }
 }
 // Speed changes in short spurts as a wet trail releases surface tension.
 // Smaller pinned beads collect on the pane and fade before respawning.
 c.save();c.beginPath();c.rect(0,0,w,base);c.clip();
 for(let i=0;i<410;i++){
  const running=i<48,p=frac(seed(i+333)+t*(running?.056+.095*seed(i+34):.016+.017*seed(i+81)));
  const s=running?p-.073*Math.sin(2*TAU*p):seed(i+510)+p*.008,xx=w*seed(i+121)+u*(running?.005:.0004)*Math.sin(21*s+i),yy=base*(running?1.12*s-.06:s);
  const opacity=smooth(0,.07,p)*(1-smooth(.89,1,p)),r=u*(running?.009+.014*seed(i+11):.004+.014*seed(i+17)**3);
  const freq=sample((xx/w-inner)/(outer-inner)),refract=freq*smooth(.30,.77,yy/h),idx=running?8+i%4:i%8;
  if(running){
   const trail=u*(.026+.21*seed(i+61))*smooth(.02,.19,p);
   c.save();c.lineCap='round';c.lineWidth=Math.max(.6,r*.25);c.strokeStyle='#b0c8df';c.globalAlpha=opacity*(.15+.10*high);
   c.beginPath();c.moveTo(xx,yy);c.bezierCurveTo(xx-r*.35,yy-trail*.38,xx+r*.60,yy-trail*.72,xx-r*.14,yy-trail);c.stroke();c.restore();
  }
  if(drops)inkAsset(c,drops,RAIN_REGIONS.beads[idx],xx,yy,r*(running?.96:1.65),r*(running?3.3:2.0),opacity*(.86+.14*refract));
  else sprite(c,A('drop'),xx,yy,r*1.6,r*2.4,0,opacity*.72);
  // A dark upper edge and a bright lower lip describe the curved glass.
  if(r>u*.009){
   c.save();c.translate(xx,yy);c.scale(running?.51:.83,running?1.42:.94);
   c.globalAlpha=opacity*.72;c.lineWidth=r*.19;
   c.beginPath();c.arc(0,0,r,.96*PI,1.79*PI);c.strokeStyle='#060f1f';c.stroke();
   c.beginPath();c.arc(0,0,r,.14*PI,.61*PI);c.strokeStyle='#cce6ff';c.stroke();
   c.restore();
  }
  // The warm inverted caustic moves through the bead as it runs past a lamp.
  let amber=0;
  for(const [sx,sy] of street){
   const distance=((xx-w*sx)**2+(yy-h*sy)**2)/(u*u*.027);
   amber=Math.max(amber,1/(1+distance*distance));
  }
  if(amber>.09){
   glow(c,xx,yy,r*1.65,'#ff811a',opacity*amber*.74);
   ellipse(c,xx-r*.17,yy+r*.4,r*.41,r*.23,'#ffdc89',opacity*amber);
  }
  if(refract>.04)ellipse(c,xx+r*.12,yy+r*.44,r*.36,r*.21,'#e6f6ff',opacity*refract*.83);
 }
 c.restore();
 for(const px of [inner-.018,outer+.018]){
  const x=px*w,d=u*.029,frame=c.createLinearGradient(x-d/2,0,x+d/2,0);
  for(const [p,color] of [[0,'#080d16'],[.10,'#293644'],[.17,'#0c121d'],[.57,'#03070e'],[.87,'#080e19'],[1,'#344359']])frame.addColorStop(p,color);
  c.fillStyle=frame;c.fillRect(x-d/2,0,d,base+u*.02);
 }
 c.fillStyle='#03060c';c.fillRect(0,base,w,u*.034);
 c.fillStyle='#3e546c';c.fillRect(0,base+u*.034,w,Math.max(.7,u*.002));
 // Warm window lights caught in wet patches in front of the sill.
 for(let i=0;i<34;i++){
  const px=seed(i+217),x=w*px,y=base+(h-base)*(.26+.73*seed(i+11)),r=u*(.006+.014*seed(i+34));
  const strength=(.34+.23*high)*(.74+.26*wind(t,i));
  if(lights)tile(c,lights,i%8,4,x,y,r*3,r*3,0,strength);
  if(drops)inkAsset(c,drops,RAIN_REGIONS.beads[i%4],x,y,r*1.55,r*.98,strength);
 }
 glow(c,w*.5,base,u*.34,'#93baff38',.09+.48*bass);
 shade(c,w,h,.28);
}

// The stem is rooted at the base of the glass dome. Its local coordinate
// system carries the bloom and leaf joints, while the dome stays on the floor.
export const ROSE_REGIONS={shafts:[[161,25,84,320],[467,25,87,320],[770,25,81,318],[1075,25,82,319],[1377,24,82,320],[154,400,97,323],[456,400,107,324],[769,400,88,323],[1075,400,92,324],[1373,398,90,326]],stars:[[74,811,220,91],[386,798,237,121],[686,787,246,141],[1021,808,193,101],[1320,804,211,107]]};
function roseDome(c,A,w,h,t,L,bass,mid,high){
 const u=Math.min(w,h),narrow=w<h*.90,r=Math.min(w*.47,h*.49),cx=w*.5,cy=h*(narrow?.50:.49),ground=cy+r*.79;
 const bud=A('hero'),stem=A('stem'),orb=A('orb'),art=A('rose-optics'),leaf=A('leaves'),petal=A('petals');
 backdrop(c,A('bg'),w,h,'#150508','#050508');
 surface(c,A('floor'),w,h,ground/h-.06,t,.44,true);
 c.save();c.fillStyle='#09031161';c.fillRect(0,0,w,h);c.restore();
 glow(c,cx,cy,r*1.32,'#57050e66',.28+.29*bass);
 c.save();c.translate(cx,ground+r*.07);c.scale(1,.18);
 glow(c,0,0,r*.92,'#030206ed',.95);c.restore();
 ellipse(c,cx,ground+r*.072,.79*r,.061*r,'#0e0508',.66);
 ellipse(c,cx,ground+r*.062,.768*r,.035*r,'#ff372b',.21);
 // The back of the elliptical spectrum is seen through the rose.
 const shaft=(i,x,y,v,len,alpha,reflection=false)=>{
  if(!art)return;
  const reg=ROSE_REGIONS.shafts[(i*7)%10],ww=r*(.024+.017*v);
  inkAsset(c,art,reg,x,y+(reflection?1:-1)*len*.48,ww,len,alpha,reflection?PI:0);
  if(!reflection)filament(c,x,y,len,r*.017,'#ff785d',alpha);
  if(v>.04&&!reflection){
   c.save();c.globalCompositeOperation='screen';
   inkAsset(c,art,[reg[0]+reg[2]*.385,reg[1],reg[2]*.23,reg[3]],x,y-len*.5,r*.016,len,alpha);c.restore();
  }
 };
 for(let i=0;i<32;i++){
  const f=i/31,dx=2*f-1,x=cx+dx*r*.77,y=ground-r*(.185+.115*Math.sqrt(1-dx*dx)),v=L[63-2*i];
  shaft(i,x,y,v,r*(.012+.20*v),.12+.21*v);
 }
 const lean=.049*wind(t*.73,7),stemH=r*.856;
 c.save();c.translate(cx,ground);c.rotate(lean);
 if(stem)c.drawImage(stem,-r*.055,-stemH,r*.11,stemH);
 for(const [i,side,dy,size,angle] of [[0,-1,.32,.37,.42],[1,1,.42,.41,.28]]){
  const sy=-r*dy,a=angle+.092*wind(t*.94,i+1);
  c.save();c.translate(0,sy);c.scale(side,1);c.rotate(a);
  glow(c,r*size*.54,-r*size*.39,r*size*.6,'#ffab3959',.42+.17*wind(t,i));
  if(leaf)tile(c,leaf,i,5,0,0,r*size,r*size,0,.98,.04,.94);
  else sprite(c,A(i?'leaf2':'leaf'),0,0,r*size,r*size,0,1,0,.9);
  c.restore();
 }
 const tilt=-.036+.047*wind(t*.81,3),width=r*(1.086+.012*wind(t,3));
 glow(c,0,-stemH-r*.28,r*.69,'#ff192940',.38+.26*bass);
 c.save();c.globalCompositeOperation='screen';
 sprite(c,bud,0,-stemH+r*.11,width*1.035,r*.9,tilt,.19,.5,.98);
 c.restore();
 sprite(c,bud,0,-stemH+r*.11,width,r*.87,tilt,1,.5,.98);
 // Warm side light skims the rotating petals, independent of audio.
 c.save();c.globalCompositeOperation='screen';
 glow(c,-r*.23,-stemH-r*.36,r*.33,'#ff461f',.27+.07*wind(t,3));
 glow(c,r*.28,-stemH-r*.23,r*.21,'#e21a19',.27);
 c.restore();
 for(let j=0;j<11;j++){
  const f=frac(t*.036+seed(j+523)),a=f*TAU;
  glow(c,r*.41*Math.cos(a),-stemH-r*(.31+.25*Math.sin(a)),r*.099,'#ff3f35',.32*Math.sin(f*PI));
 }
 c.restore();
 // Transparent outer shell and slow clockwise travelling glints.
 if(orb)sprite(c,orb,cx,cy,2.08*r,2.08*r,t*.105,.43+.14*high);
 for(let j=0;j<7;j++){
  const a=3.51+j*.097+.063*wind(t*.4,j),rr=r*(.928+.035*seed(j+4));
  c.save();c.translate(cx+rr*Math.cos(a),cy+rr*Math.sin(a));c.rotate(a);
  ellipse(c,0,0,r*.004,r*(.005+.026*seed(j+81)),'#fff2da',.24+.21*wind(t*.62,j));
  c.restore();
 }
 if(art)for(let i=0;i<8;i++){
  const a=i*TAU/8+t*.063-PI*.5,rad=r*(i%2?.913:.982),p=.5+.5*Math.cos(t*.88+i*2.47),s=r*(.084+.145*p**3+.071*high);
  inkAsset(c,art,ROSE_REGIONS.stars[i%5],cx+rad*Math.cos(a),cy+rad*Math.sin(a),s,s*.72,.24+.64*p**2);
 }
 // Project the front arc; use the strongest of adjacent bands so narrow
 // transient peaks survive the perspective projection. Reflect onto the plinth.
 for(let i=0;i<32;i++){
  const f=i/31,dx=2*f-1,k=Math.sqrt(1-dx*dx),x=cx+dx*r*.77,y=ground-r*(.18-.142*k);
  const v=Math.max(L[i*2],L[i*2+1]),len=r*(.009+(.052+.329*k**3)*v)*(.46+.73*seed(i+52));
  shaft(i,x,y,v,len,.76+.24*v);
  c.save();c.globalCompositeOperation='screen';
  c.lineCap='round';c.strokeStyle='#fff0da';c.lineWidth=r*.011;
  c.globalAlpha=.22+.74*v;c.beginPath();c.moveTo(x,y);c.lineTo(x,y-len*.88);c.stroke();c.restore();
  shaft(i,x,ground+r*(.092+.024*k),v,len*.47,.097+.118*v,true);
  if(i%3===0&&art)inkAsset(c,art,ROSE_REGIONS.stars[i%5],x,y,r*.20,r*.065,.21+.44*v);
 }
 glow(c,cx,ground-r*.046,r*.31,'#ff664660',.23+.56*bass);
 for(let i=0;i<23;i++){
  const p=frac(seed(i+714)+t*(.033+.053*seed(i+2))),side=i%2?-1:1,phase=i*1.81;
  const xx=cx+side*r*(.28+.98*p+.21*Math.sin(p*TAU+phase)),yy=cy+r*(-.50+1.54*p),sz=r*(.044+.123*seed(i+10)**2),a=smooth(0,.16,p)*(1-smooth(.88,1,p));
  c.save();c.translate(xx,yy);c.rotate(phase+p*4.2+.32*wind(t,i));c.scale(1,.24+.76*Math.abs(Math.sin(phase+p*7.1)));
  if(petal)tile(c,petal,i%5,5,0,0,sz,sz,0,a);
  else sprite(c,A(['petal','petal2','petal3'][i%3]),0,0,sz,sz,0,a);
  c.restore();
 }
 shade(c,w,h,.28);
}

function branches(c,a,b,flower,w,h,u,t){sprite(c,a,w*-.015,h*.13,w*.58,u*.34,wind(t,2)*.021,1,0,.65);sprite(c,b,w*.10,h*.065,w*.28,u*.16,wind(t,5)*.038,1,0,.52);if(flower)for(let i=0;i<3;i++){sprite(c,flower,w*(.105+.035*i),h*(.063+.028*i)+wind(t,i)*u*.003,u*.033,u*.033,wind(t,i)*.13,.85);}}
function sprigs(c,a,w,h,u,t){for(let i=0;i<5;i++){const x=w*(.025+.065*i),y=h*(.11+.015*Math.sin(i*1.7));tile(c,a,i,5,x,y,u*(.12+.015*(i%2)),u*.14,wind(t,i+2)*.08-.30+i*.085,.91,.12,.86);}}
function ribbonPath(c,cx,cy,rx,ry,t,phase,alpha,color){
 c.save();c.strokeStyle=color;c.lineCap='round';for(let j=0;j<4;j++){c.lineWidth=1+j*.85;c.globalAlpha=alpha*(1-j*.19);c.beginPath();for(let i=0;i<=100;i++){const a=i/100*TAU,x=cx+Math.cos(a+phase)*rx*(1+.12*Math.sin(a*3+t*.48+phase)),y=cy+Math.sin(a*1.02+phase)*ry+Math.sin(a*3+t*.6+phase)*ry*.21+j*1.6;if(i)c.lineTo(x,y);else c.moveTo(x,y);}c.stroke();}c.restore();
}
function captions(c,m,w,h,u,ink,styledCaption){
 if(!m.track&&!m.artist)return;const b={x:w*.24,y:h*.86,w:w*.42,h:h*.088,size:u*.044,safeInk:true},color=ink?'#1d1a17':'#fff4d5';
 styledCaption(c,m,'track',b,[{color,font:'sans-serif',weight:600}]);styledCaption(c,m,'artist',{...b,y:h*.936,size:u*.028,h:h*.05},[{color,font:'sans-serif'}]);
}
export function createCollectionRenderers({styledCaption}){
 const entries=Object.fromEntries(FIRST_COLLECTION.map(entry=>[entry.scene,(c,w,h,s,t,m,im)=>{
 const id=entry.id,A=n=>image(im,id,n),B=A('bg'),u=Math.min(w,h),narrow=w<h*.90,L=collectionLevels(s),bass=clamp(num(s.bass)),mid=clamp(num(s.mid)),high=clamp(num(s.high)),energy=clamp(num(s.energy));t=Math.max(0,t);
 const cold={core:'#d9f5ff',color:'#49bfff',width:Math.max(1,u*.003)};
 const pink={core:'#fff0fa',color:'#ec60c4',width:Math.max(1,u*.003)};
 const gold={core:'#ffefd1',color:'#f3a342',width:Math.max(1,u*.0026)};
 switch(entry.scene){
 case 'inkSakura':{
  backdrop(c,B,w,h,'#f3e7d4','#ead8bc',.50,.50);if(A('ink-art')){sakuraInk(c,A('ink-art'),w,h,t,L,s,m,styledCaption);}else{inkStroke(c,w,h,t,L,h*.54);captions(c,m,w,h,u,true,styledCaption);}sakuraBranches(c,A,w,h,u,t);petals(c,A('petal'),t,w,h,9,'#eaa2b0',A('petals'));break;}
 case 'filmProjector':{
  backdrop(c,B,w,h,'#0a0807','#211307',.45,.5);
  projectorOptics(c,A,w,h,t,L,bass,high,m,styledCaption);break;}
 case 'moonWolf':{
  backdrop(c,B,w,h,'#07111d','#02060f',w/h<1.50?.99:.50,.33);
  wolfFrost(c,A,w,h,t,L,bass,mid,high);break;}
 case 'iceDragon':{
  backdrop(c,B,w,h,'#040b11','#030608');
  dragonCrystals(c,A,w,h,t,L,bass,mid,high);break;}
 case 'shatteredWorld':{
  backdrop(c,B,w,h,'#111a20','#090d10');
  planetMagma(c,A,w,h,t,L,bass,mid,high,clamp(num(s.beat)));break;}
 case 'sakuraKatana':{
  backdrop(c,B,w,h,'#100913','#07050b');
  katanaOptics(c,A,w,h,t,L,bass,mid,high);break;}
 case 'moonMountains':{
  lunarMountains(c,A,w,h,t,L,bass,mid,high,energy);break;}
 case 'silkEcho':{
  backdrop(c,B,w,h,'#03070d','#070b15');silkOptics(c,A,w,h,t,L,bass,mid,high,im?.['silkprofile.glb'],s);break;}
 case 'inkSamurai':{
  samuraiInk(c,A,w,h,t,L,bass,mid,high,im?.['ronin.glb'],s);break;}
 case 'violetHeadphones':{
  violetRhythm(c,A,w,h,t,L,bass,mid,high,im?.['violetprofile.glb'],s);break;}
 case 'lanternLake':{
  lanternLakeLight(c,A,w,h,t,L,bass,mid,high,energy);break;}
 case 'djDeck':{
  deckLight(c,A,w,h,t,L,bass,mid,high);break;}
 case 'neonCoupe':{
  neonCoupeLight(c,A,w,h,t,L,bass,mid,high,energy);break;}
 case 'rainWindow':{rainGlass(c,A,w,h,t,L,bass,mid,high);break;}
 case 'crimsonRose':{roseDome(c,A,w,h,t,L,bass,mid,high);break;}
 }
 }]));
 return Object.assign(entries,createExpansionRenderers({styledCaption}));
}
