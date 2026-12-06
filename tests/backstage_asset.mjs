import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export const BACKSTAGE_ASSET='backstage-generated.jpg';
export async function loadBackstageAsset(base,preset){
 assert.equal(preset?.id,'17-backstage');
 assert(preset.assets?.includes(BACKSTAGE_ASSET),'Generated backstage image missing from installed preset');
 const response=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+BACKSTAGE_ASSET+'?rev='+encodeURIComponent(preset._revision));
 assert(response.ok,'Generated backstage image HTTP failure');
 assert.equal(response.headers.get('content-type'),'image/jpeg');
 const bytes=Buffer.from(await response.arrayBuffer());
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'d0a6019d13f45b6fcc4acecc63945741fd81ffd0041e922ac2cee70e73fbbacc');
 const image=await loadImage(bytes);assert.equal(image.width,1440);assert.equal(image.height,810);
 return image;
}
