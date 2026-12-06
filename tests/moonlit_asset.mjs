import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export const MOONLIT_ASSET='moonlit-art.webp';
export async function loadMoonlitArt(base,preset){
 assert.equal(preset?.id,'28-moonlit-resonance');assert.deepEqual(preset.assets,[MOONLIT_ASSET]);
 const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+MOONLIT_ASSET+'?rev='+encodeURIComponent(preset._revision));
 assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
 const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),'85e356bc937fb5a907acd0da74707ddc783a0eecf5c49343d88e37fca03ba69a');
 const im=await loadImage(bytes);assert.equal(im.width,512);assert.equal(im.height,512);return im;
}
