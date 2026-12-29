import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export async function loadCyanCrowdArt(base,preset){
 assert.equal(preset?.id,'37-cyan-crowd');assert.deepEqual(preset.assets,['cyan-crowd-art.webp','cyan-crowd-people.webp','cyan-crowd-detail.webp','live-dj.webp','live-arm.webp','live-palm.webp','live-fist.webp','live-fans.webp']);
 const assets={};
 for(const [name,sha,width,height] of [
  ['cyan-crowd-art.webp','fd740661cffbd5e2403244ed17b6a6a99a686b012932325a71d1d2887822c291',1280,1140],
  ['cyan-crowd-people.webp','e6b908ee23b1afb2546eea4b4d154d3bbb8285a6b0d4ab371c53901b5c95dfad',800,640],
  ['cyan-crowd-detail.webp','b5267fc0bc9b9e1b33f74353bb473ccae094e39375928b75a1aacbd13a69ba8d',768,512],
  ['live-dj.webp','15d5ac8b7011d3c3c555c540fe15f5c2494a3d4e0ba32c0e85bfaf43100e5efa',356,780],
  ['live-arm.webp','308faef489cbf8547391765c53de99068328684cec966df9e8023825d339ee46',199,680],
  ['live-palm.webp','e7c297a0a875964096e307e746a093082234f4cd15f356c9c7660ac52001ae7c',158,511],
  ['live-fist.webp','51ab7ee2f3d00b4330d66d35ff75d986c56b703ba8fdef2816526a4a95e4262d',134,511],
  ['live-fans.webp','1dbb572a6043ca7e70eb7599199c3869f6ba8538a730b7b02c23e290e8b79c07',1774,887]
 ]){
  const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+name+'?rev='+encodeURIComponent(preset._revision));
  assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
  const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),sha);
  const im=await loadImage(bytes);assert.equal(im.width,width);assert.equal(im.height,height);assets[name]=im;
 }return assets;
}
