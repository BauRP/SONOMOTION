import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export const ALPINE_ASSET='alpine-art.webp';
export async function loadAlpineArt(base,preset){
 assert.equal(preset?.id,'29-alpine-resonance');assert.deepEqual(preset.assets,[ALPINE_ASSET]);
 const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+ALPINE_ASSET+'?rev='+encodeURIComponent(preset._revision));
 assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
 const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),'80211e3bb01adb633624b2950a9cb3326a2451f0785a83c86faa1fdcb90711fc');
 const im=await loadImage(bytes);assert.equal(im.width,1280);assert.equal(im.height,720);return im;
}
