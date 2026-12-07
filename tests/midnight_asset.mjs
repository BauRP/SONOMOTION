import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export const MIDNIGHT_ASSET='midnight-lyrics-art.webp';
export async function loadMidnightArt(base,preset){
 assert.equal(preset?.id,'27-midnight-lyrics');assert.deepEqual(preset.assets,[MIDNIGHT_ASSET]);
 const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+MIDNIGHT_ASSET+'?rev='+encodeURIComponent(preset._revision));
 assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
 const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),'31fd478efb7b6a6a8425237c02c4b3c3fe48f1507666eb199e0e77de86a562de');
 const im=await loadImage(bytes);assert.equal(im.width,896);assert.equal(im.height,1152);return im;
}
