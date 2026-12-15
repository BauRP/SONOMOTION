import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
function inspectBVH(s){const l=s.trim().split(/\r?\n/),m=l.findIndex(x=>x.trim()==="MOTION");if(m<1)throw Error("BVH MOTION");let channels=0;for(const line of l.slice(0,m)){let match=/^\s*CHANNELS\s+(\d+)\s+(.+)$/.exec(line);if(match){if(match[2].trim().split(/\s+/).length!==Number(match[1]))throw Error("BVH channels");channels+=Number(match[1])}}const frames=Number(/^Frames:\s*(\d+)$/i.exec(l[m+1].trim())?.[1]),frameTime=Number(/^Frame Time:\s*(\S+)$/i.exec(l[m+2].trim())?.[1]);if(!(channels>0&&frames>0&&frameTime>0&&l.length===m+3+frames))throw Error("BVH dimensions");let min=Array(channels).fill(Infinity),max=Array(channels).fill(-Infinity);for(const row of l.slice(m+3)){let v=row.trim().split(/\s+/).map(Number);if(v.length!==channels||!v.every(Number.isFinite))throw Error("BVH values");v.forEach((n,i)=>{min[i]=Math.min(min[i],n);max[i]=Math.max(max[i],n)})}return{frames,channels,frameTime,dynamicChannels:min.filter((n,i)=>max[i]-n>1e-6).length,values:frames*channels}}
const read=p=>readFileSync(new URL(p,import.meta.url));
const manifest=JSON.parse(read('manifest.json'));
const body=JSON.parse(read('study-body.json'));
assert.equal(body.records.length,manifest.assets.filter(a=>a.format==='BVH').length);
for(const r of body.records){const a=manifest.assets.find(a=>a.path===r.path);assert.ok(a&&a.gitBlob===r.gitBlob);const b=read(r.path);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),r.gitBlob);assert.deepEqual(inspectBVH(b.toString('utf8')),r.stats)}
console.log('D05 body study PASS',body.records.length);
