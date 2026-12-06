import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export const CLUB_DRIVER_ASSET='club-driver.jpg';
export async function loadClubDriver(base,preset){
 assert.equal(preset?.id,'04-club');assert.deepEqual(preset.assets,[CLUB_DRIVER_ASSET]);
 const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+CLUB_DRIVER_ASSET+'?rev='+encodeURIComponent(preset._revision));
 assert(res.ok);assert.equal(res.headers.get('content-type'),'image/jpeg');
 const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),'5e52a61e3fc8698169c492426c73437b9cb7683a1013b51e4b889a2b26f70724');
 const im=await loadImage(bytes);assert.equal(im.width,128);assert.equal(im.height,128);return im;
}
