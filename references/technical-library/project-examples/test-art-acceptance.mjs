import assert from 'node:assert/strict';
import {artModes,illustrate,textGeometry} from './art-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++;},near=(a,b)=>Math.abs(a-b)<1e-10;
const byte=v=>new Uint8ClampedArray([v])[0];
for(const [w,h] of [[1,1],[1,9],[9,1],[7,5],[12,17],[17,12]]) {
 const f=Uint8ClampedArray.from({length:4*w*h},(_,i)=>i%4===3?[0,1,64,128,255][(i>>2)%5]:(i*73+17)%256),before=f.slice();
 const at=(x,y)=>4*(Math.max(0,Math.min(h-1,y))*w+Math.max(0,Math.min(w-1,x)));
 const lum=i=>(.2126*f[i]+.7152*f[i+1]+.0722*f[i+2])*f[i+3]/255;
 const frames=Array.from({length:31},(_,j)=>Uint8ClampedArray.from(f,(v,i)=>i%4===3?255:(v+j+1)%256));
 for(let j=0;j<64;j++){const q=illustrate('frames',f,w,h,j/8,{frames,fps:8}),src=j%32===0?f:frames[j%32-1];for(let i=0;i<q.length;i++)ok(q[i]===(i%4===3||src[i-i%4+3]!==0?src[i]:0),'real frame selection');}
 for(const mode of artModes.F60.filter(x=>x!=='frames'))for(const seed of [-1000000,0,1000000]){
  const q=illustrate(mode,f,w,h,.35,{seed});for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=at(x,y),L=lum(i);let A=f[i+3],scale=1,g=null;
   if(mode==='outline'){const l=at(x-1,y),r=at(x+1,y),u=at(x,y-1),d=at(x,y+1);A=byte(Math.max(Math.abs(lum(l)-lum(r)),Math.abs(lum(u)-lum(d)),Math.abs(f[l+3]-f[r+3]),Math.abs(f[u+3]-f[d+3])));g=24;}
   if(mode==='cel')scale=.45+.55*Math.floor(L/64)/3;
   if(mode==='hatch')g=((x+y)%5===0&&L<180)||((x-y+5*h)%7===0&&L<90)?35:245;
   if(mode==='watercolor'){const z=Math.sin(x*127.1+y*311.7+seed)*43758.5453;scale=.85+.15*(z-Math.floor(z));}
   if(mode==='halftone')g=Math.hypot(x%6-2.5,y%6-2.5)<3*Math.sqrt(Math.max(0,1-L/255))?25:245;
   if(mode==='cutout')scale=.6+.4*Math.floor(L/86)/2;
   if(mode==='silhouette')g=18;
   ok(q[i+3]===A,'alpha');for(let c=0;c<3;c++)ok(q[i+c]===(A?byte(g===null?f[i+c]*scale:g):0),'pixel value');
  }
  ok(f.every((v,i)=>v===before[i]),'source immutable');
 }
}
const glyphs=[{path:[[0,0],[3,0],[3,0],[3,4]],start:.1,end:.8},{path:[[1,1]],start:.35,end:.95},{path:[[2,2],[2,2]],start:0,end:1}];
const saved=JSON.stringify(glyphs),length=p=>p.slice(1).reduce((a,v,i)=>a+Math.hypot(v[0]-p[i][0],v[1]-p[i][1]),0);
for(const mode of artModes.F62)for(let i=0;i<=100;i++)for(const beat of [0,.5,1]){
 const t=i/100,p=textGeometry(mode,glyphs,2+t*4,{start:2,end:6,beat,depth:.4});
 for(let j=0;j<p.length;j++){
 const g=glyphs[j],q=p[j],u=Math.min(1,Math.max(0,(t-g.start)/(g.end-g.start))),v=u*u*(3-2*u);
 if(mode==='draw')ok(near(length(q.path),length(g.path)*u),'true stroke length');
 if(mode==='syllable')ok(near(q.alpha,v),'syllable');
 if(mode==='karaoke')ok(near(q.highlight,u),'karaoke');
 if(mode==='kinetic')ok(near(q.alpha,v)&&near(q.y,.2*(1-v))&&near(q.x,.12*(1-v)*Math.cos(j*2)),'kinetic');
 if(mode==='shine')ok(near(q.shine,Math.exp(-Math.pow((j/2-t)*14,2))),'shine');
 if(mode==='extrude')for(let k=0;k<q.path.length;k++){ok(near(q.back[k][0]-q.path[k][0],.22)&&near(q.back[k][1]-q.path[k][1],.332),'depth');ok(q.edges[k][0]!==q.path[k]&&q.edges[k][1]!==q.back[k],'edge owned');}
 if(mode==='bounce')ok(near(q.scale,1+.12*beat)&&near(q.y,-.08*beat*Math.abs(Math.sin(Math.PI*j/2+.5))),'beat only');
 }
 p[0].path[0][0]=999;ok(JSON.stringify(glyphs)===saved,'owned path');
}
const exact=textGeometry('draw',[{path:[[0,0],[1,0],[1,1]]}],.5)[0].path;ok(JSON.stringify(exact)==='[[0,0],[1,0]]','no spurious zero segment at exact vertex');
for(const f of [()=>illustrate('frames',new Uint8ClampedArray(4),1,1,0,{frames:Array(32).fill(new Uint8ClampedArray(4))}),()=>illustrate('outline',new Uint8ClampedArray(4),1,1,NaN),()=>textGeometry('draw',[{path:[[0,0]],start:.5,end:.5}],0),()=>textGeometry('extrude',glyphs,0,{depth:1.01})]){let caught=false;try{f();}catch(e){caught=e instanceof RangeError;}ok(caught,'invalid');}
console.log('Art acceptance: '+n+' assertions PASS');
