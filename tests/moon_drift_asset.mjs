import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export const MOON_DRIFT_ASSET='moon-drift-art.webp';
export async function loadMoonDriftArt(base,preset){
 assert.equal(preset?.id,'26-moon-drift');assert.deepEqual(preset.assets,[MOON_DRIFT_ASSET]);
 const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+MOON_DRIFT_ASSET+'?rev='+encodeURIComponent(preset._revision));
 assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
 const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),'9b2692ee480616250d996170976066aabc1c2edd7b26a0ac9fc3d90b86ca5eb6');
 const im=await loadImage(bytes);assert.equal(im.width,1536);assert.equal(im.height,1312);return im;
}
