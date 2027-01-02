import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export async function loadCyanCrowdArt(base,preset){
 assert.equal(preset?.id,'37-cyan-crowd');assert.deepEqual(preset.assets,['cyan-crowd-art.webp']);
 const assets={};
 for(const [name,sha,width,height] of [
  ['cyan-crowd-art.webp','ffba181e6c209719d0ec8f0c1c18b65ea9593878ac8f4c86aed5d68c5ad7a06d',1600,900],
 ]){
  const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+name+'?rev='+encodeURIComponent(preset._revision));
  assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
  const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),sha);
  const im=await loadImage(bytes);assert.equal(im.width,width);assert.equal(im.height,height);assets[name]=im;
 }return assets;
}
