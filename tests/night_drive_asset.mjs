import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export const NIGHT_DRIVE_ASSET='night-drive-art.webp';
export async function loadNightDriveArt(base,preset){
 assert.equal(preset?.id,'25-night-drive');assert.deepEqual(preset.assets,[NIGHT_DRIVE_ASSET]);assert.deepEqual(preset.texts.map(f=>f.id),['artist','track']);
 const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+NIGHT_DRIVE_ASSET+'?rev='+encodeURIComponent(preset._revision));
 assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
 const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),'4f33ff3c1f58ef0ec21338aeb4e4857be1d4b7e1965cb379529ba8913ff46dc7');
 const im=await loadImage(bytes);assert.equal(im.width,512);assert.equal(im.height,256);return im;
}
