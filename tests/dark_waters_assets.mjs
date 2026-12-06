import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
const expected={
 'dark-sky.jpg':{mime:'image/jpeg',sha:'337bb5d87c455531cdb229f13c51b194c024d0874ba3b66c14c8dcc0e77a44f1',w:1152,h:404},
 'dark-boat.webp':{mime:'image/webp',sha:'74a22660002bb3d875c6a6db7c2ffb41e227f83efb794fbff36563b168562687',w:720,h:248}
};
export async function loadDarkWatersAssets(base,preset){
 assert.equal(preset?.id,'19-dark-waters');const images={};
 for(const [name,v] of Object.entries(expected)){
  assert(preset.assets?.includes(name),'Missing generated asset '+name);
  const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+name+'?rev='+encodeURIComponent(preset._revision));
  assert(res.ok);assert.equal(res.headers.get('content-type'),v.mime);
  const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),v.sha);
  const image=await loadImage(bytes);assert.equal(image.width,v.w);assert.equal(image.height,v.h);images[name]=image;
 }return images;
}
