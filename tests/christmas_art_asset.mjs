import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export const CHRISTMAS_ART_ASSET='christmas-art.webp';
export async function loadChristmasArt(base,preset){
 assert.equal(preset?.id,'15-christmas');assert(preset.assets?.includes(CHRISTMAS_ART_ASSET));
 const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+CHRISTMAS_ART_ASSET+'?rev='+encodeURIComponent(preset._revision));
 assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
 const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),'2186d8d7ac7da8ef0229224d2646e9c8c302f7170c9210864adf3e0a77b12ae0');
 const im=await loadImage(bytes);assert.equal(im.width,1280);assert.equal(im.height,1140);return im;
}
