import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export const TURBINE_ATLAS_ASSET='turbine-atlas.webp';
export async function loadTurbineAtlas(base,preset){
 assert.equal(preset?.id,'24-turbine-corridor');assert.deepEqual(preset.assets,[TURBINE_ATLAS_ASSET]);
 const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+TURBINE_ATLAS_ASSET+'?rev='+encodeURIComponent(preset._revision));
 assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
 const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),'5b4ce97abd121d497e78b166460b4aaba88210ed61755eb514ea27f9ee0a95d9');
 const im=await loadImage(bytes);assert.equal(im.width,384);assert.equal(im.height,384);return im;
}
