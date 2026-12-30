// Original violet tree: independent generated raster layers, absolute-time animation.
const C=x=>Math.max(0,Math.min(1,Number(x)||0)),TAU=Math.PI*2,W=900,H=560;
const mix=(a,b,t)=>a+(b-a)*t,pt=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
// A shared curved centerline for the bark, grooves and light. The end points
// stay fixed and each daughter branch attaches on the parent's curved axis.
export function violetTreePoint(e,t){const a=pt(e.a,e.c,t),b=pt(e.c,e.b,t);return pt(a,b,t);}
function edgeControl(a,b,kind){const dx=b[0]-a[0],dy=b[1]-a[1],bend=(kind==='trunk'?.22:kind==='root'?.24:.29)*Math.sin(a[0]*.173+a[1]*.113+b[1]*.031);return [(a[0]+b[0])/2-dy*bend,(a[1]+b[1])/2+dx*bend];}
function edgePath(g,e,dx=0){g.beginPath();g.moveTo(e.a[0]+dx,e.a[1]);g.quadraticCurveTo(e.c[0]+dx*.8,e.c[1],e.b[0]+dx*.6,e.b[1]);g.stroke();}
const smooth=x=>{x=C(x);return x*x*(3-2*x);};
function rng(seed){let n=seed>>>0;return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);}
// 73 visible frames + four peak-deduplication frames + six attack lookback frames.
export const VIOLET_TREE_HISTORY=83,VIOLET_TREE_LEAVES=15;
export const VIOLET_TREE_LEAF_ASSET='violet-tree-leaves.png',VIOLET_TREE_LEAF_TILE=24;
export const VIOLET_TREE_WATER_ASSET='violet-tree-water.webp';
export const VIOLET_TREE_ART_ASSET='violet-tree-art.webp';
export const VIOLET_TREE_ROOT_ASSET='violet-tree-roots.webp';
export const VIOLET_TREE_ROOT_W=192,VIOLET_TREE_ROOT_H=64,VIOLET_TREE_ROOT_BINS=12;
export const VIOLET_TREE_ROOT_RECT=Object.freeze({x:160,y:450,w:532,h:98});
export function violetTreeRootAsset(images){const a=images?.[VIOLET_TREE_ROOT_ASSET];return a&&a.width===VIOLET_TREE_ROOT_W&&a.height===VIOLET_TREE_ROOT_H?a:null;}
export function violetTreeArtAsset(images){const a=images?.[VIOLET_TREE_ART_ASSET];return a&&a.width===448&&a.height===224?a:null;}
export const VIOLET_TREE_ART_RECT=Object.freeze({x:12,y:32,w:876,h:516});
function artPoint(p){const r=VIOLET_TREE_ART_RECT;return [r.x+p[0]*r.w/896,r.y+p[1]*r.h/448];}
// Image-traced paths share the same point and time at every fork.
export function violetTreeGeneratedGraph(){
 const roots=[
 [[185,417],[265,400],[323,387],[374,371],[421,367]],
 [[250,424],[314,410],[372,390],[421,367]],
 [[319,424],[354,409],[399,388],[421,367]],
 [[386,425],[406,403],[416,387],[421,367]],
 [[459,426],[448,406],[433,387],[421,367]],
 [[527,422],[490,410],[463,390],[421,367]],
 [[600,419],[547,402],[481,383],[421,367]],
 [[694,416],[601,407],[531,395],[475,377],[421,367]]];
 const trunk=[[421,367],[410,344],[407,323],[418,302],[439,282],[464,258],[488,235],[505,205]];
 const branches=[
 [4,[[439,282],[415,258],[378,244],[345,234],[291,228],[249,215],[207,198],[170,180],[143,165]]],
 [5,[[464,258],[433,238],[408,215],[377,190],[346,167],[319,143],[304,119]]],
 [5,[[464,258],[447,227],[441,202],[438,175],[430,144],[411,119],[395,93]]],
 [6,[[488,235],[501,195],[506,160],[504,135],[522,109],[552,80]]],
 [5,[[464,258],[516,244],[555,221],[598,210],[649,206],[699,194],[749,177]]],
 [4,[[439,282],[485,272],[531,251],[580,238],[628,237],[682,245],[737,249]]],
 [6,[[488,235],[531,201],[566,180],[599,158],[625,132],[647,112]]],
 [6,[[488,235],[475,202],[463,166],[465,126],[476,95],[479,65]]]];
 const edges=[],segments=[],clusters=[];
 const add=(raw,start,end,w0,w1,kind)=>{
  const points=raw.map(artPoint),dist=[0];for(let i=1;i<points.length;i++)dist.push(dist[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
  const total=dist.at(-1),delays=dist.map(v=>mix(start,end,v/total));delays[0]=start;delays[delays.length-1]=end;
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],e={a,b,start:delays[i-1],end:delays[i],width:mix(w0,w1,(dist[i-1]+dist[i])/(2*total)),kind};edges.push(e);
   const n=Math.max(1,Math.ceil((dist[i]-dist[i-1])/7));for(let j=0;j<n;j++){const lo=j/n,hi=(j+1)/n;segments.push({a:pt(a,b,lo),b:pt(a,b,hi),delay:mix(e.start,e.end,(lo+hi)*.5),width:e.width,kind});}
  }return delays;
 };
 roots.forEach(raw=>add(raw,0,.22,3,12,'root'));
 const times=add(trunk,.22,.71,29,11,'trunk');
 branches.forEach(([node,raw],i)=>{
  const end=.90+.10*((i*3)%8)/7,delays=add(raw,times[node],end,13,2.2,'branch'),tip=artPoint(raw.at(-1));clusters.push({x:tip[0],y:tip[1],r:26,delay:end});
  const j=raw.length-3,o=raw[j],v=raw[j+1],dx=v[0]-o[0],dy=v[1]-o[1],length=Math.hypot(dx,dy)||1,side=i%2?-1:1;
  const t=[Math.max(85,Math.min(810,o[0]+dx/length*25-side*dy/length*26)),Math.max(48,Math.min(255,o[1]+dy/length*25+side*dx/length*26))],m=pt(o,t,.55),arrival=Math.min(1,Math.max(delays[j]+.06,end+.035));
  add([o,m,t],delays[j],arrival,4.3,1.5,'twig');const b=artPoint(t);clusters.push({x:b[0],y:b[1],r:21,delay:arrival});
 });
 return {edges,segments,clusters};
}
const GENERATED_G=violetTreeGeneratedGraph();
export function violetTreePetalOpacity(r,g,b,a){
 const violet=smooth((b-g-8)/42)*smooth((b-r+8)/36),brightness=smooth((Math.max(r,b)-40)/70);
 return Math.round(C(a/255)*violet*brightness*255);
}
// Match the reference's luminous violet crown without lifting dark bark,
// altering transparency, or baking music-dependent light into the artwork.
export function violetTreeGradeArt(rgba,w,h){
 const out=new Uint8ClampedArray(rgba);if(w<=0||h<=0||rgba.length!==w*h*4)return out;
 for(let i=0;i<rgba.length;i+=4){const r=rgba[i],g=rgba[i+1],b=rgba[i+2],a=rgba[i+3];if(!a)continue;
  const y=(Math.floor(i/4/w)+.5)/h,petal=violetTreePetalOpacity(r,g,b,255)/255;
  const v=petal*(1-smooth((y-.59)/.19));if(v<=0)continue;
  out[i]=r+(255-r)*v*.31;out[i+1]=g+(255-g)*v*.16;out[i+2]=b+(255-b)*v*.29;
 }return out;
}
export function violetTreePetalMask(rgba){
 const out=new Uint8ClampedArray(rgba.length);
 for(let i=0;i+3<rgba.length;i+=4){out[i]=out[i+1]=out[i+2]=255;out[i+3]=violetTreePetalOpacity(rgba[i],rgba[i+1],rgba[i+2],rgba[i+3]);}
 return out;
}
// Sample actual visible purple blossoms once, at the decoded image's pixel
// centers. A wider search is used only if a branch endpoint lands in a gap.
export function violetTreeBlossomAnchors(rgba,w,h,clusters=GENERATED_G.clusters){
 const rect=VIOLET_TREE_ART_RECT,out=new Map();if(!rgba||rgba.length!==w*h*4||w<=0||h<=0)return out;
 for(const o of clusters){let points=[];for(const scale of [1,2,3]){const radius=o.r*scale;
  for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){if(i*i+j*j>25)continue;const x=o.x+i*radius/5,y=o.y+j*radius*.65/5,px=Math.floor((x-rect.x)*w/rect.w),py=Math.floor((y-rect.y)*h/rect.h);if(px<0||px>=w||py<0||py>=h)continue;const k=(py*w+px)*4,r=rgba[k],g=rgba[k+1],b=rgba[k+2],a=rgba[k+3];if(a>=192&&r>=50&&b>=80&&b-g>=20&&b>=r*1.04)points.push([rect.x+(px+.5)*rect.w/w,rect.y+(py+.5)*rect.h/h]);}
  if(points.length)break;
 }if(points.length)out.set(o,points);}return out;
}
const ROOT_EDGES=GENERATED_G.edges.filter(e=>e.kind==='root');
// The raster texture uses the same exact travel time as its nearest traced
// root, with smooth interpolation between two adjacent cached delay layers.
export function violetTreeRootDelay(x,y){
 let closest=Infinity,delay=0;
 for(const e of ROOT_EDGES){const dx=e.b[0]-e.a[0],dy=e.b[1]-e.a[1],u=C(((x-e.a[0])*dx+(y-e.a[1])*dy)/(dx*dx+dy*dy)),px=e.a[0]+dx*u,py=e.a[1]+dy*u,d=(x-px)**2+(y-py)**2;if(d<closest){closest=d;delay=mix(e.start,e.end,u);}}
 return delay;
}
export function violetTreeRootWeights(delay){
 const t=C(delay/.22)*(VIOLET_TREE_ROOT_BINS-1),lo=Math.floor(t),hi=Math.min(lo+1,VIOLET_TREE_ROOT_BINS-1),a=Math.round((t-lo)*255);
 return {lo,hi,low:255-a,high:a};
}
export function violetTreeRootLevels(events){return Array.from({length:VIOLET_TREE_ROOT_BINS},(_,i)=>violetTreePulse(events,.22*i/(VIOLET_TREE_ROOT_BINS-1)));}
let ROOT_FIELD=null;
function rootField(){
 if(ROOT_FIELD)return ROOT_FIELD;
 const r=VIOLET_TREE_ROOT_RECT,w=VIOLET_TREE_ROOT_W,h=VIOLET_TREE_ROOT_H,bins=Array.from({length:VIOLET_TREE_ROOT_BINS},()=>new Uint8ClampedArray(w*h));
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=j*w+i,q=violetTreeRootWeights(violetTreeRootDelay(r.x+(i+.5)*r.w/w,r.y+(j+.5)*r.h/h));bins[q.lo][k]=q.low;if(q.high)bins[q.hi][k]=q.high;}
 ROOT_FIELD=bins;return bins;
}
export function violetTreeWaterAsset(images){const a=images?.[VIOLET_TREE_WATER_ASSET];return a&&a.width===320&&a.height===180?a:null;}
export function violetTreeLeafAtlas(images){const a=images?.[VIOLET_TREE_LEAF_ASSET];return a&&a.width===VIOLET_TREE_LEAVES*VIOLET_TREE_LEAF_TILE&&a.height===VIOLET_TREE_LEAF_TILE?a:null;}
export function violetTreeEvents(data,t,previous=null){
 if(!data?.n)return [];const off=data.frameOffset??0,end=off+Math.max(0,Math.min(data.n-1,Math.round(t*60)));
 const read=(i,k)=>{const b=i>=off?data:previous;if(!b)return 0;const j=i-(b.frameOffset??0);return j>=0&&j<b.n?C(b.frames[j*b.stride+k]):0;};
 const peak=f=>{const b=read(f,65),o=read(f,69),e=read(f,70),br=b-Math.max(read(f-3,65),read(f-6,65)),or=o-Math.max(read(f-2,69),read(f-4,69)),er=e-Math.max(read(f-2,70),read(f-4,70));return (b>.18&&br>.07||o>.17&&or>.06||e>.25&&er>.09)&&read(f,68)>.012?C(Math.max(.28,b,e,o,br*2.4)):0;};
 const first=Math.max(0,end-73),from=first-4,peaks=Array.from({length:end-from+1},(_,i)=>peak(from+i));
 const hits=[];for(let f=first;f<=end;f++){const k=f-from,v=peaks[k];if(v&&!peaks[k-1]&&!peaks[k-2]&&!peaks[k-3]&&!peaks[k-4])hits.push({age:(end-f)/60,strength:v});}return hits;
}
export function violetTreePulse(events,d){let v=0;for(const e of events||[]){const a=e.age-d*.99;if(a<=0||a>=.24)continue;const pulse=C(e.strength)*Math.sin(Math.PI*a/.24)**.7*smooth(a/.035)*smooth((.24-a)/.035);v+= (1-v)*pulse;}return v;}
export function violetTreeLayout(w,h){
 const ratio=w/h,tw=Math.min(w*.96,h*1.69),ground=h*(ratio>1.3?.785:ratio<.8?.65:.74),th=Math.min(tw*H/W*(ratio<.8?1.48:ratio<=1.3?1.16:1),h*(ratio>1.3?.755:ratio<.8?.59:.70));
 return {w,h,ground,treeW:tw,treeH:th,left:(w-tw)/2,top:ground-th*548/H};
}
const BAND_GAIN=Array.from({length:64},(_,k)=>k<14?2:k<42?3:4.3),BAND_DEN=BAND_GAIN.map(g=>1-Math.exp(-g)),BAR_SHAPE=Array.from({length:128},(_,i)=>.055+.945*Math.exp(-(((i-63.5)/34)**2)));
export function violetTreeBands(s){const out=Array(128);for(let k=0;k<64;k++){const v=C(s.bands?.[k]),a=(1-Math.exp(-BAND_GAIN[k]*v))/BAND_DEN[k];out[63-k]=out[64+k]=a;}return out;}
export function violetTreeGraph(){
 const R=rng(794321),edges=[],clusters=[],base=[450,532],add=(a,b,width,start,end,kind)=>{const e={a,b,c:edgeControl(a,b,kind),width,start,end,kind};edges.push(e);return e;};
 for(let i=0;i<13;i++){const side=i%2?-1:1,u=Math.floor(i/2)/6,x=450+side*(35+u*228+R()*18),y=536+(R()-.5)*12,m=[450+side*(28+u*106),510+u*21+(R()-.5)*13];add([x,y],m,4+u*2,0,.11,'root');add(m,base,10+u*4,.11,.22,'root');}
 const trunk=[[450,532],[426,488],[446,430],[435,374],[455,319],[464,267]];
 for(let i=1;i<trunk.length;i++)add(trunk[i-1],trunk[i],[0,66,52,39,28,18][i],.22+(i-1)*.093,.22+i*.093,'trunk');
 const fans=[[2,322,346,102,255,12],[3,266,244,60,157,13],[3,334,228,188,104,12],[4,367,170,304,66,11],[5,470,155,470,38,9],[4,562,167,615,63,11],[3,625,230,800,142,13],[2,625,338,827,257,13],[5,534,220,671,165,9]];
 for(const [node,mx,my,bx,by,width] of fans){const a=trunk[node],m=[mx,my],b=[bx,by],d=.22+node*.093,md=mix(d,1,.38),end=mix(d,1,.65);const primary=add(a,m,width*1.58,d,md,'branch'),parent=add(m,b,width*.82,md,end,'branch');
  for(let k=0;k<7;k++){const inner=k<3,axis=inner?primary:parent,u=inner?.47+k*.19:.22+(k-3)*.24,o=violetTreePoint(axis,u),delay=mix(axis.start,axis.end,u),side=k%2?-1:1,dx=axis.b[0]-axis.a[0],dy=axis.b[1]-axis.a[1],n=Math.hypot(dx,dy),len=42+R()*70,tip=[Math.max(76,Math.min(824,o[0]+dx/n*len*.63-side*dy/n*len*.76)),Math.max(48,Math.min(322,o[1]+dy/n*len*.85+side*dx/n*len*.59-(inner?22:0)+24*Math.pow(Math.abs(o[0]-450)/400,1.8)))],bend=pt(o,tip,.53);bend[0]+=(R()-.5)*18;
   const arrival=mix(Math.max(delay+.015,.86),1,.5+.5*Math.sin(tip[0]*.038+tip[1]*.067));add(o,bend,3.5,delay,mix(delay,arrival,.48),'twig');add(bend,tip,1.6,mix(delay,arrival,.48),arrival,'twig');clusters.push({x:tip[0],y:tip[1],r:Math.min(36+R()*29,(tip[0]-12.01)/1.2,(900-tip[0]-12.01)/1.2,(tip[1]-12.01)/.64),delay:arrival});}}
 return {edges,clusters};
}
const G=violetTreeGraph();
const SEGMENTS=G.edges.flatMap(e=>{const n=Math.max(4,Math.ceil(Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1])/12));return Array.from({length:n},(_,i)=>({a:violetTreePoint(e,i/n),b:violetTreePoint(e,(i+1)/n),delay:mix(e.start,e.end,(i+.5)/n),width:e.width,kind:e.kind}));});
// Preserve the central conductor, with fine side filaments in thick bark.
export function violetTreeVeins(e){if(e.width<9||e.kind==='twig')return [];const dx=e.b[0]-e.a[0],dy=e.b[1]-e.a[1],len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;return [-1,1].map(side=>{const shift=e.width*(.12+.055*Math.sin(e.delay*31+side))*side,end=shift*(.82+.12*Math.cos(e.delay*27));return {a:[e.a[0]+nx*shift,e.a[1]+ny*shift],b:[e.b[0]+nx*end,e.b[1]+ny*end],delay:e.delay,width:e.width,kind:e.kind};});}
const VEINS=new Map(SEGMENTS.filter(e=>e.width>=9&&e.kind!=='twig').map(e=>[e,violetTreeVeins(e)]));
export const VIOLET_TREE_LIGHT_BINS=16;
function visitVioletTreeLight(events,mid,emit,segments=SEGMENTS){if(!events?.length)return;const branchGain=1+.22*C(mid);for(const e of segments){const v=C(violetTreePulse(events,e.delay)*(e.kind==='branch'||e.kind==='twig'?branchGain:1));if(v>.012)emit(Math.min(VIOLET_TREE_LIGHT_BINS-1,Math.floor(v*VIOLET_TREE_LIGHT_BINS)),e);}}
export function violetTreeLightBins(events,mid=0){const bins=Array.from({length:VIOLET_TREE_LIGHT_BINS},()=>[]);visitVioletTreeLight(events,mid,(i,e)=>bins[i].push(e));return bins;}
export function violetTreeLightWidths(e){return e.width>=24?[12,5.8,2.1]:e.width>=6?[7.5,3.8,1.35]:[3.8,1.9,.75];}
export function violetTreeLightGroups(events,mid=0,segments=SEGMENTS){const groups=Array.from({length:VIOLET_TREE_LIGHT_BINS},()=>[[],[],[]]);visitVioletTreeLight(events,mid,(i,e)=>groups[i][e.width>=24?2:e.width>=6?1:0].push(e),segments);return groups;}
export function violetTreeSway(y,t,treeW=900){const weight=C(1-y/548);return weight===0?0:Math.sin(t*.85+y*.013)*treeW*.005*Math.pow(weight,1.6);}
// Linear shear between shared strip boundaries prevents staircase artifacts.
export function violetTreeSwayStrip(i,n,t,treeW,treeH,top){const y=i*H/n,end=(i+1)*H/n,dy=top+y/H*treeH,height=(end-y)/H*treeH,offset=violetTreeSway(y,t,treeW),next=violetTreeSway(end,t,treeW);return {y,sourceH:end-y,dy,height,offset,shear:(next-offset)/height};}
export function violetTreeWaterEnergy(events,energy=0){let v=.38*C(energy);for(const e of events||[]){const a=e.age-.07;if(a>0&&a<.82)v+=(1-v)*C(e.strength)*smooth(a/.12)*smooth((.82-a)/.56);}return C(v);}
export function violetTreeCrownLevel(o,events,s,i){const pulse=violetTreePulse(events,o.delay),high=C(s.high),local=C(s.bands?.[42+i%22]);return C(pulse+(1-pulse)*high*local*.14);}
export function violetTreeWaterRow(i,n,ground,depth,w,t,energy=0,destGround=ground,high=0){
 const f=i/n,far=(i+1)/n,source=Math.min(ground*.98,depth*ground/Math.max(1,destGround)*1.08),nearSource=Math.pow(f,1.16),farSource=Math.pow(far,1.16),sy=ground-farSource*source,e=C(energy),hi=C(high),motion=(.25+f*2.6)*(1+.40*e)*smooth(f*6),z=f*64,modulation=(.12+.20*f)*smooth(f*8);
 return {sy,sourceH:(farSource-nearSource)*source,y:destGround+depth*f,height:depth/n,dx:(Math.sin(t*2.25+z*.26)*motion+Math.sin(t*1.3+z*.89)*f*1.45+Math.sin(t*3.1+z*1.8)*f*.65*hi)*w/900,alpha:(.81*Math.pow(1-f,.92)+.038)*(1-modulation*Math.sin(z*2.3+t*3)**2)*(1+.11*e)};
}
// Continuous reflection geometry at the shared boundaries of neighboring rows.
// Music-triggered wavefronts originate below the root line. All positions
// depend only on measured events, so seeking and export remain reproducible.
export function violetTreeWaterRipples(events,w,ground,depth,treeW){
 const out=[];for(const e of events||[]){const age=e.age-.045;if(age<=0||age>=1.1)continue;const f=age/1.1,energy=C(e.strength),alpha=.25*energy*smooth(f/.10)*smooth((1-f)/.45);if(alpha<=.001)continue;
  for(let i=0;i<3;i++){const u=f-i*.075;if(u<=0)continue;const y=ground+depth*(.06+.74*u),rx=Math.min(w*.46,treeW*(.055+.45*u)),ry=Math.min(y-ground,depth*(.014+.09*u)),a=alpha*(1-i*.24)*smooth(u/.08);out.push({x:w*.5,y,rx,ry,alpha:a,width:.55+1.15*u});}
 }return out;
}
// A photograph of the water surface is deformed independently of the
// reflection. Guarded horizontal sampling keeps every source pixel valid.
export function violetTreeWaterTextureShift(f,t,energy=0,high=0){const a=(.007+.025*f)*(1+.45*C(energy));return a*Math.sin(t*1.9+f*12)+.008*C(high)*f*Math.sin(t*3.1+f*25);}
export function violetTreeWaterTextureTransform(i,n,t,energy=0,high=0){
 const sy=180*i/n,sourceH=180/n,s=1/.88,offset=f=>-320*s*(.06+violetTreeWaterTextureShift(f,t,energy,high)),x0=offset(i/n),x1=offset((i+1)/n),shear=(x1-x0)/sourceH;
 return {sy,sourceH,scale:s,shear,translate:x0-shear*sy};
}
export function violetTreeWaterTextureRow(i,n,w,ground,depth,t,energy=0,high=0){
 const f=i/n,end=(i+1)/n,mid=(f+end)*.5,shift=violetTreeWaterTextureShift(mid,t,energy,high),sourceW=320*.88;
 return {sx:320*(.06+shift),sy:180*f,sourceW,sourceH:180*(end-f),x:0,y:ground+depth*f,w,h:depth*(end-f)};
}
export function violetTreeWaterStrip(row,nextDx){const shear=-(nextDx-row.dx)/row.height;return {shear,translate:row.dx+shear*row.y};}
// Perspective compresses the distant crown into the remaining water depth
// while preserving the near-shore root detail and common strip boundaries.
export function violetTreeReflectionRow(i,n,ground,top,w,h,t,energy=0,high=0){
 const f=C(i/n),end=C((i+1)/n),span=Math.max(0,ground-Math.max(0,Math.min(ground,top))),near=Math.min(span,h*1.08),dist=u=>near*u**1.16+(span-near)*u**1.75,a=dist(f),b=dist(end),row=violetTreeWaterRow(i,n,ground,h,w,t,energy,0,high);
 return {...row,sy:ground-b,sourceH:b-a,alpha:C(row.alpha)};
}
// Build the warped reflection once, then apply continuous opacity once.
// Overlap is opaque before the fade, so it cannot produce bright seams.
export function paintVioletTreeReflection(g,scene,w,h,ground,top,t,energy=0,high=0){
 const n=64,pad=Math.ceil(8*w/900)+1;g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,w,h);
 const get=i=>violetTreeReflectionRow(i,n,ground,top,w,h,t,energy,high);let row=get(0);const fade=g.createLinearGradient(0,0,0,h);fade.addColorStop(0,`rgba(255,255,255,${row.alpha})`);
 for(let i=0;i<n;i++){const next=get(i+1),p=violetTreeWaterStrip(row,next.dx),y=-row.y-row.height,dh=row.height+.8;g.setTransform(1,0,p.shear,-1,p.translate,0);
  if(row.sourceH>0){g.drawImage(scene,0,row.sy,w,row.sourceH,0,y,w,dh);
   // Extend edge pixels only when the shear would expose an empty edge.
   if(Math.max(row.dx,next.dx)>0)g.drawImage(scene,0,row.sy,1,row.sourceH,-pad,y,pad+1,dh);
   if(Math.min(row.dx,next.dx)<0)g.drawImage(scene,w-1,row.sy,1,row.sourceH,w-1,y,pad+1,dh);}
  fade.addColorStop((i+1)/n,`rgba(255,255,255,${next.alpha})`);row=next;
 }
 g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='destination-in';g.fillStyle=fade;g.fillRect(0,0,w,h);g.restore();
}
// Horizontal glints are optically strongest near the center of their own reflection.
export function violetTreeWaterGlint(i,n,w,ground,depth,t,energy,high,bands){const f=(i+.5)/n,y=ground+depth*f,phase=i*9.91,x=w*(.5+.32*Math.sin(phase)+.024*f*Math.sin(t*.72+phase)),len=w*(.012+.09*f)*(.72+.28*Math.sin(t*1.8+i)),local=C(bands?.[Math.min(127,Math.floor(x/w*128))]);return {x,y,len:Math.min(len,x,w-x),alpha:.025+.085*(1-f)*C(energy)+.055*(1-f)*C(high)*local,width:.6+f*1.2};}
export function violetTreeBarStyle(value,shape,maxH){const v=C(value),h=Math.max(.7,maxH*v*shape);return {height:h,alpha:.32+.68*v,haloAlpha:v*.33,haloWidth:1.6+v*1.1};}
function leafSeed(i,clusters=G.clusters){const R=rng(793+i*4321),o=clusters[Math.floor(R()*clusters.length)],depth=R(),life=6.5+R()*6.4-depth*2.1;return {i,o,depth,life,phase:R()*life,dx:(R()-.5)*155,spin:(R()-.5)*4.4,rate:.65+R()*.85,size:3.5+depth*7+R()*2.5,drift:9+R()*18,tilt:.7+R()*.6};}
const LEAF_PLANS=Array.from({length:55},(_,i)=>leafSeed(i)),LEAF_ORDER=LEAF_PLANS.slice().sort((a,b)=>a.depth-b.depth),GENERATED_LEAF_PLANS=Array.from({length:55},(_,i)=>leafSeed(i,GENERATED_G.clusters)),GENERATED_LEAF_ORDER=GENERATED_LEAF_PLANS.slice().sort((a,b)=>a.depth-b.depth);
function getLeafPlan(i,generated){return generated?(GENERATED_LEAF_PLANS[i]??leafSeed(i,GENERATED_G.clusters)):(LEAF_PLANS[i]??leafSeed(i));}
// Each deterministic flight has its own release point, breeze, flutter and spin.
export function violetTreeLeafFlight(i,t,generated=false,anchors=null){const p=getLeafPlan(i,generated),cycle=Math.floor((t+p.phase)/p.life),age=((t+p.phase)%p.life+p.life)%p.life,R=rng(Math.imul(i+1,1640531527)^Math.imul(cycle|0,2246822519)),a=R()*TAU,r=.18+.47*R(),points=generated?anchors?.get(p.o):null,anchor=points?.length?points[Math.floor(a/TAU*points.length)]:null,x=anchor?anchor[0]:p.o.x+Math.cos(a)*p.o.r*r,y=anchor?anchor[1]:p.o.y+Math.sin(a)*p.o.r*r*.55;
 const strip=Math.min(27,Math.max(0,Math.floor(y*28/H))),pose=violetTreeSwayStrip(strip,28,t-age,W,H,0),startX=x+pose.offset+pose.shear*(y-pose.dy),targetX=Math.max(44,Math.min(W-44,startX+p.dx+(R()-.5)*70));
 return {cycle,age,f:age/p.life,startX,startY:y,targetX,phase:R()*TAU,flutter:.75+R()*.5,spinGain:.75+R()*.5,sizeGain:.9+R()*.2};}
export function violetTreeLeafPose(i,t,generated=false,anchors=null){const {depth,spin,rate,size,drift,tilt}=getLeafPlan(i,generated),p=violetTreeLeafFlight(i,t,generated,anchors),{age,f,phase}=p,travel=mix(p.startX,p.targetX,smooth(f)),margin=Math.max(0,Math.min(travel-12,W-12-travel)),wind=Math.sin(age*rate*p.flutter+phase)*Math.min(drift,margin)*Math.sin(Math.PI*f)**.7,drop=C(Math.pow(f,1.05+depth*.24)+.009*Math.sin(age*2.1+phase)*Math.sin(Math.PI*f));
 return {x:travel+wind,y:mix(p.startY,548,drop),angle:phase+spin*p.spinGain*age+Math.sin(age*2+phase)*.8,alpha:smooth(f*10)*smooth((1-f)*9)*(.42+.53*depth),size:size*p.sizeGain,type:i%15,flip:.20+.80*Math.abs(Math.cos(age*(1.4+depth)*tilt*p.flutter+phase)),depth};}
function line(g,a,b){g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();}
function rad(g,x,y,r,a,b){const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,a);q.addColorStop(1,b);return q;}
const colors=['#30103f','#51206d','#71339c','#994bd0','#bb70e6','#da92fa','#f2b8ff','#ffe0ff'];
function barkSection(e,t){const p=violetTreePoint(e,t),dx=2*((1-t)*(e.c[0]-e.a[0])+t*(e.b[0]-e.c[0])),dy=2*((1-t)*(e.c[1]-e.a[1])+t*(e.b[1]-e.c[1])),len=Math.hypot(dx,dy)||1,root=e.kind==='root',taper=root?.48+.52*t:1-.40*t;return {p,nx:-dy/len,ny:dx/len,r:e.width*.5*taper};}
function barkRibbonPath(g,e,lo,hi){const steps=Math.max(8,Math.ceil(Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1])/7)),point=(i,k)=>{const t=i/steps,{p,nx,ny,r}=barkSection(e,t),w=r*(k+.065*Math.sin(t*12+e.a[0]*.16)*Math.sin(Math.PI*t));return [p[0]+nx*w,p[1]+ny*w];};g.beginPath();g.moveTo(...point(0,lo));for(let i=1;i<=steps;i++)g.lineTo(...point(i,lo));for(let i=steps;i>=0;i--)g.lineTo(...point(i,hi));g.closePath();}
function barkRibbon(g,e,lo,hi){barkRibbonPath(g,e,lo,hi);g.fill();}
function paintBark(g,e){g.fillStyle='#08050c';barkRibbon(g,{...e,width:e.width+2.5},-1,1);const m=barkSection(e,.5),a=g.createLinearGradient(m.p[0]-m.nx*m.r,m.p[1]-m.ny*m.r,m.p[0]+m.nx*m.r,m.p[1]+m.ny*m.r);a.addColorStop(0,'#160c1e');a.addColorStop(.24,'#372039');a.addColorStop(.48,'#51344f');a.addColorStop(.68,'#26152f');a.addColorStop(1,'#0b0810');g.fillStyle=a;barkRibbon(g,e,-1,1);if(e.width>4){const n=Math.min(11,Math.max(3,Math.floor(e.width/3)));for(let k=0;k<n;k++){const u=-.87+1.74*(k+.5)/n;g.fillStyle=k%3===0?'#ad819a3b':'#09051158';barkRibbon(g,e,u,u+.055+e.width*.001);}}}
// Original deterministic, independently cached organic detail. The same geometry
// is used for the visible foliage and its musical illumination mask.
export function violetTreeBlossomPlan(o,index){
 const R=rng(982731+Math.imul(index+1,73517)),groups=[],flowers=[];
 for(let k=0;k<7;k++){const a=k*TAU/7+R()*.54,r=o.r*(.15+.42*R());groups.push({x:o.x+Math.cos(a)*r,y:o.y+Math.sin(a)*r*.55,r:o.r*(.20+.20*R()),angle:a});}
 for(let k=0;k<174;k++){const group=groups[k%7],a=R()*TAU,f=Math.sqrt(R()),x=group.x+Math.cos(a)*group.r*f,y=group.y+Math.sin(a)*group.r*f*.65,r=.58+R()*2.65,light=C(.48+.24*(o.y-y)/Math.max(o.r,1)+.24*(1-f)+.22*(R()-.5));flowers.push({x,y,r,a,light,petals:k%3===0?5:4,center:k%5===0});}
 return {groups,flowers};
}
function paintBlossomDetails(g,clusters){
 const plans=clusters.map((o,i)=>({o,...violetTreeBlossomPlan(o,i)})).sort((a,b)=>a.o.y-b.o.y);
 for(const {o,groups,flowers} of plans){
  // Small irregular overlapping clusters, not a flat wash across the crown.
  for(const p of groups){g.fillStyle=rad(g,p.x,p.y,p.r,'#9b46b63b','#35134000');g.fillRect(p.x-p.r,p.y-p.r,p.r*2,p.r*2);}
  for(const f of flowers){const shade=Math.min(7,2+Math.floor(f.light*6));g.fillStyle=colors[shade];g.beginPath();for(let j=0;j<f.petals;j++){const a=f.a+j*TAU/f.petals,x=f.x+Math.cos(a)*f.r*.48,y=f.y+Math.sin(a)*f.r*.48;g.moveTo(x+Math.cos(a)*f.r*.56,y+Math.sin(a)*f.r*.56);g.ellipse(x,y,f.r*.56,f.r*.34,a,0,TAU);}g.fill();
   if(f.center){g.fillStyle=f.light>.6?'#f5c7ef':'#b36cc9';g.beginPath();g.arc(f.x,f.y,.28+f.r*.14,0,TAU);g.fill();}
  }
 }
}
// Natural irregular grain following the curved bark instead of a screen-space overlay.
export function violetTreeBarkGrain(e,index){
 const R=rng(18439+Math.imul(index+1,9127)),out=[];if(e.width<4)return out;
 const count=Math.min(84,Math.max(8,Math.round(Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1])*.48)));
 for(let i=0;i<count;i++){const t=.025+R()*.89,end=Math.min(.98,t+.024+R()*.08),u=(R()-.5)*1.58,a=barkSection(e,t),b=barkSection(e,end),k=u+(R()-.5)*.13;out.push({a:[a.p[0]+a.nx*a.r*u,a.p[1]+a.ny*a.r*u],b:[b.p[0]+b.nx*b.r*k,b.p[1]+b.ny*b.r*k],width:.25+R()*.65,bright:R()>.73});}
 return out;
}
function paintBarkGrain(g,e,index){g.save();barkRibbonPath(g,e,-.88,.88);g.clip();g.lineCap='round';for(const p of violetTreeBarkGrain(e,index)){g.strokeStyle=p.bright?'#c19cba4a':'#08061066';g.lineWidth=p.width;line(g,p.a,p.b);}g.restore();}
function paintBlossoms(g,clusters){const R=rng(934851);for(const o of clusters){const spread=o.r;for(let k=0;k<24;k++){const a=R()*TAU,f=Math.sqrt(R()),x=o.x+Math.cos(a)*spread*f*1.10,y=o.y+Math.sin(a)*spread*f*.55;g.fillStyle=colors[Math.floor(R()*3)];g.beginPath();g.ellipse(x,y,2+R()*8,1.5+R()*5,a,0,TAU);g.fill();}for(let k=0;k<174;k++){const a=R()*TAU,f=Math.sqrt(R()),j=.83+.17*Math.sin(a*5+o.x*.03),x=o.x+Math.cos(a)*spread*f*1.17*j,y=o.y+Math.sin(a)*spread*f*.65*j,r=.65+R()*2.8,p=4+(k%3===0?1:0),shade=Math.min(7,Math.floor(2+R()*4.6+(1-f)*1.0+(y<o.y?1.0:0)));g.fillStyle=colors[shade];g.beginPath();for(let i=0;i<p;i++){const z=a+i*TAU/p,px=x+Math.cos(z)*r*.59,py=y+Math.sin(z)*r*.59;g.moveTo(px+Math.cos(z)*r*.64,py+Math.sin(z)*r*.64);g.ellipse(px,py,r*.64,r*(.28+.035*((i+k)%4)),z,0,TAU);}g.fill();if(k%6===0){g.fillStyle=shade>4?'#ffe2ff':'#c58de5';g.beginPath();g.ellipse(x,y,.32+r*.10,.23+r*.07,a,0,TAU);g.fill();}}}}
export {barkSection as violetTreeBarkSection};
export function createVioletTreeRenderer({stageCanvas}){
 const layer=(c,w=W,h=H)=>stageCanvas(c,w,h);let art=null,lit=null,scene=null,crownLight=null,generated=null,waterMotion=null,reflection=null,petalLight=null;
 function make(c){
  const island=layer(c),g=island.getContext('2d'),water=layer(c,900,220),wg=water.getContext('2d'),sky=layer(c),sg=sky.getContext('2d'),bars=layer(c,20,160),bg=bars.getContext('2d'),glow=layer(c,128,128),gg=glow.getContext('2d'),R=rng(49871);
  let a=sg.createLinearGradient(0,0,0,H);a.addColorStop(0,'#030207');a.addColorStop(.62,'#090411');a.addColorStop(1,'#1a0b29');sg.fillStyle=a;sg.fillRect(0,0,W,H);sg.fillStyle=rad(sg,450,425,370,'#7140a27a','#00000000');sg.fillRect(0,0,W,H);sg.fillStyle=rad(sg,450,300,190,'#a65cf23a','#00000000');sg.fillRect(0,0,W,H);
  for(let i=0;i<36;i++){sg.fillStyle=i%5?'#ad78bd16':'#e7b4f439';sg.beginPath();sg.arc(R()*W,R()*H*.94,.3+R()*1.3,0,TAU);sg.fill();}
  a=wg.createLinearGradient(0,0,0,220);a.addColorStop(0,'#160b25');a.addColorStop(.2,'#100819');a.addColorStop(1,'#040309');wg.fillStyle=a;wg.fillRect(0,0,900,220);
  for(let i=0;i<800;i++){const y=R()*220,x=R()*900,len=4+R()*(12+y*.31);wg.globalAlpha=.018+R()*.085;wg.strokeStyle=i%3?'#a579c8':'#efb5ff';wg.lineWidth=.3+y*.008;line(wg,[x,y],[x+len,y+(R()-.5)*.8]);}wg.globalAlpha=1;
  const soil=g.createRadialGradient(450,522,18,450,532,260);soil.addColorStop(0,'#38213f');soil.addColorStop(.55,'#22132c');soil.addColorStop(1,'#09070e');g.fillStyle=soil;g.beginPath();g.moveTo(175,542);for(let j=0;j<=56;j++){const u=j/56,x=175+550*u,m=Math.sin(Math.PI*u),y=542-m*(12+12*Math.pow(m,4)+2.5*Math.sin(j*.91)+1.5*Math.cos(j*1.91));g.lineTo(x,y);}g.quadraticCurveTo(450,554,175,542);g.fill();
  for(let i=0;i<620;i++){const x=185+R()*530,m=Math.sin(Math.PI*(x-175)/550),y=542-R()*m*(11+11*Math.pow(m,4));g.fillStyle=i%5?'#281731':'#704378';g.globalAlpha=.28+R()*.55;g.beginPath();g.ellipse(x,y,1+R()*3,.4+R()*1.1,0,0,TAU);g.fill();}g.globalAlpha=1;
  a=bg.createLinearGradient(0,0,20,0);a.addColorStop(0,'#bc6bec00');a.addColorStop(.27,'#d99affbd');a.addColorStop(.39,'#f9dfff');a.addColorStop(.5,'#fff8ff');a.addColorStop(.61,'#f9dfff');a.addColorStop(.73,'#d99affbd');a.addColorStop(1,'#bc6bec00');bg.fillStyle=a;bg.fillRect(0,0,20,160);
  gg.fillStyle=rad(gg,64,64,64,'#f3c5ff','#e1a6ff00');gg.fillRect(0,0,128,128);
  return {water,sky,bars,glow,island};
 }
 // Expensive fallback graphics are constructed only if a legacy package
 // actually needs them. A fully generated preset no longer paints 20,000+
 // procedural flowers before its first frame.
 function legacyTree(c){
  if(art.rest)return;
  const tree=layer(c),g=tree.getContext('2d'),roots=layer(c),rg=roots.getContext('2d'),crown=layer(c),cg=crown.getContext('2d');
  g.drawImage(art.island,0,0);
  // Dark connected underpainting closes fork junctions before tapered bark ribbons.
  for(const e of G.edges){g.lineCap='round';g.strokeStyle='#100917';g.lineWidth=e.width*.72+2;edgePath(g,e);}
  for(let i=0;i<G.edges.length;i++){const e=G.edges[i];paintBark(g,e);paintBarkGrain(g,e,i);rg.strokeStyle='#b16bfa32';rg.lineWidth=Math.max(.55,e.width*.070);rg.lineCap='round';edgePath(rg,e);}
  paintBlossoms(cg,G.clusters);paintBlossomDetails(cg,G.clusters);
  const bark=layer(c),b=bark.getContext('2d');b.drawImage(tree,0,0);b.drawImage(roots,0,0);
  const rest=layer(c),r=rest.getContext('2d');r.drawImage(bark,0,0);r.drawImage(crown,0,0);Object.assign(art,{bark,crown,rest});
 }
 function legacyLeaves(c){
  if(art.leaves)return art.leaves;
  const leaves=layer(c,720,48),lg=leaves.getContext('2d');
  for(let i=0;i<15;i++){const R=rng(127+i*171),a=8+R()*9,b=4+R()*5;lg.save();lg.translate(i*48+24,24);lg.rotate((R()-.5)*.9);const grad=lg.createLinearGradient(-a,-b,a,b);grad.addColorStop(0,'#f3c1ff');grad.addColorStop(.45,colors[4+i%3]);grad.addColorStop(1,'#68358f');lg.fillStyle=grad;lg.beginPath();lg.moveTo(-a,0);lg.bezierCurveTo(-a*(.25+.035*i),-b*(.8+R()),a*(i%3===0?.22:.78),-b*(i%5===0?1.6:1),a,0);lg.bezierCurveTo(a*(i%4===0?.78:.23),b*(.8+R()),-a*.65,b*(.65+.11*(i%5)),-a,0);lg.fill();lg.save();lg.clip();lg.strokeStyle='#54245c55';lg.lineWidth=.65;for(let k=1;k<=4;k++){const x=-a+2*a*k/5,span=b*(.35+.48*Math.sin(Math.PI*k/5));lg.beginPath();lg.moveTo(x,0);lg.quadraticCurveTo(x+a*.18,-span*.45,x+a*.27,-span);lg.moveTo(x,0);lg.quadraticCurveTo(x+a*.15,span*.45,x+a*.23,span);lg.stroke();}lg.strokeStyle='#f7d6fa77';lg.lineWidth=.65;lg.beginPath();lg.moveTo(-a*.75,0);lg.quadraticCurveTo(0,b*.10,a*.7,0);lg.stroke();lg.restore();lg.restore();}
  return art.leaves=leaves;
 }
 function generatedGlow(mask,events,s,ambient=false){
  const z=crownLight.getContext('2d');z.clearRect(0,0,W,H);z.save();z.lineCap='round';z.lineJoin='round';z.globalCompositeOperation='screen';
  if(ambient){z.beginPath();for(const e of GENERATED_G.segments){z.moveTo(...e.a);z.lineTo(...e.b);}z.strokeStyle='#bc70f3';z.lineWidth=1.0;z.globalAlpha=.13;z.stroke();}
  else{
   const bins=violetTreeLightGroups(events,s.mid,GENERATED_G.segments);
   for(let i=0;i<bins.length;i++){const v=(i+.5)/bins.length;for(const group of bins[i]){
    if(!group.length)continue;const widths=violetTreeLightWidths(group[0]);z.beginPath();for(const e of group){z.moveTo(...e.a);z.lineTo(...e.b);}
    z.strokeStyle='#9b42e9';z.lineWidth=widths[0]*.80;z.globalAlpha=v*.26;z.stroke();z.strokeStyle='#d482ff';z.lineWidth=widths[1]*.78;z.globalAlpha=v*.66;z.stroke();z.strokeStyle='#ffecff';z.lineWidth=widths[2]*.8;z.globalAlpha=v*.95;z.stroke();
    const thick=group.filter(e=>e.width>=9&&e.kind!=='twig');if(thick.length){z.beginPath();for(const e of thick)for(const f of violetTreeVeins(e)){z.moveTo(...f.a);z.lineTo(...f.b);}z.strokeStyle='#df9bff';z.lineWidth=.65;z.globalAlpha=v*.4;z.stroke();}
   }}
  }z.restore();
  z.save();z.globalCompositeOperation='destination-in';z.drawImage(mask,0,0);z.restore();
 }
 function paintGeneratedPetals(g,gen,events,s){
  const active=GENERATED_G.clusters.map((o,i)=>violetTreeCrownLevel(o,events,s,i));if(!active.some(v=>v>.012))return;
  if(!petalLight)petalLight=layer(g);
  const z=petalLight.getContext('2d');z.clearRect(0,0,W,H);z.save();z.globalCompositeOperation='screen';
  GENERATED_G.clusters.forEach((o,i)=>{const v=active[i];if(v>.012){z.globalAlpha=v*.66;z.drawImage(art.glow,o.x-o.r*1.45,o.y-o.r*1.45,o.r*2.9,o.r*2.9);}});
  z.restore();z.save();z.globalCompositeOperation='destination-in';const r=VIOLET_TREE_ART_RECT;z.drawImage(gen.petals,r.x,r.y,r.w,r.h);z.restore();
  g.save();g.globalCompositeOperation='screen';g.drawImage(petalLight,0,0);g.restore();
 }
 function rootTexture(c,image,treeMask){
  const w=VIOLET_TREE_ROOT_W,h=VIOLET_TREE_ROOT_H,r=VIOLET_TREE_ROOT_RECT;
  const source=layer(c,w,h),g=source.getContext('2d');g.drawImage(image,0,0);
  // Keep the generated filaments on the real roots, not in the surrounding air.
  g.save();g.globalCompositeOperation='destination-in';g.drawImage(treeMask,r.x,r.y,r.w,r.h,0,0,w,h);g.restore();
  const field=rootField(),tiles=field.map(weights=>{
   const alpha=layer(c,w,h),a=alpha.getContext('2d'),data=a.createImageData(w,h);
   for(let i=0;i<weights.length;i++){const j=i*4;data.data[j]=data.data[j+1]=data.data[j+2]=255;data.data[j+3]=weights[i];}a.putImageData(data,0,0);
   const tile=layer(c,w,h),z=tile.getContext('2d');z.drawImage(source,0,0);z.globalCompositeOperation='destination-in';z.drawImage(alpha,0,0);z.globalCompositeOperation='source-over';return tile;
  });
  return {source,tiles,frame:layer(c,w,h)};
 }
 function paintRootTexture(g,root,events){
  if(!root||!events.length)return;
  const levels=violetTreeRootLevels(events);if(!levels.some(v=>v>.001))return;
  const z=root.frame.getContext('2d'),r=VIOLET_TREE_ROOT_RECT;z.clearRect(0,0,VIOLET_TREE_ROOT_W,VIOLET_TREE_ROOT_H);z.save();z.globalCompositeOperation='lighter';
  for(let i=0;i<levels.length;i++)if(levels[i]>.001){z.globalAlpha=levels[i];z.drawImage(root.tiles[i],0,0);}z.restore();
  g.save();g.globalCompositeOperation='screen';g.globalAlpha=.82;g.drawImage(root.frame,r.x,r.y,r.w,r.h);g.restore();
 }
 function generatedTree(c,image,rootImage){
  if(generated?.image===image&&generated.rootImage===rootImage)return generated;
  const mask=layer(c),rest=layer(c),r=VIOLET_TREE_ART_RECT,m=mask.getContext('2d'),g=rest.getContext('2d');
  const source=layer(c,image.width,image.height),pixels=source.getContext('2d');pixels.drawImage(image,0,0);
  const rgba=pixels.getImageData(0,0,image.width,image.height).data,anchors=violetTreeBlossomAnchors(rgba,image.width,image.height);
  const graded=pixels.createImageData(image.width,image.height);graded.data.set(violetTreeGradeArt(rgba,image.width,image.height));pixels.putImageData(graded,0,0);
  m.drawImage(source,r.x,r.y,r.w,r.h);g.drawImage(art.island,0,0);g.drawImage(mask,0,0);
  generatedGlow(mask,[],{},true);g.save();g.globalCompositeOperation='screen';g.drawImage(crownLight,0,0);g.restore();
  const root=rootImage?rootTexture(c,rootImage,mask):null;
  const petals=layer(c,image.width,image.height),pg=petals.getContext('2d'),pd=pg.createImageData(image.width,image.height);pd.data.set(violetTreePetalMask(rgba));pg.putImageData(pd,0,0);
  if(root){const rr=VIOLET_TREE_ROOT_RECT;g.save();g.globalCompositeOperation='screen';g.globalAlpha=.13;g.drawImage(root.source,rr.x,rr.y,rr.w,rr.h);g.restore();}
  generated={image,rootImage,mask,rest,root,anchors,petals};return generated;
 }
 return function(c,w,h,s,t,_model,images){
  if(!art){art=make(c);lit=layer(c);crownLight=layer(c);}
  const l=violetTreeLayout(w,h),{ground,treeW,treeH,left,top}=l,depth=h-ground,sw=Math.min(1280,Math.max(720,Math.round(w*.8))),sh=Math.max(1,Math.round(sw*h/w));
  if(!scene||scene.height!==sh||scene.width!==sw)scene=layer(c,sw,sh);
  const q=scene.getContext('2d');q.setTransform(sw/w,0,0,sh/h,0,0);q.clearRect(0,0,w,h);q.drawImage(art.sky,0,0,w,ground);
  const a=violetTreeBands(s),bw=w/128,maxH=Math.min(treeH*.40,h*.28),barGround=ground-treeH*18/H;
  const core=images?.['violet-tree-core.webp'],arms=images?.['violet-tree-arms.webp'],neural=core&&arms;
  if(neural){
   const horizon=ground-treeH*.063,ink=q.createLinearGradient(0,0,w,0);
   for(const [x,color] of [[0,'#357aff'],[.2,'#00eaff'],[.51,'#a45aff'],[.75,'#ff47f5'],[1,'#ab48ff']])ink.addColorStop(x,color);
   q.save();q.globalCompositeOperation='lighter';q.fillStyle=ink;q.fillRect(0,horizon,w,1);
   // Group the harmonics into two banks on each side of the roots.
   // Narrow peaks share energy with their immediate neighbours.
   for(let i=0;i<96;i++){
    const f=(i+.5)/96,x=f*w,k=Math.floor(f*128),b=w/96;
    const v=.68*a[k]+.16*(a[Math.max(0,k-1)]+a[Math.min(127,k+1)]);
    const d=Math.min(f,1-f),peak=(center,width)=>Math.exp(-(((d-center)/width)**2));
    const shape=.098+.79*peak(.142,.027)+.76*peak(.322,.021)+.21*peak(.221,.117);
    const len=treeH*(.004+.205*v*shape*(.31+.69*Math.sin(i*37)**2));
    // Split a lit stem into two fine rootlets at the waterline.
    if(v>.05){
     q.strokeStyle=ink;q.lineWidth=Math.max(.55,b*.12);q.globalAlpha=.68*v;
     q.beginPath();
     for(const side of [-1,1]){
      q.moveTo(x,horizon);q.quadraticCurveTo(x,horizon+len*.16,x+side*b*(.37+.51*v),horizon+len*.28);
     }
     q.stroke();
    }
    q.globalAlpha=.045+.115*v;q.fillStyle=ink;q.fillRect(x-b,horizon-len,b*2,1.32*len);
    q.globalAlpha=.91;q.fillRect(x-b*.27,horizon-len,b*.54,len*1.33);
    q.fillStyle='#f0ffff';q.globalAlpha=.59;q.fillRect(x-b*.1,horizon-len,b*.2,len*1.23);
    q.beginPath();q.arc(x,horizon-len,b*(.11+.21*v),0,TAU);q.fill();
    if(v>.36){
     const age=(t*(.38+.034*(i%9))+i*.618)%1;
     q.globalAlpha=(v-.36)*Math.sin(Math.PI*age);
     q.beginPath();q.arc(x+b*.41*Math.sin(i+age*5),horizon-len-treeH*.106*age,b*.27,0,TAU);q.fill();
    }
   }
   q.restore();
  }else{
  q.save();q.globalCompositeOperation='screen';q.fillStyle='#d6a3ec';q.globalAlpha=.55;q.fillRect(0,barGround-1,w,1);
  for(let i=0;i<128;i++){const x=(i+.5)*bw,bar=violetTreeBarStyle(a[i],BAR_SHAPE[i],maxH);if(bar.haloAlpha>.006){q.globalAlpha=bar.haloAlpha;q.drawImage(art.bars,x-bw*bar.haloWidth/2,barGround-bar.height,bw*bar.haloWidth,bar.height);}q.globalAlpha=bar.alpha;q.drawImage(art.bars,x-bw*.43,barGround-bar.height,bw*.86,bar.height);}q.restore();
  }
  const strength=C(Math.max(s.bass||0,s.beat||0,s.onset||0)),events=s.violetTreeEvents??(strength>.15?[{age:.16,strength},{age:.64,strength:strength*.7}]:[]);let treeFrame;
  const generatedImage=violetTreeArtAsset(images),rootImage=violetTreeRootAsset(images),gen=generatedImage?generatedTree(c,generatedImage,rootImage):null;
  if(!gen){legacyTree(c);treeFrame=art.rest;}
  if(gen){treeFrame=gen.rest;if(!neural&&(events.length||C(s.high)>.02)){treeFrame=lit;const g=lit.getContext('2d');g.clearRect(0,0,W,H);g.drawImage(gen.rest,0,0);generatedGlow(gen.mask,events,s);g.save();g.globalCompositeOperation='screen';g.drawImage(crownLight,0,0);g.restore();paintRootTexture(g,gen.root,events);paintGeneratedPetals(g,gen,events,s);}}
  else if(events.length||C(s.high)>.02){treeFrame=lit;const g=lit.getContext('2d');g.clearRect(0,0,W,H);g.drawImage(art.bark,0,0);
  const bins=events.length?violetTreeLightGroups(events,s.mid):[];
  if(events.length){g.save();g.globalCompositeOperation='screen';g.lineCap='round';
   for(let i=0;i<bins.length;i++){const v=(i+.5)/bins.length;for(const group of bins[i]){if(!group.length)continue;const widths=violetTreeLightWidths(group[0]);g.beginPath();for(const e of group){g.moveTo(...e.a);g.lineTo(...e.b);}
    g.strokeStyle='#aa48fb';g.lineWidth=widths[0];g.globalAlpha=v*.20;g.stroke();g.strokeStyle='#ce79ff';g.lineWidth=widths[1];g.globalAlpha=v*.64;g.stroke();g.strokeStyle='#fff0ff';g.lineWidth=widths[2];g.globalAlpha=v*.95;g.stroke();
    if(group.some(e=>VEINS.has(e))){g.beginPath();for(const e of group)for(const vein of VEINS.get(e)||[]){g.moveTo(...vein.a);g.lineTo(...vein.b);}g.strokeStyle='#d887ff';g.lineWidth=widths[2]*.72;g.globalAlpha=v*.38;g.stroke();}}}
   g.restore();}
  g.drawImage(art.crown,0,0);
  // Illuminate only existing blossom pixels, rather than floating disks in the sky.
  if(events.length||C(s.high)>.02){const z=crownLight.getContext('2d');z.clearRect(0,0,W,H);z.save();z.globalCompositeOperation='screen';
   for(let i=0;i<G.clusters.length;i++){const o=G.clusters[i],v=violetTreeCrownLevel(o,events,s,i);if(v<.012)continue;z.globalAlpha=v*.88;z.drawImage(art.glow,o.x-o.r*1.45,o.y-o.r*1.45,o.r*2.9,o.r*2.9);}
   z.restore();z.save();z.globalCompositeOperation='destination-in';z.drawImage(art.crown,0,0);z.restore();g.save();g.globalCompositeOperation='screen';g.drawImage(crownLight,0,0);g.restore();}
  }
  const generatedLeaves=violetTreeLeafAtlas(images),leafAtlas=generatedLeaves||legacyLeaves(c),leafTile=generatedLeaves?VIOLET_TREE_LEAF_TILE:48;
  const drawLeaf=p=>{if(p.alpha<=.001)return;const z=p.size*treeW/W*.86;q.save();q.translate(left+p.x/W*treeW,top+p.y/H*treeH);q.rotate(p.angle);q.globalAlpha=p.alpha;q.scale(p.flip,1);q.drawImage(leafAtlas,p.type*leafTile,0,leafTile,leafTile,-z,-z,z*2,z*2);q.restore();};
  const poses=(gen?GENERATED_LEAF_ORDER:LEAF_ORDER).map(p=>violetTreeLeafPose(p.i,t,!!gen,gen?.anchors));
  for(const p of poses)if(p.depth<.37)drawLeaf(p);
  const sx=sw/w,sy=sh/h;
  if(neural)q.globalAlpha=.023;
  for(let i=0;i<28;i++){const p=violetTreeSwayStrip(i,28,t,treeW,treeH,top);q.setTransform(sx,0,sx*p.shear,sy,sx*(p.offset-p.shear*p.dy),0);q.drawImage(treeFrame,0,p.y,W,p.sourceH,left,p.dy,treeW,p.height+.35);}
  q.setTransform(sx,0,0,sy,0,0);
  q.globalAlpha=1;
  if(neural){
   q.save();q.translate(left,top);q.scale(treeW/W,treeH/H);
   q.globalCompositeOperation='lighter';
   const light=(x,y,r,color,a)=>{q.globalAlpha=a;q.fillStyle=rad(q,x,y,r,color,'#00000000');q.fillRect(x-r,y-r,2*r,2*r);};
   light(290,290,300,'#006aff',.27+.15*C(s.mid));light(623,273,300,'#c014fc',.17+.14*C(s.high));
   for(let i=0;i<6;i++){
    const side=i%2?1:-1,row=i>>1,angle=[.27,-.19,-.36][row]+.045*Math.sin(t*(.7+.11*i)+i*3)+.017*Math.sin(t*1.7+i);
    const len=[314,288,271][row],ht=[174,203,218][row],v=C(s.bands?.[5+i*10]);
    q.save();q.translate(450+side*[124,118,0][row],[259,256,213][row]);
    q.scale(side,1);q.rotate(angle);
    const draw=()=>q.drawImage(arms,(i%2)*720,row*400,720,400,-16,-ht*.78,len,ht);
    q.globalAlpha=.98;draw();
    q.globalAlpha=.17+.37*v+.18*C(s.high);draw();
    for(let j=0;j<16;j++){
     const k=i*16+j,f=.22+.71*(.5+.5*Math.sin(k*53.13)),px=f*len,py=-ht*(.24+.43*Math.sin(k*18.3))*(.3+f);
     const wave=violetTreePulse(events,.18+f*.58);
     const flick=C(.43+.39*Math.sin(t*(1.8+k%5)+k)+.52*wave);
     light(px,py,11+13*flick+13*v+11*wave,j%2?'#077bff':'#eb25ff',.4+.43*flick);
     q.globalAlpha=.34+.63*flick;q.fillStyle='#dbffff';q.beginPath();q.arc(px,py,1.65+flick*2.33,0,TAU);q.fill();
    }
    q.restore();
   }
   // Two inner boughs fork from the trunk and carry a travelling
   // highlight along the same curved path as the outer branch layers.
   for(const side of [-1,1]){
    q.save();q.translate(450,302);q.scale(side,1);
    const sway=5*Math.sin(t*(.65+.12*side)+side)+1.7*Math.sin(t*1.21+side);
    const hue=side<0?'#25bcff':'#f949ee';
    q.lineCap='round';
    for(let i=0;i<5;i++){
     const x=49+21*i+sway,y=-162-i*14;
     q.beginPath();q.moveTo(0,0);
     q.bezierCurveTo(8+2*i,-75,67-7*i,-81,x,y);
     q.strokeStyle=hue;q.lineWidth=9-i;q.globalAlpha=.13;q.stroke();
     q.strokeStyle='#d6efff';q.lineWidth=1.7;q.globalAlpha=.66;q.stroke();
     const f=(t*.27+i*.21)%1,g=1-f;
     light(3*g*g*f*(8+2*i)+3*g*f*f*(67-7*i)+x*f**3,-225*g*g*f-243*g*f*f+y*f**3,
      18,hue,Math.sin(Math.PI*f)*.58);
    }
    q.restore();
   }
   // Silhouetted branches echo the colour of the opposite bank.
   for(const side of [-1,1]){
    q.save();q.translate(450+side*22,234);q.scale(side,1);
    q.rotate(-.89+.042*Math.sin(t*.64+side));q.globalAlpha=.64;
    q.drawImage(arms,side<0?720:0,400,720,400,-4,-85,194,112);q.restore();
   }
   q.globalCompositeOperation='source-over';q.globalAlpha=1;q.drawImage(core,214,218,472,345);
   if(gen?.root){
    const rr=VIOLET_TREE_ROOT_RECT;
    q.globalCompositeOperation='screen';q.globalAlpha=.23;
    q.drawImage(gen.root.source,rr.x,rr.y,rr.w,rr.h);
    paintRootTexture(q,gen.root,events);
   }
   q.globalCompositeOperation='lighter';
   for(const side of [-1,1]){
    light(450+side*124,262,37,side<0?'#11afff':'#ff39dc',.71);
    q.save();q.translate(450,225);q.scale(side,1);q.rotate(-.98+.061*Math.sin(t*1.23+side));
    q.drawImage(arms,side<0?0:720,800,720,400,-19,-86,216,114);q.restore();
   }
   for(const e of events){
    const f=C(e.age/.93),power=C(e.strength)*Math.sin(Math.PI*f);
    light(450,520-314*f,82,'#369fff',power*.77);
    if(f>.59)for(const side of [-1,1])light(450+side*780*(f-.59),267-190*(f-.59),97,side<0?'#008aff':'#f525ff',power*.58);
   }
   q.restore();
  }
  for(const p of poses)if(p.depth>=.37)drawLeaf(p);
  c.drawImage(scene,0,0,w,h);c.save();c.beginPath();c.rect(0,ground,w,depth);c.clip();c.drawImage(art.water,0,ground,w,depth);
  const gy=Math.floor(ground*sh/h),rh=Math.max(1,Math.ceil(depth*sh/h)),waterEnergy=violetTreeWaterEnergy(events,s.energy);
  const waterAsset=violetTreeWaterAsset(images);
  if(waterAsset){
   // Deform a small opaque texture first, then blend once: no double-opacity
   // seams where neighboring strips overlap. Shared boundaries are affine.
   if(!waterMotion)waterMotion=layer(c,320,180);
   const z=waterMotion.getContext('2d');z.setTransform(1,0,0,1,0,0);z.clearRect(0,0,320,180);
   for(let i=0;i<16;i++){const p=violetTreeWaterTextureTransform(i,16,t,waterEnergy,s.high),height=Math.min(180-p.sy,p.sourceH+.75);z.setTransform(p.scale,0,p.shear,1,p.translate,0);z.drawImage(waterAsset,0,p.sy,320,height,0,p.sy,320,height);}
   z.setTransform(1,0,0,1,0,0);c.save();c.globalAlpha=.84;c.drawImage(waterMotion,0,ground,w,depth);c.restore();
  }
  if(!reflection||reflection.width!==sw||reflection.height!==rh)reflection=layer(c,sw,rh);
  paintVioletTreeReflection(reflection.getContext('2d'),scene,sw,rh,gy,top*sh/h,t,waterEnergy,s.high);
  c.globalCompositeOperation='screen';c.globalAlpha=1;c.drawImage(reflection,0,ground,w,depth);c.strokeStyle='#d7a0ff';
  // Subtle lower elliptical arcs resemble outward-moving lake ripples.
  for(const p of violetTreeWaterRipples(events,w,ground,depth,treeW)){c.globalAlpha=p.alpha;c.lineWidth=p.width;c.beginPath();c.ellipse(p.x,p.y,p.rx,p.ry,0,.13,Math.PI-.13);c.stroke();}
  for(let i=0;i<38;i++){const p=violetTreeWaterGlint(i,38,w,ground,depth,t,waterEnergy,s.high,a);c.globalAlpha=p.alpha*.42;c.lineWidth=p.width;line(c,[p.x-p.len,p.y],[p.x+p.len,p.y]);c.globalAlpha=p.alpha*.74;c.lineWidth=Math.max(.4,p.width*.48);line(c,[p.x-p.len*.38,p.y],[p.x+p.len*.38,p.y]);}c.restore();
 };
}
