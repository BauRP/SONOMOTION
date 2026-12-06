import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export const SILVER_ORBIT_ASSET='silver-orbit-cover.webp';
export async function loadSilverOrbitAsset(base,preset){
 assert.equal(preset?.id,'22-silver-orbit');assert.deepEqual(preset.assets,[SILVER_ORBIT_ASSET]);
 const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+SILVER_ORBIT_ASSET+'?rev='+encodeURIComponent(preset._revision));
 assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
 const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),'6fd939b776533e41f2aaeedd08b36a3dba345064d9b52bbabd657c26b07ce681');
 const im=await loadImage(bytes);assert.equal(im.width,224);assert.equal(im.height,224);return im;
}
