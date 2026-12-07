import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
const expected=[
 ['violet-orbit-puck.webp',940,749,69872,'d000f0ca0a8800436428a0a7a751e60653c68b84f31221e59d95710d81ffd272'],
 ['violet-orbit-atmosphere.webp',512,288,1210,'9c6b5a456be2e3519952de6360c9a603569e263092337dc9ccca7f7ba41750fb'],
 ['violet-orbit-optics.webp',256,32,530,'49cc6414eb3556d545dee2727896b4cc27e7e52038134c5fa2bf35dfd4bb1bec']
];
export async function loadVioletAssets(base,preset){
 assert.equal(preset?.id,'38-violet-orbit');
 assert.deepEqual(preset.assets,expected.map(a=>a[0]));
 const result={};
 for(const [name,w,h,size,digest] of expected){
  const response=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+encodeURIComponent(name)+'?rev='+encodeURIComponent(preset._revision));
  assert(response.ok,name);assert.equal(response.headers.get('content-type'),'image/webp',name);
  const bytes=Buffer.from(await response.arrayBuffer());
  assert.equal(bytes.length,size,name+' original size');
  assert.equal(createHash('sha256').update(bytes).digest('hex'),digest,name+' original digest');
  const image=await loadImage(bytes);
  assert.equal(image.width,w,name+' width');assert.equal(image.height,h,name+' height');
  result[name]=image;
 }
 return result;
}
