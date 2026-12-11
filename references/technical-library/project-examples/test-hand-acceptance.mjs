import assert from 'node:assert/strict';
import {handInteraction,handModes} from './hand-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++},near=(a,b)=>Math.abs(a-b)<2e-8,dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),eq=(a,b)=>near(a[0],b[0])&&near(a[1],b[1]);
for(const mode of handModes)for(const side of [-1,1])for(const upper of [.1,.4,1.2])for(const lower of [.15,.4,1.5])for(const palm of [.03,.12,.4])for(let k=0;k<=20;k++){
 const phase=k/20,t=[.2,-.1],o={shoulder:[-.6,.1],otherShoulder:[.6,.1],target:t,phase,upper,lower,palm,side},q=handInteraction(mode,o);
 const p=phase<.5?phase*2:2-2*phase,pulse=p*p*(3-2*p),wave=Math.sin(Math.PI*phase);
 const expected={mic:[1,.85,0,0],regrip:[1-wave,.85-.45*wave,0,0],key:[pulse,.2,0,-palm*(1-pulse)],knob:[1,.65,0,0],drum:[pulse,.8,0,-3*palm*(1-pulse)],string:[wave,.35,palm*(2*phase-1),0],clap:[pulse,.08,-palm*(1-pulse),0]}[mode];
 ok(near(q.pressure,expected[0])&&near(q.grip,expected[1]),'phase');ok(eq(q.requested,[t[0]+expected[2],t[1]+expected[3]]),'contact plan');
 const arms=[[q.first,o.shoulder,q.requested,q.angle]];if(mode==='clap')arms.push([q.second,o.otherShoulder,[t[0]+palm*(1-pulse),t[1]],Math.PI]);else ok(q.second===null,'single arm');
 for(const [a,root,target,angle] of arms){const wrist=[target[0]-palm*Math.cos(angle),target[1]-palm*Math.sin(angle)],d=dist(root,wrist),limit=Math.max(Math.abs(upper-lower),Math.min(upper+lower,d));ok(eq(a.shoulder,root),'root');ok(near(dist(root,a.wrist),limit),'clamped reach');ok(near(dist(root,a.elbow),upper)&&near(dist(a.elbow,a.wrist),lower),'links');ok(eq(a.contact,[a.wrist[0]+palm*Math.cos(angle),a.wrist[1]+palm*Math.sin(angle)]),'palm');if(a.reachable)ok(eq(a.contact,target),'reachable contact');ok(a.fingers.map(f=>f.id).join()==='0,1,2,3,4','ids');for(const f of a.fingers){const i=f.id,base=[a.wrist[0]-Math.sin(angle)*(i-2)*palm*.22,a.wrist[1]+Math.cos(angle)*(i-2)*palm*.22];ok(eq(base,f.points[0]),'finger attachment');const len=palm*(i===0?.65:i===4?.72:1);for(let j=0;j<3;j++)ok(near(dist(f.points[j],f.points[j+1]),len*[.45,.33,.22][j]),'phalanx');}}
 const shifted=handInteraction(mode,{...o,shoulder:[.4,1.1],otherShoulder:[1.6,1.1],target:[1.2,.9]});ok(eq(shifted.first.contact,[q.first.contact[0]+1,q.first.contact[1]+1]),'translation');if(q.second){const before=q.second.fingers[0].points[0][0];q.first.fingers[0].points[0][0]=99;ok(q.second.fingers[0].points[0][0]===before,'independent hands');}ok(t[0]===.2&&t[1]===-.1,'input untouched');
}
for(const o of [{shoulder:[,0]},{otherShoulder:[0,NaN]},{palm:0},{phase:1.01},{target:[0,11]}]){assert.throws(()=>handInteraction('mic',o),RangeError);n++;}
assert.throws(()=>handInteraction('invalid'),RangeError);n++;console.log('Hand acceptance: '+n+' assertions PASS');
