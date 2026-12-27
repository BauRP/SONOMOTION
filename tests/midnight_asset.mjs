import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
const assets=[
 ['midnight-lyrics-art.webp',2080,'095020fe3142f67bfab55d03a87e371a04f7821ea03294615171b8997eef8769'],
 ['midnight-streets.webp',1024,'ee8021c84c563561a18990033035600ae133a9516efed99f580410873609317d']
];
export async function loadMidnightArt(base,preset){
 assert.equal(preset?.id,'27-midnight-lyrics');
 assert.deepEqual(preset.assets,assets.map(([name])=>name));
 const images={};
 for(const [name,height,hash] of assets){
  const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+name+'?rev='+encodeURIComponent(preset._revision));
  assert(res.ok);assert.equal(res.headers.get('content-type'),'image/webp');
  const bytes=Buffer.from(await res.arrayBuffer());
  assert.equal(createHash('sha256').update(bytes).digest('hex'),hash);
  const im=await loadImage(bytes);
  assert.equal(im.width,1536);assert.equal(im.height,height);
  images[name]=im;
 }
 return images;
}
