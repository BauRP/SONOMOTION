import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export const MOONLIT_ASSET='moonlit-art.webp';
export async function loadMoonlitArt(base,preset){
 assert.equal(preset?.id,'28-moonlit-resonance');assert.deepEqual(preset.assets,[MOONLIT_ASSET]);
 const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+MOONLIT_ASSET+'?rev='+encodeURIComponent(preset._revision));
 assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
 const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),'0495e7d8d56c6789f3581a650d91af87c4058527fbd11315401b95482f5ee471');
 const im=await loadImage(bytes);assert.equal(im.width,320);assert.equal(im.height,320);return im;
}
