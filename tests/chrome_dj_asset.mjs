import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export const CHROME_DJ_ASSET='chrome-dj-art.webp';
export async function loadChromeDjArt(base,preset){
 assert.equal(preset?.id,'23-chrome-dj');assert.deepEqual(preset.assets,[CHROME_DJ_ASSET,'dj-dance-0.webp','dj-dance-1.webp']);assert.deepEqual(preset.texts,[]);assert.deepEqual(preset.images,[]);
 const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+CHROME_DJ_ASSET+'?rev='+encodeURIComponent(preset._revision));
 assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
 const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),'f6835f2ff285b9e9677af52b912c2252b0b5b6abb355c837d5bf6c50a1345cd6');
 const im=await loadImage(bytes);assert.equal(im.width,1440);assert.equal(im.height,960);return im;
}
