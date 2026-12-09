// Offline original stylized prototype; not production artwork.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import {inflateSync} from 'node:zlib';
function frameShapes(s){
 const p=s.joints, shapes=[], poly=(g,pts)=>shapes.push({g,pts}), add=(a,x,y)=>[a[0]+x,a[1]+y], mean=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
 const norm=(a,b)=>{let x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y);if(l<.001)throw Error("zero segment");return [-y/l,x/l];};
 const off=(a,n,v)=>add(a,n[0]*v,n[1]*v);
 function limb(a,b,c,wa,wb,wc,base,shade,light){
  const n=norm(a,b),m=norm(b,c),q=mean(n,m),L=[off(a,n,wa),off(b,q,wb),off(c,m,wc)],R=[off(a,n,-wa),off(b,q,-wb),off(c,m,-wc)];
  poly(31,[...L,...R.slice().reverse()]);poly(base,[off(a,n,wa-1),off(b,q,wb-1),off(c,m,wc-1),off(c,m,1-wc),off(b,q,1-wb),off(a,n,1-wa)]);
  poly(shade,[L[0],L[1],L[2],off(c,m,wc*.3),off(b,q,wb*.35),off(a,n,wa*.2)]);
  poly(light,[off(a,n,-wa*.65),off(b,q,-wb*.55),off(c,m,-wc*.55),off(c,m,-wc*.27),off(b,q,-wb*.15),off(a,n,-wa*.28)]);
 }
 function shoe(side,far){
  const a=p[side+"Foot"],pitch=s.contacts[side].pitch,c=Math.cos(pitch),sn=Math.sin(pitch);
  const shape=(g,pts)=>poly(g,pts.map(([x,y])=>{let yy=a[1]+x*sn+y*c;if(yy>247.0001)throw Error("shoe beyond floor");return [a[0]+x*c-y*sn,Math.min(247,yy)];}));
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
  const end=add(tip,(tip[0]-c[0])*.45,(tip[1]-c[1])*.45);
  poly(75,[off(c,t,3.9),off(tip,t,4.2),off(end,t,2.5),off(end,t,-2.3),off(tip,t,-4),off(c,t,-3.8)]);
  poly(far?163:215,[off(c,t,2.9),off(tip,t,3.1),off(end,t,1.7),off(end,t,-1.5),off(tip,t,-3),off(c,t,-2.8)]);
  poly(far?122:173,[off(c,t,2.8),off(tip,t,3),off(end,t,1.5),off(tip,t,1.1)]);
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
 poly(64,[add(h,-15,11),add(h,-6,14),add(h,14,12),add(h,16,14),add(h,12,17),add(h,-6,19),add(h,-16,14)]);
 const local=(g,pts)=>poly(g,pts.map(([x,y])=>add(head,x,y)));
 local(62,[[-8,3],[-10,16],[-4,20],[6,18],[10,5]]);
 local(188,[[-7,5],[-8,15],[-3,18],[5,16],[8,5]]);
 local(53,[[-13,-22],[-20,-15],[-21,-6],[-25,-1],[-20,2],[-21,6],[-17,11],[-10,15],[-2,15],[8,9],[13,1],[14,-17],[7,-25],[-4,-27]]);
 local(221,[[-12,-21],[-19,-14],[-20,-6],[-24,-1],[-19,1],[-20,6],[-16,10],[-10,14],[-2,14],[7,8],[12,1],[13,-16],[6,-24],[-4,-26]]);
 local(185,[[-20,2],[-17,7],[-10,12],[-2,12],[7,6],[8,1],[12,-2],[12,2],[7,8],[-2,14],[-10,14],[-16,10],[-20,6]]);
 local(239,[[-19,-7],[-13,-11],[-8,-8],[-11,-2],[-19,-1]]);
 local(61,[[-19,-7],[-13,-9],[-8,-7],[-12,-6],[-18,-6]]);
 local(48,[[-16,-6],[-12,-6],[-12,-2],[-15,-2]]);
 local(238,[[-15,-5],[-14,-5],[-14,-4],[-15,-4]]);
 local(82,[[-20,6],[-16,6],[-14,7],[-18,7]]);
 local(169,[[4,-3],[8,-6],[11,-3],[10,4],[6,6],[4,3]]);
 local(101,[[6,-2],[9,-3],[9,1],[7,3],[7,0]]);
 local(23,[[-22,-7],[-25,-18],[-21,-26],[-15,-30],[-4,-34],[8,-31],[17,-25],[21,-15],[18,-3],[12,7],[8,4],[9,-8],[3,-13],[-1,-6],[-5,-15],[-9,-9],[-13,-17],[-17,-9],[-18,-17]]);
 local(56,[[-23,-18],[-19,-25],[-13,-29],[-4,-32],[5,-29],[-5,-26],[-14,-22],[-19,-15]]);
 local(78,[[-14,-27],[-4,-30],[7,-28],[13,-23],[4,-25],[-5,-25]]);
 local(42,[[7,-28],[16,-23],[19,-15],[16,-5],[12,1],[13,-9],[10,-17]]);
 local(92,[[-20,-22],[-14,-27],[-10,-27],[-15,-23],[-19,-19]]);
 local(65,[[0,-27],[8,-26],[13,-21],[8,-23],[4,-23]]);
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
for(const [name,bytes] of [['raster-prototype.png',png],['raster-prototype.svg',Buffer.from(svg)],['raster-prototype.json',Buffer.from(meta)]]){const path=join(here,name);if(process.argv.includes('--write'))writeFileSync(path,bytes);else if(!readFileSync(path).equals(bytes))throw Error('Generated output differs: '+name);}
console.log('24 distinct grayscale transparent cells, PNG roundtrip passed');
