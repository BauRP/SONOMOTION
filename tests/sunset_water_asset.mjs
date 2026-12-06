import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export const SUNSET_WATER_ASSET='sunset-water.jpg';
export async function loadSunsetWater(base,preset){
 assert.equal(preset?.id,'02-sunset');assert.deepEqual(preset.assets,[SUNSET_WATER_ASSET]);
 const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+SUNSET_WATER_ASSET+'?rev='+encodeURIComponent(preset._revision));
 assert(res.ok);assert.equal(res.headers.get('content-type'),'image/jpeg');
 const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),'0b17b5cf3fe98c9217684271fdb52db2b9b05bad1157a5e21f3a1355fd90f322');
 const im=await loadImage(bytes);assert.equal(im.width,192);assert.equal(im.height,96);return im;
}
