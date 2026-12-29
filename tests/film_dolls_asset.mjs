import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
const manifest={
 "film-doll-bass.webp": [
  768,
  336,
  "c248345fa64cca7999375e68d09e698bab62b1e0540b38c5c1f8bc1f0fd531b9"
 ],
 "film-doll-high.webp": [
  768,
  335,
  "f8e34f6020c39b08f53af949859eb93a2b7de7aa8a55964d20a204fd6d0383f3"
 ],
 "film-doll-mid.webp": [
  768,
  339,
  "92de5dc560b3475c32511789c7e547869e756beccdcb3ac7679a155a248242c3"
 ],
 "film-stage-bass.webp": [
  508,
  480,
  "4f8a0128e33e7bb639ffb627cd791bd910d070bb33a48bf1cf6324178c0bbf98"
 ],
 "film-stage-high.webp": [
  508,
  480,
  "8bd8bb7be783374dcace4c9740f0a547972066d14ca9171fbc13872039847dae"
 ],
 "film-stage-mid.webp": [
  508,
  480,
  "f4545a6b7390fcf145cfd1a494202aab53a2626a15d4094221554e9a6ba14b83"
 ]
};
export async function loadFilmDollsAssets(base,preset){
 assert.equal(preset?.id,'42-film-dolls');assert.deepEqual(preset.assets,Object.keys(manifest));
 return Object.fromEntries(await Promise.all(Object.entries(manifest).map(async ([name,[w,h,sha]])=>{
  const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+name+'?rev='+encodeURIComponent(preset._revision));
  assert(res.ok,name);assert.equal(res.headers.get('content-type'),'image/webp');
  const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),sha,name);
  const im=await loadImage(bytes);assert.equal(im.width,w);assert.equal(im.height,h);return [name,im];
 })));
}
