import assert from 'node:assert/strict';
import {affine2,transform2,inverse2,interpolate2,noise2,cubic2,damp2} from './math-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++;},near=(a,b)=>Math.abs(a-b)<1e-8,eq=(a,b)=>a.every((v,i)=>near(v,b[i]));
for(let i=0;i<128;i++){const a=i*.13,m=[Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),i*.01,-i*.02],b=[2,0,0,.5,.3,-.4],p=[i*.1,-i*.07];ok(eq(transform2(affine2(m,b),p),transform2(m,transform2(b,p))),'composition');ok(eq(transform2(inverse2(m),transform2(m,p)),p),'inverse');for(let k=0;k<=32;k++){const u=k/32;ok(eq(interpolate2([0,0],[2,4],u),[2*u,4*u]),'linear');ok(eq(cubic2([[0,0],[1,2],[2,4],[3,6]],u),[3*u,6*u]),'curve');ok(eq(damp2(damp2(p,[0,0],3,u),[0,0],3,.25),damp2(p,[0,0],3,u+.25)),'semigroup');const x=i*.2-8,y=k*.2-3,v=noise2(x,y,i);ok(v>=0&&v<=1&&v===noise2(x,y,i),'determinism');ok(Math.abs(noise2(x+1e-7,y,i)-v)<1e-5,'continuity');}}
for(const f of [()=>inverse2([0,0,0,0,0,0]),()=>noise2(NaN,0),()=>interpolate2([0,0],[1,1],2),()=>cubic2(Array(4),.5),()=>damp2([0,0],[0,0],-1,1)]){let caught=false;try{f()}catch(e){caught=e instanceof RangeError;}ok(caught,'invalid');}
console.log('Math kit: '+n+' assertions PASS');
