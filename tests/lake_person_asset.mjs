import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export const LAKE_PERSON_ASSET='lake-person.webp';
export async function loadLakePersonAsset(base,preset){
 assert.equal(preset?.id,'14-lake');assert(preset.assets?.includes(LAKE_PERSON_ASSET));
 const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+LAKE_PERSON_ASSET+'?rev='+encodeURIComponent(preset._revision));
 assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
 const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),'6976bf3b2c3d5f2bd7d9dac0d576d399accb130c27a0b596467645610ea69c1c');
 const im=await loadImage(bytes);assert.equal(im.width,160);assert.equal(im.height,140);return im;
}
