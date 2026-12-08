import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
const manifest={"thunder-artist.webp":[512,64,"03f4e3592b9ae7932f84d58fa946f7a587b2e33ba1bcc3002584bca4a43df932"],"thunder-bolts.webp":[800,320,"0dd8101d49a6a39d31f7e1ecb5e7403b0e65b8c7f652ca428c2a6d93b9b0ae68"],"thunder-cloud.webp":[768,432,"571285f719e582699f49aafa96785e1d58f0ae43d38b707bbb11277459295357"],"thunder-sky.webp":[1023,576,"96e2ce9d7e99f2e248968fcdd66b1a0e0623f5f9ad7bd970fc74b28af53971f4"],"thunder-title.webp":[1214,179,"56803553477815e56befc58d6aae82c7a4ca0f9b51ec0c3a718cebbfafb6a05a"]};
export async function loadThunderAssets(base,preset){
 assert.equal(preset?.id,'44-thunder-letters');assert.deepEqual(preset.assets,Object.keys(manifest));
 return Object.fromEntries(await Promise.all(Object.entries(manifest).map(async ([name,[w,h,sha]])=>{
 const res=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+name+'?rev='+encodeURIComponent(preset._revision));
 assert(res.ok,name);assert.equal(res.headers.get('content-type'),'image/webp');
 const bytes=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),sha,name);
 const im=await loadImage(bytes);assert.equal(im.width,w);assert.equal(im.height,h);return [name,im];
 })));
}
