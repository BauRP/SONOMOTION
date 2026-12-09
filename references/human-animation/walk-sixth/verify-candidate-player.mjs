import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {prepareCandidate,candidateBlink,candidatePose,validateImages,drawCandidateFrame} from './candidate-player.mjs';
const versions=['art-pass4','art-pass5','art-pass6'];
function check(meta){
 const model=prepareCandidate(meta);let checks=0,previous=-Infinity,maxStep=0;const ok=v=>{checks++;if(!v)throw Error('Candidate playback check '+checks);};
 const pages=Array.from({length:4},(_,id)=>({id,width:960,height:1040})),patch={id:4,width:96,height:512};
 validateImages(pages,patch);
 const states=new Set(),frames=new Set();
 for(let k=0;k<=12000;k++){
  const t=k/1000,p=candidatePose(model,t);ok(p.distance>=previous-1e-8);if(k)maxStep=Math.max(maxStep,p.distance-previous);previous=p.distance;
  ok(p.index>=0&&p.index<96&&p.page===Math.floor(p.index/24));ok(p.blink>=0&&p.blink<=1);ok(JSON.stringify(p)===JSON.stringify(candidatePose(model,t)));states.add(p.state);frames.add(p.index);
 }
 ok(states.size===3&&frames.size===96&&maxStep<=meta.metrics.maxRootStep+1e-8);
 for(let f=0;f<96;f++)for(let state=0;state<=2;state++){
  const p={...model.frames[f],state},calls=[],ctx={clearRect:(...x)=>calls.push(['clear',...x]),drawImage:(...x)=>calls.push(['draw',...x])};
  drawCandidateFrame(ctx,pages,patch,p);ok(calls.length===(state?4:2));ok(calls[1][1]===pages[p.page]&&calls[1][2]===p.sx&&calls[1][3]===p.sy);
  if(state){ok(calls[2][1]===p.eyeX&&calls[2][2]===p.eyeY);ok(calls[3][1]===patch&&calls[3][2]===p.patchX&&calls[3][3]===p.patchY+(state-1)*256);}
 }
 for(let i=1;i<=96;i++){
  const prev=meta.markers[i-1],next=i===96?{...meta.markers[0],rootTravel:meta.rootTravel}:meta.markers[i];
  for(const side of ['Left','Right'])if(prev.contacts[side].weight===1&&next.contacts[side].weight===1)
   for(const k of ['heel','toe'])ok(Math.hypot(next.contacts[side][k][0]-prev.contacts[side][k][0]-(next.rootTravel-prev.rootTravel)*meta.scale,next.contacts[side][k][1]-prev.contacts[side][k][1])<.0002);
 }
 let threw=false;try{prepareCandidate({...meta,markers:meta.markers.slice(1)});}catch{threw=true;}ok(threw);
 threw=false;try{candidatePose(model,NaN);}catch{threw=true;}ok(threw);
 threw=false;try{validateImages(pages.slice(1),patch);}catch{threw=true;}ok(threw);
 return {checks,maxStep};
}
for(const version of versions){const meta=JSON.parse(readFileSync(fileURLToPath(new URL('./'+version+'.json',import.meta.url)),'utf8'));const result=check(meta);assert(result.checks>48000);console.log(version,result);}
