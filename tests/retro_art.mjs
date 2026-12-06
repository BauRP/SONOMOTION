import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export async function loadRetroArt(base,preset){
 assert.equal(preset?.id,'34-retro-lights');assert.deepEqual(preset.assets,['retro-art.webp']);
 const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/retro-art.webp?rev='+encodeURIComponent(preset._revision));
 assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
 const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),'3f848ddb5ffb5f60f066a6fe6fbc196742303b0e9e83143638eaeb926a370c97');
 const im=await loadImage(bytes);assert.equal(im.width,384);assert.equal(im.height,192);return {'retro-art.webp':im};
}
