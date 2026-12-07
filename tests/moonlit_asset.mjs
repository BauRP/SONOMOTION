import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export const MOONLIT_ASSET='moonlit-art.webp';
export async function loadMoonlitArt(base,preset){
 assert.equal(preset?.id,'28-moonlit-resonance');assert.deepEqual(preset.assets,[MOONLIT_ASSET]);
 const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+MOONLIT_ASSET+'?rev='+encodeURIComponent(preset._revision));
 assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
 const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),'7114c65531a764c3417887363525fc92898014e60f080f89f087223e6746a6dd');
 const im=await loadImage(bytes);assert.equal(im.width,1254);assert.equal(im.height,1254);return im;
}
