import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export async function loadRetroArt(base,preset){
 assert.equal(preset?.id,'34-retro-lights');assert.deepEqual(preset.assets,['retro-art.webp']);
 const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/retro-art.webp?rev='+encodeURIComponent(preset._revision));
 assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
 const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),'85d95b61466ea4da68463d90cd2cbc7de3be2bf7601a2f00a87f3c453d39d1da');
 const im=await loadImage(bytes);assert.equal(im.width,1536);assert.equal(im.height,768);return {'retro-art.webp':im};
}
