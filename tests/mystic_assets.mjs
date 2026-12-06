import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
const assets=[
 ['mystic-room.webp',448,252,'22d1a1d5167a03ff1a64e4abed4cb5fd6e4d626020ee2974e8e47aa310e10084'],
 ['mystic-objects.webp',320,160,'c21adfec1bd429f9bad90c62581505b560ee5eaf87efa9082cc03e145b998cdd'],
 ['mystic-weather.webp',384,256,'5c08714b48c4418c46fc0421a2a8a4a2b84b1a194364ea4eb7e57fd337f45703']
];
export async function loadMysticAssets(base,preset){
 assert.equal(preset?.id,'31-mystic-candle');assert.deepEqual(preset.assets,assets.map(a=>a[0]));
 const result={};
 for(const [name,w,h,hash] of assets){
  const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+name+'?rev='+encodeURIComponent(preset._revision));
  assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
  const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),hash);
  const im=await loadImage(bytes);assert.equal(im.width,w);assert.equal(im.height,h);result[name]=im;
 }return result;
}
