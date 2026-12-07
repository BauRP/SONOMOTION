import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export async function loadDigitalFloorArt(base,preset){
 assert.equal(preset?.id,'40-digital-floor');assert.deepEqual(preset.assets,['digital-floor-art.webp']);
 const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/digital-floor-art.webp?rev='+encodeURIComponent(preset._revision));
 assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
 const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),'7352fafbb88a5ee4bf40745b1f4505b309e8d6653adf026de6bd04cb6b63d80e');
 const im=await loadImage(bytes);assert.equal(im.width,768);assert.equal(im.height,432);return {'digital-floor-art.webp':im};
}
