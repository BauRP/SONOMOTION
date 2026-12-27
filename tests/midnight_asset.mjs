import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export const MIDNIGHT_ASSET='midnight-lyrics-art.webp';
export async function loadMidnightArt(base,preset){
 assert.equal(preset?.id,'27-midnight-lyrics');assert.deepEqual(preset.assets,[MIDNIGHT_ASSET]);
 const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+MIDNIGHT_ASSET+'?rev='+encodeURIComponent(preset._revision));
 assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
 const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),'095020fe3142f67bfab55d03a87e371a04f7821ea03294615171b8997eef8769');
 const im=await loadImage(bytes);assert.equal(im.width,1536);assert.equal(im.height,2080);return im;
}
