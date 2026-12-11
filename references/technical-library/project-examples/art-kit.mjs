// Original reference illustration/text kit; no external runtime or assets.
export const artModes=Object.freeze({F60:Object.freeze(['cel','frames','outline','hatch','watercolor','halftone','cutout','silhouette']),F62:Object.freeze(['draw','syllable','karaoke','kinetic','shine','extrude','bounce'])});
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
const time=t=>{if(!Number.isFinite(t)||t<0||t>1e6)throw RangeError('time');};
function image(f,w,h){if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||w*h>4194304||!(f instanceof Uint8ClampedArray)||f.length!==4*w*h)throw RangeError('RGBA');}
export function illustrate(mode,frame,w,h,t,{frames=[],fps=12,seed=1}={}){
 time(t);image(frame,w,h);if(!artModes.F60.includes(mode)||!Number.isSafeInteger(seed)||Math.abs(seed)>1e6||!Number.isFinite(fps)||fps<1||fps>60)throw RangeError('art options');
 let input=frame;if(mode==='frames'){if(!Array.isArray(frames)||frames.length>31)throw RangeError('frames');for(const f of frames)image(f,w,h);const all=[frame,...frames];input=all[Math.floor(t*fps)%all.length];}
 const out=new Uint8ClampedArray(input.length),at=(x,y)=>4*(clamp(y,0,h-1)*w+clamp(x,0,w-1)),lum=i=>(.2126*input[i]+.7152*input[i+1]+.0722*input[i+2])*input[i+3]/255;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=at(x,y),a=input[i+3];let alpha=a,scale=1,gray=null;
  if(mode==='outline'){const l=at(x-1,y),r=at(x+1,y),u=at(x,y-1),d=at(x,y+1);alpha=Math.max(Math.abs(lum(l)-lum(r)),Math.abs(lum(u)-lum(d)),Math.abs(input[l+3]-input[r+3]),Math.abs(input[u+3]-input[d+3]));gray=24;}
  else if(mode==='cel')scale=.45+.55*Math.floor(lum(i)/64)/3;
  else if(mode==='hatch'){const k=lum(i);gray=((x+y)%5===0&&k<180)||((x-y+5*h)%7===0&&k<90)?35:245;}
  else if(mode==='watercolor'){const z=Math.sin(x*127.1+y*311.7+seed)*43758.5453;scale=.85+.15*(z-Math.floor(z));}
  else if(mode==='halftone'){const r=3*Math.sqrt(clamp(1-lum(i)/255));gray=Math.hypot(x%6-2.5,y%6-2.5)<r?25:245;}
  else if(mode==='cutout')scale=.6+.4*Math.floor(lum(i)/86)/2;
  else if(mode==='silhouette')gray=18;
  out[i+3]=alpha;if(!out[i+3])continue;
  for(let c=0;c<3;c++)out[i+c]=gray===null?input[i+c]*scale:gray;
 }return out;
}
function path(p){if(!Array.isArray(p)||p.length<1||p.length>4096||!Array.from(p).every(v=>Array.isArray(v)&&v.length===2&&Array.from(v).every(x=>Number.isFinite(x)&&Math.abs(x)<=16)))throw RangeError('glyph path');}
function partial(p,u){const lens=[];let total=0;for(let i=1;i<p.length;i++){total+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);lens.push(total);}const out=[p[0].slice()];if(u<=0)return out;if(u>=1)return p.map(v=>v.slice());const goal=u*total;for(let i=1;i<p.length;i++){if(lens[i-1]<=goal)out.push(p[i].slice());else{const prev=i>1?lens[i-2]:0;if(goal>prev){const k=(goal-prev)/(lens[i-1]-prev);out.push(p[i-1].map((v,j)=>v+(p[i][j]-v)*k));}break;}}return out;}
// Each glyph has a real polyline, optional explicit syllable timing, and its own pose.
export function textGeometry(mode,glyphs,t,{start=0,end=1,beat=0,depth=.04}={}){
 time(t);if(!artModes.F62.includes(mode)||!Array.isArray(glyphs)||glyphs.length<1||glyphs.length>128||!Number.isFinite(start)||!Number.isFinite(end)||start<0||end<=start||end>1e6||!Number.isFinite(beat)||beat<0||beat>1||!Number.isFinite(depth)||depth<0||depth>1)throw RangeError('text inputs');
 const p=clamp((t-start)/(end-start)),n=glyphs.length;
 return Array.from(glyphs,(g,i)=>{if(!g)throw RangeError('glyph');path(g.path);
  const u=i/Math.max(1,n-1),a=g.start??i/n,b=g.end??(i+1)/n;if(!Number.isFinite(a)||!Number.isFinite(b)||a<0||b>1||a>=b)throw RangeError('glyph timing');
  const local=clamp((p-a)/(b-a)),v=smooth(local),front=g.path.map(q=>q.slice()),out={path:front,alpha:1,highlight:0,shine:0,x:0,y:0,rotation:0,scale:1,back:[],edges:[]};
  if(mode==='draw'){out.path=partial(g.path,local);out.alpha=local>0?1:0;}
  if(mode==='syllable')out.alpha=v;
  if(mode==='karaoke')out.highlight=local;
  if(mode==='kinetic'){out.alpha=v;out.x=.12*(1-v)*Math.cos(i*2);out.y=.2*(1-v);out.rotation=.4*(1-v)*Math.sin(i);}
  if(mode==='shine')out.shine=Math.exp(-Math.pow((u-p)*14,2));
  if(mode==='extrude'){out.back=front.map(q=>[q[0]+depth*.55,q[1]+depth*.83]);out.edges=front.map((q,j)=>[q.slice(),out.back[j].slice()]);}
  if(mode==='bounce'){out.y=-.08*beat*Math.abs(Math.sin(Math.PI*u+.5));out.scale=1+.12*beat;}
  return out;
 });
}
