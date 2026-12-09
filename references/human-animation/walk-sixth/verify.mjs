import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import {prepare,closeWalkCycle,draftAtlas} from './prepare.mjs';
export function verifyCycle(raw,closed,svg){
 let checks=0;const ok=v=>{checks++;if(!v)throw Error('Cycle check '+checks);};
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 ok(raw.samples.length===25&&closed.samples.length===25);
 ok(closed.endpointError===0&&closed.sourceEndpointError>0);
 ok(JSON.stringify(closed.samples[0].joints)===JSON.stringify(closed.samples[24].joints));
 ok(new Set(closed.samples.slice(0,24).map(s=>JSON.stringify(s.joints))).size===24);
 ok((svg.match(/<svg x=/g)||[]).length===24&&!/NaN|Infinity|undefined/.test(svg));
 for(const s of closed.samples){
  for(const p of Object.values(s.joints))ok(p.every(Number.isFinite)&&p[0]>=0&&p[0]<=160&&p[1]>=0&&p[1]<=260);
  for(const side of ['Left','Right']){
   const p=s.joints,pts=['UpLeg','Leg','Foot','ToeBase'].map(k=>p[side+k]),len=closed.lengths[side];
   for(let i=0;i<3;i++)ok(Math.abs(distance(pts[i],pts[i+1])-len[i])<.0002);
   const c=s.contacts[side];ok(c.weight>=0&&c.weight<=1);
   if(c.weight===1)ok(Math.hypot(pts[3][0]-s.rootTravel*closed.scale-c.anchor[0],pts[3][1]-c.anchor[1])<.001);
  }
 }
 for(const m of Object.values(closed.metrics)){
  ok(m.after<m.before&&m.after<.001);ok(m.maxCorrection<3);ok(m.maxReachError<.3);ok(m.maxBoneError<1e-8);
 }
 return checks;
}

const here=dirname(fileURLToPath(import.meta.url)),read=name=>readFileSync(join(here,name),'utf8');
const raw=prepare(read('../cmu/07_01.bvh')),closed=closeWalkCycle(raw),svg=draftAtlas(closed);
if(JSON.stringify(raw)!==JSON.stringify(JSON.parse(read('poses.json')))||JSON.stringify(closed)!==JSON.stringify(JSON.parse(read('cycle.json')))||svg!==read('draft-atlas.svg'))throw Error('Generated data differs');
console.log(verifyCycle(raw,closed,svg),'cycle checks passed');
