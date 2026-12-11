import assert from 'node:assert/strict';
import {shadowed,pointLight,spotLight,areaLight,reflectedDirection,volumetricLight} from './lighting-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++},near=(a,b,e=1e-9)=>Math.abs(a-b)<e;
for(const angle of [-2,-.7,0,.3,1,2])for(const d of [.1,1,7])for(const radius of [.1,1,4])for(const intensity of [0,.5,10]){
 const c=Math.cos(angle),s=Math.sin(angle),at=[d*c,d*s],o={radius,intensity},base=intensity/(1+(d/radius)**2);
 for(const t of [-.5,0,.2,.8,1,1.5]){const mid=[at[0]*t,at[1]*t],wall=[[mid[0]-s,mid[1]+c],[mid[0]+s,mid[1]-c]];ok(shadowed([0,0],at,[wall])===(t>0&&t<1),'segment interior');ok(near(pointLight([0,0],at,{...o,segments:[wall]}),t>0&&t<1?0:base),'attenuation shadow');}
 for(const theta of [0,.1,.2,.3,.4,.6,.8,Math.PI]){const inner=.2,outer=.6,q=Math.max(0,Math.min(1,(outer-theta)/(outer-inner))),expected=base*q*q*(3-2*q);ok(near(spotLight([0,0],at,[Math.cos(angle+theta),Math.sin(angle+theta)],{...o,inner,outer}),expected),'cone penumbra');}
 for(const samples of [1,7,64]){let sum=0;for(let k=0;k<samples;k++){const x=-1+2*(k+.5)/samples;sum+=intensity/(1+((at[0]-x)**2+at[1]**2)/(radius**2));}ok(near(areaLight([-1,0],[1,0],at,{...o,samples}),sum/samples),'area quadrature');}
 for(const density of [0,.01,.3,3])for(const samples of [1,8,128]){let sum=0;for(let i=0;i<samples;i++){const dist=d*(i+.5)/samples,weight=Math.exp(-density*d*i/samples)-Math.exp(-density*d*(i+1)/samples);sum+=intensity/(1+(dist/radius)**2)*weight;}ok(near(volumetricLight([0,0],at,[0,0],{...o,density,samples}),sum),'volume integral');}
 const i=[c,s],v=reflectedDirection(i,[0,3]);ok(near(v[0],c)&&near(v[1],-s),'mirror');ok(near(Math.hypot(...v),1),'unit');
}
for(const fn of [()=>pointLight([0,0],[0,0],{radius:0}),()=>spotLight([0,0],[0,0],[1,0],{inner:.5,outer:.5}),()=>shadowed([0,0],[1,0],[[,[0,1]]]),()=>reflectedDirection([0,0],[1,0]),()=>areaLight([0,0],[1,0],[0,0],{samples:65}),()=>volumetricLight([0,0],[1,0],[0,0],{samples:129})]){assert.throws(fn,RangeError);n++;}
console.log('Lighting acceptance: '+n+' assertions PASS');
