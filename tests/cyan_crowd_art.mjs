import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export async function loadCyanCrowdArt(base,preset){
 assert.equal(preset?.id,'37-cyan-crowd');assert.deepEqual(preset.assets,['cyan-crowd-art.webp','cyan-crowd-people.webp','cyan-crowd-detail.webp']);
 const assets={};
 for(const [name,sha,width,height] of [
  ['cyan-crowd-art.webp','c205058364778dd37e6bc65cb1cb4c891431bfe1cf7c210a46c2f095df5b7f49',512,384],
  ['cyan-crowd-people.webp','e7ec022207cd8f98098db3be9ea5e9097da90a712fa2436e5c20e365ef25db62',800,640],
  ['cyan-crowd-detail.webp','a1bde321cd3a6fcc9f08b23447cbcc7c5892a84c7aa48d39aeb7c2fc79620966',768,512]
 ]){
  const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+name+'?rev='+encodeURIComponent(preset._revision));
  assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
  const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),sha);
  const im=await loadImage(bytes);assert.equal(im.width,width);assert.equal(im.height,height);assets[name]=im;
 }return assets;
}
