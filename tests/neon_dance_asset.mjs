import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
const manifest={
 'neon-dance-city.webp':[960,305,'0266f8086f739c5aca1f0b8bcdb8a33f012fb6c7eb92b55c7f8ca7a9a5babfa1'],
 'neon-dance-floor.webp':[960,225,'056869f004760bc43d162b039800282e4c91424b588ad49c0546e1122a2a62a2'],
 'neon-dance-rig.webp':[512,211,'21be2955e9c56fd58bbe9f19a54ffaa23c9c75c0d622ecd720e4745a4a9b0bdb'],
 'neon-dance-spectrum.webp':[24,128,'051b10a4b1d5c3a429189f2a9351b064b0bec9e34f4b79d7ce63351f94e80b75'],
 'dance-star.webp':[395,780,'3a3721f9173f26fef73fc0adccf43afe9cf443da495ca26294c80efee32c4c14'],
 'dance-arm.webp':[199,680,'caa3692d8d24ea96c17a08ce9301faaebe76e33015684dec774147a45ca0296f'],
 'dance-leg.webp':[199,680,'d4ec27220882affa68a2151f49f31fa03c44609c47f67dc2583ad5fc4b3d59be']
};
export async function loadNeonDanceAssets(base,preset){
 assert.equal(preset?.id,'43-neon-dance');assert.deepEqual(preset.assets,[...Object.keys(manifest),'dancer.glb']);
 return Object.fromEntries(await Promise.all(Object.entries(manifest).map(async ([name,[w,h,sha]])=>{
  const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+name+'?rev='+encodeURIComponent(preset._revision));
  assert(res.ok,name);assert.equal(res.headers.get('content-type'),'image/webp');const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),sha,name);
  const im=await loadImage(bytes);assert.equal(im.width,w);assert.equal(im.height,h);return [name,im];
 })));
}
