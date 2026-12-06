import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export const MIDNIGHT_ASSET='midnight-lyrics-art.webp';
export async function loadMidnightArt(base,preset){
 assert.equal(preset?.id,'27-midnight-lyrics');assert.deepEqual(preset.assets,[MIDNIGHT_ASSET]);
 const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+MIDNIGHT_ASSET+'?rev='+encodeURIComponent(preset._revision));
 assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
 const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),'bd4828991e3ea5402fbf26af6d08117c22aee9e2f956821cad5f76c6c9abe800');
 const im=await loadImage(bytes);assert.equal(im.width,448);assert.equal(im.height,576);return im;
}
