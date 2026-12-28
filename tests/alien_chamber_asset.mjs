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
 'pod-face.webp':[425,445,'64bd542629a840318e3e3a1637fa6f187f8c810f69e6641578c52ded690afe58'],
 'pod-hair.webp':[451,440,'587ebe071ab159eb7e6fbb33209c9aed832c0fe311a13b43cd02f7a021bf3f38'],
 'pod-body.webp':[210,445,'2c90129011a994470bb92fa6c3adae2c869cd5181b6cd7a3e9d2f526f71f90cd'],
 'pod-hand.webp':[190,443,'ec150a83b09008f641832002c333712ddf5efbd9b5b2257c3c386c6022a85558'],
 'pod-arm.webp':[182,437,'b1e68f3b909452b8ca3ae73422783a9409f5c2d2f91ba8947de925a0a19280b0'],
 'pod-wrist.webp':[150,437,'f2a5d6e9e41c84e58e24eb5d150a865ebf0b7608f0497b3834f0af6b223bda47'],
 'pod-thigh.webp':[179,437,'03a679e282d33261fc8529fca374efaa69784c1f8e5959f07467b285b8b651a9'],
 'pod-shin.webp':[112,437,'57820d4b86213f4e96c95558eed47ec73000eaa29b57d649a8f0d9cb392162dc']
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
