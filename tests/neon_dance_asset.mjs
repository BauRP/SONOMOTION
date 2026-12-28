import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
const manifest={
 'neon-dance-city.webp':[960,305,'0266f8086f739c5aca1f0b8bcdb8a33f012fb6c7eb92b55c7f8ca7a9a5babfa1'],
 'neon-dance-floor.webp':[960,225,'056869f004760bc43d162b039800282e4c91424b588ad49c0546e1122a2a62a2'],
 'neon-dance-rig.webp':[512,211,'21be2955e9c56fd58bbe9f19a54ffaa23c9c75c0d622ecd720e4745a4a9b0bdb'],
 'neon-dance-spectrum.webp':[24,128,'051b10a4b1d5c3a429189f2a9351b064b0bec9e34f4b79d7ce63351f94e80b75'],
 'dance-star.webp':[318,520,'06685ac6d9c7ce2380d9a930d5b494d4d46f9a26a1fff70d419765145fe1e451'],
 'dance-arm.webp':[112,511,'678a6714913f2d402208b7350c100d1384e60dda59d824f2b0ce2abb4fce9838'],
 'dance-leg.webp':[268,1496,'fc9442d820087826dfe58d68c607bff59ba14979e79993991769ac0008eb2d0f']
};
export async function loadNeonDanceAssets(base,preset){
 assert.equal(preset?.id,'43-neon-dance');assert.deepEqual(preset.assets,Object.keys(manifest));
 return Object.fromEntries(await Promise.all(Object.entries(manifest).map(async ([name,[w,h,sha]])=>{
  const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+name+'?rev='+encodeURIComponent(preset._revision));
  assert(res.ok,name);assert.equal(res.headers.get('content-type'),'image/webp');const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),sha,name);
  const im=await loadImage(bytes);assert.equal(im.width,w);assert.equal(im.height,h);return [name,im];
 })));
}
