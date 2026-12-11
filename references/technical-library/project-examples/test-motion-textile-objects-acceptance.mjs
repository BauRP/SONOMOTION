import assert from 'node:assert/strict';
import {motionRig,gaitModes,poseModes,danceModes,characterModes} from './motion-kit.mjs';
import {gait} from './actors-and-surfaces.mjs';
import {pose} from './animation-and-materials.mjs';
import {dance,flexible,softBody,transform} from './material-and-flex-motion.mjs';
import {character,space} from './world-and-character-motion.mjs';
import {instrument} from './atmosphere-and-motion.mjs';
import {strandGeometry,fabricGeometry,strandModes,fabricModes} from './textile-kit.mjs';
import {instrumentGeometry,spaceGeometry,instrumentModes,spaceModes} from './objects-kit.mjs';
import {materialMesh,softModes,changeModes} from './material-mesh-kit.mjs';
let n=0;const ok=(v,m)=>{assert(v,m);n++},near=(a,b)=>Math.abs(a-b)<1e-8,vec=(a,b)=>a.length===b.length&&a.every((x,i)=>near(x,b[i])),dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const times=[-9999,-2.5,-.01,0,.125,.25,.5,.75,1,1.25,43.7,9999];
for(const [family,modes] of [['gait',gaitModes],['pose',poseModes],['dance',danceModes],['character',characterModes]])for(const mode of modes)for(const time of times)for(const drive of [0,.3,1])for(const id of [-10000,0,10000])for(const size of [.01,.7,2]){
 const o={time,drive,id,size,origin:[-3,5],heading:-.7,nextHeading:1.8},q=motionRig(family,mode,o),z=motionRig(family,mode,{...o,size:1,origin:[0,0]});
 const map=a=>[o.origin[0]+size*a[0],o.origin[1]+size*a[1]];
 for(const k of ['pelvis','neck','head'])ok(vec(q[k],map(z[k])),family+' scale');
 for(let i=0;i<2;i++)for(const part of ['legs','arms']){for(const k of ['root','joint','tip'])ok(vec(q[part][i][k],map(z[part][i][k])),family+' scale limb');const a=q[part][i];ok(near(dist(a.root,a.joint),size*(part==='legs'?.41:.27))&&near(dist(a.joint,a.tip),size*(part==='legs'?.40:.25)),'bone lengths');}
 let targets=null,contacts=null;
 if(family==='gait'){const g=[0,1].map(i=>gait(mode,mode==='stop'?Math.max(0,time):time,i,o.heading,o.nextHeading));ok(near(q.yaw,g[0].yaw)&&near(q.controls.rootSpeed,g[0].rootSpeed),'gait yaw/speed');targets=g.map((v,i)=>[(i?1:-1)*.11+(mode==='sidestep'?v.foot[0]:v.foot[2])*.55,.76-v.foot[1]]);contacts=g.map(v=>v.contact);}
 if(family==='pose'){const a=pose(mode,time);ok(vec(q.pelvis,map(a.pelvis)),'pose pelvis');ok(vec(q.neck,map([a.pelvis[0]+Math.sin(a.torso)*.42,a.pelvis[1]-Math.cos(a.torso)*.42])),'pose torso');}
 if(family==='dance'){const a=dance(mode,time,drive,id);ok(vec(q.pelvis,map([a.root[0],-a.root[1]]))&&vec(q.controls.wrists,a.wrists),'dance controls');targets=a.feet.map(v=>[v[0]+v[2]*.5,.76-v[1]]);contacts=a.feet.map(v=>v[1]===0);}
 if(family==='character'){const a=character(mode,time,drive,id);ok(JSON.stringify(q.controls)===JSON.stringify(a),'character controls');if(a.feet){targets=a.feet.map(v=>[v[0]+v[2]*.5,.76-v[1]-(mode==='jump'?a.root[1]:0)]);contacts=a.contacts??a.feet.map(v=>v[1]===0&&(mode!=='jump'||a.contact));}}
 if(targets)for(let i=0;i<2;i++){const t=map(targets[i]),d=dist(q.legs[i].root,t),reachable=d>=.01*size-1e-10&&d<=.81*size+1e-10;ok(near(dist(q.legs[i].root,q.legs[i].tip),Math.max(.01*size,Math.min(.81*size,d))),'IK distance');if(reachable)ok(vec(q.legs[i].tip,t),'IK endpoint');ok(!q.contacts[i]||contacts[i]&&reachable,'contact validity');if(contacts[i]&&d>.010001*size&&d<.809999*size)ok(q.contacts[i],'reachable contact');}
}
const land=motionRig('character','jump',{time:0}),air=motionRig('character','jump',{time:.5});for(let i=0;i<2;i++)ok(near(land.legs[i].tip[1]-air.legs[i].tip[1],.2)&&!air.contacts[i]&&land.contacts[i],'airborne feet');
const lengths=[.32,.3,.18,.5,.48,.15,.11,.42,.065,.26,.55],counts=[1,1,1,3,5,5,2,7,12,1,9];
for(const [k,mode] of strandModes.entries())for(const time of times)for(const wind of [-1,0,1])for(const segments of [2,17,64]){
 const q=strandGeometry(mode,{time,wind,segments,id:-10000}),r=strandGeometry(mode,{time,wind,segments,id:-10000,size:3,root:[1,2,3]});
 ok(q.paths.length===counts[k],'strand count');for(let i=0;i<q.paths.length;i++){const a=q.paths[i],b=r.paths[i];ok(a.id===i&&b.id===i&&near(b.width,a.width*3),'strand identity');let length=0;for(let j=0;j<a.points.length;j++){ok(vec(b.points[j],a.points[j].map((x,k)=>3*x+k+1)),'strand scale');if(j)length+=dist(a.points[j],a.points[j-1]);}ok(near(length,lengths[k]),'total length');}
}
for(const mode of fabricModes)for(const time of times)for(const wind of [0,.6,1])for(const [columns,rows] of [[3,3],[7,4],[48,12]]){
 const q=fabricGeometry(mode,{time,wind,columns,rows}),linear=['cord','rope','chain','cable'].includes(mode),web=mode==='web',expected=[],pins=[],edges=[],tri=[];
 const add=(u,v)=>{const a=flexible(mode,u,v,time,wind);expected.push(a.pinned?[a.point[0],a.point[1],0]:a.point);if(a.pinned)pins.push(expected.length-1);};
 if(web){add(0,0);for(let j=1;j<=rows;j++)for(let i=0;i<columns;i++)add(i/columns,j/rows);for(let i=0;i<columns;i++)edges.push([0,1+i]);for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){const a=1+j*columns+i;edges.push([a,1+j*columns+(i+1)%columns]);if(j<rows-1)edges.push([a,a+columns]);}}
 else{for(let j=0;j<=(linear?0:rows);j++)for(let i=0;i<=columns;i++)add(i/columns,linear?0:j/rows);for(let j=0;j<=(linear?0:rows);j++)for(let i=0;i<=columns;i++){const a=j*(columns+1)+i;if(i<columns)edges.push([a,a+1]);if(!linear&&j<rows)edges.push([a,a+columns+1]);if(!linear&&mode!=='net'&&i<columns&&j<rows)tri.push([a,a+1,a+columns+1],[a+1,a+columns+2,a+columns+1]);}}
 ok(q.points.length===expected.length,'fabric vertices');for(let i=0;i<expected.length;i++)ok(vec(q.points[i],expected[i]),'fabric coordinates');ok(JSON.stringify(q.pins)===JSON.stringify(pins)&&JSON.stringify(q.edges)===JSON.stringify(edges)&&JSON.stringify(q.triangles)===JSON.stringify(tri),'fabric exact topology');
}
for(const mode of instrumentModes)for(const time of times)for(const beat of [0,.6,1])for(const samples of [8,17,128]){
 const q=instrumentGeometry(mode,{time,beat,samples}),a=instrument(mode,time,.5,beat);
 if(mode==='string')for(let i=0;i<=samples;i++)ok(near(q.paths[0].points[i][2],i===0||i===samples?0:instrument(mode,time,i/samples,beat).offset),'string waveform');
 if(['cymbal','drum','speaker'].includes(mode)){const s=q.surfaces[0];ok(s.triangles.length===15*samples,'radial faces');for(let j=1;j<=8;j++)for(let i=0;i<samples;i++){const v=s.points[1+(j-1)*samples+i],z=instrument(mode,time,j/8,beat);ok(near(Math.hypot(v[0],v[1]),j/16)&&near(v[2],z.height??z.depth),'membrane radius/height');}}
 if(mode==='key')ok(vec(q.parts[0].center,[0,-a.depth,0]),'key depth');
 if(mode==='meter')ok(vec(q.paths[0].points[1],[.45*Math.sin(a.angle),-.45*Math.cos(a.angle),0]),'meter');
 if(mode==='vinyl'||mode==='reel')ok(vec(q.paths.at(-1).points[1],[.48*Math.cos(a.angle),.48*Math.sin(a.angle),0]),'rotation');
 ok(JSON.stringify(q)===JSON.stringify(instrumentGeometry(mode,{time,beat,samples})),'instrument deterministic');
}
for(const mode of spaceModes)for(const time of times)for(const seed of [-10000,0,10000])for(const count of [8,19,128]){
 const q=spaceGeometry(mode,{time,seed,count}),a=space(mode,time,seed,0);
 if(mode==='ring'||mode==='prominence'){ok(near(q.paths[0].alpha,a.alpha),'path opacity');for(let i=0;i<count;i++){const v=space(mode,time,seed,i/(mode==='ring'?count:count-1));ok(vec(q.paths[0].points[i],[...v.point,0]),'space contour');}}
 else if(mode==='constellation'){ok(q.particles.length===a.points.length&&q.paths.length===a.edges.length,'constellation topology');for(let i=0;i<a.edges.length;i++)ok(q.paths[i].points.every((v,j)=>vec(v,[...a.points[a.edges[i][j]],0])),'constellation edge');}
 else if(mode==='comet'||mode==='meteor'){for(let i=0;i<q.particles.length;i++){const v=space(mode,time,seed+i);ok(vec(q.particles[i].point,[...v.point,0])&&near(q.particles[i].alpha,v.alpha),'tail particle');}}
 else if(mode==='pulsar'){ok(q.paths.length===2&&q.paths.every(v=>near(v.alpha,a.alpha)),'pulsar beams');}
 else for(let i=0;i<count;i++){const v=space(mode,time,seed+i,i/(count-1));ok(vec(q.particles[i].point,[v.point[0],v.point[1],v.point[2]??0])&&near(q.particles[i].alpha,v.alpha??1),'space particle');}
 ok(JSON.stringify(q)===JSON.stringify(spaceGeometry(mode,{time,seed,count})),'space deterministic');
}
for(const mode of [...softModes,...changeModes])for(const time of [-3,0,.5,1,5])for(const amount of [0,.4,1])for(const resolution of [2,7,32]){
 const q=materialMesh(mode,{time,amount,resolution,size:2,origin:[1,2,3]}),r=resolution+1;
 ok(q.points.length===r*r&&q.attributes.length===r*r&&q.triangles.length===2*resolution*resolution,'mesh topology');
 for(let y=0;y<r;y++)for(let x=0;x<r;x++){const i=y*r+x,u=x/resolution,v=y/resolution;
 if(softModes.includes(mode)){const a=softBody(mode,u*2-1,v*2-1,time,amount);ok(vec(q.points[i],a.map((x,k)=>2*x+k+1))&&q.attributes[i].mask===1,'soft geometry');}
 else{const a=transform(mode,u,v,time,amount);ok(vec(q.points[i],[1+2*(u+a.offset[0]),2+2*(v+a.offset[1]),3])&&near(q.attributes[i].mask,a.mask)&&near(q.attributes[i].roughness,a.roughness),'change geometry');}
 if(x<resolution&&y<resolution){const j=(y*resolution+x)*2;ok(JSON.stringify(q.triangles[j])===JSON.stringify([i,i+1,i+r])&&JSON.stringify(q.triangles[j+1])===JSON.stringify([i+1,i+r+1,i+r]),'mesh indices');}}
}
for(const fn of [()=>materialMesh('jelly',{resolution:65}),()=>materialMesh('jelly',{origin:[,0,0]}),()=>materialMesh('freeze',{amount:NaN}),()=>materialMesh('unknown'),()=>motionRig('character','jump',{time:Infinity}),()=>strandGeometry('fur',{id:10001}),()=>fabricGeometry('net',{rows:2}),()=>spaceGeometry('ring',{count:129})]){assert.throws(fn,RangeError);n++;}
console.log('Extended motion, textile, objects and materials: '+n+' assertions PASS');
