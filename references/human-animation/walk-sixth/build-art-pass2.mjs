// Offline second art pass: curved cel-shaded character, not production artwork.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import {inflateSync} from 'node:zlib';
// Round selected contour corners with quadratic arcs; preserve pointed hair tips
// and the exact rigid sole geometry by leaving those specific paths unrounded.
function rounded(points,amount=.23){
 const out=[];
 for(let i=0;i<points.length;i++){
  const p=points[i],a=points[(i+points.length-1)%points.length],b=points[(i+1)%points.length];
  const t=Math.min(amount,3/Math.max(1,Math.hypot(a[0]-p[0],a[1]-p[1])),3/Math.max(1,Math.hypot(b[0]-p[0],b[1]-p[1])));
  const u=p.map((v,j)=>v+(a[j]-v)*t),w=p.map((v,j)=>v+(b[j]-v)*t);
  for(let k=0;k<=5;k++){const q=k/5,m=1-q;out.push([m*m*u[0]+2*m*q*p[0]+q*q*w[0],m*m*u[1]+2*m*q*p[1]+q*q*w[1]]);}
 }
 return out;
}
function frameShapes(s){
 const p=s.joints, shapes=[], poly=(g,pts,curve=.23)=>shapes.push({g,pts:curve?rounded(pts,curve):pts}), add=(a,x,y)=>[a[0]+x,a[1]+y], mean=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
 const norm=(a,b)=>{let x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y);if(l<.001)throw Error("zero segment");return [-y/l,x/l];};
 const off=(a,n,v)=>add(a,n[0]*v,n[1]*v);
 function limb(a,b,c,wa,wb,wc,base,shade,light){
  const n=norm(a,b),m=norm(b,c);
  const q0=mean(n,m),ql=Math.hypot(...q0)||1,q=q0.map(v=>v/ql);
  const mix=(p,r,t)=>p.map((v,i)=>v+(r[i]-v)*t);
  const stations=[a,mix(a,b,.30),mix(a,b,.76),b,mix(b,c,.23),mix(b,c,.70),c];
  const normals=[n,n,n,q,m,m,m];
  const widths=[wa,wa*.96,wb*1.10,wb,wb*.96,wc*1.18,wc];
  const outline=(sign,scale=1,inset=0)=>stations.map((p,i)=>off(p,normals[i],sign*(widths[i]-inset)*scale));
  const L=outline(1),R=outline(-1);
  poly(31,[...L,...R.slice().reverse()],.30);
  poly(base,[...outline(1,1,.75),...outline(-1,1,.75).reverse()],.30);
  poly(shade,[...outline(1, .88),...outline(1,.30).reverse()],.26);
  poly(light,[...outline(-1,.65),...outline(-1,.22).reverse()],.26);
  // Short tapered fabric creases near the hinge, attached to the segments.
  const f=mix(a,b,.81),e=mix(b,c,.18);
  poly(shade,[off(f,n,-wb*.67),off(b,q,-wb*.24),off(e,m,-wb*.52),off(b,q,-wb*.42)],.15);
  poly(light,[off(e,m,wb*.32),off(b,q,wb*.68),off(f,n,wb*.55),off(b,q,wb*.51)],.14);
 }
 function shoe(side,far){
  const a=p[side+"Foot"],pitch=s.contacts[side].pitch,c=Math.cos(pitch),sn=Math.sin(pitch);
  const shape=(g,pts)=>poly(g,pts.map(([x,y])=>{let yy=a[1]+x*sn+y*c;if(yy>247.0001)throw Error("shoe beyond floor");return [a[0]+x*c-y*sn,Math.min(247,yy)];}),0);
  shape(28,[[-19,3],[-18,0],[-12,-2],[-7,-6],[-3,-8],[3,-7],[6,-2],[6,7],[-19,7]]);
  shape(far?102:155,[[-18,3],[-16,1],[-11,-1],[-6,-5],[-3,-7],[2,-6],[5,-2],[5,3],[-17,4]]);
  shape(far?131:202,[[-18,4],[-4,4],[5,3],[5,6],[-18,6]]);
  shape(far?64:100,[[-7,-5],[-3,-6],[1,-4],[3,1],[-2,2]]);
  shape(far?165:228,[[-10,-1],[-5,-3],[-4,-2],[-9,0]]);
  shape(far?165:228,[[-7,-4],[-3,-5],[-2,-4],[-6,-3]]);
  shape(55,[[-18,6],[-11,6],[-11,7],[-18,7]]);
  shape(55,[[0,6],[5,6],[5,7],[0,7]]);
 }
 function leg(side,far){const a=p[side+"UpLeg"],b=p[side+"Leg"],c=p[side+"Foot"];limb(a,b,c,11,8.3,5.8,far?57:82,far?38:51,far?74:111);shoe(side,far);}
 function arm(side,far){const a=p[side+"Arm"],b=p[side+"ForeArm"],c=p[side+"Hand"],tip=p[side+"HandIndex1"];const n=norm(b,c),t=norm(c,tip);limb(a,b,c,8.7,7.4,5.2,far?72:125,far?48:84,far?96:165);
  const back=add(c,(b[0]-c[0])*.13,(b[1]-c[1])*.13);
  poly(38,[off(c,n,5.6),off(c,n,-5.6),off(back,n,-5.8),off(back,n,5.8)]);
  const end=add(tip,(tip[0]-c[0])*.50,(tip[1]-c[1])*.50);
  poly(75,[off(c,t,3.9),off(tip,t,4.2),off(end,t,2.5),off(end,t,-2.3),off(tip,t,-4),off(c,t,-3.8)]);
  poly(far?163:215,[off(c,t,2.9),off(tip,t,3.1),off(end,t,1.7),off(end,t,-1.5),off(tip,t,-3),off(c,t,-2.8)]);
  poly(far?122:173,[off(c,t,2.8),off(tip,t,3),off(end,t,1.5),off(tip,t,1.1)]);
  const knuckle=add(tip,(end[0]-tip[0])*.45,(end[1]-tip[1])*.45);
  poly(far?105:150,[off(tip,t,-.6),off(knuckle,t,-.4),off(end,t,-.9),off(knuckle,t,-1.2)],.10);
  poly(far?115:158,[off(c,t,-2.2),off(tip,t,-2.7),off(knuckle,t,-1.9),off(tip,t,-1.4)],.16);
 }
 const far=p.LeftArm[2]>p.RightArm[2]?"Left":"Right",near=far==="Left"?"Right":"Left",h=p.Hips,n=p.Neck1,head=p.Head;
 leg(far,true);arm(far,true);leg(near,false);
 const torso=[add(n,-9,-5),add(n,-17,5),add(h,-16,-9),add(h,-18,12),add(h,-6,18),add(h,15,15),add(h,19,9),add(n,17,4),add(n,8,-7)];
 poly(32,torso);poly(116,[add(n,-8,-4),add(n,-15,6),add(h,-15,-8),add(h,-16,11),add(h,-6,16),add(h,14,13),add(h,17,8),add(n,15,5),add(n,7,-5)]);
 poly(76,[add(n,8,1),add(n,16,5),add(h,17,8),add(h,13,13),add(h,5,14),add(h,8,-14)]);
 poly(151,[add(n,-13,6),add(n,-8,7),add(h,-9,-7),add(h,-12,9),add(h,-15,11)]);
 poly(45,[add(n,-9,-6),add(n,-16,5),add(n,-7,11),add(n,1,5),add(n,9,11),add(n,17,4),add(n,8,-7)]);
 poly(191,[add(n,-7,-5),add(n,7,-5),add(n,4,4),add(n,-3,6)]);
 poly(51,[add(n,-6,10),add(n,-4,10),add(h,-5,15),add(h,-7,15)]);
 poly(183,[add(h,-14,-3),add(h,-4,-4),add(h,-4,-2),add(h,-14,-1)]);
 // Jacket panels, lapel, pocket opening and individual folds.
 poly(93,[add(n,-12,8),add(n,-6,12),add(h,-9,-12),add(h,-13,-8)],.18);
 poly(167,[add(n,-13,8),add(n,-11,9),add(h,-13,-7),add(h,-14,-8)],.16);
 poly(65,[add(n,3,8),add(n,10,12),add(h,13,-8),add(h,7,-10)],.18);
 poly(137,[add(h,-13,0),add(h,-2,-1),add(h,-4,1),add(h,-13,2)],.15);
 poly(68,[add(h,-14,2),add(h,-4,1),add(h,-3,3),add(h,-13,4)],.15);
 poly(93,[add(h,8,3),add(h,15,7),add(h,14,8),add(h,5,5)],.18);
 poly(143,[add(h,-12,10),add(h,-5,12),add(h,3,10),add(h,-5,14)],.16);
 poly(64,[add(h,-15,11),add(h,-6,14),add(h,14,12),add(h,16,14),add(h,12,17),add(h,-6,19),add(h,-16,14)]);
 // Orient the head in the neck/head axis while keeping the profile consistent.
// This rotates only the head art, not the whole torso or limb positions.
 const lean=Math.max(-.14,Math.min(.14,Math.atan2(head[0]-n[0],n[1]-head[1])-.18));
 const hc=Math.cos(lean),hs=Math.sin(lean);
 const local=(g,pts,curve=.24)=>poly(g,pts.map(([x,y])=>add(head,x*hc-y*hs,x*hs+y*hc)),curve);
 // Neck and adult anime profile; face planes and tapered strand highlights.
 local(55,[[-7,2],[-10,14],[-5,20],[6,18],[10,4]]);
 local(190,[[-6,4],[-8,14],[-4,18],[5,16],[8,4]]);
 local(147,[[-7,8],[-7,15],[-3,18],[3,16],[-1,13]]);
 local(48,[[-12,-23],[-19,-17],[-21,-9],[-21,-5],[-25,0],[-20,2],[-21,5],[-18,8],[-18,11],[-12,15],[-6,17],[1,15],[9,9],[13,1],[14,-16],[7,-25],[-3,-27]],.20);
 local(222,[[-11,-22],[-18,-16],[-20,-9],[-20,-5],[-24,0],[-19,1],[-20,5],[-17,8],[-17,10],[-11,14],[-6,16],[0,14],[8,8],[12,1],[13,-16],[6,-24],[-3,-26]],.21);
 local(188,[[-19,2],[-17,7],[-11,12],[-5,13],[2,11],[8,5],[11,-3],[12,2],[8,8],[0,14],[-6,16],[-11,14],[-17,10],[-20,5]]);
 local(234,[[-19,-9],[-15,-14],[-10,-12],[-11,-3],[-17,-1]]);
 local(197,[[-20,-5],[-24,0],[-20,0],[-18,-2]]);
 local(238,[[-18,-7],[-13,-10],[-8,-7],[-11,-3],[-16,-3]],.18);
 local(55,[[-19,-8],[-14,-10],[-8,-8],[-11,-6],[-16,-7]],.10);
 local(50,[[-15,-8],[-11,-7],[-11,-4],[-14,-3],[-15,-5]],.14);
 local(239,[[-14,-7],[-13,-7],[-13,-6],[-14,-6]],0);
 local(86,[[-19,-13],[-14,-15],[-9,-13],[-11,-12],[-15,-13]],.12);
 local(110,[[-20,5],[-17,5],[-14,6],[-17,6],[-19,6]],.13);
 local(191,[[-18,8],[-15,8],[-14,9],[-17,9]],.12);
 local(173,[[4,-4],[8,-6],[11,-3],[10,3],[7,6],[4,3]]);
 local(106,[[6,-2],[9,-3],[9,1],[7,3],[7,0]]);
 local(213,[[7,-3],[9,-2],[8,0],[7,-1]],.16);
 // Swept asymmetric fringe and longer nape, with carefully retained sharp tips.
 local(24,[[-22,-6],[-24,-14],[-24,-21],[-19,-28],[-11,-32],[-3,-34],[7,-32],[16,-27],[21,-20],[22,-12],[19,-3],[15,4],[10,8],[8,4],[11,-5],[8,-13],[4,-9],[1,-5],[2,-14],[-4,-10],[-8,-5],[-7,-16],[-12,-12],[-15,-7],[-15,-17],[-19,-11]],.12);
 local(53,[[-23,-19],[-18,-27],[-11,-31],[-3,-32],[5,-30],[-5,-28],[-14,-24],[-19,-17]],.28);
 local(76,[[-15,-27],[-7,-31],[3,-30],[10,-27],[4,-28],[-4,-27],[-10,-24]],.24);
 local(47,[[6,-30],[15,-26],[20,-19],[21,-12],[17,-3],[12,3],[15,-7],[14,-16]],.23);
 local(94,[[-20,-23],[-15,-27],[-10,-28],[-15,-25],[-18,-21]],.14);
 local(65,[[-7,-26],[-1,-27],[5,-26],[0,-24],[-6,-23]],.18);
 local(82,[[6,-26],[12,-24],[15,-20],[11,-22],[7,-23]],.17);
 local(43,[[-13,-20],[-8,-23],[-5,-23],[-9,-17],[-12,-13]],.13);
 local(41,[[-3,-21],[3,-23],[8,-21],[5,-16],[1,-10]],.13);
 local(34,[[12,-15],[17,-13],[17,-7],[13,-1]],.15);
 arm(near,false);return shapes;
}

function renderAtlas(data){
 const W=960,H=1040,SS=3,out=new Uint8Array(W*H*4),frames=[];
 if(data.samples.length!==97||data.displaySamples!==96)throw Error("unexpected continuous data");
 for(let f=0;f<24;f++){
  const s=data.samples[f*4],shapes=frameShapes(s),w=160*SS,h=260*SS,raw=new Uint16Array(w*h);
  for(const {g,pts} of shapes){
   if(pts.some(([x,y])=>!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>160||y<0||y>247))throw Error("outside safe cell "+f+" "+JSON.stringify(pts));
   const ys=pts.map(p=>p[1]*SS),min=Math.max(0,Math.floor(Math.min(...ys))),max=Math.min(h-1,Math.ceil(Math.max(...ys)));
   for(let y=min;y<=max;y++){
    const scan=y+.5,xx=[];
    for(let i=0,j=pts.length-1;i<pts.length;j=i++){
     const [ax,ay]=pts[j].map(v=>v*SS),[bx,by]=pts[i].map(v=>v*SS);
     if((ay>scan)!==(by>scan))xx.push(ax+(scan-ay)*(bx-ax)/(by-ay));
    }
    xx.sort((a,b)=>a-b);
    for(let i=0;i+1<xx.length;i+=2)raw.fill(g+1,y*w+Math.max(0,Math.ceil(xx[i]-.5)),y*w+Math.min(w,Math.ceil(xx[i+1]-.5)));
   }
  }
  let visible=0,clear=0,bottom=-1,left=160,right=-1,hash=2166136261;
  for(let y=0;y<260;y++)for(let x=0;x<160;x++){
   let n=0,sum=0;
   for(let dy=0;dy<SS;dy++)for(let dx=0;dx<SS;dx++){const v=raw[(y*SS+dy)*w+x*SS+dx];if(v){n++;sum+=v-1;}}
   const a=Math.round(n*255/(SS*SS)),g=n?Math.round(sum/n):0,j=((Math.floor(f/6)*260+y)*W+f%6*160+x)*4;
   out[j]=out[j+1]=out[j+2]=g;out[j+3]=a;
   hash=Math.imul(hash^g,16777619);hash=Math.imul(hash^a,16777619);
   if(a>=128){visible++;bottom=y;left=Math.min(left,x);right=Math.max(right,x);}
   if(!a)clear++;
   if(y>=247&&a)throw Error("raster floor penetration "+f);
   if((x===0||x===159||y===0||y===259)&&a)throw Error("clipped frame "+f);
  }
  if(visible<3000||clear<10000||bottom<242||bottom>246)throw Error("invalid silhouette "+f+" "+visible+" "+bottom);
  frames.push({frame:f,phase:f/24,visible,clear,bottom,left,right,hash:(hash>>>0).toString(16),contacts:s.contacts});
 }
 if(new Set(frames.map(f=>f.hash)).size!==24)throw Error("duplicate raster frame");
 return {width:W,height:H,pixels:out,frames};
}

function pngEncode(w,h,pixels){
 const raw=new Uint8Array((w*4+1)*h);for(let y=0;y<h;y++)raw.set(pixels.subarray(y*w*4,(y+1)*w*4),y*(w*4+1)+1);
 const compressed=[0x78,0x01];let bits=0,count=0;
 function put(v,n){bits|=v<<count;count+=n;while(count>=8){compressed.push(bits&255);bits>>>=8;count-=8;}}
 function reverse(v,n){let r=0;while(n--){r=(r<<1)|(v&1);v>>>=1;}return r;}
 function symbol(s){let c,n;if(s<=143){c=48+s;n=8;}else if(s<=255){c=400+s-144;n=9;}else if(s<=279){c=s-256;n=7;}else{c=192+s-280;n=8;}put(reverse(c,n),n);}
 const lb=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],le=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
 const db=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],de=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
 put(1,1);put(1,2);
 const recent=new Int32Array(65536);recent.fill(-1);
 const key=i=>((raw[i]*251+raw[i+1])*251+raw[i+2])&65535;
 for(let i=0;i<raw.length;){
  let best=0,dist=0;
  if(i+2<raw.length){const k=key(i),j=recent[k];if(j>=0&&i-j<=32768){let n=0,max=Math.min(258,raw.length-i);while(n<max&&raw[i+n]===raw[j+n])n++;if(n>=3){best=n;dist=i-j;}}}
  if(best>=3){let l=lb.length-1;while(lb[l]>best)l--;symbol(257+l);if(le[l])put(best-lb[l],le[l]);let d=db.length-1;while(db[d]>dist)d--;put(reverse(d,5),5);if(de[d])put(dist-db[d],de[d]);}
  else{best=1;symbol(raw[i]);}
  for(let j=0;j<best&&i+j+2<raw.length;j++)recent[key(i+j)]=i+j;i+=best;
 }
 symbol(256);if(count)compressed.push(bits&255);
 let a=1,b=0;for(const v of raw){a=(a+v)%65521;b=(b+a)%65521;}
 const u32=x=>[(x>>>24)&255,(x>>>16)&255,(x>>>8)&255,x&255];compressed.push(...u32((b<<16)|a));
 const crcTable=Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
 const chunks=[[137,80,78,71,13,10,26,10]];
 function chunk(type,bytes){let crc=0xffffffff,t=Array.from(type,c=>c.charCodeAt(0));for(const v of t)crc=crcTable[(crc^v)&255]^(crc>>>8);for(const v of bytes)crc=crcTable[(crc^v)&255]^(crc>>>8);chunks.push(u32(bytes.length),t,bytes,u32((crc^0xffffffff)>>>0));}
 chunk("IHDR",[...u32(w),...u32(h),8,6,0,0,0]);chunk("IDAT",compressed);chunk("IEND",[]);
 const out=new Uint8Array(chunks.reduce((n,c)=>n+c.length,0));let pos=0;for(const c of chunks){out.set(c,pos);pos+=c.length;}return out;
}

function outputs(data){const result=renderAtlas(data),png=pngEncode(result.width,result.height,result.pixels);const svg='<svg xmlns="http://www.w3.org/2000/svg" width="960" height="1040" viewBox="0 0 960 1040">'+data.samples.filter((_,i)=>i<96&&i%4===0).map((s,f)=>`<g transform="translate(${f%6*160} ${Math.floor(f/6)*260})">`+frameShapes(s).map(({g,pts})=>`<polygon fill="rgb(${g},${g},${g})" points="${pts.map(p=>p.map(v=>v.toFixed(5)).join(",")).join(" ")}"/>`).join("")+"</g>").join("")+"</svg>\n";const meta=JSON.stringify({schema:1,source:"continuous-poses.json",size:[960,1040],cell:[160,260],grid:[6,4],supersampling:3,frames:result.frames},null,2)+"\n";return {result,png,svg,meta};}
const here=dirname(fileURLToPath(import.meta.url));
const data=JSON.parse(readFileSync(join(here,'continuous-poses.json'),'utf8'));
const {result,png:bytes,svg,meta}=outputs(data),png=Buffer.from(bytes);
const inflated=inflateSync(png.subarray(41,41+png.readUInt32BE(33)));
for(let y=0;y<result.height;y++){const start=y*(result.width*4+1);if(inflated[start]!==0||!inflated.subarray(start+1,start+1+result.width*4).equals(Buffer.from(result.pixels.subarray(y*result.width*4,(y+1)*result.width*4))))throw Error('PNG roundtrip mismatch');}
for(const [name,bytes] of [['art-pass2.png',png],['art-pass2.svg',Buffer.from(svg)],['art-pass2.json',Buffer.from(meta)]]){const path=join(here,name);if(process.argv.includes('--write'))writeFileSync(path,bytes);else if(!readFileSync(path).equals(bytes))throw Error('Generated output differs: '+name);}
console.log('24 distinct grayscale transparent cells, PNG roundtrip passed');
