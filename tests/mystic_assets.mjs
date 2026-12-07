import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
const assets=[
 ['mystic-room.webp',1672,941,'d08b9fd66098c8a0d8ee532b36805a45822ec0c868b11b30e3f0e570b6ef4376'],
 ['mystic-objects.webp',960,480,'c8289d9c22ab2ecff530e6657498dd5f71fef975ad219073e09e6aea8185be68'],
 ['mystic-weather.webp',1152,768,'f595fd0e5339f4404da0d61136b7074d16fe004a9556525d6c9a0c1a157352cc']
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
