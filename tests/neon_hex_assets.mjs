import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
const assets=[['neon-hex-dj.webp',320,320,'d9a921bc10c737c113fdfec9e8c83aef973d25a7cfea87b0b29a2104d4767922'],['neon-hex-effects.webp',256,128,'78d2fd44d6d513a869bf64d823545b90e3265ddeaa0314db3f98fae68d537085']];
export async function loadNeonHexAssets(base,preset){
 assert.equal(preset?.id,'33-neon-hex');assert.deepEqual(preset.assets,assets.map(a=>a[0]));assert(preset.images.some(f=>f.id==='cover'));
 const result={};for(const [name,w,h,hash] of assets){
 const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+name+'?rev='+encodeURIComponent(preset._revision));
 assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
 const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),hash);
 const im=await loadImage(bytes);assert.equal(im.width,w);assert.equal(im.height,h);result[name]=im;
 }return result;
}
