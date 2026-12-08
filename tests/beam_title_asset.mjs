import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {loadImage}=createRequire(import.meta.url)('skia-canvas');
export async function loadBeamTitleAssets(base,preset){
 assert.equal(preset?.id,'45-beam-title');assert.deepEqual(preset.texts.map(f=>f.id),['artist','title']);
 const expected=["beam-title-floor.png","beam-title-metal.png","beam-title-rays.png","beam-title-spectrum.png"];assert.deepEqual(preset.assets,expected);
 return Object.fromEntries(await Promise.all(expected.map(async name=>{const r=await fetch(base+'/asset/'+encodeURIComponent(preset.id)+'/'+name+'?rev='+encodeURIComponent(preset._revision));assert(r.ok,name);const im=await loadImage(Buffer.from(await r.arrayBuffer()));assert(im.width>0&&im.height>0,name);return [name,im];})));
}
