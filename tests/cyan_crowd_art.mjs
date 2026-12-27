import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export async function loadCyanCrowdArt(base,preset){
 assert.equal(preset?.id,'37-cyan-crowd');assert.deepEqual(preset.assets,['cyan-crowd-art.webp','cyan-crowd-people.webp','cyan-crowd-detail.webp']);
 const assets={};
 for(const [name,sha,width,height] of [
  ['cyan-crowd-art.webp','fd740661cffbd5e2403244ed17b6a6a99a686b012932325a71d1d2887822c291',1280,1140],
  ['cyan-crowd-people.webp','e6b908ee23b1afb2546eea4b4d154d3bbb8285a6b0d4ab371c53901b5c95dfad',800,640],
  ['cyan-crowd-detail.webp','b5267fc0bc9b9e1b33f74353bb473ccae094e39375928b75a1aacbd13a69ba8d',768,512]
 ]){
  const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+name+'?rev='+encodeURIComponent(preset._revision));
  assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
  const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),sha);
  const im=await loadImage(bytes);assert.equal(im.width,width);assert.equal(im.height,height);assets[name]=im;
 }return assets;
}
