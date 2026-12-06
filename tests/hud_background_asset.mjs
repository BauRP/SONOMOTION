import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export const HUD_BACKGROUND_ASSET='hud-generated.jpg';
export async function loadHudBackground(base,preset){
 assert.equal(preset?.id,'06-hud');assert.deepEqual(preset.assets,[HUD_BACKGROUND_ASSET]);
 const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+HUD_BACKGROUND_ASSET+'?rev='+encodeURIComponent(preset._revision));
 assert(res.ok);assert.equal(res.headers.get('content-type'),'image/jpeg');
 const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),'c0207f60e5a0415a066c22a56f4c6b792e3404ae6595906f7667f3dd601923ab');
 const im=await loadImage(bytes);assert.equal(im.width,480);assert.equal(im.height,270);return im;
}
