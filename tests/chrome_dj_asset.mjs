import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export const CHROME_DJ_ASSET='chrome-dj-art.webp';
export async function loadChromeDjArt(base,preset){
 assert.equal(preset?.id,'23-chrome-dj');assert.deepEqual(preset.assets,[CHROME_DJ_ASSET]);assert.deepEqual(preset.texts,[]);assert.deepEqual(preset.images,[]);
 const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+CHROME_DJ_ASSET+'?rev='+encodeURIComponent(preset._revision));
 assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
 const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),'b6d805f1b9534d23a006e58eec0b6fe55c14a3630c611618c91855c4c91580ed');
 const im=await loadImage(bytes);assert.equal(im.width,1440);assert.equal(im.height,960);return im;
}
