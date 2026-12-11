import assert from 'node:assert/strict';
import {shadowed,pointLight,spotLight,areaLight,reflectedDirection,volumetricLight} from './lighting-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++},near=(a,b)=>Math.abs(a-b)<1e-9;
for(const intensity of [0,.1,1,10,100])for(const radius of [.001,.2,1,5,100])for(let i=0;i<50;i++){
 const d=.05+i*.2,p=[d,0],o={intensity,radius},base=pointLight([0,0],p,o);
 ok(near(base,intensity/(1+d*d/(radius*radius))),'attenuation');ok(near(pointLight([3,4],[3+d,4],o),base),'translation');
 const wall=[[[d/2,-1],[d/2,1]]];ok(shadowed([0,0],p,wall),'shadow');ok(pointLight([0,0],p,{...o,segments:wall})===0,'blocked');
 ok(!shadowed([0,0],p,[[[d+1,-1],[d+1,1]]]),'outside');ok(near(spotLight([0,0],p,[1,0],o),base),'axis');ok(spotLight([0,0],p,[-1,0],o)===0,'behind');
 ok(near(areaLight([0,0],[0,0],p,{...o,samples:9}),base),'point area');
 for(const density of [0,.01,.2,2]){const v=volumetricLight([0,0],p,[0,0],{...o,density,samples:32});ok(v>=0&&v<=intensity*(1-Math.exp(-density*d))+1e-9,'volume bound');if(!density)ok(v===0,'clear air');}
 const angle=i*.1,inc=[Math.cos(angle),Math.sin(angle)],r=reflectedDirection(inc,[0,2]);ok(near(r[0],inc[0])&&near(r[1],-inc[1])&&near(Math.hypot(...r),1),'reflection');
}
for(const f of [()=>spotLight([0,0],[1,0],[0,0]),()=>areaLight([0,0],[1,0],[0,0],{samples:0}),()=>shadowed([0,0],[1,0],[[[0,0],[NaN,0]]]),()=>volumetricLight([0,0],[1,0],[0,0],{density:-1})]){assert.throws(f,RangeError);n++;}console.log('Lighting kit: '+n+' assertions PASS');
