import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export const BLUE_ROCK_ASSET='blue-rock-art.webp';
export async function loadBlueRockArt(base,preset){
 assert.equal(preset?.id,'32-blue-rock');assert.deepEqual(preset.assets,[BLUE_ROCK_ASSET]);assert(preset.images.some(f=>f.id==='cover'));
 const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+BLUE_ROCK_ASSET+'?rev='+encodeURIComponent(preset._revision));
 assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
 const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),'4ff059765dbba7a1d190553091dcb86d275e2451f934344d8284d05a6812e359');
 const im=await loadImage(bytes);assert.equal(im.width,448);assert.equal(im.height,252);return im;
}
