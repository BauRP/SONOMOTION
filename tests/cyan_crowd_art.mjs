import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export async function loadCyanCrowdArt(base,preset){
 assert.equal(preset?.id,'37-cyan-crowd');assert.deepEqual(preset.assets,['cyan-crowd-art.webp']);
 const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/cyan-crowd-art.webp?rev='+encodeURIComponent(preset._revision));
 assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
 const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),'c205058364778dd37e6bc65cb1cb4c891431bfe1cf7c210a46c2f095df5b7f49');
 const im=await loadImage(bytes);assert.equal(im.width,512);assert.equal(im.height,384);return {'cyan-crowd-art.webp':im};
}
