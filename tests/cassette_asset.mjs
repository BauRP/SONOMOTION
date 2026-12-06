import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export const CASSETTE_ASSET='cassette-art.webp';
export async function loadCassetteAsset(base,preset){
 assert.equal(preset?.id,'09-cassette');assert(preset.assets?.includes(CASSETTE_ASSET));
 const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+CASSETTE_ASSET+'?rev='+encodeURIComponent(preset._revision));
 assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
 const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),'2a113750ea1092b73eaa687aab71b870ba38f3b36593580705f6d6573e4c4ce0');
 const im=await loadImage(bytes);assert.equal(im.width,1060);assert.equal(im.height,1080);return im;
}
