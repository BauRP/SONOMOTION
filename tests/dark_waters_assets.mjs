import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
const expected={
 'dark-sky.jpg':{mime:'image/jpeg',sha:'42cd3e82bbd6a845287f6a277f5aed4b0e18aa02b1e48dd109ad3672fd28f278',w:1280,h:720},
 'dark-boat.webp':{mime:'image/webp',sha:'0e7f6ad83ef2d35a49af16d94aa5a970119833596f278473ffc7a1a4894d1e15',w:680,h:465}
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
