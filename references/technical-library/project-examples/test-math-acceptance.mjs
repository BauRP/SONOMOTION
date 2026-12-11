import assert from 'node:assert/strict';
import {affine2,transform2,inverse2,interpolate2,noise2,cubic2,damp2} from './math-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++;},near=(a,b)=>Math.abs(a-b)<1e-7,eq=(a,b)=>a.every((v,i)=>near(v,b[i]));
for(let i=0;i<128;i++){const a=i*.1,m=[1+i*.02,.1,-.2,2+i*.01,i*.01,-.2],p=[Math.sin(a),Math.cos(a)],q=transform2(m,p);ok(eq(transform2(inverse2(m),q),p),'inverse shear');ok(eq(affine2(m,inverse2(m)),[1,0,0,1,0,0]),'identity');
 for(let j=0;j<=64;j++){const t=j/64,u=1-t,P=[[0,0],[.3,.7],[1,-.4],[2,1]],expected=[0,1].map(k=>u**3*P[0][k]+3*u*u*t*P[1][k]+3*u*t*t*P[2][k]+t**3*P[3][k]);ok(eq(cubic2(P,t),expected),'Bernstein');ok(eq(interpolate2([0,1],[1,3],t,true),[t*t*(3-2*t),1+2*t*t*(3-2*t)]),'smoothstep');ok(eq(damp2(p,[1,2],0,t),p),'zero rate');ok(eq(damp2(p,[1,2],10,t),p.map((x,k)=>[1,2][k]+(x-[1,2][k])*Math.exp(-10*t))),'exponential');
 const x=i-64,y=j-32,v=noise2(x,y,i);ok(v>=0&&v<=1,'range');ok(Math.abs(noise2(x-1e-7,y,i)-noise2(x+1e-7,y,i))<1e-6,'seam');}
}
console.log('Math acceptance: '+n+' assertions PASS');
