import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
const manifest={
 'alien-chamber-liquid.webp':[284,542,'ca98fd71fdda3c831c3005cf70a6e50e56df583c74dd39a182c334c48fb4da97'],
 'alien-chamber-person.webp':[377,546,'5e3ec19bb156891286945271fd6b2512757a03f735da44d1a9cd53736eb05989'],
 'alien-chamber-room.webp':[1576,355,'ae9c581b905457b7b22dd956f27395d270fe2e0b2c0b1a3f9f344930b1afbab1'],
 'alien-chamber-shell.webp':[361,547,'56354a3d6db218bf7fe4c650613961968a30ec19b0e9191fd9c60776a7885cdf'],
 'alien-chamber-steam-left.webp':[262,547,'14e468310bfba151aa71b2f0c5c339cf8511db3dba2660f086257699077dca2b'],
 'alien-chamber-steam-right.webp':[265,547,'5798a1a0cc1574ac88433c504f4c518193c4235f0a9e7a3bc7211a5347d09b7e'],
 'pod-face.webp':[446,500,'615122a4eaf41dd3654ba5462831137de1c2ac51b913ad6caa1a947d90b0c578'],
 'pod-hair.webp':[451,440,'587ebe071ab159eb7e6fbb33209c9aed832c0fe311a13b43cd02f7a021bf3f38'],
 'pod-body.webp':[225,500,'feb482a56e44c2d92af29d900e5f91229c5cae2e2846947c544614d1fd88dfe2'],
 'pod-hand.webp':[194,162,'47db2b12eafb891bc12f6125f410483ac248469ccd4573fa777eb7bf07addc20'],
 'pod-arm.webp':[194,302,'ba81670ee369cab4b72fcbaed6bdadcab0693751dd29ac7b54870c4ae4c88e5b'],
 'pod-wrist.webp':[194,216,'fed2aa283106a1a13fc37000910fc5101836a805971d55dfcce5e8a058dfae5d'],
 'pod-thigh.webp':[197,500,'e27321c356af4f18f34a60c98c86bf0b2fcdb19c7c07a300bb0e73abe117b700'],
 'pod-shin.webp':[116,500,'93a52efc723e1d85abfd0bc5e99add2a63fc8bb0ba6d75ac4f4d2470decaee5f']
};
export async function loadAlienChamberAssets(base,preset){
 assert.equal(preset?.id,'41-alien-chamber');assert.deepEqual(preset.assets,Object.keys(manifest));
 return Object.fromEntries(await Promise.all(Object.entries(manifest).map(async ([name,[w,h,sha]])=>{
  const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+name+'?rev='+encodeURIComponent(preset._revision));
  assert(res.ok,name);assert.equal(res.headers.get('content-type'),'image/webp');
  const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),sha,name);
  const im=await loadImage(bytes);assert.equal(im.width,w);assert.equal(im.height,h);return [name,im];
 })));
}
