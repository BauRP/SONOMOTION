import assert from 'node:assert/strict';
import {handInteraction,handModes} from './hand-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++},dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),near=(a,b)=>Math.abs(a-b)<1e-8;
for(const mode of handModes)for(const side of [-1,1])for(const scale of [.2,1,2])for(let i=0;i<=100;i++){
 const phase=i/100,o={shoulder:[-.7*scale,0],otherShoulder:[.7*scale,0],target:[0,.1*scale],upper:.6*scale,lower:.6*scale,palm:.1*scale,phase,side},q=handInteraction(mode,o),r=handInteraction(mode,o);
 ok(JSON.stringify(q)===JSON.stringify(r),'repeat');ok(q.pressure>=0&&q.pressure<=1&&q.grip>=0&&q.grip<=1,'range');
 for(const a of [q.first,q.second].filter(Boolean)){ok(near(dist(a.shoulder,a.elbow),o.upper)&&near(dist(a.elbow,a.wrist),o.lower)&&near(dist(a.wrist,a.contact),o.palm),'bone lengths');ok(a.fingers.length===5,'fingers');for(const f of a.fingers){const len=o.palm*(f.id===0?.65:f.id===4?.72:1);ok(f.points.length===4,'joints');for(let j=0;j<3;j++)ok(near(dist(f.points[j],f.points[j+1]),len*[.45,.33,.22][j]),'finger lengths');}}
 if(q.first.reachable)ok(dist(q.first.contact,q.requested)<1e-8,'target');
 if(mode==='clap'&&phase===.5&&q.first.reachable&&q.second.reachable)ok(dist(q.first.contact,q.second.contact)<1e-8,'clap contact');
 if(mode==='mic'||mode==='knob')ok(q.pressure===1,'hold');
 if(mode==='key'||mode==='drum')ok(near(q.pressure,phase===0||phase===1?0:phase===.5?1:q.pressure),'strike endpoints');
 q.first.wrist[0]=999;ok(r.first.wrist[0]!==999,'independent');
}
const far=handInteraction('mic',{target:[8,8]});ok(!far.first.reachable,'unreachable target');
for(const o of [{phase:NaN},{upper:0},{target:[Infinity,0]},{side:0}]){assert.throws(()=>handInteraction('mic',o),RangeError);n++;}
console.log('Hand kit: '+n+' assertions PASS');
