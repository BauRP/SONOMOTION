import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
const assets=[['neon-hex-dj.webp',1440,960,'2795008eaa6622ce1427563d4d5fd65c886aa6ef9b3b8dcddc3f96e2978df410'],['neon-hex-effects.webp',1024,512,'87a854210040065ad830425c1bdf22e779981ce69c39dc4d73cab6801f538460']];
export async function loadNeonHexAssets(base,preset){
 assert.equal(preset?.id,'33-neon-hex');assert.deepEqual(preset.assets,assets.map(a=>a[0]));assert(preset.images.some(f=>f.id==='cover'));
 const result={};for(const [name,w,h,hash] of assets){
 const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+name+'?rev='+encodeURIComponent(preset._revision));
 assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
 const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),hash);
 const im=await loadImage(bytes);assert.equal(im.width,w);assert.equal(im.height,h);result[name]=im;
 }return result;
}
