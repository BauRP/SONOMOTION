import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export const STORM_ASSET='storm-art.webp';
export async function loadStormArt(base,preset){
 assert.equal(preset?.id,'30-storm-haze');assert.deepEqual(preset.assets,[STORM_ASSET]);
 const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+STORM_ASSET+'?rev='+encodeURIComponent(preset._revision));
 assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
 const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),'a96ebc0a9226043a24432cbc42f2f707fb22e4fcbd1eb7d8a66ac3c112184d8d');
 const im=await loadImage(bytes);assert.equal(im.width,1536);assert.equal(im.height,1024);return im;
}
