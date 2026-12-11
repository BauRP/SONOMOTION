import assert from 'node:assert/strict';
import {digitalModes,digitalFrame,digitalPoints} from './digital-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++;},eq=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const round=v=>new Uint8ClampedArray([v])[0],pixel=(f,w,x,y)=>f.slice(4*(y*w+x),4*(y*w+x+1));
for(const [w,h] of [[1,1],[1,13],[13,1],[17,11],[11,17],[16,16],[12,15]]) {
 const f=Uint8ClampedArray.from({length:w*h*4},(_,i)=>i%4===3?[0,1,48,128,254,255][Math.floor(i/4)%6]:(i*73+19)%256);
 const p=Uint8ClampedArray.from(f,(_,i)=>(i*43+77)%256),d=Float32Array.from({length:w*h},(_,i)=>i/Math.max(1,w*h-1)),original=f.slice(),prev=p.slice();
 for(const t of [0,.17,2,9,1e6])for(const m of digitalModes.slice(2)){
  const a=digitalFrame(m,f,w,h,t,{previous:p,block:5,seed:17});ok(eq(a,digitalFrame(m,f,w,h,t,{previous:p,block:5,seed:17})),'absolute time');
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const q=pixel(a,w,x,y),s=pixel(f,w,x,y);if(!q[3])ok(q.every(v=>v===0),'canonical transparency');
   if(m==='pixelFlow'){const xx=((x-Math.floor(t*w*.12))%w+w)%w,v=pixel(f,w,xx,y);ok(eq(q,v[3]?v:[0,0,0,0]),'true source translation');}
   if(m==='mosaic'){const bx=Math.floor(x/5)*5,by=Math.floor(y/5)*5,v=pixel(f,w,bx+Math.floor(Math.min(5,w-bx)/2),by+Math.floor(Math.min(5,h-by)/2));ok(eq(q,v[3]?v:[0,0,0,0]),'tile center');}
   if(m==='scanlines'){ok(q[3]===s[3],'scan alpha');if(s[3])for(let c=0;c<3;c++)ok(q[c]===round(s[c]*(y%2?1:.4)),'scan value');}
   if(m==='trail'||m==='afterimage'){
    const px=m==='trail'?x-Math.max(1,Math.round(w*.025)):x,v=px<0?[0,0,0,0]:pixel(p,w,px,y),a0=s[3]/255,b0=v[3]/255*(m==='trail'?.82:.7)*(1-a0),sum=a0+b0;
    const exp=sum>0?[...Array.from({length:3},(_,c)=>round((s[c]*a0+v[c]*b0)/sum)),round(sum*255)]:[0,0,0,0];if(!exp[3])exp.fill(0);ok(eq(q,exp),'source-over with bounded history');
   }
   if(m==='contour'&&q[3])ok(q[0]===255&&q[1]===255&&q[2]===255,'edge mask');
  }
  ok(eq(f,original)&&eq(p,prev),'no mutation');
 }
 for(const step of [1,2,5,64])for(const m of ['voxel','pointCloud']){
  const a=digitalPoints(m,f,w,h,d,step);let j=0;
  for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){const i=y*w+x,v=pixel(f,w,x,y);if(!v[3])continue;ok(eq(a.colors.slice(j*4,j*4+4),v),'source RGBA');ok(Math.abs(a.positions[j*3]-(x+.5)/w)<1e-6&&Math.abs(a.positions[j*3+1]-(y+.5)/h)<1e-6,'source location');ok(Math.abs(a.positions[j*3+2]-(m==='voxel'?(Math.min(7,Math.floor(d[i]*8))+.5)/8:d[i]))<1e-6,'source depth');j++;}ok(j===a.positions.length/3,'point count');
 }
}
const clear=new Uint8ClampedArray([123,45,67,0]),opaque=new Uint8ClampedArray([4,5,6,255]);ok(eq(digitalFrame('trail',clear,1,1,0,{previous:opaque}),[0,0,0,0]),'no offscreen history');ok(eq(digitalFrame('afterimage',opaque,1,1,0,{previous:clear}),opaque),'opaque source wins');
for(const fn of [()=>digitalFrame('voxel',clear,1,1,0),()=>digitalFrame('mosaic',clear,1,1,-1),()=>digitalFrame('trail',clear,1,1,0,{previous:new Uint8ClampedArray(8)}),()=>digitalPoints('voxel',clear,1,1,new Float32Array([-1])),()=>digitalPoints('pointCloud',clear,1,1,new Float32Array(2))]){let rejected=false;try{fn();}catch(e){rejected=e instanceof RangeError;}ok(rejected,'bad input');}
console.log('Digital acceptance: '+n+' assertions PASS');
