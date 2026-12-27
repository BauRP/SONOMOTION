import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export const TURBINE_ATLAS_ASSET='turbine-atlas.webp';
export async function loadTurbineAtlas(base,preset){
 assert.equal(preset?.id,'24-turbine-corridor');assert.deepEqual(preset.assets,[TURBINE_ATLAS_ASSET]);
 const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+TURBINE_ATLAS_ASSET+'?rev='+encodeURIComponent(preset._revision));
 assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
 const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),'1ecd8152f3c9199c565fcc87312cde50e5358dcde974afe48b04425bf100a0fb');
 const im=await loadImage(bytes);assert.equal(im.width,1280);assert.equal(im.height,1290);return im;
}
